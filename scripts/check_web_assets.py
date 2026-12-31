#!/usr/bin/env python3
"""Prüft, dass alle lokalen Assets der HTML-Dateien existieren und im Service-Worker-Cache stehen."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML_FILES = (
    ROOT / "deutschland-bilanz-optimiert.html",
    ROOT / "konflikte-weltkarte.html",
)
SW = ROOT / "sw.js"


def local_refs(html_path):
    text = html_path.read_text(encoding="utf-8")
    refs = []
    for m in re.finditer(r'<script[^>]+src="([^"]+)"', text):
        refs.append(m.group(1))
    for m in re.finditer(r'<link[^>]+href="([^"]+)"', text):
        href = m.group(1)
        if href.startswith(("http:", "https:", "data:")):
            continue
        refs.append(href)
    for m in re.finditer(r'<img[^>]+src="([^"]+)"', text):
        src = m.group(1)
        if src.startswith(("http:", "https:", "data:")):
            continue
        refs.append(src)
    return sorted(set(refs))


def precache_entries():
    text = SW.read_text(encoding="utf-8")
    m = re.search(r"const PRECACHE = \[(.*?)\];", text, re.S)
    if not m:
        return None
    urls = re.findall(r'"([^"]+)"', m.group(1))
    return sorted(set(u[2:] if u.startswith("./") else u for u in urls))


def main():
    precache = precache_entries()
    errors = []
    if precache is None:
        errors.append("PRECACHE-Liste in sw.js nicht gefunden")
        precache = []

    all_refs = set()
    for html_path in HTML_FILES:
        if not html_path.is_file():
            errors.append("HTML-Datei fehlt: " + str(html_path.relative_to(ROOT)))
            continue
        refs = local_refs(html_path)
        all_refs.update(refs)
        print("  " + html_path.name + ": " + str(len(refs)) + " Assets")

    for ref in sorted(all_refs):
        if not (ROOT / ref).is_file():
            errors.append("Datei fehlt: " + ref)
        if ref not in precache:
            errors.append("nicht in sw.js PRECACHE: " + ref)
    for entry in precache:
        if not (ROOT / entry).is_file():
            errors.append("PRECACHE-Eintrag fehlt auf der Platte: " + entry)

    if errors:
        print("Web-Asset-Check FAIL:")
        for err in errors:
            print("  - " + err)
        sys.exit(1)
    print("OK: " + str(len(all_refs)) + " HTML-Assets vorhanden und im Cache (" + str(len(precache)) + " PRECACHE-Einträge).")


if __name__ == "__main__":
    main()
