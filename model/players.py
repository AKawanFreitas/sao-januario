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


def figure(name, shirt, shorts, socks, sash, stride):
    """Jogador de 1,80 m virado para +x; `stride` abre as pernas em corrida."""
    mesh = Mesh(name)
    skin = material("pele", (0.35, 0.17, 0.09), 0.7)
    hair = material("cabelo", (0.02, 0.012, 0.006), 0.8)
    boot = material("chuteira", (0.015, 0.015, 0.015), 0.4)
    for side in (-1, 1):
        step = side * stride
        hip = (0, 0.93, side * 0.095)
        knee = (step * 0.55 + abs(stride) * 0.12, 0.52, side * 0.11)
        ankle = (step, 0.09, side * 0.115)
        tube(mesh, hip, knee, 0.082, 0.058, skin)
        tube(mesh, hip, ((hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2 + 0.04, side * 0.103), 0.098, 0.086, shorts)
        tube(mesh, knee, ankle, 0.06, 0.042, socks)
        ball(mesh, (ankle[0] + 0.06, 0.055, ankle[2]), 0.14, 0.055, 0.065, boot, 4)
    tube(mesh, (0, 0.86, 0), (0, 1.02, 0), 0.165, 0.15, shorts)
    tube(mesh, (0, 1.0, 0), (0.01, 1.44, 0), 0.15, 0.19, shirt)
    ball(mesh, (0.01, 1.44, 0), 0.155, 0.085, 0.225, shirt, 4)
    if sash:
        for x in (0.185, -0.16):
            mesh.add([(x, 1.46, -0.17), (x, 1.46, -0.07), (x * 0.9, 1.02, 0.15), (x * 0.9, 1.02, 0.05)],
                     [(0, 1, 2, 3)], sash)
    for side in (-1, 1):
        shoulder = (0, 1.42, side * 0.22)
        elbow = (-side * stride * 0.45, 1.13, side * 0.29)
        hand = (-side * stride * 0.55 + abs(stride) * 0.25, 0.87 + abs(stride) * 0.2, side * 0.31)
        tube(mesh, shoulder, ((shoulder[0] + elbow[0]) / 2, 1.28, side * 0.26), 0.068, 0.052, shirt)
        tube(mesh, shoulder, elbow, 0.05, 0.038, skin)
        tube(mesh, elbow, hand, 0.037, 0.028, skin)
        ball(mesh, hand, 0.035, 0.045, 0.03, skin, 4)
    tube(mesh, (0.01, 1.47, 0), (0.015, 1.56, 0), 0.055, 0.05, skin)
    ball(mesh, (0.02, 1.665, 0), 0.105, 0.125, 0.095, skin)
    ball(mesh, (0.0, 1.715, 0), 0.115, 0.085, 0.105, hair, 4)
    obj = mesh.build()
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    data = obj.data
    bpy.data.objects.remove(obj)
    return data


def build_players(length, width):
    white = material("uniforme_branco", (0.80, 0.80, 0.80), 0.6)
    black = material("uniforme_preto", (0.012, 0.012, 0.014), 0.6)
    blue = material("uniforme_azul", (0.02, 0.09, 0.42), 0.6)
    yellow = material("goleiro_amarelo", (0.75, 0.50, 0.0), 0.6)
    green = material("goleiro_verde", (0.0, 0.35, 0.10), 0.6)
    kits = [(white, black, white, black), (blue, white, blue, None)]
    meshes = [[figure(f"atleta_{t}_{i}", *kit, stride) for i, stride in enumerate((0.04, 0.34))]
              for t, kit in enumerate(kits)]
    keepers = [figure("goleiro_0", yellow, black, yellow, None, 0.12),
               figure("goleiro_1", green, black, green, None, 0.12)]
    # 4-4-2 em frações de meio campo (x) e de meia largura (z).
    formation = [(0.96, 0)] + [(0.68, z) for z in (-0.65, -0.22, 0.22, 0.65)] \
        + [(0.40, z) for z in (-0.70, -0.25, 0.25, 0.70)] + [(0.13, -0.18), (0.13, 0.18)]
    index = 0
    for team, side in enumerate((-1, 1)):
        for number, (fx, fz) in enumerate(formation):
            # Pequeno desencontro para não parecer um tabuleiro.
            jitter = math.sin(index * 12.9898) * 1.4 if number else 0
            x, z = side * fx * length / 2 + jitter, side * fz * width / 2 - jitter
            data = keepers[team] if number == 0 else meshes[team][(number + team) % 2]
            player = bpy.data.objects.new(f"jogador_{index}", data)
            player.location = (x, -z, 0)
            player.rotation_euler = (0, 0, math.atan2(z, -x))  # virado para a bola
            bpy.context.collection.objects.link(player)
            index += 1
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.11, location=(0.4, 0, 0.13))
    match_ball = bpy.context.object
    match_ball.name = "bola"
    match_ball.data.materials.append(material("bola", (0.9, 0.9, 0.9), 0.4))
