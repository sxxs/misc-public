// The rules of the house: deterministic, 60 Hz, only + - * / and sqrt. Knows nothing of drawing or sound; everything else listens to w.events.
import { HOUSE as H } from './house.js';
import { strength, lux, HOLD } from './light.js';
import { NIGHTS, CLOTHES } from './nights.js';
export const DT = 1 / 60;
export const TUNE = {
  head: 3, ease: 12, bat: 5, air: .8,          // m/s of the count's head and of the bat; distance of the bat from the wall without light
  small: 1, smallHigh: 1.3, unit: .6, // smallest count, the same under the chandelier, height at scale 1
  tall: 99,                          // largest count (the solver switches growing off here)
  shoulder: .8, reach: .6, bow: 2.4, stoop: .9, hand: 5,  // shoulder and arm as a share of the height, m/s of the hand; a count up to 2.4 m bows for what lies on the floor within .9 m
  dwell: 1.4,                        // s of standing still before something is taken from a hook without a tap
  fade: .35,                         // s a pale hand goes on holding
  edge: .3,                          // m the wish may leave the light before the count lets go of the wall
  storey: .9,                        // m the wish has to be on the other side of a ceiling before the bat flies round
  tap: .5, click: .35, lever: .35, lid: 1.3, net: .9,
  cart: 1,                           // m/s of the tea trolley
  walk: 1.2, turn: 8, ahead: 1.6, beam: .55, beamY: 1.3, eye: 1.5,
  over: 1.2,                         // m the wish has to push on beyond the edge of one light before the count changes to the next one
  see: 5, seeBat: .7, seeFar: .5, seeWide: .6, seeBeam: .65, abroad: 1.3, half: .4, // s from the "?" to the net: near, more at full distance, wide awake, in the torch; abroad: that many times longer outside his kitchen; what is left of it after a chase
  seeCount: 4, noteCount: .4, nose: 2.2, awake: 5, stare: 1.5, calm: 5,
  off: .8, wonder: 2.5, notice: { kammer: 12, kueche: 1, leuchter: 16, biblio: 18 }, inSight: 1.2, flicker: 6, alert: 3, tea: 8, search: 3, look: 1.6, puzzled: 5.5, tidy: .8,
  dress: 1.1,                        // s until a piece of clothing sits
  stays: false,                      // solver only: the caretaker never leaves his chair
};
export const quant = v => Math.round(v * 32) / 32;
const FALL = 9.8, UP = H.slab.y1, CEIL = H.slab.y0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, abs = Math.abs, dist = (a, b, c, d) => Math.sqrt((a - c) * (a - c) + (b - d) * (b - d));
const roomAt = (x, y) => x > 4 && x < 8 ? 'treppe' : (y < 3.1 ? (x <= 4 ? 'kammer' : 'kueche') : (x <= 4 ? 'biblio' : 'sarg'));
const ROOM = Object.fromEntries(H.rooms.map(r => [r.id, r])), LOCK = Object.fromEntries(H.locks.map(l => [l.id, l])), THING = Object.fromEntries(H.things.map(o => [o.id, o]));
/** Seen from the front: is the way between two points free of partitions and ceilings? */
export function clear(x0, y0, x1, y1) {
  for (const w of H.walls) if ((x0 - w.x) * (x1 - w.x) < 0) { const y = y0 + (y1 - y0) * (w.x - x0) / (x1 - x0); if (!w.open.some(o => y >= o[0] && y <= o[1])) return false; }
  for (const s of [CEIL, UP]) if ((y0 - s) * (y1 - s) < 0) { const x = x0 + (x1 - x0) * (s - y0) / (y1 - y0); if (x < H.slab.hole[0] || x > H.slab.hole[1]) return false; }
  return true;
}
const batFor = (l, x, y, s) => ({ x: l.x + (x - l.x) / s, y: l.y + (y - l.y) / s, z: l.z - l.z / s });
const WALL = .15, KEYS = ['stern', 'mond'], KNOWN = ['place', 'board', 'lock', ...H.hooks.map(h => h.id)];
const lampRoom = l => roomAt(l.x, l.y), high = l => l.id === 'leuchter';
/** What the finger takes hold of when it goes down: the head of the count, or the bat. */
export const anchor = w => w.lead >= 0 ? { x: w.head.x, y: w.head.y } : { x: w.bat.x, y: w.bat.y };
/** Hand strength at any point for the leading lamp. */
export const handAt = (w, x, y, torch = w.man.torch) => w.lead < 0 ? 0 : strength(H, w.lamps, w.lead, x, y, w.cart.x, w.moon, torch);

