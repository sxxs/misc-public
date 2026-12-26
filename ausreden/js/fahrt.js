// Episode 10, the last picture: a pavement at night under warm lanterns. The bed drives and the world passes by; on the far left the tail of the dinosaur, on it the red rope. Then a signpost, and all of them turn off.
// Stands in front of the entrance, which is hidden meanwhile. zack comes last: final state at once, without a sound.
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose, reseed } from './papier.js';
import { schein } from './dachort.js';
import { rollbett, strick, KNOTEN } from './rollbett.js';
import { versteckt } from './glastuer.js';
import { fx } from './ton.js';
import { warte, pausiert, jetzt } from './uhr.js';

const TAKT = 1 / 12, weich = p => p * p * (3 - 2 * p), TEMPO = .16, SACHT = .05; let G = null, Q = {}, lichtAlt = null;
B.raeumer.add(() => { if (!G) return; const o = B.st.ort(); if (o) { o.g.visible = true; if (lichtAlt) Object.assign(o.licht, lichtAlt); } lichtAlt = null; G.removeFromParent(); dispose(G); G = null; Q = {}; });
const lauf = async (k, g) => { const alt = Q; for (let i = 1; i <= k; i++) { g(i / k, i); await warte(TAKT); if (Q !== alt) return false; } return true; }, ruhe = async s => { const alt = Q; await warte(s); return Q === alt; };
/* the bed stands here, right of the middle; the tip of the tail there; the signpost stops at SCHILD */
const BX = 2.35, SPITZE = [-2.75, 2.35, .35], SCHILD = -1.25, HER = 4.4 /* where the signpost is when the picture begins: legible at once */, GASSE = -3.4, WEIT = .6, BIEGT = -.56;

const HAUS = ['#4a4f8a', '#565a98', '#434880', '#5d5c96', '#4d5590'];
function haeuser(i) { // one tile of the street, 15 wide
  return card(15, 8, k => { k.flat(-7.5, 0, 15, .9, '#434880'); const L = i ? [[-7.4, 2.5, 4.2], [-4.8, 2, 5.1], [-2.7, 2.6, 3.9], [0, 2.2, 4.8], [2.3, 2.7, 4.1], [5.1, 2.4, 5.0]] : [[-7.4, 2.2, 4.8], [-5.1, 2.7, 4], [-2.3, 2, 5.2], [-.2, 2.6, 4.2], [2.5, 2.2, 5], [4.8, 2.6, 4.3]];
    L.forEach(([x, w, h], j) => { const c = HAUS[(j + i * 2) % 5]; k.rect(x, 0, w, h, c, { edge: .04 }); k.cut([[x - .14, h], [x + w + .14, h], [x + w / 2 + .2, h + 1.15], [x + w / 2 - .2, h + 1.15]], '#2a2c58', { edge: .04 }); for (let a = 0; a < 2; a++) for (let y = 1.75; y < h - .7; y += 1.15) { const an = (a * 5 + j * 3 + y * 4 + i | 0) % 11 === 2; k.rect(x + w * (.17 + a * .4), y, w * .25, .72, an ? '#ffcb70' : '#333869', { edge: .02 }); k.line([[x + w * (.295 + a * .4), y], [x + w * (.295 + a * .4), y + .72]], c, .04); } k.rect(x + w * .4, 0, w * .2, 1.15, '#2f3364', { edge: .025 }); }); }, { px: 76, cast: false, glow: '#ffffff', glowI: .3 });
}
/* a street that leads away between two houses, up to the left: here they turn in */
const gasse = () => card(5, 7.2, k => { const G2 = k.g; k.flat(-2.2, 0, 4.4, 7, '#3c4484'); const l = G2.createLinearGradient(0, 11, 0, 0); for (const [p, c] of [[0, '#182050'], [.6, '#3b4590'], [1, '#6a74bc']]) l.addColorStop(p, c); G2.fillStyle = l; G2.fillRect(-2.2, 2, 4.4, 5); /* the same sky as behind */ for (let i = 0; i < 14; i++) k.dot(-1.4 + (i * .618 % 1) * 2.2, 4 + (i * .414 % 1) * 2.8, .025, '#ffeec0');
  k.cut([[-2.2, 0], [2.2, 0], [-.35, 2.3], [-.75, 2.3]], '#7d81b8', { edge: 0 }); for (const t of [.25, .5, .75]) k.line([[-2.2 + 4.4 * t, 0], [-.75 + .4 * t, 2.3]], 'rgba(40,44,100,.4)', .03); k.cut([[-2.24, 0], [-.75, 2.3], [-.75, 3.4], [-2.24, 5.4]], '#4a4f8a', { edge: .04 }); k.cut([[2.24, 0], [-.35, 2.3], [-.35, 3.5], [.6, 4.5], [2.24, 5.9]], '#565a98', { edge: .04 }); for (const [a, b, c, d] of [[-1.9, 2.5, .34, .8], [-1.35, 2.75, .22, .55], [1.45, 2.6, .5, .95], [.55, 2.8, .32, .6]]) k.rect(a, b, c, d, a > 1 ? '#ffcb70' : '#333869', { edge: .02 }); for (const [x, y, s] of [[-.98, 2.05, .5], [.35, 1.5, .8]]) { k.line([[x, y], [x, y + 1.6 * s]], '#23264c', .06 * s + .01); k.dot(x, y + 1.7 * s, .2 * s, '#ffe49a'); k.dot(x, y + 1.7 * s, .42 * s, 'rgba(255,220,130,.25)'); } }, { px: 110, cast: false, glow: '#ffffff', glowI: .45 });
