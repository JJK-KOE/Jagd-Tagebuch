// ═══════════════════════════════════════════════════════════════
//  FORMULAR – Eintrag erfassen, bearbeiten und löschen
//
//  Ablauf Erfassen:
//   1. Auswahl je Reviertyp: Hochwild → „Mit / Ohne Wildmarke“,
//      Niederwild → „Ansitz / Treibjagd“
//   2. Einzelerfassung (ein Stück) oder Sammelerfassung (Treibjagd:
//      Stückzahl je Wildart + Einzelstücke mit Wildmarke)
// ═══════════════════════════════════════════════════════════════
import {
  REVIERTYPEN, GESCHLECHTER, ALTERSKLASSEN, MARKENPFLICHT,
  braucheMarke, wildartGruppen, wildartenListe,
} from './config.js';
import {
  zustand, aktuellesProjekt, eintragAnlegen, eintraegeAnlegen, eintragAendern, eintragLoeschen,
} from './daten.js';
import { $, esc, heute, eindeutig, optionenHTML, zeigeMeldung } from './oberflaeche.js';

const EINZEL_FELDER = ['wildart', 'marke', 'geschlecht', 'gewicht', 'ak', 'revier', 'erleger', 'datum', 'anmerkung'];
let modus = null;          // gewählte Erfassungsart, z. B. "mitMarke" oder "treibjagd"
let fotoBase64 = null;     // Foto im Erfassen-Formular (verkleinert)
let bearbeiteDocId = null; // Eintrag, der gerade im Bearbeiten-Fenster offen ist
let zaehler = {};          // Treibjagd: { Feldhase: 12, … }

const typ = () => aktuellesProjekt()?.typ || 'hochwild';
const modusInfo = () => REVIERTYPEN[typ()].modi[modus];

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
  $('btn-tj-stueck').addEventListener('click', () => stueckHinzufuegen());
  $('tj-stuecke').addEventListener('click', ev => {
    if (ev.target.closest('[data-entfernen]')) ev.target.closest('.tj-stueck').remove();
  });
  $('tj-stuecke').addEventListener('input', ev => {
    if (ev.target.classList.contains('st-marke')) markeEingabe(ev);
  });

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
  modus = neu;
  document.querySelectorAll('#modus-wahl .seg-btn')
    .forEach(b => b.classList.toggle('active', b.dataset.modus === modus));
  $('erfassen-form').hidden = !modus;
  $('modus-hinweis').hidden = !!modus;
  if (!modus) return;

  const sammel = !!modusInfo().sammel;
  $('bereich-einzel').hidden = sammel;
  $('bereich-treib').hidden = !sammel;
  $('erfassen-form').classList.toggle('treibjagd', sammel);
  $('erleger-label').textContent = sammel ? 'Jagdleiter (Vor- und Nachname)' : 'Erleger (Vor- und Nachname)';
  $('foto-label').textContent = sammel ? 'Streckenfoto (optional)' : 'Foto (optional)';
  $('btn-speichern').textContent = sammel ? 'Treibjagd speichern' : 'Eintrag speichern';

  if (sammel) {
    zaehler = {};
    zaehlerZeichnen();
    $('tj-stuecke').innerHTML = '';
  } else {
    const bisher = $('wildart').value;
    $('wildart').innerHTML = gruppenHTML(wildartGruppen(typ(), modus), 'Bitte wählen …');
    if (wildartenListe(typ(), modus).includes(bisher)) $('wildart').value = bisher;
    felderAnpassen('');
  }
}

// Felder je Wildart ein-/ausblenden (Wildmarke & AK nur bei Schalenwild)
function felderAnpassen(p) {
  const art = $(p + 'wildart').value;
  const marke = braucheMarke(art);
  $(p + 'grp-marke').hidden = !marke;
  $(p + 'grp-ak').hidden = !marke;
  if (!marke) { $(p + 'marke').value = ''; $(p + 'ak').value = ''; }
  const opt = marke ? '' : ' (optional)';
  $(p + 'lbl-geschlecht').textContent = 'Geschlecht' + opt;
  $(p + 'lbl-gewicht').textContent = 'Gewicht (kg)' + opt;
}

