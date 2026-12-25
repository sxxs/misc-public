// Pixel-set sprites: one character per stitch. Everything is drawn in whole stitches into a knit layer
// (1 px = 1 stitch), without smoothing, rotation or scaling by fractions.
//
//   const s = sprite(['.WW.', 'WEEW'], { W: '#fff', E: '#000' });   // '.', ' ' and unknown chars are empty
//   put(g, s, x, y, { flip, rows: [from, to], mask, tint, scale });  // x, y = bottom centre
//   text(g, 'Türchen 7', x, y, colour, { align, scale });            // 3x5 font, x, y = bottom centre
//   line(g, x0, y0, x1, y1, colour);                                 // thin yarn thread, whole stitches

// HI-RES LAYERS. The layers with pickups, hazards, stars and the cat have HR canvas pixels per stitch
// and smooth contours. Drawing code keeps working in stitches: hires() scales every setTransform.
// Sprites are smoothed once (smoothed) and reused, so it costs nothing per frame.
export const HR = 3;

export function hires(g) {
  const set = g.setTransform.bind(g);
  g.setTransform = (a, b, c, d, e, f) => set(a * HR, b * HR, c * HR, d * HR, e * HR, f * HR);
  g.hi = HR;
  set(HR, 0, 0, HR, 0, 0);
  return g;
}
export function hiCanvas(w, h, draw) {      // w, h and everything drawn in stitches
  const c = document.createElement('canvas');
  c.width = Math.max(1, w) * HR; c.height = Math.max(1, h) * HR;
  const g = hires(c.getContext('2d', { willReadFrequently: true }));
  if (draw) draw(g);
  return c;
}

// The 1 px = 1 stitch picture at HR pixels per stitch, with its stair steps turned into contours:
// where two neighbours of a stitch agree on another colour, the corner is cut along a 45 or 22.5
// degree line with a soft edge.
export function smoothed(src) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const col = new Int32Array(d.buffer.slice(0));              // one number per stitch, 0 = empty
  for (let i = 0; i < w * h; i++) if (d[4 * i + 3] < 128) col[i] = 0;
  const out = document.createElement('canvas');
  out.width = w * HR; out.height = h * HR;
  const og = out.getContext('2d', { willReadFrequently: true });
  const img = og.createImageData(w * HR, h * HR), o = img.data;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : col[y * w + x]);
  const rgb = (x, y) => 4 * (y * w + x);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = at(x, y);
    for (let j = 0; j < HR; j++) for (let i = 0; i < HR; i++) {
      const fx = (i + 0.5) / HR - 0.5, fy = (j + 0.5) / HR - 0.5;
      let cover = 0, bx = 0, by = 0, best = E;
      for (const [dx, dy] of CORNERS) {
        const F = at(x + dx, y), H = at(x, y + dy);
        if (F !== H || F === E) continue;
        const Fo = at(x - dx, y), Ho = at(x, y - dy), G = at(x + dx, y + dy);
        const Gx = at(x - dx, y + dy), Gy = at(x + dx, y - dy), u = fx * dx, v = fy * dy;
        let dist = -1;
        if (F !== Fo && F !== Ho && E !== G) dist = (u + v - 0.5) * 0.7071;
        if (Gx === F && Fo === E) dist = Math.max(dist, (0.5 * u + v - 0.25) * 0.8944);
        if (Gy === F && Ho === E) dist = Math.max(dist, (u + 0.5 * v - 0.25) * 0.8944);
        const c = Math.max(0, Math.min(1, dist * HR + 0.5));
        if (c > cover) { cover = c; best = F; bx = x + dx; by = y; }
      }
      const t = ((y * HR + j) * w * HR + x * HR + i) * 4;
      const ea = E ? d[rgb(x, y) + 3] / 255 : 0;
      const fa = cover > 0 && best ? d[rgb(bx, by) + 3] / 255 : 0;
      const a = ea * (1 - cover) + fa * cover;
      if (a <= 0) continue;
      for (let n = 0; n < 3; n++) o[t + n] = ((E ? d[rgb(x, y) + n] * ea * (1 - cover) : 0) + (fa ? d[rgb(bx, by) + n] * fa * cover : 0)) / a;
      o[t + 3] = a * 255;
    }
  }
  og.putImageData(img, 0, 0);
  return out;
}
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const hiCache = new WeakMap();
export function hiOf(canvas) {              // smoothed copy of any finished 1x canvas
  let c = hiCache.get(canvas);
  if (!c) { c = smoothed(canvas); hiCache.set(canvas, c); }
  return c;
}
// a finished 1x canvas, its top left at (x, y) in stitches, on either kind of layer
export function stamp(g, canvas, x, y) {
  if (!g.hi) return g.drawImage(canvas, x, y);
  g.drawImage(hiOf(canvas), x, y, canvas.width, canvas.height);
}

