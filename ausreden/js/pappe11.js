// Act 2, the street: drawing helpers for its props, the times of day and what a painted shadow looks like. Pure drawing, no state.
import * as T from 'three';
import { card, put, rnd, F } from './papier.js';

/* One street for all episodes of act 2. sky: from top to horizon; dx: how far a painted shadow has wandered to the left; the lights are those of buehne.js. Another time of day is another line here */
export const ZEIT = {
  mittag: { himmel: ['#5fb6e2', '#dff3f2'], wolke: '#ffffff', fern: ['#a9cfc4', '#8fbf8f', '#76ad62'], gras: ['#7fbb52', '#8fca5c', '#69a545'], weg: '#c4bfb2', dx: 0, schatten: 'rgba(28,48,40,.3)',
    licht: { himmel: ['#ffffff', '#f4ecd2', 2.95], warm: ['#fff0c8', 9, -3.6, 4.6, 4.2], kalt: ['#eaf6ff', 8, 3.8, 5, 3.6], spot: ['#fff2d2', 30], bg: '#0d1a22' } },
  nachmittag: { himmel: ['#64b1d8', '#f3edcf'], wolke: '#fffaf0', fern: ['#b3cdb8', '#9bbd85', '#80a95a'], gras: ['#86b84e', '#97c658', '#6f9f41'], weg: '#cabfa8', dx: -.55, schatten: 'rgba(40,46,44,.3)',
    licht: { himmel: ['#fffcf4', '#f4e8cc', 2.88], warm: ['#ffe3a0', 13, 4.4, 4.4, 4.2], kalt: ['#e6f2ff', 6, -3.8, 5, 3.6], spot: ['#ffedc0', 30], bg: '#0d1a22' } },
  spaet: { himmel: ['#74b8dc', '#fdeccb'], wolke: '#fff6e4', fern: ['#b9d0b4', '#a3c088', '#86ad5e'], gras: ['#86b84f', '#9ac75a', '#6f9f45'], weg: '#cfc0a4', dx: -1.05, schatten: 'rgba(52,44,46,.3)',
    licht: { himmel: ['#fff8ea', '#f4e2c4', 2.8], warm: ['#ffdca0', 15, 4.8, 3.8, 4.2], kalt: ['#dcecff', 5, -3.8, 5, 3.6], spot: ['#ffe4aa', 30], bg: '#0d1a22' } },
  // episode 12: the sun is low, orange from the side. The red lamp is stronger than the sky
  abend: { himmel: ['#6f8fc0', '#ffc78a'], wolke: '#ffe1c4', fern: ['#c9a99a', '#a99a7c', '#86915a'], gras: ['#8fa24a', '#a5ad54', '#728540'], weg: '#cdb193', dx: -1.6, schatten: 'rgba(66,40,56,.34)',
    licht: { himmel: ['#ffe9d2', '#e2b48c', 2.35], warm: ['#ffb066', 24, 5, 3.2, 4.2], kalt: ['#c4c8f0', 6, -3.8, 5, 3.6], spot: ['#ffcf90', 28], bg: '#0d1a22' } },
  // episode 13: dark blue with small stars and no moon. Red comes from the lamp on the right; what else is lit: licht13 in nacht13.js
  nacht: { himmel: ['#1b2858', '#48609c'], wolke: '#33467c', fern: ['#34487c', '#2b3f6c', '#24385c'], gras: ['#2c5558', '#34625f', '#203f47'], weg: '#444c66', dx: 0, sterne: true, schatten: 'rgba(6,10,30,.34)',
    licht: { himmel: ['#c3ccff', '#6f74a8', 1.5], warm: ['#ffd9a0', 9, -.6, 2.4, 6.4], kalt: ['#ff6a50', 7, 3.6, 5, 2.4], spot: ['#d8dcff', 11], bg: '#060a18' } }
};

