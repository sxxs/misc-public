// Episode 7: the birds inside the museum. Forty sparrows on one mother, a hall full of birds (painted on two sheets that hop in turns), all of them leaving at once, and single ones in hair, on hats and on hooks.
// Every function takes zack: the final state at once. What is drawn hangs in one group or on a figure and is taken away with every change of place.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import { ARTEN, beinchen, malBild } from './voegel.js';
import { feder } from './fremder.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, TU = F.tusche, f = n => B.fig[n]; let G = null, Q = {}, koerper = [], zurueck = [];
const buehne = () => (G ??= gruppe(B.szene())), an = (p, m, x, y, z) => { put(p, m, x, y, z); koerper.push(m); return m; };
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } for (const m of koerper) { m.removeFromParent(); dispose(m); } koerper = []; zurueck.forEach(z => z()); zurueck = []; Q = {}; });
/* what sits on a head belongs to it: speech bubbles keep off */
export const hoeher = (n, h) => { const a = f(n), alt = a.scheitel; a.scheitel = Math.max(alt, h); zurueck.push(() => { a.scheitel = alt; }); };
const lauf = async (n, g) => { const alt = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== alt) return false; } return true; };

/* small ones of its own: [width, height, how it is drawn] */
const spatz = zu => k => { beinchen(k, 0, .16, '#a5621c'); k.kurve([[-.42, .3], [-.2, .12], [.14, .12], [.3, .36], [.14, .56], [-.16, .5]], '#a8743f', { edge: .035 }); k.kurve([[-.34, .34], [-.12, .2], [.1, .3], [-.06, .46]], '#6d4325', { edge: .02 }); k.kurve([[-.04, .14], [.2, .16], [.24, .36], [.06, .38]], '#ecd9b4', { edge: 0 }); k.kurve([[.02, .4], [.3, .36], [.4, .56], [.28, .74], [.06, .7]], '#b98450', { edge: .035 }); k.kurve([[.04, .6], [.34, .62], [.26, .76], [.08, .74]], '#6d4325', { edge: 0 }); k.cut([[.36, .56], [.52, .5], [.36, .46]], '#3a2a22', { edge: .015 }); if (zu) k.line([[.2, .56], [.3, .56]], TU, .025); else { k.dot(.25, .57, .05, '#fff'); k.dot(.265, .57, .032, TU); } };
const EIGENE = {
  spatz: [1.1, .85, spatz(false)],
  blau: [1.5, 1.15, k => { k.kurve([[-.6, .34], [-.3, .16], [.16, .14], [.4, .42], [.2, .72], [-.2, .64]], '#2f7fd0', { edge: .04 }); k.kurve([[-.5, .4], [-.2, .24], [.1, .36], [-.1, .56]], '#1d558f', { edge: .02 }); k.kurve([[-.02, .16], [.28, .2], [.32, .44], [.08, .46]], F.gelb, { edge: 0 }); k.kurve([[.04, .5], [.42, .46], [.54, .74], [.36, .98], [.06, .9]], '#3f97e6', { edge: .04 }); for (const x of [.12, .24, .34]) k.line([[x, .94], [x - .08, 1.09]], '#2f7fd0', .045); k.kurve([[.2, .56], [.46, .54], [.48, .72], [.24, .76]], '#fff', { edge: 0 }); k.cut([[.48, .7], [.7, .62], [.48, .56]], '#f08a24', { edge: .02 }); k.dot(.34, .68, .055, TU); k.dot(.355, .695, .018, '#fff'); }],
  gelb: [1.2, 1, k => { k.kurve([[-.48, .34], [-.24, .14], [.14, .12], [.34, .38], [.16, .62], [-.16, .58]], '#f2b52c', { edge: .035 }); k.kurve([[-.4, .36], [-.14, .22], [.1, .32], [-.06, .5]], '#c98a12', { edge: .02 }); k.kurve([[.02, .42], [.34, .4], [.44, .62], [.3, .82], [.04, .76]], F.gelb, { edge: .035 }); k.cut([[.4, .62], [.6, .54], [.4, .48]], F.rot, { edge: .018 }); k.dot(.28, .62, .05, '#fff'); k.dot(.295, .62, .032, TU); }],
  /* on the wing, two pictures: wings up and down */
  ...Object.fromEntries([['weiss', F.creme, '#cfd6da', '#3f7d4a'], ['braun', '#b5702a', '#7a4318', '#c9682a'], ['grau', '#8a9fb5', '#5c6f88', '#6b7fa0'], ['spatzflug', '#a8743f', '#6d4325', '#b98450']].flatMap(([n, c, c2, kopf]) => [0, 1].map(u => [n + u, [2, 2, k => { const s = u ? 1 : -1, y = 1; k.kurve([[-.1, y], [.3, y], [.02, y + s * .5], [-.4, y + s * .88], [-.52, y + s * .5]], c2, { edge: .035 }); k.kurve([[-.66, y - .1], [-.3, y - .24], [.3, y - .18], [.44, y + .06], [.1, y + .2], [-.4, y + .1]], c, { edge: .04 }); k.kurve([[.28, y - .1], [.58, y - .06], [.7, y + .16], [.5, y + .3], [.26, y + .18]], kopf, { edge: .035 }); k.cut([[.64, y + .18], [.92, y + .16], [.66, y + .04]], '#f08a24', { edge: .02 }); k.dot(.52, y + .16, .045, '#fff'); k.dot(.535, y + .16, .028, TU); k.kurve([[-.3, y], [.24, y + .02], [.1, y + s * .54], [-.2, y + s * .92], [-.34, y + s * .5]], c, { edge: .035 }); }]])))
};
const bild = a => EIGENE[a] ?? [ARTEN[a][0], ARTEN[a][1], ARTEN[a][4]];
/* birds of one kind share one picture */
const vogelKarte = a => { const m = (Q.muster ??= {})[a] ??= card(...bild(a)), q = new T.Mesh(m.geometry, m.material); q.castShadow = false; return q; };

