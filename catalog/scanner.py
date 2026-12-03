"""Filesystem scanner that keeps the catalog in sync with the archive root.

The archive directories are the source of truth. A task directory is skipped
when its ``manifest.json`` fingerprint (mtime + size) still matches the indexed
row, so repeated scans are cheap and never touch user annotations.
"""
from __future__ import annotations

import hashlib
import os
import time
from pathlib import Path
from typing import Any, Callable, Iterator

from . import repositories
from .database import connect, fts_available, init_db
from .normalizer import NORMALIZER_VERSION, normalize_archive

THUMB_DIR = Path(".image_archive") / "thumbnails"
THUMB_MAX_EDGE = 640
IGNORED_DIRS = {"outputs", "__pycache__", ".git"}


def iter_task_dirs(root: Path) -> Iterator[Path]:
    root = Path(root)
    for current, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith(".") and d not in IGNORED_DIRS)
        if "metadata.json" in filenames:
            yield Path(current)


def manifest_fingerprint(task_dir: Path) -> tuple[int | None, int | None]:
    try:
        stat = (Path(task_dir) / "manifest.json").stat()
        return stat.st_mtime_ns, stat.st_size
    except OSError:
        return None, None


def thumb_key(archive_relpath: str, image_relpath: str) -> str:
    return hashlib.sha256(f"{archive_relpath}/{image_relpath}".encode("utf-8")).hexdigest()


def ensure_thumb(root: Path, source: Path, key: str) -> str | None:
    root = Path(root)
    rel = THUMB_DIR / key[:2] / f"{key[:16]}.webp"
    dest = root / rel
    if dest.is_file() and dest.stat().st_size > 0:
        return rel.as_posix()
    try:
        from PIL import Image

        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(".tmp")
        with Image.open(source) as image:
            image = image.convert("RGB")
            image.thumbnail((THUMB_MAX_EDGE, THUMB_MAX_EDGE), Image.LANCZOS)
            image.save(tmp, "WEBP", quality=82, method=4)
        os.replace(tmp, dest)
        return rel.as_posix()
    except Exception:
        return None


def _attach_thumbs(root: Path, data: dict) -> int:
    count = 0
    for image in data["images"]:
        key = thumb_key(data["archive_relpath"], image["relpath"])
        thumb = ensure_thumb(root, root / data["archive_relpath"] / image["relpath"], key)
        image["thumb_relpath"] = thumb
        if thumb:
            count += 1
    return count


def _rebuild_search(conn, enabled: bool) -> None:
    if not enabled:
        return
    conn.execute("DELETE FROM search_fts")
    conn.executemany(
        "INSERT INTO search_fts(kind, ref_id, text) VALUES('image', ?, ?)",
        conn.execute(
            "SELECT CAST(id AS TEXT), COALESCE(filename,'') || ' ' || COALESCE(positive_prompt,'') || ' ' || COALESCE(negative_prompt,'') FROM images"
        ).fetchall(),
    )
    conn.executemany(
        "INSERT INTO search_fts(kind, ref_id, text) VALUES('prompt', ?, ?)",
        conn.execute(
            "SELECT CAST(id AS TEXT), COALESCE(positive_text,'') || ' ' || COALESCE(negative_text,'') FROM prompts"
        ).fetchall(),
    )
    conn.executemany(
        "INSERT INTO search_fts(kind, ref_id, text) VALUES('workflow', ?, ?)",
        conn.execute(
            "SELECT CAST(id AS TEXT), COALESCE(name,'') || ' ' || COALESCE(node_types_json,'') FROM workflow_assets"
        ).fetchall(),
    )


def scan(
    archive_root: Path,
    db_path: Path | None = None,
    force: bool = False,
    progress: Callable[[dict], None] | None = None,
) -> dict[str, Any]:
    root = Path(archive_root)
    db_path = Path(db_path) if db_path else root / ".image_archive" / "catalog.sqlite3"
    init_db(db_path)
    conn = connect(db_path)
    stats: dict[str, Any] = {"seen": 0, "indexed": 0, "skipped": 0, "failed": 0,
                             "removed": 0, "images": 0, "thumbs": 0, "started": time.time(),
                             "normalizer_version": NORMALIZER_VERSION}
    errors: list[dict] = []
    try:
        present: set[str] = set()
        # A normalizer upgrade invalidates every manifest fingerprint: the task
        # directories did not change, only our understanding of them.
        if not force and repositories.get_state(conn, "normalizer_version") != NORMALIZER_VERSION:
            force = True
        for task_dir in iter_task_dirs(root):
            stats["seen"] += 1
            rel = task_dir.relative_to(root).as_posix()
            present.add(rel)
            fingerprint = manifest_fingerprint(task_dir)
            row = conn.execute(
                "SELECT id, manifest_mtime_ns, manifest_size, index_status FROM archives WHERE archive_relpath = ?",
                (rel,),
            ).fetchone()
            if (
                row
                and not force
                and row["index_status"] == "ok"
                and row["manifest_mtime_ns"] == fingerprint[0]
                and row["manifest_size"] == fingerprint[1]
            ):
                stats["skipped"] += 1
                continue
            try:
                data = normalize_archive(task_dir, root)
                stats["thumbs"] += _attach_thumbs(root, data)
                with conn:
                    repositories.upsert_archive(conn, data)
                stats["indexed"] += 1
                stats["images"] += len(data["images"])
            except Exception as exc:  # keep scanning; surface the failure in the UI
                stats["failed"] += 1
                errors.append({"archive": rel, "error": f"{type(exc).__name__}: {exc}"})
                with conn:
                    repositories.record_failure(conn, rel, fingerprint, f"{type(exc).__name__}: {exc}")
            if progress:
                progress({"seen": stats["seen"], "indexed": stats["indexed"], "failed": stats["failed"]})

        for row in conn.execute(
            "SELECT id, archive_relpath FROM archives WHERE index_status <> 'missing_source'"
        ).fetchall():
            if row["archive_relpath"] not in present:
                with conn:
                    repositories.mark_missing(conn, row["id"])
                stats["removed"] += 1

        with conn:
            repositories.recount_prompts(conn)
            repositories.prune_empty_workflows(conn)
            _rebuild_search(conn, fts_available(conn))
            repositories.set_state(conn, "last_scan", repositories.now_iso())
            repositories.set_state(conn, "last_scan_stats", str(stats))
            repositories.set_state(conn, "normalizer_version", NORMALIZER_VERSION)
        stats["duration"] = round(time.time() - stats["started"], 3)
        stats["errors"] = errors[:20]
        return stats
    finally:
        conn.close()
