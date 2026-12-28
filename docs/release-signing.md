# Release-Signatur und Google-Play-Upload

Diese Anleitung beschreibt den aktuellen Stand und die fehlenden Schritte für:

- die Windows-Signatur (Workflow `.github/workflows/windows-release.yml`)
- den Google-Play-Upload (Workflow `.github/workflows/play-release.yml`)

Repository: `chaotiKKK/Politikvereinfacher`

## Stand der Secrets

| Secret | Zweck | Status |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Android-Upload-Keystore (`android/keystore/bilanz-release.jks`) als Base64 | vorhanden |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort des Keystores | gesetzt (`bilanz2026`) |
| `ANDROID_KEY_ALIAS` | Schlüssel-Alias | gesetzt (`bilanz`) |
| `ANDROID_KEY_PASSWORD` | Schlüssel-Passwort | gesetzt (`bilanz2026`) |
| `WINDOWS_CSC_LINK` | Windows-Signaturzertifikat (PFX) als Base64 oder Dateipfad/URL | **fehlt** |
| `WINDOWS_CSC_KEY_PASSWORD` | Passwort für das PFX | **fehlt** |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | JSON-Schlüssel des Google-Service-Kontos für die Play Developer API | **fehlt** |

Der Upload-Keystore wurde geprüft: Die Signatur der zuletzt gebauten
`Bilanz-Android-1.4.0.apk` passt zum lokalen Keystore
(`SHA-256: 9B:70:59:3B:4B:A2:9C:9E:5F:8A:41:76:AC:00:82:66:68:3F:0D:3F:86:27:50:CB:CD:1B:A4:08:33:47:0D:E9`).
Das Secret `ANDROID_KEYSTORE_BASE64` passt also zum gebauten Bundle.

## Was bereits eingerichtet ist

- `windows-release.yml` übergibt `WINDOWS_CSC_LINK` und `WINDOWS_CSC_KEY_PASSWORD`
  an `electron-builder`. Fehlt das Zertifikat, wird unsigniert gebaut und der Lauf
  gibt eine Warnung aus. Ist `WINDOWS_CSC_LINK` gesetzt und das Passwort leer,
  bricht der Lauf ab. Nach dem Build wird geprüft, dass die EXEs eine Signatur haben.
- `play-release.yml` prüft zu Beginn, ob `ANDROID_KEYSTORE_BASE64` und
  `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` gesetzt sind. Danach baut sie das AAB mit dem
  Upload-Keystore und lädt es als Entwurf (`status: draft`) in den gewählten Track hoch.
- Die Signatur-Secrets für Android werden an `build_apk.sh` und `build.gradle`
  übergeben. Lokale Builds nutzen ohne diese Variablen die bisherigen Werte
  (`bilanz2026`, Alias `bilanz`).

## Fehlende Schritte: Windows-Signatur

Es gibt auf dem Rechner kein vertrauenswürdiges Code-Signing-Zertifikat. Ein
selbst erstelltes Zertifikat wurde bewusst **nicht** gesetzt: Windows zeigt damit
weiter „Unbekannter Herausgeber“. Außerdem schreibt electron-builder den
Herausgebernamen des Zertifikats in `app-update.yml`. Installierte Builds prüfen
bei späteren Updates genau diesen Namen. Ein Wechsel auf ein anderes Zertifikat
würde deshalb nur Installationen stören, die mit dem Übergangszertifikat gebaut
wurden.

1. Code-Signing-Zertifikat beschaffen, zum Beispiel:
   - ein OV- oder EV-Code-Signing-Zertifikat bei einer Zertifizierungsstelle
     (das Zertifikat muss auf den Namen des Herausgebers lauten), oder
   - Azure Trusted Signing (Microsoft-Konto und Azure-Abonnement nötig).
