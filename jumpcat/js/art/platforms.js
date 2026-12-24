// Platforms as knitted strips. drawPlatform(g, p, world, now, k): g's origin is the platform's
// top-left stitch (row 0 = the surface the cat stands on).
import { chapterOf } from '../shared/const.js';
import { Y, box, dot, ellipse, line, motif, canvasOf, rand } from './yarn.js';

const BODY = 13;                       // depth of an ordinary platform in stitches
const PADX = 3, PADY = 6, HH = 40;

// rounded knit block with a lighter top row, a dark bottom and optional fringe
function block(g, W, h, main, dark, light) {
  box(g, 1, 0, W - 2, h, main); box(g, 0, 1, W, h - 3, main);
  box(g, 1, h - 3, W - 2, 2, dark); box(g, 2, h - 1, W - 4, 1, dark);
  if (light) box(g, 1, 0, W - 2, 1, light);
}
const every = (W, step, off, fn) => { for (let x = off; x < W; x += step) fn(x); };
function fringe(g, W, y, colA, colB) {
  every(W - 2, 9, 4, (x) => { box(g, x, y, 1, 3, colA); box(g, x - 1, y + 3, 3, 1, colB); box(g, x, y + 4, 1, 1, colB); });
}
function crosses(g, W, y, c) {          // snow-crystal band
  every(W - 6, 10, 3, (x) => {
    motif(g, ['..#..', '.###.', '##.##', '.###.', '..#..'], x, y, c);
    dot(g, x + 7, y + 1, c); dot(g, x + 7, y + 3, c);
  });
}

