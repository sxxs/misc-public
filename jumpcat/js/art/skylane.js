// The second lane in the sky: five worlds above the clouds (background, knitted), the layer of cloud
// she passes on the way, and the things one can stand on up there. Everything in stitches.
import { box, dot, disc, ellipse, line, poly, motif, canvasOf, rand } from './yarn.js';
import { outlined } from './platforms.js';
import { surfaceY } from '../sim/util.js';
import { HR, hiCanvas, stroke, disc as dab, shape } from './sprite.js';

const mod = (a, b) => ((a % b) + b) % b;
const R = Math.round;
const INK = '#140E1E';

// haze and knee: what the knitting pass does with the background up there
export const SKY_LOOK = {
  wolken: { haze: [0.95, 0.66, 0.5], knee: 0.86, bank: ['#FFD3B0', '#FFE9CF', '#E99BA0'] },
  mond: { haze: [0.12, 0.13, 0.36], knee: 0.76, bank: ['#4B5599', '#6B76B8', '#353B77'] },
  rentier: { haze: [0.08, 0.2, 0.3], knee: 0.52, bank: ['#35607A', '#4F7E96', '#254660'] },
  polar: { haze: [0.05, 0.12, 0.22], knee: 0.62, bank: ['#2E5A72', '#4E8A94', '#1F3F58'] },
  pakete: { haze: [0.45, 0.25, 0.45], knee: 0.66, bank: ['#B97BB0', '#E3A8C4', '#7E5690'] },
};
const lookOf = (theme) => SKY_LOOK[theme] || SKY_LOOK.wolken;

// ---------- backgrounds ----------
const stills = new Map();
function still(key, cols, rows, paint) {
  let c = stills.get(key);
  if (!c) {
    if (stills.size > 8) stills.clear();
    c = canvasOf(cols, rows, paint);
    stills.set(key, c);
  }
  return c;
}
// flat yarn bands with two dithered rows between them
function bands(g, cols, rows, colours, stops) {
  const edge = stops.map((f) => R(rows * f));
  for (let i = 0; i < colours.length; i++) box(g, 0, edge[i], cols, (edge[i + 1] ?? rows) - edge[i], colours[i]);
  for (let i = 1; i < colours.length; i++) {
    for (let x = 0; x < cols; x++) {
      if (x % 4 === 0) dot(g, x, edge[i] - 3, colours[i]);
      if (x % 2 === 0) dot(g, x, edge[i] - 1, colours[i]);
      if (x % 4 === 2) dot(g, x, edge[i] + 2, colours[i - 1]);
      if (x % 2 === 1) dot(g, x, edge[i], colours[i - 1]);
    }
  }
}
function starField(g, cols, rows, n, seed, scroll, t, dim, bright) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) {
    const x = mod(r() * cols - scroll * 0.01, cols), y = r() * rows, tw = Math.sin(t * 2 + i * 1.7);
    dot(g, x, y, tw > 0.7 ? bright : dim);
    if (i % 9 === 0 && tw > 0.4) { dot(g, x - 1, y, dim); dot(g, x + 1, y, dim); dot(g, x, y - 1, dim); dot(g, x, y + 1, dim); }
  }
}
// a strip of soft humps that repeats every 400 stitches
function humps(key, h, colour, top, seed, rMin, rMax) {
  return still(`h|${key}`, 400, h, (g) => {
    const r = rand(seed);
    for (let x = 0; x < 400; x += rMin) {
      const rx = rMin + r() * (rMax - rMin), y = rx * 0.7 + r() * 5;
      for (const dx of [0, -400, 400]) { ellipse(g, x + dx, y + 2, rx, rx * 0.66, top); ellipse(g, x + dx, y + 4, rx, rx * 0.66, colour); }
    }
    box(g, 0, rMax * 0.8, 400, h, colour);
  });
}
// a small funny thing far off, drawn double so that it can still be made out
function twice(g, x, y, draw) { g.save(); g.translate(R(x), R(y)); g.scale(2, 2); draw(g); g.restore(); }
function tile(g, img, scroll, y, cols) {
  for (let x = -mod(Math.floor(scroll), img.width); x < cols; x += img.width) g.drawImage(img, x, R(y));
}

