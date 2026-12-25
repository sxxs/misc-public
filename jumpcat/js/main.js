// Shell: fixed-step loop, game states, screens, saving.
import { VERSION, DT, BOSS_DOORS, CHAPTERS, START_DOORS, chapterOf } from './shared/const.js';
import { REWARD, ROW, SKY } from './shared/balance.js';
import { T } from './shared/texts.js';
import { computeView, makeCam, updateCam, toScreen } from './shared/view.js';
import * as sim from './sim/world.js';
import { createBot } from './sim/bot.js';
import { hurt } from './sim/cat.js';
import { createRenderer } from './art/renderer.js';
import { drawMouse } from './art/scenes.js';
import { drawWear } from './art/cat.js';
import { createAudio } from './audio/audio.js';
import { createInput } from './shell/input.js';
import { createHud } from './shell/hud.js';
import { createScreens } from './shell/screens.js';
import { adopt, loadSave, writeSave, merge, defaults, record as recordFor, reachedIn, recordDaily, dailyBest, dayKey, SAVE_KEY } from './shell/save.js';
import { WISHES, createTracker, openWishes, closestWish, progressOf, settle, unlocked as unlockedWear } from './shell/wishes.js';
import { ICON } from './shell/icons.js';
import { eggsFor, EGG_IDS } from './shell/eggs.js';
import { readParams, dateFor, createOverlay } from './shell/debug.js';
import { shareResult, readDare } from './shell/share.js';
import { startUpdates, reloadIfFresh } from './shell/update.js';

const { createWorld, step, drainEvents, continueEndless } = sim;
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const hudRoot = $('hud');
const params = readParams(location.search);
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => motion.matches;
const date = dateFor(params);
const flags = eggsFor(date);

adopt(window.UMZUG);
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
let hold = 0;                    // s the picture still stands after a hit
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
  screens.setSwitch(key, value);
  save();
  return value;
}
const toggle = (key) => setSetting(key, !data[key]);
// The speaker button: everything off, and back to what was on before.
let before = { music: true, sfx: true };
function toggleSound() {
  const on = !(data.music || data.sfx);
  if (!on) before = { music: data.music, sfx: data.sfx };
  setSetting('music', on && before.music);
  setSetting('sfx', on && before.sfx);
  return on;
}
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
  onSound: toggleSound,
  reduced,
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
let lastPanelH = 0;             // kept while a sheet lies over the title, so the picture does not jump
const wear = () => (data.wear && unlockedWear(data).includes(data.wear) ? data.wear : null);
function titleState(now) { return { ornaments: data.ornaments.map(Boolean), trophies: data.trophies, now, letters: 0, wear: wear(), panelH: panelH(), reduced: reduced() }; }

// CSS px the title's buttons cover at the bottom; 0 in short landscape, where they stand beside the picture.
const sideTitle = () => view.css.w > view.css.h && view.css.h <= 620;
const finalePanel = () => {
  const panel = !sideTitle() && $('screen').querySelector('.finale .panel');
  return panel ? Math.max(0, Math.round(view.css.h - panel.getBoundingClientRect().top)) : 0;
};
function panelH() {
  const panel = !sideTitle() && $('screen').querySelector('.title .panel');
  return panel ? Math.max(0, Math.round(view.css.h - panel.getBoundingClientRect().top)) : lastPanelH;
}

/* ---------- wishes, wardrobe, today's run ---------- */
const today = () => dayKey(dateFor(params));
const wishItem = (w) => { const p = progressOf(data, w); return { garment: w.wear, text: T.wish.item[w.id], progress: p ? `${p.have}/${p.need}` : '' }; };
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

function share() {
  const best = dailyBest(data, run.daily, run.mode);
  return shareResult({ kind: 'daily', date: run.daily, mode: run.mode, door: best.door, stars: best.stars, wear: wear() });
}

