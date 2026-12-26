// Episode 8: everything that moves in the attic (the set is dachort.js), and the things somebody carries there. What the figures do is in regie8.js.
// Every function takes zack as its last argument (final state at once) and starts from any state, so that a scene can be entered in the middle.
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import { feder, stiefel } from './fremder.js';
import { wolke, staub, leck, einTropfen } from './federn.js';
import * as Bl from './blick.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, o = () => { const r = B.st.ort(); return r?.dach ? r : null; }; let G = null, Q = {};
/* fixed places. tuerZ: how far back somebody stands who has gone through the door; sitz: where he sits in the armchair, y included (his legs are drawn on the chair, see besetzt) */
export const PLATZ = { loch: [-2.6, 1.0], tuer: -6.5, tuerZ: -2.66, sessel: [-4.25, -1.15], sitz: [-4.25, -.38, -.9], staender: [-1.42, -1.72], eimer: [.4, -.3], schirm: -.72, lift: 5.4 };
export const SENKE = .2, KISSENHOCH = .15; // how far the board gives way; how much higher she stands on the pillow
const buehne = () => { if (!G) { G = gruppe(B.szene()); for (const l of [{ x: .4, z: -.24, y0: 5.1, y1: .84, takt: 26, laut: .3 }, { x: 2.75, z: -.9, y0: 5.4, y1: .03, takt: 31, ab: 9, laut: .12 }, { x: -1.35, z: 1.5, y0: 6, y1: .03, takt: 37, ab: 20, laut: .12 }]) leck(l); eimerDa(true); mantel('haken', true); } return G; };
function leer() { const r = o(); if (G) { G.removeFromParent(); dispose(G); G = null; } Q = {}; if (!r) return; Object.assign(r, { wackelt: false, zeigt: Math.PI * .1 - Math.PI / 2 }); r.blatt.rotation.y = 0; r.klo.visible = false; torStell(r, 0); r.klein.visible = true; r.gross.visible = false; r.risse.forEach(m => { m.visible = false; }); rot(r, false); warm(r, r.warm); r.kegel.visible = true; r.kegel.material.opacity = 1; }
B.raeumer.add(leer);
/* the leaks drip from the first moment on */
B.schritte.add(() => { if (!G && o()) buehne(); });
const lauf = async (n, g) => { const alt = G; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (G !== alt) return false; } return true; }, weich = p => p * p * (3 - 2 * p), warm = (r, v) => { r.licht.warm[1] = v; };

/* ---------- the door with the heart ---------- */
const rot = (r, an) => { r.besetzt.visible = an; r.frei.visible = !an; r.schieber.position.x = an ? -.14 : .3; };
/* true: occupied. It snaps over loudly */
export async function riegel(an, zack) { const r = o(); buehne(); if (zack) return rot(r, an); const [a, b] = an ? [.3, -.14] : [-.14, .3]; for (const p of [.3, .8]) { r.schieber.position.x = a + (b - a) * p; await warte(TAKT); } rot(r, an); fx.riegel(-.8); r.riegel.scale.setScalar(1.12); await warte(TAKT); r.riegel.scale.setScalar(1); }
export async function tuer(auf, zack) { const r = o(); buehne(); const z = auf ? -1.85 : 0, a = r.blatt.rotation.y; if (auf) r.klo.visible = true; if (zack) { r.blatt.rotation.y = z; r.klo.visible = auf; return; } if (auf) fx.knarz(-.8); if (await lauf(auf ? 7 : 5, p => { r.blatt.rotation.y = a + (z - a) * weich(p); }) && !auf) { r.klo.visible = false; fx.klatsch(); } }
/* while somebody speaks behind it */
export const riegelWackelt = an => { const r = o(); if (r) r.wackelt = !!an; };
/* somebody kneels right over the small hole: its light would burn him out, so there is less of it */
export const kniet = an => { const r = o(); if (!r) return; r.kegel.material.opacity = an ? .3 : 1; if (r.klein.visible) warm(r, an ? r.warm * .3 : r.warm); };
/* somebody tall walks close past the cold light, which would turn her face white: it is turned down for that long */
export const vorbei = async geht => { const r = o(), k = r?.licht.kalt, v = r?.kalt; if (k) k[1] = v * .3; try { return await geht(); } finally { if (k) k[1] = v; } };
/* the lift: its folding gates */
const torStell = (r, p) => { r.tore.forEach(t => { t.scale.x = 1 - .84 * p; }); r.liftAuf = p; };
export async function lift(auf, zack) { const r = o(); buehne(); const a = r.liftAuf ?? 0, z = auf ? 1 : 0; if (zack) return torStell(r, z); fx.tuer(); if (await lauf(6, p => torStell(r, a + (z - a) * weich(p))) && !auf) fx.klatsch(); }

