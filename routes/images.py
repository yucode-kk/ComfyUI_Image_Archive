"""Image listing, detail and binary delivery."""
from __future__ import annotations

import mimetypes

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write

MAX_BATCH = 500


def _bool_param(value: str | None) -> bool | None:
    if value is None or value == "":
        return None
    return value.lower() in ("1", "true", "yes", "on")


def _int_param(value: str | None) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except ValueError:
        raise RuntimeErrorWithCode("invalid_query", f"参数必须是整数：{value}", 400)


def _decorate(item: dict) -> dict:
    if "id" in item:
        item["thumbnail_url"] = f"{PREFIX}/images/{item['id']}/thumbnail"
        item["file_url"] = f"{PREFIX}/images/{item['id']}/file"
    return item


def _file_response(path) -> web.FileResponse:
    guessed = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    return web.FileResponse(path, headers={
        "Content-Type": guessed,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
    })


def register(table) -> None:
    @table.get(PREFIX + "/images/filters")
    @guard
    async def filters(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            return web.json_response(repositories.image_filters(conn))
        finally:
            conn.close()

    @table.get(PREFIX + "/images/ids")
    @guard
    async def image_ids(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            result = repositories.image_ids(
                conn,
                q=(request.query.get("q") or "").strip() or None,
                sort=request.query.get("sort", "created_at"),
                order=request.query.get("order", "desc"),
                model=request.query.get("model") or None,
                sampler=request.query.get("sampler") or None,
                favorite=_bool_param(request.query.get("favorite")),
                folder_id=_int_param(request.query.get("folder_id")),
                tag=request.query.get("tag") or None,
                archive_id=_int_param(request.query.get("archive_id")),
                metadata_source=request.query.get("metadata_source") or None,
            )
            return web.json_response(result)
        finally:
            conn.close()

    @table.get(PREFIX + "/images")
    @guard
    async def list_images(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            result = repositories.list_images(
                conn,
                page=request.query.get("page", 1),
                page_size=request.query.get("page_size", 60),
                q=(request.query.get("q") or "").strip() or None,
                sort=request.query.get("sort", "created_at"),
                order=request.query.get("order", "desc"),
                model=request.query.get("model") or None,
                sampler=request.query.get("sampler") or None,
                favorite=_bool_param(request.query.get("favorite")),
                folder_id=_int_param(request.query.get("folder_id")),
                tag=request.query.get("tag") or None,
                archive_id=_int_param(request.query.get("archive_id")),
                metadata_source=request.query.get("metadata_source") or None,
            )
            result["items"] = [_decorate(item) for item in result["items"]]
            return web.json_response(result)
        finally:
            conn.close()

    @table.patch(PREFIX + "/images/annotations/batch")
    @guard
    async def batch_annotations(request):
        require_write(request)
        payload = await read_json(request)
        ids = payload.get("ids") or []
        if not isinstance(ids, list) or not ids:
            raise RuntimeErrorWithCode("invalid_payload", "ids 必须是非空数组", 400)
        if len(ids) > MAX_BATCH:
            raise RuntimeErrorWithCode("too_many_ids", f"批量操作最多 {MAX_BATCH} 个 ID", 400)
        try:
            image_ids = [int(value) for value in ids]
        except (TypeError, ValueError):
            raise RuntimeErrorWithCode("invalid_payload", "ids 必须全部是整数", 400)
        favorite = payload.get("favorite")
        folder_touched = "folder_id" in payload
        folder_id = payload.get("folder_id")
        tags = payload.get("tags")
        if tags is not None and not isinstance(tags, list):
            raise RuntimeErrorWithCode("invalid_payload", "tags 必须是字符串数组", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:  # single transaction: all or nothing
                for image_id in image_ids:
                    updated = repositories.update_image_annotations(
                        conn, image_id,
                        favorite=bool(favorite) if favorite is not None else None,
                        folder_id=int(folder_id) if folder_id not in (None, "") else None,
                        folder_touched=folder_touched,
                        tags=[str(name) for name in tags] if tags is not None else None,
                        tags_mode=str(payload.get("tags_mode") or "replace"),
                    )
                    if updated is None:
                        raise RuntimeErrorWithCode("not_found", f"图片不存在：{image_id}", 404)
            return web.json_response({"updated": len(image_ids)})
        finally:
            conn.close()

    @table.get(PREFIX + r"/images/{image_id:\d+}")
    @guard
    async def image_detail(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            image = repositories.get_image(conn, int(request.match_info["image_id"]))
            if image is None:
                raise RuntimeErrorWithCode("not_found", "图片不存在", 404)
            archive_relpath = str(image.get("archive_relpath") or "")
            image["manifest"] = rt.read_archive_json(f"{archive_relpath}/manifest.json") if archive_relpath else None
            image["environment"] = rt.read_archive_json(f"{archive_relpath}/environment.json") if archive_relpath else None
            return web.json_response(_decorate(image))
        finally:
            conn.close()

    @table.patch(PREFIX + r"/images/{image_id:\d+}/annotations")
    @guard
    async def update_annotations(request):
        require_write(request)
        payload = await read_json(request)
        favorite = payload.get("favorite")
        folder_touched = "folder_id" in payload
        folder_id = payload.get("folder_id")
        tags = payload.get("tags")
        if tags is not None and not isinstance(tags, list):
            raise RuntimeErrorWithCode("invalid_payload", "tags 必须是字符串数组", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                updated = repositories.update_image_annotations(
                    conn, int(request.match_info["image_id"]),
                    favorite=bool(favorite) if favorite is not None else None,
                    folder_id=int(folder_id) if folder_id not in (None, "") else None,
                    folder_touched=folder_touched,
                    tags=[str(name) for name in tags] if tags is not None else None,
                    tags_mode=str(payload.get("tags_mode") or "replace"),
                )
            if updated is None:
                raise RuntimeErrorWithCode("not_found", "图片不存在", 404)
            return web.json_response(updated)
        finally:
            conn.close()

    @table.get(PREFIX + r"/images/{image_id:\d+}/thumbnail")
    @guard
    async def thumbnail(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        path = rt.thumbnail_for(int(request.match_info["image_id"]))
        if path is None:
            raise RuntimeErrorWithCode("not_found", "缩略图不可用", 404)
        return _file_response(path)

    @table.get(PREFIX + r"/images/{image_id:\d+}/file")
    @guard
    async def original(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            paths = repositories.image_paths(conn, int(request.match_info["image_id"]))
        finally:
            conn.close()
        path = rt.resolve_archive_path(paths["file_relpath"]) if paths else None
        if path is None:
            raise RuntimeErrorWithCode("not_found", "原图不可用", 404)
        return _file_response(path)
