// Episode 10: what the figures wear, carry and stand on when they do not stand. Cards only; who gets them and when is in regie10.js.
import * as T from 'three';
import { card, put, gruppe, F } from './papier.js';
import { schein } from './dachort.js';

const J = '#2b3f6b';
const neu = () => new T.Group();

/* ---------- light of the torch ---------- */
/* the disc where it falls; origin in its middle */
export const fleck = () => { const m = schein(3, 3, k => { const G = k.g, l = G.createRadialGradient(0, 1.5, .1, 0, 1.5, 1.45); l.addColorStop(0, 'rgba(255,232,170,.5)'); l.addColorStop(.7, 'rgba(255,220,140,.36)'); l.addColorStop(.85, 'rgba(255,205,120,.12)'); l.addColorStop(1, 'rgba(255,200,110,0)'); G.fillStyle = l; G.fillRect(-1.5, 0, 3, 3); }); m.geometry.translate(0, -1.5, 0); return m; };
/* the way there: one long and one wide at its far end, origin at the lamp, pointing right */
export const strahl = () => { const m = schein(1, 1, k => { const G = k.g, l = G.createLinearGradient(-.5, 0, .5, 0); l.addColorStop(0, 'rgba(255,232,170,.34)'); l.addColorStop(.75, 'rgba(255,220,140,.12)'); l.addColorStop(1, 'rgba(255,210,120,.02)'); G.fillStyle = l; G.beginPath(); G.moveTo(-.5, .44); G.lineTo(-.5, .56); G.lineTo(.5, .98); G.lineTo(.5, .02); G.fill(); }); m.geometry.translate(.5, -.5, 0); return m; };
/* the same torch as Brömmel's, for the other hand and for the statue. s -1: points to the left. Origin where the hand holds it */
export const lampe = s => { const m = card(1.3, .7, k => { k.g.scale(s, 1); k.cut([[-.5, .22], [.12, .22], [.36, .08], [.42, .08], [.42, .6], [.36, .6], [.12, .46], [-.5, .46]], F.tusche); k.rect(.4, .1, .07, .48, F.gelb, { edge: 0 }); }); m.geometry.translate(s * .16, -.34, 0); return m; };

/* ---------- caps ---------- */
/* Brömmel's cap, far too small on a head of marble */
export const muetzchen = () => card(2.4, 1.4, k => { k.kurve([[-.66, .3], [.7, .3], [1, .9], [.6, 1.28], [-.6, 1.28], [-.96, .9]], F.blau2); k.kurve([[-.82, .16], [0, .02], [.92, .14], [.78, .42], [-.7, .44]], F.tusche); k.ell(.02, .8, .2, .2, F.gelb, { n: 7 }); k.line([[-.62, .5], [.68, .48]], F.gold, .05); }, { px: 160 });
/* what he has under it */
export const haarkranz = () => card(1.8, 1, k => { for (const s of [-1, 1]) { k.kurve([[s * .5, .06], [s * .74, .1], [s * .78, .5], [s * .6, .62]], '#3b2018', { edge: .025 }); } for (const x of [-.12, .02, .16]) k.line([[x, .52], [x + .06, .82]], '#3b2018', .03); });

/* ---------- the mother, asleep ---------- */
/* striped socks over her shoes, seen from the front like the shoes; she lies, so they stick up beside the pillow */
export const ringelsocken = () => card(1.7, .9, k => { for (const s of [-1, 1]) { const p = k.kurve([[s * .03, .04], [s * .56, .04], [s * .5, .34], [s * .4, .74], [s * .04, .74]], '#fff1d2', { edge: .035 }); k.g.save(); k.g.clip(p); for (const [y, c] of [[.04, '#e0402b'], [.26, '#2f9aa0'], [.42, '#e0402b'], [.58, '#2f9aa0']]) k.flat(-.8, y, 1.6, .09, c); k.g.restore(); } }, { px: 200, glow: '#ffffff', glowI: .08 });
export const hausschuh = () => card(1, .6, k => { k.kurve([[-.4, .04], [.38, .04], [.44, .14], [.3, .3], [.02, .36], [-.12, .2], [-.4, .16]], '#b5472f'); k.kurve([[-.02, .22], [.12, .16], [.34, .2], [.28, .32], [.02, .38]], '#f3dcaa', { edge: .02 }); });
/* sitting on the edge of the bed: thighs towards us, shins straight down */
export const sitzBeine = () => card(1.9, 1.5, k => { for (const s of [-1, 1]) { k.cut([[s * .08, .2], [s * .42, .2], [s * .46, .95], [s * .06, .95]], J); k.kurve([[s * .03, .82], [s * .5, .8], [s * .56, 1.02], [s * .46, 1.26], [s * .05, 1.28]], '#34497a'); k.line([[s * .12, .9], [s * .44, .89]], '#1d2c4e', .025); k.kurve([[s * .04, .04], [s * .56, .04], [s * .44, .3], [s * .06, .32]], '#7d3f24'); } });
/* her arm across the child, from the right */
export const legtArm = () => card(2, .8, k => { k.kurve([[.86, .2], [.84, .52], [.1, .5], [-.4, .46], [-.4, .18], [.1, .16]], '#e08a1e'); k.line([[-.34, .2], [-.35, .46]], '#b5650f', .035); k.kurve([[-.36, .16], [-.36, .48], [-.6, .5], [-.8, .34], [-.62, .16]], F.haut, { edge: .03 }); });

