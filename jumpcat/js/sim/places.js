// Which place a door is. In the calendar the door number; the daily run shuffles them by date; after
// Christmas places come back in a seeded order, never one of the last six.
import { SHAPES } from '../shared/balance.js';
import { hash, makeRng, pick } from '../shared/rng.js';
import { isBossDoor } from './weather.js';

const ALL = Object.keys(SHAPES).map(Number);
const cache = new Map();

export function placeFor(seed, door, daily) {
  if (isBossDoor(door)) return null;
  const key = `${seed}|${daily ? 1 : 0}`;
  let list = cache.get(key);
  if (!list) {
    if (cache.size > 64) cache.clear();
    list = [null];
    cache.set(key, list);
  }
  while (list.length <= door) {
    const d = list.length;
    if (isBossDoor(d)) { list.push(null); continue; }
    if (d < 25 && !daily) { list.push(d); continue; }
    const last = list.filter((p) => p !== null).slice(-6);
    const before = SHAPES[last[last.length - 1]];
    // the daily run visits every place of the calendar once
    const used = d < 25 ? list : last;
    let fit = ALL.filter((p) => !used.includes(p) && SHAPES[p] !== before);
    if (!fit.length) fit = ALL.filter((p) => !last.includes(p));
    list.push(pick(makeRng(hash(seed, d, 'place')), fit));
  }
  return list[door];
}
