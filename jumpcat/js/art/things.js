// Everything that lies, stands, hangs or flies in the world (spec 3.4), as pixel-set sprites.
// drawThing(g, e, world, now, k): (0, 0) is the entity's anchor stitch (bottom centre).
import { Grid, putGrid, sprite, put, text, memo, HR, hiCanvas, stroke, disc, shape } from './sprite.js';

const R = Math.round;
const P = {
  K: '#2A1C33', W: '#FFFDF6', S: '#C9CBDD', s: '#9BA3C4',
  y: '#FFD45C', o: '#F09A2A', z: '#9A4F22', Z: '#6E3416',      // gold, orange, cinnamon
  r: '#B5332E', q: '#7E1F25', p: '#F5A3B4', n: '#EE6C88',      // platform red, never the hat red
  g: '#2F8F5B', G: '#1C5A47', l: '#8FD069',
  b: '#C28A4E', B: '#8E5D32', h: '#EBC384',
  i: '#BFE8F7', I: '#6FB7DE', j: '#35618E',
  a: '#8F8C99', A: '#5A5766', m: '#C9C6D0', E: '#17131F', v: '#7B4FA0',
};
const S = (rows) => sprite(rows, P);
const cache = memo(400);
const made = (key, w, h, ox, oy, fn) => cache(key, () => { const G = new Grid(w, h, ox, oy); fn(G); return G.sprite(P); });

// ---------- collectibles ----------
// The signs (stars, bubbles, the laser dot) are real shapes on the hi-res layers, baked once.
function starPath(x, y, r, inner) {
  const p = new Path2D();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? inner : r;
    p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  p.closePath();
  return p;
}
function oneStar(g, x, y, colour) {
  const p = starPath(x, y, 5.2, 2.8);
  shape(g, p, null, '#FFFFFF', 1.3); shape(g, p, colour, '#2A1C33', 0.65);
  shape(g, starPath(x, y + 0.2, 2.2, 1.2), '#FFF8E0');
}
// The double star has a shape of its own: a second star peeps out behind the first, and the pair is
// hardly wider than one, so that an arc of them can still be counted.
const STARS = [];
function starPicture(two) {                // 20 x 20 stitches, the middle of the (front) star at (8.5, 11.5)
  return (STARS[two ? 1 : 0] ??= hiCanvas(20, 20, (g) => {
    if (two) { oneStar(g, 11.7, 8.3, '#F09A2A'); oneStar(g, 8.5, 11.5, '#FFD45C'); } else oneStar(g, 8.5, 11.5, '#F09A2A');
  }));
}
function drawStar(g, two) {
  const c = starPicture(two), y = -16;
  if (two) g.drawImage(c, -10, y - 0.5, 20, 20); else g.drawImage(c, -8, y, 20, 20);
}

// GOOD THINGS are calm: a pale frame with a teal rim, round or a rounded box, around one simple icon.
// No rays (only stars have them), no points. (0, 0) = the entity's anchor; the frame sits just above.
// The rule for every icon: centred by its area, about 14 % of the frame's width clear all around
// (it stays within 8.5 stitches of the middle), few details, one dark even outline.
const BR = 12;                                // frame radius in stitches (27 across with the rim)
const SQUARE = new Set(['karton', 'lametta', 'minze']);
const ICONS = {
  milch(g) {                                  // a big red heart: one more life
    const h = new Path2D('M 0 8.3 C -3.2 6 -8.2 2.6 -8.2 -1.6 C -8.2 -7.2 -1.6 -7.8 0 -3.2 C 1.6 -7.8 8.2 -7.2 8.2 -1.6 C 8.2 2.6 3.2 6 0 8.3 Z');
    ink(g, h, '#E8192F', 0.8);
    g.beginPath(); g.arc(-4, -1.8, 2.4, Math.PI * 0.95, Math.PI * 1.55); g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.5; g.lineCap = 'round'; g.stroke();
  },
  karton(g) {                                 // an open cardboard box
    ink(g, poly([-5.8, -2], [-4.4, -5.6], [4.4, -5.6], [5.8, -2]), '#6A3A12', 0.75);
    ink(g, rr(-5.8, -2, 11.6, 8.6, 0.5), '#D8922F', 0.75);
    ink(g, poly([-5.8, -2], [-8.4, -5.4], [-3, -7], [-0.6, -3.4]), '#F6C06A', 0.75);
    ink(g, poly([5.8, -2], [8.4, -5.4], [3, -7], [0.6, -3.4]), '#F6C06A', 0.75);
    g.fillStyle = '#FFE0A0'; g.fillRect(-1.3, -1.6, 2.6, 3.8);
  },
  lametta(g) {                                // the classic horseshoe magnet, open at the top
    const u = new Path2D('M -4.6 -4.6 L -4.6 1 C -4.6 8 4.6 8 4.6 1 L 4.6 -4.6');
    g.lineCap = 'butt';
    g.strokeStyle = INK; g.lineWidth = 6; g.stroke(u);
    g.strokeStyle = '#E8192F'; g.lineWidth = 4.4; g.stroke(u);
    for (const x of [-4.6, 4.6]) { g.fillStyle = INK; g.fillRect(x - 3, -7.6, 6, 4.4); g.fillStyle = '#F2F3FA'; g.fillRect(x - 2.2, -6.8, 4.4, 3.6); }
  },
  minze(g) {                                  // catnip: big serrated leaves and a flower, in a pot
    const leaf = (x, y, a, len, wide) => {
      g.save(); g.translate(x, y); g.rotate(a);
      const p = new Path2D(); p.moveTo(0, 0);
      p.lineTo(len * 0.18, -wide * 0.75); p.lineTo(len * 0.34, -wide * 0.62); p.lineTo(len * 0.46, -wide * 1.08); p.lineTo(len * 0.64, -wide * 0.66); p.lineTo(len * 0.76, -wide * 0.78); p.lineTo(len, 0);
      p.lineTo(len * 0.76, wide * 0.78); p.lineTo(len * 0.64, wide * 0.66); p.lineTo(len * 0.46, wide * 1.08); p.lineTo(len * 0.34, wide * 0.62); p.lineTo(len * 0.18, wide * 0.75);
      p.closePath();
      ink(g, p, '#62CC3C', 0.65);
      stroke(g, [[0.6, 0], [len * 0.68, 0]], '#2A7A34', 0.7);
      g.restore();
    };
    stroke(g, [[0, 2.5], [0, -4]], '#2A7A34', 1.2);
    leaf(-0.3, 1, Math.PI + 0.45, 8.2, 2.9); leaf(0.3, 1, -0.45, 8.2, 2.9);
    for (const [x, y] of [[-1.3, -4.4], [1.3, -4.4], [0, -6.3]]) ink(g, circ(x, y, 1.5), '#B070F0', 0.55);
    ink(g, poly([-4.6, 3.6], [4.6, 3.6], [3.4, 8], [-3.4, 8]), '#D0642C', 0.75); ink(g, rr(-5.4, 1.8, 10.8, 2.6, 0.7), '#F08048', 0.75);
  },
  vogel(g, f) {                               // a whole robin, from the side
    const up = f ? -0.7 : 0;
    for (const x of [-0.6, 2.4]) { stroke(g, [[x, 4 + up], [x, 7.6], [x - 1.6, 8]], INK, 2); stroke(g, [[x, 4 + up], [x, 7.6], [x - 1.6, 8]], '#E08A28', 0.8); }
    ink(g, poly([2.5, -1 + up], [8.6, -5.2 + up], [9, -1.8 + up], [4.6, 2.6 + up]), '#7A4A28', 0.75);
    const body = new Path2D(); body.ellipse(0.6, 0.4 + up, 6, 5.2, -0.15, 0, Math.PI * 2);
    const head = circ(-2.6, -3.4 + up, 4);
    g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(body); g.stroke(head);
    g.fillStyle = '#8A5630'; g.fill(body); g.fill(head);
    g.save(); const both = new Path2D(); both.addPath(body); both.addPath(head); g.clip(both);
    disc(g, -3.6, 1 + up, 5.2, '#FF5A1F');
    g.restore();
    ink(g, poly([-6, -4.8 + up], [-9.4, -3.4 + up], [-6.2, -2.4 + up]), '#FFC21E', 0.6);
    disc(g, -3.2, -4.6 + up, 1.5, '#FFFFFF'); disc(g, -3.4, -4.6 + up, 1, INK);
    stroke(g, [[1.4, -0.8 + up], [4, 1 + up], [6, 0.2 + up]], '#4A2A14', 0.9);
  },
  faden(g) {                                  // a ball of yarn with its loose end
    const s = [[3.6, 5], [7, 6.4], [8, 3.6], [6.6, 1]];
    stroke(g, s, INK, 2.8); stroke(g, s, '#FFD21E', 1.3);
    const ball = circ(-0.6, 1.2, 6.6);
    ink(g, ball, '#FFD21E', 0.8);
    g.save(); g.clip(ball); g.strokeStyle = '#C07A0A'; g.lineWidth = 0.9;
    for (const d of [-3.4, 0, 3.4]) { g.beginPath(); g.ellipse(-0.6 + d, 1.2 + d * 0.5, 2.6, 8, -0.8, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  },
  teig(g) {                                   // a gingerbread man with icing
    const parts = [circ(0, -4.8, 3.2), oval(0, -0.4, 8, 2.1), rr(-3.2, -2.4, 6.4, 7.4, 2), oval(-2.8, 5.4, 2.2, 3.4, 0.55), oval(2.8, 5.4, 2.2, 3.4, -0.55)];
    g.strokeStyle = INK; g.lineWidth = 1.6; for (const p of parts) g.stroke(p);
    g.fillStyle = '#C87428'; for (const p of parts) g.fill(p);
    disc(g, -1.2, -5.4, 0.65, '#FFFFFF'); disc(g, 1.2, -5.4, 0.65, '#FFFFFF');
    stroke(g, [[-1.4, -3.8], [0, -3.1], [1.4, -3.8]], '#FFFFFF', 0.7);
    for (const y of [0, 2.6]) disc(g, 0, y, 0.8, '#FFFFFF');
    for (const s of [-1, 1]) {
      stroke(g, [[s * 5.8, -2], [s * 6.6, -0.8], [s * 5.8, 0.4], [s * 6.4, 1.2]], '#FFFFFF', 0.7);
      stroke(g, [[s * 2.1, 6.4], [s * 3.4, 5.4], [s * 4.6, 6]], '#FFFFFF', 0.7);
    }
  },
};
const bubble = (id, f = 0) => cache(`bub.${id}.${f}`, () => hiCanvas(2 * BR + 5, 2 * BR + 5, (g) => {
  const c = BR + 2.5, square = SQUARE.has(id);
  const form = (h, r) => { const p = new Path2D(); if (square) p.roundRect(c - h, c - h, 2 * h, 2 * h, r); else p.arc(c, c, h, 0, Math.PI * 2); return p; };
  shape(g, form(12.6, 6), '#DDFBEF', '#1F7A68', 0.9);
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 1; g.stroke(form(11.9, 5.3));
  g.save(); g.translate(c, c); ICONS[id](g, f); g.restore();
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.1; g.lineCap = 'round';          // the shine on the frame
  g.beginPath();
  if (square) { g.moveTo(c - 10.4, c - 7); g.quadraticCurveTo(c - 10.4, c - 10.4, c - 7, c - 10.4); } else g.arc(c, c, 10.4, Math.PI * 1.12, Math.PI * 1.34);
  g.stroke();
}));
// (dx, dy) of the frame's bottom relative to the anchor
function drawBubble(g, id, f = 0, dy = 1) {
  g.drawImage(bubble(id, f), -BR - 2, dy - 2 * BR - 2, 2 * BR + 5, 2 * BR + 5);
}
// she has nibbled it: the biscuit with a bite out of it, `u` 0..1 on its way up and away
let bitten = null;
export function drawBite(g, x, y, u) {
  bitten ??= hiCanvas(20, 20, (b) => {
    b.translate(10, 10); ICONS.teig(b);
    b.globalCompositeOperation = 'destination-out';
    for (const [bx, by, r] of [[6.4, -5, 3.6], [8.4, -1.4, 2.4], [3.6, -7.2, 2.2]]) disc(b, bx, by, r, '#000');
  });
  g.globalAlpha = u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.4);
  g.drawImage(bitten, x - 10, y - 10 - u * 12, 20, 20);
  g.globalAlpha = 1;
}

// The laser dot: bright red, round, with a soft glow.
function laserDot(g, f) {
  const x = 0.5, y = -8.5, r = 10 + f;
  const glow = g.createRadialGradient(x, y, 3, x, y, r);
  glow.addColorStop(0, 'rgba(255,40,60,.9)'); glow.addColorStop(0.55, 'rgba(255,70,90,.42)'); glow.addColorStop(1, 'rgba(255,120,130,0)');
  disc(g, x, y, r, glow);
  disc(g, x, y, 4.2, '#FF1022'); disc(g, x, y, 1.8, '#FFE4E4');
}

// ---------- HAZARDS: real shapes in their natural bright colours ----------
// Danger is the red rim with its points and the "!" (the renderer adds both), never a dark body.
// Every one is to be named at a glance: an object that is hot, pointed or heavy, rather than a creature.
// Drawn once per look on a hi-res canvas; (0, 0) = bottom centre, one unit = one stitch.
const INK = '#2A1C33';
const vecs = memo(160);
const vec = (key, w, h, draw) => vecs(key, () => hiCanvas(w, h, (g) => { g.translate(w / 2, h - 2); draw(g); }));
function putV(g, c, x = 0, y = 0) {
  const w = c.width / HR, h = c.height / HR;
  g.drawImage(c, x - w / 2, y - h + 2, w, h);
}
const poly = (...pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; };
const oval = (x, y, rx, ry, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); return p; };
const rr = (x, y, w, h, r = 0.8) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const ink = (g, p, fill, width = 0.6) => shape(g, p, fill, INK, width);

