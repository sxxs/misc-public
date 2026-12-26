// Episode 8: the stage commands of the script and what the figures do. Sets and props: dachort.js, dach.js (attic), decke.js (ceiling of the office), daheim.js (the hero's own front door).
// Each command gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js. A command that is missing here is the one of folge.js.
// The passenger is the figure of fremder.js under a second name. His rule: hear, think for a moment, one slow large gesture. Never in a hurry, never startled.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import * as R from './regie.js';
import * as D from './druckfehler.js';
import * as A from './aufzug.js';
import * as Da from './dach.js';
import * as De from './decke.js';
import * as Dh from './daheim.js';
import { SCHEU } from './fremder.js';
import { einTropfen, wolke } from './federn.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import { LAUNE } from './figuren.js';
import { klangfarbe } from './stimme.js';

const TAKT = 1 / 12, f = n => B.fig[n], P = Da.PLATZ, dach = () => B.ortIst() === 'dach', da = n => f(n).g.visible;
/* a second name for the same figure. Not enumerable: whoever walks through all figures meets him once */
Object.defineProperty(B.fig, 'FAHRGAST', { get: () => B.fig.FREMDER, enumerable: false });
const SCHUH = [-.36, .36]; // x of his boots, see fremder.js
let Q = {}, koerper = [], alt = new Map();
const an = (p, m, x, y, z) => { put(p, m, x, y, z); koerper.push(m); return m; }, weg = m => { if (m) { m.removeFromParent(); dispose(m); koerper = koerper.filter(k => k !== m); } };
/* everything this episode does to a figure is undone here: at every change of place, and when the episode is over */
export function raeume8() {
  for (const m of koerper) { m.removeFromParent(); dispose(m); } koerper = []; for (const [a, s] of alt) a.g.scale.copy(s); alt.clear();
  for (const k in B.fig) { const a = B.fig[k]; if (a.fest) { a.fest = null; a.sofort({ y: 0, lean: 0, sq: 0 }); } if (a.eis8) a.eis = a.eis8 = false; }
  if (Q.brett) f('KOWALKE').traegt = false; if (Q.teller) f('HELD').beide = null;
  const g = f('FREMDER'); if (g) { zeig(g, true); g.stiefel.position.set(0, 0, -.02); g.schuh.forEach((s, i) => { s.position.x = SCHUH[i]; s.position.y = 0; s.rotation.z = 0; }); g.head.scale.x = 1; }
  const tuer = B.st.ort()?.wandX === undefined ? null : B.st.ort().fluegel; if (tuer) tuer.rotation.y = 0; // the front door stands wide open again, as in the other episodes
  if (f('SCHACHT')) f('SCHACHT').scheitel = 5.45; Q = {};
}
B.raeumer.add(raeume8);
const zeig = (g, da) => { g.head.visible = g.mantel.visible = g.armL.visible = g.armR.visible = da; };
const lauf = async (n, g) => { const q = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== q) return false; } return true; }, ruhe = async s => { const q = Q; await warte(s); return Q === q; }, still = zack => { if (!zack) R.stille(); }, weich = p => p * p * (3 - 2 * p);
const spaeter = async (s, g) => { if (await ruhe(s)) g(); };
const stell = (a, o, zack) => a[zack ? 'sofort' : 'setz'](o);
/* a posture that moods and performances leave alone, see `fest` in figuren.js */
const halte = (a, o, zack) => { a.fest = null; if (o) { a.fest = o; stell(a, o, zack); } };

/* ---------- walking ---------- */
/* He lifts one boot after the other. Everybody else is pushed as always, with a slight bob. on: z at the end */
async function geht(n, x, z, dauer = 1) {
  const a = f(n), x0 = a.P.x, z0 = a.g.position.z, gast = a === f('FREMDER'), N = Math.max(3, Math.round(dauer * 12)); if (Math.abs(x - x0) > .2) a.setz({ lookX: Math.sign(x - x0), lookY: 0 });
  const ok = await lauf(N, (p, i) => { const e = weich(p), h = Math.sin(i * 1.25); a.sofort({ x: x0 + (x - x0) * e, lean: h * .028 }); a.g.position.z = z0 + (z - z0) * e; if (gast) { a.schuh[0].position.y = Math.max(0, h) * .16; a.schuh[1].position.y = Math.max(0, -h) * .16; if (i % 5 === 0) fx.stapf?.(.35); } else a.sofort({ y: (a.fest?.y ?? 0) + Math.abs(h) * .06 }); });
  if (gast) a.schuh.forEach(s => { s.position.y = 0; }); if (!ok) return false; a.sofort({ x, lean: 0, ...(gast ? {} : { y: a.fest?.y ?? 0 }) }); a.g.position.z = z; return true;
}
const hin = (a, x, z) => { a.sofort({ x }); a.g.position.x = x; if (z !== undefined) a.g.position.z = z; };
/* hear, and stand still for a moment */
async function hoert(s = .4) { const g = f('FREMDER'); g.setz({ ...LAUNE.neutral, lid: .02, browY: .1, nod: .07, lookX: 0, lookY: .1 }); if (!await ruhe(s)) return false; g.setz({ nod: 0, browY: .03, lid: .14 }); return true; }

/* ---------- what he carries ---------- */
/* hand: upright whatever the arm does */
const aufrecht = (a, m, arm, dreh = 0) => { m.aufrecht = () => { const q = a.P; m.rotation.z = -(q[arm] + q[arm === 'armR' ? 'foreR' : 'foreL']) - q.lean + dreh; }; m.aufrecht(); return m; };
function schirm(art) { // offen, zu or nothing
  const g = f('FREMDER'); if (Q.schirmArt === art) return; Q.schirmArt = art; weg(Q.schirm); Q.schirm = null; if (!art) return; const offen = art === 'offen'; Q.schirm = aufrecht(g, an(g.armR.userData.hand, Da.schirmKarte(offen), 0, .1, .08), 'armR', offen ? .2 : Math.PI + .07); if (!offen) Q.schirm.scale.set(.85, .85, 1); // closed: like a walking stick, so that it never stands before a neighbour's face
}
const MITSCHIRM = { armR: .35, foreR: 1.6 }, OFFEN = { armR: .5, foreR: 2.35 };
const brot = da => { const g = f('FREMDER'); weg(Q.brot); Q.brot = da ? aufrecht(g, an(g.armL.userData.hand, Da.brotKarte(), 0, -.14, .12), 'armL') : null; };
const ueberArm = da => { const g = f('FREMDER'); weg(Q.ueber); Q.ueber = null; if (da) { const m = Q.ueber = an(g.body, Da.mantelKarte(), -.62, .28, .42); m.scale.set(.62, .56, 1); m.rotation.z = .05; } };
const eimer = (art) => { const g = f('FREMDER'); weg(Q.eimer); Q.eimer = null; if (art === 'vorn') Q.eimer = an(g.body, Da.eimerKarte(), 0, .55, .62); if (art === 'hand') Q.eimer = aufrecht(g, an(g.armL.userData.hand, Da.eimerKarte(), 0, -.98, .1), 'armL'); };
const TRAEGT = { armL: -.42, foreL: .75, armR: .42, foreR: -.75 };
/* over his arm, and the umbrella in his hand: that is how he leaves, from the moment the four heads have gone */
const reisefertig = () => { schirm('zu'); ueberArm(true); f('FREMDER').sofort({ ...SCHEU, ...MITSCHIRM, armL: -.3, foreL: 1.2 }); };
const POSE = () => Q.schirmArt === 'offen' ? { ...SCHEU, ...OFFEN } : Q.schirmArt ? { ...SCHEU, ...MITSCHIRM } : SCHEU;

