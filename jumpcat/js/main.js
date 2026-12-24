// Shell: fixed-step loop, game states, screens, saving.
import { VERSION, DT, BOSS_DOORS, CHAPTERS, chapterOf } from './shared/const.js';
import { T } from './shared/texts.js';
import { computeView, makeCam, updateCam, toScreen } from './shared/view.js';
import { createWorld, step, drainEvents, continueEndless } from './sim/world.js';
import { createBot } from './sim/bot.js';
import { hurt } from './sim/cat.js';
import { createRenderer } from './art/renderer.js';
import { drawMouse } from './art/scenes.js';
import { drawWear } from './art/cat.js';
import { createAudio } from './audio/audio.js';
import { createInput } from './shell/input.js';
import { createHud } from './shell/hud.js';
import { createScreens } from './shell/screens.js';
import { loadSave, writeSave, defaults, record as recordFor, reachedIn, recordDaily, dailyBest, dayKey } from './shell/save.js';
import { WISHES, createTracker, openWishes, progressOf, settle, unlocked as unlockedWear, wishFor, GARMENTS } from './shell/wishes.js';
import { ICON } from './shell/icons.js';
import { eggsFor, EGG_IDS } from './shell/eggs.js';
import { readParams, dateFor, createOverlay } from './shell/debug.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const hudRoot = $('hud');
const params = readParams(location.search);
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => motion.matches;
const date = dateFor(params);
const flags = eggsFor(date);

const data = params.direct ? defaults() : loadSave();
const save = () => { if (!params.direct) writeSave(data); };
if (params.mute) { data.music = false; data.sfx = false; }
if (params.mode) data.mode = params.mode;
let tracker = null;              // watches the run for wishes

const renderer = createRenderer(canvas, { reduced: reduced(), low: params.low });
const audio = createAudio({ music: data.music, sfx: data.sfx });
const events = [];               // the last 200, for tests

let mode = 'boot';               // story | title | run | paused | ticks | over | finale
let world = null, bot = null, cam = makeCam(), view = null, seed = 0;
let run = null;                  // bookkeeping of the current run
let streak = { door: 0, n: 0, mode: '' };  // game overs in a row at one start door (memory only): the sim helps with `retry`
let earlyOvers = 0;              // Straßenkatze: game overs before door 5 in a row
let acc = 0, last = 0, finaleT = 0;
let focus = 0;                   // 0 in play; glides to 1 while paused (the cat hides in the knitting)
let viewMinW = 0;

/* ---------- layout ---------- */
const probe = $('safe');
function readCss() {
  const s = getComputedStyle(probe);
  const px = (v) => parseFloat(v) || 0;
  return {
    w: document.documentElement.clientWidth, h: window.innerHeight,
    dpr: params.low ? 1 : window.devicePixelRatio || 1,
    safe: { t: px(s.paddingTop), r: px(s.paddingRight), b: px(s.paddingBottom), l: px(s.paddingLeft) },
  };
}
function resize() {
  viewMinW = cam.minW;
  view = computeView(readCss(), viewMinW);
  renderer.resize(view);
  const stage = view.w * view.scale;
  hudRoot.style.left = `${view.left}px`;
  hudRoot.style.width = `${stage}px`;
  hudRoot.classList.toggle('wide', view.css.h < 500 && stage >= 760);
}
window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);

/* ---------- eggs ---------- */
function seeEgg(id) {
  if (data.eggs.includes(id)) return;
  data.eggs.push(id);
  save();
}

/* ---------- sound ---------- */
function setSetting(key, value) {
  data[key] = value;
  (key === 'music' ? audio.setMusic : audio.setSfx).call(audio, value);
  hud.setSound(data.music || data.sfx);
  save();
  return value;
}
const toggle = (key) => setSetting(key, !data[key]);
let unlocked = false;
function unlock() {
  audio.unlock();
  if (!unlocked) { unlocked = true; audio.scene(mode === 'finale' ? 'finale' : mode === 'over' ? 'over' : mode === 'title' || mode === 'story' ? 'title' : 'run'); }
}
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });
const scene = (id) => audio.scene(id);

/* ---------- HUD, screens, input ---------- */
const screens = createScreens($('screen'));
const hud = createHud(hudRoot, {
  onPause: () => pause(),
  seenFirst: (key) => data.hints.includes(key),
  onFirst: (key) => { data.hints.push(key); save(); },
  onSound: () => { const on = !(data.music || data.sfx); setSetting('music', on); setSetting('sfx', on); },
});
hud.setSound(data.music || data.sfx);

