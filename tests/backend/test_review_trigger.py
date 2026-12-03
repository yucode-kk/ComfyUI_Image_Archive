"""Review-queue trigger and override tests.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import database, repositories  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from ComfyUI_Image_Archive.catalog.normalizer import normalize_archive  # noqa: E402
from tests.fixtures.archive_fixture import build_task_with_outputs, ksampler_graph  # noqa: E402


class TestReviewTrigger(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-rtrig-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def _index(self) -> None:
        from ComfyUI_Image_Archive.catalog.scanner import scan
        scan(self.root, self.db, force=True)

    def test_ambiguous_sampling_creates_pending_review(self) -> None:
        # 两个 KSampler 无 output node → ambiguous
        graph = {
            "1": ksampler_graph(111)["3"],
            "2": ksampler_graph(222)["3"],
        }
        build_task_with_outputs(
            self.root, "2026-11-20/100000_amb", "amb",
            [{"name": "a.png"}],
            api_graph=graph,
        )
        self._index()

        conn = database.connect(self.db)
        try:
            image_id = conn.execute("SELECT id FROM images").fetchone()["id"]
            rows = conn.execute(
                "SELECT * FROM metadata_reviews WHERE image_id = ?", (image_id,)
            ).fetchall()
            self.assertGreaterEqual(len(rows), 1)
            self.assertEqual(rows[0]["status"], "pending")
            self.assertEqual(rows[0]["field"], "sampling")
        finally:
            conn.close()

    def test_unavailable_sampling_does_not_create_review(self) -> None:
        # 无采样节点 → unavailable，普通缺失不进审核
        build_task_with_outputs(
            self.root, "2026-11-20/100000_na", "na",
            [{"name": "a.png"}],
        )
        self._index()

        conn = database.connect(self.db)
        try:
            count = conn.execute("SELECT COUNT(*) FROM metadata_reviews").fetchone()[0]
            self.assertEqual(count, 0)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