/* ---------- forty sparrows and one mother. x, y on her body; the last ones find no room and sit at her feet ---------- */
const PLAETZE = [[-.5, 3.62], [-.14, 3.95], [.22, 3.98], [.55, 3.66], [-.62, 2.42], [-.36, 2.5], [.4, 2.5], [.68, 2.4], [-.9, 2.2], [.96, 2.1], [-.98, 1.72], [1.02, 1.62], [-1.12, 1.28], [-.78, 1.42], [-.5, 1.38], [.8, 1.24], [.36, 1.7], [-.2, 1.86], [.1, 1.36], [.56, .96], [-.3, .98], [.14, .8], [-1.06, .74], [-.62, .5], [.42, .42], [.98, .74]];
const FUESSE = [[-1.5, .5], [-1.05, .75], [-.5, .9], [.05, .8], [.55, .95], [1.1, .7], [1.5, .45], [-1.9, .85], [1.95, .85], [-.8, 1.15], [.3, 1.2], [.9, 1.15], [-1.35, 1.1], [2.35, .6]];
export async function spatzen(zack) {
  if (Q.spatzen) return; const m = f('MUTTER'), S = 1.05, g = an(m.body, new T.Group(), 0, 0, 0), alle = Q.spatzen = []; const setze = (p, x, y, z, s) => { const q = put(p, vogelKarte('spatz'), x, y - .08, z); q.scale.set(s * (x > 0 ? -1 : 1), s, 1); q.ziel = [x, y - .08, z]; q.p = alle.length * 1.3; alle.push(q); };
  PLAETZE.forEach(([x, y], i) => setze(g, x, y, .46 + (i % 5) * .015, .5 * S)); FUESSE.forEach(([x, z], i) => setze(g, x, 0, z, (.52 + (i % 3) * .05) * S)); if (zack) return;
  // they come in through the door, one cloud
  alle.forEach((q, i) => { q.ab = 1 + (i * 7 % 13); q.position.x = -9; }); fx.wusch(-1); fx.papier(1); m.setz({ lid: 0, browY: .25, lookX: -1 }); await lauf(20, (p, i) => { for (const q of alle) { const u = Math.max(0, Math.min(1, (i - q.ab) / 7)), e = u * (2 - u), [x, y, z] = q.ziel; q.position.set(-7.5 + (x + 7.5) * e, 3 + (y - 3) * e + Math.sin(e * Math.PI) * 1.1 + (u < 1 ? (i % 2) * .16 : 0), z); q.rotation.z = u < 1 ? .3 : 0; } if (i % 4 === 0) { m.impuls({ sq: -.03, tilt: i % 8 ? .05 : -.05 }); fx.papier(.5); } }); fx.quak?.(); m.setz({ lid: .5, browY: .05 });
}
/* exactly one of them comes back */
export async function einSpatz(zack) {
  const h = f('HELD'), q = an(h.head, vogelKarte('spatz'), .06, 1.76, .2); q.scale.setScalar(.85); Q.einer = q; q.p = 0; hoeher('HELD', 4.35); if (zack) return; const [x, y] = [.06, 1.76]; fx.wusch(-.5); h.setz({ lookX: -1, lookY: 1 }); await lauf(16, (p, i) => { const e = p * (2 - p); q.position.set(x - 3.4 * (1 - e), y + 1.9 * (1 - e) + (p < 1 ? (i % 2) * .16 : 0), .2); q.rotation.z = p < 1 ? -.25 : 0; }); h.impuls({ nod: -.09, sq: -.04 }); fx.piep?.(); h.setz({ lookX: 0, lookY: 1 });
}

