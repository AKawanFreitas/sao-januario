import copy
import math
import unittest

from model.seats import build_seats, column_positions, offset_path, validate

# Trecho reto no lado oeste (z negativo), indo para o norte (+x).
SECTOR = {"id": "social", "name": "Social", "seated": True, "front": [[-5.0, -40.0], [5.0, -40.0]],
          "rows": 3, "rowDepth": 0.8, "rowRise": 0.4, "baseHeight": 1.5, "seatSpacing": 0.5,
          "aisle": None, "fence": {"distance": 2.0, "height": 2.2}, "roof": None}
CFG = {"pitch": {"length": 104, "width": 68}, "sectors": [SECTOR]}


def with_sector(**changes):
    c = copy.deepcopy(CFG)
    c["sectors"][0].update(changes)
    return c


class SeatsTest(unittest.TestCase):
    def test_count_and_first_seat(self):
        seats = build_seats(CFG)
        self.assertEqual(len(seats), 60)
        s = seats[0]
        self.assertEqual(s["id"], "social-F1-L1")
        self.assertAlmostEqual(s["x"], -4.75)
        self.assertAlmostEqual(s["y"], 1.5)
        self.assertAlmostEqual(s["z"], -40.4)
        self.assertAlmostEqual(s["eye"], 2.7)
        self.assertAlmostEqual(abs(s["rot"]), math.pi, places=3)  # encosto para fora do campo
        self.assertAlmostEqual(s["along"], 0.25)

    def test_rows_rise_and_recede(self):
        a, b = build_seats(CFG)[0], build_seats(CFG)[20]
        self.assertAlmostEqual(b["y"] - a["y"], 0.4)
        self.assertAlmostEqual(a["z"] - b["z"], 0.8)

    def test_standing_eye_height(self):
        s = build_seats(with_sector(seated=False))[0]
        self.assertAlmostEqual(s["eye"] - s["y"], 1.65)

    def test_offset_goes_away_from_the_pitch_around_a_corner(self):
        # Quina entre o lado oeste e o fundo norte.
        path = offset_path([(0, -40), (50, -40), (50, 40)], 2.0)
        self.assertAlmostEqual(path[0][1], -42)
        self.assertAlmostEqual(path[1][0], 52)
        self.assertAlmostEqual(path[1][1], -42)
        self.assertAlmostEqual(path[2][0], 52)

    def test_curved_sector_has_longer_back_rows_and_unique_ids(self):
        front = [[50 + 40 * math.sin(a), -40 * math.cos(a)] for a in (i * math.pi / 12 for i in range(13))]
        seats = build_seats(with_sector(front=front, rows=10))
        per_row = [sum(1 for s in seats if s["row"] == r) for r in (1, 10)]
        self.assertGreater(per_row[1], per_row[0])
        self.assertEqual(len({s["id"] for s in seats}), len(seats))
        for s in seats:  # todos para fora da linha da frente
            self.assertGreater(math.hypot(s["x"] - 50, s["z"]), 39.5)

    def test_aisles_leave_gaps(self):
        seats = build_seats(with_sector(aisle={"every": 5.0, "width": 1.0}, rows=1))
        self.assertEqual(len(seats), 16)
        self.assertEqual([s["number"] for s in seats], list(range(1, 17)))

    def test_invalid_values_name_the_field(self):
        cases = (("rows", 0), ("seatSpacing", -0.5), ("seated", "sim"), ("front", [[0, 0]]),
                 ("fence", None), ("roof", {"height": 0, "depth": 1}), ("aisle", {"every": 0, "width": 1}))
        for field, value in cases:
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, field):
                validate(with_sector(**{field: value}))

    def test_gaps_remove_seats_in_the_front_rows_only(self):
        seats = build_seats(with_sector(gaps=[{"along": 5.0, "width": 2.0, "rows": 2}]))
        per_row = [sum(1 for s in seats if s["row"] == r) for r in (1, 2, 3)]
        self.assertEqual(per_row, [16, 16, 20])
        self.assertEqual(max(s["number"] for s in seats if s["row"] == 1), 16)
        with self.assertRaisesRegex(ValueError, "gaps"):
            validate(with_sector(gaps=[{"along": 5.0, "width": 0, "rows": 2}]))


class ColumnsAndTicketsTest(unittest.TestCase):
    def test_no_seat_inside_a_column(self):
        roof = {"height": 12.0, "depth": 2.0, "columns": {"every": 10.0, "depth": 1.2, "size": 0.5}}
        seats = build_seats(with_sector(roof=roof))
        self.assertEqual(column_positions(10.0, 10.0), [5.0])
        per_row = [sum(1 for s in seats if s["row"] == r) for r in (1, 2, 3)]
        self.assertEqual(per_row, [20, 18, 20])

    def test_bad_column_values_are_named(self):
        roof = {"height": 12.0, "depth": 2.0, "columns": {"every": 0, "depth": 1.2, "size": 0.5}}
        with self.assertRaisesRegex(ValueError, "columns.every"):
            validate(with_sector(roof=roof))

    def test_areas_split_a_stand_into_ticket_sectors(self):
        seats = build_seats(with_sector(areas=[{"ticket": "vip", "from": 0.0, "to": 5.0},
                                               {"ticket": "tribuna", "from": 5.0, "to": 10.0, "rows": [2, 3]}]))
        count = lambda t: sum(1 for s in seats if s["sector"] == t)
        self.assertEqual((count("vip"), count("tribuna"), count("social")), (30, 20, 10))
        self.assertTrue(all(s["stand"] == "social" for s in seats))
        self.assertEqual(seats[0]["id"], "vip-F1-L1")
        self.assertEqual(len({s["id"] for s in seats}), len(seats))

    def test_numbering_continues_across_stands_of_the_same_ticket(self):
        c = copy.deepcopy(CFG)
        second = dict(copy.deepcopy(SECTOR), id="leste", ticket="social",
                      front=[[5.0, -40.0], [15.0, -40.0]])
        c["sectors"].append(second)
        numbers = [s["number"] for s in build_seats(c) if s["sector"] == "social" and s["row"] == 1]
        self.assertEqual(numbers, list(range(1, 41)))


class BoxesTest(unittest.TestCase):
    BOXES = {"from": 0.0, "to": 10.0, "width": 2.4, "places": 4, "ticket": "camarote"}

    def test_each_box_has_its_places_behind_the_last_row(self):
        seats = [s for s in build_seats(with_sector(boxes=self.BOXES)) if s["sector"] == "camarote"]
        self.assertEqual(len(seats), 16)  # 4 camarotes de 4 lugares
        self.assertEqual(sorted({s["row"] for s in seats}), [1, 2, 3, 4])
        first = seats[0]
        self.assertEqual((first["id"], first["stand"]), ("camarote-F1-L1", "social_camarote"))
        self.assertAlmostEqual(first["y"], 2.8)
        self.assertAlmostEqual(first["eye"] - first["y"], 1.45)
        self.assertAlmostEqual(first["z"], -43.3)

    def test_bad_box_values_are_named(self):
        with self.assertRaisesRegex(ValueError, "boxes.places"):
            validate(with_sector(boxes=dict(self.BOXES, places=0)))