function flame(g, x, y, h, lean = 0, wide = 0.42) {       // base at (x, y)
  const one = (h2, w, l) => {
    const p = new Path2D(); p.moveTo(x, y);
    p.bezierCurveTo(x - h2 * w * 1.5, y, x - h2 * w * 0.6, y - h2 * 0.55, x + l, y - h2);
    p.bezierCurveTo(x + h2 * w * 0.6, y - h2 * 0.55, x + h2 * w * 1.5, y, x, y);
    return p;
  };
  ink(g, one(h, wide, lean), '#FF8A14', 0.45);
  g.fillStyle = '#FFD21E'; g.fill(one(h * 0.68, wide * 0.95, lean * 0.6));
  g.fillStyle = '#FFF7C8'; g.fill(one(h * 0.36, wide * 0.9, lean * 0.3));
}
function candle(g, x, tall, wax, f) {
  ink(g, rr(x - 2, -2, 4, 2, 0.8), '#E8B93C');
  ink(g, rr(x - 1.45, -2 - tall, 2.9, tall, 0.8), wax);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 0.85, -1.2 - tall, 0.7, tall - 2);
  stroke(g, [[x, -2.4 - tall], [x, -3.4 - tall]], INK, 0.7);
  flame(g, x, -3 - tall, 8.5, f ? 0.7 : -0.7, 0.34);
}
const candles = (n, f) => vec(`candle${n}.${f}`, 6 * n + 10, 26, (g) => {
  for (let i = 0; i < n; i++) candle(g, (i - (n - 1) / 2) * 6, 7 + ((i * 2 + n) % 3), i % 2 ? '#FF9FAE' : '#FFF1D2', (f ^ i) & 1);
});

