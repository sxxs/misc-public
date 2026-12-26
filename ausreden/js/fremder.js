// Episode 7: a stranger who never says a word. An old coat, feathers from somebody's pillow, a beak made of cardboard, green rubber boots. Friendly and shy, never threatening. What he does is in regie7.js
import { Figur } from './figuren.js';
import { card, put, gruppe, F } from './papier.js';

export const MANTEL = '#66758a', MANTEL2 = '#475468', GUMMI = '#3f9a4c', GUMMI2 = '#2c7038';
/* a white feather, x, y: where its quill ends, a: turned by, l: length */
export const feder = (k, x, y, l = .4, a = 0, c = '#fffdf4') => { k.g.save(); k.g.translate(x, y); k.g.rotate(a); k.kurve([[0, 0], [l * .2, l * .3], [l * .17, l * .8], [0, l], [-l * .17, l * .8], [-l * .2, l * .3]], c, { edge: .018, shade: .12 }); k.line([[0, -l * .14], [0, l * .82]], '#b9b3a4', .014); k.g.restore(); };
/* one rubber boot, seen from the front, foot turned outwards. s: -1 left, 1 right */
export const stiefel = (k, x, y, s) => { const q = (a, b) => [x + s * a, y + b]; k.kurve([q(-.19, .02), q(.19, .02), q(.36, .05), q(.36, .22), q(.17, .34), q(.18, .92), q(-.18, .92), q(-.17, .34), q(-.2, .2)], GUMMI, { edge: .035, jit: .01 }); k.line([q(-.16, .8), q(.16, .8)], '#e9f3df', .05); k.line([q(-.16, .1), q(.28, .1)], GUMMI2, .045); k.line([q(-.07, .36), q(-.06, .7)], 'rgba(255,255,255,.55)', .04); };

