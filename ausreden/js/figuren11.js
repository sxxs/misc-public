// Act 2, from episode 11 on: the street. The child in the vest (stands on stage as HELD), Opa, Lehne, Kurz and the chicken. The ten people from the cars: leute11.js. Drawings and postures only, when they do what is in regie11.js.
// Everything that can be switched is a state, never a toggle, and takes `zack` (final state at once).
import * as T from 'three';
import { card, put, gruppe, F } from './papier.js';
import { Figur, LAUNE } from './figuren.js';
import { loeffelKarte } from './leute11.js';
import { stapelkarte } from './wiese11.js';
import { hof } from './pappe11.js';
export { leute, kopfBild, rumpfBild, LEUTE, loeffelKarte } from './leute11.js';

const klemme = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const TINTE = '#4c0f1d';

/* ---------- arms that find their place ---------- */
/* shoulder x, y, length of the upper arm, all in the measures of the body. The hand of a figure arrives at x, y; right is the right of the picture */
const ARME = { HELD: [.54, 1.2, .37], OPA: [.44, 2.36, .56], LEHNE: [.56, 3.72, .92], KURZ: [.52, 1.42, .4], 'BRÄUTIGAM': [.42, 2.0, .52] };
/* the elbow points outwards when the hand is low, and down when it is high; aussen 1 or -1 decides it by hand */
export function greift(wer, seite, x, y, aussen) {
  const [sx, sy, len] = ARME[wer], s = seite === 'L' ? -1 : 1, l1 = len - .05, l2 = len + .12, dx = x - s * sx, dy = y - sy, d = klemme(Math.hypot(dx, dy), .2, l1 + l2 - .002);
  aussen ??= dy > -.3 && dx * s > 0 ? -1 : 1; const a = Math.atan2(dx, -dy), auf = Math.acos(klemme((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), knick = Math.PI - Math.acos(klemme((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return { ['arm' + seite]: a + s * aussen * auf, ['fore' + seite]: -s * aussen * knick };
}
const haende = (wer, l, r) => ({ ...(l && greift(wer, 'L', ...l)), ...(r && greift(wer, 'R', ...r)) });

/* ---------- what the faces have in common ---------- */
/* everything on the face hangs in one group, so that the back of a head is only a matter of switching it off */
function gesicht(f, bau) { const H = f.head, g = f.gesicht = gruppe(H); f.head = g; bau(g); f.head = H; return g; }
/* the closed mouth follows the mood: friendly, straight, sad. -1..1, read from the values of the moods */
const gemuet = P => { const s = P.lid > .2 && P.lid < 1.4 ? P.browY * 6.2 - Math.max(0, P.browA - .25) * 4.4 : P.lid >= 1.4 ? .5 : 0; return klemme(s, -1, 1); };
/* a line drawn in one go through all points (Catmull-Rom) */
const bogen = P => { const q = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[i - 1] ?? P[i], P[i], P[i + 1], P[i + 2] ?? P[i + 1]]; for (let t = 0; t < 1; t += .125) q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } return [...q, P.at(-1)]; };
const strich = (f, y, z, w, pts, d = .045) => put(f.head, card(w * 2.4, .5, k => k.line(bogen(pts.map(([a, b]) => [a * w, .25 + b * w])), TINTE, d), { cast: false, px: 170 }), 0, y - .25, z);
function mienen(f, y, w, z, sanft) {
  f.m.froh = strich(f, y, z, w, [[-.62, .24], [-.42, 0], [0, -.13], [.42, 0], [.62, .24]]); f.m.trau = strich(f, y, z, w, [[-.5, -.14], [-.24, .06], [0, .1], [.24, .06], [.5, -.14]]);
  if (sanft) { const alt = f.m.zu; f.m.zu = strich(f, y, z, w, [[-.46, .1], [-.26, -.01], [0, -.05], [.26, -.01], [.46, .1]], .042); alt.removeFromParent(); }
  f.m.oh = put(f.head, card(.4, .4, k => { k.dot(0, .2, .075, TINTE, .09); k.dot(0, .165, .04, '#c9434a', .035); }, { cast: false }), 0, y - .2, z); f.m.klein = put(f.head, card(.4, .3, k => { k.line([[-.08, .185], [0, .2], [.08, .185]], TINTE, .045); }, { cast: false }), 0, y - .2, z); /* he says nothing */ f.sagMund('zu');
}
/* whoever is glad opens the eyes: the lids of the glad mood hang low, in these faces that looks sly. And a lid that is almost open is not drawn, its line would float over the eye */
const wach = f => { const P = f.P; if (P.lid >= 1.4 || f.blink < 1.5) return; if (P.lid < .2 || gemuet(P) >= .3) for (const e of f.eyes) e.lid.visible = false; };
const miene = f => { wach(f); if (f.mund !== 'zu') return; const g = gemuet(f.P); const oh = f.m.oh.visible = f.P.lid < .02 && f.P.browY > .24; f.m.zu.visible = !oh && g > -.35 && g < .4; f.m.froh.visible = g >= .4; f.m.trau.visible = g <= -.35; };
/* two groups at the hands that stay upright whatever the arms do: things in them hang and stand straight, also those of the set (radio on its cable) */
function handgruppen(f) { for (const s of ['L', 'R']) { const g = f['hand' + s] = gruppe(f['arm' + s].userData.hand, 0, 0, .05); g.ding = null; g.dreh = 0; } }
const aufrecht = f => { const P = f.P, k = f.body.rotation.z; f.handL.rotation.z = -(f.armL.rotation.z + P.foreL) - k + f.handL.dreh; f.handR.rotation.z = -(f.armR.rotation.z + P.foreR) - k + f.handR.dreh; };
/* one thing per hand; bau[name]() draws it when it is needed for the first time */
function traeger(f, bau, stets = {}) {
  handgruppen(f); const da = {}; f.haelt = false;
  f.traegt = (was, hand = stets[was] ?? 'R') => {
    if (was) for (const s of ['L', 'R']) if (s !== hand && f['hand' + s].ding?.name === was) { f['hand' + s].ding.visible = false; f['hand' + s].ding = null; }
    const g = f['hand' + hand]; if (g.ding) g.ding.visible = false; g.ding = null; g.dreh = 0; if (!was) { f.beimTragen?.(); return null; }
    const m = da[was] ??= bau[was](); m.name = was; g.add(m); m.visible = true; g.ding = m; f.beimTragen?.(); return m;
  };
  f.ding = was => da[was]; f.inHand = was => ['L', 'R'].find(s => f['hand' + s].ding?.name === was) ?? null;
}
/* turned round in one jerk: narrow, other side, wide again */
const RUCK = [.55, .12, .12, .6, 1.06, 1];
function dreher(f, um) { f.dreht = -1; f.hintenAn = false; const zeig = an => { f.hintenAn = an; um(an); }; f.ruecken = (an, zack) => { an = !!an; if (an === (f.dreht >= 0 ? f.dreht2 : f.hintenAn)) { if (zack && f.dreht >= 0) { f.dreht = -1; zeig(an); } return; } f.dreht2 = an; if (zack) { f.dreht = -1; zeig(an); } else f.dreht = 0; }; f.dreheWeiter = () => { if (f.dreht < 0) return; f.body.scale.x *= RUCK[f.dreht]; if (f.dreht === 1) zeig(f.dreht2); if (++f.dreht >= RUCK.length) f.dreht = -1; }; }

/* also for figures of later episodes (figuren13.js) */
export { gesicht, mienen, bogen, miene, handgruppen, aufrecht, klemme };

/* ---------- the child ---------- */
const KUPFER = '#c8622a', KUPFER2 = '#9a4319', BRAUE = '#6e2d12', KUPFER3 = '#e48a4c', TUERKIS = '#2a9d9a', TUERKIS2 = '#1f7a7a', BRAUN = '#d99f6e', BRAUN2 = '#c98a5a', NEON = '#e2ee2c', NEON2 = '#b9c51c', SILBER = '#dfe5e6';
/* a cloud: an ellipse whose edge is made of n arcs. a, b: only the part between two angles, closed by the points in `rest` */
const wolke = (x, y, rx, ry, n, tief = .1, a = 0, b = Math.PI * 2) => { const N = n * 9, q = []; for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N, r = 1 - tief + tief * 1.25 * Math.abs(Math.sin(i / 9 * Math.PI)); q.push([x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r]); } return q; };
/* one curl, drawn as a snail */
const schnecke = (k, x, y, r, c, w = .035, s = 1, a = 0) => { const q = []; for (let i = 0; i <= 22; i++) { const t = i / 22, d = r * (1 - t * .82); q.push([x + Math.cos(a + t * 7.4 * s) * d, y + Math.sin(a + t * 7.4 * s) * d]); } k.line(q, c, w); };
const auge11 = (f, x, y, r, c) => f.auge(x, y, r, c);

export function kind(parent) {
  const f = new Figur(parent, 'HELD', { x: 1, z: .9 }); f.headY = 1.3; f.kopfH = 2.7; f.scheitel = 3.2; f.starr = false; const B = f.body;
  const vorn = f.vorn = gruppe(B), hinten = f.hinten = gruppe(B);
  const beine = (k, zurueck) => {
    for (const s of [-1, 1]) {
      k.cut([[s * .09, .14], [s * .29, .14], [s * .3, .66], [s * .08, .66]], BRAUN, { edge: .035 }); k.rect(s * .19 - .115, .17, .23, .15, F.creme, { edge: .025 }); k.line([[s * .19 - .1, .27], [s * .19 + .1, .27]], TUERKIS, .03);
      if (zurueck) k.kurve([[s * .03, .02], [s * .37, .02], [s * .36, .24], [s * .06, .24]], '#33406b', { edge: .035 }); else { k.kurve([[s * .02, .02], [s * .5, .02], [s * .46, .2], [s * .28, .27], [s * .06, .24]], '#33406b', { edge: .035 }); k.line([[s * .06, .06], [s * .43, .06]], F.creme, .045); }
    }
    for (const s of [-1, 1]) k.cut([[s * .01, .56], [s * .36, .53], [s * .37, .92], [s * .01, .92]], '#4d5a92', { edge: .035 }); k.line([[0, .6], [0, .84]], '#37426f', .025);
    if (!zurueck) { k.g.save(); k.g.translate(.19, .46); k.g.rotate(-.5); k.rect(-.115, -.04, .23, .08, '#f6e3c0', { edge: .014 }); k.flat(-.035, -.035, .07, .07, '#e9c99a'); k.g.restore(); }
  };
  const pulli = (k, zurueck) => {
    const p = k.kurve([[-.44, .05], [.44, .05], [.47, .4], [.44, .72], [.2, .85], [-.2, .85], [-.44, .72], [-.47, .4]], TUERKIS); k.g.save(); k.g.clip(p); k.flat(-.6, .4, 1.2, .17, F.creme); k.line([[-.6, .4], [.6, .4]], TUERKIS2, .015); k.line([[-.6, .57], [.6, .57]], TUERKIS2, .015); for (let x = -.45; x < .5; x += .075) k.line([[x, .06], [x, .15]], TUERKIS2, .02); k.g.restore();
    if (!zurueck) k.kurve([[-.2, .86], [-.12, .74], [.12, .74], [.2, .86], [.1, .8], [-.1, .8]], TUERKIS2, { edge: .02 });
  };
  put(vorn, card(1.3, 1, k => beine(k)), 0, 0, 0); put(vorn, card(1.3, 1, k => pulli(k)), 0, .66, .02);
  put(hinten, card(1.3, 1, k => beine(k, true)), 0, 0, 0); put(hinten, card(1.3, 1, k => pulli(k, true)), 0, .66, .02); hinten.visible = false;
  f.arm('armL', -.5, 1.2, .16, .37, TUERKIS, { w: .135, haut: BRAUN }); f.arm('armR', .5, 1.2, .2, .37, TUERKIS, { w: .135, haut: BRAUN });

  /* the vest of a grown-up: a tent with sleeves of air. Origin at its hem */
  const zelt = [[-.72, .02], [.72, .02], [.88, .06], [.82, .5], [.9, .98], [.56, 1.1], [.2, 1.12], [-.2, 1.12], [-.56, 1.1], [-.9, .98], [-.82, .5], [-.88, .06]];
  const streifen = (k, p, ys) => { k.g.save(); k.g.clip(p); for (const y of ys) { k.flat(-1, y, 2, .13, SILBER); k.line([[-1, y], [1, y]], '#a9b4b8', .016); k.line([[-1, y + .13], [1, y + .13]], '#a9b4b8', .016); for (let x = -.95; x < 1; x += .1) k.line([[x, y + .02], [x + .05, y + .11]], 'rgba(120,135,140,.28)', .012); } k.g.restore(); };
  const glut = { glow: '#d8e800', glowI: .16, px: 150 };
  f.westeVorn = put(gruppe(B), card(2.2, 1.35, k => { const p = k.kurve(zelt, NEON, { edge: .055 }); streifen(k, p, [.2, .5]); k.kurve([[-.2, 1.16], [0, .82], [.2, 1.16], [.12, 1.2], [-.12, 1.2]], TUERKIS2, { edge: .03 }); k.line([[0, .06], [0, .86]], NEON2, .045); k.rect(-.55, .7, .3, .22, NEON2, { edge: .022 }); k.line([[-.53, .86], [-.27, .86]], '#8f9a12', .02); k.rect(.3, .74, .26, .16, SILBER, { edge: .02 }); }, glut), 0, .4, .06).parent;
  f.westeHinten = put(gruppe(B), card(2.2, 1.35, k => { const p = k.kurve(zelt, NEON, { edge: .055 }); streifen(k, p, [.13, .77]); const G = k.g; let s = .3; G.font = `${s}px Bowlby`; const w = G.measureText('Bauleitung').width; s *= 1.56 / w; k.text('Bauleitung', 0, .515 - s * .36, s, F.tusche); }, { ...glut, px: 300 }), 0, .4, .1).parent;
  f.schultern = gruppe(B); /* the edges of the shoulders lie over the sleeves and stick out */
  for (const s of [-1, 1]) put(f.schultern, card(.9, .6, k => { k.kurve([[s * -.24, .34], [s * -.2, .1], [s * .1, .02], [s * .32, .08], [s * .3, .24], [s * .05, .42]], NEON, { edge: .035 }); k.line([[s * -.1, .12], [s * .2, .11]], NEON2, .025); }, glut), s * .58, 1.12, s < 0 ? .27 : .31);
  const westen = [f.westeVorn, f.westeHinten, f.schultern]; f.kostuem = 'fahrt'; f.faellt = -1;
  const FALL = [1.75, 1.45, 1, .42, .04, -.05, 0];
  const zeigWeste = () => { const an = f.kostuem === 'weste'; f.westeVorn.visible = an && !f.hintenAn; f.westeHinten.visible = an && f.hintenAn; f.schultern.visible = an; const hoch = f.faellt >= 0 ? FALL[f.faellt] : 0; for (const w of westen) { w.position.y = hoch; w.position.z = hoch > .2 ? .4 : 0; } f.armL.position.x = an ? -.54 : -.5; f.armR.position.x = an ? .54 : .5; };
  f.weste = (an, zack) => { const neu = an ? 'weste' : 'fahrt'; if (neu === f.kostuem && !zack) return; f.kostuem = neu; f.faellt = an && !zack ? 0 : -1; zeigWeste(); };

  const H = f.head; H.position.z = .13;
  f.wolke = put(H, card(2.5, 2.2, k => { k.cut(wolke(0, 1.02, .98, .86, 13, .11), KUPFER, { jit: 0, edge: .05 }); for (const [x, y, r, s, a] of [[-.74, .7, .13, 1, 1], [.74, .72, .13, -1, 2], [-.78, 1.12, .13, 1, 3], [.78, 1.14, .13, -1, 0], [-.55, 1.48, .14, 1, 2], [.56, 1.5, .13, -1, 1], [-.2, 1.68, .12, -1, 4], [.2, 1.69, .12, 1, 5]]) schnecke(k, x, y, r, KUPFER2, .032, s, a); }, { px: 150 }), 0, 0, -.06);
  f.hinterkopf = put(H, card(2.5, 2.2, k => { k.cut(wolke(0, 1.02, .98, .86, 13, .11), KUPFER, { jit: 0, edge: .05 }); for (const [x, y, r, s, a, c] of [[-.66, .62, .16, 1, 1, 1], [.66, .64, .16, -1, 2, 1], [-.24, .5, .15, -1, 3, 1], [.24, .48, .15, 1, 0, 0], [-.72, 1.1, .15, 1, 3, 0], [.72, 1.12, .15, -1, 0, 1], [-.36, .92, .17, 1, 5, 1], [.1, .9, .17, -1, 1, 0], [.44, 1.02, .15, 1, 2, 1], [-.5, 1.46, .15, 1, 2, 1], [.5, 1.48, .14, -1, 1, 0], [-.12, 1.36, .17, -1, 4, 1], [.16, 1.66, .12, 1, 5, 1]]) schnecke(k, x, y, r, c ? KUPFER2 : KUPFER3, .032, s, a); }, { px: 150 }), 0, 0, .16); f.hinterkopf.visible = false;
  gesicht(f, G => {
    put(G, card(1.6, 1.6, k => { for (const s of [-1, 1]) k.ell(s * .5, .6, .11, .16, BRAUN2, { edge: .03 }); k.kurve([[-.42, .07], [0, -.05], [.42, .07], [.55, .52], [.5, 1.12], [0, 1.4], [-.5, 1.12], [-.55, .52]], BRAUN); for (const s of [-1, 1]) { k.dot(s * .33, .36, .1, 'rgba(224,84,50,.3)'); for (const [a, b] of [[.25, .44], [.34, .47], [.41, .4], [.3, .38], [.2, .38]]) k.dot(s * a, b, .017, '#a65e30'); } k.dot(-.03, .5, .013, '#a65e30'); k.dot(.05, .52, .013, '#a65e30'); }), 0, 0, 0);
    put(G, card(.4, .3, k => k.kurve([[-.08, .05], [.08, .05], [.1, .13], [0, .22], [-.1, .13]], BRAUN2, { edge: .022 })), 0, .36, .12);
    auge11(f, -.215, .68, .195, BRAUN2); auge11(f, .215, .68, .195, BRAUN2); f.braue(-.225, .97, .25, BRAUE, .07); f.braue(.225, .97, .25, BRAUE, .07);
    f.muender(0, .235, .8, .09); mienen(f, .22, .3, .09, true);
    f.m.grins = put(G, card(.9, .5, k => { k.line(bogen([[-.22, .31], [-.12, .2], [.05, .17], [.2, .24], [.27, .34]]), TINTE, .048); k.line([[.24, .37], [.31, .33]], TINTE, .03); }, { cast: false }), 0, 0, .09); f.m.zaehne = put(G, card(.8, .5, k => { k.kurve([[-.29, .36], [.29, .36], [.2, .1], [-.2, .1]], F.creme, { edge: 0 }); k.line([[-.25, .23], [.25, .23]], TINTE, .02); for (const x of [-.12, 0, .12]) k.line([[x, .13], [x, .33]], TINTE, .02); }, { cast: false }), 0, 0, .09); f.sagMund('zu');
  });
  /* the fringe: arcs again, never a point */
  f.haare = put(H, card(2.2, 1.3, k => { const oben = wolke(0, .4, .74, .62, 7, .1, .1, Math.PI - .1), unten = []; [[-.5, .17], [-.2, .15], [.12, .17], [.44, .16]].forEach(([x, r], j) => { for (let i = 0; i <= 10; i++) { const t = Math.PI + Math.PI * i / 10; unten.push([x + Math.cos(t) * r, .4 + (j % 2 ? .03 : 0) + Math.sin(t) * r * .95]); } }); k.cut([...oben, ...unten], KUPFER, { jit: 0, edge: .04, y0: .1 }); for (const [x, y, r, s, a, c] of [[-.48, .43, .1, 1, 1, 1], [-.18, .5, .12, -1, 2, 0], [.14, .46, .11, 1, 0, 1], [.44, .45, .1, -1, 3, 0], [-.32, .78, .11, 1, 4, 1], [.3, .8, .12, -1, 5, 1], [0, .84, .1, 1, 1, 0]]) schnecke(k, x, y, r, c ? KUPFER2 : KUPFER3, .032, s, a); }, { px: 170 }), 0, .85, .05);
  /* the one curl that is never quite with it */
  f.locke = gruppe(H, .04, 1.76, .02); put(f.locke, card(.7, .75, k => { const q = []; for (let i = 0; i <= 40; i++) { const t = i / 40; q.push([Math.sin(t * 9.4) * (.13 - t * .05) + t * .06, .04 + t * .5]); } k.line(q, '#7d5a35', .15); k.line(q, F.pappe, .135); k.line(q, KUPFER, .085); k.line(q.slice(4, 36), KUPFER3, .02); }, { px: 170 }), 0, 0, 0);
  f.schweiss = [[-.7, 1.02], [.72, .92], [.64, 1.3]].map(([x, y]) => { const m = put(H, card(.34, .46, k => k.kurve([[0, .42], [.12, .16], [0, .03], [-.12, .16]], '#8fd6e8', { edge: .025 }), { cast: false }), x, y, .2); m.visible = false; m.userData.y = y; return m; }); f.angst = 0;

  traeger(f, {
    funk: () => funkgeraet(), mikro: () => mikrofon(), telefon: () => telefon(), tafel: () => sortentafel()
  });
  /* what the play reaches for on the hero of act 1 */
  for (const q of ['hoerer', 'besen', 'nase', 'schluessel', 'schild', 'muetze', 'mantel', 'bart', 'besenbart', 'traeger', 'kranz', 'sockel', 'nummer']) f[q] = { visible: false }; f.kittel = []; f.teile = []; f.verkleide = () => { }; f.rutsch = 0;
  dreher(f, an => { vorn.visible = f.gesicht.visible = f.haare.visible = f.wolke.visible = !an; hinten.visible = f.hinterkopf.visible = an; f.armL.position.z = an ? 0 : .16; f.armR.position.z = an ? .004 : .2; zeigWeste(); });
  f.extra = n => {
    const P = f.P, u = f.locke, kopf = P.nod * 5 + P.tilt * 1.4 + P.x * 1.1 + P.lean * 2 + P.y * 2; u.v = ((u.v ?? 0) + ((u.alt ?? kopf) - kopf) * .85 - (u.a ?? 0) * .55) * .72; u.a = klemme((u.a ?? 0) + u.v, -1.1, 1.1); u.alt = kopf; u.rotation.z = u.a - .06; u.scale.y = 1 + klemme(Math.abs(u.v) * .5, 0, .3);
    if (f.faellt >= 0) { f.faellt++; if (f.faellt >= FALL.length) { f.faellt = -1; } if (f.faellt === 3) { f.P.sq -= .06; u.a = 1; } if (f.faellt === 5) f.P.sq -= .09; zeigWeste(); }
    f.dreheWeiter(); miene(f); aufrecht(f); f.schweiss.forEach((d, i) => { d.visible = !f.hintenAn && f.angst > .45 + i * .16; d.position.y = d.userData.y - ((n * .05 + i * .4) % 1) * .3; });
  };
  f.leer = () => { f.traegt(null, 'L'); f.traegt(null, 'R'); f.ruecken(false, true); f.fest = null; f.angst = 0; f.sofort({ lean: 0, tilt: 0, nod: 0, sq: 0, y: 0, ...POSE11.HELD.ruhe }); };
  zeigWeste(); f.sofort(POSE11.HELD.ruhe); return f;
}

/* ---------- things in the hands. Origin where the hand holds them ---------- */
export const funkgeraet = () => { const m = card(.6, 1.1, k => { k.line([[.12, .62], [.14, 1.02]], '#7d5a35', .075); k.line([[.12, .62], [.14, 1.02]], '#2b2d33', .05); k.kurve([[-.2, .05], [.2, .05], [.23, .4], [.2, .72], [-.2, .72], [-.23, .4]], '#e0a52c', { edge: .035 }); for (let i = 0; i < 4; i++) k.line([[-.1, .4 + i * .065], [.1, .4 + i * .065]], '#5a3d10', .028); k.dot(-.08, .2, .05, '#5a3d10'); k.dot(.09, .2, .04, '#fff4dc'); }, { px: 190 }); m.geometry.translate(0, -.3, .02); return m; };
export const mikrofon = () => { const m = card(.6, 1, k => { k.cut([[-.07, .04], [.07, .04], [.1, .6], [-.1, .6]], '#3b414d', { edge: .03 }); k.ell(0, .74, .17, .18, '#aeb7bd', { edge: .03 }); for (const q of [-.08, 0, .08]) { k.line([[q, .6], [q, .88]], '#717b84', .016); k.line([[-.15, .74 + q], [.15, .74 + q]], '#717b84', .016); } k.dot(0, .42, .035, '#7fd06a'); }, { px: 190 }); m.geometry.translate(0, -.3, .02); return m; };
export const telefon = () => { const m = card(.6, .9, k => { k.kurve([[-.2, .04], [.2, .04], [.22, .4], [.2, .78], [-.2, .78], [-.22, .4]], '#f3dcaa', { edge: .035 }); k.kurve([[-.14, .44], [.14, .44], [.14, .7], [-.14, .7]], '#3e6b63', { edge: .015 }); for (let i = 0; i < 9; i++) k.dot(-.1 + (i % 3) * .1, .14 + (i / 3 | 0) * .1, .03, '#6b5a42'); }, { px: 190 }); m.geometry.translate(0, -.36, .02); return m; };
export const sortentafel = (text = 'Heute: Rot.') => { const m = card(1.5, 1.1, k => { k.rect(-.66, .06, 1.32, .92, '#a9743b', { edge: .04 }); k.rect(-.58, .14, 1.16, .76, '#2f4440', { edge: 0 }); k.text(text, 0, .44, .19, '#f6f2e4', 'Bowlby'); }, { px: 220 }); m.geometry.translate(-.56, -.4, .08); return m; };

/* ---------- Opa ---------- */
const MINT = '#8fd3b6', MINT2 = '#5fae90', ROSA = '#f2a3b4', WEISS = '#fbf7ec', WEISS2 = '#cfcabb', ALT = '#f1c3a2', ALT2 = '#e5a486';
export function opa(parent) {
  const f = new Figur(parent, 'OPA', { x: -1.2, z: .8 }); f.headY = 2.4; f.kopfH = 3.95; f.scheitel = 4.12; Object.assign(f.P, { hocke: 0, knie: 0, kelle: 0, hinten: 0, duck: 0, setzt: 0 }); Object.assign(f.Z, f.P); const B = f.body;
  f.kopfX = () => .16;
  /* legs stand on the ground and do not come along when he sinks; three cards: standing, in a squat, on his knees */
  const beine = [k => { for (const s of [-1, 1]) { k.cut([[s * .06, .14], [s * .29, .14], [s * .31, 1.1], [s * .05, 1.1]], '#8a7a69', { edge: .035 }); k.kurve([[s * .02, .02], [s * .5, .02], [s * .47, .17], [s * .28, .28], [s * .06, .25]], '#7a4a2c', { edge: .035 }); k.line([[s * .06, .06], [s * .44, .06]], '#4d2c18', .035); } },
    k => { for (const s of [-1, 1]) { k.cut([[s * .24, .14], [s * .46, .14], [s * .66, .95], [s * .4, .95]], '#8a7a69', { edge: .035 }); k.kurve([[s * .1, .72], [s * .6, .62], [s * .82, .92], [s * .68, 1.2], [s * .1, 1.28]], '#97877a', { edge: .035 }); k.kurve([[s * .2, .02], [s * .7, .02], [s * .66, .18], [s * .46, .28], [s * .24, .25]], '#7a4a2c', { edge: .035 }); } },
    k => { for (const s of [-1, 1]) { k.kurve([[s * .06, .03], [s * .62, .03], [s * .66, .3], [s * .5, .62], [s * .06, .66]], '#97877a', { edge: .035 }); k.line([[s * .2, .16], [s * .5, .2]], '#6f6153', .022); } },
    /* from the side, his back to the right: the seat of his trousers is on its way down */
    k => { for (const [d, c] of [[.1, '#786958'], [0, '#8a7a69']]) { k.kurve([[-.44 + d, .16], [-.2 + d, .16], [-.16 + d, .7], [-.42 + d, .74]], c, { edge: .035 }); k.kurve([[-.74 + d, .02], [-.16 + d, .02], [-.16 + d, .24], [-.42 + d, .28], [-.66 + d, .18]], '#7a4a2c', { edge: .035 }); } k.kurve([[-.5, .72], [-.3, .58], [.3, .72], [.66, .8], [.82, 1.02], [.74, 1.34], [.2, 1.42], [-.36, 1.08], [-.54, .94]], '#97877a', { edge: .04 }); k.kurve([[.4, 1.18], [.62, 1.2], [.6, 1.0], [.44, .98]], '#8a7a69', { edge: .02 }); }].map((z, i) => { const m = put(f.g, card(2, 1.5, z), 0, 0, i ? .1 : -.02); m.visible = !i; return m; });
  const lage = f.lage = gruppe(B); /* everything above the legs */
  const Kopf = f.head; lage.add(Kopf);
  put(lage, card(2, 2.3, k => { /* the shirt; his back is higher than his shoulders */
    k.kurve([[-.4, .06], [.38, .06], [.42, .8], [.48, 1.36], [.3, 1.6], [.06, 1.72], [-.3, 1.98], [-.66, 1.74], [-.56, 1.1], [-.44, .6]], MINT); k.line([[-.4, 1.5], [-.24, 1.66]], MINT2, .025); k.line([[-.02, .3], [.02, 1.5]], MINT2, .025); k.kurve([[-.2, 1.56], [.06, 1.36], [.3, 1.54], [.2, 1.7], [-.1, 1.74]], WEISS, { edge: .025 });
  }), 0, .98, 0);
  f.schuerze = put(lage, card(1.7, 2.4, k => { /* the apron: down to the shins, pink and mint, always ironed */
    for (const s of [-1, 1]) k.line([[s * .24, 1.68], [s * .27 + .03, 2.12]], '#7d5a35', .12), k.line([[s * .24, 1.68], [s * .27 + .03, 2.12]], WEISS, .085);
    const p = k.kurve([[-.52, .05], [.52, .05], [.52, .6], [.44, 1.06], [.32, 1.28], [.29, 1.75], [-.29, 1.75], [-.32, 1.28], [-.44, 1.06], [-.52, .6]], WEISS); k.g.save(); k.g.clip(p); for (let i = -3; i <= 3; i++) k.flat(i * .155 - .034, 0, .068, 1.86, i % 2 ? MINT : ROSA); k.flat(-.7, 1.62, 1.4, .3, WEISS); k.g.restore(); k.kurve([[-.52, .98], [.52, .98], [.5, 1.1], [-.5, 1.1]], ROSA, { edge: .022 }); k.kurve([[-.24, .56], [.24, .56], [.22, .86], [-.22, .86]], WEISS, { edge: .025 }); k.line([[-.2, .8], [.2, .8]], ROSA, .03);
  }), 0, .5, .05);
  f.arm('armL', -.46, 2.36, .16, .56, MINT, { w: .145, haut: ALT }); f.arm('armR', .46, 2.36, .24, .56, MINT, { w: .145, haut: ALT }); lage.add(f.armL, f.armR);
  Kopf.position.set(.16, 2.4, .12); Kopf.scale.setScalar(1.13);
  put(Kopf, card(1.6, 1.6, k => { for (const s of [-1, 1]) { k.kurve([[s * .34, .5], [s * .6, .46], [s * .68, .7], [s * .62, .98], [s * .36, 1]], WEISS, { edge: .03 }); k.line([[s * .52, .6], [s * .54, .86]], WEISS2, .02); } }), 0, 0, -.03);
  f.wirbel = gruppe(Kopf, 0, 1.06, .02); /* soft ice, one portion */ put(f.wirbel, card(1.3, .95, k => { k.kurve([[-.42, .02], [.42, .02], [.46, .16], [.34, .28], [-.34, .28], [-.46, .16]], WEISS, { edge: .035 }); k.kurve([[-.3, .22], [.3, .2], [.35, .34], [.24, .45], [-.26, .46], [-.35, .34]], WEISS, { edge: .03 }); k.kurve([[-.19, .4], [.2, .39], [.23, .5], [.12, .6], [-.14, .6], [-.23, .52]], WEISS, { edge: .028 }); k.kurve([[-.1, .55], [.11, .54], [.12, .66], [.2, .82], [.12, .84], [-.02, .74]], WEISS, { edge: .025 }); for (const [a, b, y] of [[-.34, .3, .12], [-.22, .22, .33], [-.12, .14, .5]]) k.line([[a, y + .03], [0, y - .03], [b, y + .05]], WEISS2, .022); }, { px: 170 }), 0, 0, 0);
  gesicht(f, G => {
    put(G, card(1.5, 1.5, k => { for (const s of [-1, 1]) k.ell(s * .46, .62, .1, .17, ALT2, { edge: .03 }); k.kurve([[-.3, .1], [0, -.09], [.3, .1], [.49, .6], [.45, 1.1], [0, 1.3], [-.45, 1.1], [-.49, .6]], ALT); for (const s of [-1, 1]) { k.dot(s * .3, .5, .1, 'rgba(230,90,90,.26)'); k.line([[s * .37, .82], [s * .43, .88]], '#c98a6a', .018); k.line([[s * .37, .75], [s * .44, .76]], '#c98a6a', .018); } k.line([[-.16, 1.06], [.16, 1.07]], '#d59a7c', .018); }), 0, 0, 0);
    auge11(f, -.21, .8, .165, ALT2); auge11(f, .21, .8, .165, ALT2); f.braue(-.225, 1.02, .26, WEISS, .1); f.braue(.225, 1.02, .26, WEISS, .1);
    f.muender(0, .12, .66, .09); mienen(f, .13, .22, .09, true);
    f.schnurr = [-1, 1].map(s => { const g = gruppe(G, s * .02, .36, .12); put(g, card(1.2, .7, k => k.kurve([[0, .24], [s * .02, .42], [s * .2, .47], [s * .38, .36], [s * .56, .38], [s * .5, .22], [s * .3, .14], [s * .1, .18]], WEISS, { edge: .032 }), { px: 170 }), 0, -.33, 0); return g; });
    f.nase = put(G, card(.6, .8, k => { k.kurve([[-.06, .58], [.05, .58], [.08, .34], [.17, .18], [.06, .05], [-.1, .06], [-.17, .18], [-.12, .36]], ALT2, { edge: .03 }); k.dot(-.05, .22, .03, 'rgba(255,255,255,.4)'); }, { px: 170 }), 0, .3, .17);
    f.zunge = put(G, card(.4, .4, k => k.kurve([[-.09, .3], [-.1, .1], [0, .03], [.1, .1], [.09, .3]], '#e0566a', { edge: .02 }), { cast: false }), .06, -.14, .1); f.zunge.visible = false;
  });
  const muetze = () => card(1.7, .9, k => { k.kurve([[-.6, .26], [.6, .26], [.68, .46], [.44, .7], [0, .78], [-.48, .68], [-.7, .44]], '#f6e8c6'); for (const x of [-.28, .02, .3]) k.line([[x * 1.25, .3], [x * .5, .72]], '#cdb98c', .02); k.kurve([[-.5, .2], [0, .04], [.5, .2], [.56, .32], [0, .28], [-.56, .32]], '#e6d2a4', { edge: .035 }); k.ell(0, .76, .07, .045, '#e6d2a4', { edge: .02, n: 9 }); }, { px: 160 });
  f.muetze = put(Kopf, muetze(), 0, .94, .18);
  traeger(f, { muetze: () => { const g = new T.Group(); put(g, muetze(), 0, -.26, .04); g.scale.setScalar(.92); return g; }, waffel: () => { const g = new T.Group(); put(g, card(.9, 1.3, k => { k.cut([[0, .04], [.2, .62], [-.2, .62]], '#d9a04a', { edge: .035 }); for (const q of [-.1, 0, .1]) { k.line([[q - .06, .6], [q * .3 + .02, .2]], '#a9702a', .016); k.line([[q + .06, .6], [q * .3 - .02, .2]], '#a9702a', .016); } k.ell(0, .82, .28, .26, '#f7a8bb', { edge: .035 }); k.kurve([[-.28, .72], [-.14, .58], [0, .66], [.14, .57], [.28, .72], [0, .8]], '#f7a8bb', { edge: 0 }); k.dot(-.09, .92, .05, 'rgba(255,255,255,.6)', .035); }, { px: 190 }), 0, -.3, .03); g.klecks = put(g, card(.44, .5, k => { k.kurve([[-.09, .42], [.09, .42], [.11, .16], [0, .05], [-.11, .16]], '#ee7f9a', { edge: .025 }); k.dot(-.03, .17, .025, '#fff'); }, { px: 190 }), .1, -.01, .06); return g; },
    schluessel: () => { const m = card(.8, 1, k => { k.ell(0, .72, .17, .17, F.gold, { edge: .03 }); k.dot(0, .72, .08, '#6b430c'); k.rect(-.045, .12, .09, .46, F.gold, { edge: .03 }); k.rect(.03, .12, .14, .08, F.gold, { edge: .02 }); k.rect(.03, .26, .1, .07, F.gold, { edge: .02 }); k.line([[0, .86], [-.2, .66], [-.26, .46]], '#8a5a30', .03); k.ell(-.27, .36, .11, .11, ROSA, { edge: .025, n: 12 }); k.cut([[-.33, .3], [-.21, .3], [-.27, .14]], '#d9a04a', { edge: .015 }); }, { px: 190 }); m.geometry.translate(0, -.72, .04); return m; },
    kelle: () => { const g = new T.Group(); put(g, card(.8, 2.3, k => { k.cut([[-.045, .42], [.045, .42], [.05, 1.85], [-.05, 1.85]], '#c9ced1', { edge: .028 }); k.kurve([[-.3, .5], [-.3, .22], [-.12, .06], [.12, .06], [.3, .22], [.3, .5]], '#aab4ba', { edge: .035 }); k.line([[-.24, .4], [-.2, .24]], '#eef3f5', .03); }, { px: 150 }), 0, -1.62, .03); g.suppe = gruppe(g, 0, -1.17, .05); put(g.suppe, card(.8, .5, k => k.kurve([[-.29, .1], [.29, .1], [.27, .24], [.08, .2], [-.08, .27], [-.27, .22]], '#59b04a', { edge: .025 }), { cast: false }), 0, -.14, 0); g.suppe.visible = false; g.spitze = gruppe(g, 0, -1.42, .1); return g; } }, { kelle: 'L', schluessel: 'R', waffel: 'R', muetze: 'R' });
  const frei = () => f.handR.ding && f.handR.ding.name !== 'muetze' ? 'L' : 'R';
  f.wirbel.scale.set(.9, .3, 1); f.wv = 0; f.ab = false;
  /* cap off: it is in his free hand. The curl underneath rises like soft ice */
  const tausch = () => { f.muetze.visible = !f.ab; if (f.ab) f.traegt('muetze', f.grussLinks ? 'L' : frei()); else { const h = f.inHand('muetze'); if (h) f.traegt(null, h); } };
  f.muetzeAb = (an, zack) => { an = !!an; if (an !== f.ab) { f.ab = an; f.scheitel = an ? 4.45 : 4.12; if (!zack) f.grussZeit = 0; } if (zack) { f.grussZeit = -1; tausch(); f.wirbel.scale.y = an ? 1 : .3; f.wv = 0; } }; f.grussZeit = -1;
  /* the arm goes up by itself, the cap changes over, the arm sinks. A posture that holds this arm (fest) is left alone */
  const zieht = () => { const t = f.grussZeit++, h = f.inHand('muetze') ?? (f.grussLinks ? 'L' : frei()), arm = q => { if (f.fest?.['arm' + h] === undefined) Object.assign(f.Z, { ['arm' + h]: q['arm' + h], ['fore' + h]: q['fore' + h] }); }; if (t === 0) arm(greift('OPA', h, ...h === 'L' ? [-.62, 3.52] : [1.0, 3.44])); if (t === 2) tausch(); if (t === (f.ab ? 11 : 4)) { arm(f.ab ? greift('OPA', h, h === 'L' ? -.6 : .62, 1.62) : POSE11.OPA.ruhe); f.grussZeit = -1; } };
  f.launen = { prueft: { ...LAUNE.prueft, lid: .04, browA: -.1, browY: .2, tilt: -.1 } }; // he does not examine anybody, he is curious: brows up, his head a little aside, one eye larger than the other
  f.klecks = an => { const w = f.ding('waffel') ?? f.traegt('waffel'); w.klecks.visible = !!an; };
  f.ruehrt = (an, zack) => { f.ruehrend = !!an; if (an && f.inHand('kelle') === null) f.traegt('kelle'); };
  /* three fat drops, one after the other, for as long as the ladle is up */
  f.tropfenG = [0, 1, 2].map(i => { const m = put(gruppe(f.g), card(.7, .95, k => { k.kurve([[0, .88], [.22, .34], [0, .06], [-.22, .34]], '#59b04a', { edge: .04 }); k.dot(-.06, .32, .05, '#d9f5c8'); }, { cast: false }), 0, 0, 0); m.visible = false; m.userData.p = i / 3; return m; });
  f.tropft = an => { f.tropfend = !!an; const k = f.ding('kelle') ?? (an ? f.traegt('kelle') : null); if (k) k.suppe.visible = !!an; f.tropfenG.forEach((m, i) => { m.visible = false; m.userData.p = i / 3; }); };
  /* licks the drop off: the wafer comes to his mouth, the tongue, gone. About one second */
  f.leckt = zack => { if (zack) { f.klecks(false); f.leckZeit = -1; return; } f.leckZeit = 0; }; f.leckZeit = -1;
  /* the light from below, out of the pot */
  f.schein = put(Kopf, hof(1.05, '96,214,92', .85), .02, .16, .3); f.schein.visible = false; f.gruen = an => { f.schein.visible = !!an; };
  const V = new T.Vector3();
  f.extra = n => {
    const P = f.P, h = klemme(P.hocke), kn = klemme(P.knie), g = gemuet(P);
    lage.position.y = -.62 * h - .98 * kn + P.duck; const art = P.setzt > .35 ? 3 : kn > .5 ? 2 : h > .4 ? 1 : 0; beine.forEach((m, i) => { m.visible = i === art; }); const kurz = 1 - .3 * h - .5 * kn, HU = 1.15 * (1 - .5 * kn); f.schuerze.scale.y = kurz; f.schuerze.position.y = .5 + 1.78 * (1 - kurz); lage.position.x = Math.sin(P.lean) * HU + P.setzt * .3; lage.position.y += (Math.cos(P.lean) - 1) * HU; /* he bends at the hip */
    if (f.grussZeit >= 0) zieht();
    f.schnurr.forEach((q, i) => { const s = i ? 1 : -1, wie = f.mund === 'zu' ? 0 : .07; q.rotation.z = s * (g * .34 + wie); q.position.y = .36 + Math.max(0, g) * .015 + wie * .3; });
    f.wv = (f.wv + ((f.ab ? 1 : .3) - f.wirbel.scale.y) * .5) * .62; f.wirbel.scale.y = klemme(f.wirbel.scale.y + f.wv, .25, 1.35); f.wirbel.rotation.z = -P.tilt * .5 - P.nod * 1.5;
    if (f.ruehrend) { const w = n * .42, z = greift('OPA', f.inHand('kelle') ?? 'L', -.92 + Math.cos(w) * .2, 2.62 + Math.sin(w) * .07); for (const k in z) f.Z[k] = P[k] = z[k]; }
    if (f.leckZeit >= 0) { const t = f.leckZeit++, hand = f.inHand('waffel') ?? 'R'; if (t === 0) { f.vorher = { ['arm' + hand]: f.Z['arm' + hand], ['fore' + hand]: f.Z['fore' + hand] }; Object.assign(f.Z, greift('OPA', hand, hand === 'L' ? -.44 : .62, 2.24)); } f.zunge.visible = t > 5 && t < 11; if (t === 9 && f.ding('waffel')) f.ding('waffel').klecks.visible = false; if (t > 11) { Object.assign(f.Z, f.vorher); f.leckZeit = -1; f.zunge.visible = false; } }
    f.armL.position.z = P.hinten > .5 ? -.12 : .16; f.armR.position.z = P.hinten > .5 ? -.14 : .24;
    const hk = f.inHand('kelle'); if (hk) f['hand' + hk].dreh = (hk === 'L' ? -1 : 1) * P.kelle * 1.95; aufrecht(f);
    f.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * Math.max(.05, .17 + P.browA * (P.browA < 0 ? .3 : .75)); }); /* boundlessly polite: even when he doubts something his brows never form a frown */
    const neu = P.browY > .17 && P.browA < -.05 && P.tilt < -.05; f.eyes.forEach((e, i) => { const s = neu && i ? 1.14 : 1; e.g.scale.set(s, s, 1); if (neu) e.lid.visible = f.blink < 1.5; });
    miene(f);
    if (f.tropfend && f.ding('kelle')) { f.g.updateWorldMatrix(true, true); f.ding('kelle').spitze.getWorldPosition(V); f.g.worldToLocal(V); f.tropfenG.forEach((m, i) => { const u = m.userData; u.p += .075; if (u.p > 1) u.p -= 1; m.visible = u.p > .08; m.position.set(V.x + (i - 1) * .05, V.y - .55 - u.p * u.p * 2.3, .55); m.scale.set(1, .8 + u.p * .5, 1); }); }
  };
  f.leer = () => { f.fest = null; f.muetzeAb(false, true); f.traegt(null, 'L'); f.traegt(null, 'R'); f.ruehrend = false; f.grussLinks = false; f.gruen(false); f.tropft(false); f.leckZeit = -1; f.zunge.visible = false; f.sofort({ lean: 0, tilt: 0, nod: 0, sq: 0, y: 0, ...POSE11.OPA.ruhe }); };
  f.sofort(POSE11.OPA.ruhe); return f;
}

