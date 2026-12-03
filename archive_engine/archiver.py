# -*- coding: utf-8 -*-
"""Lightweight ComfyUI Portable provenance archiver (standard library only)."""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import platform
import re
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from collections import deque
from pathlib import Path
from typing import Any

# Inside the plugin this module is imported as part of a package; the CLI entry
# (start_archiver.bat wrapper) still runs it as a plain script.
try:
    from .archiver_core import (
        decode_universal_metadata,
        extract_embedded_hashes,
        extract_prompt_record,
        read_image_metadata,
        read_sha256_sidecar,
        resolve_input_asset,
    )
    from .sampling import (
        SOURCE_HISTORY_GRAPH,
        SOURCE_IMAGE_GRAPH,
        SOURCE_UNIVERSAL,
        embedded_prompt_graph,
        from_graph,
        from_parameter_fields,
        merge,
    )
except ImportError:  # pragma: no cover - script mode
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from archiver_core import (
        decode_universal_metadata,
        extract_embedded_hashes,
        extract_prompt_record,
        read_image_metadata,
        read_sha256_sidecar,
        resolve_input_asset,
    )
    from sampling import (
        SOURCE_HISTORY_GRAPH,
        SOURCE_IMAGE_GRAPH,
        SOURCE_UNIVERSAL,
        embedded_prompt_graph,
        from_graph,
        from_parameter_fields,
        merge,
    )

APP_VERSION = "2.1.0"
SENSITIVE_KEYS = {"api_key", "token", "password", "secret", "authorization", "access_token", "auth_token"}
ASSET_KEYS = {"image", "mask", "video", "audio", "file", "filename", "image_path", "video_path", "audio_path", "mask_path"}
MODEL_FIELD_HINTS = {
    "ckpt_name": "checkpoints", "checkpoint": "checkpoints", "unet_name": "diffusion_models",
    "vae_name": "vae", "lora_name": "loras",
    "control_net_name": "controlnet", "controlnet_name": "controlnet",
    "clip_name": "text_encoders", "clip_name1": "text_encoders", "clip_name2": "text_encoders",
    "clip_name3": "text_encoders", "ipadapter_file": "ipadapter", "style_model_name": "style_models",
    "upscale_model": "upscale_models",
}
NODE_CATEGORY = {
    "CheckpointLoaderSimple": "checkpoints", "CheckpointLoader": "checkpoints",
    "UNETLoader": "diffusion_models", "VAELoader": "vae", "LoraLoader": "loras",
    "LoraLoaderModelOnly": "loras", "ControlNetLoader": "controlnet",
    "DiffControlNetLoader": "controlnet", "CLIPLoader": "text_encoders",
    "DualCLIPLoader": "text_encoders", "TripleCLIPLoader": "text_encoders",
    "UpscaleModelLoader": "upscale_models", "StyleModelLoader": "style_models",
    "IPAdapterModelLoader": "ipadapter",
}


def log(message: str) -> None:
    print(f"[{dt.datetime.now().strftime('%H:%M:%S')}] {message}", flush=True)


def safe_name(value: str, max_len: int = 100) -> str:
    value = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", str(value)).strip(" ._")
    value = value or "unnamed"
    if value.upper() in {"CON", "PRN", "AUX", "NUL"} or re.fullmatch(r"(?:COM|LPT)[1-9]", value.upper()):
        value = "_" + value
    return value[:max_len]


