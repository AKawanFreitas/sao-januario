"""Fachada neocolonial da sede, voltada para a rua (oeste), atrás da Social."""
import math

from model.facade_layout import CENTER_HALF, arch, from_model, wing_bays
from model.geometry import Mesh, material

MIDDLE = 3.0          # x do eixo da fachada
FACE = -76.8          # z do plano da rua
BACK = -63.0
HALF = 57.0
WING_TOP = 11.0
CORNICE = 15.0


def colors():
    return {
        "creme": material("fach_creme", (0.88, 0.73, 0.50)),
        "branco": material("fach_branco", (0.93, 0.90, 0.80)),
        "vidro": material("fach_vidro", (0.025, 0.040, 0.055), 0.25),
        "azul": material("fach_azul", (0.030, 0.10, 0.40), 0.4),
        "azul_claro": material("fach_azul_claro", (0.28, 0.45, 0.72), 0.4),
        "telha": material("fach_telha", (0.38, 0.07, 0.035)),
        "ferro": material("fach_ferro", (0.015, 0.015, 0.018), 0.5),
        "ouro": material("fach_ouro", (0.55, 0.36, 0.05), 0.4),
        "vermelho": material("fach_vermelho", (0.45, 0.01, 0.01)),
        "base": material("fach_base", (0.12, 0.11, 0.10)),
        "laje": material("fach_laje", (0.28, 0.27, 0.25)),
    }


def point(u, h, d):
    """(direita, altura, saliência) -> coordenadas do site."""
    return (MIDDLE - u, h, FACE - d)


def prism(mesh, outline, back, front, mat):
    """Extrusão de um contorno [(u, h)] entre as saliências `back` e `front`."""
    n = len(outline)
    points = [point(u, h, back) for u, h in outline] + [point(u, h, front) for u, h in outline]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    mesh.add(points, faces, mat)


def block(mesh, u0, u1, h0, h1, front, mat, back=-0.3):
    prism(mesh, [(u0, h0), (u1, h0), (u1, h1), (u0, h1)], back, front, mat)


def disc(mesh, u, h, ru, rh, front, mat, back=-0.1, steps=20):
    prism(mesh, [(u + ru * math.cos(math.tau * i / steps), h + rh * math.sin(math.tau * i / steps))
                 for i in range(steps)], back, front, mat)


def arched(u, h0, spring, half):
    """Contorno de um vão com topo em arco."""
    return [(u - half, h0)] + arch(u, spring, half, half, 12) + [(u + half, h0)]


def window(mesh, c, u, h0, h1, width, front, round_top=False, columns=2, rows=3):
    """Janela com moldura branca, vidro e caixilhos. `h1` é o topo (ou o início do arco)."""
    half = width / 2
    if round_top:
        prism(mesh, arched(u, h0 - 0.18, h1, half + 0.18), -0.1, front + 0.08, c["branco"])
        prism(mesh, arched(u, h0, h1, half), -0.1, front + 0.12, c["vidro"])
    else:
        block(mesh, u - half - 0.18, u + half + 0.18, h0 - 0.18, h1 + 0.18, front + 0.08, c["branco"])
        block(mesh, u - half, u + half, h0, h1, front + 0.12, c["vidro"])
    for i in range(1, columns + 1):
        x = u - half + i * width / (columns + 1)
        block(mesh, x - 0.035, x + 0.035, h0, h1 + (half * 0.8 if round_top else 0), front + 0.15, c["branco"])
    for i in range(1, rows + 1):
        y = h0 + i * (h1 - h0) / (rows + 1)
        block(mesh, u - half, u + half, y - 0.035, y + 0.035, front + 0.15, c["branco"])
