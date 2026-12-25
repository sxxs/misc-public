// Detlef the snowman rolls balls at her. The big ones are for riding into his belly.
import { PHYS as P } from '../../shared/const.js';
import { emit, addEnt, addStars } from '../util.js';
import { speedOf, RUNUP } from '../../shared/balance.js';
import { hurt } from '../cat.js';
import { say, go, pattern, miss, damage, frame, startEnd } from './common.js';

const ORDER = [['B', 's'], ['s', 'B', 'B'], ['s', 's', 'B']];
const PAUSE = [2.8, 2.4, 2.0];
const HOME = 290;
const SMALL = 30;

function ball(world, size) {
  const d = size === 'B' ? 60 : SMALL;
  addEnt(world, 'kugel', world.cat.x + world.boss.x, 0, d, d, { size, vx: -40, state: 'roll' });
  say(world, 'attack');
}

function step(world, dt) {
  const b = world.boss, c = world.cat;
  if (b.state === 'end' && c.state === 'ride') dismount(world);
  // a big ball that rolls past unused is a missed chance
  for (const e of world.entities) {
    if (e.type === 'kugel' && e.size === 'B' && e.state === 'roll' && !e.counted && e.x + 30 < c.x - P.halfW) { e.counted = true; miss(world); }
  }
  if (b.state === 'hurt') b.x += (HOME - b.x) * Math.min(1, 5 * dt);
  if (frame(world, dt, 'idle')) return;
  if (b.second > 0) { b.second -= dt; if (b.second <= 0) ball(world, 's'); }
  if (c.state === 'ride') {
    b.ride += dt;
    b.x = HOME - (HOME - 60) * Math.min(1, b.ride / 0.7);
    const e = world.entities.find((q) => q.type === 'kugel' && q.state === 'ride');
    if (e) e.x = c.x;
    if (b.ride >= 0.7) {
      dismount(world);
      go(b, 'hurt');
      if (damage(world)) startEnd(world);
    }
    return;
  }
  if (b.state === 'hurt') {
    if (b.t >= 0.8) { b.x = HOME; go(b, 'idle'); }
  } else if (b.state === 'idle') {
    if (b.t >= PAUSE[pattern(b) - 1]) { go(b, 'aim'); say(world, 'tell'); }
  } else if (b.state === 'aim') {
    if (b.t >= 0.6) {
      const list = ORDER[pattern(b) - 1];
      let size = list[b.n % list.length];
      b.n++;
      // a clumsy player gets big balls more often
      if (b.misses >= 2) size = 'B';
      ball(world, size);
      if (pattern(b) === 3 && size === 's' && b.n % list.length === 1) { b.second = 0.6; b.n++; }
      go(b, 'roll');
    }
  } else if (b.state === 'roll' && b.t >= 0.15) go(b, 'idle');
}

function dismount(world) {
  const c = world.cat;
  for (const e of world.entities) if (e.type === 'kugel' && e.state === 'ride') e.state = 'gone';
  c.state = 'air'; c.grounded = false; c.platId = 0; c.vxAir = c.vx;
  c.vy = -640; c.jumps = 1; c.bounced = true;
  emit(world, 'bounce', { x: c.x, y: c.y });
}

function onTouch(world, e) {
  const c = world.cat, b = world.boss;
  if (e.state !== 'roll' || e.used || c.state === 'ride' || c.state === 'carried') return;
  const l = e.x - e.w / 2 + 4, r = e.x + e.w / 2 - 4;
  if (c.x + P.halfW < l || c.x - P.halfW > r || c.y < e.y - e.h || c.y - P.catH > e.y) return;
  e.used = true;
  const onTop = !c.grounded && (c.vy > 0 || c.y < e.y - e.h / 2);
  // one jump with a run-up; after some misses she also climbs on if she just runs into it calmly
  const calm = b.misses >= 2 && c.grounded && c.landT >= RUNUP;
  if (onTop && !c.clean) {                                   // hopping about: off it again, no harm
    c.vy = -420; c.bounced = true;
    say(world, 'sloppy');
    emit(world, 'bounce', { x: c.x, y: c.y });
  } else if (onTop || calm) {
    if (!c.grounded && Math.abs(c.y - (e.y - e.h)) <= 8) addStars(world, 3);
    e.state = 'ride'; e.counted = true;
    c.state = 'ride'; c.grounded = false; c.platId = 0; c.vy = 0; c.y = e.y - e.h; c.buffer = 0;
    b.ride = 0;
    emit(world, 'land', { x: c.x, y: c.y, kind: 'kugel', ice: false, force: 0.5 });
  } else hurt(world, 'kugel');
}

export default {
  id: 'detlef',
  speed: (d) => speedOf(d),
  init(world) { Object.assign(world.boss, { x: HOME, y: 0, w: 110, h: 150, n: 0, second: 0, ride: 0 }); },
  step,
  onLand() {},
  onTouch,
};
