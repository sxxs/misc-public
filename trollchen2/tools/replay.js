// Replays an exported bug report. Usage: node tools/replay.js report.json [run number]
'use strict';
const fs = require('fs'), { Sim, HZ, TS } = require('../sim.js'), { LEVELS } = require('../levels.js'), { UNTEN } = require('../unten.js');
const rep = JSON.parse(fs.readFileSync(process.argv[2] || 0, 'utf8')), only = +process.argv[3] || 0;
const lv = rep.runLevel || rep.level, quiet = new Set(['land', 'say', 'voice', 'shake', 'tile']);
console.log(`Trollchen ${rep.v}, ${rep.kind}${rep.nr ? ' ' + rep.nr : ''}: ${lv.name} | ${(rep.screen || []).join('x')} | ${rep.ua || ''}`);
if (rep.note) console.log('Notiz:', rep.note); if (rep.errors && rep.errors.length) console.log('JS-Fehler:', rep.errors);
if (rep.runLevel) console.log('Hinweis: Das Level wurde nach den Versuchen geändert.');
if (rep.nr) { const cur = rep.kind === 'story-unten' ? UNTEN[rep.nr - 1] : LEVELS[rep.nr - 1], k = l => JSON.stringify([l.map, l.bodies, l.rules]); if (!cur || k(cur) !== k(lv)) console.log('Hinweis: Dieses Level sieht hier inzwischen anders aus.'); }
console.log(lv.map.join('\n')); let bad = 0;
rep.runs.forEach((r, n) => {
  if (only && n + 1 !== only) return;
  const s = new Sim(lv, { dolls: r.dolls }), inp = []; for (const p of (r.in || '').split(' ').filter(Boolean)) { const [v, c] = p.split('*').map(Number); for (let i = 0; i < c; i++) inp.push(v); }
  console.log(`\nVersuch ${n + 1}: aufgezeichnet ${r.end} nach ${(r.t / HZ).toFixed(2)} s bei Spalte ${(r.x / TS).toFixed(1)}, Zeile ${(r.y / TS).toFixed(1)}`);
  for (const i of inp) { if (s.dead || s.won) break; s.step(i); for (const e of s.ev) if (!quiet.has(e[0])) console.log(`  ${(s.t / HZ).toFixed(2)} s  ${e.join(' ')}`); s.ev.length = 0; if (only && s.t % 30 === 0) console.log(`  ${(s.t / HZ).toFixed(2)} s  Taste ${i}  Spalte ${(s.x / TS).toFixed(2)} Zeile ${(s.y / TS).toFixed(2)}${s.ground ? ' Boden' : ''}`); }
  const same = s.t === r.t && Math.abs(s.x - r.x) < .02 && Math.abs(s.y - r.y) < .02 && (s.dead ? s.cause : s.won ? 'win' : '') === (['offen', 'abbruch'].includes(r.end) ? '' : r.end);
  if (!same) bad++; console.log(same ? '  Nachspiel identisch.' : `  ABWEICHUNG: hier ${s.dead ? s.cause : s.won ? 'win' : 'offen'}, t ${s.t}, x ${s.x.toFixed(2)}, y ${s.y.toFixed(2)}`);
});
process.exitCode = bad ? 1 : 0;
