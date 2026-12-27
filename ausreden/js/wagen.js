// Act 2: everything on wheels. Toys, nearly as high as they are wide. The body of a vehicle is one card at z -1.4 with its dark inside painted on; what hides the lower half of whoever looks out (counter, doors) stands at z -1.0 in front.
// No wheel turns in episode 11. Every setter is a state and takes zack last.
import { card, put, gruppe, F, reseed, rnd } from './papier.js';
import { rund, innen, rad, hell, hof, klar, streu, HOLZ } from './pappe11.js';
import { stuhl } from './wiese11.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, SCHEIBE = '#24414d';
/* feet of whoever looks out of the hatch or out of the side window: x, y for the child, z */
export const KLAPPE = [-3.7, 1.0, -1.15], FENSTER = [-.98, .75, -1.15];
/* the grown-up stands lower in it than the child, otherwise his cap is on the roof */
export const KLAPPE_OPA = [-3.7, .24, -1.15];

/* ---------- the ice-cream van ---------- */
const ROSA = '#ef7f9f', MINZ = '#6fcdb0', VANILLE = '#fff1cf';
const kante = q => { const i = Math.floor(q / .46), p = q / .46 - i, a = [.42, .2, .56, .3, .12, .48, .24][((i % 7) + 7) % 7]; return 1.86 - a * Math.pow(Math.sin(p * Math.PI), .55); }; // icing runs down the side
const guss = (k, x, a, b, oben) => { const P = [[x(a), oben], [x(b), oben]]; for (let q = b; q >= a - .001; q -= .046) P.push([x(q), kante(q)]); k.cut(P, VANILLE, { jit: 0, edge: .03, shade: 0 }); };
const lamelle = (k, x, y, w, h, n) => { for (let i = 0; i < n; i++) { const a = x + w * i / n, c = i % 2 ? '#fffaf0' : MINZ; k.kurve([[a, y + h], [a + w / n, y + h], [a + w / n + .02, y + .05], [a + w / n * .5, y - .06], [a - .02, y + .05]], c, { edge: .02, jit: .006 }); } };
/* the cone from the roof; in episode 13 it stands in the grass and glows */
export const waffelBild = k => { const p = k.cut([[-.44, .92], [.44, .92], [.06, .02], [-.06, .02]], '#e2a24e', { edge: .045 }); innen(k, p, () => { for (let i = -6; i < 8; i++) { k.line([[i * .16 - .5, 0], [i * .16 + .1, 1]], '#b97530', .03); k.line([[i * .16 + .5, 0], [i * .16 - .1, 1]], '#b97530', .03); } }); k.ell(.02, 1.55, .37, .36, '#9ed8b4', { n: 20 }); k.ell(-.27, 1.14, .38, .35, '#fff0b4', { n: 20 }); k.ell(.3, 1.12, .37, .34, '#f49ab6', { n: 20 }); k.kurve([[-.62, 1.0], [.64, 1.0], [.56, .8], [.36, .9], [.18, .74], [.02, .9], [-.16, .7], [-.34, .9], [-.56, .82]], '#f7c5d2', { edge: .02 }); for (const [a, b, c] of [[-.4, 1.3, '#fff'], [-.1, 1.72, '#fff'], [.42, 1.3, '#fff']]) k.dot(a, b, .05, c); k.cut([[.2, 1.6], [.34, 1.55], [.62, 1.94], [.5, 1.98]], '#d99a52', { edge: .025 }); };
export function eiswagen(g) {
  const W = gruppe(g, -3.2, 0, -1.4), x = q => q + 3.2; reseed(1101);
  put(W, card(6.2, 4.9, k => {
    k.rect(-2.9, .32, 5.8, .22, '#5f5a63', { edge: .03 }); const p = rund(k, -2.8, .42, 5.6, 4.16, [.16, .3, .95, .34], ROSA);
    innen(k, p, () => { k.flat(-3, 1.9, 6, 3, VANILLE); guss(k, x, -6.1, -.3, 2.2); k.flat(-3, 4.12, 6, .13, MINZ); k.flat(-3, .42, 6, .12, '#c95f80'); });
    // the hatch: a dark inside with shelves, cones and jars
    rund(k, -1.62, 1.96, 2.12, 2.0, .1, '#fffaf0', { edge: .035 }); k.flat(-1.52, 2.0, 1.92, 1.86, '#2d5661'); k.flat(-1.52, 2.0, 1.92, .5, '#234853'); k.line([[-1.5, 3.42], [.38, 3.42]], '#8a6a4c', .05); for (let i = 0; i < 4; i++) k.cut([[-1.42 + i * .2, 3.72], [-1.26 + i * .2, 3.72], [-1.34 + i * .2, 3.44]], '#e0a85a', { edge: .012 }); for (const [q, c] of [[-.42, '#f6d86a'], [-.14, '#f3a9c0'], [.14, '#7fb6de']]) { rund(k, q - .1, 3.45, .2, .26, .04, c, { edge: .014 }); k.flat(q - .07, 3.71, .14, .05, '#f4efe0'); }
    lamelle(k, -1.72, 3.84, 2.32, .4, 10);
    // side window of the cab, wide open: only the frame and the seat
    rund(k, 1.7, 1.9, 1.02, 1.5, [.06, .06, .3, .1], '#fffaf0', { edge: .035 }); rund(k, 1.79, 1.96, .85, 1.35, [.03, .03, .24, .06], '#2b4c57', { edge: 0 }); rund(k, 1.83, 1.9, .34, .95, .1, '#5aa58f', { edge: .015 });
    // windscreen from the side, light, bumper, door joint
    innen(k, p, () => { k.cut([[2.56, 2.05], [2.95, 2.05], [2.95, 3.6], [2.5, 3.6]], '#bfe6f2', { edge: .035 }); k.line([[2.66, 2.3], [2.74, 3.3]], '#fff', .04); }); k.ell(2.62, 1.12, .17, .2, '#ffe9a0', { n: 16, edge: .035 }); k.rect(2.3, .4, .62, .16, '#e9e4d6', { edge: .03 }); k.rect(-2.92, .4, .5, .16, '#e9e4d6', { edge: .03 }); k.rect(-2.84, 1.0, .12, .34, '#f0a63a', { edge: .015 });
    for (const q of [-1.75, 1.95]) { k.g.fillStyle = '#6a3a4e'; k.g.beginPath(); k.g.arc(q, .46, .56, 0, Math.PI); k.g.fill(); rad(k, q, .44, .43, '#fff1cf'); }
  }, { px: 120, cast: false }), 0, 0, 0);
  const vorn = (a, b, malen, h = 1.62) => { const m = (a + b) / 2, w = b - a; return put(W, card(w + .3, h + .1, k => { const p = rund(k, -w / 2, .03, w, h - .05, .05, ROSA, { edge: .03 }); innen(k, p, () => { k.g.translate(0, -.42); guss(k, q => q - m, a - .3, b + .3, 2.3); k.g.translate(0, .42); }); malen(k, w); }, { px: 150, cast: false }), x(m), .42, .4); };
  put(W, card(2.5, .56, k => k.cut([[-1.12, .22], [1.12, .22], [1.2, .54], [-1.2, .54]], '#5f5a63', { edge: 0 }), { px: 60, cast: false }), .08, 0, .37); // the dark under the van: nobody sees the feet of whoever looks out of the hatch
  vorn(-4.9, -2.6, (k, w) => { k.text('Opas Eis', 0, .42, .42, '#8d2f52'); k.text('Opas Eis', -.018, .438, .42, '#fff6e2'); k.rect(-w / 2 - .12, 1.5, w + .24, .13, HOLZ, { edge: .03 }); });
  vorn(-1.58, -.42, k => { k.dot(-.36, .98, .05, '#8d6b4a'); k.line([[-.42, 1.0], [-.26, 1.0]], '#f4efe0', .06); }, 1.58);
  // the horn on the roof looks down the queue; it can swell
  const h = gruppe(W, x(-2.55), 4.52, .1), s = gruppe(h, 0, .5, 0); put(h, card(.5, .6, k => { k.rect(-.04, .02, .08, .5, '#6b6f76', { edge: .02 }); k.rect(-.16, .0, .32, .09, '#6b6f76', { edge: .02 }); }, { px: 150, cast: false }), 0, 0, -.03); put(s, card(1.35, 1.1, k => { k.kurve([[.34, .42], [.6, .42], [.6, .7], [.34, .7]], '#8d9299', { edge: .03 }); k.cut([[.38, .47], [.38, .66], [-.36, 1.02], [-.36, .08]], '#f2c14e', { edge: .035 }); k.line([[.3, .52], [-.3, .28]], 'rgba(120,70,20,.4)', .03); k.ell(-.38, .55, .15, .48, '#fff1cf', { n: 20, edge: .035 }); k.ell(-.38, .55, .075, .3, '#5b4a44', { n: 16, edge: 0 }); }, { px: 170, cast: false }), 0, -.55, 0); const lampe = hell(put(h, card(.2, .2, k => k.dot(0, .1, .07, '#8effa8'), { px: 160 }), .3, .28, .02));
  const schall = gruppe(W, x(-2.95), 5.03, .7); put(schall, card(3.4, 3.4, k => { const G = k.g; for (const [c, w] of [['#7d5a35', .13], ['#fff6d8', .085]]) { G.strokeStyle = c; G.lineWidth = w; G.lineCap = 'round'; for (const q of [.55, 1.0, 1.45]) { G.beginPath(); G.arc(.2, 1.7, q, Math.PI - .62, Math.PI + .62); G.stroke(); } } }, { px: 110, cast: false }), 0, -1.7, 0); schall.visible = false;
  // the giant cone: seen from the last car
  const e = gruppe(W, x(-4.85), 4.5, .06); put(e, card(1.7, 2.0, waffelBild, { px: 170, cast: false }));
  // the glockenspiel: eight places, four plates. Somebody once sold it cheaply
  const b = gruppe(W, x(-5.42), 2.62, .05), P = []; put(b, card(1.05, 1.3, k => { rund(k, -.46, .04, .92, 1.16, .08, '#8a6a9c', { edge: .035 }); k.flat(-.38, .12, .76, .98, '#4b3a5c'); for (let i = 0; i < 8; i++) { const y = .18 + i * .115; k.dot(-.32, y + .03, .016, '#cbb9d8'); k.dot(.32, y + .03, .016, '#cbb9d8'); if (![1, 4, 5, 7].includes(i)) rund(k, -.3 + i * .012, y - .012, .6 - i * .024, .085, .02, '#f2c14e', { edge: .012 }); } }, { px: 220, cast: false })); const k1 = gruppe(b, .43, .1, .03); put(k1, card(.62, .2, k => { k.line([[.24, .1], [-.18, .1]], '#e9e4d6', .03); k.dot(-.2, .1, .062, '#f4efe0'); }, { px: 220, cast: false }), -.25, -.1, 0);
  const wanne = put(W, card(1.5, .95, k => { k.kurve([[-.55, .38], [-.45, .66], [-.15, .78], [.2, .76], [.5, .62], [.56, .38]], '#ffc2d2', { edge: .03 }); k.kurve([[-.3, .48], [-.1, .68], [.2, .62], [.1, .46]], '#ffdbe4', { edge: 0 }); k.kurve([[.56, .4], [.66, .34], [.64, .1], [.57, .16]], '#ffc2d2', { edge: .02 }); k.cut([[-.62, .44], [.62, .44], [.52, .04], [-.52, .04]], '#c9d3d8', { edge: .035 }); k.line([[-.56, .36], [.56, .36]], '#8f9ba2', .03); k.line([[-.4, .1], [-.44, .3]], '#fff', .04); }, { px: 170, cast: false }), x(-3.7), 2.02, .55);

  let glocke = 'aus', takt = 0, wackel = 0, nr = 0; const NOTEN = [1047, 0, 1319, 1568, 0, 1397, 0, 1175, 1047, 0, 0, 1319, 1568, 0, 1047, 0]; // the holes are heard as a clack
  const r = { g: W, waffel: e, horn: s };
  const LANG = [2.6, 3.1, 2.75, 3.25, 2.8, 3.2, 2.7, 3.3, 2.85, 3.2, 2.75, 3.25, 2.8, 3.1];
  /* an: it is switched on, a small green lamp and a crackle */
  r.lautsprecher = (an, zack) => { if (an && !lampe.visible && !zack) fx.lautan(); lampe.visible = !!an; };
  /* the whispered sentence comes out of the roof: the horn swells to three times its size, the cone shakes. Resolves when it is over */
  r.droehnt = async (stark = 1, zack) => { const ich = ++nr; if (zack) { s.scale.set(1, 1, 1); s.rotation.z = 0; return; } fx.droehn(stark); wackel = .16 * stark; let i = 0; const M = 1 + 2 * stark; for (const [q, w] of [[.75, .1], [1 + (M - 1) * .6, -.05], [M, .05], [M * .9, -.06], [M, .06], [M * .92, -.05], [M * .97, .04], ...stark >= 1 ? LANG.map((q, i) => [q, i % 2 ? .07 : -.07]) : [], [1 + (M - 1) * .55, -.03], [1.2, .02], [.9, 0], [1, 0]]) { if (ich !== nr) return; s.scale.set(q, q, 1); s.rotation.z = w; i++; if (stark >= 1) { const p = (i - 2) % 7 / 7; schall.visible = i > 2 && i < 25; schall.scale.setScalar(.7 + p * 1.9); if (i === 12) { fx.droehn(.9); wackel = .2; } } await warte(TAKT); } schall.visible = false; };
  /* an: it plays by itself, with its gaps | klack: only the gaps | aus: one last clack */
  r.glocke = (was, zack) => { if (was === 'aus' && glocke !== 'aus' && !zack) { fx.klack(-.35); k1.rotation.z = -.3; } glocke = was; takt = 0; if (zack || was === 'aus') k1.rotation.z = was === 'aus' ? .1 : 0; };
  r.wanne = an => { wanne.visible = !!an; };
  r.tick = n => {
    if (wackel > .003) { wackel *= .93; e.rotation.z = Math.sin(n * 1.7) * wackel; } else e.rotation.z = 0;
    if (glocke !== 'aus') { takt++; const jede = glocke === 'an' ? 3 : 9; if (takt % jede === 0) { const i = (takt / jede - 1) % NOTEN.length, f = glocke === 'an' ? NOTEN[i] : 0; if (f) fx.plaettchen(f); else fx.klack(-.35); r.beimTon?.(!f); k1.position.y = .1 + (i * 3 % 8) * .115; k1.rotation.z = f ? .16 : -.28; } else if (takt % jede === 1) k1.rotation.z = 0; }
  };
  r.zurueck = () => { nr++; wackel = 0; schall.visible = false; e.rotation.z = 0; s.scale.set(1, 1, 1); s.rotation.z = 0; r.lautsprecher(false, true); r.glocke('aus', true); k1.position.y = .1; r.wanne(false); };
  r.zustand = () => ({ laut: lampe.visible, glocke, wanne: wanne.visible });
  return r;
}

