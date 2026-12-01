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


def balcony(mesh, c, u, h, width, front, depth):
    """Sacada com laje, balaústres, corrimão e mísulas."""
    half = width / 2
    block(mesh, u - half, u + half, h - 0.28, h, front + depth, c["branco"])
    block(mesh, u - half, u + half, h + 0.92, h + 1.1, front + depth, c["branco"])
    count = max(2, int(width / 0.42))
    for i in range(count + 1):
        x = u - half + 0.1 + i * (width - 0.2) / count
        block(mesh, x - 0.08, x + 0.08, h, h + 0.95, front + depth - 0.05, c["branco"], front + depth - 0.22)
    for x in (u - half + 0.45, u + half - 0.45):
        block(mesh, x - 0.22, x + 0.22, h - 0.95, h - 0.28, front + depth * 0.6, c["branco"])


def finial(mesh, c, u, h, front, size=1.0):
    """Pináculo em forma de urna."""
    block(mesh, u - 0.42 * size, u + 0.42 * size, h, h + 0.7 * size, front, c["branco"], front - 0.84 * size)
    disc(mesh, u, h + 1.25 * size, 0.46 * size, 0.58 * size, front - 0.12, c["creme"], front - 0.72 * size, 12)
    block(mesh, u - 0.28 * size, u + 0.28 * size, h + 1.75 * size, h + 1.95 * size, front - 0.14, c["branco"],
          front - 0.7 * size)
    disc(mesh, u, h + 2.35 * size, 0.13 * size, 0.45 * size, front - 0.3, c["branco"], front - 0.55 * size, 8)


def outline_from_model(points):
    """Meio contorno da maquete (lado esquerdo, até o eixo) espelhado para o lado direito."""
    left = [from_model(px, py) for px, py in points]
    return left + [(-u, h) for u, h in reversed(left[:-1])]


def trim(mesh, c, outline, front, width=0.28):
    """Moldura branca ao longo de um contorno aberto."""
    for (u0, h0), (u1, h1) in zip(outline, outline[1:]):
        du, dh = u1 - u0, h1 - h0
        length = math.hypot(du, dh) or 1
        nu, nh = -dh / length * width, du / length * width
        prism(mesh, [(u0, h0), (u1, h1), (u1 + nu, h1 + nh), (u0 + nu, h0 + nh)], front - 0.4, front + 0.18,
              c["branco"])


def pavilion(mesh, c, side):
    """Corpo lateral do bloco central; `side` é -1 (esquerda) ou 1."""
    front = 1.2
    u = side * -from_model(218, 0)[0]
    # Janela oval e dois óculos.
    h = from_model(0, 428)[1]
    disc(mesh, u, h, 0.95, 1.35, front + 0.1, c["branco"])
    disc(mesh, u, h, 0.62, 1.02, front + 0.16, c["vidro"])
    disc(mesh, u, h + 1.55, 0.5, 0.4, front + 0.12, c["branco"])
    for offset in (-1.9, 1.9):
        disc(mesh, u + offset, h, 0.72, 0.72, front + 0.1, c["branco"])
        disc(mesh, u + offset, h, 0.4, 0.4, front + 0.16, c["vidro"])
    # Janela em arco com sacada e, no térreo, a janela tripla.
    window(mesh, c, u, from_model(0, 598)[1] + 0.2, from_model(0, 560)[1], 1.75, front, True, 2, 2)
    balcony(mesh, c, u, from_model(0, 632)[1], 4.2, front, 0.8)
    low, high = from_model(0, 735)[1], from_model(0, 668)[1]
    block(mesh, u - 2.75, u + 2.75, low - 0.3, high + 0.55, front + 0.05, c["branco"])
    window(mesh, c, u, low, high, 1.9, front + 0.02, False, 2, 3)
    for offset in (-1.95, 1.95):
        window(mesh, c, u + offset, low, high - 0.35, 0.95, front + 0.02, True, 1, 2)
    # Frontão pequeno sobre a cornija, com medalhão.
    shape = [(-1.9, CORNICE), (-1.9, CORNICE + 0.7), (-1.35, CORNICE + 0.9), (-1.35, CORNICE + 1.8),
             (-0.75, CORNICE + 2.35), (0.75, CORNICE + 2.35), (1.35, CORNICE + 1.8), (1.35, CORNICE + 0.9),
             (1.9, CORNICE + 0.7), (1.9, CORNICE)]
    prism(mesh, [(u + du, h) for du, h in shape], front - 0.7, front - 0.1, c["creme"])
    trim(mesh, c, [(u + du, h) for du, h in shape][1:-1], front - 0.1, 0.22)
    disc(mesh, u, CORNICE + 1.35, 0.45, 0.6, front + 0.05, c["branco"], front - 0.2)
    for du in (-3.6, 3.6):
        finial(mesh, c, u + du, CORNICE + 0.3, front + 0.05)
