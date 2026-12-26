// Episode 9: what the figures wear, hold and look like from behind. Only drawings, nothing in here moves; regie9.js hangs them on.
import * as T from 'three';
import { card, put, gruppe, F, reseed } from './papier.js';

const frei = () => gruppe({ add() { } }), KI = '#dfe6ea', D = '#a9b6bf', WOLLE = '#d99b30', WOLLE2 = '#a9701b', STREIF = '#a8402c';
/* the hero's hair from behind */
const haar = (k, y0) => k.cut([[-.36, .16], [-.5, .3], [-.66, .7], [-.7, 1.2], [-.52, 1.5], [-.6, 1.76], [-.3, 1.68], [-.2, 1.96], [0, 1.72], [.2, 1.98], [.3, 1.7], [.58, 1.78], [.52, 1.5], [.71, 1.16], [.66, .68], [.5, .3], [.38, .18], [.24, .3], [.1, .14], [-.06, .3], [-.22, .14]].map(([x, y]) => [x, y + y0]), F.haar);

/* the overall was slept in: creases, a buttoned-up mistake, a down feather. Lies on the front of the overall */
export const knitter = () => card(2, 2.2, k => {
  const L = [[[-.5, 1.32], [-.28, 1.2], [-.34, 1.04]], [[.52, 1.2], [.3, 1.12], [.36, .98]], [[-.56, .86], [-.3, .92], [-.12, .8]], [[.58, .8], [.24, .84]], [[-.6, .36], [-.36, .3], [-.2, .4]], [[.62, .34], [.4, .28], [.16, .38]], [[-.2, .2], [.1, .26]]];
  for (const p of L) { k.line(p, '#94a4af', .028); k.line(p.map(([x, y]) => [x + .015, y + .03]), '#f7fbfd', .018); }
  k.kurve([[.4, 1.34], [.5, 1.4], [.52, 1.58], [.42, 1.52]], '#ffffff', { edge: .012 }); k.line([[.4, 1.34], [.5, 1.56]], D, .012);
}, { cast: false });