/* ---------- the pillow ---------- */
/* lying flat on the floor, seen from the side; two layers, so that she stands in it and not in front of it */
export function flachKissen(p, x, z) { const g = gruppe(p, x, 0, z), lage = (h, c, vorn) => card(2.2, .9, k => { k.kurve([[-.98, .04], [-.5, .06], [.5, .05], [.98, .03], [.9, h * .5], [1, h * .98], [.45, h * .9], [-.45, h * .92], [-1, h], [-.9, h * .5]], c, { edge: .04 }); if (vorn) { for (const q of [-.34, 0, .34]) k.dot(q, h * .5, .05, '#7fa8d8'); for (const s of [-1, 1]) k.line([[s * .74, h * .3], [s * .6, h * .5], [s * .72, h * .72]], '#aab6d0', .025); } }, { glow: '#ffffff', glowI: .1 }); g.hinten = put(g, lage(.5, '#d3daea'), 0, 0, -.14); g.vorn = put(g, lage(.33, '#e9edf6', true), 0, 0, .14); return g; }
/* lehne: on the back of the armchair, loch: on the hole like a lid, the light goes out. weg */
export async function kissen(z, zack) {
  const r = o(); buehne(); if (z === 'weg') { if (Q.lehne) Q.lehne.visible = false; if (Q.kissen) { Q.kissen.visible = false; licht(r, true); } return; }
  if (z === 'lehne') { if (Q.kissen?.visible) { Q.kissen.visible = false; licht(r, true); } Q.lehne ??= put(G, lehneKissen(), -3.75, 2.12, -1.06); Q.lehne.visible = true; if (!zack) { fx.papier(.6); for (const s of [.7, 1.05, 1]) { Q.lehne.scale.y = s; await warte(TAKT); } } return; }
  if (Q.lehne) Q.lehne.visible = false; const k = Q.kissen ??= flachKissen(G, ...PLATZ.loch); k.visible = true; k.position.y = 0; k.scale.y = 1; if (zack) return licht(r, false);
  if (await lauf(5, p => { k.position.y = .75 * (1 - p); k.rotation.z = .12 * (1 - p); })) { licht(r, false); fx.pfumpf(.45); for (const s of [.72, 1.08, 1]) { k.scale.y = s; await warte(TAKT); } }
}
const lehneKissen = () => { const m = card(1.5, 1, k => { k.kurve([[-.66, .12], [-.3, .16], [.3, .14], [.66, .1], [.6, .46], [.66, .84], [.28, .8], [-.3, .82], [-.66, .86], [-.6, .46]], '#e9edf6'); k.line([[-.44, .3], [-.3, .46], [-.42, .64]], '#aab6d0', .025); k.line([[.42, .28], [.32, .46], [.44, .66]], '#aab6d0', .025); for (const x of [-.18, 0, .18]) k.dot(x, .47 + Math.abs(x) * .3, .05, '#7fa8d8'); }); m.rotation.z = -.3; return m; };
const licht = (r, an) => { r.klein.visible = an; warm(r, an ? r.warm : 1.5); };
/* one stamp: the pillow goes flat, two feathers leave it. She stamps herself */
export async function stampf(zack) { buehne(); const k = Q.kissen; if (zack || !k) return; fx.rums(); wolke(PLATZ.loch[0], .35, PLATZ.loch[1], 2, { hoch: .55, breit: 2 }); for (const s of [.4, .5, .85, 1.1, 1]) { k.scale.y = s; k.scale.x = 1 + (1 - s) * .2; await warte(TAKT); } }

