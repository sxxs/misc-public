// Web Audio engine: mix graph, instruments, voice pool, ambience. Works on AudioContext and OfflineAudioContext.
export const MAX_VOICES = 28;
export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Click-free envelope: attack, decay towards sustain, release to silence. Returns the stop time.
function env(p, t, a, peak, sus, tau, rel, relAt) {
  p.value = 0;
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + a);
  p.setTargetAtTime(peak * sus, t + a, tau);
  const r = Math.max(relAt, t + a + 0.005);
  p.setTargetAtTime(0, r, rel / 7);
  return r + rel;
}
function osc(e, type, freq, t, end, out, detune = 0) {
  const o = e.ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
  o.connect(out); o.start(t); o.stop(end);
  return o;
}
function gain(e, v, out) {
  const g = e.ctx.createGain(); g.gain.value = v;
  if (out) g.connect(out);
  return g;
}
function filter(e, type, freq, out, q = 0) {
  const f = e.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (out) f.connect(out);
  return f;
}
function noise(e, t, end, out) {
  const s = e.ctx.createBufferSource(); s.buffer = e.noise; s.loop = true;
  s.connect(out); s.start(t, e.rnd() * 1.5); s.stop(end);
  return s;
}
function burst(e, out, t, type, freq, q, a, dur, peak) {       // one filtered noise hit
  const g = gain(e, 0, out);
  const f = filter(e, type, freq, g, q);
  const end = env(g.gain, t, a, peak, 0, dur / 4, 0.02, t + dur);
  return { src: noise(e, t, end, f), end, f };
}

// ---- Karplus-Strong strings, one buffer per third semitone from C2 to C6 ----
const KS_LO = 36, KS_HI = 84;
function ksBuffer(e, midi) {
  const k = Math.max(KS_LO, Math.min(KS_HI, KS_LO + 3 * Math.round((midi - KS_LO) / 3)));
  let b = e.ks.get(k);
  if (b) return b;
  const sr = e.ctx.sampleRate, f = hz(k);
  const N = Math.round(sr / f + 0.5), real = sr / (N - 0.5);      // two-point average: period N - 0.5
  const T = 2.4 - (k - KS_LO) * 0.028;                          // ring time, shorter for high strings
  const len = Math.floor(sr * T);
  const buf = e.ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const r = seeded(k * 97 + 5), line = new Float32Array(N);
  let lp = 0, mean = 0;
  for (let i = 0; i < N; i++) { lp += (r() * 2 - 1 - lp) * 0.32; line[i] = lp; }   // soft hammer
  for (let i = 0; i < 2 * N; i++) { lp += (line[i % N] - lp) * 0.6; line[i % N] = lp; }  // once more, circular
  const pos = Math.max(1, Math.round(N * 0.3)), raw = line.slice();
  for (let i = 0; i < N; i++) { line[i] = raw[i] - raw[(i + pos) % N]; mean += line[i]; }
  let peak = 0;
  for (let i = 0; i < N; i++) { line[i] -= mean / N; peak = Math.max(peak, Math.abs(line[i])); }
  for (let i = 0; i < N; i++) line[i] /= peak;
  const g = Math.pow(10, -3 / (real * T * 1.1));
  for (let i = 0; i < len; i++) {
    const j = i % N, cur = line[j], nxt = line[(j + 1) % N];
    d[i] = cur;
    line[j] = g * 0.5 * (cur + nxt);
  }
  const fade = Math.floor(sr * 0.08);
  for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
  for (let i = 0; i < 110; i++) d[i] *= i / 110;
  b = { buf, freq: real, dur: T };
  e.ks.set(k, b);
  return b;
}

