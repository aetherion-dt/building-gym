"""Reduce ROBOD v7 to room totals and mean time-of-day profiles. Optional --day exports only anonymous five-minute signals."""
import csv
import hashlib
import io
import json
import sys
import zipfile
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from statistics import mean

DIGEST = "c9ce6b6085d42fe44550fa89dedd25d38feede42e090c552796b84cb7b0b3939"


def timestamp(row):
    return datetime.strptime(row["timestamp"], "%Y-%m-%d %H:%M %z")


def reduce_room(rows, shift):
    # The indoor sensor clock appears early. Match exact timestamps across gaps.
    readings = {timestamp(r): float(r["illuminance [lux]"]) for r in rows if r["illuminance [lux]"]}
    bins = defaultdict(list)
    days = set()
    waits = {m: [0, 0, 0] for m in (0, 10, 15, 30, 60)}
    total = missing = 0
    previous = None
    for row in rows:
        when = timestamp(row)
        assert when.utcoffset() == timedelta(hours=8) and when.minute % 5 == 0
        assert previous is None or when > previous
        days.add(when.date())
        kwh = float(row["lighting_energy [kWh]"])
        count = int(row["occupant_count [number]"])
        lux = readings.get(when - timedelta(hours=shift))
        assert kwh >= 0 and count >= 0 and (lux is None or lux >= 0)
        assert int(row["occupant_presence [binary]"]) == (count > 0)
        total += kwh
        missing += lux is None
        if previous is None or when - previous != timedelta(minutes=5) or count:
            vacant = 0
        if not count:
            for delay, bucket in waits.items():
                if vacant >= delay:
                    bucket[0] += kwh
                    bucket[1] += lux is not None
                    bucket[2] += lux or 0
            vacant += 5
        previous = when
        if lux is not None:
            bins[when.hour * 4 + when.minute // 15].append((12000 * kwh, lux, count))

    def slot(i):
        samples = bins[i]
        return [len(samples), *(round(mean(col), 2) for col in zip(*samples))] if samples else [0, None, None, None]

    profile = [slot(i) for i in range(96)]
    n = sum(p[0] for p in profile) + missing
    assert n == 288 * len(days)
    return dict(days=len(days), n=n, missing=missing, total=round(total, 4),
                waits={d: [round(e, 4), k, round(lx / k, 2) if k else None]
                       for d, (e, k, lx) in waits.items()}, profile=profile)


def sample_day(rows):
    by_time = {timestamp(r): r for r in rows}
    assert len(rows) == len(by_time)
    start = datetime.strptime("2021-12-14 00:00 +0800", "%Y-%m-%d %H:%M %z")
    def light(when):
        value = by_time.get(when, {}).get("illuminance [lux]")
        return float(value) if value else None
    points = []
    for i in range(288):
        when = start + timedelta(minutes=i*5)
        r = by_time[when]
        count = int(r["occupant_count [number]"])
        assert int(r["occupant_presence [binary]"]) == (count > 0)
        points.append([float(r["lighting_energy [kWh]"]), light(when), count,
                       light(when - timedelta(hours=8))])
    return dict(date=start.date().isoformat(), points=points)


if __name__ == "__main__":
    archive = Path(sys.argv[1]).read_bytes()
    if hashlib.sha256(archive).hexdigest() != DIGEST:
        raise ValueError("Expected the ROBOD v7 room archive")
    with zipfile.ZipFile(io.BytesIO(archive)) as data:
        if "--day" in sys.argv:
            with data.open("combined_Room2.csv") as stream:
                day = sample_day(list(csv.DictReader(io.TextIOWrapper(stream, encoding="utf8"))))
            print("// Z. D. Tekler et al., ROBOD v7, doi:10.6084/m9.figshare.19234530.v7, CC BY 4.0")
            print("// Extracted kWh, lx, count and lx from eight hours earlier. UTC+8, 5 min.")
            print("const meteredDay=" + json.dumps(day, separators=(",", ":"), allow_nan=False))
            print("if(typeof module!=='undefined')module.exports=meteredDay")
            sys.exit()
        rooms = []
        for i in range(1, 6):
            with data.open(f"combined_Room{i}.csv") as stream:
                rows = list(csv.DictReader(io.TextIOWrapper(stream, encoding="utf8")))
                rooms.append([reduce_room(rows, h) for h in (8, 0)])
    output = json.dumps(rooms, separators=(",", ":"), allow_nan=False)
    print("// Z. D. Tekler et al., ROBOD v7, CC BY 4.0. Aggregates from doi:10.6084/m9.figshare.19234530.v7")
    print("const meteredRooms=" + output)
    print("if(typeof module!=='undefined')module.exports=meteredRooms")
