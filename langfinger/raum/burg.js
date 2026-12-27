// The castle: rules and map. Deterministic (60 Hz, seeded), knows nothing of drawing or sound; everything else listens to w.events.
// The law is the one of sim.js: in the light the bat has hands (her shadow, the count) but can be seen; in the shadow she is safe but can take nothing.
// What is new: the ghost really walks through the house. A lamp or a noise calls him to where it was, so a lamp in one room buys time in another.
// The way: hall (the crown is seen above the hatch at once) > library: cabinet, key > hall: great light, door of the kitchen > kitchen: crank opens the hatch > tower: crown > all the way back to the window she came in by, while he comes up.
// Not on the way, but useful: hat (chamber), monocle (hall), watch (bedroom, only moonlight there needs no lamp). Metres, x to the right, y up.
export const DT = 1 / 60, FLOOR = 5.2;
export const ROOMS = {
  kammer: { x0: 0, x1: 6, y0: 0, y1: 4.9 }, halle: { x0: 6, x1: 15, y0: 0, y1: 10.1 }, kueche: { x0: 15, x1: 21, y0: 0, y1: 4.9 },
  buecher: { x0: 0, x1: 6, y0: 5.2, y1: 10.1 }, schlaf: { x0: 15, x1: 21, y0: 5.2, y1: 10.1 }, turm: { x0: 7.5, x1: 13.5, y0: 10.4, y1: 14.9 } };
/** Pieces that stand on a floor and throw shadows: { x, w, h, y }. A table shades only with its top. The cabinet in the library can be pushed. */
export const FURNITURE = {
  kasten: { room: 'kammer', kind: 'cab', x: 1.5, y: 0, w: 1, h: 2 }, tisch: { room: 'kammer', kind: 'table', x: 4, y: 0, w: 1.1, h: .8 },
  uhrkasten: { room: 'halle', kind: 'clock', x: 13.3, y: 0, w: .7, h: 2.2 }, schrank: { room: 'buecher', kind: 'cab', x: 1.5, y: 5.2, w: 1, h: 2 }, pult: { room: 'buecher', kind: 'table', x: 4.35, y: 5.2, w: 1.1, h: .8 },
  truhe: { room: 'schlaf', kind: 'cab', x: 17.4, y: 5.2, w: 1, h: 2 }, bett: { room: 'schlaf', kind: 'table', x: 19.6, y: 5.2, w: 1.1, h: .8 }, buffet: { room: 'kueche', kind: 'cab', x: 18, y: 0, w: 1, h: 2 }, sarg: { room: 'turm', kind: 'coffin', x: 9.4, y: 10.4, w: 1.2, h: .9 } };
export const PUSH = [1.5, 3.1];
export const STAIR = { x0: 7.9, y0: 5.2, x1: 12.4, y1: 0 }; // from the gallery down to the right; it shades what is below it
export const LAMPS = {
  kammer: { x: 3, y: 4.35, r: 9, kind: 'ceil' }, halle: { x: 10.5, y: 8.5, r: 12, kind: 'big' }, buecher: { x: 3.3, y: 9.55, r: 9, kind: 'ceil' }, schlaf: { x: 17.9, y: 9.55, r: 9, kind: 'ceil' }, kueche: { x: 20.3, y: .75, r: 5.2, kind: 'fire' } };
/** Moonlight falls through a window as a stripe that stays on its place and comes and goes with the clouds: seconds of light, seconds of cloud. */
export const MOONS = { schlaf: { slope: -.62, c: 14.55, half: .5, on: 5.5, off: 6 }, turm: { slope: -.5, c: 4.2, half: .62, on: 5.5, off: 4.5 } }; // |x + slope * y - c| < half
export const LANTERN = { ahead: .5, y: 1.4, r: 3.5 };
export const RULE = { hop: .15, per: .06, seen: 1.5, walk: 1.25, run: 1.6, out: .8, caught: 1.6, lives: 3, stop: 5, wind: 35, linger: 1.4 };
export const NEED = { lamp: .2, hut: 1.6, uhr: 1.6, monokel: 1.6, push: 1.7, key: 1.6, open: 1.8, crank: 2, crown: 1.8, exit: .8, pet: 1.5 };
/** Where the hands reach to. */
export const THINGS = { hut: { x: 5.1, y: 3.45, room: 'kammer' }, monokel: { x: 8.1, y: 8.15, room: 'halle' }, uhr: { x: 19.95, y: 7.75, room: 'schlaf' }, key: { x: 1.35, y: 6.65, room: 'buecher' }, crown: { x: 9.4, y: 11.75, room: 'turm' } };
export const HATCH = { x: 12.3, y: 10.25 };
const { abs, max, min, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const roomAt = (x, y) => { for (const id in ROOMS) { const r = ROOMS[id]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 - .2 && y <= r.y1 + .2) return id; } return 'halle'; };