// ---- Felt piano: seven slightly inharmonic partials on two strings, rendered once per third semitone ----
const PIANO_LO = 39, PIANO_HI = 90;
function pianoBuffer(e, midi) {
  const k = Math.max(PIANO_LO, Math.min(PIANO_HI, PIANO_LO + 3 * Math.round((midi - PIANO_LO) / 3)));
  const have = e.pianos.get(k);
  if (have) return have;
  const sr = e.ctx.sampleRate, f = hz(k), T = 2.6 - (k - PIANO_LO) * 0.026, len = Math.floor(sr * T);
  const buf = e.ctx.createBuffer(1, len, sr), d = buf.getChannelData(0), r = seeded(k * 31 + 3);
  [1, 0.55, 0.3, 0.16, 0.1, 0.055, 0.03].forEach((amp, i) => {
    const n = i + 1, fn = n * f * Math.sqrt(1 + 0.0005 * n * n);
    if (fn > sr * 0.4) return;
    for (const cents of [-1.3, 1.1]) {                            // the two strings beat slowly
      const w = 2 * Math.PI * fn * Math.pow(2, cents / 1200) / sr, c = 2 * Math.cos(w);
      let y1 = Math.sin(-w), y2 = Math.sin(-2 * w);
      const tau = T * 0.42 / (1 + 0.55 * i);
      let fast = amp * 0.3, slow = amp * 0.2;                     // quick first decay, then singing on
      const kf = Math.exp(-1 / (sr * tau * 0.28)), ks = Math.exp(-1 / (sr * tau));
      for (let j = 0; j < len; j++) {
        const y = c * y1 - y2; y2 = y1; y1 = y;
        d[j] += y * (fast + slow); fast *= kf; slow *= ks;
      }
    }
  });
  let lp = 0;
  for (let j = 0; j < sr * 0.03; j++) { lp += (r() * 2 - 1 - lp) * 0.09; d[j] += lp * 0.35 * Math.exp(-j / (sr * 0.006)); }   // felt hammer
  for (let j = 0; j < 90; j++) d[j] *= j / 90;
  const fade = Math.floor(sr * 0.1);
  for (let j = 0; j < fade; j++) d[len - 1 - j] *= j / fade;
  const made = { buf, freq: f, dur: T };
  e.pianos.set(k, made);
  return made;
}
// Harmonics of a plucked double bass: the second to fifth carry the pitch on small speakers.
function bassWave(e) {
  return (e.bassWave ||= e.ctx.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.8, 0.55, 0.36, 0.2, 0.1, 0.05])));
}

