"""Logical-workflow (workflows) model tests.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import json
import copy
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import database, repositories  # noqa: E402
from ComfyUI_Image_Archive.catalog.migrations import migrate  # noqa: E402
from ComfyUI_Image_Archive.catalog.scanner import scan  # noqa: E402
from tests.fixtures.archive_fixture import build_task_with_outputs  # noqa: E402


def _ui_workflow(checkpoint: str, seed: int, name: str | None = None) -> dict:
    body = {
        "last_node_id": 9,
        "version": 0.4,
        "state": {},
        "nodes": [
            {"id": 1, "type": "CheckpointLoaderSimple", "pos": [0, 0], "size": [315, 98],
             "widgets_values": [checkpoint], "inputs": [], "outputs": [{"name": "MODEL", "type": "MODEL", "links": [1]}]},
            {"id": 3, "type": "KSampler", "pos": [300, 0], "size": [315, 262],
             "widgets_values": [seed, "fixed", 20, 4.5, "euler", "normal", 1.0],
             "inputs": [{"name": "model", "type": "MODEL", "link": 1}],
             "outputs": [{"name": "LATENT", "type": "LATENT", "links": [2]}]},
        ],
        "links": [[1, 1, 0, 3, 0, "MODEL"]],
    }
    if name is not None:
        body["name"] = name
    return body


def _build_task_with_ui(root: Path, relpath: str, prompt_id: str, ui_workflow: dict) -> Path:
    task = build_task_with_outputs(
        root, relpath, prompt_id,
        [{"name": "a.png", "node_id": "9"}],
        api_graph={"3": {"class_type": "KSampler", "inputs": {"seed": 1, "steps": 20}}},
    )
    (task / "workflow.json").write_text(json.dumps(ui_workflow, ensure_ascii=False), encoding="utf-8")
    return task


class TestWorkflowsSchema(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-wf-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def test_workflows_table_exists(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(workflows)")}
            for col in ("identity_key", "display_name", "original_name", "alias", "name_source", "name_captured_at",
                        "created_at", "updated_at"):
                self.assertIn(col, cols)
        finally:
            conn.close()

    def test_workflow_assets_gain_version_columns(self) -> None:
        conn = database.connect(self.db)
        try:
            cols = {row[1] for row in conn.execute("PRAGMA table_info(workflow_assets)")}
            for col in ("workflow_id", "version_no", "normalized_hash"):
                self.assertIn(col, cols)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()


class TestWorkflowVersioning(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp(prefix="ia-wfv-"))
        self.db = self.root / ".image_archive" / "catalog.sqlite3"
        migrate(self.db)

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def _scan(self) -> dict:
        return scan(self.root, self.db, force=True)

    def test_same_structure_different_sampling_is_one_workflow_one_version(self) -> None:
        _build_task_with_ui(self.root, "2026-11-20/100000_v1", "v1", _ui_workflow("a.safetensors", 42))
        _build_task_with_ui(self.root, "2026-11-20/100100_v2", "v2", _ui_workflow("a.safetensors", 777))

        self._scan()

        conn = database.connect(self.db)
        try:
            workflows = conn.execute("SELECT * FROM workflows").fetchall()
            self.assertEqual(len(workflows), 1)
            assets = conn.execute(
                "SELECT workflow_id, version_no, normalized_hash FROM workflow_assets "
                "WHERE kind = 'ui' ORDER BY version_no"
            ).fetchall()
            self.assertEqual(len(assets), 2)
            self.assertEqual(assets[0]["workflow_id"], workflows[0]["id"])
            self.assertEqual(assets[1]["workflow_id"], workflows[0]["id"])
            self.assertEqual(assets[0]["version_no"], 1)
            self.assertEqual(assets[1]["version_no"], 1)
            self.assertEqual(assets[0]["normalized_hash"], assets[1]["normalized_hash"])
            card = repositories.list_workflows(conn)["items"][0]
            self.assertEqual(card["version_count"], 1)
            self.assertEqual(card["usage_count"], 2)
            self.assertIsNotNone(card["cover_image_id"])
            self.assertIsNotNone(card["default_version_id"])
        finally:
            conn.close()

    def test_changing_checkpoint_is_a_visible_version_of_one_workflow(self) -> None:
        _build_task_with_ui(self.root, "2026-11-20/100000_w1", "w1", _ui_workflow("a.safetensors", 42))
        _build_task_with_ui(self.root, "2026-11-20/100100_w2", "w2", _ui_workflow("b.safetensors", 42))

        self._scan()

        conn = database.connect(self.db)
        try:
            workflows = conn.execute("SELECT * FROM workflows").fetchall()
            self.assertEqual(len(workflows), 1)
            versions = conn.execute(
                "SELECT version_no FROM workflow_assets WHERE kind='ui' ORDER BY version_no"
            ).fetchall()
            self.assertEqual([row["version_no"] for row in versions], [1, 2])
            cards = repositories.list_workflows(conn)
            self.assertEqual(cards["total"], 1)
            self.assertEqual(cards["items"][0]["version_count"], 2)
            self.assertEqual(cards["items"][0]["usage_count"], 2)
            self.assertIsNotNone(cards["items"][0]["last_used_at"])
        finally:
            conn.close()

    def test_rescan_is_idempotent_for_workflows_and_versions(self) -> None:
        _build_task_with_ui(self.root, "2026-11-20/100000_w1", "w1", _ui_workflow("a.safetensors", 42))
        self._scan()
        self._scan()

        conn = database.connect(self.db)
        try:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM workflows").fetchone()[0], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM workflow_assets WHERE kind='ui'").fetchone()[0], 1)
        finally:
            conn.close()

    def test_renaming_does_not_fork_a_workflow(self) -> None:
        # 结构相同、name 不同 → 同一逻辑工作流，display_name 取最近捕获值
        _build_task_with_ui(self.root, "2026-11-20/100000_r1", "r1", _ui_workflow("a.safetensors", 42, "旧名字"))
        _build_task_with_ui(self.root, "2026-11-20/100100_r2", "r2", _ui_workflow("a.safetensors", 42, "新名字"))

        self._scan()

        conn = database.connect(self.db)
        try:
            workflows = conn.execute("SELECT * FROM workflows").fetchall()
            self.assertEqual(len(workflows), 1)
            # display_name 取最近一次可靠捕获（r2 后扫）
            self.assertEqual(workflows[0]["display_name"], "新名字")
        finally:
            conn.close()

    def test_same_name_different_structure_is_not_merged(self) -> None:
        # 同名只是展示信息；没有稳定 id 时，节点骨架不同就不能合并。
        _build_task_with_ui(self.root, "2026-11-20/100000_n1", "n1", _ui_workflow("a.safetensors", 42, "同名"))
        changed = _ui_workflow("a.safetensors", 42, "同名")
        changed["nodes"].append({"id": 10, "type": "SaveImage", "inputs": [], "outputs": []})
        _build_task_with_ui(self.root, "2026-11-20/100100_n2", "n2", changed)

        self._scan()

        conn = database.connect(self.db)
        try:
            workflows = conn.execute("SELECT * FROM workflows").fetchall()
            self.assertEqual(len(workflows), 2)
        finally:
            conn.close()

    def test_backfill_rebuilds_workflows_without_losing_images_or_annotations(self) -> None:
        # 模拟升级前的旧库：有 archive/images/workflow_assets，但没有 workflows 数据
        _build_task_with_ui(self.root, "2026-11-20/100000_bf", "bf", _ui_workflow("a.safetensors", 42, "回填工作流"))
        self._scan()

        conn = database.connect(self.db)
        try:
            image_id = conn.execute("SELECT id, image_relpath FROM images").fetchone()
            relpath = image_id["image_relpath"]
            with conn:
                from ComfyUI_Image_Archive.catalog import repositories
                repositories.update_image_annotations(conn, image_id["id"], favorite=True, tags=["保留我"])
            # 清空 workflows 与 workflow_assets 的版本关联，模拟升级前状态
            with conn:
                conn.execute("UPDATE workflow_assets SET workflow_id = NULL, version_no = NULL, normalized_hash = NULL")
                conn.execute("DELETE FROM workflows")
            before_images = conn.execute("SELECT COUNT(*) FROM images").fetchone()[0]
        finally:
            conn.close()

        self._scan()

        conn = database.connect(self.db)
        try:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM workflows").fetchone()[0], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM images").fetchone()[0], before_images)
            # force scan 会重建 image 行，但注释通过 relpath 保留
            image = conn.execute("SELECT favorite, id FROM images WHERE image_relpath = ?", (relpath,)).fetchone()
            self.assertTrue(image["favorite"])
            tags = conn.execute(
                "SELECT t.name FROM image_tags it JOIN tags t ON t.id = it.tag_id WHERE it.image_id = ?",
                (image["id"],),
            ).fetchall()
            self.assertIn("保留我", [tag["name"] for tag in tags])
        finally:
            conn.close()

    def test_alias_survives_rescan_without_rewriting_original_json(self) -> None:
        task = _build_task_with_ui(
            self.root, "2026-11-20/100000_alias", "alias",
            _ui_workflow("a.safetensors", 42, "原始名称.json"),
        )
        original_bytes = (task / "workflow.json").read_bytes()
        self._scan()
        conn = database.connect(self.db)
        try:
            asset_id = conn.execute("SELECT id FROM workflow_assets WHERE kind='ui'").fetchone()["id"]
            self.assertTrue(hasattr(repositories, "update_workflow_alias"))
            with conn:
                updated = repositories.update_workflow_alias(conn, asset_id, "我的常用工作流")
            self.assertEqual(updated["alias"], "我的常用工作流")
            self.assertEqual(updated["original_name"], "原始名称.json")
            self._scan()
            row = conn.execute(
                "SELECT w.original_name, w.alias FROM workflows w "
                "JOIN workflow_assets wa ON wa.workflow_id=w.id WHERE wa.id=?",
                (asset_id,),
            ).fetchone()
            self.assertEqual(row["original_name"], "原始名称.json")
            self.assertEqual(row["alias"], "我的常用工作流")
            self.assertEqual(repositories.list_workflows(conn)["items"][0]["name"], "我的常用工作流")
            self.assertEqual((task / "workflow.json").read_bytes(), original_bytes)
        finally:
            conn.close()

    def test_real_sample_groups_reruns_and_exposes_model_and_connection_versions(self) -> None:
        base = json.loads(
            (Path(__file__).resolve().parents[1] / "fixtures" / "real_workflow_sample.json").read_text(encoding="utf-8")
        )
        _build_task_with_ui(self.root, "2026-11-20/100000_real", "real-base", base)
        rerun = copy.deepcopy(base)
        sampler = next(node for node in rerun["nodes"] if node["type"] == "KSampler")
        sampler["widgets_values"][0] = 999999
        rerun["extra"]["ds"] = {"offset": [812, -331], "scale": 2.5}
        _build_task_with_ui(self.root, "2026-11-20/100100_real", "real-rerun", rerun)
        model = copy.deepcopy(base)
        next(node for node in model["nodes"] if node["type"] == "UNETLoader")["widgets_values"][0] = "model-b"
        _build_task_with_ui(self.root, "2026-11-20/100200_real", "real-model", model)
        connection = copy.deepcopy(base)
        connection["links"][0][4] += 1
        _build_task_with_ui(self.root, "2026-11-20/100300_real", "real-link", connection)

        self._scan()

        conn = database.connect(self.db)
        try:
            cards = repositories.list_workflows(conn)
            self.assertEqual(cards["total"], 1)
            self.assertEqual(cards["items"][0]["version_count"], 3)
            self.assertEqual(cards["items"][0]["usage_count"], 4)
            detail = repositories.get_workflow(conn, cards["items"][0]["id"])
            self.assertEqual(detail["original_name"], "匿名真实工作流")
            self.assertEqual(len(detail["versions"]), 3)
            self.assertEqual(len(detail["images"]), 4)
        finally:
            conn.close()

    def test_empty_workflow_parents_are_pruned_but_asset_ids_kept(self) -> None:
        task = _build_task_with_ui(self.root, "2026-11-20/100000_prune", "prune", _ui_workflow("a.safetensors", 42))
        self._scan()
        conn = database.connect(self.db)
        try:
            asset_id = conn.execute("SELECT id FROM workflow_assets WHERE kind='ui'").fetchone()["id"]
            with conn:
                conn.execute(
                    "INSERT INTO workflows(identity_key, display_name, name_source, created_at, updated_at) "
                    "VALUES('orphan', NULL, NULL, '2026-11-20T00:00:00', '2026-11-20T00:00:00')"
                )
            self.assertTrue(hasattr(repositories, "prune_empty_workflows"))
            with conn:
                repositories.prune_empty_workflows(conn)
            self.assertIsNone(conn.execute("SELECT id FROM workflows WHERE identity_key='orphan'").fetchone())
            self.assertIsNotNone(conn.execute("SELECT id FROM workflow_assets WHERE id=?", (asset_id,)).fetchone())
            self.assertTrue(conn.execute("SELECT 1 FROM workflow_assets WHERE id=?", (asset_id,)).fetchone())
        finally:
            conn.close()

    def test_multiple_runs_of_same_workflow_share_one_workflow_id(self) -> None:
        # 同一逻辑工作流运行两次 → 1 个 workflows、2 条 run，都关联到同一 workflow_id
        _build_task_with_ui(self.root, "2026-11-20/100000_m1", "m1", _ui_workflow("a.safetensors", 42))
        _build_task_with_ui(self.root, "2026-11-20/100100_m2", "m2", _ui_workflow("a.safetensors", 999))

        self._scan()

        conn = database.connect(self.db)
        try:
            workflows = conn.execute("SELECT * FROM workflows").fetchall()
            self.assertEqual(len(workflows), 1)
            runs = conn.execute("SELECT * FROM workflow_runs ORDER BY id").fetchall()
            self.assertEqual(len(runs), 2)
            self.assertEqual(runs[0]["workflow_id"], workflows[0]["id"])
            self.assertEqual(runs[1]["workflow_id"], workflows[0]["id"])
        finally:
            conn.close()
