// Sky (flat yarn bands, Fair Isle borders, moon, aurora ...) and the weather falling in front.
import { Y, chapterYarn, box, dot, disc, ellipse, line, motif, canvasOf, rand, MOTIFS } from './yarn.js';
import { PLACES } from './places.js';

const mod = (a, b) => ((a % b) + b) % b;

// ---------- static part, cached per size ----------
let skyKey = '', skyImg = null;
function bands(g, c, cols, rows, H) {
  const n = c.sky.length, edge = [0, 0.22, 0.45, 0.66, 0.84].map((f) => Math.round(H * f));
  for (let i = 0; i < n; i++) box(g, 0, edge[i], cols, (i + 1 < n ? edge[i + 1] : rows) - edge[i], c.sky[i]);
  for (let i = 1; i < n; i++) {                     // knitted transition: two dithered rows on each side
    const y = edge[i];
    for (let x = 0; x < cols; x++) {
      if (x % 4 === 0) dot(g, x, y - 3, c.sky[i]);
      if (x % 2 === 0) dot(g, x, y - 1, c.sky[i]);
      if (x % 4 === 2) dot(g, x, y + 2, c.sky[i - 1]);
      if (x % 2 === 1) dot(g, x, y, c.sky[i - 1]);
    }
  }
  if (c.id === 5) for (let x = 0; x < cols; x += 20) {
    box(g, x, 0, 6, rows, 'rgba(20,4,16,.22)');
    for (let y = 4; y < H; y += 18) motif(g, ['.#.', '###', '.#.'], x + 11, y + (x % 40 ? 9 : 0), '#7A4448');
  }
}
// one canvas for good: the camera height changes often, and Safari frees canvas memory late
function repaint(paint, cols, rows) {
  if (!skyImg || skyImg.width !== cols || skyImg.height !== rows) { skyImg = canvasOf(cols, rows, paint); return; }
  const g = skyImg.getContext('2d');
  g.save(); g.clearRect(0, 0, cols, rows); paint(g); g.restore();
}
function skyCanvas(ch, cols, rows, H) {
  const key = `${ch}|${cols}|${rows}|${H}`;
  if (key !== skyKey) {
    skyKey = key;
    repaint((g) => bands(g, chapterYarn(ch), cols, rows, H), cols, rows);
  }
  return skyImg;
}

// One Fair Isle border: a motif row framed by two dotted rows.
function border(g, c, y, cols, scroll, t, wave) {
  const rows = MOTIFS[c.motif], w = rows[0].length, step = w + 7;
  const s = mod(Math.floor(scroll), step * 20);
  for (let x = -mod(s, 4); x < cols; x += 4) {
    const dy = wave ? Math.round(Math.sin(x / 14 + t * 4) * wave) : 0;
    box(g, x, y - 3 + dy, 2, 1, c.band); box(g, x + 2, y + rows.length + 2 + dy, 2, 1, c.band);
  }
  for (let x = -mod(s, step); x < cols + step; x += step) {
    const dy = wave ? Math.round(Math.sin(x / 14 + t * 4) * wave) : 0;
    motif(g, rows, x, y + dy, c.bandHi);
    motif(g, ['.#.', '###', '.#.'], x + w + 2, y + (rows.length >> 1) - 1 + dy, c.band);
  }
}
function cloud(g, x, y, w, col, hi) {
  ellipse(g, x, y, w / 2, 4, col); ellipse(g, x - w / 5, y - 3, w / 4, 4, col); ellipse(g, x + w / 6, y - 2, w / 5, 3.5, col);
  box(g, x - w / 2 + 4, y + 2, w - 8, 1, hi);
}