const GAST = {
  schirmauf(zack) { schirm('offen'); f('FREMDER').sofort({ ...POSE(), lookX: 1, lookY: 0 }); },
  /* closes it if it is open, then bows: slowly, long, down to the hero's eyes. A drop falls on his neck, he does not mind */
  async verbeugt(zack) {
    const g = f('FREMDER'), offen = Q.schirmArt === 'offen', nachher = () => { if (offen) schirm('zu'); g[zack ? 'sofort' : 'setz']({ ...POSE(), nod: 0, lean: 0, sq: 0, lid: .12 }); }; if (zack) return nachher(); still();
    if (!await hoert(offen ? .15 : .45)) return; if (offen) { g.setz(MITSCHIRM); fx.papier(1); if (!await ruhe(.3)) return; schirm('zu'); if (!await ruhe(.25)) return; } g.setz({ nod: -.42, sq: -.1, lean: .1, lid: .85, lookY: -1 }); if (dach()) { einTropfen(g.P.x + .1, 3.4, g.g.position.z + .1, .8); spaeter(.5, () => fx.tropf?.(.3)); } if (!await ruhe(.95)) return; nachher(); await ruhe(.3);
  },
  /* the whole arm, level, towards the door with the heart. It stays up until he does something else */
  async zeigt(zack) { const g = f('FREMDER'), o = { armL: -1.6, foreL: .03, lookX: -1, lookY: .05, lid: .2 }; if (Q.brot && !Q.brotR) { weg(Q.brot); Q.brotR = Q.brot = aufrecht(g, an(g.armR.userData.hand, Da.brotKarte(), 0, -.14, .12), 'armR'); } if (zack) return stell(g, o, true); if (!await hoert(.35)) return; g.setz(o); await ruhe(.9); },
  async blickt(zack) { const g = f('FREMDER'), k = f('KOWALKE'); weg(Q.schluessel); Q.schluessel = null; /* back into the pocket */ stell(g, { armL: -.3, foreL: 1.2 }, zack); if (zack) return; still(); g.setz({ ...LAUNE.neutral, lookX: 1, lookY: 0, tilt: -.06 }); if (!await ruhe(.8)) return; k.setz({ ...LAUNE.stutzt, lookX: 1, lookY: .7 }); await ruhe(.4); }, // Kowalke would rather look at something else
  /* holds the sandwich over the hole, so that she can see it if she likes, and eats it: three quick bites */
  async brot(zack) {
    const g = f('FREMDER'); if (zack) { brot(false); hin(g, P.loch[0] + .1, .35); return g.sofort(POSE()); } still(); if (!Q.brot || Q.brotR) { Q.brotR = null; brot(true); } if (!await hoert()) return; if (!await geht('FAHRGAST', P.loch[0] + .1, .35, .4)) return;
    g.setz({ armL: -.08, foreL: .5, lean: -.02, nod: -.16, lookX: -.2, lookY: -1, lid: .2 }); const m = Q.brot, z0 = m.position.z; if (!await lauf(5, p => { m.position.z = z0 + .5 * p; })) return; if (!await ruhe(.75)) return; m.position.z = z0; g.setz({ armL: -.55, foreL: 2.72, nod: 0, lookX: 0, lookY: 0, lid: .1 }); if (!await ruhe(.42)) return;
    for (const s of [.68, .36, 0]) { g.sagMund('a'); g.impuls({ nod: -.05 }); if (!await ruhe(.12)) return; if (s) m.scale.setScalar(s); else brot(false); fx.papier(.7); g.sagMund('zu'); g.head.scale.x = 1.13; if (!await ruhe(.16)) return; }
    g.setz({ ...POSE(), lid: .5, lookY: .2 }); for (let i = 0; i < 6; i++) { g.head.scale.x = i % 2 ? 1.13 : 1.07; if (!await ruhe(.13)) return; } g.head.scale.x = 1; g.setz({ lid: .12, lookY: 0 });
  },
  /* takes his coat off the stand and sets out for the lift. He stops with one boot in the air */
  async mantel(zack) {
    const g = f('FREMDER'), hoch = () => { g.schuh[1].position.y = .34; g.schuh[1].rotation.z = -.14; }; if (zack) { Da.mantel('weg', true); ueberArm(true); hin(g, -.35, .55); g.sofort({ ...SCHEU, armL: -.35, foreL: 1.3, lookX: 1, lean: -.05 }); return hoch(); }
    still(); if (!await hoert()) return; if (!await geht('FAHRGAST', P.staender[0] - .55, -.9, .95)) return; g.setz({ armR: 1.9, foreR: .5, lookX: 1, lookY: .5 }); if (!await ruhe(.45)) return; Da.mantel('weg', true); ueberArm(true); fx.papier(.8); g.setz({ ...SCHEU, armL: -.35, foreL: 1.3 }); if (!await ruhe(.35)) return; if (!await geht('FAHRGAST', -.35, .55, .9)) return; hoch(); g.setz({ lean: -.05, lookX: 1 });
  },
  /* the same way back. He hangs it up with care and strokes it flat */
  async haengt(zack) {
    const g = f('FREMDER'), fertig = () => { Da.mantel('haken', true); ueberArm(false); g.schuh.forEach(s => { s.rotation.z = 0; s.position.y = 0; }); }; if (zack) { fertig(); hin(g, P.loch[0], .2); return g.sofort({ ...POSE(), lean: 0, lookX: 1 }); }
    still(); if (!await ruhe(.35)) return; g.schuh[1].position.y = 0; g.schuh[1].rotation.z = 0; fx.stapf?.(.4); g.setz({ ...LAUNE.neutral, lean: 0, lookX: 1 }); if (!await ruhe(.4)) return; if (!await geht('FAHRGAST', P.staender[0] - .55, -.9, .75)) return; g.setz({ armR: 1.9, foreR: .5, lookX: 1, lookY: .5 }); if (!await ruhe(.3)) return; fertig(); fx.papier(.6);
    for (const a of [1.5, 1.05, .8]) { g.setz({ armR: a, lookY: a - .9 }); if (!await ruhe(.17)) return; } g.setz(POSE()); if (!await geht('FAHRGAST', P.loch[0], .2, .8)) return; g.setz({ lookX: 1, lookY: 0 });
  },
  /* looks at his boots. Lifts one, puts it down further left, draws the other one after it, looks straight ahead again */
  async seite(zack) {
    const g = f('FREMDER'), x0 = g.P.x, x1 = -3.85; if (zack) { hin(g, x1); return g.sofort({ lookX: 0, lookY: 0, nod: 0 }); } still(); g.setz({ ...LAUNE.neutral, lookX: 0, lookY: -1, lid: .3, nod: -.18 }); if (!await ruhe(.85)) return; const [l, r] = g.schuh, a = l.position.x, b = r.position.x, w = (x1 - x0) / .96;
    if (!await lauf(5, p => { l.position.set(a + w * p, Math.sin(p * Math.PI) * .3, l.position.z); })) return; fx.stapf?.(.4); if (!await lauf(3, p => { g.sofort({ x: x0 + (x1 - x0) * .5 * p }); l.position.x = a + w * (1 - .5 * p); r.position.x = b - w * .5 * p; })) return;
    if (!await lauf(5, p => { g.sofort({ x: x0 + (x1 - x0) * (.5 + .5 * p) }); l.position.x = a + w * .5 * (1 - p); r.position.set(b - w * .5 * (1 - p), Math.sin(p * Math.PI) * .22, r.position.z); })) return; l.position.set(a, 0, l.position.z); r.position.set(b, 0, r.position.z); fx.stapf?.(.4); if (!await ruhe(.2)) return; g.setz({ lookY: 0, nod: 0, lid: .12 });
  },
  /* the full bucket: he carries it with both hands towards the door with the heart, that is where water goes */
  async eimer(zack) {
    const g = f('FREMDER'); if (zack) { Da.eimerDa(false); eimer('vorn'); hin(g, -1.55, .75); return g.sofort({ ...TRAEGT, lookX: -1, lookY: -.3 }); } still(); if (!await hoert()) return; if (!await geht('FAHRGAST', P.eimer[0] - .05, -.05, 1)) return; g.setz({ ...TRAEGT, nod: -.2, sq: -.12, lookX: 0, lookY: -1 }); if (!await ruhe(.35)) return;
    Da.eimerDa(false); eimer('vorn'); fx.klack?.(-.2); g.setz({ nod: 0, sq: 0, lookX: -1, lookY: -.4 }); if (!await ruhe(.4)) return; if (!await geht('FAHRGAST', -1.55, .75, 1.2)) return; g.setz({ ...TRAEGT, lookX: -1, lookY: -.3 });
  },
  /* he obeys at once, and that is the trouble: he stands exactly over the hole, and the water does not stop */
  async steht(zack) { const g = f('FREMDER'); if (zack) { Da.eimerDa(false); eimer('vorn'); hin(g, P.loch[0], .62); return g.sofort({ ...TRAEGT, lookX: 0, lookY: -.5 }); } still(); if (!await geht('FAHRGAST', P.loch[0], .62, .5)) return; g.setz({ ...TRAEGT, lookX: 1, lookY: 0, lid: .02 }); const m = Q.eimer; if (!await lauf(3, p => { m.rotation.z = -.16 * p; })) return; fx.plopp?.(); lauf(4, p => { m.rotation.z = -.16 + .16 * p; }); await Da.schwapp(false); },
  /* somebody down there has asked. So he puts up his hand */
  async meldet(zack) { const g = f('FREMDER'); if (zack || Q.eimer) eimer('hand'); const o = { armL: -.22, foreL: .1, armR: 2.62, foreR: .42, lookX: .1, lookY: -1, lid: 0, browY: .16, nod: 0 }; if (!Q.finger) Q.finger = an(g.armR.userData.hand, card(.3, .5, k => k.kurve([[-.055, .03], [.055, .03], [.06, .36], [0, .42], [-.06, .36]], '#eab48c', { edge: .025 })), 0, .02, .02); Q.finger.rotation.z = Math.PI; Q.finger.position.y = .02; if (zack) return g.sofort(o); still(); if (!await hoert()) return; g.setz(o); await ruhe(.5); },
  /* squats down beside the hero, his fist well in front of him on the boards: three knocks, each with a puff of dust, in time with the sound that the script plays next */
  async klopft(zack) {
    const g = f('FREMDER'), steht = () => { halte(g, null); stell(g, { ...POSE(), y: 0, lean: 0, sq: 0, nod: 0, lookX: 1, lookY: 0, lid: .3 }, zack); hin(g, HOCKT[0], zack ? .4 : undefined); }; if (zack) return steht(); still(); if (!await hoert(.35)) return; if (!await geht('FAHRGAST', ...HOCKT, .35)) return;
    halte(g, { y: -.8, lean: -.1 }); g.setz({ armR: .62, foreR: .1, armL: -.4, foreL: .9, lookX: 1, lookY: -1, nod: -.1 }); if (!await ruhe(.5)) return; const q = Q, x = HOCKT[0] + 1.35, z = HOCKT[1] + .12;
    (async () => { for (let i = 0; i < 3; i++) { g.sofort({ armR: .5 }); Da.klopfstaub(x + (i - 1) * .16, z); await warte(.1); if (Q !== q) return; g.sofort({ armR: .78 }); await warte(.09); if (Q !== q) return; } g.sofort({ armR: .5 }); await warte(.45); if (Q !== q) return; steht(); g.setz(LAUNE.froh); lauf(4, p => { g.g.position.z = HOCKT[1] + (.4 - HOCKT[1]) * p; }); })();
  },
  /* in the armchair. While the heads look through the ceiling, his disappears instead */
  async sitzt(zack) {
    const g = f('FREMDER'); if (Q.koepfe) { if (zack) { g.g.visible = false; return; } still(); if (!await hoert(.3)) return; const y0 = g.P.y; if (!await lauf(5, p => g.sofort({ y: y0 - De.KOPF.tief * p * p }))) return; g.g.visible = false; g.sofort({ y: y0 }); wolke(g.P.x, 5.75, g.g.position.z + .1, 6, { hoch: .9, breit: 1.1, boden: 5.2, tief: .3 }); for (const n of ['KOWALKE', 'HELD', 'MUTTER']) f(n).setz({ ...LAUNE.stutzt, lookX: Math.sign(g.Z.x - f(n).Z.x), lookY: -.3 }); return; }
    const setz = () => { Da.besetzt(true); g.stiefel.visible = false; hin(g, P.sitz[0], P.sitz[2]); halte(g, { y: P.sitz[1] }, true); g.setz({ ...SCHEU, armL: -.5, foreL: .7, armR: .5, foreR: -.7, lookX: 1, lookY: 0, lid: .2 }); }; if (zack) return setz(); still(); if (!await hoert(.35)) return; if (!await geht('FAHRGAST', P.sitz[0] + .1, P.sitz[2], .8)) return; setz(); g.impuls({ sq: -.1 }); fx.pfumpf?.(.4);
  },
  /* behind the open umbrella: only the boots look out */
  async schirm(zack) {
    const g = f('FREMDER'), dahinter = () => { schirm(null); ueberArm(false); hin(g, P.schirm, .9); zeig(g, false); g.stiefel.visible = false; Q.hinter = true; R.quelle('FAHRGAST', () => B.punkt(P.schirm, 1.6, 1.3), { x: P.schirm, r: innerHeight * .1 }); }; if (zack) { dahinter(); g.sofort({ ...SCHEU, lookX: 1 }); return Da.schirmSteht(true, true); }
    still(); g.setz({ ...POSE(), lookX: 1, lookY: 0 }); if (!await ruhe(.25)) return; if (!await geht('FAHRGAST', P.schirm, .9, .8)) return; const auf = Da.schirmSteht(true, false); if (!await ruhe(.2)) return; dahinter(); g.setz(SCHEU); await auf;
  },
  /* first he looks round the edge, then he steps out, and the umbrella is folded */
  async vor(zack) {
    const g = f('FREMDER'); if (Q.koepfe) { const auf = () => { g.g.visible = true; g.sofort({ y: De.KOPF.y }); }; if (zack) return auf(); still(); if (!await hoert(.3)) return; g.sofort({ y: De.KOPF.y - De.KOPF.tief }); g.g.position.y = g.P.y; g.g.visible = true; if (!await lauf(6, p => g.sofort({ y: De.KOPF.y - De.KOPF.tief * (1 - weich(p)) }))) return; for (const n of ['KOWALKE', 'HELD', 'MUTTER']) f(n).setz({ ...LAUNE.neutral, lookX: Math.sign(g.Z.x - f(n).Z.x), lookY: 0 }); g.setz({ lookX: 0, lookY: -1 }); return; }
    const x = P.schirm + .25, fertig = () => { R.quelle('FAHRGAST'); Q.hinter = false; zeig(g, true); g.stiefel.visible = true; Da.schirmSteht(false, true); schirm('zu'); hin(g, x, .7); g.sofort({ ...POSE(), lean: 0, tilt: 0, lookX: -1, lookY: 0 }); }; if (zack) return fertig(); still();
    /* only the head comes round the edge, and looks */
    zeig(g, true); hin(g, P.schirm + .1, 1.0); g.sofort({ ...SCHEU, lean: 0, lookX: -1 }); if (!await lauf(7, p => g.sofort({ x: P.schirm + .1 + .8 * weich(p), lean: -.24 * weich(p), tilt: .16 * weich(p) }))) return; if (!await ruhe(.35)) return; g.setz({ lookX: 1 }); if (!await ruhe(.4)) return; g.setz({ lookX: -1 }); if (!await ruhe(.3)) return;
    /* then the umbrella is folded in front of him, and he straightens up */
    g.stiefel.visible = true; fx.papier(1); const zu = Da.schirmFaltet(), x0 = g.P.x; if (!await lauf(4, p => g.sofort({ x: x0 + (x - x0) * p, lean: -.24 * (1 - p), tilt: .16 * (1 - p) }))) return; await zu; if (Q.hinter) fertig(); await ruhe(.25);
  },
  /* "Links tropfe ich": he looks along his sleeve and lifts it, and while he answers a drop falls off it. aus: the arm goes down again */
  async tropft(zack, wie) {
    const g = f('FREMDER'), aus = { ...POSE(), nod: 0, lookY: 0 }, o = { armL: -1.35, foreL: .25, lookX: -1, lookY: -.3 }; if (wie === 'aus') { stell(g, aus, zack); if (!zack) await ruhe(.3); return; } if (zack) return g.sofort(o); still(); g.setz({ lookX: -1, lookY: -.6 }); if (!await ruhe(.45)) return; g.setz(o); if (!await ruhe(.35)) return;
    const x = g.P.x - 1.15, z = g.g.position.z + .2, s = f('SCHACHT'); if (da('SCHACHT')) s.setz({ lookX: Math.sign(x - s.P.x), lookY: -.8 }); /* three drops, one after the other, and they stay where they fall */
    const fall = async i => { await einTropfen(x, 1.75, .05, z); if (!da('FAHRGAST') || !dach()) return; Q.lache ??= an(B.szene(), Da.lache(), x, .02, z); Q.lache.scale.set(.45 + i * .28, .45 + i * .28, 1); }; fall(0); spaeter(.45, () => fall(1)); spaeter(.9, () => fall(2));
  },
  /* a small key, but it rings and glitters */
  async schluessel(zack) { const g = f('FREMDER'); if (!Q.schluessel) Q.schluessel = aufrecht(g, an(g.armL.userData.hand, Da.schluesselKarte(), 0, .02, .14), 'armL'); const o = { armL: -1.75, foreL: -.6, lookX: -.6, lookY: .3 } /* beside his head: the coat hangs over the other place */; if (zack) return g.sofort(o); still(); g.setz({ armL: -.15, foreL: 1.9, nod: -.08, lookY: -1 }); if (!await ruhe(.45)) return; g.setz({ ...o, nod: 0 }); if (!await ruhe(.25)) return; for (let i = 0; i < 3; i++) { Q.schluessel.glanz.visible = i % 2 === 0; g.impuls({ foreL: i % 2 ? .12 : -.12 }); fx.klack?.(.3 - i * .1); if (!await ruhe(.16)) return; } Q.schluessel.glanz.visible = false; },
  /* outside. He opens the umbrella by habit, holds out a hand, looks at it: dry. So he closes it again */
  async hand(zack) {
    const g = f('FREMDER'); if (zack) return; still(); if (!da('FAHRGAST')) { hin(g, STRASSE, GEHWEG); g.g.visible = true; reisefertig(); } g.setz(OFFEN); if (!await ruhe(.3)) return; schirm('offen'); g.setz(OFFEN); fx.schirm?.(); if (!await ruhe(.7)) return; ueberArm(false); g.setz({ armL: -1.35, foreL: -.35, lookX: -.9, lookY: .5, nod: .04 }); if (!await ruhe(.9)) return; g.setz({ armL: -.95, foreL: 1, lookX: -.5, lookY: -.7, nod: -.08 }); if (!await ruhe(.95)) return; g.setz({ ...SCHEU, ...MITSCHIRM, lookX: 0, lookY: 0, nod: 0 }); fx.papier(.8); if (!await ruhe(.25)) return; schirm('zu'); ueberArm(true); g.setz({ armL: -.3, foreL: 1.2 });
  },
  async winkt(zack) { const g = f('FREMDER'); if (zack) { g.g.visible = false; return; } still(); g.setz({ ...LAUNE.froh, lookX: .7, lookY: 0 }); const o = { armL: -2.5, foreL: -.2 }; ueberArm(false); g.setz(o); if (!await ruhe(.35)) return; for (let i = 0; i < 4; i++) { g.setz({ foreL: i % 2 ? .15 : -.5 }); if (!await ruhe(.2)) return; } g.setz({ ...SCHEU, ...MITSCHIRM, lookX: -1 }); ueberArm(true); const q = Q; geht('FAHRGAST', -9.5, GEHWEG, 3.2).then(ok => { if (ok && Q === q) g.g.visible = false; }); await ruhe(.7); }
};
const STRASSE = -4.3, GEHWEG = 1.9; // in front of the bench