const SKINS = {
  1: [
    (g, W) => { // hedge
      block(g, W, BODY, '#2E7D55', '#1D5A41', '#57A36E');
      const r = rand(W);
      for (let i = 0; i < W * 1.1; i++) dot(g, 1 + r() * (W - 2), 2 + r() * (BODY - 4), r() < 0.5 ? '#48996A' : '#1F6247');
      every(W - 4, 13, 6, (x) => { dot(g, x, 7, '#E5504C'); dot(g, x + 1, 7, '#E5504C'); dot(g, x, 8, '#B5332E'); });
      every(W - 2, 6, 2, (x) => { box(g, x, BODY, 3, 1, '#1D5A41'); dot(g, x + 1, BODY + 1, '#1D5A41'); });
    },
    (g, W) => { // garage roof with a door below the gutter
      block(g, W, BODY, '#B9503F', '#80332C', '#D9795C');
      for (let j = 0; j < 3; j++) every(W, 6, (j % 2) * 3, (x) => { box(g, x, 3 + j * 3, 5, 1, '#8E3A31'); dot(g, x + 5, 2 + j * 3, '#8E3A31'); });
      box(g, 0, BODY - 2, W, 2, '#D5CCC0');
      every(W - 6, 26, 6, (x) => { box(g, x, BODY, 14, 3, '#77706E'); box(g, x + 1, BODY + 1, 12, 1, '#A59C98'); });
    },
    (g, W) => { // picket fence
      box(g, 0, 0, W, 3, '#C9925A'); box(g, 0, 2, W, 1, '#8A5532');
      every(W - 3, 5, 1, (x) => { box(g, x, 3, 3, BODY + 1, '#C9925A'); box(g, x + 2, 3, 1, BODY + 1, '#9A6A3E'); dot(g, x + 1, BODY + 4, '#C9925A'); });
      box(g, 0, 9, W, 2, '#8A5532');
      every(W - 4, 20, 7, (x) => { dot(g, x, 9, Y.cream); dot(g, x, 10, Y.cream); });
    },
    (g, W) => { // brick wall
      block(g, W, BODY, '#A8433A', '#762B29', null);
      box(g, 0, 0, W, 2, '#D5CCC0');
      for (let j = 0; j < 3; j++) {
        box(g, 0, 4 + j * 3, W, 1, '#D7A595');
        every(W, 8, (j % 2) * 4 + 2, (x) => box(g, x, 2 + j * 3, 1, 2, '#D7A595'));
      }
    },
  ],
  2: [
    (g, W) => { // market stall roof
      block(g, W, 7, '#1F6B57', '#134839', '#3D8F76');
      crosses(g, W, 1, Y.cream);
      every(W - 1, 5, 0, (x) => { box(g, x, 7, 4, 2, '#2A7D64'); box(g, x + 1, 9, 2, 1, '#2A7D64'); });
      every(W - 8, 30, 4, (x) => { box(g, x, 8, 2, 14, '#6E4428'); });
      box(g, W - 5, 8, 2, 14, '#6E4428');
      every(W - 10, 9, 8, (x) => { dot(g, x, 11, '#8C5A36'); box(g, x - 1, 12, 3, 2, x % 18 ? '#C9925A' : '#A8332F'); });
    },
    (g, W) => { // crates
      block(g, W, BODY, '#B9793F', '#7E4D28', '#D99A5A');
      every(W, 18, 0, (x) => {
        const w = Math.min(17, W - x); box(g, x, 1, 1, BODY - 2, '#7E4D28');
        line(g, x + 2, 3, x + w - 3, BODY - 4, '#8A5630'); line(g, x + 2, BODY - 4, x + w - 3, 3, '#8A5630');
        box(g, x + 1, 2, w - 1, 1, '#D99A5A'); box(g, x + 1, BODY - 3, w - 1, 1, '#D99A5A');
      });
    },
    (g, W) => { // counter with Lebkuchen hearts
      block(g, W, BODY, '#A92F35', '#741F2B', '#C9474A');
      box(g, 0, 0, W, 2, '#C28A4E');
      every(W - 9, 14, 4, (x) => { motif(g, ['.##.##.', '#..#..#', '#.....#', '.#...#.', '..#.#..', '...#...'], x, 4, Y.cream); });
    },
    (g, W) => { // beam with a garland of lights
      block(g, W, 6, '#7A4B2E', '#53301D', '#9E6A42');
      every(W, 3, 0, (x) => { const d = Math.round(Math.abs(Math.sin(x / 7)) * 4); box(g, x, 5 + d, 3, 2, x % 2 ? '#2E7D55' : '#1F5A41'); });
      every(W - 4, 9, 4, (x) => { const d = Math.round(Math.abs(Math.sin(x / 7)) * 4); box(g, x, 8 + d, 2, 2, ['#FFC83D', '#E5504C', '#7FD4E8'][(x / 9 | 0) % 3]); });
    },
  ],
  3: [
    (g, W) => { // log pile
      const n = Math.max(1, Math.round(W / 8)), s = W / n;
      box(g, 0, 0, W, 5, '#8A5532'); box(g, 0, 0, W, 1, '#B07A4A'); box(g, 0, 5, W, BODY - 5, '#59331F');
      for (let row = 0; row < 2; row++) for (let i = 0; i < n + row; i++) {
        const cx = i * s + (row ? 0 : s / 2), cy = 5 + row * 6;
        if (cx < 2 || cx > W - 2) continue;
        ellipse(g, cx, cy, s / 2, 3.6, '#A5683A'); ellipse(g, cx, cy, s / 2 - 1.2, 2.5, '#E0AE72'); ellipse(g, cx, cy, 1.5, 1, '#A5683A');
      }
    },
    (g, W) => { // snowy rock
      block(g, W, BODY, '#7C7F92', '#565A6E', '#A9ACBC');
      every(W - 8, 13, 3, (x) => { line(g, x, 4, x + 5, 8, '#565A6E'); line(g, x + 5, 8, x + 9, 6, '#A9ACBC'); });
      every(W - 4, 9, 5, (x) => box(g, x, BODY, 3, 1, '#565A6E'));
    },
    (g, W) => { // moss bank
      block(g, W, BODY, '#6E4A33', '#4A2F21', null);
      box(g, 0, 0, W, 4, '#5B9A4A'); box(g, 1, 0, W - 2, 1, '#8CC266');
      every(W - 3, 6, 1, (x) => { box(g, x, 4, 3, 1 + (x % 3), '#5B9A4A'); });
      every(W - 8, 17, 7, (x) => motif(g, ['.rrr.', 'rwrwr', '..c..', '..c..'], x, 6, null, { r: '#D24B45', w: Y.white, c: Y.cream }));
    },
    (g, W) => { // fallen trunk
      block(g, W, BODY - 2, '#8A5532', '#59331F', '#A86E42');
      every(W - 8, 7, 3, (x) => { box(g, x, 3 + (x % 4), 4, 1, '#59331F'); box(g, x + 2, 7 + (x % 3), 3, 1, '#A86E42'); });
      ellipse(g, W - 4, 5.5, 3.5, 5.5, '#E0AE72'); ellipse(g, W - 4, 5.5, 1.7, 3, '#B57A48');
    },
  ],
  4: [
    (g, W) => { // tiled roof ridge
      block(g, W, BODY, '#B0433A', '#76292B', '#D5695A');
      for (let j = 0; j < 4; j++) every(W, 6, (j % 2) * 3, (x) => { box(g, x + 1, 4 + j * 3, 4, 1, '#8A302F'); dot(g, x, 3 + j * 3, '#8A302F'); dot(g, x + 5, 3 + j * 3, '#8A302F'); });
      box(g, 0, 0, W, 2, '#D5695A'); every(W, 6, 2, (x) => box(g, x, 1, 2, 1, '#8A302F'));
    },
    (g, W) => { // dormer with lit windows
      block(g, W, BODY, '#4F62A0', '#323F70', '#7B90CC');
      every(W - 9, 18, 6, (x) => { box(g, x, 3, 8, 8, '#2A2050'); box(g, x + 1, 4, 6, 6, '#FFC94F'); box(g, x + 4, 4, 1, 6, '#2A2050'); box(g, x + 1, 7, 6, 1, '#2A2050'); dot(g, x + 2, 9, '#8A5532'); dot(g, x + 2, 8, '#8A5532'); });
    },
    (g, W) => { // flat copper roof
      block(g, W, 8, '#3F8F7A', '#2A6456', '#6FBCA2');
      every(W, 9, 4, (x) => box(g, x, 1, 1, 6, '#2A6456'));
      box(g, 3, 8, W - 6, 4, '#5A3458'); every(W - 10, 12, 6, (x) => box(g, x, 9, 4, 2, '#FFC94F'));
    },
    (g, W) => { // satellite deck: snowy slate with a dish underneath
      block(g, W, 6, '#6B6F94', '#484B6E', '#9EA2C4');
      every(W, 5, 2, (x) => dot(g, x, 3, '#484B6E'));
      every(W - 12, 34, 8, (x) => { line(g, x + 4, 6, x + 4, 13, '#9EA2C4'); ellipse(g, x + 6, 13, 5.5, 4, '#D8D8E6'); ellipse(g, x + 7, 12.5, 3.5, 2.4, '#AAAAC4'); dot(g, x + 8, 11, '#E5504C'); });
    },
  ],
  5: [
    (g, W) => { // bookshelf board
      block(g, W, 5, '#D79B55', '#9A6433', '#F2C27E');
      every(W - 6, 28, 5, (x) => { line(g, x, 5, x, 11, '#6E4428', 2); line(g, x, 10, x + 6, 5, '#6E4428'); });
      every(W - 24, 28, 12, (x) => { for (let i = 0; i < 5; i++) box(g, x + i * 2, 5 + (i % 3), 2, 6 - (i % 3), ['#A92F35', '#2F7D74', '#FFC83D', '#4C6FB0', '#2E7D55'][i]); });
    },
    (g, W) => { // armrest, knitted blanket on it
      block(g, W, BODY, '#2F7D74', '#1F564F', '#54A79B');
      every(W - 4, 8, 2, (x) => { line(g, x, 4, x + 3, 7, '#54A79B'); line(g, x + 4, 7, x + 7, 4, '#54A79B'); });
      box(g, 0, BODY - 4, W, 1, Y.cream); fringe(g, W, BODY, Y.cream, Y.cream);
    },
    (g, W) => { // chest of drawers
      block(g, W, BODY, '#8C4A34', '#5E2E22', '#B06A48');
      every(W - 18, 24, 3, (x) => { box(g, x, 3, 18, 7, '#A45A3E'); box(g, x, 9, 18, 1, '#5E2E22'); box(g, x + 7, 5, 4, 2, Y.gold); });
    },
    (g, W) => { // piano lid
      block(g, W, 9, '#23222B', '#101016', '#55545F');
      box(g, 2, 9, W - 4, 4, Y.white); every(W - 6, 3, 3, (x) => box(g, x, 9, 1, 4, '#A7A4AC'));
      every(W - 8, 7, 5, (x) => { if ((x / 7 | 0) % 3 !== 2) box(g, x, 9, 2, 2, '#101016'); });
    },
  ],
};

