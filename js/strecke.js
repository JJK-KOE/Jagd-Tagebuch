// ═══════════════════════════════════════════════════════════════
//  STRECKE – Liste der Abschüsse der gewählten Saison mit Filtern
//  Einträge einer Gesellschaftsjagd werden zu einer Karte zusammengefasst.
// ═══════════════════════════════════════════════════════════════
import { zustand } from './daten.js';
import { eintraegeDerSaison } from './saison.js';
import { $, esc, datumDE, eindeutig, optionenHTML, fotoAnzeigen, icon } from './oberflaeche.js';
import { braucheMarke, REVIERTYPEN, personBezeichnung } from './config.js';
import { bearbeitenOeffnen } from './formular.js';

const FILTER = [
  { id: 'filter-wild', feld: 'wildart', alle: 'Alle Wildarten' },
  { id: 'filter-revier', feld: 'revier', alle: 'Alle Reviere' },
  { id: 'filter-erleger', feld: 'erleger', alle: 'Alle Erleger' },
  { id: 'filter-jagdart', feld: 'jagdart', alle: 'Alle Jagdarten' },
];

export const anzahl = e => Number(e.anzahl) || 1;

// Wildgruppe für Farbmarkierung und Statistik: schalen / raub / nieder (siehe DESIGN.md)
const RAUBWILD = new Set([
  ...REVIERTYPEN.hochwild.modi.ohneMarke.gruppen.Raubwild,
  ...REVIERTYPEN.niederwild.gruppen.Raubwild,
]);
export const wildgruppe = art => braucheMarke(art) ? 'schalen' : RAUBWILD.has(art) ? 'raub' : 'nieder';
export const GRUPPENNAMEN = { schalen: 'Schalenwild', raub: 'Raubwild', nieder: 'Niederwild' };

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
  `<button type="button" class="icon-btn" data-aktion="bearbeiten" data-id="${esc(e._docId)}" title="Bearbeiten" aria-label="Eintrag bearbeiten">${icon('stift')}</button>`;
const fotoLink = (e, text = 'Foto ansehen') =>
  e.photo ? `<button type="button" class="photo-link" data-aktion="foto" data-id="${esc(e._docId)}">${icon('bild')}${text}</button>` : '';

function pillsHTML(e) {
  return [
    e.jagdart && !e.treibjagdId && `<span class="pill gruen">${esc(e.jagdart)}</span>`,
    e.geschlecht && `<span class="pill">${esc(e.geschlecht)}</span>`,
    e.ak !== '' && e.ak != null && `<span class="pill">AK ${esc(e.ak)}</span>`,
    e.gewicht && `<span class="pill">${parseFloat(e.gewicht).toFixed(1).replace('.', ',')} kg</span>`,
    e.marke && `<span class="pill nummer">Nr. ${esc(e.marke)}</span>`,
  ].filter(Boolean).join('');
}

// Revier · Erleger in einer Zeile mit Symbolen
const ortZeile = e => (e.revier || e.erleger) ? `
      <div class="list-zeile">
        ${e.revier ? `<span>${icon('ort')}${esc(e.revier)}</span>` : ''}
        ${e.erleger ? `<span title="${personBezeichnung(e.jagdart)}">${icon('person')}${personBezeichnung(e.jagdart) === 'Finder' ? 'Finder: ' : ''}${esc(e.erleger)}</span>` : ''}
      </div>` : '';

function eintragHTML(e) {
  const n = anzahl(e);
  const pills = pillsHTML(e);
  return `
    <article class="list-item wg-${wildgruppe(e.wildart)}">
      <div class="list-top">
        <h3 class="list-wildart">${n > 1 ? n + '× ' : ''}${esc(e.wildart || '–')}</h3>
        <span class="list-date">${datumDE(e.datum)}</span>
        ${bearbeitenBtn(e)}
      </div>
      ${ortZeile(e)}
      ${pills ? `<div class="list-meta">${pills}</div>` : ''}
      ${e.anmerkung ? `<p class="list-anm">${esc(e.anmerkung)}</p>` : ''}
      ${fotoLink(e)}
    </article>`;
}

function treibjagdHTML(teile) {
  const k = teile[0];
  const summe = teile.reduce((s, e) => s + anzahl(e), 0);
  const anm = teile.find(e => e.anmerkung);
  const foto = teile.find(e => e.photo);
  const zeilen = teile.map(e => `
      <div class="tj-liste-zeile">
        <div class="tj-liste-text">
          <span class="tj-liste-art"><b>${anzahl(e)}×</b> ${esc(e.wildart)}</span>
          ${e.geschlecht ? `<span class="pill">${esc(e.geschlecht)}</span>` : ''}${e.ak ? `<span class="pill">AK ${esc(e.ak)}</span>` : ''}${e.marke ? `<span class="pill nummer">Nr. ${esc(e.marke)}</span>` : ''}
          ${e.erleger ? `<span class="tj-erleger">${icon('person')}${esc(e.erleger)}</span>` : ''}
        </div>
        ${bearbeitenBtn(e)}
      </div>`).join('');
  return `
    <article class="list-item treibjagd-karte">
      <div class="list-top">
        <h3 class="list-wildart">${esc(k.jagdart || 'Gesellschaftsjagd')}</h3>
        <span class="list-date">${datumDE(k.datum)}</span>
      </div>
      <div class="list-zeile">
        <span class="badge-akzent">${icon('treibjagd')}${summe} Stück</span>
        ${k.revier ? `<span>${icon('ort')}${esc(k.revier)}</span>` : ''}
      </div>
      <div class="tj-liste">${zeilen}</div>
      ${anm ? `<p class="list-anm">${esc(anm.anmerkung)}</p>` : ''}
      ${foto ? fotoLink(foto, 'Streckenfoto ansehen') : ''}
    </article>`;
}