/* ---------- from behind ---------- */
/* the hero in his own clothes, without the overall */
export function heldRuecken() {
  reseed(91); const g = frei(), R = F.rot, B = '#2f7f86';
  put(g, card(1.6, 1.1, k => { k.cut([[-.36, .16], [-.05, .16], [-.03, 1], [-.4, 1]], '#2b3f6b'); k.cut([[.05, .16], [.36, .16], [.4, 1], [.03, 1]], '#2b3f6b'); k.kurve([[-.44, .05], [-.06, .05], [-.06, .28], [-.4, .28]], F.creme); k.kurve([[.06, .05], [.44, .05], [.4, .28], [.06, .28]], F.creme); }), 0, 0, -.02);
  for (const s of [-1, 1]) put(g, card(1.2, 1.6, k => { k.kurve([[s * .02, 1.42], [s * .26, 1.4], [s * .34, .8], [s * .32, .4], [s * .08, .4], [s * .04, .8]], R); k.kurve([[s * .08, .22], [s * .3, .22], [s * .34, .42], [s * .08, .44]], F.haut, { edge: .03 }); }), s * .44, .36, -.03);
  put(g, card(1.6, 1.5, k => { k.kurve([[-.46, .06], [.46, .06], [.52, .6], [.52, 1.12], [.22, 1.3], [-.22, 1.3], [-.52, 1.12], [-.52, .6]], R); k.line([[-.4, .16], [.4, .16]], '#a3261a', .03); k.kurve([[-.34, 1.02], [.34, 1.02], [.24, 1.42], [-.24, 1.42]], '#c93524', { edge: .03 }); }), 0, .58, .01);
  put(g, card(1.9, 2.4, k => { k.ell(-.58, .7, .13, .18, F.haut2); k.ell(.58, .7, .13, .18, F.haut2); haar(k, 0); for (const [a, c] of [[[-.4, 1.4], [-.3, .5]], [[-.12, 1.6], [-.08, .55]], [[.18, 1.6], [.16, .5]], [[.44, 1.4], [.36, .55]]]) k.line([a, c], '#4a3040', .03); }, { px: 180 }), 0, 1.76, .05);
  return g;
}
export function mutterRuecken() {
  reseed(92); const g = frei(), J = '#e08a1e', J2 = '#b5650f';
  put(g, card(2.4, 2.8, k => { for (const s of [-1, 1]) { k.cut([[s * .05, .2], [s * .36, .2], [s * .42, 1.2], [s * .03, 1.2]], '#2b3f6b'); k.kurve([[s * .04, .04], [s * .5, .04], [s * .4, .34], [s * .05, .34]], '#7d3f24'); } k.kurve([[-.66, .5], [.66, .5], [.58, 1.4], [.64, 2.2], [.3, 2.5], [-.3, 2.5], [-.64, 2.2], [-.58, 1.4]], J); k.line([[-.6, .62], [.6, .62]], J2, .05); }), 0, 0, 0);
  for (const s of [-1, 1]) put(g, card(1.2, 1.8, k => { k.kurve([[s * .02, 1.6], [s * .26, 1.56], [s * .36, .9], [s * .32, .42], [s * .06, .42], [s * .04, .9]], J); k.kurve([[s * .08, .2], [s * .3, .2], [s * .33, .44], [s * .07, .46]], F.haut, { edge: .03 }); }), s * .5, .66, -.03);
  put(g, card(2.2, 2.2, k => { k.kurve([[-.62, .02], [-.2, -.04], [.2, -.04], [.62, .02], [.82, .5], [.78, 1.1], [.5, 1.6], [0, 1.72], [-.5, 1.6], [-.78, 1.1], [-.82, .5]], F.haar); for (const x of [-.45, -.15, .16, .46]) k.line([[x, .16], [x * .9, 1.4]], '#4a3040', .03); }), 0, 2.36, .06);
  return g;
}
export function kowalkeRuecken() {
  reseed(93); const g = frei(), K = '#5d7a3a', K2 = '#46602a', H = '#c7b38c';
  put(g, card(3, 2.5, k => {
    k.kurve([[-.7, .04], [-.1, .04], [-.1, .34], [-.5, .36]], '#5a3a22'); k.kurve([[.1, .04], [.7, .04], [.5, .36], [.1, .34]], '#5a3a22'); k.kurve([[-.9, .25], [.9, .25], [1.15, 1], [.98, 1.75], [.5, 2.12], [-.5, 2.12], [-.98, 1.75], [-1.15, 1]], H);
    k.kurve([[-.85, .2], [-.08, .2], [0, .4], [.08, .2], [.85, .2], [1.02, .95], [.72, 1.32], [-.72, 1.32], [-1.02, .95]], K); k.line([[-.6, 1.24], [.42, 2.06]], K2, .16); k.line([[.6, 1.24], [-.42, 2.06]], K2, .16); k.dot(0, 1.72, .09, F.gold); k.rect(-.66, .62, .5, .42, K2, { edge: .025 }); k.rect(.16, .62, .5, .42, K2, { edge: .025 });
  }), 0, 0, 0);
  for (const s of [-1, 1]) put(g, card(1.4, 1.7, k => { k.kurve([[s * -.06, 1.5], [s * .3, 1.42], [s * .42, .8], [s * .38, .44], [s * .02, .44], [s * -.02, .8]], H); k.kurve([[s * .04, .16], [s * .36, .16], [s * .4, .46], [s * .02, .48]], F.haut2, { edge: .035 }); }), s * .92, .34, .04);
  put(g, card(2.4, 2.2, k => { k.ell(-.74, .7, .16, .22, F.haut2); k.ell(.74, .7, .16, .22, F.haut2); k.kurve([[-.62, .05], [0, -.06], [.62, .05], [.8, .55], [.6, 1.3], [-.6, 1.3], [-.8, .55]], F.haut2); k.kurve([[-.74, .42], [-.4, .3], [0, .36], [.4, .3], [.74, .42], [.78, .95], [-.78, .95]], '#8f8a86', { edge: .03 }); k.kurve([[-.8, .9], [.8, .9], [.8, 1.4], [.4, 1.8], [-.4, 1.8], [-.8, 1.4]], '#8c4a2c'); k.line([[-.76, 1], [.76, 1]], '#6f3820', .08); }), 0, 1.95, .08);
  return g;
}
/* the tip of a nose that looks out on one side while he turns his head */
export const nasenspitze = () => card(.5, .4, k => k.kurve([[-.12, .08], [.06, .06], [.16, .16], [.06, .27], [-.12, .26]], F.haut2, { edge: .025 }));
/* a waving arm in the sleeve of the overall; origin at the shoulder, points upwards */
export const winkArm = () => card(1, 1.6, k => { k.kurve([[-.17, .02], [.17, .02], [.16, .6], [.17, 1.02], [-.17, 1.02], [-.16, .6]], KI); k.line([[-.15, .92], [.15, .92]], D, .025); k.kurve([[-.15, .98], [.15, .98], [.22, 1.2], [.14, 1.42], [-.14, 1.42], [-.22, 1.2]], F.haut, { edge: .03 }); });

