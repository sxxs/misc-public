// Episode 9: the stage commands of the script and what the figures do. The set and its things: zimmer.js, zimmerort.js, moebel.js, the front door: daheim.js; what the figures wear and carry: figuren9.js.
// Each command gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js. A command that is missing here is the one of folge.js.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import * as R from './regie.js';
import * as Fl from './flaechen.js';
import * as Z from './zimmer.js';
import * as Dh from './daheim.js';
import * as K from './figuren9.js';
import { klemmbrettKarte } from './dach.js';
import { etikettKarte, TEXT } from './decke.js';
import { staub } from './federn.js';
import { regieKostuem } from './kostuem.js';
import { fx } from './ton.js';
import { warte, jetzt } from './uhr.js';
import { LAUNE } from './figuren.js';
import { laufend } from './folge.js';

const TAKT = 1 / 12, P = Z.PLATZ, f = n => B.fig[n], da = n => f(n).g.visible, imZimmer = () => B.ortIst() === 'zimmer', szene = () => laufend()?.szene;
let Q = {}, koerper = [], alt = new Map(); const wandert = new Map();
const an = (p, m, x, y, z) => { put(p, m, x, y, z); koerper.push(m); return m; }, weg = m => { if (m) { m.removeFromParent(); dispose(m); koerper = koerper.filter(k => k !== m); } };
/* everything this episode does to a figure is undone here: at every change of place, and when the episode is over */
export function raeume9() { if (Q.verkleidet) f('ZAHL').scheitel = 4.9;
  wandert.clear(); for (const n of Q.geschnitten ?? []) K.schnitt(f(n).g, null); for (const m of koerper) { m.removeFromParent(); dispose(m); } koerper = []; for (const [a, s] of alt) a.g.scale.copy(s); alt.clear();
  for (const k in B.fig) { const a = B.fig[k]; a.body.visible = true; a.starr = false; if (a.fest) { a.fest = null; a.sofort({ y: 0, lean: 0, sq: 0, nod: 0 }); } if (a.backen) { a.head.scale.x = 1; a.backen = false; } a.schlaeft = false; } if (Q.frei) Q.frei[0].schutz = Q.frei[1];
  for (const m of f('MUTTER')?.tasche ?? []) m.visible = true; if (Q.brett) f('KOWALKE').traegt = false; if (Q.beide) f('HELD').beide = null; if (Q.lang) Q.lang.scale.y = 1; if (Q.g) { Q.g.removeFromParent(); dispose(Q.g); } Q = {};
}
B.raeumer.add(raeume9);
const buehne = () => (Q.g ??= gruppe(B.szene()));
const lauf = async (n, g) => { const q = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== q) return false; } return true; }, ruhe = async s => { const q = Q; await warte(s); return Q === q; }, still = zack => { if (!zack) R.stille(); }, weich = p => p * p * (3 - 2 * p);
const spaeter = async (s, g) => { if (await ruhe(s)) g(); }, stell = (a, o, zack) => a[zack ? 'sofort' : 'setz'](o);
/* a posture that moods and performances leave alone, see `fest` in figuren.js */
const halte = (a, o, zack) => { a.fest = null; if (o) { a.fest = o; stell(a, o, zack); } };
/* how the arms hang when nobody wants anything of them */
const RUHE = { HELD: { armL: -.12, foreL: .12, armR: .12, foreR: -.12 }, MUTTER: { armL: -.3, foreL: .3, armR: .2, foreR: -.1 }, KOWALKE: { armL: -.25, foreL: .2, armR: .25, foreR: .2 }, SCHACHT: { armL: -.5, foreL: 1.5, armR: .3, foreR: -.6 }, ZAHL: { armL: -.3, foreL: 1, armR: .25, foreR: -.2 }, 'BRÖMMEL': { armL: -.2, foreL: .25, armR: .3, foreR: .3 }, MAMA: { armL: -.35, foreL: 1.05, armR: .25, foreR: -.25 }, IDA: { armL: -.35, foreL: .95, armR: .15, foreR: -.15 } };
const gerade = { y: 0, lean: 0, sq: 0, nod: 0, tilt: 0 };
const loesen = (n, zack, o) => { halte(f(n), null); stell(f(n), { ...gerade, ...RUHE[n], ...o }, zack); if (n === 'KOWALKE' && Q.brett?.visible) brettArm(zack); };

/* ---------- walking ---------- */
const hin = (a, x, z) => { wandert.delete(a); a.sofort({ x }); a.g.position.x = x; if (z !== undefined) a.g.position.z = z; };
/* A walk through the room. Z.x is the goal from the first moment on, so that strips and looks know where he will be. Long ways lead along the front, past everybody else. leise: on tiptoe. Resolves with true when he is there */
function geht(n, x, z, dauer, { spur, leise } = {}) {
  const a = f(n), x0 = a.P.x, z0 = a.g.position.z; z ??= wandert.get(a)?.z ?? z0; const weit = Math.abs(x - x0); dauer ??= Math.max(.4, Math.min(1.7, weit / 5.4)); spur ??= weit > 2.4 && z0 > -.6 && !['KLASSE', 'ELTERN'].includes(n) ? Math.max(1.05, z0, z) : null;
  wandert.get(a)?.fertig(false); a.setz({ x, ...(weit > .3 ? { lookX: Math.sign(x - x0), lookY: 0 } : {}) }); return new Promise(fertig => { wandert.set(a, { x0, z0, x, z, spur, leise, dauer, t0: jetzt(), fertig, i: 0 }); });
}
function schritt(a, w) {
  const p = Math.min(1, (jetzt() - w.t0) / 1000 / w.dauer), e = weich(p), h = Math.sin(++w.i * (w.leise ? .95 : 1.3)); a.P.x = w.x0 + (w.x - w.x0) * e; a.g.position.x = a.P.x; const s = w.spur === null ? w.z0 + (w.z - w.z0) * e : p < .3 ? w.z0 + (w.spur - w.z0) * weich(p / .3) : p > .7 ? w.spur + (w.z - w.spur) * weich((p - .7) / .3) : w.spur; a.g.position.z = s;
  a.g.position.y = a.P.y + Math.abs(h) * (w.leise ? .15 : .07); a.body.rotation.z += h * .035; if (p < 1) return; a.P.x = a.Z.x = w.x; a.g.position.z = w.z; a.g.position.y = a.P.y; wandert.delete(a); w.fertig(true);
}
/* wait until he has arrived */
const daSein = async n => { const w = wandert.get(f(n)); if (!w) return true; const q = Q, alt = w.fertig; return new Promise(r => { w.fertig = ok => { alt(ok); r(ok && Q === q); }; }); };

/* ---------- a hand reaches for something ---------- */
/* Angles of one arm so that the hand is seen at (X, Y, zz), with the posture and the place the figure is on its way to. up: the elbow points the other way */
function reicht(n, seite, X, Y, zz, o = {}, up) {
  const a = f(n), A = a[seite], S = a.g.scale.y, q = { ...a.Z, ...a.fest, ...o }, zf = wandert.get(a)?.z ?? a.g.position.z, c = B.zielwerte(); if (zz !== undefined) { const k = (c[2] - zf) / (c[2] - zz); X = c[0] + (X - c[0]) * k; Y = c[1] + (Y - c[1]) * k; }
  const bx = A.position.x * (1 - q.sq * .5), by = A.position.y * (1 + q.sq), co = Math.cos(q.lean), si = Math.sin(q.lean), dx = X - q.x - S * (bx * co - by * si), dy = Y - q.y - S * (bx * si + by * co), k = S * (1 + q.sq) * A.scale.y, L1 = -A.userData.E.position.y * k, L2 = -A.userData.hand.position.y * k;
  const d = Math.max(Math.abs(L1 - L2) + .02, Math.min(L1 + L2 - .01, Math.hypot(dx, dy))), th = Math.atan2(dx, -dy), g = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), e = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)), s = (seite === 'armR' ? 1 : -1) * (up ? -1 : 1);
  return { [seite]: th - s * g - q.lean, [seite === 'armR' ? 'foreR' : 'foreL']: s * e };
}
/* upright whatever the arm does */
const aufrecht = (a, m, arm, dreh = 0) => { m.aufrecht = () => { const q = a.P; m.rotation.z = -(q[arm] + q[arm === 'armR' ? 'foreR' : 'foreL']) - q.lean + dreh; }; m.aufrecht(); return m; };
/* only the hero's hands may be shown so slowly that everybody sees what he does not do: k of the way per twelfth of a second */
const langsam = async (a, o, n) => { const v = Object.fromEntries(Object.keys(o).map(k => [k, a.P[k]])); return lauf(n, p => a.sofort(Object.fromEntries(Object.keys(o).map(k => [k, v[k] + (o[k] - v[k]) * weich(p)])))); };
const schau = (n, x, y = 0) => f(n).setz({ lookX: Math.max(-1, Math.min(1, x - f(n).Z.x)), lookY: y });

/* ---------- backs ---------- */
/* The figure stays where it is, for strips and looks, but shows this card instead of itself */
function ruecken(n, m) { const a = f(n); weg(Q['ruecken' + n]); a.body.visible = !m; Q['ruecken' + n] = m ? an(a.g, m, 0, 0, 0) : null; return m; }
const kittelRuecken = teller => { const g = Dh.rueckenKarte(TEXT.dritte, { knitter: true, brot: false }); g.teller.visible = !!teller; g.nase = put(g.kopf, K.nasenspitze(), 0, .46, -.02); g.nase.visible = false; return g; };
/* he turns his head: s -1 left, 1 right, 0 straight */
const kopfRum = (g, s) => { g.kopf.position.x = s * .1; g.kopf.scale.x = s ? .86 : 1; g.nase.visible = !!s; g.nase.position.x = s * .72; g.nase.scale.x = s || 1; };
/* the picture of his back fills the frame. He looks for the one behind him, the label keeps still */
function rueckenBild(da) { weg(Q.gross); Q.gross = null; f('HELD').g.visible = !da; const o = B.st.ort(); if (!da) { o.schutz = Q.schutz; return; } Q.schutz = o.schutz; Q.gross = an(B.szene(), kittelRuecken(true), Dh.TUER.x, 0, .5); Q.gross.scale.setScalar(1.08); o.schutz = [[Dh.TUER.x - .78, Dh.TUER.x + .82, 1.22, 2.25, .56, 9]]; }
async function sucht() { const g = Q.gross; if (!g || !await ruhe(.3)) return; for (let i = 0; Q.gross === g && i < 40; i++) { kopfRum(g, [-1, 1, 0][i % 3]); if (!await ruhe(i % 3 === 2 ? 1.6 : .55)) return; } }
/* He turns to his mother and has his back to Kowalke, who reads it once more: ten centimetres closer */
function zurMutter(an, zack) { const k = f('KOWALKE'); if (an === !!Q.zurMutter) return; Q.zurMutter = an; if (an) { ruecken('HELD', kittelRuecken(true)); kopfRum(Q.rueckenHELD, 1); k.fest = { ...k.fest, lean: -.13 }; stell(k, { lean: -.13, lookX: 1, lookY: -.35 }, zack); return; } ruecken('HELD', null); if (k.fest) delete k.fest.lean; stell(k, { lean: 0, lookY: 0 }, zack); f('HELD').impuls({ sq: -.05 }); }
/* the hero begins to type: he looks to the front again */
export const getippt9 = zack => { if (Q.zurMutter) zurMutter(false, zack); if (Q.zurueck) { const z = Q.zurueck; Q.zurueck = null; z(zack); } };

