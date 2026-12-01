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


def build_central(c):
    mesh = Mesh("fachada_central")
    front = 1.2
    block(mesh, -CENTER_HALF, CENTER_HALF, 0, CORNICE, front, c["creme"], -3.0)
    block(mesh, -CENTER_HALF, CENTER_HALF, 0, 0.9, front + 0.06, c["base"])
    inner = -from_model(345, 0)[0]
    for u in (-CENTER_HALF + 0.35, -inner, inner, CENTER_HALF - 0.35):
        block(mesh, u - 0.35, u + 0.35, 0.9, CORNICE, front + 0.28, c["branco"])
    for u0, u1 in ((-CENTER_HALF - 0.2, -inner + 0.4), (inner - 0.4, CENTER_HALF + 0.2)):
        for h in (from_model(0, 470)[1], CORNICE - 0.45):
            block(mesh, u0, u1, h, h + 0.45, front + 0.6, c["branco"])
    for side in (-1, 1):
        pavilion(mesh, c, side)

    # Grande frontão curvo no eixo.
    gable = outline_from_model([(345, 282), (372, 274), (374, 232), (398, 214), (436, 218), (446, 176),
                                (440, 150), (472, 144), (482, 124), (512, 116), (528, 94)])
    prism(mesh, gable, front - 0.9, front, c["creme"])
    trim(mesh, c, gable, front)
    for side in (-1, 1):
        for px, py, radius in ((398, 244, 0.95), (455, 170, 0.5)):
            u, h = from_model(px, py)
            disc(mesh, side * -u, h, radius, radius, front + 0.3, c["branco"])
            disc(mesh, side * -u, h, radius * 0.55, radius * 0.55, front + 0.36, c["creme"])
            disc(mesh, side * -u, h, radius * 0.2, radius * 0.2, front + 0.42, c["branco"])
    finial(mesh, c, 0, from_model(0, 100)[1] - 0.2, front, 0.55)

    # Frontão, janelas centrais, sacada e janelas estreitas.
    prism(mesh, [from_model(468, 358), from_model(528, 306), from_model(588, 358)], -0.1, front + 0.55, c["branco"])
    block(mesh, -2.1, 2.1, from_model(0, 372)[1], from_model(0, 357)[1], front + 0.6, c["branco"])
    for px in (499, 557):
        window(mesh, c, from_model(px, 0)[0], from_model(0, 428)[1], from_model(0, 376)[1], 1.35, front, False, 2, 3)
    balcony(mesh, c, 0, from_model(0, 458)[1], from_model(635, 0)[0] * 2, front, 1.25)
    for px in (392, 667):
        u = from_model(px, 0)[0]
        low, high = from_model(0, 452)[1], from_model(0, 366)[1]
        block(mesh, u - 0.72, u + 0.72, low - 0.75, high + 0.25, front + 0.06, c["branco"])
        window(mesh, c, u, low, high, 0.72, front + 0.04, False, 1, 4)
        block(mesh, u - 0.4, u + 0.4, low - 0.6, low - 0.2, front + 0.2, c["azul"])
        prism(mesh, [(u - 0.9, high + 0.25), (u + 0.9, high + 0.25), (u, high + 1.0)], -0.1, front + 0.3, c["branco"])
    # Ornato entre o arco e a sacada.
    for u, ru, rh in ((0, 1.1, 0.55), (-1.5, 0.7, 0.35), (1.5, 0.7, 0.35)):
        disc(mesh, u, from_model(0, 495)[1], ru, rh, front + 0.35, c["branco"])

    # Portal em arco.
    spring = from_model(0, 668)[1]
    outer, inner_u = from_model(698, 0)[0], from_model(662, 0)[0]
    outer_h = from_model(0, 508)[1] - spring
    inner_h = from_model(0, 534)[1] - spring
    ring = arch(0, spring, outer, outer_h, 24) + list(reversed(arch(0, spring, inner_u, inner_h, 24)))
    prism(mesh, ring, -0.1, front + 0.5, c["branco"])
    for side in (-1, 1):
        u = side * (outer + inner_u) / 2
        block(mesh, u - (outer - inner_u) / 2, u + (outer - inner_u) / 2, 0, spring, front + 0.45, c["branco"])
        block(mesh, u - 0.75, u + 0.75, spring - 0.25, spring + 0.2, front + 0.65, c["branco"])
    prism(mesh, [(-inner_u, 0)] + arch(0, spring, inner_u, inner_h, 24) + [(inner_u, 0)], -0.1, front + 0.08,
          c["vidro"])
    for i in range(1, 6):
        u = -inner_u + i * inner_u / 3
        top = spring + inner_h * math.sqrt(max(0, 1 - (u / inner_u) ** 2))
        block(mesh, u - 0.05, u + 0.05, spring, top, front + 0.14, c["ferro"])
    for h in (spring, spring + inner_h * 0.5):
        half = inner_u * math.sqrt(max(0, 1 - ((h - spring) / inner_h) ** 2))
        block(mesh, -half, half, h - 0.07, h + 0.07, front + 0.16, c["ferro"])
    mesh.build()


