// The ghost of the caretaker, his lantern, and the clothes as the bat wears them and as her shadow shows them.
// Same conventions as figures.js: units are metres, y runs down, origin on the floor below him, he looks to the right (mirror with g.scale(dir, 1)).
import { INK, CREAM, LILAC, GOLD, RED, BLUE, outlined, at, clothes, count } from './figures.js';
const { sin, cos, abs, max, min, PI } = Math, TAU = PI * 2, mix = (a, b, k) => a + (b - a) * k;
const disc = (g, x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); };
const T = .026, R = .02; // ink line and light rim, like the other figures
const SKIN = '#cfe0ee', SKIN2 = '#8fa9cf', DIM = '#9fb2d8', DIM2 = '#6d7fb4';

/** Spine of the sheet: s = 0 crown .. 1 hem. Everything he does is told by five numbers: bob, tilt, drag, tall, wave. */
const PROFILE = [[0, .1], [.035, .155], [.1, .2], [.22, .208], [.33, .24], [.47, .315], [.58, .335], [.7, .3], [.8, .21], [.9, .11], [1, .012]];
const wide = s => { for (let i = 1; i < PROFILE.length; i++) if (s <= PROFILE[i][0]) { const [a, p] = PROFILE[i - 1], [b, q] = PROFILE[i], k = (s - a) / (b - a); return mix(p, q, k * k * (3 - 2 * k)); } return .3; };

/** o: t       seconds, in steps of 1/12 like all figures
 *     tilt    lean into the direction he floats, radians, forward positive: clamp(speed * .13, 0, .3), low pass .25 s
 *     drag    how far the hem stays behind, metres, backward positive: speed * .22, low pass .35 s
 *     rise    vertical speed m/s (stairs): the hem hangs back downwards or folds up, low pass .35 s
 *     mood    'calm' | 'sus' (?) | 'shock' (!) | 'hunt' | 'happy'
 *     shock   0..1 fright: shoots up, the cap jumps off, the hem turns to teeth. 1 at the start, down to 0 within .7 s
 *     sit     he hovers above his chair, the hem hangs through the seat
 *     sip     0..1 cup at the mouth, the tea runs through him and drips out below
 *     reach   [x, y] the hand goes there (cord, lever), arm and body stretch
 *     catch   0..1 the cap comes down in a bow in front of him and stays there (1 = bat under the cap)
 *     sneeze  0..1 (.0-.6 draws breath, .6-1 lets go)
 *     hat     he wears the hat of the count above his own cap
 *     lit     lamp light falls on him (cream rim), otherwise lilac
 *     blink, inside(g) draws what he carries, in his belly */
