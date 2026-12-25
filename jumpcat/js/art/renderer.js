// Puts the knitted picture together: back (sky, parallax, hem), world (platforms and things),
// actor (cat, boss), front (weather, cuffs). Reads the world, never writes it.
import { lerp } from '../shared/balance.js';
import { placeFor } from '../sim/places.js';
import { isBossDoor } from '../sim/weather.js';
import { PHYS, chapterOf } from '../shared/const.js';
import { createKnit } from './knit.js';
import { chapterYarn, box, motif, canvasOf, Y } from './yarn.js';
import { HR, hires, hiCanvas, stroke, disc, shape, text, putGrid } from './sprite.js';
import { drawCat, drawMitten } from './cat.js';
import { drawSkyWorld, drawBank, bankDepth, drawSkyPlatform, drawStair, drawBeacon, drawReins, isThing, SKY_LOOK } from './skylane.js';
import { drawThing, drawThingExtra, drawThingLabel, drawForkDoor, drawCup, drawBite, SIGNAL } from './things.js';
import { drawBoss } from './bosses.js';
import { createParticles } from './particles.js';
import { drawPlatform } from './platforms.js';
import { drawSky, drawFront, drawCuffs } from './sky.js';
import { drawParallax, drawHem, preloadStrips, preloadPlace, stripStats } from './backdrop.js';
import { PLACES } from './places.js';
import { drawPocket, drawTitleScene, drawFinaleScene } from './scenes.js';

