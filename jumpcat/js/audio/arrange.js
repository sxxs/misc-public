// Pure music data: song format, parser, chords, voicings, arrangements and accompaniment patterns.
// No Web Audio in here, so the file also runs in Node.
//
// ===== SONG FORMAT ("form") ==================================================================
// Every entry of ARR is either a carol shorthand ({ song, pattern, lead, ... }, expanded by
// carolForm) or a full form. To give a scene new music, assign a form: ARR.ch1 = { sections: [...] }.
//
// form = {
//   bpm: 100, bar: 4,            // quarters per minute; quarters per bar (default of the sections)
//   swing: false,                // eighths played 2:1
//   loopFrom: 0,                 // section index the loop returns to (earlier sections are an intro)
//   once: false,                 // true: play once, then silence
//   detune: 0,                   // random detune in cents (voices, organ, pad)
//   mix: [0, 0],                 // dB of [gated voices, everything else]
//   gateBase: 0.18,              // lead-gate volume without stars in a run (bosses: 0.6)
//   phaseBpm: 0,                 // added to bpm per boss phase above 1
//   sections: [ section, ... ],
// }
// section = {
//   name: 'A', bars: 8,
//   chords: 'C C G7 C F C/G7 C C',     // one entry per bar; 'F/G' = half a bar each (NOT a slash bass)
//   pattern: 'walk',                   // accompaniment: musicbox walk oompah3 sparse swing3 polka march techno hymn none
//   wood: false,                       // oompah3: wood block instead of brushes
//   dyn: 1,                            // loudness 0..1 (0 = -9 dB), or [from, to] for a swell; glides
//   bpm, swing, bar, transpose,        // optional overrides; transpose in semitones (all pitches)
//   when: '',                          // optional condition: the section is skipped unless it holds
//   voices: { name: voice, ... },      // melody lines, written out
// }
// voice = {
//   notes: 'E5/1 D5/.5 -/.5',          // pitch/quarters, '-' = rest; or [{ beat, dur, midi }]
//   inst: 'box',                       // box boxsoft zither zacc organ organacc pad tuba brass brassacc recorder bass bells
//   pick: 0,                           // the line starts this many quarters BEFORE the section (pickup,
//                                      // played at the end of the previous section, also across the loop)
//   gate: false,                       // true: volume follows the lead gate that collected stars open
//   star: false,                       // true: stars play this line (default: first gated voice)
//   when: '',                          // '' always | 'never' (only feeds the stars) | 'combo5' | 'combo10'
//                                      // | 'phase2' | 'phase3' | 'tier1' | 'low' (2 lives or fewer);
//                                      // several words = any of them. Checked at every bar line.
//   oct: 0, vel: 0.9,
// }
// A voice named 'bass' replaces the bass and tuba of the pattern. Sections may only change on bar
// lines. Notes may be longer than a bar. A voice may be shorter than the section (rest), a pickup
// must not be longer than one bar.
//
// Example:
// ARR.ch1 = { bpm: 96, bar: 4, sections: [
//   { name: 'A', bars: 2, chords: 'C G', pattern: 'walk', dyn: 0.6, voices: {
//       a: { inst: 'box', gate: true, pick: 1, notes: 'G4/1 C5/2 E5/2 D5/4' },
//       b: { inst: 'zither', when: 'combo5 phase2', vel: 0.6, notes: '-/2 G4/1 E4/1 -/2 B4/2' } } },
//   { name: 'B', bars: 2, chords: 'F C/G', pattern: 'hymn', dyn: [0.7, 1], voices: {
//       a: { inst: 'box', gate: true, notes: 'A4/4 C5/2 B4/2' } } },
// ] };
// =============================================================================================
import { SONGS } from '../shared/songs.js';

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC = { '#': 1, b: -1 };

