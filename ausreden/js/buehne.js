// The stage: renderer, light, camera, characters, flying things. Paper moves at 12 fps, light and lens at full rate.
import * as T from 'three';
import { card, put, gruppe, F, dispose } from './papier.js';
import { ORTE } from './orte.js';
import { held, broemmel, schacht, kowalke, guide, statue, ida, zahl, klasse, mama, LAUNE, mundFuer } from './figuren.js';

const q = new URLSearchParams(location.search), LOW = q.has('low');
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCHUSS = { // camera shots: position, look-at
  zwei: [0, 2.7, 12, 0, 2.5, 0], total: [0, 3.1, 14.6, 0, 2.6, 0], held: [1.7, 2.35, 7.8, 1.75, 2.3, 0], npc: [-2.1, 2.9, 8.4, -2.05, 2.8, 0],
  thron: [2.3, 2.75, 11.4, 2.3, 2.5, 0], kisten: [-.3, 2.5, 5.3, -.3, 2.28, -2.3], kopfkiste: [4.65, 2.3, 3.9, 4.5, 1.78, -1.9], salat: [5.4, 2.5, 5.2, 5.05, 2.3, -.4], sieb: [5.9, 2.8, 4.2, 5.6, 2.75, .1], leer: [.9, 1.9, 2.4, .95, 1.63, -1.2], alle: [-.35, 2.85, 14, -.35, 2.5, 0],
  schild: [-.6, 3.1, 9.5, -.6, 3.9, -1.5], schloss: [.1, 2.3, 2.5, .1, 2.15, -1.4], yvonne: [-.42, 1.3, 2.2, -.42, 1.15, -2],
  kaiser: [4, 2.5, 7.2, 4.1, 2.4, -.4], dino: [.1, 3.4, 6, .15, 3.3, -1.9], drei: [-.2, 2.8, 13, -.2, 2.5, 0], tuer: [-1.7, 2.7, 9.6, -1.9, 2.5, 0], hand: [2.3, 2.1, 6.4, 2.3, 2.1, .3], fern: [0, 3.4, 17, 0, 2.9, 0], helm: [5, 2.7, 6.8, 5, 2.4, .1], sockel: [.6, 2.6, 9.4, .7, 2.3, -.6], statue: [-3, 2.9, 8.2, -3.1, 2.7, -1], held2: [2.7, 2.35, 7.8, 2.75, 2.3, 0]
};
let ortTag = false, R, S, C, spot, warm, kalt, himmel, staub, strahl, ort, ortName, ente, n = 0, acc = 0, last = 0, ratio = 1, slow = 0, frames = 0;
const cam = new Float32Array(6), ziel = new Float32Array(6);
export const fig = {};
export const st = { sus: 0, spotZ: [1.5, 1.9], spotW: .3, spotWZ: .3, hell: 1, hellZ: 1, wackel: 0, ort: () => ort, warmZ: 1 };
const bau = { HELD: held, 'BRÖMMEL': broemmel, SCHACHT: schacht, KOWALKE: kowalke, AUDIOGUIDE: guide, STATUE: statue, IDA: ida, ZAHL: zahl, KLASSE: klasse, MAMA: mama };
const horcher = new Set();
export const proBild = f => { horcher.add(f); return () => horcher.delete(f); };

function weich() { // soft radial sprite
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
}
export function init(canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('test') });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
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
  for (const k in bau) { fig[k] = bau[k](S); fig[k].g.visible = false; }
  schuss('zwei', true); ratio = Math.min(devicePixelRatio || 1, LOW ? .45 : 2); groesse(); addEventListener('resize', groesse);
  last = performance.now(); requestAnimationFrame(bild);
}
function groesse() { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); }

