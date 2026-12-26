// The castle ghost of the test room, and his lantern. A is the chosen one (default); B and C are drafts, kept for comparison. Metres, y down, origin on the floor below him, he looks to the right.
// A 'the sleepwalker': night shirt and cap; his slippers walk below him, and there are no legs in them.
// B 'the ancestor':    thin, with a ruff; his head is not fastened and goes its own ways.
// C 'the beard':       nearly all of him is beard; he looks for his glasses, which are on his forehead. Down on the nose = he is looking.
// He is really translucent: no part is painted twice, the outlines lie outside of his shape only.
import { INK, CREAM, GOLD } from '../js/figures.js';
const { sin, cos, max, min, abs, hypot, PI } = Math, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NIGHT = { body: '150,166,238', edge: '205,212,255', rim: '222,220,255', line: '196,200,250', warm: '255,214,130', top: .36, low: .03 };
const LIT = { body: '200,222,255', edge: '244,250,255', rim: '255,246,222', line: '70,72,140', warm: '255,246,214', top: .58, low: .13 };
export const HANG = .2; // from the ring of the lantern down to its flame, the centre of the light

// ---- shapes: every part is a closed ring of points with the same sense of rotation, so that fill() makes their union
function ring(q, f) {
  if (f) q = q.map(f); let a = 0; const n = q.length; for (let i = 0; i < n; i++) { const b = q[(i + 1) % n]; a += q[i][0] * b[1] - b[0] * q[i][1]; } if (a < 0) q = [...q].reverse();
  const p = new Path2D(); p.moveTo(q[0][0], q[0][1]);
  for (let i = 0; i < n; i++) { const o = q[(i + n - 1) % n], a = q[i], b = q[(i + 1) % n], c = q[(i + 2) % n]; p.bezierCurveTo(a[0] + (b[0] - o[0]) / 6, a[1] + (b[1] - o[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, b[0], b[1]); }
  p.closePath(); return p;
}
const ball = (x, y, rx, ry = rx, a = 0) => ring(Array.from({ length: 10 }, (_, i) => { const u = i / 10 * TAU, X = cos(u) * rx, Y = sin(u) * ry; return [x + X * cos(a) - Y * sin(a), y + X * sin(a) + Y * cos(a)]; }));
function along(p, k) { // smooth way through the points p
  const n = p.length - 1, i = min(n - 1, k * n | 0), u = k * n - i, a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n, i + 2)], h = j => b[j] + .5 * u * (c[j] - a[j] + u * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + u * (3 * (b[j] - c[j]) + d[j] - a[j]))); return [h(0), h(1)];
}
function tube(p, w, m = 9, open) { // tapered and round at both ends, through the points p; w(k) = half width; open: the sides from k = .4 on, as lines
  const L = [], R = [], end = (c, d, q) => [c[0] + d[0] * q, c[1] + d[1] * q]; let A, B;
  for (let i = 0; i <= m; i++) { const k = i / m, a = along(p, max(0, k - .02)), b = along(p, min(1, k + .02)), c = along(p, k), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = w(k); L.push([c[0] - d[1] * q, c[1] + d[0] * q]); R.unshift([c[0] + d[1] * q, c[1] - d[0] * q]); if (!i) A = end(c, d, -q * .75); if (i === m) B = end(c, d, q * .75); }
  if (open) for (const e of [L, [...R].reverse()]) e.forEach((q, i) => i / m < .4 || (open.n = open.n === e ? e : (open.moveTo(...q), e), open.lineTo(...q)));
  return ring([A, ...L, B, ...R]);
}
const line = (g, q, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); q.forEach((p, i) => i ? p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
const oval = (g, x, y, a, b = a, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); };

/** parts: { p: ring, tint: 'r,g,b', a, flat: no light at its edge, open: lines over the parts behind it, edge: its whole ring as a line }. On an empty layer. */
function paint(g, parts, C, warm) {
  const fade = (c, a, b, y = -.05) => { const l = g.createLinearGradient(0, -1, 0, y); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(1, `rgba(${c},${b})`); return l; }, all = new Path2D(); for (const q of parts) all.addPath(q.p);
  g.lineJoin = g.lineCap = 'round'; for (const [c, w, a, b] of [[C.rim, .092, .95, .22], ['9,8,24', .05, 1, .45]]) { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = w; if (w < .09) g.stroke(all); g.globalCompositeOperation = 'source-over'; g.strokeStyle = fade(c, a, b); g.stroke(all); }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(all); g.globalCompositeOperation = 'source-over'; // the lines stay outside only
  g.fillStyle = fade(C.body, C.top, C.low); g.fill(all); for (const q of parts) if (q.tint) { g.fillStyle = `rgba(${q.tint},${q.a ?? .5})`; g.fill(q.p); }
  g.save(); g.clip(all); // light gathers at the edge, in two flat steps; warm on the side of the lantern
  const e = g.createLinearGradient(-.35, 0, .4, 0), rims = new Path2D(); for (const q of parts) if (!q.flat && !q.open) rims.addPath(q.p); e.addColorStop(0, `rgba(${C.edge},.26)`); e.addColorStop(.62, `rgba(${C.edge},.2)`); e.addColorStop(1, `rgba(${warm ? C.warm : C.edge},${warm ? .42 : .24})`); g.strokeStyle = e;
  g.lineWidth = .12; g.stroke(rims); g.lineWidth = .05; g.stroke(rims); g.restore();
  g.strokeStyle = fade(C.line, .8, .35); g.lineWidth = .015; for (const q of parts) if (q.open || q.edge) g.stroke(q.open || q.p);
}

