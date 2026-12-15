// ═══════════════════════════════════════════════════════════════
//  ADMIN – Projekte anlegen/bearbeiten und Personen freischalten
//  Nur sichtbar für Nutzer mit users/{email}.rolle == "admin"
//  (Rolle wird ausschließlich in der Firebase-Konsole vergeben).
// ═══════════════════════════════════════════════════════════════
import { REVIERTYPEN, FESTE_PROJEKTE } from './config.js';
import {
  zustand, alleProjekteLaden, projektSpeichern, alleNutzerLaden, freigabenSpeichern,
} from './daten.js';
import { $, esc, icon } from './oberflaeche.js';

let projekte = [];        // alle Projekte (fest + Firestore)
let nutzer = [];          // alle Freischaltungen
let bearbeiteKennung = null;
let onGeaendert = () => {};

const RESERVIERT = ['users', 'projekte', 'entries', 'seasons'];
const kennungAus = name => name.toLowerCase()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]/g, '').replace(/^[0-9]+/, '').slice(0, 20);

export function adminEinrichten(geaendert) {
  onGeaendert = geaendert;
  $('pj-typ').innerHTML = Object.entries(REVIERTYPEN)
    .map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join('');

  $('btn-projekt-neu').addEventListener('click', () => projektOeffnen(null));
  $('btn-projekt-schliessen').addEventListener('click', () => schliessen('projekt-modal'));
  $('btn-projekt-speichern').addEventListener('click', projektSpeichernKlick);
  $('pj-name').addEventListener('input', () => {
    if (!bearbeiteKennung) $('pj-kennung').value = kennungAus($('pj-name').value);
    sammlungAnzeigen();
  });
  $('pj-kennung').addEventListener('input', ev => {
    ev.target.value = ev.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    sammlungAnzeigen();
  });
  $('admin-projekte').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-projekt]');
    if (btn) projektOeffnen(btn.dataset.projekt);
  });

  $('btn-nutzer-neu').addEventListener('click', () => nutzerOeffnen(null));
  $('btn-nutzer-schliessen').addEventListener('click', () => schliessen('nutzer-modal'));
  $('btn-nutzer-speichern').addEventListener('click', nutzerSpeichernKlick);
  $('admin-nutzer').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-nutzer]');
    if (btn) nutzerOeffnen(btn.dataset.nutzer);
  });
  for (const id of ['projekt-modal', 'nutzer-modal']) {
    $(id).addEventListener('click', ev => { if (ev.target.id === id) schliessen(id); });
  }
}

const schliessen = id => ($(id).style.display = 'none');

export async function adminLaden() {
  if (!zustand.istAdmin) return;
  $('admin-projekte').innerHTML = $('admin-nutzer').innerHTML = '<div class="empty klein">Lädt …</div>';
  try {
    [projekte, nutzer] = await Promise.all([alleProjekteLaden(), alleNutzerLaden()]);
  } catch (e) {
    console.error(e);
    const text = e.code === 'permission-denied'
      ? 'Keine Berechtigung – sind die neuen Firestore-Regeln veröffentlicht?'
      : 'Fehler: ' + e.message;
    $('admin-projekte').innerHTML = `<div class="toast error sichtbar">${esc(text)}</div>`;
    $('admin-nutzer').innerHTML = '';
    return;
  }
  zeichnen();
}

function personen(kennung) {
  const n = nutzer.filter(x => (x.projekte || []).includes(kennung)).length;
  return n === 1 ? '1 Person' : n + ' Personen';
}

function zeichnen() {
  $('admin-projekte').innerHTML = projekte.map(p => `
    <div class="list-item">
      <div class="list-top">
        <span class="list-wildart">${esc(p.name)}</span>
        <button type="button" class="icon-btn" data-projekt="${esc(p.kennung)}" title="Bearbeiten" aria-label="${esc(p.name)} bearbeiten">${icon('stift')}</button>
      </div>
      <div class="list-meta">
        <span class="pill gruen">${esc(REVIERTYPEN[p.typ]?.name || p.typ)}</span>
        <span class="pill">${esc(p.kennung)}</span>
        <span class="pill">${personen(p.kennung)}</span>
      </div>
      <div class="list-zeile">${icon('ort')}${esc(p.reviere.join(', ') || '–')}</div>
    </div>`).join('');

  $('admin-nutzer').innerHTML = nutzer.map(n => `
    <div class="list-item">
      <div class="list-top">
        <span class="nutzer-mail">${esc(n.email)}</span>
        <button type="button" class="icon-btn" data-nutzer="${esc(n.email)}" title="Bearbeiten" aria-label="${esc(n.email)} bearbeiten">${icon('stift')}</button>
      </div>
      <div class="list-meta">
        ${n.rolle === 'admin' ? '<span class="pill gruen">Admin</span>' : ''}
        ${(n.projekte || []).map(k => `<span class="pill">${esc(projekte.find(p => p.kennung === k)?.name || k)}</span>`).join('')
          || '<span class="pill">kein Projekt</span>'}
      </div>
    </div>`).join('') || '<div class="empty klein">Noch keine Freischaltungen.</div>';
}

