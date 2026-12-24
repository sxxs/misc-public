// The five bosses, stitched from separately moving parts. Defeat always means unravelling.
// drawBoss(g, boss, world, now, k): (0, 0) is the anchor stitch at (cat.x + boss.x, boss.y).
import { Grid, putGrid, line, text, textWidth, memo } from './sprite.js';

const R = Math.round;
const P = {
  K: '#2A1C33', W: '#FFFDF6', S: '#C9CBDD', s: '#9BA3C4',
  y: '#FFD45C', o: '#F0822E', z: '#9A4F22',
  r: '#B5332E', q: '#7E1F25', p: '#F5A3B4', n: '#EE6C88',
  g: '#2F9E6B', G: '#1C5A47', l: '#9BE06A',
  b: '#C28A4E', B: '#8E5D32', h: '#F0C9A0', H: '#D9A87A',
  j: '#35618E', J: '#22406A', i: '#BFE8F7',
  a: '#8F8C99', A: '#5A5766', m: '#C9C6D0', E: '#17131F', c: '#5CF2E0',
};
const cache = memo(300);
const made = (key, w, h, ox, oy, fn) => cache(key, () => { const G = new Grid(w, h, ox, oy); fn(G); return G.sprite(P); });

// ---------- unravelling ----------
// A loose yarn that waves from (x, y) towards dir (-1 left, 1 right).
function thread(g, x, y, dir, len, colour, now, amp = 2) {
  let px = x, py = y;
  for (let i = 1; i <= len; i++) {
    const nx = x + dir * i * 2, ny = y + Math.sin(i * 0.9 - now * 9) * Math.min(amp, i * 0.5) + i * i * 0.04;
    line(g, px, py, nx, ny, colour); px = nx; py = ny;
  }
}
// Sprite with its top `n` rows undone; a ragged edge and a thread remain.
function unravel(g, s, x, y, n, colour, now, dir = -1) {
  const from = Math.max(0, Math.min(s.h - 2, R(n)));
  putGrid(g, s, x, y, { rows: [from, s.h], mask: from ? (i, j) => j > from + 1 || (i * 5 + j * 3) % 4 > j - from : null });
  if (!from) return;
  const top = y - s.oy + from;
  let i = 0; while (i < s.w && s.rows[from][i] === '.') i++;
  let e = s.w - 1; while (e > 0 && s.rows[from][e] === '.') e--;
  thread(g, x - s.ox + (dir < 0 ? i : e), top + 1, dir, 10, colour, now, 3);
  g.fillStyle = colour;                       // loose loops along the open edge
  for (let q = i; q <= e; q++) if (s.rows[from][q] !== '.' && (q + Math.floor(now * 10)) % 3 === 0) g.fillRect(x - s.ox + q, top - 1, 1, 2);
}
// What is left in the end: a ball of yarn with eyes.
export function yarnBall(g, x, y, colour, dark, now, { roll = 0 } = {}) {
  const f = ((roll % 4) + 4) % 4;
  const s = cache(`yarn${colour}${f}`, () => {
    const G = new Grid(24, 20, 12, 20);
    G.ellipse(0, -7, 7.5, 7, 'c');
    for (const [a, o] of [[0.5 + f * 0.8, -4], [0.5 + f * 0.8, 0], [0.5 + f * 0.8, 4], [-0.7 + f * 0.8, 2]]) {
      for (let t = -8; t <= 8; t += 0.5) {
        const u = R(Math.cos(a) * t - Math.sin(a) * o - 0.5), v = R(-7 + Math.sin(a) * t + Math.cos(a) * o - 0.5);
        if (G.get(u, v) === 'c') G.set(u, v, 'd');
      }
    }
    G.outline('K');
    return G.sprite({ c: colour, d: dark, K: P.K });
  });
  putGrid(g, s, x, y);
  const blink = (now % 2.8) < 0.14;
  for (const ex of [-5, 2]) {
    g.fillStyle = P.W; g.fillRect(x + ex, y - 11, 3, blink ? 1 : 4);
    g.fillStyle = P.E; g.fillRect(x + ex, y - (blink ? 11 : 10), 2, blink ? 1 : 2);
  }
  g.fillStyle = P.E; g.fillRect(x - 2, y - 5, 4, 1);
  thread(g, x + 7, y - 2, 1, 9, colour, now * 0.4, 2);
}
const sparkle = (g, x, y, c = P.y) => { g.fillStyle = c; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); };

