// The house as a machine that plays itself. All sound is synthesised here, nothing is loaded.
//   the count IS the bass    no count: drums only, quiet     black: full     pale: thin     in the torch circle: gone
//   his height               deeper octave and distortion fade in, the five-metre count is the loudest place of the house
//   the caretaker            his steps are the beat; while he is about, a distorted guitar doubles the riff, louder the closer he is
//   the bat                  a small high voice that answers the riff in its gaps, and in the last eight bars both play together
// Two pieces on one clock (132 a minute): "bass", and "ruhig", the same theme in half time with a shuffle.
import { HOUSE } from './house.js';
import { strength } from './light.js';

export const BPM = 132;
const SIX = 60 / BPM / 4, E2 = 40, E5 = 76;
const hz = m => 440 * 2 ** ((m - 69) / 12), lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

// --- The pieces ---------------------------------------------------------------------------------------------------
// One bar = [root, eight eighths]: number = note of the theme (semitones above E2), "." = root as a short pulse ("ruhig": let it ring), "-" = rest
const A1 = [0, '12 . . 15 . . 14 .'], A2 = [0, '12 . . 7 . . 8 7'], A3 = [0, '12 . . 15 . . 19 .'], ASK = [0, '18 . 17 . 15 . 11 11'], END = [0, '18 . 17 . 15 14 12 -'];
const B = [[5, '. 17 . 17 . 20 . 19'], [5, '. 17 . 16 . 17 . 12'], [0, '. 12 . 12 . 15 . 14'], [0, '. 12 . 11 . 12 . 7'], [1, '. 13 . 13 . 17 . 15'], [1, '. 13 . 12 . 13 . 8'], [-5, '. 7 . 11 . 14 . 17'], [-5, '18 17 16 15 14 13 12 11']];
const R = [[0, '0 . . 3 . . 2 .'], [0, '0 . . -5 . . -4 -5'], [0, '0 . . 3 . . 7 .'], [0, '6 . 5 . 3 . -1 .'], [5, '5 . . 8 . . 7 .'], [5, '5 . . 0 . . 1 0'], [1, '1 . . 5 . . 8 .'], [-5, '7 . 6 . 3 . -1 .']];
const S = [[-4, '-4 . . 3 . . 0 .'], [-4, '-4 . . 3 . 2 0 .'], [5, '5 . . 12 . . 8 .'], [5, '5 . . 12 . 11 8 .'], [0, '0 . . 7 . . 3 .'], [0, '0 . . 7 . 6 3 .'], [-5, '-5 . . 2 . . -1 .'], [-5, '-5 . -5 . -3 . -1 .']];
const read = bars => bars.map(([root, s]) => ({ root, n: s.split(' ').map(c => c === '.' ? '.' : c === '-' ? null : +c) }));
const FORM = { bass: read([A1, A2, A3, ASK, A1, A2, A3, END, ...B, A1, A2, A3, ASK, A1, A2, A3, END]), ruhig: read([...R, ...S, ...R]) }; // 24 bars each
// The bat: [sixteenth, semitones above E5]
const ANSWER = [[2, 7], [3, 7], [4, 8], [5, 7], [8, 3], [9, 3], [10, 2]], RISE = [[2, 0], [6, 2], [10, 3], [14, 7]], CLOSE = [[2, 0], [6, 2], [10, 3], [12, 12]], SLY = [[4, 7], [6, 8], [8, 7], [12, 3]];
const TRIAD = { 5: [12, 8, 5], 0: [12, 7, 3], 1: [13, 8, 5], '-5': [14, 11, 7], '-4': [12, 8, 3] };

const curve = k => { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; };
const ceiling = () => { const n = 4097, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < .7 ? a : .7 + .24 * Math.tanh((a - .7) / .24)); } return c; }; // straight up to 0.7, never above 0.94

