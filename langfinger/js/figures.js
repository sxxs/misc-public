// Everything drawn by hand: count, bat, caretaker, lamps, things, furniture. Pure 2D canvas code, units are metres, y runs down (canvas), so a point of the house is (x, -y).
import { CLOTHES } from './nights.js';
export const INK = '#090818', CREAM = '#fff1cf', LILAC = '#8d88c9', GOLD = '#ffcd28', RED = '#d63c30', GREEN = '#1e826e', BLUE = '#3a4eaa', VIOLET = '#7854be', EYE = '#ffde3c', PAPER = '#fdf4d6', LAMP = '#eca034', OBJ = '#2c2860', OBJ2 = '#423c88';
const TAU = 6.2832, { sin, cos, abs, max, min, hypot, atan2, floor, PI } = Math;
const rnd = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };

// ---------- helpers
export function limb(g, p, w) { // tapered limb through points p with half widths w
  const L = [], R = []; for (let i = 0; i < p.length; i++) { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; L.push([p[i][0] - dy / l * w[i], p[i][1] + dx / l * w[i]]); R.unshift([p[i][0] + dy / l * w[i], p[i][1] - dx / l * w[i]]); }
  g.beginPath(); [...L, ...R].forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill();
  p.forEach((q, i) => { g.beginPath(); g.arc(q[0], q[1], w[i], 0, TAU); g.fill(); });
}
const bend = (a, c, b, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
const poly = (g, q) => { g.beginPath(); for (let i = 0; i < q.length; i += 2) i ? g.lineTo(q[i], q[i + 1]) : g.moveTo(q[0], q[1]); g.closePath(); };
const line = (g, ...q) => { g.beginPath(); for (let i = 0; i < q.length; i += 2) i ? g.lineTo(q[i], q[i + 1]) : g.moveTo(q[0], q[1]); g.stroke(); };
const disc = (g, x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); };
/** Contour with a thin light rim: rim, ink, colour. */
export function outlined(g, path, fill, ink = .03, rim = .03, rimCol = CREAM) { g.lineJoin = g.lineCap = 'round'; path(); if (rim) { g.strokeStyle = rimCol; g.lineWidth = (ink + rim) * 2; g.stroke(); } g.strokeStyle = INK; g.lineWidth = ink * 2; g.stroke(); if (fill) { g.fillStyle = fill; g.fill(); } }
export const at = (g, x, y, s, f, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); f(g); g.restore(); };

// ---------- the count (into the shadow mask)
const FINGERS = [[-.75, .13], [-.3, .185], [.02, .2], [.34, .17]];
function hand(g, x, y, a, s, curl, side, shut = false) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s * side); if (shut) { limb(g, [[-.05, 0], [0, 0]], [.02, .034]); g.restore(); return; } limb(g, [[-.03, 0], [.045, 0]], [.02, .036]);
  FINGERS.forEach(([b, l], i) => { const c = curl * (b < 0 ? 1 : -1) * 1.1, m = [.05 + cos(b) * l * .5, sin(b) * l * .5], e = [m[0] + cos(b + c + .12) * l * .55, m[1] + sin(b + c + .12) * l * .55]; limb(g, [[.045, sin(b) * .03], m, e], [.015, .013, .0035]); });
  limb(g, [[0, .02], [.03, .075], [.085, .1]], [.015, .012, .004]); g.restore();
}
/** A hand made of shadow, only its outline: this is what is missing here. */
export function wantedHand(g, x, y, s) { at(g, x, y, s, () => { g.lineJoin = 'round'; const fill = g.fill; g.fill = function () { fill.call(g); if (g.lineWidth > .001) g.stroke(); }; // every part of the hand gets a rim
  try { for (const [e, c] of [[.024, CREAM], [.0005, '#141236']]) { g.fillStyle = g.strokeStyle = c; g.lineWidth = e; limb(g, [[-.24, .06], [-.12, .025], [0, 0]], [.032, .026, .02]); hand(g, 0, 0, 0, 1.15, .2, 1); } } finally { delete g.fill; } }); }
/** Units: distance head to floor = FLOOR. Origin is the head point, the enlarged centre of the bat.
 *  o: lean, sway (phase), flap -1..1, ear 0..1 (folded where the light ends), open 0..1.3 (eyes), look [x,y], mood 'smirk'|'grin'|'oh', arm {x,y,out,side,grip 0..1} in these units, plain (only the outline, for other lamps) */
