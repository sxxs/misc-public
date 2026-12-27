// Episode 11, the first of act 2: the stage commands of the script and what the figures do. The street: strassenort.js and what it is made of; the figures: figuren11.js.
// Each command gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js. A command that is missing here is the one of folge.js.
// The street is long and the camera cuts. Nobody walks further than three steps in the picture: longer ways happen in the cut (`rueck`), and people come and go as one block (FORM).
import * as B from './buehne.js';
import * as R from './regie.js';
import * as T from 'three';
import { fx } from './ton.js';
import { warte, jetzt } from './uhr.js';
import { klangfarbe } from './stimme.js';
import { tippe, tastenSeite } from './tippen.js';
import * as Fl from './flaechen.js';
import { LAUNE } from './figuren.js';
import { HUHN } from './texte.js';
import { huhn, leute, POSE11, greift } from './figuren11.js';
import { SCHUSS_A, PLATZ11 } from './strassenort.js';
import { KLAPPE, FENSTER } from './wagen.js';
import { laufend } from './folge.js';
import { umbau, zustandUmbau } from './umbau.js';

const TAKT = 1 / 12, f = n => B.fig[n], r = () => B.st.ort(), hier = () => B.ortIst() === 'strasse', szene = () => laufend()?.szene, FIG = ['HELD', 'OPA', 'LEHNE'];
export const SCHUSS11 = { ...SCHUSS_A, tafel11: [2, 3.6, 8, 2, 3.5, -.5], autos11: [-15.7, 1.95, 10.2, -15.7, 1.85, -.6], juckt11: [-6.4, 4.15, 8.6, -6.4, 4.05, .5], kurz11: [-28.95, 2.4, 6.9, -28.95, 2.25, -1.4],
  winkt11: [-25, 2.8, 11, -25, 2.7, -1.4], klecks11: [-2.7, 3.8, 5, -2.7, 4.05, -1.2], druck11: [3.55, 2.94, 1.5, 3.55, 3.2, -.7], lampe11: [3.2, 5, 4.4, 3.2, 5.35, -.7], nummer11: [3.85, 1.7, 2.1, 3.85, 1.9, -.7], tasche11: [56, 2.25, 6.6, 56, 2.45, -.5],
  weste11: [1.2, 2.0, 6.9, 1.2, 2.16, 1], dach11: [-6, 5.2, 11.4, -6, 6.05, -1], loeffel11: [-3.7, 3.5, 4.3, -3.7, 3.05, -.85] };
/* shots of the staging. autos11: four cars from close by | juckt11: the nose of Lehne | kurz11: the last two cars | winkt11: the child and Opa at the car with the ribbons | klecks11: Opa and his cone | druck11: a finger and the knob | lampe11: only the red light | nummer11: the number behind the label | tasche11: beside Kurz while she is on the telephone | weste11: the child on the meadow, from head to hem | dach11: the horn on the roof and much sky | loeffel11: ten spoons in one tub */
const LASTER = -7; // Lehne beside his lorry
const INNEN = new Set(['kabine11', 'huhn11', 'zettel11']), NAH = new Set(['knopf11', 'kasten11', 'ruecken11', 'lehne11', 'schild11', 'tafel11', 'huhn11', 'zettel11', 'klecks11', 'druck11', 'lampe11', 'nummer11', 'tasche11', 'weste11', 'dach11', 'loeffel11']);
/* the state of the scene: platz: where somebody stands on the meadow, whatever the picture shows. imWagen: Opa and the child still sit in the driver's cab. klappe: who looks out of the hatch. form: what the ten people are doing */
let Q = { platz: {} }; const wandert = new Map();
const lauf = async (n, g) => { const q = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== q) return false; } return true; }, ruhe = async s => { const q = Q; await warte(s); return Q === q; }, spaeter = async (s, g) => { if (await ruhe(s)) g(); };
const still = zack => { if (!zack) R.stille(); }, stell = (a, o, zack) => a[zack ? 'sofort' : 'setz'](o), weich = p => p * p * (3 - 2 * p), gerade = { y: 0, lean: 0, sq: 0, nod: 0, tilt: 0 };
/* a posture that moods and performances leave alone, see `fest` in figuren.js. The same posture again changes nothing */
const halte = (n, o, zack) => { if (n === 'LEHNE' && !o && Q.stapelArm) o = POSE11.LEHNE.stapel; const a = f(n), k = JSON.stringify(o ?? null); if ((a.haltung11 ?? 'null') === k && !zack) return; a.haltung11 = k; a.fest = null; if (o) { a.fest = { ...o }; stell(a, o, zack); } };
const RUHE = { HELD: POSE11.HELD.ruhe, OPA: POSE11.OPA.ruhe, LEHNE: POSE11.LEHNE.ruhe, KURZ: POSE11.KURZ.ruhe }, figs = () => Q.figuren ?? FIG;
const pose = (n, wie) => POSE11[n]?.[wie] ?? {};

/* everything this episode does to a figure is undone here: at every change of place, and when the episode is over */
export function raeume11() {
  wandert.clear(); if (Q.genutzt) {
    for (const n of ['HELD', 'OPA', 'LEHNE', 'KURZ']) { const a = f(n); a.haltung11 = null; a.starr = a.atemlos = false; a.atem = 1; a.leer?.(); a.g.rotation.set(0, 0, 0); a.g.position.y = 0; a.g.visible = false; } f('HELD').weste?.(false, true);
    R.quelle('HELD'); klangfarbe('DRÜBEN', null); klangfarbe('KURZ', null); klangfarbe('OPA', null);
  } Q = { platz: {} };
}
B.raeumer.add(raeume11);

/* ---------- places: outside on the meadow, in the driver's cab, at the hatch ---------- */
const wo = m => { m.updateWorldMatrix(true, false); return new T.Vector3().setFromMatrixPosition(m.matrixWorld); };
const hin = (n, o) => { const a = f(n); wandert.get(a)?.fertig(false); wandert.delete(a); a.sofort({ x: o.x, y: o.y ?? 0 }); a.g.position.set(o.x, o.y ?? 0, o.z); };
/* how far the picture reaches at depth z: left and right edge */
const rand = (z = .8, S = SCHUSS11[Q.schuss] ?? SCHUSS11.ampel11) => { const h = Math.tan(15 * Math.PI / 180) * (S[2] - z) * Math.max(1.62, innerWidth / innerHeight); return [S[0] - h, S[0] + h]; };
const sichtbar = (x, z = .8) => { if (INNEN.has(Q.schuss)) return false; const [a, b] = rand(z); return x > a - .5 && x < b + .5; };
/* Whoever has a place in this picture. In the pictures of the cab nobody sits there who has got out: the hen is alone, and one of them may sit down with it for a moment */
function platz(n) {
  if (!hier()) return Q.platz[n] ?? null; const innen = INNEN.has(Q.schuss), K = r().kabine; if (innen) { return K.sitz[n] && (Q.imWagen || Q.imSitz === n) ? wo(K.sitz[n]) : null; }
  if (NUR[Q.schuss]) return NUR[Q.schuss][n]?.() ?? null; if (Q.imWagen && n !== 'LEHNE') return n === 'HELD' ? ort('FENSTER') : null; if (Q.klappe === n) return ort('KLAPPE'); if (n === 'LEHNE' && Q.platz.LEHNE?.x === LASTER && Q.schuss === 'wagen11') return null; /* beside his lorry he hears nothing of what is said at the van */ return Q.platz[n] ?? null;
}
/* close-ups: nobody stands in front of the thing. Whoever belongs into the picture has a place of his own there */
const NUR = { weste11: { HELD: () => Q.platz.HELD }, dach11: { HELD: () => Q.klappe === 'HELD' ? ort('KLAPPE') : null }, loeffel11: {}, knopf11: {}, schild11: {}, tafel11: { OPA: () => Q.anTafel ? { x: .95, z: .5 } : null, HELD: () => ({ x: 4.7, z: 1.5 }) /* he has hung it up and stands below it */ }, druck11: {}, lampe11: {}, nummer11: {}, tasche11: {}, klecks11: { OPA: () => ort('KLAPPE') }, ruecken11: { HELD: () => Q.platz.HELD, OPA: () => Q.platz.OPA }, lehne11: { LEHNE: () => ({ x: 2.45, z: .6 }) }, kasten11: { OPA: () => Q.kniet ? { x: 2.1, z: 0 } : null, LEHNE: () => szene() === 'stoerung' ? { x: 5.85, z: 0 } : null } };
const ort = k => { const [x, y, z] = k === 'KLAPPE' ? KLAPPE : FENSTER; return { x, y, z }; };
/* puts everybody where the picture needs him. Whoever is on his way there goes on */
function ordne() { const frisch = []; if (r().leute11) r().leute11.g.visible = !NUR[Q.schuss] || Q.schuss === 'dach11' || !!Q.mitLeuten?.(); for (const n of figs()) { const a = f(n), o = platz(n), w = wandert.get(a); if (!o) { if (w) { w.fertig(false); wandert.delete(a); } a.g.visible = false; continue; } const neu = !a.g.visible; a.g.visible = true; if (neu) frisch.push(a); if (w && !INNEN.has(Q.schuss) && !Q.klappe && Math.abs(w.x - o.x) < .01) continue; if (Math.abs(a.P.x - o.x) > .01 || Math.abs(a.P.y - (o.y ?? 0)) > .01 || a.g.position.z !== o.z) hin(n, o); } haltungen(true); for (const a of frisch) a.tick(1); } // whoever was out of the picture is drawn as he is now, not as he was when he left it
/* what the hands of the child are busy with, by what it holds and where it is */
const OHR = { ...greift('HELD', 'L', -1.06, 1.5), tilt: .08 }, TELEFON = { mutter: OHR, kurz: OHR };
function haltungen(zack) {
  const innen = INNEN.has(Q.schuss), h = Q.gesteHeld ?? (Q.telefon === 'opa' ? zuOpa() : Q.telefon ? TELEFON[Q.telefon] : Q.klappe === 'HELD' ? { ...pose('HELD', 'klappe'), ...Q.funkHand ? pick(pose('HELD', 'funk'), 'R') : {} } : Q.funkHand && !innen ? pose('HELD', 'funk') : Q.imWagen && Q.fenster && !innen ? pose('HELD', 'fenster') : null);
  halte('HELD', h && Object.keys(h).length ? h : null, zack); if (!h && zack) f('HELD').sofort(RUHE.HELD);
}
const pick = (o, s) => Object.fromEntries(Object.entries(o).filter(([k]) => k === 'arm' + s || k === 'fore' + s));

