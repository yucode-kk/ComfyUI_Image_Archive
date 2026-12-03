"""Deletion job and item schema tests.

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

from ComfyUI_Image_Archive.catalog import database  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402


class TestDeletionSchema(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-del-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_deletion_jobs_table_exists(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(deletion_jobs)")}
            for col in ("status", "scope", "total_items", "success_count", "skipped_count",
                        "failed_count", "created_at", "started_at", "finished_at"):
                self.assertIn(col, cols)
        finally:
            conn.close()

    def test_deletion_items_table_exists(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(deletion_items)")}
            for col in ("job_id", "image_id", "image_relpath", "kind", "target_path",
                        "fingerprint_ok", "result", "reason", "attempted_at"):
                self.assertIn(col, cols)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