/* ---------- the front door ---------- */
const HAELT = { armL: -.25, foreL: 1.2, armR: .25, foreR: -1.2 };
const teller = da => { const h = f('HELD'); weg(Q.teller); Q.teller = null; h.beide = null; if (da) { Q.beide = true; h.beide = Q.teller = an(h.body, Z.tellerKarte(false), .1, 1.16, .62); h.sofort(HAELT); } };
const flach = (n, s = .3) => { const a = f(n); if (!alt.has(a)) alt.set(a, a.g.scale.clone()); a.g.scale.z = alt.get(a).z * s; }, rund = n => { const a = f(n); if (alt.has(a)) { a.g.scale.copy(alt.get(a)); alt.delete(a); } };
async function daheim(z, zack) {
  const h = f('HELD'), k = f('KOWALKE'), X = Dh.TUER.x; if (z === 'morgen') { Q.zu = true; return Dh.daheim(z, zack); }
  if (z === 'besuch') { Q.zu = false; h.g.visible = true; teller(true); if (zack) { Dh.daheim(z, true); return h.sofort({ lookX: -1 }); } still(); flach('HELD'); hin(h, X, Dh.TUER.drin); h.sofort({ ...LAUNE.muede, ...HAELT, lookX: 0 }); await Dh.daheim(z, false); if (!await ruhe(.25)) return; rund('HELD'); if (!await geht('HELD', 3.4, -.2, .45)) return; h.setz({ ...LAUNE.muede, lookX: -1 }); return; }
  /* he takes his boots off, puts them down side by side, and goes in as if it were a museum. The hero lets him pass */
  zurMutter(false, zack); const fertig = () => { k.g.visible = false; rund('KOWALKE'); weg(Q.socken); }; if (zack) { Dh.daheim(z, true); hin(h, 2, .3); return fertig(); } still(); await geht('KOWALKE', 2.4, 1.1, .4); k.setz({ sq: -.16, lookX: 0, lookY: -1, nod: -.12 }); if (!await ruhe(.2)) return; Dh.daheim(z, false); Q.socken = an(k.body, K.socken(), 0, 0, .05); for (const y of [.12, 0]) { k.impuls({ y, tilt: .06 }); if (!await ruhe(.3)) return; }
  k.setz({ sq: 0, nod: 0, lookX: 1 }); h.setz({ x: 4.05, lookX: -1, lookY: -.3 }); if (!await geht('KOWALKE', 3.15, -.05, .4, { spur: null })) return; flach('KOWALKE', .16); if (!await geht('KOWALKE', 3.3, Dh.TUER.drin, .35, { spur: null })) return; geht('HELD', 2, .3, .55, { spur: null }); if (!await geht('KOWALKE', .9, Dh.TUER.drin, .5, { spur: null })) return; fertig(); h.setz({ lookX: 1, lookY: 0 });
}

/* ---------- mother and her bag ---------- */
const sack = (da, seite = 'armL', leer) => { const m = f('MUTTER'); weg(Q.sack); Q.sack = da ? aufrecht(m, an(m[seite].userData.hand, Z.sackKarte(leer), 0, .02, seite === 'armL' ? .1 : .06), seite) : null; Q.sackSeite = seite; }, HAENGT = { armL: -.42, foreL: .5 };
/* Always the same: she sets out, slowly, and the hand stays in the air. The bag hangs still as well */
const GRIFF = { // side of the reaching arm, where she stands, posture, where the hand stops, what she looks like
  brot: ['armR', -1.72, .75, { lean: -.34, sq: -.2 }, () => [P.brot[0] - .28, P.brot[2] + .22, P.brot[1]]], keks: ['armR', -.1, .75, { lean: -.34, sq: -.2 }, () => [P.keks[0] - .3, P.keks[2] + .2, P.keks[1]]],
  stuhl: ['armR', -.72, .35, { lean: -.05 }, () => [P.stuhl[0] - .28, 2.0, P.stuhl[1]]], socke: ['armL', -1.05, .1, { lean: .08, y: .08 }, () => [P.socke[0] + .42, P.socke[2] - .62, P.socke[1]]] };
async function sackTut(z, zack) {
  const m = f('MUTTER'); if (z === 'an') { sack(true); halte(m, HAENGT, true); return; }
  if (z === 'leer') { const zu = () => { sack(true, 'armL', true); halte(m, null); halte(m, HAENGT, zack); stell(m, { ...gerade, armR: .2, foreR: -.1, ...LAUNE.muede, lookX: 0 }, zack); }; Q.greift = null; if (zack) { hin(m, -1.45); return zu(); } still(); sack(false); const s = Q.sack = an(m.body, Z.sackKarte(true), 0, 2.02, .62); s.scale.set(1.3, .82, 1); halte(m, { armL: -.42, foreL: 1.32, armR: .42, foreR: -1.32 }); m.setz({ ...gerade, x: -1.45, lookX: 0, lookY: -1, nod: -.12, browY: .1 }); fx.tuete?.(-.2); if (!await ruhe(.55)) return;
    /* upside down, flat as a towel: one crumb */ weg(s); const u = Q.sack = an(m.body, Z.sackUm(), 0, .66, .62); halte(m, { armL: -.62, foreL: 1.1, armR: .62, foreR: -1.1 }); m.setz({ nod: 0, lookY: -.8 }); for (let i = 0; i < 6; i++) { u.position.x = i % 2 ? .09 : -.09; u.position.y = i % 2 ? .6 : .74; fx.tuete?.(-.2); if (!await ruhe(.1)) return; } u.position.set(0, .66, .62); const k = put(buehne(), Z.kruemel(), m.P.x + .05, .9, 1.35); k.scale.setScalar(2); if (!await lauf(5, p => { k.position.y = .9 * (1 - p * p) + .02; })) return; fx.klack(.2); if (!await ruhe(.35)) return; zu(); return; }
  const [seite, x, zz, o, wo] = GRIFF[z], hand = () => ({ ...o, ...reicht('MUTTER', seite, ...wo(), o) }); if (seite !== 'armL' !== (Q.sackSeite === 'armL')) sack(true, seite === 'armL' ? 'armR' : 'armL'); const trage = seite === 'armL' ? { armR: .42, foreR: -.5 } : HAENGT, blick = { lookX: seite === 'armL' ? -1 : 1, lookY: z === 'socke' ? 1 : z === 'stuhl' ? -.2 : -1 }; Q.greift = z;
  if (zack) { hin(m, x, zz); halte(m, null); halte(m, { ...trage, ...hand() }, true); return m.sofort(blick); }
  still(); halte(m, null); halte(m, trage); m.setz({ ...gerade, ...(seite === 'armL' ? { armL: -.3, foreL: .3 } : { armR: .2, foreR: -.1 }) }); if (Math.abs(x - m.P.x) > .15) { if (!await geht('MUTTER', x, zz, Math.max(.45, Math.abs(x - m.P.x) / 3.2))) return; } else { m.setz({ x }); m.g.position.z = zz; } if (!await ruhe(.1)) return;
  m.setz({ ...LAUNE.neutral, ...blick }); const ziel = hand(), fast = { ...ziel }; if (!await langsam(m, fast, z === 'brot' ? 7 : 9)) return; halte(m, { ...trage, ...ziel }); for (const n of ['HELD', 'KOWALKE']) if (da(n)) schau(n, wo()[0], -.4);
}
/* a label stands there now: she reads it and takes her hand back */
const laesstLos = zack => { const m = f('MUTTER'); if (!Q.greift) return; const war = Q.greift; Q.greift = null; const auf = () => { halte(m, null); halte(m, Q.sackSeite === 'armL' ? HAENGT : { armR: .42, foreR: -.5 }, zack); stell(m, { ...gerade, ...(Q.sackSeite === 'armL' ? { armR: .2, foreR: -.1 } : { armL: -.3, foreL: .3 }) }, zack); if (war === 'stuhl' && !zack) f('KOWALKE').setz({ lookX: -1, lookY: -.6 }); }; auf(); };

