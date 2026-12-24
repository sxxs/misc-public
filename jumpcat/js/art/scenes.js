// Calendar pocket, title jumper, finale in the living room, and the toy mouse.
import { T } from '../shared/texts.js';
import { makeCat } from '../shared/fixture.js';
import { Y, chapterYarn, box, dot, poly, disc, ellipse, line, motif, rand, MOTIFS } from './yarn.js';
import { text, textWidth } from './sprite.js';
import { drawSky, drawFront } from './sky.js';
import { drawParallax } from './backdrop.js';

const POCKET = ['#A92F35', '#1F6B4F', '#4C6FB0', '#6B3458', '#2A7F86', '#6E6478'];

// The door: a big pocket sewn on, 150 x 190 u. g's origin is its bottom centre; open 0..1.
export function drawPocket(g, door, open, unit, ch) {
  const W = Math.round(150 / unit), H = Math.round(190 / unit), x = -(W >> 1), y = -H;
  const col = POCKET[(ch - 1) % 6];
  const stitched = (x0, y0, w, h, c) => {
    for (let i = x0; i < x0 + w; i += 4) { box(g, i, y0, 2, 1, c); box(g, i, y0 + h - 1, 2, 1, c); }
    for (let j = y0; j < y0 + h; j += 4) { box(g, x0, j, 1, 2, c); box(g, x0 + w - 1, j, 1, 2, c); }
  };
  box(g, x, y, W, H - 3, col); box(g, x + 2, -3, W - 4, 2, col); box(g, x + 5, -1, W - 10, 1, col);
  stitched(x + 2, y + 2, W - 4, H - 7, Y.cream);
  if (open > 0) {                                   // the inside of the calendar door: warm light
    const w = Math.round((W - 10) * Math.min(1, open)), h = H - 18;
    box(g, -(w >> 1), y + 13, w, h, '#2A1A30');
    box(g, -(w >> 1) + 2, y + 15, Math.max(0, w - 4), h - 4, '#FFCE66');
    box(g, -(w >> 1) + 4, y + 17, Math.max(0, w - 8), h - 8, '#FFE9A8');
  } else {
    motif(g, MOTIFS.flake, x + 5, -16, '#FFFFFF66'); motif(g, MOTIFS.flake, x + W - 14, -16, '#FFFFFF66');
  }
  // number on a label
  const n = String(door), sc = n.length > 2 ? 3 : 4, lw = textWidth(n, sc) + 8;
  box(g, -(lw >> 1), y + Math.round(H * 0.4), lw, 5 * sc + 8, Y.cream);
  stitched(-(lw >> 1) + 1, y + Math.round(H * 0.4) + 1, lw - 2, 5 * sc + 6, col);
  text(g, n, 0, y + Math.round(H * 0.4) + 5 * sc + 4, col, { scale: sc });
  // flap with a button; it folds up when she arrives
  const fold = Math.min(1, open * 1.6), fh = Math.round(15 * (1 - 2 * fold));
  const top = y - 1;
  if (fh >= 0) {
    for (let j = 0; j < fh; j++) { const inset = j < 8 ? 0 : (j - 7) * 3; box(g, x - 1 + inset, top + j, W + 2 - 2 * inset, 1, j % 4 === 3 ? '#00000033' : col); box(g, x - 1 + inset, top + j, W + 2 - 2 * inset, 1, j === 1 ? Y.cream : 'rgba(0,0,0,.18)'); }
  } else {
    for (let j = 0; j < -fh; j++) { const inset = j < 8 ? 0 : (j - 7) * 3; box(g, x - 1 + inset, top - 1 - j, W + 2 - 2 * inset, 1, j % 4 === 3 ? Y.cream : col); }
  }
  const by = fold > 0 ? top + 11 - Math.round(open * 30 - open * open * 36) : top + 11;   // the button pops
  const bx = fold > 0 ? Math.round(open * 14) : 0;
  disc(g, bx, by, 4, Y.gold); dot(g, bx - 1, by - 1, Y.brownDark); dot(g, bx + 1, by + 1, Y.brownDark); dot(g, bx + 1, by - 1, Y.brownDark); dot(g, bx - 1, by + 1, Y.brownDark);
}

