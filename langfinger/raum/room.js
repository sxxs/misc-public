// The test room, drawn by hand: wall, window, door and furniture. Room coordinates in metres: x 0..6, y = -height, floor at 0.
// Every function takes lit: false (night), true (lamp light) or 'moon'. Nothing here moves by itself, so the caller can cache it (see layers() in compose.js).
import { INK, CREAM, GOLD, RED, GREEN, LILAC, lamp as shadeLamp, outlined } from '../js/figures.js';
import { ROOM, LAMP, LOOT } from './sim.js';
const TAU = 6.2832, { sin, cos, PI, floor, abs } = Math;
const rnd = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };

/** Where the caller draws the things (y up). The watch stands on the shelf; LOOT in sim.js is only where the arm reaches to. */
export const PLACE = { uhr: [.42, 1.168], key: [LOOT.key.x, LOOT.key.y], hut: [LOOT.hut.x, LOOT.hut.y] };
/** Drawn beside her station so that she does not cover the watch. To the right, not to the left: there she would sit in the lamp light while the rules call her safe. */
export const PERCH = { shelf: [.15, .2] };
// U furniture (one step above the wall, so that it stays readable in its own shadow), C face of the portrait, W wall, P pattern, Q second pattern, N panelling, O furniture, D its hollow inside, H bright edge, M middle tone, F floor, G window glass, S stars
const COL = {
  A: { // copper engraving: the amber and blue-violet of the game so far
    night: { W: '#161437', P: '#201d4c', Q: '#1b1841', N: '#1d1a47', O: '#262258', D: '#0e0c25', H: '#4a449a', U: '#312c6b', C: '#37327a', M: '#3d3884', F: '#1b183f', G: '#24438a', S: '#a9c8f0' },
    lamp: { U: '#a9532a', C: '#c06a30', W: '#eca034', P: '#e5962f', Q: '#e59630', N: '#cf7a2b', O: '#a9532a', D: '#4a1f24', H: '#ffd27a', M: '#c96a2c', F: '#b9652a', G: '#2c4a8c', S: '#cfe2fa' },
    moon: { W: '#86afdf', P: '#6f98cf', Q: '#7ba4d7', N: '#6187c1', O: '#47659f', D: '#1c2550', H: '#d4e8fb', M: '#5b7db8', F: '#5678b2', G: '#37589f', S: '#eaf4ff' } },
  B: { // paper theatre: sea-green night, candle light in flat steps
    night: { W: '#0f1c36', P: '#152747', Q: '#12213d', N: '#15264a', O: '#1d3159', D: '#09101f', H: '#44699c', M: '#2c4877', F: '#14233f', G: '#28558c', S: '#b5dcea' },
    lamp: { W: '#f6c25c', P: '#efb04a', Q: '#f2b952', N: '#dd8345', O: '#b4503a', D: '#4c1d30', H: '#fff0bd', M: '#d06f42', F: '#c4673c', G: '#2c5a90', S: '#d8eefa' },
    moon: { W: '#9cc9da', P: '#84b5cc', Q: '#90bfd3', N: '#6f9fbd', O: '#4b7599', D: '#17304c', H: '#e2f6fa', M: '#6390b0', F: '#5f8cab', G: '#3a6fa3', S: '#f0fbff' } } };
let look = 'A';
export const setLook = l => { look = COL[l] ? l : 'A'; }, getLook = () => look;
export const tones = lit => { const c = COL[look][lit === 'moon' ? 'moon' : lit ? 'lamp' : 'night']; return { U: c.O, C: c.M, ...c }; };

const poly = (g, q) => { g.beginPath(); for (let i = 0; i < q.length; i += 2) i ? g.lineTo(q[i], q[i + 1]) : g.moveTo(q[0], q[1]); g.closePath(); };
const line = (g, c, w, ...q) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < q.length; i += 2) i ? g.lineTo(q[i], q[i + 1]) : g.moveTo(q[0], q[1]); g.stroke(); };
const disc = (g, x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); };
const body = (g, path, fill, ink = .028) => { path(); g.strokeStyle = INK; g.lineWidth = ink * 2; g.stroke(); g.fillStyle = fill; g.fill(); };
const box = (g, x, y, w, h, fill, ink) => body(g, () => { g.beginPath(); g.rect(x, -y - h, w, h); }, fill, ink); // x, y: left bottom, y up
const frame = (g, c, w, x, y, bw, h) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(x, -y - h, bw, h); };
const arch = (g, x0, x1, y0, y1, k = .5, add = 0) => { const m = (x0 + x1) / 2, s = y1 - (y1 - y0) * k * .5; if (!add) g.beginPath(); g.moveTo(x0, -y0); g.lineTo(x0, -s); g.quadraticCurveTo(x0 + .02, -s - (y1 - s) * .72, m, -y1); g.quadraticCurveTo(x1 - .02, -s - (y1 - s) * .72, x1, -s); g.lineTo(x1, -y0); g.closePath(); };
const begin = g => { g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; };

