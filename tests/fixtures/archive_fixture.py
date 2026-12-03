"""Test fixtures: build a tiny archive tree the scanner can index.

Everything is generated into a temp dir, so tests never touch the real archive.
"""
from __future__ import annotations

import hashlib
import json
import struct
import zlib
from pathlib import Path

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def _chunk(kind: bytes, payload: bytes) -> bytes:
    return (
        struct.pack(">I", len(payload))
        + kind
        + payload
        + struct.pack(">I", zlib.crc32(kind + payload) & 0xFFFFFFFF)
    )


def write_png(path: Path, width: int = 8, height: int = 12, color: tuple[int, int, int] = (30, 40, 60)) -> None:
    """Write a real PNG (Pillow reads it, and so does the thumbnail path)."""
    raw = b"".join(b"\x00" + bytes(color) * width for _ in range(height))
    body = (
        PNG_SIGNATURE
        + _chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + _chunk(b"IDAT", zlib.compress(raw, 6))
        + _chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)


def write_png_text_chunk(path: Path, keyword: str, value: bytes, width: int = 8, height: int = 12) -> None:
    raw = b"".join(b"\x00" + bytes((10, 20, 30)) * width for _ in range(height))
    body = (
        PNG_SIGNATURE
        + _chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + _chunk(b"tEXt", keyword.encode("latin1") + b"\x00" + value)
        + _chunk(b"IDAT", zlib.compress(raw, 6))
        + _chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)


def write_png_with_graph(path: Path, graph: dict) -> None:
    """A PNG carrying an arbitrary ComfyUI API prompt graph as ``prompt``."""
    write_png_text_chunk(path, "prompt", json.dumps(graph, ensure_ascii=False).encode("utf-8"))


def write_png_with_parameters(path: Path, parameters: str) -> None:
    """A PNG carrying an A1111/Universal ``parameters`` text chunk."""
    write_png_text_chunk(path, "parameters", parameters.encode("utf-8"))


def write_png_with_prompt(path: Path, positive: str, negative: str, seed: int, steps: int, cfg: float) -> None:
    """A PNG carrying ComfyUI's ``prompt`` text chunk, which the normalizer decodes."""
    graph = {
        "1": {"class_type": "CLIPTextEncode", "inputs": {"text": positive}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": negative}},
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": steps,
                "cfg": cfg,
                "sampler_name": "euler",
                "scheduler": "normal",
                "denoise": 1.0,
            },
        },
    }
    # ComfyUI writes the API prompt graph itself as the ``prompt`` text chunk.
    write_png_with_graph(path, graph)


def build_task(
    root: Path,
    relpath: str,
    prompt_id: str,
    *,
    images: int = 1,
    positive: str = "a quiet harbour at dawn",
    negative: str = "blurry",
    with_ui_workflow: bool = True,
    with_api_workflow: bool = True,
    seed: int = 42,
) -> Path:
    """Create one archive task directory in the same layout the archiver writes."""
    task = root / relpath
    (task / "outputs").mkdir(parents=True, exist_ok=True)

    files: list[dict] = []
    image_names = []
    for index in range(images):
        name = f"outputs/{index + 1:03d}_sample_{index:05d}_.png"
        write_png_with_prompt(task / name, positive, negative, seed + index, 20, 4.5)
        image_names.append(name)
        files.append({"path": name, "size_bytes": (task / name).stat().st_size, "sha256": _sha(task / name)})

    if with_ui_workflow:
        workflow = {
            "name": f"fixture-{prompt_id}",
            "nodes": [
                {"id": 1, "type": "CLIPTextEncode", "pos": [0, 0], "size": [220, 90], "title": "正向提示词"},
                {"id": 2, "type": "KSampler", "pos": [260, 0], "size": [240, 130]},
                {"id": 3, "type": "SaveImage", "pos": [540, 0], "size": [220, 90]},
            ],
            "links": [[1, 1, 0, 2, 0, "CONDITIONING"], [2, 2, 0, 3, 0, "IMAGE"]],
        }
        (task / "workflow.json").write_text(json.dumps(workflow), encoding="utf-8")
        files.append({"path": "workflow.json", "size_bytes": (task / "workflow.json").stat().st_size,
                      "sha256": _sha(task / "workflow.json")})

    if with_api_workflow:
        api = {
            "1": {"class_type": "CLIPTextEncode", "inputs": {"text": positive}},
            "2": {"class_type": "SaveImage", "inputs": {"filename_prefix": "sample"}},
        }
        (task / "workflow_api.json").write_text(json.dumps(api), encoding="utf-8")
        files.append({"path": "workflow_api.json", "size_bytes": (task / "workflow_api.json").stat().st_size,
                      "sha256": _sha(task / "workflow_api.json")})

    metadata = {
        "prompt_id": prompt_id,
        "created_at": "2026-11-20T10:00:00+08:00",
        "outputs": image_names,
        "prompts": {},
        "models": [],
        "assets": [],
    }
    (task / "metadata.json").write_text(json.dumps(metadata, ensure_ascii=False), encoding="utf-8")
    files.append({"path": "metadata.json", "size_bytes": (task / "metadata.json").stat().st_size,
                  "sha256": _sha(task / "metadata.json")})
    (task / "manifest.json").write_text(
        json.dumps({"prompt_id": prompt_id, "files": files}, ensure_ascii=False), encoding="utf-8"
    )
    return task


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ksampler_graph(seed: int, steps: int = 20, cfg: float = 4.5, sampler: str = "euler") -> dict:
    """A minimal KSampler → VAEDecode → SaveImage API graph."""
    return {
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed, "steps": steps, "cfg": cfg, "sampler_name": sampler,
                "scheduler": "normal", "denoise": 1.0,
            },
        },
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0]}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0]}},
    }


