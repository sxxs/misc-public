// Act 2: one long street, from right to left: inn, building fence, traffic light, table on the meadow, ice-cream van, lorry, five cars, five far ones, the car with the ribbons and the last one. ORTE.strasse in orte.js.
// Sky, hills, wires, road, meadow and all painted shadows lie in a few tiles; only what is in the picture is drawn. The parts of r are driven by regie11.js: every setter is a state and takes zack last.
import * as T from 'three';
import { card, put, gruppe, F, reseed, rnd } from './papier.js';
import { ZEIT, wander, rund, innen, boden, klar, streu, blume, wolke, halme } from './pappe11.js';
import { eiswagen, laster, autos, KLAPPE, KLAPPE_OPA, FENSTER } from './wagen.js';
import { ampelbau, tafel11 } from './ampel.js';
import { kabine } from './kabine.js';
import { wiese11 } from './wiese11.js';
import { tasche } from './tasche11.js';
import { dinge11 } from './dinge11.js';
import { warte } from './uhr.js';
import * as B from './buehne.js';

export { KLAPPE, KLAPPE_OPA, FENSTER };
/* where things are on the street (x), for figures, hands and noses. topf: with the place of whoever stirs in it */
export const PLATZ11 = { haus: 6, fenster: 6.87, wenden: 5, fussgaenger: 6.4, ampel: 3.2, kasten: 3.9, stapel: 1.8, tisch: .05, stuhl: .98, klappe: KLAPPE[0], cockpit: FENSTER[0], tafel: -2.05, topf: -2.2, topfOpa: -1.1, eiswagen: [-6, -.4], laster: [-11, -6.4], autos: [-12.2, -14.4, -16.6, -18.8, -21], fern: [-26.3, -22.2], schleifen: -28, kurz: -30.9, kabine: 40 };
/* camera: position, look-at. All of them are cuts except ampel11 <-> wagen11 */
export const SCHUSS_A = {
  ampel11: [1.2, 3.3, 13.4, 1.2, 3.0, 0], wagen11: [-2.6, 3.5, 13.4, -2.6, 3.3, 0], stau11: [-12, 2.4, 14.4, -12, 2.35, -.5],
  kabine11: [40, 2.62, 7.7, 40, 2.6, 0], huhn11: [40, 2.3, 4.6, 40, 2.35, 0], zettel11: [41.45, 1.3, 3.6, 41.45, 1.24, 1],
  knopf11: [3.55, 2.92, 1.5, 3.55, 3.17, -.7], kasten11: [3.35, 2.35, 4.4, 3.35, 2.5, -.7], ruecken11: [.9, 2.2, 6.5, .9, 2.0, .9], lehne11: [2.7, 4.9, 5.2, 2.9, 4.8, .6],
  schild11: [6.1, 2.6, 3.2, 6.1, 2.75, -.6], tafel11: [2.5, 4.1, 5.4, 2.5, 4.35, -.6], schleifen11: [-26.5, 2.5, 7.4, -26.5, 2.35, -1.4], kurz11: [-30.6, 2.3, 5.1, -30.6, 2.15, -1.4]
};
for (const n in SCHUSS_A) SCHUSS_A[n].name = n;

const KACHEL = 12.5, KX = [-31.75, -19.25, -6.75, 5.75], VORN = 10.4, HINTEN = -3.4, TIEF = VORN - HINTEN; // four tiles from -38 to 12
const huegel = (k, x, f, c, o) => { const P = [[x(-40), 0]]; for (let q = -40; q <= 16; q += .5) P.push([x(q), f(q)]); P.push([x(16), 0]); k.cut(P, c, { jit: 0, shade: 0, edge: .03, ...o }); };
const MASTEN = [-34.2, -25.2, -16.2, -7.2, 1.85, 10.9], drahtY = x => { const i = MASTEN.findIndex((m, j) => x >= m && x < (MASTEN[j + 1] ?? 99)), a = MASTEN[i] ?? -43, b = MASTEN[i + 1] ?? 20, p = (x - a) / (b - a); return 6.5 - Math.sin(p * Math.PI) * .42; };

