// Act 2: the ten people from the ten cars, made of cardboard. Five stand by themselves, five more on cards behind them. They act as one block and then stand still: nothing moves in this crowd by itself, not even a breath.
// A person is at most five cards: trunk, head, face, arm in two parts. The faces are small and are drawn when they are needed for the first time.
import * as T from 'three';
import { card, put, gruppe, F } from './papier.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), TINTE = '#4c0f1d';
export const loeffelKarte = () => { const m = card(.5, 1, k => { k.line([[0, .08], [0, .6]], '#7d5a35', .085); k.line([[0, .08], [0, .6]], '#dfe5e8', .055); k.ell(0, .74, .12, .17, '#dfe5e8', { edge: .028 }); k.dot(-.03, .77, .04, '#fff', .07); }, { px: 170 }); m.geometry.translate(0, -.16, 0); return m; };

/* S: height of the shoulders, b: half their width, B: half the belly, c: coat, c2: its dark side, t: trousers or stockings, h: skin, h2: its shadow, hh: hair. No red anywhere: that belongs to the light */
export const LEUTE = [
  { art: 'kompott', S: 2.42, b: .52, B: .62, c: '#8fa58a', c2: '#6b8268', t: '#c9b48e', h: '#eab890', h2: '#d39a72', hh: '#8a7564', rock: 1 },
  { art: 'lappen', S: 2.5, b: .6, B: .6, c: '#c2ab84', c2: '#9c8762', t: '#6d6a62', h: '#dba67c', h2: '#c1875c', hh: '#4d4038' },
  { art: 'dutt', S: 2.72, b: .4, B: .42, c: '#7f97b0', c2: '#5e7690', t: '#4f5d70', h: '#8d5a3b', h2: '#73452b', hh: '#2a2228', rock: 1 },
  { art: 'hut', S: 2.24, b: .6, B: .84, c: '#c49a3c', c2: '#987526', t: '#6b6357', h: '#f0c4a0', h2: '#d8a27c', hh: '#d8d4c8' },
  { art: 'kopfhoerer', S: 2.44, b: .42, B: .4, c: '#8d9298', c2: '#6c7278', t: '#3f4a5f', h: '#c98f64', h2: '#ad744b', hh: '#332a30' },
  { art: 'tuch', S: 2.3, b: .46, B: .54, c: '#a59a86', c2: '#82786a', t: '#5d5a56', h: '#e3b08a', h2: '#c99068', hh: '#7f97b0', rock: 1 },
  { art: 'bart', S: 2.6, b: .56, B: .56, c: '#74889c', c2: '#586b7e', t: '#4a4d52', h: '#a56f49', h2: '#8a5835', hh: '#38302e' },
  { art: 'zopf', S: 2.46, b: .44, B: .46, c: '#c7b27a', c2: '#a08c56', t: '#5f6d62', h: '#f2caa8', h2: '#dba884', hh: '#a8824a' },
  { art: 'kappe', S: 2.5, b: .54, B: .58, c: '#8b9b86', c2: '#6a7b66', t: '#6a6458', h: '#d69c70', h2: '#bb7f54', hh: '#6d7f94' },
  { art: 'oma', S: 2.16, b: .46, B: .56, c: '#9a93a6', c2: '#7a7388', t: '#8a8578', h: '#efc2a0', h2: '#d8a07c', hh: '#e4e2da', rock: 1 }
];
/* ---------- drawings. x, y: middle of the shoulders; also for whoever wants to put somebody small on a card of his own ---------- */
const NEBEN = (x, y) => (pts => pts.map(([a, b]) => [x + a, y + b]));
/* the trunk hangs down from the shoulders. sitzt 0: standing, 1: only what is seen through the window of a car, both hands on the wheel, 2: in the grass, 3: on a chair for six-year-olds, knees at the ears */
const SITZT = { 2: 1.2, 3: 1.5 };
export function rumpfBild(k, i, x, y, sitzt = 0, o = {}) {
  const L = LEUTE[i], q = NEBEN(x, y), S = L.S, b = L.b, B = L.B, hand = (hx, hy) => k.ell(x + hx, y + hy, .125, .12, L.h, { edge: .028, n: 11 });
  if (sitzt === 1) { // y 0 of the card is the lower edge of the window, .26 below the shoulders: a bit of coat, both hands on the edge
    k.kurve(q([[-b - .1, -.5], [b + .1, -.5], [b + .1, -.16], [b * .7, .02], [-b * .7, .02], [-b - .1, -.16]]), L.c); kragen(k, i, x, y); k.line(q([[b * .7, -.02], [-b * .4, -.4]]), '#3b454d', .1); if (o.rad) return; if (!o.eine) hand(b + .02, -.17); hand(-b - .02, -.17); return;
  }
  if (sitzt === 2) { // legs out to the front, soles towards us
    const u = -1.18; k.kurve(q([[-B, u], [B, u], [B + .02, -.7], [b, -.16], [b * .5, .02], [-b * .5, .02], [-b, -.16], [-B - .02, -.7]]), L.c); kragen(k, i, x, y); knoepfe(k, i, x, y);
    for (const s of [-1, 1]) { k.kurve(q([[s * .06, u - .02], [s * .7, u - .02], [s * .78, u + .22], [s * .5, u + .4], [s * .08, u + .3]]), L.t, { edge: .032 }); if (o.barfuss) { k.ell(x + s * .42, y + u + .12, .16, .19, L.h, { edge: .028 }); for (let z = 0; z < 4; z++) k.dot(x + s * (.31 + z * .075), y + u + .31, .035, L.h2); if (s > 0) for (const e of [.9, 1.12]) { k.kurve(q([[e - .1, u - .02], [e + .1, u - .02], [e + .1, u + .16], [e + .04, u + .3], [e - .07, u + .28]]), '#5a4838', { edge: .026 }); k.ell(x + e, y + u + .2, .05, .06, '#2f231a', { n: 9, edge: 0 }); } } else k.ell(x + s * .42, y + u + .12, .17, .2, '#5a4838', { edge: .03 }); }
    k.kurve(q([[-b - .05, -.24], [-b + .1, -.12], [-b + .16, -.7], [-.26, -.86], [-.28, -1], [-b - .02, -.92]]), L.c2, { edge: .03 }); hand(-.2, -.92); return;
  }
  if (sitzt === 3) {
    const h = HOLZ3; for (const s of [-1, 1]) k.line(q([[s * .4, -1.0], [s * .47, -1.47]]), '#5c7d92', .07); k.kurve(q([[-B * .92, -1.0], [B * .92, -1.0], [B, -.7], [b, -.18], [b * .5, .02], [-b * .5, .02], [-b, -.18], [-B, -.7]]), L.c); kragen(k, i, x, y); knoepfe(k, i, x, y, -.9); k.rect(x - .5, y - 1.06, 1, .12, h, { edge: .026 });
    for (const s of [-1, 1]) { k.kurve(q([[s * .16, -1.38], [s * .42, -1.38], [s * .72, -.52], [s * .68, -.16], [s * .46, -.06], [s * .3, -.22], [s * .24, -.6]]), L.t, { edge: .034 }); k.line(q([[s * .32, -1.2], [s * .5, -.5]]), 'rgba(0,0,0,.14)', .022); k.kurve(q([[s * .08, -1.48], [s * .5, -1.48], [s * .46, -1.3], [s * .3, -1.24], [s * .1, -1.28]]), '#54463a', { edge: .03 }); }
    k.kurve(q([[-b - .04, -.2], [-b + .1, -.1], [-.5, -.34], [-.62, -.44], [-b - .14, -.5]]), L.c2, { edge: .028 }); hand(-.56, -.3); return;
  }
  for (const s of [-1, 1]) { k.cut(q([[s * .06, .14 - S], [s * .27, .14 - S], [s * .31, 1.15 - S], [s * .03, 1.15 - S]]), L.t, { edge: .035 }); k.kurve(q([[s * .01, .02 - S], [s * .44, .02 - S], [s * .3, .24 - S], [s * .05, .23 - S]]), '#54463a', { edge: .032 }); }
  const u = (L.rock ? .62 : 1) - S; k.kurve(q([[-B * (L.rock ? 1.12 : .96), u], [B * (L.rock ? 1.12 : .96), u], [B, (u - .5) / 2], [b, -.2], [b * .5, .02], [-b * .5, .02], [-b, -.2], [-B, (u - .5) / 2]]), L.c); kragen(k, i, x, y); knoepfe(k, i, x, y, u);
  /* the left arm belongs to the card. In front of the belly it holds what makes this person this person */
  const arm = (hx, hy) => { k.kurve(q([[-b + .06, -.1], [-b - .1, -.2], [-B - .14, -.75], [hx - .02, hy - .1], [hx, hy + .12], [-B + .08, -.7]]), L.c2, { edge: .03 }); };
  if (L.art === 'kompott') { const z = q([[-.5, -.98], [.44, -.98]]); for (const [gx, c] of [[-.32, '#c98a3a'], [-.03, '#8f9a4a'], [.26, '#7a6488']]) { k.rect(x + gx - .125, y - .98, .25, .34, c, { edge: .022 }); k.rect(x + gx - .13, y - .68, .26, .09, '#f3e6c8', { edge: .018 }); k.line([[x + gx - .07, y - .92], [x + gx - .07, y - .74]], 'rgba(255,255,255,.5)', .03); } k.rect(z[0][0], y - 1.2, .94, .32, '#b58a55', { edge: .035 }); k.line([[x - .46, y - 1.04], [x + .4, y - 1.04]], '#8a643a', .02); arm(-.42, -1.05); hand(-.4, -1.02); }
  else if (L.art === 'lappen') { arm(-.5, -1.16); k.kurve(q([[-.72, -1.7], [-.6, -1.62], [-.46, -1.72], [-.3, -1.6], [-.34, -1.16], [-.66, -1.14]]), '#e6dcc0', { edge: .028 }); for (const d of [0, .14, .28]) k.line(q([[-.66 + d, -1.2], [-.64 + d, -1.6]]), '#7f97b0', .022); hand(-.5, -1.16); }
  else { arm(-B - .02, -1.16); hand(-B - .01, -1.2); if (L.art === 'dutt') { k.line(q([[b * .7, -.08], [-B, -1.0]]), '#54463a', .05); } if (L.art === 'oma') { k.kurve(q([[-B - .22, -1.66], [-B + .24, -1.66], [-B + .28, -1.34], [-B - .26, -1.34]]), '#6d6a62', { edge: .028 }); } }
}
const kragen = (k, i, x, y) => { const L = LEUTE[i], q = NEBEN(x, y); k.rect(x - .14, y - .06, .28, .2, L.h2, { edge: .02 }); if (L.art === 'kopfhoerer') { k.kurve(q([[-.34, .04], [-.1, -.14], [.1, -.14], [.34, .04], [.3, .14], [0, .02], [-.3, .14]]), L.c2, { edge: .025 }); for (const s of [-1, 1]) k.line(q([[s * .09, -.1], [s * .1, -.4]]), F.creme, .025); } else if (L.art === 'hut' || L.art === 'lappen') { k.cut(q([[-.2, .05], [0, -.14], [-.24, -.2]]), F.creme, { edge: .02 }); k.cut(q([[.2, .05], [0, -.14], [.24, -.2]]), F.creme, { edge: .02 }); } else if (L.art === 'dutt') { for (const a of [-.16, -.08, 0, .08, .16]) k.dot(x + a, y - .12 + a * a * 3, .035, F.creme); } else k.kurve(q([[-.2, .05], [0, -.1], [.2, .05], [.16, -.06], [0, -.18], [-.16, -.06]]), L.c2, { edge: .018 }); };
const knoepfe = (k, i, x, y, u = -1.1) => { const L = LEUTE[i]; if (L.art === 'dutt' || L.art === 'kopfhoerer') { if (L.art === 'kopfhoerer') k.kurve([[x - .26, y - .98], [x + .26, y - .98], [x + .2, y - .68], [x - .2, y - .68]], L.c2, { edge: .02 }); return; } k.line([[x, y - .2], [x, y + u + .1]], L.c2, .024); for (let a = -.36; a > Math.max(u, -1.1) + .14; a -= .28) k.dot(x + .07, y + a, .034, L.c2); if (L.art === 'hut') { k.line([[x - .3, y - .72], [x - .02, y - .8], [x + .1, y - .62]], '#f0d47a', .025); } };
const HOLZ3 = '#c98a45';
/* seen from behind: the back of a head, and a person who sits on a chair or stands. x, y as above */
export function kopfHinten(k, i, x, y) {
  const L = LEUTE[i], a = L.art, q = NEBEN(x, y), H = L.hh; k.rect(x - .15, y - .16, .3, .3, L.h2, { edge: .02 }); kopfOhne(k, i, x, y); const o = ['hut', 'kappe'].includes(a) ? .84 : 1.02;
  if (a === 'lappen') { k.kurve(q([[-.34, .06], [0, -.05], [.34, .06], [.49, .5], [.4, .92], [0, 1.08], [-.4, .92], [-.49, .5]]), L.h, { edge: 0 }); k.kurve(q([[-.36, .1], [0, .0], [.36, .1], [.5, .5], [.46, .72], [0, .5], [-.46, .72], [-.5, .5]]), H, { edge: .028 }); return; }
  k.kurve(q([[-.36, .06], [0, -.04], [.36, .06], [.52, .5], [.44, o - .1], [0, o + (o > 1 ? .1 : 0)], [-.44, o - .1], [-.52, .5]]), H, { edge: .03 }); for (const s of [-.24, 0, .24]) k.line(q([[s, o - .2], [s * 1.25, .16]]), 'rgba(255,255,255,.12)', .03);
  if (a === 'zopf') { k.line(q([[0, .9], [0, .3]]), 'rgba(70,45,20,.4)', .03); for (const [b, c] of [[0, .16], [0, -.06], [0, -.28]]) k.ell(x + b, y + c, .14, .15, H, { n: 9, edge: .025 }); } if (a === 'dutt') k.ell(x, y + 1.0, .27, .26, H, { n: 14, edge: .03 }); if (a === 'tuch') k.cut(q([[-.3, .1], [.3, .1], [0, -.34]]), H, { edge: .028 }); if (a === 'kopfhoerer') for (const s of [-1, 1]) k.ell(x + s * .53, y + .54, .11, .19, '#7f97b0', { n: 12, edge: .03 });
}
export function rueckenBild(k, i, x, y, sitzt) {
  const L = LEUTE[i], q = NEBEN(x, y), { S, b, B } = L; if (sitzt) { for (const s of [-1, 1]) k.kurve(q([[s * .5, -1.0], [s * .78, -.7], [s * .8, -.3], [s * .62, -.22], [s * .44, -.6]]), L.t, { edge: .03 }); k.kurve(q([[-B, -1.0], [B, -1.0], [B, -.7], [b, -.18], [b * .5, .04], [-b * .5, .04], [-b, -.18], [-B, -.7]]), L.c); }
  else { for (const s of [-1, 1]) { k.cut(q([[s * .06, .14 - S], [s * .27, .14 - S], [s * .31, 1.15 - S], [s * .03, 1.15 - S]]), L.t, { edge: .035 }); k.kurve(q([[s * .04, .02 - S], [s * .34, .02 - S], [s * .32, .24 - S], [s * .06, .24 - S]]), '#54463a', { edge: .03 }); } const u = (L.rock ? .62 : 1) - S; k.kurve(q([[-B * 1.02, u], [B * 1.02, u], [B, (u - .5) / 2], [b, -.2], [b * .5, .04], [-b * .5, .04], [-b, -.2], [-B, (u - .5) / 2]]), L.c); for (const s of [-1, 1]) k.kurve(q([[s * (b - .06), -.12], [s * (b + .08), -.2], [s * (B + .16), -.75], [s * (B + .06), -1.18], [s * (B - .1), -1.14], [s * (B - .06), -.7]]), L.c2, { edge: .03 }); }
  k.line(q([[0, -.24], [0, sitzt ? -.95 : -1.1]]), L.c2, .024); kopfHinten(k, i, x, y + .04);
}
/* head without a face. x, y: its chin. About 1.3 high with everything on it */
export function kopfOhne(k, i, x, y) {
  const L = LEUTE[i], q = NEBEN(x, y), a = L.art, H = L.hh, breit = a === 'hut' ? 1.14 : a === 'dutt' || a === 'kopfhoerer' ? .92 : 1, hoch = a === 'dutt' ? 1.06 : 1;
  if (a === 'kompott') k.kurve(q([[-.58, .1], [-.3, .16], [.3, .16], [.58, .1], [.72, .42], [.62, .7], [.6, 1.0], [.3, 1.22], [0, 1.26], [-.3, 1.22], [-.6, 1.0], [-.62, .7], [-.72, .42]]), H); if (a === 'dutt') { k.ell(x, y + 1.4, .27, .24, H, { n: 14 }); k.kurve(q([[-.5, .4], [.5, .4], [.5, .94], [0, 1.24], [-.5, .94]]), H); k.line(q([[-.18, 1.42], [0, 1.5], [.18, 1.4]]), '#5a4a50', .02); }
  if (a === 'tuch') k.kurve(q([[-.5, -.02], [0, -.16], [.5, -.02], [.66, .5], [.5, 1.02], [0, 1.24], [-.5, 1.02], [-.66, .5]]), H); if (a === 'zopf') { k.kurve(q([[-.5, .36], [.5, .36], [.54, .9], [0, 1.22], [-.54, .9]]), H); for (const [bx, by] of [[.58, .42], [.64, .2], [.62, -.02]]) k.ell(x + bx, y + by, .13, .14, H, { n: 9, edge: .025 }); }
  if (a === 'oma') for (const [bx, by] of [[-.48, .5], [-.5, .78], [-.3, 1.02], [0, 1.1], [.3, 1.02], [.5, .78], [.48, .5]]) k.ell(x + bx, y + by, .2, .19, H, { n: 12, edge: .03 });
  if (a !== 'tuch' && a !== 'kopfhoerer') for (const s of [-1, 1]) k.ell(x + s * .46 * breit, y + .48, .085, .13, L.h2, { n: 10, edge: .025 });
  k.kurve(q([[-.32 * breit, .04], [0, -.09], [.32 * breit, .04], [.5 * breit, .48], [.42 * breit, .95 * hoch], [0, 1.1 * hoch], [-.42 * breit, .95 * hoch], [-.5 * breit, .48]]), L.h); for (const s of [-1, 1]) k.dot(x + s * .3 * breit, y + .28, .085, 'rgba(214,90,60,.22)');
  if (a === 'kompott') k.kurve(q([[-.5, .62], [-.42, 1.0], [0, 1.18], [.42, 1.0], [.5, .62], [.3, .84], [-.06, .96], [-.34, .82]]), H, { edge: .03 }); if (a === 'lappen') { for (const s of [-1, 1]) k.kurve(q([[s * .36, .46], [s * .5, .5], [s * .5, .8], [s * .38, .82]]), H, { edge: .025 }); k.line(q([[-.12, .98], [.1, 1.0]]), 'rgba(255,255,255,.5)', .05); }
  if (a === 'dutt') k.kurve(q([[-.47, .66], [-.4, 1.0], [0, 1.16], [.4, 1.0], [.47, .66], [.24, .92], [0, .98], [-.24, .92]]), H, { edge: .03 }); if (a === 'hut') { for (const s of [-1, 1]) k.kurve(q([[s * .44, .44], [s * .58, .5], [s * .56, .8], [s * .44, .8]]), H, { edge: .025 }); k.kurve(q([[-.42, .9], [.42, .9], [.38, 1.28], [.16, 1.36], [0, 1.3], [-.16, 1.36], [-.38, 1.28]]), '#7d6b4c'); k.kurve(q([[-.76, .82], [0, .78], [.76, .82], [.72, .96], [0, .93], [-.72, .96]]), '#7d6b4c', { edge: .035 }); k.line(q([[-.4, .99], [0, .96], [.4, .99]]), '#4f5d70', .07); }
  if (a === 'kopfhoerer') { k.cut(q([[-.46, .6], [-.52, .9], [-.36, 1.14], [-.18, 1.08], [-.04, 1.26], [.14, 1.12], [.34, 1.18], [.5, .92], [.46, .6], [.3, .84], [.1, .74], [-.1, .88], [-.28, .74]]), H, { edge: .035 }); const G = k.g; for (const [c, w] of [['#7d5a35', .13], ['#c9b48e', .095]]) { G.strokeStyle = c; G.lineWidth = w; G.beginPath(); G.ellipse(x, y + .62, .54, .64, 0, .12, Math.PI - .12); G.stroke(); } for (const s of [-1, 1]) k.ell(x + s * .53, y + .54, .13, .2, '#7f97b0', { n: 12, edge: .032 }); }
  if (a === 'tuch') { k.kurve(q([[-.48, .5], [-.44, .98], [0, 1.18], [.44, .98], [.48, .5], [.34, .86], [0, .96], [-.34, .86]]), H, { edge: .025 }); for (const [bx, by] of [[-.38, .92], [0, 1.06], [.38, .92]]) k.dot(x + bx, y + by, .04, F.creme); } if (a === 'bart') { k.kurve(q([[-.48, .56], [-.44, .1], [0, -.24], [.44, .1], [.48, .56], [.34, .34], [0, .36], [-.34, .34]]), H, { edge: .03 }); k.cut(q([[-.47, .66], [-.44, 1.0], [-.1, 1.16], [.36, 1.08], [.47, .66], [.3, .9], [-.28, .88]]), H, { edge: .03 }); }
  if (a === 'zopf') k.kurve(q([[-.5, .58], [-.44, .98], [0, 1.16], [.44, .98], [.5, .58], [.2, .92], [-.1, .86], [-.34, .92]]), H, { edge: .03 }); if (a === 'kappe') { k.kurve(q([[-.48, .82], [.48, .82], [.46, 1.08], [.2, 1.24], [-.2, 1.24], [-.46, 1.08]]), H); k.kurve(q([[-.4, .78], [.4, .78], [.52, .88], [0, .94], [-.52, .88]]), '#56687c', { edge: .03 }); } if (a === 'oma') k.kurve(q([[-.48, .7], [-.3, 1.0], [0, 1.06], [.3, 1.0], [.48, .7], [.2, .9], [-.2, .9]]), H, { edge: .025 });
}
/* the face. kopf: where to, zu: eyes shut, mund: zu, laechel, offen. Thick lines: in the queue a head is a hand's breadth on the screen */
export function gesichtBild(k, i, x, y, kopf = 'vorn', zu = false, mund = 'zu') { const ernst = mund === 'ernst'; /* the look for somebody whose telephone rings in the cinema */
  const L = LEUTE[i], a = L.art, dx = kopf === 'l' ? -.075 : ['r', 'schraeg'].includes(kopf) ? .075 : 0, dy = ['hoch', 'schraeg'].includes(kopf) ? .07 : 0, X = x + dx, Y = y + dy, ey = Y + .56, r = .125;
  for (const s of [-1, 1]) { const ex = X + s * .185;
    if (zu) k.line([[ex - .1, ey + .01], [ex - .05, ey - .035], [ex + .05, ey - .035], [ex + .1, ey + .01]], F.tusche, .038); else { k.dot(ex, ey, r + .022, '#7d5a35', r * 1.1 + .022); k.dot(ex, ey, r, '#fffaf0', r * 1.1); const px = ex + (kopf === 'l' ? -.055 : ['r', 'schraeg'].includes(kopf) ? .055 : s * -.008), py = ey + (['hoch', 'schraeg'].includes(kopf) ? .062 : 0); k.dot(px, py, .062, F.tusche); k.dot(px + .02, py + .022, .016, '#fff'); if (a === 'kopfhoerer' || a === 'hut') { k.g.fillStyle = L.h2; k.g.beginPath(); k.g.ellipse(ex, ey, r + .01, r * 1.1 + .01, 0, .25, Math.PI - .25); k.g.fill(); } }
    k.line([[ex - .1, ey + (zu ? .13 : .2) + (ernst ? s < 0 ? .05 : -.05 : 0)], [ex + .1, ey + (zu ? .13 : .2) + (ernst ? s < 0 ? -.05 : .05 : s * -.012)]], ['oma', 'hut'].includes(a) ? '#a8a296' : a === 'tuch' ? '#7a5a40' : L.hh, .045); }
  if (a === 'dutt' || a === 'oma') { const G = k.g; G.strokeStyle = a === 'dutt' ? '#e0c27a' : '#6d6a62'; G.lineWidth = .032; for (const s of [-1, 1]) { G.beginPath(); G.arc(X + s * .185, ey, .165, 0, 7); G.stroke(); } k.line([[X - .03, ey + .02], [X + .03, ey + .02]], G.strokeStyle, .03); }
  k.kurve([[X - .07, Y + .3], [X + .07, Y + .3], [X + .09, Y + .38], [X + dx * .3, Y + .52], [X - .09, Y + .38]], L.h2, { edge: .016 }); if (a === 'lappen') k.kurve([[X - .3, Y + .2], [X - .1, Y + .32], [X + .1, Y + .32], [X + .3, Y + .2], [X + .1, Y + .22], [X - .1, Y + .22]], L.hh, { edge: .02 });
  const m = Y + (a === 'lappen' ? .1 : .16); if (mund === 'offen') { k.dot(X, m, .1, TINTE, .125); k.dot(X, m - .05, .055, '#c9434a', .045); } else if (mund === 'laechel') { k.g.fillStyle = TINTE; k.g.beginPath(); k.g.ellipse(X, m + .06, .2, .15, 0, Math.PI, 0); k.g.fill(); k.flat(X - .15, m + .01, .3, .05, '#fffaf0'); k.line([[X - .23, m + .09], [X - .2, m + .06], [X + .2, m + .06], [X + .23, m + .09]], TINTE, .03); } else k.line([[X - .11, m + .015], [X, m], [X + .11, m + .015]], TINTE, .04);
}
/* a complete head on somebody else's card (the far cars). s: size */
export function kopfBild(k, i, x, y, s = 1, kopf = 'vorn', zu = false, mund = 'zu') { const G = k.g; G.save(); G.translate(x, y); G.scale(s, s); kopfOhne(k, i, 0, 0); gesichtBild(k, i, 0, 0, kopf, zu, mund); G.restore(); }

