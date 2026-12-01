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
