// Episode 9: what changes in the hero's room. The set is zimmerort.js, the furniture moebel.js; the figures belong to regie9.js.
// Every function takes zack last: final state at once, without a sound. With every change of place all of it goes back to the mess of the first morning, because the set itself stays when a scene begins in the same place.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose, reseed } from './papier.js';
import { schein } from './dachort.js';
import { PLATZ, TUER } from './zimmerort.js';
import * as M from './moebel.js';
import { etikettKarte } from './decke.js';
import { tellerKarte } from './dach.js';
import { staub } from './federn.js';
import { fx, saugen } from './ton.js';
import { warte, pausiert } from './uhr.js';

export { PLATZ, TUER };
const TAKT = 1 / 12, o = () => B.st.ort(), da = () => B.ortIst() === 'zimmer', weich = p => p * p * (3 - 2 * p); let G = null, Q = {};
const buehne = () => (G ??= gruppe(B.szene())), los = m => { if (m) { m.removeFromParent(); dispose(m); } };
/* n steps of 1/12 s; ends when the place changes. The mark q lets a later command overtake an earlier one */
const lauf = async (n, g) => { const alt = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== alt) return false; } return true; }, ruhe = async s => { const alt = Q; await warte(s); return Q === alt; };
B.raeumer.add(() => { saugen(false); if (G) { G.removeFromParent(); dispose(G); G = null; } const war = Q; Q = {}; if (!da()) return; for (const [m, p] of war.geliehen ?? []) { p.eltern.add(m); m.position.copy(p.ort); m.rotation.copy(p.dreh); m.scale.copy(p.gross); } /* what was carried out */ const r = o(); r.schild.visible = false; r.schild.rotation.z = 0; r.blatt.rotation.y = TUER.auf; r.berg.hoehe(1); r.berg.schulter = 0; r.berg.handschuh.visible = false; r.berg.stell(); r.kleinstuhl.g.visible = false; r.wecker.huepft(false); r.wecker.sockel(false); r.wecker.glocke(false); r.museum.visible = r.stube.visible = false; r.licht0.visible = true; r.fenster.visible = true; zeit('tag'); stell('voll'); });

/* ---------- time of day ---------- */
/* tag, abend, nacht. The light of the place is changed in place, the loop in buehne.js follows */
let stunde = 'tag'; const licht = z => { const r = o(), L = r.lichter[z]; Object.assign(r.licht, JSON.parse(JSON.stringify(L))); r.schein.material.opacity = { tag: .75, abend: 1, nacht: .22, lampe: .5 }[z]; };
export function zeit(z) { if (!da()) return; stunde = z; const r = o(); for (const k in r.aussen) r.aussen[k].visible = k === z; licht(z); }

/* ---------- the four states of the room ---------- */
/* voll: the mess. menge: the same, till and rope are pushed aside, heads everywhere. ordentlich: everything gone, a blue floor, a fat wardrobe. leer: only light patches, at night */
function stell(z) {
  const r = o(), voll = z === 'voll' || z === 'menge', leer = z === 'leer'; Q.zustand = z; r.kram.visible = r.brot.visible = r.keks.visible = r.leine.visible = r.turm.visible = r.hoehle.visible = r.stuhl.pulli.visible = r.drache.visible = voll; r.belag.visible = r.ecke.visible = voll; r.turm.rotation.z = 0; r.turm.stiefel.visible = true; r.socke.visible = true;
  r.teppich.visible = z === 'ordentlich'; r.berg.g.visible = voll; r.kleinstuhl.g.visible = z === 'ordentlich'; r.kleinstuhl.g.position.x = z === 'ordentlich' ? -3.3 : PLATZ.berg[0]; for (const m of [r.bett.g, r.schrank.g, r.stuhl.g, r.wecker.g, r.bilder, r.vorhaenge]) m.visible = !leer; r.lampe.visible = true; r.flecken.visible = r.hell.visible = leer;
  if (!Q.geliehen) { r.wecker.g.position.x = z === 'ordentlich' ? 1.75 : PLATZ.wecker[0]; r.stuhl.g.position.set(z === 'ordentlich' ? .98 : PLATZ.stuhl[0], 0, z === 'ordentlich' ? -1.5 : PLATZ.stuhl[1]); } r.bett.gemacht(!voll); r.bett.kissen.visible = true; r.schrank.dick(z === 'ordentlich' ? 1 : 0); r.schrank.quillt.visible = true; r.plakate.forEach(m => { m.rotation.z = voll ? m.userData.r : 0; }); if (Q.schilder) for (const k in Q.schilder) Q.schilder[k].visible = voll; if (z === 'ordentlich' && !Q.geliehen) { r.wecker.sockel(true); r.wecker.glocke(true); } r.museum.visible = leer; if (leer) { r.schild.visible = false; r.wecker.huepft(false); }
}
export function zimmer(z, zack) { if (!da()) return; stell(z); if (z === 'leer') { zeit('nacht'); licht('leer'); } if (z !== 'menge') { if (Q.kopf) for (const k of Q.kopf) k.visible = false; if (Q.kasse) kasseSteht(false); return; } if (Q.kasse) kasseSteht(true); return koepfe(true, zack); }
/* everything the museum has put up on the first morning, for all later scenes: the sign on the door, three labels, the clock on its plinth, run down */
export function eingerichtet() { tuerschild(true, true); for (const n of ['keks', 'stuhl', 'socke']) etikett(n, true); weckerTut('sockel', true); weckerTut('aus', true); if (Q.zustand === 'ordentlich') for (const k in Q.schilder) Q.schilder[k].visible = false; /* they went into the wardrobe with the rest */ }
/* one step of clearing up: it is gone at once, with a little dust. buecher: the tower, its boot comes down (rums). hoehle. rest: everything on the floor and in front, the labels too; the blue comes out */
export async function weg(n, zack) {
  const r = o(); if (!da()) return; if (n === 'buecher') { if (zack) { r.turm.visible = false; return; } staub(PLATZ.turm[0], .1, PLATZ.turm[1] + .2, 4, 1.1); const alt = Q, s = r.turm.stiefel, y0 = s.position.y, x0 = s.position.x; r.turm.children[0].visible = false; if (await lauf(7, p => { s.position.set(x0 + .5 * p, y0 * (1 - p * p), .3); s.rotation.z = -1.5 * p; })) { s.rotation.z = -1.55; await ruhe(.9); } s.position.set(x0, y0, .03); s.rotation.z = 0; r.turm.children[0].visible = true; if (Q === alt) r.turm.visible = false; return; }
  if (n === 'hoehle') { r.hoehle.visible = false; if (!zack) staub(PLATZ.hoehle[0], .1, PLATZ.hoehle[1] + .2, 4, 1.2); return; }
  rutschWeg(); r.kram.visible = r.brot.visible = r.keks.visible = r.leine.visible = r.drache.visible = r.stuhl.pulli.visible = false; r.teppich.visible = true; r.bett.gemacht(true); r.plakate.forEach(m => { m.rotation.z = 0; }); if (Q.schilder) for (const k in Q.schilder) Q.schilder[k].visible = false; if (!zack) { staub(0, .05, .6, 7, 4.5); fx.wusch(1); }
}

