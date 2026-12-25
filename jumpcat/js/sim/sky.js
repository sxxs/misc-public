// The sky lane: in the middle of a door a stair leads up out of the picture. Above there is a world of its
// own with many stars and nothing that hurts; below the door goes on as usual. Both lanes meet again
// before the door ends. Falling from above costs nothing: she sails down on her hat onto safe ground.
import { DT, PHYS as P, chapterOf } from '../shared/const.js';
import { SKY, ROW, CHALLENGE, FORK, capDelay, CAP_REST } from '../shared/balance.js';
import { hash, makeRng, range, pick, shuffle } from '../shared/rng.js';
import { airStep, reach } from './physics.js';
import { isBossDoor } from './weather.js';
import { isForkDoor } from './forks.js';
import * as G from './generator.js';
import { emit, addPlat, surfaceY, HAZARDS } from './util.js';

// ---------------------------------------------------------------- which door, which world

// The sky doors in order: the fixed ones, then every 3 or 4 doors, never at a boss or a fork.
const lists = new Map();
function skyDoors(seed, door) {
  let list = lists.get(seed);
  if (!list) {
    if (lists.size > 64) lists.clear();
    lists.set(seed, list = [...SKY.doors]);
  }
  const free = (d) => !isBossDoor(d) && !(d >= FORK.from && isForkDoor({ daily: null }, d));
  while (list[list.length - 1] < door) {
    const last = list[list.length - 1], steps = shuffle(makeRng(hash(seed, list.length, 'skydoor')), SKY.every);
    list.push(last + ([...steps, 5, 2, 6].find((n) => free(last + n)) ?? 7));
  }
  return list;
}

export const hasSky = (world, door) => world.force.sky !== false && (SKY.on || !!world.force.sky) && skyDoors(world.seed, door).includes(door);

// How hard the way and the gaps are: 0 at door 4, 1 from door 22 on.
export const skyLevel = (door) => Math.max(0, Math.min(1, (door - SKY.doors[0]) / (SKY.doors[4] - SKY.doors[0])));

export function skyWay(world, door) {
  if (world.force.skyWay) return world.force.skyWay;
  const n = SKY.doors.indexOf(door);
  return n >= 0 && n < 4 ? SKY.ways[n] : pick(makeRng(hash(world.seed, door, 'skyway')), SKY.ways.slice(1));
}

// The first round in the order of the calendar, then round after round shuffled, never the same twice running.
export function skyTheme(world, door) {
  if (world.force.skyTheme) return world.force.skyTheme;
  const n = skyDoors(world.seed, door).indexOf(door), k = SKY.themes.length;
  if (n < k) return SKY.themes[n];
  let prev = SKY.themes[k - 1], order = SKY.themes;
  for (let round = 1; round <= Math.floor(n / k); round++) {
    order = shuffle(makeRng(hash(world.seed, round, 'skytheme')), SKY.themes);
    if (order[0] === prev) order = [...order.slice(1), order[0]];
    prev = order[k - 1];
  }
  return order[n % k];
}

// The goal of a sky door: one that is done before the stair, or the star arcs.
export function skyChallenge(world, door, neighbours) {
  const chapter = chapterOf(door);
  const fits = (id) => CHALLENGE[id].ch.includes(chapter) && door >= CHALLENGE[id].min;
  const force = world.force.challenge;
  if (force) return SKY.goals.includes(force) ? force : 'bogen';
  const list = ['bogen', ...SKY.goals.filter((id) => fits(id) && !neighbours.includes(id))];
  return pick(makeRng(hash(world.seed, door, 'skygoal')), list);
}

export const laneOf = (thing) => thing.lane || (thing.role === 'sky' ? 'sky' : null);

// Which platforms she can stand on: stair and join are shared, the rest belongs to one lane. The way
// down ('down') is part of the sky: below it is neither seen nor there.
export function touchable(c, p) {
  if (p.role === 'down') return c.lane === 'sky';
  if (p.role === 'stair' || p.role === 'join') return true;
  if (p.role === 'sky') return c.lane === 'sky' || !!c.stair;
  return c.lane !== 'sky';
}

// ---------------------------------------------------------------- the way up

