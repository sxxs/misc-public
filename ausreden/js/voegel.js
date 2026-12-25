// Episode 6: a very old duck, and behind it everybody else who is called the same. The first rows are cards, the rest is painted on one sheet up to the horizon.
import * as T from 'three';
import * as B from './buehne.js';
import { card, paint, put, gruppe, F, reseed } from './papier.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import { WEITE } from './orte.js';
import * as Fl from './flaechen.js';

const TAKT = 1 / 12, TU = F.tusche; let G = null, Q = {};
export const beinchen = (k, x, h, c = '#d9701c') => { for (const s of [-1, 1]) { k.line([[x + s * .13, h], [x + s * .13, .1]], c, .055); k.kurve([[x + s * .13 - .1, .03], [x + s * .13 + .16, .03], [x + s * .13 + .02, .15]], '#f08a24', { edge: .02 }); } }, auge = (k, x, y, r = .045) => { k.dot(x, y, r * 1.5, '#fff'); k.dot(x + r * .3, y, r, TU); };
/* [width, height, neck (x, y) where the slip hangs, how it is drawn] */
export const ARTEN = {
  ente: [2, 1.7, .22, .82, k => { beinchen(k, -.1, .4); k.kurve([[-.85, .92], [-.6, .4], [.2, .3], [.55, .62], [.35, .96], [-.3, 1]], F.creme); k.kurve([[-.55, .8], [-.4, .5], [.1, .5], [.2, .72], [-.1, .84]], '#cfd6da', { edge: .025 }); k.kurve([[.14, .7], [.42, .66], [.6, 1.05], [.56, 1.36], [.3, 1.44], [.12, 1.18]], '#3f7d4a'); k.kurve([[.54, 1.1], [.88, 1.05], [.88, 1.16], [.56, 1.26]], '#f08a24', { edge: .03 }); auge(k, .4, 1.26); }],
  huhn: [1.9, 1.8, .18, .86, k => { beinchen(k, 0, .4, '#c98a1c'); k.kurve([[-.8, 1.3], [-.62, .56], [-.1, .32], [.42, .5], [.5, .94], [.1, .94], [-.4, 1]], '#b5502a'); k.cut([[-.62, .9], [-.86, 1.42], [-.6, 1.36], [-.52, 1.5], [-.34, 1]], '#7a2f14', { edge: .03 }); k.kurve([[.06, .8], [.44, .8], [.5, 1.3], [.28, 1.44], [.08, 1.28]], '#c9682a'); k.kurve([[.12, 1.38], [.18, 1.58], [.28, 1.44], [.36, 1.6], [.42, 1.4]], F.rot, { edge: .02 }); k.cut([[.46, 1.24], [.7, 1.16], [.46, 1.1]], F.gelb, { edge: .02 }); auge(k, .34, 1.24, .04); }],
  taube: [1.8, 1.4, .24, .68, k => { beinchen(k, .02, .34, '#c9434a'); k.kurve([[-.86, .56], [-.4, .3], [.2, .28], [.48, .56], [.2, .84], [-.3, .8]], '#8a9fb5'); for (const x of [-.3, -.12]) k.line([[x, .4], [x + .06, .74]], '#4c5963', .06); k.kurve([[.12, .66], [.42, .62], [.52, 1.02], [.32, 1.16], [.14, 1]], '#6b7fa0'); k.cut([[.5, 1], [.72, .92], [.5, .9]], '#3a3a40', { edge: .02 }); auge(k, .36, 1.02, .035); }],
  eule: [1.5, 1.7, 0, .72, k => { beinchen(k, 0, .3); k.kurve([[-.46, .26], [.46, .26], [.52, .9], [.42, 1.4], [-.42, 1.4], [-.52, .9]], '#8a5a34'); for (const s of [-1, 1]) { k.cut([[s * .4, 1.3], [s * .12, 1.36], [s * .4, 1.62]], '#6d4325', { edge: .025 }); k.dot(s * .19, 1.14, .18, F.creme); k.dot(s * .19, 1.14, .1, F.gelb); k.dot(s * .19, 1.14, .055, TU); k.kurve([[s * .5, .5], [s * .6, .9], [s * .44, 1.08]], '#6d4325', { edge: .025 }); } k.cut([[-.07, 1.06], [.07, 1.06], [0, .9]], '#f08a24', { edge: .02 }); }],
  storch: [2, 2.7, .3, 1.42, k => { for (const x of [-.12, .1]) k.line([[x, 1], [x, .06], [x + .14, .05]], F.rot, .06); k.kurve([[-.9, 1.1], [-.4, .9], [.25, .94], [.42, 1.24], [.1, 1.5], [-.5, 1.4]], '#fff'); k.kurve([[-.96, 1.06], [-.4, .92], [-.2, 1.1], [-.6, 1.24]], TU, { edge: .025 }); k.kurve([[.2, 1.2], [.4, 1.2], [.42, 2], [.6, 2.2], [.42, 2.42], [.2, 2.3], [.24, 1.8]], '#fff'); k.cut([[.54, 2.32], [.98, 2.1], [.54, 2.16]], F.rot, { edge: .02 }); auge(k, .42, 2.26, .035); }],
  strauss: [2.2, 3.7, .34, 2.05, k => { for (const x of [-.24, .1]) { k.line([[x, 1.5], [x + .1, .8], [x, .08], [x + .24, .07]], '#e3a58c', .09); } k.kurve([[-.95, 1.7], [-.7, 1.2], [.1, 1.14], [.5, 1.5], [.3, 1.96], [-.5, 2.06]], '#2c2a40'); for (const x of [-.8, -.62, -.44]) k.kurve([[x - .16, 1.62], [x + .1, 1.66], [x - .02, 2.04], [x - .2, 1.96]], F.creme, { edge: .02 }); k.kurve([[.24, 1.6], [.42, 1.6], [.42, 2.9], [.62, 3.12], [.5, 3.4], [.22, 3.36], [.26, 2.8]], '#e3a58c'); k.kurve([[.54, 3.2], [.92, 3.1], [.92, 3.2], [.56, 3.32]], '#f08a24', { edge: .025 }); for (const [a, b] of [[.2, 3.56], [.34, 3.6], [.46, 3.54]]) k.line([[.36, 3.36], [a, b]], TU, .03); auge(k, .44, 3.26, .055); }],
  pinguin: [1.4, 1.8, .02, .84, k => { for (const s of [-1, 1]) k.kurve([[s * .32, .03], [s * .04, .03], [s * .06, .18], [s * .26, .18]], '#f08a24', { edge: .025 }); k.kurve([[-.42, .12], [.42, .12], [.48, .8], [.34, 1.5], [0, 1.62], [-.34, 1.5], [-.48, .8]], '#241f2e'); k.kurve([[-.28, .16], [.28, .16], [.32, .8], [.24, 1.26], [0, 1.16], [-.24, 1.26], [-.32, .8]], '#fff', { edge: 0 }); for (const s of [-1, 1]) { k.kurve([[s * .44, 1.06], [s * .62, .56], [s * .5, .5], [s * .38, .9]], '#241f2e', { edge: .025 }); auge(k, s * .12, 1.34, .035); } k.cut([[-.08, 1.24], [.08, 1.24], [0, 1.1]], '#f08a24', { edge: .02 }); }],
  kueken: [.8, .7, 0, .44, k => { for (const s of [-1, 1]) k.line([[s * .06, .16], [s * .06, .04]], '#d9701c', .03); k.kurve([[-.2, .12], [.2, .12], [.24, .36], [.12, .54], [-.12, .54], [-.24, .36]], F.gelb, { edge: .025 }); k.cut([[.12, .42], [.28, .38], [.12, .34]], '#f08a24', { edge: .012 }); k.dot(.05, .43, .028, TU); }]
};
const bilder = {}; export const malBild = a => (bilder[a] ??= (reseed(50 + a.length), paint(ARTEN[a][0], ARTEN[a][1], ARTEN[a][4], 150)));
/* row, column > which bird: mostly ducks, hens and pigeons, seldom something nobody expects */
const REIHE = ['ente', 'taube', 'huhn', 'ente', 'eule', 'taube', 'ente', 'huhn', 'storch', 'ente', 'taube', 'pinguin', 'huhn', 'ente'], wer = (r, i) => ((r * 7 + i * 3) % 41 + 41) % 41 === 5 ? 'strauss' : ((r * 5 + i * 11) % 29 + 29) % 29 === 3 ? 'kueken' : REIHE[((i * 5 + r * 3 + (i * i % 3)) % 14 + 14) % 14];