/* ---------- the hero at the hole ---------- */
const knie = (da, hell = true) => { const h = f('HELD'); weg(Q.knie); Q.knie = null; if (da) Q.knie = an(h.g, card(2.2, .8, k => { k.kurve([[-.42, .04], [.62, .04], [.66, .3], [.3, .52], [-.36, .5], [-.5, .26]], '#2b3f6b'); k.kurve([[.56, .03], [.98, .05], [1, .3], [.84, .42], [.58, .32]], F.creme); k.line([[-.36, .3], [.5, .26]], '#1d2c4e', .03); }), .15, 0, -.05); if (Q.knie) Q.knie.boden = h; if (da || hell) Da.kniet(da); };
const beine = da => { const h = f('HELD'); weg(Q.beine); Q.beine = null; if (da) Q.beine = an(h.g, card(1.8, .8, k => { for (const s of [-1, 1]) { k.kurve([[s * .06, .1], [s * .5, .08], [s * .56, .4], [s * .1, .44]], '#2b3f6b'); k.kurve([[s * .16, .02], [s * .62, .02], [s * .68, .34], [s * .44, .52], [s * .2, .36]], F.creme); k.line([[s * .24, .1], [s * .56, .1]], '#b9a98a', .03); } }), 0, 0, .5); if (Q.beine) Q.beine.boden = h; };
const HOCKT = [-4.95, 1.5]; // where he squats to knock
const SITZT = -.4; // between the coat stand and the bucket: with the stand behind him he wears it on his head
const KOPFUNTEN = [[-3.15, -1.15, 1.1, 3.15, .8, 60], [-3.75, -2.3, 1.25, 2.75, .8, 90]]; // where his head is while he bends down, and his face
const KNIET = { y: -.62, lean: .5, armL: -.75, foreL: .35, armR: .1, foreR: -.5, lookX: -1, lookY: -1, tilt: .18 }, RUFT = { y: -.66, lean: .52, armL: -.34, foreL: 2.72, armR: .34, foreR: -2.72, lookX: -.6, lookY: -1, tilt: .1 };
/* he looks out past the hero's hair in the armchair, otherwise nobody would see his face */
const lugt = (an, zack) => { if (da('FAHRGAST')) stell(f('FREMDER'), { lean: an ? .34 : 0 }, zack); };
async function amloch(z, zack) {
  lugt(z === 'trichter', zack);
  const h = f('HELD'); if (z === 'auf') { const x = SITZT; R.quelle('HELD'); halte(h, null); knie(false, zack); if (zack) { hin(h, x, .5); return h.sofort({ y: 0, lean: 0, tilt: 0, ...R.ruheArm(h), armL: -.12, foreL: .12, lookX: -1, lookY: 0 }); } still(); h.setz({ y: 0, lean: 0, tilt: 0, ...R.ruheArm(h), armL: -.12, foreL: .12, lookX: -1, lookY: -.4 }); await ruhe(.35); await geht('HELD', x, .5, .35); Da.kniet(false); h.setz({ lookX: -1 }); return; }
  const o = z === 'trichter' ? RUFT : KNIET; knie(true); hin(h, -1.72, .75); halte(h, o, zack); if (z !== 'trichter' || zack) return; still(); h.setz({ lid: .2, browA: .2 }); await ruhe(.6); R.quelle('HELD', () => B.punkt(-2.5, 2.75, 1), { frei: () => KOPFUNTEN }); // his own strip hangs over his head, not over the hole
}
async function setzt(auf, zack) {
  const h = f('HELD'); if (auf) { halte(h, null); beine(false); const o = { y: 0, lean: 0, tilt: 0, ...R.ruheArm(h), armL: -.12, foreL: .12, lookY: 0 }; stell(h, o, zack); if (!zack) await ruhe(.35); return; }
  knie(false, zack); beine(true); if (zack) { hin(h, SITZT, .5); return halte(h, { y: -.72, armL: -.62, foreL: -.1, armR: .62, foreR: .1 }, true); } halte(h, null); h.setz({ ...LAUNE.schreck, y: .16, lean: 0, tilt: 0, lookX: -1, lookY: .2 }); h.sagMund('o'); if (!await ruhe(.12)) return; hin(h, SITZT, .5); halte(h, { y: -.72, armL: -.62, foreL: -.1, armR: .62, foreR: .1 }); h.impuls({ sq: -.14 }); fx.rums(); if (!await ruhe(.3)) return; Da.kniet(false); h.sagMund('zu');
}

