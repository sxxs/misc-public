// Knitting machine: turns tiny 2D canvases (1 pixel = 1 stitch) into knitted fabric with one WebGL pass.
// Each fabric layer has its own sub-stitch offset, so layers scroll smoothly while their pixels stay on their own grid.
import { HR, hires } from './sprite.js';

export const STITCH = 3;                    // world units per stitch (the real size is rounded to whole device pixels)
// 'things' (pickups, hazards, stars) and 'actor' (the cat) are hi-res (see sprite.js): smooth contours,
// hardly any stitch pattern
export const LAYERS = ['back', 'world', 'things', 'actor', 'front'];

export const CRISP = 0.08;                   // stitch pattern on pickups, hazards and the cat (world: 1)

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `
precision highp float;
uniform vec2 res, grid;                     // device px of the canvas, stitches of a layer texture
uniform float px;                           // device px per stitch
uniform vec2 off[5];                        // sub-stitch offset per layer, 0..1
uniform float grey, fog, time, relief, wave, glitter, focus, blur, reveal;
uniform vec3 haze;
uniform float knee;                         // scenery brighter than this is pressed down
uniform float hemRow;                       // the jumper's hem lies below the play field and keeps more colour
uniform vec4 catBox;                        // screen stitches around the cat (for the hiding game)
uniform vec3 fogCol;
uniform float sight;                        // screen stitch behind which the fog swallows everything (far off: none)
uniform vec2 lamp;                          // where the cat is, for her little warm light
uniform sampler2D t0, t1, t2, t3, t4;
uniform float crisp;                        // strength of the stitch pattern on 'things' and 'actor'
float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec4 tex(int i, vec2 c){
  vec2 uv = (c + .5) / grid;
  if (i == 0) return texture2D(t0, uv);
  if (i == 1) return texture2D(t1, uv);
  if (i == 2) return texture2D(t2, uv);
  if (i == 3) return texture2D(t3, uv);
  return texture2D(t4, uv);
}
// One fabric layer: returns colour (rgb) and the layer's alpha (a; 0 = no stitch, below .9 = keeps its colour in grey weather).
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float luma(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
vec4 fabric(int i, vec2 s, vec2 seed){
  float a = abs(fract(s.x) - .5) * 2.;      // 0 in the middle of a stitch, 1 at its sides
  if (i == 2 || i == 3) {                   // smooth contours at HR pixels per stitch, a breath of weave
    vec4 v = tex(i, s - .5);
    if (v.a < .02) return vec4(0.);
    float weave = abs(fract(s.x) - .5) * 2.;
    float row = fract(s.y + weave * .62);
    return vec4(v.rgb / v.a * (1. - relief * crisp * (.5 * pow(abs(row - .5) * 2., 4.) + .3 * pow(abs(weave - .5) * 2., 3.) - .12)), v.a);
  }
  float yy = s.y + a * .62;          // legs slant: they meet at the bottom and form a V
  vec2 c = vec2(floor(s.x), floor(yy));
  vec4 k = tex(i, c);
  if (k.a < .5) return vec4(0.);
  float f = fract(yy);
  vec3 col = k.rgb / k.a;
  float rel = relief;
  if (i == 0 && focus < 1.) {               // the scenery is pushed back: blurred, pale in colour, flat
    float h = (1. - focus) * (c.y >= hemRow ? .4 : 1.);
    if (blur > 0.) {
      vec3 sum = col * .30 + tex(i, c + vec2(floor(blur + .5), 0.)).rgb * .22 + tex(i, c - vec2(floor(blur + .5), 0.)).rgb * .22
               + tex(i, c + vec2(floor(blur * 2. + .5), 0.)).rgb * .13 + tex(i, c - vec2(floor(blur * 2. + .5), 0.)).rgb * .13;
      col = mix(col, sum, h);
    }
    col = mix(col, vec3(luma(col)), mix(0., -.06, h));              // keeps its colour: the distance comes from
    col = mix(col, haze, .2 * h);                                   // blur, flat relief and a little air
    float l = luma(col);
    if (l > knee) col *= mix(1., (knee + (l - knee) * .3) / l, h);
    rel *= mix(1., .4, h);
  }
  float across = 1. - pow(abs(a - .5) * 2., 3.);                 // roundness across the leg
  float along = 1. - pow(abs(f - .5) * 2., 4.);                  // dent where rows meet
  float lit = mix(1., .60 + .30 * across + .24 * along, rel);
  float ply = sin((f * 2. + a * 1.5) * 6.2832) * .035 * rel;  // twisted strands
  float yarn = (hash(c + seed) - .5) * .09 * rel;             // uneven yarn
  vec3 o = col * (lit + ply + yarn);
  if (glitter > 0. && i > 0 && luma(col) > .72 && hash(c + floor(time * 3.) * 7.) > .985) o = vec3(1.);
  return vec4(o, k.a);
}
void main(){
  vec2 q = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / px;
  vec3 col = vec3(0.);
  float camo = smoothstep(.3, 1., focus) * (1. - reveal);      // poked: she shows herself
  vec2 sq = q;
  // the edge of what can be seen: soft (20 stitches) and slowly breathing, never further than sight
  float edge = sight - 9. * vnoise(vec2(q.y * .07 - time * .35, time * .23));
  float seen = 1. - smoothstep(edge - 20., edge, q.x);
  float blind = smoothstep(sight - 34., sight + 4., q.x);      // the background thickens there too
  float inCat = step(catBox.x, sq.x) * step(sq.x, catBox.z) * step(catBox.y, sq.y) * step(sq.y, catBox.w);
  for (int i = 0; i < 5; i++) {
    vec2 s = q + off[i];
    if (i == 0 && wave > 0.) s.x += wave * sin(floor(s.y) * .11 + time * 3.) * clamp(1.6 - s.y / 60., 0., 1.6);
    if (i > 0) {                            // soft contact shadow of the layer above
      vec4 sh = tex(i, floor(s - vec2(.75, .95)));
      col *= 1. - (i == 2 ? .18 : .30) * step(.5, sh.a) * (1. - (i == 3 ? inCat * camo : 0.)) * (i < 4 ? seen : 1.);
    }
    vec4 k = fabric(i, s, vec2(float(i) * 17., 3.));
    if (i < 3 && grey > 0. && k.a > .9) k.rgb = mix(k.rgb, vec3(dot(k.rgb, vec3(.3, .59, .11))), grey);
    if (i == 3 && camo * inCat > 0. && k.a > .5) {   // she takes on the colours behind her; only the eyes stay
      float blink = step(fract(time / 4. + .5), .035);                 // rare and short (0.14 s)
      float eye = step(luma(k.rgb), .12) * (1. - blink);
      float hat = step(max(k.rgb.g, k.rgb.b) * 2.4, k.rgb.r);           // the red hat stays
      float pure = step(.6, k.rgb.r) * step(k.rgb.r * .99, k.rgb.b);    // pure white: eye rings, bobble, outline
      float keep = max(max(eye, hat), pure);
      k.rgb = mix(k.rgb, col * (.9 + .2 * luma(k.rgb)), camo * (1. - keep) * .65);
    }
    if (i == 3 && reveal > 0. && fract(time * 2.6) < .22 && k.a > .5 && luma(k.rgb) <= .12) k.rgb = vec3(.9);  // a blink
    col = mix(col, k.rgb, (i == 2 || i == 3 ? k.a : step(.5, k.a)) * (i > 0 && i < 4 ? seen : 1.));
    if (i == 0 && fog > 0.) {               // mohair: fuzzy veil in front of the background only
      vec2 st = floor(q);                                           // drifting fluffy bands of mohair wool
      float n1 = vnoise(vec2(st.x * .022 + time * .16, st.y * .085));
      float n2 = vnoise(vec2(st.x * .07 - time * .28, st.y * .19 + 7.));
      float puff = smoothstep(.30, .72, n1 * .72 + n2 * .28);
      float fibre = hash(floor(q * vec2(2., 5.)) + floor(time * 3.)) * .12 - .06;
      float amount = fog * clamp(.46 + .46 * puff + fibre, 0., .95);
      if (sight < 9000.) amount = mix(amount * .86, .93 + .06 * puff, blind);    // clearer nearby, a wall ahead
      float warm = 1. - smoothstep(10., 46., distance(q, lamp));    // her light thins the fog around her
      col = mix(col, fogCol * (.86 + .2 * puff) * mix(vec3(1.), vec3(.86, .74, .55), warm), amount * (1. - .3 * warm));
    }
  }
  if (fog > 0.) {                             // banks drifting in front, thin around her, and her warm light
    float bank = smoothstep(.5, .82, vnoise(vec2(q.x * .014 + time * .42, q.y * .045)) * .7 + vnoise(vec2(q.x * .05 + time * .7, q.y * .11 + 31.)) * .3);
    float d = distance(q, lamp);
    col = mix(col, fogCol, bank * .24 * fog * smoothstep(18., 60., d));
  }
  gl_FragColor = vec4(col, 1.);
}`;

