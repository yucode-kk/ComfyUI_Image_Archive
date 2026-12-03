"""Tag / folder management and manual reindex endpoints."""
from __future__ import annotations

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write

NAME_LIMIT = 64


def _name(payload: dict) -> str:
    name = str(payload.get("name") or "").strip()
    if not name:
        raise RuntimeErrorWithCode("invalid_payload", "name 不能为空", 400)
    if len(name) > NAME_LIMIT:
        raise RuntimeErrorWithCode("invalid_payload", f"name 最长 {NAME_LIMIT} 个字符", 400)
    return name


def _folder_id(payload: dict) -> int | None:
    value = payload.get("folder_id")
    if value in (None, ""):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        raise RuntimeErrorWithCode("invalid_payload", "folder_id 必须是整数", 400)


def register(table) -> None:
    @table.get(PREFIX + "/tags")
    @guard
    async def list_tags(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response({"items": repositories.list_tags(conn)})
        finally:
            conn.close()

    @table.post(PREFIX + "/tags")
    @guard
    async def create_tag(request):
        require_write(request)
        name = _name(await read_json(request))
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                return web.json_response(repositories.create_tag(conn, name), status=201)
        finally:
            conn.close()

    @table.patch(PREFIX + r"/tags/{tag_id:\d+}")
    @guard
    async def rename_tag(request):
        require_write(request)
        name = _name(await read_json(request))
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                updated = repositories.rename_tag(conn, int(request.match_info["tag_id"]), name)
            if updated is None:
                raise RuntimeErrorWithCode("not_found", "标签不存在", 404)
            return web.json_response(updated)
        finally:
            conn.close()

    @table.delete(PREFIX + r"/tags/{tag_id:\d+}")
    @guard
    async def delete_tag(request):
        require_write(request)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                deleted = repositories.delete_tag(conn, int(request.match_info["tag_id"]))
            if not deleted:
                raise RuntimeErrorWithCode("not_found", "标签不存在", 404)
            return web.json_response({"deleted": True})
        finally:
            conn.close()

    @table.get(PREFIX + "/folders")
    @guard
    async def list_folders(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response({"items": repositories.list_folders(conn)})
        finally:
            conn.close()

    @table.post(PREFIX + "/folders")
    @guard
    async def create_folder(request):
        require_write(request)
        name = _name(await read_json(request))
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                return web.json_response(repositories.create_folder(conn, name), status=201)
        finally:
            conn.close()

    @table.patch(PREFIX + r"/folders/{folder_id:\d+}")
    @guard
    async def rename_folder(request):
        require_write(request)
        name = _name(await read_json(request))
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                updated = repositories.rename_folder(conn, int(request.match_info["folder_id"]), name)
            if updated is None:
                raise RuntimeErrorWithCode("not_found", "文件夹不存在", 404)
            return web.json_response(updated)
        finally:
            conn.close()

    @table.delete(PREFIX + r"/folders/{folder_id:\d+}")
    @guard
    async def delete_folder(request):
        require_write(request)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                deleted = repositories.delete_folder(conn, int(request.match_info["folder_id"]))
            if not deleted:
                raise RuntimeErrorWithCode("not_found", "文件夹不存在", 404)
            return web.json_response({"deleted": True})
        finally:
            conn.close()

    @table.post(PREFIX + "/admin/reindex")
    @guard
    async def reindex(request):
        require_write(request)
        payload = await read_json(request) if request.can_read_body else {}
        force = bool(payload.get("force"))
        result = plugin_runtime.get_runtime().request_scan(force=force)
        return web.json_response(result, status=202)

    @table.get(PREFIX + "/admin/index-status")
    @guard
    async def index_status(request):
        rt = plugin_runtime.get_runtime()
        status = rt.index_status()
        if rt.archive_root and not rt.catalog_error:
            conn = rt.connect()
            try:
                status["stats"] = repositories.stats(conn)
            finally:
                conn.close()
        return web.json_response(status)
