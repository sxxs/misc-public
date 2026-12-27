// Episode 5: the things on stage and the longer movements around the dinosaur. Every function takes zack: true while the stage is being set (no waiting, no noise, final state at once).
// Everything built here hangs in one group or on a figure and is taken away with every change of place.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import { LAUNE } from './figuren.js';
import { fx } from './ton.js';
import { warte, nach } from './uhr.js';
import * as Fl from './flaechen.js';

const TAKT = 1 / 12, f = n => B.fig[n], ort = () => B.st.ort(); let G = null, Q = {}, amKoerper = [], zurueck = [];
const buehne = () => (G ??= gruppe(B.szene()));
/* a prop in somebody's hand or on the body, gone after the scene */
const anFigur = (p, m, x, y, z) => { put(p, m, x, y, z); amKoerper.push(m); return m; };
const weg = m => { if (!m) return; m.removeFromParent(); dispose(m); amKoerper = amKoerper.filter(x => x !== m); };
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } amKoerper.slice().forEach(weg); zurueck.forEach(z => z()); zurueck = []; Q = {}; schweben.clear(); if (f('HELD').traegt === true) f('HELD').traegt = false; /* the hero of act 2 has a function there */ });
const schweben = new Set(); B.schritte.add(n => { for (const s of [...schweben]) s(n); });
const flach = (m, x, y, z) => { m.rotation.x = -Math.PI / 2; m.castShadow = false; return put(buehne(), m, x, y, z); };
const lauf = async (n, g) => { const alt = G; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (G !== alt && alt) return; } };

/* ---------- the signs, small ---------- */
/* schmutzig, held, tisch, klammer, sockel, weiss, kurz */
export function schildchen(z, zack) {
  const o = B.ortIst(); Fl.schild(z, o); if (z === 'weiss') { Q.karte ??= anFigur(f('HELD').body, Fl.kleinesSchild('weiss', 1.05), 0, 1.02, .62); f('HELD').setz({ armR: -.35, foreR: -.75, armL: .35, foreL: .75 }); if (!zack) fx.papier(); return; }
  weg(Q.schild); weg(Q.wort); Q.schild = Q.wort = null;
  if (f('HELD').traegt === true) { f('HELD').traegt = false; f('HELD').setz({ armL: -.12, foreL: .12 }); }
  if (z === 'held') { const h = f('HELD'), m = Q.schild = Fl.kleinesSchild('messing', 1.18), g = anFigur(h.armL.userData.hand, new T.Group(), 0, 0, .3); g.add(m); m.position.set(.12, .1, 0); Q.schild = g; h.traegt = true; h.setz({ armL: -.35, foreL: 1.4, armR: .12, foreR: -.12 }); /* in front of the chest: the word has to be seen above the strip */ const s = () => { g.rotation.z = -(h.P.armL + h.P.foreL) - h.P.lean + .05; }; s(); schweben.add(s); if (!zack) { fx.klatsch(); h.impuls({ sq: -.05 }); } return; }
  const pf = ort().pfosten; if (pf) { pf.visible = true; Q.schild = put(buehne(), Fl.kleinesSchild('messing', 1.55), pf.position.x, 1.24, pf.position.z + .06); Q.schild.rotation.x = -.12; }
  else if (o === 'eingang') { Q.schild = put(buehne(), Fl.kleinesSchild('messing', 1.22), -4.5, 1.46, 1.32); Q.schild.rotation.set(-.2, 0, .02); Q.wort = put(buehne(), card(1.1, .3, k => { k.cut([[-.5, .04], [.5, .05], [.49, .25], [-.5, .24]], '#dda733', { edge: .025 }); k.text('(ausgestorben)', 0, .1, .125, '#4a2f08', 'Atkinson'); }, { px: 260, glow: '#ffffff', glowI: .2 }), -4.42, .93, 1.62); Q.wort.rotation.z = -.05; }
  else { Q.schild = put(buehne(), Fl.kleinesSchild('messing', 1.3), -4.2, 1.5, 1.3); Q.schild.rotation.set(-.14, 0, -.02); }
  if (!zack && z === 'tisch') fx.klatsch();
}
/* Kowalke nails the white card to the wall. Behind the closed curtain (zack) it simply hangs */
export async function haengt(zack) {
  const x = 4.15, y = 4.95, fertig = () => { Fl.haengt(); weg(Q.karte); Q.karte = null; f('HELD').setz({ armR: .12, foreR: -.12, armL: -.12, foreL: .12 }); Q.wand ??= put(buehne(), Fl.kleinesSchild('weiss', 2.8), x, y, -2.8); Q.wand.rotation.z = .02; ort().schutz = [[x - 1.4, x + 1.4, y, y + 1.1, -2.8, 1.2]]; Q.nagel ??= put(buehne(), card(.2, .2, k => k.dot(0, .1, .045, F.rot)), x, y + .4, -2.76); }; if (zack) return fertig();
  const k = f('KOWALKE'), x0 = k.Z.x, z0 = k.g.position.z, leiter = put(buehne(), card(2, 2.2, k => { for (const s of [-1, 1]) k.line([[s * .72, .05], [s * .3, 1.75]], '#a9743b', .11); for (const [y, w] of [[.4, .6], [.85, .5], [1.3, .4]]) k.line([[-w, y], [w, y]], '#8a5a30', .09); k.rect(-.5, 1.66, 1, .16, '#c08a4c', { edge: .03 }); }), 4.75, 0, -1); fx.klatsch(); k.g.position.z = -.95; k.setz({ x: 4.75, y: 1.75 }); await warte(.4); const hm = anFigur(k.armL.userData.hand, card(1.2, .9, k => { k.rect(-.05, .05, .1, .7, '#b98b52', { edge: .025 }); k.kurve([[-.3, .58], [.3, .58], [.3, .84], [-.3, .84]], '#5c6a75', { edge: .035 }); }), 0, -.1, .08); fertig(); fx.papier();
  for (let i = 0; i < 3; i++) { k.setz({ armL: -2.5, foreL: -.5, lookX: -1, lookY: .6 }); await warte(.17); k.sofort({ armL: -1.8, foreL: -.2 }); fx.hammer(); B.beben(.35); await warte(.13); } weg(hm); k.setz({ armL: -.75, foreL: .95, armR: .25, foreR: .2, lookY: 0 }); await warte(.3); k.setz({ x: x0, y: 0 }); await warte(.25); k.g.position.z = z0; weg(leiter); fx.klatsch(); await warte(.15);
}