function program(gl) {
  const mk = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(p); gl.useProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

// k.begin() -> k.g = { back, world, actor, front }: 2D contexts, 1 px = 1 stitch, cleared.
// k.setOffset(layer, x, y): fractional stitches 0..1. k.present({ grey, fog, fogCol, time, wave, glitter,
// focus, blur, haze, catBox }). focus 0 pushes the back layer away (haze, blur); 1 shows it sharp and
// lets the stitches inside catBox melt into it.
// grey affects back and world only; stitches drawn there with alpha 0.6..0.85 keep their colour.
// Without WebGL the layers are upscaled with nearest neighbour under a stitch pattern tile.
export function createKnit(canvas) {
  let gl, u, tex, lost = false, flat = null, tile = null;
  const cv = LAYERS.map(() => document.createElement('canvas'));
  const res = LAYERS.map((n) => (n === 'things' || n === 'actor' ? HR : 1));      // canvas pixels per stitch
  const ctx = cv.map((c, i) => { const g = c.getContext('2d', { willReadFrequently: true }); return res[i] > 1 ? hires(g) : g; });
  const off = new Float32Array(10);
  let stale = true;                          // all textures must be allocated and uploaded again
  const k = { g: {}, cols: 0, rows: 0, px: 6, unit: STITCH, begin, setOffset, present, resize, get lost() { return lost; } };
  LAYERS.forEach((n, i) => { k.g[n] = ctx[i]; });

  function init() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL missing');
    const p = program(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = {};
    for (const n of ['res', 'grid', 'px', 'off', 'grey', 'fog', 'fogCol', 'time', 'relief', 'wave', 'glitter', 'focus', 'blur', 'reveal', 'haze', 'catBox', 'hemRow', 'sight', 'lamp', 'knee', 'crisp', 't0', 't1', 't2', 't3', 't4']) u[n] = gl.getUniformLocation(p, n);
    stale = true;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    tex = cv.map((_, i) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      gl.uniform1i(u['t' + i], i);
      return t;
    });
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => {
    try { init(); lost = false; } catch (e) { console.warn('the picture did not come back', e.message); }   // stays lost: the shell offers a reload
  });
  try { init(); } catch (e) {
    console.warn('knitting without WebGL', e.message);
    gl = null;
    flat = canvas.getContext('2d');
    if (!flat) throw e;
  }

  function stitchTile(n) {                  // shading of one stitch: dark gaps along a V
    const c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d');
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = Math.max(1, n * 0.16);
    g.beginPath(); g.moveTo(0, -n * 0.3); g.lineTo(n / 2, n * 0.35); g.lineTo(n, -n * 0.3);
    g.moveTo(0, n * 0.7); g.lineTo(n / 2, n * 1.35); g.lineTo(n, n * 0.7);
    g.moveTo(0, 0); g.lineTo(0, n); g.moveTo(n, 0); g.lineTo(n, n); g.stroke();
    return c;
  }
  function presentFlat({ grey, fog, fogCol, focus, haze, sight = 1e5 }) {
    const n = k.px;
    flat.imageSmoothingEnabled = false;
    cv.forEach((c, i) => {
      flat.drawImage(c, -Math.round(off[2 * i] * n), -Math.round(off[2 * i + 1] * n), (c.width / res[i]) * n, (c.height / res[i]) * n);
      if (i === 0 && focus < 1) {
        flat.fillStyle = `rgba(${haze.map((v) => Math.round(v * 255)).join(',')},${0.45 * (1 - focus)})`;
        flat.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (i === 0 && fog > 0) {
        const rgb = fogCol.map((v) => Math.round(v * 255)).join(','), x0 = canvas.width * 0.2;
        const veil = flat.createLinearGradient(x0, 0, Math.max(x0 + 1, Math.min(canvas.width, sight * n)), 0);
        veil.addColorStop(0, `rgba(${rgb},0)`); veil.addColorStop(1, `rgba(${rgb},${fog * 0.6})`);
        flat.fillStyle = veil;
        flat.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (i === 1 && grey > 0) {
        flat.globalCompositeOperation = 'saturation'; flat.globalAlpha = grey; flat.fillStyle = '#808080';
        flat.fillRect(0, 0, canvas.width, canvas.height);
        flat.globalAlpha = 1; flat.globalCompositeOperation = 'source-over';
      }
    });
    if (sight < 9000) {
      const rgb = fogCol.map((v) => Math.round(v * 255)).join(','), grad = flat.createLinearGradient((sight - 20) * n, 0, sight * n, 0);
      grad.addColorStop(0, `rgba(${rgb},0)`); grad.addColorStop(1, `rgba(${rgb},1)`);
      flat.fillStyle = grad; flat.fillRect((sight - 20) * n, 0, canvas.width, canvas.height);
    }
    if (!tile || tile.n !== n) tile = { n, p: flat.createPattern(stitchTile(n), 'repeat') };
    flat.fillStyle = tile.p;
    flat.fillRect(0, 0, canvas.width, canvas.height);
  }

  // wCss, hCss: canvas size in CSS px; scale: CSS px per world unit; dpr: the sharpest wanted.
  // `level` 1, 2 takes device pixels away from every stitch (less work for a slow GPU). The size of a
  // stitch in world units stays the same on every level, so sprites never change against the hitboxes.
  function resize(wCss, hCss, scale, dpr, level = 0) {
    const full = Math.max(3, Math.round(STITCH * scale * dpr));
    k.px = Math.max(3, full - level);
    k.unit = full / (scale * dpr);          // exact world units per stitch
    const eff = k.px / (k.unit * scale);    // device px per CSS px actually used
    const w = Math.round(wCss * eff), h = Math.round(hCss * eff);
    // setting a canvas size throws its memory away: only when it really changes (camera zooms)
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    k.cols = Math.ceil(w / k.px) + 2; k.rows = Math.ceil(h / k.px) + 2;
    cv.forEach((c, i) => {
      const cw = k.cols * res[i], ch = k.rows * res[i];
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; stale = true; }
    });
    if (gl) for (const i of [2, 3]) {          // hi-res layers: exact pixels if they fit, else blended
      const f = k.px % HR === 0 ? gl.NEAREST : gl.LINEAR;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    }
  }
  // names: the layers to wipe and draw again (all when left out); the others keep their picture
  function begin(names = LAYERS) {
    for (const n of names) { const g = k.g[n]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, k.cols, k.rows); }
  }
  // (to whole device pixels: every layer then moves by exact pixels, nothing is resampled differently
  // from one frame to the next)
  function setOffset(layer, x, y) { const i = LAYERS.indexOf(layer); off[2 * i] = Math.round(x * k.px) / k.px; off[2 * i + 1] = Math.round(y * k.px) / k.px; }
  function present({ grey = 0, fog = 0, fogCol = [0.85, 0.87, 0.88], time = 0, wave = 0, glitter = 0, focus = 0, blur = 1, haze = [0.25, 0.25, 0.35], catBox = [0, 0, 0, 0], hemRow = 1e5, reveal = 0, sight = 1e5, lamp = [-999, -999], knee = .45, crisp = CRISP, changed = LAYERS } = {}) {
    if (flat) { presentFlat({ grey, fog, fogCol, focus, haze, sight }); return; }
    if (lost) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    cv.forEach((c, i) => {
      if (!stale && !changed.includes(LAYERS[i])) return;
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      if (stale) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);      // allocates
      else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
    });
    stale = false;
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.grid, k.cols, k.rows);
    gl.uniform1f(u.px, k.px); gl.uniform2fv(u.off, off); gl.uniform1f(u.grey, grey); gl.uniform1f(u.fog, fog);
    gl.uniform3fv(u.fogCol, fogCol); gl.uniform1f(u.time, time); gl.uniform1f(u.wave, wave); gl.uniform1f(u.focus, focus); gl.uniform1f(u.blur, blur); gl.uniform3fv(u.haze, haze); gl.uniform4fv(u.catBox, catBox); gl.uniform1f(u.hemRow, hemRow); gl.uniform1f(u.glitter, glitter); gl.uniform1f(u.reveal, reveal); gl.uniform1f(u.relief, k.px >= 5 ? 1 : (k.px - 2) / 3);
    gl.uniform1f(u.sight, sight);
    gl.uniform1f(u.crisp, crisp);
    gl.uniform2fv(u.lamp, lamp); gl.uniform1f(u.knee, knee);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return k;
}