// What the gold button does: go on with the saved run, else start at the furthest chapter reached.
function furthest(way) {
  if (way === 'strasse' ? data.strasseFinished : data.finished) return 25;
  const reached = reachedIn(data, way);
  return Math.max(...START_DOORS.filter((d) => d <= reached), 1);
}
function mainButton() {
  // a run saved by an older version cannot go on
  if (data.run && sim.canResume && !sim.canResume(data.run.snap)) { data.run = null; save(); }
  if (data.run) return { word: T.resume, line: T.menu.resume(data.run.door, data.run.lives), paw: data.run.mode === 'strasse' };
  const door = furthest(data.mode);
  const name = door >= 25 ? T.menu.endless : CHAPTERS[chapterOf(door) - 1].name;
  return { word: T.start, line: door > 1 ? T.menu.from(door, name) : '', paw: data.mode === 'strasse' };
}
function pressMain() {
  if (data.run) return resumeRun();
  const door = furthest(data.mode);
  if (!data.storySeen && door === 1) {
    mode = 'story';
    screens.story(() => { screens.story.end?.(); data.storySeen = true; save(); startRun(1); });
  } else startRun(door);
}
function showSettings() {
  screens.settings({
    mode: data.mode, data,
    onMode: (m) => { data.mode = m; save(); },
    onSwitch: (k) => toggle(k),
    onBack: () => showTitle('settings'),
  });
}
// True when a reload would disturb nobody.
const calm = () => mode === 'title' && $('screen').classList.contains('title');
function showDare(dare) {
  screens.dare({
    door: dare.door, stars: dare.stars, old: dare.date !== today(),
    onGo: () => { data.mode = dare.mode; save(); startRun(1, {}, dare.date, null, dare); },
    onBack: () => showTitle(),
  });
}

function showChapters() {
  screens.chapters({ mode: data.mode, reached: reachedIn(data, data.mode), finished: data.finished, onStart: (d) => startRun(d), onBack: () => showTitle('chapters') });
}
function showPullis() {
  const open = openWishes(data), have = unlockedWear(data);
  screens.pullis({
    open: open.map(wishItem), done: have.map((id) => ({ id, name: T.wardrobe.item[id] })), more: WISHES.length - have.length - open.length,
    wear: wear() || '', paint: paintWear, seen: data.eggs.length ? T.seen(data.eggs.length, EGG_IDS.length) : '',
    onWear: (id) => { data.wear = id; save(); },
    onBack: () => showTitle('pullis'),
  });
}

// Where the title scene puts the cat (CSS px): on the floor, left of the fir (see stageArea in art/scenes.js).
function titleCatArea(panelTop) {
  const unit = renderer.knit?.unit || 3, st = view.scale * unit, { h } = view.css;
  const side = sideTitle();
  const floor = side ? h - 10 * st : panelTop;
  const top = Math.max((view.css.safe?.t || 0) + 2 * st, floor - 34 * st);
  return { left: view.left, top, width: view.w * view.scale * (side ? 0.54 : 1) / 2, height: floor - top };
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
    flags,
    main: mainButton(),
    nav: { chapters: furthest('stube') > 1 || furthest('strasse') > 1, more: data.runs > 0 },
    today: ['stube', 'strasse'].some((m) => dailyBest(data, today(), m)),
    catArea: titleCatArea,
    onStart: pressMain,
    onDaily: startDaily,
    onChapters: showChapters, onPullis: showPullis, onSettings: showSettings,
    onCat: (b) => {
      if (++catTaps < 9) return;
      catTaps = 0;
      seeEgg('bauch');
      b.textContent = T.egg.bauch;
      b.classList.add('said');
      setTimeout(() => { b.textContent = ''; b.classList.remove('said'); }, 1800);
    },
  });
  lastPanelH = 0;
  lastPanelH = panelH();
  reloadIfFresh(calm);
  // Back from a sheet: the focus returns to the button that opened it.
  if (typeof from === 'string') $('screen').querySelector(`[data-a="${from}"]`)?.focus({ preventScroll: true });
}

/* ---------- run ---------- */
function force() {
  const f = {};
  if (params.weather) f.weather = params.weather;
  if (params.challenge) f.challenge = params.challenge;
  if (params.lives !== null) f.lives = params.lives;
  if (params.sky) f.sky = true;
  return f;
}
const bossDoor = (id) => Number(Object.keys(BOSS_DOORS).find((d) => BOSS_DOORS[d] === id)) || null;

const startDaily = () => startRun(1, {}, today());

