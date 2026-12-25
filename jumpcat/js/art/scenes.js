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
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  F: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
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
// `track` = extra stitches between the letters (spaced capitals for the subtitle)
const lineWidth = (str, scale, track = 0) => textWidth(str, scale) + (str.length - 1) * track;
function smallLine(g, str, x, y, scale, col, track = 0) {
  const put = (dx, dy, c) => {
    if (!track) { text(g, str, x + dx, y + dy, c, { scale }); return; }
    let cx = Math.round(x - lineWidth(str, scale, track) / 2);
    for (const ch of str) { text(g, ch, cx + dx, y + dy, c, { scale, align: 'left' }); cx += textWidth(ch, scale) + scale + track; }
  };
  for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 2]]) put(dx, dy, '#140E1E');
  put(0, 0, col);
}

// Where the art may go, in stitches. The menu covers `panelH` CSS px at the bottom, except on short
// landscape screens (`side`), where it is a column on the right (44 % of the width, at most 380 px).
// The gear sits in the top right corner: `gearX`, `gearY` are its left and lower edge.
function stageArea(env, state) {
  const { view, unit, rows, hud } = env;
  const perSt = view.scale * unit, { w: cw, h: ch } = view.css;
  const side = cw > ch && ch <= 620, landscape = cw > ch;
  const w = Math.floor((side ? cw - Math.min(380, cw * 0.44) - 10 : cw) / perSt);
  const panel = side ? state.panelH || 0 : state.panelH || Math.min(ch * 0.54, 330);
  const floor = side && !panel ? rows - Math.max(10, Math.round(rows * 0.07)) : Math.max(100, Math.floor((ch - panel) / perSt) - 7);
  const top = hud + Math.max(3, landscape ? Math.round(rows * 0.05) : 3);
  return { x0: 0, w, top, floor, side, landscape, gearX: Math.floor((cw - 60) / perSt), gearY: hud + Math.ceil(56 / perSt) };
}

// presents under the tree: x = left edge, on the floor
function present(g, x, floor, w, h, col, ribbon) {
  box(g, x - 1, floor - h - 1, w + 2, h + 1, '#140E1E'); box(g, x, floor - h, w, h, col);
  box(g, x + (w >> 1) - 1, floor - h, 3, h, ribbon); box(g, x, floor - h + 2, w, 1, ribbon);
  motif(g, ['r.r.r', '.rrr.'], x + (w >> 1) - 2, floor - h - 3, ribbon, { r: ribbon });
}

// the title fir: snow on its tiers, a chain of small lights, the 24 places, a star that shines
function titleTree(g, state, tx, base, h, t, still) {
  const fall = Math.max(0, Math.min(1, state.treeFall || 0));
  const bounce = fall >= 1 ? 0 : Math.max(0, fall - 0.85) * Math.sin((fall - 0.85) * 42) * 0.5;
  const angle = -(fall * fall * (Math.PI / 2 - 0.12) - bounce);
  base -= Math.round(fall * fall * h * 0.3);          // lying down it needs room for its width
  const rot = firShape(g, tx, base, h, angle, tx - 4);
  const at = (x, y) => { const p = rot(x, y); return [Math.round(p[0]), Math.round(p[1])]; };
  const th = h - 8;
  for (let i = 0; i < 5; i++) {                      // snow along the tips, light chain in between
    const top = base - h + (i * th) / 6.2, bottom = top + th * 0.33, w = h * (0.1 + i * 0.07);
    for (const s of [-1, 1]) {
      for (let k = 0; k < w * 0.34; k++) { const [x, y] = at(tx + s * (w - 1 - k), bottom - 1 - (k * (bottom - top)) / w * 0.25); box(g, x, y, 2, 1 + (k < w * 0.16), '#F2F6FF'); }
    }
    for (let k = 0, n = Math.round(w / 4); k <= n; k++) {
      const u = k / n, [x, y] = at(tx - w * 0.55 + u * w * 1.1, bottom - 7 + Math.sin(u * Math.PI) * 4);
      const lit = still || (Math.floor(t * 2.5) + i + k) % 4 !== 0;
      dot(g, x, y, lit ? '#FFE9A8' : '#C9902E');
    }
  }
  const orn = state.ornaments || [];
  places(tx, base, h).forEach(([x, py], i) => { const [px, qy] = at(x, py); bauble(g, px, qy, i, !!orn[i]); });
  const [sx, sy] = at(tx, base - h - 4);
  motif(g, ['....y....', '...yyy...', '...yyy...', 'yyyywyyyy', '.yyywyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.'], sx - 4, sy - 4, Y.gold, { w: Y.goldLight });
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // rays: a good thing
    const long = !still && (Math.floor(t * 1.5) + dx + dy) & 1 ? 1 : 3;
    for (let k = 0; k < long; k++) dot(g, sx + dx * (7 + k), sy + dy * (7 + k), '#FFDF7A');
  }
}