/* ---------- the director on the shaky floor ---------- */
const helm = zack => { const s = f('SCHACHT'); if (!Q.helm) Q.helm = an(s.head, Da.helmKarte(), 0, 2.05, .2); s.scheitel = 5.85; Q.helm.scale.x = 1.02; if (!zack) s.impuls({ sq: -.03 }); };
async function stampft(zack) { if (zack) return; const s = f('SCHACHT'); still(); s.setz({ ...LAUNE.streng, lookY: -.4 }); Q.hoch = .3; s.setz({ armL: -1.2, foreL: .9, armR: 1.2, foreR: -.9 }); if (!await ruhe(.3)) return; Q.hoch = 0; s.sofort({ y: steht() }); s.impuls({ sq: -.08 }); s.setz({ armL: -.5, foreL: 1.5, armR: .3, foreR: -.6 }); Da.stampf(false); for (const n of ['KOWALKE', 'HELD', 'FAHRGAST']) if (da(n)) f(n).impuls({ sq: -.04 }); await ruhe(.45); }
const aufKissen = () => dach() && da('SCHACHT') && Math.abs(f('SCHACHT').Z.x - P.loch[0]) < .3, steht = () => Da.KISSENHOCH - (Q.knack > 1 ? Da.SENKE : 0);
async function knackt(zack) { Q.knack = Math.min(2, (Q.knack ?? 0) + 1); const p = Da.knack(Q.knack, zack); if (zack) return; still(); for (const n of ['KOWALKE', 'HELD', 'FAHRGAST']) if (da(n)) f(n).setz({ ...LAUNE.stutzt, lookX: -1, lookY: -1 }); if (Q.knack > 1) f('SCHACHT').impuls({ sq: -.05 }); await p; await ruhe(.35); }
/* A straight way down, arms up, and the helmet goes last. Nobody screams */
async function einsturz(zack) {
  const s = f('SCHACHT'); if (zack) { s.g.visible = false; Q.weg = true; return Da.einsturz(true); } still(); Q.weg = true; s.setz({ ...LAUNE.stutzt, lookX: 0, lookY: 0, armL: -2.7, foreL: -.1, armR: 2.7, foreR: .1 }); if (!await ruhe(.18)) return; const y0 = s.P.y, z0 = s.g.position.z, p = Da.einsturz(false); for (const n of ['KOWALKE', 'HELD', 'FAHRGAST']) f(n).setz({ ...LAUNE.stutzt, lookX: -1, lookY: -.2 });
  if (!await lauf(7, q => { s.sofort({ y: y0 - 6.2 * q * (.55 + .45 * q) }); s.g.position.z = z0; })) return; s.g.visible = false; s.sofort({ y: 0 }); await p; for (const n of ['KOWALKE', 'HELD', 'FAHRGAST']) f(n).setz({ lookY: -1 });
}
function klemmbrett(haken, zack) { const k = f('KOWALKE'); if (!Q.brett) { Q.brett = an(k.body, Da.klemmbrettKarte(false), -.28, .82, .62); k.mopp.visible = false; k.traegt = true; } const o = { armL: -.3, foreL: 1.05, armR: .45, foreR: -1.35 }; k.fest = { ...k.fest, armL: o.armL, foreL: o.foreL }; stell(k, o, zack); if (!haken) return; if (zack) { Q.brett.haken.visible = true; return; } still(); return (async () => { k.setz({ ...LAUNE.neutral, lookX: -.3, lookY: -1 }); if (!await ruhe(.35)) return; fx.kritzel(); for (const [a, b] of [[.6, -1.5], [.42, -1.62], [.72, -1.3]]) { k.setz({ armR: a, foreR: b }); if (!await ruhe(.12)) return; } Q.brett.haken.visible = true; fx.papier(.4); k.setz(o); if (await ruhe(.4)) k.setz({ lookY: 0 }); })(); }

