// A bot that wants every star: it follows the perfect bot and, where that would leave one behind,
// tries jumps ahead of time on a copy of the world and takes the best.
import { step, snapshot, createWorld } from '../js/sim/world.js';
import { createBot } from '../js/sim/bot.js';
import { DT } from '../js/shared/const.js';

const SECS = 1.9, EVERY = 5;
const DELAYS = [0, 0.05, 0.1, 0.15, 0.22, 0.3, 0.4, 0.55, 0.7], HOLDS = [0.04, 0.12, 0.22, 0.5], DOUBLES = [null, 0.12, 0.25, 0.4, 0.55];

// only what the next two seconds can touch
function copy(world) {
  const x0 = world.cat.x - 400, x1 = world.cat.x + 1400;
  const near = { ...world, events: [],
    entities: world.entities.filter((e) => e.x > x0 && e.x < x1),
    platforms: world.platforms.filter((p) => p.x + p.w > x0 && p.x < x1) };
  return createWorld({ resume: snapshot(near) });
}

// jump = null: just the perfect bot. Otherwise { at, hold, dbl }: press at `at`, again dbl later.
function trial(world, jump, wanted) {
  const w = copy(world);
  const bot = createBot({ seed: 1 });
  let lives = w.lives + (w.cat.box ? 1 : 0), falls = w.stats.falls, got = 0, late = 0;
  const end = w.tick + Math.round(SECS / DT);
  for (let n = 0; w.tick < end && w.phase !== 'over'; n++) {
    let input;
    const t = n * DT;
    if (jump && t < jump.at + (jump.dbl ?? jump.hold) + 0.25) {
      const second = jump.dbl !== null && t >= jump.at + jump.dbl;
      input = {
        down: (t >= jump.at && t < jump.at + jump.hold) || (second && t < jump.at + jump.dbl + 0.4),
        pressed: (t >= jump.at && t - DT < jump.at) || (second && t - DT < jump.at + jump.dbl) ? 1 : 0,
      };
    } else input = bot.input(w);
    step(w, input);
    for (const e of w.events) if (e.type === 'star') { got += 1; late += t; }
    w.events.length = 0;
    if (w.phase === 'finale') break;
  }
  const hurt = lives - (w.lives + (w.cat.box ? 1 : 0)) > 0 || w.stats.falls > falls;
  const missed = wanted.filter((id) => w.entities.some((e) => e.id === id && e.state !== 'gone' && e.x < w.cat.x - 20)).length;
  const all = wanted.every((id) => !w.entities.some((e) => e.id === id && e.state !== 'gone'));
  return { all, hurt, score: (hurt ? -1000 : 0) + got * 10 - missed * 30 - late * 0.01 };
}

export function createCollector({ seed = 1 } = {}) {
  const bot = createBot({ seed });
  let plan = null, wait = 0, t0 = 0;
  return {
    input(world) {
      const c = world.cat, base = bot.input(world);
      if (plan) {
        const t = (world.tick - t0) * DT;
        const second = plan.dbl !== null && t >= plan.dbl;
        const pressed = t === 0 || (second && t - DT < plan.dbl) ? 1 : 0;
        const down = t < plan.hold || (second && t < plan.dbl + 0.4);
        if (t > (plan.dbl === null ? plan.hold : plan.dbl + 0.4)) plan = null;
        return { down, pressed };
      }
      if (world.boss || c.state === 'carried' || c.state === 'scene' || c.state === 'ride') return base;
      if (--wait > 0) return base;
      wait = EVERY;
      const wanted = world.entities.filter((e) => (e.type === 'star' || e.type === 'teig') && e.state !== 'gone' && !e.optional && e.x > c.x - 10 && e.x < c.x + 1.3 * c.vx).map((e) => e.id);
      if (!wanted.length) return base;
      const usual = trial(world, null, wanted);
      if (!usual.hurt && usual.all) return base;
      let best = usual, at = null;
      for (const delay of DELAYS) for (const hold of HOLDS) for (const dbl of DOUBLES) {
        const jump = { at: delay, hold, dbl };
        const r = trial(world, jump, wanted);
        if (r.score > best.score + 0.001) { best = r; at = jump; }
      }
      if (!at) return base;
      if (at.at > 0.02) { wait = Math.min(EVERY, Math.max(1, Math.floor(at.at / DT))); return usual.hurt ? base : { down: base.down, pressed: 0 }; }
      plan = at; t0 = world.tick;
      return { down: true, pressed: 1 };
    },
  };
}
