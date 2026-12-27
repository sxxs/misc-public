// The stage: renderer, light, camera, characters, flying things. Paper moves at 12 fps, light and lens at full rate.
import * as T from 'three';
import { card, put, gruppe, F, dispose } from './papier.js';
import { ORTE } from './orte.js';
import { warte, pausiert } from './uhr.js';
import { lesen, schreiben } from './speicher.js';
import { regen } from './ton.js';
import { dino, dinokopf } from './dino.js';
import { fremder } from './fremder.js';
import * as Fl from './flaechen.js';
import { kind, opa, lehne, kurz } from './figuren11.js';
import { braeutigam } from './figuren13.js';
import { Figur, held, broemmel, schacht, kowalke, guide, statue, ida, zahl, klasse, mama, mutter, eltern, tropfen, LAUNE, mundFuer } from './figuren.js';

const q = new URLSearchParams(location.search), LOW = q.has('low');
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCHUSS = { // camera shots: position, look-at
  zwei: [0, 2.7, 12, 0, 2.5, 0], total: [0, 3.1, 14.6, 0, 2.6, 0], held: [1.7, 2.35, 7.8, 1.75, 2.3, 0], npc: [-2.1, 2.9, 8.4, -2.05, 2.8, 0],
  thron: [2.3, 2.75, 11.4, 2.3, 2.5, 0], kisten: [-.3, 2.5, 5.3, -.3, 2.28, -2.3], kopfkiste: [4.65, 2.3, 3.9, 4.5, 1.78, -1.9], salat: [5.4, 2.5, 5.2, 5.05, 2.3, -.4], sieb: [5.9, 2.8, 4.2, 5.6, 2.75, .1], leer: [.9, 1.9, 2.4, .95, 1.63, -1.2], alle: [-.35, 2.85, 14, -.35, 2.5, 0],
  schild: [-.6, 3.1, 9.5, -.6, 3.9, -1.5], schloss: [.1, 2.3, 2.5, .1, 2.15, -1.4], yvonne: [-.42, 1.3, 2.2, -.42, 1.15, -2],
  kaiser: [4, 2.5, 7.2, 4.1, 2.4, -.4], dino: [.1, 3.4, 6, .15, 3.3, -1.9], drei: [-.2, 2.8, 13, -.2, 2.5, 0], tuer: [-1.7, 2.7, 9.6, -1.9, 2.5, 0], hand: [2.3, 2.1, 6.4, 2.3, 2.1, .3], fern: [0, 3.4, 17, 0, 2.9, 0], helm: [5, 2.7, 6.8, 5, 2.4, .1], sockel: [.6, 2.6, 9.4, .7, 2.3, -.6], statue: [-3, 2.9, 8.2, -3.1, 2.7, -1], held2: [2.7, 2.35, 7.8, 2.75, 2.3, 0],
  bildschirm: [4.1, 2.75, 4.7, 4.1, 2.85, 0], guide: [.1, 2.3, 1.9, .1, 2.36, -.4], kammer: [2.05, 2.85, 9.2, 2.05, 2.95, 0], kammertuer: [.4, 2.85, 10, .4, 2.75, 0], grill: [4.1, 2.9, 8.2, 4.1, 2.75, 0], flur: [-.35, 3.1, 14.2, -.35, 2.85, 0], besen: [1.15, 2.75, 10.6, 1.15, 2.55, 0], dinoleer: [-.3, 4.2, 11.2, -.3, 2.15, -1.2],
  stein: [.9, 1.75, 4.6, .9, 1.72, .6], draussen: [-3, 3, 11.6, -3, 3.1, 0], tuerweit: [-.1, 3, 14.4, -.1, 3.05, 0], abreise: [-2.5, 2.95, 14.3, -2.5, 2.75, 0], mutter: [4.4, 2, 7.6, 4.4, 1.95, .7],
  schildchen: [0, 2.7, 12, 0, 2.5, 0], formular: [0, 2.7, 12, 0, 2.5, 0] // these two are held up in front of the lens, see flaechen.js: the shot behind them stays as it is
};
const HART = new Set(['bettfern10', 'fahrt10', 'stau11', 'kabine11', 'huhn11', 'zettel11', 'knopf11', 'kasten11', 'ruecken11', 'lehne11', 'schild11', 'tafel11', 'schleifen11', 'kurz11', 'winkt11', 'klecks11', 'druck11', 'lampe11', 'nummer11', 'tasche11', 'autos11', 'juckt11', 'weste11', 'dach11', 'loeffel11', 'stau12', 'opa12', 'koffer12', 'kurz12', 'kino12', 'sessel12', 'uhr12', 'fleck12', 'fenster12', 'buch12', 'nah12', 'kreis13', 'paar13', 'socken13', 'schuhe13', 'klappe13', 'bank13', 'decke13', 'wache13', 'kasten13']); let warHart = false; // these stand somewhere else on the stage: always a cut, on the way there and on the way back
let ortTag = false, R, S, C, spot, warm, kalt, himmel, staub, strahl, ort, ortName, ente, n = 0, acc = 0, last = 0;
const cam = new Float32Array(6), ziel = new Float32Array(6);
export const fig = {};
export const st = { sus: 0, spotZ: [1.5, 1.9], spotW: .3, spotWZ: .3, hell: 1, hellZ: 1, wackel: 0, ort: () => ort, warmZ: 1 };
const bau = { HELD: held, 'BRÖMMEL': broemmel, SCHACHT: schacht, KOWALKE: kowalke, AUDIOGUIDE: guide, STATUE: statue, IDA: ida, ZAHL: zahl, KLASSE: klasse, MAMA: mama, MUTTER: mutter, ELTERN: eltern, DINO: dino, DINOKOPF: dinokopf, FREMDER: fremder, OPA: opa, LEHNE: lehne, KURZ: kurz, 'BRÄUTIGAM': braeutigam, 'DRÜBEN': p => new Figur(p, 'DRÜBEN') /* only a voice */, SCHULE: p => new Figur(p, 'SCHULE') };
/* Act 2 has a hero of its own: `held` of an episode in folgen.js. fig.HELD is always the one who plays, the other is not on the stage. Without an argument the one from the museum is back */
const helden = {}; export function heldIst(wer = 'museum') { const neu = helden[wer] ?? helden.museum; if (fig.HELD === neu) return; fig.HELD.g.visible = false; neu.g.visible = false; fig.HELD = neu; }
export const alleHelden = () => Object.values(helden);
const horcher = new Set();
export const schritte = new Set(), raeumer = new Set(), szene = () => S, kamera = () => C; // called 12 times a second; called before every change of place
export const beimSchuss = new Set(); // called with the name of every new shot (an array may carry one: s.name)
export const proBild = f => { horcher.add(f); return () => horcher.delete(f); };

