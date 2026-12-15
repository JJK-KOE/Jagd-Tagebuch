// ═══════════════════════════════════════════════════════════════
//  FORMULAR – Eintrag erfassen, bearbeiten und löschen
//
//  Ablauf Erfassen:
//   1. Auswahl je Reviertyp: Hochwild → „Mit / Ohne Wildmarke“,
//      Niederwild → „Einzeljagd / Gesellschaftsjagd“, danach die Jagdart
//      (Ansitz, Baujagd, Fallwild bzw. Treibjagd, Krähentag, Taubentag, Raubwildtag)
//   2. Einzelerfassung (ein Stück) oder Sammelerfassung (Gesellschaftsjagd:
//      Stückzahl je Wildart; Schalenwild als Zeilen mit Geschlecht/AK/Anzahl).
//      Wildmarken nur im Hochwildrevier.
// ═══════════════════════════════════════════════════════════════
import {
  REVIERTYPEN, GESCHLECHTER, ALTERSKLASSEN,
  braucheMarke, wildartGruppen, wildartenListe, personBezeichnung,
} from './config.js';
import {
  zustand, aktuellesProjekt, eintragAnlegen, eintraegeAnlegen, eintragAendern, eintragLoeschen,
} from './daten.js';
import { $, esc, heute, eindeutig, optionenHTML, zeigeMeldung, icon } from './oberflaeche.js';

// Zusatz für freiwillige Felder: „optional“ klein und grau hinter dem Label
const OPT = ' <span class="opt">optional</span>';

const EINZEL_FELDER = ['wildart', 'marke', 'geschlecht', 'gewicht', 'ak', 'revier', 'erleger', 'datum', 'anmerkung'];
let modus = null;          // gewählte Erfassungsart, z. B. "mitMarke" oder "gesellschaftsjagd"
let jagdart = null;        // zweite Auswahl (nur Niederwild), z. B. "Ansitz" oder "Krähentag"
let fotoBase64 = null;     // Foto im Erfassen-Formular (verkleinert)
let bearbeiteDocId = null; // Eintrag, der gerade im Bearbeiten-Fenster offen ist
let zaehler = {};          // Treibjagd: { Feldhase: 12, … }

const typ = () => aktuellesProjekt()?.typ || 'hochwild';
const modusInfo = () => REVIERTYPEN[typ()].modi[modus];
// Wildmarken gibt es nur im Hochwildrevier (Schalenwild)
const markePflicht = art => typ() === 'hochwild' && braucheMarke(art);

// Auswahl mit Gruppen (<optgroup>) – bei nur einer Gruppe ohne Überschrift
function gruppenHTML(gruppen, leertext) {
  const eintraege = Object.entries(gruppen);
  const leer = leertext !== undefined ? `<option value="">${esc(leertext)}</option>` : '';
  if (eintraege.length === 1) return optionenHTML(eintraege[0][1], leertext);
  return leer + eintraege.map(([g, arten]) =>
    `<optgroup label="${esc(g)}">${arten.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}</optgroup>`).join('');
}

// Wildmarke: nur Ziffern, max. 7
const markeEingabe = ev => (ev.target.value = ev.target.value.replace(/\D/g, '').slice(0, 7));

