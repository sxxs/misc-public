// Knitting machine: turns tiny 2D canvases (1 pixel = 1 stitch) into knitted fabric with one WebGL pass.
// Each fabric layer has its own sub-stitch offset, so layers scroll smoothly while their pixels stay on their own grid.
export const STITCH = 3;                    // world units per stitch (the real size is rounded to whole device pixels)
export const LAYERS = ['back', 'world', 'actor', 'front'];

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `
precision highp float;
uniform vec2 res, grid;                     // device px of the canvas, stitches of a layer texture
uniform float px;                           // device px per stitch
uniform vec2 off[4];                        // sub-stitch offset per layer, 0..1
uniform float grey, fog, time, relief, wave, glitter, focus, blur;
uniform vec3 haze;
uniform float hemRow;                       // the jumper's hem lies below the play field and keeps more colour
uniform vec4 catBox;                        // screen stitches around the cat (for the hiding game)
uniform vec3 fogCol;
uniform sampler2D t0, t1, t2, t3;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec4 tex(int i, vec2 c){
  vec2 uv = (c + .5) / grid;
  if (i == 0) return texture2D(t0, uv);
  if (i == 1) return texture2D(t1, uv);
  if (i == 2) return texture2D(t2, uv);
  return texture2D(t3, uv);
}
// One fabric layer: returns colour (rgb) and the layer's alpha (a; 0 = no stitch, below .9 = keeps its colour in grey weather).
float luma(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
vec4 fabric(int i, vec2 s, vec2 seed){
  float a = abs(fract(s.x) - .5) * 2.;      // 0 in the middle of a stitch, 1 at its sides
  float yy = s.y + a * .62;                 // legs slant: they meet at the bottom and form a V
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
    col = mix(col, vec3(luma(col)), .24 * h);
    col = mix(col, haze, .3 * h);
    float l = luma(col);
    if (l > .28) col *= mix(1., (.28 + (l - .28) * .16) / l, h);   // nothing back there competes with fur, stars, hazards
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
  float camo = smoothstep(.3, 1., focus);
  vec2 sq = q;
  float inCat = step(catBox.x, sq.x) * step(sq.x, catBox.z) * step(catBox.y, sq.y) * step(sq.y, catBox.w);
  for (int i = 0; i < 4; i++) {
    vec2 s = q + off[i];
    if (i == 0 && wave > 0.) s.x += wave * sin(floor(s.y) * .11 + time * 3.) * clamp(1.6 - s.y / 60., 0., 1.6);
    if (i > 0) {                            // soft contact shadow of the layer above
      vec4 sh = tex(i, floor(s - vec2(.75, .95)));
      col *= 1. - .30 * step(.5, sh.a) * (1. - (i == 2 ? inCat * camo : 0.));
    }
    vec4 k = fabric(i, s, vec2(float(i) * 17., 3.));
    if (i < 2 && grey > 0. && k.a > .9) k.rgb = mix(k.rgb, vec3(dot(k.rgb, vec3(.3, .59, .11))), grey);
    if (i == 2 && camo * inCat > 0. && k.a > .5) {   // she takes on the colours behind her; only the eyes stay
      float blink = step(fract(time / 3.3), .045);
      float eye = step(luma(k.rgb), .12) * (1. - blink);
      k.rgb = mix(k.rgb, col * (.9 + .2 * luma(k.rgb)), camo * (1. - eye) * .94);
    }
    col = mix(col, k.rgb, step(.5, k.a));
    if (i == 0 && fog > 0.) {               // mohair: fuzzy veil in front of the background only
      float x = gl_FragCoord.x / res.x;
      float fz = hash(floor(q * 3.) + floor(time * 4.)) * .10;
      col = mix(col, fogCol, fog * clamp(.35 + x * .75 + fz, 0., .92));
      if (luma(col) > .42) col *= mix(1., .42 / luma(col), (1. - focus) * step(hemRow, 1e4) * (q.y + off[0].y < hemRow ? 1. : 0.));
    }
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
  const ctx = cv.map((c) => c.getContext('2d', { willReadFrequently: true }));
  const off = new Float32Array(8);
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
    for (const n of ['res', 'grid', 'px', 'off', 'grey', 'fog', 'fogCol', 'time', 'relief', 'wave', 'glitter', 'focus', 'blur', 'haze', 'catBox', 'hemRow', 't0', 't1', 't2', 't3']) u[n] = gl.getUniformLocation(p, n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    tex = cv.map((_, i) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      gl.uniform1i(u['t' + i], i);
      return t;
    });
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { init(); lost = false; });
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
  function presentFlat({ grey, fog, fogCol, focus, haze }) {
    const n = k.px;
    flat.imageSmoothingEnabled = false;
    cv.forEach((c, i) => {
      flat.drawImage(c, -Math.round(off[2 * i] * n), -Math.round(off[2 * i + 1] * n), c.width * n, c.height * n);
      if (i === 0 && focus < 1) {
        flat.fillStyle = `rgba(${haze.map((v) => Math.round(v * 255)).join(',')},${0.45 * (1 - focus)})`;
        flat.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (i === 0 && fog > 0) {
        flat.fillStyle = `rgba(${fogCol.map((v) => Math.round(v * 255)).join(',')},${fog * 0.6})`;
        flat.fillRect(canvas.width * 0.45, 0, canvas.width, canvas.height);
      }
      if (i === 1 && grey > 0) {
        flat.globalCompositeOperation = 'saturation'; flat.globalAlpha = grey; flat.fillStyle = '#808080';
        flat.fillRect(0, 0, canvas.width, canvas.height);
        flat.globalAlpha = 1; flat.globalCompositeOperation = 'source-over';
      }
    });
    if (!tile || tile.n !== n) tile = { n, p: flat.createPattern(stitchTile(n), 'repeat') };
    flat.fillStyle = tile.p;
    flat.fillRect(0, 0, canvas.width, canvas.height);
  }

  // wCss, hCss: canvas size in CSS px; scale: CSS px per world unit
  function resize(wCss, hCss, scale, dpr) {
    canvas.width = Math.round(wCss * dpr); canvas.height = Math.round(hCss * dpr);
    k.px = Math.max(3, Math.round(STITCH * scale * dpr));
    k.unit = k.px / (scale * dpr);          // exact world units per stitch
    k.cols = Math.ceil(canvas.width / k.px) + 2; k.rows = Math.ceil(canvas.height / k.px) + 2;
    for (const c of cv) { c.width = k.cols; c.height = k.rows; }
  }
  function begin() { for (const g of ctx) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, k.cols, k.rows); } }
  function setOffset(layer, x, y) { const i = LAYERS.indexOf(layer); off[2 * i] = x; off[2 * i + 1] = y; }
  function present({ grey = 0, fog = 0, fogCol = [0.85, 0.87, 0.88], time = 0, wave = 0, glitter = 0, focus = 0, blur = 1, haze = [0.25, 0.25, 0.35], catBox = [0, 0, 0, 0], hemRow = 1e5 } = {}) {
    if (flat) { presentFlat({ grey, fog, fogCol, focus, haze }); return; }
    if (lost) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    cv.forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.grid, k.cols, k.rows);
    gl.uniform1f(u.px, k.px); gl.uniform2fv(u.off, off); gl.uniform1f(u.grey, grey); gl.uniform1f(u.fog, fog);
    gl.uniform3fv(u.fogCol, fogCol); gl.uniform1f(u.time, time); gl.uniform1f(u.wave, wave); gl.uniform1f(u.focus, focus); gl.uniform1f(u.blur, blur); gl.uniform3fv(u.haze, haze); gl.uniform4fv(u.catBox, catBox); gl.uniform1f(u.hemRow, hemRow); gl.uniform1f(u.glitter, glitter); gl.uniform1f(u.relief, k.px >= 5 ? 1 : (k.px - 2) / 3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return k;
}
