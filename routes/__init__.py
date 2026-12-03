"""HTTP routes mounted on ComfyUI's own aiohttp app.

Every handler is wrapped by :func:`guard`, so a failing database or a bad
request becomes a JSON error envelope instead of a 500 HTML page (or, worse, an
exception that bubbles into the ComfyUI prompt server).
"""
from __future__ import annotations

import logging

from aiohttp import web

from ..plugin_runtime import RuntimeErrorWithCode, json_error

LOG = logging.getLogger("ComfyUI.ImageArchive")
_REGISTERED = False


def guard(handler):
    async def wrapped(request):
        try:
            return await handler(request)
        except RuntimeErrorWithCode as exc:
            return json_error(exc.status, exc.code, exc.message)
        except web.HTTPException:
            raise
        except Exception as exc:  # noqa: BLE001 - the API must never take the server down
            LOG.exception("图片档案馆 API 处理失败: %s", request.path)
            return json_error(500, "internal_error", f"{type(exc).__name__}: {exc}")

    wrapped.__name__ = getattr(handler, "__name__", "handler")
    wrapped.__doc__ = getattr(handler, "__doc__", None)
    return wrapped


async def read_json(request) -> dict:
    if not request.can_read_body:
        return {}
    try:
        data = await request.json()
    except Exception:  # noqa: BLE001
        raise RuntimeErrorWithCode("invalid_json", "请求体必须是 JSON", 400)
    if not isinstance(data, dict):
        raise RuntimeErrorWithCode("invalid_json", "请求体必须是 JSON 对象", 400)
    return data


def require_write(request) -> None:
    from ..plugin_runtime import origin_ok

    if not origin_ok(request):
        raise RuntimeErrorWithCode("forbidden_origin", "请求来源与 ComfyUI 不同源，已拒绝写入", 403)


def register_all(table) -> None:
    """Idempotent: ComfyUI may reload the plugin without restarting the server."""
    global _REGISTERED
    if _REGISTERED:
        return
    from . import dashboard, images, indexing, prompts, workflows, backups, queue, reviews, deletion

    for module in (dashboard, images, workflows, prompts, indexing, backups, queue, reviews, deletion):
        module.register(table)
    _REGISTERED = True
