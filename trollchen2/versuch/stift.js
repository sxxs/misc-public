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
  troll(o = {}) {
    const run = o.step || 0, fc = D === 3 ? '#07070d' : T.K, body = P.smooth([[-9, 0], [-10, -8], [-8, -15], [-3, -18.5], [3, -18.5], [8, -15], [10, -8], [9, 0], [4, 1], [0, 0], [-4, 1]]), lw = D === 1 ? 1 : .8, lc = D === 3 ? '#07070d' : T.K;
    for (const m of [-1, 1]) { const q = P.ell(m * 4.4 + (m > 0 ? -run : run) * 3.6, -1 - Math.max(0, m * run) * 3, 3.7, 2.4, 12); P.fill(q, D === 3 ? '#4fae3c' : '#2c6b3c'); P.line(q, 1.1 * lw, true, lc); }
    g.save(); g.translate(0, -1.6);
    for (const h of [[[-5, -17], [-7, -22], [-9, -24]], [[-1, -18], [-1, -24], [1, -27]], [[3, -17.5], [6, -22], [9, -22.5]]]) P.brush(h.map(q => [q[0] - (o.vx || 0) * (17 + q[1]) * -.12, q[1] + (o.up || 0) * (q[1] < -20 ? 3 : 0)]), D === 3 ? 3 : 1.7, false, D === 3 ? T.troll : T.K);
    P.fill(body, T.troll); if (D === 1) P.clip(body, () => { g.fillStyle = T.K; g.beginPath(); g.moveTo(12, -20); g.quadraticCurveTo(3, -15, 6.5, -7); g.quadraticCurveTo(8, -1, 0, 2); g.lineTo(12, 3); g.fill(); for (let i = 0; i < 5; i++) P.brush([[5.6 - i * .25, -15 + i * 2.7], [3.2, -14 + i * 2.7], [1.2, -13.2 + i * 2.7]], .5, false, T.K); });
    if (D === 3) P.scratch(body, '#07070d', 3.4, 1.1, .5); P.line(P.wob(body, .22), 1.5 * lw, true, lc);
    for (const [x, y, r] of [[-3.6, -11.5, 3.5], [4, -12, 4.1]]) { const q = P.ell(x, y, r, r * 1.05, 18); P.fill(q, T.eye); P.line(q, .7, true, fc); if (o.shut) { P.fill(q, T.troll); P.line([[x - r, y + .6], [x, y + 1.6], [x + r, y + .4]], .9, false, fc); } }
    if (o.fear) { P.line([[-7.5, -15.4], [-1.5, -17]], 1.3, false, fc); P.line([[1.6, -17.6], [8, -16]], 1.3, false, fc); } else { P.line([[-7.4, -16.3], [-4, -15.7], [-1, -14.2]], 1.4, false, fc); P.line([[1, -15], [4.6, -17], [8, -17]], 1.4, false, fc); }
    if (o.mouth === 'o') { P.fill(P.ell(.6, -4.2, 2, 2.6, 14), fc); } else if (o.mouth === 'tongue') { P.fill([[-5.5, -6.4], [0, -5.4], [6.5, -7], [4.5, -2.2], [0, -.9], [-4, -2.2]], fc); P.fill([[-3.5, -5.8], [-1.5, -5.5], [-2.5, -3.6]], T.eye); const t = P.smooth([[-1.6, -4.2], [3.3, -4.6], [3.9, 1], [2.4, 4], [-.2, 3.8], [-1.6, 1]], 4); P.fill(t, D === 3 ? '#d08bff' : '#a77bf3'); P.line(t, .7, true, fc); P.line([[1, -3], [1.2, 1.4]], .5, false, fc); }
    else P.line([[-3.5, -5.3], [0, -4.6], [4, -6.2]], 1, false, fc);
    g.restore();
  },
  pupils(lx, ly) { g.fillStyle = D === 3 ? '#07070d' : T.K; for (const [x, y] of [[-3.6, -13.1], [4, -13.6]]) { g.beginPath(); g.arc(x + lx * 1.7, y + ly * 1.7, 1.45, 0, 7); g.fill(); } },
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
