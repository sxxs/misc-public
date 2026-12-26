// The shadow is the synthesizer. Nothing here is a finished track: the theft turns the knobs.
//   size of the shadow -> filter (small: muffled, huge: open)      where it stands -> the note it plays
//   speed -> attack (creeping swells, running plucks)              torch close by -> compressor pumps, resonance rises
//   seen -> distortion                                             behind a cupboard -> heard through the cupboard
//   (all of this holds for both pieces; "bass" adds: danger turns the machine into a metal band, see beatBass)
//   loot -> a voice of its own each, large pieces low, small pieces high
let A, on = true, N = {}, next = 0, stepNo = 0, p = { s: 0, x: .5, v: 0, near: 0, sus: 0, hid: 0, voices: [], play: false, still: 0 };
let kind = 'bass', SIX = 60 / 126 / 4; const BPM = { bass: 126, ruhig: 100 }, SCALE = [0, 2, 3, 5, 7, 9, 10], ROOT = 38, CHORDS = [0, 0, 5, 3]; // D dorian
const hz = m => 440 * 2 ** ((m - 69) / 12), note = d => ROOT + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];
const curve = k => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * (1 + k * 24)) / Math.tanh(1 + k * 24); } return c; };
export function unlock() {
  if (A) { if (A.state !== 'running') A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = new C(); } catch { return; }
  const g = v => { const n = A.createGain(); n.gain.value = v; return n; }; N.out = g(on ? .8 : 0); N.out.connect(A.destination); N.lim = A.createDynamicsCompressor(); N.lim.threshold.value = -8; N.lim.ratio.value = 12; N.lim.connect(N.out);
  N.pump = g(1); N.comp = A.createDynamicsCompressor(); N.comp.threshold.value = -14; N.comp.ratio.value = 4; N.comp.attack.value = .004; N.comp.release.value = .16; N.comp.connect(N.pump); N.pump.connect(N.lim);
  N.clean = g(1); N.dirt = g(0); N.shape = A.createWaveShaper(); N.shape.curve = curve(1); N.shape.oversample = '2x'; N.shape.connect(N.dirt); N.clean.connect(N.comp); N.dirt.connect(N.comp);
  N.wood = A.createBiquadFilter(); N.wood.type = 'lowpass'; N.wood.frequency.value = 16000; N.wood.connect(N.clean); N.wood.connect(N.shape); N.lp = A.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 500; N.lp.Q.value = 2; N.lp.connect(N.wood); N.music = g(.9); N.music.connect(N.lp);
  N.del = A.createDelay(1); N.del.delayTime.value = SIX * 3; N.fb = g(.36); const dl = A.createBiquadFilter(); dl.type = 'bandpass'; dl.frequency.value = 1300; dl.Q.value = .5; N.send = g(.32); N.send.connect(N.del); N.del.connect(dl); dl.connect(N.fb); N.fb.connect(N.del); dl.connect(N.lp);
  N.del.delayTime.value = SIX * 3;
  N.fuzz = g(3.5); const fz = A.createWaveShaper(), cab = A.createBiquadFilter(), body = A.createBiquadFilter(); fz.curve = curve(1.6); fz.oversample = '2x'; cab.type = 'lowpass'; cab.frequency.value = 3400; cab.Q.value = .9; body.type = 'highpass'; body.frequency.value = 75; N.amp = g(.30); N.fuzz.connect(fz); fz.connect(cab); cab.connect(body); body.connect(N.amp); N.amp.connect(N.wood);
  N.bite = g(2.4); const bt = A.createWaveShaper(); N.bitelp = A.createBiquadFilter(); const bh = A.createBiquadFilter(), bo = g(.5); bt.curve = curve(.5); bt.oversample = '2x'; bh.type = 'highpass'; bh.frequency.value = 190; N.bitelp.type = 'lowpass'; N.bitelp.frequency.value = 900; N.bitelp.Q.value = 3; N.bite.connect(bt); bt.connect(bh); bh.connect(N.bitelp); N.bitelp.connect(bo); bo.connect(N.wood); // small speakers play no 41 Hz: overtones carry the bass there
  // amplifier and speaker for the power chords
  N.sfx = g(.8); N.sfx.connect(N.lim); N.an = A.createAnalyser(); N.an.fftSize = 512; N.an.smoothingTimeConstant = .72; N.pump.connect(N.an); N.spec = new Uint8Array(256);
  const b = N.noise = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = A.currentTime + .08; A.resume();
}
function tone(t, f, { type = 'sawtooth', a = .005, d = .2, v = .2, det = 0, to = null, out = N.music, echo = false } = {}) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); o.connect(g); g.connect(out); if (echo) g.connect(N.send); o.start(t); o.stop(t + a + d + .02); }
function hiss(t, { f = 6000, q = 1, d = .04, v = .1, type = 'bandpass', out = N.music } = {}) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = N.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .8, d + .05); }
const PAT = { krone: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0], diamant: [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0], vase: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], ente: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], schluessel: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0] };
function beat(t, n) {
  const q = n % 16, bar = Math.floor(n / 16) % 4, ch = CHORDS[bar], pulse = p.near;
  N.pump.gain.cancelScheduledValues(t); if (q % 4 === 0) { N.pump.gain.setValueAtTime(1 - pulse * .72, t); N.pump.gain.linearRampToValueAtTime(1, t + SIX * 3.2); } // the compressor breathes
  hiss(t, { f: q % 4 ? 5200 : 3200, q: 6, d: .02, v: q % 4 ? .028 : .07, out: N.wood }); // the clock on the wall
  if (!p.play) return; if (q === 0 || q === 10) tone(t, 92, { type: 'sine', to: 40, d: .2, v: .5, out: N.wood }); if (q % 8 === 4 && p.voices.length) hiss(t, { f: 1700, q: .8, d: .11, v: .16, out: N.wood });
  // the shadow's own voice: place = note, speed = attack, size = filter
  const moving = p.v > .12, a = .004 + (1 - Math.min(1, p.v)) * .34; if (moving ? q % (p.v > .6 ? 1 : 2) === 0 : q === 0) { const deg = ch + 7 + Math.round(p.x * 13), f = hz(note(moving ? deg + [0, 2, 4, 2][q / (p.v > .6 ? 1 : 2) % 4 | 0] : ch + 7)), v = moving ? .13 : .07, d = moving ? .10 + a * 1.4 : 1.6; tone(t, f, { a: moving ? a : .5, d, v, det: -7, echo: true }); tone(t, f, { a: moving ? a : .5, d, v, det: 7, type: 'square' }); }
  if (q % 8 === 0) tone(t, hz(note(ch) - (ch > 4 ? 12 : 0)), { type: 'triangle', a: .03, d: .7, v: .34 });
  for (const { kind, size } of p.voices) if (PAT[kind][q]) { const oct = Math.round(Math.log2(.55 / size) * 1.1), deg = ch + [0, 4, 2, 6, 4, 7, 2, 4][(q * 5 + n / 16 | 0) % 8], f = Math.min(5200, hz(note(deg) + 24 + 12 * oct)); if (kind === 'diamant') { tone(t, f, { type: 'sine', d: .5, v: .13, out: N.wood, echo: true }); tone(t, f * 2.76, { type: 'sine', d: .12, v: .05, out: N.wood }); } else if (kind === 'ente') { tone(t, f * .8, { type: 'square', to: f * 1.25, d: .07, v: .08, out: N.wood }); } else if (kind === 'vase') tone(t, f, { type: 'triangle', a: .01, d: .35, v: .2, out: N.wood }); else tone(t, f, { type: 'sawtooth', d: .12, v: .1, echo: true }); }
}
// The driving piece, E minor, two bars. Standing still: the bass throbs in eighths. Moving: the riff runs in sixteenths, the place on the wall lifts its accents.
// First loot: snare. Torch close: gallop of kick and muted power chords. Seen: the chords ring open, with the flat fifth
const RIFF = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 3, 5, 6, 7, 0, 0, 12, 0, 0, 10, 0, 7, -4, -4, 8, -4, -2, -2, 10, 11], E1 = 28, ACC = [12, 15, 17, 19, 22, 24], CH = [0, 0, 0, 0, 0, 0, -4, -2];
function kick(t, v) { tone(t, 150, { type: 'sine', to: 44, d: .19, v, out: N.wood }); hiss(t, { f: 3400, q: .7, d: .012, v: v * .35, out: N.wood }); }
function beatBass(t, n) {
  const q = n % 16, r = n % 32, near = p.near, seen = p.sus > .3, run = p.v > .12, gallop = q % 4 !== 1;
  N.pump.gain.cancelScheduledValues(t); if (q % 4 === 0) { N.pump.gain.setValueAtTime(.55 - near * .15, t); N.pump.gain.linearRampToValueAtTime(1, t + SIX * 2.4); }
  if (!p.play) { if (q % 4 === 0) hiss(t, { f: 3200, q: 6, d: .02, v: .06, out: N.wood }); if (q % 8 === 0) tone(t, hz(E1 + 12), { a: .01, d: .5, v: .16 }); return; }
  if (q % 4 === 0 || (near > .45 && gallop)) kick(t, q % 4 === 0 ? .48 : .28); if (q % 4 === 2) hiss(t, { f: 8200, q: .8, d: .045, v: .11, out: N.wood }); else if (run) hiss(t, { f: 9500, q: 1, d: .018, v: .045, out: N.wood });
  if (p.voices.length && q % 8 === 4) { hiss(t, { f: 1900, q: .6, d: .13, v: .30, out: N.wood }); tone(t, 210, { type: 'triangle', to: 130, d: .09, v: .22, out: N.wood }); }
  if (run || q % 2 === 0) { const hi = RIFF[r] >= 7, m = E1 + (run ? RIFF[r] : (r >= 24 ? -4 : 0)) + (run && hi && p.x > .5 ? 12 : 0), d = run ? .09 : .13, f = hz(m); tone(t, f * 2, { d, v: .34, out: N.bite }); tone(t, f, { type: 'square', d: d * 1.2, v: .24, det: 6, out: N.bite }); tone(t, f, { type: 'sine', d: d * 1.3, v: .20, out: N.wood }); }
  if (run && p.v > .35 && (q === 3 || q === 6 || q === 11)) tone(t, hz(E1 + 24 + ACC[Math.min(5, p.x * 6 | 0)]), { type: 'square', d: .11, v: .07, echo: true });
  if (near > .45 || seen) { const c = E1 + 12 + CH[(n / 8 | 0) % 8], open = seen && q % 8 === 0; if (open || (!seen && gallop) || (seen && gallop && q % 8 > 3)) for (const [k, v] of [[0, .3], [open && q === 8 ? 6 : 7, .24], [12, .18]]) for (const det of [-6, 7]) tone(t, hz(c + k), { det, d: open ? SIX * 5 : .055, v: v * (seen ? 1 : near * .8), out: N.fuzz }); }
  for (const { kind: k, size } of p.voices) if (PAT[k][q]) { const m = E1 + 36 + Math.round(Math.log2(.55 / size)) * 12 + [0, 7, 3, 10, 12, 7, 15, 10][(q * 3 + (n >> 4)) % 8]; tone(t, Math.min(4200, hz(m)), { type: k === 'diamant' ? 'sine' : k === 'vase' ? 'triangle' : 'square', d: .09, v: k === 'diamant' || k === 'vase' ? .12 : .055, out: N.wood, echo: true }); }
}
export const style = k => { kind = k; SIX = 60 / BPM[k] / 4; if (A) { N.del.delayTime.value = SIX * 3; stepNo = 0; } };
export function set(o) { Object.assign(p, o); if (!A || A.state !== 'running') return; const t = A.currentTime, k = (n, v, c = .06) => n.setTargetAtTime(v, t, c); k(N.lp.frequency, 240 * 2 ** (p.s * 5.0)); k(N.lp.Q, 1.5 + p.near * 9); k(N.bitelp.frequency, 620 * 2 ** (p.s * 2.6)); k(N.bitelp.Q, 3 + p.near * 5); k(N.wood.frequency, p.hid > .5 ? 520 : 16000, .09); k(N.dirt.gain, Math.min(1, p.sus * 1.5) * .55, .03); k(N.clean.gain, 1 - p.sus * .7, .03); const heavy = kind === 'bass'; k(N.comp.threshold, -12 - p.near * (heavy ? 7 : 26)); k(N.comp.ratio, 3 + p.near * (heavy ? 5 : 14)); // the driving piece must not lose its force when the torch comes
  if (next < t - .3) next = t + .05; while (next < t + .14) { (kind === 'bass' ? beatBass : beat)(next, stepNo++); next += SIX; } }
