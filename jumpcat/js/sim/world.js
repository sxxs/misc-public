// The simulation: createWorld, step, drainEvents, continueEndless, snapshot, canResume.
import { DT, PHYS as P, LIVES, chapterOf } from '../shared/const.js';
import { dOf, speedOf, WEATHER, CHALLENGE, FIXED, HEAT, D_MAX, RETRY, ITEM_EVERY, CARD_SECS, REWARD, ALLSTARS_MIN, MODES, ENDLESS, levelOf, dailyHeat, postFree } from '../shared/balance.js';
import { hash, makeRng, shuffle, pick } from '../shared/rng.js';
import { emit, addPlat, addStars } from './util.js';
import { stepCat, rescue } from './cat.js';
import { stepPlatforms, stepEntities } from './entities.js';
import { rollWeather, applyWeather, stepWeather, isBossDoor } from './weather.js';
import { goalStep } from './challenges.js';
import { planDoor, planFork, bossFor } from './generator.js';
import { hasSky, skyStep, laneOf, skyChallenge, skyTheme, skyWay } from './sky.js';
import { isForkDoor, offer, take, setStarMul } from './forks.js';
import { placeFor } from './places.js';
import { BOSSES } from './bosses/index.js';

// ---------------------------------------------------------------- what a door contains

const challengeCache = new Map();
export function challengeFor(seed, door) {
  let s = challengeCache.get(seed);
  if (!s) {
    if (challengeCache.size > 64) challengeCache.clear();
    s = { list: [null], bags: {}, last: [] };
    challengeCache.set(seed, s);
  }
  while (s.list.length <= door) {
    const d = s.list.length;
    if (isBossDoor(d)) { s.list.push(null); continue; }
    const ch = chapterOf(d);
    const allowed = Object.keys(CHALLENGE).filter((id) => CHALLENGE[id].ch.includes(ch) && d >= CHALLENGE[id].min && !(postFree(d) && (id === 'kerzen' || id === 'schlitten')));
    let id = FIXED[d];
    let bag = s.bags[ch] || [];
    if (!id) {
      const ok = (k) => allowed.includes(k) && !s.last.includes(k);
      if (!bag.some(ok)) bag = bag.concat(shuffle(makeRng(hash(seed, d, 'challenge')), allowed));
      id = bag.find(ok) || 'bogen';
    }
    const at = bag.indexOf(id);
    if (at >= 0) bag.splice(at, 1);
    s.bags[ch] = bag;
    s.last = [...s.last, id].slice(-3);
    s.list.push(id);
  }
  return s.list[door];
}

// The robot vacuum waits in one of doors 21-23.
const taxiDoor = (seed) => 21 + 2 * (hash(seed, 0, 'taxi') % 2);     // 22 belongs to the sky

function itemFor(seed, door, lives, milkDoor, m) {
  if (isBossDoor(door)) return null;
  if (door > 24) return null;                                // after Christmas only the forks give lives
  const gap = lives <= 1 ? m.milkLow : m.milk;
  if (door > 1 && (door - milkDoor >= gap || (lives <= m.eveLives && bossFor(seed, door + 1)))) return 'milch';
  let n = 0;
  for (let d = 1; d <= Math.min(door, 25); d++) if (!isBossDoor(d)) n++;
  if (door > 25) n += door - 25;
  if (n % ITEM_EVERY !== 0) return null;
  return pick(makeRng(hash(seed, door, 'item')), ['minze', 'lametta']);
}

function mercyFor(world) {
  if (world.daily) return 1;
  if (world.doorLosses >= 2) return MODES[world.mode].mercy;
  return world.doorLosses === 0 ? 1 : world.mercy;
}

