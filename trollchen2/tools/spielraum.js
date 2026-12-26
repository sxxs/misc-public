// node tools/spielraum.js [level numbers, u6 = the underworld of 6] [keks]   - how forgiving are the jumps?
// verify.js finds a way with perfect timing. This searches the kindest way: every take-off may come up to M ms earlier or later
// within one window, and the jump still ends alive in the same place. Prints the largest M per stage and the tightest jumps.
const path = require('path'), D = process.env.SPIEL ? path.resolve(process.env.SPIEL) : path.join(__dirname, '..');
const { Worker, isMainThread, parentPort } = require('worker_threads');
const S = require(D + '/sim.js'), { Sim, L, R, J, TS, HZ } = S, { LEVELS } = require(D + '/levels.js'), { UNTEN } = require(D + '/unten.js'), V = require('../solver.js');
const NODES = +process.env.KNOTEN || 6000, MS = +process.env.MS || 14000, STUFEN = [2, 4, 6, 8, 10, 12, 16, 20, 24, 30, 36];   // windows in ticks of 1/120 s
class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; let i = a.length; a.push(n); while (i) { const p = (i - 1) >> 1; if (a[p].f <= n.f) break; a[i] = a[p]; i = p; } a[i] = n; }
  pop() { const a = this.a, t = a[0], n = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= n.f) break; a[i] = a[c]; i = c; } a[i] = n; } return t; }
}
// a jump: direction, how long the key is held, when the direction changes in the air and to what
const JUMPS = []; for (const h of [40, 16, 6]) { JUMPS.push([0, h, 999, 0]); for (const d of [L, R]) { JUMPS.push([d, h, 999, 0]); for (const w of [20, 42]) JUMPS.push([d, h, w, 0], [d, h, w, d ^ 3]); JUMPS.push([0, h, 14, d], [0, h, 30, d]); } }
const MORE = JUMPS.slice();                       // finer steering, only for rooms that cannot be done otherwise
for (const h of [70, 40, 24, 12]) for (const d of [L, R]) { for (const w of [8, 22, 45, 60, 90, 120]) MORE.push([0, h, w, d]); for (const w of [10, 30, 60, 90, 130]) { MORE.push([d, h, w, 0], [d, h, w, d ^ 3]); for (const p of [24, 60, 120]) MORE.push([d, h, w, 0, w + p, d], [d ^ 3, h, w, 0, w + p, d]); } }
const WALKS = [[L, 4], [R, 4], [L, 8], [R, 8], [0, 8], [0, 48], [0, 300], [L, 20], [R, 20]];
const copy = s => { const c = s.clone(); c.usesIdle = s.usesIdle; c.usesJumps = s.usesJumps; return c; };
function jump(s0, [d, h, w, e, w2 = 1e9, f = 0], late) {           // run on for `late` ticks, then jump and fly until the feet are down again
  const s = copy(s0); for (let k = 0; k < late && !s.dead && !s.won; k++) s.step(d);
  if (s.dead || s.won || !s.ground && s.coy <= 0) return null; const from = [s.x, s.y]; s.up = 0;
  for (let k = 0; k < 900 && !s.dead && !s.won; k++) { s.step((k < w ? d : k < w2 ? e : f) | (k < h ? J : 0)); if (!s.ground) s.up = 1; else if (s.up && k > 4) break; } s.from = from; return s;
}
const same = (a, b, late) => a.won || !b.won && a.ground && Math.abs(a.y - b.y) < 3 && Math.abs(a.x - b.x) <= late * 1.25 + 24 && a.g === b.g;
const fine = (s, j, late, mid) => { const v = jump(s, j, late); return !!v && !v.dead && (mid.won ? v.won || v.ground : same(v, mid, Math.abs(late))); };
function begin(l, dolls) { const s = new Sim(l, { loud: false, dolls }); s.usesIdle = (l.rules || []).some(r => r.on[0] === 'idle'); s.usesJumps = (l.rules || []).some(r => r.on[0] === 'jump'); return s; }
function search(l, M, goal, SET) {
  const open = new Heap(), seen = new Set(), visits = new Map(), s0 = begin(l, l.dolls ? l.plan : null), t0 = Date.now(), ck = S.parse(l).cookie; let nodes = 0;
  const F = s => { const d = s.body('door'), c = goal && !s.cookie && ck >= 0 ? [(ck % 18) * TS, (ck / 18 | 0) * TS] : d ? [d.x, d.y] : [s.x, s.y], q = (s.x / 20 | 0) + (s.y / 20 | 0) * 18 + ',' + s.rules.join('') + s.cookie + s.pend.length, v = (visits.get(q) || 0) + 1; visits.set(q, v); return v * 40 + s.t * .3 + (Math.abs(c[0] - s.x) + Math.abs(c[1] - s.y)) * .25; };
  open.push({ f: 0, s: s0, p: null }); const mid = M >> 1, probe = [...new Set([0, M, M >> 2, M - (M >> 2)])];
  while (open.a.length && nodes < NODES && Date.now() - t0 < MS) {
    const n = open.pop(), s = n.s; nodes++;
    const add = (c, a) => { if (c.dead) return false; const win = c.won && (!goal || c.cookie); if (c.won && !win || c.t > 70 * HZ) return false; const k = V.key(c, 2); if (!win && seen.has(k)) return false; if (a.j && !probe.every(q => fine(s, a.j, q, c))) return false; seen.add(k); const m = { s: c, p: n, a, f: 0 }; if (win) return m; m.f = F(c); open.push(m); return false; };
    for (const w of WALKS) { const c = copy(s); for (let k = 0; k < w[1] && !c.dead && !c.won; k++) c.step(w[0]); const m = add(c, { w }); if (m) return { ok: true, end: m, nodes }; }
    if (s.ground || s.coy > 0) for (const j of SET) { const c = jump(s, j, mid); if (!c) continue; const m = add(c, { j, mid }); if (m) return { ok: true, end: m, nodes }; }
  }
  return { ok: false, nodes, all: !open.a.length };
}
function check(job) {
  const [n, goal] = job, l = n[0] === 'u' ? UNTEN[n.slice(1) - 1] : LEVELS[n - 1], t0 = Date.now(), out = { n, goal, name: l.name, M: 0 }; let best = null, SET = search(l, 2, goal, JUMPS).ok ? JUMPS : MORE, lo = 0, hi = STUFEN.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1, r = search(l, STUFEN[m], goal, SET); if (r.ok) { best = r; out.M = STUFEN[m]; lo = m + 1; } else hi = m - 1; }
  // every jump of the kindest way, measured exactly
  if (best) { const way = []; for (let q = best.end; q.p; q = q.p) way.push(q); out.jumps = way.reverse().filter(q => q.a.j).map(q => { let a = 0, b = 0; const run = q.a.mid; while (run - a - 1 >= 0 && fine(q.p.s, q.a.j, run - a - 1, q.s)) a++; while (b < 60 && fine(q.p.s, q.a.j, run + b + 1, q.s)) b++; return { ms: Math.round((a + b + 1) / HZ * 1000), open: run - a === 0, at: q.s.from.map(v => +(v / TS).toFixed(1)), to: [+(q.s.x / TS).toFixed(1), +(q.s.y / TS).toFixed(1)], t: +(q.p.s.t / HZ).toFixed(1) }; }); }
  out.sec = +((Date.now() - t0) / 1000).toFixed(0); return out;
}
if (!isMainThread) parentPort.on('message', j => parentPort.postMessage(check(j)));
else {
  const args = process.argv.slice(2), goal = args.includes('keks'), sel = args.filter(a => a !== 'keks'), jobs = (sel.length ? sel : LEVELS.map((_, i) => '' + (i + 1)).concat(Object.keys(UNTEN).map(i => 'u' + (+i + 1)))).map(n => [n, goal]), total = jobs.length, res = [];
  for (let i = 0; i < Math.min(4, total); i++) { const k = new Worker(__filename), next = () => jobs.length ? k.postMessage(jobs.shift()) : k.terminate(); k.on('error', e => { console.log('FEHLER', e); process.exitCode = 1; });
    k.on('message', r => { res.push(r); if (process.env.LAUT) console.log('…', r.n, r.name, r.M, r.sec + ' s'); if (res.length === total) { res.sort((a, b) => a.M - b.M); for (const r of res) { const e = (r.jumps || []).slice().sort((a, b) => a.ms - b.ms).slice(0, 2); console.log(r.n.padStart(4), r.name.padEnd(18), (r.M ? '≥ ' + Math.round(r.M / HZ * 1000) + ' ms' : 'kein Weg gefunden').padEnd(10), r.sec + ' s ', e.map(j => j.ms + ' ms bei ' + j.at + ' → ' + j.to + ' (' + j.t + ' s)').join(' | ')); } } next(); }); next(); }
}
