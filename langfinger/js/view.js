// The picture and the finger. The house by night, a round hole of light in it, and in the hole the count: he is what is missing in the light. All on one 2D canvas.
// The rules are in sim.js; cards and saving in main.js.
import { HOUSE as H } from './house.js'; import * as F from './figures.js'; import * as G from './geist.js'; 
import { createWorld, step, wanted, goal, aim, next, onBack, tickles, RULE, DT } from './sim.js'; import { CLOTHES } from './nights.js';
const { INK, CREAM, GOLD, RED, LILAC, TONES, at, outlined } = F, { sin, cos, abs, min, max, round, floor, ceil, hypot, exp, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, near = (a, b, rate, dt) => b + (a - b) * exp(-rate * dt);
const WALL = { x: -.3, y: -.3, w: 12.6, h: 6.8 }, $ = s => document.querySelector(s), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); return [c, c.getContext('2d')]; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const MOVE = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };

/** One thing, whatever it is, about .4 m. */
const item = (g, id, x = 0, y = 0, { s = 1, rot = 0 } = {}) => id === 'muetze' ? at(g, x, y, s, () => G.muetze(g), rot) : id === 'sarg' ? at(g, x, y + .2 * s, .42 * s, () => { outlined(g, () => { g.beginPath(); g.moveTo(-.26, 0); g.lineTo(-.42, -.72); g.lineTo(-.2, -1.06); g.lineTo(.2, -1.06); g.lineTo(.42, -.72); g.lineTo(.26, 0); g.closePath(); }, '#7040b0', .04, .04); g.fillStyle = GOLD; at(g, 0, -.62, .5, () => F.batShape(g, .4)); }) : F.thing(g, id, x, y - (CLOTHES[id] ? 0 : .02 * s), { s, rot });