// ---------- Detlef, the snowman ----------
const SEG = [[0, 13.5], [1, 10.5], [2, 9]];       // radii: belly, chest, head
function snowSegment(kind, r) {
  return made(`seg${kind}`, 34, 34, 17, 32, (G) => {
    G.ellipse(0, -r, r, r, 'W');
    G.ellipse(r * 0.2, -r * 0.8, r * 0.7, r * 0.66, 'S'); G.ellipse(-r * 0.1, -r * 1.12, r * 0.74, r * 0.72, 'W');
    if (kind === 1) for (let i = 0; i < 3; i++) G.stamp(['EE', 'EE'], -7, -15 + i * 5);
    if (kind === 0) for (let i = 0; i < 2; i++) G.stamp(['EE', 'EE'], -8, -18 + i * 6);
    G.outline('K');
  });
}
function detlefHead(face, mad) {
  return made(`head${face}${mad}`, 40, 40, 22, 32, (G) => {
    G.ellipse(0, -9, 9.5, 9, 'W'); G.ellipse(2.5, -7, 6, 5, 'S'); G.ellipse(-1, -10, 6.5, 6, 'W');
    // bucket
    G.poly([[-8, -17], [8, -18], [6, -27], [-5, -27]], 'a');
    G.rect(-9, -18, 19, 2, 'm'); G.rect(-5, -27, 11, 1, 'm'); G.rect(2, -26, 3, 8, 'A');
    G.set(-10, -16, 'm'); G.set(-11, -15, 'm'); G.set(10, -17, 'm');
    // eyes and brows
    if (face === 'x') for (const x of [-7, 1]) G.stamp(['E.E', '.E.', 'E.E'], x, -13);
    else if (face === 'shut') { G.rect(-7, -12, 3, 1, 'E'); G.rect(1, -12, 3, 1, 'E'); }
    else for (const x of [-7, 1]) { G.rect(x, -13, 3, 3, 'E'); G.set(x, -13, 'W'); }
    G.stamp(['EEE..', '..EEE'], -9, -16 + (mad > 1 ? 1 : 0)); G.stamp(['..EEE', 'EEE..'], 1, -16 + (mad > 1 ? 1 : 0));
    // carrot towards the cat
    G.poly([[-3, -10], [-16 - mad, -7.5], [-3, -6]], 'o'); G.set(-6, -9, 'z'); G.set(-10, -8, 'z');
    // mouth of coal
    if (face === 'open' || face === 'x') { G.ellipse(-2, -4, 3.5, 2.2, 'E'); G.rect(-3, -4, 2, 1, 'n'); }
    else for (const [x, y] of [[-7, -5], [-5, -4], [-3, -3], [-1, -3], [1, -4]]) G.rect(x, y, 2, 1, 'E');
    if (mad > 1) { G.rect(-9, -9, 2, 1, 'n'); G.rect(4, -9, 2, 1, 'n'); }
    G.outline('K');
  });
}
function stickArm(g, x0, y0, x1, y1, side) {
  for (const [dx, dy, c] of [[0, 1, P.K], [0, -1, P.K], [0, 0, P.z]]) line(g, x0 + dx, y0 + dy, x1 + dx, y1 + dy, c);
  line(g, x1, y1, x1 + side * 3, y1 - 3, P.z); line(g, x1, y1, x1 + side * 4, y1 + 1, P.z); line(g, x1, y1, x1 + side, y1 - 4, P.z);
}
function detlef(g, b, world, now) {
  if (b.state === 'done') return yarnBall(g, 0, 0, P.W, P.s, now);
  const segs = Math.max(1, b.hp);
  const list = segs === 3 ? SEG : segs === 2 ? SEG.slice(1) : SEG.slice(2);
  const hurt = b.state === 'hurt' || b.state === 'end';
  const shake = b.state === 'hurt' && b.t < 0.5 ? (Math.floor(now * 30) % 2 ? 1 : -1) : 0;
  const bob = R(Math.sin(now * 4) * (b.state === 'idle' ? 0.8 : 0));
  const mad = 3 - segs;
  const face = b.state === 'hurt' ? 'x' : b.state === 'aim' || b.state === 'roll' || b.state === 'end' ? 'open' : (now % 3.3) < 0.12 ? 'shut' : 'eyes';
  const total = list.reduce((s, [, r]) => s + r * 1.7, 0) + 14;
  const built = b.state === 'intro' ? Math.min(1, b.t / 1.5) : 1;       // mittens pat him together
  const limit = -total * built;
  let y = 0;
  const place = [];
  for (const [kind, r] of list) { place.push([kind, r, y]); y -= R(r * (kind === 2 ? 2 : 1.65)); }
  // unravelling: the segment just lost comes undone
  if (b.state === 'hurt' && b.hp > 0 && b.t < 0.8) {
    const lost = SEG[3 - segs - 1] || SEG[0];
    const s = snowSegment(lost[0], lost[1]);
    unravel(g, s, 16, 0, s.h - 2 - lost[1] * 2 * (1 - b.t / 0.8), P.W, now, 1);
  }
  for (const [kind, r, sy] of place) {
    if (sy < limit) continue;
    const dx = shake * (kind + 1 > 1 ? 1 : 0), dy = kind ? bob : 0;
    if (kind === 2) {
      const s = detlefHead(face, mad);
      if (b.state === 'end') unravel(g, s, dx, sy + dy + 1, s.h * 0.45 * Math.min(1, b.t / 2.4), P.W, now);
      else putGrid(g, s, dx, sy + dy + (list.length > 1 ? -1 : 1));
    } else putGrid(g, snowSegment(kind, r), dx, sy + dy);
  }
  // scarf and arms on whatever is under the head
  const neck = place[place.length - 1][2];
  if (built >= 1 && b.state !== 'end') {
    g.fillStyle = P.K; g.fillRect(-9, neck - 2 + bob, 18, 5);
    const tail = list.length > 1;
    g.fillStyle = P.g; g.fillRect(-8, neck - 1 + bob, 16, 3); if (tail) g.fillRect(4, neck + 2 + bob, 4, 9);
    g.fillStyle = P.G; for (let x = -7; x < 8; x += 3) g.fillRect(x, neck - 1 + bob, 1, 3);
    if (tail) { g.fillStyle = P.y; g.fillRect(4, neck + 8 + bob, 4, 1); for (let x = 4; x < 8; x++) g.fillRect(x, neck + 11 + bob, 1, x % 2 + 1); }
    if (list.length > 1) {
      const ay = neck + 8;
      if (b.state === 'aim') { stickArm(g, -9, ay, -17, ay - 14, -1); stickArm(g, 9, ay, 17, ay - 14, 1); if (Math.floor(now * 10) % 2) sparkle(g, -19, ay - 20, P.W); }
      else if (b.state === 'roll') { stickArm(g, -9, ay, -21, ay + 6, -1); stickArm(g, 9, ay, 19, ay - 8, 1); }
      else if (hurt) { const f = Math.floor(now * 12) % 2 ? 6 : -6; stickArm(g, -9, ay, -18, ay + f, -1); stickArm(g, 9, ay, 18, ay - f, 1); }
      else { stickArm(g, -9, ay, -18, ay - 4 + bob, -1); stickArm(g, 9, ay, 18, ay + 3, 1); }
    }
  }
  if (b.state === 'intro' && b.t < 1.5) {
    for (const side of [-1, 1]) {
      const x = side * (16 + Math.abs(R(Math.sin(now * 12 + side) * 3))), my = R(Math.max(limit + 6, -40));
      g.fillStyle = P.K; g.fillRect(x - 3, my - 3, 7, 7);
      g.fillStyle = side < 0 ? P.r : P.j; g.fillRect(x - 2, my - 2, 5, 5); g.fillRect(x - side * 3, my - 1, 1, 2);
      g.fillStyle = P.W; g.fillRect(x + side * 3 - (side > 0 ? 0 : 1), my - 2, 2, 5);
    }
  }
}

