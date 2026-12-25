// Trollchen 2 - the two pens: 1 = ink (brush lines, black shadows), 3 = scratchboard (colour only where the black is scratched off),
// and everybody who can be drawn with them. No game state in here.
(function () {
'use strict';
const TH = {
  1: { K: '#0e1020', line: '#0e1020', page: '#cfdcdc', sky: '#1d5a68', moon: '#d3efe2', far: '#3d4590', mid: '#251f55', ground: '#0e1020', edge: '#d3efe2', troll: '#5fb562', door: '#c9ff3f', fake: '#8f86c4', acc: '#7a4fd0', hint: '#c9ff3f', eye: '#f4fff9', sock: '#e58bd0', box: '#e4eeea' },
  3: { K: '#07070d', line: '#e9f6ff', page: '#07070d', sky: '#2fd6ff', moon: '#e9f6ff', far: '#7d6bff', mid: '#22e0b0', ground: '#07070d', edge: '#e9f6ff', troll: '#8dff6a', door: '#e9f6ff', fake: '#7d6bff', acc: '#22e0b0', hint: '#8dff6a', eye: '#f6fbff', sock: '#ff8be0', box: '#07070d' } };
// ink tones of the seven worlds; ground and lines stay black, no yellow, red, brown or orange as a base
const INK = [
  { sky: '#1d5a68', moon: '#d3efe2', far: '#3d4590', mid: '#251f55', low: '#362d73', edge: '#d3efe2', acc: '#7a4fd0' },
  { sky: '#6f63d6', moon: '#ece8ff', far: '#4a40a6', mid: '#2b2470', low: '#3d348c', edge: '#ece8ff', acc: '#22b8a6' },
  { sky: '#12908a', moon: '#c9ffea', far: '#0d6a74', mid: '#0c3f52', low: '#125567', edge: '#c9ffea', acc: '#8f7bff' },
  { sky: '#1a2a63', moon: '#e2eaff', far: '#2a3c86', mid: '#141d47', low: '#22306a', edge: '#c3d2ff', acc: '#2fb7e0' },
  { sky: '#d765a8', moon: '#ffe6f5', far: '#9447a3', mid: '#4d2470', low: '#6a368d', edge: '#ffe6f5', acc: '#2fd0c4' },
  { sky: '#a9bcc6', moon: '#f2f8fb', far: '#6b8291', mid: '#364858', low: '#4b6071', edge: '#f2f8fb', acc: '#7a4fd0' },
  { sky: '#7cc4b4', moon: '#e6fff7', far: '#4d9a92', mid: '#24535c', low: '#326b70', edge: '#e6fff7', acc: '#7a4fd0' },
];
let g = null, D = 1, T = TH[1], sd = 7;
const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
const path = (p, open) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (!open) g.closePath(); };
const P = {
  TH, INK, R, rr, path,
  world(w) { Object.assign(TH[1], INK[w] || INK[0]); },
  // draw on another canvas, then go on where we were
  on(ctx, style, seed, f) { const o = [g, D, T, sd]; P.use(ctx, style, seed); f(T); [g, D, T, sd] = o; },
  use(ctx, style, seed) { g = ctx; D = style; T = TH[style]; if (seed) sd = seed; return T; },
  get D() { return D; }, ctx: () => g,
  wob(p, a = 1, closed = true, st = 7) { if (D === 3) a *= 1.2; const o = [], n = p.length, m = closed ? n : n - 1; for (let i = 0; i < m; i++) { const A = p[i], B = p[(i + 1) % n], k = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / st)); for (let j = 0; j < k; j++) { const t = j / k; o.push([A[0] + (B[0] - A[0]) * t + rr(-a, a), A[1] + (B[1] - A[1]) * t + rr(-a, a)]); } } if (!closed) o.push(p[n - 1]); return o; },
  smooth(p, n = 5) { const o = [], l = p.length; for (let i = 0; i < l; i++) { const A = p[(i + l - 1) % l], B = p[i], C = p[(i + 1) % l], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], e = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => (1 - t) ** 2 * m[j] + 2 * t * (1 - t) * B[j] + t * t * e[j])); } } return o; },
  line(p, w, closed, c) { g.strokeStyle = c || T.line; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; path(p, !closed); g.stroke(); },
  brush(p, w = 3, closed = false, c) {
    c = c || T.line;
    if (D === 3) { P.line(p, Math.max(.7, w * .5), closed, c); if (w > 1.5) { g.save(); g.globalAlpha *= .5; P.line(p.map(q => [q[0] + rr(-1.4, 1.4), q[1] + rr(-1.4, 1.4)]), Math.max(.5, w * .22), closed, c); g.restore(); } return; }
    const n = p.length, ph = R() * 6, A = [], B = []; for (let i = 0; i < n + (closed ? 1 : 0); i++) { const q = p[i % n], a = closed || i > 0 ? p[(i - 1 + n) % n] : q, b = closed || i < n - 1 ? p[(i + 1) % n] : q; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const u = i / (n - 1 || 1); let k = w * (.64 + .36 * Math.sin(u * 9 + ph) + (closed ? .35 * (dx * -.7 + (dx < 0 ? .5 : 0)) : 0)); if (!closed) k *= Math.min(1, .15 + 4 * Math.min(u, 1 - u)); k = Math.max(.5, k) / 2; A.push([q[0] - dy * k, q[1] + dx * k]); B.push([q[0] + dy * k, q[1] - dx * k]); }
    g.fillStyle = c; path(A.concat(B.reverse())); g.fill();
  },
  fill(p, c) { g.fillStyle = c; path(p); g.fill(); },
  shape(p, c, w = 3, a = .8, st, lc) { const q = P.wob(p, a, true, st); if (c) P.fill(q, c); if (w) P.brush(q, w, true, lc); return q; },
  clip(p, f) { g.save(); path(p); g.clip(); f(); g.restore(); },
  // many short scratches in one direction
  scratch(p, c, sp = 4, an = -.9, w = 1.2) { const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), W = Math.max(...xs) - x, H = Math.max(...ys) - y; P.clip(p, () => { g.translate(x + W / 2, y + H / 2); g.rotate(an); const r = Math.hypot(W, H) / 2; g.strokeStyle = c; g.lineCap = 'round'; for (let i = -r; i < r; i += sp * rr(.6, 1.4)) { let a = -r + rr(0, 14); while (a < r) { const e = a + rr(14, 80); g.lineWidth = w * rr(.45, 1.5); g.beginPath(); g.moveTo(a, i + rr(-.5, .5)); g.lineTo(e, i + rr(-1, 1)); g.stroke(); a = e + rr(2, 9); } } }); },
  rect: (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]],
  ell: (x, y, a, b, n = 36) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * a, y + Math.sin(i / n * 6.283) * b]),
  text(s, x, y, z, c, f = 'H', al = 'left') { g.font = z + 'px ' + f; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = c || T.line; g.fillText(s, x, y); },

  // ---- actors, origin = middle of the feet ----
  fig: 1, FIG: ['Zottel', 'Rübe', 'Klotz', 'Horst'], HAT: [[1, -20.5, 1], [1, -23.5, 1.05], [0, -19, 1.15], [0, -22, 1.1]],
  // white of the eyes [x, y, r] per figure; the pupils are drawn live and follow the action
  EYES: [[[-.6, -15.6, 2.7], [4.6, -16.4, 2.2]], [[1, -17.4, 2.5], [6, -18, 2.1]], [[-4.2, -13.6, 3], [4.6, -15.2, 2.3]], [[-1.4, -15.4, 2.5], [4, -15.8, 2.3]]],
  shade(body, c) { if (D === 1) P.clip(body, () => P.fill(P.smooth([[16, -28], [6, -25], [9, -14], [7, -5], [0, 0], [4, 4], [16, 4]], 4), c)); },
  feet(run, w, c, big = 1) { for (const m of [-1, 1]) { const q = P.ell(m * w + (m > 0 ? -run : run) * 3.6 + 1, -1.2 - Math.max(0, m * run) * 3, 4.2 * big, 2.5 * big, 12); P.fill(q, c); P.line(q, 1, true, T.K); } },
  lids(o, skin) { for (const [x, y, r] of P.EYES[P.fig]) { const q = P.ell(x, y, r, r * 1.08, 16); P.fill(q, o.shut ? skin : T.eye); P.line(q, .8, true, T.K); if (o.shut) P.line([[x - r, y + .4], [x + r, y + .4]], .9, false, T.K); } },
  gob(o, x, y, w, teeth) {
    const K = T.K; if (o.mouth === 'o') P.fill(P.ell(x, y + .6, w * .34, w * .4, 14), K);
    else if (o.mouth === 'tongue') { P.fill([[x - w, y - 1.6], [x, y - .6], [x + w, y - 2], [x + w * .7, y + 2.6], [x, y + 3.8], [x - w * .7, y + 2.6]], K); const t = P.smooth([[x - 1.4, y + .6], [x + 2.8, y + .4], [x + 3.2, y + 5], [x + 1.8, y + 7.4], [x - .4, y + 7.2], [x - 1.4, y + 5]], 4); P.fill(t, '#a77bf3'); P.line(t, .7, true, K); P.line([[x + .9, y + 2], [x + 1, y + 5.4]], .5, false, K); }
    else P.line([[x - w, y - .4], [x, y + .5], [x + w, y - 1]], 1.1, false, K);
    for (const q of teeth || []) if (o.mouth !== 'o') { const t = [[x + q - 1.1, y + .3], [x + q, y - 3], [x + q + 1.1, y + .2]]; P.fill(t, T.eye); P.line(t, .55, true, K); } },
  troll(o = {}) { const u = o.up || 0; if (o.hat === 'pony') P.stecken(); [P.zottel, P.ruebe, P.klotz, P.frei][P.fig](o, o.step || 0, u); if (o.hat && o.hat !== 'pony') { const [x, y, z] = P.HAT[P.fig]; g.save(); g.translate(x, y); g.scale(z, z); P.hut(o.hat); g.restore(); } },
  as(f, fn) { const o = P.fig; P.fig = f; fn(); P.fig = o; },
  // a heap of fur with a nose
  zottel(o, run, u) {
    const c = '#45d6cf', d = '#1f8f97', K = T.K, w = 1.3, n = 26, body = [];
    P.line([[-9, -5], [-14, -4 + u], [-16, -9 + u * 3]], 2.4, false, K); P.line([[-9, -5], [-14, -4 + u], [-16, -9 + u * 3]], 1.1, false, c); P.shape(P.ell(-16.4, -11 + u * 3, 2.4, 3, 9), d, 1, .4);
    P.feet(run, 4.6, '#ff86b4', 1.12);
    for (const [q, m] of [[[[-7, -17], [-15, -21 + u * 2], [-13, -14 + u], [-8, -12]], 1], [[[7, -18], [15, -23 + u * 2], [13, -15 + u], [8, -13]], 1]]) if (m) { P.fill(q, d); P.line(q, w, true, K); }
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, y = Math.sin(a), l = i % 2 ? 1 : 1.17 + (i % 3) * .05; body.push([Math.cos(a) * (9.2 + y * 1.6) * l, -11.4 + y * 9.6 * l + (i % 2 ? 0 : 1.2)]); }
    P.fill(body, c); P.shade(body, D === 1 ? K : d); if (D === 3) P.clip(body, () => P.fill(P.smooth([[16, -28], [8, -24], [10, -14], [7, -5], [0, 1], [16, 4]], 4), d)); for (const [x, y] of [[-6, -7], [-3, -4], [-7.4, -11]]) P.line([[x, y], [x - .6, y + 2.8]], .9, false, d); P.line(body, w, true, K);
    P.lids(o, d); const f = [[-8, -20], [-4, -23.5], [1, -24], [7, -22.5], [8.4, -18.4], [5.6, -19.2 - (o.fear ? 2 : 0)], [3.6, -17], [1.4, -19.4 - (o.fear ? 2 : 0)], [-1.4, -16.8], [-3.6, -18.4], [-6, -14.8]]; P.fill(f, d); P.line(f, 1, true, K);
    P.gob(o, 1.6, -5.4, 4.6, [-3]); const s = P.smooth([[1.4, -14], [6, -13.6], [8.6, -9.6], [5.6, -6.8], [1.4, -7.4], [-.4, -10.4]], 4); P.fill(s, '#ff86b4'); P.line(s, w * .9, true, K); P.line([[3, -11.8], [4.6, -12.2]], .9, false, T.eye);
  },
  // long, pale, all nose
  ruebe(o, run, u) {
    const c = D === 1 ? '#dcebf5' : '#eef6ff', K = T.K, body = P.smooth([[-7.4, -21], [-2, -25], [5, -24.6], [8, -20], [6.6, -12], [6.4, -4], [4.6, .4], [-3.8, .4], [-6, -5], [-6, -13]], 4);
    P.feet(run, 3.2, '#8f7bff', 1.05); const e = P.smooth([[-6, -20], [-12, -22 + u * 2.5], [-13.6, -18 + u * 2], [-10, -14 + u], [-6, -15]], 4); P.fill(e, c); P.line(e, 1.2, true, K); P.line([[-11.4, -18.8 + u * 2], [-8, -17.4 + u]], .8, false, K);
    P.fill(body, c); P.shade(body, D === 1 ? K : '#8aa2c8'); P.clip(body, () => { P.fill(P.rect(-10, -8, 22, 12), '#8f7bff'); for (const x of [-4.6, -.6, 3.4]) P.fill(P.rect(x, -8, 1.8, 12), D === 1 ? '#c9ff3f' : '#8dff6a'); P.fill(P.rect(-10, -8.6, 22, 1.5), K); }); P.line(body, 1.3, true, K);
    P.lids(o, c); const h = [[-8.4, -18], [-9.6, -24], [-7, -29 + u], [-4.6, -25.6], [-2, -31 + u], [.4, -26.4], [4, -30 + u], [5, -25.8], [9.6, -26 + u], [8.4, -20.8], [4, -21.4], [0, -20.8], [-4, -21.8], [-6, -17]]; P.fill(h, '#8f7bff'); P.line(h, 1.2, true, K);
    P.gob(o, 1.4, -10, 3.4, [2]); const s = P.smooth([[2, -16], [8, -16.4], [15, -13.6 + u * .8], [17, -11 + u], [14, -9.4 + u], [7, -11.4], [2, -12]], 4); P.fill(s, c); P.clip(s, () => P.fill(P.ell(16.4, -10.6 + u, 4, 4, 12), '#ff86b4')); P.line(s, 1.2, true, K); P.line([[8.4, -15.8], [8, -12.2]], .6, false, K);
  },
  // a stubborn brick with horns and an underbite
  klotz(o, run, u) {
    const c = '#ff5c93', d = '#a82560', K = T.K, body = P.smooth([[-10, -19], [-10, -19], [9.6, -20.6], [9.6, -20.6], [10.6, -3], [10.6, -3], [-10.4, -1.6], [-10.4, -1.6]], 5);
    for (const [x, m] of [[-7, -1], [7, 1]]) { const h = P.smooth([[x - m * 2.8, -18.6], [x - m * .6, -23], [x + m * 5, -27.5 + u], [x + m * 4, -22], [x + m * 2.8, -18.6]], 4); P.fill(h, T.eye); P.line(h, 1.1, true, K); }
    P.feet(run, 5.4, d, 1.05); for (const m of [-1, 1]) { const a = [[m * 9.6, -9], [m * 14, -7 - u * 5 - run * m * 2], [m * 14.6, -4 - u * 6 - run * m * 2]]; P.line(a, 4.4, false, K); P.line(a, 2.4, false, c); }
    P.fill(body, c); P.shade(body.map(q => q), D === 1 ? K : d); for (const [x, y] of [[-7, -5], [-5, -3.6], [-7.6, -16.6]]) { P.fill(P.ell(x, y, 1, .8, 8), d); } P.line(body, 1.4, true, K);
    P.lids(o, d); const v = o.fear ? -2.4 : 0; P.line([[-8.8, -16.6 + v], [-1, -14.4 + v * 2]], 2, false, K); P.line([[1.6, -16 + v * 2], [8, -18.6 + v]], 2, false, K); P.gob(o, 0, -6.6, 7, [-4.8, 4.6]);
  },
  // Horst on duty: cap, moustache, much too serious
  wache(o, run, u) {
    const K = T.K, c = o.shy ? '#a9b2ff' : '#6d68ff', skin = '#c9d4ff', body = P.smooth([[-8.6, -20], [-3, -23], [5, -23], [9.4, -19], [10, -5], [8, .2], [-7.4, .2], [-9.4, -5]], 4);
    P.feet(run, 4.6, '#3b46b4', 1.1); for (const m of [-1, 1]) { const a = [[m * 8.6, -9], [m * 12.4, -6 - u * 4 - run * m * 2.4], [m * 12.6, -3 - u * 5 - run * m * 2.4]]; P.line(a, 4, false, K); P.line(a, 2.2, false, c); }
    P.fill(body, skin); P.clip(body, () => { P.fill([[-12, -8.6], [12, -8.8], [12, 3], [-12, 3]], c); P.line([[-12, -8.6], [12, -8.8]], 1.2, false, K); P.fill(P.rect(-10, -3.6, 22, 1.8), K); P.fill(P.rect(-1.4, -4.2, 3.6, 3), T.hint); if (D === 1) P.fill(P.smooth([[14, -26], [9, -20], [8, -10], [6, -4], [8, 3], [14, 3]], 4), K); }); P.line(body, 1.4, true, K);
    P.lids(o, skin); const b = P.smooth([[-6, -10], [-2, -13], [1.4, -11.8], [4.6, -13.2], [9, -10.4], [5, -9], [1.4, -10.4], [-2, -8.8]], 4); P.fill(b, K); if (o.mouth === 'o' || o.mouth === 'tongue') P.fill(P.ell(1.6, -8, 1.7, 1.5, 10), K);
    const h = P.smooth([[-10, -19.6], [-10.4, -26], [-3, -29], [6, -28.6], [11, -25], [10, -19.6]], 4); P.fill(h, '#3b46b4'); P.line(h, 1.2, true, K); const s = [[-10, -21.4], [12, -21.8], [14.4, -19], [-9.4, -18.6]]; P.fill(s, K); P.fill(P.ell(1.4, -24.6, 2.2, 2.2, 12), T.hint);
  },
  // Horst as a player: off duty, in a bathing suit, with a swim ring, so nobody mistakes him for a guard
  frei(o, run, u) {
    const K = T.K, skin = '#c9d4ff', body = P.smooth([[-8.6, -20], [-4, -24.4], [5, -24.4], [9.4, -19], [10, -5], [8, .2], [-7.4, .2], [-9.4, -5]], 4);
    P.feet(run, 4.6, skin, 1.1); for (const m of [-1, 1]) { const a = [[m * 8.6, -10], [m * 13, -9 - u * 4 - run * m * 2.4], [m * 13.6, -6 - u * 5 - run * m * 2.4]]; P.line(a, 4, false, K); P.line(a, 2.2, false, skin); }
    P.fill(body, skin); P.clip(body, () => { P.fill([[-12, -8.6], [12, -8.8], [12, 3], [-12, 3]], T.eye); for (const y of [-8, -4.4, -.8]) P.fill(P.rect(-12, y, 24, 1.8), '#ff5c93'); if (D === 1) P.fill(P.smooth([[14, -26], [9, -20], [8, -10], [6, -4], [8, 3], [14, 3]], 4), K); }); P.line(body, 1.4, true, K);
    P.lids(o, skin); const b = P.smooth([[-6, -10], [-2, -13], [1.4, -11.8], [4.6, -13.2], [9, -10.4], [5, -9], [1.4, -10.4], [-2, -8.8]], 4); P.fill(b, K); if (o.mouth === 'o' || o.mouth === 'tongue') P.fill(P.ell(1.6, -8, 1.7, 1.5, 10), K);
    P.line([[-5, -23.6], [-6, -26.6]], 1.1, false, K); P.line([[-1, -24.6], [-1, -28]], 1.1, false, K); P.line([[3, -24.4], [4.6, -27]], 1.1, false, K);
    const q = P.ell(0, -4.6, 13, 4, 20); P.fill(q, T.hint); P.line(q, 1.3, true, K); for (const x of [-7, 0, 7]) P.line([[x, -8], [x + .6, -1.4]], 1.6, false, T.eye); g.save(); g.translate(13, -5); P.ente(.62); g.restore();
  },
  // rubber duck, origin = middle of the waterline
  ente(z = 1) { g.save(); g.scale(z, z); const d = P.smooth([[-7, -5], [-5, -10], [-1, -9.4], [0, -5], [6, -6.4], [6, 0], [-5, .6]], 4); P.fill(d, T.hint); P.line(d, 1.4, true, T.K); P.fill([[-7, -8.4], [-12, -7], [-7, -5.6]], '#ff5c93'); P.line([[-7, -8.4], [-12, -7], [-7, -5.6]], .9, true, T.K); P.fill(P.ell(-3.6, -7.6, 1.1, 1.1, 8), T.K); P.line([[1, -3.4], [3.4, -2.2], [5, -3.6]], 1, false, T.K); g.restore(); },
  pupils(lx, ly, f = P.fig) { g.fillStyle = T.K; for (const [x, y, r] of P.EYES[f]) { const p = Math.max(1, r * .46); g.beginPath(); g.arc(x + lx * (r - p) * .8, y + ly * (r - p) * .8, p, 0, 7); g.fill(); } },
  door(c) { const p = [[-8, 0], [-8, -20], [-5, -25], [5, -25], [8, -20], [8, 0]], q = P.shape(p, c, 0, .3, 8); P.clip(q, () => { P.fill([[8, -25], [4.6, -25], [3.4, 0], [8, 0]], T.K); P.brush([[-4, -19], [-3.6, -5]], .9, false, T.K); }); P.brush(q, 2, true, T.K); g.fillStyle = T.K; g.beginPath(); g.arc(1, -11, 1.5, 0, 7); g.fill(); },
  sock(c) { const p = P.smooth([[-5, -14], [5, -14], [5, 0], [13, 5], [14, 11], [9, 14], [1, 13], [-4, 7]], 4); P.fill(p, c); P.line(p, 1.8, true, D === 3 ? '#07070d' : T.K); P.line([[-4.4, -9], [4.8, -9]], 1.5, false, T.K); P.line([[-4.4, -5.6], [4.8, -5.6]], 1.5, false, T.K); P.line([[8, 4], [6, 12.6]], 1.1, false, T.K); g.fillStyle = T.K; g.beginPath(); g.arc(11.4, 9.4, 1.5, 0, 7); g.fill(); },
  // seen from the side: tank with button, open lid, seat, bowl, foot
  toilet(o = {}) {
    const c = T.moon, k = D === 3 ? '#07070d' : T.K, w = D === 3 ? 1.6 : 2; g.save(); g.translate(0, -17);
    if (o.fire) { const f = 1 + o.fire * .35; P.shape([[-9, 17], [-13, 27 * f], [-6, 25], [0, 42 * f], [5, 25], [12, 29 * f], [9, 17]], T.hint, 1.6, .8, 7); P.fill([[-4, 18], [-3, 25], [0, 33 * f], [3, 25], [4, 18]], T.acc); }
    const tank = P.smooth([[-24, -33], [-10, -33], [-10, -33], [-10, -6], [-10, -6], [-22, -6], [-22, -6], [-24, -20]], 3); P.fill(tank, c); P.line(P.wob(tank, .3), w, true, k); P.shape([[-26, -37], [-8, -37], [-8, -32], [-26, -32]], c, 0, .2); P.line(P.rect(-26, -37, 18, 5), w, true, k); P.fill(P.rect(-20, -40, 7, 3), T.acc); P.line(P.rect(-20, -40, 7, 3), 1.2, true, k);
    const lid = P.smooth([[-9, -8], [-11, -20], [-9, -33], [-5, -35], [-3, -30], [-4, -18], [-5, -8]], 4); P.fill(lid, T.acc); P.line(lid, w * .8, true, k);
    if (o.rider) o.rider();
    const bowl = P.smooth([[-12, -7], [22, -7], [22, -7], [21, 1], [14, 8], [6, 9], [6, 12], [11, 17], [11, 17], [-10, 17], [-10, 17], [-8, 9], [-12, 2]], 4); P.fill(bowl, c); P.clip(bowl, () => { if (D === 1) { P.fill(P.smooth([[24, -6], [21, 3], [14, 9], [7, 10], [12, 18], [3, 18], [1, 8], [9, 4], [15, -2], [17, -8]], 4), T.K); } else P.scratch(P.rect(-14, -8, 40, 28), k, 5, .7, .8); }); P.line(P.wob(bowl, .3), w, true, k);
    const seat = P.smooth([[-12, -11], [22, -11], [25, -8.5], [22, -6], [-12, -6], [-14, -8.5]], 4); P.fill(seat, T.acc); P.line(seat, w * .8, true, k); g.restore();
  },
  // whole door with frame, light gap and handle; c: colour of the leaf
  tuer(c, o = {}) {
    const K = T.K, p = [[-10, 0], [-10, -23], [-7, -29], [7, -29], [10, -23], [10, 0]], l = [[-7.4, 0], [-7.4, -22], [-5, -26], [5, -26], [7.4, -22], [7.4, 0]];
    P.shape(p, K, 0, .3, 9); P.fill(l, c); P.clip(l, () => { P.fill([[9, -28], [4.4, -28], [3.2, 0], [9, 0]], K); P.brush([[-4.4, -20], [-4, -5]], .9, false, K); if (o.card) { for (let i = -7; i < 4; i += 3) P.line([[i, -26], [i + .6, 0]], .6, false, K); P.fill([[-9, -21], [3, -25], [4, -21], [-8, -17]], T.eye); P.line([[-8, -17], [4, -21]], .7, false, K); } }); P.line(P.wob(p, .3, true, 9), 1.6, true, o.rim || T.edge);
    P.fill(P.ell(.8, -11, 1.6, 1.6, 10), K); if (o.lock) { P.fill(P.rect(-5.6, -13.5, 10, 8.5), K); P.line([[-3.6, -13], [-3.6, -17], [-.6, -19], [2.4, -17], [2.4, -13]], 2, false, K); P.fill(P.ell(-.6, -9.6, 1.3, 1.3, 8), c); }
  },
  keks() { const K = T.K, p = P.ell(0, 0, 8.6, 8.4, 20), i = P.smooth([[-6.6, -1], [-5, -6], [0, -7.4], [5.4, -5], [6.8, 0], [4.6, 3], [2.4, 1.8], [0, 5], [-2.6, 2.4], [-5.2, 3.6]], 4); P.fill(p, '#dcebe2'); P.line(p, 1.6, true, K); P.fill(i, '#ff86b4'); P.line(i, .8, true, K); for (const [a, b, c] of [[-3, -3, .4], [2.4, -4, 1.2], [3.4, -.4, 2], [-1, .6, 2.6]]) P.line([[a, b], [a + Math.cos(c) * 2, b + Math.sin(c) * 2]], 1.2, false, K); },
  // hats, origin = middle of the brim
  hut(h) {
    const K = T.K, sh = (p, c, w = 1.2) => { P.fill(p, c); P.line(p, w, true, K); }, S = P.smooth;
    if (h === 'xmas') { sh(S([[-8, 0], [-5, -8], [0, -12], [7, -10], [11, -5], [7, -6], [7, 0]], 4), '#22b8a6'); sh(P.ell(11, -4.4, 2.6, 2.6, 12), T.eye); sh(S([[-9.4, -2], [9, -2.4], [9.6, 1.6], [-9.4, 2]], 4), T.eye); }
    else if (h === 'cone') { sh([[-6.4, 0], [-1.6, -14], [1.6, -14], [6.4, 0]], '#ff86b4'); P.fill([[-4.6, -5], [-3.4, -9], [3.4, -9], [4.6, -5]], T.eye); sh([[-9, -1], [9, -1.4], [9, 1.8], [-9, 1.8]], '#ff86b4'); }
    else if (h === 'chef') { sh(S([[-6, -3], [-10, -8], [-6, -12.6], [-1, -14.6], [6, -13], [10, -8], [6, -3]], 4), T.eye); sh([[-6.4, -5], [6.4, -5], [6, 1], [-6, 1]], T.eye); P.line([[-2, -4], [-2, 0]], .7, false, K); P.line([[2.4, -4], [2.4, 0]], .7, false, K); }
    else if (h === 'helm') { sh(S([[-8.4, 0], [-8, -6], [-3, -9.6], [3, -9.6], [8, -6], [8.4, 0]], 4), '#8dff6a'); P.line([[-1.6, -9], [-1.6, -1]], 1, false, K); P.line([[2, -9], [2, -1]], 1, false, K); sh([[-11, -1.2], [11, -1.4], [11, 1.4], [-11, 1.4]], '#8dff6a'); }
    else if (h === 'cap') { sh(S([[-10, 0], [-10.4, -6], [-3, -9.6], [6, -9], [11, -5], [10, 0]], 4), '#22285f'); P.fill([[-10, -1.6], [12, -2], [14.4, 1], [-9.4, 1.4]], K); P.fill(P.ell(1.4, -5, 2.2, 2.2, 12), T.hint); }
    else if (h === 'prop') { sh(S([[-7.6, 0], [-7, -6], [0, -9], [7, -6], [7.6, 0]], 4), '#2fd6ff'); P.fill([[-2.6, 0], [-2, -8], [2, -8], [2.6, 0]], '#ff86b4'); P.line([[0, -9], [0, -13]], 1.4, false, K); sh(S([[-9, -14.6], [0, -13], [9, -14.6], [0, -16]], 4), T.hint, 1); }
    else if (h === 'besen') { P.line([[-12, -3], [13, -9]], 3.4, false, K); P.line([[-12, -3], [13, -9]], 1.6, false, '#8fa0cc'); sh([[-11, -7], [-9, 1], [-19, 6], [-22, -4]], '#ff86b4'); for (const y of [-4, 0, 3]) P.line([[-12, y - 1], [-19, y]], .9, false, K); }
    else if (h === 'crown') { sh([[-8, 1], [-9, -9], [-4, -4.6], [0, -12], [4, -4.6], [9, -9], [8, 1]], T.hint, 1.4); for (const x of [-4, 0, 4]) P.fill(P.ell(x, -1.6, 1.1, 1.1, 8), K); }
    else if (h === 'ente') { g.save(); g.translate(0, 1); g.scale(-1.25, 1.25); P.ente(); g.restore(); }
    else if (h === 'fisch') { sh(S([[-13, -1], [-6, -6], [3, -7], [9, -3], [4, 1.4], [-5, 1]], 4), '#2fd6ff'); sh([[-12, -2], [-18, -7], [-16.6, 0], [-19, 4]], '#2fd6ff'); P.fill(P.ell(4.4, -3.4, 1.6, 1.6, 8), T.eye); P.fill(P.ell(4.8, -3.4, .8, .8, 6), K); for (const x of [-6, -2]) P.line([[x, -5], [x + 1.6, -2], [x, .4]], .8, false, K); }
    else if (h === 'topf') { sh([[-9.4, 1.6], [-9, -9], [9, -9], [9.4, 1.6]], '#a9bcc6'); sh([[-10.6, -.6], [10.6, -.6], [10.6, 2], [-10.6, 2]], '#a9bcc6'); P.line([[10, -6], [19, -8]], 3.4, false, K); P.line([[10, -6], [18.4, -7.8]], 1.6, false, T.eye); P.line([[-6, -7], [-6.2, -2]], 1.2, false, T.eye); }
    else if (h === 'rolle') { sh(P.ell(0, -1, 7, 2.4, 14), T.eye); P.fill(P.rect(-7, -11, 14, 10), T.eye); P.line([[-7, -11], [-7, -1]], 1.2, false, K); P.line([[7, -11], [7, -1]], 1.2, false, K); sh(P.ell(0, -11, 7, 2.6, 14), T.eye); P.fill(P.ell(0, -11, 2.8, 1.2, 10), K); sh([[-7, -9], [-12, -4], [-11, 6], [-6.4, 5], [-7, -2]], T.eye); }
    else if (h === 'poempel') { P.line([[0, -7], [1, -21]], 4, false, K); P.line([[0, -7], [1, -20.6]], 1.8, false, '#b9a6ff'); sh(S([[-8, 1.4], [-7, -5], [-2, -8.6], [2, -8.6], [7, -5], [8, 1.4]], 4), '#ff5c93'); P.line([[-4.6, -4], [-5, -1]], 1.1, false, T.eye); }
    else if (h === 'pants') { sh([[-10, 2.4], [10, 2.4], [11, -5.4], [5, -8], [2, -4.4], [-2, -4.4], [-5, -8], [-11, -5.4]], T.eye); for (const [a, b] of [[-6.4, -3], [6.4, -3], [0, -1.6]]) P.fill(P.ell(a, b, 1.4, 1.4, 8), '#ff86b4'); P.fill(P.rect(-9.6, .8, 19.2, 1.8), '#2fd6ff'); }
    else if (h === 'heap') { const c = '#6f63d6'; sh(P.ell(0, -.6, 9, 3.4, 16), c); sh(P.ell(-.3, -4.8, 6.4, 3, 16), c); sh(S([[-4, -7], [-2, -10], [2, -11], [3, -15], [5.4, -10.4], [4, -6.6]], 4), c); P.fill(P.ell(-2, -5, 1.1, 1.3, 8), T.eye); P.fill(P.ell(2, -5, 1.1, 1.3, 8), T.eye); }
  },
  // a broomstick with a cardboard pony head, held in front. Everybody can see that it is no pony
  stecken() {
    const K = T.K || '#07070d', L = '#c3b4ff', M = '#ff86b4', sh = (p, c, w = 1.2) => { P.fill(p, c); P.line(p, w, true, K); }, S = P.smooth;
    P.line([[14, 0], [12.4, -24]], 3.6, false, K); P.line([[14, 0], [12.4, -24]], 1.7, false, '#d9e2f5');
    sh([[8.6, -22], [7.4, -32], [9.6, -36.4], [15, -37.6], [25.4, -30], [26, -26.6], [22.6, -24.4], [17.4, -26.6], [16.6, -21.6]], L); sh(S([[11.2, -36], [10.4, -42], [13, -43.4], [15.6, -36.8]], 4), L, 1.1);
    sh([[14.6, -39.4], [9.4, -40.6], [8.6, -36.6], [4, -35.4], [6.4, -32], [2.8, -28.6], [6.2, -26.4], [4.6, -22.4], [9.4, -23], [10.6, -32], [13.6, -35.4]], M);
    P.fill(P.ell(16.4, -32.6, 1.9, 2.2, 12), T.eye || '#f4fff9'); P.line(P.ell(16.4, -32.6, 1.9, 2.2, 12), .8, true, K); P.fill(P.ell(17, -32.2, .9, 1, 8), K); P.fill(P.ell(23.4, -28.6, .7, .9, 8), K); P.line([[19.6, -26.4], [24.4, -26]], .8, false, K);
    sh([[8, -23.4], [17.4, -23], [17, -20.4], [8.2, -20.8]], '#c9ff3f', 1);
  },
  // there is none. Facing right, feet at 0
  pony(step) {
    const K = T.K || '#0e1020', L = '#c3b4ff', M = '#ff86b4', sh = (p, c, w = 2.2) => { P.fill(p, c); P.line(p, w, true, K); }, S = P.smooth;
    for (const [x, d] of [[-13, -4], [-6, 4], [8, -4], [14, 4]]) { const a = step ? d : -d; sh([[x - 2.6, -14], [x + 2.6, -14], [x + 2.6 + a, 0], [x - 2.6 + a, 0]], L); } sh(S([[-18, -24], [-26, -20], [-27, -7], [-21, -10], [-17, -18]], 4), M); sh(S([[-19, -20], [-14, -29], [4, -27], [16, -30], [19, -18], [12, -11], [-14, -11]], 5), L);
    sh([[9, -23], [11, -38], [16, -45], [24, -42], [31, -33], [29, -27], [22, -28], [19, -19]], L); sh([[14, -42], [15, -51], [20, -43]], L); sh([[17, -46], [8, -47], [9, -41], [3, -38], [8, -34], [3, -28], [9, -25], [12, -34]], M);
    P.fill(P.ell(20.5, -37, 1.9, 2.3, 10), K); P.line([[25, -29.500], [28.500, -30.500]], 1.4, false, K);
  },
  // Horst off duty: in the bath, cap on, with a rubber duck
  horst() {
    const k = '#07070d'; P.line([[-2, -20], [-14, -17]], 3, false, '#9fb4ff'); const head = P.smooth([[-8, -19], [-8, -30], [-3, -34], [5, -34], [9, -29], [9, -19]], 4); P.fill(head, '#9fb4ff'); P.line(head, 1.2, true, k); P.fill(P.smooth([[-10, -29], [-9, -37], [0, -40], [9, -37], [11, -29]], 4), '#4b46c9'); P.fill([[-14, -30], [10, -30], [10, -27.5], [-13, -27.5]], T.eye); g.fillStyle = T.hint; g.beginPath(); g.arc(0, -34, 2.2, 0, 7); g.fill();
    P.fill(P.smooth([[-7, -20.5], [-1, -23.5], [1, -22], [3, -23.5], [9, -20.5], [1, -19.5]], 4), k);
    const tub = P.smooth([[-25, -17], [25, -17], [25, -17], [21, -4], [15, -2], [-15, -2], [-21, -4], [-25, -17]], 4); P.fill(tub, '#07070d'); P.scratch(tub, T.moon, 2.6, .35, 1.2); P.line(P.wob(tub, .4), 2, true, T.moon); P.line([[-28, -17.5], [28, -17.5]], 3, false, T.moon); for (const x of [-14, 14]) P.line([[x, -2], [x * 1.2, 1.4]], 2.6, false, T.moon);
    for (const [x, y, r] of [[-16, -21, 3.4], [-11, -19, 2.6], [15, -20.5, 3.2], [19, -19, 2.2]]) P.line(P.ell(x, y, r, r, 12), 1, true, T.sky);
    const d = P.smooth([[12, -24], [14, -28], [18, -28], [19, -24.5], [23, -25], [22, -20], [13, -20]], 4); P.fill(d, T.hint); P.line(d, .9, true, k); P.fill([[11, -26], [13.6, -27], [13.6, -24.6]], T.acc);
  },
};
window.STIFT = P;
})();