export function drawTitleScene(G, env, state) {
  const { cols, rows, unit } = env;
  const still = !!env.reduced, t = still ? 0 : env.t;
  const A = stageArea(env, state);
  const b = G.back, g = G.world, a = G.actor;
  const floor = A.floor, cx = A.x0 + (A.w >> 1);

  // chain-stitched letters, as large as width and height allow
  const [line1, line2] = T.title.toUpperCase().split(' ');      // a small article, the name below it
  // wide desktop: letters and cat in one column, the fir beside them over the full height
  const columns = !A.side && A.landscape && A.w >= 215;
  const logoW = columns ? 150 : A.w;
  let s2 = Math.max(1, Math.min(columns ? 2 : 3, Math.floor((logoW - 6) / bigWidth(line2))));
  while (s2 > 1 && 14 * s2 + 22 > (floor - A.top) * 0.42 && !columns) s2--;
  const s = Math.max(1, s2 - 1);
  // the subtitle stays clearly narrower than the name: at most about three quarters of it
  const ss = textWidth(T.subtitle, 2) <= s2 * bigWidth(line2) * 0.8 ? 2 : 1;
  const track = ss === 1 && s2 > 2 ? 1 : 0;

  // the letters stay clear of the gear
  let top = A.top;
  if (!columns && cx + (bigWidth(line2) * s2) / 2 + 2 > A.gearX) top = Math.max(top, A.gearY + 1 - 7 * s - 5);
  const logoH = 7 * s + 7 * s2 + 5 + 5 * ss + 6;

  // she is drawn two or three times the size: 19 stitches of her to the left of her anchor, 16 to the right
  const space = floor - (top + logoH) - 3;
  const stacked = !columns && !A.side && space > 128;
  const k = stacked && A.w >= 150 && space > 140 ? 3 : 2;
  let h, tx, base, catX, lx = cx;
  if (columns) {
    h = Math.max(60, Math.min(150, floor - A.top - 18, Math.round((A.w - 166) / 0.77)));
    const gx = A.x0 + Math.max(0, Math.round((A.w - (160 + h * 0.77)) / 2));
    lx = gx + 75; catX = gx + 80; tx = gx + 158 + Math.round(h * 0.385);
    base = floor - 3;
  } else if (stacked) {                            // tall screens: the fir rises behind her on a drift
    base = floor - 16;
    h = Math.max(60, Math.min(175, base - (top + logoH) - 18, Math.round((A.w - 12) / 0.77)));
    tx = A.x0 + A.w - Math.round(h * 0.385) - 5;
    catX = A.x0 + 19 * k + 4;
  } else {                                         // side by side, the pair centred
    base = floor - 3;
    h = Math.max(44, Math.min(150, base - (top + logoH) - 18, Math.round((A.w - 80) / 0.74)));
    const pair = 78 + h * 0.74;
    catX = A.x0 + 40 + Math.max(0, Math.round((A.w - pair) / 2));
    tx = catX + 36 + Math.round(h * 0.35);
  }
  // on a tall screen the letters sit a little lower rather than leaving a hole above the roofs
  if (stacked) top += Math.max(0, Math.min(10, base - h - 18 - (top + logoH)));

  let y = top + 7 * s;
  bigWord(g, line1, lx, y, s, Y.cream, '#8E2A33');
  y += 7 * s2 + 5;
  bigWord(g, line2, lx, y, s2, Y.gold, '#8E2A33');
  y += 5 * ss + 6;
  smallLine(g, T.subtitle, lx, y, ss, Y.iceLight, track);

  // sky and village; the moon keeps clear of the letters
  drawSky(b, { ch: 4, cols, rows, H: floor + 30, t, scroll: 0, hud: env.hud, storm: false, grey: false, polar: false, bare: true, moon: A.landscape ? [columns ? cols - 14 : cols - 30, A.gearY + (columns ? 20 : 16)] : [A.x0 + 20, Math.min(floor - 66, y + 20)] });
  drawParallax(b, 1, { x: t * 5, y: -(floor - rows * 0.68) * unit }, { ground: rows * 0.68 * unit }, unit, cols, rows, t, {});
  // the snow she stands on, and the jumper's hem below (behind the menu)
  const drift = (x) => Math.round(Math.sin(x * 0.07) * 2 + Math.sin(x * 0.021 + 1) * 2);
  for (let x = 0; x < cols; x++) {
    const top = floor - 3 + drift(x);
    box(b, x, top, 1, floor + 12 - top, '#E8EFFB'); box(b, x, top + 5, 1, floor + 7 - top, x % 3 ? '#CBD8EF' : '#DCE6F6');
  }
  const hem = floor + 11;
  if (hem < rows) {
    box(b, 0, hem, cols, rows - hem, '#8E2A33');
    for (let x = 2; x < cols; x += 4) { box(b, x, hem + 2, 2, 1, Y.cream); box(b, x, hem + 20, 2, 1, Y.cream); }
    for (let x = 4; x < cols; x += 24) motif(b, (x / 24 | 0) % 5 === 3 ? MOTIFS.catsit : MOTIFS.reindeer, x, hem + 5, Y.cream);
    box(b, 0, hem + 24, cols, rows - hem - 24, '#1F5446');
    for (let x = 0; x < cols; x += 6) box(b, x, hem + 25, 3, rows, '#153C34');
  }
  if (stacked) { ellipse(b, tx, floor + 2, h * 0.5 + 12, floor - base + 4, '#D6E1F5'); ellipse(b, tx - 4, floor + 5, h * 0.46, floor - base + 3, '#E8EFFB'); }

  titleTree(g, state, tx, base + 2, h, t, still);
  // presents at the foot of the tree, and the trophies beside them
  const half = Math.round(h * 0.385);
  present(g, tx + 8, base + 5, 13, 11, '#4C6FB0', Y.gold);
  present(g, tx + 23, base + 5, 9, 7, '#A92F35', Y.cream);
  present(g, tx - 19, base + 5, 10, 8, '#2E7D55', '#E5504C');
  Object.keys(TROPHY).forEach((id, i) => {
    const grade = (state.trophies || {})[id] || 0;
    const x = Math.round(Math.min(A.x0 + A.w - 10, tx + half - 12) + (i % 2) * 9), yy = base - 13 - (i >> 1) * 9;
    if (!grade) return;
    const pal = grade === 2 ? Object.fromEntries(Object.keys(TROPHY_PAL[id]).map((key, j) => [key, j ? Y.goldLight : Y.gold])) : TROPHY_PAL[id];
    motif(g, TROPHY[id], x, yy, Y.cream, pal);
  });

  // the cat, large; once the tree is down she washes her paw and was never there
  ellipse(g, catX - k, floor + 1, 17 * k, 3, '#B9C8E6');
  const cat = makeCat({ vx: 0, state: (state.treeFall || 0) > 0.55 ? 'scene' : 'run', mood: (state.treeFall || 0) > 0.55 ? 'smug' : 'normal' });
  a.setTransform(k, 0, 0, k, catX, floor - 1);
  env.drawCat(a, cat, { weather: 'klar', chapter: 1, cat, door: 1, speed: 0, boss: null, time: env.t, phase: 'run', cardT: 0 }, env.t, { unit, now: env.t, reduced: env.reduced });
  a.setTransform(1, 0, 0, 1, 0, 0);
  // a ball of wool she has not finished
  const bx = catX + 19 * k;
  ellipse(a, bx, floor - 3, 6, 6, '#140E1E'); disc(a, bx, floor - 3, 5, '#C8452F');
  line(a, bx - 4, floor - 4, bx + 2, floor - 8, '#E5705A'); line(a, bx - 4, floor, bx + 4, floor - 5, '#8E2A33'); line(a, bx - 1, floor + 2, bx + 4, floor - 1, '#E5705A');
  line(a, bx + 4, floor + 1, bx + 18, floor + 3, '#C8452F');
  drawFront(G.front, { cols, rows, t, scroll: 0, weather: 'schnee', ch: 1, reduced: env.reduced });
}