// Heat for the door after the current one.
function nextHeat(world, door = world.door + 1) {
  const m = MODES[world.mode];
  if (world.daily) return dailyHeat(door, world.mode);       // a fixed curve: the same course for everyone
  if (world.doorLosses) return Math.max(0, world.heat - m.heatDown);
  return world.door >= HEAT.from ? Math.min(m.heatMax, world.heat + m.heatUp) : world.heat;
}

// content: the course behind a fork, built after the choice
function makePlan(world, door, x, y, content = false) {
  const boss = bossFor(world.seed, door);
  const mods = boss ? [] : world.mods;
  let { weather, weather2 } = rollWeather(world, door);
  if (mods.includes('nebel') && weather !== 'nebel') { weather = 'nebel'; weather2 = null; }
  // the stair has to be seen from afar, and up there each theme brings its own light and weight
  if (!boss && hasSky(world, door)) {
    if (weather === 'nebel' || weather === 'polar') weather = 'klar';
    if (weather2 === 'nebel' || weather2 === 'polar') weather2 = null;
  }
  const ruhe = !boss && door <= world.ruheUntil;
  const lvl = levelOf(door, world.daily);
  const mercy = world.door === door ? world.mercy : mercyFor(world);
  const m = MODES[world.mode];
  // bosses feel only part of the heat, if the mode lets them at all
  const warm = (world.door === door ? world.heat : nextHeat(world, door)) * (boss ? m.bossHeat : 1);
  const heat = ruhe ? 0 : (lvl <= 5 ? warm * 0.7 : warm) - world.ease;    // the first chapter warms up more gently
  const d = Math.max(0, Math.min(D_MAX, dOf(lvl) * mercy * (ruhe ? 0.7 : 1) + heat));
  let v = speedOf(d, m.speedMax);
  if (boss) v = BOSSES[boss].speed(d);
  else v *= WEATHER[weather].v * (weather2 ? WEATHER[weather2].v : 1);
  if (world.eggs.nacht) v = Math.min(m.speedMax, v * 1.1);
  if (!boss) {
    const eilig = mods.filter((id) => id === 'eilig').length;
    const more = ENDLESS.speed * Math.max(0, door - 24);
    if (eilig || more) v = Math.min(ENDLESS.speedMax, v * (1 + 0.06 * eilig) + more);
  }
  const featured = !boss;
  const item = itemFor(world.seed, door, world.daily ? m.maxLives : world.lives, world.milkDoor, m);
  const force = world.force.challenge;
  const sky = !boss && hasSky(world, door);
  const paths = !content && !sky && isForkDoor(world, door) ? offer(world, door) : null;
  if (paths) {
    const fork = planFork({ seed: world.seed, door, lvl, daily: !!world.daily, x, y, d, heat, speed: v, weather, weather2, mode: world.mode });
    Object.assign(fork.fork, paths);
    fork.mercy = mercy;
    return fork;
  }
  const plan = planDoor({
    place: placeFor(world.seed, door, !!world.daily), mods, ruhe, lvl, daily: !!world.daily,
    sky, seed: world.seed, door, x, y, d, heat, speed: v, taxi: !boss && door === taxiDoor(world.seed), weather, weather2, boss,
    challenge: boss ? null : sky ? skyChallenge(world, door, [challengeFor(world.seed, door - 1), challengeFor(world.seed, door + 1)])
      : (force && CHALLENGE[force] ? force : challengeFor(world.seed, door)),
    skyTheme: sky ? skyTheme(world, door) : null, skyWay: sky ? skyWay(world, door) : null,
    feature: featured, item, eggs: world.eggs, mode: world.mode, noHanger: !!world.force.noHanger,
  });
  if (item === 'milch') world.milkDoor = door;
  plan.mercy = mercy;
  return plan;
}

// Every star knows its door, its row and how long the row is. One that was laid out as a free extra
// (missed from the start) counts for no total.
function markStars(plan) {
  const stars = plan.entities.filter((e) => e.type === 'star');
  for (const e of plan.entities) if (e.type === 'punkt') stars.push(...e.stars);
  const size = {};
  for (const s of stars) size[s.group] = (size[s.group] ?? 0) + 1;
  for (const s of stars) Object.assign(s, { door: plan.door, row: `${plan.door}:${s.group}`, of: size[s.group], optional: s.optional || !!s.missed });
}

