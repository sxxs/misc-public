// Episode 9 and 10: the furniture of the hero's room, each piece a group of its own with its origin on the floor. Nothing in here knows the room (zimmerort.js) or the episode,
// so that bed, wardrobe, carpet, alarm clock and mountain can stand in the museum later. What moves by itself has tick(n), called 12 times a second by whoever owns the piece.
import * as T from 'three';
import { card, put, gruppe, F } from './papier.js';
import { amBoden, schein } from './dachort.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, neu = () => new T.Group(), H1 = '#b9793f', H2 = '#8f5a2c', H3 = '#d79a58';
const mitte = (m, y) => { m.geometry.translate(0, -y, 0); return m; }; // pivot at height y instead of the bottom edge
/* a card made of many small faces, so that it can bulge. form(x, y, p) gives [x, y, z] of a point */
function biegsam(m, w, h, form) { const g = new T.PlaneGeometry(w, h, 14, 14); g.translate(0, h / 2, 0); m.geometry.dispose(); m.geometry = g; const a = g.attributes.position, alt = Float32Array.from(a.array); return p => { for (let i = 0; i < a.count; i++) { const q = form(alt[i * 3], alt[i * 3 + 1], p); a.setXYZ(i, q[0], q[1], q[2]); } a.needsUpdate = true; g.computeVertexNormals(); }; }

/* ---------- jumpers ---------- */
export const GARN = [['#d5472f', 'streifen', '#fff1d2'], ['#2f7f86', 'zopf', '#256a70'], ['#f0b429', 'punkte', '#c9471f'], ['#7b4a8c', 'norweger', '#f6dfe9'], ['#5f9a45', 'streifen', '#dfeeb4'], ['#e98fae', 'zopf', '#d2718f'], ['#33558f', 'norweger', '#ffe9b0'], ['#f3e6c8', 'zopf', '#d9c497'], ['#c96a2c', 'punkte', '#ffe2a6'], ['#4a8fb5', 'streifen', '#1f4a6b'], ['#8a5a3a', 'karo', '#e2b276'], ['#a3283c', 'norweger', '#ffe9d2']];
const strick = (k, [c, art, d]) => { const G = k.g;
  if (art === 'streifen') for (let y = .3; y < 1.5; y += .26) k.flat(-1.2, y, 2.4, .12, d);
  if (art === 'punkte') for (let y = .3, j = 0; y < 1.5; y += .2, j++) for (let x = -1.1 + (j % 2) * .13; x < 1.2; x += .26) k.dot(x, y, .045, d);
  if (art === 'zopf') for (const x of [-.36, 0, .36]) { for (let y = .22; y < 1.5; y += .13) { k.line([[x - .07, y], [x + .07, y + .11]], d, .035); k.line([[x + .07, y], [x - .07, y + .11]], d, .035); } for (const s of [-.14, .14]) k.line([[x + s, .1], [x + s, 1.5]], d, .018); }
  if (art === 'karo') { for (let y = .2; y < 1.5; y += .3) k.line([[-1.2, y], [1.2, y]], d, .045); for (let x = -1.05; x < 1.1; x += .3) k.line([[x, 0], [x, 1.6]], d, .045); }
  if (art === 'norweger') { for (const y of [.42, 1.0]) { for (let x = -1.1, i = 0; x < 1.15; x += .11, i++) G.fillStyle = d, G.fillRect(x, y + (i % 4 < 2 ? i % 4 : 4 - i % 4) * .05, .07, .07); for (const q of [-.09, .19]) for (let x = -1.1; x < 1.15; x += .13) k.dot(x, y + q, .022, d); } }
  for (let x = -1.15; x < 1.2; x += .055) k.line([[x, 0], [x, 1.6]], 'rgba(60,20,30,.07)', .014); };
