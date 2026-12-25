// The cat: white, three-quarter view, facing right, a red Santa hat. Every frame is composed stitch by
// stitch from parts (tail, legs, body, hat, ears, head, face) and cached; nothing is scaled or rotated.
import { Grid, putGrid, sprite, put, line, memo, stroke, hiCanvas, hiOf, HR } from './sprite.js';

const PALETTE = {
  W: '#FFFDF6', S: '#C6BBC4', K: '#35263F', E: '#17131F', G: '#FFFFFF', N: '#EE7C93', P: '#F5A3B4',
  R: '#E0201B', D: '#9E1412', T: '#FFFFFF', t: '#D5CEDB', s: '#9C8CAA',
  b: '#C28A4E', d: '#8E5E33', h: '#E7BC78',        // cardboard
  y: '#FFD45C', z: '#BFE3F5',                      // tinsel
};
const SOOTY = { ...PALETTE, W: '#8E8794', S: '#66606E', P: '#A97988', T: '#CFC8D2', t: '#A9A2AE' };
const cache = memo(700);
const R = Math.round;

// ---------- heads (hand set) ----------
const HEAD = [
  '..WWWWWWWWWW..',
  '.WWWWWWWWWWWW.',
  'WWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWW',
  '.WWWWWWWWWWWS.',
  '..SSWWWWWWSS..',
];
const EAR = ['W.....', 'WW....', 'WPW...', 'WPPW..', 'WPPPW.', 'WPPPWW'];
const EAR_FLAT = ['WWWW...', '.WPPPW.', '..WWWWW'];
const BIG_HEAD = [
  '....WWWWWWWWWWWWWW....',
  '..WWWWWWWWWWWWWWWWWW..',
  '.WWWWWWWWWWWWWWWWWWWW.',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWW',
  '.WWWWWWWWWWWWWWWWWWWS.',
  '..WWWWWWWWWWWWWWWWSS..',
  '....SSSWWWWWWWWSSS....',
];
const BIG_EAR = ['W........', 'WW.......', 'WPW......', 'WPPW.....', 'WPPPW....', 'WPPPPW...', 'WPPPPPW..', 'WPPPPPWW.', 'WPPPPPPWW'];

// eyes: rows of a 3-wide (or 4-wide) patch; the two patches sit at EYE_X in the head
const EYES = {
  open: ['...', 'GE.', 'EE.', 'EE.'],
  wide: ['GEE', 'EEE', 'EEE', '...'],
  huge: ['EEEE', 'EGEE', 'EEEE', 'EEEE'],
  half: ['...', 'SS.', 'GE.', 'EE.'],
  slit: ['...', '...', 'EEE', '...'],
  shut: ['...', '...', 'E.E', '.E.'],          // happy, content
  flat: ['...', '...', 'EEE', '...'],
  up: ['GE.', 'EE.', 'SS.', '...'],            // at whatever hangs above her
};

function face(G, hx, hy, p) {
  const e = EYES[p.eyes] || EYES.open;
  const shift = p.eyes === 'huge' ? -1 : 0;
  for (const [ex, side] of [[5, 0], [10, 1]]) {
    const x = hx + ex + shift + (p.eyes === 'huge' && side ? 1 : 0), y = hy + 2;
    if (p.sooty || p.hide) G.rect(x - 1, y - (p.hide ? 1 : 0), e[0].length + (p.hide ? 2 : 1), p.hide ? 6 : 4, 'G');
    e.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') G.set(x + i, y + j, r[i]); });
    if (p.sleepy) { G.set(x - 1, y + 4, 's'); G.set(x, y + 5, 's'); G.set(x + 1, y + 5, 's'); G.set(x + 2, y + 4, 's'); }
  }
  G.set(hx + 8, hy + 6, 'N'); G.set(hx + 9, hy + 6, 'N');
  G.set(hx + 3, hy + 6, 'P'); G.set(hx + 4, hy + 6, 'P'); G.set(hx + 13, hy + 6, 'P');
  if (p.mouth === 'open') { G.rect(hx + 8, hy + 7, 2, 2, 'E'); G.set(hx + 8, hy + 8, 'N'); G.set(hx + 9, hy + 8, 'N'); }
  else if (p.mouth === 'ek') G.rect(hx + 8, hy + 8, 2, 1, 'E');
  else if (p.mouth === 'tongue') { G.set(hx + 9, hy + 7, 'N'); G.set(hx + 9, hy + 8, 'N'); }
}

// ---------- hat ----------
// Cone from the band to the bobble (bx, by); the control point makes it fold over backwards.
function hatCone(G, cx, cy, bx, by, big) {
  const top = Math.min(cy - (big ? 11 : 7), by - 2);
  G.curve([cx, cy], [cx - (big ? 4 : 2), top], [bx, by], big ? 5.6 : 3.7, big ? 1.7 : 1.2, 'R', { rim: ['W', 'S'] });
  G.curve([cx - 2, cy - 1], [cx - (big ? 6 : 4), top + 2], [bx + 1, by + 1], 0.7, 0.6, 'D');
}
function bobble(G, x, y, big) {
  const rows = big ? ['.TTT.', 'TTTTT', 'TTTTt', 'TTTtt', '.ttt.'] : ['.TT.', 'TTTT', 'TTTt', '.tt.'];
  G.stamp(rows, R(x) - 2, R(y) - 2, { rim: ['R', 'D'] });
}
function band(G, x, y, w, big) {
  G.rect(x, y, w, 2, 'T');
  if (big) G.rect(x, y + 2, w, 1, 'T');
  G.set(x - 1, y + 1, 'T'); G.set(x + w, y + 1, 'T');
  if (big) for (let i = x; i < x + w; i += 2) G.set(i, y + 2, 't');
  for (let i = x + 1; i < x + w - 1; i++) if (G.get(i, y + (big ? 3 : 2)) === 'W') G.set(i, y + (big ? 3 : 2), 'S');
}

// ---------- body parts ----------
function leg(G, hip, paw, ch, r = 1.15) {
  const mid = [(hip[0] + paw[0]) / 2, (hip[1] + paw[1]) / 2];
  const rim = ch === 'W' ? ['W', 'S'] : null;
  G.curve(hip, mid, [paw[0], paw[1] - 1], r, r, ch, { rim });
  const w = r > 1.5 ? 4 : 3;
  G.rect(R(paw[0]) - 1, R(paw[1]) - 2, w, 2, ch);
  if (ch === 'W') G.set(R(paw[0]) - 2 + w, R(paw[1]) - 1, 'S');
}