/* A walk of at most a few steps. Z.x is the goal from the first moment on, so that strips and looks know where he will be. Resolves with true when he is there */
function geht(n, x, z, dauer) {
  const a = f(n), x0 = a.P.x, z0 = a.g.position.z, weit = Math.abs(x - x0); z ??= z0; Q.platz[n] = { x, z }; dauer ??= Math.max(.3, Math.min(1.2, weit / 5)); wandert.get(a)?.fertig(false); a.setz({ x, ...(weit > .3 ? { lookX: Math.sign(x - x0) } : {}) });
  return new Promise(fertig => { wandert.set(a, { x0, z0, x, z, dauer, t0: jetzt(), fertig, i: 0 }); });
}
function schritt(a, w) { const p = Math.min(1, (jetzt() - w.t0) / 1000 / w.dauer), e = weich(p), h = Math.sin(++w.i * 1.3); a.P.x = w.x0 + (w.x - w.x0) * e; a.g.position.set(a.P.x, a.P.y + Math.abs(h) * .07, w.z0 + (w.z - w.z0) * e); a.body.rotation.z += h * .03; if (p < 1) return; a.P.x = a.Z.x = w.x; a.g.position.set(w.x, a.P.y, w.z); wandert.delete(a); w.fertig(true); }
const daSein = n => { const w = wandert.get(f(n)); if (!w) return Promise.resolve(true); const q = Q, vor = w.fertig; return new Promise(ja => { w.fertig = ok => { vor(ok); ja(ok && Q === q); }; }); };
/* Angles of one arm so that the hand is seen at (X, Y, zz). up: the elbow points the other way */
function reicht(n, seite, X, Y, zz, o = {}, up) {
  const a = f(n), A = a[seite], S = a.g.scale.y, q = { ...a.Z, ...o }, zf = Q.platz[n] && !Q.klappe && !Q.imWagen ? Q.platz[n].z : a.g.position.z, c = B.zielwerte(); if (zz !== undefined) { const k = (c[2] - zf) / (c[2] - zz); X = c[0] + (X - c[0]) * k; Y = c[1] + (Y - c[1]) * k; }
  const bx = A.position.x * (1 - q.sq * .5), by = A.position.y * (1 + q.sq), co = Math.cos(q.lean), si = Math.sin(q.lean), dx = X - q.x - S * (bx * co - by * si), dy = Y - q.y - S * (bx * si + by * co), k = S * (1 + q.sq) * A.scale.y, L1 = -A.userData.E.position.y * k, L2 = -A.userData.hand.position.y * k;
  const d = Math.max(Math.abs(L1 - L2) + .02, Math.min(L1 + L2 - .01, Math.hypot(dx, dy))), th = Math.atan2(dx, -dy), g = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), e = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)), s = (seite === 'armR' ? 1 : -1) * (up ? -1 : 1);
  return { [seite]: th - s * g - q.lean, [seite === 'armR' ? 'foreR' : 'foreL']: s * e };
}
const haendeRuhig = pick(RUHE.OPA, 'L'); Object.assign(haendeRuhig, pick(RUHE.OPA, 'R'));
const zuOpa = () => ({ ...reicht('HELD', 'armL', f('HELD').Z.x - .95, 2.6, undefined, { lean: .1, y: .22 }), y: .22, lean: .1, lookX: -1, lookY: .7 }); // he has to stretch

/* ---------- voices from somewhere else ---------- */
const am = (x, y) => [Math.max(innerWidth * .02, Math.min(innerWidth * .98, x)), Math.max(innerHeight * .16, Math.min(innerHeight * .66, y))], aussen = ([x]) => x < 0 || x > innerWidth;
const punkt = (x, y, z) => am(...B.punkt(x, y, z));
const unten = () => Q.schuss === 'knopf11' ? [innerWidth * .06, innerHeight * .97] : Q.schuss === 'druck11' ? [innerWidth * .03, innerHeight * .3] : null; // nothing over the button: from below, over the small print, or from the left above the hand. The small print is not in the picture yet
/* Lehne stands at the right edge beside his lorry: voices from there come from beside his legs, no tail across his face */
const hoehe = q => Q.schuss === 'stau11' && Q.platz.LEHNE?.x === LASTER ? .6 : q;
const funkPunkt = () => { if (unten()) return unten(); if (INNEN.has(Q.schuss)) return am(innerWidth, innerHeight * .5); const p = wo(r().funk.g); const q = B.punkt(p.x, p.y + .25, p.z); return aussen(q) ? am(q[0], innerHeight * hoehe(.3)) : Q.setzt && Q.funkHand ? am(...B.punkt(p.x + .1, p.y + 1.15, p.z)) /* over the heads, down to the aerial */ : Q.funkHand ? am(...B.punkt(p.x + .25, p.y + .3, p.z)) : am(...q); };
/* Whoever speaks without being in the picture is heard from the edge he stands behind */
function stimmen() {
  for (const n of figs()) R.quelle(n, () => { if (unten()) return unten(); const a = f(n); if (Q.schuss === 'klecks11' && n === 'OPA') return punkt(-1.9, 3.5, -1); /* beside his cap, not on it */ if (a.g.visible) { const p = B.schirm(n, a.headY + .6); if (!aussen(p)) return null; return am(p[0], innerHeight * hoehe(.2)); } const o = Q.platz[n]; if (INNEN.has(Q.schuss) || !o) return am(innerWidth, innerHeight * .2); return am(B.punkt(o.x, 2.5, o.z)[0], innerHeight * hoehe(.2)); }, { r: innerHeight * .01, nah: true });
  if (Q.funkStimme) R.quelle('DRÜBEN', funkPunkt, { x: INNEN.has(Q.schuss) ? 45 : wo(r().funk.g).x, blick: -.4, r: innerHeight * .03, nah: true, streng: true });
  if (Q.schuss === 'tasche11') R.quelle('KURZ', () => am(innerWidth * .03, innerHeight * .36), { r: innerHeight * .01, nah: true }); else if (Q.kurzStimme === 'hoerer') R.quelle('KURZ', () => { const p = wo(f('HELD').handL ?? f('HELD').head); return punkt(p.x, p.y + .15, p.z); }, { x: f('HELD').Z.x, r: innerHeight * .03, nah: true }); else if (!figs().includes('KURZ')) R.quelle('KURZ'); Q.stimmen?.();
}
/* the faces of the ten and the things a line is about: no strip may lie on them */
const DINGE = [[2.6, 3.8, 4.6, 6, -.6, 2], [3.35, 4.35, 1.6, 3, -.6, 1.5], [-2.65, -1.55, 2.5, 3.5, -1, 1.5]];
const A11 = w => r().tafel?.wo === w;
const tiefer = a => -.62 * (a.Z.hocke ?? 0) - .98 * (a.Z.knie ?? 0); // how much lower his head is in a squat or on his knees
const schutz = tastatur => { const L = hier() && !INNEN.has(Q.schuss) ? [...DINGE] : []; if (Q.schuss === 'ampel11') L.push([2.65, 3.75, 4.75, 5.85, -.6, 12]); /* the red light is what everything is about */ if (A11('haengt')) L.push([2.5, 3.9, 3.1, 4.8, -.6, 8]); if (Q.schuss === 'knopf11') L.push([3.58, 4.1, 2.3, 3.6, -.4, 60]); if (Q.schuss === 'druck11') L.push([3.35, 4.6, 1.8, 3.6, -.4, 30], [2.5, 3.9, 2, 2.75, -.4, 30]); if (Q.schuss === 'tasche11') L.push([55.5, 57, 1, 4.05, 0, 24], [52.8, 55.9, 1.9, 2.95, .4, 24]);
  if (Q.schuss === 'wagen11' && Q.imWagen) L.push([-9, 4, -1, 2.1, -.6, 14]); /* here the two answers come up */ if (Q.schuss === 'wagen11' && (Q.ruehrt || Q.tropft)) L.push([-2.75, -1.35, .3, 2.7, .85, 22]); if (Q.mikro && Q.klappe === 'HELD') { const p = wo(f('HELD').handL ?? f('HELD').head); L.push([p.x - .35, p.x + .35, p.y - .3, p.y + .5, p.z, 10]); } if (Q.schuss === 'klecks11') L.push([-3.6, -1.6, 2.6, 5.2, -1, 20]);
 if (Q.schuss === 'kabine11') L.push([39.4, 40.55, 2.4, 3.25, 0, 14]); /* the hen listens too */ if (Q.schuss === 'tafel11') L.push([2.2, 3.45, 2.1, 4, -.6, 40]); if (Q.kurzStimme === 'hoerer' && !tastatur) { const x = f('HELD').Z.x; L.push([x + .2, x + 4, 0, 2.3, 1, 60]); } /* the telephone is on his other side: no tail across his face */ if (Q.waffel) L.push([-3.2, -2.05, 3, 4.6, -1, 6]); if (Q.schutz) L.push(...Q.schutz()); for (const n of figs()) { const a = f(n); if (hier() && a.g.visible && !INNEN.has(Q.schuss)) { const y = a.g.position.y + a.headY + (n === 'OPA' ? tiefer(a) : 0); L.push([a.Z.x - .6, a.Z.x + (Q.imWagen && n === 'HELD' ? .95 /* leaning out */ : .6), y - (Q.imWagen ? .45 : 0), y + (n === 'HELD' ? 1.7 : 1.25), a.g.position.z, Q.kurzStimme === 'hoerer' && n === 'HELD' ? 45 : Q.funkHand && n === 'HELD' ? 40 : Q.imWagen && n === 'HELD' ? 40 : 14]); } } if (Q.form) for (const o of Q.form.p) { const [y, w] = o.sitzt === 1 ? [1.9, .5] : o.sitzt === 2 ? [1.75, .5] : [3.1, .45]; if (sichtbar(o.x, o.z)) L.push([o.x - w, o.x + w, y - .45, y + .6, o.z, 2.5]); } if (Q.setzt && f('OPA').g.visible) { const x = f('OPA').Z.x; L.push([x - .7, x + .6, .5, 3.6, .6, 40]); } /* half sitting: that is the picture */ return L; };

