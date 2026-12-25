// The cat: input, running, jumping, landing, hits and the mitten rescue.
import { DT, PHYS as P } from '../shared/const.js';
import { airStep } from './physics.js';
import { MODES, RUNUP, SKY } from '../shared/balance.js';
import { emit, addPlat, setMood, surfaceY, HAZARDS } from './util.js';
import { onLand } from './land.js';
import { touchable } from './sky.js';

const SOLID_RESCUE = new Set(['solid', 'branch', 'sled']);
export const isGone = (p) => p.state === 'falling' || p.state === 'gone' || p.state === 'left';
const overlaps = (p, x) => x + P.halfW >= p.x && x - P.halfW <= p.x + p.w;

export function platById(world, id) {
  const list = world.platforms;
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

function gustAt(world, x) {
  if (world.cat.lane === 'sky' || world.cat.stair) return 1;   // no wind on the stair and above
  for (const z of world.zones) if (x >= z.x0 && x <= z.x1) return z.kind === 'tail' ? P.tailV : P.headV;
  return 1;
}

function targetSpeed(world) {
  const c = world.cat, p = c.grounded ? platById(world, c.platId) : null;
  let v = world.speed;
  if (p && p.ice) v *= P.iceV;
  if (c.sled) v *= 1.25;
  if (c.lane === 'sky' && world.sky?.theme === 'polar') v *= SKY.quick;
  return world.door > 24 ? Math.min(Math.max(world.speed, MODES[world.mode].speedMax), v) : v;
}

function startAir(world) {
  const c = world.cat;
  c.grounded = false;
  c.platId = 0;
  c.state = 'air';
  c.vxAir = c.vx;
}

function jump(world) {
  const c = world.cat;
  if (c.grounded || c.coyote > 0) {
    if (c.grounded) startAir(world);
    c.runup = c.landT;                                      // how long she ran before this jump
    c.clean = c.runup >= RUNUP;                             // one measured jump: what a boss takes
    c.vy = -P.jump; c.jumps = 1; c.coyote = 0; c.buffer = 0; c.jumpT = 0; c.cut = false; c.bounced = false;
    emit(world, 'jump', { x: c.x, y: c.y });
  } else if (c.jumps < 2) {
    c.clean = false; c.runup = 0;
    c.vy = -P.dbl; c.jumps = 2; c.buffer = 0; c.jumpT = 0; c.cut = false; c.bounced = false;
    emit(world, 'double', { x: c.x, y: c.y });
  }
}

function timers(world) {
  const c = world.cat;
  const dec = (k) => { if (c[k] > 0) c[k] = Math.max(0, c[k] - DT); };
  dec('invuln'); dec('big'); dec('tinsel'); dec('near'); dec('moodT');
  c.landT += DT; c.jumpT += DT;
  if (c.big > 0) c.mood = 'rage';
  else if (c.moodT <= 0) {
    c.mood = world.weather === 'niesel' && c.wet > 0.5 ? 'wet' : (world.eggs.neujahr ? 'sleepy' : 'normal');
  }
}

export function stepCat(world, input) {
  const c = world.cat;
  timers(world);
  if (input.pressed > 0) c.buffer = P.buffer;
  c.held = !!input.down;

  if (c.state === 'carried') return carried(world);
  if (c.state === 'scene') { c.buffer = 0; return; }
  if (c.state === 'ride') { c.x += c.vx * DT; return; }     // the boss moves her vertically

  // horizontal
  if (c.grounded) c.vx += (targetSpeed(world) - c.vx) * Math.min(1, 8 * DT);
  else {
    const f = gustAt(world, c.x);
    c.vx = c.vxAir * f;
  }
  c.x += c.vx * DT;

  if (c.grounded) supportCheck(world);
  if (c.buffer > 0) jump(world);
  c.buffer = Math.max(0, c.buffer - DT);

  if (c.grounded) return;
  c.coyote = Math.max(0, c.coyote - DT);
  if (c.vy < 0 && !c.held && !c.bounced) c.cut = true;
  const yBefore = c.y;
  let gm = world.floaty || world.weather === 'polar' || world.weather2 === 'polar' ? P.polarG : 1;
  if (c.lane === 'sky' && world.sky?.theme === 'mond') gm *= SKY.moonG;
  let inPuff = false;
  for (const e of world.entities) if (e.type === 'puff' && Math.abs(c.x - e.x) <= e.w / 2 && c.y <= e.y && c.y >= e.y - e.h) { inPuff = true; break; }
  if (inPuff && c.held) {                                   // updraft: she floats up while held
    c.vy = c.vy > P.puffRise ? Math.max(P.puffRise, c.vy - 2400 * DT) : Math.min(P.puffRise, c.vy + P.gHold * DT);
    c.y += c.vy * DT;
  } else airStep(c, c.held, inPuff && c.vy >= 0 ? gm * P.puffG : gm);
  if (c.vy >= 0) c.bounced = false;
  c.state = 'air';
  if (c.vy > 0) land(world, yBefore);
}

// Is there still ground under her feet?
function supportCheck(world) {
  const c = world.cat;
  let p = platById(world, c.platId);
  if (!p || isGone(p) || !overlaps(p, c.x) || !touchable(c, p)) {
    p = null;
    for (const q of world.platforms) if (!isGone(q) && touchable(c, q) && overlaps(q, c.x) && Math.abs(surfaceY(q, c.x) - c.y) <= 1.5) { p = q; break; }
    if (p) { c.platId = p.id; onLand(world, p, false); }
  }
  if (p) { c.y = c.groundY = surfaceY(p, c.x); c.vy = 0; return; }
  startAir(world);
  c.coyote = P.coyote; c.jumps = 0; c.vy = 0;
}

function land(world, yBefore) {
  const c = world.cat;
  let best = null, top = 0;
  for (const p of world.platforms) {
    if (isGone(p) || !overlaps(p, c.x) || !touchable(c, p)) continue;
    const y = surfaceY(p, c.x);
    const crossed = yBefore <= y + 0.01 && c.y >= y;
    const ledge = c.y > y && c.y - y <= P.ledge;
    if ((crossed || ledge) && (!best || y < top)) { best = p; top = y; }
  }
  if (!best) return;
  const force = Math.min(1, c.vy / P.term);
  c.y = top; c.vy = 0; c.grounded = true; c.platId = best.id; c.jumps = 0; c.coyote = 0;
  c.state = 'run'; c.groundY = top; c.landT = 0; c.cut = false; c.bounced = false;
  emit(world, 'land', { x: c.x, y: c.y, kind: best.kind, ice: best.ice, force });
  onLand(world, best, true);
}

// A life is gone (hit or fall). Returns false if the game ended.
export function loseLife(world) {
  world.lives -= 1;
  world.maxLives = Math.max(world.baseLives, Math.min(world.maxLives, world.lives));   // a fork life above the cap is spent for good
  world.doorLosses += 1;
  if (world.boss) world.boss.clean = false;
  if (world.lives <= 0) {
    world.lives = 0;
    world.phase = 'over';
    emit(world, 'over', { door: world.door, stars: world.stars, boss: world.boss ? world.boss.id : null });
    return false;
  }
  return true;
}

export function hurt(world, source) {
  const c = world.cat;
  if (c.lane === 'sky' || c.invuln > 0 || world.phase === 'over') return;
  c.invuln = P.invuln;
  world.touched = true;
  setMood(world, 'hurt', 1);
  if (c.box) {
    c.box = false;
    emit(world, 'hit', { x: c.x, y: c.y, source, lives: world.lives, box: true });
    if (world.boxWaiting) { world.boxWaiting = false; c.box = true; emit(world, 'starBox', { x: c.x, y: c.y, waiting: false, stored: true }); }
    return;
  }
  world.stats.hits += 1;
  loseLife(world);
  emit(world, 'hit', { x: c.x, y: c.y, source, lives: world.lives });
}

export function rescue(world) {
  const c = world.cat, v = world.speed;
  world.stats.falls += 1;
  world.touched = true;
  let free = true;
  if (world.door > 2) {
    // Boss help: in the tree only every second fall costs a life after the third one.
    if (world.boss && world.boss.id === 'baum') { world.boss.misses += 1; free = world.boss.misses > 3 && world.boss.misses % 2 === 0; }
    else free = false;
  }
  if (c.stair) free = true;                                  // she came off the way up: that try costs nothing
  const alive = free ? true : loseLife(world);
  emit(world, 'fall', { x: c.x, y: c.y, lives: world.lives });
  if (!alive) return;

  let target = null;
  for (const p of world.platforms) {
    if (p.role !== 'sky' && p.role !== 'stair' && p.role !== 'down' && p.x + p.w > c.x + 0.6 * v && p.w >= 0.6 * v && p.state === 'idle' && SOLID_RESCUE.has(p.kind) && (!target || p.x < target.x)) target = p;
  }
  if (!target) {
    let end = c.x + 0.6 * v, y = c.groundY;
    for (const p of world.platforms) if (p.x + p.w + 20 > end) { end = p.x + p.w + 20; y = p.y; }
    target = addPlat(world, end, y, 1.2 * v, 'solid');
  }
  let lx = Math.max(target.x + 30, c.x + 0.8 * v);
  lx = Math.min(lx, target.x + target.w - 0.5 * v);
  lx = Math.max(lx, c.x);
  c.state = 'carried';
  c.grounded = false; c.platId = 0; c.sled = false; c.buffer = 0; c.jumps = 0;
  c.carry = { t: 0, x0: c.x, y0: c.y, x1: lx, y1: target.y, platId: target.id };
  c.groundY = target.y;
  for (const e of world.entities) {
    if (HAZARDS.has(e.type) && e.x < lx && e.x > lx - 1.2 * v) e.state = 'gone';
  }
}

function carried(world) {
  const c = world.cat, k = c.carry;
  c.buffer = 0;
  k.t += DT;
  const u = Math.min(1, k.t / (k.dur || 1.1));
  const p = platById(world, k.platId);
  if (p) k.y1 = p.y;
  c.x = k.x0 + (k.x1 - k.x0) * u;
  // on her hat she sinks evenly and settles softly; the mitten swings her in an arc
  c.y = k.sail ? k.y0 + (k.y1 - k.y0) * Math.sin((u * Math.PI) / 2) ** 1.3 : k.y0 + (k.y1 - k.y0) * u - 120 * 4 * u * (1 - u);
  c.vy = 0;
  if (u < 1) return;
  c.carry = null;
  c.state = 'run'; c.grounded = true; c.platId = k.platId; c.y = k.y1; c.groundY = k.y1;
  c.vx = world.speed; c.jumps = 0; c.landT = 0;
  c.invuln = P.invuln;
  emit(world, k.sail ? 'skyland' : 'rescued', { x: c.x, y: c.y });
  if (p) onLand(world, p, false);
}