export const FLOOR = .92;
export function count(g, col, cut, o = {}) {
  const { lean = 0, sway = 0, flap = 0, ear = 1, open = 1, look = [0, 0], mood = 'smirk', arm = null, plain = false } = o;
  g.globalCompositeOperation = 'lighter'; g.fillStyle = col; g.save(); g.transform(1, 0, -lean, 1, 0, 0);
  const w = i => sin(sway + i * 1.7) * .012, b = 1 + abs(lean) * .35, F = FLOOR;
  g.beginPath(); g.moveTo(-.06, .13); // cape, hem cut like a wing
  g.bezierCurveTo(-.175, .15, -.195, .24, -.165, .4); g.bezierCurveTo(-.15, .6, -.22, .8, -.365 * b + w(0), F);
  const hem = [-.365 * b + w(0), -.21 + w(1), -.07 + w(2), .07 + w(3), .21 + w(4), .365 * b + w(5)];
  for (let i = 0; i < 5; i++) g.quadraticCurveTo((hem[i] + hem[i + 1]) / 2, F - .125 - .02 * sin(sway * 1.3 + i * 2), hem[i + 1], F);
  g.bezierCurveTo(.22, .8, .15, .6, .165, .4); g.bezierCurveTo(.195, .24, .175, .15, .06, .13); g.closePath(); g.fill();
  for (const s of [-1, 1]) { const u = -flap * .045; // collar: the wings of the bat
    g.beginPath(); g.moveTo(0, .27); g.quadraticCurveTo(s * .14, .2, s * .19, .1); g.quadraticCurveTo(s * .205, .03, s * (.262 + flap * .01), -.085 + u); g.quadraticCurveTo(s * .17, -.02 + u * .5, s * .135, .045); g.quadraticCurveTo(s * .1, .06, s * .055, .12); g.lineTo(0, .13); g.closePath(); g.fill(); }
  g.beginPath(); g.moveTo(0, .15); g.quadraticCurveTo(-.045, .115, -.074, .01); g.quadraticCurveTo(-.093, -.075, -.057, -.112); g.quadraticCurveTo(0, -.15, .057, -.112); g.quadraticCurveTo(.093, -.075, .074, .01); g.quadraticCurveTo(.045, .115, 0, .15); g.fill();
  for (const s of [-1, 1]) { const e = .35 + .65 * ear, d = (1 - ear) * .07; g.beginPath(); g.moveTo(s * .016, -.115); g.quadraticCurveTo(s * (.05 + d), -.12 - .06 * e, s * (.118 + d), -.115 - .125 * e + d * .3); g.quadraticCurveTo(s * (.135 + d * .6), -.11, s * .078, -.035); g.closePath(); g.fill(); }
  g.restore();
  if (!plain) {
    g.save(); g.transform(1, 0, -lean, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = cut; const O = min(1, open), wide = max(0, open - 1) * 1.6;
    if (O > .08) for (const s of [-1, 1]) { eye(g, s, O, wide); g.fill(); }
    g.beginPath();
    if (mood === 'oh') g.ellipse(0, .068, .015, .021, 0, 0, TAU);
    else { const k = mood === 'grin' ? 1.35 : 1; g.moveTo(-.035 * k, .05); g.quadraticCurveTo(0, .075, .038 * k, .044 - .006 * k); g.quadraticCurveTo(0, .075 + .022 * k, -.035 * k, .05); }
    g.fill(); g.globalCompositeOperation = 'lighter'; g.fillStyle = col;
    if (O > .3) for (const s of [-1, 1]) { disc(g, s * .04 + look[0] * .012, -.022 * O + look[1] * .008, .0085, .012); g.fill(); }
    if (mood === 'grin') for (const x of [-.016, .02]) { poly(g, [x - .006, .058, x + .006, .058, x, .078]); g.fill(); } // teeth
    g.restore();
  }
  if (arm && arm.out > .02) reachOut(g, arm, lean, sway);
  g.globalCompositeOperation = 'source-over';
}
const eye = (g, s, O, wide) => { g.beginPath(); g.moveTo(s * .013, .002 + .008 * wide); g.quadraticCurveTo(s * .026, -.048 * O - .02 * wide, s * .068, -.055 * O - .012 * wide); g.quadraticCurveTo(s * .06, .004 + .022 * wide, s * .013, .002 + .008 * wide); };
/** Sleeve, arm and hand in the units of the count, painted with the present fill. */
export function reachOut(g, arm, lean = 0, sway = 0) {
  const s = arm.side, sh = [s * .12 - lean * .19, .185], h = [arm.x, arm.y], dx = h[0] - sh[0], dy = h[1] - sh[1], d = hypot(dx, dy) || .01, slack = max(0, .62 - d) * .55 + .03, c = arm.grip || 0;
  const e = [sh[0] + dx * .5 - dy / d * slack * s * -1 * .35, sh[1] + dy * .5 + slack * .9]; // elbow hangs
  const p = bend(sh, [e[0], e[1]], h), n = p.length - 1, f = max(.25, min(1, d / .3));
  limb(g, p, p.map((_, i) => .046 - (.046 - .019) * i / n));
  g.beginPath(); g.moveTo(sh[0] - s * .03, sh[1] - .03); g.quadraticCurveTo(e[0], e[1] - .02, h[0] * .92 + sh[0] * .08, h[1] * .92 + sh[1] * .08 + .012); // the sleeve hangs like a wing
  const q = [sh[0] + dx * .55, max(e[1], sh[1]) + .15 * f]; g.quadraticCurveTo(sh[0] + dx * .72, q[1] - .1 * f, q[0], q[1]); g.quadraticCurveTo(sh[0] + dx * .38, q[1] - .07 * f, s * .17 - lean * .4, .42); g.lineTo(s * .1, .25); g.closePath(); g.fill();
  const a = atan2(h[1] - p[n - 2][1], h[0] - p[n - 2][0]); hand(g, h[0], h[1], a, 1.2 * min(1, .5 + arm.out * .5), c ? c * 1.1 : .12 + .1 * sin(sway * 2), s, c >= 1);
}
/** Eyes of a pale count: where other light falls on his face they stay visible as two bright holes. */
export function eyes(g, { open = 1, look = [0, 0], lean = 0 } = {}) {
  const O = min(1, open), wide = max(0, open - 1) * 1.6; if (O < .1) return; g.save(); g.transform(1, 0, -lean, 1, 0, 0);
  for (const s of [-1, 1]) { eye(g, s, O, wide); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = .022; g.stroke(); g.fillStyle = '#ffe9a8'; g.fill(); if (O > .3) { g.fillStyle = INK; disc(g, s * .04 + look[0] * .012, -.022 * O + look[1] * .008, .0085, .012); g.fill(); } } g.restore();
}
/** The closed hand: four fingers bent round the shaft from the outer side, the thumb across from the arm. Drawn over the thing. */
export function fist(g, x, y, u, side) {
  at(g, x, y, u, () => { g.scale(side, 1); g.lineCap = g.lineJoin = 'round';
    for (const [c, e] of [[CREAM, .012], [INK, 0]]) { g.fillStyle = c; for (let i = 0; i < 4; i++) limb(g, [[-.045, .014 + i * .031], [.034 - (i === 3 ? .008 : 0), .012 + i * .031]], [.0175 + e, .0165 + e]); limb(g, [[-.06, .1], [-.066, .05]], [.024 + e, .024 + e]); }
    g.strokeStyle = '#8d6a3a'; g.lineWidth = .0065; for (let i = 0; i < 3; i++) line(g, -.012, .029 + i * .031, .042, .0275 + i * .031);
    for (const [c, e] of [['#8d6a3a', .006], [INK, 0]]) { g.fillStyle = c; limb(g, [[-.06, .062], [-.028, .03], [.012, .022]], [.018 + e, .0155 + e, .011 + e]); } });
}
/** Shadow of the bat in the beam of the torch, span 1. */
export function batShape(g, f = 0) {
  for (const s of [-1, 1]) wing(g, s, f), g.fill();
  disc(g, 0, .03, .115, .14); g.fill(); for (const s of [-1, 1]) earPath(g, s), g.fill();
}

// ---------- the bat, span 1
function wing(g, s, f) { const u = (x, y) => [s * x, y - f * .34 * x * x * 1.9 + .02 * f]; g.beginPath();
  const m = p => g.moveTo(...p), q = (a, b) => g.quadraticCurveTo(...a, ...b); m(u(.05, -.03)); q(u(.16, -.2), u(.27, -.21)); q(u(.42, -.16), u(.52, .05)); q(u(.44, -.0), u(.385, .12)); q(u(.31, .03), u(.235, .14)); q(u(.16, .07), u(.06, .13)); g.closePath(); }
const earPath = (g, s) => { g.beginPath(); g.moveTo(s * .008, -.07); g.quadraticCurveTo(s * .04, -.22, s * .155, -.31); g.quadraticCurveTo(s * .185, -.13, s * .105, 0); g.closePath(); };
/** o: flap -1..1, look [x,y], blink, hang (upside down, wings folded), tilt, mood 'smirk'|'oh'|'happy', rim */
export function bat(g, x, y, s, o = {}) {
  const { flap = 0, look = [0, 0], blink = 0, hang = 0, tilt = 0, mood = 'smirk', rim = CREAM, dim = false } = o;
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  const body = dim ? '#33256a' : '#4a2f92', skin = dim ? '#4a378c' : VIOLET;
  const shapes = hang ? [() => { g.beginPath(); g.moveTo(0, -.12); g.bezierCurveTo(-.3, -.1, -.24, .3, -.07, .4); g.lineTo(.07, .4); g.bezierCurveTo(.24, .3, .3, -.1, 0, -.12); g.closePath(); }] : [() => wing(g, -1, flap), () => wing(g, 1, flap), () => disc(g, 0, .03, .115, .14)];
  if (hang) { g.scale(1, -1); g.translate(0, -.47); }
  shapes.push(() => earPath(g, -1), () => earPath(g, 1));
  g.strokeStyle = rim; g.lineWidth = .1; for (const p of shapes) p(), g.stroke();
  if (hang) { g.lineWidth = .1; for (const q of [-1, 1]) line(g, q * .04, .38, q * .045, .47); }
  g.strokeStyle = INK; g.lineWidth = .035; for (const p of shapes) p(), g.stroke();
  if (hang) { g.lineWidth = .04; for (const q of [-1, 1]) line(g, q * .04, .38, q * .045, .47); g.fillStyle = body; shapes[0](); g.fill(); g.strokeStyle = INK; g.lineWidth = .018; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * .02, .0); g.quadraticCurveTo(-q * .03, .2, q * .01, .39); g.moveTo(q * .1, .02); g.quadraticCurveTo(q * .12, .2, q * .05, .38); g.stroke(); } g.fillStyle = skin; disc(g, 0, 0, .125, .12); g.fill(); }
  else {
    g.fillStyle = skin; wing(g, -1, flap); g.fill(); wing(g, 1, flap); g.fill();
    g.strokeStyle = body; g.lineWidth = .022; for (const q of [-1, 1]) for (const [a, b] of [[.385, .11], [.235, .13]]) { const v = (X, Y) => [q * X, Y - flap * .34 * X * X * 1.9 + .02 * flap]; g.beginPath(); g.moveTo(...v(.27, -.19)); g.quadraticCurveTo(...v((a + .27) / 2, -.05), ...v(a, b)); g.stroke(); }
    g.fillStyle = body; disc(g, 0, .03, .115, .14); g.fill();
  }
  for (const q of [-1, 1]) { g.fillStyle = hang ? skin : body; earPath(g, q); g.fill(); g.fillStyle = '#e2574a'; g.beginPath(); g.moveTo(q * .045, -.08); g.quadraticCurveTo(q * .075, -.18, q * .135, -.245); g.quadraticCurveTo(q * .145, -.13, q * .09, -.045); g.fill(); }
  for (const q of [-1, 1]) { // face
    if (blink) { g.strokeStyle = EYE; g.lineWidth = .02; g.beginPath(); g.arc(q * .054, -.02, .035, .3, PI - .3); g.stroke(); continue; }
    g.fillStyle = EYE; disc(g, q * .054, -.012, .052, mood === 'oh' ? .066 : .058); g.fill(); g.fillStyle = INK; disc(g, q * .05 + look[0] * .02, -.006 + look[1] * .02 * (hang ? -1 : 1), .018, .034); g.fill(); g.fillStyle = '#fff'; disc(g, q * .05 + look[0] * .02 + .008, -.022, .008); g.fill();
    if (mood !== 'oh') { g.fillStyle = hang ? skin : body; poly(g, [q * .002, -.036, q * .115, -.082, 0, -.11]); g.fill(); }
  }
  g.strokeStyle = CREAM; g.lineWidth = .016; g.beginPath(); if (mood === 'oh') g.ellipse(0, .085, .018, .024, 0, 0, TAU); else { g.moveTo(-.045, .07); g.quadraticCurveTo(.02, .115, .065, .06); } g.stroke();
  if (mood !== 'oh') { g.fillStyle = CREAM; poly(g, [.015, .088, .032, .135, .05, .08]); g.fill(); }
  g.restore();
}

