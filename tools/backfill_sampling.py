#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Backfill per-image sampling parameters for every archived task.

Usage (from the plugin directory):
    python tools/backfill_sampling.py                # use plugin_config.json
    python tools/backfill_sampling.py --dry-run      # report only, write nothing
    python tools/backfill_sampling.py --archive-root E:/ComfyUI_Archive

Only missing ``sampling_parameters`` blocks are added to ``metadata.json``;
existing values are never overwritten and the original images are not touched.
The catalog is re-indexed once at the end unless ``--no-index`` is given.
"""
from __future__ import annotations

import argparse
import json
import logging
import os
import sys
from pathlib import Path

PLUGIN_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PLUGIN_ROOT.parent))
# Importing the package runs its ComfyUI registration hook; outside ComfyUI
# that only logs a disabled-plugin notice, which is noise for a CLI run.
logging.disable(logging.CRITICAL)

from ComfyUI_Image_Archive.archive_engine.archiver import load_config  # noqa: E402
from ComfyUI_Image_Archive.catalog.backfill import backfill_sampling  # noqa: E402

PLUGIN_CONFIG_ENV = "COMFYUI_IMAGE_ARCHIVE_PLUGIN_CONFIG"
ARCHIVE_CONFIG_ENV = "COMFYUI_IMAGE_ARCHIVE_CONFIG"


def _plugin_config_path() -> Path | None:
    override = os.environ.get(PLUGIN_CONFIG_ENV)
    candidates = [Path(override)] if override else []
    candidates.append(PLUGIN_ROOT / "plugin_config.json")
    candidates.append(PLUGIN_ROOT.parent.parent / "ComfyUI_Archive_Tools_v2" / "plugin_config.json")
    return next((path for path in candidates if path.is_file()), None)


def resolve_archive_root(explicit: str | None) -> Path:
    if explicit:
        return Path(explicit).expanduser().resolve()
    plugin_config_path = _plugin_config_path()
    if plugin_config_path is None:
        raise SystemExit("找不到 plugin_config.json，请用 --archive-root 指定归档目录")
    plugin_config = json.loads(plugin_config_path.read_text(encoding="utf-8"))
    archive_config = os.environ.get(ARCHIVE_CONFIG_ENV) or plugin_config.get("archive_config_path")
    if not archive_config:
        raise SystemExit("plugin_config.json 缺少 archive_config_path，请用 --archive-root 指定归档目录")
    path = Path(os.path.expandvars(os.path.expanduser(str(archive_config))))
    # Relative archive_config_path is resolved against the ComfyUI root first
    # (folder_paths.base_path at runtime), then the plugin directory.
    comfy_root = PLUGIN_ROOT.parent.parent
    tries = [path] if path.is_absolute() else [
        comfy_root / path, plugin_config_path.parent / path, PLUGIN_ROOT.parent / path,
    ]
    resolved = next((item for item in tries if item.is_file()), None)
    if resolved is None:
        raise SystemExit(f"归档配置文件不存在：{path}，请用 --archive-root 指定归档目录")
    return Path(load_config(resolved)["archive_root"])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="为历史归档回填逐图片采样参数")
    parser.add_argument("--archive-root", help="归档根目录；默认读取插件配置")
    parser.add_argument("--db", help="Catalog SQLite 路径；默认 <归档根>/.image_archive/catalog.sqlite3")
    parser.add_argument("--dry-run", action="store_true", help="只统计，不写 metadata.json 也不重建索引")
    parser.add_argument("--no-index", action="store_true", help="写回后不重建 Catalog 索引")
    parser.add_argument("--json", action="store_true", help="输出完整 JSON 结果")
    args = parser.parse_args(argv)

    archive_root = resolve_archive_root(args.archive_root)
    if not archive_root.is_dir():
        raise SystemExit(f"归档根目录不存在：{archive_root}")

    result = backfill_sampling(
        archive_root,
        db_path=Path(args.db) if args.db else None,
        write_metadata=not args.dry_run,
        index=not (args.dry_run or args.no_index),
    )
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0 if result["failed"] == 0 else 1

    print(f"归档目录：{result['archive_root']}")
    print(f"任务：{result['tasks']}｜成功 {result['success']}｜部分 {result['partial']}"
          f"｜跳过 {result['skipped']}｜失败 {result['failed']}")
    print(f"补写逐图片参数：{result['images_updated']} 张｜耗时 {result['duration']}s")
    scan = result.get("index")
    if isinstance(scan, dict):
        print(f"索引：重解析 {scan.get('indexed', 0)}｜跳过 {scan.get('skipped', 0)}"
              f"｜图片 {scan.get('images', 0)}｜失败 {scan.get('failed', 0)}")
    for error in result["errors"][:10]:
        print(f"  失败：{error['archive']}｜{error['error']}")
    if len(result["errors"]) > 10:
        print(f"  ……另有 {len(result['errors']) - 10} 个失败任务")
    return 0 if result["failed"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
