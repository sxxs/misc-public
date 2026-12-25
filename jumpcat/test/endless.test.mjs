// The part after the calendar: it gets harder and it ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './play.mjs';

test('stube: a good player ends some ten doors beyond the calendar', () => {
  const beyond = [];
  for (let seed = 1; beyond.length < 24 && seed <= 60; seed++) {
    const r = play({ seed, sigma: 0.045, endless: true, until: 150, maxTime: 4000 });
    const door = r.doors[r.doors.length - 1].door;
    if (door > 24) beyond.push(door - 24);
  }
  beyond.sort((a, b) => a - b);
  const median = beyond[beyond.length >> 1];
  console.log(`endless: median ${median} doors beyond 24, longest ${beyond[beyond.length - 1]}`);
  assert.ok(median >= 5 && median <= 16, `median ${median}`);
  assert.ok(beyond[beyond.length - 1] < 126, 'a run that never ends');
});

test('a door costs more the further she is', () => {
  const lost = [0, 0], doors = [0, 0];
  for (let seed = 1; seed <= 8; seed++) {
    play({
      seed, sigma: 0.045, endless: true, until: 110, maxTime: 9000,
      onStep: (w) => { if (w.door > 24) w.lives = 3; },             // nobody stops: look at the doors themselves
    }).doors.forEach((d) => {
      const band = d.door >= 25 && d.door < 50 ? 0 : d.door >= 85 ? 1 : -1;
      if (band >= 0) { lost[band] += d.hits + d.falls; doors[band]++; }
    });
  }
  const [near, far] = lost.map((n, i) => n / doors[i]);
  console.log(`endless: lost per door ${near.toFixed(2)} at 25-49, ${far.toFixed(2)} from 85`);
  assert.ok(far >= near, `${far.toFixed(2)} < ${near.toFixed(2)}`);
});