// ---------- the Christmas goose (flies towards the cat, facing left) ----------
function goose(wing, neck, beak, face, tail) {
  return made(`goose${wing}${neck}${beak}${face}${tail}`, 70, 54, 36, 42, (G) => {
    // feet and tail
    for (const x of [-1, 7]) { G.rect(x, -3, 1, 2, 'o'); G.rect(x - 2, -1, 4, 1, 'o'); }
    const tl = [[10, -13], [15 + tail * 3, -17 - tail], [10 + tail * 3, -9]];
    G.poly(tl, 'W');
    // far wing
    const W = wing === 0 ? [[-2, -15], [6, -31], [13, -30], [8, -14]] : wing === 1 ? [[-2, -14], [16, -22], [18, -17], [8, -10]] : [[-2, -10], [12, -1], [7, 2], [-4, -6]];
    G.poly(W.map(([x, y]) => [x + 4, y - 1]), 'S');
    // body in a stolen Christmas jumper
    G.ellipse(1, -10, 12.5, 8, 'W');
    for (let y = -18; y < -1; y++) for (let x = -7; x < 9; x++) {
      if (G.get(x, y) !== 'W') continue;
      const band = y >= -12 && y <= -9;
      let c = band ? ((x + y) & 3) === 0 || ((x - y) & 3) === 0 ? 'W' : 'g' : 'r';
      if (y === -13 || y === -8) c = 'W';
      if (x === -7 || x === 8) c = x & 1 ? 'G' : 'g';
      G.set(x, y, c);
    }
    // neck and head
    const hx = [[-18, -23], [-25, -13], [-22, -8]][neck];
    G.curve([-8, -12], neck === 0 ? [-18, -10] : [-17, -16], hx, 3.4, 2.6, 'W', { rim: ['W', 'S'] });
    const [x, y] = hx;
    G.ellipse(x - 1, y - 1, 5, 4.5, 'W');
    // beak
    G.poly([[x - 5, y - 2], [x - 12, y - 1 - beak], [x - 11, y + 1 - beak], [x - 4, y + 1]], 'o');
    if (beak) { G.poly([[x - 5, y + 1], [x - 11, y + 3], [x - 4, y + 3]], 'o'); G.rect(x - 8, y + 1, 4, 1, 'q'); }
    if (face === 'x') G.stamp(['E.E', '.E.', 'E.E'], x - 3, y - 4);
    else { G.rect(x - 3, y - 3, 2, 2, 'E'); G.set(x - 3, y - 3, 'W'); G.stamp(['EE.', '..E'], x - 4, y - 5); }
    // near wing
    G.poly(W, 'W', { rim: ['W', 'S'] });
    G.poly(W, 'W', { rim: ['r', 'q'] });
    const tip = W[1];
    for (let i = 1; i <= 3; i++) G.set(R(tip[0] + (W[2][0] - tip[0]) * i / 3) - 1, R(tip[1] + (W[2][1] - tip[1]) * i / 3) + 1, 'S');
    G.outline('K');
  });
}
function sign(g, x, y) {
  const w = textWidth('ESST MEHR') + 6;
  g.fillStyle = P.K; g.fillRect(x - (w >> 1) - 1, y - 16, w + 2, 17);
  g.fillStyle = P.h; g.fillRect(x - (w >> 1), y - 15, w, 15);
  text(g, 'ESST MEHR', x, y - 9, P.E); text(g, 'KARPFEN!', x, y - 2, P.q);
}
function feathers(g, x, y, t, now) {
  g.fillStyle = P.W;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.3, d = 6 + t * (14 + (i % 3) * 7);
    const fx = R(x + Math.cos(a) * d + Math.sin(now * 5 + i) * 2), fy = R(y + Math.sin(a) * d * 0.6 + t * t * 18);
    g.fillRect(fx, fy, 2, 1); g.fillRect(fx + 2, fy + 1, 1, 1);
  }
}
function gans(g, b, world, now, unit) {
  const flap = [0, 1, 2, 1][Math.floor(now * (b.state === 'aim' ? 12 : 7)) % 4];
  const ground = R(-b.y / unit);                 // the ground line below her
  if (b.state === 'done') { sign(g, -10, ground); return; }
  let wing = flap, neck = 0, beak = 0, face = 'e', dx = 0, dy = R(Math.sin(now * 7) * 1.2);
  if (b.state === 'aim') { neck = 1; beak = Math.floor(now * 8) % 2; }
  else if (b.state === 'swoop') { neck = 2; wing = 0; dy = 0; }
  else if (b.state === 'drop') beak = b.t < 0.4 ? 1 : 0;
  else if (b.state === 'hurt') { face = 'x'; beak = 1; dx = Math.floor(now * 30) % 2; wing = Math.floor(now * 20) % 3; }
  else if (b.state === 'intro') { neck = 0; beak = Math.floor(now * 6) % 2; }
  const s = goose(wing, neck, beak, face, Math.max(0, b.hp - 1));
  if (b.state === 'end') {
    const t = b.t;
    sign(g, -10, Math.min(ground, R(-6 + t * t * 60)));
    unravel(g, s, R(t * 6), R(-t * t * 7), s.h * 0.55 * Math.min(1, t / 2.4), P.W, now, 1);
    feathers(g, 0, -12, Math.min(2, t), now);
    return;
  }
  putGrid(g, s, dx, dy);
  if (b.state === 'intro') sign(g, 1, dy + 14);
  if (b.state === 'aim') { text(g, 'HONK!', -34, dy - 22, P.K); text(g, 'HONK!', -35, dy - 23, P.y); }
  if (b.state === 'hurt') feathers(g, 0, -12, b.t, now);
  if (b.hp < 3) thread(g, 14, -12 + dy, 1, 7 + (3 - b.hp) * 4, P.W, now);
  if (b.misses >= 2 && Math.floor(now * 4) % 2) sparkle(g, 2, -24 + dy);      // help: her back shines
}

