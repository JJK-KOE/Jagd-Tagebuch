// ═══════════════════════════════════════════════════════════════
//  STATISTIK – Gesamtstrecke, Wildart × Revier, Jagdart und pro Erleger
//  Gezählt wird in Stück (Treibjagd-Sammelposten zählen mit ihrer Stückzahl).
// ═══════════════════════════════════════════════════════════════
import { zustand } from './daten.js';
import { eintraegeDerSaison } from './saison.js';
import { anzahl, wildgruppe } from './strecke.js';
import { $, esc, eindeutig, heute } from './oberflaeche.js';

const summe = liste => liste.reduce((s, e) => s + anzahl(e), 0);

// Stück je Wert eines Feldes → [[wert, stück], …] absteigend
function zaehle(liste, feld) {
  const z = {};
  liste.forEach(e => { if (e[feld]) z[e[feld]] = (z[e[feld]] || 0) + anzahl(e); });
  return Object.entries(z).sort((a, b) => b[1] - a[1]);
}

// Balkendiagramm aus [[bezeichnung, anzahl], …]; max = größter Wert des ganzen Abschnitts,
// damit Balken vergleichbar sind (eine 1 ist nicht automatisch ein voller Balken)
function balken(paare, max = Math.max(...paare.map(p => p[1]), 1)) {
  return paare.map(([name, n]) => `
    <div class="bar-row">
      <div class="bar-lbl">${esc(name)}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.round(n / max * 100))}%"></div></div>
      <div class="bar-n">${n}</div>
    </div>`).join('');
}

const block = (titel, n, inhalt, gruppe = '') => `
  <div class="sub-section${gruppe ? ' wg-' + gruppe : ''}">
    <div class="sub-title"><span>${titel}</span><span class="sub-count">${n}</span></div>
    ${inhalt}
  </div>`;

const kachel = (label, wert, extra = '') => `
  <div class="stat-card${extra}">
    <div class="stat-value">${wert}</div>
    <div class="stat-label">${label}</div>
  </div>`;

export function statistikZeichnen() {
  const eintraege = eintraegeDerSaison(zustand.saison);
  const el = $('stats-content');
  if (!eintraege.length) {
    el.innerHTML = '<div class="empty">Für diese Saison ist noch nichts eingetragen.</div>';
    return;
  }

  const wildarten = zaehle(eintraege, 'wildart');
  const reviermax = Math.max(1, ...wildarten.flatMap(([w]) =>
    zaehle(eintraege.filter(e => e.wildart === w), 'revier').map(p => p[1])));
  const proWildart = wildarten.map(([w, n]) =>
    block(esc(w), n, balken(zaehle(eintraege.filter(e => e.wildart === w), 'revier'), reviermax), wildgruppe(w))).join('');

  const erleger = eindeutig(eintraege, 'erleger');
  const erlegermax = Math.max(1, ...erleger.flatMap(name =>
    zaehle(eintraege.filter(e => e.erleger === name), 'wildart').map(p => p[1])));
  const proErleger = erleger.map(name => {
    const teil = eintraege.filter(e => e.erleger === name);
    return { name, n: summe(teil), html: balken(zaehle(teil, 'wildart'), erlegermax) };
  }).sort((a, b) => b.n - a.n).map(x => block(esc(x.name), x.n, x.html)).join('');

  const jagdarten = zaehle(eintraege, 'jagdart');
  const treibjagden = new Set(eintraege.map(e => e.treibjagdId).filter(Boolean)).size;
  const nachGruppe = g => summe(eintraege.filter(e => wildgruppe(e.wildart) === g));
  const grenze = new Date(); grenze.setDate(grenze.getDate() - 30);
  const letzte30 = summe(eintraege.filter(e => e.datum && e.datum >= grenze.toISOString().split('T')[0] && e.datum <= heute()));

  const kacheln = [
    kachel(`Gesamtstrecke ${esc(zustand.saison)}`, summe(eintraege), ' stat-card-haupt'),
    kachel('Schalenwild', nachGruppe('schalen')),
    kachel('Raubwild', nachGruppe('raub')),
    nachGruppe('nieder') ? kachel('Niederwild', nachGruppe('nieder')) : '',
    kachel('Letzte 30 Tage', letzte30),
    treibjagden ? kachel('Treibjagden', treibjagden) : '',
  ].filter(Boolean);

  el.innerHTML = `
    <div class="stats-grid${kacheln.length % 2 === 0 ? ' ungerade' : ''}">${kacheln.join('')}</div>
    <section class="chart-section">
      <h2 class="chart-title">Nach Wildart und Revier</h2>
      ${proWildart}
    </section>
    ${jagdarten.length ? `<section class="chart-section">
      <h2 class="chart-title">Nach Jagdart</h2>
      ${balken(jagdarten)}
    </section>` : ''}
    <section class="chart-section">
      <h2 class="chart-title">Nach Erleger</h2>
      ${proErleger || '<div class="empty klein">Keine Einzelerleger erfasst.</div>'}
    </section>`;
}
