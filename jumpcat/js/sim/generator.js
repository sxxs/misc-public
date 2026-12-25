// Door plans: one platform chain plus placers. No DOM, deterministic per (seed, door).
import { DT, PHYS as P, BOSS_DOORS, chapterOf } from '../shared/const.js';
import { ROW, MIX, LEADS, FROM, postFree, RUN, secsOf, THRESH_SECS, WEATHER, CHALLENGE, Y_RANGE, gapMin, gapVar, shareOf, widthOf, widthVar, dyOf,
  hazardsOf, hardOf, capDelay, CAP_REST, MODES,
  pairOf, stackOf, stackShareOf, preOf, SHAPES, SHAPE, FORK, ENDLESS, squeezeOf, freeBefore, freeAfter } from '../shared/balance.js';
import { hash, makeRng, rnd, range, int, pick, shuffle } from '../shared/rng.js';
import { T } from '../shared/texts.js';
import { airStep, reach } from './physics.js';
import { pre, post, idleHanger, planPhrase, placePhrase, pruneLures, hitsHanger } from './phrases.js';
import { BUILDERS, buildPlain } from './challenges.js';
import { buildSky } from './sky.js';
export { BUILDERS };
import { buildBaum, BAUM_SPEED } from './baum-plan.js';
export { BAUM_SPEED };
import { HAZARDS } from './util.js';
import { fogSecs } from './weather.js';

const TAP = 0.07, BOUNCE_W = 120, CLUSTER = 24, FLOAT_SECS = 0.09;     // CLUSTER: from one bauble of a bunch to the next
export const SHARE_CAP = 0.76;
export const WAVE_WAKE = 1.6;          // s of running: a waiting wave starts to roll at this distance
// how far a wave rolls before she meets it
const waveDrift = (v) => 60 * WAVE_WAKE * v / (v + 60);

const has = (ctx, id) => ctx.weather === id || ctx.weather2 === id;

// ---------------------------------------------------------------- builder state

function newBuilder(ctx, attempt) {
  const r = makeRng(hash(ctx.seed, ctx.door, 'plan', attempt));
  const chapter = chapterOf(ctx.door);
  const lvl = ctx.lvl ?? ctx.door;                          // the level it is built at (today's run climbs faster)
  const secs = secsOf(ctx.door, ctx.daily) + (MODES[ctx.mode].secs);
  const share = [ctx.weather, ctx.weather2].reduce((s, w) => s * (w ? WEATHER[w].share : 1), 1);
  const B = {
    ctx, r, m: MODES[ctx.mode], v: ctx.speed, d: ctx.d, door: ctx.door, lvl, secs, heat: ctx.heat, hard: hardOf(lvl, ctx.heat), chapter, share, runs: 0,
    lead: chapter === 6 ? LEADS[(ctx.door + hash(ctx.seed, 0, 'lead')) % LEADS.length] : null,
    platforms: [], entities: [], zones: [], gaps: [], nextId: 1,
    last: null, hazLeft: 0, hazTotal: 0, puffGap: false, gusts: new Map(), gapIndex: 0, afterTail: false,
    features: [], featureRate: 0, stars: 0, group: 0,
    shape: SHAPE[SHAPES[ctx.place]] || SHAPE.rolling, mods: ctx.mods, free: 0,
  };
  B.ent = (type, x, y, w, h, extra = {}) => {
    const e = { id: B.nextId++, type, x, y, w, h, state: 'idle', t: 0, skin: '', platId: 0, ...extra };
    B.entities.push(e);
    return e;
  };
  B.put = (x, y, w, kind, extra = {}) => {
    const p = { id: B.nextId++, x, y, baseY: y, w, kind, state: 'idle', t: 0, skin: int(r, 0, 3), ice: false, bulb: 0, role: 'normal', door: ctx.door, ...extra };
    B.platforms.push(p);
    return p;
  };
  return B;
}

// ---------------------------------------------------------------- chain

export function newY(B, up = true) {
  const amp = dyOf(B.d);
  let y = Math.round(B.last.y + range(B.r, up ? -amp : 0, amp));
  if (B.last.kind === 'bounce') y = Math.max(y, B.last.y - 40);
  return Math.max(Y_RANGE[0], Math.min(Y_RANGE[1], y));
}

export const widthFor = (B) => B.v * widthOf(B.d) * range(B.r, widthVar[0], widthVar[1]);
const times = (B, id) => B.mods.filter((m) => m === id).length;
const endless = (B) => Math.max(0, B.door - 24);

// Height of the next free platform, after the shape of the place.
function shapeY(B) {
  const y = B.last.y, step = 38 + int(B.r, 0, 8);
  switch (B.shape.y) {
    case 'flat': return Math.max(Y_RANGE[0] + 110, Math.min(0, y));
    case 'up': return y - step < Y_RANGE[0] ? Y_RANGE[1] : y - step;
    case 'down': return y + step > Y_RANGE[1] ? Y_RANGE[0] + 30 : y + step;
    case 'zigzag': return y > -50 ? -95 : 0;
    default: return newY(B);
  }
}