// The pieces of each way, in order: [height above the floor, length in s of running, what it is].
// Where they stand follows from the jump that leads there, so that every one can be made.
const WAYS = {
  treppe: [[90, SKY.tread], [180, SKY.tread], [270, SKY.tread], [360, SKY.tread]].map(([h, w]) => [h, w, 'step']),
  // nothing regular, and one high step that wants the button held
  krumm: [[80, 0.32, 'step'], [182, 0.3, 'step'], [246, 0.22, 'step'], [346, 0.28, 'step']],
  // from back to back
  voegel: [[85, 0.34, 'bird'], [170, 0.36, 'calf'], [265, 0.27, 'bird'], [360, 0.27, 'bird']],
  lift: [[90, 0.34, 'step'], [150, 1.65, 'lift']],
  broesel: [[90, 0.34, 'step'], [180, 0.34, 'step'], [270, 0.34, 'step'], [360, 0.34, 'step']],
};
const LIFT_TOP = 400, MIN_PIECE = 40;

// Seconds behind the foot of the way at which each piece starts, and where the first cloud does.
function layout(way, narrow) {   // narrow: factor on the lengths
  const list = [];
  let from = 0, height = 0, len = 0, t = 0;
  for (const [h, w0, look] of WAYS[way]) {
    const w = w0 * (look === 'lift' ? 0.76 + 0.24 * narrow : narrow);   // the lift needs its time to rise
    // take off behind the middle of the last one, come down before the middle of this one
    t = list.length ? from + 0.7 * len + reach(1, height - h, { hold: 1 }) - 0.4 * w : 0;
    list.push({ t, h, w, look });
    from = t; len = w; height = h;
  }
  const to = way === 'lift' ? t + len + 0.22 : from + 0.7 * len + reach(1, height - SKY.height, { hold: 1 }) - 0.3;
  return { list, to };
}

// pieces get shorter from door 4 on, and the street's are shorter still
const pieceScale = (B) => (B.ctx.skyWay === 'treppe' ? 1 : SKY.shrink[0] + (SKY.shrink[1] - SKY.shrink[0]) * Math.sqrt(skyLevel(B.door)))
  * (B.ctx.mode === 'strasse' ? SKY.narrow : 1);

// Stand the way up from x0 on the floor `y`; returns where the first cloud starts.
function buildWay(B, way, x0, y) {
  const v = B.v, { list, to } = layout(way, pieceScale(B));
  const cap = way === 'broesel';
  for (const { t, h, w, look } of list) {
    const width = Math.max(MIN_PIECE, w * v);                 // she has to be seen to stand on it
    const p = B.put(x0 + t * v, y - h, width, cap ? 'cap' : 'solid', { role: 'stair', look });
    if (cap) Object.assign(p, { jo: width, crack: 0, lvl: B.lvl });
    if (look === 'bird' || look === 'calf') {
      // she meets it at x0 + t*v: until then it has already flown a part of the way
      const from = x0 - 0.6 * v;
      Object.assign(p, { from, meetX: p.x, baseX: p.x - SKY.herd * (p.x - from), bob: 6, phase: t * 4 });
      p.x = p.baseX;
    }
    if (look === 'lift') p.topY = y - LIFT_TOP;
  }
  return x0 + to * v;
}

// ---------------------------------------------------------------- course

