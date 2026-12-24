// Trollchen 2 - which sentence of the narrator has a recording (stimme/<key>.mp3). The key is a hash of the text:
// change a sentence and it is a silent caption again until it is recorded. The list is written by tools/aufnehmen.mjs.
(function (root) {
'use strict';
const HABE = '';
const key = t => { let a = 5381, b = 52711; for (const c of t) { const n = c.codePointAt(0); a = Math.imul(a, 33) ^ n; b = Math.imul(b, 31) + n; } return (a >>> 0).toString(36) + (b >>> 0).toString(36).slice(0, 4); };
const set = new Set(HABE.split(' ').filter(Boolean)), api = { key, has: t => { const k = key(t); return set.has(k) ? k : ''; }, count: set.size };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TStimme = api;
})(typeof self !== 'undefined' ? self : this);
