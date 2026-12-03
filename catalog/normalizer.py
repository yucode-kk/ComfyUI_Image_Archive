"""Turn an archive task directory into normalized catalog rows.

Priority for per-image fields follows the design: image-level universal
metadata first, then task-level ``metadata.json`` for missing fields only, then
a read-only fallback to the image file itself. Nothing here writes to the
archive.
"""
from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from pathlib import Path
from typing import Any

try:
    from ..archive_engine.archiver_core import decode_universal_metadata, read_image_metadata
    from ..archive_engine.sampling import (
        SAMPLING_FIELDS,
        SOURCE_HISTORY_GRAPH,
        SOURCE_IMAGE_GRAPH,
        SOURCE_TASK_FALLBACK,
        SOURCE_UNIVERSAL,
        STATUS_COMPLETE,
        STATUS_PARTIAL,
        STATUS_UNAVAILABLE,
        embedded_prompt_graph,
        from_graph,
        from_parameter_fields,
        from_record,
        merge,
    )
except ImportError:  # standalone (script/test) import
    import sys

    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "archive_engine"))
    from archiver_core import decode_universal_metadata, read_image_metadata
    from sampling import (
        SAMPLING_FIELDS,
        SOURCE_HISTORY_GRAPH,
        SOURCE_IMAGE_GRAPH,
        SOURCE_TASK_FALLBACK,
        SOURCE_UNIVERSAL,
        STATUS_COMPLETE,
        STATUS_PARTIAL,
        STATUS_UNAVAILABLE,
        embedded_prompt_graph,
        from_graph,
        from_parameter_fields,
        from_record,
        merge,
    )

# Map a precise sampling origin onto the coarse vocabulary the gallery filter
# and the field-source tags have always used.
_LEGACY_SOURCES = {
    SOURCE_UNIVERSAL: "image_metadata",
    SOURCE_IMAGE_GRAPH: "image_file_fallback",
    SOURCE_HISTORY_GRAPH: "task_metadata_fallback",
    SOURCE_TASK_FALLBACK: "task_metadata_fallback",
}

UNKNOWN_STATUS = {"_status": "not_available"}

# Bump whenever extraction/normalization gains new fields or fixes: the scanner
# re-parses every archive once per version instead of trusting manifest
# fingerprints that predate the change.
NORMALIZER_VERSION = "3"

# Output nodes whose ``filename_prefix`` names the file they wrote. Older
# archives do not always record the History output node id, so the prefix is
# the deterministic link between a file and its node — but only when exactly
# one node claims that prefix.
_OUTPUT_NODE_TYPES = {
    "SaveImage", "PreviewImage", "SaveAnimatedWEBP", "SaveAnimatedPNG", "VHS_VideoCombine",
}
_OUTPUT_COUNTER = re.compile(r"_\d{4,6}_?(\.\w+)$")


def _output_prefix(subfolder: Any, filename: str) -> str:
    full = f"{str(subfolder or '').strip('/')}/{filename}" if subfolder else str(filename or "")
    stem = _OUTPUT_COUNTER.sub(r"\1", full.replace("\\", "/"))
    return stem.rsplit(".", 1)[0]


def _prefix_node_index(graph: dict | None) -> dict[str, str]:
    """Map a unique ``filename_prefix`` to its output node id."""
    index: dict[str, list[str]] = {}
    for node_id, node in (graph or {}).items():
        if not isinstance(node, dict) or str(node.get("class_type")) not in _OUTPUT_NODE_TYPES:
            continue
        inputs = node.get("inputs") if isinstance(node.get("inputs"), dict) else {}
        prefix = str(inputs.get("filename_prefix") or "").replace("\\", "/").strip("/")
        if prefix:
            index.setdefault(prefix, []).append(str(node_id))
    return {prefix: ids[0] for prefix, ids in index.items() if len(ids) == 1}


def load_json(path: Path) -> Any:
    try:
        with Path(path).open("r", encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError, json.JSONDecodeError):
        return None


def normalize_text(value: Any) -> str:
    if value is None:
        return ""
    text = value if isinstance(value, str) else str(value)
    return unicodedata.normalize("NFC", text.replace("\r\n", "\n").replace("\r", "\n"))


def text_value(value: Any) -> str | None:
    if value is None or isinstance(value, (dict, list)):
        return None
    text = str(value).strip()
    return text or None


