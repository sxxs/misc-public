// The two pens: 1 = ink (brush lines, black shadows), 3 = scratchboard (colour only where the black is scratched off).
(function () {
'use strict';
const TH = {
  1: { K: '#0e1020', line: '#0e1020', page: '#cfdcdc', sky: '#1d5a68', moon: '#d3efe2', far: '#3d4590', mid: '#251f55', ground: '#0e1020', edge: '#d3efe2', troll: '#5fb562', door: '#c9ff3f', fake: '#8f86c4', acc: '#7a4fd0', hint: '#c9ff3f', eye: '#f4fff9', sock: '#e58bd0', box: '#e4eeea' },
  3: { K: '#07070d', line: '#e9f6ff', page: '#07070d', sky: '#2fd6ff', moon: '#e9f6ff', far: '#7d6bff', mid: '#22e0b0', ground: '#07070d', edge: '#e9f6ff', troll: '#8dff6a', door: '#e9f6ff', fake: '#7d6bff', acc: '#22e0b0', hint: '#8dff6a', eye: '#f6fbff', sock: '#ff8be0', box: '#07070d' } };
let g = null, D = 1, T = TH[1], sd = 7;
const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
const path = (p, open) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (!open) g.closePath(); };
const P = {
  TH, R, rr, path, use(ctx, style, seed) { g = ctx; D = style; T = TH[style]; if (seed) sd = seed; return T; },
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
  fig: 0, FIG: ['Zottel', 'Rübe', 'Klotz'],
  // white of the eyes [x, y, r] per figure; the pupils are drawn live and follow the action
  EYES: [[[-.6, -15.6, 2.7], [4.6, -16.4, 2.2]], [[1, -17.4, 2.5], [6, -18, 2.1]], [[-4.2, -13.6, 3], [4.6, -15.2, 2.3]]],
  shade(body, c) { if (D === 1) P.clip(body, () => P.fill(P.smooth([[16, -28], [6, -25], [9, -14], [7, -5], [0, 0], [4, 4], [16, 4]], 4), c)); },
  feet(run, w, c, big = 1) { for (const m of [-1, 1]) { const q = P.ell(m * w + (m > 0 ? -run : run) * 3.6 + 1, -1.2 - Math.max(0, m * run) * 3, 4.2 * big, 2.5 * big, 12); P.fill(q, c); P.line(q, 1, true, T.K); } },
  lids(o, skin) { for (const [x, y, r] of P.EYES[P.fig]) { const q = P.ell(x, y, r, r * 1.08, 16); P.fill(q, o.shut ? skin : T.eye); P.line(q, .8, true, T.K); if (o.shut) P.line([[x - r, y + .4], [x + r, y + .4]], .9, false, T.K); } },
  gob(o, x, y, w, teeth) {
    const K = T.K; if (o.mouth === 'o') P.fill(P.ell(x, y + .6, w * .34, w * .4, 14), K);
    else if (o.mouth === 'tongue') { P.fill([[x - w, y - 1.6], [x, y - .6], [x + w, y - 2], [x + w * .7, y + 2.6], [x, y + 3.8], [x - w * .7, y + 2.6]], K); const t = P.smooth([[x - 1.4, y + .6], [x + 2.8, y + .4], [x + 3.2, y + 5], [x + 1.8, y + 7.4], [x - .4, y + 7.2], [x - 1.4, y + 5]], 4); P.fill(t, '#a77bf3'); P.line(t, .7, true, K); P.line([[x + .9, y + 2], [x + 1, y + 5.4]], .5, false, K); }
    else P.line([[x - w, y - .4], [x, y + .5], [x + w, y - 1]], 1.1, false, K);
    for (const q of teeth || []) if (o.mouth !== 'o') { const t = [[x + q - 1.1, y + .3], [x + q, y - 3], [x + q + 1.1, y + .2]]; P.fill(t, T.eye); P.line(t, .55, true, K); } },
  troll(o = {}) { const u = o.up || 0; [P.zottel, P.ruebe, P.klotz][P.fig](o, o.step || 0, u); },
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
  pupils(lx, ly) { g.fillStyle = T.K; for (const [x, y, r] of P.EYES[P.fig]) { const p = Math.max(1, r * .46); g.beginPath(); g.arc(x + lx * (r - p) * .8, y + ly * (r - p) * .8, p, 0, 7); g.fill(); } },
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