export function sprite(rows, palette) {
  const h = rows.length, w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  let canvas = null;
  return {
    w, h, rows, palette,
    get canvas() {                          // built on first use, so modules can be imported without a DOM
      if (canvas) return canvas;
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, w); canvas.height = Math.max(1, h);
      const g = canvas.getContext('2d', { willReadFrequently: true });
      rows.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) {
          const c = palette[r[i]];
          if (c) { g.fillStyle = c; g.fillRect(i, j, 1, 1); }
        }
      });
      return canvas;
    },
  };
}

// opts.flip    mirror horizontally
// opts.rows    [from, to): draw only these rows; they keep their place (unravelling)
// opts.mask    (col, row) => boolean: draw a stitch only if true (holes, crumpling, fading)
// opts.tint    draw the silhouette in one colour
// opts.scale   integer enlargement
export function put(g, s, x, y, { flip = false, rows = null, mask = null, tint = null, scale = 1 } = {}) {
  const left = Math.round(x) - Math.floor((s.w * scale) / 2), top = Math.round(y) - s.h * scale;
  const from = rows ? Math.max(0, Math.round(rows[0])) : 0, to = rows ? Math.min(s.h, Math.round(rows[1])) : s.h;
  if (to <= from) return;
  g.imageSmoothingEnabled = false;
  if (g.hi) return putHi(g, s, left, top, { flip, from, to, mask, tint, scale });
  if (mask || tint) {                       // stitch by stitch
    if (tint) g.fillStyle = tint;
    for (let j = from; j < to; j++) {
      const r = s.rows[j];
      for (let i = 0; i < r.length; i++) {
        const c = s.palette[r[i]];
        if (!c || (mask && !mask(i, j))) continue;
        if (!tint) g.fillStyle = c;
        g.fillRect(left + (flip ? s.w - 1 - i : i) * scale, top + j * scale, scale, scale);
      }
    }
    return;
  }
  if (flip) {
    g.save(); g.translate(left + s.w * scale, 0); g.scale(-1, 1);
    g.drawImage(s.canvas, 0, from, s.w, to - from, 0, top + from * scale, s.w * scale, (to - from) * scale);
    g.restore();
  } else g.drawImage(s.canvas, 0, from, s.w, to - from, left, top + from * scale, s.w * scale, (to - from) * scale);
}

let scratch = null;                          // for masked and tinted sprites
function putHi(g, s, left, top, { flip, from, to, mask, tint, scale }) {
  let src = hiOf(s.canvas);
  if (mask || tint) {
    if (!scratch) scratch = document.createElement('canvas').getContext('2d');
    const c = scratch.canvas;
    c.width = src.width; c.height = src.height;           // (also wipes it)
    scratch.drawImage(src, 0, 0);
    if (mask) for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (!mask(i, j)) scratch.clearRect(i * HR, j * HR, HR, HR);
    if (tint) { scratch.globalCompositeOperation = 'source-in'; scratch.fillStyle = tint; scratch.fillRect(0, 0, c.width, c.height); }
    src = c;
  }
  g.save();
  if (flip) { g.translate(left + s.w * scale, 0); g.scale(-1, 1); }
  g.drawImage(src, 0, from * HR, s.w * HR, (to - from) * HR, flip ? 0 : left, top + from * scale, s.w * scale, (to - from) * scale);
  g.restore();
}