// What comes next up there. Heights against the middle one, gaps as a share of what one jump can do.
const WORLDS = {
  wolken: {
    seq: ['sink', 'bounce', 'high', 'crumble', 'low', 'high'],
    piece(what, i, c) {
      const y = c.top + ({ high: -SKY.lift, low: SKY.lift * 0.8 }[what] ?? 0) + Math.round(range(c.r, -12, 12));
      return { look: 'cloud', y, w: range(c.r, 0.85, 1.15), gap: range(c.r, SKY.gap[0], SKY.gap[1]), sink: what === 'sink', cap: what === 'crumble', bounce: what === 'bounce' };
    },
  },
  // light up there: long sailing jumps from one big island to the next
  mond: {
    seq: ['big', 'rock', 'big', 'high', 'big', 'low'], gm: SKY.moonG,
    piece(what, i, c) {
      const y = c.top + ({ high: -70, low: 60, rock: -30 }[what] ?? 0) + Math.round(range(c.r, -12, 12));
      const rock = what === 'rock';
      return { look: rock ? 'star-rock' : 'moon', y, w: rock ? range(c.r, 0.95, 1.15) : range(c.r, 1.5, 2.2), gap: range(c.r, 0.5, 0.66) };
    },
  },
  // back after back, in a row; each one carries her a little way
  rentier: {
    seq: ['a', 'b'],
    piece(what, i, c) {
      const y = c.top + (what === 'a' ? 28 : -34) + Math.round(range(c.r, -14, 14));
      return { look: 'rentier', y, w: range(c.r, 0.6, 0.8), gap: range(c.r, 0.3, 0.45), extra: { bob: SKY.bob, phase: range(c.r, 0, 6.28), carry: 0 }, ahead: SKY.drift };
    },
  },
  // ribbons of light: long, waving, rising and falling, and faster
  polar: {
    seq: ['up', 'down'], quick: SKY.quick,
    piece(what, i, c) {
      const rise = Math.round(range(c.r, 55, 90)) * (what === 'up' ? -1 : 1);
      const y = c.top - rise / 2 + Math.round(range(c.r, -10, 10));
      return { look: 'ribbon', y, w: range(c.r, 1.8, 2.6), gap: range(c.r, 0.35, 0.55), extra: { rise, amp: Math.round(range(c.r, 12, 20)), waves: 2 + Math.floor(range(c.r, 0, 2)) } };
    },
  },
  // the load the sleigh lost: parcel after parcel, some of which tip over
  pakete: {
    seq: ['box', 'sleigh', 'tip', 'box', 'box', 'tip'],
    piece(what, i, c) {
      const y = c.top + (i % 2 ? -46 : 36) + Math.round(range(c.r, -12, 12));
      if (what === 'sleigh') return { look: 'sleigh', y: c.top, w: range(c.r, 1.7, 2.0), gap: range(c.r, 0.45, 0.6) };
      return { look: 'parcel', y, w: range(c.r, 0.65, 0.95), gap: range(c.r, 0.4, 0.62), cap: what === 'tip', extra: what === 'tip' ? { tip: true } : {} };
    },
  },
};

// Stars along a jump from one piece to the next, with the gravity of that world.
function flight(B, from, to, gm, v) {
  const x0 = from.x + from.w - 0.1 * v, b = { y: surfaceY(from, x0), vy: -P.jump, bounced: false }, pts = [];
  for (let t = 0; t < 2.5;) {
    airStep(b, t < 0.3, gm); t += DT;
    pts.push({ x: x0 + v * t, y: b.y });
    if (b.vy > 0 && b.y >= to.y) break;
  }
  B.group++;
  for (let i = 0; i < ROW.n; i++) {
    const p = pts[Math.round((pts.length - 1) * (0.14 + 0.68 * i / (ROW.n - 1)))];
    G.star(B, p.x, p.y - 6, { lane: 'sky', optional: true });   // her own way through the air may be another
  }
}

// A row on a piece, following its surface; a ribbon gets a wave of them.
function row(B, p, half = -1) {
  const wave = p.rise !== undefined, from = half < 0 ? p.x : p.x + (half * p.w) / 2, w = half < 0 ? p.w : p.w / 2;
  const n = Math.max(1, Math.min(ROW.n, Math.floor((w - 60) / 34) + 1)), dx = wave ? Math.min(70, (w - 60) / (n - 1 || 1)) : 34;
  B.group++;
  const x0 = from + (w - (n - 1) * dx) / 2;
  for (let i = 0; i < n; i++) G.star(B, x0 + i * dx, surfaceY(p, x0 + i * dx) - 10, p.kind === 'cap' ? { lane: 'sky', optional: true } : { lane: 'sky' });
}

