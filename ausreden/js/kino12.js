// Episode 12: the cinema on the meadow. Fifty-two school chairs in rows before a red light, seen twice: from behind over all backs (at the light itself) and from the front as a set of its own (x 72), like the driver's cab.
// Ten people sit in the first two rows, five and five, next to the gangway. Everything behind them is empty.
import * as T from 'three';
import { card, put, gruppe, reseed } from './papier.js';
import { wolke, ZEIT } from './pappe11.js';
import { leute, rueckenBild } from './leute11.js';
import { stuhl } from './wiese11.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, HOLZ = ['#c98a45', '#b9773a', '#d29a55'], METALL = '#5c7d92';
export const X12 = 120, GANG = 3.2; // middle of the front view; middle of the gangway
const Z = [2.5, 3.5, 4.5, 5.5, 6.5], LINKS = [0, 1, 2, 3, 4, 5].map(i => GANG - .62 - i * 1.18), RECHTS = [0, 1, 2, 3].map(i => GANG + .62 + i * 1.18), WEIT = .55;
/* one chair seen from behind: made for six-year-olds */
export function vonHinten(k, x, i) { for (const s of [-1, 1]) { k.line([[x + s * .36, .03], [x + s * .33, 1.42]], 'rgba(60,40,25,.45)', .1); k.line([[x + s * .36, .03], [x + s * .33, 1.42]], METALL, .066); } k.rect(x - .42, .74, .84, .1, '#a4672f', { edge: .026 }); k.cut([[x - .43, 1.08], [x + .43, 1.09], [x + .41, 1.5], [x - .41, 1.49]], HOLZ[i % 3], { edge: .032 }); }
export function vonVorn(k, x, y, i, s = 1) { for (const q of [-1, 1]) k.line([[x + q * .34 * s, y + .03], [x + q * .31 * s, y + 1.4 * s]], METALL, .066 * s); k.cut([[x - .43 * s, y + 1.05 * s], [x + .43 * s, y + 1.06 * s], [x + .41 * s, y + 1.48 * s], [x - .41 * s, y + 1.47 * s]], HOLZ[i % 3], { edge: .03 }); k.rect(x - .45 * s, y + .68 * s, .9 * s, .11 * s, '#b9773a', { edge: .026 }); }
export function kino12(g, zeit) {
  const r = {}, G = gruppe(g); G.visible = false; let nr = 0;
  /* ---------- from behind ---------- */
  const reihen = Z.map((z, j) => { const R = gruppe(G, 0, 0, z), halb = (X, neu) => { const m = (X[0] + X.at(-1)) / 2, b = Math.abs(X[0] - X.at(-1)) + 2.4, h = gruppe(R, m, 0, 0); reseed(1600 + j * 2 + neu); put(h, card(b, 3.2, k => { X.forEach((x, i) => { const wer = j < 2 && i < (neu ? 2 : 3) ? j * 5 + (neu ? 3 : 0) + i : -1; if (wer >= 0) rueckenBild(k, wer, x - m, 1.56, true); vonHinten(k, x - m, i + j + neu); }); }, { px: 90 })); h.userData.x = m; return h; }; return { l: halb(LINKS, 0), r: halb(RECHTS, 1), p: 0 }; });
  const stell = (q, p) => { q.p = p; q.l.position.x = q.l.userData.x - WEIT * p; q.r.position.x = q.r.userData.x + WEIT * p; };
  /* the rows move apart, the last one first */
  r.gang = async (an, zack) => { const ich = ++nr; if (zack || !an) return reihen.forEach(q => stell(q, an ? 1 : 0)); for (let i = 0; i < 17; i++) { if (ich !== nr) return; reihen.forEach((q, j) => stell(q, Math.max(0, Math.min(1, (i - (4 - j) * 2.4) / 6)))); if (i % 3 === 0 && i < 15) fx.scharren(.2 - i * .02); await warte(TAKT); } };
  /* all chairs creak at once */
  r.knarrt = async zack => { if (zack) return; const ich = ++nr; fx.knarz(-.3); fx.knarz(.3); for (const w of [.02, -.015, .01, 0]) { if (ich !== nr) return; for (const q of reihen) q.l.rotation.z = q.r.rotation.z = w; S.position.y = Math.abs(w); await warte(TAKT); } };

  /* ---------- from the front: evening, red faces, knees at the ears ---------- */
  const S = gruppe(g, X12, 0, 0); S.visible = false; const ab = ZEIT.abend; reseed(1650);
  put(S, card(40, 11, k => { const l = k.g.createLinearGradient(0, 10, 0, 2); l.addColorStop(0, ab.himmel[0]); l.addColorStop(1, ab.himmel[1]); k.g.fillStyle = l; k.g.fillRect(-20, 0, 40, 11); for (const [x, y, a] of [[-5.6, 6.6, 1.3], [.6, 7.4, 1.5], [5.8, 6.2, 1.1]]) wolke(k, x, y, a, ab.wolke); const h = (f, c) => { const P = [[-20, 0]]; for (let q = -20; q <= 20.1; q += .5) P.push([q, f(q)]); P.push([20, 0]); k.cut(P, c, { jit: 0, shade: 0, edge: .03 }); }; h(q => 3.2 + Math.sin(q * .5) * .4, ab.fern[0]); h(q => 2.5 + Math.sin(q * .37 + 2) * .35, ab.fern[1]); h(q => 1.75 + Math.sin(q * .8) * .12, ab.fern[2]); }, { cast: false, solid: true, px: 44 }), 0, -.4, -6);
  const gras = card(40, 16, k => { const l = k.g.createLinearGradient(0, 16, 0, 0); l.addColorStop(0, ab.gras[1]); l.addColorStop(1, ab.gras[0]); k.g.fillStyle = l; k.g.fillRect(-20, 0, 40, 16); }, { cast: false, solid: true, px: 40 }); gras.rotation.x = -Math.PI / 2; put(S, gras, 0, 0, 9.5);
  for (const [j, z] of [[2, -4.6], [1, -3.6], [0, -2.6]]) put(S, card(13, 1.8, k => { for (let i = 0; i < 9; i++) vonVorn(k, -4.72 + i * 1.18 + (j % 2) * .1, 0, i + j); }, { px: 80 }), 0, 0, z);
  const vorn = leute(S, 0), hinten = leute(S, 5), P = [[-2.6, -1.3, 0, 1.3, 2.6], [-3.0, -1.72, -.5, .78, 2.05]]; let blick = '', wach = 0; const bauch = {};
  /* where they all look: hoch (to the light), l, r, vorn. mund ernst: somebody has disturbed the show */
  r.schaut = (kopf, mund = 'zu', zack = true) => { bauch.kopf = kopf; bauch.mund = mund; if (!S.visible) return; for (const [M, X, z, o] of [[vorn, P[0], .6, 0], [hinten, P[1], -1.15, .5]]) for (let i = 0; i < 5; i++) M.stell(i, { x: X[i], y: o, z: z - (i % 2) * .08, sitzt: 3, kopf, arm: 'ab', mund, zu: false, eis: false, da: true, takt: 12 }, zack); };
  r.zeig = (hinter, vor) => { G.visible = !!hinter; const neu = vor && !S.visible; S.visible = !!vor; if (neu) r.schaut(bauch.kopf ?? 'hoch', bauch.mund ?? 'zu', true); };
  r.tick = n => { if (S.visible) { vorn.tick(n); hinten.tick(n); } };
  r.zurueck = () => { nr++; reihen.forEach(q => { stell(q, 0); q.l.rotation.z = q.r.rotation.z = 0; }); bauch.kopf = 'hoch'; bauch.mund = 'zu'; G.visible = S.visible = V.visible = false; };
  r.zustand = () => ({ gang: reihen[0].p > .5 ? 1 : 0, kopf: bauch.kopf, mund: bauch.mund });

  /* ---------- the ten in one line, with their backs to the light: „ausgerichtet“ ---------- */
  const E = gruppe(g, 0, 0, .3); E.visible = false; reseed(1690); put(E, card(12.4, 1.6, k => { k.g.save(); k.g.scale(-1, 1); for (let i = 0; i < 10; i++) stuhl(k, 5.4 - i * 1.2, .02, .66, HOLZ[i % 3]); k.g.restore(); }, { px: 90 }), -3.6, 0, 0); r.reihe = (an, vorn) => { E.visible = !!an; E.position.z = vorn ? 1.9 : .3; E.scale.setScalar(vorn ? 1.12 : 1); };

  /* ---------- the first row at the lower edge, whenever the light and the four are seen: heads from behind, a gap for the gangway ---------- */
  const V = gruppe(g, 0, 0, 3.3); V.visible = false; reseed(1695); put(V, card(12, 2.6, k => { [-5.1, -3.75, -2.4, -1.05, .3, 1.65, 4.2, 5.4].forEach((x, i) => rueckenBild(k, [7, 2, 5, 0, 3, 9, 6, 1][i], x, 1.2, true)); }, { px: 100 }), 1.2, -1.32, 0); r.rand = an => { V.visible = !!an; };

  /* ---------- everybody wants to watch: seen from behind, round the box ---------- */
  const D = gruppe(g, 4.75, 0, .4); D.visible = false; put(D, card(8.6, 4.4, k => { [[5, -2.3], [7, -.9], [6, .35], [9, 1.7], [8, 2.9]].forEach(([i, x]) => rueckenBild(k, i, x, 3.05, false)); }, { px: 95 }), 0, 0, 0); put(D, card(7.6, 4.4, k => { [[1, -1.6], [4, -.35], [0, .95], [2, 2.25]].forEach(([i, x]) => rueckenBild(k, i, x, 2.85, false)); }, { px: 95 }), 0, 0, .35); r.gedraenge = an => { D.visible = !!an; };
  return r;
}
