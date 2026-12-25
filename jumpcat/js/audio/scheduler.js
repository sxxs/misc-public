// Turns a song form (see arrange.js) into scheduled notes. The same player drives live play and offline rendering.
import { scoreOf, holds, accompany, chordAt, nearestTone, midiAt } from './arrange.js';
import { play, fadeMusic, addVoice, channelInput, gain, filter, noise, env, osc, seeded } from './synth.js';

const LOW = new Set(['bass', 'tuba', 'arco']);
const SOLID = new Set([...LOW, 'kick', 'snare', 'wood', 'brush', 'zacc', 'brassacc', 'organacc']);     // stays on the ground
const THIN = new Set(['pad', 'brush', 'organacc', 'pianoacc', 'bells', 'brassacc']);   // rests at the last life
const GRID = 0.25;                                 // scheduling window in quarters
const dynGain = (d) => 0.35 + 0.65 * Math.max(0, Math.min(1, d));

export const defaultMix = () => ({
  weather: 'klar', grey: 0, combo: 0, lives: 9, minze: false, tier: 0, phase: 1, neujahr: false, acc: true, lead: true, musicOff: false,
  sky: '',                                                      // theme of the lane above the clouds she runs on
});

export function createPlayer(e, id, { door = 25, at = 0, mix = defaultMix(), begin = null } = {}) {
  const score = scoreOf(id);
  const rnd = seeded(score.sections.length * 131 + id.length);
  const p = {
    id, score, mix, t: at, pass: Math.max(0, Math.round(door) - 1) % 3, pos: 0, bar: 0, sec: null, events: null, prev: null,
    done: false, late: 0, heart: at, grid: [], beats: 0, phase: mix.phase, gate: null, level: 1,
  };
  const ok = (sec, pass) => holds(sec.when, { ...mix, pass: pass % 3 });
  const from = mix.intro === false ? Math.max(score.start, score.loopFrom) : score.start;
  p.sec = score.sections.slice(from).find((x, i) => ok(x, p.pass) || (from + i === 0 && x.when === 'never')) || score.sections[from];
  if (begin) p.sec = score.sections.find((x) => x.name === begin && ok(x, p.pass)) || p.sec;   // e.g. the full theme after a boss
  // per-song balance between gated melody and the rest (dB)
  const [lv, av] = score.mix || [0, 0];
  e.lead.gain.setValueAtTime(Math.pow(10, lv / 20), at);
  e.acc.gain.setValueAtTime(Math.pow(10, av / 20), at);

  const live = (sec) => sec.transpose + (mix.minze ? 7 : 0) + mix.tier;
  p.transpose = (sec = p.sec) => live(sec);
  p.bpm = (sec = p.sec) => {
    let bpm = sec.bpm + score.phaseBpm * (Math.max(1, mix.phase) - 1);
    if (mix.weather === 'sturm') bpm *= 1.06;
    if (mix.minze) bpm *= 1.12;
    if (mix.neujahr) bpm *= 0.5;
    return bpm;
  };

  // The section after `sec`, skipping those whose condition does not hold. null = the song is over.
  function following(sec) {
    const n = score.sections.length;
    if (sec.hold) return sec;
    let i = sec.index, pass = p.pass;
    for (let k = 0; k < n; k++) {
      i++;
      if (i >= n) { if (score.once) return null; i = score.loopFrom; pass++; }
      if (ok(score.sections[i], pass)) return score.sections[i];
    }
    return sec;
  }

  function buildBar() {
    const sec = p.sec, L = sec.bar, a = p.bar * L, state = { ...mix, pass: p.pass % 3 };
    const out = [];
    for (const v of sec.voices) {
      if (!holds(v.when, state)) continue;
      for (const n of v.notes) if (n.beat >= a - 1e-6 && n.beat < a + L - 1e-6) out.push({ voice: v, sec, b: n.beat - a, d: n.dur, m: n.midi });
    }
    const ctx = { song: sec, arr: sec, bar: p.bar, pass: p.pass, prev: p.prev, transpose: live(sec) };
    const acc = accompany(ctx);
    p.prev = ctx.prev;
    const own = sec.voices.some((v) => v.name === 'bass');
    return out.concat(own ? acc.filter((n) => !LOW.has(n.i)) : acc);
  }

  function emitNote(ev, t, spb, barBeat) {
    const { voice: v, sec } = ev;
    const tr = live(sec);
    let m = ev.m + v.oct + tr;
    if (v.top + tr > 93) m -= 12;                                 // whole line, never single notes
    const detune = (v.detune ?? score.detune);
    if (detune) m += (rnd() - 0.4) * detune / 100;
    const dur = ev.d * spb;
    const vel = v.vel * (Math.abs(barBeat % 1) < 1e-6 ? 1 : 0.88) * (0.93 + rnd() * 0.14);
    const role = v.gate ? 'lead' : 'acc';
    const when = Math.max(e.ctx.currentTime, t + (rnd() - 0.4) * 0.006);
    if (v.inst === 'recorder') { e.squeak = p.squeaks === 6 || rnd() < 0.05; p.squeaks = (p.squeaks || 0) + 1; }
    play(e, v.inst, role, m, when, Math.max(0.09, dur * 0.95), vel);
    e.squeak = false;
  }

  function emit(ev, t, spb, barBeat) {
    if (mix.musicOff) return;
    if (ev.voice) { if (mix.lead && (!mix.voices || mix.voices.includes(ev.voice.name))) { if (ev.voice.name !== 'bass' || (mix.lives > 1 && !mix.sky) || p.sec.pattern === 'none') emitNote(ev, t, spb, barBeat); } return; }
    if (!mix.acc) return;
    const i = ev.i;
    if (mix.sky && SOLID.has(i)) return;
    if (mix.weather === 'niesel' && i === 'brush') return;
    if (mix.weather === 'frost' && (i === 'brush' || (i === 'bells' && ev.b) || (i === 'zacc' && rnd() < 0.3))) return;
    if (mix.lives <= 1 && (LOW.has(i) || (THIN.has(i) && !(i === 'pad' && ev.b < 0.05 && p.sec.pattern === 'choral')))) return;
    let m = ev.m;
    if (mix.weather === 'polar' && i === 'pad') m += 12;
    if (score.detune && (i === 'organacc' || i === 'pad')) m += (rnd() - 0.5) * score.detune / 100;
    const low = LOW.has(i) || i === 'kick';
    const jitter = low ? (rnd() - 0.5) * 0.004 : (rnd() - 0.4) * 0.009;
    play(e, i, 'acc', m, Math.max(e.ctx.currentTime, t + jitter), ev.d * spb * (low ? 0.95 : 1), ev.v * (0.9 + rnd() * 0.2));
  }

  function extras(barBeat, t, spb) {                 // reactive layers on top of any song
    const sec = p.sec;
    if (mix.musicOff || !mix.acc || sec.pattern === 'none') return;
    const onBeat = Math.abs(barBeat % 1) < 1e-6, onBar = Math.abs(barBeat % sec.bar) < 1e-6;
    if (mix.combo >= 5 && mix.lives > 1 && onBeat && !sec.bells) play(e, 'bells', 'acc', 60, t + 0.003, 0.2, onBar ? 0.8 : 0.5);
    if (mix.sky) {                                   // the same tune without ground: a high chord and slow falling music-box notes
      const c = p.chord(barBeat, sec);
      if (onBar) [[c.pc, 63], [c.tones[1], 67], [c.tones[2], 70]].forEach(([pc, lo], k) => play(e, 'pad', 'acc', midiAt(pc, lo), t, sec.bar * spb, 0.6 - k * 0.08));
      if (onBeat && (mix.sky !== 'mond' || Math.round(barBeat) % 2 === 0)) {
        const step = Math.round(barBeat) % 4;
        play(e, 'boxsoft', 'acc', midiAt(c.tones[(3 - step) % 3], step < 2 ? 84 : 76), t + 0.5 * spb, 0.5, 0.75);
      }
      if (mix.sky === 'rentier' && onBeat && !sec.bells) play(e, 'bells', 'acc', 60, t + 0.003, 0.2, onBar ? 0.7 : 0.45);
    }
    if (mix.weather === 'polar' && !mix.sky && onBar && sec.pattern !== 'musicbox') {
      const c = p.chord(barBeat, sec);
      play(e, 'pad', 'acc', midiAt(c.pc, 70), t, sec.bar * spb, 0.45);
      play(e, 'pad', 'acc', midiAt(c.tones[2], 74), t, sec.bar * spb, 0.35);
    }
  }

  function barStart(t, spb) {                        // dynamics glide towards the value of this bar
    const sec = p.sec;
    const [a, b] = Array.isArray(sec.dyn) ? sec.dyn : [sec.dyn, sec.dyn];
    const d = a + (b - a) * (p.bar + (a === b ? 0 : 1)) / sec.count;
    p.level = d;
    e.dyn.gain.setTargetAtTime(dynGain(d), t, sec.bar * spb / 6);
    // the first two bars of the theme are never quite hidden, whatever the stars do
    const learn = p.bar * sec.bar < 8 && sec.voices[0]?.gate && score.gateBase < 0.6 ? 0.6 : score.gateBase;
    if (learn !== p.gate) { p.gate = learn; p.onGate?.(learn, t); }
  }
  // A boss phase has changed: from the next beat on the fill, then the sections of the new phase.
  function leap() {
    p.phase = mix.phase;
    const target = score.sections.find((x) => x.name === 'fill');
    if (!target) return;
    fadeMusic(e, p.t, 0.18);
    p.sec = target; p.bar = 0; p.pos = 0; p.events = null;
  }

  // Schedule everything that starts before `until` (context time).
  p.advance = (until) => {
    const now = e.ctx.currentTime;
    if (p.t < now - 0.001 && !p.done) p.late++;                  // a window that started in the past
    if (p.t < now - 0.02) p.t = now + 0.02;                      // fell behind: skip ahead, no burst
    while (!p.done && p.t < until) {
      if (mix.phase !== p.phase && Math.abs(p.pos % 1) < 1e-6) leap();
      const sec = p.sec, spb = 60 / p.bpm();
      if (!p.events) { barStart(p.t, spb); p.events = buildBar(); }
      const barBeat = p.bar * sec.bar + p.pos;
      for (const ev of p.events) {
        if (ev.b >= p.pos - 1e-6 && ev.b < p.pos + GRID - 1e-6) {
          // swing: the off-beat eighth moves to two thirds of the quarter
          const b = sec.swing && Math.abs((ev.b % 1) - 0.5) < 1e-6 ? ev.b + 1 / 6 : ev.b;
          emit(ev, p.t + (b - p.pos) * spb, spb, barBeat - p.pos + ev.b);
        }
      }
      if (Math.abs(p.pos % 1) < 1e-6) extras(barBeat, p.t, spb);
      p.grid.push({ t: p.t, beats: p.beats, local: barBeat, sec, spb });
      if (p.grid.length > 64) p.grid.shift();
      p.t += GRID * spb;
      p.pos += GRID; p.beats += GRID;
      if (p.pos >= sec.bar - 1e-6) {
        p.pos = 0; p.events = null; p.bar++;
        if (p.bar >= sec.count) {
          const next = following(sec);
          p.bar = 0;
          if (!next) p.done = true;
          else { if (next.index <= sec.index && !sec.hold) p.pass++; p.sec = next; }
        }
      }
    }
    while (p.heart < until) {                                    // two soft purring beats per second
      if (mix.lives <= 1 && !mix.musicOff && mix.acc) heartbeat(e, Math.max(now, p.heart));
      p.heart += 1;
    }
  };

  p.skip = () => { p.t += GRID * 60 / p.bpm(); p.pos = Math.min(p.pos + GRID, p.sec.bar - GRID); };   // leave out the window that failed

  // Where the song is at context time t: { beat (inside the section), sec, spb, beats (since the start) }.
  p.beatAt = (t) => {
    let g = p.grid[0];
    for (const x of p.grid) if (x.t <= t) g = x;
    if (!g) return { beat: 0, beats: 0, sec: p.sec, spb: 60 / p.bpm() };
    const d = (t - g.t) / g.spb;
    return { beat: g.local + d, beats: g.beats + d, sec: g.sec, spb: g.spb };
  };
  p.nextGrid = (t, quarters) => {                                // next multiple of `quarters` at or after t
    const x = p.beatAt(t);
    const q = Math.ceil(x.beats / quarters - 1e-3) * quarters;
    const d = Math.max(0, q - x.beats);
    return { t: t + d * x.spb, beat: x.beat + d, sec: x.sec, spb: x.spb };
  };
  p.chord = (beat, sec = p.sec) => {
    const c = chordAt(sec, beat), tr = live(sec);
    return { pc: (c.pc + tr + 120) % 12, tones: c.tones.map((x) => (x + tr + 120) % 12) };
  };
  // The note a collected star plays: the tune itself, or the nearest chord tone, one octave up.
  p.starNote = (beat, sec = p.sec) => {
    const v = sec.voices.find((x) => x.star) || sec.voices.find((x) => x.gate) || sec.voices[0];
    const chord = p.chord(beat, sec);
    let note = null, age = Infinity;
    if (v) {
      const b = ((beat % sec.length) + sec.length) % sec.length;
      for (const n of v.notes) {
        const a = (b - n.beat + sec.length + 1e-6) % sec.length;
        if (a < age) { age = a; note = n; }
      }
    }
    let m = note ? note.midi + live(sec) : midiAt(chord.pc, 67);
    if (note && age >= note.dur) m = nearestTone(chord, m);
    m += (v ? v.oct : 0) + 12;
    while (m > 91) m -= 12;
    while (m < 72) m += 12;
    return m;
  };
  return p;
}

function heartbeat(e, t) {
  const out = channelInput(e, 'bass', 'acc');
  [[0, 0.9], [0.24, 0.6]].forEach(([d, v]) => {
    addVoice(e, t + d, 'acc', 0.2, (g) => {
      g.connect(out);
      const am = gain(e, 0.6, g);
      const depth = gain(e, 0.4); depth.connect(am.gain);
      const hit = gain(e, 0, am);
      const lp = filter(e, 'lowpass', 180, hit, 2);
      const end = env(hit.gain, t + d, 0.03, v * 1.6, 0, 0.07, 0.06, t + d + 0.2);
      return { srcs: [noise(e, t + d, end, lp), osc(e, 'sine', 25, t + d, end, depth), osc(e, 'sine', 62, t + d, end, gain(e, 0.45, hit))], end };
    });
  });
}