// ---------- title ----------
const TROPHY = {
  detlef: ['......cc', '....cccc', '..ccccc.', 'ccccc...', 'cc......'],                    // carrot
  gans: ['......ww', '....wwww', '...wwww.', '..wwww..', '.www....', '.w......', 'w.......'], // feather
  nuss: ['wwwwww', 'wwwwww', 'wwwwww', '.wwww.', '.w..w.', '.w..w.'],                    // tooth
  saugi: ['..cc..', '.cccc.', 'gggggg', 'gggggg', 'gwwwwg', 'gggggg'],                   // dust bag
  baum: ['...y....', '..yy....', 'yyyy.yyy', '.yyy.yy.', '..yy.y..', '.yy..yy.', '.y....y.'], // broken star
};
const TROPHY_PAL = {
  detlef: { c: Y.orange }, gans: { w: Y.cream }, nuss: { w: Y.white }, saugi: { c: '#7A6A5A', g: '#B8AE9E', w: Y.cream }, baum: { y: '#D8D0C0' },
};
const BAUBLE = ['#E5504C', '#FFC83D', '#6FB8E8', '#F6EEDD', '#C87AD0', '#6FD0A0'];

function firShape(g, cx, base, h, angle = 0, pivotX = cx) {
  const rot = (x, y) => {
    const c = Math.cos(angle), s = Math.sin(angle), dx = x - pivotX, dy = y - base;
    return [pivotX + dx * c - dy * s, base + dx * s + dy * c];
  };
  poly(g, [rot(cx - 4, base), rot(cx + 4, base), rot(cx + 4, base - 9), rot(cx - 4, base - 9)], '#6E4428');
  const tiers = 5, th = h - 8;
  for (let i = tiers - 1; i >= 0; i--) {
    const top = base - h + (i * th) / 6.2, bottom = top + th * 0.33, w = h * (0.1 + i * 0.07);
    poly(g, [rot(cx, top), rot(cx + w, bottom), rot(cx + w * 0.5, bottom - 2), rot(cx, bottom + 2), rot(cx - w * 0.5, bottom - 2), rot(cx - w, bottom)], i % 2 ? '#1F6B4F' : '#26805C');
    poly(g, [rot(cx, top), rot(cx + w, bottom), rot(cx + 1, bottom - 3)], i % 2 ? '#175240' : '#1F6B4F');
  }
  return rot;
}
// 24 places, filled from the bottom, in rows of 1 2 3 4 4 5 5 from the top
function places(cx, base, h) {
  const out = [];
  [1, 2, 3, 4, 4, 5, 5].forEach((n, row) => {
    const y = base - h + 10 + ((h - 24) * row) / 6, w = h * (0.03 + row * 0.052);
    for (let i = 0; i < n; i++) out.push([cx + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * w), y + (i % 2)]);
  });
  return out.reverse();
}
function bauble(g, x, y, i, on) {
  if (!on) { dot(g, x, y, '#0E3A2C'); dot(g, x, y - 1, '#0E3A2C'); return; }
  x = Math.round(x); y = Math.round(y);
  box(g, x - 1, y - 1, 3, 3, BAUBLE[i % 6]); dot(g, x - 1, y - 1, Y.white); dot(g, x, y - 2, Y.gold);
}

// chunky 5 x 7 letters for the title
const BIG = {
  W: ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  N: ['X...X', 'XX..X', 'XX..X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  C: ['.XXXX', 'X....', 'X....', 'X....', 'X....', 'X....', '.XXXX'],
  T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  Z: ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
  '-': ['...', '...', '...', 'XXX', '...', '...', '...'],
};
const bigWidth = (str) => [...str].reduce((w, ch) => w + (BIG[ch] ? BIG[ch][0].length + 1 : 4), -1);
function bigWord(g, str, x, y, scale, col, shadow) {       // x, y = bottom centre
  let cx = Math.round(x - (bigWidth(str) * scale) / 2);
  const top = y - 7 * scale;
  for (const ch of str) {
    const rows = BIG[ch];
    if (rows) {
      const rim = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2], [1, 2]];
      for (const [dx, dy, c] of [...rim.map(([a, b]) => [a, b, '#140E1E']), [1, 1, shadow], [-1, 1, shadow], [0, 0, col]]) {
        rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') box(g, cx + i * scale + dx, top + j * scale + dy, scale, scale, c); });
      }
    }
    cx += (rows ? rows[0].length + 1 : 4) * scale;
  }
}
function smallLine(g, str, x, y, scale, col) {
  for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 2]]) text(g, str, x + dx, y + dy, '#140E1E', { scale });
  text(g, str, x, y, col, { scale });
}

