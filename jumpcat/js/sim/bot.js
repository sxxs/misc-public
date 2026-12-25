// A scripted player for tests and balancing. It only looks 700 u ahead, like a player would,
// and every planned moment is off by a normally distributed error with the given sigma.
import { touchable } from './sky.js';
import { surfaceY } from './util.js';
import { SKY } from '../shared/balance.js';
import { DT, PHYS as P } from '../shared/const.js';
import { makeRng, rnd, hash } from '../shared/rng.js';
import { airStep, reach } from './physics.js';
import { swoopHeight } from './bosses/gans.js';
import { hangerHit } from './phrases.js';

const HOLDS = [0.07, 0.16, 0.5];
const BIRD_LEAD = 0.27;

const gravity = (world) => (world.floaty || world.weather === 'polar' || world.weather2 === 'polar' ? P.polarG : 1)
  * (world.cat.lane === 'sky' && world.sky?.theme === 'mond' ? SKY.moonG : 1);

// A bunch of baubles or falling things is one wide obstacle to a player's eye.
function bunched(list) {
  const out = [], by = new Map();
  for (const e of list) {
    if (!e.clu || e.state === 'gone' || e.state === 'smashed') { out.push(e); continue; }
    let o = by.get(e.clu);
    if (!o) { by.set(e.clu, o = { ...e }); out.push(o); continue; }
    const l = Math.min(o.x - o.w / 2, e.x - e.w / 2), r = Math.max(o.x + o.w / 2, e.x + e.w / 2);
    o.x = (l + r) / 2; o.w = r - l;
  }
  return out;
}