/* ---------- the ten people. Everybody does the same in the same moment, and then all stand still ---------- */
const GANZ = { y: 0, sitzt: 0, kopf: 'vorn', arm: 'ab', mund: 'zu', zu: false, eis: false, takt: 12, barfuss: false, loeffel: false, zeig: null, gross: 1, in: null };
const L = () => r().leute11 ??= leute(r().g), autoX = i => r().autos[i].x;
const imAuto = o => ({ hinten: null, p: [0, 1, 2, 3, 4].map(i => { const p = wo(r().autos[i].kopf); return { x: p.x, z: p.z, sitzt: 1, kopf: 'vorn', arm: 'ab', mund: 'zu', ...o?.(i) }; }) });
const steht = (X, Z, o, hinten) => ({ p: X.map((x, i) => ({ x, z: Z[i] ?? Z[0], sitzt: 0, kopf: 'vorn', arm: 'ab', mund: 'zu', ...o?.(i) })), hinten });
const nebenAuto = o => steht([0, 1, 2, 3, 4].map(i => autoX(i) + [.55, -.5, .5, -.45, .5][i]), [.5, .9, .4, .8, .5], o, { x: -23.6, z: .3 });
const ANKLAPPE = o => szene() === 'eis' ? steht([-6.95, -5.75, -4.6, 1.75, .72], [.8, 1.05, .6, .55, 1.25], o, { x: -8.7, z: .1 }) : steht([-6.75, -5.85, -5, .05, .9], [.8, .5, .9, .5, 1], o, { x: -7.5, z: .1 });
const REIHE = { x: [2.2, 3.92, 4.78, 1.34, 3.06], z: [1.4, 1, .8, 1.6, 1.2], gross: [.9, 1.05, 1.03, .85, .96] }; // organ pipes: one head higher from place to place. Each a little in front of the next, otherwise the cards cut through one another; whoever stands behind looks through the gaps
/* two postures each: before, and in the middle of it. The fourth throws jelly bears into his mouth (dinge11.js) */
const TUT = [[{ arm: 'ab', mund: 'zu', kopf: 'vorn' }, { arm: 'brot', mund: 'offen', kopf: 'l' }], [{ arm: 'ab', kopf: 'l', mund: 'laechel' }, { arm: 'zeig', kopf: 'r', mund: 'laechel' }], [{ arm: 'ab', mund: 'zu', zu: false }, { arm: 'nase', mund: 'offen', zu: true }], [{ arm: 'ab', mund: 'laechel' }, { arm: 'ab', mund: 'offen' }], [{ arm: 'ab', kopf: 'vorn', mund: 'zu', zu: false }, { arm: 'kopf', kopf: 'hoch', mund: 'offen', zu: true }]];
/* only the drawing moves, the state of the scene does not: whoever resumes here finds the same picture */
const eigenes = n => { if (n % 3) return; const k = n / 3; Q.form.p.forEach((o, i) => { const t = (k + i * 2) % 6; if (t === 0 || t === 3) { L().stell(i, { ...TUT[i][t ? 1 : 0], takt: 6 }); if (t) r().autos[i].nickt?.(); } }); };
const FORM = {
  sitzen: () => imAuto(), laecheln: () => imAuto(() => ({ mund: 'laechel' })), gerade: () => imAuto(() => ({ arm: 'lenkrad', kopf: 'r' })),
  // everybody does something of his own, again and again and slowly (see `eigenes`), until all freeze in the middle of it
  eigen: () => imAuto(),
  starr: () => imAuto(i => ({ eis: true, ...TUT[i][1] })),
  ruhig: () => imAuto(i => ({ arm: 'nase', mund: i === 2 ? 'offen' : 'zu', kopf: 'vorn', takt: 4 })),
  verstreut: () => nebenAuto(() => ({ kopf: 'hoch' })), raus: () => nebenAuto(() => ({ kopf: 'r', mund: 'offen' })),
  klappe: () => ANKLAPPE(i => szene() === 'eis' ? { arm: 'loeffel', kopf: i < 3 ? 'r' : 'l', mund: 'laechel' } : { arm: 'loeffel', kopf: 'hoch' }),
  zeigen: () => ANKLAPPE(i => ({ arm: 'zeig', zeig: i === 4 ? [-1.02, .34] : i === 3 ? [-.95, .2] : null, kopf: i > 2 ? 'l' : 'r', mund: 'laechel' })),
  loeffel: () => ANKLAPPE(i => ({ arm: 'zeig', zeig: i < 3 ? [1.1, -.08] : [-.8, -.08], loeffel: true, kopf: i < 3 ? 'r' : 'l', mund: 'offen' })), // all of them into the same tub
  stirn: () => ANKLAPPE(() => ({ arm: 'kopf', zu: true, mund: 'zu' })),
  wiese: () => { const o = i => ({ sitzt: 2, mund: 'laechel', kopf: ['r', 'l', 'vorn', 'r', 'l'][i], zu: i === 3, barfuss: i === (szene() === 'eis' ? 2 : 1) }), q = szene() === 'eis' ? steht([-6.8, -5.7, -4.6, 1.55, .75], [1.1, .7, 1.2, .5, 1.2], o, { x: -7.7, z: .2, sitzt: 2 }) : steht([-4, 3.9, 5, 6.1, 7.2], [.5, 1.1, .8, 1.2, .7], o, { x: -5.8, z: .2, sitzt: 2 }); return q; },
  reihe: () => steht(REIHE.x, REIHE.z, i => ({ kopf: 'l', gross: REIHE.gross[i] }), { x: 3.49, y: .3, z: .1 }),
  ampel: () => steht([1.6, -2.15, 6.45, 7.1, -3], [-.1, 0, .3, .7, .8], i => ({ kopf: i < 2 || i === 4 ? 'r' : 'l' }), { x: -4.1, z: .1 }),
  schritt: () => { const q = FORM.ampel(); q.p.forEach((o, i) => { o.x += o.x > .7 ? -.35 : .35; o.z += .25; o.kopf = o.x > .7 ? 'l' : 'r'; }); return q; },
  hoch: () => { const q = Q.form ?? FORM.ampel(); return { ...q, p: q.p.map(o => ({ ...o, kopf: 'hoch' })) }; },
  rennt: () => imAuto(() => ({ arm: 'lenkrad', kopf: 'schraeg' })),
  // one stacks jars, one cleans his car, two sit at the table under the sunshade, the boy lies in the grass
  gemuetlich: () => { const X = [autoX(0) + .7, autoX(1) + .2, autoX(2) + .1, autoX(3) + .6, autoX(4) + .4]; return steht(X, [.6, -.3, .8, .7, 1.2], i => [{ arm: 'loeffel', mund: 'laechel' }, { arm: 'zeig', kopf: 'l', mund: 'laechel' }, { sitzt: 2, mund: 'laechel', kopf: 'l' }, { sitzt: 2, mund: 'laechel', kopf: 'r' }, { sitzt: 2, zu: true, mund: 'laechel', barfuss: true }][i], { x: -23.8, z: .3, sitzt: 2 }); }
};
const hinten = (o, zack) => { L().hinten.stell(o ? { ...GANZ, da: true, ...o } : { da: false }, zack); r().fern.koepfe(!o); };
/* a person in a car hangs in its window and nods with it */
const zeig = (zack, dx = 0) => { Q.form.p.forEach((o, i) => L().stell(i, { ...GANZ, ...o, ...(o.sitzt === 1 ? { in: r().autos[i].kopf, x: 0, z: 0 } : { x: o.x + dx }) }, zack)); hinten(Q.form.hinten && { ...Q.form.hinten, x: Q.form.hinten.x + dx }, zack); };
/* all the same at once */
const alle = (o, zack) => { Q.form.p.forEach(p => Object.assign(p, o)); zeig(zack); };
async function menge(w, zack) {
  if (w === 'luft') { if (zack) return; still(); alle({ mund: 'offen' }); for (const n of FIG) if (f(n).g.visible) f(n).setz({ sq: -.05 }); if (!await ruhe(.55)) return; alle({ mund: 'zu' }); for (const n of FIG) f(n).setz({ sq: 0 }); return ruhe(.25); } // they had held their breath
  const vor = Q.formName; Q.formName = w; if (w === 'loeffel') r().wagen.wanne(true); const neu = FORM[w](), tuer = { sitzen: false, eigen: false, laecheln: false, gerade: false, starr: false, ruhig: false, rennt: false, gemuetlich: false }[w] ?? true, A = r(), fertig = () => { Q.form = neu; zeig(true); if (!tuer || ['verstreut', 'raus'].includes(w)) A.tueren(tuer, null, true); }; // whoever stands at the hatch has left his door open
  if (w === 'gemuetlich') A.gemuetlich(true, zack); L(); if (zack) { fertig(); if (['starr', 'ruhig'].includes(w)) lehneSteht(w, true); if (w === 'gemuetlich' && Q.platz.LEHNE) { Q.platz.LEHNE = { x: LASTER, z: .7 }; ordne(); } return; }
  still(); if (vor === 'starr' || vor === 'eigen') A.dinge.starr(false);
  if (w === 'gerade') { Q.form = neu; const los = [['l', 'laechel'], ['vorn', 'zu'], ['l', 'zu'], ['r', 'laechel'], ['vorn', 'zu']]; neu.p.forEach((_, i) => L().stell(i, { kopf: los[i][0], mund: los[i][1], arm: 'ab', sitzt: 1 }, true)); if (!await ruhe(.45)) return; zeig(true); fx.klack(-.1); A.autos.forEach(a => a.nickt?.(1.4)); return; } // one jerk, all of them the same
  if (w === 'verstreut') { A.tueren(true, 'kette', false); neu.p.forEach((o, i) => { o.kopf = i % 2 ? 'l' : 'r'; }); Q.form = neu; const dran = neu.p.map((_, i) => i); for (const i of dran) { fx.klack(-.25 - i * .12); L().stell(i, neu.p[i], true); if (!await ruhe(.16)) return; } hinten(neu.hinten, true); await ruhe(.35); neu.p.forEach(o => { o.kopf = 'hoch'; }); zeig(); return; } // noses in the air: they sniff
  if (w === 'raus') { A.tueren(true, 'knall', false); fx.tuerknall(); fertig(); A.autos.forEach(a => a.nickt?.()); B.beben(1); if (szene() === 'durchsage' && Q.platz.LEHNE) f('LEHNE').setz({ lookX: 1 }); return ruhe(.6); }
  if (w === 'klappe' && Q.schuss === 'wagen11') { Q.form = neu; fx.trappel?.(); await lauf(8, p => zeig(true, -9 * (1 - weich(p)))); zeig(); fx.klack(-.3); return; }
  if (w === 'zeigen') { // the look goes round once and is back where it began
    Q.form = { ...neu, p: neu.p.map((o, i) => ({ ...o, arm: 'ab' })) }; const o = f('OPA'); for (let i = 0; i < 5; i++) { Q.form.p[i] = neu.p[i]; L().stell(i, neu.p[i]); o.setz({ ...LAUNE.stutzt, lookX: Math.max(-1, Math.min(1, (neu.p[i].x - o.Z.x) / 2)), lookY: -.3 }); if (!await ruhe(.18)) return; } o.setz({ lookX: -1 }); return; }
  if (w === 'stirn') { for (const s of [.3, .2, .13]) { alle({ mund: 'offen', arm: 'loeffel' }); if (!await ruhe(s)) return; alle({ mund: 'zu', arm: 'zeig' }); fx.klack(-.2); if (!await ruhe(s * .8)) return; } Q.form = neu; zeig(true); f('LEHNE').setz({ lookX: -1, lid: .3 }); return; }
  if (w === 'wiese') { for (let i = 0; i < 5; i++) { L().stell(i, neu.p[i]); if (!await ruhe(.12)) return; } Q.form = neu; zeig(); fx.pfumpf?.(.3); return; }
  if (w === 'starr') { lehneSteht(w, false); Q.form = neu; neu.p.forEach((_, i) => { Object.assign(L().p[i].o, { eis: false }); }); zeig(true); A.dinge.starr(true); fx.klack(0); return; } // in one and the same moment, without a last swing
  if (w === 'schritt') { fertigOhneTuer(neu); fx.stapf?.(0); B.beben(.4); return ruhe(.3); }
  if (w === 'rennt') { fx.trappel?.(); Q.form.p.forEach((o, i) => { o.z = .1 + i * .05; }); alle({ sitzt: 0, zu: false, mund: 'offen', kopf: 'l', arm: 'ab' }, true); /* behind the child, never across it */ if (Q.form.hinten) Object.assign(Q.form.hinten, { sitzt: 0, z: .05 }); zeig(true); if (!await ruhe(.12)) return; if (!await lauf(7, p => zeig(true, -14 * p * p))) return; return fertig(); }
  if (w === 'sitzen' && vor === 'reihe') { alle({ mund: 'laechel' }); if (!await ruhe(.5)) return; return fertig(); }
  if (['starr', 'ruhig'].includes(w)) lehneSteht(w, false);
  if (w === 'gemuetlich' || w === 'sitzen' || w === 'reihe' || w === 'raus') return fertig(); fertigOhneTuer(neu);
}
const fertigOhneTuer = neu => { Q.form = neu; zeig(false); };
/* Lehne stands beside his lorry like a chair. When all freeze he does too, and the bird on his shoulder; when all scratch, only the bird does */
function lehneSteht(w, zack) { const l = f('LEHNE'); l.starr = w === 'starr'; l.atem = w === 'starr' ? 0 : 1; if (w === 'starr' && Q.vogel) l.vogel('starr'); if (w === 'ruhig') { halte('LEHNE', { ...pose('LEHNE', 'stramm'), ...reicht('LEHNE', 'armR', l.Z.x + .12, (l.headY + .5) * l.g.scale.y) }, zack); if (Q.vogel) l.vogel('kratzt'); } }
const ZIEL = { schild: [6.1, .2], autos: [-16, 0], knopf: [3.85, .1], dach: [-2.4, .9], ampel: [3.2, 1] };
function koepfe(w, zack) {
  const wen = w === 'HELD', [x, y] = wen ? [f('HELD').Z.x, -.5] : ZIEL[w]; if (Q.setzt && w === 'schild') { Q.setzt = false; halte('OPA', null); stell(f('OPA'), { ...gerade, ...RUHE.OPA }, zack); } if (w === 'schild') legFunkHin(zack); if (!zack) R.stille();
  for (const n of figs()) if (!(wen && n === 'HELD') && f(n).g.visible) stell(f(n), { lookX: Math.max(-1, Math.min(1, (x - f(n).Z.x) * .8)), lookY: y }, zack); if (wen) stell(f('HELD'), { ...LAUNE.stutzt, lookX: 0, lookY: 0 }, zack);
  if (Q.nachhall) { Q.nachhall = false; if (!zack) { fx.droehn(.7); B.beben(1.3); r().voegel('weg', false, 1); r().autos.forEach(a => a.nickt?.()); } } // it arrives at the end of the row: the cars jump, the other birds fly up
  if (w === 'dach' && Q.form && ['ruhig', 'starr', 'eigen'].includes(Q.formName)) { Q.form = FORM.sitzen(); Q.formName = 'sitzen'; zeig(true); }
  if (!Q.form) return; Q.form.p.forEach(o => { const dx = x - o.x, fern = Math.abs(dx) > 6; o.kopf = (w === 'dach' || w === 'ampel') && (!fern && o.sitzt !== 1 || szene() === 'durchsage' && w === 'dach' && o.sitzt === 1) ? 'hoch' : Math.abs(dx) < .7 ? 'vorn' : dx > 0 ? 'r' : 'l'; }); zeig(zack);
}

