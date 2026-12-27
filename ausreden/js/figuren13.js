// Episode 13: the bridegroom, the pyjamas of the child, what Opa does under his cap, and what they hold in their hands. Drawings and postures only, when they do what is in regie13.js.
// Everything that can be switched is a state and takes `zack` (final state at once).
import { card, put, gruppe, F } from './papier.js';
import { Figur } from './figuren.js';
import { greift, gesicht, mienen, miene, bogen, handgruppen, aufrecht, klemme } from './figuren11.js';
import { innen } from './pappe11.js';
import { strauss } from './dinge13.js';
export { TRAGEN13, schaum13 } from './dinge13.js';
import { fx } from './ton.js';

const FLIEDER = '#8f79c4', FLIEDER2 = '#6c58a0', FLIEDER3 = '#a893d8', HAUT = '#f0c3a0', HAUT2 = '#d99f7a', STROH = '#e0bd62', STROH2 = '#b98f38', SOCKE = '#8fc6ea';
const beide = (wer, l, r) => ({ ...greift(wer, 'L', ...l), ...greift(wer, 'R', ...r) });

/* ---------- the bridegroom: narrow, a long neck, large ears, a suit that is too small. The only violet one, and the only one who fidgets ---------- */
export function braeutigam(parent) {
  const f = new Figur(parent, 'BRÄUTIGAM', { x: 0, z: 1 }); f.headY = 2.42; f.kopfH = 3.78; f.scheitel = 3.72; const B = f.body, vorn = gruppe(B), hinten = gruppe(B); hinten.visible = false;
  /* one card per leg: they trip along. Trousers down to the ankle, below them only socks */
  const socke = (k, s) => { k.kurve([[s * .02, .02], [s * .5, .02], [s * .48, .16], [s * .32, .24], [s * .3, .4], [s * .07, .4], [s * .05, .2]], SOCKE, { edge: .032 }); for (const [x, y] of [[.12, .12], [.24, .16], [.36, .1], [.16, .3], [.25, .27]]) k.dot(s * x, y, .026, '#fff'); if (s > 0) k.kurve([[.4, .04], [.52, .05], [.53, .15], [.42, .16]], HAUT, { edge: .018 }); };
  f.beine = [-1, 1].map(s => put(B, card(1.4, 1.5, k => { socke(k, s); k.cut([[s * .04, .2], [s * .31, .2], [s * .33, 1.3], [s * .01, 1.3]], FLIEDER2, { edge: .035 }); k.line([[s * .18, .24], [s * .18, 1.1]], '#5a4888', .022); }), 0, 0, -.02));
  /* in the grass: soles to us */
  f.sitzbein = put(B, card(2.2, 1.2, k => { for (const s of [-1, 1]) { k.kurve([[s * .04, .14], [s * .66, .02], [s * .82, .2], [s * .7, .5], [s * .3, .62], [s * .02, .56]], FLIEDER2, { edge: .035 }); k.kurve([[s * .36, .0], [s * .76, .0], [s * .82, .34], [s * .7, .56], [s * .44, .56], [s * .34, .3]], SOCKE, { edge: .032 }); for (const [x, y] of [[.48, .14], [.64, .12], [.5, .32], [.68, .34], [.58, .46]]) k.dot(s * x, y, .03, '#fff'); if (s > 0) k.ell(.47, .56, .085, .1, HAUT, { edge: .02, n: 12 }); } }), 0, .72, .14); f.sitzbein.visible = false;
  put(vorn, card(1.5, 1.6, k => { const p = k.kurve([[-.36, .04], [.36, .04], [.4, .34], [.3, .66], [.46, 1.1], [.36, 1.3], [-.36, 1.3], [-.46, 1.1], [-.3, .66], [-.4, .34]], FLIEDER);
    k.cut([[-.17, 1.32], [.17, 1.32], [.02, .68], [-.02, .68]], '#fffaf0', { edge: .025 }); for (const s of [-1, 1]) k.cut([[s * .16, 1.34], [s * .33, 1.22], [s * .25, 1.0], [s * .02, .66]], FLIEDER3, { edge: .025 });
    /* one button holds everything, and the cloth pulls towards it */ innen(k, p, () => { for (const [y, w] of [[.76, .22], [.66, .3], [.58, .3], [.48, .2]]) for (const s of [-1, 1]) k.line(bogen([[s * .05, .62 + (y - .62) * .25], [s * w * .7, y], [s * .42, y + (y - .62) * .35]]), FLIEDER2, .02); }); k.dot(0, .62, .058, '#4a3a78'); k.dot(-.012, .632, .038, '#e9dff8'); k.line([[0, .55], [.02, .06]], FLIEDER2, .025);
    k.rect(-.32, .9, .18, .05, FLIEDER2, { edge: .012 }); k.cut([[-.29, .95], [-.18, .95], [-.2, 1.05], [-.25, 1.0]], '#fffaf0', { edge: .012 }); }, { px: 170 }), 0, .86, .02);
  f.fliege = put(vorn, card(.7, .4, k => { k.cut([[-.23, .08], [-.03, .17], [-.03, .22], [-.22, .33]], '#4a3a78', { edge: .024 }); k.cut([[.23, .06], [.03, .17], [.03, .22], [.24, .31]], '#4a3a78', { edge: .024 }); k.rect(-.045, .14, .09, .11, '#5d4b92', { edge: .016 }); }, { px: 190, cast: false }), .01, 1.98, .08); f.fliege.rotation.z = -.14;
  /* from behind: nobody has told him about the tag */
  put(hinten, card(1.5, 1.6, k => { k.kurve([[-.36, .04], [.36, .04], [.4, .34], [.3, .66], [.46, 1.1], [.36, 1.3], [-.36, 1.3], [-.46, 1.1], [-.3, .66], [-.4, .34]], FLIEDER); k.line([[0, .06], [0, 1.2]], FLIEDER2, .024); k.cut([[-.03, .04], [.03, .04], [0, .36]], '#4a3a78', { edge: 0 }); for (const s of [-1, 1]) k.line(bogen([[s * .3, 1.16], [s * .12, 1.0], [0, .98]]), FLIEDER2, .022); k.rect(-.2, 1.24, .4, .1, '#fffaf0', { edge: .02 }); }, { px: 170 }), 0, .86, .02);
  const schild = f.schild13 = gruppe(hinten, .03, 2.12, .3); put(schild, card(.6, .66, k => { k.line([[0, .64], [.02, .42]], '#e9e4d6', .02); k.cut([[-.19, .02], [.19, .02], [.19, .36], [.06, .46], [-.06, .46], [-.19, .36]], '#ffffff', { edge: .022, shade: 0 }); k.dot(0, .39, .025, '#7d5a35'); k.text('– 50 %', 0, .15, .1, F.tusche); k.line([[-.12, .09], [.12, .09]], '#8c96a0', .016); }, { px: 300, cast: false }), 0, -.6, 0).scale.setScalar(1); schild.scale.setScalar(1.5);
  const hals = put(B, card(.6, .9, k => { k.kurve([[-.15, .02], [.15, .02], [.13, .4], [.15, .74], [-.15, .74], [-.13, .4]], HAUT, { edge: .03 }); k.line([[-.09, .5], [.09, .5]], HAUT2, .03); }), 0, 2.0, .035); hals.renderOrder = 0;
  f.apfel = put(B, card(.24, .24, k => k.ell(0, .12, .055, .07, HAUT2, { edge: .014, n: 10 }), { px: 200, cast: false }), .015, 2.2, .06); let schluck = 0;
  /* the sleeves end half way down the forearm */
  for (const [q, s, z] of [['armL', -1, .13], ['armR', 1, .2]]) { const A = f.arm(q, s * .42, 2.0, z, .52, FLIEDER, { w: .115, haut: HAUT }), { E, V } = A.userData, w = .115, len = .52; V.removeFromParent(); V.geometry.dispose(); put(E, card(w * 5, len + .7, k => { k.kurve([[-w * .55, .4], [w * .55, .4], [w * .62, .86], [-w * .62, .86]], HAUT, { edge: .028 }); k.kurve([[-w * .92, .74], [w * .92, .74], [w * .95, len + .5], [-w * .95, len + .5]], FLIEDER); k.rect(-w * .8, .69, w * 1.6, .07, '#fffaf0', { edge: .016 }); k.kurve([[-w * 1.0, .2], [-w * .3, .06], [w * .5, .06], [w * 1.05, .3], [w * .6, .52], [-w * .7, .52]], HAUT, { edge: .032 }); }, { px: 170 }), 0, -len - .38, 0); }
  const H = f.head; H.position.set(0, 2.42, .14);
  gesicht(f, G => {
    const kopf = (haut, dunkel, backe) => card(1.7, 1.5, k => { for (const s of [-1, 1]) { k.kurve([[s * .34, .42], [s * .56, .36], [s * .7, .62], [s * .64, .9], [s * .36, .84]], dunkel, { edge: .035 }); k.line(bogen([[s * .46, .5], [s * .57, .62], [s * .5, .76]]), haut, .035); } k.kurve([[-.24, .04], [0, -.05], [.24, .04], [.41, .46], [.42, .9], [0, 1.24], [-.42, .9], [-.41, .46]], haut); for (const s of [-1, 1]) { if (backe) { k.ell(s * .3, .26, .17, .16, haut, { edge: .02, n: 16 }); k.line(bogen([[s * .2, .13], [s * .34, .1], [s * .44, .2]]), dunkel, .022); } else k.dot(s * .27, .34, .085, 'rgba(236,96,90,.3)'); } }, { px: 160 });
    f.bleich = put(G, kopf('#bccb92', '#94a86a', true), 0, 0, 0); f.rosig = put(G, kopf(HAUT, HAUT2), 0, 0, 0); f.bleich.visible = false;
    for (const s of [-1, 1]) f.auge(s * .225, .66, .175, HAUT2); f.braue(-.235, .93, .2, STROH2, .055); f.braue(.235, .93, .2, STROH2, .055); f.muender(0, .17, .62, .09); mienen(f, .17, .2, .09, true);
    put(G, card(.3, .36, k => k.kurve([[-.06, .05], [.07, .05], [.08, .14], [.03, .3], [-.04, .3], [-.08, .14]], HAUT2, { edge: .02 })), 0, .32, .12); f.sagMund('zu');
  });
  /* straw, combed with water */
  f.haar = put(H, card(1.5, .9, k => { const p = k.kurve([[-.47, .1], [-.36, .32], [-.16, .4], [.1, .3], [.38, .34], [.48, .08], [.5, .44], [.3, .72], [-.05, .78], [-.4, .66], [-.52, .38]], STROH, { edge: .035 }); innen(k, p, () => { for (let i = 0; i < 9; i++) k.line(bogen([[-.2 + i * .012, .76], [-.14 + i * .07, .6], [.02 + i * .062, .2]]), STROH2, .016); for (let i = 0; i < 5; i++) k.line(bogen([[-.24, .76], [-.3 - i * .03, .6], [-.34 - i * .035, .2]]), STROH2, .016); }); k.line(bogen([[-.2, .74], [-.17, .58], [-.14, .44]]), '#fff0c0', .03); }, { px: 170 }), 0, .56, .06);
  f.hinterkopf = put(H, card(1.7, 1.5, k => { for (const s of [-1, 1]) k.kurve([[s * .34, .42], [s * .56, .36], [s * .7, .62], [s * .64, .9], [s * .36, .84]], HAUT, { edge: .035 }); k.kurve([[-.26, .02], [.26, .02], [.45, .46], [.46, .92], [0, 1.3], [-.46, .92], [-.45, .46]], STROH); for (let i = 0; i < 9; i++) k.line(bogen([[(i - 4) * .02, 1.2], [(i - 4) * .1, .7], [(i - 4) * .07, .14]]), STROH2, .018); }, { px: 160 }), 0, 0, .02); f.hinterkopf.visible = false;
  f.tolle = gruppe(H, .1, 1.24, .08); put(f.tolle, card(.5, .7, k => { const q = bogen([[0, .02], [-.05, .2], [.03, .38], [.13, .52]]); k.line(q, '#7d5a35', .12); k.line(q, F.pappe, .108); k.line(q, STROH, .07); }, { px: 190 }), 0, -.02, 0); f.tolle.rotation.z = -1.5; let tz = -1.5, tv = 0;
  handgruppen(f); f.strauss = strauss(); f.handR.add(f.strauss); f.blume = (n, zack) => f.strauss.blume(n, zack);

  /* once round: narrow, his back with the tag, narrow, there he is again. The flowers go round with him */
  const RUND = [.5, -.14, -.6, -1, -1, -1, -1, -.6, -.14, .5]; let dz = -1, fertig = null;
  const seite = an => { vorn.visible = f.gesicht.visible = f.haar.visible = !an; hinten.visible = f.hinterkopf.visible = an; f.apfel.visible = !an; f.tolle.position.z = an ? .1 : .08; f.armL.position.z = an ? 0 : .13; f.armR.position.z = an ? .004 : .2; schild.scale.x = an ? -1.5 : 1.5; };
  f.dreht = zack => { fertig?.(false); fertig = null; if (zack) { dz = -1; seite(false); return; } dz = 0; fx.wusch?.(.2); return new Promise(ja => { fertig = ja; }); };
  let unwohl = false; f.gruen = (an, zack) => { unwohl = !!an; f.bleich.visible = unwohl; f.rosig.visible = !unwohl; if (!zack && an) f.impuls({ sq: -.06, nod: -.05 }); };
  /* a gulp every .27 s, as in fx.gluck. The glass in his left hand tips up */
  let glas = 0; f.schluckt = (mal = 3) => { schluck = 1; f.schluckZahl = mal; };
  let tief = 0, sitz = 0; f.sitzt = (an, zack) => { sitz = an ? 1 : 0; const d = an ? .72 : 0; f.kopfH = 3.78 - d; f.scheitel = 3.72 - d; f.headY = 2.42; f.sitzend = !!an; if (zack) { tief = sitz; B.position.y = -.72 * tief; } for (const b of f.beine) b.visible = !an; f.sitzbein.visible = !!an; };
  f.tritt = false; let ax = 0;
  f.extra = n => {
    const P = f.P, v = Math.abs(P.x - ax); ax = P.x; const los = f.tritt || v > .02 && v < 2; f.beine.forEach((b, i) => { b.position.y = los && (n % 3 ? n % 2 : 1) === i ? .16 : 0; b.rotation.z = los ? (i ? .1 : -.1) * (n % 2 ? 1 : -1) : 0; }); if (los) B.position.x = Math.sin(n * 2.2) * .025; else B.position.x = 0;
    tief += (sitz - tief) * .5; B.position.y = -.72 * tief;
    if (P.browY > .24 && P.lid < .02) tz = .12; else tz = -1.5; tv = (tv + (tz - f.tolle.rotation.z) * .5) * .6; f.tolle.rotation.z += tv;
    if (schluck) { const p = (schluck - 1) % 3; f.apfel.position.y = 2.2 + [.1, .04, 0][p]; glas = Math.min(1, glas + .3); if (++schluck > f.schluckZahl * 3 + 1) schluck = 0; } else { f.apfel.position.y = 2.2; glas *= .6; } f.handL.dreh = -1.15 * glas;
    if (dz >= 0) { B.scale.x *= RUND[dz]; seite(dz > 0 && dz < RUND.length - 1); if (++dz >= RUND.length) { dz = -1; seite(false); B.scale.x = 1; const j = fertig; fertig = null; j?.(true); } }
    miene(f); aufrecht(f); if (dz > 0) f.handR.rotation.z = f.handR.dreh + (f.armR.rotation.z + P.foreR) * -1;
  };
  f.leer = () => { f.fest = null; f.dreht(true); f.gruen(false, true); f.blume(0, true); f.sitzt(false, true); f.tritt = false; schluck = glas = 0; for (const m of f.handL.children) m.visible = false; f.sofort({ lean: 0, tilt: 0, nod: 0, sq: 0, y: 0, ...POSE13['BRÄUTIGAM'].ruhe }); };
  f.zustand = () => ({ blume: f.strauss.stufe(), gruen: +unwohl, sitzt: sitz }); f.sofort(POSE13['BRÄUTIGAM'].ruhe); return f;
}

