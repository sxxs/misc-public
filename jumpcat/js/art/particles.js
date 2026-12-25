// Little bursts of yarn: fluff, dust, stitches, loose threads. Pooled, at most 120, in world units.
// draw(g, world, layer, k): k.sx(x) / k.sy(y) turn world units into stitches of g (the renderer passes them);
// without them g must already be translated so that (0, 0) is the world origin.

import { disc, stroke } from './sprite.js';

const MAX = 120;
const COL = {
  snow: ['#FFFDF6', '#DDE3F2', '#C9CBDD'], dust: ['#FFFDF6', '#C9CBDD'], star: ['#FFD45C', '#FFF3C4', '#F09A2A'],
  cat: ['#FFFDF6', '#FFFDF6', '#C6BBC4'], shard: ['#B5332E', '#FFFDF6', '#35618E', '#FFD45C'], green: ['#8FD069', '#2F9E6B'],
  confetti: ['#FFD45C', '#2F9E6B', '#B5332E', '#4C8FC9', '#FFFDF6'], robin: ['#B5332E', '#8E5D32', '#C28A4E'],
  snowman: ['#FFFDF6', '#C9CBDD', '#2F9E6B'], gans: ['#FFFDF6', '#FFFDF6', '#F0822E'], nuss: ['#B5332E', '#FFD45C', '#FFFDF6'],
  saugi: ['#C9C6D0', '#FFD45C', '#5CF2E0'], baum: ['#2F9E6B', '#FFD45C', '#B5332E'],
};

