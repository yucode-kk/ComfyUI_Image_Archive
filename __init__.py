"""ComfyUI Image Archive.

Serves the archive catalog as ComfyUI API routes and (via ``web/archive.js``)
as a sidebar tab + wide overlay workbench. No extra server, no extra port: all
routes hang off ComfyUI's own aiohttp app.
"""
from __future__ import annotations

import logging

LOG = logging.getLogger("ComfyUI.ImageArchive")

NODE_CLASS_MAPPINGS: dict = {}
NODE_DISPLAY_NAME_MAPPINGS: dict = {}
WEB_DIRECTORY = "./web"

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]


def _comfy_base() -> str:
    import folder_paths  # provided by ComfyUI at runtime

    return str(folder_paths.base_path)


def _register() -> None:
    from server import PromptServer  # noqa: PLC0415 - only available inside ComfyUI

    from . import plugin_runtime
    from .routes import register_all

    instance = getattr(PromptServer, "instance", None)
    if instance is None:
        LOG.warning("ComfyUI Image Archive: PromptServer 尚未初始化，跳过路由注册")
        return
    register_all(instance.routes)
    plugin_runtime.get_runtime().startup(_comfy_base())


try:  # a broken plugin must never stop ComfyUI from booting
    _register()
except Exception as exc:  # noqa: BLE001
    LOG.exception("ComfyUI Image Archive 初始化失败，插件已禁用: %s", exc)