export function fremder(parent) {
  const f = new Figur(parent, 'FREMDER', { x: .4, z: .45, s: .96 }); f.headY = 2.3; f.kopfH = 4; f.scheitel = 4.25; const B = f.body, haut = '#eab48c', haar = '#cfd0cc';
  f.stiefel = gruppe(B, 0, 0, -.02); f.schuh = [-1, 1].map(s => put(f.stiefel, card(1, 1.1, k => stiefel(k, s * -.09, .02, s)), s * .36, 0, s * .004));
  f.mantel = put(B, card(2.4, 2.4, k => {
    k.kurve([[-.78, .1], [.78, .08], [.7, .8], [.6, 1.6], [.3, 1.96], [-.3, 1.96], [-.6, 1.6], [-.7, .8]], MANTEL); k.line([[.02, .16], [0, 1.5]], MANTEL2, .04); k.cut([[-.1, 1.94], [-.46, 1.78], [-.36, 1.3], [0, 1.16]], MANTEL2, { edge: .03 }); k.cut([[.1, 1.94], [.46, 1.78], [.36, 1.3], [0, 1.16]], MANTEL2, { edge: .03 });
    for (const y of [.95, .62, .3]) k.dot(.12, y, .055, F.gold); k.rect(-.56, .52, .34, .3, '#8b7a55', { edge: .025 }); for (const [a, b] of [[-.58, .58], [-.58, .74], [-.2, .58], [-.2, .74]]) k.line([[a - .03, b], [a + .05, b]], F.creme, .02); // a patch
  }), 0, .5, 0);
  const lose = []; /* everything that belongs to the disguise of episode 7: feathers on coat, sleeves and head, the headband */
  lose.push(put(B, card(2.4, 2.4, k => {
    for (const [x, y, l, a] of [[-.44, 1.42, .4, 2.6], [.46, 1.36, .42, -2.7], [-.3, 1.02, .36, 2.9], [.36, .94, .38, -2.9], [-.58, .98, .34, 2.4], [.6, .66, .36, -2.5], [-.16, .72, .32, 3.2], [.3, .42, .34, -3], [-.66, .42, .32, 2.6]]) feder(k, x, y, l, a);
    for (const [x, y, a] of [[-.42, 1.4, .3], [.36, .92, -.3], [-.16, .7, .1]]) { k.g.save(); k.g.translate(x, y); k.g.rotate(a); k.rect(-.1, -.035, .2, .07, 'rgba(240,222,150,.85)', { edge: 0 }); k.g.restore(); }
  }, { cast: false }), 0, .5, .008));
  // the pillow he keeps under his coat: first a corner, later all of it
  const kissen = (k, w, h) => { k.kurve([[-w, .1], [-w * .4, .16], [w * .4, .12], [w, .08], [w * .9, h * .5], [w, h], [w * .4, h * .94], [-w * .4, h * .97], [-w, h * 1.02], [-w * .9, h * .5]], '#e9edf6', { edge: .04 }); for (const x of [-.2, 0, .2]) k.dot(x, h * .5 + Math.abs(x) * .3, .05, '#7fa8d8'); };
  f.zipfel = put(B, card(.9, .8, k => { k.cut([[-.3, .3], [-.04, .7], [.34, .52], [.2, .08], [-.18, .1]], '#e9edf6', { edge: .035 }); k.dot(.02, .4, .045, '#7fa8d8'); k.line([[.2, .5], [.06, .4]], '#aab6d0', .025); }), .3, 1.42, .07); f.zipfel.visible = false;
  f.kissen = put(B, card(1.5, 1, k => kissen(k, .6, .78)), .1, .82, .3); f.kissen.rotation.z = -.16; f.kissen.visible = false;
  f.arm('armL', -.6, 2.18, .14, .56, MANTEL, { w: .18, haut }); f.arm('armR', .6, 2.18, .22, .56, MANTEL, { w: .18, haut });
  for (const [a, s] of [[f.armL, -1], [f.armR, 1]]) { lose.push(put(a, card(1.2, 1, k => { for (const [x, y, l, d] of [[s * .06, .82, .44, s * -2.2], [s * .06, .56, .42, s * -2.4], [s * .04, .32, .38, s * -2.6]]) feder(k, x, y, l, d); }), 0, -.72, -.02), put(a.userData.E, card(1.2, .9, k => { for (const [x, y, l, d] of [[s * .06, .74, .42, s * -2.2], [s * .05, .5, .4, s * -2.4]]) feder(k, x, y, l, d); }), 0, -.62, -.02)); }
  const H = f.head; H.position.set(0, 2.3, .1);
  put(H, card(2, 2, k => { for (const s of [-1, 1]) k.cut([[s * .3, .4], [s * .62, .36], [s * .76, .6], [s * .66, .8], [s * .78, 1], [s * .6, 1.14], [s * .3, 1.2]], haar, { edge: .035 }); }), 0, 0, -.05);
  lose.push(put(H, card(2, 2, k => { for (const [x, l, a] of [[-.24, .52, .4], [0, .66, .02], [.24, .5, -.42]]) feder(k, x, 1.28, l, a); }), 0, 0, -.045));
  f.wirr = put(H, card(1.4, 1.9, k => { for (const [x, x2, y] of [[-.3, -.42, 1.56], [-.12, -.2, 1.66], [.06, .12, 1.64], [.22, .38, 1.6]]) k.line([[x, 1.28], [(x + x2) / 2 - .02, (1.28 + y) / 2 + .03], [x2, y]], haar, .045); }), 0, 0, -.04); /* the few hairs that are left, uncombed */
  put(H, card(1.8, 1.6, k => { k.ell(-.54, .68, .12, .17, '#dc9c7c'); k.ell(.54, .68, .12, .17, '#dc9c7c'); k.kurve([[-.42, .14], [0, -.05], [.42, .14], [.55, .7], [.42, 1.24], [0, 1.38], [-.42, 1.24], [-.55, .7]], haut); k.dot(-.32, .44, .1, 'rgba(224,64,43,.28)'); k.dot(.32, .44, .1, 'rgba(224,64,43,.28)'); for (const s of [-1, 1]) { k.line([[s * .42, .84], [s * .5, .92]], '#b98468', .018); k.line([[s * .41, .76], [s * .5, .77]], '#b98468', .018); } }), 0, 0, 0);
  lose.push(put(H, card(1.3, 1.5, k => k.line([[-.5, 1.12], [-.2, 1.24], [.2, 1.24], [.5, 1.12]], '#8a5a30', .06), { cast: false }), 0, 0, .008));
  put(H, card(.5, .4, k => k.kurve([[-.12, .06], [.12, .06], [.14, .18], [0, .33], [-.14, .18]], '#d98f72', { edge: .025 })), 0, .4, .12);
  f.auge(-.21, .82, .18, '#c98f68'); f.auge(.21, .82, .18, '#c98f68'); f.braue(-.23, 1.1, .28, '#aeb0ac', .09); f.braue(.23, 1.1, .28, '#aeb0ac', .09); f.muender(0, .23, .75, .09);
  f.m.froh = put(H, card(.7, .4, k => { k.line([[-.17, .25], [-.07, .16], [.07, .16], [.17, .25]], '#4c0f1d', .045); }, { cast: false }), 0, .04, .09); f.sagMund('zu');
  // the beak: cut out of a parcel, held by a string
  f.schnur = put(H, card(1.4, .5, k => { for (const s of [-1, 1]) k.line([[s * .2, .2], [s * .56, .32]], '#e9dcb4', .035); }, { cast: false }), 0, .22, .15);
  f.schnabel = gruppe(H, 0, .02, .2); put(f.schnabel, schnabelKarte(), 0, 0, 0);
  f.zettel = put(f.armL.userData.hand, card(.9, .7, k => { k.cut([[-.36, .06], [.36, .08], [.34, .56], [-.35, .54]], F.creme, { edge: .03 }); for (const y of [.2, .31, .42]) k.line([[-.26, y], [.2 - y * .2, y + .01]], '#5b3a1e', .025); }, { glow: '#ffffff', glowI: .2 }), 0, -.36, .1); f.zettel.visible = false;
  f.gast = false; /* episode 8: the same man under the name FAHRGAST, without beak, feathers and pillow: a gentleman with an umbrella */
  f.frisch = () => { f.schnabel.visible = f.schnur.visible = !f.gast; for (const m of lose) m.visible = !f.gast; f.wirr.visible = f.gast; f.kissen.visible = f.zipfel.visible = f.zettel.visible = false; f.zittert = f.flattert = 0; f.rennt = false; f.g.scale.set(.96, .96, .96); f.sagMund('zu'); f.sofort({ nod: 0, lean: 0, sq: 0, tilt: 0 }); f.setz(SCHEU); };
  f.extra = n => { const P = f.P; f.zettel.rotation.z = -(P.armL + P.foreL) - P.lean; if (f.zittert > 0) { f.zittert--; f.g.position.x += (n % 2 ? 1 : -1) * .035; f.head.rotation.z += (n % 2 ? .03 : -.03); } if (f.flattert > 0) { f.flattert--; const a = f.flattert % 4 < 2; f.sofort({ armL: a ? -2.1 : -.7, foreL: a ? -.5 : .3, armR: a ? 2.1 : .7, foreR: a ? .5 : -.3 }); P.y = a ? .02 : .2; if (!f.flattert) { f.sofort({ y: 0 }); f.setz(SCHEU); } } };
  f.setz(SCHEU); return f;
}
/* both hands in front of him */
export const SCHEU = { armL: -.3, foreL: .95, armR: .3, foreR: -.95 };
export const schnabelKarte = () => card(1.2, .9, k => { k.cut([[-.32, .62], [0, .74], [.32, .62], [.24, .34], [.02, .06], [-.24, .34]], '#d9a55f', { edge: .04 }); k.line([[-.3, .5], [-.02, .4], [.3, .5]], '#8a5a30', .035); k.line([[0, .72], [-.02, .42]], '#b98142', .025); k.line([[.14, .56], [.14, .66]], '#5a3a22', .02); k.line([[.1, .62], [.14, .67], [.18, .62]], '#5a3a22', .02); k.g.save(); k.g.translate(-.25, .58); k.g.rotate(.5); k.rect(-.1, -.035, .2, .07, 'rgba(250,240,190,.9)', { edge: 0 }); k.g.restore(); });