/* a rectangle with round corners, cut with scissors. r: one radius or [bottom left, bottom right, top right, top left] */
export function rund(k, x, y, w, h, r, col, o = {}) {
  const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r], P = [], ecke = (cx, cy, q, von) => { if (!q) { P.push([cx, cy]); return; } for (let i = 0; i <= 4; i++) { const t = (von + i * 22.5) * Math.PI / 180; P.push([cx + Math.cos(t) * q, cy + Math.sin(t) * q]); } };
  ecke(x + a, y + a, a, 180); ecke(x + w - b, y + b, b, 270); ecke(x + w - c, y + h - c, c, 0); ecke(x + d, y + h - d, d, 90); return k.cut(P, col, { jit: .012, ...o });
}
/* whatever f paints stays inside the path */
export const innen = (k, p, f) => { k.g.save(); k.g.clip(p); f(); k.g.restore(); };
export function rad(k, x, y, r, nabe = '#d9d4c6') { k.ell(x, y, r, r, '#34333c', { n: 22, edge: .035, jit: .008 }); k.ell(x, y, r * .56, r * .56, nabe, { n: 14, edge: 0, jit: .006 }); k.dot(x, y, r * .2, '#8f8b80'); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3; k.dot(x + Math.cos(a) * r * .38, y + Math.sin(a) * r * .38, r * .055, '#8f8b80'); } }
/* a card lying on the ground; z0: its front edge */
export const boden = (g, w, t, draw, x, z0, y = 0, o = {}) => { const m = card(w, t, draw, { cast: false, px: 64, ...o }); m.rotation.x = -Math.PI / 2; return put(g, m, x, y, z0); };
/* the shadow of one thing that comes and goes. b: width of the thing */
export function schatten(g, b, zeit, x = 0, z = .32, t = .62) { const Z = ZEIT[zeit] ?? ZEIT.mittag, m = boden(g, b + 1.6, t, k => { const W = b / 2, d = Z.dx; k.g.fillStyle = Z.schatten; k.g.beginPath(); k.g.moveTo(-W, .04); k.g.lineTo(W, .04); k.g.lineTo(W + d * .8, t - .08); k.g.lineTo(-W + d, t - .04); k.g.fill(); }, x, z, .012); const q = m.material.map; m.material.dispose(); m.material = new T.MeshStandardMaterial({ map: q, roughness: 1, transparent: true, depthWrite: false }); m.userData.dx = Z.dx; m.userData.x0 = x; return m; } // dx: wander() moves it when the hour changes behind the curtain
export const wander = (g, zeit) => g.traverse(m => { if (m.userData.dx !== undefined) m.position.x = m.userData.x0 + ((ZEIT[zeit] ?? ZEIT.mittag).dx - m.userData.dx) * .55; });
/* a round glow with a soft edge that also works before a bright sky, where adding light would show nothing */
export function hof(r, farbe, a = .6) {
  const m = card(2 * r, 2 * r, k => { const l = k.g.createRadialGradient(0, r, .05, 0, r, r); l.addColorStop(0, `rgba(${farbe},${a})`); l.addColorStop(.3, `rgba(${farbe},${a * .62})`); l.addColorStop(.62, `rgba(${farbe},${a * .2})`); l.addColorStop(1, `rgba(${farbe},0)`); k.g.fillStyle = l; k.g.fillRect(-r, 0, 2 * r, 2 * r); }, { cast: false, px: 64 }), t = m.material.map;
  m.geometry.translate(0, -r, 0); m.material.dispose(); m.material = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide }); m.receiveShadow = false; return m;
}
/* a card that lights up by itself, also in the dark */
export function hell(m) { const t = m.material.map; m.material.dispose(); m.material = new T.MeshBasicMaterial({ map: t, alphaTest: .4, side: T.DoubleSide }); m.receiveShadow = m.castShadow = false; return m; }
export function klar(m, a = 1) { const t = m.material.map; m.material.dispose(); m.material = new T.MeshStandardMaterial({ map: t, roughness: .93, transparent: true, opacity: a, depthWrite: false, side: T.DoubleSide }); m.receiveShadow = m.castShadow = false; return m; } // glass, or a drawing with soft edges; lit like everything else, so it is dark in the dark
/* a cloud cut from white paper; a: half its width */
export const wolke = (k, x, y, a, c) => k.kurve([[-1, 0], [-1.12, .2], [-.78, .34], [-.66, .3], [-.5, .62], [-.08, .76], [.24, .6], [.34, .44], [.56, .52], [.86, .38], [.84, .22], [1.1, .16], [1, 0]].map(([q, h]) => [x + q * a, y + h * a * .82]), c, { edge: .03, shade: 0 });
/* a tuft of pointed blades */
export const halme = (k, x, b, h, c) => { const P = [[x - b, 0]], n = 4 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) { const q = (i + .5) / n * 2 - 1; P.push([x + q * b * 1.35 + streu(-.03, .03), h * (1 - Math.abs(q) * .45) * streu(.75, 1)], [x + ((i + 1) / n * 2 - 1) * b, h * .22]); } P.push([x + b, 0]); k.cut(P, c, { edge: .012, shade: 0, jit: 0 }); };
export const streu = (a, b) => a + rnd() * (b - a);
export const HOLZ = '#b9824a', HOLZ2 = '#9a6836', RAHMEN = '#6f4c2b', CREME = F.creme;
/* a daisy, a tuft */
export const blume = (k, x, y, r, c, m = '#f2c53a') => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.dot(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .46, c); } k.dot(x, y, r * .36, m); };
