# -*- coding: utf-8 -*-
"""Sampling-parameter extraction shared by the archive engine and the catalog.

One record shape travels from the archiver into ``metadata.json``, into the
catalog and out of the API, so all sides must agree on it:

    {seed, steps, cfg, sampler, scheduler, denoise,
     source, status, node_ids, missing_fields, stages, fields,
     noise_seed, start_at_step, end_at_step, add_noise,
     return_with_leftover_noise, sampler_node_id, sampler_node_type,
     node_inputs, candidates, stage_count, sampling_stages}

``source`` is the highest-priority origin that produced any value, ``fields``
records the origin per standard field, and ``status`` is one of ``complete``,
``partial``, ``ambiguous`` or ``unavailable``. Missing values stay ``None``;
nothing here guesses a value the workflow did not contain.
"""
from __future__ import annotations

import json
from typing import Any

SAMPLING_FIELDS = ("seed", "steps", "cfg", "sampler", "scheduler", "denoise")

SOURCE_UNIVERSAL = "image_universal_metadata"
SOURCE_IMAGE_GRAPH = "image_prompt_graph"
SOURCE_HISTORY_GRAPH = "history_api_graph"
SOURCE_TASK_FALLBACK = "task_universal_fallback"
SOURCE_UNKNOWN = "unknown"

STATUS_COMPLETE = "complete"
STATUS_PARTIAL = "partial"
STATUS_AMBIGUOUS = "ambiguous"
STATUS_UNAVAILABLE = "unavailable"

# Standard sampler nodes plus the split-sampling executor nodes. The prefix
# check also covers third-party variants such as ``KSampler (Efficient)``;
# value-provider nodes like ``KSamplerSelect`` must not be mistaken for one.
_KNOWN_SAMPLERS = {"KSampler", "KSamplerAdvanced", "SamplerCustom", "SamplerCustomAdvanced"}
_SAMPLER_PREFIXES = ("KSampler", "SamplerCustom")
_NON_SAMPLER_TYPES = {"KSamplerSelect"}
_SAMPLER_MARKERS = ("seed", "noise_seed", "steps", "sampler_name", "cfg")

# Input names on the sampler node that carry a field, either directly or as a
# link to the node that owns the value (RandomNoise, BasicScheduler, ...).
_SAMPLER_INPUT_KEYS = {
    "seed": ("seed", "noise_seed", "noise"),
    "steps": ("steps", "sigmas"),
    "cfg": ("cfg", "guider"),
    "sampler": ("sampler_name", "sampler"),
    "scheduler": ("scheduler", "sigmas"),
    "denoise": ("denoise", "sigmas"),
}

# Input names on the upstream node that own the value.
_UPSTREAM_ALIASES = {
    "seed": ("noise_seed", "seed"),
    "steps": ("steps",),
    "cfg": ("cfg",),
    "sampler": ("sampler_name", "sampler"),
    "scheduler": ("scheduler",),
    "denoise": ("denoise",),
}

# Universal / A1111 parameter-text field names.
_PARAMETER_FIELD_NAMES = {
    "seed": ("Seed", "seed"),
    "steps": ("Steps", "steps"),
    "cfg": ("CFG scale", "cfg", "cfg_scale"),
    "sampler": ("Sampler", "sampler", "sampler_name"),
    "scheduler": ("Scheduler", "scheduler"),
    "denoise": ("Denoise", "denoise"),
}

_INTEGER_FIELDS = {"seed", "steps"}
_FLOAT_FIELDS = {"cfg", "denoise"}

EXTENDED_FIELDS = (
    "noise_seed", "start_at_step", "end_at_step", "add_noise",
    "return_with_leftover_noise", "sampler_node_id", "sampler_node_type", "node_inputs",
)

_MAX_LINK_DEPTH = 5


def empty_record(source: str = SOURCE_UNKNOWN) -> dict:
    return {
        "seed": None, "steps": None, "cfg": None, "sampler": None,
        "scheduler": None, "denoise": None,
        "source": source,
        "status": STATUS_UNAVAILABLE,
        "node_ids": [],
        "missing_fields": list(SAMPLING_FIELDS),
        "stages": [],
        "sampling_stages": [],
        "stage_count": 0,
        "fields": {},
    }


def _present(value: Any) -> bool:
    return value is not None and value != ""