/* form: how the sleeves lie. knopf: a cardigan with two large buttons */
export function pulliKarte(i = 0, form = 'breit', { knopf, px = 150 } = {}) {
  const g = GARN[i % GARN.length], [c, , d] = g;
  const A = { breit: [[[-.42, 1.4], [-1.18, .9], [-1.28, .55], [-1.02, .44], [-.5, .9]], [[.42, 1.4], [1.18, .9], [1.28, .55], [1.02, .44], [.5, .9]]], hoch: [[[-.4, 1.3], [-1.02, 1.62], [-1.26, 1.44], [-1.16, 1.22], [-.5, .92]], [[.42, 1.4], [1.05, .72], [1.0, .3], [.74, .32], [.5, .9]]], schlaff: [[[-.42, 1.38], [-.86, .8], [-.98, .2], [-.72, .12], [-.48, .8]], [[.42, 1.38], [.86, .8], [.98, .2], [.72, .12], [.48, .8]]], rum: [[[-.42, 1.38], [-.95, 1], [-.7, .5], [.3, .5], [.32, .74], [-.42, .8]], [[.42, 1.4], [1.18, .9], [1.28, .55], [1.02, .44], [.5, .9]]] }[form];
  return mitte(card(2.9, 1.95, k => {
    const teil = P => { const p = k.kurve(P, c, { edge: .05 }); k.g.save(); k.g.clip(p); strick(k, g); k.g.restore(); }, bund = (x, y, w, r) => { k.g.save(); k.g.translate(x, y); k.g.rotate(r); k.kurve([[-w, -.08], [w, -.08], [w, .1], [-w, .1]], d, { edge: .03 }); for (let q = -w + .05; q < w; q += .07) k.line([[q, -.06], [q, .08]], 'rgba(40,15,25,.22)', .016); k.g.restore(); };
    const aerm = () => { for (const P of A) { teil(P); const [x, y] = [(P[2][0] + P[3][0]) / 2, (P[2][1] + P[3][1]) / 2]; bund(x, y, .17, Math.atan2(P[3][1] - P[2][1], P[3][0] - P[2][0])); } };
    if (form !== 'rum') aerm(); teil([[-.56, .14], [.56, .14], [.6, .8], [.52, 1.36], [.2, 1.5], [-.2, 1.5], [-.52, 1.36], [-.6, .8]]); bund(0, .17, .54, 0); if (form === 'rum') aerm();
    k.ell(0, 1.44, .25, .11, d, { edge: .035, n: 16 }); k.ell(0, 1.46, .15, .05, 'rgba(40,15,25,.75)', { edge: 0, n: 14 }); k.line([[-.3, .5], [-.12, .62], [.1, .5]], 'rgba(40,15,25,.16)', .03); k.line([[.36, 1.05], [.16, .92]], 'rgba(40,15,25,.16)', .03);
    if (knopf) { k.line([[0, .2], [0, 1.36]], 'rgba(40,15,25,.35)', .03); for (const x of [-.2, .22]) { k.dot(x, .84, .125, '#3b2330'); k.dot(x, .85, .1, '#5a3547'); for (const [a, b] of [[-.03, .03], [.03, -.03], [.03, .03], [-.03, -.03]]) k.dot(x + a, .85 + b, .013, '#e9c7a0'); } }
  }, { px }), .8);
}
/* one sleeve with its cuff, pivot at the shoulder end, hanging down */
export const aermelKarte = (i, lang = 1.5, dick = .2) => { const g = GARN[i], d = g[2]; const m = card(dick * 5, lang + .3, k => { const p = k.kurve([[-dick, .16], [dick * .9, .16], [dick * 1.1, lang * .6], [dick * 1.2, lang + .24], [-dick * 1.2, lang + .24], [-dick * 1.2, lang * .6]], g[0], { edge: .05 }); k.g.save(); k.g.clip(p); for (let y = .3; y < lang + .3; y += .26) k.flat(-1, y, 2, .12, d); k.g.restore(); k.kurve([[-dick * 1.05, .04], [dick, .04], [dick * 1.05, .3], [-dick * 1.05, .3]], d, { edge: .035 }); for (let q = -dick + .05; q < dick; q += .07) k.line([[q, .08], [q, .27]], 'rgba(40,15,25,.22)', .016); }, { px: 180 }); return mitte(m, lang + .16); };
/* one odd sock. b: its height is 1 at b = 1 */
export const sockeKarte = () => card(1, 1.15, k => { const p = k.kurve([[-.3, 1.05], [.02, 1.05], [.02, .52], [.3, .34], [.42, .16], [.3, .05], [-.02, .07], [-.28, .26], [-.32, .6]], '#e0402b', { edge: .045 }); k.g.save(); k.g.clip(p); for (const [y, c] of [[.86, F.gelb], [.66, '#2f9aa0'], [.46, F.gelb]]) k.flat(-.5, y, 1, .1, c); k.dot(-.26, .16, .17, '#2f9aa0'); k.dot(.36, .14, .16, F.gelb); k.g.restore(); k.rect(-.32, .97, .36, .12, F.creme, { edge: .025 }); }, { px: 240, glow: '#ffffff', glowI: .12 });

