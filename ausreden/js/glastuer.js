// Episode 10: the glass door of the museum at night, its key, bell and intercom, the red rope on the ground, and far away through the glass a bed. The set is eingangNacht in nachtort.js; the figures belong to regie10.js.
// zack comes last: final state at once, without a sound.
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose, reseed } from './papier.js';
import { amBoden, schein } from './dachort.js';
import { TOR, TORBREIT, TORWINKEL, nachtlampe } from './nachtort.js';
import { rollbett, strick, KNOTEN } from './rollbett.js';
import { fx } from './ton.js';
import { warte, pausiert } from './uhr.js';

const TAKT = 1 / 12, weich = p => p * p * (3 - 2 * p), o = () => B.st.ort(); let G = null, Q = {}, n = 0; const da = () => !!o()?.eingangnacht;
const lauf = async (k, g) => { const alt = Q; for (let i = 1; i <= k; i++) { g(i / k, i); await warte(TAKT); if (Q !== alt) return false; } return true; };
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } Q = {}; });
/* turn of the leaf */
const WINKEL = { zu: TORWINKEL, spalt: TORWINKEL + .24, weit: .03 }, W = TORBREIT - .16, H = TOR.h - .08, GRIFF = 2.02, SCHLOSS = 2.05;
/* z of the bed when it rolls through the door; HALT: where it stops in the light */
export const BETTZ = -.6, HALT = 3.75;
const [NX, NZ] = TOR.N;

