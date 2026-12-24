// Door plans: one platform chain plus placers. No DOM, deterministic per (seed, door).
import { DT, PHYS as P, BOSS_DOORS, chapterOf } from '../shared/const.js';
import { DOOR_SECS, THRESH_SECS, WEATHER, CHALLENGE, Y_RANGE, gapMin, gapVar, shareOf, widthOf, widthVar, dyOf,
  hazardsOf, hardOf, preOf, postOf, capDelay, CAP_REST,
  pairOf, waveOf, stackOf, stackShareOf } from '../shared/balance.js';
import { hash, makeRng, rnd, range, int, pick, shuffle } from '../shared/rng.js';
import { T } from '../shared/texts.js';
import { airStep, reach } from './physics.js';
import { BUILDERS, buildPlain } from './challenges.js';
import { buildBaum, BAUM_SPEED } from './baum-plan.js';
export { BAUM_SPEED };
import { HAZARDS } from './util.js';

const TAP = 0.07, BOUNCE_W = 120;
export const SHARE_CAP = 0.76;
const MAX_SECS = 15.2;
export const WAVE_WAKE = 1.6;          // s of running: a waiting wave starts to roll at this distance
const PAIR_SPACE = 1.0;               // s between two hazards on one platform
// how far a wave rolls before she meets it
const waveDrift = (v) => 60 * WAVE_WAKE * v / (v + 60);

const has = (ctx, id) => ctx.weather === id || ctx.weather2 === id;

// ---------------------------------------------------------------- builder state

function newBuilder(ctx, attempt) {
  const r = makeRng(hash(ctx.seed, ctx.door, 'plan', attempt));
  const chapter = chapterOf(ctx.door);
  const share = [ctx.weather, ctx.weather2].reduce((s, w) => s * (w ? WEATHER[w].share : 1), 1);
  const B = {
    ctx, r, v: ctx.speed, d: ctx.d, door: ctx.door, heat: ctx.heat, hard: hardOf(ctx.door, ctx.heat), chapter, share,
    platforms: [], entities: [], zones: [], gaps: [], nextId: 1,
    last: null, hazLeft: 0, hazTotal: 0, puffGap: false, gusts: new Map(), gapIndex: 0, afterTail: false,
    features: [], featureRate: 0, stars: 0, group: 0,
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
  if (kind === 'cap') width = v * (capDelay(B.door) + CAP_REST);
  if (kind === 'bounce') width = BOUNCE_W;
  if (prev.kind === 'bounce') width = Math.max(width, 1.1 * v + BOUNCE_W);
  if (B.afterTail || prev.sled) width = Math.max(width, (prev.sled ? 1.5 : 1.0) * v);
  const p = B.put(x, y, width, kind);
  if (kind === 'cap') Object.assign(p, { jo: v * (0.1 + 0.75 * capDelay(B.door)), crack: 0 });   // jo: where she should be gone
  if (!noGap) {
    B.gaps.push({ from: prev.id, to: p.id, gap: x - (prev.kind === 'cap' ? prev.x + prev.jo : prev.x + prev.w), dy, max, prev, next: p });
    if (gust) B.zones.push({ x0: prev.x + prev.w - 60, x1: x + 60, kind: gust });
    B.afterTail = gust === 'tail';
    B.gapIndex++;
  }
  B.last = p;
  return p;
}

export const filled = (B) => B.last.x + B.last.w - B.startX >= DOOR_SECS * B.v;

// Kind of the next free platform: chapter features mixed into solid ground.
function featureKind(B, i) {
  if (B.last.kind === 'bounce') return 'solid';
  const f = B.features.filter((k) => k !== 'puff' && k !== 'tasse');
  if (!f.length || (B.featureRate >= 1 ? i < 2 : rnd(B.r) >= B.featureRate)) return 'solid';
  return pick(B.r, f);
}

// Fill the door with ordinary platforms; hazards and features are spread over them.
export function fill(B, { minSecs = 0, widthMul = 1, onPlatform = null } = {}) {
  let i = 0, guard = 0;
  while ((!filled(B) || B.hazLeft > 0) && guard++ < 40) {
    const widest = Math.max(30, 14 * maxStack(B) + 6);             // the widest thing a hazard can be
    const hazardTime = (preOf(B.d) + postOf(B.d)) * B.v + widest + 4;
    const left = Math.max(0, DOOR_SECS * B.v - (B.last.x + B.last.w - B.startX));
    const rest = Math.ceil(left / (hazardTime + 0.4 * B.v));
    const safeStart = B.last.kind !== 'bounce' && !B.afterTail && !B.last.sled;
    // a door with a long special section keeps fewer hazards rather than running too long
    const used = B.last.x + B.last.w - B.startX + 0.6 * B.v;   // with the gap before it
    if (used + hazardTime > MAX_SECS * B.v) B.hazLeft = 0;
    const hazard = B.hazLeft > 0 && safeStart && (i > 0 || B.hazLeft >= rest);
    let w = Math.max(widthFor(B) * widthMul, minSecs * B.v);
    let kind = 'solid';
    const pairTime = hazardTime + PAIR_SPACE * B.v + widest + 4;
    const pair = hazard && B.hazLeft > 1 && used + pairTime <= MAX_SECS * B.v && rnd(B.r) < pairOf(B.hard);
    if (hazard) w = Math.max(w, pair ? pairTime : hazardTime);
    else kind = featureKind(B, i);
    const p = addNext(B, { kind, w });
    if (hazard) placeHazard(B, p, pair);
    else if (onPlatform) onPlatform(p, i);
    i++;
  }
  // the next door starts flush with a plain platform
  if (B.last.kind !== 'solid') addNext(B, { kind: 'solid', w: Math.max(widthFor(B), B.v) });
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
  return pts;
}

export function arc(B, g, count = 0, extra = {}) {
  const pts = jumpPath(B, g);
  const n = count || int(B.r, 5, 6);
  B.group++;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.round((pts.length - 1) * (0.12 + 0.76 * i / (n - 1)))];
    out.push(star(B, p.x, p.y - 6, extra));
  }
  return out;
}

