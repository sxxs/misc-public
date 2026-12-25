// Public interface of the sound: createAudio() for the game, renderSong() for measuring.
import { ARR } from './arrange.js';
import { createEngine, setWeather, fadeMusic, activeVoices, play } from './synth.js';
import { createPlayer, defaultMix } from './scheduler.js';
import { SFX, SFX_NAMES } from './sfx.js';

export { SFX_NAMES, ARR };
const droneHz = (gap) => 220 + Math.max(0, Math.min(1, (170 - gap) / 130)) * 900;
const noop = () => {};
const BOSSES = new Set(['detlef', 'gans', 'nuss', 'saugi', 'baum']);

// The gate over theme A: `base` without stars, fully open for 1.5 beats after each star.
function createGate(e) {
  const g = e.gate.gain;
  const o = { base: 1, until: 0 };
  o.set = (base, t, tc = 0.12) => {
    o.base = base;
    if (t >= o.until) { g.cancelScheduledValues(t); g.setTargetAtTime(base, t, tc); }
    else g.setTargetAtTime(base, o.until, tc);
  };
  o.open = (t, beat) => {
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1, t, 0.012);
    o.until = t + 1.5 * beat;
    g.setTargetAtTime(o.base, o.until, 0.5 * beat / 3);
  };
  return o;
}
// The bell of a collected star, on the next sixteenth: the theme itself or the nearest chord tone.
function starBell(e, player, t, value, last) {
  const g = player.nextGrid(t + 0.01, 0.25);
  if (g.t - last < 0.05) return last;                              // one note per sixteenth
  const midi = player.starNote(g.beat, g.sec), c = player.chord(g.beat, g.sec);
  let below = midi - 3;
  while (!c.tones.includes(((below % 12) + 12) % 12)) below--;
  SFX.star(e, g.t, { midi, below, value, level: 0.5 + 0.5 * player.level }, null);
  return g.t;
}
const phaseOf = (b) => (b.id === 'saugi' && b.state === 'lap' ? 4 : b.id === 'baum' && b.hp <= 0 ? 4 : b.phase || 1);

