// Puts the room together: the night picture, and the lit picture only where sim.js lets light fall. The shadows are the same pieces (blockers) the rules use.
// All sizes in device pixels: scale = pixels per metre, (ox, oy) = where the left end of the floor line is.
import { ROOM, LAMP, MOON, lights, blockers, shines } from './sim.js';
import { back, niche, shelf, hook, table, cabinet, setLook as roomLook, getLook, tones, bare } from './room.js';
const TAU = Math.PI * 2, FAR = 14, rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, { cos, sin, atan2, hypot, abs, max, min, PI } = Math, SLOPE = Math.atan(.2);
export const setLook = l => roomLook(l);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let tmp = null, tg, mask, mg, one, og; // one: the shape of a single light, mask: of all together, tmp: its picture
const poly = (g, q) => { g.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); };

/** The two (three) pictures of the room, kept between frames. Painted again only when the cabinet or the size changes. */
export function layers({ W, H, scale, ox, oy }) {
  const make = lit => { const [st, s] = canvas(W, H), [c, g] = canvas(W, H); for (const q of [s, g]) q.setTransform(scale, 0, 0, scale, ox, oy); back(s, lit); niche(s, lit); shelf(s, lit); hook(s, lit); return { lit, st, c, g }; };
  const all = [make(false), make(true), make('moon')]; let was = null;
  return world => { if (was !== world.cab.x) { was = world.cab.x; for (const l of all) { l.g.save(); l.g.setTransform(1, 0, 0, 1, 0, 0); l.g.drawImage(l.st, 0, 0); l.g.restore(); cabinet(l.g, was, l.lit); table(l.g, l.lit); } } return { dark: all[0].c, litLayer: all[1].c, moonLayer: all[2].c }; };
}

/** Shadow of one piece: everything behind it, seen from the light. What stands on the floor also shades the floor boards. */
function shadow(l, [x0, y0, x1, y1], dir) {
  if (!y0) y0 = -1; const q = [x0, y0, x1, y1], out = { a: [x0, y0], b: [x1, y1], q }; if (dir) { q.push(x1 + dir[0] * FAR, y1 + dir[1] * FAR, x0 + dir[0] * FAR, y0 + dir[1] * FAR); return out; }
  const a = atan2(y1 - l.y, x1 - l.x), d = atan2(sin(atan2(y0 - l.y, x0 - l.x) - a), cos(atan2(y0 - l.y, x0 - l.x) - a)); for (let i = 0; i <= 8; i++) q.push(l.x + cos(a + d * i / 8) * FAR, l.y + sin(a + d * i / 8) * FAR); return out; // round at the far end: a light close to a piece throws nearly half a circle of shadow
}
const wedge = (g, x, y, a, w, r0, r1) => { g.moveTo(x + cos(a) * r0, y + sin(a) * r0); g.lineTo(x + cos(a - w) * r1, y + sin(a - w) * r1); g.lineTo(x + cos(a + w) * r1, y + sin(a + w) * r1); g.closePath(); }; // a cut line: starts as a point, grows away from the light

// The border of a round light, cut by hand: groups of cuts of uneven length with gaps between them. Fixed on the wall angle, so it never flickers.
const TEETH = []; for (let i = 0; i < 90; i++) { const grp = Math.floor((i + rnd(Math.floor(i / 9), 7) * 4) / 6), big = rnd(grp, 3); if (rnd(i, 5) < .1 || big < .22 && rnd(i, 6) < .75) continue; const q = .04 + .12 * rnd(i, 1) ** 1.4 * (.35 + .65 * big); TEETH.push([(i + rnd(i, 2) * .7) / 90 * TAU, .0035 + q * .06, q]); }

