// Trollchen 2 - picture. Reads the simulation, never writes to it.
// Above everything is ink (STIFT pen 1), below scratchboard (pen 3): there the picture appears only where the player has been.
// White and pointed is deadly, lilac is cardboard. Actors are baked as sprites; the player has one steady hand (key '@').
(function () {
'use strict';
const { TS, COLS, ROWS, W, H, PW, PH, isSolid } = TSim, P = STIFT, { rr } = P;
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const PAL = P.INK.map(i => ({ tile: '#0e1020', top: i.edge, dark: i.far, acc: i.acc })), NEON = ['#2fd6ff', '#22e0b0', '#d08bff', '#8dff6a'], CARD = '#a99fe6', STONE = '#dfe8f2', PINK = '#ff5c93';
const body = ch => ch === '#' || ch === 'x', OLD = 8, MAX = 20;         // tally: OLD strokes were there before
const R = {
  PAL, OLD, cvs: null, g: null, s: 1, d: 1, Q: 2, ox: 0, oy: 0, time: 0, world: 0, dirty: true, shake: 0, flash: 0, squash: 0, blink: 2, parts: [], marks: [], press: {}, ghosted: {}, dark: 0, darkTo: 0, spirit: false, hat: '', still: false, snow: false,
  iris: 0, irisTo: 0, irisAt: [180, 300], sprites: {}, backs: {}, levels: [], lv: null, under: false, trans: null, gast: null, spur: '', met: false, tally: 0, cut: -9,
  init(c) { this.cvs = c; this.g = c.getContext('2d'); },
  size(vw, vh, top, bottom, right = 0) {
    const d = this.d = Math.min(3, window.devicePixelRatio || 1); this.vw = vw; this.vh = vh; this.cvs.width = vw * d; this.cvs.height = vh * d; this.cvs.style.width = vw + 'px'; this.cvs.style.height = vh + 'px';
    const s = this.s = Math.max(.3, Math.min((vw - right - 8) / W, (vh - top - bottom) / H)); this.ox = (vw - right - W * s) / 2; this.oy = top + Math.max(0, (vh - top - bottom - H * s) / 2);
    const q = Math.max(1, Math.min(2.4, s * d)); if (Math.abs(q - this.Q) > .05) { this.Q = q; this.sprites = {}; this.backs = {}; this.frames = null; const l = this.lv; this.levels = []; this.lv = null; if (l && this.sim) this.stage(l.level, this.world, this.sim); }
  },
  canvas() { const c = mkc(W * this.Q, H * this.Q); c.getContext('2d').scale(this.Q, this.Q); return c; },
  // everything baked for one stage; the last three are kept, so that the way down and up is instant
  stage(level, world, sim) {
    let l = this.levels.find(q => q.level === level && q.world === world); this.under = !!level.under; this.world = world; P.world(world);
    if (!l) { l = { level, world, layer: this.canvas(), drawn: null }; if (level.under) { l.art = this.canvas(); l.air = this.bakeAir(level, sim.tiles); l.mask = this.canvas(); l.tmp = this.canvas(); l.glow = this.canvas(); } this.levels.push(l); if (this.levels.length > 3) this.levels.shift(); }
    if (l !== this.lv) { this.lv = l; this.trail = null; }
    if (!level.under) { const k = world + (level.id % 2 ? 'm' : ''); this.back = this.backs[k] || (this.backs[k] = this.mkBack(world, level.id % 2)); }
  },
  level(sim, world) {
    this.sim = sim; this.stage(sim.level, world, sim); this.dirty = true; this.parts.length = 0; this.press = {}; this.dark = this.darkTo = 0; this.spirit = false; this.ghosted = {}; this.trail = null; this.squash = 0; this.bang = null;
  },
  pen(g, seed) { return P.use(g, this.under ? 3 : 1, seed); },

  // ---- backdrops in ink, one per world, mirrored in every second stage ----
  mkBack(w, mirror) {
    const c = this.canvas(), x = c.getContext('2d'), keep = this.world; P.world(w); const t = P.use(x, 1, 4711 + w * 77); if (mirror) { x.translate(W, 0); x.scale(-1, 1); } x.fillStyle = t.sky; x.fillRect(0, 0, W, H); const I = P.INK[w], K = t.K, fill = (p, f, a = 1.4) => P.fill(P.wob(p, a), f);
    const moon = (a, b, r, cut = 1) => { fill(P.ell(a, b, r, r, 60), t.moon, .7); for (const [q, e, z] of [[-.38, -.28, .17], [.3, .28, .24], [0, -.56, .09], [-.28, .41, .08]]) { P.fill(P.wob(P.ell(a + q * r, b + e * r, z * r, z * r * .7), .5), I.edge === '#d3efe2' ? '#a9d3c6' : t.edge); P.brush(P.ell(a + q * r, b + e * r, z * r, z * r * .7).slice(16, 30), 1.6); } if (cut) P.clip(P.ell(a, b, r, r, 60), () => { x.fillStyle = K; x.beginPath(); x.arc(a, b, r * 1.06, 0, 7); x.moveTo(a - r * .3 + r * 1.13, b - r * .25); x.arc(a - r * .3, b - r * .25, r * 1.13, 0, 7); x.fill('evenodd'); }); };
    const haze = (c1, n = 22, y0 = 4, y1 = 220) => { for (let i = 0; i < n; i++) { const a = rr(-20, 330), b = rr(y0, y1); P.brush([[a, b], [a + rr(20, 70), b - rr(3, 12)]], rr(1, 2.4), false, c1); } };
    const scr = (c1, n, y0, y1) => { for (let i = 0; i < n; i++) { const a = rr(0, 350), b = rr(y0, y1); P.brush([[a, b], [a + rr(10, 24), b + rr(8, 20)]], rr(1, 2.2), false, c1); } };
    const ridge = (c1, y, amp, n) => { const p = [[-9, H + 9], [-9, y]]; for (let i = 0; i <= n; i++) p.push([i * W / n, y - (i % 2 ? amp : 0) - rr(0, amp * .4)]); p.push([W + 9, y], [W + 9, H + 9]); fill(p, c1, 2); };
    if (w === 0) {
      haze('#17505e'); moon(262, 118, 78); fill([[-9, 262], [46, 222], [106, 250], [176, 194], [236, 242], [306, 200], [370, 250], [370, 489], [-9, 489]], t.far, 2);
      for (const [a, b] of [[46, 222], [176, 194], [306, 200]]) { fill([[a, b], [a + 12, b + 30], [a + 5, b + 54], [a + 26, b + 98], [a + 62, b + 60]], '#22285f'); for (let i = 0; i < 7; i++) P.brush([[a - 2 - i, b + 12 + i * 9], [a - 12 - i * 3, b + 22 + i * 10]], rr(1.2, 2.4), false, '#22285f'); }
      fill([[-9, 322], [56, 286], [126, 318], [206, 276], [286, 316], [370, 288], [370, 489], [-9, 489]], t.mid, 2); scr(I.low, 26, 322, 470);
    } else if (w === 1) {                        // stairs that lead nowhere
      haze('#5a4fc0', 26, 0, 480); for (const [a, b] of [[62, 60], [262, 178], [70, 300]]) { fill(P.rect(a - 5, b - 5, 58, 82), K, .8); P.fill(P.rect(a, b, 48, 72), t.moon); P.fill([[a + 30, b], [a + 48, b], [a + 48, b + 72], [a + 12, b + 72]], '#b9b0f2'); P.brush([[a + 24, b], [a + 24, b + 72]], 4, false, K); P.brush([[a, b + 34], [a + 48, b + 34]], 4, false, K); }
      for (const [x0, y0, dir, n, c1] of [[-10, 120, 1, 13, t.far], [370, 150, -1, 13, t.mid], [-10, 330, 1, 14, t.far], [370, 340, -1, 13, t.mid]]) { const p = []; for (let i = 0; i <= n; i++) { const a = x0 + dir * i * 29, b = y0 + i * 13; p.push([a, b], [a + dir * 29, b]); } const q = p.map(e => [e[0], e[1] + 34]).reverse(); fill(p.concat(q), c1, .6); for (let i = 0; i < p.length; i += 2) { P.brush([p[i], p[i + 1]], 3, false, t.moon); P.fill([[p[i][0], p[i][1] + 3], [p[i + 1][0], p[i + 1][1] + 3], [p[i + 1][0], p[i + 1][1] + 14]], K); } }
    } else if (w === 2) {                        // gears
      haze('#0d6a74', 20, 0, 480); const gear = (a, b, r, n, c1) => { const p = []; for (let i = 0; i < n * 4; i++) { const e = i / (n * 4) * 6.283, q = i % 4 < 2 ? r : r * .82; p.push([a + Math.cos(e) * q, b + Math.sin(e) * q]); } P.fill(p.map(q => [q[0] + 6, q[1] + 8]), K); fill(p, c1, .5); P.clip(p, () => { x.fillStyle = K; x.globalAlpha = .75; x.beginPath(); x.arc(a, b, r * 1.2, 0, 7); x.moveTo(a - r * .28 + r * 1.12, b - r * .24); x.arc(a - r * .28, b - r * .24, r * 1.12, 0, 7); x.fill('evenodd'); x.globalAlpha = 1; }); P.brush(p.slice(n * 2, n * 3 + 2), 2.4, false, t.edge); fill(P.ell(a, b, r * .34, r * .34, 20), K, .6); P.brush(P.ell(a, b, r * .52, r * .52, 26), 2, true, K); };
      gear(66, 104, 78, 12, t.far); gear(226, 196, 92, 14, '#1b7f8a'); gear(322, 64, 58, 10, t.far); gear(84, 338, 96, 14, '#1b7f8a'); gear(306, 392, 76, 12, t.far); for (const y of [16, 256]) { fill(P.rect(-9, y, W + 18, 15), t.mid, .7); P.brush([[-5, y], [W + 5, y]], 2.4, false, t.edge); for (let a = 10; a < W; a += 44) P.fill(P.ell(a, y + 8, 3, 3, 10), t.edge); }
    } else if (w === 3) {                        // town at night
      moon(270, 92, 46); for (let i = 0; i < 60; i++) { const a = rnd(i) * W, b = rnd(i + .3) * 250, r = rnd(i + .6) * 1.7 + .5; P.fill(P.ell(a, b, r, r, 6), t.moon); }
      for (let l = 0; l < 2; l++) for (let i = 0; i < 9; i++) { const h = 100 + rnd(i + l * 20) * 160, a = i * 44 - 14 + l * 18, y = H - 50 - h + l * 70, r = [[a, y], [a + 42, y - rnd(i) * 10], [a + 42, H + 9], [a, H + 9]]; fill(r, l ? t.mid : t.far, .8); P.fill([[a + 28, y], [a + 42, y], [a + 42, H], [a + 28, H]], l ? K : t.mid); for (let k = 0; k < 14; k++) if (rnd(i * 31 + k + l) > .66) P.fill(P.wob(P.rect(a + 6 + (k % 2) * 11, y + 12 + (k >> 1) * 22, 6, 10), .5), l ? '#c9ff3f' : t.moon); }
    } else if (w === 4) {                        // everything hangs from the ceiling
      haze('#c04f95', 24, 150, 470); moon(96, 372, 66); x.save(); x.translate(0, H); x.scale(1, -1); fill([[-9, 300], [60, 262], [130, 292], [200, 236], [280, 286], [370, 250], [370, 489], [-9, 489]], t.far, 2); for (const [a, b] of [[60, 262], [200, 236]]) fill([[a, b], [a + 12, b + 30], [a + 5, b + 54], [a + 26, b + 98], [a + 62, b + 60]], I.low); fill([[-9, 372], [80, 340], [160, 366], [240, 330], [370, 356], [370, 489], [-9, 489]], t.mid, 2); x.restore(); scr(I.low, 20, 10, 110);
      for (const [a, b] of [[48, 124], [174, 148], [286, 118]]) { fill(P.rect(a, b - 14, 38, 40), t.moon, .8); P.fill([[a + 26, b - 14], [a + 38, b - 14], [a + 38, b + 26], [a + 26, b + 26]], K); fill([[a - 8, b + 26], [a + 46, b + 26], [a + 19, b + 54]], K, .8); P.fill(P.rect(a + 6, b, 9, 12), PINK); P.brush([[a, b - 14], [a, b + 26]], 2, false, K); }
    } else if (w === 6) {                        // Horst's store room, and nobody has tidied up
      haze('#a5dccf', 26, 0, 480); for (const y of [92, 206, 320]) { fill(P.rect(-9, y, W + 18, 11), t.mid, .8); P.brush([[-5, y], [W + 5, y]], 2.2, false, t.edge); for (const a of [34, 178, 322]) P.fill([[a, y + 11], [a + 13, y + 11], [a, y + 30]], t.mid); }
      const pal = (a, b, r, z, c1) => { x.save(); x.translate(a, b); x.rotate(r); x.scale(z, z); P.fill(P.wob([[-13, 0], [-15, -16], [-19, -26], [-9, -24], [0, -28], [9, -24], [19, -26], [15, -16], [13, 0]], .8, true, 6), c1); for (const e of [-5, 5]) { P.line([[e - 2.4, -16], [e + 2.4, -11]], 1.6, false, t.moon); P.line([[e + 2.4, -16], [e - 2.4, -11]], 1.6, false, t.moon); } x.restore(); };
      for (let i = 0; i < 13; i++) { const s = [92, 206, 320][i % 3]; pal(16 + (i * 83) % 338, s, (rnd(i) - .5) * .3 + (i % 5 === 0 ? 1.5 : 0), .9 + rnd(i + .5) * .5, i % 2 ? t.far : '#3f8a86'); }
      for (let i = 0; i < 26; i++) pal(rr(-6, 366), H - 16 - rr(0, 70) * Math.abs(Math.sin(i)), rr(-1.8, 1.8), rr(1.1, 1.8), i % 3 ? t.far : t.mid);
      P.brush([[300, 470], [262, 262]], 7, false, K); P.brush([[300, 470], [262, 262]], 3, false, t.moon); fill([[284, 424], [312, 418], [334, 474], [276, 478]], t.acc, 1); for (let i = 0; i < 5; i++) P.brush([[292 + i * 5, 430], [286 + i * 11, 474]], 1.8, false, K);
    } else {                                     // behind it all: planks, ropes, and the worlds from the back
      for (let a = -4; a < W; a += 40) { fill(P.rect(a, -9, 38, H + 18), (a / 40 | 0) % 2 ? t.sky : '#9eb2bd', .6); P.brush([[a, 0], [a, H]], 2.2, false, t.far); } haze(t.far, 36, 0, 480);
      const flat = (a, b, r, i, q) => { x.save(); x.translate(a, b); x.rotate(r); P.fill(P.rect(-56, -40, 122, 92), K); P.fill(P.rect(-62, -46, 122, 92), P.INK[i].sky); P.fill(P.wob([[-62, 20], [-30, 0], [0, 16], [30, -6], [60, 14], [60, 46], [-62, 46]], 1), P.INK[i].mid); P.fill(P.ell(q, -20, 14, 14, 20), P.INK[i].moon); P.brush(P.wob(P.rect(-62, -46, 122, 92), .8), 3, true, K); x.restore(); };
      for (const [a, l] of [[60, 70], [110, 60], [240, 160], [300, 168], [150, 330], [204, 322]]) P.brush([[a, -5], [a + 2, l]], 2.4, false, K); flat(84, 112, -.07, 0, 24); flat(270, 212, .06, 4, -22); flat(176, 372, -.04, 3, 20); fill(P.rect(-9, 262, W + 18, 13), t.mid, .7); P.brush([[-5, 262], [W + 5, 262]], 2.4, false, t.edge);
    }
    P.world(keep); return c;
  },
  // ---- the air below: scratches that swirl, and what others left on the walls ----
  bakeAir(l, T) {
    const c = this.canvas(), x = c.getContext('2d'), t = P.use(x, 3, 1207 + l.id * 31), sol = (a, b) => isSolid(T[(b / TS | 0) * COLS + (a / TS | 0)] || '#'), col = [t.sky, t.mid, '#2f7bff', '#d08bff'], ph = l.id; x.fillStyle = t.K; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 950; i++) { const a = rr(0, W - 1), b = rr(0, H - 1); if (sol(a, b)) continue; const an = Math.sin(a * .012 + 1 + ph) + Math.cos(b * .014 + ph) * 1.1, n = rr(8, 30); x.globalAlpha = rr(.25, .6); P.line([[a, b], [a + Math.cos(an) * n, b + Math.sin(an) * n]], rr(.6, 1.7), false, col[(Math.floor(b / 125) + ph) % 4]); } x.globalAlpha = 1;
    for (const [s, a, b, z, r, k] of l.kritzel || []) { x.save(); x.translate(a, b); x.rotate(r); x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = t.K; x.font = z + 'px H,system-ui'; x.textAlign = 'left'; x.strokeText(s, 0, 0); P.text(s, 0, 0, z, t[k], 'H,system-ui'); x.restore(); }
    return c;
  },
  // ---- static tiles, redrawn only when a tile changes ----
  mkLayer(sim, edit) {
    const l = this.lv, un = this.under, c = un ? l.art : l.layer, g = c.getContext('2d'), T = sim.tiles, at = (x, y) => x < 0 || x >= COLS || y >= ROWS ? '#' : y < 0 ? T[x] : T[y * COLS + x]; g.clearRect(0, 0, W, H); const t = this.pen(g, 5);
    if (un) g.drawImage(l.air, 0, 0, W, H); g.fillStyle = t.ground;
    for (let i = 0; i < T.length; i++) { const x = i % COLS * TS, y = (i / COLS | 0) * TS; if (body(T[i])) g.fillRect(x - .3, y - .3, TS + .6, TS + .6); }
    // the light comes from the moon: long bright edges on top, dim ones elsewhere. Seeded by place, so nothing else moves when one tile changes.
    for (const [dc, dr] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) for (let a = 0; a < 24; a++) { let s = -1; for (let b = 0; b <= 24; b++) { const cc = dr ? b : a, r = dr ? a : b, ok = cc < COLS && r < ROWS && body(at(cc, r)) && !body(at(cc + dc, r + dr)) && cc + dc >= 0 && cc + dc < COLS && r + dr < ROWS; if (ok && s < 0) s = b; if (!ok && s >= 0) { const y = (a + (dr + dc > 0 ? 1 : 0)) * TS; this.pen(g, 1 + a * 31 + s * 7 + (dr + 1) * 1013 + (dc + 1) * 4001); this.edge(g, t, dr ? [[s * TS, y], [b * TS, y]] : [[y, s * TS], [y, b * TS]], dr, dc, un); s = -1; } } }
    const U = l.level.unten; if (U && !body(at(U[0], ROWS - 1))) { const x0 = U[0] * TS + 4, x1 = (U[1] + 1) * TS - 4; this.pen(g, 909); let y0 = H; while (y0 > 380 && !body(at(U[0] - 1, y0 / TS - 1)) === false) y0 -= TS;    // the giveaway: neon scratches rising from the gap that leads down
      const n = Math.min(40, 14 + (U[1] - U[0]) * 9); for (let i = 0; i < n; i++) { const a = rr(x0, x1); P.line([[a, H - rr(0, 6)], [a + (a - (x0 + x1) / 2) * .1, H - rr(8, 30) - (i % 4 ? 0 : 26)]], rr(.7, 1.8), false, NEON[i % 4]); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (s < 0 ? U[0] * TS - 9 : (U[1] + 1) * TS + 1) + rr(-2, 3), b = Math.min(H - 8, y0 + 8 + i * 7); P.line([[a, b], [a + 8, b - 7]], 1.3, false, NEON[i % 4]); } }
    if (!un) this.buried(g, T, l.level.id | 0);
    if (!un) this.fixed(g, sim, at, edit); else { const q = l.glow.getContext('2d'); q.clearRect(0, 0, W, H); this.pen(q, 99); this.fixed(q, sim, at, edit); }
    this.dirty = false; l.drawn = T.slice();
  },
  // something lies in the ground where there is room for it
  buried(g, T, id) {
    const c1 = '#3c4570', free = []; for (let r = 2; r < ROWS - 3; r++) for (let c = 1; c < COLS - 5; c++) { let ok = true; for (let y = -1; y < 4 && ok; y++) for (let x = -1; x < 6 && ok; x++) ok = T[(r + y) * COLS + c + x] === '#'; if (ok) free.push([c, r]); } if (!free.length) return;
    this.pen(g, 300 + id); for (let k = 0; k < 2; k++) { const [c, r] = free[Math.floor(rnd(id * 3 + k * 17) * free.length)]; if (k && this.last && Math.abs(c - this.last[0]) < 7) continue; this.last = [c, r]; g.save(); g.translate(c * TS + 50, r * TS + 30); g.rotate((rnd(id + k) - .5) * .5); const l = (p, w = 2.2, q) => P.brush(P.wob(p, .4, !!q), w, !!q, c1), z = (id * 5 + k * 3) % 7;
      if (z === 0) { l([[-30, 0], [28, 2]], 2.6); for (let i = 0; i < 5; i++) l([[-18 + i * 9, -9 + i], [-15 + i * 9, 10 - i]]); l(P.ell(-36, 0, 9, 8, 14), 2.4, 1); l([[28, 2], [40, -8], [38, 10], [28, 2]]); P.fill(P.ell(-38, -2, 1.8, 1.8, 8), c1); }
      else if (z === 1) { l([[-22, -16], [-6, -16], [-5, 0], [16, 4], [20, 14], [-22, 14]], 2.6, 1); l([[-22, 8], [19, 9]]); l([[-18, -10], [-10, -9]]); l([[-18, -4], [-10, -3]]); }
      else if (z === 2) { P.text('HIER NICHT GRABEN', -52, 4, 16, c1, 'H,system-ui'); l([[-54, 10], [52, 9]], 1.6); }
      else if (z === 3) { l([[-24, -2], [22, 2]], 3.6); for (const [a, b] of [[-26, -7], [-28, 3], [25, -3], [23, 7]]) l(P.ell(a, b, 5, 5, 10), 2.2, 1); }
      else if (z === 4) { l([[-26, -10], [26, -10], [26, 16], [-26, 16]], 2.6, 1); l([[-26, -1], [26, -1]]); P.text('?', 0, 13, 15, c1, 'T', 'center'); }
      else if (z === 5) { const p = []; for (let i = 0; i < 26; i++) p.push([Math.cos(i * .62) * i * .8, Math.sin(i * .62) * i * .8]); l(p, 2.6); }
      else { l([[-30, 8], [-14, -4], [-2, 6], [12, -5], [28, 7]], 4); P.fill(P.ell(30, 5, 4, 4, 10), c1); P.text('kein Wurm', -26, 24, 13, c1, 'H,system-ui'); }
      g.restore(); }
  },
  edge(g, t, e, dr, dc, un) {
    const m = P.wob(e, .8, false, 9);
    if (un) { const n = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) / 5; for (let i = 0; i < n; i++) { const u = (i + P.R()) / n, a = e[0][0] + (e[1][0] - e[0][0]) * u, b = e[0][1] + (e[1][1] - e[0][1]) * u, d = rr(8, 26); P.line([[a - dc * 5, b - dr * 5], [a - dc * d + rr(-7, 7), b - dr * d + rr(-7, 7)]], rr(.7, 1.9), false, t.far); } P.brush(m, dr < 0 ? 8 : 5, false, t.edge); return; }
    if (dr < 0) { P.brush(m, 6.5, false, t.edge); for (let a = e[0][0] + 6; a < e[1][0] - 6; a += rr(8, 20)) P.brush([[a, e[0][1] + rr(7, 12)], [a + rr(3, 9), e[0][1] + rr(9, 18)]], rr(1.2, 2.2), false, '#56608e'); } else P.brush(m, dc ? 3.6 : 2.4, false, dc ? '#8fa0cc' : '#56608e');
  },
  fixed(g, sim, at, edit) {
    const T = sim.tiles; for (let i = 0; i < T.length; i++) { const ch = T[i], c = i % COLS, r = i / COLS | 0, x = c * TS, y = r * TS;
      if (ch === '^') this.spike(g, x, y, this.dirOf(sim, c, r), 1); else if (ch === 'w') this.spike(g, x, y, 0, .86, true);
      else if (ch === 'g') { g.fillStyle = 'rgba(244,255,249,.2)'; g.fillRect(x, y, TS, TS); if (at(c - 1, r) !== 'g') P.line([[x, y], [x, y + TS]], 1.2, false, 'rgba(244,255,249,.6)'); if (at(c + 1, r) !== 'g') P.line([[x + TS, y], [x + TS, y + TS]], 1.2, false, 'rgba(244,255,249,.6)'); }
      if (edit && (ch === 'x' || ch === 'o')) { g.strokeStyle = ch === 'x' ? PINK : '#f4fff9'; g.lineWidth = 1.6; g.setLineDash([4, 3]); g.strokeRect(x + 2, y + 2, 16, 16); g.setLineDash([]); } }
  },
  // The cached stage must match the simulation. Compared directly, so no event can be forgotten.
  stale(T) { const D = this.lv.drawn; if (!D) return true; for (let i = 0; i < T.length; i++) if (T[i] !== D[i]) return true; return false; },
  dirOf(sim, x, y) { const s = (a, b) => { const t = sim.tile(a, b); return isSolid(t) && t !== 'P' || t === 'x' || t === 'g'; }; return s(x, y + 1) || y === ROWS - 1 ? 0 : s(x, y - 1) || y === 0 ? 2 : s(x - 1, y) ? 1 : s(x + 1, y) ? 3 : 0; },
  spike(g, X, Y, dir, k, paper) {
    const un = this.under; P.on(g, un ? 3 : 1, 1 + X * 3 + Y * 7, t => { g.save(); g.translate(X + 10, Y + 10); g.rotate(dir * Math.PI / 2 + (paper ? .08 : 0)); const h = 21 * k, a = [[-9, 10], [-3, -2 * k + 1], [0, 10 - h], [3, -k + 1], [9, 10]];
      if (paper) { a[2] = [2, 14 - h]; a[3] = [7, 13 - h]; P.fill(a, CARD); P.line(a, 1.4, true, t.K); P.line([[0, 12 - h], [4, -1], [7, 13 - h]], .9, false, t.K); P.fill([[-7, 5], [7, 3], [7, 7], [-6, 9]], t.eye); P.line([[-7, 5], [7, 3], [7, 7], [-6, 9]], .7, true, t.K); }
      else { P.fill(a, t.eye); if (!un) P.fill([[0, 10 - h], [3, -k + 1], [9, 10], [2, 10]], t.K); P.line(P.wob(a, .4, false), un ? .9 : 1.5, false, un ? t.sky : t.K); if (!un) P.line([[9.6, 10], [3.8, -k], [.4, 8.6 - h]], .9, false, t.eye); }
      g.restore(); });
  },
  // ---- sprites: baked three times with a slightly different hand, so that the lines breathe ----
  spr(key, w, h, ax, ay, f) {
    const me = key[0] === '@', d = this.under ? 3 : 1, k = d + (d === 1 ? this.world : '') + key + (me || this.still ? 0 : Math.floor(this.time * 7) % 3); let s = this.sprites[k];
    if (!s) { s = this.sprites[k] = mkc(w * this.Q, h * this.Q); const x = s.getContext('2d'); x.scale(this.Q, this.Q); x.translate(ax, ay); P.on(x, d, me ? 4242 : 31 + k.length * 7 + k.charCodeAt(k.length - 1) * 97, t => f(t, x)); } return s;
  },
  put(g, x, y, key, w, h, ax, ay, f, o = {}) { const s = this.spr(key, w, h, ax, ay, f); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.sx || 1) * (o.flip ? -1 : 1), (o.sy || 1) * (o.up ? -1 : 1)); if (o.a != null) g.globalAlpha = o.a; g.drawImage(s, -ax, -ay, w, h); if (o.after) P.on(g, this.under ? 3 : 1, 0, o.after); g.restore(); },
  glowAt(g, x, y, r, c) { const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, c + '77'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); },
  // x,y = centre of the feet
  troll(g, x, y, o = {}) {
    const fig = o.fig == null ? P.fig : o.fig, st = o.run ? [0, 1, 0, -1][Math.floor(this.time * 13) % 4] : 0, up = o.air ? o.air : 0, tint = o.tint || '', key = '@' + fig + st + (o.lid ? 'b' : '') + (o.fear ? 'f' : '') + (o.mouth || '') + up + tint + 'h' + (o.hat || ''), q = o.sq || 0;
    this.put(g, x, y, key, 60, 66, 30, 58, (t, c) => { P.as(fig, () => P.troll({ step: st, shut: o.lid, fear: o.fear, mouth: o.mouth, up, hat: o.hat })); if (tint) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = tint; c.fillRect(-30, -58, 60, 66); } },
      { flip: o.face < 0, up: o.g < 0, rot: o.rot, a: o.alpha, sx: 1 + q * .3, sy: 1 - q * .3, after: o.lid ? null : () => P.pupils(o.lx == null ? .8 : o.lx, o.ly || 0, fig) });
  },
  door(g, b, sim, card) {
    const x = b.x + 10, y = b.y + 20, up = sim.g < 0 && !isSolid(sim.tile(Math.floor(x / TS), Math.floor((y + 2) / TS))), mv = b.m === 1 || b.m === 4 || b.m === 2 || b.m === 3, t = P.TH[this.under ? 3 : 1];
    if (this.under) { this.glowAt(g, x + 2, y - 18, 46, t.door); if (!(this.trans && this.trans.k === 'up')) this.put(g, x + 2, y, 'klo', 66, 66, 34, 60, () => P.toilet()); return; }
    if (!card && !b.lock) this.glowAt(g, x, y - 12, 42, t.door); const legs = mv || b.m === 5, k = Math.floor(this.time * 15) % 2, eyes = (mv && b.m === 4) || (b.m === 1 && !card);
    this.put(g, x, up ? y - 20 : y, 'door' + (card ? 'c' : '') + (b.lock ? 'l' : '') + (legs ? k : ''), 40, 48, 20, 40, q => { if (legs) for (const m of [-1, 1]) P.line([[m * 4, -6], [m * 4 + (k ? 3 : -3) * m, 0], [m * 4 + (k ? 6 : 0), 0]], 2.6, false, q.line === q.K ? q.K : q.edge); P.ctx().translate(0, legs ? -4 : 0); P.tuer(card ? CARD : b.lock ? '#7f8aa0' : q.door, { card, lock: b.lock }); }, { up, sy: legs ? 1.05 : 1 + Math.sin(this.time * 3) * .02, rot: legs ? Math.sin(this.time * 15) * .09 : card ? Math.sin(this.time * 1.7) * .02 : 0, after: eyes ? () => { for (const s of [-3.4, 3]) { P.fill(P.ell(s, -22, 2.8, 3, 12), '#f4fff9'); P.line(P.ell(s, -22, 2.8, 3, 12), .7, true, '#0e1020'); P.fill(P.ell(s + Math.sin(this.time * 3), -22, 1.3, 1.3, 8), '#0e1020'); } } : null });
  },
  guard(g, b, sim) {
    if (b.skin === 'puppe') {                    // a doll that got up
      const t = this.time, w = b.st === 3 ? 0 : 1; this.put(g, b.x + 10, b.y + 20, 'steh' + P.fig + (w ? Math.floor(t * 12) % 2 : 2), 40, 40, 20, 32, (q, c) => { const k = w ? Math.floor(t * 12) % 2 : 2; for (const m of [-5, 5]) P.line([[m, -5], [m + (k === 2 ? m * .6 : k === (m > 0 ? 1 : 0) ? 3 : -3), 0]], 3, false, q.K); c.save(); c.translate(-10, k === 2 ? -21 : -24); this.pappe(c, q); c.restore(); }, { flip: b.dir < 0, rot: b.st === 3 ? .18 * Math.sin(t * 9) : b.st === 1 ? Math.sin(t * 30) * .12 : Math.sin(t * 24) * .06 });
      if (b.st === 1) this.text(g, '!', b.x + 12, b.y - 14, 30, 24, PINK, 'T', P.TH[1].K); return;
    }
    const x = b.x + 10, y = b.y + 20, t = this.time, dz = b.st === 3, ch = b.st === 2, sleep = dz && b.tm > 1e6, T = P.TH[this.under ? 3 : 1];
    if (!dz && !b.shy) {                         // the lamp shows exactly how far a guard can see
      let len = 0; const r = Math.floor((b.y + 10) / TS); for (let k = 0; k < 6; k++) { const c = Math.floor(x / TS) + b.dir * (k + 1); if (isSolid(sim.tile(c, r))) break; len = (k + 1) * TS; } len = Math.min(len + 10, 126);
      const gr = g.createLinearGradient(x, 0, x + b.dir * len, 0), c = ch || b.st === 1 ? '255,92,147' : '233,255,170'; gr.addColorStop(0, `rgba(${c},.75)`); gr.addColorStop(1, `rgba(${c},.12)`); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x + b.dir * 6, y - 12); g.lineTo(x + b.dir * len, y - 27); g.lineTo(x + b.dir * len, y); g.fill();
    }
    const st = dz ? 0 : [0, 1, 0, -1][Math.floor(t * (ch ? 16 : 7)) % 4], a = b.st === 1 ? 1 : 0;
    this.put(g, x, y, 'w' + st + (b.shy ? 's' : '') + (dz ? 'z' : '') + a, 48, 48, 24, 38, () => P.as(3, () => { P.wache({ shy: b.shy, shut: dz, mouth: a ? 'o' : 0 }, st, a); }), { flip: b.dir < 0, rot: dz && !sleep ? Math.sin(t * 9) * .16 : 0, after: dz ? null : () => P.pupils(.9, 0, 3) });
    if (b.st === 1) this.text(g, '!', x + 2, y - 38 - Math.sin(b.tm / 42 * 3.1) * 6, 30, 26, PINK, 'T', T.K);
    if (sleep) { this.text(g, 'z', x + 12 + Math.sin(t * 2) * 2, y - 30 - (t * 8 % 12), 20, 14, T.eye, 'T', T.K); this.text(g, 'Z', x + 18, y - 40 - (t * 8 % 12), 20, 18, T.eye, 'T', T.K); }
    else if (dz) for (let i = 0; i < 3; i++) { const q = t * 5 + i * 2.1; this.text(g, '*', x + Math.cos(q) * 12, y - 31 + Math.sin(q) * 3, 20, 20, T.hint, 'T', T.K); }
  },
  text(g, s, x, y, max, size, col = '#f4fff9', f = 'T', out) { g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${f},system-ui,sans-serif`; const m = g.measureText(s).width; if (m > max) g.font = `${size * max / m}px ${f},system-ui,sans-serif`; if (out) { g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = out; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); g.restore(); },
  // inked slab: light face, black shadow on the right and below
  slab(w, h, c, o = {}) { const K = P.use(P.ctx(), P.D).K, p = P.wob(P.rect(0, 0, w, h), .6, true, 14); P.fill(p, c); P.clip(p, () => { if (P.D === 1 || o.dark) { const s = Math.min(9, h * .3); P.fill(P.wob([[-3, h - s], [w - s * 1.2, h - s * .7], [w - s, -3], [w + 4, -3], [w + 4, h + 4], [-3, h + 4]], .7), K); } if (o.saw) for (let i = 0; i < w; i += 8) P.brush([[i, 1], [i + 4, h * .5], [i + 8, 1]], .9, false, K); }); P.brush(p, 2.4, true, K); P.brush([[1, 0], [w - 1, 0]], 2.6, false, P.TH[P.D].edge); },
  eyes(g, x, y, r, lx, ly, lid = 0) { for (const s of [-1, 1]) { const e = x + s * r * 1.05, q = s < 0 ? r : r * .86; P.fill(P.ell(e, y, q, q * 1.08, 16), '#f4fff9'); P.line(P.ell(e, y, q, q * 1.08, 16), Math.max(.8, r * .14), true, '#0e1020'); P.fill(P.ell(e + lx * q * .45, y + ly * q * .45, q * .45, q * .45, 10), '#0e1020'); if (lid) P.line([[e - q * 1.2, y - q * (1.1 - lid) + (s < 0 ? -1 : 1) * r * .3], [e + q * 1.2, y - q * (1.1 - lid) + (s < 0 ? 1 : -1) * r * .3]], r * .55, false, '#0e1020'); } },
  body(g, b, sim) {
    const t = this.time, cx = b.x + b.w / 2, cy = b.y + b.h / 2, pr = b.skin === 'button' && sim.level.dolls ? +sim.pressed([b.x / TS, b.y / TS, 1, 1]) : this.press[b.id] || 0, un = this.under, T = P.TH[un ? 3 : 1], look = Math.sign(sim.x + 7 - cx) * .7; P.use(g, un ? 3 : 1);
    if (b.k === 'door') return this.door(g, b, sim, b.skin === 'card');
    if (b.k === 'fake') { if (b.skin === 'lure') P.line([[cx, b.y - 12], [cx + 9, b.y - 36], [cx + 22, b.y - 52], [cx + 40, b.y - 50]], 1.6, false, T.eye); return this.door(g, b, sim, b.skin === 'card'); }
    if (b.k === 'guard') return this.guard(g, b, sim);
    if (b.k === 'saw' && b.skin === 'boss') {
      const fall = b.m === 5; this.put(g, cx, b.y + b.h + Math.sin(t * 6) * 1.5, 'boss' + (fall ? 1 : 0), 130, 130, 65, 116, q => {
        for (const s of [-1, 1]) { const h = P.smooth([[s * 16, -70], [s * 34, -80], [s * 40, -104], [s * 50, -78], [s * 34, -54]], 5); P.fill(h, q.eye); P.line(h, 2.2, true, q.K); }
        const p = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 38 + (i % 2) * 6; p.push([Math.cos(a) * r, -40 + Math.sin(a) * r]); } P.fill(p, q.K); P.brush(p, 2.4, true, q.edge); for (let i = 0; i < 26; i++) { const a = rr(2.2, 4.6), r = rr(16, 34); P.brush([[Math.cos(a) * r, -40 + Math.sin(a) * r], [Math.cos(a) * r - 4, -34 + Math.sin(a) * r]], 1.6, false, '#56608e'); }
        const m = fall ? P.ell(-4, -20, 9, 11, 16) : P.smooth([[-28, -28], [-4, -22], [20, -28], [14, -10], [-4, -6], [-22, -10]], 5); P.fill(m, PINK); if (!fall) for (let i = -2; i < 3; i++) P.fill([[-9 + i * 9, -27], [-4 + i * 9, -13], [1 + i * 9, -27]], q.eye); });
      this.eyes(g, cx - 4, b.y + b.h - 52, fall ? 12 : 10, sim.x < b.x ? -.8 : .8, fall ? 1 : .3, fall ? 0 : .45); return;
    }
    if (b.k === 'saw') {
      if (!sim.frz && !(b.shy && !sim.moving)) this.spin = t * 9; if (un) this.glowAt(g, cx, cy, 26, PINK);
      this.put(g, cx, cy, '@saw', 40, 40, 20, 20, q => { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; p.push([Math.cos(a) * 15, Math.sin(a) * 15], [Math.cos(a + .42) * 9.4, Math.sin(a + .42) * 9.4]); } if (P.D === 1) P.line(p, 3.4, true, q.K); P.fill(p, q.eye); P.line(p, 1.3, true, q.K); P.brush(P.ell(0, 0, 7.6, 7.6, 18).slice(2, 9), 1.6, false, q.K); P.fill(P.ell(0, 0, 5.4, 5.4, 14), PINK); P.line(P.ell(0, 0, 5.4, 5.4, 14), 1.2, true, q.K); }, { rot: (this.spin || 0) * (b.bx < b.x ? -1 : 1) });
      if (b.shy) this.eyes(g, cx, cy, 3.4, Math.sign(sim.x - b.x), 0, sim.moving ? 0 : .5); return;
    }
    const at = (key, f, m = 12) => this.put(g, b.x, b.y, key + b.w + 'x' + b.h, b.w + m * 2, b.h + m * 2, m, m, f);
    if (b.k === 'spike') {
      if (b.skin === 'wall') { at('wall', q => { this.slab(b.w, b.h, '#6f63d6'); for (let y = 0; y < b.h - 5; y += TS) this.spike(P.ctx(), b.w - 3, y, 1, 1); }, 24); this.eyes(g, cx - 2, b.y + 50, 9, 1, .3, .35); }
      else at('press', q => { this.slab(b.w, b.h, '#8fa0cc'); for (let y = 8; y < b.h - 20; y += 16) P.fill([[2, y + 8], [b.w - 2, y], [b.w - 2, y + 6], [2, y + 14]], q.K); for (let k = 0; k < b.w / TS; k++) this.spike(P.ctx(), k * TS, b.h - 12, 2, 1); }, 24); return;
    }
    if (b.k === 'block') {
      const s = b.skin;
      if (s === 'crusher') { if (b.m === 0 && b.y < 120) P.line([[cx, 0], [cx, b.y]], 2.4, false, T.K); at('crush', q => { this.slab(b.w, b.h, STONE); P.brush([[b.w * .24, b.h * .74], [b.w * .5, b.h * .68], [b.w * .74, b.h * .75]], 2.6, false, q.K); }); this.eyes(g, cx - 1, cy - 4, Math.min(b.w, b.h) * .13, look, b.m === 5 ? 1 : .8, b.m === 5 ? .5 : .25); }
      else if (s === 'lift') { P.line([[b.x + 4, 0], [b.x + 4, b.y]], 1.6, false, T.K); P.line([[b.x + b.w - 4, 0], [b.x + b.w - 4, b.y]], 1.6, false, T.K); at('lift', q => { this.slab(b.w, b.h, '#22b8a6'); const w = b.w / 2; for (const [m, d] of [[-7, 1], [7, -1]]) P.fill([[w + m - 4, b.h / 2 + d * 2], [w + m, b.h / 2 - d * 4], [w + m + 4, b.h / 2 + d * 2]], q.K); }); }
      else if (s === 'bullet') { at('bullet', q => { const p = P.smooth([[b.w, 0], [b.w, 0], [14, 0], [2, b.h * .3], [2, b.h * .7], [14, b.h], [b.w, b.h], [b.w, b.h]], 4); P.fill(p, q.K); P.brush(p, 2.4, true, q.edge); P.fill(P.rect(b.w - 8, 1, 4, b.h - 2), PINK); }); this.eyes(g, b.x + 14, cy - 1, 4.8, -.9, 0, .4); const q = 6 + Math.sin(t * 40) * 4; P.fill([[b.x + b.w, b.y + 4], [b.x + b.w + q, cy], [b.x + b.w, b.y + b.h - 4]], T.hint); }
      else if (s === 'letter' || s === 'panel' || s === 'hp') { at(s + b.txt, q => { this.slab(b.w, b.h, s === 'letter' ? T.hint : s === 'panel' ? T.box : q.K); if (s === 'hp') P.fill(P.rect(3, 3, b.w - 6, b.h - 6), PINK); this.text(P.ctx(), b.txt, b.w / 2 - (s === 'letter' ? 2 : 0), b.h / 2 + 1, b.w - 14, s === 'letter' ? 34 : s === 'panel' ? 36 : 14, q.K); }); }
      else at('plank', () => this.slab(b.w, b.h, CARD, { saw: 1 }));
      return;
    }
    // decoration
    if (b.skin === 'button') { const d = pr ? 5 : 0; this.put(g, b.x, b.y, 'knopf' + d, 40, 36, 10, 8, q => { const c = P.smooth([[1, 15], [2, 5 + d], [6, 2 + d], [14, 2 + d], [18, 5 + d], [19, 15]], 4); P.fill(c, PINK); P.line(c, 1.8, true, q.K); P.brush([[5, 6 + d], [10, 4.4 + d]], 1.8, false, q.eye); const p = P.rect(-3, 14, 26, 6); P.fill(p, STONE); P.line(p, 1.8, true, q.K); }); }
    else if (b.skin === 'spring') { const h = 8 + pr * 26, z = []; for (let i = 0; i <= 6; i++) z.push([b.x + (i % 2 ? 16 : 4), b.y + 20 - h * i / 6]); P.line(z, 4.4, false, T.K); P.line(z, 1.8, false, T.eye); const p = P.rect(b.x - 2, b.y + 14 - h, 24, 6); P.fill(p, PINK); P.line(p, 1.8, true, T.K); }
    else if (b.skin === 'arrow') { const l = b.txt === '←' ? -1 : 1; this.put(g, cx, cy, 'pfeil' + l, 64, 60, 32, 30, q => { P.fill(P.rect(-2.5, 2, 5, 22), q.K); const p = P.wob([[-20, -13], [10, -13], [24, -2], [10, 9], [-20, 9]].map(e => [e[0] * l, e[1]]), .6, true, 12); P.fill(p.map(e => [e[0] + 3, e[1] + 4]), q.K); P.fill(p, q.box); P.brush(p, 2.4, true, q.K); P.brush([[-12 * l, -2], [8 * l, -2]], 4.4, false, q.K); P.fill([[4 * l, -8], [16 * l, -2], [4 * l, 4]], q.K); }, { rot: b.id === 'p3' ? Math.sin(t * 11) * .16 : 0 }); }
    else if (b.skin === 'clock') { this.put(g, cx, cy, 'uhr', 64, 64, 32, 32, q => { const p = P.wob(P.ell(0, 0, 23, 23, 30), .5); P.fill(p.map(e => [e[0] + 4, e[1] + 5]), q.K); P.fill(p, q.eye); P.brush(p, 3.2, true, q.K); for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; P.line([[Math.cos(a) * 17, Math.sin(a) * 17], [Math.cos(a) * 20, Math.sin(a) * 20]], 1.4, false, q.K); } }); this.text(g, b.txt, cx, cy + 1, 30, 30, b.txt === '0' ? '#0f8a78' : '#0e1020'); }
    else if (b.skin === 'twin') this.troll(g, cx, b.y + 20, { tint: 'rgba(122,79,208,.45)', face: -sim.face, run: Math.abs(sim.vx) > 20 ? 1 : 0 });
    else if (b.skin === 'besen') {               // Horst, sweeping out of habit
      const mv = Math.abs(b.dx) > .001, f = b.dx < 0 ? -1 : b.dx > 0 ? 1 : b.face || 1, k = mv ? [0, 1, 0, -1][Math.floor(t * 9) % 4] : 0, w = mv ? Math.sin(t * 14) * 5 : 0; b.face = f;
      this.put(g, cx, b.y + b.h, 'horst' + k, 48, 48, 24, 38, () => P.as(3, () => P.wache({}, k, 0)), { flip: f < 0, after: () => P.pupils(.6, .5, 3) });
      const X = cx + f * (15 + w), Y = b.y + b.h; P.line([[cx + f * 6, Y - 20], [X, Y - 4]], 4, false, T.K); P.line([[cx + f * 6, Y - 20], [X, Y - 4]], 1.8, false, '#8fa0cc'); const p = [[X - 4, Y - 7], [X + 4, Y - 7], [X + 8 * f + 2, Y], [X - 6, Y]]; P.fill(p, '#ff86b4'); P.line(p, 1.4, true, T.K);
    }
    else if (b.skin === 'line') { g.strokeStyle = T.hint; g.lineWidth = 3; g.setLineDash([9, 8]); g.lineDashOffset = -t * 20; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x, b.y + b.h); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; this.text(g, '⇄', b.x, b.y - 14, 40, 26, T.hint, 'system-ui', T.K); }
    else if (b.skin === 'pause') this.put(g, b.x, b.y, 'pz' + (pr ? 1 : 0), 32, 32, 6, 6, q => { const p = P.wob(P.rect(0, 0, 20, 20), .5); P.fill(p, pr ? q.hint : q.eye); P.brush(p, 2.4, true, q.K); P.fill(P.rect(5, 4, 3.6, 12), q.K); P.fill(P.rect(11.4, 4, 3.6, 12), q.K); });
    else if (b.skin === 'door') this.door(g, b, sim);
  },
  puff(x, y, n, col, sp = 60, up = 0, size = 3, life = .5) { if (this.still) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.4 + Math.random() * .8); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: size * (.5 + Math.random() * .6), c: Array.isArray(col) ? col[i % col.length] : col, l: life * (.6 + Math.random() * .7), t: 0, g: up ? 420 : 0 }); } if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260); },
  confetti() { for (let i = 0; i < 60; i++) this.parts.push({ x: Math.random() * W, y: -10 - Math.random() * 90, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 110, r: 3, c: ['#c9ff3f', PINK, '#2fd6ff', '#f4fff9', '#8f7bff'][i % 5], l: 3, t: 0, g: 0 }); },
  // board on a pole; an arrow at the start or end of the text cuts the board to a point
  sign(g, q, s, txt) {
    const L = /^←/.test(txt), A = /→$/.test(txt), word = txt.replace(/^← ?| ?→$/g, ''), z = 13.5; g.font = z + 'px H,system-ui,sans-serif'; const w = g.measureText(word).width + 16, l = L ? 15 : 0, r = A ? 15 : 0, X = Math.max(w / 2 + l + 3, Math.min(W - w / 2 - r - 3, q.at[0] * TS + 10)), Y = q.at[1] * TS + 10, ww = w + l + r;
    if (q.post) { const c = X / TS | 0; let k = Math.max(0, Math.ceil(q.at[1])); while (k < 24 && (!isSolid(s.tile(c, k)) || s.tile(c, k) === 'P')) k++; P.use(g, 1, 88); P.brush([[X, Y - 14], [X + 1, k * TS + 1]], 6, false, '#0e1020'); P.brush([[X - 1, Y + 10], [X, k * TS - 3]], 1.6, false, P.TH[1].edge); }
    this.put(g, X - w / 2 - l, Y - 11, '@s' + txt, ww + 16, 38, 6, 6, t => { const p = P.wob([[l, 0], [l + w, 0], ...(A ? [[ww, 11]] : []), [l + w, 22], [l, 22], ...(L ? [[0, 11]] : [])], .5, true, 16); P.fill(p.map(e => [e[0] + 3, e[1] + 4]), t.K); P.fill(p, t.box); P.brush(p, 2.2, true, t.K); this.text(P.ctx(), word, l + w / 2, 11.5, w, z, t.K, 'H'); });
  },
  // ---- below: scratching free ----
  scratchAt(x, y, n, r) { if (!this.lv || !this.lv.mask) return; const m = this.lv.mask.getContext('2d'); m.lineCap = 'round'; m.strokeStyle = '#fff'; const an = Math.sin(x * .013) * 1.2 - .7; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, d = an + (Math.random() - .5) * .7, l = 7 + Math.random() * 15, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; m.lineWidth = 2 + Math.random() * 4.5; m.beginPath(); m.moveTo(px - Math.cos(d) * l, py - Math.sin(d) * l); m.lineTo(px + Math.cos(d) * l, py + Math.sin(d) * l); m.stroke(); } },
  // returns true when something new was scratched
  follow(s) { const x = s.x + PW / 2, y = s.y + PH / 2; if (!this.trail) { this.trail = [x, y]; this.scratchAt(x, y, 40, 46); return true; } const [a, b] = this.trail, d = Math.hypot(x - a, y - b); if (d < 5) return false; const k = Math.min(12, Math.ceil(d / 5)); for (let i = 1; i <= k; i++) this.scratchAt(a + (x - a) * i / k, b + (y - b) * i / k, 6, 54); this.trail = [x, y]; return true; },
  spotTally() { return this.lv.level.strich || [84, 99]; },
  strokeAt(i) { const [X, Y] = this.spotTally(), q = Math.floor(i / 5), k = i % 5, x = X + q * 26, w = Math.sin(i * 12.9) * 1.6; return k === 4 ? [[x - 4, Y + 8 + w], [x + 21, Y - 8 - w]] : [[x + k * 5 + w * .5, Y - 9 + w], [x + k * 5 - w * .5, Y + 9 - w]]; },
  addStroke() { this.tally++; this.cut = this.time + .28; const [a] = this.strokeAt(Math.min(MAX, OLD + this.tally) - 1); this.scratchAt(a[0], a[1] + 8, 26, 22); },
  drawTally(g, t) {
    const n = Math.min(MAX, OLD + this.tally), fresh = this.time - this.cut; for (let i = 0; i < n; i++) { let [a, b] = this.strokeAt(i), hot = i === OLD + this.tally - 1 && fresh < 1.2; if (hot) { const k = cl(fresh / .16); if (k <= 0) continue; b = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; this.glowAt(g, a[0], a[1] + 8, 24, t.hint); } P.line([a, b], 2.2, false, hot ? t.hint : t.eye); }
    if (OLD + this.tally > MAX) { const [x, y] = this.spotTally(); P.text('usw.', x + 105, y + 8, 17, t.eye); }
  },
  horst(g, s, t) {
    const h = this.lv.level.horst; if (!h) return; const x = h[0] * TS, y = h[1] * TS, dx = s.x + 7 - x, dy = s.y + 9 - (y - 26); if (this.met) this.put(g, x, y - 1, 'horst', 70, 52, 35, 46, () => P.horst());
    if (this.time % 4.1 < .14) return; const ex = Math.max(-1, Math.min(1, dx / 70)), ey = Math.max(-1, Math.min(1, dy / 70)); for (const m of [-4, 5]) { P.fill(P.ell(x + m, y - 26.5, this.met ? 3.2 : 4.4, this.met ? 3.2 : 4.4, 14), t.eye); P.fill(P.ell(x + m + ex * 1.7, y - 26.5 + ey * 1.7, 1.6, 1.6, 8), t.K); }
  },
  // ---- main picture. v: {sim, a (interpolation 0..1), ghost, title, signs, deaths, edit, over, hide (no player)} ----
  draw(v, dt) {
    const g = this.g, s = v.sim, d = this.d; this.time += dt; if (s.level !== this.lv.level) this.stage(s.level, this.world, s); this.sim = s; const un = this.under;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = un ? '#07070d' : '#0e1020'; g.fillRect(0, 0, this.vw, this.vh);
    this.shake = Math.max(0, this.shake - dt * 28); const sh = this.still ? 0 : this.shake;
    g.save(); g.translate(this.ox, this.oy); g.scale(this.s, this.s); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
    if (this.trans) this.drawTrans(g, this.trans, dt); else this.scene(g, v, dt);
    for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.t += dt; if (p.t > p.l) { this.parts.splice(i, 1); continue; } p.vy += p.g * dt; const x = p.x, y = p.y; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - (p.t / p.l) ** 2; P.line([[x - p.vx * .035, y - p.vy * .035], [p.x, p.y]], p.r, false, p.c); g.globalAlpha = 1; }
    if (this.bang) this.drawWord(g, this.bang, dt);
    if (!this.trans && s.ctl < 0) { g.strokeStyle = PINK; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8); }
    if (this.flash > 0) { this.flash -= dt * 4; g.fillStyle = `rgba(244,255,249,${Math.max(0, this.flash) * .5})`; g.fillRect(0, 0, W, H); }
    if (v.over) v.over(g);
    this.iris += (this.irisTo - this.iris) * Math.min(1, dt * 8); if (Math.abs(this.iris - this.irisTo) < .004) this.iris = this.irisTo;
    if (this.iris > 0) { const [x, y] = this.irisAt; g.fillStyle = un ? '#07070d' : '#0e1020'; g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.arc(x, y, Math.max(0, (1 - this.iris) * 560), 0, 7, true); g.fill(); }
    g.restore(); if (!this.frames) this.frames = [1, 3].map(k => this.bakeFrame(k)); g.drawImage(this.frames[un ? 1 : 0], -6, -6, W + 12, H + 12); g.restore();
  },
  bakeFrame(k) { const Q = this.Q, c = mkc((W + 12) * Q, (H + 12) * Q), x = c.getContext('2d'); x.scale(Q, Q); x.translate(6, 6); P.on(x, k, 17, t => { const p = P.wob(P.rect(1, 1, W - 2, H - 2), .9, true, 18); x.fillStyle = t.K; x.beginPath(); x.rect(-6, -6, W + 12, H + 12); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill('evenodd'); P.brush(p, k === 1 ? 2.6 : 4, true, k === 1 ? '#d3efe2' : t.line); }); return c; },
  scene(g, v, dt) {
    const s = v.sim, un = this.under, l = this.lv, t = this.time, T = this.pen(g, 7), lerp = (p, q) => p == null || Math.abs(q - p) > 40 ? q : p + (q - p) * v.a; if (this.dirty || this.stale(s.tiles)) { this.mkLayer(s, v.edit); this.pen(g, 7); }
    if (un) this.lit(g, s, v, T);
    else {
      g.drawImage(this.back, 0, 0, W, H); if (this.gast) this.drawGast(g, dt);
      if (this.snow) { g.fillStyle = 'rgba(244,255,249,.8)'; for (let i = 0; i < 34; i++) { const k = rnd(i), y = (k * H + t * (18 + k * 26)) % H; g.beginPath(); g.arc((rnd(i + .5) * W + Math.sin(t * .8 + i) * 14 + W) % W, y, 1 + k * 1.6, 0, 7); g.fill(); } }
      if (v.title) this.drawTitle(g, t);
    }
    for (const q of v.signs || []) this.sign(g, q, s, v.deaths >= 5 && q.alt || q.t);
    const vis = s.bodies.filter(b => !b.gone), real = vis.map(b => { const x = b.x, y = b.y; b.x = lerp(b.px, x); b.y = lerp(b.py, y); return [b, x, y]; });
    for (const b of vis) if (b.k === 'deco' && b.skin !== 'besen') this.body(g, b, s);
    if (!un) g.drawImage(l.layer, 0, 0, W, H); this.dynTiles(g, s, t); this.pen(g);
    for (const m of this.marks) { P.line([[m[0] - 4, m[1] - 4], [m[0] + 4, m[1] + 4]], 2.4, false, PINK); P.line([[m[0] + 4, m[1] - 4], [m[0] - 4, m[1] + 4]], 2.4, false, PINK); }
    for (const b of vis) if (b.k === 'block' || b.k === 'spike') this.body(g, b, s);
    for (const b of vis) if (b.k !== 'block' && b.k !== 'spike' && (b.k !== 'deco' || b.skin === 'besen')) this.body(g, b, s);
    if (v.ghost && !v.ghost.dead && !v.ghost.won) this.troll(g, v.ghost.x + PW / 2, v.ghost.g > 0 ? v.ghost.y + PH : v.ghost.y, { alpha: .34, tint: 'rgba(244,255,249,.7)', face: v.ghost.face, g: v.ghost.g, run: Math.abs(v.ghost.vx) > 20 && v.ghost.ground ? 1 : 0 });
    if (v.horst) this.guard(g, v.horst, s);
    for (const f of v.film || []) if (!f.s.dead && !f.s.won) this.troll(g, f.s.x + PW / 2, f.s.g > 0 ? f.s.y + PH : f.s.y, { alpha: .72, face: f.s.face, g: f.s.g, hat: this.hat, run: Math.abs(f.s.vx) > 20 && f.s.ground ? 1 : 0, air: f.s.ground ? 0 : 1 });
    for (const b of vis) if (b.hang) { g.setLineDash([5, 7]); P.line([[b.x + b.w / 2, b.y + b.h + 4], [b.x + b.w / 2, H]], 2.4, false, PINK); g.setLineDash([]); }
    if (!s.dead && !v.edit && !v.hide) this.player(g, s, lerp, dt);
    if (this.dark > .01 || this.darkTo) { this.dark += (this.darkTo - this.dark) * Math.min(1, dt * 5); this.night(g, s, vis); }
    for (const r of real) { r[0].x = r[1]; r[0].y = r[2]; }
  },
  lit(g, s, v, t) {
    const l = this.lv, q = l.tmp.getContext('2d'), px = s.x + PW / 2, py = s.y + 9; g.fillStyle = t.K; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = .1; g.drawImage(l.art, 0, 0, W, H); g.restore();
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.drawImage(l.mask, 0, 0, W, H); if (!s.dead && !v.hide) { const r = q.createRadialGradient(px, py, 12, px, py, 50); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(px - 50, py - 50, 100, 100); }
    q.globalCompositeOperation = 'source-in'; q.drawImage(l.art, 0, 0, W, H); g.drawImage(l.tmp, 0, 0, W, H); g.drawImage(l.glow, 0, 0, W, H); this.pen(g, 7); this.drawTally(g, t); this.horst(g, s, t);
  },
  // cardboard version of the current figure, exactly one tile big, crosses for eyes
  pappe(c, q, k = 0) {
    const p = P.rect(0, 0, 20, 20); P.fill(p, '#dfe9ee'); c.save(); c.beginPath(); c.rect(.8, .8, 18.4, 18.4); c.clip(); c.translate(10, 21); c.scale(.86, .86); P.troll({ shut: 1 }); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .4; c.fillStyle = '#dfe9ee'; c.fillRect(-30, -50, 60, 60); c.restore();
    for (const e of [6.6, 13]) { P.line([[e - 2, 5.4], [e + 2, 9.4]], 3, false, '#f4fff9'); P.line([[e + 2, 5.4], [e - 2, 9.4]], 3, false, '#f4fff9'); P.line([[e - 2, 5.4], [e + 2, 9.4]], 1.5, false, q.K); P.line([[e + 2, 5.4], [e - 2, 9.4]], 1.5, false, q.K); }
    P.line(p, 1.8, true, q.K); P.line([[.6, .4], [19.4, .4]], 2.6, false, '#f4fff9'); if (k) { c.save(); c.translate(k === 1 ? 15 : 5, 16); c.rotate(k === 1 ? -.5 : .4); P.fill(P.rect(-5, -1.6, 10, 3.2), '#ff86b4'); P.line(P.rect(-5, -1.6, 10, 3.2), .8, true, q.K); c.restore(); }
  },
  // the last picture of world 7: Horst's room, everybody on the shelf, one chair free
  zimmer(c) {
    const z = 3, g = c.getContext('2d'); c.width = 320 * z; c.height = 132 * z; g.scale(z, z); P.world(6); const f = P.fig, u = this.under; this.under = false; const t = P.use(g, 1, 77); P.fill(P.rect(0, 0, 320, 132), t.sky);
    for (let r = 0; r < 3; r++) { const y = 36 + r * 32; P.fill(P.rect(-2, y, 206, 6), t.mid); P.brush([[0, y], [204, y]], 1.8, false, t.edge); for (let i = 0; i < 8; i++) { if (r === 2 && i === 7) continue; g.save(); g.translate(7 + i * 24.5, y - 20.4); P.fig = (i * 5 + r * 3) % 3; this.pappe(g, t, r === 1 && i === 4 ? 1 : 0); g.restore(); } }
    P.fig = f; P.use(g, 1, 78); P.fill(P.rect(-2, 121, 324, 14), t.K); P.brush([[0, 121], [320, 121]], 3, false, t.edge);
    const box = (a, b, w, h, k) => { const p = P.wob(P.rect(a, b, w, h), .5); P.fill(p, k); P.brush(p, 1.8, true, t.K); }, stuhl = (x, d) => { box(x, 100, 20, 5, t.acc); box(d > 0 ? x : x + 16, 78, 4, 24, t.acc); for (const m of [2, 15]) box(x + m, 105, 3.6, 16, t.acc); };
    stuhl(208, 1); stuhl(288, -1); box(238, 92, 42, 5, t.moon); box(257, 97, 4, 24, t.moon); box(249, 78, 20, 14, '#ff86b4'); P.text('KEKSE', 259, 88, 7, t.K, 'H,system-ui', 'center');
    g.save(); g.translate(219, 101); g.scale(1.25, 1.25); P.as(3, () => { P.wache({}, 0, 0); P.pupils(.9, .1, 3); }); g.restore(); this.under = u; P.world(this.world); P.use(this.g, u ? 3 : 1);
  },
  dynTiles(g, s, t) {
    const T = this.pen(g);
    for (let i = 0; i < s.tiles.length; i++) {
      const ch = s.tiles[i]; if (ch === '.' || ch === '#' || ch === '^' || ch === 'x') continue; const x = i % COLS, y = i / COLS | 0, X = x * TS, Y = y * TS;
      if (ch === '~') { const c = s.crumb.find(k => k[0] === i), j = c ? (Math.random() - .5) * 2.4 : 0; this.put(g, X + j, Y, 'br' + i % 3, 30, 28, 5, 5, q => { const p = P.wob([[.6, 0], [19.4, 0], [18.6, 13 + rr(0, 4)], [13, 12], [9, 17], [4, 13], [1, 15]], .6, true, 9); P.fill(p, '#8fa0cc'); P.line(p, 1.6, true, q.K); P.brush([[1, 0], [19, 0]], 3, false, q.edge); P.line([[5, 1], [8, 6], [5, 11]], 1.2, false, q.K); P.line([[14, 1], [12, 5], [15, 9]], 1.2, false, q.K); }); }
      else if (ch === 'u') { const p = s.pend.find(k => k[1][1] === 'arm' && k[1][2] === i), k = p ? 1 - (p[0] - s.t) / 26 : 1, d = this.dirOf(s, x, y); this.spike(g, X, Y + (d ? 0 : (1 - k) * 12), d, .3 + .7 * k); }
      else if (ch === 'o') { if (this.ghosted[i]) { g.fillStyle = 'rgba(244,255,249,.3)'; g.fillRect(X, Y, TS, TS); g.strokeStyle = 'rgba(244,255,249,.7)'; g.lineWidth = 1.2; g.strokeRect(X + .5, Y + .5, TS - 1, TS - 1); } const k = (t * .5 + rnd(i)) % 1; g.fillStyle = `rgba(244,255,249,${.95 * Math.sin(k * 3.14)})`; g.beginPath(); g.arc(X + 3 + rnd(i + (t * .5 + rnd(i) | 0)) * 14, Y - 1 - k * 8, 1.8, 0, 7); g.fill(); }
      else if (ch === 'P') { const d = (s.dolls || []).find(q => q[0] === x && q[1] === y), z = d && (d[2] === '^' || d[2] === 'u') ? 1 : 0, k = i % 3;   // whoever fell here: a solid box of cardboard with the figure on it
        this.put(g, X, Y, 'puppe' + P.fig + z + k, 36, 34, 8, 8, (q, c) => { if (z) for (const m of [-1.5, 17.5]) { const e = [[m, 20], [m + 2, 11], [m + 4, 20]]; P.fill(e, '#f4fff9'); P.line(e, 1.2, true, q.K); } this.pappe(c, q, k); }); }
      else if (ch === 'T') this.put(g, X, Y, 'tramp', 30, 30, 5, 5, q => { const z = []; for (let k = 0; k < 5; k++) z.push([4 + (k % 2) * 12, 16 - k * 3]); P.line(z, 4, false, q.K); P.line(z, 1.7, false, q.eye); P.fill(P.rect(0, 15, 20, 5), q.K); const p = P.smooth([[-1, 0], [21, 0], [21, 5.6], [-1, 5.6]], 3); P.fill(p, PINK); P.line(p, 1.6, true, q.K); });
      else if (ch === '(' || ch === ')') { g.fillStyle = T.K; g.fillRect(X - .3, Y, TS + .6, TS); const m = ch === ')' ? 1 : -1, o = ((t * 40 * m) % 20 + 20) % 20; g.save(); g.beginPath(); g.rect(X, Y, TS, 12); g.clip(); g.fillStyle = '#56608e'; g.fillRect(X, Y, TS, 11); g.fillStyle = T.hint; for (const k of [-20, 0, 20]) { const q = X + o + k; g.beginPath(); g.moveTo(q + 6 - 4 * m, Y + 2); g.lineTo(q + 6 + 4 * m, Y + 6); g.lineTo(q + 6 - 4 * m, Y + 10); g.lineTo(q + 10 - 4 * m, Y + 10); g.lineTo(q + 10 + 4 * m, Y + 6); g.lineTo(q + 10 - 4 * m, Y + 2); g.fill(); } g.restore(); P.line([[X, Y], [X + TS, Y]], 2.4, false, T.edge); }
      else if (ch === 'K') { const yy = Y + 10 + Math.sin(t * 3 + x) * 2.5; if (s.level.under || s.level.unten) { this.glowAt(g, X + 10, yy, 18, T.sock); this.put(g, X + 10, yy, 'sock', 40, 40, 16, 20, q => P.sock(q.sock), { rot: Math.sin(t * 2) * .15, flip: !s.level.under }); } else this.put(g, X + 10, yy, 'keks', 30, 30, 15, 15, () => { P.ctx().scale(1.25, 1.25); P.keks(); }, { rot: Math.sin(t * 2) * .16 }); }
    }
  },
  player(g, s, lerp, dt) {
    const x = lerp(s.px, s.x) + PW / 2, y = lerp(s.py, s.y) + (s.g > 0 ? PH : 0); this.squash *= Math.exp(-dt * 13); let sq = this.squash; if (!s.ground) sq -= Math.min(.32, Math.abs(s.vy) / 1300);
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3;
    let lx = .8, ly = 0, best = 90 * 90;         // eyes follow the nearest danger
    const look = (a, b) => { const dx = a - x, dy = b - (y - 9 * s.g), q = dx * dx + dy * dy; if (q < best) { best = q; const l = Math.sqrt(q) || 1; lx = dx / l * s.face; ly = dy / l * s.g; } };
    for (const b of s.bodies) if (!b.gone && b.k !== 'deco' && (b.k !== 'block' || b.m === 5)) look(b.x + b.w / 2, b.y + b.h / 2); if (s.idle > 420) { lx = 0; ly = -.2; }
    const run = s.ground && Math.abs(s.vx) > 25, v = s.vy * s.g, o = { sq, face: s.face, run, g: s.g, lx, ly, lid: this.blink < 0 ? 1 : 0, fear: !s.ground && v > 260, air: s.ground ? 0 : v > 0 ? -1 : 1, mouth: s.won ? 'tongue' : s.ground ? '' : 'o', hat: this.hat };
    if (this.spirit) { o.tint = 'rgba(244,255,249,.65)'; o.alpha = .75; } if (this.spur && run && !this.still && Math.random() < dt * 14) this.spurAt(x, y, s.g);
    this.troll(g, x, y + (this.spirit ? Math.sin(this.time * 4) * 1.5 - 2 : 0), o); this.at = [x, y];
  },
  spurAt(x, y, up) { const k = this.spur, c = k === 'klecks' ? NEON : k === 'glut' ? [PINK, '#ff9ac0'] : ['#f4fff9']; this.puff(x, y - 2 * up, 1, c[Math.random() * c.length | 0], 30, 10, k === 'klecks' ? 6 : 3, .7); },
  night(g, s, vis) {
    const c = this.nc || (this.nc = mkc(W, H)), n = c.getContext('2d'); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, W, H); n.fillStyle = `rgba(8,9,20,${.95 * this.dark})`; n.fillRect(0, 0, W, H); n.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const q = n.createRadialGradient(x, y, r * .35, x, y, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = q; n.fillRect(x - r, y - r, r * 2, r * 2); };
    hole(s.x + 7, s.y + 9, 78); for (const b of vis) { if (b.skin === 'lure') hole(b.x + 10, b.y + 4, 46); if (b.k === 'guard') { hole(b.x + 10 + b.dir * 12, b.y + 8, 34); hole(b.x + 10 + b.dir * 60, b.y + 8, 56); } } g.drawImage(c, 0, 0);
  },
  // ---- passers-by in the background: rare, harmless, never announced ----
  drawGast(g, dt) {
    const q = this.gast; q.t += dt; const k = q.t; if (k < 0) return;
    if (q.k === 'klo') { const u = k / 5; if (u > 1) return void (this.gast = null); this.rocket(g, -40 + u * 440, 250 - Math.sin(u * 3) * 130, .9 - u * .5, 3, .8); }
    else if (q.k === 'ente') { const u = k / 14; if (u > 1) return void (this.gast = null); this.put(g, 390 - u * 420, 150 + Math.sin(k * 1.3) * 12, 'gente', 70, 90, 36, 60, t => { P.line([[2, -14], [4, -34]], 1, false, t.K); const b = P.smooth([[-8, -44], [4, -56], [16, -44], [5, -32]], 5); P.fill(b, PINK); P.line(b, 1.6, true, t.K); P.ente(2); }, { rot: Math.sin(k * 1.3) * .1 }); }
    else { if (k > 6) return void (this.gast = null); const o = Math.min(1, k * 3, (6 - k) * 3) * (k % 2.6 < .12 ? .1 : 1); for (const m of [-24, 24]) { const e = P.ell(q.x + m, 170, 17, 20 * o, 20); P.fill(e, '#f4fff9'); P.line(e, 2.4, true, '#0e1020'); if (o > .4) P.fill(P.ell(q.x + m + Math.max(-1, Math.min(1, (this.sim.x - q.x) / 90)) * 8, 174 + 5 * o, 7, 7, 12), '#0e1020'); } }
  },
  rocket(g, x, y, rot, rider, a) { const f = Math.floor(this.time * 20) % 3; this.put(g, x, y, '@fly' + f + (rider == null ? '' : 'r' + rider + this.hat), 100, 150, 46, 92, () => P.toilet({ fire: [.1, .9, .5][f], rider: rider == null ? 0 : () => this.sit(rider) }), { rot, a }); },
  sit(fig) { const c = P.ctx(); c.save(); c.translate(9, -9); P.as(fig, () => { P.troll({ mouth: 'tongue', hat: fig === P.fig && this.hat }); P.pupils(.7, .2); }); c.restore(); },
  // ---- the way down and back up: both pictures are scrolled past each other with a torn seam ----
  snap(v) { const c = this.canvas(), k = this.trans, i = this.parts; this.trans = null; this.parts = []; if (v.sim.level !== this.lv.level) this.stage(v.sim.level, this.world, v.sim); this.dirty = true; this.scene(c.getContext('2d'), { ...v, a: 1, hide: 1 }, 0); this.trans = k; this.parts = i; return c; },
  drawTrans(g, q, dt) {
    q.t += dt; const down = q.k === 'dive', k = down ? ease(cl(q.t / 1.1)) : ease(cl((q.t - .7) / 1.35)), off = (down ? k : 1 - k) * H; g.drawImage(q.up, 0, -off, W, H); g.drawImage(q.lo, 0, H - off, W, H); const y0 = H - off, low = y => y > y0;
    if (k > 0 && k < 1) { for (let i = 0; i < 60; i++) { const x = Math.random() * W, l = 8 + Math.random() * 46; P.line([[x, y0 + 5], [x + (Math.random() - .5) * 14, y0 - l]], .8 + Math.random() * 2.4, false, i % 5 > 3 ? '#e9f6ff' : NEON[i % 4]); } g.fillStyle = '#07070d'; g.fillRect(-9, y0, W + 18, 8); }
    if (down) { const x = q.from + (q.to - q.from) * k, y = 474 - k * 436; this.under = low(y); for (let i = 0; i < 9; i++) { const a = x + (Math.random() - .5) * 44, e = y - 24 - Math.random() * 50; P.line([[a, e], [a, e - 20 - Math.random() * 40]], 1.4, false, low(y) ? '#2fd6ff' : P.TH[1].edge); } this.troll(g, x, y, { fear: 1, mouth: 'o', air: -1, sq: -.5, rot: this.still ? 0 : Math.sin(q.t * 9) * .15, lx: .2, ly: .9, hat: this.hat }); this.under = true; return; }
    const u = cl((q.t - .7) / 1.35), j = q.t < .7 && !this.still ? (Math.random() - .5) * 3 : 0, x = q.from[0] + ease(u) * (q.to[0] - q.from[0]) + j, y = q.from[1] + (q.to[1] - q.from[1]) * u - Math.sin(u * 3.1416) * 150 * (1 - u * .4) + j; this.under = low(y);
    if (q.t < .5) this.put(g, x, y, '@sitz' + this.hat + P.fig, 100, 150, 46, 92, () => P.toilet({ rider: () => this.sit(P.fig) })); else if (u < 1) this.rocket(g, x, y, (q.to[0] > q.from[0] ? 1 : -1) * (u < .5 ? .28 * Math.sin(u * 6.28) : (u - .5) * 2.6), P.fig); this.under = q.back;
  },
  // comic word at the spot of a fall; it stays inside the stage and fades before it can hide anything for long
  word(list, x, y) { const i = Math.random() * list.length | 0; this.bang = { t: 0, w: list[i], x: Math.max(80, Math.min(W - 80, x)), y: Math.max(70, Math.min(H - 40, y - 34)), a: (Math.random() - .5) * .3, s: 1 + (Math.random() * 1e6 | 0) }; },
  drawWord(g, b, dt) {
    b.t += dt; if (b.t > .8) { this.bang = null; return; } const k = b.t, un = this.under, t = this.pen(g, b.s); g.save(); g.translate(b.x, b.y); g.rotate(b.a); const z = this.still ? 1 : k < .08 ? k / .08 * 1.2 : 1 + Math.max(0, .16 - k) * 2; g.scale(z, z); g.globalAlpha = Math.min(1, (.8 - k) * 6); g.font = '34px T,system-ui'; const w = g.measureText(b.w).width / 2 + 16;
    if (!un) { const p = []; for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI, r = i % 2 ? .78 : 1.1 + P.R() * .22; p.push([Math.cos(a) * w * r, Math.sin(a) * 33 * r]); } P.fill(p.map(q => [q[0] + 4, q[1] + 6]), t.K); P.fill(p, t.hint); P.brush(p, 3, true); P.text(b.w, 0, 12, 34, t.K, 'T,system-ui', 'center'); }
    else { for (let i = 0; i < 46; i++) { const a = P.R() * 6.283, r = rr(.8, 1.3); P.line([[Math.cos(a) * w * r, Math.sin(a) * 30 * r], [Math.cos(a) * w * (r + .35), Math.sin(a) * 30 * (r + .35)]], rr(1, 3), false, [t.sky, t.sock, t.hint][i % 3]); } g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = t.K; g.textAlign = 'center'; g.strokeText(b.w, 0, 12); P.text(b.w, 0, 12, 34, t.eye, 'T,system-ui', 'center'); }
    g.restore();
  },
  // the player looks over the edge of a card
  peek(c, dt, mood) { const g = c.getContext('2d'); this.time += dt; const n = this.time, k = this.under, q = this.Q; this.under = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(4.4, 4.4); if (this.Q !== 4.4) { this.Q = 4.4; const s = this.sprites; this.sprites = this.big || (this.big = {}); this.troll(g, 26, 46 + (this.still ? 0 : Math.sin(n * 2.4) * 1.2), { hat: this.hat, mouth: mood ? 'tongue' : '', lid: Math.sin(n * .9) > .97 ? 1 : 0, lx: Math.sin(n * .7), ly: .3 }); this.sprites = s; } this.Q = q; this.under = k; },
  // one figure on its own canvas (wardrobe, map)
  face(c, w, h, o = {}) { const z = Math.min(3, window.devicePixelRatio || 1), g = c.getContext('2d'), k = o.z || 1.6; c.width = w * z; c.height = h * z; g.scale(z, z); g.translate(w / 2 - 2, h - 5); g.scale(k, k); P.on(g, 1, 4242, () => P.as(o.fig == null ? P.fig : o.fig, () => { P.troll(o); P.pupils(.8, .1); })); },
  // a baked backdrop as the picture of a world on the map
  panel(c, w, vw, vh) { const z = Math.min(2, window.devicePixelRatio || 1), g = c.getContext('2d'); c.width = vw * z; c.height = vh * z; const b = this.backs[w] || (this.backs[w] = this.mkBack(w, 0)), sw = b.width, sh = sw * vh / vw, y = [.12, .3, .2, .16, .04, .16, .4][w] * b.height; g.drawImage(b, 0, Math.min(y, b.height - sh), sw, sh, 0, 0, vw * z, vh * z); g.scale(z, z); return g; },
  drawTitle(g, t) {
    const w = 'TROLLCHEN', x0 = 26; for (let i = 0; i < 9; i++) this.put(g, x0 + 18 + i * 34, 92 + (this.still ? 0 : Math.sin(t * 1.6 + i * .7) * 4) + (i % 2 ? 5 : -3), '@T' + i, 60, 80, 30, 50, (q, c) => { c.font = '58px T,system-ui'; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = q.K; c.lineWidth = 12; c.strokeText(w[i], 0, 0); c.lineWidth = 3; c.fillStyle = q.K; c.fillText(w[i], 3, 4); c.fillStyle = [q.hint, q.eye, '#ff8bc6', q.eye, '#2fd6ff', q.hint, q.eye, '#ff8bc6', q.eye][i]; c.fillText(w[i], 0, 0); }, { rot: (i % 2 ? .05 : -.06) + (this.still ? 0 : Math.sin(t * 1.3 + i) * .03) });
    this.put(g, 322, 142, '@Zwei', 80, 80, 40, 40, (q, c) => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 13 * Math.PI, r = i % 2 ? 22 : 31; p.push([Math.cos(a) * r, Math.sin(a) * r]); } P.fill(p.map(e => [e[0] + 3, e[1] + 4]), q.K); P.fill(p, q.acc); P.brush(p, 2.6, true, q.K); this.text(c, '2', 0, 2, 40, 40, q.hint, 'T', q.K); }, { rot: -.08 + (this.still ? 0 : Math.sin(t * 1.1) * .05) });
  },
};
window.TRender = R;
})();
