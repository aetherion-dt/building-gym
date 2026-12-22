"""Cutoff checks independent of a station or a network connection."""
from datetime import date
from unittest import TestCase, main

from forecast import forecast


class Audit(TestCase):
    def test_constant_and_gaps(self):
        series = [42.0]*400
        result = forecast(series, date(2024, 1, 1), 77, 400)
        self.assertEqual(set(result.values()), {(42.0, 0, 8, 0)})
        series[100] = None
        cut = forecast(series, date(2024, 1, 1), 77, 120)
        self.assertIn(100, cut)
        self.assertNotIn(107, cut)
        self.assertEqual(cut[114], (42.0, 0, 6, 0))

    def test_cutoff(self):
        start = date(2016, 1, 1)
        data = [None if i%11 == 1 else (i*31)%41+110 for i in range(260)]
        expected = forecast(data, start, 77, len(data))
        for i in range(77, len(data)):
            changed = data[:i-1]+[99999.0, 11111.0]
            self.assertEqual(forecast(changed, start, i, i+1).get(i), expected.get(i))

    def test_sparse_history(self):
        series = [None]*100
        series[92] = 21
        self.assertEqual(forecast(series, date(2020, 1, 1), 98, 100), {99: (21, 2, 0, 1)})
        with self.assertRaises(ValueError):
            forecast(series, date(2020, 1, 1), 23, 40)


if __name__ == '__main__':
    main()
