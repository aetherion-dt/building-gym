"""Prepare the station series and forward-only meter backtest. See SOURCES.md."""
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from statistics import mean, median
from zoneinfo import ZoneInfo
from zipfile import ZipFile
import json
import sys

from forecast import forecast

ONE = timedelta(days=1)
LOCAL = ZoneInfo("Europe/Tallinn")


def station(file, year):
    data = defaultdict(dict)
    for row in json.loads(Path(file).read_text()):
        at = datetime(year, row['kuu'], row['paev'], row['tund'], tzinfo=timezone.utc)
        key = row['element_kood']
        value = row['vaartus']
        assert key in ('TA', 'SDUR1H') and key not in data[at]
        assert (-60 <= value <= 60 if key == 'TA' else 0 <= value <= 60)
        data[at][key] = value
    assert len(data) == (date(year+1, 1, 1) - date(year, 1, 1)).days * 24
    assert all(len(hours) == 2 for hours in data.values())
    return data


def weather(data, day):
    start = datetime(day.year, day.month, day.day, 8, tzinfo=LOCAL)
    hours = [data[start + timedelta(hours=i)] for i in range(12)]
    return [int(start.timestamp()), [h['TA'] for h in hours],
            [h['SDUR1H'] for h in hours[1:]]]


def meter(z, code):
    source, = [f for f in z.namelist() if f.startswith(code) and f.endswith('_ENERGYMETER.csv')]
    samples = defaultdict(list)
    for line in z.read(source).decode().splitlines()[1:]:
        _, stamp, _, raw, unit = line.split(',')
        assert unit == 'kWh'
        timestamp = datetime.fromisoformat(stamp)
        if timestamp.minute == 0:
            samples[timestamp.replace(second=0, microsecond=0)].append((timestamp, float(raw)))
    clean = {h: min(values)[1] for h, values in samples.items()}
    result = {}
    for start in sorted(clean):
        if start.hour:
            continue
        history = [clean.get(start + timedelta(hours=h)) for h in range(25)]
        if None in history or history[-1] <= history[0]:
            continue
        if any(a > b + 1e-6 for a, b in zip(history, history[1:])):
            continue
        result[start.date()] = round(history[-1] - history[0], 4)
    return result


def backtest(series, data):
    # The most recent weather covariate ends two calendar days before the target.
    # Exclude yesterday's consumption as well. Never use same-day weather.
    def vector(d):
        _, t, s = weather(data, d - 2*ONE)
        return mean(t), sum(s)/60

    def estimate(d):
        t, s = vector(d)
        def distance(k):
            a, b = vector(k)
            return abs(t-a)/5 + abs(s-b)/6 + (d-k).days/90
        past = [k for k in series if 2 <= (d-k).days <= 120 and (k.weekday()<5)==(d.weekday()<5)]
        nearest = sorted(past, key=distance)[:7]
        if len(nearest) < 7:
            return None
        assert all(k < d-ONE for k in nearest)
        return round(median(series[k] for k in nearest), 4)

    start = date(2024, 1, 1)
    first = (date(2024, 7, 1)-start).days
    load = [series.get(start+i*ONE) for i in range(first+365)]
    predictions = forecast(load, start, first, len(load))
    rows = []
    for i in range(365):
        day = date(2024, 7, 1) + i*ONE
        base = series.get(day - 7*ONE)
        if base is None or day not in series:
            continue
        predicted = estimate(day)
        if predicted is not None:
            rows.append([day.isoformat(), series[day], predictions[first+i][0], base, predicted, *predictions[first+i][1:]])
    return rows


if __name__ == '__main__':
    data = station(sys.argv[1], 2024)
    data.update(station(sys.argv[2], 2025))
    obs = [weather(data, date(2025, 1, 1) + i*ONE) for i in range(365)]
    with ZipFile(sys.argv[3]) as z:
        traces = [backtest(meter(z, key), data) for key in ('33281c95', '065931eb')]
    print(json.dumps(dict(observations=obs, meters=traces), separators=(',', ':')))
