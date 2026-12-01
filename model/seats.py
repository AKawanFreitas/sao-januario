"""Valida data/stadium.json e calcula a posição de cada lugar (sem bpy).

Cada setor é descrito pela linha da frente (`front`), uma lista de pontos [x, z] em metros,
percorrida do lado oeste para o norte e depois para o leste. As fileiras são cópias dessa
linha afastadas do campo.
"""
import json
import math

EYE_SEATED = 1.20
EYE_STANDING = 1.65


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


def load_config(path):
    with open(path, encoding="utf-8") as file:
        config = json.load(file)
    validate(config)
    return config
