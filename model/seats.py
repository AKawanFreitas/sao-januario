"""Valida data/stadium.json e calcula a posição de cada lugar (sem bpy).

Cada arquibancada (`sectors` no arquivo) é descrita pela linha da frente (`front`), uma lista
de pontos [x, z] em metros, percorrida do lado oeste para o norte e depois para o leste. As
fileiras são cópias dessa linha afastadas do campo. O setor do ingresso (`ticket`) pode mudar
em trechos da arquibancada (`areas`).
"""
import json
import math

EYE_SEATED = 1.20
EYE_STANDING = 1.65
EYE_BOX = 1.45  # cadeira alta de camarote
BOX_FLOOR_GAP = 0.1  # piso do camarote acima da última fileira
BOX_SEAT_DEPTH = 0.9  # cadeiras atrás do guarda-corpo
BOX_PLACE_SPACING = 0.6


def _number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} deve ser um número (recebido: {value!r})")


def _positive(value, name):
    _number(value, name)
    if value <= 0:
        raise ValueError(f"{name} deve ser maior que zero (recebido: {value!r})")


def _group(sector, group, keys, optional=False):
    value = sector.get(group)
    if value is None and optional:
        return
    for key in keys:
        _positive((value or {}).get(key), f"{sector.get('id')}.{group}.{key}")


def validate(config):
    for key in ("length", "width"):
        _positive(config.get("pitch", {}).get(key), f"pitch.{key}")
    if not config.get("sectors"):
        raise ValueError("sectors está vazio")
    for sector in config["sectors"]:
        prefix = sector.get("id", "?")
        for key in ("id", "name"):
            if not isinstance(sector.get(key), str) or not sector[key]:
                raise ValueError(f"{prefix}.{key} deve ser um texto")
        if not isinstance(sector.get("seated"), bool):
            raise ValueError(f"{prefix}.seated deve ser true ou false")
        for key in ("rows", "rowDepth", "rowRise", "baseHeight", "seatSpacing"):
            _positive(sector.get(key), f"{prefix}.{key}")
        if not isinstance(sector["rows"], int):
            raise ValueError(f"{prefix}.rows deve ser inteiro")
        front = sector.get("front")
        if not isinstance(front, list) or len(front) < 2:
            raise ValueError(f"{prefix}.front precisa de ao menos dois pontos")
        _group(sector, "fence", ("distance", "height"))
        _group(sector, "roof", ("height", "depth"), optional=True)
        _group(sector, "aisle", ("every", "width"), optional=True)
        columns = (sector.get("roof") or {}).get("columns")
        if columns is not None:
            for key in ("every", "depth", "size"):
                _positive(columns.get(key), f"{prefix}.roof.columns.{key}")
        boxes = sector.get("boxes")
        if boxes is not None:
            _number(boxes.get("from"), f"{prefix}.boxes.from")
            for key in ("to", "width", "places"):
                _positive(boxes.get(key), f"{prefix}.boxes.{key}")
        for area in sector.get("areas", []):
            _number(area.get("from"), f"{prefix}.areas.from")
            _positive(area.get("to"), f"{prefix}.areas.to")
            if not area.get("ticket") or area["from"] >= area["to"]:
                raise ValueError(f"{prefix}.areas precisa de ticket e de from menor que to")
        for gap in sector.get("gaps", []):
            for key in ("along", "width", "rows"):
                _positive(gap.get(key), f"{prefix}.gaps.{key}")


def load_config(path):
    with open(path, encoding="utf-8") as file:
        config = json.load(file)
    validate(config)
    return config


