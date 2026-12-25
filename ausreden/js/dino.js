// Episode 5: the dinosaur in person. The same skeleton that stands in the hall, taken apart: it walks, types, speaks three times.
import { card, put, gruppe, F } from './papier.js';
import { Figur, LAUNE, nase, tropfen } from './figuren.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const K = F.knochen, K2 = '#cfbc92', RISS = '#bfa976', O = { edge: .045 }, DUNKEL = '#241a22', W = '#8fd0ea', W2 = '#dff6ff';
/* puts a card so that its point (px, py) lies on the pivot */
const teil = (p, w, h, draw, px, py, z = 0, o) => put(p, card(w, h, draw, o), -px, -py, z);
const HUEFTE = 2.08, OBEN = 1, UNTEN = .96, FERSE = .27, SCHRITT = 1.5; // hip height, thigh, shin, ankle above the ground, length of a full cycle (two steps)
const KIEFER = { zu: 0, a: .46, e: .24, o: .34, f: .13 };
/* Poses: values next to the ones every character has. hals, hals2: neck (minus: forward and down), kopf: head (minus: looks down), tief: knees bent, armR and foreR: the arm in front */
export const HALTUNG = {
  ruhe: { hals: 0, hals2: 0, kopf: 0, tief: 0, armR: .55, foreR: 1.15, armL: .35, foreL: 1.2 },
  sockel: { hals: .02, hals2: .02, kopf: .02, tief: 0, armR: .3, foreR: 1, armL: .2, foreL: 1 }, // how it has stood for a hundred years
  taste: { hals: -.04, hals2: -.2, kopf: -.5, tief: 0, armR: .62, foreR: 1.05 }, // looks for a key
  hoch: { hals: .08, hals2: .1, kopf: .12, tief: 0 }, // head up, thinks
  schild: { hals: -.88, hals2: -.52, kopf: -.1, tief: .3, armR: 1.35, foreR: .25 }, // bends down to its sign
  liest: { hals: -.35, hals2: -.25, kopf: -.45, tief: 0, armR: .7, foreR: 1.4 },
  tuer: { hals: -.86, hals2: .12, kopf: -.02, tief: .42, armR: 1.05, foreR: .8, armL: .9, foreL: .8 } // stuck in the door, neck stretched out
};

/* the duck sits down: seen from the side, one foot hangs over the edge */
const ENTE = '#3f7d4a';
export const sitzente = () => card(1.9, 1.6, k => {
  k.kurve([[-.78, .62], [-.62, .2], [.2, .12], [.55, .38], [.42, .72], [-.2, .78], [-.62, .9]], F.creme); k.kurve([[-.5, .62], [-.36, .3], [.12, .3], [.24, .52], [-.1, .66]], '#cfd6da', { edge: .03 });
  k.kurve([[.2, .48], [.48, .44], [.64, .8], [.64, 1.12], [.38, 1.24], [.22, .98]], ENTE); k.kurve([[.58, .88], [.92, .82], [.93, .93], [.62, 1.03]], '#f08a24'); k.dot(.46, 1.05, .05, '#fff'); k.dot(.475, 1.05, .03, F.tusche);
  k.rect(.18, .54, .36, .09, F.rot, { edge: .015 }); k.cut([[.2, .56], [.08, .3], [.22, .26], [.3, .56]], F.rot, { edge: .015 });
});