/* ---------- what is held ---------- */
function nimmFunk(zack) { const h = f('HELD'); Q.funkHand = true; r().funk.zu(h.handR, zack); haltungen(zack); if (!zack) { h.impuls({ nod: .05 }); fx.klack(.1); } }
function legFunkHin(zack) { if (!Q.funkHand) return; Q.funkHand = false; r().funk.zu(null, zack); haltungen(zack); if (!Q.klappe && !Q.telefon) stell(f('HELD'), RUHE.HELD, zack); }
function muetze(an, zack) { f('OPA').muetzeAb(an, zack); }
/* polite to everybody: off, a bow, on again. bleibt: he keeps it in his hand */
async function gruss(bleibt, zack) { const o = f('OPA'); if (zack) { muetze(bleibt); return; } still(); muetze(true); o.setz({ ...LAUNE.froh, nod: -.14, lookY: -.3 }); o.impuls({ sq: -.04 }); if (!await ruhe(.5)) return; o.setz({ nod: 0, lookY: 0 }); if (!bleibt) muetze(false); await ruhe(.16); }

/* ---------- Opa ---------- */
const OPA = {
  async setzen(zack) { Q.setzt = true; const p = pose('OPA', 'setzen'); if (zack) return halte('OPA', p, true); still(); if (!await daSein('OPA')) return; halte('OPA', p, false); fx.knarz?.(-.1); await ruhe(.3); }, // halfway down, and there he stays
  muetze(zack) { const s = szene(); f('OPA').grussLinks = !!Q.imWagen || INNEN.has(Q.schuss); const g = gruss(s === 'weste', zack); return s === 'reihe' ? undefined : g; }, // beside the hen the cap goes to the other side. In front of the hen he greets while he speaks
  haende(zack) { Q.haende = true; halte('OPA', pose('OPA', 'haendeWeg'), zack); }, // to be on the safe side
  async kniet(zack) { Q.kniet = true; const p = pose('OPA', 'kniet'); if (zack || !f('OPA').g.visible || szene() === 'gerecht') return halte('OPA', p, true); still(); if (!await daSein('OPA')) return; halte('OPA', p, false); await ruhe(.35); }, // in `gerecht` it happens in the cut
  async ruehrt(zack) { const o = f('OPA'), q = Q; r().topf(true, zack); Q.ruehrt = true; const los = () => { if (Q !== q || !Q.ruehrt) return; o.traegt('kelle'); o.ruehrt(true); stell(o, { ...POSE11.OPA.ruehrt }, zack); }; if (!zack && Q.wischt) { Q.wischt.then(los); return; } los(); }, // while he speaks he still wipes
  async schaut(zack) { const o = f('OPA'), p = pose('OPA', 'schaut'); Q.schaut = true; Q.ruehrt = false; o.ruehrt(false); if (zack) { halte('OPA', p, true); o.gruen(true); return; } still(); o.setz({ ...LAUNE.stutzt, lookX: -.8, lookY: -1, nod: -.12, lean: .16 }); if (!await ruhe(.45)) return; o.setz({ nod: 0, lean: .04, lookX: .3, lookY: 0 }); if (!await ruhe(.3)) return; halte('OPA', p, false); if (!await ruhe(.3)) return; o.gruen(true); await ruhe(.2); }, // into the pot, and once more, from the hip and over the rim. The sentence goes into the pot
  async kelle(zack) { const o = f('OPA'); r().topf(true, true); r().topf.gruen(true); Q.ruehrt = false; o.traegt('kelle'); o.ruehrt(false); halte('OPA', pose('OPA', 'kelle'), zack); Q.tropft = true; Q.schaut = false; o.gruen(false); if (zack) return; still(); o.setz({ ...LAUNE.froh, lookY: .5 }); if (!await ruhe(.25)) return; if (Q.tropft) o.tropft(true); },
  async waffel(zack) { const o = f('OPA'); Q.waffel = true; o.traegt('waffel'); o.klecks(true); halte('OPA', pose('OPA', 'waffel'), zack); if (zack) return; o.setz({ nod: -.1, lean: -.06 }); spaeter(.5, () => o.setz({ nod: 0, lean: 0 })); },
  async verbeugt(zack) { const o = f('OPA'); if (zack) return; still(); muetze(true); halte('OPA', pose('OPA', 'verbeugt'), false); Q.verbeugt = true; if (!await ruhe(.8)) return; spaeter(1.2, () => { Q.verbeugt = false; halte('OPA', null); muetze(false); o.setz({ ...gerade, ...RUHE.OPA }); }); },
  async hoert(zack) { const h = f('HELD'); Q.hoert = true; const x = h.Z.x - 1.75; if (zack) { hin('OPA', { x, z: .7 }); Q.platz.OPA = { x, z: .7 }; } else { still(); geht('OPA', x, .7, .3); } halte('OPA', pose('OPA', 'hoert'), zack); }
};
/* the cap goes back on and the spoon stops dripping as soon as something else begins */
const entspannt = zack => { const o = f('OPA'); if (Q.haende) { Q.haende = false; halte('OPA', null); stell(o, RUHE.OPA, zack); } if (Q.schaut) { Q.schaut = false; o.gruen(false); halte('OPA', null); stell(o, { ...gerade, ...RUHE.OPA }, zack); } if (Q.verbeugt) { Q.verbeugt = false; halte('OPA', null); stell(o, gerade, zack); } if (Q.tropft) { Q.tropft = false; o.tropft(false); r().topf.gruen(false); halte('OPA', null); stell(o, RUHE.OPA, zack); } if (Q.hoert) { Q.hoert = false; halte('OPA', null); stell(o, { ...gerade, ...RUHE.OPA }, zack); } };

