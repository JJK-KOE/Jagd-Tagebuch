// ═══════════════════════════════════════════════════════════════
//  START – verbindet alle Teile der App
// ═══════════════════════════════════════════════════════════════
import { VERSION, IST_BETA } from './version.js';
import { zustand, auth, ladeProfil, datenAbonnieren, datenAbbestellen } from './daten.js';
import { anmeldungEinrichten } from './anmeldung.js';
import { saisonAuswahlAktualisieren, neueSaisonAnlegen } from './saison.js';
import { formularEinrichten, formularFuerProjekt } from './formular.js';
import { streckeEinrichten, filterAktualisieren, listeZeichnen } from './strecke.js';
import { statistikZeichnen } from './statistik.js';
import { exportEinrichten } from './export.js';
import { adminEinrichten, adminLaden } from './admin.js';
import {
  $, esc, setzeStatus, tabsEinrichten, tabWaehlen, neueEintraegePruefen, hinweisZuruecksetzen,
} from './oberflaeche.js';

// Version und Beta-Hinweis
$('app-version').textContent = 'Version ' + VERSION;
if (IST_BETA) {
  $('beta-banner').hidden = false;
  document.title = 'BETA · Jagd-Strecke';
}

// Alles neu zeichnen, was von den Daten abhängt
function allesZeichnen() {
  if (!zustand.projekt) return;
  saisonAuswahlAktualisieren();
  filterAktualisieren();
  listeZeichnen();
  statistikZeichnen();
}

function projektWechseln(projekt) {
  const p = zustand.projekte[projekt];
  if (!p) return;
  zustand.projekt = projekt;
  zustand.eintraege = [];
  zustand.saisonsDb = [];
  zustand.saison = '';
  try { localStorage.setItem('jagd_projekt', projekt); } catch (e) { /* egal */ }

  $('app-title').textContent = '🦌 ' + p.titel;
  document.title = (IST_BETA ? 'BETA · ' : '') + p.titel;
  $('projekt-select').value = projekt;
  formularFuerProjekt();
  hinweisZuruecksetzen();
  allesZeichnen();

  datenAbonnieren(art => {
    allesZeichnen();
    if (art === 'eintraege') {
      setzeStatus(true);
      neueEintraegePruefen(zustand.projekt, zustand.eintraege);
    }
  }, err => {
    console.error(err);
    setzeStatus(false);
  });
}

// Projektliste oben aufbauen und passendes Projekt öffnen
function projekteAnzeigen(bevorzugt) {
  const kennungen = Object.keys(zustand.projekte);
  $('projekt-select').innerHTML = kennungen
    .map(k => `<option value="${esc(k)}">${esc(zustand.projekte[k].name)}</option>`).join('');
  $('projekt-bar').hidden = kennungen.length < 2;
  // Ohne Projekt (nur Admin) gibt es nur den Admin-Tab
  document.querySelectorAll('.season-bar:not(#projekt-bar), .tab:not([data-tab="admin"])')
    .forEach(el => (el.hidden = !kennungen.length));
  if (!kennungen.length) {
    datenAbbestellen();
    zustand.projekt = null;
    tabWaehlen('admin');
    return;
  }
  let gemerkt = bevorzugt;
  if (!gemerkt) try { gemerkt = localStorage.getItem('jagd_projekt'); } catch (e) { /* egal */ }
  projektWechseln(kennungen.includes(gemerkt) ? gemerkt : kennungen[0]);
}

function profilUebernehmen(email, profil) {
  zustand.email = email;
  zustand.projekte = profil.projekte;
  zustand.istAdmin = profil.istAdmin;
  $('tab-btn-admin').hidden = !profil.istAdmin;
}

// Nach Änderungen im Admin-Tab (z. B. eigenes Projekt freigeschaltet)
async function profilNeuLaden() {
  const profil = await ladeProfil(zustand.email);
  const vorher = zustand.projekt;
  profilUebernehmen(zustand.email, profil);
  projekteAnzeigen(vorher);
}

// ── Einmalige Einrichtung ───────────────────────────────────────
formularEinrichten();
streckeEinrichten();
exportEinrichten();
adminEinrichten(profilNeuLaden);
tabsEinrichten(tab => {
  if (tab === 'liste') { filterAktualisieren(); listeZeichnen(); }
  if (tab === 'statistik') statistikZeichnen();
  if (tab === 'admin') adminLaden();
});
$('season-select').addEventListener('change', ev => {
  zustand.saison = ev.target.value;
  $('season-badge').textContent = zustand.saison;
  filterAktualisieren();
  listeZeichnen();
  statistikZeichnen();
});
$('btn-neue-saison').addEventListener('click', neueSaisonAnlegen);
$('projekt-select').addEventListener('change', ev => projektWechseln(ev.target.value));

anmeldungEinrichten({
  onAngemeldet(email, profil) {
    $('user-info').textContent = email;
    $('logout-btn').hidden = false;
    profilUebernehmen(email, profil);
    projekteAnzeigen();
  },
  onAbgemeldet() {
    datenAbbestellen();
    zustand.projekte = {};
    zustand.projekt = null;
    zustand.istAdmin = false;
    $('tab-btn-admin').hidden = true;
    $('user-info').textContent = '';
    $('logout-btn').hidden = true;
    $('projekt-bar').hidden = true;
    setzeStatus(false);
  },
});

// Für Fehlersuche in der Browser-Konsole
window.jagdApp = { zustand, auth, VERSION };