// The run saved at the start of the current door, to go on with after the app was closed.
function resumeRun() {
  const r = data.run;
  data.mode = r.mode;                  // restart and "again" stay in the mode of this run
  startRun(r.door, {}, r.daily, r);
}
function keepRun() {
  if (params.direct || !sim.snapshot) return;
  data.run = { snap: sim.snapshot(world), door: world.door, lives: world.lives, mode: run.mode, daily: run.daily };
  if (run.dare) data.run.dare = run.dare;
}
// A lost life stays lost, also when the app is closed right after it.
function keepLives() {
  if (!data.run || params.direct) return;
  data.run.lives = data.run.snap.lives = world.lives;
  save();
}
// Best values survive a closed app, a blur and a restart in the middle of a door.
function saveProgress() {
  if (!world || (mode !== 'run' && mode !== 'paused' && mode !== 'ticks')) return;
  progress();
  save();
}

// daily: the date of today's run; the sim picks its course from it, the same for everybody.
function startRun(door, extra = {}, daily = null, saved = null, dare = null) {
  seed = params.seed !== null ? params.seed : (Math.random() * 2 ** 31) >>> 0;
  const way = saved ? saved.mode : dare ? dare.mode : data.mode;
  const first = data.runs === 0 && !saved && !daily && door === 1 && !params.direct;
  if (!saved && data.run) { data.run = null; save(); }
  if (door !== streak.door || way !== streak.mode) streak = { door, n: 0, mode: way };
  world = saved ? createWorld({ resume: saved.snap })
    : daily ? createWorld({ daily, startDoor: 1, mode: way, force: { ...force(), ...extra } })
    : createWorld({ seed, startDoor: door, retry: streak.n, mode: way, eggs: flags, force: { ...force(), ...extra } });
  seed = world.seed;
  tracker = createTracker(data, { mode: way, startDoor: door });
  bot = params.bot !== null ? createBot({ sigma: params.bot, seed, fork: params.lane }) : null;
  // after "Weiter" a restart goes back to the start of the chapter, not to the door she is at
  run = { start: saved ? Math.max(...START_DOORS.filter((d) => d <= door)) : door, door: 0, daily, gifts: [], mode: way, trophy: null, dare: saved?.dare ?? (dare && { door: dare.door, stars: dare.stars }), prevBest: daily ? dailyBest(data, daily, way)?.stars ?? 0 : recordFor(data, way).bestStars, sleigh: false };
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
  hud.setHints(world.door === 1 && !params.direct, first);
  hold = 0;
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
  keepRun();
  save();
  // Sprites of the next chapter while the boss of this one is on.
  if (e.boss && e.chapter < CHAPTERS.length) renderer.preload(e.chapter + 1);
  if (e.chapter === 4 && !run.sleigh) { run.sleigh = true; seeEgg('schlitten'); hud.toast(T.egg.schlitten, { dur: 2, wait: 6 }); }
}
function hang(door) {
  data.ornaments[door - 1] = 1;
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
    case 'door': onDoor(e); gifts(settle(data)); break;      // the wish may be about reaching this door
    case 'jump': if (!data.jumped) { data.jumped = true; save(); } break;
    case 'fall': keepLives(); break;
    case 'row': { const plus = Math.min(ROW.max, ROW.bonus + e.streak - 1); hud.praise(catPoint(70), T.row(plus, e.streak)); break; }
    case 'allstars': hud.praise(catPoint(96), T.allStars(REWARD.allstars), true); break;
    case 'hit':
      if (!e.box) keepLives();
      if (!e.box && e.lives > 0) {
        hud.hurt(catPoint(56));
        if (!reduced()) hold = 0.08;                                    // the picture stands for a moment
      }
      break;
    case 'boss':
      if (e.step === 'done') { trophy(e.id, world.boss?.clean); streak = { door: 0, n: 0, mode: '' }; }
      break;
    case 'over': gameOver(e); break;
    case 'finale': finale(e); break;
    default:
  }
}

// The verdict on a run that answered a shared result.
function compare(door, stars) {
  if (!run.dare) return '';
  return door > run.dare.door || (door === run.dare.door && stars > run.dare.stars) ? T.dare.won : T.dare.lost(run.dare.door);
}
const shareRun = (door, stars, kind = 'run') => () => (run.daily ? share() : shareResult({ kind, door, stars, mode: run.mode, wear: wear() }));