// ---------- lamps. Origin is the bulb.
export function lamp(g, { on = false, pop = 0, swing = 0, hot = 0 } = {}) {
  g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .05; line(g, 0, -.3, 0, -.22); g.strokeStyle = LILAC; g.lineWidth = .018; line(g, 0, -.3, 0, -.22); g.rotate(swing); g.scale(.78, .7);
  g.fillStyle = on ? '#ffe9a8' : '#141230'; g.strokeStyle = INK; g.lineWidth = .035; disc(g, 0, .02, .4, .085); g.fill(); g.stroke();
  g.fillStyle = on ? '#fffdf0' : '#2f2b66'; disc(g, 0, .06, .115 * (1 + pop * .5), .125 * (1 + pop * .5)); g.fill(); g.stroke(); if (!on) { g.strokeStyle = LILAC; g.lineWidth = .014; g.beginPath(); g.arc(0, .06, .075, .4, 1.6); g.stroke(); }
  const shade = () => { g.beginPath(); g.moveTo(-.42, .03); g.quadraticCurveTo(-.34, -.24, -.1, -.32); g.lineTo(-.075, -.41); g.lineTo(.075, -.41); g.lineTo(.1, -.32); g.quadraticCurveTo(.34, -.24, .42, .03); g.quadraticCurveTo(0, -.075, -.42, .03); g.closePath(); };
  outlined(g, shade, on ? GREEN : '#17564f', .024, .028, on || hot ? CREAM : '#a9a4cf');
  g.save(); shade(); g.clip(); g.fillStyle = on ? '#135247' : '#0f3a3a'; for (let k = 0; k < 8; k++) { const x = .08 + k * .045; g.beginPath(); g.moveTo(x, -.5); g.quadraticCurveTo(x + .1, -.2, x + .16 + k * .01, .1); g.lineTo(x + .175 + k * .01, .1); g.quadraticCurveTo(x + .12, -.2, x + .015 + k * .002, -.5); g.fill(); }
  g.strokeStyle = on ? GOLD : '#8a7a3a'; g.lineWidth = .024; g.beginPath(); g.moveTo(-.41, 0); g.quadraticCurveTo(0, -.105, .41, 0); g.stroke(); g.restore(); g.restore();
}
export function chandelier(g, { on = false, pop = 0, swing = 0 } = {}) {
  g.save(); g.lineJoin = g.lineCap = 'round'; const rim = on ? CREAM : '#a9a4cf', brass = on ? '#e8a92c' : '#6a5a3a', bulb = on ? '#fffdf0' : '#2f2b66'; g.translate(0, -.3); g.rotate(swing); g.translate(0, .3);
  for (const [c, w] of [[rim, .09], [INK, .06], [brass, .03]]) { g.strokeStyle = c; g.lineWidth = w; line(g, 0, -.3, 0, 0); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -.02); g.bezierCurveTo(s * .2, .14, s * .5, .12, s * .56, -.04); g.moveTo(0, -.05); g.bezierCurveTo(s * .12, .06, s * .27, .06, s * .3, -.05); g.stroke(); } }
  outlined(g, () => { g.beginPath(); g.moveTo(-.09, -.14); g.quadraticCurveTo(0, -.2, .09, -.14); g.lineTo(.05, .03); g.quadraticCurveTo(0, .1, -.05, .03); g.closePath(); }, on ? GREEN : '#17564f', .016, .016, rim);
  for (const x of [-.56, -.3, .3, .56]) { outlined(g, () => { g.beginPath(); g.moveTo(x - .085, -.03); g.quadraticCurveTo(x - .06, -.12, x, -.13); g.quadraticCurveTo(x + .06, -.12, x + .085, -.03); g.closePath(); }, on ? GREEN : '#17564f', .014, .014, rim); g.fillStyle = bulb; g.strokeStyle = INK; g.lineWidth = .016; disc(g, x, .0, .042 * (1 + pop * .5)); g.fill(); g.stroke(); }
  for (let i = -5; i <= 5; i++) { const x = i * .1, y = .13 - abs(i) * .012; g.fillStyle = on ? '#fff6d0' : '#4d4894'; poly(g, [x, y, x + .018, y + .035, x, y + .085, x - .018, y + .035]); g.fill(); }
  g.fillStyle = bulb; g.strokeStyle = INK; g.lineWidth = .02; disc(g, 0, .02, .075 * (1 + pop * .5)); g.fill(); g.stroke(); g.restore();
}
/** Cord with the red knob. x,y: knob relative to the bulb, call: 0..1 pulse of attention */
export function cord(g, x, y, call = 0, on = false) {
  g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .035; line(g, x - .02, -.02, x, y); g.strokeStyle = CREAM; g.lineWidth = .014; line(g, x - .02, -.02, x, y);
  if (call) { g.strokeStyle = `rgba(255,205,40,${(.85 * (1 - call)).toFixed(3)})`; g.lineWidth = .022; disc(g, x, y, .09 + .16 * call); g.stroke(); }
  outlined(g, () => disc(g, x, y, .062), RED, .018, .018); g.fillStyle = '#ff9a80'; disc(g, x - .02, y - .02, .015); g.fill();
}