// ---------- the wall and everything that never moves
export const EDGE = { x0: -.3, x1: 6.3, y0: -.42, y1: 5.75 }; // metres covered, y up
export function back(g, lit) {
  const c = tones(lit), { w: RW, h: RH } = ROOM; begin(g); g.fillStyle = INK; g.fillRect(EDGE.x0, -EDGE.y1, EDGE.x1 - EDGE.x0, EDGE.y1 - EDGE.y0);
  g.save(); g.beginPath(); g.rect(0, -RH, RW, RH); g.clip(); g.fillStyle = c.W; g.fillRect(0, -RH, RW, RH); look === 'A' ? damask(g, c) : stripes(g, c);
  // panelling, low enough to keep the wall free for the count
  { const top = .62; g.fillStyle = c.N; g.fillRect(0, -top, RW, top); line(g, INK, .03, 0, -top, RW, -top); line(g, c.H, .022, 0, -top + .035, RW, -top + .035); const n = look === 'A' ? 8 : 6, s = RW / n;
    for (let i = 0; i < n; i++) { const x = i * s; if (look === 'A') { frame(g, INK, .018, x + .07, .15, s - .14, .34); frame(g, c.M, .014, x + .11, .19, s - .22, .26); } else { arch(g, x + .1, x + s - .1, .15, .52, .9); g.strokeStyle = INK; g.lineWidth = .02; g.stroke(); arch(g, x + .15, x + s - .15, .15, .47, .9); g.fillStyle = c.M; g.fill(); } }
    g.fillStyle = c.O; g.fillRect(0, -.1, RW, .1); line(g, INK, .022, 0, -.1, RW, -.1); }
  // moulding under the ceiling
  g.fillStyle = c.N; g.fillRect(0, -RH, RW, .17); line(g, INK, .026, 0, -RH + .17, RW, -RH + .17); line(g, c.M, .016, 0, -RH + .125, RW, -RH + .125); if (look === 'A') for (let x = .1; x < RW; x += .2) { g.fillStyle = c.M; g.fillRect(x, -RH + .03, .09, .06); }
  windowFrame(g, c); look === 'A' ? portrait(g, c, 1.76, 4.06, .69, .87) : portrait(g, c, 2.12, 3.62, .92, 1.16); doorway(g, c);
  { g.strokeStyle = c.M; g.lineWidth = .012; const X = RW, Y = -RH + .17; for (let k = 0; k <= 4; k++) { const a = k / 4 * PI / 2; line(g, c.M, .012, X, Y, X - cos(a) * .5, Y + sin(a) * .5); } for (const q of [.4, .68, .92]) { g.beginPath(); for (let k = 0; k <= 4; k++) { const a = k / 4 * PI / 2, b = a - PI / 16, r = .5 * q; k ? g.quadraticCurveTo(X - cos(b) * r * .86, Y + sin(b) * r * .86, X - cos(a) * r, Y + sin(a) * r) : g.moveTo(X - r, Y); } g.stroke(); } } // cobweb
  g.restore();
  // floor boards, seen from slightly above, with the scratches of a cabinet that has been pushed before
  g.fillStyle = c.F; g.fillRect(0, 0, RW, .34); line(g, INK, .035, 0, 0, RW, 0); line(g, c.H, .018, 0, .03, RW, .03); for (const y of [.13, .24]) line(g, INK, .014, 0, y, RW, y); for (let i = 0; i < 13; i++) { const r = i % 3; line(g, INK, .014, i * .48 + .2, [.03, .13, .24][r], i * .48 + .2, [.13, .24, .34][r]); }
  g.fillStyle = c.H; g.globalAlpha = .8; poly(g, [.98, .092, 1.3, .07, 2.1, .062, 3.1, .068, 3.42, .088, 3.05, .106, 2.2, .112, 1.4, .108]); g.fill(); g.globalAlpha = 1;
  g.fillStyle = INK; g.fillRect(EDGE.x0, .34, EDGE.x1 - EDGE.x0, .1); g.restore();
}
function damask(g, c) { // drops in a trellis: nothing on the wall may look like her or like the count
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = i * .75, y = -(.95 + j * .62 + (i % 2) * .31), h = .31, w = .375;
    g.strokeStyle = c.P; g.lineWidth = .016; g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + .08, y - h * .45, x + w, y - h * .5, x + w, y); g.bezierCurveTo(x + w, y + h * .5, x + .08, y + h * .45, x, y + h); g.stroke(); g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x - .08, y - h * .45, x - w, y - h * .5, x - w, y); g.bezierCurveTo(x - w, y + h * .5, x - .08, y + h * .45, x, y + h); g.stroke();
    g.fillStyle = c.P; g.beginPath(); g.moveTo(x, y - .1); g.quadraticCurveTo(x + .085, y + .03, x, y + .075); g.quadraticCurveTo(x - .085, y + .03, x, y - .1); g.fill(); }
}
function stripes(g, c) { // broad stripes with a small lily of leaves
  for (let i = 0; i < 9; i++) { const x = i * .75; g.fillStyle = c.Q; g.fillRect(x - .02, -6, .395, 6); for (const d of [-.02, .375]) line(g, c.P, .018, x + d, -6, x + d, 0);
    for (let j = 0; j < 8; j++) { const X = x + .1775, Y = -(1 + j * .66); g.fillStyle = c.P; for (const s of [-1, 0, 1]) { g.save(); g.translate(X, Y + .09); g.rotate(s * .75); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.055, -.1, 0, -.2); g.quadraticCurveTo(-.055, -.1, 0, 0); g.fill(); g.restore(); } } }
}