// ── Einrichten (einmal beim Start) ──────────────────────────────
export function formularEinrichten() {
  for (const p of ['', 'edit-']) {
    $(p + 'geschlecht').innerHTML = optionenHTML(GESCHLECHTER, '–');
    $(p + 'ak').innerHTML = optionenHTML(ALTERSKLASSEN, '–');
    $(p + 'marke').addEventListener('input', ev => {
      markeEingabe(ev);
      if (!p) $('marke-hint').textContent = ev.target.value.length + ' / 7 Ziffern';
    });
    $(p + 'wildart').addEventListener('change', () => felderAnpassen(p));
  }
  $('datum').value = heute();

  $('modus-wahl').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-modus]');
    if (btn) modusSetzen(btn.dataset.modus);
  });
  $('art-wahl').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-art]');
    if (btn) jagdartSetzen(btn.dataset.art);
  });
  $('btn-speichern').addEventListener('click', speichern);
  $('photo-input').addEventListener('change', fotoGewaehlt);
  $('btn-foto-entfernen').addEventListener('click', fotoEntfernen);

  // Treibjagd
  $('tj-zaehler').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-art]');
    if (!btn) return;
    const art = btn.dataset.art;
    zaehler[art] = Math.max(0, (zaehler[art] || 0) + Number(btn.dataset.schritt));
    zaehlerZeichnen();
  });
  $('tj-zaehler').addEventListener('change', ev => {
    if (!ev.target.dataset.zahl) return;
    zaehler[ev.target.dataset.zahl] = Math.max(0, parseInt(ev.target.value, 10) || 0);
    zaehlerZeichnen();
  });

  $('btn-tj-schalen').addEventListener('click', schalenwildZeile);
  $('tj-schalen').addEventListener('click', ev => {
    if (ev.target.closest('[data-entfernen]')) { ev.target.closest('.tj-stueck').remove(); summeZeigen(); }
  });
  $('tj-schalen').addEventListener('input', summeZeigen);

  // Erleger-Vorschläge
  $('erleger').addEventListener('input', erlegerVorschlaege);
  $('erleger').addEventListener('focus', erlegerVorschlaege);
  $('erleger-suggestions').addEventListener('click', ev => {
    if (!ev.target.dataset.name) return;
    $('erleger').value = ev.target.dataset.name;
    $('erleger-suggestions').innerHTML = '';
  });

  // Bearbeiten-Fenster
  $('btn-aenderungen-speichern').addEventListener('click', aenderungenSpeichern);
  $('btn-loeschen').addEventListener('click', loeschen);
  $('btn-modal-schliessen').addEventListener('click', bearbeitenSchliessen);
  $('edit-modal').addEventListener('click', ev => { if (ev.target.id === 'edit-modal') bearbeitenSchliessen(); });
}

// Formular an das gewählte Projekt anpassen (Reviere, Reviertyp, Auswahl)
export function formularFuerProjekt() {
  const p = aktuellesProjekt();
  if (!p) return;
  $('revier').innerHTML = optionenHTML(p.reviere, 'Bitte wählen …');
  $('edit-revier').innerHTML = optionenHTML(p.reviere);
  if (p.reviere.length === 1) $('revier').value = p.reviere[0];

  const modi = REVIERTYPEN[p.typ].modi;
  $('modus-frage').textContent = p.typ === 'niederwild' ? 'Art der Jagd' : 'Stück mit oder ohne Wildmarke?';
  $('modus-wahl').innerHTML = Object.entries(modi)
    .map(([k, m]) => `<button type="button" class="seg-btn" data-modus="${k}">${esc(m.name)}</button>`).join('');
  modusSetzen(null);
}