/** opt.ctx: an OfflineAudioContext for measuring; then nothing runs by itself, frame() has to be called often enough. */
export function createAudio(opt = {}) {
  let C = null, N = null, muted = false, paused = false, kind = 'bass', timer = 0, sleep = 0;
  let next = 0, pos = 0, nudge = 0, over = false, darkFor = 9, crash = false, last = null, cartX = null, ratchet = -1, armed = 0, lastSay = -9, seenT = -1, held = 0;
  const p = { on: false, size: 0, black: 1, left: 1, near: 0, about: false, sees: false, held: null, prog: 0, run: 0, pan: 0, live: false };

  // --- Building blocks ---
  const gain = (v, to) => { const n = C.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const filt = (type, f, q, to, db = 0) => { const n = C.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; if (to) n.connect(to); return n; };
  const shaper = (c, over, to) => { const n = C.createWaveShaper(); n.curve = c; n.oversample = over; if (to) n.connect(to); return n; };
  const comp = (th, ra, at, re, to) => { const n = C.createDynamicsCompressor(); n.threshold.value = th; n.ratio.value = ra; n.attack.value = at; n.release.value = re; n.knee.value = 6; n.connect(to); return n; };
  const pan = to => { if (!C.createStereoPanner) return { in: gain(1, to), set() {} }; const n = C.createStereoPanner(); n.connect(to); return { in: n, set: v => turn(n.pan, v, .08) }; };
  const osc = (type, to) => { const o = C.createOscillator(); o.type = type; o.frequency.value = 82; o.connect(to); o.start(); return o; };
  const turn = (param, v, c = .05) => { if (param.was !== undefined && Math.abs(param.was - v) <= Math.abs(v) * .004 + 1e-5) return; param.was = v; param.setTargetAtTime(v, C.currentTime, c); };

  function build() {
    N = {};
    const top = N.top = gain(muted ? 0 : 1, C.destination), roof = shaper(ceiling(), 'none', top); // last in line, so nothing can clip
    N.all = gain(.42, roof); // the curve covers -2..2
    N.ui = gain(.5, roof); const mix = comp(-9, 6, .003, .14, N.all);
    N.music = gain(1, N.level = gain(.6, mix)); N.sfx = gain(1.1, mix); N.pump = gain(1, N.music); // pump: everything but the drums breathes with the kick
    N.drumLp = filt('lowpass', 1500, .5, gain(1, N.music)); N.drums = gain(.4, N.drumLp);
    // the count: two octaves of one mono synth, a resonant filter struck by every note, a clean and a distorted way, then pale and cut
    N.cut = gain(0, N.pump); N.paleHp = filt('highpass', 30, .7, N.cut); N.count = gain(.6, N.paleHp);
    N.clean = gain(.55, N.count); N.dirt = gain(.05, filt('highpass', 95, .6, filt('peaking', 850, .8, filt('lowpass', 3600, .7, N.count), 5)));
    N.lp = filt('lowpass', 300, 5, N.clean); N.lp.connect(N.drive = gain(1.5, shaper(curve(6), '2x', N.dirt)));
    N.vca = gain(0, N.lp); N.mid = gain(.5, N.vca); N.low = gain(.1, N.vca);
    N.o1 = osc('sawtooth', N.mid); N.o2 = osc('square', gain(.5, N.mid)); N.o2.detune.value = 9; N.o3 = osc('sawtooth', N.low); N.o4 = osc('square', gain(.6, N.low)); N.o4.detune.value = -6;
    N.finger = gain(.5, N.count); // long notes of the theme above the pulse
    // the caretaker: one power chord into an amplifier
    N.gtr = gain(0, N.pump); N.cab = filt('lowpass', 3000, .8, filt('peaking', 2100, 1, filt('highpass', 110, .7, N.gtr), 4));
    N.gdrive = gain(5, shaper(curve(9), '2x', N.cab)); N.gvca = gain(0, filt('highpass', 90, .7, N.gdrive));
    N.g = [osc('sawtooth', gain(.3, N.gvca)), osc('sawtooth', gain(.3, N.gvca)), osc('sawtooth', gain(.26, N.gvca)), osc('sawtooth', gain(.2, N.gvca))]; N.g[1].detune.value = 11; N.g[3].detune.value = -7;
    // the bat and its echo
    N.bat = gain(1, N.pump); const echo = C.createDelay(1), back = gain(.34, echo), tint = filt('bandpass', 1500, .5, back); echo.delayTime.value = SIX * 3; echo.connect(tint); tint.connect(gain(.5, N.bat)); N.send = gain(.5, echo);
    // things that sound for as long as they last: a hum for each lamp, the wheels of the cart
    N.hum = HOUSE.lamps.map((l, i) => { const g = gain(0, N.music), f = filt('bandpass', 420 + i * 60, .9, g), o = osc('sawtooth', f); o.frequency.value = hz([52, 55, 47, 59][i % 4]); return g; });
    N.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = N.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    N.roll = gain(0, N.sfx); const s = C.createBufferSource(); s.buffer = N.noise; s.loop = true; s.connect(filt('bandpass', 330, 1.4, N.roll)); s.start();
    N.man = pan(N.sfx); N.here = pan(N.sfx);
    next = C.currentTime + .06;
  }

  // --- Single sounds ---
  function tone(t, f, { type = 'sine', a = .004, d = .2, v = .2, to = 0, det = 0, out = N.here.in, echo = false } = {}) {
    const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); o.detune.value = det;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * .003, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .01);
    o.connect(g); g.connect(out); if (echo) g.connect(N.send); o.start(t); o.stop(t + a + d + .02);
  }
  function hiss(t, { type = 'bandpass', f = 3000, to = 0, q = 1, a = .001, d = .05, v = .2, out = N.here.in } = {}) {
    const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = N.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); b.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * .003, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .01);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .4); s.stop(t + a + d + .02);
  }
  const metal = (t, f, d, v, out = N.here.in, parts = [1, 1.51, 2.27, 2.94, 4.13, 5.62]) => parts.forEach((k, i) => tone(t, f * k, { type: i % 2 ? 'triangle' : 'sine', a: .001, d: d / (1 + i * .35), v: v / (1 + i * .45), out }));
  const keys = (t, f, n, v, out) => { for (let i = 0; i < n; i++) metal(t + i * .047 + Math.random() * .012, f * (1 + (i * 7 % 5) * .09), .16, v * (1 - i / n * .5), out, [1, 1.47, 2.09]); };
  function mumble(t, from, to, d, v, open = 1) { // the caretaker: a buzz through the two resonances of a mouth
    const g = gain(0, N.man.in), o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(from, t); o.frequency.linearRampToValueAtTime(to, t + d);
    o.connect(filt('bandpass', 430 + 260 * open, 5, g)); o.connect(filt('bandpass', 1050 + 200 * open, 7, g));
    g.gain.setValueAtTime(0, t); v *= .75; g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); o.start(t); o.stop(t + d + .02);
  }
  const phase = () => pos + (C.currentTime - next) / SIX; // where the music is, in sixteenths
  const grid = t => { let g = next; while (g - SIX > t + .004) g -= SIX; while (g < t) g += SIX; return g; }; // next sixteenth
  const duck = (t, to, d) => { const g = N.music.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .008); g.setTargetAtTime(1, t + d * .4, d * .3); };

  // --- Instruments of the pieces ---
  function kick(t, v) { // the pitch falls at once, the body stays; the triangle carries it on small speakers
    for (const [type, k, d, vv] of [['sine', 1, .2, v], ['triangle', 3, .07, v * .4]]) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(230 * k, t); o.frequency.setTargetAtTime(51 * k, t, .019); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vv, t + .001); g.gain.setTargetAtTime(0, t + .03, d * .36); o.connect(g); g.connect(N.drums); o.start(t); o.stop(t + d * 2); }
    hiss(t, { f: 3800, q: .7, d: .012, v: v * .5, out: N.drums }); }
  function snare(t, v) { hiss(t, { f: 2100, q: .5, d: .14, v, out: N.drums }); hiss(t, { type: 'highpass', f: 5200, d: .09, v: v * .4, out: N.drums }); tone(t, 260, { type: 'triangle', a: .001, to: 175, d: .1, v: v * .6, out: N.drums }); }
  const hat = (t, v, d = .035) => hiss(t, { type: 'highpass', f: 6800, d, v: v * 2.2, out: N.drums });
  function bassNote(t, m, len, v, bite, slow) { // len in seconds, bite 0..1 opens the filter
    const f = hz(E2 + m), c = slow ? .012 : .004, open = (slow ? 420 : 300) + 420 * p.size + bite * (slow ? 1500 : 1000 + 1500 * p.size);
    for (const o of [N.o1, N.o2]) o.frequency.setTargetAtTime(f, t, c); for (const o of [N.o3, N.o4]) o.frequency.setTargetAtTime(f / 2, t, c);
    N.vca.gain.setTargetAtTime(v, t, .003); N.vca.gain.setTargetAtTime(slow ? v * .25 : 0, t + len * .72, slow ? .12 : .016); if (slow) N.vca.gain.setTargetAtTime(0, t + len * .95, .02);
    N.lp.frequency.setTargetAtTime(open, t, .002); N.lp.frequency.setTargetAtTime(210 + 260 * p.size, t + .018, slow ? .16 : .05 + bite * .05);
  }
  function finger(t, m, len) { const f = hz(E2 + 12 + m), v = (.13 + .05 * p.size) * (m > 20 || kind === 'ruhig' ? .6 : 1); tone(t, f, { type: 'sawtooth', a: .006, d: len, v, det: -8, out: N.finger }); tone(t, f, { type: 'square', a: .006, d: len * .8, v: v * .6, det: 7, out: N.finger }); }
  function chord(t, m, len, v, { fifth = 7, mute = false } = {}) {
    const f = hz(E2 + m); [f, f, f * 2 ** (fifth / 12), f * 2].forEach((x, i) => N.g[i].frequency.setTargetAtTime(x, t, .002));
    N.gvca.gain.setTargetAtTime(v, t, .002); N.gvca.gain.setTargetAtTime(0, t + (mute ? .03 : len * .85), mute ? .014 : .02);
  }
  const chirp = (t, m, v, d = .11) => { const f = hz(E5 + m); tone(t, f * .94, { type: 'square', a: .003, to: f, d: .02, v: v * .3, out: N.bat }); tone(t, f, { type: 'triangle', a: .003, d, v, out: N.bat, echo: true }); };

  // --- One sixteenth ---
  function beatBass(t, n) {
    const q = n % 16, bar = Math.floor(n / 16) % 24, b = FORM.bass[bar], e = b.n[q >> 1], fill = bar % 8 === 7, stop = bar === 15, metalNow = p.about && (p.sees || p.near > .72);
    if (q % 4 === 0) { N.pump.gain.setTargetAtTime(p.on ? .5 : .8, t, .002); N.pump.gain.setTargetAtTime(1, t + .03, .07); }
    // drums
    if (!p.on) { if (q === 0 || q === 6) kick(t, q ? .5 : .75); if (q % 4 === 2) hat(t, .3); if (q === 12) hiss(t, { f: 1700, q: 5, d: .03, v: .8, out: N.drums }); if (bar % 2 && q === 14) hiss(t, { f: 1300, q: 5, d: .03, v: .5, out: N.drums }); }
    else {
      if (q % 4 === 0 && !(stop && q > 8)) kick(t, .7); else if (metalNow && q % 4 !== 1) kick(t, .5); else if (q === 10 && bar % 2) kick(t, .5);
      if (q === 4 || q === 12) snare(t, .95); if (fill && q > 9 && q !== 12) snare(t, .3 + (q - 9) * .08);
      if (q % 4 === 2) hat(t, .3, .07); else if (p.run > .5 || p.held || p.size > .7) hat(t, .13);
      if (crash || (q === 0 && (bar === 8 || bar === 16) && p.size > .3)) { crash = false; hiss(t, { type: 'highpass', f: 4200, d: .9, v: .34, out: N.drums }); metal(t, 2300, .7, .05, N.drums); }
    }
    // the count
    if (p.on) {
      if (q % 2 === 0) { if (e === '.') bassNote(t, b.root, SIX * 1.35, .72, .12); else if (e !== null) { bassNote(t, e, SIX * 2, 1, 1); let hold = 1; while ((q >> 1) + hold < 8 && b.n[(q >> 1) + hold] === '.') hold++; finger(t, e, SIX * 2 * Math.min(3, hold)); } }
      else if (p.run > .5 && b.n[q >> 1] === '.') bassNote(t, b.root, SIX * .7, .5, .05); // he hurries: sixteenths
    }
    // the bat answers; once a lock is open it answers from the start, in the last eight bars both play the theme together
    if (p.on) {
      const v = (p.held ? .15 : .11), say = bar >= 4 || p.prog, in4 = bar % 4;
      if (bar >= 8 && bar < 16) { if (!stop && [0, 3, 6, 8, 11, 14].includes(q)) chirp(t, TRIAD[b.root][[0, 1, 2, 0, 1, 2][[0, 3, 6, 8, 11, 14].indexOf(q)]] - 12, v * .8); }
      else if (say) for (const [at, m] of in4 === 1 ? ANSWER : in4 === 3 ? (fill ? CLOSE : RISE) : bar >= 16 ? b.n.flatMap((x, i) => typeof x === 'number' ? [[i * 2, x - 12]] : []) : []) if (at === q) chirp(t, m, v);
      if (p.prog > 1 && (q === 6 || q === 14)) for (const m of TRIAD[b.root]) tone(t, hz(64 + m), { type: 'sawtooth', d: .07, v: .035, out: N.bat, echo: true });
    }
    // the caretaker's guitar doubles the riff as long as there is a count to double: far away muted eighths, near a gallop, when he sees something open chords
    if (p.about) {
      const him = p.on && p.left > .5, hit = him && typeof e === 'number' && q % 2 === 0, m = hit ? (e > 11 ? e - 12 : e) : b.root;
      if (p.sees && q % 8 === 0) chord(t, b.root, SIX * 5, 1, { fifth: q ? 6 : 7 }); else if (p.sees && q % 8 < 5) { /* let it ring */ } else if (hit) chord(t, m, SIX * 1.8, 1);
      else if (p.near > .45 ? q % 4 !== 1 : q % 2 === 0) chord(t, b.root, SIX, .85, { mute: true });
    }
  }
  function beatRuhig(t0, n) {
    const q = n % 16, bar = Math.floor(n / 16) % 24, b = FORM.ruhig[bar], e = b.n[q >> 1], t = t0 + (q % 4 === 2 ? SIX * .62 : 0); // shuffle; the quarters stay for the steps
    if (q === 0) { N.pump.gain.setTargetAtTime(.8, t, .004); N.pump.gain.setTargetAtTime(1, t + .05, .1); }
    if (q % 4 === 0) hiss(t, { f: q % 8 ? 2300 : 2900, q: 7, d: .022, v: .55, out: N.drums }); // tick, tock
    if (!p.on) { if (q === 0) kick(t, .5); }
    else {
      if (q === 0 || (q === 10 && bar % 2)) kick(t, q ? .35 : .6); if (q === 8) { hiss(t, { f: 2500, q: 1.6, d: .05, v: .5, out: N.drums }); tone(t, 1500, { type: 'triangle', a: .001, to: 900, d: .03, v: .16, out: N.drums }); } // finger snap
      if (q % 4 === 2) hat(t, .13, .05); if (crash) { crash = false; hiss(t, { type: 'highpass', f: 5000, a: .02, d: 1.1, v: .2, out: N.drums }); }
      if (q % 2 === 0 && typeof e === 'number') { let hold = 1; while ((q >> 1) + hold < 8 && b.n[(q >> 1) + hold] === '.') hold++; bassNote(t, e + 12, SIX * 2 * hold, .95, .55, true); finger(t, e + 12, SIX * 1.6 * hold); }
      else if (p.run > .5 && q % 4 === 2) bassNote(t, b.root + 12, SIX, .4, .1);
      const v = p.held ? .13 : .1, in4 = bar % 4;
      if (bar >= 8 && bar < 16) { const i = [2, 6, 10].indexOf(q); if (i >= 0) chirp(t, TRIAD[b.root][i] - 12, v * .8, .3); }
      else if (bar >= 4 || p.prog) for (const [at, m] of in4 === 1 ? SLY : in4 === 3 ? RISE : []) if (at === q) chirp(t, m - 12 + (b.root === 5 ? 5 : 0), v, .3);
    }
    if (p.about) { if (q === 0) chord(t, b.root, SIX * 6, .5, { fifth: p.sees ? 6 : 7 }); else if (q === 8 || q === 10) chord(t, b.root, SIX, .5, { mute: true }); else if (p.near > .45 && q % 2 === 0 && q > 10) chord(t, b.root, SIX, .4, { mute: true }); }
  }

  /** Plan the next moments. Runs by timer, so that a slow picture does not make the music stumble. */
  function plan(ahead = .13) {
    if (!N || paused) return; const now = C.currentTime; if (next < now - .05) { const k = Math.ceil((now + .02 - next) / SIX); next += k * SIX; pos += k; } // after a gap: later in the same grid
    while (next < now + ahead) {
      if (p.live && !over && !muted && next >= now) (kind === 'bass' ? beatBass : beatRuhig)(next, pos);
      const pull = lim(nudge, -.07, .07) * SIX; nudge -= pull / SIX; next += SIX + pull; pos++;
    }
  }

  // --- The state of the house ---
  const off = (a, b) => ((a - b) % 4 + 6) % 4 - 2; // distance from the beat, -2..2 sixteenths
  function look(w, dt) {
    const m = w.man, tc = m && m.torch, on = w.lead >= 0 && !w.over, me = on ? w.head : w.bat;
    p.live = !w.over; p.on = on; p.held = w.held; p.prog = w.locks ? Object.values(w.locks).filter(Boolean).length : 0;
    if (on) {
      p.size = lim(Math.log2(Math.max(1, w.h)) / Math.log2(5.4));
      const armOut = w.arm && w.arm.out > .25, at = armOut ? w.arm : { x: w.head.x, y: w.head.y - w.h * .2 }, dark = tc && { ...tc, on: false }; // what makes him pale besides the torch
      p.black = lim((strength(HOUSE, w.lamps, w.lead, at.x, at.y, w.cart && w.cart.x, w.moon, dark) - .38) / .14);
      let gone = 0; if (tc && tc.on) { // the piece of him the torch takes away; an arm or a head in the circle is all of him
        const r2 = tc.r * tc.r, d2 = (x, y) => (x - tc.x) ** 2 + (y - tc.y) ** 2, dx = w.head.x - tc.x; if (d2(w.head.x, w.head.y) < r2 || (armOut && d2(w.arm.x, w.arm.y) < r2)) gone = 1;
        else if (dx * dx < r2) { const c = Math.sqrt(r2 - dx * dx), len = Math.min(tc.y + c, w.head.y) - Math.max(tc.y - c, w.floor || 0); if (len > 0) gone = lim(len / w.h * 3); }
      }
      p.left = 1 - gone;
    }
    const v = last && last.on === on && dt > 0 ? Math.sqrt((me.x - last.x) ** 2 + (me.y - last.y) ** 2) / dt : 0; p.run += (lim(v / 1.6) - p.run) * Math.min(1, dt * 6); last = { on, x: me.x, y: me.y };
    p.about = !!m && m.mode !== 'sit' && !w.over; p.sees = p.about && (!!m.sees || m.alarm > .3 || m.mode === 'catch');
    if (m) { const dx = m.x - me.x, dy = (m.y + 1 - me.y) * .8; p.near = p.sees ? 1 : lim(1.12 - Math.sqrt(dx * dx + dy * dy) / 7); p.pan = lim(dx / 6, -.8, .8); }
  }

  const snd = {
    /** After the first gesture, and harmless on every later one (a phone call stops the sound on iPhones). */
    start() {
      if (!C) { const X = window.AudioContext || window.webkitAudioContext; C = opt.ctx || null; if (!C) { if (!X) return; try { C = new X(); } catch { return; } } build(); if (!opt.ctx) timer = setInterval(plan, 30); }
      if (!opt.ctx && !paused && C.state !== 'running') C.resume().catch(() => {});
    },
    mute(on) { if (!!on === muted) return; muted = !!on; if (!N) return; const g = N.top.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(muted ? 1 : 0, t); g.linearRampToValueAtTime(muted ? 0 : 1, t + .03); },
    music(k) { if (k !== kind && FORM[k]) { kind = k; pos %= 16; } }, // the steps keep their beat
    pause(on) {
      if (!!on === paused) return; paused = !!on; if (!N) return; clearTimeout(sleep); const g = N.all.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(paused && !over ? 0 : .42, t, .012); // the end may ring out under its card
      if (paused) { held = phase(); if (!opt.ctx) sleep = setTimeout(() => { if (paused) C.suspend().catch(() => {}); }, 8000); } // buttons still click for a while
      else { if (C.state !== 'running' && !opt.ctx) C.resume().catch(() => {}); next = t + (Math.ceil(held) - held) * SIX; pos = Math.ceil(held); } // same place in the bar: the steps stay on the beat
    },
    frame(w, dt = 1 / 60) {
      if (!N || !w) return; const was = p.on; if (seenT < 0 || w.t < seenT) next += off(phase(), w.t * 11 / 75) * SIX; seenT = w.t; look(w, dt);
      if (!w.over) over = false; // above: the beat starts on the clock of the house, 11 beats in 300 ticks
      if (p.on && !was) { if (darkFor > 2.5) { pos = (pos % 4 + 380) % 384; if (pos === 380) pos = 0; crash = true; } darkFor = 0; } // a lamp goes on: the theme begins at once, at its beginning
      if (!p.on) darkFor += dt;
      const s = p.size, slow = kind === 'ruhig';
      turn(N.cut.gain, p.on ? p.left * (.5 + .5 * p.black) : 0, p.on && p.left > .5 ? .025 : .01); turn(N.paleHp.frequency, 30 + 870 * (1 - p.black), .04);
      turn(N.count.gain, .5 + .4 * s, .08); turn(N.mid.gain, .55 - .25 * s, .08); turn(N.low.gain, (slow ? .2 : .06) + .5 * s, .08); turn(N.drive.gain, 1 + 4 * s * (slow ? .6 : 1), .08); turn(N.dirt.gain, (slow ? .22 : .14) + .4 * s * (slow ? .7 : 1), .08); turn(N.clean.gain, .6 - .25 * s, .08); turn(N.lp.Q, 6 - 3 * s, .08);
      turn(N.gtr.gain, p.about && p.live ? ((slow ? .1 : .12) + (slow ? .17 : .27) * p.near) * (p.on && p.left > .5 ? 1 : .6) : 0, .09); turn(N.cab.frequency, 1500 + (slow ? 1000 : 2900) * p.near, .09);
      turn(N.drums.gain, !p.on ? .62 : slow ? .55 : .62 + .1 * s, .03); turn(N.drumLp.frequency, p.on ? 15000 : 3600, .03);
      w.lamps.forEach((l, i) => N.hum[i] && turn(N.hum[i].gain, l.on && !w.over ? .05 / (1 + ((l.x - w.bat.x) ** 2 + (l.y - w.bat.y) ** 2) * .5) : 0, .03));
      N.man.set(p.pan);
      if (w.cart) { const v = Math.abs(w.cart.x - (cartX ?? w.cart.x)) / Math.max(dt, .001); cartX = w.cart.x; turn(N.roll.gain, v < 2 ? lim(v) * .9 : 0, .05); }
      if (w.turning) { const k = Math.floor(w.turning.p * 9); if (k !== ratchet) { ratchet = k; const t = C.currentTime + .004; hiss(t, { f: 1900 + k * 220, q: 6, d: .02, v: 1.1 }); tone(t, 700 + k * 90, { type: 'square', a: .001, d: .018, v: .12 }); } } else ratchet = -1;
      const out = w.arm ? w.arm.out : 0; if (out > .12 && armed <= .12 && p.on) { const t = C.currentTime + .004; tone(t, 240, { type: 'triangle', a: .02, to: 520, d: .11, v: .14 }); hiss(t, { f: 900, to: 2600, q: 1, a: .03, d: .1, v: .12 }); } armed = out;
      plan();
    },
    event(ev, w) {
      if (!N || muted || paused || C.state === 'suspended' && !opt.ctx) return; const t = C.currentTime + .004, e = ev.e, me = w && (w.lead >= 0 ? w.head : w.bat); if (me && ev.x !== undefined) N.here.set(lim((ev.x - me.x) / 6, -.7, .7));
      const own = { hebel: 330, stern: 1320, mond: 990, cart: 160 }[ev.id] || 880; // every thing has its own pitch
      if (e === 'knob') { hiss(t, { f: 3400, q: 2, d: .014, v: 1.6 }); hiss(t + .05, { f: 2300, q: 2, d: .022, v: 1.6 }); tone(t, 620, { type: 'triangle', to: 900, d: .07, v: .24 }); }
      if (e === 'light') {
        if (!ev.on) { tone(t, 620, { type: 'triangle', to: 120, d: .28, v: .4 }); hiss(t, { f: 1600, q: 3, d: .02, v: 1 }); }
        else if (ev.lamp === 'leuchter') { // the big moment
          hiss(t, { f: 700, q: 1, d: .09, v: 1.2 }); metal(t, 190, .5, .3); tone(t + .03, 70, { type: 'sawtooth', a: .3, to: 330, d: .35, v: .28 }); tone(t + .05, 110, { to: 52, d: .7, v: .4 });
          [0, 7, 12, 15, 19, 24, 27, 31].forEach((k, i) => tone(t + .22 + i * .055, hz(E5 + k), { d: .9, v: .17 })); hiss(t + .2, { type: 'highpass', f: 5000, a: .16, d: 1.1, v: .22 });
        } else { metal(t, 2100, .4, .12); tone(t, 330, { type: 'triangle', a: .04, to: 659, d: .25, v: .26 }); }
      }
      if (e === 'grab') { hiss(t, { f: 1100, to: 500, q: 1.2, d: .08, v: .8 }); tone(t, 210, { type: 'triangle', to: 120, d: .1, v: .4 }); const g = grid(t + .02); if (ev.id === 'cart') { tone(g, 190, { type: 'sawtooth', to: 260, d: .22, v: .2 }); } else { metal(g, own, .35, .13); tone(g + SIX, own * 1.5, { d: .3, v: .12 }); } }
      if (e === 'drop') tone(t, 900, { type: 'triangle', to: 260, d: .3, v: .32 });
      if (e === 'clang') { duck(t, .45, .7); const f = ev.id === 'hebel' ? 310 : ev.id === 'stern' ? 620 : 520; metal(t, f, 1.1, .34); hiss(t, { type: 'highpass', f: 2800, d: .5, v: .6 }); metal(t + .16, f * 1.07, .5, .2); metal(t + .27, f * .98, .4, .12); metal(t + .34, f * 1.03, .3, .08); }
      if (e === 'hook') { keys(t, 1980, 3, .1); const g = grid(t + .02); tone(g, 659, { type: 'triangle', d: .16, v: .22 }); tone(g + SIX * 2, 988, { type: 'triangle', d: .35, v: .22 }); }
      if (e === 'turn') { hiss(t, { f: 2600, to: 3800, q: 4, d: .07, v: .7 }); }
      if (e === 'lock') { duck(t, .6, .5); hiss(t, { f: 1200, q: 1.5, d: .04, v: 1.4 }); tone(t, 170, { type: 'triangle', to: 80, d: .14, v: .6 }); hiss(t + .09, { f: 2400, q: 2, d: .03, v: 1.1 }); metal(t, 240, .4, .2); const g = grid(t + .05); [0, 3, 2, 7, 12].forEach((k, i) => tone(g + i * SIX, hz(E5 + k), { type: 'triangle', d: i === 4 ? .6 : .13, v: .22 })); } // the head of the theme, quick
      if (e === 'fade') { hiss(t, { f: 1500, to: 400, q: 1.5, a: .04, d: .34, v: .6 }); tone(t, 330, { type: 'triangle', a: .02, to: 140, d: .3, v: .22 }); }
      if (e === 'wipe') { hiss(t, { type: 'highpass', f: 2500, to: 7000, a: .05, d: .16, v: .5 }); tone(t, 1400, { type: 'sawtooth', to: 180, d: .14, v: .13 }); }
      if (e === 'note' && C.currentTime - lastSay > .25) { lastSay = C.currentTime; if (ev.why === 'bat') { mumble(t, 210, 330, .22, 1.5, 1.6); tone(grid(t), 1319, { type: 'square', d: .3, v: .12, out: N.man.in }); } else if (ev.why === 'noise') { mumble(t, 130, 105, .13, 1.1, .6); mumble(t + .19, 150, 240, .24, 1.3, 1.3); } else if (ev.why === 'count') mumble(t, 240, 150, .3, 1.4, 1.5); else mumble(t, 118, 190, .28, 1.1, .2); } // He! / Hä, was? / Huch! / Hm?
      if (e === 'step') {
        const err = off(phase(), 0); if (p.on) nudge = Math.abs(err) < .2 ? 0 : err * .6; else { next += err * SIX; nudge = 0; } // his feet lead the beat
        const g = Math.abs(err) < .35 ? t : grid(t), v = .8 + 1.4 * p.near; if (p.live) { hiss(g, { f: ev.foot ? 260 : 310, q: 1.6, d: .07, v: 1.7 * v, out: N.man.in }); tone(g, 170, { type: 'triangle', a: .002, to: 75, d: .08, v: .5 * v, out: N.man.in }); hiss(g + .035, { f: 1500, q: 1.5, d: .025, v: .45 * v, out: N.man.in }); }
      }
      if (e === 'bump') { tone(t, 210, { type: 'triangle', a: .002, to: 95, d: .13, v: .6 }); tone(t, 560, { type: 'triangle', a: .002, to: 330, d: .09, v: .5 }); hiss(t, { f: 900, q: 1.2, d: .06, v: 1.6 }); } // he runs his head against it
      if (e === 'nope') { hiss(t, { f: 2100, q: 3, d: .02, v: 1.2 }); metal(t, own, .25, .1); tone(t + .12, 1500, { type: 'triangle', to: 1050, d: .09, v: .2 }); tone(t + .26, 1350, { type: 'triangle', to: 850, d: .13, v: .2 }); } // a peck, and a squeaked no
      if (e === 'poke' && ev.id) { if (ev.id === 'bat') { tone(t, 1700, { type: 'triangle', to: 2500, d: .07, v: .2 }); tone(t + .09, 2200, { type: 'triangle', to: 1500, d: .1, v: .18 }); } else if (ev.id === 'graf') tone(t, 175, { type: 'sawtooth', a: .03, to: 262, d: .24, v: .4 }); else if (ev.id === 'man') mumble(t, 140, 190, .16, 1.1, .5); else metal(t, own, .2, .08); }
      if (e === 'hm' && C.currentTime - lastSay > .25) { lastSay = C.currentTime; mumble(t, 112, 165, .34, .8, .15); } // Hmm?
      if (e === 'chase') { mumble(t, 200, 260, .14, 1.4, 1.6); mumble(t + .2, 240, 170, .22, 1.4, 1.6); }
      if (e === 'pick') { mumble(t, 125, 100, .2, .9, .3); keys(t + .16, own * 1.5, 3, .1, N.man.in); }
      if (e === 'board') { tone(t, 420, { type: 'triangle', to: 260, d: .06, v: .3, out: N.man.in }); keys(t + .03, 1650, 5, .13, N.man.in); }
      if (e === 'cloud') hiss(t, { f: ev.on ? 700 : 420, to: ev.on ? 380 : 900, q: .9, a: .7, d: .9, v: .75 });
      if (e === 'cart' && ev.moving) { tone(t, 620, { type: 'sawtooth', a: .03, to: 890, d: .12, v: .05 }); tone(t + .17, 780, { type: 'sawtooth', a: .02, to: 560, d: .1, v: .045 }); }
      if (e === 'cart' && !ev.moving) hiss(t, { f: 380, q: 1, d: .06, v: .9 });
      if (e === 'hang') { hiss(t, { f: 2900, q: 5, d: .012, v: .8 }); hiss(t + .055, { f: 3300, q: 5, d: .012, v: .7 }); hiss(t + .1, { f: 600, to: 300, q: 1, d: .1, v: .35 }); }
      if (e === 'caught' || e === 'won') snd.end(e);
    },
    /** Comes from the event or from the shell, whichever is first. The next frame of a new night starts the music again. */
    end(kindOfEnd) {
      if (!N || over) return; over = true; p.live = p.on = p.about = false; darkFor = 9; const t = C.currentTime + .004; next = Math.max(next, t);
      for (const g of [N.vca.gain, N.gvca.gain, N.pump.gain]) g.cancelScheduledValues(t); N.vca.gain.setTargetAtTime(0, t, .004); N.gvca.gain.setTargetAtTime(0, t, .004); N.pump.gain.setTargetAtTime(1, t, .01); for (const g of [N.cut, N.gtr, N.roll, ...N.hum]) turn(g.gain, 0, .006);
      if (kindOfEnd === 'caught') { hiss(t, { f: 500, to: 3600, q: 1.3, a: .13, d: .12, v: 1.6 }); hiss(t + .25, { f: 900, q: .8, d: .08, v: 1.6 }); tone(t + .25, 230, { type: 'triangle', to: 70, d: .22, v: .7 }); [0, 1, 2].forEach(i => tone(t + .55 + i * .2, [311, 294, 247][i], { type: 'triangle', to: [300, 280, 160][i], d: i === 2 ? .5 : .13, v: .3 })); }
      else { // the lid creaks, falls shut, and the theme ends in major
        for (let i = 0; i < 9; i++) tone(t + i * .055, 300 + i * 28 + i % 2 * 40, { type: 'sawtooth', d: .04, v: .2 }); tone(t + .62, 190, { type: 'triangle', to: 55, d: .45, v: .9 }); hiss(t + .62, { f: 420, q: .8, d: .2, v: 1.8 });
        [[0, 0], [3, 3], [6, 2], [8, 7]].forEach(([at, m]) => { tone(t + 1.1 + at * SIX, hz(E5 - 12 + m), { type: 'triangle', d: .2, v: .3 }); tone(t + 1.1 + at * SIX, hz(E2 + 12 + m), { type: 'sawtooth', d: .2, v: .12 }); });
        [E2, E2 + 7, E2 + 12, E2 + 16, E2 + 19, E5 - 12, E5, E5 + 4, E5 + 12].forEach((m, i) => tone(t + 1.1 + 12 * SIX + i * .03, hz(m), { type: i < 5 ? 'sawtooth' : 'triangle', d: 1.8, v: i < 5 ? .09 : .13 }));
      }
    },
    /** A button. Heard in the pause too. */
    tick() { if (!N || muted) return; if (C.state === 'suspended') C.resume().catch(() => {}); const t = C.currentTime + .004; tone(t, 1319, { type: 'triangle', a: .001, d: .05, v: .16, out: N.ui }); hiss(t, { f: 3000, q: 2, d: .01, v: .3, out: N.ui }); },
    get beat() { return C ? phase() : 0; }, // in sixteenths, for anything that wants to nod along
    get debug() { return { C, N, p, next, nudge, kind }; },
    stop() { clearInterval(timer); if (C && !opt.ctx) C.close(); C = N = null; },
  };
  return snd;
}
