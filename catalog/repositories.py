"""All SQL for the catalog lives here: writers used by the scanner and the
read models used by the HTTP routes. Keeping it in one module makes the query
shapes auditable and lets the scanner stay filesystem-focused.
"""
from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable, Sequence

from .normalizer import prompt_hash
from .workflow_identity import identity_key, version_key
from . import fs_guard

IMAGE_SORTS = {
    "created_at": "i.created_at",
    "archived_at": "a.archived_at",
    "filename": "i.filename",
    "size_bytes": "i.size_bytes",
    "id": "i.id",
}
WORKFLOW_SORTS = {
    "last_used_at": "last_used_at",
    "usage_count": "usage_count",
    "image_count": "image_count",
    "node_count": "wa.node_count",
    "name": "wa.name",
    "id": "wa.id",
}
PROMPT_SORTS = {
    "last_used_at": "p.last_used_at",
    "usage_count": "p.usage_count",
    "image_count": "p.image_count",
    "id": "p.id",
}
MAX_PAGE_SIZE = 100
DEFAULT_PAGE_SIZE = 60


def now_iso() -> str:
    return datetime.now().replace(microsecond=0).isoformat()


def set_state(conn, key: str, value: str) -> None:
    conn.execute(
        "INSERT INTO index_state(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, value),
    )


def get_state(conn, key: str, default: str | None = None) -> str | None:
    row = conn.execute("SELECT value FROM index_state WHERE key = ?", (key,)).fetchone()
    return row["value"] if row else default


def clamp_page(page: Any, page_size: Any) -> tuple[int, int]:
    try:
        page_number = max(1, int(page))
    except (TypeError, ValueError):
        page_number = 1
    try:
        size = int(page_size)
    except (TypeError, ValueError):
        size = DEFAULT_PAGE_SIZE
    return page_number, max(1, min(MAX_PAGE_SIZE, size))


# --------------------------------------------------------------------------- #
# writers
# --------------------------------------------------------------------------- #

def record_failure(conn, archive_relpath: str, fingerprint: tuple[int | None, int | None], error: str) -> None:
    now = now_iso()
    row = conn.execute("SELECT id FROM archives WHERE archive_relpath = ?", (archive_relpath,)).fetchone()
    if row:
        conn.execute(
            "UPDATE archives SET manifest_mtime_ns = ?, manifest_size = ?, indexed_at = ?, "
            "index_status = 'error', index_error = ? WHERE id = ?",
            (fingerprint[0], fingerprint[1], now, error, row["id"]),
        )
        return
    conn.execute(
        "INSERT INTO archives(prompt_id, archive_relpath, manifest_mtime_ns, manifest_size, indexed_at, "
        "index_status, index_error) VALUES(?, ?, ?, ?, ?, 'error', ?)",
        (f"pending:{archive_relpath}", archive_relpath, fingerprint[0], fingerprint[1], now, error),
    )


def mark_missing(conn, archive_id: int) -> None:
    conn.execute("UPDATE archives SET index_status = 'missing_source', index_error = ? WHERE id = ?",
                 ("归档目录已不存在", archive_id))


def upsert_archive(conn, data: dict) -> int:
    rel = data["archive_relpath"]
    now = now_iso()
    row = conn.execute("SELECT id FROM archives WHERE archive_relpath = ?", (rel,)).fetchone()
    values = (
        data.get("created_at"), data.get("archived_at"), data.get("schema_version"),
        data.get("manifest_mtime_ns"), data.get("manifest_size"), now,
    )
    if row:
        archive_id = int(row["id"])
        conn.execute(
            "UPDATE archives SET created_at = ?, archived_at = ?, schema_version = ?, manifest_mtime_ns = ?, "
            "manifest_size = ?, indexed_at = ?, index_status = 'ok', index_error = NULL WHERE id = ?",
            (*values, archive_id),
        )
        conn.execute(
            "UPDATE archives SET prompt_id = ? WHERE id = ? AND prompt_id <> ?",
            (data["prompt_id"], archive_id, data["prompt_id"]),
        )
    else:
        cursor = conn.execute(
            "INSERT INTO archives(prompt_id, archive_relpath, created_at, archived_at, schema_version, "
            "manifest_mtime_ns, manifest_size, indexed_at, index_status) VALUES(?, ?, ?, ?, ?, ?, ?, ?, 'ok')",
            (data["prompt_id"], rel, *values),
        )
        archive_id = int(cursor.lastrowid)

    _replace_images(conn, archive_id, rel, data.get("images") or [], data.get("created_at"))
    _sync_workflows(conn, archive_id, data.get("workflows") or [])
    _sync_models(conn, archive_id, data.get("models") or [])
    _sync_assets(conn, archive_id, data.get("assets") or [])
    run_id = upsert_run(conn, data)
    if run_id is not None:
        _link_images_to_run(conn, archive_id, run_id)
        upsert_temp_files(conn, run_id, data.get("temp_files") or [])
        _link_run_to_workflow(conn, archive_id, run_id)
    return archive_id


def _link_run_to_workflow(conn, archive_id: int, run_id: int) -> None:
    """Attach the run to the archive's UI workflow (logical id + version asset)."""
    row = conn.execute(
        "SELECT wa.workflow_id, wa.id FROM archive_workflows aw "
        "JOIN workflow_assets wa ON wa.id = aw.workflow_asset_id "
        "WHERE aw.archive_id = ? AND aw.kind = 'ui' AND wa.workflow_id IS NOT NULL",
        (archive_id,),
    ).fetchone()
    if row is None:
        return
    conn.execute(
        "UPDATE workflow_runs SET workflow_id = ?, workflow_version_id = ? WHERE id = ?",
        (row["workflow_id"], row["id"], run_id),
    )


def upsert_run(conn, data: dict) -> int | None:
    """Idempotent run registration keyed by prompt_id.

    ``data`` carries the normalized archive fields: ``prompt_id``, ``run_name``,
    ``run_params``, ``created_at``. Status is set to ``completed`` because the
    scanner only ever sees archives that finished archiving; a pre-existing
    row (e.g. created earlier by the Queue-capture endpoint) keeps its own
    name snapshot and status and is only filled in where empty.
    """
    prompt_id = data.get("prompt_id")
    if not prompt_id:
        return None
    name = data.get("run_name")
    params = data.get("run_params")
    created_at = data.get("created_at")
    params_json = json.dumps(params, ensure_ascii=False) if isinstance(params, dict) else None
    existing = conn.execute("SELECT id, name_snapshot FROM workflow_runs WHERE prompt_id = ?", (prompt_id,)).fetchone()
    if existing:
        run_id = int(existing["id"])
        if existing["name_snapshot"] is None and name:
            conn.execute("UPDATE workflow_runs SET name_snapshot = ?, name_source = 'history' WHERE id = ?",
                         (name, run_id))
        if params_json:
            conn.execute("UPDATE workflow_runs SET params_json = ? WHERE id = ? AND params_json IS NULL",
                         (params_json, run_id))
        # 归档成功 → 状态推进到 completed（终态），保留 Queue 捕获的名称快照
        set_run_status(conn, prompt_id, "completed")
        return run_id
    cursor = conn.execute(
        "INSERT INTO workflow_runs(prompt_id, name_snapshot, name_source, submitted_at, finished_at, "
        "status, params_json, image_count) VALUES(?, ?, ?, ?, ?, 'completed', ?, 0)",
        (prompt_id, name, "history" if name else "unknown", created_at, now_iso(), params_json),
    )
    return int(cursor.lastrowid)


def set_run_status(conn, prompt_id: str, status: str, failure_reason: str | None = None,
                   finished_at: str | None = None) -> int | None:
    """Idempotently advance a run's status, merging History results.

    A run absent here (e.g. the Queue-capture endpoint never saw it) is created
    as a bare History-fallback row with ``name_source='unknown'``. An existing
    run keeps its name snapshot/name_source; ``completed`` is terminal and is
    never downgraded by a later ``failed`` call.
    """
    if not prompt_id:
        return None
    existing = conn.execute("SELECT id, status, name_snapshot FROM workflow_runs WHERE prompt_id = ?",
                            (prompt_id,)).fetchone()
    if existing is None:
        cursor = conn.execute(
            "INSERT INTO workflow_runs(prompt_id, name_snapshot, name_source, status, "
            "failure_reason, finished_at) VALUES(?, NULL, 'unknown', ?, ?, ?)",
            (prompt_id, status, failure_reason, finished_at or now_iso()),
        )
        return int(cursor.lastrowid)
    run_id = int(existing["id"])
    current = existing["status"]
    if current == "completed":
        return run_id
    if status == "failed" and current == "failed":
        conn.execute("UPDATE workflow_runs SET failure_reason = COALESCE(?, failure_reason) WHERE id = ?",
                     (failure_reason, run_id))
        return run_id
    conn.execute(
        "UPDATE workflow_runs SET status = ?, failure_reason = ?, finished_at = COALESCE(?, finished_at) WHERE id = ?",
        (status, failure_reason if status == "failed" else None, finished_at or now_iso(), run_id),
    )
    return run_id


def upsert_queue_capture(conn, prompt_id: str, name: str | None, name_source: str,
                         identity_key: str | None) -> int:
    """Register a run from the frontend Queue-capture endpoint.

    This is best-effort: it only fills in empty fields and never overwrites an
    existing name snapshot or a terminal status, so a later History fallback can
    still complete the row.
    """
    existing = conn.execute("SELECT id, name_snapshot, status FROM workflow_runs WHERE prompt_id = ?",
                            (prompt_id,)).fetchone()
    if existing is None:
        cursor = conn.execute(
            "INSERT INTO workflow_runs(prompt_id, name_snapshot, name_source, name_captured_at, "
            "status, params_json) VALUES(?, ?, ?, ?, 'queued', ?)",
            (prompt_id, name, name_source, now_iso(), json.dumps({"identity_key": identity_key})
             if identity_key else None),
        )
        return int(cursor.lastrowid)
    run_id = int(existing["id"])
    if existing["name_snapshot"] is None and name:
        conn.execute(
            "UPDATE workflow_runs SET name_snapshot = ?, name_source = ?, name_captured_at = ? WHERE id = ?",
            (name, name_source, now_iso(), run_id),
        )
    return run_id