// ---------- window at the upper left: the moon comes out here before its light arrives
const WIN = { x0: .36, x1: 1.08, y0: 4.3, y1: 5.2 }, WM = (WIN.x0 + WIN.x1) / 2, pane = g => arch(g, WIN.x0, WIN.x1, WIN.y0, WIN.y1, .9);
function bars(g, c) { line(g, INK, .055, WM, -WIN.y0, WM, -WIN.y1); line(g, INK, .055, WIN.x0, -4.68, WIN.x1, -4.68); line(g, c.H, .016, WM, -WIN.y0, WM, -WIN.y1); line(g, c.H, .016, WIN.x0, -4.68, WIN.x1, -4.68); }
const rimOf = (g, c) => { pane(g); g.strokeStyle = INK; g.lineWidth = .06; g.stroke(); pane(g); g.strokeStyle = c.H; g.lineWidth = .02; g.stroke(); };
function windowFrame(g, c) {
  arch(g, WIN.x0 - .1, WIN.x1 + .1, WIN.y0 - .06, WIN.y1 + .1, .9); g.strokeStyle = INK; g.lineWidth = .055; g.stroke(); g.fillStyle = c.O; g.fill(); sky(g, c); bars(g, c); rimOf(g, c); box(g, WIN.x0 - .17, WIN.y0 - .15, WIN.x1 - WIN.x0 + .34, .09, c.O, .022); line(g, c.H, .018, WIN.x0 - .15, -WIN.y0 + .08, WIN.x1 + .15, -WIN.y0 + .08);
}
function sky(g, c) { g.save(); pane(g); g.fillStyle = c.G; g.fill(); g.clip(); g.fillStyle = c.S; for (const [x, y, r] of [[.5, 4.92, .016], [.63, 4.55, .011], [.95, 4.8, .013], [.8, 5.06, .01], [.46, 4.42, .01]]) { disc(g, x, -y, r); g.fill(); } g.fillStyle = INK; poly(g, [.3, -4.36, .44, -4.4, .5, -4.5, .56, -4.4, .8, -4.38, .94, -4.44, 1.2, -4.38, 1.2, -4.2, .3, -4.2]); g.fill(); g.restore(); }
/** Over the finished picture. k 0..1: how far the moon has come out from behind its cloud. */
export function moonPane(g, k) {
  if (k <= 0) return; begin(g); g.save(); pane(g); g.clip(); g.fillStyle = '#5f8fd0'; pane(g); g.globalAlpha = k * .75; g.fill(); g.globalAlpha = 1; const x = .89, y = -4.9; g.fillStyle = '#f4faff'; disc(g, x, y, .135); g.fill(); g.fillStyle = '#c3dcf2'; disc(g, x + .04, y - .035, .03); g.fill(); disc(g, x - .04, y + .045, .02); g.fill();
  g.fillStyle = '#2c3c80'; for (const [dx, dy, r] of [[-.12, .02, .1], [0, -.03, .13], [.13, .03, .09]]) { disc(g, x + dx - k * .42, y + dy, r, r * .62); g.fill(); } g.restore(); bars(g, tones('moon')); rimOf(g, tones('moon')); g.restore();
}