// ---------- the nutcracker, about 80 stitches tall ----------
function nutBody() {
  return made('nutbody', 56, 56, 28, 54, (G) => {
    // boots and legs
    for (const x of [-10, 2]) { G.rect(x, -16, 8, 9, 'W'); G.rect(x + 6, -16, 2, 9, 'S'); G.rect(x - 1, -8, 10, 8, 'E'); G.rect(x - 3, -3, 4, 3, 'E'); G.rect(x, -8, 9, 2, 'A'); }
    // coat
    G.poly([[-12, -42], [12, -42], [13, -15], [-13, -15]], 'r');
    G.rect(8, -40, 5, 25, 'q');
    G.rect(-13, -16, 26, 2, 'y'); G.rect(-13, -24, 26, 4, 'E'); G.rect(-3, -25, 6, 6, 'y'); G.rect(-1, -23, 2, 2, 'E');
    for (let y = -40; y < -26; y += 5) { G.rect(-7, y, 14, 1, 'y'); G.rect(-8, y - 1, 2, 3, 'y'); G.rect(6, y - 1, 2, 3, 'y'); G.rect(-1, y, 2, 2, 'W'); }
    // shoulders
    for (const x of [-16, 9]) { G.rect(x, -43, 8, 4, 'y'); for (let i = 0; i < 8; i += 2) G.rect(x + i, -39, 1, 3, 'y'); }
    G.outline('K');
  });
}
function nutHead(teeth, face) {
  return made(`nuthead${teeth}${face}`, 48, 52, 24, 44, (G) => {
    // hair and face
    G.rect(-14, -22, 5, 20, 'W'); G.rect(9, -22, 5, 20, 'W'); for (let y = -20; y < -3; y += 3) { G.rect(-14, y, 2, 1, 'S'); G.rect(12, y, 2, 1, 'S'); }
    G.rect(-11, -23, 22, 16, 'h'); G.rect(7, -23, 4, 16, 'H');
    // tall hat
    G.rect(-10, -40, 20, 17, 'E'); G.rect(6, -40, 4, 17, 'K');
    G.rect(-11, -27, 22, 4, 'r'); G.rect(-11, -26, 22, 1, 'y'); G.rect(-13, -23, 26, 2, 'E');
    G.stamp(['...yy...', '.yyyyyy.', 'yyyrryyy', '.yyyyyy.', '...yy...'], -4, -36);
    G.ellipse(0, -42, 3.5, 3, 'y');
    // eyes and brows
    for (const x of [-8, 2]) {
      if (face === 'x') G.stamp(['E...E', '.E.E.', '..E..', '.E.E.', 'E...E'], x, -19);
      else if (face === 'shut') { G.rect(x, -17, 6, 1, 'E'); }
      else { G.rect(x, -19, 6, 5, 'W'); G.rect(x + 1, -18, 3, 3, 'j'); G.rect(x + 1, -18, 2, 2, 'E'); G.set(x + 1, -18, 'W'); }
    }
    G.stamp(['EEE....', 'EEEEEE.', '...EEEE'], -10, -23); G.stamp(['....EEE', '.EEEEEE', 'EEEE...'], 2, -23);
    // nose, cheeks, moustache
    G.rect(-2, -16, 4, 7, 'H'); G.rect(-3, -11, 6, 3, 'n'); G.rect(-10, -13, 3, 3, 'n'); G.rect(7, -13, 3, 3, 'n');
    G.curve([0, -8], [-8, -12], [-15, -5], 2.6, 1, 'W'); G.curve([0, -8], [8, -12], [15, -5], 2.6, 1, 'W');
    // upper teeth: three big ones, gaps where he lost them
    G.rect(-9, -6, 18, 3, 'E');
    [-8, -2, 4].forEach((x, i) => { if (i < teeth) { G.rect(x, -6, 5, 3, 'W'); G.rect(x + 4, -6, 1, 3, 'S'); } });
    G.outline('K');
  });
}
function nutJaw() {
  return made('nutjaw', 36, 24, 18, 4, (G) => {
    G.rect(-10, 0, 20, 7, 'h'); G.rect(6, 0, 4, 7, 'H');
    G.rect(-9, 0, 18, 1, 'r');
    G.poly([[-10, 4], [10, 4], [8, 12], [3, 11], [0, 16], [-3, 11], [-8, 12]], 'W');
    for (const x of [-6, -2, 2, 6]) G.rect(x, 8, 1, 3, 'S');
    G.outline('K');
  });
}
function nuss(g, b, world, now) {
  if (b.state === 'done') return yarnBall(g, 0, 0, P.r, P.q, now);
  const shake = b.state === 'hurt' && b.t < 0.4 ? (Math.floor(now * 30) % 2 ? 2 : -2) : 0;
  const intro = b.state === 'intro' ? Math.max(0, 1 - b.t / 1.2) : 0;
  const open = b.state === 'intro' ? (Math.floor(b.t * 3) % 2) * 0.5 : b.state === 'end' ? 0.8 : Math.max(0, Math.min(1, b.open || 0));
  const drop = R(open * 9);
  const stomp = b.state === 'stamp' && b.t < 0.15 ? 2 : 0;
  const lift = b.state === 'aim' ? R(Math.min(1, b.t / 0.4) * 8) : 0;
  const teeth = Math.max(0, Math.min(3, b.hp));
  const face = b.state === 'hurt' ? 'x' : b.state === 'aim' ? 'shut' : (now % 4) < 0.12 ? 'shut' : 'e';
  const y0 = R(intro * 70) + stomp;
  const head = nutHead(teeth, face), body = nutBody();
  const undone = b.state === 'end' ? Math.min(1, b.t / 2.4) * 80 : (3 - b.hp) * 4;
  const headTop = y0 - 42;                       // where the head sits on the shoulders
  // arm with sceptre behind the coat on the far side
  const armUp = b.state === 'aim' || b.state === 'stamp';
  if (b.state !== 'end') {
    const hx = shake - 19, hy = y0 - (armUp ? 52 : 26);
    for (const [c, d] of [[P.K, 3], [P.q, 1]]) for (let i = -d; i <= d; i++) line(g, -12 + shake, y0 - 38 + i, hx, hy + i, c);
    g.fillStyle = P.K; g.fillRect(hx - 3, hy - 3, 7, 7); g.fillStyle = P.h; g.fillRect(hx - 2, hy - 2, 5, 5);
    g.fillStyle = P.z; g.fillRect(hx - 1, hy - 14, 2, 26); g.fillStyle = P.y; g.fillRect(hx - 3, hy - 19, 6, 6); g.fillRect(hx - 2, hy - 21, 4, 2);
  }
  unravel(g, body, shake, y0, Math.max(0, undone - 46), P.r, now);
  if (lift) {                                     // one boot comes up before the stamp
    g.fillStyle = P.K; g.fillRect(-15, y0 - lift - 9, 13, 10); g.fillStyle = P.E; g.fillRect(-14, y0 - lift - 8, 11, 8); g.fillStyle = P.A; g.fillRect(-14, y0 - lift - 8, 11, 2);
  }
  if (undone < 40) {
    // mouth cavity, glowing while open
    g.fillStyle = P.K; g.fillRect(-10 + shake, headTop - 4, 20, drop + 5);
    if (open > 0.3 && b.state !== 'end') {
      const h = Math.max(1, drop - 1), pulse = Math.floor(now * 8) % 2;
      g.fillStyle = P.q; g.fillRect(-8 + shake, headTop - 2, 16, h);
      g.fillStyle = pulse ? P.o : P.y; g.fillRect(-6 + shake + pulse, headTop - 1, 12 - 2 * pulse, Math.max(1, h - 2));
      g.fillStyle = P.W; g.fillRect(-2 + shake, headTop, 4, Math.max(1, h - 4));
      sparkle(g, -15, headTop - 2 + drop); sparkle(g, 15, headTop + (Math.floor(now * 6) % 3), P.W);
    }
    unravel(g, head, shake, headTop, undone, P.E, now);
    putGrid(g, nutJaw(), shake, headTop - 3 + drop);
    if (drop > 3) { g.fillStyle = P.W; for (let x = -7; x < 7; x += 5) g.fillRect(x + shake, headTop - 4 + drop, 4, 2); }
  } else {
    unravel(g, head, shake, headTop, Math.min(head.h - 12, undone), P.h, now);
  }
  if (b.state === 'hurt' && b.t < 0.6) {          // a tooth flies out
    const t = b.t, x = R(-6 - t * 50), y = R(headTop - 4 - t * 40 + t * t * 110);
    g.fillStyle = P.K; g.fillRect(x - 1, y - 1, 6, 6); g.fillStyle = P.W; g.fillRect(x, y, 4, 4);
  }
  if (b.state !== 'end' && b.hp < 3) thread(g, 14 + shake, y0 - 30, 1, 6 + (3 - b.hp) * 4, P.r, now);
}

