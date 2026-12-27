// Episode 10: the stage commands of the script and what the figures do. The things: rollbett.js (the bed on castors), hallenacht.js, glastuer.js, fahrt.js; what the figures wear and carry: figuren10.js.
// Each command gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js. A command that is missing here is the one of folge.js.
import * as T from 'three';
import * as B from './buehne.js';
import { put, gruppe, dispose } from './papier.js';
import * as R from './regie.js';
import * as D from './druckfehler.js';
import * as Gt from './glastuer.js';
import * as Ha from './hallenacht.js';
import * as Fa from './fahrt.js';
import * as K from './figuren10.js';
import { jahreskarte as karteBild } from './figuren9.js';
import { sockeKarte } from './moebel.js';
import { klemmbrettKarte } from './dach.js';
import { staub } from './federn.js';
import { fx, an as an10 } from './ton.js';
import { warte, jetzt, pausiert } from './uhr.js';
import { LAUNE } from './figuren.js';
import { laufend } from './folge.js';

const TAKT = 1 / 12, P = Ha.PLATZ10, f = n => B.fig[n], da = n => f(n).g.visible, inHalle = () => B.ortIst() === 'halle', szene = () => laufend()?.szene, offen = () => !!document.querySelector('#vorhang')?.classList.contains('auf');
let Q = {}, koerper = [], alt = new Map(); const wandert = new Map();
const an = (p, m, x, y, z) => { put(p, m, x, y, z); koerper.push(m); return m; }, weg = m => { if (m) { m.removeFromParent(); dispose(m); koerper = koerper.filter(k => k !== m); } return null; };
/* everything this episode does to a figure is undone here: at every change of place, and when the episode is over */
export function raeume10() {
  if (Q.hell) Object.assign(Q.hell.l, { himmel: Q.hell.himmel, spot: Q.hell.spot });
  wandert.clear(); for (const m of koerper) { m.removeFromParent(); dispose(m); } koerper = []; for (const [a, s] of alt) a.g.scale.copy(s); alt.clear();
  for (const k in B.fig) { const a = B.fig[k]; if (a.liegt || a.gekippt) { a.g.rotation.set(0, 0, 0); a.g.position.y = 0; } a.liegt = a.gekippt = a.steif = null; if (a.fest) { a.fest = null; a.sofort({ y: 0, lean: 0, sq: 0, nod: 0, tilt: 0 }); } a.body.visible = true; a.starr = a.schlaeft = false; a.armL?.position.setZ(a.armZ ?? a.armL.position.z); delete a.armZ; }
  if (Q.genutzt) { f('BRÖMMEL').hut.rotation.z = 0; f('DINO').eyes[0].g.scale.setScalar(1); f('BRÖMMEL').hut.visible = f('BRÖMMEL').block.visible = true; f('HELD').haare.visible = true; if (f('HELD').traegt === true) f('HELD').traegt = false; f('HELD').beide = null; f('BRÖMMEL').traegt = false; f('STATUE').scheitel = 4.4; for (const m of f('MUTTER')?.tasche ?? []) m.visible = true; } if (Q.g) { Q.g.removeFromParent(); dispose(Q.g); } Q = {};
}
B.raeumer.add(raeume10);
const buehne = () => (Q.g ??= gruppe(B.szene()));
const lauf = async (n, g) => { const q = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== q) return false; } return true; }, ruhe = async s => { const q = Q; await warte(s); return Q === q; }, still = zack => { if (!zack) R.stille(); }, weich = p => p * p * (3 - 2 * p);
const spaeter = async (s, g) => { if (await ruhe(s)) g(); }, stell = (a, o, zack) => a[zack ? 'sofort' : 'setz'](o);
/* a posture that moods and performances leave alone, see `fest` in figuren.js */
const halte = (a, o, zack) => { a.fest = null; if (o) { a.fest = o; stell(a, o, zack); } };
/* how the arms hang when nobody wants anything of them */
const RUHE = { HELD: { armL: -.12, foreL: .12, armR: .12, foreR: -.12 }, MUTTER: { armL: -.3, foreL: .3, armR: .2, foreR: -.1 }, 'BRÖMMEL': { armL: -.2, foreL: .25, armR: .3, foreR: .3 }, STATUE: { armL: -2.15, foreL: 0, armR: .3, foreR: -.3 } };
const gerade = { y: 0, lean: 0, sq: 0, nod: 0, tilt: 0 }, WACH = { lid: .1, browA: 0, browY: 0 }, ZU = { lid: 2, browA: .1, browY: 0, lookY: 0 };

/* ---------- walking ---------- */
const hin = (a, x, z) => { wandert.delete(a); a.sofort({ x }); a.g.position.x = x; if (z !== undefined) a.g.position.z = z; };
/* A walk. Z.x is the goal from the first moment on, so that strips and looks know where he will be. art: leise (on tiptoe) or stein (a board that rocks from one foot to the other). Resolves with true when he is there */
function geht(n, x, z, dauer, art) {
  const a = f(n), x0 = a.P.x, z0 = a.g.position.z, weit = Math.abs(x - x0); z ??= wandert.get(a)?.z ?? z0; art ??= n === 'STATUE' ? 'stein' : ''; dauer ??= Math.max(.4, Math.min(1.7, weit / (art === 'stein' ? 4.4 : 5.2)));
  wandert.get(a)?.fertig(false); a.setz({ x, ...(weit > .3 && !a.schlaeft ? { lookX: Math.sign(x - x0), lookY: 0 } : {}) }); return new Promise(fertig => { wandert.set(a, { x0, z0, x, z, art, dauer, t0: jetzt(), fertig, i: 0 }); });
}
function schritt(a, w) {
  const p = Math.min(1, (jetzt() - w.t0) / 1000 / w.dauer), e = weich(p), s = w.art === 'stein', h = Math.sin(++w.i * (s ? .8 : 1.3)); a.P.x = w.x0 + (w.x - w.x0) * e; a.g.position.x = a.P.x; a.g.position.z = w.z0 + (w.z - w.z0) * e;
  a.g.position.y = a.P.y + Math.abs(h) * (w.art === 'leise' ? .13 : s ? .1 : .07); a.body.rotation.z += h * (s ? .055 : .035); if (s && w.i % 4 === 2 && offen()) fx.stapf?.(a.P.x / 7); if (p < 1) return; a.P.x = a.Z.x = w.x; a.g.position.z = w.z; a.g.position.y = a.P.y; wandert.delete(a); w.fertig(true);
}
/* wait until he has arrived */
const daSein = async n => { const w = wandert.get(f(n)); if (!w) return true; const q = Q, vor = w.fertig; return new Promise(r => { w.fertig = ok => { vor(ok); r(ok && Q === q); }; }); };
/* Angles of one arm so that the hand is seen at (X, Y, zz). up: the elbow points the other way */
function reicht(n, seite, X, Y, zz, o = {}, up) {
  const a = f(n), A = a[seite], S = a.g.scale.y, q = { ...a.Z, ...a.fest, ...o }, zf = wandert.get(a)?.z ?? a.g.position.z, c = B.zielwerte(); if (zz !== undefined) { const k = (c[2] - zf) / (c[2] - zz); X = c[0] + (X - c[0]) * k; Y = c[1] + (Y - c[1]) * k; }
  const bx = A.position.x * (1 - q.sq * .5), by = A.position.y * (1 + q.sq), co = Math.cos(q.lean), si = Math.sin(q.lean), dx = X - q.x - S * (bx * co - by * si), dy = Y - q.y - S * (bx * si + by * co), k = S * (1 + q.sq) * A.scale.y, L1 = -A.userData.E.position.y * k, L2 = -A.userData.hand.position.y * k;
  const d = Math.max(Math.abs(L1 - L2) + .02, Math.min(L1 + L2 - .01, Math.hypot(dx, dy))), th = Math.atan2(dx, -dy), g = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), e = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)), s = (seite === 'armR' ? 1 : -1) * (up ? -1 : 1);
  return { [seite]: th - s * g - q.lean, [seite === 'armR' ? 'foreR' : 'foreL']: s * e };
}
/* upright whatever the arm does */
const aufrecht = (a, m, arm) => { m.dreh = 0; m.aufrecht = () => { const q = a.P; m.rotation.z = -(q[arm] + q[arm === 'armR' ? 'foreR' : 'foreL']) - q.lean + m.dreh; }; m.aufrecht(); return m; };
const schau = (n, x, y = 0) => f(n).setz({ lookX: Math.max(-1, Math.min(1, x - f(n).Z.x)), lookY: y });
const ort3 = (m, x = 0, y = 0) => { const v = new T.Vector3(x, y, 0); m.updateWorldMatrix(true, false); return m.localToWorld(v); };
const flach = (n, s) => { const a = f(n); if (!alt.has(a)) alt.set(a, a.g.scale.clone()); a.g.scale.z = alt.get(a).z * s; }, rund = n => { const a = f(n); if (alt.has(a)) { a.g.scale.copy(alt.get(a)); alt.delete(a); } };

