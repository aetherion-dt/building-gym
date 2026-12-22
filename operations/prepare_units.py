"""Aggregate only the two LBNL field sites. Keep only complete, plausible hours."""
import csv
import hashlib
import io
import json
import math
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from zipfile import ZipFile

DIGEST = '9de1dc2e0d997d6e9f130ded3eb3c196fdf4b36005e60f9978351f44e452e5fa'
KEYS = ('RTU_TOT_WATT', 'RTU_OA_TEMP', 'RTU_OA_HUM', 'ZA_TEMP')


def summarize(stream):
    hours = defaultdict(list)
    for row in csv.DictReader(stream):
        stamp = datetime.fromisoformat(row['Datetime'])
        hours[stamp.replace(minute=0, second=0)].append((stamp, row))
    rows = []
    for stamp, records in sorted(hours.items()):
        if len(records) != 60 or {s.minute for s, _ in records if not s.second} != set(range(60)):
            continue
        try:
            samples = [[float(r[k]) for k in KEYS] for _, r in records]
        except (TypeError, ValueError):
            continue
        if not all(math.isfinite(v) for r in samples for v in r):
            continue
        if any(p < 0 or not -40 <= ta <= 60 or not 0 <= rh <= 100 or
               not 0 <= tz <= 50 for p, ta, rh, tz in samples):
            continue
        power, temp, humidity, zone = (sum(col)/60 for col in zip(*samples))
        rows.append([stamp.strftime('%Y-%m-%dT%H'), round(power/1000, 4),
                     round(temp, 2), round(humidity, 2), round(zone, 2)])
    return dict(hours=rows, rejected=len(hours)-len(rows))


def prepare(archive):
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == DIGEST
    sites = []
    with ZipFile(archive) as z:
        for site, fault in enumerate(('Staging_Fault', 'Undercharged40'), 1):
            pair = []
            for state in (fault, 'Unfaulted'):
                with z.open(f'Field RTU/Site{site}_{state}.csv') as src:
                    pair.append(summarize(io.TextIOWrapper(src, encoding='utf-8', newline='')))
            assert pair[0]['hours'][-1][0] < pair[1]['hours'][0][0]
            sites.append(pair)
    return sites


if __name__ == '__main__':
    result = prepare(Path(sys.argv[1]))
    print('// LBNL Fault Detection and Diagnostics Datasets · field RTUs · derived hourly means')
    print('// https://doi.org/10.25984/1881324 · https://creativecommons.org/licenses/by/4.0/')
    print('const measuredUnits = '+json.dumps(result, separators=(',', ':')))
