// node tools/sackgassen.js [level numbers, u46 = the underworld of 46, tNAME = one floor of the tower]
// Looks for dead ends: places where the player can neither win nor lose any more. verify.js only shows that a way exists.
// 1. wander: spread over the level, preferring places and events seen rarely, and keep samples of every situation met
// 2. from every sample, search for any way out (door or death). None found: dead end. Far away and no door either: tedious.
const path = require('path'), D = process.env.SPIEL ? path.resolve(process.env.SPIEL) : path.join(__dirname, '..');   // SPIEL: folder of another version
const { Worker, isMainThread, parentPort } = require('worker_threads');
const S = require(D + '/sim.js'), { Sim, HZ, TS } = S, { LEVELS } = require(D + '/levels.js'), { UNTEN } = require(D + '/unten.js'), T = require(D + '/tower.js'), V = require('../solver.js');
const MORE = +process.env.GRUENDLICH || 1, INPUTS = [0, S.L, S.R, S.J, S.L | S.J, S.R | S.J, 'wait'], LONG = [...INPUTS, 'long'], len = i => i === 'wait' ? 5 : i === 'long' ? 25 : 1;   // stand still for half a second or two and a half
class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; let i = a.length; a.push(n); while (i) { const p = (i - 1) >> 1; if (a[p].f <= n.f) break; a[i] = a[p]; i = p; } a[i] = n; }
  pop() { const a = this.a, t = a[0], n = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= n.f) break; a[i] = a[c]; i = c; } a[i] = n; } return t; }
}
const levelOf = n => n[0] === 'u' ? UNTEN[n.slice(1) - 1] : n[0] === 't' ? T.assemble([9, +n.slice(1), 9]) : LEVELS[n - 1];
const step = (s, i) => { const c = s.clone(); c.door = s.door && c.body('door'); for (let k = V.STEP * len(i), inp = len(i) > 1 ? 0 : i; k > 0 && !c.dead && !c.won; k--) c.step(inp); return c; };
const begin = (l, dolls) => { const s = new Sim(l, { loud: false, dolls }); s.usesIdle = (l.rules || []).some(r => r.on[0] === 'idle'); s.usesJumps = (l.rules || []).some(r => r.on[0] === 'jump'); return s; };
const wayOf = n => { const w = []; for (; n.p; n = n.p) if (n.i === 'wait') w.push(0, 0, 0, 0, 0); else w.push(n.i); return w.reverse().join(''); };
// what has happened so far, without where the player stands
const story = s => s.rules.join('') + '|' + s.bodies.map(b => b.gone ? 'x' : b.k === 'block' || b.k === 'door' ? (b.x / 20 | 0) + '.' + (b.y / 20 | 0) + (b.lock ? 'L' : '') : '').join(',') + '|' + s.tilesHash + (s.cookie ? 'k' : '') + s.g;