/* ---------- lying down ---------- */
const bett = () => Q.faehrt ? Fa.bett() : inHalle() ? Ha.bett() : Gt.bett();
/* the places in the bed, see LIEGE in rollbett.js. hinten: the mother, head to the left, pushed to the back; mama: properly at last */
const platz = wo => bett().LIEGE[wo];
const v3 = new T.Vector3();
/* Real figures lie there: the whole group is turned and stays with the bed, wherever that goes. mal: 0 upright at the feet, 1 lying */
function aufsBett(a) {
  const l = a.liegt, L = platz(l.wo), g = bett().g; g.updateWorldMatrix(true, false); const e = g.matrixWorld.elements; v3.set(L.x + (l.dx ?? 0), L.y + (l.dy ?? 0), L.z).applyMatrix4(g.matrixWorld);
  a.P.x = a.Z.x = v3.x; a.P.y = a.Z.y = v3.y; a.g.position.copy(v3); a.g.rotation.set(0, Math.atan2(e[8], e[10]), l.dreh ?? L.dreh);
}
const liegende = () => { for (const k in B.fig) if (B.fig[k].liegt) aufsBett(B.fig[k]); };
const kopfMitte = (a, h = a.headY + .7) => { const w = a.g.rotation.z, s = h * a.g.scale.y; return [a.Z.x - Math.sin(w) * s, a.Z.y + Math.cos(w) * s, a.g.position.z]; };
/* o: the posture that stays, l: what is different about the place */
function legt(n, wo, o = {}, l = {}) {
  const a = f(n); wandert.delete(a); flach(n, .32); a.g.visible = true; a.fest = null; a.sofort({ ...gerade, ...RUHE[n], ...o }); a.fest = { ...gerade, ...RUHE[n], ...o }; delete a.fest.y; a.liegt = { wo, ...l }; a.starr = true; aufsBett(a); const [x] = kopfMitte(a);
  const auge = () => Q.faehrt || !inHalle() ? 0 : a.body.visible, X = () => bett().g.position.x, Z = P.bett[1] + .3; /* what must stay free: her arm in the air, or the hill */
  R.quelle(n, () => { const [x, y, z] = kopfMitte(a); return auge() === false ? B.punkt(X() - .1, 3.25, Z) : B.punkt(x, y + .62 * a.g.scale.y, z); }, { x, r: innerHeight * .012, nah: true, ...n === 'STATUE' ? { frei: () => (a.body.visible ? [[X() - 2, X() - .15, 2.2, 4.1, Z, inHalle() && !nah10() ? 2 : 6], ...(Q.sitzt ? [[f('MUTTER').P.x - .9, f('MUTTER').P.x + .9, 1.2, 4, f('MUTTER').g.position.z, 12], ...(f('HELD').P.x > 4 ? [[X() - 4, X() + 4, -1, 1.7, Z, 40]] : [])] : [])] : [[X() - .8, X() + .4, 2, 3.3, Z, 6]]) } : n === 'HELD' && wo === 'sitzt' ? { frei: () => [[-9, a.Z.x - .7, 0, 7, a.g.position.z, 12]] } : {} }); // what he does not see must not be covered by his own question
}
/* up again at once: he stands where his feet were */
function steht(n, x, z) { const a = f(n); a.liegt = a.gekippt = null; a.g.rotation.set(0, 0, 0); rund(n); a.fest = null; a.starr = a.schlaeft = false; a.sofort({ ...gerade }); a.g.position.y = 0; hin(a, x, z); R.quelle(n); if (a.armZ !== undefined) { a.armL.position.z = a.armZ; delete a.armZ; } }
/* She never bends: like a board she tips over her feet, down (1) or up (0). Down she comes to lie on `vorn` */
async function kippt(n, runter, x, z, takte = 6) {
  const a = f(n), L = platz('vorn'), g = bett().g, zx = g.position.x + L.x, zy = g.position.y + L.y, zz = g.position.z + L.z, w = L.dreh, x0 = runter ? a.P.x : x, z0 = runter ? a.g.position.z : z; a.liegt = null; a.gekippt = true; wandert.delete(a); if (a.fest) a.fest = { ...RUHE[n], ...gerade }, delete a.fest.y;
  const ok = await lauf(takte, p => { const e = runter ? p * p : 1 - (1 - p) ** 2, k = runter ? e : 1 - e; a.g.rotation.z = w * k; a.sofort({ x: x0 + (zx - x0) * k, y: zy * k }); a.g.position.set(a.P.x, a.P.y, z0 + (zz - z0) * k); }); return ok;
}
const schlaeft = (n, da, zack = true) => { const a = f(n); a.schlaeft = da; a.fest = { ...a.fest, ...ZU }; if (!da) for (const k in ZU) delete a.fest[k]; stell(a, da ? ZU : { ...WACH, lookY: 0 }, zack); if (da) a.sagMund('zu'); };

/* ---------- the torch ---------- */
/* A disc and the way there. m: the lamp in a hand, (u, v) its glass. The disc may follow somebody */
function licht(m, u, v, x, y, s, o = {}) { if (!Q.fleck) { Q.fleck = put(buehne(), K.fleck(), 0, 0, 1.4); Q.keil = put(buehne(), K.strahl(), 0, 0, 1.36); } Q.licht = { m, u, v, x, y, s, ...o }; Q.fleck.visible = Q.keil.visible = true; richte(); }
const lichtAus = () => { Q.licht = null; if (Q.fleck) Q.fleck.visible = Q.keil.visible = false; };
function richte() { const l = Q.licht; if (!l) return; for (let p = l.m; p; p = p.parent) if (!p.visible) return lichtAus(); /* whoever is gone has taken it along, also when the stage is set */ const z = l.z ?? 1.4, a = l.folgt && f(l.folgt), x = a ? a.P.x + l.x : l.x, p = ort3(l.m, l.u, l.v), dx = x - p.x, dy = l.y - p.y, L = Math.hypot(dx, dy); Q.fleck.position.set(x, l.y, z); Q.fleck.scale.setScalar(l.s); Q.keil.position.set(p.x, p.y, z - .04); Q.keil.rotation.z = Math.atan2(dy, dx); Q.keil.scale.set(Math.max(.1, L), 2.7 * l.s, 1); Q.fleck.visible = !(l.links && dx > -.3); /* that hand points to the left */ Q.keil.visible = Q.fleck.visible && L > .5 && !l.nurFleck; if (l.m.aufrecht) l.m.dreh = Math.max(-.5, Math.min(.5, Math.atan2(dy, Math.abs(dx)))) * (dx < 0 ? -1 : 1); }
async function zielt(x, y, s, takte = 7, zack) { const l = Q.licht; if (!l) return true; l.nach = [x, y]; const a = [l.x, l.y, l.s], geh = p => { const e = weich(p); l.x = a[0] + (x - a[0]) * e; l.y = a[1] + (y - a[1]) * e; l.s = a[2] + (s - a[2]) * e; }; if (zack) { geh(1); return true; } return lauf(takte, p => { if (Q.licht === l) geh(p); }); }
/* At the front door he stands on the right and shines to the left: the torch is in his other hand */
const STEHT_B = 1.3, LAMPE_L = { armL: .3, foreL: -1.25 }, AUFIHN = [0, 2.1, .62];
function lampeLinks() { const b = f('BRÖMMEL'); b.lampe.visible = false; Q.lampe = weg(Q.lampe); Q.lampe = aufrecht(b, an(b.armL.userData.hand, K.lampe(-1), 0, 0, .06), 'armL'); b.sofort(RUHE['BRÖMMEL']); halte(b, LAMPE_L, true); if (da('HELD')) licht(Q.lampe, -.58, 0, ...AUFIHN, { folgt: 'HELD', links: true }); }

/* ---------- the sock ---------- */
const HAELT = { armR: .5, foreR: .75 }, HAELT_L = { armL: -.32, foreL: .05, armR: .12, foreR: .1 }; // outside he stands beside Brömmel: the sock in the hand that is turned away, and no gesture ever reaches him
function sockeAn(n, seite, x = 0, y = -.86, s = .85) { Q.socke = weg(Q.socke); if (!n) return; const a = f(n), g = new T.Group(); put(g, sockeKarte(), .1, y, 0); Q.socke = aufrecht(a, an(a[seite].userData.hand, g, x, 0, .09), seite); Q.socke.scale.setScalar(s); Q.beiWem = n; }
const sockePunkt = () => { const p = ort3(Q.socke, .05, -.42); return [p.x, p.y, p.z]; };
async function socke(z, zack) {
  const h = f('HELD'), b = f('BRÖMMEL'); if (z === 'hand') { const L = szene() === 'draussen'; sockeAn('HELD', L ? 'armL' : 'armR'); return halte(h, L ? HAELT_L : HAELT, true); }
  if (z === 'licht') { b.setz({ lookX: -1, lookY: -.4 }); if (!zack) { still(); if (!await ruhe(.45)) return; } const k = [-1.3 - h.P.x, 1.4, .5]; if (Q.licht) Q.licht.z = 1.05; if (zack) return zielt(...k, 1, true); await zielt(...k, 12); return; }
  if (z === 'hoch') { const hoch = (o, x) => halte(h, { ...reicht('HELD', 'armR', h.Z.x + .95, o, undefined, { y: o > 2.8 ? .14 : 0, lean: 0, sq: 0 }), y: o > 2.8 ? .14 : 0 }, x); if (Q.licht) Q.licht.z = 1.4; const oben = [.85, 2.6, .5]; if (zack) { hoch(3.1, true); hand(1.85); return zielt(...oben, 1, true); } still(); await daSein('HELD'); await hand(1.0, false); h.setz({ ...LAUNE.froh, lookX: 1, lookY: .4 }); for (const [y, folgt] of [[2.1, 1.3], [2.7, 1.75], [3.1]]) { hoch(y); fx.wusch(0); if (!await ruhe(.24)) return; if (folgt) { hand(folgt, false); if (!await ruhe(.22)) return; } } hand(1.85, false); await zielt(...oben, 6); return; }
  /* two fingers, and then as far away from himself as the arm is long */
  if (z === 'weg') { const hat = () => { Q.hand = weg(Q.hand); sockeAn('BRÖMMEL', 'armR'); halte(h, null); stell(h, RUHE.HELD, zack); halte(b, { ...LAMPE_L, armR: 1.55, foreR: .1 }, zack); stell(b, { ...LAUNE.prueft, lean: .06, lookX: 1, lookY: -.2 }, zack); zielt(0, .35, .5, 6, zack); }; if (zack) return hat(); still(); halte(h, null); halte(h, reicht('HELD', 'armR', h.Z.x + .95, 2.4)); await hand(2.0, false); if (!await ruhe(.15)) return; fx.klack(0); const p = Q.hand; sockeAn(null); const s = an(p.spitze, sockeKarte(), .02, -.8, .02); s.scale.setScalar(1.5); if (!await lauf(5, q => { p.position.x += .24; })) return; weg(s); hat(); return; }
  if (z === 'tasche') { const ein = () => { sockeAn(null); Q.zipfel = weg(Q.zipfel); Q.zipfel = an(h.body, K.zipfel(), .3, .98, .3); halte(h, RUHE.HELD, zack); }; if (zack) return ein(); still(); /* only the heads: she looks at him, he looks at her */ h.setz({ lookX: -1, lookY: .5, tilt: -.08 }); f('MUTTER').setz({ lookX: 1, lookY: -.4, tilt: .06 }); if (!await ruhe(.55)) return; h.fest = null; h.setz({ armL: -.1, foreL: .9, lookY: -.3 }); if (!await ruhe(.3)) return; fx.papier(.3); ein(); h.setz({ tilt: 0, lookX: 1 }); f('MUTTER').setz({ tilt: 0 }); return; }
  /* zurueck: held out at arm's length, he takes it by the tip and holds it up in front of his chest. No hand touches the other */
  const hat = () => { Q.zipfel = weg(Q.zipfel); sockeAn('BRÖMMEL', 'armR', 0, -.86, .8); halte(b, null); halte(b, reicht('BRÖMMEL', 'armR', b.Z.x + .35, 2.15), zack); halte(h, RUHE.HELD, zack); }; if (zack) return hat(); still(); await daSein('BRÖMMEL'); Q.zipfel = weg(Q.zipfel); h.fest = null; sockeAn('HELD', 'armL'); const X = h.Z.x - 1.1; h.setz({ ...LAUNE.froh, lookX: -1, lookY: .1, ...reicht('HELD', 'armL', X, 2.1) }); fx.papier(.3); if (!await ruhe(.4)) return; b.setz({ ...LAUNE.stutzt, lookX: 1, lookY: -.3, ...reicht('BRÖMMEL', 'armR', X - .12, 2.35) }); if (!await ruhe(.35)) return; hat(); b.setz({ ...LAUNE.froh, lookX: .6, lookY: -.4 }); fx.klack(-.2); await ruhe(.65);
}
/* Brömmel's hand through the crack. y: where its fingertips are */
async function hand(y, zack = true) { const X = Gt.scheibePunkt()[0] - .02; if (!Q.hand) { Q.hand = an(buehne(), K.pinzette(), X + (zack ? 0 : 1.2), y, .75); Q.hand.scale.setScalar(.55); } const h = Q.hand, a = [h.position.x, h.position.y]; if (zack) { h.position.set(X, y, .75); return; } await lauf(3, p => { h.position.x = a[0] + (X - a[0]) * p; h.position.y = a[1] + (y - a[1]) * p; }); }