// fork: which way at a fork; lane: whether it goes up at a sky door ('top' | 'bottom'). Without either it
// takes the stair in about every second door, by seed.
export function createBot({ sigma = 0, seed = 1, fork, lane = fork } = {}) {
  const goesUp = (world) => (lane ? lane === 'top' : (hash(seed, world.door, 'lane') & 1) === 1);
  const r = makeRng((seed * 7919 + 13) >>> 0);
  const errors = new Map();
  let holdUntil = -1, airPress = null, lastT = 0;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd(r))) * Math.cos(2 * Math.PI * rnd(r));
  const err = (key) => {
    let e = errors.get(key);
    if (e === undefined) { e = gauss() * sigma; errors.set(key, e); if (errors.size > 500) errors.delete(errors.keys().next().value); }
    return e;
  };

  // on the way up or above, where her own hand also decides how long the button stays down
  const high = (world) => !!world.sky && (world.cat.stair || world.cat.lane === 'sky');
  const sloppy = (world, hold) => (sigma && high(world) ? Math.max(0.01, hold + gauss() * sigma * 2) : hold);

  function input(world) {
    const c = world.cat, t = world.time;
    if (t < lastT) { errors.clear(); airPress = null; holdUntil = -1; }
    lastT = t;
    let pressed = 0;
    // every planned jump is checked against what hangs over the way
    const press = (wish) => {
      const hold = c.state === 'run' && world.phase === 'run' ? holdFor(world, wish, false) : wish;
      if (hold === undefined) return false;
      pressed = 1; holdUntil = t + sloppy(world, hold);
      return true;
    };
    if (c.state === 'run') { airPress = null; ground(world, press); }
    else if (c.state === 'air') air(world, press);
    else airPress = null;
    let down = t < holdUntil;
    // hold the button while dropping onto an awning
    if (world.challenge.id === 'markise' && c.state === 'air' && c.vy > 200 && !down) {
      const l = landing(world, false, 0);
      if (l && l.p.kind === 'bounce' && l.t < 0.15) down = true;
    }
    return { down, pressed };
  }

  // the platforms of the lane it wants: stair and clouds only when it goes up
  const open = (world, p) => (world.sky && !goesUp(world) ? p.role !== 'stair' && p.role !== 'sky' && p.role !== 'down' || world.cat.lane === 'sky' : touchable(world.cat, p));

  // Up the stair: take off so that she comes down in the middle of the next step.
  function climb(world, press) {
    const c = world.cat, s = world.sky, v = Math.max(c.vx, 50);
    if (!s || !goesUp(world)) return false;
    // on the lift: wait until it is up, then off before its end
    const lift = world.platforms.find((q) => q.id === c.platId && q.look === 'lift');
    if (lift) {
      const lead = lift.state === 'up' || lift.state === 'sinking' ? 0.32 : 0.1;
      if (c.x >= lift.x + lift.w - lead * v + err('lift' + lift.id) * v) press(0.5);
      return true;
    }
    // the way down needs no jump: from the last cloud on she just runs
    const here = world.platforms.find((q) => q.id === c.platId);
    if (here && ((here.role === 'sky' && here.x + here.w >= s.join - 2) || (here.role === 'down'))) return true;
    if (c.lane === 'sky' || c.x < s.x0 || c.x > s.join) return false;
    let next = null;
    for (const q of world.platforms) {
      if ((q.role === 'stair' || q.role === 'sky') && q.y < c.y - 20 && q.y > c.y - 130 && q.x + q.w > c.x + 30 && (!next || q.x < next.x)) next = q;
    }
    if (!next) return false;
    const R = reach(v, next.y - c.y, { hold: 0.5, gm: gravity(world) });
    let from = next.x + Math.min(next.w, 0.42 * v) * 0.4 - R;
    if (next.baseX !== undefined) from += SKY.herd * Math.max(0, from + R - c.x);   // a bird has flown on by then
    if (c.x >= from + err('stair' + next.id) * v) press(0.5);      // off by her own error, like any jump
    return true;
  }

  // Where would she come down? held = seconds the button stays held, double = press the second jump now.
  function landing(world, double, held) {
    const c = world.cat;
    const b = { y: c.y, vy: double ? -P.dbl : c.vy, bounced: double ? false : c.bounced };
    let x = c.x, t = 0;
    const gm = gravity(world);
    while (t < 3) {
      const before = b.y;
      airStep(b, t < held, gm);
      let f = 1;
      if (c.lane !== 'sky' && !c.stair) for (const z of world.zones) if (x >= z.x0 && x <= z.x1) f = z.kind === 'tail' ? P.tailV : P.headV;
      x += c.vxAir * f * DT; t += DT;
      if (b.vy > 0) {
        for (const p of world.platforms) {
          if (!open(world, p) || p.state === 'falling' || p.state === 'gone' || x + P.halfW < p.x || x - P.halfW > p.x + p.w) continue;
          const y = surfaceY(p, x);
          if ((before <= y && b.y >= y) || (b.y > y && b.y - y <= P.ledge)) return { p, x, t };
        }
        if (b.y > c.groundY + 400) return null;
      }
    }
    return null;
  }

  // Would a jump from here (second = the air jump) run her head into something hanging?
  function bonks(world, hold, second) {
    const c = world.cat, list = world.entities.filter((e) => e.type === 'haenger' && e.state === 'idle' && e.x > c.x - 100 && e.x < c.x + Math.min(450, world.sight + e.w));
    if (!list.length) return false;
    const gm = gravity(world);
    // the air jump is pressed a moment from now
    const wait = second ? 0.035 : 0;
    const b = { y: c.y, vy: second ? c.vy : -P.jump, bounced: false };
    const vx = Math.max(second ? c.vxAir : c.vx, 50);
    for (let t = 0, x = c.x; t < 1.2; t += DT) {
      const before = b.y;
      if (second && t >= wait && t - DT < wait) b.vy = -P.dbl;
      airStep(b, t < wait + hold, gm); x += vx * DT;
      if (list.some((e) => hangerHit(e, x, b.y))) return true;
      // once she has a floor under her again, it is over
      if (b.vy > 0 && (world.platforms.some((p) => p.state !== 'gone' && x + P.halfW >= p.x && x - P.halfW <= p.x + p.w && before <= p.y && b.y >= p.y) || b.y > c.groundY + 200)) return false;
    }
    return false;
  }
  // The wished hold if it stays clear, else another one that does (none: wait).
  const holdFor = (world, wish, second) => [wish, 0.07, 0.16, 0.5, 0.01].find((h) => !bonks(world, h, second));

  const lethalAt = (world, l) => world.entities.some((e) => (e.type === 'post' || e.type === 'drop' || e.type === 'berg')
    && e.state !== 'gone' && e.state !== 'smashed' && Math.abs((e.type === 'drop' ? e.landY : e.y) - l.p.y) < 4
    && l.x + P.halfW + 0.09 * world.cat.vx > e.x - e.w / 2 && l.x - P.halfW < e.x + e.w / 2);   // or too close before it to take off again

  function air(world, press) {
    const c = world.cat;
    if (airPress) {
      if (world.time >= airPress.at) { press(airPress.hold); airPress = null; }
      return;
    }
    if (c.jumps >= 2 || c.vy <= 0 || c.bounced) return;
    const held = Math.max(0, holdUntil - world.time);
    const l = landing(world, false, held);
    if (l && !lethalAt(world, l)) return;
    let hold = 0.4;
    const safe = (h) => { const x = landing(world, true, h); return x && !lethalAt(world, x); };
    // with room to the far edge: the press comes a moment later than this look ahead
    const roomy = [0.4, 0.2, 0.07, 0.6].find((h) => { const x = landing(world, true, h); return x && !lethalAt(world, x) && x.x <= x.p.x + x.p.w - 0.07 * c.vx; });
    if (roomy !== undefined) hold = roomy;
    else if (!safe(0.4)) {
      const other = [0.2, 0.07, 0.6].find(safe);
      if (other) hold = other;
      else if (landing(world, true, 0.07)) hold = 0.07;
      else if (c.vy < 450) return;                        // no second jump would help yet: fall a bit first
    }
    const clear = holdFor(world, hold, true);
    if (clear === undefined) return;
    // up there everything moves and is new: who is not perfect needs a moment longer for the second press
    // It also does not know as exactly which press lands where: it takes a middling one.
    const human = sigma && high(world);
    const slow = human ? 0.1 + 2 * Math.abs(err('air2' + Math.round(c.x / 40))) : 0;
    airPress = { at: world.time + 0.03 + slow + Math.abs(err('air' + Math.round(c.x / 40))), hold: human ? 0.2 : clear };
  }

  function ground(world, press) {
    const c = world.cat, v = Math.max(c.vx, 50), b = world.boss;
    const plats = world.platforms;
    let p = null;
    for (const q of plats) if (q.id === c.platId) { p = q; break; }
    if (!p) return;
    // how far does the floor go?
    let edge = p.x + p.w, last = p;
    for (let grew = true; grew;) {
      grew = false;
      for (const q of plats) {
        if (q !== last && q.role !== 'deck' && q.role !== 'fork' && open(world, q) && q.kind !== 'karton' && q.kind !== 'wippe' && q.state !== 'gone' && Math.abs(q.y - last.y) < 2
          && q.x <= edge + 2 && q.x + q.w > edge + 2) { edge = q.x + q.w; last = q; grew = true; }
      }
    }
    if (p.skin === 'saugi') return;                         // enjoying the ride
    // a crumbling cap: leave at about two thirds of its time, whatever the edge does
    const crumbling = p.kind === 'cap' && p.state === 'armed';

    if (b && b.state !== 'done' && boss(world, press)) return;
    if (climb(world, press)) return;
    // the upper path: hop onto the ledge in time
    const f = world.fork;
    if (f && fork === 'top' && c.y > f.yTop + 4 && c.x > f.x - 0.62 * v) { press(0.5); return; }

    // things to jump over
    let first = null, second = null, tasse = false;
    for (const e of bunched(world.entities)) {
      const ex = e.x - c.x;
      if (ex < -30 || ex > 700 || ex - e.w / 2 > world.sight || e.state === 'gone' || e.state === 'smashed') continue;
      let speed = 0, hold = 0.12, lead = 0.23;
      if (e.type === 'post' || e.clu) {
        // candle stacks and bunches: a full jump, centred over the whole width
        if ((e.skin === 'kerzen' || e.clu) && e.w > 28) { hold = 0.5; lead = 0.05 + Math.max(0, 0.63 / gravity(world) - (e.w + 18) / v) / 2; }
        else if (e.w > 40) hold = 0.3;
      }
      else if (e.type === 'drop') { if (Math.abs(e.landY - c.y) > 30) continue; }
      else if (e.type === 'pulse') { hold = 0.4; lead = 0.25; }
      else if (e.type === 'haenger') continue;
      else if (e.type === 'welle') speed = e.wake ? 0 : 60;
      else if (e.type === 'kugel') { if (e.size !== 's' || e.state !== 'roll') continue; speed = e.wake ? 0 : 40; }
      else if (e.type === 'berg') { if (e.state !== 'idle') continue; }
      else if (e.type === 'kabel') { if (e.state !== 'idle') continue; hold = 0.3; lead = 0.16; }
      else if (e.type === 'teig') { if (!e.jump) continue; hold = e.jump.hold; lead = e.jump.t - (e.w / 2 + P.halfW) / v; }
      else if (e.type === 'tasse') { if (e.platId === p.id) tasse = true; continue; }
      else continue;
      if (e.type !== 'drop' && !e.jump && Math.abs(e.y - c.y) > 30) continue;
      const left = e.x - e.w / 2;
      if (left < c.x - 10 || left > edge) continue;
      const o = { e, left, hold, lead, speed };
      if (!first || left < first.left) { second = first; first = o; }
      else if (!second || left < second.left) second = o;
    }
    if (first) {
      let { hold } = first;
      if (second && second.left - first.left < 0.42 * v) hold = 0.5;
      const dist = first.left - (c.x + P.halfW);
      // a jump due right at the landing is late by the same error, like any other planned moment
      const e = err('o' + first.e.id);
      if (dist <= (v + first.speed) * (first.lead - e) && c.landT >= e) press(hold);
      if (dist < 0.6 * v) return;
    }

    // a cardboard box to sit on
    if (world.challenge.id === 'karton' && world.challenge.state === 'open') {
      for (const k of plats) {
        if (k.kind !== 'karton' || k.state !== 'idle' || Math.abs(k.y + 34 - c.y) > 2) continue;
        const target = k.x + k.w / 2, from = target - reach(v, -34, { hold: 0.07 });
        if (from < c.x - 25) continue;
        if (c.x >= from + err('k' + k.id) * v) { press(0.07); errors.set('k' + k.id, 1e9); }
        break;
      }
    }
    if (world.challenge.id === 'vogel' && p.kind !== 'cap') {
      for (const e of world.entities) {
        if (e.type !== 'vogel' || e.state !== 'idle' || e.y > c.y || c.y - e.y > 150) continue;
        const dx = e.x - c.x;
        if (dx < 20 || e.x + 0.3 * v > edge) continue;
        // no hop for a bird if it would end on something coming
        if (first && first.left - c.x < 1.05 * v) continue;
        if (dx <= v * (BIRD_LEAD - err('v' + e.id))) press(0.1);
      }
    }

    // the gap
    const late = err('g' + last.id);
    const due = crumbling && p.t >= 0.65 * p.delay + late;
    if (!due && edge - c.x > 0.9 * v) return;
    let next = null;
    for (const q of plats) {
      if (q === p || q === last || q.kind === 'karton' || q.kind === 'wippe' || q.state === 'gone' || q.state === 'falling') continue;
      if (open(world, q) && q.role !== 'deck' && q.role !== 'fork' && q.x <= c.x + world.sight && q.x + q.w > edge + 8 && q.x > c.x - 20 && (!next || q.x < next.x)) next = q;
    }
    if (!next || (next.x <= edge + 1 && Math.abs(next.y - c.y) < 2)) return;
    let lead = Math.min(30 + 0.06 * v, 0.4 * p.w);
    if (tasse || next.kind === 'bounce') lead = 14;                 // an awning is narrow: take off late
    if (!due && (c.x < edge - lead + late * v || c.landT < late)) return;
    // up there the pieces can be small: the perfect player knows beforehand where each press lands
    if (!sigma && c.lane === 'sky' && next.role === 'sky') {
      const plan = aim(world, next);
      if (plan) {
        press(plan.hold);
        if (plan.dbl) airPress = { at: world.time + plan.dbl, hold: plan.hold2 };
        return;
      }
      if (c.x < edge - 6) return;                            // a step further it may work
    }
    const need = next.x - c.x;
    const gm = gravity(world);
    let hold = 0.5;
    for (const h of HOLDS) {
      const d = reach(v, next.y - c.y, { hold: h, gm });
      if (d > need + 30) { hold = h; break; }
    }
    press(hold);
  }

  // A jump (and a second one) that ends well on this piece; null if none does from here.
  function aim(world, to) {
    const c = world.cat, gm = gravity(world), v = c.vx;
    for (const dbl of [0, 0.25, 0.35, 0.45, 0.55, 0.7]) {
      for (const hold of [0.5, 0.16, 0.07]) {
        for (const hold2 of dbl ? [0.5, 0.16, 0.07] : [0]) {
          const b = { y: c.y, vy: -P.jump, bounced: false };
          let x = c.x, used = !dbl;
          for (let t = 0; t < 2.5; t += DT) {
            const before = b.y;
            if (!used && t >= dbl) { b.vy = -P.dbl; used = true; }
            airStep(b, t < (dbl && used ? dbl + hold2 : hold), gm);
            x += v * DT;
            const y = surfaceY(to, x);
            if (b.vy > 0 && before <= y && b.y >= y) {
              if (used && x > to.x + 10 && x < to.x + to.w - 10) return { hold, dbl, hold2 };
              break;
            }
          }
        }
      }
    }
    return null;
  }

  // Boss specific aiming. Returns true if the floor logic should stay out of it.
  function boss(world, press) {
    const c = world.cat, b = world.boss, v = Math.max(c.vx, 50);
    if (b.id === 'detlef') {
      let small = false, big = null;
      for (const e of world.entities) {
        if (e.type !== 'kugel' || e.state !== 'roll' || e.x < c.x - 10) continue;
        if (e.size === 'B' && !e.used) { if (!big || e.x < big.x) big = e; }
      }
      for (const e of world.entities) if (e.type === 'kugel' && e.size === 's' && e.state === 'roll' && e.x > c.x && (!big || e.x < big.x)) small = true;
      if (big && !small) {
        const dist = big.x - c.x;
        if (dist <= (v + 40) * (0.56 - err('b' + big.id))) press(0.5);
        return dist < (v + 40) * 0.8;
      }
    } else if (b.id === 'nuss') {
      let seesaw = null;
      for (const p of world.platforms) if (p.kind === 'wippe' && p.nut && p.x + p.w / 2 > c.x && (!seesaw || p.x < seesaw.x)) seesaw = p;
      if (!seesaw) return false;
      const off = [0, 0.1, -0.1][Math.min(3, b.phase + b.tier) - 1];
      const from = seesaw.x + seesaw.w / 2 + off * v - reach(v, -22, { hold: 0.07 });
      const wait = world.entities.some((e) => e.type === 'welle' && e.state !== 'gone' && e.x > c.x && e.x < seesaw.x);
      if (!wait && c.x >= from + err('s' + seesaw.id) * v && c.x < from + 0.4 * v) { press(0.07); return true; }
      return !wait && from - c.x < 0.3 * v && from > c.x;
    } else if (b.id === 'gans' && b.state === 'swoop') {
      const key = 'z' + b.n + ':' + b.hp;
      let at = errors.get(key);
      if (at === undefined) {
        const plan = aimGoose(world);
        at = plan ? { at: world.time + plan.at + gauss() * sigma, hold: 0.5, dbl: plan.dbl } : { at: 1e9 };
        errors.set(key, at);
      }
      if (!at.done && world.time >= at.at) {
        at.done = true;
        press(at.hold);
        if (at.dbl) airPress = { at: world.time + at.dbl, hold: 0.4 };
      }
      return true;
    }
    return false;
  }

  // Try press times ahead and take the middle of those that end on the goose's back.
  function aimGoose(world) {
    const c = world.cat, b = world.boss, pat = Math.min(3, b.phase + b.tier);
    for (const dbl of [0, 0.3]) {
      const good = [];
      for (let wait = 0; wait < b.dur - b.t; wait += 0.03) {
        const s = { y: c.y, vy: 0 };
        let t = 0, hit = false, second = !dbl;
        while (b.t + t < b.dur) {
          t += DT;
          const air = t > wait;
          if (air) {
            if (s.vy === 0 && s.y === c.y) s.vy = -P.jump;
            if (!second && t >= wait + dbl) { s.vy = -P.dbl; second = true; }
            airStep(s, true);
            if (s.y > c.y) break;
          }
          const gx = 300 - 500 * Math.min(1, (b.t + t) / b.dur), gy = swoopHeight(pat, b.n, b.t + t);
          if (Math.abs(gx) <= b.w / 2 + P.halfW && s.y >= gy - b.h && s.y - P.catH <= gy) {
            if (air && s.vy > 0 && s.y <= gy - b.h / 2) { hit = true; break; }
            if (gy > -75) break;
          }
        }
        if (hit) good.push(wait);
        else if (good.length) break;
      }
      if (good.length) return { at: good[good.length >> 1], dbl };
    }
    return null;
  }

  return { input };
}