// The stars the door holds: her share of them is world.doorStars.
function countStars(world) {
  const mine = (s) => s.door === world.door && !s.optional && s.lane !== 'sky';
  let total = 0;
  for (const e of world.entities) {
    if (e.type === 'star' && mine(e)) total += 1;
    else if (e.type === 'punkt') total += e.stars.filter(mine).length;
  }
  return total;
}

function countCups(world) {
  return world.entities.filter((e) => e.type === 'tasse' && e.state !== 'gone' && e.x >= world.xStart).length;
}

// Every last star of a door is worth something.
function allStars(world) {
  const s = world.doorStars;
  if (s.total < ALLSTARS_MIN || s.have < s.total || world.sky?.fell) return;
  addStars(world, REWARD.allstars);
  emit(world, 'allstars', { n: s.total });
}

// Put a plan into the world; it becomes `world.next` until she reaches its start.
function addPlan(world, plan) {
  const base = world.nextId;
  let max = 0;
  for (const p of plan.platforms) { max = Math.max(max, p.id); p.id += base; world.platforms.push(p); }
  for (const e of plan.entities) {
    max = Math.max(max, e.id);
    e.id += base;
    if (e.platId) e.platId += base;
    if (e.clu) e.clu += base;
    world.entities.push(e);
  }
  markStars(plan);
  world.nextId = base + max + 1;
  world.zones.push(...plan.zones);
  world.next = {
    door: plan.door, xStart: plan.xStart, xEnd: plan.xEnd, challenge: plan.challenge, weather: plan.weather, weather2: plan.weather2,
    d: plan.d, speed: plan.speed, boss: plan.boss, stars: plan.stars, mercy: plan.mercy, cardText: plan.cardText, taxi: plan.taxi,
    fork: plan.fork || null, ...(plan.sky ? { sky: plan.sky } : {}),
  };
}

function enterDoor(world) {
  const n = world.next;
  world.next = null;
  if (n.door !== world.door) world.heat = nextHeat(world, n.door);   // settled with all of the last door's losses
  world.door = n.door;
  world.chapter = chapterOf(n.door);
  world.d = n.d;
  world.speed = n.speed;
  world.mercy = n.mercy;
  world.xStart = n.xStart;
  world.xEnd = n.xEnd;
  world.challenge = n.challenge;
  world.cardT = CARD_SECS;
  world.doorLosses = 0;
  world.touched = false;
  world.cat.sooty = n.door === 20;
  applyWeather(world, n);
  world.boss = null;
  world.phase = 'run';
  world.place = placeFor(world.seed, n.door, !!world.daily);
  world.floaty = !n.boss && world.mods.includes('leicht');
  world.fork = n.fork;
  // nothing of the sky lane exists in a run without it
  if (n.sky || world.sky) { world.sky = n.sky ? { ...n.sky } : null; world.cat.lane = 'low'; world.cat.stair = false; }
  setStarMul(world);
  world.rowGot = {};
  world.doorStars = { have: 0, total: n.boss ? 0 : countStars(world), missed: 0 };
  world.cups = { n: 0, of: countCups(world) };
  if (n.boss) {
    world.boss = { id: n.boss, x: 0, y: 0, w: 0, h: 0, hp: 3, phase: 1, state: 'intro', t: 0, misses: 0, clean: true, load: 0, need: 3, gap: 170, open: 0, tier: n.door > 24 ? 1 : MODES[world.mode].bossTier, sway: 0, since: 0, n: 0 };
    BOSSES[n.boss].init(world);
    world.phase = 'boss';
  }
  emit(world, 'door', doorEvent(world));
  if (n.fork) emit(world, 'fork', { step: 'open' });
  if (n.boss) emit(world, 'boss', { id: n.boss, step: 'intro', x: world.cat.x + world.boss.x, y: world.boss.y });
}