/* ---------- the slip: one small picture for all of them. seite: 0 blank back, 1 the name ---------- */
const ZB = .92, ZH = .58; let zettel;
function malZettel(text, hand) {
  zettel ??= [0, 1].map(() => { const c = document.createElement('canvas'); c.width = ZB * 320; c.height = ZH * 320; return c; });
  zettel.forEach((c, s) => { const g = c.getContext('2d'); g.setTransform(320, 0, 0, 320, 0, 0); g.clearRect(0, 0, ZB, ZH); g.fillStyle = F.pappe; g.fillRect(0, 0, ZB, ZH); g.fillStyle = s ? '#fffaf0' : '#e3bf85'; g.fillRect(.022, .022, ZB - .044, ZH - .044); if (s) Fl.schreibBlock(g, text, .05, .05, ZB - .1, ZH - .1, .26, { farbe: hand === 'kowalke' ? '#5b3a1e' : '#2f62b8' }); });
}
const buehne = () => (G ??= gruppe(B.szene()));

/* ---------- the old duck: scarf, glasses, a stick. hals: where the slip hangs ---------- */
export function alteEnte() {
  if (Q.ente) return Q.ente; const e = Q.ente = gruppe(buehne(), -2.95, 0, 1.25); put(e, card(2.6, 2.3, k => {
    beinchen(k, -.05, .42); k.kurve([[-1, 1.02], [-.7, .42], [.2, .3], [.6, .66], [.4, 1.06], [-.35, 1.1]], '#e9e4d8'); k.kurve([[-.66, .9], [-.46, .52], [.1, .52], [.22, .8], [-.14, .92]], '#c9c8c2', { edge: .03 }); for (const [x, y] of [[-.4, .72], [-.2, .66], [-.02, .7]]) k.line([[x - .06, y + .05], [x, y], [x + .07, y + .04]], '#9d9a92', .02); k.cut([[-.96, 1], [-1.14, 1.12], [-.9, 1.1], [-1, 1.26], [-.78, 1.1]], '#c9c8c2', { edge: .025 });
    k.kurve([[.16, .8], [.5, .76], [.68, 1.22], [.64, 1.6], [.34, 1.7], [.12, 1.4]], '#8fa394'); for (const [a, b] of [[.24, 1.82], [.36, 1.86], [.48, 1.8]]) k.line([[.38, 1.62], [a, b]], '#c9d0c8', .035); k.kurve([[.6, 1.28], [1.02, 1.2], [1.02, 1.34], [.62, 1.46]], '#d98a3a', { edge: .035 }); k.line([[.66, 1.3], [1, 1.25]], '#a5621c', .02);
    k.kurve([[.06, .84], [.56, .8], [.62, 1.04], [.12, 1.12]], F.rot, { edge: .035 }); k.cut([[.1, .92], [-.12, .86], [-.3, .42], [-.08, .4], [.06, .66]], F.rot, { edge: .03 }); for (const y of [.5, .6]) k.line([[-.26 + (y - .5) * .4, y], [-.02 + (y - .5) * .3, y - .02]], F.creme, .04);
    k.dot(.46, 1.46, .115, '#fff'); k.dot(.49, 1.44, .045, TU); k.g.fillStyle = '#8fa394'; k.g.beginPath(); k.g.ellipse(.46, 1.47, .12, .125, 0, 0, Math.PI); k.g.fill(); k.g.strokeStyle = F.gold; k.g.lineWidth = .035; k.g.beginPath(); k.g.arc(.48, 1.46, .15, 0, 7); k.g.stroke(); k.line([[.33, 1.48], [.18, 1.54]], F.gold, .03); k.line([[.3, 1.32], [.36, 1.26]], '#6f8374', .02);
    k.g.strokeStyle = '#7d4629'; k.g.lineWidth = .065; k.g.lineCap = 'round'; k.g.beginPath(); k.g.moveTo(.86, .06); k.g.lineTo(.8, .84); k.g.arc(.7, .84, .1, 0, 2.8); k.g.stroke(); k.kurve([[.5, .6], [.78, .72], [.78, .82], [.46, .78]], '#c9c8c2', { edge: .025 });
  }), 0, 0, 0); e.scale.setScalar(1.12); e.hals = gruppe(e, .14, .84, .06); return e;
}

