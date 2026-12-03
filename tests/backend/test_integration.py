"""End-to-end integration acceptance (isolated temp dirs, no ComfyUI process).

Covers the automatable subset of the GOAL §8 phase-7 scenarios: multi-image
runs keep per-image params under one run; a checkpoint change forks a new
workflow version; a manual lock survives rescan; deleting one image leaves its
siblings and the run untouched.
"""
from __future__ import annotations

import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import database, repositories  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from ComfyUI_Image_Archive.catalog.scanner import scan  # noqa: E402
from tests.fixtures.archive_fixture import build_task_with_outputs, ksampler_graph  # noqa: E402


class TestIntegration(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-int-"))
        self.output_root = Path(tempfile.mkdtemp(prefix="ia-int-out-"))
        self.temp_root = Path(tempfile.mkdtemp(prefix="ia-int-tmp-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)
        self.roots = {"archive_root": self.root, "output_root": self.output_root, "temp_root": self.temp_root}

    def tearDown(self) -> None:
        for root in (self.root, self.output_root, self.temp_root):
            shutil.rmtree(root, ignore_errors=True)

    def _scan(self) -> None:
        scan(self.root, self.db, force=True)

    def test_multi_image_run_keeps_independent_params_under_one_run(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_run", "aaaa1111-1111-4111-8111-111111111111",
            [
                {"name": "a.png", "node_id": "9", "graph": ksampler_graph(111)},
                {"name": "b.png", "node_id": "9", "graph": ksampler_graph(222)},
            ],
            api_graph=ksampler_graph(111),
        )
        self._scan()

        conn = database.connect(self.db)
        try:
            images = conn.execute("SELECT seed, workflow_run_id FROM images ORDER BY seed").fetchall()
            self.assertEqual(len(images), 2)
            self.assertEqual(images[0]["seed"], "111")
            self.assertEqual(images[1]["seed"], "222")
            # 两张图属于同一 run
            self.assertIsNotNone(images[0]["workflow_run_id"])
            self.assertEqual(images[0]["workflow_run_id"], images[1]["workflow_run_id"])
        finally:
            conn.close()

    def test_checkpoint_change_forks_workflow_version_not_seed_change(self) -> None:
        ui_a = {"name": "wf", "nodes": [{"id": 1, "type": "CheckpointLoaderSimple", "pos": [0, 0], "size": [300, 90],
                                            "widgets_values": ["a.safetensors"]}], "links": []}
        ui_b = {"name": "wf", "nodes": [{"id": 1, "type": "CheckpointLoaderSimple", "pos": [0, 0], "size": [300, 90],
                                            "widgets_values": ["b.safetensors"]}], "links": []}
        build_task_with_outputs(self.root, "2026-11-20/100000_wfa", "bbbb1111-1111-4111-8111-111111111111",
                                [{"name": "a.png", "graph": ksampler_graph(1)}], api_graph=ksampler_graph(1))
        build_task_with_outputs(self.root, "2026-11-20/100100_wfb", "cccc1111-1111-4111-8111-111111111111",
                                [{"name": "b.png", "graph": ksampler_graph(1)}], api_graph=ksampler_graph(1))
        # 手工写入两个不同 checkpoint 的 UI workflow
        import json
        (self.root / "2026-11-20/100000_wfa/workflow.json").write_text(json.dumps(ui_a), encoding="utf-8")
        (self.root / "2026-11-20/100100_wfb/workflow.json").write_text(json.dumps(ui_b), encoding="utf-8")
        self._scan()

        conn = database.connect(self.db)
        try:
            workflows = conn.execute("SELECT id FROM workflows").fetchall()
            self.assertEqual(len(workflows), 1)  # 换 checkpoint → 同一主项的新版本
            versions = conn.execute(
                "SELECT DISTINCT normalized_hash FROM workflow_assets WHERE kind='ui'"
            ).fetchall()
            self.assertEqual(len(versions), 2)
        finally:
            conn.close()

    def test_manual_lock_survives_rescan(self) -> None:
        build_task_with_outputs(self.root, "2026-11-20/100000_lock", "dddd1111-1111-4111-8111-111111111111",
                                [{"name": "a.png", "graph": ksampler_graph(42)}], api_graph=ksampler_graph(42))
        self._scan()
        conn = database.connect(self.db)
        try:
            image_id = conn.execute("SELECT id FROM images").fetchone()["id"]
            with conn:
                repositories.upsert_override(conn, image_id, "seed", "999")
        finally:
            conn.close()

        self._scan()
        conn = database.connect(self.db)
        try:
            image = repositories.get_image(conn, conn.execute("SELECT id FROM images").fetchone()["id"])
            self.assertEqual(image["seed"], "999")
        finally:
            conn.close()

    def test_deleting_one_image_keeps_sibling_and_run(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_del", "eeee1111-1111-4111-8111-111111111111",
            [
                {"name": "a.png", "node_id": "9", "graph": ksampler_graph(1)},
                {"name": "b.png", "node_id": "9", "graph": ksampler_graph(2)},
            ],
            api_graph=ksampler_graph(1),
        )
        self._scan()
        conn = database.connect(self.db)
        try:
            images = conn.execute("SELECT id, seed FROM images ORDER BY seed").fetchall()
            run_id = conn.execute("SELECT id FROM workflow_runs").fetchone()["id"]
        finally:
            conn.close()

        target = images[0]["id"]
        sibling = images[1]["id"]
        conn = database.connect(self.db)
        try:
            with conn:
                preview = repositories.preview_deletion(conn, [target], self.roots)
                repositories.execute_deletion(conn, preview["job_id"], self.roots)
        finally:
            conn.close()

        conn = database.connect(self.db)
        try:
            self.assertIsNone(conn.execute("SELECT id FROM images WHERE id = ?", (target,)).fetchone())
            # 兄弟图片仍在，run 仍在
            self.assertIsNotNone(conn.execute("SELECT id FROM images WHERE id = ?", (sibling,)).fetchone())
            self.assertIsNotNone(conn.execute("SELECT id FROM workflow_runs WHERE id = ?", (run_id,)).fetchone())
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