/* ---------- forms ---------- */
const zettelchen = () => card(.8, .95, k => { k.cut([[-.31, .05], [.31, .06], [.3, .86], [-.31, .87]], '#f3ecd6', { edge: .03 }); k.rect(-.22, .72, .3, .06, F.tusche, { edge: 0 }); for (let y = .2; y < .66; y += .11) k.line([[-.22, y], [.22, y]], '#8a93a8', .018); });
export function formular(art, name, zack) { if (art === 'stempel') { const w = Fl.offen() ? null : ['KOWALKE', 'SCHACHT'].find(n => f(n).g.visible); return w && !zack ? stempelt(w) : stempel(zack); } Fl.formular(art, name); if (B.ortIst() === 'eingang') blatt('tisch'); }
/* where the small sheet is: tisch (Kowalke's table at the door), held (the hero writes), aus */
export function blatt(wo) { weg(Q.blatt); Q.blatt = null; if (wo === 'tisch') { Q.blatt = put(buehne(), zettelchen(), -5.52, 1.2, 1.3); Q.blatt.rotation.z = .06; } else if (wo === 'held') { Q.blatt = anFigur(f('HELD').armL.userData.hand, zettelchen(), 0, -.5, .1); f('HELD').setz({ armL: -.35, foreL: 1.35 }); } }
/* the sheet flies through the open door, .4 s: zu 'held' or 'tisch' */
export async function blattFlug(zu, zack) {
  if (zack) return blatt('tisch'); const h = f('HELD').P.x - .5, a = [-5.45, 1.35, 1.4], b = [h, 1.35, 1.1], [v, n] = zu === 'held' ? [a, b] : [b, a]; blatt('aus'); if (zu !== 'held') f('HELD').setz({ armL: -.12, foreL: .12 }); const m = put(buehne(), zettelchen(), ...v); fx.wusch(1); await lauf(5, p => { m.position.set(v[0] + (n[0] - v[0]) * p, v[1] + Math.sin(p * Math.PI) * 1.5, v[2]); m.rotation.z = Math.sin(p * 9) * .5; m.scale.y = p < 1 ? .75 : 1; }); weg(m); blatt(zu);
}
export async function stempel(zack) { if (zack) return Fl.stempel(true); await Fl.stempel(false, warte, () => { fx.stempel(); B.beben(1); }); }
/* a stamp in Kowalke's or Schacht's hand */
export function stempelHand(wer, an) { weg(Q.stempel); Q.stempel = null; if (!an) return; const k = f(wer), m = Q.stempel = anFigur(k.armR.userData.hand, card(.9, .8, k => { k.kurve([[-.09, .26], [.09, .26], [.07, .48], [.15, .68], [-.15, .68], [-.07, .48]], '#8a5a30', { edge: .03 }); k.rect(-.3, .1, .6, .2, '#a9743b', { edge: .03 }); k.rect(-.28, .05, .56, .07, '#b3271a', { edge: .015 }); }), 0, 0, .08); m.geometry.translate(0, -.6, 0); k.setz({ armR: .9, foreR: 1.1 }); const s = () => { m.rotation.z = -(k.P.armR + k.P.foreR) - k.P.lean; }; s(); schweben.add(s); }

