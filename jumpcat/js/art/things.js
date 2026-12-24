// Everything that lies, stands, hangs or flies in the world (spec 3.4), as pixel-set sprites.
// drawThing(g, e, world, now, k): (0, 0) is the entity's anchor stitch (bottom centre).
import { Grid, putGrid, sprite, put, line, text, memo } from './sprite.js';
import { canvasOf, rand } from './yarn.js';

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
const STAR = [
  [
    '.....K.....',
    '....KoK....',
    'KKKKoWoKKKK',
    'KooooWooooK',
    '.KoyWWWyoK.',
    '..KoWWWoK..',
    '.KoyWWWyoK.',
    'KooooWooooK',
    'KKKKoWoKKKK',
    '....KoK....',
    '.....K.....',
  ],
  [
    '.....K.....',
    '....KyK....',
    'KKKKyWyKKKK',
    'KyyyyWyyyyK',
    '.KyWWWWWyK.',
    '..KyWWWyK..',
    '.KyWWWWWyK.',
    'KyyyyWyyyyK',
    'KKKKyWyKKKK',
    '....KyK....',
    '.....K.....',
  ],
].map((rows) => { const G = new Grid(13, 13, 0, 0); G.stamp(rows, 1, 1); G.outline('L'); return sprite(G.c.map((r) => r.join('')), { ...P, L: '#FFFFFF' }); });
const ICONS = {
  milch: ['...KKK...', '...KjK...', '..KKKKK..', '.KWWWWWK.', '.KjjjjjK.', '.KWEWEWK.', '.KWWnWWK.', '.KWWWWWK.', '.KKKKKKK.'],
  karton: ['KK.....KK', 'KhK...KhK', '.KhKKKhK.', 'KKKKKKKKK', 'KbbbbbbbK', 'KbEbbbEbK', 'KbbbEbbbK', 'KBBBBBBBK', 'KKKKKKKKK'],
  minze: ['....g....', '..g.g.g..', '..gglgg..', '...glg...', 'gg.glg.gg', 'gllgggllg', '.gglllgg.', '...ggg...', '....G....'],
  lametta: ['..K...K..', '.KjK.KjK.', '..K.j.K..', 'mjmjmjmjm', '.j.m.j.m.', 'jm.j.m.jm', '.j.m.j.m.', 'm..j.m..j', '...m.....'],
};
// the same round golden frame for every power-up (15 stitches)
const medallion = (id) => made('med' + id, 17, 17, 8, 16, (G) => {
  G.ellipse(0.5, -7.5, 8, 8, 'K'); G.ellipse(0.5, -7.5, 7, 7, 'y'); G.ellipse(0.5, -7.5, 5.8, 5.8, 'W');
  G.stamp(ICONS[id], -4, -12);
  G.set(-5, -11, 'W'); G.set(-4, -12, 'W');
});

// ---------- standing hazards, about 9 x 11 ----------
const GNOME = S([
  '......KK......',
  '.....KqqK.....',
  '....KqqqqK....',
  '...KqqqqqqK...',
  '..KKKKKKKKKK..',
  '..KaKKppKKaK.K',
  '..KappEppEpKaK',
  '..KaaaKKKaaKaK',
  '.KqaaKWKWKaqzK',
  '.KqqaaaaaaqKzK',
  '.KqqqqqqqqqKAK',
  '..KAAAKKAAAKAK',
  '..KKKKKKKKKKKK',
]);
const POT = [0, 1].map((f) => made('pot' + f, 18, 18, 9, 18, (G) => {
  G.stamp(['KK.K.KK.K.KK', 'KqKqKqKqKqKK', '.KAAAAAAAAK.', 'KAKKAAAAKKAK', 'KAArKAAKrAAK', 'KAAAAAAAAAAK', '.KAKWKWKWAK.', '..KAAAAAAK..', '...KKKKKK...'], -6, -9);
  for (let i = 0; i < 4; i++) for (let y = 0; y < 3; y++) G.set(-5 + i * 3 + ((y + f + i) % 2), -11 - y, y > 1 ? 'q' : 'r');
}));
const HEDGEHOG = S([
  '..K..K..K......',
  '..KK.KK.KK.K...',
  'K.KAKKAKKAKKK..',
  'KKAAKAAKAAAAKK.',
  '.KAAAAAAAKKbbbK',
  'KKAAKAAKAAbKKbK',
  '.KAAAAAAAAbrEbKK',
  'KKAAAAAAAbbbbbEK',
  '.KKAAAAAbbKWKKK.',
  '..KKK.KKKKK.KK..',
]);
const AERIAL_ROWS = [
  'K..K..K..K..K',
  'mmmmmmmmmmmmm',
  'K..K..a..K..K',
  '......a......',
  '...mmmmmmm...',
  '......a......',
  '.....mmm.....',
  '......a......',
  '......a......',
  '.....KaK.....',
  '....KrrrK....',
  '....KqqqK....',
];
const AERIAL = () => made('aerial', 17, 16, 8, 14, (G) => { G.stamp(AERIAL_ROWS, -6, -12); G.outline('K'); });
const ROCKET = S([
  '.....y.....',
  '....KrK....',
  '...KrWrK...',
  '..KrrrrrK..',
  '..KKKKKKK..',
  '...KWjWK...',
  '...KjWjK...',
  '...KWjWK...',
  '...KjWjK...',
  '..KKKKKKK..',
  '..K..B..K..',
  '.....B.....',
]);
function candles(n, f) {
  return made(`candle${n}.${f}`, 6 * n + 14, 24, 3 * n + 7, 24, (G) => {
    const w = 5 * n;
    for (let i = 0; i < n; i++) {
      const x = -R(w / 2) + i * 5, h = 7 + ((i * 2 + n) % 3);
      G.stamp(f ^ (i & 1) ? ['.r...', '.rr.r', 'rrorr', 'royor', '.ror.'] : ['...r.', 'r.rr.', 'rrorr', 'royor', '.ror.'], x, -h - 7);
      G.rect(x + 1, -h - 2, 3, h - 1, 'q'); G.rect(x + 1, -h - 2, 1, h - 1, 'r');
      G.set(x + 1, -h, 'K'); G.set(x + 3, -h, 'K'); G.set(x + 2, -h + 1, 'y'); G.set(x + 2, -h - 3, 'K');
    }
    G.rect(-R(w / 2) - 1, -3, w + 3, 2, 'A');
    for (let x = -R(w / 2) - 1; x < w / 2 + 2; x += 3) G.set(x, -4, 'K');
    G.outline('K');
  });
}
const snowHill = () => made('huegel', 20, 14, 10, 14, (G) => {        // a clump of ice spikes
  G.poly([[-8, 0], [-6, -8], [-3, -3], [0, -12], [3, -4], [6, -9], [8, 0]], 'j');
  G.poly([[-4, 0], [-2, -4], [0, -9], [2, -3], [4, 0]], 'I');
  G.set(-3, -2, 'K'); G.set(2, -2, 'K'); G.set(-2, -1, 'K'); G.set(1, -1, 'K');
  G.outline('K');
});

