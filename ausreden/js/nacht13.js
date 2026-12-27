// Episode 13: the evening and the night on the street of act 2. The circle of chairs round the glowing cone, the box that counts the attempts, the hatch of the van, the light of each picture. The inside of the van, the tent of the blanket and the close-ups: innen13.js; the figures: figuren13.js.
// Every picture has less light than the one before. At night there are four lights only: faces, the red lamp, the cone, the typed line. In the end a small amber one, which is never green.
// The state of the scene is kept by regie13.js; every setter here is a state, with zack at once, without a sound and without a promise.
import { card, put, gruppe, reseed } from './papier.js';
import { rund, innen, boden, hof, hell, klar, halme, streu } from './pappe11.js';
import { LEUTE, rueckenBild, kopfHinten, rumpfBild, kopfOhne, gesichtBild, armBild } from './leute11.js';
import { vonHinten, vonVorn } from './kino12.js';
import { waffelBild } from './wagen.js';
import { innen13, kreisSchatten, X13, NAH_X, BANK, DECKE } from './innen13.js';
import { schaum13 } from './figuren13.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import * as B from './buehne.js';

export { X13 };
const TAKT = 1 / 12, MITTE = { x: .6, z: 3.6 };
/* where things and people are. kasten: the three windows; mund: where a mouth is that somebody wants to cover */
export const PLATZ13 = { kreis: MITTE, sitze: { links: [[-4.75, 2.7], [-4.35, 3.4], [-3.8, 4.1]], rechts: [[5.35, 2.9], [5.05, 3.8]] }, gras: 4, bank: BANK, decke: DECKE, zettel: [-3.76, 3.02, -1.2], kasten: [4.42, 2.6, 0] };
export const SCHUSS13 = {
  kreis13: [.5, 7.2, 16.4, .5, 2.5, 1.5], paar13: [.75, 3.3, 12.2, .75, 3.0, 1], stuhl13: [4.5, 3.2, 12.8, 4.5, 2.95, .6], socken13: [NAH_X, 1.9, 7.4, NAH_X, 1.55, 0], schuhe13: [NAH_X, 1.9, 7.4, NAH_X, 1.55, 0], klappe13: [-2.6, 3.9, 11.9, -2.6, 3.35, 0],
  bank13: [X13 - .05, 2.55, 9.1, X13 - .05, 2.4, 0], decke13: [X13 - .42, 1.95, 6.6, X13 - .42, 1.95, 0], wache13: [-7.9, 4.2, 31, -7.75, 5.15, 0], kasten13: [4.85, 4.05, 7.9, 4.85, 4.1, -.6]
};
for (const n in SCHUSS13) SCHUSS13[n].name = n;
/* who is in the picture; Q: the state of the scene */
export const NUR13 = Q => ({
  paar13: Object.fromEntries(['HELD', 'BRÄUTIGAM', 'OPA', 'LEHNE'].map(n => [n, () => { const p = Q().platz[n] ?? null; return n === 'LEHNE' && p && Math.abs(p.x - 2.35) < .3 ? { x: 5, z: .2 } : n === 'BRÄUTIGAM' && p?.z === 3 ? { x: 2.6, z: 1 } : p; /* both already have their places at the circle, where they would cover the lamp and the others here */ }])), stuhl13: { LEHNE: () => Q().platz.LEHNE ?? null }, socken13: {}, schuhe13: {}, kasten13: {}, wache13: {},
  bank13: { HELD: () => BANK.HELD, OPA: () => BANK.OPA }, decke13: { HELD: () => DECKE.HELD, OPA: () => DECKE.OPA }, klappe13: Object.fromEntries(['KURZ', 'LEHNE', 'BRÄUTIGAM'].map(n => [n, () => Q().platz[n] ?? null]))
});
export const NAH13 = ['paar13', 'stuhl13', 'socken13', 'schuhe13', 'klappe13', 'bank13', 'decke13', 'wache13', 'kasten13'], INNEN13 = ['bank13', 'decke13'];

