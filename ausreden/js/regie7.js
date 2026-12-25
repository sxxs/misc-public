// Episode 7: the stage commands of the script, put together from schwarm.js (birds), aufzug.js (lift, front door, photo), fremder.js (the stranger) and what episode 6 already has.
// Each gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js. A command that is missing here is the one of folge.js.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import * as R from './regie.js';
import * as D from './druckfehler.js';
import * as G from './gleich.js';
import * as V from './voegel.js';
import * as S from './schwarm.js';
import * as A from './aufzug.js';
import * as Fl from './flaechen.js';
import { SCHEU, MANTEL, MANTEL2, feder, stiefel } from './fremder.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import { LAUNE } from './figuren.js';
import { stand } from './schreiben.js';

const TAKT = 1 / 12, f = n => B.fig[n]; let H = null, Q = {}, koerper = [];
const buehne = () => (H ??= gruppe(B.szene())), an = (p, m, x, y, z) => { put(p, m, x, y, z); koerper.push(m); return m; };
B.raeumer.add(() => { if (H) { H.removeFromParent(); dispose(H); H = null; } for (const m of koerper) { m.removeFromParent(); dispose(m); } koerper = []; const w = f('HELD'); if (w && w.mund !== 'zu') w.sagMund('zu'); Q = {}; });
const lauf = async (n, g) => { const alt = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== alt) return false; } return true; }, still = zack => { if (!zack) R.stille(); };

/* ---------- small things ---------- */
const notizKarte = () => card(1.9, 1, k => { k.cut([[-.86, .06], [.86, .08], [.84, .9], [-.85, .88]], '#fffdf6', { edge: .035 }); k.text('Familie', -.74, .5, .3, '#24408e', 'Atkinson', 'left'); k.text('(bitte alle hier rein)', -.74, .24, .15, '#24408e', 'Atkinson', 'left'); k.dot(0, .82, .04, F.rot); }, { glow: '#ffffff', glowI: .25 });
const brot = (k, y) => { k.ell(0, y, .5, .13, '#e9f0f2', { edge: .03 }); k.ell(0, y + .02, .34, .07, '#c4d2d6', { edge: 0 }); k.kurve([[-.3, y + .03], [.3, y + .03], [.34, y + .2], [0, y + .32], [-.34, y + .2]], '#b5722c', { edge: .025 }); k.line([[-.26, y + .14], [.26, y + .14]], F.gelb, .05); k.line([[-.24, y + .09], [.25, y + .08]], '#5f9a45', .035); };
/* a plate with a sandwich, held in front of the body. wer: HELD or KOWALKE, zahl: how many on top of one another */
const HAELT = { armL: -.25, foreL: 1.2, armR: .25, foreR: -1.2 };
function teller(wer, zahl, zack) {
  for (const n of ['KOWALKE', 'HELD']) if (Q['teller' + n]) { Q['teller' + n].visible = false; Q['teller' + n] = null; } if (!zahl) return; const a = f(wer), k = wer === 'KOWALKE'; Q['teller' + wer] = an(a.body, card(1.4, 1.2, q => { for (let i = 0; i < zahl; i++) brot(q, .16 + i * .42); }), k ? 0 : .1, k ? 1.28 : 1.16, .62); a.beide = Q['teller' + wer];
  a[zack ? 'sofort' : 'setz'](k ? { armL: -.35, foreL: 1.35, armR: .35, foreR: -1.35 } : HAELT); if (!zack) { fx.klack(.2); a.impuls({ sq: -.04 }); }
}
/* wet prints of rubber boots, from the right edge to the pillar with the question mark */
const sohle = () => { const m = new T.Mesh(new T.PlaneGeometry(1.05, 1.15), new T.MeshStandardMaterial({ map: Q.sohle ??= card(.95, .5, k => { k.kurve([[-.42, .1], [-.05, .12], [.3, .05], [.45, .25], [.3, .45], [-.05, .38], [-.42, .4]], '#8fd0ea', { edge: 0, shade: 0 }); for (let x = -.3; x < .36; x += .13) k.line([[x, .14], [x + .02, .36]], 'rgba(40,90,130,.55)', .035); }, { cast: false }).material.map, transparent: true, opacity: .9, roughness: .15, depthWrite: false, emissive: '#8fd0ea', emissiveIntensity: .25 })); m.rotation.x = -Math.PI / 2; return m; };
const SPUR = Array.from({ length: 11 }, (_, i) => [6.9 - i * .86, 1.75 + (i % 2 ? .42 : -.42) - i * .02]);
async function spuren(zack) { Q.spur = SPUR.map(([x, z], i) => { const m = put(buehne(), sohle(), x, .02, z); m.rotation.z = Math.PI; m.visible = zack; return m; }); if (zack) return; for (const m of Q.spur) { m.visible = true; fx.stapf(.4); m.scale.setScalar(1.15); await warte(.13); m.scale.setScalar(1); } }
/* Kowalke wipes, as if he always did at this hour. Only the last three are left */
async function wischt(zack) {
  teller('KOWALKE', 0); const k = f('KOWALKE'), L = (Q.spur ?? []).filter((m, i) => i < 8), weg = () => L.forEach(m => { m.visible = false; }); k.mopp.visible = true; if (zack) { k.sofort({ armL: -.75, foreL: .95, armR: .25, foreR: .2 }); return weg(); }
  const x0 = k.P.x; k.setz({ ...LAUNE.neutral, lookX: -1, lookY: .5, armR: .25, foreR: .2, armL: -.9, foreL: .8 }); fx.besen?.(); for (let i = 0; i < 12; i++) { k.setz({ armL: i % 2 ? -1.15 : -.55, foreL: i % 2 ? .9 : .75, lean: i % 2 ? .07 : -.05 }); if (L[(i * .7) | 0]) L[(i * .7) | 0].visible = false; if (i % 3 === 0) fx.besen?.(); await warte(.12); } weg(); k.setz({ armL: -.75, foreL: .95, lean: 0, x: x0 });
}
/* a feather comes down and stays in the hero's hair, in the middle of his sentence that he has none */
async function federt(zack) { const h = f('HELD'), q = an(h.head, card(.7, .95, k => feder(k, 0, .14, .72)), .12, 1.5, .22); q.rotation.z = -.35; S.hoeher('HELD', 4.15); if (zack) return; await lauf(17, p => { q.position.set(.12 + Math.sin(p * 9) * .5 * (1 - p), 1.5 + 2.7 * (1 - p), .22); q.rotation.z = -.35 + Math.cos(p * 9) * .8 * (1 - p); }); h.setz({ ...LAUNE.stutzt, lookX: 0, lookY: 1 }); fx.plopp(); }

