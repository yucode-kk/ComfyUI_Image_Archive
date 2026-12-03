# -*- coding: utf-8 -*-
"""Small, dependency-free metadata readers for ComfyUI archive images."""
from __future__ import annotations

import json
import re
import struct
import zlib
from pathlib import Path
from typing import Any

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
HEX64 = re.compile(r"(?i)(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])")
MAX_METADATA_CHUNK = 128 * 1024 * 1024


def _decode_text(value: bytes) -> str:
    return value.decode("utf-8", errors="replace").rstrip("\x00")


def _add_prefixed_value(result: dict[str, str], text: str) -> bool:
    """Decode Universal EXIF values written as ``key:JSON`` strings."""
    if ":" not in text:
        return False
    key, value = text.split(":", 1)
    key = key.strip()
    if not key or len(key) > 128:
        return False
    if key.lower() in {"prompt", "workflow"}:
        result[key] = value
        return True
    # Universal's extra_pnginfo values are stored in EXIF tags as key:JSON.
    if value.startswith(("{", "[", '"')):
        result[key] = value
        return True
    if value in {"true", "false", "null"} or re.fullmatch(r"-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?", value):
        try:
            json.loads(value)
            result[key] = value
            return True
        except ValueError:
            pass
    return False


def _read_png(path: Path) -> dict[str, str]:
    result: dict[str, str] = {}
    with path.open("rb") as stream:
        if stream.read(8) != PNG_SIGNATURE:
            return result
        while True:
            header = stream.read(8)
            if len(header) != 8:
                break
            length, kind = struct.unpack(">I4s", header)
            if length > MAX_METADATA_CHUNK:
                break
            payload = stream.read(length)
            crc = stream.read(4)
            if len(payload) != length or len(crc) != 4:
                break
            try:
                if kind == b"tEXt":
                    keyword, _, value = payload.partition(b"\0")
                    if keyword:
                        result[keyword.decode("latin1")] = _decode_text(value)
                elif kind == b"zTXt":
                    keyword, sep, rest = payload.partition(b"\0")
                    if sep and len(rest) >= 2 and rest[0] == 0:
                        value = zlib.decompress(rest[1:])
                        result[keyword.decode("latin1")] = _decode_text(value)
                elif kind == b"iTXt":
                    keyword, sep, rest = payload.partition(b"\0")
                    if sep and len(rest) >= 2:
                        compression_flag, compression_method = rest[0], rest[1]
                        rest = rest[2:]
                        _language, sep1, rest = rest.partition(b"\0")
                        _translated, sep2, value = rest.partition(b"\0")
                        if sep1 and sep2:
                            if compression_flag == 1 and compression_method == 0:
                                value = zlib.decompress(value)
                            result[keyword.decode("latin1")] = _decode_text(value)
            except (ValueError, zlib.error, UnicodeError):
                # A malformed metadata chunk must not prevent the image itself
                # from being archived.
                pass
            if kind == b"IEND":
                break
    return result


def _tiff_value(data: bytes, endian: str, typ: int, count: int, value_or_offset: int) -> bytes:
    sizes = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8}
    unit = sizes.get(typ)
    if unit is None or count < 0 or count > 16_000_000:
        return b""
    size = unit * count
    if size <= 4:
        raw = struct.pack(endian + "I", value_or_offset)[:size]
        return raw
    if value_or_offset < 0 or value_or_offset + size > len(data):
        return b""
    return data[value_or_offset:value_or_offset + size]


def _parse_ifd(data: bytes, endian: str, offset: int) -> tuple[dict[int, tuple[int, int, bytes]], int | None]:
    if offset < 0 or offset + 2 > len(data):
        return {}, None
    count = struct.unpack_from(endian + "H", data, offset)[0]
    if count > 4096 or offset + 2 + count * 12 + 4 > len(data):
        return {}, None
    entries: dict[int, tuple[int, int, bytes]] = {}
    pos = offset + 2
    for _ in range(count):
        tag, typ, item_count, value = struct.unpack_from(endian + "HHII", data, pos)
        entries[tag] = (typ, item_count, _tiff_value(data, endian, typ, item_count, value))
        pos += 12
    next_ifd = struct.unpack_from(endian + "I", data, pos)[0]
    return entries, next_ifd or None


def _decode_tiff_ascii(raw: bytes) -> str:
    return raw.rstrip(b"\0").decode("utf-8", errors="replace")