// Every instrument: (e, out, freq, t, dur, vel) -> { srcs, end }. `out` is the voice gain.
export const INST = {
  box(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const ring = Math.min(1.4, dur + 0.8);
    const end = env(g.gain, t, 0.005, vel, 0, 0.35, 0.25, t + ring);
    const car = osc(e, 'sine', f, t, end, g);
    const idx = 2.2 * Math.min(0.8, 420 / f);                     // gentler on high notes
    const mg = gain(e, 0); mg.connect(car.frequency);
    mg.gain.setValueAtTime(idx * f * 3.5, t); mg.gain.setTargetAtTime(0, t, 0.07);
    return { srcs: [car, osc(e, 'sine', f * 3.5, t, end, mg)], end };
  },
  zither(e, out, f, t, dur, vel) {
    const midi = 69 + 12 * Math.log2(f / 440);
    const k = ksBuffer(e, midi);
    const g = gain(e, 0, out);
    const rate = f / k.freq;
    const end = Math.min(t + k.dur / rate, env(g.gain, t, 0.003, vel, 1, 1, 0.22, t + dur * 0.96));
    const s = e.ctx.createBufferSource(); s.buffer = k.buf; s.playbackRate.value = rate;
    s.connect(g); s.start(t); s.stop(end);
    const body = gain(e, 0, out);                                 // a little fundamental underneath
    env(body.gain, t, 0.006, vel * 0.22, 0, 0.3, 0.2, end - 0.2);
    return { srcs: [s, osc(e, 'sine', f, t, end, body)], end };
  },
  organ(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', Math.min(2200, f * 5), g);
    const end = env(g.gain, t, 0.025, vel, 0.8, 0.15, 0.09, t + dur * 0.92);
    const hi = gain(e, 0.35, lp);
    return { srcs: [osc(e, 'square', f, t, end, lp, -6), osc(e, 'square', f * 2, t, end, hi, 6)], end };
  },
  pad(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', 900, g);
    const end = env(g.gain, t, Math.min(0.4, dur * 0.4), vel, 0.85, 0.5, 0.5, t + dur);
    return { srcs: [osc(e, 'triangle', f, t, end, lp, -7), osc(e, 'triangle', f, t, end, lp, 7)], end };
  },
  tuba(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', 320, g);
    lp.frequency.setValueAtTime(520, t); lp.frequency.setTargetAtTime(260, t + 0.02, 0.09);
    const end = env(g.gain, t, 0.02, vel, 0.55, 0.14, 0.09, t + dur);
    return { srcs: [osc(e, 'sawtooth', f, t, end, lp)], end };
  },
  brass(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', 500, g);
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1800, t + 0.07); lp.frequency.setTargetAtTime(1000, t + 0.08, 0.3);
    const end = env(g.gain, t, 0.035, vel, 0.72, 0.2, 0.1, t + dur * 0.92);
    return { srcs: [osc(e, 'sawtooth', f, t, end, lp, -5), osc(e, 'sawtooth', f, t, end, lp, 5)], end };
  },
  recorder(e, out, f, t, dur, vel) {                             // school recorder: sharp, breathy, squeaks
    const g = gain(e, 0, out);
    const end = env(g.gain, t, 0.04, vel, 0.85, 0.1, 0.06, t + dur * 0.85);
    const o = osc(e, 'triangle', f * Math.pow(2, 25 / 1200), t, end, g);
    if (e.squeak) { o.frequency.setValueAtTime(f * 2.03, t + 0.03); o.frequency.exponentialRampToValueAtTime(f * 1.015, t + 0.19); }
    const lfo = osc(e, 'sine', 4.3 + e.rnd() * 2, t, end, gain(e, 14 + e.rnd() * 14)); 
    const lg = gain(e, 18); lg.connect(o.detune);
    const wob = osc(e, 'sine', 5.1, t, end, lg);
    const ng = gain(e, 0.09, g);
    const bp = filter(e, 'bandpass', f * 2, ng, 2);
    return { srcs: [o, lfo, wob, noise(e, t, end, bp)], end };
  },
  bass(e, out, f, t, dur, vel) {                                 // plucked double bass
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', 850, g, 0);
    lp.frequency.setValueAtTime(950, t); lp.frequency.setTargetAtTime(420, t + 0.02, 0.16);
    const end = env(g.gain, t, 0.009, vel, 0.12, 0.34, 0.12, t + dur);
    const o = e.ctx.createOscillator();
    o.setPeriodicWave(bassWave(e)); o.frequency.setValueAtTime(f, t);
    o.detune.setValueAtTime(28, t); o.detune.setTargetAtTime(0, t, 0.025);   // the string settles
    o.connect(lp); o.start(t); o.stop(end);
    const b = burst(e, out, t, 'bandpass', 700, 1.2, 0.003, 0.03, vel * 0.16);  // finger
    return { srcs: [o, b.src], end };
  },
  arco(e, out, f, t, dur, vel) {                                 // bowed low strings
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', 620, g, 0);
    const end = env(g.gain, t, Math.min(0.14, dur * 0.3), vel, 0.8, 0.4, 0.22, t + dur * 0.96);
    return { srcs: [osc(e, 'sawtooth', f, t, end, lp, -4), osc(e, 'sawtooth', f, t, end, lp, 5)], end };
  },
  strings(e, out, f, t, dur, vel) {                              // string ensemble, vibrato sets in late
    const g = gain(e, 0, out);
    const lp = filter(e, 'lowpass', Math.min(2400, 900 + f * 1.6), g, 0);
    const end = env(g.gain, t, Math.min(0.13, dur * 0.35), vel, 0.86, 0.5, 0.28, t + dur * 0.97);
    const vib = gain(e, 0);
    vib.gain.setValueAtTime(0, t); vib.gain.setTargetAtTime(8, t + 0.3, 0.25);
    const srcs = [-11, -4, 5, 10].map((c) => { const o = osc(e, 'sawtooth', f, t, end, lp, c + e.rnd() * 2); vib.connect(o.detune); return o; });
    return { srcs: [...srcs, osc(e, 'sine', 5.2 + e.rnd() * 0.5, t, end, vib)], end };
  },
  piano(e, out, f, t, dur, vel) {
    const k = pianoBuffer(e, 69 + 12 * Math.log2(f / 440)), rate = f / k.freq;
    const lp = filter(e, 'lowpass', Math.min(6000, 900 + 2600 * Math.min(1.2, vel) + f), out, 0);   // softer = darker
    const g = gain(e, 0, lp);
    const end = Math.min(t + k.dur / rate, env(g.gain, t, 0.003, vel, 1, 1, 0.26, t + dur));
    const src = e.ctx.createBufferSource(); src.buffer = k.buf; src.playbackRate.value = rate;
    src.connect(g); src.start(t); src.stop(end);
    return { srcs: [src], end };
  },
  drone(e, out, f, t, dur, vel) {                                // vacuum cleaner, filtered by the channel
    const g = gain(e, 0, out);
    const end = env(g.gain, t, 0.12, vel, 1, 0.5, 0.15, t + dur);
    return { srcs: [osc(e, 'sawtooth', f, t, end, g, -9), osc(e, 'sawtooth', f, t, end, g, 9)], end };
  },
  brush(e, out, f, t, dur, vel) {
    const a = burst(e, out, t, 'bandpass', 3200, 0.7, 0.012, Math.min(0.3, Math.max(0.08, dur)), vel);
    return { srcs: [a.src], end: a.end };
  },
  bells(e, out, f, t, dur, vel) {                                // sleigh bells: three small hits
    const g = gain(e, 0, out);
    const bp = filter(e, 'bandpass', 6800, g, 5);
    g.gain.value = 0; g.gain.setValueAtTime(0, t);
    [[0, 1], [0.032, 0.6], [0.07, 0.4]].forEach(([d, a]) => {
      g.gain.setTargetAtTime(vel * a, t + d, 0.0018);
      g.gain.setTargetAtTime(0, t + d + 0.008, 0.014);
    });
    const end = t + 0.2;
    return { srcs: [noise(e, t, end, bp)], end };
  },
  kick(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const end = env(g.gain, t, 0.006, vel, 0, 0.07, 0.05, t + 0.22);
    const o = osc(e, 'sine', 110, t, end, g);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    return { srcs: [o], end };
  },
  snare(e, out, f, t, dur, vel) {
    const a = burst(e, out, t, 'bandpass', 1900, 0.6, 0.003, 0.11, vel);
    const g = gain(e, 0, out);
    env(g.gain, t, 0.004, vel * 0.5, 0, 0.025, 0.02, t + 0.07);
    return { srcs: [a.src, osc(e, 'sine', 180, t, a.end, g)], end: a.end };
  },
  wood(e, out, f, t, dur, vel) {
    const g = gain(e, 0, out);
    const end = env(g.gain, t, 0.003, vel, 0, 0.018, 0.02, t + 0.07);
    return { srcs: [osc(e, 'sine', 900, t, end, g)], end };
  },
};