export function createAudio({ music = true, sfx = true } = {}) {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) {
    return { unlock: noop, scene: noop, update: noop, onEvent: noop, setMusic: noop, setSfx: noop, pause: noop, resume: noop, stats: { voices: 0, state: 'none', late: 0 } };
  }
  const s = {
    ctx: null, e: null, player: null, timer: 0, scene: 'title', want: 'title', door: 25, music, sfx, paused: false,
    mix: defaultMix(), gate: null, lastStar: -1, last: {}, late: 0, lastTick: 0, gap: 0, loadUntil: 0, busyUntil: 0, weather: 'klar', grey: 0,
    faults: 0, clock: -1, clockAt: 0, probeAt: 0, probe: null, ear: null, mute: 0, rescues: 0,
  };
  s.mix.musicOff = !music;

  const beatLen = () => 60 / (s.player ? s.player.bpm() : 100);

  function switchTo(id) {
    if (!s.e) return;
    const now = s.ctx.currentTime;
    let at = now + 0.06, fill = false;
    if (s.player) {
      if (!s.player.done) {
        const g = s.player.nextGrid(now + 0.13, 1);              // finish the beat
        at = Math.min(g.t, now + 1.2);
        fill = true;
      }
      fadeMusic(s.e, at, 0.35);
    }
    // a boss is beaten: straight into the full theme, no hushed introduction
    const won = s.player && BOSSES.has(s.player.id) && /^ch\d$/.test(id);
    s.player = createPlayer(s.e, id, { door: s.door, at: at + (fill ? 0.4 : 0), mix: s.mix, begin: won ? 'AB' : null });
    if (fill && !s.mix.musicOff) {
      const c = s.player.chord(0, s.player.sec);
      [0, 1, 2, 0].forEach((k, i) => {
        let m = 62 + ((c.tones[k] - 62) % 12 + 12) % 12 + (i === 3 ? 12 : 0);
        play(s.e, 'zacc', 'acc', m, at + 0.02 + i * 0.09, 0.3, 0.9);
      });
      play(s.e, 'bells', 'acc', 60, at + 0.3, 0.2, 0.6);
    }
    s.gate.until = 0;
    if (s.scene !== 'run') s.gate.set(1, at);
    else s.player.onGate = (base, t) => s.gate.set(base, t);
    s.busyUntil = performance.now() + 2500;                      // a new scene also bakes new pictures
    s.player.advance(at + 0.7);
  }

  // The music must never stay away: whatever breaks, it starts again.
  function build() {                                             // mix graph on the current context
    s.e = createEngine(s.ctx);
    s.gate = createGate(s.e);
    s.e.musicOn.gain.value = s.music ? 1 : 0;
    s.e.sfxOn.gain.value = s.sfx ? 1 : 0;
    s.probe = s.ctx.createAnalyser(); s.probe.fftSize = 32;
    s.e.musicOn.connect(s.probe); s.e.sfxOn.connect(s.probe);
    s.ear = s.ctx.createAnalyser(); s.ear.fftSize = 32; s.e.duck.connect(s.ear); s.mute = 0;   // hears the music alone
    s.player = null; s.drone = undefined; s.last = {}; s.lastStar = -1;
    s.weather = 'klar'; s.grey = 0;                              // update() sets the real weather again
  }
  function restart(fresh) {
    const old = s.ctx, was = s.e;
    if (fresh) {                                                 // the device clock stands still: new context, the next touch wakes it
      s.ctx = new AC(); s.ctx.resume().catch(noop);
      old.close().catch(noop);
    } else { was.musicOn.disconnect(); was.sfxOn.disconnect(); }
    s.clock = -1; s.faults = 0;
    build(); switchTo(s.want);
  }
  const probeData = new Float32Array(32);
  function healthy(real) {
    if (s.ctx.currentTime !== s.clock) { s.clock = s.ctx.currentTime; s.clockAt = real; } else if (real - s.clockAt > 1500) { restart(true); return false; }
    if (real - s.probeAt > 1000) {                               // one broken number in a filter silences everything behind it
      s.probeAt = real;
      s.probe.getFloatTimeDomainData(probeData);
      if (!Number.isFinite(probeData[0])) { restart(false); return false; }
      s.ear.getFloatTimeDomainData(probeData);                   // notes are playing, but not a trace arrives
      const dead = !s.mix.musicOff && activeVoices(s.e) > 0 && probeData.every((x) => x === 0);
      s.mute = dead ? s.mute + 1 : 0;
      if (s.mute >= 4 && s.rescues < 5) { s.rescues++; restart(false); return false; }
    }
    return true;
  }

  function tick() {
    if (!s.ctx || s.ctx.state !== 'running' || !s.player) { s.clock = -1; return; }
    try {
      if (healthy(performance.now())) schedule();
    } catch (err) {                                              // a note failed: move on; failing again and again: start over
      console.warn('music', err);
      s.player.skip();
      if (++s.faults > 5) restart(false);
    }
  }
  function schedule() {
    const real = performance.now();
    // Look ahead 0.12 s; after a long gap at least twice that gap for a while, and more while a scene starts.
    const gap = s.lastTick ? (real - s.lastTick) / 1000 : 0;
    s.lastTick = real;
    if (gap > 0.06 && (gap >= s.gap || real > s.loadUntil - 1000)) { s.gap = gap; s.loadUntil = real + 4000; }
    if (real > s.loadUntil) s.gap = 0;
    const ahead = Math.min(0.8, Math.max(0.12, s.gap && 0.1 + 2 * s.gap, real < s.busyUntil ? 0.6 : 0));
    const before = s.player.late;
    s.player.advance(s.ctx.currentTime + ahead);
    s.late += s.player.late - before;
  }
  function startTimer() {
    if (!s.timer) { s.lastTick = 0; s.clock = -1; s.timer = setInterval(tick, 25); }
  }
  function stopTimer() { clearInterval(s.timer); s.timer = 0; }

  function harmony() {
    if (!s.player) return { chord: { pc: 0, tones: [0, 4, 7] }, key: 0 };
    const { beat, sec } = s.player.beatAt(s.ctx.currentTime);
    return { chord: s.player.chord(beat, sec), key: (s.player.transpose(sec) + 120) % 12, boss: s.player.id };   // all forms are written in C
  }

  // iOS may leave the context 'interrupted' (call, app switch): the next touch wakes it.
  const wake = () => { if (s.ctx && !s.paused && s.ctx.state !== 'running') s.ctx.resume().catch(noop); };

  const api = {
    unlock() {
      if (!s.ctx) {
        try { s.ctx = new AC({ latencyHint: 'interactive' }); } catch { try { s.ctx = new AC(); } catch { return; } }
        build();
        for (const type of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(type, wake, { capture: true, passive: true });
        switchTo(s.want);
      }
      const b = s.ctx.createBufferSource();
      b.buffer = s.ctx.createBuffer(1, 1, s.ctx.sampleRate);
      b.connect(s.ctx.destination); b.start(0);
      if (!s.paused) { s.ctx.resume().catch(noop); startTimer(); }
    },
    scene(id) {
      if (id === s.scene && id !== 'over') return;
      s.scene = id;
      if (id === 'run') return;                                  // update(world) picks the tune
      s.want = id;
      Object.assign(s.mix, defaultMix(), { musicOff: !s.music, neujahr: s.mix.neujahr });
      if (s.e) { setWeather(s.e, 'klar'); s.weather = 'klar'; switchTo(id); }
    },
    update(world) {
      if (s.scene !== 'run' || !world) return;
      const b = world.boss, mix = s.mix;
      const boss = b && b.state !== 'done' && ARR[b.id] ? b.id : null;
      const want = boss || 'ch' + Math.max(1, Math.min(6, world.chapter || 1));
      mix.weather = world.weather; mix.grey = world.grey || 0;
      mix.combo = world.combo || 0; mix.lives = world.lives;
      mix.minze = !!(world.cat && world.cat.big > 0);
      mix.sky = !boss && world.cat && world.cat.lane === 'sky' ? (world.sky && world.sky.theme) || 'wolken' : '';
      mix.tier = boss === 'baum' ? Math.max(0, Math.min(3, 3 - b.hp)) : 0;                // one semitone per tier
      mix.phase = boss ? phaseOf(b) : 1;
      mix.neujahr = !!(world.eggs && world.eggs.neujahr);
      const changed = want !== s.want;
      s.door = world.door;
      s.want = want;
      if (!s.e) return;
      const now = s.ctx.currentTime;
      if (changed) switchTo(want);
      const grey = Math.round(mix.grey * 20) / 20;
      if (s.weather !== mix.weather || (mix.weather === 'grau' && grey !== s.grey)) {
        s.weather = mix.weather; s.grey = grey;
        setWeather(s.e, mix.weather, grey, now);
      }
      if (boss === 'saugi') {
        const f = Math.round(droneHz(b.gap) / 20) * 20;
        if (f !== s.drone) { s.drone = f; s.e.droneLp.frequency.setTargetAtTime(f, now, 0.15); }
      }
    },
    onEvent(event, world) {
      if (!s.e || s.ctx.state !== 'running') return;
      const type = event.type;
      const now = s.ctx.currentTime;
      if (world && s.scene === 'run') s.mix.combo = world.combo || 0;
      if (type === 'star') {
        if (s.player && !s.mix.musicOff) s.gate.open(now, beatLen());
        if (s.sfx && s.player) s.lastStar = starBell(s.e, s.player, now, event.value, s.lastStar);
        return;
      }
      if (!s.sfx || !SFX[type]) return;
      const key = type + (event.step || '');
      if (now - (s.last[key] ?? -1) < 0.04) return;              // no stacking of identical effects
      s.last[key] = now;
      SFX[type](s.e, now + 0.008, event, harmony());
    },
    setMusic(on) {
      s.music = !!on; s.mix.musicOff = !on;
      if (s.e) { const p = s.e.musicOn.gain, t = s.ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(on ? 1 : 0, t + 0.05); }
    },
    setSfx(on) {
      s.sfx = !!on;
      if (s.e) { const p = s.e.sfxOn.gain, t = s.ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(on ? 1 : 0, t + 0.05); }
    },
    pause() {
      s.paused = true; stopTimer();
      if (s.ctx) s.ctx.suspend().catch(noop);
    },
    resume() {
      s.paused = false;
      if (s.ctx) { s.ctx.resume().catch(noop); startTimer(); }
    },
    get stats() {
      return {
        voices: s.e ? activeVoices(s.e) : 0, state: s.ctx ? s.ctx.state : 'locked', late: s.late,
        peak: s.e ? s.e.peakVoices : 0, dropped: s.e ? s.e.dropped : 0, song: s.player ? s.player.id : null, section: s.player ? s.player.sec.name : null,
      };
    },
  };
  return api;
}

