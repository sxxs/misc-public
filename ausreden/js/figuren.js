// Characters: paper cards on pivots. A pose is a handful of numbers, animated in stop-motion steps.
import { card, put, gruppe, F } from './papier.js';

const MUND = { zu: [.2, .028], a: [.17, .17], e: [.25, .085], o: [.11, .14], f: [.18, .05] };
export const mundFuer = ch => {
  ch = ch.toLowerCase();
  if ('aä'.includes(ch)) return 'a'; if ('eisz'.includes(ch)) return 'e'; if ('ouöüjq'.includes(ch)) return 'o';
  if ('fvwlr'.includes(ch)) return 'f'; return /[a-zß]/.test(ch) ? (('mbp').includes(ch) ? 'zu' : 'e') : 'zu';
};
const SPEED = { lookX: .75, lookY: .75, lid: .8, browA: .55, browY: .55, tilt: .38, nod: .45, lean: .3, x: .3, y: .4, armR: .45, armL: .45, foreR: .5, foreL: .5, sq: .5 };

export class Figur {
  constructor(parent, name, o = {}) {
    this.name = name; this.g = gruppe(parent, o.x ?? 0, 0, o.z ?? 0); this.g.scale.setScalar(o.s ?? 1);
    this.P = { lookX: 0, lookY: 0, lid: .12, browA: 0, browY: 0, tilt: 0, nod: 0, lean: 0, x: o.x ?? 0, y: 0, armR: 0, armL: 0, foreR: 0, foreL: 0, sq: 0 };
    this.Z = { ...this.P }; this.mund = 'zu'; this.ruhe = 'zu'; this.blink = 20; this.eyes = []; this.brows = [];
    this.body = gruppe(this.g); this.head = gruppe(this.body); this.kopfH = 3; this.phase = Math.random() * 9; this.atem = 1;
  }
  auge(x, y, r, lidCol, white = F.creme) {
    const g = gruppe(this.head, x, y, .05);
    put(g, card(r * 3, r * 3, k => k.ell(0, r * 1.5, r, r * 1.12, white, { edge: .035, shade: .12 })), 0, -r * 1.5, 0);
    const p = put(g, card(r * 2, r * 2, k => { k.dot(0, r, r * .5, F.tusche); k.dot(r * .16, r * 1.2, r * .14, '#fff'); }, { cast: false }), 0, -r, .02);
    const lid = put(g, card(r * 3, r * 3, k => { const G = k.g; G.fillStyle = lidCol; G.beginPath(); G.ellipse(0, r * 1.5, r * 1.12, r * 1.24, 0, 0, Math.PI); G.fill(); k.line([[-r * 1.05, r * 1.5], [r * 1.05, r * 1.5]], F.haar, .03); }, { cast: false }), 0, -r * 1.5, .04);
    this.eyes.push({ g, p, lid, r, lidCol }); return g;
  }
  /* asleep, or blissful: lid 2. Neither white nor pupil, only skin and the line of the lashes. Drawn when it is needed for the first time */
  schliesst(e, an) { if (!an && !e.zu?.visible) return; const r = e.r; e.zu ??= put(e.g, card(r * 3, r * 3, k => { k.ell(0, r * 1.5, r * 1.05, r * 1.05, e.lidCol, { edge: .02, shade: .12 }); k.g.lineCap = 'round'; k.line([[-r * .92, r * 1.42], [-r * .5, r * 1.12], [0, r * 1.0], [r * .5, r * 1.12], [r * .92, r * 1.42]], F.haar, .05); }, { cast: false }), 0, -r * 1.5, .045); e.zu.visible = an; e.g.children[0].visible = e.p.visible = !an; if (an) e.lid.visible = false; }
  braue(x, y, w, col, h = .15) { const b = put(this.head, card(w * 1.6, .5, k => k.cut([[-w / 2, .15], [w / 2, .17], [w * .46, .17 + h], [-w * .46, .15 + h * 1.1]], col, { edge: .03 })), x, y - .25, .13); b.userData.y = y - .25; this.brows.push(b); }
  muender(x, y, s = 1, z = .07) {
    this.m = {};
    for (const key in MUND) {
      const [a, b] = MUND[key].map(v => v * s);
      this.m[key] = put(this.head, card(.9 * s, .6 * s, k => { const c = .3 * s; k.dot(0, c, a, '#4c0f1d', b); if (b > .05 * s) { k.dot(0, c - b * .5, a * .55, '#c9434a', b * .4); if (key !== 'o') k.flat(-a * .6, c + b * .38, a * 1.2, b * .38, F.creme); } }, { cast: false }), x, y - .3 * s, z);
    }
    this.sagMund('zu');
  }
  sagMund(k) { if (this.eis) return; this.mund = k; for (const q in this.m) this.m[q].visible = q === k; }
  arm(seite, x, y, z, len, col, o = {}) {
    // upper arm and forearm with hand; pivots at shoulder and elbow
    const A = gruppe(this.body, x, y, z), w = o.w ?? .2;
    put(A, card(w * 3.4, len + .4, k => k.kurve([[-w, .1], [w, .1], [w * .9, len * .5], [w * .85, len + .28], [-w * .85, len + .28], [-w * .9, len * .5]], col)), 0, -len - .1, 0);
    const E = gruppe(A, 0, -len + .05, z < 0 ? .15 - z : .04); // an arm behind the body still bends in front of it, never in its plane
    const V = put(E, card(w * 5, len + .7, k => {
      k.kurve([[-w * .8, .42], [w * .8, .42], [w * .9, len + .5], [-w * .9, len + .5]], col);
      k.kurve([[-w * .95, .2], [-w * .3, .06], [w * .5, .06], [w * 1.05, .3], [w * .6, .55], [-w * .7, .55]], o.haut ?? F.haut);
    }), 0, -len - .38, 0);
    A.userData = { E, V, hand: gruppe(E, 0, -len - .12, .06) };
    this[seite] = A; return A;
  }
  /* fest: values a posture holds on to (kneeling, a full bucket in both hands), whatever a mood or a performance asks for. Emptied with every change of place, see regie8.js */
  setz(o) { Object.assign(this.Z, o, this.fest); }
  sofort(o) { Object.assign(this.Z, o, this.fest); Object.assign(this.P, o, this.fest); }
  impuls(o) { if (this.eis || !this.g.visible) return; /* out of the picture nothing swings back: the jerks would add up until he is seen again */ for (const k in o) this.P[k] += o[k]; }
  tick(n) {
    if (this.eis) return; const P = this.P, Z = this.Z; // eis: frozen in the middle of a movement
    for (const k in P) P[k] += (Z[k] - P[k]) * (SPEED[k] ?? .4);
    if (--this.blink < 0) this.blink = 22 + Math.random() * 46;
    const zu = P.lid > 1.4, lid = this.blink < 1.5 && !this.starr && !zu ? 1 : P.lid;
    const boil = () => (Math.random() - .5) * .007;
    this.g.position.x = P.x; this.g.position.y = P.y;
    this.body.rotation.z = P.lean + boil(); const breathe = Math.sin(n * .19 + this.phase) * .008 * this.atem;
    this.body.scale.set(1 - P.sq * .5, 1 + P.sq + breathe, 1);
    this.head.rotation.z = P.tilt + boil() * 1.6; this.head.position.y = this.headY + P.nod;
    for (const e of this.eyes) { e.p.position.x = P.lookX * e.r * .44; e.p.position.y = -e.r + P.lookY * e.r * .42; e.lid.visible = lid > .04; e.lid.position.y = -e.r * 1.5 + e.r * (1.02 - lid * 1.02); e.lid.scale.y = .35 + lid * .75; e.lid.position.y = -e.r * 1.5 * e.lid.scale.y + e.r * (1 - lid); this.schliesst(e, zu); }
    this.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * P.browA + boil(); b.position.y = b.userData.y + P.browY; });
    if (this.armR) { this.armR.rotation.z = P.armR + boil(); this.armR.userData.E.rotation.z = P.foreR; }
    if (this.armL) { this.armL.rotation.z = P.armL + boil(); this.armL.userData.E.rotation.z = P.foreL; }
    this.extra?.(n);
  }
  zeigNur(v) { this.g.visible = v; }
}

/* ---------- moods: target values shared by all supporting characters ---------- */
export const LAUNE = {
  neutral: { lid: .12, browA: 0, browY: 0, tilt: 0, lean: 0, lookY: 0 },
  glaubt: { lid: .3, browA: .14, browY: .1, tilt: .06, lean: .02, lookY: .1 },
  stutzt: { lid: 0, browA: -.05, browY: .2, tilt: -.09, lean: .03, lookY: 0 },
  prueft: { lid: .46, browA: -.32, browY: -.03, tilt: -.05, lean: -.05, lookY: -.1 },
  streng: { lid: .34, browA: -.42, browY: -.07, tilt: .03, lean: -.03, lookY: 0 },
  schreck: { lid: -.1, browA: .3, browY: .3, tilt: .07, lean: .09, lookY: .2 },
  froh: { lid: .36, browA: .2, browY: .16, tilt: .08, lean: .03, lookY: .2 },
  traurig: { lid: .4, browA: .48, browY: .03, tilt: .13, lean: .03, lookY: -.5 },
  muede: { lid: .66, browA: .1, browY: 0, tilt: .1, lean: .02, lookY: -.2 }
};

