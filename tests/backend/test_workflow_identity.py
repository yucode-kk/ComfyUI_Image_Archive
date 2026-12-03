"""Workflow identity tests: the normalize/hash rules decide whether two
workflow bodies are the same logical workflow.

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.catalog import workflow_identity  # noqa: E402
from ComfyUI_Image_Archive.catalog.workflow_identity import (  # noqa: E402
    identity_key,
    normalize_workflow,
)


def _ui_workflow() -> dict:
    """A minimal UI workflow body in the shape ComfyUI writes to workflow.json."""
    return {
        "last_node_id": 9,
        "last_link_id": 8,
        "version": 0.4,
        "state": {"selected": [3], "zoom": 1.5},
        "nodes": [
            {
                "id": 1, "type": "CheckpointLoaderSimple", "pos": [0, 0], "size": [315, 98],
                "flags": {}, "order": 0, "mode": 0, "properties": {"Node name for S&R": "CheckpointLoaderSimple"},
                "widgets_values": ["sd_xl_base.safetensors"],
                "inputs": [], "outputs": [{"name": "MODEL", "type": "MODEL", "links": [1]}],
            },
            {
                "id": 3, "type": "KSampler", "pos": [300, 0], "size": [315, 262],
                "flags": {}, "order": 1, "mode": 0, "properties": {"Node name for S&R": "KSampler"},
                "widgets_values": [42, "fixed", 20, 4.5, "euler", "normal", 1.0],
                "inputs": [
                    {"name": "model", "type": "MODEL", "link": 1},
                    {"name": "positive", "type": "CONDITIONING", "link": 2},
                    {"name": "negative", "type": "CONDITIONING", "link": 3},
                    {"name": "latent_image", "type": "LATENT", "link": 4},
                ],
                "outputs": [{"name": "LATENT", "type": "LATENT", "links": [5]}],
            },
        ],
        "links": [
            [1, 1, 0, 3, 0, "MODEL"],
            [2, 2, 0, 3, 1, "CONDITIONING"],
            [3, 4, 0, 3, 2, "CONDITIONING"],
            [4, 5, 0, 3, 3, "LATENT"],
        ],
    }


def _real_workflow() -> dict:
    path = Path(__file__).resolve().parents[1] / "fixtures" / "real_workflow_sample.json"
    return json.loads(path.read_text(encoding="utf-8"))


class TestNormalizeWorkflow(unittest.TestCase):
    def test_moving_and_zooming_does_not_change_identity(self) -> None:
        base = _ui_workflow()
        moved = copy.deepcopy(base)
        moved["nodes"][1]["pos"] = [900, 700]
        moved["nodes"][1]["size"] = [400, 300]
        moved["state"] = {"selected": [], "zoom": 3.0}
        moved["last_node_id"] = 999
        moved["last_link_id"] = 999
        self.assertEqual(identity_key(base), identity_key(moved))

    def test_sampling_parameters_do_not_change_identity(self) -> None:
        base = _ui_workflow()
        changed = copy.deepcopy(base)
        changed["nodes"][1]["widgets_values"] = [777, "randomize", 50, 9.0, "dpmpp_2m", "karras", 0.6]
        self.assertEqual(identity_key(base), identity_key(changed))

    def test_changing_checkpoint_keeps_logical_identity(self) -> None:
        base = _ui_workflow()
        changed = copy.deepcopy(base)
        changed["nodes"][0]["widgets_values"] = ["sd_xl_refiner.safetensors"]
        self.assertEqual(identity_key(base), identity_key(changed))

    def test_adding_a_node_changes_identity(self) -> None:
        base = _ui_workflow()
        changed = copy.deepcopy(base)
        changed["nodes"].append({
            "id": 10, "type": "SaveImage", "pos": [600, 0], "size": [315, 98],
            "flags": {}, "order": 2, "mode": 0,
            "widgets_values": ["out"],
            "inputs": [{"name": "images", "type": "IMAGE", "link": 9}],
            "outputs": [],
        })
        self.assertNotEqual(identity_key(base), identity_key(changed))

    def test_changing_a_connection_keeps_logical_identity(self) -> None:
        base = _ui_workflow()
        changed = copy.deepcopy(base)
        # 连线变化属于内容版本，不应该把一个逻辑工作流拆成两个主项。
        changed["links"][0] = [1, 1, 0, 3, 1, "MODEL"]
        self.assertEqual(identity_key(base), identity_key(changed))

    def test_normalize_keeps_structure_but_drops_ui_and_sampling(self) -> None:
        normalized = normalize_workflow(_ui_workflow())
        # 顶层 UI 字段被剔除
        self.assertNotIn("state", normalized)
        self.assertNotIn("last_node_id", normalized)
        self.assertNotIn("version", normalized)
        # 节点保留 type，但剔除 UI 字段
        self.assertIn("nodes", normalized)
        node_types = {n["type"] for n in normalized["nodes"]}
        self.assertIn("KSampler", node_types)
        ksampler = next(n for n in normalized["nodes"] if n["type"] == "KSampler")
        self.assertNotIn("pos", ksampler)
        self.assertNotIn("size", ksampler)
        self.assertNotIn("widgets_values", ksampler)
        # 保留输入连接
        self.assertIn("inputs", ksampler)
        # 非采样节点的 widgets_values 保留（模型名是身份的一部分）
        loader = next(n for n in normalized["nodes"] if n["type"] == "CheckpointLoaderSimple")
        self.assertIn("widgets_values", loader)
    def test_real_sample_seed_and_canvas_keep_logical_identity(self) -> None:
        base = _real_workflow()
        changed = copy.deepcopy(base)
        sampler = next(node for node in changed["nodes"] if node["type"] == "KSampler")
        sampler["widgets_values"][0] = 999999
        sampler["pos"] = [9999, -8000]
        changed["extra"]["ds"] = {"offset": [812, -331], "scale": 2.5}
        changed["groups"][0]["bounding"] = [100, 200, 500, 600]
        self.assertEqual(identity_key(base), identity_key(changed))

    def test_real_sample_model_and_connection_keep_logical_identity(self) -> None:
        base = _real_workflow()
        model_changed = copy.deepcopy(base)
        loader = next(node for node in model_changed["nodes"] if node["type"] == "UNETLoader")
        loader["widgets_values"][0] = "another-model"
        self.assertEqual(identity_key(base), identity_key(model_changed))
        connection_changed = copy.deepcopy(base)
        connection_changed["links"][0][4] += 1
        self.assertEqual(identity_key(base), identity_key(connection_changed))

    def test_different_stable_ids_are_not_merged_by_name_or_skeleton(self) -> None:
        base = _real_workflow()
        other = copy.deepcopy(base)
        other["id"] = "another-stable-id"
        other["name"] = base["name"]
        self.assertNotEqual(identity_key(base), identity_key(other))

    def test_real_sample_versions_only_for_content_changes(self) -> None:
        self.assertTrue(hasattr(workflow_identity, "version_key"))
        version_key = workflow_identity.version_key
        base = _real_workflow()

        rerun = copy.deepcopy(base)
        sampler = next(node for node in rerun["nodes"] if node["type"] == "KSampler")
        sampler["widgets_values"][0] = 999999
        seed_node = next(node for node in rerun["nodes"] if node["type"] == "Seed (rgthree)")
        seed_node["widgets_values"][0] = 999999
        rerun["extra"]["ds"] = {"offset": [812, -331], "scale": 2.5}
        rerun["groups"][0]["bounding"] = [100, 200, 500, 600]
        self.assertEqual(version_key(base), version_key(rerun))

        renamed = copy.deepcopy(base)
        renamed["name"] = "只改名字"
        self.assertEqual(version_key(base), version_key(renamed))

        model_changed = copy.deepcopy(base)
        loader = next(node for node in model_changed["nodes"] if node["type"] == "UNETLoader")
        loader["widgets_values"][0] = "another-model"
        self.assertNotEqual(version_key(base), version_key(model_changed))

        connection_changed = copy.deepcopy(base)
        connection_changed["links"][0][4] += 1
        self.assertNotEqual(version_key(base), version_key(connection_changed))


if __name__ == "__main__":
    unittest.main()