const rutschWeg = () => { if (Q.rutscht) los(Q.rutscht); Q.rutscht = null; };
/* the chair somebody sits on stays where it is, whatever state the room is in */
export const stuhlBleibt = () => { if (da()) o().stuhl.g.position.set(PLATZ.stuhl[0], 0, PLATZ.stuhl[1]); };
/* everything is clean: four sparkles, one after the other, on the carpet and the wardrobe */
export function glanz() { if (!da()) return; buehne(); [[-1.6, .35, 1.1], [-.45, 3.2, -1.7], [1.6, .3, 1.2], [3.1, .3, 1.0]].forEach(async ([x, y, z], i) => { if (!await ruhe(.12 + i * .16)) return; const m = put(G, card(1.2, 1.2, k => { const P = []; for (let j = 0; j < 8; j++) { const q = j % 2 ? .1 : .5, a = j * Math.PI / 4; P.push([Math.cos(a) * q, .6 + Math.sin(a) * q]); } k.cut(P, '#fffbe0', { edge: 0, jit: 0, shade: 0 }); }, { px: 120, cast: false, glow: '#ffffff', glowI: .9 }), x, y, z); m.geometry.translate(0, -.6, 0); if (!i) fx.glas(-.1); if (await lauf(9, p => { const s = Math.sin(p * Math.PI); m.scale.setScalar(.05 + s); m.rotation.z = p * .8; })) los(m); }); }
export const kissenWeg = () => { o().bett.kissen.visible = false; };

/* ---------- the mountain ---------- */
/* handschuh, aermel, zuckt, halb (p .5), stuhl, weg. hoeher: somebody is in it. zahl: the same half mountain, he comes up between its two layers. zurueck: glove or sleeve go in again */
export const IM_BERG = { x: PLATZ.berg[0] + .05, z: PLATZ.berg[1] - .1 }; // he stands here: in front of the filling, behind the jumpers
export async function berg(z, zack) {
  if (!da()) return; const r = o(), b = r.berg, [X] = PLATZ.berg, zu = async (p, n = 6) => { const a = b.p; if (zack) return b.hoehe(p); fx.wolle(1, X / 7); return lauf(n, q => b.hoehe(a + (p - a) * weich(q))); };
  if (z === 'handschuh') { const h = b.handschuh; h.visible = true; if (zack) { h.position.x = 1.42; return; } fx.wolle(.6, X / 7); if (!await lauf(6, p => { h.position.x = .85 + .57 * weich(p); })) return; for (const w of [-.6, -1.2, -.7, -.95]) { h.rotation.z = w; if (!await ruhe(.13)) return; } return; }
  if (z === 'aermel') { buehne(); const a = Q.aermel ??= put(G, M.aermelKarte(0, 1.3, .16), -3.8, 1.14, .78), ziel = SCHULTER; a.visible = true; if (zack) { a.rotation.z = ziel; return; } fx.wolle(1, X / 7); a.rotation.z = -.5; a.scale.y = .25; if (!await lauf(5, p => { a.scale.y = .25 + .75 * p; a.rotation.z = -.5 + 2.12 * weich(p); })) return; if (!await lauf(9, p => { a.rotation.z = 1.62 + (ziel - 1.62) * weich(p); })) return; for (const d of [.05, 0]) { a.rotation.z = ziel + d; await warte(TAKT); } return; } // like a hand: up, over, and slowly down
  if (z === 'zurueck') { b.handschuh.visible = false; if (Q.aermel) Q.aermel.visible = false; return; }
  if (z === 'zuckt') { /* half as high it is a different matter: the whole of it heaves, twice, and one jumper slides down to the floor */ if (b.p < 1) { buehne(); const liegt = [X + 1.75, .16, PLATZ.berg[1] + .5], j = Q.rutscht = put(G, M.pulliKarte(6, 'schlaff'), ...liegt); j.scale.set(.9, .5, 1); j.rotation.z = -.2; if (zack) return; j.visible = false; fx.wolle(.8, X / 7); if (!await b.hebt(.7)) return; if (!await ruhe(.2)) return; fx.wolle(1.2, X / 7); fx.hm(X / 7); ruhe(.45).then(async ok => { if (!ok) return; j.visible = true; fx.flupp?.(X / 7); await lauf(9, p => { const e = weich(p); j.position.set(X + .1 + 1.65 * e, 1.75 - 1.59 * p * p, liegt[2]); j.rotation.z = -1.1 * Math.sin(p * 3.1) - .2 * p; j.scale.set(.9, .85 - .35 * p, 1); }); }); if (!await b.hebt(1)) return; return ruhe(.35); } if (zack) return; fx.wolle(.8, X / 7); ruhe(.33).then(ok => { if (ok) fx.hm(X / 7); }); return b.zuckt(); }
  if (z === 'hoeher') { await zu(1.3, 5); if (zack) return; const t = b.teile[11], x = t.position.x; await lauf(6, p => { t.position.x = x + .5 * p; t.position.y -= .06 * p; t.rotation.z -= .1; }); return b.stell(); }
  if (z === 'weniger') return zu(1, 4);
  if (z === 'halb') return zu(.62, 6);
  if (z === 'zahl') return b.hoehe(.62);
  if (z === 'stuhl') { rutschWeg(); r.kleinstuhl.g.visible = true; r.kleinstuhl.g.position.x = X; if (zack) return b.hoehe(0); b.hoehe(.12); buehne(); const t = put(G, M.pulliKarte(3, 'breit'), X, .85, PLATZ.berg[1] + .32); t.scale.set(1.25, 1.12, 1); b.hoehe(0); if (!await ruhe(.45)) return; fx.wolle(1.2, X / 7); await lauf(9, p => { const e = weich(p); t.position.set(X + 1.35 * e, .85 + 1.7 * Math.sin(e * 2.4) * .8, t.position.z); t.scale.set(1.25 - .25 * e, 1.12 + .2 * e, 1); t.rotation.z = -.5 * e; }); los(t); return; } // the last one is lifted like the cloth off a monument
  if (z === 'weg') { b.hoehe(0); r.kleinstuhl.g.visible = false; }
}
const SCHULTER = 1.46; // turn of the sleeve when it lies on the shoulder of somebody at x -2.3
/* how high it is now, for whoever sinks into it: height of its top at x of the middle */
export const bergHoch = () => 2.3 * (o()?.berg?.p ?? 1);

