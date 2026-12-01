"""Gera web/public/stadium.glb e seats.json a partir de data/stadium.json.

Uso: blender --background --factory-startup --python-exit-code 1 --python model/build.py

Tudo é descrito nas coordenadas do site (X comprimento, Y altura, Z largura)
e convertido para o Blender em um único lugar: to_blender().
"""
import json
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from model.seats import build_seats, load_config, offset_path, path_length, point_at  # noqa: E402

OUT = ROOT / "web" / "public"
LINE = 0.12
FACES = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def to_blender(x, y, z):
    return (x, -z, y)


def material(name, rgb, rough=0.9):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (*rgb, 1)
        bsdf.inputs["Roughness"].default_value = rough
    return mat


class Mesh:
    """Acumula peças e vira um único objeto com a origem em `origin`."""

    def __init__(self, name, origin=(0, 0, 0)):
        self.name, self.origin = name, origin
        self.verts, self.faces, self.face_materials, self.materials = [], [], [], []

    def _slot(self, mat):
        if mat not in self.materials:
            self.materials.append(mat)
        return self.materials.index(mat)

    def add(self, points, faces, mat):
        base = len(self.verts)
        ox, oy, oz = self.origin
        self.verts += [to_blender(x - ox, y - oy, z - oz) for x, y, z in points]
        self.faces += [tuple(base + i for i in face) for face in faces]
        self.face_materials += [self._slot(mat)] * len(faces)

    def box(self, center, size, mat):
        cx, cy, cz = center
        hx, hy, hz = (s / 2 for s in size)
        points = [(cx + sx * hx, cy + sy * hy, cz + sz * hz)
                  for sy in (-1, 1) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        self.add(points, FACES, mat)

    def strip(self, start, end, mat, width=LINE, y=0.02):
        """Faixa plana no chão entre dois pontos (x, z)."""
        dx, dz = end[0] - start[0], end[1] - start[1]
        norm = math.hypot(dx, dz)
        px, pz = -dz / norm * width / 2, dx / norm * width / 2
        points = [(start[0] + px, y, start[1] + pz), (end[0] + px, y, end[1] + pz),
                  (end[0] - px, y, end[1] - pz), (start[0] - px, y, start[1] - pz)]
        self.add(points, [(0, 1, 2, 3)], mat)

    def arc(self, center, radius, a0, a1, mat, steps=48):
        points = [(center[0] + radius * math.cos(a0 + (a1 - a0) * i / steps),
                   center[1] + radius * math.sin(a0 + (a1 - a0) * i / steps))
                  for i in range(steps + 1)]
        for a, b in zip(points, points[1:]):
            self.strip(a, b, mat)

    def build(self):
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(self.verts, [], self.faces)
        for mat in self.materials:
            data.materials.append(mat)
        for polygon, index in zip(data.polygons, self.face_materials):
            polygon.material_index = index
        data.update()
        obj = bpy.data.objects.new(self.name, data)
        obj.location = to_blender(*self.origin)
        bpy.context.collection.objects.link(obj)
        return obj


def build_pitch(length, width):
    white = material("linha", (0.85, 0.85, 0.85))
    ground = Mesh("campo")
    ground.box((10, -0.25, 0), (420, 0.4, 380), material("entorno", (0.16, 0.15, 0.14)))
    ground.box((8, -0.22, -2), (172, 0.4, 96), material("grama_borda", (0.05, 0.17, 0.04)))
    stripes = 14
    for i in range(stripes):
        green = (0.04, 0.19, 0.03) if i % 2 else (0.05, 0.25, 0.04)
        x = -length / 2 + (i + 0.5) * length / stripes
        ground.box((x, -0.05, 0), (length / stripes, 0.1, width), material(f"grama{i % 2}", green))
    ground.build()

    lines = Mesh("linhas")
    hl, hw = length / 2, width / 2
    for z in (-hw, hw):
        lines.strip((-hl, z), (hl, z), white)
    for x in (-hl, 0, hl):
        lines.strip((x, -hw), (x, hw), white)
    lines.arc((0, 0), 9.15, 0, math.tau, white)
    lines.box((0, 0.02, 0), (0.25, 0.01, 0.25), white)
    for side in (-1, 1):
        for depth, half in ((16.5, 20.16), (5.5, 9.16)):
            inner = side * (hl - depth)
            lines.strip((inner, -half), (inner, half), white)
            for z in (-half, half):
                lines.strip((side * hl, z), (inner, z), white)
        spot = side * (hl - 11)
        lines.box((spot, 0.02, 0), (0.25, 0.01, 0.25), white)
        opening = math.acos((16.5 - 11) / 9.15)
        middle = math.pi if side > 0 else 0
        lines.arc((spot, 0), 9.15, middle - opening, middle + opening, white, 24)
        for z in (-hw, hw):
            start = math.atan2(-z, -side * hl)
            quadrant = math.floor(start / (math.pi / 2)) * math.pi / 2
            lines.arc((side * hl, z), 1.0, quadrant, quadrant + math.pi / 2, white, 8)
    lines.build()

    goals = Mesh("gols")
    post = material("trave", (0.9, 0.9, 0.9), 0.4)
    for side in (-1, 1):
        x = side * hl
        for z in (-3.66, 3.66):
            goals.box((x, 1.22, z), (0.12, 2.44, 0.12), post)
            goals.box((x + side * 2.0, 1.0, z), (0.06, 2.0, 0.06), post)
            goals.box((x + side * 1.0, 2.2, z), (2.0, 0.06, 0.06), post)
        goals.box((x, 2.44, 0), (0.12, 0.12, 7.44), post)
        goals.box((x + side * 2.0, 2.0, 0), (0.06, 0.06, 7.32), post)
    goals.build()


def build_players(length, width):
    kits = (material("uniforme_a", (0.85, 0.85, 0.85)), material("uniforme_b", (0.45, 0.02, 0.02)))
    skin = material("pele", (0.35, 0.18, 0.09))
    # 4-4-2 em frações de meio campo (x) e de meia largura (z).
    formation = [(0.96, 0)] + [(0.68, z) for z in (-0.65, -0.22, 0.22, 0.65)] \
        + [(0.40, z) for z in (-0.70, -0.25, 0.25, 0.70)] + [(0.13, -0.18), (0.13, 0.18)]
    index = 0
    for team, side in enumerate((-1, 1)):
        for fx, fz in formation:
            x, z = side * fx * length / 2, side * fz * width / 2
            player = Mesh(f"jogador_{index}", (x, 0, z))
            for dz in (-0.12, 0.12):
                player.box((x, 0.45, z + dz), (0.18, 0.9, 0.16), skin)
            player.box((x, 1.2, z), (0.28, 0.65, 0.48), kits[team])
            player.box((x, 1.665, z), (0.22, 0.27, 0.22), skin)
            player.build()
            index += 1
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.11, location=to_blender(0.4, 0.11, 0))
    ball = bpy.context.object
    ball.name = "bola"
    ball.data.materials.append(material("bola", (0.9, 0.9, 0.9), 0.4))


