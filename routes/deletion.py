"""Permanent-deletion endpoints.

``POST /images/delete/preview`` writes a pending job with per-file items;
``POST /images/delete`` executes it idempotently; ``GET /deletions/{job_id}``
reports progress; ``POST /images/{id}/unlink`` only detaches relations.
"""
from __future__ import annotations

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write


def _roots(rt) -> dict:
    config = rt.config or {}
    return {
        "archive_root": rt.archive_root,
        "output_root": config.get("output_root"),
        "temp_root": config.get("temp_root"),
    }


def register(table) -> None:
    @table.post(PREFIX + "/images/delete/preview")
    @guard
    async def preview(request):
        require_write(request)
        payload = await read_json(request)
        ids = payload.get("ids")
        if not isinstance(ids, list) or not ids:
            raise RuntimeErrorWithCode("invalid_payload", "ids 不能为空", 400)
        if len(ids) > 500:
            raise RuntimeErrorWithCode("too_many_ids", "一次最多预检 500 个", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                return web.json_response(repositories.preview_deletion(conn, ids, _roots(rt)))
        finally:
            conn.close()

    @table.post(PREFIX + "/images/delete")
    @guard
    async def delete(request):
        require_write(request)
        payload = await read_json(request)
        job_id = payload.get("job_id")
        if job_id is None:
            raise RuntimeErrorWithCode("invalid_payload", "job_id 不能为空", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                return web.json_response(repositories.execute_deletion(conn, int(job_id), _roots(rt)))
        finally:
            conn.close()

    @table.get(PREFIX + r"/deletions/{job_id:\d+}")
    @guard
    async def job_status(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            job_id = int(request.match_info["job_id"])
            job = conn.execute("SELECT * FROM deletion_jobs WHERE id = ?", (job_id,)).fetchone()
            if job is None:
                raise RuntimeErrorWithCode("not_found", "删除任务不存在", 404)
            items = conn.execute(
                "SELECT * FROM deletion_items WHERE job_id = ? ORDER BY id", (job_id,)
            ).fetchall()
            return web.json_response({"job": dict(job), "items": [dict(i) for i in items]})
        finally:
            conn.close()

    @table.post(PREFIX + r"/images/{image_id:\d+}/unlink")
    @guard
    async def unlink(request):
        require_write(request)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            image_id = int(request.match_info["image_id"])
            with conn:
                ok = repositories.unlink_image(conn, image_id)
            if not ok:
                raise RuntimeErrorWithCode("not_found", "图片不存在", 404)
            return web.json_response({"unlinked": True, "image_id": image_id})
        finally:
            conn.close()