/* ---------- the front door ---------- */
async function tuer(z, zack) {
  const b = f('BRÖMMEL'), h = f('HELD'); if (z !== 'spalt' && z !== 'weit' && Q.hand) Q.hand = weg(Q.hand); if (zack) { if (z === 'aufschliessen') { Q.schluessel = true; lichtAus(); Q.lampe = weg(Q.lampe); } if (z === 'weit' && da('STATUE')) return haeltAuf(true); return Gt.tuer(z, true); }
  if (z === 'aufschliessen') { still(); Q.schluessel = true; lichtAus(); Q.lampe = weg(Q.lampe); /* both hands for the key */ b.fest = null; b.setz({ ...LAUNE.froh, lookX: -1, lookY: -.3, x: .35, ...RUHE['BRÖMMEL'] }); if (!await ruhe(.2)) return; const p = Gt.klinkePunkt(); b.setz(reicht('BRÖMMEL', 'armL', p[0] + .25, p[1], p[2])); await ruhe(.2); return Gt.tuer(z, false); }
  if (z === 'ruettelt') { still(); await daSein('BRÖMMEL'); const p = Gt.klinkePunkt(), g = reicht('BRÖMMEL', 'armR', p[0] - .12, p[1], p[2]); b.setz({ ...g, ...LAUNE.froh, lookX: 1 }); if (!await ruhe(.25)) return; const w = Gt.tuer(z, false); for (let i = 0; i < 7; i++) { b.setz({ lean: i % 2 ? .09 : -.05 }); b.impuls({ y: .05, foreR: i % 2 ? .2 : -.2 }); if (!await ruhe(.09)) return; } await w; b.setz({ lean: 0, ...RUHE['BRÖMMEL'], lookX: -1 }); return; }
  if (z === 'zufallen') { still(); await daSein('BRÖMMEL'); const p = Gt.klinkePunkt(); b.setz({ lookX: 1, ...reicht('BRÖMMEL', 'armR', p[0] - .1, p[1], p[2]) }); if (!await ruhe(.15)) return; h.setz({ ...LAUNE.stutzt, lookX: 1 }); return Gt.tuer(z, false); }
  if (z === 'summt') { still(); h.setz({ ...LAUNE.froh, ...RUHE.HELD, lookX: 1, lookY: .1 }); return Gt.tuer(z, false); }
  if (z === 'weit' && da('STATUE')) return haeltAuf(false); if (z === 'zu' || z === 'weit') { Gt.tuer(z, false); return; } // beside whatever happens next
  return Gt.tuer(z, false);
}
/* The grin stays. Only the eyes go to the key on the other side of the pane, and the brows come down, one step at a time */
async function erschrickt() { const b = f('BRÖMMEL'), h = f('HELD'); b.sagMund('zu'); b.setz({ ...LAUNE.froh, tilt: 0, lookX: -1, lookY: .1 }); h.setz({ ...LAUNE.neutral, lookX: 1, lookY: .3 }); if (!await ruhe(.35)) return; b.setz({ lookX: 1, lookY: 0 }); for (const [y, a, l] of [[.08, .05, .3], [0, .22, .16], [-.04, .42, .04]]) { if (!await ruhe(.3)) return; b.setz({ browY: y, browA: a, lid: l }); } }
async function klingelt(n, zack) { const a = f(n), p = Gt.klingelPunkt(); if (zack) return; still(); await daSein(n); a.fest = null; a.setz({ lookX: 1, lookY: .1, ...reicht(n, 'armR', p[0] - .2, p[1], p[2]) }); if (!await ruhe(.3)) return; a.impuls({ foreR: .15 }); Gt.klingelt(false); spaeter(.35, () => { if (n === 'HELD') halte(a, RUHE[n]); else a.setz(RUHE[n]); }); }
/* She steps up to the pane and holds it flat against the glass. He reads with one finger, his nose at the pane */
async function jahreskarte(zack) {
  const m = f('MUTTER'), b = f('BRÖMMEL'), s = Gt.scheibePunkt(), x0 = -4.1; const wieder = zack => { Q.karte = weg(Q.karte); m.fest = null; b.fest = { ...LAMPE_L }; stell(b, { ...RUHE['BRÖMMEL'], ...LAMPE_L, lean: 0, nod: 0, x: STEHT_B }, zack); if (Q.licht) Object.assign(Q.licht, { folgt: 'HELD', x: AUFIHN[0], y: AUFIHN[1] }); if (zack) { hin(m, x0, .5); hin(f('HELD'), -2.3, .6); m.sofort({ armR: .2, foreR: -.1 }); return; } m.setz({ armR: .2, foreR: -.1 }); geht('HELD', -2.3, .6, .6).then(() => f('HELD').setz({ lookX: 1 })); geht('MUTTER', x0, .5, .7).then(() => m.setz({ lookX: 1 })); };
  const zeigt = () => { Q.karte = aufrecht(m, an(m.armR.userData.hand, karteBild(), 0, -.1, .1), 'armR'); Q.karte.scale.setScalar(1.1); halte(m, reicht('MUTTER', 'armR', s[0] - .18, s[1] - .75, s[2] + .2), zack); stell(m, { lookX: 1, lookY: 0 }, zack); }; Q.kartenZug = wieder;
  const LIEST = () => ({ x: .7, lean: .14, lookX: -1, lookY: -.3, ...reicht('BRÖMMEL', 'armR', s[0] + .3, s[1] - .6, undefined, { x: .7, lean: .14 }) }), hell = () => { if (Q.licht) Object.assign(Q.licht, { folgt: null, x: s[0] - .45, y: s[1] - .45 }); }; if (zack) { hin(f('HELD'), -3.5, .7); hin(m, -1.95, -.1); zeigt(); b.sofort(LIEST()); return hell(); } still(); geht('HELD', -3.5, .7, .65).then(() => f('HELD').setz({ lookX: 1 })); if (!await geht('MUTTER', -1.95, -.1, .65)) return; zeigt(); hell(); fx.papier(.5); b.setz({ ...LAUNE.prueft, lid: .2, ...LIEST() }); if (!await ruhe(.3)) return; const lies = async () => { for (let i = 0; Q.karte && i < 14; i++) { b.impuls({ foreR: (i % 3 - 1) * .16, armR: i % 3 ? 0 : .06 }); if (!await ruhe(.26)) return; } }; lies();
}
/* from his hair down to his shoes; it stops at the sock for a moment and goes on */
/* He goes on talking while the light is still on its way down */
async function leuchtet(zack) { const h = f('HELD'), b = f('BRÖMMEL'); if (zack) return; still(); b.setz({ ...LAUNE.prueft, lookX: -1, lookY: .3 }); if (!await zielt(0, 3.7, .5, 5)) return; h.setz({ lookX: 1, lid: .7 }); const p = sockePunkt(); Q.licht.ende = AUFIHN.slice(0, 2); const weiter = async () => { b.setz({ lookY: -1 }); if (!await zielt(0, .5, .5, 5) || !await ruhe(.25)) return; h.setz({ lookX: 1, lookY: 0 }); b.setz({ lookY: 0 }); await zielt(...AUFIHN, 4); if (Q.licht) delete Q.licht.ende; }; for (const [x, y, n, w, bl] of [[0, 2.6, 4, .05, 0], [p[0] - h.P.x, p[1], 5, .3, -.3]]) { b.setz({ lookY: bl }); if (!await zielt(x, y, .5, n) || !await ruhe(w)) return; if (bl === -.3) h.setz({ lid: .1, lookX: .6, lookY: -.7 }); } weiter(); }
function liste(haken, zack) {
  const b = f('BRÖMMEL'), o = { armR: .45, foreR: -1.35 }; Q.brett = weg(Q.brett); if (haken) { sockeAn(null); b.fest = null; Q.lampe = weg(Q.lampe); lichtAus(); } Q.brett = an(b.body, klemmbrettKarte(false, 'LISTE'), .1, .55, .62); Q.brett.rotation.z = -.05; if (haken) { const s = put(Q.brett, sockeKarte(), .5, .62, .04); s.scale.setScalar(.72); s.rotation.z = .08; } /* caught under the clip, until he is gone */ const lies = { ...LAUNE.prueft, lookX: 0, lookY: -1 }; stell(b, { ...lies, ...o, ...haken ? { armL: -.35, foreL: 1.1 } : {} }, zack); if (!haken) { if (!zack) { fx.papier(.6); return ruhe(.35); } return; } if (zack) { Q.brett.haken.visible = true; return; }
  return (async () => { fx.papier(.6); const z = an(b.head, K.zunge(), .3, .08, .19); if (!await ruhe(.3)) return; fx.kritzel(); for (const [p, q] of [[.6, -1.5], [.42, -1.62], [.72, -1.3]]) { b.setz({ armR: p, foreR: q }); if (!await ruhe(.13)) return; } Q.brett.haken.visible = true; b.setz(o); if (!await ruhe(.45)) return; weg(z); b.setz({ ...LAUNE.froh, lookX: 1, lookY: 0 }); })();
}