// ---------- Saugi, the robot vacuum (follows from the left, facing the cat) ----------
function saugiBody(eyes, angry) {
  return made(`saugi${eyes}${angry}`, 52, 30, 26, 26, (G) => {
    // dome and disc; the top is 20 stitches up, where she rides
    G.ellipse(-1, -11, 13, 9, 'm'); G.ellipse(-4, -13, 8, 5, 'W');
    G.rect(-20, -11, 40, 8, 'a'); G.rect(-19, -12, 38, 1, 'W'); G.rect(-20, -5, 40, 3, 'A');
    G.set(-20, -11, '.'); G.set(19, -11, '.');
    G.rect(-6, -20, 9, 2, 'A'); G.rect(-3, -21, 3, 1, 'c');
    // bumper at the front
    G.rect(17, -10, 4, 7, 'E'); G.rect(20, -9, 1, 5, 'A');
    // face screen with LED eyes
    G.rect(-3, -16, 18, 9, 'E');
    const c = angry ? 'o' : 'c';
    for (const [x, m] of [[0, 0], [8, 1]]) {
      if (eyes === 'x') G.stamp(['y...y', '.y.y.', '..y..', '.y.y.', 'y...y'], x, -14);
      else if (eyes === 'happy') G.stamp([`.${c}${c}${c}.`, `${c}...${c}`], x, -13);
      else if (eyes === 'shut') G.rect(x, -12, 5, 1, c);
      else {
        G.stamp([`${c}${c}${c}${c}${c}`, `${c}${c}${c}W${c}`, `${c}${c}${c}${c}${c}`, `.${c}${c}${c}.`], x, -14);
        if (angry) { if (m) { G.rect(x + 3, -14, 2, 1, 'E'); G.rect(x, -15, 2, 1, c); } else { G.rect(x, -14, 2, 1, 'E'); G.rect(x + 3, -15, 2, 1, c); } }
      }
    }
    // wheels
    for (const x of [-14, 7]) { G.rect(x, -3, 7, 3, 'E'); G.rect(x + 2, -2, 3, 1, 'a'); }
    G.outline('K');
  });
}
function tinselTuft(g, x, y, n, now) {
  for (let i = 0; i < n * 5; i++) {
    g.fillStyle = [P.y, P.W, P.o][i % 3];
    const fx = x + (i % 5), len = 3 + ((i * 7) % 5);
    for (let j = 0; j < len; j++) g.fillRect(R(fx + Math.sin(now * 8 + i + j) * 0.8 + j * 0.5), y + j + (i % 2), 1, 1);
  }
}
function saugi(g, b, world, now, unit) {
  const choke = b.state === 'choke';
  const gap = b.gap ?? 170;
  const angry = !choke && gap < 110 && b.state !== 'lap' ? 1 : 0;
  const eyes = choke ? 'x' : b.state === 'lap' || b.state === 'done' ? 'happy' : (now % 3.1) < 0.12 ? 'shut' : 'e';
  const shake = choke ? (Math.floor(now * 30) % 2 ? 2 : -2) : 0;
  const rumble = Math.floor(now * 18) % 2;
  const intro = b.state === 'intro';
  // suction: streaks and crumbs streaming from the cat into the mouth
  if (b.state === 'fight') {
    const reach = Math.max(10, R(gap / unit) - 8);
    for (let i = 0; i < 9; i++) {
      const t = 1 - ((now * 2.2 + i * 0.37) % 1);
      const x = 21 + R(t * reach), y = -5 + R((((i * 5) % 11) - 5) * (0.3 + t * 1.6)) - R(t * 3);
      if (y > -1) continue;
      g.fillStyle = angry ? P.y : P.W; g.fillRect(x, y, 2 + R(t * 4), 1);
      if (i % 3 === 0) { g.fillStyle = P.g; g.fillRect(x - 2, y - 2, 1, 1); }
    }
  }
  // side brush spinning in front
  const a = now * (choke ? 2 : 18);
  for (let i = 0; i < 4; i++) {
    const x = 18 + R(Math.cos(a + i * 1.57) * 6), y = -2 + R(Math.sin(a + i * 1.57) * 1.5);
    line(g, 18, -3, x, y, P.K); g.fillStyle = P.W; g.fillRect(x, y, 2, 1);
  }
  const s = saugiBody(eyes, angry);
  const lost = 3 - b.hp;
  if (lost > 0 && b.state !== 'lap') thread(g, -20 + shake, -6, -1, 5 + lost * 5, P.m, now);
  putGrid(g, s, shake, -rumble * (b.state === 'lap' ? 0 : 1) * (choke ? 0 : 1), { mask: lost && b.state !== 'lap' ? (i, j) => !(i < 14 && (i + j * 3 + lost * 2) % (13 - lost * 3) === 0 && j < 20 - (i % 3)) : null });
  tinselTuft(g, 19 + shake, -6, Math.min(3, b.load || 0), now);
  if (choke) {
    g.fillStyle = P.S;
    for (let i = 0; i < 4; i++) { const t = (now * 1.4 + i / 4) % 1, x = R(-10 + i * 6 + Math.sin(i + now) * 3), y = R(-22 - t * 16), r = 2 + R(t * 2); g.fillRect(x - r, y, r * 2, r); g.fillRect(x - r + 1, y - 1, r * 2 - 2, r + 2); }
    text(g, 'HRRK!', 0, -38, P.E); text(g, 'HRRK!', -1, -39, P.y);
  }
  if (intro) { g.fillStyle = P.c; if (Math.floor(now * 5) % 2) g.fillRect(-2, -23, 2, 2); text(g, '*PIEP*', 0, -27, P.E); }
}