/* ---------- Lehne: the back of a chair on two legs ---------- */
const NACHT = '#26406f', NACHT2 = '#182b4e', HEMD = '#a8b2b4', FAHL = '#dcb48e', FAHL2 = '#c4946c';
export function lehne(parent) {
  const f = new Figur(parent, 'LEHNE', { x: 1.6, z: .7 }); f.headY = 4.0; f.kopfH = 5.15; f.scheitel = 5.35; Object.assign(f.P, { fuss: 0 }); Object.assign(f.Z, f.P); const B = f.body, HUEFTE = 2.05;
  put(f.g, card(1.4, 2.4, k => { for (const s of [-1, 1]) { k.cut([[s * .06, .16], [s * .29, .16], [s * .33, 2.3], [s * .01, 2.3]], NACHT, { edge: .04 }); k.line([[s * .17, .3], [s * .18, 2]], NACHT2, .02); k.rect(s * .18 - .15, .17, .3, .12, '#33507f', { edge: .02 }); } k.kurve([[-.48, .02], [-.04, .02], [-.05, .24], [-.3, .26]], '#4a3426', { edge: .035 }); }), 0, 0, -.02);
  f.schuh = put(f.g, card(1, .5, k => { k.kurve([[-.02, .02], [.46, .02], [.3, .26], [.04, .24]], '#4a3426', { edge: .035 }); k.line([[.02, .06], [.38, .06]], '#2a1c12', .035); }), 0, 0, .02);
  const O = f.oben = gruppe(B, 0, -HUEFTE, 0); B.position.y = HUEFTE; /* he bends at the hip, like a board */
  put(O, card(1.7, 2.3, k => { k.cut([[-.36, .04], [.36, .04], [.4, .9], [.6, 1.72], [.58, 1.92], [.16, 2], [-.16, 2], [-.58, 1.92], [-.6, 1.72], [-.4, .9]], HEMD); k.cut([[-.2, 2.04], [0, 1.72], [.2, 2.04]], '#8b9698', { edge: .025 }); k.rect(-.13, 1.86, .26, .34, FAHL2, { edge: .025 }); }), 0, 1.98, 0);
  put(O, card(1.4, 2.2, k => { for (const s of [-1, 1]) { k.line([[s * .27, 1.35], [s * .33, 2]], '#7d5a35', .13); k.line([[s * .27, 1.35], [s * .33, 2]], NACHT, .1); } k.cut([[-.37, .02], [.37, .02], [.36, .72], [.32, 1.42], [-.32, 1.42], [-.36, .72]], NACHT); k.rect(-.38, .5, .76, .09, NACHT2, { edge: .015 }); for (const s of [-1, 1]) k.dot(s * .27, 1.35, .05, '#c9ced1'); }), 0, 1.98, .04);
  /* his folding rule, the only cheerful thing about him */
  put(O, card(.6, 1, k => { k.rect(-.08, .04, .075, .66, F.gelb, { edge: .025 }); k.rect(.005, .04, .075, .56, '#f2bd22', { edge: .025 }); for (let i = 0; i < 6; i++) k.line([[-.075, .12 + i * .095], [-.035, .12 + i * .095]], F.tusche, .014); }), .11, 2.98, .05); put(O, card(.5, .5, k => k.rect(-.16, .02, .32, .27, '#30508a', { edge: .022 })), .1, 2.8, .06);
  f.arm('armL', -.56, 3.72, .12, .92, HEMD, { w: .125, haut: FAHL }); f.arm('armR', .56, 3.72, .2, .92, HEMD, { w: .125, haut: FAHL }); O.add(f.armL, f.armR); O.add(f.head);
  const K = f.head; K.position.set(0, 4, .1); K.scale.setScalar(1.13);
  gesicht(f, G => {
    put(G, card(1.4, 1.5, k => { for (const s of [-1, 1]) k.ell(s * .42, .55, .08, .16, FAHL2, { edge: .03 }); k.cut([[-.3, -.02], [.3, -.02], [.39, .1], [.4, 1], [-.4, 1], [-.39, .1]], FAHL); k.cut([[-.41, .84], [-.42, 1.16], [.42, 1.16], [.41, .84], [.34, .98], [-.34, .98]], '#4b4a50', { edge: .035 }); for (let i = 0; i < 26; i++) { const x = -.32 + (i * .137 % .64), y = .03 + (i * .071 % .2); k.dot(x, y, .011, '#a07c60'); } for (const s of [-1, 1]) k.line([[s * .28, .24], [s * .27, .4]], '#bb8f6c', .02); }), 0, 0, 0);
    auge11(f, -.185, .7, .15, FAHL2); auge11(f, .185, .7, .15, FAHL2); f.braue(-.19, .85, .29, '#4b4a50', .075); f.braue(.19, .85, .29, '#4b4a50', .075);
    f.muender(0, .17, .62, .09); f.m.zu.removeFromParent(); f.m.zu = strich(f, .17, .09, .3, [[-.5, 0], [.5, 0]], .042); f.lachen = strich(f, .17, .09, .3, [[-.62, .42], [-.36, .02], [0, -.12], [.36, .02], [.62, .42]], .05); f.lachen.visible = false; f.sagMund('zu');
    put(G, card(.4, .7, k => { k.cut([[-.06, .5], [.06, .5], [.1, .1], [.05, .04], [-.06, .04], [-.1, .1]], FAHL2, { edge: .025 }); }), 0, .24, .12);
  });
  handgruppen(f); f.loeffelK = put(f.handR, loeffelKarte(), 0, 0, .04); f.loeffelK.visible = false; f.loeffel = an => { f.loeffelK.visible = !!an; };
  /* ten chairs in front of his belly: the same card that stands in the grass later. His face stays free above the uppermost seat */
  f.stapelG = gruppe(O, 0, 1.95, .3); put(f.stapelG, stapelkarte(), 0, -.15, 0); f.stapelG.visible = false;
  f.haltStapel = [-1, 1].map(s => { const m = put(f.stapelG, card(.5, .5, k => { k.kurve([[-.17, .1], [.17, .1], [.19, .24], [.1, .34], [-.12, .34], [-.19, .24]], FAHL, { edge: .03 }); for (const q of [-.05, .05]) k.line([[q, .13], [q, .27]], FAHL2, .016); }), s * .56, .26, .03); return m; });
  f.stapel = (an, zack) => { an = !!an; if (an === f.stapelG.visible) return; f.stapelG.visible = an; f.scheitel = an ? 6.4 : 5.35; if (an) { f.fest = { ...POSE11.LEHNE.stapel }; (zack ? f.sofort : f.setz).call(f, f.fest); } else { f.fest = null; (zack ? f.sofort : f.setz).call(f, POSE11.LEHNE.ruhe); } };
  /* he speaks to where a face should be. Then, in four steps, down to where it is. p 0..1 */
  f.sucht = p => { const q = Math.ceil(klemme(p) * 4) / 4; f.fest = { ...(f.stapelG.visible ? POSE11.LEHNE.stapel : {}), lookX: f.suchtX ?? -.7, lookY: -1.45 * q, lid: .5 + q * .12, nod: -.12 * q, lean: (f.suchtX ?? -.7) < 0 ? .13 * q : -.13 * q }; if (p < 0) f.fest = f.stapelG.visible ? { ...POSE11.LEHNE.stapel } : null; f.setz(f.fest ?? { nod: 0, lean: 0 }); };
  f.fussZeit = -1; f.fuss = (weit = 1) => { f.fussZeit = 0; f.fussWeit = weit; };
  /* a bird that has nothing against him */
  const v = f.vogelG = gruppe(O, -.63, 3.88, .16); v.k = [k => vogelBild(k, 0), k => vogelBild(k, 1), k => vogelBild(k, 2), k => vogelBild(k, 3)].map(z => { const m = put(v, card(.9, .8, z, { px: 170 }), 0, 0, 0); m.visible = false; return m; }); v.scale.setScalar(.88); v.art = 'aus'; v.n = 0;
  f.vogel = art => { v.art = art; v.n = 0; v.visible = art !== 'aus'; v.k.forEach((m, i) => { m.visible = i === (art === 'starr' ? 3 : 0); }); }; f.vogel('aus');
  f.extra = n => {
    const P = f.P, G = f.gesicht; f.head.position.y = f.headY + P.nod; f.head.rotation.z = P.tilt * .3; /* hardly anything moves in this face: the lids and one eyebrow */
    B.rotation.z = P.lean; const lid = Math.max(.42, P.lid); if (P.lid < 1.4) f.eyes.forEach(e => { if (f.blink >= 1.5) { e.lid.visible = true; e.lid.scale.y = .35 + lid * .75; e.lid.position.y = -e.r * 1.5 * e.lid.scale.y + e.r * (1 - lid); } }); const [a, b] = f.brows; a.rotation.z = 0; a.position.y = a.userData.y; b.rotation.z = klemme(-P.browA * .5, -.22, .22); b.position.y = b.userData.y + klemme(P.browY, -.04, .2) * .75; f.lachen.visible = !!f.strahlt && f.mund === 'zu'; if (f.lachen.visible) { f.m.zu.visible = false; a.position.y += .07; b.position.y += .07; b.rotation.z = 0; if (f.blink >= 1.5) f.eyes.forEach(e => { e.lid.visible = false; }); } /* once in a while there is a museum */
    if (f.fussZeit >= 0) { const t = f.fussZeit++, w = [0, -.04, .14, .3, .3, .16, 0][t] ?? 0; f.schuh.position.x = w * f.fussWeit; f.schuh.position.y = t > 0 && t < 6 ? .05 : 0; if (t > 6) f.fussZeit = -1; }
    if (f.stapelG.visible) { f.stapelG.rotation.z = Math.sin(n * .23) * .012 - P.lean * .4; }
    if (v.art === 'kratzt') { v.n++; const an = Math.floor(v.n / 3) % 2; v.k[0].visible = false; v.k[1].visible = !an; v.k[2].visible = !!an; }
    aufrecht(f);
  };
  f.leer = () => { f.stapel(false, true); f.fest = null; if (f.strahlt) { f.strahlt = false; f.sagMund('zu'); } f.loeffel(false); f.vogel('aus'); f.fussZeit = -1; f.schuh.position.set(0, 0, .02); f.sofort({ lean: 0, tilt: 0, nod: 0, sq: 0, y: 0, ...POSE11.LEHNE.ruhe }); };
  f.sofort(POSE11.LEHNE.ruhe); return f;
}
/* 0 sits, 1 and 2 scratch with one foot, 3 was about to fly away */
function vogelBild(k, art) { const C = '#6f86a6', D = '#4d6180'; const offen = art === 3; if (offen) { k.kurve([[-.12, .4], [-.3, .74], [-.1, .7], [.02, .46]], D, { edge: .025 }); art = 0; } if (!art) for (const x of [-.06, .06]) k.line([[x, .02], [x, .14]], '#c98a2a', .03); else k.line([[-.05, .02], [-.04, .14]], '#c98a2a', .03); k.kurve([[-.38, .3], [-.44, .24], [-.18, .16], [-.14, .3]], D, { edge: .02 }); k.kurve([[-.2, .12], [.12, .1], [.24, .3], [.18, .56], [-.04, .6], [-.2, .4]], C, { edge: .028 }); if (offen) k.kurve([[-.06, .34], [-.14, .78], [.1, .72], [.14, .36]], D, { edge: .025 }); else k.kurve([[-.18, .2], [.06, .18], [.04, .34], [-.12, .4]], D, { edge: .015 }); k.cut([[.18, .5], [.36, .44], [.18, .38]], '#e2a02e', { edge: .015 }); if (art) { k.line([[.08, .14], [.24, .28], [.1 + art * .04, .46 + art * .03]], '#c98a2a', .03); k.line([[-.01, .5], [.09, .48]], F.tusche, .025); } else { k.dot(.07, .48, .05, '#fff'); k.dot(.085, .48, .028, F.tusche); } }