/* ---------- the stone: as big as a head, two craters that look like tired eyes by accident ---------- */
const steinKarte = () => card(1.3, 1.1, k => { k.cut([[-.46, .1], [-.16, .04], [.3, .06], [.52, .3], [.5, .62], [.26, .94], [-.14, .98], [-.46, .76], [-.56, .4]], '#4a4650', { edge: .045, shade: .45, jit: .05 }); k.kurve([[-.36, .72], [-.1, .84], [.16, .84], [.06, .92], [-.16, .92]], '#67616e', { edge: 0 }); for (const [x, y, r] of [[-.17, .56, .13], [.2, .55, .115]]) { k.ell(x, y, r, r * .86, '#242029', { n: 11, edge: 0, shade: .2 }); k.kurve([[x - r * 1.15, y + r * .2], [x + r * 1.15, y + r * .3], [x + r, y + r], [x - r, y + r]], '#5a5561', { edge: 0 }); k.dot(x + .01, y - r * .32, r * .3, '#77707e', r * .16); k.line([[x - r * .8, y - r * 1.15], [x, y - r * 1.4], [x + r * .8, y - r * 1.12]], '#37323d', .022); } k.line([[-.1, .27], [.04, .24], [.16, .27]], '#2b2630', .024); k.dot(.36, .34, .04, '#2f2a35'); k.dot(-.38, .34, .03, '#2f2a35'); k.dot(.02, .74, .026, '#2f2a35'); });
const LOCH = [1.62, 1.55];
export async function stein(art, zack) {
  const bauStein = (x, y, z, s = 1) => { if (Q.stein) weg(Q.stein); Q.stein = gruppe(buehne(), x, y, z); put(Q.stein, steinKarte(), 0, 0, 0); Q.stein.scale.setScalar(s); return Q.stein; };
  if (art === 'weg') { weg(Q.stein); Q.stein = null; return; }
  if (art === 'verhoer') { Q.kiste ??= put(buehne(), card(2.1, 1.4, k => { k.rect(-.85, .04, 1.7, 1.12, '#b98142', { edge: .05 }); for (const y of [.4, .76]) k.line([[-.82, y], [.82, y]], 'rgba(60,30,10,.45)', .025); for (const e of [-1, 1]) k.rect(e * .72 - .09, .06, .18, 1.08, '#8a5a30', { edge: .02 }); k.rect(-.58, .42, 1.16, .32, F.creme, { edge: .02 }); k.text('ZERBRECHLICH', 0, .52, .135, F.rot); }), .9, 0, .5); bauStein(.9, 1.13, .56); return; }
  if (art === 'tisch') { const s = bauStein(-3.5, 1.17, 1.06, .92), t = put(s, card(1.1, .5, k => { k.cut([[-.46, .05], [.46, .05], [.44, .38], [-.44, .4]], F.creme, { edge: .03 }); k.text('NEU HIER', 0, .15, .16, F.rot); }, { glow: '#ffffff', glowI: .15 }), .1, -.08, .1); t.rotation.z = -.04; return; }
  if (art === 'samt') { const b = f('BRÖMMEL'), g = Q.samt ??= anFigur(b.body, new T.Group(), 0, 1.02, .52); g.clear(); put(g, card(2, .8, k => { k.kurve([[-.84, .1], [-.2, .02], [.2, .02], [.84, .1], [.8, .5], [.3, .58], [-.3, .58], [-.8, .5]], '#8e1f3a'); k.line([[-.6, .32], [0, .26], [.6, .32]], '#b63a57', .035); for (const s of [-1, 1]) { k.dot(s * .82, .12, .06, F.gold); k.line([[s * .82, .1], [s * .84, .0]], F.gold, .05); } }), 0, 0, 0); put(g, steinKarte(), 0, .34, -.03).scale.setScalar(.92); const l = b.lampe.visible; b.block.visible = b.lampe.visible = false; zurueck.push(() => { b.block.visible = true; b.lampe.visible = l; }); b[zack ? 'sofort' : 'setz']({ armL: -.12, foreL: .7, armR: .12, foreR: -.7 }); return; }
  // faellt: wobbles, tips over, a hole in the floor
  const loch = () => { if (Q.loch) return; Q.loch = flach(card(3, 2, k => { k.cut([[-1, .9], [-.75, .5], [-.3, .42], [.1, .3], [.6, .5], [1, .86], [.8, 1.3], [.3, 1.42], [-.2, 1.56], [-.7, 1.36]], '#120e16', { edge: .06, jit: .08 }); for (const q of [[[-1, .9], [-1.4, .8]], [[1, .86], [1.3, 1.05], [1.42, 1]], [[.1, .3], [.2, .08]], [[-.2, 1.56], [-.34, 1.86]], [[.8, 1.3], [1.02, 1.6]]]) k.line(q, '#23202a', .035); }, { px: 100 }), LOCH[0], .012, LOCH[1] + .95); };
  if (!Q.stein) await stein('verhoer', true); const s = Q.stein, ende = () => { f('BRÖMMEL').setz({ armR: .2, foreR: .15 }); s.position.set(LOCH[0], -.42, LOCH[1]); s.rotation.z = -.2; loch(); }; if (zack) return ende();
  for (const r of [.05, -.06, .09, -.1, .04]) { s.rotation.z = r; fx.klack(.1); await warte(.13); } s.rotation.z = -.35; s.position.x += .3; fx.wackel(); await warte(.18);
  for (const [x, y, r] of [[1.38, 1.05, -.8], [1.52, .62, -1.3], [1.6, .05, -1.8]]) { s.position.set(x, y, 1 + (x - 1.3) * 1.6); s.rotation.z = r; await warte(TAKT); } ende(); fx.rums(); B.beben(2.4); staub(LOCH[0], .1, LOCH[1] + .1); for (const n of ['BRÖMMEL', 'HELD', 'AUDIOGUIDE']) if (f(n).g.visible) f(n).setz({ ...LAUNE.schreck, lookX: Math.sign(LOCH[0] - f(n).Z.x), lookY: -1 }); await warte(.55); for (const n of ['BRÖMMEL', 'HELD', 'AUDIOGUIDE']) f(n).setz({ ...LAUNE.neutral, lookY: -.8 });
}
function staub(x, y, z, n = 6) { const g = gruppe(buehne(), x, y, z), M = Array.from({ length: n }, (_, i) => { const m = put(g, card(.9, .8, k => k.kurve([[-.36, .3], [-.2, .1], [.2, .08], [.38, .32], [.26, .6], [-.1, .68], [-.34, .52]], i % 2 ? '#b9b2a6' : '#9d968c', { edge: .03 }), { cast: false }), 0, 0, i * .02); m.userData.a = i / (n - 1) * 2.6 + .27; return m; }); lauf(8, p => M.forEach(m => { const a = m.userData.a; m.position.set(Math.cos(a) * p * 1.3, Math.sin(a) * p * .9 - p * p * .4, m.position.z); m.scale.setScalar(Math.sin(Math.min(1, p * 1.1) * Math.PI) * 1.1 + .01); })).then(() => weg(g)); }

/* ---------- umbrellas at the lost property office, knocked over by a nod ---------- */
export function schirme(gefallen) { const b = Q.schirme ??= [['#c93524', -.98, .07], ['#2f7f86', -.66, -.05]].map(([c, x, r]) => { const g = gruppe(buehne(), x, 0, -.75); put(g, card(.9, 2.3, k => { k.kurve([[-.05, .05], [.05, .05], [.2, .6], [.15, 1.5], [-.15, 1.5], [-.2, .6]], c, { edge: .035 }); k.line([[0, .3], [.02, 1.4]], 'rgba(0,0,0,.25)', .025); k.line([[0, 1.45], [0, 1.85]], '#8a5a34', .06); k.g.strokeStyle = '#8a5a34'; k.g.lineWidth = .06; k.g.beginPath(); k.g.arc(.11, 1.86, .11, 0, Math.PI); k.g.stroke(); }), 0, 0, 0); g.rotation.z = r; return g; }); if (gefallen) b.forEach((g, i) => { g.rotation.z = i ? -1.62 : -1.48; g.position.set(i ? -.35 : -.8, .16, 1.55 - i * .4); }); return b; }