/* ---------- hero ---------- */
export function held(parent) {
  const f = new Figur(parent, 'HELD', { x: 1.5, z: .3, s: 1.08 }); f.headY = 1.78; f.kopfH = 3.1; f.scheitel = 3.75; f.starr = false;
  const B = f.body, rot = F.rot;
  // backpack behind
  put(B, card(1.7, 1.5, k => { k.kurve([[-.62, .1], [.62, .1], [.7, 1.1], [.3, 1.35], [-.3, 1.35], [-.7, 1.1]], '#2f7f86'); }), 0, .55, -.1);
  put(B, card(1.4, .95, k => { // legs + shoes
    k.cut([[-.36, .16], [-.05, .16], [-.03, .9], [-.4, .9]], '#2b3f6b'); k.cut([[.05, .16], [.36, .16], [.4, .9], [.03, .9]], '#2b3f6b');
    k.kurve([[-.52, .05], [-.04, .05], [-.04, .26], [-.3, .3]], F.creme); k.kurve([[.04, .05], [.52, .05], [.3, .3], [.04, .26]], F.creme);
  }), 0, 0, -.02);
  put(B, card(1.5, 1.35, k => { // hoodie
    k.kurve([[-.44, .06], [.44, .06], [.5, .55], [.52, 1.1], [.22, 1.27], [-.22, 1.27], [-.52, 1.1], [-.5, .55]], rot);
    k.line([[0, .1], [0, 1.1]], '#a3261a', .025); k.kurve([[-.3, .18], [.3, .18], [.24, .5], [-.24, .5]], '#c93524', { edge: .025 });
    k.line([[-.1, 1.12], [-.12, .82]], F.creme, .03); k.line([[.1, 1.12], [.12, .85]], F.creme, .03);
  }), 0, .6, 0);
  f.traeger = put(B, card(1.5, 1.35, k => { k.line([[-.32, 1.18], [-.36, .5]], '#2f7f86', .1); k.line([[.32, 1.18], [.36, .5]], '#2f7f86', .1); }, { cast: false }), 0, .6, .015); // the backpack, worn by the statue during episode 2
  f.arm('armL', -.5, 1.72, -.03, .48, rot, { w: .15 }); f.arm('armR', .5, 1.72, .24, .48, rot, { w: .15 });
  // head
  const H = f.head; H.position.z = .08;
  put(H, card(1.9, 1.75, k => { k.ell(-.58, .7, .13, .18, F.haut2); k.ell(.58, .7, .13, .18, F.haut2); k.kurve([[-.5, .2], [0, -.02], [.5, .2], [.64, .75], [.5, 1.3], [0, 1.45], [-.5, 1.3], [-.64, .75]], F.haut); k.dot(-.33, .42, .1, 'rgba(224,64,43,.28)'); k.dot(.33, .42, .1, 'rgba(224,64,43,.28)'); [[-.4, .5], [-.3, .53], [-.35, .46], [.4, .5], [.3, .53], [.35, .46]].forEach(q => k.dot(q[0], q[1], .013, '#9a5a35')); }), 0, 0, 0);
  f.haare = put(H, card(1.9, 1.5, k => k.cut([[-.66, .25], [-.7, .75], [-.52, 1.08], [-.6, 1.25], [-.3, 1.16], [-.2, 1.42], [0, 1.18], [.2, 1.45], [.3, 1.17], [.58, 1.26], [.52, 1.03], [.71, .72], [.65, .25], [.5, .55], [.3, .45], [.12, .6], [-.08, .42], [-.3, .58], [-.5, .5]], F.haar)), 0, .55, .04);
  put(H, card(.4, .3, k => k.kurve([[-.09, .05], [.09, .05], [.11, .14], [0, .22], [-.11, .14]], F.haut2, { edge: .022 })), 0, .47, .12);
  f.auge(-.23, .77, .185, '#d3935f'); f.auge(.23, .77, .185, '#d3935f');
  f.braue(-.25, 1.09, .3, F.haar, .1); f.braue(.25, 1.09, .3, F.haar, .1);
  f.muender(0, .29, .86, .09); f.m.grins = put(H, card(.8, .5, k => { k.line([[-.2, .27], [-.08, .2], [.08, .19], [.2, .26], [.25, .33]], '#4c0f1d', .045); }, { cast: false }), 0, .06, .09); f.m.zaehne = put(H, card(.8, .5, k => { k.kurve([[-.27, .32], [.27, .32], [.18, .12], [-.18, .12]], F.creme, { edge: 0 }); k.g.lineWidth = .03; k.line([[-.24, .22], [.24, .22]], '#4c0f1d', .02); [-.12, 0, .12].forEach(x => k.line([[x, .14], [x, .3]], '#4c0f1d', .02)); }, { cast: false }), 0, .05, .09); f.sagMund('zu');
  // sweat drops, shown when suspicion rises
  f.schweiss = [[-.72, 1.15], [.74, 1.05], [.66, 1.4]].map(([x, y]) => { const m = put(H, card(.3, .4, k => k.kurve([[0, .36], [.1, .14], [0, .03], [-.1, .14]], '#8fd6e8', { edge: .02 }), { cast: false }), x, y, .16); m.visible = false; return m; });
  // --- statue costume: pieces arrive with the typed letters
  const teil = f.teile = [], P1 = F.gips, P2 = F.gips2;
  const t = (p, m, x, y, z, r = 0) => { put(p, m, x, y, z); m.userData = { y, r }; m.visible = false; teil.push(m); return m; };
  f.sockel = t(B, card(2.5, .8, k => { k.cut([[-1, .05], [1, .05], [1, .2], [.86, .26], [.82, .52], [.95, .56], [.95, .68], [-.95, .68], [-.95, .56], [-.82, .52], [-.86, .26], [-1, .2]], P2); }), 0, -.02, .2);
  t(B, card(1.7, 1.7, k => { k.kurve([[-.6, .05], [.6, .05], [.52, .8], [.5, 1.45], [.2, 1.6], [-.25, 1.6], [-.52, 1.4], [-.54, .7]], P1); [-.35, -.18, 0, .2, .36].forEach((x, i) => k.line([[x, .12], [x * .8 + .05, .95 + i * .05]], P2, .035)); }), 0, .42, .1);
  t(B, card(1.7, 1.3, k => { k.kurve([[-.62, .05], [-.25, .02], [.2, .5], [.62, 1.05], [.3, 1.25], [-.2, .72], [-.62, .4]], P1); k.line([[-.5, .22], [0, .55], [.42, 1.08]], P2, .035); }), .02, .78, .16);
  f.gipsL = t(f.armL, card(.8, 1, k => { k.kurve([[-.24, .06], [.22, .06], [.24, .5], [.2, .9], [-.2, .9], [-.24, .5]], P1); k.line([[-.08, .1], [-.02, .7]], P2, .03); }), 0, -.62, .06);
  f.gipsR = t(f.armR, card(.8, 1, k => { k.kurve([[-.24, .06], [.22, .06], [.24, .5], [.2, .9], [-.2, .9], [-.24, .5]], P1); k.line([[-.08, .1], [-.02, .7]], P2, .03); }), 0, -.62, .02);
  f.kranz = t(H, card(1.9, .7, k => { for (let i = -4; i < 5; i++) { const x = i * .155, y = .32 - Math.abs(i) * .035; k.g.save(); k.g.translate(x, y); k.g.rotate(-i * .16 + (i % 2 ? .3 : -.3)); k.ell(0, 0, .09, .19, i % 2 ? F.gruen : '#3c7340', { n: 9, edge: .03 }); k.g.restore(); } }), 0, .96, .14);
  f.schild = t(B, card(1.6, .5, () => { }), 0, .07, .3);
  // guard cap (after promotion)
  f.muetze = put(H, card(1.9, 1.1, k => { k.kurve([[-.62, .3], [.62, .3], [.8, .72], [.5, .98], [-.5, .98], [-.8, .72]], F.blau2); k.kurve([[-.68, .2], [.72, .16], [.66, .34], [-.62, .38]], F.tusche); k.ell(0, .62, .15, .15, F.gelb, { n: 7 }); }), 0, 1.0, .18); f.muetze.visible = false;
  // hidden in the cloakroom: a coat on its hanger, the hook sticks out above the head
  f.mantel = gruppe(B, 0, 0, .3); f.mantel.visible = false;
  put(f.mantel, card(.7, 1.2, k => { k.g.strokeStyle = '#7d8a8a'; k.g.lineWidth = .07; k.g.lineCap = 'round'; k.g.beginPath(); k.g.moveTo(0, .05); k.g.lineTo(0, .62); k.g.arc(-.15, .72, .17, -.4, 3.4); k.g.stroke(); }), 0, 3.05, -.34);
  put(f.mantel, card(2.6, 2.4, k => {
    const M = '#8a5a34', D = '#6d4325'; for (const s of [-1, 1]) k.kurve([[s * .5, 1.98], [s * .86, 1.8], [s * 1.02, .75], [s * .98, .5], [s * .66, .5], [s * .6, 1.2]], M);
    k.kurve([[-.72, .12], [.72, .12], [.66, 1.2], [.6, 1.95], [.2, 2.12], [-.2, 2.12], [-.6, 1.95], [-.66, 1.2]], M); k.line([[.04, .2], [.02, 1.75]], D, .035);
    k.cut([[-.1, 2.12], [-.46, 2.02], [-.4, 1.62], [.02, 1.45]], D, { edge: .03 }); k.cut([[.1, 2.12], [.46, 2.02], [.42, 1.62], [.04, 1.45]], D, { edge: .03 });
    [1.25, .9, .55].forEach(y => { k.dot(-.14, y, .055, F.gold); k.dot(.2, y, .055, F.gold); }); k.rect(-.52, .62, .3, .1, D, { edge: .02 }); k.rect(.3, .62, .3, .1, D, { edge: .02 });
  }), 0, -.02, 0);
  f.nummer = put(f.mantel, card(.8, .7, k => { k.cut([[-.27, .06], [.27, .06], [.27, .48], [0, .62], [-.27, .48]], F.creme, { edge: .03 }); k.dot(0, .5, .035, F.tusche); k.text('13', 0, .13, .27, F.rot); }), .42, 1.08, .05); f.nummer.visible = false;
  // episode 3: an overall three sizes too big, and an imperial beard
  f.kittel = [put(B, card(2, 2.2, k => { const K = '#dfe6ea', D = '#a9b6bf'; k.kurve([[-.7, .06], [.7, .06], [.62, .9], [.58, 1.5], [.24, 1.72], [-.24, 1.72], [-.58, 1.5], [-.62, .9]], K); k.cut([[-.2, 1.7], [.2, 1.7], [0, 1.2]], F.rot, { edge: .02 }); k.cut([[-.2, 1.72], [-.4, 1.5], [-.02, 1.08]], '#eef3f5', { edge: .025 }); k.cut([[.2, 1.72], [.4, 1.5], [.02, 1.08]], '#eef3f5', { edge: .025 }); k.line([[0, .14], [0, 1.1]], D, .03); [.4, .7, 1].forEach(y => k.dot(.07, y, .04, '#5c6a75')); for (const s of [-1, 1]) k.rect(s * .36 - .16, .42, .32, .28, '#cfd9de', { edge: .02 }); k.line([[.3, .66], [.32, .92]], F.gelb, .05); k.line([[.41, .66], [.44, .86]], '#2b4a7d', .05); }), 0, .24, .12),
    put(f.armL, card(.9, 1, k => k.kurve([[-.26, .02], [.24, .02], [.24, .5], [.2, .9], [-.2, .9], [-.24, .5]], '#dfe6ea')), 0, -.64, .07), put(f.armR, card(.9, 1, k => k.kurve([[-.26, .02], [.24, .02], [.24, .5], [.2, .9], [-.2, .9], [-.24, .5]], '#dfe6ea')), 0, -.64, .03)];
  for (const a of [f.armL, f.armR]) f.kittel.push(put(a.userData.E, card(.9, 1, k => { k.cut([[-.21, .19], [.21, .19], [.18, .95], [-.18, .95]], '#dfe6ea'); k.line([[-.19, .29], [.19, .29]], '#a9b6bf', .025); }), 0, -.78, .02)); // sleeves over half the hands
  f.kittel.forEach(m => { m.visible = false; });
  f.bart = put(H, card(1.5, 1, k => { k.kurve([[-.5, .5], [-.36, .28], [-.12, .04], [.12, .04], [.36, .28], [.5, .5], [.2, .42], [0, .46], [-.2, .42]], '#aab9af'); k.kurve([[-.62, .72], [-.5, .5], [-.2, .56], [0, .66], [.2, .56], [.5, .5], [.62, .72], [.3, .76], [0, .74], [-.3, .76]], F.gips); }), 0, -.28, .14); f.bart.visible = false;
  // props in the hand
  const hand = f.armR.userData.hand;
  f.nase = put(hand, nase(), 0, -.16, .05); f.nase.visible = false;
  f.hoerer = put(hand, card(.7, 1.1, k => { k.kurve([[-.12, .1], [.2, .06], [.24, .3], [.02, .34], [.02, .74], [.24, .78], [.2, 1.02], [-.12, .98], [-.2, .54]], F.rot); }), 0, -.5, .06); f.hoerer.visible = false;
  // episode 4: a broom, first as a beard, later used as a broom
  f.besenbart = gruppe(H, 0, 0, .17); put(f.besenbart, card(3.8, 1.9, k => {
    k.kurve([[.28, .42], [.38, .36], [1.44, 1.7], [1.35, 1.78]], '#b98b52', { edge: .03 }); k.kurve([[-.46, .36], [.44, .36], [.46, .52], [.1, .56], [-.12, .56], [-.48, .52]], '#8a5a30', { edge: .03 });
    for (let i = -6; i < 7; i++) k.kurve([[i * .068 - .05, .42], [i * .068 + .05, .42], [i * .1 + .06, .02 + Math.abs(i) * .016], [i * .1 - .06, .01 + Math.abs(i) * .016 + (i % 2) * .03]], i % 2 ? '#e2b552' : '#c9963a', { edge: .018 }); k.line([[-.38, .3], [0, .27], [.38, .3]], F.rot, .03);
  }), 0, 0, 0); f.besenbart.visible = false;
  f.besen = gruppe(hand, 0, .1, .05); put(f.besen, card(1.2, 3.5, k => { k.rect(-.05, .55, .1, 2.8, '#b98b52', { edge: .035 }); for (let i = -4; i < 5; i++) k.kurve([[i * .085 - .07, .02], [i * .085 + .06, .02], [i * .05 + .05, .6], [i * .05 - .05, .6]], i % 2 ? '#e2b552' : '#c9963a', { edge: .02 }); k.kurve([[-.26, .5], [.26, .5], [.2, .7], [-.2, .7]], '#8a5a30', { edge: .025 }); }), 0, -1.1, 0); f.besen.visible = false;
  f.schluessel = put(hand, card(.9, .9, k => { k.ell(0, .6, .2, .2, F.gold); k.dot(0, .6, .09, '#6b430c'); k.rect(-.05, .06, .1, .38, F.gold); k.rect(.03, .06, .16, .09, F.gold); k.rect(.03, .2, .12, .07, F.gold); }), 0, -.5, .05); f.schluessel.visible = false;
  f.kostuem = 0; f.rutsch = 0;
  f.verkleide = p => { f.kostuem = p; teil.forEach((m, i) => { const on = p >= (i + .6) / teil.length; if (on && !m.visible) { m.userData.pop = 1; f.impuls({ sq: -.05, tilt: (i % 2 ? .06 : -.06) }); f.beimKleben?.(); } m.visible = on; }); };
  f.angst = 0;
  f.extra = n => {
    f.rutsch += ((f.rutschZ ?? 0) - f.rutsch) * .35;
    teil.forEach((m, i) => { const pop = m.userData.pop = (m.userData.pop ?? 0) * .55, s = 1 + pop * .5; m.scale.set(s, s, 1); if (m === f.sockel || m === f.schild) { m.rotation.z = f.rutsch * .05; return; } m.rotation.z = (i % 2 ? 1 : -1) * f.rutsch * (.08 + .05 * i) + pop * .2; m.position.y = m.userData.y - f.rutsch * .05 * i; });
    f.besen.rotation.z = -(f.P.armR + f.P.foreR) - f.P.lean; f.besenbart.position.y = f.mund === 'zu' || f.mund === 'grins' ? 0 : -.035; f.besenbart.rotation.z = f.mund === 'a' || f.mund === 'e' ? .035 : 0;
    f.schweiss.forEach((d, i) => { d.visible = f.angst > .45 + i * .16; d.position.y = [1.15, 1.05, 1.4][i] - ((n * .05 + i * .4) % 1) * .3; });
  };
  f.setz({ armL: -.12, armR: .12, foreL: .12, foreR: -.12 });
  return f;
}
export function schildText(f, text) {
  const neu = card(1.6, .5, k => { k.cut([[-.68, .06], [.68, .06], [.68, .42], [-.68, .42]], F.gold); k.dot(-.6, .24, .025, '#6b430c'); k.dot(.6, .24, .025, '#6b430c'); let s = .24; k.g.font = `${s}px Bowlby`; const w = k.g.measureText(text).width; if (w > 1.08) s *= 1.08 / w; k.text(text, 0, .24 - s * .36, s); }, { px: 220 });
  f.schild.material = neu.material; f.schild.geometry = neu.geometry;
}
/* what is left of the emperor, also carried around in episode 3; and its fresh replacement */
export const kaiserkopf = () => card(2, 2.2, k => {
    k.kurve([[-.75, .04], [.75, .04], [.6, .5], [.25, .62], [-.25, .62], [-.6, .5]], F.gips); k.kurve([[-.3, .4], [.3, .4], [.3, .8], [-.3, .8]], F.gips2);
    k.ell(-.55, 1.2, .1, .17, F.gips); k.ell(.55, 1.2, .1, .17, F.gips);
    k.kurve([[-.4, .6], [0, .48], [.4, .6], [.52, 1.2], [.4, 1.75], [-.4, 1.75], [-.52, 1.2]], F.gips);
    k.kurve([[-.5, 1.62], [0, 1.72], [.5, 1.62], [.46, 1.98], [0, 2.1], [-.46, 1.98]], F.gips2); for (let i = -4; i < 5; i++) k.ell(i * .12, 1.68 + (4 - Math.abs(i)) * .015, .08, .13, i % 2 ? '#93a59b' : '#aab9af', { n: 8, edge: .02 });
    k.dot(-.19, 1.27, .1, '#f7f7ef', .07); k.dot(.19, 1.27, .1, '#f7f7ef', .07); k.line([[-.33, 1.4], [-.08, 1.35]], '#8d9b97', .05); k.line([[.33, 1.4], [.08, 1.35]], '#8d9b97', .05);
    k.line([[-.18, .8], [0, .76], [.18, .8]], '#76837f', .045); k.kurve([[-.12, .92], [.1, .9], [.13, 1.04], [.05, 1.2], [-.04, 1.18], [-.13, 1.03]], F.pappe, { edge: .03, shade: .5 }); k.line([[-.06, .97], [.05, 1.1]], '#7d5a35', .02); k.line([[.04, .95], [-.03, 1.12]], '#7d5a35', .02);
});
export const salatkopf = () => card(2, 1.7, k => {
  k.kurve([[-.5, .04], [.5, .04], [.85, .5], [.75, 1.1], [.3, 1.45], [-.3, 1.45], [-.75, 1.1], [-.85, .5]], '#4f9a3f'); for (const [x, y, a, b, c] of [[-.45, .6, .38, .5, '#6fb84f'], [.45, .62, .38, .5, '#64ad49'], [0, .95, .5, .42, '#83c95e'], [0, .55, .42, .46, '#a5dc7a']]) k.ell(x, y, a, b, c, { n: 11, jit: .07, edge: .025 });
  for (const s of [-1, 1]) { k.line([[s * .05, .15], [s * .2, .9]], '#d5f0b0', .03); k.line([[s * .1, .45], [s * .3, .62]], '#d5f0b0', .02); k.line([[s * .45, .3], [s * .6, .9]], '#c2e89a', .025); }
});
export const nase = () => card(.6, .7, k => { k.kurve([[-.2, .1], [-.05, .04], [.1, .04], [.24, .1], [.2, .24], [.08, .34], [.06, .62], [-.06, .62], [-.08, .34], [-.2, .24]], F.gips, { edge: .04 }); k.dot(-.09, .12, .035, '#7d8a86'); k.dot(.1, .12, .035, '#7d8a86'); });