def build_tiles(c):
    """Painel de azulejos no frontão e faixas das alas (desenho abstrato, sem escudo)."""
    mesh = Mesh("azulejo")
    shape = [from_model(*p) for p in ((470, 332), (470, 254), (494, 246), (498, 208), (528, 168), (558, 208),
                                      (562, 246), (586, 254), (586, 332))]
    prism(mesh, shape, 1.1, 1.38, c["branco"])
    centre_u, centre_h = from_model(528, 262)
    prism(mesh, [(centre_u + (u - centre_u) * 0.9, centre_h + (h - centre_h) * 0.92) for u, h in shape],
          1.1, 1.45, c["azul"])
    for row in range(9):
        h = from_model(0, 322)[1] + row * 0.52
        half = 1.5 if h < from_model(0, 250)[1] else 0.75
        for i in range(-4, 5):
            u = i * 0.42 + (0.21 if row % 2 else 0)
            if abs(u) < half:
                disc(mesh, u, h, 0.13, 0.18, 1.49, c["azul_claro"], 1.4, 6)
    u, h = from_model(528, 214)
    disc(mesh, u, h, 0.72, 0.8, 1.55, c["ouro"], 1.4)
    disc(mesh, u, h, 0.5, 0.58, 1.6, c["ferro"], 1.4)
    for u, kind in wing_bays(HALF, 8):
        if kind == "arco":
            block(mesh, u - 1.8, u + 1.8, 3.55, 4.45, 0.14, c["azul"])
            for i in range(-4, 5):
                disc(mesh, u + i * 0.38, 4.0, 0.12, 0.3, 0.19, c["azul_claro"], 0.1, 6)
    mesh.build()


def wing_bay(mesh, c, u, kind):
    if kind == "arco":
        window(mesh, c, u, 4.8, 6.3, 3.4, 0, True, 3, 2)
        for offset in (-1.15, 0, 1.15):
            window(mesh, c, u + offset, 1.1, 3.0, 0.85, 0, False, 1, 3)
    else:
        for offset in (-0.8, 0.8):
            window(mesh, c, u + offset, 5.2, 7.2, 1.0, 0, False, 1, 3)
        block(mesh, u - 1.6, u + 1.6, 7.5, 7.75, 0.3, c["branco"])
        window(mesh, c, u, 0.1, 2.7, 1.5, 0, False, 1, 0)
        prism(mesh, [(u - 1.5, 3.0), (u + 1.5, 3.0), (u + 1.1, 3.75), (u - 1.1, 3.75)], 0, 0.75, c["telha"])


def build_wings(c):
    mesh = Mesh("fachada_alas")
    for side in (-1, 1):
        u0, u1 = sorted((side * CENTER_HALF, side * HALF))
        block(mesh, u0, u1, 0, 0.9, 0.08, c["base"])
        block(mesh, u0, u1, 8.25, 8.55, 0.4, c["branco"])
        block(mesh, u0, u1, 10.15, 10.45, 0.75, c["telha"])
        block(mesh, u0, u1, 10.45, 10.75, 0.45, c["telha"])
        block(mesh, u0, u1, WING_TOP - 0.25, WING_TOP + 0.25, 0.15, c["branco"])
        # Galeria de pequenos arcos no último andar.
        count = int((u1 - u0) / 1.34)
        for i in range(count):
            u = u0 + (i + 0.5) * (u1 - u0) / count
            prism(mesh, arched(u, 8.75, 9.55, 0.36), -0.1, 0.1, c["vidro"])
            block(mesh, u + 0.5, u + 0.78, 8.55, 10.15, 0.22, c["branco"])
        width = (HALF - CENTER_HALF) / 8
        for i in range(9):
            u = side * (CENTER_HALF + i * width)
            if i:
                block(mesh, u - 0.25, u + 0.25, 0.9, 8.25, 0.18, c["branco"])
            finial(mesh, c, u, WING_TOP + 0.25, 0.1, 0.55)
        # Torreão na ponta.
        end = side * (HALF - 2.4)
        block(mesh, end - 2.6, end + 2.6, WING_TOP, WING_TOP + 1.7, 0.25, c["creme"], -2.0)
        shape = [(end - 2.2, WING_TOP + 1.7), (end - 1.2, WING_TOP + 2.2), (end - 0.8, WING_TOP + 3.1),
                 (end, WING_TOP + 3.5), (end + 0.8, WING_TOP + 3.1), (end + 1.2, WING_TOP + 2.2),
                 (end + 2.2, WING_TOP + 1.7)]
        prism(mesh, shape, -0.5, 0.2, c["creme"])
        trim(mesh, c, shape, 0.2, 0.2)
    for u, kind in wing_bays(HALF, 8):
        wing_bay(mesh, c, u, kind)
    mesh.build()