def _read_tiff_exif(data: bytes) -> dict[str, str]:
    result: dict[str, str] = {}
    # JPEG EXIF starts with Exif\0\0; WebP EXIF chunks may start at TIFF.
    if data.startswith(b"Exif\0\0"):
        data = data[6:]
    if len(data) < 8:
        return result
    if data[:2] == b"II":
        endian = "<"
    elif data[:2] == b"MM":
        endian = ">"
    else:
        return result
    try:
        magic = struct.unpack_from(endian + "H", data, 2)[0]
        if magic != 42:
            return result
        ifd0_offset = struct.unpack_from(endian + "I", data, 4)[0]
        ifd0, _ = _parse_ifd(data, endian, ifd0_offset)
        exif_ifd_offset = None
        for tag, (typ, count, raw) in ifd0.items():
            if tag == 34665 and typ == 4 and len(raw) >= 4:
                exif_ifd_offset = struct.unpack(endian + "I", raw[:4])[0]
                continue
            if typ in (2, 7):
                text = _decode_tiff_ascii(raw)
                if not text:
                    continue
                _add_prefixed_value(result, text)
        if exif_ifd_offset:
            exif_ifd, _ = _parse_ifd(data, endian, exif_ifd_offset)
            user_comment = exif_ifd.get(37510)
            if user_comment:
                _typ, _count, raw = user_comment
                # TIFF UserComment begins with an 8-byte character-set designator.
                if raw.startswith(b"ASCII\0\0\0"):
                    text = raw[8:].decode("ascii", errors="replace").rstrip("\0")
                elif raw.startswith(b"UNICODE\0"):
                    text = raw[8:].decode("utf-16-be", errors="replace").rstrip("\0")
                else:
                    text = raw.decode("utf-8", errors="replace").rstrip("\0")
                if text:
                    result["parameters"] = text
    except (struct.error, ValueError, OverflowError):
        return result
    return result


def _read_jpeg(path: Path) -> dict[str, str]:
    result: dict[str, str] = {}
    with path.open("rb") as stream:
        if stream.read(2) != b"\xff\xd8":
            return result
        while True:
            marker_prefix = stream.read(1)
            if not marker_prefix:
                break
            if marker_prefix != b"\xff":
                # Scan data begins; metadata segments are before SOS.
                continue
            marker_byte = stream.read(1)
            if not marker_byte:
                break
            while marker_byte == b"\xff":
                marker_byte = stream.read(1)
                if not marker_byte:
                    return result
            marker = marker_byte[0]
            if marker in (0xD9, 0xDA):  # EOI / Start of Scan
                break
            if marker in (0x01,) or 0xD0 <= marker <= 0xD7:
                continue
            length_bytes = stream.read(2)
            if len(length_bytes) != 2:
                break
            seg_len = struct.unpack(">H", length_bytes)[0]
            if seg_len < 2:
                break
            payload = stream.read(seg_len - 2)
            if len(payload) != seg_len - 2:
                break
            if marker == 0xE1 and payload.startswith(b"Exif\0\0"):
                result.update(_read_tiff_exif(payload))
            elif marker == 0xFE and payload:
                text = payload.decode("utf-8", errors="replace").rstrip("\0")
                if text:
                    result.setdefault("parameters", text)
    return result


def _read_webp(path: Path) -> dict[str, str]:
    result: dict[str, str] = {}
    with path.open("rb") as stream:
        header = stream.read(12)
        if len(header) != 12 or header[:4] != b"RIFF" or header[8:12] != b"WEBP":
            return result
        remaining = struct.unpack("<I", header[4:8])[0] - 4
        while remaining >= 8:
            chunk_header = stream.read(8)
            if len(chunk_header) != 8:
                break
            kind, size = struct.unpack("<4sI", chunk_header)
            if size > MAX_METADATA_CHUNK or size > remaining - 8:
                break
            payload = stream.read(size)
            if len(payload) != size:
                break
            if size % 2:
                stream.read(1)  # RIFF chunks are word-aligned.
            remaining -= 8 + size + (size % 2)
            if kind == b"EXIF":
                result.update(_read_tiff_exif(payload))
            elif kind == b"XMP ":
                text = payload.decode("utf-8", errors="replace")
                # Preserve XMP verbatim; downstream tooling can parse vendor-specific RDF.
                result["xmp"] = text
    return result


def read_image_metadata(path: Path) -> dict[str, str]:
    """Read Universal metadata from PNG, JPEG, or WebP using bounded stdlib parsers."""
    path = Path(path)
    try:
        with path.open("rb") as stream:
            magic = stream.read(12)
    except OSError:
        return {}
    if magic.startswith(PNG_SIGNATURE):
        return _read_png(path)
    if magic[:2] == b"\xff\xd8":
        return _read_jpeg(path)
    if magic[:4] == b"RIFF" and magic[8:12] == b"WEBP":
        return _read_webp(path)
    return {}


def _json_value(value: str) -> Any:
    try:
        return json.loads(value)
    except (TypeError, ValueError, json.JSONDecodeError):
        return None