function bau() {
  if (G || !da()) return; reseed(1013); G = gruppe(B.szene()); const b = Q.blatt = gruppe(G, TOR.H[0], 0, TOR.H[1]), R = '#2f7a64', R2 = '#25614f';
  put(b, card(2 * W, H + .1, k => { k.rect(.03, .04, W - .05, H - .02, R, { edge: .05 }); k.rect(.2, .2, W - .4, .62, R2, { edge: .03 }); const g = k.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(.24, 1.06, W - .48, H - 1.36); g.restore(); k.g.strokeStyle = '#8fd0b8'; k.g.lineWidth = .04; k.g.strokeRect(.24, 1.06, W - .48, H - 1.36); }, { px: 110, glow: '#ffffff', glowI: .1 }), 0, 0, 0);
  // glass: a breath of blue and two broad diagonal lights
  const s = put(b, schein(2 * W, H + .1, k => { const g = k.g; g.save(); g.beginPath(); g.rect(.24, 1.06, W - .48, H - 1.36); g.clip(); g.fillStyle = 'rgba(130,175,235,.2)'; g.fillRect(0, 0, W, H); for (const [x, w, a] of [[.35, .5, .42], [1.05, .2, .32], [2.1, .75, .26]]) { g.fillStyle = `rgba(220,238,255,${a})`; g.beginPath(); g.moveTo(x, .9); g.lineTo(x + w, .9); g.lineTo(x + w + 1.1, H); g.lineTo(x + 1.1, H); g.fill(); } g.restore(); }), 0, 0, .01); s.material.map.generateMipmaps = false;
  /* handle and key always turn their broad side to us */
  const gr = Q.griff = gruppe(b, GRIFF, SCHLOSS, 0); put(gr, card(1.2, .8, k => { k.kurve([[-.02, .06], [.22, .06], [.22, .74], [-.02, .74]], '#c98a1e', { edge: .03 }); k.kurve([[.16, .36], [.16, .54], [-.36, .56], [-.5, .46], [-.5, .34], [-.36, .36]], '#ffd057', { edge: .04 }); k.line([[-.4, .5], [.04, .49]], '#fff6d0', .03); k.dot(.1, .2, .045, '#5a3a10'); }, { px: 240, glow: '#ffffff', glowI: .2 }), 0, -.42, .06);
  const sl = Q.schluessel = gruppe(b, W - .1, SCHLOSS - .1, 0); const kopf = sl.kopf = gruppe(sl, .27, 0, .1); put(kopf, card(1, .7, k => { k.rect(-.32, .3, .46, .1, '#d99a1c', { edge: .03 }); k.g.strokeStyle = '#7d5a35'; k.g.lineWidth = .15; k.g.beginPath(); k.g.arc(.27, .35, .15, 0, 7); k.g.stroke(); k.g.strokeStyle = '#ffd057'; k.g.lineWidth = .1; k.g.stroke(); }, { px: 260, glow: '#ffffff', glowI: .28 }), 0, -.35, 0);
  sl.anhaenger = gruppe(kopf, .29, -.13, .02); put(sl.anhaenger, card(.6, .7, k => { k.line([[0, .68], [0, .46]], '#c9a062', .03); k.kurve([[-.17, .06], [.17, .06], [.18, .4], [0, .5], [-.18, .4]], '#e0283c', { edge: .035 }); k.dot(0, .4, .03, '#5e1320'); k.dot(0, .22, .075, '#ffd057'); }, { px: 260, glow: '#ffffff', glowI: .25 }), 0, -.68, 0); sl.visible = false;
  /* on the front post: the intercom above the heads, the bell where a hand is */
  const a = Q.anlage = gruppe(G, NX, 3.42, NZ + .05); put(a, card(.9, 1.1, k => { k.kurve([[-.33, .05], [.33, .05], [.34, .5], [.33, .98], [-.33, .98], [-.34, .5]], '#c3cad6'); k.rect(-.24, .16, .48, .5, '#39435f', { edge: .02 }); for (let y = .22; y < .62; y += .085) k.line([[-.18, y], [.18, y]], '#8d9ab8', .03); k.dot(0, .81, .085, '#39435f'); }, { px: 220, glow: '#ffffff', glowI: .12 }));
  Q.rotlicht = put(a, card(.3, .3, k => k.dot(0, .15, .055, '#7d3a44'), { px: 200, cast: false }), 0, .66, .015); Q.gruen = gruppe(a, 0, 0, .02); put(Q.gruen, card(.3, .3, k => { k.dot(0, .15, .075, '#5dff9a'); k.dot(-.02, .17, .025, '#f0fff4'); }, { px: 200, cast: false, glow: '#5dff9a', glowI: 1.1 }), 0, .66, 0); put(Q.gruen, schein(1.2, 1.2, k => { const l = k.g.createRadialGradient(0, .6, .03, 0, .6, .55); l.addColorStop(0, 'rgba(90,255,160,.8)'); l.addColorStop(1, 'rgba(90,255,160,0)'); k.g.fillStyle = l; k.g.fillRect(-.6, 0, 1.2, 1.2); }), 0, .21, .01);
  Q.wellen = put(Q.gruen, card(1.6, 1.1, k => { k.g.strokeStyle = '#d8ffe6'; k.g.lineWidth = .045; k.g.lineCap = 'round'; for (const s of [-1, 1]) for (const r of [.46, .62]) { k.g.beginPath(); k.g.arc(0, .42, r, s > 0 ? -.42 : Math.PI - .42, s > 0 ? .42 : Math.PI + .42); k.g.stroke(); } }, { px: 160, cast: false, glow: '#d8ffe6', glowI: .6 }), 0, 0, 0); Q.gruen.visible = false;
  Q.klingel = gruppe(G, NX, 2.02, NZ + .05); put(Q.klingel, card(.7, .75, k => { k.kurve([[-.21, .06], [.21, .06], [.22, .34], [.21, .66], [-.21, .66], [-.22, .34]], '#c98a1e', { edge: .035 }); k.ell(0, .28, .13, .13, '#fff4dc', { n: 18, edge: .03 }); k.kurve([[-.09, .47], [.09, .47], [.05, .6], [-.05, .6]], '#5a3a10', { edge: 0 }); k.dot(0, .455, .025, '#5a3a10'); }, { px: 240, glow: '#ffffff', glowI: .2 })); Q.knopf = put(Q.klingel, card(.3, .3, k => k.ell(0, .15, .085, .085, F.rot, { n: 16, edge: .02 }), { px: 240, glow: '#ffffff', glowI: .25 }), 0, .13, .01);
  stell(WINKEL.zu); fern('fern', true);
}
const stell = w => { Q.blatt.rotation.y = w; for (const m of [Q.griff, Q.schluessel]) m.rotation.y = -w; };
/* the shots of this file. Everything else about cuts and flights: einstellung10 in regie10.js */
export const SCHUSS_A = { klinke10: [-1.35, 2.35, 5.9, -1.35, 2.35, .6], bettfern10: [40, 2.4, 9.5, 40, 2.35, 0] };
SCHUSS_A.bettfern10.name = 'bettfern10'; // buehne.js has to know it: always a cut
/* call it at the beginning of every scene in front of or behind the door; everything else does it by itself */
export const eingang10 = () => { if (!da()) B.setzOrt('eingang', 'nacht'); bau(); };