/* ---------- the light ---------- */
const LICHT = {
  abend: { himmel: ['#ffe9d2', '#e2b48c', 2.1], warm: ['#ffc088', 16, 2.6, 3.4, 5.6], kalt: ['#c4c8f0', 6, -3.8, 5, 3.6], spot: ['#ffcf90', 24] },
  abendkreis: { himmel: ['#f4d6cc', '#c0909a', 1.9], warm: ['#ffd2a0', 15, .2, 1.8, 5.0], kalt: ['#c4c8f0', 6, -3.8, 5, 3.6], spot: ['#ffcf90', 16] },
  nacht: { himmel: ['#c3ccff', '#6f74a8', 1.5], warm: ['#ffd9a0', 12, -.4, 2.2, 5.4], kalt: ['#ff6a50', 3.2, 2.6, 5.6, 3.6], spot: ['#e2e2ff', 14] },
  kreis: { himmel: ['#bcc6fa', '#6a6fa4', 1.35], warm: ['#ffc070', 26, 0, 1.9, 4.6], kalt: ['#ff6a50', 3.6, 2.6, 5.6, 3.4], spot: ['#ffe2b8', 12] },
  bank: { himmel: ['#cfcdf4', '#8f7688', 1.28], warm: ['#ffc37a', 13, .6, 2.3, 3.6], kalt: ['#8fa6ff', 6, -3.4, 3.4, 2.6], spot: ['#ffe6c4', 12] },
  banknacht: { himmel: ['#8f97dc', '#54466e', .82], warm: ['#ffb866', 9, .5, 1.5, 2.6], kalt: ['#8fa6ff', 5, -3.2, 3.2, 2.6], spot: ['#ffd9b0', 5] },
  decke: { himmel: ['#aab4ee', '#6a5a86', 1.0], warm: ['#ffb866', 11, .45, .95, 1.9], kalt: ['#8fa6ff', 9, -2.9, 2.6, 2.4], spot: ['#ffe0b8', 9] },
  wache: { himmel: ['#b6c0f8', '#6a71aa', 1.45], warm: ['#ff6a50', 6, 9.4, 5.2, 1.6], kalt: ['#8fa0ff', 3, -6, 5, 5], spot: ['#c9d0ff', 4] },
  kabine: { himmel: ['#e6e4fa', '#a994a4', 1.9], warm: ['#ffd9a0', 12, 2, 3.4, 4.2], kalt: ['#a9b8ff', 6, -3.8, 4, 3.6], spot: ['#ffe9c8', 14] },
  nah: { himmel: ['#fff2e0', '#d8b8a0', 2.3], warm: ['#ffc07a', 8, 1.6, 2.6, 3.6], kalt: ['#c4c8f0', 4, -3, 3, 3], spot: ['#ffe2b0', 16] }, nahnacht: { himmel: ['#d9dcff', '#9088b0', 1.9], warm: ['#ffc37a', 8, 1.4, 2.0, 3.4], kalt: ['#8fa6ff', 5, -3, 3, 3], spot: ['#f0e6ff', 12] }
};
let grund = null;
/* the light of a picture. Asked for after the shot, because every shot puts back the light of the hour. name: of the light, or of a shot */
const FUER = { kreis13: 'kreis', paar13: 'nacht', klappe13: 'nacht', ampel11: 'nacht', buch12: 'nacht', bank13: 'bank', decke13: 'decke', wache13: 'wache', kabine11: 'kabine', huhn11: 'kabine', zettel11: 'kabine', stuhl13: 'kreis', socken13: 'nahnacht', schuhe13: 'nahnacht', kasten13: 'nacht' };
export function licht13(name, spaet) { // spaet: the last scene, after the lamps are out
  const o = B.st.ort(); if (!o?.licht) return; let n = FUER[name] ?? name; if (spaet && n === 'bank') n = 'banknacht'; if (o.zeit !== 'nacht') n = { kreis: 'abendkreis', nacht: 'abend', nahnacht: 'nah' }[n] ?? n; const L = LICHT[n]; if (!L || o.zeit !== 'nacht' && n === 'kabine') return; Object.assign(o.licht, JSON.parse(JSON.stringify(L))); grund = o.licht.warm[1]; o.licht13 = n;
}
/* what no strip and no bubble may cover, in the measures of regie11.js: x0, x1, y0, y1, z, weight */
export const schutz13 = Q => { const s = Q.schuss, L = []; if (['ampel11', 'kreis13'].includes(s)) L.push([4.0, 4.8, 1.9, 3.3, -.5, 10]); if (s === 'kreis13') L.push([MITTE.x - .75, MITTE.x + .75, .3, 2.6, MITTE.z, 8]); if (s === 'ampel11') L.push([3.9, 6.1, 4.6, 5.65, -.5, 14]); if (s === 'paar13' || s === 'kreis13') L.push([2.65, 3.75, 4.75, 5.85, -.6, 12]); if (s === 'kasten13') L.push([3.2, 6.1, 1.4, 5.7, -.5, 40]); if (s === 'socken13') L.push([NAH_X - 1.3, NAH_X + 1.3, 0, 1.8, 0, 40]); if (s === 'schuhe13') L.push([NAH_X - 1.8, NAH_X + 1.8, 0, 2.3, 0, 40]);
  if (s === 'bank13') { L.push([X13 + 1.25, X13 + 3.6, 1.7, 3.1, -1, 6], [X13 - 3.3, X13 - 1.25, 3.05, 4.3, -.9, 14], [X13 - 1, X13 + .8, 2.5, 3.6, 0, 6], [X13 - 2.9, X13 - 1.5, 1.4, 2.7, .1, 60]); } if (s === 'decke13') L.push([X13 - 2.7, X13 - 1.4, 1.2, 2.5, .1, 90], [X13 - .45, X13 + .75, .35, 1.2, .4, 20]); if (s === 'wache13') L.push([-17.6, 3.8, .4, 6, 0, 8]); if (s === 'klappe13') L.push([-4.8, -2.8, 2.0, 3.9, -1.1, 14]); return L; };