// ---------- falling hazards, about 7 x 11 ----------
const DROP = {
  zapfen: S(['KKKKKKKKK', 'KWWiiiIIK', '.KWiiiIK.', '.KWiiIIK.', '..KWiIK..', '..KWiIK..', '..KWiIK..', '...KiK...', '...KiK...', '...KIK...', '....K....']),
  herz: S(['.KKK.KKK.', 'KZZZKZZZK', 'KZKZZZKZK', 'KZrKZKrZK', 'KZZZKZZZK', 'KZWKWKWZK', '.KZZKZZK.', '..KZKZK..', '...KZK...', '....K....']),
  snow: S(['.K..KK..K.', 'KsKKssKKsK', 'KssssssssK', 'KKKssssKKK', 'KsrKssKrsK', 'KssssssssK', 'KsKWKWKWsK', '.KKKKKKKK.']),
  ziegel: S(['..KKKKKKK', '..KrrrrqK', '.KrrrrrqK', '.KrrrrrqK', 'KrrrrrqK.', 'KrrrrrqK.', 'KqqqqqqK.', 'KKKKKKKK.']),
  kugel: S(['...KKK...', '...KyK...', '..KKKKK..', '.KrrrrrK.', 'KrWWrrrrK', 'KrWrrrrrK', 'KyWyWyWyK', 'KrrrrrrqK', 'KrrrrrqqK', '.KqqqqqK.', '..KKKKK..']),
  nadeln: S(['....g....', '..g.g.g..', '.gGgGgGg.', 'gGgGzGgGg', 'GgGzGzGgG', '.GzGgGzG.', '..G.z.G..', '....z....']),
  knoedel: S(['.K.KKKKK.K.', 'KBKBBBBBKBK', 'KBBBBBBBBBK', 'KBKKBBBKKBK', 'KBByrBryBBK', 'KBBBBBBBBBK', 'KBKWKWKWKBK', '.KKBBBBBKK.', '...KKKKK...']),
};
const bigBauble = () => made('bigkugel', 20, 22, 10, 22, (G) => {
  G.ellipse(0, -7, 6.5, 6.5, 'r'); G.ellipse(2, -5, 3.5, 3.5, 'q'); G.ellipse(0, -7, 4.5, 3.5, 'r');
  for (let x = -6; x < 6; x++) G.set(x, -7 + (x & 1), 'y');
  G.stamp(['KK....KK', '.KKK.KKK', '..yK.Ky.'], -4, -11); G.stamp(['K.K.K.K'], -3, -5); G.rect(-2, -15, 4, 2, 'y'); G.set(-1, -16, 'y'); G.outline('K');
});

