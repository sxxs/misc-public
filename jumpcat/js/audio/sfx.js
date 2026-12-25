// Sound effects. Pitched ones follow the chord that is sounding.
import { addVoice, play, duck, hz, gain, filter, noise, env, osc, burst } from './synth.js';
import { midiAt } from './arrange.js';

// Raw voice on the effects bus. build(out) -> { srcs, end }
function voice(e, t, vel, build, pan = 0) {
  return addVoice(e, t, 'sfx', vel, (g) => {
    if (pan && e.ctx.createStereoPanner) { const p = e.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(e.sfxSum); } else g.connect(e.sfxSum);
    g.connect(gain(e, 0.12, e.sfxRev.input));
    return build(g);
  });
}
// Gliding tone through the points [[time, freq], ...].
function glide(e, t, points, vol, { type = 'sine', trem = 0, a = 0.012, pan = 0, lp = 0 } = {}) {
  const dur = points[points.length - 1][0];
  voice(e, t, vol, (out) => {
    const g = gain(e, 0, lp ? filter(e, 'lowpass', lp, out) : out);
    const end = env(g.gain, t, a, vol, 0.7, dur * 0.6, 0.05, t + dur);
    let inner = g;
    const srcs = [];
    if (trem) {
      inner = gain(e, 0.6, g);
      const depth = gain(e, 0.4); depth.connect(inner.gain);
      srcs.push(osc(e, 'sine', trem, t, end, depth));
    }
    const o = osc(e, type, points[0][1], t, end, inner);
    for (const [d, f] of points.slice(1)) o.frequency.linearRampToValueAtTime(f, t + d);
    srcs.unshift(o);
    return { srcs, end };
  }, pan);
}
// Filtered noise hit, optionally sweeping.
function hiss(e, t, type, freq, dur, vol, { to = 0, q = 0.7, a = 0.005, pan = 0, am = 0 } = {}) {
  voice(e, t, vol, (out) => {
    let dest = out;
    const extra = [];
    if (am) {
      dest = gain(e, 0.55, out);
      const depth = gain(e, 0.45); depth.connect(dest.gain);
      extra.push(osc(e, 'sine', am, t, t + dur + 0.05, depth));
    }
    const b = burst(e, dest, t, type, freq, q, a, dur, vol);
    if (am) b.f.Q.value = q;
    if (to) b.f.frequency.exponentialRampToValueAtTime(to, t + dur);
    return { srcs: [b.src, ...extra], end: b.end };
  }, pan);
}
function purr(e, t, dur, vol) {
  voice(e, t, vol, (out) => {
    const g = gain(e, 0, out);
    const am = gain(e, 0.5, g);
    const depth = gain(e, 0.5); depth.connect(am.gain);
    const lp = filter(e, 'lowpass', 420, am, 1);
    const end = env(g.gain, t, 0.15, vol, 0.9, 0.3, 0.2, t + dur);
    return { srcs: [noise(e, t, end, lp), osc(e, 'sine', 25, t, end, depth)], end };
  });
}
const note = (e, inst, m, t, dur, vel) => play(e, inst, 'sfx', m, t, dur, vel);

// h: { chord: { pc, tones }, key: pc }
const tone = (h, k, lo) => midiAt(h.chord.tones[k % h.chord.tones.length], lo) + 12 * Math.floor(k / h.chord.tones.length);
const arp = (h, n, lo) => {
  const out = [midiAt(h.chord.tones[0], lo)];
  for (let k = 1; k < n; k++) out.push(midiAt(h.chord.tones[k % 3], out[k - 1] + 1));
  return out;
};

