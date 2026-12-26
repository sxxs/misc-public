// Scripted players in every night: node langfinger/test/sim.mjs [table]. Nobody may win by waiting or by ignoring the ghost; every edge of the light lets go; the nights get harder in small steps.
import { createWorld, step, wanted, goal, aim, reaches, tickles, onBack, RULE } from '../js/sim.js'; import { NIGHTS, CASTLE } from '../js/nights.js';
let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) bad++; };
/** react: s until she notices that the whistle has stopped, or that it goes on; v: speed of the finger in m/s; reads: stays when he only sneezes; stay: never leaves; wait: never comes */
export function play({ night = 0, round = 1, seed = 1, mercy = 0, react = .5, v = 4, reads = false, stay = false, wait = false, max = 400, log = null } = {}) {
  const w = createWorld({ night, round, seed, mercy }); let r = seed * 48271 % 2147483647; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647, f = { ...w.want }; let danger = false, seen = false, at = 0, jit = 1; w.dull = 0; let idle = 0;
  while (!w.over && w.t < max * 60) {
    const now = !['walk', 'sneeze'].includes(w.man.mode) && !(reads && tickles(w)); if (now !== danger) { danger = now; at = w.t; jit = .6 + .5 * rnd() + (rnd() < .15 ? .6 : 0); } if (w.t - at > react * jit * 60) seen = danger;
    const a = aim(w); if (!a) { idle++; w.dull = Math.max(w.dull, idle / 60); } else if (w.on) idle = 0; let { x, y } = !a || wait || seen && !stay ? { x: 0, y: 1.6 } : a;
    const dx = x - f.x, dy = y - f.y, l = Math.hypot(dx, dy), k = Math.min(1, v / 60 / (l || 1)); f.x += dx * k; f.y += dy * k; step(w, f); if (log) for (const e of w.events) if (e.e !== 'step') log(w, e); f.x = w.want.x; f.y = w.want.y;
  } return w;
}
export const PLAYERS = { quick: { react: .3, v: 5, reads: true }, ordinary: { react: .45, v: 4 }, slow: { react: .65, v: 3 } }, N = 60;
export const many = o => { let win = 0, t = [], lost = 0, dull = 0; for (let s = 1; s <= N; s++) { const w = play({ ...o, seed: s }); if (w.over === 'won') { win++; t.push(w.t / 60); } lost += w.lost; dull += w.dull; } t.sort((a, b) => a - b); return { win: Math.round(win / N * 100), t: t.length ? Math.round(t[t.length >> 1]) : null, lost: +(lost / N).toFixed(1), dull: +(dull / N).toFixed(1) }; };
if (process.argv[1]?.endsWith('sim.mjs')) {
  const C = NIGHTS.length, T = {}; for (const [n, p] of Object.entries(PLAYERS)) { T[n] = [...NIGHTS.map((q, i) => [q.id, { night: i }]), ...[1, 2, 3, 4, 6, 8].map(r => ['schloss ' + r, { night: C, round: r }])].map(([k, o]) => [k, many({ ...p, ...o })]); console.log(n.padEnd(9), T[n].map(([k, a]) => `${k} ${a.win}% ${a.t ?? '-'}s ${a.lost}x`).join(' | ')); }
  console.log('longest wait without anything in the light:', T.ordinary.map(([k, a]) => `${k} ${a.dull}s`).join(' | '));
  const get = (n, k) => T[n].find(q => q[0] === k)[1];
  ok('the first night is fair for slow children', get('slow', 'hut').win >= 95); ok('a slow child gets through every night in a few tries', NIGHTS.every((q, i) => many({ ...PLAYERS.slow, night: i, mercy: 3 }).win >= 60), NIGHTS.map((q, i) => many({ ...PLAYERS.slow, night: i, mercy: 3 }).win).join(' '));
  ok('an ordinary player gets through every night', NIGHTS.every(q => get('ordinary', q.id).win >= 60)); ok('the castle ends for everybody', get('quick', 'schloss 8').win <= 60 && get('ordinary', 'schloss 6').win <= 40);
  for (let i = 0; i <= C; i++) { const a = many({ night: i, stay: true }), w = play({ night: i, wait: true, max: 60 }); ok(`${(NIGHTS[i] || CASTLE).id}: who never leaves the light loses, who only hides gets nothing`, a.win <= 8 && !w.count && !w.lost, a.win + ' %'); }
  // every way out of the light needs the same short pull, and the way back too
  for (const [n, x, y] of [['up', 0, 1], ['down', 0, -1], ['left', -1, 0], ['right', 1, 0], ['aslant', .7, -.7]]) for (const night of [0, 4]) { const w = createWorld({ night }); w.man.next = 99; w.pull = {}; const f = { x: 0, y: 0 }; for (let i = 0; i < 20; i++) step(w, f); const lit = w.on; let i = 0; while (w.on && i < 200) { f.x += x * .05; f.y += y * .05; step(w, f); i++; } for (let k = 0; k < 40; k++) step(w, f); const b = Math.hypot(w.bat.x - w.lan.x, w.bat.y - w.lan.y); let j = 0; while (!w.on && j < 200) { f.x -= x * .05; f.y -= y * .05; step(w, f); j++; } ok(`out of the light${night ? ' upstairs' : ''}: ${n}`, lit && i * .05 < 1.6 && b > 1.2 && j * .05 < .5, `${(i * .05).toFixed(2)} m out, ${(j * .05).toFixed(2)} m back`); }
  // everything can be reached from a good part of the light, and where aim() says
  for (const n of [...NIGHTS, CASTLE]) for (const o of [...n.back, ...n.house]) { const w = createWorld({ night: NIGHTS.indexOf(n) < 0 ? C : NIGHTS.indexOf(n) }), m = w.man; let q = o; if (n.back.includes(o)) q = onBack(w, o); else { const s = n.way.find((p, i) => p[2] && p[1] === (o.y > 3 ? 3.2 : 0) && Math.abs(p[0] + ((n.way[(i + n.way.length - 1) % n.way.length][0] > p[0]) ? 1 : -1) * RULE.back - o.x) < 1.25); if (!s) { ok(`${n.id} ${o.id}: he stays beside it`, false); continue; } const prev = n.way[(n.way.indexOf(s) + n.way.length - 1) % n.way.length]; m.dir = s[0] > prev[0] ? 1 : -1; m.x = s[0]; m.y = s[1]; w.lan.x = m.x - m.dir * RULE.back; w.lan.y = m.y + RULE.up; }
    let k = 0, all = 0; const put = (x, y) => { w.head.x = w.lan.x + x; w.head.y = Math.max(w.lan.y + y, w.lan.y - .5); w.h = w.head.y - w.lan.y + RULE.up; return reaches(w, q); }; for (let x = -1.2; x <= 1.2; x += .1) for (let y = -.5; y <= 1.2; y += .1) if (Math.hypot(x, y) < 1.2) { all++; if (put(x, y)) k++; } const a = aim(w, q); ok(`${n.id} ${o.id}: in reach`, put(a.x, a.y) && k / all > .15 && Math.hypot(a.x, a.y) < 1, Math.round(k / all * 100) + ' % of the light'); }
  { // no browser may mix old and new modules: every one is in the import map, with the version of main.js
  const { readFileSync, readdirSync } = await import('node:fs'), L = new URL('..', import.meta.url), read = f => readFileSync(new URL(f, L), 'utf8'), v = /VERSION = '([^']+)'/.exec(read('js/main.js'))[1], h = read('index.html');
  ok('one version everywhere', [...h.matchAll(/\?v=([\d.]+)/g)].every(m => m[1] === v) && readdirSync(new URL('js', L)).every(f => h.includes(`js/${f}?v=${v}`)), v);
}
console.log(bad ? bad + ' failed' : 'all fine'); process.exit(bad ? 1 : 0);
}
