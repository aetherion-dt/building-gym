"""Calculate anonymous office load comparisons from BDG2 hourly electricity."""
import csv
import hashlib
import json
import math
import sys
from datetime import date, timedelta
from pathlib import Path
from statistics import median

from check_buildings import START

FIRST = date(2017, 9, 4)
DAYS = 28


def summarize(records, day):
    today = records[day]
    history = [records[day-j] for j in range(7, 57, 7) if records[day-j]]
    n = len(history)
    if today is None or n < 5:
        return [n, int(today is not None)]
    night = median(v[0] for v in history)
    mad = median(abs(v[0]-night) for v in history)
    return [n] + [round(v, 2) for v in (*today, night, median(v[1] for v in history), mad)]


def offices(energy, metadata):
    with metadata.open(encoding='utf-8', newline='') as f:
        ids = {r['building_id'] for r in csv.DictReader(f)
               if r['primaryspaceusage'].lower() == 'office'}
    with energy.open(encoding='utf-8', newline='') as f:
        reader = csv.reader(f)
        cols = [i for i, name in enumerate(next(reader)) if name in ids]
        readings = [[] for _ in cols]
        for i in range(731):
            rows = []
            for h in range(24):
                row = next(reader)
                assert row[0] == str(START+timedelta(days=i))+' %02d:00:00' % h
                rows.append([float(row[c] or '0') for c in cols])
            for buf, hours in zip(readings, zip(*rows)):
                valid = min(hours) > 0 and math.isfinite(sum(hours))
                buf.append((sum(hours[:6]), sum(hours[6:])) if valid else None)
    offset = (FIRST-START).days
    # Include every office column. No post-period coverage or outcome filter.
    return [[summarize(r, day) for day in range(offset, offset+DAYS)] for r in readings]


if __name__ == '__main__':
    a, b = map(Path, sys.argv[1:])
    assert hashlib.sha256(a.read_bytes()).hexdigest() == '039d909d8981e2d69eaeb366144e6ab7e84fa5e7e216aee42bddd95384a66418'
    assert hashlib.sha256(b.read_bytes()).hexdigest() == '992d0b29f24f96ad4332bc4dbb534b7bdd7dd2689aad093f94e93068ecddca02'
    print('// Miller et al., BDG2, adapted office totals and baselines, CC BY-SA 4.0')
    print('// https://doi.org/10.1038/s41597-020-00712-x · https://creativecommons.org/licenses/by-sa/4.0/')
    data = dict(start=str(FIRST), rows=offices(a, b))
    print('const officeArchive = '+json.dumps(data, separators=(',', ':')))