const INK = '#140E1E', WALK = '#FFF4D6';
const cache = new Map();

// A dark outline all round and a bright walking line on top: platforms read on any ground.
function outlined(src) {
  const W = src.width, H = src.height;
  const flat = (colour) => canvasOf(W, H, (g) => {
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = colour; g.fillRect(0, 0, W, H);
  });
  const ink = flat(INK);
  const top = flat(WALK), tg = top.getContext('2d');
  tg.globalCompositeOperation = 'destination-out';
  tg.drawImage(src, 0, 1);
  return canvasOf(W, H, (g) => {
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(ink, x, y);
    g.drawImage(src, 0, 0);
    g.drawImage(top, 0, 0);
  });
}
function cached(key, make) {
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 160) cache.clear();
    c = outlined(make());
    cache.set(key, c);
  }
  return c;
}
const bodyCanvas = (ch, skin, W, muted) => cached(`${ch}|${skin}|${W}|${muted}`, () => canvasOf(W + 2 * PADX, HH, (g) => {
  g.translate(PADX, PADY);
  SKINS[ch][skin](g, W);
  if (muted) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(138,130,128,.42)';
    g.fillRect(0, 0, W + 2 * PADX, HH);
  }
}));
const SPECIALS = new Set(['bounce', 'stapel', 'karton', 'sled', 'wippe']);
const specialCanvas = (p, W, world, k) => cached(`${p.kind}|${W}|${p.state === 'armed'}|${p.skin === 'saugi'}|${k.unit.toFixed(3)}`, () => canvasOf(W + 2 * PADX, HH, (g) => {
  g.translate(PADX, PADY);
  special(g, p, W, world, 0, k);
}));