/* ---------- the coat on the hook: 20 years, and since today it has boots on ---------- */
function mantel() {
  if (Q.mantel) return Q.mantel; const alt = B.st.ort().maentel[6]; alt.visible = false; const g = Q.mantel = gruppe(buehne(), 0, 0, -1.5); g.alt = alt; koerper.push({ removeFromParent() { alt.visible = true; }, traverse() { } });
  put(g, card(1.6, 1.1, k => { stiefel(k, -.28, .02, -1); stiefel(k, .28, .02, 1); }), 0, 0, -.03); g.pfuetze = put(g, card(2.4, .4, k => k.ell(0, .18, .95, .12, 'rgba(143,208,234,.85)', { edge: 0 }), { cast: false }), 0, -.05, .25);
  put(g, card(2.6, 4.5, k => {
    for (const s of [-1, 1]) k.kurve([[s * .5, 3.75], [s * .82, 3.5], [s * .98, 2.3], [s * .92, 1.9], [s * .62, 1.88], [s * .56, 2.9]], MANTEL); k.kurve([[-.78, .72], [.78, .7], [.74, 1.6], [.66, 3], [.6, 3.7], [.2, 4.02], [-.2, 4.02], [-.6, 3.7], [-.66, 3], [-.74, 1.6]], MANTEL); k.line([[.02, .8], [0, 3.2]], MANTEL2, .045);
    k.kurve([[-.46, 3.5], [.46, 3.5], [.5, 4.05], [.2, 4.2], [-.2, 4.2], [-.5, 4.05]], MANTEL2); k.line([[0, 4.2], [0, 4.38]], F.tusche, .05); for (const y of [3.05, 2.5, 1.95, 1.4]) k.dot(.13, y, .06, F.gold); k.rect(-.6, 1.35, .38, .34, '#8b7a55', { edge: .025 }); for (const x of [.28]) k.rect(x, 1.7, .36, .1, MANTEL2, { edge: .02 });
    for (const [x, y, l, a] of [[-.44, 3.1, .4, 2.6], [.44, 2.7, .42, -2.7], [-.3, 2.3, .36, 2.9], [.4, 2.2, .36, -2.4], [.42, 1.3, .36, -2.9], [-.2, 1.1, .32, 3.2]]) feder(k, x, y, l, a);
    k.cut([[-.18, 3.02], [.18, 3.04], [.18, 3.3], [0, 3.42], [-.18, 3.3]], F.creme, { edge: .02 }); k.text('7', 0, 3.1, .18, F.rot);
  }), 0, 0, 0); g.hand = put(g, card(.7, .7, k => { k.kurve([[-.17, .5], [.17, .5], [.2, .26], [.06, .1], [-.12, .1], [-.2, .28]], '#eab48c'); for (const x of [-.06, .05]) k.line([[x, .14], [x, .3]], '#b98468', .02); }), .76, 1.42, .04);
  g.karte = gruppe(g, .8, 1.32, .3); put(g.karte, card(2.2, 1.3, k => { k.cut([[-.98, .08], [.98, .08], [.98, 1.12], [-.98, 1.12]], '#efd9a0', { edge: .04 }); for (let y = .2; y < 1.1; y += .17) for (const x of [-.98, .98]) k.dot(x, y, .045, '#8a6a34'); k.text('FAHRKARTE', 0, .84, .17, F.rot); k.text('Einmal nach oben', 0, .56, .18, F.tusche, 'Atkinson'); k.text('Nur hin', 0, .34, .18, F.tusche, 'Atkinson'); k.text('Gültig bis: vor 20 Jahren', 0, .16, .1, '#7a5a34', 'Atkinson'); }, { glow: '#ffffff', glowI: .22, px: 260 }), 0, 0, 0); g.karte.visible = false; return g;
}
const BEFEHL = {
  async mantel() { mantel(); },
  /* the empty sleeve moves: a hand holds out a ticket */
  async fahrkarte(zack) { const g = mantel(); g.karte.visible = true; if (zack) return; fx.papier(1); await lauf(8, p => { const e = p * (2 - p); g.karte.position.set(.62 + .18 * e, .7 + .62 * e, .3); g.karte.scale.set(.3 + .7 * e, .3 + .7 * e, 1); g.karte.rotation.z = -.6 + .64 * e; }); },
  /* dark, footsteps, and the hook is empty. A puddle and four wet prints stay */
  async weg(zack) { const g = mantel(); g.visible = false; const p = [0, .75, 1.5, 2.25, 3].map((x, i) => { const m = put(buehne(), sohle(), .4 + x * 1.35, .02, -.55 + (i % 2) * .3 + i * .22); m.renderOrder = 1; return m; }); Q.spur = p; put(buehne(), card(2.4, .4, k => k.ell(0, .18, .95, .12, 'rgba(143,208,234,.85)', { edge: 0 }), { cast: false }), 0, -.05, -1.2); },

  /* ---------- the figure ---------- */
  async da(zack) { const a = B.auf('FREMDER', 1, { sofort: true, z: .95 }); a.setz({ ...SCHEU, lookX: -1 }); },
  async vor(zack, x = 1) { const a = B.auf('FREMDER', x, { sofort: zack, z: .95 }); a.setz({ ...SCHEU, lookX: -1, browY: .12, browA: .2 }); if (!zack) { fx.trappel(); await warte(1); } },
  async nickt(zack) { const a = f('FREMDER'); if (zack) return; for (let i = 0; i < 2; i++) { a.setz({ nod: -.16 }); await warte(.16); a.setz({ nod: 0 }); await warte(.14); } a.impuls({ sq: -.03 }); },
  /* he holds up a note. What stands on it is only seen in the shot that follows */
  async zettel(zack) { const a = f('FREMDER'); a.zettel.visible = true; Fl.eigen('notiz', '', { kopf: 'Familienfest', rueck: true }); a[zack ? 'sofort' : 'setz']({ armL: -.3, foreL: 1.75, lookX: -1, browA: .3, browY: .12 }); if (!zack) { fx.papier(.7); await warte(.5); } },
  async zittert(zack) { if (zack) return; const a = f('FREMDER'); a.zittert = 40; a.setz({ lookX: 1, browA: .45, browY: .16, lid: 0 }); fx.wackel(); await warte(.5); },
  async verbeugt(zack) { if (zack) return; const a = f('FREMDER'); a.zittert = 0; a.setz({ nod: -.3, lean: .16, sq: -.08, lid: .8, armL: -.7, foreL: 1.5 }); fx.papier(.5); await warte(.6); a.setz({ nod: 0, lean: 0, sq: 0, lid: .12, ...SCHEU }); await warte(.2); },
  async flattert(zack) { if (zack) return; const a = f('FREMDER'); a.flattert = 18; a.setz({ lid: 0, browY: .2, lookX: 1, lookY: .6 }); for (let i = 0; i < 3; i++) { fx.papier(1); await warte(.42); } await warte(.25); a.flattert = 0; a.sofort({ y: 0 }); a.setz(SCHEU); },
  /* the beak gives way: it hangs by one string, then it falls, and everybody hears that it is cardboard */
  async schnabel(zack) {
    const a = f('FREMDER'), ab = () => { a.schnabel.visible = a.schnur.visible = false; a.sagMund('zu'); a.kissen.visible = true; }, liegt = Q.schnabel = put(buehne(), a.schnabel.children[0].clone(), a.P.x + .55, .04, 1.55); liegt.rotation.z = .5; liegt.scale.setScalar(.96); if (zack) return ab(); liegt.visible = false; a.flattert = 0; a.setz({ ...SCHEU, lookX: 0, lookY: -1 }); await warte(.25);
    for (const r of [.35, .8, .62, .95, .85]) { a.schnabel.rotation.z = -r; await warte(.1); } await warte(.35); ab(); a.kissen.visible = false; a.schnabel.rotation.z = 0; liegt.visible = true; const X = a.P.x, y0 = 2.35; await lauf(5, p => { liegt.position.set(X + .1 + .3 * p, y0 + (.04 - y0) * p * p, 1.55); liegt.rotation.z = -.9 - 3 * p; }); fx.klopf(); for (const [y, r] of [[.34, .9], [.5, .6], [.3, .3], [.04, .5]]) { liegt.position.y = y; liegt.position.x += .07; liegt.rotation.z = r; await warte(TAKT); } fx.klack(0); a.setz({ lid: -.1, browY: .3, browA: .35 }); await warte(.35); a.kissen.visible = true; a.kissen.position.y = 1.15; fx.papier(.6); await lauf(3, p => { a.kissen.position.y = 1.15 - .33 * p; });
  },
  /* he runs, the pillow in his arms, to the lift on the left */
  async rennt(zack) { const a = f('FREMDER'); if (zack) { a.g.visible = false; return; } fx.trappel(); a.setz({ lookX: -1, lid: 0, armL: -.45, foreL: 1.3, armR: .45, foreR: -1.3 }); a.g.position.z = 1.35; const x0 = a.P.x; for (const n of ['SCHACHT', 'KOWALKE', 'HELD', 'MUTTER', 'IDA']) if (f(n).g.visible) f(n).setz({ lookX: -1 }); await lauf(17, (p, i) => { a.sofort({ x: x0 - 9.5 * p * (.5 + .5 * p), y: Math.abs(Math.sin(i * 1.3)) * .26, lean: .14 }); }); a.g.visible = false; a.sofort({ y: 0, lean: 0 }); }
};

