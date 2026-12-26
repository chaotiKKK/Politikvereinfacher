# Design: Wirkungskarte, Schuldenbremse, Wahlmonitor live

Stand: 2026-12-26. Freigegeben vom Nutzer ("Alles in einem Zug").

## Nachtrag 2026-12-26 (nach kritischer Prüfung)
- Wirkungskarte bleibt. Dazu kommt ein Umschalter "Karte | Tabelle": Tabelle 1 zeigt alle Wirkungen (von, auf, Richtung, Begründung), Tabelle 2 alle Werte (Gruppe, Wert, Art, Grund, Fakten).
- Der Rechner "Was wäre, wenn …" in der Wirkungskarte entfällt.
- Die Sitzprojektion im Wahlmonitor entfällt (Sainte-Laguë, Hürde, Ausnahmen, Mehrheiten). Es bleiben Umfrageschnitt und Umfragentabelle.
- `data/wahlen.json` enthält nur noch schluessel, name, naechste_wahl und quelle. Sitze, Hürde, Ausnahmen und Mindestsitz-Hinweise entfallen.

## Ziel
1. Wirkungskarte: zeigt, welche Werte von welchen abhängen (Pfeile + / −).
2. Kapitel XIV Schuldenbremse & Sondervermögen mit Quellen aus fakten.json.
3. Kapitel XV Wahlmonitor live: Umfragen von api.dawum.de (nur echte Live-Daten).
4. Offene Punkte: aus dem Datenstand (Status offen/unklar).

## Regeln
- Keine erfundenen Werte. Ungeprüft = "Nicht in data/fakten.json" oder offen.
- Wahlmonitor: nur Live-Daten. Keine Daten = "Keine Live-Daten". Keine Simulation.
- Umfrage-Schnitt ist keine Vorhersage. Klarer Hinweis auf der Seite.
- Quelle und Stand der Daten werden angezeigt (dawum.de, ODC-ODbL, Last_Update).

## Dateien
- `data/fakten.json`: neue Einträge XIV-1 … XIV-n (mit Quelle, Link, Stand, Status).
- `data/wirkung.json`: Knoten (id, name, gruppe, typ quelle|rechnung|annahme, fakten[], grund) und Kanten (von, nach, vorzeichen + / −, grund).
- `data/wahlen.json`: Parlamente (Schlüssel, Name, Sitze, Hürde, Ausnahmen, nächste Wahl + Quelle).
- `data/offene-punkte.json`: nur wenn nötig; sonst aus fakten.json abgeleitet.
- `deutschland-bilanz-optimiert.html`: neue Sektionen, Menü-Links, Rechner, Wahlmonitor.

## Wahlmonitor
- Fenster 14 / 30 / 60 Tage, Auswahl im Dropdown.
- Alle Umfragen im Fenster, gleiches Gewicht je Umfrage, nur Parteien (Listenumfragen).
- Sitzprojektion Sainte-Laguë/Schepers je Parlament, Hürde und Ausnahmen aus wahlen.json.
- Mehrheitsoptionen werden gezeigt.

## Prüfung
- JSON parst. Alle data-fakten-IDs existieren.
- Skript-Syntax ok. jsdom-Render ohne Fehler, mit echter Live-Antwort aus /tmp/dawum.json.
- Nicht geprüft: echter Browser (VM hat keinen).
- Kein Commit, kein Push.