// A second floor above a quiet platform: stars for who jumps up, the easy way stays below.
function deck(B, p) {
  const x = p.x + 0.35 * B.v, w = Math.min(p.w - 1.3 * B.v, 2.2 * B.v);
  if (w < 0.6 * B.v) return;
  line(B, B.put(x, p.y - 104, w, 'solid', { role: 'deck' }), 5);
}

// Append the next platform of the chain; the gap follows from the kind of the one before.
export function addNext(B, { kind = 'solid', w, y = newY(B), noGap = false, gapScale = 1 } = {}) {
  const prev = B.last, r = B.r, v = B.v;
  if (kind === 'bounce') y = Math.max(y, prev.y - 40);          // an awning far above her is too easy to overshoot
  const dy = y - prev.y;
  const gust = prev.kind !== 'bounce' && !noGap ? B.gusts.get(B.gapIndex) : null;
  const vSlow = gust === 'head' ? v * P.headV : v;
  let gap = 0, max = 0, limit = 0;
  if (!noGap) {
    if (prev.kind === 'bounce') {
      max = limit = reach(vSlow, dy, { dbl: false, vy0: P.bounce, bounced: true });
      gap = Math.max(24, max - BOUNCE_W - 10);
    } else {
      max = reach(vSlow, prev.kind === 'branch' ? dy - 24 : dy, { dbl: true });
      limit = Math.min(SHARE_CAP, shareOf(B.d)) * max;
      const narrow = has(B.ctx, 'nebel');
      const g = max * shareOf(B.d) * B.share * gapScale * range(r, narrow ? 0.9 : gapVar[0], gapVar[1]);
      gap = Math.min(limit, Math.max(gapMin, g));
      // in fog the other side shows up in time
      if (narrow) gap = Math.min(gap, Math.max(gapMin, (fogSecs(v) - 0.25) * v));
      // an awning is a narrow target: never one that needs the second jump
      if (kind === 'bounce') gap = Math.min(gap, Math.max(gapMin, 0.85 * reach(vSlow, dy, { hold: 1 })));
    }
  }
  let x = prev.x + prev.w + gap;
  if (prev.kind === 'cap' && !noGap) {
    // the gap counts from where she has to jump off, well before the cap gives way
    const from = prev.x + prev.jo;
    x = from + gap;
    if (prev.x + prev.w + 10 - from <= limit) x = Math.max(x, prev.x + prev.w + 10);
  }
  let width = w ?? widthFor(B);
  if (kind === 'cap') width = v * (capDelay(B.lvl) * B.m.capMul + CAP_REST);
  if (kind === 'bounce') width = BOUNCE_W;
  if (prev.kind === 'bounce') width = Math.max(width, 1.1 * v + BOUNCE_W);
  if (B.afterTail || prev.sled) width = Math.max(width, (prev.sled ? 1.5 : 1.0) * v);
  const p = B.put(x, y, width, kind);
  if (kind === 'cap') Object.assign(p, { jo: v * (0.1 + 0.75 * capDelay(B.lvl) * B.m.capMul), crack: 0, lvl: B.lvl });   // jo: where she should be gone
  if (!noGap) {
    B.gaps.push({ from: prev.id, to: p.id, gap: x - (prev.kind === 'cap' ? prev.x + prev.jo : prev.x + prev.w), dy, max, prev, next: p });
    if (gust) B.zones.push({ x0: prev.x + prev.w - 60, x1: x + 60, kind: gust });
    B.afterTail = gust === 'tail';
    B.gapIndex++;
  }
  B.last = p;
  return p;
}

export const filled = (B) => B.last.x + B.last.w - B.startX >= B.secs * B.v;

// Kind of the next free platform: chapter features mixed into solid ground.
function featureKind(B, i) {
  if (B.last.kind === 'bounce') return 'solid';
  if (times(B, 'broesel') && rnd(B.r) < 0.35 * times(B, 'broesel')) return 'cap';
  if (B.shape.feature && rnd(B.r) < B.shape.rate) return B.shape.feature;
  const f = B.features.filter((k) => k !== 'puff');
  if (!f.length || (B.featureRate >= 1 ? i < 2 : rnd(B.r) >= B.featureRate)) return 'solid';
  return pick(B.r, f);
}

