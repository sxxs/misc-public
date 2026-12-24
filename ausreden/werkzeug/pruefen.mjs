// Checks the script of every episode without a browser: node werkzeug/pruefen.mjs
import fs from 'fs';
import { lies, alleSaetze, kennung, merken, wahlWorte } from '../js/skript.js';
import { FOLGEN } from '../js/folgen.js';
import { STELLEN, ausschnitt } from '../js/stellen.js';
import { TAETER, REIHE, WER, WO2, REPARATUR, AUSSAGE } from '../js/faelle.js';
import { DING, WO, WEIL, WO3, WEIL3, THEMEN, extraSaetze } from '../js/texte.js';
export const OPTIONEN = new Set(['luecken', 'milde', 'ohne', 'gross', 'verkleidung', 'enthuellung', 'merke', 'frech']);
const pfad = p => new URL('../' + p, import.meta.url), text = p => fs.readFileSync(pfad(p), 'utf8');
/* Walks through an episode like folge.js does; waehler(liste, nr) returns the index of the answer. Returns every line the player has to type, in full. */
export function weg(szenen, waehler, akte = [], ab = null) { // akte: remembered from the episode before. ab: { szene, merk } as from the scene menu. ablauf: all lines and commands in the order they happen
  const M = [...ab?.merk ?? []], gruppen = wahlWorte(szenen), tippt = [], besucht = [], ablauf = []; let nr = 0; const hat = w => M.includes(w) || akte.includes(w), gilt = z => !z.wenn || (z.wenn[0] === '!' ? !hat(z.wenn.slice(1)) : hat(z.wenn));
  for (let i = ab ? szenen.findIndex(s => s.id === ab.szene) : 0; i < szenen.length; i++) {
    if (besucht.length > 50) throw Error('Endlosschleife: ' + besucht.slice(0, 8)); besucht.push(szenen[i].id); ablauf.push({ art: 'szene', id: szenen[i].id });
    for (const z of szenen[i].zeilen) {
      if (!gilt(z)) continue; if (z.art === 'regie' && z.b === 'merke') merken(M, z.a[0], gruppen.filter(g => g.includes(z.a[0]))); if (z.art === 'regie' && z.b === 'geh') { i = szenen.findIndex(s => s.id === z.a[0]) - 1; break; }
      const l = z.art === 'wahl' ? z.liste[waehler(z.liste, nr++)] : z; if (l !== z) merken(M, l.o.merke, [z.liste.map(x => x.o.merke).filter(Boolean)]); else if (l.o?.merke) merken(M, l.o.merke, []); ablauf.push(l === z ? z : { art: 'tippen', text: l.text, o: l.o }, ...(l.danach ?? [])); if (l.o) tippt.push(l.text); for (const d of l.danach ?? []) if (d.art === 'tippen') tippt.push(d.text);
    }
  } return { tippt, besucht, ablauf, merk: M };
}
/* Continuity. Whoever says the first must have heard, on every route, the second before it */
const VORHER = [[/^Mein Beileid/, /sein Enkel/], [/^Regal sieben. Sehr/, /abgegeben: eine Direktorin/], [/wirklich ein Nudelsieb/, /^Eigentlich ist das ein Nudelsieb/], [/^Das ist ein Helm für sehr kleine Könige!/, /^Das ist ein Helm für sehr kleine Könige\.$/], [/^Ich dachte, da steht/, /^Das ist eine sehr schüchterne Statue/], [/^Nein. Nichts/, /Das Nichts ist weg/], [/^Schon wieder einer zu viel/, /^Fünfundzwanzig/], [/wieder eine Zwei/, /eine Zwei in Mathe/], [/^Ach, die ist das/, /abgegeben: eine Direktorin/], [/nicht noch ein Mantel/, /^Hier hängen nur Mäntel|^Nein. Hier hängen/], [/^Zieh den Mantel aus/, /ein freier Mantel|so rumhängen|sogar wenden/], [/ist nett. Das habe ich gespeichert/, /^Das speichere ich/], [/so viele Schulden/, /^Der Kaiser hatte keine Kinder/], [/^Schon wieder so eine schlechte/, /noch nie gehört/], [/^Satz drei! Du hast/, /^Und Satz drei/], [/Enkel vom Kaiser/, /sein Enkel/], [/nur zugelaufen. Ich/, /mir nur zugelaufen/], [/^Man muss nur laut genug lügen/, /^Man muss nur laut genug lügen/]];
const EINMAL = [/So eine schlechte Ausrede habe ich ja noch nie/, /^Fünfundzwanzig/];
/* What the hero wears and holds. A scene must begin the way the one before ended, unless the script gives a reason (`umgezogen`) */
export function anschluss(ablauf, sag) {
  let an = 'aus', nase = false, szene = '', erste = true, gehoert = [];
  for (const z of ablauf) {
    if (z.art === 'szene') { szene = z.id; continue; }
    if (z.art === 'regie') {
      if (z.b === 'kostuem') { const k = z.a[0]; if (k !== an && !erste && z.a[1] !== 'umgezogen') sag(`Anschluss: Szene ${szene} zeigt „${k}“, vorher trug der Held „${an}“`); an = k; erste = false; if (k === 'aus') nase = false; }
      else if (z.b === 'muetze') an = an === 'mantel' ? 'mantelwache' : 'wache'; else if (z.b === 'klebt') nase = false;
      else if (z.b === 'nase') { const n = z.a[0] === 'an'; if (n !== nase && szene !== 'nase') sag(`Anschluss: Szene ${szene}: Nase ${n ? 'plötzlich in der Hand' : 'plötzlich weg'}`); nase = n; }
    } else if (z.text) {
      for (const [a, b] of VORHER) if (z.art === 'sag' && a.test(z.text) && !gehoert.some(t => b.test(t))) sag(`Anschluss: „${z.text}“ in ${szene}, aber „${b.source}“ kam auf diesem Weg nicht vor`);
      for (const e of EINMAL) if (z.art === 'sag' && e.test(z.text) && gehoert.some(t => e.test(t))) sag(`Anschluss: „${z.text}“ kommt zweimal vor`);
      gehoert.push(z.text); if (z.o?.verkleidung) an = 'statue'; if (z.o?.enthuellung) an = 'aus';
    }
  }
}
/* Who is on stage. Whoever speaks, types or is moved needs an entrance (@auf) since the last @ort and must not have left */
const BRAUCHT = { telefon: ['SCHACHT'], zeig: ['BRÖMMEL'], bart: ['HELD', 'BRÖMMEL'], kopf: ['STATUE'], schueler: ['STATUE'], hatschi: ['STATUE'], zaehlen: ['ZAHL'], anruf: ['HELD'], balken: ['HELD'], nummer: ['HELD'], muetze: ['HELD'] };
export function besetzung(ablauf, sag) {
  let da = new Set(), szene = ''; const fehlt = (wer, was) => { if (!da.has(wer)) sag(`Szene ${szene}: ${wer} ist nicht auf der Bühne: ${was}`); };
  for (const z of ablauf) {
    if (z.art === 'szene') szene = z.id; else if (z.art === 'sag') fehlt(z.wer, `„${z.text}“`); else if (z.art === 'tippen') fehlt('HELD', `„${z.text}“`);
    else if (z.b === 'ort') da = new Set(); else if (z.b === 'auf') da.add(z.a[0]); else if (z.b === 'ab') { fehlt(z.a[0], '@ab'); da.delete(z.a[0]); } else if (z.b === 'rueck') fehlt(z.a[0], '@rueck'); else for (const w of BRAUCHT[z.b] ?? []) fehlt(w, '@' + z.b);
  }
}
if (process.argv[1]?.endsWith('pruefen.mjs')) {
  const fehler = [], sag = (d, t) => fehler.push(d + ': ' + t), da = new Set(JSON.parse(text('stimmen/liste.json'))), folge = text('js/folge.js'), block = folge.slice(folge.indexOf('const regie = {'), folge.indexOf('async function ablenkung')), befehle = new Set(['geh', ...[...block.matchAll(/(?:^\s+|, )(?:async )?([a-zäöü]+)(?:: |\()/gm)].map(m => m[1])]);
  const buehne = text('js/buehne.js'), schuesse = new Set([...buehne.slice(buehne.indexOf('const SCHUSS'), buehne.indexOf('};', buehne.indexOf('const SCHUSS'))).matchAll(/(\w+): \[/g)].map(m => m[1])), ton = text('js/ton.js'), toene = new Set([...ton.slice(ton.indexOf('export const fx = {')).matchAll(/^  (\w+)\(.*\{/gm)].map(m => m[1])), figuren = new Set([...buehne.match(/const bau = \{(.*?)\}/)[1].matchAll(/([A-ZÄÖÜ]+)'?:/g)].map(m => m[1]));
  const frueher = new Set(), alleIds = new Set(); // answers of earlier episodes may only change what others say: the player's own lines must not depend on them
  for (const { datei: d, nr, kurz, wege, vorgabe } of FOLGEN) {
    const S = lies(text('folgen/' + d), w => sag(d, w)), ids = S.map(s => s.id), Z = S.flatMap(s => s.zeilen).flatMap(z => z.art === 'wahl' ? [z, ...z.liste.flatMap(l => l.danach)] : [z]), tipp = Z.flatMap(z => z.art === 'wahl' ? z.liste : z.art === 'tippen' ? [z] : []);
    if (new Set(ids).size < ids.length) sag(d, 'Szene doppelt'); const gemerkt = new Set(tipp.map(t => t.o.merke).filter(Boolean));
    for (const t of tipp) { for (const k in t.o) if (!OPTIONEN.has(k)) sag(d, `unbekannte Option „${k}“ bei „${t.text}“ (ein Satz darf nie vorzeitig enden)`); const x = t.text.replaceAll('{NAME}', '').match(/[^A-Za-zÄÖÜäöüß0-9 .,;:!?'"()\-]/); if (x) sag(d, `„${x[0]}“ in „${t.text}“ lässt sich nicht einfach tippen`); }
    for (const z of Z) {
      if (z.art === 'wahl') { const a = z.liste.map(l => l.text[0].toLowerCase()); if (z.liste.length < 2) sag(d, `nur eine Antwort: „${z.liste[0].text}“`); if (new Set(a).size < a.length) sag(d, `gleicher Anfangsbuchstabe: ${z.liste.map(l => l.text).join(' / ')}`); }
      if (z.art === 'regie') { if (!befehle.has(z.b)) sag(d, `Zeile ${z.nr + 1}: unbekannter Befehl @${z.b}`); if (z.b === 'schuss' && !schuesse.has(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Einstellung ${z.a[0]} gibt es nicht`); if (z.b === 'ton' && !toene.has(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Ton ${z.a[0]} gibt es nicht`); if (['auf', 'ab', 'rueck'].includes(z.b) && !figuren.has(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Figur ${z.a[0]} gibt es nicht`); if (z.b === 'geh' && !ids.includes(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Szene ${z.a[0]} gibt es nicht`); }
      const w = z.wenn?.replace('!', ''); if (w && !gemerkt.has(w) && !(frueher.has(w) && (z.art === 'sag' || ['kostuem', 'rucksack'].includes(z.b)))) sag(d, `Zeile ${z.nr + 1}: [${z.wenn}] wird nirgends gesetzt`);
    }
    for (const s of alleSaetze(S)) if (!da.has(kennung(s.wer, s.text)) || !fs.existsSync(pfad(`stimmen/${kennung(s.wer, s.text)}.mp3`))) sag(d, `keine Aufnahme: ${s.wer}: ${s.text}`);
    gemerkt.forEach(w => frueher.add(w)); for (const k of [...Object.keys(kurz), ...wege.map(w => w[0]).filter(w => !w.startsWith('ende-'))]) if (!ids.includes(k)) sag(d, `folgen.js nennt die Szene ${k}, die es nicht gibt`); for (const w of vorgabe) if (!gemerkt.has(w)) sag(d, `folgen.js gibt ${w} vor, das nie gesetzt wird`); const kb = Object.values(kurz).map(x => x[0]); if (new Set([...kb, 'Z']).size <= kb.length) sag(d, 'gleiche Anfangsbuchstaben im Szenenmenü');
    for (const i of ids) { if (alleIds.has(i)) sag(d, `Szene ${i} gibt es schon in einer anderen Folge`); alleIds.add(i); }
    for (const s of STELLEN.filter(s => ids.includes(s[2]))) try { ausschnitt(S, s); } catch (e) { sag(d, e.message); }
    // entering by the scene menu: the presets must not answer one question twice, and every scene must play to the end with everybody in place
    const gruppen = wahlWorte(S), buehnenfehler = new Set(); for (const g of gruppen) if (g.filter(w => vorgabe.includes(w)).length > 1) sag(d, `folgen.js gibt zwei Antworten derselben Frage vor: ${g}`);
    for (const i of Object.keys(kurz).filter(i => ids.includes(i))) for (let k = 0; k < 200; k++) { const w = weg(S, l => Math.random() * l.length | 0, [], { szene: i, merk: [...vorgabe] }); besetzung(w.ablauf, t => buehnenfehler.add(t)); for (const g of gruppen) if (g.filter(x => w.merk.includes(x)).length > 1) buehnenfehler.add(`Einstieg bei ${i}: zwei Antworten derselben Frage gemerkt: ${g}`); if (w.besucht.at(-1) !== ids.at(-1)) buehnenfehler.add(`Einstieg bei ${i} endet in ${w.besucht.at(-1)}`); } buehnenfehler.forEach(t => sag(d, t));
    const erreicht = new Set(); let n = 0; for (let k = 0; k < 4000; k++) { const w = weg(S, l => Math.random() * l.length | 0); n = Math.max(n, w.tippt.length); w.besucht.forEach(b => erreicht.add(b)); if (w.besucht.at(-1) !== ids.at(-1)) { sag(d, 'ein Weg endet in ' + w.besucht.at(-1)); break; } } for (const i of ids) if (!erreicht.has(i)) sag(d, `Szene ${i} ist nie erreichbar`);
    console.log(`${d}: ${S.length} Szenen, ${tipp.length} Sätze zum Tippen, längster Weg ${n}`);
  }
  for (const s of extraSaetze()) if (!da.has(kennung(s.wer, s.text)) || !fs.existsSync(pfad(`stimmen/${kennung(s.wer, s.text)}.mp3`))) sag('Verhör', `keine Aufnahme: ${s.wer}: ${s.text}`);
  for (const t of TAETER) for (const k of ['a1', 'a2', 'az']) { const [a, b] = t[k]; if (a[0] === b[0]) sag('Verhör', `gleicher Anfangsbuchstabe: ${a} / ${b}`); if (b.length <= a.length) sag('Verhör', `die freche Antwort ist nicht länger: ${b}`); }
  for (const w of REIHE) if (TAETER.filter(t => t.wer === w).length < 3) sag('Verhör', `zu wenige Schuldige bei ${w}`);
  for (const t of [...TAETER.flatMap(t => [t.n, ...t.a1, ...t.a2, ...t.az]), ...DING.flat(), ...WO, ...WEIL, ...WO3, ...WEIL3, ...THEMEN.flatMap(t => t.a), ...WER, ...WO2, ...Object.values(REPARATUR), AUSSAGE]) { const x = t.replace(/\{.\}/g, '').match(/[^A-Za-zÄÖÜäöüß0-9 .,;:!?'"()\-]/); if (x) sag('Verhör', `„${x[0]}“ in „${t}“ lässt sich nicht einfach tippen`); }
  // all episodes in a row, with every combination of remembered answers that chance finds in 6000 evenings
  const teile = FOLGEN.map(f => lies(text('folgen/' + f.datei), () => { })), gemeldet = new Set(), wege = new Set(); for (let k = 0; k < 6000; k++) { let akte = [], alles = []; for (const S of teile) { const w = weg(S, l => Math.random() * l.length | 0, akte); alles.push(...w.ablauf); akte = [...akte, ...w.merk]; wege.add(w.merk.join()); } anschluss(alles, t => gemeldet.add(t)); besetzung(alles, t => gemeldet.add(t)); } gemeldet.forEach(t => sag('Folgen', t)); console.log(`Anschlüsse: ${wege.size} verschiedene Wege geprüft`);
  for (const [a] of VORHER) if (!teile.flatMap(alleSaetze).some(z => a.test(z.text))) sag('pruefen.mjs', `Anschlussregel ohne Satz: ${a.source}`);
  for (const s of STELLEN) if (!alleIds.has(s[2])) sag('stellen.js', `Szene ${s[2]} gibt es nicht`);
  console.log(fehler.length ? 'FEHLER\n' + fehler.join('\n') : 'alles in Ordnung'); process.exitCode = fehler.length ? 1 : 0;
}