// Snow lying on top: rows 0..2 with soft drips. grow 0..1 makes it thicker.
export function snowCap(g, W, seed, thick = 0, over = 1) {
  const r = rand(seed + 5);
  box(g, -over, -thick, W + 2 * over, 2 + thick, Y.snow);
  box(g, 1 - over, -thick - 1, W + 2 * over - 2, 1, Y.white);
  box(g, 1 - over, -thick - 2, W + 2 * over - 2, 1, '#140E1E');          // the outline goes over the snow
  box(g, -over, -thick - 1, 1, 1, '#140E1E'); box(g, W + over - 1, -thick - 1, 1, 1, '#140E1E');
  let x = -over;
  while (x < W + over - 2) {
    const w = 3 + Math.floor(r() * 5), h = 1 + Math.floor(r() * 3);
    box(g, x, 2, Math.min(w, W + over - x), h > 1 ? 1 : 0, Y.snow);
    if (h > 2 && x + 2 < W) box(g, x + 1, 3, Math.max(1, w - 3), 1, Y.snow);
    box(g, x + (w >> 1), 2 + (h > 1 ? 1 : 0), 1, 1, Y.snowShade);
    x += w + Math.floor(r() * 4);
  }
}

function lantern(g, x, now) {
  const flick = Math.sin(now * 2 + x) > 0 ? 1 : 0;
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {    // a knitted glow in the fog
    const d = Math.hypot(i, j);
    if (d > 3 && d < 6 + flick && ((i + j) & 1) === 0 && (d < 4.6 || (i & 1))) dot(g, x + i, -10 + j, '#FFE7A0');
  }
  box(g, x, -7, 1, 7, '#3A3540'); box(g, x - 2, -12, 5, 5, '#3A3540');
  box(g, x - 1, -11, 3, 3, Math.sin(now * 3 + x) > -0.6 ? '#FFD75E' : '#FFB23A');
  box(g, x - 2, -13, 5, 1, '#A92F35'); dot(g, x, -14, '#A92F35');
  box(g, x - 2, -15, 5, 1, '#FFF4D6'); box(g, x - 1, -16, 3, 1, '#FFF4D6');
}