/* ---------- the lorry: a chair on its side, so large that it can be recognised from the very end ---------- */
export function laster(g) {
  reseed(1102); const L = gruppe(g, -8.7, 0, -1.4); put(L, card(5, 4.8, k => {
    k.rect(-2.3, .42, 4.5, .24, '#4d5057', { edge: .03 }); rund(k, -2.3, .6, 3.08, 3.9, .1, '#e6e0d0'); for (const q of [-2.18, .66]) k.line([[q, .72], [q, 4.38]], '#b9b2a0', .04); k.line([[-2.2, 4.34], [.7, 4.34]], '#b9b2a0', .04); rund(k, -2.0, .9, 2.48, 3.2, .12, '#f3ead2', { edge: .02 }); stuhl(k, -.76, 1.1, 1.36, '#b5763c', '#5c7d92');
    // cab
    rund(k, .84, .6, 1.42, 2.95, [.05, .16, .6, .1], '#8fa88f'); rund(k, 1.06, 1.95, .92, 1.2, [.06, .06, .38, .06], '#fffaf0', { edge: .025 }); rund(k, 1.13, 2.0, .78, 1.08, [.03, .03, .32, .03], SCHEIBE, { edge: 0 }); rund(k, 1.16, 1.96, .3, .72, .08, '#6d675c', { edge: .012 }); k.line([[.98, 1.0], [.98, 1.82]], '#6f8871', .025); k.line([[.98, 1.82], [2.05, 1.82]], '#6f8871', .025); k.line([[1.1, 1.6], [1.3, 1.6]], '#e9e4d6', .055); k.ell(2.1, 1.12, .13, .16, '#ffe9a0', { n: 14, edge: .03 }); k.rect(1.75, .5, .58, .17, '#e9e4d6', { edge: .03 }); k.rect(.8, 3.3, .1, .9, '#6b6f76', { edge: .02 }); k.rect(2.2, 2.2, .1, .4, '#4d5057', { edge: .02 });
    for (const q of [-1.55, -.72, 1.45]) { k.g.fillStyle = '#3c3a40'; k.g.beginPath(); k.g.arc(q, .5, .5, 0, Math.PI); k.g.fill(); rad(k, q, .43, .41, '#cfc9ba'); }
  }, { px: 110, cast: false })); return { g: L };
}