export function createRenderer(canvas, opts = {}) {
  const k = createKnit(canvas);
  const particles = createParticles({ reduced: !!opts.reduced });
  let view = null, last = null, shake = 0, ms = 0;
  let hitPending = null, hitAt = -9, hitHeart = false;
  let paw = 0, pawPending = 0, pawAt = -9;   // 1 raised, 2 swiping
  const bites = [];                          // nibbled biscuits: { x, y, t0 }
  const pushed = [];                         // things on their way down: { x, y, t0, x0, out }
  let reducedMotion = false;
  const stats = { ms: 0, sprites: 0, particles: 0 };
  let placeDoor = 0, placeX = 0;
  let lastX = 0, blur = 1, hiddenSince = null;

  // Hazards and the cat are drawn on a small scratch sheet first, then get a rim: signal red for
  // "do not touch", pale for the cat. One pair of sheets for the hi-res layers, one for the knitted ones.
  const PW = 144, PH = 128, AX = 72, AY = 104;
  const sheet = (hi) => {
    const c = canvasOf(PW * (hi ? HR : 1), PH * (hi ? HR : 1)), g = c.getContext('2d', { willReadFrequently: true });
    return { c, g: hi ? hires(g) : g, res: hi ? HR : 1 };
  };
  const LO = [sheet(false), sheet(false)], HI = [sheet(true), sheet(true)];
  const sheetsFor = (target) => (target.hi ? HI : LO);
  const WHOLE = [0, 0, PW, PH];
  const RING = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  const RING2 = [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -1], [2, -1], [-2, 1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]];
  const circle = (r, n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r]);
  const ROUND1 = circle(1, 8), ROUND2 = circle(2, 12), NEAR = circle(2, 14), FAR = circle(3, 14);
  // draw the box `crop` of a sheet so that its anchor lands on (x, y)
  const lay = (t, from, crop, x, y) => {
    const [cx, cy, cw, ch] = crop, n = from.res;
    t.drawImage(from.c, cx * n, cy * n, cw * n, ch * n, x - AX + cx, y - AY + cy, cw, ch);
  };
  // the silhouette of what is on the first sheet, in one colour, onto the second
  const fill = ([raw, tmp], crop, colour) => {
    const g = tmp.g, n = raw.res, [cx, cy, cw, ch] = crop;
    g.globalCompositeOperation = 'source-over'; g.clearRect(cx, cy, cw, ch);
    g.drawImage(raw.c, cx * n, cy * n, cw * n, ch * n, cx, cy, cw, ch);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(cx, cy, cw, ch);
    g.globalCompositeOperation = 'source-over';
  };
  const prepare = ([raw], crop, paint) => {
    raw.g.setTransform(1, 0, 0, 1, 0, 0); raw.g.clearRect(...crop);
    raw.g.setTransform(1, 0, 0, 1, AX, AY); paint(raw.g);
    raw.g.setTransform(1, 0, 0, 1, 0, 0);
  };
  // Teeth around a bad thing: short sharp points growing out of its outline, sideways, on the
  // shoulders and in a row along its top. Worked out once per look (type, skin, state).
  const spikeCache = new Map();
  let pale = false;                           // the ground behind is light (fog)
  let fork = null;                            // the last fork seen
  function spikesFor(key) {
    let list = spikeCache.get(key);
    if (list) return list;
    const n = HR, W = PW * n, H = PH * n, d = HI[0].g.getImageData(0, 0, W, H).data;
    const solid = (x, y) => x >= 0 && x < W && y >= 0 && y < H && d[(y * W + x) * 4 + 3] > 127;
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    list = [];
    const add = (x, y, c, s) => list.push([x / n - AX, y / n - AY, c, s]);
    // from (x, y) towards (c, s): the last solid pixel, seen from outside
    const edge = (x, y, c, s) => {
      for (let r = 0; r < W; r++) { const px = Math.round(x + c * r), py = Math.round(y + s * r); if (solid(px, py)) return add(px + 0.5, py + 0.5, -c, -s); }
    };
    if (x1 >= x0) {
      const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = y0 + h * 0.58;
      edge(x0 - 2, cy, 1, 0); edge(x1 + 2, cy, -1, 0);                                   // left, right
      const q = Math.SQRT1_2, far = Math.hypot(w, h) / 2 + 3;
      edge(cx - q * far, y0 + h / 2 - q * far, q, q); edge(cx + q * far, y0 + h / 2 - q * far, -q, q);   // shoulders
      const count = Math.max(1, Math.min(6, Math.round(w / n / 7)));
      for (let i = 0; i < count; i++) {                                                   // up
        const x = Math.round(x0 + (w * (i + 0.5)) / count);
        for (let dx of [0, -2 * n, 2 * n, -n, n]) {          // the highest point near this column
          let top = y0; while (top < y1 && !solid(x + dx, top)) top++;
          if (top < y0 + h * 0.4 || dx === n) { add(x + dx + 0.5, top + 0.5, 0, -1); break; }
        }
      }
    }
    list.top = y0 <= y1 ? y0 / n - AY : undefined;   // highest point above the anchor
    if (spikeCache.size > 200) spikeCache.clear();
    spikeCache.set(key, list);
    return list;
  }
  // BAD THINGS: the thing in its own bright colours, a thick solid signal-red rim with teeth, a thin
  // pale edge outside it.
  // The teeth are solid and grow out of the rim: a shape that reads in greyscale and at half size.
  const jagKey = (e, world) => `${e.type}|${e.skin}|${e.state}|${world.chapter}|${e.size || ''}|${e.n || ''}`;
  // one sharp tooth: from just inside the outline outwards, `len` long, `w` half as wide at its foot
  function teeth(g, x, y, list, len, w, colour) {
    g.fillStyle = colour; g.beginPath();
    for (const [px, py, c, s] of list) {
      const bx = x + px - c * 0.5, by = y + py - s * 0.5;
      g.moveTo(bx - s * w, by + c * w); g.lineTo(bx + c * (len + 0.5), by + s * (len + 0.5)); g.lineTo(bx + s * w, by - c * w); g.closePath();
    }
    g.fill();
  }
  function danger(target, x, y, paint, jag, mask, e, unit) {
    const sheets = sheetsFor(target), [raw, tmp] = sheets;
    const half = Math.min(AX, Math.ceil((e.w || 30) / unit / 2) + 16), tall = Math.min(AY, Math.ceil((e.h || 30) / unit) + (e.type === 'pulse' ? 34 : 20));
    const crop = [AX - half, AY - tall, 2 * half, tall + 12];
    prepare(sheets, crop, paint);
    const list = spikesFor(jag);
    const out = [target, ...(masks && mask ? [masks[mask].g] : [])];
    const ring = (colour, offsets) => {
      fill(sheets, crop, colour);
      for (const t of out) for (const [dx, dy] of offsets) lay(t, tmp, crop, x + dx, y + dy);
    };
    target.setTransform(1, 0, 0, 1, 0, 0);
    ring('#FFE9E2', FAR);
    for (const t of out) teeth(t, x, y, list, 6.6, 3.6, '#FFE9E2');
    ring(SIGNAL, NEAR);
    for (const t of out) teeth(t, x, y, list, 5.6, 2.6, SIGNAL);
    ring('#16060E', ROUND1);
    for (const t of out) lay(t, raw, crop, x, y);
  }
  // Rays belong to the stars alone: short pale-gold strokes, a little off the star.
  // How far the thing reaches in eight directions is measured once per look.
  const reachCache = new Map();
  const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
  const MID = { star: 5 };                  // other good things sit in a bubble 23 high
  function reachFor(key, paint, mid) {
    let r = reachCache.get(key);
    if (r) return r;
    prepare(HI, WHOLE, paint);
    const n = HR, d = HI[0].g.getImageData(0, 0, PW * n, PH * n).data;
    r = DIRS.map(([c, s]) => {
      const solid = (k) => { const x = Math.round((AX + c * k) * n), y = Math.round((AY - mid + s * k) * n); return d[(y * PW * n + x) * 4 + 3] > 127; };
      if (solid(15) || solid(14)) return 0;            // something long sticks out here (the thread): no ray
      for (let k = 13; k > 0; k--) if (solid(k)) return k;
      return 6;
    });
    if (reachCache.size > 100) reachCache.clear();
    reachCache.set(key, r);
    return r;
  }
  function rays(g, x, y, reach, now, id, near, grounded, reduced) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    DIRS.forEach(([c, s], i) => {
      if (!reach[i] || (grounded && s > 0.5)) return;
      // towards a neighbour there is no ray, so that stars in an arc stay apart
      for (const [nx, ny] of near) {
        const dx = nx - x, dy = ny - y, dist = Math.hypot(dx, dy);
        if (dist > 0.5 && dist < 2 * reach[i] + 14 && (dx * c + dy * s) / dist > 0.7) return;
      }
      const long = reduced || (Math.floor(now * 1.4 + id * 0.5) + i) % 2 === 0;
      const from = reach[i] + 2.2, to = from + (long ? 4 : 2.4);
      const ray = [[x + 0.5 + c * from, y + s * from], [x + 0.5 + c * to, y + s * to]];
      stroke(g, ray, 'rgba(30,18,40,.55)', 1.9);
      stroke(g, ray, '#FFE38A', 1);
    });
  }
  let masks = null;                          // full-size copies per group, for the contrast check only
  function rimmed(target, x, y, paint, colour, { around = null, alpha = 1, mask = null, outer = null, flash = false, crop = WHOLE } = {}) {
    const sheets = sheetsFor(target), [raw, tmp] = sheets;
    around ??= target.hi ? ROUND1 : RING;
    prepare(sheets, crop, paint);
    if (flash) {                              // all white for an instant
      raw.g.globalCompositeOperation = 'source-atop';
      raw.g.fillStyle = '#FFFFFF'; raw.g.fillRect(...crop); raw.g.globalCompositeOperation = 'source-over';
    }
    target.setTransform(1, 0, 0, 1, 0, 0);    // whoever drew before may have left the origin elsewhere
    if (alpha > 0) {
      const out = [target, ...(masks && mask ? [masks[mask].g] : [])];
      if (outer) {                          // a second ring, two stitches out
        fill(sheets, crop, outer);
        for (const t of out) for (const [dx, dy] of target.hi ? ROUND2 : RING2) lay(t, tmp, crop, x + dx, y + dy);
      }
      fill(sheets, crop, colour);
      target.globalAlpha = alpha;
      for (const t of out) for (const [dx, dy] of around) lay(t, tmp, crop, x + dx, y + dy);
      target.globalAlpha = 1;
    }
    lay(target, raw, crop, x, y);
    if (masks && mask) lay(masks[mask].g, raw, crop, x, y);
  }
  let signCanvas = null;
  function dangerSign() {                    // 13 x 14 stitches
    signCanvas ??= hiCanvas(13, 14, (g) => {
      const box_ = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
      box_(0.6, 0.6, 11.8, 12.8, 3, '#3A0A10'); box_(1, 1, 11, 12, 2.6, '#FFFFFF'); box_(2, 2, 9, 10, 1.8, SIGNAL);
      box_(5, 3, 3, 5.2, 1.4, '#FFFFFF'); disc(g, 6.5, 10, 1.5, '#FFFFFF');
    });
    return signCanvas;
  }
  function collectMasks() {
    const mk = () => { const c = canvasOf(k.cols, k.rows); return { c, g: c.getContext('2d', { willReadFrequently: true }) }; };
    masks = { plat: mk(), haz: mk(), star: mk() };
  }

  // ---- size and quality: fewer device pixels per stitch when the frames get slow ----
  const LEVELS = 3;                          // 0 = sharpest
  let level = 0, ups = 0, sum = 0, count = 0, warm = 0, good = 0;
  let trial = 0, ceiling = 0;                // mean frame time before a step down; a rate that is not ours to fix
  const adaptive = opts.adaptive !== false && !opts.low;
  function setQuality(q) {
    const next = Math.max(0, Math.min(LEVELS - 1, q | 0));
    if (next === level) return;
    level = next;
    view = null;                             // resize with the next frame
  }
  // Slow frames: step down on trial and stay there only if the frames really get faster. Otherwise
  // something else limits the rate (a phone in Low Power Mode draws 30 a second): back to sharp.
  function watch(interval) {
    if (!adaptive || interval <= 0 || interval > 0.25) return;     // hidden tab, first frame
    if (warm < 2) { warm += interval; return; }
    sum += interval; count++;
    if (sum < 2) return;
    const mean = sum / count;
    sum = 0; count = 0;
    good = mean < 0.018 ? good + 1 : 0;
    if (mean < 0.019) ceiling = 0;                // the limit is gone (Low Power Mode off)
    if (trial) {
      const helped = mean < trial * 0.88;
      trial = 0;
      if (!helped) { ceiling = mean; setQuality(level - 1); warm = 1; return; }
    }
    if (mean > Math.max(0.022, ceiling * 1.25) && level < LEVELS - 1) { trial = mean; setQuality(level + 1); warm = 1; good = 0; }
    else if (good >= 5 && level > 0 && ups < 1) { ups++; setQuality(level - 1); warm = 1; good = 0; }
  }

  function resize(v) {
    view = v;
    sceneKey = '';
    k.resize(v.css.w, v.css.h, v.scale, Math.min(v.dpr, 2), level);
    backKey = frontKey = '';
    if (masks) collectMasks();
  }
  let backKey = '', frontKey = '', hemRow = 1e5, pokeQueued = false, pokeUntil = 0;
  const wingOf = () => Math.round(view.left / view.scale / k.unit);
  const stageOf = () => Math.round(view.w / k.unit);

  function onEvent(e, world) {
    particles.onEvent(e, world);
    if (e.type === 'teig') bites.push({ x: e.x, y: e.y, t0: null });
    if (e.type === 'pfote') pawPending = 1;
    else if (e.type === 'schubs') {
      pawPending = 2;
      const p = world.platforms.find((q) => e.x >= q.x && e.x <= q.x + q.w + 8 && Math.abs(q.y - e.y) < 8);
      pushed.push({ x: e.x, y: e.y, t0: null, out: p ? Math.max(0, Math.min(9, Math.round((p.x + p.w - e.x) / k.unit))) : 8, plat: p ? p.id : 0 });
    }
    if (e.type === 'hit') { shake = 2; hitPending = { life: !e.box }; }
    else if (e.type === 'smash' || e.type === 'drop') shake = Math.max(shake, 0.4);
    else if (e.type === 'boss' && (e.step === 'hit' || e.step === 'attack')) shake = Math.max(shake, 0.5);
  }

  // A life lost: a heart jumps out of her, breaks, and both halves fly to the lives chip (top left).
  const halfOf = [[0.6, -3], [-1, -0.5], [1, 1.5], [-0.4, 4], [0.2, 6]];          // where the halves part
  function halfHeart(g, x, y, side, size) {
    g.save(); g.translate(x, y); g.scale(size, size);
    g.beginPath();
    g.moveTo(side * 9, -9); for (const [px, py] of [[0.2, -9], ...halfOf, [0, 9], [side * 9, 9]]) g.lineTo(px, py);
    g.closePath(); g.clip();
    shape(g, HEART_PATH, '#E21B33', '#5A0613', 0.9);
    g.beginPath(); g.arc(-3, -1, 2, Math.PI, Math.PI * 1.55); g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.2; g.lineCap = 'round'; g.stroke();
    stroke(g, halfOf, '#5A0613', 1);
    g.restore();
  }
  let HEART_PATH = null;
  function lostHeart(g, x, y, v, unit, p) {
    HEART_PATH ??= new Path2D('M 0 6 C -2.5 4.2 -6 1.6 -6 -2 C -6 -6.4 -1.2 -6.8 0 -3.2 C 1.2 -6.8 6 -6.4 6 -2 C 6 1.6 2.5 4.2 0 6 Z');
    const st = v.scale * unit, safe = v.css.safe || {};
    const tx = Math.round(((safe.l || 0) + 34) / st), ty = Math.round(((safe.t || 0) + 34) / st);
    const fly = Math.max(0, (p - 0.3) / 0.7), ease = fly * fly * (3 - 2 * fly);
    const hx = x + (tx - x) * ease, hy = y - Math.sin(Math.min(1, p / 0.3) * Math.PI / 2) * 22 + (ty - (y - 22)) * ease;
    const apart = p < 0.18 ? 0 : Math.sin(Math.min(1, (p - 0.18) / 0.82) * Math.PI) * 5;
    const size = p > 0.85 ? 0.8 : 1.5;
    g.setTransform(1, 0, 0, 1, 0, 0);
    halfHeart(g, hx - apart, hy + apart * 0.6 - 8, -1, size);
    halfHeart(g, hx + apart, hy + apart * 0.9 - 8, 1, size);
  }

  // What she pushed flies forward over the edge, ahead of her, turning, and breaks in the picture: a
  // few flat shards and the one thing that says what it was. The flight is in front of everything, the
  // pieces lie behind stars and goods and are soon gone. Placed on the screen rather than in the world,
  // so that it stays in front of her while she runs on. Harmless, so no rim and no "!".
  const SHARD = ['#D0642C', '#6FB7DE', '#B9BDD0', '#35B36A', '#4FA0E0', '#3FA860'];
  const flat = (g, points, colour) => {
    const p = new Path2D(); points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath();
    shape(g, p, colour, '#2A1C33', 0.55);
  };
  const flower = (g, petal) => {
    stroke(g, [[-4, -0.6], [0, -2]], '#2F8F3C', 1.2);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; disc(g, 1 + Math.cos(a) * 2, -2.6 + Math.sin(a) * 1.7, 1.7, petal); }
    disc(g, 1, -2.6, 1.3, '#FFD21E');
  };
  const TELLTALE = [                          // flower, handle, candle, spout, flower, cork
    (g) => flower(g, '#FF6F9A'),
    (g) => { g.beginPath(); g.arc(0, -2.6, 2.6, 0, Math.PI * 2); g.strokeStyle = '#2A1C33'; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = SHARD[1]; g.lineWidth = 1.3; g.stroke(); },
    (g) => { flat(g, [[-4, -3.4], [3, -3.4], [3, -0.4], [-4, -0.4]], '#FFF1D2'); disc(g, 4.6, -2, 1.3, '#FF8A14'); },
    (g) => { flat(g, [[-4, -1], [2, -4.6], [3.4, -2.8], [-2.6, 0]], SHARD[3]); flat(g, [[1.6, -6.2], [5.4, -4.6], [3.4, -2]], '#8FD069'); },
    (g) => flower(g, '#FFFFFF'),
    (g) => { flat(g, [[-2.4, -4], [2.4, -4], [1.8, 0], [-1.8, 0]], '#E0B070'); },
  ];
  function broken(g, X, floor, chapter, age) {
    const i = chapter - 1, out = Math.min(1, age / 0.14), hop = Math.sin(out * Math.PI) * 5;
    for (const [dx, points] of [[-11, [[-4, 0], [-2, -4], [1, -1.6], [4, -3], [4, 0]]], [3, [[-4, 0], [-3, -3], [1, -2.4], [3, 0]]], [13, [[-3, 0], [0, -4.4], [3.6, 0]]]]) {
      g.setTransform(1, 0, 0, 1, X + dx * (0.4 + 0.6 * out), floor - hop);
      flat(g, points, SHARD[i]);
    }
    g.setTransform(1, 0, 0, 1, X - 1 - 3 * out, floor - hop * 1.6);
    TELLTALE[i](g);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  const UP = 72, PULL = 140, LIES = 0.5;      // the arc, in stitches and seconds
  function drawScores(g, now, sy) {                       // "+2", small, where the thing was
    for (const f of pushed) {
      const t = now - f.t0;
      if (f.t0 === null || t > 0.8 || t < 0) continue;
      g.save();
      g.setTransform(1, 0, 0, 1, f.x0 + 18, sy(f.y) - 16 - (reducedMotion ? 4 : t * 14));      // just ahead of her
      g.scale(0.6, 0.6);
      for (const [colour, w] of [['#140E1E', 4.6], ['#FFF4C0', 2.1]]) {
        stroke(g, [[-7, -5], [-1, -5]], colour, w); stroke(g, [[-4, -8], [-4, -2]], colour, w);
        g.strokeStyle = colour; g.lineWidth = w; g.beginPath();
        g.moveTo(2, -7.5); g.bezierCurveTo(2, -11.5, 9, -11.5, 8.6, -7);
        g.bezierCurveTo(8.4, -4.6, 3.5, -2.6, 2, 0); g.lineTo(9, 0); g.stroke();
      }
      g.restore();
    }
  }
  function drawPushed(g, behind, world, now, wingRight, sx, sy, seenRows, unit) {
    for (let i = pushed.length - 1; i >= 0; i--) {
      const f = pushed[i];
      if (f.t0 === null) { f.t0 = now; f.x0 = sx(f.x) + f.out; }
      const s = now - f.t0, y0 = sy(f.y);
      if (s < 0 || (f.hit !== undefined && s > f.hit + LIES)) { pushed.splice(i, 1); continue; }
      const q = f.hit ?? s;
      let X = Math.min(wingRight - 16, f.x0 + 4 + 26 * (1 - Math.exp(-9 * q)) + 22 * q), Y = y0 - UP * q + PULL * q * q;
      if (f.hit === undefined) {
        // it lands on the first platform its path meets on the way down, else in the gap within the picture
        const gap = Math.max(y0 + 8, Math.min(y0 + 44, seenRows - 13));
        let floor = null;
        if (q > UP / (2 * PULL)) {
          for (const p of world.platforms) {
            if (p.id === f.plat) continue;
            const top = sy(p.y);
            if (f.prevY <= top + 1 && Y >= top && X >= sx(p.x) - 4 && X <= sx(p.x + p.w) + 4) { floor = top; break; }
          }
          if (floor === null && Y >= gap) floor = gap;
        }
        if (floor !== null) {                  // remembered in the world, so that the pieces stay put
          f.hit = s; f.wx = f.x + (X - sx(f.x)) * unit; f.wy = f.y + (floor - y0) * unit;
        }
        f.prevY = Y;
      }
      if (f.hit !== undefined) {
        const age = s - f.hit;
        behind.globalAlpha = age < LIES - 0.1 ? 1 : 0.5;
        broken(behind, sx(f.wx), sy(f.wy), world.chapter || 1, age);
        behind.globalAlpha = 1;
        continue;
      }
      g.save();
      g.setTransform(1, 0, 0, 1, Math.round(X), Math.round(Y) - 10);
      g.rotate(reducedMotion ? 0.6 : 0.3 + s * 8);
      drawCup(g, world.chapter, 0, 10);
      g.restore();
    }
  }

  // Is she under (or about to be under) something hanging that she is not running into? Then she
  // ducks: `duck` 0, 0.5 (in between) or 1. `clamp` 0..1 also holds the drawing below `edge`, for the
  // top of a short hop under a high one. Read from the entities only; a hit keeps the normal pose.
  const FLAT_TOP = 20;                        // stitches from the edge's row down to her feet, at least
  function duckFor(world, unit) {
    const c = world.cat, res = { duck: 0, clamp: 0, edge: 0 };
    if (c.big > 0 || c.state === 'carried' || c.state === 'scene') return res;
    const v = Math.max(150, c.vx || 0), front = c.x + 18 * unit, back = c.x - 27 * unit;
    for (const e of world.entities) {
      if (e.type !== 'haenger' || e.state !== 'idle' || e.hit) continue;
      const ahead = e.x - e.w / 2 - 3 * unit - front, past = back - (e.x + e.w / 2 + 3 * unit);
      if (ahead > 0.25 * v || past > 0.07 * v) continue;
      const py = e.py ?? e.y + (e.low ? 64 : 118), height = py - c.y;
      if (c.grounded) { if (Math.abs(height) > 6) continue; }
      else {                                  // in the air: only if this hop stays clear of it
        const rise = c.vy < 0 ? (c.vy * c.vy) / (2 * (c.held ? PHYS.gHold : PHYS.gCut)) : 0;
        if (height < -6 || height + rise + PHYS.catH >= py - e.y) continue;
      }
      const level = ahead > 0.2 * v || past > 0 ? 0.5 : 1;
      if (level <= res.duck) continue;
      res.duck = level; res.edge = e.y;
      res.clamp = ahead > 0 ? Math.max(0, 1 - ahead / (0.2 * v)) : past > 0 ? Math.max(0, 1 - past / (0.07 * v)) : 1;
    }
    return res;
  }

  function draw(world, cam, v, { alpha = 1, now = 0, reduced = false, focus = 0, wear = null } = {}) {
    sceneKey = '';
    watch(last === null ? 0 : now - last);
    if (v !== view) resize(v);
    const t0 = performance.now();
    const dt = last === null ? 0 : Math.min(0.05, Math.max(0, now - last));
    last = now;
    particles.setReduced(reduced);
    particles.step(dt);
    shake = Math.max(0, shake - dt * (shake > 1 ? 9 : 3.5));
    if (hitPending) { hitAt = now; hitHeart = hitPending.life; hitPending = null; }
    const sinceHit = reduced ? 9 : now - hitAt;
    if (pawPending) { paw = pawPending; pawAt = now; pawPending = 0; }
    if (paw && now - pawAt > (paw === 1 ? 0.45 : 0.25)) paw = 0;
    const unit = k.unit, ch = world.chapter || 1;
    const has = (id) => world.weather === id || world.weather2 === id;
    const camX = lerp(cam.px, cam.x, alpha), camY = lerp(cam.py, cam.y, alpha);
    const catX = lerp(world.cat.px, world.cat.x, alpha), catY = lerp(world.cat.py, world.cat.y, alpha);
    const wing = wingOf(), stage = stageOf(), cols = k.cols, rows = k.rows;
    const ox = (camX - cam.anchor * v.w) / unit - wing, oy = (camY - v.ground) / unit;
    let io = Math.floor(ox), jo = Math.floor(oy);
    const fx = ox - io, fy = oy - jo;
    const amp = !reduced && shake > 0 ? Math.round(shake * 2) : 0;
    if (amp) { io += Math.round(Math.sin(now * 61) * amp); jo += Math.round(Math.cos(now * 47) * amp); }
    const storm = has('sturm');
    // every ordinary door has a place of its own; the next one is built while this one is running
    const want = world.place === undefined ? world.door : world.place;   // null: a boss, no place
    const place = !world.boss && PLACES[want] ? want : null;
    if (world.door !== placeDoor || camX < placeX - 40) {
      placeDoor = world.door; placeX = camX;
      // the simulation says which place comes next (after a boss: the one behind it)
      const placeAt = (door) => (world.place === undefined ? door : placeFor(world.seed, door, !!world.daily));
      const next = placeAt(world.door + 1) ?? placeAt(world.door + 2);
      if (next) setTimeout(preloadPlace, 3000, next);
      if (isBossDoor(world.door + 1)) setTimeout(preloadStrips, 1500, chapterOf(world.door + 1));
    }
    const sightSt = Number.isFinite(world.sight) ? catX / unit - camX / unit + (cam.anchor * v.w) / unit + wing + world.sight / unit : 1e5;
    const env = {
      place, travel: camX - placeX,
      ch, t: now, cols, rows, unit, reduced, storm, weather: world.weather, weather2: world.weather2,
      ice: has('eis'), polar: has('polar'), grey: has('grau'), door: world.door,
      H: Math.round((v.ground - camY * 0.12) / unit), scroll: camX / unit,
      hud: Math.round((56 + (v.css.safe?.t || 0)) / v.scale / unit),
    };
    const kk = { unit, now, reduced, alpha };

    // The scenery is soft anyway: it is knitted again at most 30 times a second, and the weather in
    // front of it on the other frames.
    const tick = Math.floor(now * 30 + 0.01);
    // how far above the clouds the picture is: the lower lane fades out, the upper one in
    // `rise` 0..1 is read off the camera alone, so the picture is the same on the way up and down
    const rise = world.sky ? Math.max(0, Math.min(1, (-camY - 50) / 350)) : 0;
    const theme = world.sky?.theme || 'wolken';
    const high = Math.max(0, Math.min(1, (rise - 0.35) / 0.4));
    // the way down belongs to the upper lane: there for her up there (and behind her once she has used it)
    const downShown = !!world.sky && !world.sky.fell && (world.cat.lane === 'sky' || catY < -20 && catX > (world.sky.join ?? 0));
    const laneAlpha = (o) => (o.role === 'down' ? (downShown ? 1 : 0) : !world.sky || o.role === 'stair' || o.role === 'join' ? 1 : (o.role === 'sky' || o.lane === 'sky' ? high : 1 - high));
    const bKey = `${tick}|${rise.toFixed(3)}|${place}|${ch}|${world.weather}|${world.weather2}|${world.door}`;
    const layers = ['world', 'things', 'actor'];
    const redrawBack = bKey !== backKey;
    if (redrawBack) layers.push('back');
    const hasFront = wing > 0 || (rise < 0.5 && ch !== 5 && ['schnee', 'niesel', 'frost', 'sturm', 'tau'].some(has)) || now < pokeUntil || pokeQueued;
    const fKey = hasFront ? `${tick}|${rise < 0.5}|${ch}|${world.weather}|${world.weather2}` : 'none';
    const redrawFront = fKey !== frontKey && (!redrawBack || frontKey === '' || now - frontAt > 0.05);
    if (redrawFront) layers.push('front');
    k.begin(layers);
    // ---- back ----
    k.setOffset('back', 0, 0);
    if (redrawBack) {
      backKey = bKey;
      const b = k.g.back;
      const calm = reduced ? { ...env, t: 0 } : env;
      const depth = bankDepth(rows), seam = Math.round(-depth + rise * (rows + 2 * depth));    // above it: the sky
      hemRow = 1e5;
      if (seam - depth < rows) {
        // the world below sinks away as she rises
        const sunk = camY - rise * 260;
        drawSky(b, calm);
        drawParallax(b, ch, { x: camX, y: sunk }, v, unit, cols, rows, calm.t, calm);
        const hemY = Math.max(112, Math.min(178, v.h - v.ground - 30));
        hemRow = Math.round((v.ground + hemY - sunk) / unit);
        drawHem(b, ch, Math.floor((camX * 1.15) / unit), hemRow, cols, rows, now);
      }
      if (rise > 0) {
        b.save(); b.beginPath(); b.rect(0, 0, cols, Math.max(0, seam)); b.clip();
        if (seam > 0) drawSkyWorld(b, theme, { cols, rows, gr: Math.round(v.ground / unit), t: calm.t, scroll: camX / unit });
        b.restore();
        if (rise < 1) drawBank(b, theme, seam, cols, rows, camX / unit, calm.t);
        if (seam > hemRow) hemRow = 1e5;
      }
    }
    if (masks) for (const m of Object.values(masks)) m.g.clearRect(0, 0, cols, rows);

    // ---- world ----
    const g = k.g.world;
    k.setOffset('world', fx, fy);
    const sx = (x) => Math.round(x / unit) - io, sy = (y) => Math.round(y / unit) - jo;
    const seen = (x0, x1) => x1 / unit - io > -30 && x0 / unit - io < cols + 30;
    const at = (x, y, fn, on = g) => { on.setTransform(1, 0, 0, 1, x, y); fn(on); on.setTransform(1, 0, 0, 1, 0, 0); };
    for (const p of world.platforms) {
      if (p.role !== 'threshold' || !seen(p.x - 100, p.x + 250)) continue;
      const px = p.x + 40;
      at(sx(px + 75), sy(p.y), () => drawPocket(g, p.door, Math.max(0, Math.min(1, (catX - (px - 30)) / 110)), unit, ch));
    }
    // the last boss is a tree in the world: behind its platforms
    const tree = world.boss && world.boss.id === 'baum';
    if (tree) at(sx(world.cat.x + world.boss.x), sy(world.boss.y), () => drawBoss(g, world.boss, world, now, kk));
    // "this way up": the light stands where the way begins, behind its steps
    const onThings = (p, fn) => {                 // smooth things among the platforms
      const t = k.g.things;
      t.globalAlpha = laneAlpha(p); at(sx(p.x), sy(p.y), fn, t); t.globalAlpha = 1; g.globalAlpha = 1;
    };
    if (world.sky && rise < 0.6 && !world.sky.fell && seen(world.sky.up - 200, world.sky.up + 200)) at(sx(world.sky.up + 30), sy(world.sky.top + 450), (on) => at(sx(world.sky.up + 30), sy(world.sky.top + 450), (st) => drawBeacon(on, st, 0, 0, reduced ? 0 : now), k.g.things));
    for (const p of world.platforms) {
      if (!seen(p.x, p.x + p.w) || laneAlpha(p) < 0.04) continue;
      g.globalAlpha = laneAlpha(p);
      // (crumbling steps are drawn like every crumbling platform)
      if ((p.role === 'stair' || p.role === 'down') && p.kind !== 'cap') { onThings(p, (on) => drawStair(on, p, reduced ? 0 : now, unit, p.role === 'down')); continue; }
      if (p.role === 'sky' && isThing(p) && p.kind !== 'bounce') { onThings(p, (on) => drawSkyPlatform(on, p, world, reduced ? 0 : now, unit, theme)); continue; }
      if (p.role === 'sky') {
        let own = false;
        at(sx(p.x), sy(p.y), (on) => { own = drawSkyPlatform(on, p, world, reduced ? 0 : now, unit, theme); });
        if (own) { g.globalAlpha = 1; continue; }
      }
      at(sx(p.x), sy(p.y), (on) => drawPlatform(on, p, world, now, kk));
      g.globalAlpha = 1;
      if (masks) at(sx(p.x), sy(p.y), (on) => drawPlatform(on, p, world.weather === 'nebel' ? { ...world, weather: 'klar' } : world, now, kk), masks.plat.g);
    }
    if (world.sky && high > 0.5) at(0, 0, (on) => drawReins(on, world.platforms, unit, sx, sy), k.g.things);
    if (storm) streaks(g, world, catX, now, sx, sy);
    // the two doors of a fork stay where they are once one is taken, until they have left the screen
    if (world.fork) fork = world.fork;
    if (fork) {
      const gap = fork.x - world.cat.x;
      if (gap < -600 || gap > 2500) fork = null;
      else for (const [side, y] of [['top', fork.yTop], ['bottom', fork.yBottom]]) {
        const near = Math.abs(world.cat.y - y) < Math.abs(world.cat.y - (side === 'top' ? fork.yBottom : fork.yTop));
        const open = near ? Math.max(0, Math.min(1, (70 - gap) / 50)) : 0;
        rimmed(g, sx(fork.x), sy(y), (on) => drawForkDoor(on, fork[side], side, open, reduced ? 0 : now), '#FFFFFF', { around: RING.slice(0, 4) });
      }
    }
    const grey = has('grau') ? world.grey : 0;
    pale = has('nebel') || sightSt < 9000;
    const near = world.entities.filter((e) => e.state !== 'gone' && seen(e.x - 120, e.x + 120) && laneAlpha(e) > 0.5);
    // One visual language. Good: golden halo, pale gold rim, gentle bobbing, sparkles. Bad: red-orange
    // jagged rim, trembling, a "!" when it comes into view. Neutral: a thin white rim, nothing else.
    const order = { neutral: 0, bad: 1, good: 2 };
    near.sort((p, q) => order[classOf(p)] - order[classOf(q)]);
    const mids = (e) => MID[e.type] ?? 10;
    const goods = near.filter((e) => classOf(e) === 'good').map((e) => [sx(e.x), sy(e.y) - mids(e)]);
    const t = k.g.things;                      // crisp layer: hardly any stitch pattern
    k.setOffset('things', fx, fy);
    reducedMotion = reduced;
    drawPushed(k.g.actor, t, world, now, wing + stage, sx, sy, Math.floor(v.h / unit), unit);
    k.g.actor.setTransform(1, 0, 0, 1, 0, 0);
    for (const e of near) {
      const cls = classOf(e), x = sx(e.x), y = sy(e.y), paint = (on) => drawThing(on, e, world, now, kk);
      if (e.type === 'haenger') {
        // its shadow on the ground shows how far it reaches; the thing itself is baked, rim and all
        const gy = sy(e.py ?? e.y + (e.low ? 64 : 118)), half = Math.round(e.w / unit / 2);
        g.setTransform(1, 0, 0, 1, 0, 0);       // (the shadow stays on the knitted ground)
        g.fillStyle = 'rgba(14,9,20,.5)'; g.fillRect(x - half, gy, 2 * half, 3);
        for (let i = -half - 2; i < half + 2; i++) g.fillRect(x + i, gy + 3 + (i & 1), 1, 1);
        const jit = reduced ? 0 : (Math.floor(now * 14) + e.id) % 3 === 0 ? 1 : 0;
        at(x + jit, y, paint, t);
        if (masks) { const m = masks.haz.g; m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.beginPath(); m.rect(0, y - 26, m.canvas.width, 36); m.clip(); at(x + jit, y, paint, m); m.restore(); }
      } else if (cls === 'bad') {
        const jit = reduced ? 0 : (Math.floor(now * 14) + e.id) % 3 === 0 ? 1 : 0;
        at(x + jit, y, (on) => drawThingExtra(on, e, world, now), t);                    // threads: no rim
        danger(t, x + jit, y, (on) => drawThing(on, e, world, now, { ...kk, bare: true }), jagKey(e, world), 'haz', e, unit);
        at(x + jit, y, (on) => drawThingLabel(on, e, world), t);
      } else if (e.type === 'star' && e.state !== 'used') {
        const bob = reduced || e.state === 'flying' ? 0 : Math.round(Math.sin(now * 4 + e.id * 0.9) * 1.6);
        if (grey > 0) t.globalAlpha = 0.8;             // marker: the shader keeps the colour
        const reach = reachFor(`star|${e.value >= 2 ? 2 : 1}`, paint, MID.star);
        rays(t, x, y - MID.star + bob, reach, now, e.id, goods, false, reduced);
        at(x, y + bob, paint, t);
        if (masks) at(x, y + bob, paint, masks.star.g);
        t.globalAlpha = 1;
      } else if (cls === 'good') {                       // bubbles: calm, round, bobbing
        const bob = reduced || e.type === 'faden' ? 0 : Math.round(Math.sin(now * 3 + e.id * 0.9) * 2);
        t.globalAlpha = grey > 0 ? 0.8 : 1;
        at(x, y + bob, paint, t);
        t.globalAlpha = 1;
      } else at(x, y, paint, t);                          // neutral: no rim at all
    }
    // THE danger sign: red with a white "!", directly above every hazard for as long as it can hurt
    // (on top of a hanger). Drawn last, so that no star hides it; one sign for things standing close.
    // Only once the thing itself is at least partly in the picture: before that a falling thing
    // announces itself by its thread and shadow.
    const marks = [], seenRows = Math.floor(v.h / unit);
    for (const e of near) {
      if (classOf(e) !== 'bad') continue;
      const x = sx(e.x), half = Math.round((e.w || 30) / unit / 2);
      if (x + half < wing + 4 || x - half > Math.min(wing + stage - 4, sightSt - 8)) continue;
      if (sy(e.y) < 5 || sy(e.y) - (e.h || 30) / unit > seenRows - 4) continue;
      const jag = e.type === 'haenger' ? null : spikesFor(jagKey(e, world));
      const top = e.type === 'haenger' ? sy(e.y) - 27 : Math.floor(sy(e.y) + (jag.top ?? -e.h / unit)) - 6;       // above the teeth
      marks.push([Math.max(wing + 7, Math.min(wing + stage - 7, x)), Math.max(env.hud + 11, top)]);
    }
    marks.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < marks.length; i++) {
      let [x0, y] = marks[i], x1 = x0;
      while (marks[i + 1] && marks[i + 1][0] - x1 < 24 && Math.abs(marks[i + 1][1] - y) < 16) { i++; x1 = marks[i][0]; y = Math.min(y, marks[i][1]); }
      t.drawImage(dangerSign(), Math.round((x0 + x1) / 2) - 6, y - 11, 13, 14);
    }
    const pk = { unit, now, reduced, sx, sy };
    particles.draw(g, world, 'back', pk);
    if (world.sky?.hint && high < 0.5) drawFeather(t, world, sx, camY - v.ground, unit, sy);
    

        // ---- actors ----
    const a = k.g.actor;
    k.setOffset('actor', 0, fy);
    a.setTransform(1, 0, 0, 1, 0, 0);
    const catSX = Math.round((catX - camX + cam.anchor * v.w) / unit) + wing;
    const catSY = Math.round(catY / unit) - jo;
    if (world.boss && !tree) {
      const boss = world.boss;
      a.setTransform(1, 0, 0, 1, catSX + Math.round(boss.x / unit), Math.round(boss.y / unit) - jo);
      drawBoss(a, boss, world, now, kk);
    }
    // how long she has been hiding: after 3 s the tail gives her away every few seconds
    if (focus < 0.3) hiddenSince = null; else if (hiddenSince === null) hiddenSince = now;
    const hidden = hiddenSince === null ? 0 : now - hiddenSince;
    const wag = hidden > 3 && (hidden - 3) % 3 < 0.7 && !reduced ? (Math.floor(now * 9) % 2 ? 1 : -1) : 0;
    const low = duckFor(world, unit);
    const shift = low.clamp ? Math.round(Math.max(0, sy(low.edge) + FLAT_TOP - catSY) * low.clamp) : 0;
    rimmed(a, catSX, catSY + shift, (on) => {
      drawCat(on, world.cat, world, now, { ...kk, hide: focus >= 0.3, wag, wear, duck: low.duck, paw });
      if (world.cat.carry?.sail) drawHat(on, reduced ? 0 : now);
      else if (world.cat.state === 'carried') drawMitten(on, world.cat, world, now);
    }, sinceHit < 0.07 ? '#E8321E' : '#FFFFFF', { outer: pale ? '#241634' : null, flash: sinceHit < 0.07,   // on pale fog: a dark line too
      crop: world.cat.big > 0 || world.cat.state === 'carried' ? WHOLE : [AX - 48, AY - 56, 86, 72] });
    for (let i = bites.length - 1; i >= 0; i--) {
      const f = bites[i], u = (now - (f.t0 ??= now)) / 0.5;
      if (u > 1 || u < 0) { bites.splice(i, 1); continue; }
      a.setTransform(1, 0, 0, 1, 0, 0);
      drawBite(a, sx(f.x), sy(f.y) - 10, u);
    }
    drawScores(a, now, sy);
    particles.draw(a, world, 'front', { unit, now, reduced, sx: (x) => catSX + Math.round((x - catX) / unit), sy });
    if (hitHeart && sinceHit < 0.85) lostHeart(a, catSX, catSY - 24, v, unit, sinceHit / 0.85);

    // ---- front ----
    k.setOffset('front', 0, 0);
    if (pokeQueued) { pokeQueued = false; pokeUntil = now + 1; }
    const poked = now < pokeUntil;
    if (redrawFront) {
      frontKey = fKey; frontAt = now;
      const f = k.g.front;
      if (hasFront) {
        if (rise < 0.5) drawFront(f, env);
        if (wing > 0) drawCuffs(f, ch, wing, stage, cols, rows);
        if (poked) {                          // "there you are"
          text(f, 'Miau!', catSX + 1, catSY - 33, '#140E1E', { scale: 2 });
          text(f, 'Miau!', catSX, catSY - 34, '#FFF4D6', { scale: 2 });
        }
      }
    }
    const speed = dt > 0 ? Math.abs(camX - lastX) / dt : 0;
    lastX = camX;
    blur += (0.6 + Math.min(1, speed / 320) * 0.9 - blur) * Math.min(1, dt * 4 || 1);
    const f2 = Math.max(0, Math.min(1, focus));
    k.present({ changed: layers, reveal: poked ? Math.min(1, (pokeUntil - now) * 4) : 0, focus: f2, blur, hemRow, haze: rise > 0.5 ? SKY_LOOK[theme].haze : (place && PLACES[place].haze) || chapterYarn(ch).haze, catBox: [catSX - 26, catSY - 32 - fy, catSX + 20, catSY + 2 - fy], grey, knee: rise > 0.5 ? SKY_LOOK[theme].knee : (place && PLACES[place].knee) || 0.45, sight: sightSt, lamp: [catSX, catSY - 10 - fy], fog: has('nebel') || sightSt < 9000 ? 0.82 : 0, fogCol: chapterYarn(ch).fog, time: reduced ? 0 : now, wave: storm && !reduced ? 1 : 0, glitter: has('frost') || has('eis') ? 1 : 0 });
    ms = performance.now() - t0;
    stats.grid = { fx, fy, px: k.px, cols, rows };
    stats.ms = ms;
    stats.sprites = stripStats().count;
    stats.particles = particles.count || 0;
    stats.quality = level;
  }
  let frontAt = 0;

  const HAZARDS = new Set(['post', 'drop', 'welle', 'haenger']);
  const GOOD = new Set(['star', 'milch', 'karton', 'minze', 'lametta', 'vogel', 'punkt', 'faden', 'teig']);
  // something drifts down from up there: one large glowing feather
  const FEATHER = new Path2D('M 0 -15 C 6 -11 7.5 -3 6 3 L 3.4 2 L 5 6 C 3.8 9 2 11 0.6 12 L -0.6 12 C -4.6 9 -7 3 -6.4 -2 L -3.6 -1 L -5.6 -6 C -4.4 -10 -2.4 -13 0 -15 Z');
  function drawFeather(g, world, sx, top, unit, sy) {
    const age = world.time - world.sky.hint.t;
    if (age < 0 || age > 5.5) return;
    const swing = Math.sin(age * 2.4);
    const x = sx(world.sky.hint.x + swing * 40), y = sy(top + 30 + age * 82);
    g.setTransform(1.45, 0, 0, 1.45, x, y);
    for (const [r, a] of [[19, 0.14], [13, 0.22]]) { g.globalAlpha = a; disc(g, 0, 0, r, '#FFE27A'); }
    g.globalAlpha = 1;
    g.rotate(0.5 + swing * 0.5);
    g.strokeStyle = '#FFD45C'; g.lineWidth = 4.4; g.lineJoin = 'round'; g.stroke(FEATHER);
    shape(g, FEATHER, '#FFFDF4', '#4A2E5A', 1.1);
    stroke(g, [[0, -12], [-0.4, 0], [0, 12], [0.6, 16.5]], '#D08A30', 1.3);
    for (const [bx, by] of [[3.6, -6], [3.8, -1], [-3.8, 0], [-3, 5]]) stroke(g, [[0, by + 3], [bx, by]], '#E8D8F0', 0.7);
    g.setTransform(1.45, 0, 0, 1.45, x, y);
    for (let i = 0; i < 4; i++) {                          // glitter trailing above it
      const u = (age * 1.4 + i * 0.27) % 1, gx = Math.sin(i * 2.1 + age) * 9, gy = -16 - u * 22;
      const s = 2.6 * (1 - u) + 0.6;
      stroke(g, [[gx - s, gy], [gx + s, gy]], '#FFF1B0', 0.9); stroke(g, [[gx, gy - s], [gx, gy + s]], '#FFF1B0', 0.9);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // her hat, open like a parachute: a smooth thing like the cat, tied to her head
  function drawHat(g, now) {
    const sway = Math.sin(now * 4) * 1.6;
    for (const [hx, dx] of [[-1, -17], [6, -6], [12, 6], [16, 17]]) stroke(g, [[hx, -24], [6 + dx + sway, -46]], '#2A1C33', 0.8);
    const dome = new Path2D();
    dome.moveTo(-15 + sway, -46);
    dome.bezierCurveTo(-15 + sway, -62, -3 + sway, -69, 9 + sway, -68);
    dome.bezierCurveTo(17 + sway, -68, 18 + sway, -74, 26 + sway, -70);             // the tip of the hat flops over
    dome.bezierCurveTo(21 + sway, -66, 27 + sway, -58, 27 + sway, -46);
    dome.closePath();
    shape(g, dome, '#E0201B', '#35263F', 1.3);
    stroke(g, [[-8 + sway, -53], [-2 + sway, -62], [6 + sway, -65]], '#FF6A58', 2);
    for (const x of [-4, 16]) stroke(g, [[x + sway, -47], [6 + sway + (x - 6) * 0.4, -64]], '#9E1412', 1);
    const brim = new Path2D(); brim.roundRect(-17 + sway, -49, 46, 7, 3.5);
    shape(g, brim, '#FFFDF6', '#35263F', 1.2);
    disc(g, 27.5 + sway, -70, 5.2, '#35263F'); disc(g, 27.5 + sway, -70, 4, '#FFFDF6');
  }

  function classOf(e) {
    if (GOOD.has(e.type)) return e.state === 'used' ? 'neutral' : 'good';
    if (e.state === 'smashed' || e.state === 'eaten' || e.state === 'gone') return 'neutral';
    if (HAZARDS.has(e.type)) return 'bad';
    if (e.type === 'pulse') return e.state === 'on' || e.state === 'warn' ? 'bad' : 'neutral';
    return e.type === 'kugel' && e.size !== 'B' && e.state !== 'ride' ? 'bad' : 'neutral';
  }

  // streak lines and arrows inside a gust zone, from 1 s before the cat gets there
  function streaks(g, world, catX, now, sx, sy) {
    for (const z of world.zones || []) {
      if (catX < z.x0 - world.speed * 1.2 || catX > z.x1 + 60) continue;
      const dir = z.kind === 'head' ? -1 : 1;
      const x0 = sx(z.x0), w = sx(z.x1) - x0, base = sy(world.cat.groundY);
      for (let i = 0; i < 9; i++) {
        const p = (((now * dir * 0.9 + i * 0.31) % 1) + 1) % 1;
        const x = x0 + Math.round(p * w), y = base - 6 - i * 5;
        box(g, x, y, 7, 1, '#E6E2FA'); box(g, x - 5 * dir + 3, y, 3, 1, '#A9A4D8');
      }
      for (let i = 1; i <= 3; i++) {
        const x = x0 + Math.round((w * i) / 4), y = base - 40;
        const rows = dir > 0 ? ['#...', '.#..', '..#.', '...#', '..#.', '.#..', '#...'] : ['...#', '..#.', '.#..', '#...', '.#..', '..#.', '...#'];
        motif(g, rows, x, y, '#FFD75E'); motif(g, rows, x + 4 * dir, y, '#FFD75E');
      }
    }
  }

  // Title and finale use their own still camera.
  // Title and finale move slowly: thirty pictures a second are enough, the canvas keeps the last one.
  let sceneKey = '';
  function scene(v, t, fn, state = {}) {
    if (v !== view) resize(v);
    const key = `${Math.floor(t * 30)}|${state.wear}|${state.panelH}|${state.treeFall}`;
    if (key === sceneKey) return;
    sceneKey = key;
    const wear = state.wear ?? null;
    backKey = frontKey = '';
    const unit = k.unit;
    k.begin();
    for (const l of ['back', 'world', 'things', 'actor', 'front']) k.setOffset(l, 0, 0);
    const wing = wingOf(), stage = stageOf();
    const env = { t, cols: k.cols, rows: k.rows, unit, wing, stage, view: v, reduced: !!(state.reduced ?? opts.reduced),
      drawCat: (g, cat, world, now, o) => drawCat(g, cat, world, now, { ...o, wear }), drawThing, hud: Math.round((v.css.safe?.t || 0) / v.scale / unit) };
    fn(env);
    if (wing > 0) drawCuffs(k.g.front, 1, wing, stage, k.cols, k.rows);
    k.present({ time: t, focus: 1 });
  }
  const drawTitle = (v, state) => scene(v, state.now || 0, (env) => drawTitleScene(k.g, env, state), state);
  const drawFinale = (v, t, state) => scene(v, t, (env) => drawFinaleScene(k.g, env, t, state || {}), state || {});

  return {
    get masks() { return masks; },
    collectMasks, setQuality,
    poke: () => { pokeQueued = true; },
    resize, draw, drawTitle, drawFinale, onEvent, preload: preloadStrips, stats,
    get knit() { return k; },
  };
}
