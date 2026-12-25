// Episode 7: the lift in the corridor opens (it never did before), and what else belongs to the corridor of that evening: the open front door and the photo.
// The front of the lift comes forward by a hand, so that somebody can stand behind its folding gate. Whoever steps in is made flat as paper (g.scale.z), that is all the room there is.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose } from './papier.js';
import { malBild } from './voegel.js';
import { schnabelKarte, stiefel, MANTEL } from './fremder.js';
import { kissenKarte } from './druckfehler.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, X = -5.75, Z = -2.42, f = n => B.fig[n]; let G = null, Q = {}, drin = new Set();
const heraus = n => { const a = f(n); a.g.scale.z = Math.abs(a.g.scale.x); drin.delete(n); };
const buehne = () => (G ??= gruppe(B.szene())); B.raeumer.add(() => { [...drin].forEach(heraus); if (G) { G.removeFromParent(); dispose(G); G = null; } Q = {}; });
const lauf = async (n, g) => { const alt = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== alt) return false; } return true; };

/* ---------- lift ---------- */
function bau() {
  if (Q.lift) return Q.lift; const g = Q.lift = gruppe(buehne(), X, 0, 0);
  g.innen = put(g, card(2.7, 4.4, k => { k.flat(-1.3, .05, 2.6, 4.3, '#7a4a2a'); for (let x = -1.2; x < 1.3; x += .4) k.flat(x, .05, .2, 4.3, '#8a5733'); k.flat(-1.3, 2, 2.6, .1, F.gold); k.rect(-.62, 2.3, 1.24, 1.5, '#a9c4c6', { edge: .05 }); k.line([[-.4, 2.6], [.1, 3.5]], 'rgba(255,255,255,.5)', .07); k.line([[-.1, 2.55], [.3, 3.3]], 'rgba(255,255,255,.4)', .05); k.flat(-1.3, .05, 2.6, .22, '#4a2a1a'); }, { glow: '#ffcf80', glowI: .42, cast: false }), 0, 0, -2.78);
  g.hell = put(g, card(2.7, 4.4, k => { const c = k.g, l = c.createRadialGradient(0, 2.2, .2, 0, 2.2, 2.6); l.addColorStop(0, '#fff8dc'); l.addColorStop(.5, '#ffe08a'); l.addColorStop(1, '#f0a03c'); c.fillStyle = l; c.fillRect(-1.3, .05, 2.6, 4.3); }, { glow: '#ffd27a', glowI: 1.1, cast: false }), 0, 0, -2.6); g.hell.visible = false;
  put(g, card(3.2, 5, k => { k.rect(-1.42, .04, 2.84, 4.52, '#8a5a14'); k.g.save(); k.g.globalCompositeOperation = 'destination-out'; k.g.fillRect(-1.16, .1, 2.32, 4.16); k.g.restore(); k.line([[-1.16, .1], [-1.16, 4.26], [1.16, 4.26], [1.16, .1]], '#5a3608', .05); k.ell(1.29, 1.9, .065, .065, F.rot, { n: 8, edge: .012 }); }, { glow: '#ffd27a', glowI: .22 }), 0, 0, Z);
  g.tore = [-1, 1].map(s => { const t = gruppe(g, s * 1.17, 0, Z - .03); put(t, card(2.4, 4.3, k => { const a = s < 0 ? 0 : -1.17; k.rect(a, .08, 1.17, 4.2, '#efbf4a', { edge: .03 }); for (let i = 0; i < 4; i++) k.line([[a + .16 + i * .28, .3], [a + .16 + i * .28, 4.1]], i % 2 ? '#fbdc86' : '#c8922a', .05); k.rect(a + .27, 2.5, .64, .95, '#fff0b0', { edge: .03, shade: .1 }); k.line([[a + .59, 2.5], [a + .59, 3.45]], '#8a5a14', .045); }, { glow: '#ffd27a', glowI: .3 }), 0, 0, 0); return t; });
  g.kissen = put(g, kissenKarte(), 0, .22, Z - .12); g.kissen.scale.set(1.45, 1, 1); g.kissen.material.emissive?.set('#8fa0c8'); g.kissen.material.emissiveIntensity = .3; g.kissen.visible = false;
  g.tropfen = [0, 1, 2, 3].map(i => { const m = put(g, card(.45, .6, k => k.kurve([[0, .54], [.15, .21], [0, .05], [-.15, .21]], '#2f7fd0', { edge: .02 }), { glow: '#3f9be8', glowI: .75, cast: false }), -.55 + i * .37, 4, Z + .06); m.visible = false; m.p = i * .37; return m; }); g.offen = 0; return g;
}
const stell = (g, p) => { g.offen = p; g.tore.forEach(t => { t.scale.x = 1 - .86 * p; }); };
/* auf, zu. Closing takes everybody who is inside along, opening shows an empty cabin */
export async function aufzug(z, zack) {
  const g = bau(); if (z === 'auf') { if (zack) return stell(g, 1); fx.tuer(); await lauf(7, p => stell(g, p * p * (3 - 2 * p))); return; }
  if (z === 'zu') { const weg = () => { stell(g, 0); drin.forEach(n => { f(n).g.visible = false; }); g.kissen.visible = false; }; if (zack) return weg(); fx.tuer(); if (await lauf(7, p => stell(g, 1 - p * p * (3 - 2 * p)))) { weg(); fx.klatsch(); } return; }
  /* the third floor: light so warm that nothing else can be seen, and rain through the roof */
  if (z === 'oben') { g.hell.visible = true; Q.oben = true; if (Q.tuer) Q.tuer.visible = false; put(buehne(), card(3.2, 5.6, k => { k.flat(-1.6, 0, 3.2, 5.6, '#5b4d86'); for (let x = -1.6; x < 1.6; x += 1.1) k.flat(x, 0, .55, 5.6, '#54467c'); k.flat(-1.6, 0, 3.2, 1.45, '#e2d3b4'); k.flat(-1.6, 1.42, 3.2, .14, F.gold); }, { solid: true, cast: false }), -2.85, 0, -2.56); /* another floor: no front door there */ if (zack) return stell(g, 1); fx.tuer(); if (await lauf(12, p => stell(g, p * p * (3 - 2 * p)))) Q.ab = 0; }
}
export const liegt = () => { bau().kissen.visible = true; };
export const nimmt = () => { const k = bau().kissen; k.position.y = 1.15; k.rotation.z = .12; k.scale.set(1.05, .85, 1); }; // she has it in her arms
/* somebody walks to the lift and into it. x: where in the cabin, on: how far in front of the wall */
export async function hinein(n, x, zack, { langsam = 11, weit = -2.62 } = {}) {
  const a = f(n), z0 = a.g.position.z, x0 = a.P.x, s = Math.abs(a.g.scale.x); drin.add(n); const fertig = () => { a.sofort({ x: X + x, y: .1, lean: 0 }); a.g.position.set(X + x, .1, weit); a.g.scale.z = s * .16; }; if (zack) return fertig(); fx.trappel?.();
  a.setz({ lookX: Math.sign(X + x - x0) || 1 }); if (await lauf(langsam, (p, i) => { const e = p * (2 - p), q = Math.max(0, p * 1.7 - .7); a.sofort({ x: x0 + (X + x - x0) * Math.min(1, e * 1.12), y: Math.abs(Math.sin(i * 1.1)) * .1 + .1 * q, lean: Math.sin(i * 1.1) * .035 }); a.g.position.z = z0 + (weit - z0) * q; a.g.scale.z = s * (1 - .84 * q); })) { fertig(); a.setz({ lookX: 0, lookY: 0 }); }
}

