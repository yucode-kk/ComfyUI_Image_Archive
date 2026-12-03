"""Workflow run / temp-file model tests.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import database, repositories, scanner  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from tests.fixtures.archive_fixture import build_task_with_outputs, ksampler_graph  # noqa: E402


class TestRunsSchema(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-runs-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_workflow_runs_and_run_temp_files_tables_exist(self) -> None:
        conn = database.connect(self.db)
        try:
            runs = {row[1] for row in conn.execute("PRAGMA table_info(workflow_runs)")}
            for col in ("prompt_id", "name_snapshot", "name_source", "status", "params_json",
                        "image_count", "deleted_at"):
                self.assertIn(col, runs)

            temp = {row[1] for row in conn.execute("PRAGMA table_info(run_temp_files)")}
            for col in ("prompt_id", "file_type", "filename", "node_id", "output_key",
                        "output_index", "image_id", "link_evidence"):
                self.assertIn(col, temp)

            images = {row[1] for row in conn.execute("PRAGMA table_info(images)")}
            self.assertIn("workflow_run_id", images)
        finally:
            conn.close()


class TestRunRegistration(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-runs-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def _scan(self) -> dict:
        return scanner.scan(self.root, self.db, force=True)

    def test_scan_registers_run_and_links_images(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_run1", "run1",
            [{"name": "a.png", "node_id": "9", "graph": ksampler_graph(42)}],
            api_graph=ksampler_graph(42),
        )

        self._scan()

        conn = database.connect(self.db)
        try:
            run = conn.execute("SELECT * FROM workflow_runs WHERE prompt_id = ?", ("run1",)).fetchone()
            self.assertIsNotNone(run)
            self.assertEqual(run["status"], "completed")
            self.assertEqual(run["image_count"], 1)
            image = conn.execute("SELECT workflow_run_id FROM images").fetchone()
            self.assertEqual(image["workflow_run_id"], run["id"])
        finally:
            conn.close()

    def test_scan_is_idempotent_for_runs(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_run2", "run2",
            [{"name": "a.png", "node_id": "9", "graph": ksampler_graph(42)}],
            api_graph=ksampler_graph(42),
        )
        self._scan()
        self._scan()

        conn = database.connect(self.db)
        try:
            rows = conn.execute("SELECT id, image_count FROM workflow_runs WHERE prompt_id = ?", ("run2",)).fetchall()
            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0]["image_count"], 1)
        finally:
            conn.close()

    def test_scan_records_temp_refs_and_links_unique_node(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_run3", "run3",
            [{"name": "a.png", "node_id": "9", "graph": ksampler_graph(42)}],
            api_graph=ksampler_graph(42),
        )
        # 手工把 temp_files 写进 metadata.json，模拟归档器分类后的产物
        import json
        meta = json.loads((task / "metadata.json").read_text(encoding="utf-8"))
        meta["temp_files"] = [
            {"filename": "preview_00001_.png", "subfolder": "", "node_id": "9",
             "output_key": "images", "output_index": 0, "type": "temp"},
        ]
        (task / "metadata.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")

        self._scan()

        conn = database.connect(self.db)
        try:
            run = conn.execute("SELECT id FROM workflow_runs WHERE prompt_id = ?", ("run3",)).fetchone()
            temp = conn.execute(
                "SELECT * FROM run_temp_files WHERE workflow_run_id = ?", (run["id"],)
            ).fetchone()
            self.assertIsNotNone(temp)
            self.assertEqual(temp["filename"], "preview_00001_.png")
            self.assertEqual(temp["file_type"], "temp")
            # 同 node 唯一 output → 直接关联到那张图片
            self.assertIsNotNone(temp["image_id"])
            self.assertEqual(temp["node_id"], "9")
        finally:
            conn.close()

    def test_scan_leaves_temp_unlinked_when_node_is_ambiguous(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_run4", "run4",
            [{"name": "a.png", "node_id": "9", "graph": ksampler_graph(42)},
             {"name": "b.png", "node_id": "9", "graph": ksampler_graph(7)}],
            api_graph=ksampler_graph(42),
        )
        import json
        meta = json.loads((task / "metadata.json").read_text(encoding="utf-8"))
        meta["temp_files"] = [
            {"filename": "preview_00001_.png", "subfolder": "", "node_id": "9",
             "output_key": "images", "output_index": 0, "type": "temp"},
        ]
        (task / "metadata.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")

        self._scan()

        conn = database.connect(self.db)
        try:
            temp = conn.execute(
                "SELECT image_id, link_evidence FROM run_temp_files WHERE prompt_id = ?", ("run4",)
            ).fetchone()
            self.assertIsNotNone(temp)
            # 两个 output 同 node → 无法唯一归属，image_id 置空
            self.assertIsNone(temp["image_id"])
            self.assertIsNotNone(temp["link_evidence"])
        finally:
            conn.close()


class TestRunStatus(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-runs-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def _scan(self) -> dict:
        return scanner.scan(self.root, self.db, force=True)

    def test_set_run_status_creates_run_when_absent(self) -> None:
        conn = database.connect(self.db)
        try:
            with conn:
                run_id = repositories.set_run_status(conn, "p1", "failed", failure_reason="boom")
            row = conn.execute("SELECT * FROM workflow_runs WHERE prompt_id = ?", ("p1",)).fetchone()
            self.assertIsNotNone(row)
            self.assertEqual(row["status"], "failed")
            self.assertEqual(row["failure_reason"], "boom")
            self.assertEqual(row["name_source"], "unknown")
            self.assertIsNotNone(run_id)
        finally:
            conn.close()

    def test_set_run_status_does_not_overwrite_name_snapshot(self) -> None:
        conn = database.connect(self.db)
        try:
            with conn:
                # Queue capture 先建 run，带名称快照和 queued 状态
                repositories.upsert_queue_capture(conn, "p2", "我的工作流", "saved", None)
            with conn:
                repositories.set_run_status(conn, "p2", "completed")
            row = conn.execute("SELECT * FROM workflow_runs WHERE prompt_id = ?", ("p2",)).fetchone()
            self.assertEqual(row["name_snapshot"], "我的工作流")
            self.assertEqual(row["name_source"], "saved")
            self.assertEqual(row["status"], "completed")
        finally:
            conn.close()

    def test_completed_is_terminal(self) -> None:
        conn = database.connect(self.db)
        try:
            with conn:
                repositories.set_run_status(conn, "p3", "completed")
            with conn:
                repositories.set_run_status(conn, "p3", "failed", failure_reason="late error")
            row = conn.execute("SELECT status FROM workflow_runs WHERE prompt_id = ?", ("p3",)).fetchone()
            self.assertEqual(row["status"], "completed")
        finally:
            conn.close()

    def test_history_completion_advances_a_queued_run(self) -> None:
        # Queue 捕获先建 queued run，带名称快照
        conn = database.connect(self.db)
        try:
            with conn:
                repositories.upsert_queue_capture(conn, "p9", "我的工作流", "saved", None)
        finally:
            conn.close()
        build_task_with_outputs(
            self.root, "2026-11-20/100000_p9", "p9",
            [{"name": "a.png", "node_id": "9", "graph": ksampler_graph(42)}],
            api_graph=ksampler_graph(42),
        )

        self._scan()

        conn = database.connect(self.db)
        try:
            row = conn.execute("SELECT * FROM workflow_runs WHERE prompt_id = ?", ("p9",)).fetchone()
            self.assertEqual(row["status"], "completed")
            self.assertEqual(row["name_snapshot"], "我的工作流")
            self.assertEqual(row["name_source"], "saved")
            self.assertEqual(row["image_count"], 1)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