export function line(g, x0, y0, x1, y1, colour) {
  if (g.hi) return stroke(g, [[x0 + 0.5, y0 + 0.5], [x1 + 0.5, y1 + 0.5]], colour, 1);
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  g.fillStyle = colour;
  for (let n = 0; n < 600; n++) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}

// ---------- real shapes, for the hi-res layers ----------
export function stroke(g, points, colour, width = 1) {
  g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}
export function disc(g, x, y, r, colour) {
  g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export function shape(g, path, fill, ink = null, width = 1) {      // ink: an outline `width` wide around it
  if (ink) { g.strokeStyle = ink; g.lineWidth = width * 2; g.lineJoin = 'round'; g.stroke(path); }
  if (fill) { g.fillStyle = fill; g.fill(path); }
}

// ---------- 3x5 font ----------
// Each glyph: five rows of 3 bits (4 = left). Umlauts add two dots above the letter.
const F = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152',
  K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25573', R: '65655', S: '34216', T: '72222',
  U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 'ß': '25655',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34652', 7: '71222', 8: '25252', 9: '25316',
  '.': '00002', ',': '00024', '!': '22202', '?': '61202', ':': '02020', '-': '00700', '+': '02720', '/': '11244',
  '’': '22000', "'": '22000', '·': '00200', '„': '00055', '“': '55000', '"': '55000', '(': '12221', ')': '42224', '%': '51245', '€': '34643',
};
const UML = { 'Ä': 'A', 'Ö': 'O', 'Ü': 'U' };
const glyphWidth = (ch) => (ch === ' ' ? 2 : '.,!:’\''.includes(ch) ? 2 : 4);

export function textWidth(str, scale = 1) {
  let w = 0;
  for (const ch of String(str)) w += glyphWidth(ch);
  return Math.max(0, w - 1) * scale;
}

const words = new Map();
// x, y = bottom centre of the baseline row (align 'left' / 'right' move x). Returns the width in stitches.
export function text(g, str, x, y, colour, { align = 'center', scale = 1 } = {}) {
  const s = String(str), w = textWidth(s, scale);
  if (g.hi) {                                  // as a smoothed picture of itself
    const key = `${s}|${colour}|${scale}`;
    let c = words.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = w + 4; c.height = 7 * scale + 2;
      text(c.getContext('2d', { willReadFrequently: true }), s, 2, c.height - 1, colour, { align: 'left', scale });
      if (words.size > 60) words.clear();
      words.set(key, c);
    }
    stamp(g, c, Math.round(x - (align === 'center' ? w / 2 : align === 'right' ? w : 0)) - 2, Math.round(y) - c.height + 1);
    return w;
  }
  let cx = Math.round(x - (align === 'center' ? w / 2 : align === 'right' ? w : 0));
  const top = Math.round(y) - 5 * scale;
  g.fillStyle = colour;
  for (const raw of s) {
    const up = raw === 'ß' ? raw : raw.toUpperCase();
    const base = UML[up], glyph = F[base || up];
    const narrow = glyphWidth(raw) === 2;
    if (glyph) {
      for (let j = 0; j < 5; j++) {
        const bits = +glyph[j];
        for (let i = 0; i < 3; i++) if (bits & (4 >> i)) g.fillRect(cx + (i - (narrow ? 1 : 0)) * scale, top + j * scale, scale, scale);
      }
      if (base) { g.fillRect(cx, top - 2 * scale, scale, scale); g.fillRect(cx + 2 * scale, top - 2 * scale, scale, scale); }
    }
    cx += glyphWidth(raw) * scale;
  }
  return w;
}