/* ---------- the pillow has a life of its own ---------- */
async function kissen(z, zack, regie) {
  if (z === 'aus') { f('MUTTER')[zack ? 'sofort' : 'setz']({ armL: -.2, foreL: .1 }); return; } if (z === 'aufzug') return A.liegt(); if (z !== 'treibt') return regie.kissen([z]); D.kissen('weg'); if (zack) return;
  // it drifts away over the heads of the birds, and at the far end a hand takes it, politely, with two fingers
  const q = put(buehne(), D.kissenKarte(), .8, 2.2, 2.2), arm = put(buehne(), card(3, 1.6, k => { k.kurve([[-.35, .5], [1.45, .3], [1.45, 1.05], [-.3, 1.02]], MANTEL); feder(k, .3, .55, .4, 2.5); feder(k, .9, .5, .4, 2.8); k.kurve([[-.95, .72], [-.62, .54], [-.28, .56], [-.28, .96], [-.6, .98], [-.72, .86]], '#eab48c'); k.kurve([[-.98, .94], [-.6, .82], [-.5, .94], [-.7, 1.02]], '#eab48c', { edge: .025 }); }), 8.4, 2.2, 2.25); q.rotation.z = .1; const X = 1.5; fx.wusch(.4);
  await lauf(20, (p, i) => { q.position.set(.8 + (X - .8) * p, 2.2 + Math.abs(Math.sin(i * .8)) * .34, 2.2); q.rotation.z = Math.sin(i * .8) * .2; if (p > .5) arm.position.x = 8.4 - (8.4 - X - 1.55) * Math.min(1, (p - .5) * 2.4); }); arm.position.x = X + 1.55; await warte(.5); fx.papier(.6); q.position.y = 2.3; q.rotation.z = -.5; await warte(.45); await lauf(8, p => { const d = 6 * p * p; q.position.x = X + d; arm.position.x = X + 1.55 + d; }); q.visible = arm.visible = false;
}

