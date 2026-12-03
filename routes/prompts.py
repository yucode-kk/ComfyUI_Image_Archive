"""Prompt library."""
from __future__ import annotations

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write


def register(table) -> None:
    @table.get(PREFIX + "/prompts")
    @guard
    async def list_prompts(request):
        field = request.query.get("field", "both")
        if field not in ("positive", "negative", "both"):
            raise RuntimeErrorWithCode("invalid_query", "field 只能是 positive/negative/both", 400)
        favorite = request.query.get("favorite")
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response(repositories.list_prompts(
                conn,
                page=request.query.get("page", 1),
                page_size=request.query.get("page_size", 60),
                q=(request.query.get("q") or "").strip() or None,
                field=field,
                sort=request.query.get("sort", "last_used_at"),
                order=request.query.get("order", "desc"),
                favorite=None if favorite in (None, "") else favorite.lower() in ("1", "true", "yes"),
            ))
        finally:
            conn.close()

    @table.get(PREFIX + r"/prompts/{prompt_id:\d+}/cover")
    @guard
    async def prompt_cover(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            image_id = repositories.prompt_cover_image(conn, int(request.match_info["prompt_id"]))
        finally:
            conn.close()
        if image_id is None:
            raise RuntimeErrorWithCode("not_found", "该提示词没有关联图片", 404)
        raise web.HTTPFound(f"{PREFIX}/images/{image_id}/thumbnail")

    @table.get(PREFIX + r"/prompts/{prompt_id:\d+}")
    @guard
    async def prompt_detail(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            data = repositories.get_prompt(conn, int(request.match_info["prompt_id"]))
            if data is None:
                raise RuntimeErrorWithCode("not_found", "提示词不存在", 404)
            return web.json_response(data)
        finally:
            conn.close()

    @table.patch(PREFIX + r"/prompts/{prompt_id:\d+}/annotations")
    @guard
    async def prompt_annotations(request):
        require_write(request)
        payload = await read_json(request)
        favorite = payload.get("favorite")
        title = payload.get("title")
        if "title" in payload and title is not None and not isinstance(title, str):
            raise RuntimeErrorWithCode("invalid_payload", "title 必须是字符串或 null", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                updated = repositories.update_prompt_annotations(
                    conn, int(request.match_info["prompt_id"]),
                    favorite=bool(favorite) if favorite is not None else None,
                    title=title,
                    title_touched="title" in payload,
                )
            if updated is None:
                raise RuntimeErrorWithCode("not_found", "提示词不存在", 404)
            return web.json_response(updated)
        finally:
            conn.close()
