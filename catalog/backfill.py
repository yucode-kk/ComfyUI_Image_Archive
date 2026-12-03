# -*- coding: utf-8 -*-
"""Backfill per-image sampling parameters into already-archived tasks.

Historical archives keep the original image, ``workflow_api.json`` and their
metadata, so the parameters can be recomputed without copying anything again.
Only missing ``sampling_parameters`` blocks are written; existing ones are left
untouched, and the original image bytes are never rewritten.
"""
from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from ..archive_engine.archiver import update_manifest, write_json
from ..archive_engine.sampling import SAMPLING_FIELDS, STATUS_COMPLETE, STATUS_UNAVAILABLE
from .normalizer import normalize_archive
from .scanner import iter_task_dirs


def _has_values(block: Any) -> bool:
    if not isinstance(block, dict):
        return False
    return any(block.get(field) is not None for field in SAMPLING_FIELDS)


def _task_status(statuses: list[str], updated: int) -> str:
    if not updated:
        return "skipped"
    if statuses and all(status == STATUS_COMPLETE for status in statuses):
        return "success"
    return "partial"


def backfill_task(task_dir: Path, archive_root: Path, write_metadata: bool = True) -> dict:
    """Extract and persist one task's per-image sampling parameters."""
    task_dir = Path(task_dir)
    archive_root = Path(archive_root)
    relpath = task_dir.relative_to(archive_root).as_posix()
    try:
        data = normalize_archive(task_dir, archive_root)
        metadata_path = task_dir / "metadata.json"
        metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    except Exception as exc:  # one broken task must not stop the whole run
        return {"archive": relpath, "status": "failed", "updated": 0, "images": 0,
                "error": f"{type(exc).__name__}: {exc}"}
    if not isinstance(metadata, dict):
        return {"archive": relpath, "status": "failed", "updated": 0, "images": 0,
                "error": "metadata.json 不是对象"}

    by_relpath = {image["relpath"]: image for image in data["images"]}
    updated = 0
    statuses: list[str] = []
    entries = metadata.get("outputs") if isinstance(metadata.get("outputs"), list) else []
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        rel = entry.get("archive_path") or entry.get("path")
        image = by_relpath.get(str(rel).replace("\\", "/")) if rel else None
        if image is None:
            continue
        sampling = image.get("sampling") or {}
        status = str(sampling.get("status") or STATUS_UNAVAILABLE)
        statuses.append(status)
        if status == STATUS_UNAVAILABLE:
            continue
        if _has_values(entry.get("sampling_parameters")):
            continue
        entry["sampling_parameters"] = sampling
        updated += 1

    if updated and write_metadata:
        write_json(metadata_path, metadata)
        update_manifest(task_dir)
    return {
        "archive": relpath,
        "status": _task_status(statuses, updated),
        "updated": updated,
        "images": len(statuses),
    }


def backfill_sampling(archive_root: Path, db_path: Path | None = None, *,
                      write_metadata: bool = True, index: bool = True) -> dict:
    """Backfill every task under ``archive_root`` and optionally re-index."""
    root = Path(archive_root)
    started = time.time()
    result: dict[str, Any] = {
        "archive_root": str(root), "tasks": 0, "success": 0, "partial": 0,
        "skipped": 0, "failed": 0, "images_updated": 0, "errors": [],
    }
    for task_dir in iter_task_dirs(root):
        result["tasks"] += 1
        outcome = backfill_task(task_dir, root, write_metadata=write_metadata)
        result[outcome["status"]] += 1
        result["images_updated"] += outcome["updated"]
        if outcome["status"] == "failed":
            result["errors"].append({"archive": outcome["archive"], "error": outcome.get("error")})
    if index and not write_metadata:
        result["index"] = {"skipped": "dry-run"}
    elif index:
        from .scanner import scan

        catalog = Path(db_path) if db_path else root / ".image_archive" / "catalog.sqlite3"
        result["index"] = scan(root, catalog, force=True)
    result["duration"] = round(time.time() - started, 3)
    return result
