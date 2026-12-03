"""Workflow library: listing, detail and the raw JSON the frontend loads."""
from __future__ import annotations

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write


def register(table) -> None:
    @table.get(PREFIX + "/workflows")
    @guard
    async def list_workflows(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response(repositories.list_workflows(
                conn,
                page=request.query.get("page", 1),
                page_size=request.query.get("page_size", 60),
                q=(request.query.get("q") or "").strip() or None,
                sort=request.query.get("sort", "last_used_at"),
                order=request.query.get("order", "desc"),
                availability=request.query.get("availability") or None,
                kind=request.query.get("kind", "ui"),
            ))
        finally:
            conn.close()

    @table.get(PREFIX + r"/workflows/{workflow_id:\d+}")
    @guard
    async def workflow_detail(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            data = repositories.get_workflow(conn, int(request.match_info["workflow_id"]))
            if data is None:
                raise RuntimeErrorWithCode("not_found", "工作流不存在", 404)
            return web.json_response(data)
        finally:
            conn.close()

    @table.patch(PREFIX + r"/workflows/{workflow_id:\d+}/annotations")
    @guard
    async def workflow_annotations(request):
        require_write(request)
        payload = await read_json(request)
        alias = payload.get("alias")
        if "alias" in payload and alias is not None and not isinstance(alias, str):
            raise RuntimeErrorWithCode("invalid_payload", "alias 必须是字符串或 null", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                updated = repositories.update_workflow_alias(conn, int(request.match_info["workflow_id"]), alias)
            if updated is None:
                raise RuntimeErrorWithCode("not_found", "工作流不存在", 404)
            return web.json_response(updated)
        finally:
            conn.close()

    @table.get(PREFIX + r"/workflows/{workflow_id:\d+}/file")
    @guard
    async def workflow_file(request):
        kind = request.query.get("kind", "ui")
        if kind not in ("ui", "api"):
            raise RuntimeErrorWithCode("invalid_query", "kind 只能是 ui 或 api", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            relpath = repositories.workflow_file_path(conn, int(request.match_info["workflow_id"]), kind)
        finally:
            conn.close()
        path = rt.resolve_archive_path(relpath)
        if path is None:
            raise RuntimeErrorWithCode("not_found", "工作流文件不可用", 404)
        try:
            body = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:
            raise RuntimeErrorWithCode("unreadable", f"工作流文件无法读取：{exc}", 500)
        return web.Response(body=body, content_type="application/json", charset="utf-8")
