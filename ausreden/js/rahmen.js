// Frames, notes and paper parts shared by the exhibition and the collection.
import { paint, F, reseed } from './papier.js';
import { el } from './regie.js';
import { gr } from './rueckblick.js';

export const W = 5.6, H = 4.4, T = F.tusche; // every picture has this size, origin at the bottom centre
/* ---------- little paper parts ---------- */
export const wand = (k, a, b) => { k.flat(-W / 2, 0, W, H, a); for (let x = -W / 2; x < W / 2; x += .7) k.flat(x, 0, .35, H, b); k.flat(-W / 2, 0, W, .62, F.aubergine); k.rect(-W / 2 - .1, .58, W + .2, .09, F.gold, { edge: .02, jit: .01 }); };
export const augen = (k, x, y, r = .17, a = .24, boese = 0) => { for (const s of [-1, 1]) { k.ell(x + s * a, y, r, r * 1.1, F.creme, { edge: .025, shade: 0 }); k.dot(x + s * a - s * .03, y - .02, r * .45, T); if (boese) k.line([[x + s * (a + r), y + r * 1.5], [x + s * (a - r), y + r * .75]], T, .07); } };
export const wesen = (k, x, y, s, c, col, boese) => { const g = k.g; g.save(); g.translate(x, y); g.scale(s, s); for (const q of [-1, 1]) { k.line([[q * .35, .3], [q * .4, 0], [q * .62, 0]], T, .09); k.line([[q * .75, 1.1], [q * 1.15, boese ? 1.6 : .75]], T, .09); } k.kurve([[-.9, .3], [.9, .3], [1, 1.4], [.7, 2.3], [-.7, 2.3], [-1, 1.4]], col); k.text(gr(c), 0, .5, 1.15, F.creme); augen(k, 0, 1.82, .2, .27, boese); g.restore(); };
export const schild = (k, t, x, y, w, col = F.creme, tc = T, s = .22) => { k.rect(x - w / 2, y, w, s * 1.9, col, { edge: .025 }); k.g.font = `${s}px Bowlby`; const b = k.g.measureText(t).width; const q = b > w - .2 ? s * (w - .2) / b : s; k.text(t, x, y + s * .95 - q * .36, q, tc); };
export const bild = (x, seed = 1, px = 200) => { reseed(31 + seed * 7); return paint(W, H, x.bild, px); };
export function zettel(p, oben, x) { // the note beside a picture
  p.replaceChildren(el('small', '', oben)); for (const [q, cls, w] of [['h2', '', x.titel], ['div', 'gross', x.gross], ['p', '', x.text]]) if (w) { const e = el(q, cls); e.textContent = w; p.append(e); }
  if (x.wissen) { const w = el('div', 'wissen'), i = el('b'); i.textContent = 'Unnützes Wissen'; w.append(i, x.wissen); p.append(w); }
}
export function rahmen(x, oben, seed) { const k = el('div', 'exponat'), b = el('div', 'gemaelde'), t = el('div', 'zettel tafel2'), p = el('div', 'p'); b.append(bild(x, seed)); t.append(p); zettel(p, oben, x); k.append(b, t); return k; }
export function plakat(oben, titel, text) { const k = el('div', 'zettel plakat'), p = el('div', 'p'); k.append(p); for (const [t, w] of [['small', oben], ['h1', titel], ['p', text]]) { const e = el(t); e.textContent = w; p.append(e); } return k; }