/* ---------- mother ---------- */
/* hose and nozzle of the vacuum cleaner, from the canister on the left up to her hand and down to the floor */
export const schlauch = () => card(2.6, 1.9, k => { k.g.lineCap = 'round'; for (const [c, w] of [['#20262b', .15], ['#4c5963', .1]]) { k.g.strokeStyle = c; k.g.lineWidth = w; k.g.beginPath(); k.g.moveTo(-1.1, .5); k.g.bezierCurveTo(-.9, 1.4, -.5, 1.7, -.16, 1.36); k.g.stroke(); } k.line([[-.2, 1.42], [.78, .16]], '#c9d0d0', .1); k.kurve([[.5, .04], [1.14, .04], [1.1, .18], [.72, .22]], '#3f4a52'); });
/* her year card: large enough to be read by a night watchman */
/* fingers that come over a shoulder from behind */
export const tasthand = () => card(.8, .7, k => { k.kurve([[-.24, .3], [.26, .3], [.3, .56], [-.24, .58]], KI, { edge: .03 }); for (let i = 0; i < 4; i++) k.kurve([[-.22 + i * .12, .06], [-.13 + i * .12, .04], [-.1 + i * .12, .3], [-.12 + i * .12, .38], [-.23 + i * .12, .38], [-.24 + i * .12, .3]], F.haut, { edge: .022 }); }, { px: 230 });
/* a rope of length 1, hanging through a little; it is stretched by its scale */
export const seil = () => { const m = card(1.2, 1, k => { const S = k.g; S.lineCap = 'round'; for (const [c, w] of [['#6b430c', .1], ['#e0b060', .06]]) { S.strokeStyle = c; S.lineWidth = w; S.beginPath(); S.moveTo(-.5, .62); S.quadraticCurveTo(0, .3, .5, .6); S.stroke(); } }, { px: 150, cast: false }); m.geometry.translate(.5, 0, 0); return m; };
export const jahreskarte = () => card(1.1, .9, k => { k.rect(-.42, .1, .84, .58, F.gelb, { edge: .035 }); k.text('JAHRESKARTE', 0, .5, .095, F.rot); k.ell(-.24, .29, .1, .12, F.haut, { edge: .015, n: 12 }); k.line([[-.04, .36], [.3, .36]], '#6b430c', .025); k.line([[-.04, .26], [.22, .26]], '#6b430c', .025); }, { px: 240 });
/* her arm round the child, drawn once more in front of him: sleeve and hand from the right */
export const umarmArm = () => card(2, 1.1, k => { k.kurve([[.9, .5], [.86, .86], [.2, .74], [-.44, .56], [-.42, .24], [.2, .34]], '#e08a1e'); k.line([[-.36, .3], [-.38, .52]], '#b5650f', .04); k.kurve([[-.4, .24], [-.4, .56], [-.66, .56], [-.86, .4], [-.7, .22]], F.haut, { edge: .03 }); for (const y of [.33, .42]) k.line([[-.8, y], [-.62, y + .01]], '#b67a55', .016); });

