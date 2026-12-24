// Parallax strips (far, mid, near), their moving details and the jumper's hem.
// Everything is in stitches. A strip is SW wide, seamless, with the horizon at row HY of its canvas.
import { Y, chapterYarn, box, dot, poly, ellipse, disc, line, motif, canvasOf, rand, MOTIFS } from './yarn.js';
import { PLACES } from './places.js';

export const SW = 400;
const HY = 150, SH = 190;
export const PARALLAX = { far: 0.12, mid: 0.3, near: 0.55 };
const HORIZON = { far: -6, mid: 40, near: 132 };        // world u relative to the platform line

// ---------- building blocks (y = 0 is the strip's horizon, negative is up) ----------
export function gable(g, x, base, w, h, wall, roof, win, o = {}) {
  const rh = Math.round(w * (o.pitch || 0.45));
  box(g, x, base - h, w, h + 30, wall);
  poly(g, [[x - 3, base - h], [x + w / 2, base - h - rh], [x + w + 3, base - h]], roof);
  if (o.snow !== false) {
    line(g, x - 3, base - h - 1, x + w / 2 - 1, base - h - rh, o.snowC || Y.snowShade, 2);
    line(g, x + w / 2 - 1, base - h - rh, x + w + 2, base - h - 1, o.snowC || Y.snowShade, 2);
  }
  if (o.chimney) { box(g, x + w - 8, base - h - rh, 5, rh - 2, o.chimney); box(g, x + w - 9, base - h - rh - 2, 7, 2, Y.snowShade); }
  const r = rand(x * 7 + h);
  for (let j = base - h + 4; j < base - 6; j += 10) for (let i = x + 4; i < x + w - 6; i += 9) {
    const lit = r() < (o.lit ?? 0.7);
    box(g, i, j, 5, 6, lit ? win : roof);
    if (lit) { box(g, i + 2, j, 1, 6, wall); box(g, i, j + 6, 5, 1, o.snowC || Y.snowShade); }
  }
}
function schwibbogen(g, x, y) {                       // candle arch in a lit window (13 x 9)
  box(g, x - 7, y - 10, 15, 12, '#2B2030');
  motif(g, ['....fffff....', '..ff..y..ff..', '.f..y.y.y..f.', '.f..w.w.w..f.', 'f...w.w.w...f', 'fbbbbbbbbbbbf'], x - 6, y - 6, '#D99A55', { y: '#FFE27A', w: Y.cream, b: '#B7763F' });
}
export function fir(g, x, base, h, c, dark, snow) {
  const tiers = 4;
  box(g, x - 1, base - 4, 3, 12, '#4A2F21');
  for (let i = tiers - 1; i >= 0; i--) {
    const top = base - h + (i * h) / (tiers + 1.3), w = h * (0.14 + i * 0.07), b = top + h * 0.36;
    poly(g, [[x + 0.5, top], [x + w + 1, b], [x - w, b]], c);
    if (dark) poly(g, [[x + 0.5, top], [x + w + 1, b], [x + 1, b]], dark);
    if (snow) poly(g, [[x + 0.5, top], [x + w * 0.5, top + h * 0.16], [x + w * 0.2, top + h * 0.13], [x - w * 0.1, top + h * 0.18], [x - w * 0.5, top + h * 0.15]], snow);
  }
}
export function bareTree(g, x, base, h, c) {
  box(g, x, base - h * 0.6, 2, h * 0.6 + 8, c);
  for (const [a, b, d, e] of [[0, 0.45, -0.3, 0.72], [1, 0.5, 0.32, 0.8], [0, 0.6, -0.16, 0.98], [1, 0.6, 0.14, 1.0], [0, 0.3, -0.34, 0.45], [1, 0.34, 0.3, 0.55]]) line(g, x + a, base - h * b, x + d * h, base - h * e, c);
}
const hill = (g, cx, base, rx, ry, c) => ellipse(g, cx, base, rx, ry, c);
export function bunting(g, x0, x1, y, sag, colours, wire) {
  const n = Math.max(2, Math.round((x1 - x0) / 6));
  let px = x0, py = y;
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, yy = y + Math.sin(t * Math.PI) * sag;
    line(g, px, py, x, yy, wire);
    if (i < n) box(g, x - 1, yy + 1, 2, 2, colours[i % colours.length]);
    px = x; py = yy;
  }
}
const BULBS = ['#FFD75E', '#FF7A6B', '#86E0B0', '#8FC8FF'];
export function gnome(g, x, base, coat) {
  motif(g, ['....h....', '...hh....', '...hhh...', '..hhhhh..', '.hhhhhhh.', '..fefef..', '.bbbnbbb.', '.cbbbbbc.', 'ccbbbbbcc', 'f.ccbcc.f', '..cc.cc..', '..kk.kk..'], x - 4, base - 12, null,
    { h: '#B5332E', f: '#E8B28C', e: Y.ink, n: '#E08A7A', b: Y.white, c: coat, k: '#3A2A20' });
  box(g, x - 1, base - 13, 3, 1, Y.white);
}
export function snowman(g, x, base) {
  disc(g, x, base - 7, 8, Y.snow); disc(g, x, base - 19, 6, Y.snow); disc(g, x, base - 29, 4.5, Y.snow);
  box(g, x - 4, base - 38, 9, 6, Y.ink); box(g, x - 6, base - 33, 13, 2, Y.ink);
  dot(g, x - 2, base - 30, Y.ink); dot(g, x + 1, base - 30, Y.ink); box(g, x, base - 28, 6, 2, Y.orange);
  box(g, x - 5, base - 25, 11, 2, '#2C9A6B'); box(g, x + 3, base - 23, 3, 6, '#2C9A6B');
  for (let i = 0; i < 3; i++) dot(g, x, base - 21 + i * 4, Y.ink);
  line(g, x - 6, base - 20, x - 13, base - 27, '#6B4528'); line(g, x + 6, base - 20, x + 13, base - 24, '#6B4528');
}
export function sledge(g, x, base) {
  motif(g, ['..wwwwwwwwwwww.', '..b..b....b..b.', '..b..b....b..b.', 'r.rrrrrrrrrrrrr', 'r............r.', '.rrrrrrrrrrrrr.'], x, base - 6, null, { w: '#C9925A', b: '#8A5532', r: '#A92F35' });
}

