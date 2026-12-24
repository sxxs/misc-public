// Lives lost per door for players of different precision. Run: node jumpcat/test/curve.mjs [runs]
import { play } from './play.mjs';

const SIGMAS = [0.045, 0.075, 0.11, 0.15];

if (!process.env.NODE_TEST_CONTEXT && process.argv[1].endsWith('curve.mjs')) {
  const runs = +process.argv[2] || 200;
  const table = [], summary = [];
  for (const sigma of SIGMAS) {
    const lost = [], n = [], passed = [];
    for (let seed = 1; seed <= runs; seed++) {
      const r = play({ seed, sigma });
      for (const d of r.doors) {
        n[d.door] = (n[d.door] || 0) + 1;
        lost[d.door] = (lost[d.door] || 0) + (d.door > 2 ? d.falls + d.hits : 0);
        if (d.passed) passed[d.door] = (passed[d.door] || 0) + 1;
      }
    }
    for (let door = 1; door <= 24; door++) (table[door] ??= []).push(n[door] ? (lost[door] || 0) / n[door] : NaN);
    summary.push([5, 10, 15, 20, 24].map((door) => `${door}: ${(100 * (passed[door] || 0) / runs).toFixed(0)}%`).join('  '));
  }
  console.log(`lives lost per door, ${runs} runs`);
  console.log('door  ' + SIGMAS.map((s) => `σ${s}`.padStart(8)).join(''));
  for (let door = 1; door <= 24; door++) console.log(String(door).padStart(4) + '  ' + table[door].map((v) => (Number.isNaN(v) ? '-' : v.toFixed(2)).padStart(8)).join(''));
  SIGMAS.forEach((s, i) => console.log(`σ${s} passed door  ${summary[i]}`));
}