/* ---------- alarm clock, bread, labels ---------- */
/* laeutet: it jumps and rings. sockel: on the plinth, under glass, still jumping, very quiet. aus: it has run down. Its noise comes with the steps, so that it stops in the pause */
export function weckerTut(z, zack) {
  if (!da()) return; const w = o().wecker; if (z === 'aus') { w.huepft(false); Q.laeutet = 0; return; } if (z === 'sockel') { w.sockel(true); w.glocke(true); if (!zack) fx.glas(PLATZ.wecker[0] / 7); Q.laeutet = Q.laeutet ? 1000 : 0; return; }
  w.huepft(true); Q.laeutet = zack || w.glas.visible ? 1000 : 1;
}
B.schritte.add(() => { if (!Q.laeutet || pausiert() || !da()) return; const w = o().wecker, q = Q.laeutet++; if (w.an && q % 14 < 12) fx.rassel(w.glas.visible ? .06 : q < 12 ? .55 : .26, PLATZ.wecker[0] / 7); });
const SCHILD = { keks: ['Keks (bitte liegen lassen)', 1.35, [PLATZ.keks[0] + .98, .46, PLATZ.keks[1] + .02], -.05], stuhl: ['Stuhl (nur für Pullover)', 1.3, [PLATZ.stuhl[0], 1.62, PLATZ.stuhl[1] + .24], .06], socke: ['Socke des Kindes (die andere wird noch gesucht)', 1.6, [PLATZ.socke[0] + .08, 3.0, PLATZ.socke[1] + .05], -.05] };
export async function etikett(z, zack) { if (!da() || !SCHILD[z]) return; buehne(); Q.schilder ??= {}; const [t, b, p, w] = SCHILD[z]; if (Q.schilder[z]) { Q.schilder[z].visible = true; return; } const m = Q.schilder[z] = put(G, etikettKarte(t, b), ...p); m.rotation.z = w; if (z === 'keks') { const st = put(m, card(.12, .5, k => k.rect(-.02, 0, .04, .46, '#c99a63', { edge: .015 }), { cast: false }), 0, -.46, -.02); st.name = 'stab'; } if (zack) return; fx.papier(.6); for (const [s, r] of [[1.4, .2], [1.12, -.12], [1, .06]]) { m.scale.setScalar(s); m.rotation.z = w + r; if (!await ruhe(TAKT)) return; } fx.klatsch(); m.rotation.z = w; }
/* somebody sits on the chair: its label slides up the back, so that it looks out beside his head */
export const etikettHoch = () => { const m = Q.schilder?.stuhl; if (m) { m.position.set(PLATZ.stuhl[0] - 1.28, 2.42, PLATZ.stuhl[1] + .24); m.rotation.z = .09; } };
/* the small sign for the front door, as Kowalke carries it out: kleinesSchild('eintritt', width) from flaechen.js */
export async function tuerschild(an, zack) { if (!da()) return; const s = o().schild; s.visible = an; if (!an || zack) { s.rotation.z = SCHIEF; return; } fx.klatsch(); fx.klack(-.7); await lauf(20, p => { s.rotation.z = SCHIEF + Math.sin(p * 13) * .3 * (1 - p) ** 1.5; }); s.rotation.z = SCHIEF; }
const SCHIEF = -.055;

