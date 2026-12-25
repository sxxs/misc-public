// The nutcracker: land on a seesaw while his mouth is open and a nut flies in.
import { emit, addEnt, addPlat } from '../util.js';
import { speedOf } from '../../shared/balance.js';
import { say, go, pattern, miss, damage, frame, startEnd } from './common.js';

export const WINDOW = [[-0.7, 0.5], [-0.15, 0.5], [-0.5, 0.05]];   // relative to the moment she reaches the middle
export const EVERY = 3.2;
export const SEESAW = 110;

function seesaws(world) {
  const b = world.boss, v = world.speed, c = world.cat;
  while (b.nextX - c.x < 900) {
    addPlat(world, b.nextX - SEESAW / 2, -22, SEESAW, 'wippe', { nut: true });
    b.nextX += EVERY * v;
  }
}

const coming = (world) => {
  let best = null;
  for (const p of world.platforms) {
    if (p.kind !== 'wippe') continue;
    const s = (world.cat.x - (p.x + SEESAW / 2)) / world.speed;   // seconds after she passed the middle
    if (s > -1.2 && s < 0.9 && (!best || Math.abs(s) < Math.abs(best.s))) best = { p, s };
  }
  return best;
};

function mouth(world, dt) {
  const b = world.boss, near = coming(world);
  const [a, z] = WINDOW[pattern(b) - 1];
  if (near && near.s >= a && near.s <= z) b.open = Math.min(1, b.open + 10 * dt);
  else if (b.open > 0.3) b.open = Math.max(0.3, b.open - 12 * dt);
  else b.open = 0.3 * Math.abs(Math.sin(world.time * Math.PI * 1.6));
  b.shutFor = b.open > 0.3 ? 0 : b.shutFor + dt;
}

function waves(world) {
  const b = world.boss, v = world.speed, c = world.cat;
  // send them so that they arrive half way between two seesaws
  const travel = (b.x - 26) / (v + 60);
  let next = null;
  for (const p of world.platforms) {
    if (p.kind !== 'wippe' || p.waved) continue;
    const ta = (p.x + SEESAW / 2 - c.x) / v;
    if (ta >= (pattern(b) === 3 ? 1.95 : 1.6) + travel - 0.05 && (!next || ta < next.ta)) next = { p, ta };
  }
  if (!next) return;
  const offs = pattern(b) === 3 ? [1.95, 1.25] : [1.6];
  if (b.state === 'idle' && next.ta <= offs[0] + travel + 0.6) {
    next.p.waved = true;
    b.queue = offs.map((o) => next.ta - (o + travel));
    go(b, 'aim');
    say(world, 'tell');
  }
}

function step(world, dt) {
  const b = world.boss;
  if (b.state !== 'done') seesaws(world);
  if (frame(world, dt, 'idle')) { b.open = b.state === 'end' ? 0.6 : 0; return; }
  b.since += dt;
  if (b.since > 30 && b.misses < 2) b.misses = 2;               // nobody should be stuck here
  mouth(world, dt);
  if (b.state === 'idle') waves(world);
  else if (b.state === 'aim' || b.state === 'stamp') {
    for (let i = 0; i < b.queue.length; i++) b.queue[i] -= dt;
    while (b.queue.length && b.queue[0] <= 0) {
      b.queue.shift();
      addEnt(world, 'welle', world.cat.x + b.x, 0, 26, 30);
      say(world, 'attack');
      go(b, 'stamp');
    }
    if (!b.queue.length && b.t >= 0.3) go(b, 'idle');
  } else if (b.state === 'hurt' && b.t >= 0.6) go(b, 'idle');
}

function onLand(world, p) {
  const b = world.boss, c = world.cat;
  if (p.kind !== 'wippe' || !p.nut || b.state === 'intro' || b.state === 'end' || b.state === 'done') return;
  p.nut = false;
  // only one jump with a run-up works the seesaw; after some misses a shorter run-up will do
  const neat = c.clean || (b.misses >= 3 && c.runup >= 0.1);
  if (!neat) say(world, 'sloppy');
  const yes = neat && (b.open > 0.3 || b.shutFor <= 0.15 || b.misses >= 2);
  addEnt(world, 'nuss', p.x + SEESAW / 2, -22, 18, 18, { x0: p.x + SEESAW / 2, y0: -22, x1: c.x + b.x + 0.5 * world.speed, y1: yes ? -150 : -40 });
  emit(world, 'bounce', { x: c.x, y: p.y });
  if (yes) {
    go(b, 'hurt');
    // still dazed: the next seesaw passes without a nut
    let next = null;
    for (const q of world.platforms) if (q.kind === 'wippe' && q.nut && q.x > p.x && (!next || q.x < next.x)) next = q;
    if (next) next.nut = false;
    if (damage(world)) startEnd(world);
  } else miss(world);
}

export default {
  id: 'nuss',
  speed: (d) => speedOf(d),
  init(world) { Object.assign(world.boss, { x: 290, y: 0, w: 120, h: 230, nextX: world.cat.x + 5.1 * world.speed, shutFor: 9, queue: [] }); },
  step,
  onLand,
  onTouch() {},
};
