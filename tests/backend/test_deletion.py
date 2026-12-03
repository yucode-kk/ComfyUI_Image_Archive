"""Deletion preview / execute / unlink tests (isolated temp dirs only).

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
from tests.fixtures.archive_fixture import build_task  # noqa: E402


class TestDeletion(unittest.TestCase):
    def setUp(self) -> None:
        self.archive_root = Path(tempfile.mkdtemp(prefix="ia-del-arc-"))
        self.output_root = Path(tempfile.mkdtemp(prefix="ia-del-out-"))
        self.temp_root = Path(tempfile.mkdtemp(prefix="ia-del-tmp-"))
        self.db = self.archive_root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)
        self.roots = {
            "archive_root": self.archive_root,
            "output_root": self.output_root,
            "temp_root": self.temp_root,
        }

    def tearDown(self) -> None:
        for root in (self.archive_root, self.output_root, self.temp_root):
            shutil.rmtree(root, ignore_errors=True)

    def _build_one(self) -> int:
        build_task(self.archive_root, "2026-11-20/100000_del", "del-prompt", images=1)
        scan(self.archive_root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            return conn.execute("SELECT id FROM images").fetchone()["id"]
        finally:
            conn.close()

    def test_preview_writes_job_but_does_not_delete_files(self) -> None:
        image_id = self._build_one()
        conn = database.connect(self.db)
        try:
            archive_path = self.archive_root / conn.execute(
                "SELECT image_relpath FROM images WHERE id = ?", (image_id,)
            ).fetchone()["image_relpath"]
        finally:
            conn.close()

        conn = database.connect(self.db)
        try:
            with conn:
                preview = repositories.preview_deletion(conn, [image_id], self.roots)
        finally:
            conn.close()

        self.assertIsNotNone(preview["job_id"])
        self.assertGreaterEqual(preview["total_items"], 1)
        kinds = {item["kind"] for item in preview["items"]}
        self.assertIn("archive_copy", kinds)
        # 预检不删任何文件
        self.assertTrue(archive_path.is_file())
        # job 状态是 pending
        job = database.connect(self.db)
        try:
            status = job.execute("SELECT status FROM deletion_jobs WHERE id = ?", (preview["job_id"],)).fetchone()["status"]
        finally:
            job.close()
        self.assertEqual(status, "pending")

    def test_execute_deletes_archive_copy_and_image_record(self) -> None:
        image_id = self._build_one()
        conn = database.connect(self.db)
        try:
            archive_path = self.archive_root / conn.execute(
                "SELECT image_relpath FROM images WHERE id = ?", (image_id,)
            ).fetchone()["image_relpath"]
        finally:
            conn.close()

        conn = database.connect(self.db)
        try:
            with conn:
                preview = repositories.preview_deletion(conn, [image_id], self.roots)
                result = repositories.execute_deletion(conn, preview["job_id"], self.roots)
        finally:
            conn.close()
        self.assertEqual(result["status"], "completed")
        # 档案馆副本被删
        self.assertFalse(archive_path.exists())
        # image 记录被删
        conn = database.connect(self.db)
        try:
            self.assertIsNone(conn.execute("SELECT id FROM images WHERE id = ?", (image_id,)).fetchone())
        finally:
            conn.close()

    def test_unlink_only_clears_relations_keeps_files(self) -> None:
        image_id = self._build_one()
        conn = database.connect(self.db)
        try:
            archive_path = self.archive_root / conn.execute(
                "SELECT image_relpath FROM images WHERE id = ?", (image_id,)
            ).fetchone()["image_relpath"]
        finally:
            conn.close()

        with database.connect(self.db) as conn:
            repositories.unlink_image(conn, image_id)

        # 文件还在
        self.assertTrue(archive_path.exists())
        conn = database.connect(self.db)
        try:
            # image 记录还在，但 workflow_run_id 置空
            row = conn.execute("SELECT workflow_run_id FROM images WHERE id = ?", (image_id,)).fetchone()
            self.assertIsNotNone(row)
        finally:
            conn.close()


    def test_fingerprint_mismatch_keeps_file_and_record(self) -> None:
        image_id = self._build_one()
        conn = database.connect(self.db)
        try:
            archive_path = self.archive_root / conn.execute(
                "SELECT image_relpath FROM images WHERE id = ?", (image_id,)
            ).fetchone()["image_relpath"]
            with conn:
                preview = repositories.preview_deletion(conn, [image_id], self.roots)
            # 预检后篡改档案副本，执行时应跳过而非删除
            archive_path.write_bytes(archive_path.read_bytes() + b"tampered")
            with conn:
                result = repositories.execute_deletion(conn, preview["job_id"], self.roots)
        finally:
            conn.close()
        self.assertEqual(result["status"], "completed")
        self.assertTrue(archive_path.exists())
        conn = database.connect(self.db)
        try:
            self.assertIsNotNone(conn.execute("SELECT id FROM images WHERE id = ?", (image_id,)).fetchone())
            item = conn.execute(
                "SELECT result, reason FROM deletion_items WHERE job_id = ? AND kind = 'archive_copy'",
                (preview["job_id"],),
            ).fetchone()
            self.assertEqual(item["result"], "skipped")
            self.assertIn("指纹", item["reason"])
        finally:
            conn.close()

    def test_shared_source_output_is_not_deleted(self) -> None:
        self._build_one()
        build_task(self.archive_root, "2026-11-20/100100_second", "second-prompt", images=1)
        scan(self.archive_root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            first = conn.execute(
                "SELECT id FROM images WHERE archive_id = (SELECT id FROM archives WHERE prompt_id = 'del-prompt')"
            ).fetchone()["id"]
            filename = conn.execute("SELECT filename FROM images WHERE id = ?", (first,)).fetchone()["filename"]
            second = conn.execute(
                "SELECT id FROM images WHERE archive_id = (SELECT id FROM archives WHERE prompt_id = 'second-prompt')"
            ).fetchone()["id"]
            with conn:
                conn.execute("UPDATE images SET filename = ? WHERE id = ?", (filename, second))
            (self.output_root / filename).write_bytes(b"shared-original")
            with conn:
                preview = repositories.preview_deletion(conn, [first], self.roots)
        finally:
            conn.close()
        kinds = {item["kind"] for item in preview["items"]}
        self.assertIn("archive_copy", kinds)
        self.assertNotIn("source_output", kinds)
        self.assertTrue((self.output_root / filename).exists())


if __name__ == "__main__":
    unittest.main()
