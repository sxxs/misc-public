// Episode 8: the front door at home. A card in front of the dark stage, one warm window, a mat. And the very last picture: the back of the hero.
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose, reseed } from './papier.js';
import { amBoden, schein } from './dachort.js';
import { tellerKarte } from './dach.js';
import { etikettKarte, TEXT } from './decke.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, X = 3.8, FX = -2.9, Z = -.5, b = 1.32, h = 4.3; let G = null, Q = {}, lichtAlt = null;
/* x: middle of the door; davor: where the mat ends, drin: how far back somebody stands inside; b, h: half width and height of the opening */
export const TUER = { x: X, davor: .5, drin: -1.05, b, h };
B.raeumer.add(() => { if (!G) return; const o = B.st.ort(); if (o) { o.g.visible = true; if (lichtAlt) Object.assign(o.licht, lichtAlt); } lichtAlt = null; G.removeFromParent(); dispose(G); G = null; Q = {}; });
const lauf = async (n, g) => { const alt = G; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (G !== alt) return false; } return true; }, weich = p => p * p * (3 - 2 * p);
function bau() {
  if (G) return; reseed(880); G = gruppe(B.szene()); const o = B.st.ort(); o.g.visible = false; lichtAlt = { ...o.licht }; Object.assign(o.licht, { himmel: ['#8d9cd0', '#23263e', 1.6], warm: ['#ffbe6e', 12, X - .2, 3.9, 1.8], kalt: ['#8fa8e8', 13, -3.6, 4.6, 3.4], bg: '#0a0e1c' });
  // the wall, with openings for door and window
  put(G, card(22, 10, k => { k.flat(-11, 0, 22, 10, '#56608c'); for (let y = 0, i = 0; y < 10; y += .34, i++) { k.line([[-11, y], [11, y]], '#454e78', .03); for (let x = -11 + (i % 2) * .42; x < 11; x += .84) k.line([[x, y], [x, y + .34]], '#454e78', .025); if (i % 3 === 0) k.flat(-10 + (i * 3.7 % 18), y + .02, .8, .3, '#5f6a98'); } k.flat(-11, 0, 22, .62, '#3c4266'); k.line([[-11, .62], [11, .62]], '#6d769f', .05); k.rect(X - b - .26, 0, 2 * b + .52, h + .3, F.creme, { edge: .05 }); k.rect(FX - 1.32, 1.72, 2.64, 2.6, F.creme, { edge: .05 }); k.rect(FX - 1.48, 1.56, 2.96, .22, '#d9c49a', { edge: .035 });
    k.g.save(); k.g.globalCompositeOperation = 'destination-out'; k.g.fillRect(X - b, 0, 2 * b, h); k.g.fillRect(FX - 1.1, 1.94, 2.2, 2.16); k.g.restore(); k.rect(X + b + .5, 2.5, .62, .56, F.creme, { edge: .03 }); k.text('7', X + b + .81, 2.61, .38, '#24408e'); k.dot(X + b + .8, 1.95, .11, F.gold); k.dot(X + b + .8, 1.95, .045, '#fff6d0'); }, { px: 84, cast: false }), 0, 0, Z);
  // the window: warm as long as somebody is awake
  const f = gruppe(G, FX, 1.9, Z - .06), scheibe = (c, o) => put(f, card(2.4, 2.3, k => { k.flat(-1.15, 0, 2.3, 2.25, c); if (o.hell) { k.dot(.1, 1.2, 1, '#ffe7a6'); k.kurve([[.42, .1], [.78, .1], [.72, .5], [.48, .5]], '#b7572f', { edge: .02 }); k.kurve([[.36, .5], [.86, .5], [.94, .95], [.6, 1.15], [.3, .9]], '#5f9a45', { edge: .02 }); } for (const s of [-1, 1]) { k.kurve([[s * 1.16, 0], [s * .74, 0], [s * .5, 1], [s * .1, 2.3], [s * 1.16, 2.3]], o.hell ? '#e98f4a' : '#2f3760', { edge: .025 }); k.line([[s * .95, .1], [s * .8, 2.2]], o.hell ? '#c9702e' : '#262d50', .03); } }, { cast: false, ...o }), 0, 0, 0);
  Q.hell = scheibe('#ffcf74', { glow: '#ffd98a', glowI: .85, hell: true }); Q.dunkel = scheibe('#1d2544', {}); put(G, card(2.5, 2.4, k => { k.line([[0, 0], [0, 2.3]], F.creme, .1); k.line([[-1.12, 1.35], [1.12, 1.35]], F.creme, .09); }, { cast: false }), FX, 1.9, Z + .02);
  // hall behind the door
  Q.flur = put(G, card(6.8, 4.8, k => { k.flat(-3.4, 0, 6.8, 4.8, '#f0b765'); for (let x = -3.4; x < 3.4; x += .34) k.flat(x, 0, .17, 4.8, '#e8ab57'); k.flat(-3.4, 0, 6.8, 1.1, '#c98a4c'); k.line([[-3.4, 1.1], [3.4, 1.1]], '#a86c34', .06); k.rect(-1.1, 2.75, 1, .12, '#7d4629', { edge: .025 }); k.kurve([[-.95, 1.55], [-.5, 1.55], [-.55, 2.4], [-.72, 2.72], [-.9, 2.4]], '#2f7f86'); k.kurve([[-.42, 1.75], [-.08, 1.75], [-.14, 2.45], [-.25, 2.72], [-.36, 2.45]], F.rot); k.rect(.35, 2.2, .75, .9, F.creme, { edge: .04 }); k.kurve([[.5, 2.3], [.95, 2.3], [.9, 2.7], [.72, 2.9], [.54, 2.7]], '#7fb0a0', { edge: .02 }); }, { glow: '#ffd27a', glowI: .6, cast: false }), X, 0, -1.75);
  // the leaf, hinged on the right
  Q.blatt = gruppe(G, X + b, 0, Z - .05); put(Q.blatt, card(4 * b, h, k => { const L = -2 * b; k.rect(L + .02, .03, 2 * b - .04, h - .06, '#2f6b57', { edge: .045 }); k.rect(L + .3, .35, 2 * b - .6, 1.2, '#275a49', { edge: .03 }); k.rect(L + .3, 1.95, 2 * b - .6, .95, '#275a49', { edge: .03 }); k.rect(L + .75, 2.25, 2 * b - 1.5, .24, F.gold, { edge: .025 }); k.line([[L + .82, 2.33], [-.82, 2.33]], '#6b430c', .035); k.kurve([[L + .5, 3.15], [L + .5, 3.75], [L + b, 4.05], [-.5, 3.75], [-.5, 3.15]], '#33406b', { edge: .03 }); k.dot(L + .2, 1.75, .09, F.gold); k.dot(L + .18, 1.77, .03, '#fff6d0'); }), 0, 0, 0);
  // lamp above the door, steps, mat, flowerpot, night in front of it
  put(G, card(1.1, .9, k => { k.kurve([[-.36, .3], [.36, .3], [.2, .66], [-.2, .66]], '#2c2a40'); k.kurve([[-.2, .12], [.2, .12], [.22, .32], [-.22, .32]], '#ffe9a6', { edge: 0 }); }, { glow: '#ffdf9a', glowI: .7 }), X, h + .32, Z + .12);
  const boden = card(22, 9, k => { for (let i = 0; i < 22; i++) for (let j = 0; j < 9; j++) k.flat(i - 11, j, 1.01, 1.01, (i + j) % 2 ? '#4a5172' : '#424867'); for (let i = 0; i < 22; i++) k.line([[i - 11, 0], [i - 11, 9]], 'rgba(0,0,0,.25)', .02); for (let j = 0; j < 9; j++) k.line([[-11, j], [11, j]], 'rgba(0,0,0,.25)', .02); }, { px: 60, solid: true, cast: false }); boden.rotation.x = -Math.PI / 2; put(G, boden, 0, 0, 8.5); const vorn = put(G, boden.clone(), 0, 0, 17.5); vorn.scale.x = -1; const drin = put(G, card(5, 1.4, k => k.flat(-2.5, 0, 5, 1.4, '#b5753c'), { solid: true, cast: false, glow: '#ffd27a', glowI: .3 }), X, .01, Z + .05); drin.rotation.x = -Math.PI / 2;
  amBoden(G, 2.7, 1.3, k => { k.cut([[-1.2, .1], [1.2, .1], [1.2, 1.2], [-1.2, 1.2]], '#8a5a34', { edge: .05 }); k.cut([[-1.04, .24], [1.04, .24], [1.04, 1.06], [-1.04, 1.06]], '#a5713f', { edge: 0 }); }, X, .55, .014);
  put(G, card(1.5, 2.2, k => { k.kurve([[-.34, .05], [.34, .05], [.44, .66], [-.44, .66]], '#b7572f'); for (const [x, y] of [[-.35, 1.1], [.35, 1.15], [0, 1.45], [-.2, .9], [.22, .85]]) k.ell(x, y, .34, .3, '#3c6a4c', { n: 9, edge: .03 }); k.dot(-.2, 1.3, .07, F.rot); k.dot(.3, 1.05, .07, F.rot); k.dot(.05, 1.6, .07, F.rot); }), X - b - 1, 0, .1);
  // what the hall throws on the ground when the door is open; and the plate in it
  Q.schein = schein(4.6, 3.6, k => { const g = k.g, l = g.createLinearGradient(0, 3.6, 0, 0); l.addColorStop(0, 'rgba(255,205,120,.85)'); l.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(-1.25, 3.6); g.lineTo(1.25, 3.6); g.lineTo(2.1, 0); g.lineTo(-2.1, 0); g.fill(); }); Q.schein.rotation.x = -Math.PI / 2; put(G, Q.schein, X, .03, Z + 3.6);
  Q.teller = put(G, tellerKarte(), X - .05, .04, 1); Q.teller.scale.setScalar(1.25); Q.teller.material.emissiveIntensity = .4; Q.teller.visible = false; Q.auf = 0;
}
const fenster = an => { Q.hell.visible = an; Q.dunkel.visible = !an; const l = B.st.ort().licht; l.kalt = an ? ['#ffce8a', 10, FX, 3.2, 2] : ['#8fa8e8', 8, -3.6, 4.6, 3.4]; }, stell = p => { Q.auf = p; Q.blatt.rotation.y = -1.45 * p; Q.blatt.visible = true; Q.schein.visible = p > .3; Q.flur.visible = p > .02; B.st.ort().licht.warm[1] = 7 + 9 * p; };
const klappe = async (auf, zack) => { const a = Q.auf, z = auf ? 1 : 0; if (zack || a === z) return stell(z); if (auf) fx.tuer(); if (await lauf(auf ? 7 : 5, p => stell(a + (z - a) * weich(p))) && !auf) { fx.klatsch(); fx.riegel(.5); } };
/* an: the door is closed, the window is warm. offen: the door opens, nobody and nothing on the mat. dunkel: it falls shut, then the window goes dark. wach: the window is lit again. auf: the door opens, and there stands the plate. tellerweg: he has it */
export async function daheim(z, zack) {
  const neu = !G; bau(); const alt = G; if (neu) { fenster(true); stell(0); }
  if (z === 'an') { fenster(true); stell(0); } else if (z === 'offen') return klappe(true, zack); else if (z === 'dunkel') { if (zack) { stell(0); return fenster(false); } await klappe(false, zack); if (!zack) await warte(.7); if (G !== alt) return; if (!zack) fx.klack(-.4); fenster(false); }
  else if (z === 'wach') { stell(0); fenster(true); if (!zack) fx.klack(-.4); } else if (z === 'auf') { fenster(true); Q.teller.visible = true; return klappe(true, zack); } else if (z === 'tellerweg') { Q.teller.visible = false; stell(1); }
}
/* where the voices come from while both are inside */
export const fensterPunkt = () => B.punkt(FX, 3, Z);

