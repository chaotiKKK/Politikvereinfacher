#!/usr/bin/env python3
"""Prüft, dass alle Versionsangaben und der Cache-Name in sw.js zur VERSION passen."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def fail(errors):
    print("Version-Check FAIL:")
    for err in errors:
        print("  - " + err)
    sys.exit(1)


def main():
    errors = []
    version = read("VERSION").strip()
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        fail([f"VERSION ist keine gültige Version (X.Y.Z): {version!r}"])

    # Windows: package.json und package-lock.json (Wurzel und eigenes Paket)
    pkg = json.loads(read("windows/package.json"))
    if pkg.get("version") != version:
        errors.append(f"windows/package.json: version {pkg.get('version')!r} != {version!r}")
    lock = json.loads(read("windows/package-lock.json"))
    if lock.get("version") != version:
        errors.append(f"windows/package-lock.json: version {lock.get('version')!r} != {version!r}")
    own = (lock.get("packages") or {}).get("", {})
    if own.get("version") != version:
        errors.append(f"windows/package-lock.json: packages[''].version {own.get('version')!r} != {version!r}")

    # Android: Gradle liest VERSION, Manifest und Build-Skript tragen feste Werte
    gradle = read("android/build.gradle")
    if "rootProject.file('../VERSION')" not in gradle:
        errors.append("android/build.gradle: liest die Version nicht aus ../VERSION")
    if not re.search(r"versionName\s+appVersion\b", gradle):
        errors.append("android/build.gradle: versionName nutzt nicht appVersion aus VERSION")
    # versionCode wird aus der Version abgeleitet: major*10000 + minor*100 + patch
    v_major, v_minor, v_patch = (int(p) for p in version.split("."))
    expected_code = v_major * 10000 + v_minor * 100 + v_patch
    code_gradle = re.search(r"^\s*versionCode\s+(\w+)", gradle, re.M)
    manifest = read("android/AndroidManifest.xml")
    code_manifest = re.search(r'android:versionCode="(\d+)"', manifest)
    name_manifest = re.search(r'android:versionName="([^"]+)"', manifest)
    build_apk = read("scripts/build_apk.sh")
    if not code_gradle or code_gradle.group(1) != "appVersionCode":
        errors.append("android/build.gradle: versionCode nutzt nicht appVersionCode")
    if "* 10000" not in gradle:
        errors.append("android/build.gradle: versionCode-Formel fehlt")
    if not code_manifest:
        errors.append("android/AndroidManifest.xml: android:versionCode fehlt")
    elif int(code_manifest.group(1)) != expected_code:
        errors.append(
            "android/AndroidManifest.xml: android:versionCode "
            f"{code_manifest.group(1)} != {expected_code} (aus {version})"
        )
    if "VERSION_CODE=$((10#" not in build_apk or "* 10000" not in build_apk:
        errors.append("scripts/build_apk.sh: versionCode-Formel fehlt")
    if not name_manifest or name_manifest.group(1) != version:
        errors.append(
            "android/AndroidManifest.xml: android:versionName "
            f"{name_manifest.group(1) if name_manifest else None!r} != {version!r}"
        )
    if "VERSION_NAME=\"$(tr -d '\\r\\n' < VERSION)\"" not in build_apk:
        errors.append("scripts/build_apk.sh: liest die Version nicht aus VERSION")
    if "VERSION_NAME=\"$(tr -d '\\r\\n' < VERSION)\"" not in read("scripts/build_aab.sh"):
        errors.append("scripts/build_aab.sh: liest die Version nicht aus VERSION")

    # Web-App: Fehlerbericht nennt die Version
    share = read("js/share.js")
    share_version = re.search(r'"Version: ([^"]+)"', share)
    if not share_version or share_version.group(1) != version:
        errors.append(
            "js/share.js: Version "
            f"{share_version.group(1) if share_version else None!r} != {version!r}"
        )

    # Service Worker: Cache-Name enthält die Version ohne Punkte (1.5.0 -> bilanz-v150)
    expected_cache = "bilanz-v" + version.replace(".", "")
    sw = read("sw.js")
    cache_names = re.findall(r'const CACHE = "([^"]+)"', sw)
    if len(cache_names) != 1:
        errors.append(f"sw.js: CACHE genau einmal erwartet, gefunden: {len(cache_names)}")
    elif cache_names[0] != expected_cache:
        errors.append(f"sw.js: CACHE {cache_names[0]!r} != {expected_cache!r}")

    # Dokumentation: Dateinamen mit fester Version
    for rel in ("README.md", "android/README.md", "docs/release-signing.md"):
        for found in sorted(set(re.findall(r"Bilanz-Android-(\d+\.\d+\.\d+)", read(rel)))):
            if found != version:
                errors.append(f"{rel}: Bilanz-Android-{found} != {version}")

    if errors:
        fail(errors)
    print(f"OK: Version {version}, versionCode {expected_code}, Cache {expected_cache} — alle Angaben stimmen überein.")


if __name__ == "__main__":
    main()