export function createWorld({ from = null, room = null, night = null } = {}) {
  const les = NIGHTS[night] || null; if (les) { from = null; room = les.room; } // one of the short nights before the castle
  const w = {
    t: 0, clock: 0, lamps: H.lamps.map(l => ({ id: l.id, x: l.x, y: l.y, z: l.z, cd: l.cd, on: false, since: 0, last: -99 })),
    lead: -1, want: { x: 0, y: 0 }, head: { x: 0, y: 0 }, h: 0, s: 1, floor: 0, ready: false,
    bat: { x: 0, y: 0, z: TUNE.air, vx: 0, vy: 0, mode: 'hang' }, arm: { out: 0, side: 1, x: 0, y: 0, k: 0, reach: null },
    held: null, things: {}, cart: { x: H.cart.x }, moon: 1, locks: { kasten: false, schlossStern: false, schlossMond: false }, turning: null,
    man: { x: H.chair.x, y: 0, dir: 1, mode: 'sit', goal: null, alarm: 0, torch: { on: false, x: H.chair.x + 1.6, y: TUNE.beamY, r: TUNE.beam }, carries: [], sees: null, tm: 0, seen: 0, beam: 0, eye: 0, calm: 0, wide: 0, walked: 0, foot: 0, quiet: false, noises: [], dir0: 1, round: null, hmd: false },
    visited: {}, over: null, events: [], first: false, les, dress: null,
    auto: null, inp: null, above: 0, up: 0, calm: 0, tug: -99, last: { x: 0, y: 0 }, free: null, push: 0, pushed: 0, bumped: -99, pale: 0, place: null, grip: 0, tm: 0, was: { torch: false, cart: false },
  };
  for (const o of H.things) w.things[o.id] = { x: o.x, y: o.y, at: 'place', vy: 0 };
  const put = (id, at, x, y) => { w.things[id] = { x, y, at, vy: 0 }; }, lock = id => { const l = LOCK[id]; w.locks[id] = true; put(l.thing, 'lock', l.x, l.y); }, hook = (id, h) => { const k = H.hooks.find(a => a.id === h); put(id, h, k.x, k.y); };
  const start = room || (from ? 'kammer' : null);
  if (from) {
    w.clock = from.clock > 0 ? +from.clock : 0; w.cart.x = clamp(+from.cart || H.cart.x, H.cart.x, H.cart.max); Object.assign(w.locks, from.locks); Object.assign(w.visited, from.visited);
    for (const id in from.things || {}) { const o = from.things[id]; if (w.things[id] && o && KNOWN.includes(o.at) && Number.isFinite(o.x) && Number.isFinite(o.y)) put(id, o.at, o.x, o.y); }
  } else if (!les && room && room !== 'kammer' && room !== 'treppe') { lock('kasten'); if (room === 'sarg') { hook('stern', 'H1'); hook('mond', 'H2'); } }
  const r = ROOM[start || 'kammer'], b = w.bat;
  b.x = r.id === 'treppe' ? 5.2 : r.id === 'kueche' ? 8.6 : r.id === 'sarg' ? 10 : r.x0 + 1.3; b.y = r.y1 - .15;
  w.lamps[1].on = true; if (!from && !les && (!room || room === 'kammer')) { w.first = true; w.man.round = 'due'; } // first night: his first round is a harmless one
  w.want.x = b.x; w.want.y = b.y; w.head.x = b.x; w.head.y = b.y; w.inp = { x: b.x, y: b.y }; w.visited[r.id] = true; w.arm.x = b.x; w.arm.y = b.y; if (les) school(w, les);
  return w;
}
/** One of the short nights: a single thing to fetch, everything else is not there. */
function school(w, les) {
  const m = w.man; for (const id in w.things) if (id !== 'hebel' || !les.lever) w.things[id] = { x: -99, y: 0, at: 'lock', vy: 0 }; w.things[les.id] = { x: les.x, y: les.y, at: 'place', vy: 0 };
  if (les.man === 'away') { m.away = true; m.x = 99; w.lamps[1].on = false; }
  if (les.man === 'tea') w.things[les.id].at = 'table';
  if (les.man === 'comes') { const l = w.lamps[0]; l.on = true; l.since = 99; m.x = 7.75; m.dir = -1; m.mode = 'walk'; m.torch.on = true; m.torch.x = 6.4; m.carries = [les.id]; w.things[les.id].at = 'caretaker'; w.bat.x = 2; w.bat.y = 2; w.bat.mode = 'fly'; self(w, 0); w.auto.x = w.inp.x = w.want.x; w.auto.y = w.inp.y = w.want.y; }
}
/** He puts it on. The house holds its breath until it sits. */
function dress(w, say) {
  const d = w.dress, a = w.arm, u = w.h / .92, [x, y] = CLOTHES[w.les.id].at, k = Math.min(1, (d.p += DT / TUNE.dress) / .7), e = k * k * (3 - 2 * k), o = w.things[w.les.id];
  o.x = a.x = d.x + (w.head.x + x * u - d.x) * e; o.y = a.y = d.y + (w.head.y - y * u - d.y) * e; w.bat.vx = w.bat.vy = 0;
  if (d.p >= 1) { o.at = 'worn'; w.held = null; a.out = 0; w.over = 'worn'; say('worn', { id: w.les.id, x: o.x, y: o.y }); }
}
export function snapshot(w) {
  const things = {}, taken = [];
  for (const id in w.things) { const o = w.things[id]; if (['place', 'lock', 'board'].includes(o.at) || o.at[0] === 'H') { things[id] = { x: o.x, y: o.y, at: o.at }; if (o.at === 'board') taken.push(o.x); } }
  for (const id in w.things) if (!things[id]) { if (id === 'hebel') things[id] = { x: THING[id].x, y: THING[id].y, at: 'place' }; else { const s = slot(w, things); things[id] = { x: s.x, y: s.y, at: 'board' }; } }
  return JSON.parse(JSON.stringify({ v: 2, clock: w.clock, locks: w.locks, visited: w.visited, cart: w.cart.x, things }));
}
const slot = (w, things = w.things) => H.board.find(s => !Object.values(things).some(o => ['place', 'board'].includes(o.at) && o.x === s.x && o.y === s.y)) || H.board[2];