// Fill the door with ordinary platforms; hazards and features are spread over them.
export function fill(B, { minSecs = 0, widthMul = 1, onPlatform = null } = {}) {
  let i = 0, guard = 0, short = false;
  // after a hanger at the end of a platform the gap is short: she has to jump late, not far
  const S = B.shape;
  const behind = (kind, w) => {
    const gapScale = S.gap ?? 1;
    return addNext(B, short ? { kind, w, gapScale: 0.4, y: Math.max(newY(B), B.last.y - 20) } : { kind, w, gapScale, y: shapeY(B) });
  };
  while ((!filled(B) || B.hazLeft > 0) && guard++ < 40) {
    const widest = Math.max(30, 14 * maxStack(B) + 6);             // the widest thing a hazard can be
    const hazardTime = pre(B) + post(B) + widest + 4;
    const left = Math.max(0, B.secs * B.v - (B.last.x + B.last.w - B.startX));
    const rest = Math.ceil(left / (hazardTime + 0.4 * B.v));
    const safeStart = B.last.kind !== 'bounce' && !B.afterTail && !B.last.sled;
    // a door with a long special section keeps fewer hazards rather than running too long
    const used = B.last.x + B.last.w - B.startX + 0.6 * B.v;   // with the gap before it
    const limit = (B.secs + 0.5) * B.v;
    if (used + hazardTime > limit) B.hazLeft = 0;
    // a crumbling run: cap after cap, no stopping
    if (B.runs > 0 && i > 0 && safeStart && B.last.kind === 'solid' && used + RUN * (capDelay(B.lvl) + CAP_REST + 0.5) * B.v < limit) {
      // neither wind nor updraft in the middle of it
      for (let k = 0; k <= RUN; k++) B.gusts.delete(B.gapIndex + k);
      for (let k = 0; k < RUN; k++) { const c = behind('cap'); line(B, c, 2); c.busy = true; c.hanger = true; }
      behind('solid', Math.max(widthFor(B), B.v)).hanger = true;
      B.runs--;
      i++;
      continue;
    }
    // some shapes keep a few platforms quiet, as long as the hazards still fit in
    const quiet = S.free && B.free < S.free && used + (B.hazLeft + 1) * hazardTime < limit;
    const hazard = B.hazLeft > 0 && safeStart && !quiet && (i > 0 || B.hazLeft >= rest);
    B.free = hazard ? 0 : B.free + 1;
    // never shorter than one can take off from again
    let w = Math.max((S.even ? B.v * widthOf(B.d) : widthFor(B)) * widthMul * (S.w ?? 1) * B.m.width, minSecs * B.v, 0.75 * B.v);
    let kind = 'solid', count = 1;
    const phrase = hazard ? planPhrase(B, used) : null;
    if (phrase) w = Math.max(phrase.w, minSecs * B.v);
    else if (hazard) {
      const more = (n) => hazardTime + (n - 1) * (B.m.pairSpace * B.v + widest + 4);
      const fits = (n) => B.hazLeft >= n && used + more(n) <= limit;
      if (fits(2) && rnd(B.r) < pairOf(B.hard) + (B.lvl > 5 ? B.m.pair : 0) + ENDLESS.pair * endless(B)) count = 2;
      if (count === 2 && fits(3) && rnd(B.r) < B.m.triple) count = 3;
      w = Math.max(w, more(count));
    } else kind = featureKind(B, i);
    const p = behind(kind, w);
    short = !!phrase?.late;
    if (phrase) placePhrase(B, p, phrase);
    else if (hazard) placeHazard(B, p, count);
    else {
      if (onPlatform) onPlatform(p, i);
      if (S.deck && kind === 'solid' && !p.busy) { deck(B, p); p.hanger = true; }
      else idleHanger(B, p);
    }
    i++;
  }
  // the next door starts flush with a plain platform
  if (short || B.last.kind !== 'solid') behind('solid', Math.max(widthFor(B), B.v));
}

// ---------------------------------------------------------------- placers

export function star(B, x, y, extra = {}) {
  const value = has(B.ctx, 'polar') || B.ctx.eggs.nacht ? 2 : 1;
  B.stars++;
  return B.ent('star', x, y, 24, 24, { value, group: B.group, ...extra });
}

// Positions along the easiest jump that crosses the gap.
export function jumpPath(B, g) {
  const v = B.v, { prev, next } = g;
  const dy = next.y - prev.y;
  const bounce = prev.kind === 'bounce';
  const lead = bounce ? BOUNCE_W / 2 : Math.min(30 + 0.06 * v, 0.4 * prev.w);
  const edge = prev.kind === 'cap' ? prev.x + prev.jo : prev.x + prev.w;
  const x0 = bounce ? prev.x + BOUNCE_W / 2 : edge - lead;
  const need = next.x - x0 + 30;
  let hold = 0.5, dblAt = null;
  if (!bounce) {
    for (const h of [TAP, 0.16, 0.5]) if (reach(v, dy, { hold: h }) > need) { hold = h; break; }
    if (reach(v, dy, { hold: 0.5 }) < need - 40) dblAt = 0.4;
  }
  const b = { y: prev.y, vy: -(bounce ? P.bounce : P.jump), bounced: bounce };
  const pts = [];
  let t = 0, dbl = false;
  while (t < 2.5) {
    airStep(b, t < hold); t += DT;
    if (dblAt !== null && !dbl && t >= dblAt) { b.vy = -P.dbl; dbl = true; }
    pts.push({ x: x0 + v * t, y: b.y });
    if (b.vy > 0 && b.y >= next.y && (dblAt === null || dbl)) break;
  }
  pts.hard = bounce || dblAt !== null;            // flung up, or only with the second jump
  return pts;
}

export function arc(B, g, count = 0, extra = {}) {
  const pts = jumpPath(B, g);
  const n = count || ROW.n;
  B.group++;
  // wind, an awning or a double jump make her path hers: such a row is a bonus, it does not count for the whole door
  if (pts.hard || B.zones.some((z) => z.x0 < pts[pts.length - 1].x && z.x1 > pts[0].x)) extra = { ...extra, optional: true };
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.round((pts.length - 1) * (0.14 + 0.68 * i / (n - 1)))];
    out.push(star(B, p.x, p.y - 6, extra));
  }
  return out;
}