// A place brings its own light: five sky yarns, a sun or moon, stars and clouds, or a wall indoors.
function placeSky(g, env) {
  const { ch, cols, rows, H, t, scroll, storm, place } = env;
  const spec = PLACES[place], c = { ...chapterYarn(ch), id: 0, sky: spec.sky };
  const key = `p${place}|${cols}|${rows}|${H}`;
  if (key !== skyKey) { skyKey = key; repaint((on) => (spec.wall ? spec.wall(on, cols, rows, H) : bands(on, c, cols, rows, H)), cols, rows); }
  g.drawImage(skyImg, 0, 0);
  if (spec.indoor) return;
  const top = env.hud + 4;
  if (spec.stars) {
    const r = rand(place * 9);
    for (let i = 0; i < spec.stars; i++) {
      const x = mod(r() * cols * 1.3 - scroll * 0.02, cols), y = r() * H * 0.8, tw = Math.sin(t * 2 + i * 1.7);
      dot(g, x, y, tw > 0.6 || i % 4 === 0 ? Y.white : c.band);
      if (i % 11 === 0 && tw > 0.5) { dot(g, x - 1, y, c.band); dot(g, x + 1, y, c.band); dot(g, x, y - 1, c.band); dot(g, x, y + 1, c.band); }
    }
  }
  if (spec.orb) {
    const [fx, fy, r, col] = spec.orb;
    disc(g, Math.round(cols * fx), Math.round(top + 16 + (H - top - 40) * fy), r, col);
  }
  if (spec.clouds) for (let i = 0; i < 4; i++) cloud(g, mod(i * 101 + t * 1.6 - scroll * 0.05, cols + 110) - 55, top + 24 + (i % 3) * 22, 38 + (i % 3) * 16, spec.clouds, spec.sky[2]);
  border(g, c, top, cols, scroll * 0.05, t, storm ? 2 : 0);
  if (env.polar) aurora(g, cols, top, t);
}

export function drawSky(g, env) {
  if (env.place) return placeSky(g, env);
  const { ch, cols, rows, H, t, scroll, storm } = env;
  const c = chapterYarn(ch);
  g.drawImage(skyCanvas(ch, cols, rows, H), 0, 0);
  const indoors = ch === 5;
  const tall = H > 140;                             // portrait: a lot of sky to fill

  if (!indoors) {
    // small stars at night
    if (ch === 4 || ch === 1 || ch === 3) {
      const r = rand(5 + ch);
      const n = ch === 4 ? 90 : 26;
      for (let i = 0; i < n; i++) {
        const x = mod(r() * cols * 1.3 - scroll * 0.02, cols), y = r() * H * (ch === 4 ? 0.75 : 0.35);
        const tw = Math.sin(t * 2 + i * 1.7);
        dot(g, x, y, tw > 0.75 ? Y.white : c.band);
        if (ch === 4 && tw > 0.93) { dot(g, x - 1, y, c.band); dot(g, x + 1, y, c.band); dot(g, x, y - 1, c.band); dot(g, x, y + 1, c.band); }
      }
    }
  }
  const top = env.hud + 4;
  if (!indoors && !env.bare) border(g, c, top, cols, scroll * 0.05, t, storm ? 2 : 0);

  // sun / moon
  const [mx, my] = env.moon || [Math.round(cols * 0.76), Math.round(top + 26 + (tall ? H * 0.08 : 0))];
  if (ch === 1) { disc(g, mx - 6, Math.round(H - 74), 11, '#F2C9A0'); disc(g, mx - 6, Math.round(H - 74), 9, c.sun); }
  else if (ch === 3) { disc(g, mx, my, 9, c.sun); disc(g, mx - 2, my - 2, 2, '#E4E0C8'); }
  else if (ch === 4) {
    disc(g, mx, my + 4, 17, c.sun);
    for (const [x, y, r] of [[-6, -4, 3], [5, 3, 4], [2, -8, 2]]) disc(g, mx + x, my + 4 + y, r, '#DECF9F');
    // a sleigh crossing the moon (the driver has lost the hat)
    const p = mod(t * 14, cols + 260) - 40;
    // dark against the moon, moonlit against the night, so that it can be seen in both
    const rows = ['.........................a.a...a.a..', '....ss...................aa....aa...', '....fs....................dd....dd..', 'b..bbbb..................dddd..dddd.', 'bbbbbbbb.----------------ddd---ddd..', '.bbbbbb..................d.d...d.d..', 'ggggggggg...........................'];
    const tint = (col, thread) => motif(g, rows, p, my - 3, col, { a: col, d: col, b: col, s: col, f: col, g: col, '-': thread });
    tint('#8F86C4', '#6A619C');
    g.save(); g.beginPath(); g.arc(mx, my + 4, 17, 0, 7); g.clip(); tint(Y.ink, '#4A4470'); g.restore();
  } else if (ch === 2 || ch === 6) { disc(g, mx, my, 10, c.sun); }

  if (ch === 2 || ch === 6 || env.grey) {
    for (let i = 0; i < 5; i++) {
      const w = 46 + (i % 3) * 18, x = mod(i * 97 + t * 2 - scroll * 0.06, cols + 120) - 60;
      cloud(g, x, top + 24 + (i % 3) * 13 + (tall ? i * 9 : 0), w, c.sky[4], c.band);
    }
  } else if (ch === 1 || ch === 4) {
    for (let i = 0; i < 4; i++) {
      const x = mod(i * 131 + t * 1.5 - scroll * 0.05, cols + 100) - 50;
      cloud(g, x, H * (0.3 + (i % 3) * 0.13), 36 + (i % 2) * 20, c.sky[ch === 1 ? 2 : 3], c.sky[ch === 1 ? 3 : 4]);
    }
  }

  // decorations on threads hanging from the border: fills the tall portrait sky
  if (tall && !indoors && !env.bare) {
    const kinds = [MOTIFS.star, MOTIFS.ginger, MOTIFS.tree];
    const cols3 = ['#D9B25E', '#B5555A', '#4E8A78'];
    for (let i = 0; i < Math.ceil(cols / 44) + 1; i++) {
      const x = mod(i * 44 + 13 - scroll * 0.05, Math.ceil(cols / 44) * 44 + 44) - 22;
      const len = 10 + ((i * 37) % 4) * 11;
      const sway = Math.round(Math.sin(t * (storm ? 3 : 0.9) + i) * (storm ? 4 : 1));
      line(g, x, top + 14, x + sway, top + 14 + len, c.band);
      motif(g, kinds[i % 3], x + sway - 3, top + 15 + len, cols3[i % 3]);
    }
  }
  if (ch === 6) rocketsBurst(g, cols, H, t, top);
  if (env.polar) aurora(g, cols, top, t);
}

