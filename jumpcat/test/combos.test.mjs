// Stars in rows, all stars of a door, and things to push off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step } from '../js/sim/world.js';
import { play } from './play.mjs';
import { createCollector } from './collector.mjs';

test('the collecting bot gets every counting star in most doors', () => {
  let doors = 0, all = 0, rows = 0, bonus = 0;
  for (let seed = 1; seed <= 2; seed++) {
    let cur = null;
    play({
      seed, bot: createCollector({ seed }),
      onStep: (w) => {
        for (const e of w.events) {
          if (e.type === 'row') rows++;
          if (e.type === 'allstars') bonus++;
          if (e.type === 'door' && cur) { if (cur.total >= 10) { doors++; if (cur.have === cur.total) all++; } cur = null; }
        }
        if (!w.boss) cur = { ...w.doorStars };
      },
    });
  }
  console.log(`all stars: ${all}/${doors} doors, ${rows} whole rows`);
  assert.ok(doors > 14 && all / doors >= 0.9, `${all}/${doors}`);
  assert.ok(rows > 35 && bonus > 6);
});

test('the first thing to push off falls without any input', () => {
  let checked = 0;
  for (let seed = 1; seed <= 60 && checked < 5; seed++) {
    for (let door = 1; door <= 24 && checked < 5; door++) {
      const w = createWorld({ seed, startDoor: door });
      if (w.challenge.id !== 'schubsen') continue;
      checked++;
      const seen = [];
      for (let i = 0; i < 120 * 6 && !seen.includes('schubs'); i++) {
        step(w, { down: false, pressed: 0 });
        seen.push(...w.events.map((e) => e.type));
        w.events.length = 0;
      }
      assert.ok(seen.indexOf('pfote') >= 0 && seen.indexOf('pfote') < seen.indexOf('schubs'), `seed ${seed} door ${door}: ${seen}`);
      assert.equal(w.cups.n, 1);
    }
  }
  assert.ok(checked > 0);
});

test('jumping over a thing says so once', () => {
  for (let seed = 1; seed <= 60; seed++) {
    for (let door = 1; door <= 24; door++) {
      const w = createWorld({ seed, startDoor: door });
      if (w.challenge.id !== 'schubsen') continue;
      const first = w.entities.find((e) => e.type === 'tasse');
      let miss = 0;
      for (let i = 0; i < 120 * 6; i++) {
        const cup = first;
        const near = cup.x - w.cat.x < 60 && cup.x - w.cat.x > 0;
        step(w, { down: near || (w.cat.x > cup.x - 60 && w.cat.x < cup.x + 20), pressed: near && w.cat.grounded ? 1 : 0 });
        miss += w.events.filter((e) => e.type === 'schubsmiss' && e.x === first.x).length;
        w.events.length = 0;
      }
      assert.equal(miss, 1);
      assert.notEqual(first.state, 'gone');
      return;
    }
  }
  assert.fail('no pushing door found');
});

test('every biscuit can be had in one run', () => {
  let doors = 0;
  for (let seed = 1; doors < 5; seed++) {
    for (let door = 6; door < 24 && doors < 5; door += 3) {
      if (door % 5 === 0) continue;
      const w = createWorld({ seed, startDoor: door, force: { challenge: 'naschen' } });
      const bites = w.entities.filter((e) => e.type === 'teig');
      const bot = createCollector({ seed });
      for (let i = 0; i < 120 * 40 && w.door === door; i++) { step(w, bot.input(w)); w.lives = 3; w.events.length = 0; }
      assert.equal(bites.filter((e) => e.state === 'gone').length, bites.length, `seed ${seed} door ${door}`);
      doors++;
    }
  }
});
