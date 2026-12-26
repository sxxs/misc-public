// Episode 11: what Kurz has beside her while she is on the telephone. Seen twice, very close, and only her hand is in the picture: a small traffic light buckled up on the passenger seat, its lamp glass taken off, a bag of tools, a screwdriver. She sits on the left, at the wheel, and that is where the light of her head lamp comes from.
// It explains "Ich warte Ampeln" before anybody has to. Stands by itself behind the inn (x 56) and is drawn only while the shot tasche11 shows it.
import { card, put, gruppe, reseed } from './papier.js';
import { rund, innen, hell, hof, klar } from './pappe11.js';
import { fx } from './ton.js';

const X = 56, GRAU = '#8f999f', GRAU2 = '#69747b', HAUT = '#a9683f', HAUT2 = '#8c5230';
export function tasche(g) {
  reseed(1501); const G = gruppe(g, X, 0, 0); G.visible = false;
  put(G, card(8, 5, k => {
    k.flat(-4, 0, 8, 5, '#c3ced4'); rund(k, -3.6, 2.35, 3.0, 2.3, .3, '#fffaf0', { edge: .05 }); const p = rund(k, -3.48, 2.47, 2.76, 2.06, .24, '#bfe3ee', { edge: 0 }); innen(k, p, () => { k.kurve([[-4, 2.3], [-.5, 2.3], [-.5, 3.0], [-1.6, 3.3], [-2.6, 3.02], [-4, 3.25]], '#8fbf8f', { edge: .03, shade: 0 }); }); // the window: meadow and sky, she stands in the same queue
    rund(k, -1.15, .5, 2.7, 4.2, .4, '#6d7b86', { edge: .06 }); for (const x of [-.55, .2, .95]) k.line([[x, 1.5], [x, 4.4]], '#5c6973', .04); rund(k, -3.9, -.1, 7.8, 1.12, .22, '#5f6d78', { edge: .06 });
  }, { px: 110, cast: false }), 0, 0, -.5);
  put(G, card(1.7, 3.2, k => { k.rect(-.42, .02, .84, .16, '#d9a13a', { edge: .03 }); rund(k, -.5, .16, 1.0, 2.7, .2, '#3c454c', { edge: .06 }); rund(k, -.41, .26, .82, 2.5, .15, '#2b3238', { edge: 0 }); for (const [y, c, d] of [[2.32, '#5b1f1c', '#7c3a34'], [1.5, '#4d421d', '#6a5d30'], [.68, '#1f4030', '#365c49']]) { k.dot(0, y, .35, '#1a1f23'); k.dot(0, y, .31, c); k.dot(-.09, y + .11, .07, d); } }, { px: 170, cast: false }), .2, .85, 0);
  put(G, card(.6, .6, k => { k.cut([[-.28, .1], [.28, .06], [.28, .5], [-.28, .46]], '#3c454c', { edge: .04 }); k.dot(-.08, .28, .12, '#d5dadd'); k.line([[-.17, .2], [.01, .36]], '#59636a', .035); }, { px: 200, cast: false }), -.45, 2.05, .02); // the flap on its side, and the screw everything hangs on
  const loch = gruppe(G, .2, 3.17, .025); put(loch, card(.9, .9, k => { k.dot(0, .45, .33, '#1a1f23'); k.dot(0, .45, .24, '#4a545b'); k.line([[-.16, .32], [.02, .45]], '#b9803a', .035); k.dot(.03, .47, .13, '#e9e4d2'); k.line([[-.03, .44], [.02, .52], [.06, .44], [.1, .5]], '#6b6256', .02); }, { px: 200, cast: false }), 0, -.45, 0);
  const glas = put(G, card(.9, .9, k => { k.dot(0, .45, .36, '#c9d0d4'); k.dot(0, .45, .3, '#7c3a34'); k.dot(-.09, .56, .08, '#c08a80'); }, { px: 200, cast: false }), 1.35, .72, .42); // its lamp glass lies beside it, against the bag
  put(G, klar(card(4.2, 3.4, k => { const l = k.g.createLinearGradient(-2, 3, 1.4, 1.3); l.addColorStop(0, 'rgba(255,196,92,.6)'); l.addColorStop(1, 'rgba(255,196,92,.12)'); k.g.fillStyle = l; k.g.beginPath(); k.g.moveTo(-2, 3.2); k.g.lineTo(1.2, 2.5); k.g.quadraticCurveTo(1.7, 1.4, 1.0, .3); k.g.closePath(); k.g.fill(); }, { px: 90, cast: false })), -1.0, 1.0, .3); // her head lamp
  put(G, card(3, 2.4, k => { k.g.strokeStyle = '#2b3238'; k.g.lineWidth = .2; k.g.beginPath(); k.g.arc(-.35, 1.0, .92, 0, Math.PI * 2); k.g.stroke(); k.g.lineWidth = .12; k.g.beginPath(); k.g.moveTo(-.35, 1.0); k.g.lineTo(.5, .85); k.g.stroke(); k.dot(-.35, 1.0, .24, '#3c454c'); }, { px: 120, cast: false }), -2.75, .35, .35); // the wheel she sits at
  const an = gruppe(G, .2, 3.17, .03); hell(put(an, card(.9, .9, k => { k.dot(0, .45, .34, '#e22718'); k.dot(0, .45, .28, '#ff3b26'); k.dot(-.02, .47, .17, '#ff6a4c'); k.dot(-.1, .56, .07, '#ffd0bf'); }, { px: 200 }), 0, -.45, 0)); put(an, hof(1.2, '255,52,30', .7), 0, 0, .05);
  put(G, card(3, 3.4, k => { k.line([[1.1, 2.3], [-.72, .42]], 'rgba(30,34,40,.35)', .19); k.line([[1.1, 2.34], [-.72, .46]], '#d9dfe2', .15); rund(k, -.92, .22, .36, .36, .06, '#33383d', { edge: .03 }); }, { px: 120, cast: false }), .2, .75, .12); // its belt, properly fastened
  put(G, card(2.6, 2.4, k => { // the bag with the same sign as on her car
    for (const [x, h, c, w] of [[-.7, 2.0, '#d9a13a', .15], [-.42, 1.75, '#5aa58f', .15], [.62, 1.95, '#d9a13a', .13]]) { k.line([[x, 1.0], [x + .03, h - .42]], '#aeb7bc', .06); rund(k, x - w / 2 + .03, h - .45, w, .45, .06, c, { edge: .028 }); }
    k.kurve([[-.18, 1.0], [.1, 1.0], [.12, 1.6], [.32, 1.8], [.26, 2.08], [.08, 1.86], [-.1, 1.86], [-.28, 2.08], [-.34, 1.8], [-.14, 1.6]], '#aeb7bc', { edge: .03 }); // a spanner
    k.g.strokeStyle = '#6f4c2b'; k.g.lineWidth = .1; k.g.beginPath(); k.g.arc(0, 1.05, .62, 0, Math.PI); k.g.stroke(); k.cut([[-1.05, .06], [1.05, .06], [1.14, 1.12], [-1.14, 1.12]], '#a9713f', { edge: .05 }); k.line([[-1.08, .98], [1.08, .98]], '#7d5230', .05); rund(k, -.36, .24, .72, .62, .06, '#d5dee3', { edge: .025 }); k.cut([[.06, .8], [.16, .8], [.06, .6], [.2, .6], [-.1, .3], [-.02, .5], [-.16, .5]], '#f0a63a', { edge: .012 });
  }, { px: 150, cast: false }), 2.0, .5, .25);
  // the hand with the screwdriver comes from the wheel, drawn the other way round. It turns on its wrist, twelve times a second
  const H = gruppe(G, -.55, 2.33, .4); H.scale.x = -1; const schr = gruppe(H, 0, 0, 0); put(schr, card(1.5, .4, k => { k.rect(-.72, .16, .74, .07, '#c9d0d4', { edge: .02 }); rund(k, 0, .07, .6, .25, .08, '#d9a13a', { edge: .03 }); k.line([[.08, .2], [.5, .2]], '#a87420', .03); }, { px: 190, cast: false }), .72, -.2, 0);
  put(H, card(3.4, 1.6, k => { k.kurve([[-.55, .46], [.2, .3], [1.6, .1], [1.6, 1.25], [.2, 1.12], [-.5, .98]], GRAU, { edge: .05 }); k.rect(-.66, .42, .24, .6, GRAU2, { edge: .03 }); k.kurve([[-.62, .5], [-1.0, .42], [-1.3, .55], [-1.32, .84], [-1.0, .98], [-.62, .92]], HAUT, { edge: .035 }); for (const y of [.56, .7, .84]) k.line([[-1.28, y], [-1.02, y + .01]], HAUT2, .025); }, { px: 170, cast: false }), 2.22, -.72, .05);
  let wie = 'schraubt', n0 = 0, bald = null; const DREH = [0, .3, .6, .8], setz = w => { wie = w; bald = null; const gut = w === 'leuchtet'; an.visible = gut; loch.visible = glas.visible = !gut; H.position.x = gut ? -1.3 : -.55; H.rotation.z = gut ? .22 : .08; schr.scale.y = 1; }; setz(wie);
  return { g: G, shot: X,
    zeigt: an => { G.visible = !!an; n0 = 0; }, /* schraubt: it is being repaired | leuchtet: it is well again, and what does it show? */
    setz: (w, zack) => { if (w === 'leuchtet' && wie !== w && !zack) fx.klack(.2); setz(w); },
    tick: () => { if (!G.visible) return; n0++; if (wie !== 'schraubt') return; const n = n0 % 26, q = n < 8 ? n / 2 | 0 : n < 11 ? 3 : n < 19 ? (n - 11) / 2 | 0 : 3; if (n === 1 || n === 12) fx.knarz?.(.35); schr.scale.y = 1 - DREH[Math.min(3, q)] * .75; H.rotation.z = .08 + DREH[Math.min(3, q)] * .16; }, // two quarter turns, then a look
    gleich: w => { bald = w; }, zustand: () => bald ?? wie, zurueck: () => { G.visible = false; setz('schraubt'); } };
}