// ---------- pulse hazards (off / warn / on), about 10 x 20 ----------
const DOG = S([
  '.KKK......KKK.',
  'KBBBK....KBBBK',
  'KBBBbKKKKbBBBK',
  'KBBbbbbbbbbBBK',
  'KBKbEbbbbEbKBK',
  '.KKbbbbbbbbKK.',
  '..KbbhhhhbbK..',
  '..KbhhEEhhbK..',
  '..KbhEEEEhbK..',
  '..KbhEnnEhbK..',
  '...KbEnnEbK...',
  '....KKKKKK....',
  '...KrryrrrK...',
  '...KbbbbbbK...',
]);
const OWL = S([
  '.KK......KK.',
  'KBBK....KBBK',
  'KBBBKKKKBBBK',
  'KBWWWBBWWWBK',
  'KWWEWBBWEWWK',
  'KBWWWooWWWBK',
  'KBBBBooBBBBK',
  'KBhhBBBBhhBK',
  'KBhhhhhhhhBK',
  '.KBhBhhBhBK.',
  '..KooKKooK..',
]);
const COCK = S([
  '....KrrK....',
  '...KrrK.....',
  '..KWWKK.....',
  '.ooWEWK..KK.',
  '..KWWWK.KggK',
  '...KWWWKggGK',
  '..KWWWWWWgGK',
  '..KWWWSWWWK.',
  '...KWWWWWK..',
  '....KKoKK...',
  '.....KoK....',
]);
const HAND = S([
  '...KK.......',
  '..KhhK......',
  '..KhhK.KK...',
  '..KhhKKhhKK.',
  '..KhhKhhKhhK',
  'KKKhhhhhhhhK',
  'KhhhhhhhhhhK',
  '.KhhhhhhhhhK',
  '..KhhhhhhhK.',
  '...KrrrrrK..',
  '...KWrWrWK..',
  '...KrrrrrK..',
]);
function pulse(g, e, ch, now) {
  const st = e.state, on = st === 'on', warn = st === 'warn';
  const jit = warn ? (Math.floor(now * 20) % 2 ? 1 : -1) : 0;
  const rise = on ? R(Math.min(1, e.t * 9) * 20) : warn ? 9 : 1;
  if (warn && ch !== 5) text(g, '!', jit, -13, P.r, { scale: 2 });
  if (ch === 2) {                           // steam jet from a kettle
    g.fillStyle = P.A; g.fillRect(-5, -3, 10, 3); g.fillStyle = P.m; g.fillRect(-4 + jit, -4, 8, 2);
    for (let y = 4; y < rise; y++) {
      const w = 2 + Math.min(4, y >> 2);
      g.fillStyle = (y + Math.floor(now * 24)) % 3 ? P.W : P.S;
      g.fillRect(-w + R(Math.sin(y * 0.8 - now * 20) * 1.5), -y - 1, w * 2, 1);
    }
  } else if (ch === 5) {                    // "Finger weg!": the hand slaps up
    put(g, HAND, jit, -rise + 12, { rows: [0, Math.min(12, rise)] });
    if (warn) text(g, '!', 0, -13, P.r, { scale: 2 });
    if (on) { g.fillStyle = P.r; for (const [x, y] of [[-8, -rise], [-9, -rise + 4], [8, -rise - 1], [9, -rise + 4]]) g.fillRect(x, y, 2, 1); }
    g.fillStyle = P.q; g.fillRect(-6, -2, 12, 2);
  } else {
    const head = ch === 1 ? DOG : ch === 3 ? OWL : ch === 4 ? COCK : null;
    // a dark hole / gate / bin it comes out of
    g.fillStyle = P.K; g.fillRect(-7, -5, 14, 5);
    if (ch === 6) {                         // bottle bank lid
      g.fillStyle = P.G; g.fillRect(-7, -9, 14, 9); g.fillStyle = P.g; g.fillRect(-7, -9, 14, 2);
      if (rise > 6) { g.fillStyle = P.l; g.fillRect(-2 + jit, -rise, 4, rise - 9); g.fillRect(-1 + jit, -rise - 3, 2, 3); g.fillStyle = P.W; g.fillRect(-2 + jit, -rise + 4, 4, 2); }
      g.fillStyle = P.A; g.fillRect(-7, -10 - (on ? 4 : warn ? 1 : 0), 6, 2);
    } else {
      const h = head.h, top = Math.min(h, rise);
      if (on && rise > h) { g.fillStyle = ch === 1 ? P.b : ch === 3 ? P.B : P.a; g.fillRect(-3, -rise + h, 6, rise - h); }
      put(g, head, jit, -rise + h, { rows: [0, top] });
      g.fillStyle = ch === 1 ? P.z : P.B;
      for (let x = -7; x < 8; x += 3) g.fillRect(x, -4, 2, 4);
      g.fillRect(-7, -3, 15, 1);
      if (on && ch === 1) text(g, 'WAU!', 0, -rise - 2, P.K);
      if (on && ch === 3) text(g, 'HUH', 0, -rise - 2, P.K);
    }
  }
  if (st === 'off' && e.t > 0.8 && ch !== 2 && ch < 5) { g.fillStyle = P.W; g.fillRect(-2, -7, 1, 1); g.fillRect(2, -7, 1, 1); }
}