2. Zertifikat als passwortgeschütztes PFX exportieren (Windows-Zertifikatsspeicher
   → Zertifikat → Exportieren → „Persönlicher Informationsaustausch – PKCS #12“).
3. PFX als Base64 setzen und das Passwort als Secret speichern (in Git Bash):

   ```bash
   base64 -w0 zertifikat.pfx > csc-link.b64
   gh secret set WINDOWS_CSC_LINK --repo chaotiKKK/Politikvereinfacher < csc-link.b64
   rm csc-link.b64
   gh secret set WINDOWS_CSC_KEY_PASSWORD --repo chaotiKKK/Politikvereinfacher --body "PFX-PASSWORT"
   ```

4. Neuen Versions-Tag pushen (z. B. `1.5.0` in `VERSION`, dann `git tag v1.5.0`).
   Der Workflow „Windows release“ signiert Installer und portable EXE und hängt
   `latest.yml` sowie die Blockmap an das Release. Im Log erscheint die Zeile
   „Verify signature“ mit dem Herausgeber.
5. Alle späteren Releases mit demselben Zertifikat signieren, damit der
   Herausgebername für Auto-Updates gleich bleibt.

Hinweis: Die bisherigen Releases (zuletzt `v1.4.0`) sind ohne Signatur
veröffentlicht. Ein nachträgliches Signieren erfordert einen neuen Build
(z. B. `v1.5.0`).

## Fehlende Schritte: Google Play

Es gibt kein Google-Play-Konto und kein Service-Konto. Das Bundle wird bei Bedarf
lokal mit `bash scripts/build_aab.sh` gebaut und liegt danach unter
`android/dist/Bilanz-Android-1.4.0.aab`. Der Ordner `android/dist/` ist nicht in Git
und muss deshalb neu gebaut werden, falls die Datei fehlt.

1. Google-Play-Entwicklerkonto erstellen (einmalig 25 USD) und im Play Console
   eine App mit der Paket-ID `de.politikvereinfacher.bilanz` anlegen.
2. Erstes AAB manuell in der Play Console hochladen (z. B. in „Interner Test“).
   Die Play API kann keine neue App anlegen; der erste Upload muss manuell
   erfolgen. Dabei denselben Upload-Schlüssel verwenden, der in
   `ANDROID_KEYSTORE_BASE64` steckt. Falls die Play Console einen anderen
   Upload-Schlüssel verlangt, muss `ANDROID_KEYSTORE_BASE64` mit dem neuen
   Keystore ersetzt werden.
3. In der Google Cloud Console ein Projekt anlegen und die API
   „Google Play Android Developer API“ aktivieren.
4. Ein Service-Konto anlegen, einen JSON-Schlüssel herunterladen und die
   E-Mail-Adresse des Service-Kontos in der Play Console unter
   „Benutzer und Berechtigungen“ einladen. Rechte für die App vergeben:
   Releases in Test-Tracks und Produktion veröffentlichen.
5. JSON-Schlüssel als Secret setzen:

   ```bash
   gh secret set GOOGLE_PLAY_SERVICE_ACCOUNT_JSON --repo chaotiKKK/Politikvereinfacher < service-account.json
   ```

6. Workflow starten:

   ```bash
   gh workflow run play-release.yml --repo chaotiKKK/Politikvereinfacher -f track=internal
   gh run watch --repo chaotiKKK/Politikvereinfacher
   ```

7. Der Upload erstellt einen Entwurf (`status: draft`) im gewählten Track. Den
   Entwurf in der Play Console prüfen und freigeben.
8. Für den Track „Produktion“ verlangt die Play Console zusätzlich: Store-Eintrag
   (Beschreibung, Screenshots, App-Symbol), Datenschutzerklärung, Formular zur
   Datensicherheit und Inhaltsbewertung. Diese Angaben werden in der Play Console
   ausgefüllt und gehören nicht in das Repository.

## Prüfen

```bash
gh secret list --repo chaotiKKK/Politikvereinfacher
gh run list --repo chaotiKKK/Politikvereinfacher --workflow play-release.yml
gh run list --repo chaotiKKK/Politikvereinfacher --workflow windows-release.yml
```