export function ghost(g, o = {}) {
  const { t = 0, tilt = 0, drag = 0, rise = 0, mood = 'calm', shock = 0, sit = false, sip = 0, reach = null, catch: net = 0, sneeze = 0, hat = false, lit = false, blink = false, inside = null } = o;
  const rim = lit ? CREAM : '#d8d2f0', body = lit ? SKIN : DIM, shade = lit ? SKIN2 : DIM2, breath = sneeze > 0 && sneeze < .6 ? sneeze / .6 : 0, puff = sneeze >= .6 ? 1 - (sneeze - .6) / .4 : 0;
  const swoop = net > 0 ? sin(min(1, net) * PI) : 0, bob = sin(t * TAU * .55) * .035 * (1 - shock), up = reach ? max(0, -reach[1] - 1.55) : 0;
  const H = 1.54 * (1 + shock * .16 + up * .5 + breath * .05 - swoop * .16 - puff * .1), fat = 1 - shock * .16 - up * .25 + breath * .1 + swoop * .1 + puff * .08, y0 = (sit ? -.02 : -.06) + bob - shock * .1; // hem above the floor
  const lean = tilt + swoop * .34 + puff * .3 - breath * .16 - shock * .12, n = 20;
  const spine = s => { const k = 1 - s; return [lean * k * H * .8 - drag * s * s * s * 1.5 + (shock ? sin(s * 26) * .05 * shock * s : 0) + (sin(t * TAU * .55 - s * 4) * .06 - .2) * max(0, s - .45) * max(0, s - .45) * 3.3, y0 - k * H + rise * .12 * s * s - max(0, s - .82) ** 2 * (1.6 + drag * 6)]; };
  const edge = (s, q) => { const [x, y] = spine(s); return [x + q * wide(s) * fat + (s > .5 ? sin(t * TAU * 1.1 - s * 7 + q) * .012 : 0), y]; };
  g.save(); g.lineJoin = g.lineCap = 'round';
  const sheet = () => {
    const L = [], P = []; for (let i = 0; i <= n; i++) { L.push(edge(i / n, -1)); P.push(edge(i / n, 1)); }
    g.beginPath(); g.moveTo(...L[0]); { const [cx, cy] = spine(0); g.quadraticCurveTo(cx - .05, cy - .035, cx, cy - .035); g.quadraticCurveTo(cx + .05, cy - .035, ...P[0]); } const run = q => { for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q[q.length - 1]); };
    run(P); // the tail: one tip that stays behind and curls up; in a fright it zigzags
    run([...L].reverse()); g.closePath(); };
  const back = !reach && !net && !sit; if (back) arm(g, [edge(.36, -1)[0] + .1, edge(.36, 0)[1]], mood === 'hunt' || shock > .2 ? [edge(.4, -1)[0] - .2, edge(.3, 0)[1] - .16 - shock * .2] : [edge(.6, -1)[0] - .07 - drag * .3, edge(.62, 0)[1] + sin(t * 3) * .015], body, rim, -1);
  outlined(g, sheet, body, T, R, rim);
  g.save(); sheet(); g.clip(); // shade as cut lines along the back, and the hem dissolves in stripes
  g.strokeStyle = shade; for (let i = 0; i < 5; i++) { g.lineWidth = .026 - i * .004; g.beginPath(); for (let j = 5; j <= n; j++) { const s = j / n, [x, y] = edge(s, -1); const X = x + .035 + i * .045 + (1 - s) * .02 * i; j === 5 ? g.moveTo(X, y) : g.lineTo(X, y); } g.stroke(); }
  for (let i = 0; i < 3; i++) { const s = .7 + i * .07, [x, y] = spine(s); g.lineWidth = .012 + i * .007; g.beginPath(); g.moveTo(x - .4, y + .03); g.quadraticCurveTo(x, y + .07, x + .4, y - .02); g.stroke(); }
  if (inside) { const [x, y] = spine(.66); g.globalAlpha = .85; g.save(); g.translate(x + .06, y + sin(t * 2) * .02); g.rotate(sin(t * 1.4) * .25); inside(g); g.restore(); g.globalAlpha = 1; }
  if (sip > .1) { const [x, y] = spine(.4); g.strokeStyle = '#b8692c'; g.lineWidth = .035; g.beginPath(); g.moveTo(x + .06, y); g.quadraticCurveTo(x + .1, y + .35, x + .03, y0 + .1); g.stroke(); } // the tea runs through
  g.restore();
  if (sip > .1 || (t * .5) % 1 < .25 && sit) { const [x] = spine(1), k = (t * 1.7) % 1; g.fillStyle = '#b8692c'; g.strokeStyle = INK; g.lineWidth = .012; disc(g, x + .04, y0 + .13 + k * .12, .018, .026); g.stroke(); g.fill(); }
  g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = .014; for (const s of [.42, .53, .64]) { const [x, y] = edge(s, .62); disc(g, x, y, .024); g.stroke(); g.fill(); } // buttons without a coat
  // ---- head
  const [hx, hy] = spine(.17), nod = lean * .5 + (mood === 'sus' ? sin(t * 1.6) * .06 : 0) - breath * .35 + puff * .25; g.save(); g.translate(hx, hy); g.rotate(nod); const wideEyed = shock > .15 || mood === 'shock', S = wideEyed ? 1.5 : mood === 'hunt' || mood === 'sus' ? 1.15 : 1, shut = blink || breath > .5 || puff > 0;
  for (const [x, k] of [[.015, .85], [.135, 1]]) { // eyes
    if (shut) { g.strokeStyle = INK; g.lineWidth = .02; g.beginPath(); g.moveTo(x - .03, -.03); g.lineTo(x + .03, -.045); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = .02; disc(g, x, -.045, .036 * k * S, .046 * k * S); g.stroke(); g.fill(); g.fillStyle = INK; disc(g, x + .01 * (wideEyed ? .2 : 1), -.04, .015, .02); g.fill();
    if (mood === 'calm' || mood === 'happy') { g.fillStyle = body; g.beginPath(); g.rect(x - .05, -.11, .1, .055); g.fill(); g.lineWidth = .018; g.beginPath(); g.moveTo(x - .036, -.054); g.lineTo(x + .036, -.054); g.stroke(); } // heavy lids
  }
  g.strokeStyle = '#fff'; g.lineWidth = .03; const br = wideEyed ? -.05 : mood === 'hunt' ? .012 : 0; for (const [x, q] of [[.01, -1], [.14, 1]]) { for (const [c, w] of [[INK, .05], ['#fff', .026]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - .035, -.115 + br - (mood === 'sus' && q > 0 ? .035 : 0) - (mood === 'hunt' && q < 0 ? .02 : 0)); g.lineTo(x + .035, -.115 + br - (mood === 'sus' && q > 0 ? .045 : 0) + (mood === 'hunt' ? q * -.02 : 0)); g.stroke(); } }
  if (wideEyed || breath > .1 || puff > 0) { g.fillStyle = INK; disc(g, .1, .15, .04 + .02 * max(breath, puff), .045 + .035 * max(shock, breath, puff)); g.fill(); }
  const fl = puff * .05 + (mood === 'calm' ? sin(t * 9) * .004 : 0); outlined(g, () => { g.beginPath(); g.moveTo(.085, .035); g.quadraticCurveTo(-.03, .0 - fl, -.09, .1 - fl * 2); g.quadraticCurveTo(-.01, .085, .03, .115); g.quadraticCurveTo(.08, .12, .1, .085); g.quadraticCurveTo(.13, .125, .18, .11); g.quadraticCurveTo(.22, .08, .29, .085 - fl * 2); g.quadraticCurveTo(.23, -.0 - fl, .085, .035); g.closePath(); }, '#ffffff', .013, 0); // moustache
  outlined(g, () => disc(g, .115 + .02 * puff, .02, .052, .046), '#f0805a', .013, 0); // the nose keeps its colour
  if (net > .02 || o.bald) { g.strokeStyle = rim; g.lineWidth = .02; g.beginPath(); g.moveTo(-.02, -.27); g.quadraticCurveTo(-.06, -.39, .05, -.37); g.moveTo(.02, -.27); g.quadraticCurveTo(.05, -.35, .13, -.32); g.stroke(); } // without the cap: two hairs
  else { g.save(); g.translate(0, -shock * .2 - puff * .03); g.rotate(-shock * .25); g.translate(0, -.035); cap(g, rim); if (hat) at(g, .0, -.37, 1, () => clothes(g, 'hut', 0, 0, { s: .82, rot: -.08 })); g.restore(); }
  g.restore();
  // ---- the front arm
  const sh = [edge(.37, .3)[0], edge(.37, 0)[1]];
  if (net > .02) { const c = capAt(net); arm(g, [sh[0], sh[1] - .02], [c[0] - .03, c[1] - .16], body, rim, 1); at(g, c[0], c[1], 1.25, () => cap(g, rim, true), c[2]); }
  else if (reach) arm(g, sh, reach, body, rim, 1);
  else if (sit) { const h = [mix(sh[0] + .26, hx + .24, sip), mix(sh[1] + .16, hy + .12, sip)]; arm(g, sh, h, body, rim, 1); g.save(); g.translate(h[0] + .06, h[1]); g.rotate(-sip * .9); outlined(g, () => { g.beginPath(); g.moveTo(-.02, -.08); g.lineTo(.13, -.08); g.lineTo(.115, .06); g.lineTo(-.005, .06); g.closePath(); }, CREAM, .014, 0); g.restore(); }
  else if (shock > .2) arm(g, sh, [sh[0] + .3, sh[1] - .34 * shock], body, rim, 1);
  else if (mood === 'hunt') arm(g, sh, [sh[0] + .36, sh[1] - .02 + sin(t * 8) * .03], body, rim, 1);
  else if (mood === 'sus') arm(g, sh, [hx + .2 + sin(t * 5) * .008, hy + .26], body, rim, 1); // hand at the chin
  else arm(g, sh, [sh[0] + .2, sh[1] + .24 + sin(t * 3 + 1) * .015], body, rim, 1); // hand at the belly
  if (puff > 0) { g.strokeStyle = CREAM; g.lineWidth = .02; for (let i = -2; i <= 2; i++) { const a = i * .28 + .15, r0 = .25 + (1 - puff) * .35; g.globalAlpha = puff; g.beginPath(); g.moveTo(hx + .15 + cos(a) * r0, hy + .12 + sin(a) * r0); g.lineTo(hx + .15 + cos(a) * (r0 + .16), hy + .12 + sin(a) * (r0 + .16)); g.stroke(); } g.globalAlpha = 1; }
  g.restore();
}
/** Short sleeve without a hand bone: a tapered stroke with a mitten at its end. */
function arm(g, a, b, col, rim, side) {
  const m = [(a[0] + b[0]) / 2 - .02 * side, (a[1] + b[1]) / 2 + .07]; for (const [q, e] of [[rim, (T + R) * 2], [INK, T * 2], [col, 0]]) { g.strokeStyle = q; g.lineWidth = .095 + e; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); g.fillStyle = q; disc(g, b[0], b[1], .06 + e / 2); g.fill(); }
  g.fillStyle = col; disc(g, a[0], a[1], .1); g.fill(); }
