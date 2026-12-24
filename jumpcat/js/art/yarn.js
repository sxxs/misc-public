// Yarn colours per chapter and hard-edged stitch raster helpers (1 px = 1 stitch, no antialiasing).

export const HAT_RED = '#E0201B';                 // only on the hat
export const Y = {
  cream: '#F6EEDD', white: '#FFFDF6', snow: '#EEF3F6', snowShade: '#BFD2E2', ink: '#1C1B28',
  gold: '#FFC83D', goldLight: '#FFF1C4', red: '#A92F35', redDark: '#741F2B', green: '#1F6B4F', greenDark: '#123F38',
  brown: '#8A5532', brownDark: '#59331F', wood: '#C28A4E', ice: '#AEE3F2', iceLight: '#E6FBFF', orange: '#F0822E',
  teal: '#2A7F86', blue: '#4C6FB0', grey: '#8C909C', greyDark: '#4C4F5E', rose: '#E58C94', pine: '#2E7D55',
};

// sky: top -> horizon; far/mid/near: parallax silhouettes (value separation grows towards the player)
export const CH = [
  { id: 1, haze: [0.33, 0.30, 0.47], sky: ['#3D4A78', '#57608C', '#8A7896', '#C28C92', '#E6AC8E'], far: '#8E6F8C', farDark: '#765B7C', mid: '#58567F', midDark: '#44426A', near: '#2F5A58', nearDark: '#214345',
    win: '#FFC862', sun: '#FFE3A8', band: '#AEB6DA', bandHi: '#F1E3D8', motif: 'flake', hem: '#8E2A33', hemDark: '#6B1D29', rib: '#1F5446', ribDark: '#153C34', fog: [0.62, 0.59, 0.68] },
  { id: 2, haze: [0.23, 0.26, 0.33], sky: ['#2E3644', '#3B4452', '#4A5460', '#5B646D', '#6D747A'], far: '#4A525E', farDark: '#3C434F', mid: '#343A47', midDark: '#272C37', near: '#242833', nearDark: '#191C25',
    win: '#FFBE4F', sun: '#A7ADB3', band: '#8C949C', bandHi: '#D9C9B4', motif: 'heart', hem: '#1F5A4A', hemDark: '#143F35', rib: '#8E2A33', ribDark: '#651D27', fog: [0.55, 0.58, 0.63] },
  { id: 3, haze: [0.15, 0.31, 0.38], sky: ['#1F4A66', '#2D6078', '#437A8A', '#67969E', '#92B5B5'], far: '#5D8C96', farDark: '#4B7783', mid: '#2A5F62', midDark: '#1F4A52', near: '#15393A', nearDark: '#0E292D',
    win: '#FFC862', sun: '#F4F1DC', band: '#8FB9C6', bandHi: '#E8F4F2', motif: 'deer', hem: '#7A2831', hemDark: '#571A25', rib: '#1B4B3E', ribDark: '#10332C', fog: [0.52, 0.66, 0.70] },
  { id: 4, haze: [0.14, 0.12, 0.30], sky: ['#121130', '#1A1840', '#242052', '#322A60', '#473468'], far: '#35295C', farDark: '#2A2050', mid: '#231C45', midDark: '#181335', near: '#100D27', nearDark: '#0A081B',
    win: '#FFC94F', sun: '#F6E7B8', band: '#55509A', bandHi: '#D8D2F0', motif: 'star', hem: '#2C2A63', hemDark: '#1C1B45', rib: '#6E2440', ribDark: '#4A172C', fog: [0.42, 0.40, 0.56] },
  { id: 5, haze: [0.28, 0.15, 0.19], sky: ['#3F2230', '#4C2934', '#593039', '#68393D', '#784540'], far: '#6B3B3A', farDark: '#55292F', mid: '#4A262C', midDark: '#351A22', near: '#301C24', nearDark: '#22121A',
    win: '#FFCE66', sun: '#FFD98A', band: '#8C5A4A', bandHi: '#D9AA6E', motif: 'ginger', hem: '#1F5A4A', hemDark: '#143F35', rib: '#8A5B33', ribDark: '#634022', fog: [0.50, 0.36, 0.35] },
  { id: 6, haze: [0.29, 0.29, 0.37], sky: ['#4E5266', '#5D6073', '#6F7080', '#827F8A', '#989096'], far: '#666473', farDark: '#555362', mid: '#484755', midDark: '#383743', near: '#2E2E38', nearDark: '#222229',
    win: '#FFC76A', sun: '#D8CFC2', band: '#8C8A9A', bandHi: '#CFC6BC', motif: 'rocket', hem: '#5E4A62', hemDark: '#443449', rib: '#4A5A5C', ribDark: '#344143', fog: [0.57, 0.55, 0.57] },
];
export const chapterYarn = (c) => CH[(c >= 1 && c <= 6 ? c : 1) - 1];