/* ---------- Lehne ---------- */
const LEHNE = {
  vogel() { Q.vogel = true; f('LEHNE').vogel('sitzt'); },
  stapel() { f('LEHNE').stapel(true, true); Q.stapelArm = true; r().stuhl(false); }, // the folding chair is put away behind the child: from now on there are chairs enough
  /* He speaks to where the face of a foreman would be. Then the look climbs down, step by step */
  async sucht(zack) { const l = f('LEHNE'), h = f('HELD'); if (zack) { l.suchtX = Math.sign(h.Z.x - l.Z.x) * .7; l.sucht(1); return; } still(); l.suchtX = Math.sign(h.Z.x - l.Z.x) * .7; l.sucht(0); h.setz({ ...LAUNE.stutzt, lookX: Math.sign(l.Z.x - h.Z.x), lookY: 1 }); if (!await ruhe(.6)) return; for (const p of [.25, .5, .75, 1]) { l.sucht(p); if (!await ruhe(.25)) return; } },
  async abstellen(zack) { const l = f('LEHNE'), x = 1.8, neben = { x: 3.95, z: .7 }; Q.stapelArm = false; if (zack) { l.stapel(false, true); r().stapel(true, true); Q.platz.LEHNE = neben; ordne(); return; } still(); await daSein('LEHNE'); if (!await geht('LEHNE', x, .35, .3)) return; l.setz({ lean: .08 }); if (!await ruhe(.12)) return; l.stapel(false); r().stapel(true, false); fx.rums(); B.beben(.5); l.setz({ lean: 0 }); await geht('LEHNE', neben.x, neben.z, .5); l.setz({ lookX: -1, lookY: -.2 }); },
  async richtet(zack) { if (zack) return; const l = f('LEHNE'); for (const s of [1, .35]) { if (!await ruhe(.2)) return; l.fuss(s); if (!await ruhe(.1)) return; r().stapel(true, false, s); fx.knarz?.(.2); } await ruhe(.2); }
};

/* ---------- the loudspeaker on the roof ---------- */
const laut = () => Q.mikro && Q.klappe === 'HELD';
/* He has whispered into the microphone. Half a second of nothing, and then the whole meadow hears it */
async function droehnt(zack) { const A = r(); if (zack) { A.voegel('weg', true); return; } const h = f('HELD'), o = f('OPA'), da = Q.formName; still(); if (!await ruhe(.4)) return; B.schuss(einstellung11('dach11', true), true); if (da) { Q.form = FORM.sitzen(); zeig(true); } A.wagen.droehnt(.62); B.beben(1.6); Q.nachhall = true; A.dinge.laut(); if (!await ruhe(.3)) return; A.voegel('weg', false, 0); for (const v of [1.2, 1, .8, .6]) { if (!await ruhe(.45)) return; B.beben(v); } o.setz({ ...LAUNE.schreck, lookX: -.2, lookY: 1 }); h.setz({ ...LAUNE.schreck, lookX: -1, lookY: -.6 }); await ruhe(.9); } // and only now the child looks at what it has in its hand

/* ---------- the line begins to be typed, and the line has been typed ---------- */
export function getippt11(t, zack) {
  if (/^Pst, Opa/.test(t)) { Q.gesteHeld = pose('HELD', 'fluestert'); haltungen(zack); } if (/^Stimmt, Opa/.test(t)) stell(f('OPA'), { ...LAUNE.stutzt, lookX: .8, lookY: -.3 }, zack);
  if (/^Dann dürft ihr/.test(t)) { Q.gesteHeld = pose('HELD', 'zeigt'); haltungen(zack); }
}
export async function nachZeile11(t, zack) {
  if (/^Pst, Opa/.test(t)) { await droehnt(zack); Q.gesteHeld = null; haltungen(zack); } else if (laut() && !zack) { r().wagen.droehnt(.35); }
  if (Q.gesteHeld && /^Dann dürft/.test(t)) { Q.gesteHeld = null; haltungen(zack); if (!zack) f('HELD').setz(RUHE.HELD); }
  if (/^Stimmt, Opa/.test(t)) { const o = f('OPA'); if (!zack) { o.leckt(); fx.plopp?.(); await ruhe(.3); } o.klecks(false); }
}

/* ---------- instead of the duck: the hen is on the radio, and nobody is so rude as to interrupt ---------- */

