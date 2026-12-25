// What a platform does when the cat arrives on it. fresh = she came down from the air.
import { PHYS as P } from '../shared/const.js';
import { capDelay, MODES } from '../shared/balance.js';
import { emit } from './util.js';
import { BOSSES } from './bosses/index.js';

export function onLand(world, p, fresh) {
  const c = world.cat;
  c.sled = p.kind === 'sled';
  if (p.bulb === 1) {
    p.bulb = 2;
    emit(world, 'lampe', { x: c.x, y: p.y });
    count(world, 'lichter');
  }
  switch (p.kind) {
    case 'cap':
      if (p.state === 'idle') { p.state = 'armed'; p.t = 0; p.delay = capDelay(p.lvl ?? p.door) * MODES[world.mode].capMul; p.crack = 0; }
      break;
    case 'bounce':
      p.state = 'armed'; p.t = 0;
      c.grounded = false; c.platId = 0; c.state = 'air'; c.vxAir = c.vx;
      c.vy = -(c.held ? P.bounceHold : P.bounce); c.bounced = true; c.jumps = 1; c.coyote = 0;
      if (c.held) count(world, 'markise');
      emit(world, 'bounce', { x: c.x, y: p.y });
      break;
    case 'karton':
      if (p.state === 'idle') {
        p.state = 'armed'; p.t = 0;
        emit(world, 'kartonland', { x: c.x, y: p.y });
        count(world, 'karton');
      }
      break;
    case 'branch': case 'sled': case 'wippe':
      if (p.skin === 'saugi') board(world, p);
      else p.state = 'armed';
      break;
    case 'stapel':
      if (p.state === 'idle') { p.state = 'armed'; p.t = 0; p.away = 0; }
      break;
    default: break;
  }
  // the tree also counts a step she was carried to
  if (world.boss && (fresh || world.boss.id === 'baum')) BOSSES[world.boss.id].onLand(world, p);
}

// The robot vacuum: she sits down and lets herself be driven.
function board(world, p) {
  if (world.ride) return;
  p.state = 'armed'; p.t = 0;
  world.ride = { id: p.id, t: 0 };
  emit(world, 'saugtaxi', { x: world.cat.x, y: p.y });
}

// Progress of the current challenge, if it is the one named.
export function count(world, id, n = 1) {
  const ch = world.challenge;
  if (ch.id === id && ch.state === 'open') ch.count += n;
}