function tailDraw(G, t, p) {
  const r = p.puff ? 2.4 : p.big ? 2.1 : 1.45;
  const [a, m, b, c] = t;
  G.curve(a, m, b, r, r, 'W', { rim: ['W', 'S'] });
  if (c) G.curve(b, [(b[0] + c[0]) / 2, Math.min(b[1], c[1]) - 1.5], c, r, r * 0.9, 'W');
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, s = 1 - u;
    pts.push([s * s * a[0] + 2 * s * u * m[0] + u * u * b[0], s * s * a[1] + 2 * s * u * m[1] + u * u * b[1]]);
  }
  if (p.puff) {                             // bottle brush: hairs sticking out all round
    pts.forEach(([x, y], i) => {
      if (i < 2) return;
      const [px, py] = pts[i - 1], dx = x - px, dy = y - py, d = Math.hypot(dx, dy) || 1, side = i % 2 ? 1 : -1;
      for (const k of [r + 0.6, r + 1.6]) G.set(Math.floor(x - (dy / d) * k * side), Math.floor(y + (dx / d) * k * side), 'W');
      G.set(Math.floor(x + (dy / d) * (r + 0.6) * side), Math.floor(y - (dx / d) * (r + 0.6) * side), 'W');
    });
  }
  if (p.tinsel) pts.forEach(([x, y], i) => {
    if (i < 3) return;
    const o = (i % 2 ? 1 : -1);
    G.rect(Math.floor(x), Math.floor(y + o - 1), 2, 2, i % 2 ? 'y' : 'z');
    if (i % 3 === 0) { G.set(Math.floor(x - 1), Math.floor(y + 2), 'y'); G.set(Math.floor(x - 1), Math.floor(y + 3), 'z'); G.set(Math.floor(x - 2), Math.floor(y + 4), 'y'); }
  });
}