// channel name -> [instrument, level, reverb send, pan]
const CHANNELS = {
  box: ['box', 0.42, 0.25, 0], boxsoft: ['box', 0.085, 0.3, -0.25], zither: ['zither', 0.62, 0.2, 0.12], zacc: ['zither', 0.24, 0.3, -0.2],
  organ: ['organ', 0.14, 0.15, 0], organacc: ['organ', 0.035, 0.15, -0.22], pad: ['pad', 0.06, 0.35, 0.15], tuba: ['tuba', 0.3, 0, 0],
  piano: ['piano', 0.42, 0.18, 0.08], pianoacc: ['piano', 0.17, 0.2, -0.12], strings: ['strings', 0.12, 0.3, 0], arco: ['arco', 0.17, 0, 0],
  brass: ['brass', 0.15, 0.2, 0], brassacc: ['brass', 0.04, 0.2, 0.2], recorder: ['recorder', 0.2, 0.18, 0], bass: ['bass', 0.36, 0, 0],
  drone: ['drone', 0.05, 0.05, 0], brush: ['brush', 0.085, 0.1, 0.25], bells: ['bells', 0.09, 0.2, -0.3], kick: ['kick', 0.34, 0, 0],
  snare: ['snare', 0.09, 0.15, 0.1], wood: ['wood', 0.07, 0.12, -0.3],
};

function reverb(e, out, fb) {
  const input = filter(e, 'highpass', 190, null, -3);              // the low end stays dry and in the middle
  const fbs = [0.029, 0.037, 0.041, 0.053].map((time, i) => {
    const d = e.ctx.createDelay(0.1); d.delayTime.value = time;
    const lp = filter(e, 'lowpass', 3500, null, -3);
    const g = gain(e, fb);
    input.connect(d); d.connect(lp); lp.connect(g); g.connect(d);
    const ret = gain(e, 0.3);
    lp.connect(ret);
    if (e.ctx.createStereoPanner) { const p = e.ctx.createStereoPanner(); p.pan.value = i % 2 ? 0.5 : -0.5; ret.connect(p); p.connect(out); } else ret.connect(out);
    return g.gain;
  });
  return { input, fbs };
}

