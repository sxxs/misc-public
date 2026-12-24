// The robot vacuum ride in one of doors 21-23.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';

function run(seed, hop) {
  const force = { lives: 9 };
  const w = createWorld({ seed, startDoor: 21 + (seed % 3), force });
  const at = w.taxiDoor;
  const world = createWorld({ seed, startDoor: at, force });
  drainEvents(world);
  const bot = createBot({ seed });
  const log = { on: 0, off: 0, falls: 0, secs: 0 };
  let t0 = 0, pressed = false;
  while (world.door === at && world.phase !== 'over' && world.time < 60) {
    let input = bot.input(world);
    const p = world.platforms.find((q) => q.skin === 'saugi');
    // she hops onto it when it is just ahead, then (optionally) hops off again after a second
    const c = world.cat;
    if (p && p.state === 'idle' && c.grounded && p.x - c.x < 60 && p.x + p.w - c.x > 40) input = { down: true, pressed: 1 };
    else if (p && p.state === 'idle' && !c.grounded && p.x - c.x < 90 && c.y <= p.y + 40) input = { down: false, pressed: 0 };
    else if (world.ride) input = { down: false, pressed: hop && !pressed && world.ride.t > 1 ? (pressed = true, 1) : 0 };
    step(world, input);
    for (const e of drainEvents(world)) {
      if (e.type === 'saugtaxi') { if (e.end) { log.off++; log.secs = world.time - t0; } else { log.on++; t0 = world.time; } }
      if (e.type === 'fall') log.falls++;
    }
  }
  return { log, world };
}

test('the vacuum can be boarded, ridden for about 5 s, and left early', () => {
  let boarded = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const { log } = run(seed, false);
    assert.equal(log.falls, 0, `seed ${seed}`);
    if (!log.on) continue;
    boarded++;
    assert.equal(log.on, 1);
    assert.equal(log.off, 1);
    assert.ok(log.secs > 3 && log.secs <= 5.05, `seed ${seed}: ${log.secs.toFixed(2)} s`);
    const early = run(seed, true).log;
    assert.ok(early.secs < 1.3, `seed ${seed}: hop ${early.secs.toFixed(2)} s`);
    assert.equal(early.falls, 0);
  }
  console.log(`vacuum boarded: ${boarded}/30`);
  assert.ok(boarded >= 27);
});

test('same seed, same ride', () => {
  const a = run(7, false).world, b = run(7, false).world;
  assert.equal(a.cat.x, b.cat.x);
  assert.equal(a.stars, b.stars);
});
