"""Archive-engine tests: per-image sampling parameters in metadata.json.

``archive_job`` is exercised with a stub ComfyUI client, so the download, the
per-image extraction and the atomic metadata write all run for real without a
ComfyUI process.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import hashlib
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.archive_engine.archiver import ArchiveDB, archive_job  # noqa: E402
from tests.fixtures.archive_fixture import (  # noqa: E402
    write_png,
    write_png_with_graph,
    write_png_text_chunk,
)

PROMPT_ID = "aaaa1111-1111-4111-8111-111111111111"


def ksampler(seed: int, steps: int = 20, cfg: float = 4.5, sampler: str = "euler") -> dict:
    return {
        "class_type": "KSampler",
        "inputs": {
            "seed": seed, "steps": steps, "cfg": cfg, "sampler_name": sampler,
            "scheduler": "normal", "denoise": 1.0,
        },
    }


class StubClient:
    """Serves pre-built PNG bytes instead of ComfyUI's /view endpoint."""

    def __init__(self, files: dict[str, bytes]):
        self.files = files

    def download_to_path(self, output: dict, target: Path, calculate_hash: bool = True) -> dict:
        data = self.files[output["filename"]]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return {
            "size_bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest() if calculate_hash else None,
        }


def history_record(graph: dict, outputs: dict) -> dict:
    return {
        "prompt": [0, PROMPT_ID, graph, {}, []],
        "outputs": outputs,
        "status": {"status_str": "success", "completed": True},
        "create_time": 1_800_000_000_000,
    }


def output_node(node_id: str, filename: str) -> dict:
    return {node_id: {"images": [{"filename": filename, "subfolder": "", "type": "output"}]}}


