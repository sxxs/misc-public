// Shared by the tests and curve.mjs: let the bot play and write down what happened per door.
import { createWorld, step, drainEvents, continueEndless } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';

export function play({ seed = 1, sigma = 0, startDoor = 1, retry = 0, mode, until = 24, maxTime = 1200, force, bot, onStep, endless = false } = {}) {
  const world = createWorld({ seed, startDoor, force, retry, mode });
  drainEvents(world);
  const player = bot || createBot({ sigma, seed });
  const doors = [];
  let cur = null;
  const open = (door, challenge, boss, weather) => {
    cur = { door, challenge, boss, weather, taxi: !!world.taxiDoor && world.taxiDoor === door, t0: world.time, falls: 0, hits: 0, win: null, time: 0, bossTime: null, passed: false, free: world.door <= 2 };
    doors.push(cur);
  };
  open(world.door, world.challenge.id, world.boss?.id ?? null, world.weather);
  let bossStart = 0;
  const done = (result) => { cur.time = world.time - cur.t0; return { world, doors, result }; };
  while (world.time < maxTime) {
    step(world, player.input(world));
    if (onStep) onStep(world);
    for (const e of drainEvents(world)) {
      if (e.type === 'door') {
        cur.time = world.time - cur.t0;
        cur.passed = true;
        if (e.door > until) return { world, doors, result: 'until' };
        open(e.door, e.challenge, e.boss, e.weather);
      } else if (e.type === 'fall') cur.falls++;
      else if (e.type === 'hit') cur.hits++;
      else if (e.type === 'goal') cur.win = e.win;
      else if (e.type === 'boss') {
        if (e.step === 'intro') bossStart = world.time;
        // the tree is beaten when it starts to fall; the others when they are done
        if (e.step === (e.id === 'baum' ? 'end' : 'done')) cur.bossTime = world.time - bossStart;
      }
    }
    if (world.phase === 'finale') {
      cur.passed = true;
      if (!endless) return done('finale');
      cur.time = world.time - cur.t0;
      continueEndless(world);
    }
    if (world.phase === 'over') return done('over');
  }
  return done('timeout');
}