/* ---------- cars ---------- */
/* s: outline of the roof, f: the window [x, y, w, h, radii], c: colour. dach: what lies on top */
const FORM = [
  { c: '#9fb18d', dach: [[-.92, 1.0], [-.9, 1.9], [-.78, 2.2], [.42, 2.2], [.72, 1.75], [.86, 1.0]], f: [-.72, 1.0, 1.3, 1.06, [.05, .05, .34, .1]], extra: k => { rund(k, -.75, 2.2, 1.0, .34, .08, '#b98d5a', { edge: .03 }); k.line([[-.5, 2.2], [-.5, 2.54]], '#6f4c2b', .04); k.line([[0, 2.2], [0, 2.54]], '#6f4c2b', .04); } }, // estate car with a suitcase
  { c: '#7f9cb8', dach: [[-.94, .9], [-.9, 1.55], [-.66, 2.02], [-.3, 2.26], [.12, 2.28], [.5, 2.06], [.78, 1.55], [.86, .9]], f: [-.7, 1.02, 1.32, 1.06, [.05, .05, .5, .46]], extra: k => k.line([[-.76, 1.95], [-.95, 2.7]], '#5b6470', .025) }, // round as a ball
  { c: '#d3bd8f', dach: [[-.98, .8], [-.98, 2.12], [-.9, 2.3], [.56, 2.3], [.74, 2.12], [.9, 1.1], [.9, .8]], f: [-.8, 1.02, 1.42, 1.1, [.05, .05, .2, .08]], extra: k => { k.g.save(); k.g.translate(-.1, 2.38); k.kurve([[-.95, .1], [0, -.03], [.95, .1], [.7, .2], [-.7, .2]], '#7fae9c', { edge: .03 }); k.g.restore(); } }, // little bus with a boat
  { c: '#cfa748', dach: [[-.8, 1.0], [-.74, 2.05], [-.6, 2.22], [.3, 2.22], [.8, 1.05]], f: [-.64, 1.02, 1.18, 1.02, [.05, .05, .42, .08]], extra: k => { k.line([[-.5, 2.2], [-.5, 2.62]], '#5b6470', .025); k.dot(-.5, 2.66, .075, '#7fb6de'); } }, // tiny one with a pompom
  { c: '#a7a8ab', dach: [[-.98, 1.0], [-.7, 1.95], [-.52, 2.16], [.32, 2.16], [.56, 1.95], [.74, 1.0]], f: [-.64, 1.02, 1.18, .98, [.05, .05, .32, .28]], extra: k => { for (const x of [-.42, .18]) k.line([[x, 2.14], [x, 2.32]], '#5b6470', .035); k.line([[-.7, 2.33], [.5, 2.33]], '#d9d4c6', .06); } } // old saloon with a rack
];
const TUERB = 1.44;
function auto(k, { c, dach, f, extra }, o = {}) { // the middle of the car at x 0
  const E = { shade: o.klein ? 0 : .2 }; extra(k); k.cut(dach, c, E); rund(k, ...f.slice(0, 4), f[4], '#fffaf0', { edge: .02, ...E }); rund(k, f[0] + .06, f[1] + .05, f[2] - .12, f[3] - .1, f[4].map(q => q * .85), SCHEIBE, { edge: 0, ...E }); rund(k, f[0] + .1, f[1], .36, .62, .1, '#8b7f70', { edge: .012, ...E });
  const p = rund(k, -1, .3, 2, .78, [.14, .14, .3, .2], c, { edge: .045, ...E }); innen(k, p, () => { k.flat(-1, .3, 2, .13, 'rgba(40,40,50,.28)'); k.flat(-1, .92, 2, .035, 'rgba(255,255,255,.35)'); }); k.ell(.89, .78, .085, .11, '#ffe9a0', { n: 12, edge: .025 }); k.rect(-1.0, .66, .08, .2, '#f0a63a', { edge: .012 }); k.rect(.72, .3, .33, .11, '#e9e4d6', { edge: .02 }); k.rect(-1.05, .3, .33, .11, '#e9e4d6', { edge: .02 }); k.ell(.72, 1.16, .07, .1, '#5b6470', { n: 10, edge: .02 });
  for (const x of [-.6, .6]) { k.g.fillStyle = 'rgba(30,30,40,.75)'; k.g.beginPath(); k.g.arc(x, .32, .33, 0, Math.PI); k.g.fill(); rad(k, x, .3, .27); }
}
/* the door hangs at its front edge and opens towards the meadow */
const tuerblatt = ({ c, f }) => card(TUERB + .2, 1.95, k => { const x0 = f[0] - .04 - .04, w = TUERB; k.g.translate(-w / 2 - x0, 0); const p = rund(k, x0 + .03, .06, w - .06, .74, [.08, .05, .02, .02], c, { edge: .035 }); innen(k, p, () => k.flat(-1, .5, 2.2, .035, 'rgba(255,255,255,.35)')); k.line([[x0 + .12, .62], [x0 + .32, .62]], '#f4efe0', .06); k.g.translate(w / 2 + x0, 0); }, { px: 130, cast: false });

