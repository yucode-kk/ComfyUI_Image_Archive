"""Parser registry and adapter tests.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.archive_engine.parsers.adapter import AdapterRegistry  # noqa: E402
from ComfyUI_Image_Archive.archive_engine.parsers.normalized import NormalizedMetadata  # noqa: E402
from ComfyUI_Image_Archive.archive_engine.parsers.registry import ParserRegistry  # noqa: E402


class TestParserRegistry(unittest.TestCase):
    def setUp(self) -> None:
        self.registry = ParserRegistry()

    def test_higher_priority_parser_wins(self) -> None:
        calls: list[str] = []
        self.registry.register("low", priority=10, parse=lambda *a, **k: calls.append("low") or NormalizedMetadata(source="low", values={"seed": 1}))
        self.registry.register("high", priority=1, parse=lambda *a, **k: calls.append("high") or NormalizedMetadata(source="high", values={"seed": 2}))

        result = self.registry.parse({}, None)

        self.assertEqual(result.source, "high")
        self.assertEqual(result.values["seed"], 2)
        # 命中即停，低优先级不再调用
        self.assertEqual(calls, ["high"])

    def test_fallback_to_next_parser_when_higher_returns_none(self) -> None:
        self.registry.register("none", priority=1, parse=lambda *a, **k: None)
        self.registry.register("fallback", priority=10, parse=lambda *a, **k: NormalizedMetadata(source="fallback"))

        result = self.registry.parse({}, None)

        self.assertEqual(result.source, "fallback")

    def test_no_parser_matches_returns_none(self) -> None:
        result = self.registry.parse({}, None)
        self.assertIsNone(result)


class TestAdapterRegistry(unittest.TestCase):
    def test_exact_class_type_match(self) -> None:
        adapters = AdapterRegistry()
        adapters.register("KSampler (Efficient)", lambda node: {"steps": node["inputs"].get("steps")})

        node = {"class_type": "KSampler (Efficient)", "inputs": {"steps": 30}}
        result = adapters.get("KSampler (Efficient)")

        self.assertIsNotNone(result)
        self.assertEqual(result(node)["steps"], 30)

    def test_unknown_type_returns_none(self) -> None:
        adapters = AdapterRegistry()
        self.assertIsNone(adapters.get("SomeUnknownThirdPartyNode"))


if __name__ == "__main__":
    unittest.main()