/** Places: [room, x, y]. */
export function stations(w) {
  const c = w.cab.x, s = {
    k0: ['kammer', .7, 3.5], kcord: ['kammer', 3, 3.3], khook: ['kammer', 4.4, 3.5], kcab: ['kammer', 1.5, 2.27], ktab: ['kammer', 4, .32], kdoor: ['kammer', 5.4, 1.75],
    hk: ['halle', 6.6, 1.75], hstair: ['halle', 8.4, 1.1], hmid: ['halle', 10.9, 3.7], hclock: ['halle', 13.3, 2.47], hc: ['halle', 14.4, 1.75], hcord: ['halle', 10.5, 6.6], hb: ['halle', 6.6, 6.95], hs: ['halle', 14.4, 6.95], hpic: ['halle', 8.8, 8.3], hhatch: ['halle', 12.3, 9.3],
    bdoor: ['buecher', 5.4, 6.95], bcord: ['buecher', 3.3, 8.5], bcab: ['buecher', c, 7.47], bright: ['buecher', c + .9, 6.2], btab: ['buecher', 4.35, 5.52], btop: ['buecher', .8, 8.8],
    sdoor: ['schlaf', 15.6, 6.95], scord: ['schlaf', 17.9, 8.5], scab: ['schlaf', 17.4, 7.47], swatch: ['schlaf', 19.3, 7.9], sbed: ['schlaf', 19.6, 5.52],
    cdoor: ['kueche', 15.6, 1.75], ccab: ['kueche', 18, 2.27], clow: ['kueche', 16.9, .75], ccrank: ['kueche', 19.5, 3.1], cfire: ['kueche', 19.1, .7],
    tin: ['turm', 12.3, 11.2], tcrown: ['turm', 10.4, 12.4], twin: ['turm', 12.6, 13.4], tdark: ['turm', 8.1, 13.5], tlow: ['turm', 8.35, 10.95] };
  if (w.cab.at) { s.bleft = ['buecher', c - .9, 6.2]; s.bkey = ['buecher', 1.3, 7.35]; delete s.btop; s.btop = ['buecher', .8, 8.8]; }
  return s;
}
/** Ways between rooms: a pair of places and what has to be done first. */
export const WAYS = [['kdoor', 'hk'], ['hb', 'bdoor'], ['hs', 'sdoor'], ['hc', 'cdoor', 'open'], ['hhatch', 'tin', 'crank']];
export const passable = (w, way) => !way[2] || !!w.did[way[2]];