def prompt_hash(positive: str, negative: str) -> str:
    payload = f"{positive}\u0000{negative}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def canonical_hash(value: Any) -> str:
    payload = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


_TEXT_KEYS = ("text", "text_g", "text_l", "prompt", "string")


def _link_text(graph: dict, link: Any, depth: int = 0) -> str | None:
    """Resolve a link to the first text value found upstream (bounded depth)."""
    if depth > 4 or not isinstance(link, (list, tuple)) or not link:
        return None
    node = graph.get(str(link[0]))
    if not isinstance(node, dict):
        return None
    inputs = node.get("inputs") if isinstance(node.get("inputs"), dict) else {}
    for key in _TEXT_KEYS + ("positive", "conditioning"):
        value = inputs.get(key)
        if isinstance(value, str) and value.strip():
            return value
        if isinstance(value, (list, tuple)):
            found = _link_text(graph, value, depth + 1)
            if found:
                return found
    return None


def prompts_from_prompt_graph(graph: dict) -> tuple[str, str]:
    """Read positive/negative text out of an embedded ComfyUI API prompt graph."""
    if not isinstance(graph, dict):
        return "", ""
    positive = negative = ""
    for node in graph.values():
        if not isinstance(node, dict):
            continue
        inputs = node.get("inputs") if isinstance(node.get("inputs"), dict) else {}
        if "positive" not in inputs or "negative" not in inputs:
            continue
        positive = positive or (_link_text(graph, inputs.get("positive")) or "")
        negative = negative or (_link_text(graph, inputs.get("negative")) or "")
        if positive and negative:
            break
    if not positive and not negative:
        texts: list[str] = []
        for node in graph.values():
            if not isinstance(node, dict):
                continue
            inputs = node.get("inputs") if isinstance(node.get("inputs"), dict) else {}
            for key in _TEXT_KEYS:
                value = inputs.get(key)
                if isinstance(value, str) and value.strip():
                    texts.append(value)
                    break
        if len(texts) >= 2:
            positive, negative = texts[0], texts[1]
        elif texts:
            positive = texts[0]
    return positive, negative


def _image_size(path: Path) -> tuple[int | None, int | None]:
    try:
        from PIL import Image

        with Image.open(path) as image:
            return int(image.width), int(image.height)
    except Exception:
        return None, None


def _universal_map(archive_dir: Path) -> dict[str, dict]:
    data = load_json(archive_dir / "universal_metadata.json")
    out: dict[str, dict] = {}
    if isinstance(data, list):
        for item in data:
            if not isinstance(item, dict):
                continue
            key = item.get("output") or item.get("path") or item.get("file")
            if key:
                out[str(key).replace("\\", "/")] = item.get("metadata") if isinstance(item.get("metadata"), dict) else {}
    elif isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, dict):
                out[str(key).replace("\\", "/")] = value
    return out


def _workflow_ui(archive_dir: Path, relpath: str | None) -> dict:
    info = {"kind": "ui", "availability": "missing", "relpath": relpath, "data": None,
            "content_hash": None, "node_count": 0, "node_types": [], "name": None, "detail": None}
    if not relpath:
        info["detail"] = "归档未记录 UI 工作流文件"
        return info
    path = archive_dir / relpath
    if not path.is_file():
        info["detail"] = "workflow.json 不存在"
        return info
    data = load_json(path)
    if data is None:
        info["availability"] = "invalid"
        info["detail"] = "workflow.json 无法解析"
        return info
    if isinstance(data, dict) and data.get("_status") == "not_available":
        info["availability"] = "not_available"
        info["detail"] = str(data.get("reason") or "归档器标记为不可用")
        return info
    nodes = data.get("nodes") if isinstance(data, dict) else None
    if not isinstance(nodes, list):
        info["availability"] = "invalid"
        info["detail"] = "缺少 nodes 数组，不是 UI 工作流"
        return info
    info.update(
        availability="available",
        data=data,
        content_hash=canonical_hash(data),
        node_count=len(nodes),
        node_types=sorted({str(n.get("type")) for n in nodes if isinstance(n, dict) and n.get("type")}),
        name=text_value(data.get("name") or (data.get("extra") or {}).get("name") if isinstance(data.get("extra"), dict) else data.get("name")),
    )
    return info