/** mem: { knows, tries } what the player has learned, kept by the shell. over(w) is called when a night has ended and its last moment was seen. */
export function createStage({ ink, snd, mem, over }) {
  const g = ink.getContext('2d'); let w = null, state = 'off', wear = [], acc = 0, after = 0, W = 390, Hh = 844, dpr = 1, k = 97, sky = 100, camX = 2, pics = null, picK = 0, front = null, frontK = 1, t = 0, pose = 0, parts = [], shake = 0;
  const an = { tilt: 0, drag: 0, rise: 0, face: 1, x: 0, y: 0, lean: 0, hx: null, grow: 0, off: 0 }; let fig, fg, inv, ig, disc, dg, D = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let low = new URLSearchParams(location.search).has('low');

  // ---------- pictures that never change
  function paint() {
    const r = ink.getBoundingClientRect(); W = r.width || innerWidth; Hh = r.height || innerHeight; dpr = min(low ? 1 : 2.5, devicePixelRatio || 1); ink.width = round(W * dpr); ink.height = round(Hh * dpr); k = min(W / 4, Hh / 7.2); if (k * 12.6 > W && k * 12.6 < W * 1.3) k = W / 12.6; sky = (Hh - 6.2 * k) * (Hh - 6.2 * k > 200 ? .55 : .62);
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
    const look = m.mode === 'look' || m.mode === 'snatch', ha = tickles(w), warn = m.mode === 'warn' && !ha, q = warn ? clamp(m.tm / m.len, 0, 1) : 0; g.lineWidth = (look ? 7 : warn ? 5 : 3) * dpr; g.strokeStyle = look ? RED : INK; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); if (warn) { g.strokeStyle = GOLD; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, R, -PI / 2 + q * 2 * PI, 1.5 * PI); g.stroke(); } // the rim runs out while he is quiet, and is red while he looks
    g.setTransform(1, 0, 0, 1, sx * dpr, 0); { const f = F.FRONT, k2 = K / frontK; g.drawImage(front, X(f.x0) * dpr, Y(f.y1) * dpr, front.width * k2, front.height * k2); }
    g.setTransform(K, 0, 0, K, (X(0) + sx) * dpr, Y(0) * dpr); furniture();
    if (s && w.on) { g.lineCap = 'round'; const lx = L.x, ly = -(L.y + RULE.R - .22); for (const e of [-1, 1]) { g.strokeStyle = 'rgba(180,120,30,.75)'; g.lineWidth = 1.6 / k; g.beginPath(); g.moveTo(lx, ly); g.lineTo(s.x + e * .262 * s.u, -(s.y + .085 * s.u)); g.stroke(); } }
    keeper(look, warn, ha, q, blinkOf);
    at(g, L.x, -(L.y + RULE.R - .2), 1.15, () => G.lantern(g, { t: pose, swing: clamp((w.man.x - w.man.dir * RULE.back - L.x) * .3, -.4, .4) }));
    { const l = wanted(w); g.lineCap = 'round'; for (const o of l) { const p = w.pull[o.id]; if (p) for (const [c, e] of [[INK, .1], [GOLD, .055]]) { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); g.arc(o.x, -o.y, .27, -PI / 2, -PI / 2 + max(.05, p) * 6.283); g.stroke(); } } if (w.arm.there) F.fist(g, w.arm.x, -w.arm.y, clamp(w.h * .8, 1, 1.9), w.arm.side); }
    // the bat: what she got hangs from her feet for a moment, then it is up in the row
    const bed = w.over === 'won' && w.done.sarg ? after : 0; if (bed < 1) { const b = bed ? { ...w.bat, x: mix(w.bat.x, 9.82, min(1, bed * 1.4)), y: mix(w.bat.y, 4.15, min(1, bed * 1.4)) } : w.bat, sp = hypot(b.vx, b.vy), flap = [-.75, .1, .95, .3][floor(t * (9 + min(5, sp))) % 4], size = max(.46, 24 / k); if (m.mode === 'snatch') F.bat(g, b.x + sin(t * 40) * .03, -b.y, size, { flap: sin(t * 30), mood: 'oh', tilt: sin(t * 17) * .3 }); else F.bat(g, b.x, -b.y + flap * .02, size, { flap, tilt: clamp((b.vx - m.dir * (m.mode === 'walk' ? 1 : 0)) * .08, -.35, .35), look: [m.x > b.x ? .7 : -.7, .2], blink: blinkOf(1), mood: w.over === 'won' ? 'happy' : look && w.on ? 'oh' : 'smirk' }); }
    edge(); effects(); row();
  }
  /** The count as a black figure in the circle; in his hand he shrinks and is pulled away. */
  function shadow() {
    const m = w.man, pull = m.mode === 'snatch' ? clamp((m.tm - .35) / .6, 0, 1) : 0; if (!w.on || w.over === 'lost' || pull >= 1) return null; const fl = w.lan.y - RULE.up, e = pull * pull, grown = 1 - (1 - an.grow) ** 2, h = w.h * grown * (1 - e * .9), hand = grip(), x = mix(w.head.x, hand[0], e), y = mix(fl + h, hand[1], e), u = max(.05, h / F.FLOOR), K = k * dpr;
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalCompositeOperation = 'source-over'; fg.fillStyle = '#000'; fg.fillRect(0, 0, D, D); fg.setTransform(u * K, 0, 0, u * K, (x - w.lan.x + RULE.R) * K, (w.lan.y - y + RULE.R) * K); const a = w.arm, o = wanted(w).find(q => q.id === a.id), p = o && w.pull[o.id] || 0, scared = m.mode === 'snatch' || m.mode === 'look', dx = o ? o.x - x : 0;
    F.count(fg, '#fff', '#000', { lean: an.lean + (pull ? sin(t * 24) * .15 : 0), sway: pose * 2.2, flap: sin(pose * 13) * .8, open: scared ? 1.35 : 1, look: [clamp(dx, -1, 1), .2], mood: scared ? 'oh' : p > .5 ? 'grin' : 'smirk', arm: a.out > .02 && grown > .9 ? { out: a.out, side: a.side, x: (a.x - x) / u, y: (y - a.y) / u, grip: a.there ? 1 : 0 } : null }); if (grown > .9 && worn().length) G.shadowClothes(fg, '#fff', '#000', worn(), an.lean); return { x, y, u };
  }
  const worn = () => [...wear, ...Object.keys(w.done)];
  const grip = () => { const m = w.man; return [m.x + m.face * .62, m.y + 1.05]; }; // where the ghost pulls the shadow to
  function keeper(look, warn, ha, q, blinkOf) {
    const m = w.man, up = next(w), T = pose, sit = m.what === 'tea' && m.rest > 0 && !look; let reach = null;
    if (m.mode === 'snatch') { const e = clamp(m.tm / .16, 0, 1), p = clamp((m.tm - .35) / .6, 0, 1) ** 2, tx = mix(w.head.x, grip()[0], p), ty = mix(w.lan.y - RULE.up + w.h * .8, grip()[1], p); reach = [mix(.3, (tx - m.x) * m.face, e), -mix(1, ty - m.y, e)]; }
    else if (m.what === 'dust' && m.rest > 0 && m.mode === 'walk') reach = [.5 + sin(t * 6) * .1, -1.15 - sin(t * 6 + 1) * .12]; // he wipes the dust away
    const mood = m.mode === 'snatch' ? 'happy' : look ? 'hunt' : warn ? 'sus' : 'calm', sn = m.mode === 'sneeze' ? .6 + .4 * clamp(m.tm / .5, 0, 1) : ha ? .59 * clamp((m.tm - m.len * .4) / (m.len * .6), .02, 1) : 0, has = id => w.n.back.some(o => o.id === id);
    g.save(); g.translate(m.x, -m.y - (sit ? .12 : 0)); const f = abs(an.face) < .25 ? .25 * (an.face < 0 ? -1 : 1) : an.face; g.scale(f, 1); G.ghost(g, { t: T, tilt: an.tilt, drag: an.drag, rise: an.rise, mood, reach, sit, sip: sit && m.mode === 'walk' ? clamp(sin(t * 1.5) * 3 - 1.6, 0, 1) : 0, sneeze: sn, lit: true, blink: blinkOf(2), hat: has('hut') && !w.done.hut, bald: has('muetze') && !!w.done.muetze });
    if (reach && m.mode === 'walk') outlined(g, () => { g.beginPath(); g.ellipse(reach[0] + .06, reach[1], .1, .07, sin(t * 6) * .4, 0, 7); }, '#e07a5a', .02, .016); g.restore();
    for (const o of [...w.n.back].reverse()) { if (w.done[o.id]) continue; const p = onBack(w, o), now = o === up, held = now && w.arm.there && w.arm.id === o.id; if (now && !held) call(p.x, p.y, .16); if (o.id !== 'muetze' && o.id !== 'hut') item(g, o.id, p.x + (held ? sin(t * 38) * .02 : 0), -p.y, { s: now ? 1.05 : .8, rot: sin(t * 3 + p.y) * .12 }); } // what comes next calls
    const by = -(m.y + (has('hut') && !w.done.hut ? 2.4 : 2.02)), a = look ? 1 : warn ? .55 + .45 * q : ha ? .9 : 0; if (a) at(g, m.x + m.dir * .1, by - .06, 1.25 * a, () => ha ? tickle() : sign(look ? '!' : '?')); else if (m.mode === 'walk') for (const i of [0, 1]) { const c = (t * .9 + i * .5) % 1; g.globalAlpha = min(1, 3 * (1 - c)); note(m.x + m.dir * (.38 + c * .35), -(m.y + 1.3 + c * .6), 1.7); g.globalAlpha = 1; }
  }
  const call = (x, y, r) => { const c = (t * .8) % 1; g.strokeStyle = `rgba(255,205,40,${(.9 * (1 - c)).toFixed(3)})`; g.lineWidth = .035; g.beginPath(); g.arc(x, -y, r + c * .22, 0, 7); g.stroke(); };
  function tickle() { outlined(g, () => { g.beginPath(); g.moveTo(-.04, .16); g.lineTo(.0, .3); g.lineTo(.1, .15); g.ellipse(0, 0, .31, .18, 0, 1.2, 7.2); g.closePath(); }, CREAM, .02, .016, CREAM); g.fillStyle = INK; g.font = '100px Lang,system-ui,sans-serif'; g.textAlign = 'center'; at(g, 0, .065, .0021, () => g.fillText('Ha…', 0, 0)); }
  function sign(c) { outlined(g, () => { g.beginPath(); g.moveTo(-.04, .2); g.lineTo(.03, .32); g.lineTo(.08, .19); g.arc(0, 0, .21, 1.2, 7.2); g.closePath(); }, c === '!' ? RED : GOLD, .02, .016, CREAM); g.strokeStyle = g.fillStyle = c === '!' ? CREAM : INK; g.lineWidth = .055; g.lineCap = 'round'; g.beginPath(); if (c === '!') { g.moveTo(0, -.11); g.lineTo(0, .015); } else { g.arc(0, -.055, .058, -2.9, .9); g.quadraticCurveTo(0, .02, 0, .035); } g.stroke(); g.beginPath(); g.arc(0, .115, .03, 0, 7); g.fill(); }
  function note(x, y, s) { at(g, x, y, s, () => { for (const [c, e] of [[INK, .05], [CREAM, 0]]) { g.strokeStyle = g.fillStyle = c; g.lineCap = 'round'; g.lineWidth = .022 + e; g.beginPath(); g.moveTo(.035, 0); g.lineTo(.035, -.16); g.quadraticCurveTo(.06, -.1, .1, -.1); g.stroke(); g.beginPath(); g.ellipse(0, 0, .04 + e / 2, .028 + e / 2, -.3, 0, 7); g.fill(); } }); }
  function furniture() {
    for (const l of H.lamps) at(g, l.x, -l.y, 1, () => (l.big ? F.chandelier : F.lamp)(g, {}));
    const c = H.coffin, D = w.done, end = w.over === 'won' && D.sarg, free = D.schlossStern && D.schlossMond ? 1 : 0, lid = end ? clamp((after - 1.15) / .5, 0, 1) : 1 - (w.pull.sarg || 0) * .8; an.glass = near(an.glass || 0, free, 5, 1 / 60);
    at(g, c.x0, -c.y0, 1, () => F.coffin(g, c.x1 - c.x0, c.y1 - c.y0, { open: an.glass, lid, inside: end && after > 1, lit: abs(w.lan.x - 9.7) < 1.2 && w.lan.y > 4 }));
    for (const id of ['schlossStern', 'schlossMond']) { const o = LOCKS[id], can = wanted(w).some(q => q.id === id); if (!free || an.glass < .5) F.lock(g, id, o[0], -o[1], !!D[id], w.pull[id] || 0, can ? (t * .8) % 1 : 0); }
    at(g, H.chair.x, 0, 1, () => { g.scale(-1, 1); F.chair(g, false); }); at(g, H.chair.x + .78, 0, 1, () => F.table(g, false));
    for (const o of w.n.house) if (!D[o.id] && !o.lock && o.id !== 'sarg') { const held = w.arm.there && w.arm.id === o.id; if (!held) call(o.x, o.y, .16); item(g, o.id, o.x + (held ? sin(t * 38) * .02 : 0), -o.y, { s: 1.05 }); } if (wanted(w).some(o => o.id === 'sarg') && !w.pull.sarg) call(9.82, 3.95, .3);
  }
  const LOCKS = { schlossStern: [8.8, 4.3], schlossMond: [9.3, 4.3] };
  /** What waits outside the picture: a sign at its edge points there. */
  function edge() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); let n = 0; for (const o of wanted(w)) { const x = X(o.x); if (x > 0 && x < W || w.over) continue; const s = x < 0 ? -1 : 1, px = s < 0 ? 34 : W - 34, y = Y(o.y) - 4 + n++ * 56, b = sin(t * 5) * 3 * s; g.save(); g.translate(px + b, y); g.lineJoin = 'round'; g.beginPath(); g.moveTo(s * 30, 0); g.lineTo(s * 14, -13); g.lineTo(s * 14, 13); g.closePath(); g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fill(); g.beginPath(); g.arc(0, 0, 20, 0, 7); g.stroke(); g.fillStyle = '#1b1840'; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 2.5; g.stroke(); at(g, 0, 0, 66, () => o.lock ? F.lock(g, o.id, 0, .05, false) : item(g, o.id)); g.restore(); }
  }
  /** Above the house: what she has, and how often he may still catch the count. */
  function row() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); slots().forEach((id, i) => { const [x, y, s] = place(i), has = w.done[id], flies = parts.some(p => p.kind === 'climb' && p.id === id), lock = { stern: 'schlossStern', mond: 'schlossMond' }[id]; g.globalAlpha = has && !flies ? 1 : .28; at(g, x, y, s, () => item(g, id, 0, 0, { s: id === 'muetze' ? .75 : 1 })); g.globalAlpha = 1; if (w.done[lock] && w.n.house.some(o => o.id === lock)) at(g, x + 11, y + 12, 44, () => F.lock(g, lock, 0, 0, true)); });
    const two = W < 480 && slots().length > 3, y = two ? 82 : 40; for (let i = 0; i < RULE.lives; i++) { const x = W - (two ? 28 : 74) - i * 34, gone = i >= RULE.lives - w.lost; g.globalAlpha = gone ? .3 : 1; at(g, x, y - 6, 30, () => { g.fillStyle = CREAM; F.batShape(g, 0); }); if (gone) { g.globalAlpha = .9; g.strokeStyle = RED; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 10, y - 14); g.lineTo(x + 10, y + 4); g.stroke(); } g.globalAlpha = 1; }
  }
  const slots = () => [...w.n.back, ...w.n.house.filter(o => !o.lock)].map(o => o.id), place = i => { const n = slots().length, d = min(46, (W - 84) / n); return [d * .5 + 8 + i * d, 40, min(92, d * 2)]; };
  function effects() {
    for (const p of parts) { const f = p.age / p.life; if (p.kind === 'burst') { g.strokeStyle = p.col; g.lineCap = 'round'; g.lineWidth = .045 * (1 - f) + .008; g.globalAlpha = 1 - f * f; g.beginPath(); for (let i = 0; i < p.n; i++) { const a = i / p.n * 6.283 + p.n, r0 = p.r * (.25 + .7 * f), r1 = p.r * (.3 + .8 * Math.sqrt(f)); g.moveTo(p.x + cos(a) * r0, -p.y + sin(a) * r0); g.lineTo(p.x + cos(a) * r1, -p.y + sin(a) * r1); } g.stroke(); g.globalAlpha = 1; }
      else if (p.kind === 'climb') { const b = w.bat, q = clamp(f * 2, 0, 1), r = clamp(f * 2 - 1, 0, 1) ** 2, [lx, ly] = place(max(0, slots().indexOf(p.id))), tx = camX + (lx - W / 2) / k, ty = 6.2 - (ly - sky) / k, hx = p.back ? p.x : mix(p.x, b.x, q), hy = p.back ? p.y : mix(p.y, b.y - .3, q); const x = p.back ? mix(tx, w.man.x, f * f) : mix(hx, tx, r), y = p.back ? mix(ty, w.man.y + .9, f * f) : mix(hy, ty, r); item(g, p.id, x, -y, { rot: sin(f * 9) * .5 }); } }
  }

  // ---------- what happens
  function heard(e) {
    const buzz = p => { try { navigator.vibrate?.(p); } catch { } }; snd.event(e, w);
    if (e.e === 'in') an.grow = 0; else if (e.e === 'out') { parts.push({ kind: 'burst', x: e.x, y: e.y - w.h * .3, r: .5, n: 7, col: LILAC, age: 0, life: .3 }); if (['warn', 'look'].includes(w.man.mode) && !tickles(w)) mem.knows++; } else if (e.e === 'grab') { parts.push({ kind: 'burst', x: e.x, y: e.y, r: .6, n: 12, col: GOLD, age: 0, life: .45 }, { kind: 'climb', id: e.id, x: e.x, y: e.y, age: 0, life: .9 }); buzz([15, 30, 40]); } else if (e.e === 'lock') { parts.push({ kind: 'burst', x: e.x, y: e.y, r: .7, n: 14, col: GOLD, age: 0, life: .5 }); buzz([15, 30, 40]); }
    else if (e.e === 'warn') buzz(10); else if (e.e === 'snatch') { shake = 1; parts.push({ kind: 'burst', x: e.x, y: e.y, r: 1, n: 14, col: RED, age: 0, life: .5 }); buzz([40, 50, 90]); }
  }
  function animate(dt) {
    t += dt; if (t - pose >= 1 / 12) pose = floor(t * 12) / 12; const m = w.man, d = max(dt, .001), vx = clamp((m.x - an.x) / d, -4, 4) * m.dir, vy = clamp((m.y - an.y) / d, -3, 3); an.x = m.x; an.y = m.y; an.tilt = near(an.tilt, clamp(vx * .13, -.1, .3) - (m.mode === 'warn' ? .08 : 0), 4, dt); an.drag = near(an.drag, max(0, vx) * .22, 3, dt); an.rise = near(an.rise, vy, 3, dt); an.face = near(an.face, m.face, 18, dt); an.grow = min(1, an.grow + dt * 7); shake = max(0, shake - dt * 3);
    const rel = w.head.x - w.lan.x, hv = an.hx === null || !w.on ? 0 : clamp((rel - an.hx) / d, -3, 3); an.hx = w.on ? rel : null; an.lean = near(an.lean, clamp(hv * .1, -.28, .28), 10, dt); for (const p of parts) p.age += dt; parts = parts.filter(p => p.age < p.life);
  }

  // ---------- the hand that shows it: into the light, to the thing, and out when he is quiet
  let quiet = 0, hp = 0, shown = null; const strokes = () => { // [name, s of patience, dx, dy in px]
    const m = w.man, a = aim(w); if (state !== 'play' || w.over || m.mode === 'snatch') return null; if (['warn', 'look'].includes(m.mode)) return w.on && mem.knows < 5 && !tickles(w) ? ['raus', 0, 0, .62 * min(W, Hh)] : null; if (m.mode !== 'walk' || !a) return null;
    const go = [clamp((a.x - w.want.x) * k, -150, 150), clamp(-(a.y - w.want.y) * k, -200, 200)]; return !w.on ? ['rein', mem.tries > 2 ? 4 : .8, ...go] : w.arm.there || w.arm.out > .3 || hypot(...go) < 14 ? null : ['hin', mem.tries > 2 ? 3 : 1.4, ...go]; };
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

  const back = () => { an.x = w.man.x; an.y = w.man.y; an.face = w.man.face; an.hx = null; an.glass = 0; parts = []; after = acc = shake = 0; want.x = w.want.x; want.y = w.want.y; camera(Infinity); };
  const slow = () => mem.knows < 2 && w.on && w.man.mode === 'warn' && !tickles(w) && w.night === 0 ? .45 : 1; // the first times the house holds its breath
  function tick(dt) {
    input(dt); acc += dt * slow(); let n = 0; while (acc >= DT && n++ < 6 && !w.over) { acc -= DT; const was = w.man.mode === 'snatch'; step(w, want); if (was && w.man.mode !== 'snatch') { want.x = w.want.x; want.y = w.want.y; if (w.gone) { parts.push({ kind: 'climb', back: true, id: w.gone, x: 0, y: 0, age: 0, life: .5 }); w.gone = null; } } for (const e of w.events) heard(e); } if (n >= 6) acc = 0; if (w.over) after = 0;
  }
  let sum = 0, count = 0; const cheap = real => { if (low) return; sum += real; if (++count < 60) return; if (sum / count > .026 && sum / count < .2) { low = true; paint(); } count = sum = 0; }; // a slow computer gets fewer pixels
  const P = { hint: null, get w() { return w; }, get state() { return state; }, want, get k() { return k; }, get after() { return after; }, at: (x, y) => [X(x), Y(y)],
    /** Puts a night on the stage; it stands still until play(). */
    set(o) { wear = o.wear || []; w = createWorld(o); if (!pics) paint(); back(); state = 'still'; snd.event({ e: 'in' }, w); draw(); },
    play() { state = 'play'; quiet = 0; mouse = null; steer = null; keys.clear(); snd.pause(false); }, pause() { if (state === 'play') state = 'still'; steer = null; keys.clear(); $('#hint').classList.remove('on'); snd.pause(true); },
    resize() { paint(); if (w) { camera(Infinity); draw(); } },
    frame(dt, real = dt) { if (state !== 'play') return; cheap(real); if (!w.over) tick(dt); else if ((after += dt) > (w.done.sarg && w.over === 'won' ? 2.6 : 1.7)) { P.pause(); return over(w); } animate(dt); camera(dt); snd.frame(w, dt); draw(); hint(dt); },
  }; return P;
}

