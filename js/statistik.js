// ═══════════════════════════════════════════════════════════════
//  STATISTIK – Gesamtstrecke, Wildart × Revier, Jagdart und pro Erleger
//  Gezählt wird in Stück (Treibjagd-Sammelposten zählen mit ihrer Stückzahl).
// ═══════════════════════════════════════════════════════════════
import { zustand } from './daten.js';
import { eintraegeDerSaison } from './saison.js';
import { anzahl } from './strecke.js';
import { $, esc, eindeutig } from './oberflaeche.js';

const summe = liste => liste.reduce((s, e) => s + anzahl(e), 0);

// Stück je Wert eines Feldes → [[wert, stück], …] absteigend
function zaehle(liste, feld) {
  const z = {};
  liste.forEach(e => { if (e[feld]) z[e[feld]] = (z[e[feld]] || 0) + anzahl(e); });
  return Object.entries(z).sort((a, b) => b[1] - a[1]);
}

// Balkendiagramm aus [[bezeichnung, anzahl], …]
function balken(paare) {
  const max = Math.max(...paare.map(p => p[1]), 1);
  return paare.map(([name, n]) => `
    <div class="bar-row">
      <div class="bar-lbl">${esc(name)}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round(n / max * 100)}%"></div></div>
      <div class="bar-n">${n}</div>
    </div>`).join('');
}

const block = (titel, n, inhalt) => `
  <div class="sub-section">
    <div class="sub-title">${titel} <span class="sub-count">— ${n} gesamt</span></div>
    ${inhalt}
  </div>`;

export function statistikZeichnen() {
  const eintraege = eintraegeDerSaison(zustand.saison);
  const el = $('stats-content');
  if (!eintraege.length) {
    el.innerHTML = '<div class="empty">Keine Daten für diese Saison.</div>';
    return;
  }

  const proWildart = zaehle(eintraege, 'wildart').map(([w, n]) =>
    block(esc(w), n, balken(zaehle(eintraege.filter(e => e.wildart === w), 'revier')))).join('');

  const proErleger = eindeutig(eintraege, 'erleger').map(name => {
    const teil = eintraege.filter(e => e.erleger === name);
    return block('👤 ' + esc(name), summe(teil), balken(zaehle(teil, 'wildart')));
  }).join('');

  const jagdarten = zaehle(eintraege, 'jagdart');
  const treibjagden = new Set(eintraege.map(e => e.treibjagdId).filter(Boolean)).size;

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card${treibjagden ? '' : ' stat-card-breit'}">
        <div class="stat-label">Gesamtstrecke Saison ${esc(zustand.saison)}</div>
        <div class="stat-value">${summe(eintraege)}</div>
      </div>
      ${treibjagden ? `<div class="stat-card">
        <div class="stat-label">Treibjagden</div>
        <div class="stat-value">${treibjagden}</div>
      </div>` : ''}
    </div>
    <div class="chart-section">
      <div class="chart-title">Strecke nach Wildart & Revier</div>
      ${proWildart}
    </div>
    ${jagdarten.length ? `<div class="chart-section">
      <div class="chart-title">Strecke nach Jagdart</div>
      ${balken(jagdarten)}
    </div>` : ''}
    <div class="chart-section">
      <div class="chart-title">Statistik pro Erleger</div>
      ${proErleger || '<div class="empty klein">Keine Einzelerleger erfasst.</div>'}
    </div>`;
}
