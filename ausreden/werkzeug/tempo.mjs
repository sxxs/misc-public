// How far do different players get in the interrogation? Plays it many times without a browser, with the pressure formula of tippen.js: node werkzeug/tempo.mjs [runs]
// Run it before changing `druck`, `OFFEN`, noses or ranks in faelle.js.
import fs from 'fs';
import { TAETER, REIHE, WER, AUSSAGE, REPARATUR, druck, OFFEN, rang, abzug } from '../js/faelle.js';
import { WO, WO3, WO4, WEIL, WEIL3, ORT, koeder, THEMEN, FRECH, punkt } from '../js/texte.js';
import { profil, takt, merkAnschlag, merkTaste, gastModus } from '../js/speicher.js';
const quelle = fs.readFileSync(new URL('../js/tippen.js', import.meta.url), 'utf8'), stueck = (a, b) => { const i = quelle.indexOf(a), e = quelle.indexOf(b, i); if (i < 0 || e < 0) throw Error('tippen.js hat sich geändert: ' + a); return quelle.slice(i, e).replaceAll('export ', ''); };
const { finde, gewicht, nervoes } = new Function(stueck('export const GRIFFE', 'const FARBE') + stueck('export function finde', 'let ziel') + stueck('const gewicht', 'const FEST') + 'return { finde, gewicht, nervoes };')();
/* takt: median of an easy key in ms; streu: spread; sucht: chance to look for a key; fehler: typos per key; liest: right answers in a check with the open file / from memory; frech: share of bold answers; wahl: 'kurz' always takes the shorter sentence; blick: reads on after the first letter, ms */
export const SPIELER = {
  'immer der kürzere Satz': { takt: 330, streu: .45, sucht: .01, fehler: .05, frech: 0, wahl: 'kurz', blick: 300 },
  'rät': { takt: 300, streu: .45, sucht: .01, fehler: .05, liest: [.5, .5], frech: .5, blick: 300 },
  'liest, tippt langsam (70)': { takt: 570, streu: .5, sucht: .03, fehler: .04, liest: [.97, .88], frech: .4, blick: 500 },
  'liest, tippt langsam, vergisst': { takt: 570, streu: .5, sucht: .03, fehler: .05, liest: [.92, .75], frech: .4, blick: 700 },
  'schnell und schlampig': { takt: 190, streu: .45, sucht: .008, fehler: .1, liest: [.75, .65], frech: .7, blick: 250 },
  'geübt und aufmerksam': { takt: 230, streu: .4, sucht: .005, fehler: .03, liest: [.98, .93], frech: .8, blick: 250 },
  'sehr gut': { takt: 150, streu: .33, sucht: .002, fehler: .02, liest: [.99, .97], frech: 1, blick: 150 }
};
const r = Math.random, eins = a => a[r() * a.length | 0], norm = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const spanne = (s, c, vor) => s.takt * Math.exp(s.streu * norm()) * (gewicht(c) > 1 ? 1.2 + .4 * gewicht(c) : 1) * (c !== c.toLowerCase() ? 1.5 : 1) * (vor === ' ' ? 1.25 : 1) * (r() < s.sucht ? 4 : 1);
/* one sentence; the clock starts with the first letter. Returns { ok, ms } */
export function satz(s, text, D, uhr = true) {
  const m = takt(), umfang = [...text].reduce((n, c) => n + gewicht(c), 0), G = finde(text), zeit = [0], sauber = [true]; let sus = 0, t = 0, heiss = false;
  const lauf = (ms, c) => { const grenze = Math.max(700, (/[\d!?:()"/\-@]/.test(c) ? 6 : 3) * m); t += ms; sus += ms / 1000 / (umfang * m / 1000 * D) + Math.max(0, ms - grenze) / 1000 * nervoes(m); return uhr && sus >= 1; };
  for (let i = 1; i < text.length; i++) {
    let ms = spanne(s, text[i], text[i - 1]) + (i === 1 ? s.blick : 0); sauber[i] = true;
    if (r() < s.fehler) { if (lauf(ms, text[i])) return { ok: false, ms: t }; sauber[i] = false; if (merkTaste(true)) { heiss = true; sus += .2; } else sus += .05; ms = spanne(s, text[i], '') * 1.3; } else merkAnschlag(ms);
    if (lauf(ms, text[i])) return { ok: false, ms: t }; if (sauber[i]) merkTaste(false); zeit[i] = t; sus = Math.max(0, sus - .012);
    const g = G.find(q => q.e === i + 1); if (g && sauber.slice(g.a, g.e).every(Boolean) && t - zeit[g.a] <= Math.max(m * 1.02, 95) * (g.g.length - 1)) sus = Math.max(0, sus - .12);
  } return { ok: true, ms: t };
}
export function spiel(s, bis = 60) { // returns { faelle: finished cases, punkte, minuten, tempo: noses lost to the clock, biss: contradictions }
  gastModus(); profil().iv = Array(60).fill(Math.min(1100, s.takt * 1.1)); const E = { faelle: 0, punkte: 0, ms: 0, tempo: 0, biss: 0 }; let halbe = 6, wer = 0, zeuge = null, hilfe = false;
  const tipp = (text, n, D) => { const x = satz(s, punkt(text), D); E.ms += x.ms + 3800 + s.blick * 4; if (x.ok) E.punkte += n; else { E.tempo++; halbe = abzug(halbe, 'tempo'); } return x.ok; };
  const paar = (a, D) => { const k = s.wahl ? 0 : +(r() < s.frech); tipp(a[k], 1 + k, D); return k; };
  const pruef = (a, richtig, falsch, D, flick) => { const k = s.wahl ? a[richtig].length <= a[falsch].length : r() < s.liest[E.faelle < OFFEN || hilfe ? 0 : 1]; if (!tipp(a[k ? richtig : falsch], k ? 2 : 0, D) || k) return; E.biss++; hilfe = true; halbe = abzug(halbe, 'biss'); if (halbe > 0) E.ms += satz(s, flick, 1, false).ms + 7000; };
  while (halbe > 0 && E.faelle < bis) {
    const D = druck(E.faelle + 1), eigene = TAETER.filter(t => t.wer === REIHE[wer % 3]).sort(() => r() - .5), [t, x] = eigene, L = [...WO, ...WO3, ...WO4]; hilfe = false; const tot = () => halbe <= 0;
    if (zeuge) { paar(zeuge.az, D); if (tot()) break; } tipp(eins(THEMEN[0].a).replace('{n}', t.n), 1, D); if (tot()) break; const k = {}; k.a1 = paar(t.a1, D); if (tot()) break; k.a2 = paar(t.a2, D); if (tot()) break;
    const o = eins(L), f = paar([`Ich war ${o}.`, FRECH.wo[0].replace('{o}', o)], D); if (tot()) break; const w = eins([...WEIL, ...WEIL3]);
    for (const was of ['weil', 'taeter', 'ort', ...E.faelle >= OFFEN ? ['wer'] : []].sort(() => r() - .5)) {
      if (was === 'weil') tipp(eins(THEMEN[2].a).replace('{w}', w), 1, D); else if (was === 'taeter') { const p = t.pruef, i = k[p.von]; pruef(p.a, i, 1 - i, D, p.flick); }
      else if (was === 'ort') { const art = eins(['wer', 'mit']), q = eins(koeder(o, art, L)); pruef([ORT[o][art], ORT[q][art]], 0, 1, D, eins(REPARATUR.wo)); } else pruef([WER[0].replace('{n}', t.n), WER[1].replace('{n}', x.n)].sort(() => r() - .5), +(r() < .5), 0, D, REPARATUR.wer[0]);
      if (tot()) break;
    } if (tot()) break; tipp(AUSSAGE.replace('{n}', t.n).replace('{o}', o).replace('{w}', w), 2, D); if (tot()) break; zeuge = t; wer++; E.faelle++;
  } return E;
}
if (process.argv[1]?.endsWith('tempo.mjs')) {
  const N = +process.argv[2] || 1500, q = (a, p) => a[Math.min(a.length - 1, a.length * p | 0)], zeile = L => console.log(L.map((x, i) => i ? String(x).padStart(11) : String(x).padEnd(32)).join('')); console.log(`${N} Läufe. Ende im Fall: 10 %, Mitte, 90 %`);
  zeile(['', 'Fall 10%', 'Mitte', '90%', 'Punkte', 'P. 90%', 'Minuten', 'zu langsam', 'beißt sich', 'Rang']);
  for (const [n, s] of Object.entries(SPIELER)) { const E = Array.from({ length: N }, () => spiel(s)), so = f => E.map(f).sort((a, b) => a - b), F = so(e => e.faelle + 1), P = so(e => e.punkte), mi = f => (E.reduce((a, e) => a + f(e), 0) / N).toFixed(1); zeile([n, q(F, .1), q(F, .5), q(F, .9), q(P, .5), q(P, .9), (q(so(e => e.ms), .5) / 60000).toFixed(1), mi(e => e.tempo), mi(e => e.biss), '  ' + rang(q(P, .5))]); }
}
