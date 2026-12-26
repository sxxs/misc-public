// The kitten: black, young, green eyes. Metres, y down, origin on the floor below her, looking right. Pure functions of o:
// { v 'A' plush, the chosen one (default) | 'B' tousled | 'C' slender: drafts, t seconds, pose, look [x, y] -1..1, blink 0..1, lit }.
// lit: does light fall on the wall behind her HEAD? Ask at HEAD metres above her feet, not at the feet: on the cabinet those are in shadow while the wall is bright.
export const HEAD = .35;
import { INK, CREAM } from '../js/figures.js';
const { sin, cos, hypot, abs, max, min, round, PI } = Math, TAU = PI * 2;
const KIND = {
  A: { hx: .01, hy: -.335, bw: .135, top: -.25, fur: 0, eye: { x: .1, y: .026, w: .07, h: .077, rot: 0 }, iris: ['#17984f', '#5dfa6b', '#c9ff9c'], nose: .078,
    head: [[0, -.15], [.11, -.143], [.195, -.08], [.226, .025], [.19, .11], [.095, .152], [0, .157]], ear: [[.055, -.125], [.112, -.205], [.158, -.236], [.182, -.21], [.192, -.12], [.175, -.03], [.1, -.05]], inner: [[.108, -.146], [.153, -.206], [.168, -.108]] },
  B: { hx: .02, hy: -.315, bw: .135, top: -.26, fur: .021, eye: { x: .087, y: .018, w: .059, h: .066, rot: .1 }, iris: ['#4f9a1c', '#b4f73c', '#ecffa0'], nose: .07,
    head: [[0, -.128], [.085, -.128], [.16, -.075], [.205, .02], [.165, .095], [.08, .132], [0, .14]], ear: [[.03, -.1], [.1, -.19], [.196, -.25], [.203, -.232], [.198, -.13], [.165, -.02], [.09, -.03]], inner: [[.088, -.13], [.176, -.215], [.168, -.085]] },
  C: { hx: .012, hy: -.335, bw: .1, top: -.3, fur: 0, eye: { x: .083, y: .014, w: .067, h: .058, rot: .2 }, iris: ['#0c9a5e', '#38ff93', '#c4ffd2'], nose: .066,
    head: [[0, -.108], [.085, -.114], [.158, -.07], [.182, 0], [.135, .08], [.062, .125], [0, .134]], ear: [[.022, -.09], [.085, -.19], [.18, -.262], [.199, -.25], [.203, -.14], [.17, -.02], [.08, -.03]], inner: [[.08, -.118], [.177, -.222], [.174, -.078]] } };

