#!/usr/bin/env python3
"""Validate structure and basic rules of data/fakten.json."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "fakten.json"
ALLOWED_STATUS = {"geprueft", "korrigiert"}

def fail(msg):
    print(f"FAIL: {msg}", file=sys.stderr)
    sys.exit(1)

def main():
    try:
        data = json.loads(DATA.read_text(encoding="utf-8"))
    except Exception as e:
        fail(f"JSON parse error: {e}")

    if not isinstance(data, dict):
        fail("root is not an object")
    if "kapitel" not in data or not isinstance(data["kapitel"], dict):
        fail("missing or invalid 'kapitel'")
    if not data.get("stand_pruefung"):
        fail("missing 'stand_pruefung'")

    ids = []
    total = 0
    eigene = 0
    for kap, entries in data["kapitel"].items():
        if not isinstance(entries, list):
            fail(f"chapter {kap!r} is not a list")
        for e in entries:
            if not isinstance(e, dict):
                fail(f"entry in {kap!r} is not an object")
            if "id" not in e or not e["id"]:
                fail(f"entry without id in {kap!r}")
            if "status" not in e or e["status"] not in ALLOWED_STATUS:
                fail(f"{e.get('id')}: invalid status {e.get('status')!r}")
            link = e.get("link")
            if link is not None and not isinstance(link, str):
                fail(f"{e['id']}: link must be string or null")
            link = (link or "").strip()
            quelle = str(e.get("quelle") or "").strip()
            eigene_rechnung = quelle.startswith("eigene Rechnung")
            if link:
                if not link.startswith(("https://", "http://")):
                    fail(f"{e['id']}: link must start with http:// or https://")
            elif not eigene_rechnung:
                fail(f"{e['id']}: needs a link or quelle \"eigene Rechnung\"")
            if eigene_rechnung:
                eigene += 1
            ids.append(e["id"])
            total += 1

    if len(ids) != len(set(ids)):
        dup = [i for i in ids if ids.count(i) > 1]
        fail(f"duplicate ids: {sorted(set(dup))}")

    if total == 0:
        fail("no entries found")

    print(f"OK: {total} entries, {len(data['kapitel'])} chapters, {len(set(ids))} unique ids, {eigene} eigene Rechnung.")

if __name__ == "__main__":
    main()