def _split_top_level(text: str, sep: str = ",") -> list[str]:
    """Split on `sep` ignoring separators inside {...} / [...] / quotes."""
    out: list[str] = []
    buf: list[str] = []
    depth = 0
    quote = ""
    for ch in text:
        if quote:
            buf.append(ch)
            if ch == quote:
                quote = ""
            continue
        if ch in "\"'":
            quote = ch
            buf.append(ch)
        elif ch in "{[":
            depth += 1
            buf.append(ch)
        elif ch in "}]":
            depth = max(0, depth - 1)
            buf.append(ch)
        elif ch == sep and depth == 0:
            out.append("".join(buf))
            buf = []
        else:
            buf.append(ch)
    out.append("".join(buf))
    return out


def _parameter_fields(parameters: str) -> dict[str, str]:
    """Parse an A1111/Universal parameter string.

    Standard layout is a bare positive prompt first, then
    ``Negative prompt: ...``, then a ``Steps: ...`` metadata line. The legacy
    code only accepted an explicit ``Positive prompt:`` label, so the common
    bare-positive form silently produced an empty positive prompt.
    """
    fields: dict[str, str] = {}
    if not parameters:
        return fields

    lines = parameters.splitlines()
    tail_start = None
    for i, line in enumerate(lines):
        if line.strip().lower().startswith("steps:"):
            tail_start = i  # last occurrence wins
    body = parameters if tail_start is None else "\n".join(lines[:tail_start])

    if tail_start is not None:
        tail = " ".join(lines[tail_start:])
        for part in _split_top_level(tail):
            if ":" not in part:
                continue
            key, value = part.split(":", 1)
            key, value = key.strip(), value.strip()
            if key and key.lower() not in {"positive prompt", "negative prompt"}:
                fields[key] = value

    pieces = re.split(r"(?i)\bnegative prompt\s*:", body, maxsplit=1)
    positive = pieces[0]
    negative = pieces[1] if len(pieces) == 2 else ""
    if positive.strip().lower().startswith("positive prompt:"):
        positive = positive.split(":", 1)[1]
    positive, negative = positive.strip(), negative.strip()
    if positive:
        fields["positive_prompt"] = positive
    if negative:
        fields["negative_prompt"] = negative
    return fields


def _extract_json_after_label(text: str, label: str) -> Any:
    match = re.search(rf"(?i)(?:^|,\s*){re.escape(label)}\s*:\s*", text or "")
    if not match:
        return None
    tail = (text or "")[match.end():].lstrip()
    try:
        value, _end = json.JSONDecoder().raw_decode(tail)
        return value
    except (ValueError, TypeError):
        return None


def _walk_hash_values(node: Any, path: list[str], result: dict[str, str]) -> None:
    if isinstance(node, dict):
        for key, value in node.items():
            _walk_hash_values(value, path + [str(key)], result)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            _walk_hash_values(value, path + [str(index)], result)
    elif isinstance(node, str):
        match = HEX64.search(node)
        if match and path:
            candidates = [part for part in path if part.lower() not in {"sha256", "hash", "full_sha256"} and not part.isdigit()]
            label = candidates[-1] if candidates else path[0]
            result.setdefault(label, match.group(0).lower())


def extract_embedded_hashes(raw: dict[str, str]) -> dict[str, str]:
    """Collect full SHA-256 values from Universal EXIF fields and its parameter string."""
    raw = raw or {}
    result: dict[str, str] = {}

    # PNG metadata can expose custom keys directly; JPEG/WebP usually place
    # the A1111-style model hash fields inside the UserComment parameters text.
    for key, value in raw.items():
        key_lower = str(key).lower()
        if "hash" not in key_lower or key_lower in {"hash detail", "hashes"}:
            continue
        match = HEX64.search(str(value))
        if match:
            normalized = re.sub(r"\s*hash(?:es)?\s*$", "", str(key), flags=re.I).strip() or str(key)
            result[normalized] = match.group(0).lower()

    parameters = raw.get("parameters", "") if isinstance(raw.get("parameters", ""), str) else ""
    for match in re.finditer(
        r"(?i)(Model(?:\s+\d+)?|VAE|Lora_\d+|CLIP(?:_\d+)?|ControlNet(?:_\d+)?)\s+hash\s*:\s*([0-9a-f]{64})",
        parameters,
    ):
        result[match.group(1)] = match.group(2).lower()

    # Universal may also emit an aggregated JSON Hashes/Hash detail field.
    structured = raw.get("Hash detail") or raw.get("Hashes")
    if not structured:
        structured = _extract_json_after_label(parameters, "Hash detail")
    if not structured:
        structured = _extract_json_after_label(parameters, "Hashes")
    detail = _json_value(structured) if isinstance(structured, str) else structured
    if detail is not None:
        _walk_hash_values(detail, [], result)
    return result