def wall(mesh, a, b, bottom, top, mat):
    """Parede vertical ao longo de uma linha (a e b são a mesma linha, em alturas diferentes)."""
    for (ax, az), (bx, bz) in zip(a, b):
        mesh.add([(ax, bottom, az), (bx, bottom, bz), (bx, top, bz), (ax, top, az)], [(0, 1, 2, 3)], mat)


def segments(line):
    return list(zip(line, line[1:]))


def ribbon(mesh, inner, outer, y, mat):
    """Piso horizontal entre duas linhas paralelas."""
    for (a, b), (c, d) in zip(segments(inner), segments(outer)):
        mesh.add([(a[0], y, a[1]), (b[0], y, b[1]), (d[0], y, d[1]), (c[0], y, c[1])], [(0, 1, 2, 3)], mat)


def build_sector(sector):
    sid = sector["id"]
    front, depth, rise, rows = sector["front"], sector["rowDepth"], sector["rowRise"], sector["rows"]
    total = rows * depth

    steps = Mesh(f"{sid}_degraus")
    tones = (material("concreto_a", (0.30, 0.29, 0.27)), material("concreto_b", (0.36, 0.35, 0.33)))
    for row in range(rows):
        top = sector["baseHeight"] + row * rise
        near, far = offset_path(front, row * depth), offset_path(front, (row + 1) * depth)
        ribbon(steps, near, far, top, tones[row % 2])
        bottom = 0 if row == 0 else top - rise
        for a, b in segments(near):
            wall(steps, [a], [b], bottom, top, tones[row % 2])
    top = sector["baseHeight"] + (rows - 1) * rise
    for end in (0, -1):  # fecha as laterais do setor
        for row in range(rows):
            a = offset_path(front, row * depth)[end]
            b = offset_path(front, (row + 1) * depth)[end]
            wall(steps, [a], [b], 0, sector["baseHeight"] + row * rise, tones[0])
    steps.build()

    back = offset_path(front, total)
    outer = Mesh(f"{sid}_muro")
    white = material("muro", (0.62, 0.61, 0.57))
    for a, b in segments(back):
        wall(outer, [a], [b], 0, top + 1.4, white)
    dark = material("vao", (0.06, 0.06, 0.06))
    outside = offset_path(front, total + 0.05)
    length = path_length(outside)
    for i in range(int(length / 4.5)):
        (a, _), (b, _) = point_at(outside, i * 4.5 + 1.2), point_at(outside, i * 4.5 + 3.2)
        wall(outer, [a], [b], 0.4, 3.6, dark)
    outer.build()

    fence = Mesh(f"{sid}_grade")
    metal = material("grade", (0.05, 0.05, 0.05), 0.5)
    height = sector["fence"]["height"]
    line = offset_path(front, -sector["fence"]["distance"])
    length = path_length(line)
    for i in range(int(length / 0.18) + 1):
        (x, z), _ = point_at(line, i * 0.18)
        fence.box((x, height / 2, z), (0.03, height, 0.03), metal)
    for y in (height, height / 2):
        for a, b in segments(line):
            wall(fence, [a], [b], y - 0.04, y + 0.04, metal)
    fence.build()

    # Piso claro entre a grade e a primeira fileira.
    walk = Mesh(f"{sid}_passeio")
    ribbon(walk, offset_path(front, -sector["fence"]["distance"] + 0.2), front, 0.03,
           material("passeio", (0.22, 0.22, 0.21)))
    walk.build()

    for gap in sector.get("gaps", []):
        build_gap(sector, gap, white, dark)
    if sector["roof"]:
        build_marquee(sector, white)
    if sector.get("canopy"):
        build_canopy(sector, white)
    if sector.get("press"):
        build_press(sector, white, dark)
    build_rim(sector, white)