export function line(B, p, n = ROW.n, extra = {}) {
  n = Math.max(1, Math.min(n, Math.floor((p.w - 60) / 34) + 1));
  B.group++;
  const x0 = p.x + (p.w - (n - 1) * 34) / 2;
  // on a platform that crumbles she may well sail over them: they do not count for the whole door
  for (let i = 0; i < n; i++) star(B, x0 + i * 34, p.y - 10, p.kind === 'cap' ? { ...extra, optional: true } : extra);
}

// Frost: little star pictures (house, fish, mouse, tree, star), low enough to run and hop through.
const FIGURES = [
  [[0, 0], [0, 40], [30, 66], [60, 40], [60, 0], [30, 20]],
  [[0, 10], [0, 54], [30, 32], [60, 56], [90, 32], [60, 8]],
  [[0, 0], [28, 16], [56, 32], [84, 16], [56, 0], [110, 40]],
  [[0, 0], [30, 20], [50, 64], [70, 20], [100, 0], [50, 30]],
  [[0, 40], [34, 44], [50, 72], [66, 44], [100, 40], [72, 8], [28, 8]],
];
export function figure(B, p) {
  const f = pick(B.r, FIGURES);
  B.group++;
  const x0 = p.x + Math.max(30, (p.w - 110) / 2);
  for (const [dx, dy] of f) star(B, x0 + dx, p.y - 10 - dy);
}

export function postHazard(B, x, p, extra = {}) {
  return B.ent('post', x, p.y, 26, 34, { platId: p.id, ...extra });
}
export function dropHazard(B, x, p, extra = {}) {
  return B.ent('drop', x, p.y - 190, 22, 34, { platId: p.id, state: 'hang', y0: p.y - 190, landY: p.y, ...extra });
}

// Widest candle stack. The seconds count her own width too: that matters at slow speeds.
export const maxStack = (B) => {
  const early = B.lvl <= 5;                                   // the first chapter stays gentle
  const cap = early ? B.m.earlyCap : Math.min(Math.max(B.m.stackCap, ENDLESS.stackCap), B.m.stackCap + ENDLESS.stack * endless(B));
  const secs = Math.min(cap, stackOf(B.lvl, B.heat) + 0.045 + (early ? 0 : B.m.stack));
  const light = has(B.ctx, 'polar') || B.mods.includes('leicht') ? FLOAT_SECS + (B.door > 24 ? 0.02 : 0) : 0;       // she stays up longer: wider rows
  return Math.max(0, Math.floor(((secs + light) * B.v - 24) / 14));
};

// Which kind the next obstacle is, by the weights of the chapter.
function kindFor(B, noPost = false) {
  const mix = MIX[B.chapter];
  const names = [], sum = [];
  let total = 0;
  for (const k of ['post', 'drop', 'pulse', 'welle', 'kugel']) {
    if (!mix[k] || B.lvl < (FROM[k] ?? 0) || (k === 'post' && (noPost || postFree(B.door)))) continue;
    let w = mix[k] + (B.lead === k ? 6 : 0);
    if (k === 'post') w = (w + 4 * times(B, 'kerzen')) * B.m.postShare / 0.45;
    names.push(k);
    sum.push(total += w);
  }
  if (!names.length) return 'kugel';
  const at = rnd(B.r) * total;
  return names[sum.findIndex((s) => at < s)];
}

// Make `e` an obstacle of this kind, met at x on platform p.
function shape(B, e, type, x, p) {
  const v = B.v, drift = (speed) => speed * WAVE_WAKE * v / (v + speed);     // how far it rolls before she meets it
  Object.assign(e, { type, x, y: p.y, w: 26, h: 34, state: 'idle', t: 0, skin: '', platId: p.id });
  delete e.n;
  if (type === 'drop') Object.assign(e, { w: 22, y: p.y - 190, y0: p.y - 190, landY: p.y, state: 'hang' });
  else if (type === 'welle') Object.assign(e, { x: x + drift(60), h: 30, meet: x, wake: true });
  else if (type === 'kugel') Object.assign(e, { x: x + drift(40), w: 28, h: 28, meet: x, wake: true, size: 's', vx: -40, state: 'roll', skin: 'christbaum' });
  else if (type === 'pulse') Object.assign(e, { w: 30, h: 60, state: 'off', t: range(B.r, 0, 1.2) });
  return e;
}