// ── Prüfung (gemeinsam für Erfassen, Treibjagd und Bearbeiten) ─────
// Gibt eine Fehlermeldung zurück oder null, wenn alles passt
function pruefe(d, eigeneDocId, { erlegerPflicht = true, weitereMarken = [] } = {}) {
  if (!d.wildart) return 'Bitte Wildart auswählen.';
  if (braucheMarke(d.wildart)) {
    if (!d.marke) return `${d.wildart}: Bitte Wildmarkennummer eingeben.`;
    if (d.marke.length !== 7) return `${d.wildart}: Wildmarkennummer muss genau 7 Ziffern haben.`;
    if (!d.geschlecht) return `${d.wildart} ${d.marke}: Bitte Geschlecht auswählen.`;
    if (!d.gewicht) return `${d.wildart} ${d.marke}: Bitte Gewicht eingeben.`;
    if (!d.ak) return `${d.wildart} ${d.marke}: Bitte Altersklasse auswählen.`;
  }
  if (!d.revier) return 'Bitte Revier auswählen.';
  if (erlegerPflicht && !d.erleger) return 'Bitte Erleger eingeben.';
  if (!d.datum) return 'Bitte Datum eingeben.';
  if (d.anzahl !== undefined && !(d.anzahl >= 1)) return 'Stückzahl muss mindestens 1 sein.';
  if (d.marke && (weitereMarken.includes(d.marke) ||
      zustand.eintraege.some(e => e.marke === d.marke && e._docId !== eigeneDocId))) {
    return `Wildmarkennummer ${d.marke} ist bereits vorhanden!`;
  }
  return null;
}

// ── Erfassen ────────────────────────────────────────────────────
async function speichern() {
  if (!modus) return zeigeMeldung('error', 'Bitte zuerst die Art der Erfassung wählen.');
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
    zeigeMeldung('success', sammel ? `✓ Treibjagd gespeichert (${n} Stück)!` : '✓ Eintrag gespeichert!');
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
  const fehler = pruefe(d, null);
  if (fehler) throw new Error(fehler);
  const jagdart = modusInfo().jagdart;
  return { id: Date.now(), ...d, anzahl: 1, ...(jagdart ? { jagdart } : {}), photo: fotoBase64 || null };
}

