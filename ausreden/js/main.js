import * as B from './buehne.js';
import * as R from './regie.js';
import { fx, ac, bus, starte, stumm, istStumm, pegel, PEGEL } from './ton.js';
import { spiele, vorbereiten, STUECKE, waehleStueck, welche } from './musik.js';
import { pause, pausiert, warte } from './uhr.js';
import { aufUeberspringen, hinweis, status } from './tippen.js';
import { profil, name, namen, hatName, kannSpeichern, neueSitzung, abgleich } from './speicher.js';
import { lies, spieleFolge, anzahlAntworten, laufend, aufraeumen } from './folge.js';
import { bildnis11 } from './regie11.js';
import { spieleVerhoer, rang } from './verhoer.js';
import { regieKostuem } from './kostuem.js';
import * as Rueck from './rueckblick.js';
import { probe } from './probe.js';
import { FOLGEN } from './folgen.js';
import { ausstellung, automat, nachspiel } from './ausstellung.js';
import { sammlung, neue, meldung } from './sammlung.js';
import { menue, HEIM, ort, imSpiel, brett, zettel, foto as still, heim, spielplan, namensseite, einrichten } from './heim.js';
import { GATTUNG, SPRUCH } from './titel.js';
import { teilKnopf } from './teilen.js';

const VERSION = '0.22.1', $ = s => document.querySelector(s), T = document.querySelector('#tippen');
let szenen; // scenes per episode number
const folgeNr = n => FOLGEN.find(f => f.nr === n) ?? FOLGEN[0];
function karte(kopf, titel, stempel, zeilen, text) {
  const k = R.el('div', 'zettel karte'), p = R.el('div', 'p'); k.append(p); p.append(R.el('div', 'kopf', kopf)); const r = R.el('div', 'reihe'), f = R.el('canvas', 'foto'); foto(f); r.append(f); const re = R.el('div'); const h = R.el('h1'); h.textContent = titel; re.append(h); const t = R.el('table'); zeilen.forEach(([a, b]) => { const tr = R.el('tr'), x = R.el('td'), y = R.el('td'); x.textContent = a; y.textContent = b; tr.append(x, y); t.append(tr); }); re.append(t); if (text) { const q = R.el('p'); q.textContent = text; re.append(q); } r.append(re); p.append(r); if (stempel) { p.append(R.el('div', 'stempel2', stempel)); } return k;
}
let bild = null; function knips() { const c = $('#buehne'), k = document.createElement('canvas'); k.width = 260; k.height = 300; const [x, y] = B.schirm('HELD'), s = c.width / innerWidth, h = innerHeight * .8 * s, w = h * 260 / 300; k.getContext('2d').drawImage(c, x * s - w / 2, y * s - h * .34, w, h, 0, 0, 260, 300); bild = k; }
function foto(c) { c.width = 260; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#1d5a5c'; g.fillRect(0, 0, 260, 300); if (bild) g.drawImage(bild, 0, 0); }
async function portrait(held) { // photo for the staff card, taken behind the closed curtain. held: the hero of act 2, in the street and with the vest on
  B.heldIst(held); if (held) { bildnis11(); await warte(.8); await new Promise(r => { const weg = B.proBild(() => { weg(); requestAnimationFrame(() => { r(); }); }); }); B.zeichne(); knips(); aufraeumen(); return; }
  B.setzOrt('saal'); B.auf('HELD', 1.75, { sofort: 1 }); const f = B.fig.HELD; regieKostuem('wache'); f.nase.visible = false; f.haelt = false; f.sofort({ armR: .12, foreR: -.12, tilt: .05, lookX: 0, lookY: 0, lid: .22, browA: 0, browY: .02 }); f.sagMund('grins'); f.angst = 0; f.rutschZ = f.rutsch = 0; B.schuss('held', true); B.licht(1.75, 2.2, .4, 1.1); B.st.spotAus = false;
  await warte(.8); await new Promise(r => { const weg = B.proBild(() => { weg(); requestAnimationFrame(() => { r(); }); }); }); B.zeichne(); knips();
}
const gesehen = w => (profil().gesehen ?? []).includes(w);
/* Esc leads out of an exhibition at any point: waits are over at once, and the next board that would be put up ends the walk */
let esc = null; const WEG = Symbol('weg');
async function rundgang(f) {
  let raus = false; const tafel = (...k) => { if (raus) throw WEG; R.tafel(...k); }, wahl = async (L, h, bei = {}) => { if (raus) throw WEG; const x = await menue(L, h, L.some(t => HEIM.includes(t)) ? bei : { ...bei, zurueck: WEG }); if (x === WEG) throw WEG; return x; };
  esc = () => { raus = true; fx.papier(.6); R.eile(true); }; try { await f(tafel, wahl); } catch (e) { if (e !== WEG) throw e; } finally { esc = null; R.eile(false); R.tafel(); }
}
async function ausstellungen() {
  for (; ;) {
    ort('tafel'); R.tafel(R.unterzeile('Sonderausstellung', neue().length ? 'In der Sammlung hängt etwas unter einem Tuch.' : 'Alles über dich. Leider.', true)); const x = await menue(['Woche', 'Monat', 'Jahr', 'Sammlung', 'Unnützes', 'Zurück']); R.tafel(); if (x === 'Zurück') return;
    await rundgang((tafel, wahl) => x === 'Unnützes' ? automat(tafel, wahl) : x === 'Sammlung' ? sammlung(tafel, wahl) : ausstellung(x, tafel, wahl));
  }
}
/* what the card at the end calls an episode: a new act has a name of its own */
const weiterMit = f => f.akt ?? 'Folge ' + f.nr;
/* the card at the end: one large strip, the others small and pale */
function ausweis(k, L) { const P = L.map((_, i) => R.el('div', 'platz ' + (i ? 'blass' : 'gross'))), u = R.el('div', 'unten'); u.append(...P); brett('ausweis', k, u); return menue(L, undefined, { platz: i => P[i] }); }
async function folge(ab, f = FOLGEN[0]) {
  const S = szenen[f.nr].length ? szenen[f.nr] : await hol(f); if (!S.length) { ort('tafel'); await R.vorhang(false); R.tafel(R.unterzeile('', 'Dieses Drehbuch ist gerade nicht aufzufinden. Brömmel sucht schon.', true)); await menue(['Zurück']); return 'Hauptmenü'; }
  ort('spiel'); if (!await spieleFolge(S, ab, f)) return 'Hauptmenü'; const b = Rueck.befund(); if (b) await R.zwischentitel(b[0], b[1], 5200); R.tafel(R.unterzeile(f.schluss ?? 'Fortsetzung folgt', f.frage, true)); await R.wartetAufTaste(4200); R.tafel(); await portrait(f.held); fx.tusch(); spiele('titel', true);
  const p = profil(), ids = new Set(S.flatMap(s => s.zeilen).flatMap(z => z.art === 'wahl' ? z.liste.map(l => l.id) : [])), alle = anzahlAntworten(S), da = p.wahl.filter(x => ids.has(x)).length;
  const k = karte(f.amt ?? 'MUSEUM FÜR FAST ALLES · DIENSTAUSWEIS', name(), f.stempel, [['Beruf', f.beruf], ['Ausreden gefunden', `${da} von ${alle}`], ['Wege gefunden', `${f.wege.filter(w => gesehen(w[0])).length} von ${f.wege.length}`]], [f.wege.find(w => !gesehen(w[0]))?.[1] ?? (da < alle ? 'Du warst überall. Aber gesagt hast du noch nicht alles.' : f.lob ?? 'Du kennst jede Ausrede. Brömmel hat Angst vor dir.'), Rueck.griffSatz()].filter(Boolean).join(' '));
  const n = FOLGEN.find(x => x.nr === f.nr + 1); return ausweis(k, [...(n ? [weiterMit(n)] : []), 'Verhör', 'Nochmal', 'Hauptmenü']);
}
/* plays an episode, then whatever is chosen on the staff card, until somebody wants the main menu */
async function abend(modus, ab, f) {
  for (; ;) { const e = modus === 'v' ? await verhoer() : await folge(ab, f); R.tafel(); ab = null; if (e === 'Hauptmenü') return; if (e === 'Verhör') modus = 'v'; const n = FOLGEN.find(x => weiterMit(x) === e); if (n) { f = n; modus = 'f'; } }
}
async function verhoer() {
  ort('spiel'); neueSitzung(); imVerhoer = true; const e = await spieleVerhoer(); imVerhoer = false; const b = Rueck.befund(); await portrait();
  return ausweis(karte('MUSEUM FÜR FAST ALLES · VERHÖRPROTOKOLL', `${e.punkte} ${e.punkte === 1 ? 'Ausrede' : 'Ausreden'}`, e.rekord ? 'REKORD' : '', [['Name', name()], ['Dienstgrad', e.rang], ['Bestleistung', profil().best], ...(e.taeter ? [['Schuld war', e.taeter]] : [])], [b?.[1], Rueck.griffSatz()].filter(Boolean).join(' ')), ['Nochmal', 'Hauptmenü']);
}

async function hauptmenue() {
  for (; ;) {
    ort('tafel'); R.stille(true); $('#stand').replaceChildren(); await R.vorhang(false); spiele('titel');
    abgleich(); if (!hatName()) { const leer = !namen().length; if (leer) await klopfen(true); if (leer || await namensseite() === 'neu') await abend('f', null, FOLGEN[0]); continue; } // the active player has been deleted
    const x = await heim(szenen); fx.wusch(1); abgleich(); if (!hatName()) continue;
    if (x.w === 'Verhör') await abend('v'); else if (x.w === 'Ausstellung') await ausstellungen(); else if (x.w === 'Namen wechseln') { if (await namensseite() === 'neu') await abend('f', null, FOLGEN[0]); }
    else { const y = x.w ? await spielplan(szenen) : x; if (y) await abend('f', y.ab, y.f); }
  }
}
/* three knocks open a theatre evening, and unlock the sound. A click counts too. erst: nobody has played on this device yet */
async function klopfen(erst, musik = 'traum') {
  const titel = erst && R.schriftzug(undefined, { gag: true }), note = erst && zettel(['Du steckst nachts im Museum fest.', 'Alle fragen dich aus. Deine Antworten tippst du.', SPRUCH]); if (erst) brett('erst', titel, note); else ort('klopfen');
  T.classList.add('menue'); T.innerHTML = '<div class="zettel streifen klopf"><div class="papier"><i></i></div><div class="p">Klopf dreimal auf die <kbd>Leertaste</kbd></div></div>'; hinweis(erst ? 'Nach deinem Namen fragt später jemand' : ''); let klick = null; const maus = e => { if (!pausiert() && !e.target.closest?.('a, button, dialog')) klick?.(); }; addEventListener('click', maus);
  const einmal = () => new Promise(r => { const ja = () => { klick = null; aufUeberspringen(null); status.weiter = false; r(); }, taste = e => { if (titel?.falsch && e.key?.toLowerCase() === titel.falsch.toLowerCase()) { titel.richtig(true); aufUeberspringen(taste); } else ja(); }; klick = ja; status.weiter = true; aufUeberspringen(taste); }); // whoever types the letter that belongs into the title puts it right himself
  for (let i = 0; i < 3; i++) { await einmal(); fx.rums(); const v = $('#vorhang'); v.classList.remove('klopf'); void v.offsetWidth; v.classList.add('klopf'); T.querySelector('.p').style.setProperty('--n', i + 1); if (i === 0) spiele(musik, true); await warte(.1); }
  removeEventListener('click', maus); T.firstChild.classList.add('fertig'); hinweis(''); if (erst) { titel.classList.add('weg'); note.classList.add('weg'); fx.wusch(1); } await warte(.8); T.replaceChildren(); T.classList.remove('menue'); R.tafel();
}
/* On a phone or tablet without a mouse: the poster of the play. A key press shows that there is a keyboard after all */
async function handzettel() {
  const k = teilKnopf('knopf', 'Link an den Laptop schicken'), z = zettel([GATTUNG.replace(/\.$/, ', ab etwa 9 Jahren.'), 'Dafür brauchst du eine richtige Tastatur.']), t = R.el('div', 'text');
  t.append(z, k, R.el('p', '', 'Tastatur schon angeschlossen? Drück eine Taste.'), R.el('a', '', 'Für Erwachsene')); t.lastChild.href = 'erwachsene.html'; brett('handy', R.schriftzug(), still('folge-1'), t); await R.wartetAufTaste(1e9); R.tafel();
}
/* ---------- the pause in the play, music and sound on the boards ---------- */
let imVerhoer = false; const LEISER = ['stimme', 'fx']; // whoever tries out music in the pause must not hear the interrupted line go on
const schweig = () => { if (ac) for (const n of LEISER) { const g = bus[n].gain; g.cancelScheduledValues(0); g.setValueAtTime(0, ac.currentTime); } };
function speicherSatz() { // the first that fits
  const l = laufend(); if (!kannSpeichern()) return 'Dieser Browser merkt sich leider nichts. Weiterspielen geht trotzdem.'; if (!hatName()) return 'Gespeichert wird, sobald du einen Namen hast.';
  if (imVerhoer) return profil().best ? 'Dein Rekord ist gespeichert.' : 'Hier wird nur der Rekord gespeichert.'; if (l?.einzeln) return 'Eine einzelne Szene merkt sich das Museum nicht. Dein Platz in den Folgen bleibt.'; return 'Dein Fortschritt ist gespeichert.';
}
function pausenmenue() {
  if (pausiert()) return weiter(); const spiel = imSpiel(); pause(true); if (spiel) { ac?.suspend(); schweig(); } const d = R.el('div'); d.id = 'pause'; const k = R.el('div', 'zettel'), p = R.el('div', 'p'); k.append(p); d.append(k); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const knopf = (t, f, cls = '') => { const b = R.el('button', cls, t); b.type = 'button'; b.onclick = f; return b; }, r = R.el('div', 'knoepfe'), w = knopf(spiel ? 'Weiterspielen <kbd>Esc</kbd>' : 'Fertig', weiter, 'haupt'), h = R.el('h2', '', spiel ? 'Pause' : 'Musik und Ton'); d.setAttribute('aria-label', h.textContent); p.append(h); if (spiel) p.append(R.el('p', '', speicherSatz())); r.append(w); if (spiel) r.append(knopf(hatName() ? 'Zum Hauptmenü' : 'Von vorn', () => location.reload())); p.append(r);
  const reihe = (titel, L, jetzt, nimm) => { const m = R.el('div', 'wahlreihe'); m.append(R.el('span', '', titel)); const zeig = () => m.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === jetzt())); for (const [n, t] of L) { const b = knopf(t, () => { nimm(n); zeig(); }); b.dataset.n = n; m.append(b); } zeig(); p.append(m); };
  reihe('Musik', [['wechsel', 'abwechselnd'], ...Object.entries(STUECKE).map(([n, x]) => [n, x.name]), ['aus', 'keine']], welche, n => { ac?.resume(); waehleStueck(n); });
  for (const [n, t] of [['musik', 'Musik'], ['stimme', 'Stimmen'], ['fx', 'Geräusche']]) { const l = R.el('label', 'regler', `<span>${t}</span>`), i = R.el('input'); i.type = 'range'; i.min = 0; i.max = 150; i.value = PEGEL[n] * 100; i.oninput = () => { pegel(n, i.value / 100); if (spiel) schweig(); }; l.append(i); p.append(l); }
  reihe('Bild', Object.entries(B.BILD), B.welchesBild, B.waehleBild); if (spiel) { const a = R.el('a', '', 'Für Erwachsene'); a.href = 'erwachsene.html'; p.append(a); }
  document.body.append(d); w.focus();
}
function weiter() { $('#pause')?.remove(); document.activeElement?.blur(); pause(false); if (ac) for (const n of LEISER) { bus[n].gain.cancelScheduledValues(0); pegel(n, PEGEL[n]); } ac?.resume(); }
/* Nobody plays or listens while the tab is hidden: the play is paused, also when it begins just then, and the sound stops. Afterwards everything sounds again that sounded before, only the play waits in its pause */
let klang = false;
function sichtbar() {
  if (!ac) return; if (!document.hidden) { if (klang || !pausiert()) ac.resume(); return; }
  klang = pausiert() ? ac.state === 'running' : !imSpiel(); if (imSpiel() && !pausiert()) pausenmenue(); ac.suspend();
}
/* ---------- start ---------- */
/* the script of an episode; an empty list if it cannot be had, also at the second try */
async function hol(f) {
  for (let i = 0; i < 2; i++) try { const r = await fetch(`folgen/${f.datei}?v=${VERSION}`, { signal: AbortSignal.timeout?.(10000) }); if (!r.ok) throw Error(`${f.datei}: ${r.status}`); const S = lies(await r.text(), () => { }); if (!S.length) throw Error(`${f.datei}: keine Szenen`); return szenen[f.nr] = S; } catch (e) { console.warn(e.message); }
  return szenen[f.nr] = [];
}
function knoepfe() {
  const tb = $('#ton'), zeig = () => { const t = istStumm() ? 'Ton aus' : 'Ton an'; tb.querySelector('span').textContent = t; tb.setAttribute('aria-label', t); tb.classList.toggle('stumm', istStumm()); }; tb.onclick = () => { stumm(!istStumm()); zeig(); tb.blur(); }; zeig();
  const w = teilKnopf(); w.id = 'teilen'; w.addEventListener('click', () => w.blur()); $('#rechts').append(w); $('#menue').onclick = e => { e.currentTarget.blur(); pausenmenue(); };
  new MutationObserver(() => { const s = imSpiel(), m = $('#menue'); if (s && document.hidden) sichtbar(); m.querySelector('span').innerHTML = s ? 'Pause <kbd>Esc</kbd>' : 'Musik'; m.setAttribute('aria-label', s ? 'Pause' : 'Musik und Ton'); }).observe(document.body, { attributeFilter: ['data-ort'] });
}
async function los() {
  Rueck.mitNachspiel(() => meldung() ?? nachspiel()); einrichten(VERSION); knoepfe(); const q = new URLSearchParams(location.search);
  await Promise.race([Promise.allSettled([document.fonts.load('20px Bowlby'), document.fonts.load('700 20px Atkinson')]), new Promise(r => setTimeout(r, 3000))]); R.einrichten();
  if (matchMedia('(hover: none) and (pointer: coarse)').matches && !q.has('probe')) await handzettel(); // before anything large is loaded
  try { B.init($('#buehne')); } catch (e) { ort('tafel'); R.tafel(R.unterzeile('Bühne kaputt', 'Dieser Browser kann leider kein WebGL.', true)); console.error(e); return; }
  szenen = {}; await Promise.all(FOLGEN.map(hol)); $('#klemmt')?.remove();
  addEventListener('pause', () => { if (esc && !pausiert()) esc(); else pausenmenue(); }); addEventListener('klemmt', () => window.klemmt());
  addEventListener('click', () => { if (!ac) { starte(); setTimeout(vorbereiten, 0); } }, true); // the first click unlocks the sound just as the first key does
  document.addEventListener('visibilitychange', sichtbar);
  window.spiel = { B, R, status, profil, lauf: laufend, szenen, Rueck, T: { spieleVerhoer } }; // for tests and tinkering
  if (q.has('probe')) { ort('spiel'); return probe(szenen, menue, { klopfen: () => klopfen(true), handzettel }); }
  if (q.has('folge')) { const n = +q.get('folge'); q.delete('folge'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); if (hatName()) { await klopfen(); await abend('f', null, folgeNr(n)); } } // direct link to an episode, used once
  const direkt = ({ 1: [10, 'applaus'], 2: [11, null] })[q.get('akt')]; // ?akt=2: the beginning of act 2, ?akt=1: the curtain call before it. Also for somebody who has never played here
  if (direkt) { q.delete('akt'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); const [n, szene] = direkt; await klopfen(false, szene ? 'traum' : 'funk'); await abend('f', szene && { szene, zeile: 0 }, folgeNr(n)); }
  if (!hatName() && !namen().length) { await klopfen(true); await abend('f', null, FOLGEN[0]); }
  await hauptmenue();
}
los().catch(e => { console.error(e); window.klemmt?.(); });