const huhnMal = { nr: null, n: 0 }; // from the second time on the evening goes on faster
/* o.leise: at night, nothing bangs. o.licht: called when the hen is in the picture */
export async function ablenkung11(o = {}) {
  const q = Q, vor = Q.flaeche ?? Q.schuss, stelle = Q.einstellung ?? einstellung11, g = henne(); if (!o.leise) { fx.rums(); B.beben(1); } R.stille(true); await warte(.25); if (Q !== q) return; Q.ente = true; B.schuss(einstellung11('huhn11', true), true); o.licht?.(); g.funk(true, true); fx.funk?.();
  await R.sag('OPA', 'prueft', HUHN.frage); B.st.sus = .75; await tippe(HUHN.tippt, { verdacht: 0, milde: true, start: 'Schnell, sag etwas!', fuss: 'Schnell, sag etwas!' }); R.stille(true); if (!Q.schlaeft) g.nickt(); fx.gack?.(); const oft = huhnMal.nr === laufend() ? ++huhnMal.n : (huhnMal.nr = laufend(), huhnMal.n = 1); if (oft === 1) await warte(.7); await R.sag('OPA', 'glaubt', HUHN.antwort, { weiter: oft === 1 }); R.stille(true); B.st.sus = 0;
  if (Q !== q) return; g.funk(false, true); B.schuss(stelle(vor, true), true); Q.ente = false;
}
const henne = () => { const K = r().kabine; if (!r().huhn11) { const h = r().huhn11 = huhn(); K.sitz.HUHN.add(h.g); } return r().huhn11; };

/* Seen from the meadow the hen sits in the side window of the cab, as in every scene. While the child leans out of it there is no room */
function nest() { const g = henne().g, aussen = !INNEN.has(Q.schuss) && !Q.imWagen; (aussen ? r().g : r().kabine.sitz.HUHN).add(g); g.position.set(...aussen ? [-.93, 1.98, -1.2] : [0, 0, 0]); g.scale.setScalar(aussen ? .56 : 1); }
/* ---------- the shots ---------- */
export function einstellung11(name, zack) {
  if (!SCHUSS11[name] || !hier()) return name; const S = SCHUSS11[name]; if (!zack && Math.abs(S[0] - (SCHUSS11[Q.schuss] ?? S)[0]) > 6) R.stille(true); /* a bubble does not come along to another place */ if (!zack) for (const b of document.querySelectorAll('#blasen .weg')) b.remove(); /* and one that is just fading belongs to the old picture */ Q.schuss = name; if (Q.kniet && name === 'ampel11') { Q.kniet = false; halte('OPA', null); stell(f('OPA'), { ...gerade, ...RUHE.OPA }, zack); } r().ampel.rotlicht(name === 'lehne11'); r().tasche.zeigt(name === 'tasche11'); r().kasten.hand(name === 'druck11' ? Q.finger ?? 0 : 0, true); r().funk.imBild(!INNEN.has(name)); Q.imSitz = name === 'huhn11' ? null : { reihe: 'OPA' }[szene()]; if (Q.huhnFunk && !INNEN.has(name)) { Q.huhnFunk = false; henne().funk(false, true); } r().dinge.weg(); if (name === 'loeffel11') r().dinge.stern(true); if (!zack) for (const b of document.querySelectorAll('#griffe .urteil, #griffe .stempel')) if (NAH.has(name) || INNEN.has(name)) b.remove(); r().kabine.gurte(!!Q.imWagen); nest(); ordne();
  if (name === 'kabine11' && Q.zettel) { Q.zettel = false; const h = f('HELD'); if (!zack) { h.setz({ ...LAUNE.neutral, lookX: -.4, lookY: -.8 }); spaeter(.6, () => { if (Q.schuss === 'kabine11') h.setz({ lookX: 1, lookY: .2 }); }); } }
  if (f('HELD').mund === 'klein') f('HELD').sagMund('zu');
  if (name === 'weste11') { Q.zettel = false; const h = f('HELD'); if (!zack) { h.setz({ ...LAUNE.neutral, lookX: -1, lookY: .1, nod: 0 }); spaeter(.6, () => h.setz({ lookX: 0, lookY: -1, nod: -.1 })); spaeter(1.15, () => { if (Q.schuss === 'weste11') { h.setz({ browY: -.02, browA: .34, lid: .22 }); h.sagMund('klein'); } }); } } // to the van, then slowly down to the waistcoat, and only then the mouth gets small
  stimmen(); return Object.assign([...S], { name });
}
export function nachAuf11(a) { // z and x of the entrance are where he stands from now on, the hatch and the cab are left
  const n = a[0]; if (!figs().includes(n)) return; if (n === 'KURZ') f(n).faehrt(false); const zz = a.find(q => q.startsWith('z=')), z = zz ? +zz.slice(2) : f(n).g.position.z, x = +a[1]; Q.imWagen = false; if (Q.klappe === n) Q.klappe = null; Q.platz[n] = { x, z }; halte(n, null); const l = f(n); if (n === 'HELD') l.arm11 = pick(RUHE.HELD, 'R'); l.sofort({ ...RUHE[n], y: 0 });
  if (n === 'LEHNE') { l.stapel(!!Q.stapelArm, true); if (szene() !== 'weste') r().stapel(true, true); if (!Q.stapelArm) stell(l, pose('LEHNE', 'ruhe'), true); }
}
/* he is stirring, licking, bowing or taking off his cap: his arms are on their way */
export const starr11 = () => { const o = f('OPA'), k = z => Math.round((z ?? 0) * 100) / 100; return [k(o.Z.x), k(zielZ('OPA') ?? o.g.position.z), k(o.Z.hocke), k(o.Z.knie), +(!!o.ab && !Q.verbeugt) /* a bow passes by itself */, o.art ?? ''].join(); }; // what stands still of him meanwhile
export const unruhig11 = () => { const o = f('OPA'); return !!(o.ruehrend || o.leckZeit >= 0 || Q.verbeugt || o.grussZeit >= 0); };
/* On which side the paper keyboard hangs: not over a head, a hand or the thing the line is about. Asked once, when it comes up */
export const tastenSeite11 = t => {
  if (!hier() || Fl.offen()) return ''; const W = innerWidth, H = innerHeight, b = t.offsetWidth, y1 = t.offsetTop + t.offsetHeight, y0 = t.offsetTop, frei = schutz(true).map(([a, c, u, o, z, s = 1.5]) => { const [x0, v] = B.punkt(a, u, z), [x1, w] = B.punkt(c, o, z); return [x0, x1, w, v, s === 2.5 ? 10 : s]; });
  for (const q of document.querySelectorAll('.blase')) { const k = q.getBoundingClientRect(); frei.push([k.left, k.right, k.top, k.bottom, 40]); }
  const last = x => frei.reduce((s, [a, c, o, u, k]) => s + Math.max(0, Math.min(c, x + b) - Math.max(a, x)) * Math.max(0, Math.min(u, y1) - Math.max(o, y0)) * k, 0); return [['links', W * .035], ['rechts', W * .965 - b], ['mitte', (W - b) / 2]].map(([n, x]) => [last(x), n]).sort((a, c) => a[0] - c[0])[0][1];
};
tastenSeite(tastenSeite11);
export const zielZ = n => hier() ? wandert.get(f(n))?.z : undefined;