function aurora(g, cols, top, t) {
  const yarns = ['#5FE0A0', '#8FF0C8', '#4FC0C8', '#B58CE8'];
  for (let k = 0; k < 3; k++) {
    for (let x = 0; x < cols; x++) {
      const y = Math.round(top + 16 + k * 17 + Math.sin(x / 23 + t * 0.6 + k * 2) * 7 + Math.sin(x / 9 - t + k) * 2);
      const col = yarns[((x + Math.floor(t * 6)) / 17 + k | 0) % 4];
      box(g, x, y, 1, 3, col);
      if (x % 3 === 0) box(g, x, y + 3, 1, 3 + ((x * 7 + k) % 5), yarns[(k + 2) % 4]);
    }
  }
}
function rocketsBurst(g, cols, H, t, top) {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.32 + i * 0.37) % 1.4;
    const x = mod(i * 113 + Math.floor((t * 0.32 + i * 0.37) / 1.4) * 71, cols - 30) + 15, y = top + 26 + i * 16;
    const col = ['#FFD75E', '#FF8A7A', '#8FE0C0'][i];
    if (p < 0.5) { const yy = H - 40 - (H - 40 - y) * (p / 0.5); box(g, x, yy, 1, 3, col); dot(g, x, yy + 4, '#8C8A9A'); }
    else if (p < 1.1) {
      const r = (p - 0.5) * 24;
      for (let a = 0; a < 12; a++) { const dx = Math.cos(a * Math.PI / 6) * r, dy = Math.sin(a * Math.PI / 6) * r + r * r * 0.02; dot(g, x + dx, y + dy, col); if (p < 0.85) dot(g, x + dx * 0.7, y + dy * 0.7, Y.white); }
    }
  }
}

// ---------- weather in front (screen stitches) ----------
const flakes = [];
{ const r = rand(99); for (let i = 0; i < 80; i++) flakes.push([r(), r(), r(), r()]); }