/** One tick. input: { x, y, tap } */
export function step(w, input) {
  w.events = []; const b = w.bat; if (w.over) return w;
  w.t++; w.clock += DT; const say = (e, o = {}) => w.events.push({ e, x: b.x, y: b.y, ...o });
  if (w.dress) { dress(w, say); return w; }
  moonAndLamps(w, say); wish(w, input || {}, say); fly(w, say); hand(w, say); falling(w, say); caretaker(w, say);
  if (b.mode !== 'caught') { w.visited[roomAt(b.x, b.y)] = true; if (w.lead >= 0) w.visited[roomAt(w.head.x, w.head.y)] = true; if (w.arm.out > .5) w.visited[roomAt(w.arm.x, w.arm.y)] = true; }
  return w;
}
function moonAndLamps(w, say) {
  const p = w.clock - H.moon.period * Math.floor(w.clock / H.moon.period), [a, z] = H.moon.cloud, on = p < a || p >= z + .4;
  if (w.moon === 1 && !on) say('cloud', { on: true }); if (w.moon === 0 && p >= z) say('cloud', { on: false });
  w.moon = clamp(w.moon + (p < a || p >= z ? DT : -DT) / .4, 0, 1);
  for (const l of w.lamps) l.since = l.on ? l.since + DT : 0;
}
function light(w, i, on, by, say) { // a lamp that flickers calls him almost at once
  const l = w.lamps[i]; if (l.on === on) return; l.on = on; l.since = on && by === 'bat' && w.clock - l.last < TUNE.flicker ? Math.max(0, TUNE.notice[l.id] - TUNE.alert) : on && w.les?.quick ? Math.max(0, TUNE.notice[l.id] - w.les.quick) : 0; l.last = w.clock; say('light', { lamp: l.id, on, by, x: l.x, y: l.y });
  if (by === 'lever') self(w, i, true); else if (by === 'bat' && on) self(w, i);                 // a small count appears by himself, until the wish moves
  else if (!on && (w.lead === i || by === 'bat')) self(w, -1); // the bat flutters up to the ceiling by itself
}
/** The wished point jumps: under a new lamp, or up to the ceiling. The old input counts again only once it changes. */
function self(w, i, tall) {
  const l = w.lamps[i], b = w.bat, r = ROOM[roomAt(b.x, b.y)]; w.auto = { x: w.inp.x, y: w.inp.y, lamp: i }; w.above = 0;
  if (l) { w.want.x = tall ? l.x - .4 : l.id === 'biblio' ? 3.2 : l.x; w.want.y = ROOM[lampRoom(l)].y0 + (tall ? 4.4 : small(l) + .1); } // in the library beside the moonlight, where he is born black
  else { w.want.x = clamp(b.x, r.x0 + .4, r.x1 - .4); w.want.y = r.y1 - .15; }
}
/** Takes the input over into w.want. w.want is always the point really headed for (the finger of the shell follows it). */
function wish(w, inp, say) {
  const b = w.bat, p = w.inp, q = { x: Number.isFinite(inp.x) ? clamp(quant(inp.x), .2, H.w - .2) : p.x, y: Number.isFinite(inp.y) ? clamp(quant(inp.y), .1, H.h - .05) : p.y };
  if (inp.tap && b.mode !== 'caught' && b.mode !== 'toCoffin' && b.mode !== 'coffin') tap(w, quant(inp.tap.x), quant(inp.tap.y), say);
  w.up = clamp(Math.min(q.y - p.y, q.y - w.want.y), 0, 9); w.inp = q; if (b.mode !== 'fly' && b.mode !== 'hang') return;
  if (w.auto) { if (dist(q.x, q.y, w.auto.x, w.auto.y) > .15 || dist(q.x, q.y, w.want.x, w.want.y) < .5) w.auto = null; else return; }
  w.want.x = q.x; w.want.y = q.y;
  if (w.lead < 0) { // in the dark: storeys change through the stairwell, or when the wish is clearly in the other one
    const side = b.x <= 4 ? 0 : b.x >= 8 ? 1 : -1; let y = q.y;
    if (q.x <= 4 || q.x >= 8) { const up = side === (q.x <= 4 ? 0 : 1) ? (b.y > 3.1 ? y > CEIL - TUNE.storey : y > UP + TUNE.storey) : y > 3.1; y = up ? Math.max(y, UP + .25) : Math.min(y, CEIL - .15); }
    w.want.y = Math.min(y, H.h - .15);
  }
}
const small = l => high(l) ? TUNE.smallHigh : TUNE.small;
/** Where the head stands for a wish: sideways and downwards the edge of the light holds him, top = how high the light goes there. */
function inLight(l, x, y) {
  const r = ROOM[lampRoom(l)], lo = r.y0 + small(l), hi = r.y0 + 5.45, cx = high(l) ? clamp(x, 4.15, 7.85) : clamp(x, .25, 11.75), d = l.x > cx ? 1 : -1;
  const lit = (px, py) => lux(H, l, px, py, 0) > 0; let px = cx; // lit columns reach from the floor up to some height
  while (!lit(px, lo)) { px += d / 8; if ((l.x - px) * d < 0) return null; } for (let i = 0; i < 3 && px !== cx && lit(px - d / 32, lo); i++) px -= d / 32;
  const want = Math.max(lo, Math.min(y, hi)); let top = want; if (!lit(px, want)) { top = lo; for (let a = (want - lo) / 2, i = 0; i < 8; i++, a /= 2) if (lit(px, top + a)) top += a; }
  return { x: px, y: Math.min(top, r.y0 + TUNE.tall), top };
}
function choose(w) {
  const q = w.want, only = w.auto ? w.auto.lamp : null; if (only !== null && only < 0) return [-1, null];
  const forced = only !== null && w.lamps[only].on, L = forced && only !== w.lead ? null : w.lamps[w.lead], own = L && L.on ? inLight(L, q.x, q.y) : null; let best = -1, at = null, e = 0;
  if (own) {
    w.above = q.y > own.top ? Math.min(w.above + w.up, q.y - own.top) : 0;
    if (w.above <= TUNE.edge * (w.held ? 1.6 : 1) && q.y < own.top + .7) { best = w.lead; at = own; }
    else { q.y = Math.max(q.y, own.top + TUNE.edge * 1.6); w.above = 0; return [-1, null]; }                 // pulled up out of the light: hidden
    const d = q.x - own.x, side = d > 0 ? 1 : -1; if (abs(d) > .004) { if (side * w.push < 0) w.push = w.pushed = 0; w.push += clamp(d, -.1, .1); w.edge = own.x; } else if (abs(own.x - w.edge) > .1) w.push = w.pushed = 0;
  } else w.push = w.pushed = 0;
  const own2 = own && (w.held || abs(w.push) < TUNE.over); // he never slips into another light by himself: only pushing on beyond the edge takes him there, and never into the room of the caretaker
  if (!own2) w.lamps.forEach((l, i) => { if (!l.on || i === w.lead && own || forced && i !== only || own && roomAt(w.man.x, w.man.y + 1) === lampRoom(l)) return; const p = inLight(l, q.x, q.y); if (!p || dist(p.x, p.y, q.x, Math.max(q.y, ROOM[lampRoom(l)].y0 + small(l))) > .1 && !lux(H, l, q.x, q.y, 0)) return; const v = lux(H, l, q.x, q.y, 0); if (v > e) { best = i; at = p; e = v; } });
  if (own && best === w.lead) { q.x = at.x; q.y = q.y > at.top ? at.top + w.above : Math.max(q.y, at.y); } else w.push = w.pushed = 0;
  return [best, at];
}
/** Flies towards a point, through the doors where a wall is in between. */
function flyTo(w, x, y, z, v) {
  const b = w.bat, here = roomAt(b.x, b.y), there = roomAt(x, y); let tx = x, ty = y;
  if (here !== there) {
    const through = here === 'treppe' ? ROOM[there] : ROOM[here], c = through.x0 === 0 ? 4 : 8, out = here === 'treppe' ? (c === 4 ? -1 : 1) : (c === 4 ? 1 : -1), o = through.y0 === 0 ? [0, 2.2] : [3.2, 5.4];
    const yy = there === 'treppe' || here === 'treppe' ? b.y + (y - b.y) * clamp((c - b.x) / ((x - b.x) || 1), 0, 1) : b.y; tx = c + out * .12; ty = clamp(yy, o[0] + .25, o[1] - .15);
    if (abs(b.x - c) < .3 && (b.y < o[0] + .05 || b.y > o[1] - .05)) tx = b.x; // first to the height of the door
  }
  const dx = tx - b.x, dy = ty - b.y, dz = z - b.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), m = v * DT, k = d <= m ? 1 : m / d; b.vx = dx * k / DT; b.vy = dy * k / DT; b.x += dx * k; b.y += dy * k; b.z += dz * k;
  return dist(b.x, b.y, x, y) < .02;
}
function fly(w, say) {
  const b = w.bat;
  if (b.mode === 'caught') { b.vx = b.vy = 0; w.lead = -1; return; }
  if (b.mode === 'coffin') { b.vx = b.vy = 0; w.lead = -1; if ((w.tm += DT) > TUNE.lid) { w.over = 'won'; say('won'); } return; }
  if (b.mode === 'toCoffin') { w.lead = -1; if (flyTo(w, w.goalTap.x, w.goalTap.y, TUNE.air, TUNE.bat)) { b.mode = 'coffin'; w.tm = 0; } return; }
  if (b.mode === 'toKnob') { const g = w.goalTap; w.lead = -1; if (flyTo(w, g.x, g.y, g.peck ? .4 : 2.2, TUNE.bat)) { if (g.peck) { b.mode = 'fly'; w.want.x = g.back.x; w.want.y = g.back.y; w.auto = { x: w.inp.x, y: w.inp.y, lamp: g.lead }; say('nope', { id: g.peck, x: g.x, y: g.y }); } else { b.mode = 'knob'; w.tm = 0; } } return; }
  if (b.mode === 'knob') { b.vx = b.vy = 0; if ((w.tm += DT) >= TUNE.click) { const i = w.goalTap.lamp, on = !w.lamps[i].on; say('knob', { lamp: w.lamps[i].id, on }); w.lead = -1; b.mode = 'fly'; light(w, i, on, 'bat', say); } return; }
  const [i, at] = choose(w), old = w.lead;
  if (i >= 0) {
    const l = w.lamps[i], fl = ROOM[lampRoom(l)].y0;
    if (i !== old) { if (old < 0 || !w.lamps[old].on || lux(H, l, w.head.x, w.head.y, 0) <= 0) { w.head.x = at.x; w.head.y = at.y; } w.ready = false; w.arm.out = 0; }
    if (abs(w.push - w.pushed) > .25 && w.t - w.bumped > 30 && abs(w.head.x - at.x) < .15) { w.pushed = w.push; w.bumped = w.t; say('bump', { x: w.head.x, y: w.head.y, side: w.push > 0 ? 1 : -1 }); }
    w.lead = i; b.mode = 'fly'; const dx = at.x - w.head.x, dy = at.y - w.head.y, d = Math.sqrt(dx * dx + dy * dy), v = Math.min(w.held === 'cart' ? TUNE.cart : TUNE.head, d * TUNE.ease) * DT, k = d < .002 ? 1 : v / d;
    w.head.x += dx * k; w.head.y += dy * k; w.floor = fl; w.h = Math.max(w.head.y - fl, small(l) * .9); w.s = w.h / TUNE.unit;
    const p = batFor(l, w.head.x, w.head.y, w.s); flyTo(w, p.x, p.y, p.z, TUNE.bat); if (dist(b.x, b.y, p.x, p.y) + abs(b.z - p.z) < .2) w.ready = true; return;
  }
  w.lead = -1; w.ready = false; const g = w.want, r = ROOM[roomAt(g.x, g.y)], was = b.mode, there = flyTo(w, g.x, g.y > r.y1 - .4 ? r.y1 - .15 : g.y, TUNE.air, TUNE.bat);
  b.mode = b.y > r.y1 - .2 && abs(b.x - g.x) < .3 ? 'hang' : 'fly'; if (b.mode === 'hang' && was !== 'hang') say('hang');
  const c = H.coffin; if (open(w) && b.x > c.x0 && b.x < c.x1 && b.y < c.y1 && b.y > c.y0) coffin(w);
}
const open = w => w.locks.schlossStern && w.locks.schlossMond;
function coffin(w) { w.goalTap = { x: (H.coffin.x0 + H.coffin.x1) / 2, y: H.coffin.y0 + .75 }; w.bat.mode = 'toCoffin'; w.auto = null; }

