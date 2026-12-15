# DESIGN.md – Jagd-Strecke

Richtung: **Jagdbuch statt Büro-App.** Ruhiges Tannengrün als Hauptfarbe, Signal-Orange nur als
sparsamer Akzent, warmer Papierton als Hintergrund. Professionell, gut lesbar im Freien, mit einer
Hand bedienbar. Alle Werte stehen als CSS-Variablen in `css/style.css` – im Code immer die Namen
verwenden, nie feste Farbwerte.

## Farben

| Variable | Hell | Dunkel | Rolle |
|---|---|---|---|
| `--bg` | `#F5F2EA` | `#111712` | Seitenhintergrund (Papierton) |
| `--surface` | `#FFFFFF` | `#19211B` | Karten, Eingabefelder, Fenster |
| `--surface-2` | `#ECE7DC` | `#222B24` | Ruhige Flächen: Pills, Zähler, Hover |
| `--border` | `#DDD6C8` | `#2D382F` | Linien, Kartenrand |
| `--border-strong` | `#C5BCA9` | `#3E4B40` | Rand von Eingabefeldern |
| `--text` | `#1E2620` | `#E9EDE6` | Haupttext |
| `--text-2` | `#4A544B` | `#B0B9AE` | Nebentext (Datum, Revier, Erleger) |
| `--text-3` | `#5F675E` | `#8D978B` | Hinweise, Fußzeile – mind. 4,5:1 |
| `--primary` | `#2E5A39` | `#7DB98A` | **Tannengrün:** Hauptbuttons, aktive Navigation, Links, Balken |
| `--primary-strong` | `#22412A` | `#18261B` | Kopfleiste, Login-Kopf, Statusleiste |
| `--primary-soft` | `#E2EBE1` | `#1F3324` | Erfolgsmeldungen, aktive Pills |
| `--on-primary` | `#FFFFFF` | `#0E1A11` | Text auf `--primary` |
| `--accent` | `#B85A16` | `#E8873F` | **Signal-Orange:** nur Saison-Chip, Treibjagd, „neue Abschüsse“ |
| `--accent-soft` | `#F8E5D3` | `#36241A` | Hintergrund für Orange-Akzente |
| `--accent-text` | `#94440E` | `#F0A36A` | Text auf `--accent-soft` |
| `--danger` / `--danger-soft` | `#A8231B` / `#F8E1DE` | `#F08F85` / `#3A1B18` | Löschen, Fehler |

**Wildgruppen** (Markierung links an der Strecke-Karte, Statistik):
`--wg-schalen` Tannengrün · `--wg-raub` Rostbraun `#8A4B2A` / `#D08B66` · `--wg-nieder` Oliv `#7A6E2E` / `#C2B46A`.

Regeln: Orange nie für Buttons oder große Flächen. Pro Bildschirm höchstens ein orangefarbenes Element.
Bedeutung nie nur über Farbe – immer mit Text oder Symbol.

## Schrift

- **Bitter** (Slab-Serif, 600/700, selbst gehostet in `fonts/`, OFL-Lizenz) für App-Titel, Wildart in
  Karten, Abschnittstitel und Kennzahlen. Gibt den „Jagdbuch“-Charakter.
- **Systemschrift** (`-apple-system, Segoe UI, Roboto, …`) für alles andere.

| Stufe | Größe / Zeilenhöhe | Verwendung |
|---|---|---|
| `--fs-xs` | 12 / 16 | Pills, Fußzeile, Navigation |
| `--fs-sm` | 14 / 20 | Nebentext, Labels, Hinweise |
| `--fs-md` | 16 / 24 | Fließtext, Eingabefelder (nie kleiner – sonst zoomt iOS) |
| `--fs-lg` | 18 / 24 | Wildart in Karten, Fenstertitel |
| `--fs-xl` | 22 / 28 | App-Titel, Abschnittstitel |
| `--fs-2xl` | 32 / 36 | Kennzahlen in der Statistik |

Labels in normaler Schreibweise (keine Großbuchstaben); „optional“ klein und grau dahinter.

## Abstände, Form, Tiefe

- 4er-Raster: `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 20 · `--s-6` 24 · `--s-8` 32
- Inhaltsbreite max. 480 px (App ist fürs Handy gebaut, am Desktop mittig).
- Radien: `--r-sm` 8 (Pills innen, kleine Buttons) · `--r-md` 12 (Felder, Buttons) · `--r-lg` 16 (Karten, Fenster)
- Schatten: `--shadow-1` für Karten (sehr dezent), `--shadow-2` für Fenster, Banner und untere Navigation.
- Klickflächen mind. 44 × 44 px.

## Komponenten

- **Kopf:** Tannengrün (`--primary-strong`), Fährten-Zeichen + Projekttitel in Bitter, rechts
  Sync-Punkt und Abmelden. Darunter eine Kontextleiste mit Projekt- und Saisonauswahl in einer Zeile.
- **Untere Navigation:** fest unten, Symbol + Beschriftung, aktiver Punkt in `--primary` mit
  hellgrüner Fläche. Erreichbar mit dem Daumen.
- **Buttons:** *Primär* (`--primary`, gefüllt) – eine Hauptaktion pro Ansicht. *Sekundär* (Rand,
  `--surface`). *Leise* (nur Text/Symbol). *Gefahr* (`--danger-soft`). Alle mit sichtbarem
  Fokusring (`:focus-visible`, 2 px `--primary`) und Deaktiviert-Zustand (50 % Deckkraft).
- **Eingabefelder:** `--surface`, Rand `--border-strong`, Fokus = Rand `--primary` + weicher Ring.
- **Strecke-Karte:** weiße Karte, links 4 px Markierung in der Farbe der Wildgruppe, Wildart in
  Bitter, Datum rechts, darunter Revier · Erleger mit Symbolen, dann Pills (Geschlecht, AK, kg, Nr.).
  Treibjagd: Markierung und Badge in Orange.
- **Kennzahl-Kacheln:** Zahl in Bitter `--fs-2xl`, Beschriftung `--fs-sm` `--text-2`.
- **Balken:** `--primary`, Länge relativ zum größten Wert des Abschnitts.
- **Meldungen:** Erfolg `--primary-soft`, Fehler `--danger-soft`, „Neue Abschüsse“ als Orange-Banner.

## Symbole und Bilder

- Ein einheitlicher Satz schlichter Linien-Symbole (1,75 px Strich, 24er Raster, Lucide-Stil) als
  SVG-Sprite in `index.html`, eingebunden über `icon('name')` aus `js/oberflaeche.js`.
  **Keine Emojis** in der Oberfläche.
- Markenzeichen: stilisierte Schalenwild-Fährte (`#i-faehrte`).
- Fotos: abgerundet (`--r-md`), Vorschau max. 200 px hoch, Großansicht auf dunklem Grund.
- App-Icon (`img/icon.png`) bleibt vorerst unverändert.