/* a knuckle on old boards */
export const klopfstaub = (x, z) => staub(x, .03, z, 2, .5, .42);
/* what drips off a sleeve stays on the floor */
export const lache = () => { const m = card(1.5, .7, k => { k.kurve([[-.62, .34], [-.3, .12], [.34, .14], [.64, .36], [.3, .58], [-.32, .56]], '#4a6ba0', { edge: 0 }); k.kurve([[-.36, .34], [0, .26], [.36, .37], [0, .45]], '#a9d4f2', { edge: 0 }); }, { cast: false, glow: '#8fd6e8', glowI: .2 }); m.geometry.translate(0, -.35, 0); m.rotation.x = -Math.PI / 2; return m; };

/* ---------- the floor ---------- */
/* 1: cracks. 2: the board sinks by SENKE, and the pillow with it (whoever stands on it has to be lowered as well) */
export async function knack(stufe, zack) { const r = o(); buehne(); r.risse[0].visible = stufe === 1; r.risse[1].visible = stufe === 2; Q.knack = stufe; const y = stufe === 2 ? -SENKE : 0, k = Q.kissen; if (zack) { if (k) k.position.y = y; return; } fx.knack(-.35); if (stufe === 2 && k) { k.position.y = -SENKE * 1.5; await warte(TAKT); k.position.y = -SENKE; } await warte(.25); }
/* The floor only: the board is gone, the pillow goes down with her in half a second, a cloud of feathers comes up, and at once the soft landing. No scream, no crash, the camera stays where it is */
export async function einsturz(zack) {
  const r = o(); buehne(); const [x, z] = PLATZ.loch; r.risse.forEach(m => { m.visible = false; }); Q.knack = 0; r.klein.visible = false; r.gross.visible = true; warm(r, r.warm * 1.35); if (Q.lehne) Q.lehne.visible = false; if (zack) { if (Q.kissen) Q.kissen.visible = false; wolke(x, .3, z - .6, 14, { breit: 1.7 }, true); return; }
  staub(x, 0, z + .15, 6, 1.5); wolke(x, .25, z - .1, 10, { hoch: .7, breit: 1.8 }); const k = Q.kissen ??= flachKissen(G, x, z); k.visible = true; const y0 = k.position.y; if (!await lauf(6, p => { k.position.y = y0 - 1.6 * p; })) return; k.visible = false; fx.pfumpf(1); await warte(TAKT); wolke(x, .3, z - .35, 30, { hoch: 1.5, breit: 1.5 }); await warte(.5);
}