const shoulder = w => ({ x: w.head.x, y: w.floor + w.h * TUNE.shoulder });
/** Can the hand of the leading count get to this point (light or not is another question)? */
export function inReach(w, x, y, slack = 0) { if (w.lead < 0 || !w.ready) return false; const s = shoulder(w), low = y < w.floor + .35 && w.h < TUNE.bow && abs(x - s.x) <= TUNE.stoop + slack; return (low || dist(s.x, s.y, x, y) <= w.h * TUNE.reach + slack) && lux(H, w.lamps[w.lead], x, y, 0) > 0 && clear(s.x, s.y, x, y); }
const busy = (w, id) => Object.values(w.things).some(o => o.at === id);
function tap(w, x, y, say) {
  const c = H.coffin; let best = null, d = TUNE.tap;
  H.lamps.forEach((l, i) => { if (!l.knob) return; const a = Math.min(dist(x, y, l.knob.x, l.knob.y), dist(x, y, l.x, l.y) + .05); if (a < d) { d = a; best = i; } });
  if (best !== null) { if ((w.bat.mode === 'toKnob' || w.bat.mode === 'knob') && w.goalTap.lamp === best) return; letGo(w, say); const k = H.lamps[best].knob; w.goalTap = { x: k.x, y: k.y - .1, lamp: best }; w.bat.mode = 'toKnob'; w.auto = null; return; }
  if (x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 + .2 && open(w)) { letGo(w, say); coffin(w); return; }
  const it = thingAt(w, x, y); if (w.held) { if (it && it.id !== w.held && !hookNear(w)) say('poke', it); else letGo(w, say); return; } // whoever taps another thing does not mean the hand
  w.free = null; w.tug = w.t; if (!it) { const b = w.bat, m = w.man; return say('poke', { id: dist(x, y, b.x, b.y) < .4 ? 'bat' : w.lead >= 0 && dist(x, y, w.head.x, w.head.y) < .3 + .12 * w.h ? 'graf' : abs(x - m.x) < .4 && y > m.y && y < m.y + 1.9 ? 'man' : null, x, y }); }
  if (inReach(w, it.x, it.y)) return; if (roomAt(w.bat.x, w.bat.y) !== roomAt(it.x, it.y)) return say('poke', it);
  w.goalTap = { x: it.x, y: it.y, peck: it.id, back: { x: w.want.x, y: w.want.y }, lead: w.lead }; w.bat.mode = 'toKnob'; w.auto = null; // she tries it herself, but she has no hands
}
/** Something the bat has no hands for: keys and lever, the box, the dark chandelier. */
function thingAt(w, x, y) {
  let best = null, d = .45; const look = (id, a, b) => { const e = dist(x, y, a, b); if (e < d) { d = e; best = { id, x: a, y: b }; } };
  for (const id in w.things) { const o = w.things[id]; if (!['lock', 'caretaker', 'fall', 'table'].includes(o.at)) look(id, o.x, o.y); } if (!w.lamps[2].on) { look('kasten', LOCK.kasten.x, LOCK.kasten.y); look('leuchter', H.lamps[2].x, H.lamps[2].y - .3); } return best;
}
function hookNear(w) { if (w.held === 'hebel') return null; /* hooks are for keys: the lever would hang where the chamber lamp never gets */ let best = null, d = 99; for (const k of H.hooks) { if (busy(w, k.id) || !inReach(w, k.x, k.y)) continue; const e = dist(w.arm.x, w.arm.y, k.x, k.y); if (e < d) { d = e; best = k; } } return best; }
function letGo(w, say) {
  if (!w.held) return; if (w.held === 'cart') { w.free = 'cart'; w.held = null; return; }
  const k = hookNear(w); if (k) { const o = w.things[w.held]; o.at = k.id; o.x = k.x; o.y = k.y; say('hook', { id: w.held, hook: k.id, x: k.x, y: k.y }); w.free = 'hooks'; w.from = w.head.x; w.held = null; w.turning = null; w.arm.x = k.x; w.arm.y = k.y; } else { w.free = w.held; drop(w, say); }
}
function drop(w, say) { const id = w.held; w.held = null; w.turning = null; w.pale = 0; if (!id || id === 'cart') return; const o = w.things[id]; o.at = 'fall'; o.vy = 0; o.x = clamp(o.x, WALL, H.w - WALL); say('drop', { id, x: o.x, y: o.y }); }