/* ---------- the door ---------- */
/* zu: the leaf comes out of the hall and closes; the heads in the frame draw back. ruettelt: somebody presses against it, it does not move. auf */
export async function tuerblatt(z, zack) {
  if (!da()) return; const r = o(), b = r.blatt, a = b.rotation.y, z1 = z === 'auf' ? TUER.auf : TUER.zu; if (z === 'ruettelt') { b.rotation.y = TUER.zu; if (zack) return; const H = Q.spalt ??= spalt(b); /* two fingers' breadth, three hands and half a nose, and shut again. Twice */ for (const d of [.05, .13, .19, .2, .19, .2, .19, .08, 0, 0, .1, .17, .16, .06, 0]) { b.rotation.y = TUER.zu - d * .3; H.breit(d * 5); r.schild.rotation.z = SCHIEF + (d - .1) * (d ? .6 : 0); if (d === .05 || d === .1) fx.wackel(); if (d === .06 || d === .08) fx.klatsch(); if (!await ruhe(TAKT)) return H.breit(0); } r.schild.rotation.z = SCHIEF; return; }
  const weg = z === 'zu', L = (Q.kopf ?? []).filter(k => k.userData.wo === 'tuer'); r.schein.visible = z === 'auf'; if (zack || a === z1) { b.rotation.y = z1; if (weg) L.forEach(k => { k.visible = false; }); return; }
  if (weg) L.forEach(k => { k.visible = false; }); if (!weg) fx.tuer(); if (await lauf(weg ? 5 : 8, p => { b.rotation.y = a + (z1 - a) * weich(p); }) && weg) { fx.klatsch(); fx.riegel(-.7); }
}
/* What is pressed into the gap: a strip of the bright hall, fingers round the edge of the leaf, and somebody with his cheek in it. The free edge itself is hidden by the front post, therefore the strip is drawn where the post ends for the eye. b.breit(q): q of its width */
function spalt(b) {
  const g = gruppe(b, -2.62, 0, .1); g.licht = put(g, card(1.3, TUER.h, k => { k.flat(0, .06, .5, TUER.h - .16, '#ffd98a'); k.line([[.5, .06], [.5, TUER.h - .1]], '#8a5a34', .05); }, { px: 110, cast: false, glow: '#ffd98a', glowI: .8 }), 0, 0, 0);
  g.kopf = put(g, kopfKarte(7), .12, 1.75, .01); g.kopf.scale.set(.62, 1.05, 1); g.auge = put(g, PUPILLE(), .14, 2.36, .02); g.auge.scale.x = .62;
  g.hand = [[1.2, HAUT[2]], [3.15, HAUT[0]], [3.85, HAUT[3]]].map(([y, c], i) => { const m = put(g, card(.9, .7, k => { for (let j = 0; j < 4; j++) k.kurve([[-.2, .07 + j * .125], [.2, .06 + j * .125], [.26, .12 + j * .125], [.2, .18 + j * .125], [-.2, .19 + j * .125]], c, { edge: .025 }); }, { px: 170, cast: false }), .5, y, .03); m.rotation.z = (i - 1) * .14; return m; });
  g.breit = q => { g.visible = q > .1; g.licht.scale.x = q; g.kopf.position.x = .5 * q - .36; g.auge.position.x = g.kopf.position.x + .03; g.hand.forEach(m => { m.position.x = .5 * q + .02; }); }; g.breit(0); return g;
}
export const tuerPunkt = () => B.punkt(-5.75, 3.3, -.6), fensterPunkt = () => B.punkt(PLATZ.fenster[0], PLATZ.fenster[1] - .1, -2.9);

