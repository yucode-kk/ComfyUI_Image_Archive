"""Health, dashboard and aggregated search."""
from __future__ import annotations

import asyncio
from datetime import datetime

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard

HISTORY_LIMIT = 200
UNARCHIVED_SAMPLE = 50


def register(table) -> None:
    @table.get(PREFIX + "/health")
    @guard
    async def health(request):
        status = plugin_runtime.get_runtime().status()
        status["ok"] = bool(status.get("config_ok") and not status.get("catalog_error"))
        return web.json_response(status)

    @table.get(PREFIX + "/dashboard/summary")
    @guard
    async def dashboard_summary(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response(repositories.dashboard(conn))
        finally:
            conn.close()

    @table.get(PREFIX + "/dashboard/status")
    @guard
    async def dashboard_status(request):
        rt = plugin_runtime.get_runtime()
        status = rt.status()
        if rt.config and rt.archive_root:
            conn = rt.connect()
            try:
                status["index"]["last_scan"] = repositories.get_state(conn, "last_scan")
                status["recent_errors"] = [dict(row) for row in conn.execute(
                    "SELECT archive_relpath, index_status, index_error FROM archives "
                    "WHERE index_status IN ('error', 'missing_source') ORDER BY indexed_at DESC LIMIT 10"
                )]
            finally:
                conn.close()
        return web.json_response(status)

    @table.get(PREFIX + "/dashboard/coverage")
    @guard
    async def dashboard_coverage(request):
        """How much of ComfyUI's current history actually made it into the archive.

        ComfyUI keeps history in memory only, so this is a live diff, not a
        stored fact. When the probe fails the answer is "cannot check", never
        "fully archived".
        """
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            archived = repositories.archived_prompt_ids(conn)
        finally:
            conn.close()
        loop = asyncio.get_running_loop()
        probe = await loop.run_in_executor(None, rt.fetch_history_ids, HISTORY_LIMIT)
        checked_at = datetime.now().replace(microsecond=0).isoformat()
        if not probe["ok"]:
            return web.json_response({
                "checked_at": checked_at,
                "available": False,
                "error": probe["error"],
                "history_total": None,
                "archived_total": len(archived),
                "unarchived_count": None,
                "unarchived": [],
                "note": "无法读取 ComfyUI history，暂不可核对覆盖范围",
            })
        unarchived = [pid for pid in probe["prompt_ids"] if pid not in archived]
        return web.json_response({
            "checked_at": checked_at,
            "available": True,
            "error": None,
            "history_total": len(probe["prompt_ids"]),
            "archived_total": len(archived),
            "unarchived_count": len(unarchived),
            "unarchived": unarchived[:UNARCHIVED_SAMPLE],
            "note": (
                "归档来源为 ComfyUI /history 轮询；history 仅驻留内存，重启即清空，"
                "首次启动前的既有历史标记为 baseline_skipped，不会补档。"
            ),
        })

    @table.get(PREFIX + "/search")
    @guard
    async def search(request):
        query = (request.query.get("q") or "").strip()
        if not query:
            raise RuntimeErrorWithCode("invalid_query", "缺少搜索关键词 q", 400)
        try:
            limit = min(20, max(1, int(request.query.get("limit", 6))))
        except ValueError:
            limit = 6
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response(repositories.search(conn, query, limit))
        finally:
            conn.close()