// ---------- great-aunt with ears, bun and a bow: clearly not the count
function portrait(g, c, x, y, w, h) {
  line(g, c.M, .014, x - .2, -y - h / 2, x, -y - h / 2 - .2, x + .2, -y - h / 2); disc(g, x, -y - h / 2 - .2, .028); g.fillStyle = c.H; g.fill();
  box(g, x - w / 2, y - h / 2, w, h, c.O, .03); frame(g, c.H, .024, x - w / 2 + .045, y - h / 2 + .045, w - .09, h - .09); frame(g, INK, .014, x - w / 2 + .09, y - h / 2 + .09, w - .18, h - .18);
  g.save(); g.beginPath(); g.ellipse(x, -y, w * .345, h * .375, 0, 0, TAU); g.fillStyle = c.D; g.fill(); g.strokeStyle = INK; g.lineWidth = .03; g.stroke(); g.clip(); g.translate(x, -y + w * .087); g.scale(w * 1.2, w * 1.2); const A = look === 'A', skin = A ? c.C : c.H, hair = A ? c.D : c.O, bow = A ? c.O : c.H;
  g.fillStyle = A ? c.O : c.M; poly(g, [-.34, .5, -.25, .2, -.08, .1, .08, .1, .25, .2, .34, .5]); g.fill(); for (const s of [-1, 1]) { g.fillStyle = c.C; g.beginPath(); g.moveTo(s * .04, -.17); g.quadraticCurveTo(s * .13, -.31, s * .215, -.31); g.quadraticCurveTo(s * .23, -.16, s * .14, -.05); g.fill(); g.fillStyle = c.O; g.beginPath(); g.moveTo(s * .1, -.17); g.quadraticCurveTo(s * .15, -.25, s * .19, -.26); g.quadraticCurveTo(s * .19, -.17, s * .14, -.1); g.fill(); }
  g.fillStyle = skin; disc(g, 0, -.02, .135, .15); g.fill(); g.fillStyle = hair; g.beginPath(); g.moveTo(-.145, -.02); g.quadraticCurveTo(-.13, -.19, 0, -.19); g.quadraticCurveTo(.13, -.19, .145, -.02); g.quadraticCurveTo(.08, -.1, 0, -.115); g.quadraticCurveTo(-.08, -.1, -.145, -.02); g.fill(); disc(g, 0, -.225, .07, .06); g.fill();
  g.lineWidth = .017; for (const s of [-1, 1]) { g.strokeStyle = INK; disc(g, s * .056, -.02, .042); g.stroke(); g.fillStyle = INK; disc(g, s * .056 + .012, -.013, .014); g.fill(); } line(g, INK, .014, -.016, -.022, .016, -.022); g.beginPath(); g.moveTo(-.045, .068); g.quadraticCurveTo(0, .045, .045, .068); g.stroke();
  g.fillStyle = bow; for (const s of [-1, 1]) { poly(g, [0, .165, s * .13, .11, s * .13, .22]); g.fill(); } g.fillStyle = hair; disc(g, 0, .165, .03); g.fill(); g.restore();
}

