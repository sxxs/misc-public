// The simulation: createWorld, step, drainEvents, continueEndless.
import { DT, PHYS as P, LIVES, chapterOf } from '../shared/const.js';
import { dOf, speedOf, WEATHER, CHALLENGE, FIXED, MERCY, HEAT, D_MAX, RETRY, ITEM_EVERY, CARD_SECS, MILK, SPEED_MAX } from '../shared/balance.js';
import { hash, makeRng, shuffle, pick } from '../shared/rng.js';
import { emit, addPlat } from './util.js';
import { stepCat, rescue } from './cat.js';
import { stepPlatforms, stepEntities } from './entities.js';
import { rollWeather, applyWeather, stepWeather, isBossDoor } from './weather.js';
import { goalStep } from './challenges.js';
import { planDoor, bossFor } from './generator.js';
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
    const allowed = Object.keys(CHALLENGE).filter((id) => CHALLENGE[id].ch.includes(ch) && d >= CHALLENGE[id].min);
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
const taxiDoor = (seed) => 21 + (hash(seed, 0, 'taxi') % 3);

function itemFor(seed, door, lives, milkDoor) {
  if (isBossDoor(door)) return null;
  const gap = door > 24 ? MILK.endless : lives <= 1 ? MILK.low : MILK.every;
  if (door > 1 && (door - milkDoor >= gap || (lives <= MILK.eve && bossFor(seed, door + 1)))) return 'milch';
  let n = 0;
  for (let d = 1; d <= Math.min(door, 25); d++) if (!isBossDoor(d)) n++;
  if (door > 25) n += door - 25;
  if (n % ITEM_EVERY !== 0) return null;
  return pick(makeRng(hash(seed, door, 'item')), ['karton', 'minze', 'lametta']);
}

function mercyFor(world) {
  if (world.doorLosses >= 2) return MERCY;
  return world.doorLosses === 0 ? 1 : world.mercy;
}

// Heat for the door after the current one.
function nextHeat(world) {
  if (world.doorLosses) return Math.max(0, world.heat - HEAT.down);
  return world.door >= HEAT.from ? Math.min(HEAT.max, world.heat + HEAT.up) : world.heat;
}

function makePlan(world, door, x, y) {
  const boss = bossFor(world.seed, door);
  const { weather, weather2 } = rollWeather(world, door);
  const mercy = world.door === door ? world.mercy : mercyFor(world);
  // bosses keep their own pace; heat only reaches the ordinary doors
  const warm = boss ? 0 : world.door === door ? world.heat : nextHeat(world);
  const heat = (door <= 5 ? warm * 0.7 : warm) - world.ease;   // the first chapter warms up more gently
  const d = Math.max(0, Math.min(D_MAX, dOf(door) * mercy + heat));
  let v = speedOf(d);
  if (boss) v = BOSSES[boss].speed(d);
  else v *= WEATHER[weather].v * (weather2 ? WEATHER[weather2].v : 1);
  if (world.eggs.nacht) v = Math.min(SPEED_MAX, v * 1.1);
  const featured = !boss;
  const item = itemFor(world.seed, door, world.lives, world.milkDoor);
  const force = world.force.challenge;
  const plan = planDoor({
    seed: world.seed, door, x, y, d, heat, speed: v, taxi: !boss && door === taxiDoor(world.seed), weather, weather2, boss,
    challenge: boss ? null : (force && CHALLENGE[force] ? force : challengeFor(world.seed, door)),
    feature: featured, item, eggs: world.eggs,
  });
  if (item === 'milch') world.milkDoor = door;
  plan.mercy = mercy;
  return plan;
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
    world.entities.push(e);
  }
  world.nextId = base + max + 1;
  world.zones.push(...plan.zones);
  world.next = {
    door: plan.door, xStart: plan.xStart, xEnd: plan.xEnd, challenge: plan.challenge, weather: plan.weather, weather2: plan.weather2,
    d: plan.d, speed: plan.speed, boss: plan.boss, stars: plan.stars, mercy: plan.mercy, cardText: plan.cardText, taxi: plan.taxi,
  };
}

