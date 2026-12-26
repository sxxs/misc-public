// The wardrobe on a card: the bat hangs on a rail at the ceiling and wears one thing; the other things hang beside her, upside down.
import { bat, clothes, at, CREAM, INK } from './figures.js'; import { onBat } from './geist.js';
const W = 64, H = 94; // css pixels of one place on the rail
function picture(draw) {
  const c = document.createElement('canvas'), k = Math.min(3, window.devicePixelRatio || 1); c.width = W * k; c.height = H * k; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.scale(k, k);
  g.lineCap = 'round'; for (const [col, w] of [[CREAM, 4], [INK, 2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, 17); g.stroke(); } draw(g); return c;
}
const hanging = id => picture(g => at(g, W / 2, id === 'uhr' ? 34 : 31, id === 'fliege' ? 1.05 : 1.2, () => clothes(g, id, 0, 0, { s: 100 }), Math.PI));
const wearing = id => picture(g => { const s = 48, y = 34; bat(g, W / 2, y, s, { hang: 1, mood: 'happy' }); if (id) at(g, W / 2, y, s, () => onBat(g, [id], { hang: true })); });
/** el shows the rail for what is owned (nights with a piece of clothing); hidden while there is nothing to choose. pick(id | null) when the player swaps. */
export function rail(el, owned, wear, pick) {
  el.hidden = owned.length < 2; if (el.hidden) return el.replaceChildren();
  const button = (child, label, on, id) => { const b = document.createElement('button'); b.type = 'button'; b.append(child); b.title = label; b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', on); if (on) b.className = 'on'; b.onclick = e => { e.stopPropagation(); pick(id); }; return b; };
  const row = document.createElement('div'); row.className = 'rail'; row.append(...owned.map(n => n.id === wear ? button(wearing(n.id), `${n.name} ausziehen`, true, null) : button(hanging(n.id), `${n.name} anziehen`, false, n.id)));
  if (!owned.some(n => n.id === wear)) { const d = document.createElement('i'); d.append(wearing(null)); row.append(d); }
  const n = owned.find(q => q.id === wear), line = document.createElement('p'); line.textContent = n ? `${n.name}: ${n.kann}` : 'Nichts an.'; el.replaceChildren(row, line);
}