function modusSetzen(neu) {
  const gewechselt = neu !== modus;
  modus = neu;
  document.querySelectorAll('#modus-wahl .seg-btn')
    .forEach(b => b.classList.toggle('active', b.dataset.modus === modus));

  // Zweite Auswahl (Jagdart), falls der Modus eine hat
  const arten = modus ? modusInfo().arten : null;
  $('grp-art').hidden = !arten;
  if (arten) {
    if (gewechselt || !arten.includes(jagdart)) jagdart = null;
    $('art-wahl').dataset.anzahl = arten.length;
    $('art-wahl').innerHTML = arten
      .map(a => `<button type="button" class="seg-btn${a === jagdart ? ' active' : ''}" data-art="${esc(a)}">${esc(a)}</button>`).join('');
  } else {
    jagdart = modus ? (modusInfo().jagdart || null) : null;
  }

  const bereit = !!modus && (!arten || !!jagdart);
  $('erfassen-form').hidden = !bereit;
  $('modus-hinweis').hidden = bereit;
  $('modus-hinweis').textContent = modus ? 'Bitte die Jagdart auswählen.' : 'Bitte oben auswählen, um einen Eintrag zu erfassen.';
  if (!bereit) return;

  const sammel = !!modusInfo().sammel;
  $('bereich-einzel').hidden = sammel;
  $('bereich-treib').hidden = !sammel;
  $('erfassen-form').classList.toggle('treibjagd', sammel);
  $('grp-erleger').hidden = sammel;
  $('foto-label').innerHTML = (sammel ? 'Streckenfoto' : 'Foto') + OPT;
  $('btn-speichern').textContent = sammel ? `${jagdart} speichern` : 'Eintrag speichern';
  $('erleger-label').textContent = `${personBezeichnung(jagdart)} (Vor- und Nachname)`;

  if (sammel) {
    zaehler = {};
    $('tj-schalen').innerHTML = '';
    zaehlerZeichnen();
  } else {
    const bisher = $('wildart').value;
    $('wildart').innerHTML = gruppenHTML(wildartGruppen(typ(), modus), 'Bitte wählen …');
    if (wildartenListe(typ(), modus).includes(bisher)) $('wildart').value = bisher;
    felderAnpassen('');
  }
}

function jagdartSetzen(art) {
  jagdart = art;
  document.querySelectorAll('#art-wahl .seg-btn')
    .forEach(b => b.classList.toggle('active', b.dataset.art === jagdart));
  modusSetzen(modus);
}

// Felder je Wildart ein-/ausblenden:
//  Wildmarke nur bei Schalenwild im Hochwildrevier (dann alles Pflicht),
//  Altersklasse bei Schalenwild (im Niederwildrevier optional)
function felderAnpassen(p) {
  const art = $(p + 'wildart').value;
  const marke = markePflicht(art);
  const schalenwild = braucheMarke(art);
  $(p + 'grp-marke').hidden = !marke;
  $(p + 'grp-ak').hidden = !schalenwild;
  if (!marke) $(p + 'marke').value = '';
  if (!schalenwild) $(p + 'ak').value = '';
  const opt = marke ? '' : OPT;
  $(p + 'lbl-geschlecht').innerHTML = 'Geschlecht' + opt;
  $(p + 'lbl-gewicht').innerHTML = 'Gewicht (kg)' + opt;
  $(p + 'lbl-ak').innerHTML = 'Altersklasse (AK)' + opt;
}

// ── Prüfung (gemeinsam für Erfassen, Treibjagd und Bearbeiten) ─────
// Gibt eine Fehlermeldung zurück oder null, wenn alles passt
function pruefe(d, eigeneDocId, { erlegerPflicht = true, treibjagd = false, person = 'Erleger' } = {}) {
  if (!d.wildart) return 'Bitte Wildart auswählen.';
  // Treibjagd: Schalenwild immer mit Geschlecht und Altersklasse
  if (treibjagd && braucheMarke(d.wildart)) {
    if (!d.geschlecht) return `${d.wildart}: Bitte Geschlecht auswählen.`;
    if (!d.ak) return `${d.wildart}: Bitte Altersklasse auswählen.`;
  }
  if (markePflicht(d.wildart)) {
    if (!d.marke) return `${d.wildart}: Bitte Wildmarkennummer eingeben.`;
    if (d.marke.length !== 7) return `${d.wildart}: Wildmarkennummer muss genau 7 Ziffern haben.`;
    if (!d.geschlecht) return `${d.wildart} ${d.marke}: Bitte Geschlecht auswählen.`;
    if (!d.gewicht) return `${d.wildart} ${d.marke}: Bitte Gewicht eingeben.`;
    if (!d.ak) return `${d.wildart} ${d.marke}: Bitte Altersklasse auswählen.`;
  }
  if (!d.revier) return 'Bitte Revier auswählen.';
  if (erlegerPflicht && !d.erleger) return `Bitte ${person} eingeben.`;
  if (!d.datum) return 'Bitte Datum eingeben.';
  if (d.anzahl !== undefined && !(d.anzahl >= 1)) return 'Stückzahl muss mindestens 1 sein.';
  if (d.marke && zustand.eintraege.some(e => e.marke === d.marke && e._docId !== eigeneDocId)) {
    return `Wildmarkennummer ${d.marke} ist bereits vorhanden!`;
  }
  return null;
}

