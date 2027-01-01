"""Select two twelve-hour windows from Melgaard et al., Zenodo 10673763 (CC BY 4.0).

python3 prepare.py dataset__2023_02_27__2023_12_31.csv > readings.js
"""

import argparse
import csv
from datetime import datetime, timedelta
import hashlib
import json
import math
from pathlib import Path

DATES = {"2023-06-06": "+0200", "2023-03-13": "+0100"}
COLUMNS = (
    "Light__on_off_signal", "Light__setpoint", "Light__level__ceiling",
    "People__amount", "Sensor__CO2", "Sensor__room_temperature",
)
WEST = "Outdoor:Solar__direct_radiation__west_façade"
SOURCE = "51b6528edbc2ccd0d78282a2e75668e1"


def number(field, low, high):
    value = float(field)
    if not math.isfinite(value) or not low <= value <= high:
        raise ValueError(f"Value outside selected range: {field}")
    return int(value) if value.is_integer() else value


def sample(row, cols):
    on, setting, light, people, co2, temp = (row[i] for i in cols)
    on, people = number(on, 0, 1), number(people, 0, 50)
    if type(on) is not int or type(people) is not int:
        raise ValueError("Expected a binary state and a whole count")
    return [on, number(setting, 0, 100), round(number(light, 0, 50000), 2),
            people, number(co2, 1, 5000), round(number(temp, 0, 50), 2)]


def select(source):
    check = hashlib.md5(usedforsecurity=False)  # File checksum published with the record
    with source.open("rb") as f:
        for chunk in iter(lambda: f.read(1048576), b""):
            check.update(chunk)
    if check.hexdigest() != SOURCE:
        raise ValueError("Expected the original CSV in Zenodo record 10673763")
    result = {day: [] for day in DATES}
    with source.open(encoding="utf-8-sig", newline="") as f:
        rows = csv.reader(f, delimiter=";")
        names = next(rows)
        rooms = [[names.index(f"Room{k}:{c}") for c in COLUMNS] for k in "ABCDEF"]
        west, stamp = names.index(WEST), names.index("timestamp")
        for row in rows:
            s = row[stamp]
            day = s[:10]
            if day not in DATES or not "07" <= s[11:13] < "19":
                continue
            expected = datetime.strptime(day + "T07:00" + DATES[day], "%Y-%m-%dT%H:%M%z")
            expected += timedelta(minutes=5 * len(result[day]))
            if s != expected.strftime("%Y-%m-%dT%H:%M:%S%z"):
                raise ValueError(f"Unexpected time or offset at {s}")
            result[day].append([round(number(row[west], 0, 2000), 2),
                                *[sample(row, cols) for cols in rooms]])
    if not all(len(rows) == 144 for rows in result.values()):
        raise ValueError("Incomplete interval")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    values = select(parser.parse_args().csv)
    print("// Melgaard et al. · doi:10.5281/zenodo.10673763 · CC BY 4.0")
    print("// Two local 07:00–18:55 windows. See prepare.py for channels and rounding.")
    print("const officeReadings = " + json.dumps(values, separators=(",", ":")))
    print("if(typeof module !== 'undefined') module.exports = officeReadings")
