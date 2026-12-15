// ═══════════════════════════════════════════════════════════════
//  ZENTRALE EINSTELLUNGEN
//  Wildarten und Reviertypen werden hier gepflegt.
//  Projekte legt ein Admin in der App an (Tab „Admin“); die beiden
//  ältesten Projekte stehen zusätzlich hier als feste Grundlage.
// ═══════════════════════════════════════════════════════════════

// Verbindung zum Firebase-Projekt "jagd-tagebuch".
// Diese Werte sind öffentlich (stehen in jeder Firebase-Web-App) –
// geschützt wird über Login + Firestore-Regeln (firebase/firestore.rules).
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDjpox0VLVHz0ztv7IsCuCxp9fgqXTQQTo',
  authDomain: 'jagd-tagebuch.firebaseapp.com',
  projectId: 'jagd-tagebuch',
  storageBucket: 'jagd-tagebuch.firebasestorage.app',
  messagingSenderId: '797083613111',
  appId: '1:797083613111:web:f607fd434fe0f946a91a32',
};

// Feste Projekte (bestehen seit v1). Werte können im Admin-Tab überschrieben
// werden (Name, Reviere …) – die Sammlungsnamen (prefix) bleiben immer gleich.
//  - Kavelstorf nutzt die alten Sammlungen "entries"/"seasons" ohne Vorsatz
//    → NICHT ändern, sonst findet das Streckenlisten-Import-Skript nichts mehr.
//  - Neue Projekte (aus dem Admin-Tab) bekommen automatisch "<kennung>_".
export const FESTE_PROJEKTE = {
  kavelstorf: {
    name: 'Kavelstorf',
    titel: 'Strecke Kavelstorf',
    typ: 'hochwild',
    prefix: '',
    reviere: ['GJB Kavelstorf III', 'Jahning'],
  },
  gnoien: {
    name: 'Gnoien',
    titel: 'Strecke Gnoien',
    typ: 'hochwild',
    prefix: 'gnoien_',
    reviere: ['Gnoien'],
  },
};

// Schalenwild. Im HOCHWILDrevier gilt dafür Wildmarkenpflicht (Wildmarke,
// Geschlecht, Gewicht, Altersklasse Pflicht). Im Niederwildrevier gibt es keine
// Wildmarken; dort ist bei Schalenwild nur die Altersklasse (optional) zusätzlich.
export const MARKENPFLICHT = ['Rotwild', 'Damwild', 'Schwarzwild', 'Rehwild'];
export const braucheMarke = wildart => MARKENPFLICHT.includes(wildart);

// Reviertypen und ihre Erfassungsarten.
//  modi: Auswahl, die vor jeder Eintragung erscheint
//  gruppen: Wildarten je Gruppe (Reihenfolge = Reihenfolge in der Auswahl)
export const REVIERTYPEN = {
  hochwild: {
    name: 'Hochwildrevier',
    modi: {
      mitMarke: { name: 'Mit Wildmarke', gruppen: { Schalenwild: ['Rotwild', 'Damwild', 'Schwarzwild', 'Rehwild'] } },
      ohneMarke: { name: 'Ohne Wildmarke', gruppen: { Raubwild: ['Fuchs', 'Waschbär', 'Marderhund', 'Dachs'] } },
    },
  },
  niederwild: {
    name: 'Niederwildrevier',
    modi: {
      // arten: zweite Auswahl; der gewählte Wert wird als „jagdart“ gespeichert.
      // Ältere Einträge mit „Ansitz“ / „Treibjagd“ passen weiterhin dazu.
      einzeljagd: { name: 'Einzeljagd', arten: ['Ansitz', 'Baujagd', 'Fallwild'] },
      gesellschaftsjagd: { name: 'Gesellschaftsjagd', arten: ['Treibjagd', 'Krähentag', 'Taubentag', 'Raubwildtag'], sammel: true },
    },
    gruppen: {
      'Schalenwild': ['Rehwild', 'Schwarzwild', 'Damwild'],
      'Haarwild': ['Feldhase', 'Kaninchen'],
      'Federwild': ['Fasan', 'Taube', 'Krähe', 'Stockente', 'Graugans'],
      'Raubwild': ['Fuchs', 'Waschbär', 'Marderhund', 'Dachs', 'Marder', 'Iltis', 'Mink'],
      'Sonstiges': ['Nutria'],
    },
  },
};

// Wildarten-Gruppen für einen Reviertyp und Modus (Modus optional)
export function wildartGruppen(typ, modus) {
  const t = REVIERTYPEN[typ] || REVIERTYPEN.hochwild;
  if (modus && t.modi[modus] && t.modi[modus].gruppen) return t.modi[modus].gruppen;
  if (t.gruppen) return t.gruppen;
  // alle Modi zusammen (z. B. fürs Bearbeiten)
  const alle = {};
  Object.values(t.modi).forEach(m => Object.entries(m.gruppen || {}).forEach(([g, arten]) => {
    alle[g] = [...(alle[g] || []), ...arten];
  }));
  return alle;
}
export const wildartenListe = (typ, modus) => Object.values(wildartGruppen(typ, modus)).flat();

// Bei diesen Jagdarten heißt das Feld „Erleger“ stattdessen „Finder“
export const FINDER_JAGDARTEN = ['Fallwild'];
export const personBezeichnung = jagdart => FINDER_JAGDARTEN.includes(jagdart) ? 'Finder' : 'Erleger';

// Auswahlwerte
export const GESCHLECHTER = ['Männlich', 'Weiblich'];
export const ALTERSKLASSEN = ['0', '1', '2', '3', '4'];

// Jagdjahr beginnt am 1. April
export const SAISON_STARTMONAT = 4;