// ---- light ----
/** What throws shadows for a light in this room: pieces of straight line. A body is open towards a light that floats in front of it. */
const cache = new Map();
export function blockers(w, room, l) {
  const out = []; for (const id in FURNITURE) { const f = FURNITURE[id]; if (f.room !== room) continue; const x = id === 'schrank' ? w.cab.x : f.x, a = x - f.w / 2, b = x + f.w / 2, t = f.y + f.h; out.push([a, t, b, t]); if (f.kind !== 'table' && !(l.x > a && l.x < b && l.y < t)) out.push([a, f.y, a, t], [b, f.y, b, t]); }
  if (room === 'halle') out.push([STAIR.x0, STAIR.y0, STAIR.x1, STAIR.y1]); return out;
}
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
export function cuts(l, p, s) { const dx = p.x - l.x, dy = p.y - l.y, ex = s[2] - s[0], ey = s[3] - s[1], d = cross(dx, dy, ex, ey); if (abs(d) < 1e-9) return false; const t = cross(s[0] - l.x, s[1] - l.y, ex, ey) / d, u = cross(s[0] - l.x, s[1] - l.y, dx, dy) / d; return t > 0 && t < 1 && u >= 0 && u <= 1; }
export const lantern = w => ({ x: w.ghost.x + w.ghost.dir * LANTERN.ahead, y: w.ghost.y + LANTERN.y, r: LANTERN.r });
export const moonOn = (w, id) => { const m = MOONS[id], t = (w.t + (id === 'turm' ? 2 : 0)) % (m.on + m.off); return t < m.on; };
/** All lights that burn: { id, room, x, y, r, kind }. */
export function lights(w) {
  const l = []; for (const id in LAMPS) if (id === 'kueche' || w.on[id]) l.push({ id, room: id, ...LAMPS[id] });
  for (const id in MOONS) if (moonOn(w, id)) l.push({ id: 'moon', room: id, kind: 'moon', ...MOONS[id] });
  const g = w.ghost; if (g.lit) { const p = lantern(w), r = ROOMS[g.room]; l.push({ id: 'lantern', kind: 'lantern', room: g.room, ...p, x: clamp(p.x, r.x0 + .1, r.x1 - .1) }); }
  return l;
}
export function shines(w, l, p, room = roomAt(p.x, p.y)) {
  if (l.room !== room) return false; if (l.kind === 'moon') { if (abs(p.x + l.slope * p.y - l.c) >= l.half) return false; l = { ...l, x: p.x - l.slope * 30, y: p.y + 30 }; }
  else { if (hypot(p.x - l.x, p.y - l.y) > l.r) return false; if (l.kind === 'ceil' && l.y - p.y < .16 * abs(p.x - l.x)) return false; }
  return !blockers(w, room, l).some(s => cuts(l, p, s));
}
export const lit = (w, p = w.bat, room = p.room || roomAt(p.x, p.y)) => lights(w).some(l => shines(w, l, p, room));
const quiet = w => !lights(w).some(l => l.kind !== 'moon' && shines(w, l, w.bat, w.bat.room));

