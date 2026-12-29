# Die Bilanz der Republik – Android-App

Eine schlanke WebView-Hülle um `deutschland-bilanz-optimiert.html`. Die Seite wird aus
`assets/www` über die virtuelle Adresse `https://appassets.androidplatform.net/` ausgeliefert.
Dadurch funktionieren `fetch()`, `localStorage` und der Service Worker wie im Browser.

## Bauen

Voraussetzungen: Android SDK (`ANDROID_HOME` oder `%LOCALAPPDATA%\Android\Sdk`), JDK 17 oder 21, Python 3.

```bash
bash scripts/build_apk.sh
```

Ergebnis: `android/dist/Bilanz-Android-1.5.4.apk`.

Der Build nutzt nur Werkzeuge aus dem SDK (`aapt2`, `d8`, `zipalign`, `apksigner`) und braucht
kein Gradle. Die Web-Dateien werden beim Bauen aus der Projektwurzel nach `android/assets/www`
kopiert; dort liegt keine zweite Quelle im Git.

## Signatur

`android/keystore/bilanz-release.jks` ist ein lokaler, selbst erzeugter Schlüssel
(Standard-Passwort `bilanz2026`, Alias `bilanz`). Die Umgebungsvariablen
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` und `ANDROID_KEY_PASSWORD` überschreiben
diese Werte. In GitHub Actions kommen sie aus Repository-Secrets (siehe
`docs/release-signing.md`). Wer den Schlüssel verliert, muss die App vor einem Update
deinstallieren.

## Verhalten

- Externe Links öffnen den System-Browser.
- Der Zurück-Knopf geht in der Seite zurück.
- Der PDF-Knopf der Seite öffnet den Android-Druckdialog (dort auch „Als PDF speichern“).
- Die Systemschriftgröße wird bis ±30 % übernommen.
- Die Live-Umfragen (Kapitel XV) brauchen Internet; alle anderen Daten liegen in der APK.
- Auto-Update: Beim Start prüft die App die letzte GitHub-Release auf einen höheren
  versionCode. Der versionCode steht in der Release-Notiz (`versionCode: 10504`) und wird aus
  der Version abgeleitet: major*10000 + minor*100 + patch (1.5.4 -> 10504). Die App vergleicht
  ihn mit dem eigenen versionCode und lädt nur eine neuere APK. Der Nutzer bestätigt den
  Download. Danach lädt die App die APK in den Cache und öffnet den System-Installer. Dafür
  braucht die App die Berechtigung „Unbekannte Apps installieren“ (Android 8+); ohne sie
  öffnet die App zuerst die passende Einstellung. „Später“ merkt sich den versionCode, damit
  die App nicht bei jedem Start fragt.