/* sky, hills, trees and wires of one tile. Everything is drawn in street coordinates, so the seams fit */
function himmel(k, mitte, Z) {
  const G = k.g, x = q => q - mitte, l = G.createLinearGradient(0, 9.5, 0, 2.2); l.addColorStop(0, Z.himmel[0]); l.addColorStop(1, Z.himmel[1]); G.fillStyle = l; G.fillRect(-7, 0, 14, 12); if (Z.sterne) { reseed(290 + (mitte | 0)); for (let i = 0; i < 46; i++) k.dot(streu(-6.2, 6.2), streu(4.2, 11.6), streu(.018, .04), 'rgba(226,232,255,' + streu(.5, .95).toFixed(2) + ')'); }
  [[-35.5, 7.4, 1.5], [-29.5, 6.1, 1.2], [-24, 7.6, 1.7], [-18.4, 6.7, 1.3], [-13, 7.8, 1.6], [-9.8, 5.2, .95], [-3.8, 7.5, 1.5], [1, 4.75, .8], [4.4, 7.4, 1.4], [9.6, 6.4, 1.2]].forEach(([q, y, a], i) => { reseed(300 + i); wolke(k, x(q), y, a, Z.wolke); });
  huegel(k, x, q => 3.1 + Math.sin(q * .21 + 1) * .5 + Math.sin(q * .47) * .22, Z.fern[0]); huegel(k, x, q => 2.35 + Math.sin(q * .29 + 3.2) * .42 + Math.sin(q * .13) * .3, Z.fern[1]);
  // trees like lollipops in small groups
  [[-37, 1.1], [-33, .8], [-31.6, 1], [-27, .9], [-22.4, 1.1], [-21.2, .75], [-15, .85], [-11.7, 1], [-10.8, .7], [-6.2, .8], [2.7, .85], [9.3, 1.1], [11, .8]].forEach(([q, s], i) => { reseed(400 + i); const y = 2.1 + Math.sin(q * .29 + 3.2) * .42 + Math.sin(q * .13) * .3 - .25; k.rect(x(q) - .05 * s, y - .5, .1 * s, .95 * s, '#9a7350', { edge: .015, shade: 0 }); if (i % 3) k.ell(x(q), y + .85 * s, .44 * s, .5 * s, Z.fern[2], { n: 14, edge: .03, shade: 0 }); else k.kurve([[x(q) - .42 * s, y + .2], [x(q) + .42 * s, y + .2], [x(q) + .06, y + 1.7 * s], [x(q) - .06, y + 1.7 * s]], Z.fern[2], { edge: .03, shade: 0 }); });
  huegel(k, x, q => 1.55 + Math.sin(q * .37) * .2 + Math.sin(q * .9 + 1) * .07, Z.fern[2]); for (let q = -39; q < 14; q += 1.7) { reseed(500 + (q * 10 | 0)); k.line([[x(q), .6], [x(q + .5), 1.3 + Math.sin(q * .37) * .2]], 'rgba(255,255,220,.16)', .05); }
  for (const m of MASTEN) { k.line([[x(m), 0], [x(m), 6.8]], '#8a6a4c', .11); k.line([[x(m) + .02, 0], [x(m) + .02, 6.8]], '#a98a66', .035); k.line([[x(m) - .42, 6.53], [x(m) + .42, 6.53]], '#8a6a4c', .09); for (const s of [-.34, .34]) k.dot(x(m) + s, 6.63, .055, '#e9efe9'); }
  for (const dy of [0, -.3]) { const P = []; for (let q = -38; q <= 12.01; q += .25) P.push([x(q), drahtY(q) + dy]); k.line(P, '#4c545a', .022); }
}
/* verge, road and meadow. y of the card runs into the picture */
function grund(k, mitte, Z) {
  const x = q => q - mitte, y = z => VORN - z, G = k.g; k.flat(-7, y(-2.25), 14, 2, Z.fern[2]); k.flat(-7, y(-.62), 14, y(-2.25) - y(-.62), Z.weg); for (const z of [-2.2, -.68]) k.flat(-7, y(z) - .03, 14, .06, '#f4efe0'); for (let q = -38; q < 3; q += 1.5) k.flat(x(q), y(-1.48), .8, .05, 'rgba(255,253,240,.8)');
  const l = G.createLinearGradient(0, y(-.62), 0, y(6)); l.addColorStop(0, Z.gras[1]); l.addColorStop(.35, Z.gras[0]); l.addColorStop(1, Z.gras[2]); G.fillStyle = l; G.fillRect(-7, 0, 14, y(-.62));
  reseed(700 + (mitte | 0)); for (let i = 0; i < 150; i++) { const q = streu(-6.2, 6.2), z = streu(-.5, 8.6); k.kurve([[q - .16, y(z)], [q + .16, y(z)], [q + .1, y(z) + .5], [q - .04, y(z) + .34]], rnd() < .5 ? Z.gras[2] : Z.gras[1], { edge: 0, shade: 0 }); }
  for (let i = 0; i < 26; i++) { const q = streu(-6, 6), z = streu(.2, 7); k.dot(q, y(z), .055, ['#fffdf0', '#ffe27a', '#f6c8dc'][i % 3], .13); }
  // behind the light the road is dug up: one narrow lane is left, too narrow for two
  if (mitte > 0) { k.kurve([[x(4.2), y(-.64)], [x(12.4), y(-.6)], [x(12.4), y(-1.62)], [x(4.6), y(-1.6)]], '#b98a55', { edge: .05, shade: 0 }); k.kurve([[x(5), y(-.8)], [x(12.4), y(-.74)], [x(12.4), y(-1.46)], [x(5.2), y(-1.44)]], '#8f6338', { edge: 0, shade: 0 }); }
}
/* the shadows of what always stands there: cards of their own, because the hour can change while the street stays */
const VS = -.12;
function wuerfe(k, mitte, Z) {
  const x = q => q - mitte, y = z => VS - z, G = k.g;
  G.fillStyle = Z.schatten; const d = Z.dx, wurf = (a, b, t) => { G.beginPath(); G.moveTo(x(a), y(-1.42)); G.lineTo(x(b), y(-1.42)); G.lineTo(x(b + d * .8), y(-1.42 + t)); G.lineTo(x(a + d), y(-1.42 + t)); G.fill(); };
  wurf(-5.9, -.5, 1.15); wurf(-10.9, -6.5, 1.15); for (const q of [-12.2, -14.4, -16.6, -18.8, -21]) wurf(q - .98, q + .98, .95); wurf(-26.3, -22.2, .7); wurf(-29.2, -26.8, .95); wurf(-31.8, -30, .95); G.beginPath(); G.ellipse(x(3.2 + d * .5), y(-.5), .55, .3, 0, 0, 7); G.fill();
}
const bueschel = (k, Z) => { for (let q = -6.2; q < 6.2; q += streu(.22, .8)) { const h = streu(.12, .33); halme(k, q, streu(.07, .13), h, rnd() < .5 ? Z.gras[2] : Z.gras[0]); } for (let i = 0; i < 7; i++) blume(k, streu(-6, 6), streu(.14, .28), .055, i % 2 ? '#fffdf0' : '#f6c8dc'); };

