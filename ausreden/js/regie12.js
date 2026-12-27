// Episode 12 „Stille Post“: the stage commands of the script. The same street as episode 11, so everything that is not in here is done by regie11.js; `kern` is the way in.
// What stays in the grass grows from scene to scene: a row of chairs, a jar, Kurz, a cinema (kino12.js). The small things are in dinge12.js.
// Each command gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import { klangfarbe } from './stimme.js';
import * as Fl from './flaechen.js';
import { LAUNE } from './figuren.js';
import { gruppe } from './papier.js';
import { greift } from './figuren11.js';
import { stuhl } from './wiese11.js';
import { laufend } from './folge.js';
import { SCHUSS11, kern as K, befehle11, einstellung11, getippt11, nachZeile11, zustand11 } from './regie11.js';
import { kino12, X12, GANG } from './kino12.js';
import { dinge12, TRAGEN, X_NAH } from './dinge12.js';

const TAKT = 1 / 12, f = n => B.fig[n], r = () => B.st.ort(), hier = () => B.ortIst() === 'strasse', szene = () => laufend()?.szene, ruhe = s => K.ruhe(s), CAMPING = -11.6, VIER = [...K.FIG, 'KURZ'];
/* stau12: the child and Lehne at the head of the row | opa12: the first car behind the lorry, the two others small at the edge | koffer12: Kurz and the snail | kurz12: Kurz at her wheel | kino12: from behind | sessel12: from the front | uhr12, fleck12: from close by */
export const SCHUSS12 = { stau12: [-8.4, 2.4, 14.4, -8.4, 2.35, -.5], opa12: [-9.3, 2.6, 12, -9.3, 2.4, 0], koffer12: [-5.3, 2.1, 8.6, -5.3, 1.75, .5], kurz12: [-29.95, 2.35, 5.4, -29.95, 2.15, -1.4], buch12: [2.75, 2.0, 6.4, 2.75, 1.75, .8], nah12: [.05, 2.95, 9.3, .05, 2.6, .9], kino12: [2, 6.2, 17.5, 2, 2.4, 1], sessel12: [X12 + .15, 3.75, 14.3, X12 + .15, 2.65, 0], uhr12: [X_NAH + .3, 1.9, 7.4, X_NAH + .3, 1.85, 0], fleck12: [X_NAH, 1.75, 7, X_NAH, 1.65, 0], fenster12: [6.87, 3.75, 4.6, 6.87, 3.65, -.6] };
for (const n in SCHUSS12) SCHUSS12[n].name = n; Object.assign(SCHUSS11, SCHUSS12);
Object.assign(K.NUR, { sessel12: { OPA: () => ({ x: X12 - 4.35, z: 1 }), LEHNE: () => ({ x: X12 + 5, z: .9 }) }, uhr12: {}, fleck12: {}, fenster12: {}, kurz12: {}, buch12: { KURZ: () => K.Q.platz.KURZ }, nah12: { OPA: () => K.Q.platz.OPA, HELD: () => K.Q.platz.HELD }, koffer12: { KURZ: () => K.Q.platz.KURZ }, kino12: null }); delete K.NUR.kino12;
{ const alt = K.NUR.kasten11; K.NUR.kasten11 = { ...alt, KURZ: () => K.Q.figuren ? { x: 2.35, z: .15 } : null }; }
for (const n of ['uhr12', 'fleck12', 'fenster12', 'kurz12']) K.NAH.add(n);

const kino = () => { const o = r(); return o.kino12 ??= kino12(o.g, o.zeit); }, D = () => { const o = r(); return o.dinge12 ??= dinge12(o.g, o.autos, o.zeit); };

