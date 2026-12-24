// Pure music data: song format, parser, chords, voicings, arrangements and accompaniment patterns.
// No Web Audio in here, so the file also runs in Node.
//
// ===== SONG FORMAT ("form") ==================================================================
// The forms themselves are in themes.js. ARR.<id> = form:
//   bpm, bar: 4,                 // quarters per minute; quarters per bar
//   swing: false,                // off-beat eighths land on two thirds of the quarter
//   loopFrom: 0,                 // section index the loop returns to (earlier sections: once)
//   start: 0,                    // section index of the first start (bosses: 1, the fill comes after hits)
//   once: false,                 // true: play once, then silence
//   detune: 0,                   // random detune in cents (voices, organ, pad)
//   mix: [0, 0],                 // dB of [gated voices, everything else]
//   gateBase: 0.35,              // volume of theme A without stars in a run (bosses: 0.85, they have no stars)
//   phaseBpm: 0,                 // added to bpm per boss phase above 1
//   sections: [ section, ... ],
// section = {
//   name: 'A',
//   chords: 'C Am7 G7 C6 F C/G7',      // one entry per bar; 'F/G' = half a bar each (NOT a slash bass)
//   pattern: 'walk',                   // see accompany(); none = silence
//   wood, bells, roll,                 // wood block; sleigh bells on the beat; snare roll in the last two bars
//   tacet: 2,                          // the accompaniment stops this many quarters before the end
//   dyn: 1,                            // loudness 0..1 (0 = -9 dB), or [from, to] for a swell; glides
//   transpose, bpm, swing, bar,        // optional overrides
//   hold: true,                        // stay in this section until the scene or phase changes
//   when: '',                          // the section is skipped unless this holds
//   voices: { name: voice, ... },
// }
// voice = {
//   notes: 'E5/1 D5/.5 -/.5',          // pitch/quarters, '-' = rest
//   inst: 'box',                       // a channel of synth.js; box only from about C5 upwards
//   gate: false,                       // true: volume follows the gate that collected stars open
//   star: false,                       // true: stars play this line (default: first gated voice)
//   when: '', oct: 0, vel: 0.9,
// }
// when: words separated by blanks = any of them, joined with + = all of them. Checked at every bar line.
//   never | low (the last life) | combo5 (5 or more) | phase=2 (exactly) | pass=1 (pass of the loop
//   modulo 3) | !low, !combo10 (not)
// A voice named 'bass' replaces the bass of the pattern and rests at the last life. The section 'fill'
// (when: 'never') is played after a boss phase changes. Sections change on bar lines only.
// =============================================================================================
import { TUNES } from './themes.js';

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC = { '#': 1, b: -1 };