def _normal(a, b):
    """Normal unitária do trecho a->b, apontando para fora do campo."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dz)
    return (dz / length, -dx / length)


def offset_path(points, distance):
    """Copia a linha afastada `distance` metros do campo (negativo: para dentro)."""
    normals = [_normal(a, b) for a, b in zip(points, points[1:])]
    result = []
    for i, (x, z) in enumerate(points):
        before = normals[max(i - 1, 0)]
        after = normals[min(i, len(normals) - 1)]
        # Junção em meia-esquadria: mantém a distância nos dois trechos.
        scale = distance / (1 + before[0] * after[0] + before[1] * after[1])
        result.append((x + (before[0] + after[0]) * scale, z + (before[1] + after[1]) * scale))
    return result


def path_length(points):
    return sum(math.dist(a, b) for a, b in zip(points, points[1:]))


def point_at(points, distance):
    """Ponto a `distance` metros do início e a normal do trecho onde ele cai."""
    for a, b in zip(points, points[1:]):
        length = math.dist(a, b)
        if distance <= length or b is points[-1]:
            t = distance / length
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), _normal(a, b)
        distance -= length
    raise ValueError("linha vazia")


def _in_aisle(along, aisle):
    if not aisle:
        return False
    position = along % aisle["every"]
    return min(position, aisle["every"] - position) < aisle["width"] / 2


def _in_gap(row, along, gaps):
    """Vãos de acesso: tiram os lugares das primeiras fileiras."""
    return any(row <= g["rows"] and abs(along - g["along"]) <= g["width"] / 2 for g in gaps)


def box_floor(sector):
    return sector["baseHeight"] + sector["rows"] * sector["rowRise"] + BOX_FLOOR_GAP


def box_edges(boxes):
    """Limites de cada camarote, em metros medidos ao longo da frente."""
    count = int((boxes["to"] - boxes["from"]) / boxes["width"] + 1e-9)
    return [boxes["from"] + i * boxes["width"] for i in range(count + 1)]


def at_depth(front, depth, along):
    """Ponto e normal a `depth` metros atrás da frente, na posição `along` (medida na frente)."""
    line = offset_path(front, depth)
    return point_at(line, along / path_length(front) * path_length(line))


def _box_seats(sector):
    boxes = sector.get("boxes")
    if not boxes or not boxes.get("ticket"):
        return []
    front = sector["front"]
    front_length = path_length(front)
    depth = sector["rows"] * sector["rowDepth"] + BOX_SEAT_DEPTH
    line = offset_path(front, depth)
    length = path_length(line)
    y = box_floor(sector)
    ticket, places = boxes["ticket"], boxes["places"]
    edges = box_edges(boxes)
    seats = []
    for box, (start, end) in enumerate(zip(edges, edges[1:]), 1):
        center = (start + end) / 2 / front_length * length
        for place in range(1, places + 1):
            s = center + (place - (places + 1) / 2) * BOX_PLACE_SPACING
            (x, z), (nx, nz) = point_at(line, s)
            seats.append({"id": f"{ticket}-F{box}-L{place}", "sector": ticket,
                          "stand": f"{sector['id']}_camarote", "row": box, "number": place,
                          "x": round(x, 2), "y": round(y, 2), "z": round(z, 2), "eye": round(y + EYE_BOX, 2),
                          "rot": round(math.atan2(nx, nz), 4), "along": round(s / length * front_length, 2)})
    return seats


def column_positions(front_length, every):
    """Posições das colunas da cobertura, medidas ao longo da frente."""
    return [every / 2 + i * every for i in range(math.ceil(front_length / every)) if every / 2 + i * every < front_length]


def _in_column(depth, along, columns, positions):
    if not columns or abs(depth - columns["depth"]) > columns["size"] / 2 + 1e-9:
        return False
    return any(abs(along - p) <= columns["size"] / 2 + 1e-9 for p in positions)


def _ticket(sector, row, along):
    """Setor do ingresso de um lugar: o da área que o contém ou o da arquibancada."""
    for area in sector.get("areas", []):
        first, last = area.get("rows", (1, sector["rows"]))
        if first <= row <= last and area["from"] <= along < area["to"]:
            return area["ticket"]
    return sector.get("ticket", sector["id"])


def build_seats(config):
    validate(config)
    seats = []
    numbers = {}  # a numeração segue entre arquibancadas do mesmo setor
    for sector in config["sectors"]:
        spacing = sector["seatSpacing"]
        front_length = path_length(sector["front"])
        eye = EYE_SEATED if sector["seated"] else EYE_STANDING
        columns = (sector.get("roof") or {}).get("columns")
        positions = column_positions(front_length, columns["every"]) if columns else []
        for row in range(1, sector["rows"] + 1):
            depth = (row - 0.5) * sector["rowDepth"]
            line = offset_path(sector["front"], depth)
            length = path_length(line)
            count = math.floor(length / spacing + 1e-9)
            start = (length - count * spacing) / 2
            y = sector["baseHeight"] + (row - 1) * sector["rowRise"]
            for i in range(count):
                s = start + (i + 0.5) * spacing
                # `along`: posição medida na linha da frente, igual em todas as fileiras.
                along = s / length * front_length
                if (_in_aisle(along, sector.get("aisle")) or _in_gap(row, along, sector.get("gaps", []))
                        or _in_column(depth, along, columns, positions)):
                    continue
                ticket = _ticket(sector, row, along)
                number = numbers[ticket, row] = numbers.get((ticket, row), 0) + 1
                (x, z), (nx, nz) = point_at(line, s)
                seats.append({"id": f"{ticket}-F{row}-L{number}", "sector": ticket, "stand": sector["id"],
                              "row": row, "number": number, "x": round(x, 2), "y": round(y, 2),
                              "z": round(z, 2), "eye": round(y + eye, 2),
                              "rot": round(math.atan2(nx, nz), 4), "along": round(along, 2)})
        seats += _box_seats(sector)
    return seats