const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;

// id: 'ch1', 'gans', ... lead: 0..1 = fixed gate, or 'stars': the gate follows `script` as in the game.
// layers: any field of the mix (combo, lives, phase, tier, minze, neujahr, grey, acc, voices: ['a'], intro), plus door, gap.
// script: [{ t, star: 1 } | { t, set: { combo: 5 } } | { t, sfx: 'jump', info }], sorted by time.
export async function renderSong(id, secs, { layers = {}, weather = 'klar', lead = 1, script = [], sampleRate = 44100 } = {}) {
  const ctx = new (OAC())(2, Math.ceil(secs * sampleRate), sampleRate);
  const e = createEngine(ctx);
  const mix = Object.assign(defaultMix(), layers, { weather });
  const live = lead === 'stars';
  mix.lead = layers.melody !== false && (live || lead > 0);
  if (!live) e.gate.gain.value = lead;
  setWeather(e, weather, layers.grey || 0, 0, 0);
  if (layers.gap !== undefined) e.droneLp.frequency.value = droneHz(layers.gap);
  const player = createPlayer(e, id, { door: layers.door || 25, at: 0.05, mix });
  const gate = createGate(e);
  if (live) player.onGate = (base, t) => gate.set(base, t);
  const sections = [];
  let last = -1, k = 0;
  let t = 0;
  const step = () => {
    for (; k < script.length && script[k].t <= t; k++) {
      const x = script[k];
      if (x.set) Object.assign(mix, x.set);
      if (x.star) { gate.open(t, 60 / player.bpm()); last = starBell(e, player, t, x.star, last); }
      if (x.sfx) { const b = player.beatAt(t); SFX[x.sfx](e, t + 0.008, x.info || {}, { chord: player.chord(b.beat, b.sec), key: (player.transpose(b.sec) + 120) % 12, boss: id }); }
    }
    player.advance(t + 0.12);
    const b = player.beatAt(t + 0.1);
    if (b.sec !== sections.at(-1)?.sec || b.beat < sections.at(-1).beat - 0.5) sections.push({ sec: b.sec, t: t + 0.1 - b.beat * b.spb, beat: b.beat });
    else sections.at(-1).beat = b.beat;
    t += 0.025;
  };
  // Build the graph in half-second portions while the context is held: like the game, and much faster.
  const until = (end) => { while (t < Math.min(secs, end)) step(); };
  until(0.6);
  for (let at = 0.5; at < secs; at += 0.5) ctx.suspend(at).then(() => { until(at + 0.6); ctx.resume(); });
  const buf = await ctx.startRendering();
  buf.info = { voices: e.peakVoices, dropped: e.dropped, arr: id, late: player.late, sections: sections.map((x) => ({ name: x.sec.name, t: x.t, bars: x.sec.count })) };
  return buf;
}

// One effect on its own, for the test page and measurements.
export async function renderSfx(name, info = {}, secs = 2.5, sampleRate = 44100) {
  const ctx = new (OAC())(2, Math.ceil(secs * sampleRate), sampleRate);
  const e = createEngine(ctx);
  const h = { chord: { pc: 0, tones: [0, 4, 7] }, key: 0 };
  SFX[name](e, 0.02, { midi: 84, below: 79, value: 1, n: 10, win: true, ...info }, h);
  return ctx.startRendering();
}