// ---------- things to grab: signal colour, ink contour, light rim. About 0.36 m tall, origin where the hand holds.
const star = (g, r, r2, x = 0, y = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i & 1 ? r2 : r; g[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } g.closePath(); };
const crescent = (g, r, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, .75, TAU - .75); g.quadraticCurveTo(x - r * .55, y, x + cos(.75) * r, y + sin(.75) * r); g.closePath(); };
export const SHAPE = {
  hebel: g => { g.beginPath(); g.arc(0, -.17, .062, .5, PI - .5 + TAU, false); g.arc(0, -.17, .062, 0, TAU); g.moveTo(-.024, -.12); g.lineTo(-.03, .12); g.lineTo(-.075, .12); g.lineTo(-.075, .185); g.lineTo(.075, .185); g.lineTo(.075, .12); g.lineTo(.03, .12); g.lineTo(.024, -.12); g.closePath(); },
  stern: g => { star(g, .125, .062, 0, -.1); g.moveTo(-.022, 0); g.lineTo(.022, 0); g.lineTo(.022, .1); g.lineTo(.1, .1); g.lineTo(.1, .145); g.lineTo(.022, .145); g.lineTo(.022, .17); g.lineTo(.078, .17); g.lineTo(.078, .215); g.lineTo(-.022, .215); g.closePath(); },
  mond: g => { crescent(g, .108, -.005, -.1); g.moveTo(-.022, -.012); g.lineTo(.022, -.012); g.lineTo(.022, .1); g.lineTo(.1, .1); g.lineTo(.1, .145); g.lineTo(.022, .145); g.lineTo(.022, .17); g.lineTo(.078, .17); g.lineTo(.078, .215); g.lineTo(-.022, .215); g.closePath(); },
};
const P2 = new Map(), path = d => { let p = P2.get(d); if (!p) P2.set(d, p = new Path2D(d)); return p; };
/** A piece of his clothes, in the house or on him. */
export function clothes(g, id, x, y, { rot = 0, s = 1, worn = false } = {}) {
  const c = CLOTHES[id]; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s / 100, s / 100); g.lineJoin = g.lineCap = 'round';
  if (worn && c.chain) for (const [q, l] of [[INK, 6], [GOLD, 2.6]]) { g.strokeStyle = q; g.lineWidth = l; g.stroke(path(c.chain)); }
  if (id !== 'monokel') { g.strokeStyle = CREAM; g.lineWidth = 8; g.stroke(path(c.rim)); } g.strokeStyle = INK; g.lineWidth = id === 'monokel' ? 8 : 3.6; g.stroke(path(c.rim));
  for (const [d, col, w] of c.parts) if (w) { g.strokeStyle = col; g.lineWidth = w; g.stroke(path(d)); } else { g.fillStyle = col; g.fill(path(d)); } g.restore();
}
/** Everything he wears, in his own units: origin head, 1 = head to floor / .92. */
export const wearing = (g, ids, lean = 0) => { g.save(); g.transform(1, 0, -lean, 1, 0, 0); for (const id of ids) { const c = CLOTHES[id]; clothes(g, id, c.at[0], c.at[1], { rot: c.rot, s: c.s, worn: true }); } g.restore(); };
/** His portrait on a card: the count in the light of a lamp, as far as he is dressed. */
export function portrait(canvas, ids, k = 2) {
  const W = 300, Hh = 210; canvas.width = W * k; canvas.height = Hh * k; const g = canvas.getContext('2d'), m = document.createElement('canvas'); m.width = W * k; m.height = Hh * k; const q = m.getContext('2d');
  g.scale(k, k); g.fillStyle = INK; g.fillRect(0, 0, W, Hh); g.save(); g.beginPath(); g.moveTo(-6, Hh); g.quadraticCurveTo(18, 30, W / 2, 6); g.quadraticCurveTo(W - 18, 30, W + 6, Hh); g.closePath(); g.clip(); g.fillStyle = '#eca034'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#c9622c'; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) disc(g, 14 + i * 27 + (j % 2) * 13, 12 + j * 27, 3.4), g.fill();
  q.fillStyle = '#fff'; q.fillRect(0, 0, m.width, m.height); const u = 236, X = W / 2, Y = 92, body = document.createElement('canvas'); body.width = m.width; body.height = m.height; const b = body.getContext('2d'); b.fillStyle = '#000'; b.fillRect(0, 0, m.width, m.height); b.setTransform(u * k, 0, 0, u * k, X * k, Y * k); count(b, '#fff', '#000', { sway: 1, open: 1, mood: 'grin', look: [.4, .2] });
  q.globalCompositeOperation = 'difference'; q.drawImage(body, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(m, 0, 0, W, Hh); g.globalCompositeOperation = 'source-over'; g.restore(); g.save(); g.translate(X, Y); g.scale(u, u); wearing(g, ids); g.restore();
}
export function thing(g, id, x, y, { rot = 0, s = 1, glow = 0 } = {}) {
  if (CLOTHES[id]) { if (glow) { g.strokeStyle = `rgba(255,222,60,${(.85 * (1 - glow)).toFixed(3)})`; g.lineWidth = .03; disc(g, x, y, .24 + glow * .26); g.stroke(); } return clothes(g, id, x, y, { rot, s }); }
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (glow) { g.strokeStyle = `rgba(255,222,60,${(.8 * (1 - glow)).toFixed(3)})`; g.lineWidth = .02; disc(g, 0, 0, .16 + glow * .16); g.stroke(); }
  outlined(g, () => SHAPE[id](g), id === 'hebel' ? RED : GOLD, .018, .022);
  if (id === 'hebel') { g.fillStyle = '#ffb0a0'; disc(g, -.02, -.19, .015); g.fill(); g.strokeStyle = '#8e1f1c'; g.lineWidth = .012; line(g, .012, -.09, .016, .1); } else { g.strokeStyle = '#b07a10'; g.lineWidth = .012; line(g, .01, .02, .01, .2); }
  g.restore();
}
/** Box on the wall with a slot that has the form of the lever. */
export function leverBox(g, x, y, full, { call = 0, down = false } = {}) {
  g.save(); g.translate(x, y);
  if (call) { g.strokeStyle = `rgba(255,205,40,${(.8 * (1 - call)).toFixed(3)})`; g.lineWidth = .025; g.strokeRect(-.2 - call * .12, -.29 - call * .12, .4 + call * .24, .58 + call * .24); }
  outlined(g, () => { g.beginPath(); g.rect(-.17, -.26, .34, .52); }, '#565098', .02, .022, full ? CREAM : '#d8d2f0'); g.fillStyle = '#3a3570'; g.fillRect(-.135, -.225, .27, .45);
  g.fillStyle = '#a9a4cf'; for (const a of [-.148, .148]) for (const b of [-.24, .24]) { disc(g, a, b, .011); g.fill(); }
  g.fillStyle = GOLD; poly(g, [.03, -.46, -.05, -.375, -.005, -.375, -.03, -.3, .055, -.395, .008, -.395]); g.strokeStyle = INK; g.lineWidth = .03; g.stroke(); g.fill();
  if (full) at(g, 0, down ? .06 : -.02, .95, () => thing(g, 'hebel', 0, 0, { rot: down ? PI : 0 })); else { SHAPE.hebel(g); g.strokeStyle = '#ff8a70'; g.lineWidth = .02; g.stroke(); g.fillStyle = INK; g.fill(); }
  g.restore();
}
/** Lock of the glass case with a keyhole in the form of the missing key. p: 0..1 turning */
export function lock(g, id, x, y, open, p = 0, call = 0) {
  g.save(); g.translate(x, y); if (call) { g.strokeStyle = `rgba(255,205,40,${(.8 * (1 - call)).toFixed(3)})`; g.lineWidth = .022; disc(g, 0, 0, .17 + call * .12); g.stroke(); }
  g.lineWidth = .075; g.lineCap = 'butt'; for (const [c, w] of [[CREAM, .09], [INK, .07], ['#b9b4da', .038]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-.075, -.08); g.lineTo(-.075, open ? -.23 : -.15); g.arc(0, open ? -.23 : -.15, .075, PI, open ? PI * 1.75 : TAU); if (!open) g.lineTo(.075, -.08); g.stroke(); }
  outlined(g, () => { g.beginPath(); g.rect(-.13, -.11, .26, .24); }, open ? '#4fae62' : GOLD, .016, .02); g.save(); g.rotate(p * TAU); if (id === 'schlossStern') star(g, .085, .042, 0, .01); else crescent(g, .072, .005, .01); g.fillStyle = INK; g.fill(); g.restore(); g.restore();
}
export function hook(g, x, y, call = 0) { g.save(); g.translate(x, y); if (call) { g.strokeStyle = `rgba(255,205,40,${(.8 * (1 - call)).toFixed(3)})`; g.lineWidth = .02; disc(g, 0, 0, .1 + call * .14); g.stroke(); }
  g.lineCap = 'round'; outlined(g, () => disc(g, 0, -.15, .035, .045), '#b48a3a', .014, .012); for (const [c, w] of [[CREAM, .062], [INK, .044], ['#d9a840', .022]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, -.15); g.lineTo(0, -.06); g.arc(-.045, -.055, .045, 0, PI * .95); g.stroke(); } g.restore(); }

/** Book trolley. Origin: left edge on the floor. The red grip is the part to take hold of. */
export function cart(g, c, lit, roll = 0, call = 0) {
  const [o, h, k] = lit ? ['#6e3a26', '#9a5230', '#c9622c'] : ['#2c2860', '#3b3680', '#524ca0'], W = c.w, H = c.h; g.save(); g.lineJoin = 'round';
  for (const x of [.13, W - .13]) { g.save(); g.translate(x, -.07); outlined(g, () => disc(g, 0, 0, .07), o, .016, .012, LILAC); g.rotate(roll); g.strokeStyle = k; g.lineWidth = .016; line(g, -.04, 0, .04, 0); line(g, 0, -.04, 0, .04); g.restore(); }
  outlined(g, () => { g.beginPath(); g.rect(0, -H, W, H - .13); }, o, .022, .014, LILAC); g.fillStyle = INK; for (const [a, b] of [[-H + .07, .46], [-H + .59, .5], [-H + 1.15, .5]]) { g.fillRect(.06, a, W - .12, b); }
  let n = 0; for (const [b, hh] of [[-H + .53, .4], [-H + 1.09, .42], [-H + 1.65, .42]]) for (let x = .075; x < W - .12; n++) { const w = .05 + rnd(n, 3) * .05, l = hh * (.7 + rnd(n, 7) * .28), t = rnd(n, 9) > .86 && x < W - .25 ? .12 : 0; if (x + w > W - .07) break; g.save(); g.translate(x, b); g.rotate(t); g.fillStyle = [h, k, o, h][n % 4]; g.fillRect(0, -l, w - .01, l); g.fillStyle = n % 3 ? o : INK; g.fillRect(0, -l * .8, w - .01, .022); g.fillRect(0, -l * .25, w - .01, .016); g.restore(); x += w + t * .4; }
  const y = -c.grip.dy; if (call) { g.strokeStyle = `rgba(255,205,40,${(.8 * (1 - call)).toFixed(3)})`; g.lineWidth = .022; disc(g, W + .1, y, .12 + call * .13); g.stroke(); }
  g.lineCap = 'round'; for (const [q, w] of [[CREAM, .1], [INK, .07], [RED, .036]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(W + .01, y - .15); g.lineTo(W + .07, y - .15); g.quadraticCurveTo(W + .1, y - .15, W + .1, y - .1); g.lineTo(W + .1, y + .1); g.quadraticCurveTo(W + .1, y + .15, W + .07, y + .15); g.lineTo(W + .01, y + .15); g.stroke(); }
  g.restore();
}
/** Coffin in its glass case. open 0..1 case, lid 0..1 closed, peek: the bat lies inside. Origin: left bottom of the case. */
export function coffin(g, w, h, { open = 0, lid = 1, inside = false, lit = false, glow = 0 } = {}) {
  g.save(); g.lineJoin = g.lineCap = 'round'; const cx = w * .56; g.fillStyle = lit ? '#6e3a26' : '#2c2860'; g.strokeStyle = INK; g.lineWidth = .04; g.beginPath(); g.rect(.0, -.2, w, .2); g.stroke(); g.fill(); g.strokeStyle = lit ? LAMP : OBJ2; g.lineWidth = .018; line(g, .06, -.1, w - .06, -.1);
  const box = () => poly(g, [-.26, .0, -.42, -.72, -.2, -1.06, .2, -1.06, .42, -.72, .26, .0]);
  g.save(); g.translate(cx, -.2); outlined(g, box, lid < 1 ? '#3a1130' : lit ? '#7040b0' : '#4a2f92', .026, .02, lit ? CREAM : LILAC);
  if (lid < 1) { g.save(); box(); g.clip(); g.strokeStyle = '#a22a3a'; g.lineWidth = .02; for (let i = -5; i < 6; i++) for (let j = 0; j < 9; j++) { g.strokeStyle = '#7c2038'; line(g, i * .1, -j * .13, i * .1 + .1, -j * .13 - .13); line(g, i * .1 + .1, -j * .13, i * .1, -j * .13 - .13); } g.fillStyle = CREAM; g.strokeStyle = INK; disc(g, 0, -.83, .17, .09); g.fill(); g.stroke(); g.restore(); if (inside) bat(g, 0, -.72, .42, { hang: 0, flap: -.9, blink: 1, mood: 'smirk' }); }
  if (lid > 0) { g.save(); g.translate(-(1 - lid) * .62, 0); g.rotate(-(1 - lid) * .16); outlined(g, box, lit || lid < 1 ? '#7040b0' : '#4a2f92', .026, .02, lit || lid < 1 ? CREAM : LILAC); g.save(); g.scale(.8, .84); g.translate(0, -.09); box(); g.strokeStyle = lit ? '#a878e0' : '#6a4cc0'; g.lineWidth = .022; g.stroke(); g.restore(); g.fillStyle = GOLD; at(g, 0, -.68, .5, () => batShape(g, .4)); g.fillRect(-.012, -.52, .024, .3); g.fillRect(-.07, -.45, .14, .024); g.restore(); }
  g.restore();
  const door = open * .9; g.save(); g.strokeStyle = INK; g.lineWidth = .05; g.strokeRect(.02, -h, w - .04, h - .2); g.strokeStyle = lit || glow ? '#cfe6f8' : '#7f9cc8'; g.lineWidth = .026; g.strokeRect(.02, -h, w - .04, h - .2); if (open < .02) { g.globalAlpha = .55; g.lineWidth = .02; for (const [a, l] of [[.12, .3], [.2, .16], [w - .2, .34]]) line(g, a + l * .0, -h + .12 + l, a + l * .55, -h + .12); g.globalAlpha = 1; } else { g.globalAlpha = .9; poly(g, [.02, -h, .02 - .34 * door, -h - .1 * door, .02 - .34 * door, -.2 - .1 * door, .02, -.2]); g.stroke(); }
  g.restore(); g.restore();
}

// ---------- the caretaker. Origin between the feet, looks to the right, 1.75 m with cap.
/** o: mode, walk (phase in steps), t (12 pictures a second), aim (angle of the torch arm, down positive) , torch on, alarm, blink, yawn 0..1, fist, reach 0..1, net 0..1, lit */
export function man(g, o = {}) {
  const { mode = 'walk', walk = 0, t = 0, aim = 0, torch = false, blink = 0, yawn = 0, fist = 0, reach = null, net = 0, lit = false, sees = false, scratch = 0 } = o, sit = mode === 'sit', rim = lit ? CREAM : LILAC, coat = lit ? BLUE : '#2f3d8c', coat2 = lit ? '#2b3a86' : '#232d6c', skin = '#e9a06f', T = .026, R = .018;
  g.save(); g.lineJoin = g.lineCap = 'round'; const moving = mode === 'walk' || mode === 'home', bob = sit ? .0 : moving ? abs(sin(walk * PI)) * .035 : 0, hip = sit ? -.5 : -.55 - bob;
  const tube = (p, w, c) => { for (const [q, e] of [[rim, (T + R) * 2], [INK, T * 2], [c, 0]]) { g.strokeStyle = q; g.lineWidth = w + e; g.beginPath(); g.moveTo(...p[0]); p.length > 2 ? g.quadraticCurveTo(...p[1], ...p[2]) : g.lineTo(...p[1]); g.stroke(); } };
  const shoe = (x, y, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); outlined(g, () => { g.beginPath(); g.moveTo(-.09, 0); g.lineTo(-.09, -.08); g.quadraticCurveTo(.02, -.13, .1, -.08); g.quadraticCurveTo(.19, -.07, .18, 0); g.closePath(); }, '#57301f', T * .8, R, rim); g.restore(); };
  if (net < .02 && !sit) { g.save(); g.translate(-.27, hip - .15); g.rotate(-.35); g.strokeStyle = INK; g.lineWidth = .055; line(g, 0, -.25, 0, .42); g.strokeStyle = '#b48a5a'; g.lineWidth = .026; line(g, 0, -.25, 0, .42); g.restore(); netBag(g, -.45, hip - .56, .13, -.3); } // net on his back
  const leg = (s, c) => { const f = moving ? sin(walk * PI + (s > 0 ? 0 : PI)) : s * .28, l = moving ? max(0, cos(walk * PI + (s > 0 ? 0 : PI))) * .1 : 0; if (sit) { tube([[.0, hip], [.34, hip - .02], [.36, -.08]], .15, c); shoe(.36 + s * .03, 0, 0); } else { tube([[s * .06, hip], [s * .06 + f * .15 + .03, hip * .5 - l], [f * .27, -.08 - l]], .15, c); shoe(f * .27, -l, l * 2); } };
  leg(-1, '#1d2454'); if (!sit) leg(1, '#27306c');
  const up = hip - .02; g.save(); g.translate(0, up); const breathe = 1 + sin(t * 2) * .012; g.scale(breathe, 1);
  outlined(g, () => { g.beginPath(); g.moveTo(-.25, sit ? .08 : .17); g.quadraticCurveTo(-.33, -.2, -.24, -.5); g.quadraticCurveTo(-.17, -.63, 0, -.63); g.quadraticCurveTo(.19, -.62, .25, -.46); g.quadraticCurveTo(.41, -.2, .3, sit ? .08 : .17); g.quadraticCurveTo(.03, sit ? .13 : .23, -.25, sit ? .08 : .17); g.closePath(); }, coat, T, R, rim); // round coat
  g.strokeStyle = coat2; g.lineWidth = .02; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-.23 + k * .025, -.42 + k * .05); g.quadraticCurveTo(-.27 + k * .03, -.15, -.21 + k * .03, .1); g.stroke(); } g.fillStyle = GOLD; for (const y of [-.4, -.24, -.08]) { disc(g, .21 + (y + .4) * .2, y, .018); g.fill(); } g.strokeStyle = coat2; g.strokeRect(-.03, -.18, .15, .14);
  g.restore(); if (sit) { leg(1, '#27306c'); }
  const S = [.02, up - .46], lean = sees ? .05 : 0;
  // head
  g.save(); g.translate(.04 + lean, up - .74 + (yawn ? -.02 * yawn : 0)); g.rotate((sit ? sin(t * .7) * .04 : 0) - yawn * .18 + (sees ? .08 : 0));
  outlined(g, () => { g.beginPath(); g.moveTo(-.17, .03); g.quadraticCurveTo(-.2, -.2, .02, -.21); g.quadraticCurveTo(.2, -.2, .19, -.02); g.quadraticCurveTo(.2, .19, .02, .19); g.quadraticCurveTo(-.14, .18, -.17, .03); g.closePath(); }, skin, T, R, rim);
  outlined(g, () => disc(g, -.05, .015, .04, .052), skin, .012, 0); // ear
  if (yawn > .05) { g.fillStyle = '#5a1420'; disc(g, .12, .1, .045 * yawn, .065 * yawn); g.fill(); g.stroke(); }
  g.fillStyle = '#e9e4f2'; g.strokeStyle = INK; g.lineWidth = .02; g.beginPath(); const mv = yawn * .03; g.moveTo(.05, .045 - mv); g.quadraticCurveTo(.12, .01 - mv, .2, .035 - mv); g.quadraticCurveTo(.27, .05 - mv, .25, .1); g.quadraticCurveTo(.17, .075 - mv, .13, .09); g.quadraticCurveTo(.06, .13, .0, .09); g.quadraticCurveTo(.03, .08, .05, .045 - mv); g.stroke(); g.fill();
  outlined(g, () => disc(g, .2, .0, .058, .052), '#f0805a', .013, 0); // nose
  if (blink || yawn > .4) { g.lineWidth = .02; g.beginPath(); g.arc(.105, -.05, .03, .2, PI - .2); g.stroke(); } else { g.fillStyle = '#fff'; disc(g, .105, -.055, sees ? .044 : .034, sees ? .052 : .04); g.stroke(); g.fill(); g.fillStyle = INK; disc(g, .118, -.05, .015, .019); g.fill(); }
  g.strokeStyle = '#e9e4f2'; g.lineWidth = .03; line(g, .06, -.115 - (sees ? .03 : 0), .15, -.1 - (sees ? .05 : 0));
  outlined(g, () => { g.beginPath(); g.moveTo(-.2, -.08); g.quadraticCurveTo(-.23, -.31, .0, -.32); g.quadraticCurveTo(.2, -.31, .19, -.13); g.lineTo(.3, -.1); g.quadraticCurveTo(.31, -.065, .24, -.07); g.quadraticCurveTo(0, -.13, -.2, -.08); g.closePath(); }, coat2, T, R, rim); g.fillStyle = GOLD; disc(g, .09, -.205, .03); g.fill();
  g.restore();
  // arms
  const arm = (h, e, c = coat) => { tube([S, e, h], .125, c); outlined(g, () => disc(g, h[0], h[1], .06), skin, .016, .012, rim); };
  const pull = (h, k) => [S[0] + (h[0] - S[0]) * .5 + k, S[1] + (h[1] - S[1]) * .5 + .12];
  if (net > .02) { const a = swing(net), h = [S[0] + cos(a) * .4, S[1] + sin(a) * .4]; g.save(); g.translate(h[0], h[1]); g.rotate(a + PI / 2); g.strokeStyle = INK; g.lineWidth = .065; line(g, 0, .15, 0, -.8); g.strokeStyle = '#d9a860'; g.lineWidth = .03; line(g, 0, .15, 0, -.72); g.restore(); { const q = netAt(net); netBag(g, q[0], q[1] - .2, .25); } arm(h, pull(h, .04)); }
  else if (reach) arm(reach, pull(reach, .06));
  else if (fist) { const h = [.44, up - .86 + sin(t * 30) * .04]; arm(h, [.44, up - .4]); }
  else if (scratch) { const h = [-.12, up - .98 + sin(t * 26) * .02]; arm(h, [-.32, up - .62]); }
  if (sit) { const sip = max(0, sin(t * .45) - .8) * 5, h = [.42 - sip * .13, up - .22 - sip * .36]; arm(h, pull(h, -.02)); outlined(g, () => { g.beginPath(); g.moveTo(h[0] + .0, h[1] - .12); g.lineTo(h[0] + .15, h[1] - .12); g.lineTo(h[0] + .135, h[1] + .02); g.lineTo(h[0] + .015, h[1] + .02); g.closePath(); }, CREAM, .014, 0); }
  else if (!net) { // torch
    const h = [S[0] + cos(aim) * .34, S[1] + .1 + sin(aim) * .34]; arm(h, [S[0] + .12, S[1] + .3]); g.save(); g.translate(h[0], h[1]); g.rotate(aim); outlined(g, () => poly(g, [-.07, -.04, .13, -.04, .19, -.075, .24, -.075, .24, .075, .19, .075, .13, .04, -.07, .04]), RED, .015, .014, CREAM); g.fillStyle = torch ? '#fffbe9' : '#2f2b66'; g.fillRect(.225, -.068, .03, .136); outlined(g, () => disc(g, .02, .02, .05), skin, .013, 0); g.restore(); }
  g.restore();
}
/** Bag net with a red ring, opening upwards. */
function netBag(g, x, y, r, tilt = 0) { g.save(); g.translate(x, y); g.rotate(tilt); g.lineJoin = g.lineCap = 'round'; const bag = () => { g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 1.05, r * 1.3, -r * .6, r * 2.1, r * .05, r * 2.1); g.bezierCurveTo(r * .7, r * 2.1, r * 1.05, r * 1.2, r, 0); };
  bag(); g.strokeStyle = INK; g.lineWidth = .04; g.stroke(); g.fillStyle = 'rgba(255,241,207,.2)'; g.fill(); g.strokeStyle = CREAM; g.lineWidth = .014; g.stroke(); g.save(); g.clip(); g.lineWidth = .009; g.beginPath(); for (let i = -4; i <= 4; i++) { g.moveTo(i * r * .5, -r * .2); g.lineTo(i * r * .5 + r * 1.2, r * 2.2); g.moveTo(i * r * .5, -r * .2); g.lineTo(i * r * .5 - r * 1.2, r * 2.2); } g.stroke(); g.restore();
  for (const [c, w] of [[CREAM, .075], [INK, .055], [RED, .03]]) { g.strokeStyle = c; g.lineWidth = w; disc(g, 0, 0, r, r * .32); g.stroke(); } g.restore(); }