/* ---------- the door ---------- */
let stand = 'zu';
/* zu, spalt, weit: closed with a click, a gap, wide open inside. aufschliessen: the key turns and stays, swinging. zufallen: falls shut, the key goes on swinging inside. ruettelt: somebody pulls, it does not move. summt: hums, then opens by itself */
export async function tuer(z, zack) {
  bau(); if (!G) return; const b = Q.blatt, a = b.rotation.y;
  if (z === 'aufschliessen') { Q.schluessel.visible = true; if (zack) return; const k = Q.schluessel.kopf; for (const s of [0, .3, .8, 1.3, 1.57]) { k.scale.y = Math.max(.25, Math.abs(Math.cos(s * 2))); if (s === .8) fx.schluessel(-.1); await warte(TAKT); if (!G) return; } k.scale.y = 1; Q.schaukel = .55; return; }
  if (z === 'ruettelt') { if (zack) return; fx.ruettelt(-.2); for (let i = 0; i < 9; i++) { stell(WINKEL.zu + (i % 2 ? .012 : 0)); Q.griff.children[0].rotation.z = i % 2 ? .3 : .05; if (i % 3 === 0) Q.schaukel = Math.max(Q.schaukel ?? 0, .22); await warte(TAKT); if (!G) return; } Q.griff.children[0].rotation.z = 0; return stell(WINKEL.zu); }
  if (z === 'summt') { stand = 'weit'; if (zack) return stell(WINKEL.weit); anlage(true); fx.summt(-.2); if (!await lauf(10, (p, i) => stell(WINKEL.zu + (i % 2 ? .01 : -.004)))) return; anlage(false); await lauf(9, p => stell(WINKEL.zu + (WINKEL.weit - WINKEL.zu) * weich(p))); return; }
  const w = WINKEL[z === 'zufallen' ? 'zu' : z] ?? WINKEL.zu; stand = z === 'zufallen' ? 'zu' : z; if (zack || Math.abs(w - a) < .01) return stell(w); const schnell = z === 'zufallen'; if (z !== 'zu' && !schnell) fx.riegel(-.2);
  if (!await lauf(schnell ? 4 : 6, p => stell(a + (w - a) * (w === WINKEL.zu ? p * p : weich(p))))) return; if (w === WINKEL.zu) { stell(w - .015); fx.klatsch(); fx.riegel(-.2); Q.schaukel = .6; await warte(TAKT); if (G) stell(w); }
}
/* the lamp on the intercom: green as long as it speaks */
export function anlage(an) { bau(); if (Q.gruen) Q.gruen.visible = !!an; }
export async function klingelt(zack) { bau(); if (!G || zack) return; for (const s of [.8, .7, .8, 1]) { Q.knopf.scale.setScalar(s); Q.knopf.position.y = .13 + .15 * (1 - s); await warte(TAKT * 1.5); if (!G) return; } }
/* on the screen, for a speech bubble */
export const anlagePunkt = () => B.punkt(NX, 3.98, NZ + .1);
/* on the stage, for hands and noses */
export const klingelPunkt = () => [NX, 2.3, NZ + .1], klinkePunkt = () => [TOR.H[0] + GRIFF * Math.cos(WINKEL.zu) - .3, SCHLOSS, TOR.H[1] - GRIFF * Math.sin(WINKEL.zu)], scheibePunkt = (h = 2.7) => [-.98, h, -.4], schluesselPunkt = () => [NX + .35, SCHLOSS, NZ - .2];
export const versteckt = an => { if (G) G.visible = !an; };

