"""Lightweight catalog backup, restore and retention.

Backups copy only the Catalog SQLite database and its management data; the
original images, thumbnails and archive directories are never touched. The
backup is created with SQLite's Online Backup API (WAL-safe), then verified
with ``PRAGMA integrity_check`` and a SHA-256 digest before it is registered.
"""
from __future__ import annotations

import hashlib
import sqlite3
from datetime import datetime
from pathlib import Path

from .database import connect


class BackupError(Exception):
    """A backup or restore operation failed; the source database is untouched."""


def _now_stamp() -> str:
    return datetime.now().strftime("%Y%m%d-%H%M%S")


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(8 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _integrity_ok(path: Path) -> bool:
    conn = sqlite3.connect(str(path))
    try:
        row = conn.execute("PRAGMA integrity_check").fetchone()
        return row is not None and row[0] == "ok"
    except sqlite3.DatabaseError:
        return False
    finally:
        conn.close()


def _record(conn, kind: str, path: str, sha256: str, integrity_ok: bool, size_bytes: int) -> int:
    cursor = conn.execute(
        "INSERT INTO backup_records(kind, path, sha256, integrity_ok, size_bytes, created_at, retained) "
        "VALUES(?, ?, ?, ?, ?, ?, 1)",
        (kind, path, sha256, 1 if integrity_ok else 0, size_bytes, datetime.now().astimezone().isoformat(timespec="seconds")),
    )
    return int(cursor.lastrowid)


def backup_catalog(db_path: Path, backup_dir: Path, kind: str) -> dict:
    """Copy the catalog into ``backup_dir`` and register the result.

    Returns ``{"path", "sha256", "integrity_ok", "size_bytes", "kind"}``.
    Raises ``BackupError`` on failure; a failed backup is never registered and
    never updates the last-successful-backup timestamp.
    """
    db_path = Path(db_path)
    backup_dir = Path(backup_dir)
    try:
        backup_dir.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        raise BackupError(f"备份目录不可用：{exc}") from exc

    tmp = backup_dir / f".{kind}.{_now_stamp()}.tmp.sqlite3"
    source = sqlite3.connect(str(db_path))
    try:
        dest = sqlite3.connect(str(tmp))
        try:
            source.backup(dest)
        finally:
            dest.close()
    except sqlite3.Error as exc:
        tmp.unlink(missing_ok=True)
        raise BackupError(f"备份失败：{exc}") from exc
    finally:
        source.close()

    try:
        integrity = _integrity_ok(tmp)
        digest = _sha256_file(tmp)
        size = tmp.stat().st_size
        final_name = f"catalog-{kind}-{_now_stamp()}-{digest[:8]}.sqlite3"
        final = backup_dir / final_name
        tmp.replace(final)
    except OSError as exc:
        tmp.unlink(missing_ok=True)
        raise BackupError(f"备份失败：{exc}") from exc

    conn = connect(db_path)
    try:
        with conn:
            record_id = _record(conn, kind, str(final), digest, integrity, size)
    finally:
        conn.close()

    return {"id": record_id, "path": str(final), "sha256": digest, "integrity_ok": integrity,
            "size_bytes": size, "kind": kind}


def restore_catalog(db_path: Path, backup_path: Path, backup_dir: Path) -> dict:
    """Restore ``db_path`` from ``backup_path`` after backing up the current DB.

    The current catalog is first backed up as ``pre_restore``; a corrupt
    ``backup_path`` is rejected before anything is written, leaving the current
    database untouched.
    """
    db_path = Path(db_path)
    backup_path = Path(backup_path)
    backup_dir = Path(backup_dir)

    if not backup_path.is_file():
        raise BackupError(f"备份文件不存在：{backup_path}")
    if not _integrity_ok(backup_path):
        raise BackupError("备份文件完整性校验失败，已拒绝恢复")

    pre = backup_catalog(db_path, backup_dir, "pre_restore")

    source = sqlite3.connect(str(backup_path))
    try:
        dest = sqlite3.connect(str(db_path))
        try:
            source.backup(dest)
        finally:
            dest.close()
    except sqlite3.Error as exc:
        raise BackupError(f"恢复失败：{exc}") from exc
    finally:
        source.close()

    for suffix in ("-wal", "-shm"):
        Path(str(db_path) + suffix).unlink(missing_ok=True)

    return {"restored": True, "pre_restore_backup": pre["path"]}


def prune_backups(backup_dir: Path, daily_keep: int = 7, weekly_keep: int = 4) -> dict:
    """Delete out-of-policy daily/weekly backups, keeping the newest N of each.

    Only ``daily`` and ``weekly`` participate; ``pre_migration``/``pre_restore``
    are never cleaned. Files are deleted and their ``backup_records`` rows are
    marked ``retained=0`` (kept for the audit trail). If the newest backup's
    integrity check failed, nothing is cleaned.
    """
    backup_dir = Path(backup_dir)
    db_path = backup_dir.parent / "catalog.sqlite3"

    if not db_path.is_file():
        return {"daily_removed": 0, "weekly_removed": 0}

    conn = connect(db_path)
    try:
        latest = conn.execute(
            "SELECT integrity_ok FROM backup_records WHERE kind IN ('daily','weekly') "
            "ORDER BY id DESC LIMIT 1"
        ).fetchone()
        if latest is not None and not latest["integrity_ok"]:
            return {"daily_removed": 0, "weekly_removed": 0}

        removed = {"daily": 0, "weekly": 0}
        for kind, keep in (("daily", daily_keep), ("weekly", weekly_keep)):
            rows = conn.execute(
                "SELECT id, path FROM backup_records WHERE kind = ? AND retained = 1 ORDER BY id DESC",
                (kind,),
            ).fetchall()
            for row in rows[keep:]:
                Path(row["path"]).unlink(missing_ok=True)
                conn.execute("UPDATE backup_records SET retained = 0 WHERE id = ?", (row["id"],))
                removed[kind] += 1
        conn.commit()
        return {"daily_removed": removed["daily"], "weekly_removed": removed["weekly"]}
    finally:
        conn.close()


def maybe_backup_now(db_path: Path, backup_dir: Path, max_age_hours: int = 24) -> dict:
    """Run a daily backup when the last successful one is older than ``max_age_hours``.

    Returns ``{"ran": bool, ...}``. Used by the plugin's startup thread so a
    fresh install or a long-idle catalog gets a baseline backup without blocking
    ComfyUI. A failure never records a new success timestamp.
    """
    db_path = Path(db_path)
    conn = connect(db_path)
    try:
        row = conn.execute(
            "SELECT value FROM index_state WHERE key = 'last_backup_status'"
        ).fetchone()
    finally:
        conn.close()

    if row and row["value"]:
        try:
            last = datetime.fromisoformat(row["value"])
            age = (datetime.now().astimezone() - last).total_seconds()
            if age < max_age_hours * 3600:
                return {"ran": False}
        except ValueError:
            pass

    result = backup_catalog(db_path, backup_dir, "daily")
    conn = connect(db_path)
    try:
        with conn:
            conn.execute(
                "INSERT INTO index_state(key, value) VALUES('last_backup_status', ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (datetime.now().astimezone().isoformat(timespec="seconds"),),
            )
    finally:
        conn.close()
    return {"ran": True, **result}
