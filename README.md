# Jagd-Strecke

Web-App zum Erfassen und Auswerten von Abschüssen – mehrere Projekte (aktuell **Kavelstorf** und **Gnoien**) mit getrennten Daten.

- **Website:** https://jjk-koe.github.io/Jagd-Tagebuch/ (GitHub Pages, liefert diesen Ordner direkt aus)
- **Datenbank & Login:** Firebase-Projekt `jagd-tagebuch` (Firestore + Authentication)
- **Testversion (Beta):** https://jjk-koe.github.io/Jagd-Tagebuch/beta/ (Branch `beta`)
- **Automatischer Import:** Google Apps Script im Agent-Postfach (Kopie: `firebase/streckenliste-import.gs`)
- **Version & Änderungen:** `js/version.js` und [`CHANGELOG.md`](CHANGELOG.md)

## Aufbau

```
index.html              Seitengerüst (nur HTML) + Symbole (SVG)
DESIGN.md               ★ Designregeln: Farben, Schrift, Abstände, Komponenten
css/style.css           Aussehen inkl. Dark Mode (Werte aus DESIGN.md)
fonts/                  Schrift „Bitter“ (selbst gehostet, OFL-Lizenz)
img/icon.png            App-Symbol (Homescreen)
js/
  version.js            ★ Versionsnummer (bei jedem Release anpassen)
  config.js             ★ Wildarten, Reviertypen, feste Projekte – hier wird gepflegt
  admin.js              Admin-Tab: Projekte und Freischaltungen
  daten.js              Firebase-Verbindung, Laden/Speichern/Löschen
  anmeldung.js          Login, Passwort vergessen, Abmelden
  saison.js             Jagdjahr (1.4.–31.3.) und Saisonauswahl
  formular.js           Erfassen + Bearbeiten (gemeinsame Pflichtfeld-Prüfung), Foto
  strecke.js            Liste mit Filtern
  statistik.js          Auswertungen
  export.js             CSV-Export für Excel
  oberflaeche.js        Helfer: Tabs, Meldungen, Foto-Ansicht, Neu-Hinweis
  main.js               Start, verbindet alles
.github/workflows/
  pages.yml             Veröffentlicht main unter / und beta unter /beta/
  beta-anstossen.yml    Push auf beta → Seite neu bauen
firebase/
  firestore.rules       Datenbank-Regeln (in der Firebase-Konsole einfügen)
  streckenliste-import.gs  Import-Skript (Kopie, persönliche Angaben entfernt)
```

## Häufige Handgriffe

### Neue Person freischalten
1. Firebase-Konsole → **Authentication → Nutzer hinzufügen** (E-Mail + Startpasswort).
2. App → Tab **Admin → Person freischalten**: E-Mail eintragen, Projekte anhaken.
3. Die Person kann in der App über „Passwort vergessen?“ ein eigenes Passwort setzen.

### Neues Projekt / neues Revier
App → Tab **Admin → Neues Projekt** (Name, Reviertyp, Reviere) bzw. ✏️ beim Projekt.
Neue Projekte speichern ihre Daten in `<kennung>_entries` / `<kennung>_seasons`;
die Firestore-Regeln geben solche Sammlungen automatisch frei.

### Admin-Rolle vergeben
Nur in der Firebase-Konsole: Firestore → `users/{email}` → Feld `rolle` (String) = `admin`.

### Änderungen testen und veröffentlichen
1. Änderungen auf Branch **`beta`** → erscheint nach 1–2 Min. unter `/beta/`.
2. Testen (am besten in einem eigenen Test-Projekt).
3. Version in `js/version.js` und `CHANGELOG.md` setzen, Pull Request `beta → main` mergen.
4. Auf GitHub ein Release mit Tag `vX.Y.Z` erstellen.

## Hinweise
- Der Firebase-`apiKey` in `config.js` ist öffentlich und kein Geheimnis; geschützt wird über
  Login und Firestore-Regeln. Selbstregistrierung ist in Firebase deaktiviert.
- Kavelstorf nutzt aus historischen Gründen die Sammlungen `entries` / `seasons` ohne Vorsatz –
  diese Namen **nicht** ändern, sonst findet das Import-Skript die Daten nicht mehr.
- Fotos werden verkleinert direkt im Eintrag gespeichert.
- Beta und Live nutzen **dieselbe Datenbank** und dieselben Firestore-Regeln. Regeln deshalb immer
  so ändern, dass auch die Live-Version weiter funktioniert.
