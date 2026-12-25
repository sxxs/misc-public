// The fourteen door challenges: each builds a chain with the placers and names its goal.
import { Y_RANGE, REWARD, ROW, preOf } from '../shared/balance.js';
import { pre, post } from './phrases.js';
import { int, range, shuffle } from '../shared/rng.js';
import * as G from './generator.js';
import { addStars } from './util.js';
import { airStep } from './physics.js';
import { DT, PHYS as P } from '../shared/const.js';

const collect = (goal, total) => ({ mode: 'collect', goal, total });
const survive = (total) => ({ mode: 'survive', goal: total, total });
const solids = (B) => B.platforms.filter((p) => p.role === 'normal' && p.kind === 'solid' && !p.hazard);
const count = (B, type) => B.entities.filter((e) => e.type === type).length;

// Plain chain with a star arc over every gap: the fallback, and the base of 'bogen'.
export function buildPlain(B) {
  while (!G.filled(B)) G.addNext(B, {});
  for (const g of B.gaps) G.arc(B, g);
  return collect(Math.ceil(0.5 * B.stars), B.stars);
}

function bogen(B) {
  G.fill(B);
  for (const g of B.gaps) G.arc(B, g, ROW.n, { goal: 1 });
  for (const p of shuffle(B.r, solids(B))) if (B.stars < 20) G.line(B, p, ROW.n, { goal: 1 });
  const total = B.entities.filter((e) => e.type === 'star' && e.goal).length;
  return collect(Math.ceil(0.7 * total), total);
}

// challenges that need her concentration keep only a third of the hazards
const fewer = (B) => (B.lvl > 10 ? Math.ceil(B.hazLeft / 3) : 0);

function schubsen(B) {
  // late in the calendar the cups stand in harm's way
  B.hazLeft = B.lvl >= 20 ? Math.min(6, 2 * fewer(B)) : Math.min(2, fewer(B));
  B.features = B.features.filter((f) => f !== 'tasse' && f !== 'cap');
  G.fill(B, { widthMul: 1.1 });
  // the first one stands on the safe floor under the door card: she pushes it off just by running
  const start = B.platforms[0];
  G.cup(B, start, start.x + Math.min(start.w - 30, 1.7 * B.v));
  // cups stand at the far end, so a platform with a hazard can carry one too
  const spots = () => B.platforms.filter((p) => p.role === 'normal' && p.kind === 'solid');
  while (spots().length < (B.brief ? 3 : 5)) G.addNext(B, { w: G.widthFor(B) * 1.1 });
  const want = B.brief ? 3 : int(B.r, 5, 7);
  for (const p of spots().slice(0, want)) G.cup(B, p);
  const n = count(B, 'tasse');
  return collect(Math.min(B.ctx.mode === 'strasse' ? 4 : 5, n), n);    // the street leaves less room for birds
}

function lawine(B) {
  const n = B.brief ? 3 : int(B.r, 5, 7);
  B.hazLeft = Math.min(B.hazLeft, B.lvl > 10 ? 2 : 1);              // the long roof row keeps the door under 21 s
  G.addNext(B, { kind: 'solid', w: B.v });
  for (let i = 0; i < n; i++) {
    const p = G.addNext(B, { kind: 'cap' });
    G.line(B, p);
    p.busy = true;
  }
  G.addNext(B, { w: 1.2 * B.v });
  G.fill(B);
  return survive(n);
}

function vogel(B) {
  B.hazLeft = Math.ceil(B.hazLeft * (B.lvl <= 5 ? 0.35 : 0.6));
  G.fill(B, { minSecs: 1.35 });
  const spots = solids(B);
  let n = 0;
  for (const p of spots) if (n < 8) { G.bird(B, p); n++; p.busy = true; }
  for (const p of spots) if (n < 8 && p.w > 1.45 * B.v) { G.bird(B, p, p.x + p.w * 0.2); n++; }
  for (const p of B.platforms) if (n < 8 && p.role === 'normal' && (p.hazard || p.kind === 'branch' || p.kind === 'cap')) { G.bird(B, p, p.x + p.w * 0.22); n++; }
  for (const p of B.platforms) if (n < 8 && p.role === 'normal' && p.w > 2.5 * B.v) { G.bird(B, p, p.x + p.w * 0.7); n++; }
  while (n < 8) { const p = G.addNext(B, { w: 1.5 * B.v }); G.bird(B, p); n++; p.busy = true; }
  return collect(Math.min(B.ctx.mode === 'strasse' ? 4 : 5, n), n);    // the street leaves less room for birds
}