/* ---------- Kurz ---------- */
const GRAU = '#8f999f', GRAU2 = '#69747b', ERDE = '#a9683f', ERDE2 = '#8c5230', BOB = '#231a22', BERNSTEIN = '#f0a82a';
export function kurz(parent) {
  const f = new Figur(parent, 'KURZ', { x: 0, z: 0 }); f.headY = 1.56; f.kopfH = 2.75; f.scheitel = 2.98; const B = f.body, SITZ = .82;
  f.beine = put(B, card(1.4, 1.1, k => { for (const s of [-1, 1]) { k.cut([[s * .05, .2], [s * .32, .2], [s * .36, .95], [s * .02, .95]], GRAU, { edge: .035 }); k.kurve([[s * .02, .02], [s * .48, .02], [s * .44, .24], [s * .34, .34], [s * .06, .34]], '#4b3a2c', { edge: .035 }); k.line([[s * .06, .07], [s * .43, .07]], '#2a1f17', .04); } }), 0, 0, -.01);
  put(B, card(1.6, 1.2, k => { k.kurve([[-.46, .04], [.46, .04], [.52, .4], [.5, .74], [.22, .88], [-.22, .88], [-.5, .74], [-.52, .4]], GRAU); k.line([[0, .06], [0, .76]], GRAU2, .035); k.cut([[-.2, .9], [0, .66], [-.3, .72]], GRAU2, { edge: .02 }); k.cut([[.2, .9], [0, .66], [.3, .72]], GRAU2, { edge: .02 }); k.rect(-.4, .4, .28, .2, '#9ea8ad', { edge: .02 }); k.line([[-.3, .54], [-.3, .72]], BERNSTEIN, .045); k.line([[-.22, .54], [-.22, .66]], '#2f7f86', .045); k.rect(-.47, .1, .94, .1, GRAU2, { edge: .015 }); }, { px: 170 }), 0, .76, .02);
  f.name11 = put(B, card(.6, .3, k => { k.rect(-.18, .04, .36, .16, F.creme, { edge: .018 }); k.text('Kurz', 0, .075, .13, F.tusche); }, { px: 260, cast: false }), .25, 1.17, .04);
  f.arm('armL', -.52, 1.42, .16, .4, GRAU, { w: .14, haut: ERDE }); f.arm('armR', .52, 1.42, .2, .4, GRAU, { w: .14, haut: ERDE });
  f.gurt = put(B, card(1.6, 1.2, k => { k.line([[.34, 1], [-.5, .06]], '#1c2126', .16); k.line([[.34, 1], [-.5, .06]], '#3b454d', .12); k.line([[.31, 1], [-.5, .1]], '#59656e', .014); }), 0, .68, .1);
  const H = f.head; H.position.z = .12;
  put(H, card(1.9, 1.7, k => { k.kurve([[-.66, .14], [-.3, .22], [.3, .22], [.66, .14], [.74, .7], [.6, 1.22], [0, 1.42], [-.6, 1.22], [-.74, .7]], BOB); k.line([[-.6, .3], [-.63, .8]], '#4a3846', .03); k.line([[.6, .3], [.63, .8]], '#4a3846', .03); }), 0, 0, -.05);
  gesicht(f, G => {
    put(G, card(1.6, 1.5, k => { k.ell(0, .6, .57, .6, ERDE, { n: 26, edge: .045 }); for (const s of [-1, 1]) k.dot(s * .36, .36, .1, 'rgba(214,70,40,.28)'); }), 0, 0, 0);
    auge11(f, -.21, .62, .165, ERDE2); auge11(f, .21, .62, .165, ERDE2); f.braue(-.21, .87, .26, BOB, .06); f.braue(.21, .87, .26, BOB, .06); f.muender(0, .22, .7, .09); mienen(f, .21, .24, .09, true); put(G, card(.4, .3, k => k.kurve([[-.08, .05], [.08, .05], [.1, .13], [0, .21], [-.1, .13]], ERDE2, { edge: .022 })), 0, .34, .12);
  });
  put(H, card(1.7, .8, k => { k.cut([[-.6, .08], [-.4, .02], [-.12, .1], [.12, .1], [.4, .02], [.6, .08], [.54, .4], [.3, .54], [-.3, .54], [-.54, .4]], BOB, { edge: .035 }); }), 0, .86, .07);
  /* the lamp on her forehead */
  put(H, card(1.7, .5, k => { k.kurve([[-.66, .06], [0, .16], [.66, .06], [.66, .22], [0, .34], [-.66, .22]], '#4a5560', { edge: .025 }); }), 0, 1.0, .1);
  f.lampe = put(H, card(.8, .7, k => { k.ell(0, .34, .24, .23, '#59656e', { edge: .035 }); k.ell(0, .34, .165, .16, BERNSTEIN, { edge: .012 }); k.dot(-.05, .39, .05, '#fff3c4'); }, { glow: '#ffb636', glowI: .35, px: 170 }), 0, .83, .16);
  f.lenkrad = put(B, card(2, 1.3, k => { const G = k.g, ring = (c, w) => { G.strokeStyle = c; G.lineWidth = w; G.lineCap = 'butt'; G.beginPath(); G.ellipse(0, .06, .6, .56, 0, 0, Math.PI); G.stroke(); }; ring('#7d5a35', .19); ring(F.pappe, .175); ring('#efe2c2', .115); k.cut([[-.56, .02], [.56, .02], [.54, .13], [.14, .24], [-.14, .24], [-.54, .13]], '#efe2c2', { edge: .03 }); k.ell(0, .14, .15, .12, '#7f8a91', { edge: .02 }); }), 0, SITZ, .3);
  handgruppen(f);
  /* behind the wheel she is a bust: the origin lies at the lower edge of the window, and she is as small as her car. Without it she stands on her feet (episode 12) */
  f.faehrt = an => { f.sitzt = !!an; f.beine.visible = f.name11.visible = !an; f.gurt.visible = f.lenkrad.visible = !!an; const d = an ? 1.08 : 0; f.g.scale.set(an ? .6 : 1, an ? .6 : 1, an ? .28 : 1); f.kopfH = 2.75 - d; f.scheitel = 2.98 - d; f.headY = 1.56 - d; f.fest = an ? { ...POSE11.KURZ.faehrt } : null; f.sofort(an ? POSE11.KURZ.faehrt : POSE11.KURZ.ruhe); for (const m of B.children) if (m !== f.head) m.position.y = (m.userData.y0 ??= m.position.y) - d; f.armL.position.z = f.armR.position.z = an ? .36 : .2; };
  f.extra = () => { miene(f); aufrecht(f); };
  f.leer = () => f.faehrt(true); f.faehrt(true); return f;
}

