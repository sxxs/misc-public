// Small ray tracer for test pictures: a white A4 sheet on a wooden table, dice, pawns, a hand.
// It has camera mathematics of its own and shares nothing with the app, so that both cannot be wrong together.
// Units: cm. x to the right, y away from the camera, z up. Sheet from (0,0) to size.

const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; },
};

export const PAINT = { rot: [0.72, 0.05, 0.05], gelb: [0.9, 0.68, 0.04], gruen: [0.04, 0.42, 0.12], blau: [0.05, 0.14, 0.6] };
export const SKIN = [0.72, 0.45, 0.33];

export const die = (color, x, y, turn = 0, size = 1.5) => ({ type: 'die', color, x, y, turn, size });
export const pawn = (color, x, y, height = 3) => ({ type: 'pawn', color, x, y, height });
export const hand = (x, y) => ({ type: 'hand', x, y });

export function random(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// height above the table, distance to the front edge, side offset from the middle of the sheet;
// looks at a point on the sheet, roll in degrees; f relative to the long side
export function camera({ height = 13, dist = 30, side = 0, size = [29.7, 21], roll = 0, f = 0.78, width = 540, tall = 960, aim = 0.4 } = {}) {
  const pos = [size[0] / 2 + side, -dist, height];
  const fwd = V.norm(V.sub([size[0] / 2, size[1] * aim, 0], pos));
  let right = V.norm(V.cross(fwd, [0, 0, 1])), down = V.cross(fwd, right);
  const c = Math.cos(roll * Math.PI / 180), s = Math.sin(roll * Math.PI / 180);
  [right, down] = [right.map((v, i) => c * v + s * down[i]), down.map((v, i) => c * v - s * right[i])];
  return { pos, fwd, right, down, f: f * Math.max(width, tall), width, tall, size };
}

export function see(cam, p) {
  const d = V.sub(p, cam.pos), z = V.dot(d, cam.fwd);
  return [cam.width / 2 + cam.f * V.dot(d, cam.right) / z, cam.tall / 2 + cam.f * V.dot(d, cam.down) / z];
}

export const corners = (cam) => { const [w, h] = cam.size; return [[0, 0, 0], [w, 0, 0], [w, h, 0], [0, h, 0]].map((p) => see(cam, p)); };

// each hit: distance along the ray, normal, colour
function hitBox(o, d, b) {
  const c = Math.cos(b.turn), s = Math.sin(b.turn), h = b.size / 2;
  const ox = o[0] - b.x, oy = o[1] - b.y;
  const O = [c * ox + s * oy, -s * ox + c * oy, o[2] - h], D = [c * d[0] + s * d[1], -s * d[0] + c * d[1], d[2]];
  let t0 = 1e-4, t1 = Infinity, axis = -1;
  for (let i = 0; i < 3; i++) {
    let a = (-h - O[i]) / D[i], e = (h - O[i]) / D[i];
    if (a > e) [a, e] = [e, a];
    if (a > t0) { t0 = a; axis = i; }
    if (e < t1) t1 = e;
    if (t0 > t1) return null;
  }
  if (axis < 0) return null;
  const P = [0, 1, 2].map((i) => O[i] + t0 * D[i]), n = [0, 0, 0];
  n[axis] = -Math.sign(D[axis]);
  // white pips, five on every face
  const [p, q] = [0, 1, 2].filter((i) => i !== axis).map((i) => P[i] / b.size);
  const pip = [[0, 0], [-0.27, -0.27], [0.27, 0.27], [-0.27, 0.27], [0.27, -0.27]].some(([u, v]) => Math.hypot(p - u, q - v) < 0.09);
  return { t: t0, n: [c * n[0] - s * n[1], s * n[0] + c * n[1], n[2]], paint: pip ? [0.85, 0.85, 0.85] : PAINT[b.color] };
}

function hitEllipsoid(o, d, c, r, paint) {
  const O = [0, 1, 2].map((i) => (o[i] - c[i]) / r[i]), D = [0, 1, 2].map((i) => d[i] / r[i]);
  const a = V.dot(D, D), b = V.dot(O, D), q = b * b - a * (V.dot(O, O) - 1);
  if (q < 0) return null;
  const t = (-b - Math.sqrt(q)) / a;
  if (t < 1e-4) return null;
  return { t, n: V.norm([0, 1, 2].map((i) => (O[i] + t * D[i]) / r[i])), paint };
}

function hitCone(o, d, x, y, r0, r1, h, paint) {
  // radius falls linearly from r0 on the table to r1 at height h
  const k = (r1 - r0) / h, ox = o[0] - x, oy = o[1] - y, R = r0 + k * o[2];
  const a = d[0] ** 2 + d[1] ** 2 - (k * d[2]) ** 2, b = ox * d[0] + oy * d[1] - R * k * d[2], c = ox * ox + oy * oy - R * R;
  const q = b * b - a * c;
  if (q < 0) return null;
  const t = (-b - Math.sqrt(q)) / a, z = o[2] + t * d[2];
  if (t < 1e-4 || z < 0 || z > h) return null;
  return { t, n: V.norm([ox + t * d[0], oy + t * d[1], -k * (R + k * t * d[2])]), paint };
}

function nearest(o, d, things) {
  let best = null;
  const take = (h) => { if (h && (!best || h.t < best.t)) best = h; };
  for (const g of things) {
    if (g.type === 'die') take(hitBox(o, d, g));
    if (g.type === 'pawn') {
      const p = PAINT[g.color], h = g.height;
      take(hitCone(o, d, g.x, g.y, 0.62, 0.28, h * 0.72, p));
      take(hitEllipsoid(o, d, [g.x, g.y, h * 0.8], [0.45, 0.45, 0.45], p));
    }
    if (g.type === 'hand') {
      take(hitEllipsoid(o, d, [g.x, g.y - 5, 2.2], [4, 6, 1.8], SKIN));
      for (let i = 0; i < 4; i++) take(hitEllipsoid(o, d, [g.x - 2.7 + i * 1.8, g.y + 2, 1.6], [0.85, 4, 0.8], SKIN));
    }
  }
  return best;
}

// light: { from, sun, sky, tint, slope } slope darkens the sheet from left to right
export const DAY = { from: [-0.5, 0.4, 0.9], sun: 0.5, sky: 0.45, tint: [1, 1, 1], slope: 0 };
export const EVENING = { from: [0.6, 0.5, 0.7], sun: 0.42, sky: 0.16, tint: [1, 0.78, 0.5], slope: 0.35 };

export function render(cam, things, { light = DAY, noise = 3, seed = 1, exposure = 1 } = {}) {
  const { width: W, tall: H, size } = cam, rnd = random(seed), L = V.norm(light.from);
  const data = new Uint8ClampedArray(W * H * 4);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
  const shade = (px, py) => {
    const u = (px - W / 2) / cam.f, v = (py - H / 2) / cam.f;
    const d = [0, 1, 2].map((i) => cam.fwd[i] + u * cam.right[i] + v * cam.down[i]);
    let hit = nearest(cam.pos, d, things);
    const tt = d[2] < 0 ? -cam.pos[2] / d[2] : Infinity;
    if (!hit || tt < hit.t) {
      if (tt === Infinity || tt > 400) return [0.35, 0.33, 0.3];
      const x = cam.pos[0] + tt * d[0], y = cam.pos[1] + tt * d[1];
      const paper = x >= 0 && y >= 0 && x <= size[0] && y <= size[1];
      const grain = 1 + 0.12 * Math.sin(y * 5 + 2 * Math.sin(x * 0.3));
      hit = { t: tt, n: [0, 0, 1], paint: paper ? [0.88, 0.88, 0.88] : [0.5 * grain, 0.3 * grain, 0.14 * grain] };
    }
    const P = [0, 1, 2].map((i) => cam.pos[i] + hit.t * d[i] + hit.n[i] * 1e-3);
    const lit = V.dot(hit.n, L) > 0 && !nearest(P, L, things) ? V.dot(hit.n, L) : 0;
    const e = (light.sky * (0.65 + 0.35 * hit.n[2]) + light.sun * lit) * (1 - light.slope * Math.min(1, Math.max(0, P[0] / size[0])));
    return hit.paint.map((c, i) => c * e * light.tint[i] * exposure);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = [0, 0, 0];
    for (const [a, b] of [[0.25, 0.4], [0.75, 0.6]]) { const s = shade(x + a, y + b); for (let i = 0; i < 3; i++) c[i] += s[i] / 2; }
    const i = (y * W + x) * 4;
    for (let j = 0; j < 3; j++) data[i + j] = 255 * Math.min(1, c[j]) ** (1 / 2.2) + noise * gauss();
    data[i + 3] = 255;
  }
  return { data, width: W, height: H };
}