function special(g, p, W, world, now, k) {
  const H = Math.round;
  switch (p.kind) {
    case 'cap': {                      // thin, pale, moth-eaten wool
      box(g, 0, 0, W, 8, '#D6D2DC'); box(g, 0, 0, W, 2, '#EFEDF3'); box(g, 0, 6, W, 2, '#B3AEBD');
      for (let x = 0; x < W; x++) { const t = x % 7, d = [3, 2, 1, 0, 0, 1, 2][t]; if (d) box(g, x, 8, 1, d, '#B3AEBD'); }
      const r = rand(W * 7 + 3);
      for (let x = 4; x < W - 5; x += 9) {
        const y = 3 + Math.floor(r() * 3);
        box(g, x, y, 3, 2, '#3A3348'); box(g, x + 1, y - 1, 2, 1, '#3A3348'); dot(g, x + 3, y + 1, '#3A3348');
      }
      return true;
    }
    case 'bounce': {                   // a bulging striped trampoline
      for (let x = 0; x < W; x++) {
        const t = (x + 0.5) / W, bulge = H(3 * Math.sin(t * Math.PI));
        const red = (x / 4 | 0) % 2 === 0;
        box(g, x, -bulge + (p.state === 'armed' ? 2 : 0), 1, 11 + bulge, red ? '#D8372C' : '#FFF6E8');
        dot(g, x, -bulge + (p.state === 'armed' ? 2 : 0), red ? '#FF8A72' : '#FFFFFF');
      }
      box(g, 1, 11, W - 2, 2, '#5A2430');
      every(W - 8, 12, 6, (x) => {                 // "up you go"
        for (const [dy, c] of [[1, '#140E1E'], [0, '#FFD45C']]) for (const d of [0, 4]) line(g, x - 3, 5 + d + dy, x, 2 + d + dy, c), line(g, x, 2 + d + dy, x + 3, 5 + d + dy, c);
      });
      for (const x of [3, W - 8]) for (let j = 0; j < 8; j++) box(g, x + (j % 2) * 2, 13 + j, 4, 1, '#C9C6D0');
      return true;
    }
    case 'stapel': {                   // parcels with bows
      const cols = [['#8B5BD6', '#FFD45C'], ['#2FA56A', '#FFF6E8'], ['#3F7FD0', '#FF9FB8'], ['#E8A02F', '#2F6B9A']];
      let x = 0, i = 0;
      while (x < W) {
        let w = 15 + ((i * 7) % 9);
        if (W - x - w < 12) w = W - x;
        const [a, b] = cols[i % 4], h = BODY - (i % 2);
        box(g, x, 0, w - 1, h, a); box(g, x, h - 2, w - 1, 2, 'rgba(0,0,0,.25)');
        box(g, x + (w >> 1) - 2, 0, 3, h, b); box(g, x, 5, w - 1, 2, b);
        motif(g, ['##...##', '#.#.#.#', '.#####.', '..#.#..'], x + (w >> 1) - 4, -4, b);
        x += w; i++;
      }
      return true;
    }
    case 'karton': {                   // cardboard box standing on the ground below
      const h = H(34 / k.unit);
      box(g, 0, 0, W, h, '#C39460'); box(g, W - 4, 1, 3, h - 2, '#A67A4C');
      box(g, 0, 0, W, 1, '#E3BC86');
      box(g, -3, -1, 6, 2, '#E3BC86'); box(g, W - 3, -1, 6, 2, '#E3BC86');   // flaps
      box(g, 1, h - 1, W - 2, 1, '#8A633D');
      box(g, (W >> 1) - 1, 0, 3, 5, '#8A633D');
      if (W >= 16) motif(g, ['#...#', '##.##', '#####', '#.#.#', '#####'], (W >> 1) - 2, h - 8, '#8A633D');
      return true;
    }
    case 'sled': {
      if (p.skin === 'saugi') {        // the vacuum, off duty and half asleep
        box(g, 2, 0, W - 4, 2, '#F2F0F6'); box(g, 0, 2, W, 6, '#8F8C99'); box(g, 1, 1, W - 2, 1, '#C9C6D0');
        box(g, 1, 8, W - 2, 1, '#5A5766'); box(g, W - 3, 2, 3, 6, '#2A1C33');
        const fx = W - 18;
        box(g, fx, 2, 14, 5, '#17131F');
        for (const x of [fx + 2, fx + 9]) { box(g, x, 4, 4, 1, '#3B8F93'); box(g, x + 1, 5, 2, 1, '#7CF0EC'); }
        for (const x of [4, W - 11]) { box(g, x, 9, 7, 2, '#17131F'); box(g, x + 2, 9, 3, 1, '#8F8C99'); }
        dot(g, 4, 4, '#7CF0EC');
        return true;
      }
      box(g, 0, 0, W, 2, '#C9925A'); box(g, 0, 2, W, 2, '#A5683A');
      every(W - 4, 12, 4, (x) => box(g, x, 4, 2, 5, '#8A5532'));
      box(g, 2, 9, W - 2, 2, '#A92F35'); box(g, W - 2, 4, 2, 6, '#A92F35'); box(g, W - 5, 3, 3, 2, '#A92F35');
      return true;
    }
    case 'wippe': {
      const h = H(22 / k.unit), tilt = p.state === 'armed' ? 2 : -1;
      for (let x = 0; x < W; x++) box(g, x, H(tilt * ((x / W) - 0.5) * 2), 1, 2, x % 6 < 3 ? '#C9925A' : '#A5683A');
      for (let j = 2; j < h + 1; j++) box(g, (W >> 1) - j, j, 2 * j + 1, 1, '#6E4428');
      return true;
    }
    default:
      return false;
  }
}
// ice looks the same everywhere: bright, glassy, with a mirrored highlight
const iceCanvas = (W) => cached(`ice|${W}`, () => canvasOf(W + 2 * PADX, HH, (g) => {
  g.translate(PADX, PADY);
  block(g, W, BODY, '#9CEBFA', '#3FA9D6', '#FFFFFF');
  box(g, 1, 1, W - 2, 2, '#E8FDFF'); box(g, 2, 7, W - 4, 1, '#FFFFFF'); box(g, 2, 8, W - 4, 1, '#C8F6FF');
  every(W - 8, 12, 4, (x) => { line(g, x, 6, x + 4, 2, '#FFFFFF'); line(g, x + 2, 12, x + 6, 9, '#C8F6FF'); });
}));