/* ---------- Kowalke ---------- */
const BRETT = { armL: -.3, foreL: 1.05 }, brettArm = zack => { const k = f('KOWALKE'); k.fest = { ...k.fest, ...BRETT }; stell(k, BRETT, zack); };
function klemmbrett(haken, zack) {
  const k = f('KOWALKE'), o = { armR: .45, foreR: -1.35 }; if (!Q.brett) Q.brett = an(k.body, klemmbrettKarte(false, 'Nr. 15'), -.28, .82, .62); Q.brett.visible = true; k.mopp.visible = false; k.traegt = true; if (Q.gehoben) ueberDenArm(); brettArm(zack); stell(k, o, zack); if (!haken) return; if (zack) { Q.brett.haken.visible = true; return; } still();
  return (async () => { k.setz({ ...LAUNE.neutral, lookX: -.3, lookY: -1 }); if (!await ruhe(.35)) return; fx.kritzel(); for (const [a, b] of [[.6, -1.5], [.42, -1.62], [.72, -1.3]]) { k.setz({ armR: a, foreR: b }); if (!await ruhe(.12)) return; } Q.brett.haken.visible = true; fx.papier(.4); k.setz(o); if (await ruhe(.4)) k.setz({ lookY: 0 }); })();
}
async function wecker(z, zack) {
  const k = f('KOWALKE'), dreh = L => { for (const n of L) if (da(n)) schau(n, P.wecker[0], -.4); }; if (z !== 'sockel') { if (z === 'laeutet') { if (Q.greift) laesstLos(zack); if (!zack) dreh(['HELD', 'MUTTER', 'KOWALKE']); } return Z.weckerTut(z, zack); } if (zack) return Z.weckerTut(z, true);
  /* two fingers, as if it were made of glass. Then it is made of glass */ still(); k.setz({ nod: -.1, ...LAUNE.froh }); if (!await ruhe(.2)) return; k.setz({ nod: 0, lookX: -1, lookY: -.3 }); const { armL, foreL, ...rest } = k.fest ?? {}; k.fest = rest; const x0 = k.Z.x, z0 = k.g.position.z; if (!await geht('KOWALKE', P.wecker[0] + 1.35, .1, .3)) return; k.setz(reicht('KOWALKE', 'armL', P.wecker[0] + .15, 1.9, P.wecker[1])); if (!await ruhe(.45)) return; Z.weckerTut(z, false); if (!await ruhe(.5)) return; k.impuls({ sq: -.04 }); brettArm(); const heim = geht('KOWALKE', x0, z0, .3); k.setz({ ...LAUNE.froh, lookX: -1 }); await heim;
}
/* he hangs it on the door himself and is back before anybody has read it to the end */
async function tuerschild(zack) { /* not waited for: meanwhile the mother looks into her bag */ const k = f('KOWALKE'), x0 = k.Z.x, z0 = k.g.position.z; if (zack) return Z.tuerschild(true, true); still(); k.g.position.z = 1; hin(k, -2.4, .9); if (!await geht('KOWALKE', -4.05, .3, .45, { spur: null })) return; k.setz({ armR: .3, foreR: .3 }); const { armL, foreL, ...rest } = k.fest ?? {}; k.fest = rest; k.setz({ armL: -2.2, foreL: -.35, lookX: -1, lookY: .8 }); if (!await ruhe(.35)) return; Z.tuerschild(true, false); k.impuls({ sq: -.05 }); if (!await ruhe(.55)) return; brettArm(); k.setz({ lookX: 0, lookY: 0, armR: .45, foreR: -1.35 }); geht('KOWALKE', x0, z0, 1.5, { spur: -.35 }); /* behind her, she has something to show */ }
/* the sign for the front door: the hero holds it until Kowalke takes it */
const pappschild = n => { weg(Q.pappe); Q.pappe = null; f('HELD').beide = null; if (n) { const a = f(n); Q.pappe = an(a.body, Fl.kleinesSchild('eintritt', 1.5), 0, n === 'HELD' ? 1.15 : 1.1, .66); if (n === 'HELD') { Q.beide = true; a.beide = Q.pappe; } a.sofort({ armL: -.45, foreL: 1.1, armR: .45, foreR: -1.1 }); } };

/* ---------- the director, bread and till ---------- */
const NASE = { y: -2.32, lean: -.06 };
/* Only her face, close above the bread: she crouches down behind it. A fly waits its turn */
async function riecht(zack) {
  const s = f('SCHACHT'), x0 = s.Z.x, z0 = s.g.position.z; Q.riecht = { x0, z0 }; s.scheitel = 5.45; hin(s, P.brot[0] - .1, .55); halte(s, NASE, true); s.g.position.y = NASE.y; Q.fliege ??= an(buehne(), Z.fliege(), P.brot[0] + .82, .5, P.brot[1] + .1); Q.fliege.scale.setScalar(1.3); s.sofort({ lookX: .1, lookY: -1, lid: .5 }); if (zack) return; still(); s.sofort({ y: NASE.y + .9 }); s.fest = null; s.setz({ y: NASE.y }); if (!await ruhe(.3)) return; s.fest = NASE;
  fx.schnupper?.(0); for (let i = 0; i < 2; i++) { s.setz({ nod: -.13, lid: .75 }); if (!await ruhe(.16)) return; s.setz({ nod: 0 }); Q.fliege.position.y = .62; if (!await ruhe(.14)) return; Q.fliege.position.y = .5; } fx.fliege?.(.2); if (!await ruhe(.2)) return; s.setz({ lookX: 0, lookY: .6, lid: .9, browY: .15 }); if (!await ruhe(.35)) return; for (let i = 0; i < 2; i++) { s.setz({ nod: -.07 }); if (!await ruhe(.13)) return; s.setz({ nod: .02 }); if (!await ruhe(.13)) return; }
}
const richtetAuf = () => { const s = f('SCHACHT'), q = Q.riecht; Q.riecht = null; loesen('SCHACHT', true); hin(s, q.x0, q.z0); s.g.position.y = 0; weg(Q.fliege); Q.fliege = null; };
function staubsauger(zack) { const m = f('MUTTER'); if (Q.sauger) return; const g = Q.sauger = an(m.g, new T.Group(), 0, 0, .3); /* under her arm: on the floor nobody saw it behind the till */ put(g, Z.saugerKarte(), -.05, 1.12, .34); put(g, K.schlauch(), .1, .62, .4); halte(m, { armR: .3, foreR: .28 }, true); m.setz({ lookX: 1, lookY: 0 }); if (!zack) { Z.saugen(true); spaeter(1.1, () => Z.saugen(false)); } }

/* ---------- guided tour ---------- */
/* The hand goes out, stops, and comes back as soon as something else happens. ruecken: never reaches the place between the shoulders */
async function greift(z, zack) {
  const h = f('HELD'); if (!zack && !await daSein('HELD')) return; still(zack); const heim = zack => loesen('HELD', zack, { lookY: 0 }); if (z !== 'ruecken') Q.zurueck = heim;
  /* o: posture on the way, v: how he looks; the hand stays there. zack: at once */ const hin = async (o, v, n) => { h.setz(v); if (zack) h.sofort(o); else if (!await langsam(h, o, n)) return false; h.fest = o; return true; };
  if (z === 'keks') { const o = { lean: .16, sq: -.08 }, traurig = { ...gerade, ...LAUNE.traurig, sq: -.09, nod: -.1, ...RUHE.HELD }; if (zack) return h.sofort(traurig); if (!await hin({ ...o, ...reicht('HELD', 'armL', P.keks[0] + .44, P.keks[2] + .3, P.keks[1], o) }, { ...LAUNE.froh, lookX: -1, lookY: -1 }, 7) || !await ruhe(.35)) return; /* his own handwriting */ h.setz({ ...LAUNE.stutzt, lookX: -.4, lookY: -1 }); if (!await ruhe(.5)) return; h.fest = null; h.setz(traurig); return; }
  if (z === 'handschuh') return hin(reicht('HELD', 'armL', P.berg[0] + 1.86, 1.35, -.6), { ...LAUNE.froh, lookX: -1, lookY: -.3 }, 7);
  if (z === 'turm') return hin(reicht('HELD', 'armR', P.turm[0] - .65, 2.3, P.turm[1]), { ...LAUNE.neutral, lookX: 1, lookY: .2 }, 7);
  if (z === 'stuhl') { if (!await hin({ y: -.42, sq: -.12, lean: .14, armL: -.7, foreL: -.4, armR: .7, foreR: .4 }, { ...LAUNE.muede, lookX: -1, lookY: -.6 }, 6) || zack) return; h.setz({ ...LAUNE.stutzt, lookX: 1, lookY: 0 }); f('KOWALKE').setz({ lookX: -1, lookY: -.7 }); await ruhe(.8); return; }
  if (zack) return h.sofort(RUHE.HELD);
  /* The place between his shoulders: one arm behind his head, the elbow in the air, so that only fingers come over the other shoulder; the other arm from below. Then the other way round. The face stays free */
  for (const s of [1, -1]) { const [oben, unten] = s > 0 ? ['armR', 'armL'] : ['armL', 'armR'], e = q => q === 'armR' ? 'foreR' : 'foreL', T = h[oben].position.z, U = h[unten].position.z; h[oben].position.z = h[unten].position.z = -.3; const o = { [oben]: s * 2.62, [e(oben)]: s * 2.3, [unten]: s * -.95, [e(unten)]: s * 1.75 }; h.sofort({ [oben]: s * 2.62 }); h.fest = null; h.fest = o; h.setz({ ...LAUNE.streng, lookX: -s, lookY: -.3, tilt: s * .1, lean: s * .06 }); fx.papier(.3); if (!await ruhe(.14)) return; const F9 = Q.tast = an(h.body, K.tasthand(), -s * .6, 1.42, .3); F9.scale.x = s;
    let da9 = true; for (let i = 0; i < 6 && da9; i++) { F9.rotation.z = (i % 2 ? .22 : -.16) * s; F9.position.y = i % 2 ? 1.36 : 1.44; h.impuls({ y: .05, [e(unten)]: s * (i % 2 ? .25 : -.25) }); da9 = await ruhe(.12); } h[oben].position.z = T; h[unten].position.z = U; if (!da9) return; weg(F9); Q.tast = null; h.fest = null; h.sofort(RUHE.HELD); }
  h.setz({ ...gerade, ...LAUNE.muede, ...RUHE.HELD, lookY: 0 });
}
const beendet = zack => { if (Q.zurueck) { const z = Q.zurueck; Q.zurueck = null; z(zack); } };
/* with his back to the room, small, at the window. He sees nothing of what comes now */
function winkt(zack) { const g = ruecken('HELD', kittelRuecken(false)); g.children[3].visible = false; g.arm = put(g, new T.Group(), .5, 1.5, -.02); put(g.arm, K.winkArm(), 0, 0, 0); g.arm.scale.setScalar(.95); g.winkt = true; g.arm.rotation.z = -.35; if (!zack) fx.wusch(0); }

