// Test room: the rules. Deterministic (60 Hz, seeded), knows nothing of drawing or sound; everything else listens to w.events.
// One law: in the light the bat has hands (her shadow, the count) but can be seen; in the shadow she is safe but can take nothing.
// The chain: lamp, cabinet, key, lock. A lamp calls the ghost after a while, everything her hands finish makes a noise and calls him at once (CALL), so every
// light is good for one thing, then she hides from him. The cabinet at A hides the key behind it and keeps the watch beside it in its shadow. The hat hangs free.
// The small lamp calls later but reaches only the cabinet at A and the door. Caught: he puts out the lamps, pushes the cabinet back, takes back the last thing.
// Metres, x to the right, y up. The picture uses the same shadows (quads), so what looks dark is dark.
export const DT = 1 / 60;
export const ROOM = { w: 6, h: 5.4, door: { x: 5.45, h: 2.5 }, table: { x0: 3.95, x1: 5.05, y: .8 }, cab: { w: 1, h: 2, A: 1.4, B: 3 }, shelf: { x0: .2, x1: .85, y: 1 } };
export const LAMP = { ceil: { x: 3.2, y: 4.9, r: 9 }, desk: { x: 4.6, y: 1.3, r: 2.7 } };
export const LANTERN = { ahead: .5, y: 1.4, r: 3.5 };
export const MOON = { slope: .9, half: .5, from: .6, to: 9, speed: .3 }; // a slow slanted stripe, it stays on a place for more than three seconds: |x + slope * y - c| < half
export const RULE = { hop: .15, per: .07, seen: 1.05, walk: 1.5, out: .55, warn: 1.5, lives: 3, caught: 1.5, meow: .8 };
export const CALL = { ceil: [6.6, 7.2], desk: [8.6, 9.4], noise: [1.45, 1.45] }; // seconds until he stands in the room after a lamp is switched on or something was taken or pushed; switching off does not send him away
/** The nights, from gentle to hard. short: he turns round in the middle, so one good place stays dark for the whole visit. tidy: whoever is caught has to push the cabinet again.
 *  twice: the second look. In a short night he puts the lantern out at the door, before it shines under the table. see: how far ahead the dots show what will be dark (seconds after he has come in; 99 the whole visit, 0 only what is dark now). */
export const NIGHTS = [
  { warn: 3, seen: 1.7, walk: 1.05, out: .9, away: [10, 16], ceil: [15, 17], desk: [17, 19], noise: [4, 4], short: true, tidy: false, twice: false, see: 99, extras: false },
  { warn: 3, seen: 2, walk: 1, out: .9, away: [10, 16], ceil: [14, 16], desk: [16, 18], noise: [3.8, 3.8], short: false, tidy: false, twice: false, see: 2.6, extras: false },
  { warn: 2.7, seen: 1.7, walk: 1.1, out: .8, away: [9, 15], ceil: [12, 14], desk: [14, 16], noise: [2.9, 2.9], short: false, tidy: false, twice: false, see: 1.5, extras: true },
  { warn: 1.9, seen: 1.15, walk: 1.45, out: .6, away: [8, 14], ceil: [8, 9], desk: [10, 11], noise: [2.1, 2.1], short: false, tidy: true, twice: true, see: 0, extras: true }];
