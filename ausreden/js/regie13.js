// Episode 13 „Die Bauleitung muss ins Bett“: the stage commands of the script. The street of episode 11 in the evening and at night; what is not in here is done by regie12.js and regie11.js, `kern` is the way in.
// The figures and their postures are in figuren13.js, what stands around in the night (circle, box, inside of the van, blanket, light) in nacht13.js. Here is only when and who.
// Each command gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js.
import * as B from './buehne.js';
import * as R from './regie.js';
import * as Fl from './flaechen.js';
import { fx } from './ton.js';
import { LAUNE } from './figuren.js';
import { greift } from './figuren11.js';
import { laufend } from './folge.js';
import { klang, klangfarbe } from './stimme.js';
import { SCHUSS11, kern as K, befehle11, getippt11, nachZeile11, ablenkung11 } from './regie11.js';
import { befehle12, einstellung12, traegt, zustand12 } from './regie12.js';
import { TRAGEN } from './dinge12.js';
import { schlafanzug, opa13, POSE13, TRAGEN13, schaum13, ringArm } from './figuren13.js';
import { nacht13, SCHUSS13, NUR13, NAH13, INNEN13, licht13, schutz13 } from './nacht13.js';

const TAKT = 1 / 12, BR = 'BRÄUTIGAM', FUENF = [...K.FIG, 'KURZ', BR], f = n => B.fig[n], r = () => B.st.ort(), hier = () => B.ortIst() === 'strasse', szene = () => laufend()?.szene, ruhe = s => K.ruhe(s), pose = (n, wie) => POSE13[n][wie], N = () => { const o = r(); return o.nacht13 ??= nacht13(o); }, nachts = () => r().zeit === 'nacht';
Object.assign(TRAGEN, TRAGEN13); for (const n in SCHUSS13) SCHUSS13[n].name = n; Object.assign(SCHUSS11, SCHUSS13); K.RUHE[BR] = pose(BR, 'ruhe');
Object.assign(K.NUR, NUR13(() => K.Q)); for (const n of NAH13) if (n !== 'paar13') K.NAH.add(n); // in the picture of the two people walk
const IM_WAGEN = new Set(INNEN13); let genutzt = null; // the child of this episode: at home another hero may already have its place

/* undone whenever the place is cleared */
function raeume13() {
  if (!genutzt) return; const h = genutzt, o = f('OPA'), b = f(BR); genutzt = null; vorn(null); schlafanzug(h, 'aus'); schaum13(h).visible = false; o.leer13?.(); b.leer(); b.haltung11 = null; b.g.rotation.set(0, 0, 0); b.g.position.y = 0; b.g.visible = false; const A = r(); A?.nacht13?.zurueck(); A?.funk?.kabel?.(true);
}
B.raeumer.add(raeume13);

/* ---------- the shots ---------- */
export function einstellung13(name, zack) {
  if (!hier()) return name; const Q = K.Q; if (Fl.offen() && SCHUSS11[name]) Fl.zeig(null, true); /* the note does not come along into the next picture */ const E = einstellung12(name, zack); if (!SCHUSS11[name]) return E; Q.runter = false; if (Q.kreis) { K.L().weg(); Q.form = null; r().fern.koepfe(false); }
  const n = N(); n.sicht(name); beleuchte(name); r().funk.kabel(!IM_WAGEN.has(name)); helm(); n.blinkt(!!Q.blinkt); return E;
}
/* at night each picture has its own light, in the evening the new pictures and the one they come back to */
const beleuchte = name => { if (nachts() || /13$|^ampel11$/.test(name)) licht13(name, szene() === 'nacht'); };
/* the lamp on the helmet of Kurz is on while she thinks, from inside a bright point in the gap */
const helm = () => N().lampeKurz(!!K.Q.helm);

