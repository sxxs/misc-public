// Puts the knitted picture together: back (sky, parallax, hem), world (platforms and things),
// actor (cat, boss), front (weather, cuffs). Reads the world, never writes it.
import { lerp } from '../shared/balance.js';
import { createKnit } from './knit.js';
import { chapterYarn, box, motif, canvasOf, Y } from './yarn.js';
import { text } from './sprite.js';
import { drawCat, drawMitten } from './cat.js';
import { drawThing } from './things.js';
import { drawBoss } from './bosses.js';
import { createParticles } from './particles.js';
import { drawPlatform } from './platforms.js';
import { drawSky, drawFront, drawCuffs } from './sky.js';
import { drawParallax, drawHem, preloadStrips, stripStats } from './backdrop.js';
import { drawPocket, drawTitleScene, drawFinaleScene } from './scenes.js';

export function createRenderer(canvas, opts = {}) {
  const k = createKnit(canvas);
  const particles = createParticles({ reduced: !!opts.reduced });
  let view = null, last = null, shake = 0, lastChapter = 0, ms = 0;
  const stats = { ms: 0, sprites: 0, particles: 0 };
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
  const halos = new Map();                    // soft pulsing golden discs behind good things
  function halo(r) {
    let c = halos.get(r);
    if (!c) {
      c = canvasOf(2 * r + 3, 2 * r + 3, (g) => {
        for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
          const d = Math.hypot(x, y);
          if (d > r + 0.5 || d < r - 2.5) continue;
          if (d > r - 1 ? (x + y) & 1 : (x & 1) || (y & 1)) continue;
          g.fillStyle = d > r - 1.5 ? '#FFD45C' : '#FFF1B8';
          g.fillRect(x + r + 1, y + r + 1, 1, 1);
        }
      });
      halos.set(r, c);
    }
    return c;
  }
  let masks = null;                          // full-size copies per group, for the contrast check only
  function rimmed(target, x, y, paint, colour, { around = RING, alpha = 1, mask = null, outer = null, jag = null } = {}) {
    raw.g.setTransform(1, 0, 0, 1, 0, 0); raw.g.clearRect(0, 0, PW, PH);
    raw.g.setTransform(1, 0, 0, 1, AX, AY); paint(raw.g);
    target.setTransform(1, 0, 0, 1, 0, 0);    // whoever drew before may have left the origin elsewhere
    if (alpha > 0) {
      const fill = (c) => {
        tmp.g.globalCompositeOperation = 'source-over'; tmp.g.clearRect(0, 0, PW, PH);
        tmp.g.drawImage(raw.c, 0, 0);
        tmp.g.globalCompositeOperation = 'source-in'; tmp.g.fillStyle = c; tmp.g.fillRect(0, 0, PW, PH);
      };
      if (jag) {                            // jagged points: the shape says "no" without colour
        const list = spikesFor(jag);
        spikes(target, x, y, list, pale ? '#FF5A2E' : '#FF8A4E', '#FFE0C4');
        if (masks && mask) spikes(masks[mask].g, x, y, list, pale ? '#FF5A2E' : '#FF8A4E', '#FFE0C4');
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
  const CAPS = [2, 1.5, 1];
  let level = 0, ups = 0, sum = 0, count = 0, warm = 0, good = 0, resized = null;
  const adaptive = opts.adaptive !== false && !opts.low;
  function setQuality(q) {
    const next = Math.max(0, Math.min(CAPS.length - 1, q | 0));
    if (next === level) return;
    level = next;
    resized = view; view = null;             // resize with the next frame
  }
  function watch(interval) {
    if (!adaptive || interval <= 0 || interval > 0.25) return;     // hidden tab, first frame
    if (warm < 2) { warm += interval; return; }
    sum += interval; count++;
    if (sum < 2) return;
    const mean = sum / count;
    sum = 0; count = 0;
    good = mean < 0.018 ? good + 1 : 0;
    if (mean > 0.022 && level < CAPS.length - 1) { setQuality(level + 1); warm = 1; good = 0; }
    else if (good >= 5 && level > 0 && ups < 1) { ups++; setQuality(level - 1); warm = 1; good = 0; }
  }

  function resize(v) {
    view = v;
    k.resize(v.css.w, v.css.h, v.scale, Math.min(v.dpr, CAPS[level]));
    backKey = frontKey = '';
    warned.clear();
    if (masks) collectMasks();
  }
  let backKey = '', frontKey = '', hemRow = 1e5, frontDirty = true, pokeQueued = false, pokeUntil = 0;
  const wingOf = () => Math.round(view.left / view.scale / k.unit);
  const stageOf = () => Math.round(view.w / k.unit);

  function onEvent(e, world) {
    particles.onEvent(e, world);
    if (e.type === 'hit') shake = 1;
    else if (e.type === 'smash' || e.type === 'drop') shake = Math.max(shake, 0.4);
    else if (e.type === 'boss' && (e.step === 'hit' || e.step === 'attack')) shake = Math.max(shake, 0.5);
  }

  function draw(world, cam, v, { alpha = 1, now = 0, reduced = false, focus = 0 } = {}) {
    watch(last === null ? 0 : now - last);
    if (v !== view) resize(v);
    const t0 = performance.now();
    const dt = last === null ? 0 : Math.min(0.05, Math.max(0, now - last));
    last = now;
    particles.step(dt);
    shake = Math.max(0, shake - dt * 3.5);
    const unit = k.unit, ch = world.chapter || 1;
    lastChapter = ch;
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
    const env = {
      ch, t: now, cols, rows, unit, reduced, storm, weather: world.weather, weather2: world.weather2,
      ice: has('eis'), polar: has('polar'), grey: has('grau'), door: world.door,
      H: Math.round((v.ground - camY * 0.12) / unit), scroll: camX / unit,
      hud: Math.round((56 + (v.css.safe?.t || 0)) / v.scale / unit),
    };
    const kk = { unit, now, reduced, alpha };

    // The scenery is soft anyway: it is knitted again at most 30 times a second, and the weather in
    // front of it on the other frames.
    const tick = Math.floor(now * 30 + 0.01);
    const bKey = `${tick}|${ch}|${world.weather}|${world.weather2}|${world.door}`;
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
      drawSky(b, env);
      drawParallax(b, ch, { x: camX, y: camY }, v, unit, cols, rows, now, env);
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
    if (storm) streaks(g, world, catX, now, sx, sy, unit);
    const grey = has('grau') ? world.grey : 0;
    pale = has('nebel');
    const near = world.entities.filter((e) => e.state !== 'gone' && seen(e.x - 120, e.x + 120));
    // One visual language. Good: golden halo, pale gold rim, gentle bobbing, sparkles. Bad: red-orange
    // jagged rim, trembling, a "!" when it comes into view. Neutral: a thin white rim, nothing else.
    const order = { neutral: 0, bad: 1, good: 2 };
    near.sort((p, q) => order[classOf(p)] - order[classOf(q)]);
    for (const e of near) {
      const cls = classOf(e), x = sx(e.x), y = sy(e.y), paint = (on) => drawThing(on, e, world, now, kk);
      if (cls === 'bad') {
        const jit = reduced ? 0 : (Math.floor(now * 14) + e.id) % 3 === 0 ? 1 : 0;
        rimmed(g, x + jit, y, paint, '#0E0914', { mask: 'haz', outer: '#FFA071', jag: `${e.type}|${e.skin}|${e.state}|${world.chapter}|${e.size || ''}|${e.n || ''}` });
      } else if (cls === 'good') {
        const star = e.type === 'star';
        const bob = reduced || e.state === 'flying' || e.type === 'faden' ? 0 : Math.round(Math.sin(now * 4 + e.id * 0.9) * 1.6);
        const pulse = reduced ? 0 : Math.floor(now * 2.5 + e.id * 0.3) % 2;
        const mid = e.type === 'faden' ? 5 : star ? 6 : e.type === 'vogel' ? 5 : 8;
        if (grey > 0 && star) g.globalAlpha = 0.8;      // marker: the shader keeps the colour
        const h = halo((star ? 8 : 11) + pulse);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(h, x - (h.width >> 1), y - mid - (h.height >> 1) + bob);
        if (star) {
          at(x, y + bob, paint);
          if (masks) at(x, y + bob, paint, masks.star.g);
        } else rimmed(g, x, y + bob, paint, '#FFE7A0');
        g.globalAlpha = 1;
        if (!reduced && !star && (now * 1.7 + e.id) % 1 < 0.35) {
          const dx = ((e.id * 7) % 3 - 1) * 10 + 6, dy = -mid - 8 - (e.id % 3) * 2;
          box(g, x + dx, y + dy - 1, 1, 3, '#FFFFFF'); box(g, x + dx - 1, y + dy, 3, 1, '#FFFFFF');
        }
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
        if (sx(e.x) > wing + stage - 4 || sx(e.x) < wing) continue;
        if (warned.size > 300) warned.clear();
        warned.set(e.id, t = now);
      }
      if (now - t > 0.5 || now < t) continue;
      const x = sx(e.x), y = sy(e.y - e.h) - 12;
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
    rimmed(a, catSX, catSY, (on) => {
      drawCat(on, world.cat, world, now, { ...kk, hide: focus >= 0.3, wag });
      if (world.cat.state === 'carried') drawMitten(on, world.cat, world, now);
    }, '#FFFFFF', { around: RING.slice(0, 4) });
    particles.draw(a, world, 'front', { unit, now, reduced, sx: (x) => catSX + Math.round((x - catX) / unit), sy });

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
    k.present({ changed: layers, reveal: poked ? Math.min(1, (pokeUntil - now) * 4) : 0, focus: f2, blur, hemRow, haze: chapterYarn(ch).haze, catBox: [catSX - 26, catSY - 32 - fy, catSX + 20, catSY + 2 - fy], grey, fog: has('nebel') ? 0.82 : 0, fogCol: chapterYarn(ch).fog, time: reduced ? 0 : now, wave: storm && !reduced ? 1 : 0, glitter: has('frost') || has('eis') ? 1 : 0 });
    ms = performance.now() - t0;
    stats.grid = { fx, fy, px: k.px, cols, rows };
    stats.ms = ms;
    stats.sprites = stripStats().count;
    stats.particles = particles.count || 0;
    stats.quality = level;
  }
  let frontAt = 0;

  const HAZARDS = new Set(['post', 'drop', 'welle']);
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
  function streaks(g, world, catX, now, sx, sy, unit) {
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
      void unit;
    }
  }

  // Title and finale use their own still camera.
  function scene(v, t, fn) {
    if (v !== view) resize(v);
    backKey = frontKey = '';
    const unit = k.unit;
    k.begin();
    for (const l of ['back', 'world', 'actor', 'front']) k.setOffset(l, 0, 0);
    const wing = wingOf(), stage = stageOf();
    const env = { t, cols: k.cols, rows: k.rows, unit, wing, stage, view: v, reduced: !!opts.reduced,
      drawCat, drawThing, hud: Math.round((v.css.safe?.t || 0) / v.scale / unit) };
    fn(env);
    if (wing > 0) drawCuffs(k.g.front, 1, wing, stage, k.cols, k.rows);
    k.present({ time: t, focus: 1 });
  }
  const drawTitle = (v, state) => scene(v, state.now || 0, (env) => drawTitleScene(k.g, env, state));
  const drawFinale = (v, t, state) => scene(v, t, (env) => drawFinaleScene(k.g, env, t, state || {}));

  return {
    get masks() { return masks; },
    collectMasks, setQuality,
    poke: () => { pokeQueued = true; },
    resize, draw, drawTitle, drawFinale, onEvent, preload: preloadStrips, stats,
    get knit() { return k; },
    get chapter() { return lastChapter; },
  };
}
