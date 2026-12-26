// The picture. Below: one WebGL pass that lights the back walls with the formula of light.js and cuts the shadows out of it.
// Above: a 2D canvas with everything that stands in front of the wall. Nothing here changes the world.
import { CLOTHES } from './nights.js';
import { HOUSE as H } from './house.js';
import { glsl, lux, moonLux, strength, HOLD, TAN } from './light.js';
import * as F from './figures.js';
const { INK, CREAM, LILAC, at } = F, { sin, cos, abs, max, min, floor, ceil, round, hypot, atan2, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = (a, b, k, dt) => dt === Infinity ? b : b + (a - b) * Math.exp(-k * dt);
const rnd = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), v3 = h => `vec3(${rgb(h).map(c => c.toFixed(4)).join(',')})`;
const WALL = { x: -.3, y: -.3, w: 12.6, h: 6.8 }, SPAN = .46; // metres of the wall texture; drawn wing span of the bat
// wall, pattern, furniture, highlight: by night, in lamp light, in moonlight, in the torch
const TONES = { night: ['#161437', '#201d4c', '#272356', '#38337a'], lamp: ['#eca034', '#c9622c', '#8f4526', '#d9772e'], moon: ['#96bee1', '#6c94c8', '#4a68a4', '#7ea6d6'], torch: ['#fdf4d6', '#f0d99a', '#d3a868', '#f3dfa6'] };

const FRAG = `precision highp float;
uniform sampler2D uWall,uMask; uniform vec4 uCam,uMR,uL[4],uT,uB; uniform vec3 uCh[4],uM; uniform vec4 uPow,uDens; uniform vec4 uLead;
${glsl(H)}
const vec3 INK=${v3(INK)}, SKY=${v3(F.SKY)}, EARTH=${v3(F.EARTH)}, PALE=vec3(.29,.2,.33), WARM=vec3(1.,.86,.52);
float hash(float n){ return fract(sin(n*12.9898)*43758.547); }
float cut(float v, float l, float w){ return mix(smoothstep(-w,w,l-abs(fract(v)-.5)*2.),clamp(l,0.,1.),smoothstep(.3,.7,w)); } // too fine for the screen: a flat tone instead of flicker
vec3 ton(vec3 a, vec3 b, vec3 c, vec3 d, vec3 t){ return mix(mix(mix(a,b,t.r),mix(c,d,t.r),t.b),INK,t.g); }
void main(){
  float px=uCam.z; vec2 p=vec2(uCam.x+gl_FragCoord.x*px, uCam.y+gl_FragCoord.y*px);
  if(p.x<-.3||p.x>12.3||p.y<-.3||p.y>6.5){ gl_FragColor=vec4(p.y<0.?EARTH:SKY,1.); return; }
  vec3 t=texture2D(uWall,(p-vec2(${WALL.x},${WALL.y}))/vec2(${WALL.w},${WALL.h})).rgb;
  vec3 night=ton(${TONES.night.map(v3).join(',')},t);
  float bd=length(p-uB.xy); night=mix(night,night*1.45+vec3(.015,.012,.04),uB.z*(1.-smoothstep(.2,.62,bd))); // a breath of light around the bat, so that one never loses it
  night=mix(mix(INK,${v3('#312c70')},t.b*(1.-t.g)*.45+t.r*.12),night,uM.z);
  vec2 mv=(p-uMR.xy)*uMR.z; vec3 mk=vec3(0.), hl=vec3(0.); if(mv.x>0.&&mv.y>0.&&mv.x<1.&&mv.y<1.){ mk=texture2D(uMask,mv).rgb; float o=uB.w*uMR.z; hl=max(max(texture2D(uMask,mv+vec2(o,0.)).rgb,texture2D(uMask,mv-vec2(o,0.)).rgb),max(texture2D(uMask,mv+vec2(0.,o)).rgb,texture2D(uMask,mv-vec2(0.,o)).rgb)); }
  vec4 e,m,h; float all=AMB, mo=moonLux(p,uM.y,uM.x), td=length(p-uT.xy), to=uT.w>.5&&td*td<=uT.z*uT.z?TORCH:0.; vec3 q=vec3(p,0.);
  ${[0, 1, 2, 3].map(i => `e[${i}]=lampLux(uL[${i}],q,uM.y); m[${i}]=e[${i}]>0.?smoothstep(.5-uMR.w,.5+uMR.w,dot(mk,uCh[${i}])):0.; h[${i}]=dot(hl,uCh[${i}]);`).join('\n  ')}
  all+=mo+to+e.x+e.y+e.z+e.w; vec4 share=e/all, holds=step(HOLD,share), rest=e*(1.-m);
  vec4 own=m*uLead, il=own*holds, pl=own*(1.-holds)*step(.045,share), ot=(m-own)*step(.045,share); // only the count who has hands is black; the other lamps throw a faint silhouette
  float ink=max(max(il.x,il.y),max(il.z,il.w)), pale=max(max(pl.x,pl.y),max(pl.z,pl.w)), faint=max(max(ot.x,ot.y),max(ot.z,ot.w));
  vec3 c=night; float best=max(max(rest.x,rest.y),max(rest.z,rest.w)), full=max(max(e.x,e.y),max(e.z,e.w));
  if(full>0.){ vec4 L=uL[0]; float pw=uPow.x, dn=uDens.x, hh=h.x; if(e.y>=full){ L=uL[1]; pw=uPow.y; dn=uDens.y; hh=h.y; } if(e.z>=full){ L=uL[2]; pw=uPow.z; dn=uDens.z; hh=h.z; } if(e.w>=full){ L=uL[3]; pw=uPow.w; dn=uDens.w; hh=h.w; }
    vec2 d=p-L.xy; float r=length(d), a=atan(d.x,-d.y), in0=-d.y-sqrt(d.x*d.x+L.z*L.z)/${TAN.toFixed(1)}; // how far inside the rim of the light
    float E=full, tone=min(.98,1.7*E/(E+1.7))*(L.z>0.&&L.y==uL[2].y&&L.x==uL[2].x?1.-.42*smoothstep(2.2,5.6,r):1.); tone*=smoothstep(-.05,.11,in0); tone=max(tone,hh*.93*step(.0,in0)*min(1.,E))*pw; // light is cut as rays; around the count the knife leaves the wall bright
    float wob=(sin(r*13.+a*31.)+sin(r*7.3-a*17.))*.035, v=a*dn+wob, w=max(.05,dn*px/max(r,.1));
    t*=1.-.8*hh; vec3 lit=ton(${TONES.lamp.map(v3).join(',')},t); lit=mix(lit,mix(lit,WARM,.42),cut(v*.5+.25,(E-6.)*.09,w)*(1.-t.g)); c=mix(night,lit,cut(v,tone,w)); }
  if(mo>max(best,.2)){ float yy=p.y+${H.moon.slope}*p.x; c=mix(night,ton(${TONES.moon.map(v3).join(',')},t),cut(yy*13.,1.12*mo/(mo+1.2),max(.05,13.*px))*(.35+.65*uM.z)); }
  c=mix(c,PALE,faint*(1.-max(ink,pale))*.42);
  if(pale>0.){ float o=uCam.w*uMR.z, d=o*.71; vec4 a=vec4(texture2D(uMask,mv+vec2(o,0.)).r,texture2D(uMask,mv-vec2(o,0.)).r,texture2D(uMask,mv+vec2(0.,o)).r,texture2D(uMask,mv-vec2(0.,o)).r), b=vec4(texture2D(uMask,mv+vec2(d,d)).r,texture2D(uMask,mv-vec2(d,d)).r,texture2D(uMask,mv+vec2(d,-d)).r,texture2D(uMask,mv-vec2(d,-d)).r); a=min(a,b);
    c=mix(mix(c,PALE,pale*.66),vec3(.085,.06,.16),pale*(1.-smoothstep(.3,.62,min(min(a.x,a.y),min(a.z,a.w))))); } // pale: a flat veil, but his outline stays whole
  c=mix(c,INK,ink);
  // light in the air: rays under each shade, a glow around the bulb
  ${[0, 1, 2, 3].map(i => `if(uL[${i}].w>0.){ vec2 d=p-uL[${i}].xy; float r=length(d); if(r<1.9){ float a=atan(d.x,-d.y), k=a*uDens[${i}]*.33, len=(.8+1.25*hash(floor(k)+${i}.))*mix(1.,.55,smoothstep(.5,1.35,abs(a))); if(passes(uL[${i}].xyz,vec3(p,uL[${i}].z))){ c=mix(c,WARM,(1.-ink)*uPow[${i}]*.62*step(abs(a),1.38)*cut(k,.5,max(.08,uDens[${i}]*.33*px/max(r,.05)))*max(0.,1.-r/len)); d.y+=.02; c+=WARM*uPow[${i}]*(1.-ink)*.7*exp(-dot(d,d)*6.5); } } }`).join('\n  ')}
  { float yy=p.y+${H.moon.slope}*p.x; if(p.x>0.&&p.x<${H.moon.z0}&&p.y>3.2&&yy>${H.moon.y0}&&yy<${H.moon.y1}) c=mix(c,${v3('#96bee1')},uM.x*(1.-ink)*.42*cut(yy*13.,.24,max(.05,13.*px))); }
  if(to>0.){ vec3 tc=ton(${TONES.torch.map(v3).join(',')},t*vec3(1.,.55,1.)); c=tc; } if(uT.w>.5) c=mix(c,vec3(.06,.055,.15),smoothstep(2.2*px,.6*px,abs(td-uT.z+1.7*px)));
  gl_FragColor=vec4(c,1.);
}`;