/* he lifts the flowers when there is a message, and lets them down again afterwards. The lamp on the radio is amber here, green belongs to episode 20: regie11.js is told that it has done its part */
function tick(n, alt) {
  const Q = K.Q; alt?.(n); N().tick(n); const an = !!f('DRÜBEN').redet; if (an !== !!Q.lampe) { Q.lampe = an; N().blinkt(an || !!Q.blinkt); if (Q.horchen && !Q.fest13) f(BR).setz({ ...K.gerade, ...pose(BR, an ? 'hoch' : 'ruhe') }); }
  zappelt(n);
  if (Q.laeuft && n % 3 === 0) { f(BR).impuls({ lean: n % 2 ? -.05 : .05 }); if (!f('OPA').redet && !f('DRÜBEN').redet) fx.tapp(.3); } /* one pair of socks, and it is silent as soon as somebody speaks */
  if (Q.trippelt && n % 2 === 0) fx.tapp(Math.max(-.9, f(BR).P.x / 6));
}
/* His worry goes into his feet and his flowers: while he speaks he trips on the spot and the bunch trembles. Otherwise he looks to the lamp, because in that direction she is */
const BLICK = new Set(['genau', 'schoener', 'kommen']); let zappel = false;
function zappelt(n) {
  const Q = K.Q, b = f(BR); if (!b.g.visible) return; const an = b.redet && !Q.sitzt13 && !Q.runter; if (an) { if (!Q.laeuft) b.tritt = !Q.fest13; b.strauss.rotation.z = Math.sin(n * 2.4) * .09; } else if (zappel) { b.strauss.rotation.z = 0; if (!Q.laeuft) b.tritt = false; } zappel = an;
  if (!b.redet && !Q.fest13 && !Q.runter && !Q.sitzt13 && BLICK.has(szene())) { b.Z.lookX = 1; b.Z.lookY = .95; }
}
/* under the blanket the radio is what gives light: no bubble in front of it */
const lampe = () => { if (!IM_WAGEN.has(K.Q.schuss)) return []; const p = K.wo(r().funk.g); return [[p.x - .3, p.x + .35, p.y - .1, p.y + 1.05, p.z, 90]]; };
/* outside the van nobody is to be seen, but Opa and the child are heard from behind the hatch */
const stimmen = alt => { alt?.(); const s = K.Q.schuss; if (s === 'wache13' || s === 'klappe13') for (const n of ['OPA', 'HELD']) R.quelle(n, () => K.punkt(-3.7, 3.7, 0), { x: -3.7, r: innerHeight * .02, nah: true });
  if (K.Q.funkBei === 'LEHNE') R.quelle('DRÜBEN', () => { const p = K.wo(r().funk.g); return K.punkt(p.x + .3, p.y + .45, p.z); }, { x: f('LEHNE').Z.x, blick: .9, r: innerHeight * .02, streng: true }); };
/* in the picture of the two: the flowers show how he feels, and the bowl is what the line is about. While he holds the radio himself, Lehne is not covered */
const wichtig = () => { const Q = K.Q, b = f(BR), L = []; if (b.g.visible && ['paar13', 'kreis13'].includes(Q.schuss)) { const p = K.wo(b.handR), h = K.wo(b.handL); L.push([p.x - .5, p.x + .5, p.y - .2, p.y + .95, p.z, 16]); if (Q.gruen || Q.opa13 === 'wasser') L.push([h.x - .5, h.x + .5, h.y - .3, h.y + .9, h.z, 16]); } if (Q.funkBei === 'LEHNE') { const x = f('LEHNE').Z.x; L.push([x - .8, x + .8, .3, 3.6, .6, 25], [x + .3, x + 1, 4.0, 4.95, .6, 30]); } if (Q.schuss === 'ampel11') { const o = f('OPA').Z; L.push([o.x - .6, o.x + .6, 1.7, 3.2, 1.2, 12]); } /* his beard as well */ return L; };

