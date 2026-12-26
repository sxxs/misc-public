// Episode 8: what can be seen through the hole in the attic floor. The office from above, very small, and in it the director. The picture hangs right in front of the lens and shows itself with the shot named 'blick': no flight of the camera.
import * as B from './buehne.js';
import { card, put, gruppe, F, dispose, reseed } from './papier.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const D = 3, HOCH = 2 * D * Math.tan(15 * Math.PI / 180), MITTE = .13, RX = .92, RY = .56, TAKT = 1 / 12; let G = null, Q = {}, was = 'telefoniert', sichtbar = false, auf = 0, zeit = 0;
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } Q = {}; was = 'telefoniert'; sichtbar = false; auf = 0; });

const HAAR = '#d8dbe6', K = '#7b2a5c', K2 = '#561a42';
const flach = (w, h, draw, o = {}) => card(w, h, k => { k.g.translate(0, h / 2); draw(k); }, { px: 520, glow: '#ffffff', glowI: .75, cast: false, bump: .4, ...o });
/* the hair tower seen from above: a round head and a bun in the middle */
const scheitel = k => { k.kurve([[-.13, -.02], [-.1, .1], [0, .14], [.1, .1], [.13, -.02], [.1, -.12], [0, -.15], [-.1, -.12]], HAAR, { edge: .012 }); k.dot(0, 0, .075, '#b9bfd2'); k.ell(0, 0, .062, .062, '#eceef6', { edge: .01, n: 14 }); for (const a of [.5, 1.7, 2.9, 4.1, 5.3]) k.line([[Math.cos(a) * .08, Math.sin(a) * .08], [Math.cos(a + .3) * .12, Math.sin(a + .3) * .12]], '#a9aec4', .01); k.line([[-.03, .02], [.01, .035], [.035, 0]], '#a9aec4', .008); };
const schultern = k => { k.kurve([[-.26, -.04], [-.2, .08], [.2, .08], [.26, -.04], [.18, -.12], [-.18, -.12]], K, { edge: .012 }); };
const hoerer = (k, x, y, r, s = 1) => { k.g.save(); k.g.translate(x, y); k.g.rotate(r); k.g.scale(s, s); k.kurve([[-.12, -.035], [-.06, -.045], [-.05, -.005], [.05, -.005], [.06, -.045], [.12, -.035], [.12, .03], [.05, .05], [-.05, .05], [-.12, .03]], F.tusche, { edge: .01 }); k.g.restore(); };
const FIGUR = {
  /* both walk, the shoes come out in front and behind in turns */
  telefoniert: k => { schultern(k); k.kurve([[.2, .02], [.29, .05], [.24, .17], [.13, .12]], K2, { edge: .01 }); hoerer(k, .15, .1, 1.2, .9); scheitel(k); k.ell(.14, .13, .035, .03, '#f3c39c', { edge: .008, n: 10 }); },
  /* the moment of shock: she looks up, right into the lens */
  decke: k => { schultern(k); k.kurve([[-.17, -.02], [-.15, .13], [0, .2], [.15, .13], [.17, -.02], [.1, -.14], [-.1, -.14]], HAAR, { edge: .012 }); k.kurve([[-.12, .01], [-.09, .1], [.09, .1], [.12, .01], [.07, -.1], [-.07, -.1]], '#f3c39c', { edge: .008 }); for (const s of [-1, 1]) { k.dot(s * .05, .028, .039, F.creme); k.dot(s * .05, .028, .017, F.tusche); k.dot(s * .05 + .006, .036, .006, '#fff'); k.g.strokeStyle = F.rot; k.g.lineWidth = .013; k.g.beginPath(); k.g.ellipse(s * .05, .028, .044, .042, 0, 0, 7); k.g.stroke(); k.line([[s * .02, .084], [s * .085, .092]], '#6d7288', .012); } k.line([[-.01, .032], [.01, .032]], F.rot, .012); k.cut([[-.012, -.03], [.014, -.03], [0, .01]], '#e2a67e', { edge: .004, jit: 0 }); k.dot(0, -.062, .016, '#4c0f1d', .013); hoerer(k, .22, -.03, 1.5, .9); },
  /* on the chair, her back to us, one hand up */
  stuhl: k => { k.rect(-.2, -.2, .4, .36, '#a9743b', { edge: .014 }); k.rect(-.22, -.27, .44, .08, '#7d4629', { edge: .012 }); for (const q of [-.12, 0, .12]) k.line([[q, -.18], [q, .14]], '#8a5a30', .012); k.kurve([[-.24, .02], [-.36, .1], [-.32, .17], [-.17, .08]], K2, { edge: .01 }); k.ell(-.35, .14, .035, .03, '#f3c39c', { edge: .008, n: 10 }); k.kurve([[.24, .02], [.36, .08], [.33, .16], [.17, .08]], K2, { edge: .01 }); k.ell(.35, .12, .035, .03, '#f3c39c', { edge: .008, n: 10 }); schultern(k); scheitel(k); },
  /* only what does not fit under the desk */
  tisch: k => { for (const s of [-1, 1]) { k.kurve([[s * .03, -.2], [s * .09, -.2], [s * .1, -.05], [s * .03, -.05]], '#f3c39c', { edge: .008 }); k.kurve([[s * .025, -.29], [s * .09, -.3], [s * .1, -.19], [s * .03, -.18]], F.tusche, { edge: .008 }); } k.kurve([[-.17, .12], [.17, .12], [.2, -.02], [.12, -.12], [0, -.1], [-.12, -.12], [-.2, -.02]], K, { edge: .012 }); k.line([[0, -.09], [0, .06]], K2, .012); }
};
function bau() {
  if (G) return G; const kamera = B.kamera(); G = gruppe(kamera, 0, 0, -D); G.visible = false; reseed(4711); const rand = Array.from({ length: 34 }, (_, i) => { const w = i / 34 * 6.2832, q = i % 2 ? 1 : 1.03 + (i * .618 % 1) * .1; return [Math.cos(w) * RX * q, Math.sin(w) * RY * q]; });
  const raum = Q.raum = gruppe(G, 0, MITTE, -.02); // the office from above: carpet, desk, file cabinet
  put(raum, card(2.6, 1.7, k => { k.g.translate(0, .85); for (let i = 0; i < 9; i++) { k.flat(-1.3, -.85 + i * .19, 2.6, .19, i % 2 ? '#8a5a34' : '#7f5230'); k.line([[-1.3, -.85 + i * .19], [1.3, -.85 + i * .19]], '#5e3a1e', .008); } k.rect(-.86, -.44, 1.5, .84, '#8a3558', { edge: .015 }); k.g.strokeStyle = F.gold; k.g.lineWidth = .014; k.g.strokeRect(-.8, -.38, 1.38, .72); k.rect(.74, -.2, .3, .6, '#4a2a1c', { edge: .014 }); for (let i = 0; i < 7; i++) k.rect(.78, -.16 + i * .075, .22, .06, ['#c93524', '#d99a1c', '#2f7f86', '#e6dcc0', '#5d7a3a'][i % 5], { edge: .004, jit: .004 }); k.ell(-.88, .42, .12, .1, '#3f7d4a', { edge: .012, n: 11 }); k.ell(-.88, .42, .05, .05, '#5f9a45', { edge: 0 }); }, { px: 420, glow: '#ffe2b4', glowI: .85, cast: false }), 0, -.85, -.06);
  Q.wesen = {}; for (const n in FIGUR) { const g = Q.wesen[n] = gruppe(raum, 0, 0, n === 'tisch' ? -.045 : -.02); put(g, flach(.95, .8, FIGUR[n]), 0, -.4, 0); g.visible = false; }
  Q.tisch = put(raum, flach(1.1, .56, k => { k.rect(-.46, -.19, .92, .38, '#7d4629', { edge: .018 }); k.rect(-.3, -.1, .2, .24, F.creme, { edge: .006 }); k.rect(-.26, -.12, .2, .24, '#f5ecd2', { edge: .006 }); for (let i = 0; i < 4; i++) k.line([[-.23, .07 - i * .04], [-.1, .07 - i * .04]], '#8a7d5a', .006); k.rect(.02, -.15, .24, .05, F.gold, { edge: .006 }); k.kurve([[.2, -.02], [.38, -.02], [.36, .13], [.22, .13]], F.rot, { edge: .01 }); k.ell(.29, .05, .035, .035, F.creme, { edge: .005, n: 12 }); k.line([[.35, .1], [.42, .14], [.4, .02], [.45, -.06]], F.tusche, .01); }), .12, .02 - .28 + .2, -.035);
  Q.fleck = put(raum, flach(.5, .3, k => { k.kurve([[-.2, 0], [-.08, -.09], [.12, -.08], [.2, .02], [.08, .1], [-.1, .09]], '#5c3a22', { edge: 0 }); k.kurve([[-.09, 0], [0, -.03], [.1, .01], [0, .04]], '#a9d4e6', { edge: 0 }); }), -.46, -.3 - .15, -.05);
  Q.telefon = put(raum, flach(.6, .5, k => { k.ell(0, -.02, .09, .075, '#f3c39c', { edge: .014, n: 12 }); hoerer(k, 0, .06, 0, 2); }), .2, 0, .02); Q.telefon.visible = false;
  // the boards around it, broken edge first
  put(G, card(5.6, 4, k => { k.g.translate(0, 2 + MITTE); for (let i = 0; i < 14; i++) { const y = -2.3 + i * .34; k.flat(-2.8, y, 5.6, .34, ['#3d435a', '#363c52', '#434960'][i * 7 % 3]); k.line([[-2.8, y], [2.8, y]], '#1c2032', .02); const x = -2.4 + (i * 1.7 % 4.6); k.line([[x, y], [x, y + .34]], '#1c2032', .016); k.dot(x + .06, y + .08, .014, '#161a2a'); k.dot(x + .06, y + .26, .014, '#161a2a'); } k.g.save(); k.cut(rand.map(([x, y]) => [x * 1.09, y * 1.13]), '#a08a78', { edge: .03, shade: 0, jit: 0 }); k.cut(rand.map(([x, y]) => [x * 1.03, y * 1.04]), '#2a1c1c', { edge: 0, shade: 0, jit: 0 }); k.g.globalCompositeOperation = 'destination-out'; const p = new Path2D(); rand.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y)); p.closePath(); k.g.fill(p); k.g.restore(); }, { px: 260, glow: '#ffffff', glowI: .16, cast: false }), 0, -2, 0);
  return G;
}
/* where she stands in the picture: x, y, size, turned by */
const ORT = { telefoniert: [-.2, -.24, 1, 0], decke: [-.42, -.2, 1.3, .06], stuhl: [-.42, -.16, 1.5, 0], telefon: [-.42, -.16, 1.62, 0], tisch: [.12, -.2, 1.15, 0] };
function stelle(n) { // n: step of the stage, 12 per second
  const w = was === 'telefon' ? 'stuhl' : was, g = Q.wesen[w]; for (const k in Q.wesen) Q.wesen[k].visible = k === w; let [x, y, s, r] = ORT[was]; if (was === 'telefoniert') { const p = (n % 40) / 40, z = p < .5 ? p * 4 - 1 : 3 - p * 4; x += z * .3; y += Math.abs(Math.sin(n * .9)) * .015; r = (p < .5 ? -1 : 1) * .5 + Math.sin(n * .9) * .06; } if (was === 'stuhl') { r = Math.sin(n * .7) * .07; x += Math.sin(n * .7) * .02; } if (was === 'telefon') r = Math.sin(n * .7) * .03; if (was === 'tisch') { r = Math.sin(n * .8) * .06; x += Math.sin(n * .35) * .05; }
  g.position.x = x; g.position.y = y; g.scale.setScalar(s); g.rotation.z = r; Q.telefon.visible = was === 'telefon'; if (was === 'telefon') { const auf = n % 6 < 3; Q.telefon.position.set(x + .12, y + (auf ? .02 : -.04) - .1, .02); Q.telefon.scale.setScalar(auf ? 1.45 : 1.1); }
}
/* telefoniert, decke, stuhl, telefon, tisch. What she does down there; the hero is never seen by her */
export async function blick(z, zack) { bau(); if (!ORT[z]) return; was = z; stelle(zeit); if (zack || z !== 'decke' || !sichtbar) return; const g = Q.wesen.decke; Q.wesen.telefoniert.visible = true; g.visible = false; Q.wesen.telefoniert.position.set(ORT.decke[0], ORT.decke[1], -.02); halt = true; const alt = G; await warte(.55); if (G !== alt) return; halt = false; stelle(zeit); for (const s of [1.12, 1.4, 1.3]) { g.scale.setScalar(s); await warte(TAKT); if (G !== alt) return; } } // first she stands there, then the face turns up
let halt = false; B.raeumer.add(() => { halt = false; });
B.beimSchuss.add(name => { const an = name === 'blick'; if (an === sichtbar) return; if (an) { if (B.ortIst() !== 'dach') return; bau(); stelle(zeit); auf = .35; } sichtbar = an; if (G) { G.visible = an; masse(); } });
const masse = () => { const s = Math.min(1, B.kamera().aspect / 1.62), q = 1 + (1 - Math.min(1, auf)) * .5; G.scale.setScalar(Math.max(.85, s) * q); };
B.schritte.add(n => { zeit = n; if (!G || !sichtbar) return; auf += (1 - auf) * .6; masse(); if (!halt) stelle(n); });
export const offen = () => sichtbar;
/* her head on the screen, for the speech bubble */
export function kopfPunkt() { const [x, y] = Q.wesen ? [Q.wesen[was === 'telefon' ? 'stuhl' : was].position.x, Q.wesen[was === 'telefon' ? 'stuhl' : was].position.y] : [0, 0], s = Math.max(.85, Math.min(1, B.kamera().aspect / 1.62)); return [innerWidth / 2 + x * s / HOCH * innerHeight, innerHeight / 2 - (y + MITTE + .12) * s / HOCH * innerHeight]; }
export const zustand = () => (sichtbar ? was : '');