// ---------- link preview (1200 x 630) ----------
// Logo above, the fir on the left, the cat in mid-jump, Detlef on the right. About 240 x 126 stitches.
export function drawCover(G, env, boss) {
  const { cols, rows, unit } = env;
  const b = G.back, a = G.actor;
  const floor = rows - 14, cx = cols >> 1;
  drawSky(b, { ch: 4, cols, rows, H: floor + 30, t: 3, scroll: 0, hud: 0, storm: false, grey: false, polar: false, bare: true, moon: [cols - 20, 20] });
  drawParallax(b, 1, { x: 60, y: -(floor - rows * 0.68) * unit }, { ground: rows * 0.68 * unit }, unit, cols, rows, 3, {});
  box(b, 0, floor - 2, cols, rows, '#E8EFFB');
  for (let x = 0; x < cols; x++) box(b, x, floor + 3 + Math.round(Math.sin(x * 0.07) * 2), 1, rows, x % 3 ? '#CBD8EF' : '#DCE6F6');
  titleTree(G.world, { ornaments: Array(24).fill(true) }, 36, floor + 3, 78, 0.2, true);
  present(G.world, 46, floor + 7, 13, 11, '#4C6FB0', Y.gold); present(G.world, 16, floor + 6, 10, 8, '#A92F35', Y.cream);

  bigWord(G.world, 'DIE', cx, 3 + 14, 2, Y.cream, '#8E2A33');
  bigWord(G.world, 'LAUFKATZE', cx, 3 + 14 + 26, 3, Y.gold, '#8E2A33');
  smallLine(G.world, T.subtitle, cx, 3 + 14 + 26 + 7, 1, Y.iceLight, 1);

  const cat = makeCat({ grounded: false, vy: -300, vx: 300, jumps: 1, jumpT: 1 });
  a.setTransform(2, 0, 0, 2, cx - 4, floor - 8);
  env.drawCat(a, cat, { weather: 'klar', chapter: 1, cat, door: 1, speed: 0, boss: null, time: 1, phase: 'run', cardT: 0 }, 1, { unit, now: 1, reduced: true });
  a.setTransform(1, 0, 0, 1, 0, 0);
  for (const [dx, dy] of [[-46, -4], [-52, -12], [-44, -20]]) line(a, cx + dx, floor + dy, cx + dx + 10, floor + dy, Y.cream);
  env.drawBoss(a, boss, cols - 46, floor + 2);
  drawFront(G.front, { cols, rows, t: 3, scroll: 0, weather: 'schnee', ch: 1, reduced: false });
}

