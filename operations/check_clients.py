"""Independent 2014 test on UCI ElectricityLoadDiagrams20112014."""
import hashlib
import json
import math
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zipfile import ZipFile

from check_buildings import summary
from forecast import forecast


def read_points(archive):
    with ZipFile(archive) as z, z.open('LD2011_2014.txt') as stream:
        names = next(stream).strip().split(b';')[1:]
        assert len(set(names)) == len(names) == 370
        points = [[] for _ in names]
        stamp = datetime(2011, 1, 1)
        for day in range(1461):
            rows = []
            for _ in range(96):
                stamp += timedelta(minutes=15)
                label, *row = next(stream).strip().replace(b',', b'.').split(b';')
                assert label.decode().strip('"') == str(stamp)
                assert len(row) == 370
                rows.append(row)
            if day < 731:
                continue
            for series, samples in zip(points, zip(*rows)):
                values = list(map(float, samples))
                assert min(values) >= 0 and math.isfinite(sum(values))
                total = sum(values)/4
                series.append(round(total, 5) if total > 0 else None)
        assert not next(stream, None) and stamp == datetime(2015, 1, 1)
    return points


if __name__ == '__main__':
    archive = Path(sys.argv[1])
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == 'f6c4d0e0df12ecdb9ea008dd6eef3518adb52c559d04a9bac2e1b81dcfc8d4e1'
    results = []
    for series in read_points(archive):
        model = forecast(series, datetime(2013, 1, 1), 365, 730)
        rows = [(series[i], v[0], series[i-7]) for i, v in model.items() if series[i] is not None]
        if len(rows) < 180:
            continue
        total = sum(x for x, _, _ in rows)
        results.append((len(rows), 100*sum(abs(x-y) for x,y,_ in rows)/total,
                        100*sum(abs(x-z) for x,_,z in rows)/total))
    print('// Artur Trindade, UCI ElectricityLoadDiagrams20112014. Aggregated errors, CC BY 4.0.')
    print('// https://doi.org/10.24432/C58C86 · https://creativecommons.org/licenses/by/4.0/')
    output = summary(results)
    output['clients'] = output.pop('buildings')
    print('const clientChecks = '+json.dumps(output, indent=2))
