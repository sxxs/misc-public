import * as B from './buehne.js';
import * as R from './regie.js';
import { fx, ac, stumm, pegel, PEGEL } from './ton.js';
import { spiele, STUECKE, waehleStueck, welche } from './musik.js';
import { pause, pausiert, warte } from './uhr.js';
import { waehle, tippe, hinweis, status } from './tippen.js';
import { profil, name, namen, waehleProfil, gastModus, sichern, neueSitzung } from './speicher.js';
import { lies, stand, spieleFolge, anzahlAntworten } from './folge.js';
import { spieleVerhoer, rang, frage } from './verhoer.js';
import { regieKostuem } from './kostuem.js';
import * as Rueck from './rueckblick.js';
import { probe } from './probe.js';

const VERSION = '0.4.4', $ = s => document.querySelector(s), T = document.querySelector('#tippen');
let szenen;
async function menue(liste) { // menu items are typed (or clicked), like everything else
  T.classList.add('menue'); T.classList.toggle('viele', liste.length > 4); const w = await waehle(liste.map(text => ({ text })), { cls: 'menue', klick: true, fuss: 'Lostippen oder anklicken' });
  if (w.t0) { await tippe(liste[w.k], { ab: 1, t0: w.t0, streifen: w.streifen, milde: true }); } else w.streifen.remove(); T.classList.remove('menue'); T.replaceChildren(); hinweis(''); return liste[w.k];
}
const zahl = ms => (ms / 1000).toFixed(2).replace('.', ',') + ' s';
function karte(kopf, titel, stempel, zeilen, text) {
  const k = R.el('div', 'zettel karte'), p = R.el('div', 'p'); k.append(p); p.append(R.el('div', 'kopf', kopf)); const r = R.el('div', 'reihe'), f = R.el('canvas', 'foto'); foto(f); r.append(f); const re = R.el('div'); const h = R.el('h1'); h.textContent = titel; re.append(h); const t = R.el('table'); zeilen.forEach(([a, b]) => { const tr = R.el('tr'), x = R.el('td'), y = R.el('td'); x.textContent = a; y.textContent = b; tr.append(x, y); t.append(tr); }); re.append(t); if (text) { const q = R.el('p'); q.textContent = text; re.append(q); } r.append(re); p.append(r); if (stempel) { p.append(R.el('div', 'stempel2', stempel)); } return k;
}
let bild = null; function knips() { const c = $('#buehne'), k = document.createElement('canvas'); k.width = 260; k.height = 300; const [x, y] = B.schirm('HELD'), s = c.width / innerWidth, h = innerHeight * .62 * s, w = h * 260 / 300; k.getContext('2d').drawImage(c, x * s - w / 2, y * s - h * .2, w, h, 0, 0, 260, 300); bild = k; }
function foto(c) { c.width = 260; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#1d5a5c'; g.fillRect(0, 0, 260, 300); if (bild) g.drawImage(bild, 0, 0); }
async function portrait() { // photo for the staff card, taken behind the closed curtain
  B.setzOrt('saal'); B.auf('HELD', 1.75, { sofort: 1 }); const f = B.fig.HELD; regieKostuem('wache'); f.nase.visible = false; f.haelt = false; f.sofort({ armR: .12, foreR: -.12, tilt: .05, lookX: 0, lookY: 0, lid: .1, browA: .1, browY: .05 }); f.sagMund('zaehne'); f.angst = 0; f.rutschZ = f.rutsch = 0; B.schuss('held', true); B.licht(1.75, 2.2, .4, 1.1); B.st.spotAus = false;
  await warte(.8); await new Promise(r => { const weg = B.proBild(() => { weg(); requestAnimationFrame(() => { r(); }); }); }); B.zeichne(); knips();
}
function griffZeilen() {
  const G = Object.entries(profil().griffe).filter(([, x]) => x.n >= 3).map(([g, x]) => ({ g, vor: x.erst[0], jetzt: x.best, n: x.n })).filter(x => x.vor > x.jetzt * 1.1).sort((a, b) => b.vor / b.jetzt - a.vor / a.jetzt).slice(0, 3); return G.map(x => [`„${x.g}“, ${x.n}-mal getippt`, `${zahl(x.vor)} → ${zahl(x.jetzt)}`]);
}
// optional routes and what the staff card says while one is missing
const gesehen = w => (profil().gesehen ?? []).includes(w);
const WEGE = [['garderobe', 'In der Garderobe hängt ein Mantel, der dich nie kennengelernt hat.'], ['aufzug', 'Der Aufzug fragt, warum nie jemand mit ihm fährt.'], ['ende-ehrlich', 'Die Wahrheit hast du noch nicht probiert. Verständlich.'], ['buero', 'Die Direktorin wartet noch auf deinen Besuch.'], ['ende-luege', 'Die ganz große Lüge fehlt noch in deiner Akte.']];
const KURZ = { nase: 'Nase', garderobe: 'Garderobe', buero: 'Büro', keller: 'Keller', aufzug: 'Aufzug', luege: 'Lüge' };
async function rueckblick() {
  let art = null; for (; ;) {
    if (!art) R.tafel(R.unterzeile('Archiv', 'Was hast du da eigentlich getippt?', true)); else { if (art === 'Jahr') for (const [k, g] of Rueck.auftakt()) await R.zwischentitel(k, g, 6000); R.tafel(Rueck.karte(art)); }
    const x = await menue(['Woche', 'Monat', 'Jahr', 'Zurück']); R.tafel(); if (x === 'Zurück') return; art = x;
  }
}
async function folge(ab) {
  await spieleFolge(szenen, ab); const b = Rueck.befund(); if (b) await R.zwischentitel(b[0], b[1], 5200); R.tafel(R.unterzeile('Fortsetzung folgt', 'Wer ist hier eigentlich echt?', true)); await R.wartetAufTaste(4200); R.tafel(); await portrait(); fx.tusch(); spiele('titel', true); const p = profil(), alle = anzahlAntworten(szenen);
  R.tafel(karte('MUSEUM FÜR FAST ALLES · DIENSTAUSWEIS', name(), 'BEFÖRDERT', [['Beruf', 'Statue, Nachtwache, Führer'], ['Ausreden gefunden', `${p.wahl.length} von ${alle}`], ['Wege gefunden', `${WEGE.filter(w => gesehen(w[0])).length} von ${WEGE.length}`], ...griffZeilen()], WEGE.find(w => !gesehen(w[0]))?.[1] ?? (p.wahl.length < alle ? 'Du warst überall. Aber gesagt hast du noch nicht alles.' : 'Du kennst jede Ausrede. Brömmel hat Angst vor dir.')));
  return (await menue(['Verhör', 'Nochmal', 'Hauptmenü']));
}
async function verhoer() { neueSitzung(); const e = await spieleVerhoer(); const b = Rueck.befund(); await portrait(); R.tafel(karte('MUSEUM FÜR FAST ALLES · VERHÖRPROTOKOLL', `${e.punkte} ${e.punkte === 1 ? 'Ausrede' : 'Ausreden'}`, e.rekord ? 'REKORD' : '', [['Name', name()], ['Dienstgrad', e.rang], ['Bestleistung', profil().best], ...griffZeilen()], b ? b[1] : '')); return (await menue(['Nochmal', 'Hauptmenü'])); }

async function hauptmenue() {
  for (; ;) {
    R.stille(true); $('#stand').replaceChildren(); await R.vorhang(false); spiele('titel'); const p = profil(), n = R.el('div', 'name-in'); n.textContent = `${name()} in:`; R.tafel(n, R.schriftzug('AUSREDEN'), R.unterzeile('Folge 1', 'Ich bin nicht hier')); if (p.szene) { const s = stand(szenen, p); $('#tafel .unter .p').append(R.el('small', 'stand', `Gespeichert: ${s.hier}, ${s.prozent} %`)); }
    imMenue = true;
    const L = []; if (p.szene) L.push('Weiter'); L.push(p.szene ? 'Neu anfangen' : 'Folge 1'); if (p.fertig || p.szene && p.szene !== 'nase') L.push('Verhör'); if (p.fertig) L.push('Szenen'); if (Object.keys(p.tage ?? {}).length) L.push('Rückblick'); L.push('Anderer Name'); let w = await menue(L); R.tafel(); fx.wusch(1);
    if (w === 'Anderer Name') { const andere = namen().filter(x => x !== name()); const frei = []; for (const a of andere) if (!frei.some(f => f[0] === a[0]) && a[0] !== '+') frei.push(a); let neu = '+ Neu'; R.tafel(R.unterzeile('Personalabteilung', 'Wer sind Sie denn nun wirklich?', true)); const x = await menue([...frei.slice(0, 4), neu]); R.tafel(); if (x === neu) { gastModus(); w = 'Folge 1'; } else { waehleProfil(x); continue; } }
    if (w === 'Rückblick') { await rueckblick(); continue; }
    let ziel = null; if (w === 'Szenen') { const da = szenen.filter(s => KURZ[s.id] && gesehen(s.id)), zu = szenen.filter(s => KURZ[s.id] && !gesehen(s.id)).length; R.tafel(R.unterzeile(zu ? `Noch ${zu === 1 ? 'eine Tür' : zu + ' Türen'} verschlossen` : 'Alle Türen offen', 'Wohin soll es gehen?', true)); const x = await menue([...da.map(s => KURZ[s.id]), 'Zurück']); R.tafel(); if (x === 'Zurück') continue; ziel = Object.keys(KURZ).find(k => KURZ[k] === x); }
    imMenue = false; let ab = ziel ? { szene: ziel, zeile: 0 } : w === 'Weiter' ? { szene: p.szene, zeile: p.zeile } : null, modus = w === 'Verhör' ? 'v' : 'f';
    for (; ;) { const e = modus === 'v' ? await verhoer() : await folge(ab); R.tafel(); ab = null; imMenue = false; if (e === 'Hauptmenü') break; if (e === 'Verhör') modus = 'v'; }
  }
}
async function klopfen() { // three knocks open a theatre evening, and unlock the sound
  T.classList.add('menue'); T.innerHTML = '<div class="zettel streifen klopf"><div class="papier"><i></i></div><div class="p">Klopf dreimal auf die <kbd>Leertaste</kbd></div></div>'; hinweis('');
  for (let i = 0; i < 3; i++) { await R.wartetAufTaste(1e9); fx.rums(); const v = $('#vorhang'); v.classList.remove('klopf'); void v.offsetWidth; v.classList.add('klopf'); T.querySelector('.p').style.setProperty('--n', i + 1); if (i === 0) spiele('traum', true); await warte(.1); }
  T.firstChild.classList.add('fertig'); await warte(.8); T.replaceChildren(); T.classList.remove('menue');
}
/* ---------- pause: always reachable, nothing gets lost ---------- */
let imMenue = false;
function pausenmenue() {
  if (pausiert()) return weiter(); pause(true); ac?.suspend(); const d = R.el('div'); d.id = 'pause'; const k = R.el('div', 'zettel'), p = R.el('div', 'p'); k.append(p); d.append(k);
  p.append(R.el('h2', '', 'Pause'), R.el('p', '', profil().szene ? 'Dein Fortschritt ist gespeichert.' : imMenue ? 'Musik und Ton einstellen' : 'Gespeichert wird, sobald du einen Namen hast.'));
  const knopf = (t, f, cls = '') => { const b = R.el('button', cls, t); b.type = 'button'; b.onclick = f; return b; }, r = R.el('div', 'knoepfe'), w = knopf('Weiterspielen <kbd>Esc</kbd>', weiter, 'haupt'); r.append(w); if (!imMenue) r.append(knopf('Zum Hauptmenü', () => location.reload())); p.append(r);
  const m = R.el('div', 'wahlreihe'); m.append(R.el('span', '', 'Musik')); const zeig = () => m.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === welche())); for (const [n, x] of [['wechsel', { name: 'abwechselnd' }], ...Object.entries(STUECKE), ['aus', { name: 'keine' }]]) { const b = knopf(x.name, () => { ac?.resume(); waehleStueck(n); zeig(); }); b.dataset.n = n; m.append(b); } zeig(); p.append(m);
  for (const [n, t] of [['musik', 'Musik'], ['stimme', 'Stimmen'], ['fx', 'Geräusche']]) { const l = R.el('label', 'regler', `<span>${t}</span>`), i = R.el('input'); i.type = 'range'; i.min = 0; i.max = 150; i.value = PEGEL[n] * 100; i.oninput = () => pegel(n, i.value / 100); l.append(i); p.append(l); }
  document.body.append(d); w.focus();
}
function weiter() { $('#pause')?.remove(); document.activeElement?.blur(); pause(false); ac?.resume(); }
async function los() {
  await Promise.all([document.fonts.load('20px Bowlby'), document.fonts.load('700 20px Atkinson')]); R.einrichten();
  try { B.init($('#buehne')); } catch (e) { R.tafel(R.unterzeile('Bühne kaputt', 'Dieser Browser kann leider kein WebGL.', true)); console.error(e); return; }
  szenen = lies(await (await fetch('folgen/folge-1.txt?v=' + VERSION)).text());
  let leise = localStorage.getItem('ausreden:stumm') === '1'; const tb = $('#ton'), zeig = () => { tb.textContent = leise ? 'Ton aus' : 'Ton an'; stumm(leise); }; tb.onclick = () => { leise = !leise; localStorage.setItem('ausreden:stumm', leise ? '1' : '0'); zeig(); tb.blur(); }; addEventListener('keydown', () => setTimeout(zeig, 0), { once: true }); zeig();
  addEventListener('pause', pausenmenue); $('#menue').onclick = e => { e.currentTarget.blur(); pausenmenue(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && !pausiert() && !imMenue && ac) pausenmenue(); });
  window.spiel = { B, R, status, profil, szenen, frage, Rueck, T: { spieleVerhoer } }; // for tests and tinkering
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) { const h = R.el('div', 'zettel handy'); h.append(R.el('div', 'p', 'Halt! Für dieses Stück brauchst du eine richtige Tastatur. Komm am Laptop wieder.')); R.tafel(h); await R.wartetAufTaste(1e9); R.tafel(); }
  if (new URLSearchParams(location.search).has('probe')) return probe(szenen);
  if (name() === 'NIEMAND' && namen().length === 0) { await klopfen(); const e = await folge(null); R.tafel(); if (e === 'Verhör') { while (await verhoer() === 'Nochmal'); } else if (e === 'Nochmal') await folge(null); }
  await hauptmenue();
}
los();