/* ---------- the till ---------- */
const KORDELN = { zu: [1.32, .52], ab: [.2, .95] };
function kasseSteht(beiseite) { const k = Q.kasse; k.position.set(beiseite ? -5.55 : PLATZ.kasse[0], 0, beiseite ? 1.35 : PLATZ.kasse[1]); k.rotation.z = beiseite ? -.03 : 0; Q.kordel.zu.visible = !beiseite; Q.kordel.ab.visible = beiseite; }
/* a folding table with a till and a bell, low enough to look over, and a red rope across the door */
export function kasse(an = true) {
  if (!da()) return; if (!an) { if (Q.kasse) Q.kasse.visible = Q.kordel.zu.visible = Q.kordel.ab.visible = false; return; } if (Q.kasse) { Q.kasse.visible = true; return kasseSteht(false); } buehne(); reseed(66); const [X, Z] = PLATZ.kasse, k0 = Q.kasse = gruppe(G, X, 0, Z);
  put(k0, card(1.8, 1.2, k => { for (const s of [-1, 1]) k.line([[s * .56, .05], [-s * .3, .84]], '#8a93a0', .07); k.rect(-.74, .8, 1.48, .13, '#a06a3c', { edge: .035 }); }, { px: 150 })); put(k0, card(1.5, .7, k => { k.cut([[-.7, .02], [.7, .02], [.62, .5], [-.62, .5]], '#a1202f', { edge: .035 }); k.text('EINTRITT', 0, .28, .17, F.gelb); k.text('8 €', 0, .08, .17, F.creme); }, { px: 220 }), 0, .32, .05);
  put(k0, card(1.1, 1, k => { k.kurve([[-.42, .04], [.42, .04], [.4, .4], [.28, .58], [-.28, .58], [-.4, .4]], '#8a5a14', { edge: .04 }); k.rect(-.26, .5, .52, .24, F.creme, { edge: .03 }); k.text('8', 0, .53, .2, F.rot); for (let i = 0; i < 9; i++) k.dot(-.18 + i % 3 * .18, .16 + (i / 3 | 0) * .13, .05, i % 4 ? F.creme : F.rot); }, { px: 200 }), -.24, .9, .02);
  const gl = k0.glocke = put(k0, card(.5, .4, k => { k.rect(-.18, .02, .36, .06, F.tusche, { edge: .015 }); k.kurve([[-.17, .08], [.17, .08], [.13, .24], [-.13, .24]], '#f0bb3e', { edge: .025 }); k.dot(0, .28, .03, F.tusche); k.line([[-.07, .12], [-.05, .2]], '#fff6d0', .025); }, { px: 260, glow: '#ffffff', glowI: .22 }), .46, .92, .03); gl.name = 'glocke';
  const seil = (x0, x1, tief) => { const w = x0 - x1, g = gruppe(G, (x0 + x1) / 2, 0, Z - .1); put(g, card(w + .3, 1.6, k => { const S = k.g; S.lineCap = 'round'; for (const [c, l] of [['#5e1320', .16], ['#d0283a', .11]]) { S.strokeStyle = c; S.lineWidth = l; S.beginPath(); S.moveTo(-w / 2, 1.4); S.quadraticCurveTo(0, 1.4 - tief * 2, w / 2, 1.4); S.stroke(); } }, { px: 170 }), 0, 0, .02); for (const s of [-1, 1]) put(g, card(.5, 1.7, k => { k.ell(0, .08, .2, .06, F.gold, { edge: .025 }); k.rect(-.04, .1, .08, 1.3, F.gold, { edge: .025 }); k.ell(0, 1.48, .1, .1, '#f0bb3e', { n: 9, edge: .025 }); }, { px: 150 }), s * w / 2, 0, 0); return g; };
  Q.kordel = { zu: seil(PLATZ.kordel[0] - .02, PLATZ.kordel[1] + .1, .24), ab: gruppe(G) }; put(Q.kordel.ab, card(.5, 1.7, k => { k.ell(0, .08, .2, .06, F.gold, { edge: .025 }); k.rect(-.04, .1, .08, 1.3, F.gold, { edge: .025 }); k.ell(0, 1.48, .1, .1, '#f0bb3e', { n: 9, edge: .025 }); k.g.strokeStyle = '#d0283a'; k.g.lineWidth = .1; k.g.beginPath(); k.g.moveTo(0, 1.38); k.g.quadraticCurveTo(.22, .7, .06, .12); k.g.stroke(); }, { px: 150 }), -6.2, 0, 1.2); kasseSteht(Q.zustand === 'menge');
}

/* ---------- wardrobe ---------- */
/* dick1, dick2, dick3: a third fatter each time. knarrt: the doors work */
const DICK = { dick1: .4, dick2: .7, dick3: 1 };
export async function schrankTut(z, zack) { if (!da()) return; const s = (Q.zug?.schrank ?? o().schrank); if (z === 'knarrt') { if (zack) return; fx.knarz(-.15); return s.knarrt(); } const p1 = DICK[z], a = s.p; if (zack) return s.dick(p1); fx.pfumpf(.4); fx.knarz(-.15); if (await lauf(6, p => s.dick(a + (p1 - a) * (p < 1 ? p * 1.25 : 1)))) await s.knarrt(); }

/* ---------- the dark, and a torch ---------- */
/* an: night, blue, faces can still be read; the torch is a bright disc that kegel(x, y) moves. aus: electric light */
export function lampe(an, zack) { if (!da()) return; buehne(); if (an) { zeit('nacht'); Q.kegel ??= put(G, schein(3.6, 3.6, k => { const G = k.g, l = G.createRadialGradient(0, 1.8, .1, 0, 1.8, 1.75); l.addColorStop(0, 'rgba(255,232,170,.4)'); l.addColorStop(.72, 'rgba(255,220,140,.3)'); l.addColorStop(.86, 'rgba(255,205,120,.1)'); l.addColorStop(1, 'rgba(255,200,110,0)'); G.fillStyle = l; G.fillRect(-1.8, 0, 3.6, 3.6); }), 1.2, -.6, 1.75); Q.kegel.visible = true; return; } if (Q.kegel) Q.kegel.visible = false; licht('lampe'); if (!zack) fx.klack(-.6); }
/* middle of the disc; s: its size. Resolves when it is there */
export async function kegel(x, y, s = 1, zack = true) { const k = Q.kegel; if (!k) return; const x0 = k.position.x, y0 = k.position.y, s0 = k.scale.x, setz = p => { const e = weich(p), q = s0 + (s - s0) * e; k.scale.set(q, q, 1); k.position.x = x0 + (x - x0) * e; k.position.y = y0 + (y - 1.8 * s - y0) * e; }; if (zack) return setz(1); await lauf(6, setz); }

