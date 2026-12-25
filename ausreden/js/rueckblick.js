// Counting and dry remarks: one between the scenes, the sums for the exhibition (ausstellung.js). Every number shown is counted, never invented.
import { profil, akt, quote, tagName } from './speicher.js';

let nachspiel = null; export const mitNachspiel = f => { nachspiel = f; }; // old excuses that come back, set by main.js
export const top = o => Object.entries(o ?? {}).sort((a, b) => b[1] - a[1])[0];
const eins = a => a[Math.random() * a.length | 0];
export const zahl = n => Math.round(n).toLocaleString('de-DE'), sek = ms => (ms / 1000).toFixed(1).replace('.', ','), gr = c => c === 'ß' ? 'ß' : c.toUpperCase();
export const tempo = t => t.n >= 20 && t.ms ? Math.round(t.n / t.ms * 60000) : null, rate = t => t.z ? t.f / (t.z + t.f) : 0;
export const mal = n => n === 1 ? 'einmal' : n === 2 ? 'zweimal' : n === 3 ? 'dreimal' : n + '-mal';
export const REIHEN = ['1234567890ß', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnm'], VERSATZ = [0, .5, .75, 1.25];
const ort = c => { for (let r = 0; r < 4; r++) { const i = REIHEN[r].indexOf(c); if (i >= 0) return [i + VERSATZ[r], r]; } };
export const nachbarn = (a, b) => { const p = ort(a), q = ort(b); return !!p && !!q && Math.abs(p[1] - q[1]) <= 1 && Math.abs(p[0] - q[0]) <= 1.1; };

/* ---------- real progress ---------- */
/* times of a pattern typed cleanly: the first five and, without those, the latest five. Called after merkGriff, which keeps the first three. Old saves are filled up from now on */
export function merkZeit(g, ms) { const G = profil().griffe[g], L = G.letzte ??= []; if (G.n <= 3) return; if (G.erst.length < 5) { G.erst.push(Math.round(ms)); return; } L.push(Math.round(ms)); if (L.length > 5) L.shift(); }
const mitte = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
/* Patterns that really go faster now: [{ g, vor, jetzt }], the clearest first. Every one of the latest five beats every one of the first five, and their medians differ by a fifth: medians alone claimed progress on every second card of a player whose speed never changed */
export const schneller = (G = profil().griffe ?? {}) => Object.entries(G).filter(([, x]) => x.n >= 10 && x.erst?.length === 5 && x.letzte?.length === 5 && Math.max(...x.letzte) < Math.min(...x.erst)).map(([g, x]) => ({ g, vor: mitte(x.erst), jetzt: mitte(x.letzte) })).filter(x => x.jetzt <= x.vor * .8).sort((a, b) => a.jetzt / a.vor - b.jetzt / b.vor);
/* at most one sentence for the staff card, none if the remark just before was about the same */
export function griffSatz() { const x = zuletzt[0] !== 'griff' && schneller()[0]; return !x ? '' : x.jetzt <= x.vor * .5 ? `Für „${x.g}“ brauchst du nur noch halb so lange. Das Wort ist beleidigt.` : `„${x.g}“ geht dir jetzt schneller von der Hand. Das Wort hat es selbst gemerkt.`; }

/* ---------- one remark after a scene: [heading, sentence] or null ---------- */
let zuletzt = [];
export function befund() {
  const t = akt(), p = profil(); if (t.z < 30) return null; const L = [], dazu = (art, gewicht, ...saetze) => L.push({ art, gewicht: gewicht - (zuletzt.includes(art) ? 5 : 0) + Math.random(), satz: eins(saetze) });
  const v = tempo(t), v0 = p.erst ? Math.round(60000 / p.erst) : null, r = rate(t), q = quote(), w = top(t.w), x = top(t.v), hundert = n => Math.round(n * 100);
  const N = nachspiel?.(); if (N) dazu('akte', 4.2, N.satz);
  if (!t.f) dazu('null', 4, 'Kein einziger Tippfehler. Das ist verdächtig.', 'Null Tippfehler. Die Verwaltung hat zweimal nachgezählt.', 'Fehlerfrei. Brömmel hat es ausgedruckt und an seine Mutter geschickt.');
  if (v && v0 && v > v0 * 1.12) dazu('tempo', 3.4, `${v} Tasten pro Minute. Am Anfang waren es ${v0}. Niemand hat es laut gesagt.`, `Früher ${v0} Tasten pro Minute, jetzt ${v}. Die Tastatur hat um eine Pause gebeten.`);
  for (const { g, vor, jetzt } of schneller(p.griffe)) if (vor > 250 && sek(vor) !== sek(jetzt)) dazu('griff', 3 + vor / jetzt * .4, `Für „${g}“ brauchst du noch ${sek(jetzt)} Sekunden. Am Anfang waren es ${sek(vor)}. Das Wort fühlt sich verfolgt.`, `„${g}“: ${sek(vor)} Sekunden früher, ${sek(jetzt)} Sekunden heute. Mehr gibt das Wort nicht her.`);
  if (w && w[1] >= 2) dazu('wort', 3, `Das Wort „${w[0]}“ wurde ${mal(w[1])} verletzt. Es geht ihm den Umständen entsprechend.`, `„${w[0]}“ hat ${mal(w[1])} gelitten. Es verzichtet auf eine Anzeige.`);
  if (x && x[1] >= 2) { const [a, b] = x[0]; dazu('tausch', 3.2, ...(nachbarn(a, b) ? [`${gr(b)} statt ${gr(a)}, ${mal(x[1])}. Die beiden wohnen nebeneinander und reden nicht miteinander.`, `${mal(x[1])[0].toUpperCase() + mal(x[1]).slice(1)} ${gr(b)} statt ${gr(a)}. Nachbarschaftsstreit.`] : [`${gr(b)} statt ${gr(a)}, ${mal(x[1])}. Die beiden kennen sich nicht einmal.`])); }
  if (t.f && t.z > 60 && r < q * .75) dazu('besser', 3.3, `${hundert(r) || 'Weniger als 1'} Fehler auf hundert Tasten. Sonst sind es ${hundert(q)}. Wir prüfen, ob das wirklich du warst.`);
  if (t.f > 3 && r > q * 1.3) dazu('schlechter', 2, 'Etwas mehr Tippfehler als sonst. Wir schieben es auf das Licht.', 'Mehr Tippfehler als üblich. Die Tastatur streitet alles ab.');
  if (t.e) dazu('ente', 2.6, t.e === 1 ? 'Eine Ente wurde geworfen. Der Ente geht es gut.' : `${t.e} Enten wurden geworfen. Die Enten haben jetzt einen Betriebsrat.`);
  dazu('rest', 0, `${zahl(t.z)} Tasten gedrückt. Keine hat sich beschwert.`, ...(t.f ? [`${zahl(t.z)} Tasten, ${t.f === 1 ? 'ein Tippfehler' : zahl(t.f) + ' Tippfehler'}. Das Museum hat schon Schlimmeres vergessen.`] : []));
  const b = L.sort((a, b) => b.gewicht - a.gewicht)[0]; if (b.art === 'akte') N.weg(); zuletzt = [b.art, ...zuletzt].slice(0, 3); return [eins(['Aktennotiz', 'Mitteilung der Verwaltung', 'Zwischenbericht']), b.satz];
}

/* ---------- reviews ---------- */
export const summe = L => { const s = { z: 0, f: 0, n: 0, ms: 0, s: 0, e: 0, g: 0, b: {}, bf: {}, v: {}, w: {} }; for (const t of L) for (const k in s) if (typeof s[k] === 'number') s[k] += t[k] ?? 0; else for (const q in t[k] ?? {}) s[k][q] = (s[k][q] ?? 0) + t[k][q]; return s; };
const vor = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
const TAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], MONAT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export function daten(art, T = profil().tage ?? {}, heute = new Date()) {
  const L = (von, bis) => { const a = []; for (let i = von; i >= bis; i--) { const t = T[tagName(vor(heute, i))]; if (t) a.push(t); } return a; };
  if (art === 'Woche') return { titel: 'Deine Woche', kopf: 'WOCHENRÜCKBLICK', alle: L(6, 0), davor: L(13, 7), davorName: 'letzte Woche', balken: [6, 5, 4, 3, 2, 1, 0].map(i => ({ n: TAG[vor(heute, i).getDay()], t: summe(L(i, i)) })) };
  if (art === 'Monat') return { titel: 'Dein Monat', kopf: 'MONATSRÜCKBLICK', alle: L(27, 0), davor: L(55, 28), davorName: 'im Monat davor', balken: [3, 2, 1, 0].map(i => ({ n: ['diese Woche', 'letzte', 'vorletzte', 'davor'][i], t: summe(L(i * 7 + 6, i * 7)) })) };
  const j = String(heute.getFullYear()), M = m => Object.entries(T).filter(([k]) => k.startsWith(`${j}-${String(m + 1).padStart(2, '0')}`)).map(e => e[1]);
  return { titel: `Dein Jahr ${j}`, kopf: 'JAHRESRÜCKBLICK', alle: MONAT.flatMap((_, m) => M(m)), davor: Object.entries(T).filter(([k]) => k.startsWith(String(j - 1))).map(e => e[1]), davorName: 'letztes Jahr', balken: MONAT.map((n, m) => ({ n, t: summe(M(m)) })) };
}
