"""Sampling override (manual lock) tests.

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

from ComfyUI_Image_Archive.catalog import database, repositories  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from ComfyUI_Image_Archive.catalog.scanner import scan  # noqa: E402
from tests.fixtures.archive_fixture import build_task_with_outputs, ksampler_graph  # noqa: E402


class TestSamplingOverrides(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-ovr-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def _index(self) -> None:
        scan(self.root, self.db, force=True)

    def _build(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_ovr", "ovr",
            [{"name": "a.png", "node_id": "9", "graph": ksampler_graph(42)}],
            api_graph=ksampler_graph(42),
        )
        self._index()

    def test_override_locks_a_field_and_survives_rescan(self) -> None:
        self._build()
        conn = database.connect(self.db)
        try:
            image_id = conn.execute("SELECT id FROM images").fetchone()["id"]
            with conn:
                repositories.upsert_override(conn, image_id, "seed", "999")
            row = conn.execute("SELECT seed, sampling_json FROM images WHERE id = ?", (image_id,)).fetchone()
            self.assertEqual(row["seed"], "999")
            # locked 标记写入
            lock = conn.execute(
                "SELECT value, locked FROM sampling_overrides WHERE image_id = ? AND field = 'seed'",
                (image_id,),
            ).fetchone()
            self.assertEqual(lock["value"], "999")
            self.assertEqual(lock["locked"], 1)
        finally:
            conn.close()

        # force rescan 重建 image 行，锁定值必须保留
        self._index()
        conn = database.connect(self.db)
        try:
            image = repositories.get_image(conn, conn.execute("SELECT id FROM images").fetchone()["id"])
            self.assertEqual(image["seed"], "999")
            locks = conn.execute("SELECT field, value FROM sampling_overrides WHERE field = 'seed'").fetchall()
            self.assertEqual(len(locks), 1)
            self.assertEqual(locks[0]["value"], "999")
        finally:
            conn.close()

    def test_override_only_fills_locked_field(self) -> None:
        self._build()
        conn = database.connect(self.db)
        try:
            image_id = conn.execute("SELECT id FROM images").fetchone()["id"]
            with conn:
                repositories.upsert_override(conn, image_id, "cfg", "10.5")
            row = conn.execute("SELECT cfg, seed FROM images WHERE id = ?", (image_id,)).fetchone()
            self.assertEqual(row["cfg"], "10.5")
            # seed 仍是自动解析值
            self.assertEqual(row["seed"], "42")
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