export function drawFront(g, env) {
  const { cols, rows, t, scroll, weather, weather2, ch, reduced, storm } = env;
  if (ch === 5) return;                             // indoors
  const has = (id) => weather === id || weather2 === id;
  const cut = reduced ? 0.3 : 1;
  const wrapX = (x) => mod(x, cols + 8) - 4, wrapY = (y) => mod(y, rows + 8) - 4;
  if (has('schnee')) {
    for (let i = 0; i < 74 * cut; i++) {
      const [a, b, c, d] = flakes[i % 80];
      const near = c > 0.68;
      const x = wrapX(a * cols * 1.5 - scroll * (near ? 0.9 : 0.5) + Math.sin(t * 1.3 + d * 9) * 3);
      const y = wrapY(b * rows + t * (near ? 26 : 13) * (0.7 + d * 0.6));
      if (near) motif(g, ['#.#', '.#.'], x, y, Y.white); else dot(g, x, y, c > 0.4 ? Y.white : Y.snowShade);
    }
  }
  if (has('niesel')) {
    for (let i = 0; i < 55 * cut; i++) {
      const [a, b, c] = flakes[i];
      const x = wrapX(a * cols * 1.4 - scroll * 0.7 - t * 20), y = wrapY(b * rows + t * (110 + c * 40));
      line(g, x, y, x - 2, y + 4, c > 0.5 ? '#B9D3EE' : '#8FA9C8');
    }
  }
  if (has('frost')) {                               // glitter thread in the air
    for (let i = 0; i < 46 * cut; i++) {
      const [a, b, c, d] = flakes[i];
      const s = Math.sin(t * (2 + c * 3) + d * 20);
      if (s < 0.4) continue;
      const x = wrapX(a * cols * 1.4 - scroll * 0.4), y = wrapY(b * rows * 0.8 + t * 3);
      dot(g, x, y, Y.white);
      if (s > 0.9) { dot(g, x - 1, y, Y.iceLight); dot(g, x + 1, y, Y.iceLight); dot(g, x, y - 1, Y.iceLight); dot(g, x, y + 1, Y.iceLight); }
    }
  }
  if (storm) {                                      // loose threads and a flying scarf
    for (let i = 0; i < 10 * cut; i++) {
      const [a, b, c, d] = flakes[i + 20];
      const x = wrapX(a * cols * 1.6 - scroll - t * (60 + c * 50)), y = wrapY(b * rows * 0.75 + Math.sin(t * 3 + d * 9) * 4);
      let px = x, py = y;
      for (let s = 1; s < 8; s++) { const nx = x + s * 2, ny = y + Math.sin(t * 9 + s + i) * 1.5; line(g, px, py, nx, ny, c > 0.5 ? '#D8D2F0' : '#9A94C8'); px = nx; py = ny; }
    }
    const sx = wrapX(cols * 0.8 - t * 34), sy = rows * 0.22 + Math.sin(t * 2) * 8;
    for (let s = 0; s < 22; s++) box(g, sx + s, sy + Math.round(Math.sin(t * 7 + s / 3) * 2), 1, 4, s % 6 < 3 ? '#2C9A6B' : Y.cream);
  }
  if (has('tau')) {
    for (let i = 0; i < 14 * cut; i++) { const [a, b, c] = flakes[i]; box(g, wrapX(a * cols - scroll * 0.5), wrapY(b * rows + t * (40 + c * 30)), 1, 2, '#AEE3F2'); }
  }
}

// Theatre wings: ribbed cuffs left and right of the stage on wide screens.
export function drawCuffs(g, ch, wing, stage, cols, rows) {
  const c = chapterYarn(ch);
  for (const [x0, x1, edge] of [[0, wing, wing - 1], [wing + stage, cols, wing + stage]]) {
    if (x1 <= x0) continue;
    box(g, x0, 0, x1 - x0, rows, c.rib);
    for (let x = x0 + 2; x < x1; x += 6) box(g, x, 0, 3, rows, c.ribDark);
    for (let y = 16; y < rows; y += 40) { box(g, x0, y, x1 - x0, 2, Y.cream); box(g, x0, y + 5, x1 - x0, 1, Y.cream); }
    box(g, edge - 1, 0, 3, rows, Y.cream);
    for (let y = 1; y < rows; y += 3) dot(g, edge, y, c.hemDark);
  }
}
