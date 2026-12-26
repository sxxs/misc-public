// Episode 10: the hero's bed on four brass castors, a small stage of its own. The furniture is bett() from moebel.js; new are castors, blankets for everybody who lies in it, a bow with a rope, a carpet that is dragged along.
// Knows neither place nor figures. The figures are laid in for real: turned groups, see LIEGE. Every function takes zack: final state at once, without a sound.
import * as T from 'three';
import { card, put, gruppe, F, reseed } from './papier.js';
import { bett } from './moebel.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, weich = p => p * p * (3 - 2 * p), Q90 = Math.PI / 2;
export const HOCH = .26; // the castors lift everything by this much
/* Where the feet of a figure go and how far it is turned, seen from the bed. vorn: the statue, stiff, head on the pillow, feet over the footboard. hinten: the mother behind her, head on the left. quer: the mother alone, wrong way round and slanting.
   kind, mama: the two of them properly, heads on the right. sitzt: the child upright, legs under the blanket. For figures at their usual size */
export const LIEGE = { vorn: { x: -2.42, y: 1.78, z: -.2, dreh: -Q90 }, hinten: { x: 1.98, y: 2.5, z: -.52, dreh: Q90 - .06 }, quer: { x: 1.72, y: 1.66, z: -.25, dreh: Q90 - .14 }, kind: { x: -2.12, y: 1.62, z: -.18, dreh: -Q90 + .03 }, mama: { x: -1.86, y: 2.66, z: -.5, dreh: -Q90 - .02 }, sitzt: { x: -.42, y: .42, z: -.18, dreh: 0 } };
/* pivot of the bow, seen from the bed: the rope starts here */
export const KNOTEN = [-1.72, 1.22, .32];

const DECKE = '#2f8d92', FALTE = 'rgba(10,50,60,.35)', LAKEN = '#f2ead8';
const sterne = (k, p) => { const G = k.g; G.save(); G.clip(p); for (let i = 0; i < 64; i++) { const x = -2 + (i * .618 % 1) * 4, y = .3 + (i * .414 % 1) * 3; G.save(); G.translate(x, y); G.rotate(i); G.fillStyle = i % 3 ? '#ffe28a' : '#f6f0dc'; G.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? .034 : .085, a = j * .628; G[j ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } G.fill(); G.restore(); } G.restore(); };
const tuch = (P, falten = [], saum) => card(4.4, 3.7, k => { const p = k.kurve(P, DECKE); sterne(k, p); k.g.save(); k.g.clip(p); if (saum) k.line(saum, LAKEN, .3); for (const f of falten) k.line(f, FALTE, .05); k.g.restore(); }, { px: 150, glow: '#ffffff', glowI: .07 });
/* two feet of marble over the footboard, soles to the left, toes up. The upper big toe is a part of its own */
function marmorfuesse() {
  const g = new T.Group(), P = F.gips, D = '#a7b3ae'; const fuss = (y, z, c) => { const f = put(g, card(1.5, 1.1, k => { k.kurve([[.6, .14], [.6, .56], [.1, .58], [-.12, .66], [-.24, .98], [-.44, .98], [-.5, .6], [-.5, .16], [-.34, .06]], c); k.line([[-.36, .22], [-.34, .62]], D, .025); k.line([[.2, .26], [.5, .24]], D, .02); for (const [x, h] of [[-.43, .9], [-.36, .95]]) k.line([[x, h], [x + .01, h - .1]], D, .018); }, { px: 200, glow: '#ffffff', glowI: .1 }), 0, y, z); return f; };
  fuss(.36, -.05, '#cdd3ca').position.x = .1; fuss(0, .02, P); const z = g.zeh = gruppe(g, -.33, .9, .04); put(z, card(.4, .4, k => { k.kurve([[-.09, .02], [.1, .02], [.11, .2], [0, .28], [-.1, .2]], P, { edge: .035 }); k.kurve([[-.05, .16], [.04, .17], [.03, .24], [-.04, .23]], '#f6f6ef', { edge: .01 }); }, { px: 220, glow: '#ffffff', glowI: .1 }), 0, 0, 0); return g;
}
/* a rope between two points: q.zieh(ax, ay, az, bx, by, bz). Its stripes keep their length because the picture is repeated */
export function strick(p, dick = .1) {
  const m = card(1, 1, k => { const h = dick * 1.5; k.flat(-.5, .5 - h / 2, 1, h, '#5e1320'); k.flat(-.5, .5 - dick / 2, 1, dick, '#e0283c'); for (let x = -.5; x < .5; x += .125) k.line([[x, .5 - dick / 2], [x + .07, .5 + dick / 2]], '#ff8a80', .018); }, { px: 200, glow: '#ffffff', glowI: .22, cast: false }); m.geometry.translate(.5, -.5, 0); const t = m.material.map; t.wrapS = T.RepeatWrapping; p.add(m);
  m.zieh = (ax, ay, az, bx, by, bz) => { const L = Math.max(.05, Math.hypot(bx - ax, by - ay, bz - az)); m.position.set(ax, ay, az); m.scale.x = L; t.repeat.x = L; m.rotation.set(0, 0, 0); m.rotation.order = 'YZX'; m.rotation.y = Math.atan2(-(bz - az), bx - ax); m.rotation.z = Math.asin((by - ay) / L); return m; }; return m;
}