// ---------- the door at the right: locked, therefore the key. The ghost simply comes through it.
const DOOR = { x0: ROOM.door.x + .05, x1: 5.86, top: ROOM.door.h - .14 }, leaf = g => arch(g, DOOR.x0, DOOR.x1, 0, DOOR.top, .42);
const FAN = 1.72; // below: planks, above: a fan of glass that glows first
function doorway(g, c) {
  body(g, () => arch(g, DOOR.x0 - .11, DOOR.x1 + .11, 0, DOOR.top + .17, .42), c.O, .03); arch(g, DOOR.x0 - .07, DOOR.x1 + .07, 0, DOOR.top + .115, .42); g.strokeStyle = c.H; g.lineWidth = .02; g.stroke(); box(g, DOOR.x0 - .16, 0, .15, .14, c.O, .02);
  leaf(g); g.fillStyle = c.D; g.fill(); g.strokeStyle = INK; g.lineWidth = .05; g.stroke(); g.save(); leaf(g); g.clip(); g.fillStyle = c.M; g.fillRect(DOOR.x0, -FAN, .5, FAN); for (const x of [.145, .29]) line(g, INK, .016, DOOR.x0 + x, 0, DOOR.x0 + x, -FAN); line(g, INK, .05, DOOR.x0, -FAN, DOOR.x1, -FAN); line(g, c.H, .018, DOOR.x0, -FAN + .035, DOOR.x1, -FAN + .035);
  for (const y of [.38, 1.38]) { line(g, INK, .07, DOOR.x1, -y, DOOR.x0 + .1, -y); line(g, c.H, .022, DOOR.x1, -y, DOOR.x0 + .11, -y); } g.restore(); fan(g, c.H); keyhole(g, c, INK);
}
const fan = (g, col) => { const m = (DOOR.x0 + DOOR.x1) / 2; for (const a of [-.55, 0, .55]) { const x = m + sin(a) * .5, y = FAN + cos(a) * .62; g.save(); leaf(g); g.clip(); line(g, INK, .04, m, -FAN, x, -y); line(g, col, .012, m, -FAN, x, -y); g.restore(); } };
const keyhole = (g, c, hole) => { if (c) box(g, DOOR.x0 + .035, .82, .15, .27, c.H, .018); g.fillStyle = hole; disc(g, DOOR.x0 + .11, -1.0, .032); g.fill(); poly(g, [DOOR.x0 + .095, -1, DOOR.x0 + .125, -1, DOOR.x0 + .14, -.88, DOOR.x0 + .08, -.88]); g.fill(); };
/** Over the finished picture: his lantern behind the door. It climbs from the crack at the floor up into the fan, so nobody needs a sign. */
export function door(g, glow = 0) {
  if (glow <= 0) return; begin(g); const k = Math.min(1, glow), hot = '#ffe9a0';
  g.globalAlpha = Math.min(1, k * 2.2); g.fillStyle = LAMPCOL[look]; poly(g, [DOOR.x0 - .02, .025, DOOR.x1, .025, DOOR.x1 - .1 - k * .3, .3, DOOR.x0 - .15 - k * 1.05, .3]); g.fill(); g.fillStyle = hot; poly(g, [DOOR.x0, .025, DOOR.x1, .025, DOOR.x1 - .1, .15, DOOR.x0 - .05 - k * .4, .15]); g.fill();
  g.save(); leaf(g); g.clip(); g.fillStyle = hot; g.fillRect(DOOR.x0, -.045, .5, .045); const y = FAN * Math.min(1, k * 1.6); g.fillRect(DOOR.x0, -y, .03, y); g.fillRect(DOOR.x1 - .03, -y, .03, y); g.globalAlpha = Math.max(0, Math.min(1, (k - .25) * 2.5)); g.fillStyle = hot; g.fillRect(DOOR.x0, -DOOR.top, .5, DOOR.top - FAN - .02); if (k > .6) { g.fillStyle = '#fffbe6'; g.beginPath(); g.arc((DOOR.x0 + DOOR.x1) / 2, -FAN - .02, .2 * k, PI, TAU); g.fill(); } g.restore();
  if (k > .25) fan(g, INK); g.globalAlpha = 1; line(g, INK, .05, DOOR.x0, -FAN, DOOR.x1, -FAN); if (k > .3) keyhole(g, null, '#fffbe6'); g.restore();
}
const LAMPCOL = { A: '#eca034', B: '#f6c25c' };