/* ---------- small things that stand here ---------- */
/* water stands above the rim: anybody can see that this will not go well. origin at the bottom, the handle ends at 1.02 */
export const eimerKarte = () => card(1.6, 1.4, k => { const e = k.g; e.strokeStyle = '#4c5963'; e.lineWidth = .05; e.beginPath(); e.ellipse(0, .66, .44, .36, 0, 0, Math.PI); e.stroke(); k.kurve([[-.42, .56], [.42, .56], [.4, .76], [.2, .88], [0, .8], [-.2, .9], [-.4, .76]], '#6fc4e0', { edge: .025 }); k.kurve([[-.3, .7], [0, .66], [.3, .72], [.1, .78], [-.15, .8]], '#d6f3fb', { edge: 0 }); k.kurve([[-.34, .04], [.34, .04], [.5, .66], [-.5, .66]], '#7f95a3', { edge: .035 }); k.line([[-.4, .48], [.4, .48]], 'rgba(255,255,255,.45)', .045); k.line([[-.36, .2], [.36, .2]], '#5f7482', .035); }, { glow: '#ffffff', glowI: .08 });
export function eimerDa(an) { if (!G) buehne(); if (an && !Q.eimer) Q.eimer = put(G, eimerKarte(), PLATZ.eimer[0], 0, PLATZ.eimer[1]); if (Q.eimer) Q.eimer.visible = !!an; }
/* what slops over falls right through the hole. x: where the bucket is, y: its rim */
export async function schwapp(zack, x = PLATZ.loch[0], y = 1.7) { buehne(); if (zack) return; const m = put(G, card(1.1, 1.5, k => { k.kurve([[-.3, 1.3], [.1, 1.42], [.34, 1.2], [.26, .8], [.36, .45], [.12, .1], [-.16, .16], [-.32, .5], [-.2, .9]], '#4f9ccb', { edge: .035 }); k.kurve([[-.14, 1.2], [.1, 1.25], [.08, .7], [.14, .4], [-.06, .4], [-.08, .8]], '#d6f3fb', { edge: 0 }); }, { glow: '#4f9ccb', glowI: .35 }), x, y - .4, PLATZ.loch[1]); m.scale.y = .4; const D = [-.42, .4].map(q => put(G, card(.4, .5, k => k.kurve([[0, .45], [.12, .2], [0, .05], [-.12, .2]], '#8fd6e8', { edge: .02 }), { cast: false }), x + q, y, PLATZ.loch[1] + .1)); await lauf(13, q => { const p = q < .6 ? q * .75 : .45 + (q - .6) * 1.375; /* slow at the top, so that it is seen */ m.scale.y = Math.min(1.15, .4 + p * 1.6); m.position.y = y - .5 - (y + 1.1) * p * p; D.forEach((d, i) => { d.position.y = y + .35 * Math.sin(p * 3.1) - (y + .6) * p * p; d.position.x += i ? .03 : -.03; }); }); for (const d of [m, ...D]) d.visible = false; }
/* his other coat. haken: on the stand, weg: he has it */
export function mantel(z, zack) { if (!G) buehne(); Q.mantel ??= put(G, mantelKarte(), PLATZ.staender[0], .7, PLATZ.staender[1] + .1); Q.mantel.visible = z !== 'weg'; if (!zack && z !== 'weg') fx.papier(.5); }
export const mantelKarte = () => card(2, 3, k => { const M = '#8a6a48', D = '#6a4e34'; for (const s of [-1, 1]) k.kurve([[s * .4, 2.62], [s * .66, 2.4], [s * .78, 1.2], [s * .74, .92], [s * .5, .92], [s * .46, 1.8]], M); k.kurve([[-.62, .1], [.62, .08], [.56, 1.4], [.5, 2.5], [.16, 2.8], [-.16, 2.8], [-.5, 2.5], [-.56, 1.4]], M); k.line([[.02, .16], [0, 2.1]], D, .04); k.cut([[-.08, 2.8], [-.38, 2.66], [-.3, 2.2], [0, 1.96]], D, { edge: .025 }); k.cut([[.08, 2.8], [.38, 2.66], [.3, 2.2], [0, 1.96]], D, { edge: .025 }); for (const y of [1.7, 1.3, .9, .5]) k.dot(.11, y, .05, F.gold); k.rect(-.46, .74, .28, .1, D, { edge: .02 }); k.rect(.2, .74, .28, .1, D, { edge: .02 }); feder(k, .3, 1.3, .32, -2.6); });
/* the armchair is taken: coat, knees and boots are drawn in front of it, the figure itself stands behind the seat (PLATZ.sitz) */
export function besetzt(an) { if (!G) buehne(); if (an && !Q.schoss) Q.schoss = put(G, card(2, 1.5, k => { for (const s of [-1, 1]) { k.g.save(); k.g.translate(s * .06, 0); stiefel(k, s * .3, .02, s); k.g.restore(); k.kurve([[s * .08, .66], [s * .58, .62], [s * .66, .94], [s * .56, 1.2], [s * .06, 1.18]], '#66758a'); k.line([[s * .2, 1.06], [s * .5, 1.04]], '#475468', .03); } }), PLATZ.sessel[0], 0, -.56); if (Q.schoss) Q.schoss.visible = !!an; }

