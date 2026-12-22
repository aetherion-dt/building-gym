"""Print the quarter-hour replay. See SOURCES.md for the download and license."""

import csv
import datetime
import io
import json
import statistics
import sys
import zipfile
from collections import defaultdict

INDOOR = 'd2948a1d-b2a0-435b-a9f6-abe67df61b70'
PARTICLES = '08e2d921-2317-4642-b003-90bc1fce878a'
CHANNELS = [(INDOOR, 'CO2', 'ppm'), (INDOOR, 'TEMPERATURE', 'C'),
            (INDOOR, 'HUMIDITY', '%'), (PARTICLES, 'PM25', 'µg/m3')]


def prepare(archive):
    days = {f'2025-03-{day:02d}': [] for day in range(17, 24)}
    for device, key, unit in CHANNELS:
        path, = [f for f in archive.namelist()
                 if f.startswith(device) and f.endswith('_' + key + 'SENSOR.csv')]
        samples = defaultdict(list)
        with archive.open(path) as src:
            rows = csv.reader(io.TextIOWrapper(src, encoding='utf8'))
            next(rows)
            for _, stamp, _, value, symbol in rows:
                if stamp[:10] not in days:
                    continue
                if unit != symbol:
                    raise ValueError(f'Unexpected units for {key}')
                dt = datetime.datetime.fromisoformat(stamp)
                samples[stamp[:10], dt.hour * 4 + dt.minute // 15].append(float(value))
        for day in days:
            days[day].append([round(statistics.mean(samples[day, q]), 2)
                              if samples[day, q] else None for q in range(96)])
    return days


if __name__ == '__main__':
    with zipfile.ZipFile(sys.argv[1]) as source:
        data = prepare(source)
    print('// SmartlivingEPC, TalTech archive · CC BY 4.0 · quarter-hour means. See SOURCES.md.')
    print('window.taltechWeek=' + json.dumps(data, allow_nan=False, separators=(',', ':')).replace(']],', ']],\n'))