export const netFront = g => netBag(g, 0, -.2, .25);
/** Middle of the net while it swings, local to his feet (y down). */
const swing = n => n < 1 ? -2.1 + n * 2.6 : .5 - (n - 1) * 1.25; // down, then up again to look at the catch
export const netAt = net => { const a = swing(net); return [.02 + cos(a) * 1.32, -1.03 + sin(a) * 1.32]; };
/** Where the torch leaves his hand, in metres relative to his feet (y up). */
export const torchHand = aim => [.02 + cos(aim) * .58, 1.05 - .1 - sin(aim) * .58];

// ---------- walls and furniture as tones: red = pattern or highlight, blue = body of a piece of furniture, green = ink. The shader turns them into night, lamp, moon and torch colours.
const P = '#f00', Q = '#900', O = '#00f', H1 = '#f0f', H2 = '#80f', I = '#0f0', W0 = '#000';
export function paintWalls(g, H) {
  g.lineJoin = 'round'; g.lineCap = 'butt'; const S = (c, w) => { g.strokeStyle = c; g.lineWidth = w; }, F = c => { g.fillStyle = c; };
  const body = (path, c = O, w = .035) => { path(); S(I, w * 2); g.stroke(); F(c); g.fill(); }, box = (x, y, w, h, c = O, k = .022) => body(() => { g.beginPath(); g.rect(x, -y - h, w, h); }, c, k); // x,y: left bottom, y up
  const room = (id, f) => { const r = H.rooms.find(q => q.id === id); g.save(); g.beginPath(); g.rect(r.x0, -r.y1, r.x1 - r.x0, r.y1 - r.y0); g.clip(); F(W0); g.fillRect(r.x0, -r.y1, 4, r.y1 - r.y0); g.translate(r.x0, -r.y0); f(r.y1 - r.y0); g.restore(); };
  const web = (x, y, sx, r) => { S(H2, .014); for (let k = 0; k <= 4; k++) { const a = k / 4 * PI / 2; line(g, x, y, x + sx * cos(a) * r, y + sin(a) * r); } for (const q of [.35, .6, .85]) { g.beginPath(); for (let k = 0; k <= 4; k++) { const a = k / 4 * PI / 2, X = x + sx * cos(a) * r * q, Y = y + sin(a) * r * q; k ? g.quadraticCurveTo(x + sx * cos(a - PI / 16) * r * q * .86, y + sin(a - PI / 16) * r * q * .86, X, Y) : g.moveTo(X, Y); } g.stroke(); } };
  const portrait = (x, y, w, h, kind) => { box(x - w / 2, y - h / 2, w, h, O); S(H1, .02); g.strokeRect(x - w / 2 + .03, -y - h / 2 + .03, w - .06, h - .06); F(I); g.fillRect(x - w / 2 + .07, -y - h / 2 + .07, w - .14, h - .14); g.save(); g.beginPath(); g.rect(x - w / 2 + .07, -y - h / 2 + .07, w - .14, h - .14); g.clip(); at(g, x, -y + h * .02, h * .92, () => {
    F(O); for (const s of [-1, 1]) { poly(g, [0, .22, s * .28, .5, s * .24, .02]); g.fill(); } g.beginPath(); g.moveTo(-.3, .5); g.quadraticCurveTo(0, .1, .3, .5); g.fill(); disc(g, 0, -.05, .12, .17); g.fill(); for (const s of [-1, 1]) { poly(g, [s * .02, -.18, s * .15, -.34, s * .12, -.08]); g.fill(); }
    F(I); for (const s of [-1, 1]) { disc(g, s * .05, -.07, .025, .016); g.fill(); } S(I, .02); if (kind === 1) { g.beginPath(); g.moveTo(-.09, .03); g.quadraticCurveTo(0, -.02, .09, .03); g.stroke(); } else if (kind === 2) { F(H1); disc(g, .05, -.07, .045); S(H1, .018); g.stroke(); line(g, .09, -.05, .11, .2); } else { g.beginPath(); g.moveTo(-.04, .05); g.quadraticCurveTo(0, .08, .05, .04); g.stroke(); } if (kind === 3) { F(H1); poly(g, [-.12, -.2, -.14, -.36, -.05, -.27, 0, -.4, .05, -.27, .14, -.36, .12, -.2]); g.fill(); } }); g.restore(); };
  const panel = (w, top, step) => { F(O); g.fillRect(0, -top, w, top); S(I, .025); line(g, 0, -top, w, -top); S(H1, .02); line(g, 0, -top + .035, w, -top + .035); for (let x = .08; x < w; x += step) { S(I, .02); g.strokeRect(x, -top + .1, step - .16, top - .22); S(H2, .012); g.strokeRect(x + .035, -top + .135, step - .23, top - .29); } F(I); g.fillRect(0, -.07, w, .07); };

  room('kammer', () => { // store room: brooms, boxes, jars
    for (let i = 0; i < 9; i++) { const x = i * .5 + .0; F(P); g.fillRect(x - .018, -3, .036, 3); for (let j = 0; j < 5; j++) { const cx = x + .25, cy = -(j * .75 + .3 + (i % 2) * .375); F(P); poly(g, [cx, cy - .2, cx + .1, cy, cx, cy + .2, cx - .1, cy]); g.fill(); F(W0); poly(g, [cx, cy - .125, cx + .062, cy, cx, cy + .125, cx - .062, cy]); g.fill(); F(P); poly(g, [cx, cy - .06, cx + .03, cy, cx, cy + .06, cx - .03, cy]); g.fill(); } }
    panel(4, .52, .8); web(4, -3, -1, .55);
    box(3.0, .02, .62, .42); S(H1, .016); line(g, 3.05, -.3, 3.57, -.3); line(g, 3.05, -.16, 3.57, -.16); box(3.1, .46, .44, .3, O); S(H1, .016); line(g, 3.32, -.46, 3.32, -.76); line(g, 3.1, -.6, 3.54, -.6); // boxes
    g.save(); g.translate(3.74, -.05); g.rotate(.09); S(I, .075); line(g, 0, -.35, 0, -1.75); S(H1, .035); line(g, 0, -.35, 0, -1.75); body(() => poly(g, [-.05, -.42, .05, -.42, .14, 0, -.14, 0]), O); S(H1, .014); for (const x of [-.08, -.03, .03, .08]) line(g, x * .5, -.36, x, -.03); g.restore(); // broom
    body(() => poly(g, [.16, -.4, .5, -.4, .45, -.02, .21, -.02]), O); S(H1, .02); line(g, .17, -.33, .49, -.33); S(I, .03); g.beginPath(); g.arc(.33, -.4, .16, PI, TAU); g.stroke(); // bucket
    portrait(2.98, 1.62, .46, .58, 0);
    { const f = H.shelf; for (const x of [f.x0 + .14, f.x1 - .14]) { S(I, .05); line(g, x, -f.y + .05, x, -f.y + .22); S(H1, .02); line(g, x, -f.y + .05, x, -f.y + .22); } box(f.x0, f.y - .06, f.x1 - f.x0, .06, H2, .02); body(() => poly(g, [1.2, -f.y - .02, 1.17, -f.y - .2, 1.35, -f.y - .2, 1.32, -f.y - .02]), O, .016); box(.56, f.y + .015, .12, .15, O, .016); S(H1, .012); line(g, .58, -f.y - .1, .66, -f.y - .1); } // shelf with jars
  });
  room('treppe', () => { // stairwell: damask of bats, ancestors, clock, armour
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const x = i * .8, y = -(j * .8 + (i % 2) * .4); S(P, .024); g.beginPath(); g.moveTo(x, y - .4); g.bezierCurveTo(x + .1, y - .2, x + .4, y - .2, x + .4, y); g.bezierCurveTo(x + .4, y + .2, x + .1, y + .2, x, y + .4); g.bezierCurveTo(x - .1, y + .2, x - .4, y + .2, x - .4, y); g.bezierCurveTo(x - .4, y - .2, x - .1, y - .2, x, y - .4); g.stroke(); F(P); at(g, x, y, .34, () => batShape(g, .2)); }
    panel(4, .42, 1);
    portrait(2, 4.42, .92, 1.2, 3); portrait(.86, 2.62, .56, .7, 1); portrait(3.18, 5.0, .5, .62, 2);
    { const x = 2.42; box(x - .2, .02, .4, .3); box(x - .16, .32, .32, .78); box(x - .22, 1.1, .44, .46); body(() => { g.beginPath(); g.moveTo(x - .24, -1.56); g.quadraticCurveTo(x, -1.86, x + .24, -1.56); g.closePath(); }); S(H1, .014); g.strokeRect(x - .1, -1.02, .2, .62); F(I); g.fillRect(x - .09, -1.01, .18, .6); S(H1, .02); line(g, x, -1.0, x + .03, -.62); F(H1); disc(g, x + .03, -.58, .05); g.fill(); disc(g, x, -1.33, .17); F(H1); g.fill(); S(I, .018); g.stroke(); } // grandfather clock, its hands are drawn alive
    g.save(); g.translate(1.62, 0); body(() => poly(g, [-.2, -.02, -.17, -.12, .17, -.12, .2, -.02]), O, .02); for (const s of [-1, 1]) { box(s * .08 - .055, .12, .11, .42, O, .016); body(() => disc(g, s * .19, -.98, .085), H2, .016); box(s * .22 - .04, .56, .08, .36, O, .016); } body(() => { g.beginPath(); g.moveTo(-.16, -1.02); g.lineTo(.16, -1.02); g.lineTo(.13, -.62); g.lineTo(.17, -.5); g.lineTo(-.17, -.5); g.lineTo(-.13, -.62); g.closePath(); }, O, .018); S(H1, .014); line(g, 0, -1, 0, -.55); body(() => { g.beginPath(); g.moveTo(-.1, -1.05); g.lineTo(-.11, -1.25); g.quadraticCurveTo(0, -1.42, .11, -1.25); g.lineTo(.1, -1.05); g.closePath(); }, O, .018); F(I); g.fillRect(-.075, -1.24, .15, .028); S(H1, .02); g.beginPath(); g.moveTo(0, -1.36); g.quadraticCurveTo(-.13, -1.5, -.2, -1.34); g.stroke(); g.restore(); // armour
  });
  room('kueche', () => { // kitchen: tiles, stove, pans, cupboard
    for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) { const x = i * .3, y = -j * .3; if ((i + j) % 2) { F(Q); g.fillRect(x, y - .3, .3, .3); F(P); poly(g, [x + .15, y - .23, x + .23, y - .15, x + .15, y - .07, x + .07, y - .15]); g.fill(); } S(P, .012); g.strokeRect(x, y - .3, .3, .3); } F(P); g.fillRect(0, -1.6, 4, .09); S(W0, .015); line(g, 0, -1.555, 4, -1.555);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = i * .5 + (j % 2) * .25, y = -1.82 - j * .34; F(P); disc(g, x - .035, y, .032); g.fill(); disc(g, x + .035, y + .015, .032); g.fill(); S(P, .012); line(g, x - .035, y, x + .01, y - .09, x + .035, y); }
    box(.26, .02, .74, .8); S(H1, .018); g.strokeRect(.36, -.55, .54, .4); F(I); g.fillRect(.42, -.49, .42, .28); F(H1); for (let k = 0; k < 4; k++) { disc(g, .39 + k * .16, -.69, .026); g.fill(); } box(.22, .82, .82, .06, H2, .018); // stove
    body(() => { g.beginPath(); g.moveTo(.36, -.9); g.lineTo(.36, -1.16); g.lineTo(.8, -1.16); g.lineTo(.8, -.9); g.closePath(); }, O, .02); S(H1, .016); line(g, .4, -1.1, .76, -1.1); body(() => { g.beginPath(); g.moveTo(.34, -1.17); g.quadraticCurveTo(.58, -1.3, .82, -1.17); g.closePath(); }, H2, .018); // pot
    S(I, .06); line(g, .15, -2.05, 1.5, -2.05); S(H1, .024); line(g, .15, -2.05, 1.5, -2.05); [[.32, .11], [.62, .15], [.98, .13], [1.3, .09]].forEach(([x, r]) => { S(I, .05); line(g, x, -2.05, x, -1.84); S(O, .024); line(g, x, -2.05, x, -1.84); body(() => disc(g, x, -1.8 + r, r), O, .02); S(H1, .014); g.beginPath(); g.arc(x, -1.8 + r, r * .68, 2.4, 4.4); g.stroke(); }); // pans
    box(2.86, .02, 1.04, .86); S(H1, .016); g.strokeRect(2.94, -.68, .4, .56); g.strokeRect(3.42, -.68, .4, .56); F(H1); disc(g, 3.3, -.4, .022); g.fill(); disc(g, 3.46, -.4, .022); g.fill(); box(2.8, .88, 1.16, .06, H2, .018); // cupboard
    body(() => { g.beginPath(); g.moveTo(3.5, -.95); g.lineTo(3.46, -1.16); g.quadraticCurveTo(3.62, -1.3, 3.76, -1.16); g.lineTo(3.72, -.95); g.closePath(); }, O, .018); S(I, .03); line(g, 3.76, -1.14, 3.87, -1.2); // tea pot
  });
  { const b = H.board, x0 = b[0].x - .19, x1 = b[b.length - 1].x + .19, y = b[0].y - .28; box(x0, y, x1 - x0, .56, O); S(H1, .016); g.strokeRect(x0 + .04, -y - .52, x1 - x0 - .08, .48); for (const q of b) { S(I, .05); line(g, q.x, -q.y - .2, q.x, -q.y - .13); S(H1, .022); line(g, q.x, -q.y - .2, q.x, -q.y - .13); } } // key board
  room('biblio', () => { // library: shelves, globe, ladder, leaves on the wall
    for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { const x = i * .48 + (j % 2) * .24, y = -.2 - j * .4; F(P); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y + .13); g.quadraticCurveTo(x + s * .17, y + .05, x + s * .13, y - .12); g.quadraticCurveTo(x + s * .0, y - .05, x, y + .13); g.fill(); } S(P, .016); line(g, x, y + .2, x, y - .04); }
    const shelf = (x0, x1, top) => { box(x0, .02, x1 - x0, top, O, .025); let n = x0 * 31; for (let y = .1; y < top - .2; y += .46) { F(I); g.fillRect(x0 + .06, -y - .38, x1 - x0 - .12, .38); for (let x = x0 + .075; ; n++) { const w = .05 + rnd(n, 1) * .06, l = .22 + rnd(n, 2) * .14; if (x + w > x1 - .07) break; if (rnd(n, 5) > .93) { x += .1; continue; } F([O, H2, O, H1, O][floor(rnd(n, 4) * 5)]); g.fillRect(x, -y - l, w - .012, l); F(I); g.fillRect(x, -y - l * .8, w - .012, .016); x += w; } } S(H1, .02); line(g, x0 + .02, -top + .02, x1 - .02, -top + .02); };
    shelf(.06, 1.3, 2.62); shelf(3.02, 3.94, 1.9);
    { const x = 3.42; body(() => disc(g, x, -2.24, .2), H2, .02); S(I, .014); g.beginPath(); g.moveTo(x - .19, -2.24); g.quadraticCurveTo(x, -2.32, x + .19, -2.24); g.moveTo(x - .14, -2.36); g.quadraticCurveTo(x, -2.44, x + .14, -2.36); g.moveTo(x, -2.44); g.quadraticCurveTo(x - .17, -2.24, x, -2.04); g.moveTo(x, -2.44); g.quadraticCurveTo(x + .17, -2.24, x, -2.04); g.stroke(); box(x - .1, 1.93, .2, .08, O, .016); } // globe on top
    { S(I, .06); for (const d of [0, .3]) line(g, 1.08 + d, 0, .78 + d, -2.45); S(H1, .026); for (const d of [0, .3]) line(g, 1.08 + d, 0, .78 + d, -2.45); for (let k = 1; k < 8; k++) { const y = k * .28, x = 1.08 - y * .122; S(I, .05); line(g, x, -y, x + .3, -y); S(H1, .022); line(g, x, -y, x + .3, -y); } } // ladder
  });
  room('sarg', h => { // coffin room: stone, arch, banner, candles, rope
    for (let j = 0; j < 9; j++) for (let i = -1; i < 7; i++) { const w = .74, x = i * w + (j % 2) * .37 + rnd(i, j) * .06, y = -j * .36; S(P, .022); g.beginPath(); g.rect(x + .02, y - .345, w - .05, .33); g.stroke(); if (rnd(i * 3, j) > .7) { F(Q); g.fill(); } if (rnd(i, j * 5) > .72) { S(P, .014); line(g, x + .2, y - .3, x + .28, y - .2, x + .22, y - .12); } }
    body(() => { g.beginPath(); g.moveTo(.42, 0); g.lineTo(.42, -1.72); g.quadraticCurveTo(.5, -2.5, 1.7, -2.86); g.quadraticCurveTo(2.9, -2.5, 2.98, -1.72); g.lineTo(2.98, 0); g.lineTo(2.78, 0); g.lineTo(2.78, -1.7); g.quadraticCurveTo(2.7, -2.36, 1.7, -2.64); g.quadraticCurveTo(.7, -2.36, .62, -1.7); g.lineTo(.62, 0); g.closePath(); }, O, .02); S(H1, .014); g.beginPath(); g.moveTo(.52, -.1); g.lineTo(.52, -1.72); g.quadraticCurveTo(.6, -2.43, 1.7, -2.75); g.quadraticCurveTo(2.8, -2.43, 2.88, -1.72); g.lineTo(2.88, -.1); g.stroke();
    body(() => poly(g, [3.22, -2.5, 3.78, -2.5, 3.78, -1.3, 3.5, -1.08, 3.22, -1.3]), O, .022); S(H1, .016); g.stroke(); F(H1); at(g, 3.5, -1.95, .5, () => batShape(g, .3)); // banner
    for (const x of [3.3, 3.7]) { S(I, .06); line(g, x, 0, x, -.72); S(H1, .024); line(g, x, 0, x, -.72); body(() => disc(g, x, -.74, .045), H1, .014); } S(I, .06); g.beginPath(); g.moveTo(3.3, -.68); g.quadraticCurveTo(3.5, -.42, 3.7, -.68); g.stroke(); S(H2, .03); g.stroke(); web(0, -h, 1, .7); web(4, -h, -1, .5);
  });
  // beams, partitions, outer walls; the doorways stay open because light and count pass there
  F(I); g.fillRect(-.3, -H.slab.y1, 4.36, .2); g.fillRect(7.94, -H.slab.y1, 4.36, .2); g.fillRect(-.3, 0, 12.6, .3); g.fillRect(-.3, -6.5, 12.6, .3); g.fillRect(-.3, -6.5, .3, 6.8); g.fillRect(12, -6.5, .3, 6.8);
  for (const w of H.walls) { let y = 0; for (const [a, b] of [...w.open, [6.2, 6.2]]) { if (a > y) g.fillRect(w.x - .06, -a, .12, a - y); y = b; } for (const [a, b] of w.open) { F(H1); g.fillRect(w.x - .1, -b - .05, .2, .025); F(I); g.fillRect(w.x - .1, -b - .03, .2, .03); S(I, .03); line(g, w.x, -a, w.x, -a - .06); } }
  F(H2); g.fillRect(-.06, -H.slab.y1 - .0, 4.12, .02); g.fillRect(7.94, -H.slab.y1, 4.12, .02); g.fillRect(0, -.012, 12, .02);
  // grain of the block
  for (let i = 0; i < 700; i++) { F(I); const x = rnd(i, 1) * 12, y = rnd(i, 2) * 6.2, r = .003 + rnd(i, 3) ** 6 * .011; g.beginPath(); g.ellipse(x, -y, r * 1.8, r, rnd(i, 4) * 3, 0, TAU); g.fill(); }
}