/* ---------- the umbrella: open, seen from the side, closed, or standing on the floor so that only the boots look out ---------- */
const TUCH = '#c93524', TUCH2 = '#a3271b', griff = (k, x, y) => { k.g.strokeStyle = '#8a5a34'; k.g.lineWidth = .07; k.g.lineCap = 'round'; k.g.beginPath(); k.g.arc(x + .12, y, .12, Math.PI, 2 * Math.PI); k.g.stroke(); };
/* origin at the grip, where the hand is (.3 above the lower end) */
export const schirmKarte = offen => { const m = offen ? card(3.6, 2.9, k => { k.line([[0, .2], [0, 2.3]], '#8a5a34', .06); griff(k, 0, .2); const a = -1.6, w = .64, y = x => 2.55 - x * x * .32; for (let i = 0; i < 5; i++) { const p = a + i * w, q = p + w; k.cut([[p, 1.42], [(p + q) / 2, 1.54], [q, 1.42], [q * .62, y(q * .62)], [0, 2.6], [p * .62, y(p * .62)]], i % 2 ? TUCH2 : TUCH, { edge: .035, jit: .01 }); } k.dot(0, 2.68, .05, '#8a5a34'); k.rect(.5, 1.72, .36, .3, '#d9a441', { edge: .02 }); for (const x of [.56, .68, .8]) k.line([[x, 1.98], [x + .02, 2.08]], F.creme, .02); }) : card(.8, 2.6, k => { k.line([[0, .2], [0, 2.4]], '#8a5a34', .06); griff(k, 0, .2); k.kurve([[-.08, 2.25], [.08, 2.25], [.19, .95], [.1, .62], [-.1, .62], [-.17, .95]], TUCH); k.line([[-.02, 2.1], [.06, .8]], TUCH2, .04); k.line([[-.17, 1.02], [.18, 1.08]], '#e9dcb4', .045); }); m.geometry.translate(0, -.3, 0); return m; };
/* seen from the front, as large as he is; behind it nobody can be seen. boots with the toes turned in */
export function schirmSteht(an, zack) {
  buehne(); if (!an) { if (Q.steht) Q.steht.visible = false; return; } if (!Q.steht) { const g = Q.steht = gruppe(G, PLATZ.schirm, 0, 1.25); g.scale.setScalar(.9); put(g, card(1.6, 1.1, k => { k.g.save(); k.g.scale(-1, 1); stiefel(k, -.36, .02, 1); stiefel(k, .36, .02, -1); k.g.restore(); }), 0, 0, -.06); g.tuch = gruppe(g, 0, .5, 0); put(g.tuch, card(3.9, 3.9, k => { const n = 8, R = 1.78, C = 1.85, P = i => [Math.cos(i / n * 6.2832 + .39) * R, C + Math.sin(i / n * 6.2832 + .39) * R]; for (let i = 0; i < n; i++) { const [a, b] = P(i), [c, d] = P(i + 1); k.cut([[0, C], [a, b], [(a + c) / 2 * .93, C + ((b + d) / 2 - C) * .93], [c, d]], i % 2 ? TUCH2 : TUCH, { edge: .04, jit: .01 }); } for (let i = 0; i < n; i++) k.line([[0, C], P(i)], '#7d1b12', .025); k.ell(0, C, .09, .09, '#8a5a34', { n: 10, edge: .02 }); k.rect(.52, 2.26, .5, .42, '#d9a441', { edge: .025 }); for (const x of [.6, .76, .92]) k.line([[x, 2.62], [x + .03, 2.76]], F.creme, .025); }), 0, 0, 0); } Q.steht.visible = true; Q.steht.tuch.rotation.z = 0; Q.steht.tuch.scale.setScalar(1); Q.steht.tuch.position.y = .5; if (zack) return; const t = Q.steht.tuch; fx.schirm(); return lauf(4, (p, i) => { const s = [.3, .8, 1.08, 1][i - 1]; t.scale.setScalar(s); t.position.y = .5 + (1 - s) * 1.8; }); // it opens around its middle
}
/* folded up in three steps, from both sides towards the stick. The boots that belong to it are gone at once: he shows his own */
export async function schirmFaltet() { const s = Q.steht; if (!s) return; s.children[0].visible = false; await lauf(4, (p, i) => { s.tuch.scale.set([.74, .46, .22, .1][i - 1], [1.02, 1.04, 1, .96][i - 1], 1); }); s.visible = false; s.children[0].visible = true; s.tuch.scale.setScalar(1); }
/* it bobs, because somebody behind it speaks */
export async function schirmWippt(zack) { const s = Q.steht; if (zack || !s) return; for (const r of [.07, -.05, .04, -.02, 0]) { s.tuch.rotation.z = r; s.tuch.position.y = .5 + Math.abs(r); await warte(.11); } s.tuch.position.y = .5; }