const doorEvent = (world) => ({
  door: world.door, chapter: world.chapter, weather: world.weather, weather2: world.weather2, challenge: world.challenge.id, boss: world.boss ? world.boss.id : null, place: world.place,
});

// She has run past the fork: take the path she is on and build the course behind it.
function choose(world) {
  const f = world.fork, c = world.cat;
  take(world, c.y <= f.yTop + 4 ? f.top : f.bottom);
  world.fork = null;
  addPlan(world, makePlan(world, world.door, world.xEnd, f.yBottom, true));
  const n = world.next;
  world.next = null;
  world.xEnd = n.xEnd;
  world.challenge = n.challenge;
  world.speed = n.speed;
  world.d = n.d;
  world.floaty = world.mods.includes('leicht');
  applyWeather(world, n);
  world.doorStars.total = countStars(world);
  world.cups.of = countCups(world);
}

// The same date gives the same run on every device.
const dateSeed = (date) => hash(1, 0, `daily ${date}`);

// ---------------------------------------------------------------- public

// Resume: the shell keeps a run by saving a snapshot at the start of each door.
//
//   snapshot(world) -> plain JSON object, safe for JSON.stringify and localStorage (a few kB).
//     Take it when the 'door' event arrives. It holds the whole run; readable fields include
//     snap.door, snap.lives, snap.stars, snap.mode, snap.daily (date string or null).
//   canResume(snap) -> false for nothing, a broken or an outdated snapshot, or a run that is over.
//   createWorld({ resume: snap }) -> the same run at that moment: same course, lives, stars, heat,
//     modifiers, daily and eggs; with the same input it goes on exactly as the original did.
//     All other options are ignored. It queues the events of a door start again ('door', and
//     'fork' { step: 'open' } or 'boss' { step: 'intro' } where they apply), so the shell can show
//     its card as usual. If canResume(snap) is false, resume is ignored and the other options count.
const SNAP = 1;                                             // raise when saved worlds stop fitting the code

export function snapshot(world) {
  const { events, ...state } = world;
  return JSON.parse(JSON.stringify({ snap: SNAP, ...state }));     // Infinity (sight) turns into null
}

export const canResume = (snap) => !!snap && snap.snap === SNAP && snap.phase !== 'over' && snap.phase !== 'finale'
  && !!snap.cat && Array.isArray(snap.platforms) && Array.isArray(snap.entities);

function restore(snap) {
  const world = JSON.parse(JSON.stringify(snap));
  delete world.snap;
  world.sight ??= Infinity;
  world.boxStars ??= 0;                                     // runs saved by 2.2 do not know rows and full doors yet
  world.rowGot ??= {};
  world.rowStreak ??= 0;
  world.skyHinted ??= false;                                // runs saved by 2.3 have not been up yet
  world.skyBeen ??= false;
  world.doorStars ??= { have: 0, total: 0, missed: 0 };
  world.cups ??= { n: 0, of: countCups(world) };
  world.events = [];
  emit(world, 'door', doorEvent(world));
  if (world.fork) emit(world, 'fork', { step: 'open' });
  if (world.boss && world.boss.state === 'intro') emit(world, 'boss', { id: world.boss.id, step: 'intro', x: world.cat.x + world.boss.x, y: world.boss.y });
  return world;
}