/* ---------- only head and neck of the dinosaur ---------- */
const KOPF = { fund: [-8.15, 2], depot: [-8.25, .55] };
/* an: comes in from the left. sucht: looks hopefully about. nickt: nods, two umbrellas fall over */
export async function dinokopf(art, zack) {
  const d = f('DINOKOPF'), [x, y] = KOPF[B.ortIst()] ?? KOPF.fund; if (B.ortIst() === 'fund') schirme(false);
  if (art === 'an') { B.auf('DINOKOPF', x, { sofort: true, y, z: B.ortIst() === 'depot' ? -.6 : -1 }); if (zack) return; d.sofort({ x: x - 4 }); d.setz({ x, lookX: 1 }); fx.knochen(.9, -.8); await warte(.55); d.impuls({ nod: -.06 }); fx.knochen(.5, -.8); return; }
  if (art === 'sucht') { if (zack) return; for (const [k, l] of [[-.25, 1], [-.3, -1], [-.12, 1]]) { d.kopfRum = l; d.setz({ kopf: k, lookX: l, lid: 0, browY: .25, hals2: l > 0 ? .1 : -.1 }); d.klapper(.4); await warte(.42); } d.setz({ ...LAUNE.neutral, kopf: 0, hals2: 0 }); return; }
  if (zack) return schirme(true); const S = schirme(false); for (let i = 0; i < 2; i++) { d.setz({ kopf: -.5, hals: -.16 }); d.klapper(1); await warte(.22); fx.knochen(.6, -.8); d.setz({ kopf: .06, hals: .03 }); await warte(.2); } d.setz({ kopf: 0, hals: 0 }); fx.schirmfaellt(); S.forEach((g, i) => { g.position.z = 1.55 - i * .4; }); await lauf(4, p => S.forEach((g, i) => { g.rotation.z = (i ? -1.62 : -1.48) * p * p; g.position.x = i ? -.66 + .31 * p : -.98 + .18 * p; })); schirme(true);
}

/* ---------- three grandmothers with umbrellas ---------- */
const OMA = [['#7b2a5c', '#f0c4a4', '#d8dbe6', F.gelb, 1.62], ['#2f7f86', '#d9a07a', '#eceef6', F.rot, 1.76], ['#c93524', '#f3c39c', '#c7b6dd', '#2b4a7d', 1.56]];
function bauOmas() {
  const g = Q.omas = gruppe(buehne(), -9, 0, 1.75), T0 = F.tusche; g.k = OMA.map(([c, h, haar, sc, S], i) => {
    const m = gruppe(g, i * .92, 0, (i % 2) * -.22), K = S + .02; m.beine = [-1, 1].map(s => { const b = gruppe(m, s * .13, .62, -.02); put(b, card(.6, .8, k => { k.cut([[-.07, .14], [.07, .14], [.08, .74], [-.08, .74]], h, { edge: .03 }); k.kurve([[-.13, .03], [.22, .03], [.12, .22], [-.12, .22]], T0, { edge: .03 }); }), 0, -.62, 0); return b; });
    put(m, card(1.7, S + 1.5, k => {
      k.kurve([[-.5, .48], [.5, .48], [.46, (.5 + S) / 2], [.5, S - .28], [.2, S], [-.2, S], [-.5, S - .28], [-.46, (.5 + S) / 2]], c); k.line([[0, .6], [0, S - .3]], 'rgba(0,0,0,.25)', .025); for (let y = .8; y < S - .3; y += .3) k.dot(.08, y, .035, F.creme); k.kurve([[-.6, S - .95], [-.42, S - 1], [-.36, S - .32], [-.48, S - .18]], c, { edge: .03 }); k.ell(-.51, S - 1, .1, .1, h, { n: 9, edge: .02 }); for (const q of [-.18, -.06, .06, .18]) k.dot(q, S - .12 - .03 * Math.cos(q * 9), .035, '#fff');
      k.ell(0, K + 1.1, .22, .2, haar, { n: 11 }); k.kurve([[-.47, K + .2], [.47, K + .2], [.45, K + .88], [0, K + 1.05], [-.45, K + .88]], haar); k.kurve([[-.3, K], [0, K - .1], [.3, K], [.42, K + .45], [.31, K + .88], [-.31, K + .88], [-.42, K + .45]], h); k.kurve([[-.45, K + .5], [-.41, K + .9], [0, K + 1.03], [.41, K + .9], [.45, K + .5], [.22, K + .74], [-.2, K + .72]], haar);
      for (const s of [-1, 1]) { k.dot(s * .16, K + .48, .1, '#fffaf0', .115); k.line([[s * .08, K + .68], [s * .25, K + .69]], '#9aa0ab', .035); k.dot(s * .27, K + .26, .07, 'rgba(224,64,90,.3)'); } k.kurve([[-.05, K + .28], [.06, K + .28], [.06, K + .38], [0, K + .44], [-.05, K + .38]], 'rgba(150,70,40,.55)', { edge: 0 }); k.line([[-.13, K + .2], [0, K + .14], [.13, K + .2]], '#6b2a22', .032); k.g.strokeStyle = F.rot; k.g.lineWidth = .036; for (const s of [-.16, .16]) { k.g.beginPath(); k.g.arc(s, K + .48, .14, 0, 7); k.g.stroke(); }
    }), 0, 0, 0); m.blick = put(m, card(.6, .2, k => { k.dot(-.16, .1, .048, T0); k.dot(.16, .1, .048, T0); }, { cast: false }), .03, K + .38, .03);
    const st = m.schirm = gruppe(m, .46, S - .92, .1); m.offen = put(st, card(2, 2.7, k => { k.line([[0, .1], [0, 2.1]], '#8a5a34', .05); for (let q = 0; q < 4; q++) { const a = -.86 + q * .43, b = a + .43, y = x => 2.42 - x * x * .42; k.cut([[a, 1.86], [(a + b) / 2, 1.95], [b, 1.86], [b * .5, y(b * .5)], [a * .5, y(a * .5)]], q % 2 ? F.creme : sc, { edge: .03 }); } k.dot(0, 2.46, .04, '#8a5a34'); }), 0, -.15, 0); m.zu = put(st, card(.6, 1.7, k => { k.kurve([[-.035, .05], [.035, .05], [.13, .5], [.1, 1.15], [-.1, 1.15], [-.13, .5]], sc, { edge: .03 }); k.line([[0, 1.1], [0, 1.45]], '#8a5a34', .05); k.g.strokeStyle = '#8a5a34'; k.g.lineWidth = .05; k.g.beginPath(); k.g.arc(.08, 1.45, .08, 0, Math.PI); k.g.stroke(); }), 0, -1.42, 0); m.zu.visible = false; put(st, card(.5, .8, k => { k.kurve([[-.3, .5], [-.12, .62], [.06, .16], [-.06, .1]], c, { edge: .03 }); k.ell(0, .12, .1, .1, h, { n: 9, edge: .02 }); }), 0, -.12, .03); return m;
  }); let n0 = 0; g.gehen = false; const s = n => { g.k.forEach((m, i) => { const a = g.gehen ? Math.sin(n * 1.5 + i * 2) : 0; m.beine[0].rotation.z = a * .5; m.beine[1].rotation.z = -a * .5; m.position.y = g.gehen ? Math.abs(Math.sin(n * 1.5 + i * 2)) * .09 : 0; m.rotation.z = g.gehen ? Math.sin(n * .75 + i) * .035 : Math.sin(n * .11 + i) * .012; }); n0 = n; }; schweben.add(s); g.ende = () => schweben.delete(s); return g;
}
/* warten: they come in from the left and stand before the dinosaur's head, one knocks on a rib. durch: umbrellas closed, in at the front, between the ribs, out at the tail and off to the right (4 s) */
export async function omas(art, zack) {
  const HALT = -4.35, d = f('DINO'); if (art === 'durch' && zack) { Q.omas?.ende(); weg(Q.omas); Q.omas = null; return; }
  const g = Q.omas ?? bauOmas(); if (art === 'warten') { const zuklappen = m => { m.offen.visible = false; m.zu.visible = true; }; if (zack) { g.position.x = HALT; zuklappen(g.k[2]); return; } g.position.x = -9.6; g.gehen = true; fx.trappel(); const n = 15; await lauf(n, p => { g.position.x = -9.6 + (HALT + 9.6) * p; }); g.gehen = false; const m = g.k[2]; zuklappen(m); await warte(.2); for (let i = 0; i < 3; i++) { m.schirm.rotation.z = -.42; await warte(.09); m.schirm.rotation.z = -.1; fx.klack(-.2); d.klapper(.5); d.impuls({ nod: .03 }); await warte(.12); } m.schirm.rotation.z = 0; d.setz({ kopf: -.42, lookY: -1 }); return; }
  g.k.forEach(m => { m.offen.visible = false; m.zu.visible = true; }); fx.papier(); await warte(.25); g.gehen = true; fx.trappel(); nach(1900, () => fx.trappel()); const x0 = g.position.x, n = 42; await lauf(n, p => { g.position.x = x0 + 13.2 * p; g.k.forEach(m => { const x = g.position.x + m.position.x, drin = x > -2.2 && x < 3.9; m.position.z += ((drin ? -2.45 : 0) - m.position.z) * .5; }); if (Math.round(p * n) % 9 === 0) { d.klapper(.8); d.impuls({ sq: .012 }); fx.knochen(.3, .1); } }); g.ende(); weg(g); Q.omas = null; d.setz({ kopf: d.haltung === 'tuer' ? -.02 : 0, lookY: 0 });
}

