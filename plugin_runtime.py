"""Plugin runtime: configuration discovery, catalog migrations, background
indexer and the archive worker thread.

Everything here is deliberately defensive: a broken configuration or a crashed
worker must surface as status data in the UI, never as an exception that stops
ComfyUI from loading.
"""
from __future__ import annotations

import json
import logging
import os
import threading
import time
from pathlib import Path
from typing import Any

from .catalog import database, repositories
from .catalog.migrations import migrate
from .catalog.scanner import ensure_thumb, scan, thumb_key

LOG = logging.getLogger("ComfyUI.ImageArchive")
PLUGIN_VERSION = "1.0.0"
PREFIX = "/image-archive/api/v1"
DEFAULT_SCAN_INTERVAL = 30
CONFIG_ENV = "COMFYUI_IMAGE_ARCHIVE_CONFIG"
PLUGIN_CONFIG_ENV = "COMFYUI_IMAGE_ARCHIVE_PLUGIN_CONFIG"
COMFY_PROBE_TTL = 5.0


def now_iso() -> str:
    return repositories.now_iso()


class RuntimeErrorWithCode(Exception):
    def __init__(self, code: str, message: str, status: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


class PluginRuntime:
    def __init__(self) -> None:
        self.started_at: str | None = None
        self.comfy_base: Path | None = None
        self.plugin_config_path: Path | None = None
        self.archive_config_path: Path | None = None
        self.config: dict | None = None
        self.config_error: str | None = None
        self.archive_root: Path | None = None
        self.db_path: Path | None = None
        self.catalog_error: str | None = None
        self.fts = False
        self.scan_interval = DEFAULT_SCAN_INTERVAL
        self.auto_start_archiver = True
        self.workspace_mode = "overlay"
        self.scanning = False
        self.last_scan: dict | None = None
        self.monitor = None
        self.monitor_thread: threading.Thread | None = None
        self.monitor_error: str | None = None
        self.worker_blocked: str | None = None
        self._stop = threading.Event()
        self._scan_wakeup = threading.Event()
        self._force_next = False
        self._scan_lock = threading.Lock()
        self._threads: list[threading.Thread] = []
        self._started = False
        self._comfy_cache: tuple[float, dict] | None = None

    # ------------------------------------------------------------------ #
    # lifecycle
    # ------------------------------------------------------------------ #

    def startup(self, comfy_base: str | Path) -> None:
        if self._started:
            return
        self._started = True
        self.started_at = now_iso()
        self.comfy_base = Path(comfy_base).resolve()
        self._load_config()
        if self.archive_root and not self.catalog_error:
            self._migrate_catalog()
        self._threads.append(threading.Thread(target=self._scan_loop, name="image-archive-indexer", daemon=True))
        for thread in self._threads:
            thread.start()
        if self.archive_root and self.db_path and not self.catalog_error:
            threading.Thread(target=self._backup_on_start, name="image-archive-backup", daemon=True).start()
        if self.auto_start_archiver:
            self._start_worker()

    def _backup_on_start(self) -> None:
        from .catalog import backup

        try:
            backup.maybe_backup_now(self.db_path, self.db_path.parent / "backups")
        except Exception:  # noqa: BLE001 - startup backup must never take the plugin down
            LOG.exception("启动备份失败")

    def shutdown(self) -> None:
        self._stop.set()
        self._scan_wakeup.set()
        monitor = self.monitor
        if monitor is not None:
            try:
                monitor.stop()
            except Exception:
                LOG.exception("停止归档 worker 失败")

    def _load_config(self) -> None:
        base = self.comfy_base or Path.cwd()
        plugin_dir = Path(__file__).resolve().parent
        candidates = []
        env_plugin = os.environ.get(PLUGIN_CONFIG_ENV)
        if env_plugin:
            candidates.append(Path(env_plugin))
        candidates.extend([
            plugin_dir / "plugin_config.json",
            base / "plugin_config.json",
            base.parent / "ComfyUI_Archive_Tools_v2" / "plugin_config.json",
        ])
        plugin_config: dict = {}
        for candidate in candidates:
            if candidate.is_file():
                try:
                    plugin_config = json.loads(candidate.read_text(encoding="utf-8"))
                    self.plugin_config_path = candidate
                    break
                except (OSError, ValueError) as exc:
                    self.config_error = f"plugin_config.json 无法解析：{exc}"
                    return
        if not plugin_config:
            self.config_error = (
                "未找到 plugin_config.json。请在插件目录放置该文件，"
                f"或用环境变量 {PLUGIN_CONFIG_ENV} 指定。"
            )
            return
        self.scan_interval = max(10, int(plugin_config.get("scan_interval_seconds") or DEFAULT_SCAN_INTERVAL))
        self.auto_start_archiver = bool(plugin_config.get("auto_start_archiver", True))
        self.workspace_mode = str(plugin_config.get("workspace_mode") or "overlay")

        archive_config = os.environ.get(CONFIG_ENV) or plugin_config.get("archive_config_path")
        if not archive_config:
            self.config_error = "plugin_config.json 缺少 archive_config_path，且未设置环境变量 " + CONFIG_ENV
            return
        path = Path(os.path.expandvars(os.path.expanduser(str(archive_config))))
        tries: list[Path] = []
        if path.is_absolute():
            tries.append(path)
        else:
            tries.extend([base / path, (self.plugin_config_path.parent / path) if self.plugin_config_path else None])
        resolved = next((item for item in tries if item and item.is_file()), None)
        if resolved is None:
            self.config_error = (
                f"归档配置文件不存在：{path}（相对 ComfyUI 根目录解析）。"
                "插件不会猜测归档目录。"
            )
            return
        self.archive_config_path = resolved.resolve()
        try:
            from .archive_engine.archiver import load_config

            config = load_config(self.archive_config_path)
        except Exception as exc:  # noqa: BLE001 - surface any config problem to the UI
            self.config_error = f"归档配置加载失败：{type(exc).__name__}: {exc}"
            return
        self.config = config
        self.archive_root = Path(config["archive_root"])
        self.db_path = self.archive_root / ".image_archive" / "catalog.sqlite3"
        if not self.archive_root.is_dir():
            self.config_error = f"归档根目录不存在：{self.archive_root}"

    def _migrate_catalog(self) -> None:
        try:
            info = migrate(self.db_path)
            self.fts = bool(info.get("fts"))
            self.catalog_error = None
        except Exception as exc:  # noqa: BLE001
            self.catalog_error = f"{type(exc).__name__}: {exc}"
            LOG.exception("初始化 catalog 失败")

    def _start_worker(self) -> None:
        if not self.archive_config_path or not self.config:
            return
        try:
            from .archive_engine.archiver import ArchiveMonitor

            monitor = ArchiveMonitor(self.archive_config_path, stop_event=self._stop)
            if not monitor.try_acquire_lock():
                self.worker_blocked = "已有归档器实例运行（archiver.lock 被占用），插件不再启动第二个 worker"
                LOG.info(self.worker_blocked)
                return
            self.monitor = monitor

            def run() -> None:
                try:
                    monitor.run_forever()
                except Exception as exc:  # noqa: BLE001
                    self.monitor_error = f"{type(exc).__name__}: {exc}"
                    LOG.exception("归档 worker 异常退出")
                finally:
                    monitor.release_lock()

            thread = threading.Thread(target=run, name="image-archive-worker", daemon=True)
            thread.start()
            self.monitor_thread = thread
        except Exception as exc:  # noqa: BLE001
            self.monitor_error = f"{type(exc).__name__}: {exc}"
            LOG.exception("启动归档 worker 失败")

    # ------------------------------------------------------------------ #
    # indexing
    # ------------------------------------------------------------------ #

    def _scan_loop(self) -> None:
        self._run_scan(force=False)
        while not self._stop.is_set():
            triggered = self._scan_wakeup.wait(self.scan_interval)
            if self._stop.is_set():
                break
            if triggered:
                self._scan_wakeup.clear()
            force = self._force_next
            self._force_next = False
            self._run_scan(force=force)

    def _run_scan(self, force: bool = False) -> None:
        if not self.archive_root:
            return
        if self.catalog_error:
            self._migrate_catalog()
            if self.catalog_error:
                return
        with self._scan_lock:
            self.scanning = True
            started = time.time()
            try:
                stats = scan(self.archive_root, self.db_path, force=force)
                stats["finished_at"] = now_iso()
                stats["duration"] = round(time.time() - started, 3)
                self.last_scan = stats
                self.catalog_error = None
            except Exception as exc:  # noqa: BLE001
                self.last_scan = {"finished_at": now_iso(), "error": f"{type(exc).__name__}: {exc}"}
                LOG.exception("索引扫描失败")
            finally:
                self.scanning = False

    def request_scan(self, force: bool = False) -> dict:
        if not self.archive_root:
            raise RuntimeErrorWithCode("config_missing", self.config_error or "归档目录未配置", 503)
        if force:
            self._force_next = True
        self._scan_wakeup.set()
        return {"accepted": True, "force": force, "scanning": self.scanning}

    def index_status(self) -> dict:
        return {
            "scanning": self.scanning,
            "scan_interval_seconds": self.scan_interval,
            "last_scan": self.last_scan,
            "catalog_error": self.catalog_error,
            "fts": self.fts,
            "catalog_path": str(self.db_path) if self.db_path else None,
        }

    # ------------------------------------------------------------------ #
    # data access helpers
    # ------------------------------------------------------------------ #

    def connect(self):
        if not self.db_path:
            raise RuntimeErrorWithCode("config_missing", self.config_error or "归档目录未配置", 503)
        if self.catalog_error:
            self._migrate_catalog()
        return database.connect(self.db_path)

    def require_ready(self) -> None:
        if not self.archive_root or not self.config:
            raise RuntimeErrorWithCode("config_missing", self.config_error or "归档目录未配置", 503)

    def resolve_archive_path(self, relpath: str | None) -> Path | None:
        root = self.archive_root
        if not root or not relpath:
            return None
        rel = str(relpath).replace("\\", "/").lstrip("/")
        if not rel or ".." in rel.split("/") or ":" in rel.split("/")[0]:
            return None
        try:
            root_resolved = root.resolve()
            candidate = (root_resolved / rel).resolve(strict=True)
        except (OSError, RuntimeError):
            return None
        if candidate != root_resolved and root_resolved not in candidate.parents:
            return None
        return candidate if candidate.is_file() else None

    def read_archive_json(self, relpath: str | None, limit_bytes: int = 4 * 1024 * 1024) -> dict | list | None:
        path = self.resolve_archive_path(relpath)
        if path is None:
            return None
        try:
            if path.stat().st_size > limit_bytes:
                return None
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None

    def thumbnail_for(self, image_id: int) -> Path | None:
        """Return a cached thumbnail path, generating it on first request."""
        conn = self.connect()
        try:
            paths = repositories.image_paths(conn, image_id)
            if not paths:
                return None
            cached = self.resolve_archive_path(paths["thumb_relpath"])
            if cached:
                return cached
            source = self.resolve_archive_path(paths["file_relpath"])
            if not source:
                return None
            prefix = paths["archive_relpath"].rstrip("/") + "/"
            inner = paths["file_relpath"][len(prefix):] if paths["file_relpath"].startswith(prefix) else paths["file_relpath"]
            key = thumb_key(paths["archive_relpath"], inner)
            relative = ensure_thumb(self.archive_root, source, key)
            if not relative:
                return None
            with conn:
                conn.execute("UPDATE images SET thumb_relpath = ? WHERE id = ?", (relative, image_id))
            return self.resolve_archive_path(relative)
        finally:
            conn.close()

    # ------------------------------------------------------------------ #
    # status
    # ------------------------------------------------------------------ #

    def comfy_status(self) -> dict:
        cached = self._comfy_cache
        if cached and time.time() - cached[0] < COMFY_PROBE_TTL:
            return cached[1]
        result = {"reachable": None, "url": None, "error": None}
        if self.config:
            url = str(self.config.get("server_url") or "").rstrip("/")
            result["url"] = url
            if url:
                try:
                    import requests

                    response = requests.get(f"{url}/system_stats", timeout=2)
                    result["reachable"] = response.status_code == 200
                    if response.status_code != 200:
                        result["error"] = f"HTTP {response.status_code}"
                except Exception as exc:  # noqa: BLE001
                    result["reachable"] = False
                    result["error"] = f"{type(exc).__name__}: {exc}"
        self._comfy_cache = (time.time(), result)
        return result

    def fetch_history_ids(self, limit: int = 200) -> dict:
        """Read the prompt ids ComfyUI currently holds in its in-memory history.

        Blocking on purpose: callers run it in an executor. History lives in
        memory only and is wiped on restart, so this is the only way to tell the
        user how much of what ComfyUI has seen is actually archived.
        """
        url = str((self.config or {}).get("server_url") or "").rstrip("/")
        if not url:
            return {"ok": False, "error": "未配置 server_url", "prompt_ids": []}
        try:
            import requests

            response = requests.get(f"{url}/history?max_items={limit}", timeout=3)
        except Exception as exc:  # noqa: BLE001 - offline ComfyUI is a normal state
            return {"ok": False, "error": f"{type(exc).__name__}: {exc}", "prompt_ids": []}
        if response.status_code != 200:
            return {"ok": False, "error": f"HTTP {response.status_code}", "prompt_ids": []}
        try:
            data = response.json()
        except ValueError:
            return {"ok": False, "error": "history 返回的不是 JSON", "prompt_ids": []}
        if not isinstance(data, dict):
            return {"ok": False, "error": "history 返回结构异常", "prompt_ids": []}
        return {"ok": True, "error": None, "prompt_ids": list(data.keys())}

    def worker_status(self) -> dict:
        snapshot = None
        if self.monitor is not None:
            try:
                snapshot = self.monitor.snapshot()
            except Exception as exc:  # noqa: BLE001
                snapshot = {"error": f"{type(exc).__name__}: {exc}"}
        return {
            "auto_start": self.auto_start_archiver,
            "running": bool(self.monitor_thread and self.monitor_thread.is_alive()),
            "blocked": self.worker_blocked,
            "error": self.monitor_error,
            "state": snapshot,
            "config_path": str(self.archive_config_path) if self.archive_config_path else None,
        }

    def status(self) -> dict:
        return {
            "plugin_version": PLUGIN_VERSION,
            "started_at": self.started_at,
            "comfy_base": str(self.comfy_base) if self.comfy_base else None,
            "plugin_config_path": str(self.plugin_config_path) if self.plugin_config_path else None,
            "workspace_mode": self.workspace_mode,
            "config_ok": self.config is not None and self.archive_root is not None,
            "config_error": self.config_error,
            "archive_root": str(self.archive_root) if self.archive_root else None,
            "catalog_path": str(self.db_path) if self.db_path else None,
            "catalog_error": self.catalog_error,
            "index": self.index_status(),
            "comfyui": self.comfy_status(),
            "archiver": self.worker_status(),
        }


runtime = PluginRuntime()


def get_runtime() -> PluginRuntime:
    return runtime


def json_error(status: int, code: str, message: str):
    """Uniform error envelope: {"error": {"code": ..., "message": ...}}."""
    from aiohttp import web

    return web.json_response({"error": {"code": code, "message": message}}, status=status)


def origin_ok(request) -> bool:
    """Reject cross-site writes, but keep non-browser clients (no Origin) working."""
    from urllib.parse import urlsplit

    origin = request.headers.get("Origin")
    if not origin:
        return True
    if origin == "null":
        return False
    try:
        parts = urlsplit(origin)
    except ValueError:
        return False
    host = (request.host or "").rsplit(":", 1)[0]
    return parts.netloc == request.host or (bool(parts.hostname) and parts.hostname == host)