/* ---------- the hall: a line under the ceiling, every ledge and the whole floor. Two sheets, one hops while the other sits ---------- */
const BL = { b: 15.6, h: 6.4, z: -2.62, px: 84 }, SORTE = ['ente', 'taube', 'huhn', 'eule', 'ente', 'storch', 'taube', 'pinguin', 'huhn', 'kueken', 'ente', 'taube'];
const leine = x => 4.78 + x * x * .008; function verteile() {
  const L = [], reihe = (y, s, ab, z, L0) => { for (let x = -7.5 + z, i = 0; x < 7.6; x += ab, i++) { const a = L0[(i * 5 + z * 7 | 0) % L0.length]; L.push({ x: x + Math.sin(i * 2.7) * .08, y: typeof y === 'function' ? y(x) : y, s, a }); } };
  reihe(leine, .5, .92, 0, ['taube', 'ente', 'taube', 'huhn', 'eule', 'taube', 'kueken']); reihe(1.5, .56, .98, .4, ['huhn', 'ente', 'taube', 'eule', 'ente', 'kueken', 'huhn']); reihe(.72, .66, 1.02, .1, SORTE); reihe(.34, .78, 1.2, .6, SORTE.slice().reverse()); reihe(.02, .9, 1.36, 0, ['ente', 'huhn', 'taube', 'ente', 'strauss', 'pinguin', 'huhn', 'eule']); return L;
}
/* those who stand on the stage: x, y, z, size, kind */
const VORN = [[-6.1, 0, 2.5, .72, 'huhn'], [-5.05, 0, 2.9, .68, 'ente'], [-4.1, 0, 2.6, .85, 'kueken'], [-3.1, 0, 3, .62, 'taube'], [3.2, 0, 3, .85, 'kueken'], [4.1, 0, 2.8, .66, 'ente'], [5.2, 0, 2.5, .72, 'huhn'], [6.3, 0, 2.2, .85, 'pinguin'], [5.35, 2.18, .15, .62, 'taube']];
function halle() {
  if (Q.halle) return; const L = Q.plan = verteile(), g = Q.halle = gruppe(buehne(), 0, 0, 0); put(g, card(BL.b, BL.h, k => { k.line(Array.from({ length: 40 }, (_, i) => { const x = -7.7 + i * 15.4 / 39; return [x, leine(x) + .02]; }), '#e9dcb4', .035); }, { px: 60, cast: false }), 0, 0, BL.z - .02);
  Q.blatt = [0, 1].map(j => { const m = put(g, card(BL.b, BL.h, k => { for (const [i, v] of L.entries()) if (i % 2 === j) { const [w, h] = ARTEN[v.a], c = malBild(v.a), S = v.s; k.g.save(); k.g.translate(v.x, v.y); k.g.scale(i % 3 ? S : -S, -S); k.g.drawImage(c, -w / 2, -h, w, h); k.g.restore(); } }, { px: BL.px, cast: false }), 0, 0, BL.z + j * .02); return m; });
  Q.vorn = VORN.map(([x, y, z, s, a], i) => { const q = put(g, vogelKarte(a), x, y, z); q.scale.set(x > 0 ? -s : s, s, 1); q.p = i * 2.1; return q; });
}
/* the sheets go up, and in front of them the air is full */
export async function abflug(zack) {
  halle(); const weg = () => { Q.halle.visible = false; Q.flug?.forEach(q => { q.visible = false; }); Q.weg = true; }; if (zack) { federn(true); return weg(); }
  Q.weg = true; const ART = ['weiss', 'braun', 'grau', 'spatzflug'], M = ART.map(a => [0, 1].map(u => vogelKarte(a + u))), g = gruppe(buehne()); Q.flug = Array.from({ length: 64 }, (_, i) => { const m = M[i % 4], q = put(g, new T.Mesh(m[0].geometry, m[0].material), -7 + (i * .618 % 1) * 14, -.6 + (i * .414 % 1) * 3.2, -2.2 + (i % 7) * .72); q.bilder = m.map(x => x.material); q.ab = i * 5 % 17; q.v = .2 + (i * 3 % 7) * .02; q.r = i % 2 ? 1 : -1; const s = .62 + (i * 7 % 5) * .1; q.scale.set(s * q.r, s, 1); q.visible = false; return q; });
  for (const k in B.fig) if (B.fig[k].g.visible) B.fig[k].setz({ lookY: 1, lid: 0, browY: .2 }); fx.trappel?.(); federn(false);
  const alt = Q; for (let i = 1; i <= 42; i++) { const p = i / 42; Q.blatt.forEach((m, j) => { const u = Math.max(0, i - 3 - j * 4); m.position.y = u * u * .012 + (u && i % 2 === j ? .1 : 0); m.rotation.z = u ? Math.sin(i * 1.7 + j) * .008 : 0; m.visible = m.position.y < 7; }); Q.vorn.forEach((q, j) => { const u = Math.max(0, i - 2 - j); q.position.y += u * .035; }); for (const q of Q.flug) { const u = i - q.ab; q.visible = u > 0 && q.position.y < 7.6; if (u <= 0) continue; q.v *= 1.035; q.position.y += q.v; q.position.x += q.r * .07; q.material = q.bilder[(i + q.ab) % 4 < 2 ? 1 : 0]; } if (i % 9 === 1) { fx.wusch(i % 2 ? -.6 : .6); fx.papier(1); } if (i === 8 || i === 20) fx.quak(); await warte(TAKT); if (Q !== alt) return; } weg();
}
/* what is left of them: a dozen feathers come down slowly and stay on the floor */
function federn(zack) { const g = gruppe(buehne()); Q.federn = Array.from({ length: 13 }, (_, i) => { const q = put(g, card(.5, .6, k => feder(k, 0, .08, .44), { cast: false }), -5.6 + (i * .618 % 1) * 11.4, zack ? .03 : 5.4 + (i % 5) * .7, .3 + (i % 5) * .42); q.p = i * 1.9; q.liegt = zack; q.rotation.z = zack ? 1.4 + i : 0; return q; }); }