function enterDoor(world) {
  const n = world.next;
  world.next = null;
  if (n.door !== world.door) world.heat = nextHeat(world);    // settled with all of the last door's losses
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
  if (n.boss) {
    world.boss = { id: n.boss, x: 0, y: 0, w: 0, h: 0, hp: 3, phase: 1, state: 'intro', t: 0, misses: 0, clean: true, load: 0, need: 3, gap: 170, open: 0, tier: n.door > 24 ? 1 : 0, sway: 0, since: 0, n: 0 };
    BOSSES[n.boss].init(world);
    world.phase = 'boss';
  }
  emit(world, 'door', { door: n.door, chapter: world.chapter, weather: n.weather, weather2: n.weather2, challenge: n.challenge.id, boss: n.boss });
  if (n.boss) emit(world, 'boss', { id: n.boss, step: 'intro', x: world.cat.x + world.boss.x, y: world.boss.y });
}

// ---------------------------------------------------------------- public

export function createWorld({ seed = 1, startDoor = 1, eggs = {}, force = {}, retry = 0 } = {}) {
  const v = speedOf(dOf(startDoor));
  const world = {
    seed, time: 0, tick: 0, phase: 'run', door: startDoor, chapter: chapterOf(startDoor), d: dOf(startDoor), speed: v,
    weather: 'klar', weather2: null, cardT: CARD_SECS, xStart: 0, xEnd: 0,
    challenge: { id: null, mode: 'collect', count: 0, goal: 0, total: 0, state: 'open' },
    cat: {
      x: 0, y: 0, px: 0, py: 0, vx: v, vy: 0, groundY: 0, state: 'run', grounded: true, platId: 0, jumps: 0, coyote: 0, buffer: 0,
      held: false, cut: false, invuln: 0, big: 0, tinsel: 0, box: false, wet: 0, sooty: false, sled: false, near: 0, landT: 9, jumpT: 9, mood: 'normal', moodT: 0, carry: null,
      vxAir: v, bounced: false,
    },
    platforms: [], entities: [], zones: [], boss: null,
    lives: force.lives ?? LIVES, heat: force.heat ?? 0, taxiDoor: taxiDoor(seed), ease: Math.min(RETRY.max, RETRY.step * retry), seen: {}, ride: null, stars: 0, combo: 0, grey: 0, greyStep: 0, doorLosses: 0, mercy: 1,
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
  stepEntities(world);
  if (world.phase === 'over') return;
  goalStep(world);
  if (world.tick % 12 === 0) firsts(world);
  if (c.state !== 'carried' && c.state !== 'ride' && c.state !== 'scene' && c.y > c.groundY + P.killBelow) rescue(world);
  if (world.phase === 'over') return;
  doors(world);
  if (world.tick % 30 === 0) tidy(world);
}

// Tell the shell when a kind of thing comes up for the first time in this run.
const FIRST_ENT = {
  post: 'hazard', pulse: 'hazard', welle: 'hazard', kugel: 'hazard', drop: 'drop',
  milch: 'item', karton: 'item', minze: 'item', lametta: 'item',
  tasse: 'tasse', gurke: 'gurke', teig: 'teig', vogel: 'vogel', haufen: 'haufen', schirm: 'schirm', puff: 'puff', faden: 'faden',
};
function firsts(world) {
  const c = world.cat, far = c.x + 1.6 * Math.max(c.vx, world.speed);
  const tell = (key, x, y) => { if (!world.seen[key]) { world.seen[key] = true; emit(world, 'first', { key, x, y }); } };
  for (const e of world.entities) {
    const key = FIRST_ENT[e.type];
    if (key && e.state !== 'gone' && e.x >= c.x && e.x <= far) tell(key, e.x, e.y);
  }
  for (const p of world.platforms) {
    if (p.x + p.w < c.x || p.x > far) continue;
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
  if (!world.next && (!b || (b.state === 'done' && b.id !== 'baum')) && c.x > world.xEnd - 900) {
    let y = 0, end = -1e9;
    for (const p of world.platforms) if (p.door === world.door && p.x + p.w > end) { end = p.x + p.w; y = p.baseY; }
    addPlan(world, makePlan(world, world.door + 1, world.xEnd, y));
  }
  if (world.next && c.x >= world.next.xStart) {
    goalStep(world, true);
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
  world.platforms = []; world.entities = []; world.zones = []; world.next = null; world.ride = null;
  c.y = c.py = c.groundY = 0; c.vy = 0;
  addPlan(world, makePlan(world, 25, c.x - 100, 0));
  enterDoor(world);
  c.state = 'run'; c.grounded = true; c.platId = world.platforms[0].id; c.vx = c.vxAir = world.speed; c.jumps = 0; c.carry = null;
}