// ---- shapes: closed soft curves through points, always clockwise, so that they melt into one outline ----
const both = h => [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
function soft(P, n = 5) { const L = P.length, o = []; for (let i = 0; i < L; i++) { const a = P[(i + L - 1) % L], b = P[i], c = P[(i + 1) % L], d = P[(i + 2) % L]; for (let j = 0; j < n; j++) { const t = j / n, q = t * t, k = q * t; o.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * q + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * k))); } } return o; }
function shape(P, fur = 0, n = 5) {
  let q = n ? soft(P, n) : P, a = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; a += p[0] * r[1] - r[0] * p[1]; }); if (a < 0) q = q.slice().reverse();
  const g = new Path2D(); if (!fur) { q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); return g; }
  const D = [0]; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; D.push(D[i] + hypot(r[0] - p[0], r[1] - p[1])); }); const all = D[q.length], N = max(6, round(all / .048)); let i = 0;
  const on = s => { while (i < q.length - 1 && D[i + 1] < s) i++; const p = q[i], r = q[(i + 1) % q.length], k = (s - D[i]) / (D[i + 1] - D[i] || 1); return [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k]; };
  let p = on(0); g.moveTo(p[0], p[1]); for (let j = 1; j <= N; j++) { const r = j === N ? q[0] : on(all * j / N), dx = r[0] - p[0], dy = r[1] - p[1], l = hypot(dx, dy) || 1, f = fur * (.65 + .5 * abs(sin(j * 2.4))), x = r[0] + dx * .12 + dy / l * f, y = r[1] + dy * .12 - dx / l * f; g.quadraticCurveTo(p[0] + dx * .5 + dy / l * f * .75, p[1] + dy * .5 - dx / l * f * .75, x, y); g.lineTo(r[0], r[1]); p = r; }
  g.closePath(); return g;
}
const oval = (x, y, a, b = a, r = 0) => { const g = new Path2D(); g.ellipse(x, y, a, b, r, 0, TAU); return g; };
const bez = (a, b, c, d, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(m => u * u * u * a[m] + 3 * u * u * t * b[m] + 3 * u * t * t * c[m] + t * t * t * d[m]); });
function limb(p, w0, w1, fur = 0, belly = 0) { // a leg or a tail along points, w0 -> w1 wide, round end
  const L = [], R = [], n = p.length - 1; p.forEach((q, i) => { const a = p[max(0, i - 1)], b = p[min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, k = i / n, w = w0 + (w1 - w0) * k + belly * sin(k * PI); L.push([q[0] + dy / l * w, q[1] - dx / l * w]); R.unshift([q[0] - dy / l * w, q[1] + dx / l * w]); if (i === n) for (const s of [-1.2, -.75, -.25, .25, .75, 1.2]) L.push([q[0] + dx / l * w * cos(s) - dy / l * w * sin(s), q[1] + dy / l * w * cos(s) + dx / l * w * sin(s)]); });
  const g = shape([...L, ...R], fur, fur ? 2 : 0), e = g.edge = new Path2D(); [...L.slice(1), ...R.slice(0, -1)].forEach((q, i) => i ? e.lineTo(q[0], q[1]) : e.moveTo(q[0], q[1])); return g; // edge: open at the root, there the leg grows out of the fur
}
const kink = (P, a = -1.1) => { const n = P.length - 1, c = P[n - round(n / 5)], C = cos(a), S = sin(a); return P.map(([x, y], i) => i <= n - round(n / 5) ? [x, y] : [c[0] + (x - c[0]) * C - (y - c[1]) * S, c[1] + (x - c[0]) * S + (y - c[1]) * C]); }; // her mark: the last fifth of the tail is bent
const move = (p, m) => { const g = new Path2D(); g.addPath(p, m); return g; };

// ---- poses ----
const SITS = { sit: 1, purr: 1, meow: 1, talk: 1 };
/** Which way the face is turned, 1 right .. -1 left; never quite to the front. */
const turned = o => { const x = o.look?.[0] || 0; return x >= 0 ? 1 : max(-1, 1 + x * 5); };
function headA(k, t, p, b, d) {
  if (p === 'sleep') return { x: .115, y: -.16 + sin(t * 1.5) * .004, r: .16, f: .012, d: 1 };
  if (p === 'stand') return { x: .125, y: -.335 + b, r: .05 * d, f: .024 * d };
  if (p === 'jump') return { x: .15, y: -.41, r: -.12, f: .03, d: 1 };
  if (p === 'purr') return { x: .022 + sin(t * 1.6) * .008, y: k.hy + .006 + sin(t * 50) * .0012, r: .15 + sin(t * 1.6) * .05, f: .014 };
  if (p === 'meow') return { x: .022, y: k.hy - .01, r: -.13 * d, f: .026 * d };
  if (p === 'talk') return { x: .01 + sin(t * 1.9) * .006, y: k.hy + b + sin(t * 7) * .002, r: -.05 + sin(t * 1.9) * .05, f: .022 * d };
  return { x: k.hx, y: k.hy + b, r: .14 * d, f: .02 * d };
}
/** Where the head is: x, y, turn; f = how far the face looks to the right. */
function headOf(o) {
  const k = KIND[o.v] || KIND.A, t = o.t || 0, p = o.pose || 'sit', b = sin(t * 2.2) * .003, big = k === KIND.C;
  if (k === KIND.A) return { d: turned(o), ...headA(k, t, p, b, turned(o)) };
  if (p === 'sleep') return { x: .115, y: -.142 + sin(t * 1.5) * .004, r: .16, f: .006 };
  if (p === 'stand') return { x: .125, y: k.hy + (big ? .015 : -.02) + b, r: 0, f: .02 };
  if (p === 'jump') return { x: .165, y: -.4, r: -.12, f: .026 };
  if (p === 'purr') return { x: k.hx + .012 + sin(t * 1.6) * .008, y: k.hy + .006 + sin(t * 50) * .0012, r: .15 + sin(t * 1.6) * .05, f: .008 };
  if (p === 'meow') return { x: k.hx + .012, y: k.hy - .012, r: -.13, f: .02 };
  if (p === 'talk') return { x: k.hx + sin(t * 1.9) * .006, y: k.hy + b + sin(t * 7) * .002, r: -.05 + sin(t * 1.9) * .05, f: .014 };
  return { x: k.hx, y: k.hy + b, r: k === KIND.B ? .09 : 0, f: .008 };
}
/** All parts from back to front. */
function build(o) {
  const v = o.v in KIND ? o.v : 'A', k = KIND[v], p = o.pose || 'sit', t = o.t || 0, F = k.fur, H = headOf(o), out = [], sw = sin(t * (p === 'stand' ? 3 : 1.7)), add = (path, fine) => out.push({ path, edge: path.edge || path, fine }), w = k.bw;
  const toes = [], leg = (x, y, x1, y1, r = .034) => { add(limb([[x, y], [(x + x1) / 2, (y + y1) / 2], [x1, y1]], r * .85, r * 1.08, 0), 1); toes.push([x1, y1 + r * 1.08]); };
  const tail = { A: s => limb(kink(bez(...s, 15), s.a), .027, .024), B: s => limb(bez(...s), .026, .03, .026, .03), C: s => limb(bez(...s, 14), .019, .016) }[v];
  if (SITS[p] && v === 'A') {
    const T = [[-.07, -.04], [-.25, .0], [-.26, -.08], [-.232 + sw * .012, -.25]]; add(tail(T), 1);
    add(shape(both([[0, k.top], [.06, k.top + .015], [.1, -.17], [.128, -.085], [.115, -.014], [0, -.008]]))); add(oval(-.107, -.027, .05, .027)); add(oval(.112, -.027, .05, .027)); // chest and hind paws
    const leg2 = s => { const x = s * .052; add(limb([[x * .92, -.17], [x, -.09], [x, -.05]], .034, .033), 1); add(oval(x + s * .001, -.029, .043, .029), 1); toes.push([x, 0]); };
    if (p === 'talk') { leg2(-1); H.paw = [.278 + sin(t * 3.8) * .01, -.2 + sin(t * 3.8) * .014]; add(limb(bez([.045, -.14], [.12, -.06], [.2, -.05], [H.paw[0] - .004, H.paw[1] + .04], 6), .028, .028), 1); add(oval(...H.paw, .05, .046), 1); } else { leg2(-1); leg2(1); H.gap = 1; }
  } else if (SITS[p]) {
    if (v === 'B') add(tail([[-.08, -.05], [-.22, -.03], [-.27 + sw * .015, -.16], [-.235 + sw * .04, -.33]]));
    if (v === 'C') add(tail([[-.05, -.03], [-.3, .03], [-.13, -.3], [-.27 + sw * .03, -.36]]));
    add(shape(both([[0, k.top], [.06, k.top + .015], [w * .78, k.top * .6], [w, -.085], [w * .9, -.012], [0, 0]]), F));
    add(oval(-w * .72, -.026, .055, .028)); add(oval(w * .78, -.026, .055, .028));
    const x = v === 'C' ? .031 : .04, up = p === 'talk'; leg(-x, k.top * .52, -x, -.03); if (up) { H.paw = [k.head[3][0] + .052 + sin(t * 3.8) * .01, -.2 + sin(t * 3.8) * .014]; add(limb(bez([.045, k.top * .55], [.12, -.06], [.2, -.05], [H.paw[0] - .004, H.paw[1] + .04], 6), .028, .028)); add(oval(...H.paw, .05, .046)); } else leg(x, k.top * .52, x, -.03);
  } else if (p === 'sleep') {
    const b = sin(t * 1.5) * .006, h = v === 'C' ? .2 : .235; add(shape([[-.02, -h - b], [.1, -h * .9 - b], [.2, -h * .5], [.2, -.03], [.1, 0], [-.12, 0], [-.225, -.03], [-.24, -h * .5], [-.15, -h * .88 - b]], F));
    add(oval(.2, -.028, .05, .028)); if (v !== 'A') add(oval(.05, -.026, .05, .026));
  } else if (p === 'stand') {
    const y = v === 'C' ? -.2 : -.165, r = v === 'C' ? .027 : .034, l = v === 'C' ? .2 : .19;
    add(v === 'A' ? tail([[-.17, y - .02], [-.26, y - .04], [-.255, y - .15], [-.235 + sw * .02, y - .28]]) : v === 'B' ? tail([[-.17, y], [-.25, y - .06], [-.25 + sw * .02, y - .16], [-.21 + sw * .04, y - .27]]) : tail([[-.17, y - .02], [-.31, y - .08], [-.15, y - .23], [-.24 + sw * .03, y - .33]]), 1);
    leg(-.1, y, -.095, -.03, r); leg(.11, y, .12, -.03, r);
    const d = v === 'C' ? .062 : .085; add(shape([[-.05, y - d], [.1, y - d * 1.15], [l * .95, y - d * .5], [l * .85, y + d * .7], [0, y + d * .85], [-.14, y + d * .9], [-l * 1.02, y + d * .2], [-l * .85, y - d * .8]], F)); leg(-.165, y + .02, -.165, -.03, r); leg(.05, y + .02, .05, -.03, r);
  } else {
    const r = v === 'C' ? .026 : .034, reach = q => { add(limb(bez(...q, 8), .031, .029), 1); const [x, y] = q[3], a = Math.atan2(y - q[2][1], x - q[2][0]); const g = new Path2D(); g.addPath(oval(x, y, .036, .033, a)); for (const s of [-.75, 0, .75]) g.addPath(oval(x + cos(a + s) * .035, y + sin(a + s) * .035, .021, .015, a + s)); add(g, 1); }; add(v === 'C' ? tail([[-.16, -.17], [-.27, -.1], [-.27, -.25], [-.37, -.2 + sw * .02]]) : tail([[-.15, -.17], [-.24, -.1], [-.3, -.18], [-.37, -.26 + sw * .02]]), 1);
    add(limb(bez([-.12, -.16], [-.12, -.08], [-.2, -.1], [-.235, -.02], 6), r * 1.3, r)); v === 'A' ? reach([[.1, -.3], [.24, -.22], [.36, -.23], [.49, -.3]]) : add(limb(bez([.1, -.3], [.18, -.25], [.27, -.24], [.35, -.29], 6), r, r));
    const d = v === 'C' ? .06 : .082; add(shape([[-.165, -.21], [-.07, -.24 - d], [.08, -.33 - d], [.18, -.36], [.14, -.24 - (.082 - d)], [0, -.14 - (.082 - d) * .8], [-.12, -.09 - (.082 - d) * .4]], F)); add(limb(bez([-.09, -.15], [-.04, -.08], [-.14, -.08], [-.16, 0], 6), r * 1.3, r)); v === 'A' ? reach([[.07, -.27], [.18, -.16], [.32, -.13], [.45, -.18]]) : add(limb(bez([.08, -.27], [.13, -.19], [.22, -.17], [.3, -.2], 6), r, r));
  }
  const lay = () => add(v === 'B' ? tail([[-.2, -.04], [-.12, -.02], [-.06, -.03], [.03, -.04]]) : v === 'C' ? tail([[-.21, -.02], [-.12, -.005], [.0, -.01], [.1, -.03]]) : tail(Object.assign([[-.17, -.036], [-.24, -.03], [-.32, -.024], [-.4, -.034]], { a: 1.1 })), 1);
  // the head: two ears and the face melt into one shape
  const m = new DOMMatrix().translate(H.x, H.y).rotate(H.r * 180 / PI), h = new Path2D(), low = p === 'sleep' ? .22 : p === 'purr' ? .16 : p === 'jump' ? .2 : 0, tw = t % 4.2 > 4 ? .13 : 0;
  H.m = m; H.ears = [-1, 1].map(s => new DOMMatrix().translate(s * .1, -.08).rotate(s * (low + (s > 0 ? tw : 0)) * 57.3).translate(-s * .1, .08));
  [-1, 1].forEach((s, i) => h.addPath(shape(k.ear.map(([x, y]) => [x * s, y]), 0), H.ears[i])); h.addPath(shape(both(k.head), F));
  if (v === 'A') h.addPath(shape([[-.05, -.125], [-.036, -.18], [.002, -.216], [.058, -.226], [.03, -.196], [.036, -.16], [.03, -.125]], 0, 3)); // one lock that never lies flat
  if (v === 'A' && p === 'sleep') lay(); add(move(h, m)); if (v !== 'A' && p === 'sleep') lay();
  return { k, v, p, t, H, toes, parts: out };
}

// ---- drawing ----
const GAP = shape([[-.007, -.118], [.007, -.118], [.013, -.085], [.016, -.056], [0, -.036], [-.016, -.056], [-.013, -.085]], 0, 0);
const arcs = (g, ...a) => { for (const q of a) { g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.stroke(); } };
/** The whole kitten. Around her a dark line and a thin rim, which is what separates black from the night. */
export function cat(g, o = {}) {
  const { k, p, t, H, toes, parts } = build(o), L = o.lit, rim = L ? CREAM : '#a39ee0', coat = L ? '#17132f' : '#0c0a1e', edge = L ? '#5d4f96' : '#3b3777', fine = L ? '#7566b4' : '#54509a', shine = L ? '#2c2558' : '#1d1a42', all = new Path2D(); parts.forEach(q => all.addPath(q.path));
  g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = rim; g.lineWidth = .05; g.stroke(all); g.strokeStyle = INK; g.lineWidth = .03; g.stroke(all); g.fillStyle = coat;
  const under = new Path2D(); parts.forEach((q, i) => { if (i) { g.save(); g.clip(under); g.strokeStyle = q.fine ? fine : edge; g.lineWidth = .017; g.stroke(q.edge); g.restore(); } g.fill(q.path); under.addPath(q.path); });
  if (H.gap) { g.fillStyle = L ? '#40366f' : '#2b2759'; g.fill(GAP); } // lighter coat between the front legs
  g.strokeStyle = fine; g.lineWidth = .008; for (const [x, y] of toes) arcs(g, [x - .011, y - .024, x - .013, y - .014, x - .011, y - .006], [x + .011, y - .024, x + .013, y - .014, x + .011, y - .006]);
  g.strokeStyle = L ? CREAM : '#a9a4dd'; g.lineWidth = .009; if (p === 'purr') { const j = t * 6 % 1 < .5 ? 0 : .008; for (const s of [-1, 1]) for (const d of [0, .032]) arcs(g, [s * (.2 + d + j), -.13 + d * .5, s * (.222 + d + j), -.095, s * (.2 + d + j), -.06 - d * .5]); }
  if (p === 'meow') for (const [a, l] of [[-.5, .04], [-.12, .055], [.26, .04]]) { const c = H.x + .09, y = H.y + .06, q = .2 + .015 * sin(t * 12); g.beginPath(); g.moveTo(c + cos(a) * q, y + sin(a) * q); g.lineTo(c + cos(a) * (q + l), y + sin(a) * (q + l)); g.stroke(); }
  if (H.paw) { const [x, y] = H.paw; g.fillStyle = L ? '#e58aa6' : '#a5648f'; for (const [a, b, c, d] of [[0, .014, .02, .014], [-.026, -.01, .0085, .01], [0, -.022, .009, .011], [.026, -.01, .0085, .01]]) { g.beginPath(); g.ellipse(x + a, y + b, c, d, 0, 0, TAU); g.fill(); } } // the raised paw shows its pads
  g.save(); g.translate(H.x, H.y); g.rotate(H.r); face(g, o, k, p, t, H, L, edge, shine); g.restore(); eyes(g, o); g.restore();
}
const far = (H, s) => H.d ? 1 - .08 * max(0, s * H.d) : 1; // the eye on the far side is a little narrower
function face(g, o, k, p, t, H, L, edge, shine) {
  const [lx, ly] = o.look || [0, 0], fx = H.f + lx * .008, fy = ly * .006, n = k.nose + fy, W = k.head[3][0];
  g.save(); const sh = shape(both(k.head)); g.clip(sh); g.fillStyle = shine; g.fill(sh); g.fillStyle = L ? '#17132f' : '#0c0a1e'; g.translate(.024, -.004); g.fill(sh); g.restore(); // a sickle of light on the cheek
  g.fillStyle = L ? '#a4607f' : '#5f4080'; [-1, 1].forEach((s, i) => { g.save(); const m = H.ears[i]; g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.beginPath(); k.inner.forEach(([x, y], j) => j ? g.lineTo(x * s, y) : g.moveTo(x * s, y)); g.closePath(); g.fill(); g.restore(); });
  g.strokeStyle = edge; g.lineWidth = .009; for (const x of [-.026, 0, .026]) arcs(g, [x + fx, k.head[0][1] + .022, x * .9 + fx, k.head[0][1] + .04, x * .75 + fx, k.head[0][1] + (x ? .046 : .058)]); // cut lines on the brow
  g.strokeStyle = L ? CREAM : '#a9a4dd'; g.lineWidth = .0065; for (const s of [-1, 1]) arcs(g, [fx + s * W * .66, n + .012, fx + s * W * .95, n - .004, fx + s * W * 1.24, n + .004], [fx + s * W * .62, n + .034, fx + s * W * .88, n + .036, fx + s * W * 1.12, n + .056]);
  g.fillStyle = '#ff9fb0'; g.beginPath(); g.moveTo(fx - .017, n - .008); g.quadraticCurveTo(fx, n - .015, fx + .017, n - .008); g.quadraticCurveTo(fx + .01, n + .009, fx, n + .01); g.quadraticCurveTo(fx - .01, n + .009, fx - .017, n - .008); g.fill();
  if (p === 'sleep' || p === 'purr' || o.blink > .8) { g.strokeStyle = L ? CREAM : '#a9a4dd'; g.lineWidth = .015; const u = p === 'purr' ? -1 : 1, e = k.eye; for (const s of [-1, 1]) { const q = far(H, s), x = fx + s * e.x * q, w = e.w * .78 * q; arcs(g, [x - w, e.y + .012 - u * .012, x, e.y + .012 + u * e.h * .85, x + w, e.y + .012 - u * .012]); } }
  const open = p === 'meow' ? 1 : p === 'talk' ? .25 + .3 * abs(sin(t * 9)) : 0;
  if (open) { const w = .022 + .016 * open, h = .055 * open; g.fillStyle = '#c23a55'; g.beginPath(); g.moveTo(fx - w, n + .02); g.quadraticCurveTo(fx, n + .012, fx + w, n + .02); g.quadraticCurveTo(fx + w * .9, n + .02 + h * 1.25, fx, n + .02 + h * 1.25); g.quadraticCurveTo(fx - w * .9, n + .02 + h * 1.25, fx - w, n + .02); g.fill();
    if (open === 1) { g.fillStyle = '#ff9fb0'; g.beginPath(); g.ellipse(fx, n + .073, .018, .012, 0, 0, TAU); g.fill(); g.fillStyle = CREAM; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx + s * .029, n + .019); g.lineTo(fx + s * .014, n + .017); g.lineTo(fx + s * .02, n + .036); g.fill(); } } }
  else { g.strokeStyle = L ? '#e9c9c9' : '#a9a4dd'; g.lineWidth = .008; arcs(g, [fx, n + .012, fx - .004, n + .03, fx - .026, n + .024], [fx, n + .012, fx + .004, n + .03, fx + .026, n + .024]); }
}
/** Only the open eyes, in the same place as in cat(): to be drawn once more above the darkness. */
export function eyes(g, o = {}) {
  const k = KIND[o.v] || KIND.A, p = o.pose || 'sit', H = headOf(o), e = k.eye, [lx, ly] = o.look || [0, 0], shut = p === 'sleep' || p === 'purr', open = shut ? 0 : max(0, 1 - (o.blink || 0)) * (p === 'meow' ? .84 : 1), fx = H.f + lx * .008, fy = ly * .006;
  if (shut || o.blink > .8) return; g.save(); g.translate(H.x, H.y); g.rotate(H.r);
  for (const s of [-1, 1]) { g.save(); g.translate(fx + s * e.x * far(H, s), e.y + fy); g.rotate(-s * e.rot * (p === 'meow' ? -.4 : 1));
    g.scale(far(H, s), 1); const lid = p === 'talk' ? s < 0 ? .36 : .12 : 0, h = e.h * open;
    if (!o.lit) { const q = g.createRadialGradient(0, 0, e.w * .6, 0, 0, e.w * 1.5); q.addColorStop(0, k.iris[1] + '26'); q.addColorStop(1, k.iris[1] + '00'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, e.w * 1.5, 0, TAU); g.fill(); }
    g.beginPath(); if (e.rot > .2) { g.moveTo(-e.w, h * .12); g.bezierCurveTo(-e.w * .7, -h * 1.2, e.w * .6, -h * 1.35, e.w * 1.08, -h * .1); g.bezierCurveTo(e.w * .7, h * 1.25, -e.w * .6, h * 1.3, -e.w, h * .12); } else g.ellipse(0, 0, e.w, h, 0, 0, TAU);
    g.save(); g.clip(); if (lid) { const y = -h + 2 * h * lid; g.beginPath(); g.moveTo(-.1, y + .012); g.quadraticCurveTo(0, y - .02, .1, y + .012); g.lineTo(.1, .1); g.lineTo(-.1, .1); g.clip(); } // she knows more than she says
    g.fillStyle = k.iris[0]; g.fillRect(-.1, -.1, .2, .2); g.fillStyle = k.iris[1]; g.beginPath(); g.ellipse(0, h * .1, e.w * .93, h * .93, 0, 0, TAU); g.fill(); g.fillStyle = k.iris[2]; g.beginPath(); g.ellipse(0, h * .75, e.w * .7, h * .4, 0, 0, TAU); g.fill();
    const x = lx * e.w * .28, y = ly * h * .25; g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, e.w * (o.lit ? .36 : .55), min(h * .9, e.h * (o.lit ? .72 : .7)), 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + e.w * .27, y - h * (.36 - lid * 1.1), e.w * .28, 0, TAU); g.fill(); g.restore();
    if (!o.lit && k === KIND.A) { g.fillStyle = '#3fae62'; g.beginPath(); g.moveTo(-e.w * .5, e.h * 1.2); g.quadraticCurveTo(0, e.h * 1.52, e.w * .5, e.h * 1.2); g.quadraticCurveTo(0, e.h * 1.52 - .02, -e.w * .5, e.h * 1.2); g.fill(); } // her eyes shine on her cheeks
    g.restore(); }
  g.restore();
}
/** Her shadow, one flat shape in the present fillStyle (or o.col). o.bat 0..1 (default 1): the bat sits on her and both together are one big cat. */
export function catShadow(g, o = {}) {
  const { bat = 1, col } = o, all = new Path2D(); if (col) g.fillStyle = col; if (!bat) { build(o).parts.forEach(q => all.addPath(q.path)); g.fill(all); return; }
  const sw = sin((o.t || 0) * 1.7) * .03; g.save(); g.scale(bat, bat);
  all.addPath(limb(kink(bez([-.16, -.05], [-.52, .03], [-.36, -.3], [-.4 + sw, -.56], 20)), .038, .034)); all.addPath(shape(both([[0, -.62], [.1, -.59], [.165, -.42], [.205, -.25], [.25, -.1], [.22, -.008], [0, 0]])));
  all.addPath(shape(both([[0, -.838], [.09, -.874], [.18, -.85], [.25, -.755], [.262, -.665], [.19, -.565], [0, -.535]]))); // round crown with a dip
  for (const m of [-1, 1]) { all.addPath(shape([[.12, -.845], [.16, -.95], [.25, -1.06], [.268, -1.045], [.28, -.9], [.255, -.72], [.13, -.74]].map(([x, y]) => [x * m, y]))); for (const [y, X, Y] of [[-.7, .45, -.745], [-.655, .47, -.655], [-.61, .44, -.565]]) all.addPath(shape([[.2, y - .019], [X, Y], [.2, y + .019]].map(([a, b]) => [a * m, b]), 0, 0)); } // the tips of her wings are the whiskers
  g.fill(all); g.restore();
}