const WORLDS = {
  // above the clouds in the evening: the sun half sunk into a sea of clouds
  wolken(g, { cols, rows, gr, t, scroll }) {
    const sea = gr - 4;
    g.drawImage(still(`wolken|${cols}|${rows}`, cols, rows, (on) => {
      bands(on, cols, rows, ['#5B4A9E', '#8A5AA8', '#C86A98', '#F08A7A', '#FFB45E', '#FFD36A'], [0, 0.13, 0.26, 0.38, 0.48, 0.56]);
      const x = R(cols * 0.68), rr = R(Math.min(cols, rows) * 0.2);
      disc(on, x, sea, rr + 7, '#FFDC86'); disc(on, x, sea, rr + 3, '#FFE9A6'); disc(on, x, sea, rr, '#FFF7D0');
      for (let a = 1; a < 9; a++) {                        // long rays
        const u = Math.PI + (a / 9) * Math.PI;
        line(on, x + Math.cos(u) * (rr + 11), sea + Math.sin(u) * (rr + 11), x + Math.cos(u) * (rr + 24), sea + Math.sin(u) * (rr + 24), '#FFE9A6', 2);
      }
    }), 0, 0);
    for (let i = 0; i < 4; i++) {                          // thin high clouds
      const x = mod(i * 119 - scroll * 0.03 - t, cols + 90) - 45, y = 26 + (i % 3) * 17 + (rows > 200 ? i * 14 : 0);
      ellipse(g, x, y, 22, 3, '#F5A6A0'); ellipse(g, x + 6, y - 2, 11, 3, '#FFC3A8');
    }
    // a little cloud far off on which a cat sits fishing in the sea of clouds
    const cx = mod(cols * 0.2 - scroll * 0.04, cols + 90) - 30, cy = sea - 44 + Math.sin(t * 0.8) * 1.5;
    twice(g, cx, cy, () => {
      ellipse(g, 0, 7, 13, 4, '#FFF0DC'); ellipse(g, -3, 4, 7, 4, '#FFF0DC');
      motif(g, ['#.#....', '###....', '#w#....', '.##...#', '.####.#', '.#####.'], -8, -3, '#3A2050', { w: '#FFD45C' });
      line(g, -3, 1, 15, -6, '#3A2050'); line(g, 15, -6, 15, 12, '#8A4A78');
      motif(g, ['#..##.', '.#####', '#..##.'], 12, 12 + Math.sin(t * 2), '#3A2050');
    });
    tile(g, humps('w0', 120, '#F2A38E', '#FFD7A8', 3, 14, 26), scroll * 0.06 + t, sea, cols);
    tile(g, humps('w1', 120, '#D0738F', '#F7AE98', 7, 18, 32), scroll * 0.14 + t * 2, sea + 17, cols);
    tile(g, humps('w2', 160, '#97548A', '#D9859A', 11, 22, 40), scroll * 0.3 + t * 3, sea + 36, cols);
    if (sea + 190 < rows) box(g, 0, sea + 190, cols, rows - sea - 190, '#97548A');
  },

  // the moon, very close; the earth, very small
  mond(g, { cols, rows, gr, t, scroll }) {
    g.drawImage(still(`mond|${cols}|${rows}`, cols, rows, (on) => {
      bands(on, cols, rows, ['#0A0C2A', '#111A48', '#1A2A66', '#27407E'], [0, 0.3, 0.55, 0.76]);
      const tall = rows > cols, r = R(tall ? cols * 0.48 : rows * 0.46);
      const x = R(cols * (tall ? 0.66 : 0.72)), y = R(tall ? rows * 0.25 : rows * 0.34);
      disc(on, x, y, r + 7, '#1F2E68'); disc(on, x, y, r + 3, '#394A80');
      disc(on, x, y, r, '#D8CFAE'); disc(on, x - r * 0.08, y - r * 0.08, r * 0.9, '#E8DFBC');
      for (const [dx, dy, s] of [[-0.42, -0.3, 0.2], [0.28, 0.1, 0.27], [-0.12, 0.5, 0.15], [0.4, -0.45, 0.12], [-0.55, 0.22, 0.09], [0.05, -0.62, 0.08], [0.55, 0.45, 0.1]]) {
        disc(on, x + dx * r, y + dy * r, s * r, '#B9AE8C'); disc(on, x + dx * r + 1.5, y + dy * r + 2, s * r * 0.75, '#C9BF9C');
      }
    }), 0, 0);
    starField(g, cols, R(rows * 0.9), 110, 21, scroll, t, '#7C8AD0', '#FFFFFF');
    const ex = R(cols * 0.14), ey = R(Math.min(rows - 16, gr + 20));
    disc(g, ex, ey, 11, '#5C8FE0'); disc(g, ex, ey, 9, '#2F6FD0');
    ellipse(g, ex - 3, ey - 3, 4, 3, '#4FB870'); ellipse(g, ex + 3, ey + 3, 3, 4, '#4FB870'); ellipse(g, ex + 2, ey - 6, 3, 1, '#FFFFFF');
    // a small astronaut cat on a line, and the flag with the fish
    const ax = R(mod(cols * 0.34 - scroll * 0.03, cols + 60) - 20), ay = R(gr * 0.34 + Math.sin(t * 0.9) * 4);
    for (let i = 0; i < 24; i++) dot(g, ax - 3 - i, ay + 9 + Math.sin(i * 0.3 + t) * 3 + i * 0.25, '#8F9AD8');
    twice(g, ax - 10, ay - 6, () => motif(g, ['...wwwww...', '..wbbbbbw..', '.wbkbbbkbw.', '.wbkkbkkbw.', '.wbkekekbw.', '.wbkkkkkbw.', '..wbkkkbw..', '...wwwww...', '..wwrrwww..', '.w.wwwww.w.', '...ww.ww...'], 0, 0, '#FFFFFF', { w: '#F4F6FF', b: '#2A3A78', k: '#FFA850', e: '#17131F', r: '#E0504A' }));
    const hy = rows - 22;
    ellipse(g, cols * 0.6, hy + 34, cols * 0.7, 30, '#3A4070'); ellipse(g, cols * 0.55, hy + 36, cols * 0.55, 28, '#474E82');
    for (const [dx, w] of [[0.3, 9], [0.52, 6], [0.87, 11]]) ellipse(g, cols * dx, hy + 14, w, 3, '#3A4070');
    const fx = R(cols * 0.42);
    box(g, fx, hy - 6, 1, 16, '#E6EAFF'); box(g, fx + 1, hy - 6, 14, 9, '#F0D9A0');
    motif(g, ['#...###.', '##.##.##', '.#######', '##.#####', '#...###.'], fx + 4, hy - 4, '#3F6FC0');
  },

  // night flight high over snowy villages
  rentier(g, { cols, rows, gr, t, scroll }) {
    g.drawImage(still(`rentier|${cols}|${rows}`, cols, rows, (on) => {
      bands(on, cols, rows, ['#071B30', '#0C2A44', '#113B57', '#184E66', '#216270'], [0, 0.22, 0.42, 0.6, 0.76]);
      const x = R(cols * 0.84), y = R(rows * 0.18) + 8;
      disc(on, x, y, 13, '#FFF2C0'); disc(on, x - 7, y - 3, 12, '#0C2A44');
    }), 0, 0);
    starField(g, cols, R(rows * 0.6), 80, 33, scroll, t, '#5E93A8', '#FFF7D0');
    for (let k = 0; k < 2; k++) {                          // drifting wisps of cloud
      const x = mod(k * 190 - scroll * 0.1 - t * 3, cols + 120) - 60, y = gr - 62 + k * 40;
      ellipse(g, x, y, 30, 3, '#2A6478'); ellipse(g, x + 12, y - 2, 14, 3, '#2A6478');
    }
    // the village: far below, small lights
    const land = still('land', 400, 80, (on) => {
      const r = rand(5);
      for (const [base, colour, ry] of [[30, '#2F6480', 14], [46, '#24506C', 12]]) {
        for (let x = 0; x <= 400; x += 50) ellipse(on, x, base + 4, 36, ry + (x % 100 ? 4 : 0), colour);
        box(on, 0, base + 6, 400, 80, colour);
        for (let i = 0; i < 26; i++) {
          const x = R(r() * 390) + 3, y = R(base + r() * 14);
          box(on, x - 2, y - 1, 6, 4, '#143048'); poly(on, [[x - 3, y - 1], [x + 1, y - 5], [x + 5, y - 1]], '#BFD8E8');
          dot(on, x, y, '#FFD75E'); dot(on, x + 2, y, i % 3 ? '#FFB040' : '#FFD75E'); if (i % 4 === 0) dot(on, x, y + 2, '#FFD75E');
        }
      }
      box(on, 190, 24, 8, 16, '#143048'); poly(on, [[189, 24], [194, 8], [199, 24]], '#BFD8E8'); dot(on, 194, 30, '#FFD75E'); dot(on, 194, 6, '#FFD75E');
    });
    tile(g, land, scroll * 0.07, rows - 62, cols);
    // somebody has booked the wrong flight: a penguin under a balloon
    const px = R(mod(cols * 0.3 - scroll * 0.05 - t * 2, cols + 80) - 30), py = R(gr * 0.3 + Math.sin(t * 1.1) * 3);
    twice(g, px, py, () => {
      disc(g, 0, 0, 7, '#FF5A4A'); disc(g, -2, -2, 2, '#FFB0A0'); line(g, 0, 7, 0, 12, '#E8F4FF');
      motif(g, ['..###..', '.#wkw#.', '.#wow#.', '##www##', '.#www#.', '..#w#..', '..o.o..'], -3, 12, '#05070F', { w: '#FFFFFF', k: '#05070F', o: '#FF9A30' });
    });
  },

  // northern lights as knitted ribbons
  polar(g, { cols, rows, gr, t, scroll }) {
    g.drawImage(still(`polar|${cols}|${rows}`, cols, rows, (on) => bands(on, cols, rows, ['#050B22', '#08163A', '#0C244C', '#123458'], [0, 0.34, 0.6, 0.8])), 0, 0);
    starField(g, cols, R(rows * 0.8), 70, 44, scroll, t, '#4A6AA0', '#E8FFF8');
    const span = rows > cols ? rows * 0.15 : rows * 0.19;
    for (const [k, main, soft, hi] of [[0, '#28C98A', '#1B7E6C', '#B8FFD8'], [1, '#32B6D0', '#1F6A92', '#C8F6FF'], [2, '#9A62E0', '#5A3E9A', '#E0C8FF']]) {
      for (let x = 0; x < cols; x += 2) {
        const u = x + scroll * 0.04;
        const y = R(20 + k * span + Math.sin(u / 31 + t * 0.55 + k * 2) * 11 + Math.sin(u / 13 - t * 0.8 + k) * 4);
        const tall = 9 + R(5 * Math.sin(u / 19 + k * 3 + t * 0.4)) + ((x >> 1) % 3) * 2;
        box(g, x, y - tall, 2, tall, (x >> 1) % 4 ? soft : main);
        box(g, x, y, 2, 5, main); box(g, x, y + 1, 2, 1, hi);
      }
    }
    const peaks = still('peaks', 400, 60, (on) => {
      for (let x = 0; x <= 400; x += 57) {
        const h = 26 + ((x * 7) % 23);
        poly(on, [[x - 40, 60], [x, 60 - h], [x + 40, 60]], '#1C3F66');
        poly(on, [[x - 11, 60 - h + 11], [x, 60 - h], [x + 11, 60 - h + 11], [x + 4, 60 - h + 8], [x - 3, 60 - h + 13]], '#8FC0D8');
      }
      box(on, 0, 52, 400, 8, '#1C3F66');
    });
    tile(g, peaks, scroll * 0.08, rows - 66, cols);
    box(g, 0, rows - 14, cols, 14, '#0E2A4A');
    // a polar bear with a scarf on a floe, waiting for the bus
    const bx = R(mod(cols * 0.7 - scroll * 0.08, cols + 80) - 20), by = rows - 14;
    twice(g, bx, by - 3, () => {
      ellipse(g, 0, 3, 18, 3, '#DDF4FF');
      motif(g, ['...........##.#.', '...........#####', '.........r##k#k#', '....#####rr####k', '..#######rrr###.', '.########.r.....', '.########.r.....', '.##..##.........', '.##..##.........'], -9, -8, '#FFFFFF', { r: '#FF4A40', k: '#1A2440' });
      box(g, 13, -11, 1, 13, '#8FB0C8'); box(g, 11, -13, 5, 4, '#FFD45C');
    });
  },

  // what fell off the sleigh is still drifting about
  pakete(g, { cols, rows, gr, t, scroll }) {
    g.drawImage(still(`pakete|${cols}|${rows}`, cols, rows, (on) => bands(on, cols, rows, ['#2A2468', '#4A3484', '#7A4490', '#B25C8E', '#E58A86', '#F6B48A'], [0, 0.18, 0.34, 0.5, 0.66, 0.82])), 0, 0);
    starField(g, cols, R(rows * 0.4), 40, 55, scroll, t, '#8A7AC0', '#FFF7D0');
    tile(g, humps('p0', 90, '#C9708C', '#F0A494', 17, 16, 30), scroll * 0.07 + t, rows - 34, cols);
    // ribbons, letters and small parcels on their way down
    const r = rand(8);
    const tall = rows > cols ? 2 : 1;
    for (let i = 0; i < 11 * tall; i++) {
      const a = r(), b = r(), x = R(mod(a * cols * 1.2 - scroll * (0.05 + b * 0.08) + Math.sin(t * 0.8 + i) * 8, cols + 40) - 20), y = R(mod(b * rows * 3 + t * (5 + a * 6), rows + 40) - 20);
      if (i % 3 === 0) {                                    // a letter to the Christmas man
        box(g, x, y, 13, 9, '#F6EEDD'); line(g, x, y, x + 6, y + 5, '#B9A9C8'); line(g, x + 6, y + 5, x + 12, y, '#B9A9C8'); box(g, x + 5, y + 4, 3, 3, '#D8372C');
      } else if (i % 3 === 1) {
        const [c, d] = [['#3F8F8A', '#FFD45C'], ['#7A5AC0', '#FF9FB8'], ['#4A6CB0', '#F6EEDD']][i % 9 / 3 | 0];
        box(g, x, y, 9, 9, c); box(g, x + 3, y, 2, 9, d); box(g, x, y + 3, 9, 2, d); motif(g, ['#...#', '.#.#.'], x + 2, y - 2, d);
      } else for (let j = 0; j < 22; j++) box(g, x + j, y + Math.sin(j * 0.45 + t * 3 + i) * 3, 1, 2, i % 2 ? '#FFD45C' : '#F6EEDD');
    }
    // far away: the sleigh, and somebody who is counting again
    const sx = R(mod(cols * 0.72 - t * 3 - scroll * 0.02, cols + 100) - 50), sy = R(gr * 0.36 + Math.sin(t * 1.3) * 2);
    twice(g, sx, sy, () => {
      motif(g, ['.......rr..........a.a.....a.a..', '.......ss..........a.a.....a.a..', '......rrrr..........bb......bb..', 'g....rrrrrr..---..bbbb--..bbbb..', 'grrrrrrrrrr.......b..b....b..b..', '.rrrrrrrrr.....................', 'ggggggggggg....................'], 0, 0, '#1C1038', { r: '#C8332F', s: '#FFD0B0', g: '#FFD45C', a: '#1C1038', b: '#1C1038', '-': '#3A2660' });
      motif(g, ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'], 9, -8, '#FFF7D0');
    });
  },
};

export function drawSkyWorld(g, theme, env) {
  (WORLDS[theme] || WORLDS.wolken)(g, env);
}

// The layer of cloud between below and above. `seam` is the row where the two worlds meet: it is thick
// there, with humps on both sides, and wisps before and after.
export function bankDepth(rows) { return Math.max(34, R(rows * 0.2)); }
export function drawBank(g, theme, seam, cols, rows, scroll, t) {
  const [main, hi, dark] = lookOf(theme).bank, depth = bankDepth(rows), half = depth >> 1;
  const up = humps(`bank-up|${theme}`, 60, main, hi, 29, 16, 30);
  const down = still(`bank-down|${theme}`, 400, 60, (on) => {
    const r = rand(31);
    box(on, 0, 0, 400, 30, main);
    for (let x = 0; x < 400; x += 18) { const rx = 14 + r() * 14, y = 30 + r() * 7; for (const dx of [0, -400, 400]) { ellipse(on, x + dx, y + 3, rx, rx * 0.6, dark); ellipse(on, x + dx, y, rx, rx * 0.6, main); } }
  });
  tile(g, up, scroll * 0.5 + t * 6, seam - half - 18, cols);
  box(g, 0, seam - half + 6, cols, depth - 12, main);
  tile(g, down, scroll * 0.7 + t * 9 + 137, seam + half - 36, cols);
  for (let i = 0; i < 6; i++) {
    const x = mod(i * 97 - scroll * 0.9 - t * 14, cols + 90) - 45, y = seam + (i % 2 ? -1 : 1) * (half + 14 + (i % 3) * 9);
    ellipse(g, x, y, 20, 3, hi); ellipse(g, x + 8, y - 2, 9, 3, hi);
  }
}

// ---------- what she can stand on ----------
const PADX = 30, PADY = 22, HH = 66;
const cache = new Map();
function cached(key, W, paint, edge = true) {
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 90) cache.clear();
    c = canvasOf(W + 2 * PADX, HH, (g) => { g.translate(PADX, PADY); paint(g); });
    if (edge) c = outlined(c);
    cache.set(key, c);
  }
  return c;
}
const CLOUD = {
  wolken: ['#FFF4DE', '#FFD7A6', '#E79A90'], mond: ['#E4E8FF', '#B4BCEA', '#7C86C0'], rentier: ['#E2F4FA', '#AFD3E4', '#6E9CBC'],
  polar: ['#E0FFF4', '#A8E8E0', '#5FA8B8'], pakete: ['#FFEAF2', '#F4BCD4', '#B47AA8'],
};
function cloudBody(g, W, theme) {
  const [main, mid, low] = CLOUD[theme] || CLOUD.wolken, r = rand(W * 13 + 1);
  const puffs = [];
  for (let x = 6; x < W - 2; x += 9) puffs.push([Math.min(W - 6, x), 6 + r() * 4, 6 + r() * 3]);
  puffs.push([W - 6, 7, 7]);
  for (const [x, y, s] of puffs) disc(g, x, y + 3, s, low);
  for (const [x, y, s] of puffs) disc(g, x, y, s, mid);
  box(g, 2, 0, W - 4, 8, main); disc(g, 3, 4, 4, main); disc(g, W - 4, 4, 4, main);
  for (const [x, y, s] of puffs) disc(g, x - 1, y - 2, s * 0.62, main);
  box(g, 1, 0, W - 2, 2, '#FFFFFF');
}
const ROCK = [['#9C8FC0', '#6E6298', '#C4B8E0'], ['#8F96B8', '#636A90', '#B8C0DC']];
function rockBody(g, W, small, seed) {
  const [main, dark, light] = small ? ['#E8B860', '#B07A3A', '#FFE29A'] : ROCK[seed % 2], r = rand(W * 7 + seed);
  const depth = small ? 14 : 18, pts = [[0, 0], [W, 0], [W - 1, 6]];
  for (let x = W - 7; x > 6; x -= 9) pts.push([x, depth - 7 + r() * 9]);
  pts.push([1, 6]);
  poly(g, pts, dark);
  poly(g, pts.map(([x, y]) => [x, y * 0.66]), main);
  box(g, 0, 0, W, 2, light);
  for (let x = 6; x < W - 6; x += 13) { const y = 4 + r() * 5; ellipse(g, x + r() * 4, y, 2.5 + r() * 2, 1.8, dark); dot(g, x + 1, y + 1, light); }
  if (small) motif(g, ['..#..', '.###.', '#####', '.###.', '.#.#.'], (W >> 1) - 2, 4, '#FFFDF0');
}
// ---------- "things" up there: smooth shapes with a firm outline, like everything one deals with ----------
const things = new Map();
function thing(key, W, draw) {
  let c = things.get(key);
  if (!c) {
    if (things.size > 80) things.clear();
    c = hiCanvas(W + 2 * PADX, HH, (g) => { g.translate(PADX, PADY); draw(g); });
    things.set(key, c);
  }
  return c;
}
const show = (g, c) => g.drawImage(c, -PADX, -PADY, c.width / HR, c.height / HR);
const poly2 = (...pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const oval = (x, y, rx, ry, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); return p; };
const rr = (x, y, w, h, r = 2) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const inked = (g, p, fill, w = 1) => shape(g, p, fill, INK, w);
function star(g, x, y, r, fill, ink = null) {
  const p = new Path2D();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  p.closePath();
  shape(g, p, fill, ink, 0.7);
}
// the line one lands on: the same pale stripe on every thing
const walk = (g, x0, x1) => stroke(g, [[x0, 1], [x1, 1]], '#FFF6DC', 1.6);