/* ---------- what somebody has in his hand ---------- */
/* Kowalke writes everything down. The tick is a mesh of its own: karte.haken.visible */
export function klemmbrettKarte(haken, titel = 'BODEN') { const g = gruppe({ add() { } }); put(g, card(1.3, 1.6, k => { k.rect(-.54, .05, 1.08, 1.36, '#a06a3c', { edge: .045 }); k.cut([[-.45, .12], [.45, .13], [.44, 1.2], [-.45, 1.19]], '#fffdf6', { edge: .015 }); k.rect(-.2, 1.2, .4, .2, '#9aa5ad', { edge: .025 }); k.dot(0, 1.33, .04, '#5c6a75'); k.text(titel, 0, .97, .17); k.line([[-.36, .9], [.36, .9]], '#b3a176', .02); k.rect(-.36, .52, .24, .24, '#fffdf6', { edge: .02 }); k.line([[-.02, .68], [.36, .69]], '#7a6a48', .03); k.line([[-.02, .57], [.26, .57]], '#7a6a48', .03); for (const y of [.38, .25]) k.line([[-.36, y], [.34 - y * .3, y + .01]], '#7a6a48', .025); }, { glow: '#ffffff', glowI: .16, px: 200 }), 0, 0, 0); g.haken = put(g, card(.8, .7, k => k.line([[-.2, .28], [-.08, .12], [.22, .56]], '#d5301f', .085), { cast: false, glow: '#ffffff', glowI: .2 }), -.22, .44, .02); g.haken.visible = !!haken; return g; }
/* a yellow helmet, wide enough for her hair. Origin at its lower edge */
export const helmKarte = () => card(2, 1, k => { k.kurve([[-.68, .16], [.68, .16], [.66, .52], [.36, .84], [-.36, .84], [-.66, .52]], '#ffcf2e'); k.kurve([[-.12, .2], [.12, .2], [.12, .88], [-.12, .88]], '#f2b61c', { edge: .02 }); for (const s of [-1, 1]) k.line([[s * .36, .26], [s * .32, .66]], '#e0a31a', .035); k.kurve([[-.86, .06], [.86, .06], [.8, .24], [-.8, .24]], '#f2b61c'); k.line([[-.5, .52], [-.34, .7]], 'rgba(255,255,255,.75)', .05); }, { glow: '#ffffff', glowI: .1 });
/* small, but it glitters. karte.glanz: visible or not, for a short flash */
export function schluesselKarte() { const g = gruppe({ add() { } }); put(g, card(.8, 1, k => { k.g.strokeStyle = '#c9cdd4'; k.g.lineWidth = .035; k.g.beginPath(); k.g.ellipse(0, .84, .11, .11, 0, 0, 7); k.g.stroke(); k.ell(0, .6, .17, .17, F.gold, { n: 14, edge: .025 }); k.dot(0, .6, .07, '#6b430c'); k.rect(-.04, .1, .08, .36, F.gold, { edge: .02, jit: .005 }); k.rect(.03, .1, .14, .07, F.gold, { edge: .02, jit: .005 }); k.rect(.03, .23, .1, .06, F.gold, { edge: .02, jit: .005 }); k.line([[-.1, .66], [-.05, .71]], '#fff6d0', .03); }, { glow: '#ffd27a', glowI: .35 }), 0, -.84, 0); g.glanz = put(g, card(.7, .7, k => k.cut(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.2832, q = i % 2 ? .07 : .3; return [Math.cos(a) * q, .35 + Math.sin(a) * q]; }), '#fffbe2', { edge: 0, shade: 0, jit: 0 }), { cast: false, glow: '#ffffff', glowI: .9 }), .12, -.5, .04); g.glanz.visible = false; return g; }
/* Kowalke's plate with one sandwich. Origin at its lower edge */
export const tellerKarte = (brot = true) => card(1.3, .8, k => { k.ell(0, .15, .55, .12, '#e9f0f2', { edge: .03, n: 26 }); k.ell(0, .17, .38, .065, '#c4d2d6', { edge: 0, n: 22 }); if (!brot) return; k.kurve([[-.34, .17], [.34, .17], [.38, .34], [0, .52], [-.38, .34]], '#b5722c', { edge: .025 }); k.line([[-.3, .3], [.3, .3]], F.gelb, .055); k.line([[-.28, .24], [-.1, .21], [.08, .25], [.28, .22]], '#5f9a45', .04); k.line([[-.2, .4], [-.08, .44]], 'rgba(255,240,200,.6)', .025); }, { glow: '#ffffff', glowI: .1 });
export const brotKarte = () => card(1, .6, k => { k.kurve([[-.34, .06], [.34, .06], [.38, .24], [0, .44], [-.38, .24]], '#b5722c', { edge: .03 }); k.line([[-.3, .19], [.3, .19]], F.gelb, .055); k.line([[-.28, .13], [-.1, .1], [.08, .14], [.28, .11]], '#5f9a45', .04); });