function wander(l, dolls, max) {
  const open = new Heap(), seen = new Set(), visits = new Map(), samples = new Map(), falls = [], s0 = begin(l, dolls);
  const plan = (l.rules || []).some(r => r.do.some(a => a[0] >= 3)), still = s => s.ground && (plan || !s.pend.length);   // a long timetable never settles
  open.push({ f: 0, s: s0, p: null, i: 0 }); let nodes = 0;
  while (open.a.length && nodes < max) {
    const n = open.pop(), s = n.s; nodes++;
    if (still(s)) {             // settled: worth a sample, one per three columns and two rows
      const a = story(s), b = (s.x / 60 | 0) + ',' + (s.y / 40 | 0); let m = samples.get(a); if (!m) samples.set(a, m = new Map()); if (!m.has(b)) m.set(b, n);
    }
    for (const i of INPUTS) {
      const c = step(s, i); if (c.dead) { if (l.dolls && falls.length < 400) falls.push(S.layDoll(c)); continue; } if (c.won || c.t > 60 * HZ) continue;
      const k = V.key(c, 2); if (seen.has(k)) continue; seen.add(k);
      const q = (c.x / 20 | 0) + (c.y / 20 | 0) * 18 + ',' + c.rules.join('') + c.pend.length + (c.usesIdle ? Math.min(9, c.idle / 60 | 0) : ''), v = (visits.get(q) || 0) + 1; visits.set(q, v);
      open.push({ f: v * 40 + c.t * .5, s: c, p: n, i });
    }
    if (!still(s)) n.s = null;
  }
  return { samples, falls, nodes, all: !open.a.length };
}
// a way to the door or to a death: the shortest one, or (fresh) by preferring places and events seen rarely; z: 2 coarse, 1 fine
function out(from, max, z, fresh) {
  const visits = new Map(), F = c => { if (!fresh) return c.t; const q = (c.x / 20 | 0) + (c.y / 20 | 0) * 18 + ',' + c.rules.join('') + c.pend.length + (c.usesIdle ? Math.min(9, c.idle / 60 | 0) : ''), v = (visits.get(q) || 0) + 1; visits.set(q, v); return v * 40 + (c.t - from.t) * .5; };
  const tidy = (from.level.rules || []).findIndex(r => r.do.some(a => a[1] === 'neu')); if (tidy >= 0 && from.rules[tidy]) return { ok: true, s: 0, by: 'Aufräumen' };   // the game itself points at the button
  const open = new Heap(), seen = new Set(), s0 = from.clone(); s0.usesIdle = from.usesIdle; s0.usesJumps = from.usesJumps; open.push({ f: s0.t, s: s0 }); let nodes = 0;
  while (open.a.length && nodes < max) {
    const s = open.pop().s; nodes++;
    for (const i of fresh ? LONG : INPUTS) { const c = step(s, i); if (c.won || c.dead || tidy >= 0 && c.rules[tidy]) return { ok: true, s: (c.t - from.t) / HZ, by: c.won ? 'Tür' : c.dead ? c.cause : 'Aufräumen' }; if (c.t - from.t > 90 * HZ) continue; const k = V.key(c, z); if (!seen.has(k)) { seen.add(k); open.push({ f: F(c), s: c }); } }
  }
  return { ok: false, all: !open.a.length, nodes };
}
function check(name) {
  const l = levelOf(name), res = { name, title: l.name || 'Etage ' + name.slice(1), dead: [], far: [], open: 0, situations: 0, samples: 0 }, t0 = Date.now();
  const look = (dolls, max, few) => {
    const w = wander(l, dolls, max), list = []; res.all = w.all;
    // round robin over the situations, so that a few with many places do not crowd out the rest
    const rows = [...w.samples.values()].map(m => [...m.values()]); for (let k = 0; k < 12 && list.length < few; k++) for (const r of rows) if (r[k] && list.length < few) list.push(r[k]);
    res.situations += rows.length; res.samples += list.length; const told = new Set();
    for (const n of list) {
      const tag = n.s.rules.join(''); if (told.has(tag)) continue;
      let r = out(n.s, 6000, 2), sure = r.all; if (!r.ok) r = out(n.s, 25000 * MORE, 2, true); sure = sure || r.all;
      if (!r.ok) { const d = V.solve(l, { from: n.s, max: 80000 * MORE, maxT: n.s.t / HZ + 60 }); if (d.ok) r = { ok: true, s: d.ticks / HZ - n.s.t / HZ, by: 'Tür' }; }
      if (!r.ok) r = out(n.s, 25000 * MORE, 1, true);
      const at = { x: +(n.s.x / TS).toFixed(1), y: +(n.s.y / TS).toFixed(1), rules: tag, t: +(n.s.t / HZ).toFixed(1), dolls, way: wayOf(n) };
      if (!r.ok) { told.add(tag); res.dead.push({ ...at, sure }); }
      else if (r.s > 6 && !/T|A/.test(r.by)) { const d = V.solve(l, { from: n.s, max: 60000, maxT: n.s.t / HZ + 40 }); if (!d.ok && !d.exhausted) { told.add(tag); res.open++; } else if (!d.ok) { told.add(tag); res.far.push({ ...at, s: +r.s.toFixed(1), by: r.by, sure: d.exhausted }); } }
    }
    return w;
  };
  let w = look(null, 12000 * MORE, 500 * MORE);
  if (l.dolls) { let R = 5; const sets = new Map(); for (let k = 0; k < 6 * MORE && w.falls.length; k++) { R = R * 16807 % 2147483647; const d = w.falls[R % w.falls.length]; sets.set(JSON.stringify(d), 1); w = look(d, 5000, 60); } res.sets = sets.size; }
  res.sec = +((Date.now() - t0) / 1000).toFixed(0); return res;
}
if (!isMainThread) parentPort.on('message', n => parentPort.postMessage(check(n)));
else {
  const all = LEVELS.map((_, i) => '' + (i + 1)).concat(Object.keys(UNTEN).map(i => 'u' + (+i + 1)), T.CHUNKS.map((_, i) => 't' + i)), todo = process.argv.length > 2 ? process.argv.slice(2) : all, total = todo.length; let done = 0, bad = 0, far = 0;
  for (let i = 0; i < Math.min(4, total); i++) {
    const k = new Worker(__filename), next = () => todo.length ? k.postMessage(todo.shift()) : k.terminate();
    k.on('error', e => { console.log('FEHLER', e); process.exitCode = 1; });
    k.on('message', r => {
      done++; bad += r.dead.length ? 1 : 0; far += r.far.length ? 1 : 0;
      console.log((r.dead.length ? '✗' : r.far.length ? '~' : '✓'), r.name.padStart(4), r.title.padEnd(20), r.situations + ' Lagen, ' + r.samples + ' Proben' + (r.sets ? ', ' + r.sets + ' Figurenlagen' : '') + (r.open ? ', ' + r.open + ' unklar (Tod erreichbar, Weg zur Tür in der Zeit nicht gefunden)' : '') + ', ' + r.sec + ' s');
      for (const d of r.dead) console.log('       SACKGASSE' + (d.sure ? '' : ' (vermutlich)'), JSON.stringify(d)); for (const d of r.far) console.log('       zäh: nur noch sterben, frühestens nach ' + d.s + ' s (' + d.by + ')' + (d.sure ? '' : ', vermutlich'), JSON.stringify(d));
      if (done === total) { console.log(total + ' geprüft, ' + bad + ' mit Sackgasse, ' + far + ' zäh'); if (bad) process.exitCode = 1; } next();
    }); next();
  }
}