function treibjagdLesen() {
  const kopf = {
    revier: $('revier').value.trim(),
    datum: $('datum').value,
    jagdleiter: $('erleger').value.trim(),
    anmerkung: $('anmerkung').value.trim(),
  };
  if (!kopf.datum) throw new Error('Bitte Datum eingeben.');
  if (!kopf.revier) throw new Error('Bitte Revier auswählen.');
  if (!kopf.jagdleiter) throw new Error('Bitte Jagdleiter eingeben.');

  const basis = Date.now();
  const treibjagdId = 'tj_' + basis;
  const liste = [];
  const gemeinsam = { jagdart: 'Treibjagd', treibjagdId, revier: kopf.revier, datum: kopf.datum, jagdleiter: kopf.jagdleiter };

  // Stückzahlen ohne Wildmarke
  Object.entries(zaehler).filter(([, n]) => n > 0).forEach(([wildart, n]) => {
    liste.push({ ...gemeinsam, wildart, anzahl: n, marke: '', geschlecht: '', gewicht: '', ak: '', erleger: '', anmerkung: '' });
  });

  // Einzelstücke mit Wildmarke
  const marken = [];
  document.querySelectorAll('#tj-stuecke .tj-stueck').forEach(row => {
    const d = { ...gemeinsam, anzahl: 1, anmerkung: '' };
    ['wildart', 'marke', 'geschlecht', 'gewicht', 'ak', 'erleger']
      .forEach(f => (d[f] = (row.querySelector('.st-' + f).value || '').trim()));
    const fehler = pruefe(d, null, { weitereMarken: marken });
    if (fehler) throw new Error(fehler);
    marken.push(d.marke);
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
  const gruppen = wildartGruppen(typ());
  $('tj-zaehler').innerHTML = Object.entries(gruppen).map(([g, arten]) => {
    const ohneMarke = arten.filter(a => !braucheMarke(a));
    if (!ohneMarke.length) return '';
    return `<div class="tj-gruppe">${esc(g)}</div>` + ohneMarke.map(a => {
      const n = zaehler[a] || 0;
      return `<div class="tj-zeile${n ? ' aktiv' : ''}">
        <span class="tj-art">${esc(a)}</span>
        <button type="button" class="tj-btn" data-art="${esc(a)}" data-schritt="-1" aria-label="${esc(a)} weniger">−</button>
        <input type="number" min="0" inputmode="numeric" class="tj-zahl" data-zahl="${esc(a)}" value="${n}" />
        <button type="button" class="tj-btn" data-art="${esc(a)}" data-schritt="1" aria-label="${esc(a)} mehr">+</button>
      </div>`;
    }).join('');
  }).join('');
  const summe = Object.values(zaehler).reduce((s, n) => s + n, 0);
  $('tj-summe').textContent = summe ? `${summe} Stück ohne Wildmarke` : '';
}

function stueckHinzufuegen() {
  const arten = wildartenListe(typ()).filter(braucheMarke);
  const div = document.createElement('div');
  div.className = 'tj-stueck';
  div.innerHTML = `
    <div class="tj-stueck-kopf">
      <select class="st-wildart">${optionenHTML(arten.length ? arten : MARKENPFLICHT, 'Wildart …')}</select>
      <button type="button" class="icon-btn" data-entfernen title="Entfernen">✕</button>
    </div>
    <div class="form-row">
      <input type="text" class="st-marke" placeholder="Wildmarke (7 Ziffern)" inputmode="numeric" maxlength="7" />
      <select class="st-geschlecht">${optionenHTML(GESCHLECHTER, 'Geschlecht')}</select>
    </div>
    <div class="form-row">
      <input type="number" class="st-gewicht" placeholder="Gewicht kg" step="0.1" min="0" inputmode="decimal" />
      <select class="st-ak">${optionenHTML(ALTERSKLASSEN, 'AK')}</select>
    </div>
    <input type="text" class="st-erleger" placeholder="Erleger (Vor- und Nachname)" list="erleger-liste" />`;
  $('tj-stuecke').appendChild(div);
  erlegerListeAktualisieren();
}

function erlegerListeAktualisieren() {
  $('erleger-liste').innerHTML = eindeutig(zustand.eintraege, 'erleger')
    .map(n => `<option value="${esc(n)}"></option>`).join('');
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
  const feld = modus && modusInfo()?.sammel ? 'jagdleiter' : 'erleger';
  const namen = [...new Set([...eindeutig(zustand.eintraege, feld), ...eindeutig(zustand.eintraege, 'erleger')])]
    .filter(n => n.toLowerCase().includes(suche)).sort();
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

  const sammelposten = e.jagdart === 'Treibjagd' && !braucheMarke(e.wildart);
  $('edit-grp-anzahl').hidden = !sammelposten;
  $('edit-lbl-erleger').textContent = sammelposten ? 'Erleger (optional)' : 'Erleger';
  $('edit-info').textContent = e.jagdart ? `${e.jagdart}${e.jagdleiter ? ' · Jagdleiter ' + e.jagdleiter : ''}` : '';
  $('edit-info').hidden = !e.jagdart;
  felderAnpassen('edit-');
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
  const fehler = pruefe(d, bearbeiteDocId, { erlegerPflicht: !sammelposten });
  if (fehler) return alert(fehler);

  const btn = $('btn-aenderungen-speichern');
  btn.disabled = true;
  btn.textContent = 'Speichert …';
  try {
    await eintragAendern(bearbeiteDocId, d);
    bearbeitenSchliessen();
    zeigeMeldung('success', '✓ Eintrag aktualisiert!');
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