def _coerce(field: str, value: Any) -> Any:
    if value is None or isinstance(value, bool):
        return value
    if field in _INTEGER_FIELDS:
        if isinstance(value, int):
            return value
        if isinstance(value, float):
            return int(value) if value.is_integer() else value
        text = str(value).strip()
        if not text:
            return None
        try:
            number = float(text)
        except ValueError:
            return text
        return int(number) if number.is_integer() else text
    if field in _FLOAT_FIELDS:
        if isinstance(value, (int, float)):
            return float(value)
        text = str(value).strip()
        if not text:
            return None
        try:
            return float(text)
        except ValueError:
            return text
    if isinstance(value, (dict, list)):
        return None
    text = str(value).strip()
    return text or None


def _is_link(value: Any) -> bool:
    return (
        isinstance(value, (list, tuple))
        and len(value) == 2
        and isinstance(value[0], (str, int))
        and not isinstance(value[0], bool)
    )


def _node(graph: dict, node_id: Any) -> dict:
    node = graph.get(str(node_id))
    return node if isinstance(node, dict) else {}


def _inputs(node: dict) -> dict:
    inputs = node.get("inputs")
    return inputs if isinstance(inputs, dict) else {}


def _resolve(graph: dict, value: Any, field: str, depth: int = 0) -> tuple[Any, str | None, str | None]:
    """Resolve a sampler input to (value, node_id, input_name).

    Values come from the sampler node itself or, when the input is a link, from
    the upstream node that owns the field (RandomNoise, CFGGuider,
    KSamplerSelect, BasicScheduler). Unrecognised link targets resolve to
    ``None`` instead of borrowing an unrelated node's parameters.
    """
    if _is_link(value):
        if depth >= _MAX_LINK_DEPTH:
            return None, None, None
        target_id = str(value[0])
        target = _node(graph, target_id)
        if not target:
            return None, None, None
        target_inputs = _inputs(target)
        for alias in _UPSTREAM_ALIASES[field]:
            if alias in target_inputs:
                resolved, node_id, name = _resolve(graph, target_inputs[alias], field, depth + 1)
                if resolved is not None:
                    return resolved, node_id or target_id, name or alias
        # Core Primitive* nodes (and their clones) only carry the literal in
        # ``value``; they are the standard way a widget is promoted to a link.
        if str(target.get("class_type") or "").startswith("Primitive"):
            for alias in ("value", "int", "float", "number", "string"):
                if alias in target_inputs:
                    resolved, node_id, name = _resolve(graph, target_inputs[alias], field, depth + 1)
                    if resolved is not None:
                        return resolved, node_id or target_id, name or alias
        return None, None, None
    coerced = _coerce(field, value)
    return coerced, None, None


def _sampler_class(class_type: str) -> bool:
    if class_type in _NON_SAMPLER_TYPES:
        return False
    return class_type in _KNOWN_SAMPLERS or class_type.startswith(_SAMPLER_PREFIXES)


def _ancestors(graph: dict, start_id: str) -> dict[str, int]:
    """Map every upstream node id (start included) to its distance from start."""
    distances: dict[str, int] = {}
    queue = [(str(start_id), 0)]
    while queue:
        node_id, distance = queue.pop(0)
        if node_id in distances or node_id not in graph:
            continue
        distances[node_id] = distance
        for value in _inputs(_node(graph, node_id)).values():
            if _is_link(value):
                queue.append((str(value[0]), distance + 1))
    return distances


def _find_candidates(graph: dict, output_node_id: str | None) -> tuple[list[str], dict[str, int]]:
    distances: dict[str, int] = {}
    scope: list[str]
    if output_node_id and str(output_node_id) in graph:
        distances = _ancestors(graph, str(output_node_id))
        scope = list(distances)
    else:
        scope = [str(node_id) for node_id in graph]
    known = [node_id for node_id in scope
             if _sampler_class(str(_node(graph, node_id).get("class_type") or ""))]
    if known:
        return known, distances
    # Only fall back to the shape heuristic when no recognised sampler exists:
    # a node exposing most of the sampling inputs is still better than nothing,
    # but it must never outrank a real KSampler elsewhere in the graph.
    fallback = []
    for node_id in scope:
        inputs = _inputs(_node(graph, node_id))
        if sum(1 for marker in _SAMPLER_MARKERS if marker in inputs) >= 2:
            fallback.append(node_id)
    return fallback, distances


def _order_candidates(candidates: list[str], distances: dict[str, int]) -> list[str]:
    return sorted(candidates, key=lambda node_id: (-distances.get(node_id, 0), _sort_key(node_id)))


def _sort_key(node_id: str) -> tuple[int, str]:
    try:
        return (0, f"{int(node_id):012d}")
    except (TypeError, ValueError):
        return (1, str(node_id))