/* ---------- painted heads ---------- */
const HAUT = ['#eeb283', '#dfa07c', '#a8683f', '#7d4a2c', '#f3c79c', '#c98a5e'], HAAR = ['#2a1a22', '#7a3b1e', '#d9a441', '#9aa0ab', '#c2542a', '#1a1a24'];
const kopfKarte = i => card(1.5, 1.7, k => { const h = HAUT[i * 5 % 6], a = HAAR[(i * 7 + 2) % 6], art = i % 6, K = k.g; if (art === 1) { k.ell(-.52, .72, .22, .3, a, { n: 10 }); k.ell(.52, .72, .22, .3, a, { n: 10 }); } if (art === 4) k.kurve([[-.6, .1], [.6, .1], [.62, 1.0], [0, 1.4], [-.62, 1.0]], a); k.ell(-.44, .66, .1, .13, h, { n: 9, edge: .03 }); k.ell(.44, .66, .1, .13, h, { n: 9, edge: .03 }); k.kurve([[-.36, .14], [.36, .14], [.47, .6], [.36, 1.08], [-.36, 1.08], [-.47, .6]], h);
  if (art === 3) { k.kurve([[-.62, .98], [.62, .98], [.5, 1.12], [-.5, 1.12]], '#2f7f86', { edge: .03 }); k.kurve([[-.36, 1.06], [.36, 1.06], [.32, 1.46], [-.32, 1.46]], '#2f7f86'); k.line([[-.35, 1.13], [.35, 1.13]], F.gelb, .07); } else if (art === 5) { k.ell(0, 1.12, .3, .22, a, { n: 12 }); k.ell(0, 1.4, .17, .15, a, { n: 10 }); } else k.cut([[-.46, .78], [-.5, 1.1], [-.26, 1.32], [0, 1.24], [.24, 1.36], [.48, 1.1], [.46, .78], [.28, 1.0], [0, .94], [-.22, 1.02]], a);
  for (const s of [-1, 1]) { k.dot(s * .17, .68, .115, '#fffaf0', .13); k.line([[s * .08, .9], [s * .27, .92]], '#2a1a22', .035); } if (art === 2) { K.strokeStyle = F.rot; K.lineWidth = .045; for (const s of [-1, 1]) { K.beginPath(); K.arc(s * .17, .68, .16, 0, 7); K.stroke(); } } k.kurve([[-.06, .48], [.06, .48], [.05, .62], [-.05, .62]], 'rgba(150,70,40,.5)', { edge: 0 }); if (i % 2) k.dot(0, .33, .07, '#5c1c22', .085); else k.kurve([[-.16, .36], [0, .24], [.16, .36], [0, .33]], '#6b2a22', { edge: 0 }); }, { px: 150, cast: false });
const PUPILLE = () => { const m = card(.6, .2, k => { for (const s of [-1, 1]) { k.dot(s * .17, .1, .055, F.tusche); k.dot(s * .17 + .02, .12, .016, '#fff'); } }, { px: 150, cast: false }); return m; };
// where, x, y, z, size, turn
const STAPEL = [['tuer', -5.5, 1.7, -1.05, 1.02, .05], ['tuer', -6.35, 1.95, -.95, 1, -.08], ['tuer', -5.75, 2.75, -1.2, .98, -.1], ['tuer', -6.5, 3.05, -1.1, .96, .1], ['tuer', -5.45, 3.65, -1.3, .92, .12], ['tuer', -6.15, 3.95, -1.25, .92, -.05], ['fenster', 4.95, 2.85, -3.12, .9, .06], ['fenster', 4.42, 2.6, -3.14, .92, -.06], ['fenster', 4.5, 3.3, -3.2, .86, .03], ['schrank', -.55, 4.16, -1.95, .98, .3]];
/* they pop up two at a time, one pair every twelfth of a second, in the door, in the window, on the wardrobe */
export async function koepfe(an, zack) { if (!da()) return; buehne(); if (!an) { Q.kopf?.forEach(k => { k.visible = false; }); return; } if (!Q.kopf) { reseed(70); Q.kopf = STAPEL.map(([wo, x, y, z, s, w], i) => { const g = gruppe(G, x, y, z); put(g, kopfKarte(i)); g.pupille = put(g, PUPILLE(), 0, .58, .012); g.scale.setScalar(s); g.rotation.z = w; g.userData = { wo, y, s }; if (wo === 'schrank') { put(g, card(1.9, .5, k => { for (const q of [-1, 1]) { k.kurve([[q * .3, .1], [q * .8, .08], [q * .84, .28], [q * .34, .34]], F.gelb, { edge: .03 }); k.ell(q * .34, .16, .13, .1, HAUT[3], { n: 9, edge: .025 }); } }, { cast: false }), 0, -.14, .03); g.pupille.position.y = .53; } g.visible = false; return g; }); }
  const r = o(); r.drache.visible = false; if (zack) { Q.kopf.forEach(k => { k.visible = true; k.position.y = k.userData.y; k.scale.setScalar(k.userData.s); }); return blicke(0, true); } const L = [0, 6, 3, 9, 1, 7, 4, 2, 8, 5].map(i => Q.kopf[i]); blicke(0, true); if (!await lauf(6, (p, i) => { L.forEach((k, j) => { const t = i - (j >> 1); k.visible = t > 0; k.position.y = k.userData.y - (t === 1 ? .3 : 0); k.scale.setScalar(k.userData.s * (t === 2 ? 1.1 : 1)); }); if (i < 6) fx.zaehl(i); })) return; L.forEach(k => { k.scale.setScalar(k.userData.s); k.position.y = k.userData.y; }); }
/* three of the class outside at the window, behind their teacher */
export function kinder(an) { if (!da()) return; buehne(); if (!an || Q.kinder) { Q.kinder?.forEach(k => { k.visible = an; }); return; } reseed(74); Q.kinder = [[12, 3.4, 3.35, -3.6, .78, -.06], [7, 5.3, 2.2, -3.2, .7, .08], [10, 4.52, 2.42, -3.24, .7, -.08]].map(([i, x, y, z, s, w]) => { const g = gruppe(G, x, y, z); put(g, kopfKarte(i)); put(g, PUPILLE(), -.055, .58, .012); g.scale.setScalar(s); g.rotation.z = w; return g; }); }
/* all of them look at x (figures' x); tief: they hold their breath a little lower */
export function blicke(x, zack, tief) { Q.kopf?.forEach(k => { const d = Math.max(-1, Math.min(1, (x - k.position.x) / 4)); k.pupille.position.x = d * .055; if (tief !== undefined) k.position.y = k.userData.y - (tief ? .25 : 0); }); }