/* the inn beside the light. It has been closed for so long that the writing has faded. Behind the curtain it is dark */
function haus(g, r) {
  put(g, card(6, 7.4, k => { const W = 2.7; k.cut([[-W, .02], [W, .02], [W, 5.75], [-W, 5.75]], '#efdcb4'); k.flat(-W, 0, 2 * W, .75, '#cdb894'); for (let i = 0; i < 9; i++) k.line([[-W + .3 + i * .6, .08], [-W + .3 + i * .6, .7]], '#b9a27c', .025);
    k.cut([[-W - .28, 5.6], [W + .28, 5.6], [W - .35, 7.3], [-W + .35, 7.3]], '#8f8f96', { edge: .05 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) { G2(k, -2.75 + i * .45 + (j % 2) * .22, 5.82 + j * .4); }
    k.text('Gasthaus Rast', -.36, 5.14, .345, 'rgba(140,96,52,.62)');
    // door on the left behind the building site, window on the right
    rund(k, -2.35, .4, 1.15, 2.5, [0, 0, .5, .5], '#6f8d74', { edge: .05 }); k.dot(-1.42, 1.5, .06, F.gold); k.rect(.32, 2.98, 1.1, 1.54, '#fffaf0', { edge: .035 }); k.flat(.42, 3.08, .9, 1.34, '#1f2f3a'); for (const s of [0, 1]) { const q = s ? 1.47 : -.24; k.rect(q, 2.96, .5, 1.58, '#6f8d74', { edge: .035 }); for (let y = 3.08; y < 4.48; y += .17) k.line([[q + .07, y], [q + .43, y]], '#57725c', .03); }
  }, { cast: false, px: 90 }), PLATZ11.haus, 0, -2.7);
  const v = r.vorhang = put(g, card(.62, 1.4, k => { k.kurve([[-.26, .02], [.24, .02], [.27, 1.38], [-.27, 1.38]], '#f7f0de', { edge: .02 }); for (const x of [-.14, 0, .13]) k.line([[x, .06], [x * 1.05, 1.34]], '#d8cdb4', .025); for (let i = 0; i < 5; i++) k.dot(-.2 + i * .1, .06, .035, '#e9dec6'); }, { cast: false, px: 150 }), PLATZ11.haus + .69, 3.05, -2.68);
  put(g, card(1.9, 2.9, k => { k.rect(-.82, .1, 1.64, .28, '#a9713f', { edge: .03 }); for (let i = 0; i < 9; i++) { const x = -.72 + i * .18; k.kurve([[x - .14, .3], [x + .14, .3], [x + .12, .52], [x - .12, .52]], '#5f9a4a', { edge: .015 }); } for (let i = 0; i < 10; i++) blume(k, -.74 + i * .165, .5 + (i % 2) * .13, .105, i % 3 ? '#f08fb4' : '#fff0f4'); for (const x of [-.35, .35]) k.line([[x, 2.5], [x, 2.75]], '#8a6a4c', .03); k.rect(-.62, 2.2, 1.24, .36, '#fffaf0', { edge: .03 }); k.text('Ruhetag', 0, 2.29, .235, '#6a4a2c'); }, { cast: false, px: 150 }), PLATZ11.haus + .87, 2.46, -2.62);
}
const G2 = (k, x, y) => { k.g.strokeStyle = 'rgba(60,58,70,.3)'; k.g.lineWidth = .025; k.g.beginPath(); k.g.arc(x, y, .2, Math.PI, 0); k.g.stroke(); };

/* birds on the wires, two groups, each on one card. Second card: they fly up */
function voegel(g) {
  const VX = [-3.1, -14.6], P = [[-5.6, -5.2, -4.75, 1.75, 2.15, 2.6, 3.6, 4, 4.4], [-5.6, -5.2, -2.9, -2.5, -2.1, 1.2, 4.0, 4.45]]; const paare = VX.map((mx, j) => {
    const sitzt = put(g, card(12, 1.6, k => { reseed(610 + j); P[j].forEach((q, i) => { const y = drahtY(mx + q) - 5.8 + (i % 4 === 3 ? -.3 : 0), s = i % 3 ? 1 : -1, c = ['#3d4653', '#56606c', '#4a4452'][i % 3]; k.line([[q + s * .1, y + .1], [q + s * .3, y - .05]], c, .06); k.ell(q, y + .15, .135, .16, c, { n: 12, edge: .02 }); k.ell(q - s * .04, y + .33, .095, .09, c, { n: 11, edge: .018 }); k.cut([[q - s * .12, y + .36], [q - s * .24, y + .32], [q - s * .12, y + .29]], '#f0a63a', { edge: 0 }); k.dot(q - s * .07, y + .35, .022, '#fff'); k.dot(q - s * .075, y + .35, .011, '#111'); }); }, { cast: false, px: 90 }), mx, 5.2, -3.2);
    const fort = put(g, card(12, 3, k => { reseed(620 + j); P[j].forEach((q, i) => { const x = Math.max(-5.6, Math.min(5.6, q * 1.05 + streu(-.4, .4))), y = .4 + (i * .618 % 1) * 2, c = ['#3d4653', '#56606c', '#4a4452'][i % 3], a = streu(-.3, .3), f = i % 2 ? 1 : .5; k.g.save(); k.g.translate(x, y); k.g.rotate(a); k.kurve([[-.06, 0], [-.5, .34 * f], [-.36, .02], [-.08, -.1]], c, { edge: .015 }); k.kurve([[.06, 0], [.5, .34 * f], [.36, .02], [.08, -.1]], c, { edge: .015 }); k.ell(0, 0, .11, .15, c, { n: 10, edge: .015 }); k.g.restore(); }); }, { cast: false, px: 90 }), mx, 5, -3.1); fort.visible = false; return { sitzt, fort, da: true, nr: 0 };
  });
  /* nur: one of the two groups, the other one hears it later */
  return { da: () => paare.map(p => p.da), setz(was, zack, nur) { const an = was !== 'weg'; for (const [j, p] of paare.entries()) { if (nur !== undefined && nur !== j) continue; const ich = ++p.nr; if (an || zack || !p.da) { p.da = an; p.sitzt.visible = an; p.fort.visible = false; p.fort.position.set(VX[j], 5, -3.1); p.fort.scale.set(1, 1, 1); continue; }
    p.da = false; p.sitzt.visible = false; p.fort.visible = true; (async () => { for (let i = 0; i < 15; i++) { if (ich !== p.nr) return; const s = 1 + i * .05; p.fort.position.set(VX[j] + i * .1, 5 + i * i * .022 + i * .05, -3.1); p.fort.scale.set(s, s * (i % 2 ? .78 : 1.12), 1); await warte(1 / 12); } if (ich === p.nr) { p.fort.visible = false; p.fort.scale.set(1, 1, 1); p.fort.position.set(VX[j], 5, -3.1); } })(); } } };
}

let gemeldet = false;
export function strassenOrt(zeit) {
  if (!ZEIT[zeit]) zeit = 'mittag'; const Z = ZEIT[zeit], g = new T.Group(), r = { g, strasse11: true, zeit };
  for (const m of KX) { reseed(200); put(g, card(KACHEL, 12, k => himmel(k, m, Z), { cast: false, solid: true, px: 64 }), m, -.6, HINTEN); boden(g, KACHEL, TIEF, k => grund(k, m, Z), m, VORN, 0, { solid: true, px: 72 }); reseed(230 + (m | 0)); const b = put(g, card(KACHEL, .42, k => bueschel(k, Z), { cast: false, px: 90 }), m, 0, 1.9); b.receiveShadow = false; }
  /* one set of painted shadows per hour, drawn when it is needed */
  const saetze = {}, satz = z => { for (const n in saetze) saetze[n].visible = n === z; if (saetze[z]) return; const s = saetze[z] = gruppe(g); for (const m of KX) { const b = klar(boden(s, KACHEL, 1.34, k => wuerfe(k, m, ZEIT[z]), m, VS, .012, { px: 64 })); b.receiveShadow = true; } };
  haus(g, r); const V = voegel(g), rot = ampelbau(g, zeit), W = eiswagen(g, zeit), L = laster(g), A = autos(g, zeit), K = kabine(g, zeit), M = wiese11(g, zeit), KT = tasche(g);
  Object.assign(r, { ampel: rot.ampel, kasten: rot.kasten, schilder: rot.schilder, wagen: W, laster: L, autos: A.autos, tueren: A.tueren, fern: A.fern, schleifen: A.schleifen, kurzSitz: A.kurzSitz, kabine: K, funk: M.funk, weste: M.weste, stapel: M.stapel, topf: M.topf, rinnsal: M.rinnsal, gemuetlich: M.gemuetlich, voegel: V.setz, tasche: KT, tafel: tafel11(g, W.g, rot.g), stuhl: M.stuhl }); r.dinge = dinge11(g, A.autos, [-2.95, 5.03]); W.beimTon = klack => r.dinge.note(klack);
  let vx = 0, zieht = 0; r.gardine = zack => { zieht = zack ? 0 : 22; }; // somebody behind it pushes it aside a little, then it falls back

  r.lichter = Object.fromEntries(Object.entries(ZEIT).map(([n, z]) => [n, JSON.parse(JSON.stringify(z.licht))])); r.licht = JSON.parse(JSON.stringify(Z.licht)); r.jetzt = zeit;
  /* another hour: light and shadows together. It stays until the place is cleared */
  r.stunde = z => { r.jetzt = r.lichter[z] ? z : zeit; satz(r.jetzt); wander(g, r.jetzt); r.ampel.rotlicht(false); };
  // the lamps of the stage follow the picture: buehne.js adds this x to theirs
  Object.defineProperty(r, 'lichtX', { get: () => B.zielwerte()[3] });
  r.ampel.rotlicht = an => { const q = an ? { warm: ['#ff3a22', 34, .6, 5, 2.2], himmel: ['#ffd9c8', '#c98a78', 1.55], kalt: ['#ff8a70', 6, 3.8, 5, 3.6] } : JSON.parse(JSON.stringify(r.lichter[r.jetzt])); r.rotAn = !!an; Object.assign(r.licht, q); };
  let n0 = 0; r.tick = n => { n0++; if (zieht) { zieht--; const p = zieht > 16 ? (22 - zieht) / 6 : zieht > 7 ? 1 : zieht / 7; vx = p; r.vorhang.scale.x = 1 - .38 * p; r.vorhang.position.x = PLATZ11.haus + .69 + .1 * p; r.vorhang.rotation.z = zieht && zieht < 7 ? Math.sin(n0 * 1.4) * .02 : 0; } rot.tick(n0); W.tick(n0); A.tick(n0); K.tick(n0); M.tick(n0); KT.tick(); r.dinge.tick(n0); };
  /* every switch of this street, for the test that resumes at every line. What only moves (a nodding car, the blink of the indicator) is not in here */
  r.zustand = () => ({ jetzt: r.jetzt, rotlicht: !!r.rotAn, licht: r.licht, voegel: V.da(), ...rot.zustand(), wagen: W.zustand(), autos: A.zustand(), kabine: K.zustand(), wiese: M.zustand(), tafel: r.tafel.zustand(), tasche: KT.zustand() });
  r.zurueck = () => { zieht = 0; r.vorhang.scale.x = 1; r.vorhang.position.x = PLATZ11.haus + .69; r.stunde(zeit); r.dinge.leer(); V.setz('sitzen', true); rot.zurueck(); W.zurueck(); A.zurueck(); K.zurueck(); M.zurueck(); KT.zurueck(); r.tafel.zurueck(); };
  r.zurueck(); if (!gemeldet) { gemeldet = true; B.raeumer.add(() => { const o = B.st.ort(); if (o?.strasse11) o.zurueck(); }); } // buehne.js keeps the place when the next scene plays there too
  return r;
}