const input = createInput(canvas, {
  onBlur: () => { if (mode === 'run' && !bot) pause(); else if (mode === 'ticks') pause(); },
  onPress: () => {},
  onKey: (e) => {
    if (e.code === 'KeyM') { if (!e.repeat) toggle('music'); return true; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) { if (mode === 'run') pause(); else if (mode === 'paused') resume(); }
      return true;
    }
    // Any other letter during play: the cat walks over the keyboard.
    if (mode === 'run' && !e.repeat && /^(Key|Digit)/.test(e.code) && e.code !== 'KeyW') {
      const keys = 'asdfghjklöäqwertzuiop';
      const mash = Array.from({ length: 12 }, () => keys[Math.floor(Math.random() * keys.length)]).join('');
      hud.toast(`${mash}  ${T.egg.tastatur}`, { dur: 1 });
      seeEgg('tastatur');
      return true;
    }
    return false;
  },
});

/* ---------- title ---------- */
let catTaps = 0;
const wear = () => (data.wear && unlockedWear(data).includes(data.wear) ? data.wear : null);
function titleState(now) { return { ornaments: data.ornaments.map(Boolean), trophies: data.trophies, now, letters: 0, wear: wear() }; }

/* ---------- wishes, wardrobe, today's run ---------- */
const today = () => dayKey(dateFor(params));
const wishItems = () => openWishes(data).map((w) => { const p = progressOf(data, w); return { text: T.wish.item[w.id], progress: p ? `${p.have}/${p.need}` : '' }; });
const garmentNames = (ids) => ids.map((id) => T.wardrobe.item[WISHES.find((w) => w.id === id).wear]);
function gifts(ids) {
  if (!ids.length) return;
  run?.gifts.push(...ids);
  for (const name of garmentNames(ids)) hud.toast(`${T.wish.got} ${T.wardrobe.unlocked(name)}`, { prio: 2, dur: 2.2, wait: 8 });
  save();
}

// The cat in a garment; until the art has drawWear, a jumper stands in.
function paintWear(holder, id, locked) {
  const cv = document.createElement('canvas');
  cv.width = 92; cv.height = 80;               // two pixels per stitch
  cv.setAttribute('aria-hidden', 'true');
  holder.append(cv);
  drawWear(cv, id || null, { locked });
}

async function share() {
  const date = run.daily, best = dailyBest(data, date, run.mode);
  const shown = date.split('-').reverse().join('.');
  const text = `${T.daily.text(shown, T.mode[run.mode].name, best.door, best.stars)} ${new URL('./', location.href).href}`;
  try {
    if (navigator.share) { await navigator.share({ text }); return ''; }
  } catch (e) { if (e.name === 'AbortError') return ''; }
  try { await navigator.clipboard.writeText(text); return T.daily.copied; } catch { return text; }
}
const dailyPanel = () => {
  if (!run.daily) return null;
  const best = dailyBest(data, run.daily, run.mode);
  return { best: T.daily.best(best.door, best.stars), days: T.daily.days(data.dailyCount) };
};

function showChapters() {
  screens.chapters({ mode: data.mode, reached: reachedIn(data, data.mode), finished: data.finished, onStart: (d) => startRun(d), onBack: () => showTitle('chapters') });
}
function showWishes() {
  const extra = [];
  if (data.dailyCount) extra.push(T.daily.days(data.dailyCount));
  if (data.eggs.length) extra.push(T.seen(data.eggs.length, EGG_IDS.length));
  screens.wishes({
    open: wishItems(), done: WISHES.filter((w) => data.wishes.done.includes(w.id)).map((w) => T.wish.item[w.id]), total: WISHES.length, extra,
    onBack: () => showTitle('wishes'),
  });
}
function showWardrobe() {
  const have = unlockedWear(data);
  screens.wardrobe({
    items: GARMENTS.map((id) => ({ id, name: T.wardrobe.item[id], locked: !have.includes(id), how: T.wish.item[wishFor(id).id] })),
    wear: wear() || '', paint: paintWear,
    onWear: (id) => { data.wear = id; save(); },
    onBack: () => showTitle('wardrobe'),
  });
}