// ---------- small things ----------
const CUPS = {
  topf: S(['...n....', '.nnynn..', '..nnn...', '...g....', '.zzzzzz.', '.KbbbbK.', '..KbbK..', '..KKKK..']),
  kugel: S(['...y....', '..KKK...', '.KjjjK..', 'KjWjjjK.', 'KjjjjjK.', 'KyjyjyK.', '.KjjjK..', '..KKK...']),
  tasse: S(['.S..S...', '..S..S..', 'KKKKKK..', 'KrrrrKKK', 'KWrWrK.K', 'KrWrrKKK', 'KrrrrK..', '.KKKK...']),
  wurst: S(['...KKK..', '..KzzzK.', '.KzhzK..', 'KzzzK...', 'KzzK....', 'KWWWWWWK', '.KWWWWK.', '..KKKK..']),
  zapf: S(['...KK...', '..KBBK..', '.KBbBbK.', '.KbBbBK.', '.KBbBbK.', '.KbBbBK.', '..KBbK..', '...KK...']),
  pilz: S(['..KKKK..', '.KrrWrK.', 'KrWrrrrK', 'KrrrrWrK', '.KKKKKK.', '..KWWK..', '..KWWK..', '..KKKK..']),
  flasche: S(['..KK....', '..KggK..', '..KgK...', '.KgggK..', '.KWWWK..', '.KWrWK..', '.KgggK..', '.KKKKK..']),
  vase: S(['.n.y.n..', '..gggg..', '...gg...', '..KjjK..', '...KK...', '..KjWK..', '.KjjWjK.', '..KKKK..']),
  koenig: S(['.y.y.y..', '.yyyyy..', '.KhhhK..', '.KEhEK..', '.KWWWK..', 'KvWyWvK.', 'KvvyvvK.', 'KKKKKKK.']),
  pfanne: S(['........', '........', '........', 'BB......', '.BBKKKKK', '...KyyyK', '...KyoyK', '...KKKKK']),
};
const CUP_BY_CHAPTER = [['topf', 'kugel', 'topf', 'kugel'], ['tasse', 'wurst', 'tasse', 'wurst'], ['zapf', 'pilz', 'zapf', 'pilz'], ['flasche', 'ziegelchen', 'flasche', 'flasche'], ['tasse', 'vase', 'koenig', 'kugel'], ['flasche', 'pfanne', 'flasche', 'pfanne']];
CUPS.ziegelchen = S(['........', '..KKKKKK', '.KrrrrqK', '.KrrrrqK', 'KrrrrqK.', 'KrrrrqK.', 'KqqqqqK.', 'KKKKKKK.']);
const ROBIN = [
  S(['..KKK...', '.KBBBK..', '.KBEBooo', 'KKrrBK..', 'KBrrrBKK', 'KBBrrBBK', '.KKKKKK.', '..o..o..']),
  S(['........', '..KKK...', '.KBBBK..', '.KBEBooo', 'KKrrBKKK', 'KBBrrBBK', '.KKKKKK.', '..o..o..']),
];
const PICKLE = S([
  '..KKKKKKKK..',
  '.KllgggggGK.',
  'KlgEgggEgGgK',
  'KggggEEgggGK',
  '.KGGgGGGgGK.',
  '..KKKKKKKK..',
]);
const DOUGH = S([
  '...KKK..',
  '.KKhhhK.',
  'KhWhhhhK',
  'KhhhhhhhK',
  'KbhhzhhbK',
  '.KKKKKKK.',
]);
const HEAP = made('haufen', 20, 9, 10, 9, (G) => {
  G.ellipse(-3, 0, 4.5, 4.5, 'W'); G.ellipse(3, 0, 5.5, 5.5, 'W'); G.rect(-10, 0, 20, 6, '.');
  G.ellipse(4, -0.5, 3, 2, 'S'); G.rect(-10, 0, 20, 6, '.');
  G.set(-3, -3, 'y'); G.set(2, -4, 'y'); G.set(5, -3, 'y'); G.outline('K');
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
// Detlef's snowballs; they turn while rolling.
function snowball(size, f) {
  const r = size === 'B' ? 10 : 5.7;
  return made(`ball${size}${f}`, 26, 26, 13, 24, (G) => {
    G.ellipse(0, -r, r, r, 'W');
    G.ellipse(r * 0.22, -r * 0.78, r * 0.62, r * 0.62, 'S'); G.ellipse(-r * 0.08, -r * 1.08, r * 0.66, r * 0.66, 'W');
    const a = -f * Math.PI / 4;
    for (const [d, q] of [[0.62, 0], [0.4, 2.3], [0.7, 4.1]]) {
      const x = R(Math.cos(a + q) * r * d - 0.5), y = R(-r + Math.sin(a + q) * r * d - 0.5);
      G.rect(x, y, size === 'B' ? 2 : 1, size === 'B' ? 2 : 1, 's');
    }
    if (size === 'B') G.stamp(['B...B', '.B.B.', '..B..'], R(Math.cos(a + 1) * 6) - 2, R(-r + Math.sin(a + 1) * 6) - 1);
    G.outline('K');
  });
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
  for (let x = -18; x <= 18; x++) {
    const y = -3 + R(Math.sin(x * 0.55 + wig) * 1.7);
    g.fillStyle = P.K; g.fillRect(x, y - 1, 1, 4);
    g.fillStyle = (x + 40) % 8 < 4 ? '#3FBF86' : P.y; g.fillRect(x, y, 1, 2);
  }
  g.fillStyle = P.y; g.fillRect(-19, -5, 3, 2); g.fillRect(17, -2, 3, 2);
}

function umbrella(g, used, now) {
  const sway = R(Math.sin(now * 1.5));
  for (let x = -20; x <= 20; x++) {
    const top = -30 + R(x * x / 52), scallop = 2 - Math.abs(((x + 20) % 10) - 5) / 2.5;
    const bottom = -23 + R(x * x / 110) - R(Math.max(0, scallop - 0.4));
    const panel = Math.floor((x + 20) / 10) % 2;
    g.fillStyle = used ? (panel ? P.a : P.m) : panel ? '#3566B0' : '#E8B93C';
    if (bottom > top) g.fillRect(x + sway, top, 1, bottom - top);
    g.fillStyle = P.K; g.fillRect(x + sway, top - 1, 1, 1); g.fillRect(x + sway, Math.max(bottom, top), 1, 1);
  }
  g.fillStyle = P.K; g.fillRect(sway, -33, 1, 3);
  g.fillStyle = P.B; g.fillRect(sway, -23, 1, 22); g.fillRect(sway - 3, -2, 4, 1); g.fillRect(sway - 3, -4, 1, 2);
}

function puff(g, e, now) {                  // warm chimney air: rising wisps
  g.fillStyle = P.K; g.fillRect(-8, -3, 16, 3); g.fillStyle = P.q; g.fillRect(-7, -2, 14, 2);
  for (let i = 0; i < 28; i++) {
    const t = (now * 0.45 + i * 0.173) % 1, x = ((i * 7) % 17) - 8 + R(Math.sin(now * 3 + i) * 2), y = -4 - R(t * 74);
    g.fillStyle = i % 3 ? P.S : P.W;
    const s = 1 + (i % 3 === 0 ? 1 : 0);
    g.fillRect(x, y, 1 + s, 1); g.fillRect(x - 1, y + 1, 1, 1 + s); g.fillRect(x + 1 + s, y - 1, 1, 1);
  }
  g.fillStyle = P.y;
  for (let i = 0; i < 4; i++) { const y = -8 - R(((now * 0.7 + i / 4) % 1) * 66); g.fillRect(-2, y + 1, 1, 1); g.fillRect(-1, y, 2, 1); g.fillRect(1, y + 1, 1, 1); }   // up arrows
}

function faden(g, e, now, reduced) {       // the loose end: pull it
  const sway = reduced ? 0 : Math.sin(now * 2.2 + e.id) * 3;
  const at = (y) => R(sway * (1 + y / 90));       // 0 at the bow, less higher up
  for (let y = -80; y < -8; y++) {
    const x = at(-y) + R(Math.sin(y * 0.35) * 1.2);
    g.fillStyle = P.K; g.fillRect(x - 2, y, 5, 1);
    g.fillStyle = (y + Math.floor(now * 14)) % 6 < 2 ? '#FFF7D0' : P.y; g.fillRect(x - 1, y, 3, 1);
  }
  const b = R(sway);
  put(g, BOW, b, 1);
  const hop = reduced ? 0 : Math.floor(now * 4) % 2;   // the arrow of stitches
  for (const [c, dx, dy] of [[P.K, 1, 1], ['#FFF7D0', 0, 0]]) {
    g.fillStyle = c;
    g.fillRect(b - 16 + dx, -9 + hop + dy, 6, 2);
    for (let i = 0; i < 4; i++) g.fillRect(b - 10 + i + dx, -12 + i + hop + dy, 1, 8 - 2 * i);
  }
}
const BOW = S([
  '.KKK.......KKK.',
  'KyyyK.....KyyyK',
  'KyKKyK...KyKKyK',
  'KyK.KyKKKyK.KyK',
  'KyKKyyyWyyyKKyK',
  '.KyyKKyyyKKyyK.',
  '..KK.KyKyK.KK..',
  '....KyK.KyK....',
  '...KyK...KyK...',
  '...KK.....KK...',
]);

function welle(g, e, now) {                 // the Nutcracker's shock wave
  const f = Math.floor(now * 14) % 2;
  put(g, made('welle' + f, 16, 14, 8, 14, (G) => {
    G.poly([[-5, 0], [-4, -6 - f], [-1, -3], [0, -11 + f], [2, -4], [4, -8 - f], [6, 0]], 'o');
    G.poly([[-2, 0], [0, -6], [1, -2], [3, -4], [4, 0]], 'y');
    G.outline('K');
  }), 0, 0);
}

function dropThing(g, e, world, now) {
  let kind = e.skin;
  const ch = world.chapter || 1;
  if (kind === 'deko') kind = 'zapfen';
  if (!kind || (!DROP[kind] && kind !== 'kugel')) kind = ['zapfen', 'herz', 'snow', 'ziegel', 'kugel', 'nadeln'][ch - 1];
  const big = e.skin === 'kugel';
  const s = big ? bigBauble() : DROP[kind];
  const jit = e.state === 'shake' ? (Math.floor(now * 24) % 2 ? 1 : -1) : 0;
  const hanging = e.state === 'hang' || e.state === 'shake';
  if (hanging && kind !== 'knoedel') {      // the thread it hangs from
    g.fillStyle = e.state === 'shake' ? P.W : P.S;
    const top = big ? -16 : -s.h;
    for (let y = top - 1; y > top - 34; y--) g.fillRect(R(jit * (y - top + 34) / 34), y, 1, 1);
    if (e.state === 'shake') { g.fillStyle = P.K; for (const x of [-8, 8]) g.fillRect(x, top + 4, 1, 3); }
  }
  if (e.state === 'fall' && kind !== 'knoedel') { g.fillStyle = P.W; for (const x of [-3, 0, 3]) g.fillRect(x, -s.h - 6 - Math.abs(x), 1, 4); }
  if (big) putGrid(g, s, jit, 0); else put(g, s, jit, 0);
}

function post(g, e, world, now) {
  if (e.skin === 'huegel') return putGrid(g, snowHill(), 0, 0);
  if (e.skin === 'kerzen') return putGrid(g, candles(e.n || 1, Math.floor(now * 7 + e.id) % 2), 0, 0);
  switch (world.chapter) {
    case 2: return putGrid(g, POT[Math.floor(now * 4) % 2], 0, 0);
    case 3: return put(g, HEDGEHOG, 0, 0);
    case 4: return putGrid(g, AERIAL(), 0, 0);
    case 5: return putGrid(g, candles(1, Math.floor(now * 7 + e.id) % 2), 0, 0);
    case 6: return put(g, ROCKET, 0, 0);
    default: return put(g, GNOME, 0, 0);
  }
}

// ---------- hanging hazards: "stay down" ----------
// (0, 0) is the middle of the lower edge. A flat row of bright points marks the line she must stay
// under; above it the dark mass of the chapter's thing, and above that only quiet strings.
// Everything is baked once per look and width, so a frame costs one drawImage.
const HANG_TALL = 240, HANG_PAD = 4;
const hangs = memo(24);
const HANG = [                  // dark mass, its light, tooth, tooth tip, strings
  ['#233E66', '#4F7FB0', '#6FB7DE', '#FFF6E8', '#5B6C90'],   // icicles from a gutter
  ['#4A2A1C', '#7A4A2E', '#8F8C99', '#FFF6E8', '#6A6676'],   // toasting forks
  ['#2A2418', '#4E5A2C', '#6E3A2C', '#FFD9C0', '#4A4428'],   // bramble
  ['#1E2A2A', '#7E1F25', '#A9A7B8', '#FFF6E8', '#2F4A44'],   // torn string lights
  ['#143D2E', '#2F7A50', '#1C5A47', '#FFE0C4', '#6A2838'],   // holly wreath
  ['#1E2440', '#44406E', '#5A5766', '#FFF6E8', '#3C4468'],   // tangle of fairy lights
];
function bakeHanger(ch, W, low, tall) {
  const [dark, lite, tooth, tip, string] = HANG[ch - 1];
  const cw = W + 2 * HANG_PAD, hh = tall + 10, ay = tall + 2;       // ay: canvas row of the lowest point
  const n = Math.max(3, R(W / 5)), pitch = W / n, at = (i) => R((i + 0.5) * pitch);
  const r = rand(ch * 131 + W);
  const mass = canvasOf(cw, hh, (g) => {
    g.translate(HANG_PAD, ay);
    const box = (x, y, w, h, c) => { g.fillStyle = c; const x0 = Math.max(0, x), x1 = Math.min(W, x + w); if (x1 > x0) g.fillRect(x0, y, x1 - x0, h); };
    const top = -22;
    if (ch === 1) {                     // gutter, then an ice curtain
      box(0, top, W, 3, '#5A5766'); box(0, top, W, 1, '#C9C6D0');
      box(0, -19, W, 10, dark);
      for (let i = 0; i < n; i++) { box(at(i) - 1, -19, 1, 7 + (i % 3) * 2, lite); box(at(i) + 2, -19, 1, 2, '#BFE8F7'); }
    } else if (ch === 2) {              // a rail full of forks
      box(0, top, W, 3, lite); box(0, top + 2, W, 1, dark);
      for (let i = 0; i < n; i++) { box(at(i) - 1, -19, 3, 8, dark); box(at(i), -19, 1, 8, lite); box(at(i) - 2, -11, 5, 3, '#5A5766'); }
      box(0, -13, W, 2, dark);
    } else if (ch === 3) {              // thorny canes, woven
      for (let x = 0; x < W; x++) for (const [y0, a, f, c] of [[-18, 3, 0.45, dark], [-14, 3, 0.62, lite], [-11, 2, 0.38, dark]]) {
        const y = y0 + R(Math.sin(x * f + y0) * a);
        box(x, y, 1, 4, c);
        if (x % 7 === (y0 & 3)) { box(x, y - 2, 1, 2, tooth); box(x + 1, y + 4, 1, 2, tooth); }
      }
      box(0, -10, W, 2, dark);
    } else if (ch === 4) {              // sagging cables with broken bulbs
      for (let x = 0; x < W; x++) {
        const sag = Math.abs(Math.sin((x / pitch) * 1.3));
        box(x, -20 + R(sag * 5), 1, 3, dark); box(x, -14 + R(sag * 3), 1, 2, dark);
      }
      for (let i = 0; i < n; i++) { const c = i % 2 ? '#1C5A47' : lite; box(at(i) - 2, -13, 5, 5, c); box(at(i) - 1, -15, 3, 2, '#5A5766'); box(at(i) - 1, -12, 1, 2, '#F5A3B4'); }
      box(0, -10, W, 1, dark);
    } else if (ch === 5) {              // holly
      box(0, -19, W, 10, dark);
      for (let x = 2; x < W; x += 6) for (const y of [-19, -13]) {
        const o = y === -13 ? 3 : 0;
        for (let j = -3; j <= 3; j++) box(x + o + j, y - 3 + Math.abs(j), 1, 7 - 2 * Math.abs(j) + (Math.abs(j) === 3 ? 2 : 0), lite);
        box(x + o - 3, y, 7, 1, dark);
      }
      for (let x = 5; x < W; x += 13) { box(x, -16, 2, 2, '#B5332E'); box(x + 2, -15, 2, 2, '#B5332E'); }
    } else {                            // a hopeless tangle
      box(0, -15, W, 7, dark);
      g.fillStyle = lite;
      for (let i = 0; i < n + 3; i++) {
        const cx = R(r() * (W - 10)) + 5, cy = -15 + R(r() * 4 - 2), rx = 4 + R(r() * 4);
        for (let a = 0; a < 6.3; a += 0.12) box(cx + R(Math.cos(a) * rx), cy + R(Math.sin(a) * 4), 1, 1, i % 2 ? lite : dark);
      }
      for (let i = 0; i < n; i++) box(at(i) + 1, -13 - ((i * 5) % 7), 2, 2, ['#B5332E', '#35618E', '#2F8F5B'][i % 3]);
    }
    // the danger line: a level bar and level points, the brightest part, the same in every chapter
    box(0, -9, W, 1, '#B5332E'); box(0, -8, W, 1, '#FFE0C4'); box(0, -7, W, 1, '#FF8A4E');
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 7; j++) {
        const half = j < 2 ? 2 : j < 5 ? 1 : 0;
        box(at(i) - half, -6 + j, 2 * half + 1, 1, j > 3 ? tip : tooth);
      }
    }
  });
  const tint = (colour) => canvasOf(cw, hh, (g) => { g.drawImage(mass, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, cw, hh); });
  const ink = tint('#0E0914'), rim = tint('#FF7A3C');
  return canvasOf(cw, hh, (g) => {
    // strings first: thin and dim, so that they do not hide the scene
    for (let x = 6; x < W - 2; x += W < 24 ? Math.max(6, W - 11) : R((W - 12) / Math.max(1, R(W / 16)))) {
      for (let y = ay - 23; y > ay - tall; y--) {
        const sway = ch === 3 || ch === 6 ? R(Math.sin(y * 0.14 + x) * 1.6) : 0;
        if (y % 6 >= (ch < 3 ? 3 : 4)) continue;        // broken lines: chain links, ribbon, stalk
        g.fillStyle = string; g.fillRect(HANG_PAD + x + sway, y, 1, 1);
      }
    }
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 2 && Math.abs(dx) + Math.abs(dy) < 4) g.drawImage(rim, dx, dy);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) g.drawImage(ink, dx, dy);
    g.drawImage(mass, 0, 0);
    if (low) {                          // "down!", on the dark mass: nothing may hang below the edge
      const x = HANG_PAD + R(W / 2);
      g.fillStyle = '#0E0914'; g.fillRect(x - 6, ay - 21, 13, 11);
      g.fillStyle = '#FFF6E8';
      g.fillRect(x - 1, ay - 20, 3, 4);
      for (let d = -4; d <= 4; d++) g.fillRect(x + d, ay - 16, 1, 5 - Math.abs(d));
    }
  });
}
function hanger(g, e, world, now, k) {
  const unit = k.unit || 3, ch = Math.min(6, Math.max(1, world.chapter || 1));
  const W = Math.max(12, R(e.w / unit)), tall = e.h >= 150 ? HANG_TALL : Math.max(30, R(e.h / unit));
  const c = hangs(`${ch}|${W}|${e.low ? 1 : 0}|${tall}`, () => bakeHanger(ch, W, e.low, tall));
  const ay = tall + 2;
  g.drawImage(c, -HANG_PAD - (W >> 1), -ay - 3);   // the rim's lowest row lands just above e.y
  if (ch === 4 && !k.reduced) {        // sparks from the broken bulbs
    const t = Math.floor(now * 11 + e.id);
    g.fillStyle = '#FFF6E8';
    for (let i = 0; i < 2; i++) { const x = ((t * 13 + i * 29) % (W - 4)) - (W >> 1) + 2, y = -3 + ((t + i) % 4); g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); }
  }
}

