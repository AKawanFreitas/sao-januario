"""Jogadores com formas arredondadas. Cada variação é uma malha só, repetida pelo campo."""
import math

import bpy

from model.geometry import Mesh, material

SIDES = 8


def tube(mesh, start, end, r0, r1, mat):
    """Tronco de cone entre dois pontos (x frente, y altura, z lado)."""
    ax, ay, az = (e - s for s, e in zip(start, end))
    length = math.sqrt(ax * ax + ay * ay + az * az)
    ax, ay, az = ax / length, ay / length, az / length
    # Dois vetores perpendiculares ao eixo.
    ux, uy, uz = (0, -az, ay) if abs(ax) < 0.9 else (-az, 0, ax)
    norm = math.sqrt(ux * ux + uy * uy + uz * uz)
    ux, uy, uz = ux / norm, uy / norm, uz / norm
    vx, vy, vz = ay * uz - az * uy, az * ux - ax * uz, ax * uy - ay * ux
    points = []
    for (cx, cy, cz), radius in ((start, r0), (end, r1)):
        for i in range(SIDES):
            c, s = math.cos(math.tau * i / SIDES) * radius, math.sin(math.tau * i / SIDES) * radius
            points.append((cx + ux * c + vx * s, cy + uy * c + vy * s, cz + uz * c + vz * s))
    faces = [(i, (i + 1) % SIDES, (i + 1) % SIDES + SIDES, i + SIDES) for i in range(SIDES)]
    faces += [tuple(reversed(range(SIDES))), tuple(range(SIDES, 2 * SIDES))]
    mesh.add(points, faces, mat)


def ball(mesh, center, rx, ry, rz, mat, rings=6):
    cx, cy, cz = center
    points = []
    for j in range(rings + 1):
        a = -math.pi / 2 + math.pi * j / rings
        for i in range(SIDES):
            b = math.tau * i / SIDES
            points.append((cx + rx * math.cos(a) * math.cos(b), cy + ry * math.sin(a),
                           cz + rz * math.cos(a) * math.sin(b)))
    faces = [(j * SIDES + i, j * SIDES + (i + 1) % SIDES, (j + 1) * SIDES + (i + 1) % SIDES, (j + 1) * SIDES + i)
             for j in range(rings) for i in range(SIDES)]
    mesh.add(points, faces, mat)