const PARCELS = [['#3F9F98', '#FFD45C'], ['#8B5BD6', '#FF9FB8'], ['#3F7FD0', '#FFF6E8'], ['#2FA56A', '#FFD45C']];
function parcelBody(g, W, skin, torn) {
  const [main, band] = torn ? ['#CFC6D4', '#EEE8F0'] : PARCELS[skin % 4], mid = W / 2;
  for (const dx of [-4, 4]) inked(g, oval(mid + dx, -2.6, 4, 2.4, dx < 0 ? 0.45 : -0.45), band, 0.8);
  inked(g, rr(0, 0, W, 16, 1.6), main, 1.1);
  g.fillStyle = 'rgba(20,8,40,.22)'; g.fillRect(0.5, 11.5, W - 1, 4);
  g.fillStyle = band; g.fillRect(mid - 3, 0, 6, 16); g.fillRect(0, 6, W, 4);
  inked(g, rr(mid - 2, -2, 4, 3, 1), band, 0.7);
  walk(g, 1.5, W - 1.5);
  if (torn) {                                          // about to give way: holes and loose threads
    for (let x = 5; x < W - 5; x += 11) { dab(g, x, 4 + (x % 3), 1.6, '#3A3348'); dab(g, x + 3, 12.5, 1.2, '#3A3348'); stroke(g, [[x + 4, 16], [x + 3.4, 19 + (x % 4)]], '#CFC6D4', 0.8); }
  }
}
function sleighBody(g, W) {
  stroke(g, [[2, 21], [W + 4, 21], [W + 9, 17], [W + 6, 13]], INK, 3.6); stroke(g, [[2, 21], [W + 4, 21], [W + 9, 17], [W + 6, 13]], '#FFD45C', 1.8);
  for (let x = 8; x < W - 4; x += Math.max(16, (W - 12) / 4)) { stroke(g, [[x, 13], [x, 21]], INK, 3); stroke(g, [[x, 13], [x, 21]], '#C8922E', 1.4); }
  const body = new Path2D(); body.moveTo(0, 0); body.lineTo(W, 0); body.quadraticCurveTo(W + 3, -6, W + 8, -4); body.quadraticCurveTo(W + 11, 1, W + 6, 8); body.quadraticCurveTo(W + 2, 15, W - 6, 15);
  body.lineTo(6, 15); body.quadraticCurveTo(-5, 14, -4, 6); body.quadraticCurveTo(-4, 0, 0, 0); body.closePath();
  inked(g, body, '#D2352F', 1.1);
  g.fillStyle = 'rgba(40,0,10,.28)'; g.fillRect(0, 10.5, W - 2, 4);
  stroke(g, [[0, 1.6], [W, 1.6]], '#FFD45C', 3.2); walk(g, 1, W - 1);
  for (let x = 9; x < W - 6; x += 17) star(g, x, 8, 3.2, '#FFD45C');
}
// one reindeer in flight, L stitches long, its back at y = 0
function deer(g, L, lead, f, skin, calf = false) {
  const coat = skin % 2 ? '#A86E40' : '#BC7D45', dark = '#74492C', light = '#EBCB9C';
  const leg = (x, dx, dy) => {
    const pts = [[x, 12], [x + dx, 12 + dy], [x + dx * 1.6, 17 + dy]];
    stroke(g, pts, INK, 5); stroke(g, pts.slice(0, 2), coat, 3); stroke(g, pts.slice(1), dark, 2.4);
    dab(g, x + dx * 1.6, 17.5 + dy, 1.8, INK);
  };
  leg(10, f ? -7 : -3, f ? 5 : 8); leg(16, f ? -2 : -6, f ? 8 : 6); leg(L - 15, f ? 7 : 3, f ? 5 : 8); leg(L - 8, f ? 3 : 8, f ? 8 : 4);
  const horn = '#F4E2B8';
  if (calf) for (const x of [L + 9, L + 14]) { stroke(g, [[x, -1], [x + 1, -6]], INK, 3.4); stroke(g, [[x, -1], [x + 1, -6]], horn, 1.7); }   // only buds yet
  else for (const pts of [[[L + 9, -1], [L + 6, -8], [L + 1, -10]], [[L + 7, -6], [L + 9, -11]], [[L + 14, -1], [L + 16, -9], [L + 21, -12]], [[L + 15.6, -6], [L + 20, -6]]]) { stroke(g, pts, INK, 3.4); stroke(g, pts, horn, 1.7); }
  inked(g, poly2([L + 5, -1], [L + 1, -5], [L + 8, -3]), coat, 0.8);                    // ear
  const body = new Path2D(); body.moveTo(1, 2); body.quadraticCurveTo(2, 0, 7, 0); body.lineTo(L - 7, 0); body.quadraticCurveTo(L - 2, -2, L + 6, -3);
  body.quadraticCurveTo(L + 15, -4, L + 19, 2); body.quadraticCurveTo(L + 24, 3, L + 22, 7); body.quadraticCurveTo(L + 18, 10, L + 9, 9);
  body.quadraticCurveTo(L + 3, 16, L - 8, 16); body.lineTo(10, 16); body.quadraticCurveTo(-1, 16, -1, 8); body.lineTo(-4, 2); body.closePath();
  inked(g, body, coat, 1.1);
  stroke(g, [[11, 14.4], [L - 9, 14.4]], light, 3);
  g.fillStyle = light; g.fill(oval(L + 17.5, 6, 5, 3.2));
  dab(g, L + 11, 1.6, 2, '#FFFFFF'); dab(g, L + 11.5, 1.8, 1.3, INK);
  if (lead) { dab(g, L + 22.5, 4.4, 3.8, INK); dab(g, L + 22.5, 4.4, 2.9, '#FF2A20'); dab(g, L + 21.7, 3.5, 0.9, '#FFD8D0'); }
  else dab(g, L + 22, 4.4, 1.8, INK);
  stroke(g, [[L - 3, 2], [L + 2, 13]], INK, 3.6); stroke(g, [[L - 3, 2], [L + 2, 13]], '#D8372C', 2.2); dab(g, L + 2.6, 14, 2.2, '#FFD45C');
}
function saddle(g, x0, x1) {
  inked(g, rr(x0, 0, x1 - x0, 7, 1.6), '#D8372C', 0.8);
  stroke(g, [[x0 + 1, 6], [x1 - 1, 6]], '#FFD45C', 1.4);
  for (let x = x0 + 5; x < x1 - 3; x += 9) star(g, x, 3.6, 2.2, '#FFF6E8');
}
// A short platform is one reindeer; a long one a reindeer with a little sleigh behind it, so that
// neither gets the shape of a sausage dog. The pale stripe on top runs through: that is where one lands.
function deerBody(g, W, lead, f, skin, calf = false) {
  const L = Math.min(W, 46), at = W - L;
  if (at >= 12) {
    stroke(g, [[at - 6, 10], [at + 8, 11]], INK, 3.4); stroke(g, [[at - 6, 10], [at + 8, 11]], '#D8372C', 2);      // the shaft
    stroke(g, [[2, 20], [at - 3, 20], [at + 1, 16]], INK, 3.4); stroke(g, [[2, 20], [at - 3, 20], [at + 1, 16]], '#FFD45C', 1.7);
    for (const x of [6, at - 10]) if (x > 3) { stroke(g, [[x, 12], [x, 20]], INK, 3); stroke(g, [[x, 12], [x, 20]], '#C8922E', 1.4); }
    const bench = new Path2D(); bench.moveTo(0, 0); bench.lineTo(at - 2, 0); bench.quadraticCurveTo(at + 1, 14, at - 8, 15); bench.lineTo(6, 15); bench.quadraticCurveTo(-4, 13, 0, 0); bench.closePath();
    inked(g, bench, '#D2352F', 1.1);
    stroke(g, [[0, 1.6], [at - 2, 1.6]], '#FFD45C', 3);
    for (let x = 8; x < at - 7; x += 14) star(g, x, 8, 3, '#FFD45C');
  }
  g.save(); g.translate(at, 0); deer(g, L, lead, f, skin, calf); saddle(g, Math.max(5, R(L * 0.14)), L - Math.max(7, R(L * 0.2))); g.restore();
  walk(g, 1, W - 3);
}
const BIRD = [['#5A8FD8', '#3A66A8', '#B4D4F8'], ['#D8584A', '#9E3A34', '#F8B4A4'], ['#4FA870', '#2F7650', '#B8ECC8']];
// a big bird seen from the side, its broad back is the step; the wing beats below it
function birdBody(g, W, up, skin) {
  const [main, dark, light] = BIRD[skin % 3];
  for (const x of [W * 0.62, W * 0.74]) { stroke(g, [[x, 11], [x + 1, 17]], INK, 3); stroke(g, [[x, 11], [x + 1, 17]], '#FFB030', 1.5); }
  inked(g, poly2([4, 1], [-13, -4], [-9, 3], [-14, 8], [5, 10]), dark, 1);
  const body = new Path2D(); body.moveTo(0, 3); body.quadraticCurveTo(1, 0, 6, 0); body.lineTo(W - 4, 0); body.quadraticCurveTo(W + 2, -7, W + 8, -3); body.quadraticCurveTo(W + 12, 3, W + 6, 8);
  body.quadraticCurveTo(W - 2, 14, W - 12, 13); body.lineTo(10, 13); body.quadraticCurveTo(0, 12, 0, 3); body.closePath();
  inked(g, body, main, 1.1);
  stroke(g, [[12, 11.4], [W - 12, 11.4]], light, 2.6);
  inked(g, poly2([W + 9, -2], [W + 18, 1.4], [W + 9, 4]), '#FFB030', 0.8);
  dab(g, W + 4, -0.6, 2.1, '#FFFFFF'); dab(g, W + 4.5, -0.4, 1.3, INK);
  walk(g, 2, W - 4);
  const m = W * 0.46, h = up ? 10 : 18;
  const wing = new Path2D(); wing.moveTo(m - 13, 4); wing.lineTo(m + 11, 4); wing.quadraticCurveTo(m + 4, 4 + h * 0.8, m - 16, 3 + h); wing.quadraticCurveTo(m - 14, 4 + h * 0.4, m - 13, 4); wing.closePath();
  inked(g, wing, dark, 1);
  for (let i = 0; i < 3; i++) stroke(g, [[m - 8 + i * 5, 6], [m - 12 + i * 3, 2 + h * 0.85]], light, 1);
}
// a basket under a balloon of wound wool
function liftBody(g, W) {
  inked(g, rr(0, 0, W, 16, 3), '#C4883F', 1.1);
  for (let y = 6; y < 14; y += 3.5) for (let x = 2 + (y % 7 ? 3 : 0); x < W - 5; x += 7) stroke(g, [[x, y], [x + 3, y]], '#8A5528', 1.8);
  inked(g, rr(-1.5, -0.2, W + 3, 4.4, 2), '#F0C478', 0.8);
  walk(g, 1, W - 1);
}
// small enough to stay in the picture; a long basket gets one at each end, so that the middle stays free
const balloon = () => thing('balloon', 26, (g) => {
  const rx = 13, ry = 14, ball = oval(rx, 6, rx, ry);
  inked(g, ball, '#E0504A', 1.1);
  g.save(); g.clip(ball);
  for (let i = -2; i <= 2; i++) { const p = new Path2D(); p.moveTo(-2, 6 + i * 6 + 3); p.quadraticCurveTo(rx, 6 + i * 6 - 7, 2 * rx + 2, 6 + i * 6 + 2); g.strokeStyle = i % 2 ? '#FF8A7A' : '#FFC8A8'; g.lineWidth = 1.8; g.stroke(p); }
  g.restore();
  g.fillStyle = '#FFE8E0'; g.fill(oval(rx * 0.55, -1, 3, 2, -0.5));
  inked(g, poly2([rx - 4, 19.5], [rx + 4, 19.5], [rx, 24]), '#FFD45C', 0.8);
});
function stepBody(g, W) {
  inked(g, rr(0, 0, W, 10, 2.4), '#FFC83D', 1.1);
  g.fillStyle = '#C8802A'; g.fillRect(1, 7, W - 2, 2.4);
  for (let x = 6; x < W - 4; x += 10) star(g, x, 5, 2.4, '#FFF6D0');
  walk(g, 1.5, W - 1.5);
}
// a warm glow under a thing that leads up or down
function glow(g, W, y) {
  const base = g.globalAlpha;
  for (const [grow, a] of [[9, 0.14], [4.5, 0.22]]) { g.globalAlpha = base * a; g.fillStyle = '#FFD45C'; g.fill(oval(W / 2, y, W / 2 + grow, 6 + grow)); }
  g.globalAlpha = base;
}

