// Locations: each returns a group plus its light mood. All props are paper.
import * as T from 'three';
import { card, put, gruppe, F, reseed } from './papier.js';
import { nase, kaiserkopf, salatkopf, nudelsieb, tropfen, anzeige, nachricht } from './figuren.js';

const boden = (g, a, b, z = 5.2) => {
  const fl = card(20, 9, k => { for (let i = 0; i < 20; i++) for (let j = 0; j < 9; j++) k.flat(i - 10, j, 1.01, 1.01, (i + j) % 2 ? a : b); for (let i = 0; i < 20; i++) k.line([[i - 10, 0], [i - 10, 9]], 'rgba(0,0,0,.25)', .02); for (let j = 0; j < 9; j++) k.line([[-10, j], [10, j]], 'rgba(0,0,0,.25)', .02); }, { px: 64, solid: true });
  fl.rotation.x = -Math.PI / 2; put(g, fl, 0, 0, z); fl.castShadow = false; return fl;
};
const rahmen = (w, h, draw, gold = F.gold) => card(w + .7, h + .7, k => {
  const W = w / 2 + .24, H = h + .56; k.cut([[-W, .08], [W, .08], [W, H], [-W, H]], gold, { edge: .06 });
  k.g.save(); const p = k.cut([[-w / 2, .32], [w / 2, .32], [w / 2, h + .32], [-w / 2, h + .32]], '#7fb0a0', { edge: .04, jit: .015 }); k.g.clip(p); k.g.translate(0, .32); draw(k); k.g.restore();
  for (const [x, y] of [[-W, .08], [W, .08], [W, H], [-W, H]]) k.ell(x * .97, y + (y < 1 ? .06 : -.06), .11, .11, '#f0bb3e', { n: 6, edge: .02 });
});

export function dino() {
  // skeleton with its own blinking eye; the nose spot is exposed for the finale
  const g = new T.Group(), b = F.knochen, o = { edge: .045 };
  put(g, card(6.4, 4.6, k => {
    k.kurve([[-3.05, 2.5], [-2.2, 1.95], [-1.4, 1.95], [-1.2, 2.2], [-2, 2.25], [-3, 2.75]], b, o);
    for (let i = 0; i < 5; i++) k.kurve([[-2.7 + i * .3, 2.42 - i * .07], [-2.56 + i * .3, 2.42 - i * .07], [-2.6 + i * .3, 2.8 - i * .06], [-2.72 + i * .3, 2.8 - i * .06]], b, o);
    const bein = (x, s) => { k.kurve([[x - .15, 1.1], [x + .15, 1.05], [x + .3 * s, 2.1], [x - .1, 2.15]], b, o); k.kurve([[x - .22, .2], [x + .02, .2], [x + .16, 1.2], [x - .1, 1.2]], b, o); k.kurve([[x - .3, .04], [x + .42, .04], [x + .1, .32], [x - .22, .3]], b, o); };
    bein(-1.15, 1); bein(.35, .8);
    for (let i = 0; i < 6; i++) { const x = -.95 + i * .26; k.kurve([[x, 2.25], [x + .13, 2.25], [x + .24, 1.7], [x + .1, 1.25 + Math.abs(i - 2.5) * .08], [x, 1.3 + Math.abs(i - 2.5) * .08], [x + .1, 1.75]], b, o); }
    k.kurve([[-1.35, 2.1], [.6, 2.15], [.75, 2.4], [-.2, 2.52], [-1.3, 2.42]], b, o);
    k.kurve([[.4, 2.12], [.75, 2.2], [1.45, 3.35], [1.2, 3.55], [.55, 2.6]], b, o);
    for (let i = 0; i < 4; i++) k.ell(.62 + i * .22, 2.62 + i * .28, .13, .11, b, { n: 8, edge: .03 });
  }), 0, 0, 0);
  const kopf = gruppe(g, 1.35, 3.35, .06);
  put(kopf, card(2.4, 1.6, k => {
    k.kurve([[-.35, .2], [.2, .08], [1.02, .1], [1.05, .3], [.3, .38], [-.3, .5]], b, o);
    k.kurve([[-.5, .5], [-.1, .42], [1.1, .42], [1.16, .72], [.7, .98], [.2, 1.3], [-.35, 1.25], [-.6, .9]], b, o);
    for (let i = 0; i < 6; i++) { k.cut([[.28 + i * .13, .47], [.39 + i * .13, .47], [.33 + i * .13, .3]], F.creme, { edge: .015 }); }
    k.dot(.02, .9, .19, '#241a22'); k.dot(.86, .7, .055, '#241a22');
  }), 0, -.5, 0);
  const auge = put(kopf, card(.3, .3, k => k.dot(0, .15, .07, F.gelb), { glow: F.gelb, glowI: 1.2, cast: false }), .04, .26, .04); auge.visible = false;
  const n = put(kopf, nase(), .98, .08, .08); n.visible = false; n.scale.setScalar(1.25);
  return { g, kopf, auge, nase: n };
}

function kaiser() {
  const g = new T.Group();
  put(g, card(1.8, 1.7, k => { k.cut([[-.62, .05], [.62, .05], [.62, .22], [.46, .3], [.46, 1.35], [.62, 1.42], [.62, 1.58], [-.62, 1.58], [-.62, 1.42], [-.46, 1.35], [-.46, .3], [-.62, .22]], '#a9b7b4'); [-.24, 0, .24].forEach(x => k.line([[x, .35], [x, 1.3]], '#87979a', .05)); k.rect(-.4, .62, .8, .3, F.gold, { edge: .025 }); k.text('KAISER', 0, .7, .165); }), 0, 0, 0);
  const kopf = gruppe(g, 0, 1.55, .05);
  const echt = put(kopf, kaiserkopf(), 0, 0, 0), salat = gruppe(kopf, 0, -.02, 0); salat.visible = false; put(salat, salatkopf(), 0, 0, 0);
  put(salat, card(1.4, .6, k => { for (let i = -3; i < 4; i++) k.ell(i * .15, .3 - Math.abs(i) * .03, .09, .16, i % 2 ? F.gold : '#f0bb3e', { n: 8, edge: .02 }); }), 0, 1.05, .05); // a wreath, so that it looks official
  return { g, kopf, echt, salat };
}
const saeule = () => card(1.6, 7.6, k => { k.rect(-.62, .04, 1.24, .4, '#a9b7b4'); k.rect(-.42, .4, .84, 6.6, '#c3cec9'); [-.24, 0, .24].forEach(x => k.line([[x, .55], [x, 6.8]], '#94a5a4', .07)); k.rect(-.62, 6.9, 1.24, .4, '#a9b7b4'); });
const fenster = (w = 1.7, h = 3, tag = false) => card(w + .4, h + .4, k => { // moonlit window, or the same one by day
  const W = w / 2; k.kurve([[-W - .12, .06], [W + .12, .06], [W + .14, h * .8], [0, h + .5], [-W - .14, h * .8]], '#20363f');
  k.kurve([[-W + .06, .22], [W - .06, .22], [W - .04, h * .76], [0, h + .24], [-W + .04, h * .76]], tag ? '#a9dff2' : '#6fa3c4', { edge: .02, shade: .3 });
  if (tag) { k.dot(W * .3, h * .72, .24, '#fff0a0'); k.kurve([[-W * .7, h * .5], [-W * .1, h * .49], [W * .1, h * .56], [-W * .2, h * .64], [-W * .6, h * .6]], '#fff', { edge: 0 }); } else { k.dot(W * .25, h * .66, .27, '#fdf3cf'); k.dot(W * .25 - .1, h * .66 + .07, .05, '#e6d7a4'); k.dot(W * .25 + .08, h * .66 - .09, .07, '#e6d7a4'); }
  k.kurve([[-W, .22], [W, .22], [W, .7], [.3, 1], [-.2, .72], [-.6, .95]], tag ? '#6fae5a' : '#2c5570', { edge: .015 }); k.line([[0, .2], [0, h + .2]], '#20363f', .08); k.line([[-W, h * .45], [W, h * .45]], '#20363f', .08);
}, { glow: tag ? '#fff0c0' : '#8fb9dc', glowI: tag ? .32 : .38, cast: false });
const seil = (g, x0, x1, z) => { // rope barrier, close to the lens
  const post = x => put(g, card(.6, 1.7, k => { k.ell(0, .12, .24, .09, F.gold); k.rect(-.05, .14, .1, 1.2, F.gold); k.ell(0, 1.42, .12, .12, '#f0bb3e', { n: 9 }); }), x, 0, z);
  post(x0); post(x1); const w = x1 - x0; put(g, card(w, .9, k => { const G = k.g; G.lineCap = 'round'; for (const [c, l] of [['#5e1320', .13], ['#a1202f', .09]]) { G.strokeStyle = c; G.lineWidth = l; G.beginPath(); G.moveTo(-w / 2 + .05, .75); G.quadraticCurveTo(0, -.35, w / 2 - .05, .75); G.stroke(); } }), (x0 + x1) / 2, .55, z + .02);
};

