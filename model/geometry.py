"""Peças básicas para montar geometria nas coordenadas do site (X comprimento, Y altura, Z largura)."""
import math

import bpy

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

    def strip(self, start, end, mat, width=LINE, y=0.045):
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
