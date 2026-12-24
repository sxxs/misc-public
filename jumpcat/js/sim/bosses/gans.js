// The Christmas goose drops dumplings and swoops. Jump on her back.
import { PHYS as P } from '../../shared/const.js';
import { addEnt } from '../util.js';
import { speedOf } from '../../shared/balance.js';
import { hurt } from '../cat.js';
import { say, go, pattern, miss, damage, frame, startEnd } from './common.js';

export function swoopHeight(phase, n, t) {
  if (phase === 1) return -10;
  if (phase === 2) return n % 2 ? -85 : -10;
  return -45 + 30 * Math.sin(t * 5);
}

function dumplings(world) {
  const c = world.cat, b = world.boss, v = world.speed;
  const n = pattern(b) === 1 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    addEnt(world, 'drop', c.x + (1.1 + 1.2 * i) * v, -150, 22, 34, { state: 'fall', y0: -150, landY: 0, skin: 'knoedel' });
  }
  say(world, 'attack');
  return n;
}

function step(world, dt) {
  const b = world.boss;
  if (b.state === 'end') { b.x += (200 - b.x) * Math.min(1, 2 * dt); b.y += (-90 - b.y) * Math.min(1, 2 * dt); }
  if (frame(world, dt, 'fly')) return;
  const pat = pattern(b), help = b.misses >= 2;
  b.w = help ? 98 : 70; b.h = help ? 56 : 40;
  const ease = Math.min(1, 6 * dt);
  switch (b.state) {
    case 'fly':
      b.x += (260 - b.x) * ease; b.y += (-210 - b.y) * ease;
      if (b.t >= 1.2) { b.count = dumplings(world); go(b, 'drop'); }
      break;
    case 'drop':
      if (b.t >= (b.count > 1 ? 2.4 : 1.3)) { b.n++; b.height = swoopHeight(pat, b.n, 0); go(b, 'aim'); say(world, 'tell'); }
      break;
    case 'aim':
      b.x += (300 - b.x) * ease; b.y += (b.height - b.y) * ease;
      if (b.t >= 0.9) { b.x = 300; b.y = b.height; b.touched = false; b.dur = help ? 2.0 : 1.4; go(b, 'swoop'); }
      break;
    case 'swoop':
      b.x = 300 - 500 * Math.min(1, b.t / b.dur);
      b.y = swoopHeight(pat, b.n, b.t);
      contact(world);
      if (b.state === 'swoop' && b.t >= b.dur) { if (!b.stomped) miss(world); go(b, 'fly'); }
      break;
    case 'hurt':
      b.x += (260 - b.x) * ease; b.y += (-210 - b.y) * ease;
      if (b.t >= 0.9) go(b, 'fly');
      break;
    default: break;
  }
}

function contact(world) {
  const b = world.boss, c = world.cat;
  if (b.touched || c.state === 'carried') return;
  if (Math.abs(b.x) > b.w / 2 + P.halfW || c.y < b.y - b.h || c.y - P.catH > b.y) return;
  const airborne = !c.grounded;
  const stomp = airborne && ((c.vy > 0 && c.y <= b.y - b.h / 2 + 4) || b.misses >= 4);
  if (stomp) {
    b.touched = true;
    c.vy = -640; c.jumps = 1; c.bounced = true;
    go(b, 'hurt');
    if (damage(world)) startEnd(world);
  } else if (b.y <= -75) {
    if (c.vy < 100) { c.vy = 100; c.bounced = false; }            // only pushed
  } else {
    b.touched = true;
    hurt(world, 'gans');
  }
}

export default {
  id: 'gans',
  speed: (d) => speedOf(d) * 0.95,
  init(world) { Object.assign(world.boss, { x: 260, y: -210, w: 70, h: 40, n: 0, height: -10, dur: 1.4, count: 1 }); },
  step,
  onLand() {},
  onTouch() {},
};