/** One eye. open 0..1, look [x, y], happy: a closed arc. */
function eye(g, x, y, r, open, look, C, o = {}) {
  if (o.happy || open < .08) { const s = o.happy ? -1 : 1; line(g, [[x - r, y + r * .2], [x, y + r * .2 + s * r * 1.1, x + r, y + r * .2]], .05, o.happy ? '#ffffffcc' : '#ffffff99'); line(g, [[x - r, y + r * .2], [x, y + r * .2 + s * r * 1.1, x + r, y + r * .2]], .026, INK); return; }
  oval(g, x, y, r, r * 1.2); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); g.fillStyle = INK; const p = r * (o.pupil || .46) * (open < 1 ? .85 : 1); oval(g, x + look[0] * r * .5, y + look[1] * r * .6 + (1 - open) * r * .5, p, p * 1.15); g.fill(); g.fillStyle = '#fff'; oval(g, x + look[0] * r * .5 + p * .3, y + look[1] * r * .6 + (1 - open) * r * .5 - p * .45, p * .3); g.fill();
  if (open < 1) { const Y = y - r * 1.2 + r * 2.4 * (1 - open); g.fillStyle = `rgb(${C.lid})`; g.beginPath(); g.rect(x - r * 1.2, y - r * 1.5, r * 2.4, Y - y + r * 1.5); g.fill(); line(g, [[x - r * 1.2, Y - r * .1], [x + r * 1.2, Y + r * .1]], .016, INK); } g.restore();
  oval(g, x, y, r, r * 1.2); g.strokeStyle = INK; g.lineWidth = .019; g.stroke();
}
const LIDS = { night: '186,192,240', lit: '222,230,240' };
/** Arm with its hand as parts; from a over the elbow c to b. spread: fingers wide apart. */
function arm(a, c, b, w, spread = 0, fist = .062) {
  const d = Math.atan2(b[1] - c[1], b[0] - c[0]), open = new Path2D(), P = [{ p: tube([a, c, b], k => w * (1.15 - .15 * k - .5 * max(0, k - .75)), 8, open), open }];
  if (spread) { P.push({ p: ball(b[0], b[1], .058), flat: true, tint: '236,240,255', a: .3 }); for (const f of [-.95, -.3, .3, .95]) P.push({ p: tube([b, [b[0] + cos(d + f) * .08, b[1] + sin(d + f) * .08], [b[0] + cos(d + f * .8) * .15, b[1] + sin(d + f * .8) * .15]], k => .024 - .006 * k, 4), flat: true, tint: '236,240,255', a: .3 }); }
  else P.push({ p: ball(b[0], b[1], fist, fist * .88, d), flat: true, tint: '236,240,255', a: .3 });
  return P;
}

/** Where the ring of the lantern hangs. The flame is HANG below it: .5 ahead, 1.4 high, in every pose. o.hand overrides it (near a wall). */
export const handAt = o => o?.hand || [.5, -1.4 - HANG];

/** o: v 'A' | 'B' | 'C'; t seconds; mood 'calm' | 'sus' | 'shock' | 'catch' | 'sweet'; tilt radians, forward positive; walk 0..1; lit = lamp light on him;
 *  lanternOn = its light on his front; reach [x, y] = the free hand goes there (cord, switch, cat, shadow), the arm stretches; hand see handAt; look [x, y] -1..1.
 *  A lantern without the ghost: pass thumb: false.
 *  The lantern is not drawn here: call lantern(g, o) with the same o in the same frame afterwards. */