function eimerle(k, x, y, c) { k.g.strokeStyle = '#8a93a0'; k.g.lineWidth = .03; k.g.beginPath(); k.g.ellipse(x, y + .42, .24, .22, 0, 0, Math.PI); k.g.stroke(); k.kurve([[x - .2, y], [x + .2, y], [x + .28, y + .44], [x - .28, y + .44]], c, { edge: .025 }); }
/* the hall in episode 4: grill, smoke, a wet dinosaur and the place where it stood */
function abends(r) {
  const { g, dino: d } = r, W = '#8fd0ea'; r.helm.visible = false; r.grillX = 9.5; r.rauchZ = 0;
  const s = gruppe(g, -3.05, 0, -1.15); put(s, card(1.9, 1.7, k => { k.rect(-.05, .04, .1, .8, '#6b430c', { edge: .025 }); k.ell(0, .08, .34, .08, '#6b430c', { edge: .025 }); k.cut([[-.78, .66], [.78, .64], [.76, 1.5], [-.76, 1.52]], F.creme); k.text('DINO', 0, 1.06, .36, F.rot); k.text('BITTE NICHT GIESSEN', 0, .82, .115); }), 0, 0, 0);
  // wet: highlights on the bones, drops, a puddle with two dry spots where the feet stand
  const n = r.nass = gruppe(g, 0, 0, 0); n.visible = false; const flach = (m, x, z, dreh = 0) => { m.rotation.x = -Math.PI / 2; m.rotation.z = dreh; m.castShadow = false; return put(n, m, x, .02, z); };
  flach(card(6, 3, k => { k.kurve([[-2.5, .9], [-1.6, .3], [.2, .35], [1.6, .3], [2.4, .9], [2.5, 1.7], [1.2, 2.5], [-.6, 2.3], [-2, 2.5], [-2.7, 1.8]], '#6fb6da', { edge: .04 }); k.kurve([[-1.8, 1.8], [-.6, 1.6], [.8, 1.85], [-.4, 2.05]], '#b9e4f4', { edge: 0 }); for (const x of [-1.05, .5]) k.ell(x, 1.25, .5, .3, '#c98f5a', { edge: .02 }); }, { px: 90 }), -1.6, -.75);
  const D = r.dinass = gruppe(d.g, 0, 0, .12); put(D, card(6.4, 4.6, k => { for (const p of [[[-1.9, 2.2], [-1.3, 2.36], [-.3, 2.45], [.5, 2.35]], [[.8, 2.4], [1.1, 2.95], [1.35, 3.4]], [[-1.1, 1.9], [-1.05, 1.3]], [[.42, 1.95], [.38, 1.3]], [[-2.8, 2.6], [-2.2, 2.2]]]) { k.line(p, '#dff6ff', .1); k.line(p.map(q => [q[0] + .05, q[1] - .12]), W, .06); } for (const [x, y, h] of [[-1.7, 1.75, .4], [-.8, 1, .5], [-.2, .95, .4], [.3, 1.6, .5], [1, 2.3, .5], [-2.3, 1.75, .35]]) k.kurve([[x - .05, y], [x + .05, y], [x + .02, y + h], [x - .02, y + h]], W, { edge: .015 }); }, { cast: false }), 0, 0, 0);
  put(D, card(2.4, 1.6, k => { k.line([[-.3, 1.1], [.2, 1.18], [.7, .88]], '#dff6ff', .09); k.line([[.2, .2], [.9, .2]], '#dff6ff', .06); for (const [x, y, h] of [[-.3, .1, .4], [.95, 0, .5], [.5, .02, .25]]) k.kurve([[x - .05, y], [x + .05, y], [x + .02, y + h], [x - .02, y + h]], W, { edge: .015 }); }, { cast: false }), 1.35, 2.85, .05);
  r.tropfen = [[-2.5, 1.9], [-1.7, 1.7], [-.8, 1.1], [-.2, 1.1], [.6, 1.6], [1.05, 2.4], [1.9, 2.7], [2.35, 2.75]].map(([x, y], i) => { const m = put(D, tropfen(1.25), x, y, .08); m.userData = { y, i }; return m; });
  // its tracks lead to the hero
  const f = r.spur = gruppe(n, 0, 0, 0); for (let i = 0; i < 5; i++) { const m = card(1.3, 1.5, k => { for (const a of [-.55, 0, .55]) { k.g.save(); k.g.translate(0, .42); k.g.rotate(-a); k.kurve([[-.12, 0], [.12, 0], [.14, .55], [0, .9], [-.14, .55]], '#4f9ccb', { edge: .025 }); k.g.restore(); } k.ell(0, .38, .27, .25, '#4f9ccb', { edge: .025 }); }, { px: 90 }); m.rotation.x = -Math.PI / 2; m.castShadow = false; m.rotation.order = 'YXZ'; m.rotation.y = -1.3 + i * .06; m.scale.setScalar(.66); put(f, m, .1 + i * .52, .03 + i * .001, .15 + (i % 2) * .62 + i * .06); } f.visible = false;
  // where it stood for a hundred years the wallpaper has not faded
  const u = r.umriss = put(g, card(7, 5.4, k => { const c = '#f3cf86', o = { edge: 0, shade: 0 }; k.kurve([[-3.4, 2.95], [-2.2, 1.95], [-1.2, 1.2], [.3, 1.15], [1, 2], [1.9, 3.1], [1.5, 3.8], [.8, 3.1], [.2, 2.7], [-1.4, 2.6], [-2.2, 2.5]], c, o); k.kurve([[.75, 3.2], [1.2, 2.7], [1.9, 2.5], [3, 2.6], [3.05, 2.82], [2.2, 2.98], [3.1, 3.1], [3.15, 3.55], [2.7, 3.75], [2, 4.2], [1, 4.25], [.6, 3.7]], c, o); for (const x of [-1.25, .3]) { k.kurve([[x - .35, 1.7], [x + .4, 1.7], [x + .16, .7], [x + .1, .2], [x - .2, .2], [x - .1, .8]], c, o); k.kurve([[x - .3, .05], [x + .5, .05], [x + .2, .4], [x - .25, .4]], c, o); } }, { cast: false }), -1.75, .25, -2.96); u.visible = false;
  // the grill, on wheels
  const G = r.grill = gruppe(g, 9.5, 0, 1.35); put(G, card(2.5, 2.2, k => { k.line([[-.62, .2], [-.5, 1.1]], '#4c5963', .09); k.line([[.62, .2], [.5, 1.1]], '#4c5963', .09); k.line([[-.6, .5], [.6, .5]], '#4c5963', .07); for (const x of [-.64, .64]) { k.ell(x, .2, .18, .18, F.tusche, { n: 14 }); k.dot(x, .2, .06, F.creme); } k.kurve([[-.72, .72], [.72, .72], [1, 1.2], [.98, 1.42], [-.98, 1.42], [-1, 1.2]], '#c93524'); k.line([[-.8, 1.1], [.8, 1.1]], '#e8604c', .05); k.rect(-1.05, 1.36, 2.1, .1, '#3a3a40', { edge: .025 }); k.line([[1.02, 1.4], [1.22, 1.36]], '#7d4629', .1); }), 0, 0, 0);
  r.glut = gruppe(G, 0, 0, .04); put(r.glut, card(2, .7, k => { k.kurve([[-.82, .1], [.82, .1], [.78, .3], [-.78, .3]], '#ff7a2a', { edge: 0 }); for (let i = -4; i < 5; i++) k.kurve([[i * .18 - .1, .2], [i * .18 + .1, .2], [i * .18 + (i % 2) * .04, .46 + (i & 1) * .1]], i % 2 ? F.gelb : '#ff7a2a', { edge: 0 }); }, { glow: '#ff8a3a', glowI: 1.1, cast: false }), 0, 1.22, -.08); const wurst = (c, c2, x, i) => put(G, card(.8, .4, k => { k.kurve([[-.28, .1], [0, .04], [.28, .1], [.3, .22], [0, .18], [-.3, .22]], c, { edge: .025 }); [-.12, .02, .16].forEach(q => k.line([[q, .09], [q + .04, .17]], c2, .025)); }), x, 1.42, .07 + i * .01), W3 = [-.6, -.1, .42].map((x, i) => wurst('#b5502a', '#7a2f14', x, i)), kohle = wurst('#2b2426', '#6a5a52', .25, 1), krumen = put(G, card(1.2, .2, k => { k.kurve([[-.08, .03], [.05, .02], [.09, .08], [.01, .13], [-.07, .1]], '#b5502a', { edge: .015 }); k.dot(-.28, .05, .025, '#7a2f14'); k.dot(.24, .045, .02, '#7a2f14'); }), -.1, 1.44, .08);
  // wet coals: thin white steam instead of flames
  const dampf = r.dampf = gruppe(G, 0, 1.45, .1), D4 = [-.5, 0, .45, .15].map((x, i) => put(dampf, card(.7, 1, k => k.kurve([[-.08, .05], [.06, .05], [.2, .3], [.05, .55], [.16, .9], [-.02, .92], [-.12, .6], [.02, .32]], '#e4e8ec', { edge: 0, shade: .1 }), { glow: '#ffffff', glowI: .25, cast: false }), x, 0, i * .01));
  r.belegt = w => { r.glut.visible = ['an', 'leer', 'vergessen'].includes(w); W3.forEach(m => { m.visible = w === 'an'; }); krumen.visible = w === 'leer'; kohle.visible = w === 'vergessen' || w === 'dampf'; dampf.visible = w === 'dampf'; };
  // smoke of grey paper, thick enough to hide a teacher
  const R = r.rauch = gruppe(g, 4.35, 0, 1.55); r.wolken = [[-.3, 1.5, 1, 0], [.65, 1.7, 1.05, .1], [-.75, 2.35, 1.1, .12], [.35, 2.5, 1.35, .2], [1.1, 2.7, 1.05, .05], [-.35, 3.3, 1.3, .16], [.75, 3.55, 1.3, .24], [.1, 4.35, 1.15, .1]].map(([x, y, S, z], i) => { const m = put(R, card(2.6, 1.9, k => { const c = ['#9a9aa2', '#b4b4ba', '#84848e'][i % 3]; k.kurve([[-1, .5], [-.7, .15], [-.2, .25], [.3, .1], [.8, .3], [1.05, .75], [.8, 1.15], [.5, 1.3], [.1, 1.62], [-.4, 1.4], [-.85, 1.2]], c, { edge: .045 }); k.g.strokeStyle = 'rgba(60,60,70,.4)'; k.g.lineWidth = .05; k.g.lineCap = 'round'; for (const [a, b, q] of [[-.4, .75, .3], [.35, .85, .34]]) { k.g.beginPath(); k.g.arc(a, b, q, .3, 3.4); k.g.stroke(); } }, { glow: '#ffffff', glowI: .26 }), x, y - .7, z); m.userData = { x, y: y - .7, S, i, s: 0 }; m.visible = false; return m; });
  // the shadow of a head that is far too big, and one eye
  const h = r.schatten = gruppe(g, 0, 0, 1.25); h.scale.setScalar(.82); h.visible = false; const sch = put(h, card(6.4, 5, k => { const c = '#0a0612'; k.kurve([[-3.1, 5], [-3.1, 3.2], [-2.3, 2.7], [-1.5, 3], [-1.2, 5]], c, { edge: 0, shade: 0 }); k.kurve([[-2.6, 2.6], [-1.6, 2.1], [.4, 2.15], [2.1, 2], [2.5, 2.35], [2.45, 3], [1.5, 3.4], [.3, 3.95], [-.9, 4.35], [-2.1, 4.2], [-2.8, 3.5]], c, { edge: 0, shade: 0 }); k.kurve([[-2.2, 2.3], [-1.5, 1.5], [-.2, 1.1], [1.6, .95], [2.1, 1.15], [2, 1.45], [.6, 1.62], [-.8, 2.05], [-1.3, 2.5]], c, { edge: 0, shade: 0 }); for (let i = 0; i < 8; i++) { k.cut([[-.5 + i * .34, 2.3], [-.2 + i * .34, 2.3], [-.35 + i * .34, 1.82]], c, { edge: 0, shade: 0 }); if (i < 7) k.cut([[-.35 + i * .33, 1.35], [-.1 + i * .33, 1.35], [-.22 + i * .33, 1.78]], c, { edge: 0, shade: 0 }); } }, { cast: false }), 0, 0, 0);
  Object.assign(sch.material, { transparent: true, opacity: .74, alphaToCoverage: false, alphaTest: .1 }); r.lid = gruppe(h, .35, 3.3, .03); put(r.lid, card(.9, .8, k => { k.kurve([[-.32, .36], [0, .12], [.32, .34], [.1, .6], [-.16, .6]], F.gelb, { edge: 0, shade: 0 }); k.dot(.02, .36, .055, F.tusche, .17); }, { glow: F.gelb, glowI: 1.3, cast: false }), 0, -.35, 0);
  const alt = r.tick; r.tick = n => {
    alt(n); G.position.x += (r.grillX - G.position.x) * .3; G.position.y = Math.abs(r.grillX - G.position.x) > .1 ? (n % 2) * .05 : 0; G.visible = G.position.x < 9;
    r.wolken.forEach((m, i) => { const u = m.userData, q = r.rauchZ; u.s += (q - u.s) * (q ? .16 + .05 * ((i * 3) % 4) : .4); m.visible = u.s > .04; const S = u.S * u.s * (1 + Math.sin(n * .3 + i * 2) * .05); m.scale.set(S, S, 1); m.position.set(u.x + Math.sin(n * .13 + i) * .1, 1.3 + (u.y - 1.3) * u.s + Math.sin(n * .2 + i * 1.3) * .08, m.position.z); m.rotation.z = Math.sin(n * .1 + i) * .1; });
    if (dampf.visible) D4.forEach((m, i) => { const p = (n * .035 + i * .27) % 1; m.position.y = p * .75; m.scale.set(.5 + p * .8, Math.sin(p * Math.PI) * 1.1 + .01, 1); });
    if (n % 2) r.glut.children[0].material.emissiveIntensity = .8 + Math.random() * .5; if (D.visible) r.tropfen.forEach(m => { const u = m.userData, p = (n * .06 + u.i * .31) % 1; m.position.y = u.y * (1 - p * p); m.visible = p < .95; });
  };
  r.zurueck = () => { r.grillX = G.position.x = 9.5; r.belegt('an'); r.rauchZ = 0; r.wolken.forEach(m => { m.userData.s = 0; m.visible = false; }); n.visible = D.visible = f.visible = h.visible = u.visible = false; d.g.visible = true; }; r.zurueck();
}