/* ---------- the statue ---------- */
/* one posture, the one of her plinth, whether she stands or lies: straight as a candle and one arm in the air */
const steif = (o = {}) => { const s = f('STATUE'); s.steif = true; Q.genutzt = true; return { ...RUHE.STATUE, ...o }; };
const knirscht = (l = .6) => { fx.knarz?.(.5); fx.knack?.(l); };
async function augen(zu, zack) {
  const s = f('STATUE'); if (zack) { s.sofort({ lid: zu ? 2 : -.1 }); s.fest = { ...s.fest, lid: zu ? 2 : -.05, browY: zu ? 0 : .1 }; return; } still(); const [x, y, z] = kopfMitte(s), geh = l => { s.fest = { ...s.fest, lid: l }; s.sofort({ lid: l }); s.impuls({ tilt: .03 }); };
  if (!zu) { geh(-.12); s.fest.browY = .12; s.setz({}); fx.knack?.(1); return; } for (const l of [.75, 2]) { geh(l); knirscht(); if (offen()) staub(x + .1, y + .35, z + .5, 3, .35, .22); if (!await ruhe(.3)) return; }
}
async function statue(z, zack) {
  const s = f('STATUE'), b = f('BRÖMMEL'), g = inHalle() ? bett() : null; if (z === 'zu' || z === 'offen') return augen(z === 'zu', zack);
  /* she knocks on her own chest, then the arm swings over, slowly, and all heads go along */
  if (z === 'zeigt') { if (zack) { s.fest = { ...s.fest, armL: -.55, foreL: 0 }; return s.sofort({}); } still(); const t = o => { s.fest = { ...s.fest, ...o }; s.setz(o); }; t({ armL: .1, foreL: 1.75 }); for (let i = 0; i < 2; i++) { if (!await ruhe(.2)) return; s.impuls({ foreL: .3 }); fx.klack(.4); } if (!await ruhe(.15)) return; const a = s.P.armL, e = s.P.foreL, wer = ['MUTTER', 'BRÖMMEL', 'HELD'].filter(da); if (!await lauf(7, p => { const q = weich(p); t({ armL: a + (-.55 - a) * q, foreL: e * (1 - q) }); s.sofort({}); if (p > .35) wer.forEach(n => schau(n, P.sockel[0], -.2)); })) return; knirscht(.4); return; }
  if (z === 'trinkt') return trinkt(zack);
  /* like a board she tips up on her feet and goes, the arm in the air */
  if (z === 'geht') { const m = f('MUTTER'), X = P.bett[0] - 2.35; if (zack) { g.decke('ab', true); steht('STATUE', X, .95); return halte(s, steif(), true); } still(); g.decke('ab', false); schlaeft('STATUE', false); fx.pfumpf?.(.4); knirscht(); m.setz({ lookX: -1 }); if (!await kippt('STATUE', false, X, .95, 8)) return; steht('STATUE', X, .95); halte(s, steif(), true); fx.stapf?.(.2); B.beben(.5); await ruhe(.25); return; }
  /* What she looks at gets a little light: the watchman, the clock, the mother */
  if (z === 'schaut') { const m = kopfMitte(f('MUTTER')), ziele = [[-4.05, 1.35, 1, -.6, Ha.DELLE.z + .9], [P.wecker[0], 1.75, .7, -.3, P.wecker[1] + .5], [m[0], m[1] + .1, .75, .45, m[2] + .6]]; if (zack) return; still(); for (const [x, y, k, t, z] of ziele) { s.fest = { ...s.fest, tilt: t }; s.setz({ lookX: 0, lookY: 0 }); knirscht(.4); licht(s.head, 0, .7, x, y, k, { nurFleck: true, z }); if (!await ruhe(.6)) return; } lichtAus(); s.fest.tilt = 0; s.setz({}); return; }
  if (z === 'leuchtet') { liegende(); const [m, h] = ['MUTTER', 'HELD'].map(n => kopfMitte(f(n))); if (zack) return zielt(h[0], h[1], .42, 1, true); still(); s.setz({ ...LAUNE.prueft, lookX: 1, lookY: -.4 }); if (!Q.licht || !await zielt(m[0], m[1], .42, 4) || !await ruhe(.3)) return; zielt(h[0], h[1], .42, 5); return; } // the second head while she draws her conclusion
  return wache(zack);
}
/* She takes his cap and his lamp, carefully, with two stiff fingers, and keeps them. At the front door she has them already */
const LEUCHTET = { armR: .95, foreR: .75 };
async function wache(zack) {
  const s = f('STATUE'), b = f('BRÖMMEL'), hat = () => { Q.genutzt = true; Q.muetze ??= an(s.head, K.muetzchen(), .02, 1.24, .24); Q.muetze.scale.setScalar(.5); Q.muetze.rotation.z = -.07; Q.lampe = weg(Q.lampe); Q.lampe = aufrecht(s, an(s.armR.userData.hand, K.lampe(1), 0, 0, .07), 'armR'); s.scheitel = 4.75; s.fest = null; halte(s, steif({ ...inHalle() ? { armR: .12, foreR: .25 } : LEUCHTET, armL: inHalle() ? -.25 : -.3, foreL: inHalle() ? .2 : .3 }), zack); stell(s, { ...LAUNE.froh, lookX: 1, lookY: 0 }, zack); licht(Q.lampe, .58, 0, inHalle() ? .75 : 4.6, inHalle() ? .4 : 2.75, .75); /* in the hall down to the floor: the child stands beside her */ }, nackt = () => { b.hut.visible = false; Q.kranz ??= an(b.head, K.haarkranz(), .05, 1.0, .12); b.lampe.visible = false; };
  if (zack || !inHalle()) { if (inHalle() && da('BRÖMMEL')) nackt(); return hat(); } still(); await daSein('STATUE'); const [x, y, zz] = [b.P.x, 0, b.g.position.z]; s.fest = null; const nimmt = async (X, Y, was) => { s.setz({ lookX: -1, lookY: -.6, ...reicht('STATUE', 'armL', X, Y, zz + .4, {}) }); if (!await ruhe(.38)) return false; was(); fx.klack(-.4); s.setz({ armL: -1.2, foreL: 1.9 }); return ruhe(.2); };
  if (!await nimmt(x + .5, 2.6, () => { nackt(); Q.muetze = an(s.armL.userData.hand, K.muetzchen(), 0, -.3, .1); Q.muetze.scale.setScalar(.5); b.impuls({ nod: .05 }); })) return; Q.muetze = weg(Q.muetze); s.setz({ armL: -.4, foreL: .6 }); hat(); s.impuls({ sq: -.03, nod: -.05 }); fx.pfumpf?.(.2); await ruhe(.3);
}
/* one stiff arm holds the door open, for a bed */
function haeltAuf(zack) { const s = f('STATUE'), p = Gt.klinkePunkt(); s.setz({ ...LAUNE.neutral, lookX: -1 }); s.fest = { ...s.fest, armL: -1.35, foreL: -.1 }; stell(s, s.fest, zack); const t = Gt.tuer('weit', zack); if (zack) return t; } // she goes on talking, and never shines down to where the rope is
const gruesst = zack => { const s = f('STATUE'); lichtAus(); s.fest = { ...s.fest, armR: 2.5, foreR: 1.25 }; stell(s, { ...s.fest, ...LAUNE.froh, lookX: .5, lookY: -.3 }, zack); Q.lampe = weg(Q.lampe); Q.lampe = an(s.body, K.lampe(1), .62, 1.15, .3); Q.lampe.rotation.z = -1.35; /* in her sash */ if (!zack) fx.klack(.2); };