/* The most important picture. He rolls up his sleeves, reaches in, up to the shoulder, then the head, he tips over, the shoes kick once, at leisure. One shoe. No shoe */
async function imBerg(zack) {
  const a = f('ZAHL'), k = f('KOWALKE'), weg9 = () => { a.g.visible = false; K.schnitt(a.g, null); Q.geschnitten = null; loesen('ZAHL', true); }, umdrehen = () => { ruecken('KOWALKE', null); k.sofort({ lookX: 1, lookY: .45, ...RUHE.KOWALKE }); }; if (zack) { weg9(); Z.berg('hoeher', true); return umdrehen(); } still(); const [X, zb] = [P.berg[0], Z.IM_BERG.z];
  if (!await geht('ZAHL', -1.5, -.2, .4, { spur: null })) return; a.setz({ ...LAUNE.streng, lookX: -1, lookY: -.3 }); for (const [o] of [[{ armL: -.5, foreL: 1.9, armR: .1, foreR: -1.5 }], [{ armL: -.1, foreL: 1.5, armR: .5, foreR: -1.9 }]]) { a.setz(o); fx.papier(.35); if (!await ruhe(.24)) return; }
  a.liste.visible = false; a.g.position.z = zb; const E = K.ebene(1, 0, -(X - .9)); K.schnitt(a.g, E); Q.geschnitten = ['ZAHL']; /* behind the jumpers, and never out again on the other side */ a.setz({ armL: -1.5, foreL: -.05, armR: .4, foreR: -.4 }); if (!await ruhe(.35)) return; const x0 = a.P.x, tief = async (n, x, lean, y, extra) => { const v = { x: a.P.x, lean: a.P.lean, y: a.P.y }; return lauf(n, p => { const e = weich(p); a.sofort({ x: v.x + (x - v.x) * e, lean: v.lean + (lean - v.lean) * e, y: v.y + (y - v.y) * e, ...extra }); a.g.position.y = a.P.y; }); };
  fx.wolle?.(.8, -.4); if (!await tief(5, x0 - .15, .32, 0)) return; if (!await ruhe(.2)) return; fx.wolle?.(1, -.4); if (!await tief(6, x0 - .1, .8, .25, { armR: -1.3, foreR: -.1 })) return; if (!await ruhe(.2)) return; if (!await tief(5, x0 + .2, 1.8, 2.3)) return; K.schnitt(a.g, null); if (!await tief(5, X - .35, 3.02, 4.0)) return;
  /* upright, only upside down: two legs and two shoes that kick */ for (const w of [2.86, 3.2, 2.9, 3.18, 3.03]) { a.setz({ lean: w }); fx.wolle?.(.4, -.4); if (!await ruhe(.17)) return; } if (!await ruhe(.2)) return; fx.wolle?.(1, -.4); if (!await tief(4, X - .35, 3.1, 1.9)) return; weg9(); fx.plopp?.(); fx.flupp?.(-.4); await Z.berg('hoeher', false); umdrehen(); k.impuls({ sq: -.04 }); await ruhe(.35);
}
/* what he brings along from in there, and keeps on */
const verkleidet = () => { const a = f('ZAHL'); Q.verkleidet ??= [an(a.body, K.aermelschal(), 0, 1.25, .5), an(a.head, K.pullimuetze(), 0, 1.36, .2)]; a.scheitel = 5.2; };
/* out again: a hand with chalk, a bald head, then he, with a sleeve for a scarf and a jumper for a cap */
async function ausDemBerg(zack) {
  const a = f('ZAHL'), tief = 3.7; verkleidet(); a.liste.visible = false; hin(a, Z.IM_BERG.x, Z.IM_BERG.z); a.g.visible = true; const steht = { armL: -.35, foreL: .5, armR: .35, foreR: -.5 }; if (zack) { a.sofort({ y: 0, ...steht }); return Z.berg('zahl', true); }
  still(); a.sofort({ y: -tief - 1.4, lid: .6, lookX: 0, lookY: 0 }); a.g.position.y = a.P.y; Z.berg('zahl', false); const H = put(buehne(), K.kreideHand(), Z.IM_BERG.x + .4, -.6, Z.IM_BERG.z); if (!await lauf(5, p => { H.position.y = -.6 + 1.55 * weich(p); })) return; for (const r of [.3, -.3, .2, 0]) { H.rotation.z = r; if (!await ruhe(.12)) return; } fx.wolle?.(1, -.4); a.sofort({ y: -tief + .9 }); if (!await lauf(6, p => { a.sofort({ y: -tief + .5 + 1.3 * weich(p) }); a.g.position.y = a.P.y; H.position.y = .95 - 1.6 * p; })) return; H.removeFromParent(); dispose(H); if (!await ruhe(.4)) return; const y0 = a.P.y; fx.wolle?.(1, -.4); if (!await lauf(7, p => { a.sofort({ y: y0 * (1 - weich(p)) }); a.g.position.y = a.P.y; })) return; a.setz({ ...LAUNE.traurig, ...steht, lookX: 1 });
}

/* ---------- without an entrance fee ---------- */
const SITZEN = { KLASSE: { y: -.5 }, ELTERN: { y: -.85 }, ZAHL: { y: -.95, armL: -.35, foreL: 1.25, armR: .35, foreR: -1.25 }, MAMA: { y: -.6, armL: -.3, foreL: 1.3, armR: .3, foreR: -1.3 } };
/* everybody sits down on the floor, hands in the lap, cheeks blown up */
function setztsich(zack) { still(zack); Q.sitzen = true; Z.berg('zurueck', zack); /* the sleeve has lain on her shoulder long enough, now it would hang across her face */ f('ZAHL').liste.visible = f('MAMA').liste.visible = false; for (const n in SITZEN) if (da(n)) { halte(f(n), SITZEN[n], zack); if (f(n).eyes.length) f(n).backen = true; } Z.blicke(P.berg[0], zack, true); if (!zack) { fx.pfumpf(.35); return ruhe(.5); } }
function stehtAuf(zack) { if (!Q.sitzen) return; Q.sitzen = false; f('MAMA').liste.visible = true; for (const n in SITZEN) { loesen(n, zack); f(n).backen = false; f(n).head.scale.x = 1; } }
async function zimmertuer(z, zack) {
  const b = f('BRÖMMEL'); if (z === 'auf') { stehtAuf(zack); loesen('BRÖMMEL', zack); return Z.tuerblatt(z, zack); } const griff = [-4.45, .3]; if (zack) { if (z === 'ruettelt') hin(b, ...griff); return Z.tuerblatt(z, true); } still(); await daSein('BRÖMMEL'); if (z === 'zu') { b.setz({ armL: -1.45, foreL: .1, lookX: -1, lookY: 0 }); if (!await ruhe(.25)) return; const p = Z.tuerblatt(z, false); b.setz({ armL: -.7, foreL: .9, lean: -.06 }); await p; b.setz({ ...gerade, ...RUHE['BRÖMMEL'], lookX: 1 }); return; }
  /* sideways at the handle: he leans against it with everything he has, and it springs back at him */ if (!await geht('BRÖMMEL', ...griff, .35, { spur: null })) return; const druck = { ...reicht('BRÖMMEL', 'armL', -5.75, 2.2, .1, { lean: .2 }), ...reicht('BRÖMMEL', 'armR', -5.6, 1.5, .3, { lean: .2 }), lean: .2 }; b.setz({ ...druck, lookX: -1, lookY: -.3 }); if (!await ruhe(.25)) return; const p = Z.tuerblatt(z, false); for (const s of [1, 1, 1, 1, -1, 0, 1, 1, -1]) { b.setz({ lean: s < 0 ? -.1 : .2 + s * .05 }); if (s) b.impuls({ sq: -.04 }); if (!await ruhe(.16)) return; } await p; b.setz({ ...gerade, ...RUHE['BRÖMMEL'], ...LAUNE.stutzt, lookX: 1 });
}
const finger = (n, da) => { weg(Q.finger); Q.finger = null; if (da) { Q.finger = an(f(n).armR.userData.hand, card(.26, .4, k => k.kurve([[-.045, .03], [.045, .03], [.05, .3], [0, .35], [-.05, .3]], '#ecc0a0', { edge: .022 })), 0, .02, .02); Q.finger.rotation.z = Math.PI; } };
async function droht(n, zack) { const o = { armR: 2.5, foreR: .5 }; finger(n, true); stell(f(n), { ...o, lookX: 1 }, zack); f(n).fest = { ...f(n).fest, ...o }; if (zack) return; for (let i = 0; i < 3; i++) { f(n).impuls({ foreR: i % 2 ? .3 : -.3 }); if (!await ruhe(.14)) return; } }

