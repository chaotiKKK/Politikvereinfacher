# Die Bilanz der Republik – Android-App

Eine schlanke WebView-Hülle um `deutschland-bilanz-optimiert.html`. Die Seite wird aus
`assets/www` über die virtuelle Adresse `https://appassets.androidplatform.net/` ausgeliefert.
Dadurch funktionieren `fetch()`, `localStorage` und der Service Worker wie im Browser.

## Bauen

Voraussetzungen: Android SDK (`ANDROID_HOME` oder `%LOCALAPPDATA%\Android\Sdk`), JDK 17 oder 21, Python 3.

```bash
bash scripts/build_apk.sh
```

Ergebnis: `android/dist/Bilanz-Android-1.1.0.apk`.

Der Build nutzt nur Werkzeuge aus dem SDK (`aapt2`, `d8`, `zipalign`, `apksigner`) und braucht
kein Gradle. Die Web-Dateien werden beim Bauen aus der Projektwurzel nach `android/assets/www`
kopiert; dort liegt keine zweite Quelle im Git.

## Signatur

`android/keystore/bilanz-release.jks` ist ein lokaler, selbst erzeugter Schlüssel
(Passwort `bilanz2026`, Alias `bilanz`). Er ist kein Geheimnis für die Öffentlichkeit, sondern
sorgt dafür, dass spätere Versionen als Update über die alte App installiert werden können.
Wer den Schlüssel verliert, muss die App vor einem Update deinstallieren.

## Verhalten

- Externe Links öffnen den System-Browser.
- Der Zurück-Knopf geht in der Seite zurück.
- Der PDF-Knopf der Seite öffnet den Android-Druckdialog (dort auch „Als PDF speichern“).
- Die Systemschriftgröße wird bis ±30 % übernommen.
- Die Live-Umfragen (Kapitel XV) brauchen Internet; alle anderen Daten liegen in der APK.