export function setzOrt(name, tag = false) { // tag: the same place by day
  st.alarm = false; for (const k in fig) fig[k].g.visible = false; // also when the place stays the same: whoever is needed gets an entrance
  if (ortName === name && ortTag === tag) return; if (ort) { S.remove(ort.g); dispose(ort.g); }
  ort = ORTE[name](tag); ortName = name; ortTag = tag; S.add(ort.g); const l = ort.licht; S.background.set(l.bg);
}
export const BALKEN = 3.5; // height at which the beam in the store rests on the hero's head
export const ortIst = () => ortName;
export function schuss(name, sofort) { const s = Array.isArray(name) ? name : SCHUSS[name] ?? SCHUSS.zwei; ziel.set(s); if (sofort) cam.set(s); }
export function auf(name, x, o = {}) { // bring a character on, sliding in from the wing
  const f = fig[name]; const rein = o.von ?? (x < 0 ? -8 : 8); if (o.sofort) f.sofort({ x }); else { f.P.x = rein; f.setz({ x }); }
  f.g.position.x = f.P.x; // at once: the next step of the figure is up to 1/12 s away, until then it would flash up at its old place
  f.sofort({ y: o.y ?? 0 }); f.g.visible = true; f.setz({ ...LAUNE.neutral, lookX: x < 1 ? 1 : -1 }); if (o.z !== undefined) f.g.position.z = o.z; return f;
}
export function ab(name, seite = -8) { const f = fig[name]; f.setz({ x: seite }); setTimeout(() => { if (Math.abs(f.Z.x) > 6) f.g.visible = false; }, 1500); }
export const laune = (name, l, extra) => fig[name]?.setz({ ...(LAUNE[l] ?? LAUNE.neutral), ...extra });
export const lichtAus = hell => { st.folgt = null; st.dunkel = true; st.hellZ = hell; };
export function lichtFolgt(name, y, w, hell) { licht(fig[name].g.position.x, y, w, hell); st.folgt = fig[name]; spot.target.position.set(st.spotZ[0], y, 0); st.spotW = w; }
export function licht(x, y, w = .3, hell = 1) { st.folgt = null; st.dunkel = false; st.spotZ = [x, y]; st.spotWZ = w; st.hellZ = hell; }
export function schirm(name, hoch = fig[name].kopfH) { // head position on screen, for speech bubbles
  // measured with the camera's target position, so that bubbles do not depend on a running move
  const f = fig[name], p = C.position.clone(), qn = C.quaternion.clone(), z = ziel, weit = Math.max(1, 1.62 / C.aspect); C.position.set(z[0], z[1], z[5] + (z[2] - z[5]) * weit); C.lookAt(z[3], z[4] - .28, z[5]); C.updateMatrixWorld();
  const v = new T.Vector3(f.Z.x, f.Z.y + hoch * f.g.scale.y, f.g.position.z).project(C); C.position.copy(p); C.quaternion.copy(qn); C.updateMatrixWorld(); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
}
export { mundFuer };
export function flugente() { // the universal distraction
  if (!ente) { ente = gruppe(S); put(ente, card(2.2, 1.5, k => { k.kurve([[-.85, .75], [-.4, .3], [.3, .28], [.6, .55], [.45, .8], [-.2, .85]], F.creme); k.kurve([[.3, .55], [.55, .5], [.72, .85], [.72, 1.15], [.45, 1.25], [.32, 1]], '#3f7d4a'); k.kurve([[.66, .92], [1, .86], [1, .98], [.7, 1.08]], '#f08a24'); k.dot(.55, 1.08, .045, F.tusche); k.rect(.28, .62, .34, .08, F.rot, { edge: .015 }); }), 0, 0, 0); ente.fl = put(ente, card(1.2, 1.2, k => k.kurve([[-.3, .1], [.3, .1], [.05, .7], [-.5, 1]], '#cfd6da')), -.1, .6, .06); }
  ente.visible = true; ente.t = 0; ente.position.set(-9, 3.7, 1.9);
}
export function konfetti(k = 70) {
  const cols = [F.rot, F.gelb, F.creme, '#2f7f86', '#e98fae']; const g = gruppe(S), teile = [];
  for (let i = 0; i < k; i++) { const c = new T.Mesh(new T.PlaneGeometry(.1 + Math.random() * .1, .07 + Math.random() * .1), new T.MeshStandardMaterial({ color: cols[i % 5], side: T.DoubleSide, roughness: .9 })); c.position.set((Math.random() - .5) * 9, 6 + Math.random() * 3.5, .4 + Math.random() * 2); c.userData = { v: 1.1 + Math.random() * 1.3, a: Math.random() * 6, r: Math.random() * 6 }; g.add(c); teile.push(c); }
  const weg = proBild((dt, t) => { let lebt = false; for (const c of teile) { const u = c.userData; if (c.position.y > .03) { lebt = true; c.position.y -= u.v * dt; c.position.x += Math.sin(t * 2 + u.a) * dt * .6; c.rotation.set(t * u.r, t * 2 + u.a, u.a); } } if (!lebt || t - t0 > 14) { weg(); S.remove(g); dispose(g); } }); const t0 = performance.now() / 1000;
}
export const beben = (v = 1) => { if (!RUHIG) st.wackel = v; };

