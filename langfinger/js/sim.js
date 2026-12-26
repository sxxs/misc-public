// The rules. Fixed step, no drawing, no sound, only + - * / and sqrt, so that a recorded run ends the same on every device.
// The wall is the plane z = 0, the lamp stands in front of it. A point at distance d from the lamp throws its shadow D / d times as large.
export const STEP = 1 / 60, W = 8.4, D = 8, LAMP_Y = .42, ZMIN = 2.2, ZMAX = 6.2;
export const SMIN = D / (D - ZMIN), SMAX = D / (D - ZMAX);
export const SHOULDER = 1.12, REACH = 1.22, HAT = 2.12, WALK = 3.3, DOOR = { x0: .25, x1: 1.75, h: 4.3 };
const hyp = (a, b) => Math.sqrt(a * a + b * b), clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => t * t * (3 - 2 * t);
export const scaleAt = z => D / (D - z), zAt = s => D - D / s;
// points that stand for the thief's outline (local x, y), each for about .05 square units
export const BODY = []; for (let y = .12; y < 2.1; y += .2) for (const x of y < .3 ? [-.16, .16] : y < 1.1 ? [-.26, 0, .26] : y < 1.6 ? [-.18, .14] : [-.16, .16]) BODY.push([x, y]);
const AREA = .058, SEEN = .34;