/* ---------- four heads in the ceiling ---------- */
const KOEPFE = ['FAHRGAST', 'KOWALKE', 'HELD', 'MUTTER'];
/* they speak from above, their strips hang below the hole; when they are gone, out of the empty hole */
const vonOben = () => { for (const n of KOEPFE) R.quelle(n, () => da(n) ? B.schirm(n, f(n).headY + .3) : De.deckePunkt(), { x: da(n) ? f(n).Z.x : 0, unten: true, r: innerHeight * .05, blick: 1 }); };
const kopfHin = (n, x) => { const a = f(n), K = De.KOPF; if (!alt.has(a)) alt.set(a, a.g.scale.clone()); a.g.scale.copy(alt.get(a)).multiplyScalar(K.s); a.g.scale.z = alt.get(a).z * .8; hin(a, x, K.z); De.maske(a.name, true); a.fest = { ...a.fest, y: K.y[n] ?? K.y }; a.sofort({ y: a.fest.y, lean: 0 }); a.g.position.y = a.P.y; a.g.visible = true; };
async function koepfe(z, zack) {
  const K = De.KOPF; vonOben(); if (z === 'an') { Q.koepfe = true; const g = f('FREMDER'); g.gast = true; g.frisch(); /* he comes in here without an entrance of his own */ if (zack) { for (const n of KOEPFE) { kopfHin(n, K.da[n]); f(n).sofort({ lookX: 0, lookY: -1 }); } return; } still(); for (const n of KOEPFE) { kopfHin(n, K.weg[n]); f(n).setz({ ...LAUNE.neutral, lookX: Math.sign(K.da[n] - K.weg[n]), lookY: 0 }); } if (!await lauf(9, p => { for (const n of KOEPFE) f(n).sofort({ x: K.weg[n] + (K.da[n] - K.weg[n]) * weich(p) }); })) return; for (const n of KOEPFE) f(n).setz({ lookX: 0, lookY: -1 }); return; }
  const fort = () => { for (const n of KOEPFE) { const a = f(n); a.g.visible = false; De.maske(a.name, false); if (a.fest) delete a.fest.y; a.g.scale.copy(alt.get(a) ?? a.g.scale); a.sofort({ y: 0 }); } Q.koepfe = false; vonOben(); }; if (zack) return fort(); still();
  /* they look at each other: left, right. Then they step aside, two to each side, as one does when somebody wants to pass */
  for (const s of [-1, 1]) { KOEPFE.forEach((n, i) => f(n).setz({ ...LAUNE.neutral, lid: 0, lookY: 0, lookX: (i % 2 ? -1 : 1) * s, tilt: (i % 2 ? .05 : -.05) * s })); if (!await ruhe(.45)) return; } for (const n of KOEPFE) f(n).setz({ lookX: Math.sign(K.weg[n] - K.da[n]), tilt: 0 });
  if (await lauf(9, p => { for (const n of KOEPFE) f(n).sofort({ x: K.da[n] + (K.weg[n] - K.da[n]) * weich(p) }); })) fort();
}
/* on the pillow on her own desk, legs dangling, or in front of it again */
function schacht(z, zack) { const s = f('SCHACHT'), sitzt = z === 'sitzt'; if (sitzt) { hin(s, De.SITZ.x, De.SITZ.z); halte(s, { y: De.SITZ.y }, true); s.setz({ lookX: 1 }); De.kissenTisch(true); R.quelle('SCHACHT', () => B.schirm('SCHACHT', s.headY + .6), { x: De.SITZ.x, r: innerHeight * .1 }); /* the usual place of a strip is where the four heads are */ return; } R.quelle('SCHACHT'); halte(s, null); hin(s, -2.85, .5); s.sofort({ y: 0, armL: -.5, foreL: 1.5, armR: .3, foreR: -.6 }); De.kissenTisch(false); if (!zack) fx.stapf?.(.5); }
/* Kowalke has the third label in his hand and looks for something it belongs to. He finds it, walks round behind the hero, and there is a clap. Nobody looks */
async function dritte(zack) {
  const k = f('KOWALKE'), h = f('HELD'), leer = { armL: -.25, foreL: .2, armR: .7, foreR: .9 }; if (zack) return stell(k, { armL: -.25, foreL: .2, armR: .25, foreR: .2, lookX: -1 }, true); still(); const m = an(k.body, De.etikettKarte(De.TEXT.dritte), 0, 1.05, .66), x0 = k.P.x, z0 = k.g.position.z;
  k.setz({ ...LAUNE.neutral, armL: -.3, foreL: 1.05, armR: .3, foreR: -1.05, lookX: 0, lookY: -1 }); if (!await geht('KOWALKE', x0 + .1, 1, .45)) return; k.setz({ lookX: 0, lookY: -1 }); if (!await ruhe(.6)) return; // one step to the front: the label has to be seen
  for (const [x, y, s] of [[-1, -.5, .42], [-.9, 1, .42], [.5, 1, .42]]) { k.setz({ lookX: x, lookY: y, tilt: -x * .06 }); if (!await ruhe(s)) return; } k.setz({ lookX: 1, lookY: -.3, tilt: -.05 }); if (!await ruhe(.18)) return; k.setz({ browY: .26, lid: .02 }); if (!await ruhe(.55)) return;
  const da = h.P.x + .12; if (!await geht('KOWALKE', da, -.75, .85)) return; if (!await ruhe(.3)) return; fx.batsch(); weg(m); const z = h.g.position.z; h.g.position.z = z + .12; h.impuls({ lean: -.09, sq: -.05, nod: .07 }); h.setz({ ...LAUNE.stutzt, lookX: 1, lookY: .1 }); if (!await ruhe(.4)) return; h.g.position.z = z; k.setz(leer); if (!await geht('KOWALKE', x0, z0, .85)) return; h.setz({ ...LAUNE.neutral, lookX: -1 }); k.setz({ armR: 1.25, foreR: .5, ...LAUNE.neutral, lookX: 0, lookY: -.2 }); if (await ruhe(.45)) k.setz({ armR: .25, foreR: .2 });
}