function bild(now) {
  requestAnimationFrame(bild); const raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now; const t = now / 1000;
  // lower the resolution when the machine cannot keep up
  if (!LOW && document.visibilityState === 'visible' && raw < .5) { slow = slow * .96 + raw * .04; if (++frames > 90 && slow > .027 && ratio > .8) { ratio = Math.max(.75, ratio * .8); frames = 0; slow = .016; groesse(); if (spot.shadow.mapSize.x > 1024) { spot.shadow.mapSize.set(1024, 1024); spot.shadow.map?.dispose(); spot.shadow.map = null; } } }
  acc += dt; let steps = 0; while (acc > 1 / 12 && steps++ < 3) { acc -= 1 / 12; n++; for (const k in fig) if (fig[k].g.visible) fig[k].tick(n); ort?.tick?.(n); if (ente?.visible) { ente.t++; ente.position.x += .62; ente.position.y = 3.6 + Math.sin(ente.t * .6) * .22; ente.fl.scale.y = ente.t % 2 ? 1 : -.7; if (ente.position.x > 9) ente.visible = false; } } if (acc > .3) acc = 0;
  for (const f of horcher) f(dt, t);
  const e = 1 - Math.exp(-dt * (RUHIG ? 30 : 2.8)); for (let i = 0; i < 6; i++) cam[i] += (ziel[i] - cam[i]) * e;
  st.wackel *= Math.exp(-dt * 5); const w = st.wackel * .09, sw = RUHIG ? 0 : 1;
  const weit = Math.max(1, 1.62 / C.aspect), d = (cam[2] - cam[5]) * weit;
  C.position.set(cam[0] + Math.sin(t * .31) * .09 * sw + (Math.random() - .5) * w, cam[1] + Math.sin(t * .23) * .05 * sw + (Math.random() - .5) * w, cam[5] + d - st.sus * .9); C.lookAt(cam[3], cam[4] - .28, cam[5]);
  if (ort) {
    const l = ort.licht, k = 1 - Math.exp(-dt * 6); st.hell += (st.hellZ - st.hell) * k; st.spotW += (st.spotWZ - st.spotW) * k;
    himmel.color.set(l.himmel[0]); himmel.groundColor.set(l.himmel[1]); himmel.intensity = l.himmel[2] * st.hell;
    warm.color.set(l.warm[0]); warm.intensity = l.warm[1] * st.hell * st.warmZ * (ortName === 'keller' ? .85 + Math.sin(t * 9) * .08 + Math.sin(t * 23) * .06 : 1); if (st.alarm) { const r = Math.pow(Math.max(0, Math.sin(t * 9.5)), 1.5); warm.color.set('#ff2a14'); warm.intensity = l.warm[1] * (.25 + 2.2 * r); himmel.intensity *= .55; } // red lamp, 1.5 flashes per second
    warm.position.set(l.warm[2], l.warm[3], l.warm[4]);
    kalt.color.set(l.kalt[0]); kalt.intensity = l.kalt[1] * st.hell; kalt.position.set(l.kalt[2], l.kalt[3], l.kalt[4]);
    spot.color.set(l.spot[0]); spot.intensity = l.spot[1] * (st.spotAus || st.dunkel ? 0 : 1); if (st.folgt) st.spotZ[0] = st.folgt.g.position.x;
    const T1 = spot.target.position; T1.x += (st.spotZ[0] - T1.x) * k; T1.y += (st.spotZ[1] - T1.y) * k; T1.z = 0;
    spot.position.set(T1.x * .25 - 1.6, 3.3, 8.6); spot.angle = st.spotW * (1 - st.sus * .42);
    const b = fig['BRÖMMEL']; strahl.visible = b.g.visible && b.lampe.visible && !st.spotAus && b.P.armR > .7 && ortName === 'saal';
    if (strahl.visible) { const v = new T.Vector3(.62, 0, 0); b.lampe.localToWorld(v.set(.45, .34, .1)); const dx = T1.x - v.x, dy = T1.y - v.y, len = Math.hypot(dx, dy) + 2.4; strahl.position.copy(v); strahl.position.z = 1.25; strahl.rotation.z = Math.atan2(dy, dx); strahl.scale.set(len, 2.4 + st.spotW * 4 * (1 - st.sus * .5), 1); strahl.material.opacity = .8 + Math.sin(t * 13) * .03; }
  }
  const p = staub.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (.03 + (i % 5) * .012); if (y > 6) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .4 + i) * dt * .05); } p.needsUpdate = true;
  if (!LOW || (++lowN % 8 === 0)) R.render(S, C);
}
let lowN = 0;
export const zeichne = () => R.render(S, C);
export const info = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, ratio });