// chevrons pointing down, in the same hand as those of the trampoline: this one gives way
function downMarks(g, W) {
  for (let x = W < 60 ? W >> 1 : 18; x < W - 8; x += 34) {
    for (const d of [0, 5]) for (const [dy, c, th] of [[1, '#2A3A6A', 2], [0, '#6FD0FF', 1]]) { line(g, x - 4, 4 + d + dy, x, 8 + d + dy, c, th); line(g, x, 8 + d + dy, x + 4, 4 + d + dy, c, th); }
  }
}

function ribbon(g, p, world, now, unit, theme) {
  const W = Math.max(4, R(p.w / unit)), at = (x) => R((surfaceY(p, p.x + x * unit) - p.y) / unit);
  const lit = p.lit === undefined ? -1 : (p.lit - p.x) / unit;
  const warm = theme === 'polar' || !theme;
  for (let x = -1; x <= W; x++) {
    const on = x <= lit, y = at(Math.max(0, Math.min(W - 1, x)));
    if (x === -1 || x === W) { box(g, x, y, 1, 8, INK); continue; }
    const k = ((x + (on ? Math.floor(now * 14) : 0)) >> 3) % 3;
    if (on && warm) { box(g, x, y - 5 - ((x >> 1) % 3), 1, 3, ['#5FFFC0', '#8FE8FF', '#D8A8FF'][k]); }
    box(g, x, y - 1, 1, 1, INK); box(g, x, y, 1, 2, on ? '#FFFFFF' : '#F4FFF8');
    box(g, x, y + 2, 1, 4, on ? ['#46F0A8', '#4FD8F0', '#C090FF'][k] : ['#2C8C8A', '#31709C', '#6A55A8'][k]);
    box(g, x, y + 6, 1, 2, on ? '#1FA87A' : '#1C4468'); box(g, x, y + 8, 1, 1, INK);
    if (x % 6 === 3) box(g, x, y + 9, 1, 2 + (x % 4) + R(Math.sin(now * 3 + x) * 1), on ? '#8FFFD0' : '#3A7AA0');
  }
}