export function rollbett() {
  reseed(1012); const g = new T.Group(), r = { g, LIEGE, KNOTEN, x: 0, stand: 'glatt', faehrt: false, beiFahrt: null }, w = r.wiege = gruppe(g), m = r.moebel = bett(); m.g.position.y = HOCH; w.add(m.g);
  m.decke.visible = false; m.gemacht(true); m.decke.visible = false; m.kissen.position.set(1.0, .9, -.75); m.kissen.scale.set(1.12, 1.35, 1); m.kissen.rotation.z = -.02; m.g.children.forEach(c => { if (c.rotation.x < -1) c.visible = false; }); // the quilt that was painted flat on top
  const laken = put(w, card(3.1, 1.2, k => k.flat(-1.52, 0, 3.04, 1.2, LAKEN), { solid: true, cast: false }), 0, .87 + HOCH, .1); laken.rotation.x = -Q90 + .02;
  // the back posts, so that it is a bed from this side too
  put(w, card(.9, 2.1, k => { k.rect(-.18, .02, .36, 1.8, '#8f5a2c', { edge: .035 }); }), 1.62, HOCH, -1.05); put(w, card(.8, 1.4, k => { k.rect(-.16, .02, .32, 1.15, '#8f5a2c', { edge: .035 }); }), -1.62, HOCH, -1.05);
  // pillow of the mother, at the foot end
  const k2 = r.kissen2 = put(w, card(1.6, 1, k => { k.kurve([[-.68, .08], [-.2, .12], [.25, .1], [.7, .06], [.62, .42], [.7, .8], [.2, .76], [-.25, .78], [-.7, .84], [-.62, .42]], '#ffe9ee'); for (let i = 0; i < 9; i++) k.dot(-.5 + (i % 5) * .25, .25 + (i * .414 % 1) * .4, .04, '#e98fae'); }, { px: 170 }), -1.1, 1.18, -.62); k2.rotation.z = .1; k2.visible = false;
  /* castors */
  r.rollen = []; for (const [x, z] of [[-1.62, .13], [1.62, .13], [-1.62, -1.0], [1.62, -1.0]]) { const q = gruppe(g, x, 0, z); put(q, card(.5, .5, k => { k.cut([[-.13, .5], [.13, .5], [.07, .2], [-.07, .2]], '#8a5a14', { edge: .02 }); }, { px: 200 }), 0, 0, -.01); const rad = gruppe(q, 0, .16, .015); const s = put(rad, card(.44, .44, k => { k.ell(0, .22, .15, .15, '#f0bb3e', { n: 20, edge: .03 }); k.line([[-.1, .22], [.1, .22]], '#8a5a14', .035); k.line([[0, .12], [0, .32]], '#8a5a14', .035); k.dot(0, .22, .045, '#fff6d0'); }, { px: 240, glow: '#ffffff', glowI: .2 }), 0, -.22, 0); rad.blitz = s; r.rollen.push(rad); }
  /* a flash on the front castor, when somebody looks at it */
  r.blitzt = async zack => { if (zack) return; for (const v of [.5, 1.1, 1.5, .9, .4, .2]) { r.rollen[0].blitz.material.emissiveIntensity = v; await warte(TAKT); } };

  /* blankets. Everything that lies in the bed is behind them */
  const d = gruppe(w, 0, 0, .22), D = r.decken = {
    glatt: tuch([[-1.72, .62], [0, .58], [.52, .62], [.56, 1.0], [.52, 1.42], [0, 1.46], [-1.7, 1.42], [-1.76, 1]], [], [[.4, .5], [.42, 1.5]]),
    // a hill with a peak: there is an arm in the air
    huegel: tuch([[-1.74, .62], [-.6, .58], [.9, .6], [1.6, .66], [1.74, 1.3], [1.62, 2.2], [1.05, 2.72], [.52, 2.5], [.12, 2.72], [-.08, 3.3], [-.24, 3.32], [-.42, 2.72], [-.9, 2.42], [-1.5, 2.32], [-1.78, 1.9], [-1.78, 1.1]], [[[-.18, 3.1], [-.3, 2.3], [-.7, 1.5]], [[-.12, 3.1], [.06, 2.3], [.44, 1.5]], [[1.2, 2.4], [1.36, 1.7], [1.3, 1.1]], [[-1.3, 2.1], [-1.4, 1.4]]]),
    ab: tuch([[-1.78, .8], [-1.2, .62], [-.5, .7], [-.28, 1.1], [-.52, 1.5], [-.5, 1.9], [-.95, 1.78], [-1.3, 2.08], [-1.66, 1.8], [-1.84, 1.3]], [[[-1.4, .9], [-1.1, 1.4], [-1.3, 1.8]], [[-.7, .9], [-.8, 1.4], [-.62, 1.7]], [[-1.7, 1.2], [-1.2, 1.1]]]),
    // up to the chin, with a dent through which the arm comes out
    kinn: tuch([[-1.74, .62], [-.8, .58], [.1, .62], [.2, 1.1], [.2, 2.2], [.1, 2.62], [-.02, 2.56], [-.14, 2.3], [-.3, 2.34], [-.42, 2.6], [-1.0, 2.56], [-1.56, 2.44], [-1.76, 2.1], [-1.78, 1.2]], [[[-.2, 2.36], [-.22, 1.9], [-.36, 1.5]], [[-1.4, 2.2], [-1.42, 1.3]], [[-.9, 2.3], [-1, 1.1]]], [[.1, .5], [.12, 2.7]]),
    quer: tuch([[-.5, .72], [.1, .6], [.8, .74], [1.02, 1.2], [.86, 1.62], [.96, 2.0], [.5, 2.24], [.2, 2.12], [-.12, 2.42], [-.42, 2.1], [-.36, 1.6], [-.62, 1.2]], [[[-.2, .9], [.1, 1.4], [-.1, 2]], [[.6, .9], [.44, 1.5], [.66, 1.9]], [[-.4, 1.3], [.3, 1.1]]]),
    // two heads: the one in front lower and further left
    zwei: tuch([[-1.74, .62], [-.6, .58], [-.12, .64], [-.1, 1.4], [-.06, 2.2], [.22, 2.4], [.46, 2.9], [.3, 3.06], [-.5, 2.96], [-1.4, 2.72], [-1.74, 2.3], [-1.78, 1.2]], [[[-1.4, 2.4], [-1.42, 1.3]], [[-.8, 2.2], [-.9, 1.1]], [[-.2, 2.3], [-.9, 2.36]]], [[-.16, .5], [-.14, 2.2], [.12, 2.42], [.42, 3.0]]),
    // the child sits up, the mother still sleeps
    sitzt: tuch([[-1.74, .62], [-.4, .58], [.5, .62], [.66, 1.2], [.6, 1.62], [.2, 1.78], [-.4, 1.74], [-1.0, 1.86], [-1.5, 1.82], [-1.76, 1.6], [-1.78, 1.1]], [[[-1.4, 1.6], [-1.42, 1]], [[-.4, 1.5], [-.5, 1]]], [[.5, .5], [.48, 1.8]]),
    // and now she has pulled it over her head
    drueber: tuch([[-1.74, .62], [-.4, .58], [1.0, .62], [1.62, .74], [1.78, 1.5], [1.7, 2.4], [1.3, 2.92], [.7, 2.86], [.36, 2.3], [.3, 1.82], [-.4, 1.74], [-1.0, 1.86], [-1.5, 1.82], [-1.76, 1.6], [-1.78, 1.1]], [[[1.2, 2.6], [1.3, 1.6]], [[.6, 2.4], [.8, 1.4]], [[-1.4, 1.6], [-1.42, 1]]])
  }; for (const k in D) { put(d, D[k], 0, 0, 0); D[k].visible = k === 'glatt'; }
  r.fuss = put(w, marmorfuesse(), -2.0, 1.36, .24); r.fuss.visible = false;

  /* the way the blanket moves: it sinks and slides, a card changes in the middle of it. ab: down to the foot end. All others: pulled up with one tug */
  r.decke = async (z, zack) => { if (!D[z]) return; const alt = r.stand; r.stand = z; const zeig = n => { for (const k in D) { D[k].visible = k === n; D[k].scale.set(1, 1, 1); D[k].position.set(0, 0, 0); } }; if (z === 'ab') r.fuesse(false); if (zack || alt === z) return zeig(z);
    if (z === 'ab') { const a = D[alt]; fx.wolle(.8, .4); for (let i = 1; i <= 6; i++) { const p = weich(i / 6); a.scale.set(1 - .45 * p, 1 - .3 * p, 1); a.position.x = -.62 * p; await warte(TAKT); if (r.stand !== z) return; } zeig(z); for (const s of [1.12, .94, 1]) { D.ab.scale.y = s; await warte(TAKT); if (r.stand !== z) return; } return; }
    fx.wolle(.6, .4); zeig(z); const n = D[z]; for (const s of [.72, .9, 1.06, .98, 1]) { n.scale.y = s; await warte(TAKT); if (r.stand !== z) return; } };
  /* the painted feet, as long as the statue herself is not to be seen; einzeh(): one toe says hello */
  r.fuesse = an => { r.fuss.visible = !!an; }; r.zehWackelt = async zack => { if (zack) return; const z = r.fuss.zeh; for (const q of [.35, -.25, .4, -.2, .3, 0]) { z.rotation.z = q; await warte(TAKT * 1.4); } z.rotation.z = 0; };
  r.mutterkissen = an => { k2.visible = !!an; };

  /* ---------- it moves ---------- */
  const dreh = q => r.rollen.forEach(a => { a.rotation.z -= q / .16; }), folgt = () => r.beiFahrt?.(r); let roll = 0;
  r.setzX = x => { const a = g.position.x; dreh(x - a); r.x = g.position.x = x; folgt(); };
  /* somebody turns over in it: everything swings on the castors */
  r.wackelt = async zack => { if (zack) return; for (const [q, y] of [[.022, -.03], [-.018, .02], [.014, -.015], [-.008, .008], [0, 0]]) { w.rotation.z = q; w.position.y = y; await warte(TAKT); } };
  /* two fingers' breadth and back again: somebody pushes the wrong thing */
  r.federt = async zack => { if (zack) return; const x = g.position.x; fx.quietsch(.5, x / 7); for (const q of [.05, .11, .14, .13, .07, .02, 0]) { r.setzX(x + q); await warte(TAKT); } r.setzX(x); };
  r.ruckt = async (zack, weit = .34) => { const x = g.position.x, z = x - weit; if (zack) return r.setzX(z); fx.quietsch(1, x / 7); for (const p of [.08, .3, .46, .5, .5, .62, .85, 1.03, 1]) { r.setzX(x + (z - x) * p); w.rotation.z = p === 1 || p === .5 ? 0 : .014; await warte(TAKT); } w.rotation.z = 0; };
  /* slowly from where it stands to x, in dauer seconds. Resolves with false if somebody else has taken over */
  let lauf = 0; r.halt = () => { lauf++; r.faehrt = false; w.rotation.z = 0; };
  r.rollt = async (nach, dauer = 2, zack, leise) => { const ich = ++lauf, a = g.position.x; if (zack) { r.faehrt = false; return r.setzX(nach); } r.faehrt = true; const n = Math.max(2, Math.round(dauer * 12)); for (let i = 1; i <= n; i++) { const p = i / n, e = p < .2 ? p * p * 2.5 : p > .8 ? 1 - (1 - p) * (1 - p) * 2.5 : .1 + (p - .2) * 4 / 3; r.setzX(a + (nach - a) * e); w.rotation.z = Math.sin(i * .9) * .005; if (!leise && i % 19 === 1) fx.quietsch(.55, g.position.x / 7); await warte(TAKT); if (lauf !== ich) return false; } r.faehrt = false; w.rotation.z = 0; return true; };
  /* for a scrolling world: the castors turn although the bed stays where it is */
  r.rollenDrehen = q => { dreh(q); w.rotation.z = Math.sin((roll += .7)) * .005; };
  /* it turns in behind the one who pulls: the foot end goes back */
  r.dreht = async (zack, winkel = -.35) => { const a = g.rotation.y; if (zack) { g.rotation.y = winkel; return folgt(); } for (let i = 1; i <= 12; i++) { g.rotation.y = a + (winkel - a) * weich(i / 12); folgt(); await warte(TAKT); } };
  /* where a point of the bed is on the stage */
  r.punkt = ([x, y, z] = KNOTEN) => { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); return [g.position.x + x * c + z * s, g.position.y + y, g.position.z - x * s + z * c]; };

  /* ---------- what hangs on it ---------- */
  const kn = r.schleife = gruppe(w, ...KNOTEN); put(kn, card(1.5, 1.3, k => { const R = '#e0283c', O = { edge: .045 }; for (const s of [-1, 1]) { k.kurve([[s * .04, .62], [s * .12, .5], [s * .34, .08], [s * .52, .12], [s * .3, .5], [s * .1, .72]], '#b81d30', O); k.kurve([[s * .02, .6], [s * .2, .48], [s * .6, .42], [s * .68, .74], [s * .54, 1.04], [s * .22, .86], [s * .02, .74]], R, O); k.line([[s * .16, .66], [s * .46, .72]], '#8e1424', .04); } k.ell(0, .66, .15, .15, '#ff5262', { n: 12, edge: .04 }); }, { px: 200, glow: '#ffffff', glowI: .2 }), 0, -.66, 0); put(kn, card(.7, .5, k => { k.rect(-.24, .12, .52, .2, '#c21f33', { edge: .03 }); }, { px: 160 }), .1, -.24, -.02); kn.visible = false;
  r.knoten = an => { kn.visible = !!an; };
  /* the blue carpet, caught on the head end: a wavy strip behind the bed */
  const tp = r.schleppe = gruppe(g, 1.55, 0, -.1); const bahn = r.bahn = card(4.4, 1.9, k => { k.cut([[-2.1, .1], [2.05, .16], [2.1, 1.7], [-2.05, 1.76]], '#2f6fc0', { edge: .05, shade: .06 }); k.g.strokeStyle = '#ffe28a'; k.g.lineWidth = .06; k.g.strokeRect(-1.9, .32, 3.8, 1.2); for (let x = -1.5, i = 0; x < 1.7; x += .6, i++) k.cut([[x - .2, .92], [x, .7], [x + .2, .92], [x, 1.14]], i % 2 ? '#ffe28a' : '#8fc4f2', { edge: 0 }); for (let y = .2; y < 1.7; y += .12) k.line([[2.06, y], [2.18, y + .02]], '#cfe2fa', .025); }, { px: 120, cast: false, glow: '#ffffff', glowI: .1 }); const G2 = new T.PlaneGeometry(4.4, 1.9, 22, 2); G2.translate(2.2, 0, 0); G2.rotateX(-Q90); bahn.geometry.dispose(); bahn.geometry = G2; tp.add(bahn); const pos = G2.attributes.position, alt = Float32Array.from(pos.array); let welle = 0;
  r.schleift = (q = .3) => { welle += q; for (let i = 0; i < pos.count; i++) { const x = alt[i * 3]; pos.setY(i, x < .7 ? .06 + .62 * (1 - x / .7) ** 1.6 : .05 + Math.max(0, Math.sin(x * 2.6 + welle)) * .11); } pos.needsUpdate = true; G2.computeVertexNormals(); }; r.schleift(0); tp.visible = false; r.teppich = an => { tp.visible = !!an; };
  return r;
}
