"""NormalizedMetadata: the unified parsed-parameter structure.

Mirrors the sampling record shape produced by ``archive_engine.sampling`` so
parser outputs can flow through the existing merge pipeline unchanged.
"""
from __future__ import annotations

from typing import Any


class NormalizedMetadata:
    """A single parser's normalized result.

    ``values`` carries the standard sampling fields (seed/steps/cfg/sampler/
    scheduler/denoise); ``source`` and ``status`` are the same vocabulary as
    ``sampling.SOURCE_*`` / ``sampling.STATUS_*``; ``diagnostics`` is a
    free-form dict for evidence, candidates and unparsed node input.
    """

    def __init__(self, source: str, values: dict[str, Any] | None = None,
                 status: str = "unavailable", diagnostics: dict[str, Any] | None = None):
        self.source = source
        self.values = dict(values or {})
        self.status = status
        self.diagnostics = dict(diagnostics or {})

    def to_record(self) -> dict:
        """Convert to the sampling record dict shape for downstream merge."""
        record: dict[str, Any] = {
            "source": self.source,
            "status": self.status,
            "fields": {field: self.source for field in self.values},
            "missing_fields": [],
            "stages": [],
            "node_ids": [],
        }
        record.update(self.values)
        record.update({k: v for k, v in self.diagnostics.items() if k not in record})
        return record

    def __repr__(self) -> str:  # pragma: no cover - debugging aid
        return f"NormalizedMetadata(source={self.source!r}, status={self.status!r}, values={self.values!r})"