def _stage_record(graph: dict, node_id: str) -> dict:
    node = _node(graph, node_id)
    inputs = _inputs(node)
    values: dict[str, Any] = {}
    contributors: list[str] = [node_id]
    fields: dict[str, str] = {}
    for field in SAMPLING_FIELDS:
        for key in _SAMPLER_INPUT_KEYS[field]:
            if key not in inputs:
                continue
            value, source_node, _name = _resolve(graph, inputs[key], field)
            if value is None:
                continue
            values[field] = value
            fields[field] = node_id
            if source_node and source_node not in contributors:
                contributors.append(source_node)
            break

    extended: dict[str, Any] = {}
    for key in ("noise_seed", "start_at_step", "end_at_step", "add_noise", "return_with_leftover_noise"):
        if key in inputs and not _is_link(inputs[key]):
            extended[key] = inputs[key]
    if "noise_seed" not in extended and "seed" in values and "seed" not in inputs:
        # The seed lives in a RandomNoise node reached through a link.
        extended["noise_seed"] = values["seed"]

    return {
        "node_id": node_id,
        "node_type": str(node.get("class_type") or ""),
        "values": values,
        "extended": extended,
        "node_inputs": _json_safe(inputs),
        "contributors": contributors,
        "fields": fields,
    }


def _json_safe(value: Any) -> Any:
    try:
        json.dumps(value)
    except (TypeError, ValueError):
        return json.loads(json.dumps(value, default=str))
    return value


def embedded_prompt_graph(raw: dict) -> dict | None:
    """Return the ComfyUI API prompt graph stored inside an image's metadata."""
    if not isinstance(raw, dict):
        return None
    value = raw.get("prompt")
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        graph = json.loads(value)
    except ValueError:
        return None
    if not isinstance(graph, dict) or not graph:
        return None
    if not any(isinstance(node, dict) and node.get("class_type") for node in graph.values()):
        return None
    return graph


def _finalize(record: dict) -> dict:
    missing = [field for field in SAMPLING_FIELDS if not _present(record.get(field))]
    present = len(SAMPLING_FIELDS) - len(missing)
    if present == len(SAMPLING_FIELDS):
        status = STATUS_COMPLETE
    elif present:
        status = STATUS_PARTIAL
    elif record.get("status") == STATUS_AMBIGUOUS or record.get("candidates"):
        status = STATUS_AMBIGUOUS
    else:
        status = STATUS_UNAVAILABLE
    record["status"] = status
    record["missing_fields"] = missing
    record["stages"] = record.get("stages") or []
    record["sampling_stages"] = record["stages"]
    record["stage_count"] = len(record["stages"])
    record["node_ids"] = record.get("node_ids") or []
    record["fields"] = record.get("fields") or {}
    return record


def from_parameter_fields(fields: dict, source: str = SOURCE_UNIVERSAL) -> dict:
    """Build a record from Universal / A1111 ``parameters`` fields."""
    record = empty_record(source)
    if not isinstance(fields, dict):
        return _finalize(record)
    for field, names in _PARAMETER_FIELD_NAMES.items():
        for name in names:
            if name not in fields:
                continue
            value = _coerce(field, fields.get(name))
            if _present(value):
                record[field] = value
                record["fields"][field] = source
                break
    return _finalize(record)


def from_graph(graph: Any, output_node_id: Any = None, source: str = SOURCE_IMAGE_GRAPH) -> dict:
    """Extract sampling parameters from one ComfyUI API prompt graph.

    With ``output_node_id`` the graph is restricted to that output's upstream
    nodes; without it a graph containing several samplers is reported as
    ``ambiguous`` rather than silently picking the first one.
    """
    record = empty_record(source)
    if not isinstance(graph, dict) or not graph:
        return _finalize(record)
    output_id = str(output_node_id) if output_node_id not in (None, "") else None
    candidates, distances = _find_candidates(graph, output_id)
    if not candidates:
        return _finalize(record)

    ordered = _order_candidates(candidates, distances)
    if output_id and len(ordered) > 1:
        # Several samplers upstream of one output only make sense as a chain;
        # parallel branches are an ambiguity, not a single recorded chain.
        for earlier, later in zip(ordered, ordered[1:]):
            if earlier not in _ancestors(graph, later):
                record["status"] = STATUS_AMBIGUOUS
                record["candidates"] = ordered
                record["node_ids"] = ordered
                return _finalize(record)
    elif not output_id and len(ordered) > 1:
        record["status"] = STATUS_AMBIGUOUS
        record["candidates"] = ordered
        record["node_ids"] = ordered
        return _finalize(record)

    stages = [_stage_record(graph, node_id) for node_id in ordered]
    primary = stages[0]
    node_ids: list[str] = []
    for stage in stages:
        for node_id in stage["contributors"]:
            if node_id not in node_ids:
                node_ids.append(node_id)
    record.update(primary["values"])
    record["fields"] = {
        field: source for field in primary["values"]
    }
    record.update(primary["extended"])
    record["sampler_node_id"] = primary["node_id"]
    record["sampler_node_type"] = primary["node_type"]
    record["node_inputs"] = primary["node_inputs"]
    record["node_ids"] = node_ids
    record["stages"] = [
        {
            "index": index,
            "node_id": stage["node_id"],
            "node_type": stage["node_type"],
            "values": stage["values"],
            "extended": stage["extended"],
        }
        for index, stage in enumerate(stages)
    ]
    return _finalize(record)


