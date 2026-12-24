// Jumping all the time has to cost: hangers punish it, above all on the street.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents } from '../js/sim/world.js';

const BEFORE = 2.52;                       // lives lost per door from door 7 on in release 2.0.2

function jumper(mode) {
  let lost = 0, hung = 0, runs = 0;
  for (const door of [7, 8, 11, 13, 17, 19]) {
    for (let seed = 1; seed <= 40; seed++) {
      const w = createWorld({ seed, startDoor: door, mode });
      w.lives = 9;                          // enough to see the whole door
      for (let i = 0; i < 120 * 40 && w.door <= door && w.phase !== 'over'; i++) {
        step(w, { down: i % 60 < 30, pressed: i % 60 === 0 ? 1 : 0 });   // a press every 0.5 s
        for (const e of drainEvents(w)) {
          if (e.type === 'hit' || e.type === 'fall') lost++;
          if (e.type === 'hit' && e.source === 'haenger') hung++;
        }
      }
      runs++;
    }
  }
  return { lost: lost / runs, hung: hung / runs };
}

test('a cat that never stops jumping loses more than it used to', () => {
  const stube = jumper('stube'), strasse = jumper('strasse');
  console.log(`constant jumper, lives per door from 7: stube ${stube.lost.toFixed(2)}, strasse ${strasse.lost.toFixed(2)} (2.0.2: ${BEFORE})`);
  assert.ok(stube.lost > BEFORE && stube.hung > 0.25);
  assert.ok(strasse.lost > 1.4 * BEFORE);
});