export function parseNote(name) {                 // 'F#4' -> midi
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  return 12 * (Number(m[3]) + 1) + STEP[m[1]] + (ACC[m[2]] || 0);
}
export function parseChord(name) {                // 'Gm', 'D7', 'Bb' -> { name, pc, tones }
  const m = /^([A-G])([#b]?)(m|dim)?(6|7)?$/.exec(name);
  if (!m) throw new Error('bad chord ' + name);
  const pc = (STEP[m[1]] + (ACC[m[2]] || 0) + 12) % 12;
  const steps = [0, m[3] ? 3 : 4, m[3] === 'dim' ? 6 : 7];
  if (m[4]) steps.push(m[4] === '6' ? 9 : 10);
  return { name, pc, tones: steps.map((s) => (pc + s) % 12) };
}
export function chordAt(song, beat) {
  const b = ((beat % song.length) + song.length) % song.length;
  const e = song.bars[Math.min(song.bars.length - 1, Math.floor(b / song.bar + 1e-9))];   // rounding at the loop end
  const inBar = b % song.bar;
  return e[e.length > 1 && inBar >= song.bar / 2 - 1e-9 ? 1 : 0];
}
export const midiAt = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12;   // lowest midi >= lo with that pitch class
export function nearestTone(chord, midi) {
  for (let d = 0; d < 12; d++) {
    for (const s of [d, -d]) if (chord.tones.includes((((midi + s) % 12) + 12) % 12)) return midi + s;
  }
  return midi;
}
// Three-note voicing close to the previous one, inside a middle register.
export function voicing(chord, prev, lo = 51) {
  const t = chord.tones;
  const pcs = t.length > 3 ? [t[0], t[1], t[3]] : t;
  let best = null, bestCost = Infinity;
  for (let inv = 0; inv < 3; inv++) {
    for (let base = lo; base < lo + 12; base += 12) {
      const v = [midiAt(pcs[inv], base)];
      for (let k = 1; k < 3; k++) v.push(midiAt(pcs[(inv + k) % 3], v[k - 1] + 1));
      let cost = 0;
      if (prev) for (let i = 0; i < 3; i++) cost += Math.abs(v[i] - prev[i]);
      cost += Math.abs((v[0] + v[1] + v[2]) / 3 - (lo + 7)) * 0.6;   // drift back to the middle
      if (cost < bestCost) { bestCost = cost; best = v; }
    }
  }
  return best;
}
const BASS_LO = 40;                               // E2: still audible on phone speakers
export const bassRoot = (c) => midiAt(c.pc, BASS_LO);
export const bassFifth = (c) => { const r = bassRoot(c); return r + 7 <= 52 ? r + 7 : r - 5; };
export const bassThird = (c) => midiAt(c.tones[1], BASS_LO + 3);

// Accompaniment of one bar: [{ b, d, i, m, v }] with b in quarters from the bar line.
// ctx: { song (parsed section), arr (the section: pattern, wood), bar, pass, prev (voicing, updated), transpose }
export function accompany(ctx) {
  const { song, arr, bar } = ctx;
  const L = song.bar, out = [];
  const add = (i, b, d, m, v) => out.push({ i, b, d, m, v });
  const tr = ctx.transpose || 0;
  const chord = (b) => {
    const c = chordAt(song, bar * L + b);
    return tr ? { pc: (c.pc + tr + 120) % 12, tones: c.tones.map((x) => (x + tr + 120) % 12) } : c;
  };
  const spans = song.bars[bar].length > 1 ? [[0, L / 2], [L / 2, L / 2]] : [[0, L]];
  const voice = (b, lo) => (ctx.prev = voicing(chord(b), ctx.prev, lo));
  const block = (inst, b, d, v, lo) => voice(b, lo).forEach((m, k) => add(inst, b + k * 0.006, d, m, v));
  const odd = bar % 2 === 1, alt = ctx.pass % 2 === 1;

  switch (arr.pattern) {
    case 'musicbox': {                            // piano arpeggio under a music box
      for (const [s, d] of spans) add('bass', s, d, bassRoot(chord(s)), 0.5);
      const order = alt ? [0, 2, 1, 2] : [0, 1, 2, 1];
      for (let k = 0, b = 0; b < L - 1e-6; k++, b += 0.5) add('pianoacc', b, 1, voicing(chord(b), ctx.prev, 57)[order[k % 4]], k % 4 ? 0.5 : 0.75);
      voice(L - 0.5, 57);
      break;
    }
    case 'choral': {                              // the tree speaks: strings, nothing else
      for (const [s, d] of spans) block('pad', s, d, 0.75, 55);
      break;
    }
    case 'tiptoe': {                              // the cat speaks: plucked off-beats
      for (let b = 0.5; b < L; b += 1) {
        const c = voice(b, 58), k = Math.floor(b);
        add('zacc', b, 0.2, c[k % 2 ? 2 : 0], 0.55);
        if (k % 2) add('zacc', b, 0.2, c[1], 0.45);
      }
      add('brush', L - 1, 0.1, 60, 0.35);
      break;
    }
    case 'walk': case 'swing4': case 'sleepy': case 'parlour': {
      const p = arr.pattern;
      if (p === 'parlour') {                      // left hand of a parlour piano: chord on 2 and 4
        for (let b = 1; b < L; b += 2) voice(b, 62).forEach((m, k) => add('pianoacc', b + k * 0.012, 0.8, m, 0.5));
        if (alt && odd) add('pianoacc', L - 0.5, 0.5, voicing(chord(L - 1), ctx.prev, 55)[2], 0.4);
      } else if (p === 'swing4') {                // short comping between the beats
        for (const b of odd ? [0.5, 2.5] : [1.5, 3.5]) voice(b, 56).forEach((m) => add('pianoacc', b, 0.4, m, 0.5));
      } else for (const [s, d] of spans) block(p === 'sleepy' ? 'organacc' : 'pad', s, d, 0.7, p === 'sleepy' ? 60 : 55);
      for (let b = 0; b < L - 1e-6; b++) {
        const c = chord(b), k = Math.round(b);
        add('bass', b, 0.85, k % 2 ? bassFifth(c) : bassRoot(c), k ? 0.65 : 0.9);
        if (p === 'sleepy') { if (k % 2) add('brush', b, 0.3, 60, 0.5); continue; }
        if (p === 'swing4') { add('brush', b, k % 2 ? 0.2 : 0.35, 60, k % 2 ? 0.8 : 0.4); if (k % 2) add('brush', b + 0.5, 0.1, 60, 0.35); continue; }
        add('brush', b + (k % 2 ? 0 : 0.5), 0.2, 60, k % 2 ? 0.7 : 0.35);
      }
      break;
    }
    case 'oompah3': {
      add('tuba', 0, 0.85, odd ? bassFifth(chord(0)) : bassRoot(chord(0)), 0.9);
      for (const b of [1, 2]) {
        voice(b, 55).forEach((m) => add('organacc', b, 0.5, m, b === 1 ? 0.7 : 0.55));
        if (arr.wood) add('wood', b, 0.1, 60, b === 1 ? 0.6 : 0.4);
      }
      if (!arr.wood) add('brush', 2, 0.15, 60, 0.45);
      break;
    }
    case 'sparse': {
      for (const [s, d] of spans) {
        add('bass', s, d * 0.95, bassRoot(chord(s)), 0.75);
        block('pad', s, d, 0.4, 55);
      }
      const figs = [[[0.5, 0], [1, 1], [1.5, 2]], [[1, 0], [2, 2]], [[0.5, 1], [1.5, 2], [2, 1], [2.5, 0]]];
      for (const [b, k] of figs[(bar + ctx.pass) % 3]) {
        if (b < L) add('zacc', b, 1, voicing(chord(b), ctx.prev, 55)[k], 0.65);
      }
      break;
    }
    case 'polka': {
      for (let b = 0; b < L; b++) {
        const c = chord(b);
        add('bass', b, 0.4, b % 2 ? bassFifth(c) : bassRoot(c), 0.9);
        voice(b + 0.5, 55).forEach((m) => add('organacc', b + 0.5, 0.28, m, 0.6));
        add('snare', b + 0.5, 0.1, 60, 0.4);
      }
      if (odd) add('snare', L - 0.25, 0.1, 60, 0.3);
      break;
    }
    case 'march': {
      for (let b = 0; b < L; b++) {
        const c = chord(b);
        if (b % 2 === 0) add('bass', b, 0.7, b ? bassFifth(c) : bassRoot(c), 0.9);
        else voice(b, 54).forEach((m) => add('brassacc', b, 0.4, m, 0.55));
        add('wood', b, 0.1, 60, b === 0 ? 0.6 : 0.3);
        add('snare', b, 0.1, 60, b % 2 ? 0.6 : 0.3);
      }
      if (odd) for (let k = 0; k < 4; k++) add('snare', L - 1 + k * 0.25, 0.08, 60, 0.2 + k * 0.1);
      else add('snare', 1.5, 0.1, 60, 0.3);
      break;
    }
    case 'techno': {                              // quarter 176, felt 88: kick every two quarters
      add('drone', 0, L, midiAt(chord(0).pc, 38), 0.8);
      for (let b = 0; b < L; b += 2) {
        add('kick', b, 0.2, 36, 0.9);
        add('bass', b + 1, 0.6, bassRoot(chord(b + 1)), 0.7);
        add('brush', b + 1, 0.12, 60, 0.6);
      }
      for (const b of [2, 6]) if (b < L) add('snare', b, 0.12, 60, 0.45);
      for (let b = 1; b < L; b += 2) voice(b, 55).forEach((m) => add('organacc', b, 0.4, m, 0.45));
      break;
    }
    case 'hymn': {
      for (const [s, d] of spans) {
        block('pad', s, d, 0.8, 55);
        voicing(chord(s), ctx.prev, 55).slice(1).forEach((m) => add('brassacc', s, d * 0.92, m, 0.5));
        add('arco', s, d * 0.95, bassRoot(chord(s)), 0.7);
      }
      if (bar % 4 === 3) for (let k = 0; k < 4; k++) add('snare', L - 1 + k * 0.25, 0.08, 60, 0.15 + k * 0.07);
      break;
    }
    default: break;
  }
  if (arr.bells) for (let b = 0; b < L - 1e-6; b++) add('bells', b, 0.3, 60, b === 0 ? 0.6 : 0.35);
  if (arr.roll && bar >= arr.count - 3) {
    const v = 0.12 + 0.16 * (bar - arr.count + 3);
    for (let b = 0; b < L; b += 0.5) add('snare', b, 0.08, 60, v + 0.03 * b);
  }
  const end = arr.count * L - (arr.tacet || 0) - bar * L;
  return arr.tacet ? out.filter((n) => n.b < end - 1e-6).map((n) => ({ ...n, d: Math.min(n.d, end - n.b) })) : out;
}

// One form per scene; `mix` balances theme A against everything else (measured).
const MIX = {
  title: [-1, 1], ch1: [-1, 0], ch2: [4, 0], ch3: [5, 0], ch4: [-1.5, -0.5], ch5: [0, 0], ch6: [4, 0],
  detlef: [2.5, -1], gans: [3.5, -1.5], nuss: [4.5, -1.5], saugi: [5, -1], baum: [0, -1], finale: [-1, -0.5], over: [0, 0],
};
export const ARR = Object.fromEntries(Object.entries(TUNES).map(([id, form]) => [id, { ...form, mix: MIX[id] || [0, 0] }]));

function parseNotes(notes) {
  let at = 0;
  const out = [];
  for (const tok of notes.trim().split(/\s+/)) {
    const [p, d] = tok.split('/');
    const dur = Number(d);
    if (!(dur > 0)) throw new Error('bad token ' + tok);
    if (p !== '-') out.push({ beat: at, dur, midi: parseNote(p) });
    at += dur;
  }
  return { notes: out, length: at };
}

export function parseForm(form) {
  const bar = form.bar || 4;
  const sections = form.sections.map((s, index) => {
    const sb = s.bar || bar;
    const chords = s.chords.trim().split(/\s+/).map((e) => e.split('/').map(parseChord));
    const bars = chords.length;
    const voices = Object.entries(s.voices || {}).map(([name, v]) => {
      const { notes, length } = parseNotes(v.notes);
      if (Math.abs(length - bars * sb) > 1e-6) throw new Error(`section ${s.name}, voice ${name}: ${length} beats for ${bars * sb}`);
      const top = Math.max(0, ...notes.map((n) => n.midi)) + (v.oct || 0);
      return { inst: 'box', vel: 0.9, oct: 0, ...v, when: v.when || '', name, notes, top };
    });
    return {
      ...s, index, bar: sb, bars: chords, count: bars, length: bars * sb, voices, pattern: s.pattern || 'none',
      dyn: s.dyn ?? 1, bpm: s.bpm || form.bpm, swing: s.swing ?? !!form.swing, transpose: s.transpose || 0,
    };
  });
  return {
    loopFrom: 0, start: 0, once: false, detune: 0, gateBase: 0.35, phaseBpm: 0, mix: [0, 0],
    ...Object.fromEntries(Object.entries(form).filter(([, v]) => v !== undefined)), sections,
  };
}

export const scoreOf = (id) => parseForm(ARR[id]);

// Does a voice or section condition hold? state: { combo, lives, phase, tier, pass }
function word(w, state) {
  if (w[0] === '!') return !word(w.slice(1), state);
  const m = /^(combo|phase|tier|pass)(=?)(\d+)$/.exec(w);
  if (m) return m[2] ? (state[m[1]] || 0) === Number(m[3]) : (state[m[1]] || 0) >= Number(m[3]);
  return w === 'low' && state.lives <= 1;
}
export function holds(when, state) {
  return !when || when.split(/\s+/).some((any) => any.split('+').every((w) => word(w, state)));
}