function oneHazard(B, p, lo, hi) {
  const type = kindFor(B);
  const most = maxStack(B);
  const n = type === 'post' && most > 1 && rnd(B.r) < stackShareOf(B.hard) ? int(B.r, Math.max(2, most - 1), most) : 0;
  const w = n ? 14 * n + 6 : type === 'kugel' ? 28 : type === 'drop' ? 22 : type === 'pulse' ? 30 : 26;
  // baubles and falling things like to come as a bunch: one obstacle, as wide as a candle row
  const room = Math.floor((hi - lo - w) / (CLUSTER - 2)) + 1;
  const full = Math.min(14 * most + 6, hi - lo);
  const many = Math.min(room, B.m.cluster, Math.floor((full - w) / (CLUSTER - 2)) + 1);
  const k = (type === 'drop' || type === 'kugel' || type === 'welle') && B.lvl > 5 && many > 1 && rnd(B.r) < (postFree(B.door) ? B.m.bunchFree ?? B.m.bunch : B.m.bunch) + ENDLESS.bunch * endless(B) ? int(B.r, Math.max(2, many - 1), many) : 1;
  const step = k > 1 ? Math.min(CLUSTER + 4, (full - w) / (k - 1)) : 0;       // stretched to the width of a candle row
  const span = w + (k - 1) * step;
  const x = range(B.r, lo + span / 2, Math.max(lo + span / 2, hi - span / 2));
  if (type === 'post') postHazard(B, x, p, n ? { rule: 'pp', w, n, skin: 'kerzen' } : { rule: 'pp' });
  else {
    let first = null;
    for (let i = 0; i < k; i++) {
      const at = x + (i - (k - 1) / 2) * step;
      const e = shape(B, B.ent(type, at, p.y, w, 34, { rule: 'pp' }), type, at, p);
      first ??= e;
      if (k > 1) { e.clu = first.id; e.off = at - x; }
    }
  }
  B.hazLeft--;
  return x + (span - w) / 2;
}

// Posts, single or in rows, are never most of a door: what is too many becomes something else.
function capPosts(B) {
  const all = B.entities.filter((e) => HAZARDS.has(e.type) && (!e.clu || e.clu === e.id));
  const posts = all.filter((e) => e.type === 'post');
  if (!posts.length) return;
  let cap = 0;
  if (!postFree(B.door)) {
    cap = B.door < 6 ? Math.max(1, Math.floor(0.7 * all.length))
      : Math.min(Math.floor(0.6 * all.length), Math.floor(all.length * B.m.postShare + rnd(B.r) * 0.6));
  }
  const list = shuffle(B.r, posts).sort((a, b) => !!a.phrase - !!b.phrase);
  for (const e of list.slice(0, Math.max(0, posts.length - cap))) {
    // the candle of a phrase simply goes; a hill on the sled can only become something that falls
    if (e.phrase) { B.entities.splice(B.entities.indexOf(e), 1); continue; }
    const p = B.platforms.find((q) => q.id === e.platId);
    const wide = e.w;
    shape(B, e, e.skin === 'huegel' ? 'drop' : kindFor(B, true), e.x, p);
    // a row becomes a bunch of the same width
    const k = Math.min(B.m.cluster, Math.floor((wide - e.w) / CLUSTER) + 1);
    if (k > 1 && e.type !== 'pulse' && !e.goal) {
      const mid = e.meet ?? e.x;
      for (let i = 0; i < k; i++) {
        const at = mid + (i - (k - 1) / 2) * CLUSTER;
        const o = i ? shape(B, B.ent(e.type, at, p.y, 26, 34, { rule: 'pp' }), e.type, at, p) : shape(B, e, e.type, at, p);
        o.clu = e.id; o.off = at - mid;
      }
    }
  }
}

export function placeHazard(B, p, count = 1) {
  let lo = p.x + pre(B);
  const hi = p.x + p.w - post(B);
  // several on one platform: the first close to the landing, each further one a jump later
  for (let k = count - 1; k >= 0 && B.hazLeft > 0; k--) {
    const x = oneHazard(B, p, lo, hi - k * (B.m.pairSpace * B.v + Math.max(30, 14 * maxStack(B) + 6) + 4));
    lo = Math.max(lo, x + B.m.pairSpace * B.v);
  }
  p.hazard = true;
}

export function bird(B, p, x = p.x + p.w / 2) {
  const e = B.ent('vogel', x, p.y - range(B.r, 74, 92), 20, 18, { platId: p.id });
  B.group++;
  star(B, x + 30, e.y);                                  // a star beside it: this is something to jump for
  return e;
}
export const cup = (B, p, x = p.x + p.w - 24) => B.ent('tasse', x, p.y, 18, 22, { platId: p.id, skin: int(B.r, 0, 3) });
export const heap = (B, p, x) => B.ent('haufen', x, p.y, 50, 16, { platId: p.id, n: 3 });

// Good things keep at least 0.6 s of running between themselves and anything that hurts.
export const clearOfHazards = (entities, x, y, v) => !entities.some((e) => HAZARDS.has(e.type)
  && Math.abs((e.type === 'drop' ? e.landY : e.type === 'haenger' ? e.py : e.y) - y) < 60 && Math.abs((e.meet ?? e.x) - x) - e.w / 2 - 15 < 0.6 * v);

const free = (B) => B.platforms.filter((p) => p.role === 'normal' && !p.hazard && p.kind === 'solid' && p.w >= 120 && !p.busy);

