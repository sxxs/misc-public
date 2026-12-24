// Public interface of the sound: createAudio() for the game, renderSong() for measuring.
import { ARR } from './arrange.js';
import { createEngine, setWeather, fadeMusic, activeVoices, play } from './synth.js';
import { createPlayer, defaultMix } from './scheduler.js';
import { SFX, SFX_NAMES } from './sfx.js';

export { SFX_NAMES, ARR };
const SONG_ARR = { alle: 'ch1', glocken: 'ch2', tannen: 'ch3', stille: 'ch4', kinder: 'ch5', winter: 'detlef', fuchs: 'gans', mann: 'nuss', jingle: 'saugi', froh: 'finale' };
const droneHz = (gap) => 220 + Math.max(0, Math.min(1, (170 - gap) / 130)) * 900;
const noop = () => {};

export function createAudio({ music = true, sfx = true } = {}) {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) {
    return { unlock: noop, scene: noop, update: noop, onEvent: noop, setMusic: noop, setSfx: noop, pause: noop, resume: noop, stats: { voices: 0, state: 'none', late: 0 } };
  }
  const s = {
    ctx: null, e: null, player: null, timer: 0, scene: 'title', want: 'title', door: 25, music, sfx, paused: false,
    mix: defaultMix(), gateBase: 1, openUntil: 0, lastStar: -1, last: {}, late: 0, lastTick: 0, loadUntil: 0, weather: 'klar', grey: 0,
  };
  s.mix.musicOff = !music;

  const beatLen = () => 60 / (s.player ? s.player.bpm() : 100);

  function setGate(base, t) {
    s.gateBase = base;
    if (!s.e) return;
    if (t >= s.openUntil) { s.e.gate.gain.cancelScheduledValues(t); s.e.gate.gain.setTargetAtTime(base, t, 0.05); }
  }
  function openGate(t) {
    const g = s.e.gate.gain, beat = beatLen();
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1, t, 0.012);
    s.openUntil = t + 1.5 * beat;
    g.setTargetAtTime(s.gateBase, s.openUntil, 0.5 * beat / 3);
  }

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
    s.player = createPlayer(s.e, id, { door: s.door, at: at + (fill ? 0.4 : 0), mix: s.mix });
    if (fill && !s.mix.musicOff) {
      const c = s.player.chord(0, s.player.sec);
      [0, 1, 2, 0].forEach((k, i) => {
        let m = 62 + ((c.tones[k] - 62) % 12 + 12) % 12 + (i === 3 ? 12 : 0);
        play(s.e, 'zacc', 'acc', m, at + 0.02 + i * 0.09, 0.3, 0.9);
      });
      play(s.e, 'bells', 'acc', 60, at + 0.3, 0.2, 0.6);
    }
    s.openUntil = 0;
    setGate(s.scene !== 'run' ? 1 : s.player.score.gateBase, at);       // bosses have no stars: higher base
  }

  function tick() {
    if (!s.ctx || s.ctx.state !== 'running' || !s.player) return;
    const real = performance.now();
    if (s.lastTick && real - s.lastTick > 60) s.loadUntil = real + 4000;   // page under load
    s.lastTick = real;
    const ahead = real < s.loadUntil ? 0.25 : 0.12;
    const before = s.player.late;
    s.player.advance(s.ctx.currentTime + ahead);
    s.late += s.player.late - before;
  }
  function startTimer() {
    if (!s.timer) { s.lastTick = 0; s.timer = setInterval(tick, 25); }
  }
  function stopTimer() { clearInterval(s.timer); s.timer = 0; }

  function harmony() {
    if (!s.player) return { chord: { pc: 0, tones: [0, 4, 7] }, key: 0 };
    const { beat, sec } = s.player.beatAt(s.ctx.currentTime);
    // the key of a section is taken from its last chord
    const last = sec.bars[sec.count - 1];
    return { chord: s.player.chord(beat, sec), key: (last[last.length - 1].pc + s.player.transpose(sec) + 120) % 12 };
  }

  // iOS may leave the context 'interrupted' (call, app switch): the next touch wakes it.
  const wake = () => { if (s.ctx && !s.paused && s.ctx.state !== 'running') s.ctx.resume().catch(noop); };

  const api = {
    unlock() {
      if (!s.ctx) {
        try { s.ctx = new AC({ latencyHint: 'interactive' }); } catch { try { s.ctx = new AC(); } catch { return; } }
        s.e = createEngine(s.ctx);
        s.e.musicOn.gain.value = s.music ? 1 : 0;
        s.e.sfxOn.gain.value = s.sfx ? 1 : 0;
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
      mix.tier = boss === 'baum' ? Math.max(0, Math.min(3, 3 - b.hp)) : 0;
      mix.phase = boss ? b.phase || 1 : 1;
      mix.neujahr = !!(world.eggs && world.eggs.neujahr);
      // chapter 6 changes its tune with the door
      const changed = want !== s.want || (want === 'ch6' && world.door !== s.door);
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
        if (s.player && !s.mix.musicOff) openGate(now);
        if (!s.sfx || !s.player) return;
        const g = s.player.nextGrid(now + 0.01, 0.25);           // next sixteenth
        if (g.t - s.lastStar < 0.05) return;                     // one note per sixteenth
        s.lastStar = g.t;
        const midi = s.player.starNote(g.beat, g.sec);
        const c = s.player.chord(g.beat, g.sec);
        let below = midi - 3;
        while (!c.tones.includes(((below % 12) + 12) % 12)) below--;
        SFX.star(s.e, g.t, { midi, below, value: event.value }, null);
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
        peak: s.e ? s.e.peakVoices : 0, dropped: s.e ? s.e.dropped : 0, song: s.player ? s.player.id : null,
      };
    },
  };
  return api;
}

const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;

// id: arrangement ('ch1', 'gans', ...) or song ('alle', ...). lead: 0..1 = lead gate.
// layers: { combo, lives, acc, melody, voices: ['a'], intro, tier, phase, minze, gap, grey, door, neujahr }.
// Condition-bound voices and sections follow combo / phase / tier / lives.
export async function renderSong(id, secs, { layers = {}, weather = 'klar', lead = 1, sampleRate = 44100 } = {}) {
  const arrId = ARR[id] ? id : SONG_ARR[id];
  const ctx = new (OAC())(2, Math.ceil(secs * sampleRate), sampleRate);
  const e = createEngine(ctx);
  const mix = Object.assign(defaultMix(), layers, { weather });
  mix.lead = layers.melody !== false && lead > 0;
  e.gate.gain.value = lead;
  setWeather(e, weather, layers.grey || 0, 0, 0);
  if (layers.gap !== undefined) e.droneLp.frequency.value = droneHz(layers.gap);
  const player = createPlayer(e, arrId, { door: layers.door || 25, at: 0.05, mix });
  player.advance(secs);
  const buf = await ctx.startRendering();
  buf.info = { voices: e.peakVoices, dropped: e.dropped, arr: arrId, late: player.late };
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