def sanitize(value: Any) -> Any:
    if isinstance(value, dict):
        result = {}
        for key, item in value.items():
            key_lower = str(key).lower()
            if key_lower in SENSITIVE_KEYS or any(token in key_lower for token in ("api_key", "password", "auth_token", "access_token")):
                result[key] = "[REDACTED]"
            else:
                result[key] = sanitize(item)
        return result
    if isinstance(value, list):
        return [sanitize(item) for item in value]
    if isinstance(value, tuple):
        return [sanitize(item) for item in value]
    return value


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(sanitize(data), ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(path)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with Path(path).open("rb") as stream:
        for chunk in iter(lambda: stream.read(8 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def adaptive_poll_seconds(queue_active: bool | None) -> int:
    """Return the configured policy defaults: 3s active, 10s idle/unknown."""
    return 3 if queue_active is True else 10


def collect_output_files(outputs: dict) -> list[dict]:
    files: list[dict] = []
    seen = set()
    for node_id, node_output in (outputs or {}).items():
        if not isinstance(node_output, dict):
            continue
        for output_key, value in node_output.items():
            values = value if isinstance(value, list) else [value]
            for item in values:
                if not isinstance(item, dict) or not item.get("filename"):
                    continue
                filename = str(item["filename"])
                subfolder = str(item.get("subfolder", "") or "")
                folder_type = str(item.get("type", "output") or "output")
                identity = (filename, subfolder, folder_type)
                if identity in seen:
                    continue
                seen.add(identity)
                files.append({
                    "node_id": str(node_id), "output_key": str(output_key),
                    "filename": filename, "subfolder": subfolder, "type": folder_type,
                })
    return files


def resolve_model_path(models_root: Path, category: str | None, name: str) -> Path | None:
    """Resolve explicit model paths only; deliberately never recursively scans models."""
    if not isinstance(name, str) or not name.strip():
        return None
    root = Path(models_root).resolve()
    cleaned = name.strip().replace("\\", "/")
    candidate_name = Path(cleaned)
    if candidate_name.is_absolute():
        try:
            candidate = candidate_name.resolve(strict=True)
            if candidate.is_file() and candidate.is_relative_to(root):
                return candidate
        except (OSError, ValueError, RuntimeError):
            return None
    candidates = []
    if category:
        candidates.append(root / category / candidate_name)
    candidates.append(root / candidate_name)
    for candidate in candidates:
        try:
            resolved = candidate.resolve(strict=True)
            if resolved.is_file() and resolved.is_relative_to(root):
                return resolved
        except (OSError, ValueError, RuntimeError):
            continue
    return None


class DeferredHashJob:
    """Incremental SHA-256 job. It reads one bounded chunk only when explicitly allowed."""
    def __init__(self, path: Path):
        self.path = Path(path)
        stat = self.path.stat()
        self.expected_size = stat.st_size
        self.expected_mtime_ns = stat.st_mtime_ns
        self.offset = 0
        self.digest = hashlib.sha256()
        self.done = False
        self.error: str | None = None

    def step(self, allow: bool, max_bytes: int = 8 * 1024 * 1024) -> str | None:
        if self.done or not allow:
            return None
        try:
            stat = self.path.stat()
            if stat.st_size != self.expected_size or stat.st_mtime_ns != self.expected_mtime_ns:
                self.error = "model file changed while hashing"
                self.done = True
                return None
            with self.path.open("rb") as stream:
                stream.seek(self.offset)
                chunk = stream.read(max(1, max_bytes))
            if chunk:
                self.digest.update(chunk)
                self.offset += len(chunk)
            if self.offset >= self.expected_size:
                self.done = True
                return self.digest.hexdigest()
        except OSError as exc:
            self.error = str(exc)
            self.done = True
        return None




class SingleInstanceLock:
    """Cross-platform advisory lock to prevent two archivers racing on one archive DB."""
    def __init__(self, path: Path):
        self.path = Path(path)
        self.file = None
        self._backend = None

    def acquire(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.file = self.path.open("a+b")
        try:
            if os.name == "nt":
                import msvcrt
                self.file.seek(0)
                if self.file.read(1) == b"":
                    self.file.seek(0)
                    self.file.write(b"0")
                    self.file.flush()
                self.file.seek(0)
                msvcrt.locking(self.file.fileno(), msvcrt.LK_NBLCK, 1)
                self._backend = "msvcrt"
            else:
                import fcntl
                fcntl.flock(self.file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
                self._backend = "fcntl"
        except (OSError, ImportError) as exc:
            self.file.close()
            self.file = None
            raise RuntimeError("Another ComfyUI archiver instance is already running") from exc

    def release(self) -> None:
        if not self.file:
            return
        try:
            if self._backend == "msvcrt":
                import msvcrt
                self.file.seek(0)
                msvcrt.locking(self.file.fileno(), msvcrt.LK_UNLCK, 1)
            elif self._backend == "fcntl":
                import fcntl
                fcntl.flock(self.file.fileno(), fcntl.LOCK_UN)
        except (OSError, ImportError):
            pass
        finally:
            self.file.close()
            self.file = None


def wait_for_history_api(client: ComfyClient, retry_seconds: int = 5, stop_event: "threading.Event | None" = None) -> list[tuple[str, dict]] | None:
    """Wait for ComfyUI to become reachable and return the first History snapshot.

    Returns None when ``stop_event`` is set before the API becomes reachable.
    """
    last_log = 0.0
    while True:
        if stop_event is not None and stop_event.is_set():
            return None
        try:
            entries = client.history()
            log("ComfyUI History API 已连接。")
            return entries
        except Exception as exc:
            now = time.monotonic()
            if now - last_log >= 30:
                log(f"等待 ComfyUI 启动/API 就绪：{exc}")
                last_log = now
            if stop_event is not None:
                if stop_event.wait(retry_seconds):
                    return None
            else:
                time.sleep(retry_seconds)


class ArchiveDB:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(path))
        self.conn.execute("PRAGMA journal_mode=WAL")
        self.conn.execute("PRAGMA synchronous=NORMAL")
        self.conn.execute("PRAGMA busy_timeout=3000")
        self.conn.execute("""CREATE TABLE IF NOT EXISTS jobs (
            prompt_id TEXT PRIMARY KEY, archived_at TEXT, folder TEXT, status TEXT, error TEXT
        )""")
        self.conn.execute("""CREATE TABLE IF NOT EXISTS model_hash_cache (
            path TEXT PRIMARY KEY, size INTEGER, mtime_ns INTEGER, sha256 TEXT
        )""")
        self.conn.execute("""CREATE TABLE IF NOT EXISTS pending_hashes (
            path TEXT, archive_dir TEXT, model_index INTEGER, size INTEGER, mtime_ns INTEGER,
            PRIMARY KEY(path, archive_dir, model_index)
        )""")
        self.conn.execute("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT)")
        self.conn.commit()

    def is_done(self, prompt_id: str) -> bool:
        row = self.conn.execute("SELECT status FROM jobs WHERE prompt_id=?", (prompt_id,)).fetchone()
        return bool(row and row[0] in ("archived", "baseline_skipped"))

    def mark(self, prompt_id: str, status: str, folder: str = "", error: str = "") -> None:
        self.conn.execute(
            """INSERT INTO jobs(prompt_id,archived_at,folder,status,error) VALUES(?,?,?,?,?)
               ON CONFLICT(prompt_id) DO UPDATE SET archived_at=excluded.archived_at,
               folder=excluded.folder,status=excluded.status,error=excluded.error""",
            (prompt_id, dt.datetime.now().astimezone().isoformat(timespec="seconds"), folder, status, error[:2000]),
        )
        self.conn.commit()

    def get_hash(self, path: Path) -> str | None:
        try:
            stat = path.stat()
            row = self.conn.execute(
                "SELECT sha256 FROM model_hash_cache WHERE path=? AND size=? AND mtime_ns=?",
                (str(path.resolve()), stat.st_size, stat.st_mtime_ns),
            ).fetchone()
            return row[0] if row else None
        except OSError:
            return None

    def put_hash(self, path: Path, digest: str) -> None:
        stat = path.stat()
        self.conn.execute(
            """INSERT INTO model_hash_cache(path,size,mtime_ns,sha256) VALUES(?,?,?,?)
               ON CONFLICT(path) DO UPDATE SET size=excluded.size,mtime_ns=excluded.mtime_ns,sha256=excluded.sha256""",
            (str(path.resolve()), stat.st_size, stat.st_mtime_ns, digest),
        )
        self.conn.commit()

    def add_pending_hash(self, path: Path, archive_dir: Path, model_index: int) -> None:
        stat = path.stat()
        self.conn.execute(
            "INSERT OR IGNORE INTO pending_hashes(path,archive_dir,model_index,size,mtime_ns) VALUES(?,?,?,?,?)",
            (str(path.resolve()), str(archive_dir.resolve()), model_index, stat.st_size, stat.st_mtime_ns),
        )
        self.conn.commit()

    def remove_pending_hash(self, path: Path, archive_dir: Path, model_index: int) -> None:
        self.conn.execute(
            "DELETE FROM pending_hashes WHERE path=? AND archive_dir=? AND model_index=?",
            (str(path.resolve()), str(archive_dir.resolve()), model_index),
        )
        self.conn.commit()

    def pending_hashes(self) -> list[tuple[Path, Path, int]]:
        rows = self.conn.execute("SELECT path,archive_dir,model_index FROM pending_hashes").fetchall()
        return [(Path(a), Path(b), int(c)) for a, b, c in rows]

    def get_kv(self, key: str) -> str | None:
        row = self.conn.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
        return row[0] if row else None

    def set_kv(self, key: str, value: str) -> None:
        self.conn.execute("INSERT OR REPLACE INTO kv(key,value) VALUES(?,?)", (key, value))
        self.conn.commit()

    def close(self) -> None:
        self.conn.close()


class ComfyClient:
    def __init__(self, base_url: str, history_limit: int = 100):
        self.base = base_url.rstrip("/")
        self.history_limit = history_limit

    def get_json(self, paths: list[str], timeout: int = 15) -> Any:
        last_error = None
        for path in paths:
            try:
                request = urllib.request.Request(self.base + path, headers={"User-Agent": f"ComfyUI-Archiver/{APP_VERSION}"})
                with urllib.request.urlopen(request, timeout=timeout) as response:
                    return json.loads(response.read().decode("utf-8"))
            except Exception as exc:
                last_error = exc
        raise RuntimeError(f"ComfyUI API request failed: {last_error}")

    def system_stats(self) -> dict:
        data = self.get_json(["/system_stats", "/api/system_stats"])
        return data if isinstance(data, dict) else {}

    def queue_active(self) -> bool | None:
        try:
            data = self.get_json(["/queue", "/api/queue"], timeout=5)
            running = data.get("queue_running", []) if isinstance(data, dict) else []
            pending = data.get("queue_pending", []) if isinstance(data, dict) else []
            return bool(running or pending)
        except Exception:
            return None

    def history(self) -> list[tuple[str, dict]]:
        query = urllib.parse.urlencode({"max_items": self.history_limit})
        data = self.get_json([f"/history?{query}", f"/api/history?{query}"], timeout=15)
        entries: list[tuple[str, dict]] = []
        if isinstance(data, dict) and isinstance(data.get("history"), list):
            for record in data["history"]:
                if isinstance(record, dict):
                    pid = record.get("prompt_id") or record.get("id")
                    if pid:
                        entries.append((str(pid), record))
        elif isinstance(data, dict) and isinstance(data.get("history"), dict):
            for pid, record in data["history"].items():
                if isinstance(record, dict):
                    entries.append((str(pid), record))
        elif isinstance(data, dict):
            for pid, record in data.items():
                if isinstance(record, dict):
                    entries.append((str(pid), record))
        elif isinstance(data, list):
            for record in data:
                if isinstance(record, dict):
                    pid = record.get("prompt_id") or record.get("id")
                    if pid:
                        entries.append((str(pid), record))
        return entries

    def download_to_path(self, output: dict, target: Path, calculate_hash: bool = True) -> dict:
        query = urllib.parse.urlencode({
            "filename": output["filename"], "subfolder": output.get("subfolder", ""),
            "type": output.get("type", "output"),
        })
        request = urllib.request.Request(self.base + "/view?" + query, headers={"User-Agent": f"ComfyUI-Archiver/{APP_VERSION}"})
        target.parent.mkdir(parents=True, exist_ok=True)
        temp = target.with_suffix(target.suffix + ".part")
        digest = hashlib.sha256() if calculate_hash else None
        size = 0
        try:
            with urllib.request.urlopen(request, timeout=120) as response, temp.open("wb") as dest:
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    dest.write(chunk)
                    size += len(chunk)
                    if digest:
                        digest.update(chunk)
            temp.replace(target)
        except Exception:
            try:
                temp.unlink(missing_ok=True)
            except OSError:
                pass
            raise
        return {"size_bytes": size, "sha256": digest.hexdigest() if digest else None}


def _record_timestamp(record: dict) -> dt.datetime:
    value = record.get("create_time") or record.get("timestamp")
    if isinstance(value, (int, float)):
        if value > 10_000_000_000:
            value /= 1000.0
        return dt.datetime.fromtimestamp(value).astimezone()
    return dt.datetime.now().astimezone()


def _status_success(record: dict) -> bool:
    status = record.get("status")
    if isinstance(status, dict):
        value = str(status.get("status_str") or status.get("status") or "").lower()
        return not value or value in {"success", "completed", "complete"}
    if isinstance(status, str):
        return status.lower() in {"", "success", "completed", "complete"}
    return True


def _iter_asset_values(api_prompt: dict):
    for node_id, node in (api_prompt or {}).items():
        if not isinstance(node, dict):
            continue
        class_type = str(node.get("class_type", ""))
        inputs = node.get("inputs", {}) if isinstance(node.get("inputs"), dict) else {}
        for key, value in inputs.items():
            key_lower = str(key).lower()
            if isinstance(value, str) and (key_lower in ASSET_KEYS or ("load" in class_type.lower() and key_lower in {"path", "filename"})):
                yield str(node_id), class_type, str(key), value


def _copy_asset(src: Path, dest: Path, max_bytes: int, calculate_hash: bool) -> dict:
    size = src.stat().st_size
    if size > max_bytes:
        return {"status": "skipped_size_limit", "size_bytes": size, "source": str(src)}
    dest.parent.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256() if calculate_hash else None
    temp = dest.with_suffix(dest.suffix + ".part")
    try:
        with src.open("rb") as source, temp.open("wb") as target:
            while True:
                chunk = source.read(1024 * 1024)
                if not chunk:
                    break
                target.write(chunk)
                if digest:
                    digest.update(chunk)
        shutil.copystat(src, temp)
        temp.replace(dest)
    except Exception:
        temp.unlink(missing_ok=True)
        raise
    return {"status": "copied", "size_bytes": size, "sha256": digest.hexdigest() if digest else None}


def _model_entries_from_universal(fields: dict[str, Any], hashes: dict[str, str]) -> list[dict]:
    entries = []
    for key, value in fields.items():
        if not isinstance(value, str) or not value.strip() or "hash" in key.lower() or key in {"parameters", "prompt", "workflow", "Hash detail", "Hashes", "Positive prompt", "Negative prompt"}:
            continue
        key_lower = key.lower()
        if key_lower == "model" or re.fullmatch(r"model\s+\d+", key_lower):
            role, category = "checkpoint", "checkpoints"
        elif key_lower == "vae":
            role, category = "vae", "vae"
        elif key_lower.startswith("lora_"):
            role, category = "lora", "loras"
        elif "controlnet" in key_lower:
            role, category = "controlnet", "controlnet"
        elif "clip" in key_lower or "text_encoder" in key_lower or key_lower.startswith("t5"):
            role, category = "clip", "text_encoders"
        elif "controlnet" in key_lower:
            role, category = "controlnet", "controlnet"
        elif "ipadapter" in key_lower:
            role, category = "ipadapter", "ipadapter"
        elif "embedding" in key_lower:
            role, category = "embedding", "embeddings"
        elif "unet" in key_lower or "diffusion" in key_lower:
            role, category = "diffusion_model", "diffusion_models"
        elif "style_model" in key_lower:
            role, category = "style_model", "style_models"
        elif "upscale" in key_lower:
            role, category = "upscaler", "upscale_models"
        else:
            continue
        name = re.sub(r":-?\d+(?:\.\d+)?$", "", value.strip()) if role == "lora" else value.strip()
        entries.append({
            "role": role, "metadata_key": key, "name": name,
            "sha256": next((digest for hash_key, digest in hashes.items() if hash_key.lower() == key.lower()), None),
            "source": "Universal embedded metadata", "category": category,
        })
    return entries


def _model_entries_from_api(api_prompt: dict) -> list[dict]:
    entries = []
    for node_id, node in (api_prompt or {}).items():
        if not isinstance(node, dict):
            continue
        class_type = str(node.get("class_type", "Unknown"))
        category = NODE_CATEGORY.get(class_type)
        inputs = node.get("inputs", {}) if isinstance(node.get("inputs"), dict) else {}
        for key, value in inputs.items():
            if not isinstance(value, str) or not value.strip():
                continue
            field = str(key).lower()
            inferred = MODEL_FIELD_HINTS.get(field)
            if not inferred and not (field.endswith("_name") and any(x in class_type.lower() for x in ("loader", "model", "lora", "controlnet"))):
                continue
            category = inferred or category
            if not category and not any(ext in value.lower() for ext in (".safetensors", ".ckpt", ".pt", ".pth", ".bin", ".gguf")):
                continue
            entries.append({
                "role": "workflow_node_model", "node_id": str(node_id), "class_type": class_type,
                "field": str(key), "name": value, "category": category,
                "source": "ComfyUI API prompt fallback", "sha256": None,
            })
    return entries


def _resolve_model_file(cfg: dict, category: str | None, name: str) -> Path | None:
    roots = [cfg["models_root"]] + cfg["additional_model_roots"]
    for root in roots:
        found = resolve_model_path(root, category, name)
        if found:
            return found
    return None


def enrich_model_records(raw_metadata: dict[str, str], api_prompt: dict, cfg: dict, db: ArchiveDB) -> list[dict]:
    universal = decode_universal_metadata(raw_metadata)
    embedded_hashes = universal["hashes"]
    entries = _model_entries_from_universal(universal["parameter_fields"], embedded_hashes)
    seen = {(item["role"], item["name"].lower()) for item in entries}
    for item in _model_entries_from_api(api_prompt):
        identity = (item["role"], item["name"].lower())
        if identity not in seen:
            seen.add(identity)
            entries.append(item)

    for item in entries:
        model_path = _resolve_model_file(cfg, item.get("category"), item["name"])
        if not model_path:
            item["file_status"] = "not_resolved_without_recursive_scan"
            continue
        stat = model_path.stat()
        item["file"] = {
            "path": str(model_path), "size_bytes": stat.st_size,
            "mtime_ns": stat.st_mtime_ns,
        }
        if item.get("sha256"):
            item["hash_status"] = "from_universal_metadata"
            continue
        sidecar_hash = read_sha256_sidecar(model_path) if cfg["reuse_universal_sidecars"] else None
        if sidecar_hash:
            item["sha256"] = sidecar_hash
            item["hash_status"] = "from_universal_sidecar"
            continue
        cached = db.get_hash(model_path)
        if cached:
            item["sha256"] = cached
            item["hash_status"] = "from_archive_cache"
            continue
        item["hash_status"] = "pending_idle_hash" if cfg["hash_missing_models_when_idle"] else "not_computed_by_policy"

    # De-duplicate: Universal metadata and the API-prompt fallback usually describe the
    # same loader file twice. Merge on the resolved path (or category+name), keep the
    # richer row and record both sources.
    merged: list[dict] = []
    index: dict[str, dict] = {}
    for item in entries:
        path = (item.get("file") or {}).get("path")
        key = (path or f"{item.get('category')}|{item['name']}").lower()
        first = index.get(key)
        if first is None:
            index[key] = item
            merged.append(item)
            continue
        sources = first.setdefault("sources", [s for s in [first.get("source")] if s])
        if item.get("source") and item["source"] not in sources:
            sources.append(item["source"])
        for field in ("sha256", "hash_status", "file"):
            if not first.get(field) and item.get(field):
                first[field] = item[field]
    return merged


def git_info(path: Path) -> dict:
    result = {"path": str(path), "is_git_repo": False, "commit": None, "dirty": None}
    if not path.exists():
        return result
    try:
        proc = subprocess.run(["git", "-C", str(path), "rev-parse", "HEAD"], capture_output=True, text=True, timeout=3)
        if proc.returncode == 0:
            result["is_git_repo"] = True
            result["commit"] = proc.stdout.strip()
            status = subprocess.run(["git", "-C", str(path), "status", "--porcelain"], capture_output=True, text=True, timeout=3)
            result["dirty"] = bool(status.stdout.strip()) if status.returncode == 0 else None
    except (OSError, subprocess.SubprocessError):
        pass
    return result


def snapshot_custom_nodes(custom_nodes_root: Path) -> list[dict]:
    result = []
    if not custom_nodes_root.exists():
        return result
    try:
        children = sorted(p for p in custom_nodes_root.iterdir() if p.is_dir() and p.name != "__pycache__")
    except OSError:
        return result
    for path in children:
        item = {"name": path.name, "path": str(path), "git": False}
        try:
            proc = subprocess.run(["git", "-C", str(path), "rev-parse", "HEAD"], capture_output=True, text=True, timeout=2)
            if proc.returncode == 0:
                item["git"] = True
                item["commit"] = proc.stdout.strip()
                status = subprocess.run(["git", "-C", str(path), "status", "--porcelain"], capture_output=True, text=True, timeout=2)
                item["dirty"] = bool(status.stdout.strip()) if status.returncode == 0 else None
        except (OSError, subprocess.SubprocessError):
            pass
        result.append(item)
    return result


def build_environment_snapshot(client: ComfyClient, cfg: dict) -> dict:
    try:
        stats = client.system_stats()
    except Exception as exc:
        stats = {"error": str(exc)}
    system = stats.get("system", {}) if isinstance(stats, dict) else {}
    devices = stats.get("devices", []) if isinstance(stats, dict) else []
    compact_devices = []
    for device in devices if isinstance(devices, list) else []:
        if isinstance(device, dict):
            compact_devices.append({k: device.get(k) for k in ("name", "type", "index", "vram_total", "torch_vram_total") if k in device})
    snapshot = {
        "captured_at": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "archiver_version": APP_VERSION,
        "os": platform.platform(),
        "python": sys.version.split()[0],
        "comfyui_version": system.get("comfyui_version"),
        "comfyui_python_version": system.get("python_version"),
        "pytorch_version": system.get("pytorch_version"),
        "cuda_version": system.get("cuda_version") or system.get("torch_cuda_version"),
        "comfyui_frontend_version": system.get("comfyui_frontend_version"),
        "devices": compact_devices,
        "comfyui_root": str(cfg["comfyui_root"]),
        "comfyui_git": git_info(cfg["comfyui_root"]),
    }
    if cfg["snapshot_custom_nodes"]:
        snapshot["custom_nodes"] = snapshot_custom_nodes(cfg["custom_nodes_root"])
    return snapshot


def load_environment_snapshot(client: ComfyClient, cfg: dict, force_refresh: bool = False) -> dict:
    path = cfg["archive_root"] / "environment_snapshot.json"
    max_age = cfg["environment_refresh_hours"] * 3600
    if path.is_file() and not force_refresh:
        try:
            snapshot = json.loads(path.read_text(encoding="utf-8"))
            captured = dt.datetime.fromisoformat(snapshot["captured_at"]).timestamp()
            if time.time() - captured < max_age:
                return snapshot
        except (OSError, ValueError, KeyError, TypeError):
            pass
    snapshot = build_environment_snapshot(client, cfg)
    write_json(path, snapshot)
    return snapshot


def copy_referenced_assets(api_prompt: dict, input_root: Path, archive_dir: Path, cfg: dict) -> list[dict]:
    if not cfg["copy_input_assets"]:
        return []
    result = []
    seen = {}
    max_bytes = cfg["max_asset_copy_mb"] * 1024 * 1024
    for node_id, class_type, key, value in _iter_asset_values(api_prompt):
        source = resolve_input_asset(input_root, value)
        item = {"node_id": node_id, "class_type": class_type, "input": key, "source_value": value}
        if not source:
            item["status"] = "not_found_or_outside_input_root"
            result.append(item)
            continue
        if str(source) in seen:
            item["status"] = "duplicate_reference"
            item["archive_path"] = seen[str(source)]
            result.append(item)
            continue
        relative = source.relative_to(input_root.resolve())
        target = archive_dir / "assets" / "input" / relative
        try:
            copy_info = _copy_asset(source, target, max_bytes, cfg["hash_assets"])
        except OSError as exc:
            copy_info = {"status": "copy_failed", "error": str(exc)[:500]}
        item.update(copy_info)
        if copy_info.get("status") == "copied":
            item["archive_path"] = (Path("assets") / "input" / relative).as_posix()
            seen[str(source)] = item["archive_path"]
        result.append(item)
    return result


def _get_create_time(record: dict) -> dt.datetime:
    return _record_timestamp(record)


def sampling_for_image(image_meta: dict, history_graph: dict | None, output_node_id: Any) -> dict:
    """Extract one image's sampling parameters in the documented priority order.

    Image-level evidence always wins over the task-level History graph; a lower
    source only fills fields the higher sources left empty.
    """
    records: list[dict] = []
    if image_meta:
        decoded = decode_universal_metadata(image_meta)
        fields = decoded.get("parameter_fields") or {}
        if fields:
            records.append(from_parameter_fields(fields, SOURCE_UNIVERSAL))
        graph = embedded_prompt_graph(image_meta)
        if graph:
            records.append(from_graph(graph, None, SOURCE_IMAGE_GRAPH))
    if isinstance(history_graph, dict) and history_graph:
        records.append(from_graph(history_graph, output_node_id, SOURCE_HISTORY_GRAPH))
    if not records:
        return merge()
    return merge(*records)


def archive_job(prompt_id: str, record: dict, client: ComfyClient, cfg: dict, environment: dict, db: ArchiveDB) -> tuple[Path, list[dict]]:
    api_prompt, extra_data, outputs, ui_workflow = extract_prompt_record(record)
    output_files = collect_output_files(outputs)
    if not output_files:
        raise RuntimeError("History record has no output files")

    created = _get_create_time(record)
    folder_name = f"{created.strftime('%H%M%S')}_{safe_name(prompt_id[:12])}"
    final_dir = cfg["archive_root"] / created.strftime("%Y-%m-%d") / folder_name
    temp_dir = final_dir.with_name(final_dir.name + ".tmp")
    if final_dir.exists():
        # Recover pending idle-hash work if the process stopped after the
        # atomic folder rename but before the SQLite pending-job insert.
        recovered_pending = []
        try:
            existing_metadata = json.loads((final_dir / "metadata.json").read_text(encoding="utf-8"))
            for index, model in enumerate(existing_metadata.get("models", [])):
                if not isinstance(model, dict):
                    continue
                file_info = model.get("file")
                if model.get("hash_status") == "pending_idle_hash" and file_info:
                    model_path = Path(file_info.get("path", ""))
                    if model_path.is_file() and not db.get_hash(model_path):
                        db.add_pending_hash(model_path, final_dir, index)
                        recovered_pending.append({"path": model_path, "archive_dir": final_dir, "model_index": index})
        except (OSError, ValueError, TypeError):
            pass
        return final_dir, recovered_pending
    shutil.rmtree(temp_dir, ignore_errors=True)
    temp_dir.mkdir(parents=True, exist_ok=True)

    try:
        saved_outputs = []
        temp_refs = []
        download_failures = []
        universal_per_output = []
        chosen_api_prompt = api_prompt
        chosen_workflow = ui_workflow
        combined_raw: dict[str, str] = {}
        for index, item in enumerate(output_files, 1):
            folder_type = str(item.get("type", "output") or "output")
            if folder_type == "input":
                continue
            if folder_type == "temp":
                # temp 不进入正式图片库，只保存引用信息用于后续删除关联
                temp_refs.append({
                    "filename": item.get("filename"),
                    "subfolder": item.get("subfolder", ""),
                    "node_id": item.get("node_id"),
                    "output_key": item.get("output_key"),
                    "output_index": index,
                    "type": "temp",
                })
                continue
            filename = safe_name(Path(item["filename"]).name)
            target = temp_dir / "outputs" / f"{index:03d}_{filename}"
            try:
                download_info = client.download_to_path(item, target, cfg["hash_outputs"])
            except Exception as exc:
                download_failures.append(f"{item.get('filename')}: {exc}")
                saved_outputs.append({**item, "status": "download_failed", "error": str(exc)[:500]})
                continue
            output_record = dict(item)
            output_record.update(download_info)
            output_record["archive_path"] = (Path("outputs") / target.name).as_posix()
            image_meta = read_image_metadata(target)
            output_record["sampling_parameters"] = sampling_for_image(
                image_meta, api_prompt, output_record.get("node_id")
            )
            saved_outputs.append(output_record)

            if image_meta:
                # Keep per-image extras, but avoid duplicating large workflow/prompt JSON
                # already archived once in workflow.json and workflow_api.json.
                compact_meta = {k: v for k, v in image_meta.items() if k not in {"workflow", "prompt"}}
                universal_per_output.append({"output": output_record["archive_path"], "metadata": compact_meta})
                combined_raw.update({k: v for k, v in image_meta.items() if k not in combined_raw or not combined_raw[k]})
                if not chosen_api_prompt and image_meta.get("prompt"):
                    try:
                        parsed_prompt = json.loads(image_meta["prompt"])
                        if isinstance(parsed_prompt, dict):
                            chosen_api_prompt = parsed_prompt
                    except (ValueError, TypeError):
                        pass
                if not chosen_workflow and image_meta.get("workflow"):
                    try:
                        parsed_workflow = json.loads(image_meta["workflow"])
                        if isinstance(parsed_workflow, dict):
                            chosen_workflow = parsed_workflow
                    except (ValueError, TypeError):
                        pass

        if download_failures:
            raise RuntimeError("Output download incomplete; will retry whole job: " + " | ".join(download_failures[:5]))
        if not any(item.get("archive_path") for item in saved_outputs):
            raise RuntimeError("No output file could be downloaded")

        # Some History versions wrap the workflow in extra_data.extra_pnginfo.
        if not chosen_workflow:
            pnginfo = extra_data.get("extra_pnginfo", {}) if isinstance(extra_data, dict) else {}
            if isinstance(pnginfo, dict) and isinstance(pnginfo.get("workflow"), dict):
                chosen_workflow = pnginfo["workflow"]

        write_json(temp_dir / "workflow.json", chosen_workflow if isinstance(chosen_workflow, dict) else {
            "_status": "not_available", "reason": "No UI workflow found in History or output metadata."
        })
        write_json(temp_dir / "workflow_api.json", chosen_api_prompt if isinstance(chosen_api_prompt, dict) else {
            "_status": "not_available", "reason": "No API prompt graph found in History or output metadata."
        })
        write_json(temp_dir / "universal_metadata.json", universal_per_output)

        decoded = decode_universal_metadata(combined_raw)
        models = enrich_model_records(combined_raw, chosen_api_prompt or {}, cfg, db)
        assets = copy_referenced_assets(chosen_api_prompt or {}, cfg["input_root"], temp_dir, cfg)

        metadata = {
            "archive_schema_version": 2,
            "archiver_version": APP_VERSION,
            "prompt_id": prompt_id,
            "created_at": created.isoformat(timespec="seconds"),
            "archived_at": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
            "workflow": {"ui": "workflow.json", "api": "workflow_api.json"},
            "universal_metadata_file": "universal_metadata.json",
            "prompts": decoded["prompts"],
            "parameters": decoded["parameter_fields"],
            "universal_parameter_string": decoded["parameters"],
            "models": models,
            "assets": assets,
            "outputs": saved_outputs,
            "temp_files": temp_refs,
            "environment_file": "environment.json",
            "history_status": sanitize(record.get("status", {})),
            "notes": [
                "Original output images retain their embedded metadata; universal_metadata.json stores compact per-image extras, while workflow/prompt graphs are stored once in dedicated JSON files.",
                "Model files are referenced, not copied. Embedded Universal hashes and .sha256 sidecars are reused.",
                "Missing model hashes are queued for incremental hashing while ComfyUI is idle.",
                "Only referenced input assets inside the configured ComfyUI input directory are copied.",
            ],
        }
        write_json(temp_dir / "metadata.json", metadata)
        write_json(temp_dir / "environment.json", environment)

        manifest = []
        for path in sorted(temp_dir.rglob("*")):
            if path.is_file():
                rel = path.relative_to(temp_dir).as_posix()
                # Output and copied asset hashes were computed during transfer/copy.
                known = next((x.get("sha256") for x in saved_outputs if x.get("archive_path") == rel), None)
                if known is None:
                    for asset in assets:
                        if asset.get("archive_path") == rel:
                            known = asset.get("sha256")
                            break
                if rel.startswith("outputs/") or rel.startswith("assets/input/"):
                    file_hash = known  # Do not re-read large media when hashing is disabled.
                else:
                    file_hash = sha256_file(path)
                manifest.append({"path": rel, "size_bytes": path.stat().st_size, "sha256": file_hash})
        write_json(temp_dir / "manifest.json", {"prompt_id": prompt_id, "files": manifest})

        final_dir.parent.mkdir(parents=True, exist_ok=True)
        temp_dir.replace(final_dir)

        pending = []
        if cfg["hash_missing_models_when_idle"]:
            for index, model in enumerate(models):
                file_info = model.get("file")
                if model.get("hash_status") == "pending_idle_hash" and file_info:
                    model_path = Path(file_info["path"])
                    db.add_pending_hash(model_path, final_dir, index)
                    pending.append({"path": model_path, "archive_dir": final_dir, "model_index": index})
        return final_dir, pending
    except Exception:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise


def update_manifest(archive_dir: Path) -> None:
    """Refresh only mutable small JSON entries; never re-read large output images."""
    manifest_path = archive_dir / "manifest.json"
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        files = manifest.get("files", []) if isinstance(manifest, dict) else []
    except (OSError, ValueError, TypeError):
        files = []
    by_path = {item.get("path"): item for item in files if isinstance(item, dict) and item.get("path")}
    for relative in ("metadata.json",):
        path = archive_dir / relative
        if path.is_file():
            by_path[relative] = {"path": relative, "size_bytes": path.stat().st_size, "sha256": sha256_file(path)}
    metadata_path = archive_dir / "metadata.json"
    prompt_id = ""
    try:
        prompt_id = json.loads(metadata_path.read_text(encoding="utf-8")).get("prompt_id", "")
    except Exception:
        pass
    write_json(manifest_path, {"prompt_id": prompt_id, "files": list(by_path.values())})


class DeferredHashQueue:
    def __init__(self, db: ArchiveDB, chunk_bytes: int):
        self.db = db
        self.chunk_bytes = chunk_bytes
        self.jobs = deque()
        self._keys = set()
        for path, archive_dir, model_index in db.pending_hashes():
            self.add(path, archive_dir, model_index)

    def add(self, path: Path, archive_dir: Path, model_index: int) -> None:
        key = (str(path), str(archive_dir), int(model_index))
        if key in self._keys or not path.is_file():
            return
        try:
            job = DeferredHashJob(path)
        except OSError:
            return
        self.jobs.append({"key": key, "job": job, "archive_dir": archive_dir, "model_index": model_index})
        self._keys.add(key)

    def step(self, queue_active: bool | None) -> bool:
        """Process one chunk only when queue state is explicitly idle."""
        if queue_active is not False or not self.jobs:
            return False
        item = self.jobs[0]
        job: DeferredHashJob = item["job"]
        cached = self.db.get_hash(job.path)
        if cached:
            digest = cached
            job.done = True
        else:
            digest = job.step(allow=True, max_bytes=self.chunk_bytes)
        if job.error:
            self.db.remove_pending_hash(job.path, item["archive_dir"], item["model_index"])
            self.jobs.popleft()
            self._keys.discard(item["key"])
            log(f"模型哈希任务跳过：{job.path.name} | {job.error}")
            return True
        if digest:
            self.db.put_hash(job.path, digest)
            metadata_path = item["archive_dir"] / "metadata.json"
            try:
                metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
                model = metadata["models"][item["model_index"]]
                model["sha256"] = digest
                model["hash_status"] = "computed_while_idle"
                write_json(metadata_path, metadata)
                update_manifest(item["archive_dir"])
            except (OSError, ValueError, KeyError, IndexError, TypeError) as exc:
                log(f"模型哈希已计算，但更新档案失败：{exc}")
            self.db.remove_pending_hash(job.path, item["archive_dir"], item["model_index"])
            self.jobs.popleft()
            self._keys.discard(item["key"])
            log(f"空闲时完成模型哈希：{job.path.name}")
        return True


def load_config(config_path: Path) -> dict:
    raw = json.loads(config_path.read_text(encoding="utf-8"))
    tool_dir = config_path.resolve().parent

    def expand_path(value: str, base: Path) -> Path:
        p = Path(os.path.expandvars(os.path.expanduser(value)))
        return p.resolve() if p.is_absolute() else (base / p).resolve()

    portable_root = expand_path(raw.get("portable_root", ".."), tool_dir)
    comfyui_root = expand_path(raw.get("comfyui_root", "ComfyUI"), portable_root)
    archive_root = expand_path(raw.get("archive_root", "../ComfyUI_Archive"), tool_dir)
    models_root = expand_path(raw.get("models_root", "models"), comfyui_root)
    input_root = expand_path(raw.get("input_root", "input"), comfyui_root)
    output_root = expand_path(raw.get("output_root", "output"), comfyui_root)
    temp_root = expand_path(raw.get("temp_root", "temp"), comfyui_root)
    custom_nodes_root = expand_path(raw.get("custom_nodes_root", "custom_nodes"), comfyui_root)
    additional_roots = [expand_path(x, portable_root) for x in raw.get("additional_model_roots", [])]

    return {
        **raw,
        "portable_root": portable_root,
        "comfyui_root": comfyui_root,
        "archive_root": archive_root,
        "models_root": models_root,
        "input_root": input_root,
        "output_root": output_root,
        "temp_root": temp_root,
        "custom_nodes_root": custom_nodes_root,
        "additional_model_roots": additional_roots,
        "server_url": raw.get("server_url", "http://127.0.0.1:8188").rstrip("/"),
        "history_limit": max(10, int(raw.get("history_limit", 50))),
        "poll_seconds_idle": max(5, int(raw.get("poll_seconds_idle", 10))),
        "poll_seconds_busy": max(2, int(raw.get("poll_seconds_busy", 3))),
        "queue_check_seconds": max(1, int(raw.get("queue_check_seconds", 3))),
        "copy_input_assets": bool(raw.get("copy_input_assets", True)),
        "hash_assets": bool(raw.get("hash_assets", True)),
        "hash_outputs": bool(raw.get("hash_outputs", True)),
        "max_asset_copy_mb": max(1, int(raw.get("max_asset_copy_mb", 512))),
        "reuse_universal_sidecars": bool(raw.get("reuse_universal_sidecars", True)),
        "hash_missing_models_when_idle": bool(raw.get("hash_missing_models_when_idle", True)),
        "idle_hash_chunk_mb": max(1, int(raw.get("idle_hash_chunk_mb", 4))),
        "idle_hash_pause_ms": max(100, int(raw.get("idle_hash_pause_ms", 500))),
        "environment_refresh_hours": max(1, int(raw.get("environment_refresh_hours", 24))),
        "snapshot_custom_nodes": bool(raw.get("snapshot_custom_nodes", True)),
        "archive_existing_on_first_run": bool(raw.get("archive_existing_on_first_run", False)),
    }


def bootstrap(client: ComfyClient, db: ArchiveDB, cfg: dict, entries: list[tuple[str, dict]] | None = None) -> None:
    if db.get_kv("initialized") == "1":
        return
    if entries is None:
        entries = client.history()
    if not cfg["archive_existing_on_first_run"]:
        for prompt_id, _record in entries:
            db.mark(prompt_id, "baseline_skipped", "", "Existing history at first startup")
        log(f"首次启动：将当前 {len(entries)} 条 History 记录设为基线，不回溯旧任务。")
    else:
        log(f"首次启动：发现 {len(entries)} 条历史记录，将尝试归档。")
    db.set_kv("initialized", "1")


def run_history_cycle(client: ComfyClient, db: ArchiveDB, cfg: dict, environment: dict, hash_queue: DeferredHashQueue) -> int:
    archived = 0
    entries = list(reversed(client.history()))
    for prompt_id, record in entries:
        if db.is_done(prompt_id) or not _status_success(record):
            continue
        try:
            _api_prompt, _extra_data, outputs, _workflow = extract_prompt_record(record)
            if not collect_output_files(outputs):
                continue
            folder, pending = archive_job(prompt_id, record, client, cfg, environment, db)
            for item in pending:
                hash_queue.add(item["path"], item["archive_dir"], item["model_index"])
            db.mark(prompt_id, "archived", str(folder), "")
            archived += 1
            log(f"已归档：{prompt_id} -> {folder}")
        except Exception as exc:
            db.mark(prompt_id, "retry", "", str(exc))
            _mark_run_failed(cfg.get("archive_root"), prompt_id, str(exc))
            log(f"归档失败，后续轮询重试：{prompt_id} | {exc}")
    return archived


def _mark_run_failed(archive_root: Path, prompt_id: str, reason: str) -> None:
    """Best-effort: write a failed status into the main catalog.

    The archiver's own ``ArchiveDB`` is deliberately separate from the catalog;
    this helper opens the catalog only on the failure path and never lets a
    catalog error interrupt the archive loop.
    """
    try:
        from ..catalog import database, repositories  # noqa: PLC0415 - avoid a package cycle at import time
    except ImportError:  # pragma: no cover - standalone script mode
        return
    catalog_path = Path(archive_root) / ".image_archive" / "catalog.sqlite3"
    if not catalog_path.is_file():
        return
    try:
        conn = database.connect(catalog_path)
        try:
            with conn:
                repositories.set_run_status(conn, prompt_id, "failed", failure_reason=reason[:1000])
        finally:
            conn.close()
    except Exception:  # noqa: BLE001 - status update must never break archiving
        log(f"写入运行失败状态时出错：{prompt_id}")


def _now_iso() -> str:
    return dt.datetime.now().replace(microsecond=0).isoformat()


class ArchiveMonitor:
    """Controllable archive loop.

    The original ``main()`` owned this loop; the plugin runtime now runs the same
    logic in a daemon thread and stops it through ``stop_event``.
    """

    def __init__(self, config_path: Path | str, stop_event: threading.Event | None = None,
                 on_state=None, config: dict | None = None):
        self.config_path = Path(config_path).resolve()
        self.cfg = config or load_config(self.config_path)
        self.stop_event = stop_event or threading.Event()
        self.on_state = on_state
        self.state: dict[str, Any] = {
            "phase": "starting",
            "started_at": None,
            "last_history_at": None,
            "last_error_at": None,
            "error": None,
            "archived_last_cycle": 0,
            "archived_total": 0,
            "lock": "unknown",
            "queue_active": None,
        }
        self._lock: SingleInstanceLock | None = None
        self._db: ArchiveDB | None = None
        self._client: ComfyClient | None = None
        self._environment: dict = {}
        self._hash_queue: DeferredHashQueue | None = None

    def _set(self, **kwargs: Any) -> None:
        self.state.update(kwargs)
        if self.on_state is not None:
            try:
                self.on_state(dict(self.state))
            except Exception:  # a status callback must never kill the worker
                pass

    def snapshot(self) -> dict:
        return dict(self.state)

    def try_acquire_lock(self) -> bool:
        self._lock = SingleInstanceLock(self.cfg["archive_root"] / ".archiver.lock")
        try:
            self._lock.acquire()
        except RuntimeError as exc:
            self._lock = None
            log(str(exc))
            self._set(lock="held_by_other", error=str(exc))
            return False
        self._set(lock="held")
        return True

    def release_lock(self) -> None:
        if self._lock is not None:
            try:
                self._lock.release()
            finally:
                self._lock = None
            self._set(lock="released")

    def _prepare(self) -> None:
        self.cfg["archive_root"].mkdir(parents=True, exist_ok=True)
        self._client = ComfyClient(self.cfg["server_url"], self.cfg["history_limit"])
        self._db = ArchiveDB(self.cfg["archive_root"] / "archiver_state.sqlite3")

    def bootstrap_engine(self) -> list[tuple[str, dict]] | None:
        """Connect, snapshot environment and mark the first-run baseline."""
        assert self._client is not None and self._db is not None
        initial = wait_for_history_api(self._client, stop_event=self.stop_event)
        if initial is None:
            return None
        self._environment = load_environment_snapshot(self._client, self.cfg)
        self._hash_queue = DeferredHashQueue(self._db, self.cfg["idle_hash_chunk_mb"] * 1024 * 1024)
        bootstrap(self._client, self._db, self.cfg, initial)
        return initial

    def run_once(self) -> int:
        self._prepare()
        try:
            if self.bootstrap_engine() is None:
                return 0
            assert self._db and self._client and self._hash_queue
            count = run_history_cycle(self._client, self._db, self.cfg, self._environment, self._hash_queue)
            self._set(archived_last_cycle=count, archived_total=self.state["archived_total"] + count,
                      last_history_at=_now_iso(), phase="idle")
            return count
        finally:
            if self._db is not None:
                self._db.close()
                self._db = None

    def run_forever(self) -> None:
        self._prepare()
        try:
            if self.bootstrap_engine() is None:
                self._set(phase="stopped")
                return
            assert self._db and self._client and self._hash_queue
            cfg, client, db, hash_queue = self.cfg, self._client, self._db, self._hash_queue
            self._set(phase="running", started_at=_now_iso())
            log("轻量归档监控已启动（插件后台线程）；不使用 GPU。")
            last_history = 0.0
            last_queue_check = 0.0
            last_environment_refresh = time.monotonic()
            queue_state: bool | None = None
            last_error_time = 0.0
            while not self.stop_event.is_set():
                try:
                    now = time.monotonic()
                    if now - last_environment_refresh >= cfg["environment_refresh_hours"] * 3600:
                        try:
                            self._environment = load_environment_snapshot(client, cfg, force_refresh=True)
                            log("运行环境快照已刷新。")
                        except Exception as exc:
                            log(f"环境快照刷新失败，继续使用上一次快照：{exc}")
                        last_environment_refresh = now
                    queue_interval = 1 if hash_queue.jobs else cfg["queue_check_seconds"]
                    if now - last_queue_check >= queue_interval:
                        queue_state = client.queue_active()
                        self._set(queue_active=queue_state)
                        last_queue_check = now
                    history_interval = cfg["poll_seconds_busy"] if queue_state is True else cfg["poll_seconds_idle"]
                    if now - last_history >= history_interval:
                        try:
                            count = run_history_cycle(client, db, cfg, self._environment, hash_queue)
                            last_history = now
                            self._set(last_history_at=_now_iso(), archived_last_cycle=count,
                                      archived_total=self.state["archived_total"] + count, error=None)
                        except Exception as exc:
                            if now - last_error_time > 30:
                                log(f"History 轮询异常，稍后重试：{exc}")
                                self._set(error=str(exc), last_error_at=_now_iso())
                                last_error_time = now
                            last_history = now
                    if hash_queue.jobs and queue_state is False:
                        did_work = hash_queue.step(queue_state)
                        self.stop_event.wait(cfg["idle_hash_pause_ms"] / 1000.0 if did_work else 1.0)
                    else:
                        self.stop_event.wait(1.0)
                except Exception as exc:  # keep the thread alive across unexpected errors
                    log(f"归档线程异常：{exc}")
                    self._set(error=str(exc), last_error_at=_now_iso())
                    self.stop_event.wait(5.0)
            self._set(phase="stopped")
            log("归档监控已停止。")
        finally:
            if self._db is not None:
                self._db.close()
                self._db = None

    def stop(self) -> None:
        self.stop_event.set()


def main() -> int:
    parser = argparse.ArgumentParser(description="Lightweight ComfyUI generation archiver")
    parser.add_argument("--config", default="config.json")
    parser.add_argument("--test", action="store_true", help="Test API and paths only")
    parser.add_argument("--once", action="store_true", help="Run one History cycle and exit")
    parser.add_argument("--status", action="store_true", help="Show archive database counts")
    args = parser.parse_args()
    config_path = Path(args.config).resolve()
    cfg = load_config(config_path)
    cfg["archive_root"].mkdir(parents=True, exist_ok=True)
    client = ComfyClient(cfg["server_url"], cfg["history_limit"])

    if args.test:
        stats = client.system_stats()
        system = stats.get("system", {}) if isinstance(stats, dict) else {}
        log(f"API 连接成功：{cfg['server_url']}")
        log(f"ComfyUI：{system.get('comfyui_version', 'unknown')}")
        log(f"Python：{system.get('python_version', 'unknown')} | PyTorch：{system.get('pytorch_version', 'unknown')}")
        log(f"Portable：{cfg['portable_root']}")
        log(f"ComfyUI：{cfg['comfyui_root']}")
        log(f"归档目录：{cfg['archive_root']}")
        return 0

    if args.status:
        db = ArchiveDB(cfg["archive_root"] / "archiver_state.sqlite3")
        try:
            rows = db.conn.execute("SELECT status,COUNT(*) FROM jobs GROUP BY status").fetchall()
            print(json.dumps({status: count for status, count in rows}, ensure_ascii=False, indent=2))
            return 0
        finally:
            db.close()

    monitor = ArchiveMonitor(config_path, config=cfg)
    try:
        if args.once:
            if not monitor.try_acquire_lock():
                return 1
            monitor.run_once()
            return 0
        if not monitor.try_acquire_lock():
            return 1
        monitor.run_forever()
        return 0
    except KeyboardInterrupt:
        log("归档监控已停止。")
        return 0
    finally:
        monitor.release_lock()


if __name__ == "__main__":
    raise SystemExit(main())
