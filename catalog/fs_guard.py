"""Filesystem guard: path containment and fingerprint verification.

Every destructive read/write outside the scanner goes through these helpers, so
a path escape, a symlink hop or a fingerprint mismatch can never touch a file
outside the configured roots.
"""
from __future__ import annotations

import hashlib
from pathlib import Path


def assert_within(root: Path, relpath: str | None) -> Path | None:
    """Resolve ``relpath`` under ``root``; return the file path or None.

    Rejects ``..`` segments, drive escapes, absolute paths and symlink hops
    that leave the root. Only an existing regular file is returned.
    """
    if not root or not relpath:
        return None
    rel = str(relpath).replace("\\", "/").lstrip("/")
    if not rel or ".." in rel.split("/") or ":" in rel.split("/")[0]:
        return None
    try:
        root_resolved = Path(root).resolve()
        candidate = (root_resolved / rel).resolve(strict=True)
    except (OSError, RuntimeError):
        return None
    if candidate != root_resolved and root_resolved not in candidate.parents:
        return None
    return candidate if candidate.is_file() else None


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_fingerprint(path: Path, sha256: str | None = None,
                       size: int | None = None, mtime_ns: int | None = None) -> str:
    """Verify a file matches a strong hash or, failing that, size+mtime.

    Returns ``ok`` / ``mismatch`` / ``weak_mismatch`` / ``missing``. A strong
    hash wins; size+mtime is the weaker fallback used only when no hash exists.
    """
    try:
        stat = path.stat()
    except OSError:
        return "missing"
    if sha256:
        return "ok" if _sha256(path) == sha256 else "mismatch"
    if size is not None and mtime_ns is not None:
        if stat.st_size == size and stat.st_mtime_ns == mtime_ns:
            return "ok"
        return "weak_mismatch"
    return "ok"
