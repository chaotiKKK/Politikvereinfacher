# Die Bilanz der Republik

Interaktives Haushaltsbuch über Ausgaben, Steuern, Schulden, Soziales und Energie in
Deutschland 2014–2026. Alle Werte liegen mit Quelle, Stand und Prüfstatus in `data/fakten.json`.

## Dateien

| Pfad | Inhalt |
| --- | --- |
| `deutschland-bilanz-optimiert.html` | Die App: eine einzige HTML-Datei mit CSS, JS und SVG-Diagrammen |
| `data/fakten.json` | 300 Fakten mit Quelle, Link, Stand und Prüfstatus |
| `data/wirkung.json`, `data/wahlen.json` | Wirkungskarte und Umfrage-Basis |
| `scripts/validate_fakten.py` | Prüft Schema, IDs und Kapitel von `fakten.json` |
| `scripts/check_fakten_links.py` | Prüft die Quell-Links |
| `windows/` | Electron-Hülle für die Windows-App |
| `android/` | WebView-Hülle für die Android-App |
| `VERSION` | Eine Quelle für die Versionsnummer aller Builds |
| `scripts/build_apk.sh` | Baut die APK ohne Gradle |
| `scripts/build_aab.sh` | Baut das Android App Bundle (.aab) für Google Play |
| `e2e/` | Playwright-Tests für Navigation, Charts und Teilen |

## Lokal starten

Die Seite braucht einen kleinen Webserver, weil sie `data/*.json` per `fetch` lädt:

```bash
python -m http.server 8123
# dann http://127.0.0.1:8123/deutschland-bilanz-optimiert.html öffnen
```

Selbsttest mit allen Diagrammen und Unit-Tests: `…/deutschland-bilanz-optimiert.html?selftest`

## Bedienung

- Sticky-Navigation mit Kapitelmenü (☰ Kapitel), Suche (`/`), Theme, Zoom, Textgröße und Schriftart.
- „Auf einen Blick“ fasst die wichtigsten Zahlen zusammen; eine Lesehilfe erklärt Farben und Zeichen.
- Jedes Diagramm hat „Größer anzeigen“ für ein gut lesbares Fenster. Tabellen sind per Tastatur scrollbar.
- Am Kapitelende gibt es „Zurück“ und „Weiter“.

## Prüfen

```bash
python scripts/validate_fakten.py
python scripts/check_fakten_links.py
```

## Veröffentlichung und Signatur

Welche GitHub-Secrets für Windows-Signatur und Google-Play-Upload nötig sind und
welche Schritte fehlen, steht in [docs/release-signing.md](docs/release-signing.md).

## Windows-App

```bash
cd windows
npm ci
npm run build
# Ergebnis: portable EXE, NSIS-Installer, latest.yml für Auto-Update
# Die installierte Version aktualisiert sich aus GitHub Releases.
```

## Android-App

Voraussetzungen: Android SDK (`ANDROID_HOME` oder `%LOCALAPPDATA%\Android\Sdk`), JDK 17/21, Python 3.

```bash
bash scripts/build_apk.sh
# Ergebnis: android/dist/Bilanz-Android-1.2.0.apk

bash scripts/build_aab.sh
# Ergebnis: android/dist/Bilanz-Android-1.2.0.aab (für Google Play)
```

Details siehe `android/README.md`.