/* ---------- the night watch ---------- */
/* a jumper far too thick wells out of his collar and his sleeves */
const pullover = () => { const b = f('BRÖMMEL'); if (Q.pulli) return; Q.pulli = [an(b.body, K.kragen(), 0, 2.3, .17), an(b.body, K.bund(), 0, .62, .1), ...['armL', 'armR'].map(s => an(b[s].userData.E, K.buendchen(), 0, s === 'armL' ? -.9 : -.8, .08))]; };
const SITZT = { y: -.62, sq: -.04, armL: -.55, foreL: .5, armR: .55, foreR: -.5 };
async function wache(z, zack) {
  const b = f('BRÖMMEL'), nacht = szene() === 'heimlich'; b.schlaeft = z === 'schlaeft'; /* whoever sleeps neither speaks nor sees a duck, see ablenkung in folge.js */ if (z === 'sitzt') { const sitz = () => { Z.etikettHoch(); halte(b, SITZT, zack); if (!Q.beine) { Q.beine = an(b.g, K.sitzBeine(), 0, 0, .3); Q.beine.boden = b; } b.setz({ lookX: 1, lookY: 0 }); }; if (zack) return sitz(); still(); if (!await daSein('BRÖMMEL')) return; b.setz({ ...LAUNE.neutral, lookX: 0 }); if (!await ruhe(.15)) return; sitz(); b.impuls({ sq: -.16 }); fx.pfumpf(.7); fx.knarz(0); if (!await ruhe(.3)) return; for (const n of ['HELD', 'SCHACHT', 'KOWALKE']) if (da(n)) f(n).setz({ ...LAUNE.stutzt, lookX: Math.sign(b.Z.x - f(n).Z.x), lookY: -.1 }); return; }
  /* he reads what is written on the label of the sock */ if (z === 'liest') { b.setz({ ...LAUNE.prueft, lookX: -1, lookY: .4 }); if (zack) return Z.kegel(P.socke[0] + .2, 3.05, .8); await Z.kegel(P.socke[0] + .2, 3.05, .8, false); await ruhe(.8); return; }
  if (z === 'schlaeft') { Q.wach = false; const zu = { lid: 2, browA: .1, browY: 0, tilt: .16, lookY: 0 }; if (zack) { halte(b, { ...SITZT, ...zu, nod: -.2 }, true); b.starr = false; return; } halte(b, null); halte(b, SITZT); if (nacht) Z.kegel(b.P.x + 1.1, .75, .6, false); b.setz({ ...LAUNE.neutral, nod: -.06, lid: .3 }); if (!await ruhe(.15)) return; if (!nacht) f('KOWALKE').setz({ lookX: -1 }); for (const [n, l] of [[-.14, .7], [-.02, .5], [-.2, 1]]) { b.setz({ nod: n, lid: l }); if (!await ruhe(.26)) return; } halte(b, { ...SITZT, ...zu, nod: -.2 }); fx.grille(1); return; }
  /* up with a start; the light goes from one to the other */ Q.wach = true; const arm = { armR: 1.35, foreR: .35 }; halte(b, null); halte(b, { ...SITZT, ...arm }, zack); stell(b, { ...LAUNE.neutral, nod: 0, tilt: 0, lookX: 1 }, zack); if (zack) return Z.kegel(2, 2.6, 1); still(); b.setz(LAUNE.schreck); b.impuls({ y: .3, sq: .06 }); fx.klatsch(); if (!await ruhe(.3)) return; b.setz({ ...LAUNE.prueft }); for (const n of ['MUTTER', 'HELD']) { b.setz({ lookX: Math.sign(f(n).Z.x - b.Z.x) }); await Z.kegel(f(n).Z.x, 2.7, 1, false); if (!await ruhe(.3)) return; }
}
/* she holds it up, he nods, that is all */
/* In passing, beside his cap and never in front of his face. Nobody waits for it: she speaks meanwhile */
async function jahreskarte(zack) {
  const m = f('MUTTER'), b = f('BRÖMMEL'), X = b.Z.x + 1.35, Y = 3.75; if (zack) return m.sofort(RUHE.MUTTER); m.setz(RUHE.MUTTER); let ok = true; while (ok && m.P.x < b.Z.x - .6) ok = await ruhe(TAKT); if (!ok) return;
  const k = aufrecht(m, an(m.armL.userData.hand, K.jahreskarte(), 0, -.12, .1), 'armL'); k.scale.setScalar(1.15); fx.papier(.5); b.setz({ ...LAUNE.neutral, lookX: 1, lookY: .4 }); for (let i = 0; i < 14; i++) { const o = reicht('MUTTER', 'armL', X, Y, .5, { x: m.P.x }); halte(m, null); halte(m, o); m.setz({ lookX: -1 }); if (i === 5 || i === 9) b.setz({ nod: -.14 }); if (i === 7 || i === 11) b.setz({ nod: 0 }); if (!await ruhe(TAKT)) return; }
  halte(m, null); m.setz({ ...RUHE.MUTTER, lookX: 1 }); if (await ruhe(.12)) weg(k); b.setz({ nod: 0 });
}
/* The heart of the episode. The hand goes up slowly and stays there, a hand's breadth above his hair. He looks up at it. Nothing else moves */
const NAH = { armR: .15, foreR: -2.85 }, OBEN = { armR: .15, foreR: 2 * Math.PI - 2.85 }; /* the same posture, the hand before her own shoulder, counted from below and from above: this way the arm never swings through his face */
const REICHT = 1.65; // how much longer her arm gets for this one picture
async function hand(z, zack) {
  const m = f('MUTTER'), h = f('HELD'); if (z === 'weg') {
    const runter = () => { if (Q.lang) Q.lang.scale.y = 1; Q.lang = null; loesen('MUTTER', zack, { armR: .24, foreR: -1.15 }); loesen('HELD', zack, { lookY: 0 }); }; if (zack || !Q.lang) return runter(); still(); m.fest = null; h.fest = null; h.setz({ lookY: .2, ...LAUNE.traurig, lookX: -1 }); const A = Q.lang, v = { armR: m.P.armR, foreR: m.P.foreR, y: m.P.y };
    /* straight up first and back over her own shoulder, then the elbow sinks with the hand still raised, then into the pocket of her cardigan */ if (!await lauf(6, p => { const e = weich(p); A.scale.y = REICHT + (1 - REICHT) * e; m.sofort({ armR: v.armR + (3.0 - v.armR) * e, foreR: v.foreR * (1 - e), y: v.y * (1 - e) }); })) return; Q.lang = null; h.setz({ ...gerade, lookY: 0 }); if (!await langsam(m, { armR: .15, foreR: 2.85 }, 5)) return; m.sofort({ armR: .15, foreR: 2.85 - 2 * Math.PI }); if (!await langsam(m, { armR: .24, foreR: -1.15, lean: 0 }, 4)) return; m.setz({ lookY: -.4 }); return; }
  /* she stands on her toes, he ducks a little; between the hand and his hair there is a hand's breadth of nothing */
  const klein = { sq: -.12, nod: -.1 }, o = { y: .3, lean: -.05 }, ziel = () => ({ ...o, ...reicht('MUTTER', 'armR', h.Z.x - .2, h.g.scale.y * 3.75 * .88 + .5, .4, o) }), lang = () => { Q.lang = m.armR; m.armR.scale.y = REICHT; }; if (zack) { lang(); halte(h, { ...klein, lookY: 1, lookX: -.4 }, true); return halte(m, ziel(), true); }
  still(); await daSein('MUTTER'); h.setz({ ...LAUNE.neutral, ...klein, lookX: -1, lookY: .1 }); m.setz({ ...LAUNE.froh, lean: 0, lookX: 1, lookY: 0 }); if (!await langsam(m, { lean: -.05, ...NAH }, 5)) return; m.sofort(OBEN); lang(); /* straight up beside her own head first, only then out over his */ if (!await langsam(m, { armR: 2.95, foreR: .15, y: o.y, lean: o.lean }, 6)) return; if (!await langsam(m, ziel(), 6)) return; m.fest = ziel(); h.fest = { ...klein, lookY: 1, lookX: -.4 }; h.setz({}); await ruhe(.2);
}

/* ---------- something forbidden ---------- */
const TRAEGT = { armL: -.42, foreL: 1.05, armR: .42, foreR: -1.05 };
const traeg = (n, art) => { const a = f(n); weg(a.last); a.last = null; a.fest = null; if (art) { a.last = an(a.body, K.last(art), 0, n === 'HELD' ? .92 : 1.15, .62); a.fest = { ...TRAEGT }; a.sofort(TRAEGT); } else a.setz(RUHE[n]); };
/* one way there and one way back, on tiptoe: from a thing to the wardrobe. holt: what vanishes there */
async function gang(n, wege, S, heim) { // wege: [[x, z, load, what vanishes there, how long the way takes], ...]. The ways lead behind the sleeping Brömmel
  for (const [x, z, art, holt, d] of wege) {
    if (!await geht(n, x, z, d, { leise: true, spur: HINTER_IHM })) return; f(n).setz({ sq: -.14 }); if (!await ruhe(.12)) return; holt?.(); traeg(n, art); f(n).setz({ sq: 0 }); if (!await geht(n, S, -1.25, d + .08, { leise: true, spur: HINTER_IHM })) return;
    traeg(n, null); f(n).setz({ armL: -1.2, foreL: .4, armR: 1.2, foreR: -.4 }); fx.pfumpf(.3); if (!await ruhe(.12)) return; f(n).setz(RUHE[n]); } await geht(n, ...heim, .55, { leise: true, spur: HINTER_IHM }); }
const HINTER_IHM = -1.05;
async function raeumt(n, zack) {
  const S = P.schrank[0], rechts = { HELD: [2.2, .4], MUTTER: [3.9, .4] }, stand = n === 3 ? { HELD: rechts.HELD, MUTTER: [-2.05, .35], ZAHL: [3.95, .2] } : rechts; if (zack) { if (n === 1) { Z.weg('buecher', true); Z.weg('hoehle', true); } if (n === 2) Z.berg('halb', true); if (n === 3) Z.weg('rest', true); Z.schrankTut('dick' + n, true); for (const k in stand) if (da(k)) { hin(f(k), ...stand[k]); if (k === 'ZAHL') f(k).sofort(RUHE.ZAHL); } return; } still();
  const dick = async () => { await Z.schrankTut('dick' + n, false); }, erst = s => ruhe(s);
  if (n === 1) { const a = gang('HELD', [[P.turm[0] - .75, .1, 'buch', () => Z.weg('buecher', false), .3], [P.turm[0] - .75, .1, 'buch', null, .5]], S + .7, stand.HELD), b = erst(.3).then(ok => ok && gang('MUTTER', [[P.hoehle[0] - .75, .3, 'decke', () => Z.weg('hoehle', false), .35]], S - .4, stand.MUTTER)); await Promise.all([a, b]); await dick(); return; }
  /* twice to the mountain, one after the other, and each time a good piece of it is gone */
  if (n === 2) { const X = P.berg[0] + 1.6, a = gang('MUTTER', [[X, -.15, 'pulli', () => Z.berg('weniger', false), .6], [X, -.15, 'pulli', () => Z.berg('halb', false), .42]], S + .1, stand.MUTTER), b = erst(.4).then(ok => ok && gang('HELD', [[X + .2, .3, 'pulli', null, .55], [X + .2, .3, 'pulli', null, .42]], S + .7, stand.HELD)); await Promise.all([a, b]); await dick(); return; }
  const z = f('ZAHL'); z.liste.visible = false; z.setz({ ...RUHE.ZAHL, foreL: .3 }); spaeter(.7, () => Z.weg('rest', false)); z.g.position.z = -.5; await Promise.all([gang('HELD', [[3.4, .4, 'decke', null, .45]], S + .8, stand.HELD), gang('MUTTER', [[1.6, .3, 'pulli', null, .5]], S, stand.MUTTER), gang('ZAHL', [[-2.3, -.2, 'pulli', null, .4]], S - .7, stand.ZAHL)]); await dick();
}
/* both stand there as if nothing were the matter, and the stack behind them rises a metre above their heads */
function versteckt(da, zack) { for (const n of ['HELD', 'MUTTER']) { const a = f(n); weg(Q['stapel' + n]); Q['stapel' + n] = null; if (da) { Q['stapel' + n] = an(a.g, K.stapel(n === 'HELD' ? 0 : 1), 0, 0, -.22); const o = { armL: -.35, foreL: .95, armR: .35, foreR: -.95 }; o.foreL = -.5; o.foreR = .5; halte(a, null); halte(a, o, zack); stell(a, { ...LAUNE.froh, lid: .1, lean: 0, lookX: n === 'HELD' ? -.4 : .7, lookY: 1 }, zack); a.sagMund('o'); } else { loesen(n, zack); a.sagMund('zu'); } } if (da && !zack) fx.papier(.6); }