export function ghost(g, o = {}) {
  const T = g.getTransform(), px = clamp(hypot(T.a, T.b), 20, 600), b = o.reach || [0, 0], x0 = min(-1.35, b[0] - .3), x1 = max(1.45, b[0] + .3), y0 = min(-2.35, b[1] - .3), W = Math.ceil((x1 - x0) * px), Hh = Math.ceil((.2 - y0) * px), key = JSON.stringify([o, px]), v = o.v || 'A';
  let c = LAYER[v]; if (!c) { c = LAYER[v] = document.createElement('canvas'); c.g = c.getContext('2d'); }
  if (c.key !== key) { if (c.width < W || c.height < Hh) { c.width = max(W, c.width); c.height = max(Hh, c.height); } c.key = key; const q = c.g; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); q.setTransform(px, 0, 0, px, -x0 * px, -y0 * px); draw(q, o); }
  g.drawImage(c, 0, 0, W, Hh, x0, y0, W / px, Hh / px);
}
const LAYER = {}; // the last picture of every variant: he moves in steps of 1/12 s, the screen is faster. It also lets the caller fade him with globalAlpha
function draw(g, o) {
  const { v = 'A', t = 0, mood = 'calm', walk = 0, lit = false, lanternOn = false, reach = null } = o, C = { ...(lit ? LIT : NIGHT), lid: lit ? LIDS.lit : LIDS.night }, m = { calm: mood === 'calm', sus: mood === 'sus', shock: mood === 'shock', grab: mood === 'catch', sweet: mood === 'sweet' };
  const tilt = (o.tilt || 0) + (m.grab ? .06 : m.shock ? -.13 : m.sus ? .06 : 0), bob = sin(t * 3.1) * .022 - (m.shock ? .07 : 0), H = handAt(o);
  const D = ([x, y]) => { const k = clamp(-y / 1.5, 0, 1.2), l = 1 - min(1, k); return [x + tilt * k * 1.05 - walk * .26 * l * l + sin(t * 3.1 + y * 5) * .022 * l * (m.shock ? 2 : 1), y + bob]; };
  const blink = (t % 3.7) < .17, look = o.look || (m.sus ? [.7 * sin(t * 1.5), 0] : m.grab ? [.8, .1] : [.55, .1]);
  g.save(); (v === 'B' ? ancestor : v === 'C' ? beard : sleeper)(g, { ...o, t, walk, reach, C, m, D, H, tilt, bob, blink, look, warm: lanternOn }); g.restore();
}
// the free arm of all three: shoulder s; where the hand is in every mood
function free(q, s, w, home) {
  const { m, t, reach } = q; if (!reach && home.none && (m.calm || m.sus)) return []; const h = reach || (m.grab ? [s[0] + .98, s[1] + .1 + sin(t * 14) * .012] : m.shock ? [s[0] - .3, s[1] - .34] : m.sweet ? [s[0] + (home.none ? .78 : .5), s[1] + .12 + sin(t * 5) * .02] : m.sus ? home.sus || home.calm : home.calm), far = hypot(h[0] - s[0], h[1] - s[1]);
  return arm(s, [(s[0] + h[0]) / 2 + (m.shock ? -.07 : 0), (s[1] + h[1]) / 2 + (m.shock ? .1 : .14 / (1 + far))], h, w, m.grab || m.shock || !!reach && !m.sweet);
}
const hold = (q, s, w) => arm(s, [max(s[0] + .1, q.H[0] - .19), s[1] - .08 + (q.H[1] + 1.6) * .3], [q.H[0] - .015, q.H[1] - .03], w, 0, .074);
const headAt = (g, [x, y], r) => { g.translate(x, y); g.rotate(r); }, placed = ([x, y], r) => ([a, b]) => [x + a * cos(r) - b * sin(r), y + a * sin(r) + b * cos(r)];

