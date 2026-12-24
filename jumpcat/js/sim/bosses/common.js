// What all five bosses share: talking to the outside, taking damage, winning.
import { REWARD, BOSS_LIVES, MODES } from '../../shared/balance.js';
import { emit, addStars, addLives, setMood, HAZARDS } from '../util.js';

export const say = (world, step) => emit(world, 'boss', { id: world.boss.id, step, x: world.cat.x + world.boss.x, y: world.boss.y });
export const go = (b, state) => { b.state = state; b.t = 0; };
export const pattern = (b) => Math.min(3, b.phase + b.tier);

export function miss(world) {
  world.boss.misses += 1;
  say(world, 'miss');
}

export function damage(world) {
  const b = world.boss;
  b.hp = Math.max(0, b.hp - 1);
  b.misses = 0;
  b.since = 0;
  say(world, 'hit');
  if (b.hp > 0) { b.phase = 4 - b.hp; say(world, 'phase'); }
  return b.hp <= 0;
}

export function clearArena(world) {
  for (const e of world.entities) if (HAZARDS.has(e.type) || e.type === 'berg' || e.type === 'kabel') e.state = 'gone';
}

export function win(world) {
  go(world.boss, 'done');
  world.phase = 'run';
  addStars(world, REWARD.boss);
  // no spares in the endless part; on the street only for a fight without a scratch
  if (world.door <= 24 && (world.boss.clean || !MODES[world.mode].cleanBossOnly)) addLives(world, BOSS_LIVES);
  setMood(world, 'smug', 1.2);
  say(world, 'done');
}

export function startEnd(world) {
  go(world.boss, 'end');
  clearArena(world);
  say(world, 'end');
}

// Intro and end are the same for every boss that has them. Returns true while one of them runs.
export function frame(world, dt, first) {
  const b = world.boss;
  b.t += dt;
  if (b.state === 'intro') {
    if (b.t >= 1.8) { go(b, first); say(world, 'fight'); }
    return true;
  }
  if (b.state === 'end') {
    if (b.t >= 2.5) win(world);
    return true;
  }
  return b.state === 'done';
}