export function line(B, p, n = int(B.r, 3, 5), extra = {}) {
  n = Math.max(1, Math.min(n, Math.floor((p.w - 60) / 34) + 1));
  B.group++;
  const x0 = p.x + (p.w - (n - 1) * 34) / 2;
  for (let i = 0; i < n; i++) star(B, x0 + i * 34, p.y - 10, extra);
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

function postHazard(B, x, p, extra = {}) {
  return B.ent('post', x, p.y, 26, 34, { platId: p.id, ...extra });
}
export function dropHazard(B, x, p, extra = {}) {
  return B.ent('drop', x, p.y - 190, 22, 34, { platId: p.id, state: 'hang', y0: p.y - 190, landY: p.y, ...extra });
}

const maxStack = (B) => Math.max(0, Math.floor((stackOf(B.door, B.heat) * B.v - 6) / 14));

function oneHazard(B, p, lo, hi) {
  const types = ['post'];
  if (B.door >= 6) types.push('drop');
  if (B.door >= 8) types.push('pulse');
  types.push('post', 'post', 'post');                             // candle rows are what one has to aim for
  if (B.door > 24) types.push('post', 'post', 'post', 'post', 'post', 'post', 'post', 'post', 'post');   // and the endless part is made of candle rows
  // the hotter the run, and late in the calendar, the more candle rows
  const extra = B.door <= 5 ? 0 : Math.max(0, Math.round(B.heat * 8)) + (B.door >= 20 ? 3 : B.door > 10 ? 1 : 0);
  for (let i = 0; i < extra; i++) types.push('post');
  const type = rnd(B.r) < waveOf(B.hard) ? 'welle' : pick(B.r, types);
  const most = maxStack(B);
  const n = type === 'post' && most > 1 && rnd(B.r) < stackShareOf(B.hard) ? int(B.r, Math.max(2, most - 1), most) : 0;
  const w = n ? 14 * n + 6 : type === 'post' || type === 'welle' ? 26 : type === 'drop' ? 22 : 30;
  const x = range(B.r, lo + w / 2, Math.max(lo + w / 2, hi - w / 2));
  if (type === 'post') postHazard(B, x, p, n ? { rule: 'pp', w, n, skin: 'kerzen' } : { rule: 'pp' });
  else if (type === 'drop') dropHazard(B, x, p, { rule: 'pp' });
  else if (type === 'welle') B.ent('welle', x + waveDrift(B.v), p.y, 26, 30, { platId: p.id, rule: 'pp', meet: x, wake: true });
  else B.ent('pulse', x, p.y, 30, 60, { platId: p.id, state: 'off', t: range(B.r, 0, 1.2), rule: 'pp' });
  B.hazLeft--;
  return x;
}

export function placeHazard(B, p, pair = false) {
  const lo = p.x + preOf(B.d) * B.v;
  const hi = p.x + p.w - postOf(B.d) * B.v;
  const room = pair ? PAIR_SPACE * B.v : 0;
  // two on one platform: the first close to the landing, the second a jump further on
  const first = oneHazard(B, p, lo, hi - room);
  if (pair && B.hazLeft > 0) oneHazard(B, p, Math.max(lo, first + room), hi);
  p.hazard = true;
}

export function bird(B, p, x = p.x + p.w / 2) {
  const e = B.ent('vogel', x, p.y - range(B.r, 74, 92), 20, 18, { platId: p.id });
  star(B, x + 30, e.y);                                  // a star beside it: this is something to jump for
  return e;
}
export const cup = (B, p) => B.ent('tasse', p.x + p.w - 24, p.y, 18, 22, { platId: p.id, skin: int(B.r, 0, 3) });
export const heap = (B, p, x) => B.ent('haufen', x, p.y, 50, 16, { platId: p.id, n: 3 });

// Good things keep at least 0.6 s of running between themselves and anything that hurts.
export const clearOfHazards = (entities, x, y, v) => !entities.some((e) => HAZARDS.has(e.type)
  && Math.abs((e.type === 'drop' ? e.landY : e.y) - y) < 60 && Math.abs((e.meet ?? e.x) - x) - e.w / 2 - 15 < 0.6 * v);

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
  for (const p of free(B)) if (B.stars < 20) line(B, p, 4);
}

