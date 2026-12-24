// Sound: buses, paper noises, babble voices, combo hits. No samples, everything is synthesised.
export let ac = null, bus = {};
let weiss, halle;
export const an = () => ac && ac.state === 'running';
export function starte(ctx) {
  if (ac) { ac.resume?.(); return; }
  ac = ctx ?? new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const sr = ac.sampleRate;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
  const aus = bus.aus = ac.createGain(); aus.gain.value = .8; comp.connect(aus).connect(ac.destination);
  weiss = ac.createBuffer(1, sr * 2, sr); const d = weiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // small theatre room
  const ir = ac.createBuffer(2, sr * 1.7 | 0, sr); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = 0; i < x.length; i++) { const t = i / x.length; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .42 * t); x[i] = lp * Math.pow(1 - t, 3.2) * (i < 300 ? i / 300 : 1); } }
  halle = ac.createConvolver(); halle.buffer = ir; const hv = ac.createGain(); hv.gain.value = .5; halle.connect(hv).connect(comp);
  for (const [n, v, h] of [['musik', .4, .22], ['fx', 1.5, .22], ['stimme', 1.7, .16]]) { const g = ac.createGain(); g.gain.value = v; g.connect(comp); const s = ac.createGain(); s.gain.value = h; g.connect(s).connect(halle); bus[n] = g; }
  bus.halle = halle; ac.resume?.();
}
export function stumm(v) { if (ac) bus.aus.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .03); }
const env = (g, t, a, spitze, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(spitze, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const pan = (x, ziel) => { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(ziel); return p; };
export const mtof = m => 440 * 2 ** ((m - 69) / 12);

export function rausch(t, { typ = 'bandpass', f = 1200, f2, q = 1, a = .002, d = .1, v = .3, x = 0, ziel = bus.fx } = {}) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = weiss; b.type = typ; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); b.Q.value = q;
  env(g, t, a, v, d); s.connect(b).connect(g).connect(pan(x, ziel)); s.start(t, Math.random() * 1.5); s.stop(t + a + d + .05);
}
export function klang(t, { typ = 'sine', f = 440, f2, a = .003, d = .2, v = .2, cut, x = 0, ziel = bus.fx } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  env(g, t, a, v, d); let k = o; if (cut) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), t + a + d); o.connect(lp); k = lp; } k.connect(g).connect(pan(x, ziel)); o.start(t); o.stop(t + a + d + .05);
}
// plucked string buffers, shared with the music
const ks = {};
export function saite(midi, hart = 0) {
  const key = midi + '|' + hart; if (ks[key]) return ks[key];
  const sr = ac.sampleRate, n = Math.max(2, Math.round(sr / mtof(midi))), len = sr * 1.8 | 0, buf = ac.createBuffer(1, len, sr), o = buf.getChannelData(0), l = new Float32Array(n);
  for (let i = 0; i < n; i++) l[i] = Math.random() * 2 - 1; for (let k = 0; k < (hart ? 1 : 4); k++) for (let i = 1; i < n; i++) l[i] = .5 * (l[i] + l[i - 1]);
  for (let i = 0, p = 0; i < len; i++) { const q = (p + 1) % n, v = l[p]; o[i] = v; l[p] = .9965 * .5 * (v + l[q]); p = q; }
  let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(o[i])); for (let i = 0; i < len; i++) o[i] /= m || 1; return ks[key] = buf;
}
export function zupf(midi, t, v, d = 1, ziel = bus.musik, cut = 2600, hart = 0) { const s = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter(); s.buffer = saite(midi, hart); lp.type = 'lowpass'; lp.frequency.value = cut; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(.0001, t + d * .6, .07); s.connect(lp).connect(g).connect(ziel); s.start(t); s.stop(t + d + .4); }

