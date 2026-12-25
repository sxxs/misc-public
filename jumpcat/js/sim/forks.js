// Forks: at a few doors she chooses between two paths, each with a price and a gain for the rest of the run.
import { MODS, FORK, MODES } from '../shared/balance.js';
import { hash, makeRng, shuffle, pick } from '../shared/rng.js';
import { emit, addLives } from './util.js';
import { isBossDoor } from './weather.js';

export function isForkDoor(world, door) {
  if (isBossDoor(door)) return false;
  if (world.daily && door < FORK.from) return FORK.daily.includes(door);
  if (door < FORK.from) return false;
  let n = 0;
  for (let d = FORK.from; d < door; d++) if (!isBossDoor(d)) n++;
  return n % FORK.every === 0;
}

// Seeded pair: one gives lives, the other something else; nothing from the last fork comes straight back,
// and nothing that would do nothing right now (lives when she has all she can carry). null: nothing left to offer.
export function offer(world, door) {
  const r = makeRng(hash(world.seed, door, 'fork'));
  // in today's run the offer must not depend on how she is doing
  const full = !world.daily && world.lives >= Math.max(world.baseLives, MODES[world.mode].forkLives);
  const useful = (id) => {
    const m = MODS[id];
    if (id === 'ruhe') return world.naps < FORK.naps && door > world.ruheUntil + FORK.napGap;   // a nap is rare
    if (world.mods.filter((x) => x === id).length >= m.max) return false;
    if (!world.daily && m.lives < 0 && world.lives + m.lives < 1) return false;
    if ((full && m.lives > 0) || world.mods.includes(m.not)) return false;
    return !(m.stars > 1 && world.starMul >= FORK.starCap);
  };
  let ids = Object.keys(MODS).filter((id) => useful(id) && !world.lastOffer.includes(id));
  // late in a long run little is left: the last offer may come back, and then there are no more forks
  if (ids.length < 2) ids = Object.keys(MODS).filter(useful);
  if (ids.length < 2) return null;
  const lives = ids.filter((id) => MODS[id].kind === 'lives'), other = ids.filter((id) => MODS[id].kind !== 'lives');
  const first = pick(r, lives.length ? lives : other);
  const rest = (other.length ? other : ids).filter((id) => id !== first && MODS[id].not !== first);
  const pair = shuffle(r, [first, pick(r, rest.length ? rest : ids.filter((id) => id !== first))]);
  return { top: pair[0], bottom: pair[1] };
}

export function take(world, id) {
  const m = MODS[id];
  world.lastOffer = [world.fork.top, world.fork.bottom];
  if (id === 'ruhe') {                                      // this door and the next ordinary ones
    let d = world.door;
    for (let n = 1; n < FORK.ruheDoors; n++) do d++; while (isBossDoor(d));
    world.ruheUntil = d;
    world.naps += 1;
  } else world.mods.push(id);
  if (m.lives > 0) {
    // a life won at a fork may go above the usual cap of the mode
    world.maxLives = Math.max(world.maxLives, Math.min(MODES[world.mode].forkLives, world.lives + m.lives));
    addLives(world, m.lives);
  }
  if (m.lives < 0) world.lives = Math.max(1, world.lives + m.lives);
  setStarMul(world);
  emit(world, 'fork', { step: 'taken', id });
}

export function setStarMul(world) {
  let mul = 1;
  for (const id of world.mods) mul *= MODS[id].stars ?? 1;
  if (world.door <= world.ruheUntil) mul *= MODS.ruhe.stars;
  world.starMul = Math.min(FORK.starCap, mul);
}