export const SFX = {
  saugtaxi(e, t, info, h) {                                    // riding the robot vacuum
    const root = tone(h, 0, 72);
    const beep = (m, d, len) => note(e, 'organ', m, t + d, len, 0.85);
    if (info.end) { beep(root + 7, 0, 0.08); beep(root, 0.1, 0.14); return; }
    beep(root, 0, 0.08); beep(root + 7, 0.1, 0.08); beep(root + 12, 0.2, 0.16);
    purr(e, t + 0.3, 1.1, 0.5);
  },
  jump(e, t, info, h) {
    note(e, 'zacc', tone(h, 0, 62), t, 0.08, 0.45);
    note(e, 'zacc', tone(h, 2, 62), t + 0.045, 0.12, 0.52);
  },
  double(e, t) {                                               // "mrrp"
    glide(e, t, [[0, 500], [0.09, 900], [0.19, 700]], 0.11, { trem: 28 });
    glide(e, t, [[0, 1000], [0.09, 1800], [0.19, 1400]], 0.012, { trem: 28 });
  },
  land(e, t, info) {
    const force = info.force ?? 0.5;
    if (info.ice) hiss(e, t, 'bandpass', 2600, 0.13, 0.22, { to: 1500, q: 2.5 });
    hiss(e, t, 'lowpass', 300, 0.09, 1 + 0.6 * force, { a: 0.004 });
    hiss(e, t, 'bandpass', 750, 0.06, 0.6 + 0.35 * force, { q: 1, a: 0.003 });   // paw on wool, above the bass
  },
  bounce(e, t, info, h) {
    const f = hz(tone(h, 0, 48));
    glide(e, t, [[0, f], [0.07, f * 2.1], [0.13, f * 1.6], [0.19, f * 2], [0.3, f * 1.8]], 0.17);
  },
  gurke(e, t) { glide(e, t, [[0, 600], [0.07, 1500], [0.11, 1100], [0.18, 1400]], 0.085, { trem: 34 }); },
  star(e, t, info) {
    const v = info.level ?? 1;                                    // follows the dynamics of the music
    note(e, 'box', info.midi, t, 0.22, (info.value > 1 ? 0.5 : 0.4) * v);
    if (info.value > 1) note(e, 'box', info.below, t + 0.05, 0.22, 0.28 * v);
  },
  // a whole row of stars; each further one in a streak climbs a step higher
  row(e, t, info, h) {
    const s = Math.min(3, (info.streak || 1) - 1);
    arp(h, 3 + s, 72).slice(s).forEach((m, k) => note(e, 'box', m, t + 0.06 + k * 0.07, 0.3, 0.36));
  },
  // every star of a door
  allstars(e, t, info, h) {
    arp(h, 6, 67).forEach((m, k) => note(e, 'box', m, t + k * 0.075, k === 5 ? 0.9 : 0.3, 0.42));
    [0, 1, 2].forEach((d) => note(e, 'boxsoft', tone(h, d, 72), t + 0.52, 0.9, 0.9));
  },
  combolost(e, t, info, h) {
    note(e, 'zacc', tone(h, 2, 55), t, 0.15, 0.6);
    note(e, 'zacc', tone(h, 0, 55), t + 0.1, 0.25, 0.5);
  },
  pickup(e, t, info, h) {
    arp(h, 3, 72).forEach((m, k) => note(e, 'box', m, t + k * 0.09, k === 2 ? 0.6 : 0.15, 0.46));
    if (info.id === 'karton') purr(e, t + 0.2, 1.4, 0.55);
    if (info.id === 'milch') hiss(e, t, 'lowpass', 500, 0.12, 0.18, { a: 0.02 });
  },
  schubs(e, t) {
    hiss(e, t, 'bandpass', 900, 0.3, 0.16, { to: 1800, q: 3, a: 0.08, pan: 0.3 });
    const c = t + 0.5;                                          // the crash, off to the right
    hiss(e, c, 'bandpass', 1800, 0.1, 0.36, { q: 0.8, pan: 0.6 });
    hiss(e, c + 0.06, 'bandpass', 3000, 0.16, 0.17, { q: 1.5, pan: 0.6 });
    [[0, 1870], [0.045, 2490], [0.11, 1520]].forEach(([d, f]) => glide(e, c + d, [[0, f], [0.09, f * 0.99]], 0.065, { a: 0.002, pan: 0.6 }));
  },
  vogel(e, t) {
    glide(e, t, [[0, 2100], [0.05, 2800], [0.09, 2300]], 0.075);
    [0.16, 0.23, 0.3].forEach((d) => hiss(e, t + d, 'bandpass', 1700, 0.028, 0.35, { q: 4, a: 0.002 }));
  },
  haufen(e, t, info, h) {
    hiss(e, t, 'bandpass', 2200, 0.22, 0.09, { a: 0.02 });
    arp(h, 3, 76).forEach((m, k) => note(e, 'box', m, t + 0.03 + k * 0.05, 0.15, 0.24));
  },
  lampe(e, t, info, h) {
    hiss(e, t, 'highpass', 2000, 0.02, 0.09, { a: 0.001 });
    const m = tone(h, 0, 72);
    note(e, 'boxsoft', m, t + 0.01, 0.3, 1.6); note(e, 'boxsoft', m + 7, t + 0.01, 0.3, 1.1);
  },
  kartonland(e, t) { hiss(e, t, 'bandpass', 220, 0.12, 0.8, { q: 2 }); purr(e, t + 0.08, 0.45, 0.3); },
  schirm(e, t, info, h) {
    hiss(e, t, 'bandpass', 800, 0.18, 0.13, { to: 2400, a: 0.05 });
    note(e, 'box', tone(h, 2, 72), t + 0.12, 0.4, 0.5);
  },
  // a crisp biscuit: three quick crunches and one friendly note
  teig(e, t, info, h) {
    [0, 0.07, 0.13].forEach((d, k) => hiss(e, t + d, 'bandpass', 2600 - k * 500, 0.035, 0.4 - k * 0.08, { q: 1.2, a: 0.002 }));
    note(e, 'box', tone(h, 2, 72), t + 0.03, 0.2, 0.36);
  },
  cap(e, t) {
    hiss(e, t, 'lowpass', 220, 0.8, 0.75, { a: 0.15, am: 17 });
    hiss(e, t + 0.1, 'bandpass', 1400, 0.5, 0.035, { a: 0.1 });
  },
  goal(e, t, info, h) {
    if (info.win === false) {
      note(e, 'zacc', midiAt((h.key + 4) % 12, 62), t, 0.25, 0.8);
      note(e, 'zacc', midiAt(h.key, 57), t + 0.18, 0.5, 0.7);
      return;
    }
    // V-I with the cat's own leap on top
    const at = (step, lo) => midiAt((h.key + step) % 12, lo);
    [7, 11, 2].forEach((k, i) => note(e, 'box', at(k, 72), t + i * 0.012, 0.2, 0.24));
    [0, 4, 7].forEach((k, i) => note(e, 'box', at(k, 72), t + 0.36 + i * 0.012, 0.8, 0.26));
    const low = at(4, 74);
    [[0, low], [0.09, low], [0.18, low + 3], [0.36, low], [0.45, low + 10], [0.63, low + 8]].forEach(([d, m], i) => note(e, 'box', m, t + d, i > 3 ? 0.7 : 0.1, 0.32));
  },
  near(e, t, info, h) { note(e, 'zacc', tone(h, 1, 55), t, 0.4, 0.9); },
  hit(e, t) {
    [0, 0.035, 0.065, 0.11].forEach((d, k) => hiss(e, t + d, 'bandpass', [1400, 800, 1900, 600][k], 0.05, 0.28, { q: 1.2, a: 0.002 }));
    hiss(e, t + 0.09, 'bandpass', 3400, 0.28, 0.07, { q: 1, a: 0.03 });
    glide(e, t, [[0, 220], [0.18, 110]], 0.16);
  },
  smash(e, t) {
    hiss(e, t, 'bandpass', 1100, 0.14, 0.24);
    glide(e, t, [[0, 180], [0.12, 70]], 0.18);
  },
  fall(e, t) { duck(e, t, 0.45); glide(e, t, [[0, 950], [0.65, 260]], 0.165, { a: 0.04 }); },
  rescued(e, t, info, h) {
    hiss(e, t, 'lowpass', 500, 0.08, 0.28, { a: 0.008 });
    note(e, 'boxsoft', tone(h, 0, 72), t + 0.05, 0.3, 1.3);
  },
  // through the clouds, up and down again
  skyup(e, t, info, h) {
    hiss(e, t, 'bandpass', 700, 0.9, 0.1, { to: 4200, q: 1.2, a: 0.35 });
    arp(h, 7, 67).forEach((m, k) => note(e, 'box', m, t + 0.12 + k * 0.085, k === 6 ? 1 : 0.4, 0.4));
  },
  skyfall(e, t) {
    glide(e, t, [[0, 900], [0.35, 520]], 0.13, { a: 0.03 });
    hiss(e, t + 0.3, 'lowpass', 700, 0.09, 0.8, { a: 0.004 });            // the hat opens
    hiss(e, t + 0.38, 'bandpass', 900, 0.7, 0.07, { to: 500, q: 1.5, a: 0.1 });
  },
  skyland(e, t, info, h) {
    hiss(e, t, 'lowpass', 420, 0.12, 0.6, { a: 0.006 });
    note(e, 'boxsoft', tone(h, 0, 72), t + 0.04, 0.3, 1.2);
  },
  skyjoin(e, t, info, h) { arp(h, 4, 72).reverse().forEach((m, k) => note(e, 'box', m, t + k * 0.09, 0.35, 0.3)); },
  drop(e, t, info) {
    if (info.skin === 'knoedel' || info.skin === 'kugel') {
      hiss(e, t, 'lowpass', 420, 0.12, 0.35); glide(e, t, [[0, 150], [0.1, 80]], 0.13);
    } else {
      glide(e, t, [[0, 2600], [0.03, 2300]], 0.11, { a: 0.002 }); hiss(e, t, 'highpass', 3000, 0.035, 0.1, { a: 0.001 });
    }
  },
  gust(e, t) { hiss(e, t, 'bandpass', 300, 1.4, 0.2, { to: 900, q: 1.4, a: 0.55 }); },
  grey(e, t, info, h) { arp(h, 6, 72).forEach((m, k) => note(e, 'box', m, t + k * 0.09, 0.5, 0.26)); },
  door(e, t, info, h) {
    glide(e, t, [[0, 95], [0.12, 150], [0.2, 130], [0.34, 190]], 0.09, { type: 'sawtooth', trem: 23, lp: 900, a: 0.05 });
    const m = tone(h, 0, 72);
    note(e, 'box', m, t + 0.34, 1.2, 0.4); note(e, 'box', m + 7, t + 0.36, 1, 0.18);
  },
  finale(e, t, info, h) { [74, 76, 79, 74, 81].forEach((lo, k) => note(e, 'box', tone(h, 0, lo - 2), t + k * 0.22, 1.2, 0.34)); },
  over(e, t) { glide(e, t, [[0, 220], [0.25, 196], [0.7, 110]], 0.11, { type: 'triangle' }); },
  boss(e, t, info, h) {
    const root = midiAt(h.chord.pc, 40);
    switch (info.step) {
      case 'intro':
        note(e, 'brass', root, t, 0.9, 0.9); note(e, 'brass', root + 7, t + 0.02, 0.9, 0.6); note(e, 'arco', root, t, 0.9, 1.2);
        break;
      case 'tell':
        note(e, 'wood', 60, t, 0.1, 2.4); note(e, 'wood', 60, t + 0.16, 0.1, 2);
        break;
      case 'attack': hiss(e, t, 'bandpass', 500, 0.25, 0.22, { to: 1500, a: 0.1 }); break;
      case 'hit':
        if (h.boss === 'baum') {                                  // a long thread comes out, the trunk complains
          duck(e, t, 0.5);
          hiss(e, t, 'bandpass', 700, 0.3, 0.65, { to: 4200, q: 2.2, a: 0.02, am: 46 });
          glide(e, t, [[0, 320], [0.28, 1500]], 0.17, { type: 'triangle', trem: 46, lp: 2600 });
          glide(e, t + 0.34, [[0, 190], [0.12, 265], [0.2, 215], [0.36, 310], [0.5, 170]], 0.26, { type: 'sawtooth', trem: 31, lp: 900 });
          note(e, 'wood', 60, t + 0.34, 0.1, 3);
          break;
        }
        note(e, 'kick', 36, t, 0.2, 1.1); note(e, 'snare', 60, t, 0.1, 1.6);
        [0, 1, 2].forEach((k) => note(e, 'organ', tone(h, k, 60), t + 0.02, 0.28, 0.7));
        break;
      case 'miss': note(e, 'wood', 60, t, 0.1, 2.6); hiss(e, t, 'lowpass', 300, 0.1, 0.4); break;
      case 'phase': arp(h, 4, 60).forEach((m, k) => note(e, 'brassacc', m, t + k * 0.08, 0.2, 1.6)); break;
      case 'end':
        [7, 5, 3, 0].forEach((s, k) => note(e, h.boss === 'detlef' ? 'tuba' : 'brass', root + s, t + k * 0.24, k === 3 ? 0.9 : 0.22, 0.95));
        break;
      case 'done': SFX.goal(e, t, { win: true }, h); break;
      default: break;
    }
  },
};
export const SFX_NAMES = Object.keys(SFX);
