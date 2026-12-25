// Moving things: platforms that react to the cat, collectables, hazards and triggers.
import { DT, PHYS as P } from '../shared/const.js';
import { REWARD, POWER, ROW } from '../shared/balance.js';
import { emit, addStars, addLives, setMood, collectedStars } from './util.js';
import { hurt } from './cat.js';
import { count } from './land.js';
import { WAVE_WAKE } from './generator.js';
import { BOSSES } from './bosses/index.js';

export function stepPlatforms(world) {
  const c = world.cat;
  for (const p of world.platforms) {
    if (p.skin === 'saugi') { taxiStep(world, p); continue; }
    if (p.state === 'idle' && p.kind !== 'branch') continue;
    p.t += DT;
    const on = c.grounded && c.platId === p.id;
    switch (p.kind) {
      case 'cap':
        if (p.state === 'armed') p.crack = Math.min(1, p.t / p.delay);
        if (p.state === 'armed' && p.t >= p.delay) {
          p.state = 'falling'; p.t = 0; p.vy = 0;
          emit(world, 'cap', { x: p.x, y: p.y, w: p.w });
          if (world.challenge.id === 'lawine') count(world, 'lawine');
        } else if (p.state === 'falling') fall(p);
        break;
      case 'bounce':
        if (p.t > 0.2) p.state = 'idle';
        break;
      case 'branch': {
        const to = on ? p.baseY + 24 : p.baseY;
        if (p.y < to) p.y = Math.min(to, p.y + 90 * DT);
        else if (p.y > to) p.y = Math.max(to, p.y - 60 * DT);
        if (on) c.y = c.groundY = p.y;
        if (!on && p.y === p.baseY) p.state = 'idle';
        break;
      }
      case 'stapel':
        if (p.state === 'armed') {
          p.away = on ? 0 : p.away + DT;
          if (p.away >= 0.15) { p.state = 'falling'; p.t = 0; p.vy = 0; }
        } else if (p.state === 'falling') fall(p);
        break;
      default: break;
    }
  }
}

const TAXI_SECS = 5;
// The vacuum: rolls slowly ahead of her, carries her for a while, then stays behind.
function taxiStep(world, p) {
  const c = world.cat;
  if (p.state === 'left') return;
  const ride = world.ride;
  if (!ride) {
    if (p.x + p.w >= p.end) return;
    if (p.x - c.x < 0.8 * world.speed && p.x + p.w > c.x - 40) p.x += 0.6 * world.speed * DT;
    return;
  }
  ride.t += DT;
  const on = c.grounded && c.platId === p.id;
  if (on && ride.t < TAXI_SECS && p.x + p.w < p.end) { p.x = c.x + c.vx * DT - p.w / 2; return; }
  p.state = 'left';                                          // no longer something to stand on
  world.ride = null;
  c.sled = false;
  if (on) { c.grounded = false; c.platId = 0; c.state = 'air'; c.vxAir = c.vx; c.vy = -420; c.jumps = 1; c.coyote = 0; }
  emit(world, 'saugtaxi', { x: c.x, y: p.y, end: true });
}

function fall(p) {
  p.vy += 1600 * DT;
  p.y += p.vy * DT;
  if (p.t > 1.2) p.state = 'gone';
}

function collectStar(world, e) {
  e.state = 'gone';
  addStars(world, e.value);
  collectedStars(world, e.value);
  world.combo += 1;
  emit(world, 'star', { x: e.x, y: e.y, value: e.value, combo: world.combo });
  if (e.door === world.door && !e.optional) world.doorStars.have += 1;
  if (e.of >= ROW.min) {
    const got = (world.rowGot[e.row] ?? 0) + 1;
    world.rowGot[e.row] = got;
    if (got === e.of) {                                       // the whole row
      world.rowStreak += 1;
      addStars(world, Math.min(ROW.max, ROW.bonus + world.rowStreak - 1));
      emit(world, 'row', { n: e.of, x: e.x, y: e.y, streak: world.rowStreak });
    }
  }
  const ch = world.challenge;
  if (e.goal && ch.state === 'open' && (ch.id === 'bogen' || ch.id === 'punkt')) ch.count += 1;
  if (world.greyStep > 0 && world.grey > 0) {
    world.grey = Math.max(0, world.grey - world.greyStep);
    if (world.grey < 1e-6) { world.grey = 0; addStars(world, 10); emit(world, 'grey', {}); }
  }
}

const touches = (c, e, grow = 0) => c.x + P.halfW >= e.x - e.w / 2 - grow && c.x - P.halfW <= e.x + e.w / 2 + grow
  && c.y >= e.y - e.h - grow && c.y - P.catH <= e.y + grow;

function pickup(world, e) {
  const c = world.cat;
  e.state = 'gone';
  if (e.type === 'milch') { if (!addLives(world, 1)) addStars(world, 5); }
  else if (e.type === 'karton') c.box = true;
  else if (e.type === 'minze') { c.big = POWER.minze; c.mood = 'rage'; }
  else if (e.type === 'lametta') c.tinsel = POWER.lametta;
  emit(world, 'pickup', { id: e.type, x: e.x, y: e.y });
}

