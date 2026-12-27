// Act 2: what stands on the meadow: folding table with the radio on its curly cable, the chair with the vest, the stack of chairs, the pot, the thin yellow stream, everything cosy.
// r.funk.g is the radio itself. It hangs on whatever group it is given to, the cable follows by itself.
import * as T from 'three';
import { card, put, gruppe, reseed } from './papier.js';
import { rund, innen, boden, schatten, hell, klar, HOLZ } from './pappe11.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12;
/* a school chair from the side, looking to the right; two units high at s 1, x: its middle */
export function stuhl(k, x, y, s, holz = HOLZ, metall = '#5c7d92', o = {}) {
  const P = q => q.map(([a, b]) => [x + a * s, y + b * s]); for (const q of [[[-.36, .98], [-.5, .03]], [[.38, .98], [.52, .03]], [[-.36, .98], [-.5, 1.92]], [[-.46, .42], [.46, .42]]]) { k.line(P(q), 'rgba(60,40,25,.45)', .125 * s); k.line(P(q), metall, .085 * s); }
  k.cut(P([[-.5, .93], [.56, .95], [.6, 1.04], [.5, 1.09], [-.48, 1.07]]), holz, { edge: .035 * Math.min(1, s), ...o }); k.cut(P([[-.53, 1.36], [-.38, 1.34], [-.46, 1.98], [-.6, 1.99]]), holz, { edge: .035 * Math.min(1, s), ...o });
}
/* Ten school chairs in one another, seen from the side: brown seats, brown backs, dark legs. One card for the grass and for the arms of whoever carries them (figuren11.js), so that it is the same pile. The lowest seat sticks out to the left, its upper edge lies at SITZ11 */
export const SITZ11 = .62;
export const stapelkarte = (n = 10) => { reseed(1301); return card(2, 3.4, k => {
  const H = ['#c98a45', '#b9773a', '#d29a55'], D = '#7a4a24', M = '#4a535a', y = i => .55 + i * .155, x = i => .035 * i - .1, linie = (P, w) => { k.line(P, 'rgba(60,40,25,.55)', w + .035); k.line(P, M, w); };
  for (const s of [-.4, -.22, .3, .46]) linie([[s - .1, y(0)], [s * 1.12 - .1, .04]], s === -.4 || s === .46 ? .075 : .055); linie([[-.5, .3], [.42, .3]], .04);
  for (let i = 0; i < n; i++) { const a = x(i), b = y(i); linie([[a + .5, b + .05], [a + .62, b + .92]], .06); k.cut([[a + .5, b + .5], [a + .62, b + .49], [a + .7, b + 1.0], [a + .58, b + 1.02]], H[i % 3], { edge: .026 }); }
  for (let i = n - 1; i >= 0; i--) { const a = x(i) - (i ? 0 : .12), b = y(i); k.kurve([[a - .52, b - .015], [a + .56 + (i ? 0 : .12), b - .015], [a + .58 + (i ? 0 : .12), b + .05], [a + .48, b + .08], [a - .46, b + .075], [a - .56, b + .05]], H[i % 3], { edge: .024 }); k.line([[a - .42, b + .03], [a + .44, b + .034]], D, .012); }
}, { px: 150, cast: false }); };

/* the curly cable: a strip whose points are set anew when one of its ends has moved */
function kabel(p) {
  const N = 26, m = klar(card(1, .16, k => { const G = k.g; for (const [c, w] of [['#2b2a33', .05], ['#5d5b68', .022]]) { G.strokeStyle = c; G.lineWidth = w; G.beginPath(); for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 5; G[i ? 'lineTo' : 'moveTo'](-.5 + t + Math.sin(a) * .035, .08 + Math.cos(a) * .042); } G.stroke(); } }, { px: 200 })); m.material.map.wrapS = T.RepeatWrapping; m.material.map.repeat.x = 3;
  m.geometry.dispose(); m.geometry = new T.PlaneGeometry(1, .16, N, 1); m.frustumCulled = false; p.add(m); let alt = '';
  const zieh = (ax, ay, az, bx, by, bz) => { const s = [ax, ay, bx, by, bz].map(q => q.toFixed(2)).join(); if (s === alt) return; alt = s; const d = Math.hypot(bx - ax, by - ay), h = Math.max(.14, .34 - d * .05), P = m.geometry.attributes.position; for (let i = 0; i <= N; i++) { const t = i / N, x = ax + (bx - ax) * t, u = 1 - t, y = Math.max(.1, ay + (by - ay) * t - 4 * h * t * u), z = az + (bz - az) * t; const t2 = t + .02, y2 = ay + (by - ay) * t2 - 4 * h * t2 * (1 - t2), dx = (bx - ax) * .02, dy = Math.max(.1, y2) - y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * .08, ny = dx / l * .08; P.setXYZ(i, x + nx, y + ny, z); P.setXYZ(i + N + 1, x - nx, y - ny, z); } P.needsUpdate = true; m.material.map.repeat.x = Math.max(1.4, Math.min(3.4, d * .9)); }; zieh.karte = m; return zieh;
}