// ---------- the wardrobe ----------
// A garment dresses the body only; head and hat stay as they are. Each has a pattern over the body
// (u, v from its top left corner), a sleeve colour, and something of its own: a shape that changes the
// silhouette (bow, spikes, antenna, cushion corners ...).
const GARB = {
  '1': '#D8372C', '2': '#8E1E28', '3': '#2F9A5C', '4': '#1C5A47', '5': '#3E6AC0', '6': '#232C66', '7': '#FFD23C', '8': '#F0822E',
  '9': '#A86A34', a: '#6E4024', c: '#F6EEDD', e: '#A8AEBC', f: '#5A5E6E', g: '#FFC83D', i: '#9CE4F2', j: '#8B5BD6', k: '#221C2C',
  m: '#E5609A', o: '#C8A030', q: '#E0B070', u: '#FFFFFF', v: '#38C8B0',
};
Object.assign(PALETTE, GARB); Object.assign(SOOTY, GARB);
const M = (a, b) => ((a % b) + b) % b;
const star5 = (G, x, y, c) => G.stamp(['..c..', 'ccccc', '.ccc.', '.c.c.'].map((r) => r.replaceAll('c', c)), x, y);
const bow = (G, x, y, c, knot) => { G.stamp(['cc...cc', 'ccc.ccc', 'cccXccc', 'cc.X.cc', '..c.c..'].map((r) => r.replaceAll('c', c).replaceAll('X', knot)), x, y); };
const neckScarf = (G, o, c1, c2, len) => {
  for (let i = 0; i < 12; i++) G.rect(o.hx + 1 + i, o.hy + 10, 1, 2, M(i, 4) < 2 ? c1 : c2);
  for (let i = 0; i < len; i++) G.rect(o.hx - i, o.hy + 10 + R(Math.sin(i * 0.8) * 1.2) + (i >> 2), 1, 3, M(i, 4) < 2 ? c1 : c2);
};
const WEAR = {
  karton: { box: true },
  ringel: { pat: (u, v) => (M(v, 4) < 2 ? '1' : 'c'), sleeve: '1', extra: (G, o) => { for (let i = 0; i < 11; i++) G.rect(o.hx + 2 + i, o.hy + 10, 1, 2, i % 2 ? '1' : 'c'); } },
  norweger: { pat: (u, v) => (v === 1 || v === 7 ? 'c' : M(u + v, 6) === 0 || M(u - v, 6) === 0 ? 'c' : '5'), sleeve: '5', extra: (G, o) => { G.rect(o.hx + 2, o.hy + 10, 11, 2, 'c'); for (let i = 0; i < 11; i += 2) G.set(o.hx + 2 + i, o.hy + 11, '5'); } },
  rentier: { pat: (u, v, o) => (v > o.h * 0.6 && u > 3 ? 'c' : M(u * 3 + v * 5, 11) === 0 ? 'q' : '9'), sleeve: '9', extra: (G, o) => { G.stamp(['.cc', 'ccc', '99.'], o.x0 - 2, o.y0 - 2); for (let i = 0; i < 10; i++) G.set(o.hx + 2 + i, o.hy + 10, '1'); G.rect(o.hx + 6, o.hy + 11, 3, 3, 'g'); G.set(o.hx + 7, o.hy + 12, 'k'); } },
  elfe: { pat: (u, v) => (v > 5 && M(u + v, 2) === 0 ? '4' : '3'), sleeve: '3', extra: (G, o) => { for (let i = 0; i < 6; i++) { G.stamp(['111', '111', '.1.'], o.hx - 1 + i * 3, o.hy + 9 + (i % 2)); G.set(o.hx + i * 3, o.hy + 12 + (i % 2), 'g'); } G.rect(o.x0, o.y0 + 5, o.w, 1, 'k'); G.rect(o.x0 + 4, o.y0 + 4, 3, 3, 'g'); } },
  schnee: { grow: 1.6, pat: () => 'u', sleeve: 'u', extra: (G, o) => { for (const v of [2, 5, 8]) G.rect(o.x0 + 4, o.y0 + v, 2, 2, 'k'); neckScarf(G, o, '1', '1', 6); for (let i = 0; i < 9; i++) G.set(o.x0 + 1 - (i >> 1), o.y0 + 2 - i, 'a'); G.set(o.x0 - 4, o.y0 - 4, 'a'); G.set(o.x0 - 3, o.y0 - 7, 'a'); } },
  keks: { pat: (u, v, o) => (v === R(1.5 + Math.abs(M(u, 4) - 2)) || v === o.h - 2 ? 'u' : M(u * 5 + v * 3, 13) === 0 ? '1' : '9'), sleeve: '9', extra: (G, o) => { G.stamp(['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...'], o.x0 - 1, o.y0 - 5); G.set(o.x0 + 1, o.y0 - 4, 'u'); } },
  kugel: { grow: 2.6, pat: (u, v, o) => (v === R(o.h / 2) || v === R(o.h / 2) + 1 ? 'g' : u < o.w * 0.4 && v < o.h * 0.35 && u > 2 && v > 1 ? 'u' : '1'), sleeve: '2', extra: (G, o) => { G.rect(o.x0 + 2, o.y0 - 3, 5, 3, 'g'); G.stamp(['ggg', 'g.g', 'g.g'], o.x0 + 3, o.y0 - 6); } },
  karo: { pat: (u, v) => { const a = M(u, 6) < 3, b = M(v, 6) < 3; return a && b ? '2' : a || b ? '1' : 'k'; }, sleeve: '1', extra: (G, o) => { G.stamp(['uuuu.....uuuu', '.uuu.....uuu.', '..uu.....uu..'], o.hx + 1, o.hy + 10); } },
  stern: { pat: (u, v) => ((M(u, 6) === 2 && M(v, 5) === 2) ? 'u' : (M(u, 6) === 5 && M(v, 5) === 4) ? '7' : '6'), sleeve: '6', extra: (G, o) => { star5(G, o.x0 - 1, o.y0 - 5, '7'); G.set(o.x0 + 7, o.y0 - 4, '7'); G.set(o.x0 - 4, o.y0 + 1, '7'); } },
  gans: { grow: 2, pat: (u, v) => (M(v, 4) === 0 ? 'e' : M(u + (v >> 2) * 3, 7) === 0 ? 'e' : 'c'), sleeve: 'c', extra: (G, o) => { for (const [x, y] of [[-4, -1], [-6, 2], [-5, 5]]) G.stamp(['..cc', 'ccce', '.ee.'], o.x0 + x, o.y0 + y); G.rect(o.hx + 2, o.hy + 10, 12, 2, '8'); } },
  nuss: { pat: (u, v, o) => (u === R(o.w * 0.45) && v % 3 === 1 ? 'g' : v === o.h - 4 ? 'k' : v > o.h - 4 ? '5' : M(u - 2, 6) === 0 && v % 3 === 1 ? 'g' : '1'), sleeve: '1', extra: (G, o) => { G.stamp(['ggggg', 'ggggg', 'g.g.g'], o.x0, o.y0 - 2); G.rect(o.x0 + 1, o.y0 - 3, 3, 1, 'g'); G.rect(o.hx + 3, o.hy + 10, 9, 2, 'k'); G.rect(o.hx + 6, o.hy + 10, 3, 2, 'g'); } },
  saugi: { grow: 1, pat: (u, v, o) => (v === 0 || u === 0 || v === o.h - 1 ? 'f' : v === 3 && u % 3 === 1 ? (u % 2 ? 'v' : '1') : v > 4 && v % 2 && u > 2 && u < 9 ? 'f' : 'e'), sleeve: 'f', extra: (G, o) => { for (let i = 0; i < 7; i++) G.set(o.x0 + 2, o.y0 - 1 - i, 'e'); G.stamp(['.11.', '1u11', '.11.'], o.x0, o.y0 - 10); G.stamp(['ee..ee', '.eeee.', '..ee..'], o.x0 - 6, o.y0 + 2); } },
  baum: { grow: 1, pat: (u, v) => (M(u * 2 + v * 5, 17) === 0 ? '1' : M(u * 5 + v * 2, 19) === 0 ? 'g' : M(v + Math.abs(M(u, 4) - 2), 4) === 0 ? '4' : '3'), sleeve: '4', extra: (G, o) => { for (let i = 0; i < 3; i++) G.poly([[o.x0 - 3 + i * 4, o.y0 + 2], [o.x0 + 1 + i * 4, o.y0 - 7 + i], [o.x0 + 5 + i * 4, o.y0 + 2]], i % 2 ? '4' : '3'); star5(G, o.x0 - 1, o.y0 - 11, '7'); G.poly([[o.x0, o.y0 + 3], [o.x0 - 7, o.y0 + 9], [o.x0 + 2, o.y0 + 9]], '3'); } },
  schal: { extra: (G, o) => neckScarf(G, o, 'j', 'g', 17) },
  oma: { grow: 1.4, pat: (u, v) => (M(u + v, 2) ? 'o' : M(u * 3 + v, 7) === 0 ? 'a' : 'o'), sleeve: 'o', extra: (G, o) => { for (let i = 0; i < 12; i++) { const a = Math.PI * (0.55 + i * 0.13), x = o.cx + Math.cos(a) * (o.rx + 1.6), y = o.cy + Math.sin(a) * (o.ry + 1.6); G.set(R(x), R(y), 'o'); G.set(R(x + Math.cos(a) * 1.6), R(y + Math.sin(a) * 1.6), 'o'); } G.rect(o.hx + 2, o.hy + 10, 11, 2, 'a'); } },
  geschenk: { square: 1, pat: (u, v, o) => (Math.abs(u - R(o.w * 0.35)) <= 1 || Math.abs(v - R(o.h * 0.5)) <= 0 ? '7' : M(u, 4) === 0 && M(v, 4) === 2 ? 'u' : '5'), sleeve: '5', extra: (G, o) => { bow(G, o.x0 + 1, o.y0 - 5, '7', '8'); G.rect(o.x0 - 4, o.y0 - 2, 3, 4, 'c'); G.set(o.x0 - 1, o.y0, '7'); } },
  mond: { pat: (u, v) => (M(u * 7 + v * 11, 23) === 0 ? 'u' : '6'), sleeve: '6', extra: (G, o) => { G.stamp(['..777', '.77..', '77...', '77...', '.77..', '..777'], o.x0 + 2, o.y0 + 1); G.poly([[o.x0 + 1, o.y0 + 1], [o.x0 - 9, o.y0 - 3], [o.x0 - 6, o.y0 + 7], [o.x0 + 1, o.y0 + 5]], '6'); G.set(o.x0 - 5, o.y0 + 1, 'u'); G.set(o.x0 - 2, o.y0 + 4, '7'); } },
  zebra: { pat: (u, v) => (M(u + R(Math.sin(v * 0.9) * 1.4), 4) < 2 ? 'k' : 'e'), sleeve: 'e', extra: (G, o) => { G.poly([[o.hx + 1, o.hy + 10], [o.hx + 13, o.hy + 10], [o.hx + 6, o.hy + 16]], '1'); G.set(o.hx + 6, o.hy + 12, 'u'); G.set(o.hx + 9, o.hy + 11, 'u'); } },
  regen: { grow: 1.4, pat: (u, v, o) => (u === R(o.w * 0.5) && v % 3 === 1 ? '6' : v === o.h - 2 ? '8' : '7'), sleeve: '7', extra: (G, o) => { G.poly([[o.x0 + 3, o.y0 + 1], [o.x0 - 5, o.y0 - 3], [o.x0 - 2, o.y0 + 5]], '7'); G.rect(o.hx + 1, o.hy + 10, 12, 2, '7'); G.rect(o.x0 - 1, o.y0 + o.h - 1, o.w + 2, 2, '7'); } },
  kuechen: { pat: (u, v, o) => (u > o.w * 0.3 ? (v > o.h * 0.45 && u > o.w * 0.45 && u < o.w * 0.75 && v < o.h * 0.8 ? '1' : M(u, 3) === 0 && v < 3 ? '1' : 'u') : null), extra: (G, o) => { bow(G, o.x0 - 3, o.y0 + 1, '1', '2'); G.rect(o.x0 + 3, o.y0 + 2, o.w - 3, 1, '1'); for (let i = 0; i < o.w; i += 2) G.set(o.x0 + 3 + i, o.y0 + o.h - 1, 'u'); } },
  kissen: { square: 2, pat: (u, v, o) => (u < 2 || v < 2 || u > o.w - 3 || v > o.h - 3 ? '2' : Math.abs(u - o.w / 2) + Math.abs(v - o.h / 2) < 4 ? 'g' : 'm'), sleeve: 'm', extra: (G, o) => { for (const [x, y] of [[-2, -2], [o.w - 1, -2], [-2, o.h - 1], [o.w - 1, o.h - 1]]) G.stamp(['ggg', 'ggg', 'g.g'], o.x0 + x, o.y0 + y); } },
  polar: { pat: (u, v) => ['v', '3', 'i', 'j', '5'][M(Math.floor((v + Math.sin(u * 0.6) * 2) / 2), 5)], sleeve: 'v', extra: (G, o) => { for (let i = 0; i < 14; i++) G.rect(o.x0 + 2 - i, o.y0 + R(Math.sin(i * 0.55) * 2) - (i >> 1), 1, 5, ['v', '3', 'i', 'j'][(i >> 1) % 4]); } },
  gold: { pat: (u, v) => (M(u + v, 3) === 0 ? 'u' : M(u - v, 4) === 0 ? '8' : 'g'), sleeve: 'g', extra: (G, o) => { for (let i = 0; i < 9; i++) { const x = o.x0 - 3 + i * 2; for (let j = 0; j < 4 + (i % 3) * 2; j++) G.set(x + (j % 2), o.y0 + 5 + j, j % 3 ? 'g' : '7'); } for (const [x, y] of [[-4, -3], [1, -5], [-6, 2]]) G.stamp(['.u.', 'u7u', '.u.'], o.x0 + x, o.y0 + y); } },
  koenig: { grow: 1.2, pat: (u, v, o) => (v >= o.h - 3 ? (M(u, 3) === 0 && v === o.h - 2 ? 'k' : 'u') : '2'), sleeve: '2', extra: (G, o) => { G.poly([[o.x0 + 3, o.y0 - 1], [o.x0 - 11, o.y0 + 8], [o.x0 - 8, o.y0 + 11], [o.x0 + 2, o.y0 + 7]], '1'); for (let i = 0; i < 12; i++) G.set(o.x0 - 10 + i, o.y0 + 11 - (i >> 2), i % 3 ? 'u' : 'k'); G.stamp(['g..g..g', 'gg.g.gg', 'ggggggg', 'g1g5g1g'], o.x0 - 2, o.y0 - 5); for (let i = 0; i < 11; i += 2) G.set(o.hx + 2 + i, o.hy + 10 + (i > 2 && i < 8 ? 1 : 0), 'g'); } },
};
export const WEAR_IDS = Object.keys(WEAR);