function dropStep(world, e) {
  if (e.state === 'hang') {
    if (e.x - world.cat.x < 1.45 * Math.max(world.cat.vx, world.speed)) { e.state = 'shake'; e.t = 0; }
  } else if (e.state === 'shake') {
    e.t += DT;
    if (e.t >= 0.6) { e.state = 'fall'; e.t = 0; }
  } else if (e.state === 'fall') {
    e.y = Math.min(e.landY, e.y + 900 * DT);
    if (e.y >= e.landY) { e.state = 'lying'; emit(world, 'drop', { x: e.x, y: e.y, skin: e.skin }); }
  }
}

function deadly(e) {
  switch (e.type) {
    case 'post': case 'haenger': return e.state === 'idle';
    case 'drop': return e.state === 'fall' || e.state === 'lying';
    case 'pulse': return e.state === 'on';
    case 'welle': return e.state === 'idle';
    case 'kugel': return (e.state === 'roll') && e.size === 's';
    default: return false;
  }
}

// Hit and near-miss test against a hazard.
function hazard(world, e) {
  const c = world.cat;
  if (!deadly(e)) return;
  const l = e.x - e.w / 2 + P.hazInset, r = e.x + e.w / 2 - P.hazInset, t = e.y - e.h + P.hazInset;
  const inX = c.x + P.halfW >= l && c.x - P.halfW <= r;
  if (inX) {
    const gapY = Math.max(t - c.y, c.y - P.catH - e.y);
    if (gapY < 0) {
      if (c.big > 0) {
        e.state = 'smashed'; addStars(world, 1);
        emit(world, 'smash', { x: e.x, y: e.y, skin: e.skin || e.type });
      } else if (c.invuln <= 0) { e.hit = true; hurt(world, e.type); }
      else e.hit = true;
    } else e.minGap = Math.min(e.minGap ?? 1e9, gapY);
  } else if (!e.passed && c.x - P.halfW > r) {
    e.passed = true;
    if (!e.hit && e.minGap <= 14 && c.state !== 'carried') {
      c.near = 0.8; setMood(world, 'scared', 0.8);
      emit(world, 'near', { x: e.x, y: e.y });
    }
    if (!e.hit && world.challenge.state === 'open' && e.goal) world.challenge.count += 1;
  }
}