/** view.whole: the whole house is visible. view.still(w, { tour: true }): on a phone the next pictures travel once from the coffin to the bat (view.touring). */
export function createView(glCanvas, inkCanvas, { low = false } = {}) {
  const g = inkCanvas.getContext('2d'), new2d = (w, h, o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; };
  let N = low ? 256 : 512; let [maskC, mg] = new2d(N, N, { alpha: false }), chans = [['#f00', '#0ff'], ['#0f0', '#f0f'], ['#00f', '#ff0']];
  let gl = null, prog, U, texWall, texMask, wallC, frontC, frontK = 1, flat = null, W = 390, Hh = 844, dpr = 1, glK = 1, base = 97, tall = true;
  const cam = { x: 2, k: 97, sky: 100 }, V = { scale: 97 };
  // own animation state
  const A = { t: 0, pose: 0, pt: 0, lean: 0, hx: null, vx: 0, open: 1, shock: 0, pops: H.lamps.map(() => 0), swing: H.lamps.map(() => 0), was: H.lamps.map(() => false), last: null, parts: [], shake: 0, caseOpen: 0, lid: 1, lever: 1, roll: 0, cartX: null, swingT: {}, net: 0, wipe: 0, flick: 1, show: 0, grip: 0, bump: 0, side: 1, push: 0, tour: null, tw: null, badge: 0, nope: 0, wob: 0, fist: 0, hm: { why: '', t: 0 }, hit: {}, need: 0, peek: null };
  const calm = !!window.matchMedia?.('(prefers-reduced-motion:reduce)').matches; // then nothing shakes

  // ---------- WebGL
  function initGL() {
    const opt = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }; try { gl = glCanvas.getContext('webgl', opt) || glCanvas.getContext('experimental-webgl', opt); } catch { gl = null; } if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); return s; };
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(prog));
    } catch (err) { console.warn('wall shader', err); V.error = String(err); gl = null; return; }
    gl.useProgram(prog); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['uWall', 'uMask', 'uCam', 'uMR', 'uL', 'uCh', 'uPow', 'uDens', 'uT', 'uB', 'uM', 'uLead'].map(n => [n, gl.getUniformLocation(prog, n)])); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const tex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    texWall = tex(0); texMask = tex(1); gl.uniform1i(U.uWall, 0); gl.uniform1i(U.uMask, 1);
  }
  glCanvas.addEventListener?.('webglcontextlost', e => { e.preventDefault(); V.lost = true; const k = 60, [c, x] = new2d(WALL.w * k, WALL.h * k, { alpha: false }); x.setTransform(k, 0, 0, k, -WALL.x * k, (WALL.y + WALL.h) * k); F.paintWalls(x, H); flat = plainWalls(c, 1); }); // the 2D picture steps in
  glCanvas.addEventListener?.('webglcontextrestored', () => { V.lost = false; flat = null; initGL(); painted = 0; paint(); });
  function upload() { if (!gl || !wallC) return; gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, wallC); }
  /** Pictures that never change: the walls as tones, and the things in front of them. Painted once per screen size. */
  let painted = 0;
  function paint() {
    const maxT = gl ? min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)) : 2048, k = min(maxT / WALL.w, base * dpr), kk = min(210, base * dpr); if (abs(k / painted - 1) < .04) return; painted = k;
    let c; [wallC, c] = new2d(round(WALL.w * k), round(WALL.h * k), { alpha: false }); c.setTransform(k, 0, 0, k, -WALL.x * k, (WALL.y + WALL.h) * k); F.paintWalls(c, H);
    const f = F.FRONT; frontK = kk; [frontC, c] = new2d(ceil((f.x1 - f.x0) * kk), ceil((f.y1 - f.y0) * kk)); c.setTransform(kk, 0, 0, kk, -f.x0 * kk, f.y1 * kk); F.paintFront(c, H);
    if (gl) { upload(); wallC = null; } else flat = plainWalls(wallC);
  }
  V.resize = () => {
    const r = inkCanvas.getBoundingClientRect?.() || {}; W = r.width || innerWidth || 390; Hh = r.height || innerHeight || 844; dpr = low ? 1 : clamp(window.devicePixelRatio || 1, 1, 2);
    base = min(W / 4, Hh / 7.2); if (base * 12.6 > W && base * 12.6 < W * 1.3) base = W / 12.6; tall = base * 12.6 > W + 1; V.whole = !tall;
    for (const [c, k] of [[inkCanvas, dpr], [glCanvas, dpr * glK]]) { const w = round(W * k), h = round(Hh * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
    paint(); cam.k = base; frame();
  };
  /** Called when 50 pictures took long. Halves the wall once and looks whether that helped; a phone that saves power simply shows 30 pictures a second and gets its fine picture back. */
  const pace = { last: 0, avg: 0, before: 0, state: 0 };
  V.coarser = () => { if (pace.state === 0) { pace.before = pace.avg; pace.state = 1; glK = dpr > 1 ? .5 : .7; V.resize(); } else if (pace.state === 1) { pace.state = 2; if (pace.avg > pace.before * .8) { glK = 1; V.resize(); } } };
  function frame() { V.scale = cam.k; const free = Hh - 6.2 * cam.k; cam.sky = free * (free > 200 ? .55 : .62); const half = W / 2 / cam.k; cam.x = 12.6 * cam.k <= W + 1 ? 6 : clamp(cam.x, half - .3, 12.3 - half); }
  V.toHouse = (px, py) => ({ x: cam.x + (px - W / 2) / cam.k, y: 6.2 - (py - cam.sky) / cam.k });
  V.toScreen = (x, y) => [W / 2 + (x - cam.x) * cam.k, cam.sky + (6.2 - y) * cam.k];
  const toS = V.toScreen;

  // ---------- fallback without WebGL: the same tones as two finished pictures and a coarse map of the light
  function plainWalls(src, s = .5) {
    const w = round(src.width * s), h = round(src.height * s), out = {}; const [c, x] = new2d(w, h); x.drawImage(src, 0, 0, w, h); const d = x.getImageData(0, 0, w, h);
    for (const n of ['night', 'lamp', 'moon']) { const T = TONES[n].map(q => rgb(q).map(v => v * 255)), I = rgb(INK).map(v => v * 255), [cc, y] = new2d(w, h), o = y.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i] / 255, gr = d.data[i + 1] / 255, b = d.data[i + 2] / 255; for (let k = 0; k < 3; k++) { const v = mix(mix(T[0][k], T[1][k], r), mix(T[2][k], T[3][k], r), b); o.data[i + k] = mix(v, I[k], gr); } o.data[i + 3] = 255; } y.putImageData(o, 0, 0); out[n] = cc; }
    out.key = ''; const G = 20; out.maps = ['lamp', 'moon'].map(() => new2d(ceil(WALL.w * G), ceil(WALL.h * G))); out.lit = ['lamp', 'moon'].map(() => new2d(w, h)); out.G = G; return out;
  }
  function drawPlain(w, shadows) {
    const x = V.lost ? g : glCanvas.getContext('2d'); if (!x || !flat) return; const cv = x.canvas, S = cv.width / W, k = cam.k * S, [ox, oy] = toS(WALL.x, WALL.y + WALL.h); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = F.SKY; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = F.EARTH; x.fillRect(0, toS(0, 0)[1] * S, cv.width, cv.height);
    const key = w.lamps.map(l => +l.on).join('') + round(w.moon * 4) + round(w.cart.x * 20); if (key !== flat.key) { flat.key = key;
      flat.maps.forEach(([c, m], n) => { const im = m.createImageData(c.width, c.height); for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const X = WALL.x + (i + .5) / flat.G, Y = WALL.y + WALL.h - (j + .5) / flat.G; if (X < 0 || X > 12 || Y < 0 || Y > 6.2) continue; const E = n ? moonLux(H, X, Y, w.cart.x, w.moon) : w.lamps.reduce((a, l) => a + (l.on ? lux(H, l, X, Y, 0, w.cart.x) : 0), 0); im.data[(j * c.width + i) * 4 + 3] = 255 * min(1, 1.3 * E / (E + 1.4)); } m.putImageData(im, 0, 0); const [d, y] = flat.lit[n]; y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, d.width, d.height); y.drawImage(c, 0, 0, d.width, d.height); y.globalCompositeOperation = 'source-in'; y.drawImage(n ? flat.moon : flat.lamp, 0, 0); }); }
    for (const c of [flat.night, flat.lit[0][0], flat.lit[1][0]]) x.drawImage(c, ox * S, oy * S, WALL.w * k, WALL.h * k);
    if (shadows.length) { const im = mg.getImageData(0, 0, N, N), d = im.data, B = 4, K = mr.s / N, [mx, my] = toS(mr.x, mr.y + mr.s); // the mask becomes ink where the lamp holds, a veil where it is pale
      for (let j = 0; j < N; j += B) for (let i = 0; i < N; i += B) { const X = mr.x + (i + B / 2) * K, Y = mr.y + mr.s - (j + B / 2) * K; let a = [0, 0, 0]; if (d[(j * N + i) * 4] | d[(j * N + i) * 4 + 1] | d[(j * N + i) * 4 + 2] | d[((j + 3) * N + i + 3) * 4] | d[((j + 3) * N + i + 3) * 4 + 1] | d[((j + 3) * N + i + 3) * 4 + 2]) a = shadows.map(s => { const k = strength(H, w.lamps, s.i, X, Y, w.cart.x, w.moon, w.man.torch); return k <= .045 ? 0 : !s.lead ? .3 : k >= HOLD ? 1 : .6; });
        for (let y = j; y < j + B; y++) for (let x = i; x < i + B; x++) { const o = (y * N + x) * 4; d[o + 3] = max(d[o] * a[0], d[o + 1] * (a[1] || 0), d[o + 2] * (a[2] || 0)); d[o] = 9; d[o + 1] = 8; d[o + 2] = 24; } }
      ink ||= new2d(N, N); ink[1].putImageData(im, 0, 0); x.drawImage(ink[0], mx * S, my * S, mr.s * k, mr.s * k); }
    const T = w.man.torch; if (T.on && A.net < .9) { const [tx, ty] = toS(T.x, T.y); x.fillStyle = TONES.torch[0]; x.beginPath(); x.arc(tx * S, ty * S, T.r * k, 0, 7); x.fill(); }
  }
  let ink;

  // ---------- shadows of the bat, one per burning lamp; the leading one is the count with arms
  const mr = { x: 0, y: 0, s: 4 };
  function headroom(w, l, x, y, h) { let r = 0; while (r < .3 * h && lux(H, l, x, y + r + .04, 0) > 0) r += .04; return r; }
  function shadowList(w) {
    const b = w.bat, out = []; if (b.mode === 'coffin' || b.mode === 'caught') return out;
    w.lamps.forEach((l, i) => {
      if (!l.on) return; const lead = i === w.lead, fl = l.y < 3.1 || l.id === 'leuchter' ? 0 : H.slab.y1;
      if (lead) { const h0 = max(.5, w.head.y - fl), room = headroom(w, l, w.head.x, w.head.y, h0), cutTop = max(0, .2 * h0 - room), h = h0 - cutTop; out.unshift({ i, l, lead, x: w.head.x, y: fl + h, fl, h, u: h / F.FLOOR, ear: clamp((room + cutTop - .13 * h0) / (.13 * h0), 0, 1) }); return; }
      if (b.z >= l.z - .15 || !lux(H, l, b.x, b.y, b.z)) return; const s = l.z / (l.z - b.z), x = l.x + (b.x - l.x) * s, y = l.y + (b.y - l.y) * s, h = y - fl; if (h < .5 || s > 12) return; out.push({ i, l, x, y, fl, h, u: h / F.FLOOR, ear: 1 });
    }); return out.slice(0, 3);
  }
  const fistSize = s => clamp(s.u * .8, 1, 2.6); let armNow = null;
  function drawMask(w, list) {
    let x0 = 99, x1 = -99, y0 = 99, y1 = -99; for (const s of list) { x0 = min(x0, s.x - .62 * s.h); x1 = max(x1, s.x + .62 * s.h); y0 = min(y0, s.fl - .02); y1 = max(y1, s.y + .32 * s.h); if (s.lead && w.arm.out > 0) { x0 = min(x0, w.arm.x - .3 * s.h); x1 = max(x1, w.arm.x + .3 * s.h); y1 = max(y1, w.arm.y + .3 * s.h); } }
    const half = W / 2 / cam.k + .1; x0 = max(x0, cam.x - half); x1 = min(x1, cam.x + half); y1 = min(y1, 6.3); mr.s = max(1, ceil(max(x1 - x0, y1 - y0) * 4) / 4) + .02; const tx = mr.s / N; mr.x = floor(x0 / tx) * tx; mr.y = floor(y0 / tx) * tx;
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = 'source-over'; mg.fillStyle = '#000'; mg.fillRect(0, 0, N, N); const K = N / mr.s;
    list.forEach((s, n) => {
      const u = s.u * K, [col, cut] = chans[n]; mg.setTransform(u, 0, 0, u, (s.x - mr.x) * K, N - (s.y - mr.y) * K); let arm = null; const a = w.arm;
      if (s.lead && a.out > .02) arm = { out: a.out, side: a.side, x: (a.x - s.x) / s.u, y: (s.y - a.y + (A.grip >= 1 ? .055 * fistSize(s) : 0)) / s.u, grip: A.grip };
      if (s.lead) armNow = arm; const shock = A.shock > 0, look = lookAt(w, s); F.count(mg, col, cut, { lean: s.lead ? A.lean : 0, sway: A.pt * 2.2, flap: sin(A.pt * 13) * .8, ear: s.ear * (shock ? .75 : 1) * (s.lead && A.bump > .12 ? .1 : 1), open: s.lead ? eyesOpen() : .9, plain: !s.lead, look, mood: shock ? 'oh' : w.over === 'worn' || w.held && w.held !== 'cart' ? 'grin' : 'smirk', arm });
    });
  }
  const eyesOpen = () => A.open * (blink(A.pt, 1) ? .08 : 1) * (A.shock > 0 ? 1.35 : 1) * (A.bump > .2 ? .12 : 1);
  const blink = (t, seed) => { const k = floor(t / 2.7), p = t / 2.7 - k; return p > .3 + rnd(k, seed) * .6 && p < .345 + rnd(k, seed) * .6; };
  function lookAt(w, s) { let tx = null, ty = 0, d = 3.2; if (w.arm.reach && w.arm.out > .1) { tx = w.arm.x; ty = w.arm.y; } else if (w.man.torch.on && hypot(w.man.x - s.x, w.man.y + 1 - s.y) < 4) { tx = w.man.x; ty = w.man.y + 1.2; } else for (const id in w.things) { const o = w.things[id], q = hypot(o.x - s.x, o.y - s.y); if (q < d && !['lock', 'hand', 'caretaker'].includes(o.at)) { d = q; tx = o.x; ty = o.y; } } if (tx === null) return [clamp(A.lean * 3, -1, 1), 0]; const l = hypot(tx - s.x, ty - s.y) || 1; return [(tx - s.x) / l, -(ty - s.y) / l]; }

  // ---------- one picture
  V.draw = (w, dt = 0, { ghost = null, intro = null } = {}) => { if (!w) return; { const n = performance.now(), d = n - pace.last; pace.last = n; if (d < 250) pace.avg += (d - pace.avg) * .06; } if (A.tour !== null && !(intro === 0)) A.tour += dt; V.lastWorld = w; animate(w, dt); camera(w, dt); picture(w, ghost, intro); };
  V.still = (w, { tour = false } = {}) => { A.parts.length = 0; A.bump = 0; A.badge = -1; A.nope = A.wob = A.fist = A.hm.t = A.need = 0; A.hit = {}; A.peek = null; A.tour = tour && tall ? 0 : null; A.tw = { x: w.want.x, y: w.want.y }; A.shake = A.shock = A.lean = A.vx = A.show = 0; A.open = 1; A.hx = null; A.pops.fill(0); A.swing.fill(0); w.lamps.forEach((l, i) => A.was[i] = l.on); A.t = A.pt = 2; animate(w, Infinity); camera(w, Infinity); picture(w); };
  function animate(w, dt) {
    const real = dt === Infinity ? 0 : dt; A.t += real; if (A.t - A.pt >= 1 / 12) A.pt = floor(A.t * 12) / 12;
    const hx = w.lead >= 0 ? w.head.x : w.bat.x; if (A.hx !== null && real > 0 && abs(hx - A.hx) < 1) A.vx = ease(A.vx, clamp((hx - A.hx) / real, -3, 3), 9, real); A.hx = hx; if (real && A.pt !== A.pose) { A.pose = A.pt; A.lean = clamp(A.vx * .11, -.3, .3) - (A.bump > .1 ? A.side * .16 * sin(A.bump * 22) : 0); }
    w.lamps.forEach((l, i) => { if (l.on !== A.was[i]) { A.was[i] = l.on; if (l.on) { A.pops[i] = 1; A.open = 0; } A.swing[i] = 1; } A.pops[i] = max(0, A.pops[i] - real * 3); A.swing[i] = max(0, A.swing[i] - real * .9); });
    if (w.lead >= 0) A.open = min(1, A.open + real * 2.6 * (A.pops.some(p => p > .3) ? .2 : 1)); A.shock = max(0, A.shock - real); A.bump = max(0, A.bump - real); for (const k of ['nope', 'wob', 'fist', 'need']) A[k] = max(0, A[k] - real); A.hm.t = max(0, A.hm.t - real); for (const k in A.hit) A.hit[k] = max(0, A.hit[k] - real); if (A.peek && (A.peek.t -= real) <= 0) A.peek = null;
    { const h = w.held && w.lead >= 0 ? 1 : 0; if (dt === Infinity) A.grip = h; else if (!h) A.grip = 0; else if (A.pt === A.pose && A.gp !== A.pt) { A.gp = A.pt; A.grip = min(1, A.grip + .5); } } // open, closing, closed
    const done = w.locks.schlossStern && w.locks.schlossMond, lid = w.bat.mode === 'coffin' ? clamp(((w.tm || 0) - .4) / .7, 0, 1) : w.over === 'won' ? 1 : done ? 0 : 1; A.caseOpen = ease(A.caseOpen, done && w.bat.mode !== 'coffin' ? 1 : 0, 5, dt); A.lid = w.bat.mode === 'coffin' ? lid : ease(A.lid, lid, 4, dt);
    if (A.cartX !== null) A.roll += (w.cart.x - A.cartX) / .07; A.cartX = w.cart.x; A.net = w.man.mode === 'catch' ? (dt === Infinity ? 2 : min(2, A.net + real * 3)) : 0; A.shake = calm ? 0 : max(0, A.shake - real * 3);
    for (const p of A.parts) { p.age += real; p.x += (p.vx || 0) * real; p.y += (p.vy || 0) * real; if (p.g) p.vy -= p.g * real; } A.parts = A.parts.filter(p => p.age < p.life);
    if (w.lead >= 0) A.last = { x: w.head.x, y: w.head.y, h: w.h || 1, floor: w.floor };
  }
  function camera(w, dt) {
    const lead = w.lead >= 0, b = w.bat, giant = lead && w.lamps[w.lead].id === 'leuchter', h = giant ? w.h : 0, x = lead ? w.head.x : b.x;
    // what has to be seen: head and bat with room around them; with a key in the giant's hand also both locks and the coffin
    const pad = lead ? min(.5, .3 * w.h) : .5; let lo = min(x - pad, b.x - .5), hi = max(x + pad, b.x + .5), far = max(base * mix(1, .6, clamp((h - 2.3) / 2.5, 0, 1)), min(base, W / 6.7));
    if (giant && w.h > 1.8 && w.head.x > 6.3 && (w.held === 'stern' || w.held === 'mond' || (w.turning?.id || w.arm.reach || '').startsWith('schloss'))) { hi = max(hi, H.coffin.x1 + .45); far = min(far, W / (hi - lo)); }
    far = max(base * .56, min(far, max(base * .56, W / (hi - lo)))); cam.k = ease(cam.k, far, 2.6, dt);
    const half = W / 2 / cam.k, dead = half / 3; let to = cam.x; if (dt !== Infinity) A.show = max(0, A.show - dt);
    if (dt === Infinity) to = x; else if (A.show && w.lamps[2].on) to = 6; /* the chandelier has its moment */ else if (x > cam.x + dead) to = x - dead; else if (x < cam.x - dead) to = x + dead;
    to = hi - lo > 2 * half ? clamp(x, hi - half, lo + half) : clamp(to, hi - half, lo + half); to = clamp(to, half - .3, max(half - .3, 12.3 - half));
    if (A.tour !== null && dt !== Infinity && (lead || (b.mode !== 'fly' && b.mode !== 'hang') || hypot(w.want.x - A.tw.x, w.want.y - A.tw.y) > .2 || A.tour > TOUR)) A.tour = null; // whoever acts has seen enough
    if (A.tour !== null) { const p = clamp((A.tour - .4) / (TOUR - .4), 0, 1), e = p * p * (3 - 2 * p); cam.x = mix(clamp(w.les ? w.les.x : 9.7, half - .3, 12.3 - half), to, calm ? +(p > .5) : e); } else cam.x = ease(cam.x, to, 5, dt); V.touring = A.tour !== null; frame();
  }
  const TOUR = 2.6; let wears = []; V.wear = ids => { wears = ids; };
  function picture(w, ghost, intro) {
    if (intro === true) intro = w.lamps.some(l => l.on) ? 1 : clamp(w.clock / 4 - .2, 0, .55); const dark = intro === null || intro === false || intro === undefined ? 1 : intro, list = shadowList(w), b = w.bat; armNow = null; if (list.length) drawMask(w, list);
    if (gl && !V.lost) {
      const K = glCanvas.width / W; gl.viewport(0, 0, glCanvas.width, glCanvas.height); if (list.length) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, maskC); }
      const o = V.toHouse(0, Hh), px = 1 / (cam.k * K); gl.uniform4f(U.uCam, o.x, o.y, px, 1.7 / cam.k); gl.uniform4f(U.uMR, list.length ? mr.x : -99, mr.y, 1 / mr.s, clamp(.5 * N / mr.s * px, .06, .34));
      const L = [], C = [], P = []; w.lamps.forEach((l, i) => { L.push(l.x, l.y, l.z, l.on ? l.cd : 0); const n = list.findIndex(s => s.i === i); C.push(+(n === 0), +(n === 1), +(n === 2)); const p = A.pops[i]; P.push(p > .75 ? 1.15 : p > .55 ? .35 : p > .4 ? .95 : p > .3 ? .6 : 1); });
      gl.uniform4fv(U.uL, L); gl.uniform3fv(U.uCh, C); gl.uniform4fv(U.uPow, P); { const q = glK < 1 ? .62 : 1; gl.uniform4f(U.uDens, 42 * q, 42 * q, 60 * q, 42 * q); } const T = w.man.torch; gl.uniform4f(U.uT, T.x, T.y, T.r, T.on && A.net < .9 ? 1 : 0); gl.uniform3f(U.uM, w.moon, w.cart.x, dark); gl.uniform4f(U.uB, b.x, b.y, b.mode === 'coffin' ? 0 : 1, list.length ? .02 * list[0].u : .02); gl.uniform4fv(U.uLead, w.lamps.map((l, i) => +(!!list[0]?.lead && list[0].i === i))); gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (!V.lost) drawPlain(w, list);
    front(w, list, ghost, dark);
  }

  // ---------- everything in front of the wall
  function front(w, list, ghost, dark) {
    const k = cam.k * dpr, t = A.pt, b = w.bat, sx = A.shake ? sin(A.t * 70) * A.shake * 3 : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, inkCanvas.width, inkCanvas.height); if (V.lost) drawPlain(w, list); g.setTransform(1, 0, 0, 1, 0, 0); sky(w); g.setTransform(1, 0, 0, 1, 0, 0);
    { const f = F.FRONT, x0 = max(f.x0, cam.x - W / 2 / cam.k), x1 = min(f.x1, cam.x + W / 2 / cam.k), top = min(f.y1, V.toHouse(0, 0).y), bot = max(f.y0, V.toHouse(0, Hh).y), [X, Y] = toS(x0, top), all = () => g.drawImage(frontC, (x0 - f.x0) * frontK, (f.y1 - top) * frontK, (x1 - x0) * frontK, (top - bot) * frontK, X * dpr, Y * dpr, (x1 - x0) * k, (top - bot) * k), s = list[0]?.lead && list[0];
      if (s && s.x > 4 && s.x < 8) { const [fx, fy] = toS(s.x, s.y - .02 * s.h), face = r => { g.save(); g.beginPath(); if (r) g.rect(0, 0, inkCanvas.width, inkCanvas.height); g.ellipse(fx * dpr, fy * dpr, .12 * s.h * k, .15 * s.h * k, 0, 0, 7); g.clip('evenodd'); all(); g.restore(); }; face(true); g.globalAlpha = .12; face(false); g.globalAlpha = 1; } else all(); } // the stairs never cross out his face
    const [ox, oy] = toS(0, 0); g.setTransform(k, 0, 0, k, (ox + sx) * dpr, oy * dpr); // from here on metres, y down
    const on = id => w.lamps.find(l => l.id === id).on, lead = w.lead >= 0 ? w.lamps[w.lead] : null, call = (A.t * .8) % 1, held = w.held, open = w.locks.schlossStern && w.locks.schlossMond, H0 = lead ? w.head : null;
    clocks(w); const seen = x => abs(x - cam.x) < W / 2 / cam.k + 1.2;
    // coffin, locks, hooks, box
    if (seen(9.7)) { const c = H.coffin, lit = on('leuchter'); at(g, c.x0, -c.y0, 1, () => { F.coffin(g, c.x1 - c.x0, c.y1 - c.y0, { open: A.caseOpen, lid: A.lid, inside: b.mode === 'coffin', lit, glow: open }); if (open && b.mode !== 'coffin' && b.mode !== 'toCoffin') ring(1.12, -.72, .55 + call * .35, 1 - call); });
      for (const l of H.locks) if (l.id !== 'kasten' && A.caseOpen < .3 && A.lid > .7) F.lock(g, l.id, l.x, -l.y, w.locks[l.id], w.turning?.id === l.id ? w.turning.p : 0, held === l.thing && !w.turning ? call || .01 : dark < 1 ? call : 0); }
    for (const h of H.hooks) if (seen(h.x)) { const s = w.lead === 2 && list[0], over = s && abs(h.x - s.x) < .2 * s.h && h.y < s.y + .1 * s.h; if (over && hypot(h.x - s.x, h.y - s.y) < .17 * s.h) continue; g.globalAlpha = over ? .28 : 1; F.hook(g, h.x, -h.y, !over && held && held !== 'cart' && held !== 'hebel' && w.free !== held && !Object.values(w.things).some(o => o.at === h.id) ? call || .01 : 0); g.globalAlpha = 1; } // the giant's shadow lies on the hooks too
    { const l = H.locks[0], full = w.locks.kasten; F.leverBox(g, l.x, -l.y, full, { down: full && !on('leuchter'), call: held === 'hebel' || (full && !on('leuchter') && on('kammer')) ? call || .01 : 0 }); }
    if (seen(w.cart.x)) at(g, w.cart.x, -H.cart.floor, 1, () => F.cart(g, H.cart, on('biblio'), A.roll, w.lead === 3 && held !== 'cart' && w.moon > 0 ? call || .01 : 0));
    if (seen(2.3)) F.outlined(g, () => { const c = H.cart, X = c.max + c.w; g.beginPath(); g.moveTo(X + .015, -c.floor); g.lineTo(X + .015, -c.floor - .1); g.lineTo(X + .22, -c.floor); g.closePath(); }, '#4a4590', .012, .01, F.LILAC); // stop for the cart
    if (armNow && lead && w.arm.k >= HOLD && min(w.arm.x, list[0].x) < w.cart.x + H.cart.w + .15 && w.arm.y > H.cart.floor && w.arm.y < H.cart.floor + H.cart.h + .3) { const c = H.cart; g.save(); g.beginPath(); g.rect(w.cart.x - .03, -c.floor - c.h - .03, c.w + .2, c.h + .1); g.clip(); at(g, list[0].x, -list[0].y, list[0].u, () => { for (const [q, e] of [[LILAC, .014 / list[0].u], [INK, 0]]) { g.fillStyle = g.strokeStyle = q; g.lineWidth = e * 2; g.lineJoin = 'round'; F.reachOut(e ? edged(g) : g, armNow, A.lean, A.pt * 2.2); } }); g.restore(); } // his arm falls on the trolley too
    // rays that tie the shadow to the bat
    if (lead && list[0]?.lead && w.ready !== false) { const s = list[0]; g.lineCap = 'round'; for (const q of [-1, 1]) { const gr = g.createLinearGradient(lead.x, -lead.y, s.x + q * .262 * s.u, -(s.y + .085 * s.u)); gr.addColorStop(0, 'rgba(255,241,207,.95)'); gr.addColorStop(1, 'rgba(255,241,207,.25)'); g.strokeStyle = gr; g.lineWidth = 1.7 / cam.k; g.beginPath(); g.moveTo(lead.x, -lead.y + .05); g.lineTo(s.x + q * .262 * s.u, -(s.y + .085 * s.u)); g.stroke(); } }
    { const T = w.man.torch; if (T.on && A.net < .9 && b.mode !== 'coffin' && hypot(b.x - T.x, b.y - T.y) < T.r) { g.save(); g.beginPath(); g.arc(T.x, -T.y, T.r, 0, 7); g.clip(); g.fillStyle = INK; at(g, b.x, -b.y, 1.25, () => F.batShape(g, sin(A.pt * 20))); g.restore(); } } // the torch throws the shadow of the bat herself: seen
    if (w.moon < 1) { const q = H.moon; g.fillStyle = `rgba(15,14,42,${((1 - w.moon) * .8).toFixed(2)})`; g.fillRect(-.2, -q.y1, .12, q.y1 - q.y0); }
    // his clothes, as far as he has them: on the wall like he is, and gone where he is too pale to hold anything
    if (list[0]?.lead) { const s = list[0], k = strength(H, w.lamps, w.lead, s.x, s.y, w.cart.x, w.moon, w.man.torch), l = wears.filter(id => id !== w.les?.id); if (w.over === 'worn') l.push(w.les.id); if (l.length && k > .15) { g.globalAlpha = clamp((k - .15) / .3, 0, 1) * (A.bump > .2 ? .5 : 1); at(g, s.x, -s.y, s.u, () => F.wearing(g, l, A.lean)); g.globalAlpha = 1; } }
    // things
    for (const id in w.things) { const o = w.things[id]; if (o.at === 'lock' || o.at === 'worn' || !seen(o.x)) continue; const hand = o.at === 'hand', tw = A.swingT[id] ||= { a: 0, v: 0, x: o.x }, near = lead && !held && hypot(o.x - w.head.x, o.y - w.head.y) < 2.6; let rot = 0, s = 1;
      if (w.turning && w.turning.id !== 'kasten' && hand) continue; if (hand) rot = clamp(-A.vx * .16, -.5, .5) + sin(t * 3) * .06; else if (o.at === 'fall') rot = A.t * 9; else if (o.at === 'floor') rot = 1.35; else if (o.at[0] === 'H') rot = sin(t * 1.3 + o.x) * .05; else if (o.at === 'caretaker') { s = .62; rot = .5; }
      if (id === w.les?.id) { if (w.dress) { const c = CLOTHES[id], q = clamp(w.dress.p / .7, 0, 1), e = q * q * (3 - 2 * q), u = w.h / F.FLOOR; F.thing(g, id, o.x, -o.y, { rot: mix(0, c.rot, e) + sin(e * PI) * .5, s: mix(1, c.s * u, e) }); } else F.thing(g, id, o.x, -o.y, { rot: o.at === 'caretaker' ? .3 : rot, s: o.at === 'caretaker' ? .8 : 1 + .06 * sin(t * 5), glow: o.at === 'caretaker' ? 0 : call || .01 }); continue; } // what this night is about calls all the time
      if (A.hit[id] > 0) rot += sin(A.t * 22) * A.hit[id] * .5; const hangs = o.at[0] === 'H' || o.at === 'board' || (o.at === 'place' && id !== 'hebel'); F.thing(g, id, o.x, -o.y - (o.at === 'floor' ? -.17 : 0), { rot, s, glow: near && !hangs * 0 && o.at !== 'fall' && o.at !== 'caretaker' ? call || .01 : 0 }); }
    if (held && list[0]?.lead && A.grip >= 1 && w.arm.k >= HOLD && !w.turning && !(w.dress?.p > .75) && w.over !== 'worn') F.fist(g, w.arm.x, -w.arm.y, fistSize(list[0]), w.arm.side);
    if (w.turning) { const l = H.locks.find(q => q.id === w.turning.id), box = l.id === 'kasten', p = w.turning.p, r = box ? .42 : .31; // the key comes from below, so that star or moon stay visible above it
      if (!box && held) { F.thing(g, held, l.x, -l.y + .24, { s: .62, rot: PI + sin(p * PI) * .5 }); if (list[0]?.lead) F.fist(g, l.x, -l.y + .27, 1.05, w.arm.side); }
      g.lineCap = 'round'; for (const [c, e] of [[INK, .1], [CREAM, .055]]) { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); g.arc(l.x, -l.y, r, -PI / 2, -PI / 2 + max(.05, p) * 6.283); g.stroke(); } }
    // eyes of a pale count
    if (list[0]?.lead) { const s = list[0], k = strength(H, w.lamps, w.lead, s.x, s.y, w.cart.x, w.moon, w.man.torch); if (k < HOLD && k > .045) at(g, s.x, -s.y, s.u, () => F.eyes(g, { open: eyesOpen(), look: lookAt(w, s), lean: A.lean })); }
    for (const id in A.hit) if (A.hit[id] > 0 && id === 'kasten') ring(H.locks[0].x, -H.locks[0].y, .3 + (.9 - A.hit[id]) * .3, A.hit[id]); if (A.need > 0) { F.wantedHand(g, H.locks[0].x - .46 + .06 * sin(A.pt * 6), -H.locks[0].y, 1.7 * min(1, A.need * 4)); }
    if (A.peek) { const q = A.peek, l = sin(q.t * 5); at(g, q.x, -q.y + q.h * .02, q.h * .92, () => { for (const e of [-1, 1]) { g.fillStyle = F.CREAM; g.beginPath(); g.ellipse(e * .05, -.07, .04, .032, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(e * .05 + l * .018, -.07, .016, 0, 7); g.fill(); } }); }
    // lamps
    const dir = w.man.dir, m = w.man; w.lamps.forEach((l, i) => { if (!seen(l.x)) return; const h = H.lamps[i], sw = sin(A.t * 7) * A.swing[i] * .16, pull = m.mode === 'switch' && m.goal && m.goal.lamp === i, hang = (b.mode === 'knob') && w.goalTap?.lamp === i;
      if (h.knob) { let kx = h.knob.x - l.x, ky = l.y - h.knob.y; if (pull) { kx = m.x + dir * .3 - l.x; ky = l.y - m.y - 1.62; } else if (hang) ky += .05 + sin(min(1, (w.tm || 0) / .35) * PI) * .1; else kx += sin(A.t * 5) * A.swing[i] * .1; const nearest = !w.lamps.some(q => q.on) && abs(l.x - b.x) < 2.2 && abs(l.y - b.y) < 2.2 && b.mode !== 'toKnob'; g.save(); g.translate(l.x, -l.y); F.cord(g, kx, ky, nearest || (dark < 1 && i === 0 && !l.on) ? call || .01 : 0, l.on); g.restore(); }
      at(g, l.x, -l.y, 1, () => (h.box ? F.chandelier : F.lamp)(g, { on: l.on, pop: A.pops[i], swing: sw, hot: !l.on && i === 0 && dark < 1 })); });
    caretaker(w, on);
    // bat
    if (ghost?.bat) { g.globalAlpha = .4; F.bat(g, ghost.bat.x, -ghost.bat.y, SPAN, { flap: sin(A.t * 20), dim: true }); g.globalAlpha = 1; }
    if (b.mode === 'caught' ) { const [nx, ny] = F.netAt(A.net), inNet = A.net > .9, q = inNet ? 1 : clamp((A.net - .6) / .3, 0, 1) ** 2; F.bat(g, mix(b.x, m.x + dir * nx, q), mix(-b.y, -m.y + ny, q), SPAN, { flap: sin(A.t * 30), mood: 'oh', tilt: sin(A.t * 17) * .3 }); if (inNet) at(g, m.x + dir * nx, -m.y + ny, 1, () => F.netFront(g)); }
    else if (b.mode !== 'coffin') batNow(w);
    effects(w); if (tall) badge(w);
  }
  /** The same context, but every filled shape also gets a rim. */
  const edged = c => new Proxy(c, { get: (t, k) => k === 'fill' ? () => { t.fill(); t.stroke(); } : typeof t[k] === 'function' ? t[k].bind(t) : t[k], set: (t, k, v) => { t[k] = v; return true; } });
  const ring = (x, y, r, a) => { g.strokeStyle = `rgba(255,205,40,${(.85 * a).toFixed(3)})`; g.lineWidth = .03; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  function batNow(w) {
    const b = w.bat, t = A.pt, size = max(SPAN, 24 / cam.k), up = clamp(b.vy || 0, -2, 2), sp = hypot(b.vx || 0, b.vy || 0), scared = w.man.sees === 'bat' || w.man.alarm > .5 || A.nope > 0, bl = blink(t, 5), wob = A.nope > 0 ? sin(A.t * 26) * .45 * min(1, A.nope * 2) : A.wob > 0 ? sin(A.t * 20) * A.wob : 0; let lx = 0, ly = 0; if (w.lead >= 0) ly = .6; else { let d = 9; for (const id in w.things) { const o = w.things[id], q = hypot(o.x - b.x, o.y - b.y); if (q < d) { d = q; lx = (o.x - b.x) / q; ly = (b.y - o.y) / q; } } } if (scared) { const q = hypot(w.man.x - b.x, w.man.y + 1.4 - b.y) || 1; lx = (w.man.x - b.x) / q; ly = (b.y - w.man.y - 1.4) / q; }
    if (b.mode === 'hang') return F.bat(g, b.x, -b.y - .15 + .01, size * 1.25, { hang: 1, blink: bl, look: [lx, ly], tilt: sin(t * 1.6) * .07 + wob, mood: scared ? 'oh' : 'smirk' });
    if (b.mode === 'knob') return F.bat(g, b.x, -b.y - .1 + .06, size * 1.1, { hang: 1, tilt: sin(A.t * 14) * .3, look: [0, 1], mood: 'happy' });
    const f = floor((A.t * (9 + min(5, sp * 2) + up)) * 1) , flap = [-.75, .1, .95, .3][((f % 4) + 4) % 4]; F.bat(g, b.x, -b.y + flap * .02, size, { flap, tilt: clamp((b.vx || 0) * .09, -.35, .35) + wob, look: [lx, ly], blink: bl, mood: scared ? 'oh' : 'smirk' });
  }
  function clocks(w) { // clock in the stairwell and on the kitchen wall show the time of the night
    const m = w.clock, hm = m / 60 * PI / 6, mm = m / 60 * PI * 2; for (const [x, y, r] of [[6.42, 1.33, .15]]) { g.lineCap = 'round'; for (const [c, e] of [[INK, .022]]) { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); g.moveTo(x, -y); g.lineTo(x + sin(mm) * r * .82, -y - cos(mm) * r * .82); g.moveTo(x, -y); g.lineTo(x + sin(hm) * r * .52, -y - cos(hm) * r * .52); g.stroke(); } }
  }
  function sky(w) {
    const hy = cam.sky - .3 * cam.k; const K = dpr; g.setTransform(K, 0, 0, K, 0, 0); g.fillStyle = '#b9b4e6'; for (let i = 0; i < 46; i++) { const x = ((rnd(i, 1) * 1.3 * max(W, 500) - cam.x * 7) % (W + 20) + W + 20) % (W + 20) - 10, y = rnd(i, 2) * (cam.sky - 4), s = (rnd(i, 3) > .8 ? 2.2 : 1.2) * (sin(A.pt * (1 + rnd(i, 4) * 2) + i) > .92 ? .4 : 1); g.globalAlpha = .35 + rnd(i, 5) * .55; g.fillRect(x, y, s, s); } g.globalAlpha = 1;
    const strip = (W - 12.6 * cam.k) / 2, side = strip > 50 && hy < 60, top = cam.sky - .44 * cam.k; if (!side && top < 26) return; // a low sky: the moon hangs beside the house, or nowhere
    const r = side ? clamp(strip * .26, 14, 24) : clamp(min(hy * .24, top * .38), 9, 30), x = side ? strip * .5 : W * .3 - (cam.x - 2) * 4, y = side ? max(92, Hh * .3) : clamp(hy * .42, r + 4, 120); g.save(); g.translate(x, y); g.scale(r, r); if (side) { g.beginPath(); g.rect(-x / r, -9, (strip - .35 * cam.k) / r, 18); g.clip(); } g.fillStyle = '#c9dcf2'; g.strokeStyle = INK; g.lineWidth = .1; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.fillStyle = '#96bee1'; g.beginPath(); g.arc(0, 0, 1, -1.2, 1.9); g.quadraticCurveTo(.55, .3, .36, -.93); g.fill(); for (const [a, c, d] of [[-.35, -.3, .2], [.1, .35, .14], [-.45, .4, .11], [.25, -.45, .1]]) { g.beginPath(); g.arc(a, c, d, 0, 7); g.fill(); }
    const cl = (dx, a, s) => { g.save(); g.translate(dx, .15); g.scale(s, s); g.globalAlpha = a; g.fillStyle = '#2b2760'; g.beginPath(); g.moveTo(-1.9, .55); g.quadraticCurveTo(-2.1, .05, -1.35, .02); g.quadraticCurveTo(-1.1, -.75, -.3, -.5); g.quadraticCurveTo(.2, -1.1, .85, -.45); g.quadraticCurveTo(1.6, -.5, 1.6, .05); g.quadraticCurveTo(2.2, .2, 1.95, .55); g.closePath(); g.fill(); g.strokeStyle = '#4a4590'; g.lineWidth = .07; g.stroke(); g.restore(); }; cl((w.moon) * 4.2 + .1, 1, 1); cl(w.moon * -5 - 3.4, .7, .8); g.restore();
  }
  function caretaker(w, on) {
    const m = w.man, t = m.torch, x = m.x, y = m.y, lit = w.lamps.some(l => l.on && lux(H, l, x, y + 1.1, .9) > 0), sit = m.mode === 'sit', ch = H.chair; if (abs(ch.x - cam.x) < W / 2 / cam.k + 1.2) { at(g, ch.x - .02, 0, 1, () => F.chair(g, on('kueche'))); }
    if (abs(x - cam.x) < W / 2 / cam.k + 2) {
      const dx = (t.x - x) * m.dir, dy = t.y - (y + .95), aim = dx > .05 ? clamp(atan2(-dy, dx), -1.35, 1.1) : dy > 1 ? -1.35 : dy < -.5 ? 1.1 : -.2, // while he turns round the light comes after him
         sg = m.goal, switching = m.mode === 'switch', lamp = switching && sg ? H.lamps[sg.lamp] : null; let reach = null;
      if (lamp) reach = lamp.knob ? [.3, -1.62] : [(H.locks[0].x - x) * m.dir, -1.2];
      if (t.on && m.mode !== 'catch') { const [hx, hy] = F.torchHand(aim), X = x + m.dir * hx, Y = y + hy, L = hypot(t.x - X, t.y - Y) || 1, nx = -(t.y - Y) / L, ny = (t.x - X) / L; const gr = g.createLinearGradient(X, -Y, t.x, -t.y); gr.addColorStop(0, 'rgba(255,251,233,.9)'); gr.addColorStop(1, 'rgba(255,251,233,.18)'); g.fillStyle = gr; for (let i = -6; i <= 6; i++) { const q = i / 6 * .97 * t.r, e = .017; g.beginPath(); g.moveTo(X, -Y); g.lineTo(t.x + nx * (q - e), -(t.y + ny * (q - e))); g.lineTo(t.x + nx * (q + e), -(t.y + ny * (q + e))); g.fill(); } }
      const T = A.pt, yw = sit ? max(0, sin(T * .37 + 1) - .82) * 5.5 : 0, gone = !w.les && !m.quiet && sit && m.alarm < .1 && !['place', 'board', 'caretaker'].includes(w.things.stern.at) && 'stern', puzzle = gone && (T % 15 > 12 || (A.hm.t > 0 && A.hm.why === 'board')), hookOk = t.on && (passed(w) || (A.hm.t > 0 && A.hm.why === 'hook' && ['stern', 'mond'].find(id => w.things[id].at[0] === 'H'))), lampGoal = m.mode === 'walk' && sg?.kind === 'light' && w.lamps[sg.lamp]?.on && abs(H.lamps[sg.lamp].x - x) < 3.4;
      g.save(); g.translate(x, -y); g.scale(m.dir, 1); F.man(g, { mode: m.mode, walk: (m.walked || 0) / .545 + (m.foot || 0), t: T, aim, torch: t.on, blink: blink(T, 9), yawn: min(1, yw), reach, fist: lampGoal || A.fist > 0, scratch: (m.mode === 'search' && sin(T * 1.7) > .1) || puzzle, net: A.net, lit, sees: !!m.sees || m.alarm > .45 }); g.restore();
      const by = -(y + (sit ? 1.95 : 2.05)); if (m.alarm > .03) { const a = m.alarm, hot = m.sees || m.mode === 'stare' || m.mode === 'catch' || sg?.kind === 'bat', s = .55 + .45 * a; at(g, x, by, s, () => sign(hot && (a > .55 || sg?.kind === 'bat') ? '!' : '?', a, hot)); } // question mark that fills up
      else if (m.mode === 'walk' && lampGoal && sin(T * 2) > -.2) at(g, x - m.dir * .1, by, 1, () => mutter(T)); else if (puzzle) thought(x + .02, by - .1, gone, false); else if (hookOk) thought(x - m.dir * .1, by - .1, hookOk, true); else if (A.hm.t > 0 && A.hm.why === 'light') at(g, x + .05, by, 1, () => mutter(T)); else if (sit && yw < .1 && !w.lamps.some((l, i) => l.on && i !== 1) && sin(T * .9) > .6) note(x, by, T); else if ((m.mode === 'walk' || m.mode === 'home') && !m.quiet && sin(T * 1.3) > -.3) note(x, by, T); // on his way he whistles as long as nothing is wrong
    }
    if (abs(ch.x - cam.x) < W / 2 / cam.k + 1.6) at(g, ch.x + .78, 0, 1, () => F.table(g, on('kueche')));
  }
  /** A key on a hook that lies in his light: in order for him, that is what hooks are for. */
  const passed = w => { const t = w.man.torch; for (const id of ['stern', 'mond']) { const o = w.things[id]; if (o.at[0] === 'H' && hypot(o.x - t.x, o.y - t.y) < t.r + .1) return id; } return null; };
  /** What he thinks: a key on its hook with a tick (fine), or an empty hook with a question mark (where is it?). */
  function thought(x, y, id, fine) { at(g, x, y, 1, () => { for (const [a, b, r] of [[-.02, .27, .035], [.03, .19, .055]]) F.outlined(g, () => { g.beginPath(); g.arc(a, b, r, 0, 7); }, CREAM, .014, 0); F.outlined(g, () => { g.beginPath(); g.ellipse(.06, -.08, .36, .24, 0, 0, 7); }, CREAM, .018, .01);
    if (fine) { F.hook(g, -.08, -.1); F.thing(g, id, -.08, -.08, { s: .62 }); g.strokeStyle = F.GREEN; g.lineWidth = .05; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(.12, -.08); g.lineTo(.19, 0); g.lineTo(.3, -.18); g.stroke(); } else { F.hook(g, -.06, -.02); at(g, .2, -.08, .8, () => sign('?', 0, false)); } }); }
  function sign(c, a, hot) { g.save(); g.lineJoin = 'round'; F.outlined(g, () => { g.beginPath(); g.moveTo(-.04, .2); g.lineTo(.03, .32); g.lineTo(.08, .19); g.arc(0, 0, .21, 1.2, 1.2 + 6); g.closePath(); }, hot ? '#d63c30' : CREAM, .02, .016, CREAM); if (!hot) { g.save(); g.beginPath(); g.arc(0, 0, .19, 0, 7); g.clip(); g.fillStyle = '#ffcd28'; g.fillRect(-.3, .2 - .4 * a, .6, .5); g.restore(); } g.strokeStyle = hot ? CREAM : INK; g.fillStyle = g.strokeStyle; g.lineWidth = .055; g.lineCap = 'round'; g.beginPath(); if (c === '!') { g.moveTo(0, -.11); g.lineTo(0, .015); } else { g.arc(0, -.055, .058, -2.9, .9); g.quadraticCurveTo(.0, .02, 0, .035); } g.stroke(); g.beginPath(); g.arc(0, .115, .03, 0, 7); g.fill(); g.restore(); }
  function mutter(T) { F.outlined(g, () => { g.beginPath(); g.moveTo(-.05, .14); g.lineTo(.02, .27); g.lineTo(.09, .13); g.ellipse(0, 0, .3, .15, 0, 1.2, 1.2 + 6); g.closePath(); }, CREAM, .016, .01); g.strokeStyle = INK; g.lineWidth = .026; g.beginPath(); for (let i = 0; i <= 16; i++) { const x = -.2 + i * .025, y = sin(i * 1.9 + floor(T * 5)) * .05 * (i % 5 ? 1 : .2); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  /** On a phone he is often outside the picture: a badge at that edge, at his height, larger as he comes nearer. */
  function badge(w) {
    const m = w.man, half = W / 2 / cam.k, off = abs(m.x - cam.x) - half, side = m.x > cam.x ? 1 : -1, up = m.mode !== 'sit', lamp = m.torch.on && abs(m.torch.x - cam.x) < half - .2, want = off > .15 && !lamp && m.x < 13 && w.over === null && V.touring !== true && (up || m.alarm > .05) ? 1 : 0; A.badge = A.badge < 0 ? want : clamp(A.badge + (want ? .12 : -.2), 0, 1); if (A.badge <= 0) return;
    const near = clamp(1.25 - off / 5, .5, 1), hot = m.sees || m.mode === 'stare' || m.goal?.kind === 'bat', K = dpr, r = (15 + 13 * near) * A.badge, [, y0] = toS(0, m.y + 1.35), x = side > 0 ? W - r - 9 : r + 9, y = clamp(y0, 80, Hh - 50) + (up ? abs(sin(A.pt * 7)) * -3 : 0); g.setTransform(K * r, 0, 0, K * r, x * K, y * K); g.lineJoin = g.lineCap = 'round';
    F.outlined(g, () => { g.beginPath(); g.arc(0, 0, 1, .42, 5.863); g.lineTo(1.32, 0); g.closePath(); if (side < 0) { g.beginPath(); g.arc(0, 0, 1, 3.5616, 2.7216 + 6.2832); g.lineTo(-1.32, 0); g.closePath(); } }, hot ? F.RED : '#565098', .09, .07);
    g.save(); g.scale(side, 1); // his cap, nose and moustache
    F.outlined(g, () => { g.beginPath(); g.arc(-.05, .12, .5, 0, 7); }, '#e9a06f', .05, 0); F.outlined(g, () => { g.beginPath(); g.moveTo(-.62, -.02); g.quadraticCurveTo(-.66, -.68, -.05, -.7); g.quadraticCurveTo(.5, -.68, .48, -.16); g.lineTo(.74, -.08); g.quadraticCurveTo(.74, .02, .5, .0); g.quadraticCurveTo(-.05, -.16, -.62, -.02); g.closePath(); }, F.BLUE, .05, 0); g.fillStyle = F.GOLD; g.beginPath(); g.arc(.2, -.4, .1, 0, 7); g.fill();
    F.outlined(g, () => { g.beginPath(); g.moveTo(-.12, .42); g.quadraticCurveTo(.12, .2, .5, .36); g.quadraticCurveTo(.3, .56, -.12, .42); g.closePath(); }, '#e9e4f2', .035, 0); F.outlined(g, () => { g.beginPath(); g.arc(.4, .18, .15, 0, 7); }, '#f0805a', .04, 0); g.fillStyle = INK; g.beginPath(); g.arc(.12, .1, .06, 0, 7); g.fill(); g.restore();
    if (m.alarm > .05 || hot) { g.setTransform(K * r * 2.6, 0, 0, K * r * 2.6, (x - side * r * .55) * K, (y - r * 1.25) * K); sign(hot ? '!' : '?', m.alarm, hot); }
  }
  function note(x, y, T) { g.save(); g.translate(x + .22 + sin(T * 2) * .05, y + .1 - ((T * .9) % 1) * .2); g.strokeStyle = g.fillStyle = F.LILAC; g.lineWidth = .022; g.beginPath(); g.moveTo(.035, 0); g.lineTo(.035, -.16); g.quadraticCurveTo(.06, -.1, .1, -.1); g.stroke(); g.beginPath(); g.ellipse(0, 0, .04, .028, -.3, 0, 7); g.fill(); g.restore(); } // he hums

  // ---------- small pictures that answer an event
  const FACES = [[2.98, 1.62, .58], [6, 4.42, 1.2], [4.86, 2.62, .7], [7.18, 5, .62]]; // ancestors on the wall: poked, they look back
  const bump = (side, x, y) => { if (A.bump > .15) return; const h = A.last?.h || 1; A.bump = .5; A.side = side; A.shake = max(A.shake, .35); add({ kind: 'burst', x: x + side * .16 * h, y, life: .4, r: .22 * h, n: 7, col: '#fff1cf' }); };
  const add = p => { if (A.parts.length < 90) A.parts.push({ age: 0, life: .6, ...p }); };
  const flits = (n, x, y, spread, up = 1) => { for (let i = 0; i < n; i++) add({ kind: 'flit', x: x + (rnd(i, A.t) - .5) * spread, y: y + (rnd(i + 9, A.t) - .5) * spread, vx: (rnd(i, A.t + 3) - .5) * 3.2, vy: up * (.4 + rnd(i, A.t + 5) * 1.8), life: .6 + rnd(i, 7) * .5, s: .1 + rnd(i, 8) * .12 }); };
  V.effect = e => {
    const x = e.x, y = e.y; switch (e.e) {
      case 'light': { const l = H.lamps.find(q => q.id === e.lamp), big = l.id === 'leuchter'; if (e.on) { add({ kind: 'burst', x: l.x, y: l.y, life: big ? .7 : .4, r: big ? 3 : 1.1, n: big ? 30 : 16, col: '#fff1cf' }); if (big) { A.shake = 1; A.show = 1.8; } } else { add({ kind: 'puff', x: l.x, y: l.y - .05, vy: .25, life: .9, s: .12 }); if (A.last) flits(big ? 14 : 8, A.last.x, A.last.floor + A.last.h * .7, A.last.h * .6); } break; }
      case 'knob': add({ kind: 'burst', x, y, life: .25, r: .3, n: 8, col: '#fff1cf' }); break;
      case 'grab': add({ kind: 'burst', x, y, life: .35, r: .42, n: 10, col: '#ffcd28' }); break;
      case 'hook': case 'board': add({ kind: 'burst', x, y, life: .4, r: .38, n: 8, col: '#ffcd28' }); break;
      case 'lock': add({ kind: 'burst', x, y, life: .6, r: .8, n: 16, col: '#ffcd28' }); A.shake = .5; break;
      case 'clang': add({ kind: 'burst', x, y: y - .15, life: .4, r: .6, n: 12, col: '#fff1cf' }); add({ kind: 'wave', x, y: y - .2, life: .8, r: 1.7 }); A.shake = .6; break;
      case 'bump': bump(e.side || e.dir || (e.x > 6 ? 1 : -1), x, y); break;
      case 'nope': A.nope = .8; A.hit[e.id] = .9; add({ kind: 'burst', x, y, life: .3, r: .3, n: 6, col: '#fff1cf' }); if (e.id === 'kasten') A.need = 2.4; break; // she has no hands
      case 'poke': if (e.id === 'bat') A.wob = .6; else if (e.id === 'graf') { A.open = 0; A.shock = max(A.shock, .7); } else if (e.id === 'man') A.fist = .9; else if (e.id) A.hit[e.id] = .9; else { const f = FACES.find(q => abs(q[0] - x) < q[2] * .5 && abs(q[1] - y) < q[2] * .6); if (f) A.peek = { x: f[0], y: f[1], h: f[2], t: 1.3 }; else add({ kind: 'puff', x, y, vy: .15, life: .5, s: .08 }); } break;
      case 'hm': A.hm = { why: e.why, t: e.why === 'light' ? 1.2 : 2.6 }; break;
      case 'chase': A.fist = 1.4; break;
      case 'fade': case 'wipe': A.shock = .9; flits(e.e === 'wipe' ? 6 : 3, x, y, .5); break;
      case 'step': add({ kind: 'puff', x, y: y + .05, vy: .1, life: .35, s: .06 }); break;
      case 'pick': add({ kind: 'burst', x, y, life: .3, r: .3, n: 6, col: '#fff1cf' }); break;
      case 'caught': A.shake = 1; add({ kind: 'burst', x, y, life: .5, r: .9, n: 14, col: '#fff1cf' }); break;
      case 'worn': A.shake = .6; add({ kind: 'burst', x, y, life: .8, r: 1, n: 20, col: '#ffcd28' }); add({ kind: 'wave', x, y, life: 1, r: 1.6 }); flits(10, x, y, .6); break;
      case 'won': add({ kind: 'wave', x: 9.8, y: 4, life: 1.4, r: 3 }); flits(14, 9.8, 4.2, 1); break;
    }
  };
  function effects(w) {
    for (const p of A.parts) { const f = p.age / p.life, x = p.x, y = -p.y; g.lineCap = 'round';
      if (p.kind === 'burst') { g.strokeStyle = p.col; g.lineWidth = .035 * (1 - f) + .008; g.globalAlpha = 1 - f * f; g.beginPath(); for (let i = 0; i < p.n; i++) { const a = i / p.n * 6.283 + p.n, r0 = p.r * (.25 + .7 * f), r1 = p.r * (.25 + .75 * Math.sqrt(f)) + .08 * (i % 2); g.moveTo(x + cos(a) * r0, y + sin(a) * r0); g.lineTo(x + cos(a) * r1, y + sin(a) * r1); } g.stroke(); }
      else if (p.kind === 'wave') { g.strokeStyle = CREAM; g.lineWidth = .02; for (const q of [0, .22]) { const r = p.r * clamp(f - q, 0, 1); if (r > 0) { g.globalAlpha = (1 - f) * .8; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } } }
      else if (p.kind === 'puff') { g.globalAlpha = (1 - f) * .7; g.strokeStyle = F.LILAC; g.lineWidth = .018; for (const q of [-1, 0, 1]) { g.beginPath(); g.arc(x + q * p.s * (1 + f), y - abs(q) * .02 - f * p.s, p.s * (.5 + f * .6), 0, 7); g.stroke(); } }
      else if (p.kind === 'flit') { g.globalAlpha = 1 - f * f; at(g, x, y, p.s * 2, () => { const fl = sin(p.age * 40 + p.x * 9); g.fillStyle = g.strokeStyle = F.LILAC; g.lineWidth = .09; g.lineJoin = 'round'; F.batShape(g, fl); g.fillStyle = INK; at(g, 0, 0, .86, () => F.batShape(g, fl)); }); }
      g.globalAlpha = 1; }
  }

  initGL(); if (!gl) { N = 256; [maskC, mg] = new2d(N, N, { alpha: false, willReadFrequently: true }); } V.gl = () => gl; V.cam = cam; V.anim = A; V.strength = (w, x, y) => w.lead < 0 ? 0 : strength(H, w.lamps, w.lead, x, y, w.cart.x, w.moon, w.man.torch); V.resize();
  Object.defineProperty(V, 'size', { get: () => [W, Hh, dpr] }); return V;
}