/* ---------- the mother's pillow ---------- */
export const kissenKarte = () => card(1.5, 1, k => { k.kurve([[-.66, .12], [-.3, .16], [.3, .14], [.66, .1], [.6, .46], [.66, .84], [.28, .8], [-.3, .82], [-.66, .86], [-.6, .46]], '#e9edf6'); k.line([[-.44, .3], [-.3, .46], [-.42, .64]], '#aab6d0', .025); k.line([[.42, .28], [.32, .46], [.44, .66]], '#aab6d0', .025); for (const x of [-.18, 0, .18]) k.dot(x, .47 + Math.abs(x) * .3, .05, '#7fa8d8'); });
/* arm: under her arm. schlaf: puts it down, lies on it and turns over. weg */
export async function kissen(art, zack) {
  const m = f('MUTTER'); if (art === 'weg') { weg(Q.kissen); Q.kissen = null; return; }
  if (art === 'arm') { if (Q.kissen) return; Q.kissen = anFigur(m.body, kissenKarte(), -.7, .98, .5); Q.kissen.rotation.z = -1.35; m[zack ? 'sofort' : 'setz']({ armL: -.55, foreL: 1.05 }); return; }
  weg(Q.kissen); const x = m.P.x, liegt = x - 2.1; Q.kissen = put(buehne(), kissenKarte(), liegt + 3.2, .02, m.g.position.z - .05); Q.kissen.rotation.z = .03; Q.kissen.scale.set(1.75, .95, 1); const lege = o => m[zack ? 'sofort' : 'setz']({ ...LAUNE.muede, lid: 1, lookY: -1, armR: .2, foreR: -.1, armL: -.2, foreL: .2, ...o }); const zu = () => m.eyes.forEach(e => { const c = anFigur(e.g, card(e.r * 2.5, e.r * 2.5, k => { k.dot(0, e.r * 1.2, e.r * 1.04, '#dba06f'); k.kurve([[-e.r * .9, e.r * 1.1], [0, e.r * .55], [e.r * .9, e.r * 1.1], [0, e.r * .72]], F.haar, { edge: 0 }); }, { cast: false }), 0, -e.r * 1.2, .06); c.castShadow = false; }); const bag = m.body.children.slice(2, 4); bag.forEach(q => { q.visible = false; }); m.starr = true; zurueck.push(() => { bag.forEach(q => { q.visible = true; }); m.starr = false; m.g.rotation.z = 0; m.g.scale.x = Math.abs(m.g.scale.x); m.g.position.y = 0; m.sofort({ lean: 0, y: 0 }); }); const runter = p => { m.g.rotation.z = -Math.PI / 2 * p; m.sofort({ x: x + (liegt - x) * p - .0, y: .9 * p }); };
  if (zack) { lege({}); runter(1); zu(); return; } fx.papier(); await warte(.3); lege({}); await lauf(5, p => runter(p * p)); fx.klatsch(); zu(); staub(x, .1, m.g.position.z - .1, 4); await warte(.65); m.g.scale.x *= -1; fx.papier(.7); await warte(.2);
}

