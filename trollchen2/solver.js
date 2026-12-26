// Search over the real simulation. Runs in Node (tools/verify.js) and as a Web Worker (editor).
(function (root) {
'use strict';
const S = typeof module !== 'undefined' && module.exports ? require('./sim.js') : (root.TSim || (importScripts('sim.js?v=3.8.11'), root.TSim));
const { Sim, PHYS, TS, L, R, J, HZ } = S;
const STEP = 12;                                 // every key state is held for at least 0.1 s, like a thumb
const INPUTS = [0, L, R, J, L | J, R | J, 'wait'], WAIT = 5;   // 'wait': stand still for half a second
// A slightly clumsier player: slower, lower jumps, bigger body near spikes.
const CLUMSY = { phys: { ...PHYS, run: PHYS.run * 0.95, jump: PHYS.jump * 0.97 }, pad: 2 };

function key(s, z) {                             // z: coarseness of merging similar states (2 coarse .. 1 fine)
  let a = 17, b = 91;
  const m = v => { v |= 0; a = Math.imul(a ^ v, 0x01000193) + 7 | 0; b = Math.imul(b + v | 0, 0x5bd1e995) ^ (b >>> 13); };
  m(s.x / (5 * z)); m(s.y / (5 * z)); m(s.vx / (45 * z)); m(s.vy / (60 * z));
  m((s.ground ? 1 : 0) | (s.held ? 2 : 0) | (s.g > 0 ? 4 : 0) | (s.ctl > 0 ? 8 : 0) | (s.cookie ? 16 : 0) | (s.coy > 0 ? 32 : 0) | (s.rising ? 64 : 0) | (s.frz ? 128 : 0));
  m(s.gm * 10);
  for (let i = 0; i < s.rules.length; i++) m(s.rules[i] + i * 4);
  for (const p of s.pend) m((p[0] - s.t) / (12 * z));
  for (const c of s.crumb) { m(c[0]); m(c[1] / (16 * z)); }
  for (const q of s.bodies) { if (q.gone) m(-5); else { m(q.x / (8 * z)); m(q.y / (8 * z)); m(q.bx * 3 + q.by + q.m); m((q.lock ? 1 : 0) + q.st * 2 + (q.dir > 0 ? 16 : 0)); if (q.st) m(q.tm / 12); } }
  for (const d of s.dolls) m(d[0] + d[1] * 18 + (d[2] === '.' ? 0 : 999));
  if (s.usesIdle) m(Math.min(40, s.idle / 12));
  if (s.usesJumps) m(s.jumps);
  let h = s.tilesHash; if (h === undefined || s.tilesOf !== s.tiles || s.own) { h = 0; for (let i = 0; i < s.tiles.length; i++) h = Math.imul(h, 31) + s.tiles[i].charCodeAt(0) | 0; s.tilesHash = h; s.tilesOf = s.tiles; }
  m(h);
  return (a >>> 0) * 2097152 + ((b >>> 0) & 2097151);
}
class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; let i = a.length; a.push(n); while (i) { const p = (i - 1) >> 1; if (a[p].f <= n.f) break; a[i] = a[p]; i = p; } a[i] = n; }
  pop() { const a = this.a, t = a[0], n = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= n.f) break; a[i] = a[c]; i = c; } a[i] = n; } return t; }
}
// One-off movements (falling, travelling, chasing) count as progress; endless patrols do not.
function phase(s) {
  let p = 0;
  for (const b of s.bodies) if (b.gone) p = p * 7 + 1; else if (b.k === 'guard' ? b.st === 2 : b.m === 1 || b.m === 4 || b.m === 5) p = p * 31 + (b.x / 60 | 0) + (b.y / 60 | 0) * 6; else p = p * 7 + (b.lock ? 2 : 3);
  return p;
}
function dist(s, goal) {
  let tx, ty;
  if (goal.doll) { tx = goal.doll[0] * TS; ty = goal.doll[1] * TS; }
  else if (goal === 'unten' || goal === 'beides' && s.cookie) { tx = (s.level.unten[0] + s.level.unten[1]) / 2 * TS; ty = 24 * TS; }
  else if ((goal === 'cookie' || goal === 'beides') && !s.cookie) { const i = s.level._k; if (i < 0) return 0; tx = (i % 18) * TS; ty = (i / 18 | 0) * TS; }
  else { const d = s.door; if (!d) return 0; tx = d.x; ty = d.y; }
  return Math.abs(tx - s.x) + Math.abs(ty - s.y) * 0.6;
}
// Returns {ok, inputs:[per STEP], ticks, nodes, exhausted}
function solve(level, opt = {}) {
  // Coarse passes first: they are quick, and a solution found is a real one either way.
  const t0 = Date.now(), total = opt.max || 250000; let nodes = 0, r;
  for (const [z, w, share] of [[2, 1.6, 0.12], [1.5, 'new', 0.28], [2.6, 0.6, 0.1], [1, 'new', 0.3], [1, 1.2, 0.2]]) {
    r = search(level, { ...opt, z, w, max: total * share, ms: opt.ms && opt.ms - (Date.now() - t0) });
    r.nodes = nodes += r.nodes;
    if (r.ok || (r.exhausted && z === 1) || (opt.ms && Date.now() - t0 > opt.ms)) return r;
  }
  return r;
}
function search(level, opt) {
  const dare = opt.dare, goal = opt.goal || 'door', max = opt.max, w = opt.w;
  const start = opt.from ? opt.from.clone() : new Sim(level, { loud: false, dolls: opt.dolls, ...(opt.clumsy ? CLUMSY : {}) });
  start.loud = false;
  level._k = S.parse(level).cookie;
  start.usesIdle = (level.rules || []).some(r => r.on[0] === 'idle') || !!(dare && dare.stop);
  start.usesJumps = (level.rules || []).some(r => r.on[0] === 'jump') || !!(dare && dare.jumps != null);
  const open = new Heap(), seen = new Set(), visits = new Map();
  // 'new': prefer places (tile + fired rules) that were rarely seen so far. Finds lifts and detours that lead away from the door.
  const F = w !== 'new' ? s => s.t + w * dist(s, goal) / PHYS.run * HZ : s => {
    const c = (s.x / 20 | 0) + (s.y / 20 | 0) * 18 + ',' + s.rules.join('') + (s.cookie ? 'k' : '') + s.pend.length + phase(s) + (s.usesIdle ? 'i' + Math.min(9, s.idle / 60 | 0) : ''), n = (visits.get(c) || 0) + 1;
    visits.set(c, n); return n * 40 + s.t * 0.5;
  };
  start.door = start.body('door');
  open.push({ f: 0, s: start, p: null, i: 0 }); let nodes = 0;
  const t0 = Date.now();
  while (open.a.length && nodes < max && !(opt.ms && Date.now() - t0 > opt.ms)) {
    const n = open.pop(), s = n.s; n.s = null; nodes++;
    if (opt.progress && nodes % 4000 === 0) opt.progress(nodes);
    for (const i of INPUTS) {
      const c = s.clone(); c.door = c.body('door');
      const len = i === 'wait' ? STEP * WAIT : STEP, inp = i === 'wait' ? 0 : i;
      let bad = false; for (let k = 0; k < len && !c.dead && !c.won && !bad; k++) { c.step(inp); bad = !!dare && S.dareFail(c, dare); }
      // goal 'unten': falling through the gap that leads to the underworld; 'beides': with the sock from upstairs
      const down = (goal === 'unten' || goal === 'beides' && c.cookie) && c.dead && c.cause === 'fall' && S.fellInto(c, level.unten);
      if (goal.doll && c.dead) {                  // die so that the doll ends up exactly there, and the earlier ones stay
        const D = S.layDoll(c), all = (opt.dolls || []).concat([goal.doll]);
        if (D.length === all.length && all.every((q, j) => q[0] === D[j][0] && q[1] === D[j][1])) { const inputs = []; for (let q = { p: n, i }; q.p; q = q.p) if (q.i === 'wait') inputs.push(0, 0, 0, 0, 0); else inputs.push(q.i); return { ok: true, inputs: inputs.reverse(), ticks: c.t, nodes }; }
      }
      if (!down && (c.dead || bad)) continue;
      const node = { f: 0, s: null, p: n, i };
      if (down || c.won) {
        if (!down) if (goal.doll || goal === 'unten' || goal === 'beides' || goal === 'cookie' && !c.cookie || dare && !S.dareWon(c, dare)) continue;
        const inputs = []; for (let q = node; q.p; q = q.p) if (q.i === 'wait') inputs.push(0, 0, 0, 0, 0); else inputs.push(q.i);
        return { ok: true, inputs: inputs.reverse(), ticks: c.t, nodes, cookie: c.cookie };
      }
      if (c.t > (opt.maxT || 60) * HZ) continue;
      const k = key(c, opt.z); if (seen.has(k)) continue; seen.add(k);
      node.s = c; node.f = F(c); open.push(node);
    }
  }
  return { ok: false, nodes, exhausted: !open.a.length };
}
// Stages with dolls are proven step by step: fall at every place of level.plan, one attempt each, then reach the goal.
function solvePlan(level, opt = {}) {
  const parts = []; let dolls = [], nodes = 0, ticks = 0;
  for (const p of (opt.plan || level.plan || []).concat([null])) {
    const r = solve(level, { ...opt, goal: p ? { doll: p } : opt.goal, dolls }); nodes += r.nodes;
    if (!r.ok) return { ok: false, at: p, dolls, nodes, exhausted: r.exhausted };
    parts.push(r.inputs); ticks += r.ticks; if (p) dolls = dolls.concat([p]); else return { ok: true, parts, dolls, ticks: r.ticks, all: ticks, nodes };
  }
}
function replay(level, inputs, opt) {
  const s = new Sim(level, opt || { loud: false });
  for (const i of inputs) for (let k = 0; k < STEP && !s.dead && !s.won; k++) s.step(i);
  return s;
}
const api = { solve, solvePlan, replay, key, STEP, CLUMSY };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else {
  root.TSolver = api;
  if (typeof importScripts === 'function') root.onmessage = e => {
    const r = solve(e.data.level, { max: 400000, ms: e.data.ms || 25000, clumsy: e.data.clumsy !== false, progress: n => root.postMessage({ progress: n }) });
    root.postMessage(r);
  };
}
})(typeof self !== 'undefined' ? self : this);