export function createEngine(ctx) {
  const e = { ctx, voices: [], ks: new Map(), pianos: new Map(), chans: {}, rnd: seeded(2412), dropped: 0, peakVoices: 0, squeak: false };
  const sr = ctx.sampleRate;
  e.noise = ctx.createBuffer(1, sr * 2, sr);
  const nd = e.noise.getChannelData(0), r = seeded(7);
  for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;

  // master: compressor -> 0.8 -> limiter -> soft ceiling at -1.1 dBFS
  const ceil = ctx.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) {
    const x = i / 1024 - 1, a = Math.abs(x);
    const y = a < 0.7 ? a : 0.7 + 0.18 * Math.tanh((a - 0.7) / 0.18);
    curve[i] = Math.sign(x) * y;
  }
  ceil.curve = curve; ceil.connect(ctx.destination);
  const comp = (thr, ratio, att, rel, knee, out) => {
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = thr; c.ratio.value = ratio; c.attack.value = att; c.release.value = rel; c.knee.value = knee;
    c.connect(out);
    return c;
  };
  const limiter = comp(-4, 20, 0.002, 0.12, 0, ceil);
  const master = gain(e, 0.8, limiter);
  const bus = comp(-14, 4, 0.012, 0.25, 8, master);

  e.musicOn = gain(e, 1, bus);
  e.duck = gain(e, 1, e.musicOn);                                // dips under effects that would drown
  // Grey weather is mono: a fade between two fixed paths. Never change channelCount on a running node:
  // in Safari it falls silent for good.
  e.stereo = gain(e, 1, e.duck);
  e.mono = gain(e, 0, e.duck); e.mono.channelCount = 1; e.mono.channelCountMode = 'explicit';
  e.weatherLp = filter(e, 'lowpass', 16000, e.stereo, -3);
  e.weatherLp.connect(e.mono);
  e.musicSum = gain(e, 0.66, e.weatherLp);
  e.dyn = gain(e, 1, e.musicSum);                                // section dynamics
  e.rev = reverb(e, e.dyn, 0.72);
  e.revAmount = gain(e, 1, e.rev.input);
  e.gate = gain(e, 1, e.dyn);                               // lead volume, opened by stars
  e.lead = gain(e, 1, e.gate);
  const leadSend = gain(e, 0.22, e.revAmount);
  e.gate.connect(leadSend);
  const dip = filter(e, 'peaking', 300, e.dyn, 0.9);          // keeps the low mids from getting muddy
  dip.gain.value = -3.5;
  e.acc = gain(e, 1, dip);
  e.sfxOn = gain(e, 1, bus);
  e.sfxSum = gain(e, 0.9, e.sfxOn);
  e.sfxRev = reverb(e, e.sfxSum, 0.68);

  e.droneLp = filter(e, 'lowpass', 260, e.acc, 3);

  // continuous ambience, created on first use
  e.loops = {};
  return e;
}

function channel(e, name, role) {
  const key = role + ':' + name;
  let c = e.chans[key];
  if (c) return c;
  if (!CHANNELS[name]) throw new Error('unknown instrument ' + name);
  const [, level, send, pan] = CHANNELS[name];
  c = gain(e, level);
  let tail = c;
  if (name === 'strings' || name === 'arco') {                    // wood instead of rumble
    const shelf = filter(e, 'lowshelf', name === 'arco' ? 120 : 190, null); shelf.gain.value = -5;
    const body = filter(e, 'peaking', name === 'arco' ? 300 : 620, null, 0.7); body.gain.value = 3.5;
    c.connect(shelf); shelf.connect(body); tail = body;
  }
  if (name === 'strings' || name === 'pad') {                     // the low end belongs to the bass
    const hp = filter(e, 'highpass', 180, null, -3); tail.connect(hp); tail = hp;
  }
  if (CHANNELS[name][0] === 'box') { const hp = filter(e, 'highpass', 460, null, -3); c.connect(hp); tail = hp; }   // bells stay bright
  if (name === 'organ' || name === 'organacc') {                 // shared 5.5 Hz tremolo
    const trem = gain(e, 0.88);
    const depth = gain(e, 0.12); depth.connect(trem.gain);
    const lfo = e.ctx.createOscillator(); lfo.frequency.value = 5.5; lfo.connect(depth); lfo.start(0);
    c.connect(trem); tail = trem;
  }
  if (pan && role !== 'sfx' && e.ctx.createStereoPanner) {
    const p = e.ctx.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p;
  }
  if (role === 'lead') tail.connect(e.lead);
  else {
    tail.connect(name === 'drone' ? e.droneLp : role === 'sfx' ? e.sfxSum : e.acc);
    if (send) { const s = gain(e, send, role === 'sfx' ? e.sfxRev.input : e.revAmount); tail.connect(s); }
  }
  e.chans[key] = c;
  return c;
}