// Stars for a door without a challenge of its own for them: arcs on some gaps, lines on others.
function scatterStars(B) {
  const frost = has(B.ctx, 'frost');
  let figures = 0;
  for (const g of B.gaps) {
    if (B.stars >= 27) break;
    if (rnd(B.r) < 0.55) arc(B, g);
    else {
      const p = g.next;
      if (p.hazard || p.busy || p.kind === 'bounce' || p.kind === 'karton' || p.kind === 'sled') arc(B, g);
      else if (frost && figures < 2 && p.w >= 150) { figure(B, p); figures++; }
      else line(B, p);
    }
  }
  for (const g of B.gaps) if (B.stars < 22 && !B.entities.some((e) => e.type === 'star' && e.x > g.prev.x + g.prev.w - 80 && e.x < g.next.x + 20)) arc(B, g);
  for (const p of free(B)) if (B.stars < 20) line(B, p);
}

function extras(B) {
  const ctx = B.ctx, r = B.r;
  // up there nothing of the floor below can be had: an item waits before the stair
  const early = (p) => !B.sky || p.x + p.w <= B.sky.x0;
  const spots = shuffle(r, free(B));
  const spot = (i) => spots[i % spots.length];
  let n = 0;
  if (!spots.length) return;
  if (has(ctx, 'schnee')) {
    const k = int(r, 4, 6);
    for (let i = 0; i < k; i++) { const p = spot(n++); heap(B, p, p.x + p.w * range(r, 0.33, 0.66)); }
  }
  if (has(ctx, 'niesel')) {
    for (let i = 0; i < 3; i++) { const p = spot(n++); B.ent('schirm', p.x + p.w * range(r, 0.35, 0.65), p.y, 120, 90, { platId: p.id }); }
  }
  if (ctx.item) {
    // at running height, so that running through collects it, and never right beside a hazard
    let done = false;
    const all = shuffle(r, B.platforms.filter((p) => p.role === 'normal' && p.kind === 'solid' && p.w >= 90));
    for (const p of [...spots, ...all].filter(early)) {
      for (const u of [0.5, 0.3, 0.7, 0.2, 0.8]) {
        const x = p.x + p.w * u;
        if (done || !clearOfHazards(B.entities, x, p.y, B.v)) continue;
        B.ent(ctx.item, x, p.y - 10, 30, 30, { platId: p.id });
        done = true;
      }
    }
  }
}

function puffs(B) {
  if (!B.features.includes('puff')) return;
  let k = 0;
  for (const g of B.gaps) {
    if (g.prev.hanger || g.next.hanger) continue;               // no updraft near something hanging
    if (B.sky && g.next.x > B.sky.x0 - B.v && g.prev.x < B.sky.up + 4 * B.v) continue;   // nor under the stair
    if (rnd(B.r) >= (B.featureRate >= 1 && k === 0 ? 1 : 0.4)) continue;
    const x = (g.prev.x + g.prev.w + g.next.x) / 2;
    const y = Math.max(g.prev.y, g.next.y) + 40;
    B.ent('puff', x, y, 60, 240);
    B.group++;
    for (let i = -2; i <= 2; i++) star(B, x + i * 34, g.prev.y - 176);
    k++;
  }
}

function weatherTouches(B) {
  const ctx = B.ctx, r = B.r;
  if (times(B, 'glatt') || B.shape.ice) {
    // not under a candle row: the extra pace would make the jump over it impossible
    const rows = new Set(B.entities.filter((e) => e.skin === 'kerzen').map((e) => e.platId));
    for (const p of B.platforms) if (p.kind === 'solid' && p.role === 'normal' && !rows.has(p.id)) p.ice = true;
  }
  if (has(ctx, 'eis')) {
    const list = shuffle(r, B.platforms.filter((p) => p.kind !== 'bounce' && p.kind !== 'karton' && !['threshold', 'stair', 'sky', 'down'].includes(p.role)));
    const rows = new Set(B.entities.filter((e) => e.skin === 'kerzen' && e.n > 4).map((e) => e.platId));
    list.slice(0, Math.round(list.length * 0.6)).forEach((p) => { p.ice = B.door <= 24 || !rows.has(p.id); });
  }
}

// ---------------------------------------------------------------- plan

export function bossFor(seed, door) {
  if (BOSS_DOORS[door]) return BOSS_DOORS[door];
  if (door < 30 || door % 6 !== 0) return null;
  const four = ['detlef', 'gans', 'nuss', 'saugi'];
  let prev = null, id = null;
  for (let d = 30; d <= door; d += 6) {
    const r = makeRng(hash(seed, d, 'boss'));
    id = pick(r, four.filter((b) => b !== prev));
    prev = id;
  }
  return id;
}

function threshold(B) {
  const ctx = B.ctx;
  const p = B.put(ctx.x, ctx.y, THRESH_SECS * B.v, 'solid', { role: 'threshold' });
  B.last = p;
  B.startX = p.x + p.w;
  return p;
}