function markise(B) {
  const n = 5;
  G.addNext(B, { w: B.v });
  for (let i = 0; i < n; i++) {
    G.addNext(B, { kind: 'bounce' });
    const p = G.addNext(B, { kind: 'solid', w: 0.95 * B.v + 120 });
    G.star(B, p.x + 0.12 * B.v, p.y - 150);
    G.star(B, p.x + 0.12 * B.v + 34, p.y - 140);
  }
  G.fill(B);
  return collect(5, n);
}

function lichter(B) {
  G.fill(B);
  const list = B.platforms.filter((p) => p.role === 'normal');
  for (const p of list) p.bulb = 1;
  return collect(list.length - 1, list.length);
}

function karton(B) {
  const widths = [1.0, 0.85, 0.7, 0.6, 0.5, 0.42, 0].map((s) => Math.max(60, s * B.v));
  const spacing = 0.95 * B.v;
  const total = widths.reduce((s, w) => s + w + spacing, 0) + 0.5 * B.v;
  const base = G.addNext(B, { w: total });
  base.busy = true;
  let x = base.x + 1.0 * B.v;
  widths.forEach((w, i) => {
    const box = B.put(x, base.y - 34, w, 'karton');
    if (i < 6) G.line(B, box, 3);                            // on the box: the way to get them is to hop in
    x += w + spacing;
  });
  G.fill(B);
  return collect(5, 7);
}

// Where a jump with this hold is highest, and how long it takes to get there.
function apex(hold) {
  const b = { y: 0, vy: -P.jump, bounced: false };
  let t = 0;
  while (b.vy < 0) { airStep(b, t < hold); t += DT; }
  return { t, h: -b.y };
}

// Biscuits to nibble: on the ground, a hop up, a full jump up, and on the way over a gap.
function naschen(B) {
  B.hazLeft = fewer(B);
  const jumps = { hop: 0.07, full: 0.5 };
  const list = shuffle(B.r, ['ground', 'hop', 'full', 'ground', 'hop', 'full']);
  const times = [];
  let t = 1.0;
  for (let i = 0; i < list.length; i++) { times.push(t); t += range(B.r, 1.2, 1.45); }
  const base = G.addNext(B, { w: (times[times.length - 1] + 0.7) * B.v });
  base.busy = true;
  const cookie = (p, x, y, extra = {}) => B.ent('teig', x, y, 24, 18, { platId: p.id, ...extra });
  list.forEach((kind, i) => {
    const x = base.x + times[i] * B.v;
    if (kind === 'ground') { cookie(base, x, base.y); return; }
    const top = apex(jumps[kind]);
    cookie(base, x, base.y - top.h - 4, { jump: { hold: jumps[kind], t: top.t } });
  });
  for (let i = 0; i < 2; i++) {
    B.gusts.delete(B.gapIndex);                              // the biscuit hangs on the calm path
    const p = G.addNext(B, { kind: 'solid', w: 1.5 * B.v });
    p.busy = true;
    const path = G.jumpPath(B, B.gaps[B.gaps.length - 1]);
    const top = path.reduce((a, b) => (b.y < a.y ? b : a));
    cookie(p, top.x, top.y - 4);
    cookie(p, p.x + 0.85 * p.w, p.y);
  }
  G.fill(B);
  return collect(6, 10);
}

function punkt(B) {
  B.hazLeft = Math.ceil(B.hazLeft * (B.ctx.mode === 'strasse' ? 0.2 : 0.3));   // the dot wants watching
  G.fill(B);
  const path = [], hidden = [];
  const start = B.platforms[0];
  path.push({ x: start.x + start.w * 0.6, y: start.y - 12 });
  for (const g of B.gaps) {
    const pts = G.jumpPath(B, g);
    if (pts[0].x > path[path.length - 1].x) path.push({ x: pts[0].x, y: g.prev.y - 12 });
    const before = B.entities.length;
    G.arc(B, g, ROW.n, { goal: 1, optional: true });        // only the dot lets them out
    hidden.push(...B.entities.splice(before));
    for (let i = 6; i < pts.length; i += 8) if (pts[i].x > path[path.length - 1].x) path.push({ x: pts[i].x, y: pts[i].y - 12 });
    const end = pts[pts.length - 1];
    if (end.x > path[path.length - 1].x) path.push({ x: end.x, y: g.next.y - 12 });
  }
  hidden.sort((a, b) => a.x - b.x);
  B.hidden = hidden.reduce((s, e) => s + e.value, 0);
  B.ent('punkt', path[0].x, path[0].y, 12, 12, { path, stars: hidden, i: 0 });
  return collect(Math.ceil(0.65 * hidden.length), hidden.length);
}

