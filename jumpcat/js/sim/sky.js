// The sky lane: in the middle of a door a stair leads up out of the picture. Above there are clouds and
// many stars and nothing that hurts; below the door goes on as usual. Both lanes meet again before the
// door ends. Falling from above costs nothing: she sails down on her hat onto safe ground.
import { DT, PHYS as P } from '../shared/const.js';
import { SKY, ROW, capDelay, CAP_REST } from '../shared/balance.js';
import { hash, makeRng, range } from '../shared/rng.js';
import { reach } from './physics.js';
import * as G from './generator.js';
import { emit, addPlat, HAZARDS } from './util.js';

export const hasSky = (world, door) => (SKY.on || !!world.force.sky) && SKY.doors.includes(door);
export const laneOf = (thing) => thing.lane || (thing.role === 'sky' ? 'sky' : null);

// Which platforms she can stand on: stair and join are shared, the rest belongs to one lane. The way
// down ('down') is part of the sky: below it is neither seen nor there.
export function touchable(c, p) {
  if (p.role === 'down') return c.lane === 'sky';
  if (p.role === 'stair' || p.role === 'join') return true;
  if (p.role === 'sky') return c.lane === 'sky' || !!c.stair;
  return c.lane !== 'sky';
}

// ---------------------------------------------------------------- course

export function buildSky(B) {
  const v = B.v, secs = B.secs;
  const quiet = (w, y = 0) => { const p = G.addNext(B, { w, y }); p.busy = true; p.hanger = true; return p; };

  // the first part: an ordinary door with its goal, finished before the stair
  B.secs = secs * SKY.before;
  const hazards = B.hazLeft;
  B.hazLeft = Math.round(hazards * SKY.before);
  const goal = G.BUILDERS.bogen(B);

  const base = quiet(SKY.lead * v + SKY.steps * SKY.pitch * v + 0.5 * v);
  const x0 = base.x + SKY.lead * v;
  for (let i = 0; i < SKY.steps; i++) B.put(x0 + i * SKY.pitch * v, base.y - (i + 1) * SKY.rise, SKY.tread * v, 'solid', { role: 'stair' });
  const skyX = x0 + SKY.steps * SKY.pitch * v, top = base.y - SKY.height;

  // the lower lane goes on, with fewer stars
  // long enough for the way above, whatever the first part took; the door keeps its length if it can
  const used = (skyX - B.startX) / v;
  B.secs = used + Math.max(SKY.upper[0], Math.min(SKY.upper[1], secs - SKY.join - used));
  B.hazLeft = hazards - Math.round(hazards * SKY.before);
  const gaps = B.gaps.length;
  G.fill(B);
  const join = quiet(SKY.join * v);
  join.role = 'join';
  B.secs = secs;
  let usual = 0;
  B.gaps.slice(gaps).forEach((g, i) => { if (i % 3 !== 2) G.arc(B, g); usual += ROW.n; });

  // above: its own random numbers, so the lower course does not depend on it
  const r = makeRng(hash(B.ctx.seed, B.door, 'sky'));
  const down = SKY.height / SKY.rise - 1, stepW = SKY.drop * v;
  let skyEnd = join.x;                                      // the way down starts here
  const sky = (x, y, w, kind = 'solid', extra = {}) => B.put(x, y, w, kind, { role: 'sky', ...extra });
  let last = sky(skyX, top, 1.2 * v);
  const clouds = [last], hops = [];
  // a gap that needs a jump and is well inside what one jump can do
  const gapTo = (from, y) => reach(v, y - from.y, { hold: 1 }) * range(r, SKY.gap[0], SKY.gap[1]);
  const off = (p) => (p.kind === 'cap' ? p.x + p.jo : p.x + p.w);
  for (let i = 0; skyEnd - (last.x + last.w) > 0.2 * v; i++) {
    let what = SKY.pattern[i % SKY.pattern.length];
    const room = skyEnd - last.x - last.w;
    if (room < 2.4 * v) what = 'end';
    // after a cloud that sinks or before one that is higher than she can reach there is no high one
    let y = top + ({ high: -SKY.lift, low: SKY.lift * 0.8 }[what] ?? 0) + Math.round(range(r, -12, 12));
    if (what === 'end') y = top;
    else if (last.sink) y = Math.max(y, last.y);
    if (what === 'bounce') y = Math.min(last.y + 20, top + SKY.lift);
    const x = Math.max(last.x + last.w + 10, off(last) + gapTo(last, y));
    if (what === 'bounce') {
      const pad = sky(x, y, SKY.pad * v, 'bounce');
      // she is thrown from anywhere on the awning: the next cloud takes all of it, held or not
      const to = Math.max(top - SKY.lift, pad.y - SKY.fling);
      const near = pad.x - P.halfW + reach(v, to - pad.y, { vy0: P.bounce, bounced: true });
      const far = pad.x + pad.w + P.halfW + reach(v, to - pad.y, { vy0: P.bounceHold, bounced: true });
      const next = sky(near - 0.15 * v, to, far - near + 0.3 * v);
      hops.push({ prev: pad, next });
      clouds.push(next);
      last = next;
      continue;
    }
    const w = what === 'crumble' ? v * (capDelay(B.lvl) * B.m.capMul + CAP_REST)
      : what === 'end' ? Math.max(0.8 * v, skyEnd - x) : range(r, 0.85, 1.15) * v;
    if (what === 'end') skyEnd = x + w;
    const p = sky(x, y, w, what === 'crumble' ? 'cap' : 'solid', what === 'sink' ? { sink: true } : {});
    if (what === 'crumble') Object.assign(p, { jo: v * (0.1 + 0.75 * capDelay(B.lvl) * B.m.capMul), crack: 0, lvl: B.lvl });
    else clouds.push(p);
    last = p;
  }
  // never a sliver to leave from: where the last cloud had to be longer, the way down moves along
  skyEnd = Math.max(skyEnd, last.x + last.w);
  join.w += skyEnd - join.x;
  for (let k = 0; k < down; k++) B.put(skyEnd + k * stepW, top + (k + 1) * SKY.rise, stepW + 2, 'solid', { role: 'down' });

  // stars above: a bit more than the same stretch usually holds, the lower lane has a bit less
  const want = Math.max(2, Math.round((SKY.rich * usual) / ROW.n));
  for (const h of hops.slice(0, 2)) G.arc(B, h, ROW.n, { lane: 'sky' });
  for (let n = 0; n < want - Math.min(2, hops.length); n++) {
    const p = clouds[Math.floor(((n + 0.5) * clouds.length) / Math.max(1, want - Math.min(2, hops.length))) % clouds.length];
    G.line(B, p, ROW.n, { lane: 'sky' });
  }
  B.sky = { x0: base.x, up: x0, top, join: skyEnd, end: join.x + join.w };
  return goal;
}