/* ---------- what somebody has in his hands ---------- */
const haelt = {}; export function traegt(n, wo, was, an = true) { const k = `${n}/${was}`; let m = haelt[k]; if (an && !m) { m = haelt[k] = gruppe(wo); m.add(was === 'stuhl' ? TRAGEN.stuhl(stuhl) : TRAGEN[was]()); } if (m) { m.visible = !!an; if (an && m.parent !== wo) wo.add(m); } return m; }
/* undone whenever the place is cleared */
function raeume12() { delete K.NUR.autos11; for (const k in haelt) haelt[k].visible = false; const h = f('KURZ')?.gesicht; if (h) h.visible = true; f('LEHNE').strahlt = false; f('KURZ')?.faehrt?.(true); /* she sits at her wheel until a scene puts her on her feet */ klangfarbe('SCHULE', null); R.quelle('SCHULE'); const o = r(); if (o?.kino12) o.kino12.zurueck(); if (o?.dinge12) o.dinge12.zurueck(); }
B.raeumer.add(raeume12);
const OHR_R = { ...greift('HELD', 'R', 1.06, 1.5), tilt: -.08 };

/* ---------- the shots ---------- */
export function einstellung12(name, zack) {
  if (!hier()) return name; const Q = K.Q; Q.flaeche = Fl.FLAECHEN.includes(name) ? name : null; if (!SCHUSS11[name]) return name;
  const S = einstellung11(name, zack), A = r(), k = kino(), d = D(); d.weg(); k.zeig(Q.kino && name === 'kino12', name === 'sessel12'); k.reihe(Q.reihe && !Q.kino, szene() === 'ausrichten'); d.stuehle(name !== 'autos11'); k.gedraenge(Q.drang && name !== 'kasten11'); k.rand(Q.kino && name === 'ampel11'); d.arme(Q.arme && ['autos11', 'kurz12'].includes(name) ? 9 : 0); d.nah(name === 'uhr12' ? 'uhr' : name === 'fleck12' ? 'fleck' : null); if (name === 'sessel12') A.ampel.rotlicht(true);
  const h = f('KURZ'); if (Q.figuren) { h.gesicht.visible = h.name11.visible = !(name === 'kino12' && Q.hinten); if (name === 'kasten11') h.sofort({ lookX: .9, lookY: .3 }); } lampe(false); if (name === 'kasten11' && Q.inKasten) lampe(true, 3.6, 1.95); if (name === 'ampel11' && Q.drang) lampe(true, 4.3, 2.35); /* on a back */ gepaeck(); if (name !== 'autos11') A.tueren(false, null, true); /* the last doors are still closing */ if (Q.kino) { K.L().weg(); Q.form = null; A.fern.koepfe(false); } return S;
}
/* the suitcase goes where she goes */
const gepaeck = () => { const Q = K.Q; if (!Q.figuren || K.NUR[Q.schuss] && Q.schuss !== 'koffer12') return D().koffer(null); /* not before a sign */ if (Q.offen) return D().koffer(Q.schuss === 'kasten11' ? null : 'offen', 6.2, .3); const p = f('KURZ').g; if (Q.abgestellt && !Q.hinten) return D().koffer('zu', ...szene() === 'licht' ? [-3.3, .7] : [7.5, .2]); D().koffer(Q.schuss === 'kasten11' ? null : 'zu', p.position.x - (Q.hinten ? 1.2 : 1.45), p.position.z - .12); D().kofferGross(Q.hinten && Q.schuss === 'kino12' ? .72 : 1); /* so near to us it would hide the aisle */ };
const lampe = (an, X, Y) => { const h = f('KURZ'), p = h.g.position; if (!an) return D().strahl(null); D().strahl(p.x + (X < p.x ? -.12 : .12), 2.72, X, Y); };
function tick(n) { const Q = K.Q, d = r().dinge12; r().kino12?.tick(n); if (!d || !Q.figuren) return; const h = f('KURZ').g; if (!Q.offen && !(Q.abgestellt && !Q.hinten)) d.kofferX(h.position.x - (Q.hinten ? 1.2 : 1.45), h.position.z - .12, Q.zieht ? Math.sin(n * .5) * .02 : 0); if (Q.kriecht !== undefined) { Q.kriecht += .0045; d.schneckeX(Q.kriecht); d.schneckeRuck((Math.sin(n * .35) + 1) / 2); } }