// a thin springy branch that gives where she stands
function branch(g, p, W, world, k) {
  const rel = world.cat.platId === p.id ? (world.cat.x - p.x) / k.unit : null;
  for (let x = 0; x < W; x++) {
    const y = rel === null ? 0 : Math.round(4 * Math.exp(-(((x - rel) / 14) ** 2)) * Math.min(1, x / 8));
    box(g, x, y - 1, 1, 6, '#140E1E'); box(g, x, y, 1, 1, '#C9F29A'); box(g, x, y + 1, 1, 3, '#3FAE55'); box(g, x, y + 4, 1, 1, '#1F6B3A');
    if (x % 5 < 3 && x > 2) box(g, x, y + 5, 1, 4 - (x % 5), '#2E8B48');
  }
  box(g, -1, 0, 2, 5, '#8A5532');
}

// pale wool that comes apart from the left while she is on it
function crumbly(g, p, W, world, now, k) {
  const armed = p.state === 'armed', falling = p.state === 'falling';
  const crack = p.crack ?? (falling ? 1 : armed ? Math.min(1, p.t / (p.delay || 0.6)) : 0);
  const shiver = Math.floor(now * (armed ? 22 : 5) + p.id) % (armed ? 2 : 4) === 0 ? 1 : 0;
  const c = cached(`cap|${W}`, () => canvasOf(W + 2 * PADX, HH, (cg) => { cg.translate(PADX, PADY); special(cg, p, W, world, now, k); }));
  const gone = Math.round(crack * (c.width));
  if (gone < c.width) g.drawImage(c, gone, 0, c.width - gone, HH, -PADX + gone + shiver, -PADY, c.width - gone, HH);
  for (let x = 0; x < gone; x += 3) {          // loose tufts dropping away
    const age = (gone - x) / 3 + (falling ? p.t * 14 : 0);
    const drop = Math.round(age * age * 0.35) + ((x * 7) % 3);
    if (drop < 70) for (let j = 0; j < 16; j += 5) g.drawImage(c, x, PADY - 2 + j, 3, 3, -PADX + x + ((x + j) % 3) - 1, j - 2 + drop + j, 3, 3);
  }
  for (let i = 0; i < 4; i++) {                // threads hanging from what is left
    const x = Math.round((W - 6) * (i + 0.5) / 4) + 2;
    if (x + PADX < gone) continue;
    const len = 6 + ((i * 5) % 7), sway = Math.sin(now * 3 + i + p.id) * 2;
    line(g, x, 9, x + Math.round(sway), 9 + len, '#E4E0EA');
    dot(g, x + Math.round(sway), 10 + len, '#B3AEBD');
  }
}