/* ---------- the pointer over the lift ---------- */
const WINKEL = i => Math.PI * (1 - (i + .5) / 5) - Math.PI / 2;
export function zeiger(z, zack) { const o = B.st.ort(), i = { K: 0, E: 1, 1: 2, 2: 3, frage: 4 }[z]; o.zeigt = WINKEL(i) - (i === 4 ? .02 : 0); if (zack) o.zeiger.rotation.z = o.zeigt; else fx[i === 4 ? 'piep' : 'klack'](-.6); }

/* ---------- the front door stands open, the street is empty and wet ---------- */
export function haustuer() {
  if (Q.tuer) return; const g = Q.tuer = gruppe(buehne(), -2.95, 0, 0); put(g, card(2.4, 4.2, k => { const c = k.g, l = c.createLinearGradient(0, 4, 0, 0); l.addColorStop(0, '#1c2f5c'); l.addColorStop(.62, '#40619a'); l.addColorStop(.63, '#26355a'); l.addColorStop(1, '#4b5f8c'); c.fillStyle = l; c.fillRect(-1.05, .06, 2.1, 3.86); for (const [x, h, w] of [[-1.05, 2.5, .5], [-.5, 2.15, .42], [.42, 2.3, .62]]) { k.flat(x, 1.5, w, h - 1.5, '#16244a'); k.flat(x + .12, h - .42, .1, .14, '#ffd878'); } k.line([[.28, 1.2], [.28, 3.1], [.06, 3.24]], '#0f1830', .05); k.dot(.04, 3.14, .13, '#ffe9a6'); k.dot(.04, 3.14, .3, 'rgba(255,225,140,.28)'); k.dot(.05, .95, .5, 'rgba(255,225,140,.3)', .09); k.dot(-.5, .5, .4, 'rgba(180,205,245,.35)', .07); k.dot(.55, .4, .3, 'rgba(180,205,245,.35)', .05); }, { glow: '#9fb8ff', glowI: .5, cast: false }), 0, 0, -2.79);
  for (const s of [-1, 1]) { const t = put(g, card(1.3, 4.2, k => { k.cut([[-s * .24, .06], [s * .24, -.04 + .1], [s * .24, 3.95], [-s * .24, 3.82]], '#2f6b57', { edge: .03, jit: .01 }); k.rect(-.15, 1.7, .3, 1.85, '#ef9a6a', { edge: .02, shade: .5 }); k.rect(-.15, .35, .3, 1, '#275a49', { edge: .02 }); }), s * 1.12, 0, -2.6); t.rotation.y = 0; }
}