// ── Erfassen ────────────────────────────────────────────────────
async function speichern() {
  if (!modus || (modusInfo().arten && !jagdart)) return zeigeMeldung('error', 'Bitte zuerst die Art der Erfassung wählen.');
  const sammel = !!modusInfo().sammel;
  let neu;
  try {
    neu = sammel ? treibjagdLesen() : [einzelLesen()];
  } catch (fehler) {
    return zeigeMeldung('error', fehler.message);
  }

  const btn = $('btn-speichern');
  btn.disabled = true;
  try {
    if (neu.length === 1) await eintragAnlegen(neu[0]);
    else await eintraegeAnlegen(neu);
    const n = neu.reduce((s, e) => s + e.anzahl, 0);
    formularLeeren();
    zeigeMeldung('success', sammel ? `${jagdart} gespeichert (${n} Stück)` : 'Eintrag gespeichert');
  } catch (e) {
    console.error(e);
    zeigeMeldung('error', 'Fehler: ' + e.message);
  } finally {
    btn.disabled = false;
  }
}

function einzelLesen() {
  const d = {};
  EINZEL_FELDER.forEach(f => (d[f] = ($(f).value || '').trim()));
  const fehler = pruefe(d, null, { person: personBezeichnung(jagdart) });
  if (fehler) throw new Error(fehler);
  return { id: Date.now(), ...d, anzahl: 1, ...(jagdart ? { jagdart } : {}), photo: fotoBase64 || null };
}

function treibjagdLesen() {
  const kopf = {
    revier: $('revier').value.trim(),
    datum: $('datum').value,
    anmerkung: $('anmerkung').value.trim(),
  };
  if (!kopf.datum) throw new Error('Bitte Datum eingeben.');
  if (!kopf.revier) throw new Error('Bitte Revier auswählen.');

  const basis = Date.now();
  const treibjagdId = 'tj_' + basis;
  const liste = [];
  // treibjagdId hält alle Einträge einer Gesellschaftsjagd zusammen (Name aus v2 beibehalten)
  const gemeinsam = { jagdart, treibjagdId, revier: kopf.revier, datum: kopf.datum };

  // Stückzahl je Wildart
  Object.entries(zaehler).filter(([, n]) => n > 0).forEach(([wildart, n]) => {
    liste.push({ ...gemeinsam, wildart, anzahl: n, marke: '', geschlecht: '', gewicht: '', ak: '', erleger: '', anmerkung: '' });
  });

  // Schalenwild: je Zeile Wildart, Geschlecht, AK und Anzahl
  document.querySelectorAll('#tj-schalen .tj-stueck').forEach(row => {
    const d = { ...gemeinsam, marke: '', gewicht: '', erleger: '', anmerkung: '' };
    ['wildart', 'geschlecht', 'ak'].forEach(f => (d[f] = row.querySelector('.st-' + f).value));
    d.anzahl = parseInt(row.querySelector('.st-anzahl').value, 10);
    const fehler = pruefe(d, null, { erlegerPflicht: false, treibjagd: true });
    if (fehler) throw new Error(fehler);
    liste.push(d);
  });

  if (!liste.length) throw new Error('Bitte mindestens ein Stück eintragen.');
  // Anmerkung und Foto nur am ersten Eintrag, eindeutige ids für die Sortierung
  liste.forEach((e, i) => { e.id = basis + i; e.photo = null; });
  liste[0].anmerkung = kopf.anmerkung;
  liste[0].photo = fotoBase64 || null;
  return liste;
}