/* ---------- small things several commands need ---------- */
const blume = (n, zack) => { K.Q.blume = n; f(BR).blume(n, zack); };
/* how tired they are when a scene begins: they only ever get worse */
const WELK = { kommen: 2, acht: 3, nacht: 3 };
/* whatever he held on to is over */
const frei = (n, zack, wie = 'ruhe') => { if (n === BR) K.Q.fest13 = false; K.halte(n, null, zack); K.stell(f(n), { ...K.gerade, ...n === BR ? pose(BR, wie) : n === 'LEHNE' && K.Q.stuhl53 ? K.pick(K.RUHE.LEHNE, 'R') : K.RUHE[n] }, zack); if (n === 'LEHNE' && K.Q.stuhl53) K.halte('LEHNE', stuhlArm, zack); };
const stuhlArm = { ...greift('LEHNE', 'L', -.84, 2.25) };
const opaHat = (was, hand = 'handR') => { const o = f('OPA'); traegt('OPA', o.handL, 'handy', false); for (const [w, h] of [['buerste', 'handR'], ['glasVoll', 'handR'], ['schale', 'handR'], ['leer', 'handL']]) { const m = traegt('OPA', o[w === was && h !== 'handL' ? hand : h], w, w === was); if (w === 'buerste' && m) { m.rotation.z = -Math.PI / 2; m.scale.setScalar(1.5); m.position.y = -.1; } } };
/* he holds something out to the bridegroom, whichever side he stands on */
async function hinhalten(was, zack) { const o = f('OPA'), b = f(BR), d = Math.sign(b.Z.x - o.Z.x), s = d > 0 ? 'armR' : 'armL'; opaHat(was, d > 0 ? 'handR' : 'handL'); K.halte('OPA', { ...K.RUHE.OPA, ...K.reicht('OPA', s, b.Z.x - d * .72, 1.95, b.g.position.z + .3), lean: -.08 * d, lookX: d, lookY: -.1 }, zack); if (zack) return; K.still(); o.setz(LAUNE.froh); b.setz({ lookX: -d, lookY: -.4 }); await ruhe(.5); }
const schaut = (n, x, y, zack) => { if (f(n).g.visible) K.stell(f(n), { lookX: Math.max(-1, Math.min(1, x - f(n).Z.x)), lookY: y }, zack); };
const alleSchauen = (x, y, zack, ausser) => { for (const n of FUENF) if (n !== ausser) schaut(n, x, y, zack); };
/* where somebody's mouth is */
const mund = n => { const p = K.wo(f(n).head); return { x: f(n).Z.x, y: p.y + (n === BR ? .17 : -.2) + (n === 'OPA' ? .42 : 0) }; };

const OPA = {
  /* upright beside his apron, on the side away from the hair of the child */
  buerste(zack) { opaHat('buerste', 'handL'); K.Q.opa13 = 'buerste'; K.halte('OPA', pose('OPA', 'buerste'), zack); },
  /* before the eyes of all he lifts it once */
  async hebt(zack) { if (zack) return; K.halte('OPA', pose('OPA', 'zeigtBuerste'), false); f('OPA').impuls({ sq: .04 }); await ruhe(.55); if (K.Q.opa13 === 'buerste') K.halte('OPA', pose('OPA', 'buerste'), false); },
  async nickt(zack) { K.Q.opa13 = 'nickt'; opaHat(null); const o = f('OPA'), da = z => { K.halte('OPA', { ...K.pose('OPA', 'setzen'), ...pose('OPA', 'nick2') }, z); }; if (zack) return da(true); K.still(); for (const [w, s] of [['nick1', .5], [null, .3]]) { if (w) K.halte('OPA', { ...K.pose('OPA', 'setzen'), ...pose('OPA', w) }, false); else { K.halte('OPA', K.pose('OPA', 'setzen'), false); o.setz({ lid: 0, nod: .05, lookY: 0 }); o.impuls({ nod: .12 }); } if (!await ruhe(s)) return; } da(false); await ruhe(.3); },
  /* two beats: he holds it out, and it is seen */
  wasser(zack) { K.Q.opa13 = 'wasser'; return hinhalten('glasVoll', zack); },
  suppe(zack) { K.Q.opa13 = 'suppe'; return hinhalten('schale', zack); },
  async mund(zack) { K.Q.opa13 = 'mund'; if (zack) { opaHat(null); return frei('OPA', true); } K.still(); const d = Math.sign(f('HELD').Z.x - f('OPA').Z.x), m = mund('HELD'); opaHat('buerste', d > 0 ? 'handR' : 'handL'); traegt('OPA', d > 0 ? f('OPA').handR : f('OPA').handL, 'buerste').rotation.z = 0; K.halte('OPA', { ...K.reicht('OPA', d > 0 ? 'armR' : 'armL', m.x - d * .55, m.y, f('HELD').g.position.z + .4), lookX: d, lookY: -.6 }, false); if (!await ruhe(.45)) return; opaHat(null); frei('OPA', false); },
  liegt(zack) { K.Q.opa13 = 'liegt'; opaHat(null); const { lid, ...p } = pose('OPA', 'schlaf'); K.halte('OPA', p, zack); },
  schlaf(zack) { K.Q.opa13 = 'schlaf'; opaHat(null); const o = opa13(f('OPA')); K.halte('OPA', pose('OPA', 'schlaf'), zack); o.muetzeTief(true, zack); if (!zack) fx.stoff(); },
  async auge(zack) { K.Q.auge = true; const o = opa13(f('OPA')); if (zack) return o.auge(true, true); if (!await ruhe(.6)) return; o.auge(true, false); },
  zwinkert(zack) { if (!zack) opa13(f('OPA')).zwinkert(); },
  bart(zack) { K.Q.bart = true; opa13(f('OPA')).bart(true); },
  telefon(zack) { K.Q.opa13 = 'telefon'; opaHat(null); traegt('OPA', f('OPA').handL, 'handy'); K.halte('OPA', pose('OPA', 'telefon'), zack); },
  /* a bow to Lehne, and the cap in his hand shows the way to the van: more of a door is not needed. Lehne looks at his hair for a moment */
  async tuer(zack) { const o = f('OPA'), arm = { ...greift('OPA', 'L', -1.5, 2.0), lean: .15 }; traegt('OPA', o.handL, 'leer', false); o.grussLinks = true; if (zack) { o.muetzeAb(true, true); return K.halte('OPA', arm, true); } /* the cap stays in his hand until the scene is over */ K.still(); o.setz({ ...LAUNE.froh, lookX: -1, lookY: .5 }); o.muetzeAb(true, false); if (!await ruhe(.35)) return; K.halte('OPA', arm, false); o.setz({ nod: -.16, lookX: -1, lookY: .5 }); schaut('LEHNE', o.Z.x, -.5); await ruhe(.45); }
};

