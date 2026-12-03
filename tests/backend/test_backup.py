"""Backup / restore tests for the archive catalog.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import shutil
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import backup, database  # noqa: E402


class TestBackupSchema(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backup-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        self.backup_dir = self.root / ".image_archive" / "backups"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_backup_records_table_exists(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(backup_records)")}
            self.assertIn("kind", cols)
            self.assertIn("path", cols)
            self.assertIn("sha256", cols)
            self.assertIn("integrity_ok", cols)
            self.assertIn("retained", cols)
        finally:
            conn.close()


class TestBackupCore(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backup-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        self.backup_dir = self.root / ".image_archive" / "backups"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_backup_creates_valid_copy_and_record(self) -> None:
        conn = database.connect(self.db)
        with conn:
            conn.execute("INSERT INTO folders(name) VALUES('t')")
        conn.close()

        result = backup.backup_catalog(self.db, self.backup_dir, "daily")

        self.assertTrue(result["integrity_ok"])
        self.assertEqual(len(result["sha256"]), 64)
        self.assertTrue(Path(result["path"]).is_file())

        dst = database.connect(Path(result["path"]))
        try:
            row = dst.execute("SELECT name FROM folders").fetchone()
            self.assertEqual(row["name"], "t")
        finally:
            dst.close()

        conn = database.connect(self.db)
        try:
            row = conn.execute(
                "SELECT kind, retained FROM backup_records WHERE path = ?", (result["path"],)
            ).fetchone()
            self.assertEqual(row["kind"], "daily")
            self.assertEqual(row["retained"], 1)
        finally:
            conn.close()

    def test_backup_works_while_wal_active(self) -> None:
        conn = database.connect(self.db)
        with conn:
            conn.execute("INSERT INTO folders(name) VALUES('wal-active')")
        result = backup.backup_catalog(self.db, self.backup_dir, "daily")
        conn.close()

        self.assertTrue(result["integrity_ok"])
        dst = database.connect(Path(result["path"]))
        try:
            row = dst.execute("SELECT name FROM folders").fetchone()
            self.assertEqual(row["name"], "wal-active")
        finally:
            dst.close()

    def test_backup_failure_does_not_record_success(self) -> None:
        # 用只读文件占住备份目录位置，让 mkdir/写入失败
        blocker = self.root / "blocker"
        blocker.write_text("x", encoding="utf-8")
        with self.assertRaises(backup.BackupError):
            backup.backup_catalog(self.db, blocker, "daily")
        conn = database.connect(self.db)
        try:
            count = conn.execute("SELECT COUNT(*) AS c FROM backup_records").fetchone()["c"]
        finally:
            conn.close()
        self.assertEqual(count, 0)


class TestBackupRestore(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backup-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        self.backup_dir = self.root / ".image_archive" / "backups"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_restore_replaces_catalog_after_backing_up_current(self) -> None:
        b1 = backup.backup_catalog(self.db, self.backup_dir, "daily")
        conn = database.connect(self.db)
        with conn:
            conn.execute("INSERT INTO folders(name) VALUES('after-backup')")
        conn.close()

        result = backup.restore_catalog(self.db, Path(b1["path"]), self.backup_dir)

        self.assertTrue(result["restored"])
        self.assertIsNotNone(result["pre_restore_backup"])
        conn = database.connect(self.db)
        try:
            names = [r["name"] for r in conn.execute("SELECT name FROM folders")]
        finally:
            conn.close()
        self.assertNotIn("after-backup", names)

    def test_restore_rejects_corrupt_backup(self) -> None:
        good = backup.backup_catalog(self.db, self.backup_dir, "daily")
        corrupt = self.backup_dir / "corrupt.sqlite3"
        corrupt.write_bytes(b"not a sqlite database")

        conn = database.connect(self.db)
        with conn:
            conn.execute("INSERT INTO folders(name) VALUES('keep-me')")
        conn.close()

        with self.assertRaises(backup.BackupError):
            backup.restore_catalog(self.db, corrupt, self.backup_dir)

        conn = database.connect(self.db)
        try:
            names = [r["name"] for r in conn.execute("SELECT name FROM folders")]
        finally:
            conn.close()
        self.assertIn("keep-me", names)


class TestBackupPrune(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backup-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        self.backup_dir = self.root / ".image_archive" / "backups"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_prune_keeps_7_daily_and_4_weekly(self) -> None:
        for _ in range(10):
            backup.backup_catalog(self.db, self.backup_dir, "daily")
        for _ in range(6):
            backup.backup_catalog(self.db, self.backup_dir, "weekly")

        result = backup.prune_backups(self.backup_dir)

        self.assertEqual(result["daily_removed"], 3)
        self.assertEqual(result["weekly_removed"], 2)
        conn = database.connect(self.db)
        try:
            daily = conn.execute(
                "SELECT COUNT(*) c FROM backup_records WHERE kind='daily' AND retained=1"
            ).fetchone()["c"]
            weekly = conn.execute(
                "SELECT COUNT(*) c FROM backup_records WHERE kind='weekly' AND retained=1"
            ).fetchone()["c"]
        finally:
            conn.close()
        self.assertEqual(daily, 7)
        self.assertEqual(weekly, 4)

    def test_prune_skips_when_latest_backup_integrity_fails(self) -> None:
        for _ in range(9):
            backup.backup_catalog(self.db, self.backup_dir, "daily")
        conn = database.connect(self.db)
        try:
            with conn:
                conn.execute(
                    "UPDATE backup_records SET integrity_ok = 0 "
                    "WHERE id = (SELECT id FROM backup_records WHERE kind = 'daily' ORDER BY id DESC LIMIT 1)"
                )
        finally:
            conn.close()

        result = backup.prune_backups(self.backup_dir)

        self.assertEqual(result["daily_removed"], 0)


class TestMigrationBackup(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backup-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        self.backup_dir = self.root / ".image_archive" / "backups"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_migration_backs_up_before_adding_column(self) -> None:
        from ComfyUI_Image_Archive.catalog import migrations

        conn = database.connect(self.db)
        try:
            conn.execute("ALTER TABLE images DROP COLUMN sampling_json")
            conn.commit()
        finally:
            conn.close()

        migrations.migrate(self.db)

        conn = database.connect(self.db)
        try:
            pre = conn.execute(
                "SELECT COUNT(*) c FROM backup_records WHERE kind='pre_migration'"
            ).fetchone()["c"]
        finally:
            conn.close()
        self.assertEqual(pre, 1)


class TestStartupBackup(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-backup-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        self.backup_dir = self.root / ".image_archive" / "backups"
        database.init_db(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_maybe_backup_runs_when_stale(self) -> None:
        from ComfyUI_Image_Archive.catalog import backup as backup_mod

        conn = database.connect(self.db)
        with conn:
            conn.execute(
                "INSERT INTO index_state(key, value) VALUES('last_backup_status', ?)",
                ("2026-11-28T00:00:00+08:00",),
            )
        conn.close()

        result = backup_mod.maybe_backup_now(self.db, self.backup_dir)

        self.assertTrue(result["ran"])
        self.assertTrue(Path(result["path"]).is_file())

    def test_maybe_backup_skips_when_recent(self) -> None:
        from ComfyUI_Image_Archive.catalog import backup as backup_mod
        from datetime import datetime, timezone

        now = datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")
        conn = database.connect(self.db)
        with conn:
            conn.execute(
                "INSERT INTO index_state(key, value) VALUES('last_backup_status', ?)",
                (now,),
            )
        conn.close()

        result = backup_mod.maybe_backup_now(self.db, self.backup_dir)

        self.assertFalse(result["ran"])


if __name__ == "__main__":
    unittest.main()