// Where the title scene puts the cat (CSS px): on the floor, left of the fir (see stageArea in art/scenes.js).
function titleCatArea() {
  const unit = renderer.knit?.unit || 3, st = view.scale * unit, { w, h } = view.css;
  const side = w > h && h <= 620;
  const top = (view.css.safe?.t || 0) + 2 * st;
  const floor = side ? h - 10 * st : h - Math.min(h * 0.54, 330);
  const width = view.w * view.scale * (side ? 0.54 : 1);
  return { left: view.left, top: Math.max(top, floor - 28 * st), width: width / 2, height: 30 * st };
}

function showTitle(from) {
  mode = 'title';
  world = null;
  hudRoot.hidden = true;
  cam = makeCam();
  resize();
  input.clear();
  catTaps = 0;
  scene('title');
  if (flags.neujahr) seeEgg('neujahr');
  for (const id of ['juli', 'herbst', 'nikolaus', 'silvester']) if (flags[id]) seeEgg(id);
  if (settle(data).length) save();
  screens.title({
    daily: { best: (m) => dailyBest(data, today(), m), days: data.dailyCount },
    onDaily: startDaily,
    onChapters: showChapters, onWishes: showWishes, onWardrobe: showWardrobe,
    catArea: titleCatArea(),
    data, flags, offline: navigator.onLine === false,
    mode: data.mode,
    recordOf: (m) => ({ reached: reachedIn(data, m), bestDoor: recordFor(data, m).bestDoor, bestStars: recordFor(data, m).bestStars }),
    onMode: (m) => { data.mode = m; save(); },
    onStart: (door) => {
      if (!data.storySeen && door === 1) {
        mode = 'story';
        screens.story(() => { screens.story.end?.(); data.storySeen = true; save(); startRun(1); });
      } else startRun(door);
    },
    onSwitch: (k) => toggle(k),
    onCat: (b) => {
      if (++catTaps < 9) return;
      catTaps = 0;
      seeEgg('bauch');
      b.textContent = T.egg.bauch;
      b.classList.add('said');
      setTimeout(() => { b.textContent = ''; b.classList.remove('said'); }, 1800);
    },
  });
  // Back from a sheet: the focus returns to the button that opened it.
  if (typeof from === 'string') $('screen').querySelector(`[data-a="${from}"]`)?.focus({ preventScroll: true });
}

/* ---------- run ---------- */
function force() {
  const f = {};
  if (params.weather) f.weather = params.weather;
  if (params.challenge) f.challenge = params.challenge;
  if (params.lives !== null) f.lives = params.lives;
  return f;
}
const bossDoor = (id) => Number(Object.keys(BOSS_DOORS).find((d) => BOSS_DOORS[d] === id)) || null;

const startDaily = () => startRun(1, {}, today());

// daily: the date of today's run; the sim picks its course from it, the same for everybody.
function startRun(door, extra = {}, daily = null) {
  seed = params.seed !== null ? params.seed : (Math.random() * 2 ** 31) >>> 0;
  const way = data.mode;
  if (door !== streak.door || way !== streak.mode) streak = { door, n: 0, mode: way };
  world = daily ? createWorld({ daily, startDoor: 1, mode: way, force: { ...force(), ...extra } })
    : createWorld({ seed, startDoor: door, retry: streak.n, mode: way, eggs: flags, force: { ...force(), ...extra } });
  seed = world.seed;
  tracker = createTracker(data, { mode: way, startDoor: door });
  bot = params.bot !== null ? createBot({ sigma: params.bot, seed }) : null;
  run = { start: door, door: 0, daily, gifts: [], mode: way, ornaments: [], trophy: null, prevBest: daily ? dailyBest(data, daily, way)?.stars ?? 0 : recordFor(data, way).bestStars, sleigh: false };
  hud.setMode(way);
  cam = makeCam();
  cam.x = cam.px = world.cat.x;
  acc = 0;
  focus = 0;
  mode = 'run';
  screens.hide();
  document.activeElement?.blur?.();
  hudRoot.hidden = false;
  hudRoot.classList.remove('paused');
  hud.reset();
  input.clear();
  resize();
  renderer.preload(world.chapter || chapterOf(door));
  audio.resume();
  scene('run');
  if (world.door === 1) hud.setHints(true);
  if (flags.heiligabend && door === 1) { hud.toast(T.egg.heiligabend, { dur: 2.4, wait: 6 }); seeEgg('heiligabend'); }
  if (flags.nacht) { hud.toast(T.egg.nacht, { dur: 2.4, wait: 6 }); seeEgg('nacht'); }
}

