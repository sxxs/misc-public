// One place for every ordinary door: its own light, its own landmark and its own near layer.
// Keys are the door numbers of T.place. Coordinates in stitches:
//   far / near : a seamless strip 400 wide, y = 0 is the strip's horizon
//   hero       : the landmark, x -85..85, y = 0 is its ground, up to -148
//   wall       : indoor places paint the whole backdrop instead of a sky
import { Y, box, dot, poly, ellipse, disc, line, motif, rand, MOTIFS } from './yarn.js';
import { gable, fir, bareTree, snowman, gnome, sledge, bunting } from './backdrop.js';

const W = 400, BULB = ['#FFD75E', '#FF7A6B', '#86E0B0', '#8FC8FF'];
const each = (step, fn, from = 0) => { for (let x = from, i = 0; x < W; x += step, i++) fn(x, i); };
const tri = (g, x, y, w, h, c) => poly(g, [[x - w / 2, y], [x, y - h], [x + w / 2, y]], c);
const ring = (g, cx, cy, r, c, th = 1) => { for (let a = 0; a < 6.3; a += 0.8 / r) box(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, th, th, c); };
const frame = (g, x, y, w, h, c, th = 2) => { box(g, x, y, w, th, c); box(g, x, y + h - th, w, th, c); box(g, x, y, th, h, c); box(g, x + w - th, y, th, h, c); };
const hills = (g, step, rx, ry, base, c) => { each(step, (x, i) => ellipse(g, x, base, rx, ry + (i % 3) * 6, c)); box(g, 0, base, W, 60, c); };
const floorStrip = (g, c, line2) => { box(g, 0, 0, W, 60, c); box(g, 0, 0, W, 2, line2); };
const lampPost = (g, x, h, pole, glow) => { box(g, x, -h, 2, h + 4, pole); box(g, x - 3, -h - 7, 8, 7, pole); box(g, x - 2, -h - 6, 6, 5, glow); box(g, x - 4, -h - 9, 10, 2, pole); };
const person = (g, x, coat, hat) => { box(g, x - 4, -16, 9, 14, coat); disc(g, x, -20, 4, '#E8B28C'); box(g, x - 4, -26, 9, 4, hat); dot(g, x, -28, Y.cream); box(g, x - 3, -2, 3, 5, '#23212E'); box(g, x + 1, -2, 3, 5, '#23212E'); };

