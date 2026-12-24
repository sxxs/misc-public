// Progress stays on this device. One profile per player name.
const KEY = 'ausreden:v1';
let d = { wer: null, profile: {} };
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.profile) d = x; } catch { }
for (const p of Object.values(d.profile)) p.wahl = (p.wahl ?? []).filter(x => typeof x === 'string'); // answers used to be stored as line numbers
const neu = () => ({ iv: [], griffe: {}, wahl: [], szene: null, fertig: 0, best: 0, zeichen: 0, erst: null, merk: [], gesehen: [], tage: {} });
let gast = neu(); // before the name is known
export const profil = () => (d.wer && d.profile[d.wer]) || gast;
export const name = () => d.wer || 'NIEMAND';
export const namen = () => Object.keys(d.profile);
let fest = false; export const ohneSpeichern = () => { fest = true; }; // rehearsals leave no trace
export function sichern() { if (fest) return; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } }
export function waehleProfil(n) { d.wer = n; if (n && !d.profile[n]) { d.profile[n] = gast; gast = neu(); } sichern(); }
export function gastModus() { d.wer = null; gast = neu(); }
/* own pace: median interval of the latest correct keys */
export function takt() { const a = profil().iv; if (a.length < 12) return 420; const s = a.slice().sort((x, y) => x - y); return Math.min(1100, Math.max(110, s[s.length >> 1])); }
export function merkAnschlag(ms) { const p = profil(); p.zeichen++; if (ms < 3000) { p.iv.push(Math.round(ms)); if (p.iv.length > 160) p.iv.shift(); if (!p.erst && p.zeichen > 60) p.erst = takt(); } }

/* ---------- error rate: starts out generous, then follows the player quickly ---------- */
const START = .12; let letzte = []; // the latest keys, 1 = typo
export const quote = () => profil().quote?.q ?? START;
/* one key press; returns whether the player makes clearly more typos than usual, or several in a row */
export function merkTaste(falsch) {
  const Q = profil().quote ??= { q: START, n: 0 }; letzte.push(falsch ? 1 : 0); if (letzte.length > 60) letzte.shift();
  const vorher = Q.q; Q.q += ((falsch ? 1 : 0) - Q.q) * Math.max(1 / 250, 1 / (40 + Q.n)); Q.n++; if (!falsch) return false;
  const zahl = k => letzte.slice(-k).reduce((a, b) => a + b, 0), lang = zahl(60);
  // in a row: two within 12 keys, or three within 10 for someone who often mistypes. Over a stretch: a tenth above the own rate, plus one for chance
  return (vorher < .05 ? zahl(12) >= 2 : zahl(10) >= 3) || (letzte.length >= 30 && lang >= vorher * letzte.length * 1.1 + 1);
}
export function beruhigt() { letzte = []; }

/* ---------- diary for the reviews: one small record per day, only on this device ---------- */
const leer = () => ({ z: 0, f: 0, n: 0, ms: 0, s: 0, e: 0, g: 0, b: {}, bf: {}, v: {}, w: {} }); // keys, typos, timed keys, their time, sentences, ducks, wrong case, per letter, mix-ups, words
export const tagName = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
let sitzung = leer(); export const akt = () => sitzung; export function neueSitzung() { sitzung = leer(); }
const beide = f => { const T = profil().tage ??= {}, h = tagName(); if (!T[h]) { T[h] = leer(); schlank(T, h); } f(T[h]); f(sitzung); };
const plus = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
function schlank(T, heute) { // keep a year and a bit, and of older days only what the reviews show
  const alle = Object.keys(T).sort(); while (alle.length > 400) delete T[alle.shift()];
  for (const k of alle) if (k !== heute) for (const [q, n] of [['v', 8], ['w', 8]]) { const e = Object.entries(T[k][q]); if (e.length > n) T[k][q] = Object.fromEntries(e.sort((a, b) => b[1] - a[1]).slice(0, n)); }
}
export const buchRichtig = (c, ms) => beide(t => { t.z++; if (/[a-zäöüß]/i.test(c)) plus(t.b, c.toLowerCase()); if (ms > 0 && ms < 3000) { t.n++; t.ms += Math.round(ms); } });
export const buchFalsch = (soll, ist, wort) => beide(t => { t.f++; const s = soll.toLowerCase(), i = ist.toLowerCase(); if (/[a-zäöüß]/.test(s)) { plus(t.bf, s); if (/[a-zäöüß]/.test(i)) plus(t.v, s + i); } if (wort) plus(t.w, wort); });
export const buche = k => beide(t => { t[k]++; }); // s, e, g
export function merkGriff(g, ms) { const G = profil().griffe, x = G[g] ??= { n: 0, erst: [], best: 1e9, mittel: ms }; x.n++; if (x.erst.length < 3) x.erst.push(Math.round(ms)); x.best = Math.min(x.best, Math.round(ms)); x.mittel += (ms - x.mittel) * .25; }
export function schwaeche(g) { const x = profil().griffe[g]; if (!x) return 1.3; return x.mittel / (g.length - 1) / takt(); }