/** The picture on a card: he from behind, the count over him in his light. n: 'steal' | 'lost'; id: what he is after; wear: what the count has on. */
export function scene(c, n, id, wear = []) {
  const x = c.getContext('2d'); c.width = 600; c.height = 336; x.setTransform(2, 0, 0, 2, 0, 0); const lost = n === 'lost', hut = id === 'hut' && !wear.includes('hut');
  x.save(); x.beginPath(); x.arc(118, 88, 79, 0, 7); x.fillStyle = TONES.torch[0]; x.fill(); x.clip(); const [a, b] = canvas(600, 336), [q, r] = canvas(600, 336); b.fillStyle = '#000'; b.fillRect(0, 0, 600, 336); b.setTransform(264, 0, 0, 264, 210, 112); F.count(b, '#fff', '#000', { sway: 1, mood: lost ? 'oh' : 'grin', look: [.9, .3], open: lost ? 1.35 : 1, arm: lost ? null : { out: 1, side: 1, x: .62, y: hut ? .05 : .25, grip: 0 } }); G.shadowClothes(b, '#fff', '#000', wear); r.fillStyle = '#fff'; r.fillRect(0, 0, 600, 336); r.globalCompositeOperation = 'difference'; r.drawImage(a, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(q, 0, 0, 300, 168); x.restore();
  x.save(); x.translate(222, 164); x.scale(lost ? -84 : 84, 84); G.ghost(x, { t: 1, mood: lost ? 'hunt' : 'calm', lit: true, tilt: .05, hat: hut }); x.restore(); if (id && !hut) item(x, id, 194, 84, { s: id === 'sarg' ? 60 : 92 }); at(x, 48, 34, 84, () => G.lantern(x, { t: 1 }));
}