/* ---------- the pyjamas: broad stripes, small patterns are lost at night. hose: below the vest, with the slippers; ganz: also above ---------- */
const HELLBLAU = '#a9cdea', CREME = '#fff3d6', gestreift = (k, p, b = .13, quer) => innen(k, p, () => { for (let q = -2; q < 3; q += b * 2) quer ? k.flat(-2, q, 4, b, HELLBLAU) : k.flat(q, -1, b, 5, HELLBLAU); });
export const hasenohr = (k, x, y, s, h = .45) => { k.kurve([[x - .075, y], [x + .075, y], [x + .1 + s * .03, y + h * .62], [x + s * .05, y + h], [x - .09 + s * .03, y + h * .62]], '#fffaf4', { edge: .026 }); k.kurve([[x - .03, y + .06], [x + .03, y + .06], [x + .045 + s * .025, y + h * .6], [x + s * .04, y + h * .84], [x - .035 + s * .025, y + h * .6]], '#f7a8c0', { edge: 0 }); };
export function schlafanzug(f, wie = 'aus') {
  if (!f?.vorn) return; if (wie === 'aus' && !f.schlaf13) return;
  const S = f.schlaf13 ??= (() => {
    const s = { alt: { bein: f.vorn.children[0], pulli: f.vorn.children[1], arme: ['armL', 'armR'].map(a => [f[a].children[0], f[a].userData.V]) } };
    s.bein = put(f.vorn, card(1.5, 1.1, k => { for (const q of [-1, 1]) { const p = k.kurve([[q * .03, .12], [q * .4, .12], [q * .4, .5], [q * .38, .98], [q * .01, .98]], CREME, { edge: .035 }); gestreift(k, p, .085); } for (const q of [-1, 1]) { k.kurve([[q * .0, .02], [q * .54, .02], [q * .54, .2], [q * .34, .32], [q * .04, .26]], '#fffaf4', { edge: .035 }); k.kurve([[q * .28, .04], [q * .5, .04], [q * .5, .13], [q * .3, .14]], '#f7a8c0', { edge: 0 }); k.dot(q * .2, .17, .022, F.tusche); k.dot(q * .33, .175, .022, F.tusche); k.dot(q * .27, .12, .022, '#e76a92'); } }, { px: 170 }), 0, 0, .004);
    s.ohren = [-1, 1].map(q => { const g = gruppe(f.vorn, q * .24, .22, .03); put(g, card(.7, .6, k => { hasenohr(k, -.1, .02, -1); hasenohr(k, .1, .02, 1); }, { px: 200 })); return g; });
    s.jacke = put(f.vorn, card(1.3, 1.05, k => { const p = k.kurve([[-.46, .03], [.46, .03], [.48, .4], [.45, .74], [.2, .87], [-.2, .87], [-.45, .74], [-.48, .4]], CREME); gestreift(k, p, .085); k.cut([[-.22, .9], [0, .66], [-.32, .72]], '#dbeaf6', { edge: .022 }); k.cut([[.22, .9], [0, .66], [.32, .72]], '#dbeaf6', { edge: .022 }); k.line([[0, .06], [0, .66]], '#7fa8c8', .02); for (const y of [.18, .38, .56]) { k.dot(.05, y, .034, '#fffaf0'); k.dot(.05, y, .018, '#7fa8c8'); } }, { px: 170 }), 0, .66, .024);
    s.arme = ['armL', 'armR'].map(a => { const A = f[a], w = .135, len = .37, o = put(A, card(w * 3.4, len + .4, k => { const p = k.kurve([[-w, .1], [w, .1], [w * .9, len * .5], [w * .85, len + .28], [-w * .85, len + .28], [-w * .9, len * .5]], CREME); gestreift(k, p, .1, true); }), 0, -len - .1, .001), u = put(A.userData.E, card(w * 5, len + .7, k => { const p = k.kurve([[-w * .95, .4], [w * .95, .4], [w * .95, len + .5], [-w * .95, len + .5]], CREME); gestreift(k, p, .1, true); k.kurve([[-w * .95, .2], [-w * .3, .06], [w * .5, .06], [w * 1.05, .3], [w * .6, .5], [-w * .7, .5]], '#d99f6e'); }), 0, -len - .38, .001); return [o, u]; });
    const alt = f.extra; let v = 0, w = 0, ax = 0; f.extra = n => { alt(n); if (!s.bein.visible) return; const d = f.P.x - ax; ax = f.P.x; v = (v + (-klemme(d, -.3, .3) * 1.6 - w) * .55) * .72; w += v; for (const o of s.ohren) o.rotation.z = klemme(w, -.5, .5); }; return s; })();
  const h = wie !== 'aus', g = wie === 'ganz'; S.wie = wie; S.bein.visible = h; for (const o of S.ohren) o.visible = h; S.jacke.visible = g; S.alt.bein.visible = !h; S.alt.pulli.visible = !g; S.arme.forEach((q, i) => q.forEach((m, j) => { m.visible = g; S.alt.arme[i][j].visible = !g; }));
}

