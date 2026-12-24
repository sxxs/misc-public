// How far players of different precision get with three lives, what a door costs them, how the chapter
// starts play and how far the best gets in the endless part. All cores. Run: node jumpcat/test/curve.mjs [runs]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { play } from './play.mjs';
import { BOSS_DOORS } from '../js/shared/const.js';

const SIGMAS = [0.045, 0.075, 0.11, 0.15];
const STARTS = [6, 11, 16, 21], START_SIGMA = 0.075;
const ENDLESS_SIGMA = 0.045, LAST = 120;

function one(job) {
  const { seed, sigma, endless, start = 1 } = job;
  const until = endless ? LAST : start > 1 ? BOSS_DOORS_NEXT(start) - 1 : 24;
  const r = play({ seed, sigma, endless, startDoor: start, until, maxTime: endless ? 6000 : 1200 });
  return { ...job, result: r.result, doors: r.doors.map(({ door, falls, hits, passed }) => ({ door, falls, hits, passed })) };
}
function BOSS_DOORS_NEXT(start) { return +Object.keys(BOSS_DOORS).find((d) => d >= start); }

if (!isMainThread) {
  for (const job of workerData) parentPort.postMessage(one(job));
} else if (!process.env.NODE_TEST_CONTEXT && process.argv[1].endsWith('curve.mjs')) {
  const runs = +process.argv[2] || 200;
  const jobs = [];
  for (let seed = 1; seed <= runs; seed++) {
    for (const sigma of SIGMAS) jobs.push({ seed, sigma });
    for (const start of STARTS) jobs.push({ seed, sigma: START_SIGMA, start });
    jobs.push({ seed, sigma: ENDLESS_SIGMA, endless: true });
  }
  const n = availableParallelism();
  const results = [];
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % n === k) });
    w.on('message', (m) => results.push(m));
    w.on('error', fail);
    w.on('exit', ok);
  })));

  const table = [], summary = [];
  const median = (a, p = 0.5) => a.sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
  for (const sigma of SIGMAS) {
    const lost = [], seen = [], passed = [], ends = [];
    for (const r of results) {
      if (r.sigma !== sigma || r.endless || r.start) continue;
      ends.push(r.doors[r.doors.length - 1].door);
      for (const d of r.doors) {
        seen[d.door] = (seen[d.door] || 0) + 1;
        lost[d.door] = (lost[d.door] || 0) + (d.door > 2 ? d.falls + d.hits : 0);
        if (d.passed) passed[d.door] = (passed[d.door] || 0) + 1;
      }
    }
    for (let door = 1; door <= 24; door++) (table[door] ??= []).push(seen[door] ? (lost[door] || 0) / seen[door] : NaN);
    summary.push(`median final door ${median(ends)}; passed ` + [3, 5, 10, 15, 20, 24].map((door) => `${door}: ${(100 * (passed[door] || 0) / runs).toFixed(0)}%`).join('  '));
  }
  console.log(`lives lost per door (among those who get there), ${runs} runs`);
  console.log('door  ' + SIGMAS.map((s) => `σ${s}`.padStart(8)).join(''));
  for (let door = 1; door <= 24; door++) console.log(String(door).padStart(4) + '  ' + table[door].map((v) => (Number.isNaN(v) ? '-' : v.toFixed(2)).padStart(8)).join(''));
  SIGMAS.forEach((s, i) => console.log(`σ${s} ${summary[i]}`));
  console.log(`σ${START_SIGMA} reaches the chapter boss from ` + STARTS.map((start) => {
    const list = results.filter((r) => r.start === start);
    return `${start}: ${(100 * list.filter((r) => r.result === 'until').length / list.length).toFixed(0)}%`;
  }).join('  '));
  const ends = results.filter((r) => r.endless).map((r) => r.doors[r.doors.length - 1].door);
  console.log(`endless σ${ENDLESS_SIGMA}: run ends at door  median ${median(ends)}  (10th ${median(ends, 0.1)}, 90th ${median(ends, 0.9)}; ${LAST} = still alive)`);
}
