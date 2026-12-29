#!/usr/bin/env bash
# Baut die Android-APK ohne Gradle: aapt2 + javac + d8 + zipalign + apksigner.
# Voraussetzungen: Android SDK (ANDROID_HOME oder Standardpfad), JDK 17/21, Python 3.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION_NAME="$(tr -d '\r\n' < VERSION)"
# versionCode aus der Version ableiten: major*10000 + minor*100 + patch (z. B. 1.5.4 -> 10504)
IFS='.' read -r V_MAJOR V_MINOR V_PATCH <<< "$VERSION_NAME"
VERSION_CODE=$((10#${V_MAJOR:-0} * 10000 + 10#${V_MINOR:-0} * 100 + 10#${V_PATCH:-0}))
MIN_SDK="24"
TARGET_SDK="34"
APK_NAME="Bilanz-Android-${VERSION_NAME}.apk"

to_posix() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -u "$1" 2>/dev/null || printf '%s' "$1"; else printf '%s' "$1"; fi
}

SDK_RAW="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-${LOCALAPPDATA:-$HOME/Android}/Android/Sdk}}"
if [ ! -d "$SDK_RAW" ] && [ -n "${LOCALAPPDATA:-}" ] && [ -d "$LOCALAPPDATA/Android/Sdk" ]; then
  SDK_RAW="$LOCALAPPDATA/Android/Sdk"
fi
SDK="$(to_posix "$SDK_RAW")"
if [ ! -d "$SDK" ]; then
  echo "Android SDK nicht gefunden: $SDK_RAW (ANDROID_HOME setzen)" >&2
  exit 1
fi

BT_DIR="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
if [ -z "$BT_DIR" ]; then
  echo "Keine build-tools im Android SDK gefunden" >&2
  exit 1
fi
AAPT2="$BT_DIR/aapt2"; [ -x "$AAPT2" ] || AAPT2="$BT_DIR/aapt2.exe"
ZIPALIGN="$BT_DIR/zipalign"; [ -x "$ZIPALIGN" ] || ZIPALIGN="$BT_DIR/zipalign.exe"
for needed in "$AAPT2" "$ZIPALIGN" "$BT_DIR/lib/d8.jar" "$BT_DIR/lib/apksigner.jar"; do
  if [ ! -e "$needed" ]; then echo "Fehlt im SDK: $needed" >&2; exit 1; fi
done

PLATFORM_JAR=""
for v in 35 34 36 37; do
  if [ -f "$SDK/platforms/android-$v/android.jar" ]; then PLATFORM_JAR="$SDK/platforms/android-$v/android.jar"; break; fi
done
if [ -z "$PLATFORM_JAR" ]; then
  PLATFORM_JAR="$(ls "$SDK"/platforms/*/android.jar 2>/dev/null | head -1 || true)"
fi
if [ -z "$PLATFORM_JAR" ]; then
  echo "Keine Android-Plattform (android.jar) im SDK gefunden" >&2
  exit 1
fi

JH=""
if [ -n "${JAVA_HOME:-}" ]; then JH="$(to_posix "$JAVA_HOME")"; fi
if [ -n "$JH" ] && [ -x "$JH/bin/javac" ]; then
  JAVAC="$JH/bin/javac"; JAVA="$JH/bin/java"; KEYTOOL="$JH/bin/keytool"
elif [ -n "$JH" ] && [ -x "$JH/bin/javac.exe" ]; then
  JAVAC="$JH/bin/javac.exe"; JAVA="$JH/bin/java.exe"; KEYTOOL="$JH/bin/keytool.exe"
else
  JAVAC="$(command -v javac || true)"; JAVA="$(command -v java || true)"; KEYTOOL="$(command -v keytool || true)"
fi
if [ -z "$JAVAC" ] || [ -z "$JAVA" ] || [ -z "$KEYTOOL" ]; then
  echo "Java (JDK) nicht gefunden" >&2
  exit 1
fi
PYTHON="$(command -v python3 || command -v python || true)"
if [ -z "$PYTHON" ]; then
  echo "Python 3 nicht gefunden" >&2
  exit 1
fi

BUILD="android/build"
ASSETS="android/assets/www"
DIST="android/dist"
rm -rf "$BUILD" "$ASSETS"
mkdir -p "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$ASSETS" "$DIST"

# Web-App in die Assets kopieren: eine Quelle (Projektwurzel), keine Kopie im Git.
cp -R icons "$ASSETS/"
cp manifest.json sw.js "$ASSETS/"
"$PYTHON" scripts/minify_web.py "$ASSETS"

echo "==> Ressourcen kompilieren"
"$AAPT2" compile --dir android/res -o "$BUILD/res.zip"

echo "==> Manifest, Ressourcen und Assets verknüpfen"
"$AAPT2" link \
  -o "$BUILD/base-unsigned.apk" \
  -I "$PLATFORM_JAR" \
  --manifest android/AndroidManifest.xml \
  -A "android/assets" \
  --java "$BUILD/gen" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay \
  "$BUILD/res.zip"

echo "==> Java kompilieren"
R_JAVA="$(find "$BUILD/gen" -name R.java | head -1)"
JAVA_FILES=()
while IFS= read -r java_file; do JAVA_FILES+=("$java_file"); done < <(find android/src -name '*.java' | sort)
"$JAVAC" -nowarn -source 8 -target 8 -Xlint:-options \
  -bootclasspath "$PLATFORM_JAR" -d "$BUILD/classes" \
  "$R_JAVA" "${JAVA_FILES[@]}"

echo "==> Bytecode nach DEX (d8)"
CLASS_FILES=()
while IFS= read -r -d '' class_file; do CLASS_FILES+=("$class_file"); done < <(find "$BUILD/classes" -name '*.class' -print0)
"$JAVA" -cp "$BT_DIR/lib/d8.jar" com.android.tools.r8.D8 --release \
  --lib "$PLATFORM_JAR" --min-api "$MIN_SDK" --output "$BUILD/dex" "${CLASS_FILES[@]}"

echo "==> classes.dex in die APK legen"
"$PYTHON" scripts/apk_add_dex.py "$BUILD/base-unsigned.apk" "$BUILD/dex/classes.dex"

echo "==> Ausrichten und signieren"
"$ZIPALIGN" -f -p 4 "$BUILD/base-unsigned.apk" "$BUILD/aligned.apk"
KS="android/keystore/bilanz-release.jks"
KS_PASS="${ANDROID_KEYSTORE_PASSWORD:-bilanz2026}"
KS_ALIAS="${ANDROID_KEY_ALIAS:-bilanz}"
KEY_PASS="${ANDROID_KEY_PASSWORD:-bilanz2026}"
mkdir -p android/keystore
if [ ! -f "$KS" ]; then
  echo "==> Signaturschlüssel erzeugen (für spätere Updates denselben Schlüssel behalten)"
  "$KEYTOOL" -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KEY_PASS" \
    -alias "$KS_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Bilanz der Republik, O=Politikvereinfacher, C=DE"
fi
"$JAVA" -jar "$BT_DIR/lib/apksigner.jar" sign \
  --ks "$KS" --ks-key-alias "$KS_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KEY_PASS" \
  --out "$DIST/$APK_NAME" "$BUILD/aligned.apk"
"$JAVA" -jar "$BT_DIR/lib/apksigner.jar" verify --verbose "$DIST/$APK_NAME" | head -6
echo "Fertig: $DIST/$APK_NAME"