/* the school is heard out of the telephone at the ear of the child */
const stimmen12 = () => { if (K.Q.schule) R.quelle('SCHULE', () => { const p = K.wo(f('HELD').handR); return K.punkt(p.x, p.y + .15, p.z); }, { x: f('HELD').Z.x, r: innerHeight * .03, nah: true }); };
/* what no strip may cover: the jar, the box while the chairs are there, her book */
const schutz12 = () => { const Q = K.Q, L = []; if (Q.telefon12 === 'HELD') { const x = f('HELD').Z.x; L.push([x + .2, x + 4, 0, 2.3, 1, 60]); } if (Q.schuss === 'sessel12') L.push([X12 - 3.2, X12 + 3.2, 1.3, 3.2, .4, 6]); if (Q.schuss === 'uhr12' || Q.schuss === 'fleck12') L.push([X_NAH - 2.4, X_NAH + 2.4, .2, 3.2, 0, 20]); if (Q.sitzt12) L.push([CAMPING - 1, CAMPING + .9, .5, 4.3, .8, 20]); return L; };

/* ---------- the people ---------- */
const P = () => K.Q.form?.p ?? [];
/* one step out, a nod, back in: nobody wants to be impolite */
async function nurKurz(zack) {
  if (zack) return; K.still(); const A = r(), Q = K.Q; A.tueren(true, 'knall', false); fx.tuerreihe(); if (!await ruhe(.3)) return; Q.form = K.FORM.raus(); Q.form.p.forEach(o => { o.kopf = 'r'; o.mund = 'laechel'; }); K.zeig(true); if (!await ruhe(.55)) return;
  for (let i = 0; i < 5; i++) K.L().nickt(i); if (!await ruhe(.65)) return; Q.form = K.FORM.sitzen(); Q.formName = 'sitzen'; K.zeig(true); A.tueren(false, null, false); fx.tuerreihe(); A.autos.forEach(a => a.nickt?.()); await ruhe(.45);
}
const horcht = i => { const p = P(); if (p[i]) { p[i].kopf = 'l'; p[i].mund = 'offen'; } if (p[i + 1]) p[i + 1].kopf = 'r'; if (p[i - 1]) { p[i - 1].kopf = 'vorn'; p[i - 1].mund = 'zu'; } K.zeig(); };
const POST = {
  async kompott(zack) { if (zack) return; K.still(); for (let i = -1; i < 3; i++) { horcht(i); fx.wolle?.(.4, .4 - i * .2); if (!await D().hopp('kompott', i, 8)) return; } K.alle({ kopf: 'vorn', mund: 'laechel' }); await ruhe(.8); D().wortWeg(); },
  async glas(zack) { const Q = K.Q; if (!zack) { K.still(); fx.klack(-.5); if (!await D().wandert('glas', -14, -4, 6)) return; } glasBei('lehne', zack); if (!zack) { f('LEHNE').setz({ lookX: 1, lookY: -.6 }); await ruhe(.35); } },
  async kurz(zack) { if (zack) return; K.still(); for (let i = -1; i < 3; i++) { horcht(i); if (!await D().hopp('kurz', i, 6)) return; } if (!await ruhe(.3)) return; D().wortWeg(); await nurKurz(false); },
  tueren: nurKurz,
  /* it runs along the row like a starter that will not catch */
  async ihr(zack) { if (zack) return; K.still(); fx.anlasser(); for (let runde = 0; runde < 3; runde++) for (let i = -1; i < 4; i++) { horcht(i); if (!await D().hopp('ihr', i, [3, 2, 4][runde])) return; } D().wortWeg(); K.alle({ kopf: 'vorn', mund: 'zu' }); r().autos.slice(0, 5).forEach(a => a.nickt?.(1.2)); await ruhe(.3); },
  async zettel(zack) { if (zack) return; K.still(); await D().wandert('zettel', -5.2, -15.8, 6); },
  async fleck(zack) { if (!zack) { K.still(); if (!await ruhe(.3)) return; fx.klack(-.6); if (!await D().wandert('beide', -15.8, -11.2, 4)) return; } glasBei('opa', zack); const o = f('OPA'); traegt('OPA', o.handR, 'zettel'); K.halte('OPA', { ...o.fest, ...greift('OPA', 'R', .66, 2.0) }, zack); }
};
/* the jar: in the hands of Lehne or Opa, or before the light */
function glasBei(wer, zack = true) { const Q = K.Q; Q.glas = wer; traegt('LEHNE', f('LEHNE').handR, 'glas', wer === 'lehne'); if (wer === 'lehne') K.halte('LEHNE', { ...greift('LEHNE', 'R', .86, 3.05) }, true); else if (!Q.stuhl53) { K.halte('LEHNE', null, true); K.stell(f('LEHNE'), K.pick(K.RUHE.LEHNE, 'R'), zack); } D().glas(wer === 'ampel'); }

