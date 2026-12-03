"""Prompt-graph parser: extract sampling parameters from a ComfyUI API graph.

Thin wrapper over ``archive_engine.sampling.from_graph`` so the registry can
dispatch it as a first-class parser. The underlying function is unchanged.
"""
from __future__ import annotations

from typing import Any

from .. import sampling
from .normalized import NormalizedMetadata


def parse(**kwargs: Any) -> NormalizedMetadata | None:
    graph = kwargs.get("graph")
    if not isinstance(graph, dict) or not graph:
        return None
    output_node_id = kwargs.get("output_node_id")
    source = kwargs.get("source") or sampling.SOURCE_IMAGE_GRAPH
    record = sampling.from_graph(graph, output_node_id=output_node_id, source=source)
    return NormalizedMetadata(
        source=record.get("source") or source,
        values={field: record.get(field) for field in sampling.SAMPLING_FIELDS if record.get(field) is not None},
        status=record.get("status") or sampling.STATUS_UNAVAILABLE,
        diagnostics={
            "node_ids": record.get("node_ids") or [],
            "stages": record.get("stages") or [],
            "candidates": record.get("candidates") or [],
            "sampler_node_id": record.get("sampler_node_id"),
            "sampler_node_type": record.get("sampler_node_type"),
            "node_inputs": record.get("node_inputs"),
        },
    )