export function buildSky(B) {
  const v = B.v, secs = B.secs, id = B.ctx.challenge, theme = B.ctx.skyTheme, W = WORLDS[theme];
  const quiet = (w, y = 0) => { const p = G.addNext(B, { w, y }); p.busy = true; p.hanger = true; return p; };

  // the first part: an ordinary door with its goal, finished before the stair
  const share = id === 'bogen' ? SKY.before : SKY.goalBefore;
  B.secs = secs * share;
  const hazards = B.hazLeft;
  B.hazLeft = Math.round(hazards * share);
  B.brief = true;
  const goal = G.BUILDERS[id](B);
  B.brief = false;
  if (id !== 'bogen') B.gaps.forEach((g, i) => { if (i % 3 !== 2) G.arc(B, g); });

  // the stair stands on a floor long enough for every way off it
  const way = B.ctx.skyWay;
  const base = quiet((SKY.lead + layout(way, 1).to + 0.5) * v);
  const x0 = base.x + SKY.lead * v;
  const skyX = buildWay(B, way, x0, base.y), top = base.y - SKY.height;

  // the lower lane goes on, with fewer stars
  // long enough for the way above, whatever the first part took; the door keeps its length if it can
  const used = (skyX - B.startX) / v;
  B.secs = used + Math.max(SKY.upper[0], Math.min(SKY.upper[1], secs - SKY.join - used));
  B.hazLeft = hazards;                                       // below she gets what an ordinary door holds, as far as it fits
  const gaps = B.gaps.length;
  G.fill(B);
  const join = quiet(SKY.join * v);
  join.role = 'join';
  B.secs = secs;
  let usual = 0;
  B.gaps.slice(gaps).forEach((g, i) => { if (i % 3 !== 2) G.arc(B, g); usual += ROW.n; });

  // above: its own random numbers, so the lower course does not depend on it
  const r = makeRng(hash(B.ctx.seed, B.door, 'sky'));
  const down = SKY.height / SKY.rise - 1, stepW = SKY.drop * v, gm = W.gm ?? 1, vs = v * (W.quick ?? 1);
  let skyEnd = join.x;                                      // the way down starts here
  const L = skyLevel(B.door), at = ([a, b]) => a + (b - a) * L;
  const wider = at(SKY.harder.gap) * SKY.tune[theme][0];
  const shorter = at(SKY.harder.width) * SKY.tune[theme][1] * (theme === 'mond' && B.ctx.mode === 'strasse' ? SKY.streetMoon : 1);
  const put = (x, y, w, kind = 'solid', extra = {}) => B.put(x, y, w, kind, { role: 'sky', look: 'cloud', ...extra });
  let last = put(skyX, top, 1.2 * v);
  const pieces = [last], hops = [], flights = [];
  const off = (p) => (p.kind === 'cap' ? p.x + p.jo : p.x + p.w);
  const exit = (p) => surfaceY(p, p.x + p.w);
  // a gap that needs a jump and is well inside what one jump can do
  const gapTo = (from, y, part) => reach(vs, y - exit(from), { hold: 1, gm }) * part;
  for (let i = 0; skyEnd - (last.x + last.w) > 0.2 * v; i++) {
    const room = skyEnd - last.x - last.w;
    const what = room < (theme === 'mond' ? 3 : 2.4) * v ? 'end' : W.seq[i % W.seq.length];
    const c = what === 'end' ? { look: 'cloud', y: top, w: 0, gap: 0.45 } : W.piece(what, i, { top, r });
    let y = c.y;
    // after a cloud that sinks there is no higher one
    if (what !== 'end' && last.sink) y = Math.max(y, last.y);
    if (c.bounce) y = Math.min(exit(last) + 20, top + SKY.lift);
    const x = Math.max(last.x + last.w + 10, off(last) + gapTo(last, y, Math.min(1, c.gap * (what === 'end' ? 1 : wider))) + (c.ahead ?? 0) * v);
    if (c.bounce) {
      const pad = put(x, y, SKY.pad * v, 'bounce');
      // she is thrown from anywhere on the awning: the next cloud takes all of it, held or not
      const to = Math.max(top - SKY.lift, pad.y - SKY.fling);
      const near = pad.x - P.halfW + reach(v, to - pad.y, { vy0: P.bounce, bounced: true });
      const far = pad.x + pad.w + P.halfW + reach(v, to - pad.y, { vy0: P.bounceHold, bounced: true });
      const next = put(near - 0.15 * v, to, far - near + 0.3 * v);
      hops.push({ prev: pad, next });
      pieces.push(next);
      last = next;
      continue;
    }
    const w = c.cap ? v * (capDelay(B.lvl) * B.m.capMul + CAP_REST) : what === 'end' ? Math.max(0.8 * v, skyEnd - x) : Math.max(0.36, c.w * shorter) * v;
    if (what === 'end') skyEnd = x + w;
    const p = put(x, y, w, c.cap ? 'cap' : 'solid', { look: c.look, ...(c.sink ? { sink: true } : {}), ...c.extra });
    if (c.cap) Object.assign(p, { jo: v * (0.1 + 0.75 * capDelay(B.lvl) * B.m.capMul), crack: 0, lvl: B.lvl });
    if (p.bob) p.baseX = p.x;
    if (theme === 'mond' && what !== 'end' && flights.length < 3) flights.push([last, p]);
    pieces.push(p);
    last = p;
  }
  // never a sliver to leave from: where the last piece had to be longer, the way down moves along
  skyEnd = Math.max(skyEnd, last.x + last.w);
  join.w += skyEnd - join.x;
  for (let k = 0; k < down; k++) B.put(skyEnd + k * stepW, top + (k + 1) * SKY.rise, stepW + 2, 'solid', { role: 'down' });

  // stars above: a bit more than the same stretch usually holds, the lower lane has a bit less
  const solid = pieces.filter((p) => p.kind === 'solid');
  let want = Math.max(2, Math.round((SKY.rich * usual) / ROW.n));
  for (const h of hops.slice(0, 2)) { G.arc(B, h, ROW.n, { lane: 'sky' }); want--; }
  for (const [a, b] of flights) { if (want > 2) { flight(B, a, b, gm, v); want--; } }
  // spread evenly; with fewer pieces than rows, a long one takes a second row further along
  for (let n = 0; n < want; n++) {
    const at = ((n + 0.5) * solid.length) / Math.max(1, want);
    const p = solid[Math.floor(at) % solid.length];
    const twice = want > solid.length && p.w > 2 * (ROW.n * 34 + 40);
    if (!twice) row(B, p);
    else {
      const half = at % 1 < 0.5 ? 0 : 1;
      row(B, p, half);
    }
  }
  B.sky = { theme, way, x0: base.x, up: x0, x1: skyX, top, join: skyEnd, end: join.x + join.w };
  return goal;
}