const LEUTE = {
  async arme(zack) { const Q = K.Q, p = P(), hoch = i => { Object.assign(p[i], { arm: 'ab', kopf: 'r', mund: 'zu' }); }; Q.arme = true; if (zack) { p.forEach((_, i) => hoch(i)); K.zeig(true); return; } K.still(); if (!await ruhe(.25)) return; for (let i = 0; i < p.length; i++) { hoch(i); K.zeig(); D().arme(i + 1); fx.tock(.3 - i * .15); if (!await ruhe(.26)) return; } for (let i = 5; i < 10; i++) { fx.tock(-.5); if (!await ruhe(.09)) return; } await ruhe(.8); },
  kasten(zack) { const Q = K.Q; Q.drang = true; K.L().weg(); Q.form = null; r().fern.koepfe(false); kino().gedraenge(true); if (!zack) { K.still(); fx.trappel(); B.beben(.4); } if (Q.schuss === 'ampel11') lampe(true, 4.3, 2.35); f('KURZ').setz({ lookX: 1, lookY: .3 }); if (!zack) return ruhe(.7); },
  kino() { const Q = K.Q; Q.kino = true; Q.drang = false; r().tueren(false, null, true); K.L().weg(); Q.form = null; r().fern.koepfe(false); if (szene() === 'licht') { Object.assign(Q.platz, { HELD: { x: -.9, z: 1 }, OPA: { x: -2.5, z: .8 }, LEHNE: { x: 1.2, z: .5 } }); K.ordne(); } },
  sessel(zack) { kino().schaut('hoch', 'zu', zack); }
};