/* props of episode 4, some of them are on stage twice */
export const SITZ = .62; // how much lower the statue sits
export const nudelsieb = () => card(1.9, 1.2, k => { k.kurve([[-.6, .22], [.6, .22], [.62, .6], [.38, 1], [-.38, 1], [-.62, .6]], '#aab4ba'); k.rect(-.74, .16, 1.48, .16, '#8a959c', { edge: .03 }); for (const s of [-1, 1]) { k.g.strokeStyle = '#8a959c'; k.g.lineWidth = .07; k.g.beginPath(); k.g.arc(s * .76, .26, .11, 0, 7); k.g.stroke(); } for (let j = 0; j < 3; j++) for (let i = -3 + j; i <= 3 - j; i++) k.dot(i * .14, .44 + j * .17, .032, '#3d474d'); });
export const tropfen = (s = 1) => card(.3 * s, .4 * s, k => k.kurve([[0, .36 * s], [.1 * s, .14 * s], [0, .03 * s], [-.1 * s, .14 * s]], '#8fd6e8', { edge: .02 }), { cast: false });
/* origin at the bottom, the handle ends at .86, where the hand is */
export const eimer = (c = '#7f95a3', voll = true) => card(1.3, 1.1, k => { eimerBild(k, 0, 0, c, voll); });
function eimerBild(k, x, y, c, voll = true) { const G = k.g; G.strokeStyle = '#4c5963'; G.lineWidth = .045; G.beginPath(); G.ellipse(x, y + .56, .36, .3, 0, 0, Math.PI); G.stroke(); if (voll) k.kurve([[x - .34, y + .5], [x + .34, y + .5], [x + .3, y + .66], [x + .06, y + .6], [x - .14, y + .68], [x - .32, y + .6]], '#8fd6e8', { edge: .02 }); k.kurve([[x - .29, y + .04], [x + .29, y + .04], [x + .42, y + .58], [x - .42, y + .58]], c, { edge: .035 }); k.line([[x - .33, y + .42], [x + .33, y + .42]], 'rgba(255,255,255,.4)', .04); }
const haenge = (m, f) => { m.rotation.z = -(f.P.armR + f.P.foreR) - f.P.lean; }; // hangs straight down from the right hand, whose pivot it shares
/* A small screen that can be redrawn at any time: mal(g => ...) paints in metres, origin at the top left, y downwards */
export function anzeige(w, h, px = 220) {
  const m = card(w, h, k => k.flat(-w / 2, 0, w, h, '#0f3531'), { px, glow: '#ffffff', glowI: .85, cast: false, solid: true, bump: .2 }), c = m.material.map.image, g = c.getContext('2d');
  m.w = w; m.h = h; m.mal = f => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setTransform(px, 0, 0, px, 0, 0); g.fillStyle = '#0f3531'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(143,247,216,.05)'; for (let y = 0; y < h; y += .05) g.fillRect(0, y, w, .02); g.textBaseline = 'alphabetic'; f(g, w, h); m.material.map.needsUpdate = true; }; return m;
}
/* A message being written. zeilen: [text, size factor], the last one has the cursor; long lines are wrapped */
export function nachricht(m, zeilen, cursor = true) {
  m.mal((g, w, h) => {
    const s = h * .135, rand = w * .06; let y = rand + s; g.textAlign = 'left';
    zeilen.forEach((t, nr) => {
      g.font = `700 ${s}px Atkinson`; g.fillStyle = nr < 2 && zeilen.length > 1 ? '#5fd0b6' : '#a9ffe4'; const Z = ['']; for (const wort of t.split(/(?<= )/)) { if (g.measureText(Z.at(-1) + wort.trimEnd()).width > w - 2 * rand && Z.at(-1)) Z.push(''); Z[Z.length - 1] += wort; }
      for (const z of Z) { g.fillText(z, rand, y); y += s * 1.22; } if (nr === zeilen.length - 1 && cursor) { g.fillStyle = '#ffd23f'; g.fillRect(rand + g.measureText(Z.at(-1)).width + s * .06, y - s * 2.02, s * .42, s * .95); } y += s * .28;
      if (nr === 0 && zeilen.length > 1) { g.fillStyle = 'rgba(143,247,216,.35)'; g.fillRect(rand, y - s * 1.08, w - 2 * rand, .012 * h); y += s * .1; }
    });
  });
}

