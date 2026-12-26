// The one light calculation of the game. The simulation calls the functions, the wall shader gets the same formulas as text from glsl().
// Only + - * / and sqrt: the same result on every machine.
export const TAN = 4.7, AMB = .8, TORCH = 300, HOLD = .5; // half angle of a lamp shade, stray light, torch circle (lux), share of the light a hand needs

/** Does the ray from lamp l to point p pass walls and ceiling? */
export function passes(H, l, x, y, z) {
  for (const w of H.walls) if ((l.x - w.x) * (x - w.x) < 0) { const f = (w.x - l.x) / (x - l.x), yy = l.y + (y - l.y) * f, zz = l.z + (z - l.z) * f; if (zz > H.doorZ || !w.open.some(o => yy >= o[0] && yy <= o[1])) return false; }
  for (const sy of [H.slab.y0, H.slab.y1]) if ((l.y - sy) * (y - sy) < 0) { const xx = l.x + (x - l.x) * (sy - l.y) / (y - l.y); if (xx < H.slab.hole[0] || xx > H.slab.hole[1]) return false; }
  return true;
}
/** Does the box of the cart stand in the way from (x,y,z) along (dx,dy,dz), up to t = 1 * far? */
export function cartBlocks(H, cartX, x, y, z, dx, dy, dz, far) {
  const c = H.cart; let a = 1e-4, b = far;
  for (const [p, d, lo, hi] of [[x, dx, cartX, cartX + c.w], [y, dy, c.floor, c.floor + c.h], [z, dz, 0, c.d]]) {
    if (d === 0) { if (p < lo || p > hi) return false; continue; }
    let t0 = (lo - p) / d, t1 = (hi - p) / d; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) return false;
  }
  return true;
}
/** Lux of a burning lamp on a point of the wall (z = 0), or reaching a point in the air. */
export function lux(H, l, x, y, z, cartX) {
  const dx = x - l.x, dz = z - l.z, dy = y - l.y, r = (l.y - y) * TAN; if (r <= 0 || dx * dx + dz * dz > r * r) return 0;
  if (!passes(H, l, x, y, z) || (cartX !== undefined && cartBlocks(H, cartX, x, y, z, -dx, -dy, -dz, 1))) return 0;
  const d2 = dx * dx + dy * dy + dz * dz; return z === 0 ? l.cd * l.z / (d2 * Math.sqrt(d2)) : l.cd / d2;
}
/** Moonlight on a point of the wall. on: 1 clear, 0 behind the cloud. */
export function moonLux(H, x, y, cartX, on) {
  const m = H.moon, yy = y + m.slope * x; if (on <= 0 || y < m.floor || x < m.z0 || x > m.z1 || yy < m.y0 || yy > m.y1) return 0;
  return cartX !== undefined && cartBlocks(H, cartX, x, y, 0, -1, m.slope, 1, 50) ? 0 : m.lux * on;
}
/** Share of lamp i in all the light that would be on the wall at (x,y). A shadow of lamp i holds from HOLD upwards.
 *  lamps: [{x,y,z,cd,on}], torch: {on,x,y,r} */
export function strength(H, lamps, i, x, y, cartX, moonOn, torch) {
  const e = lamps[i].on ? lux(H, lamps[i], x, y, 0, cartX) : 0; if (!e) return 0;
  let all = AMB + moonLux(H, x, y, cartX, moonOn); for (const l of lamps) if (l.on) all += lux(H, l, x, y, 0, cartX);
  if (torch && torch.on && (x - torch.x) ** 2 + (y - torch.y) ** 2 <= torch.r * torch.r) all += TORCH;
  return e / all;
}

const f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
/** The same in GLSL (needs nothing but highp float):
 *  float lampLux(vec4 l, vec3 p, float cartX)   l = x,y,z,candela (0 = off)
 *  float moonLux(vec2 p, float cartX, float on)
 *  const float AMB, TORCH, HOLD */
export function glsl(H) {
  const c = H.cart, m = H.moon;
  return `const float AMB=${f(AMB)}, TORCH=${f(TORCH)}, HOLD=${f(HOLD)};
bool cartBlocks(float cx, vec3 p, vec3 d, float far){ d+=vec3(equal(d,vec3(0.)))*1e-6; vec3 lo=(vec3(cx,${f(c.floor)},0.)-p)/d, hi=(vec3(cx+${f(c.w)},${f(c.floor + c.h)},${f(c.d)})-p)/d, a=min(lo,hi), b=max(lo,hi); return max(max(a.x,a.y),max(a.z,1e-4))<=min(min(b.x,b.y),min(b.z,far)); }
bool passes(vec3 l, vec3 p){ float k; vec3 q;
${H.walls.map(w => `  if((l.x-${f(w.x)})*(p.x-${f(w.x)})<0.){ k=(${f(w.x)}-l.x)/(p.x-l.x); q=l+(p-l)*k; if(q.z>${f(H.doorZ)}||!(${w.open.map(o => `(q.y>=${f(o[0])}&&q.y<=${f(o[1])})`).join('||')})) return false; }`).join('\n')}
${[H.slab.y0, H.slab.y1].map(y => `  if((l.y-${f(y)})*(p.y-${f(y)})<0.){ q=l+(p-l)*(${f(y)}-l.y)/(p.y-l.y); if(q.x<${f(H.slab.hole[0])}||q.x>${f(H.slab.hole[1])}) return false; }`).join('\n')}
  return true; }
float lampLux(vec4 l, vec3 p, float cx){ if(l.w<=0.) return 0.; vec3 d=p-l.xyz; float r=(l.y-p.y)*${f(TAN)}; if(r<=0.||d.x*d.x+d.z*d.z>r*r||!passes(l.xyz,p)||cartBlocks(cx,p,-d,1.)) return 0.; float d2=dot(d,d); return p.z==0.?l.w*l.z/(d2*sqrt(d2)):l.w/d2; }
float moonLux(vec2 p, float cx, float on){ float yy=p.y+${f(m.slope)}*p.x; if(on<=0.||p.y<${f(m.floor)}||p.x<${f(m.z0)}||p.x>${f(m.z1)}||yy<${f(m.y0)}||yy>${f(m.y1)}||cartBlocks(cx,vec3(p,0.),vec3(-1.,${f(m.slope)},1.),50.)) return 0.; return ${f(m.lux)}*on; }
`;
}