def _workflow_api(archive_dir: Path, relpath: str | None) -> dict:
    info = {"kind": "api", "availability": "missing", "relpath": relpath, "data": None,
            "content_hash": None, "node_count": 0, "node_types": [], "name": None, "detail": None}
    if not relpath:
        info["detail"] = "归档未记录 API 执行图"
        return info
    path = archive_dir / relpath
    if not path.is_file():
        info["detail"] = "workflow_api.json 不存在"
        return info
    data = load_json(path)
    if data is None:
        info["availability"] = "invalid"
        info["detail"] = "workflow_api.json 无法解析"
        return info
    if isinstance(data, dict) and data.get("_status") == "not_available":
        info["availability"] = "not_available"
        info["detail"] = str(data.get("reason") or "归档器标记为不可用")
        return info
    if not isinstance(data, dict) or not data:
        info["availability"] = "invalid"
        info["detail"] = "不是 API Prompt Graph 对象"
        return info
    entries = [v for v in data.values() if isinstance(v, dict) and v.get("class_type")]
    if not entries:
        info["availability"] = "invalid"
        info["detail"] = "没有 class_type 节点"
        return info
    info.update(
        availability="available",
        data=data,
        content_hash=canonical_hash(data),
        node_count=len(entries),
        node_types=sorted({str(v.get("class_type")) for v in entries}),
    )
    return info


def _temp_files(metadata: dict) -> list[dict]:
    raw = metadata.get("temp_files") if isinstance(metadata.get("temp_files"), list) else []
    out: list[dict] = []
    for item in raw:
        if not isinstance(item, dict) or not item.get("filename"):
            continue
        out.append({
            "file_type": str(item.get("type", "temp") or "temp"),
            "filename": text_value(item.get("filename")),
            "subfolder": text_value(item.get("subfolder", "")),
            "node_id": text_value(item.get("node_id")),
            "output_key": text_value(item.get("output_key")),
            "output_index": item.get("output_index"),
        })
    return out


def _outputs(archive_dir: Path, metadata: dict) -> list[dict]:
    items: list[dict] = []
    raw = metadata.get("outputs") if isinstance(metadata.get("outputs"), list) else []
    for entry in raw:
        if not isinstance(entry, dict):
            continue
        rel = entry.get("archive_path") or entry.get("path")
        if not rel:
            filename = entry.get("filename")
            if not filename:
                continue
            subfolder = entry.get("subfolder") or ""
            rel = f"outputs/{subfolder}/{filename}" if subfolder else f"outputs/{filename}"
        items.append({**entry, "relpath": str(rel).replace("\\", "/")})
    known = {item["relpath"] for item in items}
    outputs_dir = archive_dir / "outputs"
    if outputs_dir.is_dir():
        for path in sorted(outputs_dir.rglob("*")):
            if path.is_file():
                rel = path.relative_to(archive_dir).as_posix()
                if rel not in known:
                    items.append({"relpath": rel, "filename": path.name, "archive_path": rel})
                    known.add(rel)
    return items