// ---------- finale ----------
export function drawFinaleScene(G, env, t, state) {
  const { cols, rows, unit, view } = env;
  const b = G.back, g = G.world, a = G.actor;
  // Short landscape screens: the panel is a column on the right (44 %, at most 380 px), the room is
  // what is left of it. Otherwise the panel covers the lower part and the floor lies higher.
  const { w: cw, h: ch } = view.css, side = cw > ch && ch <= 620;
  const wing = side ? 0 : env.wing;
  const stage = side ? Math.floor((cw - Math.min(380, cw * 0.44) - 12) / (view.scale * unit)) : env.stage;
  // `panelH` = CSS px the panel covers at the bottom: the rug, the box and she stay above it
  const free = !side && state.panelH > 0 ? Math.floor((ch - state.panelH) / (view.scale * unit)) - 14 : 1e5;
  const floor = Math.max(62, Math.min(free, Math.round(rows * (side ? 0.78 : cw > ch ? 0.52 : 0.56))));
  const c = chapterYarn(5);
  box(b, 0, 0, cols, rows, c.sky[2]);
  drawParallax(b, 5, { x: 90, y: 0 }, { ground: (floor - 6) * unit }, unit, cols, rows, env.reduced ? 0 : t, { door: 24, weather: 'schnee' });
  box(g, 0, floor, cols, rows - floor, '#6E4428');
  for (let y = floor; y < rows; y += 7) { box(g, 0, y, cols, 1, '#59331F'); for (let x = ((y / 7) % 2) * 17; x < cols; x += 34) box(g, x, y, 1, 7, '#59331F'); }
  // rug
  ellipse(g, wing + stage * 0.55, floor + 9, stage * 0.42, 9, '#A92F35'); ellipse(g, wing + stage * 0.55, floor + 9, stage * 0.36, 6.5, Y.cream); ellipse(g, wing + stage * 0.55, floor + 9, stage * 0.32, 5, '#2E7D55');

  const tx = wing + Math.round(stage * 0.62);
  const h = Math.round(Math.min(105, floor * (side ? 0.7 : 0.75), floor - env.hud - 10, stage * 0.6));
  const fall = Math.max(0, Math.min(1, (t - 1.0) / 2.4));
  const bounce = t > 3.4 ? Math.max(0, Math.sin((t - 3.4) * 9)) * Math.max(0, 1 - (t - 3.4) * 1.6) * 0.09 : 0;
  const angle = -(fall * fall * (Math.PI / 2 - 0.12) - bounce) + (t < 1 ? Math.sin(t * 9) * 0.02 : 0);
  const base = floor + 2 - Math.round(fall * fall * h * 0.2);      // lying down it needs room for its width
  const rot = firShape(g, tx, base, h, angle, tx - 4);
  places(tx, base, h).forEach(([x, y], i) => {
    const p = rot(x, y);
    if (t < 3.4 || i % 3 === 0) bauble(g, p[0], p[1], i, true);
    else {                                          // the rest roll across the floor
      const r = rand(i + 3), dt = t - 3.4;
      const vx = (r() - 0.65) * 30, rx = p[0] + vx * Math.min(dt, 2), jump = Math.abs(Math.sin(dt * 6)) * Math.max(0, 1 - dt) * 14;
      bauble(g, Math.max(wing + 4, Math.min(wing + stage - 4, rx)), floor + 4 + (i % 4) * 2 - jump, i, true);
    }
  });
  const star = rot(tx, base - h - 2);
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