/* ---------- the mountain: jumpers, one by one, in the shape of something large that sleeps. No face, only two buttons that are nearly eyes ---------- */
// x, y of the middle, turn, width, height, colour, sleeves, z
const LAGE = [
  [-.95, .38, .12, .95, .8, 1, 'breit', .02], [.98, .36, -.1, .9, .78, 10, 'breit', .04], [.05, .34, .05, 1.05, .78, 0, 'schlaff', .1],
  [-1.02, .82, -.5, .85, .72, 4, 'schlaff', -.08], [1.12, .74, .42, .78, .62, 9, 'hoch', -.04], [-.38, .86, .22, .95, .78, 6, 'rum', .13], [.62, .84, -.14, .84, .78, 7, 'breit', .17, true],
  [-.98, 1.3, .55, .82, .7, 2, 'breit', .0], [.3, 1.32, -.35, .8, .66, 8, 'hoch', .06], [-.42, 1.42, -.2, .92, .74, 3, 'schlaff', .15],
  [-.86, 1.78, .3, .76, .62, 5, 'hoch', .05], [-.12, 1.82, -.5, .74, .6, 11, 'breit', .09], [-.52, 2.1, .1, .74, .56, 0, 'rum', .12]
];
/* hoehe(p): 1 as it is found, 1.22 with a teacher in it, .5 half, 0 nothing. zuckt(): one shoulder rises, slowly, and sinks again. teil(n): one of the jumpers. What disappears in it stands between the two layers: z of the mountain -.12 */
export function berg() {
  const g = neu(), r = { g, p: 1, schulter: 0 }, fuell = gruppe(g, 0, 0, -.2);
  put(fuell, card(3, 2.5, k => { const p = k.kurve([[-1.45, .04], [1.45, .04], [1.46, .6], [1.1, 1.1], [.55, 1.35], [.1, 2], [-.4, 2.36], [-.95, 2.2], [-1.3, 1.5], [-1.5, .7]], '#6d3b4e', { edge: .05 }); k.g.save(); k.g.clip(p); [['#8d4a58', -.8, .5], ['#3d6f78', .7, .4], ['#a8683a', -.4, 1.3], ['#5a4c86', .2, .9], ['#7a8a4a', -.9, 1.7]].forEach(([c, x, y]) => k.ell(x, y, .55, .3, c, { edge: .03, n: 14 })); k.g.restore(); }), 0, 0, 0);
  const T1 = LAGE.map(([x, y, w, sx, sy, c, form, z, knopf]) => { const m = put(g, pulliKarte(c, form, { knopf }), x, y, z); m.scale.set(sx, sy, 1); m.rotation.z = w; m.userData = { x, y, w }; return m; });
  const stell = () => { const p = r.p, s = Math.max(1, p); fuell.visible = p > .1; fuell.scale.set(p < 1 ? .86 + .14 * p : 1, p < 1 ? Math.max(.1, p * .86) : p, 1); T1.forEach((m, i) => { const u = m.userData, hebt = r.schulter * Math.max(0, Math.min(1, (u.y - .7) / .9)) * (u.x < .1 ? 1 : .15); m.visible = i === 0 ? p > .02 : u.y <= 2.34 * p; m.position.set(u.x + hebt * -.04, u.y * s + hebt * .34, m.position.z); m.rotation.z = u.w + hebt * .16; }); };
  /* the glove that has been missing since January */
  const h = r.handschuh = gruppe(g, 1.0, 1.12, .1); put(h, mitte(card(1, 1.2, k => { const R = '#e0301f'; k.kurve([[-.2, .02], [.2, .02], [.22, .4], [-.22, .4]], '#a81f16', { edge: .035 }); for (let q = -.14; q < .2; q += .07) k.line([[q, .06], [q, .34]], 'rgba(40,10,15,.3)', .016); k.kurve([[-.24, .36], [.24, .36], [.28, .66], [.24, 1.0], [0, 1.1], [-.2, 1.0], [-.26, .66]], R); k.kurve([[-.2, .46], [-.44, .6], [-.44, .8], [-.32, .84], [-.16, .7]], R, { edge: .04 }); }, { px: 200, glow: '#ffffff', glowI: .14 }), .1), 0, 0, 0); h.rotation.z = -.95; h.visible = false;
  Object.assign(r, { hoehe(p) { r.p = p; stell(); }, teil: n => T1[n], teile: T1, stell,
    async zuckt(zack) { if (zack) return; const q = r.p; for (const s of [.25, .6, .9, 1, 1, 1, .7, .3, -.08, 0]) { r.schulter = s; stell(); await warte(TAKT * (s === 1 ? 1.6 : 1)); if (r.p !== q) break; } r.schulter = 0; stell(); } });
  /* the whole of it, s times a quarter higher and down again */
  r.hebt = async s => { const q = r.p; for (const h of [.3, .75, 1, 1, .8, .35, -.12, 0]) { g.scale.y = 1 + .28 * s * h; g.rotation.z = -.03 * h * s; await warte(TAKT); if (r.p !== q) { g.scale.y = 1; g.rotation.z = 0; return false; } } return true; };
  stell(); return r;
}

