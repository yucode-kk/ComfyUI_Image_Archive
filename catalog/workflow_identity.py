"""Workflow identity: turn a UI workflow body into a normalized identity key.

The identity key decides whether two workflow bodies are the same *logical*
workflow. It deliberately drops pure-UI state (node positions, canvas zoom,
selection) and per-run sampling parameters (seed/steps/cfg/sampler/scheduler/
denoise), while keeping the graph structure, node types, connections and model
references — so moving a node or re-rolling a seed does not fork a new version,
but swapping a checkpoint or rewiring a link does.
"""
from __future__ import annotations

import copy
import hashlib
import json
from typing import Any

# Top-level keys ComfyUI writes that are editor/display state, not workflow identity.
# ``name`` is excluded so two structurally-identical workflows with different
# display names still share one logical workflow (design §4.1).
_UI_TOP_KEYS = {
    "last_node_id", "last_link_id", "state", "version", "name",
    "revision", "groups", "config", "extra", "seed_widgets",
}

# Per-node keys that are canvas/editor state.
_UI_NODE_KEYS = {"pos", "size", "flags", "order", "mode", "properties"}

# Sampling node types whose widget values are per-run parameters, not identity.
# For these, the whole ``widgets_values`` list is dropped; for unknown nodes we
# keep every input conservatively (design §6.5), so a new node type can never be
# merged into another by accident.
_SAMPLING_NODE_TYPES = {
    "KSampler", "KSamplerAdvanced", "RandomNoise", "Seed (rgthree)",
    "KSamplerSelect", "BasicScheduler", "CFGGuider",
}

# API-graph sampling keys dropped from API workflow bodies (workflow_api.json).
_SAMPLING_INPUT_KEYS = {
    "seed", "noise_seed", "steps", "cfg", "sampler_name", "sampler", "scheduler",
    "denoise", "start_at_step", "end_at_step", "add_noise", "return_with_leftover_noise",
}


def normalize_workflow(data: Any) -> dict:
    """Return a deep copy of ``data`` with editor state and run parameters removed.

    Accepts a UI workflow body (``nodes``/``links``) or an API prompt graph
    (``class_type``-keyed dict); an unparseable input is returned as-is so the
    caller can hash it verbatim rather than silently merge garbage.
    """
    if not isinstance(data, dict):
        return {} if data is None else {"_value": data}

    if "nodes" in data and isinstance(data["nodes"], list):
        return _normalize_ui_workflow(data)

    # API prompt graph: a flat dict of node_id -> {"class_type", "inputs"}.
    return _normalize_api_graph(data)


def _normalize_ui_workflow(data: dict) -> dict:
    out: dict[str, Any] = {}
    for key, value in data.items():
        if key in _UI_TOP_KEYS:
            continue
        if key == "nodes":
            out["nodes"] = [_normalize_ui_node(node) for node in value if isinstance(node, dict)]
        else:
            out[key] = copy.deepcopy(value)
    return out


def _normalize_ui_node(node: dict) -> dict:
    out: dict[str, Any] = {}
    node_type = str(node.get("type") or "")
    for key, value in node.items():
        if key in _UI_NODE_KEYS:
            continue
        if key in {"widgets_values", "widgets_values_named"} and node_type in _SAMPLING_NODE_TYPES:
            continue
        out[key] = copy.deepcopy(value)
    return out


def _normalize_api_graph(data: dict) -> dict:
    out: dict[str, Any] = {}
    for node_id, node in data.items():
        if not isinstance(node, dict):
            out[node_id] = copy.deepcopy(node)
            continue
        node_type = str(node.get("class_type") or "")
        cleaned = dict(node)
        if node_type in _SAMPLING_NODE_TYPES and isinstance(node.get("inputs"), dict):
            inputs = {k: v for k, v in node["inputs"].items() if k not in _SAMPLING_INPUT_KEYS}
            cleaned["inputs"] = inputs
        out[node_id] = cleaned
    return out


def version_key(data: Any) -> str:
    """SHA-256 of meaningful content, excluding editor state and run parameters."""
    normalized = normalize_workflow(data)
    payload = json.dumps(normalized, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def identity_key(data: Any) -> str:
    """Return the stable logical-workflow identity, not a content version.

    Current ComfyUI workflow JSON carries an ``id`` that survives edits. Older
    archives without it fall back to the node id/type skeleton, so titles,
    model choices, sampling values and rewiring stay versions of one main item.
    Invalid or non-UI data keeps the conservative full normalization hash.
    """
    if isinstance(data, dict) and isinstance(data.get("nodes"), list):
        stable_id = data.get("id")
        if isinstance(stable_id, str) and stable_id.strip():
            logical = {"format": "comfyui-ui", "id": stable_id.strip()}
        elif data["nodes"]:
            skeleton = [
                {"id": node.get("id"), "type": node.get("type")}
                if isinstance(node, dict) else {"raw": node}
                for node in data["nodes"]
            ]
            skeleton.sort(key=lambda node: json.dumps(node, sort_keys=True, ensure_ascii=False))
            logical = {"format": "comfyui-ui-legacy", "nodes": skeleton}
        else:
            logical = normalize_workflow(data)
    else:
        logical = normalize_workflow(data)
    payload = json.dumps(logical, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()