/** The hat: whoever grabs at her shadow only gets the hat, once, and keeps it. The watch: once in every visit all clocks stop for so many seconds. */
export const STOP = 4;
export const NEED = { ceil: .2, desk: .2, push: 1.8, key: 1.8, uhr: 2, hut: 1.8, pet: 1.5, exit: 1.7 };
export const LOOT = { key: { x: 1.25, y: 1.45 }, uhr: { x: .5, y: 1.22 }, hut: { x: 5.35, y: 4.05 } };
const { abs, max, min, sqrt, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const stations = w => {
  const c = w.cab.x, s = {
    door: [5.35, 3], cord: [3.2, 3.85], desk: [4.6, 2.05], under: [4.6, .32],
    shelf: [.55, 1.4], cabT: [c, 2.27], cabR: [c + .85, 1], hook: [4.7, 4.2] };
  if (w.cab.at === 'B') { s.cabL = [c - .85, 1]; if (!w.cab.move) s.key = [1.15, 2.05]; } // at A the shelf is the place left of the cabinet; key: the niche behind it
  return s;
};

// ---- light ----
/** What throws shadows for a light at l: pieces of straight line [x0, y0, x1, y1]. In front of the cabinet only its top edge does. */
export function blockers(w, l) {
  const x0 = w.cab.x - .5, x1 = w.cab.x + .5, h = ROOM.cab.h, t = ROOM.table, out = [[t.x0, t.y, t.x1, t.y], [x0, h, x1, h]];
  if (!(l.x > x0 && l.x < x1 && l.y < h)) out.push([x0, 0, x0, h], [x1, 0, x1, h]);
  return out;
}
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
function cuts(l, p, s) { // does the way from l to p cross the piece s?
  const dx = p.x - l.x, dy = p.y - l.y, ex = s[2] - s[0], ey = s[3] - s[1], d = cross(dx, dy, ex, ey); if (abs(d) < 1e-9) return false;
  const t = cross(s[0] - l.x, s[1] - l.y, ex, ey) / d, u = cross(s[0] - l.x, s[1] - l.y, dx, dy) / d; return t > 0 && t < 1 && u >= 0 && u <= 1;
}
export const lantern = w => ({ x: clamp(w.ghost.x + w.ghost.dir * LANTERN.ahead, .15, 5.85), y: LANTERN.y, r: LANTERN.r });
/** All lights that burn now: { id, x, y, r } and for the moon the stripe c. */
export function lights(w) {
  const l = []; for (const id in LAMP) if (w.on[id]) l.push({ id, ...LAMP[id] });
  if (w.ghost.in && w.ghost.lit) l.push({ id: 'lantern', ...lantern(w) });
  if (w.moon.on) l.push({ id: 'moon', c: w.moon.c });
  return l;
}
export function shines(w, l, p) {
  if (l.id === 'moon') { if (abs(p.x + MOON.slope * p.y - l.c) >= MOON.half) return false; l = { x: p.x - MOON.slope * 40, y: p.y + 40 }; }
  else { if (hypot(p.x - l.x, p.y - l.y) > l.r) return false; if (l.id === 'ceil' && l.y - p.y < .2 * abs(p.x - l.x)) return false; }
  return !blockers(w, l).some(s => cuts(l, p, s));
}
export const lit = (w, p = w.bat) => lights(w).some(l => shines(w, l, p));
/** Light gives hands, all of it. Moonlight is the quiet one: nobody has switched it on, so what is taken in it does not call the ghost. */
export const handy = w => lit(w);
const quiet = w => !lights(w).some(l => l.id !== 'moon' && shines(w, l, w.bat));

// ---- world ----
export function createWorld({ seed = 1, night = 4, extras = night < 4 && NIGHTS[night - 1].extras } = {}) {
  return { night, r: NIGHTS[night - 1], t: 0, s: seed >>> 0 || 1, extras, lives: RULE.lives, over: null, events: [], on: { ceil: false, desk: false }, cab: { x: ROOM.cab.A, at: 'A', move: false }, got: {}, visits: 0, seen: 0, act: null, idle: 0,
    bat: { at: 'door', x: 5.35, y: 3, from: null, k: 1, time: 1, next: null, still: 0 },
    ghost: { in: false, x: 5.6, dir: -1, lit: true, mode: 'away', T: 10, plan: [], wait: 0, sham: false, called: false, pet: 0 },
    cat: extras ? { at: 'cabT', x: ROOM.cab.A, y: 2, to: null, k: 0, wait: 9, up: 0, purr: 0, ears: false, last: -9 } : null,
    moon: { on: false, c: 0, wait: 12 }, stop: 0, wound: false, friend: false, torn: false, twice: false, fuss: null, haunt: null, pets: 0 };
}
export function rnd(w) { w.s = (w.s + 0x6D2B79F5) >>> 0; let t = w.s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const between = (w, a, b) => a + (b - a) * rnd(w), say = (w, e, o = {}) => w.events.push({ e, ...o });
export const catHere = (w, id = w.bat.at) => !!w.cat && !w.cat.to && w.cat.at === id;

const inDoor = w => w.ghost.in && w.ghost.x > 4.6; // nobody unlocks the door through him
/** What a tap does here: { id, need, dark } or null. dark: it needs hands and there is no light. */
export function offer(w) {
  const b = w.bat; if (b.k < 1 || w.over || w.ghost.mode === 'catch') return null; const at = b.at, hands = id => ({ id, need: NEED[id], dark: !handy(w) });
  if (at === 'cord') return { id: 'ceil', need: NEED.ceil }; if (at === 'desk') return { id: 'desk', need: NEED.desk };
  if (at === 'door') return w.got.key && !inDoor(w) ? hands('exit') : null;
  if (at === 'key' && !w.got.key) return hands('key'); if (at === 'shelf' && !w.got.uhr) return hands('uhr'); if (at === 'hook' && !w.got.hut && !w.torn) return hands('hut');
  if (catHere(w) && !(at === 'cabR' && w.cab.at === 'A') && !w.friend && !w.cat.purr && !w.ghost.in) return { id: 'pet', need: NEED.pet, dark: false }; // rubbing noses needs no hands; she never stands in the way of the first push
  if (at === 'cabR' && w.cab.at === 'A') return hands('push'); // only once: pushed back it would cover the key again
  return null;
}
/** The station in the direction of a swipe (dx, dy; y up), or null. */
export function toward(w, dx, dy, from = w.bat.k < 1 ? w.bat.at : null) {
  const S = stations(w), at = from || w.bat.at, [x, y] = S[at] || [w.bat.x, w.bat.y], n = hypot(dx, dy) || 1; let best = null, v = 1e9;
  for (const id in S) { if (id === at) continue; const ex = S[id][0] - x, ey = S[id][1] - y, d = hypot(ex, ey), c = (ex * dx + ey * dy) / (d * n); if (c < .6) continue; const s = d * (1 + 5 * (1 - c)); if (s < v) { v = s; best = id; } }
  return best;
}
function hop(w, id) {
  const b = w.bat, S = stations(w); if (!S[id] || w.ghost.mode === 'catch' || w.cab.move && w.act?.id !== 'push') return;
  if (b.k < 1) { b.next = id; return; } if (id === b.at) return; // one wish is remembered, never a plan
  if (w.act) { say(w, 'drop', { id: w.act.id }); stop(w); }
  b.from = [b.x, b.y]; b.at = id; b.k = 0; b.still = 0; b.time = RULE.hop + RULE.per * hypot(S[id][0] - b.x, S[id][1] - b.y); say(w, 'hop');
}
function stop(w) { if (w.act?.id === 'push') { const c = w.cab; c.x = ROOM.cab[c.at]; c.move = false; } w.act = null; }

/** input: { go: station } | { swipe: [dx, dy] } | { tap: true } | {} */
export function step(w, input = {}) {
  w.events = []; if (w.over) return w; w.t += DT; w.idle += DT;
  const to = input.go || input.swipe && toward(w, ...input.swipe); if (to) { w.idle = 0; hop(w, to); }
  if (input.tap && !w.act) { w.idle = 0; const o = offer(w); if (o?.dark) say(w, 'nohands'); else if (o) { w.act = { id: o.id, need: o.need, p: 0 }; if (o.id === 'push') w.cab.move = true; say(w, 'start', { id: o.id }); } }
  if (input.stop && w.got.uhr && w.wound && !w.stop && w.ghost.in && w.ghost.mode !== 'catch') { w.stop = STOP; w.wound = false; say(w, 'stop'); }
  bat(w); act(w); if (w.over) return w; if (w.stop > 0) { w.stop = max(0, w.stop - DT); if (!w.stop) say(w, 'tick'); return w; } // everybody but her stands still
  if (w.extras) { cat(w); moon(w); } ghost(w); return w;
}
function bat(w) {
  const b = w.bat, S = stations(w), p = S[b.at]; if (!p) { if (w.ghost.mode === 'catch') return; b.k = 1; return hop(w, 'shelf'); } // the cabinet took her place
  if (b.k < 1) { b.k = min(1, b.k + DT / b.time); const k = b.k * b.k * (3 - 2 * b.k); b.x = b.from[0] + (p[0] - b.from[0]) * k; b.y = b.from[1] + (p[1] - b.from[1]) * k + Math.sin(k * Math.PI) * .12; if (b.k >= 1) { say(w, 'land', { id: b.at }); const n = b.next; b.next = null; if (n) hop(w, n); } }
  else { b.x = p[0]; b.y = p[1]; b.still += DT; }
}
function act(w) {
  const a = w.act; if (!a) return; const free = a.id === 'ceil' || a.id === 'desk';
  if (!free && a.id !== 'pet' && !handy(w) || a.id === 'exit' && inDoor(w)) { say(w, 'drop', { id: a.id }); return stop(w); }
  a.p += DT / a.need; if (a.id === 'push') { const c = w.cab; c.x = ROOM.cab.A + (ROOM.cab.B - ROOM.cab.A) * clamp(a.p, 0, 1); }
  if (a.p < 1) return; w.act = null; say(w, 'done', { id: a.id, still: quiet(w) });
  if (a.id === 'ceil' || a.id === 'desk') { w.on[a.id] = !w.on[a.id]; if (w.on[a.id]) call(w, a.id); }
  else if (a.id === 'push') { const c = w.cab; c.at = 'B'; c.x = ROOM.cab.B; c.move = false; call(w, 'noise'); }
  else if (a.id === 'pet') { w.pets++; w.friend = true; w.cat.purr = 5; w.cat.wait = max(w.cat.wait, 5); }
  else if (a.id === 'exit') w.over = 'won'; else { w.got[a.id] = true; if (a.id === 'uhr') w.wound = true; if (!quiet(w)) call(w, 'noise'); else say(w, 'quiet'); }
}

// ---- the ghost ----
function call(w, id) { const g = w.ghost; if (g.in) return; g.T = min(g.T, between(w, ...w.r[id])); g.called = true; g.sham = false; }
// Every round comes to the left wall, so no place is safe for all of it; only the rhythm differs. A stop: [x, seconds, 'out', direction he looks]
const ROUNDS = { full: [[.55, .5]], feint: [[2.7, .5], [3.9, .3], [.55, .4]], slow: [[4.2, .7], [1.8, .6], [.55, .3]], back: [[.55, .3], [3.4, .5], [1, .4]] };
// TWICE: once more, just when she feels safe. For a moment his light reaches under the table, the cord and the top of the cabinet at the same time, so whoever only
// hops to and fro between two of them is caught; what stays dark is the place behind the cabinet. At A he turns round in the middle of the room, at B he stops at the door before he leaves.
// It always is the second visit (the first one lets her get used to him), later it comes by chance,
// never together with moon or cat (w.fuss).
const TWICE = { A: [[2.6, .5, '', -1], [2.6, .7, '', 1], [.55, .3]], B: [[.55, .4], [5.15, 1.2, '', 1]] };
function ghost(w) {
  const g = w.ghost, R = w.r, bright = w.on.ceil || w.on.desk;
  if (g.mode === 'catch') {
    const c = w.cab; g.wait -= DT; if (R.tidy && c.at === 'B') { c.move = true; c.x = ROOM.cab.B + (ROOM.cab.A - ROOM.cab.B) * clamp(1 - g.wait / RULE.caught, 0, 1); } // he tidies up
    if (g.wait > 0) return; if (R.tidy) Object.assign(c, { at: 'A', x: ROOM.cab.A, move: false }); const hat = w.got.hut; if (hat) w.torn = true; else w.lives--; w.seen = 0; Object.assign(g, { in: false, mode: 'away', T: 11, sham: false, called: false }); Object.assign(w.bat, { at: 'door', x: 5.35, y: 3, k: 1, next: null }); const id = hat ? 'hut' : Object.keys(w.got).pop(); if (id) { delete w.got[id]; say(w, 'takeback', { id }); } say(w, 'gone'); if (w.lives <= 0) { w.over = 'lost'; say(w, 'lost'); } return;
  }
  if (!g.in) {
    const was = g.T; g.T -= DT;
    if (was > R.warn && g.T <= R.warn) { g.sham = !g.called && w.visits > 0 && rnd(w) < .25; say(w, 'glow'); }
    // is the cabinet at B he stops and wonders, and his light falls under the table
    if (g.sham && g.T < R.warn - 1.3) { g.sham = false; g.T = between(w, 5, 8); say(w, 'past'); return; }
    if (g.T > 0) return; w.visits++; if (w.got.uhr) w.wound = true; if (w.cat) w.cat.ears = false; w.fuss = w.moon.on ? 'moon' : w.cat?.to ? 'cat' : null; const r = rnd(w), twice = R.twice && !w.fuss && w.visits > 1 && (!w.twice || r < .4); if (twice) { w.twice = true; w.fuss = 'twice'; }
    g.in = true; g.x = 5.75; g.dir = -1; g.mode = 'walk'; g.wait = 0; g.plan = (R.short ? [[w.cab.x + 1.1, .9]] : w.visits === 1 ? ROUNDS.full : twice ? TWICE[w.cab.at] : r < .5 ? ROUNDS.full : r < .7 ? ROUNDS.feint : r < .85 ? ROUNDS.slow : ROUNDS.back).map(p => [...p]); if (w.cab.at === 'B' && !R.short) g.plan.unshift([3.2, 1.1, '', -1]); g.called = false; g.plan.push([5.8, 0, 'out']); say(w, 'enter');
  }
  g.lit = !bright && !(R.short && g.dir > 0 && g.x > 5.05); look(w); if (g.mode === 'catch') return;
  if (g.pet > 0) { g.pet -= DT; return; }
  const lamp = w.on.ceil ? 'ceil' : w.on.desk ? 'desk' : null; // a burning lamp comes first, always
  if (lamp) { if (walk(w, R.short ? max(LAMP[lamp].x, w.cab.x + 1.1) : LAMP[lamp].x)) { g.wait += DT; if (g.wait >= R.out) { g.wait = 0; w.on[lamp] = false; say(w, 'out', { id: lamp }); } } else g.wait = 0; return; }
  const p = g.plan[0]; if (!walk(w, p[0])) return; if (p[3]) g.dir = p[3]; if ((g.wait += DT) < p[1]) return; g.wait = 0; g.plan.shift();
  if (p[2]) { g.in = false; g.mode = 'away'; g.T = between(w, ...R.away); w.seen = 0; say(w, 'leave'); }
}
function walk(w, x) { const g = w.ghost, d = x - g.x, v = w.r.walk * DT; if (abs(d) <= v) { g.x = x; return true; } g.dir = d > 0 ? 1 : -1; g.x += g.dir * v; return false; }
function look(w) {
  const g = w.ghost; if (!lit(w)) { w.seen = max(0, w.seen - DT * 1.5); return; }
  if (catHere(w, 'cabT') && w.bat.at === 'cabT' && w.bat.k >= 1 && !w.cat.ears) { w.cat.ears = true; g.pet = 1.9; w.cat.wait = 3.2; w.seen = 0; return say(w, 'miez'); } // a shadow with pointed ears
  if (g.pet > 0) return;
  if (!w.seen) say(w, 'huh'); w.seen += DT; if (w.seen >= w.r.seen && w.friend && w.cat) { w.friend = false; g.pet = 2.4; w.seen = 0; return say(w, 'rescue'); } // the cat she made friends with steps in, once
  if (w.seen >= w.r.seen) { stop(w); for (const id in LAMP) if (w.on[id]) { w.on[id] = false; say(w, 'out', { id }); } g.mode = 'catch'; g.wait = RULE.caught; g.lit = true; if (w.r.tidy && w.cab.at === 'B') say(w, 'tidy'); g.dir = w.bat.x < g.x ? -1 : 1; say(w, 'caught'); }
}

// ---- what gets in the way. Always announced, at most one of moon, jumping cat and second look in every visit. The meow is no accident: she sat down beside her ----
const free = (w, who) => !w.ghost.in || !w.fuss || w.fuss === who, take = (w, who) => { if (w.ghost.in) w.fuss ||= who; };
const SPOT = w => ({ cabT: [w.cab.x, 2], under: [4.6, 0], cabR: [w.cab.x + .85, 0] });
function cat(w) {
  const c = w.cat, S = SPOT(w), g = w.ghost; c.purr = max(0, c.purr - DT); if (!c.to) { [c.x, c.y] = S[c.at]; } if (w.cab.move) { c.wait = max(c.wait, 1); return; }
  if (c.to) { c.k += DT / .55; const k = min(1, c.k), [x, y] = S[c.to]; c.x = c.from[0] + (x - c.from[0]) * k; c.y = c.from[1] + (y - c.from[1]) * k + 4 * k * (1 - k) * .7; if (k >= 1) { c.at = c.to; c.to = null; c.wait = between(w, 6, 10); c.up = 0; say(w, 'catland'); } return; }
  if (g.in && w.bat.still > .8 && S[w.bat.at] && !lit(w)) w.haunt = w.bat.at; // where the bat hides best, the cat likes it too
  if ((c.wait -= DT) <= 0 && c.up <= 0) { if (g.in && w.fuss) c.wait = 1; else { take(w, 'cat'); c.up = 1; const o = Object.keys(S).filter(id => id !== c.at); c.goal = o.includes(w.haunt) && rnd(w) < .7 ? w.haunt : o[rnd(w) * o.length | 0]; say(w, 'catup', { to: c.goal }); } }
  if (c.up > 0 && (c.up -= DT) <= 0) { if (!free(w, 'cat')) { c.wait = 1; return; } take(w, 'cat'); c.to = c.goal; c.from = [c.x, c.y]; c.k = 0; say(w, 'catjump'); }
  if (c.at === w.bat.at && c.at !== 'cabT' && !c.to && !lit(w) && w.bat.still > RULE.meow + .7 && !w.act && !w.friend && w.t - c.last > 6) { c.last = w.t; say(w, 'meow'); take(w, 'cat'); if (!g.in) { g.T = min(g.T, 3.4); g.called = true; g.sham = false; } else if (g.plan.length && g.mode === 'walk') g.plan.unshift(c.at === 'under' ? [3.3, .5, '', -1] : [clamp(c.x + .9, .55, 5.4), .5, '', -1]); }
}
function moon(w) {
  const m = w.moon; if (m.on) { m.c += MOON.speed * DT; if (m.c > MOON.to) { m.on = false; m.wait = between(w, 12, 20); say(w, 'cloud'); } return; }
  if ((m.wait -= DT) > 0) return; if (!free(w, 'moon')) { m.wait = 1; return; } take(w, 'moon'); m.on = true; m.c = MOON.from; say(w, 'moon');
}

/** What the dots show: for every place the seconds of light it gets in the visit that is coming or going on, as far ahead as the night lets her see. */
export function ahead(w) {
  const st = stations(w), sum = {}, u = structuredClone(w); u.events = []; for (const id in st) sum[id] = 0; const end = w.r.see + (w.ghost.in ? 0 : max(0, w.ghost.T)); let was = u.ghost.in;
  for (let i = 0; i < min(end, 20) * 60; i++) { step(u); u.seen = 0; if (was && !u.ghost.in) break; was = u.ghost.in; if (u.ghost.in && i % 6 === 0) for (const id in st) if (lit(u, { x: st[id][0], y: st[id][1] })) sum[id] += .1; }
  return sum;
}
