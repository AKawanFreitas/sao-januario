"""Redes, bandeirinhas e bancos de reservas."""
import math

from model.geometry import Mesh, material
from model.players import tube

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