const OPA = {
  async los(zack) { const Q = K.Q; if (!zack) { K.still(); const g = K.geht('OPA', -4.4, 1, 1.05); if (!await g) return; } Q.platz.OPA = { x: -8.7, z: .9 }; },
  /* first the cap before the lorry, then a jar out of a window, and he sits */
  async sitzt(zack) { const Q = K.Q, o = f('OPA'); Q.sitzt12 = true; const da = () => { Q.platz.OPA = { x: CAMPING, z: .8 }; D().campingstuhl(CAMPING + .42); traegt('OPA', o.handL, 'glas'); K.halte('OPA', { ...K.pose('OPA', 'setzen'), ...greift('OPA', 'L', -.7, 1.5), lookX: 1, lookY: .1 }, zack); }; if (zack) { da(); return K.ordne(); } K.still(); D().campingstuhl(CAMPING + .42); o.setz({ lookX: -1 }); await gruss(); if (!await K.geht('OPA', -9.95, .8, .5)) return; /* beside her window, not before it */ const p = P()[0]; if (p) { Object.assign(p, { arm: 'zeig', zeig: [.9, .2], kopf: 'r', mund: 'laechel' }); K.zeig(); } if (!await ruhe(.3)) return; if (!await D().wandert('glas', -11.7, -10.75, 2, 1.75)) return; traegt('OPA', o.handL, 'glas'); o.setz({ ...LAUNE.froh, lookX: -1, lookY: -.3 }); if (!await ruhe(.45)) return; if (p) { Object.assign(p, { arm: 'ab', kopf: 'vorn' }); K.zeig(); } if (!await K.geht('OPA', CAMPING, .8, .6)) return; da(); fx.knarz(-.1); await ruhe(.4); },
  winkt(zack) { if (zack || K.Q.schuss === 'opa12') return; },
  da(zack) { const o = f('OPA'); K.Q.sitzt12 = false; D().campingstuhl(null); traegt('OPA', o.handL, 'glas', false); traegt('OPA', o.handL, 'leer'); K.halte('OPA', { ...greift('OPA', 'L', -.72, 1.55) }, true); },
  bauchladen(zack) { const o = f('OPA'); K.Q.laden = true; const m = traegt('OPA', o.lage, 'laden'); m.position.set(0, .82, .3); K.halte('OPA', { ...K.pose('OPA', 'ruhe') }, true); if (!zack) o.setz({ lookX: 1 }); },
  waffel(zack) { const o = f('OPA'); traegt('OPA', o.handR, 'leereWaffel'); K.halte('OPA', { ...greift('OPA', 'R', 1.05, 1.6), lookX: .5, lookY: 0 }, zack); if (!zack) { o.impuls({ lean: .04 }); return ruhe(.3); } },
  /* beside the child, on one of the small ones: his knees come up */
  setzt(zack) { const Q = K.Q; Q.stuehlchen = true; D().campingstuhl(null); K.halte('OPA', { ...K.pose('OPA', 'setzen'), lookX: 1, lookY: .2 }, zack); kleinStuhl(true); if (!zack) fx.knarz(-.2); return zack ? undefined : ruhe(.35); }
};
const gruss = () => { const o = f('OPA'); o.muetzeAb(true, false); o.setz({ ...LAUNE.froh, nod: -.14 }); return ruhe(.55).then(ok => { o.muetzeAb(false, false); o.setz({ nod: 0 }); return ok; }); };
function kleinStuhl(an) { const o = f('OPA'), m = traegt('OPA', o.g, 'stuehlchen', an); if (m) m.position.set(.42, 0, -.06); }
TRAGEN.stuehlchen = () => { const m = TRAGEN.stuhl(stuhl); m.rotation.z = 0; m.scale.set(-1, 1, 1); m.position.set(0, 0, 0); return m; };

/* it lights up in his free hand and rings on */
function handyBei(an, zack) { const l = f('LEHNE'); if (!an && !haelt['LEHNE/handy']?.visible) return; traegt('LEHNE', l.handR, 'handy', an); K.halte('LEHNE', { ...greift('LEHNE', 'L', -.84, 2.25), ...an ? greift('LEHNE', 'R', .02, 3.1) : K.pick(K.RUHE.LEHNE, 'R') }, zack); if (!an) K.halte('LEHNE', { ...greift('LEHNE', 'L', -.84, 2.25) }, zack); }
const LEHNE = {
  /* he bends down to the pile: the curtain closes on that */
  async buecken(zack) { const l = f('LEHNE'); if (zack) return; K.still(); if (!await K.geht('LEHNE', 2.9, .6, .5)) return; l.setz({ lean: .5, nod: -.1, lookX: -1, lookY: -1 }); fx.knarz(.2); await ruhe(.45); },
  reihe() { const Q = K.Q; Q.reihe = true; r().stapel(false, true); f('LEHNE').sofort({ ...K.gerade, ...K.RUHE.LEHNE }); if (szene() === 'ausrichten') { Q.platz.LEHNE = { x: 4.5, z: .6 }; K.ordne(); } kino().reihe(!Q.kino, szene() === 'ausrichten'); },
  async glas(zack) { const Q = K.Q, l = f('LEHNE'); if (zack) return glasBei('ampel'); K.still(); if (!Q.glas || Q.glas === 'opa') glasBei('lehne'); if (Q.schuss === 'ampel11') { K.hin('LEHNE', { x: -3, z: .5 }); Q.platz.LEHNE = { x: 1.6, z: .5 }; l.g.visible = true; } if (!await K.geht('LEHNE', 1.6, .5, .9)) return; l.setz({ lean: -.42, lookX: 1, lookY: -1 }); if (!await ruhe(.3)) return; glasBei('ampel', false); fx.klack(.2); for (const p of [.5, .2, -.5, -1, -.4, .5, 1]) { D().glasDreh(p); if (!await ruhe(TAKT)) return; } if (!await ruhe(.25)) return; l.setz({ lean: 0, lookX: -1, lookY: 0 }); await ruhe(.45); Q.platz.LEHNE = { x: -3.1, z: .6 }; /* the next picture finds him at the row again */ },
  stuhl53(zack) { const l = f('LEHNE'); K.Q.stuhl53 = true; traegt('LEHNE', l.handL, 'stuhl'); K.halte('LEHNE', { ...greift('LEHNE', 'L', -.84, 2.25) }, true); },
  async klopft(zack) { f('LEHNE').strahlt = true; if (zack) return; const l = f('LEHNE'), hin = greift('LEHNE', 'R', -.5, 2.35), alt = { ...l.fest }; K.still(); for (let i = 0; i < 2; i++) { K.halte('LEHNE', { ...alt, ...hin }, false); if (!await ruhe(.2)) return; fx.tock(.4); K.halte('LEHNE', { ...alt, ...greift('LEHNE', 'R', -.3, 2.6) }, false); if (!await ruhe(.16)) return; } K.halte('LEHNE', alt, false); l.setz({ ...LAUNE.froh, ...K.RUHE.LEHNE, ...alt }); }
};