const out = [0, 0, 0, 0, 0, 0, 0, 0];
export function bands() { if (!A || A.state !== 'running') return null; N.an.getByteFrequencyData(N.spec); for (let i = 0; i < 8; i++) { const a = Math.floor(1.6 ** (i + .6)), b = Math.max(a + 1, Math.floor(1.6 ** (i + 1.9))); let m = 0; for (let j = a; j < b; j++) m = Math.max(m, N.spec[j]); out[i] = (m / 255) ** 1.6 * 1.15; } return out; }
export const mute = v => { on = !v; if (A) N.out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .02); };
export function sfx(e, q = {}) { if (!A || A.state !== 'running') return; const t = A.currentTime + .005, o = N.sfx;
  if (e === 'touch') hiss(t, { f: 2600, q: 2, d: .12, v: .09, out: o });
  if (e === 'grab') { hiss(t, { f: 900, q: 1, d: .16, v: .2, out: o }); const f = 330 * 2 ** (q.s / 1.7); [0, 7, 12].forEach((k, i) => tone(t + .05 + i * .045, f * 2 ** (k / 12), { type: 'sine', d: .4, v: .16, out: o })); tone(t, 200 / q.s, { type: 'sine', to: 50, d: .25, v: .5, out: o }); }
  if (e === 'hm') { tone(t, 150, { type: 'triangle', a: .02, to: 210, d: .16, v: .4, out: o }); } if (e === 'step') hiss(t, { f: 260 + Math.random() * 90, q: 3, d: .05, v: .16, out: o });
  if (e === 'open') { [0, .09, .2].forEach((k, i) => hiss(t + k, { f: 1500 + i * 700, q: 9, d: .06, v: .5, out: o })); tone(t + .3, 70, { d: .7, to: 45, v: .3, out: o }); } if (e === 'toosmall' || e === 'drop') { tone(t, 1900, { type: 'sine', d: .2, v: .2, out: o }); tone(t + .1, 1500, { type: 'sine', d: .3, v: .15, out: o }); }
  if (e === 'caught') { [50, 51, 57, 62.5].forEach(m => tone(t, hz(m), { d: 1.3, v: .2, to: hz(m - 14), out: N.shape })); hiss(t + .55, { type: 'highpass', f: 3000, d: .25, v: .35, out: o }); }
  if (e === 'out') { [0, 2, 4, 7, 9, 11, 14].forEach((d, i) => tone(t + i * .07, hz(note(d + 14)), { type: 'triangle', d: .7, v: .16, out: o })); } }
export const hush = v => { p.play = !v; };
export const debug = () => ({ A, N, p });