/* ---------- Broemmel's jumper under the uniform ---------- */
const masche = (k, x0, x1, y, h) => { for (let x = x0; x < x1; x += .09) k.line([[x, y], [x + .02, y + h]], WOLLE2, .028); };
export const kragen = () => card(2.2, 1.1, k => { /* a roll neck, two folds; without a light stripe, which looked like teeth */ k.kurve([[-.6, .06], [0, -.0], [.6, .06], [.7, .22], [.6, .4], [0, .36], [-.6, .4], [-.7, .22]], WOLLE); masche(k, -.56, .56, .07, .24); k.kurve([[-.5, .34], [0, .28], [.5, .34], [.58, .48], [.48, .62], [0, .58], [-.48, .62], [-.58, .48]], WOLLE); masche(k, -.46, .46, .34, .2); });
export const buendchen = () => card(.95, .6, k => { k.kurve([[-.34, .1], [.34, .1], [.4, .3], [.32, .5], [-.32, .5], [-.4, .3]], WOLLE); k.kurve([[-.38, .24], [.38, .24], [.38, .34], [-.38, .34]], STREIF, { edge: 0 }); masche(k, -.26, .28, .12, .1); masche(k, -.24, .26, .37, .1); });
export const bund = () => card(2, .7, k => { k.kurve([[-.74, .3], [-.7, .1], [0, .02], [.7, .1], [.74, .3], [.6, .46], [0, .38], [-.6, .46]], WOLLE); masche(k, -.62, .62, .12, .18); });
/* legs of somebody who sits, seen from the front, knees wide apart */
export const sitzBeine = () => card(2.6, 1.3, k => { for (const s of [-1, 1]) { k.cut([[s * .5, .1], [s * .86, .1], [s * .94, .8], [s * .5, .8]], F.blau2); k.kurve([[s * .04, .56], [s * .8, .5], [s * 1.02, .74], [s * .92, 1.06], [s * .5, 1.14], [s * .04, 1.08]], F.blau2); k.line([[s * .3, .7], [s * .8, .68]], '#101d33', .03); k.kurve([[s * .42, .03], [s * 1, .03], [s * .92, .26], [s * .5, .28]], F.tusche); } });

/* ---------- Herr Zahl ---------- */
export const zahlSchuh = () => card(.9, .6, k => { k.kurve([[-.3, .06], [.3, .06], [.36, .18], [.06, .3], [-.06, .46], [-.3, .44]], F.tusche); k.line([[-.26, .1], [.3, .1]], '#5b5f6d', .03); k.rect(-.28, .4, .24, .14, '#46536b', { edge: .025 }); });
/* a sleeve as a scarf, a jumper on his head like a cap */
export const aermelschal = () => card(2, 1.9, k => { k.kurve([[-.6, 1.3], [0, 1.12], [.6, 1.3], [.56, 1.6], [0, 1.46], [-.56, 1.6]], '#4f8a4c'); k.kurve([[.12, 1.36], [.46, 1.34], [.52, .5], [.5, .2], [.2, .2], [.18, .6]], '#4f8a4c'); for (const y of [.5, .8, 1.1]) k.line([[.2, y], [.48, y]], '#f3dcaa', .06); k.kurve([[.18, .1], [.52, .1], [.52, .28], [.18, .28]], '#3c6b3a', { edge: .025 }); });
export const pullimuetze = () => card(2.4, 1.3, k => { k.kurve([[-.62, .12], [.62, .12], [.74, .5], [.42, .92], [-.36, .96], [-.74, .52]], '#d9831c'); k.kurve([[-.68, .1], [.68, .1], [.7, .3], [-.7, .3]], '#b5650f', { edge: .025 }); k.kurve([[.5, .6], [.84, .5], [1.04, .1], [.8, .04], [.62, .34]], '#d9831c'); for (let x = -.5; x < .6; x += .16) k.line([[x, .46], [x + .05, .8]], '#f0b765', .03); });
export const kreideHand = () => card(.8, 1.3, k => { k.kurve([[-.16, .04], [.16, .04], [.15, .62], [-.15, .62]], '#8b6a3c'); k.kurve([[-.15, .58], [.15, .58], [.2, .82], [.1, 1], [-.12, 1], [-.2, .82]], F.haut, { edge: .03 }); k.rect(-.03, .92, .09, .3, '#ffffff', { edge: .015 }); });

/* ---------- Kowalke ---------- */
export const socken = () => card(1.9, .6, k => { for (const s of [-1, 1]) { k.kurve([[s * .08, .04], [s * .72, .04], [s * .54, .4], [s * .08, .42]], '#d8d2c0'); for (const y of [.14, .27]) k.line([[s * .12, y], [s * .58, y]], F.rot, .05); k.dot(s * .56, .1, .07, F.haut2); } });
export const lupe = () => { const m = card(1.3, 1.7, k => { k.rect(-.07, .04, .14, .66, '#8a5a30', { edge: .03 }); const G = k.g; G.fillStyle = 'rgba(205,235,245,.55)'; G.beginPath(); G.arc(0, 1.08, .4, 0, 7); G.fill(); G.strokeStyle = '#7d5a35'; G.lineWidth = .15; G.stroke(); G.strokeStyle = F.gold; G.lineWidth = .09; G.stroke(); k.line([[-.22, 1.14], [-.06, 1.3]], '#ffffff', .05); }); m.material.alphaTest = .3; return m; };
export const handschuh = () => card(.8, .8, k => { k.kurve([[-.2, .1], [.18, .1], [.26, .36], [.16, .62], [-.16, .62], [-.26, .36]], '#ffffff', { edge: .03 }); k.line([[-.18, .52], [.18, .52]], '#c4cdd4', .025); k.line([[-.06, .14], [-.05, .34]], '#c4cdd4', .02); k.line([[.07, .14], [.06, .34]], '#c4cdd4', .02); });