/** Clips to the bare wall (canvas in metres, y down): the glare of a light lies behind the furniture, never on it. */
export function bare(g, cabX) {
  const t = ROOM.table, cut = f => { g.beginPath(); f(); g.rect(-9, -9, 30, 30); g.clip('evenodd'); }, C = ROOM.cab, r = (x0, y0, x1, y1) => () => g.rect(x0, -y1, x1 - x0, y1 - y0);
  g.beginPath(); g.rect(0, -ROOM.h, ROOM.w, ROOM.h - .62); g.clip(); cut(r(cabX - .53, 0, cabX + .53, C.h + .02)); if (cabX - C.A > .1) { cut(() => arch(g, .905, 1.615, 1.13, 1.985, .8, 1)); cut(r(.92, 1.01, 1.58, 1.13)); }
  cut(r(t.x0, 0, t.x1, t.y)); cut(r(3.985, t.y, 4.315, t.y + .125)); cut(r(4.965, t.y, 5.115, t.y + .115)); cut(() => { g.moveTo(5.02, -.915); g.lineTo(5.135, -1.17); g.lineTo(5.185, -1.15); g.lineTo(5.07, -.915); g.closePath(); }); // letters, inkwell, quill
  const S = ROOM.shelf; cut(r(S.x0 - .02, S.y - .09, S.x1 + .02, S.y + .02)); for (const x of [S.x0 + .1, S.x1 - .1]) cut(r(x - .05, S.y - .25, x + .05, S.y - .09)); cut(() => arch(g, DOOR.x0 - .14, DOOR.x1 + .14, 0, DOOR.top + .2, .42, 1));
}

