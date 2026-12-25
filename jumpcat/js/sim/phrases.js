// Hangers and the phrases built with them: stay down, hop short, jump late, do not hop on landing.
// A hanger is an entity like a bird: x its middle, y its LOWER edge, h upwards.
import { PHYS as P } from '../shared/const.js';
import { HANGER, MIX, postFree, freeBefore, freeAfter } from '../shared/balance.js';
import { rnd, int, pick } from '../shared/rng.js';
import { postHazard } from './generator.js';

export const pre = (B) => freeBefore(B.d, B.m, B.door, polar(B)) * B.v;          // free run before a hazard on its platform
export const post = (B) => freeAfter(B.d, B.m, B.door, polar(B)) * B.v;         // and behind it

// Is a cat with her feet at (x, y) inside it?
export const hangerHit = (e, x, y) => x + P.halfW >= e.x - e.w / 2 + P.hazInset && x - P.halfW <= e.x + e.w / 2 - P.hazInset
  && y > e.y - e.h + P.hazInset && y - P.catH < e.y;
export const hitsHanger = (points, e) => points.some((q) => hangerHit(e, q.x, q.y));

const polar = (B) => B.ctx.weather === 'polar' || B.ctx.weather2 === 'polar' || B.mods.includes('leicht');

function hanger(B, p, x, w, low, phrase) {
  const up = low ? HANGER.low : HANGER.high + (polar(B) ? HANGER.polar : 0);
  return B.ent('haenger', x, p.y - up, w, HANGER.top - up, { platId: p.id, low, py: p.y, phrase, skin: int(B.r, 0, 3) });
}

// One phrase: how wide its platform has to be, how many hazards it is, and where the parts go.
const PHRASES = {
  duck(B) {                                   // a long low one: stay on the ground
    const w = int(B.r, 90, 130);
    return { w: pre(B) + w + post(B), n: 1, put(p, id) { hanger(B, p, p.x + pre(B) + w / 2, w, true, id); } };
  },
  hop(B) {                                    // a candle under a high one: a short hop
    const w = int(B.r, 40, 70), at = pre(B) + 40;
    return { w: at + 40 + post(B), n: 2, put(p, id) {
      hanger(B, p, p.x + at, w, false, id);
      postHazard(B, p.x + at, p, { rule: 'pp', phrase: id });
    } };
  },
  postLow(B) {                                // over the candle, and then down again
    const w = int(B.r, 40, 90), at = pre(B) + 13, next = at + 0.95 * B.v;
    return { w: next + w + post(B), n: 2, put(p, id) {
      postHazard(B, p.x + at, p, { rule: 'pp', phrase: id });
      hanger(B, p, p.x + next + w / 2, w, true, id);
    } };
  },
  late(B) {                                   // low right up to near the end: jump late
    const w = int(B.r, 40, 90), tail = 0.26 * B.v + 12;
    return { w: pre(B) + w + tail, n: 1, late: true, put(p, id) { hanger(B, p, p.x + p.w - tail - w / 2, w, true, id); } };
  },
  landLow(B) {                                // low behind the landing: do not hop
    const w = int(B.r, 40, 90), at = 0.7 * B.v;
    return { w: at + w + post(B), n: 1, put(p, id) { hanger(B, p, p.x + at + w / 2, w, true, id); } };
  },
};

// Should the next hazard platform be a phrase? Returns its plan or null.
export function planPhrase(B, used) {
  if (B.lvl < HANGER.from || B.ctx.noHanger) return null;
  const first = B.lvl === HANGER.from && !B.hangers;      // the first door that may have them shows one
  const often = (B.shape.phrase ?? (B.lvl >= 11 ? B.m.phraseLate : B.m.phrase)) + (B.door > 24 ? 0.08 : 0.3) * B.mods.filter((m) => m === 'tief').length
    + (MIX[B.chapter].phrase ?? 0) + (B.lead === 'phrase' ? 0.35 : 0);
  if (!first && rnd(B.r) >= often) return null;
  const plan = PHRASES[pick(B.r, postFree(B.door) ? ['duck', 'late', 'landLow'] : ['duck', 'hop', 'postLow', 'late', 'landLow'])](B);
  if (B.hazLeft < plan.n || used + plan.w > (B.secs + 0.5) * B.v) return null;
  return plan;
}

export function placePhrase(B, p, plan) {
  B.hangers = (B.hangers || 0) + 1;
  plan.put(p, B.hangers);
  B.hazLeft -= plan.n;
  p.hazard = true;
  p.hanger = true;
}

// On a free, long enough platform one may simply hang there: no work for someone who stays down.
export function idleHanger(B, p) {
  if (B.lvl < HANGER.from || B.ctx.noHanger || p.kind !== 'solid' || p.busy || p.hazard || B.afterTail) return;
  const w = int(B.r, 80, 130), x = p.x + pre(B) + w / 2;
  if (x + w / 2 + post(B) > p.x + p.w || B.entities.some((e) => e.platId === p.id && e.type !== 'star')) return;
  hanger(B, p, x, w, true, (B.hangers = (B.hangers || 0) + 1));
  p.hanger = true;
}

// Nothing good may lure her up into a hanger: stars and birds near one are taken away again,
// and the goal of the challenge shrinks with them.
export function pruneLures(B, id, result) {
  const hang = B.entities.filter((e) => e.type === 'haenger');
  if (!hang.length) return result;
  const lure = (s) => hang.some((h) => Math.abs(s.x - h.x) < h.w / 2 + 0.25 * B.v && s.y < h.py - 30 && s.y > h.py - HANGER.top - 20);
  const birds = B.entities.filter((e) => e.type === 'vogel').length;
  B.entities = B.entities.filter((e) => !((e.type === 'star' || e.type === 'vogel') && lure(e)));
  if (id === 'bogen') {
    const total = B.entities.filter((e) => e.goal && e.type === 'star').length;
    return { ...result, total, goal: Math.ceil(0.7 * total) };
  }
  if (id === 'punkt') {
    const dot = B.entities.find((e) => e.type === 'punkt');
    dot.stars = dot.stars.filter((s) => !lure(s));
    B.hidden = dot.stars.reduce((s, e) => s + e.value, 0);
    return { ...result, total: dot.stars.length, goal: Math.ceil(0.65 * dot.stars.length) };
  }
  if (id === 'vogel') {
    const total = result.total - (birds - B.entities.filter((e) => e.type === 'vogel').length);
    return { ...result, total, goal: Math.min(result.goal, total) };
  }
  return result;
}