// the body as the garment sees it
function fit(w, bx, by, rx, ry, hx, hy) {
  const g = w.grow || (w.square ? w.square : 0.8);
  const x0 = Math.floor(bx - rx - g), y0 = Math.floor(by - ry - g);
  const x1 = Math.ceil(bx + rx + g), y1 = Math.ceil(by + ry + (w.grow ? g * 0.4 : 0.4));
  return { cx: bx, cy: by, rx: rx + g, ry: ry + g, x0, y0, w: x1 - x0, h: y1 - y0, hx, hy };
}
function dress(G, w, o) {
  if (!w.pat) return;
  for (let v = 0; v < o.h; v++) for (let u = 0; u < o.w; u++) {
    const x = o.x0 + u, y = o.y0 + v;
    const ex = (x + 0.5 - o.cx) / o.rx, ey = (y + 0.5 - o.cy) / o.ry;
    if (w.square ? u + v < 1 : ex * ex + ey * ey > 1) continue;
    const c = w.pat(u, v, o);
    if (c) G.set(x, y, c);
  }
}
function sleeves(G, w, legs) {                // the near legs are dressed down to above the paws
  if (w.sleeve) for (const [h, q] of legs) G.curve(h, [(h[0] * 3 + q[0]) / 4, (h[1] * 3 + q[1]) / 4], [(h[0] + q[0]) / 2, (h[1] + q[1]) / 2], 1.2, 1.2, w.sleeve);
}

// The wardrobe screen: the standing cat, bare (id null) or dressed, in whole pixel steps, centred.
export function drawWear(canvas, id, { locked = false } = {}) {
  const p = { pose: 'stand', frame: 0, eyes: 'open', ears: 'up', mouth: '', puff: false, low: false, tinsel: false, sooty: false, sleepy: false, box: false, wiggle: 0, tailLift: 0, bx: -11, by: -2, big: false };
  if (id && WEAR[id]) { p.wear = id; if (WEAR[id].box) p.box = true; }
  const s = spriteOf(p);
  const W = 46, H = 40;
  const tmp = hiCanvas(W, H, (t) => {
    putGrid(t, s, 27, 36);
    if (locked) { t.globalCompositeOperation = 'source-in'; t.fillStyle = '#54466A'; t.fillRect(0, 0, W, H); }
  });
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  const n = Math.max(1, Math.floor(Math.min(canvas.width / W, canvas.height / H)));
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(tmp, (canvas.width - W * n) >> 1, (canvas.height - H * n) >> 1, W * n, H * n);
}

// ---------- poses ----------
// body [cx, cy, rx, ry]; near / far legs [hip, paw]; head top-left; tail [from, control, to, hook]
const RUN_PAWS = [                          // near front, far front, near back, far back
  [[6, -1], [3, -1], [-13, -1], [-10, 0], -1],
  [[3, 0], [6, -2], [-10, -2], [-7, -1], 0],
  [[-1, -1], [2, 0], [-6, 0], [-3, -1], 0],
  [[5, -2], [2, -2], [-11, 0], [-13, 0], -1],
];

function basePose(o = {}) {
  return { body: [-3.5, -7, 7.6, 4.2], head: [-3, -16], legs: null, tail: [[-9, -8], [-17, -8], [-15, -15], [-11, -17]], ...o };
}
function legsOf(nf, ff, nb, fb, dy = 0) {
  return { far: [[[1, -7 + dy], ff], [[-7, -7 + dy], fb]], near: [[[2, -6 + dy], nf], [[-8, -6 + dy], nb]] };
}

function poseFor(name, f) {
  if (name === 'run') {
    const [nf, ff, nb, fb, dy] = RUN_PAWS[f % 4];
    return basePose({ body: [-3.5, -7 + dy, 7.6, 4.2], head: [-3, -16 + dy], legs: legsOf(nf, ff, nb, fb, dy), tail: [[-9, -8 + dy], [-17, -8 + dy], [-16, -15 + (f % 2)], [-12 - (f % 2), -17]] });
  }
  if (name === 'stand') return basePose({ legs: legsOf([3, 0], [5, 0], [-9, 0], [-6, 0]) });
  if (name === 'rise') return basePose({ body: [-4, -8, 8, 3.7], head: [-2, -18], legs: legsOf([9, -6], [7, -8], [-13, -1], [-10, -1], -1), tail: [[-10, -8], [-15, -6], [-17, -2], [-18, -4]] });
  if (name === 'fall') return basePose({ body: [-3.5, -9, 7, 3.9], head: [-3, -18], legs: legsOf([6, 0], [3, -1], [-11, 0], [-8, -1], -2), tail: [[-9, -10], [-15, -13], [-12, -20], [-9, -20]] });
  if (name === 'squash') {
    const d = f ? 1 : 2;
    return basePose({ body: [-3.5, -7 + d, 8.2 + d * 0.5, 4.2 - d * 0.55], head: [-3, -16 + d + 1], legs: legsOf([7, 0], [4, 0], [-12, 0], [-9, 0], d), tail: [[-10, -8 + d], [-18, -7], [-17, -13], [-14, -14]] });
  }
  if (name === 'curl') return basePose({ body: [-4, -8, 6.8, 5.8], head: [-4, -16], legs: legsOf([5, -4], [3, -3], [-8, -2], [-6, -2], -1), tail: [[-9, -8], [-16, -3], [-6, -1], null] });
  if (name === 'loaf') return basePose({ body: [-3.5, -5.2, 9, 5.2], head: [-2, -14], legs: null, paws: [[3, -1], [-10, -1]], tail: [[-10, -4], [-8, -1.8], [2, -2.2], null] });
  if (name === 'sit') return basePose({ body: [-4, -6, 5.8, 6], head: [-4, -17], legs: { far: [[[-1, -7], [2, 0]]], near: [[[-3, -6], [0, 0]], [[-6, -3], [-5, 0]]] }, tail: [[-8, -2], [-16, 0], [-14, -7], [-12, -8]] });
  if (name === 'wash') {
    const up = f % 2 ? -8 : -9;
    return basePose({ body: [-4, -6, 5.8, 6], head: [-4, -16 + (f % 2)], legs: { far: [[[-1, -7], [2, 0]]], near: [[[-6, -3], [-5, 0]]] }, lick: [[0, -5], [8, up]], tail: [[-8, -2], [-16, -1], [-15, -7], [-13, -8]] });
  }
  if (name === 'sled') return basePose({ body: [-4, -6, 6, 5.8], head: [-4, -17], legs: { far: [[[-1, -8], [6, -8 - (f % 2)]]], near: [[[-3, -6], [5, -5 + (f % 2)]], [[-5, -3], [2, 0]]] }, tail: [[-8, -3], [-16, -4], [-15, -11 + (f % 2)], [-13, -12]] });
  if (name === 'carried') {
    const s = f % 2;
    return basePose({ body: [-3, -7, 4.8, 6.4], head: [-4, -18], legs: { far: [[[0, -7], [1 + s, 1]], [[-6, -5], [-7 - s, 2]]], near: [[[-1, -5], [-1 - s, 3]], [[-5, -3], [-4 + s, 3]]] }, tail: [[-6, -2], [-10, 2], [-8 - s, 6], null] });
  }
  return poseFor('stand', 0);
}

