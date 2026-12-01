"""Confere as saídas geradas por model/build.py."""
import json
import struct
import unittest
from pathlib import Path

from model.seats import build_seats, load_config

ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "web" / "public" / "stadium.glb"
SEATS = ROOT / "web" / "public" / "seats.json"


def glb_names():
    data = GLB.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    return {node["name"] for node in json.loads(data[20:20 + length])["nodes"]}


class BuildOutputTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.config = load_config(str(ROOT / "data" / "stadium.json"))

    def test_expected_objects(self):
        expected = {"campo", "linhas", "gols", "bola", "placar", "mastro", "sede", "bancos",
                    "fachada_central", "fachada_alas", "azulejo", "portao", "bandeiras"}
        expected |= {f"jogador_{i}" for i in range(22)}
        for sector in self.config["sectors"]:
            sid = sector["id"]
            expected |= {f"{sid}_degraus", f"{sid}_grade", f"{sid}_muro"}
            for key, name in (("roof", "cobertura"), ("gaps", "vao"), ("press", "cabines"),
                              ("canopy", "cobertura")):
                if sector.get(key):
                    expected.add(f"{sid}_{name}")
        self.assertEqual(expected - glb_names(), set())

    def test_size_under_5_mb(self):
        self.assertLess(GLB.stat().st_size, 5 * 1024 * 1024)

    def test_seats_file_matches_config(self):
        payload = json.loads(SEATS.read_text(encoding="utf-8"))
        self.assertEqual(payload["seats"], build_seats(self.config))
        self.assertEqual([s["id"] for s in payload["sectors"]], ["social", "curva", "leste"])
        self.assertGreater(payload["sectors"][0]["frontLength"], 100)

    def test_no_seat_over_the_pitch(self):
        half_l = self.config["pitch"]["length"] / 2
        half_w = self.config["pitch"]["width"] / 2
        for s in build_seats(self.config):
            self.assertFalse(abs(s["x"]) < half_l + 3 and abs(s["z"]) < half_w + 3, s["id"])
