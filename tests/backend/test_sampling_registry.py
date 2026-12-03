"""Registry-driven sampling integration tests.

The parsers package must drive ``sampling`` through a registry without changing
its per-image results: a registry-dispatched parse has to equal a direct
``sampling.from_graph`` / ``from_parameter_fields`` call.
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.archive_engine import sampling  # noqa: E402
from ComfyUI_Image_Archive.archive_engine.parsers import default_sampling_registry  # noqa: E402


class TestSamplingRegistry(unittest.TestCase):
    def _graph(self) -> dict:
        return {
            "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "wai.safetensors"}},
            "3": {
                "class_type": "KSampler",
                "inputs": {"seed": 123, "steps": 30, "cfg": 7.0, "sampler_name": "euler",
                           "scheduler": "normal", "denoise": 1.0, "model": ["4", 0]},
            },
            "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}},
        }

    def test_registry_graph_parse_matches_direct_call(self) -> None:
        registry = default_sampling_registry()
        direct = sampling.from_graph(self._graph(), output_node_id="9")
        via_registry = registry.parse(graph=self._graph(), output_node_id="9")

        self.assertIsNotNone(via_registry)
        record = via_registry.to_record()
        for field in sampling.SAMPLING_FIELDS:
            self.assertEqual(record.get(field), direct.get(field), field)
        self.assertEqual(record["status"], direct["status"])
        self.assertEqual(record["source"], direct["source"])
        self.assertEqual(record["sampler_node_id"], direct["sampler_node_id"])

    def test_registry_text_parse_matches_direct_call(self) -> None:
        registry = default_sampling_registry()
        fields = {"Seed": "42", "Steps": "20", "Sampler": "euler"}
        direct = sampling.from_parameter_fields(fields)
        via_registry = registry.parse(fields=fields, source="image_universal_metadata")

        self.assertIsNotNone(via_registry)
        record = via_registry.to_record()
        self.assertEqual(record["seed"], direct["seed"])
        self.assertEqual(record["steps"], direct["steps"])
        self.assertEqual(record["sampler"], direct["sampler"])

    def test_registry_has_graph_parser_registered(self) -> None:
        registry = default_sampling_registry()
        self.assertGreater(len(registry), 0)


if __name__ == "__main__":
    unittest.main()
