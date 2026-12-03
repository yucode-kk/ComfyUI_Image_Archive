"""AdapterRegistry: exact-match third-party node extractors.

A third-party node registers a per-``class_type`` extractor. Matching is exact
on the ``class_type`` string so a near-miss name (e.g. a value-provider node)
can never borrow another node's adapter. Unknown types resolve to ``None`` and
the generic parser marks them ``unparsed`` without executing any node code.
"""
from __future__ import annotations

from typing import Callable

Extractor = Callable[[dict], dict]


class AdapterRegistry:
    def __init__(self) -> None:
        self._adapters: dict[str, Extractor] = {}

    def register(self, class_type: str, extractor: Extractor) -> None:
        self._adapters[str(class_type)] = extractor

    def get(self, class_type: str) -> Extractor | None:
        return self._adapters.get(str(class_type))

    def __contains__(self, class_type: str) -> bool:
        return str(class_type) in self._adapters