function setup(B, featured) {
  const ctx = B.ctx, ch = B.chapter, r = B.r;
  const all = { 1: [B.lvl >= 3 ? 'cap' : null], 2: ['bounce'], 3: ['branch'], 4: ['puff', 'cap'], 5: ['cap'] };
  if (featured) {
    B.features = ch === 6 ? shuffle(r, ['cap', 'bounce', 'branch', 'puff']).slice(0, 2) : all[ch].filter(Boolean);
    B.featureRate = [1, 6, 11, 16, 21, 25].includes(B.door) ? 1 : 0.3;
  }
  if (featured && (MIX[ch].runs || B.lead === 'runs')) B.runs = B.lead === 'runs' ? 2 : 1;
  if (has(ctx, 'sturm')) {
    const idx = shuffle(r, [1, 2, 3, 4, 5, 6]).slice(0, 3);
    for (const i of idx) B.gusts.set(i, rnd(r) < 0.5 ? 'head' : 'tail');
  }
}

function finish(B, challenge) {
  const xEnd = B.last.x + B.last.w;
  return {
    door: B.door, xStart: B.ctx.x, xEnd, squeeze: squeezeOf(B.door),
    cardText: B.boss ? T.boss[B.boss].card : T.challenge[challenge.id]?.card ?? '',
    platforms: B.platforms, entities: B.entities, zones: B.zones, challenge,
    boss: B.boss || null, ...(B.sky ? { sky: B.sky } : {}), mode: B.ctx.mode, taxi: !!B.ctx.taxi, weather: B.ctx.weather, weather2: B.ctx.weather2 || null,
    speed: B.v, d: B.d, stars: B.entities.reduce((s, e) => s + (e.type === 'star' && e.lane !== 'sky' ? e.value : 0), 0) + (B.hidden || 0),
    meta: { gaps: B.gaps.map((g) => ({ from: g.prev.id, to: g.next.id, gap: g.gap, dy: g.dy, max: g.max })) },
  };
}

// The first part of a fork door: flat and safe, with a ledge as the upper path. The course behind it is
// only built once she has chosen.
export function planFork(ctx) {
  const B = newBuilder({ mods: [], place: null, mode: 'stube', eggs: {}, weather: 'klar', ...ctx }, 'fork');
  const v = B.v, at = ctx.x + FORK.at * v;
  const floor = B.put(ctx.x, ctx.y, (FORK.at + FORK.after) * v, 'solid', { role: 'threshold' });
  B.put(at - 0.8 * v, ctx.y - FORK.deck, 1.2 * v, 'solid', { role: 'fork' });
  B.last = floor;
  const plan = finish(B, { ...NO_CHALLENGE });
  plan.xEnd = ctx.x + floor.w;
  plan.fork = { x: at, yTop: ctx.y - FORK.deck, yBottom: ctx.y };
  return plan;
}

// A long quiet floor with the robot vacuum on it. Riding it is optional.
function taxiStretch(B) {
  const v = B.v;
  const floor = addNext(B, { w: 8.5 * v });
  floor.busy = true;
  B.put(floor.x + 1.2 * v, floor.y - 26, 110, 'sled', { skin: 'saugi', role: 'taxi', end: floor.x + floor.w - 0.8 * v });
  // one row at sitting height, one that takes a hop; missing them never costs the combo
  for (const [dy, x0] of [[36, 3.4], [128, 5.0]]) {
    B.group++;
    for (let i = 0; i < 6; i++) star(B, floor.x + x0 * v + i * 40, floor.y - dy, { missed: true });
  }
  B.last = floor;
}

const NO_CHALLENGE = { id: null, mode: 'collect', goal: 0, total: 0, count: 0, state: 'open' };

function build(ctx, attempt) {
  const plain = attempt === 'plain';
  const B = newBuilder(ctx, attempt);
  threshold(B);
  const boss = ctx.boss !== undefined ? ctx.boss : bossFor(ctx.seed, ctx.door);
  if (boss) {
    B.boss = boss;
    if (boss === 'baum') buildBaum(B);
    else B.put(B.last.x + B.last.w, ctx.y, 800, 'solid', { role: 'arena' });
    B.last = B.platforms[B.platforms.length - 1];
    return finish(B, { ...NO_CHALLENGE });
  }
  if (plain) {
    const result = buildPlain(B);
    if (needsGround(ctx)) endOnGround(B);
    return finish(B, { id: null, count: 0, state: 'open', ...result });
  }
  const id = ctx.challenge;
  B.hazLeft = Math.max(0, hazardsOf(B.lvl, B.heat, B.ctx.mode) + 2 * times(B, 'kerzen') + Math.floor(ENDLESS.hazards * endless(B)) - (ctx.ruhe ? 3 : 0));
  setup(B, !!ctx.feature);
  if (ctx.taxi && !ctx.sky) taxiStretch(B);
  const result = ctx.sky ? buildSky(B) : BUILDERS[id](B);
  // boss arenas are flat ground at height 0, so the door before one ends there
  if (needsGround(ctx)) endOnGround(B);
  capPosts(B);
  if (id !== 'bogen' && id !== 'punkt' && !ctx.sky) scatterStars(B);      // a sky door lays its own
  puffs(B);
  extras(B);
  weatherTouches(B);
  const goal = pruneLures(B, id, result);
  for (const p of B.platforms) { delete p.hazard; delete p.busy; delete p.sled; delete p.hanger; }
  return finish(B, { id, count: 0, state: 'open', ...goal });
}

