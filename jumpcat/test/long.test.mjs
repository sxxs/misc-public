// What lies beyond the calendar and beside it: places, fog, forks and the daily run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, continueEndless } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';
import { SHAPES, MODS, MODES, FOG } from '../js/shared/balance.js';

// Plays with the perfect bot, collecting what the tests want to see.
function run({ seed = 1, daily = null, mode = 'stube', fork = 'bottom', until = 40, look }) {
  const w = createWorld({ seed, daily, mode }), bot = createBot({ seed, fork });
  const out = { doors: [], forks: [], falls: 0, hits: 0, w };
  while (w.time < 2500 && w.door <= until && w.phase !== 'over') {
    step(w, bot.input(w));
    for (const e of drainEvents(w)) {
      if (e.type === 'door') out.doors.push({ door: e.door, place: e.place, weather: e.weather, weather2: e.weather2, boss: e.boss, open: null });
      else if (e.type === 'fork') out.forks.push({ ...e, door: w.door, time: w.time, x: w.cat.x, offer: w.fork && { ...w.fork }, lives: w.lives, max: w.maxLives, base: w.baseLives, speed: w.speed });
      else if (e.type === 'fall') out.falls++;
      else if (e.type === 'hit') out.hits++;
    }
    look?.(w);
    if (w.phase === 'finale') continueEndless(w);
  }
  return out;
}

test('places: the door number in the calendar, later never one of the last six', () => {
  for (let door = 2; door <= 23; door++) if (SHAPES[door] && SHAPES[door - 1]) assert.notEqual(SHAPES[door], SHAPES[door - 1]);
  assert.ok(new Set(Object.values(SHAPES)).size >= 8);
  const { doors } = run({ seed: 3, until: 60 });
  const seen = [];
  for (const d of doors) {
    if (d.boss) { assert.equal(d.place, null); continue; }
    if (d.door < 25) assert.equal(d.place, d.door);
    else { assert.ok(SHAPES[d.place]); assert.ok(!seen.slice(-6).includes(d.place), `door ${d.door} repeats place ${d.place}`); }
    seen.push(d.place);
  }
});

test('fog shortens the sight, eased, and only fog does', () => {
  let foggy = 0, jumps = 0, last = Infinity, pace = 0;
  run({ seed: 2, until: 14, look: (w) => {
    if (w.sight < Infinity && last < Infinity && Math.abs(w.sight - last) > 12) jumps++;
    if (w.fog >= 1 && w.speed === pace) { foggy++; const s = w.sight / w.speed; assert.ok(s >= FOG.fast - 0.02 && s <= FOG.slow + 0.02, `${s}`); }
    if (w.weather !== 'nebel' && w.weather2 !== 'nebel' && w.fog === 0) assert.equal(w.sight, Infinity);
    last = w.sight;
    pace = w.speed;
  } });
  assert.ok(foggy > 100);
  assert.equal(jumps, 0);
  for (let seed = 1; seed <= 60; seed++) for (const door of [3, 6, 7]) assert.notEqual(createWorld({ seed, startDoor: door }).weather, 'nebel');
});

test('forks: announced in time, both ways can be taken, never an empty gain', () => {
  const taken = new Set();
  for (const mode of ['stube', 'strasse']) {
    for (let seed = 1; seed <= 4; seed++) {
      const r = run({ seed, mode, fork: seed % 2 ? 'top' : 'bottom', until: 48 });
      let open = null, lastPair = [];
      for (const f of r.forks) {
        if (f.step === 'open') {
          open = f;
          const { top, bottom, x } = f.offer;
          assert.ok(MODS[top] && MODS[bottom] && top !== bottom, `${top}/${bottom}`);
          assert.ok((x - f.x) / f.speed >= 2.4, 'announced too late');
          for (const id of [top, bottom]) assert.ok(!(MODS[id].lives > 0 && f.lives >= Math.max(f.base, MODES[mode].forkLives)), `${id} with ${f.lives} lives`);
          lastPair = [top, bottom];
        } else {
          assert.ok(lastPair.includes(f.id));
          assert.equal(f.id, seed % 2 ? open.offer.top : open.offer.bottom);
          assert.ok(f.max <= Math.max(f.base, 5));
          taken.add(f.id);
        }
      }
    }
  }
  assert.ok(taken.size >= 8, `only ${[...taken]}`);
});

test('the daily run is the same for everybody and has forks in the calendar', () => {
  const a = run({ daily: '2026-12-24', until: 12 }), b = run({ daily: '2026-12-24', until: 12, seed: 1 }), c = run({ daily: '2026-12-25', until: 12 });
  const sig = (r) => r.doors.map((d) => `${d.door}:${d.place}:${d.weather}`).join() + r.forks.map((f) => f.id ?? f.offer.top).join();
  assert.equal(sig(a), sig(b));
  assert.notEqual(sig(a), sig(c));
  assert.deepEqual(a.forks.filter((f) => f.step === 'open' && f.door < 13).map((f) => f.door), [3, 8]);
  assert.equal(createWorld({ daily: '2026-12-24', startDoor: 9, seed: 7 }).door, 1);
});

test('the perfect bot gets through modified doors without falling', () => {
  let falls = 0, hits = 0, doors = 0;
  for (const mode of ['stube', 'strasse']) {
    for (let seed = 1; seed <= 6; seed++) {
      const r = run({ seed, mode, fork: seed % 2 ? 'top' : 'bottom', until: 50 });
      falls += r.falls; hits += r.hits; doors += r.doors.length;
    }
  }
  console.log(`beyond the calendar: ${doors} doors, ${falls} falls, ${hits} hits`);
  assert.ok(falls <= 2, `${falls} falls`);
  assert.ok(hits / doors <= 0.02, `${(hits / doors).toFixed(3)} hits per door`);
});