/* ---------- the chicken. Not a figure: it has other worries. nah at 1.45 high, origin under its cushion ---------- */
const KAMM = '#d8352a';
export function huhn() {
  const g = new T.Group(), H = { g, art: 'vorn', zeit: 0, funkAn: false }, leib = gruppe(g, 0, .2, 0);
  put(g, card(1.7, .5, k => { k.kurve([[-.68, .1], [-.3, .04], [.3, .04], [.68, .1], [.74, .24], [.66, .36], [-.66, .36], [-.74, .24]], '#7f95b8'); for (const s of [-1, 1]) k.dot(s * .68, .22, .045, '#5b7096'); k.line([[-.6, .2], [.6, .2]], '#5b7096', .022); }), 0, 0, -.02);
  const kamm = (k, x, y, s = 1) => k.kurve([[x - .2 * s, y - .04], [x - .22 * s, y + .14], [x - .1 * s, y + .1], [x - .04 * s, y + .24], [x + .06 * s, y + .12], [x + .16 * s, y + .19], [x + .2 * s, y - .04]], KAMM, { edge: .028 });
  /* round as a ball */
  const rumpf = put(leib, card(1.7, 1.2, k => { k.kurve([[-.5, .06], [.5, .06], [.72, .4], [.62, .82], [.3, 1.02], [-.3, 1.02], [-.62, .82], [-.72, .4]], '#fdfaf0', { edge: .045 }); for (const [x, y] of [[-.3, .3], [-.1, .22], [.12, .26], [.32, .32], [-.2, .44], [.02, .4], [.24, .48]]) k.line([[x - .05, y + .04], [x, y], [x + .05, y + .04]], '#d5d0bf', .02); }, { px: 170 }), 0, .04, 0);
  const fluegel = [-1, 1].map(s => put(leib, card(.7, .8, k => { k.kurve([[s * -.08, .62], [s * .14, .62], [s * .24, .34], [s * .16, .08], [s * .02, .14], [s * -.12, .3]], '#f3eedd', { edge: .032 }); k.line([[s * .04, .2], [s * .06, .42]], '#d5d0bf', .02); }, { px: 170 }), s * .62, .22, .03));
  put(leib, card(1.7, 1.2, k => { k.line([[.5, .98], [-.56, .16]], '#1c2126', .15); k.line([[.5, .98], [-.56, .16]], '#4d5a63', .11); k.rect(-.64, .06, .2, .16, '#c9ced1', { edge: .02 }); k.flat(-.59, .11, .1, .06, KAMM); }, { px: 170 }), 0, .04, .05);
  for (const s of [-1, 1]) put(leib, card(.5, .3, k => { for (const q of [-.1, 0, .1]) k.line([[q * .4, .2], [q, .05]], '#7d5a35', .07); for (const q of [-.1, 0, .1]) k.line([[q * .4, .2], [q, .05]], '#eda12c', .045); }, { px: 170 }), s * .24, -.04, .06);
  /* head from the front */
  const kopf = gruppe(leib, 0, .86, .09), v = gruppe(kopf), d = gruppe(kopf);
  put(v, card(1.2, 1.1, k => { kamm(k, 0, .66); k.kurve([[-.22, .02], [.22, .02], [.34, .3], [.28, .62], [0, .74], [-.28, .62], [-.34, .3]], '#fdfaf0', { edge: .038 }); for (const s of [-1, 1]) k.kurve([[s * .01, .2], [s * .12, .16], [s * .1, .02], [s * .02, .04]], KAMM, { edge: .018 }); k.cut([[-.12, .33], [0, .4], [.12, .33], [0, .16]], '#eda12c', { edge: .025 }); k.line([[-.1, .31], [0, .28], [.1, .31]], '#a86a12', .016); for (const s of [-1, 1]) { k.dot(s * .17, .47, .1, '#17161c'); k.dot(s * .17, .47, .085, '#fff'); } }, { px: 190 }), 0, 0, 0);
  const pupillen = put(v, card(.7, .3, k => { for (const s of [-1, 1]) { k.dot(s * .17, .15, .048, F.tusche); k.dot(s * .17 + .015, .17, .014, '#fff'); } }, { cast: false, px: 190 }), 0, .32, .02);
  const lider = put(v, card(.8, .4, k => { for (const s of [-1, 1]) { k.dot(s * .17, .2, .1, '#eadfc6'); k.line([[s * .17 - .08, .18], [s * .17, .15], [s * .17 + .08, .18]], F.tusche, .025); } }, { cast: false, px: 190 }), 0, .27, .03); lider.visible = false;
  /* three quarters, towards the child on its right */
  put(d, card(1.3, 1.1, k => { kamm(k, -.02, .66); k.kurve([[-.26, .02], [.2, .02], [.34, .3], [.3, .6], [.02, .74], [-.28, .62], [-.36, .3]], '#fdfaf0', { edge: .038 }); k.kurve([[.14, .2], [.26, .16], [.25, 0], [.15, .02]], KAMM, { edge: .018 }); k.cut([[.16, .42], [.56, .3], [.18, .2]], '#eda12c', { edge: .025 }); k.line([[.18, .31], [.46, .3]], '#a86a12', .016); k.dot(.08, .48, .12, '#17161c'); k.dot(.08, .48, .105, '#fff'); k.dot(.29, .5, .07, '#17161c', .09); k.dot(.29, .5, .058, '#fff', .078); k.dot(.125, .48, .055, F.tusche); k.dot(.315, .5, .036, F.tusche, .045); k.dot(.14, .5, .016, '#fff'); k.dot(.325, .515, .012, '#fff'); }, { px: 190 }), .02, 0, 0); d.visible = false;
  /* asleep: no head, only a hump of feathers, and one end of the comb */
  const schlaf = gruppe(leib, 0, 0, .1); put(schlaf, card(1.7, 1.4, k => { kamm(k, -.34, .98, .8); k.kurve([[-.62, .5], [-.5, .98], [-.16, 1.14], [.16, 1.0], [.3, .7], [.1, .46], [-.3, .36]], '#f3eedd', { edge: .04 }); for (const [a, b, c, e] of [[-.44, .6, -.3, .86], [-.24, .54, -.12, .86], [-.02, .56, .06, .82]]) k.line([[a, b], [c, e]], '#d5d0bf', .025); }, { px: 170 }), 0, 0, 0); schlaf.visible = false;
  /* a handset that lies in front of it, and one foot on the key */
  const fu = gruppe(g, 0, 0, .3); put(fu, card(1.1, .5, k => { k.line([[-.5, .2], [-.26, .22]], '#2b2d33', .06); k.kurve([[-.3, .05], [.36, .05], [.4, .2], [.36, .34], [-.3, .34], [-.34, .2]], '#e0a52c', { edge: .03 }); for (let i = 0; i < 4; i++) k.line([[-.2 + i * .06, .12], [-.2 + i * .06, .28]], '#5a3d10', .024); k.dot(.2, .22, .07, '#5a3d10'); k.dot(.33, .28, .025, '#7fd06a'); }, { px: 190 }), .08, -.02, 0); put(fu, card(.5, .5, k => { k.line([[-.02, .46], [0, .2]], '#7d5a35', .075); for (const q of [-.12, 0, .12]) k.line([[0, .2], [q, .06]], '#7d5a35', .07); k.line([[-.02, .46], [0, .2]], '#eda12c', .05); for (const q of [-.12, 0, .12]) k.line([[0, .2], [q, .06]], '#eda12c', .046); }, { px: 190 }), .27, .13, .02); fu.visible = false;
  const zeig = art => { v.visible = art === 'vorn'; d.visible = art === 'schaut'; kopf.visible = art !== 'schlaeft'; schlaf.visible = art === 'schlaeft'; };
  H.schaut = (an, zack) => { const art = an ? 'schaut' : 'vorn'; if (H.art === art && !zack) return; H.art = art; H.zeit = zack ? 99 : 0; if (zack) { pupillen.position.x = 0; zeig(art); } };
  H.schlaeft = (an, zack) => { const art = an ? 'schlaeft' : 'vorn'; if (H.art === art && !zack) return; H.art = art; H.zeit = zack ? 99 : 0; if (zack) { pupillen.position.x = 0; zeig(art); } };
  H.funk = (an, zack) => { fu.visible = H.funkAn = !!an; }; H.nick = -1; H.nickt = () => { H.nick = 0; };
  H.leer = () => { H.schaut(false, true); H.funk(false, true); H.nick = -1; };
  let blink = 30;
  /* 12 times a second */
  H.tick = n => {
    const t = H.zeit++; if (H.art === 'schaut') { pupillen.position.x = t < 2 ? 0 : t < 5 ? .02 : .042; if (t === 11) { kopf.scale.x = .8; } if (t === 12) zeig('schaut'); if (t === 13) kopf.scale.x = 1; } else if (H.art === 'vorn' && t < 3) { pupillen.position.x = 0; kopf.scale.x = t < 2 ? .85 : 1; if (t === 1) zeig('vorn'); } else if (H.art === 'schlaeft' && t === 1) zeig('schlaeft');
    if (--blink < 0) blink = 34 + Math.random() * 50; lider.visible = blink < 2; leib.scale.set(1, 1 + Math.sin(n * (H.art === 'schlaeft' ? .13 : .2)) * (H.art === 'schlaeft' ? .026 : .01), 1); kopf.rotation.z = Math.sin(n * .07) * .015; kopf.position.y = .86;
    if (H.nick >= 0) { kopf.position.y = .86 - ([.05, .11, .06, 0, .05, .1, .04, 0][H.nick] ?? 0); if (++H.nick > 8) H.nick = -1; }
  };
  return H;
}