def portion(line, start, end, step=3.0):
    """Trecho da linha entre `start` e `end` metros, em pontos próximos."""
    end = min(end, path_length(line))
    count = max(1, math.ceil((end - start) / step))
    return [point_at(line, start + (end - start) * i / count)[0] for i in range(count + 1)]


def build_gap(sector, gap, white, dark):
    """Boca de acesso na frente da arquibancada."""
    mesh = Mesh(f"{sector['id']}_vao")
    front = sector["front"]
    height = sector["baseHeight"] + gap["rows"] * sector["rowRise"] - 0.1
    a, b = gap["along"] - gap["width"] / 2, gap["along"] + gap["width"] / 2
    for distance, top, mat, margin in ((-0.12, height, dark, 0), (-0.2, 0.35, white, 0.4)):
        line = portion(offset_path(front, distance), a - margin, b + margin)
        bottom = height if mat is white else 0
        for p, q in segments(line):
            wall(mesh, [p], [q], bottom, bottom + top, mat)
    mesh.build()


def cross_strips(mesh, line, step, near, y, thickness, height, mat):
    """Peças atravessadas (nervuras, colunas) a cada `step` metros da linha."""
    length = path_length(line)
    for i in range(int(length / step) + 1):
        (x0, z0), (nx, nz) = point_at(line, min(i * step, length))
        px, pz = -nz * thickness / 2, nx * thickness / 2
        end = (x0 + nx * near, z0 + nz * near)
        corners = [(x0 - px, z0 - pz), (end[0] - px, end[1] - pz), (end[0] + px, end[1] + pz), (x0 + px, z0 + pz)]
        points = [(x, yy, z) for yy in (y, y + height) for x, z in corners]
        mesh.add(points, FACES, mat)


