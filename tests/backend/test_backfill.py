"""Backfill tests: historical archives gain per-image sampling parameters.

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

from ComfyUI_Image_Archive.catalog.backfill import backfill_sampling, backfill_task  # noqa: E402
from tests.fixtures.archive_fixture import (  # noqa: E402
    build_task_with_outputs,
    ksampler_graph,
    sampling_block,
)


def manifest_entry(task: Path, relpath: str) -> dict:
    manifest = json.loads((task / "manifest.json").read_text(encoding="utf-8"))
    return next(item for item in manifest["files"] if item["path"] == relpath)


class BackfillTest(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backfill-"))

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_backfill_writes_sampling_into_metadata_and_refreshes_manifest(self) -> None:
        api_graph = {
            "3": ksampler_graph(777)["3"],
            "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}},
        }
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_aaaa", "aaaa", [{"name": "a.png", "node_id": "9"}],
            api_graph=api_graph,
        )
        metadata_before = manifest_entry(task, "metadata.json")
        image_before = manifest_entry(task, "outputs/a.png")
        image_sha_before = hashlib.sha256((task / "outputs/a.png").read_bytes()).hexdigest()

        result = backfill_task(task, self.root)

        metadata = json.loads((task / "metadata.json").read_text(encoding="utf-8"))
        sampling = metadata["outputs"][0]["sampling_parameters"]
        self.assertEqual(sampling["seed"], 777)
        self.assertEqual(sampling["source"], "history_api_graph")
        self.assertEqual(result["updated"], 1)

        metadata_after = manifest_entry(task, "metadata.json")
        self.assertNotEqual(metadata_before["sha256"], metadata_after["sha256"])
        self.assertNotEqual(metadata_before["size_bytes"], metadata_after["size_bytes"])
        # the original image is never rewritten during a metadata-only backfill
        self.assertEqual(hashlib.sha256((task / "outputs/a.png").read_bytes()).hexdigest(), image_sha_before)
        self.assertEqual(manifest_entry(task, "outputs/a.png")["sha256"], image_before["sha256"])

    def test_backfill_does_not_overwrite_existing_sampling(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_bbbb", "bbbb",
            [{"name": "b.png", "sampling": sampling_block(111)}],
        )

        result = backfill_task(task, self.root)

        metadata = json.loads((task / "metadata.json").read_text(encoding="utf-8"))
        self.assertEqual(metadata["outputs"][0]["sampling_parameters"]["seed"], 111)
        self.assertEqual(result["updated"], 0)
        self.assertEqual(result["status"], "skipped")

    def test_backfill_skips_unavailable_images_without_failing_the_task(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_cccc", "cccc", [{"name": "c.png"}],
        )

        result = backfill_task(task, self.root)

        metadata = json.loads((task / "metadata.json").read_text(encoding="utf-8"))
        self.assertNotIn("sampling_parameters", metadata["outputs"][0])
        self.assertEqual(result["status"], "skipped")
        self.assertEqual(result["updated"], 0)

    def test_backfill_reports_counts_and_survives_a_broken_task(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_dddd", "dddd",
            [{"name": "d.png", "graph": ksampler_graph(5)}],
        )
        broken = self.root / "2026-11-20/100000_broken"
        broken.mkdir(parents=True)
        (broken / "metadata.json").write_text("{not json", encoding="utf-8")

        result = backfill_sampling(self.root, db_path=None, index=False)

        self.assertEqual(result["tasks"], 2)
        self.assertEqual(result["success"], 1)
        self.assertEqual(result["failed"], 1)
        self.assertEqual(result["images_updated"], 1)
        self.assertTrue(result["errors"])

    def test_dry_run_writes_nothing(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_eeee", "eeee",
            [{"name": "e.png", "graph": ksampler_graph(5)}],
        )
        before = (task / "metadata.json").read_text(encoding="utf-8")

        result = backfill_sampling(self.root, db_path=None, index=False, write_metadata=False)

        self.assertEqual((task / "metadata.json").read_text(encoding="utf-8"), before)
        self.assertEqual(result["images_updated"], 1)


if __name__ == "__main__":
    unittest.main()