// ---------- the six chapters ----------
const STRIPS = {
  1: {
    far(g, c) {
      hill(g, 90, 26, 150, 40, c.farDark); hill(g, 300, 30, 170, 34, c.farDark);
      let x = 4;
      const r = rand(11);
      while (x < 392) {
        const w = 22 + Math.floor(r() * 16), h = 20 + Math.floor(r() * 26);
        gable(g, x, 6, w, h, r() < 0.5 ? c.far : '#80658A', c.farDark, '#F2BE72', { lit: 0.45, chimney: r() < 0.5 ? c.farDark : null, snowC: '#C9B8CC' });
        x += w + 4 + Math.floor(r() * 14);
        if (r() < 0.5) { bareTree(g, x, 6, 34 + r() * 16, c.farDark); x += 12; }
      }
      box(g, 0, 6, SW, 40, c.far);
    },
    mid(g, c) {
      const H = [[10, 58, 46, '#59568A'], [126, 46, 60, '#63507A'], [232, 66, 40, '#4E5C86'], [334, 48, 52, '#59568A']];
      for (const [x, w, h, wall] of H) {
        gable(g, x, 0, w, h, wall, c.midDark, c.win, { chimney: '#7A4550', snowC: '#DDD6E6' });
        schwibbogen(g, x + (w >> 1), -10);
        bunting(g, x - 2, x + w + 2, -h + 1, 3, BULBS, '#2A2540');
      }
      bunting(g, 68, 126, -36, 9, BULBS, '#2A2540'); bunting(g, 172, 232, -34, 11, BULBS, '#2A2540');
      bareTree(g, 96, 2, 50, c.midDark); fir(g, 200, 2, 44, '#2F5468', '#27465A', '#CFD8E4'); bareTree(g, 314, 2, 44, c.midDark);
      // washing line with a forgotten Christmas jumper and mittens
      box(g, 90, -26, 1, 28, '#2A2540'); line(g, 90, -26, 126, -24, '#2A2540');
      motif(g, ['r..rrr..r', 'rrrrrrrrr', 'rrwrwrwrr', '.rrrwrrr.', '.rwrwrwr.', '.rrrrrrr.', '.ggggggg.'], 95, -24, null, { r: '#A92F35', w: Y.cream, g: '#2E7D55' });
      motif(g, ['bb.', 'bbb', 'bbb', '.bb', '.ww'], 110, -23, null, { b: '#4C6FB0', w: Y.cream });
      motif(g, ['.bb', 'bbb', 'bbb', 'bb.', 'ww.'], 116, -23, null, { b: '#4C6FB0', w: Y.cream });
      box(g, 0, 0, SW, 40, c.mid);
      for (let x = 0; x < SW; x += 8) ellipse(g, x + 4, 1, 6, 3, c.mid);
    },
    near(g, c) {
      for (let x = 0; x < SW; x += 11) disc(g, x + 5, 2 + (x % 3), 7 + (x % 5), c.near);
      box(g, 0, 2, SW, 45, c.near);
      for (let x = 3; x < SW; x += 13) { dot(g, x, 6 + (x % 9), c.nearDark); box(g, x + 4, 12 + (x % 7), 2, 1, '#46786F'); }
      for (let x = 0; x < SW; x += 11) box(g, x + 2, -6 + (x % 5), 5, 1, '#9DB4BC');
      gnome(g, 42, -3, '#2F6B9A'); gnome(g, 56, -2, '#6A8F3A');
      snowman(g, 126, -1);
      // wheelie bins with snow lids
      for (const [x, col] of [[186, '#4A4A56'], [200, '#2F5E8A']]) { box(g, x, -18, 11, 20, col); box(g, x - 1, -21, 13, 3, Y.snow); box(g, x + 2, -14, 1, 12, '#00000040'); disc(g, x + 2, 2, 2, Y.ink); }
      // bird feeder with a robin
      box(g, 262, -22, 2, 24, '#6E4428'); box(g, 255, -24, 16, 2, '#8A5532');
      poly(g, [[252, -32], [263, -40], [274, -32]], '#A8433A'); box(g, 253, -33, 21, 1, Y.snow); box(g, 256, -31, 1, 7, '#8A5532'); box(g, 269, -31, 1, 7, '#8A5532');
      motif(g, ['.bb.', 'kbbb', '.rrb', '..r.'], 260, -28, null, { b: '#6E4A33', k: Y.ink, r: '#E5693C' });
      sledge(g, 318, -1);
      gnome(g, 372, -2, '#8A4A8A');
    },
  },
  2: {
    far(g, c) {
      // church with tower
      gable(g, 210, 8, 50, 40, c.far, c.farDark, '#E5A94E', { lit: 0.5, snowC: '#8C949C' });
      box(g, 262, -66, 18, 80, c.far); poly(g, [[260, -66], [271, -98], [282, -66]], c.farDark); box(g, 270, -106, 2, 9, Y.gold); box(g, 268, -103, 6, 1, Y.gold);
      disc(g, 271, -54, 4, Y.cream); line(g, 271, -54, 271, -57, Y.ink); line(g, 271, -54, 273, -54, Y.ink);
      let x = 296;
      const r = rand(23);
      while (x < 590) { const w = 20 + Math.floor(r() * 16); if (x % SW < 70 || x % SW > 130) gable(g, x % SW, 8, w, 18 + Math.floor(r() * 24), c.far, c.farDark, '#E5A94E', { lit: 0.4, snowC: '#8C949C' }); x += w + 5; if (x % SW > 190 && x % SW < 290 && x > 400) x = 690; }
      // ferris wheel stand (the wheel itself turns)
      line(g, 100, -52, 82, 8, c.farDark, 3); line(g, 100, -52, 116, 8, c.farDark, 3);
      box(g, 0, 8, SW, 40, c.far);
      const r2 = rand(61);                      // warm lights, soft at the rim
      for (let i = 0; i < 34; i++) {
        const lx = Math.round(r2() * (SW - 16)) + 8, ly = Math.round(-6 - r2() * 34), rad = 2 + Math.floor(r2() * 3);
        const col = ['#FFC96B', '#FF9E5E', '#FFE3A0'][i % 3];
        for (let y = -rad - 2; y <= rad + 2; y++) for (let x = -rad - 2; x <= rad + 2; x++) {
          const d = Math.hypot(x, y);
          if (d <= rad - 0.5 || (d <= rad + 1.5 && (x + y) & 1)) dot(g, lx + x, ly + y, col);
        }
      }
    },
    mid(g, c) {
      const stall = (x, w, a) => {
        box(g, x + 2, -22, w - 4, 24, c.midDark);
        box(g, x + 5, -19, w - 10, 11, '#8A5A2E'); box(g, x + 5, -19, w - 10, 1, c.win);
        for (let i = x + 8; i < x + w - 8; i += 6) { disc(g, i, -11, 2, i % 12 < 6 ? '#D99A55' : '#C8452F'); dot(g, i, -18, '#FFE9A0'); }
        box(g, x, -9, w, 3, '#8A5A36'); box(g, x + 3, -6, w - 6, 8, c.midDark);
        for (let i = 0; i < w + 4; i++) { const s = (i / 5 | 0) % 2 ? '#D8CDBE' : a; box(g, x - 2 + i, -32 + Math.abs(i - (w + 4) / 2) * 6 / (w + 4), 1, 8, s); if (i % 5 && i % 5 < 4) dot(g, x - 2 + i, -24 + Math.abs(i - (w + 4) / 2) * 6 / (w + 4), s); }
        bunting(g, x - 2, x + w + 2, -23, 2, ['#FFD75E', '#FFE9A0'], '#222');
      };
      stall(12, 50, '#A8403A'); stall(96, 44, '#2E6B57'); stall(236, 56, '#A8403A'); stall(330, 46, '#3E5C8A');
      bunting(g, 62, 96, -34, 8, BULBS, '#1A1D26'); bunting(g, 290, 330, -34, 8, BULBS, '#1A1D26'); bunting(g, 376, 412, -34, 7, BULBS, '#1A1D26');
      // pyramid base (the wings and figures turn)
      for (const [y, w] of [[-2, 40], [-20, 30], [-38, 22]]) { box(g, 185 - w / 2, y, w, 3, '#8A5A36'); box(g, 185 - w / 2, y - 1, w, 1, '#D99A55'); }
      for (const x of [170, 199]) box(g, x, -38, 2, 38, '#6E4428');
      box(g, 184, -62, 2, 24, '#6E4428');
      box(g, 0, 2, SW, 40, c.mid);
      for (let x = 3; x < SW; x += 7) dot(g, x, 5 + (x % 6), '#565D69');
    },
    near(g, c) {
      // a queue of legs with paper bags
      const person = (x, coat, leg, bag) => {
        box(g, x, -40, 11, 20, coat); box(g, x - 1, -36, 1, 14, coat); box(g, x + 11, -36, 1, 14, coat);
        box(g, x + 1, -20, 3, 18, leg); box(g, x + 7, -20, 3, 18, leg); box(g, x, -3, 5, 3, c.nearDark); box(g, x + 6, -3, 5, 3, c.nearDark);
        box(g, x + 1, -41, 9, 2, '#D8CDBE');
        if (bag) { box(g, x + 10, -25, 8, 9, '#B08A5E'); line(g, x + 12, -26, x + 14, -29, '#D8CDBE'); line(g, x + 14, -29, x + 16, -26, '#D8CDBE'); }
      };
      person(20, '#3E4A66', '#20232E', true); person(42, '#5A3E4E', '#2C2A38', false); person(62, '#3F5A4E', '#20232E', true);
      // Glühwein sign with a steaming mug
      box(g, 142, -30, 2, 32, '#6E4428'); box(g, 124, -52, 39, 22, '#A92F35'); box(g, 126, -50, 35, 18, '#741F2B');
      motif(g, ['.wwwwwww..', '.wrrrrrwww', '.wrwwwrw.w', '.wrrrrrwww', '.wwwwwww..', '..wwwww...'], 138, -46, null, { w: Y.cream, r: '#C8452F' });
      line(g, 141, -47, 140, -49, Y.cream); line(g, 145, -47, 146, -49, Y.cream);
      // the mulled wine van
      box(g, 214, -34, 56, 30, '#B7B0A2'); box(g, 270, -26, 16, 22, '#B7B0A2'); box(g, 273, -23, 10, 8, '#3C5A6E');
      box(g, 214, -16, 72, 4, '#A92F35'); box(g, 222, -30, 30, 12, '#2E2A36'); box(g, 224, -28, 26, 8, '#FFBE4F');
      for (let i = 0; i < 7; i++) box(g, 220 + i * 5, -34, 5, 4, i % 2 ? Y.cream : '#C8452F');
      disc(g, 228, -3, 5, Y.ink); disc(g, 270, -3, 5, Y.ink); disc(g, 228, -3, 2, Y.grey); disc(g, 270, -3, 2, Y.grey);
      person(318, '#4A4458', '#23212E', true); person(344, '#2F4A5E', '#20232E', false); person(366, '#6A4A38', '#2A2420', true);
      box(g, 0, 0, SW, 50, c.near);
      for (let x = 0; x < SW; x += 9) box(g, x + (x % 4), 4 + (x % 11), 3, 1, '#333848');
    },
  },
  3: {
    far(g, c) {
      hill(g, 60, 18, 110, 56, c.far); hill(g, 230, 14, 130, 72, c.farDark); hill(g, 360, 18, 100, 48, c.far);
      for (let x = 6; x < SW; x += 13) fir(g, x, -8 - Math.round(Math.sin(x / 33) * 16), 16 + (x % 7), c.farDark);
      poly(g, [[150, -48], [230, -59], [262, -44], [228, -55]], '#B9D4D6');
      box(g, 0, 6, SW, 40, c.far);
      // frozen lake
      ellipse(g, 110, 12, 74, 7, '#B7D8DD'); line(g, 70, 11, 96, 11, Y.white); line(g, 120, 15, 150, 15, Y.white); line(g, 100, 9, 108, 14, '#8FBCC6');
    },
    mid(g, c) {
      const r = rand(37);
      for (let x = 8; x < SW; x += 22 + Math.floor(r() * 12)) {
        if ((x > 108 && x < 172) || (x > 262 && x < 322)) continue;
        fir(g, x, 2, 38 + Math.floor(r() * 34), c.mid, c.midDark, '#D5E6E8');
      }
      // raised hide
      line(g, 122, 2, 130, -34, '#5E3D27', 2); line(g, 160, 2, 150, -34, '#5E3D27', 2); line(g, 126, -12, 154, -28, '#5E3D27');
      box(g, 126, -52, 30, 18, '#7A5033'); box(g, 133, -48, 14, 8, c.midDark); poly(g, [[121, -52], [141, -62], [162, -52]], '#5E3D27'); line(g, 121, -53, 141, -63, Y.snow, 2); line(g, 141, -63, 161, -53, Y.snow, 2);
      for (let y = -30; y < 0; y += 5) box(g, 144, y, 9, 1, '#8A5E3C');
      // deer body (the head turns)
      box(g, 278, -20, 22, 10, '#8A5A3A'); box(g, 298, -20, 4, 5, Y.cream);
      for (const x of [279, 284, 294, 298]) box(g, x, -10, 2, 12, '#6E452C');
      box(g, 0, 2, SW, 40, c.mid);
      for (let x = 0; x < SW; x += 14) ellipse(g, x + 7, 3, 11, 3, c.mid);
      for (let x = 0; x < SW; x += 14) box(g, x + 3, 0, 8, 1, '#B9D4D6');
    },
    near(g, c) {
      for (let x = 0; x < SW; x += 24) ellipse(g, x + 12, 4, 18, 6 + (x % 5), c.near);
      box(g, 0, 4, SW, 46, c.near);
      for (let x = 0; x < SW; x += 24) box(g, x + 6, -2 - (x % 5) / 2, 11, 1, '#86AAAE');
      // smoking incense figures
      const smoker = (x, coat) => {
        motif(g, ['....kkkkk....', '....kkkkk....', '...kkkkkkk...', '.....fff.....', '....fefef....', '....wwnww....', '...wwwwwww...', '..cccwowccc..', '..cccccccccpp', '..ccgccgcc..p', '..cccccccccpp', '...ccccccc...', '...ll...ll...', '...ll...ll...', '..bbbbbbbbb..'], x, -13, null,
          { k: '#33272E', f: '#E8B28C', e: Y.ink, n: '#E08A7A', w: Y.cream, o: '#3A2A20', c: coat, g: Y.gold, p: '#8A5532', l: '#2E3448', b: '#B7763F' });
      };
      smoker(58, '#A92F35'); smoker(236, '#2F6B9A');
      // stump with mushrooms
      box(g, 150, -9, 16, 13, '#6E4428'); ellipse(g, 158, -9, 8, 2.5, '#D9A86C'); ellipse(g, 158, -9, 4, 1.2, '#A5683A');
      motif(g, ['.rrr.', 'rwrwr', '..c..', '..c..'], 170, -2, null, { r: '#D24B45', w: Y.white, c: Y.cream });
      // feeding rack
      line(g, 318, 2, 342, -24, '#6E4428', 2); line(g, 350, 2, 326, -24, '#6E4428', 2); box(g, 316, -20, 36, 2, '#8A5532');
      for (let x = 320; x < 348; x += 3) line(g, x, -20, x + 2, -10, '#D9B25E');
      poly(g, [[310, -22], [334, -34], [358, -22]], '#5E3D27'); line(g, 310, -23, 334, -35, Y.snow, 2); line(g, 334, -35, 357, -23, Y.snow, 2);
    },
  },
  4: {
    far(g, c) {
      const r = rand(41);
      let x = 0;
      while (x < SW - 12) {
        const w = 18 + Math.floor(r() * 24), h = 14 + Math.floor(r() * 34);
        gable(g, x, 14, w, h, c.far, c.farDark, '#E8B450', { lit: 0.28, snowC: '#6E62A8', pitch: r() * 0.4 });
        x += w + 2;
      }
      box(g, 0, 14, SW, 40, c.far);
    },
    mid(g, c) {
      // church tower
      box(g, 180, -72, 24, 90, c.mid); box(g, 198, -72, 6, 90, c.midDark);
      poly(g, [[176, -72], [192, -112], [208, -72]], '#4B7F77'); box(g, 191, -120, 2, 9, Y.gold); box(g, 188, -117, 8, 1, Y.gold);
      disc(g, 192, -58, 7, Y.cream); line(g, 192, -58, 192, -63, Y.ink); line(g, 192, -58, 195, -56, Y.ink);
      box(g, 188, -42, 8, 14, c.midDark); box(g, 189, -40, 6, 12, c.win); box(g, 192, -40, 1, 12, c.midDark);
      for (const [x, w, h] of [[4, 56, 28], [70, 44, 44], [122, 50, 22], [214, 40, 36], [262, 62, 24], [334, 50, 40]]) {
        gable(g, x, 6, w, h, c.mid, c.midDark, c.win, { chimney: '#5A3458', snowC: '#A9A3D6', lit: 0.5 });
      }
      box(g, 0, 6, SW, 40, c.mid);
    },
    near(g, c) {
      for (let x = 0; x < SW; x += 80) { poly(g, [[x, 6], [x + 24, -14], [x + 56, -14], [x + 80, 6]], c.near); line(g, x + 24, -15, x + 56, -15, '#8D88C0', 2); }
      box(g, 0, 6, SW, 44, c.near);
      for (let x = 4; x < SW; x += 9) for (let y = 8; y < 36; y += 7) box(g, x + (y % 2) * 4, y, 4, 1, '#1E1A40');
      const chimney = (x, h) => { box(g, x, -h, 14, h, '#4A2440'); box(g, x - 2, -h - 3, 18, 3, '#6B3458'); box(g, x - 2, -h - 5, 18, 2, '#D8D2F0'); for (let y = -h + 3; y < -12; y += 4) box(g, x + (y % 8 ? 1 : 7), y, 5, 1, '#6B3458'); };
      chimney(36, 36); chimney(206, 30); chimney(340, 42);
      const aerial = (x, h) => { box(g, x, -h - 10, 1, h, '#8D88C0'); for (let i = 0; i < 4; i++) box(g, x - 5 + i, -h - 10 + i * 4, 11 - i * 2, 1, '#8D88C0'); };
      aerial(104, 34); aerial(290, 28); aerial(386, 22);
      // a row of sleeping pigeons
      for (let i = 0; i < 5; i++) motif(g, ['.gg...', 'gkg...', '.gggg.', '.ggggg', '..wwg.', '..o.o.'], 134 + i * 9, -20, null, { g: i === 3 ? '#B7B2D8' : '#77739E', k: '#D8D2F0', w: '#5C5884', o: '#C8705A' });
    },
  },
  5: {
    far(g, c) {
      box(g, 0, -150, SW, 200, c.far);
      for (let x = 0; x < SW; x += 20) {
        box(g, x, -150, 6, 200, c.farDark);
        for (let y = -146; y < 20; y += 18) motif(g, ['.#.', '###', '.#.'], x + 11, y + (x % 40 ? 9 : 0), '#86504A');
      }
      // windows showing the night outside
      for (const x of [56, 256]) {
        box(g, x - 3, -97, 58, 68, '#C28A4E'); box(g, x, -94, 52, 62, '#1E2A55');
        for (let i = 0; i < 26; i++) { const r = rand(x + i); dot(g, x + 1 + r() * 50, -93 + r() * 46, '#8FA0D8'); }
        fir(g, x + 12, -34, 30, '#2E4468', null, '#AFC0E0'); gable(g, x + 26, -36, 20, 14, '#2A3560', '#1A2040', '#FFC94F', { snowC: '#AFC0E0' });
        box(g, x, -38, 52, 6, '#DDE6F4');
        box(g, x + 25, -94, 2, 62, '#C28A4E'); box(g, x, -66, 52, 2, '#C28A4E'); box(g, x - 5, -30, 62, 4, '#D79B55');
        for (const [sx, dir] of [[x - 12, 1], [x + 52, -1]]) { box(g, sx, -103, 12, 74, '#7B2D3A'); for (let i = 2; i < 12; i += 4) box(g, sx + i, -101, 1, 70, '#5E2130'); box(g, sx, -62 + dir, 12, 3, Y.gold); }
      }
    },
    mid(g, c) {
      const shelf = (x, y, w) => { box(g, x, y, w, 3, '#9A6433'); box(g, x, y, w, 1, '#C28A4E'); box(g, x + 3, y + 3, 2, 4, '#6E4428'); box(g, x + w - 5, y + 3, 2, 4, '#6E4428'); };
      shelf(116, -56, 76);
      // nutcracker
      motif(g, ['..kkkkk..', '..kyyyk..', '..kkkkk..', '..ffefe..', '..wwwww..', '..wkkkw..', 'rrrwwwrrr', 'r.rrgrr.r', 'r.rrgrr.r', 'f.yyyyy.f', '..bb.bb..', '..bb.bb..', '..kk.kk..', '.kkk.kkk.'], 122, -70, null, { k: '#26202A', y: Y.gold, f: '#E8B28C', e: Y.ink, w: Y.cream, r: '#A92F35', g: Y.gold, b: '#2F4A8A' });
      // advent wreath with four candles
      ellipse(g, 158, -59, 15, 4, '#2E6B4C'); for (let i = 0; i < 4; i++) { const x = 147 + i * 7; box(g, x, -68 + (i % 2), 3, 9, i % 2 ? '#C8452F' : '#A92F35'); dot(g, x + 1, -70 + (i % 2), '#FFC83D'); dot(g, x + 1, -71 + (i % 2), '#FFF1C4'); }
      for (let x = 146; x < 172; x += 5) dot(g, x, -58, '#E5504C');
      // wall clock case (hands are moving parts)
      disc(g, 216, -80, 13, '#6E4428'); disc(g, 216, -80, 10, Y.cream); for (let i = 0; i < 12; i++) dot(g, 216 + Math.sin(i * Math.PI / 6) * 8, -80 - Math.cos(i * Math.PI / 6) * 8, '#59331F'); box(g, 212, -68, 8, 10, '#6E4428');
      shelf(8, -48, 34); box(g, 12, -62, 8, 14, '#4C6FB0'); box(g, 22, -58, 10, 10, '#2F7D74'); box(g, 26, -58, 2, 10, Y.gold);
      shelf(330, -58, 56); // gingerbread house
      box(g, 340, -72, 22, 14, '#9A5A2E'); poly(g, [[336, -72], [351, -84], [366, -72]], '#7A4424'); line(g, 336, -73, 351, -85, Y.cream, 2); line(g, 351, -85, 365, -73, Y.cream, 2); box(g, 348, -68, 6, 10, '#59331F'); box(g, 342, -68, 4, 4, '#FFCE66'); box(g, 356, -68, 4, 4, '#FFCE66');
      box(g, 0, 4, SW, 40, c.mid);
      for (let x = 0; x < SW; x += 34) box(g, x, 6, 1, 38, c.midDark);
      box(g, 0, 2, SW, 3, '#6E3A38');
      // mistletoe hanging from a thread
      for (const x of [76, 300]) { box(g, x, -150, 1, 36, '#5E2130'); motif(g, ['.r...r.', '.rr.rr.', 'ggrrrgg', 'gggggggg', 'g.gwg.g', '..g.g..'], x - 3, -114, null, { r: '#A92F35', g: '#4E8A3E', w: Y.white }); }
    },
    near(g, c) {
      // sofa
      box(g, 14, -26, 90, 30, '#5E2A48'); box(g, 8, -18, 12, 24, '#6E3556'); box(g, 100, -18, 12, 24, '#6E3556'); box(g, 18, -10, 84, 4, '#7A3F62');
      for (let x = 24; x < 100; x += 20) motif(g, MOTIFS.flake, x, -23, '#8E5576');
      motif(g, ['wwwwwwwwwww', 'wgwrwgwrwgw', 'wwwwwwwwwww', 'rgrgrgrgrgr'], 62, -30, null, { w: Y.cream, g: '#2E7D55', r: '#A92F35' });
      // nativity scene, one sheep on its back
      box(g, 150, -30, 56, 3, '#8A5532'); poly(g, [[146, -30], [178, -48], [210, -30]], '#B7763F'); box(g, 152, -27, 2, 27, '#6E4428'); box(g, 202, -27, 2, 27, '#6E4428');
      motif(g, ['...y...', '.yyyyy.', '..yyy..', '.y...y.'], 175, -56, Y.gold);
      motif(g, ['..ff..', '..ff..', '.bbbb.', 'bbbbbb', '.bbbb.', 'bbbbbb'], 160, -12, null, { f: '#E8B28C', b: '#4C6FB0' });
      motif(g, ['..ff..', '..ff..', '.rrrr.', 'rrrrrr', '.rrrr.', 'rrrrrr'], 188, -12, null, { f: '#E8B28C', r: '#8A5532' });
      motif(g, ['..ff..', 'yyyyyy', '.hhhh.'], 173, -9, null, { f: '#E8B28C', y: '#D9B25E', h: '#8A5532' });
      motif(g, ['k.k..k.k', '.k....k.', 'wwwwwww.', 'wwwwwwkk', '.wwwww..'], 210, -5, null, { k: '#3A2A30', w: Y.cream });
      // bunter Teller
      ellipse(g, 262, -8, 20, 5, '#A92F35'); ellipse(g, 262, -9, 17, 3, '#741F2B');
      for (const [x, col] of [[250, '#D9A05C'], [256, '#8A4B2A'], [262, Y.orange], [268, '#D9A05C'], [273, '#8A4B2A']]) { disc(g, x, -12, 3, col); dot(g, x, -13, Y.cream); }
      motif(g, MOTIFS.star, 259, -22, '#D9A05C');
      box(g, 240, -3, 44, 4, '#8A5B33'); box(g, 243, 1, 3, 8, '#634022'); box(g, 278, 1, 3, 8, '#634022');
      // the tree's lower branch with presents
      box(g, 326, -20, 22, 22, '#2F7D74'); box(g, 336, -20, 3, 22, Y.gold); box(g, 352, -13, 16, 15, '#A92F35'); box(g, 359, -13, 3, 15, Y.cream);
      box(g, 0, 2, SW, 50, c.near);
      for (let x = 0; x < SW; x += 6) box(g, x, 8 + (x % 12), 2, 2, '#4A2A3A');
      box(g, 0, 2, SW, 2, '#6A3A4E');
    },
  },
  6: {
    far(g, c) {
      const r = rand(61);
      let x = 0;
      while (x < SW - 14) { const w = 22 + Math.floor(r() * 20); gable(g, x, 10, w, 12 + Math.floor(r() * 30), c.far, c.farDark, '#D6A85E', { lit: 0.22, snowC: '#9896A0' }); x += w + 6; }
      for (const [cx, h] of [[120, 92], [318, 74]]) { box(g, cx, -h, 2, h, '#8A7A5A'); box(g, cx - 12, -h, 52, 2, '#8A7A5A'); line(g, cx, -h - 7, cx + 36, -h, '#8A7A5A'); line(g, cx + 30, -h, cx + 30, -h + 20, c.farDark); box(g, cx + 27, -h + 20, 7, 5, '#A87A5A'); }
      box(g, 0, 10, SW, 40, c.far);
    },
    mid(g, c) {
      for (const x of [20, 116, 164, 300, 368]) {       // thrown-out trees at the kerb
        line(g, x, 2, x + 20, -30, '#4A3A30', 2);
        for (let i = 0; i < 6; i++) { line(g, x + 3 + i * 3, -2 - i * 5, x - 4 + i * 3, -8 - i * 5, '#77683E'); line(g, x + 3 + i * 3, -2 - i * 5, x + 12 + i * 3, -2 - i * 4, '#77683E'); }
        line(g, x + 14, -20, x + 17, -16, '#C9C4B4'); line(g, x + 7, -10, x + 8, -5, '#C9C4B4');
      }
      for (const [x, w, h] of [[52, 46, 30], [208, 54, 38]]) gable(g, x, 0, w, h, c.mid, c.midDark, '#FFC76A', { lit: 0.4, snowC: '#BEBCC4' });
      // bottle bank
      box(g, 262, -24, 24, 26, '#4F6E5A'); ellipse(g, 274, -24, 12, 6, '#4F6E5A'); disc(g, 268, -17, 3, '#1E2A22'); disc(g, 280, -17, 3, '#1E2A22'); motif(g, MOTIFS.bottle, 290, -6, '#6E9A72');
      box(g, 0, 2, SW, 40, c.mid);
    },
    near(g, c) {
      box(g, 0, 4, SW, 46, c.near);
      for (let x = 0; x < SW; x += 16) box(g, x, 4, 15, 3, '#77767E');
      for (const [x, w, h] of [[30, 20, 14], [54, 12, 10], [228, 26, 18]]) { box(g, x, 4 - h, w, h, '#8A6A48'); box(g, x + (w >> 1) - 1, 4 - h, 2, h, '#B89A70'); box(g, x, 4 - h, w, 1, '#B89A70'); }
      // raclette pan left on a chair
      box(g, 130, -12, 24, 3, '#3A3A44'); box(g, 154, -11, 10, 2, '#1E1E26'); box(g, 132, -14, 20, 2, '#F2C14E'); box(g, 134, -15, 8, 1, '#F2C14E'); box(g, 132, -9, 2, 13, '#6E4428'); box(g, 150, -9, 2, 13, '#6E4428');
      // glass bank and a spent firework
      box(g, 320, -18, 20, 22, '#5A6A8A'); box(g, 318, -22, 24, 4, '#46546E'); disc(g, 330, -10, 3, Y.ink);
      line(g, 370, 4, 382, -20, '#C9925A'); box(g, 380, -28, 6, 10, '#A8504A'); dot(g, 383, -30, '#D9B25E');
    },
  },
};