/* ---------- Opa at night: the cap down over his face, and one eye that is awake. His brow pushes the cap up on the side of the child ---------- */
export function opa13(f) {
  if (f.zusatz13) return f; f.zusatz13 = true; const alt = f.extra, weiss = f.eyes[1].g.children[0], M = f.muetze, blick = f.eyes[1]; let tief = 0, offen = 0, tz = 0, oz = 0, zw = -1, hoch = false, bz = 0;
  const S = { blickX: .75, blickY: .15 };
  f.muetzeTief = (an, zack) => { tz = an ? 1 : 0; if (zack) tief = tz; };
  f.auge = (an, zack) => { oz = an ? 1 : 0; if (zack) offen = oz; };
  f.zwinkert = () => { if (oz) zw = 0; }; f.bart = an => { hoch = !!an; };
  const ZW = [.35, .8, 1.1, 1.1, 1.1, .8, .35, 0];
  f.extra = n => {
    alt(n); tief += (tz - tief) * .45; if (Math.abs(tz - tief) < .01) tief = tz; offen += (oz - offen) * .28; if (Math.abs(oz - offen) < .01) offen = oz;
    M.position.set(-.02 * tief - .05 * offen, .94 - .5 * tief + .3 * offen * tief, .18 + .12 * tief); M.rotation.z = -.05 * tief + .4 * offen * tief; const d = 1 + .08 * tief; M.scale.set(d, d, 1);
    if (offen > .3 && f.P.lid > 1.4) { let zu = klemme(1 - (offen - .3) / .6, 0, 1.1); if (zw >= 0) { zu = Math.max(zu, ZW[zw]); if (++zw >= ZW.length) zw = -1; } const e = blick, dicht = zu > 1; f.schliesst(e, dicht); if (!dicht) { e.p.position.x = S.blickX * e.r * .44; e.p.position.y = -e.r + S.blickY * e.r * .42; e.lid.visible = zu > .04; e.lid.scale.y = .35 + zu * .75; e.lid.position.y = -e.r * 1.5 * e.lid.scale.y + e.r * (1 - zu); } e.g.scale.setScalar(1.12); weiss.material.emissive.set('#fff3dc'); weiss.material.emissiveMap = weiss.material.map; weiss.material.emissiveIntensity = .34; f.brows[1].position.y += .12; f.brows[0].visible = false; } else { weiss.material.emissiveIntensity = 0; f.brows[0].visible = true; if (offen < .02 && tief < .02) zw = -1; }
    bz += ((hoch ? 1 : 0) - bz) * .3; if (bz > .01) { f.schnurr[1].rotation.z += .42 * bz; f.schnurr[1].position.y += .03 * bz; }
  };
  f.leer13 = () => { f.muetzeTief(false, true); f.auge(false, true); f.bart(false); bz = 0; zw = -1; M.position.set(0, .94, .18); M.rotation.z = 0; M.scale.set(1, 1, 1); f.brows[0].visible = true; weiss.material.emissiveIntensity = 0; f.eyes[1].g.scale.setScalar(1); };
  f.zustand13 = () => ({ tief: tz, auge: oz, bart: +hoch }); return f;
}

