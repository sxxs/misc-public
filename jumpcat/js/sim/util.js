// Small helpers shared by the sim modules.
import { MAX_LIVES } from '../shared/const.js';
export const emit = (world, type, data = {}) => { world.events.push({ type, ...data }); };

export function addEnt(world, type, x, y, w, h, extra = {}) {
  const e = { id: world.nextId++, type, x, y, w, h, state: 'idle', t: 0, skin: '', platId: 0, ...extra };
  world.entities.push(e);
  return e;
}

export function addPlat(world, x, y, w, kind = 'solid', extra = {}) {
  const p = { id: world.nextId++, x, y, baseY: y, w, kind, state: 'idle', t: 0, skin: world.nextId % 4, ice: false, bulb: 0, role: 'normal', door: world.door, ...extra };
  world.platforms.push(p);
  return p;
}

export const HAZARDS = new Set(['post', 'drop', 'pulse', 'welle', 'kugel']);

export function addStars(world, n) { world.stars += n; }

export function addLives(world, n) {
  const before = world.lives;
  world.lives = Math.min(MAX_LIVES, world.lives + n);
  return world.lives - before;
}

export function setMood(world, mood, secs) { world.cat.mood = mood; world.cat.moodT = secs; }