/* ---------- mother, doors, the way home ---------- */
/* she goes through a door in the back wall and is flat as paper behind it, like somebody in the lift */
async function durch(n, x, z, dauer) { const a = f(n), s = a.g.scale.clone(), z0 = a.g.position.z, x0 = a.P.x; if (!alt.has(a)) alt.set(a, s); a.setz({ lookX: Math.sign(x - x0) }); return lauf(Math.round(dauer * 12), (p, i) => { const q = Math.max(0, p * 1.8 - .8); a.sofort({ x: x0 + (x - x0) * Math.min(1, weich(p) * 1.1), y: Math.abs(Math.sin(i * 1.1)) * .06, lean: Math.sin(i * 1.1) * .03 }); a.g.position.z = z0 + (z - z0) * weich(p); a.g.scale.z = s.z * (1 - .84 * q); }); }
const entplatte = n => { const a = f(n); if (alt.has(a)) { a.g.scale.copy(alt.get(a)); alt.delete(a); } a.sofort({ y: 0, lean: 0 }); };
async function muttergeht(drin, zack) { if (zack && Q.brotR) { Q.brotR = null; brot(true); f('FREMDER').sofort({ ...POSE(), armL: -.35, foreL: 1.5, lookX: 0, lookY: 0 }); } if (drin || zack) { f('MUTTER').g.visible = false; Da.tuer(false, true); return Da.riegel(true, true); } f('FREMDER').setz({ armL: -.5, foreL: .9 }); /* his arm is no longer in her way */ still(); const auf = Da.tuer(true, false); if (!await ruhe(.2)) return; if (!await durch('MUTTER', P.tuer, P.tuerZ, 1)) return; await auf; f('MUTTER').setz({ lookX: 0 }); if (!await ruhe(.15)) return; await Da.tuer(false, false); f('MUTTER').g.visible = false; entplatte('MUTTER'); if (da('FAHRGAST')) { if (Q.brotR) { Q.brotR = null; brot(true); } f('FREMDER').setz({ ...POSE(), armL: -.35, foreL: 1.5, lookX: 0, lookY: 0 }); } }
const haus = { fenster: () => Dh.fensterPunkt() };
const teller = da => { const h = f('HELD'); weg(Q.teller); Q.teller = null; if (h.beide && !h.beide.parent) h.beide = null; if (da) { Q.teller = an(h.body, Da.tellerKarte(), .1, 1.16, .62); h.beide = Q.teller; } };
const HAELT = { armL: -.25, foreL: 1.2, armR: .25, foreR: -1.2 };
async function daheim(z, zack) {
  const h = f('HELD'), m = f('MUTTER'), X = Dh.TUER.x, hz = Dh.TUER.drin; if (z === 'an') return Dh.daheim('an', zack);
  if (z === 'hinein') { const fort = () => { for (const a of [h, m]) a.g.visible = false; entplatte('HELD'); entplatte('MUTTER'); }; if (zack) return fort(); still(); await Dh.daheim('offen', false); const eins = durch('HELD', X, hz, 1.1).then(ok => { if (ok) h.g.visible = false; }); if (!await ruhe(.45)) return; m.setz({ ...LAUNE.muede }); if (!await durch('MUTTER', X, hz + .06, 1.25)) return; await eins; return fort(); }
  if (z === 'brot') { const rein = () => { for (const [n, x, zz] of [['HELD', X + .55, hz + .08], ['MUTTER', X - .5, hz]]) { const a = f(n); if (!alt.has(a)) alt.set(a, a.g.scale.clone()); a.g.scale.z = alt.get(a).z * .16; hin(a, x, zz); a.sofort({ y: 0 }); a.g.position.y = 0; a.g.visible = true; } h.setz({ ...LAUNE.stutzt, lookX: -1, lookY: 0 }); m.setz({ ...LAUNE.muede, lookX: -1 }); }; R.quelle('HELD'); R.quelle('MUTTER'); if (zack) { Dh.daheim('auf', true); rein(); m.g.visible = false; return h.sofort({ lookX: 0, lookY: -1 }); }
    still(); rein(); await Dh.daheim('auf', false); if (!await ruhe(.7)) return; for (const x of [1, 0]) { h.setz({ lookX: x }); m.setz({ lookX: x }); if (!await ruhe(.45)) return; } h.setz({ lookY: -1, nod: -.08 }); m.setz({ lookY: -1 }); if (!await ruhe(1)) return; m.sagMund('o'); m.setz({ lid: 1, nod: .08, tilt: .1 }); if (!await ruhe(.8)) return; m.sagMund('zu'); m.setz({ nod: 0, lid: .7 }); const x0 = m.P.x; if (await lauf(9, p => m.sofort({ x: x0 - 2.3 * weich(p) }))) m.g.visible = false; return; }
  if (z === 'nimmt') { const hat = () => { Dh.daheim('tellerweg', true); teller(true); entplatte('HELD'); hin(h, X, .45); h.sofort({ ...HAELT, nod: 0, sq: 0, lean: 0, lookX: 0 }); }; if (zack) return hat(); still(); entplatte('HELD'); if (!await geht('HELD', X, .45, .6)) return; h.setz({ armL: -.1, foreL: .4, armR: .1, foreR: -.4, nod: -.35, sq: -.2, lean: .05, lookX: 0, lookY: -1 }); if (!await ruhe(.6)) return; hat(); h.sofort({ sq: -.16, nod: -.3 }); h.setz({ sq: 0, nod: 0, lookY: -.6 }); fx.klack?.(.2); if (!await ruhe(.9)) return; h.setz({ lookY: 0, lid: .05, browY: .1 }); await ruhe(.45); return; }
  return Dh.daheim(z, zack);
}

/* ---------- everybody freezes, wherever he is ---------- */
const EIS = { FREMDER: { armL: -1.1, foreL: .7, armR: 1.1, foreR: -.7, lid: 0, browY: .1, lookX: .8, lookY: -.6 }, KOWALKE: { armR: 1.9, foreR: .5, armL: -.9, foreL: .9, lean: .1, lid: 0, browY: .2, lookX: -1, lookY: -.5 }, HELD: { lid: -.1, browY: .3 } };
async function starr(da, zack) {
  const L = Object.keys(EIS).filter(n => f(n).g.visible); if (!da) { for (const n of L) { const a = f(n); if (!a.eis8) continue; a.eis = a.eis8 = false; a.setz({ ...LAUNE.neutral, ...a.vorEis }); if (a === f('FREMDER')) a.schuh[1].position.y = 0; } return; }
  for (const n of L) { const a = f(n); a.vorEis = { armL: a.Z.armL, foreL: a.Z.foreL, armR: a.Z.armR, foreR: a.Z.foreR }; stell(a, EIS[n], zack); if (a === f('FREMDER')) a.schuh[1].position.y = .3; } if (!zack && !await ruhe(.42)) return; for (const n of L) { const a = f(n); a.sofort({ ...a.Z }); a.sagMund('zu'); a.tick(0); a.eis = a.eis8 = true; } if (!zack) einTropfen(P.eimer[0], 4.6, P.eimer[1] + .1, .8);
}

