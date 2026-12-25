// The perfect player gets up every way and stays up in every world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKY } from '../js/shared/balance.js';
import { createWorld } from '../js/sim/world.js';
import { hasSky } from '../js/sim/sky.js';
import { skyDoor, DOORS } from './sky-lib.mjs';

const made = (r) => r.done && r.seen.includes('skyup') && !r.seen.includes('skyfall');

for (const mode of ['stube', 'strasse']) {
  test(`perfect bot, ${mode}: every sky door, every way up it`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      for (const door of DOORS) {
        const r = skyDoor({ seed, door, mode });
        assert.ok(made(r), `seed ${seed} door ${door} ${r.sky.theme} ${r.sky.way}`);
      }
    }
  });

  test(`perfect bot, ${mode}: the sky doors after Christmas`, () => {
    let n = 0, ok = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const world = createWorld({ seed, mode });
      for (let door = 25; door <= 45; door++) {
        if (!hasSky(world, door)) continue;
        n++;
        if (made(skyDoor({ seed, door, mode }))) ok++;
      }
    }
    assert.ok(n > 50 && ok / n >= 0.97, `${ok}/${n}`);
  });
}

test('who tries with small errors mostly gets up, less often later, and can fall', () => {
  const share = (door, way) => {
    let up = 0, stayed = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const r = skyDoor({ seed, door, sigma: 0.075, force: { skyWay: way } });
      if (!r.seen.includes('skyup')) continue;
      up++;
      if (!r.seen.includes('skyfall')) stayed++;
    }
    return { up: up / 60, stay: stayed / up };
  };
  const first = share(SKY.doors[0], 'treppe'), last = share(22, 'broesel');
  assert.ok(first.up > 0.85 && last.up < 0.75 && last.up > 0.3, `up ${first.up} -> ${last.up}`);
  assert.ok(first.stay < 0.85 && last.stay < first.stay && last.stay > 0.35, `stay ${first.stay} -> ${last.stay}`);
});