function compose(p) {
  const G = new Grid(48, 46, 27, 36);
  const po = poseFor(p.pose, p.frame);
  const [bx, by, rx, ry] = po.body, [hx, hy] = po.head;
  const wig = p.wiggle || 0;
  const tail = po.tail.map((q) => q && [q[0] + wig, q[1]]);
  if (p.pose === 'run' && p.tailLift) { tail[2] = [tail[2][0], tail[2][1] + p.tailLift]; tail[3] = [tail[3][0], tail[3][1] + p.tailLift]; }
  if (p.wag) for (const [i, d] of [[2, 2], [3, 4]]) if (tail[i]) tail[i] = [tail[i][0] + p.wag * d / 2, tail[i][1] - Math.abs(p.wag)];
  if (p.tailUp) { tail[1] = [-11, -14]; tail[2] = [-11, -22]; tail[3] = [-9, -28]; }
  if (p.puff) { tail[1] = [-17, -6]; tail[2] = [-16, -19]; tail[3] = null; }
  if (p.low) { tail[1] = [-16, -9]; tail[2] = [-15, -1]; tail[3] = [-17, 0]; }
  if (p.pose !== 'loaf' && p.pose !== 'curl') tailDraw(G, tail, p);
  if (po.legs && !p.box) for (const [h, q] of po.legs.far) leg(G, h, q, 'S');
  const garb = p.wear && !p.box ? WEAR[p.wear] : null;
  const size = garb && fit(garb, bx + wig, by, rx, ry, hx, hy);
  if (!p.box) {
    G.ellipse(bx + wig, by, rx, ry, 'W', { rim: ['W', 'S'] });
    for (let x = R(bx - rx) + 1; x < bx + rx - 1; x++) {       // belly shade
      let y = R(by + ry); while (y > by && G.get(x + wig, y) === '.') y--;
      if (G.get(x + wig, y) === 'W') G.set(x + wig, y, 'S');
    }
    if (po.legs) for (const [h, q] of po.legs.near) leg(G, h, q, 'W');
    if (po.paws) for (const [x, y] of po.paws) G.stamp(['WWWW', 'WWWS'], x, y - 1, { rim: ['W', 'S'] });
    if (garb) { dress(G, garb, size); if (po.legs) sleeves(G, garb, po.legs.near); }
    if (p.pose === 'loaf' || p.pose === 'curl') tailDraw(G, tail, p);
  } else {
    // cardboard box, four paws trotting below it
    const d = p.pose === 'run' ? po.head[1] + 16 : 0;
    const paws = p.pose === 'run' ? [RUN_PAWS[p.frame % 4][0], RUN_PAWS[p.frame % 4][2]] : [[4, p.pose === 'fall' ? 1 : -1], [-9, 0]];
    for (const [x] of paws) { G.rect(R(x * 0.7) - 2, -3 + d, 3, 3, 'W'); G.set(R(x * 0.7), -1 + d, 'S'); }
    G.rect(-13, -11 + d, 22, 9, 'b');
    G.rect(-13, -3 + d, 22, 1, 'd'); G.rect(-13, -11 + d, 1, 9, 'h'); G.rect(8, -11 + d, 1, 9, 'd');
    G.rect(-5, -11 + d, 4, 9, 'h');
    G.poly([[-13, -11 + d], [-18, -14 + d], [-17, -16 + d], [-10, -11 + d]], 'h');
    G.poly([[9, -11 + d], [14, -13 + d], [13, -15 + d], [6, -11 + d]], 'b');
    G.stamp(['d.d', '.d.', 'd.d'], 2, -8 + d);
  }
  // hat cone behind the head, ears in front of it
  const big = false;
  const bobX = hx + 7 + p.bx, bobY = hy - 1 + p.by;
  if (!p.nohat) hatCone(G, hx + 7, hy, bobX, bobY, big);
  if (p.ears === 'flat') {
    G.stamp(EAR_FLAT, hx - 4, hy + 1, { rim: ['W', 'S'] });
    G.stamp(EAR_FLAT, hx + 11, hy + 1, { flip: true, rim: ['W', 'S'] });
  } else {
    const dy = p.ears === 'half' ? 2 : p.ears === 'perk' ? -1 : 0;
    G.stamp(EAR, hx - 1, hy - 4 + dy, { rim: ['R', 'D'] });
    G.stamp(EAR, hx + 9, hy - 4 + dy, { flip: true, rim: ['R', 'D'] });
  }
  G.stamp(HEAD, hx, hy, { rim: ['W', 'S'] });
  face(G, hx, hy, p);
  if (!p.nohat) { band(G, hx + 3, hy - 1, 9); bobble(G, bobX, bobY); }
  if (garb?.extra) garb.extra(G, size);
  if (po.lick) {                             // the washing paw goes in front of the face
    const [a, z] = po.lick;
    G.curve(a, [a[0] + 5, a[1] - 1], [z[0], z[1]], 2.2, 2.4, 'K');
    G.curve(a, [a[0] + 5, a[1] - 1], [z[0], z[1]], 1.2, 1.4, 'W');
    G.rect(z[0] - 1, z[1] - 1, 2, 2, 'P');
  }
  if (p.pose === 'sled') leg(G, [-2, -7], [6, -7 - (p.frame % 2)], 'W', 1.2);
  if (p.paw) {                               // the front paw: raised (1), then swiped through (2)
    const a = [3, -6], m = p.paw === 1 ? [10, -5] : [12, -12], z = p.paw === 1 ? [18, -11] : [19, -3];
    G.curve(a, m, z, 2.4, 2.6, 'K'); G.curve(a, m, z, 1.4, 1.6, 'W');
    G.rect(z[0] - 1, z[1] - 1, 3, 3, 'W'); G.set(z[0] + 1, z[1], 'P'); G.set(z[0] + 1, z[1] - 1, 'P');
  }
  G.outline('K');
  // a lone outline stitch enclosed between hat and ear is a leftover, not a line
  for (let y = G.oy + hy - 5; y <= G.oy + hy + 1; y++) for (let x = G.ox + hx - 2; x < G.ox + hx + 16; x++) {
    const around = [G.c[y - 1]?.[x], G.c[y + 1]?.[x], G.c[y]?.[x - 1], G.c[y]?.[x + 1]];
    if (G.c[y]?.[x] === 'K' && around.every((c) => c && c !== '.' && c !== 'K')) G.c[y][x] = around[0];
  }
  G.head = { hx, hy, clear: !po.lick && !p.paw, hat: !p.nohat };    // for the fine work on the finished picture
  return G;
}