/* ---------- bed ---------- */
/* seen from its long side, the pillow on the right. gemacht(an): made, or as it was left this morning */
export function bett() {
  const g = neu(), r = { g };
  put(g, card(.9, 2.1, k => { k.rect(-.2, .02, .4, 1.86, H1); k.rect(-.27, 1.74, .54, .2, H2, { edge: .035 }); k.line([[-.07, .2], [-.07, 1.6]], H2, .025); }), 1.62, 0, .05); put(g, card(.8, 1.5, k => { k.rect(-.17, .02, .34, 1.26, H1); k.rect(-.24, 1.12, .48, .18, H2, { edge: .035 }); }), -1.62, 0, .05);
  put(g, card(3.3, 1, k => { k.rect(-1.55, .3, 3.1, .34, H1); k.line([[-1.45, .4], [1.45, .4]], H2, .025); k.rect(-1.5, .6, 3, .28, '#f2ead8', { edge: .035 }); }), 0, 0, .1); put(g, card(3.2, .7, k => k.flat(-1.5, 0, 3, .6, '#3a2230'), { cast: false }), 0, 0, -.35);
  const oben = put(g, card(3, 1.2, k => { k.flat(-1.5, 0, 3, 1.2, '#efe6d2'); k.flat(-1.5, 0, 2.05, 1.2, '#2f8d92'); for (let i = 0; i < 26; i++) k.dot(-1.42 + (i * .618 % 1) * 1.9, .1 + (i * .414 % 1), .05, i % 3 ? '#ffe28a' : '#f6f0dc'); }, { solid: true, cast: false }), 0, .87, .1); oben.rotation.x = -Math.PI / 2 + .02;
  const muster = (k, p) => { k.g.save(); k.g.clip(p); for (let i = 0; i < 30; i++) { const x = -1.5 + (i * .618 % 1) * 2.4, y = .1 + (i * .414 % 1) * 1.1; k.g.save(); k.g.translate(x, y); k.g.rotate(i); k.g.fillStyle = i % 3 ? '#ffe28a' : '#f6f0dc'; k.g.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? .032 : .078, a = j * .628; k.g[j ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } k.g.fill(); k.g.restore(); } k.g.restore(); };
  r.decke = gruppe(g, 0, 0, .16); r.glatt = put(r.decke, card(3.3, 1.2, k => { const p = k.kurve([[-1.56, .3], [-.6, .26], [.5, .3], [.56, .62], [.54, .96], [-.5, .99], [-1.54, .97], [-1.6, .7]], '#2f8d92'); muster(k, p); k.line([[.3, .32], [.3, .95]], '#f2ead8', .09); }, { px: 150 }));
  r.wild = put(r.decke, card(3.6, 1.7, k => { const p = k.kurve([[-1.7, .1], [-1, .24], [-.5, .06], [.1, .28], [.62, .36], [.86, .8], [.5, 1.2], [.05, 1.12], [-.4, 1.46], [-1, 1.22], [-1.5, 1.24], [-1.74, .8]], '#2f8d92'); muster(k, p); for (const q of [[[-1.2, .4], [-.9, .9]], [[-.2, .5], [-.4, 1.1]], [[.3, .6], [.1, .9]]]) k.line(q, 'rgba(10,50,60,.35)', .05); }, { px: 150 }));
  r.kissen = gruppe(g, .98, .84, .02); put(r.kissen, card(1.4, .9, k => { k.kurve([[-.6, .06], [-.2, .1], [.25, .08], [.62, .05], [.56, .32], [.62, .62], [.2, .58], [-.25, .6], [-.62, .64], [-.55, .32]], '#f7f3ea'); k.line([[-.4, .2], [-.3, .34], [-.4, .48]], '#cfc8bd', .025); k.line([[.4, .2], [.3, .34], [.42, .48]], '#cfc8bd', .025); for (const x of [-.16, .04, .24]) k.dot(x, .33, .035, '#7fa8d8'); }, { px: 180 }), 0, 0, 0); r.kissen.rotation.z = -.05;
  r.gemacht = an => { r.glatt.visible = an; r.wild.visible = !an; oben.visible = an; r.kissen.rotation.z = an ? -.03 : -.34; r.kissen.position.y = an ? .84 : .9; }; r.gemacht(true); return r;
}

