"""python3 extract.py school_open_data_EST.zip > data.js"""
import csv, hashlib, io, json, sys, zipfile
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path

raw = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(raw).hexdigest() != '55d195154b1344183069558dafd0108a8a341bd529284c8fa249a68a4a9ea23b':
    raise ValueError('Expected Zenodo 23317530 archive')
archive = zipfile.ZipFile(io.BytesIO(raw))


def rows(name, delimiter=','):
    with archive.open('school_open_data_EST/' + name + '.csv') as source:
        yield from csv.DictReader(io.TextIOWrapper(source, encoding='utf-8-sig'), delimiter=delimiter)


def series(name):
    result = {}
    for row in rows(name):
        stamp = row['timestamp']
        if '2020-11-09' <= stamp <= '2020-11-12 00:00:00':
            if stamp in result:
                raise ValueError('Duplicate timestamp')
            result[stamp] = row
    return result


unit = 'SV08'
rooms = [r['class_number'] for r in rows('classes_and_units', ';') if r['unit'] == unit]
sample = rooms[:3]
assert sample == ['137', '139', '140']
co2, temp, meter = map(series, ['school_CO2', 'school_temp', 'school_el'])


def day(d):
    start = datetime(2020, 11, d)
    stamps = [str(start + timedelta(minutes=5*i)) for i in range(289)]
    readings = [Decimal(meter[t][unit+' (kWh)']) for t in stamps[::12]]
    if any(b < a for a, b in zip(readings, readings[1:])):
        raise ValueError('Meter reset')
    # Reject incomplete days. Keep the 25 boundaries, including next midnight.
    data = [[[float(source[t][room+'_value']) for room in sample] for t in stamps[:-1]]
            for source in (co2, temp)]
    return dict(date=str(start.date()), unit=unit, rooms=sample, count=len(rooms),
                meter=list(map(float, readings)), co2=data[0], temp=data[1])


best = max(map(day, [9, 10, 11]), key=lambda x: max(max(r)-min(r) for r in x['co2']))
print('// Tallinn University of Technology · Zenodo 23317530 · CC BY 4.0 · subset via extract.py')
print('const schoolData='+json.dumps(best, separators=(',', ':'), allow_nan=False))