def normalize_archive(archive_dir: Path, archive_root: Path) -> dict:
    archive_dir = Path(archive_dir)
    archive_root = Path(archive_root)
    metadata_path = archive_dir / "metadata.json"
    metadata = load_json(metadata_path)
    if metadata is None and metadata_path.is_file():
        # An unreadable task descriptor is a real indexing failure: silently
        # treating it as an empty archive would hide every image in the task.
        raise ValueError("metadata.json 无法解析")
    if not isinstance(metadata, dict):
        metadata = {}
    relpath = archive_dir.relative_to(archive_root).as_posix()
    prompt_id = str(metadata.get("prompt_id") or archive_dir.name.split("_", 1)[-1])
    task_prompts = metadata.get("prompts") if isinstance(metadata.get("prompts"), dict) else {}
    task_params = metadata.get("parameters") if isinstance(metadata.get("parameters"), dict) else {}
    universal = _universal_map(archive_dir)
    manual_manifest = archive_dir / "manifest.json"
    try:
        stat = manual_manifest.stat()
        manifest_mtime_ns, manifest_size = stat.st_mtime_ns, stat.st_size
    except OSError:
        manifest_mtime_ns, manifest_size = None, None

    outputs_list = _outputs(archive_dir, metadata)
    single_output = len(outputs_list) == 1
    workflow_info = metadata.get("workflow") if isinstance(metadata.get("workflow"), dict) else {}
    ui_info = _workflow_ui(archive_dir, text_value(workflow_info.get("ui")) or "workflow.json")
    api_info = _workflow_api(archive_dir, text_value(workflow_info.get("api")) or "workflow_api.json")
    api_graph = api_info.get("data") if api_info.get("availability") == "available" else None
    prefix_index = _prefix_node_index(api_graph) if api_graph else {}

    images: list[dict] = []
    for entry in outputs_list:
        rel = entry["relpath"]
        path = archive_dir / rel
        if not path.is_file():
            continue
        node_id = text_value(entry.get("node_id"))
        node_id_source = "metadata" if node_id else None
        if not node_id and prefix_index:
            matched = prefix_index.get(_output_prefix(entry.get("subfolder"), entry.get("filename") or path.name))
            if matched:
                node_id, node_id_source = matched, "filename_prefix"
        sources: dict[str, str] = {}
        universal_entry = universal.get(rel) or universal.get(rel.split("/", 1)[-1])
        decoded: dict = {}
        fields: dict = {}
        if isinstance(universal_entry, dict) and universal_entry:
            decoded = decode_universal_metadata(universal_entry)
            fields = decoded.get("parameter_fields") or {}
        positive = normalize_text((decoded.get("prompts") or {}).get("positive", ""))
        negative = normalize_text((decoded.get("prompts") or {}).get("negative", ""))
        for key in ("positive", "negative"):
            value = positive if key == "positive" else negative
            sources[key] = "image_metadata" if value else "unknown"

        sampling_records: list[dict] = []
        stored = entry.get("sampling_parameters")
        if isinstance(stored, dict) and stored:
            sampling_records.append(from_record(stored))
        if fields:
            sampling_records.append(from_parameter_fields(fields, SOURCE_UNIVERSAL))
        sampling = merge(*sampling_records) if sampling_records else merge()

        if not positive or not negative or sampling.get("status") != STATUS_COMPLETE:
            file_fields = read_image_metadata(path)
            if file_fields:
                file_decoded = decode_universal_metadata(file_fields)
                file_pos = normalize_text((file_decoded.get("prompts") or {}).get("positive", ""))
                file_neg = normalize_text((file_decoded.get("prompts") or {}).get("negative", ""))
                if not positive and file_pos:
                    positive, sources["positive"] = file_pos, "image_file_fallback"
                if not negative and file_neg:
                    negative, sources["negative"] = file_neg, "image_file_fallback"
                file_parameter_fields = file_decoded.get("parameter_fields") or {}
                if file_parameter_fields:
                    sampling_records.append(from_parameter_fields(file_parameter_fields, SOURCE_UNIVERSAL))
                graph = embedded_prompt_graph(file_fields)
                if graph:
                    sampling_records.append(from_graph(graph, None, SOURCE_IMAGE_GRAPH))
                    if not positive or not negative:
                        graph_positive, graph_negative = prompts_from_prompt_graph(graph)
                        if not positive and graph_positive:
                            positive, sources["positive"] = normalize_text(graph_positive), "image_file_fallback"
                        if not negative and graph_negative:
                            negative, sources["negative"] = normalize_text(graph_negative), "image_file_fallback"
                sampling = merge(*sampling_records)

        if sampling.get("status") != STATUS_COMPLETE and api_graph:
            history_sampling = from_graph(api_graph, node_id, SOURCE_HISTORY_GRAPH)
            if node_id_source == "filename_prefix" and history_sampling.get("status") != STATUS_UNAVAILABLE:
                history_sampling["node_id_source"] = "filename_prefix"
            sampling_records.append(history_sampling)
            sampling = merge(*sampling_records)

        task_pos = normalize_text(task_prompts.get("positive"))
        task_neg = normalize_text(task_prompts.get("negative"))
        if not positive and task_pos:
            positive, sources["positive"] = task_pos, "task_metadata_fallback"
        if not negative and task_neg:
            negative, sources["negative"] = task_neg, "task_metadata_fallback"

        if sampling.get("status") == STATUS_UNAVAILABLE and single_output and api_graph:
            # The output node did not lead to a sampler; only a task with a
            # single output may fall back to the task graph as a whole.
            fallback = from_graph(api_graph, None, SOURCE_HISTORY_GRAPH)
            if fallback.get("status") in {STATUS_COMPLETE, STATUS_PARTIAL}:
                fallback["task_level_fallback"] = True
                sampling_records.append(fallback)
                sampling = merge(*sampling_records)
        if sampling.get("status") == STATUS_UNAVAILABLE and single_output and task_params:
            task_sampling = from_parameter_fields(task_params, SOURCE_TASK_FALLBACK)
            if task_sampling.get("status") != STATUS_UNAVAILABLE:
                sampling_records.append(task_sampling)
                sampling = merge(*sampling_records)

        params = {field: text_value(sampling.get(field)) for field in SAMPLING_FIELDS}
        sampling_origins = sampling.get("fields") or {}
        for key, value in params.items():
            sources[key] = str(sampling_origins.get(key) or "unknown") if value else "unknown"

        used = {sources[key] for key in ("positive", "negative") if sources.get(key) != "unknown"}
        used |= {_LEGACY_SOURCES.get(sources[key], "unknown") for key in SAMPLING_FIELDS
                 if sources.get(key) not in (None, "unknown")}
        if "image_metadata" in used:
            metadata_source = "image_metadata"
        elif "image_file_fallback" in used:
            metadata_source = "image_file_fallback"
        elif "task_metadata_fallback" in used:
            metadata_source = "task_metadata_fallback"
        else:
            metadata_source = "unknown"

        width, height = _image_size(path)
        declared = entry.get("width") or entry.get("size")
        if (width is None or height is None) and isinstance(declared, (list, tuple)) and len(declared) == 2:
            width, height = int(declared[0]), int(declared[1])
        images.append({
            "relpath": rel,
            "filename": entry.get("filename") or path.name,
            "format": path.suffix.lstrip(".").lower() or None,
            "width": width,
            "height": height,
            "size_bytes": path.stat().st_size,
            "sha256": text_value(entry.get("sha256")),
            "positive": positive,
            "negative": negative,
            "params": params,
            "sampling": sampling,
            "metadata_source": metadata_source,
            "sources": sources,
            "output_node_id": node_id,
            "output_subfolder": text_value(entry.get("subfolder")),
            "created_at": text_value(metadata.get("created_at")),
        })

    models: list[dict] = []
    for model in metadata.get("models") or []:
        if not isinstance(model, dict) or not model.get("name"):
            continue
        file_info = model.get("file") if isinstance(model.get("file"), dict) else {}
        models.append({
            "role": text_value(model.get("role")) or "model",
            "category": text_value(model.get("category")),
            "name": str(model.get("name")),
            "sha256": text_value(model.get("sha256")),
            "hash_status": text_value(model.get("hash_status")),
            "file_path": text_value(file_info.get("path")),
            "size_bytes": file_info.get("size_bytes") if isinstance(file_info.get("size_bytes"), int) else None,
        })

    assets: list[dict] = []
    for asset in metadata.get("assets") or []:
        if not isinstance(asset, dict):
            continue
        assets.append({
            "name": text_value(asset.get("name") or asset.get("source") or asset.get("archive_path")) or "未命名素材",
            "role": text_value(asset.get("role") or asset.get("kind")),
            "archive_path": text_value(asset.get("archive_path")),
            "size_bytes": asset.get("size_bytes") if isinstance(asset.get("size_bytes"), int) else None,
            "sha256": text_value(asset.get("sha256")),
            "status": text_value(asset.get("status")) or ("copied" if asset.get("archive_path") else "referenced"),
            "detail": text_value(asset.get("detail") or asset.get("reason")),
        })

    run_name = text_value(ui_info.get("name")) if ui_info.get("availability") == "available" else None
    return {
        "prompt_id": prompt_id,
        "archive_relpath": relpath,
        "created_at": text_value(metadata.get("created_at")),
        "archived_at": text_value(metadata.get("archived_at")),
        "schema_version": metadata.get("archive_schema_version"),
        "manifest_mtime_ns": manifest_mtime_ns,
        "manifest_size": manifest_size,
        "images": images,
        "models": models,
        "assets": assets,
        "workflows": [ui_info, api_info],
        "run_name": run_name,
        "run_params": task_params if isinstance(task_params, dict) and task_params else None,
        "temp_files": _temp_files(metadata),
    }