def _link_images_to_run(conn, archive_id: int, run_id: int) -> None:
    conn.execute(
        "UPDATE images SET workflow_run_id = ? WHERE archive_id = ? AND workflow_run_id IS NULL",
        (run_id, archive_id),
    )
    count = conn.execute(
        "SELECT COUNT(*) FROM images WHERE archive_id = ?", (archive_id,)
    ).fetchone()[0]
    conn.execute("UPDATE workflow_runs SET image_count = ? WHERE id = ?", (count, run_id))


def upsert_temp_files(conn, run_id: int, temp_files: Sequence[dict]) -> None:
    """Write temp references with direct-evidence linking.

    A temp file links to a single output image when its (node_id, output_key)
    resolves to exactly one image in the same run; otherwise ``image_id`` stays
    NULL with ``link_evidence`` recording why.
    """
    if not temp_files:
        return
    conn.execute("DELETE FROM run_temp_files WHERE workflow_run_id = ?", (run_id,))
    prompt_id = conn.execute("SELECT prompt_id FROM workflow_runs WHERE id = ?", (run_id,)).fetchone()
    prompt_id = prompt_id["prompt_id"] if prompt_id else None
    for item in temp_files:
        node_id = item.get("node_id")
        output_key = item.get("output_key")
        image_id = None
        link_evidence = None
        if node_id and output_key:
            matches = conn.execute(
                "SELECT id FROM images WHERE output_node_id = ? AND archive_id = "
                "(SELECT archive_id FROM images WHERE workflow_run_id = ? LIMIT 1) "
                "ORDER BY id",
                (node_id, run_id),
            ).fetchall()
            if len(matches) == 1:
                image_id = int(matches[0]["id"])
                link_evidence = f"node_id={node_id},output_key={output_key}"
            else:
                link_evidence = f"ambiguous:{len(matches)} matches for node_id={node_id}"
        else:
            link_evidence = "no node evidence"
        conn.execute(
            "INSERT INTO run_temp_files(prompt_id, workflow_run_id, file_type, filename, subfolder, "
            "node_id, output_key, output_index, image_id, link_evidence, created_at) "
            "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (prompt_id, run_id, item.get("file_type") or "temp", item.get("filename"),
             item.get("subfolder", ""), node_id, output_key, item.get("output_index"),
             image_id, link_evidence, now_iso()),
        )


def _capture_annotations(conn, archive_id: int) -> dict[str, dict]:
    out: dict[str, dict] = {}
    rows = conn.execute(
        "SELECT id, image_relpath, favorite, folder_id FROM images WHERE archive_id = ?", (archive_id,)
    ).fetchall()
    for row in rows:
        tags = conn.execute(
            "SELECT t.name FROM image_tags it JOIN tags t ON t.id = it.tag_id WHERE it.image_id = ?",
            (row["id"],),
        ).fetchall()
        out[row["image_relpath"]] = {
            "favorite": row["favorite"],
            "folder_id": row["folder_id"],
            "tags": [tag["name"] for tag in tags],
        }
    return out


def _replace_images(conn, archive_id: int, archive_relpath: str, images: Sequence[dict],
                    archive_created_at: str | None) -> None:
    annotations = _capture_annotations(conn, archive_id)
    overrides = _capture_overrides(conn, archive_id)
    conn.execute("DELETE FROM images WHERE archive_id = ?", (archive_id,))
    for image in images:
        relpath = f"{archive_relpath}/{image['relpath']}"
        positive = image.get("positive") or ""
        negative = image.get("negative") or ""
        prompt_row_id = _ensure_prompt(conn, positive, negative, archive_created_at)
        params = dict(image.get("params") or {})
        # 人工锁定值最高优先级：覆盖自动解析值，未锁定的字段保持自动值
        for field, value in overrides.get(relpath, {}).items():
            params[field] = value
        cursor = conn.execute(
            "INSERT INTO images(archive_id, image_relpath, filename, format, width, height, size_bytes, sha256, "
            "positive_prompt, negative_prompt, seed, sampler, scheduler, steps, cfg, denoise, metadata_source, "
            "sources_json, sampling_json, thumb_relpath, output_node_id, output_subfolder, created_at) "
            "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                archive_id, relpath, image.get("filename"), image.get("format"), image.get("width"),
                image.get("height"), image.get("size_bytes"), image.get("sha256"), positive, negative,
                params.get("seed"), params.get("sampler"), params.get("scheduler"), params.get("steps"),
                params.get("cfg"), params.get("denoise"), image.get("metadata_source") or "unknown",
                json.dumps(image.get("sources") or {}, ensure_ascii=False),
                json.dumps(image.get("sampling") or {}, ensure_ascii=False),
                image.get("thumb_relpath"), image.get("output_node_id"), image.get("output_subfolder"),
                image.get("created_at") or archive_created_at,
            ),
        )
        image_id = int(cursor.lastrowid)
        if prompt_row_id:
            conn.execute("INSERT OR IGNORE INTO image_prompts(image_id, prompt_row_id) VALUES(?, ?)",
                         (image_id, prompt_row_id))
        _sync_review(conn, image_id, image)
        _restore_overrides(conn, image_id, overrides.get(relpath, {}))
        previous = annotations.get(relpath)
        if previous:
            conn.execute("UPDATE images SET favorite = ?, folder_id = ? WHERE id = ?",
                         (previous["favorite"], previous["folder_id"], image_id))
            for tag_name in previous["tags"]:
                tag_id = _ensure_tag(conn, tag_name)
                conn.execute("INSERT OR IGNORE INTO image_tags(image_id, tag_id) VALUES(?, ?)", (image_id, tag_id))


def _sync_review(conn, image_id: int, image: dict) -> None:
    """Queue a metadata review when the auto-parser cannot decide a field.

    Only a genuine ambiguity (multiple sampler candidates) enqueues a review;
    ordinary missing values stay missing and are never reviewed.
    """
    sampling = image.get("sampling")
    if not isinstance(sampling, dict):
        return
    if sampling.get("status") != "ambiguous":
        return
    candidates = sampling.get("candidates") or []
    evidence = {"candidates": candidates, "node_ids": sampling.get("node_ids") or []}
    conn.execute(
        "INSERT INTO metadata_reviews(image_id, field, auto_value, evidence_json, status, created_at) "
        "VALUES(?, 'sampling', NULL, ?, 'pending', ?)",
        (image_id, json.dumps(evidence, ensure_ascii=False), now_iso()),
    )


def _capture_overrides(conn, archive_id: int) -> dict[str, dict[str, str]]:
    """Snapshot manual locks keyed by image relpath, so a rebuild keeps them."""
    out: dict[str, dict[str, str]] = {}
    rows = conn.execute(
        "SELECT i.image_relpath, so.field, so.value FROM sampling_overrides so "
        "JOIN images i ON i.id = so.image_id WHERE i.archive_id = ?",
        (archive_id,),
    ).fetchall()
    for row in rows:
        out.setdefault(row["image_relpath"], {})[row["field"]] = row["value"]
    return out


def _restore_overrides(conn, image_id: int, overrides: dict[str, str]) -> None:
    for field, value in overrides.items():
        conn.execute(
            "INSERT INTO sampling_overrides(image_id, field, value, source, locked, updated_at) "
            "VALUES(?, ?, ?, 'manual', 1, ?) "
            "ON CONFLICT(image_id, field) DO UPDATE SET value = excluded.value, "
            "source = excluded.source, locked = 1, updated_at = excluded.updated_at",
            (image_id, field, value, now_iso()),
        )


_OVERRIDE_FIELDS = {"seed", "steps", "cfg", "sampler", "scheduler", "denoise"}


def upsert_override(conn, image_id: int, field: str, value: Any) -> dict | None:
    """Lock one sampling field to a manual value.

    The value is written both to the ``images`` column (so reads return it) and
    to ``sampling_overrides`` (so a rescan re-applies it instead of overwriting).
    """
    row = conn.execute("SELECT id FROM images WHERE id = ?", (image_id,)).fetchone()
    if not row:
        return None
    if field not in _OVERRIDE_FIELDS:
        return None
    text = None if value is None else str(value)
    conn.execute(
        "INSERT INTO sampling_overrides(image_id, field, value, source, locked, updated_at) "
        "VALUES(?, ?, ?, 'manual', 1, ?) "
        "ON CONFLICT(image_id, field) DO UPDATE SET value = excluded.value, "
        "source = excluded.source, locked = 1, updated_at = excluded.updated_at",
        (image_id, field, text, now_iso()),
    )
    conn.execute(f"UPDATE images SET {field} = ? WHERE id = ?", (text, image_id))
    return {"id": image_id, "field": field, "value": text, "locked": True}


def resolve_review(conn, review_id: int, status: str, value: Any = None,
                   reason: str | None = None, reviewer: str = "user") -> dict | None:
    """Apply a review decision.

    ``confirmed`` writes a locked sampling override with ``value``;
    ``irrecoverable``/``ignored`` only record the decision. Returns the updated
    review row or ``None`` when the review id is unknown.
    """
    row = conn.execute("SELECT * FROM metadata_reviews WHERE id = ?", (review_id,)).fetchone()
    if row is None:
        return None
    before = row["auto_value"]
    after = before
    if status == "confirmed":
        if value is not None:
            after = str(value)
            upsert_override(conn, int(row["image_id"]), str(row["field"]), value)
    conn.execute(
        "UPDATE metadata_reviews SET status = ?, reviewer = ?, before_value = ?, after_value = ?, "
        "review_reason = ?, reviewed_at = ? WHERE id = ?",
        (status, reviewer, before, after, reason, now_iso(), review_id),
    )
    return conn.execute("SELECT * FROM metadata_reviews WHERE id = ?", (review_id,)).fetchone()