/* ---------- voices: source -> two formants. Letters become syllables without words. ---------- */
const STIMME = {
  HELD: { f: 262, typ: 'sawtooth', form: 1.22, v: .5, tempo: 1, vib: 0 },
  'BRÖMMEL': { f: 92, typ: 'sawtooth', form: .84, v: .75, tempo: 1.08, x: -.25 },
  SCHACHT: { f: 214, typ: 'square', form: 1.12, v: .34, tempo: .74, x: -.2, melodie: 5 },
  KOWALKE: { f: 74, typ: 'sawtooth', form: .92, v: .8, tempo: 1.3, x: -.2, rau: 1 },
  AUDIOGUIDE: { f: 196, typ: 'square', form: 1.35, v: .24, tempo: .95, mono: 1 },
  STATUE: { f: 128, typ: 'triangle', form: .95, v: .95, tempo: 1.5, hall: 1, x: -.2 }
};
const VOKAL = { a: [780, 1250], e: [470, 1950], i: [310, 2350], o: [460, 860], u: [330, 760], 'ä': [600, 1750], 'ö': [430, 1450], 'ü': [300, 1850], y: [300, 1850] };
export const tempo = w => STIMME[w]?.tempo ?? 1;
export function silbe(wer, ch, t = ac.currentTime, { h = 0, v = 1, lang = 1 } = {}) { // h: position in sentence -1..1, raises pitch
  if (!ac) return; const S = STIMME[wer] ?? STIMME.HELD; ch = ch.toLowerCase(); const vok = VOKAL[ch], ziel = bus.stimme, x = S.x ?? .2;
  if (/[^a-zäöüß0-9]/.test(ch)) return;
  if ('szßfchxt'.includes(ch)) rausch(t, { typ: 'highpass', f: 'fh'.includes(ch) ? 1800 : 4200, d: .05 * lang, v: .1 * v, x, ziel: bus.stimme });
  if ('kptbdgq'.includes(ch)) rausch(t, { f: 'bpd'.includes(ch) ? 500 : 1500, q: 2, d: .022, v: .2 * v, x, ziel: bus.stimme });
  const F = vok ?? ('mnlrwvj'.includes(ch) ? [290, 1100] : [420, 1400]), d = (vok ? .1 : .055) * lang * (S.tempo > 1.2 ? 1.25 : 1), laut = S.v * v * (vok ? 1 : .5);
  const o = ac.createOscillator(), g = ac.createGain(); o.type = S.typ; const f0 = S.f * (S.mono ? (ch.charCodeAt(0) % 3 ? 1 : 1.12) : (1 + h * .16 + (Math.random() - .5) * (S.melodie ? .3 : .13)));
  o.frequency.setValueAtTime(f0 * 1.04, t); o.frequency.exponentialRampToValueAtTime(f0 * (.94 + h * .06), t + d);
  if (S.rau) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 31; lg.gain.value = 13; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + .1); }
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(laut, t + .012); g.gain.setValueAtTime(laut, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d + .05);
  const p = pan(x, ziel); F.forEach((f, i) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f * S.form; b.Q.value = i ? 9 : 6; const bg = ac.createGain(); bg.gain.value = i ? .75 : 1.15; o.connect(b).connect(bg).connect(g); });
  g.connect(p); if (S.hall) { const hs = ac.createGain(); hs.gain.value = 1.6; g.connect(hs).connect(bus.halle); } o.start(t); o.stop(t + d + .1);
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
  alarm(k = 3) { const t = ac.currentTime; for (let i = 0; i < k * 2; i++) klang(t + i * .22, { typ: 'square', f: i % 2 ? 660 : 880, d: .17, a: .01, v: .2, cut: 2200 }); },
  klingel() { const t = ac.currentTime; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) klang(t + j * .55 + i * .04, { f: i % 2 ? 1480 : 1180, d: .06, v: .16 }); },
  tuer() { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(150, t + .7); o.frequency.linearRampToValueAtTime(95, t + 1.4); b.type = 'bandpass'; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1900, t + 1.2); b.Q.value = 9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.45, t + .1); g.gain.setValueAtTime(.4, t + 1.1); g.gain.linearRampToValueAtTime(.0001, t + 1.45); o.connect(b).connect(g).connect(bus.fx); o.start(t); o.stop(t + 1.5); },
  hatschi() { const t = ac.currentTime; silbe('STATUE', 'a', t, { lang: 2, h: .5 }); silbe('STATUE', 'a', t + .32, { lang: 2.4, h: 1.2 }); rausch(t + .78, { f: 2600, f2: 700, q: .6, a: .008, d: .34, v: .95 }); klang(t + .78, { f: 170, f2: 48, d: .3, v: .6 }); },
  stempel() { const t = ac.currentTime; klang(t, { f: 150, f2: 60, d: .11, v: .55 }); rausch(t, { f: 900, q: .7, d: .045, v: .45 }); },
  tusch() { const t = ac.currentTime; [[0, [62, 65, 69]], [.16, [62, 65, 69]], [.32, [64, 67, 73]], [.56, [66, 69, 74, 78]]].forEach(([k, ms], i) => ms.forEach(m => klang(t + k, { typ: 'sawtooth', f: mtof(m), a: .015, d: i === 3 ? 1.1 : .13, v: .085, cut: 2600 }))); rausch(t + .56, { typ: 'highpass', f: 5200, d: 1.1, v: .16 }); klang(t + .56, { f: 90, f2: 45, d: .4, v: .5 }); },
  // "Griffe": one sound family per pattern, louder and fuller with the chain length k
  griff(art, k, grund = 62) {
    const t = ac.currentTime, v = Math.min(1, .55 + k * .08), n = [0, 3, 5, 7, 10, 12, 15, 17][Math.min(7, k - 1)];
    if (art === 'stempel') { fx.stempel(); klang(t, { typ: 'square', f: mtof(grund + n), d: .1, v: .07 * v, cut: 1800 }); }
    else if (art === 'besen') { rausch(t, { f: 1500, f2: 6500, q: .8, a: .05, d: .14, v: .4 * v }); klang(t + .06, { f: mtof(grund + 12 + n), d: .25, v: .12 * v }); }
    else if (art === 'blech') { [0, 4, 7].forEach(j => klang(t, { typ: 'sawtooth', f: mtof(grund + n + j - 12), a: .012, d: .17, v: .085 * v, cut: 2400 })); }
    else { klang(t, { f: mtof(grund + 12 + n), d: .5, v: .17 * v }); klang(t, { f: mtof(grund + 12 + n) * 3.98, d: .12, v: .06 * v }); }
  }
};

// before the first key press there is no audio context: effects stay silent instead of failing
for (const k in fx) { const f = fx[k]; fx[k] = (...a) => { if (ac) f(...a); }; }