/* ---------- the overall without anybody in it ---------- */
const kittelVorn = k => { k.kurve([[-.7, .06], [.7, .06], [.62, .9], [.58, 1.5], [.24, 1.72], [-.24, 1.72], [-.58, 1.5], [-.62, .9]], KI); for (const s of [-1, 1]) { k.kurve([[s * .5, 1.56], [s * .74, 1.36], [s * .92, .5], [s * .62, .44], [s * .56, .9]], KI); k.line([[s * .64, .54], [s * .88, .58]], D, .03); } k.cut([[-.2, 1.72], [-.4, 1.5], [-.02, 1.08]], '#eef3f5', { edge: .025 }); k.cut([[.2, 1.72], [.4, 1.5], [.02, 1.08]], '#eef3f5', { edge: .025 }); k.line([[0, .14], [0, 1.1]], D, .03); [.4, .7, 1].forEach(y => k.dot(.07, y, .04, '#5c6a75')); for (const [a, b] of [[[-.5, .8], [-.2, .9]], [[.5, .5], [.2, .42]]]) k.line([a, b], '#94a4af', .026); };
/* steht: as stiff as it was slept in. liegt: a heap, the label on top is hung on by regie9.js. hinten: held up, its back towards us */
export const kittelSteht = () => card(2.1, 2, k => { k.ell(0, 1.66, .24, .08, '#8d9ba5', { edge: .02 }); kittelVorn(k); });
export const kittelLiegt = () => card(2.8, 1.1, k => { k.kurve([[-1.16, .06], [1.1, .05], [1.22, .26], [.8, .5], [.3, .62], [-.4, .66], [-.86, .46], [-1.24, .28]], KI); k.kurve([[-.96, .08], [-.5, .1], [-.42, .34], [-.9, .3]], '#cfd9de', { edge: .025 }); k.kurve([[.5, .08], [1, .08], [.96, .3], [.54, .32]], '#cfd9de', { edge: .025 }); k.line([[-.4, .54], [0, .42], [.4, .5]], D, .03); k.line([[-.2, .12], [.24, .16]], D, .03); });
export const kittelHinten = () => card(2.1, 2, k => { k.kurve([[-.7, .06], [.7, .06], [.64, .9], [.62, 1.48], [.26, 1.74], [-.26, 1.74], [-.62, 1.48], [-.64, .9]], KI); for (const s of [-1, 1]) k.kurve([[s * .5, 1.56], [s * .74, 1.4], [s * .94, .7], [s * .66, .6], [s * .56, .96]], KI); k.line([[0, .12], [0, .62]], D, .035); k.rect(-.5, .5, 1, .13, '#cfd9de', { edge: .025 }); for (const x of [-.42, .42]) k.dot(x, .565, .035, '#5c6a75'); });