const POSTS = [
  (g) => {                                   // 1 front yard: the garden gnome
    ink(g, oval(-2.6, -0.9, 2.6, 1.3), '#7A4A2A'); ink(g, oval(2.6, -0.9, 2.6, 1.3), '#7A4A2A');
    ink(g, poly([-5.5, -1.4], [-3.8, -8], [3.8, -8], [5.5, -1.4]), '#2F7FD8');
    ink(g, circ(0, -9.6, 3.6), '#FFC9A8');
    ink(g, poly([-4.2, -9.4], [-1.6, -8], [0, -8.6], [1.6, -8], [4.2, -9.4], [2.8, -5], [0, -2], [-2.8, -5]), '#FFFFFF');
    disc(g, -1.6, -10.4, 0.75, INK); disc(g, 1.6, -10.4, 0.75, INK);
    ink(g, circ(0, -8.8, 1.7), '#FF7E6E', 0.45);
    ink(g, poly([-5.2, -11.2], [-1.5, -16], [2.8, -21], [3, -16], [5.2, -11.2]), '#F02830');
  },
  (g, f) => {                                // 2 market: a fire bowl
    for (const [x0, x1] of [[-4, -6.5], [4, 6.5], [0, 0]]) { stroke(g, [[x0, -5], [x1, -0.6]], INK, 2.4); stroke(g, [[x0, -5], [x1, -0.6]], '#8A8796', 1.1); }
    flame(g, -3.6, -8, f ? 8 : 10, -1.4); flame(g, 3.6, -8, f ? 10 : 8, 1.4); flame(g, 0, -8, f ? 13.5 : 12, f ? -0.8 : 0.8);
    const bowl = new Path2D(); bowl.moveTo(-7.5, -9); bowl.lineTo(7.5, -9); bowl.bezierCurveTo(6.5, -2.5, -6.5, -2.5, -7.5, -9); bowl.closePath();
    ink(g, bowl, '#6E6A80'); ink(g, rr(-8, -10, 16, 2, 1), '#A9A6BA', 0.45);
  },
  (g) => {                                   // 3 forest: an axe stuck in a stump
    ink(g, poly([-7, 0], [-5.8, -6.5], [5.8, -6.5], [7, 0]), '#9A5E2E');
    ink(g, oval(0, -6.6, 5.9, 1.9), '#F0C685'); g.strokeStyle = '#B5843F'; g.lineWidth = 0.6; g.stroke(oval(0, -6.6, 3, 0.9));
    stroke(g, [[6.6, -18.5], [-1.2, -9.5]], INK, 3.6); stroke(g, [[6.6, -18.5], [-1.2, -9.5]], '#E87A28', 2.2);
    ink(g, poly([-2.2, -13.8], [1.6, -10.6], [-1.8, -6], [-7.6, -7.4], [-6.6, -12]), '#C3D2E4');
    stroke(g, [[-7, -8], [-6.2, -11.4]], '#FFFFFF', 1.1);
  },
  (g) => {                                   // 4 roofs: iron spikes
    for (const x of [-5.4, 0, 5.4]) {
      const top = x ? -12 : -14;
      ink(g, rr(x - 0.9, top, 1.8, -top, 0.4), '#8FA6C4');
      ink(g, poly([x - 2.5, top + 0.6], [x, top - 5.4], [x + 2.5, top + 0.6], [x, top - 0.8]), '#E8EEF8');
    }
    ink(g, rr(-8, -5, 16, 2.2, 1), '#5C6E90');
  },
  (g, f) => candle(g, 0, 9, '#FFF1D2', f),   // 5 living room: a candle
  (g, f) => {                                // 6 New Year: a firework rocket
    stroke(g, [[0, -6], [0, -0.5]], INK, 2.2); stroke(g, [[0, -6], [0, -0.5]], '#D9A066', 1);
    ink(g, poly([-3, -9], [-6.4, -4.5], [-3, -5.4]), '#FFC21E'); ink(g, poly([3, -9], [6.4, -4.5], [3, -5.4]), '#FFC21E');
    ink(g, rr(-3.2, -15.5, 6.4, 10.5, 1), '#2FA8E8');
    g.fillStyle = '#FFFFFF'; g.fillRect(-3.2, -13, 6.4, 1.8); g.fillRect(-3.2, -9, 6.4, 1.8);
    ink(g, poly([-4.4, -14.8], [0, -21.5], [4.4, -14.8]), '#FFC21E');
    for (const [dx, dy] of f ? [[-3, 0], [2.6, -1], [-1.6, 1]] : [[3.2, 0], [-2.6, -1.4], [1.4, 1]]) stroke(g, [[dx * 0.5, -3.4], [dx, -2.2 + dy]], '#FFE96A', 0.9);
  },
];
const iceSpikes = () => vec('huegel', 22, 20, (g) => {          // a clump of ice points
  for (const [x, w, h, lean, c] of [[-6.4, 2.2, 10, -2.6, '#8FD8F5'], [6.4, 2.2, 11, 2.6, '#8FD8F5'], [-1.8, 2.5, 16, -0.8, '#C8F0FF'], [2.8, 2.3, 12.5, 1, '#AEE6FB']]) {
    ink(g, poly([x - w, 0], [x + lean, -h], [x + w, 0]), c);
    stroke(g, [[x + lean * 0.7, -h * 0.7], [x - w * 0.35, -1.5]], '#FFFFFF', 0.7);
  }
});

// ---------- falling things: [height, drawing] ----------
function bauble(g, r) {
  const y = -r - 0.4;
  g.beginPath(); g.arc(0, y - r - 3, 1.5, 0, Math.PI * 2); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke(); g.strokeStyle = '#FFD45C'; g.lineWidth = 0.7; g.stroke();
  ink(g, rr(-r * 0.36, y - r - 1.8, r * 0.72, 2.6, 0.6), '#FFC83D');
  const ball = circ(0, y, r);
  ink(g, ball, '#1FB8D6');
  g.save(); g.clip(ball);
  const zig = []; for (let i = -4; i <= 4; i++) zig.push([(i * r) / 3.6, y + (i & 1 ? -r * 0.17 : r * 0.17)]);
  stroke(g, zig, '#FFD45C', r * 0.27);
  g.restore();
  g.beginPath(); g.arc(0, y, r * 0.7, Math.PI * 1.08, Math.PI * 1.42); g.strokeStyle = '#FFFFFF'; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.stroke();
}
const DROPS = {
  zapfen: [16, (g) => {                      // icicle
    ink(g, poly([-5, -15], [5, -15], [3.2, -10], [1.6, -9], [0, 0], [-1.6, -7], [-3.4, -9]), '#AEE6FB');
    ink(g, rr(-5.6, -17, 11.2, 3, 1.5), '#FFFFFF', 0.5);
    stroke(g, [[-2.2, -13], [-0.8, -5]], '#FFFFFF', 1.1);
  }],
  spitze: [18, (g) => {                      // a heavy bell
    g.beginPath(); g.arc(0, -15.4, 2, 0, Math.PI * 2); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = '#FFC21E'; g.lineWidth = 1.1; g.stroke();
    disc(g, 0, -1.8, 2.6, INK); disc(g, 0, -1.8, 1.9, '#B8741A');
    const b = new Path2D(); b.moveTo(-8, -3.4); b.bezierCurveTo(-4.6, -5.5, -6.2, -14, 0, -14); b.bezierCurveTo(6.2, -14, 4.6, -5.5, 8, -3.4); b.closePath();
    ink(g, b, '#FFC21E'); ink(g, rr(-8.6, -4.6, 17.2, 2.4, 1.2), '#FFE27A', 0.5);
    stroke(g, [[-3.2, -7], [-2.4, -11.4]], '#FFF7C8', 1.4);
  }],
  snow: [17, (g) => {                        // pine cone
    stroke(g, [[0, -14], [1, -16.5]], INK, 2.2); stroke(g, [[0, -14], [1, -16.5]], '#8E5D32', 1);
    const cone = new Path2D(); cone.moveTo(0, 0); cone.bezierCurveTo(-5, -1, -7, -7, -5.6, -10.5); cone.bezierCurveTo(-4, -15.5, 4, -15.5, 5.6, -10.5); cone.bezierCurveTo(7, -7, 5, -1, 0, 0);
    ink(g, cone, '#8A5228');
    g.save(); g.clip(cone);
    for (let row = 0; row < 5; row++) for (let i = -2; i <= 2; i++) {
      const s = new Path2D(); s.arc(i * 4 + (row % 2) * 2, -12.5 + row * 2.8, 2.1, 0.05, Math.PI - 0.05); s.closePath();
      shape(g, s, '#E0A45C', '#4A2A12', 0.35);
    }
    g.restore();
  }],
  ziegel: [11, (g) => {                      // a brick
    g.save(); g.rotate(-0.14);
    ink(g, rr(-7.5, -9, 15, 8.4, 0.8), '#F0752E');
    g.fillStyle = '#FFA45C'; g.fillRect(-7.5, -9, 15, 1.8);
    for (const x of [-4.4, 0, 4.4]) disc(g, x, -4.2, 1.6, '#7A2E10');
    g.restore();
  }],
  kugel: [18, (g) => bauble(g, 6)],
  nadeln: [12, (g) => {                      // an anvil: heavy
    ink(g, poly([-9.5, -10], [8.5, -10], [8.5, -7], [3.5, -6], [2.8, -3.4], [6.4, -2.4], [6.4, 0], [-5.4, 0], [-5.4, -2.4], [-2.2, -3.4], [-3, -6], [-6, -6.6]), '#7E88A8');
    g.fillStyle = '#C9D2EA'; g.fillRect(-8, -9.4, 16, 1.6);
  }],
  knoedel: [16, (g) => {                     // a hot pot of soup, no lid: heavy and steaming
    for (const x of [-7.4, 7.4]) ink(g, rr(x - 2, -8.6, 4, 3, 1.2), '#B8222A');
    const pot = new Path2D(); pot.moveTo(-7, -9.6); pot.lineTo(7, -9.6); pot.lineTo(6.6, -2.4); pot.quadraticCurveTo(6.4, 0, 4, 0); pot.lineTo(-4, 0); pot.quadraticCurveTo(-6.4, 0, -6.6, -2.4); pot.closePath();
    ink(g, pot, '#E2323A');
    stroke(g, [[-4.6, -7.4], [-4.4, -2.6]], '#FF9A90', 1.3);
    ink(g, oval(0, -9.8, 7.6, 2.2), '#F2F4FA');
    g.fillStyle = '#FF9A24'; g.fill(oval(0, -9.8, 5.8, 1.3));
    disc(g, -2, -10, 0.7, '#FFE27A'); disc(g, 2.4, -9.6, 0.6, '#5CC04A');
    for (const x of [-3, 2.6]) for (const [c, w] of [[INK, 1.9], ['#FFFFFF', 0.9]]) stroke(g, [[x, -12.6], [x - 1.1, -14], [x + 0.5, -15.4], [x - 0.4, -16.8]], c, w);
  }],
};