export const ORTE = {
  saal(tag) {
    reseed(77); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, F.petrol); for (let x = -10; x < 10; x += 1.1) { k.flat(x, 0, .55, 9, F.petrol2); for (let y = 2.2; y < 9; y += 1.3) { k.g.save(); k.g.translate(x + .82, y); k.g.rotate(.785); k.flat(-.09, -.09, .18, .18, '#2d7371'); k.g.restore(); } } k.flat(-10, 0, 20, 1.45, F.aubergine); for (let x = -10; x < 10; x += 1.4) { k.g.strokeStyle = '#54303f'; k.g.lineWidth = .05; k.g.strokeRect(x + .14, .3, 1.12, .9); } k.rect(-10, 1.42, 20, .14, F.gold, { edge: .03, jit: .01 }); }, { px: 100, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#6a3a50', '#432038');
    put(g, rahmen(1.5, 1.9, k => { k.flat(-1, 0, 2, 2, '#c7a25a'); k.kurve([[-.7, 0], [.7, 0], [.5, .75], [-.5, .75]], F.rot); k.ell(0, 1.05, .36, .44, '#f0c49a'); k.kurve([[-.5, 1.3], [.5, 1.3], [.3, 1.8], [-.3, 1.8]], F.tusche); k.kurve([[-.4, .9], [0, .82], [.4, .9], [.55, 1.08], [0, .96], [-.55, 1.08]], '#3b2018', { edge: .02 }); k.dot(-.12, 1.15, .05, F.tusche); k.dot(.14, 1.15, .05, F.tusche); }), -4.5, 2.15, -2.85);
    put(g, rahmen(1.7, 1.15, k => { k.flat(-1, 0, 2, 1.2, '#f4b14e'); k.dot(.45, .85, .15, '#fff0b8'); k.cut([[-1, 0], [-.4, .8], [0, .3], [.3, .55], [1, 0]], '#3a1736'); k.kurve([[-.1, .02], [.42, .02], [.36, .22], [.2, .36], [-.02, .28]], F.creme, { edge: .02 }); k.dot(.26, .24, .02, F.tusche); }), 5.4, 3.6, -2.85);
    put(g, rahmen(.9, 1.15, k => { k.flat(-1, 0, 2, 2, '#e8dcc0'); k.text('?', 0, .22, .95, F.rot); }), -2.75, 3.75, -2.85);
    put(g, fenster(1.7, 3, tag), 3.0, 2.05, -2.92);
    put(g, saeule(), -6.2, 0, -1.6); put(g, saeule(), 6.1, 0, -1.6);
    const d = r.dino = dino(); d.g.position.set(-1.5, 0, -1.9); g.add(d.g);
    const ka = r.kaiser = kaiser(); ka.g.position.set(4.6, 0, -.5); g.add(ka.g);
    seil(g, -7.4, -4.2, 2.6); seil(g, 4.75, 7.4, 2.7); // clear of the plaque KAISER in every shot
    // chandelier
    const l = r.luester = gruppe(g, 0, 7.4, -.9); put(l, card(3.4, 2.6, k => { k.rect(-.03, 1.1, .06, 1.5, F.tusche); k.kurve([[-1.4, .75], [-.6, .3], [.6, .3], [1.4, .75], [.6, .6], [0, .95], [-.6, .6]], F.gold); for (let i = -3; i < 4; i++) { k.rect(i * .43 - .04, .7 - Math.abs(i) * -.02, .08, .32, F.creme, { edge: .02 }); k.kurve([[i * .43 - .05, 1.04], [i * .43 + .05, 1.04], [i * .43, 1.24]], F.gelb, { edge: 0 }); k.kurve([[i * .4 - .05, .3], [i * .4 + .05, .3], [i * .4, .08]], '#9fd0dc', { edge: .015 }); } }), 0, -2.6, 0);
    r.tick = n => { d.kopf.rotation.z = Math.sin(n * .05) * .025 + (d.dreh ?? 0); l.rotation.z = Math.sin(n * .04) * .02; };
    r.licht = { himmel: ['#4f86a0', '#3a1736', 1.25], warm: ['#ff9d5c', 10, -3.4, 3, 2.6], kalt: ['#7fb4e6', 14, 3.2, 4.4, -.6], spot: ['#ffe2a0', 105], bg: '#071317' }; if (tag) Object.assign(r.licht, { himmel: ['#a9ccd2', '#5a3a46', 1.6], kalt: ['#d4ecff', 15, 3.2, 4.4, -.6] });
    return r;
  },
  halle(abend) { // episode 2: the same museum by day; 'abend': episode 4, with room for a grill
    reseed(921); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#d8a24a'); for (let x = -10; x < 10; x += 1.2) { k.flat(x, 0, .6, 9, '#d09740'); for (let y = 2.4; y < 9; y += 1.2) k.dot(x + .9, y, .07, '#f0c878', .13); } k.flat(-10, 0, 20, 1.45, '#2f6f6a'); for (let x = -10; x < 10; x += 1.4) { k.g.strokeStyle = '#23554f'; k.g.lineWidth = .05; k.g.strokeRect(x + .14, .3, 1.12, .9); } k.rect(-10, 1.42, 20, .14, F.creme, { edge: .03, jit: .01 }); }, { px: 100, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#c98f5a', '#a9713f');
    const tag = x => put(g, card(2.2, 3.7, k => { const W = .9; k.kurve([[-W - .12, .06], [W + .12, .06], [W + .14, 2.6], [0, 3.6], [-W - .14, 2.6]], F.creme); k.kurve([[-W + .06, .22], [W - .06, .22], [W - .04, 2.5], [0, 3.3], [-W + .04, 2.5]], abend ? '#e2a0b0' : '#9fdcf0', { edge: .02, shade: abend ? .5 : .15 }); k.dot(.3, 2.35, .26, abend ? '#ff8a4a' : '#fff3a8'); k.kurve([[-.7, 1.5], [-.3, 1.45], [-.1, 1.65], [-.4, 1.85], [-.65, 1.75]], abend ? '#f7c9a0' : '#fff', { edge: 0 }); k.kurve([[-W + .06, .22], [W - .06, .22], [W - .1, .8], [.3, 1.1], [-.3, .75], [-W + .1, 1]], abend ? '#4c5f63' : '#6fae5a', { edge: .015 }); k.line([[0, .2], [0, 3.3]], F.creme, .08); k.line([[-W, 1.5], [W, 1.5]], F.creme, .08); }, { glow: abend ? '#ffb890' : '#fff0c0', glowI: .32, cast: false }), x, 1.95, -2.92);
    tag(-5.2); tag(2.45);
    put(g, rahmen(1.3, 1.6, k => { k.flat(-1, 0, 2, 2, '#7fb0a0'); k.kurve([[-.5, 0], [.5, 0], [.4, .5], [-.4, .5]], '#7b2a5c'); k.ell(0, .82, .28, .36, '#f3c39c'); k.dot(-.1, .88, .035, F.tusche); k.dot(.1, .88, .035, F.tusche); k.kurve([[-.36, 1.05], [.36, 1.05], [.3, 1.4], [0, 1.5], [-.3, 1.4]], '#d8dbe6'); k.line([[-.1, .66], [.1, .68]], F.rot, .04); }), 5.6, 2.6, -2.85);
    put(g, saeule(), -6.9, 0, -1.6); put(g, saeule(), 6.9, 0, -1.6);
    const d = r.dino = dino(); d.g.position.set(-1.5, 0, -1.9); g.add(d.g); d.nase.visible = true;
    // helmet, or sieve, on a pillar
    const h = r.helm = gruppe(g, 5.35, 0, .1); put(h, card(1.6, 1.9, k => { k.cut([[-.62, .05], [.62, .05], [.62, .22], [.46, .3], [.46, 1.35], [.62, 1.42], [.62, 1.58], [-.62, 1.58], [-.62, 1.42], [-.46, 1.35], [-.46, .3], [-.62, .22]], '#b9c7c4'); [-.24, 0, .24].forEach(x => k.line([[x, .35], [x, 1.3]], '#94a5a4', .06)); }), 0, 0, 0);
    put(h, nudelsieb(), 0, 1.56, .02);
    // the empty plinth
    const p = r.sockel = gruppe(g, .95, 0, -1.2); put(p, card(2.6, 1.3, k => { k.cut([[-1.05, .05], [1.05, .05], [1.05, .22], [.9, .3], [.88, .86], [1.02, .92], [1.02, 1.08], [-1.02, 1.08], [-1.02, .92], [-.88, .86], [-.9, .3], [-1.05, .22]], '#c3cec9'); k.rect(-.42, .42, .84, .3, F.gold, { edge: .02 }); k.text('?', 0, .47, .22); }), 0, 0, 0);
    // episode 3: a xylophone with four bars, the fifth one was not on offer
    const x = r.xylo = gruppe(g, 3.72, 0, .95); x.visible = false; put(x, card(2, 1.5, k => { k.line([[-.6, .08], [-.45, .95]], '#6b3a22', .09); k.line([[.6, .08], [.45, .95]], '#6b3a22', .09); k.cut([[-.8, .82], [.8, .92], [.8, 1.02], [-.8, 1]], '#7d4629', { edge: .03 }); [F.rot, F.gelb, '#4f8a4c', '#2b4a7d'].forEach((c, i) => { const h = .62 - i * .09; k.rect(-.72 + i * .3, .95 - h / 2, .24, h, c, { edge: .025 }); }); k.line([[.52, .8], [.74, 1.3]], F.creme, .04); k.ell(.75, 1.32, .07, .07, F.rot, { n: 9, edge: .02 }); }), 0, 0, 0);
    seil(g, -7.6, -5.8, 2.6);
    r.tick = n => { d.kopf.rotation.z = Math.sin(n * .05) * .025 + (d.dreh ?? 0); };
    if (abend) abends(r);
    r.licht = { himmel: ['#cfe8ee', '#8a5a3a', 1.75], warm: ['#ffe0a0', 11, -3.4, 4, 2.8], kalt: ['#bfe6ff', 13, 3, 4.6, -.4], spot: ['#fff0c8', 78], bg: '#2a1a10' }; if (abend) Object.assign(r.licht, { himmel: ['#d8c4d8', '#7a4a3a', 1.5], warm: ['#ffc07a', 14, -3.4, 4, 2.8], kalt: ['#ffb0a0', 9, 3, 4.6, -.4] });
    return r;
  },
  bus() {
    reseed(733); const g = new T.Group(), r = { g };
    const zug = r.zug = gruppe(g, 0, 0, -3.4), W = 24; for (const o of [0, W]) put(zug, card(W, 7, k => { k.flat(-W / 2, 0, W, 7, '#9fdcf0'); for (let x = -W / 2 + 1.5; x < W / 2; x += 4) k.kurve([[x - .7, 5], [x + .7, 5], [x + .5, 5.5], [x, 5.7], [x - .5, 5.45]], '#fff', { edge: 0 }); k.flat(-W / 2, 0, W, 2.9, '#7dbb62'); for (let x = -W / 2 + 1; x < W / 2; x += 3) { k.rect(x - .09, 2.5, .18, 1, '#7d4629', { edge: .02 }); k.ell(x, 3.8, .62, .75, x % 2 ? '#4f8a4c' : '#5e9c4a', { n: 11 }); } for (const x of [-7.5, 3.5]) { k.rect(x, 2.7, 1.6, 1.2, F.creme); k.cut([[x - .2, 3.9], [x + 1.8, 3.9], [x + .8, 4.8]], F.rot); k.rect(x + .3, 3, .4, .45, '#3b5b7d', { edge: .02 }); } }, { px: 60, solid: true, cast: false, glow: '#ffffff', glowI: .25 }), o, 0, 0);
    // wall of the bus with cut-out windows
    put(g, card(20, 8.4, k => { k.flat(-10, 0, 20, 8.4, '#e8b52e'); k.flat(-10, 0, 20, 2.1, '#c9402b'); k.flat(-10, 2.1, 20, .12, F.creme); k.g.save(); k.g.globalCompositeOperation = 'destination-out'; for (const x of [-7.6, -2.55, 2.5, 7.5]) { k.g.beginPath(); k.g.roundRect(x - 2.15, 2.75, 4.3, 2.75, .35); k.g.fill(); } k.g.restore(); for (const x of [-7.6, -2.55, 2.5, 7.5]) { k.g.strokeStyle = '#5a4a3a'; k.g.lineWidth = .12; k.g.beginPath(); k.g.roundRect(x - 2.15, 2.75, 4.3, 2.75, .35); k.g.stroke(); } k.rect(-10, 6, 20, .14, '#8a93a0', { edge: .02 }); for (let x = -8; x < 9; x += 1.6) { k.line([[x, 6], [x, 5.72]], '#4c5963', .06); k.g.strokeStyle = F.tusche; k.g.lineWidth = .06; k.g.beginPath(); k.g.arc(x, 5.56, .16, 0, 7); k.g.stroke(); } }, { px: 90, cast: false }), 0, 0, -2.6);
    boden(g, '#4c5963', '#434f58');
    put(g, card(3.4, 1.1, k => { k.rect(-1.55, .08, 3.1, .86, F.creme); k.text('BITTE NICHT', 0, .58, .22, F.rot); k.text('MIT DEM FAHRER LÜGEN', 0, .26, .17); }), 0, 6.15, -2.5);
    const sitz = (x, z, c) => put(g, card(2.4, 2.4, k => { k.kurve([[-.95, .12], [.95, .12], [.98, 1.6], [.7, 2.15], [-.7, 2.15], [-.98, 1.6]], c); k.kurve([[-.7, .4], [.7, .4], [.72, 1.45], [.5, 1.8], [-.5, 1.8], [-.72, 1.45]], '#3f8f95', { edge: .02 }); k.rect(-.8, .02, .18, .2, '#4c5963', { edge: .015 }); k.rect(.62, .02, .18, .2, '#4c5963', { edge: .015 }); }), x, 0, z);
    sitz(-4.7, -1.4, '#2f7f86'); sitz(-2.4, -.6, '#2f7f86'); sitz(4.6, -1.2, '#2f7f86'); put(g, card(2.6, 1.6, k => { k.kurve([[-1.02, .06], [1.02, .06], [1.06, .8], [.9, 1.3], [-.9, 1.3], [-1.06, .8]], '#2f7f86'); k.kurve([[-.75, .3], [.75, .3], [.7, .9], [-.7, .9]], '#3f8f95', { edge: .02 }); }), -2.4, 0, 1.15);
    put(g, card(.6, 8, k => k.rect(-.09, 0, .18, 7.8, F.gelb)), 3.75, 0, .9);
    r.tick = n => { zug.position.x = -((n * .16) % W); g.position.y = Math.sin(n * .9) * .012; };
    r.licht = { himmel: ['#dff0f4', '#7a4a3a', 1.7], warm: ['#ffe2a0', 10, -2, 4.6, 2.4], kalt: ['#c8ecff', 11, 3, 4.4, -.6], spot: ['#fff0c8', 78], bg: '#1c1410' };
    return r;
  },
  fund() {
    reseed(818); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#4d5f86'); for (let x = -10; x < 10; x += 1) { k.flat(x, 0, .5, 9, '#465779'); } k.flat(-10, 0, 20, 1.3, '#2a2338'); }, { px: 80, solid: true, cast: false }), 0, 0, -3); boden(g, '#6b5a6e', '#58495c');
    const schild = (k, t, x, y, w = 1.5) => { k.rect(x - w / 2, y, w, .3, F.creme, { edge: .02 }); let s = .19; k.g.font = `${s}px Bowlby`; const b = k.g.measureText(t).width; if (b > w - .16) s *= (w - .16) / b; k.text(t, x, y + .15 - s * .36, s, F.rot); };
    const regal = (x, nr, titel, voll) => put(g, card(3.5, 5.9, k => { k.rect(-1.6, .05, 3.2, 5.6, '#5a3a22'); [0, 1, 2].forEach(j => k.flat(-1.44, .28 + j * 1.76, 2.88, 1.5, '#2a1912')); [0, 1, 2].forEach(j => { voll(k, j, .3 + j * 1.76); k.rect(-1.6, .12 + j * 1.76, 3.2, .16, '#7d5230', { edge: .02 }); schild(k, titel[j], 0, .05 + j * 1.76, 1.9); }); k.rect(-.34, 5.42, .68, .42, F.gelb); k.text(nr, 0, 5.52, .24); }), x, 0, -2.2);
    const schirm = (k, x, y, c) => { k.kurve([[x - .1, y], [x + .1, y], [x + .15, y + .95], [x - .13, y + .95]], c, { edge: .025 }); k.g.strokeStyle = '#8a5a34'; k.g.lineWidth = .05; k.g.beginPath(); k.g.arc(x + .09, y + 1.08, .1, 3.1, 6.6); k.g.stroke(); }, B = ['#c93524', '#2b4a7d', '#d99a1c', '#4f8a4c', '#7b2a5c', '#17161c', '#2f7f86'];
    regal(-5, '3', ['SCHIRME', 'NOCH MEHR SCHIRME', 'SCHIRME (KAPUTT)'], (k, j, y) => { for (let i = 0; i < 8; i++) { if (j === 2) { k.g.save(); k.g.translate(-1.15 + i * .33, y + .1); k.g.rotate(.4 - i * .13); schirm(k, 0, 0, B[(i + j) % 7]); k.g.restore(); } else schirm(k, -1.2 + i * .34, y + .05, B[(i + j * 3) % 7]); } });
    regal(-1.45, '4', ['KINDER', 'LINKE SOCKEN', 'GEBISSE'], (k, j, y) => { if (j === 0) { k.rect(-1.1, y + .06, 2.2, .24, '#e98fae', { edge: .025 }); k.kurve([[-1, y + .26], [-.4, y + .26], [-.4, y + .52], [-1, y + .52]], F.creme); k.text('LEER', .35, y + .75, .24, '#8b7672'); } if (j === 1) for (let i = 0; i < 6; i++) { const x = -1.1 + i * .43; k.kurve([[x - .1, y + 1.2], [x + .1, y + 1.2], [x + .1, y + .55], [x + .3, y + .4], [x + .26, y + .25], [x - .06, y + .28], [x - .1, y + .6]], B[i], { edge: .025 }); k.line([[x - .08, y + 1], [x + .08, y + 1]], F.creme, .05); } if (j === 2) for (let i = 0; i < 4; i++) { const x = -1 + i * .66; k.kurve([[x - .22, y + .1], [x + .22, y + .1], [x + .26, y + .5], [x - .26, y + .5]], '#d9707a'); for (let q = -2; q < 3; q++) k.flat(x + q * .085 - .035, y + .22, .07, .16, F.creme); } });
    regal(3.6, '7', ['BITTE NICHT WECKEN', 'NASEN', 'ALLES ANDERE'], (k, j, y) => { if (j === 0) { k.kurve([[-1.3, y + .1], [1.3, y + .1], [1.2, y + .55], [.2, y + .72], [-1.2, y + .5]], '#7b2a5c'); k.kurve([[-1.35, y + .3], [-.8, y + .3], [-.7, y + .85], [-1, y + 1.12], [-1.38, y + .9]], '#d8dbe6'); k.text('Z Z Z', .3, y + .95, .22, F.creme); } if (j === 1) for (let i = 0; i < 7; i++) { const x = -1.15 + i * .38; k.kurve([[x - .13, y + .1], [x + .13, y + .1], [x + .13, y + .26], [x + .04, y + .6], [x - .04, y + .6], [x - .13, y + .26]], i % 2 ? '#e6e6dc' : '#d79c72', { edge: .025 }); } if (j === 2) { k.ell(-.9, y + .5, .4, .4, F.rot, { n: 14 }); k.line([[-1.2, y + .5], [-.6, y + .55]], F.creme, .08); k.kurve([[-.1, y + .1], [.7, y + .1], [.62, y + .7], [.3, y + .95], [0, y + .7]], '#a9743b'); k.ell(.08, y + .98, .13, .13, '#a9743b', { n: 9 }); k.ell(.54, y + .98, .13, .13, '#a9743b', { n: 9 }); k.dot(.22, y + .66, .04, F.tusche); k.dot(.42, y + .66, .04, F.tusche); k.rect(.95, y + .1, .4, .9, F.gold); } });
    const t = r.tisch = gruppe(g, -2.9, 0, 1.2); put(t, card(4.6, 1.5, k => { k.rect(-2.1, .05, 4.2, 1.1, '#7d4629'); [-1.35, 0, 1.35].forEach(x => k.rect(x - .55, .2, 1.1, .75, '#8f5533', { edge: .025 })); k.rect(-2.2, 1.1, 4.4, .18, '#a06a3c'); }), 0, 0, 0); put(t, card(1.1, .8, k => { k.kurve([[-.42, .05], [.42, .05], [.34, .24], [-.34, .24]], F.gold); k.kurve([[-.3, .2], [.3, .2], [.18, .5], [-.18, .5]], F.gold); k.dot(0, .55, .06, '#6b430c'); }), 1.45, 1.25, .04);
    const l = r.lampe = gruppe(g, .2, 7, .2); put(l, card(2.4, 2.6, k => { k.line([[0, 2.6], [0, .8]], F.tusche, .05); k.kurve([[-.9, .12], [.9, .12], [.3, .8], [-.3, .8]], F.rot); k.kurve([[-.25, .02], [.25, .02], [.25, .2], [-.25, .2]], '#ffe9a6', { edge: 0 }); }), 0, -2.3, 0);
    r.tick = n => { l.rotation.z = Math.sin(n * .08) * .06; };
    r.licht = { himmel: ['#9fb0d8', '#2a1a2c', 1.45], warm: ['#ffc46a', 14, .2, 4.2, 1.8], kalt: ['#8fb9f0', 9, 4, 4, -.6], spot: ['#ffe2b0', 85], bg: '#0e0c16' };
    return r;
  },
  depot() { // episode 3: a steel shutter with a code lock, behind it the crates
    reseed(825); const g = new T.Group(), r = { g, auf: 0, aufZ: 0, deckelZ: 0, deckel: 0, mausZ: 0 };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#3f4a57'); for (let x = -10; x < 10; x += 1.6) for (let y = 0; y < 9; y += .8) k.flat(x + .02 + (Math.round(y / .8) % 2) * .8, y + .02, 1.55, .75, ['#465260', '#424d5b', '#4a5665'][Math.random() * 3 | 0]); }, { px: 80, solid: true, cast: false }), 0, 0, -3); boden(g, '#66707a', '#57616b');
    const kiste = (x, y, w, h, t, c, z = -2.3, s = .3) => { const q = gruppe(g, x, y, z); put(q, card(w + .4, h + .3, k => { k.rect(-w / 2, .04, w, h, c, { edge: .05 }); const n = Math.max(2, Math.round(h / .42)); for (let i = 1; i < n; i++) k.line([[-w / 2 + .05, h * i / n], [w / 2 - .05, h * i / n]], 'rgba(60,30,10,.45)', .025); for (const e of [-1, 1]) { k.rect(e * (w / 2 - .11) - .09, .06, .18, h - .04, '#8a5a30', { edge: .02 }); k.dot(e * (w / 2 - .11), .18, .03, F.tusche); k.dot(e * (w / 2 - .11), h - .1, .03, F.tusche); } let f = s; k.g.font = `${f}px Bowlby`; const b = k.g.measureText(t).width; if (b > w - .62) f *= (w - .62) / b; k.rect(-w / 2 + .24, h / 2 - .2, w - .48, .44, F.creme, { edge: .02 }); k.text(t, 0, h / 2 + .02 - f * .36, f, F.rot); }), 0, 0, 0); return q; };
    put(g, card(6.4, 2.3, k => { k.rect(-3, 1.95, 6, .18, '#6b4a2c'); [-3, 2.84].forEach(x => k.rect(x, .05, .16, 1.95, '#543819')); }), -.3, 0, -2.5);
    kiste(-1.85, 2.13, 1.85, .85, 'DINOZAHN', '#c08a4c'); kiste(.95, 2.13, 2.9, 1.15, 'DINOZAHNBÜRSTE', '#a9743b'); const h = r.halter = kiste(-.3, .04, 5.3, 1.75, 'DINOZAHNBÜRSTENHALTER', '#b98142', -2.35, .42);
    // Yvonne looks out of a hole she has made herself
    const m = r.maus = gruppe(g, -.45, .1, -2.25); put(m, card(1, .75, k => k.kurve([[-.36, .04], [.36, .04], [.36, .4], [0, .68], [-.36, .4]], '#2a1912', { edge: .02 })), 0, 0, 0); const y = r.yvonne = put(m, card(1.1, 1.2, k => { for (const e of [-1, 1]) { k.ell(e * .25, .82, .2, .2, '#9aa0ab', { n: 12 }); k.dot(e * .25, .82, .11, '#e9a7b0'); } k.kurve([[-.34, .05], [.34, .05], [.36, .5], [.12, .82], [-.12, .82], [-.36, .5]], '#9aa0ab'); k.dot(-.12, .55, .05, F.tusche); k.dot(.12, .55, .05, F.tusche); k.dot(0, .4, .05, '#e06a7a'); for (const e of [-1, 1]) { k.line([[e * .08, .38], [e * .42, .44]], '#5c626d', .015); k.line([[e * .08, .36], [e * .42, .32]], '#5c626d', .015); } k.cut([[-.02, .96], [-.24, 1.08], [-.24, .84]], F.rot, { edge: .02 }); k.cut([[.02, .96], [.24, 1.08], [.24, .84]], F.rot, { edge: .02 }); }), 0, 0, .3); y.scale.setScalar(.01);
    const q = r.kopfkiste = gruppe(g, 4.45, 0, -1.9), s = r.salat = gruppe(q, 0, .3, -.06); put(s, salatkopf(), 0, 0, 0); const kk = kiste(0, 0, 2.3, 1.6, 'VORSICHT, KOPF!', '#c79a5a', 0); q.add(kk); r.klappe = gruppe(q, -1.15, 1.6, .02); put(r.klappe, card(5, .4, k => k.rect(0, .04, 2.3, .16, '#8a5a30', { edge: .03 })), 0, -.04, 0);
    // the shutter slides up with its lock
    const t = r.tor = gruppe(g, 0, 0, -1.55); put(t, card(13.4, 6.4, k => { k.rect(-6.5, .05, 13, 6.2, '#8b98a3'); for (let y = .4; y < 6.2; y += .36) { k.flat(-6.45, y, 12.9, .05, '#69757f'); k.flat(-6.45, y + .05, 12.9, .03, '#a9b5be'); } k.rect(-2.4, 2.9, 4.8, 1.5, F.creme); k.text('DEPOT', 0, 3.72, .5, F.rot); k.text('ZUTRITT NUR FÜR NIEMAND', 0, 3.2, .25); }, { px: 90 }), 0, 0, 0);
    put(t, card(1.3, 1.9, k => { k.rect(-.5, .06, 1, 1.7, '#2c333b'); k.rect(-.38, 1.3, .76, .32, '#123c3f', { edge: .02 }); for (let j = 0; j < 9; j++) k.dot(-.25 + (j % 3) * .25, 1.05 - (j / 3 | 0) * .28, .085, F.creme); }), .1, .8, .1); r.anzeige = put(t, card(1, .4, k => k.text('825', 0, .08, .26, '#7ff2d0'), { glow: '#7ff2d0', glowI: 1, cast: false }), .1, 2.08, .15); r.anzeige.visible = false;
    // the beam that comes down on the hero, on its two ropes
    const b = r.balken = gruppe(g, 2.15, 8, .85); put(b, card(3.4, .8, k => { k.rect(-1.5, .1, 3, .46, '#c08a4c', { edge: .05 }); k.line([[-1.4, .42], [-.3, .38], [1.35, .43]], '#8a5a30', .03); k.line([[-1.3, .24], [.4, .28], [1.4, .22]], '#8a5a30', .03); k.ell(.62, .33, .13, .07, '#8a5a30', { n: 9, edge: .015 }); for (const e of [-1.38, 1.38]) k.dot(e, .33, .04, '#d8d8d8'); }), 0, -.05, 0);
    for (const e of [-1.05, 1.05]) put(b, card(.4, 6.2, k => { k.line([[0, .1], [0, 6]], '#c9b184', .07); k.rect(-.09, .06, .18, .56, '#c9b184', { edge: .025 }); }), e, -.1, .02);
    r.tick = n => { r.auf += (r.aufZ - r.auf) * .22; t.position.y = r.auf * 6.6; r.deckel += (r.deckelZ - r.deckel) * .35; r.klappe.rotation.z = r.deckel * 1.9; s.visible = r.deckel > .05; s.position.y = .1 + r.deckel * 1.2; y.scale.setScalar(Math.max(.01, y.scale.x + (r.mausZ * .85 - y.scale.x) * .5)); y.rotation.z = Math.sin(n * .5) * .05; };
    r.zurueck = () => { r.auf = r.aufZ = r.deckel = r.deckelZ = r.mausZ = 0; r.anzeige.visible = false; b.position.y = 8; b.rotation.z = 0; };
    r.licht = { himmel: ['#a9bccb', '#1f2329', 1.4], warm: ['#ffc46a', 13, -3.4, 4.2, 2.2], kalt: ['#8fc4f0', 11, 3.4, 4.4, .2], spot: ['#ffe2b0', 82], bg: '#0c1014' };
    return r;
  },
  buero(tag) {
    reseed(191); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#8a3558'); for (let x = -10; x < 10; x += .9) for (let y = 1.6; y < 9; y += .9) { const s = ((x * 10 + y * 10) | 0) % 2; k.g.save(); k.g.translate(x + (Math.round(y / .9) % 2) * .45, y); k.dot(0, 0, .2, '#73284a', .28); k.dot(0, .02, .08, '#b5557a', .14); k.g.restore(); } k.flat(-10, 0, 20, 1.5, '#3b1c2c'); k.rect(-10, 1.46, 20, .13, F.gold, { edge: .03, jit: .01 }); }, { px: 100, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#8a5a34', '#74481f');
    const ich = (k, hut) => { k.flat(-2, 0, 4, 3, '#1f5a5a'); k.kurve([[-.6, 0], [.6, 0], [.4, .5], [-.4, .5]], '#7b2a5c'); k.kurve([[-.4, .4], [.4, .4], [.55, 1.1], [.4, 1.7], [-.4, 1.7], [-.55, 1.1]], '#d8dbe6'); k.ell(0, .82, .22, .32, '#f3c39c'); k.dot(-.08, .88, .03, F.tusche); k.dot(.08, .88, .03, F.tusche); k.line([[-.07, .66], [.07, .66]], F.rot, .04); hut?.(k); };
    put(g, rahmen(1.35, 1.7, k => ich(k)), -4.55, 2.2, -2.85);
    put(g, rahmen(1, 1.3, k => { k.g.scale(.75, .75); ich(k, q => q.kurve([[-.5, 1.3], [.5, 1.3], [.1, 1.95]], F.rot)); }), -2.9, 3.5, -2.85);
    put(g, rahmen(1.7, 1.2, k => { ich(k, q => { q.kurve([[-.36, .84], [-.02, .84], [-.06, .98], [-.32, .98]], F.tusche, { edge: 0 }); q.kurve([[.36, .84], [.02, .84], [.06, .98], [.32, .98]], F.tusche, { edge: 0 }); }); }), 4.7, 2.5, -2.85);
    put(g, fenster(2.1, 3.1, tag), .4, 1.85, -2.92);
    // shelves of files
    put(g, card(2.6, 5.4, k => { k.rect(-1.15, .05, 2.3, 5.2, '#4a2a1c'); for (let j = 0; j < 5; j++) { k.flat(-1, .3 + j, 2, .82, '#24120e'); let x = -.98; while (x < .82) { const w = .12 + Math.random() * .12, h = .5 + Math.random() * .25; k.rect(x, .3 + j, w, h, ['#c93524', '#d99a1c', '#2f7f86', '#e6dcc0', '#5d7a3a'][Math.random() * 5 | 0], { edge: .015, jit: .01 }); x += w + .02; } k.rect(-1.08, .2 + j, 2.16, .1, '#6b3f2a', { edge: .02 }); } }), -6.2, 0, -2.1);
    // desk in front of the director
    const t = r.tisch = gruppe(g, -2.95, 0, 1.25);
    put(t, card(4, 1.9, k => { k.rect(-1.75, .05, 3.5, 1.35, '#6b3a22'); [-1.2, 0, 1.2].forEach(x => { k.rect(x - .48, .22, .96, .9, '#7d4629', { edge: .025 }); k.dot(x, .68, .06, F.gold); }); k.rect(-1.9, 1.34, 3.8, .2, '#8a5030'); }), 0, 0, 0);
    put(t, card(1.2, 1.7, k => { for (let i = 0; i < 12; i++) k.rect(-.42 + (Math.random() - .5) * .16, .05 + i * .115, .84, .11, i % 4 === 1 ? '#f5d27a' : F.creme, { edge: .012 }); }), -1.32, 1.5, -.06);
    put(t, card(1.1, .8, k => { k.kurve([[-.4, .05], [.4, .05], [.3, .38], [-.3, .38]], F.rot); k.ell(0, .2, .12, .12, F.creme, { n: 10, edge: .02 }); k.kurve([[-.5, .4], [-.24, .36], [0, .48], [.24, .36], [.5, .4], [.46, .62], [0, .66], [-.46, .62]], F.rot); }), 1.25, 1.5, .02);
    put(t, card(1.3, .4, k => { k.cut([[-.55, .05], [.55, .05], [.48, .32], [-.48, .32]], F.gold); k.text('CHEFIN', 0, .11, .17); }), .05, 1.5, .08);
    put(g, card(1.6, 2.6, k => { k.kurve([[-.35, .05], [.35, .05], [.45, .7], [-.45, .7]], '#b7572f'); [[0, 1.5, 0], [-.4, 1.3, .6], [.4, 1.3, -.6], [-.25, 1.8, .3], [.25, 1.85, -.3]].forEach(([x, y, a]) => { k.g.save(); k.g.translate(x * .7, y * .85); k.g.rotate(a); k.kurve([[0, -.75], [.16, 0], [0, .75], [-.16, 0]], '#3f7d4a', { edge: .025 }); k.g.restore(); }); }), 5, 0, -.5);
    // episode 4: a computer nobody dares to throw away. What is typed appears on it
    const c = r.computer = gruppe(g, 4.02, 0, -.1); c.visible = false;
    put(c, card(2.9, 1.5, k => { k.rect(-1.2, .04, .16, 1.1, '#4a2a1c', { edge: .03 }); k.rect(1.04, .04, .16, 1.1, '#4a2a1c', { edge: .03 }); k.rect(-1.3, 1.08, 2.6, .17, '#8a5030'); }), 0, 0, 0);
    put(c, card(2.6, 2.3, k => { const G = '#d9cfb0', D = '#b8ab88'; k.kurve([[-.6, .04], [.6, .04], [.42, .3], [-.42, .3]], D); k.kurve([[-1.08, .22], [1.08, .22], [1.16, .6], [1.12, 1.95], [.9, 2.08], [-.9, 2.08], [-1.12, 1.95], [-1.16, .6]], G); k.rect(-.95, .47, 1.9, 1.42, '#3a3a34', { edge: .03 }); k.text('MUSEUM 2000', -.5, .3, .1, '#8a7d5a'); k.dot(.86, .34, .045, F.rot); for (let i = 0; i < 5; i++) k.line([[.2 + i * .1, .28], [.2 + i * .1, .4]], D, .03); }), 0, 1.22, .02);
    put(c, card(2, .5, k => { k.cut([[-.86, .04], [.86, .04], [.78, .34], [-.78, .34]], '#d9cfb0', { edge: .03 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) if (j !== 1 || i !== 5) k.flat(-.7 + i * .128 + j * .012, .09 + j * .08, .1, .055, '#fff8e4'); k.flat(-.05, .17, .1, .055, '#3a2a20'); }), -.1, 1.2, .34); // the H is missing
    const b = r.schirm = put(c, anzeige(1.78, 1.3, 300), 0, 1.75, .06), h = r.h = put(c, card(.6, .6, k => k.text('h', 0, .12, .3, '#a9ffe4', 'Atkinson'), { glow: '#ffffff', glowI: .9, cast: false, px: 300 }), 0, 0, .1); h.visible = false;
    r.zurueck = () => { c.visible = false; h.visible = false; r.leuchtet(false); }; r.leuchtet = an => { b.material.emissiveIntensity = an ? .85 : .08; b.mal(() => { }); };
    // the address alone, large. fehlt: without its first letter, luft: gap that is left (0 to 1)
    r.adresse = (t, fehlt, luft = 1) => b.mal((q, w, hh) => { q.fillStyle = '#5fd0b6'; q.font = '700 .16px Atkinson'; q.fillText('An:', .12, .36); q.font = `700 ${r.gross}px Atkinson`; q.fillStyle = '#a9ffe4'; const vor = q.measureText('h').width; q.fillText(fehlt ? t.slice(1) : t, .12 + (fehlt ? vor * luft : 0), .78); r.hx = -w / 2 + .12 + vor / 2; r.hy = 1.75 + hh - .78; }); r.gross = .225;
    r.licht = { himmel: ['#c77f9c', '#2a1020', 1.35], warm: ['#ffb45e', 8, -2.6, 3.6, 2.2], kalt: ['#8fb9f0', 12, 2.2, 4.2, -.8], spot: ['#ffd9a0', 88], bg: '#180a12' }; if (tag) Object.assign(r.licht, { himmel: ['#e0b4c0', '#4a2434', 1.6], kalt: ['#d4ecff', 14, 2.2, 4.2, -.8] });
    return r;
  },
  flur() { // episode 4: corridor with lift, front door, stairs and the broom cupboard, whose front can be taken away
    reseed(414); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#5b4d86'); for (let x = -10; x < 10; x += 1.1) { k.flat(x, 0, .55, 9, '#54467c'); for (let y = 2.5; y < 9; y += 1.1) { k.dot(x + .82, y, .07, '#8d7cc0', .13); k.dot(x + .82, y, .13, 'rgba(141,124,192,.4)', .05); } } k.flat(-10, 0, 20, 1.45, '#e2d3b4'); for (let x = -10; x < 10; x += 1.4) { k.g.strokeStyle = '#bda982'; k.g.lineWidth = .05; k.g.strokeRect(x + .14, .3, 1.12, .9); } k.rect(-10, 1.42, 20, .14, F.gold, { edge: .03, jit: .01 }); }, { px: 100, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#c9b48c', '#6d5a8c');
    // lift, stuck between two floors
    put(g, card(3, 5, k => { k.rect(-1.35, .05, 2.7, 4.5, '#8a5a14'); for (const s of [-1, 1]) { k.rect(s < 0 ? -1.17 : .03, .1, 1.14, 4.2, '#efbf4a', { edge: .03 }); for (let i = 0; i < 4; i++) k.line([[s * (.2 + i * .24), .3], [s * (.2 + i * .24), 4.1]], i % 2 ? '#fbdc86' : '#c8922a', .05); k.rect(s < 0 ? -.92 : .28, 2.5, .64, .95, '#fff0b0', { edge: .03, shade: .1 }); k.line([[s * .6, 2.5], [s * .6, 3.45]], '#8a5a14', .045); } k.line([[0, .1], [0, 4.25]], '#5a3608', .06); k.ell(1.26, 1.9, .07, .07, F.rot, { n: 8, edge: .015 }); }, { glow: '#ffd27a', glowI: .3 }), -5.75, 0, -2.8); put(g, card(2.6, .7, k => { k.cut([[-1.12, .06], [1.12, .04], [1.1, .56], [-1.1, .58]], F.creme); k.text('AUFZUG', 0, .19, .34, F.rot); }, { glow: '#ffffff', glowI: .22 }), -5.75, 4.4, -2.72);
    put(g, card(2.2, 1.2, k => { k.kurve([[-.95, .06], [.95, .06], [.9, .62], [.4, 1.02], [-.4, 1.02], [-.9, .62]], F.creme); ['K', 'E', '1', '2', '?'].forEach((t, i) => { const a = Math.PI * (1 - (i + .5) / 5); k.text(t, Math.cos(a) * .66, .16 + Math.sin(a) * .58, .16); }); }, { glow: '#ffd878', glowI: .55 }), -5.75, 4.98, -2.75);
    const z = gruppe(g, -5.75, 5.09, -2.68); put(z, card(.3, .8, k => k.cut([[-.045, 0], [.045, 0], [0, .55]], F.rot, { edge: .02 })), 0, 0, 0);
    // front door with a nail for notices
    put(g, card(3, 5.2, k => { k.kurve([[-1.25, .03], [1.25, .03], [1.27, 3.9], [.8, 4.75], [-.8, 4.75], [-1.27, 3.9]], F.creme); for (const s of [-1, 1]) { k.cut([[s * .03, .08], [s * 1.02, .08], [s * 1.02, 3.9], [s * .03, 3.9]], '#2f6b57', { edge: .03 }); k.rect(s < 0 ? -.9 : .15, .3, .75, 1.1, '#275a49', { edge: .025 }); k.rect(s < 0 ? -.88 : .17, 1.7, .71, 1.95, '#ef9a6a', { edge: .025, shade: .5 }); k.line([[s * .525, 1.7], [s * .525, 3.65]], '#2f6b57', .06); k.line([[s * .17, 2.7], [s * .88, 2.7]], '#2f6b57', .06); k.dot(s * .12, 1.56, .07, F.gold); } k.text('EINGANG', 0, 4.12, .27, F.rot); }), -2.95, 0, -2.82);
    r.zettel = put(g, card(2, 1.2, k => { k.cut([[-.86, .1], [.86, .06], [.84, .82], [-.84, .86]], F.creme, { edge: .035 }); k.dot(0, .78, .035, F.tusche); k.text('KOMMT', -.4, .5, .15); k.text('!', -.03, .48, .23, F.rot); k.text('NICHT', .4, .5, .15); k.text('ALLE SIND KRANK!', 0, .22, .13); }), -2.95, 2.1, -2.7); r.zettel.visible = false;
    // stairs behind the cupboard
    put(g, card(5.4, 6, k => { for (let i = 0; i < 9; i++) { k.rect(-2.3 + i * .5, .03, 4.6 - i * .5, .36 + i * .36, i % 2 ? '#a9743b' : '#b98142', { edge: .025 }); k.flat(-2.3 + i * .5, .3 + i * .36, .5, .09, '#c93524'); } for (let i = 0; i < 9; i++) k.line([[-2.05 + i * .5, .4 + i * .36], [-2.05 + i * .5, 1.45 + i * .36]], F.creme, .07); k.cut([[-2.2, 1.36], [-2.05, 1.32], [2.3, 4.45], [2.3, 4.65]], '#7d4629', { edge: .03 }); k.ell(-2.1, 1.5, .15, .15, F.gold, { n: 10 }); k.rect(-2.17, .3, .14, 1.12, '#7d4629', { edge: .025 }); }), 1.35, 0, -2.6);
    put(g, rahmen(1, 1.2, k => { k.flat(-1, 0, 2, 2, '#c7a25a'); k.kurve([[-.36, 0], [.36, 0], [.24, .4], [-.24, .4]], '#2b4a7d'); k.ell(0, .66, .24, .3, '#f0c49a'); k.dot(-.08, .7, .035, F.tusche); k.dot(.1, .7, .035, F.tusche); k.kurve([[-.2, .56], [0, .5], [.2, .56], [.3, .68], [0, .6], [-.3, .68]], '#3b2018', { edge: .015 }); }), -.55, 3.4, -2.85);
    put(g, card(2.4, 1.1, k => { k.cut([[-1.05, .1], [.75, .1], [1.12, .46], [.75, .84], [-1.05, .84]], F.gelb); k.text('ZUR HALLE', -.13, .35, .27); }), 5.55, 3.5, -2.7);
    put(g, card(1.6, 2.6, k => { k.kurve([[-.35, .05], [.35, .05], [.45, .7], [-.45, .7]], '#2f7f86'); [[0, 1.5, 0], [-.4, 1.3, .6], [.4, 1.3, -.6], [-.25, 1.8, .3], [.25, 1.85, -.3]].forEach(([x, y, a]) => { k.g.save(); k.g.translate(x * .7, y * .85); k.g.rotate(a); k.kurve([[0, -.75], [.16, 0], [0, .75], [-.16, 0]], '#3f7d4a', { edge: .025 }); k.g.restore(); }); }), 6.35, 0, -1.6);
    // the cupboard: a box with a front of its own. The door sits on the far left, at the same place in both views
    const K = r.kammer = gruppe(g, 0, 0, 0), L = .32, X = 3.8, H = 5, tief = 1.5, M = (L + X) / 2, holz = '#b5723c', holz2 = '#93562a', seite = (x, c) => { const s = put(K, card(tief, H, k => { k.flat(-tief / 2, 0, tief, H, c); for (let i = 1; i < 4; i++) k.line([[-tief / 2 + i * tief / 4, 0], [-tief / 2 + i * tief / 4, H]], 'rgba(50,20,5,.35)', .03); }, { solid: true }), x, 0, .05 - tief / 2); s.rotation.y = Math.PI / 2; return s; };
    const wand = [seite(X, holz2)];
    wand.push(put(K, card(X - L, H, k => { const W = (X - L) / 2; k.flat(-W, 0, 2 * W, H, '#8d6144'); for (let x = -W; x < W; x += .42) k.line([[x, 0], [x, H]], '#74492f', .035); k.rect(-W + .1, 3.35, 2 * W - .2, .13, '#a9743b', { edge: .025 }); // shelf with buckets and tins
      eimerle(k, -1.1, 3.48, '#c93524'); eimerle(k, .15, 3.48, '#2f7f86'); k.rect(.62, 3.48, .5, .62, F.gelb, { edge: .025 }); k.text('SEIFE', .87, 3.72, .13, F.rot); k.kurve([[-.62, 3.48], [-.26, 3.48], [-.3, 4], [-.58, 4]], F.creme, { edge: .02 }); k.text('?', -.44, 3.62, .26);
      for (const [x, a, c] of [[-1.3, .03, '#e2b552'], [-.1, -.05, '#d9d4c6'], [.28, .05, '#c93524'], [1.3, -.06, '#e2b552'], [1.5, .03, '#d9d4c6']]) { k.g.save(); k.g.translate(x, .1); k.g.rotate(a); k.rect(-.035, .5, .07, 2.5, '#c9a062', { edge: .02 }); for (let i = -3; i < 4; i++) k.kurve([[i * .07 - .05, 0], [i * .07 + .05, 0], [i * .045 + .04, .55], [i * .045 - .04, .55]], c, { edge: .015 }); k.g.restore(); } }, { solid: true }), M, 0, .05 - tief));
    put(K, card(X - L + .5, .62, k => { const W = (X - L) / 2; k.rect(-W - .14, .06, 2 * W + .28, .42, holz2, { edge: .05 }); k.line([[-W, .3], [W, .28]], 'rgba(255,220,170,.35)', .03); }), M, H - .08, .1);
    const v = r.vorn = gruppe(K, 0, 0, .06), T0 = L + .1, TB = 1.22, TH = 3.75; put(v, card(X - L + .16, H, k => { const W = (X - L) / 2; k.rect(-W, .03, 2 * W, H - .06, holz, { edge: .05 }); for (let x = -W + .4; x < W; x += .42) k.line([[x, .06], [x + .01, H - .08]], 'rgba(60,25,5,.4)', .03); const t = T0 - M; k.g.save(); k.g.globalCompositeOperation = 'destination-out'; k.g.fillRect(t, 0, TB, TH); k.g.restore(); k.line([[t, 0], [t, TH], [t + TB, TH], [t + TB, 0]], holz2, .1);
      k.cut([[-.06, 2.75], [1.42, 2.72], [1.4, 3.36], [-.04, 3.4]], F.creme, { edge: .04 }); k.text('BESEN', .68, 2.9, .4, F.rot); k.rect(.24, 1.82, .94, .62, F.gelb, { edge: .03 }); k.text('KEINE', .71, 2.17, .17); k.text('LEHRER', .71, 1.94, .17); }), M, 0, 0);
    const t = r.tuer = gruppe(v, T0, 0, .03); put(t, card(TB * 2, TH, k => { k.rect(.02, .04, TB - .04, TH - .06, '#d09552', { edge: .04 }); k.rect(.2, .35, TB - .42, 1.2, '#c08340', { edge: .025 }); k.rect(.2, 1.95, TB - .42, 1.45, '#c08340', { edge: .025 }); k.ell(TB - .16, 1.75, .08, .08, F.gold, { n: 9, edge: .02 }); }), 0, 0, 0);
    // cross-section: cut edges of the walls, the door seen from the side, a bulb
    const q = r.schnitt = gruppe(K, 0, 0, .1); q.visible = false; const kante = (x, b, h, c) => put(q, card(b + .2, h, k => { k.rect(-b / 2, .03, b, h - .06, c, { edge: .05 }); for (let y = .15; y < h - .15; y += .2) k.line([[-b / 2 + .03, y], [b / 2 - .03, y + .1]], 'rgba(60,25,5,.5)', .025); }), x, 0, .02);
    kante(X, .2, H, holz); put(q, card(1.1, H, k => { k.rect(-.2, .03, .4, H - .08, '#7c1f1c', { edge: .06 }); k.line([[-.1, .1], [-.1, H - .15]], '#a8332a', .05); for (const y of [.6, 2.4, 4.1]) k.rect(.15, y - .18, .1, .36, F.gold, { edge: .02 }); k.kurve([[-.21, 1.68], [-.33, 1.64], [-.46, 1.7], [-.46, 1.88], [-.33, 1.94], [-.21, 1.88]], F.gold, { edge: .025 }); }), L - .06, 0, .85); // the closed door from the side, in front of everybody: nobody can look through it
    const kegel = put(q, card(3, H, k => k.cut([[-.12, 4.1], [.12, 4.1], [1.4, .05], [-1.4, .05]], '#ffd878', { edge: 0, shade: 0 }), { glow: '#ffd878', glowI: .5, cast: false }), 1.86, 0, -1.1); Object.assign(kegel.material, { transparent: true, opacity: .26, alphaToCoverage: false, alphaTest: .02 }); put(q, card(X - L + .3, .25, k => k.rect(-(X - L) / 2, .04, X - L, .16, holz2, { edge: .03 })), M, -.03, .08);
    put(q, card(1, 3.6, k => { k.g.translate(.1, 0); k.g.rotate(.06); k.rect(-.05, .5, .1, 2.9, '#c9a062', { edge: .03 }); for (let i = -4; i < 5; i++) k.kurve([[i * .07 - .06, .02], [i * .07 + .06, .02], [i * .045 + .05, .58], [i * .045 - .05, .58]], i % 2 ? '#d9d4c6' : '#b9b4a8', { edge: .02 }); }), 3.42, 0, -.12); put(q, card(1, 1, k => eimerle(k, 0, .05, '#c93524')), 3.3, 0, .5);
    const b = r.birne = gruppe(q, 1.86, H, -.5); put(b, card(.5, 1, k => { k.line([[0, 1], [0, .32]], F.tusche, .035); k.rect(-.06, .28, .12, .14, '#4c4c52', { edge: .015 }); }), 0, -.75, 0); put(b, card(.5, .5, k => k.kurve([[-.07, .42], [.07, .42], [.15, .22], [0, .06], [-.15, .22]], '#ffe9a6', { edge: .02 }), { glow: '#ffd878', glowI: 1.3, cast: false }), 0, -.86, .03);
    r.auf = r.aufZ = 0; r.offen = an => { v.visible = !an; q.visible = an; wand.forEach(m => { m.material.color.setScalar(an ? .5 : 1); }); if (r.licht) Object.assign(r.licht, an ? { himmel: ['#a9b6ee', '#2c2440', 1.3], warm: ['#ffb45a', 9, 1.95, 4.2, 1.7], kalt: ['#a8c4ff', 15, -2.6, 4, 2.4] } : LICHT); };
    r.zurueck = () => { r.auf = r.aufZ = 0; r.zettel.visible = false; r.offen(false); };
    r.tick = n => { r.auf += (r.aufZ - r.auf) * .55; t.rotation.y = -r.auf * 1.75; z.rotation.z = .3 + (n % 7 < 2 ? .16 : 0) + Math.sin(n * .7) * .05; b.rotation.z = Math.sin(n * .09) * .07; };
    const LICHT = { himmel: ['#b9a6e0', '#3a2a3c', 1.35], warm: ['#ffc07a', 14, -2.2, 4.4, 2.2], kalt: ['#ffd2b8', 13, 5, 3.6, 2.6] }; r.licht = { ...LICHT, spot: ['#ffe6b8', 88], bg: '#120c1c' };
    return r;
  },
  garderobe() {
    reseed(512); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#3f6b52'); for (let x = -10; x < 10; x += .8) { k.flat(x, 0, .1, 9, '#36604a'); k.flat(x + .4, 0, .03, 9, '#5b8a6c'); } k.flat(-10, 0, 20, 1.7, '#4a2f23'); for (let x = -10; x < 10; x += 1.1) { k.g.strokeStyle = '#34201a'; k.g.lineWidth = .05; k.g.strokeRect(x + .1, .25, .9, 1.2); } k.rect(-10, 1.66, 20, .14, F.gold, { edge: .03, jit: .01 }); }, { px: 100, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#8c6a4a', '#6f5138');
    // rail with coats; one place is free, somebody has taken it
    put(g, card(14, 1, k => { k.rect(-6.8, .3, 13.6, .14, F.gold, { edge: .03 }); for (let x = -6.5; x < 7; x += 1.08) { k.g.strokeStyle = '#7d8a8a'; k.g.lineWidth = .05; k.g.beginPath(); k.g.arc(x, .42, .13, -.3, 3.5); k.g.stroke(); } }), 0, 4.1, -1.9);
    const farben = ['#7b2a5c', '#2b4a7d', '#c93524', '#3a1f33', '#2f7f86', '#d99a1c', '#5d7a3a', '#5c4a48']; r.maentel = [];
    for (let i = 0, x = -6.5; x < 7; x += 1.08, i++) {
      if (Math.abs(x - 2.1) < .5) continue; const c = farben[i % 8], lang = 1.9 + (i * 7 % 5) * .28, m = gruppe(g, x, 4.35, -1.8 + (i % 2) * .12); r.maentel.push(m);
      put(m, card(1.9, 3.6, k => { const u = 3.4 - lang; k.kurve([[-.62, u], [.62, u], [.56, 2.6], [.5, 3.05], [.12, 3.3], [-.12, 3.3], [-.5, 3.05], [-.56, 2.6]], c); for (const s of [-1, 1]) k.kurve([[s * .42, 3.05], [s * .68, 2.85], [s * .78, 1.9], [s * .52, 1.85], [s * .5, 2.5]], c); k.cut([[-.1, 3.28], [-.32, 3.1], [0, 2.6], [.32, 3.1], [.1, 3.28]], '#17161c', { edge: .02 }); if (i % 3 === 0) k.kurve([[-.36, 3.2], [.36, 3.2], [.42, 2.95], [-.42, 2.95]], F.creme, { edge: .025 }); if (i % 3 === 1) k.kurve([[.05, 3.1], [.25, 3.1], [.3, 2.1], [.1, 2.1]], F.gelb, { edge: .02 }); for (let y = 2.4; y > u + .3; y -= .35) k.dot(.06, y, .045, F.gold); }), 0, -3.4, 0);
      put(m, card(.5, .5, k => { k.cut([[-.16, .05], [.16, .05], [.16, .32], [0, .42], [-.16, .32]], F.creme, { edge: .02 }); k.text(String(i + 1), 0, .11, .16, F.rot); }), .3, -1.25, .05);
    }
    // hat shelf
    put(g, card(14, 1.5, k => { k.rect(-6.8, .05, 13.6, .16, '#4a2f23'); const hut = (x, c, h) => { k.kurve([[x - .3, .3], [x + .3, .3], [x + .26, h], [x - .26, h]], c); k.kurve([[x - .52, .2], [x + .52, .2], [x + .46, .36], [x - .46, .36]], c); k.line([[x - .28, .44], [x + .28, .44]], F.rot, .07); }; hut(-5, F.tusche, 1.15); hut(-3.4, '#8a5a34', .8); hut(-1.3, '#7b2a5c', .75); hut(3.4, '#2b4a7d', .85); hut(5.2, F.tusche, .9); k.kurve([[.1, .2], [1.1, .2], [1, .6], [.6, .85], [.2, .6]], F.rot); k.ell(.6, .92, .12, .12, F.creme, { n: 9 }); }), 0, 4.95, -2.2);
    put(g, card(3.6, 1.3, k => { k.rect(-1.65, .08, 3.3, 1.08, F.creme); k.text('KEINE HAFTUNG', 0, .72, .26, F.rot); k.text('AUCH NICHT FÜR GEFÜHLE', 0, .36, .145); }), -4.6, .32, -2.75);
    put(g, card(1.4, 2.4, k => { [[-.12, F.rot], [.05, F.tusche], [.2, '#2f7f86']].forEach(([x, c], i) => { k.kurve([[x - .06, .5], [x + .06, .5], [x + .1 + i * .07, 1.75], [x - .06 + i * .07, 1.8]], c, { edge: .03 }); k.g.strokeStyle = '#8a5a34'; k.g.lineWidth = .06; k.g.beginPath(); k.g.arc(x + .12 + i * .07, 1.92, .1, 3.1, 6.6); k.g.stroke(); }); k.kurve([[-.36, .05], [.36, .05], [.44, .95], [-.44, .95]], F.gold); k.line([[-.36, .5], [.36, .5]], '#6b430c', .04); }), 4.9, 0, -.4);
    r.tick = n => { r.maentel.forEach((m, i) => { m.rotation.z = Math.sin(n * .05 + i * 1.7) * .012; }); };
    r.licht = { himmel: ['#8fb59a', '#241a14', 1.15], warm: ['#ffb45e', 11, -3, 3.8, 2.2], kalt: ['#9fd0c0', 10, 3, 4.4, -.4], spot: ['#ffe2a0', 88], bg: '#0b1410' };
    return r;
  },
  aufzug() {
    reseed(608); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#1c1518'); }, { px: 40, solid: true, cast: false }), 0, 0, -3.4);
    boden(g, '#7a2230', '#651a27');
    // cabin: panelled walls, brass doors in the middle
    put(g, card(11.6, 7, k => { k.rect(-5.6, .05, 11.2, 6.7, '#7d4629'); for (const x of [-5.3, -3.75, 2.35, 3.9]) { k.rect(x, .5, 1.4, 1.5, '#8f5533', { edge: .03 }); k.rect(x, 2.4, 1.4, 3.6, '#8f5533', { edge: .03 }); } k.rect(-5.6, 2.08, 11.2, .16, F.gold, { edge: .03, jit: .01 }); }, { solid: true }), 0, 0, -2.9);
    put(g, card(4.6, 5.6, k => { k.rect(-2.15, .05, 4.3, 5.3, '#6b430c'); for (const s of [-1, 1]) { k.rect(s < 0 ? -1.95 : .04, .1, 1.91, 5, '#c98f2a', { edge: .03 }); k.rect(s < 0 ? -1.65 : .34, .6, 1.3, 1.6, '#d9a441', { edge: .025 }); k.rect(s < 0 ? -1.65 : .34, 2.6, 1.3, 2.1, '#d9a441', { edge: .025 }); } k.line([[0, .1], [0, 5.1]], '#4a2a08', .06); }), 0, 0, -2.75);
    const z = r.zeiger = gruppe(g, 0, 5.55, -2.6); put(g, card(2.8, 1.5, k => { k.kurve([[-1.2, .08], [1.2, .08], [1.15, .8], [.5, 1.3], [-.5, 1.3], [-1.15, .8]], F.creme); ['K', 'E', '1', '2', '?'].forEach((t, i) => { const a = Math.PI * (1 - (i + .5) / 5); k.text(t, Math.cos(a) * .85, .2 + Math.sin(a) * .75, .2); }); }), 0, 5.4, -2.68);
    put(z, card(.3, 1, k => k.cut([[-.05, 0], [.05, 0], [0, .72]], F.rot, { edge: .02 })), 0, 0, 0);
    put(g, card(1.1, 2.3, k => { k.rect(-.42, .06, .84, 2.1, F.gold); ['?', '2', '1', 'E', 'K'].forEach((t, i) => { k.dot(0, 1.86 - i * .39, .15, i === 3 ? F.gelb : F.creme); k.text(t, 0, 1.8 - i * .39, .16); }); }), 3.05, 1.9, -2.55);
    put(g, card(2.7, 1.5, k => { k.rect(-1.25, .08, 2.5, 1.25, F.creme); k.text('MAX. 4 PERSONEN', 0, .88, .19); k.text('ODER 1 DINO', 0, .52, .19, F.rot); k.text('(NICHT SPRINGEN)', 0, .24, .12); }), -3.75, 3.2, -2.7);
    for (const s of [-1, 1]) put(g, card(1.7, 8, k => { k.rect(-.7, .02, 1.4, 7.8, '#5a301b'); k.rect(-.5, .4, 1, 6.6, '#6b3a22', { edge: .03 }); }), s * 5.9, 0, -.9);
    const l = r.lampe = gruppe(g, 0, 7, -.4); put(l, card(3, 1.2, k => { k.kurve([[-1.2, .5], [1.2, .5], [.8, .1], [-.8, .1]], '#ffe9a6'); k.rect(-1.3, .5, 2.6, .14, F.gold); }, { glow: '#ffd878', glowI: .9, cast: false }), 0, -.7, 0);
    r.tick = n => { z.rotation.z = Math.sin(n * .13) * .9 + (n % 9 === 0 ? .1 : 0); };
    r.licht = { himmel: ['#c79a7a', '#2a1014', 1.2], warm: ['#ffc46a', 15, 0, 5, 2], kalt: ['#e6a0a0', 6, -4, 3, 1], spot: ['#ffe2b0', 80], bg: '#0f0a0c' };
    return r;
  },
  keller() {
    reseed(303); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#7c3f2a'); for (let y = 0, j = 0; y < 9; y += .48, j++) for (let x = -10.5 + (j % 2) * .5; x < 10; x += 1) k.flat(x + .03, y + .03, .94, .42, ['#8e4a30', '#83432c', '#95533a', '#743a27'][Math.random() * 4 | 0]); }, { px: 90, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#5b5348', '#4b443c');
    const rohr = '#4f7f7a';
    put(g, card(16, 2.4, k => { k.rect(-8, 1.35, 16, .42, rohr); k.rect(-8, .5, 16, .26, '#b98142'); for (let x = -7; x < 8; x += 2.3) { k.rect(x, 1.25, .26, .62, '#3c625e'); k.rect(x + 1, .42, .18, .42, '#8c5f2d'); } }), 0, 4.6, -2.7);
    put(g, card(1, 5, k => { k.rect(-.21, .05, .42, 4.8, rohr); [1, 2.6, 4].forEach(y => k.rect(-.31, y, .62, .24, '#3c625e')); }), 5.7, 0, -2.5);
    // boiler with a face-like furnace door
    const o = r.ofen = gruppe(g, -5, 0, -1.7);
    put(o, card(3, 4.4, k => { k.kurve([[-1.2, .3], [1.2, .3], [1.3, 1], [1.25, 3.2], [.8, 4.1], [-.8, 4.1], [-1.25, 3.2], [-1.3, 1]], '#5c4a48'); k.rect(-1, .05, .3, .4, F.tusche); k.rect(.7, .05, .3, .4, F.tusche); k.ell(-.5, 3, .26, .26, F.creme); k.line([[-.5, 3], [-.38, 3.16]], F.rot, .04); k.ell(.5, 3, .26, .26, F.creme); k.line([[.5, 3], [.36, 2.9]], F.rot, .04); for (let i = 0; i < 12; i++) k.dot(Math.cos(i / 12 * 6.28) * 1.1, 2.1 + Math.sin(i / 12 * 6.28) * 1.6, .045, '#8b7672'); }), 0, 0, 0);
    r.glut = put(o, card(1.8, 1.3, k => { k.kurve([[-.7, .1], [.7, .1], [.75, .7], [.4, 1.05], [-.4, 1.05], [-.75, .7]], '#ff7a2a'); k.kurve([[-.4, .14], [.4, .14], [.3, .5], [.08, .85], [-.1, .5], [-.3, .6]], F.gelb, { edge: 0 }); [-.45, -.15, .15, .45].forEach(x => k.line([[x, .1], [x, 1]], '#2a1c1c', .06)); }, { glow: '#ff8a3a', glowI: 1.1, cast: false }), 0, .75, .05);
    // shelf with spare parts for statues
    put(g, card(3.6, 3.9, k => {
      [0.1, 1.35, 2.6].forEach(y => k.rect(-1.65, y, 3.3, .13, '#6b4a2c')); k.rect(-1.7, .05, .13, 3.5, '#543819'); k.rect(1.57, .05, .13, 3.5, '#543819');
      const kopf = (x, y, s) => { k.kurve([[x - .26 * s, y], [x + .26 * s, y], [x + .33 * s, y + .45 * s], [x + .2 * s, y + .8 * s], [x - .2 * s, y + .8 * s], [x - .33 * s, y + .45 * s]], F.gips, { edge: .03 }); k.dot(x - .1 * s, y + .48 * s, .035, '#7d8a86'); k.dot(x + .12 * s, y + .48 * s, .035, '#7d8a86'); k.line([[x - .07, y + .2 * s], [x + .1, y + .22 * s]], '#7d8a86', .025); };
      kopf(-1.15, 1.48, 1); kopf(-.35, 1.48, .85); kopf(1.1, 2.73, .95);
      [-1.2, -.85, -.5].forEach((x, i) => k.kurve([[x - .12, 2.73], [x + .12, 2.73], [x + .1, 3.2], [x + .17, 3.42], [x - .05, 3.5], [x - .12, 3.2]], i % 2 ? F.gips2 : F.gips, { edge: .025 }));
      k.rect(.15, 1.48, 1.15, .62, '#c08a4c'); k.text('NASEN', .72, 1.68, .24); k.rect(-1.3, .23, 1.1, .75, '#a9743b'); k.text('ARME', -.75, .5, .24); k.rect(.1, .23, 1.2, .6, '#c08a4c'); k.text('SONSTIGES', .7, .45, .145);
    }), 3.7, 0, -2.2);
    put(g, card(1.2, 1.2, k => { k.kurve([[-.36, .05], [.36, .05], [.48, .8], [-.48, .8]], '#c9d0d0'); k.g.strokeStyle = '#7d8a8a'; k.g.lineWidth = .04; k.g.beginPath(); k.g.arc(0, .8, .42, 0, Math.PI); k.g.stroke(); k.kurve([[-.44, .7], [.44, .7], [.46, .82], [-.46, .82]], '#5a93a0', { edge: .015 }); }), -.55, 0, -1.2);
    // swinging bulb
    const b = r.birne = gruppe(g, .1, 6.4, .3); put(b, card(1.2, 3, k => { k.line([[0, 3], [0, .62]], F.tusche, .04); k.rect(-.1, .5, .2, .2, '#4c4c52', { edge: .02 }); }), 0, -3, 0); put(b, card(.9, .9, k => k.kurve([[-.09, .72], [.09, .72], [.2, .4], [0, .12], [-.2, .4]], '#ffe9a6', { edge: .02 }), { glow: '#ffd878', glowI: 1.4, cast: false }), 0, -3.15, .03);
    r.tick = n => { b.rotation.z = Math.sin(n * .09) * .13; r.glut.material.emissiveIntensity = .9 + Math.sin(n * .7) * .15 + Math.random() * .2; };
    r.licht = { himmel: ['#a9764c', '#241318', 1.2], warm: ['#ff7a30', 17, -4.6, 1.5, 1], kalt: ['#ffd070', 11, .4, 4, 1.6], spot: ['#ffd68a', 80], bg: '#120a08' };
    return r;
  },
  verhoer() {
    reseed(404); const g = new T.Group(), r = { g };
    put(g, card(20, 9, k => { k.flat(-10, 0, 20, 9, '#20303c'); for (let x = -10; x < 10; x += 2.2) { k.g.strokeStyle = '#16232d'; k.g.lineWidth = .06; k.g.strokeRect(x, 0, 2.2, 9); } k.flat(-10, 0, 20, 1.2, '#141b22'); }, { px: 80, solid: true, cast: false }), 0, 0, -3);
    boden(g, '#2c3640', '#232b34');
    put(g, card(6.2, 2.9, k => { k.rect(-2.9, .1, 5.8, 2.6, '#0e151b'); k.rect(-2.7, .3, 5.4, 2.2, '#34596a', { edge: .02, shade: .4 }); // one-way mirror with silhouettes
      const s = '#1d3743'; k.kurve([[-2, .3], [-.8, .3], [-.9, 1], [-1.2, 1.2], [-1.6, 1.2], [-1.9, 1]], s, { edge: 0 }); k.ell(-1.4, 1.5, .3, .38, s, { edge: 0 }); k.kurve([[.6, .3], [1.6, .3], [1.5, 1.05], [1.2, 1.2], [1, 1.2], [.7, 1.05]], s, { edge: 0 }); k.kurve([[.8, 1.2], [1.4, 1.2], [1.6, 1.8], [1.1, 2.4], [.6, 1.8]], s, { edge: 0 }); k.line([[-2.5, .6], [-1.2, 2.4]], 'rgba(255,255,255,.12)', .2); k.line([[-2, .5], [-.9, 2.1]], 'rgba(255,255,255,.08)', .1); }), 0, 2.1, -2.8);
    put(g, card(2.4, 1.6, k => { k.rect(-1.05, .08, 2.1, 1.35, F.creme); k.text('GELOGEN', 0, .95, .25, F.rot); k.text('WIRD HIER NUR', 0, 1.24, .135); k.text('NACH VORSCHRIFT', 0, .62, .135); k.dot(-.95, 1.33, .04, F.rot); k.dot(.95, 1.33, .04, F.rot); }), 4.9, 2.6, -2.8);
    const t = r.tisch = gruppe(g, -.3, 0, 1.3); put(t, card(6, 1.3, k => { k.rect(-2.7, .85, 5.4, .22, '#74808a'); k.rect(-2.5, .05, .2, .85, '#4c5963'); k.rect(2.3, .05, .2, .85, '#4c5963'); }), 0, 0, 0);
    put(t, card(.7, .7, k => { k.kurve([[-.2, .05], [.2, .05], [.22, .42], [-.22, .42]], F.creme); k.text('BOSS', 0, .18, .12, F.rot); k.g.strokeStyle = F.creme; k.g.lineWidth = .05; k.g.beginPath(); k.g.arc(.23, .24, .1, -1.5, 1.5); k.g.stroke(); }), 1.1, 1.05, .05);
    const l = r.lampe = gruppe(g, -.2, 7.6, .8); put(l, card(3, 4, k => { k.line([[0, 4], [0, .9]], F.tusche, .05); k.kurve([[-1, .12], [1, .12], [.35, .85], [-.35, .85]], '#3f6b52'); k.kurve([[-.3, .02], [.3, .02], [.3, .2], [-.3, .2]], '#ffe9a6', { edge: 0 }); }), 0, -4, 0);
    r.tick = n => { l.rotation.z = Math.sin(n * .11) * .12; };
    r.licht = { himmel: ['#5b87a6', '#10141c', .95], warm: ['#ffcf6a', 17, -.2, 3.9, 1.8], kalt: ['#5fd0c5', 8, 4, 3, -.8], spot: ['#fff0bc', 85], bg: '#080c11' };
    return r;
  }
};