/* ---------- three in the corridor: the big ones in front of the small one, then the other way round ---------- */
const DREI = [['strauss', -3.05, 1, -2.75, -1.55, 1.02], ['storch', -1.2, 1.35, -.95, -1.55, 1.18], ['kueken', -2.05, .1, -1.95, 1.6, 1.45]];
export async function drei(hinten, zack) {
  Q.drei ??= DREI.map(([a, x, z, , , s], i) => { const q = put(buehne(), vogelKarte(a), x, 0, z); q.castShadow = true; q.scale.setScalar(s); q.p = i * 2.3; return q; }); if (!hinten) return; if (zack) { Q.drei.forEach((q, i) => q.position.set(DREI[i][3], 0, DREI[i][4])); return; }
  fx.trappel?.(); await lauf(14, (p, i) => Q.drei.forEach((q, j) => { const [, x, z, x1, Z] = DREI[j], e = Math.max(0, Math.min(1, p * 1.5 - j * .22)); q.position.set(x + (x1 - x) * e, e > 0 && e < 1 ? (i % 2) * .16 : 0, z + (Z - z) * e); }));
}
/* ---------- three in the cloakroom: they sleep, hung up by their scarves like coats ---------- */
const HAENGER = [[2, 'eule', .92, F.rot], [5, 'huhn', .82, '#2f7f86'], [9, 'ente', .84, F.rot]];
export function haken() {
  if (Q.haken) return; const M = B.st.ort().maentel; Q.haken = HAENGER.map(([i, a, s, c], j) => { const m = M[i], x = m.position.x, [w, h] = ARTEN[a]; m.visible = false; zurueck.push(() => { m.visible = true; }); const g = gruppe(buehne(), x, 4.36, -1.66); put(g, card(w * s + .4, 2.4, k => { k.line([[0, 2.38], [-.24, 1.72]], c, .11); k.line([[0, 2.38], [.24, 1.72]], c, .11); k.line([[0, 2.38], [-.24, 1.72]], 'rgba(255,255,255,.3)', .03); k.g.save(); k.g.translate(0, 1.86); k.g.scale(s, -s); k.g.drawImage(malBild(a), -w / 2, 0, w, h); k.g.restore(); const [ex, ey, r] = { eule: [[-.19, .19], 1.14, .185], huhn: [[.34], 1.24, .085], ente: [[.4], 1.26, .09] }[a]; for (const e of ex) { const X = e * s, Y = 1.86 - (h - ey) * s; k.dot(X, Y, r * s, { eule: '#a5703f', huhn: '#a5521c', ente: '#326b3c' }[a]); k.line([[X - r * s * .8, Y - .01], [X, Y - r * s * .35], [X + r * s * .8, Y - .01]], TU, .03); } }), 0, -2.36, 0); g.p = j * 1.4; return g; });
  Q.zzz = [0, 1, 2].map(i => { const m = put(buehne(), card(.5, .5, k => k.text('z', 0, .12, .4, F.creme), { glow: '#ffffff', glowI: .4, cast: false }), 0, 0, -1.4); m.userData.i = i; return m; });
}
/* ---------- the directors have a bird each: in the hair and on the head ---------- */
export async function frisur(weg, zack) {
  if (weg) { const L = Q.frisur ?? []; Q.frisur = null; if (zack) { L.forEach(q => { q.visible = false; }); return; } lauf(16, p => L.forEach((q, i) => { q.position.y += .1 + p * .5; q.position.x += .07 * (i ? 1 : -1); q.rotation.z = Math.sin(p * 30) * .2; })).then(() => L.forEach(q => { q.visible = false; })); return; }
  if (Q.frisur) return; const a = an(f('SCHACHT').head, vogelKarte('blau'), .02, 1.72, .2), b = an(f('MAMA').head, vogelKarte('gelb'), .04, 2.24, .14); a.scale.setScalar(.92); b.scale.setScalar(.8); Q.frisur = [a, b]; hoeher('MAMA', 4.35); a.p = 0; b.p = 2;
}