// ---------- raster ----------
const R = Math.round;
export function box(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); }
export function dot(g, x, y, c) { g.fillStyle = c; g.fillRect(R(x), R(y), 1, 1); }
export function poly(g, pts, c) {                  // scanline fill, pixel centres
  g.fillStyle = c;
  let y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    const xs = [], cy = y + 0.5;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= cy && b[1] > cy) || (b[1] <= cy && a[1] > cy)) xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = R(xs[i]), r = R(xs[i + 1]);
      if (r > l) g.fillRect(l, y, r - l, 1);
    }
  }
}
export function ellipse(g, cx, cy, rx, ry, c) {
  g.fillStyle = c;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const t = (y + 0.5 - cy) / ry;
    if (t < -1 || t > 1) continue;
    const w = rx * Math.sqrt(1 - t * t), l = R(cx - w), r = R(cx + w);
    if (r > l) g.fillRect(l, y, r - l, 1);
  }
}
export const disc = (g, cx, cy, r, c) => ellipse(g, cx, cy, r, r, c);
export function line(g, x0, y0, x1, y1, c, th = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(R(x0 + (x1 - x0) * (i / n)), R(y0 + (y1 - y0) * (i / n)), th, th);
}
// String motif: every character except '.' and ' ' is a stitch; pal maps characters to colours, else `c`.
export function motif(g, rows, x, y, c, pal = null) {
  x = R(x); y = R(y);
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length; i++) {
      const ch = r[i];
      if (ch === '.' || ch === ' ') continue;
      g.fillStyle = (pal && pal[ch]) || c;
      g.fillRect(x + i, y + j, 1, 1);
    }
  }
}
export function canvasOf(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  if (draw) draw(g);
  return c;
}
// Small deterministic random source for decoration.
export function rand(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- shared motifs (Fair Isle) ----------
export const MOTIFS = {
  flake: ['....#....', '..#.#.#..', '...###...', '.#..#..#.', '#########', '.#..#..#.', '...###...', '..#.#.#..', '....#....'],
  dots: ['#..', '...', '...'],
  zig: ['#...#...', '.#.#.#.#', '..#...#.'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  star: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '#.....#'],
  deer: ['#.#......#.#.', '.##......##..', '..#.......#..', '.###......##.', '.####....###.', '..#########..', '..########...', '...######....', '...#....#....', '..#......#...'],
  ginger: ['..###..', '..#.#..', '..###..', '#.###.#', '#######', '..###..', '.##.##.', '.##.##.'],
  rocket: ['...#...', '..###..', '..#.#..', '..###..', '.#####.', '#.###.#', '...#...', '..#.#..'],
  bottle: ['..#..', '..#..', '.###.', '#####', '#...#', '#####', '#####', '.###.'],
  tree: ['...#...', '..###..', '.#####.', '..###..', '.#####.', '#######', '...#...'],
  reindeer: ['.........#.#.#.', '.........#####.', '..........###..', '...........##..', '...........####', '.#........####.', '.############..', '..##########...', '..##########...', '..#.#...#.#....', '..#.#...#.#....', '.#..#..#..#....'],
  catsit: ['.........#..#..', '.........####..', '#........####..', '#........####..', '.#........##...', '.#....######...', '.##..#######...', '..###########..', '..##########...', '...##...##.....', '...#.....#.....', '..##....##.....'],
};