/* ---------- everything has to go ---------- */
const KITTEL = 1.75; // x of the overall on the floor
async function kittel(z, zack) {
  const h = f('HELD'), k = f('KOWALKE'), weiss = i => { if (Q.weiss?.[i]) return; (Q.weiss ??= [])[i] = an(k[i ? 'armR' : 'armL'].userData.hand, K.handschuh(), 0, -.24, .07); }; if (z === 'faellt') {
    const liegt = () => { weg(Q.steht); Q.steht = null; Q.haufen = an(buehne(), new T.Group(), KITTEL, 0, .75); put(Q.haufen, K.kittelLiegt(), 0, 0, 0); const e = put(Q.haufen, etikettKarte(TEXT.dritte, 1.5), .1, .3, .08); e.rotation.z = .07; }; if (zack) { regieKostuem('aus'); hin(h, 3, .3); weiss(0); weiss(1); hin(k, 1.05, .5); if (da('BRÖMMEL')) hin(f('BRÖMMEL'), -.9, -.2); return liegt(); } still(); /* while it falls the two are already on their way to it, he with white gloves */ spaeter(.95, () => { weiss(0); weiss(1); fx.papier(.4); geht('BRÖMMEL', -.9, -.2, .7, { spur: null }); geht('KOWALKE', 1.05, .5, .8, { spur: null }); });
    h.setz({ ...LAUNE.muede, sq: -.1, nod: -.08 }); if (!await ruhe(.35)) return; h.setz({ sq: .03, nod: 0 }); if (!await ruhe(.15)) return; /* he steps out of it, and it goes on standing there */ Q.steht = an(buehne(), new T.Group(), h.P.x - .1, 0, .55); put(Q.steht, K.kittelSteht(), 0, .1, 0); weg(Q.knitter); Q.knitter = null; regieKostuem('aus'); fx.papier(.7); geht('HELD', 3, .3, .4); if (!await ruhe(.75)) return; const s = Q.steht; for (const n of ['HELD', 'KOWALKE', 'MUTTER', 'SCHACHT', 'BRÖMMEL', 'ZAHL']) schau(n, KITTEL, -.8); for (const w of [.05, -.06, .08]) { s.rotation.z = w; if (!await ruhe(.1)) return; } if (!await lauf(5, p => { s.rotation.z = .08 + 1.35 * p * p; s.position.x = KITTEL + .6 + .1 * p; })) return; liegt(); fx.pfumpf(.5); staub(KITTEL, .05, 1, 4, 1.3); return; }
  /* white gloves, finger by finger; then he lifts it by the shoulders and turns it round */
  const hat = () => { weg(Q.haufen); Q.haufen = null; Q.gehoben = true; if (Q.brett) Q.brett.visible = false; const g = Q.kittel = an(k.body, new T.Group(), 0, .12, .7); put(g, K.kittelHinten(), 0, 0, 0); const e = put(g, etikettKarte(TEXT.dritte, 1.2), .02, .98, .05); e.rotation.z = .08; k.fest = { armL: -.62, foreL: .95, armR: .62, foreR: -.95 }; stell(k, k.fest, zack); };
  if (zack) { weiss(0); weiss(1); return hat(); } still(); await daSein('KOWALKE'); if (Q.brett) Q.brett.visible = false; for (let i = 0; i < 2; i++) { weiss(i); k.impuls(i ? { foreR: .3 } : { foreL: -.3 }); if (!await ruhe(.12)) return; }
  halte(k, { ...reicht('KOWALKE', 'armR', KITTEL + .1, .75, .8, { sq: -.2, lean: -.1 }), armL: -.1, foreL: .6, sq: -.2, lean: -.1 }); k.setz({ lookX: .6, lookY: -1 }); if (!await ruhe(.4)) return; k.fest = null; k.setz(gerade); hat(); fx.papier(.7); Q.kittel.scale.x = .2; for (const s of [.2, .6, 1]) { Q.kittel.scale.x = s; if (!await ruhe(TAKT)) return; } k.setz({ ...LAUNE.froh, lookX: 0, lookY: -.3 }); await ruhe(.3);
}
/* the clipboard is needed again: the overall goes over his arm, label outside */
const ueberDenArm = () => { const g = Q.kittel; if (!g) return; Q.gehoben = false; g.position.set(-.92, .12, .5); g.scale.set(.62, .74, 1); g.rotation.z = .05; f('KOWALKE').fest = null; brettArm(true); };
/* once round the hero with a magnifying glass, and under his shoe */
async function umrundet(zack) {
  const k = f('KOWALKE'), h = f('HELD'), zurueck = [1.05, .5]; if (zack) return hin(k, ...zurueck); still(); await daSein('HELD'); const l = Q.lupe = aufrecht(k, an(k.armR.userData.hand, K.lupe(), 0, -.05, .12), 'armR'); k.setz({ armR: 1.35, foreR: .5, ...LAUNE.prueft, lookX: 1 }); h.setz({ ...LAUNE.neutral, lookX: -1 }); if (!await ruhe(.2)) return; const x0 = k.P.x, z0 = k.g.position.z, hx = h.P.x, hz = h.g.position.z;
  if (!await lauf(21, (p, i) => { const w = Math.PI + 2 * Math.PI * weich(p), r = p < .15 || p > .85 ? hx - x0 : 1.15; const x = hx + Math.cos(w) * Math.max(1.1, r), z = hz - Math.sin(w) * -1.05; k.sofort({ x, lean: Math.sin(i * 1.2) * .05, y: Math.abs(Math.sin(i * 1.2)) * .06, lookX: Math.sign(hx - x) || 1, lookY: Math.sin(i * .7) * .6 }); k.g.position.x = x; k.g.position.z = p > .92 ? z0 : z; h.setz({ lookX: Math.max(-1, Math.min(1, x - hx)) }); })) return;
  hin(k, ...zurueck); k.sofort({ y: 0, lean: 0 }); /* the sole too */ h.setz({ y: .14, tilt: .06, lookX: -1, lookY: -1 }); k.setz({ sq: -.2, lookX: 1, lookY: -1, ...reicht('KOWALKE', 'armR', hx - .8, .6, hz, { sq: -.2 }) }); if (!await ruhe(.5)) return; h.setz({ y: 0, tilt: 0, lookY: 0 }); k.setz({ sq: 0, lookY: 0, armR: .45, foreR: -1.35 }); weg(l); Q.lupe = null;
}
const ARM = { HELD: [2.95, .7], MUTTER: [4.52, .85] };
async function umarmt(zack) {
  const h = f('HELD'), m = f('MUTTER'), eng = () => { halte(h, { lean: -.05, tilt: -.13, armL: -.2, foreL: 1.0, armR: .9, foreR: .5 }, zack); halte(m, { lean: .07, tilt: .1, armL: -.5, foreL: .9, armR: .35, foreR: -1.5 }, zack); stell(h, { lid: 2, browA: .1, browY: .1, lookX: 0, lookY: 0 }, zack); stell(m, { lid: 2, browA: .1, browY: .1, lookX: 0, lookY: 0 }, zack); h.fest.lid = m.fest.lid = 2; h.sagMund('grins'); m.sagMund('grins'); Q.arm = an(m.body, K.umarmArm(), -.95, 1.02, .62); Q.arm.scale.setScalar(1); };
  if (zack) { hin(h, ...ARM.HELD); hin(m, ...ARM.MUTTER); return eng(); } still(); m.setz({ ...LAUNE.froh, lookX: -1, armL: -1.3, foreL: -.2, armR: 1.1, foreR: .2 }); h.setz({ ...LAUNE.froh, lookX: 1 }); geht('HELD', ...ARM.HELD, .4); if (!await geht('MUTTER', ...ARM.MUTTER, .45, { spur: null })) return; eng(); h.impuls({ sq: -.07 }); m.impuls({ sq: -.05 }); fx.pfumpf(.2);
}
/* The four go off as carriers. Behind the two at the front the way is free then, for things that have feet */
const HINTEN = -1.15, AB = -8.6;
const zieht = (g, fuesse, von, bis, n, o = {}) => lauf(n, (p, i) => { const e = o.ruckt ? p : weich(p); g.position.x = von + (bis - von) * e; g.position.y = (o.hoch ?? .3) + Math.abs(Math.sin(i * .95)) * (o.hub ?? .05); g.rotation.z = (o.dreh ?? 0) + Math.sin(i * .95) * (o.wackelt ?? .015); fuesse?.forEach(q => { q.position.x = g.position.x + q.ab; q.schritt(i); }); });
const fuss = (art, ab, z, breit) => { const g = put(buehne(), K.traegerfuesse(art, breit), 0, 0, z); g.ab = ab; return g; };
/* 0: she leads the way with an empty hand, behind her the teacher with the carpet. Nobody waits for the two, there is still talking. 1: Kowalke winds the clock in passing, dutifully, and takes it along; the watchman has the overall on its hanger and the red chair under his arm. 2: the wardrobe, the bed, and what somebody has tied to the bed. 1.4 between any two, all of them along the back, so that each stands alone in the bright door for a moment */
const MIT = [['rolle'], ['wecker', 'buegel', 'kleinstuhl'], ['schrank', 'bett', 'stuhl']], GEHEN = [['SCHACHT', 'ZAHL'], ['KOWALKE', 'BRÖMMEL'], []];
async function zug(n, zack) {
  const fort = g => { if (g) g.visible = false; }; if (zack) { for (let i = 0; i <= n; i++) { MIT[i].forEach(d => fort(Z.zugDing(d))); GEHEN[i].forEach(k => { f(k).g.visible = false; }); } if (n) Z.weckerTut('aus', true); if (n === 2) Z.schildAb(); return; }
  const q = Q, mit = async (k, s, jeder, dinge) => { geht(k, AB - .4, HINTEN, s, { spur: null }).then(() => { if (Q === q) { f(k).g.visible = false; dinge.forEach(fort); } }); while (Q === q && f(k).g.visible) { jeder(f(k)); if (!await ruhe(TAKT)) return; } };
  if (n === 0) {
    const s = f('SCHACHT'), z = f('ZAHL'); s.setz({ ...LAUNE.froh, armL: -1.3, foreL: -.2 }); mit('SCHACHT', 1.5, () => { }, []); if (!await geht('ZAHL', -2.5, HINTEN, .6, { spur: null })) return; z.setz({ sq: -.22, lookY: -1 }); if (!await ruhe(.2)) return; const g = Z.zugDing('rolle'); fx.pfumpf(.4); z.liste.visible = false; halte(z, { armL: -1.6, foreL: 1.9, armR: 1.6, foreR: -1.9 }); z.setz({ sq: 0, lookY: 0 });
    return mit('ZAHL', 2.1, () => { g.position.set(z.P.x + .1, z.g.position.y + 2.72, HINTEN + .3); g.rotation.z = Math.sin(z.P.x * 4) * .04; }, [g]);
  } still();
  if (n === 1) {
    const b = f('BRÖMMEL'), k = f('KOWALKE'), uhr = Z.zugDing('wecker'), W = uhr.position.x, y0 = uhr.position.y; halte(k, null); if (Q.brett) Q.brett.visible = false; weg(Q.kittel); Q.kittel = null; k.traegt = false; const B1 = Z.zugDing('buegel'), S1 = Z.zugDing('kleinstuhl'), sx = S1.position.x; B1.scale.setScalar(.95); halte(b, { armL: -1.5, foreL: -.9, armR: .5, foreR: -.5 }); const haelt = () => { B1.position.set(b.P.x - 1.15, .62 + b.g.position.y, b.g.position.z + .12); B1.rotation.z = Math.sin(b.P.x * 3.2) * .1; if (b.P.x < sx + .1) { S1.position.set(b.P.x + .85, .85 + b.g.position.y, b.g.position.z + .1); S1.rotation.z = -.5; } }; haelt(); geht('BRÖMMEL', -1.6, HINTEN - .3, .5, { spur: null }).then(haelt); spaeter(.25, haelt);
    if (!await geht('KOWALKE', W - .8, HINTEN, .4, { spur: null })) return; k.setz(reicht('KOWALKE', 'armR', W - .2, 1.7)); fx.aufziehen?.(.3); if (!await ruhe(.45)) return; haelt(); Z.weckerTut('laeutet', false); halte(k, { armR: .8, foreR: .75, armL: .15, foreL: 1.6 });
    /* he passes him, and 1.4 later it is the watchman's turn */ mit('KOWALKE', 2.7, () => { const e = Math.max(0, Math.min(1, (W - .8 - k.P.x) / .5)); uhr.position.set(k.P.x + .8, y0 + .55 * e + Math.abs(Math.sin(k.P.x * 5)) * .05, HINTEN + .18); }, [uhr]).then(() => { if (Q === q) Z.weckerTut('aus', true); });
    while (k.P.x > b.P.x - 1.4) if (!await ruhe(TAKT)) return; mit('BRÖMMEL', 1.9, haelt, [B1, S1]); while (b.P.x > -4.2) if (!await ruhe(TAKT)) return; return;
  }
  /* the wardrobe: it stops at the door, is thought over, tilted, squeezed. Plop */
  const S = Z.zugDing('schrank'), F1 = [fuss('stiefel', -.75, HINTEN - .06), fuss('lack', .75, HINTEN - .06)], x0 = S.position.x, tuer = -4.55; S.position.z = HINTEN; if (!await zieht(S, F1, x0, tuer, 13)) return; fx.klatsch(); B.beben(.6); fx.knarz(-.5); if (!await ruhe(.25)) return; if (!await lauf(5, p => { S.rotation.z = .2 * p; S.scale.x = 1 - .4 * p; })) return; fx.plopp(); spaeter(.5, () => { fort(S); F1.forEach(fort); Z.schildAb(); }); zieht(S, F1, tuer, -9.4, 9, { dreh: .2, ruckt: true });
  /* the bed: on tiptoe, so that the two do not notice. A rope hangs out behind it, the swivel chair is tied to it. The pillow slides off and lands on the seat */
  const g = Z.zugDing('bett'), F2 = [fuss('socken', -1.25, HINTEN - .06), fuss('lack', 1.2, HINTEN - .06)], bx = g.position.x, D = Z.zugDing('stuhl'), dx = D.position.x, seil = put(buehne(), K.seil(), 0, 0, HINTEN + .02), kissen = put(buehne(), K.kissen(), 0, 0, HINTEN + .3); g.position.z = HINTEN; kissen.visible = seil.visible = false; Z.kissenWeg(); kissen.visible = true; let faellt = 0, zieht9 = false;
  const hinten = () => { const x = g.position.x; if (x + 3 < dx && !zieht9) { zieht9 = true; D.position.z = HINTEN - .02; fx.flupp(.1); } if (zieht9) { D.position.x = x + 3 + Math.sin(x * 2.2) * .12; D.rotation.z = Math.sin(x * 3) * .07; } seil.visible = x < dx - 1; const e = zieht9 ? D.position.x : dx; seil.position.x = x + 1.62; seil.scale.x = Math.max(.1, Math.min(1.5, e - x - 1.62)); if (zieht9 && x < -.8) faellt = Math.min(1, faellt + .2); if (faellt === .2) fx.plopp(); const p = faellt; kissen.position.set((x + 1.05) * (1 - p) + D.position.x * p, (g.position.y + .86) * (1 - p) + 1.12 * p + Math.sin(p * 3.14) * .7, HINTEN + .3); kissen.rotation.z = p * -.25; };
  if (!await lauf(34, (p, i) => { const e = weich(i / 40); g.position.x = bx + (-12.4 - bx) * e; g.position.y = .26 + Math.abs(Math.sin(i * .95)) * .07; g.rotation.z = Math.sin(i * .95) * .012; F2.forEach(q => { q.position.x = g.position.x + q.ab; q.schritt(i); }); hinten(); })) return; [g, D, seil, kissen, ...F2].forEach(fort);
}

