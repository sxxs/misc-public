// Picture, finger and cards of the trial night (rules: ochs.js). Draws on the ink canvas alone: the house by night, a round hole of light in it, and in the hole the count.
// Cut out of the game again by deleting ochs.js, ochsbild.js, test/ochs.mjs and what main.js and index.html say about them.
import { HOUSE as H } from './house.js'; import * as F from './figures.js'; import * as G from './geist.js'; import { TONES } from './view.js';
import { createOchs, step, spot, warning, RULE, LOOT, DT } from './ochs.js';
const { INK, CREAM, GOLD, RED, LILAC, at, outlined } = F, { sin, cos, abs, min, max, round, floor, ceil, hypot, exp, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, near = (a, b, rate, dt) => b + (a - b) * exp(-rate * dt);
const WALL = { x: -.3, y: -.3, w: 12.6, h: 6.8 }, KEY = 'langfinger:ochs', $ = s => document.querySelector(s), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); return [c, c.getContext('2d')]; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const MOVE = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };

export function createProbe({ ink, snd, leave }) {
  const g = ink.getContext('2d'), card = $('#ochs'); let save = { best: 0, tries: 0, knows: 0 }; try { const s = JSON.parse(localStorage.getItem(KEY)); for (const k in save) if (s?.[k] > 0) save[k] = s[k] | 0; } catch { } const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
  let w = null, state = 'off', roundNo = 1, acc = 0, after = 0, W = 390, Hh = 844, dpr = 1, k = 97, sky = 100, camX = 2, pics = null, picK = 0, front = null, frontK = 1, t = 0, pose = 0, parts = [], shake = 0, back = null;
  const an = { tilt: 0, drag: 0, rise: 0, face: 1, x: 0, y: 0, lean: 0, hx: null, grow: 0, off: 0 }; let fig, fg, inv, ig, disc, dg, D = 0;
  const S = {}; // the same moment as the world the music knows
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---------- pictures that never change
  function paint() {
    const r = ink.getBoundingClientRect(); W = r.width || innerWidth; Hh = r.height || innerHeight; dpr = ink.width / W; k = min(W / 4, Hh / 7.2); if (k * 12.6 > W && k * 12.6 < W * 1.3) k = W / 12.6; sky = (Hh - 6.2 * k) * (Hh - 6.2 * k > 200 ? .55 : .62);
    const kk = min(170, k * dpr); if (!pics || abs(kk / picK - 1) > .04) { picK = kk;
      const [src, c] = canvas(WALL.w * kk, WALL.h * kk); c.fillStyle = '#000'; c.fillRect(0, 0, src.width, src.height); c.setTransform(kk, 0, 0, kk, -WALL.x * kk, (WALL.y + WALL.h) * kk); F.paintWalls(c, H); const d = c.getImageData(0, 0, src.width, src.height).data, I = hex(INK);
      pics = ['night', 'torch'].map(n => { const T = TONES[n].map(hex), [o, x] = canvas(src.width, src.height), im = x.createImageData(o.width, o.height), q = im.data, lit = n === 'torch' ? .55 : 1; for (let i = 0; i < d.length; i += 4) { const a = d[i] / 255, b = d[i + 1] / 255 * lit, e = d[i + 2] / 255; for (let j = 0; j < 3; j++) { const v = mix(mix(T[0][j], T[1][j], a), mix(T[2][j], T[3][j], a), e); q[i + j] = mix(v, I[j], b); } q[i + 3] = 255; } x.putImageData(im, 0, 0); return o; });
      const f = F.FRONT; frontK = kk; const [fc, x] = canvas((f.x1 - f.x0) * kk, (f.y1 - f.y0) * kk); x.setTransform(kk, 0, 0, kk, -f.x0 * kk, f.y1 * kk); F.paintFront(x, H); front = fc; }
    D = ceil(2 * RULE.R * k * dpr); [fig, fg] = canvas(D, D); [inv, ig] = canvas(D, D); [disc, dg] = canvas(D, D);
  }
  const X = x => W / 2 + (x - camX) * k, Y = y => sky + (6.2 - y) * k;
  function camera(dt) { const to = w.man.x - w.man.dir * .55, half = W / 2 / k; camX = dt === Infinity ? to : near(camX, to, 3.2, dt); camX = 12.6 * k <= W + 1 ? 6 : clamp(camX, half - .3, 12.3 - half); }

  // ---------- the picture
  function draw() {
    const K = k * dpr, m = w.man, L = w.lan, sx = shake && !calm ? sin(t * 70) * shake * 5 : 0, blinkOf = s => (t + s) % 3.7 < .12; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = F.SKY; g.fillRect(0, 0, ink.width, ink.height); g.fillStyle = F.EARTH; g.fillRect(0, Y(0) * dpr, ink.width, ink.height); g.translate(sx * dpr, 0);
    { g.fillStyle = '#b9b4e6'; for (let i = 0; i < 40; i++) { const a = sin(i * 127.1) * 43758.5453, b = sin(i * 311.7) * 24634.6345; g.globalAlpha = .3 + .5 * (i % 7) / 7; g.fillRect((a - floor(a)) * W * dpr, (b - floor(b)) * (sky - 6) * dpr, dpr * (i % 5 ? 1.2 : 2.2), dpr * (i % 5 ? 1.2 : 2.2)); } g.globalAlpha = 1; }
    const wall = (c, i, ox, oy) => c.drawImage(pics[i], ox, oy, WALL.w * K, WALL.h * K), wx = X(WALL.x) * dpr, wy = Y(WALL.y + WALL.h) * dpr; wall(g, 0, wx, wy);
    // the circle: bright wall, and the count is what is missing in it
    const cx = X(L.x) * dpr, cy = Y(L.y) * dpr, R = RULE.R * K; dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.fillStyle = F.SKY; dg.fillRect(0, 0, D, D); wall(dg, 1, wx - cx + R, wy - cy + R);
    const s = shadow(); if (s) { ig.globalCompositeOperation = 'source-over'; ig.fillStyle = '#fff'; ig.fillRect(0, 0, D, D); ig.globalCompositeOperation = 'difference'; ig.drawImage(fig, 0, 0); dg.globalCompositeOperation = 'multiply'; dg.drawImage(inv, 0, 0); dg.globalCompositeOperation = 'lighten'; dg.fillStyle = INK; dg.fillRect(0, 0, D, D); }
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.drawImage(disc, cx - R, cy - R); g.restore();
    const look = m.mode === 'look' || m.mode === 'snatch', warn = m.mode === 'warn', q = warn ? clamp(m.tm / m.len, 0, 1) : 0; g.lineWidth = (look ? 7 : warn ? 5 : 3) * dpr; g.strokeStyle = look ? RED : INK; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); if (warn) { g.strokeStyle = GOLD; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, R, -PI / 2 + q * 2 * PI, 1.5 * PI); g.stroke(); } // the rim runs out while he is quiet, and is red while he looks
    g.setTransform(1, 0, 0, 1, sx * dpr, 0); { const f = F.FRONT, k2 = K / frontK; g.drawImage(front, X(f.x0) * dpr, Y(f.y1) * dpr, front.width * k2, front.height * k2); }
    g.setTransform(K, 0, 0, K, (X(0) + sx) * dpr, Y(0) * dpr); furniture();
    if (s && w.on) { g.lineCap = 'round'; const lx = L.x, ly = -(L.y + RULE.R - .22); for (const e of [-1, 1]) { g.strokeStyle = 'rgba(180,120,30,.75)'; g.lineWidth = 1.6 / k; g.beginPath(); g.moveTo(lx, ly); g.lineTo(s.x + e * .262 * s.u, -(s.y + .085 * s.u)); g.stroke(); } }
    keeper(look, warn, q, blinkOf);
    at(g, L.x, -(L.y + RULE.R - .2), 1.15, () => G.lantern(g, { t: pose, swing: clamp((w.man.x - w.man.dir * RULE.back - L.x) * .3, -.4, .4) }));
    { const o = spot(w); if (o && w.prog > 0) { g.lineCap = 'round'; for (const [c, e] of [[INK, .1], [GOLD, .055]]) { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); g.arc(o.x, -o.y, .27, -PI / 2, -PI / 2 + max(.05, w.prog) * 6.283); g.stroke(); } } if (o && w.arm.there) F.fist(g, w.arm.x, -w.arm.y, clamp(w.h * .8, 1, 1.9), w.arm.side); }
    // the bat: what she got hangs from her feet for a moment, then it is up in the row
    { const b = w.bat, sp = hypot(b.vx, b.vy), flap = [-.75, .1, .95, .3][floor(t * (9 + min(5, sp))) % 4], size = max(.46, 24 / k); if (m.mode === 'snatch') F.bat(g, b.x + sin(t * 40) * .03, -b.y, size, { flap: sin(t * 30), mood: 'oh', tilt: sin(t * 17) * .3 }); else F.bat(g, b.x, -b.y + flap * .02, size, { flap, tilt: clamp((b.vx - m.dir * (m.mode === 'walk' ? 1 : 0)) * .08, -.35, .35), look: [m.x > b.x ? .7 : -.7, .2], blink: blinkOf(1), mood: w.over === 'won' ? 'happy' : look && w.on ? 'oh' : 'smirk' }); }
    effects(); row();
  }
  /** The count as a black figure in the circle; in his hand he shrinks and is pulled away. */
  function shadow() {
    const m = w.man, pull = m.mode === 'snatch' ? clamp((m.tm - .35) / .6, 0, 1) : 0; if (!w.on || w.over === 'lost' || pull >= 1) return null; const fl = w.lan.y - RULE.up, e = pull * pull, grown = 1 - (1 - an.grow) ** 2, h = w.h * grown * (1 - e * .9), hand = grip(), x = mix(w.head.x, hand[0], e), y = mix(fl + h, hand[1], e), u = max(.05, h / F.FLOOR), K = k * dpr;
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalCompositeOperation = 'source-over'; fg.fillStyle = '#000'; fg.fillRect(0, 0, D, D); fg.setTransform(u * K, 0, 0, u * K, (x - w.lan.x + RULE.R) * K, (w.lan.y - y + RULE.R) * K); const a = w.arm, o = spot(w), scared = m.mode === 'snatch' || m.mode === 'look', dx = o ? o.x - x : 0;
    F.count(fg, '#fff', '#000', { lean: an.lean + (pull ? sin(t * 24) * .15 : 0), sway: pose * 2.2, flap: sin(pose * 13) * .8, open: scared ? 1.35 : 1, look: [clamp(dx, -1, 1), .2], mood: scared ? 'oh' : w.prog > .5 ? 'grin' : 'smirk', arm: a.out > .02 && grown > .9 ? { out: a.out, side: a.side, x: (a.x - x) / u, y: (y - a.y) / u, grip: a.there ? 1 : 0 } : null }); return { x, y, u };
  }
  const grip = () => { const m = w.man; return [m.x + m.face * .62, m.y + 1.05]; }; // where the ghost pulls the shadow to
  function keeper(look, warn, q, blinkOf) {
    const m = w.man, n = w.loot, hang = (id, x, y, s) => id === 'muetze' ? at(g, x, y, s, () => G.muetze(g)) : F.thing(g, id, x, y, { s, rot: sin(t * 3 + y) * .12 }); let reach = null; const T = pose;
    if (m.mode === 'snatch') { const e = clamp(m.tm / .16, 0, 1), p = clamp((m.tm - .35) / .6, 0, 1) ** 2, tx = mix(w.head.x, grip()[0], p), ty = mix(w.lan.y - RULE.up + w.h * .8, grip()[1], p); reach = [mix(.3, (tx - m.x) * m.face, e), -mix(1, ty - m.y, e)]; }
    const mood = m.mode === 'snatch' ? 'happy' : look ? 'hunt' : warn ? 'sus' : 'calm', sn = m.mode === 'sneeze' ? clamp(m.tm / .5, .01, 1) : 0;
    g.save(); g.translate(m.x, -m.y); const f = abs(an.face) < .25 ? .25 * (an.face < 0 ? -1 : 1) : an.face; g.scale(f, 1); G.ghost(g, { t: T, tilt: an.tilt, drag: an.drag, rise: an.rise, mood, reach, sneeze: sn, lit: true, blink: blinkOf(2), bald: n >= 3 }); g.restore();
    LOOT.forEach((o, i) => { if (i < n || o.id === 'muetze') return; const p = spot(w, i), next = i === n; if (next && w.arm.there) shake = 0; if (next && !w.arm.there) { const c = (t * .8) % 1; g.strokeStyle = `rgba(255,205,40,${(.9 * (1 - c)).toFixed(3)})`; g.lineWidth = .035; g.beginPath(); g.arc(p.x, -p.y, .16 + c * .22, 0, 7); g.stroke(); } hang(o.id, p.x + (next && w.arm.there ? sin(t * 38) * .02 : 0), -p.y - .02, next ? 1.05 : .8); }); // what comes next calls
    if (n === 2 && !w.arm.there) { const p = spot(w, 2), c = (t * .8) % 1; g.strokeStyle = `rgba(255,205,40,${(.9 * (1 - c)).toFixed(3)})`; g.lineWidth = .035; g.beginPath(); g.arc(p.x, -p.y, .2 + c * .24, 0, 7); g.stroke(); }
    const by = -(m.y + 2.02), a = look ? 1 : warn ? .55 + .45 * q : 0; if (a) at(g, m.x + m.dir * .1, by - .06, 1.25 * a, () => sign(look ? '!' : '?')); else if (m.mode === 'walk') for (const i of [0, 1]) { const c = (t * .9 + i * .5) % 1; g.globalAlpha = min(1, 3 * (1 - c)); note(m.x + m.dir * (.38 + c * .35), -(m.y + 1.3 + c * .6), 1.7); g.globalAlpha = 1; }
  }
  function sign(c) { outlined(g, () => { g.beginPath(); g.moveTo(-.04, .2); g.lineTo(.03, .32); g.lineTo(.08, .19); g.arc(0, 0, .21, 1.2, 7.2); g.closePath(); }, c === '!' ? RED : GOLD, .02, .016, CREAM); g.strokeStyle = g.fillStyle = c === '!' ? CREAM : INK; g.lineWidth = .055; g.lineCap = 'round'; g.beginPath(); if (c === '!') { g.moveTo(0, -.11); g.lineTo(0, .015); } else { g.arc(0, -.055, .058, -2.9, .9); g.quadraticCurveTo(0, .02, 0, .035); } g.stroke(); g.beginPath(); g.arc(0, .115, .03, 0, 7); g.fill(); }
  function note(x, y, s) { at(g, x, y, s, () => { for (const [c, e] of [[INK, .05], [CREAM, 0]]) { g.strokeStyle = g.fillStyle = c; g.lineCap = 'round'; g.lineWidth = .022 + e; g.beginPath(); g.moveTo(.035, 0); g.lineTo(.035, -.16); g.quadraticCurveTo(.06, -.1, .1, -.1); g.stroke(); g.beginPath(); g.ellipse(0, 0, .04 + e / 2, .028 + e / 2, -.3, 0, 7); g.fill(); } }); }
  function furniture() {
    for (const l of H.lamps) { g.save(); g.translate(l.x, -l.y); if (l.knob) F.cord(g, l.knob.x - l.x, l.y - l.knob.y, 0, false); g.restore(); at(g, l.x, -l.y, 1, () => (l.box ? F.chandelier : F.lamp)(g, {})); }
    const c = H.coffin; at(g, c.x0, -c.y0, 1, () => F.coffin(g, c.x1 - c.x0, c.y1 - c.y0, { lid: 1 })); at(g, H.chair.x - .02, 0, 1, () => F.chair(g, false)); at(g, H.chair.x + .78, 0, 1, () => F.table(g, false));
  }
  /** Above the house: what she has, and how often he may still catch the count. */
  function row() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const y = 40, u = 30; LOOT.forEach((o, i) => { const x = 32 + i * 46, has = i < w.loot, fly = parts.some(p => p.kind === 'climb' && p.i === i); g.globalAlpha = has && !fly ? 1 : .28; at(g, x, y, 92, () => o.id === 'muetze' ? G.muetze(g, .75) : F.thing(g, o.id, 0, -.02, { s: 1 })); g.globalAlpha = 1; });
    for (let i = 0; i < RULE.lives; i++) { const x = W - 74 - i * 34, gone = i >= RULE.lives - w.lost; g.globalAlpha = gone ? .22 : 1; at(g, x, y - 6, u, () => { g.fillStyle = CREAM; F.batShape(g, 0); }); if (gone) { g.globalAlpha = .8; g.strokeStyle = RED; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 10, y - 14); g.lineTo(x + 10, y + 4); g.stroke(); } g.globalAlpha = 1; }
  }
  function effects() {
    for (const p of parts) { const f = p.age / p.life; if (p.kind === 'burst') { g.strokeStyle = p.col; g.lineCap = 'round'; g.lineWidth = .045 * (1 - f) + .008; g.globalAlpha = 1 - f * f; g.beginPath(); for (let i = 0; i < p.n; i++) { const a = i / p.n * 6.283 + p.n, r0 = p.r * (.25 + .7 * f), r1 = p.r * (.3 + .8 * Math.sqrt(f)); g.moveTo(p.x + cos(a) * r0, -p.y + sin(a) * r0); g.lineTo(p.x + cos(a) * r1, -p.y + sin(a) * r1); } g.stroke(); g.globalAlpha = 1; }
      else if (p.kind === 'climb') { const b = w.bat, q = clamp(f * 2, 0, 1), r = clamp(f * 2 - 1, 0, 1) ** 2, tx = camX + (32 + p.i * 46 - W / 2) / k, ty = 6.2 - (40 - sky) / k, hx = p.back ? p.x : mix(p.x, b.x, q), hy = p.back ? p.y : mix(p.y, b.y - .3, q); const x = p.back ? mix(tx, w.man.x, f * f) : mix(hx, tx, r), y = p.back ? mix(ty, w.man.y + .9, f * f) : mix(hy, ty, r); at(g, x, -y, 1, () => p.id === 'muetze' ? G.muetze(g) : F.thing(g, p.id, 0, 0, { rot: sin(f * 9) * .5 })); } }
  }

  // ---------- what happens
  function heard(e) {
    const buzz = p => { try { navigator.vibrate?.(p); } catch { } }; const E = { ...e }; if (e.e === 'warn') Object.assign(E, { e: 'hm' }); if (e.e === 'look') Object.assign(E, { e: 'note', why: 'bat' }); if (e.e === 'snatch') Object.assign(E, { e: 'hat' }); if (e.e === 'out') E.e = 'fade'; if (e.e === 'in') E.e = ''; if (e.e === 'won') E.e = 'worn'; if (e.e === 'lost') E.e = 'caught'; if (e.e === 'back') E.e = ''; if (E.e) snd.event(E, S);
    if (e.e === 'in') an.grow = 0; else if (e.e === 'out') { parts.push({ kind: 'burst', x: e.x, y: e.y - w.h * .3, r: .5, n: 7, col: LILAC, age: 0, life: .3 }); if (['warn', 'look'].includes(w.man.mode)) save.knows++; } else if (e.e === 'grab') { parts.push({ kind: 'burst', x: e.x, y: e.y, r: .6, n: 12, col: GOLD, age: 0, life: .45 }, { kind: 'climb', id: e.id, i: w.loot - 1, x: e.x, y: e.y, age: 0, life: .9 }); buzz([15, 30, 40]); }
    else if (e.e === 'warn') buzz(10); else if (e.e === 'snatch') { shake = 1; parts.push({ kind: 'burst', x: e.x, y: e.y, r: 1, n: 14, col: RED, age: 0, life: .5 }); buzz([40, 50, 90]); }
  }
  /** The world as the music knows it. */
  function sound(dt) {
    const m = w.man, look = m.mode === 'look' || m.mode === 'snatch'; Object.assign(S, { ochs: true, t: w.t, clock: 0, over: w.over === 'won' ? 'worn' : w.over ? 'caught' : null, lead: w.on ? 0 : -1, head: w.head, h: w.h, floor: w.lan.y - RULE.up, bat: w.bat, arm: { ...w.arm, k: 1, reach: null }, held: null, things: S.things ||= Object.fromEntries(H.things.map(o => [o.id, { ...o, at: 'place' }])), cart: S.cart ||= { x: .1 }, moon: 0, locks: S.locks ||= {}, turning: w.arm.there && w.prog > 0 ? { id: 'stern', p: w.prog } : null, events: [],
      lamps: S.lamps ||= H.lamps.map(l => ({ ...l, on: false })), man: { x: m.x, y: m.y, dir: m.dir, mode: look ? 'stare' : 'walk', alarm: look ? 1 : m.mode === 'warn' || m.mode === 'sneeze' ? .2 : 0, sees: look ? 'count' : null, torch: { on: false, x: 0, y: 0, r: 0 }, goal: null, carries: [] } });
    Object.assign(S.lamps[0], { x: w.head.x, y: w.head.y + 1, cd: 900, on: w.on }); snd.frame(S, dt);
  }
  function animate(dt) {
    t += dt; if (t - pose >= 1 / 12) pose = floor(t * 12) / 12; const m = w.man, d = max(dt, .001), vx = clamp((m.x - an.x) / d, -4, 4) * m.dir, vy = clamp((m.y - an.y) / d, -3, 3); an.x = m.x; an.y = m.y; an.tilt = near(an.tilt, clamp(vx * .13, -.1, .3) - (m.mode === 'warn' ? .08 : 0), 4, dt); an.drag = near(an.drag, max(0, vx) * .22, 3, dt); an.rise = near(an.rise, vy, 3, dt); an.face = near(an.face, m.face, 18, dt); an.grow = min(1, an.grow + dt * 7); shake = max(0, shake - dt * 3);
    const rel = w.head.x - w.lan.x, hv = an.hx === null || !w.on ? 0 : clamp((rel - an.hx) / d, -3, 3); an.hx = w.on ? rel : null; an.lean = near(an.lean, clamp(hv * .1, -.28, .28), 10, dt); for (const p of parts) p.age += dt; parts = parts.filter(p => p.age < p.life);
  }

  // ---------- the hand that shows it: into the light, to the thing, and out when he is quiet
  let quiet = 0, hp = 0, shown = null; const strokes = () => { const m = w.man, o = spot(w); if (state !== 'play' || !o || w.over || m.mode === 'snatch') return null; if (['warn', 'look'].includes(m.mode)) return w.on && save.knows < 4 ? ['raus', 0, 0, .62 * min(W, Hh)] : null; if (m.mode !== 'walk') return null; if (!w.on) return ['rein', save.tries > 1 ? 4 : 1, (o.x - w.lan.x) * .3 * k - w.want.x * k, -(w.want.y - .3) * k]; return w.arm.there || w.arm.out > .3 ? null : ['hin', 1.4, clamp((o.x - w.head.x) * k, -120, 120), clamp((o.y + .5 - w.head.y) * k * .6, -110, 90)]; };
  function hint(dt) {
    const l = strokes(), el = $('#hint'); quiet += dt; if (l?.[0] !== shown) { shown = l?.[0] || null; hp = 0; if (shown !== 'raus') quiet = 0; } const on = !!l && (l[0] === 'raus' || quiet > l[1]); el.classList.toggle('on', on); P.hint = on ? l : null; if (!on) { hp = 0; return; }
    hp += dt / (l[0] === 'raus' ? .9 : 2.2); const p = hp % 1, up = l[0] === 'raus', dx = l[2], dy = up ? -l[3] : l[3], e = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, ax = clamp(W * .6 - dx / 2, 50, W - 50), ay = Hh - 90 - max(0, dy), u = e((p - .12) / .55), x = ax + dx * u, y = ay + dy * u, seen = e(p / .08) * (1 - e((p - .85) / .15)), ring = $('#hint .ring'); $('#hint .hand').setAttribute('transform', `translate(${x} ${y})`); $('#hint .hand').style.opacity = seen; ring.setAttribute('cx', x); ring.setAttribute('cy', y); ring.setAttribute('r', 14); ring.style.opacity = seen * .7; $('#hint .trail').setAttribute('d', `M${x} ${y}L${ax} ${ay}`); $('#hint .trail').style.opacity = seen * .9;
  }

  // ---------- finger, mouse, keys: all measured from the middle of the light
  let steer = null, keys = new Set(), mouse = null; const want = { x: 0, y: 0 }; const ui = e => e.target.closest?.('button,a,.over:not([hidden])');
  addEventListener('pointerdown', e => { if (state !== 'play' || ui(e) || e.pointerType === 'mouse' || steer) return; document.body.classList.remove('pointer'); steer = { id: e.pointerId, x: e.clientX, y: e.clientY }; mouse = null; });
  addEventListener('pointermove', e => { if (state !== 'play') return; if (e.pointerType === 'mouse') { document.body.classList.add('pointer'); mouse = [e.clientX, e.clientY]; quiet = 0; return; } if (steer?.id !== e.pointerId) return; want.x += (e.clientX - steer.x) / k; want.y -= (e.clientY - steer.y) / k; steer.x = e.clientX; steer.y = e.clientY; quiet = 0; clampWant(); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (steer?.id === e.pointerId) steer = null; });
  addEventListener('keydown', e => { if (state === 'play' && MOVE[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys.add(e.code); mouse = null; quiet = 0; } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); steer = null; });
  const clampWant = () => { const r = hypot(want.x, want.y), far = RULE.R + RULE.far; if (r > far) { want.x *= far / r; want.y *= far / r; } }; // the way back into the light starts at once
  function input(dt) { if (keys.size) { let x = 0, y = 0; for (const c of keys) { x += MOVE[c][0]; y += MOVE[c][1]; } const l = hypot(x, y) || 1; want.x += x / l * 4.2 * dt; want.y += y / l * 4.2 * dt; clampWant(); } else if (mouse) { want.x = camX + (mouse[0] - W / 2) / k - w.lan.x; want.y = 6.2 - (mouse[1] - sky) / k - w.lan.y; clampWant(); } }

  // ---------- cards
  const pic = n => { const c = card.querySelector('canvas'), x = c.getContext('2d'); c.width = 600; c.height = 336; x.setTransform(2, 0, 0, 2, 0, 0); // he from behind, the count over him
    x.save(); x.beginPath(); x.arc(118, 84, 80, 0, 7); x.fillStyle = TONES.torch[0]; x.fill(); x.clip(); const [a, b] = canvas(600, 336), [q, r] = canvas(600, 336); b.fillStyle = '#000'; b.fillRect(0, 0, 600, 336); b.setTransform(264, 0, 0, 264, 210, 100); F.count(b, '#fff', '#000', { sway: 1, mood: n === 'lost' ? 'oh' : 'grin', look: [.9, .3], open: n === 'lost' ? 1.35 : 1, arm: n === 'lost' ? null : { out: 1, side: 1, x: .62, y: .28, grip: 0 } }); r.fillStyle = '#fff'; r.fillRect(0, 0, 600, 336); r.globalCompositeOperation = 'difference'; r.drawImage(a, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(q, 0, 0, 300, 168); x.restore();
    x.save(); x.translate(222, 160); x.scale(n === 'lost' ? -88 : 88, 88); G.ghost(x, { t: 1, mood: n === 'lost' ? 'hunt' : 'calm', lit: true, tilt: .05, bald: n === 'won' }); x.restore(); if (n !== 'won') at(x, 196, 82, 88, () => F.thing(x, 'stern', 0, 0)); at(x, 118, 22, 90, () => G.lantern(x, { t: 1 })); };
  function show(n) {
    state = n; steer = null; keys.clear(); snd.pause(true); $('#hint').classList.remove('on'); const secs = w ? round(w.t / 60) : 0, T = { start: ['Ochs am Berg', 'Er trägt sein Licht auf dem Rücken. Solange er pfeift, klau ihm was. Wird er still, dreht er sich gleich um: dann raus aus dem Licht!', 'Ein Geist kann nur Schatten fassen. Dreimal erwischt, dann ist Schluss.', 'Los'], pause: [`Runde ${roundNo}`, '', save.best ? `Geschafft bisher: Runde ${save.best}` : '', 'Weiter'],
      won: [`Runde ${roundNo} geschafft`, `${secs} Sekunden, ${w?.lost ? w.lost + '-mal erwischt' : 'kein einziges Mal erwischt'}.`, 'Jetzt ist er misstrauischer.', `Runde ${roundNo + 1}`], lost: ['„Hab ich dich, Schatten!“', `Runde ${roundNo}, ${secs} Sekunden.`, save.best ? `Geschafft bisher: Runde ${save.best}` : 'Wird er still, musst du raus, auch wenn der Schlüssel fast ab ist.', 'Nochmal'] }[n];
    card.querySelector('h2').textContent = T[0]; card.querySelector('.say').textContent = T[1]; card.querySelector('.say').hidden = !T[1]; card.querySelector('.kept').textContent = T[2]; card.querySelector('.gold').textContent = T[3]; pic(n); card.hidden = false; $('#hud').hidden = true; setTimeout(() => card.querySelector('.gold').focus({ preventScroll: true }), 0);
  }
  function play(no, seed) { roundNo = no; save.tries++; store(); w = createOchs({ round: no, seed: seed ?? (Date.now() % 99991) + 1 }); want.x = w.want.x; want.y = w.want.y; an.x = w.man.x; an.y = w.man.y; an.face = 1; an.hx = null; parts = []; after = acc = 0; camera(Infinity); resume(); }
  function resume() { state = 'play'; card.hidden = true; $('#hud').hidden = false; $('#clock').hidden = true; document.activeElement?.blur?.(); quiet = 0; mouse = null; snd.pause(false); }
  const P = { hint: null, get w() { return w; }, get state() { return state; }, want, get k() { return k; }, get best() { return save.best; },
    open() { paint(); if (!w) { w = createOchs({ seed: 1 }); an.x = w.man.x; } camera(Infinity); show('start'); }, play,
    go() { if (state === 'start') play(1); else if (state === 'won') play(roundNo + 1); else if (state === 'lost') play(roundNo); else if (state === 'pause') resume(); },
    toggle() { if (state === 'play' && !w.over) show('pause'); else if (state === 'pause') resume(); }, halt() { if (state === 'play' && !w.over) show('pause'); },
    close() { state = 'off'; w = null; card.hidden = true; $('#hint').classList.remove('on'); $('#clock').hidden = false; leave(); }, resize() { if (state !== 'off') { paint(); camera(Infinity); } },
    frame(dt) {
      if (state === 'off') return; if (state === 'play') {
        if (!w.over) { input(dt); const slow = save.knows < 2 && w.on && w.man.mode === 'warn' && w.round === 1 ? .45 : 1; /* the first times the house holds its breath */ acc += dt * slow; let n = 0; while (acc >= DT && n++ < 6 && !w.over) { acc -= DT; const on = w.man.mode === 'snatch'; step(w, want); if (on && w.man.mode !== 'snatch') { want.x = w.want.x; want.y = w.want.y; if (w.got) { parts.push({ kind: 'climb', back: true, id: w.got, i: w.loot, x: 0, y: 0, age: 0, life: .5 }); w.got = null; } } for (const e of w.events) heard(e); } if (n >= 6) acc = 0; if (w.over) { after = 0; if (w.over === 'won' && roundNo > save.best) save.best = roundNo; store(); } }
        else if ((after += dt) > 1.7) return show(w.over);
      }
      if (state === 'play') { animate(dt); camera(dt); sound(dt); draw(); hint(dt); } else if (!drawn) draw(); drawn = state !== 'play';
    } }; let drawn = false; return P;
}
