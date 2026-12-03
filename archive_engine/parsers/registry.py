"""ParserRegistry: ordered parser dispatch.

Parsers register with a numeric priority; lower numbers run first. The first
parser that returns a non-None ``NormalizedMetadata`` wins, so a native parser
can outrank an adapter and an adapter can outrank a generic fallback.
"""
from __future__ import annotations

from typing import Any, Callable

from .normalized import NormalizedMetadata

ParseFn = Callable[..., NormalizedMetadata | None]


class ParserRegistry:
    def __init__(self) -> None:
        self._parsers: list[tuple[str, int, ParseFn]] = []

    def register(self, name: str, priority: int, parse: ParseFn) -> None:
        """Register a parser. Lower ``priority`` runs earlier."""
        self._parsers.append((name, int(priority), parse))
        self._parsers.sort(key=lambda item: item[1])

    def parse(self, *args: Any, **kwargs: Any) -> NormalizedMetadata | None:
        """Run parsers in priority order; return the first non-None result."""
        for _name, _priority, parse in self._parsers:
            result = parse(*args, **kwargs)
            if result is not None:
                return result
        return None

    def __len__(self) -> int:
        return len(self._parsers)