export function createParticles({ reduced = false } = {}) {
  const pool = Array.from({ length: MAX }, () => ({ life: 0 }));
  let next = 0, live = 0, seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let calm = reduced;
  const amount = (n) => Math.max(1, Math.round(n * (calm ? 0.3 : 1)));

  // shape: 'dot' (1 stitch), 'fluff' (2x2), 'thread' (curly strand), 'twinkle' (cross), 'ring'
  function spawn(layer, shape, x, y, vx, vy, life, colour, g = 500, drag = 1) {
    const p = pool[next]; next = (next + 1) % MAX;
    p.layer = layer; p.shape = shape; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = p.max = life; p.colour = colour; p.g = g; p.drag = drag; p.ph = rnd() * 6.3;
  }
  function burst(n, x, y, { layer = 'front', shape = 'dot', cols = COL.dust, speed = 90, up = 60, life = 0.5, g = 420, spread = 6, drag = 2 } = {}) {
    for (let i = 0, m = amount(n); i < m; i++) {
      const a = rnd() * Math.PI * 2, v = speed * (0.35 + rnd() * 0.65);
      spawn(layer, shape, x + (rnd() - 0.5) * spread * 2, y + (rnd() - 0.5) * spread, Math.cos(a) * v, Math.sin(a) * v - up,
        life * (0.6 + rnd() * 0.6), cols[Math.floor(rnd() * cols.length)], g, drag);
    }
  }
  const twinkles = (x, y, n, cols = COL.star) => burst(n, x, y, { shape: 'twinkle', cols, speed: 70, up: 30, life: 0.4, g: 0, drag: 4 });
  const dust = (x, y, n, cols, force = 0.5) => {
    for (let i = 0, m = amount(n); i < m; i++) {
      const side = i % 2 ? 1 : -1;
      spawn('back', i % 3 ? 'dot' : 'fluff', x + side * (6 + rnd() * 10), y - 3, side * (30 + rnd() * 110 * force), -20 - rnd() * 70, 0.25 + rnd() * 0.25, cols[i % cols.length], 260, 4);
    }
  };

  function onEvent(e, world) {
    const c = world.cat, x = e.x ?? c.x, y = e.y ?? c.y;
    switch (e.type) {
      case 'saugtaxi': twinkles(x, y - 24, 8, ['#FF8AA0', '#FFFDF6']); break;
      case 'jump': dust(x, y, 5, COL.dust, 0.3); break;
      case 'double':
        for (let i = 0, m = amount(10); i < m; i++) {
          const a = (i / m) * Math.PI * 2;
          spawn('back', 'dot', x, y - 14, Math.cos(a) * 120, Math.sin(a) * 60, 0.28, '#FFFDF6', 0, 3);
        }
        break;
      case 'land': dust(x, y, 4 + Math.round((e.force || 0) * 10), world.weather === 'schnee' || e.ice ? COL.snow : COL.dust, e.force || 0.3); break;
      case 'bounce': dust(x, y, 8, ['#FFFDF6', '#B5332E'], 1); break;
      case 'gurke': burst(14, x, y - 12, { cols: COL.green, speed: 180, up: 120, shape: 'fluff' }); break;
      case 'star': twinkles(x, y - 12, e.value > 1 ? 9 : 5); break;
      case 'combo': burst(18, c.x, c.y - 30, { cols: COL.confetti, speed: 160, up: 150, life: 0.8 }); break;
      case 'combolost': burst(6, c.x, c.y - 30, { shape: 'thread', cols: ['#C9CBDD'], speed: 50, up: 10, life: 0.6 }); break;
      case 'pickup': twinkles(x, y - 15, 10); burst(8, x, y - 15, { cols: COL.confetti, speed: 120, up: 80 }); break;
      case 'vogel': burst(9, x, y - 8, { shape: 'fluff', cols: COL.robin, speed: 110, up: 60, life: 0.8, g: 120 }); break;
      case 'haufen': burst(20, x, y - 8, { shape: 'fluff', cols: COL.snow, speed: 170, up: 110 }); twinkles(x, y - 16, 5); break;
      case 'lampe': twinkles(x, y - 4, 6); break;
      case 'kartonland': dust(x, y, 8, ['#C28A4E', '#E7BC78'], 0.6); break;
      case 'schirm': burst(12, x, y - 30, { cols: ['#9AD3F2', '#FFFDF6'], speed: 130, up: 40 }); break;
      case 'teig': burst(7, x, y - 8, { shape: 'fluff', cols: ['#C87428', '#E8A050', '#FFFDF6'], speed: 110, up: 90 }); break;
      case 'cap': for (let i = 0; i < amount(14); i++) spawn('back', 'fluff', x + rnd() * (e.w || 60), y + rnd() * 6, (rnd() - 0.5) * 30, rnd() * 40, 0.7, COL.snow[i % 3], 600, 0.5); break;
      case 'goal': if (e.win) burst(26, c.x, c.y - 40, { cols: COL.confetti, speed: 200, up: 190, life: 1.1 }); break;
      case 'near': burst(3, c.x - 10, c.y - 30, { shape: 'thread', cols: COL.cat, speed: 40, up: 30, life: 0.4 }); break;
      case 'hit':                             // she loses a few stitches and a bit of yarn
        burst(26, c.x, c.y - 18, { cols: e.box ? ['#C28A4E', '#8E5D32'] : [...COL.cat, '#E8321E'], shape: 'fluff', speed: 210, up: 120, life: 0.8 });
        burst(9, c.x, c.y - 18, { shape: 'thread', cols: e.box ? ['#C28A4E'] : [...COL.cat, '#FF8A6A'], speed: 140, up: 110, life: 1.1, g: 160 });
        break;
      case 'smash': burst(18, x, y - 14, { shape: 'fluff', cols: COL.shard, speed: 190, up: 110, life: 0.7, g: 800, drag: 0.5 }); break;
      case 'fall': burst(6, c.x, c.y - 10, { shape: 'thread', cols: COL.cat, speed: 60, up: 120, life: 0.8 }); break;
      case 'rescued': twinkles(x, y - 20, 6, ['#FFFDF6', '#8FD069']); dust(x, y, 6, COL.dust); break;
      case 'drop':
        if (e.skin !== 'deko') burst(8, x, y - 4, { layer: 'back', cols: e.skin === 'kugel' ? COL.shard : e.skin === 'knoedel' ? ['#FF9A24', '#FFD45C', '#E2323A'] : COL.snow, speed: 110, up: 70 });
        break;
      case 'grey': burst(36, c.x + 80, c.y - 90, { cols: COL.confetti, speed: 240, up: 80, life: 1.2, spread: 60, g: 220 }); break;
      case 'boss': {
        const cols = COL[e.id === 'detlef' ? 'snowman' : e.id] || COL.confetti;
        if (e.step === 'hit') {
          burst(14, x, y - 40, { shape: 'fluff', cols, speed: 180, up: 110, life: 0.9 });
          burst(6, x, y - 40, { shape: 'thread', cols, speed: 100, up: 90, life: 1.3, g: 140 });
        } else if (e.step === 'done') burst(40, c.x + 40, c.y - 80, { cols: COL.confetti, speed: 250, up: 140, life: 1.4, spread: 40, g: 260 });
        else if (e.step === 'attack' && e.id === 'nuss') dust(x, 0, 10, COL.dust, 1);
        break;
      }
      default:
    }
  }

  function step(dt) {
    live = 0;
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life > 0) live++;
    }
  }

  function draw(g, world, layer, k = {}) {
    const unit = k.unit || 3;
    const sx = k.sx || ((x) => Math.round(x / unit)), sy = k.sy || ((y) => Math.round(y / unit));
    for (const p of pool) {
      if (p.life <= 0 || p.layer !== layer) continue;
      const x = sx(p.x), y = sy(p.y), young = p.life / p.max > 0.45;
      if (g.hi) { fine(g, p, x, y, young); continue; }
      g.fillStyle = p.colour;
      if (p.shape === 'fluff') { const s = young ? 2 : 1; g.fillRect(x, y, s, s); }
      else if (p.shape === 'twinkle') {
        g.fillRect(x, y, 1, 1);
        if (young) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      } else if (p.shape === 'thread') {
        for (let i = 0; i < (young ? 7 : 4); i++) g.fillRect(x - i, y + Math.round(Math.sin(p.ph + i * 1.2 + p.life * 14) * 1.4), 1, 1);
      } else g.fillRect(x, y, 1, 1);
    }
  }
  // the same on a hi-res layer: round tufts, sharp twinkles, a real strand
  function fine(g, p, x, y, young) {
    if (p.shape === 'fluff') disc(g, x + 0.5, y + 0.5, young ? 1.2 : 0.7, p.colour);
    else if (p.shape === 'twinkle') {
      const r = young ? 1.9 : 0.8;
      stroke(g, [[x + 0.5 - r, y + 0.5], [x + 0.5 + r, y + 0.5]], p.colour, 0.7);
      stroke(g, [[x + 0.5, y + 0.5 - r], [x + 0.5, y + 0.5 + r]], p.colour, 0.7);
    } else if (p.shape === 'thread') {
      stroke(g, Array.from({ length: young ? 7 : 4 }, (_, i) => [x - i + 0.5, y + 0.5 + Math.sin(p.ph + i * 1.2 + p.life * 14) * 1.4]), p.colour, 0.8);
    } else disc(g, x + 0.5, y + 0.5, 0.7, p.colour);
  }

  return { onEvent, step, draw, setReduced: (on) => { calm = !!on; }, get count() { return live; } };
}
