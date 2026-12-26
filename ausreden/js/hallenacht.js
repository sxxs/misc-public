// Episode 10: what changes in the hall at night: the bed, the clock, the glass, the rope, the lamp, the sign on the empty plinth. The set is nachtort.js, the bed rollbett.js; the figures belong to regie10.js.
// halle10() puts everything back to the beginning of the night. zack comes last: final state at once, without a sound.
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import { PLATZ10 } from './nachtort.js';
import { rollbett, strick, KNOTEN } from './rollbett.js';
import * as M from './moebel.js';
import { staub } from './federn.js';
import { schein } from './dachort.js';
import { fx } from './ton.js';
import { warte, pausiert } from './uhr.js';

export { PLATZ10 };
const TAKT = 1 / 12, weich = p => p * p * (3 - 2 * p), o = () => B.st.ort(), da = () => !!(G && o()?.hallenacht); let G = null, Q = {}, n = 0;
const lauf = async (k, g) => { const alt = Q; for (let i = 1; i <= k; i++) { g(i / k, i); await warte(TAKT); if (Q !== alt) return false; } return true; };
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } Q = {}; });

/* the hall with the room in it. If the script says only @ort halle abend, the set is changed here; whoever stands there needs an entrance afterwards, as with every change of place */
export function halle10() {
  if (!o()?.hallenacht) B.setzOrt('halle', 'mitbett'); if (G) return; const r = o(); G = gruppe(B.szene()); Q = { tick: 0, schwung: .5, pendelt: 0 };
  const b = Q.bett = rollbett(); b.g.position.z = PLATZ10.bett[1]; b.setzX(PLATZ10.bett[0]); G.add(b.g); r.seil.visible = true; r.schild.rotation.z = -.05; r.lampe.an(true); r.lampe.schirm.rotation.z = 0; r.berg.hoehe(1); r.berg.g.scale.y = 1; r.pendel.rotation.z = 0;
}
/* the shots of this file. Everything else about cuts and flights: einstellung10 in regie10.js */
export const SCHUSS_A = { halle10: [-.2, 3.1, 15.4, -.2, 2.9, 0], bett10: [3.5, 2.75, 8.4, 3.5, 2.42, -1], berg10: [-3.6, 2.8, 9.6, -3.6, 2.5, -.5], sockel10: [-5.75, 2.35, 5.2, -5.75, 1.95, -.5], dino10: [-.3, 3, 10.8, -.3, 2.75, -1] };
export const bett = () => Q.bett;

/* ---------- the alarm clock ---------- */
/* p: how loud and how wide, 1 to 0. At 0 the pendulum stays where it is, slanting. undefined: nothing ticks, it hangs straight */
export function tickt(p = 1) { if (!da()) return; if (p <= 0) { Q.tick = 0; Q.steht = true; o().pendel.rotation.z = .42; return; } Q.steht = false; Q.tick = p; }
B.schritte.add(() => {
  if (!da() || pausiert()) return; n++; const r = o(); if (Q.tick) { const s = Math.cos(n * Math.PI / 6); r.pendel.rotation.z = s * (.18 + .3 * Q.tick); if (n % 6 === 0) fx.ticken(n % 12 === 0, .1 + .5 * Q.tick); }
  if (Q.pendelt > .004) { Q.pendelt *= .955; r.schild.rotation.z = -.05 + Math.sin(n * .52) * Q.pendelt; }
  if (Q.zittert) seilZu(Math.sin(n * 2.4) * .02);
});
/* ---------- the sign of the statue ---------- */
export function schildPendelt(zack) { if (!da() || zack) return; Q.pendelt = .3; fx.klack(-.7); staub(PLATZ10.sockel[0] - .5, 1.4, PLATZ10.sockel[1] + .25, 3, .5, .3); }
export const sockelPunkt = () => [PLATZ10.sockel[0], 2.6, PLATZ10.sockel[1]];

