# Änderungsprotokoll

Alle nennenswerten Änderungen an der Jagd-Strecke-App.
Versionen nach [Semantic Versioning](https://semver.org/lang/de/): **MAJOR** (große Umbauten) · **MINOR** (neue Funktionen) · **PATCH** (Fehlerbehebungen).

## [2.1.0] – noch nicht veröffentlicht (Beta)

### Neu: Jagdarten im Niederwildrevier
- „Ansitz“ heißt jetzt **Einzeljagd** mit Auswahl *Ansitz, Baujagd, Fallwild*.
- „Treibjagd“ heißt jetzt **Gesellschaftsjagd** mit Auswahl *Treibjagd, Krähentag, Taubentag, Raubwildtag* – alle als Sammelerfassung mit gemeinsamer Karte in der Strecke.
- Bei Fallwild heißt das Feld „Erleger“ **„Finder“** (Pflicht wie bisher).
- Gespeichert wird die gewählte Jagdart (z. B. „Krähentag“); bestehende Einträge „Ansitz“/„Treibjagd“ bleiben unverändert gültig.

### Neues Design
- Eigenes Erscheinungsbild „Jagdbuch“: Tannengrün als Hauptfarbe, Orange nur als Akzent, warmer Papierton; Regeln in [`DESIGN.md`](DESIGN.md).
- Kompakter grüner Kopf mit Fährten-Zeichen; Projekt und Saison in einer Zeile, Sync-Status als Punkt.
- Navigation unten am Bildschirm mit Symbolen – mit dem Daumen erreichbar.
- Einheitliche Linien-Symbole statt Emojis.
- Strecke: farbige Markierung je Wildgruppe (Schalenwild, Raubwild, Niederwild), Revier und Erleger in einer Zeile, Filter als wischbare Leiste.
- Statistik: Kennzahl-Kacheln (Gesamt, Schalenwild, Raubwild, Niederwild, Gesellschaftsjagden); Balken vergleichbar skaliert.
- Neuer Anmeldebildschirm; Feldnamen in normaler Schreibweise, „optional“ klein dahinter.
- Dunkelmodus in Grünschwarz.

### Barrierefreiheit
- Zoomen auf dem Handy wieder möglich.
- Alle Texte mit ausreichendem Kontrast (mind. 4,5:1), sichtbarer Fokusrahmen für Tastaturbedienung, größere Klickflächen.
- Statusleiste des Handys in App-Farbe.

## [2.0.0] – 2026-12-15

### Neu
- **Reviertypen Hochwild / Niederwild** je Projekt.
- **Hochwildrevier:** vor jeder Eintragung Auswahl „Mit Wildmarke“ (Rot-, Dam-, Schwarz-, Rehwild) oder „Ohne Wildmarke“ (Fuchs, Waschbär, Marderhund, Dachs).
- **Niederwildrevier:** Auswahl „Ansitz“ oder „Treibjagd“; Wildarten inkl. Feldhase, Kaninchen, Fasan, Taube, Krähe, Stockente, Graugans, Marder, Iltis, Mink, Nutria u. a.
- **Treibjagd-Sammelerfassung:** Datum, Revier, Streckenfoto; Schalenwild als Zeilen mit Geschlecht, AK und Anzahl (Pflicht); übrige Wildarten als Stückzahl per +/−. In der Strecke als eine Karte zusammengefasst.
- **Niederwildrevier ohne Wildmarken:** auch Reh-, Schwarz- und Damwild werden dort ohne Wildmarke erfasst.
- **Damwild** als Wildart mit Wildmarke.
- **Admin-Tab** (nur für Admins): Projekte anlegen/bearbeiten inkl. Reviertyp, Personen für Projekte freischalten.
- **Versionsanzeige** im Fuß der App, dieses Änderungsprotokoll, Beta-Umgebung unter `/beta/`.

### Geändert
- Wildmarke, Altersklasse, Geschlecht und Gewicht sind nur noch bei Schalenwild Pflicht; bei anderem Wild sind Geschlecht/Gewicht optional.
- Statistik zählt in Stück (Sammelposten mit Stückzahl), zusätzlich Auswertung nach Jagdart.
- CSV-Export um die Spalten *Stückzahl* und *Jagdart* erweitert (hinten angehängt).
- Strecke: zusätzlicher Filter nach Jagdart.
- Nach jedem Update laden Browser automatisch die neuen Dateien (Cache-Busting).

## [1.0.0] – 2026-10-23
- Erfassen, Strecke, Statistik, CSV-Export; Saisons (Jagdjahr 1.4.–31.3.).
- Login per E-Mail/Passwort, Projekte Kavelstorf und Gnoien mit getrennten Daten.
- Automatischer Import der monatlichen Streckenliste (Apps Script).