// colour laid over each strip (atmosphere far away, shadow up close)
const VEIL = {
  1: { far: 'rgba(190,140,185,.30)', mid: 'rgba(96,84,160,.22)', near: 'rgba(40,70,110,.24)' },
  2: { far: 'rgba(120,90,160,.20)', mid: 'rgba(80,50,110,.14)', near: 'rgba(46,30,70,.20)' },
  3: { far: 'rgba(100,170,190,.26)', mid: 'rgba(40,110,130,.22)', near: 'rgba(16,62,74,.26)' },
  4: { far: 'rgba(80,60,140,.28)', mid: 'rgba(44,32,92,.20)', near: 'rgba(20,14,48,.22)' },
  5: { far: 'rgba(180,90,60,.14)', mid: 'rgba(130,56,46,.16)', near: 'rgba(70,24,34,.34)' },
  6: { far: 'rgba(130,130,170,.24)', mid: 'rgba(80,76,112,.20)', near: 'rgba(46,44,66,.22)' },
};
const cache = new Map();
function strip(ch, layer) {
  const key = ch + layer;
  let c = cache.get(key);
  if (!c) {
    if (cache.size >= 9) for (const k of [...cache.keys()].slice(0, 3)) cache.delete(k);
    const yarn = chapterYarn(ch);
    c = canvasOf(SW, SH, (g) => {
      for (const dx of [-SW, 0, SW]) { g.setTransform(1, 0, 0, 1, dx, HY); STRIPS[ch][layer](g, yarn); }
      // push the scenery back, so that platforms and actors stay the brightest things
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = VEIL[ch][layer];
      g.fillRect(0, 0, SW, SH);
    });
    cache.set(key, c);
  }
  return c;
}
export function preloadStrips(ch) {
  return ['far', 'mid', 'near'].reduce((p, l) => p.then(() => new Promise((res) => setTimeout(() => { strip(ch, l); res(); }, 0))), Promise.resolve());
}
export const stripStats = () => ({ count: cache.size, bytes: cache.size * SW * SH * 4 });