/* ---------- wardrobe ---------- */
/* dick(p): 0 slim, 1 twice as wide, with doors like a barrel. knarrt(): the doors work for a moment */
export function schrank() {
  const g = neu(), r = { g, p: 0 }, h = 4.15, w = 2.1;
  const m = put(g, card(w, h + .1, k => { const C = '#cf7f45', D = '#a95f2e', E = '#e39a5e'; k.rect(-.9, .02, .24, .2, H2, { edge: .03 }); k.rect(.66, .02, .24, .2, H2, { edge: .03 }); k.rect(-.95, .16, 1.9, 3.72, C); k.rect(-1, 3.78, 2, .26, D, { edge: .04 });
    for (const s of [-1, 1]) { k.rect(s < 0 ? -.86 : .03, .32, .83, 3.36, E, { edge: .03 }); for (const [y, l] of [[.5, 1.3], [2.0, 1.5]]) k.rect(s < 0 ? -.74 : .15, y, .59, l, D, { edge: .025 }); k.dot(s * .13, 1.92, .065, F.gold); k.dot(s * .13 - .015, 1.94, .022, '#fff6d0'); }
    k.line([[0, .3], [0, 3.7]], '#5b2f16', .035); k.rect(.2, 2.66, .5, .36, F.creme, { edge: .02 }); k.dot(.36, 2.85, .07, F.rot); k.line([[.5, 2.74], [.62, 2.94]], '#2f7f86', .03); k.ell(-.45, 2.72, .15, .15, F.gelb, { n: 9, edge: .02 }); }, { px: 150 }));
  const form = biegsam(m, w, h + .1, (x, y, p) => { const b = Math.sin(Math.max(0, Math.min(1, (y - .15) / 3.7)) * Math.PI); return [x * (1 + p * (.42 + .5 * b)), y + p * .1 * (y / h) * (1 - x * x), p * .55 * b * Math.max(0, 1 - x * x * .8)]; });
  /* what no longer fits: it looks out between the doors */
  r.quillt = gruppe(g, 0, 0, .06); const Z = [[0, 1.0, .5, 0, 1.0], [.05, 2.4, -.7, 6, .8], [-.02, 3.2, .4, 2, .7]].map(([x, y, w, c, l]) => { const a = put(r.quillt, aermelKarte(c, l, .15), x, y, 0); a.rotation.z = w; return a; });
  const stell = p => { form(p); Z.forEach((a, i) => { a.visible = p > [.3, .55, .8][i]; a.position.z = p * .55 + .03; }); }; r.dick = p => { r.p = p; stell(p); }; r.dick(0);
  r.knarrt = async zack => { if (zack) return; const p = r.p; for (const d of [.05, .12, .07, .15, .1, .04, 0]) { stell(p + d); g.rotation.z = (d - .07) * .14; await warte(TAKT); if (r.p !== p) return; } g.rotation.z = 0; };
  return r;
}

