// node tools/verify-tower.js - every floor in every position, then the daily towers of the coming year (sampled)
const { Worker, isMainThread, parentPort } = require('worker_threads');
const T = require('../tower.js'), { solve } = require('../solver.js');
if (!isMainThread) parentPort.on('message', j => {
  const l = j.ids ? T.assemble(j.ids) : T.tower(j.seed); const bad = l.map.some(r => r.length !== 18);
  const r = solve(l, { max: 150000, clumsy: true, ms: 15000 }), k = j.ids ? { ok: 1 } : solve(l, { max: 150000, goal: 'cookie', ms: 15000 });
  parentPort.postMessage({ ...j, tower: l.tower, ok: r.ok && k.ok && !bad, r: r.ok, k: k.ok, bad });
});
else {
  const jobs = [], n = T.CHUNKS.length, plain = 9;
  for (let i = 0; i < n; i++) for (let f = 0; f < 3; f++) { const ids = [plain, plain, plain]; ids[f] = i; jobs.push({ ids }); }
  const d = new Date(Date.UTC(2026, 11, 24, 12)); const days = +process.argv[2] || 60;
  for (let i = 0; i < days; i++) { jobs.push({ seed: T.daySeed(d), day: d.toISOString().slice(0, 10) }); d.setDate(d.getDate() + (i < 30 ? 1 : 5)); }
  let done = 0, bad = 0; const total = jobs.length;
  for (let w = 0; w < 4; w++) { const k = new Worker(__filename), next = () => jobs.length ? k.postMessage(jobs.shift()) : k.terminate();
    k.on('message', r => { done++; if (!r.ok) { bad++; console.log('✗', JSON.stringify(r)); } if (done === total) { console.log(total + ' Türme geprüft, ' + bad + ' Fehler'); process.exitCode = bad ? 1 : 0; } next(); }); next(); }
}
