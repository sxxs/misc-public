// Episode 6: the sign on the plinth, the board with the reason, slips, the net, and the dinosaur who stands behind the board. zack: the final state at once, as in druckfehler.js.
// The own texts are never spoken and never drawn anywhere but on these canvases, see eigen() in flaechen.js.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import { LAUNE } from './figuren.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import * as Fl from './flaechen.js';
import { steht } from './schlange.js';

const TAKT = 1 / 12, f = n => B.fig[n], ort = () => B.st.ort(), TU = F.tusche; let G = null, Q = {}, amKoerper = [], zurueck = []; const schweben = new Set();
const buehne = () => (G ??= gruppe(B.szene())), anFigur = (p, m, x, y, z) => { put(p, m, x, y, z); amKoerper.push(m); return m; };
/* the signs share the canvas of flaechen.js: only what was made here is given back */
const geteilt = new Set(), weg = m => { if (!m) return; m.removeFromParent(); m.traverse(q => { if (q.isMesh && !geteilt.has(q)) { q.geometry.dispose(); q.material.map?.dispose(); q.material.bumpMap?.dispose(); q.material.dispose(); } geteilt.delete(q); }); amKoerper = amKoerper.filter(x => x !== m); };
const klein = (art, b) => { const m = Fl.kleinesSchild(art, b); geteilt.add(m); return m; };
const lauf = async (n, g) => { const alt = Q; for (let i = 1; i <= n; i++) { if (Q !== alt) return false; g(i / n, i); await warte(TAKT); } return Q === alt; };
B.raeumer.add(() => { zurueck.forEach(z => z()); zurueck = []; amKoerper.slice().forEach(weg); if (G) { weg(G); G = null; } Q = {}; schweben.clear(); netz(); f('BRÖMMEL').zeigt.kescher.visible = false; }); B.schritte.add(n => { for (const s of [...schweben]) s(n); const b = f('BRÖMMEL'), k = b?.zeigt.kescher; if (k?.visible) k.children[0].rotation.z = b.P.armR + b.P.foreR - b.P.armL - b.P.foreL; });
/* the net stands upright in his left hand, on the free side. figuren.js keeps everything he shows straight for the other hand, that is taken back above */
function netz() { const b = f('BRÖMMEL'); if (b.zeigt.kescher) return; const g = b.zeigt.kescher = gruppe(b.armL.userData.hand, 0, 0, .08); g.visible = false; put(g, kescherKarte(), 0, -1.6, 0); }

/* camera: position, target. sockelschild and anzeigenah: the own text fills the picture. sockeldino: sign and head together. schlange: over the heads in front, for the moment when all turn round. horizont: pulls back until the birds have no end */
export const SCHUSS6 = { sockelschild: [-2.3, 2, 4.3, -2.3, 2.12, 1.5], anzeigenah: [5.75, 4.35, 3.5, 5.75, 4.6, -.85], tafelnah: [.1, 4.35, 3.5, .1, 4.6, -.85], grosser: [2.5, 3.05, 12.8, 2.5, 2.75, 0], schlange: [-.7, 5, 12.3, -.7, 3.4, -2.4], sockeldino: [-2.15, 2.4, 5.6, -2.15, 2.45, -1], horizont: [-6.1, 3.9, 18, -6.1, 3.6, 0], heraus: [.3, 3.2, 11, .3, 3.2, 0], gruppe: [-2.75, 2.75, 9, -2.75, 2.6, 0] };

