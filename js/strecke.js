// ═══════════════════════════════════════════════════════════════
//  STRECKE – Liste der Abschüsse der gewählten Saison mit Filtern
//  Einträge einer Treibjagd werden zu einer Karte zusammengefasst.
// ═══════════════════════════════════════════════════════════════
import { zustand } from './daten.js';
import { eintraegeDerSaison } from './saison.js';
import { $, esc, datumDE, eindeutig, optionenHTML, fotoAnzeigen } from './oberflaeche.js';
import { bearbeitenOeffnen } from './formular.js';

const FILTER = [
  { id: 'filter-wild', feld: 'wildart', alle: 'Alle Wildarten' },
  { id: 'filter-revier', feld: 'revier', alle: 'Alle Reviere' },
  { id: 'filter-erleger', feld: 'erleger', alle: 'Alle Erleger' },
  { id: 'filter-jagdart', feld: 'jagdart', alle: 'Alle Jagdarten' },
];

export const anzahl = e => Number(e.anzahl) || 1;

export function streckeEinrichten() {
  FILTER.forEach(f => $(f.id).addEventListener('change', listeZeichnen));
  // Klicks auf Bearbeiten / Foto in der Liste
  $('liste-content').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-aktion]');
    if (!btn) return;
    const e = zustand.eintraege.find(x => x._docId === btn.dataset.id);
    if (!e) return;
    if (btn.dataset.aktion === 'bearbeiten') bearbeitenOeffnen(e._docId);
    if (btn.dataset.aktion === 'foto' && e.photo) fotoAnzeigen(e.photo);
  });
}

// Filter-Auswahl an die Saison anpassen (gewählte Werte bleiben, wenn möglich)
export function filterAktualisieren() {
  const eintraege = eintraegeDerSaison(zustand.saison);
  FILTER.forEach(f => {
    const sel = $(f.id), bisher = sel.value, werte = eindeutig(eintraege, f.feld);
    sel.innerHTML = optionenHTML(werte, f.alle);
    if (werte.includes(bisher)) sel.value = bisher;
    sel.hidden = werte.length === 0 && f.feld === 'jagdart';
  });
}

export function listeZeichnen() {
  let eintraege = eintraegeDerSaison(zustand.saison);
  FILTER.forEach(f => {
    const wert = $(f.id).value;
    if (wert) eintraege = eintraege.filter(e => e[f.feld] === wert);
  });

  const el = $('liste-content');
  if (!eintraege.length) {
    el.innerHTML = '<div class="empty">Keine Einträge für diese Auswahl.</div>';
    return;
  }

  // Treibjagden gruppieren, Reihenfolge der Liste (neueste zuerst) beibehalten
  const html = [], gesehen = new Set();
  eintraege.forEach(e => {
    if (!e.treibjagdId) return html.push(eintragHTML(e));
    if (gesehen.has(e.treibjagdId)) return;
    gesehen.add(e.treibjagdId);
    html.push(treibjagdHTML(eintraege.filter(x => x.treibjagdId === e.treibjagdId)));
  });
  el.innerHTML = html.join('');
}

const bearbeitenBtn = e =>
  `<button type="button" class="icon-btn" data-aktion="bearbeiten" data-id="${esc(e._docId)}" title="Bearbeiten">✏️</button>`;
const fotoLink = (e, text = '📷 Foto ansehen') =>
  e.photo ? `<div class="photo-link" data-aktion="foto" data-id="${esc(e._docId)}">${text}</div>` : '';

function pillsHTML(e) {
  return [
    e.jagdart && !e.treibjagdId && `<span class="pill blue">${esc(e.jagdart)}</span>`,
    e.geschlecht && `<span class="pill">${esc(e.geschlecht)}</span>`,
    e.ak !== '' && e.ak != null && `<span class="pill">AK ${esc(e.ak)}</span>`,
    e.gewicht && `<span class="pill green">${parseFloat(e.gewicht).toFixed(1)} kg</span>`,
    e.marke && `<span class="pill">Nr. ${esc(e.marke)}</span>`,
  ].filter(Boolean).join('');
}

function eintragHTML(e) {
  const n = anzahl(e);
  return `
    <div class="list-item">
      <div class="list-top">
        <span class="list-wildart">${n > 1 ? n + '× ' : ''}${esc(e.wildart || '–')}</span>
        <div class="list-right">
          <span class="list-date">${datumDE(e.datum)}</span>
          ${bearbeitenBtn(e)}
        </div>
      </div>
      <div class="list-meta">${pillsHTML(e)}</div>
      ${e.revier ? `<div class="list-revier">📍 ${esc(e.revier)}</div>` : ''}
      ${e.erleger ? `<div class="list-erleger">👤 ${esc(e.erleger)}</div>` : ''}
      ${e.anmerkung ? `<div class="list-anm">${esc(e.anmerkung)}</div>` : ''}
      ${fotoLink(e)}
    </div>`;
}

function treibjagdHTML(teile) {
  const k = teile[0];
  const summe = teile.reduce((s, e) => s + anzahl(e), 0);
  const anm = teile.find(e => e.anmerkung);
  const foto = teile.find(e => e.photo);
  const zeilen = teile.map(e => `
      <div class="tj-liste-zeile">
        <span><b>${anzahl(e)}×</b> ${esc(e.wildart)}${e.geschlecht ? ` <span class="pill">${esc(e.geschlecht)}</span>` : ''}${e.ak ? ` <span class="pill">AK ${esc(e.ak)}</span>` : ''}${e.marke ? ` <span class="pill">Nr. ${esc(e.marke)}</span>` : ''}
          ${e.erleger ? `<span class="tj-erleger">👤 ${esc(e.erleger)}</span>` : ''}</span>
        ${bearbeitenBtn(e)}
      </div>`).join('');
  return `
    <div class="list-item treibjagd-karte">
      <div class="list-top">
        <span class="list-wildart">🎯 Treibjagd · ${summe} Stück</span>
        <span class="list-date">${datumDE(k.datum)}</span>
      </div>
      ${k.revier ? `<div class="list-revier">📍 ${esc(k.revier)}</div>` : ''}
      <div class="tj-liste">${zeilen}</div>
      ${anm ? `<div class="list-anm">${esc(anm.anmerkung)}</div>` : ''}
      ${foto ? fotoLink(foto, '📷 Streckenfoto ansehen') : ''}
    </div>`;
}
