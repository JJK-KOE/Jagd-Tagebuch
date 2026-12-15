// ═══════════════════════════════════════════════════════════════
//  DATEN – Verbindung zu Firebase und gemeinsamer App-Zustand
//  Alle Lese- und Schreibzugriffe auf die Datenbank laufen über diese Datei.
// ═══════════════════════════════════════════════════════════════
import { FIREBASE_CONFIG, FESTE_PROJEKTE } from './config.js';

firebase.initializeApp(FIREBASE_CONFIG);
export const db = firebase.firestore();
export const auth = firebase.auth();

// Offline-Speicher: App funktioniert auch ohne Netz und synchronisiert später
db.enablePersistence({ synchronizeTabs: true }).catch(() => {});

// Gemeinsamer Zustand, den alle Bereiche der App lesen
export const zustand = {
  email: '',
  istAdmin: false,
  projekte: {},      // freigegebene Projekte { kennung: {name, titel, typ, prefix, reviere} }
  projekt: null,     // aktueller Projekt-Schlüssel, z. B. "kavelstorf"
  eintraege: [],     // alle Abschüsse des Projekts (inkl. _docId)
  saisonsDb: [],     // manuell angelegte Saisons
  saison: '',        // gewählte Saison, z. B. "2026/2027"
};

export const aktuellesProjekt = () => zustand.projekte[zustand.projekt];

// Sammlungsname je Projekt, z. B. "entries" oder "gnoien_entries"
const sammlung = name => db.collection(aktuellesProjekt().prefix + name);

// Projekt-Einstellungen: feste Grundlage (config.js) + Werte aus Firestore
export function projektZusammenfuehren(kennung, dbDaten) {
  const fest = FESTE_PROJEKTE[kennung];
  if (!fest && !dbDaten) return null;
  const p = { typ: 'hochwild', reviere: [], ...(fest || {}), ...(dbDaten || {}) };
  p.prefix = fest ? fest.prefix : kennung + '_';   // Sammlungsnamen nie überschreibbar
  p.name = p.name || kennung;
  p.titel = p.titel || 'Strecke ' + p.name;
  p.kennung = kennung;
  return p;
}

let abmelder = [];

// Live-Verbindung zu den Daten des aktuellen Projekts starten.
// onAenderung wird bei jeder Änderung aufgerufen (auch von anderen Geräten).
export function datenAbonnieren(onAenderung, onFehler) {
  datenAbbestellen();
  abmelder.push(sammlung('entries').orderBy('id', 'desc').onSnapshot(snap => {
    zustand.eintraege = snap.docs.map(d => ({ ...d.data(), _docId: d.id }));
    onAenderung('eintraege');
  }, onFehler));
  abmelder.push(sammlung('seasons').orderBy('label', 'desc').onSnapshot(snap => {
    zustand.saisonsDb = snap.docs.map(d => d.data().label);
    onAenderung('saisons');
  }, () => {}));
}

export function datenAbbestellen() {
  abmelder.forEach(fn => fn());
  abmelder = [];
}

// Nutzerprofil laden: freigegebene Projekte (mit Einstellungen) und Rolle
export async function ladeProfil(email) {
  const profil = { projekte: {}, istAdmin: false };
  try {
    const doc = await db.collection('users').doc((email || '').toLowerCase()).get();
    if (!doc.exists) return profil;
    const daten = doc.data();
    profil.istAdmin = daten.rolle === 'admin';
    const kennungen = Array.isArray(daten.projekte) ? daten.projekte : [];
    for (const k of kennungen) {
      let dbDaten = null;
      try {
        const pd = await db.collection('projekte').doc(k).get();
        if (pd.exists) dbDaten = pd.data();
      } catch (e) { /* noch keine Regeln für "projekte" → feste Werte nutzen */ }
      const p = projektZusammenfuehren(k, dbDaten);
      if (p) profil.projekte[k] = p;
    }
  } catch (e) {
    console.error(e);
  }
  return profil;
}

// ── Einträge ────────────────────────────────────────────────────
export const eintragAnlegen = eintrag => sammlung('entries').add(eintrag);
export const eintragAendern = (docId, felder) => sammlung('entries').doc(docId).update(felder);
export const eintragLoeschen = docId => sammlung('entries').doc(docId).delete();
export const saisonAnlegen = label => sammlung('seasons').add({ label });

// Mehrere Einträge auf einmal (Treibjagd) – alles oder nichts
export async function eintraegeAnlegen(liste) {
  const batch = db.batch();
  liste.forEach(e => batch.set(sammlung('entries').doc(), e));
  await batch.commit();
}

// ── Admin ───────────────────────────────────────────────────────
export async function alleProjekteLaden() {
  const snap = await db.collection('projekte').get();
  const dbDaten = {};
  snap.docs.forEach(d => (dbDaten[d.id] = d.data()));
  const kennungen = [...new Set([...Object.keys(FESTE_PROJEKTE), ...Object.keys(dbDaten)])];
  return kennungen.map(k => projektZusammenfuehren(k, dbDaten[k])).filter(Boolean);
}

export const projektSpeichern = (kennung, daten) =>
  db.collection('projekte').doc(kennung).set(daten, { merge: true });

export async function alleNutzerLaden() {
  const snap = await db.collection('users').get();
  return snap.docs.map(d => ({ email: d.id, ...d.data() })).sort((a, b) => a.email.localeCompare(b.email));
}

export const freigabenSpeichern = (email, projekte) =>
  db.collection('users').doc(email.toLowerCase()).set({ projekte }, { merge: true });
