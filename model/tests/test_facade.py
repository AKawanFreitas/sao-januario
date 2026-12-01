import unittest

from model.facade_layout import CENTER_HALF, arch, from_model, wing_bays


class FacadeLayoutTest(unittest.TestCase):
    def test_model_pixels_become_metres_around_the_axis(self):
        self.assertEqual(from_model(528, 745), (0.0, 0.0))
        u, h = from_model(962, 282)
        self.assertAlmostEqual(u, CENTER_HALF, delta=0.1)
        self.assertAlmostEqual(h, 15.0, delta=0.1)

    def test_arch_goes_from_one_springing_to_the_other(self):
        points = arch(0.0, 3.0, 5.0, 4.0, 8)
        self.assertEqual(len(points), 9)
        self.assertAlmostEqual(points[0][0], -5.0)
        self.assertAlmostEqual(points[4][1], 7.0)
        self.assertAlmostEqual(points[-1][0], 5.0)

    def test_wing_bays_alternate_and_stay_outside_the_central_block(self):
        bays = wing_bays(57.0, 8)
        self.assertEqual(len(bays), 16)
        self.assertTrue(all(CENTER_HALF < abs(u) < 57.0 for u, _ in bays))
        self.assertEqual(sorted(u for u, _ in bays), sorted(-u for u, _ in bays))
        right = [kind for u, kind in bays if u > 0]
        self.assertEqual(right[:4], ["arco", "porta", "arco", "porta"])
