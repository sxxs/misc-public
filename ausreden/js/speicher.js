// Progress stays on this device. One profile per player name.
const KEY = 'ausreden:v1';
let d = { wer: null, profile: {} };
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.profile) d = x; } catch { }
const neu = () => ({ iv: [], griffe: {}, wahl: [], szene: null, fertig: 0, best: 0, zeichen: 0, erst: null });
let gast = neu(); // before the name is known
export const profil = () => (d.wer && d.profile[d.wer]) || gast;
export const name = () => d.wer || 'NIEMAND';
export const namen = () => Object.keys(d.profile);
export function sichern() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } }
export function waehleProfil(n) { d.wer = n; if (n && !d.profile[n]) { d.profile[n] = gast; gast = neu(); } sichern(); }
export function gastModus() { d.wer = null; gast = neu(); }
/* own pace: median interval of the latest correct keys */
export function takt() { const a = profil().iv; if (a.length < 12) return 420; const s = a.slice().sort((x, y) => x - y); return Math.min(1100, Math.max(110, s[s.length >> 1])); }
export function merkAnschlag(ms) { const p = profil(); p.zeichen++; if (ms < 3000) { p.iv.push(Math.round(ms)); if (p.iv.length > 160) p.iv.shift(); if (!p.erst && p.zeichen > 60) p.erst = takt(); } }
export function merkGriff(g, ms) { const G = profil().griffe, x = G[g] ??= { n: 0, erst: [], best: 1e9, mittel: ms }; x.n++; if (x.erst.length < 3) x.erst.push(Math.round(ms)); x.best = Math.min(x.best, Math.round(ms)); x.mittel += (ms - x.mittel) * .25; }
export function schwaeche(g) { const x = profil().griffe[g]; if (!x) return 1.3; return x.mittel / (g.length - 1) / takt(); }
