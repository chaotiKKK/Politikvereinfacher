#!/usr/bin/env python3
"""Kopiert die Web-App komprimiert in die APK-Assets.

Entfernt HTML-Kommentare und Leerraum am Zeilenende und schreibt die
JSON-Dateien ohne Einrückung. So wird die APK kleiner, ohne Inhalte zu ändern.
"""
import json
import os
import re
import shutil
import sys


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    assets = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "android", "assets", "www")
    os.makedirs(os.path.join(assets, "data"), exist_ok=True)

    for html_name in ("deutschland-bilanz-optimiert.html", "konflikte-weltkarte.html"):
        html_path = os.path.join(root, html_name)
        with open(html_path, encoding="utf-8") as f:
            html = f.read()
        html = re.sub(r"<!--(?!\[if).*?-->", "", html, flags=re.S)
        html = re.sub(r"[ \t]+\r?\n", "\n", html)
        with open(os.path.join(assets, html_name), "w", encoding="utf-8", newline="\n") as f:
            f.write(html)

    for sub in ("css", "js", "lib"):
        dest = os.path.join(assets, sub)
        if os.path.isdir(dest):
            shutil.rmtree(dest)
        shutil.copytree(os.path.join(root, sub), dest)

    data_dir = os.path.join(root, "data")
    for name in sorted(os.listdir(data_dir)):
        if not name.endswith(".json"):
            continue
        with open(os.path.join(data_dir, name), encoding="utf-8") as f:
            obj = json.load(f)
        with open(os.path.join(assets, "data", name), "w", encoding="utf-8", newline="\n") as f:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))

    print("minified web assets ->", assets)


if __name__ == "__main__":
    main()