/* He gives it to her, she drinks it lying down, in one go. The glass stays level and gets emptier in three steps */
async function trinkt(zack) {
  const s = f('STATUE'), h = f('HELD'), leer = () => { Q.glas = weg(Q.glas); Ha.glas('leer', zack); halte(h, null); stell(h, { ...RUHE.HELD, lookX: -1, lookY: 0 }, zack); /* he fights against it with his eyes shut and answers like that */ const b = f('BRÖMMEL'); b.fest = { ...b.fest, lid: 2 }; stell(b, { lid: 2 }, zack); }; if (zack) return leer(); still(); if (!await daSein('HELD')) return; const [kx, ky, kz] = kopfMitte(s, s.headY + .24), zf = h.g.position.z; Ha.glas('weg', false); fx.klack(.4); fx.gluck?.(.5); const nimm = v => { Q.glas = weg(Q.glas); Q.glas = aufrecht(h, an(h.armL.userData.hand, K.glas(v), -.05, .05, .12), 'armL'); }; nimm(1);
  /* from above, so that the arm never lies across her face; the glass tips, and one sees it getting empty at her mouth */
  const hoch = (x, y) => halte(h, { ...reicht('HELD', 'armL', x, y, zf + .1, {}, true), armR: RUHE.HELD.armR, foreR: RUHE.HELD.foreR }); h.setz({ ...LAUNE.muede, lookX: -1, lookY: -.3 }); hoch(kx + .7, ky + 1.1); if (!await ruhe(.3)) return; hoch(kx + .3, ky + .5); s.setz({ lid: .3 }); s.sagMund('o'); if (!await ruhe(.25)) return;
  for (const [v, w] of [[1, .9], [.75, 1.2], [.5, 1.4], [.25, 1.6], [0, 1.75]]) { nimm(v); Q.glas.dreh = w; if (v < 1) fx.gluck?.(.4); s.impuls({ nod: .04 }); if (!await ruhe(.2)) return; } s.impuls({ nod: -.09, tilt: .06 }); s.sagMund('zu'); s.setz({ lid: .1 }); if (!await ruhe(.3)) return; Q.glas.dreh = 0; hoch(kx + 1, ky + .7); if (await ruhe(.25)) leer();
}

/* ---------- the bed ---------- */
const DECKE = { lookX: -1, lookY: .15, lid: -.12, browY: .18 }; // with round eyes to the ceiling
/* her arm hangs over the edge, one slipper lies below */
function mutterSchlaeft(wo, l) {
  const m = f('MUTTER'); Q.genutzt = true; D.kissen('weg', true); for (const t of m.tasche) t.visible = false; Q.beine = weg(Q.beine); const links = wo === 'quer' || wo === 'hinten'; legt('MUTTER', wo, { ...ZU, tilt: links ? .1 : -.06, ...links ? { armL: -1.3, foreL: -.6, armR: .5, foreR: .4 } : {} }, l); m.schlaeft = true; if (links && wo === 'quer') { m.armZ ??= m.armL.position.z; m.armL.position.z = 3; } else if (m.armZ !== undefined) m.armL.position.z = m.armZ; Q.ringel ??= an(m.body, K.ringelsocken(), 0, 0, .05); bett().mutterkissen(links); m.sagMund('o'); if (inHalle()) Q.schuh ??= an(buehne(), K.hausschuh(), P.bett[0] + .75, 0, .35); // well away from the hand that hangs down
}
/* asleep beside her, her arm across him */
const kindSchlaeft = () => { const h = f('HELD'), m = f('MUTTER'); legt('HELD', 'kind', { ...ZU, tilt: -.06 }); h.schlaeft = true; m.armZ ??= m.armL.position.z; m.armL.position.z = 3; m.fest = { ...m.fest, armL: .75, foreL: .3 }; m.sofort({}); };
async function bettTut(z, zack) {
  const h = f('HELD'), m = f('MUTTER'), s = f('STATUE'); if (z === 'fern' || z === 'regt') return Gt.fern(z, zack); if (!['fern', 'regt'].includes(z) && z !== 'kommt') Q.genutzt = true; const g = z === 'sitzt' ? null : bett();
  if (z === 'huegel') { legt('STATUE', 'vorn', steif({ ...ZU })); s.body.visible = false; g.fuesse(true); return g.decke('huegel', true); }
  if (z === 'statue') { const da = () => { s.body.visible = true; g.fuesse(false); s.fest = null; legt('STATUE', 'vorn', steif({ lid: .1 })); }; if (zack) { da(); return g.decke('ab', true); } still(); da(); s.sofort({ lid: .1, lookX: 0 }); fx.papier?.(.8); const w = g.decke('ab', false); for (const n of ['HELD', 'BRÖMMEL', 'MUTTER']) schau(n, P.bett[0], 0); await w; if (!await ruhe(.25)) return; s.fest.tilt = .4; s.setz({}); knirscht(); await ruhe(.45); return; }
  if (z === 'decke') { s.fest = { ...s.fest, ...DECKE, tilt: 0 }; delete Q.zahl; for (const n of ['MUTTER', 'BRÖMMEL']) if (f(n).fest?.gezaehlt) { halte(f(n), null); f(n).setz({ lean: 0 }); } g.fuesse(true); if (zack) { s.sofort(s.fest); return g.decke('kinn', true); } still(); fx.papier?.(.7); await g.decke('kinn', false); s.setz(s.fest); return; }
  if (z === 'mutter') { Q.sitzt = false; mutterSchlaeft('quer'); return g.decke('quer', true); }
  if (z === 'schiebt') { const X = P.bett[0] - 2.5, druck = { lean: -.3, sq: -.08 }; if (zack) return hin(h, X - .1, .1); still(); if (!await geht('HELD', X, .1, .4)) return; halte(h, { ...druck, ...reicht('HELD', 'armR', X + 1.2, 1.5, .1, druck), ...reicht('HELD', 'armL', X + 1, 1.3, .1, druck, true) }); h.setz({ ...LAUNE.streng, lookX: 1 }); if (!await ruhe(.25)) return; /* his feet slip away, she does not move; the bed does, two fingers wide */ g.federt(false); for (let i = 0; i < 4; i++) { h.sofort({ lean: -.3 - i * .08, x: X - i * .1 }); h.impuls({ y: i % 2 ? .05 : 0 }); if (!await ruhe(.1)) return; } fx.klatsch(); if (!await ruhe(.2)) return; halte(h, null); h.setz({ ...gerade, ...RUHE.HELD, ...LAUNE.muede, x: X - .1, lookX: 1 }); return; }
  if (z === 'voll') { const liegt = () => { mutterSchlaeft('hinten'); steif(); s.fest = null; legt('STATUE', 'vorn', steif({ lid: .1 })); }; if (zack) { liegt(); g.fuesse(true); hin(h, -.1, .7); return g.decke('kinn', true); } still(); geht('HELD', -.1, .7, .5); const X = P.bett[0] - 2.35; if (!await geht('STATUE', X, .2, .6)) return; s.fest = null; s.setz({ ...reicht('STATUE', 'armR', X + 1.3, 1.6, 0), lookX: 1, lookY: -.4 }); if (!await ruhe(.3)) return; mutterSchlaeft('hinten'); fx.pfumpf?.(.5); if (!await ruhe(.25)) return; halte(s, steif(), true); if (!await kippt('STATUE', true, 0, 0, 5)) return; liegt(); g.wackelt?.(); fx.rums(); B.beben(.8); g.fuesse(true); g.decke('kinn', false); if (!await ruhe(.35)) return; /* those socks are right beside her nose */ s.fest.tilt = .22; s.setz({ lookX: 0, lookY: 0 }); await ruhe(.1); s.fest.lookX = .9; s.setz({}); spaeter(1.3, () => { if (s.fest) { delete s.fest.lookX; s.fest.tilt = 0; s.setz({ lookX: 0 }); } }); return; }
  if (z === 'platz') { const X = P.bett[0] - 2.05, HX = -.75, oben = { armL: -2.95 }; if (zack) { g.fuesse(false); hin(h, HX, .7); steht('STATUE', X, .4); halte(s, steif(oben), true); mutterSchlaeft('quer'); return g.decke('quer', true); } still(); g.decke('ab', false); geht('HELD', HX, .7, .3).then(() => h.setz({ lookX: 1 }));
    /* like dough: the moment the mattress is free she sinks onto it and rolls over once, and her arm smacks down on the sheet */
    const q = m.g.scale.y, v = platz('hinten'), n = platz('quer'), rollt = (async () => { if (!await ruhe(.16)) return false; const ok = await lauf(7, p => { const e = weich(p), w = Math.abs(Math.cos(p * Math.PI)) * .4 + .6; m.g.scale.x = q * w; Object.assign(m.liegt, { dreh: v.dreh + (n.dreh - v.dreh) * e, dx: (n.x - v.x) * e, dy: (n.y - v.y) * Math.min(1, p * 1.7) - (1 - w) * .5 }); }); if (!ok) return false; m.g.scale.x = q; mutterSchlaeft('quer'); g.decke('quer', false); fx.klatsch(); g.wackelt?.(); return true; })();
    if (!await kippt('STATUE', false, X, .4, 6)) return; steht('STATUE', X, .4); halte(s, steif(oben), true); fx.stapf?.(.2); await rollt; return; }
  if (z === 'beide') { const zu = () => { mutterSchlaeft('mama'); kindSchlaeft(); }; if (zack) { zu(); return g.decke('zwei', true); } still(); /* once right round, asleep */ const q = m.g.scale.y, r0 = m.g.rotation.z; m.liegt.dreh = r0; let los = null; if (!await lauf(8, (p, i) => { if (i === 4) los = geht('HELD', P.bett[0] - 1.6, .25, .4); const e = weich(p), a = platz('quer'), b = platz('mama'), w = r0 + (b.dreh - r0) * e, H = 1.75 * m.g.scale.y, mitte = (k, o) => [k.x - H * Math.sin(o), k.y + H * Math.cos(o)], [x0, y0] = mitte(a, r0), [x1, y1] = mitte(b, b.dreh); m.liegt.dreh = w; m.liegt.dx = x0 + (x1 - x0) * e + H * Math.sin(w) - a.x; m.liegt.dy = y0 + (y1 - y0) * e - H * Math.cos(w) - a.y + .35 * Math.sin(p * Math.PI); })) return; /* round her middle, like the hand of a clock */ mutterSchlaeft('mama'); fx.pfumpf?.(.5); g.wackelt?.(); if (!await los) return; h.setz({ ...LAUNE.muede, y: .7 }); if (!await ruhe(.16)) return; zu(); fx.pfumpf?.(.3); await g.decke('zwei', false); return; }
  if (z === 'ruckt') return g.ruckt(zack, .72);
  if (z === 'kommt') { g.decke('zwei', true); g.teppich(true); g.knoten(true); mutterSchlaeft('mama'); kindSchlaeft(); Gt.kordel('haengt', true); g.setzX(KOMMT); return liegende(); } // it rolls the last bit while the curtain opens, see `vorhang`
  if (z === 'rollt') { gruesst(zack); Gt.kordel('spannt', zack); Q.rollt = true; if (!zack) still(); g.rollt(-9.5, 2.9, false); return; } // beside her line; also when the play is resumed there, otherwise she salutes nobody
  if (z === 'sitzt') { Fa.fahrt('sitzt', zack); const auf = () => { h.schlaeft = false; h.haare.visible = false; Q.platt ??= an(h.head, K.plattesHaar(), 0, .55, .04); legt('HELD', 'sitzt', { ...RUHE.HELD, lookX: .8, lookY: -.45 }); /* to his mother, never to the signpost */ h.schlaeft = false; h.starr = false; h.sofort({ ...LAUNE.muede, lid: .5, lookX: 0 }); m.armL.position.z = m.armZ ?? m.armL.position.z; /* her arm behind him, off his face */ }; if (zack) return auf(); auf(); h.impuls({ y: -.4, sq: -.15 }); if (!await ruhe(.25)) return; h.setz(LAUNE.stutzt); return; }
}
const KOMMT = Gt.HALT;

