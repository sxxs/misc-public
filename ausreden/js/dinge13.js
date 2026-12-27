// Episode 13: what is held in the hands. The bunch of flowers with its four stages, toothbrush, glass, bowl, the flat hand of Lehne, foam.
import * as T from 'three';
import { card, put, reseed } from './papier.js';
import { bogen, klemme } from './figuren11.js';
import { innen } from './pappe11.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12;
/* ---------- the bunch of flowers: how he feels can be read from it. 0 upright, 1 the heads bow, 2 they look sideways, 3 they all hang and a leaf falls ---------- */
const KOEPFE = [[-.34, .62, '#fff8ea', -1], [.33, .66, '#ffd9e6', 1], [-.16, .84, '#ffe27a', -1], [.17, .9, '#fff8ea', 1], [0, .7, '#f4a6c4', .6]], WINKEL = [.12, .62, 1.55, 2.75];
export function strauss() {
  const g = new T.Group(), da = []; let stufe = -1, nr = 0;
  const bild = n => card(1.9, 1.75, k => { reseed(1800); const Y = .42; // the hand holds it at y .42 of the card
    for (const [x, h, c, s] of KOEPFE) { const a = WINKEL[n] * s, jx = x * .72, jy = Y + h * (n > 1 ? .82 : 1) - .12, L = n ? .27 : .16, q = bogen([[0, Y], [jx * .55, Y + (jy - Y) * .55], [jx, jy], [jx + Math.sin(a * .55) * L * .6, jy + Math.cos(a * .55) * L * .6], [jx + Math.sin(a) * L, jy + Math.cos(a) * L]]); k.line(q, '#4f7a44', .055); k.line(q, '#7fb060', .03); }
    for (const [x, y, w] of [[-.2, .3, 1], [.22, .34, -1]]) { const d = n > 1 ? -.16 : .1; k.kurve([[x, Y + y - .06], [x - w * .2, Y + y + d], [x - w * .34, Y + y + d * 1.4], [x - w * .16, Y + y - .1]], '#6fa258', { edge: .02 }); }
    for (const [x, h, c, s] of KOEPFE) { const a = WINKEL[n] * s, jx = x * .72, jy = Y + h * (n > 1 ? .82 : 1) - .12, L = n ? .27 : .16, X = jx + Math.sin(a) * L * 1.2, Z = jy + Math.cos(a) * L * 1.2, r = .165; for (let i = 0; i < 7; i++) { const w = i * .8976 + a; k.ell(X + Math.cos(w) * r * .66, Z + Math.sin(w) * r * .66, r * .46, r * .46, c, { n: 9, edge: .018, shade: .1 }); } k.dot(X, Z, r * .42, '#c98a1c'); k.dot(X - .01, Z + .012, r * .34, '#ffcf4a'); }
    k.cut([[-.27, Y + .3], [-.1, Y + .22], [.05, Y + .31], [.27, Y + .25], [.1, Y - .36], [-.1, Y - .36]], '#fffaf0', { edge: .03 }); k.line([[-.12, Y + .16], [-.04, Y - .3]], '#d8cdb4', .02); k.line([[.13, Y + .14], [.04, Y - .3]], '#d8cdb4', .02); k.kurve([[-.17, Y - .08], [.17, Y - .06], [.16, Y + .04], [-.16, Y + .03]], '#f4a6c4', { edge: .018 });
  }, { px: 190, cast: false });
  const blatt = put(g, card(.5, .4, k => k.kurve([[-.18, .16], [0, .06], [.2, .2], [0, .3]], '#7fb060', { edge: .02 }), { px: 190, cast: false }), .2, 0, .06); blatt.visible = false;
  g.blume = (n, zack) => { n = klemme(Math.round(n), 0, 3); const vor = stufe; if (n === stufe && !zack) return; stufe = n; const ich = ++nr; blatt.visible = false; da[n] ??= put(g, bild(n), 0, -.42, .02); da.forEach((m, i) => { if (m) m.visible = i === n; }); g.rotation.z = 0; if (zack || vor < 0) return; return (async () => { if (n > vor) fx.papier?.(.2); for (const w of n > vor ? [-.16, .1, -.05, 0] : [.14, -.1, .04, 0]) { if (ich !== nr) return; g.rotation.z = w; await warte(TAKT); } if (n < 3 || vor === 3) return; blatt.visible = true; for (let i = 0; i < 20; i++) { if (ich !== nr) return; blatt.position.set(.25 + Math.sin(i * .7) * .16, .3 - i * .1, .1); blatt.rotation.z = Math.sin(i * .7) * .8; await warte(TAKT); } if (ich === nr) blatt.visible = false; })(); };
  g.stufe = () => stufe; g.blume(0, true); return g;
}