/** His blue cap, origin = middle of the head. flat: in his hand, seen as a bell that comes down over the bat. */
function cap(g, rim, bell = false) {
  if (bell) { outlined(g, () => { g.beginPath(); g.moveTo(-.21, .1); g.quadraticCurveTo(-.22, -.16, 0, -.17); g.quadraticCurveTo(.22, -.16, .21, .1); g.closePath(); }, BLUE, T * .8, R * .8, rim); outlined(g, () => { g.beginPath(); g.moveTo(-.24, .08); g.lineTo(.33, .08); g.lineTo(.3, .125); g.lineTo(-.24, .125); g.closePath(); }, '#2b3a86', .016, 0); g.fillStyle = GOLD; disc(g, .05, -.04, .032); g.fill(); return; }
  outlined(g, () => { g.beginPath(); g.moveTo(-.215, -.1); g.quadraticCurveTo(-.25, -.33, .0, -.34); g.quadraticCurveTo(.22, -.33, .2, -.15); g.lineTo(.32, -.12); g.quadraticCurveTo(.33, -.085, .25, -.09); g.quadraticCurveTo(0, -.15, -.215, -.1); g.closePath(); }, BLUE, T, R, rim);
  g.strokeStyle = '#2b3a86'; g.lineWidth = .03; g.beginPath(); g.moveTo(-.2, -.14); g.quadraticCurveTo(0, -.19, .2, -.155); g.stroke(); g.fillStyle = GOLD; disc(g, .09, -.235, .032); g.fill(); }
