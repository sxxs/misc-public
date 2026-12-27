// Sound: buses, paper noises, combo hits. Synthesised, except the fanfare; music and voices are files.
import { lesen, schreiben } from './speicher.js';
/* What voices, music and fanfare are fetched with. Not the version of the game: raise it only when sound has been rendered again */
export const MEDIEN = '0.10.0';
export let ac = null, bus = {};
let weiss, halle, tuschBuf, tuschBis = 0;
/* seconds until the fanfare has faded far enough for somebody to speak */
export const tuschRest = () => ac && tuschBis ? Math.max(0, tuschBis - ac.currentTime) : 0;
export const an = () => ac && ac.state === 'running';
export function starte(ctx) {
  if (ac) { ac.resume?.(); return; }
  ac = ctx ?? new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const sr = ac.sampleRate;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
  const aus = bus.aus = ac.createGain(); aus.gain.value = leise ? 0 : .8; comp.connect(aus).connect(ac.destination);
  weiss = ac.createBuffer(1, sr * 2, sr); const d = weiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // small theatre room
  const ir = ac.createBuffer(2, sr * 1.7 | 0, sr); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = 0; i < x.length; i++) { const t = i / x.length; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .42 * t); x[i] = lp * Math.pow(1 - t, 3.2) * (i < 300 ? i / 300 : 1); } }
  halle = ac.createConvolver(); halle.buffer = ir; const hv = ac.createGain(); hv.gain.value = .5; halle.connect(hv).connect(comp);
  for (const [n, v, h] of [['musik', GRUND.musik * PEGEL.musik, 0], ['fx', GRUND.fx * PEGEL.fx, .2], ['stimme', GRUND.stimme * PEGEL.stimme, .1]]) { const g = ac.createGain(); g.gain.value = v; g.connect(comp); const s = ac.createGain(); s.gain.value = h; g.connect(s).connect(halle); bus[n] = g; }
  bus.halle = halle; ac.resume?.();
  if (regnet) regen(true);
  fetch('musik/tusch.mp3?v=' + MEDIEN).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { tuschBuf = b; }).catch(() => { });
}
const GRUND = { musik: .5, fx: 1.2, stimme: 1.1 };
export const PEGEL = { musik: 1, fx: 1, stimme: 1 }; try { Object.assign(PEGEL, JSON.parse(lesen('ausreden:pegel'))); } catch { }
export function pegel(n, v) { PEGEL[n] = v; schreiben('ausreden:pegel', JSON.stringify(PEGEL)); if (ac) bus[n].gain.setTargetAtTime(GRUND[n] * v, ac.currentTime, .03); }
/* muted or not is known here from the start: the very first click must not be loud */
let leise = lesen('ausreden:stumm') === '1'; export const istStumm = () => leise;
export function stumm(v) { leise = !!v; schreiben('ausreden:stumm', leise ? '1' : '0'); if (ac) bus.aus.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .03); }
const env = (g, t, a, spitze, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(spitze, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const pan = (x, ziel) => { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(ziel); return p; };

export function rausch(t, { typ = 'bandpass', f = 1200, f2, q = 1, a = .002, d = .1, v = .3, x = 0, ziel = bus.fx } = {}) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = weiss; b.type = typ; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); b.Q.value = q;
  env(g, t, a, v, d); s.connect(b).connect(g).connect(pan(x, ziel)); s.start(t, Math.random() * 1.5); s.stop(t + a + d + .05);
}
export function klang(t, { typ = 'sine', f = 440, f2, a = .003, d = .2, v = .2, cut, x = 0, ziel = bus.fx } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  env(g, t, a, v, d); let k = o; if (cut) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), t + a + d); o.connect(lp); k = lp; } k.connect(g).connect(pan(x, ziel)); o.start(t); o.stop(t + a + d + .05);
}
/* ---------- effects ---------- */
export const fx = {
  taste(i = 0) { const t = ac.currentTime; rausch(t, { f: 2300 + Math.random() * 900, q: 1.4, d: .022, v: .2, x: .1 }); klang(t, { f: 190, f2: 120, d: .035, v: .12 }); },
  falsch() { const t = ac.currentTime; klang(t, { typ: 'triangle', f: 150, f2: 84, d: .1, v: .3, cut: 500 }); rausch(t, { typ: 'lowpass', f: 700, d: .05, v: .2 }); },
  papier(v = 1) { const t = ac.currentTime; for (let i = 0; i < 5; i++) rausch(t + i * .018 * Math.random() * 2, { f: 1800 + Math.random() * 3000, q: .8, d: .05, v: .13 * v, x: Math.random() - .5 }); },
  klatsch() { const t = ac.currentTime; rausch(t, { f: 1100, q: .7, d: .06, v: .42, x: .25 }); klang(t, { f: 210, f2: 95, d: .07, v: .28, x: .25 }); },
  wusch(auf = 1) { const t = ac.currentTime; rausch(t, { f: auf ? 350 : 2200, f2: auf ? 2400 : 300, q: .8, a: .1, d: .25, v: .26 }); },
  vorhang() { const t = ac.currentTime; rausch(t, { typ: 'lowpass', f: 900, f2: 350, a: .25, d: .85, v: .36 }); for (let i = 0; i < 9; i++) rausch(t + i * .085, { f: 3600, q: 7, d: .02, v: .08, x: (i % 2 ? 1 : -1) * .5 }); },
  rums() { const t = ac.currentTime; klang(t, { f: 105, f2: 36, d: .45, v: .75 }); rausch(t, { typ: 'lowpass', f: 420, d: .25, v: .5 }); },
  splat() { const t = ac.currentTime; rausch(t, { f: 700, f2: 210, q: 1.4, d: .16, v: .7 }); klang(t, { f: 300, f2: 70, d: .13, v: .35 }); },
  quak() { const t = ac.currentTime; for (const k of [0, .24, .42]) { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t + k); o.frequency.exponentialRampToValueAtTime(205, t + k + .13); b.type = 'bandpass'; b.frequency.value = 1150; b.Q.value = 4; env(g, t + k, .01, .6, .14); o.connect(b).connect(g).connect(bus.fx); o.start(t + k); o.stop(t + k + .25); } },
  /* burglar alarm of an old museum: a harsh horn in blasts over a furious electric bell; lasts 2 s */
  alarm() {
    const t = ac.currentTime + .02, aus = ac.createGain(), zerr = ac.createWaveShaper(), lp = ac.createBiquadFilter(); aus.gain.value = .33; lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 1.2;
    zerr.curve = Float32Array.from({ length: 512 }, (_, i) => Math.tanh((i / 255.5 - 1) * 3.2)); zerr.connect(lp).connect(aus).connect(bus.fx);
    for (let k = 0; k < 3; k++) { const h = t + k * .66; for (const f of [233, 235.5, 329.6, 466]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .86, h); o.frequency.exponentialRampToValueAtTime(f, h + .06); g.gain.setValueAtTime(0, h); g.gain.linearRampToValueAtTime(.3, h + .015); g.gain.setValueAtTime(.3, h + .43); g.gain.linearRampToValueAtTime(0, h + .47); o.connect(g).connect(zerr); o.start(h); o.stop(h + .5); } }
    for (let z = 0; z < 1.95; z += .052) for (const [m, v] of [[1, .1], [1.51, .07], [2.24, .06], [3.17, .035]]) klang(t + z, { f: 1310 * m, a: .001, d: .15, v, x: .35 });
  },
  klingel() { const t = ac.currentTime; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) klang(t + j * .55 + i * .04, { f: i % 2 ? 1480 : 1180, d: .06, v: .16 }); },
  tuer() { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(150, t + .7); o.frequency.linearRampToValueAtTime(95, t + 1.4); b.type = 'bandpass'; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1900, t + 1.2); b.Q.value = 9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.45, t + .1); g.gain.setValueAtTime(.4, t + 1.1); g.gain.linearRampToValueAtTime(.0001, t + 1.45); o.connect(b).connect(g).connect(bus.fx); o.start(t); o.stop(t + 1.5); },
  zaehl(i) { klang(ac.currentTime, { typ: 'triangle', f: 520 * 2 ** ((i % 4) * 2 / 12), a: .002, d: .09, v: .3 }); },
  xylo() { const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => { klang(t + i * .2, { f, d: .5, v: .3, x: .3 }); klang(t + i * .2, { typ: 'triangle', f: f * 4, d: .06, v: .1, x: .3 }); }); },
  code() { const t = ac.currentTime; [880, 698, 1047].forEach((f, i) => klang(t + i * .16, { typ: 'square', f, d: .09, v: .07, cut: 3200 })); },
  tor() { const t = ac.currentTime; rausch(t, { typ: 'lowpass', f: 320, f2: 700, a: .15, d: 1.1, v: .5 }); for (let i = 0; i < 16; i++) rausch(t + i * .065, { f: 1700, q: 5, d: .03, v: .14 }); },
  fiep() { const t = ac.currentTime; for (const k of [0, .17]) klang(t + k, { f: 2300, f2: 3100, a: .01, d: .08, v: .1, x: -.3 }); },
  // episode 4
  klopf() { const t = ac.currentTime; for (const k of [0, .19, .38]) { klang(t + k, { f: 235, f2: 130, d: .09, v: .6, x: -.1 }); rausch(t + k, { f: 850, q: 1.6, d: .04, v: .4, x: -.1 }); } },
  besen() { const t = ac.currentTime; for (const k of [0, .55]) { rausch(t + k, { f: 1500, f2: 3600, q: .7, a: .12, d: .26, v: .4, x: .3 - k }); rausch(t + k + .05, { f: 5200, q: 2, a: .1, d: .2, v: .1, x: .3 - k }); } },
  wackel() { const t = ac.currentTime; for (let i = 0; i < 4; i++) klang(t + i * .1, { typ: 'triangle', f: i % 2 ? 430 : 380, d: .05, v: .2, x: .2 }); },
  plopp() { const t = ac.currentTime; klang(t, { f: 260, f2: 900, a: .004, d: .07, v: .6, x: .2 }); klang(t + .012, { typ: 'triangle', f: 520, f2: 1300, d: .05, v: .2, x: .2 }); },
  hammer() { const t = ac.currentTime; klang(t, { f: 320, f2: 150, d: .08, v: .7 }); klang(t, { typ: 'triangle', f: 1900, d: .06, v: .14 }); rausch(t, { f: 1300, q: .9, d: .045, v: .5 }); },
  wasser() { const t = ac.currentTime; rausch(t, { typ: 'lowpass', f: 2600, f2: 380, a: .006, d: .6, v: 1 }); klang(t, { f: 160, f2: 45, d: .25, v: .55 }); for (let i = 0; i < 12; i++) klang(t + .15 + i * .055 + Math.random() * .04, { f: 500 + Math.random() * 700, f2: 1100 + Math.random() * 900, d: .045, v: .11, x: Math.random() }); },
  zisch() { const t = ac.currentTime; rausch(t, { typ: 'highpass', f: 3800, a: .03, d: 1.5, v: .28, x: .5 }); rausch(t, { f: 6200, q: 1.5, a: .1, d: 1, v: .14, x: .5 }); },
  applaus(v = 1, n = 90) { const t = ac.currentTime; for (let i = 0; i < n; i++) rausch(t + Math.random() * 1.5, { f: 900 + Math.random() * 1500, q: 1.3, a: .001, d: .035, v: (.16 + Math.random() * .16) * v, x: Math.random() * 1.2 - 1 }); },
  tapp(x = 0) { const t = ac.currentTime; klang(t, { f: 150 + Math.random() * 50, f2: 80, d: .045, v: .13, x }); rausch(t, { f: 800, q: 1, d: .025, v: .06, x }); }, // one foot in a sock
  trappel() { const t = ac.currentTime; for (let i = 0; i < 26; i++) { const x = -1 + i / 13; klang(t + i * .085 + Math.random() * .03, { f: 130 + Math.random() * 60, f2: 70, d: .06, v: .34, x }); rausch(t + i * .085, { f: 700, q: 1, d: .03, v: .14, x }); } },
  wuff() { const t = ac.currentTime; for (const k of [0, .2]) { klang(t + k, { typ: 'sawtooth', f: 420, f2: 210, a: .008, d: .09, v: .3, cut: 1700 }); rausch(t + k, { f: 1100, q: 1.5, d: .06, v: .2 }); } },
  quassel() { const t = ac.currentTime; for (let i = 0; i < 11; i++) { const f = 260 + Math.random() * 240; klang(t + i * .115 + Math.random() * .03, { typ: 'sawtooth', f, f2: f * (.8 + Math.random() * .5), a: .012, d: .075, v: .09, cut: 2400, x: .4 }); } }, // somebody upset at the other end of the line
  // episode 5
  klack(x = 0) { const t = ac.currentTime; klang(t, { typ: 'triangle', f: 640 + Math.random() * 90, f2: 380, d: .045, v: .34, x }); rausch(t, { f: 1500 + Math.random() * 300, q: 3.5, d: .028, v: .42, x }); klang(t + .004, { f: 205, f2: 130, d: .05, v: .28, x }); }, // one wooden key
  knochen(v = 1, x = 0) { const t = ac.currentTime; for (let i = 0; i < 7; i++) { const z = t + i * .038 + Math.random() * .022, f = 720 + Math.random() * 900; klang(z, { typ: 'triangle', f, f2: f * .82, d: .035, v: (.24 - i * .022) * v, x }); rausch(z, { f: f * 2.1, q: 6, d: .02, v: .2 * v, x }); } },
  stapf(x = 0) { const t = ac.currentTime; klang(t, { f: 92, f2: 40, d: .2, v: .42, x }); rausch(t, { typ: 'lowpass', f: 360, d: .09, v: .26, x }); fx.knochen(.55, x); }, // a heavy, careful step
  piep() { const t = ac.currentTime; klang(t, { typ: 'square', f: 1046, a: .004, d: .26, v: .055, cut: 3600, x: .2 }); klang(t, { f: 1046, a: .004, d: .28, v: .09, x: .2 }); }, // reversing
  tuerfaellt() { const t = ac.currentTime; klang(t, { typ: 'sawtooth', f: 88, f2: 150, a: .1, d: .32, v: .12, cut: 1500, x: -.3 }); rausch(t + .12, { f: 500, f2: 1500, q: .8, a: .22, d: .1, v: .2, x: -.3 }); const b = t + .5; klang(b, { f: 112, f2: 34, d: .5, v: .85, x: -.3 }); rausch(b, { typ: 'lowpass', f: 900, d: .22, v: .7, x: -.3 }); klang(b + .16, { f: 140, f2: 60, d: .14, v: .32, x: -.3 }); rausch(b + .16, { f: 900, d: .06, v: .25, x: -.3 }); }, // lands after half a second
  schirmfaellt() { const t = ac.currentTime; rausch(t, { f: 900, f2: 2600, q: .9, a: .08, d: .12, v: .16, x: -.6 }); for (const [z, v] of [[.2, 1], [.31, .5], [.38, .28]]) { klang(t + z, { typ: 'triangle', f: 520, f2: 330, d: .05, v: .34 * v, x: -.6 }); rausch(t + z, { f: 1500, q: 1.6, d: .045, v: .4 * v, x: -.6 }); } },
  hatschi() { // two gasps, then the sneeze at .95 s; the mouth in folge.js follows the same times
    const t = ac.currentTime; for (const [z, f, v] of [[0, 900, .3], [.45, 1300, .42]]) { rausch(t + z, { f, f2: f * 1.9, q: 1.1, a: .16, d: .1, v }); klang(t + z, { typ: 'triangle', f: 165, f2: 230, a: .12, d: .12, v: .12, cut: 900 }); }
    rausch(t + .95, { f: 2600, f2: 700, q: .6, a: .008, d: .34, v: .95 }); klang(t + .95, { f: 170, f2: 48, d: .3, v: .6 });
  },
  stempel() { const t = ac.currentTime; klang(t, { f: 150, f2: 60, d: .11, v: .55 }); rausch(t, { f: 900, q: .7, d: .045, v: .45 }); },
  tusch() { if (tuschBuf) { const q = ac.createBufferSource(); q.buffer = tuschBuf; q.connect(bus.fx); q.start(); tuschBis = ac.currentTime + 1.7; } },
  // episode 8
  /* an old cistern: a pull, a rush, a gurgle, and then it takes its time to fill */
  spuelung() { const t = ac.currentTime; klang(t, { typ: 'triangle', f: 420, f2: 300, d: .05, v: .3, x: -.7 }); rausch(t + .1, { typ: 'lowpass', f: 2400, f2: 420, a: .12, d: 1.7, v: .85, x: -.7 }); rausch(t + .2, { f: 900, f2: 380, q: 1.2, a: .3, d: 1.4, v: .4, x: -.6 }); for (let i = 0; i < 9; i++) klang(t + 1.35 + i * .085, { f: 300 - i * 14 + Math.random() * 60, f2: 150, a: .01, d: .07, v: .2, x: -.7 }); rausch(t + 1.9, { typ: 'highpass', f: 3600, a: .5, d: 1.6, v: .05, x: -.7 }); },
  /* somebody in boots walks over the boards, from left to right */
  schritte() { const t = ac.currentTime; for (let i = 0; i < 5; i++) { const z = t + i * .36 + (i % 2) * .03, x = -.7 + i * .3; klang(z, { f: 118, f2: 46, d: .17, v: .55, x }); rausch(z, { typ: 'lowpass', f: 520, d: .07, v: .34, x }); klang(z + .1, { typ: 'triangle', f: 210 + (i % 3) * 24, f2: 180, a: .02, d: .06, v: .05, x }); } },
  /* old wood under load: a slow, stepping creak */
  knarz(x = 0) { const t = ac.currentTime, o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(46, t); o.frequency.linearRampToValueAtTime(92, t + .34); o.frequency.linearRampToValueAtTime(58, t + .75); b.type = 'bandpass'; b.Q.value = 7; b.frequency.setValueAtTime(520, t); b.frequency.linearRampToValueAtTime(1150, t + .4); b.frequency.linearRampToValueAtTime(700, t + .75); env(g, t, .06, .5, .72); o.connect(b).connect(g).connect(pan(x, bus.fx)); o.start(t); o.stop(t + .85); },
  tropf(v = 1, x = 0) { const t = ac.currentTime; klang(t, { f: 880, f2: 1500, a: .002, d: .05, v: .34 * v, x }); klang(t + .045, { f: 620, f2: 1050, a: .003, d: .075, v: .24 * v, x }); },
  knack(x = 0) { const t = ac.currentTime; for (const [z, v] of [[0, 1], [.07, .5], [.19, .75]]) { rausch(t + z, { f: 1900, q: 1.8, a: .001, d: .035, v: .6 * v, x }); klang(t + z, { typ: 'triangle', f: 330, f2: 120, d: .07, v: .4 * v, x }); } }, // a board cracks, it does not break
  /* a very soft landing on feathers */
  pfumpf(v = 1) { const t = ac.currentTime; rausch(t, { typ: 'lowpass', f: 900, f2: 160, a: .012, d: .42, v: 1 * v, x: -.3 }); klang(t, { f: 130, f2: 52, a: .01, d: .3, v: .5 * v, x: -.3 }); rausch(t + .12, { f: 2600, f2: 1500, q: .6, a: .15, d: .6, v: .07 * v, x: -.3 }); },
  riegel(x = 0) { const t = ac.currentTime; rausch(t, { f: 2600, q: 2, a: .004, d: .05, v: .2, x }); for (const [z, v] of [[.05, 1], [.1, .4]]) { klang(t + z, { typ: 'triangle', f: 980, f2: 620, d: .06, v: .4 * v, x }); klang(t + z, { f: 260, f2: 120, d: .09, v: .6 * v, x }); rausch(t + z, { f: 3000, q: 1.4, d: .03, v: .5 * v, x }); } },
  schirm() { const t = ac.currentTime; rausch(t, { f: 700, f2: 2600, q: .7, a: .05, d: .12, v: .5 }); klang(t + .13, { f: 190, f2: 80, d: .1, v: .5 }); rausch(t + .13, { f: 1500, q: .8, d: .05, v: .5 }); },
  /* the flat hand on a back, with a label in it. Has to be heard over the telephone */
  batsch(x = .3) { const t = ac.currentTime; rausch(t, { f: 1500, q: .5, a: .001, d: .09, v: 1.1, x }); rausch(t, { typ: 'highpass', f: 3200, a: .001, d: .035, v: .5, x }); klang(t, { f: 260, f2: 90, d: .11, v: .7, x }); },
  kritzel() { const t = ac.currentTime; rausch(t, { f: 3000, f2: 4200, q: 2.2, a: .02, d: .09, v: .3, x: .3 }); rausch(t + .15, { f: 3600, f2: 5600, q: 2.2, a: .03, d: .2, v: .34, x: .3 }); }, // a tick with a pencil
  grille(n = 3) { const t = ac.currentTime; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) klang(t + i * .72 + k * .05, { f: 4300 + (k % 2) * 60, a: .008, d: .03, v: .055, x: -.55 }); },
  // episode 9
  /* one twelfth of a second of the alarm clock: called with every step as long as it rings. v .06: under its glass cover */
  rassel(v = .4, x = .3) { const t = ac.currentTime; for (const z of [0, .042]) { klang(t + z, { f: 2090, a: .001, d: .1, v: .17 * v, x }); klang(t + z, { f: 3140, a: .001, d: .07, v: .1 * v, x }); klang(t + z, { f: 4730, a: .001, d: .035, v: .06 * v, x }); rausch(t + z, { f: 2600, q: 3, d: .012, v: .16 * v, x }); } },
  aufziehen(x = .3) { const t = ac.currentTime; for (let i = 0; i < 9; i++) { const z = t + i * .052 + (i > 4 ? .16 : 0); rausch(z, { f: 2900 + i * 70, q: 5, d: .014, v: .42, x }); klang(z, { typ: 'triangle', f: 480 + i * 22, d: .018, v: .14, x }); } },
  glas(x = .3) { const t = ac.currentTime; klang(t, { f: 1960, a: .002, d: .7, v: .16, x }); klang(t, { f: 4110, a: .002, d: .3, v: .06, x }); klang(t, { f: 260, f2: 150, d: .06, v: .3, x }); }, // the cover is put down
  hm(x = -.4) { const t = ac.currentTime; klang(t, { typ: 'triangle', f: 118, f2: 176, a: .05, d: .34, v: .5, cut: 420, x }); klang(t + .02, { f: 236, f2: 350, a: .05, d: .26, v: .1, cut: 500, x }); rausch(t, { typ: 'lowpass', f: 320, a: .05, d: .3, v: .12, x }); }, // somebody under thirteen jumpers, no word
  schnupper(x = 0) { const t = ac.currentTime; for (const z of [0, .3]) rausch(t + z, { f: 1500, f2: 3300, q: 1.1, a: .09, d: .07, v: .34, x }); },
  fliege(x = 0) { const t = ac.currentTime; for (let i = 0; i < 3; i++) klang(t + i * .19, { typ: 'sawtooth', f: 205 + i * 14, f2: 185 + i * 22, a: .05, d: .16, v: .045, cut: 1500, x: x + i * .1 }); },
  tuete(x = 0) { const t = ac.currentTime; for (let i = 0; i < 13; i++) rausch(t + i * .032 + Math.random() * .02, { f: 3400 + Math.random() * 3200, q: 1.6, d: .022, v: .1 + Math.random() * .16, x }); }, // a bin bag
  wolle(v = 1, x = -.4) { const t = ac.currentTime; rausch(t, { typ: 'lowpass', f: 700, f2: 240, a: .05, d: .26, v: .5 * v, x }); rausch(t + .06, { f: 1500, f2: 800, q: .6, a: .06, d: .2, v: .1 * v, x }); }, // jumpers slide
  flupp(x = -.4) { const t = ac.currentTime; fx.wolle(1.3, x); klang(t + .16, { f: 210, f2: 560, a: .004, d: .08, v: .5, x }); rausch(t + .24, { typ: 'lowpass', f: 520, a: .01, d: .22, v: .5, x }); },
  stiefelab(x = 0) { const t = ac.currentTime; for (const z of [0, .34]) { klang(t + z, { f: 190, f2: 430, a: .01, d: .07, v: .3, x }); klang(t + z + .15, { f: 130, f2: 60, d: .1, v: .5, x }); rausch(t + z + .15, { typ: 'lowpass', f: 600, d: .06, v: .3, x }); } },
  // episode 10
  /* small brass castors that want oil: two thin tones that slide, the second one lower */
  quietsch(v = 1, x = 0) { const t = ac.currentTime; for (const [z, f, f2, d] of [[0, 1480, 2050, .2], [.24, 1900, 1360, .26]]) { klang(t + z, { typ: 'triangle', f, f2, a: .04, d, v: .11 * v, x }); klang(t + z, { f: f * 2.01, f2: f2 * 1.98, a: .05, d: d * .8, v: .035 * v, x }); rausch(t + z, { f: f * 1.6, q: 9, a: .03, d, v: .16 * v, x }); } rausch(t, { typ: 'lowpass', f: 260, a: .05, d: .5, v: .3 * v, x }); },
  /* one beat of the alarm clock, tick or tock */
  ticken(tack = false, v = 1, x = -.3) { const t = ac.currentTime; rausch(t, { f: tack ? 1900 : 2700, q: 4, a: .001, d: .02, v: 1 * v, x }); klang(t, { typ: 'triangle', f: tack ? 640 : 880, f2: tack ? 520 : 720, a: .001, d: .035, v: .5 * v, x }); },
  /* marble rubs on marble: an eyelid, a neck */
  knirsch(v = 1, x = .4) { const t = ac.currentTime; for (let i = 0; i < 9; i++) { const z = t + i * .034 + Math.random() * .014; rausch(z, { f: 620 + Math.random() * 900, q: 2.4, a: .003, d: .035, v: (.2 + Math.random() * .25) * v, x }); if (i % 3 === 0) klang(z, { f: 96 + Math.random() * 30, f2: 60, d: .06, v: .3 * v, x }); } },
  /* the door opener: an electric hum, .9 s, then the latch */
  summt(x = -.2) { const t = ac.currentTime; for (const f of [100, 200, 301]) klang(t, { typ: 'sawtooth', f, f2: f * .99, a: .02, d: 1.15, v: f === 100 ? .16 : .07, cut: 1500, x }); klang(t + .85, { typ: 'triangle', f: 900, f2: 560, d: .06, v: .34, x }); rausch(t + .85, { f: 2600, q: 1.6, d: .035, v: .4, x }); },
  /* somebody shakes a door of glass that does not move */
  ruettelt(x = -.2) { const t = ac.currentTime; for (let i = 0; i < 6; i++) { const z = t + i * .125; klang(z, { f: 170, f2: 95, d: .07, v: .42, x }); rausch(z, { f: 900, q: 1.1, d: .04, v: .3, x }); klang(z + .012, { f: 2350 + (i % 2) * 190, a: .001, d: .09, v: .05, x }); } },
  schluessel(x = -.1) { const t = ac.currentTime; for (const z of [0, .09]) klang(t + z, { typ: 'triangle', f: 2300 + z * 3000, d: .07, v: .12, x }); fx.riegel(x); }, // it turns in the lock
  /* a rope is pulled tight */
  spannt(x = 0) { const t = ac.currentTime; klang(t, { typ: 'sawtooth', f: 62, f2: 128, a: .14, d: .2, v: .2, cut: 700, x }); for (let i = 0; i < 6; i++) rausch(t + i * .045, { f: 700 + i * 160, q: 5, a: .004, d: .03, v: .22, x }); klang(t + .3, { f: 150, f2: 92, a: .003, d: .22, v: .34, x }); },
  /* a glass of water in one go: three gulps and the empty glass */
  gluck(x = .4) { const t = ac.currentTime; for (let i = 0; i < 3; i++) { klang(t + i * .27, { f: 210, f2: 430 - i * 40, a: .02, d: .11, v: .5, x }); klang(t + i * .27 + .1, { f: 330, f2: 160, a: .01, d: .07, v: .22, x }); } klang(t + .95, { f: 1700, a: .002, d: .4, v: .1, x }); },
  // episode 11
  /* the radio: two beeps and a little noise */
  funk(x = .1) { const t = ac.currentTime; for (const [z, f] of [[0, 880], [.13, 1175]]) klang(t + z, { typ: 'square', f, a: .004, d: .085, v: .07, cut: 2600, x }); rausch(t + .24, { f: 1700, q: .9, a: .02, d: .2, v: .2, x }); },
  /* one handbrake; v gets smaller from car to car, x runs to the left */
  ratsch(v = 1, x = 0) { const t = ac.currentTime; for (let i = 0; i < 7; i++) { const z = t + i * .026; rausch(z, { f: 1500 + i * 170, q: 4, a: .001, d: .016, v: .55 * v, x }); klang(z, { typ: 'triangle', f: 250 + i * 22, d: .018, v: .2 * v, x }); } klang(t + .19, { f: 170, f2: 95, d: .06, v: .3 * v, x }); },
  tropf(n = 3, x = -.1) { const t = ac.currentTime; for (let i = 0; i < n; i++) { const z = t + i * .26 + (i % 2) * .05; klang(z, { f: 420 + i * 60, f2: 980 + i * 90, a: .003, d: .07, v: .3, x }); klang(z + .07, { f: 700, f2: 380, a: .003, d: .06, v: .1, x }); } },
  /* a man speaks softly into a telephone, no word can be understood */
  murmel(x = -.1) { const t = ac.currentTime; for (const [z, f, d] of [[0, 122, .13], [.17, 138, .1], [.3, 116, .2], [.62, 130, .1], [.75, 108, .24]]) { klang(t + z, { typ: 'sawtooth', f, f2: f * .88, a: .03, d, v: .26, cut: 620, x }); klang(t + z, { f: f * 3.1, f2: f * 2.6, a: .03, d: d * .8, v: .06, x }); } },
  /* episode 12. A telephone, a starter made of whispers that never catches, chairs in the grass */
  klingeln(x = .3) { const t = ac.currentTime; for (let i = 0; i < 6; i++) klang(t + i * .075, { typ: 'triangle', f: i % 2 ? 1175 : 988, a: .004, d: .07, v: .16, x }); },
  anlasser() { const t = ac.currentTime; let z = 0; for (let i = 0; i < 26; i++) { const p = i / 25, takt = .21 - Math.sin(p * Math.PI) * .12, x = .4 - p * .9; rausch(t + z, { f: 1500 + (i % 2) * 500, f2: 900, q: 1.6, a: .02, d: takt * .7, v: .3, x }); klang(t + z, { typ: 'sawtooth', f: 105 + Math.sin(p * Math.PI) * 55, f2: 88, a: .012, d: takt * .75, v: .1, cut: 900, x }); z += takt; } rausch(t + z, { f: 700, f2: 260, a: .02, d: .5, v: .22, x: -.5 }); },
  /* episode 13: the box says no. The toothbrush, also far away in the radio. A blanket or a blind. One cricket */
  brumm(x = .4) { const t = ac.currentTime; for (const [d, f] of [[0, 98], [.24, 73]]) { klang(t + d, { typ: 'sawtooth', f, a: .012, d: .24, v: .3, cut: 620, x }); klang(t + d, { typ: 'square', f: f * 1.012, a: .012, d: .24, v: .13, cut: 420, x }); } },
  schrubb(x = 0, fern) { const t = ac.currentTime, v = fern ? .1 : .19; rausch(t, { f: fern ? 1900 : 2700, f2: fern ? 1500 : 3500, q: fern ? 2.6 : 1.3, a: .02, d: .075, v, x }); rausch(t + .12, { f: fern ? 1500 : 3300, f2: fern ? 1900 : 2400, q: fern ? 2.6 : 1.3, a: .02, d: .07, v: v * .8, x }); },
  stoff(x = 0) { const t = ac.currentTime; rausch(t, { typ: 'lowpass', f: 1400, f2: 420, a: .08, d: .34, v: .3, x }); rausch(t + .09, { f: 2600, f2: 1300, q: .7, a: .06, d: .22, v: .06, x }); },
  grille13(x = 0) { const t = ac.currentTime; for (let i = 0; i < 3; i++) klang(t + i * .065, { f: 4300 + i * 25, a: .008, d: .04, v: .02, x }); },
  scharren(x = 0) { const t = ac.currentTime; rausch(t, { f: 1100, f2: 700, q: 1.1, a: .05, d: .22, v: .24, x }); klang(t + .05, { typ: 'sawtooth', f: 190, f2: 150, a: .03, d: .14, v: .035, cut: 1100, x }); },
  tuerreihe() { const t = ac.currentTime; for (let i = 0; i < 10; i++) { const z = t + i * .1 + (i % 3) * .012, v = 1 - i * .075, x = .5 - i * .13; klang(z, { f: 128 - i * 2, f2: 58, d: .1, v: .5 * v, x }); rausch(z, { typ: 'lowpass', f: 900, d: .055, v: .42 * v, x }); rausch(z + .035, { f: 2300, q: 3, d: .018, v: .2 * v, x }); } }, // ten doors, one after the other, away from us
  tuerknall() { const t = ac.currentTime; klang(t, { f: 118, f2: 38, d: .4, v: .8 }); rausch(t, { typ: 'lowpass', f: 1300, d: .16, v: .75 }); for (let i = 0; i < 9; i++) rausch(t + Math.random() * .028, { f: 1500 + Math.random() * 1700, q: 2, d: .03, v: .24, x: .5 - i * .14 }); }, // the same ten in one bang
  gurte() { const t = ac.currentTime; for (let i = 0; i < 10; i++) { const z = t + i * .062 + (i % 2) * .02, x = .5 - i * .13; rausch(z, { f: 3100, q: 5, d: .014, v: .42, x }); klang(z + .012, { typ: 'triangle', f: 1250 + (i % 3) * 120, d: .03, v: .14, x }); } },
  freizeichen(x = .1) { const t = ac.currentTime; for (const z of [0, .95]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 425; g.gain.setValueAtTime(0, t + z); g.gain.linearRampToValueAtTime(.12, t + z + .02); g.gain.setValueAtTime(.12, t + z + .5); g.gain.linearRampToValueAtTime(0, t + z + .53); o.connect(g).connect(pan(x, bus.fx)); o.start(t + z); o.stop(t + z + .56); } },
  /* a fat knob; far: the second one, out of the radio */
  tock(x = .3, fern = false) { const t = ac.currentTime, v = fern ? .5 : 1; klang(t, { f: fern ? 330 : 205, f2: fern ? 210 : 88, a: .001, d: fern ? .06 : .13, v: .85 * v, x }); rausch(t, { typ: fern ? 'bandpass' : 'lowpass', f: fern ? 1700 : 1000, d: .035, v: .5 * v, x }); },
  /* the whisper that booms from the roof: a howl, then the whole meadow trembles */
  droehn(v = 1) { const t = ac.currentTime; klang(t, { f: 720, f2: 1180, a: .1, d: .22, v: .1 * v }); klang(t, { typ: 'sawtooth', f: 58, f2: 44, a: .05, d: 1.0, v: .5 * v, cut: 420 }); klang(t, { f: 88, f2: 62, a: .04, d: 1.1, v: .6 * v }); rausch(t, { typ: 'lowpass', f: 700, f2: 180, a: .06, d: .9, v: .6 * v }); for (let i = 0; i < 7; i++) rausch(t + .12 + i * .085, { f: 240 + (i % 2) * 90, q: 2, a: .01, d: .06, v: .4 * v }); },
  lautan(x = -.3) { const t = ac.currentTime; klang(t, { f: 150, f2: 70, d: .06, v: .4, x }); for (const z of [0, .05, .16, .2]) rausch(t + z, { f: 2600, q: 1.4, a: .001, d: .02, v: .45, x }); klang(t + .06, { typ: 'sawtooth', f: 100, a: .04, d: .3, v: .06, cut: 700, x }); }, // the loudspeaker is switched on
  summton(x = .4) { const t = ac.currentTime; klang(t, { typ: 'sawtooth', f: 100, a: .005, d: .09, v: .2, cut: 1200, x }); rausch(t, { f: 3200, q: 3, d: .02, v: .3, x }); }, // the lamp flickers
  plaettchen(f = 1047, x = -.4) { const t = ac.currentTime; klang(t, { f, a: .002, d: .55, v: .1, x }); klang(t, { f: f * 2.76, a: .001, d: .16, v: .04, x }); rausch(t, { f: 3000, q: 2, d: .01, v: .1, x }); }, // one plate of the glockenspiel in the van
  wischt(x = -.2) { const t = ac.currentTime; for (const z of [0, .12]) rausch(t + z, { f: z ? 1900 : 1300, f2: z ? 1100 : 2100, q: .8, a: .03, d: .09, v: .32, x }); }, // cloth on a board
  schluesselbund(x = -.1) { const t = ac.currentTime; for (const [z, f] of [[0, 2700], [.07, 3300], [.17, 2500], [.36, 2900], [.6, 2600]]) klang(t + z, { typ: 'triangle', f, d: .08, v: .13 - z * .12, x }); }, // hung on its hook, it swings
  // "Griffe": one paper or wood sound per family, unpitched so that it fits any music; k = chain length
  griff(art, k) {
    const t = ac.currentTime, v = Math.min(1, .55 + k * .07), h = 1 + Math.min(k, 8) * .045;
    if (art === 'stempel') { klang(t, { f: 150 * h, f2: 60, d: .1, v: .4 * v }); rausch(t, { f: 900, q: .7, d: .045, v: .34 * v }); }
    else if (art === 'besen') rausch(t, { f: 1300, f2: 4200 * h, q: .8, a: .05, d: .13, v: .3 * v });
    else if (art === 'blech') { rausch(t, { f: 1050 * h, q: 1.2, d: .05, v: .34 * v }); klang(t, { f: 230 * h, f2: 120, d: .06, v: .2 * v }); }
    else { klang(t, { f: 620 * h, f2: 560 * h, d: .05, v: .2 * v }); rausch(t, { f: 1700 * h, q: 5, d: .03, v: .16 * v }); }
  }
};