/* ---------- leer: the sock, and the light far away ---------- */
export function fund(zack) { if (!da()) return; buehne(); if (Q.fund) return; const s = Q.fund = gruppe(G, PLATZ.bett[0] - .55, .05, -1.05); const m = put(s, M.sockeKarte()); m.rotation.x = -1.2; m.rotation.z = -.5; m.scale.setScalar(.82); m.receiveShadow = false; if (!zack) fx.papier(.4); }
/* A window in the museum goes yellow. Somebody pats the pillow three times, carefully, lies down stiff as a board, and the light goes out. zack: it is over */
export async function fern(zack) {
  if (!da()) return; const r = o(), j = r.jemand, k = r.kissenKlein, arm = r.jemandArm; r.museum.visible = true; const dunkel = () => { r.stube.visible = false; r.licht0.visible = true; }; if (zack) return dunkel(); dunkel(); if (!await ruhe(1)) return; fx.klack(.1); r.stube.visible = true; r.licht0.visible = false; j.position.set(-.08, .05, .003); j.rotation.z = 0; j.scale.set(1, 1, 1); k.rotation.z = -.25; arm.visible = true; if (!await ruhe(.7)) return;
  if (!await lauf(5, p => { j.position.x = -.08 + .1 * p; j.position.y = .05 + Math.abs(Math.sin(p * 7)) * .008; })) return; for (let i = 0; i < 3; i++) { arm.rotation.z = .55; if (!await ruhe(.2)) return; arm.rotation.z = -.1; k.scale.y = .72; k.rotation.z = -.25 + .09 * (i + 1); fx.pfumpf(.1); if (!await ruhe(.1)) return; k.scale.y = 1.1 + i * .06; if (!await ruhe(.2)) return; }
  if (!await ruhe(.3)) return; arm.visible = false; if (!await lauf(4, p => { j.position.x = .02 - .18 * p; })) return; j.position.z = .008; if (!await ruhe(.25)) return; if (!await lauf(8, p => { const e = p * p; j.rotation.z = -1.5708 * e; j.position.y = .05 + Math.min(.13, .2 * e); j.scale.set(1 - .18 * e, 1, 1); })) return; fx.pfumpf(.12); for (const d of [.012, 0]) { j.position.y = .18 + d; if (!await ruhe(TAKT)) return; } if (!await ruhe(.75)) return; fx.klack(.1); dunkel(); if (!await ruhe(.5)) return; fx.grille(1);
}