function weich() { // soft radial sprite
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
}
export function init(canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('test') });
  R.shadowMap.enabled = true; R.localClippingEnabled = true; /* episode 8: heads in a hole */ R.shadowMap.type = T.PCFShadowMap;
  S = new T.Scene(); S.background = new T.Color('#071317'); C = new T.PerspectiveCamera(30, 1, .1, 60);
  himmel = new T.HemisphereLight('#fff', '#000', 1); S.add(himmel);
  warm = new T.PointLight('#fa6', 9, 11, 1.5); kalt = new T.PointLight('#6af', 9, 9, 1.4); S.add(warm, kalt);
  spot = new T.SpotLight('#ffe2a0', 90, 40, .3, .4, 1.55); spot.castShadow = !LOW; spot.shadow.mapSize.set(LOW ? 512 : 2048, LOW ? 512 : 2048); spot.shadow.bias = -.0016; spot.shadow.radius = 3; S.add(spot, spot.target);
  // dust in the air
  const N = 170, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - .5) * 13; p[i * 3 + 1] = Math.random() * 6; p[i * 3 + 2] = Math.random() * 5 - 1.4; }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3));
  staub = new T.Points(geo, new T.PointsMaterial({ map: weich(), color: '#ffe6b0', size: .055, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); S.add(staub);
  // visible torch beam: a quad with a gradient, stretched between torch and target
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 128; const g = bc.getContext('2d'), im = g.createImageData(256, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const u = x / 255, v = Math.abs(y / 127 - .5) * 2, w = .07 + u * .93, e = Math.max(0, 1 - v / w), a = Math.pow(e, .8) * (1 - u) * .75 + e * .06 * (1 - u); const i = (y * 256 + x) * 4; im.data[i] = 255; im.data[i + 1] = 232; im.data[i + 2] = 175; im.data[i + 3] = a * 255; }
  g.putImageData(im, 0, 0); const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace;
  const bg = new T.PlaneGeometry(1, 1); bg.translate(.5, 0, 0);
  strahl = new T.Mesh(bg, new T.MeshBasicMaterial({ map: bt, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); strahl.visible = false; S.add(strahl);
  for (const k in bau) { fig[k] = bau[k](S); fig[k].g.visible = false; } helden.museum = fig.HELD; helden.eiswagen = kind(S); helden.eiswagen.g.visible = false;
  Fl.einrichten(C, S); schuss('zwei', true); setzStufe(stufe); addEventListener('resize', groesse); canvas.addEventListener('webglcontextlost', verloren); canvas.addEventListener('webglcontextrestored', () => { clearTimeout(rettung); frei = Infinity; });
  last = performance.now(); requestAnimationFrame(bild);
}
function groesse() { const [f] = STUFEN[stufe]; R.setPixelRatio(LOW ? Math.min(devicePixelRatio || 1, .45) : Math.min(devicePixelRatio || 1, 2, Math.sqrt(4e6 / Math.max(1, innerWidth * innerHeight))) * f); R.setSize(innerWidth, innerHeight, false); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); }

/* ---------- picture quality: goes down when the machine cannot keep up, and is remembered on this device ---------- */
const STUFEN = [[1, 2048], [.75, 1024], [.5, 0]], SPARSAM = STUFEN.length - 1, KEY = 'ausreden:bild'; // share of the full resolution (4 megapixels at most), size of the shadow map, 0: no shadows
export const BILD = { auto: 'automatisch', schoen: 'schön', sparsam: 'sparsam' };
let bildWahl = 'auto', stufe = 0; try { const b = JSON.parse(lesen(KEY)) ?? {}; if (Object.hasOwn(BILD, b.wahl)) bildWahl = b.wahl; if (STUFEN[b.stufe]) stufe = b.stufe; if (stufe && !(Date.now() - b.seit < 14 * 864e5)) stufe--; } catch { } // after two weeks one step better gets another chance
if (bildWahl !== 'auto') stufe = bildWahl === 'schoen' ? 0 : SPARSAM;
let frei = Infinity, zeit = 0, bilder = 0, zaeh = []; // frei: when measuring may start. zeit, bilder: the stretch being measured. zaeh: when frames took very long
const vonVorn = () => { zeit = bilder = 0; zaeh = []; };
function setzStufe(n) {
  stufe = n; const s = LOW ? 512 : STUFEN[n][1], h = spot.shadow; spot.castShadow = !LOW && s > 0; if (s && h.mapSize.x !== s) { h.mapSize.set(s, s); h.map?.dispose(); h.map = null; } groesse(); vonVorn(); frei = Infinity;
}
const merkBild = () => schreiben(KEY, JSON.stringify({ wahl: bildWahl, stufe, seit: Date.now() }));
export const welchesBild = () => bildWahl;
export function waehleBild(w) { bildWahl = w; setzStufe(w === 'sparsam' ? SPARSAM : 0); merkBild(); }
/* Judged by time, not by the number of frames. The limit lies below 30 frames per second, because devices that save power stop at exactly that */
function miss(now, dauer) {
  if (LOW || bildWahl !== 'auto' || stufe === SPARSAM) return; if (document.hidden || pausiert() || !ort || dauer > 5) { vonVorn(); frei = Infinity; return; }
  if (frei === Infinity) { frei = now + 1000; return; } if (now < frei) return; // a new place has just been drawn for the first time
  if (dauer > .2) { zaeh = [...zaeh.filter(t => now - t < 5000), now]; if (zaeh.length > 2) { setzStufe(SPARSAM); merkBild(); return; } }
  zeit += Math.min(dauer, .25); bilder++; if (zeit < 1.5) return; if (bilder / zeit < 28) { setzStufe(stufe + 1); merkBild(); } else zeit = bilder = 0; // a single hiccup is no reason
}
/* The graphics card has let go of us. Mostly it comes back within a moment and three.js rebuilds everything; if not, only loading the page again helps */
let rettung; function verloren(e) { e.preventDefault(); if (!pausiert() && document.querySelector('#vorhang').classList.contains('auf')) dispatchEvent(new Event('pause')); /* not in the menus */ clearTimeout(rettung); rettung = setTimeout(() => dispatchEvent(new Event('klemmt')), 3000); }

export function setzOrt(name, tag = false) { // tag: the same place by day
  st.alarm = false; tafelWeg(); for (const k in fig) fig[k].g.visible = false; // also when the place stays the same: whoever is needed gets an entrance
  for (const f of raeumer) f(); Fl.zurueck(); regen(name === 'eingang' && !tag); vonVorn(); frei = Infinity; if (ortName === name && ortTag === tag) return; if (ort) { S.remove(ort.g); dispose(ort.g); }
  ort = ORTE[name](tag); ortName = name; ortTag = tag; S.add(ort.g); const l = ort.licht; S.background.set(l.bg);
}
export const BALKEN = 3.5; // height at which the beam in the store rests on the hero's head
export const ortIst = () => ortName;
export const zielwerte = () => [...ziel].map(x => Math.round(x * 100) / 100);
export function schuss(name, sofort) { for (const f of beimSchuss) f(name?.name ?? name); Fl.zeig(name, sofort); if (Fl.offen()) return; const s = Array.isArray(name) ? name : SCHUSS[name] ?? SCHUSS.zwei; ziel.set(s); const hart = HART.has(name?.name ?? name); if (sofort || s.name === 'blick' || hart || warHart) { cam.set(s); lowN = -1; } /* also in the cheap mode the new picture is there at once, before anybody speaks in it */ warHart = hart; /* that picture hangs in front of the lens: on a flight it would pass through the lamps */ }
/* a camera on wheels, for the length of one picture: called for every frame */
export const fahre = s => { ziel.set(s); cam.set(s); };
export function auf(name, x, o = {}) { // bring a character on, sliding in from the wing
  const f = fig[name]; f.frisch?.(); const rein = o.von ?? (x < 0 ? -8 : 8); if (o.sofort) f.sofort({ x }); else { f.P.x = rein; f.setz({ x }); }
  f.g.position.x = f.P.x; // at once: the next step of the figure is up to 1/12 s away, until then it would flash up at its old place
  f.sofort({ y: o.y ?? 0 }); f.g.position.y = f.P.y; f.g.visible = true; f.setz({ ...LAUNE.neutral, lookX: x < 1 ? 1 : -1 }); if (o.z !== undefined) f.g.position.z = o.z; return f;
}
export function ab(name, seite = -8) { const f = fig[name]; f.setz({ x: seite }); setTimeout(() => { if (Math.abs(f.Z.x) > 6) f.g.visible = false; }, name === 'DINO' ? 5000 : 1500); } // it walks, everybody else is pushed
export const laune = (name, l, extra) => fig[name]?.setz({ ...(fig[name].launen?.[l] ?? LAUNE[l] ?? LAUNE.neutral), ...extra });
export const lichtAus = hell => { st.folgt = null; st.dunkel = true; st.hellZ = hell; };
export function lichtFolgt(name, y, w, hell) { licht(fig[name].g.position.x, y, w, hell); st.folgt = fig[name]; spot.target.position.set(st.spotZ[0], y, 0); st.spotW = w; }
export function licht(x, y, w = .3, hell = 1) { st.folgt = null; st.dunkel = false; st.spotZ = [x, y]; st.spotWZ = w; st.hellZ = hell; }
export function schirm(name, hoch = fig[name].kopfH) { const f = fig[name]; return punkt(f.Z.x + (f.kopfX?.() ?? 0), f.Z.y + hoch * f.g.scale.y, f.g.position.z); } // head position on screen, for speech bubbles
export function punkt(px, py, pz) {
  // measured with the camera's target position, so that bubbles do not depend on a running move
  const p = C.position.clone(), qn = C.quaternion.clone(), z = ziel, weit = Math.max(1, 1.62 / C.aspect); C.position.set(z[0], z[1], z[5] + (z[2] - z[5]) * weit); C.lookAt(z[3], z[4] - .28, z[5]); C.updateMatrixWorld();
  const v = new T.Vector3(px, py, pz).project(C); C.position.copy(p); C.quaternion.copy(qn); C.updateMatrixWorld(); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
}
export { mundFuer };
export function neueEnte() { const ente = gruppe(S); put(ente, card(2.2, 1.5, k => { k.kurve([[-.85, .75], [-.4, .3], [.3, .28], [.6, .55], [.45, .8], [-.2, .85]], F.creme); k.kurve([[.3, .55], [.55, .5], [.72, .85], [.72, 1.15], [.45, 1.25], [.32, 1]], '#3f7d4a'); k.kurve([[.66, .92], [1, .86], [1, .98], [.7, 1.08]], '#f08a24'); k.dot(.55, 1.08, .045, F.tusche); k.rect(.28, .62, .34, .08, F.rot, { edge: .015 }); }), 0, 0, 0); ente.fl = put(ente, card(1.2, 1.2, k => k.kurve([[-.3, .1], [.3, .1], [.05, .7], [-.5, 1]], '#cfd6da')), -.1, .6, .06); return ente; }
export function flugente() { // the universal distraction
  ente ??= neueEnte();
  ente.visible = true; ente.t = 0; ente.position.set(-9, 3.7, 1.9);
}
export function konfetti(k = 70) {
  const cols = [F.rot, F.gelb, F.creme, '#2f7f86', '#e98fae']; const g = gruppe(S), teile = [];
  for (let i = 0; i < k; i++) { const c = new T.Mesh(new T.PlaneGeometry(.1 + Math.random() * .1, .07 + Math.random() * .1), new T.MeshStandardMaterial({ color: cols[i % 5], side: T.DoubleSide, roughness: .9 })); c.position.set((Math.random() - .5) * 9, 6 + Math.random() * 3.5, .4 + Math.random() * 2); c.userData = { v: 1.1 + Math.random() * 1.3, a: Math.random() * 6, r: Math.random() * 6 }; g.add(c); teile.push(c); }
  const weg = proBild((dt, t) => { let lebt = false; for (const c of teile) { const u = c.userData; if (c.position.y > .03) { lebt = true; c.position.y -= u.v * dt; c.position.x += Math.sin(t * 2 + u.a) * dt * .6; c.rotation.set(t * u.r, t * 2 + u.a, u.a); } } if (!lebt || t - t0 > 14) { weg(); S.remove(g); dispose(g); } }); const t0 = performance.now() / 1000;
}
/* ---------- episode 4: everything that flies or hangs. State first, then the movement in steps of 1/12 s ---------- */
const TAKT = 1 / 12;
/* a message leaves as a paper letter; x, y, z: where it comes from, nah: seen from close by */
export async function brief(x, y, z, nah) {
  const b = gruppe(S, x, y, z); put(b, card(1.3, .95, k => { k.rect(-.55, .06, 1.1, .76, F.creme, { edge: .04 }); k.line([[-.53, .8], [0, .36], [.53, .8]], '#c9a062', .035); k.ell(0, .38, .12, .12, F.rot, { n: 9, edge: .02 }); }, { glow: '#fff4dc', glowI: .25, cast: false }), 0, -.44, 0);
  for (const [s, e] of [[-1, 0], [1, .02]]) { const f = put(b, card(1.4, .8, k => k.kurve([[s * .02, .1], [s * .3, .1], [s * .62, .42], [s * .56, .7], [s * .24, .46]], '#cfd6da', { edge: .025 }), { cast: false }), s * .46, -.1, -.03 + e); f.name = 'f'; }
  const s = nah ? .42 : .85, h = nah ? .34 : .8; for (let i = 0; i < 10; i++) { const p = i / 9, q = s * Math.min(1, .3 + i * .28); b.scale.set(q, q, 1); b.position.set(x - Math.sin(p * 3) * h * .9 + p * p * h, y + (i < 3 ? i * .06 * h : (p * p * 5 + .1) * h), z + .1 + p * h * 1.4); b.rotation.z = Math.sin(i * 1.3) * .16 - p * .25; b.children.forEach(f => { if (f.name) f.scale.y = i % 2 ? 1 : -.5; }); await warte(TAKT); }
  S.remove(b); dispose(b);
}
/* the notice: word cards on a board that hangs in front of everybody, with one loose red exclamation mark */
let schildT = null; const TEXT = { kommt: ['KOMMT', 'NICHT', 'ALLE SIND KRANK!', true], bleibt: ['BLEIBT', 'NICHT', 'NACH HAUSE GEHEN!', false] }; // last: the mark starts behind the second word and moves to the first
export function tafelWeg() { if (schildT) { S.remove(schildT.g); dispose(schildT.g); schildT = null; } }
export function tafel(art, fertig) { // builds it; fertig: already changed
  tafelWeg(); const [a, b, c, zurueck] = TEXT[art], g = gruppe(S, 0, .32, 3.1), G = document.createElement('canvas').getContext('2d'), wort = (t, gr, y, col) => { G.font = '100px Bowlby'; const w = G.measureText(t).width / 100 * gr + gr * .3; return Object.assign(put(g, card(w + .2, gr * 1.5, k => { k.cut([[-w / 2, .05], [w / 2, .08], [w / 2 - .02, gr * 1.24], [-w / 2 + .02, gr * 1.2]], col, { edge: .03 }); k.text(t, 0, gr * .3, gr); }, { px: 170, glow: '#ffffff', glowI: .42 }), 0, y, .05), { w }); };
  put(g, card(6.7, 2.7, k => { k.cut([[-3.2, .08], [3.2, .05], [3.18, 2.5], [-3.18, 2.54]], '#c08a4c', { edge: .06 }); for (const y of [.65, 1.3, 1.95]) k.line([[-3.1, y], [3.1, y + .02]], 'rgba(90,50,15,.35)', .025); for (const x of [-2.9, 2.9]) k.dot(x, 2.3, .07, '#5a3a22'); }, { glow: '#ffffff', glowI: .3 }), 0, 0, 0);
  for (const x of [-2.9, 2.9]) put(g, card(.2, 5, k => k.line([[0, 0], [0, 5]], '#e2cfa0', .07)), x, 2.3, .02);
  const A = wort(a, .63, 1.36, F.creme), N = wort(b, .63, 1.32, F.creme), U = wort(c, .56, .28, F.gelb), m = gruppe(g, 0, 2.4, .12), mb = .5, lu = .14; A.rotation.z = .015; N.rotation.z = -.012; if (U.w > 6.1) U.scale.x = 6.1 / U.w;
  put(m, card(.7, 1.4, k => { k.kurve([[-.15, 1.2], [.15, 1.2], [.09, .42], [-.09, .42]], F.rot, { edge: .045 }); k.ell(0, .2, .13, .13, F.rot, { n: 10, edge: .04 }); k.dot(0, 1.12, .035, '#d8d8d8'); }, { glow: '#ffffff', glowI: .55 }), 0, -1.16, 0);
  // two layouts: the mark behind the first word (1) or behind the second (0)
  const ges = A.w + N.w + mb + lu, l = -ges / 2, platz = p => { A.position.x = l + A.w / 2; N.position.x = l + A.w + lu * (.6 + p * .4) + N.w / 2 + p * mb; m.position.x = p > .5 ? l + A.w + mb / 2 + .03 : l + ges - mb / 2 + .06; }; const x1 = l + A.w + mb / 2 + .03, x0 = l + ges - mb / 2 + .06, von = zurueck ? 0 : 1; platz(fertig ? 1 - von : von);
  const h = gruppe(g, 3.5, -.6, .3); put(h, card(3.4, 2.4, k => { k.kurve([[1.55, -.1], [1.55, .5], [.3, .62], [.25, .2]], '#c7b38c'); k.rect(-1.25, .32, 1.7, .13, '#b98b52', { edge: .03 }); k.kurve([[-1.42, -.02], [-1.12, -.02], [-1.1, .82], [-1.44, .82]], '#5c6a75', { edge: .04 }); k.kurve([[.02, .2], [.42, .18], [.46, .6], [.04, .62]], F.haut2, { edge: .035 }); }, { glow: '#ffffff', glowI: .4 }), 0, 0, 0); h.visible = false;
  schildT = { g, h, m, x0, x1, von, platz }; return schildT;
}
export async function tafelSpiel(art, fx) {
  const t = tafel(art), { g, h, m } = t, setzN = p => { const x = m.position.x; t.platz(p); m.position.x = x; };
  for (const y of [6.5, 4.6, 2.4, .75, .1]) { g.position.y = y; await warte(TAKT); } fx.klatsch(); beben(.5); for (const y of [.5, .26, .32]) { g.position.y = y; await warte(TAKT); }
  await warte(1.25); const von = t.von ? t.x1 : t.x0, nach = t.von ? t.x0 : t.x1; h.visible = true; h.position.set(von + 1.55, 1.95, .35);
  for (let i = 0; i < 3; i++) { h.rotation.z = -.55; await warte(.13); h.rotation.z = .06; fx.hammer(); beben(.4); m.rotation.z = i === 2 ? .5 : (i % 2 ? -.12 : .12); await warte(.12); }
  h.rotation.z = -.5; for (const r of [-.55, .4, -.25]) { m.rotation.z = r; await warte(TAKT); } fx.wusch(0); // it comes off its nail and slides over one word
  const n = 7; for (let i = 1; i <= n; i++) { const p = i / n, e = p * p * (3 - 2 * p); m.position.set(von + (nach - von) * e, 2.4 + Math.sin(p * Math.PI) * .42, .2); m.rotation.z = Math.sin(p * 6.28) * .35; setzN(t.von ? 1 - e : e); await warte(TAKT); }
  m.position.set(nach, 2.4, .12); m.rotation.z = 0; m.scale.set(1.25, 1.25, 1); fx.klatsch(); h.position.x = nach + 1.55; h.rotation.z = .06; await warte(TAKT); fx.hammer(); beben(.6); m.scale.set(1, 1, 1); await warte(.14); h.visible = false; await warte(1);
}
export async function tafelHoch(fx) { if (!schildT) return; fx.wusch(1); for (const y of [.2, 1.2, 3.2, 5.6]) { schildT.g.position.y = y; await warte(TAKT); } tafelWeg(); }
/* A bucket of water in one long throw: from (x0, y0) over the top at y 4.75 down to x1. Returns when it lands */
export async function schwall(x0, y0, x1, y1) {
  const g = gruppe(S, 0, 0, .9), C = ['#6fb6da', '#8fd6e8', '#b9e4f4', '#4f9ccb'], T1 = Array.from({ length: 11 }, (_, i) => { const m = put(g, card(1.7, 1.4, k => { k.kurve([[-.75, .55], [-.3, .2], [.35, .2], [.75, .5], [.62, .95], [.1, 1.15], [-.4, 1]], C[i % 4], { edge: .04 }); k.kurve([[-.35, .6], [.1, .5], [.45, .7], [.1, .82]], '#dff6ff', { edge: 0 }); }, { glow: C[i % 4], glowI: .18 }), 0, 0, (i % 3) * .04); m.geometry.translate(0, -.7, 0); m.userData.t = i * .062; m.visible = false; return m; });
  const D = Array.from({ length: 16 }, (_, i) => { const m = put(g, tropfen(1.3), 0, 0, .15); m.userData = { t: Math.random() * .6, y: (Math.random() - .3) * 1.1 }; m.visible = false; return m; });
  const wo = p => { const u = 1 - p, sy = 2 * 4.75 - (y0 + y1) / 2; return [x0 + (x1 - x0) * p, u * u * y0 + 2 * u * p * sy + p * p * y1]; };
  for (let i = 0; ; i++) { const p = i / 9; for (const m of [...T1, ...D]) { const q = p - m.userData.t; m.visible = q > 0 && q < 1.02; if (!m.visible) continue; const [x, y] = wo(q), [xx, yy] = wo(q + .03), dick = .55 + Math.sin(Math.min(1, q) * Math.PI) * .75; m.position.x = x; m.position.y = y + (m.userData.y ?? 0); m.rotation.z = m.userData.y === undefined ? Math.atan2(yy - y, xx - x) : 0; if (m.userData.y === undefined) m.scale.set(dick * 1.15, dick, 1); } if (i === 9) { platsch(x1, y1); return g; } await warte(TAKT); }
}
export const weg = g => { S.remove(g); dispose(g); };
function platsch(x, y) { // the crown where it lands; everything is gone after a second
  const g = gruppe(S, x, y - .75, 2.1), k0 = put(g, card(4.4, 3, k => { const P = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, q = i % 2 ? 1.1 : 1.95 - Math.abs(i - 7) * .04; P.push([Math.cos(a) * q, .25 + Math.sin(a) * q * 1.05]); } k.cut(P, '#8fd6e8', { edge: .06 }); k.kurve([[-1.1, .2], [1.1, .2], [.7, .85], [0, 1.15], [-.7, .85]], '#dff6ff', { edge: .03 }); }, { glow: '#8fd6e8', glowI: .2 }), 0, 0, 0);
  k0.scale.set(.4, .3, 1); (async () => { for (const [a, b] of [[.6, .8], [.78, .98], [.82, .94], [.82, .92], [.82, .92], [.86, .7], [.9, .4], [.9, .12]]) { k0.scale.set(a, b, 1); await warte(TAKT); } S.remove(g); dispose(g); })();
}
export const beben = (v = 1) => { if (!RUHIG) st.wackel = v; };

function bild(now) {
  requestAnimationFrame(bild); const raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now; const t = now / 1000;
  acc += dt; let steps = 0; while (acc > 1 / 12 && steps++ < 3) { acc -= 1 / 12; n++; for (const k in fig) if (fig[k].g.visible) fig[k].tick(n); ort?.tick?.(n); Fl.tick(n); for (const f of schritte) f(n); if (ente?.visible) { ente.t++; ente.position.x += .62; ente.position.y = 3.6 + Math.sin(ente.t * .6) * .22; ente.fl.scale.y = ente.t % 2 ? 1 : -.7; if (ente.position.x > 9) ente.visible = false; } } if (acc > .3) acc = 0;
  for (const f of horcher) f(dt, t);
  const e = 1 - Math.exp(-dt * (RUHIG ? 30 : 2.8)); for (let i = 0; i < 6; i++) cam[i] += (ziel[i] - cam[i]) * e;
  st.wackel *= Math.exp(-dt * 5); const w = st.wackel * .09, sw = RUHIG ? 0 : 1;
  const weit = Math.max(1, 1.62 / C.aspect), d = (cam[2] - cam[5]) * weit;
  C.position.set(cam[0] + Math.sin(t * .31) * .09 * sw + (Math.random() - .5) * w, cam[1] + Math.sin(t * .23) * .05 * sw + (Math.random() - .5) * w, cam[5] + d - st.sus * .9); C.lookAt(cam[3], cam[4] - .28, cam[5]);
  if (ort) {
    const l = ort.licht, k = 1 - Math.exp(-dt * 6); st.hell += (st.hellZ - st.hell) * k; st.spotW += (st.spotWZ - st.spotW) * k;
    himmel.color.set(l.himmel[0]); himmel.groundColor.set(l.himmel[1]); himmel.intensity = l.himmel[2] * st.hell;
    warm.color.set(l.warm[0]); warm.intensity = l.warm[1] * st.hell * st.warmZ * (ortName === 'keller' ? .85 + Math.sin(t * 9) * .08 + Math.sin(t * 23) * .06 : 1); if (st.alarm) { const r = Math.pow(Math.max(0, Math.sin(t * 9.5)), 1.5); warm.color.set('#ff2a14'); warm.intensity = l.warm[1] * (.25 + 2.2 * r); himmel.intensity *= .55; } // red lamp, 1.5 flashes per second
    const X = ort.lichtX ?? 0; warm.position.set(l.warm[2] + X, l.warm[3], l.warm[4]); // the street is long: its lamps go along with the shot
    kalt.color.set(l.kalt[0]); kalt.intensity = l.kalt[1] * st.hell; kalt.position.set(l.kalt[2] + X, l.kalt[3], l.kalt[4]);
    spot.color.set(l.spot[0]); spot.intensity = l.spot[1] * (st.spotAus || st.dunkel ? 0 : 1); if (st.folgt) st.spotZ[0] = st.folgt.g.position.x;
    const T1 = spot.target.position; T1.x -= lichtX; lichtX = X; T1.x += (st.spotZ[0] - T1.x) * k; T1.y += (st.spotZ[1] - T1.y) * k; T1.z = 0;
    spot.position.set(T1.x * .25 - 1.6 + X, 3.3, 8.6); T1.x += X; spot.angle = st.spotW * (1 - st.sus * .42);
    const b = fig['BRÖMMEL']; strahl.visible = b.g.visible && b.lampe.visible && !st.spotAus && b.P.armR > .7 && ['saal', 'depot'].includes(ortName);
    if (strahl.visible) { const v = new T.Vector3(.62, 0, 0); b.lampe.localToWorld(v.set(.45, .34, .1)); const tief = ortName === 'depot', dx = (tief ? .95 : T1.x) - v.x, dy = (tief ? 1.5 : T1.y) - v.y, len = Math.hypot(dx, dy) + (tief ? .8 : 2.4); strahl.position.copy(v); strahl.position.z = 1.25; strahl.rotation.z = Math.atan2(dy, dx); strahl.scale.set(len, (tief ? .4 : 2.4) + st.spotW * 4 * (1 - st.sus * .5), 1); strahl.material.opacity = .8 + Math.sin(t * 13) * .03; }
  }
  const p = staub.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (.03 + (i % 5) * .012); if (y > 6) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .4 + i) * dt * .05); } p.needsUpdate = true;
  if (!LOW || (++lowN % 8 === 0)) R.render(S, C); miss(now, raw);
}
let lowN = 0, lichtX = 0;
export const zeichne = () => R.render(S, C);
export const info = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, ratio: R.getPixelRatio(), stufe, schatten: spot.castShadow });
