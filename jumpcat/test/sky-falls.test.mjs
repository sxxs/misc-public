// Falling costs nothing: from every piece of every world, and from every way up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, rnd } from '../js/shared/rng.js';
import { SKY } from '../js/shared/balance.js';
import { createWorld } from '../js/sim/world.js';
import { skyDoor, DOORS } from './sky-lib.mjs';

// From piece number `drop` on she lets go of the button.
const letGo = (drop) => {
  let off = false;
  return (world, seen, wish) => {
    if (world.cat.lane !== 'sky' || seen.includes('skyfall')) return wish;
    const piece = world.platforms.filter((p) => p.role === 'sky').sort((a, b) => a.x - b.x)[drop];
    if (piece && world.cat.x > piece.x + piece.w - 0.4 * world.speed) off = true;
    return off ? { down: false, pressed: 0 } : wish;
  };
};

for (const [k, door] of DOORS.entries()) {
  test(`${SKY.themes[k]}: a fall from any piece costs nothing and lands on the hat`, () => {
    let falls = 0;
    for (let seed = 1; seed <= 4; seed++) {
      for (const mode of ['stube', 'strasse']) {
        const pieces = createWorld({ seed, startDoor: door, mode }).platforms.filter((p) => p.role === 'sky').length;
        for (let drop = 0; drop < pieces; drop++) {
          const r = skyDoor({ seed, door, mode, input: letGo(drop) });
          assert.ok(r.done && !r.lost && !r.seen.includes('fall') && !r.seen.includes('hit'), `seed ${seed} ${mode} piece ${drop}`);
          if (!r.seen.includes('skyfall')) continue;
          falls++;
          assert.ok(r.seen.includes('skyland') && !r.seen.includes('allstars'), `seed ${seed} ${mode} piece ${drop}`);
        }
      }
    }
    assert.ok(falls > 15, `only ${falls} falls`);
  });
}

test('wild jumping on any way up: she ends up below or above, never a life poorer for the way', () => {
  for (const way of SKY.ways) {
    for (let seed = 1; seed <= 8; seed++) {
      for (const door of [7, 22]) {
        const r = makeRng(seed * 31 + door);
        let hold = 0, onWay = false, costly = 0, lives = 9;
        const res = skyDoor({ seed, door, mode: seed % 2 ? 'stube' : 'strasse', force: { skyWay: way }, input: (world, seen, wish) => {
          const s = world.sky, c = world.cat;
          // only on and under the way up is it wild; before and after the bot plays
          if (world.lives < lives && onWay) costly++;
          lives = world.lives;
          onWay = !!s && c.x > s.up && c.x < s.x1 && (c.stair || c.lane === 'sky');
          if (!s || c.x < s.up - 0.5 * world.speed || c.x > s.x1) return wish;
          const pressed = rnd(r) < 0.02 ? 1 : 0;
          if (pressed) hold = 10 + Math.floor(rnd(r) * 50);
          return { down: hold-- > 0, pressed };
        } });
        assert.ok(res.done, `${way} seed ${seed} door ${door}: stuck`);
        assert.equal(costly, 0, `${way} seed ${seed} door ${door}`);
      }
    }
  }
});