/* ---------- far away, through the glass ---------- */
/* fern: a lamp, a bed, under the blanket a hill. regt: the hill turns over in three steps, the bed swings, the lamp too. Twice there: tiny in the arch, and as a picture of its own for the shot bettfern10 (40 units to the right) */
const NAH = 40;
function klein() { // in the arch
  const g = gruppe(G, o().durchblick, .42, -2.93); g.scale.setScalar(.9); put(g, card(2.3, .8, k => { const D = '#8f5a2c'; k.rect(-.86, .03, .07, .42, D, { edge: .02 }); k.rect(.8, .03, .07, .62, D, { edge: .02 }); k.rect(-.82, .16, 1.66, .13, '#b9793f', { edge: .02 }); k.kurve([[.42, .28], [.78, .28], [.76, .46], [.44, .46]], '#f7f3ea', { edge: .015 }); }, { px: 220, cast: false, glow: '#ffffff', glowI: .3 })); const h = g.huegel = put(g, card(1.9, .9, k => k.kurve([[-.8, .16], [.6, .14], [.74, .34], [.5, .56], [.2, .5], [-.02, .6], [-.12, .78], [-.22, .56], [-.6, .46], [-.82, .4]], '#2f8d92', { edge: .025 }), { px: 220, cast: false, glow: '#ffffff', glowI: .25 }), 0, .02, .01); h.name = 'h';
  const l = g.lampe = nachtlampe(1.6); l.scale.setScalar(.42); put(g, l, 1.12, .3, .0); put(g, card(.5, .4, k => k.rect(-.17, .02, .34, .3, '#8f5a2c', { edge: .02 }), { px: 200, cast: false }), 1.12, 0, -.005); return g;
}
function gross() {
  const g = gruppe(G, NAH, 0, 0); put(g, card(24, 12, k => { k.flat(-12, 0, 24, 12, '#1a2148'); const l = k.g.createRadialGradient(2.7, 5, .3, 2.7, 5, 6); l.addColorStop(0, '#7a6a5a'); l.addColorStop(.35, '#4a4a68'); l.addColorStop(1, 'rgba(26,33,72,0)'); k.g.fillStyle = l; k.g.fillRect(-12, 0, 24, 12); }, { px: 40, solid: true, cast: false, glow: '#ffffff', glowI: .55 }), 0, -2, -3); const bo = card(24, 9, k => { for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) k.flat(i - 12, j, 1.01, 1.01, (i + j) % 2 ? '#6d6a98' : '#54527f'); }, { px: 40, solid: true, cast: false }); bo.rotation.x = -Math.PI / 2; put(g, bo, 0, 0, 5.8);
  const b = g.bett = rollbett(); b.setzX(.35); b.g.position.z = -.4; b.decke('huegel', true); b.decken.huegel.material.emissiveIntensity = .24; g.add(b.g); const l = g.lampe = nachtlampe(3.2); l.scale.setScalar(1.15); put(g, l, 2.75, 1.24, -.5); put(g, card(1.7, 1.55, k => { for (const q of [-1, 1]) k.rect(q * .56 - .07, .03, .14, 1.1, '#8f5a2c', { edge: .03 }); k.rect(-.62, .66, 1.24, .46, '#b9793f', { edge: .035 }); k.rect(-.74, 1.12, 1.48, .16, '#d79a58', { edge: .04 }); }, { px: 130 }), 2.75, 0, -.52);
  // the left third is dark: whatever looks out at the foot end is not to be seen yet. At the edge the blurred frame of the door
  const d = put(g, card(9, 9, k => { const l = k.g.createLinearGradient(-4.5, 0, 4.5, 0); l.addColorStop(0, '#080b1a'); l.addColorStop(.62, '#080b1a'); l.addColorStop(1, 'rgba(8,11,26,0)'); k.g.fillStyle = l; k.g.fillRect(-4.5, 0, 9, 9); }, { px: 40, cast: false }), -3.38, -1.2, 2.9); d.scale.setScalar(.8); Object.assign(d.material, { transparent: true, alphaTest: 0, alphaToCoverage: false, depthWrite: false }); d.renderOrder = 5;
  const f = put(g, card(3, 9, k => { const l = k.g.createLinearGradient(-1.5, 0, 1.5, 0); for (const [p, c] of [[0, '#1d4a3e'], [.45, '#2a6656'], [.62, '#1d4a3e'], [1, 'rgba(20,50,44,0)']]) l.addColorStop(p, c); k.g.fillStyle = l; k.g.fillRect(-1.5, 0, 3, 9); }, { px: 40, cast: false, glow: '#2a6656', glowI: .25 }), -3.5, -2, 3); Object.assign(f.material, { transparent: true, alphaTest: 0, alphaToCoverage: false, depthWrite: false }); f.renderOrder = 6;
  const gl = put(g, schein(12, 9, k => { for (const [x, w, a] of [[-1.5, 1.1, .1], [.3, .35, .08], [3.2, 1.6, .06]]) { k.g.fillStyle = `rgba(210,232,255,${a})`; k.g.beginPath(); k.g.moveTo(x, 0); k.g.lineTo(x + w, 0); k.g.lineTo(x + w + 3, 9); k.g.lineTo(x + 3, 9); k.g.fill(); } }), 0, -2, 3.2); gl.renderOrder = 7; return g;
}
export async function fern(z, zack) {
  bau(); if (!G) return; Q.klein ??= klein(); Q.klein.visible = !Q.bett && !Q.kordel; if (z === 'regt' || Q.nah) Q.nah ??= gross(); if (z !== 'regt' || zack) return; const { klein: a, nah: b } = Q, h = b.bett.decken.huegel, alt = Q;
  const setz = (sx, sy, r, l, y = 0) => { h.scale.set(sx, sy, 1); h.rotation.z = r; b.bett.wiege.rotation.z = -r * .35; b.bett.wiege.position.y = y; b.lampe.schirm.rotation.z = l; a.huegel.scale.set(sx, sy, 1); a.huegel.rotation.z = r; a.lampe.schirm.rotation.z = l; };
  // it heaves up, topples over, lies there the other way round; everything goes on swinging
  for (const [sx, sy, r, l, y, d] of [[.94, 1.08, .05, .06, 0, 2], [.8, 1.18, .1, -.12, .03, 3], [.4, 1.22, .06, .2, .02, 1], [-.4, 1.2, -.04, .1, 0, 1], [-.9, 1.02, -.08, -.22, -.07, 2], [-1.06, .84, -.02, .2, -.06, 2], [-.98, 1.04, .02, -.16, .03, 2], [-1, 1, 0, .12, -.02, 2], [-1, 1, 0, -.08, 0, 2], [-1, 1, 0, .04, 0, 2]]) { setz(sx, sy, r, l, y); if (sx === -.9) fx.pfumpf?.(.35); await warte(TAKT * d); if (Q !== alt) return; } setz(-1, 1, 0, 0);
}
/* the light belongs to the picture that is seen */
B.beimSchuss.add(name => { if (!da() || !G) return; const l = o().licht; if (name === 'bettfern10') { Q.nah ??= gross(); Q.warm ??= l.warm; l.warm = ['#ffc067', 40, NAH + 2.4, 3.1, 2]; } else if (Q.warm) { l.warm = Q.warm; Q.warm = null; } });

