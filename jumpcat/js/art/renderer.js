// Puts the knitted picture together: back (sky, parallax, hem), world (platforms and things),
// actor (cat, boss), front (weather, cuffs). Reads the world, never writes it.
import { lerp } from '../shared/balance.js';
import { placeFor } from '../sim/places.js';
import { isBossDoor } from '../sim/weather.js';
import { PHYS, chapterOf } from '../shared/const.js';
import { createKnit } from './knit.js';
import { chapterYarn, box, dot, motif, canvasOf, Y } from './yarn.js';
import { text } from './sprite.js';
import { drawCat, drawMitten } from './cat.js';
import { drawThing, drawForkDoor } from './things.js';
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
  let hitPending = null, hitAt = -9, hitThread = false;
  const stats = { ms: 0, sprites: 0, particles: 0 };
  let placeDoor = 0, placeX = 0;
  let lastX = 0, blur = 1, hiddenSince = null;

  // Hazards and the cat are drawn on a small scratch sheet first, then get a stitched rim: warm
  // red-orange for "do not touch" (their sprites have a dark rim inside it), pale for the cat.
  const PW = 144, PH = 128, AX = 72, AY = 104;
  const sheet = () => { const c = canvasOf(PW, PH); return { c, g: c.getContext('2d', { willReadFrequently: true }) }; };
  const raw = sheet(), tmp = sheet();
  const RING2 = [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -1], [2, -1], [-2, 1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]];
  const RING = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  // Spikes around a bad thing: long sharp points from its outline in ten directions. Worked out once
  // per look (type, skin, state) from the pixels on the scratch sheet.
  const spikeCache = new Map();
  let pale = false;                           // the ground behind is light (fog)
  let fork = null;                            // the last fork seen
  function spikesFor(key) {
    let list = spikeCache.get(key);
    if (list) return list;
    const d = raw.g.getImageData(0, 0, PW, PH).data, solid = (x, y) => x >= 0 && x < PW && y >= 0 && y < PH && d[(y * PW + x) * 4 + 3] > 127;
    let x0 = PW, x1 = 0, y0 = PH, y1 = 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (solid(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    list = [];
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, reach = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
    for (let i = 0; i < 10 && x1 >= x0; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, c = Math.cos(a), s = Math.sin(a);
      if (s > 0.7) continue;                  // nothing pokes into the ground
      for (let r = reach; r > 0; r -= 0.5) {
        if (!solid(Math.round(cx + c * r), Math.round(cy + s * r))) continue;
        list.push([cx + c * r - AX, cy + s * r - AY, c, s]);
        break;
      }
    }
    if (spikeCache.size > 200) spikeCache.clear();
    spikeCache.set(key, list);
    return list;
  }
  function spikes(target, x, y, list, colour, tip) {
    target.fillStyle = '#0E0914';              // a dark edge, so the points also read on pale fog
    for (const [px, py, c, s] of pale ? list : []) {
      for (let r = 1; r <= 8; r++) {
        const w = r < 3 ? 5 : r < 5 ? 4 : 3;
        target.fillRect(Math.round(x + px + c * r - w / 2), Math.round(y + py + s * r - w / 2), w, w);
      }
    }
    for (const [px, py, c, s] of list) {
      for (let r = 1; r <= 7; r++) {
        const w = r < 3 ? 3 : r < 5 ? 2 : 1, qx = Math.round(x + px + c * r - w / 2), qy = Math.round(y + py + s * r - w / 2);
        target.fillStyle = r > 5 ? tip : colour;
        target.fillRect(qx, qy, w, w);
      }
    }
  }
  // Rays mean "good": short pale-gold strokes around a good thing, one stitch free from its rim.
  // How far the thing reaches in eight directions is measured once per look.
  const reachCache = new Map();
  const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
  const MID = { star: 5, faden: 5, vogel: 5, punkt: 4 };
  function reachFor(key, paint, mid) {
    let r = reachCache.get(key);
    if (r) return r;
    raw.g.setTransform(1, 0, 0, 1, 0, 0); raw.g.clearRect(0, 0, PW, PH);
    raw.g.setTransform(1, 0, 0, 1, AX, AY); paint(raw.g); raw.g.setTransform(1, 0, 0, 1, 0, 0);
    const d = raw.g.getImageData(0, 0, PW, PH).data;
    r = DIRS.map(([c, s]) => {
      const solid = (n) => { const x = Math.round(AX + c * n), y = Math.round(AY - mid + s * n); return x >= 0 && x < PW && y >= 0 && y < PH && d[(y * PW + x) * 4 + 3] > 127; };
      if (solid(15) || solid(14)) return 0;            // something long sticks out here (the thread): no ray
      for (let n = 13; n > 0; n--) if (solid(n)) return n;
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
      const from = reach[i] + 3, len = long ? 5 : 3;           // rim (1) + one free stitch
      const wide = i & 1 ? 2 : 1;                              // a diagonal of single stitches would fall apart
      for (let n = 0; n < len; n++) {
        const px = Math.round(x + c * (from + n)), py = Math.round(y + s * (from + n));
        g.fillStyle = 'rgba(30,18,40,.45)'; g.fillRect(px + 1, py + 1, wide, 1);
        g.fillStyle = n === 0 ? '#FFF6CC' : '#FFDF7A'; g.fillRect(px, py, wide, 1);
      }
    });
  }
  let masks = null;                          // full-size copies per group, for the contrast check only
  function rimmed(target, x, y, paint, colour, { around = RING, alpha = 1, mask = null, outer = null, jag = null, flash = false } = {}) {
    raw.g.setTransform(1, 0, 0, 1, 0, 0); raw.g.clearRect(0, 0, PW, PH);
    raw.g.setTransform(1, 0, 0, 1, AX, AY); paint(raw.g);
    if (flash) {                              // all white for an instant
      raw.g.setTransform(1, 0, 0, 1, 0, 0); raw.g.globalCompositeOperation = 'source-atop';
      raw.g.fillStyle = '#FFFFFF'; raw.g.fillRect(0, 0, PW, PH); raw.g.globalCompositeOperation = 'source-over';
    }
    target.setTransform(1, 0, 0, 1, 0, 0);    // whoever drew before may have left the origin elsewhere
    if (alpha > 0) {
      const fill = (c) => {
        tmp.g.globalCompositeOperation = 'source-over'; tmp.g.clearRect(0, 0, PW, PH);
        tmp.g.drawImage(raw.c, 0, 0);
        tmp.g.globalCompositeOperation = 'source-in'; tmp.g.fillStyle = c; tmp.g.fillRect(0, 0, PW, PH);
      };
      if (jag) {                            // jagged points: the shape says "no" without colour
        const list = spikesFor(jag);
        spikes(target, x, y, list, pale ? '#FF5A2E' : '#FFB584', '#FFF3E4');
        if (masks && mask) spikes(masks[mask].g, x, y, list, pale ? '#FF5A2E' : '#FFB584', '#FFF3E4');
      }
      if (outer) {                          // a second ring, two stitches out
        fill(outer);
        for (const [dx, dy] of RING2) { target.drawImage(tmp.c, x - AX + dx, y - AY + dy); if (masks && mask) masks[mask].g.drawImage(tmp.c, x - AX + dx, y - AY + dy); }
      }
      fill(colour);
      target.globalAlpha = alpha;
      for (const [dx, dy] of around) target.drawImage(tmp.c, x - AX + dx, y - AY + dy);
      target.globalAlpha = 1;
    }
    target.drawImage(raw.c, x - AX, y - AY);
    if (masks && mask) { for (const [dx, dy] of around) masks[mask].g.drawImage(tmp.c, x - AX + dx, y - AY + dy); masks[mask].g.drawImage(raw.c, x - AX, y - AY); }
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
    warned.clear();
    if (masks) collectMasks();
  }
  let backKey = '', frontKey = '', hemRow = 1e5, pokeQueued = false, pokeUntil = 0;
  const wingOf = () => Math.round(view.left / view.scale / k.unit);
  const stageOf = () => Math.round(view.w / k.unit);

  function onEvent(e, world) {
    particles.onEvent(e, world);
    if (e.type === 'hit') { shake = 2; hitPending = { life: !e.box }; }
    else if (e.type === 'smash' || e.type === 'drop') shake = Math.max(shake, 0.4);
    else if (e.type === 'boss' && (e.step === 'hit' || e.step === 'attack')) shake = Math.max(shake, 0.5);
  }

  // A life lost: one thread of her flies to the lives chip in the top left corner.
  function lostThread(g, x, y, v, unit, p) {
    const st = v.scale * unit, safe = v.css.safe || {};
    const tx = Math.round(((safe.l || 0) + 34) / st), ty = Math.round(((safe.t || 0) + 28) / st);
    const mx = (x + tx) / 2 + 24, my = Math.min(y, ty) - 6;
    const at = (q) => [(1 - q) ** 2 * x + 2 * q * (1 - q) * mx + q * q * tx, (1 - q) ** 2 * y + 2 * q * (1 - q) * my + q * q * ty];
    const head = Math.min(1, p * p * 0.6 + p * 0.55), tail = Math.max(0, head - 0.3);
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const [dx, col] of [[1, '#140E1E'], [0, null]]) {
      for (let i = 0; i <= 40; i++) {
        const q = tail + ((head - tail) * i) / 40, [px, py] = at(q), wig = Math.sin(i * 0.55 + p * 20) * 2 * (1 - q);
        g.fillStyle = col || (i > 34 ? '#FFFFFF' : i % 6 < 3 ? '#FFF4E0' : '#FF8A6A');
        g.fillRect(Math.round(px + wig) + dx, Math.round(py + wig) + dx, 2, 2);
      }
    }
    const [bx, by] = at(head);
    box(g, Math.round(bx) - 2, Math.round(by) - 1, 5, 3, '#E8321E'); box(g, Math.round(bx) - 1, Math.round(by) - 2, 3, 5, '#E8321E');
    dot(g, Math.round(bx) - 1, Math.round(by) - 1, '#FFD0C0');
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
    if (hitPending) { hitAt = now; hitThread = hitPending.life; hitPending = null; }
    const sinceHit = reduced ? 9 : now - hitAt;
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
    const bKey = `${tick}|${place}|${ch}|${world.weather}|${world.weather2}|${world.door}`;
    const layers = ['world', 'actor'];
    const redrawBack = bKey !== backKey;
    if (redrawBack) layers.push('back');
    const hasFront = wing > 0 || (ch !== 5 && ['schnee', 'niesel', 'frost', 'sturm', 'tau'].some(has)) || now < pokeUntil || pokeQueued;
    const fKey = hasFront ? `${tick}|${ch}|${world.weather}|${world.weather2}` : 'none';
    const redrawFront = fKey !== frontKey && (!redrawBack || frontKey === '' || now - frontAt > 0.05);
    if (redrawFront) layers.push('front');
    k.begin(layers);
    // ---- back ----
    k.setOffset('back', 0, 0);
    if (redrawBack) {
      backKey = bKey;
      const b = k.g.back;
      const calm = reduced ? { ...env, t: 0 } : env;
      drawSky(b, calm);
      drawParallax(b, ch, { x: camX, y: camY }, v, unit, cols, rows, calm.t, calm);
      const hemY = Math.max(112, Math.min(178, v.h - v.ground - 30));
      hemRow = Math.round((v.ground + hemY - camY) / unit);
      drawHem(b, ch, Math.floor((camX * 1.15) / unit), hemRow, cols, rows, now);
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
    for (const p of world.platforms) {
      if (!seen(p.x, p.x + p.w)) continue;
      at(sx(p.x), sy(p.y), (on) => drawPlatform(on, p, world, now, kk));
      if (masks) at(sx(p.x), sy(p.y), (on) => drawPlatform(on, p, world.weather === 'nebel' ? { ...world, weather: 'klar' } : world, now, kk), masks.plat.g);
    }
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
    const near = world.entities.filter((e) => e.state !== 'gone' && seen(e.x - 120, e.x + 120));
    // One visual language. Good: golden halo, pale gold rim, gentle bobbing, sparkles. Bad: red-orange
    // jagged rim, trembling, a "!" when it comes into view. Neutral: a thin white rim, nothing else.
    const order = { neutral: 0, bad: 1, good: 2 };
    near.sort((p, q) => order[classOf(p)] - order[classOf(q)]);
    const mids = (e) => MID[e.type] ?? 8;
    const goods = near.filter((e) => classOf(e) === 'good').map((e) => [sx(e.x), sy(e.y) - mids(e)]);
    for (const e of near) {
      const cls = classOf(e), x = sx(e.x), y = sy(e.y), paint = (on) => drawThing(on, e, world, now, kk);
      if (e.type === 'haenger') {
        // its shadow on the ground shows how far it reaches; the thing itself is baked, rim and all
        const gy = sy(e.py ?? e.y + (e.low ? 64 : 118)), half = Math.round(e.w / unit / 2);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = 'rgba(14,9,20,.5)'; g.fillRect(x - half, gy, 2 * half, 3);
        for (let i = -half - 2; i < half + 2; i++) g.fillRect(x + i, gy + 3 + (i & 1), 1, 1);
        const jit = reduced ? 0 : (Math.floor(now * 14) + e.id) % 3 === 0 ? 1 : 0;
        at(x + jit, y, paint);
        if (masks) { const m = masks.haz.g; m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.beginPath(); m.rect(0, y - 26, m.canvas.width, 36); m.clip(); at(x + jit, y, paint, m); m.restore(); }
      } else if (cls === 'bad') {
        const jit = reduced ? 0 : (Math.floor(now * 14) + e.id) % 3 === 0 ? 1 : 0;
        rimmed(g, x + jit, y, paint, '#0E0914', { mask: 'haz', outer: '#FFA071', jag: `${e.type}|${e.skin}|${e.state}|${world.chapter}|${e.size || ''}|${e.n || ''}` });
      } else if (cls === 'good') {
        const star = e.type === 'star';
        const bob = reduced || e.state === 'flying' || e.type === 'faden' ? 0 : Math.round(Math.sin(now * 4 + e.id * 0.9) * 1.6);
        const mid = mids(e);
        if (grey > 0 && star) g.globalAlpha = 0.8;      // marker: the shader keeps the colour
        const reach = reachFor(`${e.type}|${e.skin}|${e.value >= 2 ? 2 : 1}|${world.chapter}|${e.n || ''}`, paint, mid);
        rays(g, x, y - mid + bob, reach, now, e.id, goods, e.type === 'haufen' || e.type === 'faden', reduced);
        if (star) {
          at(x, y + bob, paint);
          if (masks) at(x, y + bob, paint, masks.star.g);
        } else rimmed(g, x, y + bob, paint, '#FFE7A0');
        g.globalAlpha = 1;
      } else if (e.type === 'puff' || e.type === 'schirm') at(x, y, paint);
      else {
        const wob = e.type === 'tasse' && !reduced && e.state === 'idle' ? Math.round(Math.sin(now * 9 + e.id) * 0.8) : 0;
        rimmed(g, x + wob, y, paint, e.type === 'teig' ? '#8A5AC0' : '#FFFFFF', { around: RING.slice(0, 4) });
      }
    }
    for (const e of near) {
      if (classOf(e) !== 'bad') continue;
      let t = warned.get(e.id);
      if (t === undefined) {
        if (sx(e.x) > Math.min(wing + stage - 4, sightSt - 16) || sx(e.x) < wing) continue;
        if (warned.size > 300) warned.clear();
        warned.set(e.id, t = now);
      }
      if (now - t > 0.5 || now < t) continue;
      const x = sx(e.x), y = e.type === 'haenger' ? sy(e.y) - 27 : sy(e.y - e.h) - 12;
      box(g, x - 4, y - 8, 9, 11, '#0E0914'); box(g, x - 3, y - 7, 7, 9, '#E8321E');
      box(g, x - 1, y - 6, 3, 4, '#FFF6E8'); box(g, x - 1, y - 1, 3, 2, '#FFF6E8');
    }
    const pk = { unit, now, reduced, sx, sy };
    particles.draw(g, world, 'back', pk);

        // ---- actors ----
    const a = k.g.actor;
    k.setOffset('actor', 0, fy);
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
      drawCat(on, world.cat, world, now, { ...kk, hide: focus >= 0.3, wag, wear, duck: low.duck });
      if (world.cat.state === 'carried') drawMitten(on, world.cat, world, now);
    }, sinceHit < 0.07 ? '#E8321E' : '#FFFFFF', { around: sinceHit < 0.07 ? RING : RING.slice(0, 4), outer: pale ? '#241634' : null, flash: sinceHit < 0.07 });   // on pale fog: a dark line too
    particles.draw(a, world, 'front', { unit, now, reduced, sx: (x) => catSX + Math.round((x - catX) / unit), sy });
    if (hitThread && sinceHit < 0.6) lostThread(a, catSX, catSY - 14, v, unit, sinceHit / 0.6);

    // ---- front ----
    k.setOffset('front', 0, 0);
    if (pokeQueued) { pokeQueued = false; pokeUntil = now + 1; }
    const poked = now < pokeUntil;
    if (redrawFront) {
      frontKey = fKey; frontAt = now;
      const f = k.g.front;
      if (hasFront) {
        drawFront(f, env);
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
    k.present({ changed: layers, reveal: poked ? Math.min(1, (pokeUntil - now) * 4) : 0, focus: f2, blur, hemRow, haze: (place && PLACES[place].haze) || chapterYarn(ch).haze, catBox: [catSX - 26, catSY - 32 - fy, catSX + 20, catSY + 2 - fy], grey, knee: (place && PLACES[place].knee) || 0.45, sight: sightSt, lamp: [catSX, catSY - 10 - fy], fog: has('nebel') || sightSt < 9000 ? 0.82 : 0, fogCol: chapterYarn(ch).fog, time: reduced ? 0 : now, wave: storm && !reduced ? 1 : 0, glitter: has('frost') || has('eis') ? 1 : 0 });
    ms = performance.now() - t0;
    stats.grid = { fx, fy, px: k.px, cols, rows };
    stats.ms = ms;
    stats.sprites = stripStats().count;
    stats.particles = particles.count || 0;
    stats.quality = level;
  }
  let frontAt = 0;

  const HAZARDS = new Set(['post', 'drop', 'welle', 'haenger']);
  const GOOD = new Set(['star', 'milch', 'karton', 'minze', 'lametta', 'haufen', 'vogel', 'punkt', 'faden']);
  const warned = new Map();                   // hazard id -> when it came into view
  function classOf(e) {
    if (GOOD.has(e.type)) return e.state === 'used' ? 'neutral' : 'good';
    if (e.state === 'smashed' || e.state === 'eaten') return 'neutral';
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
    for (const l of ['back', 'world', 'actor', 'front']) k.setOffset(l, 0, 0);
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
