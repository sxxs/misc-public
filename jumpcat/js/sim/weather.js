// Weather: which weather a door gets, and what it does while the cat runs through it.
import { DT, chapterOf, BOSS_DOORS } from '../shared/const.js';
import { WEATHER, WEATHER_BAG, FOG } from '../shared/balance.js';
import { hash, makeRng, shuffle, rnd, pick } from '../shared/rng.js';
import { emit } from './util.js';

export const isBossDoor = (door) => !!BOSS_DOORS[door] || (door >= 30 && door % 6 === 0);

// doors that show something new for the first time: never in fog
const FIRST_USE = [2, 3, 6, 7];

// The whole sequence depends on the seed only, so it can be rebuilt up to any door.
const cache = new Map();
function sequence(seed, door, heiligabend) {
  const key = `${seed}|${heiligabend ? 1 : 0}`;
  let s = cache.get(key);
  if (!s) {
    if (cache.size > 64) cache.clear();
    s = { list: [null], bags: {}, used: {}, prev: null };
    cache.set(key, s);
  }
  while (s.list.length <= door) {
    const d = s.list.length;
    if (isBossDoor(d)) {
      s.list.push(d === 24 ? 'schnee' : WEATHER_BAG[chapterOf(d)][0][0]);
      continue;
    }
    const ch = chapterOf(d);
    const prevHarsh = s.prev && WEATHER[s.prev].harsh;
    const ok = (id) => WEATHER[id].minDoor <= d && !(id === 'nebel' && FIRST_USE.includes(d)) && id !== s.prev && !(prevHarsh && WEATHER[id].harsh);
    const r = makeRng(hash(seed, d, 'weather'));
    let bag = s.bags[ch] || [];
    if (!bag.some(ok)) {
      const full = [];
      for (const [id, n] of WEATHER_BAG[ch]) for (let i = 0; i < n; i++) full.push(id);
      bag = bag.concat(shuffle(r, full));
    }
    const fits = bag.filter(ok);
    // early doors favour weathers not seen yet, so a first run shows a lot
    const fresh = fits.filter((id) => !s.used[id]);
    let id = (d <= 12 && fresh.length ? fresh[0] : fits[0]) || 'klar';
    if (d === 1 && heiligabend) id = 'niesel';
    const at = bag.indexOf(id);
    if (at >= 0) bag.splice(at, 1);
    s.bags[ch] = bag;
    s.used[id] = true;
    s.prev = id;
    s.list.push(id);
  }
  return s.list[door];
}

export function rollWeather(world, door) {
  const force = world.force.weather;
  const weather = force || sequence(world.seed, door, world.eggs.heiligabend);
  let weather2 = null;
  if (!force && door >= 31 && !isBossDoor(door)) {
    const r = makeRng(hash(world.seed, door, 'weather2'));
    if (rnd(r) < 0.3) {
      const ids = Object.keys(WEATHER).filter((id) => id !== weather && id !== 'klar' && id !== 'grau' && !(WEATHER[id].harsh && WEATHER[weather].harsh));
      weather2 = pick(r, ids);
    }
  }
  return { weather, weather2 };
}

// Door bookkeeping when a door begins.
export function applyWeather(world, plan) {
  world.weather = plan.weather;
  world.weather2 = plan.weather2;
  const stars = plan.stars || 1;
  const grau = !plan.boss && (plan.weather === 'grau' || plan.weather2 === 'grau');
  world.grey = grau ? 1 : 0;
  world.greyStep = grau ? 1 / Math.max(1, 0.6 * stars) : 0;
  world.iciclesT = 1;
}

// Seconds of running one can see ahead in fog at this speed.
export const fogSecs = (v) => FOG.slow + (FOG.fast - FOG.slow) * Math.max(0, Math.min(1, (v - FOG.vSlow) / (FOG.vFast - FOG.vSlow)));

// How far ahead of the cat one can see (u); Infinity without fog, eased over about a second.
function sight(world, foggy) {
  if (foggy) {
    world.fogSight = world.speed * fogSecs(world.speed);
  }
  world.fog = Math.max(0, Math.min(1, world.fog + (foggy ? DT : -DT) / FOG.secs));
  world.sight = world.fog > 0 ? FOG.far + (world.fogSight - FOG.far) * world.fog : Infinity;
}

export function stepWeather(world) {
  const c = world.cat;
  const has = (id) => world.weather === id || world.weather2 === id;
  sight(world, !world.boss && has('nebel'));
  if (!world.boss) {
    if (has('niesel')) {
      c.wet = Math.min(1, c.wet + DT / 3);
    } else c.wet = Math.max(0, c.wet - DT / 2);
    if (has('frost')) {                                   // icicles break off behind her, only to look at
      world.iciclesT -= DT;
      if (world.iciclesT <= 0) {
        world.iciclesT = 1.7;
        emit(world, 'drop', { x: c.x - 70, y: c.groundY, skin: 'deko' });
      }
    }
  } else c.wet = Math.max(0, c.wet - DT / 2);
  for (const z of world.zones) {
    if (!z.told && c.x >= z.x0 - c.vx) {
      z.told = true;
      emit(world, 'gust', { kind: z.kind, x0: z.x0, x1: z.x1 });
    }
  }
}