def list_reviews(conn, status: str | None = None, page: Any = 1, page_size: Any = DEFAULT_PAGE_SIZE) -> dict:
    page_number, size = clamp_page(page, page_size)
    where = ""
    params: list[Any] = []
    if status:
        where = "WHERE r.status = ?"
        params.append(status)
    total = conn.execute(f"SELECT COUNT(*) FROM metadata_reviews r {where}", params).fetchone()[0]
    rows = conn.execute(
        f"SELECT r.*, i.filename, i.image_relpath FROM metadata_reviews r "
        f"JOIN images i ON i.id = r.image_id {where} ORDER BY r.id DESC LIMIT ? OFFSET ?",
        (*params, size, (page_number - 1) * size),
    ).fetchall()
    items = []
    for row in rows:
        item = dict(row)
        item["evidence"] = json.loads(item.pop("evidence_json") or "{}") if item.get("evidence_json") else {}
        items.append(item)
    return {"items": items, "total": total, "page": page_number, "page_size": size,
            "pages": max(1, (total + size - 1) // size)}


def _ensure_prompt(conn, positive: str, negative: str, created_at: str | None) -> int | None:
    if not positive and not negative:
        return None
    digest = prompt_hash(positive, negative)
    row = conn.execute("SELECT id FROM prompts WHERE prompt_hash = ?", (digest,)).fetchone()
    if row:
        conn.execute("UPDATE prompts SET positive_text = ?, negative_text = ? WHERE id = ?",
                     (positive, negative, row["id"]))
        return int(row["id"])
    cursor = conn.execute(
        "INSERT INTO prompts(prompt_hash, positive_text, negative_text, first_seen_at) VALUES(?, ?, ?, ?)",
        (digest, positive, negative, created_at or now_iso()),
    )
    return int(cursor.lastrowid)


def _ensure_tag(conn, name: str) -> int:
    row = conn.execute("SELECT id FROM tags WHERE name = ?", (name,)).fetchone()
    if row:
        return int(row["id"])
    cursor = conn.execute("INSERT INTO tags(name, created_at) VALUES(?, ?)", (name, now_iso()))
    return int(cursor.lastrowid)


def _ensure_workflow(conn, identity: str, display_name: str | None, name_source: str | None) -> int:
    row = conn.execute("SELECT id FROM workflows WHERE identity_key = ?", (identity,)).fetchone()
    if row:
        workflow_id = int(row["id"])
        conn.execute(
            "UPDATE workflows SET original_name = COALESCE(original_name, display_name, ?), "
            "display_name = COALESCE(?, display_name), name_source = COALESCE(?, name_source), "
            "updated_at = ? WHERE id = ?",
            (display_name, display_name, name_source, now_iso(), workflow_id),
        )
        return workflow_id
    cursor = conn.execute(
        "INSERT INTO workflows(identity_key, display_name, original_name, name_source, created_at, updated_at) "
        "VALUES(?, ?, ?, ?, ?, ?)",
        (identity, display_name, display_name, name_source, now_iso(), now_iso()),
    )
    return int(cursor.lastrowid)


def update_workflow_alias(conn, workflow_asset_id: int, alias: str | None) -> dict | None:
    row = conn.execute(
        "SELECT w.id, w.original_name, w.display_name, w.alias FROM workflows w "
        "JOIN workflow_assets wa ON wa.workflow_id = w.id WHERE wa.id = ?",
        (workflow_asset_id,),
    ).fetchone()
    if row is None:
        return None
    normalized = str(alias).strip() if alias is not None else ""
    conn.execute(
        "UPDATE workflows SET alias = ?, updated_at = ? WHERE id = ?",
        (normalized or None, now_iso(), row["id"]),
    )
    original = row["original_name"] or row["display_name"]
    return {
        "id": workflow_asset_id,
        "workflow_id": row["id"],
        "original_name": original,
        "alias": normalized or None,
        "name": normalized or original or _fallback_workflow_name(conn, workflow_asset_id),
    }


def prune_empty_workflows(conn) -> int:
    """Drop logical parents with no UI assets and no runs; never touch asset ids."""
    cursor = conn.execute(
        "DELETE FROM workflows WHERE "
        "NOT EXISTS (SELECT 1 FROM workflow_assets wa WHERE wa.workflow_id = workflows.id) "
        "AND NOT EXISTS (SELECT 1 FROM workflow_runs wr WHERE wr.workflow_id = workflows.id)"
    )
    return cursor.rowcount


def _next_version_no(conn, workflow_id: int) -> int:
    row = conn.execute(
        "SELECT COALESCE(MAX(version_no), 0) FROM workflow_assets WHERE workflow_id = ?", (workflow_id,)
    ).fetchone()
    return int(row[0]) + 1


def _sync_workflows(conn, archive_id: int, workflows: Sequence[dict]) -> None:
    conn.execute("DELETE FROM archive_workflows WHERE archive_id = ?", (archive_id,))
    for workflow in workflows:
        kind = workflow.get("kind")
        digest = workflow.get("content_hash")
        availability = workflow.get("availability") or "missing"
        data = workflow.get("data") if isinstance(workflow.get("data"), dict) else None
        asset_id = None
        if digest:
            row = conn.execute(
                "SELECT id, workflow_id FROM workflow_assets WHERE kind = ? AND content_hash = ?", (kind, digest)
            ).fetchone()
            previous_workflow_id = row["workflow_id"] if row else None
            if row:
                asset_id = int(row["id"])
                conn.execute(
                    "UPDATE workflow_assets SET name = COALESCE(name, ?), node_count = ?, node_types_json = ?, "
                    "availability = ?, canonical_archive_id = COALESCE(canonical_archive_id, ?), "
                    "canonical_relpath = COALESCE(canonical_relpath, ?) WHERE id = ?",
                    (
                        workflow.get("name"), workflow.get("node_count"),
                        json.dumps(workflow.get("node_types") or [], ensure_ascii=False),
                        availability, archive_id, workflow.get("relpath"), asset_id,
                    ),
                )
            else:
                cursor = conn.execute(
                    "INSERT INTO workflow_assets(kind, content_hash, name, node_count, node_types_json, "
                    "availability, canonical_archive_id, canonical_relpath, created_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        kind, digest, workflow.get("name"), workflow.get("node_count"),
                        json.dumps(workflow.get("node_types") or [], ensure_ascii=False),
                        availability, archive_id, workflow.get("relpath"), now_iso(),
                    ),
                )
                asset_id = int(cursor.lastrowid)

        # 稳定 id / 节点骨架决定主项；规范化内容哈希决定可见版本。
        if asset_id is not None and data is not None and kind == "ui":
            identity = identity_key(data)
            version = version_key(data)
            workflow_id = _ensure_workflow(
                conn, identity, workflow.get("name"), "filename" if workflow.get("name") else "unknown"
            )
            if previous_workflow_id and previous_workflow_id != workflow_id:
                conn.execute(
                    "UPDATE workflows SET "
                    "alias = COALESCE(alias, (SELECT alias FROM workflows WHERE id = ?)), "
                    "original_name = COALESCE(original_name, (SELECT original_name FROM workflows WHERE id = ?), "
                    "(SELECT display_name FROM workflows WHERE id = ?)) WHERE id = ?",
                    (previous_workflow_id, previous_workflow_id, previous_workflow_id, workflow_id),
                )
            existing_version = conn.execute(
                "SELECT version_no FROM workflow_assets WHERE workflow_id = ? AND normalized_hash = ? "
                "AND id <> ? AND version_no IS NOT NULL ORDER BY id LIMIT 1",
                (workflow_id, version, asset_id),
            ).fetchone()
            assigned_version = (
                int(existing_version["version_no"]) if existing_version else _next_version_no(conn, workflow_id)
            )
            conn.execute(
                "UPDATE workflow_assets SET workflow_id = ?, normalized_hash = ?, version_no = ? WHERE id = ?",
                (workflow_id, version, assigned_version, asset_id),
            )

        conn.execute(
            "INSERT INTO archive_workflows(archive_id, kind, workflow_asset_id, source_relpath, availability, detail) "
            "VALUES(?, ?, ?, ?, ?, ?)",
            (archive_id, kind, asset_id, workflow.get("relpath"), availability, workflow.get("detail")),
        )


def _sync_models(conn, archive_id: int, models: Sequence[dict]) -> None:
    image_ids = [row["id"] for row in conn.execute("SELECT id FROM images WHERE archive_id = ?", (archive_id,))]
    for model in models:
        row = conn.execute(
            "SELECT id FROM models WHERE role IS ? AND name = ? AND sha256 IS ?",
            (model.get("role"), model.get("name"), model.get("sha256")),
        ).fetchone()
        if row:
            model_id = int(row["id"])
            conn.execute("UPDATE models SET category = COALESCE(?, category), hash_status = COALESCE(?, hash_status), "
                         "file_path = COALESCE(?, file_path), size_bytes = COALESCE(?, size_bytes) WHERE id = ?",
                         (model.get("category"), model.get("hash_status"), model.get("file_path"),
                          model.get("size_bytes"), model_id))
        else:
            cursor = conn.execute(
                "INSERT INTO models(role, category, name, sha256, hash_status, file_path, size_bytes) "
                "VALUES(?, ?, ?, ?, ?, ?, ?)",
                (model.get("role"), model.get("category"), model.get("name"), model.get("sha256"),
                 model.get("hash_status"), model.get("file_path"), model.get("size_bytes")),
            )
            model_id = int(cursor.lastrowid)
        for image_id in image_ids:
            conn.execute("INSERT OR IGNORE INTO image_models(image_id, model_id) VALUES(?, ?)", (image_id, model_id))


def _sync_assets(conn, archive_id: int, assets: Sequence[dict]) -> None:
    conn.execute("DELETE FROM assets WHERE archive_id = ?", (archive_id,))
    for asset in assets:
        conn.execute(
            "INSERT OR IGNORE INTO assets(archive_id, name, role, archive_path, size_bytes, sha256, status, detail) "
            "VALUES(?, ?, ?, ?, ?, ?, ?, ?)",
            (archive_id, asset.get("name"), asset.get("role"), asset.get("archive_path"),
             asset.get("size_bytes"), asset.get("sha256"), asset.get("status"), asset.get("detail")),
        )


def recount_prompts(conn) -> None:
    rows = conn.execute("SELECT id, favorite FROM prompts").fetchall()
    for row in rows:
        stats = conn.execute(
            "SELECT COUNT(*) AS image_count, COUNT(DISTINCT i.archive_id) AS usage_count, "
            "MIN(i.created_at) AS first_seen, MAX(i.created_at) AS last_used "
            "FROM image_prompts ip JOIN images i ON i.id = ip.image_id "
            "JOIN archives a ON a.id = i.archive_id "
            "WHERE ip.prompt_row_id = ? AND a.index_status = 'ok'",
            (row["id"],),
        ).fetchone()
        if stats["image_count"] == 0:
            if not row["favorite"]:
                conn.execute("DELETE FROM prompts WHERE id = ?", (row["id"],))
            else:
                conn.execute("UPDATE prompts SET usage_count = 0, image_count = 0 WHERE id = ?", (row["id"],))
            continue
        conn.execute(
            "UPDATE prompts SET usage_count = ?, image_count = ?, "
            "first_seen_at = COALESCE(first_seen_at, ?), last_used_at = ? WHERE id = ?",
            (stats["usage_count"], stats["image_count"], stats["first_seen"], stats["last_used"], row["id"]),
        )


def delete_archive(conn, archive_id: int) -> None:
    conn.execute("DELETE FROM archives WHERE id = ?", (archive_id,))


# --------------------------------------------------------------------------- #
# read models
# --------------------------------------------------------------------------- #

def _image_dict(row) -> dict:
    sampling = None
    if "sampling_json" in row.keys():
        try:
            sampling = json.loads(row["sampling_json"] or "null")
        except ValueError:
            sampling = None
    return {
        "id": row["id"],
        "archive_id": row["archive_id"],
        "prompt_id": row["prompt_id"] if "prompt_id" in row.keys() else None,
        "filename": row["filename"],
        "format": row["format"],
        "width": row["width"],
        "height": row["height"],
        "size_bytes": row["size_bytes"],
        "sha256": row["sha256"],
        "created_at": row["created_at"],
        "archived_at": row["archived_at"] if "archived_at" in row.keys() else None,
        "positive_prompt": row["positive_prompt"],
        "negative_prompt": row["negative_prompt"],
        "seed": row["seed"],
        "sampler": row["sampler"],
        "scheduler": row["scheduler"],
        "steps": row["steps"],
        "cfg": row["cfg"],
        "denoise": row["denoise"],
        "sampling": sampling,
        "output_node_id": row["output_node_id"] if "output_node_id" in row.keys() else None,
        "output_subfolder": row["output_subfolder"] if "output_subfolder" in row.keys() else None,
        "metadata_source": row["metadata_source"],
        "workflow_run_id": row["workflow_run_id"] if "workflow_run_id" in row.keys() else None,
        "favorite": bool(row["favorite"]),
        "folder_id": row["folder_id"],
        "thumb_url": f"/image-archive/api/v1/images/{row['id']}/thumbnail",
        "file_url": f"/image-archive/api/v1/images/{row['id']}/file",
    }


def _prompt_dict(row) -> dict:
    return {
        "id": row["id"],
        "positive_text": row["positive_text"],
        "negative_text": row["negative_text"],
        "favorite": bool(row["favorite"]),
        "title": row["title"] if "title" in row.keys() else None,
        "usage_count": row["usage_count"],
        "image_count": row["image_count"],
        "first_seen_at": row["first_seen_at"],
        "last_used_at": row["last_used_at"],
        "thumb_url": f"/image-archive/api/v1/prompts/{row['id']}/cover" if "has_cover" in row.keys() else None,
    }


def stats(conn) -> dict:
    counts = conn.execute(
        "SELECT "
        "(SELECT COUNT(*) FROM archives WHERE index_status = 'ok') AS archives, "
        "(SELECT COUNT(*) FROM images i JOIN archives a ON a.id = i.archive_id WHERE a.index_status = 'ok') AS images, "
        "(SELECT COUNT(*) FROM archive_workflows aw JOIN archives a ON a.id = aw.archive_id WHERE a.index_status = 'ok') AS workflow_records, "
        "(SELECT COUNT(DISTINCT wa.workflow_id) FROM archive_workflows aw JOIN archives a ON a.id = aw.archive_id "
        " JOIN workflow_assets wa ON wa.id = aw.workflow_asset_id "
        " WHERE a.index_status = 'ok' AND aw.kind = 'ui' AND aw.availability = 'available' AND wa.workflow_id IS NOT NULL) AS ui_workflows, "
        "(SELECT COUNT(DISTINCT content_hash) FROM workflow_assets WHERE kind = 'ui' AND availability = 'available') AS ui_workflow_assets, "
        "(SELECT COUNT(*) FROM prompts) AS prompts, "
        "(SELECT COUNT(*) FROM images i JOIN archives a ON a.id = i.archive_id WHERE a.index_status = 'ok' AND i.favorite = 1) AS favorites"
    ).fetchone()
    return dict(counts)


def _image_where(q: str | None, model: str | None, sampler: str | None, favorite: bool | None,
                 folder_id: int | None, tag: str | None, archive_id: int | None,
                 metadata_source: str | None) -> tuple[str, list[Any]]:
    where = ["a.index_status = 'ok'"]
    params: list[Any] = []
    if q:
        where.append("(i.positive_prompt LIKE ? OR i.negative_prompt LIKE ? OR i.filename LIKE ?)")
        like = f"%{q.strip()}%"
        params.extend([like, like, like])
    if model:
        where.append("EXISTS (SELECT 1 FROM image_models im JOIN models m ON m.id = im.model_id WHERE im.image_id = i.id AND m.name = ?)")
        params.append(model)
    if sampler:
        where.append("i.sampler = ?")
        params.append(sampler)
    if favorite is not None:
        where.append("i.favorite = ?")
        params.append(1 if favorite else 0)
    if folder_id is not None:
        where.append("i.folder_id = ?")
        params.append(folder_id)
    if archive_id is not None:
        where.append("i.archive_id = ?")
        params.append(archive_id)
    if metadata_source:
        where.append("i.metadata_source = ?")
        params.append(metadata_source)
    if tag:
        where.append("EXISTS (SELECT 1 FROM image_tags it JOIN tags t ON t.id = it.tag_id WHERE it.image_id = i.id AND t.name = ?)")
        params.append(tag)
    return " AND ".join(where), params


def list_images(conn, page: Any = 1, page_size: Any = DEFAULT_PAGE_SIZE, q: str | None = None,
                sort: str = "created_at", order: str = "desc", model: str | None = None,
                sampler: str | None = None, favorite: bool | None = None, folder_id: int | None = None,
                tag: str | None = None, archive_id: int | None = None,
                metadata_source: str | None = None) -> dict:
    page, size = clamp_page(page, page_size)
    column = IMAGE_SORTS.get(sort, "i.created_at")
    direction = "ASC" if str(order).lower() == "asc" else "DESC"
    clause, params = _image_where(q, model, sampler, favorite, folder_id, tag, archive_id, metadata_source)
    total = conn.execute(
        f"SELECT COUNT(*) AS total FROM images i JOIN archives a ON a.id = i.archive_id WHERE {clause}", params
    ).fetchone()["total"]
    rows = conn.execute(
        f"SELECT i.*, a.prompt_id, a.archived_at FROM images i JOIN archives a ON a.id = i.archive_id "
        f"WHERE {clause} ORDER BY {column} {direction}, i.id {direction} LIMIT ? OFFSET ?",
        [*params, size, (page - 1) * size],
    ).fetchall()
    return {
        "items": [_image_dict(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": size,
        "pages": max(1, (total + size - 1) // size),
    }


def image_ids(conn, q: str | None = None, sort: str = "created_at", order: str = "desc",
              model: str | None = None, sampler: str | None = None, favorite: bool | None = None,
              folder_id: int | None = None, tag: str | None = None, archive_id: int | None = None,
              metadata_source: str | None = None) -> dict:
    column = IMAGE_SORTS.get(sort, "i.created_at")
    direction = "ASC" if str(order).lower() == "asc" else "DESC"
    clause, params = _image_where(q, model, sampler, favorite, folder_id, tag, archive_id, metadata_source)
    rows = conn.execute(
        f"SELECT i.id FROM images i JOIN archives a ON a.id = i.archive_id "
        f"WHERE {clause} ORDER BY {column} {direction}, i.id {direction}",
        params,
    ).fetchall()
    ids = [row["id"] for row in rows]
    return {"ids": ids, "total": len(ids)}


def get_image(conn, image_id: int) -> dict | None:
    row = conn.execute(
        "SELECT i.*, a.prompt_id, a.archived_at, a.archive_relpath, a.index_status FROM images i "
        "JOIN archives a ON a.id = i.archive_id WHERE i.id = ?",
        (image_id,),
    ).fetchone()
    if not row:
        return None
    data = _image_dict(row)
    data["archive_relpath"] = row["archive_relpath"]
    data["archive_status"] = row["index_status"]
    try:
        data["field_sources"] = json.loads(row["sources_json"] or "{}")
    except ValueError:
        data["field_sources"] = {}
    data["tags"] = [r["name"] for r in conn.execute(
        "SELECT t.name FROM image_tags it JOIN tags t ON t.id = it.tag_id WHERE it.image_id = ? ORDER BY t.name",
        (image_id,),
    )]
    data["models"] = [dict(r) for r in conn.execute(
        "SELECT m.role, m.category, m.name, m.sha256, m.hash_status FROM image_models im "
        "JOIN models m ON m.id = im.model_id WHERE im.image_id = ? ORDER BY m.role, m.name",
        (image_id,),
    )]
    data["assets"] = [dict(r) for r in conn.execute(
        "SELECT name, role, archive_path, size_bytes, sha256, status, detail FROM assets "
        "WHERE archive_id = ? ORDER BY name",
        (row["archive_id"],),
    )]
    data["workflows"] = [dict(r) for r in conn.execute(
        "SELECT kind, source_relpath, availability, detail, workflow_asset_id FROM archive_workflows "
        "WHERE archive_id = ?",
        (row["archive_id"],),
    )]
    data["siblings"] = [r["id"] for r in conn.execute(
        "SELECT id FROM images WHERE archive_id = ? AND id <> ? ORDER BY id", (row["archive_id"], image_id)
    )]
    previous = conn.execute(
        "SELECT i.id AS id FROM images i JOIN archives a ON a.id = i.archive_id WHERE a.index_status = 'ok' "
        "AND (i.created_at, i.id) > (?, ?) ORDER BY i.created_at ASC, i.id ASC LIMIT 1",
        (row["created_at"] or "", image_id),
    ).fetchone()
    following = conn.execute(
        "SELECT i.id AS id FROM images i JOIN archives a ON a.id = i.archive_id WHERE a.index_status = 'ok' "
        "AND (i.created_at, i.id) < (?, ?) ORDER BY i.created_at DESC, i.id DESC LIMIT 1",
        (row["created_at"] or "", image_id),
    ).fetchone()
    data["prev_id"] = previous["id"] if previous else None
    data["next_id"] = following["id"] if following else None
    return data


def update_image_annotations(conn, image_id: int, favorite: bool | None = None,
                             folder_id: int | None = None, folder_touched: bool = False,
                             tags: Iterable[str] | None = None,
                             tags_mode: str = "replace") -> dict | None:
    row = conn.execute("SELECT id FROM images WHERE id = ?", (image_id,)).fetchone()
    if not row:
        return None
    if favorite is not None:
        conn.execute("UPDATE images SET favorite = ? WHERE id = ?", (1 if favorite else 0, image_id))
    if folder_touched:
        conn.execute("UPDATE images SET folder_id = ? WHERE id = ?", (folder_id, image_id))
    if tags is not None:
        names = [str(name).strip() for name in tags if str(name).strip()]
        if tags_mode == "replace":
            conn.execute("DELETE FROM image_tags WHERE image_id = ?", (image_id,))
        for name in names:
            tag_id = _ensure_tag(conn, name)
            conn.execute("INSERT OR IGNORE INTO image_tags(image_id, tag_id) VALUES(?, ?)", (image_id, tag_id))
    current = conn.execute("SELECT favorite, folder_id FROM images WHERE id = ?", (image_id,)).fetchone()
    return {
        "id": image_id,
        "favorite": bool(current["favorite"]),
        "folder_id": current["folder_id"],
        "tags": [r["name"] for r in conn.execute(
            "SELECT t.name FROM image_tags it JOIN tags t ON t.id = it.tag_id WHERE it.image_id = ? ORDER BY t.name",
            (image_id,),
        )],
    }


def update_prompt_annotations(conn, prompt_id: int, favorite: bool | None = None,
                              title: str | None = None, title_touched: bool = False) -> dict | None:
    row = conn.execute("SELECT id, favorite, title FROM prompts WHERE id = ?", (prompt_id,)).fetchone()
    if not row:
        return None
    if favorite is not None:
        conn.execute("UPDATE prompts SET favorite = ? WHERE id = ?", (1 if favorite else 0, prompt_id))
    if title_touched:
        normalized = str(title).strip() if title is not None else ""
        conn.execute("UPDATE prompts SET title = ? WHERE id = ?", (normalized or None, prompt_id))
    row = conn.execute("SELECT id, favorite, title FROM prompts WHERE id = ?", (prompt_id,)).fetchone()
    return {"id": row["id"], "favorite": bool(row["favorite"]), "title": row["title"]}


def image_filters(conn) -> dict:
    samplers = [r["sampler"] for r in conn.execute(
        "SELECT DISTINCT sampler FROM images i JOIN archives a ON a.id = i.archive_id "
        "WHERE a.index_status = 'ok' AND sampler IS NOT NULL AND sampler <> '' ORDER BY sampler"
    )]
    models = [dict(r) for r in conn.execute(
        "SELECT m.name, m.role, m.category, COUNT(DISTINCT im.image_id) AS image_count FROM models m "
        "JOIN image_models im ON im.model_id = m.id GROUP BY m.name, m.role, m.category ORDER BY image_count DESC, m.name"
    )]
    tags = [dict(r) for r in conn.execute(
        "SELECT t.name, COUNT(it.image_id) AS image_count FROM tags t LEFT JOIN image_tags it ON it.tag_id = t.id "
        "GROUP BY t.name ORDER BY image_count DESC, t.name"
    )]
    folders = [dict(r) for r in conn.execute(
        "SELECT f.id, f.name, COUNT(i.id) AS image_count FROM folders f LEFT JOIN images i ON i.folder_id = f.id "
        "GROUP BY f.id ORDER BY f.name"
    )]
    sources = [r["metadata_source"] for r in conn.execute(
        "SELECT DISTINCT metadata_source FROM images ORDER BY metadata_source"
    )]
    return {"samplers": samplers, "models": models, "tags": tags, "folders": folders,
            "metadata_sources": sources}


_WORKFLOW_MAIN_SORTS = {
    "last_used_at": "last_used_at",
    "usage_count": "usage_count",
    "image_count": "image_count",
    "node_count": "da.node_count",
    "name": "name",
    "id": "w.id",
}


def list_workflows(conn, page: Any = 1, page_size: Any = DEFAULT_PAGE_SIZE, q: str | None = None,
                   sort: str = "last_used_at", order: str = "desc", availability: str | None = None,
                   kind: str = "ui") -> dict:
    if kind != "ui":
        return _list_workflow_assets(conn, page, page_size, q, sort, order, availability, kind)
    page, size = clamp_page(page, page_size)
    column = _WORKFLOW_MAIN_SORTS.get(sort, "last_used_at")
    direction = "ASC" if str(order).lower() == "asc" else "DESC"
    where = ["1 = 1"]
    params: list[Any] = []
    if q:
        like = f"%{q.strip()}%"
        where.append(
            "(COALESCE(w.alias,'') LIKE ? OR COALESCE(w.original_name,'') LIKE ? "
            "OR COALESCE(w.display_name,'') LIKE ? OR COALESCE(ra.name,'') LIKE ? "
            "OR COALESCE(ra.node_types_json,'') LIKE ? OR EXISTS ("
            "SELECT 1 FROM workflow_assets wa2 JOIN archive_workflows aw2 ON aw2.workflow_asset_id = wa2.id "
            "JOIN images i ON i.archive_id = aw2.archive_id "
            "JOIN image_models im ON im.image_id = i.id JOIN models m ON m.id = im.model_id "
            "WHERE wa2.workflow_id = w.id AND m.name LIKE ?))"
        )
        params.extend([like, like, like, like, like, like])
    if availability:
        where.append("COALESCE(da.availability, 'missing') = ?")
        params.append(availability)
    clause = " AND ".join(where)
    base = (
        "SELECT w.id AS workflow_id, ra.id AS id, "
        "COALESCE(w.alias, w.original_name, w.display_name, ra.name) AS name, "
        "w.original_name AS original_name, w.alias AS alias, "
        "COALESCE(da.availability, 'missing') AS availability, da.id AS default_version_id, "
        "da.node_count AS node_count, da.node_types_json AS node_types_json, "
        "da.content_hash AS content_hash, "
        "(SELECT COUNT(DISTINCT COALESCE(wa2.normalized_hash, wa2.content_hash)) FROM workflow_assets wa2 "
        " WHERE wa2.workflow_id = w.id AND wa2.kind = 'ui') AS version_count, "
        "(SELECT COUNT(DISTINCT aw2.archive_id) FROM archive_workflows aw2 "
        " JOIN workflow_assets wa3 ON wa3.id = aw2.workflow_asset_id "
        " WHERE wa3.workflow_id = w.id AND wa3.kind = 'ui') AS usage_count, "
        "(SELECT COUNT(DISTINCT i.id) FROM archive_workflows aw2 "
        " JOIN workflow_assets wa3 ON wa3.id = aw2.workflow_asset_id "
        " JOIN images i ON i.archive_id = aw2.archive_id "
        " WHERE wa3.workflow_id = w.id AND wa3.kind = 'ui') AS image_count, "
        "(SELECT MAX(a.created_at) FROM archive_workflows aw2 "
        " JOIN workflow_assets wa3 ON wa3.id = aw2.workflow_asset_id "
        " JOIN archives a ON a.id = aw2.archive_id "
        " WHERE wa3.workflow_id = w.id AND wa3.kind = 'ui') AS last_used_at, "
        "(SELECT i.id FROM archive_workflows aw2 "
        " JOIN workflow_assets wa3 ON wa3.id = aw2.workflow_asset_id "
        " JOIN images i ON i.archive_id = aw2.archive_id "
        " WHERE wa3.workflow_id = w.id AND wa3.kind = 'ui' "
        " ORDER BY i.created_at DESC, i.id DESC LIMIT 1) AS cover_image_id, "
        "(SELECT COUNT(DISTINCT m.id) FROM archive_workflows aw2 "
        " JOIN workflow_assets wa3 ON wa3.id = aw2.workflow_asset_id "
        " JOIN images i ON i.archive_id = aw2.archive_id "
        " JOIN image_models im ON im.image_id = i.id JOIN models m ON m.id = im.model_id "
        " WHERE wa3.workflow_id = w.id AND wa3.kind = 'ui') AS model_count "
        "FROM workflows w "
        "JOIN workflow_assets ra ON ra.id = (SELECT MIN(id) FROM workflow_assets WHERE workflow_id = w.id AND kind = 'ui') "
        "LEFT JOIN workflow_assets da ON da.id = (SELECT id FROM workflow_assets "
        " WHERE workflow_id = w.id AND kind = 'ui' AND availability = 'available' "
        " ORDER BY version_no DESC, id DESC LIMIT 1) "
    )
    total = conn.execute(f"SELECT COUNT(*) AS total FROM ({base} WHERE {clause})", params).fetchone()["total"]
    rows = conn.execute(
        f"{base} WHERE {clause} ORDER BY {column} {direction}, w.id {direction} LIMIT ? OFFSET ?",
        [*params, size, (page - 1) * size],
    ).fetchall()
    items = []
    for row in rows:
        try:
            node_types = json.loads(row["node_types_json"] or "[]")
        except ValueError:
            node_types = []
        items.append({
            "id": row["id"],
            "workflow_id": row["workflow_id"],
            "kind": "ui",
            "name": row["name"] or _fallback_workflow_name(conn, row["id"]),
            "original_name": row["original_name"],
            "alias": row["alias"],
            "availability": row["availability"],
            "node_count": row["node_count"],
            "node_types": node_types,
            "content_hash": row["content_hash"],
            "usage_count": row["usage_count"],
            "image_count": row["image_count"],
            "model_count": row["model_count"],
            "last_used_at": row["last_used_at"],
            "version_count": row["version_count"],
            "default_version_id": row["default_version_id"],
            "cover_image_id": row["cover_image_id"],
        })
    return {"items": items, "total": total, "page": page, "page_size": size,
            "pages": max(1, (total + size - 1) // size)}


def _list_workflow_assets(conn, page: Any = 1, page_size: Any = DEFAULT_PAGE_SIZE, q: str | None = None,
                          sort: str = "last_used_at", order: str = "desc", availability: str | None = None,
                          kind: str = "ui") -> dict:
    page, size = clamp_page(page, page_size)
    column = WORKFLOW_SORTS.get(sort, "last_used_at")
    direction = "ASC" if str(order).lower() == "asc" else "DESC"
    where = ["wa.kind = ?"]
    params: list[Any] = [kind]
    if q:
        where.append("(COALESCE(wa.name,'') LIKE ? OR COALESCE(wa.node_types_json,'') LIKE ?)")
        like = f"%{q.strip()}%"
        params.extend([like, like])
    if availability:
        where.append("wa.availability = ?")
        params.append(availability)
    clause = " AND ".join(where)
    base = (
        "SELECT wa.*, "
        "(SELECT COUNT(*) FROM archive_workflows aw WHERE aw.workflow_asset_id = wa.id) AS usage_count, "
        "(SELECT COUNT(*) FROM archive_workflows aw JOIN images i ON i.archive_id = aw.archive_id "
        " WHERE aw.workflow_asset_id = wa.id) AS image_count, "
        "(SELECT MAX(a.created_at) FROM archive_workflows aw JOIN archives a ON a.id = aw.archive_id "
        " WHERE aw.workflow_asset_id = wa.id) AS last_used_at, "
        "(SELECT COUNT(DISTINCT m.id) FROM archive_workflows aw "
        " JOIN image_models im ON im.image_id IN (SELECT id FROM images WHERE archive_id = aw.archive_id) "
        " JOIN models m ON m.id = im.model_id WHERE aw.workflow_asset_id = wa.id) AS model_count "
        "FROM workflow_assets wa "
    )
    total = conn.execute(f"SELECT COUNT(*) AS total FROM ({base} WHERE {clause})", params).fetchone()["total"]
    rows = conn.execute(
        f"{base} WHERE {clause} ORDER BY {column} {direction}, wa.id {direction} LIMIT ? OFFSET ?",
        [*params, size, (page - 1) * size],
    ).fetchall()
    items = []
    for row in rows:
        try:
            node_types = json.loads(row["node_types_json"] or "[]")
        except ValueError:
            node_types = []
        items.append({
            "id": row["id"],
            "kind": row["kind"],
            "name": row["name"] or _fallback_workflow_name(conn, row["id"]),
            "availability": row["availability"],
            "node_count": row["node_count"],
            "node_types": node_types,
            "content_hash": row["content_hash"],
            "usage_count": row["usage_count"],
            "image_count": row["image_count"],
            "model_count": row["model_count"],
            "last_used_at": row["last_used_at"],
        })
    return {"items": items, "total": total, "page": page, "page_size": size,
            "pages": max(1, (total + size - 1) // size)}


def _fallback_workflow_name(conn, asset_id: int) -> str:
    row = conn.execute(
        "SELECT a.created_at, a.prompt_id FROM archive_workflows aw JOIN archives a ON a.id = aw.archive_id "
        "WHERE aw.workflow_asset_id = ? ORDER BY a.created_at DESC LIMIT 1",
        (asset_id,),
    ).fetchone()
    if not row:
        return f"workflow-{asset_id}"
    stamp = (row["created_at"] or "").replace(":", "").replace("-", "")
    return f"Workflow {stamp or 'unknown'} · {str(row['prompt_id'])[:8]}"


def get_workflow(conn, workflow_id: int) -> dict | None:
    anchor = conn.execute("SELECT * FROM workflow_assets WHERE id = ?", (workflow_id,)).fetchone()
    if not anchor:
        return None
    if anchor["kind"] != "ui" or anchor["workflow_id"] is None:
        return _get_workflow_asset(conn, workflow_id)
    parent_id = int(anchor["workflow_id"])
    parent = conn.execute("SELECT * FROM workflows WHERE id = ?", (parent_id,)).fetchone()
    rep = conn.execute(
        "SELECT * FROM workflow_assets WHERE id = "
        "(SELECT MIN(id) FROM workflow_assets WHERE workflow_id = ? AND kind = 'ui')",
        (parent_id,),
    ).fetchone()
    default = conn.execute(
        "SELECT * FROM workflow_assets WHERE workflow_id = ? AND kind = 'ui' AND availability = 'available' "
        "ORDER BY version_no DESC, id DESC LIMIT 1",
        (parent_id,),
    ).fetchone()
    representative = default or rep or anchor
    try:
        node_types = json.loads(representative["node_types_json"] or "[]")
    except ValueError:
        node_types = []
    source_assets = [r["id"] for r in conn.execute(
        "SELECT id FROM workflow_assets WHERE workflow_id = ? AND kind = 'ui'", (parent_id,)
    )]
    placeholders = ",".join("?" for _ in source_assets)
    sources = [dict(r) for r in conn.execute(
        f"SELECT aw.archive_id, aw.source_relpath, aw.availability, aw.detail, aw.kind, aw.workflow_asset_id, "
        f"a.prompt_id, a.created_at, a.archive_relpath, "
        f"(SELECT i.id FROM images i WHERE i.archive_id = a.id ORDER BY i.created_at DESC, i.id DESC LIMIT 1) AS cover_image_id "
        f"FROM archive_workflows aw JOIN archives a ON a.id = aw.archive_id "
        f"WHERE aw.kind = 'ui' AND aw.workflow_asset_id IN ({placeholders}) ORDER BY a.created_at DESC",
        source_assets,
    )]
    api_row = None
    if representative["canonical_archive_id"]:
        api_row = conn.execute(
            "SELECT aw.workflow_asset_id, aw.availability, aw.detail FROM archive_workflows aw "
            "WHERE aw.archive_id = ? AND aw.kind = 'api'",
            (representative["canonical_archive_id"],),
        ).fetchone()
    dependencies = [dict(r) for r in conn.execute(
        "SELECT DISTINCT m.role, m.category, m.name, m.sha256, m.hash_status FROM models m "
        "JOIN image_models im ON im.model_id = m.id JOIN images i ON i.id = im.image_id "
        "JOIN archive_workflows aw ON aw.archive_id = i.archive_id "
        "WHERE aw.kind = 'ui' AND aw.workflow_asset_id IN ({}) ORDER BY m.role, m.name".format(placeholders),
        source_assets,
    )]
    images = [r["id"] for r in conn.execute(
        "SELECT DISTINCT i.id FROM images i JOIN archive_workflows aw ON aw.archive_id = i.archive_id "
        "WHERE aw.kind = 'ui' AND aw.workflow_asset_id IN ({}) ORDER BY i.created_at DESC, i.id DESC".format(placeholders),
        source_assets,
    )]
    versions = [dict(r) for r in conn.execute(
        "SELECT v.id, wa.version_no, wa.name, wa.availability, wa.node_count, wa.created_at, "
        "COALESCE(wa.normalized_hash, wa.content_hash) AS normalized_hash "
        "FROM (SELECT MIN(id) AS id, COALESCE(normalized_hash, content_hash) AS nh FROM workflow_assets "
        " WHERE workflow_id = ? AND kind = 'ui' GROUP BY nh) v "
        "JOIN workflow_assets wa ON wa.id = v.id ORDER BY wa.version_no, wa.id",
        (parent_id,),
    )]
    original_name = parent["original_name"] or parent["display_name"]
    alias = parent["alias"]
    name = alias or original_name or (representative["name"] or _fallback_workflow_name(conn, rep["id"]))
    return {
        "id": rep["id"],
        "workflow_id": parent_id,
        "legacy_asset_id": workflow_id,
        "kind": "ui",
        "name": name,
        "original_name": original_name,
        "alias": alias,
        "availability": representative["availability"],
        "node_count": representative["node_count"],
        "node_types": node_types,
        "content_hash": representative["content_hash"],
        "canonical_archive_id": representative["canonical_archive_id"],
        "canonical_relpath": representative["canonical_relpath"],
        "api_availability": api_row["availability"] if api_row else "missing",
        "api_workflow_id": api_row["workflow_asset_id"] if api_row else None,
        "default_version_id": default["id"] if default else rep["id"],
        "version_count": len(versions),
        "versions": versions,
        "sources": sources,
        "dependencies": dependencies,
        "images": images,
        "usage_count": len(sources),
        "image_count": len(images),
        "model_count": len(dependencies),
        "cover_image_id": images[0] if images else None,
        "last_used_at": sources[0]["created_at"] if sources else None,
    }


def _get_workflow_asset(conn, workflow_id: int) -> dict | None:
    row = conn.execute("SELECT * FROM workflow_assets WHERE id = ?", (workflow_id,)).fetchone()
    if not row:
        return None
    try:
        node_types = json.loads(row["node_types_json"] or "[]")
    except ValueError:
        node_types = []
    sources = [dict(r) for r in conn.execute(
        "SELECT aw.archive_id, aw.source_relpath, aw.availability, aw.detail, aw.kind, "
        "a.prompt_id, a.created_at, a.archive_relpath, "
        "(SELECT i.id FROM images i WHERE i.archive_id = a.id ORDER BY i.id LIMIT 1) AS cover_image_id "
        "FROM archive_workflows aw JOIN archives a ON a.id = aw.archive_id "
        "WHERE aw.workflow_asset_id = ? ORDER BY a.created_at DESC",
        (workflow_id,),
    )]
    api_row = None
    if row["canonical_archive_id"]:
        api_row = conn.execute(
            "SELECT aw.workflow_asset_id, aw.availability, aw.detail FROM archive_workflows aw "
            "WHERE aw.archive_id = ? AND aw.kind = 'api'",
            (row["canonical_archive_id"],),
        ).fetchone()
    dependencies = [dict(r) for r in conn.execute(
        "SELECT DISTINCT m.role, m.category, m.name, m.sha256, m.hash_status FROM models m "
        "JOIN image_models im ON im.model_id = m.id JOIN images i ON i.id = im.image_id "
        "WHERE i.archive_id = ? ORDER BY m.role, m.name",
        (row["canonical_archive_id"],),
    )]
    images = [r["id"] for r in conn.execute(
        "SELECT id FROM images WHERE archive_id = ? ORDER BY id", (row["canonical_archive_id"],)
    )]
    return {
        "id": row["id"],
        "kind": row["kind"],
        "name": row["name"] or _fallback_workflow_name(conn, workflow_id),
        "availability": row["availability"],
        "node_count": row["node_count"],
        "node_types": node_types,
        "content_hash": row["content_hash"],
        "canonical_archive_id": row["canonical_archive_id"],
        "canonical_relpath": row["canonical_relpath"],
        "api_availability": api_row["availability"] if api_row else "missing",
        "api_workflow_id": api_row["workflow_asset_id"] if api_row else None,
        "sources": sources,
        "dependencies": dependencies,
        "images": images,
        "usage_count": len(sources),
    }


def list_prompts(conn, page: Any = 1, page_size: Any = DEFAULT_PAGE_SIZE, q: str | None = None,
                 field: str = "both", sort: str = "last_used_at", order: str = "desc",
                 favorite: bool | None = None) -> dict:
    page, size = clamp_page(page, page_size)
    column = PROMPT_SORTS.get(sort, "last_used_at")
    direction = "ASC" if str(order).lower() == "asc" else "DESC"
    where = ["1 = 1"]
    params: list[Any] = []
    if q:
        like = f"%{q.strip()}%"
        if field == "positive":
            where.append("p.positive_text LIKE ?")
            params.append(like)
        elif field == "negative":
            where.append("p.negative_text LIKE ?")
            params.append(like)
        else:
            where.append("(COALESCE(p.title, '') LIKE ? OR p.positive_text LIKE ? OR p.negative_text LIKE ?)")
            params.extend([like, like, like])
    if favorite is not None:
        where.append("p.favorite = ?")
        params.append(1 if favorite else 0)
    clause = " AND ".join(where)
    total = conn.execute(f"SELECT COUNT(*) AS total FROM prompts p WHERE {clause}", params).fetchone()["total"]
    rows = conn.execute(
        f"SELECT p.*, (SELECT ip.image_id FROM image_prompts ip JOIN images i ON i.id = ip.image_id "
        f"JOIN archives a ON a.id = i.archive_id WHERE ip.prompt_row_id = p.id AND a.index_status = 'ok' "
        f"ORDER BY i.created_at DESC LIMIT 1) AS has_cover "
        f"FROM prompts p WHERE {clause} ORDER BY {column} {direction}, p.id {direction} LIMIT ? OFFSET ?",
        [*params, size, (page - 1) * size],
    ).fetchall()
    return {"items": [_prompt_dict(row) for row in rows], "total": total, "page": page,
            "page_size": size, "pages": max(1, (total + size - 1) // size)}


def get_prompt(conn, prompt_id: int) -> dict | None:
    row = conn.execute("SELECT * FROM prompts WHERE id = ?", (prompt_id,)).fetchone()
    if not row:
        return None
    data = _prompt_dict(row)
    data["images"] = [r["id"] for r in conn.execute(
        "SELECT i.id FROM image_prompts ip JOIN images i ON i.id = ip.image_id "
        "JOIN archives a ON a.id = i.archive_id WHERE ip.prompt_row_id = ? AND a.index_status = 'ok' "
        "ORDER BY i.created_at DESC LIMIT 60",
        (prompt_id,),
    )]
    data["archives"] = [dict(r) for r in conn.execute(
        "SELECT DISTINCT a.id, a.prompt_id, a.created_at FROM image_prompts ip "
        "JOIN images i ON i.id = ip.image_id JOIN archives a ON a.id = i.archive_id "
        "WHERE ip.prompt_row_id = ? ORDER BY a.created_at DESC",
        (prompt_id,),
    )]
    return data


def prompt_cover_image(conn, prompt_id: int) -> int | None:
    row = conn.execute(
        "SELECT i.id FROM image_prompts ip JOIN images i ON i.id = ip.image_id "
        "JOIN archives a ON a.id = i.archive_id WHERE ip.prompt_row_id = ? AND a.index_status = 'ok' "
        "ORDER BY i.created_at DESC LIMIT 1",
        (prompt_id,),
    ).fetchone()
    return row["id"] if row else None


def list_tags(conn) -> list[dict]:
    return [dict(r) for r in conn.execute(
        "SELECT t.id, t.name, COUNT(it.image_id) AS image_count FROM tags t "
        "LEFT JOIN image_tags it ON it.tag_id = t.id GROUP BY t.id ORDER BY t.name"
    )]


def list_folders(conn) -> list[dict]:
    return [dict(r) for r in conn.execute(
        "SELECT f.id, f.name, COUNT(i.id) AS image_count FROM folders f "
        "LEFT JOIN images i ON i.folder_id = f.id GROUP BY f.id ORDER BY f.name"
    )]


def create_tag(conn, name: str) -> dict:
    name = name.strip()
    if not name:
        raise ValueError("标签名不能为空")
    tag_id = _ensure_tag(conn, name)
    return {"id": tag_id, "name": name}


def rename_tag(conn, tag_id: int, name: str) -> dict | None:
    name = name.strip()
    if not name:
        raise ValueError("标签名不能为空")
    if not conn.execute("SELECT 1 FROM tags WHERE id = ?", (tag_id,)).fetchone():
        return None
    conn.execute("UPDATE tags SET name = ? WHERE id = ?", (name, tag_id))
    return {"id": tag_id, "name": name}


def delete_tag(conn, tag_id: int) -> bool:
    if not conn.execute("SELECT 1 FROM tags WHERE id = ?", (tag_id,)).fetchone():
        return False
    conn.execute("DELETE FROM tags WHERE id = ?", (tag_id,))
    return True


def create_folder(conn, name: str) -> dict:
    name = name.strip()
    if not name:
        raise ValueError("文件夹名不能为空")
    row = conn.execute("SELECT id FROM folders WHERE name = ?", (name,)).fetchone()
    if row:
        return {"id": row["id"], "name": name}
    cursor = conn.execute("INSERT INTO folders(name, created_at) VALUES(?, ?)", (name, now_iso()))
    return {"id": int(cursor.lastrowid), "name": name}


def rename_folder(conn, folder_id: int, name: str) -> dict | None:
    name = name.strip()
    if not name:
        raise ValueError("文件夹名不能为空")
    if not conn.execute("SELECT 1 FROM folders WHERE id = ?", (folder_id,)).fetchone():
        return None
    conn.execute("UPDATE folders SET name = ? WHERE id = ?", (name, folder_id))
    return {"id": folder_id, "name": name}


def delete_folder(conn, folder_id: int) -> bool:
    if not conn.execute("SELECT 1 FROM folders WHERE id = ?", (folder_id,)).fetchone():
        return False
    conn.execute("DELETE FROM folders WHERE id = ?", (folder_id,))
    return True


def dashboard(conn) -> dict:
    overview = stats(conn)
    recent_images = [_image_dict(row) for row in conn.execute(
        "SELECT i.*, a.prompt_id, a.archived_at FROM images i JOIN archives a ON a.id = i.archive_id "
        "WHERE a.index_status = 'ok' ORDER BY i.created_at DESC, i.id DESC LIMIT 12"
    )]
    recent_workflows = [
        {
            "id": item["id"],
            "name": item["name"],
            "node_count": item["node_count"],
            "node_types": item["node_types"],
            "usage_count": item["usage_count"],
            "last_used_at": item["last_used_at"],
            "cover_image_id": item["cover_image_id"],
        }
        for item in list_workflows(conn, page_size=6, sort="last_used_at", order="desc")["items"]
    ]
    favorite_prompts = [_prompt_dict(row) for row in conn.execute(
        "SELECT p.* FROM prompts p WHERE p.favorite = 1 ORDER BY p.last_used_at DESC, p.id DESC LIMIT 6"
    )]
    index = {
        "last_scan": get_state(conn, "last_scan"),
        "last_scan_stats": get_state(conn, "last_scan_stats"),
        "schema_version": get_state(conn, "schema_version"),
    }
    recent_errors = [dict(r) for r in conn.execute(
        "SELECT archive_relpath, index_status, index_error FROM archives "
        "WHERE index_status IN ('error', 'missing_source') ORDER BY indexed_at DESC LIMIT 10"
    )]
    return {
        "overview": overview,
        "recent_images": recent_images,
        "recent_workflows": recent_workflows,
        "favorite_prompts": favorite_prompts,
        "index": index,
        "recent_errors": recent_errors,
    }


def archived_prompt_ids(conn) -> set[str]:
    return {row["prompt_id"] for row in conn.execute(
        "SELECT prompt_id FROM archives WHERE index_status = 'ok'"
    )}


def search(conn, query: str, limit: int = 6) -> dict:
    like = f"%{query.strip()}%"
    images = [_image_dict(row) for row in conn.execute(
        "SELECT i.*, a.prompt_id, a.archived_at FROM images i JOIN archives a ON a.id = i.archive_id "
        "WHERE a.index_status = 'ok' AND (i.positive_prompt LIKE ? OR i.negative_prompt LIKE ? "
        "OR i.filename LIKE ?) ORDER BY i.created_at DESC LIMIT ?",
        (like, like, like, limit),
    )]
    workflows = [dict(r) for r in conn.execute(
        "SELECT wa.id, wa.name, wa.node_count, wa.availability FROM workflow_assets wa "
        "WHERE wa.kind = 'ui' AND (COALESCE(wa.name,'') LIKE ? OR COALESCE(wa.node_types_json,'') LIKE ?) LIMIT ?",
        (like, like, limit),
    )]
    prompts = [dict(r) for r in conn.execute(
        "SELECT p.id, p.positive_text, p.negative_text, p.usage_count, p.image_count, p.favorite "
        "FROM prompts p WHERE p.positive_text LIKE ? OR p.negative_text LIKE ? LIMIT ?",
        (like, like, limit),
    )]
    return {"query": query, "images": images, "workflows": workflows, "prompts": prompts}


def workflow_file_path(conn, workflow_id: int, kind: str = "ui") -> str | None:
    """Archive-relative path of the UI or API workflow JSON for a workflow asset."""
    row = conn.execute(
        "SELECT canonical_archive_id, canonical_relpath FROM workflow_assets WHERE id = ?",
        (workflow_id,),
    ).fetchone()
    if not row or not row["canonical_archive_id"]:
        return None
    relpath = row["canonical_relpath"]
    if kind == "api":
        alt = conn.execute(
            "SELECT aw.workflow_asset_id FROM archive_workflows aw "
            "WHERE aw.archive_id = ? AND aw.kind = 'api' LIMIT 1",
            (row["canonical_archive_id"],),
        ).fetchone()
        if not alt:
            return None
        asset = conn.execute(
            "SELECT canonical_relpath FROM workflow_assets WHERE id = ?", (alt["workflow_asset_id"],)
        ).fetchone()
        relpath = asset["canonical_relpath"] if asset else None
    if not relpath:
        return None
    archive = conn.execute(
        "SELECT archive_relpath FROM archives WHERE id = ?", (row["canonical_archive_id"],)
    ).fetchone()
    if not archive:
        return None
    return f"{archive['archive_relpath']}/{relpath}"


def workflow_source_dir(conn, workflow_id: int) -> Path | None:
    row = conn.execute(
        "SELECT a.archive_relpath, wa.canonical_relpath FROM workflow_assets wa "
        "JOIN archives a ON a.id = wa.canonical_archive_id WHERE wa.id = ?",
        (workflow_id,),
    ).fetchone()
    if not row or not row["archive_relpath"]:
        return None
    return Path(row["archive_relpath"]) / (row["canonical_relpath"] or "")


def image_paths(conn, image_id: int) -> dict | None:
    row = conn.execute(
        "SELECT i.image_relpath, i.thumb_relpath, i.filename, a.archive_relpath FROM images i "
        "JOIN archives a ON a.id = i.archive_id WHERE i.id = ?",
        (image_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "file_relpath": row["image_relpath"],
        "archive_relpath": row["archive_relpath"],
        "thumb_relpath": row["thumb_relpath"],
        "filename": row["filename"],
    }


# --------------------------------------------------------------------------- #
# deletion
# --------------------------------------------------------------------------- #

def _file_fingerprint(path: Path) -> dict | None:
    try:
        stat = path.stat()
    except OSError:
        return None
    return {"size": stat.st_size, "mtime_ns": stat.st_mtime_ns}


def _build_deletion_items(conn, image_id: int, roots: dict, batch_ids: set[int]) -> list[dict]:
    """Generate the per-file deletion list for one image, without deleting.

    ``archive_copy`` is the archival replica inside archive_root; ``source_output``
    is the original ComfyUI output (inside output_root) when it still exists and
    is not shared by another image outside this batch; ``temp`` entries come only
    from directly-evidenced run_temp_files rows. ``input`` is never included.
    """
    row = conn.execute(
        "SELECT i.image_relpath, i.output_subfolder, i.filename, a.archive_relpath FROM images i "
        "JOIN archives a ON a.id = i.archive_id WHERE i.id = ?",
        (image_id,),
    ).fetchone()
    if not row:
        return []

    items: list[dict] = []
    archive_root = roots.get("archive_root")
    output_root = roots.get("output_root")

    def add(kind: str, path: Path, rel: str) -> None:
        fingerprint = _file_fingerprint(path)
        items.append({
            "kind": kind,
            "target_path": str(path),
            "image_relpath": rel,
            "image_id": image_id,
            "fingerprint": fingerprint,
            "fingerprint_ok": 1 if fingerprint else 0,
        })

    rel = row["image_relpath"]
    archive_path = fs_guard.assert_within(archive_root, rel)
    if archive_path is not None:
        add("archive_copy", archive_path, rel)

    filename = row["filename"]
    subfolder = row["output_subfolder"]
    if filename:
        relpath = f"{subfolder}/{filename}" if subfolder else filename
        source = fs_guard.assert_within(output_root, relpath)
        if source is not None:
            peers = conn.execute("SELECT id FROM images WHERE filename = ?", (filename,)).fetchall()
            shared = any(int(peer["id"]) not in batch_ids for peer in peers)
            if not shared:
                add("source_output", source, relpath)

    for temp in conn.execute(
        "SELECT filename, subfolder, link_evidence FROM run_temp_files WHERE image_id = ?", (image_id,)
    ).fetchall():
        temp_rel = f"{temp['subfolder']}/{temp['filename']}" if temp["subfolder"] else temp["filename"]
        target = fs_guard.assert_within(roots.get("temp_root"), temp_rel)
        if target is not None:
            add("temp", target, temp_rel)
    return items


def preview_deletion(conn, image_ids: list[int], roots: dict) -> dict:
    """Create a pending deletion job with per-file items; delete nothing."""
    scope = "single" if len(image_ids) == 1 else "selection"
    batch_ids = {int(image_id) for image_id in image_ids}
    cursor = conn.execute(
        "INSERT INTO deletion_jobs(status, scope, created_at) VALUES('pending', ?, ?)",
        (scope, now_iso()),
    )
    job_id = int(cursor.lastrowid)
    items: list[dict] = []
    for image_id in batch_ids:
        for item in _build_deletion_items(conn, image_id, roots, batch_ids):
            conn.execute(
                "INSERT INTO deletion_items(job_id, image_id, image_relpath, kind, target_path, "
                "fingerprint_ok, fingerprint_json, result) VALUES(?, ?, ?, ?, ?, ?, ?, NULL)",
                (job_id, image_id, item["image_relpath"], item["kind"], item["target_path"],
                 item["fingerprint_ok"], json.dumps(item["fingerprint"], ensure_ascii=False)),
            )
            items.append(item)
    conn.execute("UPDATE deletion_jobs SET total_items = ? WHERE id = ?", (len(items), job_id))
    return {"job_id": job_id, "total_items": len(items), "items": items}


def execute_deletion(conn, job_id: int, roots: dict) -> dict:
    """Execute a pending deletion job idempotently, item by item."""
    job = conn.execute("SELECT * FROM deletion_jobs WHERE id = ?", (job_id,)).fetchone()
    if job is None:
        return {"status": "unknown", "job_id": job_id}
    if job["status"] in ("completed", "partial_success"):
        return {"status": job["status"], "job_id": job_id}

    conn.execute("UPDATE deletion_jobs SET status = 'running', started_at = COALESCE(started_at, ?) WHERE id = ?",
                 (now_iso(), job_id))
    success = skipped = failed = 0
    for item in conn.execute("SELECT * FROM deletion_items WHERE job_id = ?", (job_id,)).fetchall():
        if item["result"] in ("success", "skipped"):
            continue
        target = Path(item["target_path"]) if item["target_path"] else None
        result = "failed"
        reason = "target_path 为空"
        if target is not None:
            try:
                fingerprint = json.loads(item["fingerprint_json"] or "null")
            except ValueError:
                fingerprint = None
            if fingerprint:
                status = fs_guard.verify_fingerprint(
                    target, size=fingerprint.get("size"), mtime_ns=fingerprint.get("mtime_ns"),
                )
                if status != "ok":
                    result = "skipped"
                    reason = f"指纹不匹配（{status}）"
            if result == "failed":
                try:
                    if target.is_file():
                        target.unlink()
                        result = "success"
                        reason = ""
                    else:
                        result = "skipped"
                        reason = "文件已不存在"
                except OSError as exc:
                    result = "failed"
                    reason = str(exc)
        conn.execute(
            "UPDATE deletion_items SET result = ?, reason = ?, attempted_at = ? WHERE id = ?",
            (result, reason, now_iso(), item["id"]),
        )
        if result == "success":
            success += 1
        elif result == "skipped":
            skipped += 1
        else:
            failed += 1
        if item["kind"] == "archive_copy" and result == "success" and item["image_id"]:
            conn.execute("DELETE FROM images WHERE id = ?", (item["image_id"],))

    status = "completed" if failed == 0 else "partial_success"
    conn.execute(
        "UPDATE deletion_jobs SET status = ?, success_count = ?, skipped_count = ?, "
        "failed_count = ?, finished_at = ? WHERE id = ?",
        (status, success, skipped, failed, now_iso(), job_id),
    )
    return {"status": status, "job_id": job_id, "success": success, "skipped": skipped, "failed": failed}


def unlink_image(conn, image_id: int) -> bool:
    """Detach a image from its workflow/run relations; never delete files."""
    row = conn.execute("SELECT id FROM images WHERE id = ?", (image_id,)).fetchone()
    if row is None:
        return False
    conn.execute("UPDATE images SET workflow_run_id = NULL WHERE id = ?", (image_id,))
    conn.execute("DELETE FROM archive_workflows WHERE archive_id = "
                 "(SELECT archive_id FROM images WHERE id = ?)", (image_id,))
    return True