// ---------- composing sprites from parts ----------
// A small stitch grid with the origin (0, 0) at its anchor (feet / bottom centre): x to the right, y down.
// Stitch (x, y) covers x..x+1, y..y+1, so a figure standing on y = 0 has its lowest row at y = -1.
export class Grid {
  constructor(w, h, ox = w >> 1, oy = h) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy;
    this.c = Array.from({ length: h }, () => new Array(w).fill('.'));
  }
  get(x, y) { const r = this.c[y + this.oy]; return r ? r[x + this.ox] || '.' : '.'; }
  set(x, y, ch) {
    x = Math.round(x) + this.ox; y = Math.round(y) + this.oy;
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.c[y][x] = ch;
  }
  // rows of characters with the top left stitch at (x, y); '.' is empty
  stamp(rows, x, y, { flip = false, rim = null } = {}) {
    const cells = [];
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== '.' && r[i] !== ' ') cells.push([Math.round(x) + (flip ? r.length - 1 - i : i), Math.round(y) + j, r[i]]);
    });
    return this.cells(cells, rim);
  }
  // rim: [from, to]: stitches of colour `from` next to the new part become `to`, so the part stands out
  cells(list, rim = null) {
    if (rim) {
      const own = new Set(list.map(([x, y]) => x + ',' + y));
      for (const [x, y] of list) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!own.has(x + dx + ',' + (y + dy)) && this.get(x + dx, y + dy) === rim[0]) this.set(x + dx, y + dy, rim[1]);
        }
      }
    }
    for (const [x, y, ch] of list) this.set(x, y, ch);
    return this;
  }
  rect(x, y, w, h, ch) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ch); return this; }
  ellipse(cx, cy, rx, ry, ch, { rim = null } = {}) {
    const list = [];
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
        if (u * u + v * v <= 1) list.push([x, y, ch]);
      }
    }
    return this.cells(list, rim);
  }
  // filled polygon, stitch centres inside
  poly(pts, ch, { rim = null } = {}) {
    const ys = pts.map((p) => p[1]), list = [];
    for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) list.push([x, y, ch]);
    }
    return this.cells(list, rim);
  }
  // thick quadratic curve from a over control point m to b; radius r0 at a, r1 at b
  curve(a, m, b, r0, r1, ch, { rim = null } = {}) {
    const seen = new Map(), n = Math.ceil(Math.hypot(m[0] - a[0], m[1] - a[1]) + Math.hypot(b[0] - m[0], b[1] - m[1])) * 2 + 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = 1 - t;
      const px = s * s * a[0] + 2 * s * t * m[0] + t * t * b[0], py = s * s * a[1] + 2 * s * t * m[1] + t * t * b[1];
      const r = r0 + (r1 - r0) * t;
      for (let y = Math.floor(py - r); y <= Math.ceil(py + r); y++) {
        for (let x = Math.floor(px - r); x <= Math.ceil(px + r); x++) {
          if (Math.hypot(x + 0.5 - px, y + 0.5 - py) <= r) seen.set(x + ',' + y, [x, y, ch]);
        }
      }
    }
    return this.cells([...seen.values()], rim);
  }
  // one stitch of `ch` around everything (4 neighbours)
  outline(ch) {
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.c[y][x] !== '.') continue;
        const n = (yy, xx) => this.c[yy] && this.c[yy][xx] && this.c[yy][xx] !== '.' && this.c[yy][xx] !== ch;
        if (n(y - 1, x) || n(y + 1, x) || n(y, x - 1) || n(y, x + 1)) add.push([y, x]);
      }
    }
    for (const [y, x] of add) this.c[y][x] = ch;
    return this;
  }
  sprite(palette) {
    const s = sprite(this.c.map((r) => r.join('')), palette);
    s.ox = this.ox; s.oy = this.oy;
    return s;
  }
}

// Draw a composed sprite with its anchor at (x, y).
export function putGrid(g, s, x, y, { mask = null, rows = null, tint = null, flip = false } = {}) {
  put(g, s, Math.round(x) - s.ox + Math.floor(s.w / 2), Math.round(y) - s.oy + s.h, { mask, rows, tint, flip });
}

// Cache for composed sprites (oldest entries leave first).
export function memo(max = 400) {
  const m = new Map();
  return (key, make) => {
    let v = m.get(key);
    if (!v) {
      v = make(); m.set(key, v);
      if (m.size > max) m.delete(m.keys().next().value);
    }
    return v;
  };
}
