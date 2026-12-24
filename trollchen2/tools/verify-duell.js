// node tools/verify-duell.js [games of the bot against Horst] [arena] [reaction of the bot in ticks]  - every arena can be finished, and a simple bot plays against Horst to see how hard he is
const { ARENEN, Duell } = require('../duell.js'), { Sim, HZ } = require('../sim.js'), { solve } = require('../solver.js');
const REACT = +process.argv[4] || 45, N = +process.argv[2] || 0, only = process.argv[3]; let bad = 0;
const rng = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
ARENEN.forEach((a, i) => {
  if (only && +only !== i + 1) return;
  // the bot fetches one biscuit after the other, goes around the traps it can see, and needs a moment to notice a new one
  const plan = (s, g, ms) => { const c = s.clone(), d = c.body('door'); c.tiles = c.tiles.map(q => q === 'u' ? '^' : q); if (g) { d.x = g[0] * 20 + 1; d.y = g[1] * 20 - 20; } d.lock = false; const r = solve(a, { from: c, ms, clumsy: false }); return r.ok ? r.inputs.flatMap(q => Array(12).fill(q)) : null; };
  const dies = (s, w, k) => { const c = s.clone(); c.tiles = c.tiles.map(q => q === 'u' ? '^' : q); for (; k < w.length && !c.dead && !c.won; k++) c.step(w[k]); return c.dead; };
  // without Horst: every biscuit, then the door
  const s0 = new Sim(a, { loud: false }), d0 = new Duell(s0); while (!s0.won && !s0.dead && s0.t < 99 * HZ) { d0.tick(); const w = plan(s0, d0.goal, 9000); if (!w) break; const n = d0.got; for (const q of w) { d0.tick(); if (d0.got !== n) break; s0.step(q); } }
  if (!s0.won) { bad++; return console.log(a.name, 'KEIN WEG', d0.got, d0.goal); }
  if (!N) return console.log(a.name.padEnd(17), (s0.t / HZ).toFixed(1) + ' s');
  const res = [.35, .6, .85].map(skill => {
    let falls = 0, time = 0, inf = 0, errs = 0;
    for (let n = 0; n < N; n++) {
      const rnd = rng(n * 77 + i + 1); let t = 0, f = 0, won = false, got = 0;
      while (!won && t < 60 * HZ) {
        const s = new Sim(a, { loud: false }), d = new Duell(s, { skill, rnd, got }); let k = 0, way = null, seen = 0, react = 0, n = -1; const sum = () => d.count.spike + d.count.hole + d.count.block;
        while (!s.dead && !s.won && t < 60 * HZ) {
          t++; d.tick(); d.ai(); if (sum() !== seen && !react) react = REACT; if (react && --react === 0) { seen = sum(); if (way && dies(s, way, k)) way = null; } if (d.got !== n || way && k >= way.length) { n = got = d.got; way = null; } if (!way && (!s.wait || t > s.wait)) { way = plan(s, d.goal, 120); k = 0; s.wait = t + 30; }
          s.step(way ? way[k++] || 0 : 0); if (!Number.isFinite(s.x + s.y)) errs++;
        }
        if (s.won) won = true; else if (s.dead) f++;
      }
      falls += f; time += t; if (!won) inf++; if (errs) bad++;
    }
    return `${(falls / N).toFixed(1)} Stürze, ${(time / N / HZ).toFixed(0)} s, ${inf} ohne Ziel`;
  });
  console.log(a.name.padEnd(17), 'Weg', (s0.t / HZ).toFixed(1) + ' s |', res.join(' | '));
});
console.log(bad ? 'FEHLER' : 'Alle Arenen schaffbar.'); process.exit(bad ? 1 : 0);