/* ---------- twelve times a second ---------- */
B.schritte.add(n => {
  for (const m of koerper) { m.aufrecht?.(); if (m.boden) m.position.y = -m.boden.g.position.y / m.boden.g.scale.y; } if (Q.schirmArt === 'offen' && dach() && n % 31 === 0) { const g = f('FREMDER'); einTropfen(g.P.x + .4, 5.6, g.g.position.z + .1, 4.6); }
  if (!dach()) return; const s = f('SCHACHT'), g = f('FREMDER'); if (aufKissen() && !Q.weg) s.Z.y = Math.abs(s.P.x - P.loch[0]) < .5 ? steht() + (Q.hoch ?? 0) : 0;
  const m = f('MUTTER'); Da.riegelWackelt(m.redet && !m.g.visible); if (Q.hinter && g.redet && !Q.wippt) { Q.wippt = true; Da.schirmWippt(false); } if (!g.redet) Q.wippt = false;
});
/* called after every entrance, also while a scene is being rebuilt */
export function nachAuf8(n) { if (dach() && !Q.da) { Q.da = true; Da.eimerDa(true); } /* the movable things of the attic are there from the first moment */ if (KOEPFE.includes(n) && B.ortIst() === 'buero') R.quelle(n); /* down here he speaks from his own head again */ if (n === 'FAHRGAST') { if (!dach()) reisefertig(); else f('FREMDER').sofort(POSE()); } if (n === 'KOWALKE' && Q.brett) { Q.brett.visible = false; f('KOWALKE').fest = null; f('KOWALKE').traegt = false; } }

/* ---------- shots ---------- */
const ZIEL = { strasse: [STRASSE + .1, 2.7, 11.4, STRASSE + .1, 2.55, 0], tuerweit: [.5, 3, 14.4, .5, 3.05, 0] }; // tuerweit: a little further to the right than in the other episodes, four people need the room inside
export const SCHUSS8 = { ...ZIEL, ...Da.SCHUSS_A, ...De.SCHUSS_A, ...Dh.SCHUSS_A };
export function einstellung8(name, sofort) {
  const blick = name === 'blick'; if (['blick', 'ruecken', 'stockwerk', 'kopf8', 'decke', 'strasse'].includes(name) && !sofort) R.stille(); if (blick !== !!Q.blick) { Q.blick = blick; for (const n of ['HELD', 'KOWALKE']) R.quelle(n, blick ? () => [innerWidth * (n === 'HELD' ? .72 : .2), innerHeight * 1.02] : null, { r: 0, hinten: true }); } // whoever looks down with us speaks from behind the camera
  if (name === 'ruecken' && !Q.ruecken) { Q.ruecken = Dh.rueckenKarte(); Q.ruecken.scale.setScalar(1.08); an(B.szene(), Q.ruecken, Dh.TUER.x, 0, .5); f('HELD').g.visible = false; if (!sofort) spaeter(1.1, () => fx.grille?.(3)); } return SCHUSS8[name] ?? name;
}

/* Suspicion is full while everybody looks down through the hole: the duck flies through the attic, so back up there first. Returns what leads down again */
export function blickWeg() { if (!Q.blick) return null; const geh = n => B.schuss(einstellung8(n)); geh('dach'); const q = Q; return () => { if (Q === q) { R.stille(true); geh('blick'); } }; }

/* ---------- the front door ---------- */
const HALB = 1.12, WEIT = .1, DRAUSSEN = [-3.15, -.55], AMGRIFF = { armR: 1.3, foreR: .22 };
/* halb: the wing towards the street is ajar. auf: the hero goes out first, takes it by its edge, pulls it open and holds it. los: he lets go, and it swings back */
async function haustuer(z, zack) {
  const t = B.st.ort().fluegel, h = f('HELD'); if (!t) return; if (z === 'halb') { t.rotation.y = HALB; return; }
  if (z === 'auf') { if (zack) { t.rotation.y = WEIT; hin(h, ...DRAUSSEN); return halte(h, AMGRIFF, true); } still(); h.setz({ ...LAUNE.neutral }); if (!await geht('HELD', -2.5, ...DRAUSSEN.slice(1), 1.25)) return; h.setz({ lookX: 1, lookY: -.1 }); halte(h, { armR: .95, foreR: .55 }); if (!await ruhe(.4)) return; fx.knarz(-.4); if (!await lauf(10, p => { const e = weich(p); t.rotation.y = HALB + (WEIT - HALB) * e; h.sofort({ x: -2.5 + (DRAUSSEN[0] + 2.5) * e }); h.fest = null; h.sofort({ armR: .95 + (AMGRIFF.armR - .95) * e, foreR: .55 + (AMGRIFF.foreR - .55) * e }); })) return; halte(h, AMGRIFF); await ruhe(.3); return; }
  halte(h, null); stell(h, { ...R.ruheArm(h) }, zack); if (zack) { t.rotation.y = HALB; return; } const swing = [.35, .8, 1.25, 1.3, 1.12, 1.05, HALB]; lauf(swing.length, (p, i) => { t.rotation.y = swing[i - 1]; }).then(ok => { if (ok) fx.klack?.(-.3); }); await ruhe(.3);
}
/* everybody waits for something: a look to the left, one to the right. zack: nothing stays */
async function umschau(zack) { if (zack) return; still(); const L = ['HELD', 'KOWALKE', 'MUTTER', 'FAHRGAST'].filter(da); for (const s of [-1, 1, 0]) { for (const n of L) f(n).setz({ ...LAUNE.neutral, lid: .04, lookX: s, tilt: s * -.05 }); if (!await ruhe(s ? .65 : .3)) return; } }