const KURZ = {
  arme(zack) { const k = f('KURZ'); if (!K.Q.figuren) K.kurzDa(); if (zack) return; K.still(); k.setz({ lookX: 0, lookY: 0 }); return (async () => { if (!await ruhe(.3)) return; k.setz({ ...LAUNE.stutzt, lookX: .5, lookY: .1 }); if (!await ruhe(.35)) return; k.setz({ lookX: 1, lookY: .5 }); await ruhe(.35); })(); },
  kommt() { const Q = K.Q, ziel = -4.7; Q.zieht = true; K.hin('KURZ', { x: -6.3, z: 1 }); Q.platz.KURZ = { x: ziel, z: 1 }; K.geht('KURZ', ziel, 1, 26); },
  async da(zack) { const Q = K.Q, z = { x: 2.6, z: 1.55 }; Q.zieht = false; Q.kriecht = undefined; Q.abgestellt = true; D().schnecke(null); gepaeck(); if (zack) { K.hin('KURZ', z); Q.platz.KURZ = z; return gepaeck(); } K.still(); K.hin('KURZ', { x: -4.4, z: 1.9 }); f('KURZ').g.visible = true; if (!await K.geht('KURZ', z.x, z.z, 1.5)) return; f('KURZ').setz({ lookX: 1, lookY: .4 }); await ruhe(.2); },
  async blaettert(zack) { const k = f('KURZ'), Q = K.Q; Q.offen = true; const m = traegt('KURZ', k.body, 'buch'); m.position.set(0, .48, .42); K.halte('KURZ', { ...greift('KURZ', 'L', -.62, .98), ...greift('KURZ', 'R', .62, .98) }, zack); gepaeck(); if (zack) return; K.still(); k.setz({ lookX: 0, lookY: -1, nod: -.04 }); const mal = szene() === 'kasten' && Q.lampe12 ? 3 : 1; const alt = { ...k.fest }; for (let i = 0; i < mal; i++) { K.halte('KURZ', { ...alt, ...greift('KURZ', 'R', -.2, 1.2) }, false); fx.papier(.3); if (!await ruhe(.18)) return; K.halte('KURZ', alt, false); if (!await ruhe(.24)) return; } },
  /* from the shoulders to the hem, and all heads go with it */
  async lampe(zack) { const Q = K.Q; Q.lampe12 = true; if (zack) return; const h = f('HELD'), x = h.Z.x + .1; K.still(); f('KURZ').setz({ ...LAUNE.prueft, lookX: -1, lookY: .2, nod: 0 }); fx.klack(.2); for (let i = 0; i <= 26; i++) { const p = Math.max(0, Math.min(1, (i - 5) / 16)); lampe(true, x, 2.0 - p * 1.35); if (i % 4 === 0) for (const n of ['OPA', 'LEHNE', 'KURZ', 'HELD']) f(n).setz({ lookX: n === 'HELD' ? 0 : Math.sign(x - f(n).Z.x), lookY: .1 - p * 1.1 }); if (!await ruhe(TAKT)) return; } await ruhe(.3); lampe(false); },
  async auf(zack) { const k = r().kasten; K.Q.inKasten = true; if (zack) { if (K.Q.schuss === 'kasten11') lampe(true, 3.6, 1.95); return k.klappe(true, true); } K.still(); f('KURZ').setz({ lookX: 1, lookY: .2 }); if (!await ruhe(.3)) return; await k.klappe(true, false); f('KURZ').setz({ ...LAUNE.stutzt, lookX: 1, lookY: .3 }); lampe(true, 3.6, 1.95); }
};