export function drawThing(g, e, world, now, k = {}) {
  if (e.state === 'gone') return;
  const bob = k.reduced ? 0 : R(Math.sin(now * 3 + e.id));
  switch (e.type) {
    case 'star': {
      const two = e.value >= 2;
      put(g, STAR[two ? 1 : 0], 0, 2);
      const t = (now * 0.9 + e.id * 0.37) % 2;
      if (t < 0.18 && !k.reduced) { g.fillStyle = P.W; g.fillRect(4, -10, 1, 3); g.fillRect(3, -9, 3, 1); }
      return;
    }
    case 'milch': case 'karton': case 'minze': case 'lametta':
      return putGrid(g, medallion(e.type), 0, 0);
    case 'faden': return e.state === 'used' ? undefined : faden(g, e, now, k.reduced);
    case 'haenger': return hanger(g, e, world, now, k);
    case 'post':
      if (e.state === 'smashed') return;
      return post(g, e, world, now);
    case 'drop': return dropThing(g, e, world, now);
    case 'pulse': return pulse(g, e, world.chapter || 1, now);
    case 'welle': return e.state === 'smashed' ? undefined : welle(g, e, now);
    case 'tasse': return put(g, CUPS[(CUP_BY_CHAPTER[(world.chapter || 1) - 1] || CUP_BY_CHAPTER[0])[(+e.skin || 0) % 4]] || CUPS.tasse, 0, 0);
    case 'vogel': {
      put(g, ROBIN[(now * 1.7 + e.id * 0.3) % 2 < 0.3 ? 1 : 0], 0, 0, { flip: true });
      return;
    }
    case 'gurke': {
      if (e.state === 'used') return put(g, PICKLE, 0, 0, { mask: (i, j) => j > 2 || (i + j) % 2 === 0 });
      put(g, PICKLE, 0, 0);
      const up = Math.floor(now * 3) % 2;           // "this way up"
      for (const [x, y] of [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2]]) { g.fillStyle = P.K; g.fillRect(x, -13 + y - up, 1, 2); g.fillStyle = P.W; g.fillRect(x, -14 + y - up, 1, 1); }
      return;
    }
    case 'teig': {
      put(g, DOUGH, 0, 0);
      g.fillStyle = '#4A2A6A';
      for (let i = -2; i <= 2; i++) { g.fillRect(i, -10 + i, 1, 1); g.fillRect(i, -10 - i, 1, 1); }
      return;
    }
    case 'haufen': return putGrid(g, HEAP, 0, 0);
    case 'punkt': {
      const r = Math.floor(now * 8) % 2;
      g.fillStyle = '#5CFF7A'; g.fillRect(-1, -3, 3, 3); g.fillRect(0, -4, 1, 5); g.fillRect(-2, -2, 5, 1);
      g.fillStyle = P.W; g.fillRect(0, -2, 1, 1);
      g.fillStyle = '#5CFF7A';
      for (const [x, y] of r ? [[-4, -2], [4, -2], [0, -6], [0, 2]] : [[-3, -5], [3, -5], [-3, 1], [3, 1]]) g.fillRect(x, y, 1, 1);
      return;
    }
    case 'puff': return puff(g, e, now);
    case 'schirm': return umbrella(g, e.state === 'used', now);
    case 'kugel': {
      const f = ((Math.floor(-(e.x || 0) / (e.size === 'B' ? 16 : 9)) % 8) + 8) % 8;
      return putGrid(g, snowball(e.size, e.state === 'ride' || e.state === 'roll' ? f : 0), 0, 1);
    }
    case 'berg': return putGrid(g, PARCEL[Math.floor(now * (e.state === 'dragged' ? 16 : 2)) % 2], 0, 0);
    case 'kabel': return ribbon(g, e, now);
    case 'nuss': {
      // flies from the seesaw into his mouth (or bounces off)
      const s = Math.min(1, (e.t || 0) / 0.5), ux = k.unit || 3;
      const x = R(((e.x0 ?? e.x) + ((e.x1 ?? e.x) - (e.x0 ?? e.x)) * s - e.x) / ux);
      const y = R(((e.y0 ?? e.y) + ((e.y1 ?? e.y) - (e.y0 ?? e.y)) * s - 90 * Math.sin(Math.PI * s) - e.y) / ux);
      g.fillStyle = P.K; g.fillRect(x - 3, y - 5, 7, 5); g.fillRect(x - 2, y - 6, 5, 7);
      g.fillStyle = P.b; g.fillRect(x - 2, y - 5, 5, 5);
      g.fillStyle = P.h; g.fillRect(x - 1, y - 4, 2, 2);
      g.fillStyle = P.B; g.fillRect(x + (Math.floor(now * 16) % 3) - 1, y - 5, 1, 5);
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
