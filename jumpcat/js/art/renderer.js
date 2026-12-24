// Puts the knitted picture together: back (sky, parallax, hem), world (platforms and things),
// actor (cat, boss), front (weather, cuffs). Reads the world, never writes it.
import { lerp } from '../shared/balance.js';
import { createKnit } from './knit.js';
import { chapterYarn, box, motif, canvasOf, Y } from './yarn.js';
import { drawPlatform } from './platforms.js';
import { drawSky, drawFront, drawCuffs } from './sky.js';
import { drawParallax, drawHem, preloadStrips, stripStats } from './backdrop.js';
import { drawPocket, drawTitleScene, drawFinaleScene } from './scenes.js';

// Modules of the second art package; a missing one only leaves its part out.
const load = async (path) => { try { return await import(path); } catch (e) { console.warn('art module missing', path, e.message); return {}; } };
const [catMod, thingMod, bossMod, partMod] = await Promise.all(['./cat.js', './things.js', './bosses.js', './particles.js'].map(load));
const noop = () => {};
const drawCat = catMod.drawCat || ((g) => box(g, -6, -10, 12, 10, Y.white));
const drawThing = thingMod.drawThing || ((g, e, w, n, k) => box(g, -3, -Math.round(e.h / k.unit), 6, Math.round(e.h / k.unit), '#FF00FF'));
const drawBoss = bossMod.drawBoss || ((g) => box(g, -15, -30, 30, 30, '#FF00FF'));