/* ---------- the procession ---------- */
export const kittelKarte = () => { const g = new T.Group(); put(g, card(2.2, 2.7, k => { const KI = '#dfe6ea', D = '#a9b6bf', S = k.g; S.strokeStyle = '#7d8a8a'; S.lineWidth = .05; S.beginPath(); S.moveTo(0, 2.3); S.lineTo(0, 2.42); S.arc(.08, 2.5, .1, 3.4, 7.6); S.stroke(); k.line([[-.62, 2.02], [0, 2.32], [.62, 2.02]], H1, .08); for (const s of [-1, 1]) k.kurve([[s * .4, 2.1], [s * .72, 1.96], [s * .86, 1.1], [s * .8, .84], [s * .54, .86], [s * .5, 1.5]], KI); k.kurve([[-.66, .1], [.66, .1], [.6, 1.2], [.58, 1.98], [.2, 2.2], [-.2, 2.2], [-.58, 1.98], [-.6, 1.2]], KI); k.line([[0, .14], [0, .62]], D, .035); k.rect(-.48, .66, .96, .12, '#cfd9de', { edge: .025 }); for (const q of [[[-.3, 1.0], [-.1, 1.2], [-.24, 1.46]], [[.34, 1.1], [.2, 1.3]], [[.3, .3], [.12, .5]]]) k.line(q, D, .025); }, { px: 170 })); const e = put(g, etikettKarte('Nr. 15 (bitte nicht entfernen)', 1.0), .02, 1.5, .03); e.rotation.z = .1; g.etikett = e; return g; }; const H1 = '#8a5a34';
/* wecker, rolle, buegel, schrank, bett: gives the thing as a group that can be carried (origin at its foot, the roll in its middle) and takes it out of the room. After the next change of place it is back */
export function zugDing(n) {
  const r = o(); if (!da()) return null; Q.zug ??= {}; if (Q.zug[n]) return n === 'rolle' || n === 'buegel' ? Q.zug[n] : Q.zug[n].g; buehne(); if (n === 'rolle') { r.teppich.visible = false; return put(G, Q.zug[n] = M.teppich(true), 0, .5, PLATZ.schrank[1] + 1); } if (n === 'buegel') return put(G, Q.zug[n] = kittelKarte());
  const m = Q.zug[n] = r[n]; (Q.geliehen ??= new Map()).set(m.g, { eltern: m.g.parent, ort: m.g.position.clone(), dreh: m.g.rotation.clone(), gross: m.g.scale.clone() }); G.add(m.g); return m.g;
}
/* the sign leaves with the last load */
export const schildAb = () => { o().schild.visible = false; };
/* what they work with: the bin bag, the vacuum cleaner. Origin: where the hand holds them */
export const sackKarte = leer => { const m = card(1.5, 1.9, k => { const C = '#3f78c9', D = '#2a5596'; if (leer) { /* limp: a strip with creases */ k.kurve([[-.2, .16], [-.06, .04], [.1, .12], [.24, .06], [.2, .5], [.27, .9], [.14, 1.4], [.1, 1.5], [-.1, 1.5], [-.16, 1.36], [-.13, .9], [-.24, .5]], C); k.kurve([[-.18, 1.42], [.18, 1.42], [.3, 1.74], [.06, 1.64], [-.1, 1.78], [-.28, 1.68]], C, { edge: .035 }); for (const q of [[[-.04, 1.4], [-.02, .8], [-.1, .2]], [[.07, 1.3], [.13, .8], [.08, .3]]]) k.line(q, D, .04); return; } k.kurve([[-.5, .1], [.5, .06], [.62, .7], [.4, 1.3], [.2, 1.5], [-.2, 1.5], [-.42, 1.3], [-.6, .7]], C); k.kurve([[-.34, 1.42], [.34, 1.42], [.44, 1.76], [.14, 1.66], [-.12, 1.78], [-.42, 1.7]], C, { edge: .035 }); for (const q of [[[-.2, 1.4], [-.3, .9], [-.36, .4]], [[.12, 1.4], [.2, .9], [.12, .4]], [[.3, 1.2], [.42, .7]]]) k.line(q, D, .035); k.line([[-.4, .5], [-.36, 1.0]], '#8fb6ee', .045); }, { px: 170 }); m.geometry.translate(0, -1.62, 0); return m; };
/* the same, held upside down by two corners: it hangs through like a towel, the mouth at the bottom gapes */
export const sackUm = () => card(1.7, 1.7, k => { const C = '#3f78c9', D = '#2a5596'; k.kurve([[-.34, .12], [.34, .1], [.36, .6], [.44, 1.1], [.6, 1.46], [.44, 1.52], [.2, 1.22], [0, 1.14], [-.2, 1.24], [-.46, 1.52], [-.6, 1.44], [-.42, 1.1], [-.36, .6]], C); k.ell(0, .14, .34, .09, '#17305c', { edge: .03, n: 16 }); for (const q of [[[-.46, 1.36], [-.2, .9], [-.18, .3]], [[.44, 1.36], [.2, .9], [.16, .3]], [[0, 1.08], [.02, .5]]]) k.line(q, D, .035); }, { px: 170 });
export function saugerKarte() { const g = new T.Group(); put(g, card(1.7, 1.1, k => { k.dot(-.42, .14, .13, F.tusche); k.dot(.36, .14, .13, F.tusche); k.kurve([[-.66, .16], [.6, .16], [.66, .5], [.3, .78], [-.4, .8], [-.7, .5]], F.rot); k.rect(-.1, .3, .34, .22, F.creme, { edge: .025 }); k.dot(.44, .5, .08, '#4c5963'); }, { px: 170 })); return g; }
export { saugen };
/* small things for hands and plates */
export const kruemel = () => card(.3, .2, k => { k.dot(0, .08, .05, '#a5642a'); k.dot(.03, .1, .02, '#d9a05a'); }, { px: 260, cast: false });
export const fliege = () => { const g = new T.Group(); put(g, card(.4, .3, k => { k.ell(0, .1, .07, .055, '#2a2433', { n: 9, edge: .012 }); k.dot(.075, .12, .035, '#a3283c'); for (const x of [-.04, 0, .04]) k.line([[x, .05], [x + .01, .01]], '#2a2433', .01); }, { px: 400 })); g.fluegel = put(g, card(.4, .3, k => { for (const s of [-1, 1]) k.kurve([[0, .12], [s * .05, .24], [s * .15, .26], [s * .1, .14]], 'rgba(220,235,245,.95)', { edge: .008 }); }, { px: 400, cast: false }), -.02, 0, .004); return g; };
export { tellerKarte };

/* zimmer: everything, from the door to the window. tuer9: the frame, a piece of the hall, the mountain. berg9: the mountain and the two who talk about it. klein9: the small round with the chair. hand9: four people and one hand in the air. brot9: a sandwich, very close. rechts9: bed, tower, window. boden9: down on the patches. fern9: out of the window, its frame stays at the edge */
export const SCHUSS_A = { zimmer: [-.2, 3.1, 15.2, -.2, 2.9, 0], tuer9: [-3.75, 2.75, 9.4, -3.75, 2.55, -.5], berg9: [-2.2, 2.75, 9.4, -2.2, 2.55, -.5], klein9: [1.4, 2.5, 9, 1.4, 2.3, 0], brot9: [-.45, 1.35, 4.5, -.45, .98, 1.2], rechts9: [3.6, 3, 9, 3.6, 2.8, -1], boden9: [3.2, 6, 7.3, 3.3, .35, -1.5], hand9: [2.55, 3, 9.4, 2.55, 2.75, 0], fern9: [4.3, 3.35, -.45, 4.3, 3.5, -2.9] };
const bin = m => +!!m?.visible;
export const zustand = () => { if (!da()) return {}; const r = o(), w = r.wecker; return { zimmer: Q.zustand ?? 'voll', zeit: stunde, lampe: bin(Q.kegel), berg: r.berg.p.toFixed(2), handschuh: bin(r.berg.handschuh), aermel: bin(Q.aermel), stuhl: bin(r.kleinstuhl.g), dick: r.schrank.p.toFixed(2), wecker: `${+w.an}${bin(w.plinth)}${bin(w.glas)}`, schild: bin(r.schild), schilder: Object.keys(Q.schilder ?? {}).filter(k => Q.schilder[k].visible).sort().join(), kasse: Q.kasse ? bin(Q.kasse) + '/' + bin(Q.kordel.zu) : 0, tuer: r.blatt.rotation.y.toFixed(2), koepfe: (Q.kopf ?? []).filter(k => k.visible).length, turm: bin(r.turm), hoehle: bin(r.hoehle), kram: bin(r.kram), fund: +!!Q.fund, zug: Object.keys(Q.zug ?? {}).join(), museum: bin(r.museum) }; };