// Where the art may go: the shell's buttons sit at the bottom (portrait) or on the right (short landscape).
function stageArea(env) {
  const { view, unit, cols, rows, wing, stage } = env;
  const perSt = view.scale * unit, { w: cw, h: ch } = view.css;
  const side = cw > ch && ch <= 620;
  if (side) return { x0: wing, w: Math.round(stage * 0.54), top: env.hud + 2, h: rows - env.hud - 12, cols, rows };
  const panel = Math.min(ch * 0.54, 330);
  // roomy landscape screens: letters and cat on the left, a big fir on the right, the panel below
  return { x0: wing, w: stage, top: env.hud + 2, h: Math.max(96, Math.floor((ch - panel) / perSt) - env.hud), cols, rows, wide: cw > ch };
}

export function drawTitleScene(G, env, state) {
  const { t, cols, rows, unit } = env;
  const A = stageArea(env);
  const cx = A.x0 + Math.round(A.w * (A.wide ? 0.34 : 0.5));
  const colW = A.wide ? Math.round(A.w * 0.62) : A.w;
  const b = G.back, g = G.world, a = G.actor;
  const floor = A.top + A.h;
  // jumper front: deep blue with a fair-isle border and a ribbed hem
  const hemBack = () => {
    const hem = floor + 3;
    box(b, 0, hem, cols, rows - hem, '#8E2A33');
    for (let x = 2; x < cols; x += 4) { box(b, x, hem + 2, 2, 1, Y.cream); box(b, x, hem + 20, 2, 1, Y.cream); }
    for (let x = 4; x < cols; x += 24) motif(b, (x / 24 | 0) % 5 === 3 ? MOTIFS.catsit : MOTIFS.reindeer, x, hem + 5, Y.cream);
    box(b, 0, hem + 24, cols, rows - hem - 24, '#1F5446');
    for (let x = 0; x < cols; x += 6) box(b, x, hem + 25, 3, rows, '#153C34');
  };

  // chain-stitched letters
  const words = T.title.toUpperCase().split('-');
  const line1 = words[0] + '-', line2 = words[1] || '';
  let s = Math.max(1, Math.min(A.wide ? 2 : 3, Math.floor((colW - 6) / bigWidth(line1))));
  // on short screens the letters give way, so that the fir stays large
  const under = (n) => A.h - (A.h > 130 ? 8 : 2) - 7 * n - 7 * (n < 3 ? n + 1 : n) - 5 - (textWidth(T.subtitle, 2) < colW - 6 && A.h > 150 ? 2 : 1) * 5 - 9;
  while (!A.wide && s > 1 && under(s) < Math.min(92, A.h * 0.52)) s--;
  const s2 = s < 3 ? s + 1 : s;
  let y = A.top + (A.h > 130 ? 8 : 2) + 7 * s;
  bigWord(g, line1, cx, y, s, Y.cream, '#8E2A33');
  y += 7 * s2 + 5;
  bigWord(g, line2, cx, y, s2, Y.gold, '#8E2A33');
  const ss = textWidth(T.subtitle, 2) < colW - 6 && A.h > 150 ? 2 : 1;
  y += 5 * ss + 6;
  smallLine(g, T.subtitle, cx, y, ss, Y.iceLight);
  y += 3;

  // the sky comes last: the moon keeps clear of the letters
  const moon = A.wide ? [A.x0 + A.w - 20, A.top + 22] : [A.x0 + 18, Math.min(floor - 46, y + 20)];
  drawSky(b, { ch: 4, cols, rows, H: floor + 30, t, scroll: 0, hud: env.hud, storm: false, grey: false, polar: false, bare: true, moon });
  drawParallax(b, 1, { x: t * 8, y: -(floor - rows * 0.68) * unit }, { ground: rows * 0.68 * unit }, unit, cols, rows, t, {});
  hemBack();

  // the tree with its 24 places
  // the fir takes the right side, the cat keeps the left: neither hides the other
  const h = A.wide ? Math.max(48, Math.min(190, floor - A.top - 12, Math.round(A.w * 0.46)))
    : Math.max(36, Math.min(150, floor - y - 4, Math.round((A.w - 46) / 0.77)));
  const half = Math.round(h * 0.385);
  const tx = A.wide ? A.x0 + Math.round(A.w * 0.78) : Math.min(A.x0 + A.w - half - 1, Math.max(A.x0 + 44 + half, cx + Math.round(h * 0.2)));
  firShape(g, tx, floor, h);
  motif(g, ['...y...', '..yyy..', 'yyywyyy', '.yyyyy.', '.yy.yy.', 'y.....y'], tx - 3, floor - h - 4, Y.gold, { w: Y.goldLight });
  const orn = state.ornaments || [];
  places(tx, floor, h).forEach(([x, py], i) => bauble(g, x, py, i, !!orn[i]));
  // trophies lie under the tree
  Object.keys(TROPHY).forEach((id, i) => {
    const grade = (state.trophies || {})[id] || 0;
    const x = Math.round(tx + h * 0.3 + 4 + (i % 3) * 10), yy = floor - 8 - (i > 2 ? 9 : 0);
    if (!grade) return;
    const pal = grade === 2 ? Object.fromEntries(Object.keys(TROPHY_PAL[id]).map((key, j) => [key, j ? Y.goldLight : Y.gold])) : TROPHY_PAL[id];
    motif(g, TROPHY[id], x, yy, Y.cream, pal);
  });

  // the cat sits in front, on a strip of snow
  const catX = A.wide ? cx - 10 : Math.max(A.x0 + 20, tx - half - 24);
  ellipse(g, catX + 2, floor + 1, 18, 3, Y.snow);
  a.setTransform(1, 0, 0, 1, catX, floor - 1);
  const cat = makeCat({ vx: 0 });
  env.drawCat(a, cat, { weather: 'klar', chapter: 1, cat, door: 1, speed: 0, boss: null, time: t, phase: 'run', cardT: 0 }, t, { unit, now: t, reduced: env.reduced });
  a.setTransform(1, 0, 0, 1, 0, 0);
  // a ball of wool she has not finished
  const bx = catX + 17;
  disc(a, bx, floor - 4, 4, '#C8452F'); line(a, bx - 3, floor - 5, bx + 2, floor - 8, '#E5705A'); line(a, bx - 3, floor - 2, bx + 3, floor - 5, '#8E2A33'); line(a, bx + 3, floor - 2, bx + 14, floor, '#C8452F');
  drawFront(G.front, { cols, rows, t, scroll: 0, weather: 'schnee', ch: 1, reduced: env.reduced });
}