function gameOver(e) {
  mode = 'over';
  progress();
  const counted = data.runs > 0;          // no record on the very first run
  data.runs++;
  data.run = null;
  gifts(settle(data));
  const record = counted && e.stars > 20 && e.stars > run.prevBest && (!run.daily || run.prevBest > 0);
  if (record) seeEgg('maus');
  save();
  // Again: the boss door if she lost there, else where this chapter starts.
  const boss = e.boss && T.boss[e.boss] ? e.boss : null;
  const from = boss ? e.door : e.door >= 25 ? 25 : Math.max(...START_DOORS.filter((d) => d <= e.door));
  streak = { door: from, n: from === streak.door ? streak.n + 1 : 1, mode: run.mode };
  earlyOvers = run.mode === 'strasse' && e.door < 5 ? earlyOvers + 1 : 0;
  scene('over');
  hudRoot.hidden = true;
  const advent = dateFor(params).getMonth() === 11 && dateFor(params).getDate() <= 23;
  const lines = T.over.lines.filter((l) => advent || !l.includes('Advent'));
  const best = run.daily && dailyBest(data, run.daily, run.mode);
  const next = closestWish(data);
  screens.over({
    door: e.door, stars: e.stars, record, mode: run.mode,
    compare: compare(e.door, e.stars),
    // Only when an earlier run of today was better
    bestToday: best && (best.door !== e.door || best.stars !== e.stars) ? `${T.menu.bestToday}: ${T.over.result(best.door, best.stars)}` : '',
    gifts: garmentNames(run.gifts), wish: next && wishItem(next), onShare: shareRun(e.door, e.stars),
    onEasier: earlyOvers >= 2 && !run.daily ? () => { data.mode = 'stube'; earlyOvers = 0; save(); startRun(from); } : null,
    line: lines[Math.floor(Math.random() * lines.length)],
    trophy: run.trophy,
    retry: run.daily ? T.daily.again : boss ? T.over.bossAgain : T.over.again(from),
    retryLine: boss ? T.boss[boss].card : '',
    onAgain: run.daily ? () => startRun(1, {}, run.daily, null, run.dare && { ...run.dare, mode: run.mode }) : () => startRun(from),
    onTitle: () => showTitle(),
    onMouse: (cv) => { const g = cv.getContext('2d'); g.scale(2, 2); drawMouse(g, 32, 32); },
  });
}

function finale(e) {
  mode = 'finale';
  finaleT = 0;
  hang(24);
  progress();
  data.runs++;
  data.run = null;
  gifts(settle(data));
  save();
  scene('finale');
  hudRoot.hidden = true;
  run.finaleLives = e.lives;
  screens.finale({
    lives: e.lives, mode: run.mode, gifts: garmentNames(run.gifts), compare: compare(24, e.stars),
    onShare: shareRun(24, e.stars, 'finale'),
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
    // after the first time through the calendar: the harder way
    onHard: run.mode === 'stube' && !data.strasse.bestDoor ? () => { data.mode = 'strasse'; save(); startRun(1); } : null,
    onBench: () => showTitle(),
  });
}

// A point above the cat's feet in CSS px.
const catPoint = (up) => toScreen(view, cam, world.cat.x, world.cat.y - up);
// Middle of the cat, so the pause panel can keep clear of it.
function catOnScreen() {
  const p = catPoint(18);
  return { x: p.x, y: p.y, w: view.css.w, h: view.css.h, top: view.css.safe?.t || 0 };
}