/* ---------- things in the hands. Origin where the hand holds them ---------- */
const ding = (w, h, y, bau, o) => { const m = card(w, h, bau, { px: 200, cast: false, ...o }); m.geometry.translate(0, -y, .04); return m; };
const glas = voll => ding(.7, .8, .3, k => { const p = k.cut([[-.17, .05], [.17, .05], [.22, .56], [-.22, .56]], 'rgba(222,242,250,.9)', { edge: .026 }); if (voll) innen(k, p, () => { k.flat(-.4, .08, .8, .4, '#4fa6e0'); k.flat(-.4, .44, .8, .045, '#bfe8fb'); }); k.line([[-.12, .14], [-.15, .46]], 'rgba(255,255,255,.9)', .03); });
export const TRAGEN13 = {
  /* he holds it like a small torch; schaum: it has been used */
  buerste: () => ding(1.1, .5, .22, k => { k.rect(-.42, .17, .8, .09, '#1f78e0', { edge: .024 }); k.line([[-.34, .215], [.02, .215]], '#8fc4ff', .02); k.rect(-.44, .25, .24, .13, '#fffaf0', { edge: .018 }); for (let i = 0; i < 5; i++) k.line([[-.41 + i * .045, .26], [-.41 + i * .045, .37]], '#9fd0ea', .014); k.kurve([[-.45, .36], [-.32, .34], [-.19, .37], [-.24, .46], [-.36, .45]], '#d6f4ee', { edge: .014 }); }),
  glasVoll: () => glas(true), glasLeer: () => glas(false),
  /* blue and banana make green. The spoon stands in it by itself */
  schale: () => ding(1.1, 1.4, .3, k => { k.line([[.08, .4], [.14, 1.1]], '#7d5a35', .085); k.line([[.08, .4], [.14, 1.1]], '#dfe5e8', .055); k.ell(.155, 1.2, .09, .13, '#dfe5e8', { edge: .024 }); k.kurve([[-.36, .42], [-.2, .58], [.02, .52], [.24, .6], [.38, .42]], '#59b04a', { edge: .026 }); k.dot(-.1, .5, .04, '#a5dc8e'); k.kurve([[-.42, .46], [.42, .46], [.34, .16], [.16, .06], [-.16, .06], [-.34, .16]], '#f3ead6', { edge: .032 }); k.line([[-.36, .36], [.36, .36]], '#7fb6de', .04); }),
  strauss,
  /* a flat hand over somebody's mouth */
  handflach: () => ding(.9, .8, .4, k => { for (const P of [[[-.42, .2], [-.06, .16], [.22, .12], [.37, .3], [.34, .54], [.14, .72], [-.1, .7], [-.42, .68]]]) k.kurve(P, '#6b4429', { edge: .05 }); for (const y of [.2, .32, .44, .55]) k.kurve([[-.4, y], [-.06, y - .02], [-.04, y + .11], [-.38, y + .1]], '#dcb48e', { edge: .022 }); k.kurve([[-.1, .16], [.2, .14], [.34, .3], [.32, .52], [.14, .68], [-.1, .66]], '#dcb48e', { edge: .03 }); k.kurve([[.0, .6], [.16, .6], [.08, .78], [-.06, .77]], '#dcb48e', { edge: .022 }); for (const y of [.315, .435, .55]) k.line([[-.36, y], [-.04, y]], '#c4946c', .016); })
};
/* foam round the mouth while the teeth are being brushed */
export const schaum13 = f => f.schaum13 ??= (() => { const m = put(f.gesicht, card(.7, .5, k => { for (const [x, y, r] of [[-.14, .26, .075], [-.04, .2, .085], [.08, .22, .08], [.17, .29, .06], [.02, .13, .05]]) { k.dot(x, y, r + .014, '#a9cfc8'); k.dot(x, y, r, '#f4fffc'); } }, { px: 200, cast: false }), 0, .0, .115); m.visible = false; return m; })();

