// Plays whole episodes in a browser, about eight times as fast, and compares every typed line with the script.
// node werkzeug/spieltest.mjs [part of the name of a run, e.g. "Folge 2"]     needs playwright (NODE_PATH may point to a global one)
import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import { execSync } from 'child_process';
import { lies } from '../js/skript.js'; import { weg } from './pruefen.mjs'; import { FOLGEN } from '../js/folgen.js';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const wurzel = fileURLToPath(new URL('..', import.meta.url)), ERSATZ = process.env.SKRIPT, LETZTE = 'Verhör'; // SKRIPT=<path>/folge-1.txt plays another version of that script
const datei = d => ERSATZ && path.basename(ERSATZ) === d ? ERSATZ : wurzel + 'folgen/' + d, SKRIPTE = Object.fromEntries(FOLGEN.map(f => [f.nr, lies(fs.readFileSync(datei(f.datei), 'utf8'))]));
const ART = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
const server = http.createServer((q, a) => { const p = decodeURIComponent(q.url.split('?')[0]), f = p.startsWith('/folgen/') ? datei(path.basename(p)) : path.join(wurzel, p === '/' ? 'index.html' : p); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': ART[path.extname(f)] ?? 'application/octet-stream' }); a.end(e ? '' : d); }); });
// answers: which flags to go for; everything else is the first or the last answer
const LAEUFE = { 'Folge 1: Büro, Treppe, Lüge': { frech: 0, merke: [] }, 'Folge 1: Garderobe, Aufzug, Wahrheit': { frech: 1, merke: ['mantel', 'aufzug', 'ehrlich'] }, 'Folge 1: Garderobe, Treppe, Lüge, viele Tippfehler': { frech: 0, merke: ['mantel'], fehler: 1 },
  'Folge 2: Bus, Klasse': { folge: 2, frech: 0, merke: ['koenig', 'schuechtern', 'bus', 'klasse'] }, 'Folge 2: Fundbüro, Museum': { folge: 2, frech: 1, merke: ['sieb', 'nichts', 'fund', 'museum'], akte: ['nett', 'enkel'] }, 'Folge 2: Bus, Wechsel, viele Tippfehler': { folge: 2, frech: 0, merke: ['sieb', 'schuechtern', 'bus', 'wechsel'], fehler: 1 } };
const WEGWAHL = ['mantel', 'aufzug', 'ehrlich', 'koenig', 'sieb', 'schuechtern', 'nichts', 'bus', 'fund', 'klasse', 'museum', 'wechsel'];
const nimm = (liste, l) => { const ja = liste.findIndex(x => l.merke.includes(x.o.merke)); if (ja >= 0) return ja; const nein = liste.findIndex(x => !WEGWAHL.includes(x.o.merke)); if (liste.some(x => WEGWAHL.includes(x.o.merke))) return nein; return l.frech ? liste.length - 1 : 0; };

function bot({ wahl, fehler, letzte }) { // runs inside the page
  const K = 8, uhr = performance.now.bind(performance), st = setTimeout; performance.now = () => uhr() * K; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / K, ...a);
  const L = window.__lauf = { zeilen: [], enten: 0, ende: false, fehler: [], stand: '' }; let cur = null, wartet = 0, n = 0, falsch = 0, name = 0, anim = 0;
  const druck = k => dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true })), zu = () => { if (cur) L.zeilen.push(cur); cur = null; };
  setInterval(() => {
    const s = window.spiel?.status; if (!s) { if (++wartet % 40 === 0) druck(' '); return; } L.stand = JSON.stringify([s.erwartet, s.text]);
    if (Array.isArray(s.erwartet)) { zu(); if (s.text.includes(letzte)) { L.ende = true; return; } const t = wahl[n++]; if (!s.text.includes(t)) { L.fehler.push(`Auswahl ${s.text.join(' / ')} statt „${t}“`); n = -1e9; return; } cur = { text: t, da: t[0] }; druck(t[0]); return; }
    // an animated transform or opacity inside a strip gives the letter a layer of its own: text went missing in the browser
    if (++anim % 10 === 0 && !L.fehler.length) for (const a of document.getAnimations()) { const z = a.effect?.target; if (z?.parentElement?.closest('.streifen') && a.effect.getKeyframes().some(k => 'transform' in k || 'opacity' in k)) { L.fehler.push('Animation im Streifen erzeugt eigene Ebene: ' + a.animationName); break; } }
    if (s.erwartet === 'NAME') { if (name < 5) druck('Pauli'[name++]); else if (name++ === 5) druck('Enter'); return; }
    if (typeof s.erwartet === 'string') { if (!cur || cur.text !== s.text) { zu(); cur = { text: s.text, da: '' }; } if (fehler && s.erwartet !== '#' && falsch < 3 && cur.da.length > 2 && cur.da.length % 2 === 0) { falsch++; druck('#'); return; } falsch = 0; cur.da += s.erwartet; druck(s.erwartet); if (s.erwartet === null || typeof s.erwartet !== 'string') zu(); return; }
    zu(); if (s.weiter || !document.querySelector('#vorhang').classList.contains('auf')) druck(' ');
  }, 12);
}
/* joins a line that was interrupted by the duck; returns the texts as the player finished them */
function fertige(zeilen, sag) {
  const aus = []; for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i]; if (z.da === z.text) { aus.push(z.text); continue; } const ente = zeilen[i + 1], rest = zeilen[i + 2];
    if (ente && /Ente|Schauen Sie mal da/.test(ente.text) && ente.da === ente.text && rest && z.text.endsWith(rest.text) && z.text.length - rest.text.length <= z.da.length) { i += 1; if (rest.text === z.text) continue; if (rest.da === rest.text) { aus.push(z.text); i++; } else sag(`nach der Ente abgebrochen: „${z.text}“ bei „${rest.da}“`); } else sag(`Satz endet zu früh: „${z.text}“ nach „${z.da}“`);
  } return aus;
}
async function lauf(browser, titel, l) {
  const F = l.folge ?? 1, soll = [], wahl = []; const w = weg(SKRIPTE[F], liste => { const k = nimm(liste, l); wahl.push(liste[k].text); return k; }); soll.push(...w.tippt); const fehler = [], sag = t => fehler.push(t), t0 = Date.now();
  const c = await browser.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(); p.on('pageerror', e => sag('Skriptfehler: ' + e.message)); if (F > 1) await p.addInitScript(x => { if (!localStorage.getItem('ausreden:v1')) localStorage.setItem('ausreden:v1', x); }, JSON.stringify({ wer: 'PAULI', profile: { PAULI: { iv: [], griffe: {}, wahl: [], gesehen: [], merk: [], tage: {}, zeichen: 0, best: 0, fertig: 1, akte: l.akte ?? [] } } })); await p.addInitScript(bot, { wahl, fehler: l.fehler, letzte: LETZTE }); await p.goto(`http://localhost:${server.address().port}/?low&folge=${F}`);
  let L; for (; ;) { await p.waitForTimeout(300); L = await p.evaluate(() => window.__lauf); if (L.ende || L.fehler.length) break; if (Date.now() - t0 > 150000) { sag('kommt nicht ans Ende, steht bei ' + L.stand); break; } } L.fehler.forEach(sag);
  const ist = fertige(L.zeilen, sag); soll.forEach((t, i) => { if (ist[i] !== t && !fehler.length) sag(`erwartet „${t}“, getippt „${ist[i]}“`); }); if (ist.length > soll.length) sag('zu viele Sätze: ' + ist.slice(soll.length)); const p2 = await p.evaluate(() => { const p = spiel.profil(); return { 1: p.fertig, 2: p.fertig2, szene: p.szene }; }); if (L.ende && p2[F] !== 1 || p2.szene) sag('Folge nicht als fertig gespeichert'); await c.close();
  console.log(`${fehler.length ? 'FEHLER' : 'ok'}  ${titel}: ${ist.length} von ${soll.length} Sätzen ganz getippt, ${L.zeilen.filter(z => /Ente|Schauen Sie mal da/.test(z.text)).length} Enten, ${((Date.now() - t0) / 1000).toFixed(0)} s`); fehler.forEach(f => console.log('   ' + f)); return fehler.length;
}
/* a figure must not be seen at its old place before it slides in */
async function auftritte(browser) {
  const p = await browser.newPage(); await p.goto(`http://localhost:${server.address().port}/?low`); await p.waitForFunction('window.spiel');
  const falsch = await p.evaluate(() => { const B = spiel.B; B.setzOrt('saal'); return Object.keys(B.fig).filter(k => { B.auf(k, k === 'HELD' ? 2 : -2); return Math.abs(B.fig[k].g.position.x) < 7; }); }); await p.close();
  console.log(falsch.length ? 'FEHLER  Auftritt: blitzt am Ziel auf: ' + falsch : 'ok  Auftritt: alle Figuren kommen aus der Kulisse'); return falsch.length;
}
/* the exhibition about the player: every exhibit must be drawn, an excuse accepted and filed */
async function schau(browser) {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } }), fehler = []; p.on('pageerror', e => fehler.push('Skriptfehler: ' + e.message)); await p.addInitScript(() => {
    const K = 6, uhr = performance.now.bind(performance), st = setTimeout; performance.now = () => uhr() * K; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / K, ...a); const d = new Date(), h = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    localStorage.setItem('ausreden:v1', JSON.stringify({ wer: 'PAULI', profile: { PAULI: { iv: [], griffe: {}, wahl: [], merk: [], gesehen: [], zeichen: 900, fertig: 1, best: 0, tage: { [h]: { z: 900, f: 40, n: 890, ms: 260000, s: 30, e: 3, g: 1, b: { e: 150, n: 90, i: 70, t: 50 }, bf: { t: 5, z: 3 }, v: { tr: 4 }, w: { 'zuständig': 3 } } } } } })); });
  await p.goto(`http://localhost:${server.address().port}/?low`); const klick = t => p.locator('.streifen.menue', { hasText: t }).first().click({ timeout: 20000 }), da = [];
  try {
    await klick('Rückblick'); await klick('Jahr'); for (let i = 0; i < 40 && !await p.$('.plakat + *, .streifen.menue:not(.fertig)') || i < 3; i++) { await p.waitForTimeout(250); const t = await p.evaluate(() => document.querySelector('.exponat h2')?.textContent); if (t && !da.includes(t)) da.push(t); await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }))); }
    const taste = k => p.evaluate(k => dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true })), k), soll = () => p.evaluate(() => spiel.status.erwartet); const stand = () => p.evaluate(() => { const { tage, griffe, iv, quote, zeichen } = spiel.profil(); return JSON.stringify({ tage, griffe, iv, quote, zeichen }); }), vorher = await stand(); await taste((await soll())[0]); let text = ''; for (let i = 0; i < 90; i++) { const e = await soll(); if (typeof e !== 'string') { if (text) break; await p.waitForTimeout(50); continue; } if ([3, 6].includes(i)) { await taste('#'); if (!(await p.evaluate(() => document.querySelector('.protokoll')?.textContent)).startsWith('Protokoll: ')) fehler.push('kein Kommentar beim Vertippen'); } text += e; await taste(e); }
    await p.waitForSelector('.bescheid .stempel2', { timeout: 20000 }); if (await p.evaluate(() => spiel.profil().recht?.length) !== 1) fehler.push('Ausrede nicht in der Akte'); if (await stand() !== vorher) fehler.push('Ausrede wurde mitgezählt'); const [rot, wort] = await p.evaluate(() => [document.querySelectorAll('.bescheid .falsch').length, spiel.profil().recht[0].w]); if (rot !== 2 || wort?.split('#').length !== 3) fehler.push(`Ausrede nicht wörtlich: ${rot} rot, ${wort}`); if (da.length !== 8) fehler.push(`nur ${da.length} von 8 Exponaten: ${da}`);
  } catch (e) { fehler.push(e.message.split('\n')[0]); } await p.close(); console.log(fehler.length ? 'FEHLER  Ausstellung: ' + fehler.join('; ') : 'ok  Ausstellung: 8 Exponate, Ausrede in der Akte'); return fehler.length;
}
/* the collection: with every condition met all cloths must come off, typed, the last one included; with nothing done every cloth has a hint */
async function sammlung(browser) {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } }), fehler = []; p.on('pageerror', e => fehler.push('Skriptfehler: ' + e.message)); await p.addInitScript(() => {
    const K = 6, uhr = performance.now.bind(performance), st = setTimeout; performance.now = () => uhr() * K; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / K, ...a);
    const leer = { iv: [], griffe: {}, wahl: [], merk: [], gesehen: [], zeichen: 0, fertig: 0, best: 0, tage: {} };
    localStorage.setItem('ausreden:v1', JSON.stringify({ wer: 'PAULI', profile: { PAULI: { ...leer, iv: Array(120).fill(260), erst: 420, gesehen: ['nase', 'garderobe', 'buero', 'keller', 'aufzug', 'luege', 'ende-ehrlich', 'ende-luege', 'morgen', 'fuehrung', 'bus', 'fund', 'finale', 'schule', 'bleibt', 'wechsel', 'anruf'], fertig: 1, fertig2: 1, best: 9, recht: [{ a: 'immer', w: 'Schob immer.' }, { a: 'katze' }, { a: 'wach' }], tage: Object.fromEntries([1, 2, 3, 4, 5].map(i => [`2020-01-0${i}`, { z: 800, f: 20, n: 0, ms: 0, s: 20, e: 2, g: 0, b: { e: 130 }, bf: {}, v: {}, w: {} }])) }, MILA: { ...leer, tage: { '2020-01-01': { z: 9, f: 0, n: 0, ms: 0, s: 0, e: 0, g: 0, b: {}, bf: {}, v: {}, w: {} } } } } })); });
  await p.goto(`http://localhost:${server.address().port}/?low`); const klick = t => p.locator('.streifen.menue', { hasText: t }).first().click({ timeout: 20000 });
  try {
    await p.waitForFunction(() => Array.isArray(window.spiel?.status.erwartet), null, { timeout: 20000 }); // a menu item is typed to its end, the first letter alone is not enough
    let wort = ''; for (const c of 'Rückblick') { if (wort && await p.evaluate(() => spiel.status.erwartet) !== c) { fehler.push(`Menüpunkt endet nach „${wort}“`); break; } wort += c; await p.evaluate(k => dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true })), c); await p.waitForTimeout(30); }
    await klick('Sammlung'); const ende = Date.now() + 60000; // types whatever is asked for, a space moves on
    while (!await p.$('.saal') && Date.now() < ende) { await p.evaluate(() => { const e = spiel.status.erwartet; dispatchEvent(new KeyboardEvent('keydown', { key: Array.isArray(e) ? e[0] : e ?? ' ', cancelable: true })); }); await p.waitForTimeout(15); }
    const n = await p.evaluate(() => [Object.keys(spiel.profil().depot).length, document.querySelectorAll('.haken').length, document.querySelectorAll('.haken .tuch').length]); if (n.join() !== '15,15,0') fehler.push(`enthüllt, gezeigt, noch zugedeckt: ${n}`);
    const leer = await p.evaluate(async () => { const S = await import('./js/sammlung.js'), z = S.zustand({ iv: [], fertig: 0 }); return [S.neue(z).length, S.STUECKE.filter(x => !(x.hinweis(z)?.length > 20)).map(x => x.id).join()]; }); if (leer.join() !== '0,') fehler.push(`ohne Spielstand: ${leer}`);
  } catch (e) { fehler.push(e.message.split('\n')[0]); } await p.close(); console.log(fehler.length ? 'FEHLER  Sammlung: ' + fehler.join('; ') : 'ok  Sammlung: 15 Tücher gefallen, jedes hat vorher einen Hinweis'); return fehler.length;
}
await new Promise(r => server.listen(0, r)); const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const offen = [() => auftritte(browser), () => schau(browser), () => sammlung(browser), ...Object.entries(LAEUFE).filter(([t]) => !process.argv[2] || t.includes(process.argv[2])).map(([t, l]) => () => lauf(browser, t, l))], E = []; await Promise.all([0, 1, 2, 3].map(async () => { while (offen.length) E.push(await offen.shift()()); })); await browser.close(); server.close(); process.exitCode = E.some(Boolean) ? 1 : 0;
