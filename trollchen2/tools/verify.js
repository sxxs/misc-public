// node tools/verify.js [level numbers]  - proves every level and writes proof.js
const fs = require('fs'), path = require('path');
const { Worker, isMainThread, parentPort } = require('worker_threads');
const { LEVELS } = require('../levels.js'), { UNTEN } = require('../unten.js'), S = require('../sim.js'), { solve, solvePlan, replay, CLUMSY } = require('../solver.js');
// i below 100: stage i, from 100 on: the underworld of stage i - 100
function check(i) {
  const l = i < 100 ? LEVELS[i] : UNTEN[i - 100], out = { i, name: l.name, err: [] };
  l.map.forEach((r, k) => { if (r.length !== 18) out.err.push('Zeile ' + k + ' hat ' + r.length); });
  const flat = l.map.join(''); if ((flat.match(/S/g) || []).length !== 1) out.err.push('Start');
  if (!flat.includes('K')) out.err.push('kein Keks');
  // nothing deadly may appear closer than three tiles to where the player triggers it
  for (const r of l.rules || []) for (const [t, op, id, to, , from] of r.do) {
    const b = t < .3 && r.on[0] === 'zone' && (l.bodies || []).find(b => b.id === id); if (!b || !(b.k === 'saw' || b.k === 'guard' || b.skin === 'crusher')) continue;
    const p = op === 'tp' ? to : b.hide && /^(go|patrol|wrap|chasex?|drop)$/.test(op) ? from || b.at : null; if (!p) continue;
    const [, zx, zy, zw, zh] = r.on, [, , w = 1, h = 1] = b.at, gap = Math.max(p[0] - zx - zw, zx - p[0] - w, p[1] - zy - zh, zy - p[1] - h); if (gap < 3) out.err.push(id + ' erscheint ohne Abstand (' + gap + ')');
  }
  if (out.err.length) return out;
  if (l.dolls) {                                  // stages with dolls: every fall of the plan, then the door
    const go = o => solvePlan(l, { max: 300000, ...o }), n = go({}), c = go({ clumsy: true }), k = go({ goal: 'cookie', clumsy: true }), kn = go({ goal: 'cookie' }), at = r => r.at ? 'Figur ' + r.at : 'Tür';
    if (!n.ok) out.err.push('NICHT LÖSBAR bei ' + at(n)); if (!c.ok) out.err.push('nur pixelgenau lösbar bei ' + at(c)); if (!k.ok || !kn.ok) out.err.push('Keks nicht erreichbar bei ' + at(k.ok ? kn : k));
    if (l.plan.length > l.dolls) out.err.push('Plan braucht zu viele Figuren');
    for (let q = 0; q < l.plan.length; q++) if (solve(l, { max: 120000, dolls: l.plan.filter((_, j) => j !== q) }).ok) out.err.push('geht auch ohne Figur ' + l.plan[q]);
    if (n.ok) { let D = []; n.parts.forEach((p, j) => { const r = replay(l, p, { loud: false, dolls: D }); if (j < l.plan.length) D = S.layDoll(r); else { if (!r.won) out.err.push('Replay scheitert'); out.rules = r.rules.map(x => x ? 1 : 0).join(''); } }); const P = n.parts.map(p => p.join('')); out.in = P.pop(); out.p = P; out.t = n.ticks; }
    if (kn.ok) out.tk = kn.ticks; out.nodes = [n.nodes, c.nodes, k.nodes]; out.tc = c.ticks; return out;
  }
  const n = solve(l, { max: 300000 }), c = solve(l, { max: 300000, clumsy: true }), k = solve(l, { goal: 'cookie', max: 300000, clumsy: true });
  const kn = solve(l, { goal: 'cookie', max: 300000 });
  if (!n.ok) out.err.push('NICHT LÖSBAR'); if (!c.ok) out.err.push('nur pixelgenau lösbar'); if (!k.ok || !kn.ok) out.err.push('Keks nicht erreichbar');
  if (n.ok) { const r = replay(l, n.inputs); if (!r.won) out.err.push('Replay scheitert'); out.t = n.ticks; out.in = n.inputs.join(''); out.rules = r.rules.map(x => x ? 1 : 0).join(''); }
  if (kn.ok) { const r = replay(l, kn.inputs); if (!r.won || !r.cookie) out.err.push('Keks-Replay scheitert'); out.tk = kn.ticks; }
  if (l.dare) for (const clumsy of [false, true]) { const d = solve(l, { dare: l.dare, max: 300000, clumsy }); if (!d.ok) out.err.push('Mutprobe nicht schaffbar' + (clumsy ? ' (ungeschickt)' : '')); else if (!clumsy) { if (!S.dareWon(replay(l, d.inputs), l.dare)) out.err.push('Mutproben-Replay scheitert'); out.td = d.ticks; } }
  if (i < 100 && l.unten) for (const clumsy of [false, true]) { if (!solve(l, { goal: 'unten', max: 300000, clumsy }).ok) out.err.push('Loch zur Unterwelt nicht erreichbar'); else if (!solve(l, { goal: 'beides', max: 300000, clumsy }).ok) out.err.push('Socke und Unterwelt nicht in einem Lauf' + (clumsy ? ' (ungeschickt)' : '')); }
  out.nodes = [n.nodes, c.nodes, k.nodes]; out.tc = c.ticks;
  return out;
}
if (!isMainThread) parentPort.on('message', i => parentPort.postMessage(check(i)));
else {
  const sel = process.argv.slice(2).map(x => x - 1), todo = sel.length ? sel.slice() : LEVELS.map((_, i) => i).concat(Object.keys(UNTEN).map(i => +i + 100)), res = [], total = todo.length;
  for (let w = 0; w < 4; w++) {
    const wk = new Worker(__filename, { resourceLimits: { maxOldGenerationSizeMb: 3000 } });
    const next = () => todo.length ? wk.postMessage(todo.shift()) : wk.terminate();
    wk.on('message', r => {
      res.push(r); console.log((r.i < 100 ? String(r.i + 1) : 'U' + (r.i - 99)).padStart(3), r.name.padEnd(17), r.err.length ? '✗ ' + r.err.join(', ') : '✓', (r.t / 120 || 0).toFixed(1) + 's', 'Keks ' + (r.tk / 120 || 0).toFixed(1) + 's', r.td ? 'Mutprobe ' + (r.td / 120).toFixed(1) + 's' : '', 'Trolle ' + r.rules, (r.nodes || []).join('/'));
      if (res.length === total) {
        const bad = res.filter(r => r.err.length); console.log(bad.length ? bad.length + ' FEHLER' : 'Alle ' + total + ' bewiesen.');
        if (!sel.length && !bad.length) { res.sort((a, b) => a.i - b.i); fs.writeFileSync(path.join(__dirname, '../proof.js'), '// Generated by tools/verify.js: a working solution for every level (one key state per 0.1 s) and its time in ticks.\nself.TProof=' + JSON.stringify(res.filter(r => r.i < 100).map(r => ({ t: r.t, tk: r.tk, p: r.p, in: r.in }))) + ';\nself.TProofU=' + JSON.stringify(Object.fromEntries(res.filter(r => r.i >= 100).map(r => [r.i - 100, { t: r.t, in: r.in }]))) + ';\n'); }
        process.exitCode = bad.length ? 1 : 0;
      }
      next();
    });
    wk.on('error', e => { console.log('worker', e.message); process.exit(1); });
    next();
  }
}