def build_marquee(sector, white):
    info, front = sector["roof"], sector["front"]
    total = sector["rows"] * sector["rowDepth"]
    roof = Mesh(f"{sector['id']}_cobertura")
    slab = material("cobertura", (0.40, 0.40, 0.38))
    span = info["depth"] + 3.0
    near = offset_path(front, total - info["depth"])
    far = offset_path(front, total - info["depth"] + span)
    y = info["height"]
    ribbon(roof, near, far, y, slab)
    cross_strips(roof, near, 5.4, span, y, 0.35, 0.9, white)
    for line in (near, far):  # testeiras
        for a, b in segments(line):
            wall(roof, [a], [b], y - 0.25, y + (1.0 if line is near else 0.9), white)
    # Treliça sobre a borda da frente.
    steel = material("trelica", (0.30, 0.31, 0.32), 0.5)
    for a, b in segments(near):
        wall(roof, [a], [b], y + 2.0, y + 2.12, steel)
    cross_strips(roof, near, 2.7, 0.12, y + 1.0, 0.12, 1.0, steel)
    # Colunas atrás da última fileira: não ficam na frente de nenhum lugar.
    cross_strips(roof, offset_path(front, total + 0.1), 11.35, 0.45, 0, 0.45, y, white)
    roof.build()


def build_canopy(sector, white):
    """Cobertura leve no alto de um trecho da curva."""
    front, info = sector["front"], sector["canopy"]
    total = sector["rows"] * sector["rowDepth"]
    height = sector["baseHeight"] + sector["rows"] * sector["rowRise"] + 3.2
    near = portion(offset_path(front, total - 5.0), info["from"], info["to"])
    far = portion(offset_path(front, total + 1.0), info["from"], info["to"])
    count = min(len(near), len(far))
    mesh = Mesh(f"{sector['id']}_cobertura")
    ribbon(mesh, near[:count], far[:count], height, material("cobertura", (0.40, 0.40, 0.38)))
    for a, b in segments(near):
        wall(mesh, [a], [b], height - 0.2, height + 0.4, white)
    cross_strips(mesh, far, 6.0, 0.3, 0, 0.3, height, white)
    mesh.build()


def build_press(sector, white, dark):
    """Cabines de imprensa no alto da arquibancada."""
    front, info = sector["front"], sector["press"]
    total = sector["rows"] * sector["rowDepth"]
    base = sector["baseHeight"] + sector["rows"] * sector["rowRise"] + 0.2
    mesh = Mesh(f"{sector['id']}_cabines")
    face = portion(offset_path(front, total - 0.4), info["from"], info["to"])
    back = portion(offset_path(front, total + 3.0), info["from"], info["to"])
    for line in (face, back):
        for a, b in segments(line):
            wall(mesh, [a], [b], base, base + 3.4, white)
    glass = portion(offset_path(front, total - 0.5), info["from"] + 1, info["to"] - 1)
    for a, b in segments(glass):
        wall(mesh, [a], [b], base + 1.2, base + 2.6, dark)
    count = min(len(face), len(back))
    ribbon(mesh, face[:count], back[:count], base + 3.4, white)
    mesh.build()


def build_rim(sector, white):
    """Arremate no topo do muro: colunetas e viga contínua."""
    total = sector["rows"] * sector["rowDepth"]
    top = sector["baseHeight"] + (sector["rows"] - 1) * sector["rowRise"] + 1.4
    line = offset_path(sector["front"], total)
    mesh = Mesh(f"{sector['id']}_arremate")
    if not sector["roof"]:
        cross_strips(mesh, line, 3.6, 0.5, top, 0.5, 1.5, white)
        for a, b in segments(line):
            wall(mesh, [a], [b], top + 1.5, top + 1.9, white)
        mesh.build()


