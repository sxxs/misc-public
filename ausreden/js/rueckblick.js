// Dry remarks about the player's typing: one between the scenes, whole reviews in the menu. Every number shown is counted, never invented.
import { profil, akt, quote, tagName } from './speicher.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const eins = a => a[Math.random() * a.length | 0], top = o => Object.entries(o ?? {}).sort((a, b) => b[1] - a[1])[0];
const zahl = n => Math.round(n).toLocaleString('de-DE'), sek = ms => (ms / 1000).toFixed(1).replace('.', ','), gr = c => c === 'ß' ? 'ß' : c.toUpperCase();
const tempo = t => t.n >= 20 && t.ms ? Math.round(t.n / t.ms * 60000) : null, rate = t => t.z ? t.f / (t.z + t.f) : 0;
const mal = n => n === 1 ? 'einmal' : n === 2 ? 'zweimal' : n === 3 ? 'dreimal' : n + '-mal';
const REIHEN = ['1234567890ß', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnm'], VERSATZ = [0, .5, .75, 1.25];
const ort = c => { for (let r = 0; r < 4; r++) { const i = REIHEN[r].indexOf(c); if (i >= 0) return [i + VERSATZ[r], r]; } };
const nachbarn = (a, b) => { const p = ort(a), q = ort(b); return !!p && !!q && Math.abs(p[1] - q[1]) <= 1 && Math.abs(p[0] - q[0]) <= 1.1; };

/* ---------- one remark after a scene: [heading, sentence] or null ---------- */
let zuletzt = [];
export function befund() {
  const t = akt(), p = profil(); if (t.z < 30) return null; const L = [], dazu = (art, gewicht, ...saetze) => L.push({ art, gewicht: gewicht - (zuletzt.includes(art) ? 5 : 0) + Math.random(), satz: eins(saetze) });
  const v = tempo(t), v0 = p.erst ? Math.round(60000 / p.erst) : null, r = rate(t), q = quote(), w = top(t.w), x = top(t.v), hundert = n => Math.round(n * 100);
  if (!t.f) dazu('null', 4, 'Kein einziger Tippfehler. Das ist verdächtig.', 'Null Tippfehler. Die Verwaltung hat zweimal nachgezählt.', 'Fehlerfrei. Brömmel hat es ausgedruckt und an seine Mutter geschickt.');
  if (v && v0 && v > v0 * 1.12) dazu('tempo', 3.4, `${v} Tasten pro Minute. Am Anfang waren es ${v0}. Niemand hat es laut gesagt.`, `Früher ${v0} Tasten pro Minute, jetzt ${v}. Die Tastatur hat um eine Pause gebeten.`);
  for (const [g, G] of Object.entries(p.griffe ?? {})) { const a = G.erst.length && G.erst.reduce((x, y) => x + y, 0) / G.erst.length; if (G.n >= 5 && a > 250 && G.mittel < a * .8 && sek(a) !== sek(G.mittel)) dazu('griff', 3 + a / G.mittel * .4, `Für „${g}“ brauchst du noch ${sek(G.mittel)} Sekunden. Am Anfang waren es ${sek(a)}. Das Wort fühlt sich verfolgt.`, `„${g}“: ${sek(a)} Sekunden früher, ${sek(G.mittel)} Sekunden heute. Mehr gibt das Wort nicht her.`); }
  if (w && w[1] >= 2) dazu('wort', 3, `Das Wort „${w[0]}“ wurde ${mal(w[1])} verletzt. Es geht ihm den Umständen entsprechend.`, `„${w[0]}“ hat ${mal(w[1])} gelitten. Es verzichtet auf eine Anzeige.`);
  if (x && x[1] >= 2) { const [a, b] = x[0]; dazu('tausch', 3.2, ...(nachbarn(a, b) ? [`${gr(b)} statt ${gr(a)}, ${mal(x[1])}. Die beiden wohnen nebeneinander und reden nicht miteinander.`, `${mal(x[1])[0].toUpperCase() + mal(x[1]).slice(1)} ${gr(b)} statt ${gr(a)}. Nachbarschaftsstreit.`] : [`${gr(b)} statt ${gr(a)}, ${mal(x[1])}. Die beiden kennen sich nicht einmal.`])); }
  if (t.f && t.z > 60 && r < q * .75) dazu('besser', 3.3, `${hundert(r) || 'Weniger als 1'} Fehler auf hundert Tasten. Sonst sind es ${hundert(q)}. Wir prüfen, ob das wirklich du warst.`);
  if (t.f > 3 && r > q * 1.3) dazu('schlechter', 2, 'Etwas mehr Tippfehler als sonst. Wir schieben es auf das Licht.', 'Mehr Tippfehler als üblich. Die Tastatur streitet alles ab.');
  if (t.e) dazu('ente', 2.6, t.e === 1 ? 'Eine Ente wurde geworfen. Der Ente geht es gut.' : `${t.e} Enten wurden geworfen. Die Enten haben jetzt einen Betriebsrat.`);
  dazu('rest', 0, `${zahl(t.z)} Tasten gedrückt. Keine hat sich beschwert.`, ...(t.f ? [`${zahl(t.z)} Tasten, ${t.f === 1 ? 'ein Tippfehler' : zahl(t.f) + ' Tippfehler'}. Das Museum hat schon Schlimmeres vergessen.`] : []));
  const b = L.sort((a, b) => b.gewicht - a.gewicht)[0]; zuletzt = [b.art, ...zuletzt].slice(0, 3); return [eins(['Aktennotiz', 'Mitteilung der Verwaltung', 'Zwischenbericht']), b.satz];
}

/* ---------- reviews ---------- */
const summe = L => { const s = { z: 0, f: 0, n: 0, ms: 0, s: 0, e: 0, g: 0, b: {}, bf: {}, v: {}, w: {} }; for (const t of L) for (const k in s) if (typeof s[k] === 'number') s[k] += t[k] ?? 0; else for (const q in t[k] ?? {}) s[k][q] = (s[k][q] ?? 0) + t[k][q]; return s; };
const vor = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
const TAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], MONAT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export function daten(art, T = profil().tage ?? {}, heute = new Date()) {
  const L = (von, bis) => { const a = []; for (let i = von; i >= bis; i--) { const t = T[tagName(vor(heute, i))]; if (t) a.push(t); } return a; };
  if (art === 'Woche') return { titel: 'Deine Woche', kopf: 'WOCHENRÜCKBLICK', alle: L(6, 0), davor: L(13, 7), davorName: 'letzte Woche', balken: [6, 5, 4, 3, 2, 1, 0].map(i => ({ n: TAG[vor(heute, i).getDay()], t: summe(L(i, i)) })) };
  if (art === 'Monat') return { titel: 'Dein Monat', kopf: 'MONATSRÜCKBLICK', alle: L(27, 0), davor: L(55, 28), davorName: 'im Monat davor', balken: [3, 2, 1, 0].map(i => ({ n: ['diese Woche', 'letzte', 'vorletzte', 'davor'][i], t: summe(L(i * 7 + 6, i * 7)) })) };
  const j = String(heute.getFullYear()), M = m => Object.entries(T).filter(([k]) => k.startsWith(`${j}-${String(m + 1).padStart(2, '0')}`)).map(e => e[1]);
  return { titel: `Dein Jahr ${j}`, kopf: 'JAHRESRÜCKBLICK', alle: MONAT.flatMap((_, m) => M(m)), davor: Object.entries(T).filter(([k]) => k.startsWith(String(j - 1))).map(e => e[1]), davorName: 'letztes Jahr', balken: MONAT.map((n, m) => ({ n, t: summe(M(m)) })) };
}
/* rows and verdict of a review; null when there is too little to say */
export function bericht(art, T, heute) {
  const d = daten(art, T, heute), s = summe(d.alle), a = summe(d.davor); if (s.z < 150) return { ...d, leer: true };
  const v = tempo(s), va = a.z >= 150 ? tempo(a) : null, mitWerten = d.balken.filter(b => tempo(b.t)), erste = mitWerten.length > 1 ? tempo(mitWerten[0].t) : null, letzte = mitWerten.length > 1 ? tempo(mitWerten.at(-1).t) : null;
  const feind = Object.entries(s.bf).map(([c, f]) => ({ c, f, r: f / (f + (s.b[c] ?? 0)) })).filter(x => x.f >= 2).sort((x, y) => y.r - x.r || y.f - x.f)[0], x = top(s.v), w = top(s.w), seiten = s.z / 1500, Z = [];
  Z.push(['Getippt', `${zahl(s.z)} Tasten an ${d.alle.length === 1 ? 'einem Tag' : d.alle.length + ' Tagen'}`, seiten < .5 ? 'Das ist ein sehr kurzer Roman.' : `Das sind etwa ${zahl(seiten)} Buchseite${Math.round(seiten) === 1 ? '' : 'n'} Ausreden.`]);
  if (v) Z.push(['Tempo', `${v} Tasten pro Minute`, va ? (v > va * 1.03 ? `${d.davorName} ${va}. Es wird unheimlich.` : v < va * .97 ? `${d.davorName} ${va}. Du genießt mehr.` : `${d.davorName} auch. Sehr verlässlich.`) : 'Eine Statue schafft null.']);
  Z.push(['Tippfehler', `${zahl(rate(s) * 1000) / 10} von 100`.replace('.', ','), s.f === 0 ? 'Bitte melden Sie sich beim Audioguide.' : a.z >= 150 && rate(s) < rate(a) * .9 ? 'Weniger als vorher. Die Fehler sind enttäuscht.' : `Insgesamt ${zahl(s.f)}. Alle schon so gewesen.`]);
  if (feind) Z.push(['Endgegner', `Taste ${gr(feind.c)}`, feind.r > .5 ? 'Geht öfter daneben als hinein.' : `Jedes ${zahl(1 / feind.r)}. Mal daneben.`]);
  if (x && x[1] > 1) Z.push(['Verwechslung', `${gr(x[0][1])} statt ${gr(x[0][0])}, ${mal(x[1])}`, nachbarn(x[0][0], x[0][1]) ? 'Die beiden sind Nachbarn. Leider.' : 'Die beiden kennen sich nicht einmal.']);
  if (w && w[1] > 1) Z.push(['Opfer', `„${w[0]}“`, `${mal(w[1])[0].toUpperCase() + mal(w[1]).slice(1)} vertippt. Es hat überlebt.`]);
  if (s.e) Z.push(['Enten', zahl(s.e), s.e === 1 ? 'Es war ein Notfall.' : 'Es waren alles Notfälle.']);
  let schluss = 'Die Verwaltung nimmt das zur Kenntnis.'; const p1 = va ?? erste, p2 = va ? v : letzte;
  if (p1 && p2 > p1 * 1.1) schluss = `${zahl((p2 / p1 - 1) * 100)} % schneller als ${va ? d.davorName : 'zu Beginn'}. Das bleibt unter uns.`; else if (p1 && p2 < p1 * .9) schluss = 'Etwas langsamer als vorher. Gute Ausreden brauchen Zeit.'; else if (rate(s) < .02) schluss = 'Fast fehlerfrei. Bitte machen Sie sich nicht verdächtig.';
  return { ...d, zeilen: Z, schluss };
}
export function karte(art) {
  const d = bericht(art), k = el('div', 'zettel karte rueck'), p = el('div', 'p'); k.append(p); p.append(el('div', 'kopf', 'MUSEUM FÜR FAST ALLES · ' + d.kopf), el('h1', '', d.titel));
  if (d.leer) { p.append(el('p', '', 'Zu wenig Beweismaterial. Tipp erst mal ein paar Ausreden, dann reden wir weiter.')); return k; }
  const t = el('table'); for (const [a, b, c] of d.zeilen) { const r = el('tr'); r.append(el('td', '', a), el('td', 'wert', b), el('td', 'dazu', c[0].toUpperCase() + c.slice(1))); t.append(r); }
  const max = Math.max(...d.balken.map(b => tempo(b.t) ?? 0)), g = el('div', 'balken'); for (const b of d.balken) { const v = tempo(b.t), s = el('div'), i = el('i'); i.style.height = (v ? Math.max(.06, v / max) * 3.6 : .12) + 'em'; if (!v) i.className = 'leer'; s.append(el('b', '', v ?? ''), i, el('span', '', b.n)); g.append(s); }
  p.append(t, el('div', 'leg', 'Tasten pro Minute'), g, el('p', 'schluss', d.schluss)); return k;
}
/* "Dein Jahr" starts with three boards before the card */
export function auftakt() { const d = bericht('Jahr'); if (d.leer) return []; const z = n => d.zeilen.find(x => x[0] === n), L = []; for (const [n, k] of [['Getippt', 'Dein Jahr in Tasten'], ['Endgegner', 'Dein Endgegner des Jahres'], ['Opfer', 'Das Opfer des Jahres']]) { const x = z(n); if (x) L.push([k, `${x[1]}. ${x[2]}`]); } return L; }