/* ---------- the dinosaur and the plinth, the door, the duck ---------- */
export const PLATZ = { x: -2.35, y: .55, z: -1.35 }; // on the plinth
const AB = { x: -2, z: -.7 }, DRIN = 2.35, ENGE = .62; // after climbing down; in the corridor; where it gets stuck
/* on the plinth in the old pose, keyboard on the back */
export function aufSockel() { const d = f('DINO'); d.sofort({ x: PLATZ.x, y: PLATZ.y }); d.g.position.z = PLATZ.z; d.stell('sockel', true); d.vorn(false); d.starr = true; if (d.ente.visible) d.sofort({ hals: -.3, hals2: -.2 }); /* the duck needs room under the valance */ d.stelle(0); }
/* sways, one drop, stands still again */
export async function wackelt(zack) { if (zack) return; const d = f('DINO'), tr = put(d.head, card(.4, .5, k => k.kurve([[0, .44], [.12, .17], [0, .04], [-.12, .17]], '#8fd6e8', { edge: .025 }), { cast: false }), 1.05, .0, .2); for (const [l, z] of [[.28, .7], [-.3, 1], [.16, .5], [0, .2]]) { d.setz({ lean: l, lookX: l > 0 ? 1 : -1 }); d.klapper(z); fx.knochen(z * .4, -.2); await warte(.24); } await lauf(5, p => { tr.position.y = -p * p * 2.6; }); fx.plopp(); weg(tr); d.setz({ lean: 0 }); d.sofort({ lookX: 1 }); }
/* climbs down behind everybody, one big slow step: the front leg goes up, out over the edge and down, a rest with two feet above and one below, then the rest follows. The keyboard is in front again */
const STUFEN = [ // steps of 1/12 s to get there, x, y, z, tief, lean, front foot, rear foot (from its place under the body), noise at the end
  [5, -2.38, .55, -1.35, .05, .05, [.3, .85], [0, 0]], [3, -2.36, .55, -1.3, .05, .05, [.42, .9], [0, 0]], [5, -2.2, .55, -1, .5, -.07, [.62, .15], [-.1, 0]], [2, -2.16, .5, -.9, .72, -.12, [.55, -.5], [-.16, .02], 1],
  [6, -2.15, .47, -.88, .66, -.1, [.52, -.47], [-.16, .06]], [5, -2.06, .3, -.8, .3, -.06, [.42, -.3], [-.1, .55]], [4, -2, 0, -.7, .5, .02, [.3, 0], [.1, .06], 1], [4, -2, 0, -.7, 0, 0, [.12, 0], [0, 0]]];