export function createRenderer(canvas, opts = {}) {
  const k = createKnit(canvas);
  const particles = partMod.createParticles ? partMod.createParticles({ reduced: !!opts.reduced }) : { onEvent: noop, step: noop, draw: noop, count: 0 };
  let view = null, last = null, shake = 0, lastChapter = 0, ms = 0;
  const stats = { ms: 0, sprites: 0, particles: 0 };
  let lastX = 0, blur = 1;

  // Platforms, hazards and stars are drawn on scratch sheets first, so that each group gets the same
  // edge treatment: platforms a dark outline and a bright walking line; hazards (dark rim in their
  // sprites) a warm red ring, the one signal for "do not touch"; stars bring their own rim.
  let sheets = null;
  function makeSheets() {
    const mk = () => { const c = canvasOf(k.cols, k.rows); return { c, g: c.getContext('2d', { willReadFrequently: true }) }; };
    sheets = { raw: mk(), tmp: mk(), plat: mk(), haz: mk(), star: mk() };
  }
  const wipe = (s) => { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.globalCompositeOperation = 'source-over'; s.g.clearRect(0, 0, k.cols, k.rows); };
  function silhouette(src, colour) {
    const t = sheets.tmp;
    wipe(t);
    t.g.drawImage(src, 0, 0);
    t.g.globalCompositeOperation = 'source-in';
    t.g.fillStyle = colour;
    t.g.fillRect(0, 0, k.cols, k.rows);
    t.g.globalCompositeOperation = 'source-over';
    return t.c;
  }
  const RING = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  function compose(out, outline) {
    wipe(out);
    const raw = sheets.raw.c;
    const s = silhouette(raw, outline);
    for (const [x, y] of RING) out.g.drawImage(s, x, y);
    out.g.drawImage(raw, 0, 0);
  }
  function walkLine(out) {                  // top stitch of every platform column
    const t = sheets.tmp;
    wipe(t);
    t.g.drawImage(sheets.raw.c, 0, 0);
    t.g.globalCompositeOperation = 'destination-out';
    t.g.drawImage(sheets.raw.c, 0, 1);
    t.g.globalCompositeOperation = 'source-in';
    t.g.fillStyle = '#FFF4D6';
    t.g.fillRect(0, 0, k.cols, k.rows);
    out.g.drawImage(t.c, 0, 0);
  }

  function resize(v) {
    view = v;
    k.resize(v.css.w, v.css.h, v.scale, v.dpr);
    makeSheets();
  }
  const wingOf = () => Math.round(view.left / view.scale / k.unit);
  const stageOf = () => Math.round(view.w / k.unit);

  function onEvent(e, world) {
    particles.onEvent(e, world);
    if (e.type === 'hit') shake = 1;
    else if (e.type === 'smash' || e.type === 'drop') shake = Math.max(shake, 0.4);
    else if (e.type === 'boss' && (e.step === 'hit' || e.step === 'attack')) shake = Math.max(shake, 0.5);
  }

  function draw(world, cam, v, { alpha = 1, now = 0, reduced = false, focus = 0 } = {}) {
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

    globalThis.M && globalThis.M('start');
    k.begin();
    // ---- back ----
    const b = k.g.back;
    k.setOffset('back', 0, 0);
    globalThis.M && globalThis.M('begin');
    drawSky(b, env);
    globalThis.M && globalThis.M('sky');
    drawParallax(b, ch, { x: camX, y: camY }, v, unit, cols, rows, now, env);
    globalThis.M && globalThis.M('parallax');
    const hemY = Math.max(112, Math.min(178, v.h - v.ground - 30));
    const hemRow = Math.round((v.ground + hemY - camY) / unit);
    drawHem(b, ch, Math.floor((camX * 1.15) / unit), hemRow, cols, rows, now);

    globalThis.M && globalThis.M('hem');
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
    wipe(sheets.raw);
    for (const p of world.platforms) if (seen(p.x, p.x + p.w)) at(sx(p.x), sy(p.y), (on) => drawPlatform(on, p, world, now, kk), sheets.raw.g);
    compose(sheets.plat, '#140E1E');
    walkLine(sheets.plat);
    g.drawImage(sheets.plat.c, 0, 0);
    if (storm) streaks(g, world, catX, now, sx, sy, unit);
    const grey = has('grau') ? world.grey : 0;
    const group = (pick) => {
      wipe(sheets.raw);
      for (const e of world.entities) {
        if (e.state === 'gone' || !seen(e.x - 120, e.x + 120) || !pick(e)) continue;
        at(sx(e.x), sy(e.y), (on) => drawThing(on, e, world, now, kk), sheets.raw.g);
      }
    };
    group((e) => e.type !== 'star' && !isHazard(e));
    g.drawImage(sheets.raw.c, 0, 0);
    group(isHazard);
    compose(sheets.haz, '#FF8A55');      // the sprites have a dark rim, this adds the warm warning ring
    g.drawImage(sheets.haz.c, 0, 0);
    group((e) => e.type === 'star');
    wipe(sheets.star); sheets.star.g.drawImage(sheets.raw.c, 0, 0);   // the star sprite brings its own rim
    if (grey > 0) g.globalAlpha = 0.8;      // marker: the shader keeps the colour
    g.drawImage(sheets.star.c, 0, 0);
    g.globalAlpha = 1;
    const pk = { unit, now, reduced, sx, sy };
    particles.draw(g, world, 'back', pk);

    globalThis.M && globalThis.M('world');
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
    a.setTransform(1, 0, 0, 1, catSX, catSY);
    drawCat(a, world.cat, world, now, kk);
    a.setTransform(1, 0, 0, 1, 0, 0);
    particles.draw(a, world, 'front', { unit, now, reduced, sx: (x) => catSX + Math.round((x - catX) / unit), sy });

    globalThis.M && globalThis.M('actor');
    // ---- front ----
    const f = k.g.front;
    k.setOffset('front', 0, 0);
    drawFront(f, env);
    if (wing > 0) drawCuffs(f, ch, wing, stage, cols, rows);
    globalThis.M && globalThis.M('front');
    const speed = dt > 0 ? Math.abs(camX - lastX) / dt : 0;
    lastX = camX;
    blur += (0.6 + Math.min(1, speed / 320) * 0.9 - blur) * Math.min(1, dt * 4 || 1);
    const f2 = Math.max(0, Math.min(1, focus));
    k.present({ focus: f2, blur, hemRow, haze: chapterYarn(ch).haze, catBox: [catSX - 26, catSY - 32 - fy, catSX + 20, catSY + 2 - fy], grey, fog: has('nebel') ? 0.82 : 0, fogCol: chapterYarn(ch).fog, time: reduced ? 0 : now, wave: storm && !reduced ? 1 : 0, glitter: has('frost') || has('eis') ? 1 : 0 });
    globalThis.M && globalThis.M('present');
    ms = performance.now() - t0;
    stats.grid = { fx, fy, px: k.px, cols, rows };
    stats.ms = ms;
    stats.sprites = stripStats().count;
    stats.particles = particles.count || 0;
  }

  const HAZARDS = new Set(['post', 'drop', 'welle', 'berg', 'kabel']);
  function isHazard(e) {
    if (e.state === 'smashed' || e.state === 'eaten') return false;
    if (HAZARDS.has(e.type)) return true;
    if (e.type === 'pulse') return e.state === 'on' || e.state === 'warn';
    return e.type === 'kugel' && e.size !== 'B' && e.state !== 'ride';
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
    const unit = k.unit;
    k.begin();
    for (const l of ['back', 'world', 'actor', 'front']) k.setOffset(l, 0, 0);
    const wing = wingOf(), stage = stageOf();
    const env = { t, cols: k.cols, rows: k.rows, unit, wing, stage, view: v, reduced: !!opts.reduced,
      drawCat, drawThing, hud: Math.round((v.css.safe?.t || 0) / v.scale / unit) };
    fn(env);
    if (wing > 0) drawCuffs(k.g.front, 1, wing, stage, k.cols, k.rows);
    k.present({ time: t });
  }
  const drawTitle = (v, state) => scene(v, state.now || 0, (env) => drawTitleScene(k.g, env, state));
  const drawFinale = (v, t, state) => scene(v, t, (env) => drawFinaleScene(k.g, env, t, state || {}));

  return {
    get sheets() { return sheets; },
    resize, draw, drawTitle, drawFinale, onEvent, preload: preloadStrips, stats,
    get knit() { return k; },
    get chapter() { return lastChapter; },
  };
}
