// Paper engine: everything visible in the theatre is cut out of "paper" here.
import * as T from 'three';

export const F = {
  petrol: '#1d5a5c', petrol2: '#174a4e', aubergine: '#3a1f33', rot: '#e0402b', gelb: '#ffd23f', pappe: '#c99a63',
  tusche: '#17161c', creme: '#fff4dc', haut: '#eeb283', haut2: '#dfa07c', haar: '#2a1a22', blau: '#2b4a7d', blau2: '#1b2d4e',
  gips: '#e6e6dc', gips2: '#bcc6c0', gold: '#d99a1c', gruen: '#4f8a4c', knochen: '#f3e6c8'
};

let seed = 11;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = n => { seed = n; };

// One noise tile is shared by all cards: as colour grain and as bump map.
const TILE = 256;
const grain = (() => {
  const c = document.createElement('canvas'); c.width = c.height = TILE;
  const g = c.getContext('2d'), im = g.createImageData(TILE, TILE);
  for (let i = 0; i < im.data.length; i += 4) { const v = 110 + rnd() * 36 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  // long fibres
  for (let i = 0; i < 170; i++) {
    g.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)'; g.lineWidth = .6 + rnd();
    const x = rnd() * TILE, y = rnd() * TILE, a = rnd() * 6.3, l = 8 + rnd() * 22;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + rnd() * 6, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
})();
const bumpSource = new T.CanvasTexture(grain);
bumpSource.wrapS = bumpSource.wrapT = T.RepeatWrapping;

/* Paint on a canvas whose unit is one metre, origin at the bottom centre, y upwards. */
export function paint(w, h, draw, px = 130) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * px); c.height = Math.ceil(h * px);
  const g = c.getContext('2d');
  g.scale(px, px); g.translate(w / 2, h); g.scale(1, -1);
  const finish = (path, col, o) => {
    const e = o.edge ?? .05;
    g.lineJoin = 'round';
    if (e) {
      g.save(); g.translate(e * .22, -e * .5); g.strokeStyle = '#7d5a35'; g.lineWidth = e * 1.5; g.stroke(path); g.restore();
      g.strokeStyle = F.pappe; g.lineWidth = e * 1.35; g.stroke(path);
    }
    g.fillStyle = col; g.fill(path);
    if (o.shade !== 0) {
      g.save(); g.clip(path);
      const s = o.shade ?? .2, y0 = o.y0 ?? 0, y1 = o.y1 ?? h;
      const l = g.createLinearGradient(-w * .2, y1, w * .2, y0);
      l.addColorStop(0, `rgba(255,244,214,${s * .55})`); l.addColorStop(.5, 'rgba(0,0,0,0)'); l.addColorStop(1, `rgba(20,6,30,${s})`);
      g.fillStyle = l; g.fillRect(-w / 2, 0, w, h);
      g.strokeStyle = `rgba(255,255,255,${s * .5})`; g.lineWidth = .02; g.translate(.018, -.022); g.stroke(path);
      g.restore();
    }
  };
  const k = {
    g, w, h,
    // straight scissor cuts
    cut(pts, col, o = {}) {
      const j = o.jit ?? .03, p = new Path2D();
      pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0] + (rnd() - .5) * j, q[1] + (rnd() - .5) * j));
      p.closePath(); finish(p, col, o); return p;
    },
    // rounded cuts through the midpoints
    kurve(pts, col, o = {}) {
      const j = o.jit ?? .02, q = pts.map(a => [a[0] + (rnd() - .5) * j, a[1] + (rnd() - .5) * j]), p = new Path2D(), n = q.length;
      const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const s = m(q[n - 1], q[0]); p.moveTo(s[0], s[1]);
      for (let i = 0; i < n; i++) { const e = m(q[i], q[(i + 1) % n]); p.quadraticCurveTo(q[i][0], q[i][1], e[0], e[1]); }
      p.closePath(); finish(p, col, o); return p;
    },
    ell(x, y, a, b, col, o = {}) {
      const n = o.n ?? 20;
      return k.cut(Array.from({ length: n }, (_, i) => [x + a * Math.cos(i / n * 6.2832), y + b * Math.sin(i / n * 6.2832)]), col, { jit: .018, ...o });
    },
    rect(x, y, a, b, col, o) { return k.cut([[x, y], [x + a, y], [x + a, y + b], [x, y + b]], col, o); },
    line(pts, col, lw = .03) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); },
    flat(x, y, a, b, col) { g.fillStyle = col; g.fillRect(x, y, a, b); },
    dot(x, y, r, col, ry = r) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); },
    text(s, x, y, size, col = F.tusche, font = 'Bowlby', align = 'center', rot = 0) {
      g.save(); g.translate(x, y); g.scale(1, -1); g.rotate(rot); g.fillStyle = col; g.font = `${size}px ${font}`; g.textAlign = align; g.fillText(s, 0, 0); g.restore();
    }
  };
  draw(k);
  // colour grain only where paper is
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .13;
  g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, c.width, c.height);
  return c;
}

/* A card standing in the theatre: pivot at the bottom centre. */
export function card(w, h, draw, o = {}) {
  const c = paint(w, h, draw, o.px);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const b = bumpSource.clone(); b.repeat.set(w * .55, h * .55); b.needsUpdate = true;
  const geo = new T.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
  const mat = new T.MeshStandardMaterial({ map: t, roughness: .93, side: T.DoubleSide, bumpMap: b, bumpScale: o.bump ?? 1.4 });
  if (!o.solid) { mat.alphaTest = .45; mat.alphaToCoverage = true; }
  if (o.glow) { mat.emissive = new T.Color(o.glow); mat.emissiveMap = t; mat.emissiveIntensity = o.glowI ?? 1; }
  const m = new T.Mesh(geo, mat);
  m.castShadow = o.cast ?? true; m.receiveShadow = true;
  return m;
}
export const put = (parent, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); parent.add(m); return m; };
export const gruppe = (parent, x = 0, y = 0, z = 0) => put(parent, new T.Group(), x, y, z);

export function dispose(root) {
  root.traverse(m => { if (m.isMesh || m.isPoints) { m.geometry.dispose(); const a = m.material; a.map?.dispose(); a.bumpMap?.dispose(); a.dispose(); } });
}
