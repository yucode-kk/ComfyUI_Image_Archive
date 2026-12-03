"""Parsers package: modular sampling-parameter extraction.

``registry`` orders parsers by priority, ``normalized`` defines the unified
result shape, ``adapter`` holds exact-match third-party node extractors. The
``default_sampling_registry`` wires the native parsers on top of the existing
``archive_engine.sampling`` functions, which remain the compatibility entry.
"""
from __future__ import annotations

from . import image_meta, prompt_graph
from .registry import ParserRegistry


def default_sampling_registry() -> ParserRegistry:
    """Registry with the native parsers registered in priority order."""
    registry = ParserRegistry()
    # Graph parsers run before the text parser: a prompt graph carries precise
    # per-node parameters, while Universal ``parameters`` text is a coarse fallback.
    registry.register("prompt_graph", priority=10, parse=prompt_graph.parse)
    registry.register("image_meta", priority=20, parse=image_meta.parse)
    return registry


__all__ = ["ParserRegistry", "AdapterRegistry", "NormalizedMetadata", "default_sampling_registry"]