// ---- A
const SKIN = { night: ['176,188,246', .55, '108,78,206', '120,132,220', .42], lit: ['218,230,255', .7, '150,116,232', '208,224,255', .42] }, COLD = '120,150,240'; // skin, how solid head and cap are, cap, shirt, how solid the chest is
/** Wide sleeve of the night shirt round the arm a, c, b; its cuff hangs down. */
function sleeve(a, c, b) {
  const p = [a, c, b], len = hypot(c[0] - a[0], c[1] - a[1]) + hypot(b[0] - c[0], b[1] - c[1]), e = min(.6, .56 / len), s = b[0] >= c[0] ? 1 : -1, up = [], low = []; let d;
  for (let i = 0; i <= 5; i++) { const k = e * i / 5, u = along(p, k), v = along(p, min(1, k + .03)), l = hypot(v[0] - u[0], v[1] - u[1]) || 1, w = .08 + .03 * i / 5; d = [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; up.push([u[0] + d[1] * s * w, u[1] - d[0] * s * w]); low.unshift([u[0] - d[1] * s * w, u[1] + d[0] * s * w + .1 * (i / 5) ** 2]); }
  const A = up[5], B = low[0], mid = (k, q) => [A[0] + (B[0] - A[0]) * k + d[0] * q, A[1] + (B[1] - A[1]) * k + d[1] * q]; return ring([...up, mid(.25, .035), mid(.5, -.012), mid(.75, .035), ...low]);
}
/** Like paint(), but every part has its own transparency and covers what is behind it: { p, c: 'r,g,b', a: how solid, b: at the hem, no: no line round it, then(g): drawn on it }. The feet were painted before. */
function glass(g, parts, C, lit) {
  const all = new Path2D(), fade = (c, a, b) => { const l = g.createLinearGradient(0, -1, 0, -.25); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(1, `rgba(${c},${b})`); return l; }; for (const q of parts) all.addPath(q.p); g.lineJoin = g.lineCap = 'round';
  for (const [c, w, a, b] of [[C.rim, .092, .95, .35], ['9,8,24', .052, 1, .7]]) { g.strokeStyle = fade(c, a, b); g.lineWidth = w; g.stroke(all); }
  g.save(); g.clip(all);
  for (const q of parts) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(q.p); g.globalCompositeOperation = 'source-over'; g.fillStyle = q.b == null ? `rgba(${q.c},${q.a})` : fade(q.c, q.a, q.b); g.fill(q.p); if (!q.no) { g.strokeStyle = lit ? 'rgba(62,64,150,.8)' : `rgba(${C.line},.75)`; g.lineWidth = .026; g.stroke(q.p); } if (q.then) { g.save(); g.clip(q.p); q.then(g); g.restore(); } }
  g.restore(); const T = g.getTransform(), W = g.canvas.width, Hh = g.canvas.height; if (!glass.c) { glass.c = document.createElement('canvas'); glass.g = glass.c.getContext('2d'); } if (glass.c.width !== W || glass.c.height !== Hh) { glass.c.width = W; glass.c.height = Hh; }
  const q = glass.g; for (const [c, a, x, y] of [[COLD, lit ? .5 : .45, .062, -.03], ['250,252,255', lit ? .8 : .7, -.02, .009]]) { // cold away from the lantern, a thin bright line towards it: his shape without his shape moved a little
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.fillStyle = 'rgba(0,0,0,0)'; q.fillRect(0, 0, W, Hh); q.setTransform(T); q.globalCompositeOperation = 'source-over'; q.fillStyle = `rgb(${c})`; q.fill(all); q.globalCompositeOperation = 'destination-out'; q.translate(x, y); q.fill(all);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(glass.c, 0, 0); g.restore(); }
}
/** A slipper with nobody in it. Solid: ink all round. */
function slipper(g, [x, y], r, far) {
  g.save(); g.translate(x, y); g.rotate(r); if (far) g.scale(.88, .88); g.lineJoin = 'round';
  const sole = ring([[-.135, -.05], [-.1, -.068], [-.02, -.08], [.03, -.115], [.1, -.09], [.145, -.02], [.125, .032], [0, .036], [-.13, .032]]), pom = ball(.075, -.11, .038);
  for (const [w, c] of [[.092, far ? 'rgba(222,220,255,.5)' : 'rgba(255,241,207,.9)'], [.052, INK]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(sole); g.stroke(pom); }
  g.globalCompositeOperation = 'destination-out'; g.fill(sole); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(${far ? '150,48,66' : '214,64,66'},.85)`; g.fill(sole);
  oval(g, -.062, -.056, .062, .017, -.12); g.fillStyle = INK; g.fill(); line(g, [[-.12, .008], [.12, .008]], .012, far ? '#5c1c34' : '#8e2438'); // the opening is empty
  g.lineWidth = .03; g.strokeStyle = INK; g.stroke(pom); g.fillStyle = far ? '#b9a9b8' : CREAM; g.fill(pom); g.restore();
}
function sleeper(g, q) {
  const { t, m, C, D, tilt, walk, blink, look, lit } = q, [skin, solid, violet, cloth, chest] = SKIN[lit ? 'lit' : 'night'], yawn = m.calm && t % 7 > 5.2 ? sin((t % 7 - 5.2) / 1.8 * PI) : 0;
  const r = tilt * .7 + (m.sweet ? .16 : m.sus ? .05 : 0) - yawn * .2 + (m.calm ? sin(t * 1.5) * .05 + .13 : 0), hc = D([.035, -1.235]); if (m.sus) { hc[0] += .08; hc[1] += .03; } if (m.grab) hc[0] += .05; if (m.shock) { hc[0] -= .06; hc[1] -= .05; } if (m.calm) hc[1] += .02 * (1 - yawn) + sin(t * 1.5) * .008; const P = placed(hc, r);
  // his feet, or rather not
  const foot = f => { const a = -t * TAU * 1.15 + f * PI, up = max(0, sin(a)) * walk; slipper(g, [(f ? .15 : -.17) * (1 - walk) - .03 - .1 * walk + cos(a) * .3 * walk, -.036 - f * .04 - up * (f ? .16 : .2) - (m.shock ? .12 : 0)], m.shock ? .5 * (f ? -1 : 1) : up * .4 - max(0, cos(a)) * .16 * walk * (sin(a) > -.3) - (m.calm && !walk && f ? max(0, sin(t * 4)) * .3 : 0), f); }; foot(1);
  // the arms: the hand with the lantern is the far one
  const wrap = (a, c, b, spread) => { const w = k => .05 - .012 * k, d = Math.atan2(b[1] - c[1], b[0] - c[0]), H = [{ p: tube([a, c, b], w, 10), c: skin, a: solid }];
    if (spread) { for (const f of [-1.05, -.35, .25, .85]) H.push({ p: tube([[b[0] + cos(d + f) * .03, b[1] + sin(d + f) * .03], [b[0] + cos(d + f) * .1, b[1] + sin(d + f) * .1], [b[0] + cos(d + f * .75) * .175, b[1] + sin(d + f * .75) * .175]], k => .027 - .004 * k, 4), c: skin, a: solid }); H.push({ p: ball(b[0], b[1], .068), c: skin, a: solid, no: true }); }
    else H.push({ p: ball(b[0], b[1], .07, .064, d), c: skin, a: solid });
    return [...H, { p: sleeve(a, c, b), c: cloth, a: chest + .14 }]; };
  const s = D([.03, -.94]), h = q.H, holding = wrap(s, [max(s[0] + .1, h[0] - .14), s[1] + .01 + (h[1] + 1.6) * .3], [h[0] - .015, h[1] - .03]);
  const s2 = D([-.2, -.86]), b = q.reach || (m.grab ? [s2[0] + 1.02, s2[1] + .02 + sin(t * 14) * .012] : m.shock ? [s2[0] - .3, s2[1] - .42] : m.sweet ? [s2[0] + .56, s2[1] + .1 + sin(t * 5) * .02] : D(m.sus ? [-.42, -.6] : [-.3, -.5])), far = hypot(b[0] - s2[0], b[1] - s2[1]);
  const other = wrap(s2, [(s2[0] + b[0]) / 2 + (m.shock ? -.1 : m.sus ? -.06 : 0), (s2[1] + b[1]) / 2 + (m.shock ? .13 : m.calm || m.sus ? 0 : .16 / (1 + far))], b, m.grab || m.shock || m.sus || !!q.reach && !m.sweet);
  // round upper back, belly in front; the shirt has slipped off one shoulder
  const shirt = ring([[.14, -1.06], [.175, -.96], [.17, -.8], [.215, -.62], [.27, -.45], [.33, -.31], [.22, -.34], [.13, -.28], [.03, -.34], [-.07, -.28], [-.17, -.34], [-.27, -.28], [-.39, -.31], [-.33, -.46], [-.26, -.66], [-.27, -.8], [-.325, -.91], [-.25, -.925], [-.12, -.96], [.01, -1.03]].map(D)), body = ring([[.02, -1.2], [.2, -1.12], [.24, -1.0], [.02, -.9], [-.2, -.84], [-.29, -.9], [-.295, -1.0], [-.23, -1.08], [-.13, -1.15]].map(D));
  const cap = (m.shock ? [[0, -.15], [.02, -.3], [-.03, -.43], [.02, -.57]] : m.sus ? [[-.01, -.14], [-.03, -.29], [.06, -.41], [.145, -.52], [.11, -.65], [-.015, -.705], [-.13, -.65], [-.155, -.54]] : m.grab ? [[0, -.15], [-.1, -.27], [-.3, -.28 + sin(t * 9) * .03], [-.52, -.2 + sin(t * 9 + 1) * .04]] : [[0, -.15], [-.08, -.28], [-.25 - walk * .06, -.26], [-.34 - walk * .1, -.08], [-.36 - walk * .16 + sin(t * 3) * .02, .13 - walk * .1]]).map(P), tip = cap[cap.length - 1];
  const over = b[1] < hc[1] && b[0] > hc[0] - .1; // a hand that goes up in front passes behind his head
  glass(g, [...holding, ...over ? other : [], { p: body, c: skin, a: solid * .85 },
    { p: shirt, c: cloth, a: chest + (lit ? .06 : 0), b: lit ? .2 : .1, then: g => {
      for (const [a, b] of [[-.16, -.28], [-.07, -.16], [.03, -.02], [.12, .17]]) line(g, [D([a, -.8]), [...D([a - .015, -.58]), ...D([b, -.36])]], .02, `rgba(${COLD},${lit ? .75 : .7})`); // folds
      line(g, [[-.33, -.89], [-.12, -.935, .02, -1.005], [.16, -1.04]].map((p, i) => i === 1 ? [...D(p.slice(0, 2)), ...D(p.slice(2))] : D(p)), .03, `rgba(${C.rim},.85)`); // its hem at the neck
      const c = D([.1, -.53]); g.save(); g.translate(...c); g.rotate(.16); g.fillStyle = `rgba(${violet},.72)`; g.beginPath(); g.moveTo(-.07, -.055); g.lineTo(.06, -.07); g.lineTo(.072, .06); g.lineTo(-.06, .07); g.closePath(); g.fill(); for (const [x, y] of [[-.062, -.02], [.062, .02], [.02, -.062], [-.02, .062]]) line(g, abs(x) > abs(y) ? [[x - .011, y], [x + .011, y]] : [[x, y - .011], [x, y + .011]], .014, `rgba(${C.rim},.95)`); g.restore(); } },
    { p: tube([[-.12, .04], [-.2, .08], [-.27, .16]].map(P), k => .06 - .045 * k, 5), c: '240,240,255', a: solid }, // a little hair in his neck
    { p: ring([[-.2, -.02], [-.17, -.17], [0, -.24], [.15, -.17], [.19, -.02], [.2, .11], [.14, .2], [.02, .235], [-.1, .21], [-.18, .12]].map(P)), c: skin, a: solid },
    { p: ring([[.13, -.02], [.2, -.03], [.27, .03], [.29, .095], [.245, .13], [.18, .115], [.135, .06]].map(P)), c: lit ? '255,158,158' : '214,128,170', a: solid + .1 },
    { p: tube(cap, k => min(1, .72 + k * 4) * (m.sus ? .2 * max(0, 1 - k * 3.6) ** 1.1 + .042 : .2 * (1 - k) ** (m.shock ? 1.5 : 1.1) + .024), m.sus ? 24 : 14), c: violet, a: solid }, { p: ring([[-.2, -.08], [-.2, -.19], [-.12, -.3], [.02, -.335], [.14, -.28], [.2, -.17], [.2, -.08], [0, -.12]].map(P)), c: violet, a: solid, no: true }, { p: ball(tip[0], tip[1], .062), c: '255,241,224', a: .9 }, ...over ? [] : other], C, lit);
  foot(0); headAt(g, hc, r); line(g, [[-.2, -.09], [0, -.155, .18, -.115]], .075, `rgba(${lit ? '62,64,150,.6' : '9,8,24,.5'})`); line(g, [[-.2, -.09], [0, -.155, .18, -.115]], .055, `rgba(${C.rim},.95)`); // turned-up brim
  const shut = blink || yawn > .4, big = m.sus || m.shock, e = { happy: m.sweet, pupil: m.shock ? .28 : m.sus ? .32 : .46 }, X = big ? [-.068, .095] : [-.055, .095];
  eye(g, X[0], -.01, m.sus ? .072 : m.shock ? .062 : .056, shut ? 0 : m.calm ? .35 : 1, look, C, e); eye(g, X[1], -.02, m.sus ? .085 : m.shock ? .07 : .062, shut ? 0 : m.calm ? .55 : 1, look, C, e);
  if (m.calm) for (const x of X) line(g, [[x - .045, .08], [x, .108, x + .042, .078]], .015, lit ? 'rgba(62,64,150,.7)' : `rgba(${C.line},.9)`); // bags under the eyes
  mouth(g, q, .085, m.sus ? .165 : .155, yawn);
}
function mouth(g, { m }, x, y, yawn = 0) {
  if (m.shock || yawn > .1) { oval(g, x, y, .035 + .012 * yawn, m.shock ? .05 : .055 * yawn); g.fillStyle = INK; g.fill(); }
  else if (m.grab) { g.beginPath(); g.moveTo(x - .075, y - .025); g.quadraticCurveTo(x + .01, y + .005, x + .075, y - .035); g.quadraticCurveTo(x + .03, y + .085, x - .02, y + .06); g.closePath(); g.fillStyle = INK; g.fill(); }
  else line(g, m.sweet ? [[x - .06, y - .01], [x, y + .05, x + .055, y - .02]] : m.sus ? [[x - .04, y + .01], [x + .04, y - .005]] : [[x - .045, y + .005], [x, y + .022, x + .04, y + .008]], .022, INK);
}

// ---- B
function ancestor(g, q) {
  const { t, m, C, D, tilt, walk, blink, look } = q, lag = sin(t * 3.1 - 1) * .025, off = m.shock ? [-.02, -.2] : m.sus ? [.03, -.13] : m.grab ? [-.17, -.05] : m.sweet ? [-.03, .07] : [-walk * .07, 0], r = m.sweet ? .3 : m.sus ? .22 + sin(t * 1.5) * .12 : m.shock ? -.12 : m.grab ? -.22 : tilt * .4 + sin(t * 1.5) * .05 - walk * .1;
  const c = D([-.03, -1.475]), hc = [c[0] + off[0], c[1] + off[1] + lag], P = placed(hc, r), rc = D([-.05, -1.045]), R = placed(rc, tilt * .8 - .06), open = m.shock ? 1.5 : 1, w = walk * .5 + .5;
  const frill = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, k = i % 2 ? .9 : 1.05; return R([cos(a) * .31 * k, sin(a) * .09 * k * open]); });
  const spine = [D([-.05, -1.0]), D([-.03, -.82]), D([-.04, -.6]), D([-.07, -.4]), D([-.17 - .06 * w, -.23]), D([-.33 - .1 * w, -.16]), D([-.47 - .1 * w, -.23]), D([-.45 - .1 * w, -.33])], wide = k => k < .5 ? .165 - .05 * sin(k * TAU) : .165 * (1 - (k - .5) * 1.9);
  const s = D([.03, -.95]), s2 = D([-.13, -.95]);
  paint(g, [...free(q, s2, .05, { calm: D([-.3, -.62]), sus: D([.2, -.84]) }), { p: tube(spine, wide, 18) }, { p: ring(frill), tint: '250,250,255', a: .4, edge: true, flat: true }, ...hold(q, s, .048),
    { p: ring([[-.13, -.04], [-.14, -.18], [-.03, -.285], [.09, -.23], [.125, -.08], [.12, .05], [.105, .13], [.095, .165], [.1, .215], [.045, .18], [-.02, .145], [-.1, .08]].map(P)) }, { p: ring([[.09, -.08], [.15, -.03], [.225, .04], [.235, .075], [.19, .085], [.1, .06]].map(P)), tint: '255,130,120', a: .4, flat: true, edge: true },
    ...[[[-.1, -.07], [-.19, -.1], [-.27, -.17]], [[-.1, -.01], [-.21, -.01], [-.3, -.05]], [[-.09, .05], [-.18, .08], [-.25, .06]]].map(h => ({ p: tube(h.map(P), k => .045 - .03 * k, 5), tint: '250,250,255', a: .5, flat: true }))], C, q.warm);
  for (let i = 0; i < 28; i += 2) { const a = i / 28 * TAU; line(g, [R([cos(a) * .15, sin(a) * .035 * open]), R([cos(a) * .27, sin(a) * .076 * open])], .012, `rgba(${C.line},.75)`); } // pleats
  for (const y of [-.92, -.83, -.74]) line(g, [D([-.13, y - .03]), D([-.03, y + .03]), D([.07, y - .03])], .013, `rgba(${C.line},.6)`); // slashes of the doublet
  line(g, [D([-.13, -.42]), [...D([-.15, -.25]), ...D([-.34 - .1 * w, -.17])]], .013, `rgba(${C.line},.5)`);
  headAt(g, hc, r); g.lineCap = 'round'; line(g, [[-.03, -.3], [-.1, -.42, .02, -.42], [.09, -.41, .05, -.35]], .02, `rgba(${C.rim},.95)`); // his last hair
  const op = blink ? 0 : m.calm ? .56 : 1, e = { happy: m.sweet, pupil: m.shock ? .26 : .46 }; eye(g, -.05, -.07, .048, op, look, C, e); eye(g, .07, -.08, m.sus ? .066 : .052, op, look, C, e);
  const b = m.shock ? -.05 : m.sus ? -.03 : 0; line(g, [[-.1, -.145 + b], [-.05, -.185 + b, 0, -.155 + b]], .022, INK); line(g, [[.03, -.16 + b * 1.4], [.08, -.2 + b * 1.4, .12, -.15 + b]], .022, INK); mouth(g, q, .045, .1);
}

// ---- C
function beard(g, q) {
  const { t, m, C, D: D0, blink, look, tilt, walk } = q, bris = m.shock ? 1.13 : 1, S = p => D0([p[0] * 1.06, p[1] * 1.07]), wob = (i, y) => sin(t * 3 + i * 1.9) * .018 * clamp(1 + y / 1.2, 0, 1);
  const out = [[-.03, -1.5], [.13, -1.45], [.22, -1.3], [.23, -1.14], [.31, -1.03], [.29, -.93], [.42, -.76], [.37, -.67], [.47, -.45], [.37, -.4], [.42, -.17], [.24, -.27], [.19, -.06], [.05, -.24], [-.05, -.03], [-.15, -.24], [-.31, -.08], [-.33, -.3], [-.52, -.24], [-.46, -.47], [-.54, -.6], [-.43, -.74], [-.46, -.87], [-.35, -.96], [-.38, -1.08], [-.28, -1.16], [-.28, -1.32], [-.19, -1.45]].map(([x, y], i) => S([x * (y > -1.1 ? bris : 1) + wob(i, y), y]));
  const s = D0([.1, -.94]), s2 = D0([-.2, -.92]), hc = S([-.03, -1.27]), r = tilt * .4 + (m.sweet ? .1 : 0);
  const chin = [[-.3, -1.18], [-.22, -1.1], [-.15, -1.13], [-.07, -1.07], [.02, -1.11], [.1, -1.06], [.17, -1.1], [.28, -1.13]].map(S), body = ring(out);
  paint(g, [...free(q, s2, .062, { none: true }), { p: body }, ...hold(q, s, .06), { p: ball(...S([.11, -1.15]), .092, .08), tint: '255,110,100', a: .55, flat: true, edge: true }], C, q.warm);
  g.save(); g.clip(body); const h = g.createLinearGradient(0, -1.1, 0, -.1); h.addColorStop(0, `rgba(${C.edge},.42)`); h.addColorStop(1, `rgba(${C.edge},.0)`); g.fillStyle = h; g.beginPath(); chin.forEach((p, i) => i ? g.quadraticCurveTo(chin[i - 1][0], p[1] + .02, ...p) : g.moveTo(...p)); g.lineTo(1, -1.1); g.lineTo(1, 0); g.lineTo(-1, 0); g.lineTo(-1, -1.1); g.closePath(); g.fill(); g.lineWidth = .02; g.strokeStyle = `rgba(${C.line},.75)`; g.beginPath(); chin.forEach((p, i) => i ? g.quadraticCurveTo(chin[i - 1][0], p[1] + .02, ...p) : g.moveTo(...p)); g.stroke(); g.restore();
  for (const [a, y, b, z, c] of [[-.24, -.98, -.36, -.42, -.05], [-.12, -.98, -.18, -.36, -.04], [.0, -.95, -.02, -.34, .03], [.11, -.93, .17, -.4, .05], [.2, -.84, .33, -.45, .04]]) line(g, [S([a, y]), [...S([(a + b) / 2 + c, (y + z) / 2]), ...S([b, z])]], .014, `rgba(${C.line},.6)`); // strands
  headAt(g, hc, r); const down = m.sus || m.grab, y = -.01, op = blink ? 0 : m.calm ? .62 : 1, X = [-.07, .1];
  if (down) for (const x of X) { oval(g, x, y, .098); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); }
  X.forEach((x, i) => eye(g, x, y, down ? .078 : m.shock ? .056 : .052, op, look, C, { happy: m.sweet, pupil: m.shock ? .3 : down ? .5 : .55 }));
  const G = m.shock ? [-.0, -.37, -.3] : down ? [0, y, 0] : [0, -.205, .05]; g.save(); g.translate(G[0], G[1]); g.rotate(G[2]); // the glasses
  for (const [w, c] of [[.05, INK], [.024, GOLD]]) { g.lineWidth = w; g.strokeStyle = c; const k = down || m.shock ? .098 : .078; for (const x of X) { oval(g, x, 0, k, down || m.shock ? k : k * .72); g.stroke(); } g.beginPath(); g.moveTo(X[0] - k, 0); g.lineTo(X[0] - k - .07, -.01); g.stroke(); } if (!down) for (const x of X) line(g, [[x - .035, .015], [x + .01, -.03]], .016, '#ffffffcc'); g.restore();
  const b = m.shock ? -.13 : down ? -.125 : m.sweet ? -.09 : -.088; for (const [x, a] of [[X[0], m.sus ? -.15 : .1], [X[1], m.sus ? -.3 : -.1]]) { oval(g, x, y + b, .072, .027, a); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = .026; g.stroke(); g.fill(); } // brows
  if (m.shock || m.grab) { oval(g, .06, .27, m.grab ? .075 : .05, .058); g.fillStyle = INK; g.fill(); } else if (m.sweet) line(g, [[-.02, .225], [.05, .3, .12, .22]], .024, INK);
}

/** His lantern, in the frame of the ghost, hanging from handAt(o). It swings with walk; lanternOn: it burns. The circle of light belongs to the room. */
export function lantern(g, o = {}) {
  const { t = 0, walk = 0, lanternOn = true } = o, [x, y] = handAt(o); g.save(); g.translate(x, y); g.rotate(sin(t * 2.4) * .04 + sin(t * TAU * 1.15) * .09 * walk - (o.mood === 'shock' ? .3 : 0)); g.lineJoin = g.lineCap = 'round'; const on = lanternOn;
  if (on) for (const [r, a] of [[.27, .13], [.19, .2]]) { oval(g, 0, HANG, r); g.fillStyle = `rgba(255,226,140,${a})`; g.fill(); }
  const box = () => { g.beginPath(); g.moveTo(-.068, HANG - .085); g.lineTo(.068, HANG - .085); g.lineTo(.088, HANG + .09); g.lineTo(-.088, HANG + .09); g.closePath(); }, hood = () => { g.beginPath(); g.moveTo(-.1, HANG - .08); g.quadraticCurveTo(-.05, HANG - .1, -.03, HANG - .15); g.lineTo(.03, HANG - .15); g.quadraticCurveTo(.05, HANG - .1, .1, HANG - .08); g.closePath(); }, foot = () => { g.beginPath(); g.rect(-.105, HANG + .085, .21, .035); };
  for (const [c, w] of [[CREAM, .075], [INK, .045]]) { g.strokeStyle = c; g.lineWidth = w; for (const f of [box, hood, foot]) { f(); g.stroke(); } g.lineWidth = w * .75; g.beginPath(); g.arc(0, .025, .034, 0, TAU); g.stroke(); }
  g.strokeStyle = GOLD; g.lineWidth = .014; g.beginPath(); g.arc(0, .025, .034, 0, TAU); g.stroke(); box(); g.fillStyle = on ? '#fff6cf' : '#3b3778'; g.fill();
  if (on) { const f = sin(t * 11) * .012; g.fillStyle = GOLD; g.beginPath(); g.moveTo(0, HANG + .07); g.bezierCurveTo(-.06, HANG + .05, -.03, HANG - .01, f, HANG - .065); g.bezierCurveTo(.03, HANG - .01, .06, HANG + .05, 0, HANG + .07); g.fill(); } else line(g, [[-.03, HANG + .05], [.03, HANG - .05]], .014, '#8d88c9');
  g.fillStyle = '#c9952a'; hood(); g.fill(); foot(); g.fill(); line(g, [[0, HANG - .08], [0, HANG - .07]], .014, INK); g.restore();
  if ((o.v || 'A') === 'A' && o.thumb !== false) { g.save(); g.lineCap = 'round'; for (const [w, c] of [[.066, INK], [.036, o.lit ? '#e9eefc' : '#b3b9ea']]) line(g, [[x - .05, y - .03], [x - .01, y - .008, x + .026, y + .01]], w, c); g.restore(); } // his thumb lies over the ring
}
