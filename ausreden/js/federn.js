// Episode 8: what floats, drips and puffs. Shared by the attic (dach.js) and the ceiling of the office (decke.js). Everything moves in steps of 1/12 s and is gone with the next change of place.
import * as B from './buehne.js';
import { card, put, gruppe, dispose } from './papier.js';
import { feder } from './fremder.js';
import { fx } from './ton.js';
import { warte, pausiert } from './uhr.js';

const TAKT = 1 / 12, MAX = 60; let G = null, L = [], T = [], muster = null, schnee = null;
const buehne = () => (G ??= gruppe(B.szene()));
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } L = []; T = []; muster = null; schnee = null; });

/* ---------- feathers ---------- */
/* pivot in the middle, so that they can turn in the air. The cards are drawn once and shared */
const mach = () => { muster ??= [.42, .5, .36].map((l, i) => { const m = card(.8, .8, k => feder(k, 0, .4 - l * .45, l, [.1, -.2, .3][i]), { glow: '#ffffff', glowI: .28 }); m.geometry.translate(0, -.4, 0); return m; }); return put(buehne(), muster[L.length % 3].clone()); };
const liegt = f => { f.y = f.boden; f.ruht = true; f.m.position.set(f.x, f.y + .05, f.z); f.m.rotation.set(-1.25, 0, f.r); };
function neu(x, y, z, vx, vy, boden) { if (L.length >= MAX) { const i = L.findIndex(f => f.ruht), a = L.splice(Math.max(0, i), 1)[0]; a.m.removeFromParent(); } const f = { m: mach(), x, y, z, vx, vy, boden, ph: Math.random() * 6, r: Math.random() * 6, t: 0 }; f.m.position.set(x, y, z); L.push(f); return f; }
/* a cloud goes up and comes down again. zack: it has settled already */
export function wolke(x, y, z, n = 24, { hoch = 1, breit = 1.6, boden = 0, tief = .9 } = {}, zack) {
  for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2, f = neu(x + a * breit * .35, y + Math.random() * .3, z + (Math.random() - .4) * tief, a * .16 * breit + (Math.random() - .5) * .08, (.3 + Math.random() * .34) * hoch, boden); if (zack) { f.x = x + a * breit * 1.5; f.z = z + (Math.random() - .5) * 1.6; liegt(f); } }
}
/* it goes on snowing feathers out of a hole: x, half width, y, z, floor */
export const schneit = o => { schnee = o || null; };
/* one feather rocks down along a wide curve, from (x0, y0) to (x1, y1) */
export async function eine(x0, y0, x1, y1, z, sek = 1.2, zack) {
  const m = mach(), g = G; m.scale.setScalar(1.35); if (zack) { m.visible = false; return m; } const n = Math.round(sek * 12); for (let i = 0; i <= n; i++) { const p = i / n, w = Math.sin(p * 9.4); m.position.set(x0 + (x1 - x0) * p + w * .55 * (1 - p * .5), y0 + (y1 - y0) * p + Math.abs(w) * .16, z); m.rotation.z = w * .9; await warte(TAKT); if (G !== g) return m; } return m;
}
B.schritte.add(n => {
  if (schnee && n % (schnee.takt ?? 9) === 0) { const s = schnee; neu(s.x + (Math.random() - .5) * 2 * s.b, s.y, s.z + (Math.random() - .5) * .4, 0, -.05, s.boden ?? 0); }
  for (const f of L) { if (f.ruht) continue; f.t++; f.vx *= .86; f.vy += (-.062 - f.vy) * .17; const w = Math.sin(f.t * .33 + f.ph); f.x += f.vx + w * .045; f.y += f.vy; if (f.y <= f.boden) { liegt(f); continue; } f.m.position.set(f.x, f.y, f.z); f.m.rotation.z = w * .8 + f.r * .2; }
});

/* ---------- drops ---------- */
const tropfKarte = () => card(.4, .52, k => k.kurve([[0, .47], [.12, .2], [0, .05], [-.12, .2]], '#9fe0f2', { edge: .022 }), { glow: '#8fd6e8', glowI: .55, cast: false });
const spritzKarte = () => card(.9, .5, k => { for (const s of [-1, 1]) for (const [a, b, c] of [[.1, .1, .36], [.2, .24, .26]]) k.line([[s * a, .05], [s * (a + b * .5), c], [s * (a + b), .08]], '#bfeaf6', .035); }, { glow: '#8fd6e8', glowI: .5, cast: false });
/* a leak: every takt steps a drop falls from y0 to y1. laut: how loud it is, 0: not at all */
export function leck({ x, z, y0, y1, takt = 24, ab = 0, laut = 0, spritzt = true }) { const m = put(buehne(), tropfKarte()), s = put(buehne(), spritzKarte(), x, y1, z + .04); m.visible = s.visible = false; const l = { m, s, x, z, y0, y1, takt, ab, laut, spritzt, an: true, stopp() { l.an = false; m.visible = s.visible = false; } }; T.push(l); return l; }
const DAUER = 7; // steps of the fall
B.schritte.add(n => { for (const l of T) { if (!l.an) continue; const i = (n + l.ab) % l.takt; l.m.visible = i < DAUER; if (i < DAUER) { const p = i / DAUER; l.m.position.set(l.x, l.y0 + (l.y1 - l.y0) * p * p, l.z); l.m.scale.y = 1 + p * .35; } l.s.visible = l.spritzt && i >= DAUER && i < DAUER + 2; l.s.scale.setScalar(i === DAUER ? .7 : 1); if (i === DAUER && l.laut && !pausiert()) fx.tropf(l.laut, l.x / 7); } });
/* a single drop, for the umbrella, the neck, the sleeve. Resolves when it lands */
export async function einTropfen(x, y0, y1, z, zack) { if (zack) return; const m = put(buehne(), tropfKarte(), x, y0, z), g = G; for (const s of [.5, .8, 1, 1]) { m.scale.setScalar(s); await warte(TAKT); if (G !== g) return; } const n = Math.max(3, Math.round(Math.sqrt(Math.max(.1, y0 - y1)) * 3.4)); for (let i = 1; i <= n; i++) { const p = i / n; m.position.y = y0 + (y1 - y0) * p * p; await warte(TAKT); if (G !== g) return; } const s = put(G, spritzKarte(), x, y1, z + .03); m.visible = false; fx.tropf(1, x / 7); await warte(TAKT * 2); s.visible = false; }

/* ---------- dust ---------- */
export async function staub(x, y, z, n = 6, breit = 1.6, gross = 1) { const g = gruppe(buehne(), x, y, z), alt = G, M = Array.from({ length: n }, (_, i) => put(g, card(1.1, 1, k => k.kurve([[-.4, .3], [-.2, .08], [.25, .1], [.45, .4], [.25, .75], [-.2, .8]], ['#cdb894', '#b9a27c', '#ddcba8'][i % 3], { edge: .02, shade: .1 }), { cast: false }), 0, 0, (i % 3) * .08)); for (let i = 1; i <= 9; i++) { const p = i / 9, s = Math.sin(Math.min(1, p * 1.05) * Math.PI) * 1.1; M.forEach((m, j) => { const a = n > 1 ? j / (n - 1) * 2 - 1 : 0; m.position.set(a * breit * (.4 + .6 * p), (1 - Math.abs(a) * .5) * .9 * p, m.position.z); m.scale.setScalar(Math.max(.01, s) * gross); }); await warte(TAKT); if (G !== alt) return; } g.removeFromParent(); dispose(g); }
export const zustand = () => ({ federn: L.length ? 1 : 0, schneit: +!!schnee, lecks: T.filter(l => l.an).length });