function gurke(B) {
  const n = B.brief ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const p = G.addNext(B, { w: 1.55 * B.v, gapScale: 0.5 });
    p.busy = true;
    const x = p.x + p.w * 0.27;
    B.ent('gurke', x, p.y, 34, 12, { platId: p.id });
    B.group++;
    for (let k = -2; k <= 2; k++) G.star(B, x + 0.48 * B.v + k * 30, p.y - 205);
  }
  G.fill(B);
  return collect(B.brief ? 2 : 3, n);
}

function zapfen(B) {
  B.hazLeft = 0;
  const n = B.brief ? 3 : int(B.r, 6, 8);
  let placed = 0;
  while (placed < n) {
    // she floats further under the polar lights, so the first icicle stands further in
    const lead = Math.max(preOf(B.d), B.ctx.weather === 'polar' || B.ctx.weather2 === 'polar' || B.mods.includes('leicht') ? 1.0 : 0.75) * B.v + 11, tail = post(B) + 11;
    const two = n - placed >= 2;
    const p = G.addNext(B, { w: Math.max(2.6 * B.v, lead + tail + (two ? 1.25 * B.v : 0)) });
    p.busy = true;
    G.dropHazard(B, p.x + lead, p, { goal: 1 });
    placed++;
    if (two) { G.dropHazard(B, p.x + lead + 1.25 * B.v, p, { goal: 1 }); placed++; }
  }
  G.fill(B);
  return survive(n);
}

function schlitten(B) {
  G.addNext(B, { w: 1.2 * B.v });
  const vs = 1.25 * B.v;
  const sled = G.addNext(B, { kind: 'sled', w: 6 * vs });
  sled.sled = true;
  sled.busy = true;
  let n = 0;
  for (let t = 1.3; t <= 4.9; t += 1.3) {
    B.ent('post', sled.x + t * vs, sled.y, 40, 20, { platId: sled.id, skin: 'huegel', goal: 1 });
    B.group++;
    G.star(B, sled.x + t * vs, sled.y - 70);
    n++;
  }
  G.fill(B);
  return survive(n);
}

function stapel(B) {
  G.addNext(B, { y: Y_RANGE[1], w: 0.9 * B.v });
  for (let i = 0; i < 10; i++) {
    const p = G.addNext(B, { kind: 'stapel', y: B.last.y + (i < 5 ? -42 : 42), w: 0.66 * B.v, gapScale: 0.7 });
    p.busy = true;
    G.arc(B, B.gaps[B.gaps.length - 1], 2);
  }
  G.addNext(B, { w: 0.9 * B.v });
  G.fill(B);
  return survive(10);
}

function kerzen(B) {
  B.hazLeft = 0;
  for (const n of [1, 1, 2, 2, 3, 4]) {
    const w = 14 * n + 6;
    const lead = pre(B) + w / 2, tail = post(B) + w / 2;
    const p = G.addNext(B, { w: Math.max(2.4 * B.v, lead + tail), gapScale: 0.6 });
    p.busy = true;
    B.ent('post', p.x + lead + range(B.r, 0, p.w - lead - tail), p.y, w, 34, { platId: p.id, skin: 'kerzen', n, goal: 1, rule: 'pp' });
  }
  G.fill(B);
  return survive(6);
}

export const BUILDERS = { bogen, schubsen, lawine, vogel, markise, lichter, karton, naschen, punkt, gurke, zapfen, schlitten, stapel, kerzen };

// Called every step, and once more with `end` when the door is over.
export function goalStep(world, end = false) {
  const ch = world.challenge;
  if (!ch.id || ch.state !== 'open') return;
  let win = null;
  if (ch.mode === 'collect') {
    if (ch.count >= ch.goal) win = true;
    else if (end) win = false;
  } else if (ch.mode === 'avoid') {
    if (ch.count > ch.goal) win = false;
    else if (end) win = true;
  } else if (end) win = !world.touched;
  if (win === null) return;
  ch.state = win ? 'won' : 'lost';
  const stars = win ? addStars(world, REWARD.goal) : 0;
  if (win) { world.cat.mood = 'smug'; world.cat.moodT = 1.2; }
  world.events.push({ type: 'goal', id: ch.id, win, stars });
}