// ---------- hazards that spring up (off / warn / on) ----------
const kennel = () => vec('kennel', 22, 20, (g) => {
  ink(g, rr(-7.5, -10, 15, 10, 0.6), '#E0A45C');
  for (const x of [-3.8, 0, 3.8]) stroke(g, [[x, -9.5], [x, -0.8]], '#A86A34', 0.5);
  ink(g, poly([-10, -9], [0, -17], [10, -9], [8, -8], [0, -14], [-8, -8]), '#B03A2A');
  ink(g, poly([-7, -8.6], [0, -14.2], [7, -8.6]), '#E0A45C', 0.3);
  const door = new Path2D(); door.moveTo(-4, 0); door.lineTo(-4, -5); door.arc(0, -5, 4, Math.PI, 0); door.lineTo(4, 0); door.closePath();
  ink(g, door, '#2A1420');
});
const dogHead = (open) => vec(`dog${open}`, 24, 26, (g) => {
  ink(g, rr(-4.6, -6, 9.2, 3, 1.4), '#2F7FD8'); disc(g, 0, -2.4, 1.3, '#FFD45C');
  ink(g, oval(0, -12, 6.2, 6), '#E5AE6C');
  ink(g, oval(-6.6, -11.6, 2.5, 5.6, 0.35), '#8A5228'); ink(g, oval(6.6, -11.6, 2.5, 5.6, -0.35), '#8A5228');
  disc(g, -2.4, -14, 1.1, INK); disc(g, 2.4, -14, 1.1, INK); disc(g, -2.1, -14.3, 0.35, '#FFFFFF'); disc(g, 2.7, -14.3, 0.35, '#FFFFFF');
  if (open) {
    ink(g, poly([-3.8, -9.8], [3.8, -9.8], [2.4, -4.6], [-2.4, -4.6]), '#7A1424');
    disc(g, 0, -5.8, 1.8, '#FF7E8E');
    for (const x of [-2.9, 2.9]) { g.fillStyle = '#FFFFFF'; g.fill(poly([x - 0.9, -9.6], [x + 0.9, -9.6], [x, -7.4])); }
  }
  ink(g, oval(0, -10.6, 4.3, 2.5), '#FFE3BC', 0.45);
  ink(g, oval(0, -11.8, 1.9, 1.4), '#2A1C33', 0.2);
});
function steamJet(g, rise, now) {        // one wavy plume out of the spout, curling over the kettle
  const mid = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, sway = Math.sin(t * 8 - now * 11) * 2.2 * Math.min(1, t * 2.5);
    mid.push([10.8 * (1 - Math.min(1, t * 1.9)) ** 1.5 + sway, -10 - t * (rise + 3), 0.8 + t * 3]);
  }
  const plume = new Path2D();
  mid.forEach(([x, y, w], i) => (i ? plume.lineTo(x - w, y) : plume.moveTo(x - w, y)));
  const [tx, ty, tw] = mid[mid.length - 1];
  plume.arc(tx, ty, tw, Math.PI, 0);
  for (let i = mid.length - 1; i >= 0; i--) plume.lineTo(mid[i][0] + mid[i][2], mid[i][1]);
  plume.closePath();
  shape(g, plume, '#FFFFFF', INK, 0.7);
  stroke(g, mid.slice(3).map(([x, y, w]) => [x + w * 0.35, y]), '#BFDDF8', 1.2);
}
const kettle = () => vec('kettle', 24, 18, (g) => {
  g.beginPath(); g.arc(0, -8.5, 6, Math.PI * 1.02, Math.PI * 1.98); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = '#7A4A2A'; g.lineWidth = 1.2; g.stroke();
  ink(g, poly([5, -6], [10.5, -11], [11, -8.6], [6, -3]), '#F08A3C');
  const body = new Path2D(); body.moveTo(-8, 0); body.bezierCurveTo(-8, -8, -5, -10, 0, -10); body.bezierCurveTo(5, -10, 8, -8, 8, 0); body.closePath();
  ink(g, body, '#F08A3C'); stroke(g, [[-5.6, -2], [-4.4, -6.8]], '#FFD0A0', 1.3);
  ink(g, rr(-2.6, -11.4, 5.2, 1.8, 0.8), '#FFC83D', 0.45);
});
const campfire = () => vec('campfire', 24, 12, (g) => {
  for (const [x0, y0, x1, y1] of [[-7.5, -0.8, 6, -4.4], [7.5, -0.8, -6, -4.4]]) {
    stroke(g, [[x0, y0], [x1, y1]], INK, 4.2); stroke(g, [[x0, y0], [x1, y1]], '#A8662E', 2.8); disc(g, x0, y0, 1.1, '#F0C685');
  }
  for (const x of [-7, 0, 7]) ink(g, oval(x, -0.4, 2.2, 1.3), '#B9BDD0', 0.45);
});
const chimney = () => vec('chimney', 22, 16, (g) => {
  ink(g, rr(-6, -10, 12, 10, 0.4), '#E0683A');
  g.fillStyle = '#FFD9C0'; for (const y of [-6.8, -3.4]) g.fillRect(-6, y, 12, 0.7);
  for (const [x, y] of [[0, -10], [-3, -6.4], [3, -6.4], [0, -3]]) g.fillRect(x, y, 0.7, 3.2);
  ink(g, rr(-7.5, -12.4, 15, 3, 0.8), '#8C90A6');
});
const jackBox = (shut) => vec(`jack${shut}`, 24, 20, (g) => {
  if (!shut) ink(g, poly([-7, -9], [-11, -15.5], [-9, -16.5], [-4.5, -10]), '#FFC83D');
  ink(g, rr(-7, -9.5, 14, 9.5, 0.8), '#3566E0');
  g.fillStyle = '#FFD45C'; g.fill(starPath(0, -4.6, 3.4, 1.6));
  if (shut) ink(g, rr(-8, -12, 16, 3, 1), '#FFC83D');
});
const glove = () => vec('glove', 20, 18, (g) => {
  ink(g, rr(-3.6, -4.6, 7.2, 4.6, 0.8), '#FFFFFF');
  const p = new Path2D(); p.moveTo(-4, -4.2); p.bezierCurveTo(-9, -10, -5, -15.5, 1, -14.5); p.bezierCurveTo(7, -14, 8, -8, 4, -4.2); p.closePath();
  ink(g, p, '#F02830');
  ink(g, oval(-5.4, -7.6, 2.2, 3.2, -0.5), '#F02830', 0.45);
  stroke(g, [[-1, -12.4], [2.4, -12]], '#FFB0A8', 1.3);
});
const fountain = () => vec('fountain', 18, 16, (g) => {
  const cone = poly([-6, 0], [-2, -11.5], [2, -11.5], [6, 0]);
  ink(g, cone, '#7C4FD0');
  g.save(); g.clip(cone); g.fillStyle = '#FFD45C'; g.fillRect(-7, -8, 14, 2); g.fillRect(-7, -3.6, 14, 2); g.restore();
  ink(g, rr(-2.6, -13, 5.2, 2, 0.6), '#C9CBDD', 0.45);
});
function pulse(g, e, ch, now) {
  const st = e.state, on = st === 'on', warn = st === 'warn', off = !on && !warn;
  const jit = warn ? (Math.floor(now * 20) % 2 ? 0.7 : -0.7) : 0;
  const rise = on ? Math.min(1, e.t * 9) * 20 : warn ? 9 : 0;
  const beat = Math.floor(now * 12) % 2;
  if (ch === 2) {                           // a kettle letting off steam
    if (rise) steamJet(g, rise - 2, now);
    putV(g, kettle(), jit);
  } else if (ch === 3) {                    // a camp fire flaring up
    const h = on ? rise : warn ? 9 : 3.5;
    flame(g, -3.6 + jit, -2.5, h * 0.62, beat ? -1 : -2); flame(g, 3.6 + jit, -2.5, h * 0.7, beat ? 2 : 1); flame(g, jit, -2.5, h, beat ? 0.8 : -0.8);
    putV(g, campfire());
  } else if (ch === 4) {                    // a chimney spitting fire
    if (rise) { flame(g, -2 + jit, -11.6, rise * 0.7, beat ? -2 : -1); flame(g, 2 + jit, -11.6, rise * 0.62, beat ? 1 : 2); flame(g, jit, -11.6, rise, beat ? 0.8 : -0.8); }
    else for (const [x, y, r] of [[1, -14, 1.7], [2.6, -16.8, 1.3]]) disc(g, x, y, r, '#E4E6F2');
    putV(g, chimney());
  } else if (ch === 5) {                    // jack in the box with a boxing glove
    if (rise) {
      const zig = []; for (let i = 0; i <= 6; i++) zig.push([i % 6 ? (i & 1 ? -2.6 : 2.6) + jit : jit, -9 - (rise - 3) * (i / 6)]);
      stroke(g, zig, INK, 2.4); stroke(g, zig, '#E8EEF8', 1);
      putV(g, glove(), jit, -5.5 - rise);
    }
    putV(g, jackBox(off ? 1 : 0), jit);
  } else if (ch === 6) {                    // a firework fountain
    if (rise) for (let i = 0; i < 7; i++) {       // bowed trails, each ending in a star
      const t = (now * 1.6 + i * 0.29) % 1, a = (i - 3) / 3, len = rise * (0.75 + 0.35 * t);
      const x = a * len * 0.6 + jit, y = -13 - len * (1 - 0.35 * a * a);
      const trail = new Path2D(); trail.moveTo(0, -13); trail.quadraticCurveTo(x * 0.35, y - 3, x, y);
      for (const [c, w] of [[INK, 2], [i % 2 ? '#FFD21E' : '#FF5AA8', 0.9]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(trail); }
      shape(g, starPath(x, y, 2.3, 0.9), i % 2 ? '#FFF7C8' : '#FFD21E', INK, 0.35);
    }
    putV(g, fountain(), jit);
  } else {                                  // the dog and its kennel
    putV(g, kennel());
    if (off) { disc(g, -1.5, -4.2, 0.6, '#FFF6C8'); disc(g, 1.5, -4.2, 0.6, '#FFF6C8'); return; }
    if (on && rise > 9) { g.fillStyle = INK; g.fillRect(-3.8, -rise - 1, 7.6, rise - 7); g.fillStyle = '#E5AE6C'; g.fillRect(-3, -rise - 1, 6, rise - 7); }
    putV(g, dogHead(on ? 1 : 0), jit, on ? -rise + 6 : 3);
  }
}

// Snowballs; they turn while rolling.
function snowball(size, f) {
  const r = size === 'B' ? 10 : 6.4;
  return vec(`ball${size}${f}`, 26, 26, (g) => {
    const ball = circ(0, -r, r);
    ink(g, ball, '#FFFFFF');
    g.save(); g.clip(ball);
    disc(g, r * 0.5, -r * 0.45, r * 0.92, '#BFD8F6'); disc(g, -r * 0.08, -r * 1.12, r * 0.86, '#FFFFFF');
    g.restore();
    const a = -f * Math.PI / 4;
    for (const [d, q] of [[0.62, 0], [0.4, 2.3], [0.7, 4.1]]) disc(g, Math.cos(a + q) * r * d, -r + Math.sin(a + q) * r * d, r * 0.13, '#8FAEDB');
  });
}
const wave = (f) => vec('welle' + f, 20, 22, (g) => {     // the Nutcracker's shock wave: a wall of fire
  flame(g, -4, 0, f ? 11 : 13, -2.5); flame(g, 4, 0, f ? 13 : 10, 2.5); flame(g, 0, 0, f ? 18 : 16, f ? -1 : 1);
});
const welle = (g, e, now) => putV(g, wave(Math.floor(now * 14) % 2));

// barks: drawn after the danger rim, so that it does not frame them (the "!" sign is the renderer's)
export function drawThingLabel(g, e, world) {
  if (e.type !== 'pulse') return;
  const ch = world.chapter || 1;
  const say = (str, y, scale, x) => {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) text(g, str, x + dx, y + dy, '#140E1E', { scale });
    text(g, str, x, y, '#FFFDF6', { scale });
  };
  if (e.state === 'on' && ch === 1) say('WAU!', -20, 1, 24);
}