/* ---------- carpet ---------- */
const BLAU = '#2f6fc0', BLAU2 = '#1f4f96', muster = (k, w, t) => { k.cut([[-w / 2 + .1, .1], [w / 2 - .1, .1], [w / 2 - .1, t - .1], [-w / 2 + .1, t - .1]], BLAU, { edge: .05, shade: .06, jit: .05 }); k.g.strokeStyle = '#ffe28a'; k.g.lineWidth = .06; k.g.strokeRect(-w / 2 + .32, .3, w - .64, t - .6); k.g.strokeStyle = BLAU2; k.g.lineWidth = .1; k.g.strokeRect(-w / 2 + .5, .46, w - 1, t - .92); for (let x = -w / 2 + 1.1, i = 0; x < w / 2 - .8; x += .95, i++) for (const y of [t * .34, t * .66]) { const q = i % 2 ? .17 : .24; k.cut([[x - q, y], [x, y - q * .8], [x + q, y], [x, y + q * .8]], i % 2 ? '#ffe28a' : '#8fc4f2', { edge: 0 }); } for (let x = -w / 2 + .14; x < w / 2 - .1; x += .12) for (const y of [.0, t - .1]) k.line([[x, y], [x + .02, y + .1]], '#cfe2fa', .025); };
/* lying: origin in its middle. rolled up: origin in the middle of the roll, along x, so that it can lie on a shoulder */
export function teppich(gerollt, w = 9.2, t = 3.6) { const g = neu(); if (!gerollt) { amBoden(g, w, t, k => muster(k, w, t), 0, 0, 0, { px: 90 }); return g; }
  put(g, mitte(card(4.2, 1, k => { const p = k.kurve([[-1.8, .2], [-1.4, .16], [1.5, .16], [1.86, .2], [1.9, .5], [1.86, .8], [1.5, .84], [-1.4, .84], [-1.8, .8], [-1.86, .5]], BLAU); k.g.save(); k.g.clip(p); for (let x = -1.5; x < 1.6; x += .5) k.cut([[x - .14, .5], [x, .3], [x + .14, .5], [x, .7]], '#ffe28a', { edge: 0 }); k.line([[-1.8, .28], [1.8, .28]], BLAU2, .05); k.g.restore(); k.ell(-1.76, .5, .2, .34, '#8fc4f2', { n: 18, edge: .035 }); k.g.strokeStyle = BLAU2; k.g.lineWidth = .035; k.g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .42, q = .02 + i * .0072; k.g[i ? 'lineTo' : 'moveTo'](-1.76 + Math.cos(a) * q * .56, .5 + Math.sin(a) * q); } k.g.stroke(); for (const x of [-.7, .8]) k.line([[x, .14], [x + .03, .86]], '#c9a062', .055); }, { px: 150 }), .5)); return g; }

