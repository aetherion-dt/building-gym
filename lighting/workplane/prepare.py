"""Reproduce the two field datasets from the credited downloads, using the standard library."""

import argparse
import csv
import hashlib
import json
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

GRID = [(x, y) for y in range(40, -41, -20) for x in range(-80, 81, 20)]
LEVELS = [80, 90, 100, 110, 120]
TIMES = ["09:00–10:00", "12:00–13:00", "15:00–16:00"]
ZENODO = {
    "df_conv.csv": "85a2908e32e898819166c2f4476a384f",
    "df_diff.csv": "098fd876743683f5d1dc5b4f5f60286e",
    "df_height.csv": "32fe7d304aa106484d862b5712593458",
}
BOOK = "7a01c46ad12f9b5d13cf753f75a41227789a85a5c0b8e2b4068354149f1ba7e8"


def require(condition, issue):
    if not condition:
        raise ValueError(issue)


def grid(folder):
    files = {}
    for name, checksum in ZENODO.items():
        path = folder / name
        require(hashlib.md5(path.read_bytes()).hexdigest() == checksum, name)
        with path.open(encoding="utf-8", newline="") as f:
            files[name] = list(csv.DictReader(f))

    def field(name, level=80):
        rows = [r for r in files[name] if int(r.get("Height", "80")) == level]
        points = {(int(r["x"]), int(r["y"])): float(r["lux"]) for r in rows}
        require(len(rows) == len(GRID) and set(points) == set(GRID), (name, level))
        return [points[key] for key in GRID]

    multiple = [field("df_height.csv", level) for level in LEVELS]
    require(multiple[0] == field("df_diff.csv"), "diffuser reference mismatch")
    return [field("df_conv.csv"), *multiple]


def daylight(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest() == BOOK, "workbook revision")
    with ZipFile(path) as book:
        strings = [
            "".join(e.itertext()) for e in ET.fromstring(book.read("xl/sharedStrings.xml"))
        ]
        page = ET.fromstring(book.read("xl/worksheets/sheet1.xml")).find("{*}sheetData")
        rows = [
            [strings[int(c.find("{*}v").text)] if c.get("t") == "s"
             else int(c.find("{*}v").text) for c in row]
            for row in page[1:]
        ]
    require(len(rows) == 237, "pair count")
    groups = {}
    for level, _, space, zone, point, period, field, model in rows:
        require(level in ("12F", "14F") and period in TIMES, "observation key")
        require(point.startswith("Z" + zone[-1] + "-"), "point id")
        if level == "12F":
            require(space == "Room " + str(1202 + int(zone[-1])), "classroom")
        else:
            require(space == "Open-plan design studio", "studio")
        values = groups.setdefault((level, point), {})
        require(period not in values, "repeated time")
        values[period] = (field, model)
    require(len(groups) == 79, "point count")
    return [[level, point, *[periods[t] for t in TIMES]] for (level, point), periods in groups.items()]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("ecodaq", type=Path)
    parser.add_argument("istanbul", type=Path)
    args = parser.parse_args()
    dump = lambda data: json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    values = grid(args.ecodaq)
    points = daylight(args.istanbul)
    print("// Behnam Rosti, ecoDAQ (CC BY 4.0) · https://doi.org/10.5281/zenodo.18770001")
    print("const workplaneSamples = [")
    for arr in values:
        print("  " + dump(arr) + ",")
    print("];")
    print("// Hande Apak and Ibrahim Erol (CC BY 4.0) · https://doi.org/10.17632/n8vyf75696.1")
    print("const daylightPairs = [")
    for p in points:
        print("  " + dump(p) + ",")
    print("];")