// ---------- small things ----------
// What she can push off the edge: one big, plain thing per chapter (about 14 x 17).
const thing = (key, draw) => vec(`cup.${key}`, 26, 26, draw);
const loop = (g, p, colour) => { g.strokeStyle = INK; g.lineWidth = 3; g.stroke(p); g.strokeStyle = colour; g.lineWidth = 1.6; g.stroke(p); };
const CUPS = [
  () => thing('topf', (g) => {                // flower pot
    for (const x of [-3.6, 4]) ink(g, oval(x, -12, 2.8, 1.6, x < 0 ? 0.5 : -0.5), '#3FA860', 0.5);
    stroke(g, [[0.5, -10], [0.5, -16]], INK, 2); stroke(g, [[0.5, -10], [0.5, -16]], '#3FA860', 1);
    for (const [x, y] of [[-3.4, -15.4], [4.4, -15.4], [0.5, -19.4]]) {
      for (let i = 0; i < 5; i++) ink(g, circ(x + Math.cos(i * 1.257) * 1.8, y + Math.sin(i * 1.257) * 1.8, 1.4), '#FF6F9A', 0.35);
      disc(g, x, y, 1.1, '#FFD45C');
    }
    ink(g, poly([-5.6, -8.6], [6.6, -8.6], [4.6, 0], [-3.6, 0]), '#D0642C');
    ink(g, rr(-6.8, -11, 14.6, 3, 0.9), '#F0923A');
  }),
  () => thing('becher', (g) => {              // mug
    loop(g, circ(5.6, -6, 3.4), '#6FB7DE');
    ink(g, rr(-7, -12, 13, 12, 2), '#6FB7DE');
    ink(g, oval(-0.5, -12, 6.5, 1.6), '#8A4A2A');
    stroke(g, [[-5, -9.4], [-5, -2.6]], '#CBEBFA', 1.4);
    disc(g, 0, -5.6, 2.2, '#FFFFFF');
    for (const x of [-3, 2]) for (const [c, w] of [[INK, 1.8], ['#FFFFFF', 0.8]]) stroke(g, [[x, -15], [x + 1.1, -16.6], [x - 0.3, -18.2], [x + 0.6, -19.6]], c, w);
  }),
  () => thing('laterne', (g) => {             // lantern
    loop(g, circ(0.5, -17.6, 2.2), '#B9BDD0');
    ink(g, rr(-5.6, -12, 12.2, 11, 0.8), '#5A5E78');
    ink(g, rr(-3.8, -10.6, 8.6, 8.4, 0.8), '#FFD45C', 0.3);
    flame(g, 0.5, -3.2, 6);
    ink(g, poly([-7.4, -11.4], [0.5, -16.4], [8.4, -11.4]), '#B9BDD0');
    ink(g, rr(-7, -1.6, 15, 1.8, 0.8), '#B9BDD0', 0.5);
  }),
  () => thing('kanne', (g) => {               // watering can
    const h = new Path2D(); h.ellipse(3, -9, 4.6, 5.2, 0, Math.PI, Math.PI * 2);
    loop(g, h, '#35B36A');
    ink(g, poly([-3, -6.6], [-9.4, -13.8], [-7.4, -15.2], [-3, -10.6]), '#35B36A');
    ink(g, poly([-11.4, -12.6], [-7.4, -17], [-6, -15.4]), '#8FD069');
    ink(g, rr(-4, -9.6, 12, 9.6, 1.8), '#35B36A');
    stroke(g, [[-2.4, -7.6], [6, -7.6]], '#8FD069', 1.2);
  }),
  () => thing('vase', (g) => {                // vase
    ink(g, rr(-2.2, -15, 5.4, 6, 0.6), '#4FA0E0');
    ink(g, oval(0.5, -6, 6.8, 6), '#4FA0E0');
    ink(g, rr(-4.2, -17.2, 9.4, 2.4, 1.1), '#A8D8FF', 0.5);
    ink(g, rr(-3.2, -1.4, 7.4, 1.6, 0.7), '#A8D8FF', 0.45);
    stroke(g, [[-4.8, -5], [-2.6, -3.2], [-0.4, -5], [1.8, -3.2], [4, -5], [5.8, -3.6]], '#FFFFFF', 1);
    stroke(g, [[-3.8, -8.6], [-2, -10]], '#FFFFFF', 1.1);
  }),
  () => thing('sekt', (g) => {                // bottle
    ink(g, rr(-1.4, -21, 3.8, 7, 0.8), '#3FA860');
    const body = new Path2D(); body.moveTo(-4.4, 0); body.lineTo(-4.4, -11); body.quadraticCurveTo(-4.2, -14, -1.4, -16); body.lineTo(2.4, -16); body.quadraticCurveTo(5.2, -14, 5.4, -11); body.lineTo(5.4, 0); body.closePath();
    ink(g, body, '#3FA860');
    ink(g, rr(-1.8, -21.8, 4.6, 3.6, 0.9), '#FFC83D', 0.45);
    ink(g, rr(-4.4, -9, 9.8, 5.6, 0.3), '#FFF6E8', 0.4);
    disc(g, 0.5, -6.2, 1.5, '#E2323A');
    stroke(g, [[-2.8, -11.4], [-2.8, -12.4]], '#A8F0BC', 1.1);
  }),
];
// It stands half over the edge of its platform and wobbles when she comes near.
function cup(g, e, world, now, k) {
  const unit = k.unit || 3, s = CUPS[(world.chapter || 1) - 1]?.() || CUPS[1]();
  const p = world.platforms?.find((q) => q.id === e.platId);
  const out = p ? Math.max(0, Math.min(9, R((p.x + p.w - e.x) / unit))) : 0;
  const near = !k.reduced && world.cat && e.x - world.cat.x < 260 && e.x > world.cat.x - 20;
  const lean = near && Math.floor(now * 9) % 2 ? 1 : 0;
  if (e.state === 'wackel') {               // tipping over the edge
    const tilt = k.reduced ? 0.22 : 0.22 + 0.16 * Math.sin(now * 24);
    g.save(); g.translate(out + 4, 0); g.rotate(tilt); putV(g, s, -4, 0); g.restore();
    return;
  }
  putV(g, s, out + lean, 0);
}
export const drawCup = (g, chapter, x, y) => putV(g, CUPS[(chapter || 1) - 1](), x, y);