export const channelInput = channel;

// Drop or fade a voice at time t.
function fade(v, t, len = 0.025) {
  const p = v.g.gain;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(0, t, len / 5);
  for (const s of v.srcs) { try { s.stop(t + len * 1.6); } catch { /* already stopped */ } }
  v.end = Math.min(v.end, t + len * 1.6);
}

// Reserve a voice slot at time t; the oldest quiet voice is dropped when all 28 are busy.
export function addVoice(e, t, role, vel, build) {
  const now = e.ctx.currentTime;
  e.voices = e.voices.filter((v) => v.end > Math.min(t, now + 0.3) - 0.02);
  const busy = e.voices.filter((v) => v.t <= t + 0.3 && v.end > t);   // includes notes already queued just ahead
  while (busy.length >= MAX_VOICES) {
    let victim = busy[0];
    for (const v of busy) if (v.vel < victim.vel - 0.02 || (v.vel < victim.vel + 0.02 && v.t < victim.t)) victim = v;
    fade(victim, t);
    busy.splice(busy.indexOf(victim), 1);
    e.voices.splice(e.voices.indexOf(victim), 1);
    e.dropped++;
  }
  const g = e.ctx.createGain();
  const made = build(g);
  const v = { t, end: made.end, vel, g, srcs: made.srcs, role };
  if (made.srcs[0]) made.srcs[0].onended = () => g.disconnect();
  e.voices.push(v);
  e.peakVoices = Math.max(e.peakVoices, busy.length + 1);
  return v;
}

export function play(e, name, role, midi, t, dur, vel) {
  if (CHANNELS[name][0] === 'box') while (midi < 68.5) midi += 12;   // no low bells
  const out = channel(e, name, role);
  return addVoice(e, t, role, vel * CHANNELS[name][1], (g) => {
    g.connect(out);
    return INST[CHANNELS[name][0]](e, g, hz(midi), t, dur, vel);
  });
}

// Lower the music by about 3 dB for `len` seconds.
export function duck(e, t, len = 0.15) {
  const g = e.duck.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(0.7, t, 0.015);
  g.setTargetAtTime(1, t + len, 0.08);
}
export function fadeMusic(e, t, len = 0.35) {
  for (const v of e.voices) if (v.role !== 'sfx' && v.end > t) fade(v, t, len);
}
export const activeVoices = (e) => e.voices.filter((v) => v.t <= e.ctx.currentTime && v.end > e.ctx.currentTime).length;

function loop(e, id) {
  let l = e.loops[id];
  if (l) return l;
  const out = gain(e, 0, e.musicSum);
  const src = e.ctx.createBufferSource(); src.buffer = e.noise; src.loop = true;
  if (id === 'rain') {
    const hp = filter(e, 'highpass', 500, null), lp = filter(e, 'lowpass', 2600, out);
    hp.connect(lp); src.connect(hp);
  } else {                                                       // wind
    const bp = filter(e, 'bandpass', 420, out, 1.6);
    src.connect(bp);
    const depth = gain(e, 220); depth.connect(bp.frequency);
    const lfo = e.ctx.createOscillator(); lfo.frequency.value = 0.13; lfo.connect(depth); lfo.start(0);
  }
  src.start(0);
  l = e.loops[id] = out;
  return l;
}

// Weather as a mix setting. grey 1 = grey world.
export function setWeather(e, weather, grey = 0, t = e.ctx.currentTime, tc = 0.25) {
  const to = (p, v) => (tc ? p.setTargetAtTime(v, t, tc) : p.setValueAtTime(v, t));
  const lp = weather === 'nebel' ? 1400 : weather === 'grau' ? 3000 * (1 - 0.6 * grey) : 16000;
  to(e.weatherLp.frequency, lp);
  to(e.revAmount.gain, weather === 'nebel' ? 1.4 : weather === 'frost' ? 1.35 : 1);
  for (const p of e.rev.fbs) to(p, weather === 'nebel' || weather === 'frost' ? 0.77 : 0.72);
  to(e.stereo.gain, weather === 'grau' ? 0 : 1);
  to(e.mono.gain, weather === 'grau' ? 1 : 0);
  for (const [id, on, level] of [['rain', weather === 'niesel', 0.05], ['wind', weather === 'sturm', 0.11]]) {
    if (on || e.loops[id]) to(loop(e, id).gain, on ? level : 0);
  }
}

export { env, osc, gain, filter, noise, burst };