// ---------- places: one per ordinary door ----------
const HW = 176, HH = 168, HX = 88, HY2 = 160;     // the landmark's canvas and its ground point
const places = new Map();                         // id -> { far, hero, near }, the last few only
function piece(id, name) {
  let set = places.get(id);
  if (!set) {
    if (places.size >= 3) places.delete(places.keys().next().value);
    places.set(id, set = {});
  }
  if (!set[name]) {
    const spec = PLACES[id], hero = name === 'hero';
    set[name] = canvasOf(hero ? HW : SW, hero ? HH : SH, (g) => {
      for (const dx of hero ? [0] : [-SW, 0, SW]) { g.setTransform(1, 0, 0, 1, hero ? HX : dx, hero ? HY2 : HY); spec[name](g); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = spec.veil;
      g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    });
  }
  return set[name];
}
// built ahead in three small portions, a while apart, so that no frame is late
export function preloadPlace(id) {
  if (!PLACES[id]) return;
  ['far', 'hero', 'near'].forEach((name, i) => setTimeout(() => piece(id, name), i * 400));
}
function drawPlace(g, id, cam, view, unit, cols, rows, t, env) {
  const spec = PLACES[id];
  const level = (layer) => Math.round((view.ground + HORIZON[layer] - cam.y * PARALLAX[layer]) / unit);
  const strips = (name, y) => {
    const off = ((Math.floor((cam.x * PARALLAX[name]) / unit) % SW) + SW) % SW;
    const lean = env.storm && name === 'near' ? Math.round(3 + Math.sin(t * 2.3) * 1.5) : 0;
    for (let x = -off; x < cols; x += SW) {
      if (lean) for (let j = 0; j < SH; j += 8) g.drawImage(piece(id, name), 0, j, SW, 8, x + Math.round(lean * Math.max(0, HY - j) / 60), y - HY + j, SW, 8);
      else g.drawImage(piece(id, name), x, y - HY);
    }
  };
  const far = level('far'), mid = level('mid'), near = level('near');
  strips('far', far);
  // the landmark drifts slowly past: it starts a little right of the middle when the door opens
  const period = Math.max(236, cols + 90);
  const x = Math.round(cols * 0.56 - (env.travel * 0.055) / unit);
  const at = ((x + HX) % period + period) % period - HX;
  for (let px = at - period; px < cols + HX; px += period) if (px > -HX) g.drawImage(piece(id, 'hero'), px - HX, mid - HY2 + 6);
  box(g, 0, mid + 5, cols, Math.max(0, rows - mid - 5), spec.ground);
  box(g, 0, mid + 5, cols, 1, spec.groundHi);
  const s = Math.floor((cam.x * 0.3) / unit);
  for (let i = -((s % 23 + 23) % 23); i < cols; i += 23) { box(g, i, mid + 4, 9, 1, spec.groundHi); box(g, i + 11, mid + 11, 7, 1, spec.groundHi); }
  strips('near', near);
  if (near - HY + SH < rows) box(g, 0, near - HY + SH, cols, rows - (near - HY + SH), spec.nearCol);
}

// ---------- moving parts ----------
function ferris(g, cx, cy, t, c) {
  const R = 40, a0 = t * 0.25;
  for (let i = 0; i < 40; i++) { const a = a0 + (i * Math.PI) / 20; dot(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, i % 2 ? c.farDark : (i % 4 ? '#FFD75E' : '#FF7A6B')); dot(g, cx + Math.cos(a) * (R - 2), cy + Math.sin(a) * (R - 2), c.farDark); }
  for (let i = 0; i < 8; i++) {
    const a = a0 + (i * Math.PI) / 4, x = Math.round(cx + Math.cos(a) * R), y = Math.round(cy + Math.sin(a) * R);
    line(g, cx, cy, x, y, c.farDark);
    box(g, x - 3, y + 1, 7, 2, ['#A8605A', '#6E8A7A', '#7A82A8', '#B08A5E'][i % 4]); box(g, x - 3, y + 3, 7, 3, c.farDark); box(g, x - 2, y + 3, 5, 2, '#E5A94E');
  }
  disc(g, cx, cy, 3, Y.gold);
}
function pyramid(g, x, t) {
  for (let i = 0; i < 4; i++) {                     // wings on top, seen from the side
    const a = t * 1.4 + (i * Math.PI) / 2, dx = Math.round(Math.cos(a) * 24), dy = Math.round(Math.sin(a) * 3);
    line(g, x, -63, x + dx, -63 + dy, '#8A5A36'); box(g, x + dx - (dx < 0 ? 0 : 6), -66 + dy, 7, 4, Math.sin(a) > 0 ? '#D99A55' : '#B7763F');
  }
  disc(g, x, -65, 2, Y.gold);
  for (const [y, rx, n, col] of [[-2, 17, 3, ['#A92F35', '#2F6B9A', '#C8872F']], [-20, 12, 3, ['#2E7D55', Y.cream, '#A92F35']]]) {
    for (let i = 0; i < n; i++) {
      const a = t * 0.9 + (i * 2 * Math.PI) / n, fx = Math.round(x + Math.cos(a) * rx);
      motif(g, ['.ff.', '.ff.', 'cccc', 'cccc', '.cc.'], fx - 2, y - 6, null, { f: '#E8B28C', c: col[i] });
    }
  }
  for (const [y, w] of [[-3, 20], [-21, 15], [-39, 11]]) for (const sx of [x - w, x + w - 1]) { box(g, sx, y - 4, 1, 4, Y.cream); dot(g, sx, y - 5 - (Math.floor(t * 7 + sx) % 2), '#FFD75E'); }
}
function deerHead(g, x, y, t) {
  const turned = (t % 7) > 4.2;
  box(g, x, y - 8, 3, 9, '#8A5A3A');
  const rows = turned
    ? ['a.a......a.a', '.aa......aa.', '..a.hhhh.a..', '...ahhhha...', '....hehe....', '....hhhh....', '.....nn.....']
    : ['.a.a........', '.aaa.a.a....', '..a..aaa....', '..ahhhh.....', '...hhehhh...', '...hhhhhhn..'];
  motif(g, rows, turned ? x - 5 : x - 4, y - 13, null, { a: '#C9A878', h: '#8A5A3A', e: Y.ink, n: Y.ink });
}
function smoke(g, x, y, t, c) {
  for (let i = 0; i < 6; i++) { const p = (t * 0.35 + i / 6) % 1; box(g, x + Math.sin(p * 9 + i) * 3 * p + p * 6, y - p * 26, p > 0.5 ? 2 : 1, 1, p > 0.7 ? c : '#C9D8DA'); }
}
function clockHands(g, x, y, door) {
  const min = 40 + Math.max(0, Math.min(4, (door || 20) - 20)) * 5;     // 17:40 .. 18:00
  const h = (17 + min / 60) % 12;
  for (const [a, len] of [[(min % 60) / 60, 8], [h / 12, 5]]) line(g, x, y, x + Math.sin(a * 2 * Math.PI) * len, y - Math.cos(a * 2 * Math.PI) * len, Y.ink);
  dot(g, x, y, '#A92F35');
}
function grittingLorry(g, x, t) {
  box(g, x, -20, 22, 16, '#E58A2E'); box(g, x + 3, -17, 10, 7, '#8FC8E8'); box(g, x + 22, -16, 26, 12, '#C9701E'); poly(g, [[x + 24, -16], [x + 46, -16], [x + 42, -24], [x + 28, -24]], '#E8C58A');
  box(g, x - 6, -8, 6, 6, '#5A5A66'); disc(g, x + 8, -3, 4, Y.ink); disc(g, x + 38, -3, 4, Y.ink);
  box(g, x + 8, -23, 5, 3, Math.floor(t * 4) % 2 ? '#FFD75E' : '#C9701E');
  for (let i = 0; i < 14; i++) { const p = (t * 1.3 + i * 0.173) % 1; dot(g, x + 48 + p * 16, -8 + p * 10 + (i % 3), '#E8C58A'); }
}

function windowWeather(g, x, t, w) {
  if (w !== 'schnee' && w !== 'frost' && w !== 'niesel' && w !== 'sturm') return;
  const r = rand(x + 3);
  for (let i = 0; i < 22; i++) {
    const a = r(), b = r(), fall = (b + t * (w === 'niesel' ? 1.1 : 0.16) * (0.6 + a)) % 1;
    const px = x + 1 + ((a * 50 + (w === 'sturm' ? t * 30 : Math.sin(t + i) * 2)) % 50);
    if (w === 'niesel') line(g, px, -93 + fall * 52, px - 1, -90 + fall * 52, '#8FA8E0');
    else dot(g, px, -93 + fall * 54, Y.white);
  }
}
function dynamic(g, ch, layer, ox, oy, t, env) {   // ox, oy: screen position of the strip origin
  g.save(); g.translate(ox, oy);
  const c = chapterYarn(ch);
  if (ch === 2 && layer === 'far') ferris(g, 100, -52, t, c);
  if (ch === 2 && layer === 'mid') pyramid(g, 185, t);
  if (ch === 3 && layer === 'mid') deerHead(g, 277, -20, t);
  if (ch === 3 && layer === 'near') { smoke(g, 71, -6, t, c.sky[3]); smoke(g, 249, -6, t + 0.4, c.sky[3]); }
  if (ch === 5 && layer === 'far') for (const x of [56, 256]) windowWeather(g, x, t, env.weather);
  if (ch === 4 && layer === 'near') smoke(g, 42, -42, t, '#6E62A8');
  if (ch === 5 && layer === 'mid') clockHands(g, 216, -80, env.door);
  if (ch === 5 && layer === 'near') smoke(g, 261, -22, t, '#9A7A70');
  if (layer === 'near' && env.ice && ch !== 5) grittingLorry(g, 150 + Math.round(Math.sin(t * 0.2) * 10), t);
  g.restore();
}

// Draws the three strips. cam: { x, y } in u, unit = u per stitch, sx = screen offset of the stage in stitches.
export function drawParallax(g, ch, cam, view, unit, cols, rows, t, env = {}) {
  if (env.place) return drawPlace(g, env.place, cam, view, unit, cols, rows, t, env);
  const c = chapterYarn(ch);
  for (const layer of ['far', 'mid', 'near']) {
    const f = PARALLAX[layer], img = strip(ch, layer);
    const off = ((Math.floor((cam.x * f) / unit + (env.shift || 0)) % SW) + SW) % SW;
    const baseY = Math.round((view.ground + HORIZON[layer] - cam.y * f) / unit);
    for (let x = -off; x < cols; x += SW) {
      if (env.storm && layer === 'near') {            // the whole layer leans in the wind
        const lean = Math.round(3 + Math.sin(t * 2.3) * 1.5);
        for (let j = 0; j < SH; j += 8) g.drawImage(img, 0, j, SW, 8, x + Math.round(lean * Math.max(0, HY - j) / 60), baseY - HY + j, SW, 8);
      } else g.drawImage(img, x, baseY - HY);
      dynamic(g, ch, layer, x, baseY, t, env);
    }
    const under = baseY - HY + SH;
    if (under < rows) box(g, 0, under, cols, rows - under, layer === 'far' ? c.far : layer === 'mid' ? c.mid : c.near);
  }
}

// ---------- the hem of the jumper below the play field ----------
export function drawHem(g, ch, scrollSt, top, cols, rows, t) {
  const c = chapterYarn(ch);
  if (top >= rows) return;
  box(g, 0, top, cols, rows - top, c.hem);
  box(g, 0, top, cols, 1, c.hemDark);
  const s = ((scrollSt % 2400) + 2400) % 2400;
  for (let x = -(s % 4); x < cols; x += 4) { box(g, x, top + 3, 2, 1, Y.cream); box(g, x + 2, top + 21, 2, 1, Y.cream); }
  const step = 24;
  for (let i = Math.floor(s / step) - 1; i * step - s < cols; i++) {
    const x = i * step - s + 4, n = ((i % 100) + 100) % 100;
    if (n % 7 === 4) motif(g, MOTIFS.catsit, x, top + 7, Y.cream);                  // one of them is a cat
    else if (n % 11 === 6) motif(g, MOTIFS.reindeer.map((r) => [...r].reverse().join('')), x, top + 7, Y.cream); // one looks back
    else {
      motif(g, MOTIFS.reindeer, x, top + 7, Y.cream);
      if (n % 13 === 2) box(g, x + 14, top + 11, 2, 2, HEM_NOSE);
    }
    dot(g, x + 19, top + 12, c.bandHi); dot(g, x + 19, top + 14, c.bandHi);
  }
  const rib = top + 25;
  if (rib >= rows) return;
  box(g, 0, rib, cols, rows - rib, c.rib);
  box(g, 0, rib, cols, 1, c.ribDark);
  for (let x = -(s % 6); x < cols; x += 6) box(g, x, rib + 1, 3, rows - rib - 1, c.ribDark);
  box(g, 0, rows - 4, cols, 4, c.ribDark);
  void t;
}
const HEM_NOSE = '#FF7A4F';
