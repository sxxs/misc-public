import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, PHYS as P } from '../js/shared/const.js';
import { airStep, reach } from '../js/sim/physics.js';
import { createWorld, step, drainEvents } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';
import { play } from './play.mjs';

const near = (got, want, what) => assert.ok(Math.abs(got - want) <= want * 0.02, `${what}: ${got.toFixed(1)} instead of ${want}`);

function apex(vy, held, bounced = false) {
  const b = { y: 0, vy, bounced };
  let top = 0;
  for (let t = 0; t < 2; t += DT) { airStep(b, t < held); top = Math.min(top, b.y); }
  return -top;
}

test('jump heights and flat reach match the reference values', () => {
  near(apex(-P.jump, 0.07), 81, 'tap');
  near(apex(-P.jump, 1), 122, 'full');
  near(apex(-P.dbl, 1), 90, 'double alone');
  near(apex(-P.bounce, 0, true), 118, 'bounce');
  near(apex(-P.bounceHold, 1, true), 176, 'held bounce');
  const want = { 225: [114, 163, 275], 280: [142, 202, 342], 337: [171, 244, 412] };
  for (const [v, [tap, full, dbl]] of Object.entries(want)) {
    near(reach(+v, 0, { hold: 0.07 }), tap, `tap at ${v}`);
    near(reach(+v, 0), full, `full at ${v}`);
    near(reach(+v, 0, { dbl: true }), dbl, `double at ${v}`);
  }
});

test('same seed and same input give the same world after 60 s', () => {
  for (const [seed, startDoor] of [[7, 1], [8, 11], [9, 20]]) {
    const bot = createBot({ sigma: 0.08, seed });
    const a = createWorld({ seed, startDoor }), log = [];
    for (let i = 0; i < 7200; i++) { const inp = bot.input(a); log.push(inp); step(a, inp); drainEvents(a); }
    const b = createWorld({ seed, startDoor });
    for (let i = 0; i < 7200; i++) { step(b, log[i]); drainEvents(b); }
    assert.equal(JSON.stringify(a), JSON.stringify(b));
    assert.deepEqual(structuredClone(a), a);
  }
});

test('a bot that never presses loses nothing in doors 1-2 and ends in over', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const r = play({ seed, bot: { input: () => ({ down: false, pressed: 0 }) }, maxTime: 600 });
    assert.equal(r.result, 'over', `seed ${seed}: ${r.result}`);
    assert.ok(r.doors.filter((d) => d.door <= 2).every((d) => d.hits === 0));
  }
  const w = createWorld({ seed: 3 });
  while (w.door <= 2) { step(w, { down: false, pressed: 0 }); drainEvents(w); }
  assert.equal(w.lives, 3);
});

test('random presses every 0.4 s still get through the free doors', () => {
  let passed = 0;
  const N = 100;
  for (let seed = 1; seed <= N; seed++) {
    let s = seed * 2654435761 >>> 0, next = 0;
    const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    let until = 0;
    const bot = {
      input(w) {
        let pressed = 0;
        if (w.time >= next) { next = w.time + 0.4; if (rand() < 0.999) { pressed = 1; until = w.time + rand() * 0.4; } }
        return { down: w.time < until, pressed };
      },
    };
    const r = play({ seed, bot, until: 3 });
    if (r.result === 'until') passed++;
  }
  console.log(`preschooler test: ${passed}/${N} past door 5`);
  assert.ok(passed >= N / 2, `${passed}/${N}`);
});

test('a step is fast and the world stays small', () => {
  let steps = 0, spent = 0, most = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const bot = createBot({ seed });
    const w = createWorld({ seed });
    for (let i = 0; i < 120 * 500 && w.phase !== 'over' && w.phase !== 'finale'; i++) {
      const inp = bot.input(w);
      const t = performance.now();
      step(w, inp);
      spent += performance.now() - t;
      steps++;
      drainEvents(w);
      most = Math.max(most, w.platforms.length + w.entities.length);
    }
  }
  console.log(`step: ${(spent / steps).toFixed(4)} ms, most objects: ${most}`);
  assert.ok(spent / steps < 0.05);
  assert.ok(most < 180, `${most} objects`);              // a sky door has two lanes
});