// -> true if the platform is one of the sky lane's own; bounce and crumbling ones are the usual ones.
export function drawSkyPlatform(g, p, world, now, unit, theme) {
  if (p.state === 'gone') return true;
  const look = p.look || 'cloud', W = Math.max(4, R(p.w / unit));
  if (p.kind === 'bounce' || (p.kind === 'cap' && !p.tip)) return false;
  if (look === 'ribbon') { ribbon(g, p, world, now, unit, theme); return true; }
  const skin = p.skin || 0;
  let img, dy = 0;
  if (look === 'rentier') {
    const lead = !world.platforms.some((q) => q.look === 'rentier' && q.x > p.x);
    const f = Math.floor(now * 6 + p.id) % 2;
    img = thing(`deer|${W}|${lead}|${f}|${skin % 2}`, W, (on) => deerBody(on, W, lead, f, skin));
  } else if (look === 'sleigh') img = thing(`sleigh|${W}`, W, (on) => sleighBody(on, W));
  else if (look === 'moon' || look === 'star-rock') img = cached(`${look}|${W}|${skin % 2}`, W, (on) => rockBody(on, W, look === 'star-rock', skin));
  else if (look === 'parcel') {
    const torn = !!p.tip;
    img = thing(`parcel|${W}|${skin}|${torn}`, W, (on) => parcelBody(on, W, skin, torn));
  } else {
    const kind = p.sink ? 'sink' : 'cloud';
    img = cached(`${kind}|${theme}|${W}`, W, (on) => { cloudBody(on, W, theme); if (p.sink) downMarks(on, W); });
    dy = R(Math.sin(now * 1.6 + p.id) * 0.4);
  }
  if (p.tip && p.state !== 'idle') {                       // it tips over the far end
    const crack = p.crack ?? (p.state === 'falling' ? 1 : 0);
    g.save();
    g.translate(W * 0.75, 4);
    g.rotate(crack * crack * 0.5 + (p.state === 'armed' && Math.floor(now * 20) % 2 ? 0.03 : 0));
    g.translate(-W * 0.75, -4);
    show(g, img);
    g.restore();
  } else if (look === 'rentier' || look === 'sleigh' || look === 'parcel') show(g, img);
  else g.drawImage(img, -PADX, -PADY + dy);
  if (p.sinking) for (let i = 0; i < 4; i++) {             // wisps left behind above
    const x = R(W * (i + 0.5) / 4), up = mod(now * 18 + i * 7, 14);
    box(g, x, -2 - up, 1, 3, '#FFFFFF');
  }
  return true;
}