/** The cap by itself, origin in its middle. */
export const muetze = (g, s = 1) => { g.save(); g.scale(s, s); g.translate(-.03, .21); cap(g, CREAM); g.restore(); };
/** Where the cap is during the catch, [x, y, turn]: from the head in a bow down in front of him. The view puts the bat there from net > .6 on (bell opens downwards). */
export const capAt = net => { const k = min(1, net), a = -1.9 + 1.95 * k * k * (3 - 2 * k), lift = net > 1 ? min(1, net - 1) * .3 : 0; return [.05 + cos(a) * .74, -1.02 + sin(a) * .8 - lift + .1, (1 - k) * .9]; };

/** The lantern that floats ahead of him: origin = centre of its light circle. swing: radians. The circle itself is drawn by the wall shader (uT). */
export function lantern(g, { t = 0, swing = 0, on = true, s = 1 } = {}) {
  g.save(); g.scale(s, s); g.rotate(swing + sin(t * 2.3) * .06); g.lineJoin = g.lineCap = 'round'; const glass = on ? '#fffdf0' : '#2f2b66';
  for (const [c, w] of [[CREAM, .06], [INK, .046], ['#c9952a', .02]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, -.15, .07, PI, TAU); g.stroke(); }
  outlined(g, () => { g.beginPath(); g.moveTo(-.075, -.13); g.lineTo(.075, -.13); g.lineTo(.11, .1); g.lineTo(-.11, .1); g.closePath(); }, glass, .02, .016);
  g.strokeStyle = INK; g.lineWidth = .016; for (const x of [-.032, .032]) { g.beginPath(); g.moveTo(x, -.12); g.lineTo(x * 1.4, .1); g.stroke(); }
  if (on) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(-.03, .07); g.quadraticCurveTo(-.05, 0, .004 + sin(t * 11) * .012, -.085); g.quadraticCurveTo(.05, 0, .03, .07); g.closePath(); g.fill(); }
  for (const [y, w] of [[-.135, .085], [.115, .125]]) outlined(g, () => { g.beginPath(); g.rect(-w, y - .018, w * 2, .036); }, BLUE, .014, 0);
  g.restore();
}