export function wiese11(g, zeit) {
  reseed(1302); const TX = .05, r = {};
  schatten(g, 1.4, zeit, TX, .85); put(g, card(1.6, 1.15, k => { for (const s of [-1, 1]) { k.line([[s * .5, .04], [-s * .34, .95]], '#6b757a', .07); } k.rect(-.7, .92, 1.4, .13, '#5aa58f', { edge: .035 }); k.line([[-.66, .955], [.66, .955]], 'rgba(255,255,255,.4)', .02); }, { px: 130, cast: false }), TX, 0, .3);
  // the box the cable comes from, and the radio
  put(g, card(.8, 1.2, k => { rund(k, -.3, .03, .6, .4, .06, '#7d8a5a', { edge: .03 }); k.line([[.2, .42], [.24, 1.12]], '#4d5057', .028); k.dot(.24, 1.13, .035, '#f2b632'); for (let i = 0; i < 4; i++) k.line([[-.2, .13 + i * .06], [.04, .13 + i * .06]], '#58633c', .025); k.dot(.16, .25, .065, '#e9e4d6'); k.line([[.16, .25], [.19, .29]], '#4d5057', .015); }, { px: 170, cast: false }), TX - .34, 1.03, .34);
  const PLATZ = [TX + .28, 1.04, .42], F0 = gruppe(g), f = gruppe(F0); put(f, card(.62, 1.15, k => { k.rect(-.17, .7, .075, .4, '#33343c', { edge: .02 }); rund(k, -.21, .03, .42, .74, .08, '#8f9c62', { edge: .035 }); k.flat(-.14, .46, .28, .2, '#4a5334'); for (let i = 0; i < 4; i++) k.line([[-.11, .5 + i * .042], [.11, .5 + i * .042]], '#aeb98a', .014); rund(k, -.25, .2, .07, .22, .02, '#f2b632', { edge: .014 }); k.dot(-.06, .28, .045, '#4a5334'); k.dot(.08, .28, .045, '#4a5334'); k.dot(.1, .71, .034, '#3d4a2e'); }, { px: 220, cast: false }));
  const licht = hell(put(f, card(.24, .24, k => { k.dot(0, .12, .1, 'rgba(120,255,150,.45)'); k.dot(0, .12, .055, '#b8ffc4'); }, { px: 200 }), .1, .59, .012)); licht.material.transparent = true; licht.material.alphaTest = 0; const zieh = kabel(g), P = new T.Vector3(); let imBild = true;
  const seil = () => { let o = f, an = imBild; while (o) { if (!o.visible) an = false; if (!o.parent) break; o = o.parent; } zieh.karte.visible = an; if (!an) return; f.updateWorldMatrix?.(true, false); P.set(.05, .05, 0); f.localToWorld(P); zieh(TX - .1, 1.12, .33, P.x, P.y, P.z - .02); };
  r.funk = { g: f, ort: PLATZ, lampe: an => { licht.visible = !!an; }, zu: (wohin = null) => { (wohin ?? F0).add(f); f.position.set(...wohin ? [0, 0, 0] : PLATZ); f.rotation.set(0, 0, wohin ? 0 : -.06); f.scale.set(1, 1, 1); seil(); }, imBild: an => { imBild = f.visible = an !== false; seil(); } }; // not in the cab: there it lies on the table outside

  // the chair, and over it the vest
  const SG = gruppe(g); schatten(SG, .8, zeit, .98, .62, .5); put(SG, card(1.3, 1.8, k => { for (const [a, b] of [[-.34, -.42], [.34, .42]]) k.line([[a, 1.6], [a, .75], [b, .03]], '#6b757a', .07); k.rect(-.42, .74, .84, .13, HOLZ, { edge: .03 }); k.rect(-.4, 1.42, .8, .28, HOLZ, { edge: .03 }); }, { px: 130, cast: false }), 1.0, 0, .22);
  const we = put(g, card(1.5, 1.6, k => { const G = k.g, L = [[-.46, .04], [.48, .02], [.47, .62], [.33, .8], [.37, 1.12], [.52, 1.3], [.22, 1.5], [.02, 1.02], [-.18, 1.5], [-.5, 1.32], [-.34, 1.12], [-.31, .8], [-.45, .62]], p = k.cut(L, '#e6f53c', { edge: .045, jit: .015 }); innen(k, p, () => { for (const [y, h] of [[.2, .13], [.52, .13]]) { k.flat(-1, y, 2, h, '#f2b632'); k.flat(-1, y + .025, 2, h - .05, '#eef3f5'); } k.line([[.02, 0], [.02, 1.02]], '#98a61a', .03); for (const s of [-1, 1]) k.line([[s * .3 + .02, .76], [s * .3 + .02, 1.5]], '#eef3f5', .08); }); for (const y of [.42, .86]) k.dot(.075, y, .022, '#5d6a10'); }, { px: 170, cast: false }), 1.0, .62, .27);
  r.weste = an => { we.visible = !!an; }; r.stuhl = an => { SG.visible = !!an; };

  // the stack in the grass. stapelDreh: it stands a little askew until somebody pushes it straight
  const S = gruppe(g, 1.8, 0, .1); schatten(S, 1.2, zeit, 0, .42); const st = put(S, stapelkarte()); let nr = 0; r.stapelG = S;
  r.stapel = async (an, zack, stoss) => { // set down with a jump, or, with a number, pushed straight with the foot: the smaller the number the less it moves
    const ich = ++nr; S.visible = !!an; st.position.y = 0; if (stoss === undefined) { st.rotation.z = an && !zack ? .035 : 0; st.position.x = an && !zack ? .06 : 0; } if (!an || zack) { st.rotation.z = st.position.x = 0; return; }
    if (stoss !== undefined) { const ziel = stoss >= 1 ? .4 : 0, von = st.rotation.z / .035; for (const p of [.5, 1.25, .9, 1]) { if (ich !== nr) return; const q = von + (ziel - von) * p; st.rotation.z = q * .035 + (p > 1 ? -.012 * stoss : 0); st.position.x = q * .06; await warte(TAKT); } return; }
    for (const y of [.5, .18, 0, .07, 0]) { if (ich !== nr) return; st.position.y = y; if (y === 0) fx.klatsch(); await warte(TAKT); } };

  // the pot: its rim is higher than any eye in front of it
  const TP = gruppe(g, -2.2, 0, 1); schatten(TP, 1.5, zeit, 0, .45); put(TP, card(1.7, .5, k => { k.ell(0, .25, .68, .13, '#2f4c70', { n: 26, edge: .035 }); k.ell(0, .24, .58, .08, '#1c2f49', { n: 24, edge: 0 }); }, { px: 130, cast: false }), 0, 1.95, -.22);
  put(TP, card(2.1, 2.3, k => { for (const s of [-1, 0, 1]) k.line([[s * .4, .4], [s * .56, .03]], '#4d5057', .08); k.kurve([[-.3, .32], [.3, .32], [.2, .52], [0, .44], [-.2, .52]], '#6fb7e8', { edge: 0 }); k.rect(-.55, .4, 1.1, .07, '#4d5057', { edge: .02 }); const p = rund(k, -.68, .47, 1.36, 1.68, [.16, .16, .05, .05], '#4f86c0', { edge: .045 }); innen(k, p, () => { for (let i = 0; i < 26; i++) k.dot(-.62 + (i * .755 % 1) * 1.26, .52 + (i * .57 % 1) * 1.46, .04, 'rgba(240,248,255,.8)'); k.line([[-.5, .7], [-.5, 1.9]], 'rgba(255,255,255,.3)', .1); }); k.rect(-.75, 2.08, 1.5, .13, '#e9eef2', { edge: .03 }); for (const s of [-1, 1]) { k.g.strokeStyle = '#33343c'; k.g.lineWidth = .08; k.g.beginPath(); k.g.arc(s * .74, 1.6, .15, s > 0 ? -1.57 : 1.57, s > 0 ? 1.57 : 4.71); k.g.stroke(); } }, { px: 140, cast: false }), 0, 0, .25); // in front of the ladle, whoever holds it
  const soss = put(TP, card(1.6, 1.5, k => { k.kurve([[-.7, 1.38], [.72, 1.38], [.7, 1.2], [.52, 1.16], [.5, .72], [.42, .62], [.34, .74], [.33, 1.12], [.12, 1.15], [.1, .42], [.02, .3], [-.07, .42], [-.08, 1.13], [-.3, 1.16], [-.32, .88], [-.4, .8], [-.48, .9], [-.5, 1.18], [-.7, 1.22]], '#59b04a', { edge: .032 }); k.line([[.02, .5], [.02, 1.0]], '#a5dc8e', .035); }, { px: 150, cast: false }), 0, .82, .29); soss.visible = false;
  r.topf = an => { TP.visible = !!an; if (!an) soss.visible = false; }; Object.assign(r.topf, { gruen: an => { soss.visible = !!an; }, g: TP, ort: [-2.2, 2.2, .85], dreh: w => { TP.rotation.z = w; } });

  // lemon ice on its way down the queue. It lies a little aslant, otherwise one would not see it between the blades
  const RN = 41, RB = 4.6, ri = boden(g, RB, 1.25, k => { const o = [], u = [], ende = -1.75; for (let x = 2.29; x >= ende; x -= .08) { const p = (2.29 - x) / 4.04, m = .16 + p * p * .42 + Math.sin(x * 2.4) * .06, d = .1 + p * .05 + Math.sin(x * 4.3) * .018; o.push([x, m + d]); u.unshift([x, m - d]); } const see = (q, c, e) => k.ell(-1.82, .62, .44 * q, .27 * q, c, { edge: e, n: 22, shade: 0 }); k.cut([...o, ...u], '#ffcf0a', { edge: .055, jit: 0, shade: 0 }); see(1, '#ffcf0a', .055); k.cut(o.map(([x, y], i) => [x, y - .03]).concat(u.map(([x, y]) => [x, y + .09])), '#ffe75c', { edge: 0, jit: 0, shade: 0 }); see(.78, '#ffe75c', 0); for (const [x, y, q] of [[-1.98, .68, .09], [-.6, .37, .06], [.7, .2, .055], [1.7, .2, .05]]) k.ell(x, y, q * 1.6, q * .6, '#fffbd6', { edge: 0, n: 10, shade: 0 }); }, -6.1, 2.05, .02, { px: 130 }); ri.geometry.dispose(); ri.geometry = new T.PlaneGeometry(RB, 1.25, RN, 1); ri.geometry.translate(0, .625, 0); ri.rotation.x = -Math.PI / 2 + .62; let rnr = 0;
  let rn = 0; const lauf = p => { const n = rn = Math.round(p * RN); ri.visible = n > 0; ri.geometry.setDrawRange((RN - n) * 6, n * 6); };
  r.rinnsal = async (p = 1, zack) => { const ich = ++rnr; if (zack || !p) return lauf(p); for (let i = 1; i <= 16; i++) { if (ich !== rnr) return; lauf(p * (1 - Math.pow(1 - i / 16, 1.7))); await warte(TAKT); } }; Object.assign(r.rinnsal, { ende: [-7.95, .3, 1.6] });

  // cosy: washing from car to car, a parasol, a small table, a tower of preserving jars
  const GE = gruppe(g, -16.5, 0, -.72); let gnr = 0; put(GE, card(11.6, 4.7, k => {
    reseed(1303); const x = q => q + 16.5, leine = (a, b, h) => { for (const q of [a, b]) { k.line([[x(q), 2.1], [x(q), h + .06]], '#9a7350', .06); } const P = []; for (let t = 0; t <= 1.001; t += .1) P.push([x(a + (b - a) * t), h - Math.sin(t * Math.PI) * .2]); k.line(P, '#f4efe0', .03); }, hem = (q, y, c, w = .34) => { k.cut([[x(q) - w, y], [x(q) + w, y], [x(q) + w * 1.7, y - .2], [x(q) + w * 1.35, y - .38], [x(q) + w, y - .24], [x(q) + w * .95, y - .74], [x(q) - w * .95, y - .74], [x(q) - w, y - .24], [x(q) - w * 1.35, y - .38], [x(q) - w * 1.7, y - .2]], c, { edge: .028 }); }, hose = (q, y, c) => k.cut([[x(q) - .2, y], [x(q) + .2, y], [x(q) + .28, y - .8], [x(q) + .06, y - .8], [x(q), y - .3], [x(q) - .06, y - .8], [x(q) - .28, y - .8]], c, { edge: .028 }), socke = (q, y, c) => k.kurve([[x(q) - .07, y], [x(q) + .07, y], [x(q) + .07, y - .28], [x(q) + .22, y - .42], [x(q) + .08, y - .5], [x(q) - .08, y - .4]], c, { edge: .022 });
    leine(-13.3, -11.3, 3.75); hem(-12.8, 3.62, '#7f9cb8'); socke(-12.25, 3.56, '#cfa748'); socke(-11.98, 3.57, '#cfa748'); hose(-11.65, 3.64, '#fffaf0');
    leine(-20.6, -18.3, 3.7); hose(-20.15, 3.6, '#c98fa6'); hem(-19.4, 3.5, '#fffaf0', .4); socke(-18.85, 3.55, '#6f8d74'); socke(-18.6, 3.6, '#7f9cb8');
    // parasol, table, coffee pot
    k.rect(x(-16.7) - .04, .3, .08, 3.6, '#f4efe0', { edge: .02 }); const n = 8; for (let i = 0; i < n; i++) { const a = -1.35 + i * 2.7 / n, b = a + 2.7 / n; k.kurve([[x(-16.7) + a, 3.2], [x(-16.7) + b, 3.2], [x(-16.7) + b * .55, 3.95], [x(-16.7), 4.32], [x(-16.7), 4.32], [x(-16.7) + a * .55, 3.95]], i % 2 ? '#fffaf0' : '#f2c14e', { edge: .03 }); } k.rect(x(-16.7) - .75, 1.0, 1.5, .1, '#fffaf0', { edge: .03 }); for (const s of [-1, 1]) k.line([[x(-16.7) + s * .6, 1], [x(-16.7) + s * .3, .05]], '#8d9299', .05); k.kurve([[x(-17) - .16, 1.1], [x(-17) + .16, 1.1], [x(-17) + .12, 1.5], [x(-17) - .1, 1.5]], '#7f9cb8', { edge: .025 }); rund(k, x(-16.5), 1.1, .2, .2, .03, '#fffaf0', { edge: .02 }); rund(k, x(-16.2), 1.1, .2, .2, .03, '#f6c8dc', { edge: .02 });
    // jars, five storeys, very exact
    k.rect(x(-14.3) - .62, .5, 1.24, .09, '#a9713f', { edge: .025 }); for (const s of [-1, 1]) k.rect(x(-14.3) + s * .5 - .05, .03, .1, .5, '#8a6a4c', { edge: .02 }); for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j; i++) { const a = x(-14.3) + (i - (4 - j) / 2) * .25, y = .6 + j * .36, c = ['#f6b24a', '#c86a96', '#9fc45a', '#f6d86a', '#8f7fc0'][(i + j * 2) % 5]; rund(k, a - .105, y, .21, .28, .04, c, { edge: .016 }); k.flat(a - .07, y + .05, .04, .18, 'rgba(255,255,255,.55)'); rund(k, a - .115, y + .27, .23, .07, .015, '#e9eef2', { edge: .01 }); }
    // bucket and cloth
    k.cut([[x(-20.9) - .24, .42], [x(-20.9) + .24, .42], [x(-20.9) + .17, .04], [x(-20.9) - .17, .04]], '#5aa58f', { edge: .03 }); for (const [a, b, q] of [[-.12, .5, .11], [.05, .54, .13], [.17, .48, .09]]) k.dot(x(-20.9) + a, b, q, 'rgba(255,255,255,.95)');
  }, { px: 88, cast: false }));
  r.gemuetlich = async (an, zack) => { const ich = ++gnr; GE.visible = !!an; GE.scale.y = 1; if (!an || zack) return; for (const s of [.3, .8, 1.06, 1]) { if (ich !== gnr) return; GE.scale.y = s; await warte(TAKT); } };

  return Object.assign(r, { tick: seil, zustand: () => ({ weste: we.visible, stuhl: SG.visible, stapel: S.visible, topf: TP.visible, soss: soss.visible, rinnsal: rn > 0, gemuetlich: GE.visible }), zurueck: () => { nr++; rnr++; r.funk.imBild(true); r.funk.zu(null); r.funk.lampe(false); r.weste(true); r.stapel(false, true); r.stuhl(true); r.topf(false); r.topf.dreh(0); lauf(0); r.gemuetlich(false, true); } });
}
