// Normative jump physics. The generator and the game both go through airStep().
import { DT, PHYS as P } from '../shared/const.js';

export function airStep(b, held, gm = 1) {               // b: { y, vy, bounced? }
  const g = b.vy < 0 ? ((held || b.bounced) ? P.gHold : P.gCut) : P.gFall;
  b.vy = Math.min(P.term, b.vy + g * gm * DT);
  b.y += b.vy * DT;
}

// Airtime until the feet pass height dy (down positive) while falling. 0 = height not reached.
const memo = new Map();
export function airtime(dy, { hold = 1, dbl = false, vy0 = P.jump, gm = 1, bounced = false } = {}) {
  const key = `${dy}|${hold}|${dbl}|${vy0}|${gm}|${bounced}`;
  let r = memo.get(key);
  if (r !== undefined) return r;
  const b = { y: 0, vy: -vy0, bounced };
  let t = 0, top = 0, used = !dbl;
  r = 0;
  while (t < 4) {
    airStep(b, t < hold, gm); t += DT; top = Math.min(top, b.y);
    if (!used && b.vy >= 120) { b.vy = -P.dbl; b.bounced = false; used = true; }
    if (used && b.vy > 0 && b.y >= dy) { r = top <= dy ? t : 0; break; }
  }
  if (memo.size > 20000) memo.clear();
  memo.set(key, r);
  return r;
}

// Distance travelled until the feet pass height dy while falling. 0 = height not reached.
export function reach(v, dy, opts = {}) {
  return v * (opts.vx ?? 1) * airtime(dy, opts);
}

// Positions every 0.11 s along a jump (relative to take-off), ending once she is below the start again.
export function trajectory(v, { hold = 1, dblAt = null, gm = 1 } = {}) {
  const out = [];
  const b = { y: 0, vy: -P.jump };
  let t = 0, next = 0.11, dbl = false;
  while (t < 2.5) {
    airStep(b, t < hold, gm); t += DT;
    if (!dbl && dblAt !== null && t >= dblAt) { b.vy = -P.dbl; dbl = true; }
    if (t + 1e-9 >= next) { out.push({ x: v * t, y: b.y }); next += 0.11; }
    if (b.vy > 0 && b.y >= 0 && (dblAt === null || dbl)) break;
  }
  return out;
}
