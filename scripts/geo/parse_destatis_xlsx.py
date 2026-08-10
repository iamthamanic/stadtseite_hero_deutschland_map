#!/usr/bin/env python3
"""
Parse Destatis GV Auszug XLSX → JSON rows for the city index generator.
Location: scripts/geo/parse_destatis_xlsx.py
"""
from __future__ import annotations

import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def col_letter(ref: str) -> str:
    m = re.match(r"[A-Z]+", ref)
    return m.group(0) if m else ""


def load_shared_strings(z: zipfile.ZipFile) -> list[str]:
    try:
        root = ET.fromstring(z.read("xl/sharedStrings.xml"))
    except KeyError:
        return []
    out: list[str] = []
    for si in root.findall("m:si", NS):
        texts = [t.text or "" for t in si.findall(".//m:t", NS)]
        out.append("".join(texts))
    return out


def cell_value(cell: ET.Element, shared: list[str]) -> str | None:
    v = cell.find("m:v", NS)
    if v is None or v.text is None:
        return None
    if cell.attrib.get("t") == "s":
        idx = int(v.text)
        return shared[idx] if 0 <= idx < len(shared) else None
    return v.text


def parse_gemeinden(xlsx_path: Path) -> list[dict]:
    with zipfile.ZipFile(xlsx_path) as z:
        shared = load_shared_strings(z)
        # sheet2 = Onlineprodukt_Gemeinden… (Destatis layout)
        sheet = ET.fromstring(z.read("xl/worksheets/sheet2.xml"))
        rows = sheet.findall("m:sheetData/m:row", NS)
        gemeinden: list[dict] = []
        for row in rows:
            cells: dict[str, str | None] = {}
            for c in row.findall("m:c", NS):
                ref = c.attrib.get("r")
                if not ref:
                    continue
                cells[col_letter(ref)] = cell_value(c, shared)
            if cells.get("A") != "60":
                continue
            land = str(cells.get("C") or "").zfill(2)
            rb = str(cells.get("D") or "0")[:1]
            kreis = str(cells.get("E") or "").zfill(2)
            gem = str(cells.get("G") or "").zfill(3)
            ags = f"{land}{rb}{kreis}{gem}"
            name = (cells.get("H") or "").strip()
            plz = str(cells.get("N") or "").strip()
            lng_raw = (cells.get("O") or "").strip().replace(",", ".")
            lat_raw = (cells.get("P") or "").strip().replace(",", ".")
            try:
                lng = float(lng_raw) if lng_raw else None
            except ValueError:
                lng = None
            try:
                lat = float(lat_raw) if lat_raw else None
            except ValueError:
                lat = None
            gemeinden.append(
                {
                    "ags": ags,
                    "name": name,
                    "stateCode": land,
                    "destatisPostcode": plz if re.fullmatch(r"\d{5}", plz) else None,
                    "lat": lat,
                    "lng": lng,
                }
            )
        return gemeinden


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: parse_destatis_xlsx.py <input.xlsx> <output.json>", file=sys.stderr)
        return 2
    src = Path(sys.argv[1])
    dst = Path(sys.argv[2])
    if not src.is_file():
        print(f"missing {src}", file=sys.stderr)
        return 1
    rows = parse_gemeinden(src)
    payload = {
        "sourceFile": src.name,
        "parsedAt": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat().replace("+00:00", "Z"),
        "count": len(rows),
        "gemeinden": rows,
    }
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(payload, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"parsed {len(rows)} satzart-60 rows → {dst}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