/** Where he carries a thing: at arm's length, nearer to the body where walls are in the way or other light would make the hand pale. */
function carry(w) {
  const s = shoulder(w), y = s.y + w.h * .02, room = d => d > 0 ? H.w - WALL - s.x : s.x - WALL; if (room(w.arm.side) < w.h * .2 && room(-w.arm.side) > room(w.arm.side)) w.arm.side = -w.arm.side; // at the outer wall the arm goes to the other side
  let best = { x: clamp(s.x, WALL, H.w - WALL), y }; for (const k of [0, .06, .12, .2, .3, .4]) { const x = s.x + w.arm.side * w.h * k; if (x > WALL && x < H.w - WALL && clear(s.x, s.y, x, y) && handAt(w, x, y, null) >= (k ? HOLD : 0)) best = { x, y, ok: k > 0 }; } return best;
}
function hand(w, say) {
  const a = w.arm, b = w.bat; w.was.cart = false; w.calm = w.lead >= 0 && w.ready && dist(w.head.x, w.head.y, w.last.x, w.last.y) < DT ? w.calm + DT : 0; w.last = { x: w.head.x, y: w.head.y };
  if (w.lead < 0 || !w.ready || b.mode === 'caught') { if (w.held) drop(w, say); a.out = Math.max(0, a.out - DT / .12); a.k = 0; a.reach = null; w.turning = null; w.free = null; if (w.lead >= 0) { const s = shoulder(w); a.x = s.x; a.y = s.y; } else a.out = 0; torchOn(w, say); return; }
  const s = shoulder(w), R = w.h * TUNE.reach, L = w.lamps[w.lead]; if (a.out <= 0) { a.x = s.x; a.y = s.y; }
  if (w.free === 'hooks') { if (abs(w.head.x - w.from) > 1) w.free = null; } else if (w.free && w.held !== w.free) { const p = w.free === 'cart' ? grip(w) : w.things[w.free]; if (!inReach(w, p.x, p.y, .15)) w.free = null; }
  let tx = s.x, ty = s.y, goal = null, out = false;
  const holdCart = w.held === 'cart';
  if (holdCart) { const p = grip(w), nx = clamp(w.head.x + w.grip - H.cart.w - H.cart.grip.dx, H.cart.x, H.cart.max), d = clamp(nx - w.cart.x, -TUNE.cart * DT, TUNE.cart * DT); w.cart.x += d; w.was.cart = abs(d) > .002; if (w.was.cart !== !!w.cart.moving) { w.cart.moving = w.was.cart; say('cart', { moving: w.was.cart, x: p.x, y: p.y }); } const q = grip(w); tx = q.x; ty = q.y; a.x = tx; a.y = ty; goal = 'cart'; out = true; if (!inReach(w, tx, ty, .1)) { w.held = null; w.free = 'cart'; goal = null; } }
  else {
    if (w.cart.moving) { w.cart.moving = false; say('cart', { moving: false }); }
    if (w.held) { // carry, or on to the lock that fits
      const l = LOCK[THING[w.held].fits]; if (!w.locks[l.id] && inReach(w, l.x, l.y) && w.free !== w.held) { goal = l.id; tx = l.x; ty = l.y; } else { const p = carry(w); tx = p.x; ty = p.y; goal = w.held; } out = true;
    } else {
      let best = -1; const look = (id, x, y, near) => { if (id === w.free || !inReach(w, x, y) || (near && dist(s.x, s.y, x, y) > near)) return; const v = (handAt(w, x, y) >= HOLD ? 10 : 1) + (id === a.reach ? .3 : 0) - (near ? 5 : 0) + 1 / (1 + dist(s.x, s.y, x, y)); if (v > best) { best = v; goal = id; tx = x; ty = y; } };
      for (const id in w.things) { const o = w.things[id]; if (['hand', 'fall', 'lock', 'caretaker', 'table'].includes(o.at)) continue; if (w.free === 'hooks' && o.at[0] === 'H') continue; look(id, o.x, o.y); }
      const c = LOCK.kasten; if (w.locks.kasten && !w.lamps[2].on) look('kasten', c.x, c.y);
      const g = grip(w); look('cart', g.x, g.y, R * .95); out = !!goal;
    }
    const v = (TUNE.hand + TUNE.head) * DT, dx = tx - a.x, dy = ty - a.y, d = Math.sqrt(dx * dx + dy * dy), k = d <= v ? 1 : v / d; a.x += dx * k; a.y += dy * k;
    if (goal && goal !== w.held && abs(a.x - s.x) > .05) a.side = a.x > s.x ? 1 : -1;
  }
  a.reach = goal && goal !== w.held ? goal : holdCart ? 'cart' : null; a.out = out ? clamp(dist(a.x, a.y, s.x, s.y) / R, .15, 1) : Math.max(0, a.out - DT / .12); a.k = a.out > 0 ? handAt(w, a.x, a.y) : 0;
  const cut = torchOn(w, say), firm = a.k >= HOLD && !cut, there = goal && dist(a.x, a.y, tx, ty) < .04;
  if (w.held) {
    if (w.held !== 'cart') { const o = w.things[w.held]; o.x = a.x; o.y = a.y; }
    w.pale = firm ? 0 : w.pale + DT; if (cut || w.pale > TUNE.fade) { say('fade', { id: w.held, x: a.x, y: a.y }); if (w.held === 'cart') w.held = null; else if (!cut && hookNear(w)) letGo(w, say); else drop(w, say); w.pale = 0; }
  } else if (goal && there && firm && out && !(w.things[goal]?.at[0] === 'H' && w.t - w.tug > 30 && w.calm < TUNE.dwell)) { // from a hook: tap, or wait; whoever only passes takes nothing with him
    if (goal === 'cart') { w.held = 'cart'; w.grip = grip(w).x - w.head.x; say('grab', { id: 'cart', x: a.x, y: a.y }); }
    else if (w.things[goal]) { w.held = goal; w.things[goal].at = 'hand'; w.things[goal].heard = false; w.free = null; w.pale = 0; say('grab', { id: goal, x: a.x, y: a.y }); if (goal === w.les?.id) w.dress = { p: 0, x: a.x, y: a.y }; goal = null; }
  }
  // locks and the lever
  if (goal && LOCK[goal] && there && firm && (w.held || goal === 'kasten')) {
    const l = LOCK[goal]; if (!w.turning || w.turning.id !== goal) { w.turning = { id: goal, p: 0 }; say('turn', { id: goal, x: l.x, y: l.y }); }
    w.turning.p += DT / (l.hold || TUNE.lever);
    if (w.turning.p >= 1) { w.turning = null; if (w.held) { const o = w.things[w.held]; o.at = 'lock'; o.x = l.x; o.y = l.y; w.locks[goal] = true; w.held = null; say('lock', { id: goal, x: l.x, y: l.y }); if (w.first && goal === 'kasten') for (const o of w.lamps) o.since = Math.min(o.since, Math.max(0, TUNE.notice[o.id] - TUNE.tea)); } // the first giant gets a moment before anybody stirs
      if (goal === 'kasten') light(w, 2, true, 'lever', say); }
  } else w.turning = null;
}
const grip = w => ({ x: w.cart.x + H.cart.w + H.cart.grip.dx, y: H.cart.floor + H.cart.grip.dy });
/** Is the arm cut by the torch? Any point between shoulder and hand counts. */
function torchOn(w, say) {
  const t = w.man.torch, a = w.arm; let hit = false, cut = false;
  if (t.on && w.lead >= 0 && w.ready) { const s = shoulder(w), rr = t.r * t.r; if (a.out > 0) for (let i = 1; i <= 6; i++) { const x = s.x + (a.x - s.x) * i / 6, y = s.y + (a.y - s.y) * i / 6; if ((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y) < rr) cut = true; } hit = cut || dist(t.x, t.y, w.head.x, w.head.y) < t.r || dist(t.x, t.y, s.x, s.y) < t.r; }
  if (hit && !w.was.torch) say('wipe', { x: t.x, y: t.y }); w.was.torch = hit; return cut;
}
function falling(w, say) {
  for (const id in w.things) { const o = w.things[id]; if (o.at !== 'fall') continue; const fl = (o.x <= 4 || o.x >= 8) && o.y > 3.1 ? UP : 0; o.vy -= FALL * DT; const was = o.y; o.y += o.vy * DT;
    const k = id !== 'hebel' && H.hooks.find(k => was >= k.y && o.y < k.y && abs(o.x - k.x) < .3 && !busy(w, k.id)); if (k) { o.at = k.id; o.x = k.x; o.y = k.y; o.vy = 0; say('hook', { id, hook: k.id, x: k.x, y: k.y }); continue; } // a key that falls past a hook stays there
    if (o.y <= fl + .3) { o.y = fl + .3; o.vy = 0; o.at = 'floor'; say('clang', { id, x: o.x, y: o.y }); if (!w.man.quiet && !w.man.deaf) { o.heard = true; w.man.noises.push({ id, x: o.x, y: fl }); w.man.wide = TUNE.awake; } } }
}