/* Rain, outside only: a quiet loop with drops on an umbrella. Switched with the place, starts as soon as there is sound at all */
let regnet = false, schauer = null;
export function regen(an) {
  regnet = an; if (!ac) return; if (!an) { if (schauer) { const { g, q, uhr } = schauer; schauer = null; clearInterval(uhr); g.gain.setTargetAtTime(0, ac.currentTime, .12); q.stop(ac.currentTime + .8); } return; } if (schauer) return;
  const q = ac.createBufferSource(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), g = ac.createGain(); q.buffer = weiss; q.loop = true; a.type = 'highpass'; a.frequency.value = 900; b.type = 'lowpass'; b.frequency.value = 5200; g.gain.value = 0; g.gain.setTargetAtTime(.05, ac.currentTime, .4); q.connect(a).connect(b).connect(g).connect(pan(-.45, bus.fx)); q.start();
  schauer = { g, q, uhr: setInterval(() => { if (ac.state !== 'running') return; /* in the pause the clock stands still and they would pile up */ const t = ac.currentTime; for (let i = 0; i < 3; i++) rausch(t + Math.random() * .3, { f: 900 + Math.random() * 1700, q: 5, d: .025, v: .035 + Math.random() * .05, x: -.3 - Math.random() * .6 }); }, 300) };
}