export function stepEntities(world) {
  const c = world.cat;
  if (world.mods.includes('magnet')) c.tinsel = Math.max(c.tinsel, 0.5);   // statically charged
  const active = c.state !== 'carried' && c.state !== 'scene';
  const list = world.entities;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.state === 'gone') continue;
    const dx = e.x - c.x;
    switch (e.type) {
      case 'star': {
        if (e.state === 'flying' || (c.tinsel > 0 && Math.hypot(dx, e.y - 12 - (c.y - 18)) <= POWER.magnet)) {
          e.state = 'flying';
          const tx = c.x, ty = c.y - 6, d = Math.hypot(tx - e.x, ty - e.y), m = 600 * DT + c.vx * DT;
          if (d <= m) { e.x = tx; e.y = ty; } else { e.x += (tx - e.x) / d * m; e.y += (ty - e.y) / d * m; }
        }
        if (active && touches(c, e, 10)) collectStar(world, e);
        else if (!e.missed && e.x < c.x - 60) {
          e.missed = true;
          // a star of the other lane is not one she missed
          if (world.sky && e.x >= world.sky.x0 && e.x < world.sky.end && (e.lane === 'sky') !== (world.cat.lane === 'sky')) continue;
          if (e.door === world.door && !e.optional) world.doorStars.missed += 1;
          if (e.of >= ROW.min && !e.optional) world.rowStreak = 0;
          if (active && world.combo > 0) {
            const had = world.combo;
            world.combo = Math.floor(had / 2);
            if (had >= 5) emit(world, 'combolost', { n: had });
          }
        }
        break;
      }
      case 'milch': case 'karton': case 'minze': case 'lametta':
        if (active && touches(c, e, 10)) pickup(world, e);
        break;
      case 'drop':
        dropStep(world, e);
        if (active) hazard(world, e);
        break;
      case 'pulse': {
        e.t += DT;
        if (e.state === 'off' && e.t >= 1.2) { e.state = 'warn'; e.t = 0; }
        else if (e.state === 'warn' && e.t >= 0.5) { e.state = 'on'; e.t = 0; }
        else if (e.state === 'on' && e.t >= 0.7) { e.state = 'off'; e.t = 0; }
        if (active) hazard(world, e);
        break;
      }
      case 'post': case 'haenger':
        if (active) hazard(world, e);
        break;
      case 'welle':
        // one that was built into a door waits until she is close, then rolls at her
        if (e.wake && e.x - (e.off ?? 0) - c.x < WAVE_WAKE * world.speed) e.wake = false;
        if (!e.wake) e.x -= 60 * DT;
        if (active) hazard(world, e);
        break;
      case 'kugel':
        if (e.wake && e.x - (e.off ?? 0) - c.x < WAVE_WAKE * world.speed) e.wake = false;   // a bunch starts as one
        if (!e.wake) e.x += e.vx * DT;
        if (active) {
          if (e.size === 'B') BOSSES.detlef.onTouch(world, e);
          else hazard(world, e);
        }
        break;
      case 'tasse':
        cupStep(world, e, active);
        break;
      case 'vogel':
        if (active && Math.hypot(dx, (e.y - 9) - (c.y - 18)) <= 60) {
          e.state = 'gone'; addStars(world, 2);
          setMood(world, 'hunt', 0.8);
          emit(world, 'vogel', { x: e.x, y: e.y });
          count(world, 'vogel');
        }
        break;
      case 'faden':
        // however she passes it, she pulls it: standing on its step at or beyond the yarn
        if (active && e.state === 'idle' && c.grounded && c.platId === e.platId && c.x + P.halfW >= e.x - e.w / 2) BOSSES.baum.onTouch(world, e);
        break;
      case 'gurke':
        if (active && e.state === 'idle' && touches(c, e)) {
          e.state = 'used';
          if (c.grounded) { c.grounded = false; c.platId = 0; c.state = 'air'; c.vxAir = c.vx; }
          c.vy = -860; c.bounced = true; c.jumps = 1; c.coyote = 0;
          setMood(world, 'scared', 0.8);
          emit(world, 'gurke', { x: c.x, y: c.y });
          count(world, 'gurke');
        }
        break;
      case 'teig':
        if (active && touches(c, e)) {
          e.state = 'gone';
          addStars(world, 1); collectedStars(world, 1);        // every bite pays at once
          emit(world, 'teig', { x: e.x, y: e.y });
          count(world, 'naschen');
        }
        break;
      case 'haufen':
        if (active && touches(c, e)) {
          e.state = 'gone'; addStars(world, e.n); collectedStars(world, e.n);
          emit(world, 'haufen', { x: e.x, y: e.y });
        }
        break;
      case 'schirm':
        if (active && e.state === 'idle' && Math.abs(dx) <= e.w / 2 && c.y >= e.y - e.h - 40 && c.y <= e.y + 40 && (world.weather === 'niesel' || world.weather2 === 'niesel')) {
          e.state = 'used'; c.wet = 0; addStars(world, REWARD.umbrella);
          emit(world, 'schirm', { x: e.x, y: e.y });
        }
        break;
      case 'punkt':
        dot(world, e);
        break;
      case 'berg': case 'kabel':
        if (world.boss && world.boss.id === 'saugi') BOSSES.saugi.onTouch(world, e);
        break;
      case 'nuss': {
        e.t += DT;
        const u = Math.min(1, e.t / 0.5);
        e.x = e.x0 + (e.x1 - e.x0) * u; e.y = e.y0 + (e.y1 - e.y0) * u - 80 * 4 * u * (1 - u);
        if (u >= 1) e.state = 'gone';
        break;
      }
      default: break;
    }
  }
}

// Something on the edge: her paw goes up just before (state 'wackel'), running past pushes it off.
function cupStep(world, e, active) {
  const c = world.cat, on = active && c.grounded && c.platId === e.platId;
  if (on && e.state === 'idle' && c.x < e.x - 9 && e.x - 9 - c.x <= 0.25 * c.vx) {
    e.state = 'wackel';
    emit(world, 'pfote', { id: e.id, x: e.x, y: e.y });
  }
  if (on && Math.abs(e.x - c.x) <= 24 && c.x >= e.x - 9) {
    e.state = 'gone'; world.stats.schubs += 1;
    world.cups.n += 1;
    addStars(world, REWARD.schubs);
    emit(world, 'schubs', { x: e.x, y: e.y, skin: e.skin, n: world.cups.n, of: world.cups.of });
    count(world, 'schubsen');
  } else if (!e.over && c.x > e.x + 24) {
    e.over = true;
    emit(world, 'schubsmiss', { x: e.x, y: e.y });
  }
}

// The laser dot runs ahead of her along the easiest path and uncovers the stars it passes.
function dot(world, e) {
  const tx = world.cat.x + 220;
  if (tx < e.x) return;
  const path = e.path;
  if (!path.length || tx < path[0].x) return;
  e.x = Math.min(tx, path[path.length - 1].x);
  while (e.i < path.length - 2 && path[e.i + 1].x < e.x) e.i++;
  const a = path[e.i], b = path[e.i + 1] || a;
  e.y = a.y + (b.y - a.y) * Math.max(0, Math.min(1, (e.x - a.x) / (b.x - a.x || 1)));
  while (e.stars.length && e.stars[0].x <= e.x) {
    const s = e.stars.shift();
    world.entities.push({ ...s, id: world.nextId++ });
  }
}