def from_record(stored: Any, source: str | None = None) -> dict:
    """Normalize a previously persisted ``sampling_parameters`` object."""
    if not isinstance(stored, dict):
        return _finalize(empty_record(source or SOURCE_UNKNOWN))
    raw_source = source or str(stored.get("source") or SOURCE_UNKNOWN)
    record = empty_record(raw_source)
    for field in SAMPLING_FIELDS:
        value = _coerce(field, stored.get(field))
        if _present(value):
            record[field] = value
    fields = stored.get("fields")
    if isinstance(fields, dict):
        record["fields"] = {str(key): str(value) for key, value in fields.items() if key in SAMPLING_FIELDS}
    else:
        record["fields"] = {field: raw_source for field in SAMPLING_FIELDS if _present(record.get(field))}
    for key in ("noise_seed", "start_at_step", "end_at_step", "add_noise",
                "return_with_leftover_noise", "sampler_node_id", "sampler_node_type",
                "node_id_source"):
        if stored.get(key) is not None:
            record[key] = stored[key]
    if isinstance(stored.get("node_inputs"), dict):
        record["node_inputs"] = stored["node_inputs"]
    if isinstance(stored.get("node_ids"), list):
        record["node_ids"] = [str(node_id) for node_id in stored["node_ids"]]
    stages = stored.get("stages") or stored.get("sampling_stages")
    if isinstance(stages, list):
        record["stages"] = [stage for stage in stages if isinstance(stage, dict)]
    candidates = stored.get("candidates")
    if isinstance(candidates, list) and candidates:
        record["candidates"] = [str(node_id) for node_id in candidates]
    return _finalize(record)


def merge(*records: dict) -> dict:
    """Merge records in priority order: earlier records win per field."""
    merged = empty_record()
    field_sources: dict[str, str] = {}
    node_ids: list[str] = []
    candidates: list[str] = []
    stages: list[dict] = []
    stage_keys: set[tuple[str, str]] = set()
    contributors: list[dict] = []

    for record in records:
        if not isinstance(record, dict):
            continue
        contributed = False
        for field in SAMPLING_FIELDS:
            value = record.get(field)
            if not _present(merged.get(field)) and _present(value):
                merged[field] = value
                field_sources[field] = str((record.get("fields") or {}).get(field) or record.get("source") or SOURCE_UNKNOWN)
                contributed = True
        for key in ("noise_seed", "start_at_step", "end_at_step", "add_noise",
                    "return_with_leftover_noise", "sampler_node_id", "sampler_node_type",
                    "node_id_source"):
            if merged.get(key) is None and record.get(key) is not None:
                merged[key] = record[key]
        if merged.get("node_inputs") is None and isinstance(record.get("node_inputs"), dict):
            merged["node_inputs"] = record["node_inputs"]
        for node_id in record.get("node_ids") or []:
            if node_id not in node_ids:
                node_ids.append(str(node_id))
        for node_id in record.get("candidates") or []:
            if node_id not in candidates:
                candidates.append(str(node_id))
        for stage in record.get("stages") or []:
            key = (str(stage.get("node_id")), str(stage.get("node_type")))
            if key in stage_keys:
                continue
            stage_keys.add(key)
            stages.append(stage)
        if contributed:
            contributors.append(record)

    merged["fields"] = field_sources
    merged["node_ids"] = node_ids
    merged["stages"] = stages
    if candidates:
        merged["candidates"] = candidates
    if contributors:
        merged["source"] = str(contributors[0].get("source") or SOURCE_UNKNOWN)
    if not any(_present(merged.get(field)) for field in SAMPLING_FIELDS) and candidates:
        merged["status"] = STATUS_AMBIGUOUS
    return _finalize(merged)