def build_gate(c):
    """Grade de ferro com os dois medalhões vermelhos e as luminárias."""
    mesh = Mesh("portao")
    half = from_model(662, 0)[0]
    for i in range(int(half * 2 / 0.28) + 1):
        u = -half + i * 0.28
        block(mesh, u - 0.025, u + 0.025, 0.1, 2.0 + 0.35 * math.cos(u / half * math.pi), 1.85, c["ferro"], 1.8)
    for h in (0.35, 1.7):
        block(mesh, -half, half, h, h + 0.1, 1.9, c["ferro"], 1.78)
    for u in (-half * 0.68, half * 0.68):
        disc(mesh, u, 1.1, 0.55, 0.55, 1.95, c["vermelho"], 1.8)
    for u in (-half * 0.4, half * 0.4):
        block(mesh, u - 0.09, u + 0.09, 0, 3.3, 2.0, c["ferro"], 1.82)
        disc(mesh, u, 3.55, 0.3, 0.38, 2.05, c["ferro"], 1.75, 8)
    mesh.build()


def flag(mesh, c, u, h, parts):
    """Mastro com bandeira de 2,6 x 1,7 m; `parts` pinta o pano por cima do fundo."""
    block(mesh, u - 0.06, u + 0.06, h, h + 3.6, 0.62, c["branco"], 0.5)
    parts(u + 0.06, h + 1.9)


def build_flags(c):
    mesh = Mesh("bandeiras")
    green = material("band_verde", (0.0, 0.20, 0.04))
    yellow = material("band_amarelo", (0.75, 0.55, 0.0))

    def brazil(u, h):
        block(mesh, u, u + 2.6, h, h + 1.7, 0.58, green, 0.54)
        prism(mesh, [(u + 0.2, h + 0.85), (u + 1.3, h + 1.55), (u + 2.4, h + 0.85), (u + 1.3, h + 0.15)],
              0.53, 0.61, yellow)
        disc(mesh, u + 1.3, h + 0.85, 0.42, 0.42, 0.63, c["azul"], 0.52)

    def portugal(u, h):
        block(mesh, u, u + 1.0, h, h + 1.7, 0.58, green, 0.54)
        block(mesh, u + 1.0, u + 2.6, h, h + 1.7, 0.58, c["vermelho"], 0.54)
        disc(mesh, u + 1.0, h + 0.85, 0.36, 0.36, 0.62, yellow, 0.52)

    def club(u, h):
        block(mesh, u, u + 2.6, h, h + 1.7, 0.58, c["ferro"], 0.54)
        prism(mesh, [(u, h + 1.7), (u + 0.6, h + 1.7), (u + 2.6, h), (u + 2.0, h)], 0.53, 0.61, c["branco"])

    side = -from_model(218, 0)[0]
    flag(mesh, c, 0, from_model(0, 100)[1] + 0.6, brazil)
    flag(mesh, c, -side, CORNICE + 2.3, portugal)
    flag(mesh, c, side, CORNICE + 2.3, club)
    mesh.build()


def build_body(c):
    """Volume da sede atrás das alas e a calçada."""
    mesh = Mesh("sede")
    depth = BACK - FACE
    mesh.box((MIDDLE, WING_TOP / 2, FACE + depth / 2), (HALF * 2, WING_TOP, depth), c["creme"])
    mesh.box((MIDDLE, WING_TOP + 0.15, FACE + depth / 2), (HALF * 2, 0.3, depth - 0.4), c["laje"])
    for i in range(int(HALF * 2 / 9.5) + 1):
        mesh.box((MIDDLE - HALF + 1 + i * 9.4, WING_TOP + 0.6, FACE + depth / 2), (0.4, 0.7, depth - 1), c["laje"])
    mesh.box((MIDDLE, 0.02, FACE - 3.5), (HALF * 2 + 8, 0.06, 7), material("calcada", (0.30, 0.29, 0.27)))
    mesh.box((MIDDLE, 0.0, FACE - 12), (HALF * 2 + 30, 0.04, 10), material("rua", (0.045, 0.045, 0.05)))
    mesh.build()


def build_facade():
    c = colors()
    build_body(c)
    build_central(c)
    build_tiles(c)
    build_wings(c)
    build_gate(c)
    build_flags(c)
