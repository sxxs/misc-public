// Small helpers shared by the sim modules.
import { STARS_PER_BOX } from '../shared/balance.js';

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

export const HAZARDS = new Set(['post', 'drop', 'pulse', 'welle', 'kugel', 'haenger']);

// Modifiers double or halve what she earns; halves are carried over to the next star.
export function addStars(world, n) {
  const sum = n * world.starMul + world.starCarry, whole = Math.floor(sum);
  world.starCarry = sum - whole;
  world.stars += whole;
  return whole;
}

// Every hundred stars she picks up (bonuses and multipliers do not count) make a box to hide in.
export function collectedStars(world, n) {
  world.boxStars += n;
  if (world.boxStars < STARS_PER_BOX) return;
  world.boxStars -= STARS_PER_BOX;
  const c = world.cat, waiting = c.box;
  if (waiting) world.boxWaiting = true;                     // she wears one already: keep it for later
  else c.box = true;
  emit(world, 'starBox', { x: c.x, y: c.y, waiting, stored: false });
}

export function addLives(world, n) {
  const before = world.lives;
  world.lives = Math.min(world.maxLives, world.lives + n);
  return world.lives - before;
}

export function setMood(world, mood, secs) { world.cat.mood = mood; world.cat.moodT = secs; }

// Height of a platform under x. Only the ribbons of light are not flat: they rise or fall by `rise` and wave.
export function surfaceY(p, x) {
  if (p.rise === undefined) return p.y;
  const u = Math.max(0, Math.min(1, (x - p.x) / p.w));
  return p.y + p.rise * u + p.amp * Math.sin(Math.PI * p.waves * u);
}