function pause() {
  if (mode !== 'run' && mode !== 'ticks') return;
  saveProgress();
  mode = 'paused';
  hudRoot.classList.add('paused');       // no leftover text behind the panel
  input.clear();
  audio.pause();
  screens.pause({
    sound: data.music || data.sfx,
    cat: catOnScreen,
    ask: world.door >= 3,
    mods: (world.mods || []).map((id) => T.fork.mod[id]?.name).filter(Boolean),
    onPoke: () => renderer.poke?.(),
    onResume: resume,
    onRestart: () => { saveProgress(); if (run.daily) startRun(1, {}, run.daily); else startRun(run.start); },
    onTitle: () => { progress(); save(); audio.resume(); showTitle(); },
    onSound: toggleSound,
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

// Door 1 of a player who has never jumped: a finger shows what to do, and time waits at the edge.
const learning = () => !data.jumped && !params.direct && mode === 'run' && world.door === 1;
function timeScale() {
  if (world.fork) return 0.45;                       // time to read the two signs
  if (!learning()) return 1;
  const c = world.cat, p = world.platforms.find((q) => q.id === c.platId);
  return p && (p.x + p.w - c.x) / Math.max(c.vx, 1) < 0.6 ? 0.35 : 1;
}

// The WebGL context can get lost (iOS takes it back): pause, and offer a reload if it stays away.
let lostFor = 0, lostBox = null;
function watchPicture(dt) {
  const lost = renderer.knit?.lost && world && mode !== 'title';
  if (!lost) { lostFor = 0; lostBox?.remove(); lostBox = null; return; }
  if (mode === 'run' || mode === 'ticks') pause();
  lostFor += dt;
  if (lostFor < 3 || lostBox) return;
  lostBox = document.createElement('div');
  lostBox.className = 'lost';
  lostBox.innerHTML = '<div class="card" role="alertdialog"><p></p><button type="button" class="btn big primary"></button></div>';
  lostBox.querySelector('p').textContent = T.menu.lostPicture;
  const b = lostBox.querySelector('button');
  b.textContent = T.menu.reload;
  b.addEventListener('click', () => location.reload());
  document.body.append(lostBox);
  b.focus();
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
    renderer.drawFinale(view, finaleT, { lives: run.finaleLives, wear: wear(), reduced: reduced(), panelH: finalePanel() });
    audio.update(world);
  } else if (world) {
    let alpha = 1;
    if (mode === 'run') {
      // The simulation keeps its fixed step; only the clock that feeds it runs slower or stands.
      if (hold > 0) hold -= dt;
      else {
        acc = Math.min(acc + dt * timeScale(), 0.1);
        while (acc >= DT && mode === 'run' && hold <= 0) { simStep(); acc -= DT; }
      }
      alpha = hold > 0 ? 1 : Math.max(0, Math.min(1, acc / DT));
    }
    if (mode === 'finale') return;
    if (Math.abs(cam.minW - viewMinW) > 0.5) resize();
    focus = mode === 'paused' ? Math.min(1, focus + dt / 1.2) : Math.max(0, focus - dt / 0.25);
    renderer.draw(world, cam, view, { alpha, now: t, reduced: reduced(), focus, wear: wear() });
    audio.update(world);
    if (mode === 'run') { hud.update(world, dt); hud.finger(learning() ? catPoint(-6) : null); }
  }
  watchPicture(dt);
  overlay?.frame(now, { ms: (performance.now() - t0).toFixed(1), voices: audio.stats?.voices ?? 0, door: world?.door ?? '-', seed });
}

const overlay = params.debug ? createOverlay() : null;

/* ---------- the page ---------- */
window.addEventListener('pagehide', saveProgress);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saveProgress(); audio.pause(); } else if (mode !== 'paused') audio.resume();
});
// Another open copy saved: take over what it earned, and its settings while the title is up.
window.addEventListener('storage', (e) => {
  if (e.key !== SAVE_KEY || params.direct) return;
  const other = loadSave();
  if (mode === 'title') { Object.assign(data, merge(other, data), { music: data.music, sfx: data.sfx }); if (calm()) showTitle(); }
  else merge(data, other);
});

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
  bot(sigma) { bot = sigma === null || sigma === undefined ? null : createBot({ sigma, seed, fork: params.lane }); },
};

/* ---------- start ---------- */
resize();
if (params.direct) {
  startRun(params.door ?? (params.boss ? bossDoor(params.boss) : null) ?? (params.sky ? SKY.doors[0] : 1));
} else {
  showTitle();
  const dare = params.debug ? null : readDare();
  if (dare) showDare(dare);
  renderer.preload(1);
}
last = performance.now();
requestAnimationFrame(frame);

if (!params.debug) {
  startUpdates(calm);
  window.addEventListener('hashchange', () => {
    if (mode !== 'title') return;
    const dare = readDare();
    if (dare) showDare(dare);
  });
}