export function autos(g) {
  reseed(1103); const XA = [-12.2, -14.4, -16.6, -18.8, -21]; let lauf = 0;
  const A = FORM.map((q, i) => {
    const G = gruppe(g, XA[i], 0, -1.4); put(G, card(2.3, 2.85, k => auto(k, q), { px: 130, cast: false })); const kopf = gruppe(G, q.f[0] + q.f[2] / 2, 1.0, .2), x0 = q.f[0] - .08, T = gruppe(G, x0 + TUERB, .3, .4); put(T, tuerblatt(q), -TUERB / 2, 0, 0);
    let ist = 0, nr = 0, nick = 0, soll = 0; const zeig = p => { ist = p; T.rotation.y = 1.15 * p; }, a = { g: G, x: XA[i], kopf, fenster: [XA[i] + q.f[0] + q.f[2] / 2, 1.0, -1.2] };
    a.tuer = async (auf, zack) => { const z = auf ? 1 : 0, ich = ++nr; soll = z; if (zack || ist === z) return zeig(z); for (const p of auf ? [.45, 1.12, .94, 1] : [.5, .12, 0]) { if (ich !== nr) return; zeig(p); await warte(TAKT); } };
    /* the whole car nods: a handbrake is pulled, everybody gets out at once */
    a.nickt = (v = 1) => { nick = v; }; a.tick = n => { if (nick > .02) { nick *= .8; G.rotation.z = Math.sin(n * 1.9) * .035 * nick; G.position.y = Math.abs(Math.sin(n * 1.9)) * .05 * nick; } else if (nick) { nick = 0; G.rotation.z = G.position.y = 0; } }; a.offen = () => soll; a.zurueck = () => { nr++; nick = 0; soll = 0; zeig(0); G.rotation.z = G.position.y = 0; }; return a;
  });
  /* kette: one door after the other from the front to the back. knall: all in the same moment, the cars rock */
  const tueren = async (auf, wie = 'knall', zack) => { const ich = ++lauf; if (zack) { A.forEach(a => a.tuer(auf, true)); return; } if (wie === 'knall') { A.forEach(a => { a.tuer(auf); a.nickt(1.6); }); await warte(.34); return; } for (const a of A) { if (ich !== lauf) return; a.tuer(auf); a.nickt(.6); await warte(.17); } };

  // five far ones on one card, a third smaller, each a little in front of the next; their heads are a second card
  reseed(1104); const fernX = [-1.62, -.79, .04, .87, 1.7], G = gruppe(g, -24.3, 0, -1.55), REIHE = [3, 0, 1, 2, 4], TON = ['#b9a889', '#8f9f86', '#93a6b8', '#c2ad74', '#9b9ca2'];
  const fernbild = (px, malen) => card(4.9, 1.95, k => { for (let i = 0; i < 5; i++) { k.g.save(); k.g.translate(fernX[i], 0); k.g.scale(.62, .64); malen(k, i); k.g.restore(); } }, { px, cast: false }); put(G, fernbild(120, (k, i) => auto(k, { ...FORM[REIHE[i]], c: TON[i] }, { klein: true })));
  const koepfe = put(G, fernbild(120, (k, i) => { const f = FORM[REIHE[i]].f, x = f[0] + f[2] / 2 + .06, y = 1.08, H = ['#e9b48a', '#c98d62', '#f0c49a', '#a8704a', '#e6ae84'][i], S = ['#5b4636', '#d8d2c4', '#8a5a34', '#2f2a30', '#c9a45c'][i]; k.g.save(); k.g.beginPath(); k.g.rect(f[0] + .06, f[1] + .05, f[2] - .12, f[3] - .1); k.g.clip(); k.kurve([[x - .4, 1.0], [x + .4, 1.0], [x + .3, 1.32], [x - .3, 1.32]], ['#7f9cb8', '#cfa748', '#9fb18d', '#b98d5a', '#8a93a0'][i], { edge: .02, shade: 0 }); k.ell(x, y + .5, .27, .33, H, { n: 14, edge: .025, shade: 0 }); if (i % 2 === 0) k.kurve([[x - .33, y + .2], [x + .33, y + .2], [x + .36, y + .8], [x, y + 1.0], [x - .36, y + .8]], S, { edge: .02, shade: 0 }); k.ell(x, y + .48, .25, .31, H, { n: 14, edge: i % 2 ? 0 : .02, shade: 0 }); k.kurve([[x - .3, y + .56], [x - .28, y + .94], [x + .28, y + .94], [x + .3, y + .56], [x, y + .76]], S, { edge: .02, shade: 0 }); for (const s of [-.09, .13]) { k.dot(x + s, y + .52, .06, '#fff'); k.dot(x + s + .018, y + .52, .028, '#1b1a20'); } k.line([[x - .06, y + .31], [x + .02, y + .28], [x + .12, y + .31]], '#5a2a20', .03); k.g.restore(); }), 0, 0, .02);
  const fern = { g: G, x: -24.3, koepfe: an => { koepfe.visible = !!an; } };

  /* ---------- the car with the ribbons ---------- */
  reseed(1105); const S = gruppe(g, -28, 0, -1.4), WEISS = '#fbf6ea'; const schleife = (k, x, y, s) => { for (const q of [-1, 1]) { k.kurve([[x, y], [x + q * .34 * s, y + .24 * s], [x + q * .42 * s, y], [x + q * .34 * s, y - .2 * s]], WEISS, { edge: .022 }); k.cut([[x, y - .02], [x + q * .1 * s, y - .02], [x + q * .3 * s, y - .5 * s], [x + q * .13 * s, y - .46 * s]], WEISS, { edge: .02 }); } k.dot(x, y, .075 * s, '#e8dfc8'); };
  put(S, card(3, 2.9, k => {
    k.cut([[-1.05, 1.0], [-.86, 1.92], [-.64, 2.16], [.4, 2.16], [.72, 1.9], [.98, 1.0]], '#f1e3c0'); rund(k, -.72, 1.06, 1.5, .98, [.05, .05, .36, .2], '#fffaf0', { edge: .02 }); rund(k, -.66, 1.1, 1.38, .88, [.03, .03, .32, .18], SCHEIBE, { edge: 0 }); rund(k, -.6, 1.05, .38, .66, .1, '#c98fa6', { edge: .012 });
    const p = rund(k, -1.32, .32, 2.64, .84, [.16, .16, .32, .24], '#f1e3c0', { edge: .045 }); innen(k, p, () => k.flat(-1.4, .32, 2.8, .14, 'rgba(80,60,40,.25)')); k.kurve([[-1.3, 1.0], [-.4, .84], [.5, .84], [1.3, .98], [1.3, .88], [.5, .72], [-.4, .72], [-1.3, .88]], WEISS, { edge: .02 }); k.ell(1.2, .84, .09, .12, '#ffe9a0', { n: 12, edge: .025 }); k.rect(.98, .32, .4, .12, '#e9e4d6', { edge: .02 }); k.rect(-1.38, .32, .4, .12, '#e9e4d6', { edge: .02 }); k.kurve([[-.62, 2.18], [0, 2.3], [.44, 2.18], [.44, 2.1], [0, 2.18], [-.62, 2.1]], WEISS, { edge: .02 }); for (const [a, b, s] of [[-.1, 2.28, .85], [-1.02, 1.12, .8], [1.02, 1.1, .8]]) schleife(k, a, b, s);
    for (const x of [-.82, .82]) { k.g.fillStyle = 'rgba(30,30,40,.75)'; k.g.beginPath(); k.g.arc(x, .34, .36, 0, Math.PI); k.g.fill(); rad(k, x, .31, .29, '#fffaf0'); }
  }, { px: 150, cast: false }));
  const bl = gruppe(S, 1.05, .82, .06); hell(put(bl, card(.4, .3, k => rund(k, -.1, .07, .2, .15, .04, '#ffb32e', { edge: .015 }), { px: 200 }), -.02, -.15, 0)); put(bl, hof(.55, '255,176,40', .95), 0, 0, .02); const bh = put(S, hof(.4, '255,176,40', .8), -1.3, .84, .05); let blinkt = false;
  const arm = gruppe(S, .3, 1.32, .22), hand = gruppe(arm, 0, 0, 0); put(hand, card(1.7, 2.1, k => { k.kurve([[-.16, 0], [.14, 0], [.2, .62], [.12, .86], [-.12, .86], [-.14, .6]], '#3f4a63', { edge: .035 }); k.rect(-.14, .78, .29, .15, '#fffaf0', { edge: .02 }); k.cut([[-.09, 1.1], [.11, 1.1], [.06, .84], [-.03, .84]], '#7fbf86', { edge: .02 }); k.kurve([[-.15, .92], [.15, .92], [.17, 1.14], [-.02, 1.2], [-.17, 1.12]], '#e9b48a', { edge: .03 });
    k.kurve([[-.52, 1.4], [.54, 1.4], [.2, 1.12], [-.18, 1.12]], '#5f9a4a', { edge: .025 }); for (const [a, b, c, q] of [[-.36, 1.46, '#f7c5d2', .17], [.38, 1.46, '#f6d86a', .17], [-.14, 1.68, '#fffdf4', .18], [.18, 1.7, '#8fb8e6', .16], [.02, 1.42, '#f6a34e', .16], [-.42, 1.72, '#f6d86a', .12], [.45, 1.74, '#fffdf4', .12]]) { k.ell(a, b, q, q, c, { n: 9, edge: .025, jit: .03 }); k.dot(a, b, q * .35, 'rgba(150,90,30,.55)'); } k.line([[.04, 1.12], [.3, .7]], WEISS, .05); k.line([[-.02, 1.12], [-.24, .74]], WEISS, .05); }, { px: 170, cast: false }));
  const blaetter = put(S, card(2.2, 1.2, k => { for (let i = 0; i < 15; i++) { const c = ['#f7c5d2', '#f6d86a', '#fffdf4', '#8fb8e6', '#7fbf86'][i % 5]; k.g.save(); k.g.translate(streu(-1, 1), streu(.1, 1.1)); k.g.rotate(streu(0, 3)); k.ell(0, 0, .085, .05, c, { n: 8, edge: .012 }); k.g.restore(); } }, { px: 130, cast: false }), .5, 2, .3); let snr = 0, wie = 'weg';
  const schleifen = { g: S, x: -28, punkt: [-28, 3.1, -1.1],
    blinker: an => { blinkt = !!an; if (!an) bl.visible = bh.visible = false; },
    /* winkt: a sleeve with flowers waves out of the window | weg: gone faster than it came | klopft: knocks on the roof until the petals fly, then holds still */
    strauss: async (was, zack) => { const ich = ++snr; wie = was; blaetter.visible = false; if (was === 'weg') { if (zack || !arm.visible) { arm.visible = false; return; } arm.position.y = .8; await warte(TAKT); if (ich === snr) arm.visible = false; return; }
      const da = arm.visible; arm.visible = true; arm.position.y = 1.32; if (was === 'winkt') { if (zack) { hand.rotation.z = -.12; return; } if (!da) for (const y of [.5, 1.0, 1.42, 1.32]) { if (ich !== snr) return; arm.position.y = y; await warte(TAKT); } for (const w of [-.35, -.1, .18, .3, .1, -.2, -.35, -.1, .18, .3, .1, -.12]) { if (ich !== snr) return; hand.rotation.z = w; await warte(TAKT); } return; }
      if (zack) { hand.rotation.z = -.95; return; } blaetter.position.set(.95, 1.9, .3); for (let i = 0; i < 3; i++) for (const w of [-.35, -1.0]) { if (ich !== snr) return; hand.rotation.z = w; if (w === -1) { if (!i) fx.klopf(); blaetter.visible = true; blaetter.position.y = 2.25; } else blaetter.position.y -= .22; await warte(TAKT); } for (let i = 0; i < 6; i++) { if (ich !== snr) return; blaetter.position.y -= .2; await warte(TAKT); } blaetter.visible = false; } };

  /* ---------- the last car: small, grey, very orderly. Its driver comes from figuren11.js ---------- */
  reseed(1106); const K = gruppe(g, -30.9, 0, -1.4); put(K, card(2.4, 2.9, k => {
    k.rect(-.7, 2.2, 1.1, .06, '#5b6470', { edge: .015 }); for (const x of [-.55, -.2, .15]) k.line([[x, 2.23], [x, 2.36]], '#8a6a4c', .04); for (const y of [2.32, 2.44]) k.line([[-.8, y], [.5, y]], '#c79a5e', .05); k.cut([[-.98, .9], [-.98, 2.0], [-.86, 2.18], [.46, 2.18], [.66, 2.0], [.86, 1.0]], '#9fb0bd'); rund(k, -.3, 1.02, 1.04, 1.06, [.05, .05, .3, .06], '#fffaf0', { edge: .02 }); rund(k, -.25, 1.06, .94, .97, [.03, .03, .26, .04], SCHEIBE, { edge: 0 }); rund(k, -.24, 1.0, .3, .74, .1, '#6d7b86', { edge: .012 });
    const p = rund(k, -1, .3, 2, .8, [.14, .14, .3, .06], '#9fb0bd', { edge: .045 }); innen(k, p, () => { k.flat(-1, .3, 2, .13, 'rgba(40,40,50,.28)'); }); k.rect(-.92, 1.2, .52, .62, '#d5dee3', { edge: .02 }); k.cut([[-.7, 1.72], [-.56, 1.72], [-.62, 1.54], [-.5, 1.54], [-.74, 1.28], [-.68, 1.48], [-.8, 1.48]], '#f0a63a', { edge: .012 }); k.ell(.89, .8, .085, .11, '#ffe9a0', { n: 12, edge: .025 }); k.rect(.72, .3, .33, .11, '#e9e4d6', { edge: .02 }); k.rect(-1.05, .3, .33, .11, '#e9e4d6', { edge: .02 });
    for (const x of [-.6, .6]) { k.g.fillStyle = 'rgba(30,30,40,.75)'; k.g.beginPath(); k.g.arc(x, .32, .33, 0, Math.PI); k.g.fill(); rad(k, x, .3, .27, '#fffaf0'); }
  }, { px: 170, cast: false })); const kurzSitz = gruppe(K, .22, 1.02, .2); put(K, card(1.3, .85, k => { const p = rund(k, -.5, .04, 1.0, .74, [.06, .05, .02, .02], '#9fb0bd', { edge: .035 }); k.line([[-.42, .6], [-.24, .6]], '#f4efe0', .06); }, { px: 170, cast: false }), .22, .3, .4);

  return { autos: A, tueren, fern, schleifen, kurzSitz, zustand: () => ({ tueren: A.map(a => a.offen()), blinkt, strauss: wie }), tick: n => { A.forEach(a => a.tick(n)); if (blinkt) bl.visible = bh.visible = n % 9 < 5; }, zurueck: () => { lauf++; snr++; A.forEach(a => a.zurueck()); wie = 'weg'; fern.koepfe(true); schleifen.blinker(false); arm.visible = blaetter.visible = false; arm.position.y = 1.32; hand.rotation.z = 0; } };
}