/* somebody on a chair, from behind; denkt: his head leans on his hand */
function sitztDa(k, i, x, y, denkt) {
  if (!denkt) return rueckenBild(k, i, x, y, true); const L = LEUTE[i], { b, B } = L, s = i % 2 ? 1 : -1, q = P => P.map(([a, c]) => [x + a, y + c]);
  for (const z of [-1, 1]) k.kurve(q([[z * .5, -1.0], [z * .78, -.7], [z * .8, -.3], [z * .62, -.22], [z * .44, -.6]]), L.t, { edge: .03 }); k.kurve(q([[s * .5, -.5], [s * .86, -.42], [s * .74, -.02], [s * .56, .32], [s * .34, .28]]), L.c2, { edge: .03 }); k.ell(x + s * .47, y + .3, .14, .13, L.h, { edge: .026, n: 11 });
  k.kurve(q([[-B, -1.0], [B, -1.0], [B, -.7], [b, -.24], [b * .5, -.02], [-b * .5, -.02], [-b, -.24], [-B, -.7]]), L.c); k.line(q([[0, -.24], [0, -.95]]), L.c2, .024); const G = k.g; G.save(); G.translate(x + s * .04, y - .08); G.rotate(-s * .2); kopfHinten(k, i, 0, 0); G.restore();
}

