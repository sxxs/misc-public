import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './play.mjs';
import { MODES, SKY } from '../js/shared/balance.js';

export function perfectRuns(mode, RUNS = 200) {
  test(`perfect bot, ${mode}: ${RUNS} runs over doors 1-24`, () => {
    const doors = {}, challenges = {}, bosses = {};
    let finished = 0, falls = 0, outside = 0, normal = 0;
    for (let seed = 1; seed <= RUNS; seed++) {
      const r = play({ seed, mode });
      if (r.result === 'finale') finished++;
      for (const d of r.doors) {
        const a = (doors[d.door] ??= { n: 0, hits: 0 });
        a.n++; a.hits += d.hits; falls += d.falls;
        if (d.boss) {
          const b = (bosses[d.boss] ??= { min: 99, max: 0 });
          if (d.bossTime !== null) { b.min = Math.min(b.min, d.bossTime); b.max = Math.max(b.max, d.bossTime); }
        } else if (d.passed) {
          normal++;
          // the door with the vacuum ride carries an extra stretch
          const more = MODES[mode].secs;                     // the street's doors are longer
          if (d.time < 13 + more - (d.challenge === 'schlitten' ? 1 : 0) || d.time > more + (d.taxi ? 32 : SKY.doors.includes(d.door) ? 30 : d.challenge === 'vogel' ? 23 : 21)) outside++;   // up and along the sky
          if (!d.challenge) continue;   // plain fallback door
          const c = (challenges[d.challenge] ??= { n: 0, won: 0 });
          c.n++; if (d.win) c.won++;
        }
      }
    }
    // for the tree the boss time ends when it starts to fall (the show after that lasts 3 s more)
    console.log('bosses (s):', Object.entries(bosses).map(([k, b]) => `${k} ${b.min.toFixed(1)}-${b.max.toFixed(1)}`).join(', '));
    console.log('challenges won:', Object.entries(challenges).map(([k, c]) => `${k} ${(100 * c.won / c.n).toFixed(0)}%`).join(', '));
    console.log(`doors with an odd length: ${outside}/${normal}, falls: ${falls}`);
    assert.equal(finished, RUNS);
    assert.equal(falls, 0);
    for (const [door, a] of Object.entries(doors)) assert.ok(a.hits / a.n <= 0.03, `door ${door}: ${(a.hits / a.n).toFixed(3)} hits`);
    for (const [id, b] of Object.entries(bosses)) assert.ok(b.min >= (mode === 'strasse' ? 13 : 20) && b.max <= 45, `${id}: ${b.min.toFixed(1)}-${b.max.toFixed(1)} s`);
    for (const [id, c] of Object.entries(challenges)) assert.ok(c.won / c.n >= 0.9, `${id}: ${c.won}/${c.n}`);
    assert.equal(outside, 0, `${outside} doors with an odd length`);
  });
}
