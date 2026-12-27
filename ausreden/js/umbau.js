// Between act 1 and act 2: the scenery is changed on the open stage, at the beginning of episode 11. The hall of the museum flies up on ropes behind Brömmel's back, then the street comes in from all sides.
// The pieces are not listed anywhere: whatever a place consists of is sorted by size and position (`stuecke`), so it goes on working when something is added to the street.
import * as B from './buehne.js';
import * as R from './regie.js';
import { card, put, gruppe, dispose, reseed } from './papier.js';
import { boden } from './pappe11.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import { LAUNE } from './figuren.js';

const TAKT = 1 / 12, MITTE = 1.2, WO = MITTE + .1, BILD = [MITTE, 3.3, 13.4, MITTE, 3, 0]; // the shot ampel11 of episode 11: nothing jumps when the street takes over
let Q = {}, G = null; const f = () => B.fig['BRÖMMEL'];
B.raeumer.add(() => { if (G) { G.removeFromParent(); dispose(G); G = null; } if (Q.da) f().fest = null; Q = {}; });
const lauf = async (n, g) => { const q = Q; for (let i = 1; i <= n; i++) { g(i / n, i); await warte(TAKT); if (Q !== q) return false; } return true; }, ruhe = async s => { const q = Q; await warte(s); return Q === q; };

/* what is always there behind the scenery: a brick wall, ropes, bare boards */
function kahl() {
  if (G) return; reseed(1111); G = gruppe(B.szene());
  put(G, card(30, 13, k => { k.flat(-15, 0, 30, 13, '#4a3431'); for (let y = 0, j = 0; y < 13; y += .42, j++) for (let x = -15 - (j % 2) * .5; x < 15; x += 1) k.flat(x + .03, y + .03, .94, .36, ['#6d4a42', '#654239', '#74514a', '#5e3f38'][(j * 7 + Math.floor(x + 20) * 5) % 4]);
    k.rect(-5.1, 2.5, 2.3, .75, '#e9dfc6', { edge: .04 }); k.text('BITTE RUHE', -3.95, 2.75, .32, '#8f2a24');
    for (const x of [-6.2, -2.6, 3.4, 5.9]) { k.line([[x, 0], [x, 13]], '#b79a68', .06); k.ell(x, 1.35, .2, .42, '#c9ab76', { n: 14, edge: .03 }); k.rect(x - .24, .75, .48, .5, '#3a3f47', { edge: .03 }); }
  }, { px: 64, solid: true, cast: false }), MITTE, 0, -4.4);
  boden(G, 30, 16, k => { for (let y = 0; y < 16; y += .8) { k.flat(-15, y, 30, .8, (y / .8 | 0) % 2 ? '#6b5140' : '#634a3a'); k.flat(-15, y, 30, .035, '#49352a'); } }, MITTE, 10, -.03, { solid: true, px: 40 });
}
/* everything a place consists of and this picture shows, with its size */
function stuecke() {
  const g = B.st.ort().g; g.updateWorldMatrix(true, true); const L = [];
  for (const m of g.children) {
    if (!m.visible) continue; let kasten = null; m.traverse(c => { if (!c.isMesh || !c.visible || !c.geometry) return; c.geometry.boundingBox ?? c.geometry.computeBoundingBox(); const k = c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld); kasten = kasten ? kasten.union(k) : k; });
    if (!kasten) continue; const { min: a, max: b } = kasten, breit = b.x - a.x, hoch = b.y - a.y, x = (a.x + b.x) / 2; if (b.x < -9 || a.x > 13) continue;
    L.push({ m, x, breit, hoch, links: a.x, unten: a.y, p: m.position.clone(), art: hoch < .5 && breit > 8 ? 'boden' : hoch > 8 && breit > 8 ? 'wand' : breit > 8 ? 'oben' : 'ding' });
  } return L;
}
const zurueck = L => { for (const s of L) { s.m.position.copy(s.p); s.m.scale.x = 1; s.m.rotation.z = 0; } };

