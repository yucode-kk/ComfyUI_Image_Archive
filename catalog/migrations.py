"""Catalog schema migrations.

The catalog is rebuildable, so migrations only ever add columns or tables; user
annotations are never dropped. ``meta.schema_version`` records what ran.
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

from .database import SCHEMA_VERSION, connect, fts_available, init_db

# Columns added after the first release; init_db already creates them for new
# databases, these ALTERs keep an existing catalog usable.
ADDED_COLUMNS = (
    ("images", "sources_json", "TEXT"),
    ("images", "sampling_json", "TEXT"),
    ("images", "thumb_relpath", "TEXT"),
    ("prompts", "image_count", "INTEGER NOT NULL DEFAULT 0"),
    ("prompts", "title", "TEXT"),
    ("workflows", "original_name", "TEXT"),
    ("workflows", "alias", "TEXT"),
    ("deletion_items", "fingerprint_json", "TEXT"),
    ("workflow_assets", "canonical_relpath", "TEXT"),
    ("images", "workflow_run_id", "INTEGER REFERENCES workflow_runs(id) ON DELETE SET NULL"),
    ("workflow_assets", "workflow_id", "INTEGER REFERENCES workflows(id) ON DELETE SET NULL"),
    ("workflow_assets", "version_no", "INTEGER"),
    ("workflow_assets", "normalized_hash", "TEXT"),
)


def _columns(conn: sqlite3.Connection, table: str) -> set[str]:
    try:
        return {row[1] for row in conn.execute(f"PRAGMA table_info({table})")}
    except sqlite3.DatabaseError:
        return set()


def migrate(db_path: Path) -> dict:
    init_db(db_path)
    conn = connect(db_path)
    added: list[str] = []
    try:
        pending = [
            (table, column, ddl)
            for table, column, ddl in ADDED_COLUMNS
            if column not in _columns(conn, table)
        ]
        if pending:
            from .backup import backup_catalog

            backup_catalog(db_path, db_path.parent / "backups", "pre_migration")
        for table, column, ddl in ADDED_COLUMNS:
            existing = _columns(conn, table)
            if not existing:
                continue
            if column not in existing:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")
                added.append(f"{table}.{column}")
        # 依赖新增列的索引只能在列补上之后建；新库走 init_db 时这些列已存在，
        # 这里用 IF NOT EXISTS 兜底旧库升级场景。
        conn.execute("CREATE INDEX IF NOT EXISTS images_run ON images(workflow_run_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS workflow_assets_workflow ON workflow_assets(workflow_id)")
        conn.execute(
            "INSERT INTO meta(key, value) VALUES('schema_version', ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (str(SCHEMA_VERSION),),
        )
        conn.commit()
        row = conn.execute("SELECT value FROM meta WHERE key = 'schema_version'").fetchone()
        return {
            "path": str(db_path),
            "schema_version": int(row["value"]) if row else SCHEMA_VERSION,
            "fts": fts_available(conn),
            "columns_added": added,
        }
    finally:
        conn.close()