def build_dugouts():
    """Bancos de reservas junto à lateral leste."""
    mesh = Mesh("bancos")
    shell = material("banco", (0.02, 0.18, 0.08), 0.4)
    white = material("muro", (0.62, 0.61, 0.57))
    for x in (-14, 14):
        mesh.box((x, 1.9, 37.8), (8, 0.15, 1.8), shell)
        mesh.box((x, 0.95, 38.65), (8, 1.9, 0.1), shell)
        for dx in (-4, 4):
            mesh.box((x + dx, 0.95, 37.8), (0.12, 1.9, 1.8), white)
    mesh.build()


def build_clubhouse():
    """Sede atrás da Social: bloco branco com telhado e janelas (fachada simplificada)."""
    house = Mesh("sede")
    white = material("sede", (0.80, 0.78, 0.70))
    tile = material("telha", (0.35, 0.09, 0.04))
    glass = material("janela", (0.05, 0.09, 0.12), 0.3)
    x0, x1, z_back, z_face = -54.0, 60.0, -63.0, -76.8
    middle, length = (x0 + x1) / 2, x1 - x0
    house.box((middle, 4.5, (z_back + z_face) / 2), (length, 9, z_back - z_face), white)
    house.box((middle, 9.4, (z_back + z_face) / 2), (length + 1, 0.8, z_back - z_face + 1), tile)
    house.box((middle, 6.5, z_face + 4), (18, 13, 8.4), white)
    house.box((middle, 13.4, z_face + 4), (19, 0.8, 9.4), tile)
    for i in range(int(length / 5)):
        x = x0 + 2.5 + i * 5
        for y in (2.4, 6.2):
            house.box((x, y, z_face - 0.3 if abs(x - middle) < 9 else z_face), (1.8, 2.4, 0.2), glass)
    for i in range(int(length / 6) + 1):
        x = x0 + i * 6
        for z in (z_face, z_back):
            house.box((x, 10.6, z), (0.7, 1.6, 0.7), white)
            house.box((x, 11.8, z), (0.3, 0.8, 0.3), white)
    house.build()


def build_south_end():
    """Lado aberto: placar sobre duas torres e mastro, atrás do gol sul."""
    board = Mesh("placar")
    steel = material("aco", (0.12, 0.12, 0.13), 0.5)
    for z in (-6.5, 6.5):
        for dz in (-0.9, 0.9):
            board.box((-68, 5.5, z + dz), (0.35, 11, 0.35), steel)
        for y in range(1, 11, 2):
            board.box((-68, y, z), (0.2, 0.2, 1.8), steel)
    board.box((-68, 11.5, 0), (0.8, 6, 18), material("tela", (0.01, 0.01, 0.012), 0.3))
    board.build()
    pole = Mesh("mastro")
    pole.box((-64, 11, 0), (0.3, 22, 0.3), material("mastro", (0.8, 0.8, 0.8), 0.4))
    pole.box((-64, 21, 1.8), (0.08, 1.8, 3.2), material("bandeira", (0.02, 0.2, 0.05)))
    pole.build()


def main():
    config = load_config(str(ROOT / "data" / "stadium.json"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    length, width = config["pitch"]["length"], config["pitch"]["width"]
    build_pitch(length, width)
    build_players(length, width)
    build_south_end()
    build_clubhouse()
    build_dugouts()
    for sector in config["sectors"]:
        build_sector(sector)

    OUT.mkdir(parents=True, exist_ok=True)
    payload = {"sectors": [{"id": s["id"], "name": s["name"], "seated": s["seated"], "rows": s["rows"],
                            "frontLength": round(path_length(s["front"]), 2)}
                           for s in config["sectors"]],
               "seats": build_seats(config)}
    (OUT / "seats.json").write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    bpy.ops.export_scene.gltf(filepath=str(OUT / "stadium.glb"), export_format="GLB", export_yup=True)
    print(f"OK: {len(payload['seats'])} lugares")


main()