def build_task_with_outputs(
    root: Path,
    relpath: str,
    prompt_id: str,
    outputs: list[dict],
    *,
    api_graph: dict | None = None,
    task_parameters: dict | None = None,
) -> Path:
    """Build a task whose metadata.json controls per-output sampling exactly.

    Each output spec accepts ``name`` plus one of ``graph`` / ``parameters``
    (image content), ``node_id`` (History output node) and ``sampling``
    (a pre-existing ``sampling_parameters`` block).
    """
    task = root / relpath
    (task / "outputs").mkdir(parents=True, exist_ok=True)
    entries: list[dict] = []
    manifest: list[dict] = []
    for item in outputs:
        name = item["name"]
        path = task / "outputs" / name
        if item.get("graph") is not None:
            write_png_with_graph(path, item["graph"])
        elif item.get("parameters") is not None:
            write_png_with_parameters(path, item["parameters"])
        else:
            write_png(path)
        entry = {
            "filename": name,
            "archive_path": f"outputs/{name}",
            "size_bytes": path.stat().st_size,
            "sha256": _sha(path),
        }
        if item.get("node_id"):
            entry["node_id"] = item["node_id"]
        if item.get("sampling"):
            entry["sampling_parameters"] = item["sampling"]
        entries.append(entry)
        manifest.append({"path": f"outputs/{name}", "size_bytes": entry["size_bytes"], "sha256": entry["sha256"]})

    metadata = {
        "prompt_id": prompt_id,
        "created_at": "2026-11-20T10:00:00+08:00",
        "outputs": entries,
        "prompts": {},
        "models": [],
        "assets": [],
        "workflow": {"ui": "workflow.json", "api": "workflow_api.json"},
    }
    if task_parameters is not None:
        metadata["parameters"] = task_parameters
    (task / "metadata.json").write_text(json.dumps(metadata, ensure_ascii=False), encoding="utf-8")
    manifest.append({"path": "metadata.json", "size_bytes": (task / "metadata.json").stat().st_size,
                     "sha256": _sha(task / "metadata.json")})
    if api_graph is not None:
        (task / "workflow_api.json").write_text(json.dumps(api_graph), encoding="utf-8")
        manifest.append({"path": "workflow_api.json", "size_bytes": (task / "workflow_api.json").stat().st_size,
                         "sha256": _sha(task / "workflow_api.json")})
    (task / "manifest.json").write_text(
        json.dumps({"prompt_id": prompt_id, "files": manifest}, ensure_ascii=False), encoding="utf-8"
    )
    return task


def sampling_block(seed: int, steps: int = 20, cfg: float = 4.5, sampler: str = "euler",
                   source: str = "image_prompt_graph", status: str = "complete") -> dict:
    """A persisted ``sampling_parameters`` block as the archiver writes it."""
    fields = {key: source for key in ("seed", "steps", "cfg", "sampler", "scheduler", "denoise")}
    return {
        "seed": seed, "steps": steps, "cfg": cfg, "sampler": sampler,
        "scheduler": "normal", "denoise": 1.0,
        "source": source, "status": status, "node_ids": ["3"],
        "missing_fields": [], "stages": [], "fields": fields,
    }