/* one arm of Lehne reaches past somebody who stands before him, the rest of him stays where he is */
let armZ = null; function vorn(s, um) { const l = f('LEHNE'); if (armZ) l[armZ[0]].position.z = armZ[1]; armZ = null; if (s) { armZ = [s, l[s].position.z]; l[s].position.z += um; } }

const LEHNE = {
  /* the flat hand over the mouth of whoever has just said „Zu“. With Opa he looks there, with the bridegroom he has practice */
  async haelt(zack) {
    if (zack) return; K.still(); const wer = szene() === 'freigabe' ? 'OPA' : BR, l = f('LEHNE'), a = f(wer), m = mund(wer), s = m.x < l.Z.x ? 'armL' : 'armR', hand = s === 'armL' ? l.handL : l.handR; if (s === 'armL') traegt('LEHNE', l.handL, 'stuhl', false);
    vorn(s, a.g.position.z + .16 - l.g.position.z); K.halte('LEHNE', { ...stuhlArm, ...K.reicht('LEHNE', s, m.x, m.y), lookX: wer === 'OPA' ? Math.sign(m.x - l.Z.x) : 0, lookY: wer === 'OPA' ? -.6 : .1 }, false); fx.klatsch(); a.sagMund('zu'); if (!await ruhe(TAKT * (wer === 'OPA' ? 2 : 1))) return; traegt('LEHNE', hand, 'handflach').scale.setScalar(wer === 'OPA' ? 1.2 : 1); a.setz({ ...LAUNE.schreck, lean: 0, lookX: Math.sign(l.Z.x - m.x), lookY: .7 }); if (!await ruhe(wer === 'OPA' ? .7 : .55)) return;
    traegt('LEHNE', hand, 'handflach', false); frei('LEHNE', false); if (s === 'armL' && K.Q.stuhl53) traegt('LEHNE', l.handL, 'stuhl'); K.spaeter(.2, () => vorn(null)); /* the arm goes back while the next one speaks */
  },
  /* he takes the radio and holds it up over their heads: there it has the sky behind it, and what comes out of it crosses nobody's face */
  async nimmt(zack) { const l = f('LEHNE'); K.legFunkHin(true); K.Q.funkBei = 'LEHNE'; r().funk.zu(l.handR, true); K.halte('LEHNE', { ...stuhlArm, ...greift('LEHNE', 'R', .74, 4.1) }, zack); stimmen(); if (zack) return; K.still(); fx.klack(.1); schaut('OPA', l.Z.x, 1); schaut('HELD', l.Z.x, 1); await ruhe(.3); },
  /* one is straight, and behind him the next one is crooked */
  async gerade(zack) { if (zack) return N().gerade(2, true); K.still(); const l = f('LEHNE'); if (!await ruhe(.35)) return; K.halte('LEHNE', { ...stuhlArm, ...K.reicht('LEHNE', 'armR', N().stuhlX(0) - .35, 1.6, 1.5, { lean: -.2 }), lean: -.2, nod: -.08, lookX: 1, lookY: -1 }, false); if (!await ruhe(.4)) return; N().gerade(1, false); if (!await ruhe(.45)) return; frei('LEHNE', false); l.setz({ ...K.gerade, ...LAUNE.froh, lookX: 0, lookY: 0 }); if (!await ruhe(.35)) return; N().gerade(2, false); if (!await ruhe(.2)) return; l.setz({ ...LAUNE.stutzt, lookX: -1, lookY: -.8 }); await ruhe(.35); },
  async rundum(zack) { if (zack) return; K.still(); if (!await ruhe(.25)) return; const M = 14, wann = { 1: () => N().ruck(0), 4: () => N().ruck(1), 6: () => f('OPA').impuls({ sq: .07 }), 7: () => N().ruck(2), 8: () => f('HELD').impuls({ sq: .07 }), 10: () => f('KURZ').impuls({ sq: .07 }), 11: () => N().ruck(3) }; for (let i = 0; i <= M; i++) { K.halte('LEHNE', { ...stuhlArm, ...ringArm(i / M) }, false); if (wann[i]) { wann[i](); fx.knarz?.(.5 - i * .08); } if (!await ruhe(TAKT)) return; } f(BR).setz({ lookX: 0, lookY: -1 }); frei('LEHNE', false); }
};

