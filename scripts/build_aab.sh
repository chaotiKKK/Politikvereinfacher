#!/usr/bin/env bash
# Baut die Android-App als App Bundle (.aab) für Google Play.
# Voraussetzungen: Android SDK, JDK 17+, Python 3, Gradle 8.13+.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION_NAME="$(tr -d '\r\n' < VERSION)"
PYTHON="$(command -v python3 || command -v python || true)"
if [ -z "$PYTHON" ]; then
  echo "Python 3 nicht gefunden" >&2
  exit 1
fi
if [ -z "${GRADLE_CMD:-}" ]; then
  if command -v gradle >/dev/null 2>&1; then GRADLE_CMD="gradle"; else GRADLE_CMD="gradle.bat"; fi
fi
if ! command -v "$GRADLE_CMD" >/dev/null 2>&1; then
  echo "Gradle nicht gefunden (GRADLE_CMD setzen)" >&2
  exit 1
fi

ASSETS="android/assets/www"
rm -rf "$ASSETS"
mkdir -p "$ASSETS"
cp -R icons "$ASSETS/"
cp manifest.json sw.js "$ASSETS/"
"$PYTHON" scripts/minify_web.py "$ASSETS"

cd android
"$GRADLE_CMD" bundleRelease --no-daemon
mkdir -p dist
AAB="$(ls .gradle-build/outputs/bundle/release/*.aab | head -1)"
cp "$AAB" "dist/Bilanz-Android-${VERSION_NAME}.aab"
echo "Fertig: android/dist/Bilanz-Android-${VERSION_NAME}.aab"