// Ducking under a low hanging thing: belly on the floor, ears and hat laid back, eyes up at the
// spikes. `duck` 0.5 is the in-between frame. Whatever still sticks out above the line (antenna, tree,
// crown) is folded back, so every garment fits underneath: at most 17 stitches with the outline.
function composeFlat(p) {
  const full = p.duck >= 1, G = new Grid(64, 46, 40, 36);
  const hx = -1, hy = full ? -11 : -14, cap = full ? -15 : -20;
  const bx = -5, by = full ? -4.6 : -6.2, rx = full ? 10 : 9, ry = full ? 3.6 : 4;
  const run = RUN_PAWS[p.frame % 4], garb = p.wear && !p.box ? WEAR[p.wear] : null;
  const paws = [[run[0][0] + 1, 0], [run[1][0] + 1, 0], [run[2][0] - 2, 0], [run[3][0] - 2, 0]];
  const hips = [[2, by + 1], [1, by], [-10, by + 1], [-9, by]];
  const up = p.frame % 2;
  if (!p.box) {
    tailDraw(G, [[bx - rx + 2, by - 1], [-20, by + 1], [-23, by - 3 - up]], { ...p, puff: false, big: false });
    leg(G, hips[1], paws[1], 'S'); leg(G, hips[3], paws[3], 'S');
    G.ellipse(bx, by, rx, ry, 'W', { rim: ['W', 'S'] });
    leg(G, hips[0], paws[0], 'W'); leg(G, hips[2], paws[2], 'W');
    if (garb) {
      dress(G, garb, fit(garb, bx, by, rx, ry, hx, hy - 2));
      sleeves(G, garb, [[hips[0], paws[0]], [hips[2], paws[2]]]);
    }
  } else {                                   // the box, squashed, flaps out to the sides
    for (const [x] of [paws[0], paws[2]]) G.rect(R(x * 0.8) - 1, -2, 3, 2, 'W');
    const top = full ? -8 : -10;
    G.rect(-15, top, 23, -1 - top, 'b');
    G.rect(-15, -2, 23, 1, 'd'); G.rect(-15, top, 1, -1 - top, 'h'); G.rect(7, top, 1, -1 - top, 'd'); G.rect(-6, top, 4, -1 - top, 'h');
    G.rect(-20, top - 1, 5, 2, 'h'); G.rect(8, top - 1, 5, 2, 'b');
  }
  G.curve([hx + 9, hy - 1], [hx + 3, hy - (full ? 3 : 6)], [hx - 3, hy - 1 - up], 2.3, 1.2, 'R', { rim: ['W', 'S'] });
  G.stamp(EAR_FLAT, hx - 4, hy + 1, { rim: ['W', 'S'] });
  G.stamp(EAR_FLAT, hx + 11, hy + 1, { flip: true, rim: ['W', 'S'] });
  G.stamp(HEAD, hx, hy, { rim: ['W', 'S'] });
  face(G, hx, hy, p);
  band(G, hx + 3, hy - 1, 9);
  bobble(G, hx - 3, hy - 1 - up);
  if (garb?.extra) garb.extra(G, fit(garb, bx, by, rx, ry, hx, hy - 2));
  const line0 = G.oy + cap, floor = G.oy;    // rows above `cap` lie down backwards; nothing below the floor
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    const c = G.c[y][x];
    if (c === '.' || (y >= line0 && y < floor)) continue;
    G.c[y][x] = '.';
    if (y >= floor) continue;
    const nx = x - (line0 - y), ny = line0 + (x & 1);
    if (nx >= 1 && G.c[ny][nx] === '.') G.c[ny][nx] = c;
  }
  G.outline('K');
  G.head = { hx, hy, clear: true };
  return G;
}

// Catnip rage: a second, larger drawing of her.
function composeRage(p) {
  const G = new Grid(72, 64, 40, 54);
  const air = p.pose !== 'run';
  const paws = air ? [[11, -3], [6, -5], [-19, -1], [-14, 0], -2] : RUN_PAWS[p.frame % 4].map((q, i) => (i < 4 ? [R(q[0] * 1.55), R(q[1] * 1.5)] : q));
  const [nf, ff, nb, fb, dy] = paws;
  const by = -11 + dy, hy = -25 + dy, hx = -5;
  tailDraw(G, [[-14, by - 2], [-27, by - 1], [-24, by - 15 + (p.frame % 2) * 2], [-18, by - 17]], { ...p, puff: true });
  leg(G, [2, by], ff, 'S', 1.9); leg(G, [-11, by], fb, 'S', 1.9);
  G.ellipse(-5, by, 11.5, 6.5, 'W');
  const garb = WEAR[p.wear]?.box ? null : WEAR[p.wear], size = garb && fit(garb, -5, by, 11.5, 6.5, hx, hy + 5);
  if (garb) dress(G, garb, size);
  for (let x = -14; x < 5; x++) G.set(x, R(by + 5.5), 'S');
  for (let x = -14; x < -3; x += 3) G.set(x, R(by - 7), 'W');           // bristling back
  leg(G, [3, by + 1], nf, 'W', 1.9); leg(G, [-12, by + 1], nb, 'W', 1.9);
  const bobX = hx - 2 + p.bx, bobY = hy - 3 + p.by;
  hatCone(G, hx + 11, hy + 1, bobX, bobY, true);
  G.stamp(BIG_EAR, hx - 2, hy - 6, { rim: ['R', 'D'] });
  G.stamp(BIG_EAR, hx + 15, hy - 6, { flip: true, rim: ['R', 'D'] });
  G.stamp(BIG_HEAD, hx, hy, { rim: ['W', 'S'] });
  // spiral eyes
  const spin = [['.EEE.', 'E...E', 'E.E.E', 'E.EEE', '.E...'], ['EEEE.', '...E.', 'EEEE.', 'E....', 'EEEEE'], ['...E.', 'EEE.E', 'E.E.E', 'E...E', '.EEE.'], ['EEEEE', '....E', '.EEEE', '.E...', '.EEEE']];
  for (const [ex, o] of [[7, 0], [15, 2]]) G.stamp(spin[(p.frame + o) % 4].map((r) => r.replace(/\./g, 'G')), hx + ex, hy + 4);
  G.rect(hx + 7, hy + 3, 3, 1, 'E'); G.rect(hx + 17, hy + 3, 3, 1, 'E');  // brows
  G.rect(hx + 13, hy + 9, 2, 1, 'N');
  G.stamp(['EEEEEEEEE', 'EGEEEEEGE', '.ENNNNNE.', '..EEEEE..'], hx + 9, hy + 10);
  G.rect(hx + 3, hy + 9, 3, 2, 'P');
  band(G, hx + 5, hy - 2, 12, true);
  bobble(G, bobX, bobY, true);
  if (garb?.extra) garb.extra(G, size);
  G.outline('K');
  for (const [x, y] of [[23, 8], [24, 7], [25, 7], [23, 11], [24, 11], [25, 12]]) G.set(hx + x, hy + y, 'S');
  return G;
}