export function parseNote(name) {                 // 'F#4' -> midi
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  return 12 * (Number(m[3]) + 1) + STEP[m[1]] + (ACC[m[2]] || 0);
}
export function parseChord(name) {                // 'Gm', 'D7', 'Bb' -> { name, pc, tones }
  const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(name);
  if (!m) throw new Error('bad chord ' + name);
  const pc = (STEP[m[1]] + (ACC[m[2]] || 0) + 12) % 12;
  const steps = [0, m[3] ? 3 : 4, 7];
  if (m[4]) steps.push(10);
  return { name, pc, tones: steps.map((s) => (pc + s) % 12) };
}
export function parseSong(song, chordText = song.chords) {
  const bars = chordText.trim().split(/\s+/).map((e) => e.split('/').map(parseChord));
  const length = bars.length * song.bar;          // loop length in quarters
  let at = -song.pick, total = 0;
  const notes = [];
  for (const tok of song.melody.trim().split(/\s+/)) {
    const [p, d] = tok.split('/');
    const dur = Number(d);
    if (p !== '-') notes.push({ beat: (at + length) % length, dur, midi: parseNote(p), pickup: at < 0 });
    at += dur; total += dur;
  }
  return { bar: song.bar, pick: song.pick, bpm: song.bpm, key: parseChord(song.key), bars, length, total, notes };
}
export function chordAt(song, beat) {
  const b = ((beat % song.length) + song.length) % song.length;
  const e = song.bars[Math.floor(b / song.bar + 1e-9)];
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
export function toneBelow(chord, midi) {          // second voice: about a third below, always a chord tone
  for (let m = midi - 3; m > midi - 12; m--) if (chord.tones.includes(((m % 12) + 12) % 12)) return m;
  return midi - 12;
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
    case 'musicbox': {
      for (const [s, d] of spans) {
        block('pad', s, d, 0.5, 50);
        add('bass', s, Math.min(d, 2), bassRoot(chord(s)), 0.5);
      }
      const order = alt ? [0, 2, 1, 2] : [0, 1, 2, 1];
      for (let k = 0, b = 0; b < L - 1e-6; k++, b += 0.5) {
        const v = voicing(chord(b), ctx.prev, 51);
        add('boxsoft', b, 0.5, v[order[k % 4]], k % 4 ? 0.5 : 0.7);
      }
      break;
    }
    case 'walk': {
      for (const [s, d] of spans) block('pad', s, d, 0.7, 51);
      for (let b = 0; b < L - 1e-6; b++) {
        const c = chord(b), k = Math.round(b);
        const m = k === 0 || (spans.length > 1 && k === L / 2) ? bassRoot(c) : (k % 2 ? (odd ? bassThird(c) : bassFifth(c)) : bassFifth(c));
        add('bass', b, 0.85, m, k === 0 ? 0.9 : 0.65);
        add('brush', b + (k % 2 ? 0 : 0.5), 0.2, 60, k % 2 ? 0.7 : 0.35);
      }
      if (alt) { const v = voicing(chord(L - 1), ctx.prev, 51); add('zither', L - 0.5, 0.5, v[2], 0.35); }
      break;
    }
    case 'oompah3': {
      const u = L / 3;
      add('tuba', 0, u * 0.85, odd ? bassFifth(chord(0)) : bassRoot(chord(0)), 0.9);
      for (const k of [1, 2]) {
        const b = k * u;
        if (spans.length > 1 && k === 2) add('tuba', b, u * 0.7, bassRoot(chord(b)), 0.55);
        voice(b, 52).forEach((m) => add('organacc', b, u * 0.55, m, k === 1 ? 0.7 : 0.55));
        if (arr.wood) add('wood', b, 0.1, 60, k === 1 ? 0.6 : 0.4);
      }
      if (!arr.wood) add('brush', u * 2, 0.15, 60, 0.45);
      break;
    }
    case 'sparse': {
      for (const [s, d] of spans) {
        add('bass', s, d * 0.95, bassRoot(chord(s)), 0.75);
        block('pad', s, d, 0.4, 50);
      }
      const figs = [[[0.5, 0], [1, 1], [1.5, 2]], [[1, 0], [2, 2]], [[0.5, 1], [1.5, 2], [2, 1], [2.5, 0]]];
      for (const [b, k] of figs[(bar + ctx.pass) % 3]) {
        if (b < L) add('zacc', b, 1, voicing(chord(b), ctx.prev, 50)[k], 0.65);
      }
      break;
    }
    case 'swing3': {
      for (const [s, d] of spans) block('pad', s, d, 0.6, 49);
      for (let b = 0; b < L; b++) {
        const c = chord(b);
        const line = odd ? [bassRoot(c), bassFifth(c), bassThird(c)] : [bassRoot(c), bassThird(c), bassFifth(c)];
        add('bass', b, 0.9, line[b % 3], b === 0 ? 0.85 : 0.6);
        add('brush', b, 0.35, 60, b === 0 ? 0.3 : 0.55);
        if (b > 0) add('brush', b + 2 / 3, 0.15, 60, 0.3);
      }
      break;
    }
    case 'polka': {
      for (let b = 0; b < L; b++) {
        const c = chord(b);
        add('tuba', b, 0.4, b % 2 ? bassFifth(c) : bassRoot(c), 0.9);
        voice(b + 0.5, 52).forEach((m) => add('organacc', b + 0.5, 0.28, m, 0.6));
        add('snare', b + 0.5, 0.1, 60, 0.4);
      }
      if (bar % 4 === 3) add('snare', L - 0.25, 0.1, 60, 0.3);
      break;
    }
    case 'march': {
      for (let b = 0; b < L; b++) {
        const c = chord(b);
        if (b % 2 === 0) add('tuba', b, 0.7, b ? bassFifth(c) : bassRoot(c), 0.9);
        else voice(b, 51).forEach((m) => add('brassacc', b, 0.4, m, 0.55));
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
      for (let b = 1; b < L; b += 2) voice(b, 52).forEach((m) => add('organacc', b, 0.4, m, 0.45));
      break;
    }
    case 'hymn': {
      for (const [s, d] of spans) {
        block('pad', s, d, 0.8, 50);
        voice(s, 50).forEach((m) => add('brassacc', s, d * 0.92, m, 0.5));
        add('tuba', s, d * 0.9, bassRoot(chord(s)), 0.8);
      }
      for (let b = 0; b < L - 1e-6; b++) add('bells', b, 0.3, 60, b === 0 ? 0.5 : 0.25);
      if (bar % 4 === 3) for (let k = 0; k < 4; k++) add('snare', L - 1 + k * 0.25, 0.08, 60, 0.15 + k * 0.07);
      break;
    }
    default: break;
  }
  return out;
}

// One entry per scene. Carol shorthand: lead = instrument of the melody, lead2 = in the second pass.
export const ARR = {
  title:  { mix: [-1.2, 2.2], song: 'alle', pattern: 'musicbox', lead: 'box', bpm: 76 },
  ch1:    { mix: [-2.1, -3.8], song: 'alle', pattern: 'walk', lead: 'box', bpm: 92 },
  ch2:    { mix: [2.1, 1.5], song: 'glocken', pattern: 'oompah3', lead: 'organ', bpm: 132, detune: 9 },
  ch3:    { mix: [4.7, -2.2], song: 'tannen', pattern: 'sparse', lead: 'zither', bpm: 96 },
  ch4:    { mix: [-4.2, -4.2], song: 'stille', pattern: 'swing3', lead: 'box', bpm: 100, swing: true },
  ch5:    { mix: [9.1, -4.2], song: 'kinder', pattern: 'walk', lead: 'zither', bpm: 104, oct: 12, intro: { bars: 8, lead: 'recorder' } },
  ch6:    { sleepy: true, mixes: [[1.7, -3.6], [2.2, 1.6], [1.7, -2], [2.2, -3.7], [1.6, -4.9]] },
  detlef: { mix: [4.9, 0.8], song: 'winter', pattern: 'oompah3', lead: 'brass', bpm: 126, wood: true, gateBase: 0.6,
            chords: 'Em Em Em/D7 Em G D7 D7 Em Em D Em/D7 G' },            // relative minor: melody unchanged
  gans:   { mix: [3.2, -0.7], song: 'fuchs', pattern: 'polka', lead: 'organ', bpm: 138, phaseBpm: 6, gateBase: 0.6 },
  nuss:   { mix: [2.9, 0.8], song: 'mann', pattern: 'march', lead: 'brass', bpm: 120, oct: 12, gateBase: 0.6 },
  saugi:  { mix: [1.1, -3.7], song: 'jingle', pattern: 'techno', lead: 'organ', bpm: 176, gateBase: 0.6 },
  baum:   { mix: [3, -2], song: 'tannen', pattern: 'hymn', lead: 'brass', bpm: 100, gateBase: 0.6 },
  finale: { mix: [-1.5, -1.5], song: 'froh', pattern: 'hymn', lead: 'box', lead2: 'brass', bpm: 88 },
  over:   { mix: [1.5, 3.2], song: 'stille', pattern: 'sparse', lead: 'box', bpm: 70, once: 4 },
};
const SLEEPY = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5'];

// Carol shorthand -> form. Passes: A all, B lead an octave higher, C four bars of accompaniment only.
function carolForm(a) {
  const song = SONGS[a.song];
  const chords = (a.chords || song.chords).trim().split(/\s+/);
  const parsed = parseSong(song, chords.join(' '));
  const melody = parsed.notes.map((n) => ({ beat: n.pickup ? n.beat - parsed.length : n.beat, dur: n.dur, midi: n.midi }));
  const oct = a.oct || 0;
  const bars = a.once || chords.length;
  const base = { inst: a.lead, gate: true, notes: melody, pick: song.pick, oct, vel: 0.9 };
  const section = (name, n, voices) => ({ name, bars: n, chords: chords.slice(0, n).join(' '), pattern: a.pattern, wood: a.wood, voices });
  const sections = [];
  if (a.once) {
    const end = a.once * song.bar;
    sections.push(section('A', a.once, { a: { ...base, notes: melody.filter((n) => n.beat < end) } }));
  } else {
    sections.push(section('A', bars, { a: base }));
    const top = Math.max(...melody.map((n) => n.midi)) + oct + 12;
    const second = a.lead2 ? { ...base, inst: a.lead2 }
      : top <= (a.lead === 'box' || a.lead === 'zither' ? 89 : 84) ? { ...base, oct: oct + 12, vel: 0.62 } : { ...base, vel: 0.75 };
    sections.push(section('B', bars, { a: second }));
    if (bars >= 8) sections.push(section('C', 4, { a: { ...base, when: 'never', pick: 0, notes: melody.filter((n) => n.beat >= 0 && n.beat < 4 * song.bar) } }));
  }
  let loopFrom = 0;
  if (a.intro) {                                   // the joke: eight bars of school recorder, alone
    const end = a.intro.bars * song.bar - song.pick;
    sections.unshift({ ...section('intro', a.intro.bars, { a: { inst: a.intro.lead, star: true, notes: melody.filter((n) => n.beat < end), pick: song.pick, oct: 0, vel: 0.9 } }), pattern: 'none' });
    loopFrom = 1;
  }
  return {
    bpm: a.bpm, bar: song.bar, swing: a.swing, loopFrom, once: !!a.once, detune: a.detune || 0, mix: a.mix,
    gateBase: a.gateBase, phaseBpm: a.phaseBpm, autoThird: true, sections,
  };
}

function parseNotes(notes, pick) {
  if (Array.isArray(notes)) return notes;
  let at = -pick;
  const out = [];
  for (const tok of notes.trim().split(/\s+/)) {
    const [p, d] = tok.split('/');
    const dur = Number(d);
    if (!(dur > 0)) throw new Error('bad token ' + tok);
    if (p !== '-') out.push({ beat: at, dur, midi: parseNote(p) });
    at += dur;
  }
  return out;
}

export function parseForm(form) {
  const bar = form.bar || 4;
  const sections = form.sections.map((s, index) => {
    const sb = s.bar || bar;
    const chords = s.chords.trim().split(/\s+/).map((e) => e.split('/').map(parseChord));
    const bars = s.bars || chords.length;
    if (chords.length !== bars) throw new Error(`section ${s.name}: ${chords.length} chords for ${bars} bars`);
    const voices = Object.entries(s.voices || {}).map(([name, v]) => {
      const notes = parseNotes(v.notes, v.pick || 0);
      const over = notes.find((n) => n.beat >= bars * sb - 1e-6 || n.beat < -sb - 1e-6);
      if (over) throw new Error(`section ${s.name}, voice ${name}: note outside the section at beat ${over.beat}`);
      return { inst: 'box', vel: 0.9, oct: 0, when: '', ...v, name, notes };
    });
    return {
      ...s, index, bar: sb, bars: chords, count: bars, length: bars * sb, voices, pattern: s.pattern || 'none',
      dyn: s.dyn ?? 1, bpm: s.bpm || form.bpm, swing: s.swing ?? !!form.swing, transpose: s.transpose || 0,
    };
  });
  return {
    loopFrom: 0, once: false, detune: 0, gateBase: 0.18, phaseBpm: 0, autoThird: false, mix: [0, 0],
    ...Object.fromEntries(Object.entries(form).filter(([, v]) => v !== undefined)), sections,
  };
}

// The parsed form of a scene. Chapter 6 takes one of the chapter songs by door, slower and out of tune.
export function scoreOf(id, door = 25) {
  let a = ARR[id];
  if (a.sleepy) {
    const i = ((door % 5) + 5) % 5;
    const base = ARR[SLEEPY[i]];
    if (base.sections) {                            // a composed form: same song, sleepier
      return parseForm({ ...base, bpm: base.bpm * 0.85, detune: 11, mix: a.mixes[i], sections: base.sections.map((s) => ({ ...s, bpm: s.bpm && s.bpm * 0.85 })) });
    }
    a = { ...base, intro: null, lead: 'organ', bpm: base.bpm * 0.85, detune: 11, mix: a.mixes[i] };
  }
  return parseForm(a.sections ? a : carolForm(a));
}

// Does a voice or section condition hold? state: { combo, lives, phase, tier }
export function holds(when, state) {
  if (!when) return true;
  return when.split(/\s+/).some((w) => {
    const m = /^(combo|phase|tier)(\d+)$/.exec(w);
    if (m) return (state[m[1]] || 0) >= Number(m[2]);
    return w === 'low' && state.lives <= 2;
  });
}