export function nacht13(ort) {
  if (ort.nacht13) return ort.nacht13; const g = ort.g, N = {}, Z = { kreis: false, eng: 0, denken: false, kreuze: 0, pfeile: [0, 0], luke: 'auf', bett: 'aus', blinkt: false, lampe: false, zettel: false, putzt: false, grillen: false, schuss: '' }; let nr = 0; const dunkel = ort.zeit === 'nacht', I = innen13(g); I.tag(dunkel);

  /* ---------- the circle ---------- */
  const vorher = new Set(); ort.g.traverse(m => vorher.add(m)); // what the street had before this evening, for `rest`
  reseed(1950); const K = gruppe(g), VORN = [[6, -2.85], [9, 2.35], [5, 3.6]] /* the gap in the middle belongs to those who act */, vorn = [false, true].map(d => { const m = put(K, card(9, 3.1, k => { VORN.forEach(([i, x], j) => { sitztDa(k, i, x - .5, 1.5, d); vonHinten(k, x - .5, j); }); }, { px: 100, cast: false }), .5, 0, 5.0); return m; });
  const hinten = put(K, card(11, 1.7, k => { for (const [i, x] of [-3.9, -2.55, -.1, 1.75, 3.55, 4.6].entries()) vonVorn(k, x - .5, 0, i, .96); }, { px: 90, cast: false }), .5, 0, .2);
  /* the two Lehne has to do with, in stuhl13: one of them is always askew */
  const paar = [6.35, 2.75].map((x, i) => { const q = gruppe(K, x, 0, 1.5); put(q, card(1.4, 1.7, k => vonVorn(k, 0, 0, 1 + i, 1.12), { px: 130, cast: false })); return q; });
  /* the five at the sides: one card for each side, drawn as the camera of kreis13 sees them. As living people they were 25 cards */
  const [cx, cy, cz] = SCHUSS13.kreis13, ZM = 3.4, seite = (S, i0, denkt) => { const m = (S[0][0] + S.at(-1)[0]) / 2, l = i0 === 0; return put(K, card(4.2, 3.7, k => { S.map((p, j) => [...p, i0 + j]).sort((a, b) => a[1] - b[1]).forEach(([x, z, i]) => { const s = (cz - ZM) / (cz - z), G = k.g, d = l ? 1 : -1; G.save(); G.translate(cx + (x - cx) * s - m, cy - cy * s + .6); G.scale(s, s);
    rumpfBild(k, i, 0, 1.52, 3); G.save(); G.translate(.03 * d, 1.54); G.rotate(-.05 * d); kopfOhne(k, i, 0, 0); gesichtBild(k, i, 0, 0, l ? 'r' : 'l', false, denkt ? 'zu' : 'laechel'); G.restore(); armBild(k, i, 0, 1.5, denkt ? [.14, .08] : [.56, -.3]); G.restore(); }); }, { px: 100, cast: false }), m, -.6, ZM); };
  const SEITEN = [[PLATZ13.sitze.links, 0], [PLATZ13.sitze.rechts, 3]].map(([S, i]) => [seite(S, i, false), seite(S, i, true)]), seiteX = SEITEN.map(q => q[0].position.x), denkt = [false, false];
  const wa = gruppe(K, MITTE.x, 0, MITTE.z), wk = put(wa, card(1.7, 2.0, waffelBild, { px: 190, cast: false, glow: '#ffffff', glowI: dunkel ? .6 : .34 }), 0, -.14, 0); wk.material.color.setScalar(.34); wk.scale.setScalar(.98); wk.rotation.z = .03;
  const hofK = put(wa, hof(1.9, '255,196,110', dunkel ? .7 : .45), 0, 1.1, -.06), schein = boden(K, 9.4, 4.6, k => { const G = k.g; G.save(); G.translate(0, 2.3); G.scale(1, .46); const l = G.createRadialGradient(0, 0, .2, 0, 0, 4.4); l.addColorStop(0, `rgba(255,206,120,${dunkel ? .8 : .5})`); l.addColorStop(.4, `rgba(255,176,90,${dunkel ? .36 : .22})`); l.addColorStop(1, 'rgba(255,170,90,0)'); G.fillStyle = l; G.fillRect(-5, -5, 10, 10); G.restore(); }, MITTE.x, MITTE.z + 2.3, .03); klar(schein); hell(schein); Object.assign(schein.material, { transparent: true, alphaTest: 0, depthWrite: false }); schein.renderOrder = 1;
  put(wa, card(1.2, .34, k => { for (let i = 0; i < 9; i++) k.cut([[-.5 + i * .11, 0], [-.4 + i * .11, 0], [-.46 + i * .115, .14 + (i % 3) * .06]], dunkel ? '#6f8f62' : '#8fa24a', { edge: 0, shade: 0 }); }, { px: 120, cast: false }), 0, 0, .06);
  /* what is left of it in the picture of the two: light from below and two heads at the edge */
  const R = gruppe(g, .55, 0, 3.4), lichtRand = put(R, hof(4.6, '255,186,100', dunkel ? .5 : .28), 0, -.75, 0); lichtRand.scale.y = .4; put(R, card(9, 2.6, k => { [[7, -3.05], [9, 3.2]].forEach(([i, x]) => sitztDa(k, i, x, 1.2, false)); }, { px: 100, cast: false }), 0, -1.32, .4);
  /* grass before the feet of the bridegroom, so that his socks stay a surprise. At night everybody has seen them */
  const halm = put(g, card(2.0, .74, k => { for (let i = 0; i < 44; i++) { const x = -.94 + (i * .618 % 1) * 1.88, h = Math.sqrt(1 - x * x / .95) * streu(.42, .7) + .06; k.cut([[x - .075, 0], [x + .075, 0], [x + streu(-.12, .12), h]], ['#8a9a46', '#7c8d40', '#97a552'][i % 3], { edge: 0, shade: 0 }); } }, { px: 110, cast: false }), 1.84, -.04, 1.42);
  N.halm = (x, z) => halm.position.set(x, -.04, z);
  /* and from very far away */
  const W = gruppe(g, 1.7, .1, 4.2); hell(put(W, card(5, 3, k => kreisSchatten(k, 0, 1.1, .82), { px: 100, cast: false }), 0, -.95, 0)); { const m = W.children[0].material; m.transparent = true; m.alphaTest = 0; m.depthWrite = false; }
  /* dark grass in front, where the meadow ends */
  hell(put(W, card(46, 3.6, k => { const G = k.g; G.fillStyle = '#101b2e'; G.fillRect(-23, 0, 46, 3.02); for (let x = -23; x < 23; x += .16) { const h = streu(3.12, 3.5); G.beginPath(); G.moveTo(x - .1, 3); G.lineTo(x + streu(-.1, .1), h); G.lineTo(x + .1, 3); G.fill(); } }, { px: 44, cast: false }), -9, -3.95, 1.6));
  /* the picture looks a little up, so the sky needs one more strip */
  hell(put(W, card(46, 5, k => { k.flat(-23, 0, 46, 5, '#000630'); for (let i = 0; i < 60; i++) k.dot(-22 + (i * .618 % 1) * 44, .3 + (i * .37 % 1) * 4.4, .02 + (i % 3) * .012, 'rgba(170,180,215,.7)'); }, { px: 40, cast: false, solid: true }), -10, 11.1, -7.65));
  /* red on every roof, from the right */
  const kante = put(gruppe(g, -7.3, 0, -.86), card(21, 5.4, k => { const x = q => q + 7.3, s = (P, w = .05) => { k.line(P.map(([a, b]) => [x(a), b]), 'rgba(255,72,44,.28)', w * 2.4); k.line(P.map(([a, b]) => [x(a), b]), 'rgba(255,104,72,.9)', w); }; for (const P of KANTEN) s(P); }, { px: 80, cast: false })); hell(kante); kante.material.transparent = true; kante.material.alphaTest = 0; kante.material.depthWrite = false;

  const auf = () => { const e = Z.eng, k = Z.schuss === 'kreis13'; K.visible = Z.kreis && (k || Z.schuss === 'stuhl13'); wa.visible = hinten.visible = k; for (const q of paar) q.visible = !k; henne.visible = k; if (ort.huhn11) ort.huhn11.g.visible = !k; R.visible = Z.kreis && Z.schuss === 'paar13'; halm.visible = !dunkel && ['paar13', 'kreis13'].includes(Z.schuss); W.visible = kante.visible = Z.schuss === 'wache13'; ort.wagen.waffel.visible = !Z.kreis; vorn[0].visible = k && !Z.denken; vorn[1].visible = k && Z.denken; for (const v of vorn) v.position.z = 5.0 - e * .2; hinten.position.z = .2 + e * .12; };
  const setzLeute = () => SEITEN.forEach((q, i) => { const k = Z.schuss === 'kreis13'; q[0].visible = k && !denkt[i]; q[1].visible = k && denkt[i]; for (const m of q) m.position.x = seiteX[i] + (i ? -1 : 1) * Z.eng * .22; });
  N.kreis = (an, eng = 0, zack) => { const enger = an && Z.kreis && eng > Z.eng; Z.kreis = !!an; Z.eng = an ? Math.max(0, Math.min(2, eng)) : 0; if (!an) Z.denken = false; denkt.fill(Z.denken); setzLeute(); auf(); if (zack || !enger) return; const ich = ++nr; fx.scharren(-.2); return (async () => { for (const y of [.05, 0, .03, 0]) { if (ich !== nr) return; for (const v of vorn) v.position.y = y; await warte(TAKT); } fx.scharren(.25); })(); };
  /* chin into the hand, one after the other */
  N.denken = (an, zack) => { Z.denken = !!an; if (zack || !an) { nr++; denkt.fill(Z.denken); setzLeute(); return auf(); } const ich = ++nr; return (async () => { for (let i = 0; i < 3; i++) { if (ich !== nr) return; if (i === 1) auf(); else { denkt[i / 2] = true; setzLeute(); } fx.wolle?.(.3, -.5 + i * .5); await warte(.25); } })(); };
  /* Lehne puts one chair straight, the next one is askew. p: 0 askew, 1 straight, 2 the other one askew */
  let wackel = 0; N.gerade = (p, zack) => { Z.gerade = p; paar[0].rotation.z = p ? 0 : -.2; paar[1].rotation.z = p === 2 ? .2 : 0; wackel = zack || !p ? 0 : 5; if (!zack) (p === 2 ? fx.knarz : fx.klack)?.(p === 2 ? -.3 : .3); }; N.stuhlX = i => paar[i].position.x;

  /* the sleeping hen behind its window, one card instead of eight: from here one cannot tell */
  const henne = put(g, card(.9, .9, k => { k.kurve([[-.28, .06], [.3, .06], [.36, .34], [.16, .46], [-.1, .4], [-.3, .5], [-.36, .26]], '#fffaf0', { edge: .03 }); k.ell(.12, .5, .15, .15, '#fffaf0', { edge: .026 }); k.kurve([[.02, .62], [.2, .62], [.18, .72], [.1, .68], [.04, .74]], '#e2574c', { edge: 0 }); k.cut([[.26, .52], [.36, .47], [.25, .45]], '#f0a63a', { edge: 0 }); k.line([[.12, .52], [.2, .51]], '#4a3a30', .02); }, { px: 130, cast: false }), -.93, 1.98, -1.2);

  /* ---------- the box counts: three round windows on top of each other, a cross falls into each one that is used up ---------- */
  const kg = ort.kasten.g, S = gruppe(kg, .52, 1.22, .12), Y = i => 1.36 - i * .5; put(S, card(.8, 2.0, k => { rund(k, -.29, .06, .58, 1.76, .1, '#4a555c', { edge: .04 }); for (let i = 0; i < 3; i++) k.dot(0, Y(i) + .06, .215, '#2a3238'); }, { px: 220, cast: false }), 0, -.62, 0);
  const fenster = [0, 1, 2].map(i => hell(put(S, card(.5, .5, k => { k.dot(0, .25, .185, '#fffbea'); k.dot(-.05, .31, .06, '#ffffff'); }, { px: 220 }), 0, Y(i) - .81, .02))), kreuze = [0, 1, 2].map(i => { const q = gruppe(S, 0, Y(i) - .56, .05); hell(put(q, card(.7, .7, k => { for (const s of [-1, 1]) { k.line([[-.19, .35 - s * .19], [.19, .35 + s * .19]], '#7d5a35', .145); k.line([[-.19, .35 - s * .19], [.19, .35 + s * .19]], '#15161c', .115); } }, { px: 220 }), 0, -.35, 0)); return q; });
  /* who drives first: one arrow for each side, laid out like the street: here on the left, over there on the right. An arrow points at the word of whoever is to drive. „Sie zuerst“ from both: → ←, each at the other one; „wir zuerst“ from both: ← →, each at itself. Only when both point the same way it is „dasselbe“. It hangs above the signs, beside the red light */
  const PX = [-.2, .23];
  const T = gruppe(kg, 1.1, 3.27, .13); put(T, card(2.3, 1.1, k => { rund(k, -1.08, .04, 2.16, .96, .1, '#4a555c', { edge: .04 }); k.text('Wer zuerst?', 0, .78, .165, '#fff4d8', 'Bowlby'); k.text('Hier', -.99, .335, .185, '#fff4d8', 'Bowlby', 'left'); k.text('Drüben', .46, .345, .14, '#fff4d8', 'Bowlby', 'left'); for (const x of PX) rund(k, x - .2, .18, .4, .42, .06, '#2a3238', { edge: 0 }); }, { px: 220, cast: false }));
  put(S, card(.2, 1, k => k.rect(-.05, 0, .1, .95, '#8d9299', { edge: .02 }), { px: 110, cast: false }), 0, 1.12, -.02);
  const pf = PX.map(x => { const q = gruppe(T, x, .39, .02); hell(put(q, card(.6, .5, k => { k.cut([[-.2, .19], [.0, .19], [.0, .09], [.2, .25], [.0, .41], [.0, .31], [-.2, .31]], '#ffc94a', { edge: 0 }); }, { px: 220, cast: false }), 0, -.25, 0)); q.visible = false; return q; });
  N.pfeile = (a, b, zack) => { [a, b].forEach((w, i) => { const neu = w && Z.pfeile[i] !== w; Z.pfeile[i] = w ?? 0; pf[i].visible = !!w; pf[i].scale.set(w === 'l' ? -1 : 1, 1, 1); if (neu && !zack) fx.tock(.35); }); };
  const HELL = dunkel ? .62 : 1, farbe = () => { fenster.forEach((m, i) => m.material.color.setScalar(i < Z.kreuze ? HELL * .5 : HELL)); kreuze.forEach((q, i) => { q.visible = i < Z.kreuze; q.position.y = Y(i) - .56; q.rotation.z = i ? -.08 : .06; q.scale.set(1, 1, 1); }); }; const kx0 = kg.position.x;
  N.kasten = (n, zack) => { nr++; Z.kreuze = Math.max(0, Math.min(3, n)); kg.position.x = kx0; kg.rotation.z = 0; farbe(); };
  /* wrong: first both arrows can be read in peace, then it shakes and hums, and a cross is stamped into the next window. About 1.9 s */
  N.brummt = zack => { const i = Math.min(2, Z.kreuze), P = i ? ['l', 'r'] : ['r', 'l']; if (zack) { N.pfeile(...P, true); return N.kasten(i + 1, true); } const ich = ++nr; Z.kreuze = i + 1; return (async () => { await warte(.25); if (ich !== nr) return; N.pfeile(...P, false); await warte(i ? .55 : .75); if (ich !== nr) return; fx.brumm(.4); for (const [x, w] of [[.13, .045], [-.13, -.045], [.13, .04], [-.11, -.04], [.09, .03], [-.05, -.015], [0, 0]]) { if (ich !== nr) return; kg.position.x = kx0 + x; kg.rotation.z = w; await warte(TAKT); } const q = kreuze[i]; q.visible = true; for (const [w, s] of [[.3, 2.0], [.15, 1.4], [0, .88], [i ? -.08 : .06, 1]]) { if (ich !== nr) return; q.position.y = Y(i) - .56; q.rotation.z = w; q.scale.set(s, s, 1); if (!w) fx.tock(.4); await warte(TAKT); } farbe(); })(); };

  /* ---------- the hatch from outside: a blind, a gap, or three glowing slits ---------- */
  const lx = -3.76, L0 = gruppe(g, lx, 3.86, -1.28); put(L0, card(2.0, 1.86, k => { k.flat(-1, 0, 2, 1.86, '#d98ba2'); for (let y = 0; y < 1.86; y += .24) { k.flat(-1, y, 2, .12, '#e7a4b6'); k.line([[-1, y], [1, y]], '#a8607a', .02); } }, { px: 90, cast: false, solid: true }), 0, -1.86, 0);
  const innenlicht = hell(put(gruppe(g, lx, 2.02, -1.3), card(1.9, .36, k => { const l = k.g.createLinearGradient(0, 0, 0, .36); l.addColorStop(0, '#ffcf8a'); l.addColorStop(1, '#c98548'); k.g.fillStyle = l; k.g.fillRect(-.95, 0, 1.9, .36); }, { px: 90 }))), ritz = hell(put(gruppe(g, lx, 2.02, -1.26), card(2.0, 1.86, k => { for (const y of [.06, .36, .66]) { k.flat(-.92, y - .05, 1.84, .17, 'rgba(255,179,71,.4)'); k.flat(-.92, y, 1.84, .085, AMBER); } }, { px: 110 }))), ritzHof = put(gruppe(g, lx, 2.4, -1.12), hof(1.5, '255,179,71', .55)); Object.assign(ritz.material, { transparent: true, alphaTest: 0, depthWrite: false });
  const LH = { auf: .02, spalt: .84, zu: 1 }, aussen = () => { L0.scale.y = LH[Z.luke]; L0.visible = Z.luke !== 'auf'; innenlicht.visible = Z.luke === 'spalt'; const s = Z.luke === 'zu' && Z.blinkt; ritz.visible = ritzHof.visible = s; };
  N.luke = (w, zack) => { Z.luke = w; aussen(); return I.luke(w, zack || Z.schuss !== 'bank13'); };
  /* the note on the blind */
  const zt = put(gruppe(g, PLATZ13.zettel[0], PLATZ13.zettel[1] - .02, PLATZ13.zettel[2]), card(1.7, 1.02, k => { k.cut([[-.76, .05], [.74, .08], [.77, .88], [-.74, .92]], '#fffdf4', { edge: .035 }); k.text('Bitte nicht stören.', 0, .64, .155, '#2f62b8', 'Atkinson'); k.text('Hier wird über Grün', 0, .42, .13, '#2f62b8', 'Atkinson'); k.text('nachgedacht.', 0, .22, .13, '#2f62b8', 'Atkinson'); k.rect(-.06, .82, .12, .18, '#c79a5e', { edge: .016 }); }, { px: 260, cast: false, glow: '#ffffff', glowI: .22 })); N.zettel = an => { Z.zettel = zt.visible = !!an; };

  /* ---------- inside ---------- */
  N.bett = (w, zack) => { Z.bett = w; return I.decke(w === 'decke', zack || Z.schuss !== 'bank13'); };
  /* the small lamp on the radio. The green one of episode 11 is off */
  const funk = ort.funk.g, la = gruppe(funk, .1, .7, .03), lk = put(la, card(.3, .3, k => { k.dot(0, .15, .085, '#7a4a10'); k.dot(0, .15, .066, AMBER); k.dot(-.018, .172, .024, '#fff0c8'); }, { px: 260, cast: false }), 0, -.15, 0), lh = put(la, hof(.5, '255,179,71', .8), 0, 0, .02); hell(lk); la.visible = false;
  N.blinkt = an => { Z.blinkt = la.visible = !!an; if (an) ort.funk.lampe(false); I.blinkt(an); aussen(); if (!an && grund !== null && ort.licht) ort.licht.warm[1] = grund; };
  /* the lamp of Kurz: it glows, and there is light on the grass before her. A beam would lie over her face */
  const strahl = gruppe(g), punkt = put(strahl, hof(.5, '255,226,140', .8), 0, 2.56, .3), fleck = put(strahl, hof(1.25, '255,222,130', .7), 0, .02, 1.2); fleck.scale.y = .3; strahl.visible = false;
  /* while she thinks: a book on her knees, and the lamp makes it the brightest thing beside the cone */
  const buch = gruppe(strahl, 0, .62, .62), schein13 = put(buch, hof(1.15, '255,226,130', .95), 0, .1, .1), papier13 = gruppe(buch, 0, .02, .06); hell(put(buch, card(1.3, .8, k => { k.cut([[-.56, .0], [0, -.05], [.56, 0], [.56, .5], [0, .42], [-.56, .5]], '#a8433a', { edge: .03 }); for (const s of [-1, 1]) { k.kurve([[s * .01, .02], [s * .5, .06], [s * .5, .5], [s * .25, .53], [s * .01, .46]], '#fff6cf', { edge: .02 }); for (let i = 0; i < 4; i++) k.line([[s * .1, .14 + i * .085], [s * .42, .16 + i * .085]], '#b59a63', .018); } }, { px: 190, cast: false }), 0, -.05, 0)); hell(put(papier13, card(.7, .7, k => k.kurve([[0, .02], [.48, .06], [.5, .48], [.25, .51], [0, .46]], '#fffdf0', { edge: .02 }), { px: 190, cast: false }), 0, -.05, 0)); buch.visible = false; schein13.renderOrder = 2;
  N.lampeKurz = an => { Z.lampe = !!an; I.lampeKurz(an); }; N.grillen = an => { Z.grillen = !!an; };
  N.zeh = () => I.zeh();
  /* once round the circle: whoever is pointed at gives a start. 0 in front, 1 right, 2 the empty chairs behind, 3 left */
  const RUCK = [vorn, SEITEN[1], [hinten], SEITEN[0]], grundY = RUCK.map(L => L[0].position.y), ruckt = [0, 0, 0, 0]; N.ruck = i => { ruckt[i] = 4; };
  /* foam comes out of the radio as well */
  const blasen = gruppe(ort.funk.g, .02, .34, .06), B3 = [0, 1, 2].map(i => put(blasen, card(.3, .3, k => { k.dot(0, .15, .1 - i * .015, '#8fb8c4'); k.dot(0, .15, .083 - i * .015, '#f4fffc'); k.dot(-.03, .18, .02, '#ffffff'); }, { px: 200, cast: false }), 0, 0, 0)); blasen.visible = false;
  /* Kurz turns a page in the light of her lamp */
  let blatt = 0; N.blaettert = () => { blatt = 1; I.funkel(); };

  /* everything that belongs to one picture only */
  N.sicht = s => { Z.schuss = s; ort.schilder.position.x = 8.25; /* room for the box */ S.visible = T.visible = true; setzLeute(); I.spaet(Z.spaet); I.zeig({ bank13: 'bank', decke13: 'decke', socken13: 'socken', schuhe13: 'schuhe' }[s] ?? null); auf(); aussen(); };
  /* scrubbing: four strokes a second. Whoever stands beside nods along. The second set of teeth is heard out of the radio, first a little late, then together */
  let pn = 0; N.putzt = an => { Z.putzt = !!an; pn = 0; blasen.visible = !!an; ort.funk.g.rotation.z = 0; const h = B.fig.HELD; if (h.gesicht) schaum13(h).visible = !!an; };
  N.tick = n => {
    I.tick(n); if (wackel) { wackel--; paar[Z.gerade - 1].rotation.z = (Z.gerade === 2 ? .2 : 0) + [0, .03, -.06, .08, -.1][wackel]; } if (K.visible) { const a = 1 + Math.sin(n * .13) * .05; hofK.scale.set(a, a, 1); }
    ruckt.forEach((v, i) => { if (!v) return; ruckt[i]--; for (const m of RUCK[i]) m.position.y = grundY[i] + [0, .05, .13, .09][v - 1]; });
    if (Z.kreuze === 2) fenster[2].material.color.setScalar(HELL * (.72 + .28 * Math.cos(n * .26)));
    if (Z.blinkt) { const p = [.15, .45, .85, 1, 1, .9, .7, .5, .32, .2, .12, .1, .1, .1][n % 14]; lk.material.color.setScalar(.62 + .38 * p); lh.material.opacity = .25 + .75 * p; I.puls(p); ritz.material.opacity = .25 + .75 * p; ritzHof.material.opacity = .2 + .8 * p; if (Z.schuss === 'decke13' && ort.licht13 === 'decke') ort.licht.warm[1] = grund * (.93 + .14 * p); }
    const k = B.fig.KURZ, an = Z.lampe && k?.g.visible && !['bank13', 'decke13', 'wache13'].includes(Z.schuss); strahl.visible = an; if (an) { buch.visible = Z.denken; papier13.visible = blatt > 0; if (blatt) { papier13.scale.x = [1, .6, .15, -.35, -.75, -1][blatt - 1]; schein13.scale.setScalar(1.3); if (++blatt > 6) { blatt = 0; schein13.scale.setScalar(1); } } strahl.position.set(k.g.position.x + k.P.lean * -1.4, k.g.position.y, k.g.position.z); }
    if (Z.putzt) { const h = B.fig.HELD, w = [0, .13, 0, -.13][n % 4]; if (h.g.visible) { h.P.foreR += w; h.P.tilt += w * .12; } if (n % 4 < 1) for (const m of ['OPA', 'LEHNE']) if (B.fig[m].g.visible) B.fig[m].impuls({ nod: -.035 }); const im = [0, .3, 0, -.3][(n + (pn < 12 ? 2 : 0)) % 4]; ort.funk.g.rotation.z = im; B3.forEach((m, i) => { const p = ((pn + i * 5) % 15) / 15; m.position.set(-.05 + i * .06 + Math.sin(p * 6 + i) * .07, p * 1.0 - .1, .02 * i); m.scale.setScalar(.6 + p * .9); m.visible = p < .9 && pn > i * 4; }); /* the radio brushes along: over there it is the same beat */ if (n % 3 === 0) fx.schrubb(-.15); if ((n + (pn < 12 ? 1 : 0)) % 3 === 0) fx.schrubb(.5, true); pn++; }
    if (Z.grillen && n % 11 === 0 && n % 33) fx.grille13((n % 3 - 1) * .6);
  };
  N.zurueck = () => { nr++; Object.assign(Z, { kreis: false, eng: 0, denken: false, kreuze: 0, luke: 'auf', bett: 'aus', blinkt: false, lampe: false, zettel: false, putzt: false, grillen: false, spaet: false, schuss: '' }); I.zurueck(); N.kasten(0, true); N.pfeile(0, 0, true); N.gerade(0, true); ruckt.fill(0); RUCK.forEach((L, i) => L.forEach(m => { m.position.y = grundY[i]; })); blatt = 0; blasen.visible = false; S.visible = T.visible = false; /* the counting box belongs to this episode only */ ort.schilder.position.x = 7; N.zettel(false); N.blinkt(false); N.putzt(false); strahl.visible = false; for (const v of vorn) v.position.y = 0; denkt.fill(false); setzLeute(); auf(); aussen(); ort.wagen.waffel.visible = true; henne.visible = false; if (ort.huhn11) ort.huhn11.g.visible = true; ort.licht13 = grund = null; };
  N.spaet = an => { Z.spaet = !!an; }; N.grund = () => grund; N.zustand = () => ({ kreis: +Z.kreis, eng: Z.eng, denken: +Z.denken, kreuze: Z.kreuze, pfeile: Z.pfeile.join(''), luke: Z.luke, bett: Z.bett, blinkt: +Z.blinkt, lampe: +Z.lampe, zettel: +Z.zettel, spaet: +!!Z.spaet, putzt: +Z.putzt, grillen: +Z.grillen }); N.innen = I;
  /* for the test: how many pieces of this evening can still be seen. In every other episode it has to be none */
  const meine = []; ort.g.traverse(m => { if (m.isMesh && !vorher.has(m)) meine.push(m); }); N.rest = () => meine.filter(m => { for (let q = m; q && q !== ort.g; q = q.parent) if (!q.visible) return false; return true; }).length;
  N.zurueck(); return ort.nacht13 = N;
}
const AMBER = '#ffb347';
/* the edges of the roofs that look towards the light, measured in the picture wache13 */
const KANTEN = [[[-5.94, 4.51], [-1.21, 4.55], [-0.7, 4.23], [-0.48, 3.66], [-0.43, 0.47]], [[-10.91, 4.48], [-7.93, 4.48], [-7.86, 3.66]], [[-7.77, 3.55], [-6.9, 3.55], [-6.49, 3.09], [-6.38, 1.02]], [[-12.94, 2.25], [-11.68, 2.25], [-11.27, 1.7], [-11.09, 1.02]], [[-14.76, 2.16], [-14.37, 2.3], [-13.96, 2.3], [-13.51, 1.84], [-13.28, 1.02]], [[-17.31, 2.32], [-15.9, 2.34], [-15.56, 1.8], [-15.37, 1.02]], [[-19.25, 2.27], [-18.18, 2.27], [-17.79, 1.73], [-17.56, 1.02]]];