function progress() {
  // Today's run has its own results: its forks can double the stars
  if (run.daily) return recordDaily(data, run.daily, run.mode, world.door, world.stars);
  const rec = recordFor(data, run.mode);
  rec.bestStars = Math.max(rec.bestStars, world.stars);
}

function onDoor(e) {
  // A door is completed once the next one starts.
  if (run.door && e.door === run.door + 1 && run.door <= 24) hang(run.door);
  run.door = e.door;
  const rec = recordFor(data, run.mode);
  if (!run.daily) rec.bestDoor = Math.max(rec.bestDoor, e.door);
  rec.reached = Math.max(rec.reached, e.door);
  progress();
  save();
  // Sprites of the next chapter while the boss of this one is on.
  if (e.boss && e.chapter < CHAPTERS.length) renderer.preload(e.chapter + 1);
  if (e.chapter === 4 && !run.sleigh) { run.sleigh = true; seeEgg('schlitten'); hud.toast(T.egg.schlitten, { dur: 2, wait: 6 }); }
}
function hang(door) {
  if (data.ornaments[door - 1]) return;
  data.ornaments[door - 1] = 1;
  run.ornaments.push(door);
}

function trophy(id, clean) {
  const grade = clean ? 2 : 1;
  if (grade <= (data.trophies[id] ?? 0)) return;
  data.trophies[id] = grade;
  run.trophy = id;
  save();
}

function onEvent(e) {
  events.push(e);
  if (events.length > 200) events.shift();
  // Before the panels: a wish can be fulfilled by the very event that ends the run.
  if (tracker) gifts(tracker.onEvent(e, world));
  switch (e.type) {
    case 'door': onDoor(e); break;
    case 'boss':
      if (e.step === 'done') { trophy(e.id, world.boss?.clean); streak = { door: 0, n: 0, mode: '' }; }
      break;
    case 'over': gameOver(e); break;
    case 'finale': finale(e); break;
    default:
  }
}

function gameOver(e) {
  mode = 'over';
  progress();
  const record = e.stars > run.prevBest && e.stars > 0;
  if (record) seeEgg('maus');
  save();
  // Again: the boss door if she lost there, else the first door of the chapter.
  const boss = e.boss && T.boss[e.boss] ? e.boss : null;
  const from = boss ? e.door : CHAPTERS[chapterOf(e.door) - 1].first;
  streak = { door: from, n: from === streak.door ? streak.n + 1 : 1, mode: run.mode };
  earlyOvers = run.mode === 'strasse' && e.door < 5 ? earlyOvers + 1 : 0;
  scene('over');
  hudRoot.hidden = true;
  screens.over({
    door: e.door, stars: e.stars, record, mode: run.mode,
    gifts: garmentNames(run.gifts), wishes: wishItems(), daily: dailyPanel(), onShare: share,
    onEasier: earlyOvers >= 2 && !run.daily ? () => { data.mode = 'stube'; earlyOvers = 0; save(); startRun(from); } : null,
    line: T.over.lines[Math.floor(Math.random() * T.over.lines.length)],
    ornaments: run.ornaments, trophy: run.trophy,
    retry: run.daily ? T.daily.again : boss ? T.over.bossAgain(T.boss[boss].card) : T.over.again(from),
    onAgain: run.daily ? startDaily : () => startRun(from),
    onTitle: showTitle,
    onMouse: (cv) => { const g = cv.getContext('2d'); g.scale(2, 2); drawMouse(g, 32, 32); },
  });
}

function finale(e) {
  mode = 'finale';
  finaleT = 0;
  hang(24);
  progress();
  save();
  scene('finale');
  hudRoot.hidden = true;
  screens.finale({
    lives: e.lives, mode: run.mode, gifts: garmentNames(run.gifts), daily: run.daily, onShare: share,
    onEndless: () => {
      continueEndless(world);
      screens.hide();
      hudRoot.hidden = false;
      hud.reset();
      input.clear();
      acc = 0;
      mode = 'run';
      scene('run');
    },
    onBench: showTitle,
  });
  run.finaleLives = e.lives;
}

// Middle of the cat in CSS px, so the pause panel can keep clear of it.
function catOnScreen() {
  const p = toScreen(view, cam, world.cat.x, world.cat.y - 18);
  return { x: p.x, y: p.y, w: view.css.w, h: view.css.h, top: view.css.safe?.t || 0 };
}