/** One light into tg: its area, minus the shadows, minus a few cut lines at the border. Metres, y up. */
function paint(g, w, l, A) {
  const isMoon = l.id === 'moon', dir = isMoon && [MOON.slope, -1], P = isMoon ? { x: -30, y: 60 } : l;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; g.save(); g.beginPath(); g.rect(0, -.34, ROOM.w, ROOM.h + .34); g.clip(); g.beginPath();
  const band = (a, b) => poly(g, [a - MOON.slope * 6, 6, b - MOON.slope * 6, 6, b + MOON.slope, -1, a + MOON.slope, -1]);
  if (isMoon) { band(l.c - MOON.half, l.c + MOON.half); band(l.c + MOON.half + .05, l.c + MOON.half + .085); band(l.c + MOON.half + .15, l.c + MOON.half + .168); } // thin lines run ahead of the stripe
  else if (l.id === 'ceil') poly(g, [l.x, l.y, l.x + 9, l.y - 1.8, l.x + 9, -1, l.x - 9, -1, l.x - 9, l.y - 1.8]); else g.arc(l.x, l.y, l.r, 0, TAU);
  g.fill(); g.restore();
  g.globalCompositeOperation = 'destination-out'; const S = blockers(w, P).map(s => shadow(P, s, dir)); g.beginPath(); for (const { q } of S) { const turn = (q[2] - q[0]) * (q[5] - q[1]) - (q[3] - q[1]) * (q[4] - q[0]); poly(g, turn < 0 ? q.reduce((r, v, i) => (i % 2 ? r : [v, q[i + 1], ...r]), []) : q); } g.fill(); /* all in one path, turning the same way: no seam of light between two of them */
  g.beginPath();
  if (isMoon) for (const [d, k] of A ? [[.07, .02], [.15, .013], [.25, .007]] : [[.09, .012]]) for (const s of [-1, 1]) { const c = l.c + s * (MOON.half - d); band(c - k, c + k); }
  else {
    for (const s of S) for (const [e, o] of [[s.a, s.b], [s.b, s.a]]) { if (!e[1] || A && e[1] <= l.y) continue; const a = atan2(e[1] - l.y, e[0] - l.x), b = atan2(o[1] - l.y, o[0] - l.x), t = sin(a - b) > 0 ? 1 : -1, r = hypot(e[0] - l.x, e[1] - l.y); for (const [d, k] of A ? [[.03, .005]] : [[.03, .004]]) { const c = a + t * d, free = R => shines(w, l, { x: l.x + cos(c) * R, y: l.y + sin(c) * R }); if (free(r + .1) && free(max(r + .1, min(r + 1.6, l.r * .98)))) wedge(g, l.x, l.y, c, k, r, FAR); } }
    if (l.id === 'ceil') { const n = A ? 9 : 3; for (const s of [0, 1]) for (let i = 0; i < n; i++) { const d = SLOPE + .014 + i * .026 + i * i * .0035, a = s ? PI + d : -d; wedge(g, l.x, l.y, a, (A ? .0095 : .005) * (1 - i / n), .5 + i * .16, 7); } }
    else if (A) for (const [a, k, q] of TEETH) wedge(g, l.x, l.y, a, k, l.r * (1 - q), l.r * 1.01);
    else for (const [r, k] of [[.955, .012], [.915, .006]]) { g.arc(l.x, l.y, l.r * r + k, 0, TAU); g.closePath(); g.arc(l.x, l.y, l.r * r - k, TAU, 0, true); g.closePath(); }
  }
  g.fill();
}
/** Flat steps of brightness, never a soft gradient. */
function steps(g, l, A, cabX) {
  if (A) { // one disc on the bare wall, its edge nicked by a few cuts
    const r = l.id === 'ceil' ? .9 : .7, n = 8; g.save(); g.globalCompositeOperation = 'source-over'; g.scale(1, -1); bare(g, cabX); g.fillStyle = 'rgba(255,214,104,.72)'; g.beginPath(); g.arc(l.x, -l.y, r, 0, TAU); g.fill(); g.fillStyle = tones(true).W; g.beginPath();
    for (let i = 0; i < n; i++) wedge(g, l.x, -l.y, l.id === 'ceil' ? .42 + i / (n - 1) * 2.3 : (i + rnd(i, 9) * .5) / n * TAU, .022, r * (.86 - rnd(i, 4) * .1), r * 1.01); g.fill(); g.restore(); return;
  }
  const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.rect(-9, -9, 30, 30); g.arc(l.x, l.y, r, 0, TAU, true); g.fill('evenodd'); }, disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(l.x, l.y, r, 0, TAU); g.fill(); }, big = l.id === 'ceil';
  g.globalCompositeOperation = 'multiply'; for (const r of big ? [2.6, 4.1] : [l.r * .5, l.r * .76]) ring(r, '#fbe3cd'); g.globalCompositeOperation = 'overlay'; disc(big ? 1.35 : 1, 'rgba(255,250,225,.45)'); g.globalCompositeOperation = 'screen'; disc(big ? 1.35 : 1, 'rgba(255,220,190,.24)');
}
/** Bright edges where a light meets furniture. */
function edges(g, w, l, col) {
  if (l.id === 'moon') return; g.strokeStyle = col; g.lineWidth = .035; g.lineCap = 'butt'; g.beginPath();
  for (const [x0, y0, x1, y1] of blockers(w, l)) { const n = 16, dx = (x1 - x0) / n, dy = (y1 - y0) / n, len = hypot(dx, dy), c = (l.x - x0) * dy - (l.y - y0) * dx > 0 ? 1 : -1, nx = c * dy / len, ny = -c * dx / len; for (let i = 0; i < n; i++) { const x = x0 + dx * i, y = y0 + dy * i; if (!shines(w, l, { x: x + dx / 2 + nx * .03, y: y + dy / 2 + ny * .03 })) continue; g.moveTo(x, y); g.lineTo(x + dx, y + dy); } }
  g.stroke();
}
/** Draws the room and returns a canvas that is opaque exactly where light falls (to cut the count out of it, or to find lit figures). */
export function compose(ctx, { W, H, scale, ox, oy, world, dark, litLayer, moonLayer = litLayer }) {
  if (!tmp || tmp.width !== W || tmp.height !== H) { [tmp, tg] = canvas(W, H); [mask, mg] = canvas(W, H); [one, og] = canvas(W, H); }
  const A = getLook() === 'A', T = g => g.setTransform(scale, 0, 0, -scale, ox, oy), L = lights(world), rank = { moon: 0, ceil: 1, desk: 2, lantern: 3 };
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(dark, 0, 0); mg.clearRect(0, 0, W, H);
  L.sort((a, b) => rank[a.id] - rank[b.id]);
  const late = L.length > 1 && L[0].id === 'moon' ? L[0] : null, put = (l, alpha, how = 'source-over') => {
    og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, W, H); T(og); paint(og, world, l, A); og.setTransform(1, 0, 0, 1, 0, 0); if (how === 'screen') { og.globalCompositeOperation = 'destination-in'; og.drawImage(mask, 0, 0); } else if (l !== late) mg.drawImage(one, 0, 0);
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'copy'; tg.drawImage(l.id === 'moon' ? moonLayer : litLayer, 0, 0); if (l.id !== 'moon') { T(tg); steps(tg, l, A, world.cab.x); tg.setTransform(1, 0, 0, 1, 0, 0); }
    tg.globalCompositeOperation = 'destination-in'; tg.drawImage(one, 0, 0); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = how; ctx.drawImage(tmp, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
  for (const l of L) put(l, 1); if (late) { put(late, .5, 'screen'); og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, W, H); T(og); paint(og, world, late, A); mg.drawImage(one, 0, 0); } // the stripe stays visible in lamp light
  T(ctx); for (const l of L) edges(ctx, world, l, tones(true).H);
  ctx.restore(); return mask;
}
