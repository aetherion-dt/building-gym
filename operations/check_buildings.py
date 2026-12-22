"""Reproduce the external validation aggregates from raw BDG2 electricity and metadata."""
import csv
import hashlib
import json
import math
import sys
from datetime import date, timedelta
from pathlib import Path
from statistics import mean, median

from forecast import forecast

START = date(2016, 1, 1)


def daily_readings(src):
    with open(src, encoding='utf-8', newline='') as source:
        reader = csv.reader(source)
        _, *cols = next(reader)
        assert len(cols) == len(set(cols)) == 1578
        daily = [[] for _ in cols]
        for n in range(731):
            rows = []
            day = str(START + timedelta(days=n))
            for h in range(24):
                stamp, *row = next(reader)
                assert stamp == day+' %02d:00:00' % h and len(row) == len(cols)
                rows.append(row)
            for buf, hours in zip(daily, zip(*rows)):
                if '' in hours:
                    buf.append(None)
                    continue
                values = list(map(float, hours))
                total = sum(values)
                buf.append(round(total, 5) if min(values) > 0 and math.isfinite(total) else None)
        assert not next(reader, None)
    return dict(zip(cols, daily))


def assess(y):
    predictions = forecast(y, START, 366, 731)
    paired = [(y[i], p[0], y[i-7]) for i, p in predictions.items() if y[i] is not None]
    if len(paired) < 180:
        return None
    total = sum(row[0] for row in paired)

    def wape(index):
        return 100*sum(abs(row[0]-row[index]) for row in paired)/total
    return len(paired), wape(1), wape(2)


def summary(scores):
    return dict(buildings=len(scores), days=sum(n for n, _, _ in scores),
                lower=sum(a < b for _, a, b in scores),
                higher=sum(a > b for _, a, b in scores),
                model=round(mean(a for _, a, b in scores), 3),
                baseline=round(mean(b for _, a, b in scores), 3),
                median=round(median(a-b for _, a, b in scores), 3))


if __name__ == '__main__':
    energy, metadata = map(Path, sys.argv[1:])
    assert hashlib.sha256(energy.read_bytes()).hexdigest() == '039d909d8981e2d69eaeb366144e6ab7e84fa5e7e216aee42bddd95384a66418'
    assert hashlib.sha256(metadata.read_bytes()).hexdigest() == '992d0b29f24f96ad4332bc4dbb534b7bdd7dd2689aad093f94e93068ecddca02'
    with metadata.open(encoding='utf-8', newline='') as source:
        buildings = {r['building_id']: r for r in csv.DictReader(source)}
    groups = {name: [] for name in ('all', 'office', 'education', 'other')}
    sites = set()
    for key, readings in daily_readings(energy).items():
        result = assess(readings)
        if result is None:
            continue
        meta = buildings[key]
        usage = meta['primaryspaceusage'].lower()
        sites.add(meta['site_id'])
        groups['all'].append(result)
        groups[usage if usage in ('office', 'education') else 'other'].append(result)
    report = dict(sites=len(sites), columns=1578,
                  **{key: summary(items) for key, items in groups.items()})
    print('// Miller et al., Building Data Genome 2. Aggregated forecast errors, CC BY-SA 4.0.')
    print('// https://doi.org/10.1038/s41597-020-00712-x · https://creativecommons.org/licenses/by-sa/4.0/')
    print('const buildingChecks = '+json.dumps(report, indent=2))