export async function absteigen(zack) {
  const d = f('DINO'), fertig = () => { d.gestellt = false; d.sofort({ x: AB.x, y: 0, lean: 0, tief: 0 }); d.g.position.z = AB.z; d.stell('ruhe', zack); d.vorn(true); d.starr = false; }; if (zack) return fertig(); d.starr = false; d.stell('hoch'); d.klapper(1); fx.knochen(.7, -.2); await warte(.45);
  d.vorn(true); d.gestellt = true; const rums = () => { fx.stapf(-.2); fx.wackel(); d.klapper(1.3); d.spaet.push(0); B.beben(.8); for (const n of ['ZAHL', 'IDA', 'SCHACHT', 'KLASSE', 'AUDIOGUIDE', 'HELD']) if (f(n).g.visible) f(n).impuls({ y: .2 }); }; // twice everybody hops, and nobody turns round
  let a = [0, d.P.x, d.P.y, d.g.position.z, 0, 0, [0, 0], [0, 0]]; for (const b of STUFEN) {
    await lauf(b[0], p => { const e = b[8] ? p * p : p * p * (3 - 2 * p), m = i => a[i] + (b[i] - a[i]) * e; d.sofort({ x: m(1), y: m(2), tief: m(4), lean: m(5) }); d.g.position.z = m(3); [1, 0].forEach((j, i) => { const u = a[6 + i], v = b[6 + i]; d.fuss[j].x = u[0] + (v[0] - u[0]) * e; d.fuss[j].y = u[1] + (v[1] - u[1]) * e; }); }); if (!d.g.visible) return;
    if (b[8]) { rums(); if (b[2]) { staub(b[1] + .5, .05, -.45, 4); f('HELD').setz({ ...LAUNE.schreck, lookX: -1, lookY: .7 }); } } a = b;
  } fertig(); await warte(.35);
}
export async function aufsteigen(zack) {
  const d = f('DINO'); if (zack) { aufSockel(); return; } const x0 = d.P.x, z0 = d.g.position.z; d.stell('hoch'); d.gestellt = true; fx.knochen(.8, -.2); await lauf(8, (p, i) => { d.sofort({ y: PLATZ.y * Math.min(1, p * 1.7), x: x0 + (PLATZ.x - x0) * p }); d.fuss.forEach(q => { q.y = 0; }); d.g.position.z = z0 + (PLATZ.z - z0) * p; d.fuss[i % 4 < 2 ? 0 : 1].y = .3; if (i % 4 === 2) { fx.stapf(-.2); d.klapper(1); } }); d.gestellt = false; aufSockel(); d.klapper(1); await warte(.3);
}
/* reads the form, nods, walks left and gets stuck: head in the rain, tail in the dry */
export async function klemmt(zack) {
  const d = f('DINO'); d.zurueckblick(false); const fest = () => { d.stell('tuer', zack); d.gehtNicht = true; }; d.dreh(-1); if (zack) { d.sofort({ x: ENGE }); fest(); return; }
  d.stell('liest'); await warte(.6); for (const k of [-.75, -.4]) { d.setz({ kopf: k }); d.klapper(.4); await warte(.2); } d.stell('tuer'); d.tempo = 1.25; d.setz({ x: ENGE }); while (Math.abs(d.P.x - ENGE) > .06 && d.g.visible) await warte(TAKT); fest(); d.sofort({ stauch: .06 }); d.setz({ stauch: 0 }); d.klapper(1.6); fx.rums(); fx.knochen(1, 0); B.beben(1.8); d.setz({ ...LAUNE.schreck, lookX: -1 }); const h = B.st.hellZ; for (const v of [.25, 1, .45, 1]) { B.st.hell = B.st.hellZ = h * v; await warte(.08); } B.st.hellZ = h; await warte(.3); d.setz({ ...LAUNE.traurig, lookX: -1 });
}
/* everybody pushes: it gets shorter and longer again. Schacht stands behind its hip, the hero has the tail, and the audioguide rolls out of the way, so that the ribs can be seen */
export async function schieben(zack) {
  if (zack) return; const d = f('DINO'), g = f('AUDIOGUIDE'), gx = g.Z.x, L = ['KOWALKE', 'SCHACHT', 'HELD'].filter(n => f(n).g.visible).map(n => { const a = f(n), s = n === 'KOWALKE' ? 1 : -1, arm = s > 0 ? 'armR' : 'armL', fore = s > 0 ? 'foreR' : 'foreL'; return { a, s, x: a.Z.x, weit: { KOWALKE: 1.05, SCHACHT: .5, HELD: .55 }[n], arm, fore, alt: { [arm]: a.Z[arm], [fore]: a.Z[fore], lid: a.Z.lid } }; }); g.setz({ x: 5.05 }); fx.wusch(0); await warte(.35);
  // everybody throws himself against the dino three times, from both sides; he only gets shorter
  for (let i = 0; i < 3; i++) { L.forEach(({ a, s, x, weit, arm, fore }) => a.setz({ x: x + s * weit, lean: -s * .24, sq: -.07, lid: .45, lookX: s, lookY: -.1, [arm]: s * 1.45, [fore]: s * .1 })); await warte(.2); fx.wackel(); d.setz({ stauch: .34 - i * .03 }); await warte(.5); L.forEach(({ a, s, x, weit }) => a.setz({ x: x + s * weit * .45, lean: s * .04, sq: .03 })); fx.knochen(.8, 0); d.klapper(1.2); d.setz({ stauch: -.07 }); await warte(.34); }
  L.forEach(({ a, x, alt }) => a.setz({ x, lean: 0, sq: 0, ...alt })); g.setz({ x: gx }); d.setz({ stauch: 0 }); await warte(.3);
}
/* backwards with a red lamp at the tail, plop, the left wing of the door falls over and stays there */
export async function rueckwaerts(zack) {
  const d = f('DINO'), o = ort(); d.dreh(-1); d.gehtNicht = false; if (zack) { d.stell('ruhe', true); d.sofort({ x: DRIN }); o.gefallen(true); return; }
  const l = put(buehne(), card(.7, .7, k => { k.rect(-.16, .06, .32, .16, F.tusche, { edge: .025 }); k.kurve([[-.17, .2], [.17, .2], [.15, .5], [-.15, .5]], '#ff3a22', { edge: .025 }); }, { glow: '#ff2a14', glowI: 1 }), d.P.x + 3.1, 2.5, -.5), s = n => { l.position.x = d.P.x + 3.1; l.children; l.material.emissiveIntensity = n % 6 < 3 ? 1.5 : .1; }; schweben.add(s); d.tempo = .9; d.setz({ x: ENGE + .55 }); await warte(.75); d.stell('ruhe'); fx.plopp(); d.klapper(1.6); d.setz({ x: DRIN }); await warte(.15);
  fx.tuerfaellt(); await lauf(6, p => { o.fluegel.rotation.x = 1.545 * p * p; o.fluegel.position.y = .05 * p; }); o.gefallen(true); B.beben(1.8); staub(-1.5, .1, 1.6); while (Math.abs(d.P.x - DRIN) > .06 && d.g.visible) await warte(TAKT); schweben.delete(s); weg(l);
}
/* the duck flies through the picture as ever, brakes, turns round and lands on the dinosaur's head. All heads follow it */
export async function landung(zack) {
  const d = f('DINO'); if (zack) { d.ente.visible = true; return; } const e = B.neueEnte(), blick = (x, y) => { for (const n in B.fig) if (B.fig[n].g.visible && n !== 'DINO') B.fig[n].setz({ lookX: Math.sign(x - B.fig[n].Z.x), lookY: y }); }; fx.quak(); e.scale.setScalar(.95); let i = 0; const zieh = (x, y, z, s = 1) => { e.position.set(x, y, z); e.scale.x = .95 * s; e.fl.scale.y = i++ % 2 ? 1 : -.7; };
  for (let x = -8.6; x < 4.3; x += .72) { zieh(x, 3.75 + Math.sin(i * .6) * .2, 1.9); if (i % 4 === 0) blick(x, .9); await warte(TAKT); } e.rotation.z = .35; for (const x of [4.55, 4.65, 4.6]) { zieh(x, 3.85, 1.9); await warte(TAKT); } fx.wusch(0); e.rotation.z = 0; const Z = [d.P.x + d.kopfX() - .35, d.kopfPos[1] + .8, d.g.position.z + .3], n = 11; for (let k = 1; k <= n; k++) { const p = k / n; zieh(4.6 + (Z[0] - 4.6) * p, 3.85 + (Z[1] - 3.85) * p + Math.sin(p * 3.14) * .5, 1.9 + (Z[2] - 1.9) * p, -1); if (k % 3 === 0) blick(e.position.x, .9); await warte(TAKT); }
  weg(e); d.ente.visible = true; d.impuls({ nod: -.14, sq: -.04 }); d.klapper(1.2); fx.knochen(.7, -.1); fx.quak(); blick(Z[0], .7); d.setz({ lookY: 1, kopf: .06 }); await warte(.5); d.setz({ lookY: 0, kopf: 0 });
}
export function koffer() { const d = f('DINO'); d.koffer.visible = d.ente.visible = true; d.dreh(-1); d.setz({ armR: .35, foreR: .3 }); }
/* class and teacher sit down on the floor */
export function setzen(zack) { for (const [n, y] of [['KLASSE', -.5], ['ZAHL', -.72]]) { const g = f(n); if (!g.g.visible) continue; g[zack ? 'sofort' : 'setz']({ y }); zurueck.push(() => g.sofort({ y: 0 })); } if (!zack) fx.klatsch(); }