export const PLACES = {
  // ---------- chapter 1: the gardens ----------
  1: { // front garden, early morning
    sky: ['#5A64AE', '#8478BC', '#B58CC0', '#E9A0A8', '#FFD0A4'], orb: [0.2, 0.62, 9, '#FFE3A8'], knee: 0.34, haze: [0.55, 0.45, 0.66], ground: '#8A86B8', groundHi: '#E8E2F2', nearCol: '#2F5A5C', veil: 'rgba(96,70,150,.16)',
    far(g) { const r = rand(3); let x = 4; while (x < 390) { const w = 20 + (r() * 18 | 0); gable(g, x, 4, w, 14 + (r() * 16 | 0), '#8D6A9C', '#6E5288', '#FFC862', { lit: 0.4 }); x += w + 14; } box(g, 0, 4, W, 50, '#8D6A9C'); },
    hero(g) { gable(g, -42, 0, 84, 56, '#B4545A', '#4A3058', '#FFD878', { chimney: '#7A3A44', snowC: Y.snow, lit: 1, pitch: 0.6 }); box(g, -9, -24, 18, 24, '#2F6B4F'); ring(g, 0, -16, 5, '#4E9A5A', 2); box(g, -2, -12, 4, 3, '#E5504C');
      bunting(g, -44, 44, -58, 4, BULB, '#2A2540'); for (let x = -82; x < 84; x += 9) if (Math.abs(x) > 16) { box(g, x, -16, 4, 17, Y.cream); box(g, x, -18, 4, 2, Y.snow); } box(g, -82, -10, 64, 2, '#D8CDBE'); box(g, 20, -10, 64, 2, '#D8CDBE'); fir(g, 66, -2, 48, '#2F5468', '#27465A', '#DDE6F0'); box(g, -64, -30, 3, 30, '#59331F'); box(g, -71, -36, 16, 10, '#A92F35'); },
    near(g) { floorStrip(g, '#2F5A5C', '#9DB4BC'); each(36, (x, i) => { disc(g, x, 0, 9 + i % 3 * 2, '#3E6E66'); box(g, x - 5, -9, 10, 2, '#C9D8DC'); }); gnome(g, 60, -2, '#2F6B9A'); gnome(g, 250, -2, '#6A8F3A'); box(g, 160, -16, 11, 18, '#4A4A56'); box(g, 159, -19, 13, 3, Y.snow); },
  },
  2: { // snowman meadow at noon
    sky: ['#3E8FD8', '#58A8E4', '#7CC0EC', '#A8D8F4', '#D8F0FA'], orb: [0.82, 0.18, 12, '#FFF6B0'], clouds: '#FFFFFF', knee: 0.22, haze: [0.6, 0.72, 0.84], ground: '#E4EEF6', groundHi: '#FFFFFF', nearCol: '#B4C8DC', veil: 'rgba(80,130,190,.10)',
    far(g) { hills(g, 90, 80, 22, 14, '#C4DCEE'); each(70, (x) => fir(g, x + 20, -6, 16, '#6E9AAC', null, '#E4EEF6')); },
    hero(g) { ellipse(g, 0, 2, 84, 12, '#EEF5FA');
      const man = (x, s, hat) => { disc(g, x, -13 * s, 15 * s, '#FFFFFF'); disc(g, x, -35 * s, 11 * s, '#FFFFFF'); disc(g, x, -52 * s, 8 * s, '#FFFFFF'); ellipse(g, x + 6 * s, -12 * s, 7 * s, 12 * s, '#D2E0EC'); box(g, x - 8 * s, -68 * s, 16 * s, 11 * s, hat); box(g, x - 12 * s, -59 * s, 24 * s, 3 * s, hat); box(g, x - 4 * s, -55 * s, 2, 2, Y.ink); box(g, x + 3 * s, -55 * s, 2, 2, Y.ink); box(g, x, -51 * s, 11 * s, 3, Y.orange); box(g, x - 10 * s, -45 * s, 20 * s, 4, '#D8372C'); box(g, x + 4 * s, -42 * s, 5, 12 * s, '#D8372C'); for (let i = 0; i < 3; i++) box(g, x, -38 * s + i * 7 * s, 2, 2, Y.ink); line(g, x - 10 * s, -36 * s, x - 24 * s, -48 * s, '#6B4528', 2); line(g, x + 10 * s, -36 * s, x + 24 * s, -46 * s, '#6B4528', 2); };
      man(-18, 1.55, '#2A2838'); man(38, 1.15, '#3E5C8A'); man(66, 0.65, '#2E6B57'); man(-66, 0.8, '#8A4A8A'); },
    near(g) { floorStrip(g, '#B4C8DC', '#FFFFFF'); each(30, (x, i) => ellipse(g, x, 1, 18, 5 + i % 4, '#D4E4F0')); each(60, (x, i) => disc(g, x + 20, -4, 4 + i % 3, '#FFFFFF')); sledge(g, 200, -2); },
  },
  3: { // garage roofs under a tower block, grey-green afternoon
    sky: ['#5E7470', '#6E847E', '#80948C', '#95A69C', '#AAB6AA'], knee: 0.27, haze: [0.45, 0.53, 0.5], clouds: '#B8C2B8', ground: '#4E5654', groundHi: '#8A948E', nearCol: '#343C3C', veil: 'rgba(50,66,60,.14)',
    far(g) { each(58, (x, i) => { box(g, x, -20 - i % 3 * 9, 40, 70, '#748078'); for (let y = -16 - i % 3 * 9; y < 4; y += 8) for (let k = 4; k < 36; k += 8) box(g, x + k, y, 4, 4, '#5E6A66'); }); box(g, 0, 10, W, 50, '#748078'); },
    hero(g) { box(g, -38, -146, 76, 146, '#3E4A4A'); box(g, -42, -148, 84, 4, '#2A3434'); for (let y = -138; y < -40; y += 13) for (let x = -32; x < 30; x += 13) { const lit = (x * 7 + y) % 5 === 0; box(g, x, y, 8, 8, lit ? '#FFD878' : '#8A9A98'); box(g, x, y + 8, 8, 1, '#C8D0CC'); }
      box(g, -4, -148, 1, -1, '#222'); line(g, 10, -148, 10, -160, '#2A3434'); for (let i = 0; i < 4; i++) { const x = -84 + i * 43; box(g, x, -36, 40, 36, '#A8746A'); box(g, x - 1, -40, 42, 5, '#DDE4E0'); box(g, x + 4, -28, 32, 28, '#6E5A58'); for (let y = -24; y < 0; y += 5) box(g, x + 4, y, 32, 1, '#4E4040'); } },
    near(g) { floorStrip(g, '#343C3C', '#6E7874'); each(100, (x) => { box(g, x + 8, -30, 2, 34, '#59544E'); ring(g, x + 15, -30, 6, '#D8622C', 2); box(g, x + 10, -38, 2, 14, '#D8D0C0'); }); each(100, (x) => { box(g, x + 56, -18, 11, 20, '#2F5E8A'); box(g, x + 55, -21, 13, 3, '#DDE4E0'); box(g, x + 70, -18, 11, 20, '#5E6A2E'); box(g, x + 69, -21, 13, 3, '#DDE4E0'); }); },
  },
  4: { // playground at sunset
    sky: ['#6A2E5E', '#A83E54', '#D8603E', '#F48A34', '#FFBE54'], orb: [0.62, 0.5, 20, '#FFE27A'], knee: 0.28, haze: [0.66, 0.36, 0.32], ground: '#7A3A3A', groundHi: '#E8946A', nearCol: '#2E1828', veil: 'rgba(120,30,60,.08)',
    far(g) { hills(g, 110, 90, 16, 16, '#8E3A4E'); each(45, (x) => bareTree(g, x, 6, 26, '#6E2A46')); },
    hero(g) { const c = '#2A1428';
      line(g, -80, 0, -62, -84, c, 3); line(g, -44, 0, -62, -84, c, 3); line(g, -12, 0, 6, -84, c, 3); line(g, 24, 0, 6, -84, c, 3); box(g, -63, -85, 72, 4, c); for (const [x, s] of [[-46, 30], [-18, 40]]) { line(g, x, -82, x - 8 + s / 6, -26, c); line(g, x + 12, -82, x + 4 + s / 6, -26, c); box(g, x - 10 + s / 6, -26, 17, 4, c); }
      box(g, 38, -96, 4, 96, c); box(g, 56, -96, 4, 96, c); for (let y = -88; y < 0; y += 10) box(g, 40, y, 18, 2, c); box(g, 32, -100, 34, 5, c); tri(g, 49, -100, 44, 26, c); poly(g, [[38, -96], [38, -86], [-8, -6], [-24, -6], [-24, -13], [-10, -13]], c); },
    near(g) { floorStrip(g, '#2E1828', '#8E4A4A'); each(80, (x) => { ring(g, x + 20, -8, 9, '#2E1828', 3); box(g, x + 45, -4, 26, 5, '#4A2638'); box(g, x + 56, -12, 4, 8, '#4A2638'); box(g, x + 45, -14, 6, 10, '#4A2638'); }); },
  },
  // ---------- chapter 2: the Christmas market ----------
  6: { // mulled wine alley, evening
    sky: ['#24285E', '#383478', '#5A4490', '#8A5092', '#C87080'], stars: 30, knee: 0.33, haze: [0.36, 0.26, 0.46], ground: '#4A3254', groundHi: '#8A5A7A', nearCol: '#2A1C38', veil: 'rgba(60,30,80,.10)',
    far(g) { each(46, (x, i) => gable(g, x, 8, 34, 26 + i % 3 * 12, '#4E3C72', '#382C58', '#FFBE4F', { lit: 0.6 })); box(g, 0, 8, W, 50, '#4E3C72'); },
    hero(g) { box(g, -56, -52, 112, 52, '#7A4A2E'); box(g, -48, -44, 96, 28, '#FFC45E'); for (let x = -40; x < 44; x += 14) { box(g, x, -26, 8, 10, '#A92F35'); box(g, x + 8, -24, 3, 5, '#A92F35'); }
      for (let i = 0; i < 126; i++) box(g, -63 + i, -68 + Math.abs(i - 63) * 0.12, 1, 16, (i / 10 | 0) % 2 ? Y.cream : '#C8362C');
      box(g, -26, -130, 52, 60, '#C8362C'); box(g, -30, -134, 60, 7, Y.cream); ring(g, 34, -100, 17, '#C8362C', 6); motif(g, MOTIFS.ginger, -4, -104, Y.cream); disc(g, 0, -98, 9, Y.cream); disc(g, 0, -98, 6, '#8E2A33');
      for (const [x, y] of [[-12, -142], [4, -148], [14, -139]]) { line(g, x, y, x + 4, y - 5, '#E8E2F2', 2); line(g, x + 4, y - 5, x, y - 11, '#E8E2F2', 2); } },
    near(g) { floorStrip(g, '#2A1C38', '#6A4668'); each(70, (x, i) => { person(g, x + 10, ['#3E4A66', '#5A3E4E', '#3F5A4E'][i % 3], '#A92F35'); box(g, x + 36, -14, 14, 16, '#7A4A2E'); box(g, x + 35, -15, 16, 2, '#B07A4A'); box(g, x + 35, -7, 16, 1, '#3A2418'); }); },
  },
  7: { // the big wheel at night
    sky: ['#070A22', '#0C1234', '#141C48', '#202A5C', '#343A6E'], stars: 70, orb: [0.12, 0.2, 7, '#E8ECF8'], haze: [0.12, 0.14, 0.3], ground: '#161A34', groundHi: '#3E4A7A', nearCol: '#0C0E1E', veil: 'rgba(10,10,40,.04)',
    far(g) { each(30, (x, i) => { box(g, x, -4 - (i * 7) % 16, 24, 60, '#232A52'); dot(g, x + 6, 2, '#FFD75E'); dot(g, x + 15, -2, '#FFD75E'); }); box(g, 0, 12, W, 50, '#232A52'); },
    hero(g) { const cy = -78, R = 66; line(g, 0, cy, -36, 0, '#8A90B8', 4); line(g, 0, cy, 34, 0, '#8A90B8', 4);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.13; line(g, 0, cy, Math.cos(a) * R, cy + Math.sin(a) * R, '#7880B0'); }
      ring(g, 0, cy, R, '#C8CCE8', 2); ring(g, 0, cy, R - 7, '#6A72A8', 1);
      for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; box(g, Math.cos(a) * R, cy + Math.sin(a) * R, 3, 3, BULB[i % 4]); }
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.13, x = Math.cos(a) * R, y = cy + Math.sin(a) * R; box(g, x - 6, y + 2, 13, 4, ['#E5504C', '#48B08A', '#F0B83C', '#6A8AE0'][i % 4]); box(g, x - 5, y + 6, 11, 6, '#39406C'); box(g, x - 3, y + 7, 7, 3, '#FFE9A0'); }
      disc(g, 0, cy, 8, Y.gold); disc(g, 0, cy, 4, '#C8362C'); },
    near(g) { floorStrip(g, '#0C0E1E', '#2A3058'); each(50, (x) => { tri(g, x + 25, -10, 40, 16, '#2A1E44'); box(g, x + 9, -10, 32, 14, '#1E1634'); box(g, x + 21, -6, 8, 8, '#B8803E'); }); bunting(g, 0, W, -28, 0, BULB, '#232A52'); },
  },
  8: { // inside the bakery
    wall(g, w, h) { box(g, 0, 0, w, h, '#C8742E'); for (let y = 0; y < h; y += 9) for (let x = (y / 9 % 2) * 9 - 9; x < w; x += 18) { box(g, x, y, 17, 8, (x + y) % 5 ? '#D08038' : '#BC6828'); } box(g, 0, 0, w, 10, '#59331F'); box(g, 0, 10, w, 2, '#8A5532'); for (let x = 20; x < w; x += 46) { box(g, x, 12, 1, 14, '#59331F'); motif(g, MOTIFS.ginger, x - 3, 26, '#8A4B2A'); } },
    haze: [0.72, 0.46, 0.24], ground: '#7A4628', groundHi: '#D89A58', nearCol: '#4A2A1C', veil: 'rgba(120,50,10,.08)', indoor: true,
    far(g) { each(100, (x) => { for (const y of [-78, -46]) { box(g, x + 8, y, 72, 4, '#6E4428'); for (let k = 0; k < 5; k++) ellipse(g, x + 16 + k * 14, y - 5, 6, 5, k % 2 ? '#E8B45E' : '#A8682E'); } }); box(g, 0, 8, W, 50, '#8A5430'); },
    hero(g) { box(g, -66, -86, 132, 86, '#8E3A2A'); ellipse(g, 0, -86, 66, 30, '#8E3A2A'); for (let y = -110; y < 0; y += 9) for (let x = -62 + (y % 2 ? 0 : 7); x < 58; x += 17) box(g, x, y, 14, 1, '#C86A48');
      ellipse(g, 0, -46, 40, 34, '#2A1410'); box(g, -40, -46, 80, 30, '#2A1410'); ellipse(g, 0, -20, 32, 10, '#FF8A1E'); for (let i = -3; i <= 3; i++) tri(g, i * 9, -18, 10, 24 + (i & 1) * 12 - Math.abs(i) * 3, i & 1 ? '#FFD94E' : '#FFA42A');
      box(g, -44, -16, 88, 5, '#C9C6D0'); for (const x of [-24, 0, 24]) { ellipse(g, x, -52, 9, 5, '#D89A50'); box(g, x - 3, -54, 6, 1, '#8A4B2A'); } box(g, -12, -148, 24, 34, '#6E2A20'); box(g, -76, -8, 152, 10, '#59331F'); },
    near(g) { floorStrip(g, '#4A2A1C', '#B07A44'); each(90, (x) => { box(g, x + 6, -16, 24, 18, '#E8DCC4'); box(g, x + 9, -20, 18, 5, '#D8CBB0'); box(g, x + 14, -10, 8, 5, '#A92F35'); box(g, x + 44, -14, 34, 4, '#C28A4E'); ellipse(g, x + 52, -18, 6, 4, '#E8B45E'); ellipse(g, x + 68, -18, 6, 4, '#8A4B2A'); }); },
  },
  9: { // the carousel
    sky: ['#4A1450', '#72206A', '#A42E78', '#D4487C', '#F47C7C'], stars: 16, knee: 0.28, haze: [0.56, 0.2, 0.46], ground: '#5A1E50', groundHi: '#D868A0', nearCol: '#2E0E30', veil: 'rgba(90,10,80,.06)',
    far(g) { each(50, (x, i) => { tri(g, x + 22, -4, 44, 24 + i % 2 * 10, '#6A2668'); box(g, x + 4, -4, 36, 60, '#5A1E5E'); }); },
    hero(g) { box(g, -70, -14, 140, 14, '#7A1E3A'); box(g, -72, -18, 144, 5, Y.gold); box(g, -4, -96, 9, 80, '#E8C25A');
      for (const [x, col, up] of [[-52, '#FFF6E8', 6], [-24, '#7FD0E0', 16], [28, '#FFF6E8', 10], [54, '#F0B83C', 2]]) { box(g, x, -96, 2, 82, Y.gold); const y = -34 - up; ellipse(g, x, y, 12, 7, col); poly(g, [[x + 6, y - 4], [x + 13, y - 18], [x + 19, y - 14], [x + 14, y - 2]], col); box(g, x + 14, y - 18, 8, 5, col); box(g, x - 9, y + 4, 2, 10, col); box(g, x + 6, y + 4, 2, 10, col); box(g, x - 4, y - 8, 8, 3, '#A92F35'); line(g, x - 11, y - 2, x - 18, y + 7, '#8A5532', 2); }
      poly(g, [[-80, -96], [0, -144], [80, -96]], '#FFF2DC'); for (let i = -3; i <= 3; i += 2) poly(g, [[i * 23 - 12, -96], [0, -144], [i * 23 + 12, -96]], '#D8366A'); for (let x = -80; x < 80; x += 16) { ellipse(g, x + 8, -95, 8, 6, (x / 16) & 1 ? '#FFF2DC' : '#D8366A'); dot(g, x + 8, -89, '#FFD75E'); } box(g, -1, -154, 3, 10, Y.gold); tri(g, 6, -148, 12, 8, '#FFD75E'); },
    near(g) { floorStrip(g, '#2E0E30', '#8A3A70'); each(44, (x, i) => { box(g, x + 20, -12, 3, 16, '#C8A04A'); disc(g, x + 21, -14, 3, '#FFD75E'); line(g, x + 22, -8, x + 64, -8, i % 2 ? '#A92F35' : '#7A2A6A', 3); }); each(132, (x) => { disc(g, x + 40, -38, 7, '#FF6A8A'); disc(g, x + 52, -34, 6, '#6AD0E0'); line(g, x + 40, -31, x + 46, -8, '#D8C8E0'); line(g, x + 52, -28, x + 46, -8, '#D8C8E0'); }); },
  },
  // ---------- chapter 3: the winter forest ----------
  11: { // edge of the forest, grey-green day
    sky: ['#6E9A8E', '#86AE9C', '#A2C2AC', '#C0D6BC', '#E0E8CC'], haze: [0.56, 0.7, 0.6], clouds: '#E8F0DC', ground: '#C4D4C0', groundHi: '#F4F8EC', nearCol: '#1E4236', veil: 'rgba(30,90,70,.10)',
    far(g) { each(16, (x, i) => fir(g, x, 2, 26 + (i * 7) % 18, '#5E8A74')); box(g, 0, 8, W, 50, '#5E8A74'); },
    hero(g) { for (const [x, h] of [[-66, 86], [-30, 144], [-52, 104], [62, 112], [80, 74]]) fir(g, x, 0, h, '#22523E', '#1A4032', '#E4EEE4');
      const c = '#A86A38'; ellipse(g, 24, -26, 20, 11, c); box(g, 8, -20, 3, 20, c); box(g, 16, -20, 3, 20, c); box(g, 32, -20, 3, 20, c); box(g, 40, -20, 3, 20, c); poly(g, [[34, -30], [44, -50], [52, -48], [44, -24]], c); box(g, 44, -56, 15, 9, c); dot(g, 56, -52, Y.ink); box(g, 57, -50, 3, 3, '#D8372C'); for (const d of [-1, 1]) { line(g, 49, -56, 49 + d * 9, -72, '#6E452C', 2); line(g, 49 + d * 5, -64, 49 + d * 13, -65, '#6E452C'); } box(g, 4, -30, 6, 6, Y.cream); },
    near(g) { floorStrip(g, '#1E4236', '#8EB89E'); each(40, (x, i) => { fir(g, x + 12, 3, 18 + i % 3 * 6, '#2E6248', null, '#D4E4D4'); ellipse(g, x + 30, 1, 9, 4, '#C4D4C0'); }); motif(g, ['.rrr.', 'rwrwr', '..c..', '..c..'], 150, -3, null, { r: '#D24B45', w: Y.white, c: Y.cream }); },
  },
  12: { // the frozen lake under the moon
    sky: ['#0A1A38', '#102A52', '#1C3E6C', '#2E5884', '#4A769C'], stars: 40, orb: [0.56, 0.3, 24, '#F4F6E0'], haze: [0.18, 0.3, 0.46], ground: '#5E8CB0', groundHi: '#E8F8FF', nearCol: '#24486A', veil: 'rgba(10,30,70,.04)', lake: true,
    far(g) { each(12, (x, i) => fir(g, x, -2, 10 + (i * 5) % 9, '#0E2444')); box(g, 0, -2, W, 8, '#0E2444'); box(g, 0, 6, W, 54, '#3E6A94'); each(34, (x, i) => box(g, x, 10 + (i * 7) % 22, 18, 1, '#9CC8E4')); },
    hero(g) { for (let y = 2; y < 40; y += 4) { const w = 46 - y * 0.7 + (y % 8 ? 8 : 0); box(g, -w / 2 + 8, y - 34, w, 2, '#F4F6E0'); }
      const c = '#0C1830'; disc(g, -34, -56, 6, c); poly(g, [[-40, -50], [-28, -50], [-24, -30], [-40, -30]], c); line(g, -34, -32, -48, -12, c, 4); line(g, -30, -32, -14, -20, c, 4); box(g, -56, -12, 16, 2, '#DDE8F4'); box(g, -18, -18, 14, 2, '#DDE8F4'); line(g, -36, -46, -58, -54, c, 3); line(g, -32, -46, -10, -42, c, 3); box(g, -40, -64, 13, 4, '#D8372C'); line(g, -30, -50, -12, -56, '#D8372C', 3);
      box(g, 44, -26, 3, 26, '#59331F'); box(g, 66, -26, 3, 26, '#59331F'); box(g, 40, -30, 34, 5, '#8A5532'); tri(g, 57, -32, 44, 18, '#59331F'); line(g, 36, -32, 57, -50, '#E8F8FF', 2); line(g, 57, -50, 79, -32, '#E8F8FF', 2); },
    near(g) { floorStrip(g, '#24486A', '#A8D8F0'); each(28, (x, i) => { box(g, x, 8 + (i * 5) % 14, 14, 1, '#5E90B4'); if (i % 3 === 0) for (let k = 0; k < 4; k++) line(g, x + k * 3, 2, x + k * 3 + (k - 2), -14 - (k % 2) * 6, '#C8B878'); }); },
  },
  13: { // the feeding hut at dusk
    sky: ['#3A2A48', '#6A3E4E', '#9A5A48', '#C47E46', '#E4A85A'], orb: [0.15, 0.55, 11, '#FFD98A'], haze: [0.6, 0.42, 0.3], ground: '#C8A478', groundHi: '#F4E0BC', nearCol: '#3A2A1E', veil: 'rgba(100,50,20,.10)',
    far(g) { hills(g, 130, 100, 34, 14, '#7E5848'); each(40, (x, i) => bareTree(g, x, -8 - i % 3 * 4, 30, '#4E3430')); },
    hero(g) { for (const x of [-54, 48]) box(g, x, -66, 7, 66, '#59331F'); poly(g, [[-80, -62], [0, -122], [80, -62]], '#6E3E28'); line(g, -80, -64, 0, -124, '#FFF2DC', 4); line(g, 0, -124, 78, -64, '#FFF2DC', 4); for (let y = -108; y < -64; y += 8) box(g, -((y + 122) * 1.2), y, (y + 122) * 2.4, 1, '#4E2A1C');
      box(g, -46, -44, 92, 7, '#8A5532'); for (let x = -42; x < 44; x += 6) { line(g, x, -44, x + 6, -24, '#F2CC5E', 2); line(g, x + 8, -44, x + 2, -24, '#D9A83E'); } box(g, -44, -24, 88, 4, '#8A5532');
      for (const [x, d] of [[-66, 1], [66, -1]]) { const c = '#7A4A2E'; ellipse(g, x, -20, 12, 8, c); box(g, x - 8, -14, 3, 14, c); box(g, x + 6, -14, 3, 14, c); line(g, x + d * 8, -24, x + d * 18, -34, c, 5); box(g, x + d * 16 - 4, -38, 10, 6, c); line(g, x + d * 16, -38, x + d * 12, -50, '#E8D0A0', 2); line(g, x + d * 20, -38, x + d * 24, -50, '#E8D0A0', 2); } },
    near(g) { floorStrip(g, '#3A2A1E', '#B08A5A'); each(64, (x) => { box(g, x + 6, -11, 26, 13, '#C89A3E'); for (let k = 9; k < 30; k += 5) box(g, x + k, -11, 1, 13, '#8A6A2A'); box(g, x + 40, -5, 18, 7, '#6E4428'); disc(g, x + 40, -2, 3.5, '#D9A86C'); }); },
  },
  14: { // the blue ice cave: no sky
    wall(g, w, h) { box(g, 0, 0, w, h, '#0E3A66'); const r = rand(14); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 22; poly(g, [[x, y - s], [x + s * 0.7, y], [x + s * 0.2, y + s * 0.8], [x - s * 0.6, y + s * 0.2]], ['#124878', '#0A2E54', '#165690', '#0C3660'][i % 4]); } for (let x = 0; x < w; x += 9) { const l = 16 + ((x * 37) % 41); poly(g, [[x - 5, 0], [x + 6, 0], [x + 0.5, l]], x % 2 ? '#8ED4F0' : '#C8F0FF'); } box(g, 0, 0, w, 7, '#C8F0FF'); },
    knee: 0.24, haze: [0.1, 0.34, 0.54], ground: '#2A7AAA', groundHi: '#C8F4FF', nearCol: '#0A2C4C', veil: 'rgba(0,40,90,.02)', indoor: true,
    far(g) { each(26, (x, i) => tri(g, x, 12, 22, 20 + (i * 11) % 30, '#1E6494')); box(g, 0, 12, W, 50, '#1E6494'); },
    hero(g) { ellipse(g, 0, -60, 52, 66, '#BEEFFF'); ellipse(g, 0, -56, 40, 56, '#EAFBFF'); box(g, -52, -60, 104, 60, '#BEEFFF'); box(g, -40, -56, 80, 56, '#EAFBFF'); for (const [x, h] of [[-36, 70], [30, 90], [-8, 40]]) poly(g, [[x - 11, 0], [x - 6, -h * 0.75], [x, -h], [x + 7, -h * 0.7], [x + 11, 0]], '#4EBCE8'), line(g, x, -h, x - 2, 0, '#BEEFFF', 2);
      for (const x of [-70, 70]) poly(g, [[x - 16, 0], [x - 8, -120], [x, -148], [x + 10, -100], [x + 16, 0]], '#08264A'); for (let x = -56; x <= 56; x += 14) { const top = -60 - 66 * Math.sqrt(1 - (x / 58) ** 2); tri(g, x, top, 12, -(14 + (x * x) % 17), '#8ED4F0'); } },
    near(g) { floorStrip(g, '#0A2C4C', '#6AB8DC'); each(46, (x, i) => { poly(g, [[x, 2], [x + 6, -18 - i % 3 * 7], [x + 12, 2]], '#3AA0CC'); poly(g, [[x + 10, 2], [x + 16, -10], [x + 22, 2]], '#7ACCEC'); ellipse(g, x + 34, 1, 8, 4, '#1E5A84'); }); },
  },
  // ---------- chapter 4: over the roofs ----------
  16: { // red tiled roofs at daybreak
    sky: ['#3A1A3E', '#6E2440', '#AA3A3A', '#DA6438', '#F8A848'], orb: [0.8, 0.46, 13, '#FFE08A'], haze: [0.54, 0.24, 0.26], ground: '#7A2A28', groundHi: '#E88A5A', nearCol: '#2E1018', veil: 'rgba(80,10,40,.12)',
    far(g) { each(40, (x, i) => { gable(g, x, 14, 30, 8 + (i * 13) % 26, '#5E2038', '#481430', '#FFC45E', { lit: 0.25, pitch: 0.6 }); }); box(g, 0, 14, W, 50, '#5E2038'); },
    hero(g) { poly(g, [[-85, 0], [-30, -112], [30, -112], [85, 0]], '#B8463A'); for (let y = -104; y < 0; y += 9) { const half = 30 + (y + 112) * 0.49; for (let x = -half + (y % 2 ? 0 : 5); x < half - 6; x += 11) { box(g, x, y, 9, 2, '#8A2A28'); box(g, x, y + 2, 2, 2, '#8A2A28'); } }
      box(g, -34, -117, 68, 6, '#FFEAD0'); for (const x of [-42, 6]) { box(g, x, -68, 34, 34, '#E8CDA8'); tri(g, x + 17, -68, 46, 24, '#5E1A24'); line(g, x - 6, -68, x + 17, -92, '#FFEAD0', 3); line(g, x + 17, -92, x + 40, -68, '#FFEAD0', 3); box(g, x + 8, -62, 18, 24, '#FFD060'); box(g, x + 16, -62, 2, 24, '#8A2A28'); box(g, x + 8, -52, 18, 2, '#8A2A28'); }
      box(g, 40, -138, 18, 66, '#7A2A28'); box(g, 37, -144, 24, 7, '#FFEAD0'); },
    near(g) { floorStrip(g, '#2E1018', '#8A3A30'); each(20, (x, i) => { for (let y = 4; y < 30; y += 7) ellipse(g, x + (y % 2) * 10, y, 9, 4, '#4A1A22'); }); each(120, (x) => { box(g, x + 30, -24, 12, 26, '#5E1E26'); box(g, x + 28, -27, 16, 3, '#E8CDA8'); }); },
  },
  17: { // the observatory
    sky: ['#04040E', '#08081C', '#0C0E2A', '#121638', '#1C2048'], stars: 220, haze: [0.08, 0.08, 0.2], ground: '#12122A', groundHi: '#4A4A80', nearCol: '#08081A', veil: 'rgba(0,0,20,.02)',
    far(g) { each(60, (x, i) => { tri(g, x + 30, 14, 62, 16 + i % 3 * 6, '#181838'); }); box(g, 0, 14, W, 50, '#181838'); for (const [x, y] of [[40, -100], [66, -114], [88, -104], [108, -122]]) { box(g, x, y, 2, 2, Y.white); } line(g, 41, -99, 66, -113, '#3A4A80'); line(g, 67, -113, 88, -103, '#3A4A80'); line(g, 89, -103, 108, -121, '#3A4A80'); },
    hero(g) { box(g, -54, -48, 108, 48, '#55507C'); box(g, -58, -52, 116, 6, '#C8C4E4'); for (let x = -42; x < 40; x += 22) { box(g, x, -36, 10, 16, '#FFD878'); box(g, x + 4, -36, 2, 16, '#55507C'); }
      for (let y = -108; y < -52; y++) { const half = Math.sqrt(Math.max(0, 56 * 56 - (y + 52) ** 2)); box(g, -half, y, half * 2, 1, '#A8A4CC'); box(g, half * 0.55, y, half * 0.45, 1, '#8682B0'); }
      poly(g, [[-4, -52], [6, -108], [24, -104], [16, -52]], '#06061A'); line(g, 8, -76, 52, -138, '#D8D4F0', 9); line(g, 44, -128, 58, -148, '#8682B0', 13); for (let i = -2; i <= 2; i++) line(g, i * 22, -52, i * 12, -106, '#8682B0'); },
    near(g) { floorStrip(g, '#08081A', '#34346A'); each(34, (x, i) => { box(g, x, -12, 2, 14, '#34346A'); box(g, x, -12, 34, 2, '#34346A'); if (i % 4 === 1) { line(g, x + 10, 2, x + 17, -16, '#6A66A0', 2); line(g, x + 24, 2, x + 17, -16, '#6A66A0', 2); line(g, x + 10, -14, x + 28, -24, '#A8A4CC', 3); } }); },
  },
  18: { // smoking chimneys
    sky: ['#4A4460', '#605870', '#786A7E', '#948290', '#AC98A0'], haze: [0.5, 0.45, 0.54], orb: [0.14, 0.2, 9, '#D8D0D8'], ground: '#3E3448', groundHi: '#9A8A9C', nearCol: '#221C2A', veil: 'rgba(60,44,70,.12)',
    far(g) { each(70, (x, i) => { box(g, x + 10, -34 - i % 3 * 14, 8, 90, '#5E546C'); for (let k = 0; k < 4; k++) disc(g, x + 16 + k * 7, -40 - i % 3 * 14 - k * 7, 4 + k * 2, '#A898A8'); }); box(g, 0, 8, W, 50, '#5E546C'); },
    hero(g) { for (const [x, w, h] of [[-62, 26, 104], [-8, 34, 132], [48, 22, 80]]) { box(g, x, -h, w, h, '#5A2E3E'); box(g, x + w * 0.65, -h, w * 0.35, h, '#44202E'); box(g, x - 4, -h - 6, w + 8, 8, '#D8CCD4'); for (let y = -h + 10; y < 0; y += 14) box(g, x, y, w, 3, '#E8DCE0'); }
      for (const [x, y] of [[-48, -112], [10, -140], [60, -88]]) { for (let k = 0; k < 5; k++) disc(g, x + k * 9, y - k * 5 - 4, 5 + k * 1.8, k % 2 ? '#E4DAE2' : '#CCC0CC'); } box(g, -85, -18, 170, 18, '#34283C'); },
    near(g) { floorStrip(g, '#221C2A', '#6A5A72'); each(56, (x, i) => { box(g, x + 8, -18 - i % 2 * 10, 16, 22 + i % 2 * 10, '#3A2030'); box(g, x + 6, -22 - i % 2 * 10, 20, 4, '#B8A8B4'); box(g, x + 12, -28 - i % 2 * 10, 8, 6, '#8A4A3A'); line(g, x + 40, 2, x + 40, -30, '#8A809C'); box(g, x + 34, -30, 13, 1, '#8A809C'); box(g, x + 36, -24, 9, 1, '#8A809C'); }); },
  },
  19: { // the church tower, teal night
    sky: ['#062A34', '#0A3E48', '#12565C', '#207070', '#3A8C84'], stars: 45, orb: [0.14, 0.24, 9, '#E8F8E8'], haze: [0.1, 0.34, 0.36], ground: '#0E343A', groundHi: '#4A9A92', nearCol: '#061E24', veil: 'rgba(0,50,50,.08)',
    far(g) { each(36, (x, i) => gable(g, x, 16, 28, 8 + (i * 11) % 18, '#10444A', '#0A3038', '#FFD060', { lit: 0.35 })); box(g, 0, 16, W, 50, '#10444A'); },
    hero(g) { box(g, -30, -100, 60, 100, '#8A7A6A'); box(g, 10, -100, 20, 100, '#6E5E52'); box(g, -36, -104, 72, 6, '#E8E0C8'); poly(g, [[-32, -104], [0, -150], [32, -104]], '#2A8A72'); box(g, -1, -158, 3, 10, Y.gold);
      disc(g, 0, -74, 21, '#FFF2CC'); ring(g, 0, -74, 21, '#59331F', 2); for (let i = 0; i < 12; i++) box(g, Math.sin(i * Math.PI / 6) * 17, -74 - Math.cos(i * Math.PI / 6) * 17, 2, 2, Y.ink); line(g, 0, -74, 0, -90, Y.ink, 2); line(g, 0, -74, 11, -68, Y.ink, 2);
      for (const x of [-20, 6]) { box(g, x, -42, 14, 22, '#1E1418'); disc(g, x + 7, -42, 7, '#1E1418'); motif(g, MOTIFS.tree, x + 4, -32, Y.gold); } box(g, -70, -30, 40, 30, '#6E5E52'); tri(g, -50, -30, 48, 24, '#3A2A38'); box(g, 30, -30, 40, 30, '#6E5E52'); tri(g, 50, -30, 48, 24, '#3A2A38'); for (const x of [-56, 46]) box(g, x, -20, 9, 12, '#FFD060'); },
    near(g) { floorStrip(g, '#061E24', '#2A6A68'); each(30, (x, i) => { tri(g, x + 15, 2, 32, 12 + i % 3 * 5, '#0A2C32'); }); each(90, (x) => lampPost(g, x + 30, 22, '#1A4A4E', '#FFD878')); },
  },
  // ---------- chapter 5: at home ----------
  21: { // the children's room
    wall(g, w, h) { box(g, 0, 0, w, h, '#2E3478'); for (let x = 0; x < w; x += 14) box(g, x, 0, 6, h, '#3A408A'); for (let y = 16; y < h; y += 26) for (let x = 8 + (y % 4) * 6; x < w; x += 42) motif(g, MOTIFS.star, x, y, '#FFF2B0'); box(g, 0, 0, w, 8, '#F4EEDC'); },
    knee: 0.28, haze: [0.2, 0.22, 0.46], ground: '#7A4E30', groundHi: '#E8B874', nearCol: '#7A4A2A', veil: 'rgba(30,60,120,.08)', indoor: true,
    far(g) { each(130, (x) => { box(g, x + 20, -70, 46, 52, '#F4EEDC'); box(g, x + 24, -66, 38, 44, '#2A3A70'); box(g, x + 42, -66, 2, 44, '#F4EEDC'); disc(g, x + 34, -54, 5, '#FFF2B0'); }); box(g, 0, 8, W, 50, '#2A2E66'); },
    hero(g) { const wood = '#C8862E'; for (const x of [-70, -4]) box(g, x, -128, 7, 128, wood); for (const y of [-30, -86]) { box(g, -70, y, 73, 9, wood); box(g, -63, y - 9, 62, 9, '#F4F0E8'); box(g, -46, y - 12, 45, 12, y < -50 ? '#D8372C' : '#2E8A5A'); ellipse(g, -55, y - 12, 9, 5, '#FFFFFF'); } for (let y = -80; y < 0; y += 11) box(g, -18, y, 14, 3, '#8A5A20'); line(g, -18, -86, -18, 0, '#8A5A20', 2);
      for (let x = 8; x < 84; x += 4) box(g, x, -2, 2, 4, '#59331F'); box(g, 8, -3, 76, 1, '#C9C6D0'); box(g, 14, -18, 22, 12, '#D8372C'); box(g, 28, -28, 10, 12, '#D8372C'); box(g, 16, -24, 5, 6, '#2A2838'); for (const [x, c] of [[42, '#2E8A5A'], [64, '#F0B83C']]) { box(g, x, -16, 18, 11, c); box(g, x + 3, -13, 4, 4, '#F4F0E8'); box(g, x + 11, -13, 4, 4, '#F4F0E8'); } for (const x of [18, 32, 46, 56, 68, 78]) disc(g, x, -4, 3.5, Y.ink); for (let i = 0; i < 3; i++) disc(g, 18 - i * 7, -34 - i * 9, 4 + i, '#F4F0E8'); },
    near(g) { floorStrip(g, '#7A4A2A', '#D8A060'); each(58, (x, i) => { box(g, x + 8, -12, 13, 13, ['#D8372C', '#2E8A5A', '#3E6AC0', '#F0B83C'][i % 4]); motif(g, ['.#.', '#.#', '###', '#.#'], x + 13, -10, '#F4EEDC'); box(g, x + 26, -8, 9, 9, ['#F0B83C', '#3E6AC0', '#D8372C', '#2E8A5A'][i % 4]); disc(g, x + 46, -5, 6, i % 2 ? '#D8372C' : '#3E6AC0'); }); },
  },
  22: { // the kitchen
    wall(g, w, h) { box(g, 0, 0, w, h, '#B8E0CC'); for (let y = 0; y < h; y += 12) box(g, 0, y, w, 1, '#F4FFF8'); for (let x = 0; x < w; x += 12) box(g, x, 0, 1, h, '#F4FFF8'); for (let y = 24; y < h; y += 48) for (let x = 12; x < w; x += 48) box(g, x + 1, y + 1, 11, 11, '#6AB09A'); box(g, 0, 0, w, 10, '#2E6A62'); },
    knee: 0.20, haze: [0.6, 0.76, 0.72], ground: '#5A6A74', groundHi: '#C8D8DC', nearCol: '#34424E', veil: 'rgba(20,80,80,.08)', indoor: true,
    far(g) { each(100, (x) => { box(g, x + 6, -92, 80, 4, '#59707A'); for (let k = 0; k < 4; k++) { const px = x + 14 + k * 19; box(g, px, -88, 2, 8, '#59707A'); if (k % 2) disc(g, px + 1, -74, 7, '#C86A3A'); else { box(g, px - 5, -80, 12, 10, '#8A9AA0'); box(g, px + 7, -78, 5, 2, '#8A9AA0'); } } }); box(g, 0, 8, W, 50, '#4A7A74'); },
    hero(g) { box(g, -76, -136, 62, 136, '#F4F4EC'); box(g, -76, -136, 62, 3, '#C8CCC4'); box(g, -30, -136, 16, 136, '#D4D8D0'); box(g, -76, -86, 62, 3, '#8A948E'); box(g, -24, -122, 5, 26, '#59645E'); box(g, -24, -74, 5, 36, '#59645E'); motif(g, MOTIFS.flake, -65, -120, '#D8372C'); box(g, -54, -108, 16, 18, '#FFF6B0'); box(g, -66, -62, 14, 12, '#7AC0E8'); box(g, -44, -54, 8, 8, '#D8372C');
      box(g, -4, -54, 80, 54, '#C8362C'); box(g, -6, -60, 84, 7, '#2A2A34'); box(g, 8, -40, 56, 30, '#2A1A18'); ellipse(g, 36, -18, 20, 7, '#FF9A2A'); for (let x = 2; x < 74; x += 14) disc(g, x + 6, -48, 3, '#F4F4EC'); box(g, 8, -82, 30, 22, '#59646E'); box(g, 4, -86, 38, 5, '#8A9AA0'); box(g, 46, -74, 22, 14, '#3E6AC0'); for (const [x, y] of [[20, -94], [28, -104], [20, -114]]) disc(g, x, y, 5, '#FFFFFF'); poly(g, [[0, -148], [72, -148], [60, -126], [14, -126]], '#59646E'); },
    near(g) { floorStrip(g, '#34424E', '#A8B8C0'); each(24, (x, i) => { for (let y = 6; y < 44; y += 12) if ((i + (y / 12 | 0)) % 2) box(g, x, y, 24, 12, '#4E5E6A'); }); each(100, (x) => { box(g, x + 14, -18, 20, 20, '#A8683A'); box(g, x + 14, -20, 20, 3, '#C88A50'); box(g, x + 56, -10, 14, 12, '#D8D4C8'); box(g, x + 58, -13, 10, 3, '#A92F35'); }); },
  },
  23: { // the attic
    wall(g, w, h) { box(g, 0, 0, w, h, '#2E2018'); for (let x = 0; x < w; x += 16) { box(g, x, 0, 1, h, '#1A100C'); box(g, x + 7, (x * 13) % 40, 1, 20, '#3E2C20'); }
      const cx = Math.round(w * 0.5); for (let x = -40; x < w + 40; x += 62) { line(g, x, h * 0.62, x + 60, 0, '#6E4A2E', 6); } box(g, 0, Math.round(h * 0.16), w, 7, '#7A5232'); box(g, 0, Math.round(h * 0.16), w, 2, '#9A6E44'); void cx; },
    haze: [0.24, 0.17, 0.12], ground: '#4A3220', groundHi: '#A8804E', nearCol: '#1C120C', veil: 'rgba(30,14,0,.06)', indoor: true,
    far(g) { each(54, (x, i) => { box(g, x + 4, -16 - (i % 3) * 12, 34, 50, '#4A3626'); box(g, x + 18, -16 - (i % 3) * 12, 5, 50, '#6A5236'); }); box(g, 0, 10, W, 50, '#4A3626'); },
    hero(g) { poly(g, [[-18, -116], [18, -116], [74, 0], [-50, 0]], 'rgba(255,224,150,.34)'); disc(g, 0, -120, 27, '#FFE8A8'); ring(g, 0, -120, 27, '#8A6038', 4); box(g, -1, -146, 3, 52, '#8A6038'); box(g, -26, -121, 52, 3, '#8A6038'); const r = rand(23); for (let i = 0; i < 46; i++) dot(g, -40 + r() * 90, -96 + r() * 90, '#FFF2C8');
      for (const [x, y, w2, h2] of [[-84, -34, 40, 34], [-78, -58, 28, 24], [44, -28, 38, 28], [52, -46, 24, 18]]) { box(g, x, y, w2, h2, '#A8804E'); box(g, x, y, w2, 3, '#C8A06A'); box(g, x + w2 / 2 - 2, y, 4, h2, '#D8BC8A'); }
      const c = '#C8904A'; line(g, -30, -4, 4, -4, '#6E3A22', 3); ellipse(g, -12, -20, 17, 9, c); line(g, -2, -24, 8, -40, c, 7); box(g, 6, -44, 14, 8, c); line(g, -20, -14, -26, -4, c, 3); line(g, -4, -14, 2, -4, c, 3); line(g, -28, -22, -36, -12, '#6E3A22', 3); },
    near(g) { floorStrip(g, '#1C120C', '#6A4A2E'); each(72, (x, i) => { box(g, x + 6, -15, 28, 17, '#5A4028'); box(g, x + 6, -16, 28, 2, '#8A6A44'); box(g, x + 18, -15, 3, 17, '#8A6A44'); ellipse(g, x + 50, -8, 9, 9, i % 2 ? '#6A2A24' : '#2A4A3A'); dot(g, x + 47, -12, '#D8D0C0'); line(g, x + 62, 2, x + 68, -22, '#59442E', 2); }); },
  },
};
