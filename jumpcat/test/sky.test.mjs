// The sky lane: which doors have one, both ways through them, and that nothing else changed.
import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { createWorld, step, snapshot } from '../js/sim/world.js';
import { isForkDoor } from '../js/sim/forks.js';
import { isBossDoor } from '../js/sim/weather.js';
import { hasSky, skyTheme, skyWay } from '../js/sim/sky.js';
import { SKY, FORK } from '../js/shared/balance.js';
import { skyDoor, DOORS } from './sky-lib.mjs';

test('sky doors: 4, 7, 12, 17, 22, then every 3 or 4, never at a boss, a fork or the vacuum', () => {
  for (let seed = 1; seed <= 40; seed++) {
    for (const daily of [null, '2026-12-25']) {
      const world = createWorld({ seed, daily }), list = [], themes = [];
      for (let door = 1; door <= 80; door++) if (hasSky(world, door)) { list.push(door); themes.push(skyTheme(world, door)); }
      assert.deepEqual(list.slice(0, 5), DOORS);
      assert.deepEqual(themes.slice(0, 5), SKY.themes);
      for (let i = 1; i < list.length; i++) {
        const d = list[i];
        assert.ok(d - list[i - 1] >= 2 && !isBossDoor(d), `seed ${seed}: door ${d}`);
        assert.ok(!(d < 25 && daily ? FORK.daily.includes(d) : isForkDoor({ daily: null }, d) && d >= FORK.from), `fork at ${d}`);
        assert.notEqual(themes[i], themes[i - 1]);
        if (i >= 5) assert.ok(d - list[i - 1] <= 6, `seed ${seed}: ${list}`);
      }
      assert.ok(SKY.ways.includes(skyWay(world, list[6])));
    }
    assert.ok(createWorld({ seed }).taxiDoor !== 22);
  }
});

test('both lanes of every sky door; the feathers only for who stays below and has never been up', () => {
  for (let seed = 1; seed <= 6; seed++) {
    for (const mode of ['stube', 'strasse']) {
      for (const door of DOORS) {
        const low = skyDoor({ seed, door, mode, lane: 'bottom' }), top = skyDoor({ seed, door, mode });
        const tag = `seed ${seed} ${mode} door ${door}`;
        assert.ok(low.done && top.done, tag);
        assert.ok(low.seen.includes('skyfork') && !low.seen.includes('skyup'), tag);
        assert.ok(top.seen.includes('skyup') && top.seen.includes('skyjoin') && !top.seen.includes('skyfall'), tag);
        assert.ok(low.seen.includes('skyhint') && !top.seen.includes('skyhint'), tag);
        const star = top.world.doorStars;
        assert.ok(star.have <= star.total, `${tag}: ${star.have}/${star.total} stars`);
      }
    }
  }
  const world = createWorld({ seed: 1, startDoor: 7, force: { lives: 9 } });
  world.skyBeen = true;                                     // she has been up before
  let hints = 0;
  while (world.door === 7) {
    step(world, { down: false, pressed: 0 });
    hints += world.events.filter((e) => e.type === 'skyhint').length;
    world.events.length = 0;
    if (world.phase === 'over') break;
  }
  assert.equal(hints, 0);
});

test('a run saved by 2.3 goes on: the new fields have their defaults', () => {
  const world = createWorld({ seed: 4, startDoor: 7, force: { lives: 9 } });
  const snap = snapshot(world);
  delete snap.skyHinted;
  delete snap.skyBeen;
  const again = createWorld({ resume: snap });
  assert.equal(again.skyHinted, false);
  assert.equal(again.skyBeen, false);
  assert.equal(again.sky.theme, 'mond');
});

// doors 1-24 without a stair (21 and 23: the vacuum moved off door 22), seeds 1-3, both modes, as 2.3.0 built them
const AS_IN_2_3 = 'e94c59987a274f8fe42cfd2cb42aff33560541ae5d3747aa375d17b59a42a274';

test('the doors without a stair are bit for bit those of 2.3', () => {
  const hash = createHash('sha256');
  for (let seed = 1; seed <= 3; seed++) {
    for (const mode of ['stube', 'strasse']) {
      for (let door = 1; door <= 24; door++) {
        if ([...DOORS, 21, 23].includes(door)) continue;
        const w = createWorld({ seed, startDoor: door, mode });
        hash.update(JSON.stringify([w.platforms, w.entities, w.zones, w.challenge, w.weather, w.weather2, w.speed]));
      }
    }
  }
  assert.equal(hash.digest('hex'), AS_IN_2_3);
});
