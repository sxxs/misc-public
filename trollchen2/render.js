// Trollchen 2 - paper theatre renderer. Reads the simulation, never writes to it.
(function () {
'use strict';
const { TS, COLS, ROWS, W, H, PW, PH, isSolid } = TSim;
const PAL = [
  { sky: ['#a8dcd4', '#e9f3d2'], far: '#7cc3a9', mid: '#5aa98b', tile: '#c48a52', dark: '#93602f', top: '#5fae4a', ink: '#3b2a1c', acc: '#ff7a59' },
  { sky: ['#4a5590', '#8d86c4'], far: '#5e64a6', mid: '#4a4f8c', tile: '#a698d6', dark: '#6f62a6', top: '#efe6ff', ink: '#221d3d', acc: '#ffcf5c' },
  { sky: ['#5b3a33', '#b8683d'], far: '#7a4a3a', mid: '#4d302c', tile: '#8f7566', dark: '#5c463c', top: '#f2a63b', ink: '#23140f', acc: '#58d0c4' },
  { sky: ['#131b38', '#34467e'], far: '#22305c', mid: '#1a2549', tile: '#5b6da6', dark: '#38467a', top: '#a9bdf5', ink: '#0b1026', acc: '#ffe27a' },
  { sky: ['#f7b8c4', '#ffe9cf'], far: '#f29bb0', mid: '#d97a9c', tile: '#80548f', dark: '#573465', top: '#ffd3e6', ink: '#33193d', acc: '#3fc1c9' },
  { sky: ['#2b1a22', '#5a2f34'], far: '#43262c', mid: '#371d24', tile: '#a65a4a', dark: '#6e332c', top: '#f0cd96', ink: '#1a0d10', acc: '#8be0a4' },
];
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const Q = 2;                                     // offscreen resolution

const R = {
  cvs: null, g: null, back: null, layer: null, dirty: true, world: -1, parts: [], shake: 0, time: 0, squash: 0, stretch: 0, turn: 1, blink: 2,
  curtain: 1, curtainTo: 0, dark: 0, darkTo: 0, spirit: false, hat: '', snow: false, flash: 0, wobble: 0, marks: [], press: {}, title: 0, roll: 0, still: false, faces: {},
  init(cvs) { this.cvs = cvs; this.g = cvs.getContext('2d'); this.grain = this.mkGrain(); },
  mkGrain() { const c = mkc(160, 160), g = c.getContext('2d'); for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.05)'; g.fillRect(rnd(i) * 160, rnd(i + .3) * 160, 1 + rnd(i + .7) * 2.4, 1); } return c; },
  size(vw, vh, top, bottom) {
    const d = Math.min(2, window.devicePixelRatio || 1); this.vw = vw; this.vh = vh; this.d = d;
    this.cvs.width = vw * d; this.cvs.height = vh * d; this.cvs.style.width = vw + 'px'; this.cvs.style.height = vh + 'px';
    const s = this.s = Math.min(vw / W, (vh - top - bottom) / H); this.ox = (vw - W * s) / 2; this.oy = top + Math.max(0, (vh - top - bottom - H * s) / 2);
    this.frame = null;
  },
  level(sim, world) {
    this.world = world; this.dirty = true; this.back = this.mkBack(world); this.parts.length = 0; this.press = {}; this.dark = this.darkTo = 0; this.spirit = false; this.roll = sim.g < 0 ? Math.PI : 0; this.ghosted = {}; this.faces = {};
  },
  // ---- painted backdrop ----
  mkBack(w) {
    const P = PAL[w], c = mkc(W * Q, H * Q), g = c.getContext('2d'); g.scale(Q, Q);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const cut = (col, f, step = 10) => { const path = o => { g.beginPath(); g.moveTo(-5, H + 5); for (let x = -5; x <= W + 5; x += step) g.lineTo(x, f(x) + o); g.lineTo(W + 5, H + 5); g.fill(); }; g.fillStyle = 'rgba(0,0,0,.16)'; path(-4); g.fillStyle = col; path(0); };
    if (w === 0) {
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(285, 80, 34, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,243,196,.55)'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.beginPath(); g.moveTo(285 + Math.cos(a) * 42, 80 + Math.sin(a) * 42); g.lineTo(285 + Math.cos(a) * 54, 80 + Math.sin(a) * 54); g.stroke(); }
      [[60, 70, 1], [180, 130, .7], [110, 200, .5]].forEach(a => this.cloud(g, ...a, '#fffdf4'));
      cut(P.far, x => 300 + Math.sin(x / 52) * 34); cut(P.mid, x => 370 + Math.sin(x / 34 + 2) * 22);
    } else if (w === 1) {
      for (let i = 0; i < 9; i++) { const y = 40 + i * 54, r = i % 2; g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.moveTo(r ? W : 0, y); for (let k = 0; k < 7; k++) { const x = r ? W - k * 24 : k * 24; g.lineTo(x, y + k * 7); g.lineTo(x + (r ? -24 : 24), y + k * 7); } g.lineTo(r ? W - 168 : 168, y + 62); g.lineTo(r ? W : 0, y + 16); g.fill(); }
      for (let i = 0; i < 4; i++) { const x = 50 + i * 88, y = 60 + (i % 2) * 190; g.fillStyle = P.mid; g.fillRect(x - 3, y - 3, 46, 66); g.fillStyle = '#ffe9a8'; g.fillRect(x, y, 40, 60); g.fillStyle = P.mid; g.fillRect(x + 18, y, 4, 60); g.fillRect(x, y + 28, 40, 4); }
    } else if (w === 2) {
      const gear = (x, y, r, n, col) => { g.save(); g.translate(x, y); g.fillStyle = 'rgba(0,0,0,.2)'; for (let p = 0; p < 2; p++) { g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 6.283, q = i % 4 < 2 ? r : r * .8; g.lineTo(Math.cos(a) * q + (p ? 0 : 4), Math.sin(a) * q + (p ? 0 : 5)); } g.fill(); g.fillStyle = col; } g.fillStyle = P.mid; g.beginPath(); g.arc(0, 0, r * .3, 0, 7); g.fill(); g.restore(); };
      gear(70, 110, 74, 12, P.far); gear(212, 190, 88, 14, '#6b4034'); gear(320, 70, 56, 10, P.far); gear(90, 330, 92, 14, '#6b4034'); gear(300, 380, 70, 12, P.far);
      g.fillStyle = P.mid; for (const y of [20, 250]) { g.fillRect(0, y, W, 14); for (let x = 8; x < W; x += 44) g.fillRect(x, y - 3, 8, 20); }
    } else if (w === 3) {
      g.fillStyle = '#fdf2c8'; g.beginPath(); g.arc(280, 84, 32, 0, 7); g.fill(); g.fillStyle = '#17203f'; g.beginPath(); g.arc(268, 76, 28, 0, 7); g.fill();
      g.fillStyle = '#fdf2c8'; for (let i = 0; i < 46; i++) { const r = rnd(i) * 1.6 + .5; g.fillRect(rnd(i + .1) * W, rnd(i + .2) * 260, r, r); }
      for (let l = 0; l < 2; l++) for (let i = 0; i < 9; i++) { const bw = 40, h = 90 + rnd(i + l * 20) * 150, x = i * 42 - 10 + l * 16, y = H - 60 - h + l * 60; g.fillStyle = l ? P.mid : P.far; g.fillRect(x, y, bw, H); g.fillStyle = 'rgba(255,226,122,.5)'; for (let k = 0; k < 14; k++) if (rnd(i * 31 + k + l) > .62) g.fillRect(x + 7 + (k % 3) * 10, y + 10 + (k / 3 | 0) * 18, 5, 8); }
    } else if (w === 4) {
      g.save(); g.translate(0, H); g.scale(1, -1); cut(P.far, x => 330 + Math.sin(x / 40) * 30); cut(P.mid, x => 400 + Math.sin(x / 28 + 1) * 18); g.restore();
      [[80, 330, 1], [250, 260, .8], [290, 420, .7]].forEach(a => { g.save(); g.translate(a[0], a[1]); g.scale(1, -1); this.cloud(g, 0, 0, a[2], '#fff6ee'); g.restore(); });
      for (let i = 0; i < 5; i++) { const x = 30 + i * 78, y = 96 + (i % 2) * 34; g.fillStyle = '#fff6ee'; g.fillRect(x, y, 26, 24); g.fillStyle = P.acc; g.beginPath(); g.moveTo(x - 5, y + 24); g.lineTo(x + 13, y + 44); g.lineTo(x + 31, y + 24); g.fill(); g.fillStyle = P.mid; g.fillRect(x + 9, y, 8, 12); }
    } else {
      g.fillStyle = P.far; for (let x = 0; x < W; x += 36) g.fillRect(x, 0, 33, H); g.fillStyle = P.mid; g.fillRect(0, 90, W, 9); g.fillRect(0, 300, W, 9);
      g.strokeStyle = '#c9a06a'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const x = 20 + i * 54; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, 70 + rnd(i) * 120); g.stroke(); g.fillStyle = '#8a6a4a'; g.fillRect(x - 4, 70 + rnd(i) * 120, 14, 18); }
      g.save(); g.globalAlpha = .5; g.translate(255, 210); g.rotate(-.08); g.fillStyle = PAL[0].far; g.fillRect(-50, -36, 100, 72); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(20, -12, 11, 0, 7); g.fill(); g.restore();
      g.save(); g.globalAlpha = .5; g.translate(80, 380); g.rotate(.1); g.fillStyle = PAL[3].far; g.fillRect(-46, -36, 92, 72); g.fillStyle = '#fdf2c8'; g.beginPath(); g.arc(-14, -12, 9, 0, 7); g.fill(); g.restore();
    }
    g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(W / 2, H * .45, 120, W / 2, H * .5, 340); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  },
  cloud(g, x, y, s, col) { const p = (dx, dy) => { g.beginPath(); [[0, 0, 20], [22, -9, 24], [48, -2, 20], [26, 7, 22]].forEach(([a, b, r]) => { g.moveTo(x + a * s + dx + r * s, y + b * s + dy); g.arc(x + a * s + dx, y + b * s + dy, r * s, 0, 7); }); g.fill(); }; g.fillStyle = 'rgba(0,0,0,.1)'; p(3, 4); g.fillStyle = col; p(0, 0); },
  // ---- static tiles, redrawn only when a tile changes ----
  mkLayer(sim, edit) {
    const c = this.layer || (this.layer = mkc(W * Q, H * Q)), g = c.getContext('2d'), P = PAL[this.world], T = sim.tiles;
    g.setTransform(Q, 0, 0, Q, 0, 0); g.clearRect(0, 0, W, H);
    const at = (x, y) => x < 0 || x >= COLS || y >= ROWS ? '#' : y < 0 ? '.' : T[y * COLS + x], body = ch => ch === '#' || ch === 'x' || ch === 'g';
    // shadow, then body with slightly uneven scissor cuts
    for (let p = 0; p < 2; p++) for (let i = 0; i < T.length; i++) {
      const ch = T[i]; if (!body(ch)) continue; const x = i % COLS, y = i / COLS | 0, X = x * TS, Y = y * TS;
      const l = body(at(x - 1, y)) ? 0 : rnd(i) * 1.6, r = body(at(x + 1, y)) ? 0 : rnd(i + .2) * 1.6, b = body(at(x, y + 1)) ? .5 : -rnd(i + .4) * 1.4;
      if (!p) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X + 3, Y + 4, TS, TS); continue; }
      g.fillStyle = ch === 'g' ? 'rgba(255,255,255,.28)' : P.tile; g.fillRect(X + l, Y, TS - l - r + (r ? 0 : .5), TS + b);
      if (ch === 'g') continue;
      if (rnd(i + .6) > .72) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(X + 4 + rnd(i) * 6, Y + 8, 7, 2); }
      if (!body(at(x + 1, y))) { g.fillStyle = P.dark; g.fillRect(X + TS - r - 2.5, Y, 2.5, TS + b); }
      if (!body(at(x, y + 1))) { g.fillStyle = P.dark; g.fillRect(X + l, Y + TS + b - 3, TS - l - r, 3); }
      if (edit && ch === 'x') { g.strokeStyle = '#fff'; g.setLineDash([3, 3]); g.strokeRect(X + 2, Y + 2, 16, 16); g.setLineDash([]); }
    }
    for (let i = 0; i < T.length; i++) if ((T[i] === '#' || T[i] === 'x') && !body(at(i % COLS, (i / COLS | 0) - 1)) && at(i % COLS, (i / COLS | 0) - 1) !== '~') {
      const X = i % COLS * TS, Y = (i / COLS | 0) * TS; g.fillStyle = P.top; g.beginPath(); g.moveTo(X, Y - 1.5); g.lineTo(X + TS + .4, Y - 1.5); g.lineTo(X + TS + .4, Y + 4);
      for (let k = 4; k >= 0; k--) g.lineTo(X + k * 4, Y + (k % 2 ? 4 : 7.5) + rnd(i + k) * 1.5); g.fill();
    }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < T.length; i++) {
      const ch = T[i], x = i % COLS, y = i / COLS | 0, X = x * TS, Y = y * TS;
      if (ch === '^') this.spike(g, X, Y, this.dirOf(sim, x, y), 1);
      else if (ch === 'w') { g.save(); g.globalAlpha = .95; this.spike(g, X, Y, 0, .82, true); g.restore(); }
      else if (ch === 'o' && edit) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.strokeRect(X + 1.5, Y + 1.5, 17, 17); g.setLineDash([]); }
    }
    this.dirty = false; this.drawn = T.slice();
  },
  // The cached stage must match the simulation. Compared directly, so no event can be forgotten.
  stale(T) { const D = this.drawn; if (!D) return true; for (let i = 0; i < T.length; i++) if (T[i] !== D[i]) return true; return false; },
  dirOf(sim, x, y) { const s = (a, b) => { const t = sim.tile(a, b); return isSolid(t) || t === 'x' || t === 'g'; }; return s(x, y + 1) || y === ROWS - 1 ? 0 : s(x, y - 1) || y === 0 ? 2 : s(x - 1, y) ? 1 : s(x + 1, y) ? 3 : 0; },
  spike(g, X, Y, dir, k, paper) {
    g.save(); g.translate(X + 10, Y + 10); g.rotate(dir * Math.PI / 2); const h = 18 * k;
    if (paper) g.rotate(.07);
    for (let p = 0; p < 2; p++) for (const a of [-10, 0]) { g.fillStyle = p ? (paper ? '#efe3c8' : '#fbf4e6') : 'rgba(0,0,0,.3)'; const o = p ? 0 : 2; g.beginPath(); g.moveTo(a + .5 + o, 10); if (paper) { g.lineTo(a + 6 + o, 12 - h); g.lineTo(a + 10 + o, 15 - h); } else g.lineTo(a + 5 + o, 10 - h + o); g.lineTo(a + 9.5 + o, 10); g.fill(); if (p && !paper) { g.fillStyle = '#e2453c'; g.beginPath(); g.moveTo(a + 5, 10 - h); g.lineTo(a + 6.9, 10 - h * .58); g.lineTo(a + 3.1, 10 - h * .58); g.fill(); } }
    if (paper) { g.fillStyle = 'rgba(214,190,120,.9)'; g.save(); g.rotate(-.3); g.fillRect(-6, 5, 12, 4); g.restore(); }
    g.restore();
  },
  // ---- actors ----
  eyes(g, x, y, r, lx, ly, lid = 0, ang) {
    for (const s of [-1, 1]) { const ex = x + s * r * 1.02; g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(ex, y, r, r * 1.12, 0, 0, 7); g.fill(); g.fillStyle = '#1d1a24'; g.beginPath(); g.arc(ex + lx * r * .42, y + ly * r * .42, r * .5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + lx * r * .42 - r * .16, y + ly * r * .42 - r * .18, r * .16, 0, 7); g.fill();
      if (lid) { g.fillStyle = ang || '#6fbf57'; g.fillRect(ex - r - .5, y - r * 1.2, r * 2 + 1, r * 2.3 * lid); } }
  },
  troll(g, x, y, o = {}) {                       // x,y = centre of the feet
    const t = this.time, sx = 1 + (o.sq || 0) * .32, sy = 1 - (o.sq || 0) * .32, run = o.run || 0, col = o.col || '#7ac75f', dk = o.dk || '#4f9440';
    g.save(); g.translate(x, y); if (o.g < 0) g.scale(1, -1); if (o.rot) { g.translate(0, -9); g.rotate(o.rot); g.translate(0, 9); }
    if (o.alpha) g.globalAlpha = o.alpha;
    const step = Math.sin(t * 26) * run;
    g.fillStyle = dk; g.beginPath(); g.ellipse(-4.2 + step * 2.6, -1.6 - Math.max(0, step) * 2.4, 3.6, 2.4, 0, 0, 7); g.ellipse(4.2 - step * 2.6, -1.6 - Math.max(0, -step) * 2.4, 3.6, 2.4, 0, 0, 7); g.fill();
    g.scale(sx, sy); g.translate(0, -2 - Math.abs(step) * .9);
    const blob = () => { g.beginPath(); g.moveTo(-8.6, -1); g.quadraticCurveTo(-10, -17.5, 0, -17.5); g.quadraticCurveTo(10, -17.5, 8.6, -1); g.quadraticCurveTo(4.4, 1.4, 0, .2); g.quadraticCurveTo(-4.4, 1.4, -8.6, -1); g.fill(); };
    g.save(); g.translate(1.6, 2); g.fillStyle = 'rgba(0,0,0,.25)'; blob(); g.restore(); g.fillStyle = col; blob();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-3.6, -13, 3, 2, -.5, 0, 7); g.fill();
    if (!o.hat) { const w = Math.sin(t * 5) * 1.2 - (o.vx || 0) * .012; g.fillStyle = dk; g.beginPath(); g.moveTo(-3.4, -16.8); g.quadraticCurveTo(-4 + w, -22, -6 + w, -22.5); g.quadraticCurveTo(-1.5 + w, -22, -.6, -19); g.quadraticCurveTo(w, -24, 3 + w, -25); g.quadraticCurveTo(2.4 + w, -20, 3.4, -16.8); g.fill(); }
    const f = (o.face || 1) * 1.6; this.eyes(g, f, -10.5, o.wide ? 4.4 : 3.7, o.lx == null ? (o.face || 1) * .8 : o.lx, o.ly || 0, o.lid || 0, col);
    g.strokeStyle = '#2c5224'; g.lineWidth = 1.2; g.beginPath(); if (o.mouth === 'o') g.ellipse(f, -4, 1.7, 2.1, 0, 0, 7); else if (o.mouth === 'tongue') { g.fillStyle = '#5c1f2a'; g.ellipse(f, -5, 4.4, 2.6, 0, 0, 3.15); g.fill(); g.stroke(); g.fillStyle = '#ff5a8a'; g.beginPath(); g.roundRect(f - 2.1, -4.4, 4.4, 5 + Math.sin(t * 9) * .7, [0, 0, 2.2, 2.2]); g.fill(); } else if (o.mouth === 'big') { g.fillStyle = '#5c1f2a'; g.ellipse(f, -4.6, 4, 2.6, 0, 0, 3.15); g.fill(); } else { g.moveTo(f - 2.6, -4.6); g.quadraticCurveTo(f + .4, -2.8, f + 3, -5.4); } g.stroke();
    if (o.hat) this.hatOn(g, o.hat, t); g.restore();
  },
  hatOn(g, h, t) {
    g.save(); g.translate(0, -16.4); const F = (c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
    if (h === 'xmas') { const w = Math.sin(t * 4) * 1.5; g.fillStyle = '#d6322f'; g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-3, -11, 7 + w, -8); g.quadraticCurveTo(4, -5, 7, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-8.4, -2, 16.8, 4, 2); g.fill(); g.beginPath(); g.arc(8 + w, -7.4, 2.4, 0, 7); g.fill(); }
    else if (h === 'cone') { F('#ff7a2f', -6, 1, -1.5, -13, 1.5, -13, 6, 1); F('#fff', -4.2, -4.5, -3.2, -8, 3.2, -8, 4.2, -4.5); g.fillStyle = '#ff7a2f'; g.fillRect(-8, 0, 16, 2.4); }
    else if (h === 'chef') { g.fillStyle = '#fff'; g.beginPath(); g.arc(-4.5, -7, 4.4, 0, 7); g.arc(0, -9, 5, 0, 7); g.arc(4.5, -7, 4.4, 0, 7); g.fill(); g.fillRect(-6, -6, 12, 7); g.fillStyle = '#dcd6e8'; g.fillRect(-6, -1, 12, 2); }
    else if (h === 'helm') { g.fillStyle = '#ffc531'; g.beginPath(); g.arc(0, 1, 8, Math.PI, 0); g.fill(); g.fillRect(-10, 0, 20, 2.4); g.fillStyle = '#e09a10'; g.fillRect(-1.5, -7, 3, 7); }
    else if (h === 'cap') this.cap(g);
    else if (h === 'pants') { const D = '#3b1d17'; g.lineWidth = 1; g.strokeStyle = D; g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(-9.5, 2.5); g.lineTo(9.5, 2.5); g.lineTo(10.5, -5); g.lineTo(4.6, -7.5); g.quadraticCurveTo(0, -3.6, -4.6, -7.5); g.lineTo(-10.5, -5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff5a8a'; for (const [a, b] of [[-6, -3.4], [6.2, -3.2], [0, -1.6], [-3, .2], [4, .3]]) { g.beginPath(); g.arc(a, b, 1.05, 0, 7); g.fill(); } g.fillStyle = '#37b6c9'; g.fillRect(-9.4, 1, 18.8, 1.9); }
    else if (h === 'heap') { g.fillStyle = '#8a5230'; g.beginPath(); g.ellipse(0, -.6, 8.4, 3.2, 0, 0, 7); g.ellipse(-.3, -4.4, 6, 2.9, 0, 0, 7); g.ellipse(.3, -7.8, 3.6, 2.4, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-2.6, -8.6); g.quadraticCurveTo(1, -10, 1.6, -13.4); g.quadraticCurveTo(4.6, -10.6, 3.2, -8); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-3.4, -5, 1.7, .8, -.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(160,220,90,.8)'; g.lineWidth = 1; for (const a of [-7, 7.4]) { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(a + Math.sin(t * 4 + k * 1.6) * 1.1, -7 - k * 1.8); g.stroke(); } }
    else if (h === 'prop') { g.fillStyle = '#3fc1c9'; g.beginPath(); g.arc(0, 1, 7, Math.PI, 0); g.fill(); g.fillStyle = '#ff7a59'; g.beginPath(); g.moveTo(0, 1); g.arc(0, 1, 7, -2.1, -1); g.fill(); g.fillStyle = '#333'; g.fillRect(-.7, -10, 1.4, 4); g.fillStyle = '#ffd447'; const q = Math.cos(t * 18) * 8; g.fillRect(-Math.abs(q), -11.4, Math.abs(q) * 2, 2); }
    else if (h === 'crown') { F('#ffd02e', -7, 1, -7.6, -8, -3.6, -4, 0, -10, 3.6, -4, 7.6, -8, 7, 1); g.fillStyle = '#e2453c'; g.beginPath(); g.arc(0, -2, 1.5, 0, 7); g.fill(); }
    g.restore();
  },
  cap(g) { g.fillStyle = '#22315f'; g.beginPath(); g.moveTo(-8, 1); g.quadraticCurveTo(-10, -7, 0, -7.5); g.quadraticCurveTo(10, -7, 8, 1); g.fill(); g.fillStyle = '#0f1734'; g.fillRect(-8, -.5, 17.5, 2.6); g.fillStyle = '#ffd447'; g.beginPath(); g.arc(0, -3.4, 1.8, 0, 7); g.fill(); },
  door(g, b, sim, card, fake) {
    const x = b.x + 10, y = b.y + 20, up = sim.g < 0 && !isSolid(sim.tile(Math.floor(x / TS), Math.floor((y + 2) / TS))), mv = b.m === 1 || b.m === 4 || b.m === 2 || b.m === 3;
    g.save(); g.translate(x, up ? y - 20 : y); if (up) g.scale(1, -1);
    if (mv || b.m === 5) { const s = Math.sin(this.time * 30) * 4; g.strokeStyle = '#3b2a1c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, -4); g.lineTo(-4 + s, 0); g.moveTo(4, -4); g.lineTo(4 - s, 0); g.stroke(); g.translate(0, -4); g.rotate(Math.sin(this.time * 15) * .09); }
    if (b.m === 1 || b.m === 5) g.scale(.94, 1.05);
    if (!card && !b.lock) { const gl = g.createRadialGradient(0, -14, 4, 0, -14, 34); gl.addColorStop(0, 'rgba(255,226,120,.5)'); gl.addColorStop(1, 'rgba(255,226,120,0)'); g.fillStyle = gl; g.fillRect(-34, -48, 68, 68); }
    const shape = (o, w, h) => { g.beginPath(); g.moveTo(-w + o, o); g.lineTo(-w + o, -h + 7 + o); g.quadraticCurveTo(-w + o, -h + o, o, -h + o); g.quadraticCurveTo(w + o, -h + o, w + o, -h + 7 + o); g.lineTo(w + o, o); g.fill(); };
    g.fillStyle = 'rgba(0,0,0,.28)'; shape(2.5, 11, 32); g.fillStyle = card ? '#b08a5a' : '#8a5a12'; shape(0, 11, 32); g.fillStyle = card ? '#cfa871' : b.lock ? '#a9a08a' : '#ffce3a'; shape(0, 8.6, 29);
    if (card) { g.strokeStyle = 'rgba(110,78,40,.5)'; g.lineWidth = 1; for (let i = -7; i < 8; i += 3) { g.beginPath(); g.moveTo(i, -25); g.lineTo(i, -1); g.stroke(); } g.fillStyle = 'rgba(240,225,170,.9)'; g.save(); g.rotate(-.25); g.fillRect(-9, -26, 12, 5); g.restore(); }
    else { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-6, -24, 4.6, 9); g.fillRect(1.4, -24, 4.6, 9); }
    g.fillStyle = '#5a3a10'; g.beginPath(); g.arc(5.4, -11, 1.6, 0, 7); g.fill();
    if (b.lock) { g.fillStyle = '#3a3340'; g.fillRect(-4.5, -13, 9, 7.5); g.strokeStyle = '#3a3340'; g.lineWidth = 2; g.beginPath(); g.arc(0, -13, 3, Math.PI, 0); g.stroke(); }
    if (mv && b.m === 4 || (b.m === 1 && !card)) this.eyes(g, 0, -19, 3, Math.sin(this.time * 3), 0);
    g.restore();
  },
  guard(g, b, sim) {
    const x = b.x + 10, y = b.y + 20, t = this.time, dz = b.st === 3, ch = b.st === 2, sleep = dz && b.tm > 1e6;
    if (!dz && !b.shy) {                         // the lamp shows exactly how far a guard can see
      let len = 0; const r = Math.floor((b.y + 10) / TS); for (let k = 0; k < 6; k++) { const c = Math.floor(x / TS) + b.dir * (k + 1); if (isSolid(sim.tile(c, r))) break; len = (k + 1) * TS; } len = Math.min(len + 10, 126);
      const gr = g.createLinearGradient(x, 0, x + b.dir * len, 0), c = ch || b.st === 1 ? '255,80,60' : '255,236,150'; gr.addColorStop(0, `rgba(${c},.55)`); gr.addColorStop(1, `rgba(${c},.06)`); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x + b.dir * 6, y - 10); g.lineTo(x + b.dir * len, y - 26); g.lineTo(x + b.dir * len, y); g.fill();
    }
    g.save(); g.translate(x, y); const st = Math.sin(t * (ch ? 30 : 14)) * (dz ? 0 : 1); if (dz && !sleep) g.rotate(Math.sin(t * 9) * .16);
    g.fillStyle = '#1a2347'; g.beginPath(); g.ellipse(-4 + st * 2.4, -1.4, 3.8, 2.4, 0, 0, 7); g.ellipse(4 - st * 2.4, -1.4, 3.8, 2.4, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.roundRect(-8, -18, 19, 18, 7); g.fill(); g.fillStyle = b.shy ? '#7f8fc9' : '#3f57a8'; g.beginPath(); g.roundRect(-9.5, -20, 19, 18.5, 7); g.fill(); g.fillStyle = '#f3c9a5'; g.beginPath(); g.roundRect(-7.5, -18.5, 15, 10, 5); g.fill();
    g.fillStyle = '#ffd447'; g.fillRect(-1, -7, 2, 2); g.fillRect(-1, -4, 2, 2);
    if (dz) { g.strokeStyle = '#1d1a24'; g.lineWidth = 1.4; for (const s of [-3.4, 3.4]) { g.beginPath(); if (sleep) { g.arc(s, -14.5, 2, 0, Math.PI); } else { g.moveTo(s - 1.8, -16); g.lineTo(s + 1.8, -12.4); g.moveTo(s + 1.8, -16); g.lineTo(s - 1.8, -12.4); } g.stroke(); } }
    else this.eyes(g, b.dir * 1.6, -14.4, 2.7, b.dir * .9, 0);
    g.fillStyle = '#5a3a22'; g.beginPath(); g.ellipse(b.dir * 1.6 - 2.4, -10.4, 3, 1.4, .25, 0, 7); g.ellipse(b.dir * 1.6 + 2.4, -10.4, 3, 1.4, -.25, 0, 7); g.fill();
    g.translate(0, -18.5); this.cap(g); g.restore();
    g.textAlign = 'center'; g.fillStyle = b.st === 1 || ch ? '#ff5038' : '#fff'; g.font = '900 17px system-ui'; if (b.st === 1) g.fillText('!', x, y - 31 - Math.sin(b.tm / 42 * 3.1) * 6);
    if (sleep) { g.font = '700 11px system-ui'; g.fillText('z', x + 10 + Math.sin(t * 2) * 2, y - 26 - (t * 8 % 12)); g.fillText('Z', x + 15, y - 34 - (t * 8 % 12)); }
    else if (dz) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; g.fillStyle = '#ffd447'; g.fillText('*', x + Math.cos(a) * 11, y - 24 + Math.sin(a) * 3); }
  },
  box(g, b, fill, edge) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(b.x + 3, b.y + 4, b.w, b.h); g.fillStyle = edge; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = fill; g.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 5); },
  text(g, s, x, y, max, size, col = '#fff', w = 800) { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${w} ${size}px system-ui,sans-serif`; const m = g.measureText(s).width; if (m > max) g.font = `${w} ${size * max / m}px system-ui,sans-serif`; g.fillText(s, x, y); g.textBaseline = 'alphabetic'; },
  body(g, b, sim) {
    const t = this.time, P = PAL[this.world], cx = b.x + b.w / 2, cy = b.y + b.h / 2, pr = this.press[b.id] || 0;
    if (b.k === 'door') return this.door(g, b, sim, b.skin === 'card');
    if (b.k === 'fake') { if (b.skin === 'lure') { g.strokeStyle = '#c9b36a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, b.y - 12); g.quadraticCurveTo(cx + 12, b.y - 60, cx + 40, b.y - 50); g.stroke(); } return this.door(g, b, sim, b.skin === 'card', true); }
    if (b.k === 'guard') return this.guard(g, b, sim);
    if (b.k === 'saw' && b.skin === 'boss') {
      g.save(); g.translate(cx, b.y + b.h + Math.sin(t * 6) * 1.5); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(4, -b.h / 2 + 4, 41, 40, 0, 0, 7); g.fill(); g.fillStyle = '#fbf4e6'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 16, -b.h + 10); g.quadraticCurveTo(s * 40, -b.h - 2, s * 34, -b.h - 22); g.quadraticCurveTo(s * 46, -b.h + 8, s * 32, -b.h + 26); g.fill(); }
      g.fillStyle = '#8a3b8f'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 38 + (i % 2) * 4; g.lineTo(Math.cos(a) * r, -b.h / 2 + Math.sin(a) * r); } g.fill(); const fall = b.m === 5; this.eyes(g, -4, -b.h + 30, fall ? 12 : 9, sim.x < b.x ? -.8 : .8, fall ? 1 : .3, fall ? 0 : .3, '#6e2b73'); g.fillStyle = '#3a0f2b'; g.beginPath(); g.ellipse(-4, -20, fall ? 9 : 20, fall ? 11 : 9, 0, 0, 7); g.fill(); if (!fall) { g.fillStyle = '#fbf4e6'; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(-8 + i * 8, -27); g.lineTo(-4 + i * 8, -18); g.lineTo(i * 8, -27); g.fill(); } } g.restore(); return;
    }
    if (b.k === 'saw') {
      g.save(); g.translate(cx, cy); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(2.5, 3, 11, 0, 7); g.fill(); if (!sim.frz && !(b.shy && !sim.moving)) this.spin = t * 9; g.rotate((this.spin || 0) * (b.bx < b.x ? -1 : 1));
      g.fillStyle = '#eef0f2'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); g.lineTo(Math.cos(a + .42) * 8.6, Math.sin(a + .42) * 8.6); } g.fill(); g.fillStyle = '#e2453c'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.restore(); if (b.shy) this.eyes(g, cx, cy, 2.6, Math.sign(sim.x - b.x), 0, sim.moving ? 0 : .5, '#e2453c'); return;
    }
    if (b.k === 'spike') {
      const wall = b.skin === 'wall'; this.box(g, b, wall ? '#7c4c42' : '#8d99a8', wall ? '#4f2d28' : '#566070'); if (wall) { for (let y = b.y; y < b.y + b.h - 5; y += TS) this.spike(g, b.x + b.w - 3, y, 1, 1); this.eyes(g, cx - 2, b.y + 50, 8, 1, .3, .25, '#4f2d28'); }
      else { for (let k = 0; k < b.w / TS; k++) this.spike(g, b.x + k * TS, b.y + b.h - 12, 2, 1); g.fillStyle = '#ffc531'; for (let y = b.y + 8; y < b.y + b.h - 20; y += 14) { g.beginPath(); g.moveTo(b.x + 3, y + 8); g.lineTo(b.x + b.w - 3, y); g.lineTo(b.x + b.w - 3, y + 5); g.lineTo(b.x + 3, y + 13); g.fill(); } } return;
    }
    if (b.k === 'block') {
      const s = b.skin;
      if (s === 'crusher') { if (b.m === 0 && b.y < 120) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, b.y); g.stroke(); } this.box(g, b, '#8d99a8', '#566070'); const an = b.m === 5; this.eyes(g, cx, cy - 4, Math.min(b.w, b.h) * .13, Math.sign(sim.x + 7 - cx) * .7, an ? 1 : .8, an ? .4 : .15, '#8d99a8'); g.fillStyle = '#3c4452'; g.fillRect(cx - b.w * .2, b.y + b.h * .72, b.w * .4, 3); }
      else if (s === 'lift') { g.strokeStyle = 'rgba(30,20,20,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(b.x + 4, 0); g.lineTo(b.x + 4, b.y); g.moveTo(b.x + b.w - 4, 0); g.lineTo(b.x + b.w - 4, b.y); g.stroke(); this.box(g, b, '#e8b565', '#9a6a2a'); g.fillStyle = '#9a6a2a'; g.font = '900 11px system-ui'; g.textAlign = 'center'; g.fillText('▲ ▼', cx, cy + 4); }
      else if (s === 'bullet') { this.box(g, b, '#474e63', '#2b3040'); this.eyes(g, b.x + 13, cy - 1, 4.4, -.9, 0, .35, '#2b3040'); g.fillStyle = 'rgba(255,170,60,.9)'; const q = 5 + Math.sin(t * 40) * 3; g.beginPath(); g.moveTo(b.x + b.w, b.y + 4); g.lineTo(b.x + b.w + q, cy); g.lineTo(b.x + b.w, b.y + b.h - 5); g.fill(); }
      else if (s === 'letter') { this.box(g, b, '#ffd447', '#a87409'); this.text(g, b.txt, cx, cy, 34, 30, '#5a3a10', 900); }
      else if (s === 'panel') { this.box(g, b, '#fff4d8', '#c4392f'); g.strokeStyle = '#ffd02e'; g.lineWidth = 2; g.strokeRect(b.x + 5, b.y + 5, b.w - 10, b.h - 11); this.text(g, b.txt, cx, cy, b.w - 24, 28, '#c4392f', 900); }
      else if (s === 'hp') { this.box(g, b, '#3a1220', '#fff4d8'); g.fillStyle = '#e2453c'; g.fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 7); this.text(g, b.txt, cx, cy - .5, b.w - 12, 10.5, '#fff'); }
      else this.box(g, b, s === 'plank' ? '#cfa871' : '#e8b565', '#94673a');
      return;
    }
    // decoration
    if (b.skin === 'button') { const d = pr ? 4 : 0; g.fillStyle = '#5b5563'; g.beginPath(); g.roundRect(b.x - 2, b.y + 14, 24, 6, 2); g.fill(); g.fillStyle = '#9c1f1b'; g.beginPath(); g.roundRect(b.x + 1, b.y + 5 + d, 18, 10 - d, [6, 6, 0, 0]); g.fill(); g.fillStyle = '#f04b3f'; g.beginPath(); g.roundRect(b.x + 1, b.y + 3 + d, 18, 8 - d, 6); g.fill(); }
    else if (b.skin === 'spring') { const h = 8 + pr * 26; g.strokeStyle = '#6a6f80'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(b.x + (i % 2 ? 16 : 4), b.y + 20 - h * i / 6); g.stroke(); g.fillStyle = '#ff7a59'; g.beginPath(); g.roundRect(b.x - 1, b.y + 16 - h, 22, 5, 2); g.fill(); }
    else if (b.skin === 'arrow') { g.save(); g.translate(cx, cy - 6); if (b.id === 'p3') g.rotate(Math.sin(t * 11) * .16); g.fillStyle = '#7a532b'; g.fillRect(-2, 6, 4, 20); g.fillStyle = '#f0cd96'; g.beginPath(); g.roundRect(-19, -11, 38, 21, 4); g.fill(); this.text(g, b.txt, 0, 0, 30, 20, '#7a2f1c', 900); g.restore(); }
    else if (b.skin === 'clock') { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(cx + 3, cy + 4, 21, 0, 7); g.fill(); g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(cx, cy, 21, 0, 7); g.fill(); g.strokeStyle = P.ink; g.lineWidth = 3; g.stroke(); this.text(g, b.txt, cx, cy + 1, 30, 26, b.txt === '0' ? '#3a9a4a' : '#c4392f', 900); }
    else if (b.skin === 'twin') this.troll(g, cx, b.y + 20, { col: '#c98ad6', dk: '#8b4f99', face: -sim.face, run: Math.abs(sim.vx) > 20 ? 1 : 0 });
    else if (b.skin === 'line') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([9, 8]); g.lineDashOffset = -t * 20; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x, b.y + b.h); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; this.text(g, '⇄', b.x, b.y - 12, 40, 24); }
    else if (b.skin === 'pause') { g.fillStyle = pr ? '#ffd447' : '#fff8e6'; g.beginPath(); g.roundRect(b.x, b.y, 20, 20, 4); g.fill(); g.fillStyle = '#333'; g.fillRect(b.x + 5, b.y + 4, 3.6, 12); g.fillRect(b.x + 11.4, b.y + 4, 3.6, 12); }
    else if (b.skin === 'door') this.door(g, b, sim);
  },
  puff(x, y, n, col, sp = 60, up = 0, size = 3, life = .5) { if (this.still) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.4 + Math.random() * .8); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: size * (.6 + Math.random()), a: Math.random() * 6, c: Array.isArray(col) ? col[i % col.length] : col, l: life * (.6 + Math.random() * .7), t: 0, g: up ? 420 : 0 }); } if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260); },
  confetti() { for (let i = 0; i < 70; i++) this.parts.push({ x: Math.random() * W, y: -10 - Math.random() * 90, vx: (Math.random() - .5) * 60, vy: 70 + Math.random() * 90, r: 4, a: Math.random() * 6, c: ['#ffd447', '#ff7a59', '#58d0c4', '#f7b8c4', '#7ac75f'][i % 5], l: 3, t: 0, g: 0, sq: 1 }); },
  // Wooden sign; an arrow at the start or end of the text cuts the board to a point.
  sign(g, q, s, txt) {
    g.font = '800 10.5px system-ui,sans-serif'; const L = /^←/.test(txt) ? 9 : 0, R = /→$/.test(txt) ? 9 : 0, w = g.measureText(txt).width + 14, X = Math.max((w / 2) + L + 3, Math.min(W - w / 2 - R - 3, q.at[0] * TS + 10)), Y = q.at[1] * TS + 10, a = X - w / 2, b = X + w / 2;
    if (q.post) { const c = X / TS | 0; let r = Math.max(0, Math.ceil(q.at[1])); while (r < 24 && !isSolid(s.tile(c, r))) r++; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 1, Y, 5, r * TS - Y); g.fillStyle = '#94673a'; g.fillRect(X - 2.5, Y - 13, 5, r * TS - Y + 13); }
    const board = o => { g.beginPath(); g.moveTo(a + o, Y - 9.5 + o); g.lineTo(b + o, Y - 9.5 + o); if (R) g.lineTo(b + R + o, Y + o); g.lineTo(b + o, Y + 9.5 + o); g.lineTo(a + o, Y + 9.5 + o); if (L) g.lineTo(a - L + o, Y + o); g.closePath(); };
    g.fillStyle = 'rgba(0,0,0,.25)'; board(2); g.fill(); g.fillStyle = '#f0cd96'; g.strokeStyle = '#94673a'; g.lineWidth = 1.4; board(0); g.fill(); g.stroke(); this.text(g, txt, X, Y + .5, w, 10.5, '#5a2f14');
  },
  // Main picture. v: {sim, a (interpolation 0..1), ghost, name, signs}
  draw(v, dt) {
    const g = this.g, s = v.sim, d = this.d, lerp = (p, q) => p == null || Math.abs(q - p) > 40 ? q : p + (q - p) * v.a; this.time += dt; const t = this.time;
    g.setTransform(d, 0, 0, d, 0, 0); if (!this.frame) this.mkFrame(); g.drawImage(this.frame, 0, 0, this.vw, this.vh);
    this.shake = Math.max(0, this.shake - dt * 26); const sh = this.still ? 0 : this.shake;
    g.save(); g.translate(this.ox, this.oy); g.scale(this.s, this.s); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
    g.drawImage(this.back, 0, 0, W, H);
    if (this.snow) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 34; i++) { const k = rnd(i), y = (k * H + t * (18 + k * 26)) % H; g.beginPath(); g.arc((rnd(i + .5) * W + Math.sin(t * .8 + i) * 14 + W) % W, y, 1 + k * 1.6, 0, 7); g.fill(); } }
    if (v.title) this.drawTitle(g, t);
    // signs hang behind the actors
    for (const q of v.signs || []) this.sign(g, q, s, v.deaths >= 5 && q.alt || q.t);
    const B = s.bodies; const vis = B.filter(b => !b.gone); const real = vis.map(b => { const x = b.x, y = b.y; b.x = lerp(b.px, x); b.y = lerp(b.py, y); return [b, x, y]; });
    for (const b of vis) if (b.k === 'deco') this.body(g, b, s);
    if (this.dirty || this.stale(s.tiles)) this.mkLayer(s, v.edit); g.drawImage(this.layer, 0, 0, W, H);
    this.dynTiles(g, s, t);
    for (const m of this.marks) { g.strokeStyle = 'rgba(226,69,60,.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(m[0] - 4, m[1] - 4); g.lineTo(m[0] + 4, m[1] + 4); g.moveTo(m[0] + 4, m[1] - 4); g.lineTo(m[0] - 4, m[1] + 4); g.stroke(); }
    for (const b of vis) if (b.k === 'block' || b.k === 'spike') this.body(g, b, s);
    for (const b of vis) if (b.k !== 'block' && b.k !== 'spike' && b.k !== 'deco') this.body(g, b, s);
    if (v.ghost && !v.ghost.dead && !v.ghost.won) this.troll(g, v.ghost.x + PW / 2, v.ghost.g > 0 ? v.ghost.y + PH : v.ghost.y, { alpha: .32, col: '#fff', dk: '#cfd8ff', face: v.ghost.face, g: v.ghost.g, run: Math.abs(v.ghost.vx) > 20 && v.ghost.ground ? 1 : 0 });
    if (!s.dead && !v.edit) this.player(g, s, lerp, dt);
    if (this.dark > .01 || this.darkTo) { this.dark += (this.darkTo - this.dark) * Math.min(1, dt * 5); this.night(g, s, vis, lerp); }
    for (const r of real) { r[0].x = r[1]; r[0].y = r[2]; }
    for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.t += dt; if (p.t > p.l) { this.parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.t * 5); g.globalAlpha = 1 - (p.t / p.l) ** 2; g.fillStyle = p.c; p.sq ? g.fillRect(-p.r / 2, -p.r / 2 * Math.cos(p.t * 9), p.r, p.r * Math.cos(p.t * 9)) : g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); g.restore(); }
    if (this.bang) this.drawWord(g, this.bang, dt);
    if (s.ctl < 0) { g.strokeStyle = 'rgba(255,90,140,.8)'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, W - 5, H - 5); }
    if (this.flash > 0) { this.flash -= dt * 4; g.fillStyle = `rgba(255,255,255,${Math.max(0, this.flash) * .5})`; g.fillRect(0, 0, W, H); }
    if (v.over) v.over(g);
    this.curtain += (this.curtainTo - this.curtain) * Math.min(1, dt * 9); if (Math.abs(this.curtain - this.curtainTo) < .004) this.curtain = this.curtainTo;
    if (this.curtain > 0) this.drawCurtain(g, this.curtain, t);
    g.restore();
  },
  dynTiles(g, s, t) {
    for (let i = 0; i < s.tiles.length; i++) {
      const ch = s.tiles[i]; if (ch === '.' || ch === '#') continue; const x = i % COLS, y = i / COLS | 0, X = x * TS, Y = y * TS, P = PAL[this.world];
      if (ch === '~') { const c = s.crumb.find(k => k[0] === i), j = c ? (Math.random() - .5) * 2.4 : 0; g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(X + 3, Y + 4, TS, 14); g.fillStyle = '#d9b98a'; g.fillRect(X + j + .5, Y, TS - 1, 14 + rnd(i) * 3); g.strokeStyle = '#8a6a42'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X + 4 + j, Y); g.lineTo(X + 8 + j, Y + 6); g.lineTo(X + 5 + j, Y + 10); g.moveTo(X + 14 + j, Y + 1); g.lineTo(X + 12 + j, Y + 8); g.stroke(); }
      else if (ch === 'u') { const p = s.pend.find(k => k[1][1] === 'arm' && k[1][2] === i), k = p ? 1 - (p[0] - s.t) / 26 : 1; this.spike(g, X, Y + (this.dirOf(s, x, y) ? 0 : (1 - k) * 12), this.dirOf(s, x, y), .3 + .7 * k); }
      else if (ch === 'o') { const seen = this.ghosted && this.ghosted[i]; if (seen) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(X, Y, TS, TS); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.strokeRect(X + .5, Y + .5, TS - 1, TS - 1); } const k = (t * .5 + rnd(i)) % 1; g.fillStyle = `rgba(255,255,255,${.85 * Math.sin(k * 3.14)})`; g.beginPath(); g.arc(X + 3 + rnd(i + (t * .5 + rnd(i) | 0)) * 14, Y - 1 - k * 8, 1.5, 0, 7); g.fill(); }
      else if (ch === 'T') { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 3, Y + 6, TS, 14); g.fillStyle = '#5b5563'; g.fillRect(X, Y + 13, TS, 7); g.strokeStyle = '#cfd3dd'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(X + 4 + (k % 2) * 12, Y + 13 - k * 2.4); g.stroke(); g.fillStyle = '#ff5e7a'; g.beginPath(); g.roundRect(X, Y, TS, 5, 2); g.fill(); }
      else if (ch === '(' || ch === ')') { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 3, Y + 4, TS, TS); g.fillStyle = '#3c4050'; g.fillRect(X, Y, TS + .5, TS); g.fillStyle = '#ffc531'; const m = ch === ')' ? 1 : -1, o = ((t * 40 * m) % 20 + 20) % 20; g.save(); g.beginPath(); g.rect(X, Y + 2, TS, 8); g.clip(); for (const k of [-20, 0, 20]) { const q = X + o + k; g.beginPath(); g.moveTo(q + 6 - 4 * m, Y + 2); g.lineTo(q + 6 + 4 * m, Y + 6); g.lineTo(q + 6 - 4 * m, Y + 10); g.lineTo(q + 10 - 4 * m, Y + 10); g.lineTo(q + 10 + 4 * m, Y + 6); g.lineTo(q + 10 - 4 * m, Y + 2); g.fill(); } g.restore(); }
      else if (ch === 'K') { const yy = Y + 10 + Math.sin(t * 3 + x) * 2.5; g.save(); g.translate(X + 10, yy); g.rotate(Math.sin(t * 2) * .16); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(1.8, 2.4, 8.4, 0, 7); g.fill(); g.fillStyle = '#d99a4e'; g.beginPath(); g.arc(0, 0, 8.4, 0, 7); g.fill(); g.fillStyle = '#f0bd74'; g.beginPath(); g.arc(-.8, -1, 6.6, 0, 7); g.fill(); g.fillStyle = '#57301a'; for (const [a, b] of [[-3, -3], [3, -1.6], [-1, 2.6], [3.6, 3.6], [-5, 1.4]]) { g.beginPath(); g.arc(a, b, 1.5, 0, 7); g.fill(); } g.restore(); }
    }
  },
  player(g, s, lerp, dt) {
    const x = lerp(s.px, s.x) + PW / 2, y = lerp(s.py, s.y) + (s.g > 0 ? PH : 0); this.squash += (0 - this.squash) * Math.min(1, dt * 13);
    let sq = this.squash; if (!s.ground) sq -= Math.min(.42, Math.abs(s.vy) / 1100);
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3;
    let lx = s.face * .8, ly = 0, wide = false, best = 90 * 90;           // eyes follow the nearest danger
    const look = (a, b) => { const dx = a - x, dy = b - (y - 9 * s.g), q = dx * dx + dy * dy; if (q < best) { best = q; const l = Math.sqrt(q) || 1; lx = dx / l; ly = dy / l * s.g; wide = q < 48 * 48; } };
    for (const b of s.bodies) if (!b.gone && b.k !== 'deco' && (b.k !== 'block' || b.m === 5)) look(b.x + b.w / 2, b.y + b.h / 2);
    if (s.idle > 420) { lx = 0; ly = -.2; }                               // looks at you when nothing happens
    const o = { sq, face: s.face, run: s.ground && Math.abs(s.vx) > 25 ? 1 : 0, vx: s.vx, g: s.g, lx, ly, wide, lid: this.blink < 0 ? 1 : 0, mouth: !s.ground ? 'o' : 0, hat: this.hat };
    if (this.spirit) { o.col = '#e8ecff'; o.dk = '#aab4e0'; o.alpha = .7; } if (s.won) { o.mouth = 'big'; }
    this.troll(g, x, y + (this.spirit ? Math.sin(this.time * 4) * 1.5 - 2 : 0), o); this.at = [x, y];
  },
  night(g, s, vis, lerp) {
    const c = this.nc || (this.nc = mkc(W, H)), n = c.getContext('2d'); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, W, H); n.fillStyle = `rgba(8,8,26,${.95 * this.dark})`; n.fillRect(0, 0, W, H); n.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const q = n.createRadialGradient(x, y, r * .35, x, y, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = q; n.fillRect(x - r, y - r, r * 2, r * 2); };
    hole(s.x + 7, s.y + 9, 78); for (const b of vis) { if (b.skin === 'lure') hole(b.x + 10, b.y + 4, 46); if (b.k === 'guard') { hole(b.x + 10 + b.dir * 12, b.y + 8, 34); hole(b.x + 10 + b.dir * 60, b.y + 8, 56); } } g.drawImage(c, 0, 0);
  },
  // comic word at the spot of a fall; it stays inside the stage and fades before it can hide anything for long
  word(list, x, y) { const i = Math.random() * list.length | 0; this.bang = { t: 0, w: list[i], x: Math.max(74, Math.min(W - 74, x)), y: Math.max(64, Math.min(H - 40, y - 34)), a: (Math.random() - .5) * .36, c: ['#ffe14d', '#ff5a8a', '#4fe0d2'][Math.random() * 3 | 0], n: 11 + (Math.random() * 4 | 0) }; },
  drawWord(g, b, dt) {
    b.t += dt; if (b.t > .85) { this.bang = null; return; } const k = this.still ? 1 : b.t < .09 ? b.t / .09 * 1.25 : 1 + Math.max(0, .17 - b.t) * 3;
    g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(k, k); g.globalAlpha = Math.min(1, (.85 - b.t) * 6); g.font = '900 25px ui-rounded,"SF Pro Rounded","Nunito",system-ui,sans-serif'; const w = g.measureText(b.w).width / 2 + 13;
    const star = () => { g.beginPath(); for (let i = 0; i < b.n * 2; i++) { const a = i / b.n * Math.PI, r = i % 2 ? .82 : 1.12 + rnd(i + b.n) * .14; g.lineTo(Math.cos(a) * w * r, Math.sin(a) * 27 * r); } g.closePath(); };
    g.save(); g.translate(4, 5); g.fillStyle = 'rgba(20,8,14,.6)'; star(); g.fill(); g.restore(); g.fillStyle = b.c; g.strokeStyle = '#26101c'; g.lineWidth = 3; g.lineJoin = 'round'; star(); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#26101c'; g.fillText(b.w, 0, 1); g.restore();
  },
  // Trollchen looks over the edge of a card
  peek(c, dt, mood) { const g = c.getContext('2d'), n = this.time += dt; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(4.6, 4.6); this.troll(g, 26, 35 + (this.still ? 0 : Math.sin(n * 2.4) * 1.2), { face: 1, hat: this.hat, mouth: mood ? 'tongue' : 0, lid: Math.sin(n * .9) > .97 ? 1 : 0, lx: Math.sin(n * .7), ly: .5, wide: true }); },
  drawTitle(g, t) {
    const w = 'TROLLCHEN'; for (let i = 0; i < 9; i++) { const x = 44 + i * 34, y = 92 + Math.sin(t * 1.6 + i * .7) * 4, r = Math.sin(t * 1.3 + i) * .06; g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 14); g.stroke(); g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-13, -14, 30, 34); g.fillStyle = ['#ff7a59', '#ffd447', '#7ac75f', '#58d0c4', '#f7a0b8'][i % 5]; g.fillRect(-15, -17, 30, 34); this.text(g, w[i], 0, 1, 30, 27, '#33241a', 900); g.restore(); }
    g.save(); g.translate(180, 150); g.rotate(-.08 + Math.sin(t * 1.1) * .04); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(3, 4, 27, 0, 7); g.fill(); g.fillStyle = '#c4392f'; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, r = i % 2 ? 28 : 24; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); this.text(g, '2', 0, 2, 40, 36, '#fff4d8', 900); g.restore();
  },
  drawCurtain(g, k, t) {
    const w = W / 2 * k + 3; for (const m of [0, 1]) { g.save(); if (m) { g.translate(W, 0); g.scale(-1, 1); } const n = 6; for (let i = 0; i < n; i++) { const x = i * w / n, q = g.createLinearGradient(x, 0, x + w / n, 0); q.addColorStop(0, '#6f1420'); q.addColorStop(.5, '#c4323a'); q.addColorStop(1, '#7d1723'); g.fillStyle = q; g.fillRect(x, 0, w / n + .7, H); } g.fillStyle = '#ffcf5c'; g.fillRect(w - 4, 0, 4, H); g.restore(); }
  },
  mkFrame() {
    const c = this.frame = mkc(this.vw * this.d, this.vh * this.d), g = c.getContext('2d'); g.scale(this.d, this.d); const vw = this.vw, vh = this.vh, x0 = this.ox, y0 = this.oy, x1 = x0 + W * this.s, y1 = y0 + H * this.s;
    g.fillStyle = '#1b0f14'; g.fillRect(0, 0, vw, vh);
    for (let x = 0; x < vw; x += 26) { const q = g.createLinearGradient(x, 0, x + 26, 0); q.addColorStop(0, '#3f0d17'); q.addColorStop(.5, '#7a1a26'); q.addColorStop(1, '#45101a'); g.fillStyle = q; g.fillRect(x, 0, 26.5, y1); }
    g.fillStyle = '#4a2a1a'; g.fillRect(0, y1, vw, vh - y1); g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = y1 + 16; y < vh; y += 24) g.fillRect(0, y, vw, 1.5); g.fillStyle = '#c98f3f'; g.fillRect(0, y1, vw, 7); g.fillStyle = '#7d5320'; g.fillRect(0, y1 + 7, vw, 3);
    if (x0 > 6) { g.fillStyle = '#c98f3f'; g.fillRect(x0 - 7, y0 - 7, W * this.s + 14, H * this.s + 7); }
    if (y0 > 50) { g.fillStyle = '#c98f3f'; g.fillRect(x0 - 7, y0 - 7, W * this.s + 14, 7); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 2);
  },
};
window.TRender = R; R.PAL = PAL;
})();