export async function voegel(z, zack) { if (z === 'halle') return halle(); if (z === 'abflug') return abflug(zack); if (z === 'drei' || z === 'nachhinten') return drei(z === 'nachhinten', zack); if (z === 'haken') return haken(); if (z === 'spatzen') return spatzen(zack); }

B.schritte.add(n => {
  if (Q.blatt && !Q.weg) { Q.blatt.forEach((m, j) => { m.position.y = n % 16 === j * 8 || n % 16 === j * 8 + 1 ? .05 : 0; }); for (const q of Q.vorn) q.rotation.z = Math.sin(n * .12 + q.p) * .035; }
  for (const q of Q.spatzen ?? []) if (q.position.x === q.ziel[0]) q.position.y = q.ziel[1] + ((n + (q.p * 10 | 0)) % 23 < 2 ? .06 : 0); for (const q of Q.drei ?? []) q.rotation.z = Math.sin(n * .11 + q.p) * .022; for (const q of Q.frisur ?? []) q.rotation.z = (n + q.p * 9) % 34 < 4 ? .16 : Math.sin(n * .1 + q.p) * .04;
  if (Q.haken) { Q.haken.forEach(g => { g.rotation.z = Math.sin(n * .06 + g.p) * .035; }); Q.zzz.forEach(m => { const p = (n * .022 + m.userData.i / 3) % 1, g = Q.haken[m.userData.i]; m.position.set(g.position.x + .5 + p * .35, 3.6 + p * .75, -1.35); m.scale.setScalar(.45 + p * .8); m.visible = p < .92; }); }
  for (const q of Q.federn ?? []) if (!q.liegt) { q.position.y -= .075; q.position.x += Math.sin(n * .16 + q.p) * .05; q.rotation.z = Math.sin(n * .16 + q.p) * .9; if (q.position.y < .04) { q.position.y = .03; q.liegt = true; } }
});
/* what there is of them, for the test that resumes everywhere */
export const zustand = () => ({ spatzen: Q.spatzen?.length ?? 0, einer: +!!Q.einer, halle: +!!(Q.halle && !Q.weg), federn: Q.federn?.length ?? 0, drei: (Q.drei ?? []).map(q => q.position.x.toFixed(1)).join('/'), haken: Q.haken?.length ?? 0, frisur: +!!Q.frisur });