/* ---------- how everybody falls asleep ---------- */
const SITZ_B = { y: -.55, sq: -.05, armL: -.5, foreL: .5, armR: .5, foreR: -.5 };
function rutscht(zack) { /* he sinks into the mountain, and a jumper slides over him */ const b = f('BRÖMMEL'); b.lampe.visible = false; halte(b, null); hin(b, Ha.DELLE.x, Ha.DELLE.z); halte(b, { ...SITZ_B, ...ZU, y: -1.25, lean: .42, tilt: .2, nod: -.1 }, zack); b.schlaeft = true; Ha.bergDelle(true, zack); }
/* One stage for each „und dann“ that is finished, and only one thing moves each time: 1 his head sinks and the lamp goes out, 2 he slides into the jumpers, 3 the hero himself, 4 the clock */
const STUFE = [null, zack => { still(zack); const b = f('BRÖMMEL'); lichtAus(); halte(b, { armR: .3, foreR: .2, ...ZU, nod: -.22, tilt: .16 }, zack); b.schlaeft = true; Ha.tickt(.6, zack); }, zack => { rutscht(zack); Ha.tickt(.3, zack); }, zack => { const h = f('HELD'); h.fest = { ...h.fest, lid: 1.4 }; stell(h, { lid: 1.4, nod: -.09, lookY: -.6, browY: 0 }, zack); if (!zack) spaeter(.6, () => { h.fest = { ...h.fest, lid: .8 }; h.setz({ nod: 0, lid: .8 }); }); Ha.tickt(.1, zack); }, zack => Ha.tickt(0, zack)];
const dannNr = t => (t.match(/und dann(?= )/g) ?? []).length;
/* called with every letter of the long sentence. Answers whether it holds: then nothing gets louder */
export function sinkt10(n, t) { if (!Q.sinkt) return false; const k = Math.min(4, dannNr(t.slice(0, n + 1))); while ((Q.stufe ?? 0) < k) STUFE[Q.stufe = (Q.stufe ?? 0) + 1](false); return true; }
export const leise10 = () => !!Q.sinkt;
export function nachZeile10(t, zack) {
  if (Q.sinkt) { while ((Q.stufe ?? 0) < 4) STUFE[Q.stufe = (Q.stufe ?? 0) + 1](zack); Q.sinkt = false; }
  /* He counts. With every number the two lean further forward, and she lifts her head */
  const z = /Eins\.$/.test(t) ? 1 : /^Zwei\.$/.test(t) ? 2 : /^Drei\.$/.test(t) ? 3 : 0; if (z && szene() === 'besetzt') { Q.zahl = z; for (const n of ['MUTTER', 'BRÖMMEL']) if (da(n)) { f(n).fest = { ...f(n).fest, lean: -.07 * z, gezaehlt: 1 }; stell(f(n), { lean: -.07 * z, lookX: 1, lid: 0 }, zack); } const s = f('STATUE'); s.fest = { ...s.fest, tilt: .13 * z, lid: -.03 * z }; s.setz({ lookX: -.3 }); if (zack) s.sofort({}); else knirscht(.3); }
}
async function nickt(zack) { const b = f('BRÖMMEL'); if (zack) { b.hut.rotation.z = -.16; Q.schief = Q.genutzt = true; return; } still(); const l = Q.licht, y0 = l?.y; b.setz({ lid: .8, lookY: -.5 }); if (l) zielt(l.x - .5, .12, l.s * .9, 12); for (const [n, li, t] of [[-.12, .9, .06], [-.05, .7, .02], [-.26, 2, .16]]) { b.setz({ nod: n, lid: li, tilt: t }); if (!await ruhe(.3)) return; } b.sagMund('o'); if (!await ruhe(.35)) return; b.sagMund('zu'); b.setz({ ...LAUNE.schreck, nod: 0, lookX: 1 }); b.impuls({ y: .22, sq: .05 }); Q.schief = true; b.hut.rotation.z = -.16; Q.genutzt = true; fx.klatsch(); if (l) zielt(l.x + .5, y0, l.s, 2); if (!await ruhe(.25)) return; b.setz(LAUNE.streng); }

/* ---------- the dinosaur, who takes everything literally ---------- */
const DINO = { x: P.dino[0], y: P.dino[1], z: P.dino[2] };
function sockelDino() { const d = f('DINO'); d.fest = null; d.sofort({ x: DINO.x, y: DINO.y }); d.g.position.z = DINO.z; d.stell('sockel', true); d.vorn(false); d.starr = true; d.kopfRum = Q.horcht ? -1 : 1; const awake = Q.horcht || ['geschichte'].includes(szene()); d.fest = { lid: awake ? .55 : 2 }; d.sofort({}); d.stelle(0); }
/* His head goes up with a jerk. The bed, the cord, the way out: three looks. In the end only the tip of his tail moves */
async function horcht(zack) {
  const d = f('DINO'); Q.horcht = true; if (zack) return sockelDino(); still(); d.fest = null; const t = o => { d.setz(o); d.klapper(.6); }; d.sofort({ lid: -.15 }); d.sagMund('zu'); t({ hals: .16, hals2: .16, kopf: .22, lookX: 1, lookY: .2 }); fx.knochen(.7, 0); const e = d.eyes[0].g; e.scale.setScalar(1.25); if (!await ruhe(.55)) return;
  for (const [r, o] of [[1, { hals: -.12, hals2: -.1, kopf: -.22, lookX: 1, lookY: -.5 }], [-1, { hals: .02, hals2: 0, kopf: -.55, lookX: .2, lookY: -1 }], [-1, { hals: .14, hals2: .1, kopf: .02, lookX: -1, lookY: 0 }]]) { d.kopfRum = r; t(o); fx.knochen(.3, 0); if (o.lookY === -1) Ha.seilSchwingt(); if (!await ruhe(.5)) return; } const s = d.schwanz.at(-1); for (const v of [.5, -.45]) { s.v += v; if (!await ruhe(.12)) return; } fx.knochen(.2, -.3); await ruhe(.2); e.scale.setScalar(1); 
}

/* ---------- twelve times a second ---------- */
B.schritte.add(() => {
  for (const [a, w] of [...wandert]) schritt(a, w); for (const m of koerper) { if (m.boden) m.position.y = -m.boden.g.position.y / m.boden.g.scale.y; }
  for (const k in B.fig) { const a = B.fig[k]; if (a.liegt) aufsBett(a); if (a.steif && a.fest) { a.armL.userData.E.rotation.z = a.fest.foreL ?? 0; a.armL.rotation.z = a.P.armL; } } /* marble does not wave while it talks */
  if (Q.stimme) { const r = f('AUDIOGUIDE').redet; if (r !== Q.spricht) { Q.spricht = r; Gt.anlage(!!r); } }
  if (inHalle() && Q.genutzt) { const l = B.st.ort().licht, h = f('HELD'); Q.warm ??= l.warm; l.warm = !h.liegt && h.P.x > 3.4 ? ['#ffc067', 40, 3.4, 4.5, 3.4] : Q.warm; } // whoever stands beside the lamp is not to glow himself
  richte(); for (const m of koerper) m.aufrecht?.(); if (Q.faehrt) for (const n of ['MUTTER', 'HELD']) if (f(n).liegt) aufsBett(f(n));
});
/* called after every entrance, also while a scene is being rebuilt. a: the arguments of @auf */
export function nachAuf10(a) {
  const n = a[0], g = f(n); Q.genutzt = true; if (g.liegt) { g.liegt = null; g.g.rotation.set(0, 0, 0); rund(n); } g.schlaeft = false; g.body.visible = true; if (n !== 'AUDIOGUIDE') R.quelle(n); if (RUHE[n]) { g.fest = null; g.sofort(RUHE[n]); } if (n === 'STATUE') halte(g, steif(szene() === 'geschichte' ? { armL: -2.55 } : {}), true); /* the raised arm ends above the watchman's cap */ if (n === 'MUTTER') for (const m of g.tasche) m.visible = false; /* the middle of the night */
  if (n === 'BRÖMMEL') { g.hut.rotation.z = 0; g.block.visible = false; if (a.includes('lampe')) { if (!inHalle()) lampeLinks(); else { g.sofort({ armR: .55, foreR: .3 }); g.fest = { armR: .55, foreR: .3 }; licht(g.lampe, .42, .34, +a[1] + 1.15, .3, .42); } } }
  if (n === 'HELD' && Q.lampe && !Q.licht && !inHalle() && da('BRÖMMEL')) licht(Q.lampe, -.58, 0, ...AUFIHN, { folgt: 'HELD', links: true }); if (szene() === 'runde' && ['HELD', 'MUTTER'].includes(n)) g.g.visible = false; /* they arrive in the bed */
}

