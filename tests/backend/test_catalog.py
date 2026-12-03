"""Catalog tests: full scan, incremental scan, annotation survival, multi-output.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import hashlib
import inspect
import json
import shutil
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import database, repositories, scanner  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from ComfyUI_Image_Archive.catalog.scanner import scan  # noqa: E402
from tests.fixtures.archive_fixture import (
    build_task,
    build_task_with_outputs,
    ksampler_graph,
    sampling_block,
)


class CatalogTest(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-catalog-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_full_scan_indexes_images_prompts_and_workflows(self) -> None:
        build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111", images=2)
        build_task(self.root, "2026-11-20/100500_bbbb2222-222", "bbbb2222-2222-4222-8222-222222222222")

        stats = scan(self.root, self.db, force=True)

        self.assertEqual(stats["indexed"], 2)
        self.assertEqual(stats["failed"], 0)
        conn = database.connect(self.db)
        try:
            counts = repositories.stats(conn)
            self.assertEqual(counts["archives"], 2)
            self.assertEqual(counts["images"], 3)
            # one prompt pair, shared by both tasks
            self.assertEqual(counts["prompts"], 1)
            # 两个原始快照同名且节点骨架相同：保留两份资产，但只有一个逻辑主项。
            self.assertEqual(counts["workflow_records"], 4)
            self.assertEqual(counts["ui_workflows"], 1)
        finally:
            conn.close()

    def test_incremental_scan_skips_unchanged_and_keeps_annotations(self) -> None:
        build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111")
        scan(self.root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            image_id = conn.execute("SELECT id FROM images LIMIT 1").fetchone()["id"]
            prompt_id = conn.execute("SELECT id FROM prompts LIMIT 1").fetchone()["id"]
            with conn:
                repositories.update_image_annotations(conn, image_id, favorite=True, tags=["keep-me"])
                repositories.update_prompt_annotations(conn, prompt_id, favorite=True)
        finally:
            conn.close()

        second = scan(self.root, self.db, force=False)
        self.assertEqual(second["indexed"], 0)
        self.assertEqual(second["skipped"], 1)

        conn = database.connect(self.db)
        try:
            image = repositories.get_image(conn, image_id)
            self.assertTrue(image["favorite"])
            self.assertEqual(image["tags"], ["keep-me"])
            prompt = repositories.get_prompt(conn, prompt_id)
            self.assertTrue(prompt["favorite"])
        finally:
            conn.close()

    def test_prompt_title_survives_rescan_and_is_searchable(self) -> None:
        build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111")
        scan(self.root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            prompt_id = conn.execute("SELECT id FROM prompts LIMIT 1").fetchone()["id"]
            original = conn.execute("SELECT positive_text, negative_text FROM prompts WHERE id = ?", (prompt_id,)).fetchone()
            self.assertIn("title_touched", inspect.signature(repositories.update_prompt_annotations).parameters)
            with conn:
                updated = repositories.update_prompt_annotations(
                    conn, prompt_id, title="港口废片精选", title_touched=True,
                )
            self.assertEqual(updated["title"], "港口废片精选")
            scan(self.root, self.db, force=True)
            prompt = repositories.get_prompt(conn, prompt_id)
            self.assertEqual(prompt["title"], "港口废片精选")
            self.assertEqual((prompt["positive_text"], prompt["negative_text"]), tuple(original))
            self.assertEqual(repositories.list_prompts(conn, q="废片精选")["total"], 1)
            self.assertEqual(repositories.list_prompts(conn, q="quiet harbour")["total"], 1)
        finally:
            conn.close()

    def test_metadata_source_marks_file_fallback(self) -> None:
        build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111")
        scan(self.root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            image = repositories.get_image(conn, conn.execute("SELECT id FROM images").fetchone()["id"])
            self.assertEqual(image["metadata_source"], "image_file_fallback")
            self.assertEqual(image["seed"], "42")
            self.assertEqual(image["steps"], "20")
            self.assertEqual(image["cfg"], "4.5")
            self.assertEqual(image["field_sources"]["positive"], "image_file_fallback")
        finally:
            conn.close()

    def test_broken_task_is_recorded_without_aborting_the_scan(self) -> None:
        build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111")
        broken = self.root / "2026-11-20/100500_broken"
        broken.mkdir(parents=True)
        (broken / "metadata.json").write_text("{not json", encoding="utf-8")
        (broken / "manifest.json").write_text("{}", encoding="utf-8")

        stats = scan(self.root, self.db, force=True)

        # the good task is indexed, the broken one is recorded as an error row
        self.assertGreaterEqual(stats["failed"], 1)
        conn = database.connect(self.db)
        try:
            rows = conn.execute(
                "SELECT index_status FROM archives WHERE index_status <> 'ok'"
            ).fetchall()
            self.assertEqual(len(rows), 1)
        finally:
            conn.close()

    def test_multi_output_task_links_siblings(self) -> None:
        build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111", images=3)
        scan(self.root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            ids = [row["id"] for row in conn.execute("SELECT id FROM images ORDER BY id")]
            self.assertEqual(len(ids), 3)
            first = repositories.get_image(conn, ids[0])
            self.assertEqual(len(first["siblings"]), 2)
            # prev/next follow the gallery's newest-first order, so the oldest
            # image is the last card: "previous" is the newer sibling.
            self.assertEqual(first["prev_id"], ids[1])
            self.assertIsNone(first["next_id"])
        finally:
            conn.close()

    def test_missing_workflow_marks_unavailable(self) -> None:
        build_task(
            self.root,
            "2026-11-20/100000_aaaa1111-111",
            "aaaa1111-1111-4111-8111-111111111111",
            with_ui_workflow=False,
            with_api_workflow=False,
        )
        scan(self.root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            image = repositories.get_image(conn, conn.execute("SELECT id FROM images").fetchone()["id"])
            # both kinds are still listed, with the reason they cannot be used
            self.assertEqual({item["kind"] for item in image["workflows"]}, {"ui", "api"})
            self.assertTrue(all(item["availability"] == "missing" for item in image["workflows"]))
            self.assertTrue(all(item["workflow_asset_id"] is None for item in image["workflows"]))
            self.assertEqual(repositories.list_workflows(conn)["total"], 0)
        finally:
            conn.close()

    def test_removed_task_is_dropped_on_force_scan(self) -> None:
        task = build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111")
        scan(self.root, self.db, force=True)
        shutil.rmtree(task)
        stats = scan(self.root, self.db, force=True)
        self.assertEqual(stats["removed"], 1)
        conn = database.connect(self.db)
        try:
            self.assertEqual(repositories.stats(conn)["archives"], 0)
        finally:
            conn.close()

    def test_migration_is_idempotent(self) -> None:
        first = migrate(self.db)
        second = migrate(self.db)
        self.assertEqual(first["schema_version"], second["schema_version"])
        self.assertEqual(second["columns_added"], [])

    def test_migration_adds_sampling_json_to_an_old_catalog(self) -> None:
        conn = database.connect(self.db)
        try:
            conn.execute("ALTER TABLE images DROP COLUMN sampling_json")
            conn.commit()
        finally:
            conn.close()

        result = migrate(self.db)

        self.assertIn("images.sampling_json", result["columns_added"])
        conn = database.connect(self.db)
        try:
            columns = {row[1] for row in conn.execute("PRAGMA table_info(images)")}
            self.assertIn("sampling_json", columns)
        finally:
            conn.close()

    def test_upsert_persists_per_image_sampling_json(self) -> None:
        from ComfyUI_Image_Archive.catalog.normalizer import normalize_archive

        task = build_task(self.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111", images=2)
        data = normalize_archive(task, self.root)
        data["images"][0]["sampling"] = {
            "seed": 111, "steps": 20, "cfg": 4.5, "sampler": "euler",
            "scheduler": "normal", "denoise": 1.0,
            "source": "image_prompt_graph", "status": "complete",
            "node_ids": ["3"], "missing_fields": [], "stages": [{"index": 0, "node_id": "3"}],
        }
        data["images"][1]["sampling"] = {
            "seed": 222, "steps": 28, "cfg": 6.0, "sampler": "heun",
            "scheduler": "karras", "denoise": 1.0,
            "source": "history_api_graph", "status": "complete",
            "node_ids": ["4"], "missing_fields": [], "stages": [],
        }

        conn = database.connect(self.db)
        try:
            repositories.upsert_archive(conn, data)
            conn.commit()
            images = repositories.list_images(conn)["items"]
            by_seed = {image["sampling"]["seed"]: image for image in images}
            self.assertEqual(by_seed[111]["sampling"]["steps"], 20)
            self.assertEqual(by_seed[222]["sampling"]["sampler"], "heun")
            self.assertEqual(by_seed[222]["sampling"]["source"], "history_api_graph")
            detail = repositories.get_image(conn, by_seed[111]["id"])
            self.assertEqual(detail["sampling"]["seed"], 111)
            self.assertEqual(detail["sampling"]["stages"][0]["node_id"], "3")
        finally:
            conn.close()


class SamplingNormalizationTest(unittest.TestCase):
    """Per-image sampling priority: metadata.json → universal → image → graph → API."""

    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-sampling-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def index(self) -> list[dict]:
        scan(self.root, self.db, force=True)
        conn = database.connect(self.db)
        try:
            return repositories.list_images(conn, page_size=100)["items"]
        finally:
            conn.close()

    def test_metadata_sampling_block_wins_over_the_embedded_graph(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_aaaa", "aaaa",
            [{"name": "a.png", "graph": ksampler_graph(42), "sampling": sampling_block(111)}],
        )

        image = self.index()[0]

        self.assertEqual(image["seed"], "111")
        self.assertEqual(image["sampling"]["source"], "image_prompt_graph")
        self.assertEqual(image["sampling"]["status"], "complete")

    def test_universal_metadata_is_used_when_the_output_has_no_sampling_block(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_bbbb", "bbbb", [{"name": "b.png"}],
        )
        (task / "universal_metadata.json").write_text(json.dumps([{
            "output": "outputs/b.png",
            "metadata": {"parameters": "a cat\nSteps: 30, Sampler: dpmpp_2m, CFG scale: 7.5, Seed: 5"},
        }]), encoding="utf-8")

        image = self.index()[0]

        self.assertEqual(image["seed"], "5")
        self.assertEqual(image["steps"], "30")
        self.assertEqual(image["sampling"]["source"], "image_universal_metadata")

    def test_workflow_api_graph_backfills_through_the_output_node_id(self) -> None:
        api_graph = {
            "1": ksampler_graph(111)["3"],
            "2": ksampler_graph(222, steps=28, sampler="heun")["3"],
            "18": {"class_type": "VAEDecode", "inputs": {"samples": ["1", 0]}},
            "19": {"class_type": "VAEDecode", "inputs": {"samples": ["2", 0]}},
            "20": {"class_type": "SaveImage", "inputs": {"images": ["18", 0]}},
            "21": {"class_type": "SaveImage", "inputs": {"images": ["19", 0]}},
        }
        build_task_with_outputs(
            self.root, "2026-11-20/100000_cccc", "cccc",
            [{"name": "c.png", "node_id": "20"}, {"name": "d.png", "node_id": "21"}],
            api_graph=api_graph,
        )

        images = self.index()
        by_name = {image["filename"]: image for image in images}

        self.assertEqual(by_name["c.png"]["seed"], "111")
        self.assertEqual(by_name["d.png"]["seed"], "222")
        self.assertEqual(by_name["d.png"]["sampling"]["source"], "history_api_graph")
        self.assertEqual(by_name["d.png"]["sampling"]["fields"]["seed"], "history_api_graph")

    def test_workflow_api_graph_is_matched_by_filename_prefix(self) -> None:
        api_graph = {
            "1": ksampler_graph(111)["3"],
            "2": ksampler_graph(222, steps=28)["3"],
            "18": {"class_type": "VAEDecode", "inputs": {"samples": ["1", 0]}},
            "19": {"class_type": "VAEDecode", "inputs": {"samples": ["2", 0]}},
            "20": {"class_type": "SaveImage", "inputs": {"images": ["18", 0], "filename_prefix": "outA"}},
            "21": {"class_type": "SaveImage", "inputs": {"images": ["19", 0], "filename_prefix": "outB"}},
        }
        build_task_with_outputs(
            self.root, "2026-11-20/100000_jjjj", "jjjj",
            [{"name": "outA_00001_.png"}, {"name": "outB_00001_.png"}],
            api_graph=api_graph,
        )

        by_name = {image["filename"]: image for image in self.index()}

        self.assertEqual(by_name["outA_00001_.png"]["seed"], "111")
        self.assertEqual(by_name["outB_00001_.png"]["seed"], "222")
        self.assertEqual(by_name["outB_00001_.png"]["sampling"]["node_id_source"], "filename_prefix")

    def test_duplicate_filename_prefix_stays_ambiguous(self) -> None:
        api_graph = {
            "1": ksampler_graph(111)["3"],
            "2": ksampler_graph(222)["3"],
            "20": {"class_type": "SaveImage", "inputs": {"images": ["1", 0], "filename_prefix": "out"}},
            "21": {"class_type": "SaveImage", "inputs": {"images": ["2", 0], "filename_prefix": "out"}},
        }
        build_task_with_outputs(
            self.root, "2026-11-20/100000_kkkk", "kkkk",
            [{"name": "out_00001_.png"}],
            api_graph=api_graph,
        )

        image = self.index()[0]

        self.assertIsNone(image["seed"])
        self.assertEqual(image["sampling"]["status"], "ambiguous")

    def test_task_level_parameters_are_not_copied_to_every_output(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_dddd", "dddd",
            [{"name": "e.png"}, {"name": "f.png"}],
            task_parameters={"Seed": "9", "Steps": "30", "Sampler": "euler"},
        )

        for image in self.index():
            self.assertIsNone(image["seed"])
            self.assertEqual(image["sampling"]["status"], "unavailable")

    def test_task_level_parameters_apply_to_a_single_output(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_eeee", "eeee", [{"name": "g.png"}],
            task_parameters={"Seed": "9", "Steps": "30"},
        )

        image = self.index()[0]

        self.assertEqual(image["seed"], "9")
        self.assertEqual(image["sampling"]["source"], "task_universal_fallback")
        self.assertEqual(image["sampling"]["fields"]["seed"], "task_universal_fallback")

    def test_field_sources_record_the_origin_of_each_field(self) -> None:
        task = build_task_with_outputs(
            self.root, "2026-11-20/100000_ffff", "ffff",
            [{"name": "h.png", "graph": ksampler_graph(42, steps=20)}],
        )
        (task / "universal_metadata.json").write_text(json.dumps([{
            "output": "outputs/h.png", "metadata": {"Seed": 5},
        }]), encoding="utf-8")

        image = self.index()[0]
        conn = database.connect(self.db)
        try:
            detail = repositories.get_image(conn, image["id"])
        finally:
            conn.close()

        self.assertEqual(detail["seed"], "5")
        self.assertEqual(detail["steps"], "20")
        self.assertEqual(detail["field_sources"]["seed"], "image_universal_metadata")
        self.assertEqual(detail["field_sources"]["steps"], "image_prompt_graph")

    def test_unreadable_sampling_block_does_not_break_the_task(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_gggg", "gggg",
            [{"name": "i.png", "graph": ksampler_graph(7), "sampling": "not-an-object"}],
        )

        image = self.index()[0]

        self.assertEqual(image["seed"], "7")
        self.assertEqual(image["sampling"]["source"], "image_prompt_graph")

    def test_force_rescan_keeps_sampling_parameters(self) -> None:
        build_task_with_outputs(
            self.root, "2026-11-20/100000_hhhh", "hhhh",
            [{"name": "j.png", "sampling": sampling_block(321)}],
        )
        first = self.index()
        second = self.index()

        self.assertEqual(first[0]["seed"], "321")
        self.assertEqual(second[0]["seed"], "321")
        self.assertEqual(second[0]["sampling"]["steps"], 20)

    def test_image_detail_exposes_the_output_node_id(self) -> None:
        api_graph = {
            "7": ksampler_graph(5150)["3"],
            "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0]}},
            "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": "nodecheck"}},
        }
        build_task_with_outputs(
            self.root, "2026-11-20/100000_llll", "llll",
            [{"name": "nodecheck_00001_.png", "node_id": "9"}],
            api_graph=api_graph,
        )

        image = self.index()[0]
        conn = database.connect(self.db)
        try:
            detail = repositories.get_image(conn, image["id"])
        finally:
            conn.close()

        self.assertEqual(detail["output_node_id"], "9")

    def test_normalizer_version_change_forces_a_reparse(self) -> None:
        build_task(self.root, "2026-11-20/100000_iiii", "iiii")
        first = scan(self.root, self.db, force=True)
        second = scan(self.root, self.db, force=False)
        self.assertEqual(first["indexed"], 1)
        self.assertEqual(second["skipped"], 1)

        original = scanner.NORMALIZER_VERSION
        scanner.NORMALIZER_VERSION = original + "-test"
        try:
            third = scan(self.root, self.db, force=False)
            fourth = scan(self.root, self.db, force=False)
        finally:
            scanner.NORMALIZER_VERSION = original

        self.assertEqual(third["indexed"], 1)
        self.assertEqual(third["normalizer_version"], original + "-test")
        self.assertEqual(fourth["skipped"], 1)


class PathContainmentTest(unittest.TestCase):
    """The runtime resolves archive-relative paths; escapes must be rejected."""

    def setUp(self) -> None:
        from ComfyUI_Image_Archive import plugin_runtime

        self.root = Path(tempfile.mkdtemp(prefix="ia-paths-"))
        (self.root / "2026-11-20").mkdir()
        (self.root / "2026-11-20" / "ok.png").write_bytes(b"x")
        self.runtime = plugin_runtime.PluginRuntime()
        self.runtime.archive_root = self.root
        self.runtime.config = {"server_url": ""}

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_inside_root_resolves(self) -> None:
        self.assertIsNotNone(self.runtime.resolve_archive_path("2026-11-20/ok.png"))

    def test_traversal_is_rejected(self) -> None:
        self.assertIsNone(self.runtime.resolve_archive_path("../outside.png"))
        self.assertIsNone(self.runtime.resolve_archive_path("2026-11-20/../../outside.png"))

    def test_absolute_path_is_rejected(self) -> None:
        self.assertIsNone(self.runtime.resolve_archive_path("C:/Windows/win.ini"))
        self.assertIsNone(self.runtime.resolve_archive_path("/etc/passwd"))

    def test_symlink_escape_is_rejected(self) -> None:
        outside = Path(tempfile.mkdtemp(prefix="ia-outside-"))
        try:
            target = outside / "secret.txt"
            target.write_text("secret", encoding="utf-8")
            link = self.root / "link.txt"
            try:
                link.symlink_to(target)
            except (OSError, NotImplementedError):
                self.skipTest("当前环境无法创建符号链接")
            self.assertIsNone(self.runtime.resolve_archive_path("link.txt"))
        finally:
            shutil.rmtree(outside, ignore_errors=True)

    def test_missing_file_returns_none(self) -> None:
        self.assertIsNone(self.runtime.resolve_archive_path("2026-11-20/nope.png"))
        self.assertIsNone(self.runtime.resolve_archive_path(""))

    def test_read_archive_json_rejects_oversized_file(self) -> None:
        big = self.root / "2026-11-20" / "big.json"
        big.write_text(json.dumps({"data": "x" * 4096}), encoding="utf-8")
        self.assertIsNone(self.runtime.read_archive_json("2026-11-20/big.json", limit_bytes=100))
        self.assertEqual(self.runtime.read_archive_json("2026-11-20/big.json", limit_bytes=1 << 20), {"data": "x" * 4096})

    def test_read_archive_json_survives_bad_json(self) -> None:
        bad = self.root / "2026-11-20" / "bad.json"
        bad.write_text("{oops", encoding="utf-8")
        self.assertIsNone(self.runtime.read_archive_json("2026-11-20/bad.json"))


if __name__ == "__main__":
    unittest.main()
