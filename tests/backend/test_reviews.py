"""Metadata review queue and sampling-override tests.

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


class TestReviewSchema(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-review-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_metadata_reviews_table_exists(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(metadata_reviews)")}
            for col in ("image_id", "field", "auto_value", "evidence_json", "status",
                        "reviewer", "before_value", "after_value", "review_reason",
                        "created_at", "reviewed_at"):
                self.assertIn(col, cols)
        finally:
            conn.close()

    def test_sampling_overrides_table_exists(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(sampling_overrides)")}
            for col in ("image_id", "field", "value", "source", "locked", "updated_at"):
                self.assertIn(col, cols)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