// Which of the platforms up there are smooth things (drawn on their layer) and which are knitted ground.
export const isThing = (p) => p.look === 'rentier' || p.look === 'sleigh' || p.look === 'parcel';

// The reins from one reindeer to the next one.
export function drawReins(g, platforms, unit, sx, sy) {
  const team = platforms.filter((p) => p.look === 'rentier' && p.state !== 'gone').sort((a, b) => a.x - b.x);
  for (let i = 0; i + 1 < team.length; i++) {
    const a = team[i], b = team[i + 1];
    const x0 = sx(a.x + a.w) + 4, y0 = sy(a.y) + 14, x1 = sx(b.x) + 2, y1 = sy(b.y) + 9;
    if (x1 <= x0 || x1 - x0 > 220) continue;
    const pts = [];
    for (let u = 0; u <= 1.001; u += 0.1) pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 6]);
    stroke(g, pts, INK, 3); stroke(g, pts, '#D8372C', 1.6);
    for (const k of [3, 7]) { dab(g, pts[k][0], pts[k][1] + 2, 2.2, INK); dab(g, pts[k][0], pts[k][1] + 2, 1.5, '#FFD45C'); }
  }
}

// ---------- the way up and the way down ----------
// One sign for "this way up", the same at every door: a shaft of warm light with small stars rising in it.
// (the light itself lies with the knitted things behind, so that it tints no step; the stars are smooth)
export function drawBeacon(g, stars, x, floor, now) {
  let base = g.globalAlpha;
  const tall = 200;
  for (const [w, a] of [[40, 0.12], [26, 0.14], [13, 0.18]]) { g.globalAlpha = base * a; g.fillStyle = '#FFE27A'; g.fill(poly2([x - w * 0.6, floor], [x - w * 0.3, floor - tall], [x + w * 0.9, floor - tall], [x + w * 0.6, floor])); }
  g.globalAlpha = base * 0.55; g.fillStyle = '#FFF1B0'; g.fill(oval(x, floor - 0.5, 26, 3));
  g.globalAlpha = base;
  base = stars.globalAlpha;
  for (let i = 0; i < 8; i++) {
    const u = (now * 0.3 + i / 8) % 1, sx = x + Math.sin(i * 2.7 + u * 4) * 8 + u * 8, sy = floor - 6 - u * 170;
    stars.globalAlpha = base * 0.8 * Math.min(1, (1 - u) * 2.5);                       // light, not loot: small and unframed
    star(stars, sx, sy, i % 2 ? 2 : 3.4, '#FFF8D0');
  }
  stars.globalAlpha = base;
}