// ---------------------------------------------------------------- play

// Called every step after the cat has moved.
export function skyStep(world) {
  const s = world.sky, c = world.cat;
  if (!s) return;
  // a cloud that gives way slowly under her, and in the end lets go
  for (const p of world.platforms) {
    if (!p.sinking || p.state === 'gone') continue;
    p.y = Math.min(p.baseY + SKY.sinkMax, p.y + SKY.sinkRate * DT);
    if (p.y >= p.baseY + SKY.sinkMax) p.state = 'gone';
    if (c.grounded && c.platId === p.id) c.y = c.groundY = p.y;
  }
  // she stays below: something drifts down from up there, once in a run
  if (!world.skyHinted && c.lane !== 'sky' && !c.stair && c.x > s.up + 1.5 * world.speed && c.x < s.join) {
    world.skyHinted = true;
    s.hint = { t: world.time, x: c.x + 1.1 * world.speed };
    emit(world, 'skyhint', { x: s.hint.x });
  }
  if (!s.seen && c.x > s.up - 1.2 * world.speed) { s.seen = true; emit(world, 'skyfork', { x: s.up, y: 0 }); }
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

function up(world) {
  const s = world.sky, c = world.cat;
  c.lane = 'sky';
  // from here the stars of this door are those before the stair and those above
  let n = 0;
  for (const e of world.entities) {
    if (e.type !== 'star' || e.door !== world.door || e.optional) continue;
    if (e.lane === 'sky' || e.x < s.x0) n += 1;
  }
  world.doorStars.total = n;
  emit(world, 'skyup', { x: c.x, y: c.y });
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
  for (const e of world.entities) if (HAZARDS.has(e.type) && e.x > lx - 1.2 * v && e.x < lx + 0.8 * v) e.state = 'gone';
  emit(world, 'skyfall', { x: c.x, y: c.y });
}
