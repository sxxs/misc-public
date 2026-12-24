// The last door: up the tree, three tiers, and then it falls over.
import { say, go, damage, win } from './common.js';
import { emit, addStars } from '../util.js';
import { BAUM_SPEED } from '../baum-plan.js';

function step(world, dt) {
  const b = world.boss, c = world.cat;
  b.t += dt;
  switch (b.state) {
    case 'intro':
      if (b.t >= 1.8) { go(b, 'climb'); say(world, 'fight'); }
      break;
    case 'pat':
      if (b.t >= 1.2) { go(b, 'timber'); say(world, 'end'); }
      break;
    case 'timber':
      if (b.t >= 3) {
        win(world);
        addStars(world, 10 * world.lives);
        world.phase = 'finale';
        emit(world, 'finale', { stars: world.stars, lives: world.lives });
      }
      break;
    default: break;
  }
  if (b.state !== 'done') b.y = c.groundY;
}

// b.toFaden: steps left until the next loose thread
function onLand(world, p) {
  if (p.role === 'step' && !p.done) world.boss.toFaden = 8 - p.n;
}

function onTouch(world, e) {
  const b = world.boss, c = world.cat;
  const p = world.platforms.find((q) => q.id === e.platId);
  if (!p || p.done) return;
  e.state = 'pulled';
  p.done = true;
  b.sway = b.tier = p.tier;
  b.toFaden = p.tier < 3 ? 9 : 0;
  const last = damage(world);
  if (last || p.tier === 3) {
    b.hp = 0;
    go(b, 'pat');
    c.state = 'scene'; c.grounded = true; c.platId = p.id; c.y = c.groundY = p.y; c.vy = 0; c.vx = 0;
  }
}

export default {
  id: 'baum',
  speed: () => BAUM_SPEED,
  init(world) { Object.assign(world.boss, { x: 240, y: 0, w: 300, h: 2000, toFaden: 9 }); },
  step,
  onLand,
  onTouch,
};