const laterne = () => { const g = gruppe({ add() { } }); put(g, card(1.7, 5.9, k => { const C = '#23264c'; k.kurve([[-.26, .04], [.26, .04], [.12, .4], [-.12, .4]], C); k.rect(-.06, .3, .12, 4.5, C, { edge: .03 }); k.cut([[-.32, 4.8], [.32, 4.8], [.46, 5.45], [-.46, 5.45]], '#ffe08a', { edge: .035 }); k.cut([[-.56, 5.42], [.56, 5.42], [.1, 5.8], [-.1, 5.8]], C, { edge: .035 }); }, { px: 100, cast: false, glow: '#ffffff', glowI: .45 })); put(g, schein(6, 6, k => { const l = k.g.createRadialGradient(0, 3, .1, 0, 3, 3); l.addColorStop(0, 'rgba(255,205,110,.6)'); l.addColorStop(.35, 'rgba(255,190,90,.22)'); l.addColorStop(1, 'rgba(255,180,80,0)'); k.g.fillStyle = l; k.g.fillRect(-3, 0, 6, 6); }), 0, 2.1, .05); const b = put(g, schein(5, 2.6, k => { k.g.save(); k.g.translate(0, 1.3); k.g.scale(1, .5); const l = k.g.createRadialGradient(0, 0, .1, 0, 0, 2.4); l.addColorStop(0, 'rgba(255,205,110,.5)'); l.addColorStop(1, 'rgba(255,190,90,0)'); k.g.fillStyle = l; k.g.fillRect(-2.5, -2.6, 5, 5.2); k.g.restore(); }), 0, .03, 2.6); b.rotation.x = -Math.PI / 2; return g; };
/* a board in the shape of an arrow, yellow, a quarter of the picture wide. Its tip leads away to the left and to the back */
const wegweiser = () => { const g = gruppe({ add() { } }); put(g, card(.7, 5.4, k => { k.rect(-.08, .03, .16, 5.2, '#e9ecf6', { edge: .035 }); for (let y = .5; y < 5; y += 1.1) k.rect(-.08, y, .16, .4, '#c9ccda', { edge: 0 }); k.dot(0, 5.25, .12, F.gold); }, { px: 120, glow: '#ffffff', glowI: .2 })); const t = g.tafel = gruppe(g, 0, 4.45, .07); put(t, card(4, 1.6, k => { const Y = '#ffcf2e'; k.cut([[-1.9, .78], [-1.24, 1.42], [-1.24, 1.26], [1.62, 1.26], [1.62, .3], [-1.24, .3], [-1.24, .14]], Y, { edge: .07, jit: .01 }); k.g.strokeStyle = F.tusche; k.g.lineWidth = .05; k.g.lineJoin = 'round'; k.g.beginPath(); [[-1.72, .78], [-1.32, 1.17], [1.52, 1.17], [1.52, .39], [-1.32, .39]].forEach((p, i) => k.g[i ? 'lineTo' : 'moveTo'](...p)); k.g.closePath(); k.g.stroke(); k.text('Schule', .16, .555, .7, F.tusche); }, { px: 230, cast: false, glow: '#ffffff', glowI: .34 }), 0, -.8, 0); t.rotation.set(0, .3, -.17); return g; };
/* the end of the tail as the bones of dino.js are drawn, only large: it comes in from the left. tick(w): how it swings */
function schwanz() {
  const g = gruppe(G, ...SPITZE), K = F.knochen, O = { edge: .06 }; let p = g; const T1 = [[1.25, .2, .3], [1.5, .3, .42], [2.6, .42, .62], [3.4, .62, .8]].map(([L, a, b], i, A) => { p = gruppe(p, i ? -A[i - 1][0] : 0, 0, -.01); const q = L / 2; put(p, card(L + .7, 2, k => { k.kurve([[q + .16, 1 - a * .7], [0, 1 - (a + b) * .32], [-q - .2, 1 - b * .7], [-q - .24, 1 + b * .55], [0, 1 + (a + b) * .3], [q + .16, 1 + a * .66]], K, O); const N = i > 1 ? 5 : 3; for (let j = 0; j < N; j++) { const x = q - .12 - j * L / N, h = 1 + (a + (b - a) * j / N) * .8 + .16; k.kurve([[x - .2, 1.04], [x + .06, 1.04], [x + .02, h], [x - .22, h]], K, { edge: .035 }); k.line([[x - .2, 1 - a * .3], [x - .18, 1 + a * .3]], '#bfa976', .03); } if (!i) k.kurve([[q, .9], [q + .3, .98], [q + .3, 1.08], [q, 1.12]], K, { edge: .04 }); }, { px: 120, glow: '#ffffff', glowI: .1 }), -q, -1, 0); return p; });
  // the rope, wound three times round the thin end, and a knot
  const kn = g.knoten = gruppe(T1[0], -.62, 0, .05); put(kn, card(1.1, 1.1, k => { for (const x of [-.2, 0, .2]) k.kurve([[x - .1, .28], [x + .06, .26], [x + .1, .82], [x - .06, .84]], '#e0283c', { edge: .04 }); k.ell(.02, .3, .16, .14, '#ff5262', { n: 10, edge: .035 }); k.kurve([[-.02, .24], [.08, .22], [.02, .02], [-.1, .04]], '#c21f33', { edge: .03 }); }, { px: 200, glow: '#ffffff', glowI: .2 }), 0, -.55, 0);
  g.T1 = T1; g.schwingt = w => { T1[0].rotation.z = .26 + w * .34; T1[1].rotation.z = -.2 - w * .16; T1[2].rotation.z = -.16 + w * .05; T1[3].rotation.z = .06; g.position.y = SPITZE[1] + Q.hoch + w * .12; }; return g;
}