function zaehlerZeichnen() {
  // Schalenwild wird nicht gezählt, sondern als eigene Zeilen erfasst (Geschlecht/AK)
  const gruppen = wildartGruppen(typ());
  $('tj-zaehler').innerHTML = Object.entries(gruppen).map(([g, alle]) => {
    const arten = alle.filter(a => !braucheMarke(a));
    if (!arten.length) return '';
    return `<div class="tj-gruppe">${esc(g)}</div>` + arten.map(a => {
      const n = zaehler[a] || 0;
      return `<div class="tj-zeile${n ? ' aktiv' : ''}">
        <span class="tj-art">${esc(a)}</span>
        <button type="button" class="tj-btn" data-art="${esc(a)}" data-schritt="-1" aria-label="${esc(a)} weniger">−</button>
        <input type="number" min="0" inputmode="numeric" class="tj-zahl" data-zahl="${esc(a)}" value="${n}" />
        <button type="button" class="tj-btn" data-art="${esc(a)}" data-schritt="1" aria-label="${esc(a)} mehr">+</button>
      </div>`;
    }).join('');
  }).join('');
  summeZeigen();
}

function summeZeigen() {
  let summe = Object.values(zaehler).reduce((s, n) => s + n, 0);
  document.querySelectorAll('#tj-schalen .st-anzahl').forEach(i => (summe += parseInt(i.value, 10) || 0));
  $('tj-summe').textContent = summe ? `${summe} Stück gesamt` : '';
}

function schalenwildZeile() {
  const arten = wildartenListe(typ()).filter(braucheMarke);
  const div = document.createElement('div');
  div.className = 'tj-stueck';
  div.innerHTML = `
    <div class="tj-stueck-kopf">
      <select class="st-wildart" aria-label="Wildart">${optionenHTML(arten, 'Wildart …')}</select>
      <input type="number" class="st-anzahl" min="1" value="1" inputmode="numeric" aria-label="Anzahl" title="Anzahl" />
      <button type="button" class="icon-btn" data-entfernen title="Entfernen" aria-label="Zeile entfernen">${icon('x')}</button>
    </div>
    <div class="form-row">
      <select class="st-geschlecht" aria-label="Geschlecht">${optionenHTML(GESCHLECHTER, 'Geschlecht …')}</select>
      <select class="st-ak" aria-label="Altersklasse">${optionenHTML(ALTERSKLASSEN, 'AK …')}</select>
    </div>`;
  $('tj-schalen').appendChild(div);
  summeZeigen();
}

function formularLeeren() {
  ['wildart', 'geschlecht', 'ak', 'marke', 'gewicht', 'erleger', 'anmerkung'].forEach(f => ($(f).value = ''));
  const p = aktuellesProjekt();
  if (p && p.reviere.length === 1) $('revier').value = p.reviere[0]; else $('revier').value = '';
  $('datum').value = heute();
  $('marke-hint').textContent = '0 / 7 Ziffern';
  $('erleger-suggestions').innerHTML = '';
  fotoEntfernen();
  modusSetzen(modus); // gleiche Erfassungsart bleibt gewählt, Inhalte werden geleert
}

function erlegerVorschlaege() {
  const suche = $('erleger').value.toLowerCase();
  const namen = eindeutig(zustand.eintraege, 'erleger').filter(n => n.toLowerCase().includes(suche));
  $('erleger-suggestions').innerHTML = namen
    .map(n => `<button type="button" class="erleger-pill" data-name="${esc(n)}">${esc(n)}</button>`).join('');
}