class ArchiveJobTest(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-archiver-"))
        self.archive_root = self.root / "archive"
        self.sources = self.root / "sources"
        self.sources.mkdir(parents=True)
        self.db = ArchiveDB(self.root / "state.sqlite3")
        self.cfg = {
            "archive_root": self.archive_root,
            "input_root": self.root / "input",
            "models_root": self.root / "models",
            "additional_model_roots": [],
            "hash_outputs": True,
            "hash_assets": True,
            "hash_missing_models_when_idle": False,
            "reuse_universal_sidecars": True,
            "copy_input_assets": True,
            "max_asset_copy_mb": 8,
        }

    def tearDown(self) -> None:
        self.db.close()
        shutil.rmtree(self.root, ignore_errors=True)

    # ------------------------------------------------------------------ helpers

    def build_png(self, name: str, graph: dict | None = None) -> bytes:
        path = self.sources / name
        if graph is None:
            write_png(path)
        else:
            write_png_with_graph(path, graph)
        return path.read_bytes()

    def archive(self, record: dict, files: dict[str, bytes]) -> dict:
        final_dir, _pending = archive_job(PROMPT_ID, record, StubClient(files), self.cfg, {}, self.db)
        return json.loads((final_dir / "metadata.json").read_text(encoding="utf-8"))

    # -------------------------------------------------------------------- tests

    def test_image_prompt_graph_beats_the_history_graph(self) -> None:
        image_graph = {
            "3": ksampler(123),
            "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0]}},
            "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0]}},
        }
        history_graph = {
            "3": ksampler(999),
            "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}},
        }
        record = history_record(history_graph, output_node("9", "a.png"))
        files = {"a.png": self.build_png("a.png", image_graph)}

        metadata = self.archive(record, files)
        sampling = metadata["outputs"][0]["sampling_parameters"]

        self.assertEqual(sampling["seed"], 123)
        self.assertEqual(sampling["source"], "image_prompt_graph")
        self.assertEqual(sampling["status"], "complete")
        self.assertEqual(sampling["node_ids"], ["3"])

    def test_history_graph_fills_images_without_embedded_metadata(self) -> None:
        history_graph = {
            "3": ksampler(999, steps=32, cfg=6.5, sampler="dpmpp_2m"),
            "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}},
        }
        record = history_record(history_graph, output_node("9", "b.png"))
        files = {"b.png": self.build_png("b.png")}

        metadata = self.archive(record, files)
        sampling = metadata["outputs"][0]["sampling_parameters"]

        self.assertEqual(sampling["seed"], 999)
        self.assertEqual(sampling["steps"], 32)
        self.assertEqual(sampling["sampler"], "dpmpp_2m")
        self.assertEqual(sampling["source"], "history_api_graph")
        self.assertEqual(sampling["status"], "complete")

    def test_multi_output_keeps_parameters_separate(self) -> None:
        history_graph = {
            "1": ksampler(111),
            "2": ksampler(222, steps=28, sampler="heun"),
            "18": {"class_type": "VAEDecode", "inputs": {"samples": ["1", 0]}},
            "19": {"class_type": "VAEDecode", "inputs": {"samples": ["2", 0]}},
            "20": {"class_type": "SaveImage", "inputs": {"images": ["18", 0]}},
            "21": {"class_type": "SaveImage", "inputs": {"images": ["19", 0]}},
        }
        outputs = {**output_node("20", "c.png"), **output_node("21", "d.png")}
        record = history_record(history_graph, outputs)
        files = {"c.png": self.build_png("c.png"), "d.png": self.build_png("d.png")}

        metadata = self.archive(record, files)
        by_name = {item["archive_path"].split("_", 1)[-1]: item for item in metadata["outputs"]}

        self.assertEqual(by_name["c.png"]["sampling_parameters"]["seed"], 111)
        self.assertEqual(by_name["d.png"]["sampling_parameters"]["seed"], 222)
        self.assertEqual(by_name["d.png"]["sampling_parameters"]["steps"], 28)
        self.assertEqual([item["node_id"] for item in metadata["outputs"]], ["20", "21"])

    def test_shared_history_graph_with_two_samplers_is_marked_ambiguous(self) -> None:
        history_graph = {"1": ksampler(111), "2": ksampler(222)}
        record = history_record(history_graph, output_node("99", "e.png"))
        files = {"e.png": self.build_png("e.png")}

        metadata = self.archive(record, files)
        sampling = metadata["outputs"][0]["sampling_parameters"]

        self.assertEqual(sampling["status"], "ambiguous")
        self.assertIsNone(sampling["seed"])
        self.assertEqual(sorted(sampling["candidates"]), ["1", "2"])

    def test_broken_embedded_graph_does_not_fail_the_archive(self) -> None:
        path = self.sources / "f.png"
        write_png(path)
        write_png_text_chunk(path, "prompt", b"{not json at all")
        history_graph = {"3": ksampler(77), "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}}}
        record = history_record(history_graph, output_node("9", "f.png"))

        metadata = self.archive(record, {"f.png": path.read_bytes()})
        sampling = metadata["outputs"][0]["sampling_parameters"]

        self.assertEqual(sampling["seed"], 77)
        self.assertEqual(sampling["source"], "history_api_graph")

    def test_task_metadata_keeps_legacy_parameters_field(self) -> None:
        image_graph = {"3": ksampler(5), "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}}}
        record = history_record(image_graph, output_node("9", "g.png"))

        metadata = self.archive(record, {"g.png": self.build_png("g.png", image_graph)})

        self.assertIn("parameters", metadata)
        self.assertIn("universal_metadata_file", metadata)
        self.assertEqual(metadata["archive_schema_version"], 2)
        self.assertTrue(metadata["outputs"][0]["archive_path"].startswith("outputs/"))

    def test_temp_and_input_not_archived_as_outputs(self) -> None:
        image_graph = {"3": ksampler(5), "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}}}
        outputs = {
            "9": {
                "images": [
                    {"filename": "a.png", "subfolder": "", "type": "output"},
                    {"filename": "preview_00001_.png", "subfolder": "", "type": "temp"},
                ],
            },
            "10": {"images": [{"filename": "input_ref.png", "subfolder": "", "type": "input"}]},
        }
        record = history_record(image_graph, outputs)
        # 只有 output 提供文件字节；若实现错误地下载 temp/input 会 KeyError
        files = {"a.png": self.build_png("a.png", image_graph)}

        metadata = self.archive(record, files)

        # 只有 output 进入正式 outputs
        output_names = [item["archive_path"] for item in metadata["outputs"]]
        self.assertEqual(output_names, ["outputs/001_a.png"])
        # temp 记录进 temp_files，且不落盘
        self.assertEqual(len(metadata["temp_files"]), 1)
        self.assertEqual(metadata["temp_files"][0]["filename"], "preview_00001_.png")
        self.assertEqual(metadata["temp_files"][0]["type"], "temp")
        # input 既不在 outputs 也不在 temp_files
        self.assertNotIn("input_ref.png", [item["filename"] for item in metadata["temp_files"]])


if __name__ == "__main__":
    unittest.main()