/* ---------- everybody else ---------- */
const FELD = { reihen: 34, d: .3 };
function plan() { const L = [], { b, horizont: H, flucht } = WEITE; for (let r = 0; r < FELD.reihen; r++) { const s = 1 / (1 + r * FELD.d), y = H * (1 - s) * .985 + .12 * s, ab = 1.62 * s, n = Math.ceil(b / ab); for (let i = -n; i <= n; i++) if (Math.abs(flucht + i * ab) < b / 2 + 1) L.push({ r, s, x: flucht + (i + (r % 2 ? .5 : 0)) * ab, y, a: wer(r, i) }); } return L.reverse(); }
const PX = 100, dunst = p => `rgba(226,160,140,${Math.min(.72, p)})`;
function bauFeld() {
  const { b, h, z } = WEITE, X = -.6 - b / 2, m = Q.feld = gruppe(buehne(), X, 0, z + .04), blatt = () => { const c = document.createElement('canvas'); c.width = b * PX; c.height = h * .52 * PX; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const q = new T.Mesh(new T.PlaneGeometry(b, h * .52), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); return { c, g: c.getContext('2d'), t, q }; };
  const A = blatt(), Z = Q.zettel = blatt(), Y = h * .26; put(m, A.q, 0, Y, 0); put(m, Z.q, 0, Y, .015); A.q.renderOrder = 1; Z.q.renderOrder = 2; Q.plan = plan(); const g = A.g, HP = A.c.height; let reihe = -1;
  for (const v of Q.plan) { const [w, hh] = ARTEN[v.a], S = v.s * PX, x = A.c.width / 2 + v.x * PX, y = HP - v.y * PX; if (v.r !== reihe) { if (reihe > 3) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = dunst(.035); g.fillRect(0, 0, A.c.width, HP); g.globalCompositeOperation = 'source-over'; } reihe = v.r; } g.fillStyle = 'rgba(30,20,50,.22)'; g.beginPath(); g.ellipse(x, y, .5 * S, .1 * S, 0, 0, 7); g.fill(); g.drawImage(malBild(v.a), x - w / 2 * S, y - hh * S, w * S, hh * S); }
  A.t.needsUpdate = true;
  // the first two rows stand on the stage
  Q.vorn = []; for (const [z0, x0, x1, s] of [[-1.9, -15, -6.4, 1.12], [-.4, -14.4, -6.9, 1.2], [1.1, -13.6, -7.2, 1.28]]) for (let x = x0, i = 0; x < x1; x += 1.72 * s, i++) { const r = z0 < -1 ? 1 : z0 < 0 ? 2 : 3, a = r === 2 && i === 2 ? 'strauss' : r === 3 && i === 1 ? 'pinguin' : r === 3 && i === 2 ? 'kueken' : wer(r, i), [w, hh, hx, hy] = ARTEN[a], g = gruppe(m, x - X, 0, z0 - z), c = put(g, card(w, hh, ARTEN[a][4])); g.scale.setScalar(s); const q = put(g, new T.Mesh(new T.PlaneGeometry(ZB, ZH), Q.stoff.back), hx, hy - .2, .08); if (a === 'kueken') q.scale.setScalar(.62); q.b = q.scale.x; q.rotation.z = (i % 3 - 1) * .05; g.p = i * 1.9 + r; Q.vorn.push({ g, q }); }
}
/* all slips at once. w: how wide they are just now (1 to 0 to 1 while they turn), seite: 0 back, 1 name */
function malFeld(w, seite) {
  const Z = Q.zettel, g = Z.g, HP = Z.c.height, C = Z.c.width / 2; g.clearRect(0, 0, Z.c.width, HP); let k = {}; for (const v of Q.plan) { const [, , hx, hy] = ARTEN[v.a], S = v.s * PX, q = v.a === 'kueken' ? .62 : 1, x = C + v.x * PX + hx * S, y = HP - v.y * PX - (hy - .2) * S, b = ZB * S * q * w, h = ZH * S * q; if (v.s > .1) { const n = v.s > .3 ? 0 : v.s > .16 ? 1 : 2, m = (k[n] ??= kleiner(zettel[seite], [1, .5, .25][n])); g.drawImage(m, x - b / 2, y - h / 2, b, h); } else { g.fillStyle = seite ? '#fffaf0' : '#d9ae76'; g.fillRect(x - b / 2, y - h / 2, b, h); if (seite) { g.fillStyle = 'rgba(47,98,184,.8)'; g.fillRect(x - b * .34, y - h * .12, b * .68, Math.max(.8, h * .24)); } } }
  Z.t.needsUpdate = true; for (const { q } of Q.vorn) { q.scale.x = q.b * Math.max(.02, w); q.material = seite ? Q.stoff.vorn : Q.stoff.back; }
}
const kleiner = (c, f) => { if (f === 1) return c; const d = document.createElement('canvas'); d.width = c.width * f; d.height = c.height * f; const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); return d; };
const stoff = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, roughness: .9, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25 }); };