// a plain pickle lying flat: no face, it is a thing to jump on
const PICKLE = () => vec('gurke', 30, 14, (g) => {
  const body = new Path2D(); body.moveTo(-10, -9.4); body.bezierCurveTo(-4, -12, 5, -10.6, 10, -9.6); body.bezierCurveTo(14.6, -8, 14, -1.2, 9, -0.6);
  body.bezierCurveTo(3, 0.6, -5, 0.4, -10, -0.8); body.bezierCurveTo(-14.6, -2.2, -14.4, -8, -10, -9.4); body.closePath();
  ink(g, rr(12, -7, 3, 2.4, 1), '#C9B45A');
  ink(g, body, '#4FA832');
  for (const y of [-7.4, -3.4]) stroke(g, [[-9.5, y + 0.4], [-3, y - 0.3], [4, y], [10, y + 0.3]], '#A8E060', 1.1);
  for (const [x, y] of [[-8.5, -5.2], [-4.5, -9], [-1, -4.6], [2.5, -8.4], [5.5, -2.4], [8, -5.8], [-5.5, -2]]) { disc(g, x, y, 1, '#2E7A24'); disc(g, x - 0.3, y - 0.35, 0.45, '#E2FFB0'); }
});

const HEAP = () => vec('haufen', 34, 24, (g) => {       // a drift with stars in it
  const drift = new Path2D(); drift.moveTo(-14.6, 0); drift.bezierCurveTo(-15, -6, -8, -9, -4, -6.6); drift.bezierCurveTo(-2, -11, 8, -11.6, 9.6, -6.4); drift.bezierCurveTo(13, -6.4, 15, -3, 14.6, 0); drift.closePath();
  ink(g, drift, '#FFFFFF');
  stroke(g, [[2, -2], [7, -2.6], [11, -1.6]], '#BFDDF8', 1.4);
  for (const [x, y] of [[-7, -9], [1.4, -12.6], [8.6, -8.4]]) shape(g, starPath(x, y, 3.6, 1.7), '#FFC21E', INK, 0.6);
});

function spiralBall(G, cx, cy, rad, a, col, col2) {
  G.ellipse(cx, cy, rad, rad, col);
  for (let i = -2; i <= 2; i++) {           // wound yarn
    const o = i * rad * 0.42;
    for (let t = -rad; t <= rad; t += 0.5) {
      const x = cx + Math.cos(a) * t - Math.sin(a) * o, y = cy + Math.sin(a) * t + Math.cos(a) * o;
      if (G.get(Math.floor(x), Math.floor(y)) === col && (Math.abs(i) % 2 === 1)) G.set(Math.floor(x), Math.floor(y), col2);
    }
  }
}
const PARCEL = [0, 1].map((f) => made('berg' + f, 24, 14, 12, 14, (G) => {   // tinsel heap
  G.ellipse(0, 0, 8, 8.5, 'y'); G.rect(-12, 0, 24, 9, '.');
  for (let i = 0; i < 46; i++) {
    const x = ((i * 7) % 15) - 7, y = -1 - ((i * 11 + f) % 8);
    if (G.get(x, y) !== '.') { G.set(x, y, ['W', 'o', 'm'][i % 3]); G.set(x + 1, y - 1, ['m', 'W', 'o'][i % 3]); }
  }
  for (const [x, y] of [[-9, -2], [-8, -4], [9, -2], [8, -5], [-2, -10], [3, -9], [f ? 5 : -5, -9]]) G.set(x, y, 'y');
  G.outline('K');
}));

function ribbon(g, e, now) {                // "kabel": a curly gift ribbon lying around
  const wig = e.state === 'dragged' ? Math.floor(now * 20) : 0;
  const pts = [];
  for (let x = -18; x <= 18; x++) pts.push([x + 0.5, -2 + Math.sin(x * 0.55 + wig) * 1.7]);
  stroke(g, pts, P.K, 4); stroke(g, pts, P.y, 2);
  g.setLineDash([3.5, 4.5]); stroke(g, pts, '#3FBF86', 2); g.setLineDash([]);
  for (const [x, y] of [[-18, -4], [18, -1]]) { disc(g, x, y, 2, P.K); disc(g, x, y, 1.3, P.y); }
}

function umbrella(g, used, now) {
  const sway = Math.sin(now * 1.5) + 0.5;
  const top = (x) => -30 + (x * x) / 52, low = (x) => -23 + (x * x) / 110 - Math.max(0, 1.6 - Math.abs(((x + 20) % 10) - 5) / 2.5);
  for (let n = 0; n < 4; n++) {
    const from = -20 + n * 10, p = new Path2D();
    for (let x = from; x <= from + 10; x += 2) p.lineTo(sway + x, top(x));
    for (let x = from + 10; x >= from; x -= 2) p.lineTo(sway + x, Math.max(top(x), low(x)));
    p.closePath();
    shape(g, p, used ? (n % 2 ? P.a : P.m) : n % 2 ? '#3566B0' : '#E8B93C', P.K, 0.6);
  }
  stroke(g, [[sway, -30], [sway, -32.5]], P.K, 1.2);
  stroke(g, [[sway, -22], [sway, -1.5], [sway - 3, -1.5], [sway - 3, -3.5]], P.B, 1.3);
}

function puff(g, e, now) {                  // warm chimney air: rising wisps
  g.fillStyle = P.K; g.fillRect(-8, -3, 16, 3); g.fillStyle = P.q; g.fillRect(-7, -2, 14, 2);
  for (let i = 0; i < 22; i++) {
    const t = (now * 0.45 + i * 0.173) % 1, x = ((i * 7) % 17) - 8 + Math.sin(now * 3 + i) * 2, y = -4 - t * 74;
    disc(g, x, y, i % 3 ? 1.1 : 1.7, i % 3 ? P.S : P.W);
  }
  for (let i = 0; i < 4; i++) { const y = -8 - ((now * 0.7 + i / 4) % 1) * 66; stroke(g, [[-2, y + 2], [0.5, y], [3, y + 2]], P.y, 1); }   // up arrows
}

function faden(g, e, now, reduced) {       // the loose end: pull it
  const sway = reduced ? 0 : Math.sin(now * 2.2 + e.id) * 3;
  const at = (y) => R(sway * (1 + y / 90));       // 0 at the bow, less higher up
  const thread = [];
  for (let y = -80; y <= -8; y += 2) thread.push([at(-y) + Math.sin(y * 0.35) * 1.2 + 0.5, y]);
  stroke(g, thread, P.K, 4.6); stroke(g, thread, P.y, 2.6);
  g.setLineDash([3, 5]); g.lineDashOffset = -now * 14; stroke(g, thread, '#FFF7D0', 2.6); g.setLineDash([]); g.lineDashOffset = 0;
  const b = R(sway);
  g.save(); g.translate(b, 0); drawBubble(g, 'faden', 0, 5); g.restore();
  const hop = reduced ? 0 : Math.floor(now * 4) % 2;   // the arrow
  const arrow = new Path2D(), x = b - 16, y = -8 + hop;
  arrow.moveTo(x, y - 1.2); arrow.lineTo(x + 6, y - 1.2); arrow.lineTo(x + 6, y - 4.5); arrow.lineTo(x + 10.5, y); arrow.lineTo(x + 6, y + 4.5); arrow.lineTo(x + 6, y + 1.2); arrow.lineTo(x, y + 1.2); arrow.closePath();
  shape(g, arrow, '#FFF7D0', P.K, 0.9);
}


// the thread it hangs from, the shiver, the lines of the fall
function dropExtra(g, e, kind, s, big, jit) {
  const hanging = e.state === 'hang' || e.state === 'shake';
  if (hanging && kind !== 'knoedel') {      // the thread it hangs from
    const top = 1 - s.h;
    stroke(g, [[jit + 0.5, top], [0.5, top - 34]], '#2A1C33', 1.7);
    stroke(g, [[jit + 0.5, top], [0.5, top - 34]], e.state === 'shake' ? P.W : P.S, 0.8);
    if (e.state === 'shake') for (const x of [-7.5, 8.5]) stroke(g, [[x, top + 4], [x, top + 6.5]], P.K, 1);
  }
  if (e.state === 'fall' && kind !== 'knoedel') for (const x of [-3, 0, 3]) stroke(g, [[x + 0.5, -s.h - 5.5 - Math.abs(x)], [x + 0.5, -s.h - 2.5 - Math.abs(x)]], P.W, 1);
}
function dropKind(e, world, now = 0) {
  let kind = e.skin;
  const ch = world.chapter || 1;
  if (kind === 'deko') kind = 'zapfen';
  const big = e.skin === 'kugel';
  if (!kind || !DROPS[kind]) kind = ['zapfen', 'spitze', 'snow', 'ziegel', 'kugel', 'nadeln'][ch - 1];
  const s = big ? { h: 22 } : { h: DROPS[kind][0] };
  return { kind, big, s, jit: e.state === 'shake' ? (Math.floor(now * 24) % 2 ? 1 : -1) : 0 };
}
function dropThing(g, e, world, now, bare) {
  const { kind, big, s, jit } = dropKind(e, world, now);
  if (!bare) dropExtra(g, e, kind, s, big, jit);
  putV(g, big ? vec('bigkugel', 22, 28, (c) => bauble(c, 8)) : vec(`drop.${kind}`, 24, 24, DROPS[kind][1]), jit);
}
export function drawThingExtra(g, e, world, now) {
  if (e.type !== 'drop') return;
  const { kind, big, s, jit } = dropKind(e, world, now);
  dropExtra(g, e, kind, s, big, jit);
}