/* ---------- postures: pure target values for halte(f, pose, zack) ---------- */
const BR = 'BRÄUTIGAM';
export const POSE13 = {
  [BR]: {
    ruhe: beide(BR, [-.56, 1.0], [.86, 1.62]),
    hoch: { ...beide(BR, [-.62, 1.12], [.84, 2.86]), lean: -.05, nod: .07, sq: .05, lookY: .6 }, // with his whole upper body, as high as the sleeves let him
    sinkt: { ...beide(BR, [-.42, .9], [.7, .84]), lean: .09, nod: -.24, tilt: .14, sq: -.17, lookY: -.7 },
    glas: { ...beide(BR, [-.62, 1.72], [.86, 1.62]) }, trinkt: { ...beide(BR, [-.24, 2.44], [.86, 1.62]), nod: .1, tilt: .16, lookY: 1 },
    kinn: { ...beide(BR, [-.1, 2.38], [.9, 1.5]), tilt: .08, lookY: -.3 },
    rennt: { ...beide(BR, [-.74, 1.36], [1.02, 2.1]), lean: -.26, lookX: 1 }, fackel: { ...beide(BR, [-.8, 1.4], [.98, 2.3]), lean: -.12, lookX: 1 }
  },
  OPA: {
    buerste: { ...beide('OPA', [-.8, 2.0], [.62, 1.3]) }, zeigtBuerste: { ...beide('OPA', [-.86, 2.45], [.62, 1.3]) },
    nick1: { ...beide('OPA', [-.5, 1.4], [.5, 1.4]), nod: -.26, tilt: -.06, lid: 1.1, lookY: -1 }, nick2: { ...beide('OPA', [-.5, 1.4], [.5, 1.4]), nod: -.42, tilt: -.16, lean: -.05, lid: 2, lookY: -1 },
    reicht: { ...beide('OPA', [-.6, 1.19], [1.56, 2.2]), lean: -.08, lookX: 1, lookY: -.1 },
    schlaf: { ...beide('OPA', [-.14, 1.52], [.2, 1.56]), lid: 2, nod: -.05, tilt: .04, lean: 0, lookX: 0, lookY: -.4 },
    mund: { ...beide('OPA', [-.6, 1.19], [1.5, 1.7]), lean: -.1, lookX: 1, lookY: -.6 },
    telefon: { ...greift('OPA', 'L', -.62, 2.75), tilt: -.06 }
  },
  LEHNE: {
    kinn: { ...greift('LEHNE', 'R', .12, 3.96), lookX: -.5, lookY: -.8 },
    rundum: { ...greift('LEHNE', 'R', 1.9, 2.7), lookX: .6, lookY: -.9 }
  },
  HELD: {
    putzt: { ...beide('HELD', [-1.0, 1.35], [.46, 1.42]), tilt: .05, lookX: .2, lookY: 0 },
    bett: { ...beide('HELD', [-.3, .82], [.86, .92]), lookX: -.6, lookY: .1 },
    schautRaus: { ...beide('HELD', [-.3, .82], [.86, .92]), lookX: 1, lookY: .35, tilt: -.05 },
    decke: { ...beide('HELD', [.42, .8], [.86, .92]), lookX: .9, lookY: -.35, tilt: 0 }
  },
  KURZ: { kinn: { ...greift('KURZ', 'R', .12, 1.6), tilt: .06, lookY: -.8 } }
};
/* the arm of Lehne goes once round over the chairs. p 0..1 */
export const ringArm = p => { const a = -Math.PI / 2 + p * Math.PI * 2; return { ...greift('LEHNE', 'R', .56 + Math.cos(a) * 1.35, 3.45 + Math.sin(a) * .85), lookX: Math.cos(a), lookY: Math.sin(a) * .5 - .5 }; };