/* z: ente (the old one), horizont (the houses go up, behind them it does not end), zettel (all slips turn at once). text, hand: the name */
export async function voegel(z, zack, { text = Fl.eigenIst('zettel').text, hand = Fl.eigenIst('zettel').hand } = {}) {
  alteEnte(); if (z === 'ente') return; const o = B.st.ort();
  if (!Q.feld) { malZettel(text, hand); Q.stoff = { back: stoff(zettel[0]), vorn: stoff(zettel[1]) }; bauFeld(); malFeld(1, 0); }
  if (z === 'horizont') { if (zack) { o.haeuser.visible = false; return; } const alt = Q; Q.vorn.forEach((v, i) => { v.g.tief = 6 + (i * 5) % 11; }); fx.wusch(-1); fx.vorhang?.(true); for (let i = 1; i <= 20; i++) { const p = i / 20; o.haeuser.position.y = 9.5 * p * p; o.haeuser.rotation.z = Math.sin(i * 1.1) * .006; await warte(TAKT); if (Q !== alt) return; } o.haeuser.visible = false; fx.quak(); return; }
  o.haeuser.visible = false; if (zack) { malFeld(1, 1); return; } const alt = Q; for (const { g } of Q.vorn) g.hopp = 3; fx.papier(1); fx.wusch(0); for (const [w, s] of [[.62, 0], [.12, 0], [.14, 1], [.7, 1], [1.12, 1], [1, 1]]) { malFeld(w, s); await warte(TAKT); if (Q !== alt) return; } fx.papier(1); fx.klatsch(); B.beben(.6);
}
/* ---------- episode 7: everybody goes in at once. strom: the front rows run through the door, over and over again; durch: the rest follows, then the street is empty ---------- */
const BAHN = [-1.9, -.95, 1.75], RECHTS = 9.5, LINKS = -11.5;
const laeufer = a => { const m = (Q.muster ??= {})[a] ??= card(ARTEN[a][0], ARTEN[a][1], ARTEN[a][4]), q = new T.Mesh(m.geometry, m.material); q.castShadow = false; return q; }; // birds of one kind share their picture
export async function strom(z, zack) {
  if (!Q.feld) return; const X = Q.feld.position.x, Z = Q.feld.position.z; if (!Q.strom) {
    Q.strom = 1; for (const v of Q.vorn) { const r = v.g.position.z + Z; v.bahn = r < -1 ? 0 : r < .5 ? 1 : 2; } let i = 0;
    for (const [bahn, x0, s, L] of [[0, -19, 1.12, ['ente', 'huhn', 'storch', 'taube', 'ente']], [1, -18, 1.18, ['taube', 'ente', 'eule', 'huhn', 'ente']], [2, -18, 1.26, ['huhn', 'ente', 'taube', 'kueken', 'ente', 'pinguin']]]) L.forEach((a, j) => { const g = gruppe(Q.feld, x0 + j * 1.75 * s - X - 3, 0, BAHN[bahn] - Z); put(g, laeufer(a)); g.scale.setScalar(s); g.p = i++ * 1.7; Q.vorn.push({ g, bahn }); });
    Q.vorn.forEach((v, j) => { v.g.position.z = BAHN[v.bahn] - Z; v.g.tief = 0; v.v = .3 + (j * 7 % 5) * .018 + v.bahn * .02; if (zack) v.g.position.x = LINKS - X + (j * 5.3) % (RECHTS - LINKS); }); if (!zack) { fx.trappel?.(); fx.wusch(1); }
  }
  if (z !== 'durch') return; const weg = () => { Q.feld.visible = false; if (Q.ente) Q.ente.visible = false; Q.strom = 0; }; if (zack) return weg();
  Q.strom = 2; const alt = Q, A = Q.feld.children.filter(m => m.isMesh); fx.trappel?.(); for (let i = 1; i <= 34; i++) { A.forEach(m => { m.position.x = 14.5 * (i / 34) ** 1.6; m.rotation.z = Math.sin(i * 1.3) * .006; }); await warte(TAKT); if (Q !== alt) return; if (i === 15) fx.trappel?.(); } weg();
}
function laufen(n) { const X = Q.feld.position.x; for (const v of Q.vorn) { const p = v.g.position; if (Q.strom === 2 && p.x + X < LINKS + 1) continue; p.x += v.v * (Q.strom === 2 ? 1.5 : 1); if (p.x + X > RECHTS) { if (Q.strom === 2) { v.g.visible = false; continue; } p.x -= RECHTS - LINKS; } p.y = Math.abs(Math.sin(n * .9 + v.g.p)) * .16; v.g.rotation.z = Math.sin(n * .9 + v.g.p) * .07 - .05; } if (Q.ente?.visible) { Q.ente.position.x += .17; if (Q.ente.position.x > RECHTS) Q.ente.visible = false; } if (Q.strom === 1) for (const m of Q.feld.children) if (m.isMesh) m.position.x = Math.sin(n * .5) * .05; }
B.schritte.add(n => { if (!G) return; if (Q.ente) { const e = Q.ente; e.rotation.z = Math.sin(n * .09) * .016; e.position.y = n % 70 < 2 ? .03 : 0; } if (Q.strom) return laufen(n); for (const { g } of Q.vorn ?? []) { if (g.tief > 0) g.tief--; g.position.y = g.tief > 0 ? -Math.min(4.6, g.tief * .8) : g.hopp > 0 ? .12 : 0; if (g.hopp) g.hopp--; g.rotation.z = Math.sin(n * .1 + g.p) * .02; } });
B.raeumer.add(() => { if (G) { G.removeFromParent(); G.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.map?.dispose(); m.material.bumpMap?.dispose(); m.material.dispose(); } }); G = null; } Q = {}; });
/* episode 7: zettel, strom or leer */
export const strasse = () => !Q.feld ? '' : !Q.feld.visible ? 'leer' : Q.strom ? 'strom' : 'zettel';