export const befehle11 = {
  umbau: (a, zack, regie) => umbau(a[0], zack, befehle11.ort, regie),
  ort(a, zack, regie) { regie.ort(a); Q.genutzt = true; const A = r(); A.stunde(A.zeit); if (!Object.getOwnPropertyDescriptor(A, 'schutz')?.get) Object.defineProperty(A, 'schutz', { get: schutz, configurable: true }); A.ampel.setz('rot', true); A.funk.zu(null, true); A.funk.lampe(false); A.voegel('sitzen', true); A.weste(szene() === 'rot' || szene() === 'weste'); henne().schlaeft(false, true); henne().funk(false, true); B.licht(0, 2.6, .9, 1); if (zack || !B.st.hell) B.st.hell = 1; if (['reihe', 'eis', 'durchsage', 'gerecht', 'spaeter', 'stoerung']
    .includes(szene())) A.stapel(true, true); A.stuhl(['rot', 'weste'].includes(szene())); A.topf(['spaeter', 'stoerung'].includes(szene())); /* where it stood last */ A.kabine.schluessel(szene() !== 'rot', true); /* it hangs on its hook until the end */ menge('sitzen', true); stimmen(); },
  licht(a, zack, regie) { regie.licht(a); if (a[0] === 'aus') B.st.hell = B.st.hellZ; },
  kostuem(a) { const an = a[0] === 'weste'; if ((f('HELD').kostuem === 'weste') !== an) f('HELD').weste(an, true); if (a[0] === 'weste') r().weste(false); },
  auf(a, zack, regie) { const n = a[0], g = regie.auf(a); if (zack || a[2] === 'sofort' || !hier()) { ordne(); return g; } const o = Q.platz[n], [l, re] = rand(o.z), links = a.includes('von=links'), x0 = links || Math.abs(o.x - l) < Math.abs(re - o.x) ? l - 1.2 : re + 1.2; hin(n, { x: x0, z: o.z }); g.g.visible = true; geht(n, o.x, o.z, Math.min(links ? 2 : 1.2, Math.max(.6, Math.abs(o.x - x0) / 4.5))); if (n === 'LEHNE' && Q.stapelArm) for (const m of ['OPA', 'HELD']) f(m).setz({ ...LAUNE.stutzt, lookX: -1, lookY: .9 }); /* a tower comes walking, and the looks follow it */ if (!links) return szene() === 'stoerung' ? undefined : daSein(n); /* there he comes while Opa speaks */ for (const m of ['OPA', 'HELD']) spaeter(m === 'OPA' ? .85 : 1.25, () => f(m).setz({ lookX: 1 })); return ruhe(.7); },
  /* Within the picture he walks, at most a few steps. Everything else has happened when the next picture shows it */
  rueck(a, zack) {
    const n = a[0], zz = a.find(q => q.startsWith('z=')), x = +a[1], alt = platz(n), z = zz ? +zz.slice(2) : Q.platz[n]?.z ?? (n === 'OPA' ? .8 : n === 'LEHNE' ? .7 : 1); entspannt(zack); if (Q.kniet && n === 'OPA') { Q.kniet = false; halte('OPA', null); } if (n === 'HELD' && x > 2) legFunkHin(zack);
    const war = Q.klappe === n || Q.imWagen; if (Q.klappe === n) Q.klappe = null; Q.imWagen = false; if (n === 'LEHNE' && x === LASTER) halte('LEHNE', pose('LEHNE', 'stramm'), true); else if (n === 'LEHNE') { const an = szene() === 'durchsage' && Q.formName === 'raus'; halte('LEHNE', an ? pose('LEHNE', 'loeffel') : null, true); if (!an && !Q.stapelArm) stell(f('LEHNE'), RUHE.LEHNE, zack); f('LEHNE').loeffel(an); f('LEHNE').starr = false; f('LEHNE').atem = 1; if (Q.vogel) { Q.vogel = false; f('LEHNE').vogel('aus'); } }
    const da = !zack && !war && alt && !NAH.has(Q.schuss), hier = sichtbar(alt?.x ?? 99, z), dort = sichtbar(x, z); if (n === 'OPA' && x === 2.6 || n === 'HELD' && x === 1.3) zack = zack || NAH.has(Q.schuss) || szene() === 'gerecht';
    if (Q.schuss === 'tafel11') Q.anTafel = true; if (!zack && Q.schuss === 'tafel11') { const [l] = rand(z); hin(n, { x: l - .9, z: .5 }); f(n).g.visible = true; Q.anTafel = true; const g = geht(n, .95, .5, .5); Q.platz[n] = { x, z }; return g; }
    if (da && hier && dort) { still(); const g = geht(n, x, z); return Math.abs(x - alt.x) > 1.6 ? g : undefined; } Q.platz[n] = { x, z }; if (!zack || true) { const a = f(n); wandert.delete(a); ordne(); }
  },
  ampel(a, zack) { if (a[0] !== 'flackert') { r().ampel.setz(a[0], zack); return; } if (zack) return r().ampel.setz('rot', true); still(); r().ampel.flackert(); },
  async hell(a, zack) { B.licht(0, 2.6, .9, zack ? 1 : 0); if (zack) { B.st.hell = 1; return; } await lauf(12, p => { B.st.hellZ = B.st.hell = p; }); B.st.hellZ = 1; },
  kabine() { Q.imWagen = true; Q.platz = {}; ordne(); },
  async fenster(a, zack) {
    const h = f('HELD'), g = r().funk.g; if (zack) { Q.fenster = true; return ordne(); } still(); B.schuss(einstellung11('wagen11', false)); Q.fenster = true; haltungen(false); if (!await ruhe(.25)) return; const p0 = g.position.clone(), ziel = wo(h.handR); // hand over hand
    for (let i = 1; i <= 3; i++) { h.setz(i % 2 ? { armR: .5, foreR: -.6, armL: -.2, foreL: .9 } : { armR: .9, foreR: .4, armL: -.7, foreL: .2 }); h.impuls({ lean: -.05 }); fx.wusch(0); if (!await lauf(3, q => { const e = (i - 1 + weich(q)) / 3; g.position.set(p0.x + (ziel.x - .1 - p0.x) * e, p0.y + (ziel.y - p0.y) * e + Math.abs(Math.sin(e * 9.4)) * .12, p0.z + (ziel.z + .3 - p0.z) * e); })) return; } nimmFunk(false);
  },
  funk(a, zack) { (a[0] === 'weg' ? legFunkHin : nimmFunk)(zack); },
  /* the shadows get longer behind the closed curtain */
  zeit(a) { r().stunde(a[0]); },
  huhn(a, zack) { const h = henne(); if (a[0] === 'funk') { if (zack) return; Q.huhnFunk = true; h.funk(true, false); fx.klack(.1); return; } if (a[0] === 'schlaeft') { Q.schlaeft = true; h.schlaeft(true, zack); } else h.schaut(true, zack); },
  klappe(a, zack) { const n = a[0]; entspannt(zack); Q.klappe = n; if (n === 'HELD') { Q.ruehrt || 0; } ordne(); if (n === 'OPA') stell(f('OPA'), RUHE.OPA, true); },
  stimme(a) { if (a[1] === 'funk') { Q.funkStimme = true; klangfarbe('DRÜBEN', { hoch: 620, tief: 3400 }); } else { Q.kurzStimme = a[1]; klangfarbe('KURZ', a[1] === 'hoerer' ? { hoch: 520, tief: 3600 } : null); if (a[1] === 'wagen') kurzDa(); } stimmen(); },
  async schluessel(a, zack) { if (zack) return r().kabine.schluessel(true, true); still(); if (!await ruhe(.25)) return; f('OPA').setz({ ...LAUNE.froh, armR: 1.6, foreR: 1.1, lookX: .6, lookY: .6 }); await r().kabine.schluessel(true, false); if (!await ruhe(.45)) return; f('OPA').setz(RUHE.OPA); },
  /* From close by: the word hops from window to window, then the levers tip up. `hinten`, from far away: the last ones are only heard */
  async welle(a, zack) {
    if (zack) return; const D = r().dinge, P = Q.form.p; still();
    if (a[0] === 'hinten') { for (let i = 4; i < 11; i++) { fx.ratsch(.62 - (i - 4) * .08, -.5 - i * .04); r().autos[i]?.nickt(); if (!await ruhe(.15)) return; } alle({ kopf: 'vorn', mund: 'laechel' }); return; }
    for (let i = -1; i < 4; i++) { if (P[i]) { P[i].kopf = 'l'; P[i].mund = 'offen'; } if (P[i + 1]) P[i + 1].kopf = 'r'; zeig(); const q = Q; await D.zeit(i); if (Q !== q) return; if (P[i]) { P[i].kopf = 'vorn'; P[i].mund = 'laechel'; } } D.zettelWeg(); zeig(); if (!await ruhe(.25)) return;
    for (let i = 0; i < 4; i++) { D.hebel(i); if (!await ruhe(.2)) return; fx.ratsch(1 - i * .09, .4 - i * .25); r().autos[i].nickt(); if (!await ruhe(.12)) return; } await ruhe(.35);
  },
  async weste(a, zack) {
    const h = f('HELD'), o = f('OPA'), da = () => { h.weste(true, zack); r().weste(false); }; if (zack) { da(); Q.platz.HELD = { x: .9, z: .9 }; Q.platz.OPA = { x: -.4, z: .8 }; return ordne(); } still(); if (!await ruhe(.5)) return; geht('HELD', .9, .9, .45); if (!await geht('OPA', -.05, .7, .45)) return; da(); // until now one saw the waistcoat over the chair between the two
    o.setz({ ...LAUNE.froh, ...reicht('OPA', 'armR', h.Z.x + .1, 3.7), ...reicht('OPA', 'armL', h.Z.x - .5, 3.7) }); fx.wusch(1); h.setz({ ...LAUNE.stutzt, lookX: -1, lookY: .8 }); if (!await lauf(6, () => { h.faellt = 0; })) return; // held up wide open, then it drops over the head
    if (!await ruhe(.3)) return; h.impuls({ nod: -.12 }); h.setz({ sq: 0, lookX: 0, lookY: -.8 }); fx.flupp(0); o.setz(RUHE.OPA); if (!await ruhe(.5)) return; geht('OPA', -.4, .8, .3).then(() => o.setz({ lookX: 1 })); await ruhe(.2);
  },
  umdreh(a, zack) { const h = f('HELD'), rum = a[1] !== 'auf'; if (!zack) { R.stille(); h.impuls({ sq: -.06 }); fx.wusch(0); } h.ruecken(rum, zack); if (!rum) stell(h, { lookX: Math.sign((Q.platz.LEHNE?.x ?? -9) - h.Z.x), lookY: .8 }, zack); },
  lehne: (a, zack) => LEHNE[a[0]](zack),
  glockenspiel(a, zack) { r().wagen.glocke(a[0], zack); if (!zack && a[0] === 'an') { for (const n of ['OPA', 'HELD']) { f(n).setz({ ...LAUNE.stutzt, lookX: -1, lookY: .9 }); spaeter(1.1, () => f(n).setz({ lookX: n === 'OPA' ? 1 : .4, lookY: .3 })); } } if (!zack && a[0] === 'aus') { for (const n of FIG) if (n !== 'LEHNE') f(n).setz({ lookX: -1, lookY: .3 }); return ruhe(.35); } },
  opa: (a, zack) => OPA[a[0]](zack),
  leute: (a, zack) => menge(a[0], zack),
  koepfe: (a, zack) => koepfe(a[0], zack),
  blinker(a) { r().schleifen.blinker(a[0] === 'an'); },
  strauss(a, zack) { const p = r().schleifen.strauss(a[0], zack); if (zack) return; if (a[0] === 'weg') fx.wusch(0); return p; },
  async rinnsal(a, zack) { if (zack) return r().rinnsal(1, true); still(); const o = f('OPA'); o.setz({ lookX: 1, lookY: -1 }); r().rinnsal(1, false); if (!await ruhe(1)) return; o.setz({ lookX: .5, lookY: -1, nod: -.12 }); for (let i = 0; i < 2; i++) { o.impuls({ nod: .08 }); if (!await ruhe(.2)) return; } },
  async tafel11(a, zack) {
    const A = r().tafel, w = a[0]; if (w === 'leer') return A.leer(zack); if (w === 'haengt') return A.haengt('Heute: Rot.', zack); const L = w === 'rest' ? ['blau', 'banane'] : [w]; A.vor(L); if (zack) return L.forEach(x => A.wisch(x, true)); still(); const o = f('OPA'), nah = o.g.visible && sichtbar(o.Z.x), wisch = async () => {
    for (const x of L) { if (nah) o.setz({ lookX: 1, lookY: .1, ...reicht('OPA', 'armR', PLATZ11.tafel, 3) }); if (!await ruhe(.2)) return; A.wisch(x, false); if (!await ruhe(.3)) return; } if (nah) o.setz(RUHE.OPA); if (w === 'rest') fx.platsch?.();
  }; if (w === 'rest') { Q.wischt = wisch(); return; } return wisch(); // the last two under what he says
  },
  lautsprecher(a, zack) { const an = a[0] === 'an'; Q.mikro = an; r().wagen.lautsprecher(an, zack); f('HELD').traegt(an ? 'mikro' : null, 'L'); },
  /* From close by only the finger is seen (druck11), from further away the child stands there with its arm up */
  async knopf(a, zack) {
    const K = r().kasten, h = f('HELD'), nah = Q.schuss === 'druck11', arm = { ...greift('HELD', 'R', 1.1, 2.3), lookX: 1, lookY: .7 }, hand = (w, z) => { Q.finger = w; if (nah) return K.hand(w, z); };
    const druecke = () => { Q.gedrueckt = true; hand(3, false); K.druck(); spaeter(.3, () => { fx.tock(-.2, true); r().funk.lampe(true); spaeter(.3, () => r().funk.lampe(false)); }); }; // the other side is a moment later
    if (a[0] === 'klappe') { Q.gedrueckt = false; stell(h, arm, zack); if (zack) { K.klappe(true, true); return hand(2, true); } still(); K.gleich(1); Q.klappeAuf = (async () => { if (!await ruhe(.5)) return; hand(1, false); if (!await ruhe(.45)) return; K.klappe(true, false); if (!await ruhe(.6)) return; hand(2, false); for (let i = 0; i < 80 && f('DRÜBEN').redet; i++) if (!await ruhe(.05)) return; druecke(); await ruhe(.3); })(); return; } // while the other side counts
    if (a[0] === 'druck') { stell(h, arm, zack); if (zack) return hand(3, true); await Q.klappeAuf; still(); if (!Q.gedrueckt) druecke(); return ruhe(.4); } // on „Drei“
    Q.finger = 0; hand(0, true); K.gesperrt(true, zack); stell(h, { ...RUHE.HELD, ...LAUNE.schreck, lookX: 1 }, zack); // it snaps shut while he kneels down
  },
  async aufkleber(a, zack) { if (zack) return r().kasten.aufkleber(true, true); still(); const l = f('LEHNE'); await daSein('LEHNE'); halte('LEHNE', { ...reicht('LEHNE', 'armL', 4.4, 1.75, -.5), lookX: -1, lookY: -.6 }, false); if (!await ruhe(.3)) return; r().kasten.aufkleber(true, false); spaeter(.45, () => { halte('LEHNE', null); f('LEHNE').setz(RUHE.LEHNE); }); l.setz({ lookX: -1, lookY: -.6 }); await ruhe(.55); },
  async zettel(a, zack) { Q.zettel = true; if (zack) { Q.zettel = false; return; } still(); B.schuss(einstellung11('zettel11', false)); await ruhe(.9); },
  telefon11(a, zack) { const w = a[0] === 'aus' ? null : a[0], h = f('HELD'); entspannt(zack); Q.telefon = w; h.traegt(w ? 'telefon' : null, 'L'); if (w) f('OPA').traegt('kelle'); muetze(!!w && w !== 'kurz', zack); if (w === 'opa') { halte('OPA', { ...pose('OPA', 'setzen'), ...haendeRuhig, tilt: -.06, lookX: .7, lookY: -.2 }, zack); Q.hoert = true; } haltungen(zack); if (!w) stell(h, RUHE.HELD, zack); },
  /* beside Kurz: she is screwing at a small traffic light | it is well again */
  tasche(a, zack) { const t = r().tasche; if (zack || a[0] === 'schraubt') return t.setz(a[0], zack); t.gleich(a[0]); spaeter(1.9, () => t.setz(a[0], false)); }, // on „heil“
  gardine(a, zack) { if (!zack) r().gardine(); },
  /* Along the whole row, past washing lines and the sunshade, to the very last car */
  async fahrt11(a, zack) {
    kurzDa(); if (zack) { einstellung11('kurz11', true); return B.schuss(Object.assign([...SCHUSS11.kurz11], { name: 'kurz11' }), true); } still(); for (const n of ['HELD', 'OPA']) { f(n).impuls({ sq: -.05 }); f(n).setz({ lookX: -1, lookY: .1 }); } if (!await ruhe(.35)) return;
    const q = Q, S = SCHUSS11[Q.schuss] ?? SCHUSS11.ampel11, E = SCHUSS11.kurz11, D = 8, t0 = jetzt(); Q.schuss = 'fahrt'; await new Promise(fertig => { const weg = B.proBild(() => { if (Q !== q) { weg(); return fertig(); } const p = Math.min(1, (jetzt() - t0) / 1000 / D), x = S[0] + (E[0] - S[0]) * (.5 - Math.cos(p * Math.PI) / 2), an = Math.min(1, p * 5), ab = Math.max(0, p * 5 - 4), m = [x, 2.9, 11, x, 2.6, -.5], s = S.map((v, i) => { const k = i % 3 === 0 ? m[i] : v + (m[i] - v) * weich(an); return i % 3 === 0 ? k : k + (E[i] - k) * weich(ab); }); B.fahre(s); if (p >= 1) { weg(); fertig(); } }); });
    if (Q === q) { B.schuss(einstellung11('kurz11', true), true); }
  }
};
/* the last one in the row: only for the last picture. Until then one sees a wing of her car */
function kurzDa() { const k = f('KURZ'), p = wo(r().kurzSitz); k.sofort({ x: p.x, y: p.y, lookX: 0, lookY: 0 }); k.g.position.copy(p); k.g.visible = true; }