function post(g, e, world, now) {
  const f = Math.floor(now * 7 + e.id) % 2;
  if (e.skin === 'huegel') return putV(g, iceSpikes());
  if (e.skin === 'kerzen') return putV(g, candles(e.n || 1, f));
  const ch = Math.min(6, Math.max(1, world.chapter || 1));
  return putV(g, vec(`post${ch}.${f}`, 24, 28, (c) => POSTS[ch - 1](c, f)));
}

// ---------- hanging hazards: "stay down" ----------
// (0, 0) is the middle of the lower edge. A flat row of bright points marks the line she must stay
// under; above it the dark mass of the chapter's thing, and above that only quiet strings.
// Everything is baked once per look and width, so a frame costs one drawImage.
export const SIGNAL = '#E8101C';            // the one colour that means "this hurts"
const HANG_TALL = 240, HANG_PAD = 4;
const hangs = memo(24);
const HANG_STRING = ['#5B6C90', '#6A6676', '#4A4428', '#2F4A44', '#6A2838', '#3C4468'];
const BULB = ['#FFD21E', '#2FA8E8', '#3FCB5A', '#FF6FB0'];
// What hangs, chapter by chapter, between x0 and W: a bar from y = -21, things down to y = -2.
// Returns the x of every lowest point: the renderer's red points grow there.
const HANGING = [
  (g, W, n, at) => {                          // icicles from a gutter
    for (let i = 0; i < n; i++) {
      const x = at(i), len = i % 2 ? 13 : 16;
      ink(g, poly([x - 3, -18], [x + 3, -18], [x + 1.2, -18 + len * 0.6], [x, -18 + len]), '#AEE6FB');
      stroke(g, [[x - 1.2, -16], [x - 0.3, -10]], '#FFFFFF', 0.9);
    }
    ink(g, rr(0, -21.5, W, 4.5, 1.6), '#C9CBDD'); g.fillStyle = '#FFFFFF'; g.fillRect(1, -21, W - 2, 1.4);
  },
  (g, W, n, at) => {                          // long two-pronged toasting forks, a sausage or marshmallow on each
    for (let i = 0; i < n; i++) {
      const x = at(i);
      for (const dx of [-1.5, 1.5]) {         // two prongs, points down
        const prong = [[x + dx * 0.2, -15], [x + dx, -12.5], [x + dx, -5]];
        stroke(g, prong, INK, 2); stroke(g, prong, '#E8EEF8', 0.9);
        ink(g, poly([x + dx - 0.9, -5.2], [x + dx + 0.9, -5.2], [x + dx, -1.8]), '#E8EEF8', 0.45);
      }
      ink(g, rr(x - 1.1, -19.5, 2.2, 5, 1), '#A8662E');
      if (i % 2) { ink(g, rr(x - 3.4, -11.6, 6.8, 5.4, 2), '#FFF6EC'); stroke(g, [[x - 2, -7.4], [x + 2, -7.4]], '#D9964E', 1); }
      else { ink(g, oval(x, -9, 4.4, 2.3, -0.45), '#C9522E'); stroke(g, [[x - 2, -8.6], [x + 1.4, -10.4]], '#FFA070', 0.8); }
    }
    ink(g, rr(0, -21, W, 2.6, 1.2), '#A9A6BA');
  },
  (g, W, n, at) => {                          // one bold branch, a few large thorns pointing down
    const half = Math.min(3.6, (W / n) * 0.36);
    for (let i = 0; i < n; i++) {
      const x = at(i), t = new Path2D(); t.moveTo(x - half, -16); t.quadraticCurveTo(x - half * 0.45, -9, x + 0.8, -1.8); t.quadraticCurveTo(x + half * 0.8, -9, x + half, -16); t.closePath();
      ink(g, t, '#E0A25A'); stroke(g, [[x - half * 0.4, -13], [x + 0.2, -7]], '#FFDDA8', 0.8);
    }
    const limb = []; for (let x = 2; x <= W - 2; x += 2) limb.push([x, -17.4 + Math.sin(x * 0.22) * 0.9]);
    stroke(g, limb, INK, 6.4); stroke(g, limb, '#6E4420', 5); stroke(g, limb.map(([x, y]) => [x, y - 1]), '#9A6A36', 1.2);
  },
  (g, W, n, at) => {                          // a torn string of light bulbs
    const wire = []; for (let x = 0; x <= W; x += 2) wire.push([x, -18.5 + Math.abs(Math.sin((x / W) * n * Math.PI)) * 2]);
    stroke(g, wire, INK, 2.8); stroke(g, wire, '#35B36A', 1.3);
    for (let i = 0; i < n; i++) {
      const x = at(i);
      ink(g, rr(x - 1.6, -17, 3.2, 3.6, 0.6), '#2F8F5B');
      const bulb = new Path2D(); bulb.moveTo(x - 1.6, -13.4); bulb.bezierCurveTo(x - 5, -10, x - 2.6, -6, x, -2.6); bulb.bezierCurveTo(x + 2.6, -6, x + 5, -10, x + 1.6, -13.4); bulb.closePath();
      ink(g, bulb, BULB[i % 4]);
      stroke(g, [[x - 2, -10.4], [x - 1.2, -7.4]], '#FFFFFF', 1);
    }
  },
  (g, W, n, at) => {                          // holly: broad prickly leaves and red berries
    const leaf = (x, y, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a);
      const p = new Path2D('M 0 0 L 3 -2.2 L 3.6 -4.6 L 6.2 -3.4 L 8.4 -5 L 9.6 -2.4 L 14 0 L 9.6 2.4 L 8.4 5 L 6.2 3.4 L 3.6 4.6 L 3 2.2 Z');
      ink(g, p, c); stroke(g, [[1, 0], [11, 0]], '#BFF0A0', 0.7);
      g.restore();
    };
    ink(g, rr(0, -21, W, 2.6, 1.2), '#8A5228');
    for (let i = 0; i < n; i++) { leaf(at(i), -17.5, Math.PI / 2 + (i % 2 ? -0.42 : 0.42), i % 2 ? '#2FAA4A' : '#1F8A3C'); }
    for (let i = 0; i < n; i++) for (const [dx, dy] of [[-1.8, 0], [1.8, 0.2], [0, 2.2]]) { ink(g, circ(at(i) + dx, -17.6 + dy, 1.9), '#F02830', 0.45); disc(g, at(i) + dx - 0.5, -18.1 + dy, 0.5, '#FFFFFF'); }
  },
  (g, W, n, at) => {                          // firecrackers, the fuses burning below
    for (let i = 0; i < n; i++) {
      const x = at(i), y = -17 + (i % 2) * 1.5;
      stroke(g, [[x, -19.5], [x, y]], INK, 1.4);
      ink(g, rr(x - 2.3, y, 4.6, 10, 1), '#F02830');
      g.fillStyle = '#FFD21E'; g.fillRect(x - 2.3, y + 2, 4.6, 1.6); g.fillRect(x - 2.3, y + 6.6, 4.6, 1.6);
      flame(g, x, y + 15, 5, i % 2 ? 0.7 : -0.7);
    }
    stroke(g, [[0, -19.5], [W, -19.5]], INK, 3); stroke(g, [[0, -19.5], [W, -19.5]], '#C8A060', 1.6);
  },
];
function bakeHanger(ch, W, low, tall) {
  const cw = W + 2 * HANG_PAD, hh = tall + 16, ay = tall + 2;       // ay: canvas row of the lowest point
  const n = Math.max(2, R(W / (ch === 2 || ch === 3 ? 10 : 7.5))), pitch = W / n, at = (i) => (i + 0.5) * pitch;
  const picture = (draw) => hiCanvas(cw, hh, (g) => { g.translate(HANG_PAD, ay); draw(g); });
  const mass = picture((g) => HANGING[ch - 1](g, W, n, at));
  const tint = (colour) => hiCanvas(cw, hh, (g) => { g.drawImage(mass, 0, 0, cw, hh); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, cw, hh); });
  const ink_ = tint(INK), rim = tint(SIGNAL), pale = tint('#FFE9E2');
  return hiCanvas(cw, hh, (g) => {
    // strings first: thin and dim, so that they do not hide the scene
    g.setLineDash([3, ch < 3 ? 2 : 3]);
    for (let x = 6; x < W - 2; x += W < 24 ? Math.max(6, W - 11) : R((W - 12) / Math.max(1, R(W / 16)))) {
      const s = []; for (let y = ay - 22; y > ay - tall; y -= 2) s.push([HANG_PAD + x + (ch === 3 || ch === 6 ? Math.sin(y * 0.14 + x) * 1.6 : 0), y]);
      stroke(g, s, HANG_STRING[ch - 1], 0.9);
    }
    g.setLineDash([]);
    // the red rim with a point under every single thing
    const ring = (c, r) => { for (let i = 0; i < 14; i++) g.drawImage(c, Math.cos((i / 14) * 2 * Math.PI) * r, Math.sin((i / 14) * 2 * Math.PI) * r, cw, hh); };
    const point = (grow, colour) => {
      g.fillStyle = colour;
      for (let i = 0; i < n; i++) g.fill(poly([HANG_PAD + at(i) - 3 - grow, ay - 4], [HANG_PAD + at(i) + 3 + grow, ay - 4], [HANG_PAD + at(i), ay + 2 + grow]));
    };
    ring(pale, 3); point(0.8, '#FFE9E2'); ring(rim, 2); point(0, SIGNAL); ring(ink_, 1);
    g.drawImage(mass, 0, 0, cw, hh);
    if (low) {                          // "down!": a small arrow tag under the points, so that the thing stays visible
      const x = HANG_PAD + R(W / 2);
      shape(g, rr(x - 4.5, ay + 4, 9, 8, 2), '#1C1228', '#FFF6E8', 0.6);
      g.fillStyle = '#FFF6E8';
      g.fill(poly([x - 0.9, ay + 5], [x + 0.9, ay + 5], [x + 0.9, ay + 7.6], [x + 3.2, ay + 7.6], [x, ay + 11], [x - 3.2, ay + 7.6], [x - 0.9, ay + 7.6]));
    }
  });
}
function hanger(g, e, world, now, k) {
  const unit = k.unit || 3, ch = Math.min(6, Math.max(1, world.chapter || 1));
  const W = Math.max(12, R(e.w / unit)), tall = e.h >= 150 ? HANG_TALL : Math.max(30, R(e.h / unit));
  const c = hangs(`${ch}|${W}|${e.low ? 1 : 0}|${tall}`, () => bakeHanger(ch, W, e.low, tall));
  const ay = tall + 2;
  g.drawImage(c, -HANG_PAD - (W >> 1), -ay - 3, c.width / HR, c.height / HR);   // the rim's lowest row lands just above e.y
  if (ch === 4 && !k.reduced) {        // sparks from the broken bulbs
    const t = Math.floor(now * 11 + e.id);
    g.fillStyle = '#FFF6E8';
    for (let i = 0; i < 2; i++) { const x = ((t * 13 + i * 29) % (W - 4)) - (W >> 1) + 2, y = -3 + ((t + i) % 4); stroke(g, [[x, y - 1.5], [x, y + 1.5]], '#FFF6E8', 0.8); stroke(g, [[x - 1.5, y], [x + 1.5, y]], '#FFF6E8', 0.8); }
  }
}