const BRAEUT = {
  /* a car door, quietly, and then he trips in from the edge */
  async rennt(zack) { const Q = K.Q, z = { x: -2.05, z: 2.9 }; /* into the circle, left of the cone, before the others */ if (zack) { K.hin(BR, z); Q.platz[BR] = z; return K.stell(f(BR), pose(BR, 'ruhe'), true); } K.still(); fx.klack(-.8); alleSchauen(-9, .1, false, 'OPA'); if (!await ruhe(.2)) return; const b = f(BR), [l] = K.rand(1.3); K.hin(BR, { x: l - .6, z: 1.3 }); b.g.visible = true; b.setz(pose(BR, 'fackel')); Q.trippelt = true; const da = await K.geht(BR, z.x, z.z, 1.6); Q.trippelt = false; if (!da) return; b.impuls({ lean: -.28, sq: -.05 }); b.setz(pose(BR, 'ruhe')); await ruhe(.2); },
  async dreht(zack) { if (zack) return; K.still(); const p = f(BR).dreht(false); if (szene() === 'feierabend') return ruhe(.4); /* Lehne does not wait for that */ await p; },
  haengt(zack) { blume(3, zack); },
  strauss(zack) { frei(BR, zack, 'hoch'); blume(Math.max(K.Q.blume, 1), zack); K.Q.horchen = true; if (!zack) return ruhe(.35); },
  sinkt(zack) { K.Q.fest13 = true; K.halte(BR, pose(BR, 'sinkt'), zack); blume(3, zack); if (!zack) return ruhe(.35); },
  /* glass, flowers, glass: one can see him think. Then he drinks it himself */
  async trinkt(zack) {
    const Q = K.Q, b = f(BR), l = b.handL; Q.fest13 = true; const da = z => { traegt(BR, l, 'glasVoll', false); traegt(BR, l, 'glasLeer'); K.halte(BR, { ...K.pick(pose(BR, 'ruhe'), 'L'), ...K.pick(pose(BR, 'ruhe'), 'R'), lookX: 1, lookY: .7 }, z); blume(2, z); }; if (zack) { opaHat(null); frei('OPA', true); return da(true); }
    K.still(); opaHat(null); frei('OPA', false); traegt(BR, l, 'glasVoll'); K.halte(BR, pose(BR, 'glas'), false); b.setz({ lookX: -.8, lookY: -.3 }); if (!await ruhe(.3)) return; b.setz({ lookX: 1, lookY: .1 }); if (!await ruhe(.3)) return; b.setz({ lookX: -.8, lookY: -.3 }); if (!await ruhe(.3)) return;
    K.halte(BR, pose(BR, 'trinkt'), false); if (!await ruhe(.25)) return; fx.gluck(); b.schluckt(3); if (!await ruhe(.85)) return; da(false); await ruhe(.45);
  },
  async socken(zack) { if (zack) return; if (!await ruhe(.6)) return; N().zeh(); },
  gruen(zack) { K.Q.gruen = true; opaHat(null); frei('OPA', zack); traegt(BR, f(BR).handL, 'schale'); K.Q.fest13 = true; K.halte(BR, { ...pose(BR, 'glas'), lookX: 0, lookY: -.2, lid: .3 }, zack); f(BR).gruen(true, zack); if (!zack) { return ruhe(.5); } },
  /* he runs and gets nowhere: Opa has him by the tail of his coat */
  will(zack) { const Q = K.Q; Q.laeuft = Q.fest13 = f(BR).tritt = true; K.halte(BR, pose(BR, 'rennt'), zack); const x = f('OPA').Z.x, b = f(BR).Z.x, d = Math.sign(b - x); opaHat(null); K.halte('OPA', { ...K.reicht('OPA', d > 0 ? 'armR' : 'armL', b - d * .32, 1.35, f(BR).g.position.z + .2), lean: d * .12, lookX: d, lookY: -.2 }, zack); if (!zack) { K.still(); return ruhe(.9); } },
  steht(zack) { K.Q.laeuft = f(BR).tritt = K.Q.gruen = false; traegt(BR, f(BR).handL, 'schale', false); f(BR).gruen(false, true); frei(BR, zack); frei('OPA', zack); },
  sitzt(zack) { K.Q.sitzt13 = true; f(BR).sitzt(true, zack); }
};