// ---------- what the bat wears, her shadow wears
/** On the bat, in her units (span 1, origin between the eyes), drawn right after bat() inside the same transform. */
const ONBAT = { hut: [.0, -.3, 1.12, .12], fliege: [0, .17, .9, 0], monokel: [.058, -.012, .72, 0], uhr: [.13, .32, .78, .2] }; // she wears one thing only: drawn large enough to be told apart on a phone
export function onBat(g, ids, { hang = false } = {}) { if (hang) { g.scale(1, -1); g.translate(0, -.47); } for (const id of ['uhr', 'fliege', 'monokel', 'hut']) if (ids.includes(id)) { const [x, y, s, r] = ONBAT[id]; clothes(g, id, x, y, { s, rot: r }); } }
/** On the wall: only black and cuts of light, painted into the shadow mask with the two colours of count(). Units of the count (head 0,0, floor .92). */
export function shadowClothes(g, col, cut, ids, lean = 0) {
  g.save(); g.transform(1, 0, -lean, 1, 0, 0); g.lineJoin = g.lineCap = 'round'; const ink = f => { g.globalCompositeOperation = 'lighter'; g.fillStyle = g.strokeStyle = col; f(); }, light = f => { g.globalCompositeOperation = 'multiply'; g.fillStyle = g.strokeStyle = cut; f(); };
  if (ids.includes('hut')) at(g, .012, -.17, .0056, () => { ink(() => { g.beginPath(); g.moveTo(-12, 7); g.lineTo(-14, -20); g.quadraticCurveTo(0, -24, 14, -20); g.lineTo(12, 7); g.quadraticCurveTo(18, 7, 23, 3); g.quadraticCurveTo(22, 13, 0, 14); g.quadraticCurveTo(-22, 13, -23, 3); g.quadraticCurveTo(-18, 7, -12, 7); g.fill(); }); light(() => { g.beginPath(); g.moveTo(-12.4, -1.5); g.quadraticCurveTo(0, 2.5, 12.4, -1.5); g.lineTo(12.2, 2.5); g.quadraticCurveTo(0, 6.5, -12.2, 2.5); g.closePath(); g.fill(); }); }, .1);
  if (ids.includes('fliege')) at(g, 0, .163, .0042, () => { const bow = () => { g.beginPath(); g.moveTo(-3, -3); g.lineTo(-19, -12); g.quadraticCurveTo(-22, 0, -19, 12); g.lineTo(-3, 4); g.lineTo(3, 4); g.lineTo(19, 12); g.quadraticCurveTo(22, 0, 19, -12); g.lineTo(3, -3); g.closePath(); }; light(() => { bow(); g.lineWidth = 7; g.stroke(); g.fill(); }); ink(() => { bow(); g.fill(); }); light(() => { g.lineWidth = 1.8; g.strokeRect(-4, -4.5, 8, 9); }); });
  if (ids.includes('monokel')) light(() => { g.lineWidth = .0085; disc(g, .041, -.022, .047); g.stroke(); g.lineWidth = .006; g.beginPath(); g.moveTo(.083, 0); g.quadraticCurveTo(.12, .05, .1, .11); g.quadraticCurveTo(.09, .14, .1, .2); g.stroke(); });
  if (ids.includes('uhr')) light(() => { g.lineWidth = .009; g.beginPath(); g.moveTo(-.04, .26); g.quadraticCurveTo(-.01, .35, .055, .345); g.stroke(); disc(g, .06, .4, .046); g.fill(); g.lineWidth = .02; g.beginPath(); g.moveTo(.057, .35); g.lineTo(.057, .345); g.stroke(); ink(() => { g.lineWidth = .009; g.beginPath(); g.moveTo(.06, .372); g.lineTo(.06, .4); g.lineTo(.08, .411); g.stroke(); }); });
  g.restore(); g.globalCompositeOperation = 'source-over';
}

/** His portrait on a card: the count in the light of a lamp, black with lines of light where he wears what she wears. */
export function portrait(canvas, ids, k = 2) {
  const W = 300, Hh = 210; canvas.width = W * k; canvas.height = Hh * k; const g = canvas.getContext('2d'), m = document.createElement('canvas'); m.width = W * k; m.height = Hh * k; const q = m.getContext('2d');
  g.scale(k, k); g.fillStyle = INK; g.fillRect(0, 0, W, Hh); g.save(); g.beginPath(); g.moveTo(-6, Hh); g.quadraticCurveTo(18, 30, W / 2, 6); g.quadraticCurveTo(W - 18, 30, W + 6, Hh); g.closePath(); g.clip(); g.fillStyle = '#eca034'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#c9622c'; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) disc(g, 14 + i * 27 + (j % 2) * 13, 12 + j * 27, 3.4), g.fill();
  q.fillStyle = '#fff'; q.fillRect(0, 0, m.width, m.height); const u = 236, X = W / 2, Y = 92, body = document.createElement('canvas'); body.width = m.width; body.height = m.height; const b = body.getContext('2d'); b.fillStyle = '#000'; b.fillRect(0, 0, m.width, m.height); b.setTransform(u * k, 0, 0, u * k, X * k, Y * k); count(b, '#fff', '#000', { sway: 1, open: 1, mood: 'grin', look: [.4, .2] }); shadowClothes(b, '#fff', '#000', ids);
  q.globalCompositeOperation = 'difference'; q.drawImage(body, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(m, 0, 0, W, Hh); g.globalCompositeOperation = 'source-over'; g.restore();
}