/* ---------- carrying ---------- */
/* a stack that is far too high: books, blankets, a boot on top. Origin at the floor behind the back of whoever hides it */
export const stapel = (art = 0) => card(2, 6, k => { reseed(95 + art); const C = ['#b7572f', '#2f7f86', '#d9a01c', '#7b2a5c', '#4f8a4c', '#2b4a7d', '#e98fae', '#e6e0cc']; let y = 1.3; for (let i = 0; y < 5.05; i++) { const h = .17 + (i * 7 % 4) * .055, w = .74 + (i * 5 % 3) * .1, x = Math.sin(i * 1.7 + art) * .08 + (y - 1.3) * .035 * (art ? -1 : 1); if (i % 4 === 3) { k.kurve([[x - w, y], [x + w, y], [x + w * 1.05, y + .2], [x + w * .9, y + .36], [x - w * .9, y + .36], [x - w * 1.05, y + .2]], C[(i + art) % 8]); k.line([[x - w * .86, y + .18], [x + w * .86, y + .18]], 'rgba(0,0,0,.25)', .03); y += .34; } else { k.rect(x - w, y, 2 * w, h, C[(i * 3 + art) % 8], { edge: .03 }); k.flat(x - w + .1, y + .04, .1, h - .08, F.creme); y += h; } } k.kurve([[-.3, y], [.4, y], [.42, y + .16], [.02, y + .2], [0, y + .6], [-.3, y + .6]], art ? F.rot : '#d9a01c'); });
/* what somebody carries in front of his body while tidying up: buch, decke or pulli */
export const last = art => card(1.9, 1.3, k => {
  if (art === 'buch') { [['#b7572f', .62], ['#2f7f86', .54], ['#d9a01c', .6], ['#7b2a5c', .5]].forEach(([c, w], i) => { k.rect(-w, .06 + i * .22, 2 * w, .2, c, { edge: .03 }); k.flat(-w + .1, .1 + i * .22, .09, .12, F.creme); }); return; }
  const C = art === 'decke' ? ['#e98fae', '#f3dcaa', '#7fa8d8'] : [WOLLE, '#4f8a4c', '#d9831c']; k.kurve([[-.74, .1], [.72, .06], [.84, .5], [.5, 1], [-.44, 1.04], [-.84, .54]], C[0]); k.kurve([[-.7, .3], [.1, .2], [.3, .56], [-.4, .7]], C[1], { edge: .03 }); k.kurve([[.04, .4], [.72, .3], [.7, .7], [.2, .86]], C[2], { edge: .03 }); if (art !== 'decke') { k.kurve([[.5, .14], [.72, .16], [.98, -.02], [1, .22], [.7, .42]], C[2], { edge: .025 }); }
});
/* two feet that tiptoe under a piece of furniture. art: stiefel, socken or lack */
export function traegerfuesse(art, breit = .3) {
  const g = frei(); g.fuss = [-1, 1].map(s => put(g, card(.7, .9, k => { if (art === 'socken') { k.rect(-.1, .3, .2, .56, '#5d7a3a', { edge: .025 }); k.kurve([[-.14, .06], [.22, .02], [.26, .14], [.12, .36], [-.12, .36]], '#d8d2c0', { edge: .025 }); k.line([[-.1, .24], [.14, .24]], F.rot, .045); } else if (art === 'lack') { k.rect(-.09, .3, .18, .56, '#46536b', { edge: .025 }); k.kurve([[-.14, .06], [.24, .02], [.28, .12], [.1, .32], [-.12, .32]], F.tusche, { edge: .025 }); } else { k.rect(-.13, .3, .26, .56, F.blau2, { edge: .025 }); k.kurve([[-.18, .06], [.24, .02], [.28, .16], [.12, .36], [-.16, .36]], F.tusche, { edge: .025 }); } }), s * breit, 0, s * .02));
  g.schritt = n => g.fuss.forEach((f, i) => { const h = Math.sin(n * 1.15 + i * Math.PI); f.position.y = Math.max(0, h) * .13; f.position.x = (i ? 1 : -1) * breit - Math.cos(n * 1.15 + i * Math.PI) * .1; }); return g;
}
export const buegel = () => card(1.8, .8, k => { k.g.strokeStyle = '#7d8a8a'; k.g.lineWidth = .06; k.g.lineCap = 'round'; k.g.beginPath(); k.g.moveTo(0, .2); k.g.lineTo(0, .46); k.g.arc(-.12, .56, .14, -.4, 3.2); k.g.stroke(); k.line([[-.66, .08], [0, .26], [.66, .08]], '#a9743b', .08); });
/* only what lies on one side of a line is drawn; used for somebody who disappears in the mountain */
export const schnitt = (g, ebene) => g.traverse(m => { if (m.isMesh) m.material.clippingPlanes = ebene ? [ebene] : null; });
export const ebene = (nx, ny, c) => ({ normal: new T.Vector3(nx, ny, 0).normalize(), constant: c });
/* the pillow of the hero's bed, once it has fallen off */
export const kissen = () => card(1.4, .8, k => { k.kurve([[-.6, .04], [-.2, .08], [.25, .06], [.62, .03], [.56, .3], [.62, .58], [.2, .55], [-.25, .57], [-.62, .6], [-.55, .3]], '#f7f3ea'); k.line([[-.4, .18], [-.3, .32], [-.4, .46]], '#cfc8bd', .025); k.line([[.4, .18], [.3, .32], [.42, .46]], '#cfc8bd', .025); for (const x of [-.16, .04, .24]) k.dot(x, .31, .035, '#7fa8d8'); }, { px: 180 });
