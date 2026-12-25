// Small rules of a run: the box from stars, today's run for everybody, speed in the endless part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, continueEndless } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';
import { hurt } from '../js/sim/cat.js';
import { collectedStars, addStars } from '../js/sim/util.js';
import { offer, take } from '../js/sim/forks.js';
import { STARS_PER_BOX } from '../js/shared/balance.js';

test('enough collected stars: a box, one more waits for later', () => {
  const world = createWorld({ seed: 1 });
  drainEvents(world);
  addStars(world, 500);                                     // bonuses do not count
  collectedStars(world, STARS_PER_BOX - 1);
  assert.equal(world.cat.box, false);
  collectedStars(world, 1);
  assert.equal(world.cat.box, true);
  assert.equal(world.boxWaiting, false);
  collectedStars(world, 2 * STARS_PER_BOX);
  collectedStars(world, STARS_PER_BOX);
  assert.equal(world.boxWaiting, true);
  hurt(world, 'post');
  assert.equal(world.cat.box, true, 'the waiting one goes on');
  assert.equal(world.boxWaiting, false);
  assert.ok(drainEvents(world).some((e) => e.type === 'starBox' && e.stored));
});

// the course of every door, measured from its start
function courses(hits) {
  const world = createWorld({ daily: '2026-12-25', force: { lives: 9 } });
  const bot = createBot({ sigma: 0, seed: 1 });
  const out = [];
  const note = () => {
    for (const e of drainEvents(world)) {
      if (e.type !== 'door') continue;
      out.push(JSON.stringify([e.door, world.platforms.filter((p) => p.door === e.door).map((p) => [p.kind, Math.round(p.x - world.xStart), p.baseY, Math.round(p.w)])]));
      if (hits.includes(e.door)) { world.cat.invuln = 0; world.cat.box = false; hurt(world, 'post'); }
    }
  };
  note();
  while (world.door < 16 && world.time < 600 && world.phase !== 'over') { step(world, bot.input(world)); note(); }
  return out;
}

test("today's run does not change with the lives lost", () => {
  const clean = courses([]), hit = courses([3, 8, 9]);
  assert.equal(hit.length, clean.length);
  clean.forEach((c, i) => assert.equal(hit[i], c, `course ${i + 1}`));
});

test('the endless part is run at the speed it is built for', () => {
  const world = createWorld({ seed: 4, startDoor: 24, force: { lives: 9 } });
  continueEndless(world);
  const bot = createBot({ seed: 4 });
  let checked = 0, speed = 0, since = 0;
  while (world.door < 60 && world.time < 1500 && world.phase !== 'over') {
    world.lives = 9;
    step(world, bot.input(world));
    drainEvents(world);
    if (world.speed !== speed) { speed = world.speed; since = world.time; }   // a new door or path: let her settle
    const c = world.cat, p = world.platforms.find((q) => q.id === c.platId);
    if (world.tick % 120 === 0 && !world.boss && !world.fork && c.state === 'run' && c.landT > 0.6 && world.time - since > 2 && p && !p.ice && !c.sled) {
      assert.ok(Math.abs(c.vx - world.speed) / world.speed < 0.02, `door ${world.door}: ${c.vx.toFixed(0)} of ${world.speed.toFixed(0)}`);
      checked++;
    }
  }
  assert.ok(checked > 20, `only ${checked} looks`);
});

test('a price in lives has to be payable, and a nap is rare', () => {
  const world = createWorld({ seed: 2 });
  world.lives = 1;
  for (let door = 26; door < 90; door += 3) {
    const paths = offer(world, door);
    if (paths) assert.ok(paths.top !== 'magnet' && paths.bottom !== 'magnet');
  }
  for (let n = 0; n < 2; n++) { world.door = 26 + 20 * n; world.fork = { top: 'ruhe', bottom: 'tief' }; take(world, 'ruhe'); }
  for (let door = 80; door < 200; door++) {
    const paths = offer(world, door);
    if (paths) assert.ok(paths.top !== 'ruhe' && paths.bottom !== 'ruhe');
  }
});
