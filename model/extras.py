"""Redes, bandeirinhas e bancos de reservas."""
import math

from model.geometry import Mesh, material
from model.players import ball, tube

NET = 0.014


def build_nets(length):
    mesh = Mesh("redes")
    cord = material("rede", (0.75, 0.76, 0.78), 0.8)
    for side in (-1, 1):
        x, back = side * length / 2, side * (length / 2 + 2.0)
        for i in range(32):  # cordas do fundo e do teto
            z = -3.66 + i * 7.32 / 31
            mesh.box((back, 1.0, z), (NET, 2.0, NET), cord)
            tube(mesh, (x, 2.44, z), (back, 2.0, z), NET / 2, NET / 2, cord)
        for j in range(9):
            mesh.box((back, j * 0.25, 0), (NET, NET, 7.32), cord)
            mesh.box(((x + back) / 2, j * 0.25, -3.66), (2.0, NET, NET), cord)
            mesh.box(((x + back) / 2, j * 0.25, 3.66), (2.0, NET, NET), cord)
        for i in range(9):
            depth = x + side * i * 0.25
            top = 2.44 - 0.44 * i / 8
            for z in (-3.66, 3.66):
                mesh.box((depth, top / 2, z), (NET, top, NET), cord)
            mesh.box((depth, top, 0), (NET, NET, 7.32), cord)
    mesh.build()


def build_corner_flags(length, width):
    mesh = Mesh("bandeirinhas")
    pole = material("haste", (0.85, 0.85, 0.85), 0.5)
    cloth = material("pano", (0.75, 0.55, 0.0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * length / 2, sz * width / 2
            tube(mesh, (x, 0, z), (x, 1.5, z), 0.02, 0.02, pole)
            mesh.add([(x, 1.5, z), (x - sx * 0.45, 1.36, z), (x, 1.22, z)], [(0, 1, 2)], cloth)
    mesh.build()


def build_dugouts():
    """Bancos cobertos junto à lateral leste, com cadeiras e estrutura tubular."""
    mesh = Mesh("bancos")
    frame = material("banco_estrutura", (0.75, 0.76, 0.78), 0.35)
    shell = material("banco_cobertura", (0.10, 0.16, 0.22), 0.15)
    seat = material("banco_assento", (0.012, 0.012, 0.014), 0.5)
    floor = material("banco_piso", (0.16, 0.16, 0.15))
    length, front, back = 8.0, 36.9, 38.7
    # Perfil curvo da cobertura: (z, altura), do fundo até a beirada da frente.
    profile = [(back, 0.0), (back + 0.12, 0.8), (back, 1.5), (back - 0.35, 1.95), (back - 0.9, 2.2),
               (front + 0.25, 2.18), (front - 0.15, 2.0)]
    for x in (-14, 14):
        mesh.box((x, 0.06, (front + back) / 2), (length + 0.4, 0.1, back - front + 0.3), floor)
        for (z0, y0), (z1, y1) in zip(profile, profile[1:]):
            mesh.add([(x - length / 2, y0, z0), (x + length / 2, y0, z0), (x + length / 2, y1, z1),
                      (x - length / 2, y1, z1)], [(0, 1, 2, 3)], shell)
        for i in range(5):
            xx = x - length / 2 + i * length / 4
            for (z0, y0), (z1, y1) in zip(profile, profile[1:]):
                tube(mesh, (xx, y0, z0), (xx, y1, z1), 0.04, 0.04, frame)
        tube(mesh, (x - length / 2, 2.0, front - 0.15), (x + length / 2, 2.0, front - 0.15), 0.05, 0.05, frame)
        for side in (-1, 1):  # laterais fechadas
            xx = x + side * length / 2
            mesh.add([(xx, y, z) for z, y in profile] + [(xx, 0.0, front + 0.5)],
                     [tuple(range(len(profile) + 1))], shell)
        for i in range(11):
            xx = x - length / 2 + 0.55 + i * 0.69
            mesh.box((xx, 0.55, 37.95), (0.52, 0.08, 0.5), seat)
            mesh.box((xx, 0.95, 38.25), (0.52, 0.75, 0.1), seat)
            ball(mesh, (xx, 1.33, 38.25), 0.24, 0.1, 0.06, seat, 4)
            mesh.box((xx, 0.3, 38.0), (0.08, 0.5, 0.08), frame)
    mesh.build()
