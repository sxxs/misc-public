// What stands in the way: kinds per chapter, how many posts, bosses against blind tapping.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, challengeFor } from '../js/sim/world.js';
import { planDoor, bossFor } from '../js/sim/generator.js';
import { createBot } from '../js/sim/bot.js';
import { HAZARDS } from '../js/sim/util.js';
import { dOf, speedOf, MODES, postFree } from '../js/shared/balance.js';
import { chapterOf } from '../js/shared/const.js';

// one obstacle per bunch
const obstacles = (plan) => plan.entities.filter((e) => HAZARDS.has(e.type) && (!e.clu || e.clu === e.id));

test('posts are never most of a door, one door per chapter has none, every chapter has its own mix', () => {
  for (const mode of Object.keys(MODES)) {
    const chapters = {};
    for (let seed = 1; seed <= 25; seed++) {
      for (let door = 1; door <= 48; door++) {
        if (bossFor(seed, door)) continue;
        const d = dOf(door);
        const plan = planDoor({ seed, door, x: 0, y: 0, d, heat: 0.4, speed: speedOf(d, MODES[mode].speedMax), mode, challenge: challengeFor(seed, door), item: null });
        assert.ok(!plan.fallback, `${mode} seed ${seed} door ${door}: plain fallback`);
        const list = obstacles(plan), posts = list.filter((e) => e.type === 'post').length;
        if (postFree(door)) assert.equal(posts, 0, `${mode} seed ${seed} door ${door}: posts in a door without`);
        if (door >= 6 && list.length) assert.ok(posts / list.length <= 0.6, `${mode} seed ${seed} door ${door}: ${posts}/${list.length} posts`);
        const c = (chapters[chapterOf(door)] ??= { share: 0, doors: 0, kinds: {} });
        if (!list.length) continue;
        c.doors++;
        c.share += posts / list.length;
        for (const e of list) c.kinds[e.type] = (c.kinds[e.type] ?? 0) + 1;
      }
    }
    for (const [chapter, c] of Object.entries(chapters)) {
      console.log(`${mode} chapter ${chapter}: posts ${(100 * c.share / c.doors).toFixed(0)}%`, JSON.stringify(c.kinds));
      if (+chapter > 1) {
        assert.ok(c.share / c.doors <= 0.45, `${mode} chapter ${chapter}: ${(c.share / c.doors).toFixed(2)} posts`);
        assert.ok(Object.keys(c.kinds).length >= 4, `${mode} chapter ${chapter}: only ${Object.keys(c.kinds)}`);
      }
    }
  }
});

function fight(mode, door, seed, player) {
  const world = createWorld({ seed, startDoor: door, mode });
  const end = door === 24 ? 'end' : 'done';
  while (world.time < 200) {
    step(world, player.input(world));
    for (const e of drainEvents(world)) {
      if (e.type === 'boss' && e.step === end) return true;
      if (e.type === 'over') return false;
    }
  }
  return false;
}

// taps every `period` seconds without looking
function tapper(period, hold, phase) {
  let next = phase, until = 0;
  return { input(world) {
    let pressed = 0;
    if (world.time >= next) { pressed = 1; next += period; until = world.time + hold; }
    return { down: world.time < until, pressed };
  } };
}

test('no boss falls to blind tapping, a decent player still beats all of them', () => {
  const N = 40;
  for (const mode of Object.keys(MODES)) {
    for (const door of [5, 10, 15, 20, 24]) {
      let fair = 0;
      for (let seed = 1; seed <= N; seed++) if (fight(mode, door, seed, createBot({ sigma: 0.075, seed }))) fair++;
      assert.ok(fair / N >= 0.9, `${mode} door ${door}: fair player wins ${fair}/${N}`);
      for (const hold of [0.02, 0.12, 0.3]) {
        let blind = 0;
        for (let seed = 1; seed <= N; seed++) if (fight(mode, door, seed, tapper(0.35, hold, (seed % 35) / 100))) blind++;
        assert.ok(blind / N < 0.2, `${mode} door ${door}, hold ${hold}: blind tapping wins ${blind}/${N}`);
      }
    }
  }
});