/* ---------- one arm that finds its place ---------- */
const O = .5, U = .62; /* upper arm, forearm to the middle of the hand */
function winkel(sx, sy, x, y) { const dx = x - sx, dy = y - sy, d = klemme(Math.hypot(dx, dy), .15, O + U - .002), a = Math.atan2(dx, -dy), s = dy > -.3 && dx > 0 ? -1 : 1, auf = Math.acos(klemme((O * O + d * d - U * U) / (2 * O * d), -1, 1)); return [a + s * auf, -s * (Math.PI - Math.acos(klemme((O * O + U * U - d * d) / (2 * O * U), -1, 1)))]; }
/* where the right hand goes, measured from the shoulders (middle), for each posture */
const ZIEL = L => ({ ab: [L.B + .06, -1.12], kopf: [.36, .9], nase: [.16, .52], zeig: [L.b + 1.05, .02], loeffel: [L.b * .55, -.76], brot: [.3, .02], lenkrad: [L.B, -1], hin: [L.b + .7, -.5] });
/* a whole arm drawn flat, for people who are one card. arm: a posture, or a place measured like ZIEL */
export const armBild = (k, i, x, y, arm) => { const L = LEUTE[i], sx = L.b - .04, [zx, zy] = Array.isArray(arm) ? arm : arm === 'zeig' ? [L.b + .62, .12] : ZIEL(L)[arm], [a, b] = winkel(sx, -.14, zx, zy), p = [x + sx, y - .14], e = [p[0] + Math.sin(a) * O, p[1] - Math.cos(a) * O], q = [e[0] + Math.sin(a + b) * U, e[1] - Math.cos(a + b) * U]; for (const [c, w] of [['#7d5a35', .31], [F.pappe, .295], [L.c2, .235]]) k.line([p, e, [q[0] * .85 + e[0] * .15, q[1] * .85 + e[1] * .15]], c, w); if (arm === 'loeffel') { k.line([[q[0], q[1] - .05], [q[0], q[1] + .46]], '#7d5a35', .085); k.line([[q[0], q[1] - .05], [q[0], q[1] + .46]], '#dfe5e8', .055); k.ell(q[0], q[1] + .58, .12, .17, '#dfe5e8', { edge: .028 }); } k.ell(q[0], q[1], .13, .125, L.h, { edge: .028, n: 11 }); };
export const ARM11 = ['ab', 'kopf', 'nase', 'zeig', 'loeffel', 'brot', 'lenkrad', 'hin'];