/* The hero from behind, as tall as the figure (times its size on the stage): grey-white overall, unruly hair, a plate in front of him that looks out on one side. And the label, crooked, with a strip of tape. Origin at his feet */
export function rueckenKarte(text = TEXT.dritte) {
  reseed(15); const g = gruppe({ add() { } }), KI = '#dfe6ea', D = '#a9b6bf';
  g.teller = put(g, tellerKarte(), .82, 1.02, -.1);
  put(g, card(1.6, 1.1, k => { k.cut([[-.36, .16], [-.05, .16], [-.03, 1], [-.4, 1]], '#2b3f6b'); k.cut([[.05, .16], [.36, .16], [.4, 1], [.03, 1]], '#2b3f6b'); k.kurve([[-.44, .05], [-.06, .05], [-.06, .28], [-.4, .28]], F.creme); k.kurve([[.06, .05], [.44, .05], [.4, .28], [.06, .28]], F.creme); }), 0, 0, -.02);
  for (const s of [-1, 1]) put(g, card(1.4, 1.6, k => { k.kurve([[s * .02, 1.4], [s * .3, 1.42], [s * .46, .9], [s * .5, .52], [s * .2, .4], [s * .12, .8]], KI); k.kurve([[s * .2, .36], [s * .52, .4], [s * .42, .72], [s * .16, .66]], '#cfd9de', { edge: .03 }); }), s * .42, .5, -.03); // bent at the elbows: he holds something
  put(g, card(1.9, 2.2, k => { k.kurve([[-.7, .06], [.7, .06], [.64, .9], [.62, 1.48], [.26, 1.74], [-.26, 1.74], [-.62, 1.48], [-.64, .9]], KI); k.line([[0, .12], [0, .62]], D, .035); k.rect(-.5, .5, 1, .13, '#cfd9de', { edge: .025 }); for (const x of [-.42, .42]) k.dot(x, .565, .035, '#5c6a75'); k.line([[-.5, 1.4], [0, 1.5], [.5, 1.4]], D, .025); k.kurve([[-.3, 1.62], [.3, 1.62], [.26, 1.8], [-.26, 1.8]], F.rot, { edge: .025 }); }, { px: 240 }), 0, .24, .02);
  put(g, card(1.9, 2.4, k => { k.ell(-.58, .7, .13, .18, F.haut2); k.ell(.58, .7, .13, .18, F.haut2); k.kurve([[-.3, -.0], [.3, 0], [.34, .4], [-.34, .4]], F.haut2, { edge: .03 }); k.cut([[-.36, .16], [-.5, .3], [-.66, .7], [-.7, 1.2], [-.52, 1.5], [-.6, 1.76], [-.3, 1.68], [-.2, 1.96], [0, 1.72], [.2, 1.98], [.3, 1.7], [.58, 1.78], [.52, 1.5], [.71, 1.16], [.66, .68], [.5, .3], [.38, .18], [.24, .3], [.1, .14], [-.06, .3], [-.22, .14]], F.haar); for (const [a, c] of [[[-.4, 1.4], [-.3, .5]], [[-.12, 1.6], [-.08, .55]], [[.18, 1.6], [.16, .5]], [[.44, 1.4], [.36, .55]]]) k.line([a, c], '#4a3040', .03); k.line([[-.06, 1.12], [.1, 1.24], [.2, 1.08]], '#4a3040', .025); }, { px: 220 }), 0, 1.76, .05);
  const e = g.etikett = gruppe(g, .03, 1.32, .06); put(e, etikettKarte(text, 1.16), 0, 0, 0); put(e, card(.5, .3, k => k.rect(-.2, .05, .4, .15, 'rgba(240,222,150,.9)', { edge: 0 }), { cast: false }), .1, .17, .012).rotation.z = -.12; e.rotation.z = .11; return g;
}
export const SCHUSS_A = { daheim: [.55, 3, 13.4, .55, 2.95, 0], ruecken: [X, 2.35, 4.6, X, 2.02, .5] };
export const zustand = () => (G ? { fenster: +Q.hell.visible, tuer: Q.auf, teller: +Q.teller.visible } : {});