/* ---------- glass of water ---------- */
/* stand: 1 full to 0 empty. Origin at its foot; also for the hand of the hero: glasKarte() has glas.stand(p) */
export function glasKarte() {
  const g = gruppe({ add() { } }), W = put(g, card(.5, .75, k => { k.kurve([[-.12, .06], [.12, .06], [.165, .62], [-.165, .62]], '#7cc4ea', { edge: 0 }); k.line([[-.14, .6], [.14, .6]], '#e4f6ff', .035); }, { px: 260, glow: '#9fd8ff', glowI: .3, cast: false }), 0, 0, 0);
  put(g, card(.6, .85, k => { const G = k.g; for (const [c, w] of [['#7d8fb4', .06], ['#f2fbff', .032]]) { G.strokeStyle = c; G.lineWidth = w; G.lineJoin = 'round'; G.beginPath(); G.moveTo(-.19, .76); G.lineTo(-.14, .05); G.lineTo(.14, .05); G.lineTo(.19, .76); G.stroke(); G.beginPath(); G.ellipse(0, .76, .19, .035, 0, 0, 7); G.stroke(); } k.line([[-.1, .2], [-.12, .55]], '#ffffff', .03); }, { px: 260, glow: '#ffffff', glowI: .3, cast: false }), 0, 0, .01);
  g.stand = p => { W.visible = p > .03; W.scale.y = Math.max(.05, p); }; return g;
}
/* voll, leer, weg: what stands beside the lamp */
export function glas(z) { if (!da()) return; Q.glas ??= put(G, glasKarte(), ...PLATZ10.glas.slice(0, 1), PLATZ10.glas[1] - .14, PLATZ10.glas[2] + .06); Q.glas.visible = z !== 'weg'; Q.glas.stand(z === 'voll' ? 1 : 0); Q.glasIst = z; }
export const glasPunkt = () => [PLATZ10.glas[0], PLATZ10.glas[1] + .2, PLATZ10.glas[2]];

/* ---------- red rope ---------- */
const seilZu = (y = 0) => { const [x, h, z] = Q.bett.punkt(KNOTEN); Q.strick.zieh(x - .1, h + y, z, -9.2, .62, -.3); };
/* pfosten: between its two posts, as in every museum. bett: gone from there, tied to the footboard with a large bow, tight to the left and out */
export function kordel(z, zack) {
  if (!da()) return; const an = z === 'bett'; o().seil.visible = !an; Q.bett.knoten(an); Q.kordel = z; if (!an) { if (Q.strick) Q.strick.visible = false; Q.zittert = false; Q.bett.beiFahrt = null; return; }
  Q.strick ??= strick(G, .1); Q.strick.visible = true; Q.bett.beiFahrt = () => seilZu(); seilZu(); if (!zack) fx.spannt(-.2);
}
/* it trembles: somebody pulls */
export const zittert = an => { if (!da() || !Q.strick) return; Q.zittert = !!an; if (!an) seilZu(); };
/* the cord between its posts swings once and catches the light: somebody is looking at it */
export async function seilSchwingt() { if (!da()) return; const s = o().seil, g = s.material.emissiveIntensity, q = Q; for (const [y, l] of [[.8, .9], [1.25, 1.1], [.82, 1.1], [1.14, .9], [.94, .6], [1, .3]]) { s.scale.y = y; s.position.y = 1.36 * (1 - y); s.material.emissiveIntensity = l; await warte(TAKT * 1.2); if (Q !== q) return; } s.material.emissiveIntensity = g; }
/* the plinth in the background stands empty, its sign is still there, and the rope hangs on the bed. The figure DINO itself belongs to regie10.js */
export function dinosockel(leer, zack) { if (!da()) return; kordel(leer ? 'bett' : 'pfosten', zack ?? true); const r = o(); r.schleier.visible = !leer; Q.leer = !!leer; if (leer && !Q.spuren) { Q.spuren = gruppe(r.podest); for (const [x, tritt] of [[-.75], [.45], [.75, 1.75], [-.75, 2.45], [-2.3, 1.85]]) { const m = put(Q.spuren, card(1, .8, k => { for (const a of [-.5, 0, .5]) { k.g.save(); k.g.translate(0, .14); k.g.rotate(-a); k.kurve([[-.08, 0], [.08, 0], [.07, .34], [0, .52], [-.07, .34]], '#d8e0f2', { edge: .015 }); k.g.restore(); } k.ell(0, .17, .16, .13, '#d8e0f2', { edge: .015 }); }, { px: 120, cast: false, glow: '#ffffff', glowI: tritt ? .35 : .15 }), x, .56, -.55); m.rotation.x = -Math.PI / 2; m.position.z = -.25; if (tritt) { m.position.set(x, .03, tritt); m.rotation.z = 1.35; m.scale.setScalar(1.25); } } /* two on the empty place, three on the floor: away, to the left */ } if (leer && !Q.mond) { const M = Q.mond = gruppe(r.podest); put(M, schein(6, 6, k => { const l = k.g.createLinearGradient(0, 6, 0, 0); l.addColorStop(0, 'rgba(190,215,255,.34)'); l.addColorStop(1, 'rgba(190,215,255,.1)'); k.g.fillStyle = l; k.g.beginPath(); k.g.moveTo(-1.95, 5.6); k.g.lineTo(-.4, 5.6); k.g.lineTo(1.75, .05); k.g.lineTo(-1.6, .05); k.g.fill(); }), 0, .5, -.9); const f = put(M, schein(5, 2, k => { k.g.save(); k.g.translate(0, 1); k.g.scale(1, .34); const l = k.g.createRadialGradient(0, 0, .2, 0, 0, 2.1); l.addColorStop(0, 'rgba(205,225,255,.75)'); l.addColorStop(.7, 'rgba(195,218,255,.45)'); l.addColorStop(1, 'rgba(190,215,255,0)'); k.g.fillStyle = l; k.g.fillRect(-2.4, -3, 4.8, 6); k.g.restore(); }), 0, .575, .45); f.rotation.x = -Math.PI / 2; } /* moonlight on the empty place */ for (const m of [Q.spuren, Q.mond]) if (m) m.visible = !!leer; }

