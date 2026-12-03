"""Metadata review queue endpoints.

``PATCH /reviews/{id}`` applies a decision (confirmed/irrecoverable/ignored);
``POST /reviews/batch`` applies the same decision to many ids; ``GET /reviews``
lists the queue.
"""
from __future__ import annotations

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write

VALID_STATUSES = {"confirmed", "irrecoverable", "ignored"}


def _status(payload: dict) -> str:
    status = str(payload.get("status") or "").strip()
    if status not in VALID_STATUSES:
        raise RuntimeErrorWithCode("invalid_payload", f"status 必须是 {sorted(VALID_STATUSES)} 之一", 400)
    return status


def register(table) -> None:
    @table.get(PREFIX + "/reviews")
    @guard
    async def list_reviews(request):
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            status = request.query.get("status")
            return web.json_response(repositories.list_reviews(conn, status=status))
        finally:
            conn.close()

    @table.patch(PREFIX + r"/reviews/{review_id:\d+}")
    @guard
    async def resolve_one(request):
        require_write(request)
        payload = await read_json(request)
        status = _status(payload)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                updated = repositories.resolve_review(
                    conn, int(request.match_info["review_id"]), status,
                    value=payload.get("value"), reason=payload.get("reason"),
                )
            if updated is None:
                raise RuntimeErrorWithCode("not_found", "审核项不存在", 404)
            return web.json_response(dict(updated))
        finally:
            conn.close()

    @table.post(PREFIX + "/reviews/batch")
    @guard
    async def resolve_batch(request):
        require_write(request)
        payload = await read_json(request)
        status = _status(payload)
        ids = payload.get("ids")
        if not isinstance(ids, list) or not ids:
            raise RuntimeErrorWithCode("invalid_payload", "ids 不能为空", 400)
        if len(ids) > 500:
            raise RuntimeErrorWithCode("too_many_ids", "一次最多处理 500 个", 400)
        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        resolved = 0
        try:
            with conn:
                for review_id in ids:
                    if repositories.resolve_review(
                        conn, int(review_id), status,
                        value=payload.get("value"), reason=payload.get("reason"),
                    ) is not None:
                        resolved += 1
            return web.json_response({"resolved": resolved, "requested": len(ids)})
        finally:
            conn.close()
