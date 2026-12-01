"""Confere as saídas geradas por model/build.py."""
import json
import struct
import unittest
from pathlib import Path

from model.seats import build_seats, load_config

ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "web" / "public" / "stadium.glb"
SEATS = ROOT / "web" / "public" / "seats.json"


def glb_json():
    data = GLB.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20:20 + length])


def glb_names():
    return {node["name"] for node in glb_json()["nodes"]}


class BuildOutputTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.config = load_config(str(ROOT / "data" / "stadium.json"))

    def test_expected_objects(self):
        expected = {"campo", "linhas", "gols", "bola", "placar", "mastro", "sede", "bancos",
                    "fachada_central", "fachada_alas", "azulejo", "portao", "bandeiras",
                    "redes", "bandeirinhas"}
        expected |= {f"jogador_{i}" for i in range(22)}
        for sector in self.config["sectors"]:
            sid = sector["id"]
            expected |= {f"{sid}_degraus", f"{sid}_grade", f"{sid}_muro"}
            for key, name in (("roof", "cobertura"), ("gaps", "vao"), ("press", "cabines"),
                              ("canopy", "cobertura"), ("boxes", "camarotes"),
                              ("boxes", "camarote_cobertura")):
                if sector.get(key):
                    expected.add(f"{sid}_{name}")
        expected.add("social_colunas")
        self.assertEqual(expected - glb_names(), set())
        self.assertNotIn("brasao", glb_names())

    def test_players_have_human_size_and_share_their_meshes(self):
        gltf = glb_json()
        players = [n for n in gltf["nodes"] if n["name"].startswith("jogador_")]
        meshes = {n["mesh"] for n in players}
        self.assertLessEqual(len(meshes), 8)
        for index in meshes:
            tops, bottoms = [], []
            for primitive in gltf["meshes"][index]["primitives"]:
                accessor = gltf["accessors"][primitive["attributes"]["POSITION"]]
                tops.append(accessor["max"][1])
                bottoms.append(accessor["min"][1])
            self.assertAlmostEqual(max(tops), 1.8, delta=0.1)
            self.assertAlmostEqual(min(bottoms), 0.0, delta=0.05)
        self.assertGreater(sum(len(gltf["meshes"][i]["primitives"]) for i in meshes), 12)

    def test_social_has_a_tunnel_mouth_at_the_center_between_the_r_and_the_v(self):
        payload = json.loads(SEATS.read_text(encoding="utf-8"))
        social = next(c for c in self.config["sectors"] if c["id"] == "social")
        center = (social["front"][0][0] + social["front"][1][0]) / 2
        gap = social["gaps"][0]
        self.assertAlmostEqual(gap["along"], 56.75, delta=0.2)
        self.assertGreaterEqual(gap["width"], 4)
        front_rows = [s for s in payload["seats"] if s["stand"] == "social" and s["row"] <= gap["rows"]]
        self.assertGreater(len(front_rows), 100)
        # Nenhum lugar das fileiras da frente dentro da boca do túnel.
        for seat in front_rows:
            self.assertGreater(abs(seat["along"] - gap["along"]), gap["width"] / 2 - 1e-6, seat["id"])
        # Mais atrás, o corredor continua subindo e há lugares dos dois lados.
        behind = [s for s in payload["seats"] if s["stand"] == "social" and s["row"] == gap["rows"] + 3]
        self.assertTrue(any(s["along"] < gap["along"] for s in behind))
        self.assertTrue(any(s["along"] > gap["along"] for s in behind))
        self.assertIn("social_vao", glb_names())
        self.assertIsNotNone(center)

    def test_ground_reaches_past_the_horizon_so_the_view_has_no_edge(self):
        gltf = glb_json()
        node = next(n for n in gltf["nodes"] if n["name"] == "campo")
        xs, zs = [], []
        for primitive in gltf["meshes"][node["mesh"]]["primitives"]:
            box = gltf["accessors"][primitive["attributes"]["POSITION"]]
            xs += [box["min"][0], box["max"][0]]
            zs += [box["min"][2], box["max"][2]]
        # A câmera enxerga até uns 1200 m (a névoa esconde o resto): o chão tem de passar disso.
        self.assertGreater(max(xs) - min(xs), 4000)
        self.assertGreater(max(zs) - min(zs), 4000)

    def test_size_under_5_mb(self):
        self.assertLess(GLB.stat().st_size, 5 * 1024 * 1024)

    def test_seats_file_matches_config(self):
        payload = json.loads(SEATS.read_text(encoding="utf-8"))
        self.assertEqual(payload["seats"], build_seats(self.config))
        self.assertEqual([s["id"] for s in payload["sectors"]],
                         ["social", "tribuna", "vip", "camarote", "arquibancada", "visitante"])
        self.assertEqual([s["id"] for s in payload["stands"]], ["social", "curva", "curva_camarote", "leste"])
        self.assertGreater(payload["stands"][0]["frontLength"], 100)
        used = {s["sector"] for s in payload["seats"]}
        self.assertEqual(used, {s["id"] for s in payload["sectors"]})

    def test_no_seat_over_the_pitch(self):
        half_l = self.config["pitch"]["length"] / 2
        half_w = self.config["pitch"]["width"] / 2
        for s in build_seats(self.config):
            self.assertFalse(abs(s["x"]) < half_l + 3 and abs(s["z"]) < half_w + 3, s["id"])