export function createWorld({ seed = 1, startDoor = 1, eggs = {}, force = {}, retry = 0, mode = 'stube', daily = null, resume = null } = {}) {
  if (canResume(resume)) return restore(resume);
  if (!MODES[mode]) mode = 'stube';
  if (daily) { seed = dateSeed(daily); startDoor = 1; retry = 0; eggs = {}; }
  const v = speedOf(dOf(startDoor));
  const world = {
    seed, mode, daily, maxLives: MODES[mode].maxLives, baseLives: MODES[mode].maxLives, mods: [], lastOffer: [], fork: null, naps: 0, ruheUntil: -99, boxStars: 0, rowGot: {}, rowStreak: 0, doorStars: { have: 0, total: 0, missed: 0 }, cups: { n: 0, of: 0 }, boxWaiting: false,
    starMul: 1, starCarry: 0, skyHinted: false, skyBeen: false, place: null, floaty: false, fog: 0, fogSight: 0, sight: Infinity, time: 0, tick: 0, phase: 'run', door: startDoor, chapter: chapterOf(startDoor), d: dOf(startDoor), speed: v,
    weather: 'klar', weather2: null, cardT: CARD_SECS, xStart: 0, xEnd: 0,
    challenge: { id: null, mode: 'collect', count: 0, goal: 0, total: 0, state: 'open' },
    cat: {
      x: 0, y: 0, px: 0, py: 0, vx: v, vy: 0, groundY: 0, state: 'run', grounded: true, platId: 0, jumps: 0, coyote: 0, buffer: 0,
      held: false, cut: false, invuln: 0, big: 0, tinsel: 0, box: false, wet: 0, sooty: false, sled: false, near: 0, landT: 9, jumpT: 9, mood: 'normal', moodT: 0, carry: null,
      vxAir: v, bounced: false,
    },
    platforms: [], entities: [], zones: [], boss: null,
    lives: force.lives ?? LIVES, heat: force.heat ?? (daily ? dailyHeat(startDoor, mode) : MODES[mode].heatStart), taxiDoor: taxiDoor(seed), ease: Math.min(RETRY.max, RETRY.step * retry), seen: {}, ride: null, stars: 0, combo: 0, grey: 0, greyStep: 0, doorLosses: 0, mercy: 1,
    eggs: { ...eggs }, force: { ...force }, stats: { time: 0, falls: 0, hits: 0, schubs: 0 }, events: [],
    rng: makeRng(hash(seed, startDoor, 'world')), next: null, nextId: 1, milkDoor: startDoor - 1, touched: false, iciclesT: 1,
  };
  addPlan(world, makePlan(world, startDoor, -300, 0));
  enterDoor(world);
  world.cat.platId = world.platforms[0].id;
  world.cat.vx = world.cat.vxAir = world.speed;
  if (eggs.heiligabend && startDoor === 1) world.cat.box = true;
  return world;
}

export function drainEvents(world) {
  const out = world.events;
  world.events = [];
  return out;
}

const IDLE = { down: false, pressed: 0 };

export function step(world, input = IDLE) {
  if (world.phase === 'over' || world.phase === 'finale') return;
  const c = world.cat;
  world.tick++;
  world.time += DT;
  world.stats.time += DT;
  c.px = c.x; c.py = c.y;
  if (world.cardT > 0) world.cardT = Math.max(0, world.cardT - DT);
  if (world.boss) BOSSES[world.boss.id].step(world, DT);
  if (world.phase === 'finale') return;
  stepPlatforms(world);
  stepWeather(world);
  stepCat(world, input);
  if (world.phase === 'over') return;
  skyStep(world);
  stepEntities(world);
  if (world.phase === 'over') return;
  if (world.fork && c.x >= world.fork.x) choose(world);
  goalStep(world);
  if (world.tick % 12 === 0) firsts(world);
  if (c.state !== 'carried' && c.state !== 'ride' && c.state !== 'scene' && c.lane !== 'sky' && c.y > c.groundY + P.killBelow) rescue(world);
  if (world.phase === 'over') return;
  doors(world);
  if (world.tick % 30 === 0) tidy(world);
}

