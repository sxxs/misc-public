import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterOf } from '../js/shared/const.js';
import { dOf, speedOf, WEATHER, WEATHER_BAG, CHALLENGE, FIXED } from '../js/shared/balance.js';
import { hash } from '../js/shared/rng.js';
import { planDoor, checkPlan, clearOfHazards, bossFor, BAUM_SPEED } from '../js/sim/generator.js';
import { BOSSES } from '../js/sim/bosses/index.js';
import { rollWeather } from '../js/sim/weather.js';
import { challengeFor } from '../js/sim/world.js';

const SEEDS = 2000;

test(`plans are valid for ${SEEDS} seeds x doors 1-40, fallback under 1 %`, () => {
  const combos = [];
  for (let door = 1; door <= 40; door++) {
    const ch = chapterOf(door);
    const weathers = WEATHER_BAG[ch].map((w) => w[0]).filter((id) => WEATHER[id].minDoor <= door);
    const challenges = Object.keys(CHALLENGE).filter((id) => CHALLENGE[id].ch.includes(ch) && door >= CHALLENGE[id].min);
    combos.push({ weathers: weathers.length ? weathers : ['klar'], challenges });
  }
  let total = 0, fallback = 0, items = 0;
  const seen = new Set(), bad = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (let door = 1; door <= 40; door++) {
      const { weathers, challenges } = combos[door - 1];
      const boss = bossFor(seed, door);
      const weather = boss ? WEATHER_BAG[chapterOf(door)][0][0] : weathers[seed % weathers.length];
      const challenge = boss ? null : FIXED[door] && seed % 2 ? FIXED[door] : challenges[Math.floor(seed / weathers.length) % challenges.length];
      const d = dOf(door) * (seed % 7 === 0 ? 0.85 : 1);
      let v = speedOf(d);
      if (boss) v = boss === 'baum' ? BAUM_SPEED : BOSSES[boss].speed(v);
      else v *= WEATHER[weather].v;
      const y = boss ? 0 : (hash(seed, door) % 211) - 150;
      const plan = planDoor({ seed, door, x: 1000, y, d, speed: v, weather, weather2: null, challenge, boss, feature: true, item: ['milch', 'karton', null][seed % 3], eggs: {} });
      total++;
      if (plan.fallback) fallback++;
      else if (challenge) seen.add(`${challenge}/${weather}`);
      const errors = checkPlan(plan);
      for (const e of plan.entities) {
        if (!['milch', 'karton', 'minze', 'lametta'].includes(e.type)) continue;
        items++;
        if (!clearOfHazards(plan.entities, e.x, e.y + 10, v)) errors.push(`${e.type} beside a hazard`);
      }
      if (errors.length && bad.length < 10) bad.push(`seed ${seed} door ${door} ${challenge} ${weather}: ${errors[0]}`);
    }
  }
  console.log(`plans: ${total}, fallback ${(100 * fallback / total).toFixed(3)} %, challenge/weather pairs ${seen.size}`);
  assert.deepEqual(bad, []);
  assert.ok(items > total / 4, `only ${items} power-ups placed`);
  assert.ok(fallback / total < 0.01);
  for (const id of Object.keys(CHALLENGE)) assert.ok([...seen].some((s) => s.startsWith(id + '/')), `${id} never built`);
});

test('weather and challenge sequences keep their promises', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const world = { seed, force: {}, eggs: {} };
    const kinds = new Set(), last = [];
    let prev = null;
    for (let door = 1; door <= 40; door++) {
      const { weather, weather2 } = rollWeather(world, door);
      if (bossFor(seed, door)) continue;
      if (chapterOf(door) !== 5) {                        // the living room has no weather of its own
        assert.ok(WEATHER[weather].minDoor <= door, `seed ${seed} door ${door}: ${weather} too early`);
        assert.notEqual(weather, prev, `seed ${seed} door ${door}: ${weather} twice`);
        if (prev) assert.ok(!(WEATHER[prev].harsh && WEATHER[weather].harsh), `seed ${seed} door ${door}: two harsh doors`);
        if (weather2) assert.ok(!(WEATHER[weather].harsh && WEATHER[weather2].harsh));
      }
      prev = weather;
      if (door <= 12) kinds.add(weather);
      const c = challengeFor(seed, door);
      if (!FIXED[door]) assert.ok(!last.includes(c), `seed ${seed} door ${door}: ${c} again`);
      last.push(c);
      if (last.length > 3) last.shift();
    }
    assert.ok(kinds.size >= 5, `seed ${seed}: only ${[...kinds]}`);
  }
});