/* the skull with its jaw: also looks round corners without the rest */
function baueKopf(f) {
  const H = f.head;
  // the jaw hangs behind the skull; its joint sits below the eye
  f.kiefer = gruppe(H, -.3, -.06, -.03);
  teil(f.kiefer, 2.6, 1, k => {
    k.kurve([[-.95, .44], [-.7, .3], [-.2, .2], [.62, .16], [.86, .3], [.78, .5], [.2, .45], [-.3, .52], [-.72, .66]], K, O); k.line([[-.5, .38], [.1, .3], [.55, .3]], RISS, .022);
    for (let i = 0; i < 5; i++) k.cut([[-.02 + i * .15, .42], [.08 + i * .15, .42], [.03 + i * .15, .55]], F.creme, { edge: .014 });
  }, -.78, .52);
  teil(H, 2.6, 1.7, k => {
    k.kurve([[-.72, .52], [-.34, .4], [.2, .44], [.72, .4], [1.16, .42], [1.24, .7], [.8, .96], [.42, 1.2], [.1, 1.46], [-.38, 1.44], [-.72, 1.1], [-.78, .74]], K, O);
    for (let i = 0; i < 6; i++) k.cut([[.2 + i * .145, .47], [.31 + i * .145, .47], [.255 + i * .145, .31 + (i % 2) * .03]], F.creme, { edge: .015 });
    k.kurve([[-.08, .84], [.02, .7], [.3, .72], [.36, .94], [.24, 1.16], [.02, 1.14]], DUNKEL, { edge: 0, shade: 0 }); // eye socket
    k.kurve([[-.5, .7], [-.34, .66], [-.3, .84], [-.44, .96], [-.54, .86]], '#8a7650', { edge: 0 }); k.kurve([[.55, .72], [.7, .68], [.74, .78], [.62, .86]], '#a18c60', { edge: 0 }); // temple, cheek
    k.line([[-.3, .52], [-.44, .56], [-.52, .66]], RISS, .03); // the corner of the mouth goes up: it cannot help smiling
    k.line([[-.36, 1.34], [-.3, 1.2], [-.38, 1.1]], RISS, .02); k.line([[.5, 1.04], [.44, .96]], RISS, .02);
  }, 0, .5);
  f.auge(.15, .42, .19, '#dcc894', F.gelb); const w = f.eyes[0].g.children[0].material; w.emissive.set(F.gelb); w.emissiveMap = w.map; w.emissiveIntensity = .55;
  f.braue(.14, .74, .44, K, .1); f.brows[0].position.z = .1;
  f.nase = put(H, nase(), 1.05, .06, .09); f.nase.scale.setScalar(1.3);
  f.ente = gruppe(H, -.14, .84, .02); put(f.ente, sitzente(), 0, -.1, -.02).scale.setScalar(.86); f.zeh = gruppe(f.ente, .1, .12, .17); teil(f.zeh, .6, .7, k => { k.line([[0, .64], [.02, .3]], '#d9701c', .06); k.kurve([[-.02, .42], [.07, .42], [.26, .08], [.09, .14], [-.02, .03], [-.1, .14], [-.26, .1]], '#f08a24', { edge: .025 }); }, 0, .62); f.ente.visible = false;
}
const wirbel = (k, y0, y1, n, r) => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + .5) / n; k.kurve([[-r - .1, y + .1], [-r - .24, y + .16], [-r - .2, y - .02], [-r, y - .06]], K, { edge: .025 }); k.ell(0, y, r, (y1 - y0) / n * .56, K, { n: 10, edge: .035 }); k.dot(r * .2, y, r * .3, 'rgba(120,95,50,.28)', r * .2); } };