function pause() {
  if (mode !== 'run' && mode !== 'ticks') return;
  mode = 'paused';
  hudRoot.classList.add('paused');       // no leftover text behind the panel
  input.clear();
  audio.pause();
  screens.pause({
    settings: { music: data.music, sfx: data.sfx },
    cat: catOnScreen,
    wishes: wishItems(),
    mods: (world.mods || []).map((id) => T.fork.mod[id]?.name).filter(Boolean),
    onPoke: () => renderer.poke?.(),
    onResume: resume,
    onRestart: () => (run.daily ? startDaily() : startRun(run.start)),
    onTitle: () => { progress(); save(); audio.resume(); showTitle(); },
    onSwitch: (k) => toggle(k),
  });
}
function resume() {
  if (mode !== 'paused') return;
  mode = 'ticks';
  audio.resume();
  document.activeElement?.blur?.();
  screens.ticks(
    () => audio.onEvent({ type: 'lampe', x: world.cat.x, y: world.cat.y }, world),
    () => { if (mode !== 'ticks') return; screens.hide(); hudRoot.classList.remove('paused'); input.clear(); acc = 0; last = performance.now(); mode = 'run'; },
  );
}

/* ---------- loop ---------- */
function simStep(override) {
  step(world, override || (bot ? bot.input(world) : input.take()));
  updateCam(cam, world, DT);
  for (const e of drainEvents(world)) {
    renderer.onEvent(e, world);
    audio.onEvent(e, world);
    hud.onEvent(e, world);
    onEvent(e);
    if (mode !== 'run') break;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
  last = now;
  const t = now / 1000;
  const t0 = performance.now();
  if (mode === 'title' || mode === 'story') {
    renderer.drawTitle(view, titleState(t));
  } else if (mode === 'finale') {
    finaleT += dt;
    renderer.drawFinale(view, finaleT, { lives: run.finaleLives, wear: wear() });
    audio.update(world);
  } else if (world) {
    let alpha = 1;
    if (mode === 'run') {
      acc = Math.min(acc + dt, 0.1);
      while (acc >= DT && mode === 'run') { simStep(); acc -= DT; }
      alpha = Math.max(0, Math.min(1, acc / DT));
    }
    if (mode === 'finale') return;
    if (Math.abs(cam.minW - viewMinW) > 0.5) resize();
    focus = mode === 'paused' ? Math.min(1, focus + dt / 1.2) : Math.max(0, focus - dt / 0.25);
    renderer.draw(world, cam, view, { alpha, now: t, reduced: reduced(), focus, wear: wear() });
    audio.update(world);
    if (mode === 'run') hud.update(world, dt);
  }
  overlay?.frame(now, { ms: (performance.now() - t0).toFixed(1), voices: audio.stats?.voices ?? 0, door: world?.door ?? '-', seed });
}

const overlay = params.debug ? createOverlay() : null;

/* ---------- test hooks ---------- */
window.spiel = {
  version: VERSION,
  get world() { return world; },
  get cam() { return cam; },
  get view() { return view; },
  get seed() { return seed; },
  get mode() { return mode; },
  get focus() { return focus; },
  get retry() { return streak.n; },
  events, audio, renderer, hud, data,
  step(n = 1) {
    for (let i = 0; i < n && (mode === 'run'); i++) { simStep(); hud.update(world, DT); }
  },
  jump() { if (mode === 'run') simStep({ down: true, pressed: 1 }); },
  goto(door) { startRun(door); },
  daily: startDaily,
  setWeather(id) { startRun(world?.door || 1, { weather: id }); },
  kill() {
    if (!world) return;
    for (let i = 0; i < 20 && world.phase !== 'over'; i++) { world.cat.invuln = 0; world.cat.box = false; hurt(world, 'debug'); }
    for (const e of drainEvents(world)) { renderer.onEvent(e, world); audio.onEvent(e, world); hud.onEvent(e, world); onEvent(e); }
  },
  bot(sigma) { bot = sigma === null || sigma === undefined ? null : createBot({ sigma, seed }); },
};

/* ---------- start ---------- */
resize();
if (params.direct) {
  startRun(params.door ?? (params.boss ? bossDoor(params.boss) : null) ?? 1);
} else {
  showTitle();
  renderer.preload(1);
}
last = performance.now();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && !params.debug) {
  // Not on 'load': that event may have passed before this module ran.
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
