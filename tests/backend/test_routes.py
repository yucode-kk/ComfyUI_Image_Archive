"""Route tests driven through a real aiohttp app, no ComfyUI process needed.

The plugin's routes hang off ``PromptServer.instance.routes``; here we register
the same handlers on a throwaway ``RouteTableDef`` and drive them with
``aiohttp.test_utils.TestClient``, which catches the class of bugs that only
show up when the handler actually runs (ambiguous SQL columns, regex routes,
cross-origin writes).
"""
from __future__ import annotations

import asyncio
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive import plugin_runtime  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from ComfyUI_Image_Archive.catalog.scanner import scan  # noqa: E402
from ComfyUI_Image_Archive.routes import register_all  # noqa: E402
from tests.fixtures.archive_fixture import build_task  # noqa: E402

PREFIX = "/image-archive/api/v1"


class RouteTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.root = Path(tempfile.mkdtemp(prefix="ia-routes-"))
        cls.db = cls.root / ".image_archive" / "catalog.sqlite3"
        build_task(cls.root, "2026-11-20/100000_aaaa1111-111", "aaaa1111-1111-4111-8111-111111111111", images=2)
        build_task(cls.root, "2026-11-20/100500_bbbb2222-222", "bbbb2222-2222-4222-8222-222222222222",
                   positive="a second prompt entirely", with_ui_workflow=False)
        migrate(cls.db)
        scan(cls.root, cls.db, force=True)

        runtime = plugin_runtime.get_runtime()
        runtime.archive_root = cls.root
        runtime.db_path = cls.db
        runtime.config = {"server_url": "http://127.0.0.1:1"}
        runtime.comfy_base = cls.root
        runtime._started = True
        runtime.catalog_error = None
        runtime.fetch_history_ids = lambda limit=200: {
            "ok": True,
            "error": None,
            "prompt_ids": ["aaaa1111-1111-4111-8111-111111111111", "cccc3333-3333-4333-8333-333333333333"],
        }

        cls.table = web.RouteTableDef()
        register_all(cls.table)
        app = web.Application()
        app.add_routes(cls.table)
        cls.loop = asyncio.new_event_loop()
        cls.client = TestClient(TestServer(app), loop=cls.loop)
        cls.loop.run_until_complete(cls.client.start_server())

    @classmethod
    def tearDownClass(cls) -> None:
        cls.loop.run_until_complete(cls.client.close())
        cls.loop.close()
        shutil.rmtree(cls.root, ignore_errors=True)

    def get(self, path: str, **kwargs):
        return self.loop.run_until_complete(self.client.get(PREFIX + path, **kwargs))

    def request(self, method: str, path: str, **kwargs):
        return self.loop.run_until_complete(self.client.request(method, PREFIX + path, **kwargs))

    def json_of(self, response):
        return self.loop.run_until_complete(response.json())

    # ------------------------------------------------------------------ reads

    def test_health_reports_config_state(self) -> None:
        response = self.get("/health")
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertIn("config_ok", body)
        self.assertIn("archiver", body)

    def test_dashboard_summary_counts_are_separated(self) -> None:
        body = self.json_of(self.get("/dashboard/summary"))
        overview = body["overview"]
        self.assertEqual(overview["archives"], 2)
        self.assertEqual(overview["images"], 3)
        # records include the missing-kind rows; assets only count usable UI ones
        self.assertEqual(overview["workflow_records"], 4)
        self.assertEqual(overview["ui_workflows"], 1)
        self.assertIn("recent_workflows", body)
        self.assertIn("favorite_prompts", body)
        self.assertIn("recent_images", body)

    def test_coverage_flags_unarchived_history(self) -> None:
        body = self.json_of(self.get("/dashboard/coverage"))
        self.assertTrue(body["available"])
        self.assertEqual(body["history_total"], 2)
        self.assertEqual(body["unarchived_count"], 1)
        self.assertEqual(body["unarchived"], ["cccc3333-3333-4333-8333-333333333333"])

    def test_coverage_says_cannot_check_when_comfy_is_offline(self) -> None:
        runtime = plugin_runtime.get_runtime()
        original = runtime.fetch_history_ids
        runtime.fetch_history_ids = lambda limit=200: {"ok": False, "error": "connection refused", "prompt_ids": []}
        try:
            body = self.json_of(self.get("/dashboard/coverage"))
            self.assertFalse(body["available"])
            self.assertIsNone(body["history_total"])
            self.assertIsNone(body["unarchived_count"])
            self.assertIn("暂不可核对", body["note"])
        finally:
            runtime.fetch_history_ids = original

    def test_images_pagination_is_clamped(self) -> None:
        body = self.json_of(self.get("/images?page_size=500"))
        self.assertEqual(body["page_size"], 100)
        body = self.json_of(self.get("/images"))
        self.assertEqual(body["page_size"], 60)

    def test_image_ids_follow_filters_and_order(self) -> None:
        body = self.json_of(self.get("/images/ids?sort=id&order=asc"))
        self.assertEqual(body["total"], 3)
        self.assertEqual(body["ids"], sorted(body["ids"]))
        filtered = self.json_of(self.get("/images/ids?q=harbour&sort=id&order=asc"))
        self.assertEqual(filtered["total"], 2)

    def test_image_detail_includes_sources_and_paths(self) -> None:
        listing = self.json_of(self.get("/images"))
        image_id = listing["items"][0]["id"]
        body = self.json_of(self.get(f"/images/{image_id}"))
        self.assertIn("field_sources", body)
        self.assertIn("archive_relpath", body)
        self.assertIn("models", body)
        self.assertIn("workflows", body)

    def test_image_detail_404(self) -> None:
        self.assertEqual(self.get("/images/999999").status, 404)

    def test_thumbnail_and_original_are_served_with_nosniff(self) -> None:
        image_id = self.json_of(self.get("/images"))["items"][0]["id"]
        thumb = self.get(f"/images/{image_id}/thumbnail")
        self.assertEqual(thumb.status, 200)
        self.assertEqual(thumb.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(thumb.headers["Content-Type"], "image/webp")
        self.loop.run_until_complete(thumb.release())
        original = self.get(f"/images/{image_id}/file")
        self.assertEqual(original.status, 200)
        self.assertEqual(original.headers["Content-Type"], "image/png")
        self.loop.run_until_complete(original.release())

    def test_search_requires_a_query(self) -> None:
        self.assertEqual(self.get("/search").status, 400)
        body = self.json_of(self.get("/search?q=harbour"))
        self.assertEqual(body["query"], "harbour")
        self.assertTrue(body["images"])

    def test_filters_expose_only_real_dimensions(self) -> None:
        body = self.json_of(self.get("/images/filters"))
        self.assertEqual(set(body), {"samplers", "models", "tags", "folders", "metadata_sources"})

    # ----------------------------------------------------------------- writes

    def test_annotations_round_trip(self) -> None:
        image_id = self.json_of(self.get("/images"))["items"][0]["id"]
        response = self.request("PATCH", f"/images/{image_id}/annotations",
                                json={"favorite": True, "tags": ["route-tag"], "tags_mode": "replace"})
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertTrue(body["favorite"])
        self.assertEqual(body["tags"], ["route-tag"])

    def test_batch_rejects_too_many_ids(self) -> None:
        response = self.request("PATCH", "/images/annotations/batch", json={"ids": list(range(1, 502))})
        self.assertEqual(response.status, 400)
        self.assertEqual(self.json_of(response)["error"]["code"], "too_many_ids")

    def test_cross_origin_write_is_refused(self) -> None:
        image_id = self.json_of(self.get("/images"))["items"][0]["id"]
        response = self.request("PATCH", f"/images/{image_id}/annotations",
                                json={"favorite": True}, headers={"Origin": "https://evil.example"})
        self.assertEqual(response.status, 403)
        self.assertEqual(self.json_of(response)["error"]["code"], "forbidden_origin")

    def test_reindex_is_accepted(self) -> None:
        runtime = plugin_runtime.get_runtime()
        runtime.request_scan = lambda force=False: {"accepted": True, "force": force, "scanning": False}
        response = self.request("POST", "/admin/reindex", json={"force": False})
        self.assertEqual(response.status, 202)

    # -------------------------------------------------------------- workflows

    def test_workflow_list_and_files(self) -> None:
        listing = self.json_of(self.get("/workflows"))
        self.assertEqual(listing["total"], 1)
        item = listing["items"][0]
        self.assertIn("default_version_id", item)
        self.assertIn("version_count", item)
        self.assertIn("cover_image_id", item)
        by_node = self.json_of(self.get("/workflows?q=KSampler"))
        self.assertGreaterEqual(by_node["total"], 1)
        workflow_id = item["id"]
        detail = self.json_of(self.get(f"/workflows/{workflow_id}"))
        self.assertIn("sources", detail)
        self.assertIn("dependencies", detail)
        self.assertIn("versions", detail)
        ui = self.get(f"/workflows/{workflow_id}/file?kind=ui")
        self.assertEqual(ui.status, 200)
        self.assertIn("nodes", self.json_of(ui))
        api = self.get(f"/workflows/{workflow_id}/file?kind=api")
        self.assertEqual(api.status, 200)
        self.assertEqual(self.get(f"/workflows/{workflow_id}/file?kind=bogus").status, 400)

    def test_workflow_detail_404(self) -> None:
        self.assertEqual(self.get("/workflows/999999").status, 404)

    def test_workflow_alias_endpoint_preserves_original_name(self) -> None:
        workflow_id = self.json_of(self.get("/workflows"))["items"][0]["id"]
        before = self.json_of(self.get(f"/workflows/{workflow_id}"))
        response = self.request("PATCH", f"/workflows/{workflow_id}/annotations", json={"alias": "别名不覆盖原JSON"})
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertEqual(body["alias"], "别名不覆盖原JSON")
        self.assertEqual(body["name"], "别名不覆盖原JSON")
        self.assertEqual(body["original_name"], before["original_name"])
        ui = self.get(f"/workflows/{workflow_id}/file?kind=ui")
        self.assertEqual(ui.status, 200)
        self.assertIn("nodes", self.json_of(ui))
        self.request("PATCH", f"/workflows/{workflow_id}/annotations", json={"alias": None})

    # ---------------------------------------------------------------- prompts

    def test_prompt_list_and_detail(self) -> None:
        listing = self.json_of(self.get("/prompts"))
        self.assertEqual(listing["total"], 2)
        prompt_id = listing["items"][0]["id"]
        detail = self.json_of(self.get(f"/prompts/{prompt_id}"))
        self.assertIn("images", detail)
        self.assertIn("archives", detail)

    def test_prompt_cover_redirects_to_thumbnail(self) -> None:
        prompt_id = self.json_of(self.get("/prompts"))["items"][0]["id"]
        response = self.get(f"/prompts/{prompt_id}/cover", allow_redirects=False)
        self.assertIn(response.status, (302, 303))
        self.assertIn("/images/", response.headers["Location"])

    def test_prompt_field_validation(self) -> None:
        self.assertEqual(self.get("/prompts?field=bogus").status, 400)

    def test_prompt_favorite_toggle(self) -> None:
        prompt_id = self.json_of(self.get("/prompts"))["items"][0]["id"]
        response = self.request("PATCH", f"/prompts/{prompt_id}/annotations", json={"favorite": True})
        self.assertEqual(response.status, 200)
        self.assertTrue(self.json_of(response)["favorite"])

    def test_prompt_title_round_trip_and_search(self) -> None:
        prompt_id = self.json_of(self.get("/prompts"))["items"][0]["id"]
        before = self.json_of(self.get(f"/prompts/{prompt_id}"))
        response = self.request("PATCH", f"/prompts/{prompt_id}/annotations", json={"title": "路线验收标题"})
        self.assertEqual(response.status, 200)
        self.assertEqual(self.json_of(response).get("title"), "路线验收标题")
        found = self.json_of(self.get("/prompts?q=路线验收标题"))
        self.assertEqual([item["id"] for item in found["items"]], [prompt_id])
        after = self.json_of(self.get(f"/prompts/{prompt_id}"))
        self.assertEqual(after["title"], "路线验收标题")
        self.assertEqual(after["positive_text"], before["positive_text"])
        self.assertEqual(after["negative_text"], before["negative_text"])

    # ------------------------------------------------------------ tags/folders

    def test_tag_lifecycle(self) -> None:
        created = self.request("POST", "/tags", json={"name": "route-lifecycle"})
        self.assertEqual(created.status, 201)
        tag = self.json_of(created)
        renamed = self.request("PATCH", f"/tags/{tag['id']}", json={"name": "route-renamed"})
        self.assertEqual(renamed.status, 200)
        self.assertEqual(self.json_of(renamed)["name"], "route-renamed")
        self.assertEqual(self.request("DELETE", f"/tags/{tag['id']}").status, 200)

    def test_folder_lifecycle(self) -> None:
        created = self.request("POST", "/folders", json={"name": "route-folder"})
        self.assertEqual(created.status, 201)
        folder = self.json_of(created)
        self.assertEqual(self.request("PATCH", f"/folders/{folder['id']}", json={"name": "route-folder-2"}).status, 200)
        self.assertEqual(self.request("DELETE", f"/folders/{folder['id']}").status, 200)

    def test_empty_name_is_rejected(self) -> None:
        self.assertEqual(self.request("POST", "/tags", json={"name": "  "}).status, 400)

    # ---------------------------------------------------------------- backups

    def test_backup_status_reports_nothing_yet(self) -> None:
        response = self.get("/admin/backup-status")
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertIn("last_backup", body)
        self.assertIsNone(body["last_backup"])

    def test_manual_backup_round_trip(self) -> None:
        response = self.request("POST", "/admin/backups")
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertTrue(body["integrity_ok"])
        self.assertTrue(Path(body["path"]).is_file())

        listing = self.json_of(self.get("/admin/backups"))
        self.assertTrue(any(item["kind"] == "daily" for item in listing["items"]))

        status = self.json_of(self.get("/admin/backup-status"))
        self.assertIsNotNone(status["last_backup"])

    def test_backup_restore_endpoint(self) -> None:
        created = self.json_of(self.request("POST", "/admin/backups"))
        backup_id = created["id"]
        response = self.request("POST", f"/admin/backups/{backup_id}/restore")
        self.assertEqual(response.status, 200)
        self.assertTrue(self.json_of(response)["restored"])

    def test_queue_capture_registers_run(self) -> None:
        response = self.request(
            "POST",
            "/queue/capture",
            json={
                "prompt_id": "eeee4444-4444-4444-8444-444444444444",
                "name": "我的工作流",
                "name_source": "saved",
                "captured_at": "2026-11-29T10:00:00+08:00",
                "identity_key": "abc123",
            },
        )
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertTrue(body["registered"])

        conn = plugin_runtime.get_runtime().connect()
        try:
            row = conn.execute(
                "SELECT name_snapshot, name_source, status FROM workflow_runs WHERE prompt_id = ?",
                ("eeee4444-4444-4444-8444-444444444444",),
            ).fetchone()
        finally:
            conn.close()
        self.assertIsNotNone(row)
        self.assertEqual(row["name_snapshot"], "我的工作流")
        self.assertEqual(row["name_source"], "saved")
        self.assertEqual(row["status"], "queued")

    def test_queue_capture_is_idempotent_and_does_not_overwrite(self) -> None:
        payload = {
            "prompt_id": "ffff5555-5555-5555-8555-555555555555",
            "name": "第一次名字",
            "name_source": "saved",
        }
        self.assertEqual(self.request("POST", "/queue/capture", json=payload).status, 200)
        # 第二次同 prompt_id，名称来源为 unknown（History 兜底），不应覆盖已有名称
        payload["name"] = None
        payload["name_source"] = "unknown"
        self.assertEqual(self.request("POST", "/queue/capture", json=payload).status, 200)

        conn = plugin_runtime.get_runtime().connect()
        try:
            rows = conn.execute(
                "SELECT id, name_snapshot FROM workflow_runs WHERE prompt_id = ?",
                ("ffff5555-5555-5555-8555-555555555555",),
            ).fetchall()
        finally:
            conn.close()
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["name_snapshot"], "第一次名字")

    def test_review_confirm_writes_override(self) -> None:
        # 造一条 pending review，再 PATCH confirmed，确认写入 sampling_overrides
        conn = plugin_runtime.get_runtime().connect()
        try:
            image_id = conn.execute("SELECT id FROM images").fetchone()["id"]
            with conn:
                from ComfyUI_Image_Archive.catalog import repositories
                conn.execute(
                    "INSERT INTO metadata_reviews(image_id, field, auto_value, evidence_json, status, created_at) "
                    "VALUES(?, 'seed', NULL, '{}', 'pending', '2026-11-29T10:00:00')",
                    (image_id,),
                )
                review_id = conn.execute("SELECT id FROM metadata_reviews ORDER BY id DESC").fetchone()["id"]
        finally:
            conn.close()

        response = self.request("PATCH", f"/reviews/{review_id}",
                                json={"status": "confirmed", "value": "123", "reason": "人工确认"})
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertEqual(body["status"], "confirmed")

        conn = plugin_runtime.get_runtime().connect()
        try:
            override = conn.execute(
                "SELECT value, locked FROM sampling_overrides WHERE image_id = ? AND field = 'seed'",
                (image_id,),
            ).fetchone()
            self.assertIsNotNone(override)
            self.assertEqual(override["value"], "123")
            self.assertEqual(override["locked"], 1)
        finally:
            conn.close()

    def test_review_ignored_does_not_write_override(self) -> None:
        conn = plugin_runtime.get_runtime().connect()
        try:
            image_id = conn.execute("SELECT id FROM images").fetchone()["id"]
            with conn:
                conn.execute(
                    "INSERT INTO metadata_reviews(image_id, field, auto_value, evidence_json, status, created_at) "
                    "VALUES(?, 'steps', NULL, '{}', 'pending', '2026-11-29T10:00:00')",
                    (image_id,),
                )
                review_id = conn.execute("SELECT id FROM metadata_reviews ORDER BY id DESC").fetchone()["id"]
        finally:
            conn.close()

        response = self.request("PATCH", f"/reviews/{review_id}", json={"status": "ignored"})
        self.assertEqual(response.status, 200)

        conn = plugin_runtime.get_runtime().connect()
        try:
            count = conn.execute(
                "SELECT COUNT(*) FROM sampling_overrides WHERE image_id = ? AND field = 'steps'",
                (image_id,),
            ).fetchone()[0]
            self.assertEqual(count, 0)
        finally:
            conn.close()

    def test_deletion_preview_returns_items_without_deleting(self) -> None:
        image_id = self.json_of(self.get("/images"))["items"][0]["id"]
        response = self.request("POST", "/images/delete/preview", json={"ids": [image_id]})
        self.assertEqual(response.status, 200)
        body = self.json_of(response)
        self.assertIn("job_id", body)
        self.assertGreaterEqual(body["total_items"], 1)
        kinds = {item["kind"] for item in body["items"]}
        self.assertIn("archive_copy", kinds)
        # 图片仍在
        self.assertIsNotNone(self.json_of(self.get(f"/images/{image_id}")))

    def test_unlink_clears_relations_only(self) -> None:
        image_id = self.json_of(self.get("/images"))["items"][0]["id"]
        response = self.request("POST", f"/images/{image_id}/unlink")
        self.assertEqual(response.status, 200)
        # 图片记录仍在
        self.assertIsNotNone(self.json_of(self.get(f"/images/{image_id}")))


if __name__ == "__main__":
    unittest.main()
