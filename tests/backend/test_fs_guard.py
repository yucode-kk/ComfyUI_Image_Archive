"""Filesystem guard tests: path containment and fingerprint verification.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import hashlib
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import fs_guard  # noqa: E402


class TestFsGuard(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-fsguard-"))
        (self.root / "inside.txt").write_text("hello", encoding="utf-8")

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_inside_path_resolves(self) -> None:
        self.assertIsNotNone(fs_guard.assert_within(self.root, "inside.txt"))

    def test_traversal_is_rejected(self) -> None:
        self.assertIsNone(fs_guard.assert_within(self.root, "../outside.txt"))
        self.assertIsNone(fs_guard.assert_within(self.root, "a/../../outside.txt"))

    def test_absolute_path_is_rejected(self) -> None:
        self.assertIsNone(fs_guard.assert_within(self.root, "C:/Windows/win.ini"))
        self.assertIsNone(fs_guard.assert_within(self.root, "/etc/passwd"))

    def test_symlink_escape_is_rejected(self) -> None:
        outside = Path(tempfile.mkdtemp(prefix="ia-fsguard-out-"))
        try:
            (outside / "secret.txt").write_text("x", encoding="utf-8")
            link = self.root / "link.txt"
            try:
                link.symlink_to(outside / "secret.txt")
            except (OSError, NotImplementedError):
                self.skipTest("当前环境无法创建符号链接")
            self.assertIsNone(fs_guard.assert_within(self.root, "link.txt"))
        finally:
            shutil.rmtree(outside, ignore_errors=True)

    def test_verify_fingerprint_ok(self) -> None:
        path = self.root / "inside.txt"
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        self.assertEqual(fs_guard.verify_fingerprint(path, sha256=digest), "ok")

    def test_verify_fingerprint_mismatch(self) -> None:
        path = self.root / "inside.txt"
        self.assertEqual(fs_guard.verify_fingerprint(path, sha256="deadbeef"), "mismatch")

    def test_verify_fingerprint_missing_file(self) -> None:
        self.assertEqual(fs_guard.verify_fingerprint(self.root / "nope.txt"), "missing")

    def test_weak_fingerprint_size_mtime_fallback(self) -> None:
        path = self.root / "inside.txt"
        stat = path.stat()
        self.assertEqual(fs_guard.verify_fingerprint(path, size=stat.st_size, mtime_ns=stat.st_mtime_ns), "ok")
        self.assertEqual(fs_guard.verify_fingerprint(path, size=9999, mtime_ns=stat.st_mtime_ns), "weak_mismatch")


if __name__ == "__main__":
    unittest.main()