/* ---------- Broemmel, night guard ---------- */
export function broemmel(parent) {
  const f = new Figur(parent, 'BRÖMMEL', { x: -2.1, z: .7, s: .88 }); f.headY = 2.62; f.kopfH = 5; f.scheitel = 5.1;
  const B = f.body, U = F.blau;
  put(B, card(3, 3, k => {
    k.kurve([[-.62, .04], [-.12, .04], [-.12, .26], [-.4, .3]], F.tusche); k.kurve([[.12, .04], [.66, .04], [.4, .3], [.12, .26]], F.tusche);
    k.cut([[-.6, .2], [-.14, .2], [-.04, .85], [.04, .85], [.14, .2], [.6, .2], [.62, 1.1], [-.62, 1.1]], F.blau2);
    k.kurve([[-.72, .82], [.72, .82], [.98, 1.7], [1.02, 2.4], [.5, 2.82], [-.5, 2.82], [-1.02, 2.4], [-.98, 1.7]], U);
    k.rect(-.74, .98, 1.48, .17, F.tusche); k.rect(-.16, .95, .32, .23, F.gold, { edge: .03 });
    k.cut([[-.32, 2.8], [0, 2.5], [.32, 2.8]], F.creme, { edge: .025 }); k.cut([[-.1, 2.6], [.1, 2.6], [.17, 1.5], [0, 1.3], [-.17, 1.5]], F.tusche);
    k.ell(-.5, 2.02, .18, .18, F.gelb, { n: 7 }); [1.4, 1.75, 2.1].forEach(y => k.dot(.42, y, .045, F.gold));
    k.rect(.5, 1.98, .34, .3, F.blau2, { edge: .025 }); k.line([[.6, 2.18], [.6, 2.42]], F.gelb, .04);
  }), 0, 0, 0);
  f.arm('armL', -.86, 2.36, -.04, .72, U, { w: .2, haut: F.haut2 }); f.arm('armR', .86, 2.34, .25, .62, U, { w: .2, haut: F.haut2 });
  const H = f.head; H.position.set(.05, 2.62, .1);
  put(H, card(2.2, 1.9, k => { k.ell(-.68, .85, .15, .22, F.haut2); k.kurve([[-.6, .04], [0, -.03], [.6, .04], [.7, .3], [.64, 1.6], [-.62, 1.6], [-.7, .3]], F.haut2, { jit: .03 }); k.dot(-.4, .55, .13, 'rgba(210,70,50,.3)'); k.dot(.48, .55, .13, 'rgba(210,70,50,.3)'); }), 0, 0, 0);
  f.hut = put(H, card(2.4, 1.4, k => { k.kurve([[-.66, .3], [.7, .3], [1, .9], [.6, 1.28], [-.6, 1.28], [-.96, .9]], F.blau2); k.kurve([[-.82, .16], [0, .02], [.92, .14], [.78, .42], [-.7, .44]], F.tusche); k.ell(.02, .8, .2, .2, F.gelb, { n: 7 }); k.line([[-.62, .5], [.68, .48]], F.gold, .05); }), 0, 1.2, .16);
  f.auge(-.24, 1.02, .21, '#c98a68'); f.auge(.3, 1.02, .21, '#c98a68');
  f.braue(-.27, 1.34, .44, '#3b2018', .13); f.braue(.33, 1.34, .44, '#3b2018', .13);
  f.muender(.04, .28, 1, .1);
  put(H, card(.8, .8, k => k.kurve([[-.2, .14], [0, .03], [.2, .14], [.22, .36], [.08, .62], [-.08, .62], [-.22, .36]], '#cf7f5e')), .05, .5, .2);
  f.bart = put(H, card(1.7, .7, k => k.kurve([[-.72, .2], [-.62, .04], [-.3, .24], [0, .18], [.3, .24], [.66, .04], [.76, .2], [.5, .5], [.16, .56], [0, .48], [-.16, .56], [-.48, .5]], '#3b2018')), .05, .32, .17);
  const hand = f.armR.userData.hand;
  f.lampe = put(hand, card(1.3, .7, k => { k.cut([[-.5, .22], [.12, .22], [.36, .08], [.42, .08], [.42, .6], [.36, .6], [.12, .46], [-.5, .46]], F.tusche); k.rect(.4, .1, .07, .48, F.gelb, { edge: 0 }); }), .28, -.34, .06); f.lampe.rotation.z = 0;
  f.block = put(f.armL.userData.hand, card(.8, .9, k => { k.cut([[-.28, .06], [.28, .06], [.28, .8], [-.28, .8]], F.creme); [.2, .32, .44, .56].forEach(y => k.line([[-.18, y], [.18, y]], '#8a93a8', .02)); k.rect(-.28, .7, .56, .12, F.rot, { edge: .02 }); }), 0, -.45, .06);
  // episode 3: what he shows to the emperor's understudy
  f.zeigt = { bart: put(hand, card(1.1, .8, k => k.kurve([[-.42, .5], [-.3, .2], [0, .04], [.3, .2], [.42, .5], [.2, .42], [0, .54], [-.2, .42]], F.gips)), 0, -.42, .08), buerste: put(hand, card(1.5, .6, k => { k.kurve([[-.62, .3], [-.1, .28], [-.1, .44], [-.62, .46]], '#a9743b'); k.rect(-.12, .26, .72, .2, '#8a5a30', { edge: .025 }); for (let i = 0; i < 8; i++) k.line([[-.06 + i * .085, .26], [-.06 + i * .085, .08]], F.creme, .035); }), 0, -.3, .08),
    brezel: put(hand, card(1.2, 1, k => { const g = k.g; g.lineCap = 'round'; for (const [c, w] of [[F.pappe, .24], ['#8a4a1c', .17], ['#a9622a', .08]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-.18, .16); g.bezierCurveTo(.1, .4, .5, .5, .38, .74); g.bezierCurveTo(.28, .94, .02, .84, 0, .6); g.bezierCurveTo(-.02, .84, -.28, .94, -.38, .74); g.bezierCurveTo(-.5, .5, -.1, .4, .18, .16); g.stroke(); } [[-.3, .62], [.3, .62], [-.12, .3], [.14, .32], [.2, .84]].forEach(([x, y]) => k.dot(x, y, .025, '#fff')); }), 0, -.42, .08) };
  for (const k in f.zeigt) f.zeigt[k].visible = false; f.eimer = gruppe(hand, 0, .05, .1); put(f.eimer, eimer(), 0, -.86, 0); f.eimer.visible = false; // episode 4
  f.setz({ armR: 1.15, foreR: .42, armL: -.2, foreL: .25 });
  const alt = f.tick; f.extra = n => { f.bart.position.y = .32 + (f.mund === 'zu' ? 0 : .05) + (f.schlaeft ? Math.max(0, Math.sin(n * .2)) * .07 : 0); f.lampe.rotation.z = -(f.P.armR + f.P.foreR) + (f.lampeW ?? 0); for (const k in f.zeigt) f.zeigt[k].rotation.z = -(f.P.armR + f.P.foreR); haenge(f.eimer, f); };
  return f;
}

/* ---------- Dr. von Schacht, director ---------- */
export function schacht(parent) {
  const f = new Figur(parent, 'SCHACHT', { x: -2.1, z: .5, s: .9 }); f.headY = 2.75; f.kopfH = 5; f.scheitel = 5.45;
  const B = f.body, K = '#7b2a5c', K2 = '#561a42';
  put(B, card(2.2, 3, k => {
    k.cut([[-.3, .1], [-.12, .1], [-.1, .7], [-.32, .7]], F.haut); k.cut([[.12, .1], [.3, .1], [.32, .7], [.1, .7]], F.haut);
    k.cut([[-.44, .04], [-.1, .04], [-.12, .2], [-.3, .22]], F.tusche); k.cut([[.1, .04], [.44, .04], [.3, .22], [.12, .2]], F.tusche);
    k.kurve([[-.5, .55], [.5, .55], [.42, 1.5], [.66, 2.55], [.3, 2.85], [-.3, 2.85], [-.66, 2.55], [-.42, 1.5]], K);
    k.cut([[-.2, 2.84], [.2, 2.84], [0, 1.95]], F.creme, { edge: .025 }); k.cut([[-.22, 2.84], [-.5, 2.5], [-.04, 1.8]], K2, { edge: .025 }); k.cut([[.22, 2.84], [.5, 2.5], [.04, 1.8]], K2, { edge: .025 });
    [1.6, 1.3, 1].forEach(y => k.dot(0, y, .05, F.gelb)); k.ell(.36, 2.24, .1, .1, F.gelb, { n: 6, edge: .02 });
  }), 0, 0, 0);
  f.arm('armL', -.56, 2.56, -.04, .74, K, { w: .14 }); f.arm('armR', .56, 2.56, .22, .68, K, { w: .14 });
  const H = f.head; H.position.set(0, 2.75, .1);
  // towering hair behind and in front
  put(H, card(2.6, 2.9, k => { k.kurve([[-.7, .5], [-.95, 1.1], [-.7, 1.7], [-.8, 2.2], [-.3, 2.7], [.25, 2.75], [.75, 2.3], [.7, 1.7], [.95, 1.1], [.7, .5]], '#d8dbe6'); k.line([[-.4, 1], [-.5, 1.8], [-.1, 2.4]], '#a9aec4', .04); k.line([[.4, 1], [.45, 1.7], [.1, 2.3]], '#a9aec4', .04); k.line([[-.1, 1.3], [0, 2.4]], '#a9aec4', .04); }), 0, 0, -.05);
  put(H, card(1.6, 1.7, k => { k.kurve([[-.36, .2], [0, -.04], [.36, .2], [.5, .8], [.4, 1.4], [-.4, 1.4], [-.5, .8]], '#f3c39c'); k.dot(-.3, .5, .1, 'rgba(224,64,90,.35)'); k.dot(.3, .5, .1, 'rgba(224,64,90,.35)'); }), 0, 0, 0);
  put(H, card(1.7, .8, k => k.kurve([[-.6, .1], [-.3, .35], [.05, .3], [.4, .4], [.62, .1], [.6, .6], [0, .75], [-.6, .6]], '#eceef6')), 0, 1.06, .05);
  put(H, card(.4, .6, k => k.cut([[-.1, .06], [.14, .08], [.04, .5], [-.05, .5]], '#e2a67e', { edge: .025 })), .02, .5, .14);
  f.auge(-.21, .86, .17, '#9b5f8d'); f.auge(.23, .86, .17, '#9b5f8d');
  put(H, card(1.4, .7, k => { const G = k.g; G.strokeStyle = F.rot; G.lineWidth = .05; for (const x of [-.21, .23]) { G.beginPath(); G.moveTo(x - .24, .5); G.quadraticCurveTo(x, .62, x + .26, .5); G.quadraticCurveTo(x + .2, .12, x, .12); G.quadraticCurveTo(x - .2, .12, x - .24, .5); G.stroke(); } k.line([[-.02, .42], [.04, .42]], F.rot, .05); }, { cast: false }), 0, .52, .17);
  f.braue(-.23, 1.2, .3, '#6d7288', .07); f.braue(.25, 1.2, .3, '#6d7288', .07);
  f.muender(.02, .28, .72, .08);
  [-.54, .54].forEach(x => put(H, card(.3, .5, k => k.ell(0, .2, .08, .13, F.gelb, { n: 8 })), x, .25, .1));
  f.hoerer = put(f.armR.userData.hand, card(.7, 1.1, k => { k.kurve([[-.12, .1], [.2, .06], [.24, .3], [.02, .34], [.02, .74], [.24, .78], [.2, 1.02], [-.12, .98], [-.2, .54]], F.tusche); }), 0, -.5, .06); f.hoerer.visible = false;
  f.setz({ armL: -.5, foreL: 1.5, armR: .3, foreR: -.6 });
  return f;
}

/* ---------- Kowalke, caretaker ---------- */
export function kowalke(parent) {
  const f = new Figur(parent, 'KOWALKE', { x: -2, z: .5, s: .92 }); f.headY = 1.95; f.kopfH = 4; f.scheitel = 3.85;
  const B = f.body, K = '#5d7a3a', K2 = '#46602a';
  put(B, card(3, 2.5, k => {
    k.kurve([[-.7, .04], [-.1, .04], [-.1, .34], [-.5, .36]], '#5a3a22'); k.kurve([[.1, .04], [.7, .04], [.5, .36], [.1, .34]], '#5a3a22');
    k.kurve([[-.9, .25], [.9, .25], [1.15, 1], [.98, 1.75], [.5, 2.12], [-.5, 2.12], [-.98, 1.75], [-1.15, 1]], '#c7b38c');
    k.kurve([[-.85, .2], [-.08, .2], [0, .4], [.08, .2], [.85, .2], [1.02, .95], [.6, 1.62], [-.6, 1.62], [-1.02, .95]], K);
    k.line([[-.5, 1.6], [-.55, 2.05]], K2, .16); k.line([[.5, 1.6], [.55, 2.05]], K2, .16); k.dot(-.48, 1.5, .07, F.gold); k.dot(.48, 1.5, .07, F.gold);
    k.kurve([[-.36, .78], [.36, .78], [.32, 1.3], [-.32, 1.3]], K2, { edge: .03 }); k.line([[-.12, 1.2], [-.16, 1.56]], '#d8d8d8', .07); k.line([[.1, 1.2], [.12, 1.5]], F.rot, .07);
  }), 0, 0, 0);
  f.arm('armL', -.98, 1.78, .2, .55, '#c7b38c', { w: .2, haut: F.haut2 }); f.arm('armR', .98, 1.78, .22, .52, '#c7b38c', { w: .2, haut: F.haut2 });
  const H = f.head; H.position.set(0, 1.95, .1);
  put(H, card(2.4, 1.7, k => { k.ell(-.74, .7, .16, .22, F.haut2); k.ell(.74, .7, .16, .22, F.haut2); k.kurve([[-.62, .05], [0, -.06], [.62, .05], [.8, .55], [.6, 1.3], [0, 1.45], [-.6, 1.3], [-.8, .55]], F.haut2); for (let i = 0; i < 60; i++) k.dot((Math.random() - .5) * 1.05, .1 + Math.random() * .34, .013, '#7b5a48'); }), 0, 0, 0);
  put(H, card(2.4, 1, k => { k.kurve([[-.78, .22], [.78, .22], [.8, .6], [.4, .9], [-.4, .9], [-.8, .6]], '#8c4a2c'); k.kurve([[-.95, .14], [.3, .06], [.72, .2], [.6, .36], [-.8, .36]], '#6f3820'); }), 0, .95, .15);
  f.auge(-.24, .78, .17, '#c08562'); f.auge(.24, .78, .17, '#c08562');
  f.braue(-.27, 1.02, .42, '#8f8a86', .15); f.braue(.27, 1.02, .42, '#8f8a86', .15);
  f.muender(.02, .24, .95, .08);
  put(H, card(.8, .6, k => k.kurve([[-.25, .16], [0, .02], [.25, .16], [.24, .38], [0, .5], [-.24, .38]], '#cc705a')), 0, .38, .18);
  put(H, card(.7, .3, k => { k.line([[-.2, .12], [.16, .16]], F.creme, .035); k.dot(.2, .17, .03, F.rot); }, { cast: false }), .34, .1, .2);
  f.mopp = put(f.armL.userData.hand, card(1.1, 4.4, k => { k.rect(-.05, .5, .1, 3.8, '#b98b52'); for (let i = -4; i < 5; i++) k.kurve([[i * .09 - .07, .02], [i * .09 + .05, .02], [i * .05 + .05, .62], [i * .05 - .05, .62]], i % 2 ? '#d9d4c6' : '#b9b4a8', { edge: .02 }); }), 0, -1.08, .05);
  f.setz({ armL: -.75, foreL: .95, armR: .25, foreR: .2 });
  f.extra = () => { f.mopp.rotation.z = -(f.P.armL + f.P.foreL) - f.P.lean; };
  return f;
}

