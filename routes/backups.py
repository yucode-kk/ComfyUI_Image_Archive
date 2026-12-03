"""Catalog backup / restore endpoints."""
from __future__ import annotations

from pathlib import Path

from aiohttp import web

from .. import plugin_runtime
from ..catalog import backup, repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, require_write


def _backup_dir(rt) -> Path:
    if not rt.db_path:
        raise RuntimeErrorWithCode("config_missing", rt.config_error or "归档目录未配置", 503)
    return rt.db_path.parent / "backups"


def register(table) -> None:
    @table.get(PREFIX + "/admin/backups")
    @guard
    async def list_backups(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            rows = conn.execute(
                "SELECT id, kind, path, sha256, integrity_ok, size_bytes, created_at, retained "
                "FROM backup_records ORDER BY id DESC"
            ).fetchall()
            return web.json_response({"items": [dict(r) for r in rows]})
        finally:
            conn.close()

    @table.post(PREFIX + "/admin/backups")
    @guard
    async def create_backup(request):
        require_write(request)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        try:
            result = backup.backup_catalog(rt.db_path, _backup_dir(rt), "daily")
        except backup.BackupError as exc:
            raise RuntimeErrorWithCode("backup_failed", str(exc), 500)
        conn = rt.connect()
        try:
            with conn:
                repositories.set_state(conn, "last_backup_status", repositories.now_iso())
        finally:
            conn.close()
        return web.json_response(result)

    @table.post(PREFIX + r"/admin/backups/{backup_id:\d+}/restore")
    @guard
    async def restore_backup(request):
        require_write(request)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            row = conn.execute(
                "SELECT path FROM backup_records WHERE id = ?", (int(request.match_info["backup_id"]),)
            ).fetchone()
        finally:
            conn.close()
        if row is None:
            raise RuntimeErrorWithCode("not_found", "备份记录不存在", 404)
        try:
            result = backup.restore_catalog(rt.db_path, Path(row["path"]), _backup_dir(rt))
        except backup.BackupError as exc:
            raise RuntimeErrorWithCode("restore_failed", str(exc), 500)
        return web.json_response(result)

    @table.get(PREFIX + "/admin/backup-status")
    @guard
    async def backup_status(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            latest = conn.execute(
                "SELECT created_at, integrity_ok FROM backup_records "
                "WHERE kind IN ('daily','weekly') ORDER BY id DESC LIMIT 1"
            ).fetchone()
        finally:
            conn.close()
        return web.json_response({
            "last_backup": latest["created_at"] if latest else None,
            "last_backup_ok": bool(latest["integrity_ok"]) if latest else None,
        })