export function drawThing(g, e, world, now, k = {}) {
  if (e.state === 'gone') return;
  const bob = k.reduced ? 0 : R(Math.sin(now * 3 + e.id));
  switch (e.type) {
    case 'star': {
      const two = e.value >= 2;
      drawStar(g, two);
      const t = (now * 0.9 + e.id * 0.37) % 2;
      if (t < 0.18 && !k.reduced) { stroke(g, [[3.5, -11], [3.5, -6.5]], P.W, 0.8); stroke(g, [[1.2, -8.7], [5.8, -8.7]], P.W, 0.8); }
      return;
    }
    case 'milch': case 'karton': case 'minze': case 'lametta': case 'teig':
      return drawBubble(g, e.type);
    case 'faden': return e.state === 'used' ? undefined : faden(g, e, now, k.reduced);
    case 'haenger': return hanger(g, e, world, now, k);
    case 'post':
      if (e.state === 'smashed') return;
      return post(g, e, world, now);
    case 'drop': return dropThing(g, e, world, now, k.bare);
    case 'pulse': return pulse(g, e, world.chapter || 1, now);
    case 'welle': return e.state === 'smashed' ? undefined : welle(g, e, now);
    case 'tasse': return cup(g, e, world, now, k);
    case 'vogel': return drawBubble(g, 'vogel', (now * 1.7 + e.id * 0.3) % 2 < 0.3 ? 1 : 0);
    case 'gurke': {
      if (e.state === 'used') return putV(g, PICKLE(), 0, 0);
      putV(g, PICKLE(), 0, 0);
      const up = Math.floor(now * 3) % 2;           // a fat double chevron: bounce up here
      for (const top of [-24, -18]) {
        const v = [[-5, top + 5 - up], [0.5, top + 0.5 - up], [6, top + 5 - up]];
        stroke(g, v, P.K, 4.4); stroke(g, v, '#B6F060', 2.2);
      }
      return;
    }
    
    case 'haufen': return putV(g, HEAP());
    case 'punkt': return laserDot(g, Math.floor(now * 8) % 2);
    case 'puff': return puff(g, e, now);
    case 'schirm': return umbrella(g, e.state === 'used', now);
    case 'kugel': {
      const f = ((Math.floor(-(e.x || 0) / (e.size === 'B' ? 16 : 9)) % 8) + 8) % 8;
      return putV(g, snowball(e.size, e.state === 'ride' || e.state === 'roll' ? f : 0), 0, 1);
    }
    case 'berg': return putGrid(g, PARCEL[Math.floor(now * (e.state === 'dragged' ? 16 : 2)) % 2], 0, 0);
    case 'kabel': return ribbon(g, e, now);
    case 'nuss': {
      // flies from the seesaw into his mouth (or bounces off)
      const s = Math.min(1, (e.t || 0) / 0.5), ux = k.unit || 3;
      const x = R(((e.x0 ?? e.x) + ((e.x1 ?? e.x) - (e.x0 ?? e.x)) * s - e.x) / ux);
      const y = R(((e.y0 ?? e.y) + ((e.y1 ?? e.y) - (e.y0 ?? e.y)) * s - 90 * Math.sin(Math.PI * s) - e.y) / ux);
      disc(g, x + 0.5, y - 2.5, 3.9, P.K); disc(g, x + 0.5, y - 2.5, 2.9, P.b); disc(g, x - 0.3, y - 3.3, 1.1, P.h);
      const turn = Math.floor(now * 16) % 3;
      stroke(g, [[x + turn - 0.5, y - 5], [x + turn - 0.5, y]], P.B, 0.9);
      return;
    }
    default:
  }
}

// ---------- the fork: two doors, each with a sign that shows what lies behind it ----------
const MOD_MOTIF = {
  glatt:   ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'],
  nebel:   ['.........', '######...', '.........', '..#######', '.........', '#######..', '.........', '...######', '.........'],
  eilig:   ['..#####..', '.#..#..#.', '#...#...#', '#...#...#', '#.###...#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
  kerzen:  ['....#....', '...##....', '...###...', '....#....', '...###...', '...###...', '...###...', '...###...', '..#####..'],
  broesel: ['.###.....', '#####.##.', '####..###', '###..####', '.##.####.', '.........', '..#....#.', '.....#...', '#......#.'],
  tief:    ['....#....', '....#....', '....#....', '..#####..', '.#######.', '.#######.', '.#######.', '..#####..', '.........'],
  leicht:  ['......###', '....#####', '...######', '..######.', '.##.###..', '.#####...', '.###.....', '.#.......', '#........'],
  magnet:  ['###...###', '###...###', '.........', '###...###', '###...###', '###...###', '####.####', '.#######.', '..#####..'],
  sieben:  ['#########', '#.......#', '#.......#', '.#.....#.', '.#######.', '.#######.', '.#######.', '..#####..', '..#####..'],
  ruhe:    ['#####....', '...#.....', '..#......', '.#.......', '#####....', '....#####', '......#..', '.....#...', '....#####'],
};
const FORK = { top: ['#2F5C9E', '#1F3F74', '#4A7CC0'], bottom: ['#B5332E', '#7F1F22', '#D4524A'] };

// Anchor: the middle of the door's foot. `open` 0..1 swings the leaf away and lets warm light out.
export function drawForkDoor(g, mod, side, open = 0, now = 0) {
  const [wood, dark, light] = FORK[side] || FORK.top;
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // frame with a round arch
  const arch = (half, top, c) => {
    for (let y = top; y < 0; y++) {
      const d = y - top, r = d < half ? Math.round(Math.sqrt(half * half - (half - d) * (half - d))) : half;
      rect(-r, y, 2 * r + 1, 1, c);
    }
  };
  arch(12, -28, '#E9DCC4'); arch(10, -26, '#4A3020'); arch(9, -25, open ? '#FFD774' : wood);
  if (open) { rect(-6, -17, 12, 17, '#FFE9A8'); }
  const leaf = Math.round(19 * (1 - open * 0.8));
  if (leaf > 0) {
    g.save(); g.beginPath(); g.rect(-9, -28, leaf, 28); g.clip();
    arch(9, -25, wood);
    for (const x of [-5, 0, 5]) rect(x, -22, 1, 22, dark);
    rect(-9, -5, 19, 2, dark); rect(-8, -21, 1, 21, light);
    g.restore();
    rect(-9 + leaf - 3, -8, 2, 2, '#FFD45C');
  }
  rect(-13, -1, 27, 2, '#8E8494');
  // the sign hangs on the door, so that two doors above each other never cover each other's sign;
  // it swings a little so the eye finds it
  const by = -25 + Math.round(Math.sin(now * 3 + (side === 'top' ? 0 : 2)));
  rect(-8, by - 1, 17, 17, '#26212F'); rect(-7, by, 15, 15, '#FFF4DC');
  rect(-7, by + 13, 15, 2, wood); rect(-7, by, 15, 1, wood);
  const rows = MOD_MOTIF[mod];
  if (rows) rows.forEach((r, j) => { for (let i = 0; i < 9; i++) if (r[i] === '#') rect(-4 + i, by + 3 + j, 1, 1, dark); });
}
