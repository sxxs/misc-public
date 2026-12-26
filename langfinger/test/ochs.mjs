// The trial night for scripted players: node langfinger/test/ochs.mjs. Nobody may win by waiting or by ignoring the ghost; fair for slow reactions in the first round; every edge of the light lets go.
import { createOchs, step, spot, reaches, RULE, LOOT } from '../js/ochs.js';
let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) bad++; };
/** react: s until she notices that the whistle has stopped, or that it goes on; v: speed of the finger in m/s; bold: s she stays in the light after noticing; stay: never leaves */
export function play({ round = 1, seed = 1, react = .5, v = 4, bold = 0, stay = false, wait = false, dir = [0, 1], max = 240 } = {}) {
  const w = createOchs({ round, seed }); let r = seed * 48271 % 2147483647; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647, f = { ...w.want }; let danger = false, seen = false, at = 0, jit = 1;
  while (!w.over && w.t < max * 60) {
    const now = !['walk', 'sneeze'].includes(w.man.mode); if (now !== danger) { danger = now; at = w.t; jit = .6 + .5 * rnd() + (rnd() < .15 ? .6 : 0); } if (w.t - at > (react * jit + (danger ? bold : 0)) * 60) seen = danger;
    let x = f.x, y = f.y; if (wait) { x = 0; y = 1.6; } else if (seen && !stay) { x = dir[0] * 1.6; y = dir[1] * 1.6; } else { const o = spot(w), d = w.man.dir; if (o) { x = w.loot === 1 ? d * .1 : d * .15; y = w.loot === 1 ? -.1 : .55; } }
    const dx = x - f.x, dy = y - f.y, l = Math.hypot(dx, dy), k = Math.min(1, v / 60 / (l || 1)); f.x += dx * k; f.y += dy * k; step(w, f); f.x = w.want.x; f.y = w.want.y;
  } return w;
}
if (process.argv[1]?.endsWith('ochs.mjs')) {
  const N = 60, many = o => { let win = 0, t = [], lost = 0; for (let s = 1; s <= N; s++) { const w = play({ ...o, seed: s }); if (w.over === 'won') { win++; t.push(w.t / 60); } lost += w.lost; } t.sort((a, b) => a - b); return { win: Math.round(win / N * 100), t: t.length ? Math.round(t[t.length >> 1]) : null, lost: +(lost / N).toFixed(1) }; };
  for (const [n, react, v] of [['quick', .3, 5], ['ordinary', .45, 4], ['slow child', .65, 3]]) console.log(n.padEnd(11), [1, 2, 3, 4, 5, 6, 8].map(round => { const a = many({ round, react, v }); return `R${round} ${a.win}% ${a.t ?? '-'}s ${a.lost}x`; }).join(' | '));
  { const a = many({ react: .65, v: 3 }); ok('round 1 is fair for slow children', a.win >= 70, JSON.stringify(a)); } { const a = many({ round: 6, react: .65, v: 3 }); ok('round 6 is too much for them', a.win <= 40, JSON.stringify(a)); }
  { const a = many({ stay: true }); ok('who never leaves the light loses', a.win <= 5, JSON.stringify(a)); } { const w = play({ wait: true }); ok('who only hides gets nothing', !w.loot && !w.lost); }
  // every way out of the light needs the same short pull, and the way back too
  for (const [n, x, y] of [['up', 0, 1], ['down', 0, -1], ['left', -1, 0], ['right', 1, 0], ['aslant', .7, -.7]]) { const w = createOchs(); w.man.next = 99; for (let i = 0; i < 60; i++) step(w, { x: 0, y: 0 }); const lit = w.on; let i = 0, f = { x: 0, y: 0 }; while (w.on && i < 200) { f.x += x * .05; f.y += y * .05; step(w, f); i++; } const go = i * .05; for (let k = 0; k < 40; k++) step(w, f); const b = Math.hypot(w.bat.x - w.lan.x, w.bat.y - w.lan.y); let j = 0; while (!w.on && j < 200) { f.x -= x * .05; f.y -= y * .05; step(w, f); j++; } ok('out of the light: ' + n, lit && go < 1.6 && b > RULE.R && j * .05 < .3, `${go.toFixed(2)} m out, ${(j * .05).toFixed(2)} m back, bat ${b.toFixed(2)} m from the middle`); }
  for (let i = 0; i < LOOT.length; i++) { const w = createOchs(); w.man.next = 99; w.loot = i; let n = 0, all = 0; for (let x = -1.2; x <= 1.2; x += .1) for (let y = -.5; y <= 1.2; y += .1) if (Math.hypot(x, y) < 1.2) { w.head.x = w.lan.x + x; w.head.y = w.lan.y + y; w.h = w.head.y; all++; if (reaches(w, spot(w))) n++; } ok(`${LOOT[i].id}: can be reached from`, n / all > .15 && n / all < .75, Math.round(n / all * 100) + ' % of the light'); }
  console.log(bad ? bad + ' failed' : 'all fine'); process.exit(bad ? 1 : 0);
}
