// The sky lane (trial door): both ways can be played, falling from above costs nothing.
import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { createWorld, step, snapshot } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';
import { SKY } from '../js/shared/balance.js';
import { touchable } from '../js/sim/sky.js';

// lane: 'top' or 'bottom'; drop = index of the cloud from whose end she does not jump
function run(seed, mode, lane, drop = null) {
  const door = SKY.doors[0];
  const world = createWorld({ seed, startDoor: door, mode, force: { sky: true } });
  const bot = createBot({ seed, fork: lane }), seen = [];
  const lives = world.lives, start = world.time;
  let letGo = false;
  while (world.door === door && world.phase !== 'over' && world.time - start < 60) {
    let input = bot.input(world);
    if (drop !== null && world.cat.lane === 'sky' && !seen.includes('skyfall')) {
      const cloud = world.platforms.filter((p) => p.role === 'sky').sort((a, b) => a.x - b.x)[drop];
      if (cloud && world.cat.x > cloud.x + cloud.w - 0.5 * world.speed) letGo = true;
      if (letGo) input = { down: false, pressed: 0 };
    }
    step(world, input);
    seen.push(...world.events.map((e) => e.type));
    world.events.length = 0;
  }
  assert.equal(world.door, door + 1, `seed ${seed} ${mode} ${lane}: stuck`);
  assert.equal(world.lives, lives, `seed ${seed} ${mode} ${lane} ${drop}: a life gone`);
  assert.ok(!seen.includes('fall') && !seen.includes('hit'), `seed ${seed} ${mode} ${lane} ${drop}`);
  return { seen, secs: world.time - start };
}

test('both lanes of the trial door, and the same time for both', () => {
  for (let seed = 1; seed <= 15; seed++) {
    for (const mode of ['stube', 'strasse']) {
      const low = run(seed, mode, 'bottom'), top = run(seed, mode, 'top');
      assert.ok(!low.seen.includes('skyup'), 'doing nothing means straight on');
      assert.ok(top.seen.includes('skyup') && top.seen.includes('skyjoin') && !top.seen.includes('skyfall'), `seed ${seed} ${mode}`);
      assert.ok(Math.abs(low.secs - top.secs) < 0.5);
      assert.ok(low.seen.includes('skyhint') && !top.seen.includes('skyhint'), 'the feathers are for who stays below');
    }
  }
});

test('falling from any cloud lands her safely below', () => {
  let falls = 0;
  for (let seed = 1; seed <= 12; seed++) {
    for (const mode of ['stube', 'strasse']) {
      for (let cloud = 0; cloud < 5; cloud++) {
        const r = run(seed, mode, 'top', cloud);
        if (!r.seen.includes('skyfall')) continue;
        falls++;
        assert.ok(r.seen.includes('skyland') && !r.seen.includes('allstars'));
      }
    }
  }
  assert.ok(falls > 20, `${falls} falls`);
});

// Fingerprint of whole worlds as the release without the sky lane builds and plays them. A change of the
// courses on purpose makes a new one (the message prints it); the sky lane alone must never change it.
const WITHOUT_SKY = 'd755f62dd8afdb01e2ec07099ec555c72d9642bfb9fdbdea63a3b6b2c1a19490';

test('with the sky off every world is bit for bit the released one', () => {
  const hash = createHash('sha256');
  const add = (w) => hash.update(JSON.stringify(snapshot(w)));
  for (let seed = 1; seed <= 3; seed++) for (const mode of ['stube', 'strasse']) for (let door = 1; door <= 24; door++) add(createWorld({ seed, startDoor: door, mode }));
  for (const opts of [{ seed: 5, mode: 'stube' }, { seed: 2, mode: 'strasse' }, { daily: '2026-12-10' }]) {
    const world = createWorld(opts), bot = createBot({ seed: 1, sigma: 0.02 });
    for (let i = 0; world.phase !== 'over' && world.door < 8 && i < 120 * 400; i++) {
      step(world, bot.input(world));
      if (world.events.some((e) => e.type === 'door')) add(world);
      world.events.length = 0;
    }
    add(world);
  }
  assert.equal(hash.digest('hex'), WITHOUT_SKY);
});

// whatever she does up there, also jumping wildly off the far end, no life is lost
test('no fall from above ever costs a life', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const world = createWorld({ seed, startDoor: SKY.doors[0], force: { sky: true } });
    const bot = createBot({ seed, fork: 'top' }), from = seed % 2 ? 0.5 : 1.8;
    const lives = world.lives;
    let wild = 0;
    for (let i = 0; i < 120 * 40 && world.door === SKY.doors[0]; i++) {
      let input = bot.input(world);
      if (world.cat.lane === 'sky' && world.cat.x > world.sky.join - from * world.speed) {
        wild++;
        input = { down: true, pressed: wild % 50 === 1 ? 1 : 0 };
      }
      step(world, input);
      world.events.length = 0;
    }
    assert.equal(world.lives, lives, `seed ${seed}`);
  }
});

test('the way down is not there from below, and the upper way is long enough', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const world = createWorld({ seed, startDoor: SKY.doors[0], force: { sky: true } });
    const clouds = world.platforms.filter((p) => p.role === 'sky'), down = world.platforms.filter((p) => p.role === 'down');
    const secs = (world.sky.join - Math.min(...clouds.map((p) => p.x))) / world.speed;
    assert.ok(secs > 4.5 && secs < 10, `seed ${seed}: ${secs.toFixed(1)} s above`);
    assert.ok(clouds.some((p) => p.sink) && clouds.some((p) => p.kind === 'bounce'), `seed ${seed}: nothing to play with`);
    const last = clouds.reduce((a, b) => (b.x > a.x ? b : a));
    assert.ok(last.w >= 0.75 * world.speed, `seed ${seed}: a sliver at the end`);
    assert.ok(down.length > 0 && down.every((p) => !touchable({ lane: 'low' }, p) && touchable({ lane: 'sky' }, p)));
  }
});