export function drawPlatform(g, p, world, now, k) {
  if (p.state === 'gone') return;
  const W = Math.max(4, Math.round(p.w / k.unit));
  const has = (id) => world.weather === id || world.weather2 === id;
  let ch = chapterOf(p.door || world.door || 1);
  const muted = ch === 6;
  if (muted) ch = 1 + (p.id % 5);
  const falling = p.state === 'falling';

  if (p.kind === 'cap') crumbly(g, p, W, world, now, k);
  else if (p.kind === 'branch') branch(g, p, W, world, k);
  else if (SPECIALS.has(p.kind)) {
    // trampoline and parcels wobble, so they are told apart from the calm solid ground
    const wob = p.kind === 'bounce' ? Math.floor(now * 6 + p.id) % 6 === 0 ? -1 : 0 : 0;
    const sway = p.kind === 'stapel' ? Math.round(Math.sin(now * 5 + p.id) * 0.8) : 0;
    g.drawImage(specialCanvas(p, W, world, k), -PADX + sway, -PADY + wob);
  } else if (p.role === 'arena') {
    // endless flat ground in the chapter's yarn
    box(g, 0, 0, W, 26, ['#2E6B4C', '#8A5A3A', '#2E5A4A', '#4A4478', '#7A4230'][ch - 1]);
    box(g, 0, 0, W, 1, '#FFFFFF33'); box(g, 0, 3, W, 1, Y.cream); box(g, 0, 13, W, 1, Y.cream);
    crosses(g, W + 4, 6, Y.cream);
    every(W, 4, 0, (x) => box(g, x, 15, 2, 11, 'rgba(0,0,0,.22)'));
    box(g, 0, -1, W, 1, INK); box(g, 0, 0, W, 1, WALK);
  } else if (p.ice) g.drawImage(iceCanvas(W), -PADX, -PADY);
  else g.drawImage(bodyCanvas(ch, p.skin & 3, W, muted), -PADX, -PADY);

  // ---- weather and state on top ----
  if (p.skin === 'saugi') {
    const riding = world.cat.platId === p.id;
    if (riding) for (let i = 0; i < 3; i++) {                     // hearts
      const t = (now * 0.7 + i / 3) % 1;
      motif(g, ['.#.#.', '#####', '.###.', '..#..'], Math.round(W * 0.2 + i * W * 0.28 + Math.sin(now * 3 + i * 2) * 2), -38 - Math.round(t * 16), t < 0.75 ? '#FF8AA0' : '#C96A80');
    }
    return;
  }
  if (p.kind === 'solid' && !p.ice && (has('schnee') || has('frost') || (ch === 1 && !muted))) {
    snowCap(g, W, p.id, has('schnee') && world.cardT <= 0 ? 1 : 0);
  }
  if (p.ice) {                          // travelling glint and sparkles
    const s = Math.floor(now * 26 + p.id * 17) % Math.max(8, W + 30);
    if (s < W) { dot(g, s, 0, Y.white); dot(g, s, -1, Y.white); dot(g, s - 1, 0, Y.white); dot(g, s + 1, 0, Y.white); }
    every(W - 6, 17, 5, (x) => { if ((Math.floor(now * 3) + x) % 3 === 0) { box(g, x, -5, 1, 3, Y.white); box(g, x - 1, -4, 3, 1, Y.white); } });
    every(W - 2, 9, 3, (x) => box(g, x, BODY, 1, 1 + (x % 3), '#9CEBFA'));
  }
  if ((has('niesel') || has('tau')) && !p.ice && (p.kind === 'solid' || p.kind === 'karton')) {   // puddles
    every(W - 9, 23, 6, (x) => { const w = 7 + (x % 5); box(g, x, 0, w, 1, '#8FB8E0'); box(g, x + 1, 1, w - 2, 1, '#5F86B8'); dot(g, x + 2 + Math.floor(now * 3 + x) % (w - 3), 0, Y.white); });
  }
  if (has('frost') && !p.ice && (p.kind === 'solid' || p.kind === 'sled')) {   // icicles under the edge
    every(W - 3, 6, 2, (x) => { const h = 2 + ((x * 13) % 6), y = p.kind === 'solid' || p.kind === 'cap' ? BODY : 6; box(g, x, y, 2, Math.ceil(h / 2), Y.iceLight); box(g, x, y + Math.ceil(h / 2), 1, Math.floor(h / 2) + 1, Y.ice); });
  }
  if (has('tau') && p.kind !== 'karton') {   // drops under the edge
    every(W - 4, 17, 5, (x) => { const t = (now * 0.8 + x * 0.137) % 1; box(g, x, 13 + Math.floor(t * t * 16), 1, 2, '#9FD8EA'); });
  }
  if (p.bulb) {                         // lamp hanging below
    const x = Math.max(3, W >> 1), y = p.kind === 'solid' || p.kind === 'cap' ? BODY : 6, lit = p.bulb === 2;
    every(W - 4, 11, 3, (bx) => {
      box(g, bx, y, 1, 3, '#2E2A36');
      box(g, bx - 1, y + 3, 3, 3, lit ? ['#FFD75E', '#FF7A6B', '#86E0B0'][(bx / 11 | 0) % 3] : '#6F6878');
      if (lit) dot(g, bx, y + 4, Y.white);
    });
    void x;
  }
  if (has('nebel') && p.role !== 'arena') { lantern(g, 2, now); lantern(g, W - 3, now); }
}