export class Dino extends Figur {
  constructor(parent, name, o) {
    super(parent, name, o); Object.assign(this.P, HALTUNG.ruhe, { stauch: 0 }); Object.assign(this.Z, this.P); this.nurKopf = o.nurKopf; this.richtung = 1; this.kopfRum = 1; this.tempo = 1; this.headY = 3; this.scheitel = 4.4; this.kopfH = 3.6; this.atem = 0;
    this.phase2 = 0; this.fuss = [{ x: 0, y: 0, an: true }, { x: 0, y: 0, an: true }]; this.spaet = []; this.klirr = 0; this.haltung = 'ruhe'; this.haengt = 0; const B = this.body;
    const L1 = this.L1 = o.nurKopf ? 2.5 : .74, L2 = this.L2 = o.nurKopf ? .9 : .7;
    const R = this.rumpf = gruppe(B, 0, HUEFTE, 0);
    if (!o.nurKopf) this.baueRumpf(R);
    this.hals = gruppe(R, .6, .3, .02); teil(this.hals, 1.2, L1 + .5, k => { k.kurve([[-.15, .06], [.17, .06], [.13, L1 + .3], [-.11, L1 + .3]], K2, { edge: .035 }); wirbel(k, .1, L1 + .25, Math.round(L1 / .25), .165); }, 0, .2);
    this.hals2 = gruppe(this.hals, 0, L1, .01); teil(this.hals2, 1.1, L2 + .5, k => { k.kurve([[-.13, .06], [.14, .06], [.1, L2 + .3], [-.1, L2 + .3]], K2, { edge: .035 }); wirbel(k, .1, L2 + .25, Math.round(L2 / .24), .145); }, 0, .2);
    this.hals2.add(this.head); this.head.position.set(0, L2, .05); baueKopf(this); this.sagMund('zu');
    this.winkel = o.nurKopf ? [-1.72, .32] : [-.66, .06]; this.stelle(0);
  }
  baueRumpf(R) {
    const rippen = (c, z, o) => teil(R, 3, 1.7, k => { for (let i = 0; i < 6; i++) { const x = -1.02 + i * .3, u = .32 + Math.abs(i - 2.7) * .1; k.kurve([[x - .05, 1.42], [x + .1, 1.44], [x + .3, 1.02], [x + .25, u + .2], [x - .02, u - .06], [x - .07, u + .06], [x + .13, u + .28], [x + .15, .98]], c, o); } }, 0, 1.3, z); // y 1.3 is the spine
    rippen(K2, -.3, { edge: .035, shade: .35 });
    // the far arm, the far leg
    this.glieder = {}; for (const [n, z, c] of [['L', -.24, K2], ['R', .36, K]]) {
      const A = gruppe(R, .66, -.06, z); teil(A, .5, .7, k => k.kurve([[-.09, .08], [.08, .08], [.13, .6], [-.13, .6]], c, { edge: .035 }), 0, .52); const E = gruppe(A, 0, -.4, .02);
      teil(E, .8, .75, k => { k.kurve([[-.07, .22], [.07, .22], [.1, .66], [-.1, .66]], c, { edge: .035 }); for (const s of [-1, 1]) k.kurve([[s * .02, .3], [s * .13, .26], [s * .17, .04], [s * .07, .1]], c, { edge: .03 }); }, 0, .6); const V = gruppe(E, 0, -.44, .03); this.glieder[n] = { A, E, V };
    }
    // spine, hip, shoulder
    teil(R, 3.4, 1.2, k => { k.kurve([[-1.5, .5], [-1.3, .3], [-.3, .42], [.5, .34], [.86, .5], [.84, .74], [.2, .74], [-.6, .78], [-1.36, .74]], K, O); for (let i = 0; i < 7; i++) k.kurve([[-1.16 + i * .28, .66], [-1.02 + i * .28, .66], [-1.1 + i * .28, .94], [-1.24 + i * .28, .92]], K, { edge: .025 }); for (let i = 0; i < 6; i++) k.line([[-.98 + i * .28, .46], [-1 + i * .28, .64]], RISS, .02); }, 0, .56, 0);
    this.nah = rippen(K, .3, O);
    this.beine = [[-.98, .16, K, O], [.12, -.16, K2, { edge: .035, shade: .3 }]].map(([x, z, c, q]) => {
      const A = gruppe(this.body, x, HUEFTE, z); teil(A, .9, 1.5, k => { k.kurve([[-.13, .14], [.12, .12], [.25, .9], [.26, 1.34], [-.02, 1.44], [-.27, 1.3], [-.2, .8]], c, q); k.line([[-.03, .4], [.06, .95]], RISS, .022); k.dot(0, 1.22, .07, 'rgba(120,95,50,.3)'); }, 0, 1.2, 0);
      const U = gruppe(A, 0, -OBEN, .02); teil(U, .7, 1.4, k => { k.kurve([[-.1, .1], [.09, .1], [.1, .7], [.19, 1.18], [0, 1.28], [-.18, 1.16], [-.11, .7]], c, q); k.line([[.02, .35], [.02, .8]], RISS, .02); }, 0, 1.12);
      const V = gruppe(U, 0, -UNTEN, .02); teil(V, 1.2, .7, k => { for (const [a, b] of [[.12, .5], [.02, .38], [-.12, .2]]) k.kurve([[a - .1, .04], [a + b * .6, .04], [a + b * .75, .12], [a + .06, .3], [a - .12, .3]], c, { ...q, edge: .032 }); k.kurve([[-.26, .08], [-.12, .05], [.16, .28], [.12, .46], [-.14, .46]], c, q); }, 0, FERSE + .03, .02); return { x, A, U, V };
    });
    // the tail, three pieces that follow one another
    let g = gruppe(R, -1.22, .02, -.02); this.schwanz = [[.82, .42, .3], [.74, .3, .2], [.8, .2, .07]].map(([L, a, b], i) => { if (i) g = gruppe(g, -[.82, .74][i - 1], 0, -.01); const q = L / 2; teil(g, L + .5, 1, k => { k.kurve([[q + .14, .4 - a * .62], [0, .4 - (a + b) * .3], [-q - .1, .4 - b * .62], [-q - .14, .4 + b * .5], [0, .4 + (a + b) * .28], [q + .14, .4 + a * .62]], K, O); for (let j = 0; j < 3; j++) { const x = q - .1 - j * L / 3, h = .5 + a * .6 - j * .02; k.kurve([[x - .1, .42], [x + .05, .42], [x, h], [x - .13, h]], K, { edge: .025 }); k.line([[x - .14, .4 - a * .25], [x - .13, .4 + a * .22]], RISS, .02); } }, q, .4); return { g, w: 0, v: 0, ruhe: [-.1, -.13, -.16][i] }; });
    // a keyboard on a string, hardly bigger than its claw
    const T = this.brett = gruppe(R, .9, .6, .3); put(T, card(1, 1.5, k => { for (const s of [-1, 1]) k.line([[s * .03, 1.42], [s * .27, .3]], '#7d3f24', .03); k.cut([[-.36, .06], [.36, .06], [.32, .38], [-.32, .38]], '#e9e2cf', { edge: .035 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) k.flat(-.26 + i * .088, .12 + j * .08, .066, .05, i === 5 && j === 2 ? F.rot : '#5c6a75'); }), 0, -1.42, 0); this.brettW = 0;
    this.hinten = put(R, card(1.3, .9, k => { k.line([[-.5, .28], [.2, .42], [.6, .3]], '#7d3f24', .03); k.cut([[-.46, .16], [.24, .22], [.22, .5], [-.46, .46]], '#e9e2cf', { edge: .035 }); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) k.flat(-.38 + i * .092, .25 + j * .1 + i * .006, .07, .055, '#5c6a75'); }), -.5, .22, .06); this.hinten.visible = false;
    // luggage for a very long weekend
    this.koffer = gruppe(this.glieder.R.V, 0, -.06, .03); put(this.koffer, card(.9, .8, k => { k.g.strokeStyle = '#5a3420'; k.g.lineWidth = .045; k.g.beginPath(); k.g.arc(0, .56, .1, 0, Math.PI); k.g.stroke(); k.kurve([[-.38, .06], [.38, .06], [.4, .3], [.36, .58], [-.36, .58], [-.4, .3]], '#a4552f'); for (const s of [-1, 1]) k.rect(s * .22 - .03, .09, .06, .46, '#6b3420', { edge: .012 }); k.cut([[-.12, .2], [.1, .17], [.12, .34], [-.1, .37]], F.gelb, { edge: .014 }); k.ell(.02, .27, .05, .05, F.rot, { n: 8, edge: 0 }); }), 0, -.68, 0); this.koffer.visible = false;
    // wet: highlights on the bones, drops, a puddle
    const N = this.nasses = gruppe(R, 0, 0, .4); put(N, card(4.6, 2.4, k => { for (const p of [[[-1.2, 1.44], [-.4, 1.5], [.4, 1.44]], [[-.98, 1.2], [-.9, .6]], [[.2, .9], [.14, .4]]]) { k.line(p, W2, .08); k.line(p.map(q => [q[0] + .04, q[1] - .1]), W, .05); } for (const [x, y, h] of [[-1.7, 1, .34], [-.7, .32, .4], [.05, .2, .4], [.5, .6, .5], [-2, 1.05, .3]]) k.kurve([[x - .045, y], [x + .045, y], [x + .02, y + h], [x - .02, y + h]], W, { edge: .015 }); }, { cast: false }), 0, -1.3, 0);
    this.nassK = put(this.head, card(2.4, 1.7, k => { k.line([[-.4, 1.3], [.05, 1.36], [.4, 1.12]], W2, .08); for (const [x, y, h] of [[-.42, .1, .4], [.9, .06, .4], [.5, .1, .26]]) k.kurve([[x - .045, y], [x + .045, y], [x + .02, y + h], [x - .02, y + h]], W, { edge: .015 }); }, { cast: false }), 0, -.5, .12);
    this.tropf = [[-2, 1], [-.9, .3], [-.2, .2], [.6, .6], [1.6, 1.4], [2.2, 1.5]].map(([x, y], i) => { const m = put(N, tropfen(1.25), x, y, .06); m.userData = { y, i }; return m; });
    this.pfuetze = put(this.body, card(4.4, 2, k => { k.kurve([[-1.9, .7], [-1.1, .2], [.4, .28], [1.5, .3], [2, .9], [1.7, 1.5], [.4, 1.75], [-1.2, 1.6], [-2.05, 1.3]], '#6fb6da', { edge: .04 }); k.kurve([[-1.3, 1.1], [-.2, .95], [.9, 1.15], [-.2, 1.32]], '#b9e4f4', { edge: 0 }); }, { px: 90, cast: false }), -.2, .02, .75); this.pfuetze.rotation.x = -Math.PI / 2; this.nass(false);
  }
  /* everything it may have picked up on the way is gone: called by every entrance */
  frisch() { this.stell('ruhe', true); this.sofort({ stauch: 0, lean: 0, sq: 0, tilt: 0, nod: 0 }); this.dreh(1); this.kopfRum = 1; this.tempo = 1; this.starr = this.gehtNicht = this.gestellt = false; this.haengt = 0; this.spaet = []; this.ente.visible = false; this.sagMund('zu'); this.fuss.forEach(q => { q.x = q.y = 0; q.an = true; }); this.phase2 = 0; if (!this.nurKopf) { this.nass(false); this.koffer.visible = false; this.vorn(true); this.schwanz.forEach(s => { s.w = s.v = 0; }); } this.stelle(0); }
  dreh(r) { this.richtung = r; } // 1: looks to the right, -1: to the left
  zurueckblick(an) { this.kopfRum = an ? -1 : 1; } // only the head turns round
  nass(an) { this.istNass = an; this.nasses.visible = this.nassK.visible = this.pfuetze.visible = an; }
  vorn(an) { this.brett.visible = an; this.hinten.visible = !an; } // keyboard in front of the chest or, on the plinth, on the back
  stell(h, sofort) { this.haltung = h; this[sofort ? 'sofort' : 'setz'](HALTUNG[h]); }
  sagMund(k) { this.mund = k; if (this.kiefer) this.kiefer.rotation.z = -(KIEFER[k] ?? 0); }
  klapper(v = 1) { this.klirr = Math.max(this.klirr, v); }
  kopfX() { return (this.hx ?? 1.5) * this.g.scale.x; } // where the head is, seen from the feet
  tick(n) {
    const x0 = this.P.x; super.tick(n); this.gehe(x0, n); this.stelle(n);
  }
  gehe(x0, n) { // heavy and careful: one foot after the other, and the tail hears about it half a second later
    const P = this.P, dx = this.Z.x - x0; if (this.nurKopf || this.gestellt) return; const auf = !this.gehtNicht && Math.abs(dx) > .05; this.laeuft = auf;
    if (auf) {
      const v = Math.min(Math.abs(dx), .15 * this.tempo * (.5 + Math.abs(Math.sin(this.phase2 * 6.283)) * .9)), r = Math.sign(dx); P.x = x0 + r * v; this.phase2 += r * this.richtung * v / SCHRITT;
      this.fuss.forEach((q, j) => { const p = ((this.phase2 + j * .5) % 1 + 1) % 1, S = SCHRITT * .3; if (p < .6) { q.x = S - p / .6 * 2 * S; q.y = 0; if (!q.an) this.tritt(n); q.an = true; } else { const s = (p - .6) / .4; q.x = -S + s * 2 * S; q.y = Math.sin(s * Math.PI) * .34; q.an = false; } });
    } else { if (Math.abs(dx) <= .05) P.x = this.Z.x; else if (this.gehtNicht) P.x = x0; for (const q of this.fuss) { q.x *= .55; q.y *= .4; if (!q.an && q.y < .06) { q.an = true; this.tritt(n); } } }
    this.g.position.x = P.x;
  }
  tritt(n) { fx.stapf?.(this.P.x / 7); this.klapper(.7); this.impuls({ sq: -.02, nod: -.05 }); this.spaet.push(n + 6); }
  stelle(n) {
    const P = this.P, b = this.body, still = this.starr ? 0 : 1; b.position.y = 0; b.rotation.z = P.lean * .22; b.scale.set((1 - P.stauch) * this.richtung, 1 + P.sq * .5, 1); this.klirr *= .62; const z = () => (Math.random() - .5) * .05 * this.klirr;
    const bob = this.nurKopf ? 0 : -P.tief * .62 - (this.laeuft ? Math.abs(Math.cos(this.phase2 * 6.283)) * .07 : 0) + Math.sin(n * .13) * .012 * still; this.rumpf.position.y = HUEFTE + bob; this.rumpf.rotation.z = this.laeuft ? Math.sin(this.phase2 * 12.566) * .018 : 0;
    const h1 = this.winkel[0] + P.hals + Math.sin(n * .09) * .018 * still + z(), h2 = this.winkel[1] + P.hals2 + Math.sin(n * .09 - .8) * .02 * still; this.hals.rotation.z = h1; this.hals2.rotation.z = h2; const H = this.head;
    H.position.set(0, this.L2 + P.nod, .05); H.rotation.z = -(h1 + h2) + (P.kopf + P.tilt * .9 + z()) * this.kopfRum; H.scale.x = this.kopfRum;
    const hx = this.hals.position.x - Math.sin(h1) * this.L1 - Math.sin(h1 + h2) * this.L2, hy = this.rumpf.position.y + this.hals.position.y + Math.cos(h1) * this.L1 + Math.cos(h1 + h2) * this.L2; this.hx = (hx + .3 * this.kopfRum) * this.richtung; this.kopfPos = [hx, hy]; this.headY = hy - .45; this.scheitel = hy + 1 + (this.ente.visible ? .8 : 0); this.kopfH = hy + .4;
    for (const e of this.eyes) e.p.position.x = Math.abs(e.p.position.x) * Math.sign(P.lookX || 1) * this.richtung * this.kopfRum;
    if (this.ente.visible) { this.ente.children[0].rotation.z = Math.sin(n * .15) * .03 - P.kopf * .4; this.zeh.rotation.z = Math.sin(n * .28) * .16; }
    if (this.nurKopf) return;
    // legs: the foot has a place, knee and hip follow
    this.beine.forEach((l, j) => { const q = this.fuss[j], dx = q.x + (j ? -.02 : .06), dy = FERSE + q.y - (HUEFTE + bob), d = Math.min(OBEN + UNTEN - .01, Math.hypot(dx, dy)), a = Math.atan2(dx, -dy), A = Math.acos((OBEN * OBEN + d * d - UNTEN * UNTEN) / (2 * OBEN * d)), B = Math.acos((OBEN * OBEN + UNTEN * UNTEN - d * d) / (2 * OBEN * UNTEN)); l.A.position.y = HUEFTE + bob; l.A.rotation.z = a + A; l.U.rotation.z = B - Math.PI; l.V.rotation.z = -(a + A + B - Math.PI) - q.y * .9; });
    const G = this.glieder; G.R.A.rotation.z = P.armR + z(); G.R.E.rotation.z = P.foreR; G.L.A.rotation.z = P.armL + z(); G.L.E.rotation.z = P.foreL; this.koffer.rotation.z = -(P.armR + P.foreR) + Math.sin(this.phase2 * 12.566) * .12;
    // tail
    while (this.spaet[0] <= n) { this.spaet.shift(); this.schwanz[0].v += .1; fx.knochen?.(.45, this.P.x / 7 - .3 * this.richtung); }
    this.schwanz.forEach((s, i) => { const vor = i ? this.schwanz[i - 1].w * 1.15 : Math.sin(n * .07) * .03 * still; s.v = s.v * .66 + (vor - s.w) * .3; s.w += s.v; s.g.rotation.z = s.ruhe + (i ? 0 : this.haengt) + s.w + z(); });
    // the keyboard hangs from the neck
    const l = .5; this.brett.position.set(this.hals.position.x - Math.sin(h1) * l + .02, this.hals.position.y + Math.cos(h1) * l, .3); this.brettW += ((this.laeuft ? Math.sin(this.phase2 * 12.566) * .13 : 0) - this.brettW) * .4; this.brett.rotation.z = this.brettW;
    if (this.istNass) this.tropf.forEach(m => { const u = m.userData, p = (n * .06 + u.i * .31) % 1; m.position.y = u.y - (u.y + HUEFTE) * p * p; m.visible = p < .95; });
  }
  /* Types without a word: head up, searches, one claw. art: kurz (three keys in .6 s) or lang (one key, a long search, another one, 2.2 s). halt() ends it early */
  async tippt(art = 'kurz', halt = () => false) {
    const da = this.g.visible, x = da ? (this.P.x + this.kopfX()) / 7 : -.8, alt = this.haltung, W = async s => { for (let t = 0; t < s && !halt(); t += .05) await warte(.05); }, klack = async () => { if (halt()) return; if (da) { this.impuls({ foreR: -.34, nod: -.035 }); this.klapper(.25); this.brettW += .05; } fx.klack?.(x); };
    const Z = this.Z, war = this.bleibt ? { hals: Z.hals, hals2: Z.hals2, kopf: Z.kopf, tief: Z.tief, armR: Z.armR, foreR: Z.foreR, armL: Z.armL, foreL: Z.foreL } : null; // episode 6: suitcase in one hand, little room above the plinth, so neck and arms go back to where they were
    if (da) { this.setz({ lid: .3, lookY: -.9 }); this.stell('taste'); if (war) this.setz({ hals: war.hals, hals2: war.hals2 }); if (alt === 'tuer') this.setz({ ...HALTUNG.tuer, kopf: -.3 }); }
    if (art === 'lang') { await W(.3); await klack(); await W(.3); if (da) this.setz({ kopf: -.32, lookX: -this.richtung, foreR: 1.4 }); await W(.45); if (da) this.setz({ kopf: -.6, lookX: this.richtung, armR: .75 }); await W(.5); if (da) this.setz({ foreR: 1.05, lid: .1 }); await W(.25); await klack(); await W(.4); }
    else for (const p of [.14, .19, .16]) { await W(p); await klack(); }
    if (da) { this.setz({ lid: .12, lookY: 0, lookX: 1 }); this.stell(alt === 'taste' ? 'ruhe' : alt); if (war) this.setz(war); } if (!halt()) await W(.1);
  }
}
export const dino = parent => new Dino(parent, 'DINO', { x: -2.7, z: -.7, s: 1 });
/* only head and neck, the rest does not fit through the door. place(x, y): where the neck begins, outside the picture */
export function dinokopf(parent) {
  const f = new Dino(parent, 'DINOKOPF', { x: -7.6, z: -1, s: 1, nurKopf: true });
  f.setz({ ...LAUNE.neutral }); return f;
}