/* ---------- the glass ---------- */
/* voll: 1, 2/3, 1/3, 0. Held level whatever the arm does; origin where the hand holds it */
export const glas = voll => { const m = card(.7, .9, k => { const w = y => .19 + y * .07; k.g.fillStyle = 'rgba(214,238,246,.5)'; k.g.beginPath(); k.g.moveTo(-w(0), .1); k.g.lineTo(w(0), .1); k.g.lineTo(w(1), .78); k.g.lineTo(-w(1), .78); k.g.fill(); if (voll > 0) { const h = .12 + voll * .52; k.cut([[-w(0) + .03, .13], [w(0) - .03, .13], [w(h) - .03, .13 + h], [-w(h) + .03, .13 + h]], '#6fb9e0', { edge: 0 }); k.line([[-w(h) + .04, .13 + h], [w(h) - .04, .13 + h]], '#dff6ff', .035); } k.g.strokeStyle = '#eefaff'; k.g.lineWidth = .045; k.g.beginPath(); k.g.moveTo(-w(1), .8); k.g.lineTo(-w(0), .1); k.g.lineTo(w(0), .1); k.g.lineTo(w(1), .8); k.g.stroke(); }, { px: 220, cast: false, glow: '#ffffff', glowI: .2 }); m.material.alphaTest = .2; m.geometry.translate(0, -.4, 0); return m; };

/* ---------- Brömmel ---------- */
/* an arm comes out of the crack: a sleeve and two fingers like tweezers. Origin at the shoulder end, on the right */
export function pinzette() { const g = neu(); const m = card(2.3, .8, k => { k.kurve([[1.05, .16], [1.05, .62], [.1, .6], [-.3, .56], [-.3, .22], [.1, .18]], F.blau); k.rect(-.36, .2, .1, .38, F.gold, { edge: .02 }); k.kurve([[-.34, .22], [-.34, .56], [-.6, .6], [-.72, .4], [-.6, .22]], F.haut2, { edge: .03 }); k.kurve([[-.6, .44], [-.6, .58], [-.98, .52], [-1.06, .42], [-.98, .42]], F.haut2, { edge: .025 }); k.kurve([[-.6, .22], [-.6, .34], [-.98, .34], [-1.06, .36], [-.98, .22]], F.haut2, { edge: .025 }); }); m.geometry.translate(-1.05, -.4, 0); g.add(m); g.spitze = gruppe(g, -2.08, -.02, .05); return g; }
/* the tip of his tongue helps with the tick */
export const zunge = () => card(.4, .3, k => k.kurve([[-.1, .2], [-.12, .1], [0, .03], [.1, .09], [.08, .2]], '#e0566a', { edge: .02 }), { cast: false });
/* the corner of a sock that looks out of a pocket */
export const zipfel = () => card(.5, .5, k => { const p = k.kurve([[-.12, .04], [.12, .04], [.15, .3], [.02, .4], [-.14, .32]], '#e0402b', { edge: .03 }); k.g.save(); k.g.clip(p); k.flat(-.3, .2, .6, .08, F.gelb); k.g.restore(); }, { px: 200 });
/* the hero's hair after a night on a pillow: one side is flat, the other stands */
export const plattesHaar = () => card(2, 1.5, k => k.cut([[-.62, .25], [-.66, .7], [-.6, .98], [-.44, 1.1], [-.1, 1.14], [.2, 1.12], [.42, 1.3], [.46, 1.14], [.7, 1.34], [.66, 1.04], [.92, 1.0], [.7, .72], [.65, .25], [.5, .55], [.3, .45], [.12, .6], [-.08, .42], [-.3, .58], [-.5, .5]], F.haar));
