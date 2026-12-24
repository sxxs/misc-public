// Plays whole episodes in a browser, about eight times as fast, and compares every typed line with the script.
// node werkzeug/spieltest.mjs [name of a run]     needs playwright (NODE_PATH may point to a global one)
import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import { execSync } from 'child_process';
import { lies } from '../js/skript.js'; import { weg } from './pruefen.mjs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const wurzel = fileURLToPath(new URL('..', import.meta.url)), skript = process.env.SKRIPT ?? wurzel + 'folgen/folge-1.txt', S = lies(fs.readFileSync(skript, 'utf8')), LETZTE = 'Verhör';
const ART = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
const server = http.createServer((q, a) => { const p = decodeURIComponent(q.url.split('?')[0]), f = p.endsWith('folge-1.txt') ? skript : path.join(wurzel, p === '/' ? 'index.html' : p); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': ART[path.extname(f)] ?? 'application/octet-stream' }); a.end(e ? '' : d); }); });
// answers: which flags to go for; everything else is the first or the last answer
const LAEUFE = { 'Büro, Treppe, Lüge': { frech: 0, merke: [] }, 'Garderobe, Aufzug, Wahrheit': { frech: 1, merke: ['mantel', 'aufzug', 'ehrlich'] }, 'Garderobe, Treppe, Lüge, viele Tippfehler': { frech: 0, merke: ['mantel'], fehler: 1 } };
const WEGWAHL = ['mantel', 'aufzug', 'ehrlich'];
const nimm = (liste, l) => { const w = liste.findIndex(x => WEGWAHL.includes(x.o.merke)); if (w >= 0) return l.merke.includes(liste[w].o.merke) ? w : w ? 0 : 1; return l.frech ? liste.length - 1 : 0; };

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
  const soll = [], wahl = []; const w = weg(S, liste => { const k = nimm(liste, l); wahl.push(liste[k].text); return k; }); soll.push(...w.tippt); const fehler = [], sag = t => fehler.push(t), t0 = Date.now();
  const c = await browser.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(); p.on('pageerror', e => sag('Skriptfehler: ' + e.message)); await p.addInitScript(bot, { wahl, fehler: l.fehler, letzte: LETZTE }); await p.goto(`http://localhost:${server.address().port}/?low`);
  let L; for (; ;) { await p.waitForTimeout(300); L = await p.evaluate(() => window.__lauf); if (L.ende || L.fehler.length) break; if (Date.now() - t0 > 150000) { sag('kommt nicht ans Ende, steht bei ' + L.stand); break; } } L.fehler.forEach(sag);
  const ist = fertige(L.zeilen, sag); soll.forEach((t, i) => { if (ist[i] !== t && !fehler.length) sag(`erwartet „${t}“, getippt „${ist[i]}“`); }); if (ist.length > soll.length) sag('zu viele Sätze: ' + ist.slice(soll.length)); const p2 = await p.evaluate(() => { const p = spiel.profil(); return { fertig: p.fertig, gesehen: p.gesehen }; }); if (L.ende && p2.fertig !== 1) sag('Folge nicht als fertig gespeichert'); await c.close();
  console.log(`${fehler.length ? 'FEHLER' : 'ok'}  ${titel}: ${ist.length} von ${soll.length} Sätzen ganz getippt, ${L.zeilen.filter(z => /Ente|Schauen Sie mal da/.test(z.text)).length} Enten, ${((Date.now() - t0) / 1000).toFixed(0)} s`); fehler.forEach(f => console.log('   ' + f)); return fehler.length;
}
/* a figure must not be seen at its old place before it slides in */
async function auftritte(browser) {
  const p = await browser.newPage(); await p.goto(`http://localhost:${server.address().port}/?low`); await p.waitForFunction('window.spiel');
  const falsch = await p.evaluate(() => { const B = spiel.B; B.setzOrt('saal'); return Object.keys(B.fig).filter(k => { B.auf(k, k === 'HELD' ? 2 : -2); return Math.abs(B.fig[k].g.position.x) < 7; }); }); await p.close();
  console.log(falsch.length ? 'FEHLER  Auftritt: blitzt am Ziel auf: ' + falsch : 'ok  Auftritt: alle Figuren kommen aus der Kulisse'); return falsch.length;
}
await new Promise(r => server.listen(0, r)); const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const E = await Promise.all([auftritte(browser), ...Object.entries(LAEUFE).filter(([t]) => !process.argv[2] || t.includes(process.argv[2])).map(([t, l]) => lauf(browser, t, l))]); await browser.close(); server.close(); process.exitCode = E.some(Boolean) ? 1 : 0;