// Hat brim, mouth and whiskers are too small to survive the smoothing of single stitches: they are
// drawn by hand on the finished hi-res picture.
function fine(canvas, G, p, palette) {
  const g = canvas.getContext('2d'), { hx, hy, clear } = G.head;
  g.setTransform(HR, 0, 0, HR, G.ox * HR, G.oy * HR);
  if (clear) {
    if (G.head.hat !== false) stroke(g, [[hx + 3.6, hy + 0.7], [hx + 11.4, hy + 0.7]], palette.t, 0.55);       // a clean stripe on the brim
    if (!['open', 'ek', 'tongue'].includes(p.mouth)) {
      g.strokeStyle = '#8A6E88'; g.lineWidth = 0.55; g.lineCap = 'round'; g.beginPath();
      g.moveTo(hx + 7.6, hy + 7.3); g.quadraticCurveTo(hx + 8.3, hy + 8.2, hx + 9, hy + 7.2); g.quadraticCurveTo(hx + 9.7, hy + 8.2, hx + 10.4, hy + 7.3);
      g.stroke();
    }
  }
  for (const [x0, y0, x1, y1] of [[13.6, 6.6, 17, 5.6], [13.6, 8.2, 16.4, 9.4]]) stroke(g, [[hx + x0, hy + y0], [hx + x1, hy + y1]], palette.S, 0.6);
}
const spriteOf = (p) => cache(JSON.stringify(p), () => {
  const G = p.big ? composeRage(p) : p.duck ? composeFlat(p) : compose(p), palette = p.sooty ? SOOTY : PALETTE;
  const s = G.sprite(palette);
  if (G.head) fine(hiOf(s.canvas), G, p, palette);
  return s;
});

// ---------- motion memory (rendering only) ----------
// One cat, one memory. (Title and finale hand in a fresh object every frame, so it cannot hang on the object.)
const mem = { now: 0, bx: -11, by: -2, vx: 0, vy: 0, idle: 0 };
function follow(mem, tx, ty, dt) {
  for (let t = dt; t > 0; t -= 1 / 120) {
    const h = Math.min(t, 1 / 120);
    mem.vx += ((tx - mem.bx) * 190 - mem.vx * 13) * h; mem.bx += mem.vx * h;
    mem.vy += ((ty - mem.by) * 190 - mem.vy * 13) * h; mem.by += mem.vy * h;
  }
}

// What she is doing right now -> drawing parameters.
function params(cat, world, now) {
  const dt = Math.min(0.05, Math.max(0, now - mem.now)); mem.now = now;
  const speed = Math.abs(cat.vx || 0);
  const still = cat.grounded && speed < 5 && (cat.state === 'run' || cat.state === 'scene');
  mem.idle = still ? mem.idle + dt : 0;
  const p = { pose: 'run', frame: 0, eyes: 'open', ears: 'up', mouth: '', puff: false, low: false, tinsel: cat.tinsel > 0, sooty: !!cat.sooty, sleepy: false, box: !!cat.box, wiggle: 0, tailLift: 0, bx: 0, by: 0, big: false };

  if (cat.state === 'carried') { p.pose = 'carried'; p.frame = Math.floor(now * 3) % 2; p.eyes = 'half'; p.ears = 'half'; p.box = false; p.nohat = !!cat.carry?.sail; }   // (her hat is the parachute)
  else if (cat.state === 'ride') { p.pose = 'sled'; p.frame = Math.floor(now * 6) % 2; p.eyes = 'shut'; p.box = false; }
  else if (cat.state === 'scene') { p.pose = 'wash'; p.frame = Math.floor(now * 4) % 2; p.eyes = 'open'; p.box = false; }
  else if (cat.sled) { p.pose = 'sled'; p.frame = Math.floor(now * 8) % 2; p.eyes = 'wide'; p.mouth = 'open'; p.box = false; }
  else if (!cat.grounded) {
    if (cat.jumps === 2 && cat.jumpT < 0.3) { p.pose = 'curl'; p.eyes = 'shut'; p.flipY = cat.jumpT > 0.08 && cat.jumpT < 0.21; }
    else { p.pose = cat.vy < -40 ? 'rise' : 'fall'; p.eyes = cat.vy < -40 ? 'open' : 'wide'; }
  } else if (still) {
    if (mem.idle > 6 && (mem.idle - 6) % 8 < 4) { p.pose = 'wash'; p.frame = Math.floor(now * 4) % 2; p.eyes = 'shut'; p.mouth = p.frame ? 'tongue' : ''; }
    else if (mem.idle > 3) { p.pose = 'loaf'; p.eyes = (now % 5) < 4 ? 'shut' : 'half'; }
    else p.pose = 'stand';
  } else if (cat.landT < 0.15) { p.pose = 'squash'; p.frame = cat.landT < 0.075 ? 0 : 1; }
  else {
    p.pose = 'run'; p.frame = Math.floor((cat.x || 0) / 17) & 3;
    p.tailLift = R(Math.sin((cat.x || 0) / 55));
    if (cat.landT > 0.3 && cat.landT < 0.7 && !cat.held) p.wiggle = Math.floor(now * 14) % 2 ? 1 : 0;
  }

  if (cat.grounded && world && world.platforms && world.platforms.some((q) => q.id === cat.platId && q.skin === 'saugi')) {
    p.pose = 'sit'; p.frame = 0; p.eyes = 'shut'; p.ears = 'up'; p.mouth = ''; p.box = false; p.tailUp = true;   // taxi
  }
  if (p.eyes === 'open' && (now % 3.7) < 0.12) p.eyes = 'flat';
  const mood = cat.mood;
  if (mood === 'wet' || cat.wet > 0.5) { p.ears = 'flat'; p.eyes = 'slit'; p.low = p.pose === 'run' || p.pose === 'stand'; }
  if (mood === 'sleepy') { p.sleepy = true; if (p.eyes === 'open') p.eyes = 'half'; }
  if (mood === 'smug') { const t = (now % 1.2) / 1.2; p.eyes = t < 0.15 || t > 0.85 ? 'half' : 'shut'; }
  if (mood === 'hunt') { p.eyes = 'huge'; p.ears = 'perk'; p.mouth = Math.floor(now * 14) % 2 ? 'ek' : 'open'; }
  if (mood === 'hurt') { p.eyes = 'shut'; p.ears = 'flat'; p.mouth = 'open'; }
  if (mood === 'scared' || cat.near > 0) { p.puff = true; p.eyes = 'wide'; p.ears = 'flat'; p.low = false; p.mouth = 'ek'; }

  if (cat.big > 0) {                        // blinks back to normal size in the last second
    p.big = cat.big > 1 || Math.floor(now * 8) % 2 === 0;
    if (p.big) { p.pose = cat.grounded ? 'run' : 'fall'; p.frame = Math.floor((cat.x || 0) / 22) & 3; p.flipY = false; p.box = false; p.sooty = false; }
  }

  // the bobble lags behind the hat
  let tx = -11, ty = -2;
  if (!cat.grounded) {
    if (cat.vy < -40) { tx = -13; ty = 3; } else if (cat.vy > 40) { tx = -8; ty = -8 - Math.min(2, cat.vy / 300); }
  } else if (speed > 100) { tx = -13; ty = -2 + Math.sin((cat.x || 0) / 22) * 1.4; }
  else { tx = -8; ty = 3; }
  if (world && world.weather === 'sturm') { ty += Math.sin(now * 17) * 3; tx -= 2 + Math.sin(now * 11); }
  if (cat.state === 'carried') { tx = -7; ty = 6; }
  follow(mem, tx, ty, dt);
  p.bx = Math.max(-15, Math.min(-5, 2 * R((mem.bx + 1) / 2) - 1)); p.by = Math.max(-10, Math.min(8, 2 * R(mem.by / 2)));   // coarse steps keep the sprite cache warm
  if (p.big) { p.bx = R(p.bx * 1.2); p.by = R(p.by * 1.2) + 3; }
  return p;
}

