// node tools/vorschau.mjs <address of the running game> - draws the picture for link previews (vorschau.png, 1200 x 630)
import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(process.argv[2]); await p.waitForTimeout(1000);
await p.evaluate(() => {
  const R = TRender, F = STIFT, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1200; c.height = 630; c.style.cssText = 'position:fixed;inset:0;z-index:99'; const w = R.hinten(0), k = 1200 / w.width, sh = 630 / k; g.drawImage(w, 0, (w.height - sh) * .5, w.width, sh, 0, 0, 1200, 630); const y = 548; F.world(0);
  F.on(g, 1, 3, q => { const l = [[-9, y], [400, y - 4], [800, y + 3], [1210, y - 1]]; F.fill(l.concat([[1210, 640], [-9, 640]]), q.K); F.line(l, 6, false, q.edge); }); const gl = g.createRadialGradient(1010, y - 80, 5, 1010, y - 80, 210); gl.addColorStop(0, '#c9ff3f88'); gl.addColorStop(1, '#c9ff3f00'); g.fillStyle = gl; g.fillRect(700, 200, 500, 430);
  g.save(); g.translate(1010, y); g.scale(7.4, 7.4); F.on(g, 1, 8, q => F.tuer(q.door || '#c9ff3f', {})); g.restore(); g.save(); g.translate(180, y + 4); g.scale(8.6, 8.6); F.on(g, 1, 4242, () => F.as(1, () => { F.troll({}); F.pupils(.8, .1); })); g.restore();
  g.save(); g.translate(250, 12); g.scale(1.95, 1.95); R.drawTitle(g, 0); g.restore(); document.body.append(c);
}); await p.screenshot({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '../vorschau.png') }); await b.close();