/* ---------- the crowd ---------- */
export function leute(parent, ab = 0) { // ab 5: the other five, as people of their own
  const g = gruppe(parent), M = { g, p: [], hinten: null }; let zaehl = 0;
  const lazy = (halter, name, bau) => { const d = halter.karten ??= {}; for (const q in d) if (q.startsWith(name[0] + ':')) d[q].visible = false; const s = name.join(':'); (d[s] ??= bau()).visible = true; return d[s]; };
  const spring = u => { u.v = (u.v + (0 - u.y) * .5) * .5; u.y += u.v; if (Math.abs(u.y) + Math.abs(u.v) < .002) u.y = u.v = 0; };
  for (let i = 0; i < 5; i++) {
    const L = LEUTE[i + ab], s = { i: i + ab, g: gruppe(g), o: { x: 0, y: 0, z: .4, sitzt: 0, kopf: 'vorn', arm: 'ab', mund: 'zu', zu: false, eis: false, takt: 12, barfuss: false }, u: { y: 0, v: 0 }, a: [0, 0], A: [0, 0], X: 0, heb: 0, wach: false }; s.g.visible = false;
    s.innen = gruppe(s.g); s.kopf = gruppe(s.innen, 0, 0, .06); s.gesicht = gruppe(s.kopf, 0, 0, .02);
    s.schulter = gruppe(s.innen, L.b - .04, 0, .12); s.ober = put(s.schulter, card(.6, .9, k => k.kurve([[-.13, .12], [.13, .12], [.14, .7], [-.14, .7]], L.c2, { edge: .032 })), 0, -.62, 0); s.ell = gruppe(s.schulter, 0, -O, .03);
    s.unter = put(s.ell, card(.7, 1, k => { k.kurve([[-.11, .3], [.11, .3], [.13, .86], [-.13, .86]], L.c2, { edge: .032 }); k.kurve([[-.13, .2], [-.04, .1], [.08, .1], [.15, .24], [.09, .36], [-.1, .36]], L.h, { edge: .028 }); }), 0, -U - .22, 0); s.hand = gruppe(s.ell, 0, -U, .03);
    M.p.push(s);
  }
  const zeichne = s => {
    const { i, o } = s, L = LEUTE[i], im = o.sitzt === 1, eine = im && !['ab', 'lenkrad'].includes(o.arm); s.S = im ? .26 : SITZT[o.sitzt] ?? L.S;
    const rad = im && o.arm === 'lenkrad'; lazy(s, ['r', o.sitzt, rad ? 2 : o.barfuss || eine ? 1 : 0], () => o.sitzt === 1 ? put(s.innen, card(1.9, 1, k => rumpfBild(k, i, 0, .26, 1, { eine, rad }), { cast: false }), 0, 0, 0) : put(s.innen, card(2.6, SITZT[o.sitzt] ? SITZT[o.sitzt] + .3 : L.S + .3, k => rumpfBild(k, i, 0, SITZT[o.sitzt] ? SITZT[o.sitzt] + .02 : L.S, o.sitzt, o)), 0, 0, 0));
    if (rad && !s.rad) s.rad = put(s.innen, card(1.3, .7, k => { const G = k.g; for (const [c, w] of [['#5a4030', .15], ['#2f343a', .09]]) { G.strokeStyle = c; G.lineWidth = w; G.beginPath(); G.ellipse(0, .02, .5, .42, 0, 0, Math.PI); G.stroke(); } for (const q of [-1, 1]) { k.kurve([[q * .3, .26], [q * .52, .16], [q * .58, .32], [q * .46, .46], [q * .32, .42]], L.h, { edge: .028 }); k.line([[q * .36, .36], [q * .5, .28]], L.c2, .02); } }, { cast: false, px: 150 }), 0, -.2, .14); if (s.rad) s.rad.visible = rad; /* ten to two */
    if (!s.kopfK) s.kopfK = put(s.kopf, card(1.9, 2, k => kopfOhne(k, i, 0, .3)), 0, -.3, 0); s.kopf.position.y = s.S + .04;
    const f = o.zu || !!s.gez; for (const q in s.gesichter ??= {}) s.gesichter[q].visible = false; const n = `${o.kopf}${f}${o.mund}`; (s.gesichter[n] ??= put(s.gesicht, card(1, 1.1, k => gesichtBild(k, i, 0, .1, o.kopf, f, o.mund), { cast: false, px: 150 }), 0, -.1, 0)).visible = true;
    /* turned a little, or with the head in the neck */
    s.kopf.rotation.z = o.kopf === 'l' ? .05 : o.kopf === 'r' ? -.05 : o.kopf === 'schraeg' ? -.2 : 0; s.kopf.position.x = o.kopf === 'l' ? -.03 : o.kopf === 'r' ? .03 : o.kopf === 'schraeg' ? .12 : 0; s.gesicht.position.y = ['hoch', 'schraeg'].includes(o.kopf) ? .05 : 0;
    s.schulter.position.y = s.S - .14; s.schulter.visible = !im || eine; s.ober.visible = !im; s.ell.position.y = im ? 0 : -O; s.schulter.position.x = L.b - .04; s.g.scale.setScalar(im ? .8 : o.gross ?? 1); const [zx, zy] = ZIEL(L)[o.arm] ?? ZIEL(L).ab, an = o.zeig && o.arm === 'zeig' ? o.zeig : null;
    /* behind a window only the forearm is seen: it comes up from behind the door */ if (im) { const w = o.arm === 'zeig' ? 1.95 : 3.4, tx = o.arm === 'zeig' ? .98 : zx, ty = o.arm === 'zeig' ? .1 : Math.max(zy, -.02); s.ex = tx - Math.sin(w) * U; s.ey = s.S + ty + Math.cos(w) * U; s.schulter.position.x = s.ex; s.schulter.position.y = s.ey - s.heb; s.A = [w, 0]; } else s.A = o.sitzt > 1 && o.arm === 'ab' ? winkel(L.b - .04, -.14, ...o.sitzt === 3 ? [.56, -.3] : [.3, -.86]) : winkel(L.b - .04, -.14, ...(an ?? [zx, zy]));
    const l = o.arm === 'loeffel'; if (l && !s.loeffel) s.loeffel = put(s.hand, loeffelKarte(), 0, 0, 0); if (s.loeffel) s.loeffel.visible = l || !!o.loeffel; if (o.arm === 'brot' && !s.brot) s.brot = put(s.hand, card(.6, .5, k => { k.kurve([[-.22, .1], [.22, .1], [.24, .3], [0, .4], [-.24, .3]], '#e2b877', { edge: .03 }); k.line([[-.18, .16], [.18, .16]], '#8f9a4a', .04); }), -.08, -.16, .02); if (s.brot) s.brot.visible = o.arm === 'brot';
  };
  const setzArm = s => { s.schulter.rotation.z = s.a[0]; s.ell.rotation.z = s.a[1]; const r = -(s.a[0] + s.a[1]); if (s.loeffel) s.loeffel.rotation.z = r; if (s.brot) s.brot.rotation.z = r; };
  /* o.in: hang this person into a group (the window of a car), x, y, z then count from there. Ways are not walked: only a step under 1.3 is seen */
  M.stell = (i, o, zack) => {
    if (i === 'hinten' || i >= 5) return M.hinten.stell(o, zack); const s = M.p[i], alt = s.o, unten = q => ['ab', 'lenkrad'].includes(q.arm), heim = o.in === undefined ? s.in : o.in; if (heim !== s.in) { s.in = heim; (heim ?? g).add(s.g); zack = true; } s.o = { ...alt, ...o }; delete s.o.in; if (o.kopf || o.arm || o.mund || o.zu !== undefined) s.o.eis = o.eis ?? false;
    s.g.visible = o.da ?? true; if (zack || alt.sitzt !== s.o.sitzt || Math.abs(s.o.x - alt.x) > 1.3) s.X = s.o.x; s.g.position.set(s.X, s.o.y, s.o.z); s.heb = !zack && s.o.sitzt === 1 && alt.sitzt === 1 && unten(alt) && !unten(s.o) ? .75 : zack ? 0 : s.heb; zeichne(s); if (zack || s.o.sitzt === 1 || alt.sitzt !== s.o.sitzt) { s.a = [...s.A]; s.u.y = s.u.v = 0; } else if (o.ruck !== 0) s.u.v = o.ruck ?? -.05; s.wach = true; setzArm(s); if (zack) s.innen.scale.set(1, 1, 1);
  };
  M.weg = () => { for (const s of M.p) s.g.visible = false; M.hinten.g.visible = false; };
  M.nickt = i => { const s = M.p[i]; s.nick = 0; s.wach = true; };
  /* one object for all, or a list of five and a sixth for the row behind */
  M.alle = (o, zack) => { for (let i = 0; i < 6; i++) { const q = Array.isArray(o) ? o[i] : i === 5 ? { ...o, x: undefined, z: undefined } : o; if (!q || (i === 5 && !M.hinten.g.visible && !Array.isArray(o))) continue; const r = { ...q }; for (const k in r) if (r[k] === undefined) delete r[k]; if (i === 5) M.hinten.stell(r, zack); else M.stell(i, r, zack); } };
  /* ---------- the five behind: trunks and heads and arms on one card, faces on a second; only a hand at the head needs a third ---------- */
  const R = [[5, -1.72, 0], [6, -.86, .02], [7, 0, -.06], [8, .88, .04], [9, 1.7, .02]], h = M.hinten = { g: gruppe(g, 0, 0, .3), o: { x: 0, y: 0, z: .3, sitzt: 0, kopf: 'vorn', arm: 'ab', mund: 'zu', zu: false, takt: 12 }, u: { y: 0, v: 0 } }; h.g.visible = false; h.innen = gruppe(h.g);
  const W = 5.5, HO = 4.3, schulter = (L, dy, si) => (si === 2 ? 1.2 : L.S) + dy;
  const zeichneH = () => { const o = h.o, si = o.sitzt === 2 ? 2 : 0, arm = o.arm === 'lenkrad' ? 'ab' : o.arm, oben = ['kopf', 'nase', 'brot'].includes(arm); lazy(h, ['r', si, oben ? '' : arm], () => put(h.innen, card(W, HO, k => { for (const [i, x, dy] of R) { const y = schulter(LEUTE[i], dy, si) + (si ? .02 : 0); rumpfBild(k, i, x, y, si); if (!oben && !(si && arm === 'ab')) armBild(k, i, x, y, arm); kopfOhne(k, i, x, y + .04); } }, { px: 110 }), 0, 0, 0)); lazy(h, ['g', si, o.kopf, o.zu, o.mund], () => put(h.innen, card(W, HO, k => { for (const [i, x, dy] of R) gesichtBild(k, i, x, schulter(LEUTE[i], dy, si) + .04, o.kopf, o.zu, o.mund); }, { px: 110, cast: false }), 0, 0, .012)); lazy(h, ['a', si, oben ? arm : ''], () => !oben ? gruppe(h.innen) : put(h.innen, card(W, HO, k => { for (const [i, x, dy] of R) { const y = schulter(LEUTE[i], dy, si); armBild(k, i, x, y, arm); } }, { px: 110, cast: false }), 0, 0, .024)); };
  h.stell = (o, zack) => { h.o = { ...h.o, ...o }; h.g.visible = o.da ?? true; h.g.position.set(h.o.x, h.o.y, h.o.z); zeichneH(); if (zack) { h.u.y = h.u.v = 0; } else if (o.ruck !== 0) h.u.v = o.ruck ?? -.05; };
  /* 12 times a second. takt 4: slow motion, one step in three and small ones */
  M.tick = n => {
    zaehl++; for (const s of M.p) { if (!s.g.visible || !s.wach || s.o.eis) continue; if (s.o.takt === 4 && zaehl % 3) continue; const t = s.o.takt === 4 ? .34 : .52; let rest = 0; for (const j of [0, 1]) { const d = s.A[j] - s.a[j]; s.a[j] += d * t; rest += Math.abs(d); if (Math.abs(d) < .01) s.a[j] = s.A[j]; } setzArm(s); if (s.heb) { s.heb *= 1 - t * .8; if (s.heb < .015) s.heb = 0; rest += s.heb; s.schulter.position.y = s.ey - s.heb; } const dx = s.o.x - s.X; s.X += Math.abs(dx) < .02 ? dx : dx * .45; s.g.position.x = s.X; spring(s.u); const y = s.u.y; s.innen.scale.set(1 - y * .5, 1 + y, 1);
      let kn = 0; if (s.nick !== undefined) { kn = [.05, .1, .06, 0, .05, .02, 0][s.nick] ?? 0; if (++s.nick > 6) s.nick = undefined; } s.kopf.position.y = s.S + .04 - kn; if (rest < .02 && !y && !dx && s.nick === undefined) s.wach = false; }
    if (h.g.visible && (h.u.y || h.u.v)) { spring(h.u); h.innen.scale.set(1 - h.u.y * .5, 1 + h.u.y, 1); }
  };
  M.leer = () => { for (const s of M.p) { s.in = null; g.add(s.g); s.X = 0; s.o = { x: 0, y: 0, z: .4, sitzt: 0, kopf: 'vorn', arm: 'ab', mund: 'zu', zu: false, eis: false, takt: 12, barfuss: false }; s.nick = undefined; s.heb = 0; } h.o = { x: 0, y: 0, z: .3, sitzt: 0, kopf: 'vorn', arm: 'ab', mund: 'zu', zu: false, takt: 12 }; M.weg(); };
  return M;
}