/* ---------- the photo ---------- */
const bild = k => {
  k.cut([[-2.05, .06], [2.05, .04], [2.06, 2.92], [-2.04, 2.94]], '#fffdf6', { edge: .05 }); const c = k.g; c.save(); c.beginPath(); c.rect(-1.9, .42, 3.8, 2.36); c.clip(); k.flat(-1.9, .42, 3.8, 2.36, '#6a5b98'); for (let x = -1.9; x < 1.9; x += .4) k.flat(x, .42, .2, 2.36, '#5f508b'); k.flat(-1.9, .42, 3.8, .52, '#d9c49a');
  // the lift in the background, a gap wide open
  k.rect(-1.86, .8, 1.36, 1.9, '#8a5a14', { edge: .02 }); k.flat(-1.76, .86, 1.16, 1.74, '#3a2418'); k.rect(-1.76, .86, .26, 1.74, '#efbf4a', { edge: .015 }); k.rect(-.84, .86, .24, 1.74, '#efbf4a', { edge: .015 });
  // in it somebody in green boots. He moved: everything is there three times
  const er = (d, a, was) => { c.globalAlpha = a; c.save(); c.translate(-1.18 + d, .84); c.scale(.42, .42); was(); c.restore(); }; for (const d of [-.07, .07, 0]) er(d, d ? .3 : .9, () => { k.kurve([[-.62, .8], [.62, .8], [.5, 2.8], [-.5, 2.8]], MANTEL, { edge: 0 }); k.ell(0, 3.2, .42, .5, '#eab48c', { edge: 0 }); for (const s of [-1, 1]) k.dot(s * .17, 3.42, .07, F.tusche); });
  c.globalAlpha = 1; k.flat(-1.5, .86, .68, 1.74, 'rgba(34,18,14,.7)'); for (const [d, a] of [[-.08, .35], [.08, .4], [0, 1]]) er(d, a, () => { stiefel(k, -.3, 0, -1); stiefel(k, .3, 0, 1); k.cut([[-.44, 3.26], [0, 3.42], [.44, 3.26], [.04, 2.5]], '#f0a94a', { edge: .05 }); k.line([[-.42, 3.1], [0, 2.98], [.42, 3.1]], '#8a5a30', .05); }); c.globalAlpha = 1;
  const v = (a, x, y, s, sp) => { const m = malBild(a), h = 2.9 * s, w = h * m.width / m.height; c.save(); c.translate(x, y); c.scale(sp ? -1 : 1, -1); c.drawImage(m, -w / 2, -h, w, h); c.restore(); }; v('strauss', .02, .4, .74); v('storch', .86, .42, .66, true); v('kueken', 1.5, .44, .3, true); v('ente', -.58, .34, .34); for (const [x, y, a] of [[.35, 2.35, .4], [1.3, 2.3, 2], [-.3, 1.6, 1.2], [1.62, 1.6, .3], [.5, 1.3, 2.4]]) { c.save(); c.translate(x, y); c.rotate(a); k.kurve([[0, 0], [.05, .09], [0, .24], [-.05, .09]], '#fffdf4', { edge: .012 }); c.restore(); } c.restore();
  k.text('Familie, von hinten nach vorn', 0, .17, .15, '#5b3a1e', 'Atkinson');
};
export async function foto(z, zack) {
  if (z === 'blitz') { if (zack) return; const h = B.st.hellZ; fx.klack(0); fx.zisch?.(); B.st.hell = B.st.hellZ = 4.2; await warte(.12); B.st.hellZ = h; for (const n in B.fig) if (B.fig[n].g.visible) B.fig[n].impuls({ sq: -.05 }); await warte(.45); return; }
  if (z === 'zeigen') { Q.foto ??= put(buehne(), card(4.3, 3.1, bild, { glow: '#ffffff', glowI: .34, px: 230 }), -.6, 1, 1.5); Q.foto.rotation.z = -.02; B.st.ort().schutz = [[-2.65, 1.45, 1.2, 4, 1.5, 6]]; if (zack) return; fx.papier(1); const m = Q.foto; await lauf(8, p => { const e = p * (2 - p); m.position.set(2.7 - 3.3 * e, 1.6 - .6 * e, 1.5); m.scale.setScalar(.2 + .8 * e); m.rotation.z = -.4 + .38 * e; }); return; }
  /* Kowalke has seen enough of it: it goes into his pocket */
  const m = Q.foto; if (!m) return; Q.foto = null; B.st.ort().schutz = null; if (zack) { m.visible = false; return; } const k = f('KOWALKE'), x0 = m.position.x; k.setz({ armR: 1.5, foreR: .2, lookX: 1 }); fx.wusch(-.4); await lauf(9, p => { const e = p * p * (3 - 2 * p); m.position.set(x0 + (k.P.x + .3 - x0) * e, 1 + .55 * e, 1.5 - .7 * e); m.scale.setScalar(1 - .93 * e); m.rotation.z = -.02 + 1.2 * e; }); m.visible = false; fx.papier(.6); k.setz({ armR: .25, foreR: .2, lookX: 0 });
}
B.schritte.add(n => { const g = Q.lift; if (!g || !Q.oben) return; Q.ab = (Q.ab ?? 0) + 1; g.tropfen.forEach((m, i) => { const u = Q.ab - 6 - i * 9; m.visible = u > 0; if (u > 0) { const p = (u % 26) / 13; m.position.y = 4.1 - 4 * Math.min(1, p * p); m.visible = p < 1; } }); });
/* for the test that resumes everywhere */
export const zustand = () => ({ offen: Q.lift?.offen ?? 0, kissen: +!!Q.lift?.kissen.visible, oben: +!!Q.oben, drin: [...drin].map(n => n + f(n).g.visible).sort().join('/'), tuer: +!!Q.tuer, foto: +!!Q.foto, zeigt: B.st.ort()?.zeigt?.toFixed(2) ?? '' });