/* ---------- the museum goes ---------- */
function saal(regie) { regie.ort(['halle', 'tag']); Q = { da: true }; kahl(); const o = B.st.ort(); o.g.position.x = MITTE; o.dino.g.visible = true; o.dino.auge.visible = false; o.dino.g.position.x = o.podest.position.x = -2.7; o.pfosten.visible = false; Q.weg = stuecke(); B.schuss(BILD, true); B.licht(WO, 2.6, .34, .95); regie.auf(['BRÖMMEL', String(WO), 'sofort', 'z=1']); f().lampe.visible = true; f().sofort({ armR: .55, foreR: .3, lookX: 0 }); }
const HAENGT = 4.5; // the skeleton stays hanging where one can see its feet
const hoehe = s => s.m === B.st.ort().dino.g ? HAENGT : 9.5 - Math.min(0, s.unten);
function hoch(s) { // two short tugs, then it goes up
  const y = hoehe(s), v = Math.sign(s.x - MITTE) || 1; fx.quietsch(.45, (s.x - MITTE) / 8); return lauf(11, (p, i) => { const e = i < 3 ? .012 * i : i < 5 ? .03 : .03 + .97 * Math.pow((i - 4) / 7, 1.5); s.m.position.y = s.p.y + y * e; s.m.rotation.z = s.breit < 8 ? v * (i % 2 ? .03 : -.02) * (1 - p) : 0; if (i === 6) fx.wusch(1); });
}
const reihenfolge = L => [...L.filter(s => s.art === 'ding').sort((a, b) => Math.abs(b.x - MITTE) - Math.abs(a.x - MITTE)), ...L.filter(s => s.art === 'wand' || s.art === 'oben')];
/* does not wait: he goes on talking while it happens. He hears something now and then and looks round too late */
function fliegt(zack) {
  const L = reihenfolge(Q.weg); if (zack) { for (const s of L) s.m.position.y = s.p.y + hoehe(s); return; }
  Q.laeuft = (async () => { const alle = []; for (const [i, s] of L.entries()) { alle.push(hoch(s)); if (i === 3 || i === 7) { const v = i === 3 ? -1 : 1; f().setz({ lookX: v, browY: .1 }); ruhe(.45).then(ok => ok && f().setz({ lookX: 0, browY: 0 })); } if (!await ruhe(s.art === 'wand' ? .1 : .38)) return; } await Promise.all(alle); })();
}
async function dreht(zack) {
  const b = f(); if (zack) return b.sofort({ lookX: -.6 }); await Q.laeuft; if (!Q.da) return; R.stille(); if (!await ruhe(.45)) return; b.setz({ ...LAUNE.stutzt, lookX: -1 }); if (!await ruhe(.5)) return; b.setz({ lookX: 1 }); if (!await ruhe(.45)) return; b.setz({ ...LAUNE.schreck, lookX: 0 }); b.impuls({ y: .3 }); fx.klatsch(); await ruhe(.55);
}
/* he looks up; the skeleton swings a little */
async function schautHoch(zack) { const b = f(), d = B.st.ort().dino?.g; if (zack || !d) return; R.stille(); b.setz({ ...LAUNE.stutzt, lookX: -.7, lookY: 1, nod: .1 }); fx.knochen?.(.5, -.2); await lauf(12, p => { d.rotation.z = Math.sin(p * 13) * .045 * (1 - p); }); }

