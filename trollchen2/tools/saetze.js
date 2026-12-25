// node tools/saetze.js  - every sentence of the narrator as JSON [{ id, text, tipp }], in the order in which they are worth recording
// Collected from the stages and from all say(...), pick(...) and LINES strings in main.js and editor.js, so no list has to be kept by hand.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..');
const { LEVELS } = require('../levels.js'), { UNTEN } = require('../unten.js'), { key } = require('../stimme.js');
const set = new Map(), add = (t, tipp) => { if (/[a-zäöü]{2}/i.test(t) && !/: $/.test(t) && !set.has(t)) set.set(t, tipp); };
for (const l of LEVELS.concat(Object.values(UNTEN))) for (const r of l.rules || []) for (const a of r.do) if (a[1] === 'say') add(a[2]);
const strings = s => { for (const m of s.matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/ |[.!?…]$/.test(m[1]) && /^[A-ZÄÖÜ]/.test(m[1])) add(m[1].replace(/\\'/g, "'").replace(/\\n/g, ' ')); };
for (const m of fs.readFileSync(D + '/tower.js', 'utf8').matchAll(/'say', '([^']*)'/g)) add(m[1]);
for (const f of ['main.js', 'editor.js']) {
  const s = fs.readFileSync(path.join(D, f), 'utf8'); let i = -1;
  for (const m of s.matchAll(/melde\('([^']*)'/g)) if (m[1] !== 'Bild gespeichert.') strings(m[0]);
  while ((i = s.indexOf('say(', i + 1)) >= 0) { if (/[\w$]/.test(s[i - 1]) || s.slice(i - 9, i) === 'function ') continue; let d = 0, j = i + 3; do { if (s[j] === '(') d++; if (s[j] === ')') d--; j++; } while (d && j < s.length); strings(s.slice(i, j)); }
  for (const m of s.matchAll(/(?:PAPPE|FEGEN|REST) = \[([^\]]*)\]/g)) strings(m[1]);
  for (const m of s.matchAll(/NOTIP = \{[^\n]*/g)) for (const q of m[0].matchAll(/'([^']*)'/g)) add(q[1], 1);
  const L = s.match(/const LINES = \{[\s\S]*?\n\};/), Q = s.match(/const REDEN = \{[\s\S]*?\n\};/), B = s.match(/BELOW = \[[^\]]*\]/); if (L) strings(L[0]); if (B) strings(B[0]); if (Q) strings(Q[0]);
}
for (const l of LEVELS.concat(Object.values(UNTEN))) for (const t of l.tips || []) add(t, 1);
const out = [...set].map(([text, tipp]) => ({ id: key(text), text, ...(tipp ? { tipp: 1 } : {}) })), ids = new Set(out.map(s => s.id)); if (ids.size !== out.length) throw Error('Zwei Sätze mit demselben Schlüssel');
module.exports = out;
if (require.main === module) console.log(JSON.stringify(out, null, 1));