/* The vacuum cleaner in the hall: a hum with air in it, far enough away to talk over. Off with every change of place, see zimmer.js */
let sauger = null; export function saugen(an) {
  if (!ac || !an && !sauger) return; const t = ac.currentTime; if (!an) { const { g, L, o } = sauger; sauger = null; g.gain.setTargetAtTime(0, t, .14); for (const q of o) q.frequency.setTargetAtTime(40, t, .25); for (const q of L) q.stop(t + 1.2); return; } if (sauger) return;
  const g = ac.createGain(), lp = ac.createBiquadFilter(), n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = .7; ng.gain.value = .55; n.buffer = weiss; n.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(.085, t, .18);
  const o = [98, 196.7, 295].map((f, i) => { const q = ac.createOscillator(), k = ac.createGain(); q.type = 'sawtooth'; q.frequency.setValueAtTime(f * .4, t); q.frequency.setTargetAtTime(f, t, .16); k.gain.value = [.5, .28, .14][i]; q.connect(k).connect(lp); q.start(); return q; }); lp.connect(g); n.connect(bp).connect(ng).connect(g); n.start(); g.connect(pan(-.65, bus.fx)); sauger = { g, L: [...o, n], o };
}

// before the first key press there is no audio context: effects stay silent instead of failing
let still = false; export function lautlos(f) { still = true; try { return f(); } finally { still = false; } } // sets the stage without its noises
for (const k in fx) { const f = fx[k]; fx[k] = (...a) => { if (ac && !still) f(...a); }; }