/* where the dinosaur stands since episode 6: on the plinth, the duck on its head */
const ZIEL = { aufzug: [-5.45, 3.15, 9.6, -5.45, 2.95, -2.6], stockwerk: [-5.75, 4.75, 4.6, -5.75, 5.05, -2.7], haken: [.35, 2.45, 7, .35, 2.4, -1.5], alle7: [-.1, 3, 14.9, -.1, 2.72, 0], links: [-2, 3, 14, -2, 2.78, 0], bild: [.35, 2.75, 10.8, .35, 2.6, 1.5], himmel: [0, 3.3, 14.8, 0, 3.05, 0], drei7: [.5, 2.75, 10.2, .5, 2.55, 0], rein: [-1.05, 3, 13.4, -1.05, 2.9, 0] };
export const SCHUSS7 = ZIEL;
export function einstellung7(name, sofort) { if (['aufzug', 'stockwerk', 'himmel', 'bild'].includes(name) && !sofort) R.stille(); if (name === 'held2') { const x = f('HELD').Z.x; return [x - .1, 2.9, 11, x - .1, 2.75, 0]; } return ZIEL[name] ?? name; }

export const befehle7 = {
  voegel: (a, zack) => { still(zack); if (['zettel', 'horizont', 'ente'].includes(a[0])) { const e = stand('wer'); return V.voegel(a[0], zack, { text: e.text, hand: e.wie === 'haengt' ? 'held' : 'kowalke' }); } if (a[0] === 'strom' || a[0] === 'durch') return V.strom(a[0], zack); return S.voegel(a[0], zack); },
  vogel: (a, zack) => S.frisur(a[0] === 'weg', zack),
  spatz: (a, zack) => S.einSpatz(zack),
  notiz: (a, zack) => { if (Q.notiz) return; const m = Q.notiz = put(buehne(), notizKarte(), -2.25, 3.72, -.28); m.rotation.z = -.05; if (!zack) { fx.hammer?.(); f('KOWALKE').impuls({ sq: -.05 }); } },
  fremder: (a, zack) => { if (a[0] !== 'nickt') still(zack); return BEFEHL[a[0]](zack); },
  fahrkarte: async (a, zack) => { const g = mantel(), weg = () => { g.karte.visible = false; }; if (zack) return weg(); const k = f('KOWALKE'), x = k.P.x; k.setz({ armL: -1.5, foreL: -.3, lookX: -1 }); fx.wusch(.2); await lauf(6, p => { g.karte.position.set(.8 + (x - .8) * p, 1.32 + .3 * p, .3 + 1.6 * p); g.karte.scale.setScalar(1 - .85 * p); }); weg(); k.setz({ armL: -.75, foreL: .95 }); fx.papier(.6); },
  teller: (a, zack) => teller(a[0] === 'held' ? 'HELD' : 'KOWALKE', { weg: 0, zwei: 2 }[a[0]] ?? 1, zack),
  spuren: (a, zack) => { still(zack); return spuren(zack); },
  wischt: (a, zack) => { still(zack); return wischt(zack); },
  feder: (a, zack) => { still(zack); return federt(zack); },
  foto: (a, zack) => { still(zack); return A.foto(a[0], zack); },
  zeiger: (a, zack) => A.zeiger(a[0], zack),
  haustuer: () => A.haustuer(),
  aufzug: (a, zack) => { still(zack); if (a[0] === 'mutter') { f('MUTTER').setz({ ...LAUNE.froh, armL: -.2, foreL: .1 }); if (zack) { A.nimmt(); return A.hinein('MUTTER', -.1, true); } return A.hinein('MUTTER', -.1, false, { langsam: 15 }).then(A.nimmt); } if (a[0] === 'beide') { const k = A.hinein('KOWALKE', .52, zack, { weit: -2.66 }), h = A.hinein('HELD', -.5, zack, { langsam: 14, weit: -2.6 }); return Promise.all([k, h]); } return A.aufzug(a[0], zack); },
  kissen: (a, zack, regie) => { if (a[0] === 'treibt') still(zack); return kissen(a[0], zack, regie); },
  aufsteigen: () => G.aufsteigen6(true),
  /* decke: Kowalke with his plate looks up, then the hero, too. raus: the hero keeps a lookout to the right, away from the lift */
  async blickt(a, zack) {
    const s = zack ? 'sofort' : 'setz', h = f('HELD'), k = f('KOWALKE'); if (a[0] === 'raus') { h[s]({ ...LAUNE.neutral, lookX: 1, lookY: .1, lean: -.04 }); return; } still(zack); k[s]({ ...LAUNE.glaubt, lookX: -.4, lookY: 1, tilt: -.1 }); if (!zack) await warte(.8); h[s]({ ...LAUNE.stutzt, lookX: -.4, lookY: 1, tilt: .08 });
  },
  /* the two directors look at what sits on the other one's head, slowly, and then up to their own */
  async blickenbeide(a, zack) { if (zack) return; R.stille(); const s = f('SCHACHT'), m = f('MAMA'); s.setz({ ...LAUNE.prueft, lookX: 1, lookY: -.3 }); m.setz({ ...LAUNE.prueft, lookX: -1, lookY: 1 }); await warte(1); s.setz({ ...LAUNE.stutzt, lookX: 0, lookY: 1 }); await warte(.35); m.setz({ ...LAUNE.stutzt, lookX: 0, lookY: 1 }); fx.piep?.(); await warte(.7); s.setz({ ...LAUNE.neutral, lookX: 1 }); m.setz({ ...LAUNE.neutral, lookX: 1 }); }
};
/* the props on the stage in short, for the test that resumes at every line */
export const zustand7 = () => { const a = f('FREMDER'), an = m => +!!m?.visible; return JSON.stringify({ ...S.zustand(), lift: A.zustand(), notiz: +!!Q.notiz, teller: an(Q.tellerKOWALKE) + '/' + an(Q.tellerHELD), spur: (Q.spur ?? []).filter(m => m.visible).length, mantel: an(Q.mantel) + '/' + an(Q.mantel?.karte), schnabel: +!!Q.schnabel, fremder: a.g.visible ? [a.schnabel, a.schnur, a.kissen, a.zettel].map(an).join('') : 'weg', strasse: V.strasse() }); };