/* ---------- writing, pointing, telephone, holding still ---------- */
/* a stamp in the picture: the arm goes up and comes down on the sheet */
async function stempelt(wer) { const k = f(wer), da = !!Q.stempel; if (!da) stempelHand(wer, true); k.setz({ armR: 2.5, foreR: .5, lookY: -.8 }); await warte(.34); k.sofort({ armR: .75, foreR: .5 }); k.impuls({ sq: -.08, nod: -.08 }); await Fl.stempel(false, warte, () => { fx.stempel(); B.beben(1); }); await warte(.4); k.setz({ armR: .9, foreR: 1.1, lookY: 0 }); if (!da) stempelHand(wer, false); if (!da) k.setz({ armR: .25, foreR: .2 }); }
/* something is written on a surface: who looks on, what is put away */
export function beimSchreiben(name) { const d = f('DINO'); if (d.haltung === 'schild') d.stell('ruhe', true); }
/* Kowalke has read along: he nods at the third answer and looks at the stone after the fourth */
export function nachDemSchreiben(zack) { const k = f('KOWALKE'); if (zack || B.ortIst() !== 'depot' || !k.g.visible) return; const n = Fl.inhalt().zeilen.length; if (n === 3) { let i = 0; const s = t => { if (t % 3) return; k.impuls({ nod: -.16 }); if (++i > 2) schweben.delete(s); }; schweben.add(s); } else k.setz({ ...LAUNE.glaubt, lookX: 1, lookY: -1, tilt: -.12 }); }
/* schildchen: the dinosaur bends down to its sign and taps it. oben: Kowalke points at the two signs over the door with his stamp */
export async function zeigt(was, zack) {
  if (was === 'schildchen') { const d = f('DINO'); d.stell('schild', zack); if (zack) return; await warte(.55); for (let i = 0; i < 2; i++) { d.impuls({ foreR: .4 }); d.klapper(.4); fx.klack(-.1); await warte(.22); } return; }
  if (B.ortIst() !== 'eingang') return; const k = f('KOWALKE'), oben = was === 'oben'; k[zack ? 'sofort' : 'setz'](oben ? { armR: 2.45, foreR: .25 } : { armR: .9, foreR: 1.1 }); if (oben && !zack) f('HELD').setz({ lookX: -1, lookY: 1 });
}
/* only the head of the dinosaur turns round, or back again */
export function blickt(wohin, zack) { const d = f('DINO'); d.zurueckblick(wohin === 'zurueck'); if (zack) return; d.klapper(.9); fx.knochen(.6, d.P.x / 7); return warte(.35); }
/* The director on the telephone. mama: turned away to the receiver, which chatters. diktat: turned to the hero, the hand over the receiver. null: neither */
export async function hoerer(art, zack) {
  const k = f('SCHACHT'), mama = k.amTelefon = art === 'mama', setz = o => k[zack ? 'sofort' : 'setz'](o); if (Q.quassel) Q.quassel.visible = mama; if (!art) { k.g.scale.x = Math.abs(k.g.scale.x); return; }
  if (!Q.quassel) { Q.quassel = anFigur(k.body, card(1.3, 1.3, k => { for (const [r, w] of [[.26, .1], [.46, .09], [.66, .08]]) { const P = []; for (let i = 0; i <= 8; i++) { const a = -.75 + i * .19, q = r + (i % 2 ? .05 : -.03); P.push([-.6 + Math.cos(a) * q, .62 + Math.sin(a) * q]); } k.line(P, '#ffd45a', w); } }, { glow: '#ffd45a', glowI: .9, cast: false }), 1.5, 2.75, 1); let z = 0; schweben.add(n => { if (Q.quassel) Q.quassel.scale.setScalar(n % 4 < 2 ? 1 : .8); }); zurueck.push(() => { k.amTelefon = false; k.g.scale.x = Math.abs(k.g.scale.x); }); }
  Q.quassel.visible = mama; k.g.scale.x = Math.abs(k.g.scale.x) * (mama ? -1 : 1);
  setz(mama ? { armR: 1.2, foreR: 2.45, armL: -.9, foreL: -1.3, lookX: 1, lean: .05 } : { armR: .75, foreR: 1.9, armL: -.35, foreL: 1.9, lookX: 1, lean: 0 }); if (zack) return; fx.papier(.5); if (mama) { fx.quassel(); await warte(.6); } else await warte(.25);
}
/* "Please hold still": the class, the teacher, Ida and the director freeze in the middle of a movement. Only the one who was meant goes on moving */
const EIS = { ZAHL: [{ armR: 2.5, foreR: .5, armL: -.9, foreL: .6, lean: .17, tilt: .16, lid: 0, browY: .2, lookX: 1 }, 'zu'], IDA: [{ armR: 2.7, foreR: .1, armL: -.5, foreL: 1.1, lean: -.14, tilt: -.14, lid: 0, y: .22, lookX: -1 }, 'zu'], SCHACHT: [{ armR: 2.1, foreR: .9, armL: -1.5, foreL: -.9, lean: -.13, tilt: .1, lid: 0, lookX: -1 }, 'a'], KLASSE: [{}, 'zu'] };
export async function starr(an, zack) {
  const L = Object.keys(EIS).filter(n => f(n).g.visible || !an), d = f('DINO'); if (!an) { if (!L.some(n => f(n).eis)) return; for (const n of L) { const g = f(n); if (!g.eis) continue; g.eis = false; g.sagMund('zu'); g.setz({ ...LAUNE.neutral, y: 0, ...g.vorEis }); } if (!zack) { fx.klatsch(); d.setz({ kopf: .02, lookX: 1 }); } return; }
  for (const n of L) { const g = f(n), [o, m] = EIS[n]; g.vorEis = { armR: g.Z.armR, foreR: g.Z.foreR, armL: g.Z.armL, foreL: g.Z.foreL }; g[zack ? 'sofort' : 'setz'](o); g.sagMund(m); } if (!zack) { fx.trappel(); await warte(.42); fx.klatsch(); }
  for (const n of L) { const g = f(n); g.sofort({ ...g.Z }); g.tick(0); g.eis = true; g.kinder?.forEach((m, i) => { m.position.y = [0, .42, .1, .5, .26, 0, .36][i % 7]; m.rotation.z = [.3, -.12, -.34, .18, -.26, .32, .1][i % 7]; }); } if (zack) return;
  f('HELD').setz({ ...LAUNE.stutzt, lookX: -1 }); await warte(.5); for (const [k, x] of [[-.22, -1], [.05, 1], [-.2, 1], [.04, 1]]) { d.setz({ kopf: k, lookX: x }); d.klapper(.7); fx.knochen(.4, -.1); await warte(.3); }
}