export function drawStair(g, p, now, unit, down) {
  if (p.state === 'gone') return;
  const W = Math.max(4, R(p.w / unit)), look = p.look || 'step';
  if (look === 'bird') {
    glow(g, W, 8);
    const up = Math.floor(now * 5 + (p.phase || 0) * 5) % 2;
    show(g, thing(`bird|${W}|${up}|${(p.skin || 0) % 3}`, W, (on) => birdBody(on, W, up, p.skin || 0)));
  } else if (look === 'calf') {                              // a young one, short legs and all
    glow(g, W, 8);
    const f = Math.floor(now * 6 + (p.phase || 0) * 3) % 2;
    show(g, thing(`calf|${W}|${f}`, W, (on) => deerBody(on, W, false, f, 1, true)));
  } else if (look === 'lift') {
    glow(g, W, 16);
    const bob = Math.sin(now * 2) * 1.2, at = W < 56 ? [W / 2] : [10, W - 10], cy = -28 + bob, b = balloon();
    for (const cx of at) {
      for (const [x0, x1] of [[cx - 9, cx - 8], [cx + 9, cx + 8]]) { stroke(g, [[Math.max(2, Math.min(W - 2, x0)), 1], [x1, cy + 8]], INK, 2.4); stroke(g, [[Math.max(2, Math.min(W - 2, x0)), 1], [x1, cy + 8]], '#F0D4A0', 1); }
      g.drawImage(b, cx - 13 - PADX, cy - 6 - PADY, b.width / HR, b.height / HR);
    }
    show(g, thing(`lift|${W}`, W, (on) => liftBody(on, W)));
    if (p.state === 'rising') for (let i = 0; i < 3; i++) { const x = (W * (i + 1)) / 4, y = 19 + mod(now * 30 + i * 5, 14); stroke(g, [[x, y], [x, y + 4]], '#FFF1B0', 1); }
  } else {
    glow(g, W, 7);
    show(g, thing(`stair|${W}`, W, (on) => stepBody(on, W)));
  }
  if (!down) return;
  // the way down: little arrows of light that run downwards
  const beat = Math.floor(now * 5) % 3, cx = W / 2;
  for (let i = 0; i < 3; i++) {
    const y = -24 + i * 7, pts = [[cx - 5, y - 2.5], [cx, y + 1], [cx + 5, y - 2.5]];
    stroke(g, pts, '#3A2448', 3.6); stroke(g, pts, i === beat ? '#FFFFFF' : '#FFD45C', 1.8);
  }
}
