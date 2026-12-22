"""Retrospective calendar adjustment for daily electricity. Inputs end at D-2."""
import csv
import hashlib
import json
import sys
from datetime import date, timedelta
from pathlib import Path
from statistics import mean, median
from zipfile import ZipFile

from check_buildings import daily_readings
from check_clients import read_points
from forecast import forecast
from prepare_seasons import meter

# National calendar scenarios, python-holidays 0.69. GB uses England,
# CA uses Ontario. A calendar date cannot establish that a site closed.
HOLIDAYS = {'CA': ['2016-01-01', '2016-02-15', '2016-03-25', '2016-05-23', '2016-07-01', '2016-09-05', '2016-10-10',
        '2016-12-25', '2016-12-26', '2017-01-01', '2017-01-02', '2017-02-20', '2017-04-14', '2017-05-22',
        '2017-07-01', '2017-09-04', '2017-10-09', '2017-12-25', '2017-12-26'],
 'EE': ['2024-01-01', '2024-02-24', '2024-03-29', '2024-03-31', '2024-05-01', '2024-05-19', '2024-06-23',
        '2024-06-24', '2024-08-20', '2024-12-24', '2024-12-25', '2024-12-26', '2025-01-01', '2025-02-24',
        '2025-04-18', '2025-04-20', '2025-05-01', '2025-06-08', '2025-06-23', '2025-06-24', '2025-08-20',
        '2025-12-24', '2025-12-25', '2025-12-26'],
 'GB': ['2016-01-01', '2016-03-25', '2016-03-28', '2016-05-02', '2016-05-30', '2016-08-29', '2016-12-25',
        '2016-12-26', '2016-12-27', '2017-01-01', '2017-01-02', '2017-04-14', '2017-04-17', '2017-05-01',
        '2017-05-29', '2017-08-28', '2017-12-25', '2017-12-26'],
 'IE': ['2016-01-01', '2016-03-17', '2016-03-28', '2016-05-02', '2016-06-06', '2016-08-01', '2016-10-31',
        '2016-12-25', '2016-12-26', '2017-01-01', '2017-03-17', '2017-04-17', '2017-05-01', '2017-06-05',
        '2017-08-07', '2017-10-30', '2017-12-25', '2017-12-26'],
 'PT': ['2011-01-01', '2011-04-22', '2011-04-24', '2011-04-25', '2011-05-01', '2011-06-10', '2011-06-23',
        '2011-08-15', '2011-10-05', '2011-11-01', '2011-12-01', '2011-12-08', '2011-12-25', '2012-01-01',
        '2012-04-06', '2012-04-08', '2012-04-25', '2012-05-01', '2012-06-07', '2012-06-10', '2012-08-15',
        '2012-10-05', '2012-11-01', '2012-12-01', '2012-12-08', '2012-12-25', '2013-01-01', '2013-03-29',
        '2013-03-31', '2013-04-25', '2013-05-01', '2013-06-10', '2013-08-15', '2013-12-08', '2013-12-25',
        '2014-01-01', '2014-04-18', '2014-04-20', '2014-04-25', '2014-05-01', '2014-06-10', '2014-08-15',
        '2014-12-08', '2014-12-25'],
 'US': ['2016-01-01', '2016-01-18', '2016-02-15', '2016-05-30', '2016-07-04', '2016-09-05', '2016-10-10',
        '2016-11-11', '2016-11-24', '2016-12-25', '2016-12-26', '2017-01-01', '2017-01-02', '2017-01-16',
        '2017-02-20', '2017-05-29', '2017-07-04', '2017-09-04', '2017-10-09', '2017-11-10', '2017-11-11',
        '2017-11-23', '2017-12-25']}


def adjust(y, i, start, holidays, base):
    """Return (estimate, bucket). A holiday takes precedence over a weekend."""
    def weekday(index):
        return (start.weekday()+index) % 7

    kind = 'holiday' if i in holidays else 'weekend' if weekday(i) >= 5 else 'workday'
    if kind == 'workday':
        return base, kind
    past = [(weekday(j), y[j]) for j in range(i-2, max(-1, i-37), -1)
            if j not in holidays and y[j] is not None]
    weekends = [v for k, v in past if k >= 5]
    weekdays = [v for k, v in past if k < 5]
    if len(weekends) < 2 or len(weekdays) < 3 or median(weekdays) <= 0:
        return base, kind
    anchor = median(weekends[:4])
    if kind == 'holiday':
        sundays = [v for k, v in past if k == 6]
        typical = (anchor+median(sundays[:3] or [anchor]))/2
        corrected = min(base, max(.7*base, typical))
    else:
        same = [v for k, v in past if k == weekday(i)]
        level = max(.6, min(1.6, median(weekdays[:5])/median(weekdays)))
        typical = median(same[:3] or [anchor]) * level**.5
        corrected = (base + min(1.2*base, max(.8*base, typical)))/2
    return round(corrected, 4), kind