/* ---------- the street comes ---------- */
async function strasse(zack, ort, regie) {
  const b = f(); if (!zack) { R.stille(); b.setz({ ...LAUNE.neutral, lookX: 0, lookY: 0, nod: 0 }); const d = B.st.ort().dino.g, y = d.position.y; fx.wusch(1); if (!await lauf(5, p => { d.position.y = y + 5.5 * p * p; })) return; }
  const pose = { ...b.Z }; ort(['strasse', 'mittag'], true, regie); Q = { da: true }; kahl(); const o = B.st.ort(); o.ampel.setz('aus', true); B.schuss(BILD, true); B.licht(WO, 2.6, .9, 1); regie.auf(['BRÖMMEL', String(WO), 'sofort', 'z=1']); b.lampe.visible = true; b.sofort({ ...pose, x: WO, lookY: 0 });
  if (zack) return; const L = stuecke(), von = a => L.filter(a), boeden = von(s => s.art === 'boden'), waende = von(s => s.art === 'wand'), oben = von(s => s.art === 'oben'), dinge = von(s => s.art === 'ding'), mast = dinge.filter(s => s.hoch > 6 && Math.abs(s.x - 3.2) < 1), rest = dinge.filter(s => !mast.includes(s)), links = rest.filter(s => s.x < -.6), rechts = rest.filter(s => s.x > 4.4), klein = rest.filter(s => !links.includes(s) && !rechts.includes(s)).sort((p, q) => p.x - q.x);
  Q.kommt = L; for (const s of [...waende, ...oben, ...klein, ...mast]) s.m.position.y = s.p.y + 11; for (const s of links) s.m.position.x = s.p.x - 13; for (const s of rechts) s.m.position.x = s.p.x + 9; for (const s of boeden) s.m.visible = false;
  const zu = () => { zurueck(L); for (const s of boeden) s.m.visible = true; }, dann = Promise.all.bind(Promise), faellt = (S, n = 5) => lauf(n, p => { for (const s of S) s.m.position.y = s.p.y + 11 * (1 - p * p); }), wippt = (S, v) => lauf(4, (p, i) => { for (const s of S) s.m.position.y = s.p.y + [v, 0, v * .3, 0][i - 1]; }), schreck = v => { b.impuls({ y: .16, sq: -.06 }); b.setz({ lookX: v }); };
  // the meadow is rolled out from the left like a carpet, and he hops over the edge
  const roll = gruppe(G); put(roll, card(1.1, 1, k => { k.ell(0, .45, .42, .42, '#6fa757', { n: 20, edge: .05 }); k.ell(0, .45, .24, .24, '#8cc06c', { n: 16, edge: .03 }); k.ell(0, .45, .08, .08, '#557f43', { n: 12, edge: .02 }); }, { px: 120 }), 0, 0, 1.6); fx.wusch(1);
  for (const s of boeden) { s.m.visible = s.links < 10; } const von0 = -9, bis = 12; if (!await lauf(12, (p, i) => { const x = von0 + (bis - von0) * p; roll.position.x = x; roll.children[0].rotation.z = 0; for (const s of boeden) { const q = Math.max(.001, Math.min(1, (x - s.links) / s.breit)); s.m.scale.x = q; s.m.position.x = s.links + s.breit * q / 2 + (s.p.x - s.x); } if (i === 6) { schreck(-1); b.impuls({ y: .5 }); fx.stapf(0); } if (i % 3 === 0) fx.papier(.5); })) return; roll.visible = false;
  // the sky falls down
  if (!await faellt(waende)) return; fx.rums(); B.beben(1.1); schreck(0); if (!await wippt(waende, .18)) return; faellt(oben, 4).then(() => fx.papier(.7));
  // the house from the right, the van from the left. It is pushed, nobody drives
  fx.quietsch(.8, .8); if (!await lauf(8, p => { const e = 1 - (1 - p) ** 2; for (const s of rechts) s.m.position.x = s.p.x + 9 * (1 - e); })) return; fx.rums(); B.beben(.6); schreck(1); if (!await ruhe(.2)) return;
  fx.quietsch(.8, -.8); if (!await lauf(11, p => { const e = 1 - (1 - p) ** 2; for (const s of links) s.m.position.x = s.p.x - 13 * (1 - e); })) return; fx.klingel?.(); fx.rums(); B.beben(.8); schreck(-1); if (!await ruhe(.25)) return;
  for (const s of klein) { faellt([s], 4).then(ok => ok && fx.klatsch()); if (!await ruhe(TAKT * 1.5)) return; } if (!await ruhe(.45)) return;
  // and last the traffic light, right beside him
  if (!await faellt(mast, 4)) return; fx.rums(); fx.klatsch(); B.beben(2); b.setz({ ...LAUNE.schreck, lookX: 1, lookY: .4 }); b.impuls({ y: .45, sq: -.12, x: -.1 }); if (!await wippt(mast, .3)) return; await dann([lauf(8, p => { for (const s of mast) s.m.rotation.z = Math.sin(p * 11) * .035 * (1 - p); })]); if (!Q.da) return; zu(); await ruhe(.2);
}
/* one lamp after the other goes out, with a clunk. In the dark he leaves */
async function licht(zack) { const b = f(), weg = () => { b.g.visible = false; }; if (zack) { B.licht(0, 2.6, .3, 0); return weg(); } R.stille(); b.setz({ ...LAUNE.stutzt, lookX: 0 }); for (const h of [.62, .3, 0]) { fx.klack(); fx.stapf(0); B.st.hellZ = B.st.hell = h; if (!await ruhe(.42)) return; } weg(); await ruhe(.5); }

export const umbau = (z, zack, ort, regie) => z === 'saal' ? saal(regie) : z === 'weg' ? fliegt(zack) : z === 'dreht' ? dreht(zack) : z === 'hoch' ? schautHoch(zack) : z === 'strasse' ? strasse(zack, ort, regie) : z === 'dunkel' ? licht(zack) : null;
/* for the test that resumes at every line */
export const zustandUmbau = () => (Q.da ? [B.ortIst(), +f().g.visible] : 0);