def decode_universal_metadata(raw: dict[str, str]) -> dict[str, Any]:
    """Normalize Universal metadata while retaining all original image fields."""
    raw = dict(raw or {})
    parameters = raw.get("parameters", "")
    fields = _parameter_fields(parameters)
    # Some image formats or third-party writers expose fields directly rather
    # than inside the parameters string. Prefer the explicit direct value.
    for key, value in raw.items():
        if key not in {"parameters", "prompt", "workflow", "xmp"}:
            fields.setdefault(str(key), value)

    prompts = {
        "positive": fields.get("Positive prompt", fields.get("positive_prompt", "")),
        "negative": fields.get("Negative prompt", fields.get("negative_prompt", "")),
    }
    models: dict[str, Any] = {}
    if fields.get("Model"):
        models["base_model"] = fields["Model"]
    if fields.get("VAE"):
        models["vae"] = fields["VAE"]
    loras = {k: v for k, v in fields.items() if k.lower().startswith("lora_") and "hash" not in k.lower()}
    if loras:
        models["loras"] = loras
    hashes = extract_embedded_hashes(raw)
    for name in ("Sampler", "Scheduler", "CFG scale", "Steps", "Seed", "Size", "Denoise", "Guidance", "Shift"):
        if name in fields:
            fields.setdefault(name, fields[name])
    return {
        "raw": raw,
        "parameters": parameters,
        "parameter_fields": fields,
        "prompts": prompts,
        "models": models,
        "hashes": hashes,
    }


def read_sha256_sidecar(model_path: Path) -> str | None:
    """Read a Universal-style `<model>.sha256` sidecar, if it contains SHA-256."""
    model_path = Path(model_path)
    candidates = [Path(str(model_path) + ".sha256"), model_path.with_suffix(".sha256")]
    for sidecar in candidates:
        try:
            if not sidecar.is_file() or sidecar.stat().st_size > 4096:
                continue
            content = sidecar.read_text(encoding="utf-8", errors="ignore")
            match = HEX64.search(content)
            if match:
                return match.group(0).lower()
        except OSError:
            continue
    return None


def extract_prompt_record(record: dict) -> tuple[dict, dict, dict, dict | None]:
    """Normalize legacy and current ComfyUI History record shapes."""
    prompt_field = record.get("prompt")
    graph: dict = {}
    extra_data: dict = {}
    outputs = record.get("outputs") if isinstance(record.get("outputs"), dict) else {}

    if isinstance(prompt_field, list):
        # Legacy history tuple: [number, prompt_id, api_prompt, extra_data, outputs_to_execute]
        if len(prompt_field) > 2 and isinstance(prompt_field[2], dict):
            graph = prompt_field[2]
        if len(prompt_field) > 3 and isinstance(prompt_field[3], dict):
            extra_data = prompt_field[3]
    elif isinstance(prompt_field, dict):
        if isinstance(prompt_field.get("prompt"), dict):
            graph = prompt_field["prompt"]
            if isinstance(prompt_field.get("extra_data"), dict):
                extra_data = prompt_field["extra_data"]
        elif prompt_field and all(isinstance(v, dict) and "class_type" in v for v in prompt_field.values()):
            graph = prompt_field

    if not graph and isinstance(record.get("api_prompt"), dict):
        graph = record["api_prompt"]
    if not extra_data and isinstance(record.get("extra_data"), dict):
        extra_data = record["extra_data"]

    workflow = record.get("workflow") if isinstance(record.get("workflow"), dict) else None
    if workflow is None:
        pnginfo = extra_data.get("extra_pnginfo") if isinstance(extra_data, dict) else None
        if isinstance(pnginfo, dict) and isinstance(pnginfo.get("workflow"), dict):
            workflow = pnginfo["workflow"]
    return graph, extra_data, outputs, workflow


def resolve_input_asset(input_root: Path, value: str) -> Path | None:
    """Resolve only files inside ComfyUI/input; reject traversal and external paths."""
    if not isinstance(value, str) or not value.strip():
        return None
    value = re.sub(r"\s+\[(?:input|output|temp)\]$", "", value.strip(), flags=re.I)
    root = Path(input_root).resolve()
    normalized = value.replace("\\", "/")
    candidate_path = Path(normalized)
    candidates = [candidate_path] if candidate_path.is_absolute() else [root / candidate_path]
    for candidate in candidates:
        try:
            resolved = candidate.resolve(strict=True)
            if resolved.is_file() and resolved.is_relative_to(root):
                return resolved
        except (OSError, RuntimeError, ValueError):
            continue
    return None