def evaluate(y, region, start, first, end):
    last = str(start+timedelta(days=end-1))
    if last[:4] not in {s[:4] for s in HOLIDAYS[region]}:
        raise ValueError('Missing calendar year')
    holidays = {(date.fromisoformat(s)-start).days for s in HOLIDAYS[region]}
    rows = []
    for i, (base, *_) in forecast(y, start, first, end).items():
        if y[i] is None:
            continue
        corrected, kind = adjust(y, i, start, holidays, base)
        rows.append([str(start+timedelta(days=i)), kind, y[i], base, corrected])
    return rows


def summarize(series):
    groups = {key: [] for key in ('weekend', 'holiday', 'workday', 'all')}
    for rows in series:
        if len(rows) < 180:
            continue
        for kind, group in groups.items():
            selected = [r for r in rows if kind == 'all' or r[1] == kind]
            if not selected:
                continue
            errors = [sum(abs(r[j]-r[2]) for r in selected) for j in (3, 4)]
            group.append((len(selected), sum(r[2] for r in selected), *errors))
    def score(group):
        n, total, old, new = map(sum, zip(*group))
        return dict(series=len(group), days=n, improved=sum(a>b for _,_,a,b in group),
                    worse=sum(a<b for _,_,a,b in group),
                    pooled=[round(100*e/total, 4) for e in [old, new]],
                    average=[round(mean(100*r[j]/r[1] for r in group), 4) for j in (2,3)])
    return {k: score(g) for k,g in groups.items() if g}


def region(meta):
    if meta['site_id'] in ('Moose', 'Crow'):
        return 'CA'
    return {'Europe/London':'GB', 'Europe/Dublin':'IE'}.get(meta['timezone'], 'US')


def campus(z):
    start = date(2024, 1, 1)
    for name in ['33281c95','065931eb']:
        series = meter(z, name)
        yield evaluate([series.get(start+timedelta(days=i)) for i in range(547)],
                       'EE', start, 182, 547)


if __name__ == '__main__':
    energy, metadata, clients, site = map(Path, sys.argv[1:])
    for f, digest in [(energy,'039d909d8981e2d69eaeb366144e6ab7e84fa5e7e216aee42bddd95384a66418'),
                      (metadata,'992d0b29f24f96ad4332bc4dbb534b7bdd7dd2689aad093f94e93068ecddca02'),
                      (clients,'f6c4d0e0df12ecdb9ea008dd6eef3518adb52c559d04a9bac2e1b81dcfc8d4e1')]:
        assert hashlib.sha256(f.read_bytes()).hexdigest() == digest
    with metadata.open(encoding='utf8', newline='') as f:
        codes = {r['building_id']:region(r) for r in csv.DictReader(f)}
    buildings = daily_readings(energy)
    accounts = list(read_points(clients))

    def cohort(source, start, first, end, subset=False):
        return summarize(evaluate(v, region_code, start, first, end)
                         for j,(region_code,v) in enumerate(source) if not subset or j % 3)

    sites = [(codes[k],v) for k,v in buildings.items()]
    users = [('PT',v) for v in accounts]
    results = dict(bdg=cohort(sites, date(2016,1,1), 366, 731),
                   pt=cohort(users, date(2013,1,1), 365, 730),
                   btest=cohort(sites, date(2016,1,1), 366, 731, True),
                   ptest=cohort(users, date(2013,1,1), 365, 730, True),
                   pt13=cohort(users, date(2013,1,1), 77, 365),
                   bdg16=cohort(sites, date(2016,1,1), 180, 366))
    with ZipFile(site) as z:
        a,b = campus(z)
    results.update(a=summarize([a]), b=summarize([b]), records=[a,b])
    print('// Adaptations: BDG2 CC BY-SA 4.0, UCI and SmartlivingEPC CC BY 4.0. See SOURCES.md')
    print('const calendarData = '+json.dumps(results,separators=(',',':')))