/* ---------- the sign on its post ---------- */
const SX = -2.3, SY = 1.62, SZ = -.72, SB = 1.95;
function pfosten() { const p = ort().pfosten; if (!p || Q.pfosten) return; Q.pfosten = true; const x = p.position.x; p.visible = true; p.position.x = SX; p.position.z = SZ - .05; p.scale.y = 1.25; const so = ort().sockel; if (so) so.visible = false; /* the empty plinth of episode 2 would stand in his way */ zurueck.push(() => { if (so) so.visible = true; p.position.x = x; p.position.z = -.75; p.position.y = 0; p.scale.y = 1; }); }
function haenge(art) { weg(Q.schild); pfosten(); Q.schild = put(buehne(), klein(art, art === 'messing' ? 1.7 : SB), SX, SY, SZ); Q.schild.rotation.set(-.06, 0, art === 'messing' ? 0 : -.012); }
/* For the shot sockelschild the sign comes forward on its post, past everybody, as things do in a paper theatre: so nobody can stand in the way of the text */
export function schildNah(an, zack) { const s = Q.schild; if (!s || (!an && !Q.nah)) return; Q.nah = an; const p = ort().pfosten, z0 = s.position.z, z1 = an ? 1.5 : SZ, setz = z => { s.position.z = z; s.position.y = SY + (z - SZ) * .16; p.position.z = z - .05; p.position.y = (z - SZ) * .16; }; if (zack) return setz(z1); if (an) fx.wusch(-.3); return lauf(5, q => { if (Q.schild === s) setz(z0 + (z1 - z0) * q * (2 - q)); }); }
/* room for the dinosaur and his sign: whoever stands in front of them moves aside */
export function platzDa(zack) { for (const [n, x] of [['KLASSE', -6.4], ['IDA', -5.5], ['ZAHL', -4.75], ['MAMA', .95]]) { const g = f(n); if (g.g.visible) g[zack ? 'sofort' : 'setz']({ x }); } }
const inHand = (wer, art, b, y = 1.02) => anFigur(f(wer).body, klein(art, b), 0, y, .62);
const haltung = (wer, an, zack) => f(wer)[zack ? 'sofort' : 'setz'](an ? { armR: -.35, foreR: -.75, armL: .35, foreL: .75 } : { armR: .12, foreR: -.12, armL: -.12, foreL: .12 });
/* z: kurzweg (brass), ab (Schacht hides it behind her back), weiss (the hero holds the empty card), haengt, gestrichen.
   o: text, and how it gets there: wie 'haengt' (what was written goes up), 'dreht' (the card is turned over first, written on the back), 'steckt' (put away without a word, a new card), 'leer' (somebody else fills it in). For the last three text is the substitute, written by Kowalke unless hand says so */
export async function aushang(z, zack, { text = '', wie = 'haengt', hand } = {}) {
  if (z === 'kurzweg') { Fl.schild('kurz', 'halle'); haenge('messing'); return; }
  if (z === 'ab') { weg(Q.schild); Q.schild = null; pfosten(); const s = f('SCHACHT'), m = Q.hinten = anFigur(s.body, klein('messing', 1.5), .74, 1.2, -.12); m.rotation.z = .24; s[zack ? 'sofort' : 'setz']({ armR: .5, foreR: -.9, armL: -.5, foreL: .9 }); if (!zack) { fx.klatsch(); m.position.x = -1.4; await lauf(4, p => { m.position.x = -1.4 + 2.14 * p; }); } return; }
  if (z === 'weiss') { pfosten(); Fl.eigen('aushang', '', { kopf: '' }); weg(Q.karte); Q.karte = inHand('HELD', 'aushang', 1.3); haltung('HELD', true, zack); if (!zack) fx.papier(); return; }
  if (z === 'gestrichen') { const e = Fl.eigenIst('aushang'); Fl.eigen('aushang', text || e.text, { hand: e.hand, rueck: e.rueck, gestrichen: true }); if (!Q.schild) haenge('aushang'); if (zack) return; fx.papier(.7); fx.wusch(-.3); Q.schild.rotation.z = .05; await warte(TAKT); Q.schild.rotation.z = -.03; await warte(TAKT); Q.schild.rotation.z = -.012; return; }
  const o = { hand: hand ?? (wie === 'haengt' ? 'held' : 'kowalke'), rueck: wie === 'dreht' }, fertig = () => { Fl.eigen('aushang', text, o); weg(Q.karte); Q.karte = null; haenge('aushang'); haltung('HELD', false, zack); }; if (zack) return fertig();
  const k = Q.karte ??= inHand('HELD', 'aushang', 1.3); await wechsle('aushang', k, text, o, wie); if (!(await lauf(3, p => { k.position.y = 1.02 + p * .5; k.scale.multiplyScalar(1.06); }))) return; fertig(); fx.klatsch(); fx.hammer(); B.beben(.3); for (const r of [.06, -.05, -.012]) { Q.schild.rotation.z = r; await warte(TAKT); }
}
/* the card in somebody's hand becomes the one that may hang */
async function wechsle(n, k, text, o, wie) {
  if (wie === 'dreht') { fx.papier(); const b = k.scale.x; for (const s of [.7, .2]) { k.scale.x = b * s; await warte(TAKT); } Fl.eigen(n, text, o); for (const s of [.2, .75, 1]) { k.scale.x = b * s; await warte(TAKT); } await warte(.35); }
  else if (wie === 'steckt') { const y = k.position.y, h = f('HELD'); h.setz({ lookY: -.6 }); await lauf(7, p => { k.position.y = y - p * .34; k.scale.multiplyScalar(1 - p * .16); }); k.visible = false; await warte(.5); Fl.eigen(n, text, o); k.position.y = y; const v = n === 'aushang' ? 1.3 : k.b ?? 1.3; k.scale.set(v, v * (n === 'anzeige' ? 1.42 / 3.3 : n === 'zettel' ? 1.38 / 2.7 : 1.38 / 3.2), 1); k.visible = true; h.setz({ lookY: 0 }); await warte(.25); }
  else { Fl.eigen(n, text, o); await warte(.1); }
}

