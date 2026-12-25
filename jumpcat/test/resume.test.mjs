// A run resumed at the start of any door goes on exactly like the one that was never stopped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, continueEndless, snapshot, canResume } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';

// Play with a bot, note what was pressed at every step, take a snapshot at every door and then
// replay each door from its snapshot with the same input.
function check(options, { doors = 34, every = 1 } = {}) {
  const world = createWorld(options);
  const bot = createBot({ sigma: 0.04, seed: options.seed ?? 3 });
  const inputs = [], marks = [];
  const note = (events) => {
    for (const e of events) if (e.type === 'door') marks.push({ at: inputs.length, door: e.door, snap: snapshot(world) });
  };
  note(drainEvents(world));
  const states = [];                                        // the world at the next door start
  while (marks.length && marks[marks.length - 1].door < doors && world.phase !== 'over' && inputs.length < 120 * 900) {
    const input = bot.input(world);
    inputs.push({ down: input.down, pressed: input.pressed });
    step(world, input);
    const before = marks.length;
    note(drainEvents(world));
    if (marks.length > before) states.push(JSON.stringify(snapshot(world)));
    if (world.phase === 'finale') {
      continueEndless(world);
      inputs.push(null);
      note(drainEvents(world));
      states.push(JSON.stringify(snapshot(world)));
    }
  }
  for (let i = 0; i < states.length; i += every) {
    const stored = JSON.parse(JSON.stringify(marks[i].snap));
    assert.ok(canResume(stored), `door ${marks[i].door}`);
    const again = createWorld({ resume: stored });
    const first = drainEvents(again);
    assert.equal(first[0].type, 'door');
    assert.equal(first[0].door, marks[i].door);
    for (let k = marks[i].at; k < marks[i + 1].at; k++) {
      if (inputs[k] === null) continueEndless(again);
      else step(again, inputs[k]);
    }
    assert.equal(JSON.stringify(snapshot(again)), states[i], `door ${marks[i].door} goes on differently`);
  }
  return marks;
}

test('resume: stube, with forks, bosses and the endless part', () => {
  const marks = check({ seed: 3, force: { lives: 9 } });
  assert.ok(marks[marks.length - 1].door >= 30, `only reached door ${marks[marks.length - 1].door}`);
});

test('resume: strasse', () => { check({ seed: 5, mode: 'strasse', force: { lives: 9 } }, { doors: 14 }); });

test('resume: today\'s run', () => { check({ daily: '2026-12-25', force: { lives: 9 } }, { doors: 18 }); });

test('resume: eggs are kept, useless snapshots are ignored', () => {
  const world = createWorld({ seed: 2, eggs: { nacht: true }, mode: 'strasse' });
  assert.deepEqual(createWorld({ resume: snapshot(world) }).eggs, { nacht: true });
  for (const junk of [null, {}, { snap: 0 }, { ...snapshot(world), phase: 'over' }]) {
    assert.equal(canResume(junk), false);
    assert.equal(createWorld({ seed: 9, resume: junk }).seed, 9);
  }
});

test('a run saved by 2.2 goes on in the new version', () => {
  for (const startDoor of [1, 2, 6, 16]) {
    const old = JSON.parse(JSON.stringify(snapshot(createWorld({ seed: 4, startDoor }))));
    for (const key of ['boxStars', 'rowGot', 'rowStreak', 'doorStars', 'cups']) delete old[key];
    const world = createWorld({ resume: old }), bot = createBot({ sigma: 0, seed: 4 });
    while (world.door < startDoor + 2 && world.time < 120 && world.phase === 'run') step(world, bot.input(world));
    assert.equal(world.door, startDoor + 2);
    assert.ok(Number.isFinite(world.stars) && Number.isFinite(world.boxStars));
  }
});