/* ---------- twelve times a second ---------- */
B.schritte.add(n => {
  for (const [a, w] of [...wandert]) schritt(a, w); for (const m of koerper) { m.aufrecht?.(); if (m.boden) m.position.y = -m.boden.g.position.y / m.boden.g.scale.y; }
  for (const k in SITZEN) { const a = f(k); if (a.backen) { const pust = !a.redet && a.eyes.length; a.head.scale.x = pust ? 1.1 + Math.sin(n * .9) * .012 : 1; } }
  const w = Q.rueckenHELD; if (w?.winkt) w.arm.rotation.z = -.35 + Math.sin(n * .75) * .3;
});
/* called after every entrance, also while a scene is being rebuilt. a: the arguments of @auf */
export function nachAuf9(a) {
  const n = a[0], g = f(n), S = szene(); g.last = null; g.body.visible = true; R.quelle(n); if (n === 'HELD') { if (Q.zu) g.g.visible = false; if (g.kittel[0].visible && !Q.knitter) Q.knitter = an(g.body, K.knitter(), 0, .24, .16); }
  if (n === 'KOWALKE') { if (Q.brett) { weg(Q.brett); Q.brett = null; g.traegt = false; g.fest = null; } g.mopp.visible = false; g.sofort(RUHE.KOWALKE); weg(Q.pappe); Q.pappe = null; } if (n === 'ZAHL' || n === 'MAMA') g.liste.visible = true; if (n === 'ZAHL' && S === 'umzug') verkleidet(); if (n === 'MUTTER') { for (const m of g.tasche) m.visible = false; /* she is at home */ if (a.includes('innen')) flach(n, .5); } if (n === 'BRÖMMEL') { if (['abend', 'heimlich', 'umzug'].includes(S)) pullover(); if (S === 'heimlich') { g.lampe.visible = true; g.lampeW = 0; g.lampe.position.set(.28, -.34, .06); } }
}

/* ---------- shots ---------- */
const CUT = ['ruecken', 'brot9', 'boden9'];
/* what is typed over a close-up: the stamps stay beside the strip and never land on the label or the floor */
export const nah9 = () => CUT.includes(Q.schuss);
/* Nobody sees a duck in a close-up: for as long as it flies the picture shows the whole place */
export function blickWeg9() { if (!nah9()) return null; const alt = Q.schuss, q = Q, geh = n => B.schuss(einstellung9(n)); geh(alt === 'ruecken' ? 'daheim' : 'zimmer'); return () => { if (Q !== q) return; R.stille(true); geh(alt); if (alt === 'brot9') riecht(true); if (alt === 'ruecken') sucht(); }; }
export const SCHUSS9 = { ...Z.SCHUSS_A, ...Dh.SCHUSS_A, brot9: [-.45, 1.53, 4.5, -.45, 1.16, 1.2] /* a little higher than in zimmer.js: the bubble must not touch her glasses */ };
export function einstellung9(name) {
  if (name === 'schildchen') { Q.schreibt = true; return 'eintritt'; } if (Q.schreibt) { Q.schreibt = false; pappschild('HELD'); } if (name === 'brot9' || name === 'ruecken') R.stille(); const E = SCHUSS9[name] ?? name; if (Q.riecht && name !== 'brot9') richtetAuf(); if ((name === 'ruecken') !== !!Q.gross) rueckenBild(name === 'ruecken'); if (name === 'boden9' !== !!Q.vonHinten) vonHinten(name === 'boden9');
  if (CUT.includes(name) || CUT.includes(Q.schuss)) B.schuss(E, true); Q.schuss = name; return E; // cut, not a flight
}
/* both look at the floor with us: from above and behind, their heads at the lower edge */
const HINTER = { MUTTER: [1.2, 2.9], HELD: [4.8, 2.7] };
function vonHinten(da) { if (szene() !== 'leer') return; if (da) { Q.vonHinten = {}; for (const [n, m] of [['HELD', K.heldRuecken()], ['MUTTER', K.mutterRuecken()]]) { const a = f(n); Q.vonHinten[n] = [a.Z.x, a.g.position.z]; hin(a, ...HINTER[n]); ruecken(n, m); } return; } for (const n in Q.vonHinten) { hin(f(n), ...Q.vonHinten[n]); ruecken(n, null); } Q.vonHinten = null; }