/* ---------- rope and bed ---------- */
/* the bed that comes out of the dark: both are to be laid into it by regie10.js. Bow, rope and carpet hang on it already */
export function bett() { bau(); if (!G) return null; if (!Q.bett) { const b = Q.bett = rollbett(); G.add(b.g); b.g.position.z = BETTZ; b.setzX(11.5); b.decke('zwei', true); b.knoten(true); b.teppich(true); if (Q.klein) Q.klein.visible = false; b.beiFahrt = () => { if (Q.strick?.visible) spann(); if (b.g.position.x < 10) b.schleift(.25); }; } return Q.bett; }
const spann = (y = 0) => { const [x, h, z] = Q.bett.punkt(KNOTEN); if (Q.kordel === 'haengt') Q.strick.zieh(x - .1, h, z, x - .75, .07, .5); else Q.strick.zieh(x - .1, h + y, z, -8.6, .85, -.25); };
/* liegt: on the ground, from the right behind the feet of whoever stands in the door and out through the gap. haengt: the same, and a short end up to the bow of the bed that stands there. spannt: tight from the bow to the left */
export function kordel(z, zack) {
  bau(); if (!G) return; Q.kordel = z; if (Q.klein) Q.klein.visible = false; /* it is on its way already */ Q.liegt ??= amBoden(G, 20, 1.2, k => { const P = [[-9.9, .5], [-7, .62], [-4.6, .5], [-2.4, .66], [-.9, .56], [.6, .5], [2, .62], [3.4, .46], [5, .64], [7, .5], [9.9, .6]]; const G2 = k.g, zug = (c, w) => { G2.strokeStyle = c; G2.lineWidth = w; G2.lineCap = 'round'; G2.beginPath(); G2.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) G2.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); G2.lineTo(...P.at(-1)); G2.stroke(); }; zug('rgba(10,8,40,.45)', .44); zug('#5e1320', .34); zug('#e0283c', .24); zug('rgba(255,170,160,.5)', .05); }, 1.4, .02, .035, { px: 90, glow: '#e0283c', glowI: .3 });
  if (z === 'spannt' && Q.bett) { Q.strick ??= strick(G, .11); Q.strick.visible = true; Q.liegt.visible = false; spann(); if (!zack) fx.spannt(-.2); } else if (z === 'haengt' && Q.bett) { Q.strick ??= strick(G, .11); Q.strick.visible = Q.liegt.visible = true; spann(); } else { Q.liegt.visible = true; if (Q.strick) Q.strick.visible = false; }
}
export const zittert = an => { Q.zittert = !!an; if (!an) { if (Q.liegt) Q.liegt.position.x = 1.4; if (Q.strick?.visible) spann(); } };

B.schritte.add(() => {
  if (!G || pausiert()) return; n++; const s = Q.schluessel; if (Q.schaukel > .01) { Q.schaukel *= .965; s.anhaenger.rotation.z = Math.sin(n * .62) * Q.schaukel; } else s.anhaenger.rotation.z = 0; if (Q.gruen.visible) { Q.wellen.visible = n % 6 < 4; Q.wellen.scale.setScalar(n % 6 < 2 ? .9 : 1); }
  if (Q.zittert) { if (Q.strick?.visible) spann(Math.sin(n * 2.3) * .022); else if (Q.liegt) Q.liegt.position.x = 1.4 - (n % 14 < 3 ? .06 : 0); }
});
export const zustand = () => (G ? { tuer: stand, schluessel: +Q.schluessel.visible, anlage: +Q.gruen.visible, kordel: Q.kordel ?? '', bett: Q.bett ? Q.bett.g.position.x.toFixed(1) + Q.bett.stand : '', nah: +!!Q.nah } : {});
