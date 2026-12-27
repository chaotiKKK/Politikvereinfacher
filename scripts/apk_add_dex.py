#!/usr/bin/env python3
"""Legt classes.dex in eine bestehende, unsignierte APK.

Aufruf: python scripts/apk_add_dex.py <apk> <classes.dex>
Die APK muss danach noch mit zipalign ausgerichtet und mit apksigner signiert werden.
"""
import sys
import zipfile


def main():
    if len(sys.argv) != 3:
        print("Aufruf: apk_add_dex.py <apk> <classes.dex>")
        return 2
    apk_path, dex_path = sys.argv[1], sys.argv[2]
    with zipfile.ZipFile(apk_path, "r") as zin:
        entries = [(info, zin.read(info.filename)) for info in zin.infolist() if info.filename != "classes.dex"]
    with zipfile.ZipFile(apk_path, "w") as zout:
        for info, data in entries:
            zout.writestr(info, data)
        zout.write(dex_path, "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
    print("classes.dex eingefügt:", apk_path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