B.schritte.add(n => { for (const [a, w] of wandert) schritt(a, w); if (!hier()) return; Q.tick?.(n); const A = r(); A.leute11?.tick(n); A.huhn11?.tick(n); if (Q.formName === 'eigen' && Q.form) { eigenes(n); if (Q.schuss === 'autos11') A.dinge.wirft(n); } if (Q.funkStimme) { const an = !!f('DRÜBEN').redet; if (an !== Q.lampe) { Q.lampe = an; A.funk.lampe(an); } } });

/* the picture on the staff card */
export function bildnis11() { B.setzOrt('strasse', 'nachmittag'); r().zurueck(); r().weste(false); Q.genutzt = true; r().ampel.setz('rot', true); f('HELD').weste(true, true); B.auf('HELD', .4, { sofort: 1, z: 1 }); const h = f('HELD'); h.sofort({ ...RUHE.HELD, tilt: .05, lookX: 0, lookY: 0, lid: .1, browA: 0, browY: .02 }); h.sagMund('grins'); h.angst = 0; h.rutschZ = h.rutsch = 0; B.schuss([.4, 2.35, 7.8, .45, 2.3, 0], true); B.licht(0, 2.6, .9, 1); B.st.spotAus = false; }

/* the state in short, for the test that resumes at every line */
export const zustand11 = () => { if (szene() === 'umbau') return JSON.stringify(zustandUmbau()); const A = r(), an = m => +!!m; return JSON.stringify({ wer: figs().map(n => { const o = Q.platz[n]; return `${n[0]}${f(n).g.visible ? o && !Q.imWagen && Q.klappe !== n ? o.x.toFixed(1) + '/' + o.z.toFixed(1) : 'da' : '-'}`; }).join(' '), wagen: an(Q.imWagen), klappe: Q.klappe ?? 0, form: Q.formName ?? 0, koepfe: Q.form?.p.map(o => o.kopf + o.arm).join() ?? 0, funk: an(Q.funkHand), mikro: an(Q.mikro), telefon: Q.telefon ?? 0, schlaeft: an(Q.schlaeft), stimme: [an(Q.funkStimme), Q.kurzStimme ?? 0], haltung: ['HELD', 'OPA', 'LEHNE'].map(n => n === 'OPA' && Q.verbeugt ? 'null' : f(n).haltung11 ?? 'null').map(t => t.slice(0, 14)).join('|'), huhn: hier() && henne().art, ort: hier() && A.zustand() /* the test also looks before the street is built */ }); };

/* what the next episodes on this street need of all this. Q is a new object after every change of place, so always ask for it. An episode puts into it: figuren (who may be on the stage), einstellung, stimmen, schutz, tick, mitLeuten (are the ten in this picture?), flaeche (what is being written on) */
export const kern = { get Q() { return Q; }, NUR, NAH, INNEN, FORM, TELEFON, RUHE, FIG, pose, pick, platz, hin, ordne, geht, daSein, halte, stell, still, reicht, haltungen, ruhe, lauf, spaeter, zeig, alle, menge, gruss, am, punkt, aussen, L, rand, sichtbar, kurzDa, nimmFunk, legFunkHin, wo, steht, autoX, imAuto, gerade, schutz };