/* ---------- postures: pure target values for halte(f, pose, zack) ---------- */
const RUHE_HELD = { ...haende('HELD', [-.67, .42], [.67, .42]) };
export const POSE11 = {
  HELD: {
    ruhe: RUHE_HELD,
    fenster: { ...haende('HELD', [.34, .74], [1.02, .66]), lean: -.2, tilt: .06, lookX: .8, lookY: -.7 }, /* leans out to the right and pulls; `zieht` is the other half of a pull */
    zieht: { ...haende('HELD', [.72, .62], [.5, .9]), lean: -.12, tilt: .02, lookX: .8, lookY: -.7 },
    klappe: { ...haende('HELD', [-.26, .92], [.26, .92]), lookX: .3, lookY: -.4 },
    funk: { ...greift('HELD', 'R', .66, 1.3), lookX: .5, lookY: .1 },
    telefon: { ...greift('HELD', 'R', .88, 1.68), tilt: -.08 },
    haeltHin: { ...greift('HELD', 'L', -1.05, 1.95), tilt: -.05, lean: .05, lookX: -1, lookY: .8 }, /* stretches to hold the telephone to Opa's ear, on his left */
    fluestert: { ...haende('HELD', [-.74, 1.12], [.44, 1.36]), lean: -.17, tilt: -.07, lookX: 1, lookY: -.75 },
    zeigt: { ...haende('HELD', [-.2, 1.0], [1.3, 1.95]), lookX: -1, lookY: .15 },
    tafel: { ...haende('HELD', [-.56, .78], [.56, .78]) }, /* carries the board in front of him */
    drueckt: { ...greift('HELD', 'R', 1.2, 1.75), lookX: 1, lookY: .5 },
    zieheHoch: { ...haende('HELD', [-.7, 2.1], [.7, 2.1]) } /* both arms up, for the vest */
  },
  OPA: {
    ruhe: { ...haende('OPA', [-.6, 1.19], [.64, 1.19]), hocke: 0, setzt: 0, knie: 0, kelle: 0, hinten: 0 },
    schaut: { ...haende('OPA', [-.5, 1.5], [.5, 1.35]), lean: .5, nod: -.12, tilt: .1, lookX: -.7, lookY: -1 }, /* bent over the rim from the hip */
    haendeWeg: { ...haende('OPA', [-.16, 1.5], [.16, 1.5]), hinten: 1 }, /* on his back, to be on the safe side */
    gruss: { ...greift('OPA', 'R', 1.22, 3.2), lean: .04, nod: -.05 },
    verbeugt: { ...greift('OPA', 'R', .34, 1.6), lean: -.42, nod: -.16, tilt: -.12, lookX: .6, lookY: -.8 },
    setzen: { ...haende('OPA', [-.62, 1.62], [.2, 1.5]), hocke: .3, setzt: 1, knie: 0, lean: .1, lookX: 1, lookY: -.3 },
    kniet: { ...haende('OPA', [-.4, 1.35], [.86, 2.1]), knie: 1, hocke: 0, lean: -.05, tilt: -.06, lookX: 1, lookY: .1 },
    hoert: { ...haende('OPA', [-.86, 1.55], [.72, 1.4]), tilt: -.14, lean: -.05, lookX: .8, lookY: -.2 },
    kelle: { ...greift('OPA', 'L', -.82, 3.3), kelle: 1.42, lookX: -.8, lookY: .7 },
    ruehrt: { ...greift('OPA', 'L', -.92, 2.62), kelle: 0, lookX: -.8, lookY: -.6 },
    waffel: { ...greift('OPA', 'R', 1.12, 2.4) },
    schluessel: { ...greift('OPA', 'R', 1.1, 3.1), lookX: .8, lookY: .4 },
    klappe: { ...haende('OPA', [-.34, 1.95], [.34, 1.95]) },
    weist: { ...greift('OPA', 'L', -1.5, 2.2), lookX: -.8, lookY: 0 }
  },
  LEHNE: {
    ruhe: { ...haende('LEHNE', [-.72, 1.83], [.72, 1.83]) },
    stramm: { ...haende('LEHNE', [-.58, 1.815], [.58, 1.815]), lean: 0, tilt: 0, nod: .05, lookX: 0, lookY: .1 },
    stapel: { ...haende('LEHNE', [-.66, 2.32], [.66, 2.32]), lean: 0 },
    kinn: { lean: -.05, nod: .08, lookX: 1, lookY: .2 }, /* points with his chin, his arms are full */
    loeffel: { ...greift('LEHNE', 'R', .98, 3.5) },
    nase: { ...greift('LEHNE', 'R', .2, 4.22) },
    zeigt: { ...greift('LEHNE', 'R', 2.1, 3.9), lookX: 1 }
  },
  KURZ: { ruhe: { ...haende('KURZ', [-.72, .72], [.72, .72]) }, faehrt: { ...haende('KURZ', [-.52, 1.2], [.52, 1.2]) } }
};