/* ---------- alarm clock ---------- */
/* huepft(an): it rings and jumps on the spot. sockel(an): on a plinth with a brass plate, or on its little stool. glocke(an): the glass cover */
export function wecker() {
  const g = neu(), r = { g, an: false, y: .95 }; r.hocker = put(g, card(1.3, 1.1, k => { for (const s of [-1, 1]) k.cut([[s * .4, .02], [s * .52, .02], [s * .34, .86], [s * .22, .86]], H2, { edge: .03 }); k.line([[-.38, .34], [.38, .34]], H2, .06); k.rect(-.5, .8, 1, .16, H3, { edge: .04 }); }));
  r.plinth = put(g, card(1.6, 1.15, k => { k.rect(-.68, .02, 1.36, .18, F.gips2); k.rect(-.54, .18, 1.08, .64, F.gips); k.rect(-.66, .8, 1.32, .16, F.gips2); k.rect(-.38, .36, .76, .28, '#dda733', { edge: .025 }); k.text('WECKER', 0, .44, .125, '#4a2f08'); }, { px: 180 }));
  const u = r.uhr = gruppe(g, 0, r.y, .04); const S = .92; put(u, card(1.3, 1.45, k => { k.line([[-.24, .22], [-.36, .04]], '#5a3a22', .09); k.line([[.24, .22], [.36, .04]], '#5a3a22', .09); k.ell(-.27, 1.0, .2, .17, F.gold, { n: 14, edge: .035 }); k.ell(.27, 1.0, .2, .17, F.gold, { n: 14, edge: .035 }); k.g.strokeStyle = '#5c6a75'; k.g.lineWidth = .05; k.g.beginPath(); k.g.arc(0, 1.12, .15, 0, Math.PI); k.g.stroke(); k.ell(0, .6, .45, .45, '#e0402b', { n: 26, edge: .045 }); k.ell(0, .6, .34, .34, '#fff8e6', { n: 26, edge: .015 }); for (let i = 0; i < 12; i++) k.dot(Math.sin(i * .5236) * .28, .6 + Math.cos(i * .5236) * .28, i % 3 ? .014 : .026, F.tusche); k.line([[0, .6], [-.12, .72]], F.tusche, .045); k.line([[0, .6], [.02, .84]], F.tusche, .032); k.dot(0, .6, .035, F.rot); }, { px: 220 })); u.scale.setScalar(S);
  r.hammer = put(u, mitte(card(.4, .5, k => { k.line([[0, .02], [0, .3]], '#5c6a75', .035); k.ell(0, .33, .08, .065, '#5c6a75', { n: 9, edge: .02 }); }, { px: 200 }), .02), 0, .98, -.02);
  r.striche = put(u, card(2.6, 1.7, k => { for (const s of [-1, 1]) for (const [a, b, c, d] of [[.62, .9, .92, 1.08], [.66, .62, 1.02, .62], [.6, .34, .88, .16], [.42, 1.24, .6, 1.5]]) k.line([[s * a, b], [s * c, d]], F.rot, .055); }, { cast: false, glow: '#ffffff', glowI: .3 }), 0, 0, -.03);
  r.glas = gruppe(g, 0, r.y + .02, .22); const gl = put(r.glas, schein(1.7, 1.75, k => { const p = new Path2D(); p.moveTo(-.7, .06); p.lineTo(-.7, .95); p.bezierCurveTo(-.7, 1.75, .7, 1.75, .7, .95); p.lineTo(.7, .06); p.closePath(); k.g.fillStyle = 'rgba(150,200,215,.13)'; k.g.fill(p); k.g.strokeStyle = 'rgba(225,245,250,.75)'; k.g.lineWidth = .035; k.g.stroke(p); k.line([[-.54, .3], [-.54, .95], [-.42, 1.24]], 'rgba(255,255,255,.7)', .06); k.line([[.55, .24], [.55, .5]], 'rgba(255,255,255,.5)', .045); })); gl.material.map.generateMipmaps = false;
  put(r.glas, card(.4, .3, k => k.ell(0, .13, .1, .09, F.gold, { n: 10, edge: .025 }), { px: 180 }), 0, 1.5, 0); put(r.glas, card(1.7, .2, k => k.rect(-.74, .03, 1.48, .1, '#6b430c', { edge: .025 }), { px: 150 }), 0, -.02, .01);
  Object.assign(r, { huepft(an) { r.an = an; if (!an) { u.position.set(0, r.y, .04); u.rotation.z = 0; r.hammer.rotation.z = -.5; r.striche.visible = false; } }, sockel(an) { r.plinth.visible = an; r.hocker.visible = !an; }, glocke(an) { r.glas.visible = an; }, tick(n) { if (!r.an) return; const zu = r.glas.visible, i = n % 3; u.position.y = r.y + (i === 0 ? 0 : (zu ? .07 : .17) * (i === 1 ? 1 : .7)); u.position.x = (n % 2 ? 1 : -1) * .025; u.rotation.z = Math.sin(n * 2.1) * (zu ? .06 : .1); r.hammer.rotation.z = n % 2 ? .75 : -.75; r.striche.visible = n % 4 < 3; r.striche.scale.setScalar(zu ? .56 : n % 2 ? 1 : 1.08); r.striche.position.y = zu ? .26 : 0; } });
  r.sockel(false); r.glocke(false); r.huepft(false); return r;
}