const LEUTE = {
  kino(zack) { const Q = K.Q; Q.kreis = false; N().kreis(false, 0, true); return befehle12.leute(['kino'], zack); },
  kreis(zack) { const Q = K.Q; Q.kino = Q.drang = Q.reihe = false; Q.kreis = true; Q.eng = 0; r().tueren(false, null, true); K.L().weg(); Q.form = null; r().fern.koepfe(false); return N().kreis(true, 0, zack); },
  ruecken(zack) { const Q = K.Q; Q.eng = Math.min(2, (Q.eng ?? 0) + 1); return N().kreis(true, Q.eng, zack); },
  /* one head after the other goes into a hand, and nobody knows what about */
  async denken(zack) {
    const Q = K.Q; Q.denken = true; const reihum = [['KURZ', () => { K.halte('KURZ', pose('KURZ', 'kinn'), zack); Q.helm = true; helm(); if (!zack) fx.klack(-.2); }], ['LEHNE', () => K.halte('LEHNE', { ...stuhlArm, ...pose('LEHNE', 'kinn') }, zack)], [BR, () => { Q.fest13 = Q.sitzt13 = true; f(BR).sitzt(true, zack); K.halte(BR, pose(BR, 'kinn'), zack); }]];
    if (zack) { N().denken(true, true); for (const [, g] of reihum) g(); return; } K.still(); const w = N().denken(true, false); for (const [, g] of reihum) { g(); if (!await ruhe(.15)) return; } await w;
  }
};