// ---------------------------------------------------------------- play

// Called every step after the cat has moved.
export function skyStep(world) {
  const s = world.sky, c = world.cat;
  if (!s) return;
  for (const p of world.platforms) {
    if (p.role === 'stair' && p.state !== 'gone') wayStep(world, p);
    if (p.role !== 'sky' || p.state === 'gone') continue;
    const on = c.grounded && c.platId === p.id;
    // a cloud that gives way slowly under her, and in the end lets go
    if (p.sinking) {
      p.y = Math.min(p.baseY + SKY.sinkMax, p.y + SKY.sinkRate * DT);
      if (p.y >= p.baseY + SKY.sinkMax) p.state = 'gone';
    }
    if (p.bob) {
      // a reindeer bobs, and pulls ahead a little with her on its back
      p.y = p.baseY + p.bob * Math.sin(2.4 * world.time + p.phase);
      const reachX = SKY.drift * world.speed;
      if (on && p.x < p.baseX + reachX) p.x = Math.min(p.baseX + reachX, p.x + reachX * DT);
      p.carry = (p.x - p.baseX) / reachX;
    }
    if (on) {
      c.y = c.groundY = surfaceY(p, c.x);
      if (p.rise !== undefined) p.lit = Math.max(p.lit ?? p.x, c.x);
    }
  }
  // what the door had given before the way up began: going up, that and the sky stars are the door
  if (!s.mark && c.x >= s.x0) s.mark = { have: world.doorStars.have, missed: world.doorStars.missed };
  // she stays below: something drifts down from up there, once in a run, and never to one who knows
  if (!world.skyHinted && !world.skyBeen && c.lane !== 'sky' && !c.stair && c.x > s.up + 1.5 * world.speed && c.x < s.join) {
    world.skyHinted = true;
    s.hint = { t: world.time, x: c.x + 1.1 * world.speed };
    emit(world, 'skyhint', { x: s.hint.x });
  }
  if (!s.seen && c.x > s.up - 1.2 * world.speed) { s.seen = true; emit(world, 'skyfork', { x: s.up, y: 0, theme: s.theme }); }
  if (c.grounded) {
    const p = world.platforms.find((q) => q.id === c.platId);
    if (!p) return;
    c.stair = p.role === 'stair';
    if (p.sink) p.sinking = true;
    if (p.role === 'sky' && c.lane !== 'sky') up(world);
    else if (p.role !== 'sky' && p.role !== 'stair' && p.role !== 'down' && c.lane === 'sky') { c.lane = 'low'; emit(world, 'skyjoin', { x: c.x, y: c.y }); }
  // from up there a fall never costs: before the way down the hat opens under the clouds; on the way
  // down the shared floor catches her, and if even that is missed the hat does
  } else if (c.lane === 'sky' && c.state === 'air' && c.vy > 0 && c.y > (c.x < s.join ? s.top + SKY.fall : P.killBelow / 2)) sail(world);
}