// Foto auf max. 800 px verkleinern, damit die Datenbank klein bleibt
function fotoGewaehlt(ev) {
  const datei = ev.target.files[0];
  if (!datei) return;
  const leser = new FileReader();
  leser.onload = e => {
    const img = new Image();
    img.onload = () => {
      const MAX = 800, f = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * f);
      canvas.height = Math.round(img.height * f);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      fotoBase64 = canvas.toDataURL('image/jpeg', 0.65);
      $('photo-preview').src = fotoBase64;
      $('photo-preview-wrap').style.display = 'block';
      $('photo-upload-area').style.display = 'none';
    };
    img.src = e.target.result;
  };
  leser.readAsDataURL(datei);
}

function fotoEntfernen() {
  fotoBase64 = null;
  $('photo-input').value = '';
  $('photo-preview').removeAttribute('src');
  $('photo-preview-wrap').style.display = 'none';
  $('photo-upload-area').style.display = 'block';
}

// ── Bearbeiten & Löschen ────────────────────────────────────────
export function bearbeitenOeffnen(docId) {
  const e = zustand.eintraege.find(x => x._docId === docId);
  if (!e) return;
  bearbeiteDocId = docId;

  // Auswahl: alle Wildarten des Reviertyps (+ alte Werte, die nicht mehr in der Liste stehen)
  $('edit-wildart').innerHTML = gruppenHTML(wildartGruppen(typ()), 'Bitte wählen …');
  for (const [id, wert] of [['edit-wildart', e.wildart], ['edit-revier', e.revier]]) {
    const sel = $(id);
    if (wert && ![...sel.options].some(o => o.value === wert)) sel.insertAdjacentHTML('beforeend', optionenHTML([wert]));
  }
  EINZEL_FELDER.forEach(f => ($('edit-' + f).value = e[f] ?? ''));
  $('edit-anzahl').value = e.anzahl || 1;

  const sammelposten = !!e.treibjagdId && !markePflicht(e.wildart);
  const person = personBezeichnung(e.jagdart);
  $('edit-grp-anzahl').hidden = !sammelposten;
  $('edit-lbl-erleger').innerHTML = sammelposten ? person + OPT : person;
  $('edit-info').textContent = e.jagdart || '';
  $('edit-info').hidden = !e.jagdart;
  felderAnpassen('edit-');
  if (e.treibjagdId && braucheMarke(e.wildart)) {
    $('edit-lbl-geschlecht').textContent = 'Geschlecht';
    $('edit-lbl-ak').textContent = 'Altersklasse (AK)';
  }
  $('edit-modal').style.display = 'flex';
}

function bearbeitenSchliessen() {
  $('edit-modal').style.display = 'none';
  bearbeiteDocId = null;
}

async function aenderungenSpeichern() {
  if (!bearbeiteDocId) return;
  const e = zustand.eintraege.find(x => x._docId === bearbeiteDocId);
  const d = {};
  EINZEL_FELDER.forEach(f => (d[f] = ($('edit-' + f).value || '').trim()));
  const sammelposten = !$('edit-grp-anzahl').hidden;
  d.anzahl = sammelposten ? parseInt($('edit-anzahl').value, 10) : (e?.anzahl || 1);
  const fehler = pruefe(d, bearbeiteDocId,
    { erlegerPflicht: !sammelposten, treibjagd: !!e?.treibjagdId, person: personBezeichnung(e?.jagdart) });
  if (fehler) return alert(fehler);

  const btn = $('btn-aenderungen-speichern');
  btn.disabled = true;
  btn.textContent = 'Speichert …';
  try {
    await eintragAendern(bearbeiteDocId, d);
    bearbeitenSchliessen();
    zeigeMeldung('success', 'Eintrag aktualisiert');
  } catch (err) {
    alert('Fehler: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Änderungen speichern';
  }
}

async function loeschen() {
  if (!bearbeiteDocId) return;
  if (!confirm('Eintrag wirklich löschen? Das kann nicht rückgängig gemacht werden.')) return;
  try {
    await eintragLoeschen(bearbeiteDocId);
    bearbeitenSchliessen();
  } catch (e) {
    alert('Fehler: ' + e.message);
  }
}