// ---------- in front of the wall and around the house: stairs, landing, roof, earth, garden. Opaque only where something is.
export const FRONT = { x0: -1.8, x1: 13.8, y0: -1.7, y1: 8 }; // metres covered
export const SKY = '#0f0e2a', EARTH = '#0c0a1a';
export function paintFront(g, H) {
  g.lineJoin = g.lineCap = 'round'; const S = (c, w) => { g.strokeStyle = c; g.lineWidth = w; }, F = c => { g.fillStyle = c; }, dbl = (f, w = .05, c = '#4a4590', k = .02) => { S(INK, w); f(); S(c, k); f(); };
  // roof with battlements, two turrets, chimney
  const T = -H.h; F(INK); g.fillRect(-.35, T - .2, 12.7, .22); g.beginPath(); g.moveTo(-.35, T - .18); for (let x = -.35; x < 12; x += .635) { g.lineTo(x, T - .42); g.lineTo(x + .34, T - .42); g.lineTo(x + .34, T - .28); g.lineTo(x + .635, T - .28); } g.lineTo(12.35, T - .18); g.closePath(); g.fill(); S(OBJ2, .02); g.stroke();
  S(OBJ, .016); for (let k = 0; k < 40; k++) { const x = -.2 + rnd(k, 8) * 12.3; line(g, x, T - .1, x + .2, T - .1); }
  for (const [x, r, h] of [[-.05, .42, .95], [12.05, .42, .95], [6, .5, .62]]) { F(INK); S(OBJ2, .02); g.beginPath(); g.rect(x - r * .8, T - h * .62, r * 1.6, h * .62); g.fill(); g.stroke(); poly(g, [x - r, T - h * .62, x, T - h - .62, x + r, T - h * .62]); g.fill(); g.stroke(); S(OBJ, .016); for (let k = 1; k < 5; k++) line(g, x - r + r * k / 5 * 1.0, T - h * .62 - (.62 + h * .38) * k / 5 + .02, x + r - r * k / 5, T - h * .62 - (.62 + h * .38) * k / 5 + .02); F('#3b3680'); g.beginPath(); g.ellipse(x, T - h * .34, .06, .11, 0, 0, TAU); g.fill(); }
  F(OBJ2); at(g, 6, T - 1.4, .5, () => { batShape(g, .3); }); S(OBJ2, .02); line(g, 6, T - 1.24, 6, T - 1.33);
  { F(INK); S(OBJ2, .02); g.beginPath(); g.rect(9.2, T - .85, .36, .5); g.fill(); g.stroke(); g.beginPath(); g.rect(9.15, T - .95, .46, .1); g.fill(); g.stroke(); }
  // outer walls
  F(INK); g.fillRect(-.3, T, .3, H.h + .3); g.fillRect(12, T, .3, H.h + .3); S(OBJ2, .02); line(g, -.3, 0, -.3, T); line(g, 12.3, 0, 12.3, T); S(OBJ, .014); for (let k = 0; k < 26; k++) { const y = -k * .24 - .1; line(g, -.24, y, -.06, y); line(g, 12.06, y, 12.24, y); }
  { const m = H.moon; F('#96bee1'); g.fillRect(-.2, -m.y1, .12, m.y1 - m.y0); S(INK, .02); for (let k = 1; k < 4; k++) line(g, -.2, -m.y0 - (m.y1 - m.y0) * k / 4, -.08, -m.y0 - (m.y1 - m.y0) * k / 4); S('#96bee1', .016); g.strokeRect(-.24, -m.y1 - .04, .2, m.y1 - m.y0 + .08); } // window for the moon
  // earth: whoever built this left things behind
  F(EARTH); g.fillRect(FRONT.x0, 0, 16, 1.7); F(INK); g.fillRect(-.35, 0, 12.7, .22); S(OBJ2, .022); line(g, FRONT.x0, 0, -.35, 0); line(g, 12.35, 0, 13.8, 0); S(OBJ, .02); line(g, -.35, .22, 12.35, .22);
  for (let k = 0; k < 130; k++) { const x = FRONT.x0 + rnd(k, 11) * 15.4, y = .32 + rnd(k, 12) * 1.3; if (rnd(k, 14) > .72) { F('#1b1840'); disc(g, x, y, .03 + rnd(k, 13) * .08, .025 + rnd(k, 15) * .045); g.fill(); } else { S('#1b1840', .016); line(g, x, y, x + .06 + rnd(k, 13) * .16, y + .01); } }
  const bone = (x, y, a, s) => at(g, x, y, s, () => { F(OBJ); for (const q of [-1, 1]) for (const r of [-1, 1]) { disc(g, q * .16, r * .04, .05); g.fill(); } g.fillRect(-.16, -.03, .32, .06); }, a);
  for (const X of [0, 4.1, 8.2]) { bone(X + .9, .62, .4, .9); bone(X + 3.3, .86, -.5, .8); at(g, X + 2.05, .72, .55, () => { F(OBJ); disc(g, 0, 0, .2, .18); g.fill(); g.fillRect(-.11, .1, .22, .14); F(EARTH); disc(g, -.075, .0, .05, .055); g.fill(); disc(g, .075, .0, .05, .055); g.fill(); for (const x of [-.05, .0, .05]) g.fillRect(x - .008, .16, .016, .08); F(OBJ); for (const s of [-1, 1]) { poly(g, [s * .05, -.15, s * .17, -.32, s * .19, -.06]); g.fill(); } }); } // even the skull has bat ears
  S(OBJ, .035); g.beginPath(); g.moveTo(5.2, .95); g.bezierCurveTo(5.35, .8, 5.45, 1.08, 5.6, .93); g.bezierCurveTo(5.68, .86, 5.76, .9, 5.8, .84); g.stroke();
  for (const [x, s] of [[-1.15, 1], [13.1, .85]]) at(g, x, 0, s, () => { S(OBJ, .1); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.06, -.7, -.05, -1.3); g.stroke(); S(OBJ, .05); for (const [a, b, c, d] of [[.03, -.7, .4, -1.2], [0, -1, -.4, -1.5], [-.04, -1.25, .15, -1.85], [.25, -1, .5, -1.05], [-.22, -1.27, -.5, -1.25], [-.04, -1.3, -.2, -1.9]]) line(g, a, b, c, d); });
  // stairs and landing: two thin lines each, nothing is hidden behind them
  const s = H.stairs, n = 14, X = k => s.x0 + (s.x1 - s.x0) * k / n, Y = k => -(s.y0 + (s.y1 - s.y0) * k / n), wood = '#5d57a6';
  dbl(() => { g.beginPath(); g.moveTo(X(0), Y(0)); for (let k = 0; k < n; k++) { g.lineTo(X(k), Y(k + 1)); g.lineTo(X(k + 1), Y(k + 1)); } g.stroke(); }, .06, wood, .024);
  dbl(() => line(g, X(0), Y(0) - .92, X(n), Y(n) - .92), .055, wood, .022); for (let k = 0; k <= n; k += 2) dbl(() => line(g, X(k), Y(k), X(k), Y(k) - .92), .03, '#3b3680', .012); dbl(() => { disc(g, X(0), -.98, .05); g.stroke(); }, .05, wood, .024);
  dbl(() => line(g, 4.06, -s.landing, 7.94, -s.landing), .09, wood, .036); dbl(() => { line(g, 4.06, -s.landing - .9, X(n) - .75, -s.landing - .9); }, .05, wood, .02); for (let x = 4.3; x < X(n) - .7; x += .55) dbl(() => line(g, x, -s.landing, x, -s.landing - .9), .03, '#3b3680', .012);
}
/** Chair and table of the caretaker. Origin: seat centre on the floor. */
export function chair(g, lit) { const c = lit ? '#6e3a26' : OBJ, r = lit ? '#c9622c' : LILAC; outlined(g, () => { g.beginPath(); g.moveTo(-.28, 0); g.lineTo(-.27, -1.02); g.lineTo(-.2, -1.02); g.lineTo(-.2, -.46); g.lineTo(.2, -.46); g.lineTo(.2, 0); g.lineTo(.13, 0); g.lineTo(.13, -.38); g.lineTo(-.2, -.38); g.lineTo(-.21, 0); g.closePath(); }, c, .018, .012, r); }
export function table(g, lit) { const c = lit ? '#6e3a26' : OBJ, r = lit ? '#c9622c' : LILAC; outlined(g, () => { g.beginPath(); g.moveTo(-.32, -.7); g.lineTo(.32, -.7); g.lineTo(.32, -.63); g.lineTo(.05, -.63); g.lineTo(.05, -.06); g.lineTo(.18, 0); g.lineTo(-.18, 0); g.lineTo(-.05, -.06); g.lineTo(-.05, -.63); g.lineTo(-.32, -.63); g.closePath(); }, c, .018, .012, r); outlined(g, () => { g.beginPath(); g.moveTo(-.02, -.73); g.quadraticCurveTo(-.05, -.93, .1, -.94); g.quadraticCurveTo(.26, -.93, .22, -.73); g.closePath(); }, lit ? '#1e826e' : '#17564f', .014, .008, r); }