export function planDoor(ctx) {
  const c = { mode: 'stube', place: null, mods: [], ruhe: false, noHanger: false, weather: 'klar', weather2: null, eggs: {}, item: null, heat: 0, taxi: false, challenge: 'bogen', feature: true, ...ctx };
  if (c.challenge && !CHALLENGE[c.challenge]) c.challenge = 'bogen';
  for (let attempt = 0; attempt < 8; attempt++) {
    const plan = build(c, attempt);
    if (!checkPlan(plan).length) return plan;
  }
  const plan = build(c, 'plain');
  plan.fallback = true;
  return plan;
}

function needsGround(ctx) {
  const next = bossFor(ctx.seed, ctx.door + 1);
  return !!next && next !== 'baum';                // the tree starts at any height
}
function endOnGround(B) {
  if (B.last.y !== 0 || B.last.kind !== 'solid') addNext(B, { y: 0, w: 0.5 * B.v, gapScale: 0.5 });
}

// ---------------------------------------------------------------- check

const GOALS = new Set(['star', 'tasse', 'vogel', 'teig', 'gurke']);

export function checkPlan(plan) {
  const bad = [];
  const v = plan.speed, d = plan.d, m = MODES[plan.mode || 'stube'];
  const byId = new Map(plan.platforms.map((p) => [p.id, p]));
  for (const g of plan.meta.gaps) {
    const a = byId.get(g.from), b = byId.get(g.to);
    const edge = a.kind === 'cap' ? a.x + a.jo : a.x + a.w;
    const gap = b.x - edge, dy = b.y - a.y;
    const head = plan.zones.some((z) => z.kind === 'head' && z.x0 <= a.x + a.w && z.x1 >= b.x);
    const vs = head ? v * P.headV : v;
    const limit = a.kind === 'bounce'
      ? reach(vs, dy, { vy0: P.bounce, bounced: true })
      : Math.min(SHARE_CAP, shareOf(d)) * reach(vs, a.kind === 'branch' ? dy - 24 : dy, { dbl: true });
    if (!(gap <= limit + 0.01)) bad.push(`gap ${gap.toFixed(1)} > ${limit.toFixed(1)} after ${a.kind} ${a.id}`);
  }
  const haz = [];
  for (const e of plan.entities) {
    if (e.type === 'haenger') {
      for (const g of plan.meta.gaps) if (hitsHanger(jumpPath({ v }, { prev: byId.get(g.from), next: byId.get(g.to) }), e)) bad.push(`hanger ${e.id} above the arc after ${g.from}`);
      for (const o of plan.entities) {
        if (o === e || !HAZARDS.has(o.type) || (e.phrase && o.phrase === e.phrase)) continue;
        const oy = o.type === 'drop' ? o.landY : o.type === 'haenger' ? o.py : o.y;
        if (Math.abs((o.meet ?? o.x) - e.x) < e.w / 2 + o.w / 2 + 0.6 * v && Math.abs(oy - e.py) < 60) bad.push(`hanger ${e.id} crowds ${o.id}`);
      }
      continue;
    }
    if (!HAZARDS.has(e.type)) continue;
    haz.push(e);
    const p = byId.get(e.platId);
    if (!p) { bad.push(`hazard ${e.id} without platform`); continue; }
    const x = e.meet ?? e.x;                             // a rolling one counts where she meets it
    const left = x - e.w / 2 - p.x, right = p.x + p.w - x - e.w / 2;
    if (left < 40 || right < 40) bad.push(`hazard ${e.id} near a platform end`);
    if (e.rule === 'pp' && (left < freeBefore(d, m, plan.door, false) * v - 0.5 || right < freeAfter(d, m, plan.door, false) * v - 0.5)) bad.push(`hazard ${e.id} pre/post`);
  }
  // a bunch counts once, in its middle
  const at = (e) => (e.meet ?? e.x) - (e.off ?? 0);
  const single = haz.filter((e) => !e.clu || e.clu === e.id);
  single.sort((a, b) => at(a) - at(b));
  for (let i = 1; i < single.length; i++) if (at(single[i]) - at(single[i - 1]) < (m.pairSpace - 0.1) * v) bad.push(`hazards ${single[i - 1].id}/${single[i].id} too close`);
  if (plan.boss !== 'baum') for (const p of plan.platforms) if (p.role !== 'deck' && p.role !== 'stair' && p.role !== 'sky' && p.role !== 'down' && p.y < Y_RANGE[0] - 0.5 || p.y > Y_RANGE[1] + 0.5) bad.push(`platform ${p.id} y ${p.y}`);
  if (plan.challenge.id) {
    for (const e of plan.entities) {
      if (!GOALS.has(e.type)) continue;
      const ok = plan.platforms.some((p) => e.x >= p.x - 0.8 * v && e.x <= p.x + p.w + 0.8 * v && p.y - e.y <= 235 && e.y - p.y <= 90);
      if (!ok) bad.push(`${e.type} ${e.id} out of reach`);
    }
    const c = plan.challenge;
    if (c.mode === 'collect' && c.goal > c.total) bad.push(`goal ${c.goal} > total ${c.total}`);
  }
  return bad;
}
