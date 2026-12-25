// Progress stays on this device. One profile per player name. Nobody else touches localStorage: other modules use lesen() and schreiben().
const KEY = 'ausreden:v1';
let geht = true; // false: blocked or full. The game goes on without saving
export function lesen(key) { try { return localStorage.getItem(key); } catch { geht = false; return null; } }
export function schreiben(key, text) { let ok = true; try { localStorage.setItem(key, text); } catch { ok = false; } if (!ok || key === KEY) geht = ok; return ok; }
/* whether progress is really being kept (the last write worked) */
export const kannSpeichern = () => geht;

const neu = () => ({ iv: [], griffe: {}, wahl: [], fertig: 0, best: 0, zeichen: 0, erst: null, gesehen: [], tage: {}, lauf: {}, zuletzt: null, gelernt: [], tuch: {} }); // gelernt: explanations of the interrogation that have been shown, tuch: see sammlung.js
const objekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
/* One bookmark per episode: lauf[nr] = { szene, zeile, merk, quer }, zuletzt: the episode played last. Saves up to 0.10 had a single one in the profile itself. Harmless when repeated */
function umziehen(p) {
  if (p.fertig2 && !p.akten?.[2] && p.merk?.some?.(w => ['klasse', 'museum', 'wechsel'].includes(w))) p.akten = { ...p.akten, 2: [...p.merk] }; // episode 2 was finished before its answers were kept
  if (p.szene) { const nr = p.folge ?? 1; p.lauf[nr] = { szene: p.szene, zeile: p.zeile, merk: p.merk, quer: p.quer }; p.zuletzt = nr; }
  for (const k of ['folge', 'szene', 'zeile', 'merk', 'quer']) delete p[k];
  for (const nr in p.lauf) { const l = p.lauf[nr]; if (!objekt(l) || typeof l.szene !== 'string') { delete p.lauf[nr]; continue; } p.lauf[nr] = { szene: l.szene, zeile: l.zeile > 0 ? l.zeile : 0, merk: Array.isArray(l.merk) ? l.merk : [], quer: !!l.quer }; }
}
const art = x => x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x;
function heil(p) { // fills up what is missing or of the wrong kind
  const n = neu(), x = { ...n, ...p }; for (const k in n) if (n[k] !== null && art(x[k]) !== art(n[k])) x[k] = n[k];
  x.wahl = x.wahl.filter(w => typeof w === 'string'); /* answers used to be stored as line numbers */ umziehen(x); for (const k of ['eigen', 'reaktion']) if (!objekt(x[k])) delete x[k]; return x;
}
/* what is stored now, or null. Damaged text is put aside before anything overwrites it */
function datei() {
  const text = lesen(KEY); if (text === null) return null; let x = null; try { x = JSON.parse(text); } catch { }
  if (!objekt(x) || !objekt(x.profile)) { schreiben(KEY + ':defekt', text); return null; }
  const profile = Object.fromEntries(Object.entries(x.profile).filter(([, p]) => objekt(p)).map(([n, p]) => [n, heil(p)])); return { schema: 2, wer: Object.hasOwn(profile, x.wer) ? x.wer : null, profile };
}
let d = datei() ?? { schema: 2, wer: null, profile: {} }, gast = neu(); // gast: before the name is known
const J = JSON.stringify; let basis = J(d.profile[d.wer]), bekannt = new Map(Object.entries(d.profile).map(([n, p]) => [n, p.id])); // basis: the active profile as this tab last read or wrote it. bekannt: what has been in the store. Gone from there means deleted in another tab
export const profil = () => (d.wer && d.profile[d.wer]) || gast;
export const name = () => d.wer || 'NIEMAND';
export const hatName = () => !!d.wer;
export const namen = () => Object.keys(d.profile);
let fest = false; export const ohneSpeichern = () => { fest = true; }; // rehearsals leave no trace
/* The same player in two tabs: takes over what the other tab has changed since (fremd against alt) and this one has not */
const LISTEN = ['gesehen', 'wahl', 'behauptet', 'gemeldet', 'gelernt']; // these only ever grow. Not the answers of a run, which exclude each other
function dazu(mein, fremd, alt, oben = true, ganz = false) { // ganz: entries are taken as a whole (own words: text, group and number belong together)
  for (const k of new Set([...Object.keys(mein), ...Object.keys(fremd)])) {
    const m = J(mein[k]), f = J(fremd[k]), a = J(alt[k]); if (f === a || f === m) continue;
    if (m === a) { if (f === undefined) delete mein[k]; else mein[k] = fremd[k]; } else if (k === 'best') mein[k] = Math.max(mein[k], fremd[k]); else if (oben && LISTEN.includes(k) && Array.isArray(mein[k]) && Array.isArray(fremd[k])) mein[k] = [...new Set([...mein[k], ...fremd[k]])]; else if (!ganz && objekt(mein[k]) && objekt(fremd[k])) dazu(mein[k], fremd[k], objekt(alt[k]) ? alt[k] : {}, false, k === 'eigen');
  }
}
const merkeStand = D => { basis = J(D.profile[d.wer]); bekannt = new Map(Object.entries(D.profile).map(([n, p]) => [n, p.id])); };
/* Writes the active player and nobody else: the others are taken from the store as they are now. Returns whether it worked */
export function sichern() {
  if (fest || !d.wer) return false; const ich = d.profile[d.wer], D = datei(); if (!D) { if (!schreiben(KEY, J(d))) return false; merkeStand(d); return true; }
  const weg = n => bekannt.has(n) && (!D.profile[n] || D.profile[n].id !== bekannt.get(n)); if (weg(d.wer)) return geht = false; // deleted elsewhere, and it stays deleted
  const da = D.profile[d.wer]; if (da && J(da) !== basis) dazu(ich, da, basis ? JSON.parse(basis) : {});
  for (const n in d.profile) if (!D.profile[n] && !weg(n)) D.profile[n] = d.profile[n]; // could not be written before
  D.profile[d.wer] = ich; D.wer = d.wer; if (!schreiben(KEY, J(D))) return false; d = D; merkeStand(D); return true;
}
/* Before names are shown: takes over which players there are by now. Whoever has been deleted in another tab is gone here too, the active one as well */
export function abgleich() {
  const D = fest ? null : datei(); if (!D) return; const weg = n => bekannt.has(n) && (!D.profile[n] || D.profile[n].id !== bekannt.get(n));
  if (d.wer && weg(d.wer)) { delete d.profile[d.wer]; bekannt.delete(d.wer); gastModus(); geht = true; }
  for (const n of Object.keys(d.profile)) if (n !== d.wer && weg(n)) { delete d.profile[n]; bekannt.delete(n); } for (const n in D.profile) if (n !== d.wer) { d.profile[n] = D.profile[n]; bekannt.set(n, D.profile[n].id); }
}
/* calls f when another tab has written, or when the browser brings the page back as it was; returns how to stop that */
export function beiAenderung(f) {
  const a = e => { if (e.key === KEY || e.key === null) f(); }, b = e => { if (e.persisted) f(); }; addEventListener('storage', a); addEventListener('pageshow', b); return () => { removeEventListener('storage', a); removeEventListener('pageshow', b); };
}
/* switches to a player; an unknown name gets a new profile, with what the guest has done so far */
export function waehleProfil(n) {
  if (!n) return gastModus(); if (!fest && geht) { const D = datei(); if (D) { d = D; merkeStand(D); } } d.wer = n; const frisch = !d.profile[n];
  if (frisch) { d.profile[n] = Object.assign(gast, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }); gast = neu(); basis = undefined; bekannt.delete(n); } else basis = J(d.profile[n]);
  sichern(); if (frisch && !fest) try { navigator.storage?.persist?.()?.catch?.(() => { }); } catch { }
}
/* Own words of episode 6, in the profile: eigen { was: { t: text, g: group, n: number of the neutral reaction }, warum, wer } and reaktion { was: number of the last neutral one }. Rehearsals keep them for themselves, so that one place can show what was written at another */
let probiert = {}; const worte = () => fest ? probiert : profil(); export const eigenes = lu => worte().eigen?.[lu] ?? null, letzteReaktion = lu => worte().reaktion?.[lu] ?? 0;
export function merkEigenes(lu, e) { const w = worte(); w.eigen = { ...w.eigen, [lu]: e }; if (e.n) w.reaktion = { ...w.reaktion, [lu]: e.n }; sichern(); }
export function gastModus() { d.wer = null; gast = neu(); }
export function loesche(n) {
  if (fest) return false; const D = datei() ?? d; delete D.profile[n]; if (D.wer === n) D.wer = null; const wer = d.wer === n ? null : d.wer, ich = wer && d.profile[wer]; const ok = schreiben(KEY, J(D)); d = { ...D, profile: { ...D.profile, ...(ich ? { [wer]: ich } : {}) }, wer }; if (!wer) gast = neu(); bekannt.delete(n); try { localStorage.removeItem(KEY + ':defekt'); } catch { } return ok; // the copy of a damaged save may still hold the name
}
/* sample players for the rehearsal stage, in memory only */
export function probeStand(profile, wer) { if (fest) d = { schema: 2, wer, profile: Object.fromEntries(Object.entries(profile).map(([n, p]) => [n, heil(p)])) }; }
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
