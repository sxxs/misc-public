// Checks the script of every episode without a browser: node werkzeug/pruefen.mjs
import fs from 'fs';
import { lies, alleSaetze, kennung } from '../js/skript.js';
import { FOLGEN } from '../js/folgen.js';
import { STELLEN, ausschnitt } from '../js/stellen.js';
import { TAETER, REIHE, WER, WO2, REPARATUR, AUSSAGE } from '../js/faelle.js';
import { DING, WO, WEIL, THEMEN, extraSaetze } from '../js/texte.js';
export const OPTIONEN = new Set(['luecken', 'milde', 'ohne', 'gross', 'verkleidung', 'enthuellung', 'merke', 'frech']);
const pfad = p => new URL('../' + p, import.meta.url), text = p => fs.readFileSync(pfad(p), 'utf8');
/* Walks through an episode like folge.js does; waehler(liste, nr) returns the index of the answer. Returns every line the player has to type, in full. */
export function weg(szenen, waehler) {
  const M = new Set(), tippt = [], besucht = []; let nr = 0; const gilt = z => !z.wenn || (z.wenn[0] === '!' ? !M.has(z.wenn.slice(1)) : M.has(z.wenn));
  for (let i = 0; i < szenen.length; i++) {
    if (besucht.length > 50) throw Error('Endlosschleife: ' + besucht.slice(0, 8)); besucht.push(szenen[i].id);
    for (const z of szenen[i].zeilen) {
      if (!gilt(z)) continue; if (z.art === 'regie' && z.b === 'geh') { i = szenen.findIndex(s => s.id === z.a[0]) - 1; break; }
      const l = z.art === 'wahl' ? z.liste[waehler(z.liste, nr++)] : z; if (l.o?.merke) M.add(l.o.merke); if (l.o) tippt.push(l.text); for (const d of l.danach ?? []) if (d.art === 'tippen') tippt.push(d.text);
    }
  } return { tippt, besucht, merk: [...M] };
}
if (process.argv[1]?.endsWith('pruefen.mjs')) {
  const fehler = [], sag = (d, t) => fehler.push(d + ': ' + t), da = new Set(JSON.parse(text('stimmen/liste.json'))), folge = text('js/folge.js'), block = folge.slice(folge.indexOf('const regie = {'), folge.indexOf('async function ablenkung')), befehle = new Set(['geh', ...[...block.matchAll(/(?:^\s+|, )(?:async )?([a-zäöü]+)(?:: |\()/gm)].map(m => m[1])]);
  const frueher = new Set(), alleIds = new Set(); // answers of earlier episodes may only change what others say: the player's own lines must not depend on them
  for (const { datei: d, nr, kurz, wege, vorgabe } of FOLGEN) {
    const S = lies(text('folgen/' + d), w => sag(d, w)), ids = S.map(s => s.id), Z = S.flatMap(s => s.zeilen).flatMap(z => z.art === 'wahl' ? [z, ...z.liste.flatMap(l => l.danach)] : [z]), tipp = Z.flatMap(z => z.art === 'wahl' ? z.liste : z.art === 'tippen' ? [z] : []);
    if (new Set(ids).size < ids.length) sag(d, 'Szene doppelt'); const gemerkt = new Set(tipp.map(t => t.o.merke).filter(Boolean));
    for (const t of tipp) { for (const k in t.o) if (!OPTIONEN.has(k)) sag(d, `unbekannte Option „${k}“ bei „${t.text}“ (ein Satz darf nie vorzeitig enden)`); const x = t.text.replaceAll('{NAME}', '').match(/[^A-Za-zÄÖÜäöüß0-9 .,;:!?'"()\-]/); if (x) sag(d, `„${x[0]}“ in „${t.text}“ lässt sich nicht einfach tippen`); }
    for (const z of Z) {
      if (z.art === 'wahl') { const a = z.liste.map(l => l.text[0].toLowerCase()); if (z.liste.length < 2) sag(d, `nur eine Antwort: „${z.liste[0].text}“`); if (new Set(a).size < a.length) sag(d, `gleicher Anfangsbuchstabe: ${z.liste.map(l => l.text).join(' / ')}`); }
      if (z.art === 'regie') { if (!befehle.has(z.b)) sag(d, `Zeile ${z.nr + 1}: unbekannter Befehl @${z.b}`); if (z.b === 'geh' && !ids.includes(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Szene ${z.a[0]} gibt es nicht`); }
      const w = z.wenn?.replace('!', ''); if (w && !gemerkt.has(w) && !(frueher.has(w) && z.art === 'sag')) sag(d, `Zeile ${z.nr + 1}: [${z.wenn}] wird nirgends gesetzt`);
    }
    for (const s of alleSaetze(S)) if (!da.has(kennung(s.wer, s.text)) || !fs.existsSync(pfad(`stimmen/${kennung(s.wer, s.text)}.mp3`))) sag(d, `keine Aufnahme: ${s.wer}: ${s.text}`);
    gemerkt.forEach(w => frueher.add(w)); for (const k of [...Object.keys(kurz), ...wege.map(w => w[0]).filter(w => !w.startsWith('ende-'))]) if (!ids.includes(k)) sag(d, `folgen.js nennt die Szene ${k}, die es nicht gibt`); for (const w of vorgabe) if (!gemerkt.has(w)) sag(d, `folgen.js gibt ${w} vor, das nie gesetzt wird`); const kb = Object.values(kurz).map(x => x[0]); if (new Set([...kb, 'Z']).size <= kb.length) sag(d, 'gleiche Anfangsbuchstaben im Szenenmenü');
    for (const i of ids) { if (alleIds.has(i)) sag(d, `Szene ${i} gibt es schon in einer anderen Folge`); alleIds.add(i); }
    for (const s of STELLEN.filter(s => ids.includes(s[2]))) try { ausschnitt(S, s); } catch (e) { sag(d, e.message); }
    const erreicht = new Set(); let n = 0; for (let k = 0; k < 4000; k++) { const w = weg(S, l => Math.random() * l.length | 0); n = Math.max(n, w.tippt.length); w.besucht.forEach(b => erreicht.add(b)); if (w.besucht.at(-1) !== ids.at(-1)) { sag(d, 'ein Weg endet in ' + w.besucht.at(-1)); break; } } for (const i of ids) if (!erreicht.has(i)) sag(d, `Szene ${i} ist nie erreichbar`);
    console.log(`${d}: ${S.length} Szenen, ${tipp.length} Sätze zum Tippen, längster Weg ${n}`);
  }
  for (const s of extraSaetze()) if (!da.has(kennung(s.wer, s.text)) || !fs.existsSync(pfad(`stimmen/${kennung(s.wer, s.text)}.mp3`))) sag('Verhör', `keine Aufnahme: ${s.wer}: ${s.text}`);
  for (const t of TAETER) for (const k of ['a1', 'a2', 'az']) { const [a, b] = t[k]; if (a[0] === b[0]) sag('Verhör', `gleicher Anfangsbuchstabe: ${a} / ${b}`); if (b.length <= a.length) sag('Verhör', `die freche Antwort ist nicht länger: ${b}`); }
  for (const w of REIHE) if (TAETER.filter(t => t.wer === w).length < 3) sag('Verhör', `zu wenige Schuldige bei ${w}`);
  for (const t of [...TAETER.flatMap(t => [t.n, ...t.a1, ...t.a2, ...t.az]), ...DING.flat(), ...WO, ...WEIL, ...THEMEN.flatMap(t => t.a), ...WER, ...WO2, ...Object.values(REPARATUR), AUSSAGE]) { const x = t.replace(/\{.\}/g, '').match(/[^A-Za-zÄÖÜäöüß0-9 .,;:!?'"()\-]/); if (x) sag('Verhör', `„${x[0]}“ in „${t}“ lässt sich nicht einfach tippen`); }
  for (const s of STELLEN) if (!alleIds.has(s[2])) sag('stellen.js', `Szene ${s[2]} gibt es nicht`);
  console.log(fehler.length ? 'FEHLER\n' + fehler.join('\n') : 'alles in Ordnung'); process.exitCode = fehler.length ? 1 : 0;
}
