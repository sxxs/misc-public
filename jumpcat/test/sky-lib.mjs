// Shared by the sky tests: play one sky door.
import { createWorld, step } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';
import { SKY } from '../js/shared/balance.js';

export const DOORS = SKY.doors;

// lane: 'top' or 'bottom'. input(world, seen) may override what the bot presses.
export function skyDoor({ seed, door, mode = 'stube', lane = 'top', sigma = 0, force = {}, input = null }) {
  const world = createWorld({ seed, startDoor: door, mode, force: { lives: 9, ...force } });
  const bot = createBot({ sigma, seed, lane }), seen = [], start = world.time, lives = world.lives, sky = world.sky;
  while (world.door === door && world.phase !== 'over' && world.time - start < 60) {
    const wish = bot.input(world);
    step(world, input ? input(world, seen, wish) : wish);
    seen.push(...world.events.map((e) => e.type));
    world.events.length = 0;
  }
  return { world, sky, seen, secs: world.time - start, lost: lives - world.lives, done: world.door === door + 1 };
}
