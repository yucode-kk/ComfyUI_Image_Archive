"""Frontend Queue-capture endpoint: best-effort run registration.

The ComfyUI frontend extension posts a workflow-name snapshot when a prompt is
queued. This is supplementary to the History fallback — the endpoint never
overwrites an existing name snapshot or a terminal status.
"""
from __future__ import annotations

from aiohttp import web

from .. import plugin_runtime
from ..catalog import repositories
from ..plugin_runtime import PREFIX, RuntimeErrorWithCode
from . import guard, read_json, require_write

NAME_SOURCES = {"saved", "unsaved", "renamed", "unknown", "tab", "history"}


def register(table) -> None:
    @table.post(PREFIX + "/queue/capture")
    @guard
    async def queue_capture(request):
        require_write(request)
        payload = await read_json(request)
        prompt_id = str(payload.get("prompt_id") or "").strip()
        if not prompt_id:
            raise RuntimeErrorWithCode("invalid_payload", "prompt_id 不能为空", 400)

        name = payload.get("name")
        name = str(name).strip() if name else None
        name_source = str(payload.get("name_source") or "unknown")
        if name_source not in NAME_SOURCES:
            name_source = "unknown"
        identity_key = payload.get("identity_key")

        rt = plugin_runtime.get_runtime()
        rt.require_ready()
        conn = rt.connect()
        try:
            with conn:
                run_id = repositories.upsert_queue_capture(conn, prompt_id, name, name_source, identity_key)
        finally:
            conn.close()
        return web.json_response({"registered": run_id is not None, "run_id": run_id})