/* ---------- the mountain ---------- */
/* somebody has sunk into it: a hollow, and one jumper lies over him like a blanket. Where he sits: DELLE */
export const DELLE = { x: PLATZ10.berg[0] + .1, z: PLATZ10.berg[1] + .75 };
export async function bergDelle(an, zack) {
  if (!da()) return; const b = o().berg, T1 = [[11, .55, -.5, -.6], [12, -.5, -.55, .5], [10, -.35, -.25, .35], [9, -.25, -.45, .2], [8, .3, -.3, -.3]]; if (!an) { b.stell(); b.g.scale.y = 1; if (Q.pulli) Q.pulli.visible = false; Q.delle = false; return; } Q.delle = true;
  const zu = p => { b.stell(); for (const [i, x, y, w] of T1) { const m = b.teil(i); m.position.x += x * p; m.position.y += y * p; m.rotation.z += w * p; } }; Q.pulli ??= put(G, M.pulliKarte(1, 'breit'), 0, 0, DELLE.z + .62); const j = Q.pulli, liegt = [DELLE.x + .1, 1.28, 0]; const setz = p => { const e = weich(p); j.position.x = DELLE.x - .5 + (liegt[0] - DELLE.x + .5) * e; j.position.y = 2.7 + (liegt[1] - 2.7) * p * p; j.rotation.z = .9 * (1 - e) + .06; j.scale.set(1.12, .7 + .22 * (1 - p), 1); };
  j.visible = !!zack; if (zack) { zu(1); return setz(1); } fx.pfumpf(.7); b.g.scale.y = .9; if (!await lauf(5, p => { zu(weich(p)); b.g.scale.y = .9 + .1 * p; })) return; const alt = Q; await warte(.25); if (Q !== alt) return; j.visible = true; fx.wolle(.9, -.5); await lauf(8, setz);
}

/* ---------- the lamp of the bed ---------- */
export function lampe(an, zack) { if (!da()) return; const r = o(); r.lampe.an(an); B.st.warmZ = an ? 1 : .12; if (!zack) fx.klack(.7); }
B.raeumer.add(() => { B.st.warmZ = 1; });
export const zustand = () => { if (!da()) return {}; const b = Q.bett, r = o(); return { bett: b.stand, x: b.g.position.x.toFixed(2), fuesse: +b.fuss.visible, kissen: +b.kissen2.visible, tickt: Q.steht ? 'steht' : Q.tick, glas: Q.glasIst ?? '', kordel: Q.kordel ?? 'pfosten', leer: +!!Q.leer, delle: +!!Q.delle, lampe: +r.lampe.hell.visible }; };