/* ---------- chairs ---------- */
/* 'schreibtisch': with castors and a jumper over its back (r.pulli). 'klein': the wooden one that was a mountain */
export function stuhl(art = 'schreibtisch') {
  const g = neu(), r = { g };
  if (art === 'klein') { put(g, card(1.5, 1.9, k => { for (const s of [-1, 1]) k.rect(s * .4 - .06, .7, .12, 1.05, F.rot, { edge: .035 }); k.kurve([[-.52, 1.5], [.52, 1.5], [.54, 1.76], [0, 1.84], [-.54, 1.76]], F.rot); k.rect(-.4, 1.1, .8, .14, F.rot, { edge: .03 }); }), 0, 0, -.2); put(g, card(1.5, 1, k => { for (const s of [-1, 1]) k.cut([[s * .46, .02], [s * .56, .02], [s * .48, .7], [s * .36, .7]], '#b8321f', { edge: .03 }); k.rect(-.56, .66, 1.12, .17, '#ef6a4e', { edge: .04 }); }), 0, 0, .12); return r; }
  put(g, card(1.7, 2.6, k => { k.rect(-.06, 1.1, .12, .5, '#4c5963', { edge: .025 }); k.kurve([[-.56, 1.5], [.56, 1.5], [.62, 2.05], [.46, 2.42], [-.46, 2.42], [-.62, 2.05]], '#2f7f86'); }), 0, 0, -.25);
  put(g, card(1.9, 1.4, k => { k.line([[0, .16], [-.6, .12]], '#4c5963', .09); k.line([[0, .16], [.6, .12]], '#4c5963', .09); for (const x of [-.6, 0, .6]) k.dot(x, .08, .085, F.tusche); k.rect(-.06, .14, .12, .8, '#4c5963', { edge: .025 }); k.kurve([[-.68, .9], [.68, .9], [.7, 1.08], [.55, 1.2], [-.55, 1.2], [-.7, 1.08]], '#256a70'); }), 0, 0, .1);
  const p = r.pulli = put(g, pulliKarte(8, 'schlaff'), 0, 1.86, -.16); p.scale.set(.96, .86, 1); return r;
}

/* ---------- where something has stood: a light patch on dark boards, with a rim of dust ---------- */
const UMRISS = { bett: [3.7, 1.9], schrank: [2.3, 1], berg: [3, 1.7], turm: [1.2, 1], stuhl: [1.5, 1.2] }, FLECK = '#f3cf94', RAND = '#8a5a32';
export function umriss(art) {
  const [w, t] = UMRISS[art], g = neu(), fleck = (k, P, c = FLECK) => { const p = new Path2D(); P.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0], q[1])); p.closePath(); k.g.lineJoin = 'round'; k.g.strokeStyle = 'rgba(95,58,30,.5)'; k.g.lineWidth = .15; k.g.stroke(p); k.g.strokeStyle = RAND; k.g.setLineDash([.09, .06]); k.g.lineWidth = .05; k.g.stroke(p); k.g.setLineDash([]); k.g.fillStyle = c; k.g.fill(p); }, oval = (a, b, n, u = 0) => Array.from({ length: n }, (_, i) => { const q = 1 - (i % 2) * u, x = i / n * 6.2832; return [Math.cos(x) * a * q, t / 2 + Math.sin(x) * b * q]; });
  amBoden(g, w, t, k => {
    if (art === 'bett') { fleck(k, [[-1.68, .2], [1.68, .2], [1.68, 1.7], [-1.68, 1.7]]); k.g.strokeStyle = 'rgba(150,100,55,.75)'; k.g.lineWidth = .04; k.g.beginPath(); k.g.roundRect(.72, .42, .76, 1.06, .16); k.g.stroke(); k.g.fillStyle = '#fbe2b4'; k.g.fill(); for (const x of [-1.52, 1.52]) for (const y of [.34, 1.56]) k.dot(x, y, .07, '#a5713f'); k.line([[.45, .3], [.45, 1.6]], 'rgba(150,100,55,.45)', .03); }
    if (art === 'schrank') { fleck(k, [[-1.02, .18], [1.02, .18], [1.02, .82], [-1.02, .82]]); for (const x of [-.88, .88]) for (const y of [.3, .7]) k.dot(x, y, .07, '#a5713f'); }
    if (art === 'berg') fleck(k, oval(1.36, .7, 26, .09)); if (art === 'turm') fleck(k, [[-.42, .2], [.44, .16], [.47, .78], [-.4, .84]]);
    if (art === 'stuhl') { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3; k.line([[0, .6], [Math.cos(a) * .56, .6 + Math.sin(a) * .42]], RAND, .17); k.line([[0, .6], [Math.cos(a) * .56, .6 + Math.sin(a) * .42]], FLECK, .11); k.dot(Math.cos(a) * .56, .6 + Math.sin(a) * .42, .09, FLECK, .075); } }
  }, 0, 0, 0, { px: 130, glow: '#ffffff', glowI: .3 }); return g;
}
