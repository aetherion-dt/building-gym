import io
from datetime import date
from unittest import TestCase, main

from calendar_check import adjust, evaluate
from prepare_units import summarize


class CalendarTests(TestCase):
    def test_known_information(self):
        start = date(2016, 1, 1)
        series = [100+(k % 7)*3+(k % 5) for k in range(410)]
        baseline = evaluate(series, 'US', start, 366, 410)
        for i in range(366, 410):
            modified = series[:i-1]+[2500]*(411-i)
            revised = evaluate(modified, 'US', start, i, i+1)
            self.assertEqual(baseline[i-366][3:], revised[0][3:])

    def test_precedence_and_guard(self):
        start = date(2017, 1, 1)
        y = [20 if i % 7 in (0,6) else 100 for i in range(85)]
        self.assertEqual(adjust(y,84,start,{84},100), (70,'holiday'))
        self.assertEqual(adjust(y,84,start,set(),100), (90,'weekend'))
        self.assertEqual(adjust(y,1,start,set(),100), (100,'workday'))
        self.assertEqual(adjust([None]*85,84,start,{84},100), (100,'holiday'))

    def test_distinct_complete_minutes(self):
        def hour(minutes):
            rows = 'Datetime,RTU_TOT_WATT,RTU_OA_TEMP,RTU_OA_HUM,ZA_TEMP\n'
            return summarize(io.StringIO(rows+''.join(
                f'2021-07-01 03:{m:02d}:00,1500,26,40,22\n' for m in minutes)))
        self.assertEqual(hour(range(60))['hours'], [['2021-07-01T03',1.5,26,40,22]])
        self.assertEqual(hour(range(59))['rejected'],1)
        self.assertEqual(hour([*range(59),58])['hours'],[])


if __name__ == '__main__':
    main()
