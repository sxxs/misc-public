// Everything is synthesised. The whistle tells where the ghost is: he always comes from the right, louder the nearer he is.
const hz = m => 440 * 2 ** ((m - 69) / 12), BEAT = 60 / 132 / 2;
const TUNE = [[76, 2], [79, 1], [81, 1], [83, 2], [79, 1], [81, 1], [83, 1], [86, 1], [83, 1], [81, 1], [79, 3], [0, 1], [81, 2], [78, 1], [79, 1], [81, 2], [78, 1], [79, 1], [81, 1], [83, 1], [81, 1], [79, 1], [76, 3], [0, 5]]; // [note, eighths]
export function createSound() {
  let C = null, out, noise, whistle, wGain, wPan, next = 0, i = 0, mute = false, near = 0, side = 1, calm = true, bar = 0, beat = 0, hum = null, purr = null, quiet = false;
  const start = () => {
    if (C) { if (C.state !== 'running') C.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A();
    const comp = C.createDynamicsCompressor(); out = C.createGain(); out.gain.value = mute ? 0 : .7; out.connect(comp); comp.connect(C.destination);
    noise = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    whistle = C.createOscillator(); wGain = C.createGain(); wGain.gain.value = 0; const vol = whistle.vol = C.createGain(); vol.gain.value = 0; const vib = C.createOscillator(), vd = C.createGain(); vib.frequency.value = 5.5; vd.gain.value = 9; vib.connect(vd); vd.connect(whistle.detune); vib.start();
    whistle.connect(wGain); wGain.connect(vol); if (C.createStereoPanner) { wPan = C.createStereoPanner(); vol.connect(wPan); wPan.connect(out); } else vol.connect(out); whistle.start(); next = beat = C.currentTime + .1;
    const p = C.createOscillator(), pg = C.createGain(), am = C.createOscillator(), ag = C.createGain(), f = C.createBiquadFilter(); p.type = 'sawtooth'; p.frequency.value = 54; f.frequency.value = 260; am.frequency.value = 23; ag.gain.value = .5; pg.gain.value = .5; am.connect(ag); ag.connect(pg.gain); purr = C.createGain(); purr.gain.value = 0; p.connect(f); f.connect(pg); pg.connect(purr); purr.connect(out); p.start(); am.start();
  };
  const tone = (f, { t = 0, d = .2, v = .2, type = 'sine', to = 0, a = .005, cut = 0 } = {}) => { if (!C) return; const s = C.currentTime + t, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(.0008, s + a + d); if (cut) { const q = C.createBiquadFilter(); q.frequency.value = cut; o.connect(q); q.connect(g); } else o.connect(g); g.connect(out); o.start(s); o.stop(s + a + d + .03); };
  const hiss = ({ t = 0, d = .1, v = .2, f = 2000, to = 0, q = 1 } = {}) => { if (!C) return; const s = C.currentTime + t, b = C.createBufferSource(), g = C.createGain(), l = C.createBiquadFilter(); b.buffer = noise; b.loop = true; l.type = 'bandpass'; l.Q.value = q; l.frequency.setValueAtTime(f, s); if (to) l.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0008, s + d); b.connect(l); l.connect(g); g.connect(out); b.start(s, Math.random() * .5); b.stop(s + d + .02); };
  const say = (list, v = .16) => list.forEach(([t, a, b, d]) => { tone(a, { t, to: b, d, v, type: 'triangle', a: .03 }); tone(a * 2, { t, to: b * 2, d, v: v * .25, a: .03 }); });
  const FX = {
    hop: () => hiss({ d: .09, v: .1, f: 900, to: 2200 }), land: () => tone(1500, { d: .04, v: .03 }), nohands: () => { tone(300, { d: .1, v: .1, to: 240 }); tone(240, { t: .11, d: .14, v: .1, to: 180 }); },
    click: () => { tone(1900, { d: .03, v: .16, type: 'square' }); tone(900, { t: .03, d: .05, v: .1 }); }, push: () => { for (let k = 0; k < 9; k++) hiss({ t: k * .16, d: .13, v: .28, f: 180 + 40 * (k % 3), q: 2 }); },
    grab: () => tone(82, { d: .5, v: .28, type: 'sawtooth', cut: 420 }), drop: () => tone(150, { d: .16, v: .16, to: 80, type: 'triangle' }), got: () => [76, 79, 83, 88].forEach((n, k) => tone(hz(n), { t: k * .07, d: .3, v: .13, type: 'triangle' })),
    huh: () => say([[0, 170, 260, .22]]), caught: () => { calm = false; [40, 47, 52].forEach(n => tone(hz(n), { d: .9, v: .16, type: 'sawtooth', cut: 1500 })); hiss({ d: .3, v: .4, f: 700, to: 3000 }); }, miez: () => say([[0, 200, 180, .3], [.36, 260, 200, .4]]),
    out: () => hiss({ d: .4, v: .3, f: 1600, to: 300 }), door: () => { for (let k = 0; k < 5; k++) tone(300 + k * 45, { t: k * .06, d: .07, v: .035, type: 'sawtooth', cut: 1200 }); }, meow: () => { tone(620, { d: .2, to: 980, v: .16, type: 'sawtooth', a: .04, cut: 2400 }); tone(960, { t: .2, d: .34, to: 520, v: .16, type: 'sawtooth', a: .02, cut: 1900 }); },
    mrr: () => { for (let k = 0; k < 5; k++) tone(420 + k * 40, { t: k * .035, d: .04, v: .07, type: 'triangle' }); }, moon: () => [88, 91, 95].forEach((n, k) => tone(hz(n), { t: k * .12, d: .9, v: .05 })),
    haha: () => [0, .17, .34, .52].forEach((t, k) => say([[t, 210 - k * 12, 130 - k * 8, .13]], .2)), stop: () => { hiss({ d: .5, v: .2, f: 3000, to: 200 }); tone(900, { d: .6, to: 90, v: .16, type: 'triangle' }); }, tick: () => [0, .12, .24].forEach(t => tone(1700, { t, d: .03, v: .12, type: 'square' })), clank: () => { for (let k = 0; k < 7; k++) tone(180 + (k % 2) * 60, { t: k * .11, d: .1, v: .14, type: 'square', cut: 1500 }); hiss({ t: .8, d: .25, v: .4, f: 240 }); }, rescue: () => { FX.meow(); },
    won: () => [64, 67, 71, 76, 79, 83, 88].forEach((n, k) => tone(hz(n), { t: k * .09, d: .5, v: .13, type: 'triangle' })), lost: () => [64, 60, 57, 52].forEach((n, k) => tone(hz(n), { t: k * .2, d: .5, v: .14, type: 'triangle' })) };
  return {
    /** For musik.js: its context and where to play into; quiet: the whistle and the bass stop, the recorded music tells the same. */
    get ctx() { return C; }, get out() { return out; }, quiet(on) { quiet = on; },
    start, play: id => FX[id]?.(), mute: on => { mute = on; if (C) out.gain.setTargetAtTime(on ? 0 : .7, C.currentTime, .02); }, pause: on => { if (C) on ? C.suspend() : C.resume(); },
    /** n: 0 far .. 1 in the room; x: his place -1..1; ok: he whistles; p: the cat purrs */
    frame(n, x, ok, p) {
      if (!C) return; near = n; side = x; calm = ok; const now = C.currentTime; if (quiet) ok = false; whistle.vol.gain.setTargetAtTime(ok ? .015 + .11 * n * n : 0, now, ok ? .15 : .015); wPan?.pan.setTargetAtTime(Math.max(-1, Math.min(1, side)), now, .1); purr.gain.setTargetAtTime(p ? .3 : 0, now, .15);
      if (next < now - .5) { next = beat = now; } while (next < now + .12) { const [m, l] = TUNE[i++ % TUNE.length]; if (m) { whistle.frequency.setTargetAtTime(hz(m), next, .015); wGain.gain.setTargetAtTime(1, next, .02); wGain.gain.setTargetAtTime(0, next + l * BEAT * .8, .03); } next += l * BEAT; }
      while (beat < now + .12) { const k = bar++ % 16, t = beat - now, m = [40, 0, 0, 43, 0, 0, 42, 0, 40, 0, 0, 35, 0, 0, 38, 39][k]; if (m && !quiet) tone(hz(m), { t, d: .26, v: .13 + .08 * n, type: 'triangle' }); if (k % 4 === 2 && !quiet) hiss({ t, d: .035, v: .035 + .05 * n, f: 2600 }); beat += BEAT; }
    } };
}