// ---------- the tree (door 24) ----------
const TOP = -600;                                 // world row of the tip
const hash = (a) => { const s = Math.sin(a * 91.7) * 43758.5; return s - Math.floor(s); };
const tree = { hp: 3, hitAt: -9 };
function baum(g, b, world, now, unit) {
  if (b.state === 'done') return;
  const hp = b.hp ?? 3;
  if (hp < tree.hp) tree.hitAt = now;
  tree.hp = hp;
  const lost = Math.max(0, 3 - hp), since = now - tree.hitAt;     // every pull takes a third of the tree
  const base = R(b.y / unit);                     // world row of the anchor
  const scroll = (world.cat ? world.cat.x : 0) / unit;
  const tip = b.state === 'timber' ? Math.min(1, b.t / 3) : 0;
  const angle = lost * 0.045 + tip * tip * tip * 1.35 + (since >= 0 && since < 1.2 ? Math.sin(since * 38) * 0.035 * (1.2 - since) : 0);
  const pivot = 70, sin = Math.sin(angle), cos = Math.cos(angle);
  const sway = (row) => Math.sin(now * 1.3) * (b.sway || 0) * Math.min(1, -row / 300);
  // fill one horizontal run of the tree, tipped about its foot while falling
  const run = (x0, x1, row, colour) => {
    g.fillStyle = colour;
    const sx = R(sway(base + row));
    if (!angle) { g.fillRect(R(x0) + sx, row, R(x1) - R(x0), 1); return; }
    const h = pivot - row;
    for (let x = R(x0); x < R(x1); x += 2) g.fillRect(R(x * cos + h * sin), R(pivot - h * cos + x * sin), 3, 2);
  };
  const from = Math.max(TOP - base, -240), to = 90;
  for (let row = from; row < to; row++) {
    const w = base + row, depth = w - TOP;
    const half = Math.min(48, 3 + depth * 0.1);
    const n = Math.floor(w / 22), f = (w - n * 22) / 22;       // one bough every 22 rows
    const jag = 0.45 + 0.75 * f;
    const hw = half * jag + ((row + n) & 1);
    if (((n % 3) + 3) % 3 < lost) {                             // unravelled: bare trunk and loose loops
      run(-3, 3, row, '#6E4327');
      if (((row % 5) + 5) % 5 === 0) for (let x = -hw; x < hw; x += 1) run(x, x + 1, row + R(Math.sin(x * 0.45 + n + now * 3) * 2), '#2F7D5F');
      else if (row % 11 === 0) run(-hw * 0.5, hw * 0.5, row, '#1C5A47');
      continue;
    }
    run(-hw, hw, row, f > 0.84 ? '#123D33' : n % 2 ? '#1C5A47' : '#21654F');
    if (f < 0.1) run(-hw * 0.7, hw * 0.7, row, '#123D33');
    if (f > 0.8 && f <= 0.9) for (let x = -hw; x < hw; x += 9) run(x, x + 4, row, '#2F7D5F');
    if (f >= 0.95) for (let x = -hw + 2; x < hw; x += 7) run(x, x + 2, row, '#EAF1EE');
    run(-3, 3, row, f > 0.84 || f < 0.1 ? '#5A3520' : depth > 60 && f < 0.35 ? '#6E4327' : 'rgba(0,0,0,0)');
  }
  // baubles and candles riding round the trunk as she climbs the spiral
  const first = Math.floor((base + from) / 22), last = Math.floor((base + to) / 22);
  for (let n = first; n <= last; n++) {
    const half = Math.min(48, 3 + (n * 22 + 16 - TOP) * 0.1);
    if (half < 8) continue;
    for (let i = 0; i < 3; i++) {
      const a = scroll / 30 + n * 2.4 + i * 2.1;
      if (Math.cos(a) < -0.1) continue;
      const x = R(Math.sin(a) * half * 0.85), row = n * 22 + 14 - base + ((i * 5) % 7);
      if (row < from || row > to - 4) continue;
      const kind = Math.floor(hash(n * 3 + i) * 4);
      if (kind === 3) { run(x, x + 1, row - 4, Math.floor(now * 6 + n + i) % 2 ? P.y : P.o); run(x, x + 1, row - 3, P.y); for (let j = -2; j < 2; j++) run(x, x + 1, row + j, P.W); run(x - 1, x + 2, row + 2, P.y); }
      else {
        const c = [P.r, P.y, '#4C8FC9'][kind];
        run(x, x + 1, row - 3, P.y); run(x - 1, x + 2, row - 2, c); run(x - 2, x + 3, row - 1, c); run(x - 2, x + 3, row, c); run(x - 2, x + 3, row + 1, c); run(x - 1, x + 2, row + 2, c);
        run(x - 1, x, row - 1, P.W);
      }
    }
  }
  if (since >= 0 && since < 1.4) {                              // the thread is pulled out across the screen
    const reach = R(Math.min(1, since * 2.6) * 190), gone = R(Math.max(0, since - 0.8) * 320);
    const row0 = R((world.cat.y - b.y) / unit) - 16;
    for (let x = gone; x < reach; x++) {
      const y = row0 + R(Math.sin(x * 0.16 - since * 22) * 5 * (1 - since / 1.6));
      g.fillStyle = '#0E0914'; g.fillRect(-x, y - 1, 1, 4);
      g.fillStyle = x % 6 < 2 ? '#FFF7D0' : '#FFD45C'; g.fillRect(-x, y, 1, 2);
    }
  }
  // the star on the tip
  const sr = TOP - base - 6;
  if (sr > -240) {
    const big = b.state === 'pat' && Math.floor(now * 8) % 2;
    for (const [dy, hw] of [[-8, 1], [-7, 1], [-6, 2], [-5, 2], [-4, 9], [-3, 7], [-2, 5], [-1, 4], [0, 4], [1, 5], [2, 5], [3, 2], [4, 1]]) {
      if (dy >= 2) { run(-hw - 2, -hw + 1, sr + dy, P.y); run(hw - 1, hw + 2, sr + dy, P.y); }
      else run(-hw, hw, sr + dy, P.y);
    }
    run(-2, 2, sr - 2, P.W); run(-2, 2, sr - 1, P.W);
    if (big) for (const [x, y] of [[-13, -8], [13, -2], [0, -13]]) sparkle(g, x, sr + y, P.W);
  }
  if (b.state === 'intro') { g.fillStyle = P.y; for (let i = 0; i < 6; i++) if (Math.floor(now * 4 + i) % 3 === 0) sparkle(g, R(hash(i) * 60 - 30), R(-hash(i + 7) * 90)); }
}

export function drawBoss(g, boss, world, now, k = {}) {
  const unit = k.unit || 3;
  switch (boss.id) {
    case 'detlef': return detlef(g, boss, world, now);
    case 'gans': return gans(g, boss, world, now, unit);
    case 'nuss': return nuss(g, boss, world, now);
    case 'saugi': return saugi(g, boss, world, now, unit);
    case 'baum': return baum(g, boss, world, now, unit);
    default:
  }
}