/* ---------- the board, higher than the dinosaur. Behind it stands the reason ---------- */
const TX = .1, TZ = -.86, SEITE = 5.75;
function bauTafel() {
  const g = Q.tafel = gruppe(buehne(), TX, 0, TZ); put(g, card(4.6, 6.2, k => {
    for (const s of [-1, 1]) { k.rect(s * 1.72 - .09, .2, .18, 5.2, '#4c5963', { edge: .035 }); k.kurve([[s * 1.72 - .42, .16], [s * 1.72 + .42, .16], [s * 1.72 + .16, .44], [s * 1.72 - .16, .44]], '#3a434b', { edge: .03 }); for (const q of [-.3, .3]) { k.dot(s * 1.72 + q, .1, .095, TU); k.dot(s * 1.72 + q, .1, .035, '#8a93a0'); } }
    k.cut([[-1.95, 1.02], [1.95, 1], [1.96, 5.42], [-1.96, 5.44]], '#17294a', { edge: .06, shade: .3, jit: .015 }); k.g.strokeStyle = 'rgba(255,255,255,.4)'; k.g.lineWidth = .025; k.g.strokeRect(-1.84, 1.12, 3.68, 4.19);
    // below the notice: a clock that says "gleich", and trains that are all late
    k.ell(-1.2, 2.72, .5, .5, F.creme, { n: 22, edge: .035 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.line([[-1.2 + Math.cos(a) * .39, 2.72 + Math.sin(a) * .39], [-1.2 + Math.cos(a) * .45, 2.72 + Math.sin(a) * .45]], TU, .03); } k.line([[-1.2, 2.72], [-1.12, 3]], TU, .055); k.line([[-1.2, 2.72], [-1.26, 3.12]], TU, .04); k.dot(-1.2, 2.72, .045, F.rot);
    k.text('GLEICH', .55, 2.98, .24, F.gelb); ['SPÄTER', 'NOCH SPÄTER', 'MORGEN'].forEach((t, i) => { k.text(t, -.36, 2.64 - i * .34, .17, F.creme, 'Bowlby', 'left'); k.line([[-.5, 2.86 - i * .34], [1.7, 2.86 - i * .34]], 'rgba(255,255,255,.22)', .012); }); k.line([[-1.75, 1.75], [1.75, 1.75]], 'rgba(255,255,255,.22)', .012);
  }, { px: 150, glow: '#ffffff', glowI: .1 }), 0, 0, 0); Q.text = put(g, klein('anzeige', 3.62), 0, 4.45, .05); return g;
}
/* What can be seen of him: the suitcase and the tip of the tail, under the board */
function unten() {
  const g = Q.unten = gruppe(buehne(), TX, 0, TZ - .1); put(g, card(1, .85, k => { k.g.strokeStyle = '#5a3420'; k.g.lineWidth = .05; k.g.beginPath(); k.g.arc(0, .6, .11, 0, Math.PI); k.g.stroke(); k.kurve([[-.4, .06], [.4, .06], [.42, .32], [.38, .62], [-.38, .62], [-.42, .32]], '#a4552f'); for (const s of [-1, 1]) k.rect(s * .24 - .03, .09, .06, .5, '#6b3420', { edge: .012 }); k.cut([[-.12, .2], [.1, .17], [.12, .36], [-.1, .39]], F.gelb, { edge: .014 }); }), -.62, 0, 0).scale.setScalar(1.15);
  const s = Q.spitze = gruppe(g, .42, 1.15, .02); s.scale.setScalar(1.1); put(s, card(1.8, 1.5, k => { const O = { edge: .045 }; k.kurve([[-.16, 1.45], [.16, 1.45], [.12, .72], [-.02, .42], [-.4, .24], [-.74, .3], [-.8, .24], [-.4, .06], [.02, .14], [-.12, .7]].map(([x, y]) => [x + .3, y]), F.knochen, O); for (const [x, y, r] of [[.3, 1.15, .1], [.31, .85, .095], [.22, .5, .085], [0, .28, .07], [-.24, .2, .055]]) { k.kurve([[x + .1, y + .05], [x + .28, y + .02], [x + .1, y - .08]], F.knochen, { edge: .025 }); k.ell(x, y, r, r * .75, F.knochen, { n: 9, edge: .03 }); } }), 0, -.93, 0);
}
const verstecke = an => { f('DINO').body.visible = !an; if (an) zurueck.push(() => { f('DINO').body.visible = true; }); };
/* z: leer, haengt, seite. o as for the sign; the strip is what the hero wrote on */
export async function anzeige(z, zack, { text = '', wie = 'haengt', hand } = {}) {
  const o = { hand: hand ?? (wie === 'haengt' ? 'held' : 'kowalke'), rueck: wie === 'dreht' };
  if (z === 'leer') { Fl.eigen('anzeige', ''); if (!Q.tafel) { bauTafel(); unten(); verstecke(true); } return; }
  if (z === 'haengt') { if (!Q.tafel) await anzeige('leer', true); if (!zack && wie !== 'haengt') { const y = Q.text.scale.y; fx.papier(); for (const s of [.6, .1]) { Q.text.scale.y = y * s; await warte(TAKT); } Fl.eigen('anzeige', text, o); for (const s of [.1, .7, 1]) { Q.text.scale.y = y * s; await warte(TAKT); } fx.klatsch(); return; } Fl.eigen('anzeige', text, o); if (!zack) fx.klatsch(); return; }
  if (!Q.tafel) await anzeige('leer', true); steht(); const frei = () => { weg(Q.unten); Q.unten = null; verstecke(false); }; if (zack) { frei(); Q.tafel.position.x = SEITE; hoch(true); return; }
  frei(); geduckt(true); fx.wusch(1); fx.trappel(); if (!await lauf(17, (p, i) => { const e = p * p * (3 - 2 * p); Q.tafel.position.x = TX + (SEITE - TX) * e; Q.tafel.rotation.z = Math.sin(p * Math.PI) * -.025; Q.tafel.position.y = i % 2 * .02; })) return; Q.tafel.position.y = Q.tafel.rotation.z = 0; fx.klatsch(); await warte(.35); await hoch(false);
}
/* the tail twitches once below the board; nobody notices */
export async function schwanzZuckt(zack) { if (zack || !Q.spitze) return; for (const r of [.16, .28, .05, -.12, .06, 0]) { if (!Q.spitze) return; Q.spitze.rotation.z = r; await warte(TAKT); } }

/* ---------- the dinosaur: behind the board, up, to the plinth, down to the sign ---------- */
const DX = 1.15, DZ = -1.6, OBEN = { x: -.3, y: .55, z: -1.35 };
const GEDUCKT = { hals: -.95, hals2: -.75, kopf: -.35, tief: .95, armR: .35, foreR: .3 }, HOCH = { hals: 0, hals2: .02, kopf: .02, tief: 0, armR: .35, foreR: .3 }, STEHT = { ...HOCH, hals: -.3, hals2: -.2 }, /* on the plinth the duck needs room under the valance */ LIEST = { hals: -.98, hals2: -.42, kopf: -.16, tief: .1, armR: .6, foreR: 1.2 };
function geduckt(zack) { const d = f('DINO'); d.dreh(-1); d.gehtNicht = d.bleibt = true; d.koffer.visible = d.ente.visible = true; d.sofort({ x: DX, y: 0, ...GEDUCKT, lookX: -1 }); d.g.position.z = DZ; d.stelle(0); const zeh = d.zeh.position; zeh.set(.34, .16, -.03); /* behind the brow: his eye must be free when he reads */ zurueck.push(() => { d.gehtNicht = d.gestellt = d.bleibt = false; d.g.scale.setScalar(1); zeh.set(.1, .12, .17); }); }
/* the head comes up behind everybody, with the duck on it */
async function hoch(zack) { const d = f('DINO'); if (zack) { geduckt(true); d.sofort({ ...HOCH, ...LAUNE.neutral, lookX: -1 }); d.stelle(0); return; } fx.knochen(.8, .1); d.klapper(1); d.setz({ tief: 0 }); await warte(.3); d.setz({ ...HOCH, ...LAUNE.neutral, lookX: -1 }); await warte(.35); d.impuls({ nod: .08 }); d.klapper(.8); fx.quak(); await warte(.3); }
/* he points at the sign with his claw */
export async function zeigtSchild(zack) { const d = f('DINO'); d[zack ? 'sofort' : 'setz']({ armR: 1.5, foreR: .15, kopf: -.12, lookX: -1, lookY: -.6 }); if (zack) return; fx.knochen(.4, 0); await warte(.4); }
/* One big careful step after the other, up on the plinth. steps of 1/12 s, x, y, z, tief, front foot, rear foot (seen from the body), noise */
const STUFEN = [[4, 1.1, 0, -1.58, .15, [.3, .8], [0, 0]], [3, .95, 0, -1.55, .2, [.5, .56], [-.1, 0], 1], [5, .6, .24, -1.5, .45, [.16, .32], [-.42, -.2]], [3, .5, .5, -1.48, .1, [.1, .06], [-.4, -.1]], [5, .12, .55, -1.4, .25, [-.2, 0], [.1, .55]], [3, .02, .55, -1.38, .4, [-.1, 0], [.12, 0], 1], [3, OBEN.x, OBEN.y, OBEN.z, .2, [.16, .3], [.2, 0]], [3, OBEN.x, OBEN.y, OBEN.z, 0, [0, 0], [0, 0], 1]];
const steht6 = zack => { const d = f('DINO'); d.dreh(-1); d.gestellt = false; d.gehtNicht = true; d.sofort({ x: OBEN.x, y: OBEN.y, lean: 0, ...STEHT }); d.g.position.z = OBEN.z; d.fuss.forEach(q => { q.x = q.y = 0; q.an = true; }); d.koffer.visible = false; if (!Q.koffer) { Q.koffer = put(buehne(), card(.9, .8, k => { k.g.strokeStyle = '#5a3420'; k.g.lineWidth = .045; k.g.beginPath(); k.g.arc(0, .56, .1, 0, Math.PI); k.g.stroke(); k.kurve([[-.38, .06], [.38, .06], [.4, .3], [.36, .58], [-.36, .58], [-.4, .3]], '#a4552f'); for (const s of [-1, 1]) k.rect(s * .22 - .03, .09, .06, .46, '#6b3420', { edge: .012 }); k.cut([[-.12, .2], [.1, .17], [.12, .34], [-.1, .37]], F.gelb, { edge: .014 }); }), .45, .55, -.98); if (!zack) fx.klatsch(); } d.stelle(0); };
export async function aufsteigen6(zack) {
  const d = f('DINO'); if (zack) { geduckt(true); steht6(true); platzDa(true); return; } d.dreh(-1); d.gestellt = true; d.setz({ ...LAUNE.neutral, lookX: -1, armR: .35, foreR: .3 }); let a = [0, d.P.x, d.P.y, d.g.position.z, 0, [0, 0], [0, 0]];
  for (const b of STUFEN) { if (!await lauf(b[0], p => { const e = p * p * (3 - 2 * p), m = i => a[i] + (b[i] - a[i]) * e; d.sofort({ x: m(1), y: m(2), tief: m(4) }); d.g.position.z = m(3); [1, 0].forEach((j, i) => { const u = a[5 + i], v = b[5 + i]; d.fuss[j].x = u[0] + (v[0] - u[0]) * e; d.fuss[j].y = u[1] + (v[1] - u[1]) * e; }); })) return; if (b[7]) { fx.stapf(-.2); d.klapper(1.2); d.spaet.push(0); B.beben(.6); } a = b; }
  steht6(false); platzDa(); d.klapper(1); await warte(.3);
}
/* wohin: umher (looks everywhere but down), schild (bends his neck and reads), hoch (straightens up, a little taller than before) */
export async function dinoBlickt(wohin, zack) {
  const d = f('DINO'), setz = o => d[zack ? 'sofort' : 'setz'](o); if (wohin === 'schild') { setz({ ...LIEST, lookX: -1, lookY: -.8, lid: 0 }); if (zack) return d.stelle(0); fx.knochen(.7, -.2); d.klapper(.7); await warte(.9); for (const [k, x] of [[-.24, -1], [-.1, 1], [-.26, -1], [-.12, 1]]) { setz({ kopf: k, lookX: x }); await warte(.24); } return; }
  if (wohin === 'hoch') { setz({ ...STEHT, hals: -.2, hals2: -.1, kopf: .1, lookY: 0, lookX: 1, lid: .12, browY: .1 }); if (zack) { d.g.scale.setScalar(1.05); return d.stelle(0); } fx.knochen(.7, -.2); await lauf(6, p => d.g.scale.setScalar(1 + .05 * p)); return; }
  if (wohin === 'zahl') return setz({ lookX: -1, lookY: -.7, kopf: -.12, lid: .3 }); if (wohin === 'runter') return setz({ lookX: -1, lookY: -.5, lid: .1 });
  if (zack) return; for (const [k, l, h] of [[.18, 1, .06], [.05, -1, -.12], [.2, -1, .1]]) { d.kopfRum = l > 0 ? -1 : 1; setz({ kopf: k, hals: -.3 + h, lookX: -l }); d.klapper(.6); fx.knochen(.4, 0); await warte(.38); } d.kopfRum = 1; setz({ ...STEHT, lookX: -1 });
}

/* ---------- slips, net, the big shadow, hand in hand ---------- */
const ZETTEL = { 'BRÖMMEL': ['body', .28, 1.62, .34], STATUE: ['body', 0, 1.7, .5], ZAHL: ['body', .2, 1.45, .36], MAMA: ['body', -.18, .62, .3], HELD: ['body', .2, 1.05, .34], KOWALKE: ['body', .25, 1.3, .4], MUTTER: ['body', .25, 1.5, .34], DINO: ['hals', .12, .34, .4] };
export async function nummernzettel(wer, nr, zack) {
  const g = f(wer), [teil, x, y, z] = ZETTEL[wer] ?? ['body', 0, 1.2, .4], gross = wer === 'DINO', m = card(.9, .8, k => { if (gross) { k.line([[-.3, .76], [0, .56], [.3, .76]], '#7d3f24', .03); } k.cut([[-.32, .06], [.32, .07], [.31, .52], [.2, .62], [-.2, .62], [-.32, .52]], F.gelb, { edge: .035 }); k.dot(0, .54, .035, TU); k.text(String(nr), 0, .17, String(nr).length > 2 ? .27 : .34, F.rot); }, { px: 200, glow: '#ffffff', glowI: .2 }); anFigur(g[teil], m, x, y - .3, z);
  if (gross) { m.scale.setScalar(1.35); const s = () => { m.rotation.z = -g.hals.rotation.z; m.scale.x = 1.35 * g.richtung; }; s(); schweben.add(s); } else m.rotation.z = .08 - (nr % 3) * .08; if (zack) return; const v = m.scale.y; fx.klatsch(); g.impuls({ sq: -.05 }); for (const s of [1.5, .9, 1]) { m.scale.setScalar(v * s); await warte(TAKT); }
}
function kescherKarte() { return card(2, 3.3, k => { k.kurve([[-.05, .1], [.05, .1], [.045, 1.9], [-.045, 1.9]], '#b98b52', { edge: .03 }); const G = k.g; k.kurve([[-.5, 2.36], [.5, 2.36], [.38, 2.9], [.2, 3.2], [-.12, 3.22], [-.4, 2.86]], 'rgba(255,250,235,.96)', { edge: 0, shade: .12 }); G.save(); G.beginPath(); G.moveTo(-.5, 2.36); G.lineTo(.5, 2.36); G.lineTo(.36, 2.95); G.lineTo(.1, 3.22); G.lineTo(-.16, 3.2); G.lineTo(-.42, 2.86); G.clip(); for (let i = -8; i < 9; i++) { k.line([[i * .13, 2.2], [i * .13 + .5, 3.3]], '#5d8a8c', .022); k.line([[i * .13, 2.2], [i * .13 - .5, 3.3]], '#5d8a8c', .022); } G.restore(); G.strokeStyle = F.pappe; G.lineWidth = .13; G.beginPath(); G.ellipse(0, 2.3, .53, .2, 0, 0, 7); G.stroke(); G.strokeStyle = '#c93524'; G.lineWidth = .075; G.stroke(); k.line([[0, 1.85], [0, 2.12]], '#8a5a30', .12); }); }
/* the hero calls the numbers from a long list */
export function liste(zack) { const h = f('HELD'), m = card(.95, 1.5, k => { k.cut([[-.36, .05], [.36, .07], [.35, 1.4], [-.36, 1.38]], '#fffdf6', { edge: .03 }); for (let i = 0; i < 8; i++) { k.text(String(i + 1), -.22, 1.18 - i * .145, .1, F.rot); k.line([[-.1, 1.21 - i * .145], [.26, 1.21 - i * .145]], '#8a93a0', .025); } }, { glow: '#ffffff', glowI: .2 }); anFigur(h.body, m, -.62, .85, .4); m.rotation.z = .1; haeltListe(zack); }
export const haeltListe = zack => f('HELD')[zack ? 'sofort' : 'setz']({ armL: -.3, foreL: .5 });
export const kescher = (an, zack) => { const b = f('BRÖMMEL'); for (const k in b.zeigt) b.zeigt[k].visible = an && k === 'kescher'; if (b.block.visible) zurueck.push(() => { b.block.visible = true; }); b.block.visible = false; b[zack ? 'sofort' : 'setz'](an ? { armL: -.3, foreL: -2.3, armR: .3, foreR: .3 } : { armL: -.2, foreL: .25, armR: .3, foreR: .3 }); if (!zack) fx.papier(.6); };
/* Somebody very big with a suitcase: only his shadow falls into the picture, in one piece: horn, duck, neck, suitcase. kommt, nickt (nods slowly and goes to the back of the queue) */
export async function grosser(z, zack) {
  if (zack) return; const halle = B.ortIst() === 'halle', s = halle ? 1 : -1, X = halle ? 5.8 : -7.6; if (z === 'kommt') {
    weg(Q.schatten); ort().schutz = [[X - 1.7, X + 1.7, 3.8, 5.7, -1.2, 4]]; const g = Q.schatten = gruppe(buehne(), s * 13, halle ? 0 : .5, halle ? -1.05 : -2.3), dunkel = m => { Object.assign(m.material, { transparent: true, opacity: .8, alphaToCoverage: false, alphaTest: .1, depthWrite: false }); return m; }, C = '#1a0f24', q = { edge: 0, shade: 0 };
    put(g, dunkel(card(6, 7, k => { k.kurve([[-.9, 0], [1, 0], [1.25, 1.7], [.85, 2.5], [.1, 2.6], [-.7, 2.1], [-.95, 1.1]], C, q); k.kurve([[-.35, 1.9], [.6, 2.3], [.42, 3.4], [.3, 4.25], [-.35, 4.2], [-.28, 3.2]], C, q); k.line([[.5, 2.3], [1.35, 2.35], [1.6, 2.9]], C, .24); /* the suitcase on his shoulder: down there the crowd would hide it */ k.cut([[1.02, 2.95], [2.3, 3.2], [2.14, 4.08], [.86, 3.83]], C, q); k.line([[1.32, 3.9], [1.28, 4.12], [1.66, 4.2], [1.72, 3.98]], C, .09); }, { cast: false })));
    const h = Q.kopfS = gruppe(g, .05, 3.95, .01); put(h, dunkel(card(4.4, 2.8, k => { k.kurve([[-1.55, .52], [-1.5, .2], [-.5, .3], [.3, .08], [.68, .45], [.6, 1.05], [.05, 1.22], [-.5, .92], [-1.1, .86]], C, q); k.cut([[-1.52, .6], [-1.18, .72], [-1.46, 1.35]], C, q); k.cut([[-.62, .85], [-.3, .98], [-.62, 1.3]], C, q); /* horns */
      k.kurve([[-.28, 1.12], [.5, 1.05], [.78, 1.45], [.3, 1.5], [0, 1.42]], C, q); k.kurve([[-.22, 1.2], [.05, 1.25], [.04, 1.75], [-.18, 1.86], [-.34, 1.7]], C, q); k.cut([[-.26, 1.74], [-.62, 1.62], [-.28, 1.56]], C, q); }, { cast: false })), 0, -.45, 0); g.scale.set(halle ? 1 : -1.1, halle ? 1 : 1.1, 1);
    fx.stapf(s); await lauf(8, (p, i) => { g.position.x = s * 13 + (X - s * 13) * p * (2 - p); if (i === 4) fx.stapf(s); }); return; }
  const g = Q.schatten, h = Q.kopfS; if (!g) return; for (const r of [.12, .3, .46, .5, .5, .5, .22, 0, 0, .3, .38, .1, 0]) { h.rotation.z = r; await warte(.1); } fx.stapf(s); await lauf(9, (p, i) => { g.position.x = X + s * 6 * p * p; if (i === 4) fx.stapf(s); }); weg(g); Q.schatten = null; ort().schutz = null;
}
/* Zahl holds up his copy: "Entschuldigung:" and the reason, for the class */
export async function entschuldigung(zack, text = Fl.eigenIst('anzeige').text) {
  const z = f('ZAHL'), px = 300, c = document.createElement('canvas'); c.width = 1.7 * px; c.height = 1.15 * px; const g = c.getContext('2d'); g.scale(px, px); g.fillStyle = F.pappe; g.fillRect(0, 0, 1.7, 1.15); g.fillStyle = '#fffdf6'; g.fillRect(.03, .03, 1.64, 1.09); g.fillStyle = 'rgba(120,160,210,.35)'; for (let y = .42; y < 1.1; y += .13) g.fillRect(.03, y, 1.64, .008); g.fillStyle = TU; g.font = '.15px Bowlby'; g.fillText('Entschuldigung:', .12, .27); Fl.schreibBlock(g, text, .12, .36, 1.46, .68, .3, { farbe: '#8b2a2a', links: true });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.15), new T.MeshStandardMaterial({ map: t, roughness: .9, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .2 })); m.castShadow = true; weg(Q.kopie); Q.kopie = anFigur(z.body, m, .1, 1.72, .6); z[zack ? 'sofort' : 'setz']({ armR: -.4, foreR: -1.5, armL: .4, foreL: 1.5 }); z.liste.visible = false; zurueck.push(() => { z.liste.visible = true; }); if (!zack) { fx.papier(); m.position.y = 1.2; await lauf(3, p => { m.position.y = 1.2 + .52 * p; }); }
}
/* mother and child until the curtain */
export function handinhand(zack) { const m = f('MUTTER'), h = f('HELD'), s = h.Z.x > m.Z.x ? 1 : -1, x = m.Z.x + s * 1.12, w = zack ? 'sofort' : 'setz'; h.g.position.z = m.g.position.z - .02; h[w]({ x, ...(s > 0 ? { armL: -.42, foreL: -.25 } : { armR: .42, foreR: .25 }), lookX: -s, lookY: .5 }); m[w]({ ...(s > 0 ? { armR: .3, foreR: .16 } : { armL: -.3, foreL: -.16 }), lookX: s, lookY: -.4 }); if (!zack) return warte(.5); }