export const befehle12 = {
  ...befehle11,
  ort(a, zack, regie) { befehle11.ort(a, zack, regie); const Q = K.Q, A = r(); kino(); D(); Object.assign(Q, { einstellung: einstellung12, stimmen: stimmen12, schutz: schutz12, tick, mitLeuten: () => Q.schuss === 'autos11' }); A.weste(false); A.stuhl(false); A.topf(false); A.kabine.schluessel(true, true); A.stapel(szene() === 'ausrichten', true); A.kasten.gesperrt(true, true); A.kasten.aufkleber(true, true); raeume12(); K.NUR.autos11 = {}; if (['ausrichten', 'fenster', 'zettel', 'ihrihr'].includes(szene())) K.kurzDa(); },
  auf(a, zack, regie) { if (a[0] === 'KURZ') { K.Q.figuren ??= VIER; if (szene() !== 'licht') K.Q.abgestellt = true; const k = f('KURZ'); k.faehrt(false); k.g.scale.set(1, 1, 1); } const g = befehle11.auf(a, zack, regie); if (a[0] === 'LEHNE') r().stapel(szene() === 'ausrichten' && !K.Q.reihe, true); return g; },
  async ruft(a, zack) { const Q = K.Q, h = f('HELD'); Q.telefon = 'kurz'; h.traegt('telefon', 'L'); K.haltungen(true); K.kurzDa(); const p = f('KURZ').g.position; D().handy(!zack, { x: p.x + .62, y: p.y + .1, z: p.z + .35 }); if (zack) return; for (let i = 0; i < 2; i++) { fx.klingeln(-.6); if (!await ruhe(.95)) return; } },
  telefon12(a, zack) { const Q = K.Q, w = a[0] === 'aus' ? null : a[0], l = f('LEHNE'); Q.telefon12 = w; Q.schule = w === 'HELD'; klangfarbe('SCHULE', w === 'HELD' ? { hoch: 520, tief: 3600 } : null); handyBei(false, zack); f('HELD').traegt(w === 'HELD' ? 'telefon' : null, 'R'); Q.gesteHeld = w === 'HELD' ? OHR_R : null; K.haltungen(zack); if (!w) { kino().schaut('hoch', 'zu'); R.quelle('SCHULE'); K.stell(f('HELD'), K.RUHE.HELD, zack); } stimmen12(); if (!zack && w === 'HELD') { l.setz({ lookX: -1 }); return ruhe(.25); } },
  stimme(a, zack, regie) { if (a[0] === 'SCHULE') { K.Q.schule = true; return stimmen12(); } return befehle11.stimme(a, zack, regie); },
  opa: (a, zack) => (OPA[a[0]] ?? (() => befehle11.opa(a, zack)))(zack),
  lehne: (a, zack) => (LEHNE[a[0]] ?? (() => befehle11.lehne(a, zack)))(zack),
  leute: (a, zack) => (LEUTE[a[0]] ?? (() => befehle11.leute(a, zack)))(zack),
  kurz: (a, zack) => KURZ[a[0]](zack),
  post: (a, zack) => POST[a[0]](zack),
  schnecke(a, zack) { const Q = K.Q; if (a[0] === 'kriecht') { Q.kriecht = -3.9; return D().schnecke(-3.9, false); } Q.kriecht = undefined; Q.parkt = true; D().schnecke(-3.7, true); D().schneckeRuck(0); const k = f('KURZ'); K.hin('KURZ', { x: -4.7, z: 1 }); Q.zieht = false; if (!zack) { K.still(); fx.klack(-.1); k.setz({ ...LAUNE.stutzt, lookX: 1, lookY: -.9 }); } },
  /* the rows make way, and she walks through without looking at anybody */
  async gang(a, zack) { const Q = K.Q, k = kino(); Q.gang = true; if (zack || Q.schuss !== 'kino12') return k.gang(true, true); K.still(); await k.gang(true, false); if (!await ruhe(.2)) return; Q.zieht = true; await K.geht('KURZ', GANG, 1.4, 2.6); Q.zieht = false; },
  hinten(a, zack) { K.Q.hinten = true; K.hin('KURZ', { x: GANG, z: 7.5 }); K.Q.platz.KURZ = { x: GANG, z: 7.5 }; f('KURZ').gesicht.visible = false; gepaeck(); },
  async uhr12(a, zack) { if (zack) return; const vor = K.Q.schuss; K.still(); B.schuss(einstellung12('uhr12', false), true); if (!await ruhe(1.3)) return; B.schuss(einstellung12(vor, false), true); },
  zettel12(a, zack) { if (!zack) K.still(); B.schuss(einstellung12('fleck12', zack), true); if (!zack) return ruhe(.5); },
  knarrt(a, zack) { if (zack) return; K.still(); return kino().knarrt(false); },
  koepfe(a, zack) {
    const w = a[0], Q = K.Q, k = kino(); if (Q.schuss === 'sessel12') { if (w === 'LEHNE') { handyBei(true, zack); k.schaut('r', 'ernst', zack); K.stell(f('OPA'), { ...LAUNE.streng, lookX: 1, lookY: .2 }, zack); } else k.schaut('vorn', 'zu', zack); if (w === 'HELD') for (const n of ['OPA', 'LEHNE']) K.stell(f(n), { lookX: 0, lookY: -.3 }, zack); return; }
    if (w === 'laster') { for (const n of VIER) if (f(n).g.visible) K.stell(f(n), { lookX: -1, lookY: .3 }, zack); return; }
    if (w === 'HELD') { befehle11.koepfe(a, zack); if (Q.figuren && !zack) f('KURZ').setz({ lookX: -1, lookY: .2 }); return; } befehle11.koepfe(a, zack);
  }
};
export const getippt12 = (t, zack) => getippt11(t, zack);
/* „Einer muss ihr sagen, …“: off it goes, and after two steps the cable is at its end */
export async function nachZeile12(t, zack) { if (zack) return; if (/^Einer muss ihr sagen/.test(t)) { const Q = K.Q, h = f('HELD'), x = h.Z.x, z = h.g.position.z; if (!await K.geht('HELD', x - 1.5, z, .45)) return; fx.flupp?.(0); h.impuls({ lean: .2, sq: -.06 }); await K.geht('HELD', x, z, .3); h.setz({ lookX: 1, lookY: 0 }); } }
/* the state in short, for the test that resumes at every line */
export const zustand12 = () => { const Q = K.Q, an = m => +!!m; return zustand11() + JSON.stringify({ kino: hier() && r().kino12?.zustand(), da: [Q.reihe, Q.kino, Q.drang, Q.gang, Q.offen, Q.sitzt12, Q.laden, Q.stuhl53, Q.stuehlchen, Q.parkt, Q.schule].map(an).join(''), glas: Q.glas ?? 0, tel: Q.telefon12 ?? 0, haelt: Object.keys(haelt).filter(k => haelt[k].visible).sort().join() }); };