/* ---------- Audioguide on a stand ---------- */
export function guide(parent) {
  const f = new Figur(parent, 'AUDIOGUIDE', { x: 0, z: -.3, s: .86 }); f.headY = 1.5; f.kopfH = 3; f.atem = 0;
  const B = f.body;
  put(B, card(1.4, 1.7, k => { k.kurve([[-.5, .04], [.5, .04], [.4, .2], [-.4, .2]], F.tusche); k.rect(-.07, .15, .14, 1.45, '#8a93a0'); }), 0, 0, -.05);
  const H = f.head; H.position.set(0, 1.5, 0);
  put(H, card(1.7, 1.8, k => { k.kurve([[-.46, .06], [.46, .06], [.58, .3], [.58, 1.4], [.4, 1.62], [-.4, 1.62], [-.58, 1.4], [-.58, .3]], '#e9e2cf'); k.kurve([[-.42, .74], [.42, .74], [.42, 1.42], [-.42, 1.42]], '#123c3f', { edge: .035 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) k.dot(-.24 + i * .12, .2 + j * .1, .025, '#8a7d62'); k.dot(.38, .62, .04, F.rot); }), 0, 0, 0);
  const p = k => ({ g: k });
  // simple screen face
  f.eyes = []; const scr = gruppe(H, 0, 1.12, .04); f.scr = [-.17, .17].map(x => put(scr, card(.3, .3, k => k.dot(0, .15, .07, '#7ff2d0', .1), { glow: '#7ff2d0', glowI: .9, cast: false }), x, -.1, 0));
  f.m = {}; for (const [key, a, b] of [['zu', .16, .015], ['a', .12, .09], ['e', .17, .045], ['o', .07, .07], ['f', .12, .025]]) f.m[key] = put(H, card(.5, .3, k => k.dot(0, .15, a, '#7ff2d0', b), { glow: '#7ff2d0', glowI: .9, cast: false }), 0, .74, .05);
  f.sagMund('zu');
  put(H, card(.5, 1.6, k => k.line([[0, 1.5], [.1, 1], [-.05, .6], [.08, .1]], F.tusche, .05)), -.62, -.7, -.02);
  // episode 4: the screen as a writing machine
  f.anzeige = put(H, anzeige(.9, .72, 560), 0, .72, .07); f.anzeige.visible = false; const kr = f.krallenbild = put(H, card(.8, .6, k => { for (const [x, r] of [[-.17, .3], [.02, 0], [.21, -.3]]) { k.g.save(); k.g.translate(x, .1); k.g.rotate(r); k.kurve([[-.09, .1], [.07, .1], [.08, .28], [-.02, .46], [-.03, .28]], '#7ff2d0', { edge: 0, shade: 0 }); k.g.restore(); } }, { glow: '#7ff2d0', glowI: .9, cast: false }), 0, .84, .05); kr.visible = false; // episode 5: a claw instead of the eyes while it reads for the dinosaur
  f.schreibt = an => { f.anzeige.visible = an; scr.visible = !an; kr.visible = false; if (an) f.sagMund('zu'); }; f.kralle = an => { kr.visible = an && !f.anzeige.visible; scr.visible = !kr.visible && !f.anzeige.visible; };
  f.extra = () => { for (const k in f.m) f.m[k].visible = !f.anzeige.visible && k === f.mund; const c = f.blink < 1.5 ? .15 : 1 - f.P.lid * .7; f.scr.forEach((m, i) => { m.scale.y = c; m.position.y = -.15 * c + .05; m.position.x = (i ? .17 : -.17) + f.P.lookX * .06; }); };
  return f;
}

/* ---------- the real statue, back from sick leave ---------- */
export function statue(parent) {
  const f = new Figur(parent, 'STATUE', { x: -2.1, z: .4, s: 1 }); f.headY = 2.45; f.kopfH = 4.4; f.scheitel = 4.4; const P1 = F.gips, P2 = F.gips2, B = f.body;
  put(B, card(2.6, 2.8, k => { k.kurve([[-.4, .03], [0, .03], [0, .3], [-.3, .3]], P2); k.kurve([[.05, .03], [.5, .03], [.36, .3], [.08, .3]], P2); k.kurve([[-.7, .15], [.7, .15], [.62, 1.2], [.8, 2.2], [.35, 2.6], [-.35, 2.6], [-.8, 2.2], [-.6, 1.2]], P1); [-.45, -.2, .05, .28, .5].forEach((x, i) => k.line([[x, .25], [x * .75, 1.3 + i * .08]], P2, .04)); k.kurve([[-.78, .95], [-.3, .9], [.4, 1.7], [.8, 2.3], [.4, 2.55], [-.2, 1.75], [-.76, 1.35]], '#d5dad2'); k.line([[.3, .6], [.42, .85], [.33, 1.05]], '#8f9b96', .02); }), 0, 0, 0);
  f.arm('armL', -.72, 2.2, .16, .6, P1, { w: .17, haut: P1 }); f.arm('armR', .72, 2.2, .22, .6, P1, { w: .17, haut: P1 });
  const H = f.head; H.position.set(0, 2.45, .1);
  put(H, card(1.9, 1.8, k => { k.kurve([[-.42, .1], [0, -.05], [.42, .1], [.56, .8], [.42, 1.35], [-.42, 1.35], [-.56, .8]], P1); for (let i = 0; i < 9; i++) k.ell(-.5 + i * .125, 1.3 + Math.sin(i / 8 * 3.14) * .16, .12, .12, '#d5dad2', { n: 9, edge: .02 }); }), 0, 0, 0);
  f.auge(-.2, .78, .16, '#c5cec8'); f.auge(.2, .78, .16, '#c5cec8'); f.braue(-.21, 1.03, .28, P2, .07); f.braue(.21, 1.03, .28, P2, .07); f.muender(0, .24, .72, .08);
  put(H, card(.5, .6, k => k.kurve([[-.13, .08], [.13, .08], [.12, .22], [.04, .5], [-.04, .5], [-.12, .22]], '#e8604c', { edge: .03 })), 0, .4, .14);
  put(H, card(.9, .25, k => { k.line([[-.3, .12], [.3, .12]], F.creme, .05); k.line([[-.3, .12], [-.05, .12]], F.rot, .03); }, { cast: false }), .28, .045, .15).rotation.z = -.25; // its red tip sits in the mouth
  put(B, card(1.8, 1.7, k => { for (let i = 0; i < 6; i++) k.cut([[-.6 + i * .2, 1.12], [-.4 + i * .2, 1.12], [-.4 + i * .2, 1.45], [-.6 + i * .2, 1.45]], i % 2 ? F.creme : F.rot, { edge: .025 }); for (let i = 0; i < 5; i++) k.cut([[.12, .2 + i * .19], [.46, .2 + i * .19], [.46, .4 + i * .19], [.12, .4 + i * .19]], i % 2 ? F.rot : F.creme, { edge: .025 }); }), 0, 1.08, .24);
  // episode 2: in disguise among the pupils, with the hero's backpack and a cap
  f.schueler = [put(B, card(2.4, 1.8, k => k.kurve([[-.95, .1], [.95, .1], [1.05, 1.3], [.5, 1.6], [-.5, 1.6], [-1.05, 1.3]], '#2f7f86')), 0, 1, -.1),
    put(B, card(1.9, 1.8, k => { for (const s of [-1, 1]) k.kurve([[s * .5, .1], [s * .68, .1], [s * .66, 1], [s * .46, 1.55], [s * .3, 1.5], [s * .46, .9]], '#2f7f86', { edge: .03 }); }), 0, 1, .27),
    put(H, card(2, 1, k => { k.kurve([[-.56, .2], [.5, .2], [.56, .5], [.3, .82], [-.35, .82], [-.6, .5]], F.rot); k.kurve([[-.1, .14], [.95, .1], [.9, .3], [.1, .36]], '#b32c1c'); k.dot(-.03, .82, .06, '#b32c1c'); k.ell(-.12, .5, .13, .13, F.creme, { n: 9, edge: .02 }); }), 0, 1.13, .17)];
  f.schueler.forEach(m => { m.visible = false; });
  f.kopf = put(f.armR.userData.hand, kaiserkopf(), 0, 0, .1); f.kopf.scale.setScalar(.55); f.kopf.visible = false; f.extra = () => { f.kopf.rotation.z = -(f.P.armR + f.P.foreR) + .08; }; // episode 3: brought to mental arithmetic
  // episode 4: sitting on a chair for children. The figure sinks by SITZ, the chair does not
  const C = '#4f8a4c', C2 = '#3c6b3a', st = f.stuhl = gruppe(f.g, 0, SITZ, 0); st.visible = false;
  put(st, card(2, 2.6, k => { for (const s of [-1, 1]) k.rect(s * .62 - .07, .05, .14, 2.3, C, { edge: .035 }); k.kurve([[-.68, 1.9], [.68, 1.9], [.7, 2.4], [-.7, 2.4]], C); k.rect(-.62, 1.4, 1.24, .18, C, { edge: .03 }); }), 0, 0, -.2);
  put(st, card(2.2, 1.5, k => { for (const s of [-1, 1]) k.rect(s * .66 - .08, .04, .16, .85, C2, { edge: .035 }); k.rect(-.8, .78, 1.6, .15, C, { edge: .035 }); for (const s of [-1, 1]) { k.kurve([[s * .08, .1], [s * .46, .1], [s * .5, .8], [s * .58, 1.12], [s * .3, 1.24], [s * .04, 1.1]], P1); k.line([[s * .2, .24], [s * .22, .95]], P2, .035); k.line([[s * .38, .24], [s * .42, .9]], P2, .03); k.kurve([[s * .04, .03], [s * .54, .03], [s * .44, .24], [s * .1, .26]], P2); } }), 0, 0, .3);
  f.setz({ armL: -.25, foreL: .4, armR: .3, foreR: -.3, ...LAUNE.muede });
  return f;
}

/* ---------- episode 2: Ida, who never lies ---------- */
export function ida(parent) {
  const f = new Figur(parent, 'IDA', { x: -.5, z: .5, s: .98 }); f.headY = 1.66; f.kopfH = 3; const B = f.body, G = '#f2b52c', G2 = '#c98a12', H0 = '#7a3b1e';
  put(B, card(1.5, 1, k => { k.cut([[-.3, .2], [-.08, .2], [-.06, .8], [-.32, .8]], '#e7dcc8'); k.cut([[.08, .2], [.3, .2], [.32, .8], [.06, .8]], '#e7dcc8'); for (const s of [-1, 1]) k.kurve([[s * .42, .04], [s * .02, .04], [s * .04, .5], [s * .34, .5]], '#2f7f86'); }), 0, 0, -.02);
  put(B, card(1.8, 1.4, k => { // raincoat
    k.kurve([[-.66, .06], [.66, .06], [.46, .85], [.4, 1.12], [.16, 1.24], [-.16, 1.24], [-.4, 1.12], [-.46, .85]], G); k.line([[0, .12], [0, 1.1]], G2, .03); [.35, .6, .85].forEach(y => k.dot(.09, y, .045, F.creme)); k.cut([[-.44, .34], [-.18, .34], [-.18, .52], [-.44, .52]], G2, { edge: .02 }); k.kurve([[-.3, 1.05], [.3, 1.05], [.24, 1.26], [-.24, 1.26]], G2, { edge: .025 });
  }), 0, .48, 0);
  f.arm('armL', -.42, 1.56, .16, .42, G, { w: .14 }); f.arm('armR', .42, 1.56, .2, .42, G, { w: .14 });
  const H = f.head; H.position.set(0, 1.66, .08);
  put(H, card(2.4, 1.7, k => { k.kurve([[-.6, .3], [.6, .3], [.7, .8], [.5, 1.42], [0, 1.55], [-.5, 1.42], [-.7, .8]], H0); for (const s of [-1, 1]) { k.kurve([[s * .6, .62], [s * .92, .5], [s * 1.02, .06], [s * .86, .02], [s * .72, .3]], H0); k.ell(s * .74, .56, .09, .09, F.rot, { n: 7, edge: .02 }); } }), 0, 0, -.04);
  put(H, card(1.7, 1.6, k => { k.kurve([[-.42, .14], [0, -.03], [.42, .14], [.56, .66], [.42, 1.2], [-.42, 1.2], [-.56, .66]], '#f5cba4'); k.dot(-.32, .38, .09, 'rgba(224,64,43,.25)'); k.dot(.32, .38, .09, 'rgba(224,64,43,.25)'); }), 0, 0, 0);
  put(H, card(1.7, .8, k => k.kurve([[-.58, .02], [-.5, .3], [.5, .3], [.58, .02], [.5, .6], [0, .72], [-.5, .6]], H0)), 0, .86, .03);
  put(H, card(.3, .3, k => k.kurve([[-.06, .05], [.06, .05], [.08, .13], [0, .19], [-.08, .13]], '#e5a982', { edge: .02 })), 0, .4, .12);
  f.auge(-.22, .67, .165, '#d9a27c'); f.auge(.22, .67, .165, '#d9a27c');
  put(H, card(1.5, .7, k => { const g = k.g; g.strokeStyle = F.tusche; g.lineWidth = .055; for (const x of [-.22, .22]) { g.beginPath(); g.arc(x, .35, .235, 0, 7); g.stroke(); } k.line([[-.45, .37], [-.58, .42]], F.tusche, .05); k.line([[.45, .37], [.58, .42]], F.tusche, .05); }, { cast: false }), 0, .32, .16);
  f.braue(-.23, 1, .27, '#5a2912', .07); f.braue(.23, 1, .27, '#5a2912', .07); f.muender(0, .23, .72, .1);
  f.heft = put(f.armL.userData.hand, card(.7, .8, k => { k.rect(-.24, .06, .48, .62, '#c93524', { edge: .03 }); k.rect(-.15, .4, .3, .16, F.creme, { edge: .015 }); }), 0, -.36, .06);
  f.setz({ armL: -.35, foreL: .95, armR: .15, foreR: -.15 }); return f;
}
/* ---------- episode 3: the real director, eleven years on shelf seven ---------- */
export function mama(parent) {
  const f = new Figur(parent, 'MAMA', { x: -1.5, z: .55, s: .95 }); f.headY = 1.3; f.kopfH = 3.4; f.scheitel = 3.8; const B = f.body, K = '#2f6b57', K2 = '#1f4a3c';
  put(B, card(1.9, 1.7, k => {
    k.cut([[-.24, .1], [-.08, .1], [-.08, .4], [-.24, .4]], '#e2b08c'); k.cut([[.08, .1], [.24, .1], [.24, .4], [.08, .4]], '#e2b08c'); k.kurve([[-.42, .03], [-.04, .03], [-.05, .2], [-.26, .22]], F.tusche); k.kurve([[.04, .03], [.42, .03], [.26, .22], [.05, .2]], F.tusche);
    k.kurve([[-.62, .28], [.62, .28], [.5, .9], [.42, 1.2], [.18, 1.36], [-.18, 1.36], [-.42, 1.2], [-.5, .9]], K); k.line([[0, .34], [0, 1.1]], K2, .03); [.45, .7, .95].forEach(y => k.dot(.08, y, .05, F.gold)); k.kurve([[-.4, 1.12], [0, .98], [.4, 1.12], [.34, 1.38], [0, 1.3], [-.34, 1.38]], F.creme, { edge: .03 }); [-.18, -.06, .06, .18].forEach(x => k.dot(x, 1.12 - Math.cos(x * 6) * .05, .035, '#fff'));
  }), 0, 0, 0);
  // the label of the lost property office is still on her
  const zettel = put(B, card(.8, .7, k => { k.cut([[-.27, .06], [.27, .06], [.27, .46], [0, .6], [-.27, .46]], F.gelb, { edge: .03 }); k.dot(0, .49, .03, F.tusche); k.text('REGAL', 0, .32, .1); k.text('7', 0, .1, .22, F.rot); }), .36, .42, .12); zettel.rotation.z = -.12;
  f.arm('armL', -.44, 1.18, .16, .38, K, { w: .13, haut: '#ecc0a0' }); f.arm('armR', .44, 1.18, .2, .38, K, { w: .13, haut: '#ecc0a0' });
  const H = f.head; H.position.set(0, 1.3, .1);
  put(H, card(2.6, 2.6, k => { k.kurve([[-.62, .4], [-.98, .8], [-.8, 1.35], [-.9, 1.75], [-.4, 2.3], [.3, 2.36], [.86, 1.9], [.76, 1.35], [.98, .8], [.62, .4]], '#ccd3da'); for (const s of [-1, 1]) { k.line([[s * .5, .8], [s * .62, 1.4], [s * .2, 2]], '#9fa9b5', .04); k.line([[s * .2, 1.1], [s * .3, 1.8]], '#9fa9b5', .035); } k.kurve([[-.3, 2.1], [.3, 2.1], [.34, 2.4], [0, 2.52], [-.34, 2.4]], '#dde2e7'); k.line([[-.66, 1.88], [.62, 2.3]], F.rot, .06); k.line([[-.66, 1.88], [-.8, 1.84]], F.gold, .09); }), 0, 0, -.05);
  put(H, card(1.5, 1.4, k => { k.kurve([[-.36, .1], [0, -.04], [.36, .1], [.48, .6], [.38, 1.08], [-.38, 1.08], [-.48, .6]], '#ecc0a0'); k.dot(-.29, .36, .1, 'rgba(224,64,90,.4)'); k.dot(.29, .36, .1, 'rgba(224,64,90,.4)'); for (const s of [-1, 1]) { k.line([[s * .4, .72], [s * .47, .78]], '#b98468', .018); k.line([[s * .39, .66], [s * .47, .66]], '#b98468', .018); k.line([[s * .2, .16], [s * .23, .3]], '#b98468', .018); } }), 0, 0, 0);
  put(H, card(1.6, .7, k => k.kurve([[-.56, .1], [-.3, .3], [0, .24], [.32, .34], [.58, .1], [.56, .5], [0, .62], [-.56, .5]], '#dde2e7')), 0, .82, .05);
  put(H, card(.4, .4, k => k.kurve([[-.09, .06], [.09, .06], [.11, .17], [0, .3], [-.11, .17]], '#dc9c7c', { edge: .025 })), 0, .36, .15);
  f.auge(-.2, .66, .17, '#9b7a68'); f.auge(.2, .66, .17, '#9b7a68');
  put(H, card(1.4, .7, k => { const G = k.g; G.strokeStyle = F.rot; G.lineWidth = .06; for (const x of [-.21, .21]) { G.beginPath(); G.arc(x, .35, .235, 0, 7); G.stroke(); } k.line([[-.02, .4], [.02, .4]], F.rot, .05); }, { cast: false }), 0, .31, .18); // her daughter wears the same frame
  f.braue(-.21, .97, .27, '#c9cdd0', .08); f.braue(.21, .97, .27, '#c9cdd0', .08); f.muender(0, .2, .72, .09);
  f.liste = put(f.armL.userData.hand, card(1, 1.2, k => { k.rect(-.34, .06, .68, 1, '#6b4f2a', { edge: .03 }); k.rect(-.28, .1, .56, .86, F.creme, { edge: .015 }); for (let i = 0; i < 6; i++) { k.line([[-.1, .2 + i * .12], [.2, .2 + i * .12]], '#8a93a8', .02); k.line([[-.22, .22 + i * .12], [-.19, .18 + i * .12], [-.13, .28 + i * .12]], '#4f8a4c', .025); } k.rect(-.12, .98, .24, .1, F.gold, { edge: .02 }); }), 0, -.46, .06);
  f.setz({ armL: -.35, foreL: 1.05, armR: .25, foreR: -.25 }); return f;
}
/* ---------- Herr Zahl, who only counts ---------- */
export function zahl(parent) {
  const f = new Figur(parent, 'ZAHL', { x: -2.6, z: .3, s: .92 }); f.headY = 2.72; f.kopfH = 4.7; f.scheitel = 4.9; const B = f.body, J = '#8b6a3c', J2 = '#6b4f2a';
  put(B, card(2.4, 3.1, k => {
    k.kurve([[-.5, .04], [-.06, .04], [-.08, .24], [-.3, .28]], F.tusche); k.kurve([[.06, .04], [.54, .04], [.34, .28], [.08, .24]], F.tusche); k.cut([[-.36, .2], [-.08, .2], [-.03, 1.1], [-.4, 1.1]], '#46536b'); k.cut([[.08, .2], [.36, .2], [.4, 1.1], [.03, 1.1]], '#46536b');
    k.kurve([[-.52, .95], [.52, .95], [.5, 1.8], [.62, 2.5], [.3, 2.8], [-.3, 2.8], [-.62, 2.5], [-.5, 1.8]], J); for (let x = -.4; x < .5; x += .2) k.line([[x, 1.05], [x * 1.05, 2.5]], J2, .018); for (let y = 1.15; y < 2.5; y += .22) k.line([[-.46, y], [.46, y]], J2, .018);
    k.cut([[-.2, 2.8], [.2, 2.8], [0, 1.75]], F.creme, { edge: .025 }); k.cut([[-.3, 2.72], [-.04, 2.58], [-.3, 2.44]], F.rot, { edge: .025 }); k.cut([[.3, 2.72], [.04, 2.58], [.3, 2.44]], F.rot, { edge: .025 }); k.dot(0, 2.58, .05, '#a3261a'); [1.55, 1.28].forEach(y => k.dot(.06, y, .045, F.tusche));
    k.rect(-.42, 1.95, .24, .2, J2, { edge: .02 }); [-.36, -.3, -.24].forEach((x, i) => k.line([[x, 2.1], [x, 2.3]], [F.rot, '#2b4a7d', '#4f8a4c'][i], .035));
  }), 0, 0, 0);
  f.arm('armL', -.54, 2.5, .16, .72, J, { w: .14 }); f.arm('armR', .54, 2.5, .22, .66, J, { w: .14 });
  const H = f.head; H.position.set(0, 2.72, .1);
  put(H, card(2, 1.9, k => { k.ell(-.47, .72, .12, .18, '#eab08a'); k.ell(.47, .72, .12, .18, '#eab08a'); k.kurve([[-.3, .06], [0, -.05], [.3, .06], [.44, .6], [.5, 1.2], [.28, 1.62], [-.28, 1.62], [-.5, 1.2], [-.44, .6]], '#f0bd95'); for (const s of [-1, 1]) k.kurve([[s * .4, .7], [s * .56, .8], [s * .6, 1.2], [s * .44, 1.24]], '#a06a34', { edge: .025 }); }), 0, 0, 0);
  f.straehne = put(H, card(1.3, .8, k => { for (const [a, b] of [[-.3, .42], [-.18, .55], [-.02, .62]]) k.line([[.3, .08], [a + .2, b], [a - .12, .2]], '#a06a34', .06); }, { cast: false }), 0, 1.45, .06);
  put(H, card(.5, .7, k => k.kurve([[-.09, .06], [.12, .06], [.14, .2], [.05, .58], [-.04, .58], [-.11, .2]], '#e09f78', { edge: .03 })), .02, .5, .16);
  f.auge(-.2, .98, .15, '#d79c72'); f.auge(.2, .98, .15, '#d79c72'); f.braue(-.21, 1.24, .28, '#8a5527', .08); f.braue(.21, 1.24, .28, '#8a5527', .08); f.muender(0, .22, .8, .09);
  f.liste = put(f.armL.userData.hand, card(1, 1.1, k => { k.rect(-.36, .06, .72, .92, J2, { edge: .03 }); k.rect(-.3, .1, .6, .78, F.creme, { edge: .015 }); for (let i = 0; i < 6; i++) { k.line([[-.12, .2 + i * .11], [.22, .2 + i * .11]], '#8a93a8', .02); k.line([[-.24, .22 + i * .11], [-.21, .18 + i * .11], [-.16, .27 + i * .11]], F.rot, .02); } k.rect(-.13, .9, .26, .1, F.gold, { edge: .02 }); }), 0, -.5, .06);
  // episode 4: a sieve for a helmet, and what comes through it
  f.sieb = gruppe(H, 0, 1.16, .2); put(f.sieb, nudelsieb(), 0, -.2, 0); f.sieb.visible = false; const W = '#9fdcf0', W2 = '#6fb6da';
  f.nass = gruppe(B, 0, 0, .34); f.nass.visible = false; put(f.nass, card(2.2, 4.8, k => { for (const [x, y, h] of [[-.4, 2, .6], [-.2, 1.2, .8], [.14, 1.6, .7], [.38, 1.1, .9], [.3, 2.2, .4], [-.36, 1, .4]]) k.kurve([[x - .035, y], [x + .035, y], [x + .02, y + h], [x - .02, y + h]], W, { edge: 0, shade: .1 }); for (const [x, y, h] of [[-.42, 3.1, .8], [-.22, 3.35, .5], [.24, 3.2, .7], [.45, 3, .95]]) k.kurve([[x - .045, y], [x + .045, y], [x + .02, y + h], [x - .02, y + h]], W2, { edge: 0, shade: .1 }); }, { cast: false }), 0, 0, 0);
  f.tropfen = Array.from({ length: 7 }, (_, i) => put(f.nass, tropfen(), -.75 + i * .25, 3, .06)); f.pfuetze = put(f.nass, card(2.6, .4, k => k.ell(0, .16, 1.1, .12, W2, { edge: 0 }), { cast: false }), 0, -.02, .1);
  f.extra = n => { if (!f.nass.visible) return; f.straehne.rotation.z = .5; f.tropfen.forEach((m, i) => { const p = (n * .075 + i * .37) % 1; m.position.y = (i % 2 ? 3.5 : 2.5) * (1 - p * p) - .1; }); };
  f.trocken = an => { f.nass.visible = !an; f.sieb.rotation.z = an ? 0 : -.3; f.sieb.position.x = an ? 0 : .06; f.straehne.rotation.z = 0; };
  f.setz({ armL: -.3, foreL: 1, armR: .25, foreR: -.2 }); return f;
}
/* ---------- the class: one card per child, hops while being counted ---------- */
export function klasse(parent) {
  const f = new Figur(parent, 'KLASSE', { x: -4.4, z: -.9, s: .95 }); f.headY = 0; f.kopfH = 3; f.kinder = [];
  const K = [[-1.5, -.5, '#2b4a7d', '#e0b489', '#2a1a22', 1], [-.75, -.5, '#c93524', '#8d5a3b', '#17161c', 0], [.05, -.5, '#4f8a4c', '#f5cba4', '#d99a1c', 2], [.8, -.5, '#7b2a5c', '#c98a5e', '#2a1a22', 1], [-1.1, 0, '#d9831c', '#f3c39c', '#a14a22', 2], [-.3, 0, '#2f7f86', '#a06a45', '#17161c', 1], [.48, 0, '#e98fae', '#f5cba4', '#7a3b1e', 0]];
  for (const [x, z, c, h, haar, art] of K) {
    const g = gruppe(f.body, x, 0, z); f.kinder.push(g); g.userData = { y: 0, v: 0, p: Math.random() * 9 };
    put(g, card(1.5, 3, k => {
      k.cut([[-.24, .08], [-.05, .08], [-.04, .7], [-.28, .7]], '#3a4560'); k.cut([[.05, .08], [.24, .08], [.28, .7], [.04, .7]], '#3a4560'); k.kurve([[-.42, .55], [.42, .55], [.38, 1.2], [.2, 1.42], [-.2, 1.42], [-.38, 1.2]], c); k.kurve([[-.52, .7], [-.36, .66], [-.3, 1.2], [-.4, 1.28]], c, { edge: .03 }); k.kurve([[.52, .7], [.36, .66], [.3, 1.2], [.4, 1.28]], c, { edge: .03 });
      if (art === 2) k.kurve([[-.5, 1.4], [.5, 1.4], [.5, 2.2], [0, 2.5], [-.5, 2.2]], haar); k.kurve([[-.3, 1.4], [0, 1.28], [.3, 1.4], [.4, 1.8], [.3, 2.2], [-.3, 2.2], [-.4, 1.8]], h);
      if (art === 1) k.cut([[-.4, 1.9], [-.42, 2.2], [-.25, 2.42], [-.12, 2.3], [0, 2.48], [.14, 2.3], [.28, 2.4], [.42, 2.15], [.4, 1.9], [.2, 2.08], [-.2, 2.08]], haar); else k.kurve([[-.42, 1.82], [-.4, 2.25], [0, 2.45], [.4, 2.25], [.42, 1.82], [.2, 2.08], [-.2, 2.08]], haar);
      k.dot(-.13, 1.82, .05, F.tusche); k.dot(.15, 1.82, .05, F.tusche); if (art) k.line([[-.09, 1.58], [.02, 1.54], [.12, 1.6]], '#6b2a22', .03); else k.dot(.01, 1.57, .045, '#6b2a22', .06);
    }), 0, 0, 0);
  }
  f.extra = n => f.kinder.forEach(g => { const u = g.userData; u.y += (0 - u.y) * .45; if (u.v) { u.y = .32; u.v = 0; } g.position.y = u.y; g.rotation.z = Math.sin(n * .11 + u.p) * .02; });
  f.huepf = i => { f.kinder[i % f.kinder.length].userData.v = 1; }; return f;
}

/* ---------- episode 4: the hero's mother. She raises one eyebrow, that is enough ---------- */
export function mutter(parent) {
  const f = new Figur(parent, 'MUTTER', { x: -1, z: .5, s: .94 }); f.headY = 2.36; f.kopfH = 4.1; f.scheitel = 4.15; const B = f.body, J = '#e08a1e', J2 = '#b5650f', haar = F.haar;
  put(B, card(2.4, 2.8, k => {
    k.cut([[-.36, .2], [-.05, .2], [-.03, 1.2], [-.42, 1.2]], '#2b3f6b'); k.cut([[.05, .2], [.36, .2], [.42, 1.2], [.03, 1.2]], '#2b3f6b'); k.kurve([[-.52, .04], [-.04, .04], [-.05, .34], [-.36, .36]], '#7d3f24'); k.kurve([[.04, .04], [.52, .04], [.36, .36], [.05, .34]], '#7d3f24');
    k.kurve([[-.4, .95], [.4, .95], [.36, 2.2], [.18, 2.46], [-.18, 2.46], [-.36, 2.2]], F.creme); for (let y = 1.12; y < 2.3; y += .17) k.line([[-.34, y], [.34, y]], '#2f7f86', .055);
    for (const s of [-1, 1]) { k.kurve([[s * .72, .5], [s * .16, .46], [s * .14, 1.4], [s * .13, 2.5], [s * .4, 2.46], [s * .66, 2.2], [s * .58, 1.4]], J); k.line([[s * .2, .56], [s * .19, 2.36]], J2, .05); k.rect(s * .43 - .17, .78, .34, .32, '#cc7716', { edge: .025 }); for (let i = 0; i < 6; i++) k.line([[s * (.27 + i * .075), .52], [s * (.27 + i * .072), .64]], J2, .02); } [1.9, 1.55, 1.2].forEach(y => k.dot(.21, y, .045, F.creme));
  }), 0, 0, 0);
  // the strap runs across, the bag holds everything
  f.tasche = [put(B, card(2.4, 2.9, k => { k.line([[.4, 2.42], [-.62, 1.12]], '#174a4e', .13); k.line([[.4, 2.42], [-.62, 1.12]], '#2f7f86', .08); }), 0, 0, .06), put(B, card(1.6, 1.4, k => { k.kurve([[-.5, .06], [.5, .06], [.56, .5], [.48, .96], [-.48, .96], [-.56, .5]], '#2f7f86'); k.kurve([[-.52, .5], [0, .36], [.52, .5], [.5, 1], [-.5, 1]], '#276d74', { edge: .03 }); k.ell(0, .5, .09, .09, F.gold, { n: 8, edge: .02 }); k.kurve([[.12, .94], [.36, .92], [.4, 1.16], [.2, 1.22]], F.creme, { edge: .02 }); }), -.72, .42, .3)];
  f.arm('armL', -.56, 2.2, .12, .56, J, { w: .16 }); f.arm('armR', .56, 2.2, .24, .56, J, { w: .16 });
  const H = f.head; H.position.set(0, 2.36, .1);
  put(H, card(2.2, 2.1, k => { k.kurve([[-.62, .02], [-.2, .1], [.2, .1], [.62, .02], [.82, .5], [.78, 1.1], [.5, 1.6], [0, 1.72], [-.5, 1.6], [-.78, 1.1], [-.82, .5]], haar); k.line([[-.66, .3], [-.68, 1]], '#4a3040', .03); k.line([[.66, .3], [.68, 1]], '#4a3040', .03); }), 0, 0, -.06);
  put(H, card(1.8, 1.7, k => { k.kurve([[-.4, .16], [0, -.05], [.4, .16], [.54, .72], [.44, 1.26], [0, 1.4], [-.44, 1.26], [-.54, .72]], F.haut); k.dot(-.32, .42, .1, 'rgba(224,64,43,.24)'); k.dot(.32, .42, .1, 'rgba(224,64,43,.24)'); [[-.38, .52], [-.28, .55], [-.33, .47], [.38, .52], [.28, .55], [.33, .47]].forEach(q => k.dot(q[0], q[1], .013, '#9a5a35')); }), 0, 0, 0);
  // the same unruly hair as her child, only combed
  put(H, card(2, 1.4, k => k.cut([[-.58, .02], [-.68, .5], [-.5, .92], [-.36, 1.04], [-.28, 1.26], [-.08, 1.08], [.12, 1.3], [.2, 1.08], [.5, .94], [.68, .5], [.6, .04], [.5, .42], [.28, .6], [.02, .42], [-.2, .62], [-.42, .44]], haar)), 0, .55, .05);
  put(H, card(.4, .4, k => k.kurve([[-.09, .05], [.09, .05], [.11, .15], [0, .28], [-.11, .15]], F.haut2, { edge: .022 })), 0, .45, .13);
  f.auge(-.22, .77, .17, '#c9743f'); f.auge(.22, .77, .17, '#c9743f'); f.braue(-.235, 1.05, .28, haar, .075); f.braue(.235, 1.05, .28, haar, .075); f.muender(0, .26, .8, .09);
  for (const s of [-1, 1]) put(H, card(.3, .4, k => { k.ell(0, .15, .075, .1, F.rot, { n: 8, edge: .02 }); }), s * .56, .3, .1);
  const hand = f.armR.userData.hand; f.eimer = gruppe(hand, 0, .05, .1); put(f.eimer, eimer(), 0, -.86, 0); f.eimer.visible = false;
  f.handy = put(hand, card(.7, 1, k => { k.kurve([[-.2, .06], [.2, .06], [.22, .5], [.2, .88], [-.2, .88], [-.22, .5]], F.tusche, { edge: .03 }); k.rect(-.15, .18, .3, .58, '#8ff7d8', { edge: 0, shade: .1 }); for (let i = 0; i < 4; i++) k.flat(-.1, .26 + i * .12, .2 - (i % 2) * .07, .05, '#174a4e'); }, { glow: '#8ff7d8', glowI: .25 }), 0, -.3, .08); f.handy.visible = false;
  f.extra = () => { const P = f.P, hoch = Math.max(0, Math.abs(P.browA) * .3 + P.browY), [a, b] = f.brows; a.rotation.z = P.browA * .22; b.rotation.z = -P.browA * .22 - hoch * .6; a.position.y = a.userData.y + hoch * .1; b.position.y = b.userData.y + hoch * 1.1; haenge(f.eimer, f); f.handy.rotation.z = -(P.armR + P.foreR); if (f.kipp) f.eimer.rotation.z = f.kipp; };
  f.setz({ armL: -.38, foreL: .5, armR: .2, foreR: -.1 }); return f;
}
/* ---------- episode 4: the parents, one card each. art: warten (with buckets), froh (with sausages), hund (three grandmothers, a cake and a dachshund) ---------- */
export function eltern(parent) {
  const f = new Figur(parent, 'ELTERN', { x: -5, z: -1, s: .95 }); f.headY = 0; f.kopfH = 4; f.kinder = []; const T = F.tusche;
  // x, z, height of the shoulders, coat, skin, hair, kind of hair, bucket, extra
  const L = [[-1.65, -.5, 2.5, '#2b4a7d', '#e0b489', '#5a3a22', 'kurz', F.rot, 'bart'], [-.62, -.5, 2.72, '#4f8a4c', '#8d5a3b', T, 'kurz', '#d99a1c', 'brille'], [.42, -.5, 2.36, '#7b2a5c', '#f5cba4', '#c9682a', 'lang', '#7f95a3', ''], [-1.18, 0, 2.02, '#c93524', '#c98a5e', T, 'dutt', '#2f7f86', 'kette'], [-.12, 0, 2.14, '#5c6a75', '#f3c39c', '#e6e6dc', 'glatze', '#4f8a4c', 'schlips'], [.92, 0, 1.94, '#e98fae', '#f0bd95', '#d99a1c', 'lang', '#c93524', 'brille'],
    [-1.3, 0, 1.72, '#7b2a5c', '#f0c4a4', '#d8dbe6', 'dutt', '', 'oma'], [-.1, -.4, 1.86, '#2f7f86', '#d9a07a', '#eceef6', 'dutt', '', 'oma'], [1.05, 0, 1.66, '#c93524', '#f3c39c', '#c7b6dd', 'dutt', '', 'oma']];
  const Q = '#b5502a';
  L.forEach(([x, z, S, c, h, haar, art, ez, extra], i) => {
    const g = gruppe(f.body, x, 0, z), oma = i > 5, K = S + .02; f.kinder.push(g); g.userData = { x, y: 0, v: 0, p: i * 1.7, oma };
    put(g, card(1.9, S + 1.7, k => {
      if (oma || art === 'lang') { k.cut([[-.2, .1], [-.07, .1], [-.07, .9], [-.22, .9]], h, { edge: .03 }); k.cut([[.07, .1], [.2, .1], [.22, .9], [.07, .9]], h, { edge: .03 }); } else { k.cut([[-.28, .12], [-.05, .12], [-.03, 1.2], [-.34, 1.2]], '#3a4560'); k.cut([[.05, .12], [.28, .12], [.34, 1.2], [.03, 1.2]], '#3a4560'); }
      k.kurve([[-.4, .03], [-.04, .03], [-.06, .2], [-.26, .22]], T); k.kurve([[.04, .03], [.4, .03], [.26, .22], [.06, .2]], T);
      const u = oma ? .5 : art === 'lang' ? .62 : 1; k.kurve([[-.5, u], [.5, u], [.46, (u + S) / 2], [.52, S - .3], [.2, S], [-.2, S], [-.52, S - .3], [-.46, (u + S) / 2]], c); k.line([[0, u + .1], [0, S - .3]], 'rgba(0,0,0,.25)', .025); for (let y = u + .3; y < S - .3; y += .34) k.dot(.08, y, .035, F.creme);
      k.kurve([[-.62, S - 1.05], [-.44, S - 1.1], [-.38, S - .35], [-.5, S - .2]], c, { edge: .03 }); k.ell(-.53, S - 1.1, .11, .11, h, { n: 9, edge: .02 });
      if (extra === 'schlips') { k.cut([[-.16, S], [.16, S], [0, S - .4]], F.creme, { edge: .02 }); k.cut([[-.05, S - .08], [.05, S - .08], [.09, S - .75], [0, S - .88], [-.09, S - .75]], F.rot, { edge: .02 }); } if (extra === 'kette') for (const q of [-.2, -.1, 0, .1, .2]) k.dot(q, S - .2 + q * q * 2.4, .045, F.gelb);
      if (art === 'lang') k.kurve([[-.54, K - .34], [.54, K - .34], [.58, K + .6], [0, K + 1.12], [-.58, K + .6]], haar); if (art === 'dutt') { k.ell(0, K + 1.14, .23, .21, haar, { n: 11 }); k.kurve([[-.48, K + .2], [.48, K + .2], [.46, K + .9], [0, K + 1.08], [-.46, K + .9]], haar); }
      k.ell(-.42, K + .42, .08, .12, h, { n: 9, edge: .025 }); k.ell(.42, K + .42, .08, .12, h, { n: 9, edge: .025 }); k.kurve([[-.3, K], [0, K - .1], [.3, K], [.43, K + .45], [.32, K + .9], [-.32, K + .9], [-.43, K + .45]], h);
      if (art === 'kurz') k.cut([[-.45, K + .5], [-.46, K + .86], [-.25, K + 1.08], [.05, K + 1.02], [.3, K + 1.08], [.46, K + .84], [.45, K + .5], [.32, K + .72], [-.3, K + .74]], haar); else if (art === 'glatze') { for (const s of [-1, 1]) k.kurve([[s * .36, K + .4], [s * .5, K + .45], [s * .5, K + .78], [s * .38, K + .76]], haar, { edge: .025 }); } else k.kurve([[-.46, K + .5], [-.42, K + .92], [0, K + 1.06], [.42, K + .92], [.46, K + .5], [.22, K + .76], [-.2, K + .74]], haar);
      for (const s of [-1, 1]) { k.dot(s * .16, K + .5, .1, '#fffaf0', .115); k.line([[s * .08, K + .7], [s * .25, K + .7]], haar === '#e6e6dc' ? '#8a93a0' : oma ? '#9aa0ab' : haar, .035); } k.kurve([[-.05, K + .3], [.06, K + .3], [.06, K + .4], [0, K + .46], [-.05, K + .4]], 'rgba(150,70,40,.55)', { edge: 0 });
      if (extra === 'bart') k.kurve([[-.36, K + .3], [-.2, K - .12], [.2, K - .12], [.36, K + .3], [.18, K + .26], [0, K + .3], [-.18, K + .26]], haar, { edge: .02 }); k.kurve([[-.15, K + .2], [0, K + .1], [.15, K + .2], [0, K + .18]], '#6b2a22', { edge: 0 });
      if (extra === 'brille' || oma) { k.g.strokeStyle = oma ? F.rot : T; k.g.lineWidth = .04; for (const s of [-.16, .16]) { k.g.beginPath(); k.g.arc(s, K + .5, .145, 0, 7); k.g.stroke(); } }
    }), 0, 0, 0);
    g.userData.blick = put(g, card(.6, .2, k => { k.dot(-.16, .1, .05, T); k.dot(.16, .1, .05, T); }, { cast: false }), 0, K + .4, .03);
    const arm = (...a) => { const m = card(...a); return put(g, m, .5, 0, .08); };
    if (i < 6) {
      g.userData.eimer = arm(1.3, S + .2, k => { k.kurve([[-.12, S - 1.1], [.1, S - 1.1], [.08, S - .4], [-.12, S - .2], [-.16, S - .5]], c, { edge: .03 }); eimerBild(k, .02, S - 1.92, ez); k.ell(0, S - 1.1, .12, .11, h, { n: 9, edge: .02 }); });
      g.userData.wurst = put(g, card(1.7, S + .6, k => { k.kurve([[.5, S - .25], [.62, S - .72], [.42, S - 1.02], [.06, S - .86], [.02, S - .68], [.32, S - .7], [.34, S - .3]], c, { edge: .03 }); k.line([[-.02, S - .78], [-.12, S - .42]], '#8a93a0', .045); k.g.save(); k.g.translate(-.12, S - .4); k.g.rotate(.12 + (i % 3) * .16); k.kurve([[-.32, -.06], [-.1, -.1], [.12, -.1], [.32, -.03], [.32, .09], [.1, .05], [-.1, .05], [-.32, .1]], Q, { edge: .025 }); [-.14, 0, .14].forEach(q => k.line([[q - .02, -.05], [q + .02, .03]], '#7a2f14', .025)); k.g.restore(); k.ell(0, S - .78, .11, .11, h, { n: 9, edge: .02 }); }), 0, 0, .08);
    } else if (i === 7) put(g, card(2, 2.2, k => { k.kurve([[-.42, S - .86], [.42, S - .86], [.3, S - .7], [-.3, S - .7]], '#e9edf0', { edge: .02 }); k.kurve([[-.34, S - .72], [.34, S - .72], [.34, S - .4], [-.34, S - .4]], '#a9622a'); k.kurve([[-.38, S - .48], [.38, S - .48], [.36, S - .32], [.1, S - .28], [-.14, S - .3], [-.36, S - .32]], F.creme, { edge: .02 }); [-.2, 0, .2].forEach(q => k.dot(q, S - .24, .06, F.rot)); for (const s of [-1, 1]) k.ell(s * .42, S - .78, .1, .1, h, { n: 9, edge: .02 }); }), 0, 0, .1);
    else arm(1, S, k => { k.kurve([[-.12, S - 1], [.08, S - 1], [.06, S - .3], [-.12, S - .2]], c, { edge: .03 }); k.g.strokeStyle = '#6b3a22'; k.g.lineWidth = .04; k.g.beginPath(); k.g.arc(0, S - 1.14, .16, 0, 3.15); k.g.stroke(); k.kurve([[-.24, S - 1.5], [.24, S - 1.5], [.28, S - 1.14], [-.28, S - 1.14]], i === 6 ? F.gelb : '#2b4a7d', { edge: .03 }); k.ell(0, S - 1, .1, .1, h, { n: 9, edge: .02 }); });
  });
  // the dachshund: comes with the grandmothers and stays
  const d = f.dackel = gruppe(f.body, .55, 0, .45); d.userData = { x: .55, y: 0, v: 0, p: 2 }; const D = '#8a4a26', D2 = '#5f2f16';
  put(d, card(2.4, 1.3, k => { for (const x of [-.62, -.44, .32, .5]) k.rect(x - .06, .04, .13, .28, D2, { edge: .02 }); k.kurve([[-.74, .22], [.6, .22], [.7, .5], [.5, .66], [-.6, .62], [-.8, .5]], D); k.kurve([[-.74, .5], [-1, .84], [-.94, .9], [-.62, .6]], D, { edge: .025 }); k.kurve([[.42, .5], [.62, .5], [1.04, .62], [1.06, .76], [.8, .98], [.52, .98], [.42, .8]], D); k.kurve([[.46, .92], [.62, .92], [.64, .5], [.5, .4], [.38, .56]], D2, { edge: .025 }); k.dot(1.04, .73, .055, T); k.dot(.78, .82, .035, T); k.line([[.8, .6], [.96, .6]], D2, .02); k.rect(.36, .5, .1, .24, F.rot, { edge: .02 }); }), 0, 0, 0);
  f.art = ''; f.satz = art => { f.art = art; const hund = art === 'hund'; f.kinder.forEach(g => { const u = g.userData; g.visible = u.oma === hund; if (u.eimer) { u.eimer.visible = art === 'warten' || art === 'eimer'; u.wurst.visible = art === 'froh'; } }); d.visible = art !== 'eimer'; }; f.satz('warten');
  f.rennt = false; f.klatscht = 0; // both are switched by the commands of the script
  f.extra = n => { [...f.kinder, d].forEach((g, i) => { const u = g.userData; u.y *= .5; if (u.v) { u.y = .32; u.v = 0; } let y = u.y, r = Math.sin(n * .11 + u.p) * .02; if (f.rennt) { y = Math.abs(Math.sin(n * .9 + u.p)) * .24; r = -.1 + Math.sin(n * .9 + u.p) * .09; } else if (f.klatscht > 0) { y = Math.abs(Math.sin(n * .8 + u.p)) * .28; r = Math.sin(n * .8 + u.p) * .07; } else if (f.art === 'froh') { y = Math.max(0, Math.sin(n * .42 + u.p)) * .07; r = Math.sin(n * .21 + u.p) * .045; } g.position.y = y; g.rotation.z = r; g.position.x = u.x * (f.rennt ? 1.45 : 1); if (u.blick) { u.blick.position.x = f.P.lookX * .045; u.blick.position.y = u.blickY ??= u.blick.position.y; } }); if (f.klatscht > 0) f.klatscht--; };
  f.huepf = i => { f.kinder[i % f.kinder.length].userData.v = 1; }; return f;
}