/* ---------- shots ---------- */
export const SCHUSS10 = { reihe10: [-.2, 3, 16.6, -.2, 2.7, 0], ...Ha.SCHUSS_A, ...Gt.SCHUSS_A, ...Fa.SCHUSS_A, bett10: [2.75, 2.6, 9.4, 2.75, 2.25, -1], zaehl10: [1.2, 2.8, 12.4, 1.2, 2.5, -.5], berg10: [-4, 3.1, 9, -4, 2.75, -.5], sockel10: [-6.6, 3.05, 4.9, -6.55, 1.55, -.6], tuerweit: [.5, 3, 14.4, .5, 3.05, 0], klinke10: [-1.35, 2.2, 6.6, -1.35, 2.2, .6], draussen10: [-1.2, 3, 14.2, -1.2, 3.05, 0], socke10: [-1.45, 1.95, 4.6, -1.45, 1.75, .8] };
const CUT = ['bettfern10', 'socke10', 'klinke10', 'sockel10', 'dino10', 'berg10', 'fahrt10'], NAH = [...CUT, 'bett10'];
/* what is typed over a close-up: strip and stamps stay away from the faces */
export const nah10 = () => NAH.includes(Q.schuss);
export function einstellung10(name, zack) {
  const E = name === 'dino10' && Q.leer ? [.95, 5.6, 11, .95, 1.75, -1] : name === 'bett10' && Q.sitzt ? [3.35, 2.6, 9.4, 3.35, 2.25, -1] : name === 'halle10' && szene() === 'insbett' && f('HELD').Z.x > 4 ? [.35, 3.1, 15.4, .35, 2.9, 0] : SCHUSS10[name] ?? name; if (name === 'socke10' && Q.beiWem === 'HELD' && Q.socke) { const h = f('HELD'); halte(h, null); B.schuss(E, true); halte(h, reicht('HELD', 'armR', -1.4, 1.75, .8), zack); stell(h, { lookX: 1, lookY: -.5, ...LAUNE.neutral }, zack); }
  if (name === 'klinke10' && Q.beiWem === 'HELD') { const h = f('HELD'); halte(h, null); B.schuss(E, true); halte(h, reicht('HELD', 'armR', -1.5, 2.18, .8), true); } // sock and handle side by side, above the two answers
  if (name === 'klinke10' && !zack) (async () => { const h = f('HELD'); h.setz({ ...LAUNE.neutral, lookX: .5, lookY: -.8 }); if (!await ruhe(.5)) return; h.setz({ lookX: 1, lookY: .1 }); if (!await ruhe(.6)) return; h.setz({ lookX: .5, lookY: -.8 }); if (!await ruhe(.4)) return; h.setz({ lookX: 0, lookY: 0, browY: .15 }); })();
  if (name === 'sockel10') { const s = f('STATUE'); if (s.liegt) { s.fest = { ...s.fest, armL: RUHE.STATUE.armL, foreL: 0 }; s.sofort(s.fest); } Ha.schildPendelt(zack); }
  if (name === 'fahrt10' && !Q.faehrt) { Fa.fahrt('an', zack); Q.faehrt = true; f('STATUE').g.visible = false; const b = Fa.bett(); b.decke('zwei', true); mutterSchlaeft('mama'); kindSchlaeft(); }
  if (CUT.includes(name) || CUT.includes(Q.schuss)) { R.stille(); B.schuss(E, true); } Q.schuss = name; return E; // cut, not a flight
}
/* Nobody sees a duck in a close-up: for as long as it flies the picture shows the whole place */
export function blickWeg10() { if (!nah10() || Q.schuss === 'fahrt10') return null; const vor = Q.schuss, q = Q, geh = n => B.schuss(einstellung10(n, true), true); geh(inHalle() ? 'halle10' : ['draussen', 'dieb'].includes(szene()) ? 'draussen10' : 'tuerweit'); return () => { if (Q !== q) return; R.stille(true); geh(vor); }; }
/* the hero begins to type */
export function getippt10(t, zack) { if (/^Muss das denn/.test(t)) { const b = f('BRÖMMEL'); if (b.fest) delete b.fest.lid; stell(b, { lid: .4 }, zack); } if (Q.kartenZug && /^Nur fünf/.test(t)) { const w = Q.kartenZug; Q.kartenZug = null; w(zack); } }

export const befehle10 = {
  tuer: (a, zack) => tuer(a[0], zack),
  bett: (a, zack) => bettTut(a[0], zack),
  reihe: (a, zack) => reihe(a[0], zack || a[0] === 'steht'),
  stimme: a => { Q.stimme = true; R.quelle(a[0], Gt.anlagePunkt, { x: Gt.klingelPunkt()[0], blick: .7, r: innerHeight * .035, nah: true }); },
  klingelt: (a, zack) => klingelt(a[0], zack),
  socke: (a, zack) => { Q.genutzt = true; return socke(a[0], zack); },
  leuchtet: (a, zack) => leuchtet(zack),
  liste: (a, zack) => { Q.genutzt = true; return liste(a[0] === 'haken', zack); },
  jahreskarte: (a, zack) => jahreskarte(zack),
  statue: (a, zack) => statue(a[0], zack),
  glas: () => Ha.glas('voll', true),
  /* the picture gets quite dark: so does the lamp beside the bed */
  licht: (a, zack, regie) => { if (a[0] === 'aus') B.licht(0, 2.6, +(a[1] ?? .3), +(a[1] ?? .3)); regie.licht(a); if (inHalle()) Ha.lampe(!(+a[3] === 0 || Q.leer), zack || !!Q.leer); },
  setzt: () => { const m = f('MUTTER'); D.kissen('weg', true); hin(m, P.bett[0] - 1.35, P.bett[1] + .95); halte(m, { y: -.3, armL: -.35, foreL: .75, armR: .35, foreR: -.75 }, true); m.g.position.y = m.P.y; Q.beine ??= an(m.g, K.sitzBeine(), 0, 0, .34); Q.beine.boden = m; Q.sitzt = true; m.setz({ ...LAUNE.muede, lookX: 1, lookY: -.3 }); },
  nickt: (a, zack) => nickt(zack),
  dino: (a, zack) => horcht(zack),
  wecker: () => Ha.tickt(1, true),
  sinkt: () => { Q.sinkt = true; Q.stufe = 0; },
  dinosockel: (a, zack) => { Q.leer = true; f('DINO').g.visible = false; Ha.dinosockel(true, zack); Ha.kordel('bett', zack); bett().knoten(true); },
  kordel: () => Gt.kordel('liegt', true),
  wegweiser(a, zack) { const p = Fa.fahrt('wegweiser', zack); if (zack) liegende(); return p; },
  aufsteigen: () => sockelDino(),
  /* after his triumph at the door it becomes quiet: he has time to understand */
  schuss: (a, zack, regie) => { regie.schuss(a); if (a[0] === 'bett10' && Q.zeh === undefined && bett().fuss?.visible) { Q.zeh = 1; if (!zack) spaeter(.3, () => bett().zehWackelt()); } }, // one toe says hello
  /* the last thing she does: the blanket goes over her head */
  musik: (a, zack, regie) => { regie.musik(a); if (!zack && Q.faehrt && a[0] === 'aus') bett().decke('drueber', false); },
  stille: (a, zack, regie) => { regie.stille(); if (!zack && szene() === 'draussen') erschrickt(); },
  /* the bed comes out of the dark while the curtain opens */
  vorhang: (a, zack, regie) => { if (a[0] !== 'auf' || szene() !== 'runde') return regie.vorhang(a); const b = bett(); b.setzX(KOMMT + 1.6); return Promise.all([regie.vorhang(a), b.rollt(KOMMT, .72, false)]).then(liegende); },
  ort: (a, zack, regie) => { regie.ort(a); if (a[0] === 'halle') { Ha.halle10(true); B.st.ort().sockel.position.x = P.sockel[0] - .35; } else Gt.eingang10(); },
  /* she comes back on foot, stiff, one arm in the air */
  async auf(a, zack, regie) { const g = regie.auf(a); if (zack || a[2] === 'sofort' || !inHalle()) return g; const z = g.g.position.z; hin(g, -8.6, z); await geht(a[0], +a[1], z); g.setz({ lookX: 1 }); return g; },
  async ab(a, zack) {
    const n = a[0], g = f(n), ihre = n === 'STATUE' && Q.licht && Q.licht.m === Q.lampe; /* the light is hers only when she carries the lamp */ if (zack) { g.g.visible = false; if (n === 'BRÖMMEL' || ihre) lichtAus(); return; } const nackt = n === 'BRÖMMEL' && !inHalle(); if (nackt) { lichtAus(); if (Q.beiWem !== 'BRÖMMEL') halte(g, null); } fx.wusch(0); if (ihre) Object.assign(Q.licht, { folgt: n, x: Q.licht.x - g.P.x }); /* her light goes with her */ geht(n, +(a[1] ?? -9), n === 'STATUE' && !ihre ? -1.6 : undefined /* behind Brömmel, her arm is not to cross his face */, n === 'STATUE' ? 2.3 : Math.min(1.9, Math.abs(+a[1] - g.P.x) / 5.6)).then(ok => { if (ok) { g.g.visible = false; if (ihre) lichtAus(); } }); await ruhe(n === 'STATUE' ? .9 : .35);
  },
  async rueck(a, zack) {
    const n = a[0], g = f(n), zz = a.find(q => q.startsWith('z=')), z = zz ? +zz.slice(2) : undefined, x = +a[1]; if (n === 'BRÖMMEL' && szene() === 'draussen' && x < -3) halte(g, { ...g.fest, armR: .1, foreR: -.1 }, zack); /* his hand stays with him, the child stands beside it */ if (n === 'HELD' && szene() === 'dieb' && x > 0) { halte(g, RUHE.HELD, zack); halte(f('BRÖMMEL'), { ...LAMPE_L, armR: .15, foreR: .1 }, zack); lichtAus(); } /* he walks past: the sock goes down before he is there */ if (n === 'BRÖMMEL' && !inHalle()) { lichtAus(); g.fest = null; Q.lampe = weg(Q.lampe); g.lampe.visible = false; stell(g, RUHE[n], zack); } if (zack) { if (g.liegt) steht(n, x, z); return hin(g, x, z); } still(); if (n === 'BRÖMMEL' && x === -1.5) return zwaengt(x, z); await daSein(n); const w = geht(n, x, z); if (n === 'BRÖMMEL' && x === -1.35) return; if (szene() === 'draussen') { await ruhe(.15); return; } await w; if (n === 'HELD' && x > 4) g.setz({ lookX: -1 });
  }
};
/* Belly first through the crack: he makes himself flat and then even flatter */
async function zwaengt(x, z) { const b = f('BRÖMMEL'), h = f('HELD'), q = b.g.scale.y; geht('HELD', -1.75, .6, .5); b.setz({ lookX: -1, armL: -2.6, foreL: -.2, armR: 2.6, foreR: .2, ...LAUNE.streng }); alt.has(b) || alt.set(b, b.g.scale.clone()); const x0 = b.P.x; if (!await lauf(12, p => { const e = weich(p), d = Math.abs(x0 + (x - x0) * e - Gt.scheibePunkt()[0]); b.g.scale.x = q * (d < .7 ? .5 + .7 * d : 1); b.sofort({ x: x0 + (x - x0) * e, lean: d < .6 ? .1 : 0 }); b.g.position.x = b.P.x; if (p > .5 && h.Z.x > -2.5) { geht('HELD', -3.75, .6, .4); h.setz({ lookX: 1 }); } })) return; rund('BRÖMMEL'); fx.plopp(); b.setz({ ...RUHE['BRÖMMEL'], ...LAUNE.froh, lean: 0, x, lookX: 1 }); if (z !== undefined) b.g.position.z = z; }