export const befehle13 = {
  ...befehle12,
  ort(a, zack, regie) {
    befehle12.ort(a, zack, regie); genutzt = f('HELD'); const Q = K.Q, alt = { tick: Q.tick, stimmen: Q.stimmen, schutz: Q.schutz }, o = opa13(f('OPA')), n = N(); n.zurueck(); o.leer13?.(); f(BR).leer(); f(BR).g.visible = false;
    Object.assign(Q, { figuren: FUENF, abgestellt: true, einstellung: einstellung13, tick: i => tick(i, alt.tick), stimmen: () => stimmen(alt.stimmen), schutz: () => [...alt.schutz?.() ?? [], ...schutz13(K.Q), ...lampe(), ...wichtig()], mitLeuten: () => false, eng: 0, blume: 0, kreuze: szene() === 'freigabe' ? 0 : 2 });
    n.kasten(Q.kreuze, true); n.halm(...szene() === 'feierabend' ? [-2.02, 3.35] : [1.84, 1.42]); n.spaet(szene() === 'nacht'); r().funk.kabel(true); if (nachts()) { befehle11.huhn(['schlaeft'], true); licht13('nacht'); } if (szene() === 'nacht') { Q.grillen = true; n.grillen(true); }
  },
  auf(a, zack, regie) { const g = befehle12.auf(a, zack, regie); if (a[0] === BR) { f(BR).haltung11 = null; K.stell(f(BR), { ...K.gerade, ...pose(BR, 'ruhe') }, true); blume(WELK[szene()] ?? 0, true); } return g; },
  /* weste: as during the day | bett: striped trousers and slippers with ears below the vest | schlaf: pyjamas, no vest */
  kostuem(a, zack, regie) { const w = a[0], h = f('HELD'); befehle12.kostuem([w === 'schlaf' ? '' : 'weste'], zack, regie); schlafanzug(h, { bett: 'hose', schlaf: 'ganz' }[w] ?? 'aus'); K.Q.schlafanzug = w; },
  /* nah: closer, softer, one hears how young the voice is */
  funk(a, zack, regie) { const Q = K.Q; if (Q.funkBei) { Q.funkBei = null; frei('LEHNE', zack); } Q.funkNah = a[0] === 'nah'; const g = befehle12.funk(Q.funkNah ? [] : a, zack, regie); klangfarbe('DRÜBEN', Q.funkNah ? { hoch: 200, tief: 6500 } : { hoch: 620, tief: 3400 }); return g; },
  opa: (a, zack) => (OPA[a[0]] ?? (() => befehle12.opa(a, zack)))(zack),
  lehne: (a, zack) => (LEHNE[a[0]] ?? (() => befehle12.lehne(a, zack)))(zack),
  leute: (a, zack) => (LEUTE[a[0]] ?? (() => befehle12.leute(a, zack)))(zack),
  braeutigam: (a, zack) => BRAEUT[a[0]](zack),
  /* with her chin in her hand she only turns a page */
  kurz: (a, zack, regie) => { if (!K.Q.denken) return befehle12.kurz(a, zack, regie); if (!zack) { N().blaettert(); fx.papier(.3); } },
  /* the chair stays under his arm while he walks */
  rueck(a, zack, regie) { const g = befehle12.rueck(a, zack, regie); if (a[0] === 'LEHNE' && K.Q.stuhl53) K.halte('LEHNE', stuhlArm, true); return g; },
  koepfe(a, zack, regie) { const w = a[0]; if (w === 'OPA') return alleSchauen(f('OPA').Z.x, .1, zack, 'OPA'); if (w === 'socken') { alleSchauen(f(BR).Z.x, -1, zack); K.Q.horchen = false; K.stell(f(BR), { ...K.gerade, ...pose(BR, 'ruhe') }, zack); K.Q.runter = true; f(BR).setz({ lookX: 0, lookY: -1, nod: -.12 }); if (!zack) return ruhe(.45); return; } if (w === 'funk') { const p = K.wo(r().funk.g); return alleSchauen(p.x, -.4, zack); } befehle12.koepfe(a, zack, regie); },
  /* „falsch“: the box growls, and a cross falls into one of its three windows. One sees it from close by, because there the two arrows show why it was wrong: they do not point the same way. Afterwards all heads are turned to it */
  async brummt(a, zack) {
    const Q = K.Q, n = N(), erst = !Q.kreuze; Q.kreuze = Math.min(2, (Q.kreuze ?? 0) + 1); if (zack) { n.kasten(Q.kreuze - 1, true); return n.brummt(true); } K.still(); const vor = Q.schuss, x = 4.4; alleSchauen(x, .1, true); if (!await ruhe(erst ? .1 : .25)) return; B.schuss(einstellung13('kasten13', false), true); await n.brummt(false); if (!await ruhe(erst ? .5 : .35)) return; B.schuss(einstellung13(vor, false), true); alleSchauen(x, .1, false);
  },
  /* the child brushes, and at the other end somebody does the same: first out of step, then together */
  putzt(a, zack) { const Q = K.Q, an = a[0] !== 'aus', h = f('HELD'); Q.putzt = an; traegt('HELD', h.handR, 'buerste', an)?.scale.setScalar(1.45); if (an) { K.legFunkHin(true); r().funk.zu(h.handL, true); /* one sees that it brushes along */ Q.gesteHeld = pose('HELD', 'putzt'); } else Q.gesteHeld = null; K.haltungen(zack); N().putzt(an); if (!an) { r().funk.zu(null, true); K.stell(h, K.RUHE.HELD, zack); K.nimmFunk(true); } },
  luke: (a, zack) => { K.Q.luke = a[0]; if (a[0] !== 'auf') N().zettel(true); return N().luke(a[0], zack); },
  bett(a, zack) {
    const Q = K.Q, w = a[0]; Q.bett = w; delete Q.platz.HELD; delete Q.platz.OPA; f('OPA').traegt(null, 'L'); Q.gesteHeld = pose('HELD', w === 'decke' ? 'decke' : 'bett'); K.haltungen(zack); if (w === 'hinein') OPA.liegt(true);
    if (w === 'hinein' || w === 'decke' || w === 'heraus') { Q.brett = szene() === 'acht' && w === 'hinein'; /* there it stands at the hatch until the child asks for it */ r().funk.zu(Q.brett ? N().innen.brett : f('HELD').handR, true); } const g = N().bett(w, zack); K.ordne(); return g;
  },
  blinkt(a, zack) { K.Q.blinkt = true; N().blinkt(true); },
  grillen(a) { K.Q.grillen = a[0] !== 'aus'; N().grillen(K.Q.grillen); }
};

