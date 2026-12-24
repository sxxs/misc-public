// node tools/verify-tower-all.js - proves all combinations of three floors (about 5000, long run)
const { Worker, isMainThread, parentPort } = require('worker_threads');
const T = require('../tower.js'), { solve } = require('../solver.js'), n = T.CHUNKS.length;
if (!isMainThread) parentPort.on('message', a => {
  const bad = [];
  for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) if (a !== b && b !== c && a !== c) {
    const l = T.assemble([a, b, c]); if (!solve(l, { max: 150000, clumsy: true }).ok && !solve(l, { max: 900000 }).ok) bad.push([a, b, c]);
  }
  parentPort.postMessage([a, bad]);
});
else {
  const jobs = [...Array(n).keys()]; let done = 0, bad = 0;
  for (let w = 0; w < 3; w++) { const k = new Worker(__filename), next = () => jobs.length ? k.postMessage(jobs.shift()) : k.terminate();
    k.on('message', ([a, b]) => { bad += b.length; console.log('unten/oben', a, b.length ? '✗ ' + JSON.stringify(b) : '✓'); if (++done === n) { console.log(n * (n - 1) * (n - 2) + ' Kombinationen, ' + bad + ' Fehler'); process.exitCode = bad ? 1 : 0; } next(); }); next(); }
}