// ── Projekte ────────────────────────────────────────────────────
function sammlungAnzeigen() {
  const k = $('pj-kennung').value;
  const prefix = FESTE_PROJEKTE[k] ? FESTE_PROJEKTE[k].prefix : (k ? k + '_' : '…_');
  $('pj-sammlung').textContent = prefix + 'entries';
}

function projektOeffnen(kennung) {
  bearbeiteKennung = kennung;
  const p = projekte.find(x => x.kennung === kennung);
  $('projekt-modal-titel').textContent = p ? 'Projekt bearbeiten' : 'Neues Projekt';
  $('pj-name').value = p ? p.name : '';
  $('pj-kennung').value = p ? p.kennung : '';
  $('pj-kennung').disabled = !!p;
  $('pj-typ').value = p ? p.typ : 'niederwild';
  $('pj-reviere').value = p ? p.reviere.join('\n') : '';
  sammlungAnzeigen();
  $('projekt-modal').style.display = 'flex';
}

async function projektSpeichernKlick() {
  const name = $('pj-name').value.trim();
  const kennung = bearbeiteKennung || $('pj-kennung').value.trim();
  const typ = $('pj-typ').value;
  const reviere = [...new Set($('pj-reviere').value.split('\n').map(r => r.trim()).filter(Boolean))];

  if (!name) return alert('Bitte einen Namen eingeben.');
  if (!/^[a-z][a-z0-9]{1,19}$/.test(kennung)) return alert('Kennung: 2–20 Zeichen, nur Kleinbuchstaben und Ziffern, mit Buchstabe beginnen.');
  if (!bearbeiteKennung && (RESERVIERT.includes(kennung) || projekte.some(p => p.kennung === kennung))) {
    return alert(`Die Kennung „${kennung}“ ist schon vergeben.`);
  }
  if (!reviere.length) return alert('Bitte mindestens ein Revier eintragen.');
  const alt = projekte.find(p => p.kennung === kennung);
  if (alt && alt.typ !== typ &&
      !confirm('Reviertyp wirklich ändern? Bestehende Einträge bleiben erhalten, die Erfassung ändert sich für alle.')) return;

  const btn = $('btn-projekt-speichern');
  btn.disabled = true;
  try {
    await projektSpeichern(kennung, { name, titel: 'Strecke ' + name, typ, reviere });
    schliessen('projekt-modal');
    await adminLaden();
    onGeaendert();
  } catch (e) {
    alert('Fehler: ' + e.message);
  } finally {
    btn.disabled = false;
  }
}

// ── Freischaltungen ─────────────────────────────────────────────
function nutzerOeffnen(email) {
  const n = nutzer.find(x => x.email === email);
  $('nz-email').value = email || '';
  $('nz-email').disabled = !!n;
  const hat = n ? n.projekte || [] : [];
  $('nz-projekte').innerHTML = projekte.map(p => `
    <label class="check-zeile">
      <input type="checkbox" value="${esc(p.kennung)}" ${hat.includes(p.kennung) ? 'checked' : ''} />
      <span>${esc(p.name)} <small>(${esc(REVIERTYPEN[p.typ]?.name || p.typ)})</small></span>
    </label>`).join('');
  $('nutzer-modal').style.display = 'flex';
}

async function nutzerSpeichernKlick() {
  const email = $('nz-email').value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return alert('Bitte eine gültige E-Mail eingeben.');
  const auswahl = [...$('nz-projekte').querySelectorAll('input:checked')].map(c => c.value);
  // Projekte, die nicht (mehr) existieren, nicht stillschweigend löschen
  const bisher = nutzer.find(n => n.email === email)?.projekte || [];
  const unbekannt = bisher.filter(k => !projekte.some(p => p.kennung === k));
  if (email === zustand.email.toLowerCase() && !auswahl.length &&
      !confirm('Du entfernst dir selbst alle Projekte. Fortfahren?')) return;

  const btn = $('btn-nutzer-speichern');
  btn.disabled = true;
  try {
    await freigabenSpeichern(email, [...auswahl, ...unbekannt]);
    schliessen('nutzer-modal');
    await adminLaden();
    if (email === zustand.email.toLowerCase()) onGeaendert();
  } catch (e) {
    alert('Fehler: ' + e.message);
  } finally {
    btn.disabled = false;
  }
}
