"""Sampling-parameter extraction tests (pure graph / text parsing, no archive I/O).

Run from the plugin directory:
    python -m unittest discover -s tests -t .
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from ComfyUI_Image_Archive.archive_engine import sampling  # noqa: E402


def save_image_graph(graph: dict, save_id: str = "9") -> dict:
    """Append the VAEDecode/SaveImage tail that every output node needs."""
    return graph


class ParameterTextTest(unittest.TestCase):
    def test_standard_parameter_text_is_complete(self) -> None:
        record = sampling.from_parameter_fields({
            "Seed": "123456", "Steps": "30", "CFG scale": "7.5",
            "Sampler": "dpmpp_2m", "Scheduler": "karras", "Denoise": "0.65",
        })

        self.assertEqual(record["seed"], 123456)
        self.assertEqual(record["steps"], 30)
        self.assertEqual(record["cfg"], 7.5)
        self.assertEqual(record["sampler"], "dpmpp_2m")
        self.assertEqual(record["scheduler"], "karras")
        self.assertEqual(record["denoise"], 0.65)
        self.assertEqual(record["status"], "complete")
        self.assertEqual(record["source"], "image_universal_metadata")
        self.assertEqual(record["missing_fields"], [])
        self.assertEqual(record["fields"]["seed"], "image_universal_metadata")

    def test_partial_parameter_text_keeps_what_exists(self) -> None:
        record = sampling.from_parameter_fields({"Sampler": "euler"})

        self.assertEqual(record["sampler"], "euler")
        self.assertEqual(record["status"], "partial")
        self.assertIn("seed", record["missing_fields"])
        self.assertNotIn("sampler", record["missing_fields"])

    def test_empty_fields_are_unavailable(self) -> None:
        record = sampling.from_parameter_fields({})

        self.assertEqual(record["status"], "unavailable")
        self.assertIsNone(record["seed"])
        self.assertEqual(record["source"], "image_universal_metadata")


class GraphTest(unittest.TestCase):
    def test_standard_ksampler_graph(self) -> None:
        graph = {
            "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "wai.safetensors"}},
            "3": {
                "class_type": "KSampler",
                "inputs": {
                    "seed": 123, "steps": 30, "cfg": 7.0, "sampler_name": "euler",
                    "scheduler": "normal", "denoise": 1.0, "model": ["4", 0],
                },
            },
            "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
            "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": "x"}},
        }

        record = sampling.from_graph(graph, output_node_id="9")

        self.assertEqual(record["seed"], 123)
        self.assertEqual(record["steps"], 30)
        self.assertEqual(record["cfg"], 7.0)
        self.assertEqual(record["sampler"], "euler")
        self.assertEqual(record["scheduler"], "normal")
        self.assertEqual(record["denoise"], 1.0)
        self.assertEqual(record["status"], "complete")
        self.assertEqual(record["source"], "image_prompt_graph")
        self.assertEqual(record["node_ids"], ["3"])
        self.assertEqual(record["sampler_node_id"], "3")
        self.assertEqual(record["sampler_node_type"], "KSampler")
        self.assertEqual(len(record["stages"]), 1)

    def test_ksampler_advanced_is_usable_without_plain_seed_or_denoise(self) -> None:
        graph = {
            "1": {
                "class_type": "KSamplerAdvanced",
                "inputs": {
                    "noise_seed": 777, "steps": 24, "cfg": 5.5, "sampler_name": "dpmpp_sde",
                    "scheduler": "karras", "start_at_step": 4, "end_at_step": 20,
                    "add_noise": "enable", "return_with_leftover_noise": "disable",
                },
            },
            "9": {"class_type": "SaveImage", "inputs": {"images": ["1", 0]}},
        }

        record = sampling.from_graph(graph, output_node_id="9")

        self.assertEqual(record["seed"], 777)
        self.assertEqual(record["steps"], 24)
        self.assertEqual(record["noise_seed"], 777)
        self.assertEqual(record["start_at_step"], 4)
        self.assertEqual(record["end_at_step"], 20)
        self.assertEqual(record["add_noise"], "enable")
        self.assertEqual(record["return_with_leftover_noise"], "disable")
        self.assertEqual(record["sampler_node_type"], "KSamplerAdvanced")
        # denoise genuinely does not exist on this node: partial, never unavailable.
        self.assertIsNone(record["denoise"])
        self.assertEqual(record["missing_fields"], ["denoise"])
        self.assertEqual(record["status"], "partial")

    def test_split_sampling_nodes_are_mapped_through_links(self) -> None:
        graph = {
            "10": {
                "class_type": "SamplerCustomAdvanced",
                "inputs": {
                    "noise": ["11", 0], "guider": ["12", 0], "sampler": ["13", 0],
                    "sigmas": ["14", 0], "latent_image": ["15", 0],
                },
            },
            "11": {"class_type": "RandomNoise", "inputs": {"noise_seed": 4242}},
            "12": {"class_type": "CFGGuider", "inputs": {"cfg": 6.5, "model": ["4", 0]}},
            "13": {"class_type": "KSamplerSelect", "inputs": {"sampler_name": "euler_ancestral"}},
            "14": {"class_type": "BasicScheduler", "inputs": {"scheduler": "sgm_uniform", "steps": 18, "denoise": 0.8}},
            "15": {"class_type": "EmptyLatentImage", "inputs": {"width": 512, "height": 512, "batch_size": 1}},
            "16": {"class_type": "VAEDecode", "inputs": {"samples": ["10", 0]}},
            "17": {"class_type": "SaveImage", "inputs": {"images": ["16", 0]}},
        }

        record = sampling.from_graph(graph, output_node_id="17")

        self.assertEqual(record["seed"], 4242)
        self.assertEqual(record["cfg"], 6.5)
        self.assertEqual(record["sampler"], "euler_ancestral")
        self.assertEqual(record["scheduler"], "sgm_uniform")
        self.assertEqual(record["steps"], 18)
        self.assertEqual(record["denoise"], 0.8)
        self.assertEqual(record["status"], "complete")
        self.assertEqual(record["sampler_node_id"], "10")
        self.assertEqual(record["sampler_node_type"], "SamplerCustomAdvanced")
        self.assertTrue({"10", "11", "12", "13", "14"}.issubset(set(record["node_ids"])))

    def test_output_node_picks_its_own_sampling_chain(self) -> None:
        graph = {
            "1": {"class_type": "KSampler", "inputs": {"seed": 111, "steps": 10, "cfg": 4.0,
                                                       "sampler_name": "euler", "scheduler": "normal", "denoise": 1.0}},
            "2": {"class_type": "KSampler", "inputs": {"seed": 222, "steps": 20, "cfg": 6.0,
                                                       "sampler_name": "heun", "scheduler": "karras", "denoise": 1.0}},
            "18": {"class_type": "VAEDecode", "inputs": {"samples": ["1", 0]}},
            "19": {"class_type": "VAEDecode", "inputs": {"samples": ["2", 0]}},
            "20": {"class_type": "SaveImage", "inputs": {"images": ["19", 0]}},
            "21": {"class_type": "SaveImage", "inputs": {"images": ["18", 0]}},
        }

        first = sampling.from_graph(graph, output_node_id="21")
        second = sampling.from_graph(graph, output_node_id="20")

        self.assertEqual(first["seed"], 111)
        self.assertEqual(second["seed"], 222)
        self.assertEqual(second["sampler"], "heun")

    def test_two_samplers_without_output_node_are_ambiguous(self) -> None:
        graph = {
            "1": {"class_type": "KSampler", "inputs": {"seed": 111, "steps": 10, "cfg": 4.0,
                                                       "sampler_name": "euler", "scheduler": "normal", "denoise": 1.0}},
            "2": {"class_type": "KSampler", "inputs": {"seed": 222, "steps": 20, "cfg": 6.0,
                                                       "sampler_name": "heun", "scheduler": "karras", "denoise": 1.0}},
        }

        record = sampling.from_graph(graph)

        self.assertEqual(record["status"], "ambiguous")
        self.assertIsNone(record["seed"])
        self.assertIsNone(record["sampler"])
        self.assertEqual(sorted(record["candidates"]), ["1", "2"])
        self.assertTrue(record["node_ids"])

    def test_primitive_value_nodes_are_followed(self) -> None:
        graph = {
            "1": {"class_type": "PrimitiveInt", "inputs": {"value": 30}},
            "2": {"class_type": "PrimitiveFloat", "inputs": {"value": 7.5}},
            "3": {
                "class_type": "KSampler",
                "inputs": {
                    "seed": 123, "steps": ["1", 0], "cfg": ["2", 0], "sampler_name": "euler",
                    "scheduler": "normal", "denoise": 1.0,
                },
            },
            "9": {"class_type": "SaveImage", "inputs": {"images": ["3", 0]}},
        }

        record = sampling.from_graph(graph, output_node_id="9")

        self.assertEqual(record["steps"], 30)
        self.assertEqual(record["cfg"], 7.5)
        self.assertEqual(record["status"], "complete")
        self.assertTrue({"1", "2"}.issubset(set(record["node_ids"])))

    def test_multi_stage_chain_keeps_every_stage(self) -> None:
        graph = {
            "1": {"class_type": "KSampler", "inputs": {"seed": 10, "steps": 20, "cfg": 5.0,
                                                       "sampler_name": "euler", "scheduler": "normal", "denoise": 1.0}},
            "2": {"class_type": "KSamplerAdvanced", "inputs": {"noise_seed": 11, "steps": 12, "cfg": 4.0,
                                                               "sampler_name": "dpmpp_2m", "scheduler": "karras",
                                                               "start_at_step": 0, "end_at_step": 12,
                                                               "add_noise": "enable",
                                                               "return_with_leftover_noise": "enable"}},
            "8": {"class_type": "VAEDecode", "inputs": {"samples": ["2", 0]}},
            "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0]}},
        }
        # second pass consumes the first pass's latent
        graph["2"]["inputs"]["latent_image"] = ["1", 0]

        record = sampling.from_graph(graph, output_node_id="9")

        self.assertEqual(len(record["stages"]), 2)
        self.assertEqual(record["stages"][0]["node_id"], "1")
        self.assertEqual(record["stages"][1]["node_id"], "2")
        self.assertEqual(record["stages"][1]["values"]["sampler"], "dpmpp_2m")
        # top-level fields describe the base pass; both stages keep their own values
        self.assertEqual(record["seed"], 10)
        self.assertEqual(record["steps"], 20)
        self.assertEqual(record["stage_count"], 2)

    def test_unknown_custom_sampler_keeps_raw_inputs_and_marks_partial(self) -> None:
        graph = {
            "1": {
                "class_type": "TotallyCustomSamplerV9",
                "inputs": {"seed": 7, "steps": 8, "cfg": 3.5, "sampler_name": "dpmpp_2m"},
            },
            "9": {"class_type": "SaveImage", "inputs": {"images": ["1", 0]}},
        }

        record = sampling.from_graph(graph, output_node_id="9")

        self.assertEqual(record["seed"], 7)
        self.assertEqual(record["steps"], 8)
        self.assertEqual(record["sampler_node_type"], "TotallyCustomSamplerV9")
        self.assertEqual(record["node_inputs"]["sampler_name"], "dpmpp_2m")
        self.assertEqual(record["status"], "partial")
        self.assertIn("scheduler", record["missing_fields"])

    def test_graph_without_sampler_is_unavailable(self) -> None:
        record = sampling.from_graph({"1": {"class_type": "KSamplerSelect", "inputs": {"sampler_name": "euler"}}})

        self.assertEqual(record["status"], "unavailable")
        self.assertEqual(record["source"], "image_prompt_graph")


class MergeTest(unittest.TestCase):
    def test_earlier_source_wins_per_field(self) -> None:
        text = sampling.from_parameter_fields({"Seed": "42", "Denoise": "0.5"})
        graph = sampling.from_graph({
            "3": {"class_type": "KSampler", "inputs": {"seed": 999, "steps": 20, "cfg": 4.5,
                                                       "sampler_name": "euler", "scheduler": "normal", "denoise": 1.0}},
        })

        merged = sampling.merge(text, graph)

        self.assertEqual(merged["seed"], 42)
        self.assertEqual(merged["denoise"], 0.5)
        self.assertEqual(merged["steps"], 20)
        self.assertEqual(merged["fields"]["seed"], "image_universal_metadata")
        self.assertEqual(merged["fields"]["steps"], "image_prompt_graph")
        self.assertEqual(merged["status"], "complete")

    def test_merge_reports_unavailable_when_nothing_was_found(self) -> None:
        merged = sampling.merge(sampling.empty_record(), sampling.from_graph({}))

        self.assertEqual(merged["status"], "unavailable")
        self.assertEqual(merged["missing_fields"], list(sampling.SAMPLING_FIELDS))

    def test_stored_record_round_trips(self) -> None:
        original = sampling.from_graph({
            "3": {"class_type": "KSampler", "inputs": {"seed": 1, "steps": 2, "cfg": 3.0,
                                                       "sampler_name": "euler", "scheduler": "normal", "denoise": 1.0}},
        })

        restored = sampling.from_record(original)

        self.assertEqual(restored["seed"], 1)
        self.assertEqual(restored["status"], "complete")
        self.assertEqual(restored["source"], "image_prompt_graph")
        self.assertEqual(restored["sampler_node_id"], "3")


if __name__ == "__main__":
    unittest.main()
