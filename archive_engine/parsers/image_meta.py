"""Image-metadata parser: extract sampling parameters from Universal/A1111 text.

Thin wrapper over ``archive_engine.sampling.from_parameter_fields``. This is the
coarse fallback that runs after the prompt-graph parser.
"""
from __future__ import annotations

from typing import Any

from .. import sampling
from .normalized import NormalizedMetadata


def parse(**kwargs: Any) -> NormalizedMetadata | None:
    fields = kwargs.get("fields")
    if not isinstance(fields, dict) or not fields:
        return None
    source = kwargs.get("source") or sampling.SOURCE_UNIVERSAL
    record = sampling.from_parameter_fields(fields, source=source)
    return NormalizedMetadata(
        source=record.get("source") or source,
        values={field: record.get(field) for field in sampling.SAMPLING_FIELDS if record.get(field) is not None},
        status=record.get("status") or sampling.STATUS_UNAVAILABLE,
        diagnostics={"missing_fields": record.get("missing_fields") or []},
    )