function extras(B) {
  const ctx = B.ctx, r = B.r;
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
    for (const p of [...spots, ...all]) {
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
    if (rnd(B.r) >= (B.featureRate >= 1 && k === 0 ? 1 : 0.4)) continue;
    const x = (g.prev.x + g.prev.w + g.next.x) / 2;
    const y = Math.max(g.prev.y, g.next.y) + 40;
    B.ent('puff', x, y, 60, 240);
    B.group++;
    for (let i = -1; i <= 1; i++) star(B, x + i * 34, g.prev.y - 176);
    k++;
  }
}

function cups(B) {
  if (!B.features.includes('tasse')) return;
  for (const p of free(B)) if (rnd(B.r) < (B.featureRate >= 1 ? 1 : 0.4)) cup(B, p);
}

function weatherTouches(B) {
  const ctx = B.ctx, r = B.r;
  if (has(ctx, 'eis')) {
    const list = shuffle(r, B.platforms.filter((p) => p.kind !== 'bounce' && p.kind !== 'karton' && p.role !== 'threshold'));
    list.slice(0, Math.round(list.length * 0.6)).forEach((p) => { p.ice = true; });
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
  const all = { 1: [B.door >= 3 ? 'cap' : null], 2: ['bounce'], 3: ['branch'], 4: ['puff', 'cap'], 5: ['tasse', 'cap'] };
  if (featured) {
    B.features = ch === 6 ? shuffle(r, ['cap', 'bounce', 'branch', 'puff', 'tasse']).slice(0, 2) : all[ch].filter(Boolean);
    B.featureRate = [1, 6, 11, 16, 21, 25].includes(B.door) ? 1 : 0.3;
  }
  if (has(ctx, 'sturm')) {
    const idx = shuffle(r, [1, 2, 3, 4, 5, 6]).slice(0, 3);
    for (const i of idx) B.gusts.set(i, rnd(r) < 0.5 ? 'head' : 'tail');
  }
}

function finish(B, challenge) {
  const xEnd = B.last.x + B.last.w;
  return {
    door: B.door, xStart: B.ctx.x, xEnd,
    cardText: B.boss ? T.boss[B.boss].card : T.challenge[challenge.id]?.card ?? '',
    platforms: B.platforms, entities: B.entities, zones: B.zones, challenge,
    boss: B.boss || null, taxi: !!B.ctx.taxi, weather: B.ctx.weather, weather2: B.ctx.weather2 || null,
    speed: B.v, d: B.d, stars: B.entities.reduce((s, e) => s + (e.type === 'star' ? e.value : 0), 0) + (B.hidden || 0),
    meta: { gaps: B.gaps.map((g) => ({ from: g.prev.id, to: g.next.id, gap: g.gap, dy: g.dy, max: g.max })) },
  };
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
  B.hazLeft = hazardsOf(B.door, B.heat);
  setup(B, !!ctx.feature);
  if (ctx.taxi) taxiStretch(B);
  const result = BUILDERS[id](B);
  // boss arenas are flat ground at height 0, so the door before one ends there
  if (needsGround(ctx)) endOnGround(B);
  if (id !== 'bogen' && id !== 'punkt') scatterStars(B);
  puffs(B);
  cups(B);
  extras(B);
  weatherTouches(B);
  for (const p of B.platforms) { delete p.hazard; delete p.busy; delete p.sled; }
  return finish(B, { id, count: 0, state: 'open', ...result });
}

export function planDoor(ctx) {
  const c = { weather: 'klar', weather2: null, eggs: {}, item: null, heat: 0, taxi: false, challenge: 'bogen', feature: true, ...ctx };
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
  const v = plan.speed, d = plan.d;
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
    if (!HAZARDS.has(e.type)) continue;
    haz.push(e);
    const p = byId.get(e.platId);
    if (!p) { bad.push(`hazard ${e.id} without platform`); continue; }
    const x = e.meet ?? e.x;                             // a rolling one counts where she meets it
    const left = x - e.w / 2 - p.x, right = p.x + p.w - x - e.w / 2;
    if (left < 40 || right < 40) bad.push(`hazard ${e.id} near a platform end`);
    if (e.rule === 'pp' && (left < preOf(d) * v - 0.5 || right < postOf(d) * v - 0.5)) bad.push(`hazard ${e.id} pre/post`);
  }
  const at = (e) => e.meet ?? e.x;
  haz.sort((a, b) => at(a) - at(b));
  for (let i = 1; i < haz.length; i++) if (at(haz[i]) - at(haz[i - 1]) < 0.9 * v) bad.push(`hazards ${haz[i - 1].id}/${haz[i].id} too close`);
  if (plan.boss !== 'baum') for (const p of plan.platforms) if (p.y < Y_RANGE[0] - 0.5 || p.y > Y_RANGE[1] + 0.5) bad.push(`platform ${p.id} y ${p.y}`);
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