export const befehle8 = {
  tuer: (a, zack) => haustuer(a[0], zack),
  umschau: (a, zack) => umschau(zack),
  /* somebody keeps looking up to the hole, also while he speaks. aus: no longer */
  hoch: (a, zack) => { const s = f(a[0]), { lookX, lookY, ...rest } = s.fest ?? {}; s.fest = a[1] === 'aus' ? rest : { ...rest, lookX: -.35, lookY: 1 }; stell(s, a[1] === 'aus' ? { lookY: 0 } : s.fest, zack); },
  fahrgast: (a, zack) => GAST[a[0]](zack, a[1]),
  /* sounds above the ceiling: first the sound, then only the director looks up, then both men study the floor */
  async ton(a) { fx[a[0]]?.(); if (B.ortIst() !== 'buero' || Q.koepfe || !['rums', 'schritte', 'klopf', 'spuelung', 'knarz'].includes(a[0])) return; if (!await ruhe(.35)) return; f('SCHACHT').setz({ lookX: 0, lookY: 1, browY: .15 }); if (!await ruhe(.4)) return; for (const n of ['KOWALKE', 'HELD']) if (da(n)) f(n).setz({ lookX: 0, lookY: -1 }); },
  stimme(a) {
    const [n, wo] = a; if (wo === 'loch' || wo === 'dumpf') { R.quelle(n, Da.lochPunkt, { x: P.loch[0], blick: -.8, r: innerHeight * .02, nah: true, dumpf: wo === 'dumpf', frei: () => { const g = f('FREMDER'), a = g.P.x; return !dach() ? [] : Q.knie ? KOPFUNTEN : Q.eimer ? [[a - .6, a + .6, .45, 1.6, g.g.position.z + .5, 9]] : []; } }); klangfarbe(n, wo === 'dumpf' ? { tief: 900 } : null); } else if (wo === 'tuer') R.quelle(n, Da.tuerPunkt, { x: P.tuer, r: innerHeight * .04 }); else if (wo === 'haus') R.quelle(n, haus.fenster, { x: 0, r: innerHeight * .03 });
  },
  leise: a => R.leise(a[0] === 'an'),
  amloch: (a, zack) => amloch(a[0], zack),
  setzt: (a, zack) => setzt(a[1] === 'auf', zack),
  muttergeht: (a, zack) => muttergeht(a[0] === 'drin', zack),
  riegel: (a, zack) => Da.riegel(true, zack), // she has locked the door behind her
  unten: (a, zack) => Da.blick(a[0], zack),
  decke: (a, zack) => { if (a[0] === 'auge' || a[0] === 'knarrt') return zack ? undefined : De[a[0]](); if (a[0] === 'zu' || a[0] === '3') still(zack); const p = De.decke(a[0], zack); if (a[0] === '3' && !zack) for (const n of ['SCHACHT', 'KOWALKE', 'HELD']) f(n).setz({ ...LAUNE.stutzt, lookX: 0, lookY: 1 }); return p; },
  koepfe: (a, zack) => koepfe(a[0], zack),
  helm: (a, zack) => helm(zack),
  klemmbrett: (a, zack) => klemmbrett(a[0] === 'haken', zack),
  stampft: (a, zack) => stampft(zack),
  knack: (a, zack) => knackt(zack),
  einsturz: (a, zack) => einsturz(zack),
  schacht: (a, zack) => schacht(a[0], zack),
  eimer: (a, zack, regie) => a[0] ? regie.eimer(a) : De.eimerTisch(zack),
  etikett: (a, zack) => { if (a[0] === 'dritte') return dritte(zack); still(zack); return De.etikett(a[0], zack); },
  daheim: (a, zack) => daheim(a[0], zack),
  zeiger: (a, zack) => A.zeiger(a[0], zack),
  starr: (a, zack) => { still(zack); return starr(a[0] === 'an', zack); },
  /* held: the hero holds the plate. weg: the passenger takes the bread, politely, and the empty plate goes back */
  async teller(a, zack) {
    const h = f('HELD'), g = f('FREMDER'); if (a[0] === 'held') { teller(true); return stell(h, HAELT, zack); } const hat = () => { teller(false); h.beide = null; brot(true); }; if (zack) { hat(); h.sofort({ ...R.ruheArm(h), armL: -.12, foreL: .12 }); return g.sofort({ ...POSE(), armL: -.35, foreL: 1.5 }); }
    still(); h.setz({ armL: -.75, foreL: 1.1, armR: .1, foreR: -1.5, lookX: -1 }); if (!await hoert(.3)) return; g.setz({ armL: .35, foreL: 1.25, lookX: 1, lookY: -.3 }); if (!await ruhe(.45)) return; hat(); fx.papier(.6); g.setz({ armL: -.35, foreL: 1.5, lookY: 0 }); const k = f('KOWALKE'), m = Q.leer = an(h.body, Da.tellerKarte(false), .1, 1.16, .62); if (!await ruhe(.35)) return; weg(m); h.setz({ ...R.ruheArm(h), armL: -.12, foreL: .12 }); fx.klack?.(.3); k.impuls({ sq: -.03 });
  },
  /* lehne: she puts it on the back of the armchair. loch: he takes it from there and lays it on the hole like a lid. darunter: the director has it. arm: as in the episodes before */
  async kissen(a, zack, regie) {
    const z = a[0]; if (z === 'darunter') return De.kissenTisch(true); if (z !== 'lehne' && z !== 'loch') return regie.kissen(a); if (z === 'lehne') { const m = f('MUTTER'), ab = () => { D.kissen('weg'); if (m.g.visible) stell(m, { armL: -.38, foreL: .5 }, zack); }; if (zack) { ab(); return Da.kissen('lehne', true); } still(); m.setz({ armL: -1.1, foreL: .3, lookX: -1 }); if (!await ruhe(.35)) return; ab(); return Da.kissen('lehne', false); }
    if (zack) { const g = f('FREMDER'); if (da('FAHRGAST') && g.fest) { Da.besetzt(false); g.stiefel.visible = true; halte(g, null); g.sofort({ y: 0, ...POSE() }); hin(g, -3.35, .7); } return Da.kissen('loch', true); }
    const g = f('FREMDER'); still(); if (!await hoert()) return; Da.besetzt(false); g.stiefel.visible = true; halte(g, null); g.sofort({ y: 0 }); g.g.position.z = -.1; g.setz({ armR: 1.3, foreR: .9, lookX: 1, lookY: .3 }); if (!await ruhe(.35)) return; Da.kissen('weg'); const m = Q.traegt = an(g.body, D.kissenKarte(), 0, .75, .6); m.scale.set(1.2, .9, 1); g.setz(TRAEGT); fx.papier(.5); if (!await geht('FAHRGAST', -3.35, .7, .7)) return; g.setz({ nod: -.25, lean: -.16, sq: -.12, lookX: .6, lookY: -1 }); if (!await ruhe(.4)) return; weg(m); await Da.kissen('loch', false); if (!await ruhe(.25)) return; g.setz({ ...POSE(), nod: 0, lean: 0, sq: 0, lookX: 1, lookY: 0 });
  },
  /* the director comes out of the lift; everybody else slides in from the wing */
  async auf(a, zack, regie) {
    const n = a[0], g = regie.auf(a); if (zack || a[2] === 'sofort' || !dach() || n !== 'SCHACHT') return g; const tief = g.g.position.z; g.g.visible = false; await Da.lift(true, false); hin(g, P.lift, -2.1); alt.set(g, g.g.scale.clone()); g.g.scale.z = alt.get(g).z * .16; g.g.visible = true; if (!await ruhe(.45)) return; const s = alt.get(g).z; if (!await lauf(8, (p, i) => { hin(g, P.lift + (+a[1] - P.lift) * p, -2.1 + (tief + 2.1) * weich(p)); g.g.scale.z = s * Math.min(1, .16 + p * 1.4); g.sofort({ y: Math.abs(Math.sin(i * 1.1)) * .06 }); })) return; entplatte(n); g.setz({ lookX: -1 }); await Da.lift(false, false);
  },
  /* he walks, at his own pace, and in the street he stops */
  async ab(a, zack, regie) {
    if (!zack && B.ortIst() === 'eingang' && ['HELD', 'MUTTER'].includes(a[0])) { const m = f(a[0]), q = Q; geht(a[0], -8.2, m.g.position.z, a[0] === 'MUTTER' ? 2.2 : 1.4).then(ok => { if (ok && Q === q) m.g.visible = false; }); await ruhe(a[0] === 'MUTTER' ? 1.25 : .2); return; } // through the door which he holds open for her
    if (a[0] !== 'FAHRGAST' || zack) return regie.ab(a); const g = f('FREMDER'); if (B.ortIst() === 'eingang') { g.setz(POSE()); await geht('FAHRGAST', STRASSE, GEHWEG, 2); return; } const q = Q; geht('FAHRGAST', B.ortIst() === 'buero' ? 9.5 : -9, g.g.position.z, 1.2).then(ok => { if (ok && Q === q) g.g.visible = false; }); await ruhe(.8); },
  async rueck(a, zack, regie) { const n = a[0], zz = a.find(q => q.startsWith('z=')), z = zz ? +zz.slice(2) : undefined; if (zack) { hin(f(n), +a[1], n === 'SCHACHT' && dach() ? P.loch[1] : z); if (n === 'SCHACHT' && aufKissen()) f(n).sofort({ y: steht() }); return; } if (n === 'FAHRGAST') { const g = f(n); if (!await geht(n, +a[1], z ?? g.g.position.z, Math.max(.5, Math.abs(+a[1] - g.P.x) / (z === undefined ? 3.2 : 4.2)))) return; if (a.includes('fuss')) { g.schuh[1].position.y = .34; g.schuh[1].rotation.z = -.14; g.setz({ lean: -.05, lid: .02 }); } return; } /* fuss: he stops with one boot in the air */ if (n === 'SCHACHT' && dach()) { still(); f(n).setz({ ...LAUNE.prueft, lookX: -1 }); const da = await Da.vorbei(() => geht(n, +a[1], P.loch[1], 1.9)); if (da) f(n).sofort({ y: aufKissen() ? steht() : 0 }); return; } return regie.rueck(a); }
};
/* the state in short, for the test that resumes at every line */
export const zustand8 = () => { const g = f('FREMDER'), an = m => +!!m?.visible, z = m => m ? m.zustand?.() ?? {} : {}, schuhe = g => g.schuh.map(s => s.position.x.toFixed(2)).join(), wo = n => da(n) ? `${n[0]}${f(n).Z.x.toFixed(1)}/${f(n).Z.y.toFixed(1)}/${f(n).g.position.z.toFixed(1)}` : ''; return JSON.stringify({ dach: dach() ? z(Da) : 0, decke: B.ortIst() === 'buero' ? { ...z(De), sag: 0 } : 0 /* how far it sags is on its way for two seconds; `decke` tells the state */, haus: B.ortIst() === 'eingang' ? { ...z(Dh), fluegel: B.st.ort().fluegel.rotation.y.toFixed(1) } : 0, wer: ['HELD', 'KOWALKE', 'SCHACHT', 'MUTTER', 'FAHRGAST'].map(wo).join(' '), gast: da('FAHRGAST') ? [Q.schirmArt ?? '', an(Q.brot), an(Q.eimer), an(Q.ueber), +!!Q.hinter, schuhe(g)].join('/') : '', helm: +!!Q.helm, brett: an(Q.brett) + '/' + an(Q.brett?.haken), teller: an(Q.teller), koepfe: +!!Q.koepfe }); };