// The birds fly on, the lift rises under her.
function wayStep(world, p) {
  const c = world.cat, on = c.grounded && c.platId === p.id;
  if (p.baseX !== undefined) {
    p.x = p.baseX + SKY.herd * Math.max(0, Math.min(c.x - p.from, 6 * world.speed));
    p.y = p.baseY + p.bob * Math.sin(3 * world.time + p.phase);
  } else if (p.look === 'lift') {
    if (p.state === 'idle' && on) { p.state = 'rising'; p.t = 0; emit(world, 'skylift', { x: p.x, y: p.y }); }
    else if (p.state === 'rising') {
      p.y = Math.max(p.topY, p.y - SKY.liftSpeed * DT);
      if (p.y === p.topY) { p.state = 'up'; p.t = 0; }
    } else if (p.state === 'up') {
      p.t += DT;
      if (p.t >= SKY.liftStay) p.state = 'sinking';
    } else if (p.state === 'sinking') p.y += SKY.liftSink * DT;
  } else return;
  if (on) c.y = c.groundY = p.y;
}

function up(world) {
  const s = world.sky, c = world.cat;
  c.lane = 'sky';
  world.skyBeen = true;
  // from here the stars of this door are those before the stair and those above; what she picked up or
  // passed below on the way does not count
  const { have, missed } = s.mark ?? world.doorStars;
  let n = have + missed;
  for (const e of world.entities) {
    if (e.type !== 'star' || e.door !== world.door || e.optional || e.state === 'gone') continue;
    if (e.lane === 'sky' || (e.x < s.x0 && !e.missed)) n += 1;
  }
  Object.assign(world.doorStars, { have, missed, total: n });
  emit(world, 'skyup', { x: c.x, y: c.y, theme: s.theme });
}

// Down on her hat: no life, no mitten, about a second, onto ground with nothing that hurts.
function sail(world) {
  const s = world.sky, c = world.cat, v = world.speed, far = c.x + v * SKY.sail;
  let target = null;
  for (const p of world.platforms) {
    if (p.role === 'sky' || p.role === 'stair' || p.role === 'down' || p.kind !== 'solid' || p.state !== 'idle') continue;
    if (p.x + p.w >= far + 0.4 * v && p.w >= 0.8 * v && (!target || p.x < target.x)) target = p;
  }
  if (!target) target = addPlat(world, far - 0.4 * v, 0, 1.6 * v, 'solid');
  const lx = Math.min(Math.max(far, target.x + 0.2 * v), target.x + target.w - 0.4 * v);
  c.lane = 'low'; c.stair = false;
  s.fell = true;
  c.state = 'carried';
  c.grounded = false; c.platId = 0; c.buffer = 0; c.jumps = 0;
  c.carry = { t: 0, dur: SKY.sail, sail: true, x0: c.x, y0: c.y, x1: lx, y1: target.y, platId: target.id };
  c.groundY = target.y;
  for (const e of world.entities) if (HAZARDS.has(e.type) && e.x > lx - 1.2 * v && e.x < lx + 1.6 * v) e.state = 'gone';
  emit(world, 'skyfall', { x: c.x, y: c.y, theme: s.theme });
}