// ---- world ----
export function createWorld({ seed = 1, keep = null } = {}) {
  const w = { t: 0, s: seed >>> 0 || 1, lives: RULE.lives, over: null, events: [], on: {}, cab: { x: PUSH[0], at: 0, move: false }, got: {}, did: {}, seen: 0, act: null, stop: 0, wound: false, wind: 0, friend: false, torn: false, pets: 0, part: {}, caught: 0,
    bat: { at: 'k0', room: 'kammer', x: .7, y: 3.5, from: null, k: 1, time: 1, next: null, still: 0 }, cat: { at: 'cfire', x: 19.1, y: 0, room: 'kueche', purr: 0 },
    ghost: { x: 14, y: 5.2, dir: -1, room: 'halle', lit: true, mode: 'walk', path: [], goal: null, wait: 0, pet: 0, call: null, look: 0, up: false } };
  if (keep) { w.got = { ...keep.got }; w.did = { ...keep.did }; w.torn = keep.torn; w.friend = keep.friend; if (w.did.push) { w.cab.at = 1; w.cab.x = PUSH[1]; } if (keep.at) settle(w, keep.at); w.wound = !!w.got.uhr; }
  return w;
}
export function rnd(w) { w.s = (w.s + 0x6D2B79F5) >>> 0; let t = w.s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const say = (w, e, o = {}) => w.events.push({ e, ...o });
/** Where she starts again after she was caught: the first place of the room she is in. */
export const ENTRY = { kammer: 'k0', halle: 'hb', buecher: 'btop', schlaf: 'sdoor', kueche: 'clow', turm: 'tdark' };
function settle(w, id) { const s = stations(w)[id]; Object.assign(w.bat, { at: id, room: s[0], x: s[1], y: s[2], k: 1, next: null, still: 0 }); }

/** What a tap does here: { id, need, dark, what } or null. */
export function offer(w) {
  const b = w.bat, g = w.got, d = w.did; if (b.k < 1 || w.over || w.ghost.mode === 'catch') return null; const hands = (id, key = id) => ({ id, need: NEED[key], dark: !lit(w) }), at = b.at;
  const lamp = { kcord: 'kammer', hcord: 'halle', bcord: 'buecher', scord: 'schlaf' }[at]; if (lamp) return { id: 'lamp', room: lamp, need: NEED.lamp };
  if (at === 'khook' && !g.hut && !w.torn) return hands('hut'); if (at === 'hpic' && !g.monokel) return hands('monokel'); if (at === 'swatch' && !g.uhr) return hands('uhr');
  if (at === 'bright' && !w.cab.at) return hands('push'); if (at === 'bkey' && !g.key) return hands('key'); if (at === 'hc' && g.key && !d.open) return hands('open');
  if (at === 'ccrank' && !d.crank) return hands('crank'); if (at === 'tcrown' && !g.crown) return hands('crown'); if (at === 'k0' && g.crown) return { id: 'exit', need: NEED.exit };
  if (at === 'cfire' && !w.friend) return { id: 'pet', need: NEED.pet }; return null;
}
/** What is missing here, for the one line of help: a door without a key, a hatch without a crank. */
export const missing = w => w.bat.k < 1 ? null : w.bat.at === 'hc' && !w.did.open && !w.got.key ? 'key' : w.bat.at === 'hhatch' && !w.did.crank ? 'crank' : null;
/** All places she can hop to from here: those of the room and the one behind an open door. */
export function near(w, from = w.bat.at) {
  const S = stations(w), me = S[from], out = {}; for (const id in S) if (id !== from && S[id][0] === me[0]) out[id] = S[id];
  for (const way of WAYS) { const i = way.indexOf(from); if (i >= 0 && i < 2 && passable(w, way)) out[way[1 - i]] = S[way[1 - i]]; } return out;
}
export function toward(w, dx, dy, from = w.bat.at) {
  const S = stations(w), [, x, y] = S[from], N = near(w, from), n = hypot(dx, dy) || 1; let best = null, v = 1e9;
  for (const id in N) { const ex = N[id][1] - x, ey = N[id][2] - y, d = hypot(ex, ey), c = (ex * dx + ey * dy) / (d * n); if (c < .55) continue; const s = d * (1 + 5 * (1 - c)); if (s < v) { v = s; best = id; } }
  return best;
}
function hop(w, id) {
  const b = w.bat, S = stations(w); if (!S[id] || w.ghost.mode === 'catch' || w.cab.move && w.act?.id !== 'push') return; if (b.k < 1) { b.next = id; return; } if (!near(w)[id]) return;
  if (w.act) { say(w, 'drop', { id: w.act.id }); stop(w); }
  b.from = [b.x, b.y]; b.at = id; b.k = 0; b.still = 0; b.time = RULE.hop + RULE.per * hypot(S[id][1] - b.x, S[id][2] - b.y); say(w, 'hop'); if (S[id][0] !== b.room) { b.room = S[id][0]; say(w, 'room', { id: b.room }); }
}
/** What she has begun is not lost: half a turn of the lock stays half a turn. Only the cabinet rolls back. */
function stop(w) { if (w.act && !['push', 'lamp', 'pet'].includes(w.act.id)) w.part[w.act.id] = min(.85, w.act.p); if (w.act?.id === 'push') { w.cab.x = PUSH[0]; w.cab.move = false; } w.act = null; }

/** input: { go: place } | { swipe: [dx, dy] } | { tap: true } | { stop: true } | {} */
export function step(w, input = {}) {
  w.events = []; if (w.over) return w; w.t += DT; const to = input.go || input.swipe && toward(w, ...input.swipe); if (to) hop(w, to);
  if (input.tap && !w.act) { const o = offer(w); if (o?.dark) say(w, 'nohands'); else if (o) { w.act = { ...o, p: w.part[o.id] || 0 }; if (o.id === 'push') w.cab.move = true; say(w, 'start', { id: o.id }); } else { const m = missing(w); if (m) say(w, 'missing', { id: m }); } }
  if (input.stop && w.got.uhr && w.wound && !w.stop && w.ghost.mode !== 'catch') { w.stop = RULE.stop; w.wound = false; w.wind = RULE.wind; say(w, 'stop'); }
  bat(w); act(w); w.cat.purr = max(0, w.cat.purr - DT); if (w.wind > 0 && !w.stop && (w.wind -= DT) <= 0) { w.wound = true; say(w, 'wound'); } if (w.over) return w; if (w.stop > 0) { w.stop = max(0, w.stop - DT); if (!w.stop) say(w, 'tick'); return w; } ghost(w); return w;
}
function bat(w) {
  const b = w.bat, p = stations(w)[b.at]; if (b.k < 1) { b.k = min(1, b.k + DT / b.time); const k = b.k * b.k * (3 - 2 * b.k); b.x = b.from[0] + (p[1] - b.from[0]) * k; b.y = b.from[1] + (p[2] - b.from[1]) * k + Math.sin(k * Math.PI) * .12; if (b.k >= 1) { say(w, 'land', { id: b.at }); const n = b.next; b.next = null; if (n) hop(w, n); } }
  else { b.x = p[1]; b.y = p[2]; b.still += DT; }
}
function act(w) {
  const a = w.act; if (!a) return; if (a.id !== 'lamp' && a.id !== 'pet' && a.id !== 'exit' && !lit(w)) { say(w, 'drop', { id: a.id }); return stop(w); }
  a.p += DT / a.need; if (a.id === 'push') w.cab.x = PUSH[0] + (PUSH[1] - PUSH[0]) * clamp(a.p, 0, 1); if (a.p < 1) return;
  const still = quiet(w); w.act = null; say(w, 'done', { id: a.id, still });
  if (a.id === 'lamp') { w.on[a.room] = !w.on[a.room]; if (w.on[a.room]) call(w, a.room, 'lamp'); return; }
  if (a.id === 'pet') { w.friend = true; w.pets++; w.cat.purr = 4; return; }
  if (a.id === 'push') { w.cab.at = 1; w.cab.x = PUSH[1]; w.cab.move = false; w.did.push = true; } else if (a.id === 'open' || a.id === 'crank') w.did[a.id] = true; else if (a.id === 'exit') { w.over = 'won'; return say(w, 'won'); } else { w.got[a.id] = true; if (a.id === 'uhr') w.wound = true; }
  if (a.id === 'crown') { w.crownT = w.t; w.ghost.up = true; call(w, 'turm', 'crown'); } else if (!still) call(w, w.bat.room, 'noise');
}

// ---- the ghost: he walks on two floors and one stair, and up into the tower once the crown is gone ----
const level = y => y < 2.6 ? 0 : y < 9 ? 1 : 2, BASE = [0, 5.2, 10.4];
/** Points on his way from where he is to (x, y of a floor). */
export function route(g, x, y) {
  const a = level(g.y), b = level(y), out = [], S = STAIR; if (abs(g.y - BASE[a]) > .05 && a < 2) out.push(b > 0 ? [S.x0, S.y0] : [S.x1, 0]);
  const from = out.length ? level(out[0][1]) : a; if (from === 2 && b < 2) { out.push([HATCH.x, 10.4], [HATCH.x, 5.2]); if (b === 0) out.push([S.x0, S.y0], [S.x1, 0]); }
  else if (from === 0 && b >= 1) out.push([S.x1, 0], [S.x0, S.y0]); else if (from === 1 && b === 0) out.push([S.x0, S.y0], [S.x1, 0]);
  if (b === 2 && from < 2) out.push([HATCH.x, 5.2], [HATCH.x, 10.4]); out.push([x, BASE[b]]); return out;
}
const VISIT = { kammer: [[.8, 0], [5.2, 0]], halle: [[13.6, 0], [7, 5.2]], kueche: [[16.2, 0], [19.6, 0]], buecher: [[.8, 5.2], [5.2, 5.2]], schlaf: [[20.2, 5.2], [16, 5.2]], turm: [[8.4, 10.4], [12.6, 10.4]] };
function call(w, room, why) { const g = w.ghost, thinking = g.call && g.wait > 0 ? g.wait : 2.2, lamp = LAMPS[room], x = why === 'lamp' ? lamp.x : clamp(w.bat.x, ROOMS[room].x0 + .6, ROOMS[room].x1 - .6), y = room === 'halle' ? (why === 'lamp' ? 5.2 : w.bat.y > 5 ? 5.2 : 0) : ROOMS[room].y0;
  g.call = { room, why, x, y }; g.wait = why === 'crown' ? 1.6 : thinking; g.path = route(g, x, y); g.look = 0; say(w, 'call', { room, why }); }
function patrol(w) { // not where he has just been; more often where she is, but never straight to her
  const g = w.ghost, all = ['kammer', 'halle', 'buecher', 'schlaf', ...(w.did.open ? ['kueche'] : [])].filter(r => r !== g.room), here = w.got.crown ? (rnd(w) < .6 && g.room !== 'kammer' ? 'kammer' : 'halle') : all.includes(w.bat.room) && rnd(w) < .35 ? w.bat.room : all[rnd(w) * all.length | 0]; g.goal = here; g.path = []; const pts = VISIT[here], o = { ...g }; for (const p of pts) { g.path.push(...route(o, ...p)); [o.x, o.y] = p; }
}
function ghost(w) {
  const g = w.ghost; if (g.mode === 'catch') {
    if ((g.wait -= DT) > 0) return; w.seen = 0; w.caught++; g.mode = 'walk'; const hat = w.got.hut; if (hat) { delete w.got.hut; w.torn = true; say(w, 'takeback', { id: 'hut' }); } else w.lives--;
    settle(w, ENTRY[w.bat.room]); w.on = {}; const far = w.bat.room === 'turm' ? null : w.bat.x < 9 ? [18, 5.2, 'schlaf'] : [2, 5.2, 'buecher']; if (far) { [g.x, g.y, g.room] = far; g.call = null; g.path = []; g.up = false; g.wait = 4; } else { g.x = HATCH.x; g.y = 5.2; g.room = 'halle'; g.wait = 3; g.path = route(g, 10, 10.4); }
    if (w.lives <= 0) { w.over = 'lost'; say(w, 'lost'); } else say(w, 'back'); return;
  }
  const lamp = w.on[g.room] && LAMPS[g.room]; g.lit = !lamp && !(g.room === 'kueche');
  look(w); if (g.mode === 'catch') return; if (g.pet > 0) { g.pet -= DT; return; } if (g.wait > 0) { g.wait -= DT; return; }
  if (lamp) { // a burning lamp in his room comes first
    if (abs(g.x - lamp.x) < .15 && abs(g.y - (g.room === 'halle' ? 5.2 : ROOMS[g.room].y0)) < .15) { if ((g.look += DT) >= RULE.out) { g.look = 0; w.on[g.room] = false; say(w, 'out', { id: g.room }); g.path = []; g.call = null; const o = { ...g }; for (const p of [...VISIT[g.room]].reverse()) { g.path.push(...route(o, ...p)); [o.x, o.y] = p; } g.wait = .5; } return; }
    if (g.goal !== 'lamp:' + g.room) { g.goal = 'lamp:' + g.room; g.path = route(g, lamp.x, g.room === 'halle' ? 5.2 : ROOMS[g.room].y0); } }
  if (!g.path.length) { if (g.call) { const c = g.call; g.call = null; g.goal = c.room; const o = { ...g }; for (const p of VISIT[c.room]) { g.path.push(...route(o, ...p)); [o.x, o.y] = p; } g.wait = RULE.linger; return; } patrol(w); g.wait = RULE.linger; return; }
  const [x, y] = g.path[0], d = hypot(x - g.x, y - g.y), v = (g.call || w.got.crown ? RULE.run : RULE.walk) * DT; if (abs(x - g.x) > .02) g.dir = x > g.x ? 1 : -1; if (d <= v) { g.x = x; g.y = y; g.path.shift(); } else { g.x += (x - g.x) / d * v; g.y += (y - g.y) / d * v; }
  const r = roomAt(g.x, g.y + .5); if (r !== g.room) { g.room = r; say(w, 'enter', { room: r }); }
}
function look(w) {
  const g = w.ghost; if (g.room !== w.bat.room || !lit(w)) { w.seen = max(0, w.seen - DT * 1.5); return; } if (g.pet > 0) return; if (!w.seen) say(w, 'huh'); w.seen += DT; if (w.seen < RULE.seen) return;
  if (w.friend) { w.friend = false; g.pet = 3; w.seen = 0; Object.assign(w.cat, { x: g.x + g.dir * .9, y: g.y, room: g.room, at: 'cfire' }); return say(w, 'rescue'); }
  stop(w); g.mode = 'catch'; g.wait = RULE.caught; g.lit = true; g.dir = w.bat.x < g.x ? -1 : 1; say(w, 'caught');
}
/** With the monocle: seconds of light a place of this room will get while he goes on like this. */
export function ahead(w, sec = 4) {
  const u = structuredClone(w), S = near(w), me = stations(w)[w.bat.at], sum = {}; S[w.bat.at] = me; for (const id in S) sum[id] = 0;
  for (let i = 0; i < sec * 60; i++) { step(u); u.seen = 0; u.friend = false; if (u.ghost.mode === 'catch') u.ghost.mode = 'walk'; if (i % 6) continue; for (const id in S) if (u.ghost.room === S[id][0] && lit(u, { x: S[id][1], y: S[id][2] }, S[id][0])) sum[id] += .1; } return sum;
}
