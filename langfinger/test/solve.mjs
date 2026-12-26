// Finds a way through every room with the real rules: "found" is a proof, "not found" is not.  node langfinger/test/solve.mjs [room] [--write]
import { createWorld, step, clone, scaleAt, SMIN, SMAX, W, worth, quant, dequant, pack, unpack, EVERY, lampX, zAt } from '../js/sim.js';
import { LEVELS } from '../js/levels.js';
import { writeFileSync } from 'node:fs';
const BEAM = 3500, HOLD = 12; // ticks per decision
const XS = Array.from({ length: 16 }, (_, i) => .45 + i * .5), SS = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(k => 1 / (1 / SMIN - k * (1 / SMIN - 1 / SMAX)));
const key = w => [Math.round((w.x) * 5), Math.round(w.z * 4), w.torch ? w.torch.i * 6 + Math.floor(w.torch.u * 5) : 0, w.cat ? Math.round(w.cat.x * 5) * w.cat.dir : 0, w.stack.map(i => i + ':' + Math.round(w.items[i].scale * 2)).join(), w.lock?.open ? 1 : 0].join('|');
export function solve(level, { goal = 1, limit = 60000 } = {}) { // goal: share of the possible value that has to be carried out
  const all = level.items.filter(o => o.value).length; let layer = [{ w: createWorld(level), p: null, q: null }]; const seen = new Set(); let states = 0, best = null;
  for (let depth = 0; depth < 160 && layer.length && states < limit; depth++) {
    const next = [];
    for (const n of layer) { const c = quant(n.w.tx, n.w.ts), opts = [c]; const s0 = scaleAt(n.w.z), X0 = lampX(n.w) + (n.w.x - lampX(n.w)) * s0;
      for (const x of XS) for (const s of SS) if (Math.abs(x - X0) < 1.3 && Math.abs(1 / s - 1 / s0) < .16) opts.push(quant(x, s));
      for (const q of opts) { const w = clone(n.w), inp = dequant(q); let bad = false; for (let i = 0; i < HOLD && !w.over; i++) { step(w, inp); if (w.sus > .12) { bad = true; break; } } if (bad || w.over === 'caught') continue; states++;
        const m = { w, p: n, q, n: HOLD }; if (w.over === 'out') { if (w.stack.filter(i => w.items[i].worth).length >= all * goal && (!best || worth(w) > worth(best.w))) best = m; continue; }
        const k = key(w); if (seen.has(k)) continue; seen.add(k); next.push(m); } }
    if (best) break; layer = next;
    if (layer.length > BEAM) { const g = new Map(); for (const n of layer) { const k = n.w.stack.join() + (n.w.lock?.open || ''); (g.get(k) || g.set(k, []).get(k)).push(n); } const per = Math.ceil(BEAM / g.size); layer = [...g.values()].flatMap(a => { const f = a.length / per; return f <= 1 ? a : Array.from({ length: per }, (_, i) => a[Math.floor(i * f)]); }); }
  }
  if (!best) return { ok: false, states }; const list = []; for (let n = best; n.p; n = n.p) for (let i = 0; i < HOLD / EVERY; i++) list.unshift(n.q); return { ok: true, states, t: best.w.t, worth: worth(best.w), code: pack(list) };
}
export function replay(level, code) { const w = createWorld(level), l = unpack(code); for (let i = 0; i < l.length * EVERY + 60 && !w.over; i++) step(w, dequant(l[Math.min(l.length - 1, i / EVERY | 0)])); return w; }
if (process.argv[1].endsWith('solve.mjs')) { const proof = []; const only = +process.argv[2]; let bad = 0;
  LEVELS.forEach((l, i) => { if (only && only !== i + 1) return; const t0 = performance.now(), one = solve(l, { goal: .01 }), r = solve(l, { goal: 1, limit: 1400000 }); const back = r.ok && replay(l, r.code); if ((!one.ok && !r.ok) || (r.ok && back.over !== 'out')) bad++; proof.push(r.ok ? r.code : one.code);
    console.log(i + 1, l.name, '| one piece:', one.ok ? one.t.toFixed(1) + ' s, ' + one.worth : 'NOT FOUND', '| everything:', r.ok ? r.t.toFixed(1) + ' s, ' + r.worth + ', replay ' + back.over : 'not found', '|', r.states, 'states', Math.round(performance.now() - t0), 'ms', r.ok ? r.code.length + ' chars' : ''); });
  if (process.argv.includes('--write')) writeFileSync(new URL('../js/proof.js', import.meta.url), '// Written by test/solve.mjs: one way through every room.\nexport const PROOF = ' + JSON.stringify(proof, null, 1) + ';\n'); process.exit(bad ? 1 : 0); }