/* ---------- the view down, and where the voices come from ---------- */
export const blick = (z, zack) => { buehne(); return Bl.blick(z, zack); };
/* points on the screen for the tail of a speech bubble */
export const lochPunkt = () => Bl.offen() ? Bl.kopfPunkt() : B.punkt(PLATZ.loch[0], .12, o()?.gross.visible ? .3 : PLATZ.loch[1]);
export const tuerPunkt = () => B.punkt(PLATZ.tuer, 2.65, -2.4);
export { einTropfen };
const DACH = [-.35, 3.7, 15.6, -.35, 3, 0], benannt = (n, s) => Object.assign(s, { name: n });
/* stockwerk: the pointer over the lift. Hand these arrays to B.schuss as they are: 'blick' knows itself by its name */
export const SCHUSS_A = { dach: DACH, sessel: [-3.2, 4.1, 9.7, -3.2, 2, 0], tuer: [-6.35, 2.25, 2.4, -6.35, 2.3, -2.4], blick: benannt('blick', [...DACH]), schirm: [-1.35, 3.5, 11.6, -1.35, 3, .5], stockwerk: [5.4, 5.75, 4.4, 5.4, 4.95, -2.4] };
export const zustand = () => { const r = o(); return r ? { tuer: r.blatt.rotation.y ? 1 : 0, rot: +r.besetzt.visible, lift: r.liftAuf ?? 0, loch: r.gross.visible ? 'gross' : r.klein.visible ? 'klein' : 'zu', knack: Q.knack ?? 0, kissen: Q.kissen?.visible ? 'loch' : Q.lehne?.visible ? 'lehne' : '', eimer: +!!Q.eimer?.visible, mantel: +!!Q.mantel?.visible, sitzt: +!!Q.schoss?.visible, schirm: +!!Q.steht?.visible, blick: Bl.zustand(), zeigt: r.zeigt.toFixed(2) } : {}; };