// ---------- furniture
/** The cabinet, x = its middle. On castors: it asks to be pushed. */
export function cabinet(g, x, lit) {
  const c = tones(lit), h = ROOM.cab.h; begin(g); g.translate(x, 0);
  for (const s of [-1, 1]) for (const [k, l] of [[INK, .085], [c.H, .04]]) line(g, k, l, s * .49, -1.13, s * .585, -1.09, s * .585, -.91, s * .49, -.87); // here the count pushes
  box(g, -.475, .16, .95, h - .28, c.U, .025); // carcass
  for (const s of [-1, 1]) { const m = s * .225; g.save(); g.translate(m, 0); g.beginPath(); g.rect(-.185, -1.72, .37, 1.02); g.fillStyle = c.D; g.fill(); g.strokeStyle = INK; g.lineWidth = .03; g.stroke();
    let n = s > 0 ? 40 : 7; for (const y of [.72, 1.06, 1.4]) { for (let q = -.165; q < .13; n++) { const w = .045 + rnd(n, 1) * .045, l = .17 + rnd(n, 2) * .09; if (q + w > .17) break; if (rnd(n, 5) > .86) { q += .07; continue; } g.fillStyle = rnd(n, 4) > .7 ? c.H : c.M; g.fillRect(q, -y - l, w - .012, l); g.fillStyle = INK; g.fillRect(q, -y - l * .78, w - .012, .014); q += w; } line(g, INK, .045, -.185, -y + .012, .185, -y + .012); line(g, c.M, .016, -.18, -y + .01, .18, -y + .01); }
    line(g, c.H, .02, -.185, -1.72, .185, -1.72, .185, -.7, -.185, -.7, -.185, -1.72); frame(g, INK, .022, -.18, .26, .36, .34); frame(g, c.M, .018, -.135, .305, .27, .25); disc(g, -s * .13, -.65, .022); g.fillStyle = c.H; g.fill(); g.restore(); }
  line(g, INK, .022, 0, -.16, 0, -1.8); box(g, -.5, h - .15, 1, .15, c.U, .028); line(g, c.H, .024, -.47, -h + .028, .47, -h + .028); line(g, c.M, .016, -.47, -h + .105, .47, -h + .105); box(g, -.5, .15, 1, .07, c.U, .02);
  for (const s of [-1, 1]) { g.fillStyle = INK; disc(g, s * .36, -.085, .112); g.fill(); g.fillStyle = c.H; disc(g, s * .36, -.085, .068); g.fill(); g.fillStyle = INK; disc(g, s * .36, -.085, .022); g.fill(); }
  g.restore();
}
/** Thin legs and no cloth: whoever sits below can be seen. */
export function table(g, lit) {
  const c = tones(lit), { x0, x1, y } = ROOM.table; begin(g);
  for (const [x, s] of [[x0 + .1, 1], [x1 - .1, -1]]) { const leg = () => { g.beginPath(); g.moveTo(x - .045, -y + .1); g.lineTo(x + .045, -y + .1); g.quadraticCurveTo(x + s * .01 + .045, -.35, x - s * .05 + .022, 0); g.lineTo(x - s * .05 - .022, 0); g.quadraticCurveTo(x + s * .01 - .045, -.35, x - .045, -y + .1); g.closePath(); }; body(g, leg, c.U, .024); line(g, c.H, .014, x - .02, -y + .2, x - .02 + s * .01, -.42); }
  box(g, x0 + .06, y - .17, x1 - x0 - .12, .12, c.U, .022); frame(g, c.M, .014, (x0 + x1) / 2 - .2, y - .145, .4, .07); disc(g, (x0 + x1) / 2, -y + .11, .018); g.fillStyle = c.H; g.fill();
  box(g, x0, y - .065, x1 - x0, .065, c.U, .024); line(g, c.H, .022, x0 + .02, -y + .02, x1 - .02, -y + .02);
  // a pile of letters and an inkwell with a quill
  for (const [x, w, k] of [[4.0, .3, 0], [4.03, .27, 1], [4.0, .28, 2]]) box(g, x, y + .01 + k * .035, w, .03, k === 1 ? c.M : c.H, .012); box(g, 4.98, y + .01, .12, .09, c.D, .014); line(g, INK, .045, 5.05, -y - .1, 5.16, -y - .36); line(g, c.H, .024, 5.05, -y - .1, 5.16, -y - .36);
  g.restore();
}
/** What the cabinet hides: a small shrine in the wall. The key itself is drawn by the caller. */
export function niche(g, lit) {
  const c = tones(lit), x0 = .98, x1 = 1.52, y0 = 1.13, y1 = 1.88; begin(g); body(g, () => arch(g, x0 - .05, x1 + .07, y0 - .02, y1 + .08, .8), c.M, .026); arch(g, x0, x1, y0, y1, .8); g.fillStyle = c.D; g.fill(); g.strokeStyle = INK; g.lineWidth = .03; g.stroke();
  g.save(); arch(g, x0, x1, y0, y1, .8); g.clip(); g.fillStyle = c.U; g.fillRect(x1 - .09, -2, .1, 1); g.fillRect(x0, -y0 - .07, .6, .07); g.restore(); arch(g, x0, x1, y0, y1, .8); g.strokeStyle = c.H; g.lineWidth = .018; g.stroke(); box(g, x0 - .04, y0 - .1, x1 - x0 + .08, .08, c.U, .02); line(g, c.H, .016, x0 - .02, -y0 + .035, x1 + .02, -y0 + .035); line(g, INK, .045, 1.25, -1.72, 1.25, -1.62); line(g, c.H, .02, 1.25, -1.72, 1.25, -1.62);
  g.restore();
}
export function shelf(g, lit) {
  const c = tones(lit), { x0, x1, y } = ROOM.shelf; begin(g); for (const x of [x0 + .1, x1 - .1]) body(g, () => { g.beginPath(); g.moveTo(x - .03, -y + .05); g.lineTo(x + .03, -y + .05); g.quadraticCurveTo(x + .03, -y + .2, x - .03, -y + .24); g.closePath(); }, c.M, .018); box(g, x0, y - .07, x1 - x0, .07, c.U, .024); line(g, c.H, .022, x0 + .02, -y + .02, x1 - .02, -y + .02); g.restore();
}
/** Hook for the hat; the hat hangs with its brim at LOOT.hut. */
export function hook(g, lit) {
  const c = tones(lit); begin(g); g.translate(5.35, -4.5); body(g, () => { g.beginPath(); g.moveTo(-.1, -.13); g.lineTo(0, -.18); g.lineTo(.1, -.13); g.lineTo(.1, .07); g.lineTo(-.1, .07); g.closePath(); }, c.U, .024); line(g, c.H, .02, -.07, -.115, 0, -.163, .07, -.115);
  for (const [q, w] of [[INK, .085], [c.H, .04]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(-.05, -.03); g.lineTo(-.05, .13); g.bezierCurveTo(-.05, .27, .15, .27, .15, .11); g.stroke(); } disc(g, .15, .1, .04); g.fillStyle = INK; g.fill(); disc(g, .15, .1, .022); g.fillStyle = c.H; g.fill(); disc(g, -.05, -.03, .045); g.fillStyle = INK; g.fill(); disc(g, -.05, -.03, .026); g.fillStyle = c.H; g.fill(); g.restore();
}

// ---------- lamps, over the finished picture (they are their own light)
/** Oil lamp: foot, belly with oil, brass burner, a small globe and the chimney that comes out of it. It shines to all sides, as sim.js says. Flame at LAMP.desk. */
export function deskLamp(g, on) {
  const { x, y } = LAMP.desk, h = y - ROOM.table.y, rim = on ? CREAM : '#8f8abf', brass = on ? '#e8a92c' : '#6f6046', green = on ? GREEN : '#17564f', glass = on ? '#ffe9a8' : '#4a4589'; begin(g); g.translate(x, -y);
  outlined(g, () => { g.beginPath(); g.moveTo(-.05, 0); g.lineTo(-.045, -.3); g.quadraticCurveTo(0, -.315, .045, -.3); g.lineTo(.05, 0); g.closePath(); }, glass, .017, .016, rim); // chimney
  outlined(g, () => { g.beginPath(); g.moveTo(-.16, h); g.quadraticCurveTo(-.14, h - .055, -.04, h - .07); g.quadraticCurveTo(-.03, h - .085, -.09, h - .12); g.quadraticCurveTo(-.17, h - .19, -.075, h - .245); g.lineTo(.075, h - .245); g.quadraticCurveTo(.17, h - .19, .09, h - .12); g.quadraticCurveTo(.03, h - .085, .04, h - .07); g.quadraticCurveTo(.14, h - .055, .16, h); g.closePath(); }, green, .02, .018, rim);
  line(g, brass, .024, -.12, h - .02, .12, h - .02); if (on) line(g, '#7fd0b0', .02, -.085, h - .2, -.088, h - .165);
  outlined(g, () => disc(g, 0, .01, .15, .14), glass, .018, .016, rim); // globe
  g.save(); disc(g, 0, .01, .15, .14); g.clip(); g.fillStyle = on ? '#fffbe6' : '#3b3777'; if (on) { disc(g, 0, .02, .105); g.fill(); } else { g.beginPath(); g.rect(.05, -.2, .2, .4); g.fill(); line(g, '#6a66ab', .014, -.05, -.13, -.05, .1); line(g, '#6a66ab', .014, .05, -.13, .05, .1); } g.restore();
  outlined(g, () => { g.beginPath(); g.moveTo(-.075, .262); g.lineTo(-.1, .15); g.lineTo(.1, .15); g.lineTo(.075, .262); g.closePath(); }, brass, .016, 0); line(g, INK, .013, -.088, .205, .088, .205); line(g, INK, .05, .09, .215, .15, .215); disc(g, .155, .215, .034); g.fillStyle = INK; g.fill(); disc(g, .155, .215, .019); g.fillStyle = brass; g.fill(); // burner with its little wheel
  line(g, INK, .03, 0, .14, 0, .085); if (on) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(-.035, .085); g.quadraticCurveTo(-.06, 0, 0, -.1); g.quadraticCurveTo(.06, 0, .035, .085); g.closePath(); g.fill(); g.fillStyle = '#fff'; disc(g, 0, .05, .014, .028); g.fill(); }
  g.restore();
}
/** Ceiling lamp with its cord; the knob hangs in reach of the station 'cord'. */
export function ceilLamp(g, on, { swing = 0, pull = 0 } = {}) {
  const { x, y } = LAMP.ceil; begin(g); g.translate(x, -y); line(g, INK, .06, 0, -.6, 0, -.3); line(g, on ? CREAM : LILAC, .02, 0, -.6, 0, -.3); const k = .74 + pull * .12, X = .12 + sin(swing) * .1; line(g, INK, .04, X * .6, .05, X, k); line(g, on ? CREAM : '#a9a4cf', .016, X * .6, .05, X, k); shadeLamp(g, { on, swing }); outlined(g, () => disc(g, X, k, .062), on ? RED : '#a8342f', .018, .018, on ? CREAM : '#d5cfee'); g.restore();
}
/** For burgbild.js, which draws more rooms with the same pen. */
export const kit = { poly, line, disc, body, box, frame, arch, begin, damask, portrait };