const VON = { flur: () => Z.tuerPunkt(), fenster: () => Z.fensterPunkt() };
export const befehle9 = {
  daheim: (a, zack) => daheim(a[0], zack),
  /* without a name: he looks for the one behind him */
  umdreh: (a, zack) => { if (a[0]) return zurMutter(true, zack); if (!zack) sucht(); },
  klemmbrett: (a, zack) => klemmbrett(a[0] === 'haken', zack),
  zimmer: (a, zack) => { const S = szene(); if (!Q.fertig) { Q.fertig = true; Z.zimmer(a[0], true); if (!['zimmer', 'leer'].includes(S)) Z.eingerichtet(); if (S === 'abend') Z.zeit('abend'); if (S === 'umzug') { Z.zeit('nacht'); Z.lampe(false, true); } if (['abend', 'heimlich'].includes(S)) Z.berg('hoeher', true); if (a[0] !== 'menge') return; } const w = Z.zimmer(a[0], zack); if (S === 'heimlich' && a[0] === 'ordentlich') { Z.stuhlBleibt(); /* somebody sits on it */ if (!zack) Z.glanz(); } return w; },
  sack: (a, zack) => sackTut(a[0], zack),
  wecker: (a, zack) => wecker(a[0], zack),
  etikett: (a, zack) => { if (a[0] === 'haustuer') { pappschild(zack ? null : 'KOWALKE'); if (!zack) { f('HELD').setz(RUHE.HELD); fx.papier(.6); return ruhe(.35); } f('HELD').sofort(RUHE.HELD); return; } if (zack) { Z.etikett(a[0], true); return laesstLos(true); } return Z.etikett(a[0], false).then(() => laesstLos(false)); },
  tuerschild: (a, zack) => { tuerschild(zack); },
  kasse: () => Z.kasse(true),
  beugt: (a, zack) => a[1] === 'brot' ? riecht(zack) : imBerg(zack),
  staubsauger: (a, zack) => staubsauger(zack),
  berg: async (a, zack) => { if (a[0] === 'zahl') return ausDemBerg(zack); if (a[0] === 'stuhl') { const m = f('MUTTER'); if (zack) return Z.berg('stuhl', true); still(); m.setz({ ...reicht('MUTTER', 'armL', P.berg[0] + .5, 1, -.5), lookX: -1, lookY: -.5 }); if (!await ruhe(.35)) return; const p = Z.berg('stuhl', false); if (!await ruhe(.4)) return; m.setz({ armL: -2.1, foreL: -.2 }); await p; m.setz(RUHE.MUTTER); return; } if (a[0] === 'aermel') { const m = f('MAMA'); if (!zack) await daSein('MAMA'); if (!zack) m.setz({ ...LAUNE.neutral, lookX: -1, lookY: .3 }); const p = Z.berg('aermel', zack); if (zack) return p; await p; m.setz({ ...LAUNE.stutzt, lookX: 1, lookY: -.2 }); return; } return Z.berg(a[0], zack); },
  greift: (a, zack) => greift(a[0], zack),
  droht: (a, zack) => droht(a[0], zack),
  /* a flat hand, as in front of a painting. weg: he takes it down */
  wehrt: async (a, zack) => { const k = f(a[0]), o = a[1] === 'weg' ? RUHE.KOWALKE : { armR: 1.5, foreR: .12, armL: -.3, foreL: .2, lookX: 1 }; if (zack) return k.sofort(o); await daSein(a[0]); k.setz(o); if (a[1] !== 'weg') await ruhe(.2); },
  setztsich: (a, zack) => setztsich(zack),
  zimmertuer: (a, zack) => zimmertuer(a[0], zack),
  winkt: async (a, zack) => { if (!zack && !await daSein('HELD')) return; winkt(zack); },
  wache: (a, zack) => wache(a[0], zack || !document.querySelector('#vorhang')?.classList.contains('auf')), // behind the closed curtain he sleeps already
  /* fertig: go on when she has put it away; usually she has */
  jahreskarte: (a, zack) => { if (a[0] === 'fertig') return zack ? undefined : Q.karte; Q.karte = jahreskarte(zack); },
  hand: (a, zack) => hand(a[0], zack),
  lampe: async (a, zack) => { Z.lampe(a[0] === 'an', zack); if (a[0] === 'an') return Z.kegel(1.45, .75, .6); loesen('MUTTER', zack); if (zack) { f('BRÖMMEL').lampe.visible = false; return; } still(); for (const n of ['HELD', 'MUTTER', 'ZAHL', 'BRÖMMEL']) if (da(n)) { f(n).setz({ ...LAUNE.stutzt, lid: 1 }); spaeter(.22, () => f(n).setz({ lid: 0, lookX: -1 })); } f('BRÖMMEL').fest = { ...SITZT }; f('BRÖMMEL').schlaeft = f('BRÖMMEL').lampe.visible = false; },
  leise: a => R.leise(a[0] === 'an'),
  raeumt: (a, zack) => raeumt(+a[0], zack),
  versteckt: (a, zack) => versteckt(a[0] === 'an', zack),
  schrank: (a, zack) => { if (!da('SCHACHT')) return zack ? undefined : fx.knarz(-.8); /* he is outside by now */ if (!zack) for (const n of ['SCHACHT', 'KOWALKE', 'BRÖMMEL', 'HELD']) schau(n, P.schrank[0], .3); return Z.schrankTut(a[0], zack); },
  kittel: (a, zack) => kittel(a[0], zack),
  umrundet: (a, zack) => umrundet(zack),
  umarmt: (a, zack) => umarmt(zack),
  zug: (a, zack) => zug(+a[0], zack),
  fund: (a, zack) => Z.fund(zack),
  fern: (a, zack) => { still(zack); for (const n of ['HELD', 'MUTTER']) f(n).g.visible = false; return Z.fern(zack); },
  /* ZAHL fenster: he really stands outside, his nose at the pane, and behind him three of the class */
  stimme(a, zack, regie) { const [n, wo] = a; if (wo === 'fenster') { const g = regie.auf([n, String(P.fenster[0] + .62), 'sofort', 'z=-3.3']), o = B.st.ort(); flach(n, .2); g.g.scale.x *= .86; g.g.scale.y *= .86; g.liste.visible = false; halte(g, { y: .92, lean: 0 }, true); g.g.position.y = g.P.y; g.sofort({ lookX: -1 }); Z.kinder(true); Q.frei ??= [o, o.schutz]; o.schutz = [[P.fenster[0] - .1, P.fenster[0] + 1.15, 2.5, 4.4, -2.9, 5]]; for (const k of ['HELD', 'SCHACHT', 'KOWALKE']) if (da(k)) stell(f(k), { lookX: 1, lookY: .5 }, zack); if (da('SCHACHT')) halte(f('SCHACHT'), { y: .12 }, zack); return; } if (da(n)) f(n).g.visible = false; R.quelle(n, VON[wo], { x: wo === 'flur' ? -6 : P.fenster[0], blick: wo === 'flur' ? 0 : .6, r: innerHeight * .03 }); },
  /* there is only one door: everybody comes in from the left, also those who belong on the right */
  async auf(a, zack, regie) {
    const n = a[0], g = regie.auf(a); if (zack || a[2] === 'sofort') return g; const x = +a[1], z = g.g.position.z; if (!imZimmer()) { if (a.includes('innen')) { hin(g, 6.3, z); g.sofort({ x: 6.3 }); await geht(n, x, z, .7, { spur: null }); g.setz({ lookX: -1 }); } return g; }
    hin(g, n === 'ELTERN' ? -10 : -8.3, x > -4 && z > -.6 ? 1.05 : z); const w = geht(n, x, z, undefined, z < -.6 ? { spur: null } : {}); if (Q.menge) return ruhe(.2); if (n !== 'BRÖMMEL' && n !== 'MUTTER') await w; else await ruhe(.2); return g;
  },
  async ab(a, zack, regie) {
    const n = a[0], g = f(n); if (zack) { beendet(true); g.g.visible = false; if (n === 'KOWALKE') pappschild(null); return; } if (!imZimmer()) return regie.ab(a); beendet(); halte(g, null); finger(n, false); if (n === 'MUTTER' && Q.sauger) Z.saugen(false); if (n === 'BRÖMMEL') g.setz({ ...gerade }); fx.wusch(0); const w = geht(n, n === 'ELTERN' ? -10.5 : -8.4, undefined).then(ok => { if (!ok) return; g.g.visible = false; if (n === 'KOWALKE') pappschild(null); if (n === 'MUTTER') { weg(Q.sauger); Q.sauger = null; } }); if (n === 'KOWALKE' && szene() === 'eintritt') return w; await ruhe(.35);
  },
  /* somebody walks to another place, gleich: nobody waits for him. Whoever goes to the door in the end turns his back on us */
  async rueck(a, zack) {
    const n = a[0], gleich = a.includes('gleich'), zz = a.find(q => q.startsWith('z=')), z = zz ? +zz.slice(2) : undefined, x = +a[1], tuer = n === 'KOWALKE' && x < -4; if (zack) { beendet(true); hin(f(n), x, z); if (n === 'MAMA') { finger(n, false); loesen(n, true); } if (tuer) ruecken(n, K.kowalkeRuecken()); return; } still(); beendet(); if (tuer) Q.dreht = n; if (n === 'MAMA') { finger(n, false); loesen(n); } if (wandert.has(f(n)) && !gleich) await daSein(n); const weiter = async w => { if (!await w || !tuer) return; const s = f(n).g.scale; for (const q of [.5, .15]) { s.x = q * s.y; if (!await ruhe(TAKT)) return; } ruecken(n, K.kowalkeRuecken()); s.x = s.y; Q.dreht = null; }, w = weiter(geht(n, x, z)); if (!gleich) await w;
  }
};
/* the state in short, for the test that resumes at every line */
/* where somebody who is still walking will stand in the end */
export const zielZ = n => wandert.get(f(n))?.z;
export const zustand9 = () => { const an = m => +!!m?.visible, ziel = n => { const a = f(n), w = wandert.get(a); return da(n) && Math.abs(a.Z.x) < 8 ? `${n[0]}${n[1]}${a.Z.x.toFixed(1)}/${(a.fest?.y ?? 0).toFixed(1)}/${(w ? w.z : a.g.position.z).toFixed(1)}${a.body.visible && Q.dreht !== n ? '' : 'R'}` : ''; }; return JSON.stringify({ zimmer: imZimmer() ? Z.zustand() : 0, haus: B.ortIst() === 'eingang' ? Dh.zustand() : 0, wer: Object.keys(RUHE).concat('KLASSE', 'ELTERN').map(ziel).join(' '), sack: an(Q.sack) + (Q.greift ?? ''), brett: an(Q.brett) + '/' + an(Q.brett?.haken), teller: an(Q.teller), pappe: an(Q.pappe), sitzen: +!!Q.sitzen, sauger: da('MUTTER') && Math.abs(f('MUTTER').Z.x) < 8 ? an(Q.sauger) : 0, wach: +!!Q.wach, stapel: an(Q.stapelHELD), kittel: [an(Q.haufen), an(Q.kittel), +!!Q.weiss], arm: an(Q.arm), schal: +!!Q.verkleidet }); };