/* ---------- the curtain call: the end of act 1 ---------- */
/* Everybody stands in a row and bows, only the statue does not. Then the bed rolls past, the two in it are still on their way */
const REIHE = { FREMDER: [-6.1, -.35], KOWALKE: [-5.1, .5], ZAHL: [-3.35, .35], SCHACHT: [-1.5, .5], 'BRÖMMEL': [.55, .5], STATUE: [2.85, .4], DINO: [5.3, -.75] }, WAGEN = 1.75, VORN = -2.72 /* there it hides neither Brömmel nor the statue */;
const buecke = { sq: -.24, nod: -.42, lid: .95, lookY: -.8 };
async function reihe(z, zack) {
  const s = f('STATUE'), h = f('HELD'), b = bett(), wer = Object.keys(REIHE).filter(n => n !== 'STATUE' && n !== 'DINO');
  if (z === 'steht') { Q.genutzt = true; b.g.position.z = WAGEN; b.decke('zwei', true); b.teppich?.(true); b.knoten(true); mutterSchlaeft('mama'); kindSchlaeft(); b.setzX(11.8); liegende(); for (const n in REIHE) { const a = f(n), [x, zz] = REIHE[n]; a.frisch?.(); a.g.visible = true; hin(a, x, zz); a.sofort({ ...gerade, ...RUHE[n], ...LAUNE.froh, lid: .08, lean: 0, lookX: 0 }); } halte(s, steif({ ...LAUNE.streng, lean: 0, armL: -.32, foreL: .3 }), true); const l = B.st.ort().licht; Q.hell = { l, himmel: l.himmel, spot: l.spot }; l.himmel = ['#fff0dc', '#9a7868', 2.1]; l.spot = ['#fff0c8', 95]; B.licht(0, 2.8, .8, 1); /* the evening is over: full light */ f('DINO').vorn?.(false); f('BRÖMMEL').lampe.visible = false; Q.klatscht = 1; return; }
  if (z === 'verbeugt') { if (zack) return; const mitte = REIHE.SCHACHT[0]; for (const n of wer) spaeter(Math.abs(REIHE[n][0] - mitte) * .05, async () => { const a = f(n); a.setz(buecke); if (await ruhe(1)) a.setz({ ...gerade, ...LAUNE.froh, lid: .08, lean: 0 }); }); const d = f('DINO'); spaeter(.4, async () => { d.setz({ hals: -.12, kopf: -.3 }); fx.knochen(.6, .6); if (await ruhe(.9)) d.setz({ hals: 0, kopf: 0 }); }); spaeter(.5, () => { if (Q.klatscht) s.setz({ lookX: 1 }); }); if (!await ruhe(1.7)) return; f('SCHACHT').setz({ ...LAUNE.streng, lookX: 1 }); f('BRÖMMEL').setz({ lookX: 1 }); await ruhe(.3); return; }
  if (z === 'bett') { Q.klatscht = 0; if (zack) return b.setzX(VORN), liegende(); still(); const q = Q; const da = b.rollt(VORN, 3.4, false); for (let i = 0; i < 40 && b.faehrt; i++) { for (const n of [...wer, 'STATUE']) f(n).setz({ ...n === 'STATUE' ? {} : LAUNE.stutzt, lookX: Math.max(-1, Math.min(1, (b.g.position.x - REIHE[n][0]) / 2.5)), lookY: -.6 }); await warte(TAKT); if (Q !== q) return; } await da; if (Q !== q) return; await ruhe(.3); return; }
  if (z === 'wach') { Q.klatscht = 2; const auf = () => { b.decke('sitzt', zack); h.schlaeft = false; h.haare.visible = false; Q.platt ??= an(h.head, K.plattesHaar(), 0, .55, .04); legt('HELD', 'sitzt', { ...RUHE.HELD }); h.schlaeft = false; h.starr = false; f('MUTTER').armL.position.z = f('MUTTER').armZ ?? f('MUTTER').armL.position.z; h.sofort({ ...LAUNE.muede, lid: .5, lookX: 0 }); }; auf(); if (zack) return; for (const n of wer) f(n).setz({ ...LAUNE.glaubt, lookY: -.6 }); h.impuls({ y: -.4, sq: -.15 }); if (!await ruhe(.45)) return; h.setz({ ...LAUNE.froh, lookX: 0 }); return; }
  if (z === 'weiter') { /* off they go; when nobody looks any more she bows after all, much too deep */ if (zack) return b.setzX(-12), liegende(); still(); b.rollt(-12, 3.2, false); if (!await ruhe(1.1)) return; for (const n of wer) f(n).setz({ ...LAUNE.froh, lid: .08, lookX: -1, lookY: -.3 }); if (!await ruhe(1.3)) return; s.setz({ lookX: -1 }); if (!await ruhe(.45)) return; s.setz({ lookX: 1 }); if (!await ruhe(.45)) return; Q.klatscht = 0; s.fest = { ...s.fest, nod: -.5, sq: -.2, lid: .8 }; s.setz({ nod: -.5, sq: -.2, lid: .8, lookX: 0 }); fx.stapf?.(.4); await ruhe(.55); return; }
}
B.schritte.add(() => { if (!Q.klatscht || pausiert()) return; Q.klatschN = (Q.klatschN ?? -1) + 1; if (an10() && Q.klatschN % 11 === 0) Q.klatscht === 1 ? fx.applaus(1, 80) : fx.applaus(.42, 16); });

/* the state in short, for the test that resumes at every line */
export const zielZ = n => f(n).liegt ? undefined : wandert.get(f(n))?.z;
export const zustand10 = () => { const an = m => +!!m?.visible, wer = Object.keys(RUHE).concat('DINO').map(n => { const a = f(n), w = wandert.get(a); return da(n) && Math.abs(a.Z.x) < 8 ? `${n[0]}${n[1]}${Q.rollt && !Q.faehrt && a.liegt ? '' : a.Z.x.toFixed(1)}/${a.liegt?.wo ?? '-'}/${a.liegt ? '' : (w ? w.z : a.g.position.z).toFixed(1)}${a.body.visible ? '' : 'U'}${a.schlaeft ? 'Z' : ''}${(a.fest?.lid ?? 0) > 1.4 ? 'zu' : ''}` : ''; }).join(' '); return JSON.stringify({ halle: inHalle() ? Ha.zustand() : 0, tuer: B.ortIst() === 'eingang' ? { ...Gt.zustand(), ...Q.spricht ? { anlage: 0 } : {} /* lit only while it speaks, like a mouth */, ...Q.rollt ? { bett: 'rollt' } : {} } : 0, faehrt: +!!Q.faehrt, wer, socke: [an(Q.socke), Q.socke ? Q.beiWem : '', an(Q.zipfel)], licht: Q.licht ? (Q.licht.ende ?? Q.licht.nach ?? [Q.licht.x, Q.licht.y]).map(Math.round) : 0, lampe: an(Q.lampe), muetze: an(Q.muetze), brett: an(Q.brett) + '/' + an(Q.brett?.haken), karte: an(Q.karte), beine: an(Q.beine), stufe: Q.stufe ?? 0, zahl: Q.zahl ?? 0, horcht: +!!Q.horcht, hand: an(Q.hand) }); };