// Tell the shell when a kind of thing comes up for the first time in this run.
const FIRST_ENT = {
  haenger: 'haenger', post: 'hazard', pulse: 'hazard', welle: 'hazard', kugel: 'hazard', drop: 'drop',
  milch: 'item', karton: 'item', minze: 'item', lametta: 'item',
  tasse: 'tasse', gurke: 'gurke', teig: 'teig', vogel: 'vogel', haufen: 'haufen', schirm: 'schirm', puff: 'puff', faden: 'faden',
};
function firsts(world) {
  const c = world.cat, far = c.x + 1.6 * Math.max(c.vx, world.speed);
  const tell = (key, x, y) => { if (!world.seen[key]) { world.seen[key] = true; emit(world, 'first', { key, x, y }); } };
  for (const e of world.entities) {
    const key = e.type === 'haenger' && !e.low ? 'haengerHoch' : FIRST_ENT[e.type];
    if (key && e.state !== 'gone' && (laneOf(e) === 'sky') === (c.lane === 'sky') && e.x >= c.x && e.x <= far) tell(key, e.x, e.y);
  }
  for (const p of world.platforms) {
    if (p.x + p.w < c.x || p.x > far || (p.role === 'sky') !== (c.lane === 'sky')) continue;
    const x = Math.max(p.x, c.x);
    if (p.kind === 'cap' || p.kind === 'bounce') tell(p.kind, x, p.y);
    else if (p.skin === 'saugi') tell('saugi', x, p.y);
    if (p.ice) tell('ice', x, p.y);
  }
}

function arenaEnd(world) {
  let end = 0, y = 0;
  for (const p of world.platforms) if (p.door === world.door && (p.role === 'arena' || p.role === 'threshold') && p.x + p.w > end) { end = p.x + p.w; y = p.y; }
  return { end, y };
}

function doors(world) {
  const c = world.cat, b = world.boss;
  if (b && b.id !== 'baum' && !world.next) {
    // endless flat ground until the boss is done
    if (b.state !== 'done') {
      let { end, y } = arenaEnd(world);
      while (end < c.x + 1000) { addPlat(world, end, y, 800, 'solid', { role: 'arena' }); end += 800; }
      world.xEnd = end;
    }
  }
  if (!world.next && !world.fork && (!b || (b.state === 'done' && b.id !== 'baum')) && c.x > world.xEnd - 900) {
    let y = 0, end = -1e9;
    for (const p of world.platforms) if (p.door === world.door && p.role !== 'deck' && p.x + p.w > end) { end = p.x + p.w; y = p.baseY; }
    addPlan(world, makePlan(world, world.door + 1, world.xEnd, y));
  }
  if (world.next && c.x >= world.next.xStart) {
    goalStep(world, true);
    allStars(world);
    enterDoor(world);
  }
}

function tidy(world) {
  const c = world.cat, cut = c.x - 700;
  world.platforms = world.platforms.filter((p) => p.id === c.platId || (p.x + p.w >= cut && p.state !== 'gone'));
  world.entities = world.entities.filter((e) => e.state !== 'gone' && e.x >= cut);
  world.zones = world.zones.filter((z) => z.x1 >= cut);
}

// After the Bescherung: go on with door 25, back on the ground.
export function continueEndless(world) {
  const c = world.cat;
  world.phase = 'run';
  world.boss = null;
  world.fork = null;
  // after the calendar she travels lighter: only the forks give lives from here on
  world.maxLives = world.baseLives = MODES[world.mode].endlessLives;
  world.lives = Math.min(world.lives, world.maxLives);
  world.platforms = []; world.entities = []; world.zones = []; world.next = null; world.ride = null;
  c.y = c.py = c.groundY = 0; c.vy = 0;
  addPlan(world, makePlan(world, 25, c.x - 100, 0));
  enterDoor(world);
  c.state = 'run'; c.grounded = true; c.platId = world.platforms[0].id; c.vx = c.vxAir = world.speed; c.jumps = 0; c.carry = null;
}