function bau() {
  if (G) return; const o = B.st.ort(); reseed(1014); G = gruppe(B.szene()); o.g.visible = false; versteckt(true); lichtAlt = { ...o.licht }; Object.assign(o.licht, { himmel: ['#c2caf8', '#6a5c80', 2.3], warm: ['#ffc06a', 34, 1.2, 4.4, 2.6], kalt: ['#a0b4ff', 24, -4.4, 4.2, 4], bg: '#101640' });
  Q = { x: 0, lo: 0, v: TEMPO, hoch: 0, zeit: jetzt(), takt: 60 / 112, tiles: [], lat: [], kurve: 0 };
  put(G, card(26, 11, k => { const l = k.g.createLinearGradient(0, 11, 0, 0); for (const [p, c] of [[0, '#182050'], [.6, '#3b4590'], [1, '#6a74bc']]) l.addColorStop(p, c); k.g.fillStyle = l; k.g.fillRect(-13, 0, 26, 11); for (let i = 0; i < 90; i++) k.dot(-12.8 + (i * .618 % 1) * 25.6, 4.5 + (i * .414 % 1) * 6.3, .022 + (i % 3) * .01, '#ffeec0'); k.dot(4.4, 6.85, .55, '#fdf3cf'); k.dot(4.22, 7, .09, '#e6d7a4'); k.dot(4.6, 6.66, .13, '#e6d7a4'); k.flat(-13, 0, 26, 1.2, '#3a427c'); }, { px: 50, solid: true, cast: false, glow: '#ffffff', glowI: .45 }), 0, 0, -5.4);
  for (let i = 0; i < 2; i++) { const t = put(G, haeuser(i), -7.5 + i * 15, 0, -4.2); Q.tiles.push(t); } for (let i = 0; i < 3; i++) { const l = laterne(); put(G, l, -6 + i * 7.4, 0, -2.5); Q.lat.push(l); }
  // pavement: two sizes of slabs, a kerb far behind; no road anywhere
  const bo = Q.boden = card(30, 13, k => { k.flat(-15, 0, 30, 13, '#7c7fb6'); for (let j = 0; j < 13; j++) for (let i = -15; i < 15; i++) { if ((i + j) % 2) k.flat(i + .02, j + .02, .96, .96, '#8b8dc2'); k.line([[i, j], [i, j + 1]], 'rgba(40,42,100,.35)', .025); } for (let j = 0; j < 13; j++) k.line([[-15, j], [15, j]], 'rgba(40,42,100,.35)', .025); }, { px: 50, solid: true, cast: false }); bo.rotation.x = -Math.PI / 2; put(G, bo, 0, 0, 8.6);
  const b = Q.bett = rollbett(); G.add(b.g); b.g.position.z = -.35; b.setzX(BX); b.decke('zwei', true); b.knoten(true); b.teppich(true); Q.schwanz = schwanz(); Q.strick = strick(G, .11);
  Q.schild = put(G, wegweiser(), -12, 0, -1.15); Q.schild.visible = false; Q.gasse = put(G, gasse(), -20, 0, -4.05); Q.gasse.visible = false; setz();
}
/* everything that hangs on the scroll and on the beat */
function setz() {
  /* after the turn the signpost and the houses come to rest after WEIT, so that the last picture shows the sign however slowly somebody types; lanterns, pavement and castors go on */
  const { x } = Q, X = Q.halt === undefined ? x : Q.halt + WEIT * (1 - Math.exp((Q.halt - x) / WEIT)), w = Math.sin((jetzt() - Q.zeit) / 1000 / Q.takt * Math.PI), wa = Math.sign(w) * Math.pow(Math.abs(w), .7), S = Q.schwanz; Q.tiles.forEach((t, i) => { t.position.x = ((X * .8 + i * 15 + 15) % 30 + 30) % 30 - 15; }); Q.lat.forEach((t, i) => { t.position.x = ((x + Q.lo + i * 7.4 + 11) % 22.2 + 22.2) % 22.2 - 11.1; }); Q.boden.position.x = (x % 2 + 2) % 2 - 1;
  if (Q.schild.visible) Q.schild.position.x = Q.sx + X; if (Q.gasse.visible) Q.gasse.position.x = Q.gx + X * .82;
  S.schwingt(wa); S.position.x = SPITZE[0] - .25 * Q.kurve; S.rotation.y = -.75 * Q.kurve; S.rotation.z = -.2 * Q.kurve; S.scale.setScalar(1 - .1 * Q.kurve); S.updateMatrixWorld(true); const a = S.knoten.localToWorld(S.position.clone().set(.05, -.2, .06)), e = Q.bett.punkt(KNOTEN); Q.strick.zieh(a.x, a.y, a.z, e[0] - .1, e[1], e[2]);
}
B.schritte.add(() => { if (!G || pausiert()) return; Q.x += Q.v; if (Q.v) { Q.bett.rollenDrehen(-Q.v); Q.bett.schleift(Q.v * 1.6); } setz(); });