/* looks while something is being typed: to what the line is about */
export function getippt13(t, zack) {
  const h = f('HELD'); if (/^Opa, fährst/.test(t)) { K.stell(h, { lookX: -1, lookY: .7 }, zack); K.stell(f('KURZ'), { lookX: -1, lookY: .4 }, zack); } else if (/^Deine Augen/.test(t)) K.stell(h, { lookX: 1, lookY: 1 }, zack); else if (/dreiundfünfzig Stühle/.test(t)) K.stell(h, { lookX: Math.sign(f('LEHNE').Z.x - h.Z.x), lookY: .8 }, zack); else if (/^Kurz denkt/.test(t) || /^Opa, die warten/.test(t)) { K.Q.gesteHeld = pose('HELD', 'schautRaus'); K.haltungen(zack); } else if (/^Opa, schläfst/.test(t)) { K.Q.gesteHeld = pose('HELD', 'bett'); K.haltungen(zack); } else if (/^Das war für den/.test(t)) K.stell(h, { lookX: 1, lookY: .2 }, zack); getippt11(t, zack);
}
export async function nachZeile13(t, zack) { if (/Ihr zuerst\.$/.test(t)) N().pfeile('r', 0, zack); if (/^Gut, dann eben wir/.test(t)) N().pfeile('l', 0, zack); /* the box writes down who is to drive first */ if (/^Das Funkgerät kommt mit/.test(t)) { K.Q.brett = false; r().funk.zu(f('HELD').handR, true); if (!zack) { fx.klack(.2); f('HELD').impuls({ nod: .05 }); f('HELD').setz({ lookX: 1, lookY: -.5 }); } } if (/^Gut, dann eben wir/.test(t) && !zack) befehle13.koepfe(['funk'], false); if (K.Q.horchen && !K.Q.fest13) K.stell(f(BR), { ...K.gerade, ...pose(BR, 'ruhe') }, zack); /* down again until the radio speaks */ await nachZeile11(t, zack); }
/* the hen, at night asleep and without a bang. Afterwards the picture and its light are as before */
export const ablenkung13 = () => ablenkung11({ leise: nachts(), licht: () => { N().sicht('huhn11'); beleuchte('huhn11'); } });
/* the state in short, for the test that resumes at every line */
/* the breathing of the lamp and its blinking while somebody speaks are no state */
const nachtzustand = () => { const z = r().nacht13?.zustand(); return z && { ...z, blinkt: +(z.blinkt && !K.Q.lampe && !K.Q.blinkt) }; };
export const zustand13 = () => { const Q = K.Q, an = m => +!!m, w = r()?.licht?.warm, g = hier() ? r().nacht13?.grund() : null, war = w?.[1]; if (w && g) w[1] = g; const vorher = zustand12(); if (w && g) w[1] = war; return vorher + JSON.stringify({ da: [Q.kreis, Q.denken, Q.blinkt, Q.gruen, Q.auge, Q.bart, Q.putzt, Q.helm, Q.laeuft, Q.sitzt13, Q.grillen, Q.funkNah, Q.horchen, Q.brett].map(an).join(''), eng: Q.eng, klang: klang('DRÜBEN'), kreuze: Q.kreuze, luke: Q.luke ?? 0, bett: Q.bett ?? 0, opa: [Q.opa13 ?? 0, f('OPA').zustand13?.()], schlaf: Q.schlafanzug ?? 0, funkBei: Q.funkBei ?? 0, br: [f(BR).haltung11 ?? 'null', f(BR).zustand()], nacht: hier() && nachtzustand() }); };
