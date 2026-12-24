// Trollchen 2 - the score. Three hooks; the underworld plays the current hook backwards, as slow dub with scratching.
// The older tracks in audio.js still serve as variations in later worlds ('alt').
// Bars are 16 steps: a note name starts a note, "." holds it, "x" is silence, "!" the honk in place of the note everybody expects, "?" a shout.
(function () {
'use strict';
const A = TAudio, N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, hz = m => 440 * Math.pow(2, (m - 69 + A.shift) / 12);
const CH = { Am: [45, 57, 60, 64], Dm: [50, 57, 62, 65], E7: [40, 56, 59, 62], F: [41, 57, 60, 65], G: [43, 55, 59, 62], C: [48, 55, 60, 64] };
const SONGS = [
  { name: 'Schleicher', bpm: 128, sw: .54, lead: 'quetsch', skank: [2, 6, 10, 14], K: 'x.......x.....x.', S: '....x.......x...', H: '..x...x...x...xx', bass: 'r...5...r...5.7.',
    A: 'Am|E7|Am|Dm E7|Am|E7|Am|E7 Am', a: ['a4 . . c5 . . e5 . ds5 . e5 . c5 . . x', 'gs4 . . b4 . . e5 . ds5 . e5 . b4 . . x', 'a4 . . c5 . . e5 . ds5 . e5 . a5 . . x', 'f5 . e5 . d5 . c5 . b4 . . x ! x x x', 1, 2, 3, 'f5 . e5 . d5 . b4 . a4 . x x ? x ? x'],
    B: 'F|G|C|Am|F|G|E7|E7', b: ['c5 . . f5 . . a5 . . . g5 . f5 . . x', 'd5 . . g5 . . b5 . . . a5 . g5 . . x', 'e5 . . g5 . . c6 . . . b5 . g5 . . x', 'a5 . . e5 . . c5 . . . . . x x x x', 1, 2, 'gs5 . . b5 . . d6 . . . c6 . b5 . . x', 'e5 x e5 x e5 x x x ! x x x x x x x'] },
  { name: 'Nänänä', bpm: 106, sw: .5, lead: 'chor', skank: [], K: 'x.x...x.x.x.....', S: '....x.......x...', H: '..x...x...x...x.', bass: 'r.r...r.r.r...7.',
    A: 'Am|Am|F|G|Am|Am|Dm G|Am', a: ['a4 . a4 . c5 . a4 . g4 . a4 x x x x x', 'x x x x a4 . c5 . d5 . c5 . a4 . x x', 'a4 . a4 . c5 . a4 . g4 . f4 x x x x x', 'x x x x g4 . a4 . b4 . x x ! x x x', 1, 'x x x x a4 . c5 . e5 . d5 . c5 . x x', 'd5 . d5 . c5 . a4 . b4 . a4 . g4 . . x', 'a4 . . . x x x x ? x x x ? x x x'],
    B: 'C|G|Am|F|C|G|F|E7', b: ['e5 . . e5 . . d5 . c5 . . . d5 . . .', 'd5 . . d5 . . c5 . b4 . . . g4 . . .', 'c5 . . c5 . . b4 . a4 . . . c5 . . .', 'a4 . . . c5 . . . f5 . . . e5 . d5 .', 1, 2, 'a4 . c5 . f5 . a5 . g5 . f5 . e5 . d5 .', 'e5 . . . gs5 . . . b5 x x x ! x x x'] },
  { name: 'Disco', bpm: 122, sw: .5, lead: 'synth', skank: [4, 7, 12, 15], K: 'x...x...x...x...', S: '....x.......x...', H: '..x...x...x...x.', bass: 'r.8.r.8.r.8.r.8.',
    A: 'Am|F|C|G|Am|F|C|G Am', a: ['e5 x e5 e5 x e5 x d5 . c5 . d5 . x x x', 'c5 x c5 c5 x c5 x a4 . c5 . d5 . x x x', 'e5 x e5 e5 x e5 x g5 . e5 . d5 . x x x', 'd5 x d5 d5 x b4 x x ! x x x ? x ? x', 1, 2, 'e5 . g5 . a5 . g5 . e5 . d5 . c5 . . x', 'd5 . b4 . g4 . b4 . a4 . x x ? x ? x'],
    B: 'F|G|Am|C|F|G|E7|E7', b: ['a5 . . g5 . . f5 . . . e5 . f5 . . .', 'g5 . . f5 . . d5 . . . b4 . d5 . . .', 'e5 . . d5 . . c5 . . . b4 . c5 . . .', 'g5 . . . e5 . . . c5 . . . . x x x', 1, 2, 'gs4 . b4 . d5 . e5 . gs5 . b5 . d6 . b5 .', 'e5 x x x x x x x ! x x x x x x x'] },
];
const midi = s => { const m = /^([a-g])(s?)(\d)$/.exec(s); return m && 12 * (+m[3] + 1) + N[m[1]] + (m[2] ? 1 : 0); };
function bars(list) { const o = []; for (const b of list) { if (typeof b === 'number') { o.push(o[b - 1]); continue; } const k = b.split(' '), r = []; if (k.length !== 16) throw Error('bar has ' + k.length + ' steps: ' + b); k.forEach((q, i) => { if (q === '!' || q === '?') r.push([i, q, 4]); else if (midi(q)) { let l = 1; while (k[i + l] === '.') l++; r.push([i, midi(q), l]); } }); o.push(r); } return o; }
const prog = s => s.split('|').map(b => { const k = b.split(' '); return [CH[k[0]], CH[k[1] || k[0]]]; });
for (const s of SONGS) {
  s.a = bars(s.a); s.b = bars(s.b); s.A = prog(s.A); s.B = prog(s.B); for (const k of 'KSH') s[k] = [...s[k]].map(c => c === 'x');
  // below: the first four bars from back to front at half speed, with their chords
  s.rev = s.a.slice(0, 4).flatMap((b, i) => b.filter(n => typeof n[1] === 'number').map(n => [128 - 2 * (i * 16 + n[0] + n[2]), n[1] - 12, n[2] * 2])); s.revCh = s.A.slice(0, 4).reverse().flatMap(c => [c[1], c[0]]);
}
const V = {                                          // instruments, all on the buses of audio.js
  quetsch(t, m, l) { const c = A.ctx, f = c.createBiquadFilter(), g = A.env(t, .006, .2, Math.max(.12, l * .95), A.mel), e = t + l + .15; f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(1300, t + .16); f.connect(g); A.osc('sawtooth', hz(m), t, e, f, -9); A.osc('sawtooth', hz(m), t, e, f, 9); A.osc('square', hz(m - 12), t, e, A.quiet(f, .6)); },
  chor(t, m, l, vow = [760, 1700, 2700], v = .5) { const c = A.ctx, g = c.createGain(), e = t + l; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setValueAtTime(v * .85, Math.max(t + .04, e - .05)); g.gain.linearRampToValueAtTime(.0001, e + .03); g.connect(A.mel); vow.forEach((f, i) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(i ? f * .7 : 300, t); b.frequency.linearRampToValueAtTime(f, t + .06); const w = A.quiet(g, [1, .7, .35][i]); b.connect(w); for (const [o, d] of [[0, -14], [0, 11], [-12, 4]]) { const s = A.osc('sawtooth', hz(m + o), t, e + .05, A.quiet(b, .45), d); s.frequency.setValueAtTime(hz(m + o - 1.2), t); s.frequency.exponentialRampToValueAtTime(hz(m + o), t + .05); } }); },
  synth(t, m, l) { A.synth(t, m, l * .85, .115); A.synth(t, m - 12, l * .85, .055); },
  moep(t) { const c = A.ctx, g = A.env(t, .01, .5, .36, A.mel), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(g); const am = A.quiet(f, .6), l = c.createOscillator(), lg = A.quiet(am.gain, .45); l.type = 'square'; l.frequency.setValueAtTime(34, t); l.frequency.linearRampToValueAtTime(20, t + .35); l.connect(lg); l.start(t); l.stop(t + .4); const o = A.osc('sawtooth', 116, t, t + .4, am); o.frequency.exponentialRampToValueAtTime(82, t + .35); },
  hey(t, m) { A.clap(t); V.chor(t, m, .12, [560, 1850, 2600], .45); },
  chord(t, c, v, d) { for (let i = 1; i < 4; i++) { const g = A.env(t, .003, v, d, A.mel), f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; f.connect(g); A.osc('square', hz(c[i] + 12), t, t + d + .05, f, i * 4); } },
  rhodes(t, m, l, v) { const g = A.env(t, .012, v, l, A.mel); A.osc('sine', hz(m), t, t + l + .1, g); A.osc('sine', hz(m) * 2.01, t, t + l * .5 + .1, A.env(t, .004, v * .35, l * .4, A.mel)); },
  bell(t, m, l) { V.rhodes(t, m, Math.max(.5, l), .24); A.osc('sine', hz(m) * 4.02, t, t + .14, A.env(t, .002, .07, .1, A.mel)); },
  sub(t, m, l) { const g = A.env(t, .012, .62, l, A.bassB); A.osc('sine', hz(m), t, t + l + .1, g); A.osc('triangle', hz(m), t, t + l + .1, A.quiet(g, .45)); },
  drip(t, m) { const g = A.env(t, .002, .13, .09, A.mel), o = A.osc('sine', hz(m), t, t + .13, g); o.frequency.exponentialRampToValueAtTime(hz(m) * 1.7, t + .08); },
  // record scratch: filtered noise pushed forth and pulled back
  scratch(t, up, d = .1, to) { const c = A.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = A.env(t, .012, .5, d, to || A.drum); s.buffer = A.noise; b.type = 'bandpass'; b.Q.value = 4; b.frequency.setValueAtTime(up ? 500 : 3200, t); b.frequency.exponentialRampToValueAtTime(up ? 3200 : 450, t + d); s.connect(b); b.connect(g); s.start(t, Math.random() * .7); s.stop(t + d + .05); const o = A.osc('sawtooth', up ? 150 : 520, t, t + d + .03, A.quiet(b, .8)); o.frequency.exponentialRampToValueAtTime(up ? 620 : 120, t + d); },
};
const M = {
  SONGS, V, song: 0, where: 'oben', silent: false,
  bpm() { return this.where === 'unten' ? 80 : SONGS[this.song].bpm; },
  // from the first beat; bar 8 is the full arrangement
  go(where, bar = 0) { this.where = where; this.silent = false; A.step = bar * 16; if (A.ctx) { A.t = A.ctx.currentTime + .06; A.dly.delayTime.setTargetAtTime(3 * A.dur(), A.t, .03); A.padG.gain.setTargetAtTime(0, A.t, .05); A.drum.gain.cancelScheduledValues(A.t); A.drum.gain.setTargetAtTime(1, A.t, .01); A.filter(18000, .04); A.send.gain.setTargetAtTime(where === 'unten' ? .5 : .14, A.t, .1); } },
  stop() { this.silent = true; },
  // many falls in a row: semitones up, then faster (6 % a step); 0, 0 is the normal song
  mood(shift, haste) { A.shift = shift; if (haste === A.haste) return; A.haste = haste; if (A.ctx) A.dly.delayTime.setTargetAtTime(3 * A.dur(), A.ctx.currentTime, .05); },
  // what: 0..2 a hook, or the name of an older track. Keeps playing when nothing changes.
  want(what, where = 'oben') {
    if (typeof what === 'number') { if (!this.silent && this.where === where && this.song === what) return; this.song = what; return this.go(where); }
    if (!this.silent && this.where === 'alt' && (A.next === null ? A.world : A.next) === what) return; this.where = 'alt'; this.silent = false; A.world = what; A.next = null; A.step = 0;
    if (A.ctx) { A.t = A.ctx.currentTime + .06; A.dly.delayTime.setTargetAtTime(3 * A.dur(), A.t, .05); A.padG.gain.setTargetAtTime(.045, A.t, .2); A.send.gain.setTargetAtTime(.25, A.t, .1); A.drum.gain.setTargetAtTime(1, A.t, .01); A.filter(18000, .04); }
  },
  oben(st, t, s, d) {
    const S = SONGS[this.song], bar = (st / 16 | 0) % 32, part = bar >> 3, b8 = bar % 8, B = part === 2, ch = (B ? S.B : S.A)[b8][s >> 3], full = part > 0, brk = B && b8 === 7 && s >= 6;
    if (!brk) {
      if (S.K[s]) A.kick(t); if (S.S[s] && (full || b8 >= 4)) S.lead === 'chor' ? A.clap(t) : A.snare(t); else if (S.S[s]) A.rim(t);
      if (S.H[s]) A.hat(t, .2); else if (full && s % 2) A.hat(t, .05); if (A.near > .1 && s % 2) A.hat(t, .14 * A.near);
      const q = S.bass[s]; if (q !== '.') { let m = ch[0]; while (m > 50) m -= 12; while (m < 38) m += 12; A.bass(t, m + ({ r: 0, 5: -5, 7: 7, 8: 12 }[q]), d * (S.lead === 'synth' ? 1.1 : 1.8)); }
      if (S.skank.includes(s) && (full || b8 >= 2)) V.chord(t, ch, .05, .07);
    }
    for (const n of (B ? S.b : S.a)[b8]) if (n[0] === s) { if (n[1] === '!') V.moep(t); else if (n[1] === '?') V.hey(t, 69); else { V[S.lead](t, n[1], n[2] * d); if (part === 1 || part === 3) { const h = [1, 2, 3].map(i => ch[i]).flatMap(m => [m, m + 12]).filter(m => m < n[1] - 2).sort((x, y) => y - x)[0]; if (h) A.pluck(t, h, 'pluck', .1, 2600); } } }
  },
  unten(st, t, s, d) {
    const S = SONGS[this.song], bar = (st / 16 | 0) % 24, part = bar >> 3, b8 = bar % 8, ch = S.revCh[b8]; let r = ch[0]; while (r > 45) r -= 12; while (r < 33) r += 12;
    if (s === 0 || s === 7 || s === 10) A.kick(t); if (s === 4 || s === 12) { A.rim(t); A.nz(t, .16, 'bandpass', 1300, .7, .22, A.drum); } if (s % 4 === 2 || s === 15) A.hat(t, .1);
    const b = { 0: 0, 3: 0, 7: 12, 10: 0, 13: 7 }[s]; if (b != null) V.sub(t, r + b, d * 2.6);
    if (s === 2 || s === 9) [1, 2, 3].forEach(i => V.rhodes(t + i * .012, ch[i], .55, .075)); if (s === 2) V.rhodes(t, ch[1] + 14, .5, .04);
    if (part !== 1) for (const n of S.rev) if (n[0] === (b8 * 16 + s)) V.bell(t, n[1] + 12, n[2] * d);
    const w = { 1: { 12: 1, 13: 0, 15: 1 }, 3: { 6: 1, 7: 0, 8: 1, 9: 0, 11: 1 }, 5: { 12: 1, 13: 0, 15: 1 }, 7: { 8: 1, 9: 0, 10: 1, 11: 0, 12: 1, 14: 0 } }[b8]; if (w && w[s] != null) V.scratch(t, w[s], d * .9);
    if ((st * 7 + bar * 3) % 11 === 0) V.drip(t, ch[1 + st % 3] + 24);
  },
};
const oldDur = A.dur, oldPlay = A.play;
A.dur = () => (M.where === 'alt' ? oldDur.call(A) : 60 / M.bpm() / 4) / (1 + .06 * A.haste);
A.play = (st, t0) => { if (M.silent) return; if (M.where === 'alt') return oldPlay.call(A, st, t0); if (!A.music) return; const s = st % 16, d = A.dur(), sw = M.where === 'unten' ? .58 : SONGS[M.song].sw, t = t0 + (s % 2 ? (sw - .5) * 2 * d : 0); if (t < A.hush) return; M[M.where](st, t, s, d); };
const init = A.init; A.init = function () { const fresh = !A.ctx; init.call(A); if (fresh && A.ctx) { const w = M.where, q = M.silent; if (w !== 'alt') { M.go(w); M.silent = q; } } };
window.MUSIK = M;
})();
