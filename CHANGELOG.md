# Änderungsprotokoll

Alle nennenswerten Änderungen an der Jagd-Strecke-App.
Versionen nach [Semantic Versioning](https://semver.org/lang/de/): **MAJOR** (große Umbauten) · **MINOR** (neue Funktionen) · **PATCH** (Fehlerbehebungen).

## [2.0.0] – in Arbeit (Beta)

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
