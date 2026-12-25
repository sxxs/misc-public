// Saugi the robot vacuum follows her. Let it choke on the tinsel she jumps over.
import { PHYS as P } from '../../shared/const.js';
import { range } from '../../shared/rng.js';
import { emit, addEnt } from '../util.js';
import { speedOf } from '../../shared/balance.js';
import { hurt } from '../cat.js';
import { say, go, pattern, damage, frame, win, clearArena } from './common.js';

const NEED = [3, 4, 4];
const FAR = 170;

function floor(world, dt) {
  const b = world.boss, c = world.cat;
  b.spawnT -= dt;
  if (b.spawnT > 0) return;
  const pat = pattern(b);
  b.n++;
  const ribbon = pat === 3 && b.n % 2 === 0;
  const x = c.x + 620;
  if (ribbon) addEnt(world, 'kabel', x, 0, 110, 14);
  else addEnt(world, 'berg', x, 0, 46, 30);
  const pair = pat === 2 && b.n % 3 === 0;
  if (pair) addEnt(world, 'berg', x + 90, 0, 46, 30);
  b.spawnT = range(world.rng, 1.0, 1.5) + (pair || ribbon ? 0.4 : 0);
}

function objects(world, dt) {
  const b = world.boss, c = world.cat;
  for (const e of world.entities) {
    if (e.type !== 'berg' && e.type !== 'kabel') continue;
    // was it one measured jump that took her over it?
    if (e.state === 'idle' && !e.over && c.x >= e.x) { e.over = true; e.neat = !c.grounded && c.clean; }
    if (e.state === 'idle' && e.x <= c.x - b.gap + 30) {
      e.state = 'eaten'; e.t = 0;
      if (b.state !== 'fight') continue;
      if (e.neat) { b.load++; say(world, 'miss'); }
      else say(world, 'sloppy');                             // hopped about: he just spits it out again
    } else if (e.state === 'dragged') {
      e.t += dt;
      e.x = c.x - 24 - 60 * e.t;
      if (e.t > 0.8) e.state = 'gone';
    } else if (e.state === 'eaten') {
      e.t += dt;
      e.x = c.x - b.gap;
      if (e.t > 0.25) e.state = 'gone';
    }
  }
}

function lap(world, dt) {
  const b = world.boss, c = world.cat;
  b.x += (0 - b.x) * Math.min(1, 4 * dt);
  if (b.hop <= 0 && c.buffer > 0) { b.hop = 0.5; c.buffer = 0; emit(world, 'jump', { x: c.x, y: c.y }); }
  else c.buffer = Math.max(0, c.buffer - dt);
  b.hop = Math.max(0, b.hop - dt);
  c.y = -b.h - (b.hop > 0 ? 60 * Math.sin(Math.PI * (1 - b.hop / 0.5)) : 0);
  if (b.t >= 6) {
    c.state = 'air'; c.grounded = false; c.platId = 0; c.vy = -200; c.vxAir = c.vx; c.jumps = 1;
    win(world);
  }
}

function startLap(world) {
  const b = world.boss, c = world.cat;
  go(b, 'lap');
  clearArena(world);
  say(world, 'end');
  c.state = 'ride'; c.grounded = false; c.platId = 0; c.vy = 0; c.buffer = 0;
  b.hop = 0; b.load = 0;
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 5; i++) {
      addEnt(world, 'star', c.x + (1.0 + 1.8 * k) * world.speed + i * 30, -b.h - 6 - 50 * Math.sin((i / 4) * Math.PI), 24, 24, { value: 1, group: 100 + k, row: `lap${world.door}:${k}`, of: 5 });
    }
  }
}

function step(world, dt) {
  const b = world.boss, c = world.cat;
  objects(world, dt);
  if (b.state === 'lap') { b.t += dt; lap(world, dt); return; }
  if (b.state === 'done') { b.x -= 150 * dt; return; }
  if (frame(world, dt, 'fight')) return;
  if (b.gap < FAR) b.gap = Math.min(FAR, b.gap + 12 * dt);
  b.x = -b.gap;
  if (b.state === 'choke') {
    if (b.t >= 1.2) {
      b.load = 0;
      if (damage(world)) { startLap(world); return; }
      b.need = NEED[b.phase - 1]; b.close = 0; b.since = 0;
      go(b, 'fight');
    }
    return;
  }
  floor(world, dt);
  b.since += dt;
  if (b.since > 25 && b.need > 2) { b.need--; b.since = 0; }      // help for a long fight
  if (b.load >= b.need) { go(b, 'choke'); say(world, 'attack'); return; }
  if (b.gap <= 40) {
    say(world, 'attack');
    hurt(world, 'saugi');
    b.gap = FAR;
  }
}

function onTouch(world, e) {
  const b = world.boss, c = world.cat;
  if (e.state !== 'idle' || c.state !== 'run' && c.state !== 'air' || b.state === 'intro') return;
  if (c.x + P.halfW < e.x - e.w / 2 + 4 || c.x - P.halfW > e.x + e.w / 2 - 4 || c.y < e.y - e.h + 4) return;
  e.state = 'dragged'; e.t = 0;
  const before = b.gap;
  b.gap = Math.max(0, b.gap - 60);
  if (before >= 100 && b.gap < 100) {
    b.close++;
    if (b.close === 2 && b.need > 2) b.need--;
  }
  emit(world, 'near', { x: c.x, y: c.y });
}

export default {
  id: 'saugi',
  speed: (d) => speedOf(d) * 0.85,
  init(world) { Object.assign(world.boss, { x: -FAR, y: 0, w: 120, h: 60, need: NEED[0], gap: FAR, spawnT: 0.2, n: 0, close: 0, hop: 0 }); },
  step,
  onLand() {},
  onTouch,
};