// ---------- finale ----------
export function drawFinaleScene(G, env, t, state) {
  const { cols, rows, unit, wing, stage } = env;
  const b = G.back, g = G.world, a = G.actor;
  const portrait = rows > cols;
  const floor = Math.round(rows * (portrait ? 0.56 : 0.74));
  const c = chapterYarn(5);
  box(b, 0, 0, cols, rows, c.sky[2]);
  drawParallax(b, 5, { x: 90, y: 0 }, { ground: (floor - 6) * unit }, unit, cols, rows, t, { door: 24, weather: 'schnee' });
  box(g, 0, floor, cols, rows - floor, '#6E4428');
  for (let y = floor; y < rows; y += 7) { box(g, 0, y, cols, 1, '#59331F'); for (let x = ((y / 7) % 2) * 17; x < cols; x += 34) box(g, x, y, 1, 7, '#59331F'); }
  // rug
  ellipse(g, wing + stage * 0.55, floor + 9, stage * 0.42, 9, '#A92F35'); ellipse(g, wing + stage * 0.55, floor + 9, stage * 0.36, 6.5, Y.cream); ellipse(g, wing + stage * 0.55, floor + 9, stage * 0.32, 5, '#2E7D55');

  const tx = wing + Math.round(stage * 0.62);
  const h = Math.round(Math.min(105, floor * 0.7, stage * 0.6));
  const fall = Math.max(0, Math.min(1, (t - 1.0) / 2.4));
  const bounce = t > 3.4 ? Math.max(0, Math.sin((t - 3.4) * 9)) * Math.max(0, 1 - (t - 3.4) * 1.6) * 0.09 : 0;
  const angle = -(fall * fall * (Math.PI / 2 - 0.12) - bounce) + (t < 1 ? Math.sin(t * 9) * 0.02 : 0);
  const rot = firShape(g, tx, floor + 2, h, angle, tx - 4);
  places(tx, floor + 2, h).forEach(([x, y], i) => {
    const p = rot(x, y);
    if (t < 3.4 || i % 3 === 0) bauble(g, p[0], p[1], i, true);
    else {                                          // the rest roll across the floor
      const r = rand(i + 3), dt = t - 3.4;
      const vx = (r() - 0.65) * 30, rx = p[0] + vx * Math.min(dt, 2), jump = Math.abs(Math.sin(dt * 6)) * Math.max(0, 1 - dt) * 14;
      bauble(g, Math.max(wing + 4, Math.min(wing + stage - 4, rx)), floor + 4 + (i % 4) * 2 - jump, i, true);
    }
  });
  const star = rot(tx, floor + 2 - h - 2);
  motif(g, ['...y...', '..yyy..', 'yyywyyy', '.yyyyy.', '.yy.yy.', 'y.....y'], star[0] - 3, star[1] - 3, Y.gold, { w: Y.goldLight });
  if (t > 3.4 && t < 4.4) for (let i = 0; i < 18; i++) { const r = rand(i); dot(g, tx + h * r() * 1.1, floor - 2 - (t - 3.4) * 20 * r(), '#2E8B5F'); }

  // the present, and the box it came in
  const boxX = wing + Math.round(stage * 0.82), inBox = t > 6.2;
  const gx = boxX - 20;
  box(g, gx - 7, floor - 2, 13, 12, '#4C6FB0'); box(g, gx - 2, floor - 2, 3, 12, Y.gold); box(g, gx - 7, floor + 2, 13, 2, Y.gold); motif(g, ['.g.g.', 'ggggg', '..g..'], gx - 3, floor - 5, Y.gold);
  const catT = Math.max(0, Math.min(1, (t - 4) / 2.2));
  const cat = makeCat({ box: false, state: inBox ? 'run' : catT > 0 ? 'run' : 'run', vx: inBox ? 0 : 120, x: catT * 200 });
  const world = { weather: 'klar', chapter: 5, cat, door: 24, speed: inBox ? 0 : 120, boss: null, time: t, phase: 'finale', cardT: 0 };
  const catX = Math.round(wing - 14 + (boxX - wing + 14) * catT);
  const hop = catT > 0.75 ? Math.sin(Math.min(1, (catT - 0.75) / 0.25) * Math.PI) * 14 : 0;
  a.setTransform(1, 0, 0, 1, catX, Math.round(floor + 6 - hop - (inBox ? 3 : 0)));
  env.drawCat(a, cat, world, t, { unit, now: t, reduced: env.reduced });
  a.setTransform(1, 0, 0, 1, 0, 0);
  // box front (in front of the cat)
  box(a, boxX - 16, floor, 32, 12, '#C39460'); box(a, boxX - 16, floor, 32, 1, '#E3BC86'); box(a, boxX + 12, floor + 1, 3, 10, '#A67A4C');
  box(a, boxX - 21, floor - 2, 7, 2, '#E3BC86'); box(a, boxX + 14, floor - 2, 7, 2, '#E3BC86');
  motif(a, ['#...#', '##.##', '#####', '#.#.#', '#####'], boxX - 2, floor + 4, '#8A633D');
  if (inBox) motif(a, ['h.h..h.h', 'hhh..hhh', '.h....h.'], boxX - 4, floor - 34 - Math.round(Math.sin(t * 2) * 2), '#E58C94');
  void line; void disc; void state;
}

// ---------- toy mouse (plain 2D canvas of the score card) ----------
export function drawMouse(g, x, y) {
  const rows = [
    '......pp..........', '.....pggp.........', '....ggggggg.......', '..gggggggggg......', '.gkggggggggggg....', 'nggggggggggggg...t', '.ggggggggggggg..t.', '..gwwwwwwwwwg..t..', '...p..p..p..pttt..',
  ];
  const pal = { p: '#E58C94', g: '#8C909C', k: '#1C1B28', n: '#E5707A', w: '#B9BCC6', t: '#E58C94' };
  const u = 3;
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    if (!pal[ch]) return;
    g.fillStyle = pal[ch];
    g.fillRect(x - (r.length * u) / 2 + i * u, y - rows.length * u + j * u, u, u);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(x - (r.length * u) / 2 + i * u + u / 2 - 0.5, y - rows.length * u + j * u + 1, 1, u - 1);
  }));
}