/* ---------- the slip with the name: on the table, then round the neck of the old duck (voegel.js) ---------- */
export async function namenszettel(z, zack, { text = '', wie = 'haengt', hand, ente } = {}) {
  if (z === 'leer') { Fl.eigen('zettel', '', { kopf: '' }); weg(Q.name); Q.name = put(buehne(), klein('zettel', 1.1), -4.7, 1.46, 1.32); Q.name.rotation.set(-.35, 0, .04); return; }
  const o = { hand: hand ?? (wie === 'haengt' ? 'held' : 'kowalke'), rueck: wie === 'dreht' }, m = Q.name ?? (await namenszettel('leer', true), Q.name); if (!zack && wie !== 'haengt') { m.b = 1.1; await wechsle('zettel', m, text, o, wie); } else Fl.eigen('zettel', text, o);
  const fertig = () => { m.removeFromParent(); ente.hals.add(m); m.position.set(0, -.22, .12); m.rotation.set(0, 0, -.03); }; if (!ente) return; if (zack) return fertig(); const a = m.position.clone(), b = ente.hals.getWorldPosition(m.position.clone()); fx.wusch(0); await lauf(5, p => { m.position.set(a.x + (b.x - a.x) * p, a.y + (b.y - .3 - a.y) * p + Math.sin(p * Math.PI) * .7, a.z + (b.z + .14 - a.z) * p); m.rotation.z = Math.sin(p * 9) * .3; }); fertig(); fx.klatsch(); fx.quak();
}
/* a small table with folding legs, for the queue in the hall; the one at the door belongs to the place */
export function klapptisch(x, z) { weg(Q.tisch); Q.tisch = put(buehne(), card(2.2, 1.3, k => { for (const s of [-1, 1]) k.line([[s * .72, .06], [-s * .4, .92]], '#8a93a0', .075); k.rect(-.95, .9, 1.9, .14, '#a06a3c', { edge: .04 }); k.rect(.1, 1.03, .5, .13, F.gelb, { edge: .025 }); k.text('1', .35, 1.045, .11, F.rot); }), x, 0, z); }