/* an: they roll. wegweiser: a signpost comes from the left and everything stops beside it; the tail swings round to where it points, the rope follows, the bed turns in and goes on. sitzt: the hero is awake, his blanket slips down. drueber: his mother has pulled hers over her head.
   wegweiser resolves while the bed is turning, after about 3 s; the sign stands still from the second on. After that they go slowly and it stays in the picture to the end (WEIT) */
export async function fahrt(z, zack) {
  const neu = !G; bau(); const b = Q.bett; if (z === 'an') { if (neu && !zack) fx.quietsch(.6, .2); return; }
  if (z === 'sitzt') { b.decke('sitzt', zack); if (!zack) b.wackelt(); return; } if (z === 'drueber') return b.decke('drueber', zack);
  if (z !== 'wegweiser') return; if (Q.gebogen) return; Q.gebogen = true; if (zack) { Q.kurve = 1; Q.hoch = .3; b.dreht(true, BIEGT); /* the sign is still there */ Q.sx = SCHILD - Q.x; Q.gx = GASSE - .82 * Q.x; Q.schild.visible = Q.gasse.visible = true; Q.halt = Q.x; Q.v = SACHT; return setz(); }
  Q.sx = -HER - Q.x; Q.schild.visible = true; Q.gx = GASSE - .82 * (Q.x + SCHILD + HER); Q.gasse.visible = true; const x0 = Q.x, x1 = x0 + SCHILD + HER, weg = x1 - x0, N = 16; Q.v = 0; let lo = (SCHILD + 3.8 - x1) % 7.4; if (lo > 3.7) lo -= 7.4; if (lo < -3.7) lo += 7.4; const lo0 = Q.lo; // so that no lantern stands behind the sign
  if (!await lauf(N, p => { const a = Q.x, e = p < .72 ? p * 1.16 : 1 - Math.pow((1 - p) / .28, 2) * .1648, neuX = x0 + weg * e; const q = Math.max(0, neuX - a); b.rollenDrehen(-q); b.schleift(q * 1.6); Q.x = neuX; Q.lo = lo0 + (lo - lo0) * weich(p); })) return; Q.x = Q.halt = x1; fx.quietsch(.5, 0); if (!await ruhe(.85)) return;
  fx.spannt(-.5); lauf(9, p => { Q.kurve = weich(p); Q.hoch = .3 * weich(p); }); if (!await ruhe(.3)) return; fx.quietsch(.8, .2); b.dreht(false, BIEGT); if (!await ruhe(.55)) return; lauf(10, p => { Q.v = SACHT * p; });
}
/* the shots of this file. Everything else about cuts and flights: einstellung10 in regie10.js */
export const SCHUSS_A = { fahrt10: [0, 2.9, 13.6, 0, 2.75, 0] };
SCHUSS_A.fahrt10.name = 'fahrt10'; // buehne.js has to know it: always a cut
export const bett = () => Q.bett;
/* seconds from one beat to the next; the piece `schleicher` (traum) has 112 a minute */
export const schwanz10 = takt => { if (G) { Q.takt = takt; Q.zeit = jetzt(); } };
export { schwanz10 as schwanz };
export const zustand = () => (G ? { da: 1, gebogen: +!!Q.gebogen, bett: Q.bett.stand } : {});
