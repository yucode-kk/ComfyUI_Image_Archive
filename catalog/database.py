"""SQLite catalog for the archive UI.

The catalog is a rebuildable index over the archive directories. It is
deliberately separate from ``archiver_state.sqlite3``, which stays owned by the
archive engine, and it never stores anything that cannot be regenerated except
the user annotations (favorites, tags, folders).
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

SCHEMA_VERSION = 10

SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT
);

CREATE TABLE IF NOT EXISTS archives (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id TEXT NOT NULL UNIQUE,
    archive_relpath TEXT NOT NULL UNIQUE,
    created_at TEXT,
    archived_at TEXT,
    schema_version INTEGER,
    manifest_mtime_ns INTEGER,
    manifest_size INTEGER,
    indexed_at TEXT,
    index_status TEXT NOT NULL DEFAULT 'ok',
    index_error TEXT
);

CREATE TABLE IF NOT EXISTS images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    archive_id INTEGER NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
    image_relpath TEXT NOT NULL UNIQUE,
    filename TEXT NOT NULL,
    format TEXT,
    width INTEGER,
    height INTEGER,
    size_bytes INTEGER,
    sha256 TEXT,
    positive_prompt TEXT,
    negative_prompt TEXT,
    seed TEXT,
    sampler TEXT,
    scheduler TEXT,
    steps TEXT,
    cfg TEXT,
    denoise TEXT,
    metadata_source TEXT NOT NULL DEFAULT 'unknown',
    sources_json TEXT,
    sampling_json TEXT,
    thumb_relpath TEXT,
    output_node_id TEXT,
    output_subfolder TEXT,
    created_at TEXT,
    favorite INTEGER NOT NULL DEFAULT 0,
    folder_id INTEGER REFERENCES folders(id) ON DELETE SET NULL,
    workflow_run_id INTEGER REFERENCES workflow_runs(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS images_archive ON images(archive_id);
CREATE INDEX IF NOT EXISTS images_created ON images(created_at DESC);
CREATE INDEX IF NOT EXISTS images_filename ON images(filename);

CREATE TABLE IF NOT EXISTS workflows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    identity_key TEXT NOT NULL UNIQUE,
    display_name TEXT,
    original_name TEXT,
    alias TEXT,
    name_source TEXT,
    name_captured_at TEXT,
    created_at TEXT,
    updated_at TEXT
);
CREATE INDEX IF NOT EXISTS workflows_identity ON workflows(identity_key);

CREATE TABLE IF NOT EXISTS workflow_assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL CHECK (kind IN ('ui', 'api')),
    content_hash TEXT NOT NULL,
    name TEXT,
    node_count INTEGER,
    node_types_json TEXT,
    availability TEXT NOT NULL,
    canonical_archive_id INTEGER REFERENCES archives(id) ON DELETE SET NULL,
    canonical_relpath TEXT,
    created_at TEXT,
    workflow_id INTEGER REFERENCES workflows(id) ON DELETE SET NULL,
    version_no INTEGER,
    normalized_hash TEXT,
    UNIQUE (kind, content_hash)
);

CREATE TABLE IF NOT EXISTS archive_workflows (
    archive_id INTEGER NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('ui', 'api')),
    workflow_asset_id INTEGER REFERENCES workflow_assets(id) ON DELETE SET NULL,
    source_relpath TEXT,
    availability TEXT NOT NULL,
    detail TEXT,
    PRIMARY KEY (archive_id, kind)
);

CREATE TABLE IF NOT EXISTS prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_hash TEXT NOT NULL UNIQUE,
    positive_text TEXT NOT NULL DEFAULT '',
    negative_text TEXT NOT NULL DEFAULT '',
    favorite INTEGER NOT NULL DEFAULT 0,
    title TEXT,
    first_seen_at TEXT,
    last_used_at TEXT,
    usage_count INTEGER NOT NULL DEFAULT 0,
    image_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS image_prompts (
    image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
    prompt_row_id INTEGER NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
    PRIMARY KEY (image_id, prompt_row_id)
);
CREATE INDEX IF NOT EXISTS image_prompts_prompt ON image_prompts(prompt_row_id);

CREATE TABLE IF NOT EXISTS models (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT,
    category TEXT,
    name TEXT NOT NULL,
    sha256 TEXT,
    hash_status TEXT,
    file_path TEXT,
    size_bytes INTEGER,
    UNIQUE (role, name, sha256)
);
CREATE INDEX IF NOT EXISTS models_name ON models(name);

CREATE TABLE IF NOT EXISTS image_models (
    image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
    model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
    PRIMARY KEY (image_id, model_id)
);

CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    archive_id INTEGER NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
    name TEXT,
    role TEXT,
    archive_path TEXT,
    size_bytes INTEGER,
    sha256 TEXT,
    status TEXT,
    detail TEXT,
    UNIQUE (archive_id, name, role)
);

CREATE TABLE IF NOT EXISTS folders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS image_tags (
    image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (image_id, tag_id)
);

CREATE TABLE IF NOT EXISTS index_state (
    key TEXT PRIMARY KEY,
    value TEXT
);

CREATE TABLE IF NOT EXISTS backup_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    path TEXT NOT NULL,
    sha256 TEXT,
    integrity_ok INTEGER,
    size_bytes INTEGER,
    created_at TEXT,
    retained INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS workflow_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id TEXT NOT NULL UNIQUE,
    workflow_id INTEGER,
    workflow_version_id INTEGER REFERENCES workflow_assets(id) ON DELETE SET NULL,
    name_snapshot TEXT,
    name_source TEXT,
    name_captured_at TEXT,
    submitted_at TEXT,
    started_at TEXT,
    finished_at TEXT,
    status TEXT NOT NULL DEFAULT 'queued',
    params_json TEXT,
    failure_reason TEXT,
    image_count INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS workflow_runs_status ON workflow_runs(status);

CREATE TABLE IF NOT EXISTS run_temp_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id TEXT NOT NULL,
    workflow_run_id INTEGER REFERENCES workflow_runs(id) ON DELETE CASCADE,
    file_type TEXT NOT NULL,
    filename TEXT,
    subfolder TEXT,
    node_id TEXT,
    output_key TEXT,
    output_index INTEGER,
    sha256 TEXT,
    image_id INTEGER REFERENCES images(id) ON DELETE SET NULL,
    link_evidence TEXT,
    created_at TEXT
);
CREATE INDEX IF NOT EXISTS run_temp_files_run ON run_temp_files(workflow_run_id);

CREATE TABLE IF NOT EXISTS metadata_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
    field TEXT NOT NULL,
    auto_value TEXT,
    evidence_json TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewer TEXT,
    before_value TEXT,
    after_value TEXT,
    review_reason TEXT,
    created_at TEXT,
    reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS metadata_reviews_status ON metadata_reviews(status);
CREATE INDEX IF NOT EXISTS metadata_reviews_image ON metadata_reviews(image_id);

CREATE TABLE IF NOT EXISTS sampling_overrides (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
    field TEXT NOT NULL,
    value TEXT,
    source TEXT NOT NULL,
    locked INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT,
    UNIQUE(image_id, field)
);

CREATE TABLE IF NOT EXISTS deletion_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    status TEXT NOT NULL,
    scope TEXT NOT NULL,
    total_items INTEGER NOT NULL DEFAULT 0,
    success_count INTEGER NOT NULL DEFAULT 0,
    skipped_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT,
    started_at TEXT,
    finished_at TEXT
);

CREATE TABLE IF NOT EXISTS deletion_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL REFERENCES deletion_jobs(id) ON DELETE CASCADE,
    image_id INTEGER REFERENCES images(id) ON DELETE SET NULL,
    image_relpath TEXT,
    kind TEXT NOT NULL,
    target_path TEXT,
    fingerprint_ok INTEGER,
    fingerprint_json TEXT,
    result TEXT,
    reason TEXT,
    attempted_at TEXT
);
CREATE INDEX IF NOT EXISTS deletion_items_job ON deletion_items(job_id);
"""


def connect(db_path: Path) -> sqlite3.Connection:
    db_path = Path(db_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.execute("PRAGMA busy_timeout=5000")
    return conn


def fts_available(conn: sqlite3.Connection) -> bool:
    try:
        conn.execute("CREATE VIRTUAL TABLE IF NOT EXISTS search_fts USING fts5(kind, ref_id UNINDEXED, text)")
        return True
    except sqlite3.OperationalError:
        return False


def init_db(db_path: Path) -> None:
    conn = connect(db_path)
    try:
        conn.executescript(SCHEMA)
        conn.execute(
            "INSERT INTO meta(key, value) VALUES('schema_version', ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (str(SCHEMA_VERSION),),
        )
        fts_available(conn)
        conn.commit()
    finally:
        conn.close()
