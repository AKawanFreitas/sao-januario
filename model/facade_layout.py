"""Medidas da fachada neocolonial, sem bpy.

Coordenadas da fachada: `u` para a direita de quem olha da rua, `h` para cima, em metros.
As proporções do corpo central vêm da foto de uma maquete (em pixels).
"""
import math

CENTER_HALF = 14.0
AXIS_PX, GROUND_PX = 528, 745
SCALE = CENTER_HALF / (962 - AXIS_PX)


def from_model(px, py):
    """Converte um ponto da foto da maquete para (u, h)."""
    return ((px - AXIS_PX) * SCALE, (GROUND_PX - py) * SCALE)


def arch(u, spring, radius_u, radius_h, steps=16):
    """Pontos de um arco (meia elipse) da esquerda para a direita."""
    return [(u - radius_u * math.cos(math.pi * i / steps), spring + radius_h * math.sin(math.pi * i / steps))
            for i in range(steps + 1)]


def wing_bays(half_length, per_side):
    """Vãos das duas alas: janelão em arco e porta se alternam a partir do centro."""
    width = (half_length - CENTER_HALF) / per_side
    bays = []
    for i in range(per_side):
        u = CENTER_HALF + (i + 0.5) * width
        kind = "arco" if i % 2 == 0 else "porta"
        bays += [(u, kind), (-u, kind)]
    return bays