export function drawCat(g, cat, world, now, k = {}) {
  const p = params(cat, world, now);
  const flipY = p.flipY; delete p.flipY;
  if (k.hide) {                             // the hiding game: eyes wide open, now and then a flick of the tail
    p.eyes = 'wide'; p.sleepy = false; p.hide = true;
    if (k.wag) p.wag = k.wag;
  }
  if (k.wear && WEAR[k.wear]) { p.wear = k.wear; if (WEAR[k.wear].box && !p.big && p.pose !== 'sit' && p.pose !== 'carried') p.box = true; }
  if (k.paw && !p.big && !p.box) { p.paw = k.paw; p.eyes = 'wide'; }
  if (k.duck && !p.big) {                   // (with catnip she smashes through, no need to duck)
    p.duck = k.duck; p.pose = 'run'; p.frame = Math.floor((cat.x || 0) / 17) & 3; p.flipY = false; delete p.flipY;
    p.eyes = 'up'; p.mouth = 'ek'; p.puff = false; p.tailUp = false; p.sleepy = false; p.bx = 0; p.by = 0;
    p.box = !!(cat.box || WEAR[k.wear]?.box);
  }
  const s = spriteOf(p);
  let mask = null;
  const hurt = cat.invuln > 0 && cat.state !== 'carried';
  if (hurt) {
    // stitches drop out while she is invulnerable, a different handful eight times a second
    const tick = k.reduced ? 0 : Math.floor(now * 8);
    const rate = k.reduced ? 2 : tick % 2 ? 6 : 17;
    mask = k.reduced ? (i, j) => (i + j) % 2 === 0 || (i * 7 + j * 3) % 5 === 0 : (i, j) => ((i * 73 + j * 151 + tick * 29) % rate) !== 0;
  }
  if (flipY) { g.save(); g.scale(1, -1); putGrid(g, s, 0, 22, { mask }); g.restore(); }
  else putGrid(g, s, 0, 0, { mask });

  if (hurt && cat.invuln > 0.3) {           // the loose thread trails behind
    let px = -9, py = -7;
    for (let i = 1; i <= 9; i++) {
      const x = -9 - i * 2.4, y = -7 + Math.sin(i * 1.3 - now * 14) * (1 + i * 0.22) + i * 0.3;
      line(g, px, py, x, y, i > 6 ? PALETTE.S : PALETTE.W); px = x; py = y;
    }
  }
  if (cat.wet > 0.05 || cat.mood === 'wet') {
    g.fillStyle = '#9AD3F2';
    for (let i = 0; i < 4; i++) {
      const t = (now * 1.6 + i * 0.27) % 1, x = -12.5 + i * 7 - t * 3, y = -16.5 + i % 2 * 3 + t * 15;
      stroke(g, [[x, y], [x - 0.2, y + 1]], '#9AD3F2', 1.2);
    }
  }
  if (p.big) {
    g.fillStyle = '#B6F060';
    for (let i = 0; i < 6; i++) {
      const t = (now * 1.3 + i / 6) % 1;
      const x = -18 - t * 16, y = -3.5 - i * 5 + Math.sin(i + now * 6);
      stroke(g, [[x, y], [x + 1.5, y]], '#B6F060', 1);
    }
  }
}

// Head and hat, close up: the app icon. About 32 x 34 stitches, anchor = middle of the face.
export function drawPortrait(g, x, y) {
  const G = new Grid(48, 48, 24, 26);
  const hx = -11, hy = -6;
  hatCone(G, hx + 11, hy, -12, -15, true);
  G.stamp(BIG_EAR, hx - 2, hy - 7, { rim: ['R', 'D'] });
  G.stamp(BIG_EAR, hx + 15, hy - 7, { flip: true, rim: ['R', 'D'] });
  G.stamp(BIG_HEAD, hx, hy, { rim: ['W', 'S'] });
  for (const ex of [5, 14]) G.stamp(['.EEE.', 'EGGEE', 'EGGEE', 'EEEEE', 'EEEGE', '.EEE.'], hx + ex - 1, hy + 3);
  G.rect(hx + 10, hy + 9, 4, 1, 'N'); G.rect(hx + 11, hy + 10, 2, 1, 'N');
  for (const [mx, my] of [[10, 12], [11, 11], [12, 11], [13, 12], [9, 12], [14, 12]]) G.set(hx + mx, hy + my, 'K');
  G.rect(hx + 2, hy + 9, 3, 2, 'P'); G.rect(hx + 19, hy + 9, 3, 2, 'P');
  band(G, hx + 4, hy - 2, 14, true);
  bobble(G, -12, -15, true);
  G.outline('K');
  for (const [wx, wy] of [[0, 10], [-1, 10], [-2, 9], [0, 12], [-1, 13], [-2, 13]]) { G.set(hx + wx - 1, hy + wy, 'T'); G.set(hx + 23 - wx + 1, hy + wy, 'T'); }
  putGrid(g, G.sprite(PALETTE), x, y);
}

// ---------- the mitten that rescues her ----------
const MITTEN = sprite([
  '......KKKKKKK......',
  '......KwWwWwK......',
  '......KWwWwWK......',
  '......KKKKKKK......',
  '.....KGGGGGGGK.....',
  '.....KGgGgGgGK.....',
  '....KGGWGGGWGGKKK..',
  '...KGGWWWGWWWGGKGK.',
  '...KGGWWWWWWWGGKGGK',
  '...KGGGWWWWWGGGGGGK',
  '...KGGGGWWWGGGGGGK.',
  '...KGGGGGWGGGGGKK..',
  '...KGgGgGgGgGgK....',
  '....KGGGGGGGGGK....',
  '.....KGGK.KGGK.....',
  '......KK...KK......',
], { K: '#1F2A24', G: '#2E8B5F', g: '#24704D', W: '#F6EFE0', w: '#CFC4B4' });

export function drawMitten(g, cat, world, now) {
  const sway = R(Math.sin(now * 3));
  const cord = [];
  for (let y = -90; y <= -26; y += 4) cord.push([-6 + sway * ((-y - 27) / 20), y]);   // the arm: a twisted cord from above
  stroke(g, cord, '#1F2A24', 3.4); stroke(g, cord, '#F6EFE0', 2.2);
  g.setLineDash([2, 3.2]); stroke(g, cord, '#2E8B5F', 2.2); g.setLineDash([]);
  put(g, MITTEN, -9, -13);
}