// ---- the caretaker ----
const T = TUNE, st = H.stairs;
function walkTo(w, gx, gy, say) { // one path through the house: ground floor, stairs, upper floor
  const m = w.man, up = gy > 1; let tx = gx, ty = m.y;
  if (m.y > 0 && m.y < UP) { tx = up ? st.x1 : st.x0; ty = up ? UP : 0; } else if (up !== m.y > 1) { const f = up ? st.x0 : st.x1; if (abs(m.x - f) > .01) tx = f; else { tx = up ? st.x1 : st.x0; ty = up ? UP : 0; } }
  const dx = tx - m.x, dy = ty - m.y, d = Math.sqrt(dx * dx + dy * dy), v = T.walk * DT; if (d > .001) { if (abs(dx) > .01) m.dir = dx > 0 ? 1 : -1; const k = d <= v ? 1 : v / d; m.x += dx * k; m.y += dy * k; if (k === 1) m.y = ty; m.walked += d * k; } else m.y = ty; // a rest of 1e-14 must not count as standing on the stairs
 
  if (Math.floor(w.t * 11 / 300) > Math.floor((w.t - 1) * 11 / 300)) { m.foot = 1 - m.foot; say('step', { foot: m.foot, x: m.x, y: m.y }); } // 132 a minute, the beat of the music
  return abs(m.x - gx) < .02 && abs(m.y - gy) < .02;
}
const sameWay = (m, x) => (x - m.x) * m.dir > -.1;
const seeable = (m, x, y, far) => sameWay(m, x) && dist(m.x, m.y + T.eye, x, y) <= far && (abs(m.x - 6) < 2 || abs(x - 6) < 2 || (y > 3.1) === (m.y > 1.6)) && clear(m.x, m.y + T.eye, x, y);
export const batLit = w => w.lamps.some(l => l.on && lux(H, l, w.bat.x, w.bat.y, w.bat.z) > 0);
function inBeam(w) { const m = w.man, t = m.torch, b = w.bat; if (!t.on || !clear(m.x, m.y + 1.1, b.x, b.y) || m.mode === 'stare' && w.lead < 0 && b.mode === 'hang') return false; /* he still stares at the wall and takes her for a moth */ if (dist(b.x, b.y, t.x, t.y) < t.r) return true; const hx = m.x + .3 * m.dir, hy = m.y + 1.1, dx = t.x - hx, dy = t.y - hy, k = ((b.x - hx) * dx + (b.y - hy) * dy) / ((dx * dx + dy * dy) || 1); return k > 0 && k < 1 && dist(b.x, b.y, hx + dx * k, hy + dy * k) < t.r * (.15 + .85 * k); }
/** The point of the count that he really sees, or null. */
const seen = w => { const m = w.man; return w.lead >= 0 && w.ready && [[w.head.x, w.head.y], w.arm.out > .3 ? [w.arm.x, w.arm.y] : null, [w.head.x, w.floor + w.h * .5]].find(p => p && seeable(m, p[0], p[1], T.seeCount)) || null; };
/** Does the net get there? Only on his own storey, and in the stairwell not up to the chandelier. */
function inNet(m, b) { const dy = b.y - m.y; return clear(m.x, m.y + T.eye, b.x, b.y) && (m.y > 0 && m.y < UP ? abs(b.x - m.x) < 1.2 && abs(dy - 1.3) < 1.7 : dy > -.2 && dy < 3); }
function look(w, say) { // what he sees
  const m = w.man, b = w.bat; m.sees = null; m.calm = Math.max(0, m.calm - DT); m.wide = Math.max(0, m.wide - DT); // wide awake after a clang or a hand on the wall
  if (m.quiet || b.mode === 'coffin' || b.mode === 'toCoffin') { m.seen = m.beam = m.eye = 0; m.alarm = 0; return; }
  const cnt = seen(w), near = dist(m.x, m.y + T.eye, b.x, b.y), net = inNet(m, b), note = () => { if (m.seen === 0 && m.beam === 0) say('note', { why: 'bat', x: m.x, y: m.y + 1.9 }); };
  const lit = (seeable(m, b.x, b.y, T.see) || (m.wide > 0 && abs(b.x - m.x) < 1 && abs(b.y - m.y - 1.5) < 1.5 && clear(m.x, m.y + T.eye, b.x, b.y))) && batLit(w), beam = m.mode !== 'sit' && inBeam(w);
  if (cnt && m.calm <= 0 && m.mode !== 'stare') { m.sees = 'count'; m.eye += DT / (.15 + .85 * Math.min(1, dist(m.x, m.y + T.eye, cnt[0], cnt[1]) / T.seeCount)); if (m.eye >= T.noteCount) { say('note', { why: 'count', x: m.x, y: m.y + 1.9 }); m.mode = 'stare'; m.tm = 0; m.eye = 0; m.wide = T.awake; m.stared = w.lead; } } else m.eye = Math.max(0, m.eye - DT);
  const bat = lit && ((m.mode !== 'stare' && !(cnt && m.calm <= 0)) || near < T.nose); if (bat || beam) { note(); m.sees = 'bat'; } // the count catches his eye first, unless the bat flies right before his nose
  const slack = m.x > 8 && m.y === 0 ? 1 : T.abroad; // at his own table, beside the keys, he is quickest
  m.seen = bat ? m.seen + DT / slack / (m.wide > 0 && near < T.nose ? T.seeWide : T.seeBat + T.seeFar * Math.min(1, near / T.see)) : Math.max(0, m.seen - DT); m.beam = beam ? m.beam + DT / slack / T.seeBeam : Math.max(0, m.beam - DT);
  if (m.seen >= 1 || m.beam >= 1) {
    if (net) { m.mode = 'catch'; m.tm = 0; m.alarm = 1; b.mode = 'caught'; m.by = m.beam >= 1 ? 'torch' : 'light'; say('caught'); return; }
    m.seen = Math.min(m.seen, T.half); m.beam = Math.min(m.beam, T.half); const g = m.goal; // too high or on the other storey: he goes there, unless he is about to take her the light anyway
    if (m.mode !== 'stare' && m.mode !== 'switch' && g?.kind !== 'bat' && !(g?.kind === 'light' && w.lamps[g.lamp].on)) { m.goal = { kind: 'bat', x: clamp(b.x, .6, 11.4), y: b.y > 3 ? UP : 0 }; m.mode = 'walk'; m.tm = 0; say('chase', { x: m.x, y: m.y + 1.9 }); }
  }
  if (m.goal?.kind === 'bat' && m.sees === 'bat') { m.goal.x = clamp(b.x, .6, 11.4); m.goal.y = b.y > 3 ? UP : 0; }
  m.alarm = clamp(Math.max(m.seen, m.beam, m.eye / T.noteCount * .5, m.mode === 'stare' ? .6 : 0, m.goal?.kind === 'bat' ? .7 : 0, m.mode === 'sit' ? soon(w) : 0), 0, 1);
}
const due = (w, i) => i !== 1 && w.lamps[i].on && w.lamps[i].since >= T.notice[w.lamps[i].id];
/** While he sits: from the moment he wonders about a light until he gets up for it, 0..0.9. */
const soon = w => { let a = 0; w.lamps.forEach((l, i) => { if (!l.on || i === 1) return; const n = T.notice[l.id], left = n - l.since; if (l.since >= T.wonder) a = Math.max(a, left < 2 ? .9 - .2 * left : .1 + .4 * (l.since - T.wonder) / (n - 2 - T.wonder)); }); return clamp(a, 0, .9); };
/** The first night: when the lever is taken (or the lamp has burnt for a while) he comes once, shines through the door of the chamber and goes back to his tea. He sees nothing on the way there and hears nothing until he sits. */
const strayed = w => w.lamps[3].on || KEYS.some(id => w.things[id].at !== 'place');
function caretaker(w, say) {
  const m = w.man, t = m.torch; if (w.over || m.away) return;
  if (w.bat.mode !== 'coffin' && w.bat.mode !== 'toCoffin' && m.mode !== 'catch') look(w, say); else m.alarm = 0;
  if (m.mode === 'catch') { m.tm += DT; const d = w.bat.x - m.x, v = 6 * DT; if (abs(d) > .5) { m.x += clamp(d, -v, v); m.dir = d > 0 ? 1 : -1; } if (abs(w.bat.x - 6) < 2 && w.bat.y < 3.1 && m.y > 0 && m.y < UP) m.y = Math.max(0, m.y - v); if (m.tm >= T.net) w.over = 'caught'; return aim(w, w.bat.x, w.bat.y); }
  if (m.round === 'due' && m.mode !== 'sit') m.round = null; if (m.round) { if (strayed(w)) { m.round = null; if (m.quiet) { m.quiet = false; m.goal = null; m.mode = 'walk'; } } else if (m.round === 'due' && m.mode === 'sit' && (w.held === 'hebel' || w.locks.kasten || due(w, 0))) { m.round = 'go'; m.quiet = true; m.tm = 0; say('note', { why: 'light', x: m.x, y: m.y + 1.9 }); } }
  if (m.quiet) return firstRound(w, say);
  if (m.mode === 'sit' && w.lamps.some((l, i) => i !== 1 && l.on && l.since >= T.wonder && l.since - DT < T.wonder)) say('hm', { why: 'light', x: m.x, y: m.y + 1.9 });
  if (t.on && !m.hmd && KEYS.some(id => { const o = w.things[id]; return o.at[0] === 'H' && dist(o.x, o.y, t.x, t.y) < t.r; })) { m.hmd = true; say('hm', { why: 'hook', x: m.x, y: m.y + 1.9 }); }
  if (m.mode !== 'stare' && !m.goal) plan(w, say);
  // a clang is more urgent than anything else
  if (m.noises.length && m.mode !== 'stare' && m.goal && !m.goal.id && m.goal.kind !== 'bring' && m.mode !== 'switch') { m.goal = null; plan(w, say); }
  w.lamps.forEach((l, i) => { if (i !== 1 && l.on && m.mode !== 'sit' && l.since < T.notice[l.id] - T.inSight && clear(m.x, m.y + T.eye, l.x, l.y) && roomAt(m.x, m.y + 1) === roomAt(l.x, l.y)) l.since = T.notice[l.id] - T.inSight; });
  const g = m.goal; let ax = m.x + m.dir * T.ahead, ay = m.y + T.beamY;
  if (m.mode === 'stare') { m.tm += DT; if (m.noises.some(n => abs(n.x - m.x) < 3 && abs(n.y - m.y) < .5)) m.tm = Math.max(m.tm, T.stare); // what falls at his feet he picks up at once
    m.sees = 'count'; const p = seen(w); if (p) m.at = { x: p[0], y: p[1] }; if (m.at) { ax = m.at.x; ay = m.at.y; } if (m.tm >= T.stare) { m.calm = T.calm; m.tm = 0; m.mode = g ? 'walk' : 'sit'; const i = m.stared; if (i !== 1 && w.lamps[i].on) w.lamps[i].since = Math.max(w.lamps[i].since, T.notice[w.lamps[i].id]); if (i === 1 && m.at && g?.kind !== 'noise' && abs(m.at.x - m.x) > 1) { m.goal = { kind: 'bat', x: clamp(m.at.x, 5, 11.4), y: 0 }; m.mode = 'walk'; say('chase', { x: m.x, y: m.y + 1.9 }); } } } // somebody is in his kitchen: he goes and looks
  else if (!g) { m.mode = 'sit'; m.dir = 1; m.at = null; }
  else if (g.kind === 'bat') { if (m.mode !== 'search') { m.mode = 'walk'; if (walkTo(w, g.x, g.y, say)) { m.mode = 'search'; m.tm = 0; m.span = T.search; } } }
  else if (g.kind === 'light') { if (m.mode !== 'switch' && m.mode !== 'search') { m.mode = 'walk'; if (walkTo(w, g.x, g.y, say)) { m.tm = 0; m.mode = w.lamps[g.lamp].on === (g.lamp !== 1) ? 'switch' : 'search'; m.span = T.look; } } }
  else if (g.kind === 'noise') { const o = w.things[g.id]; if (o.at === 'floor') { g.x = clamp(o.x - .3 * (o.x > m.x ? 1 : -1), .4, 11.6); g.y = o.y > 3 ? UP : 0; } if (m.mode !== 'search') { m.mode = 'walk'; if (walkTo(w, g.x, g.y, say)) { m.mode = 'search'; m.tm = 0; m.span = T.search; } } }
  else if (g.kind === 'bring') { m.mode = 'walk'; if (walkTo(w, g.x, g.y, say)) { if ((m.tm += DT) > T.tidy) { for (const id of g.ids) { const o = w.things[id]; if (id === w.les?.id) { o.at = 'place'; o.x = w.les.x; o.y = w.les.y; } else if (id === 'hebel') { o.at = 'place'; o.x = THING.hebel.x; o.y = THING.hebel.y; } else { const s = slot(w); o.at = 'board'; o.x = s.x; o.y = s.y; } say('board', { id, x: o.x, y: o.y }); m.carries = m.carries.filter(c => c !== id); } m.goal = null; m.tm = 0; } } else m.tm = 0; }
  else if (g.kind === 'home') { m.mode = 'home'; if (walkTo(w, H.chair.x, 0, say)) { m.goal = null; m.mode = 'sit'; m.dir = 1; m.hmd = false; if (m.deaf) { m.deaf = false; const o = w.things.hebel; if (o.at === 'floor' && o.x > 5.4) o.heard = true; for (const l of w.lamps) if (l.on) l.since = Math.max(0, (T.notice[l.id] || 0) - T.tea); } if (!w.les && !m.missed && !['place', 'board'].includes(w.things.stern.at)) { m.missed = true; say('hm', { why: 'board', x: m.x, y: m.y + 1.9 }); } } }
  if (m.mode === 'switch') { m.tm += DT; if (m.tm >= T.off) { const l = w.lamps[g.lamp]; if (g.lamp === 1 ? !l.on : l.on) light(w, g.lamp, g.lamp === 1, 'man', say); m.tm = 0; if (g.lamp === 1) { m.goal = null; m.mode = 'walk'; } else { m.mode = 'search'; m.span = T.puzzled; } } }
  if (m.mode === 'search') {
    m.tm += DT; const f = m.tm / m.span; m.dir = f < .35 || f > .8 ? m.dir0 : -m.dir0; ax = m.x + m.dir * T.ahead * (f < .5 ? .7 : 1);
    if (m.tm >= m.span * .15) for (const id in w.things) { const o = w.things[id]; if (o.at === 'floor' && (abs(o.x - m.x) < .9 && abs(o.y - .3 - m.y) < .3 || g?.id === id && g.y === m.y)) { o.at = 'caretaker'; o.heard = false; m.carries.push(id); say('pick', { id, x: o.x, y: o.y }); } }
    if (m.tm >= m.span) { if (g?.id && w.things[g.id].heard) w.things[g.id].heard = false; /* never twice for the same noise */ m.goal = null; m.tm = 0; m.mode = 'walk'; }
  } else m.dir0 = m.dir;
  for (const id of m.carries) { const o = w.things[id]; o.x = m.x - .2 * m.dir; o.y = m.y + .8; }
  if (w.les?.man === 'tea') { const o = w.things[w.les.id]; if (o.at === 'table' || o.at === 'place') o.at = m.mode === 'sit' || m.x > 9.2 && m.mode !== 'home' ? 'table' : 'place'; } // what lies before him on the table is his as long as he is there
  t.on = m.mode !== 'sit'; aim(w, ax, ay);
}
function aim(w, x, y) { // the circle glides, it never jumps
  const m = w.man, t = m.torch; if (!t.on && m.mode === 'sit') { t.x = m.x + m.dir * T.ahead; t.y = m.y + T.beamY; return; } t.on = true;
  x = clamp(x, .4, H.w - .4); const hy = m.y + 1.1; if (!clear(m.x, hy, x, y)) { let k = 1; while (k > .1 && !clear(m.x, hy, m.x + (x - m.x) * k, hy + (y - hy) * k)) k -= .1; x = m.x + (x - m.x) * k; y = hy + (y - hy) * k; } // his light ends at the wall
  const dx = x - t.x, dy = y - t.y, d = Math.sqrt(dx * dx + dy * dy), v = T.turn * DT, k = d <= v ? 1 : v / d; t.x += dx * k; t.y += dy * k;
}
function plan(w, say) {
  const m = w.man, had = m.mode; m.tm = 0; if (T.stays) m.noises = m.noises.filter(n => n.x > 8 && n.y === 0);
  const fallen = Object.keys(w.things).filter(id => w.things[id].at === 'floor');
  m.noises = m.noises.filter(n => { const o = w.things[n.id]; return !['caretaker', 'board', 'place', 'lock'].includes(o.at); });
  const lost = fallen.find(id => w.things[id].heard), n = m.noises.shift() || (lost && { id: lost, x: w.things[lost].x, y: w.things[lost].y > 3 ? UP : 0 }), go = (why) => { m.mode = 'walk'; if (had === 'sit' || why === 'noise') say('note', { why, x: m.x, y: m.y + 1.9 }); };
  if (n) { m.goal = { ...n, kind: 'noise' }; return go('noise'); }
  if (!w.lamps[1].on && w.lamps[1].since === 0 && m.y === 0 && m.x > 8) { if ((m.dark = (m.dark || 0) + DT) > T.notice.kueche || had !== 'sit') { m.dark = 0; m.goal = { kind: 'light', lamp: 1, x: 10.25, y: 0 }; go('light'); } return; }
  let best = -1, d = 1e9; w.lamps.forEach((l, i) => { if (T.stays || !due(w, i)) return; const up = i === 3, c = abs(m.x - l.x) + (up !== m.y > 1 ? 9 : 0); if (c < d) { d = c; best = i; } });
  if (best >= 0) { const l = H.lamps[best]; m.goal = { kind: 'light', lamp: best, x: l.knob ? l.knob.x : LOCK.kasten.x + .3, y: best === 3 ? UP : 0 }; return go('light'); }
  if (m.carries.includes(w.les?.id)) { m.goal = { kind: 'bring', ids: [w.les.id], x: w.les.x + .4, y: 0 }; return; } // the clothes go back to where he keeps them
  const lever = m.carries.filter(id => id === 'hebel'), keys = m.carries.filter(id => id !== 'hebel');
  if (lever.length) { m.goal = { kind: 'bring', ids: lever, x: THING.hebel.x + .4, y: 0 }; return; } if (keys.length) { m.goal = { kind: 'bring', ids: keys, x: H.board[0].x, y: 0 }; return; }
  for (const id of fallen) if (w.things[id].at === 'floor') { const o = w.things[id]; if (had !== 'sit' && roomAt(o.x, o.y) === roomAt(m.x, m.y + 1)) { m.goal = { kind: 'noise', id, x: o.x, y: o.y > 3 ? UP : 0 }; return; } }
  if (abs(m.x - H.chair.x) > .03 || m.y !== 0) m.goal = { kind: 'home' };
}
function firstRound(w, say) {
  const m = w.man; m.torch.on = true; m.mode = 'walk'; m.tm += DT; let ax = m.x + m.dir * T.ahead, ay = m.y + T.beamY;
  if (m.round === 'go') { if (walkTo(w, 5.7, 0, say)) { m.round = 'door'; m.tm = 0; m.free = 0; } }
  else if (m.round === 'door') { m.dir = -1; m.mode = 'search'; ax = m.x - T.ahead + .5; m.free = w.held === 'hebel' ? 0 : m.free + DT; if (!m.free) { const k = Math.min(1, m.tm / 1.2); ax = Math.max(Math.min(ax, w.arm.x), ax - m.tm * 1.6); ay += (clamp(w.arm.y, .8, 2) - ay) * k; } /* his light wanders into the chamber until it finds the arm with the lever */ if (m.tm > 1.2 && (m.free > .5 || m.tm > 4)) { m.quiet = false; m.round = null; m.deaf = true; m.dir = 1; m.goal = { kind: 'home' }; } } // from here on he sees again, but hears nothing until he sits
  aim(w, ax, ay);
}
export const clone = w => structuredClone(w);