export function createWorld(level) {
  const w = {
    level, t: 0, tick: 0, over: null, x: 0, z: ZMIN, tx: 1, ts: SMIN, vx: 0, vz: 0, face: 1,
    items: level.items.map((o, i) => ({ ...o, id: i, at: o.hidden ? 'hidden' : 'wall', size: 0, scale: 0 })), stack: [], touch: -1, hold: 0,
    lock: level.lock ? { ...level.lock, open: false, fit: 0, near: 0 } : null,
    torch: level.torch ? { x: level.torch.path[0][0], y: level.torch.path[0][1], r: level.torch.r, u: 0, i: 0, wait: 0, lost: 0 } : null, sus: 0, seen: 0, pace: 1, peak: 0,
    cat: level.cat ? { x: level.cat.from, dir: 1, rest: 0 } : null, events: []
  };
  w.x = lampX(w) + (1 - lampX(w)) / SMIN; return w;
}
export const lampX = w => w.level.lamp ?? W / 2;
export const shadowX = (w, x = w.x, z = w.z) => lampX(w) + (x - lampX(w)) * scaleAt(z);
export const topOf = w => HAT + w.stack.reduce((a, id) => a + w.items[id].size * (w.items[id].tall ?? .8), 0);
// everything that throws a shadow of its own: [x0, x1, y1] on the wall
export function covers(w) {
  const L = lampX(w), out = [];
  for (const f of w.level.things || []) { const s = scaleAt(f.z); for (const [a, b, h] of f.shape) out.push([L + (f.x + a - L) * s, L + (f.x + b - L) * s, LAMP_Y + (h - LAMP_Y) * s]); }
  if (w.cat) { const c = w.level.cat, s = scaleAt(c.z); for (const [a, b, h] of CAT) out.push([L + (w.cat.x + (w.cat.dir > 0 ? a : -b) - L) * s, L + (w.cat.x + (w.cat.dir > 0 ? b : -a) - L) * s, LAMP_Y + (h - LAMP_Y) * s]); }
  return out;
}
export const CAT = [[-.55, .3, .66], [.26, .62, .92]];
export function outline(w) { // all points of the shadow on the wall, carried things included
  const s = scaleAt(w.z), X = shadowX(w), out = []; for (const [x, y] of BODY) out.push([X + x * w.face * s, LAMP_Y + (y - LAMP_Y) * s]);
  let y = HAT; for (const id of w.stack) { const o = w.items[id], h = o.size * (o.tall ?? .8), n = Math.max(1, Math.round(o.size / .22)), m = Math.max(1, Math.round(h / .22)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push([X + ((i + .5) / n - .5) * o.size * s, LAMP_Y + (y + (j + .5) / m * h - LAMP_Y) * s]); y += h; }
  return out;
}
export function visible(w) { const c = covers(w); return outline(w).filter(([x, y]) => y > 0 && x > -.2 && x < W + .2 && !c.some(([a, b, h]) => x > a && x < b && y < h)); }
// how far the hand would have to stretch to touch a point of the wall
export function handTo(w, X, Y) { const s = scaleAt(w.z), L = lampX(w), dx = L + (X - L) / s - w.x, dy = LAMP_Y + (Y - LAMP_Y) / s - SHOULDER; return { d: hyp(dx, dy), dx, dy }; }

// input: where the shadow should be: x on the wall, scale
export function step(w, input) {
  w.events.length = 0; if (w.over) return w;
  if (input) { w.tx = clamp(input.x, .1, W - .1); w.ts = clamp(input.s, SMIN, SMAX); }
  w.t += STEP; w.tick++;
  const L = lampX(w), gz = zAt(w.ts), gx = L + (w.tx - L) / w.ts; let dx = gx - w.x, dz = gz - w.z; const d = hyp(dx, dz), v = Math.min(WALK, d * 9);
  const ox = w.x, oz = w.z; if (d > .004) { w.x += dx / d * v * STEP; w.z += dz / d * v * STEP; }
  for (const f of w.level.things || []) { const ex = w.x - f.x, ez = w.z - f.z, e = hyp(ex, ez), r = f.r + .22; if (e < r) { const k = e > .001 ? r / e : 1; w.x = f.x + (e > .001 ? ex * k : r); w.z = f.z + ez * k; } }
  w.z = clamp(w.z, ZMIN, ZMAX); w.vx = (w.x - ox) / STEP; w.vz = (w.z - oz) / STEP; if (w.vx > .25) w.face = 1; else if (w.vx < -.25) w.face = -1;
  if (w.cat) { const c = w.cat, q = w.level.cat; if (c.rest > 0) { c.rest -= STEP; if (c.rest <= 0) c.dir = -c.dir; } else { c.x += c.dir * q.speed * STEP; if (c.dir > 0 ? c.x >= q.to : c.x <= q.from) c.rest = q.rest; } }
  grab(w); unlock(w); torch(w); leave(w); return w;
}
function grab(w) {
  let best = -1, bd = REACH; const s = scaleAt(w.z);
  for (const o of w.items) if (o.at === 'wall') { const h = handTo(w, o.x, o.y); if (h.d < bd && h.dy > -.35) { bd = h.d; best = o.id; } }
  if (best !== w.touch) { w.touch = best; w.hold = 0; if (best >= 0) w.events.push({ e: 'touch', id: best }); }
  if (best < 0) return; w.hold += STEP; if (w.hold < .22) return;
  const o = w.items[best]; o.at = 'hand'; o.scale = s; o.size = o.w / s; o.worth = o.value ? Math.max(1, Math.round(o.value / s)) : 0; w.stack.push(best); w.touch = -1; w.hold = 0; w.pace *= 1.13; w.events.push({ e: 'grab', id: best, s });
}
export const carriedKey = w => w.items.find(o => o.at === 'hand' && o.kind === 'schluessel');
function unlock(w) {
  const k = w.lock; if (!k || k.open) return; const key = carriedKey(w); k.near = 0; if (!key) return;
  const h = handTo(w, k.x, k.y); if (h.d > REACH + .1) { k.fit = 0; return; } k.near = key.size * scaleAt(w.z) / k.size;
  if (key.size * SMAX < k.size * .9) { key.at = 'wall'; w.stack = w.stack.filter(i => i !== key.id); w.events.push({ e: 'toosmall' }); return; } // grabbed with too large a shadow: it can never fit, so it goes back to its hook
  if (Math.abs(k.near - 1) < .11) { k.fit += STEP; if (k.fit > .3) { k.open = true; key.at = 'gone'; w.stack = w.stack.filter(i => i !== key.id); for (const o of w.items) if (o.at === 'hidden') o.at = 'wall'; w.events.push({ e: 'open' }); } } else k.fit = 0;
}
function torch(w) {
  const T = w.torch; if (!T) return; const P = w.level.torch.path, r2 = T.r * T.r; let n = 0, cx = 0, cy = 0; const s = scaleAt(w.z);
  if (w.t > 1 && Math.abs(shadowX(w) - T.x) < T.r + (.3 + w.stack.reduce((a, i) => Math.max(a, w.items[i].size), 0) * .5) * s) { let c = null; for (const [x, y] of outline(w)) { const a = x - T.x, b = y - T.y; if (a * a + b * b >= r2 || y < 0) continue; c ??= covers(w); if (c.some(q => x > q[0] && x < q[1] && y < q[2])) continue; n++; cx += x; cy += y; } }
  const area = n * AREA * s * s; w.seen = area; const was = w.sus;
  if (area > SEEN) { w.sus = Math.min(1, w.sus + STEP / .75); T.lost = 0; if (was <= .02) w.events.push({ e: 'hm' }); } else { w.sus = Math.max(0, w.sus - STEP / 1.3); T.lost += STEP; }
  if (w.sus > w.peak) w.peak = w.sus;
  if (w.sus >= 1) { w.over = 'caught'; w.events.push({ e: 'caught' }); return; }
  if (n && area > SEEN && w.sus > .2) { const a = cx / n - T.x, b = cy / n - T.y, d = hyp(a, b); if (d > .02) { const v = Math.min(1.9, d * 4) * STEP; T.x += a / d * v; T.y += b / d * v; } T.off = 1; return; }
  if (T.off && T.lost < .7) return;
  // on its rounds; after a chase it first walks back to where it left them
  const A = P[T.i], B = P[(T.i + 1) % P.length];
  if (T.wait > 0) { T.wait -= STEP * w.pace; return; }
  const m = smooth(T.u), px = A[0] + (B[0] - A[0]) * m, py = A[1] + (B[1] - A[1]) * m;
  if (T.off) { const a = px - T.x, b = py - T.y, d = hyp(a, b); if (d < .06) T.off = 0; else { const v = Math.min(3, d / STEP) * STEP; T.x += a / d * v; T.y += b / d * v; } return; }
  T.x = px; T.y = py; T.u += STEP * w.pace * w.level.torch.speed / Math.max(.3, hyp(B[0] - A[0], B[1] - A[1]));
  if (T.u >= 1) { T.u = 0; T.i = (T.i + 1) % P.length; T.wait = P[T.i][2] ?? .4; }
}
function leave(w) {
  if (!w.stack.some(i => w.items[i].worth) || scaleAt(w.z) > SMIN + .22) return; const X = shadowX(w); if (X < DOOR.x0 || X > DOOR.x1 - .35) return;
  const s = scaleAt(w.z); while (w.stack.length > 1 && LAMP_Y + (topOf(w) - LAMP_Y) * s > DOOR.h) { const id = w.stack.pop(); w.items[id].at = 'dropped'; w.events.push({ e: 'drop', id }); }
  w.over = 'out'; w.events.push({ e: 'out' });
}
export const worth = w => w.stack.reduce((a, i) => a + (w.items[i].worth || 0), 0);
export function clone(w) { return { ...w, items: w.items.map(o => ({ ...o })), stack: w.stack.slice(), lock: w.lock && { ...w.lock }, torch: w.torch && { ...w.torch }, cat: w.cat && { ...w.cat }, events: [] }; }

// a run as text: the wish of the finger ten times a second, x and scale in 64 steps each
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', EVERY = 6;
export const quant = (x, s) => [clamp(Math.round(x / W * 63), 0, 63), clamp(Math.round((1 / SMIN - 1 / s) / (1 / SMIN - 1 / SMAX) * 63), 0, 63)];
export const dequant = ([a, b]) => ({ x: a / 63 * W, s: 1 / (1 / SMIN - b / 63 * (1 / SMIN - 1 / SMAX)) });
export { EVERY };
export function pack(list) { let o = ''; for (let i = 0; i < list.length;) { let n = 1; while (i + n < list.length && n < 60 && list[i + n][0] === list[i][0] && list[i + n][1] === list[i][1]) n++; o += A64[list[i][0]] + A64[list[i][1]] + (n > 1 ? '.' + A64[n] : ''); i += n; } return o; }
export function unpack(t) { const out = []; for (let i = 0; i < t.length && out.length < 3000;) { const a = A64.indexOf(t[i]), b = A64.indexOf(t[i + 1]); if (a < 0 || b < 0) return null; i += 2; let n = 1; if (t[i] === '.') { n = A64.indexOf(t[i + 1]); i += 2; if (n < 1) return null; } while (n--) out.push([a, b]); } return out; }
