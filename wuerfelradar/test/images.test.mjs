// Detection on ray-traced pictures. Good results here are necessary, not sufficient: real paint shines,
// real lamps mix their colours, and real lenses distort.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Core, cfg } from './core.mjs';
import { camera, corners, render, die, pawn, hand, random, DAY, EVENING, PAINT } from './scene.mjs';

const W = 960, H = 540, IDS = Object.keys(PAINT);
const visible = (cam) => corners(cam).every(([x, y]) => x >= 0 && y >= 0 && x <= W && y <= H);
const lean = (o = {}) => camera({ height: 13, dist: 30, width: W, tall: H, ...o });
const geoOf = (cam, tap = () => 0) => Core.geometry(Core.sortCorners(corners(cam).map(([x, y]) => [x + tap(), y + tap()])), W, H, cam.size);
const CAL = [die('rot', 4, 6), die('gelb', 11, 12, 0.6), pawn('gruen', 18, 7), pawn('blau', 25, 13)];
const learnt = (cam, geo, light) => { const r = Core.learn(Core.detect(render(cam, CAL, { light }), geo, null, cfg).parts); assert.ok(r.protos, r.error); return r.protos; };
const colors = (list) => list.map((p) => p.color).sort().join();

test('leaned phone: colours and places of random dice and pawns, badly tapped corners, evening light', () => {
  const rnd = random(2026), U = (a, b) => a + (b - a) * rnd(), errors = [];
  for (let i = 0; i < 10; i++) {
    const f = i % 3 === 2 ? 0.42 : 0.78, light = i % 2 ? EVENING : DAY;
    let cam;
    do cam = lean({ height: U(11, 18), dist: f < 0.5 ? U(10, 16) : U(24, 36), side: U(-6, 6), roll: U(-4, 4), f }); while (!visible(cam));
    const geo = geoOf(cam, () => U(-3, 3)), protos = learnt(cam, geo, light), things = [];
    while (things.length < 3) {
      const x = U(2, 27.7), y = U(2, 19), a = Math.atan2(x - cam.pos[0], y - cam.pos[1]), c = IDS[Math.floor(rnd() * 4)];
      if (things.some((t) => Math.abs(Math.atan2(t.x - cam.pos[0], t.y - cam.pos[1]) - a) * 30 < 2.6)) continue; // one behind the other
      things.push(rnd() < 0.5 ? die(c, x, y, U(0, 1.5), U(1.2, 1.8)) : pawn(c, x, y, U(2.4, 3.2)));
    }
    const seen = Core.detect(render(cam, things, { light, seed: i, noise: 5 }), geo, protos, cfg);
    assert.equal(seen.odd.length, 0);
    assert.equal(colors(seen.parts), colors(things), `scene ${i}`);
    errors.push(...Core.judge(things, seen.parts, 4).items.map((it) => it.dist));
  }
  errors.sort((a, b) => a - b);
  const median = errors[errors.length >> 1], worst = errors.at(-1);
  console.log(`position error: median ${median.toFixed(2)} cm, worst ${worst.toFixed(2)} cm of ${errors.length} pieces`);
  assert.ok(median < 0.5 && worst < 1.5);
});

test('the foot counts: a tall pawn is not seen farther back than a die in the same place', () => {
  const cam = lean(), geo = geoOf(cam), protos = learnt(cam, geo, DAY);
  for (const thing of [die('rot', 9, 8, 0.4), pawn('rot', 9, 8, 3.2)]) {
    const [p] = Core.detect(render(cam, [thing]), geo, protos, cfg).parts;
    assert.ok(Math.hypot(p.x - 9, p.y - 8) < 0.5, `${thing.type} at ${p.x.toFixed(1)}|${p.y.toFixed(1)}`);
  }
});

test('steep view from above', () => {
  const cam = lean({ height: 45, dist: -7 }), geo = geoOf(cam), protos = learnt(cam, geo, DAY);
  const seen = Core.detect(render(cam, CAL), geo, protos, cfg);
  assert.equal(colors(seen.parts), colors(CAL));
  for (const i of Core.judge(CAL, seen.parts, 4).items) assert.ok(i.dist < 1, `${i.color} ${i.dist}`);
});

test('an empty sheet is empty, also with uneven warm light', () => {
  const cam = lean(), geo = geoOf(cam), protos = learnt(cam, geo, EVENING), img = render(cam, [], { light: EVENING, noise: 7 });
  for (const p of [null, protos]) assert.deepEqual(Core.detect(img, geo, p, cfg), { parts: [], odd: [] });
});

test('a resting hand is reported and never taken for a piece alone', () => {
  const cam = lean(), geo = geoOf(cam);
  for (const light of [DAY, EVENING]) {
    const protos = learnt(cam, geo, light);
    for (const [x, y] of [[8, 3], [22, 12], [15, -4]]) assert.ok(Core.detect(render(cam, [hand(x, y)], { light }), geo, protos, cfg).odd.length, `hand at ${x}|${y}`);
  }
});

test('pieces that hide each other: a wrong number or a mark, not a wrong colour', () => {
  const cam = lean(), geo = geoOf(cam), protos = learnt(cam, geo, DAY);
  const same = Core.detect(render(cam, [die('rot', 14.85, 8), die('rot', 14.85, 9.6)]), geo, protos, cfg);
  assert.ok(same.parts.length < 2, 'two touching red dice count as one or none');
  const mixed = Core.detect(render(cam, [die('rot', 14.85, 8), pawn('blau', 14.85, 10.5)]), geo, protos, cfg);
  assert.equal(mixed.parts.find((p) => p.color === 'blau').covered, true);
  assert.equal(mixed.parts.find((p) => p.color === 'rot').covered, false);
});

test('motion: noise and brightness are rest, a small piece at the back is motion', () => {
  const cam = lean(), geo = geoOf(cam), b = (things, o) => Core.blocks(render(cam, things, { noise: 6, ...o }), geo);
  const empty = b([], { seed: 1 });
  assert.ok(Core.motion(empty, b([], { seed: 2 }), cfg) <= cfg.motionShare);
  assert.ok(Core.motion(empty, b([], { seed: 3, exposure: 0.85 }), cfg) <= cfg.motionShare, 'exposure follows');
  assert.ok(Core.motion(empty, b([die('gelb', 5, 18.5, 0, 1.2)], { seed: 4 }), cfg) > cfg.motionShare, 'yellow die at the back');
  assert.ok(Core.motion(b([die('rot', 15, 10)], { seed: 5 }), b([die('rot', 15.7, 10)], { seed: 6 }), cfg) > cfg.motionShare, 'pushed by 7 mm');
  assert.equal(Core.motion(null, empty, cfg), 100);
});

test('a phone that slipped is noticed', () => {
  const cam = lean(), geo = geoOf(cam), refs = Core.cornerPatches(render(cam, []), geo);
  assert.equal(Core.drift(render(cam, CAL, { seed: 2 }), geo, refs).px, 0);
  const slipped = { ...cam, width: W, tall: H }, img = render(slipped, CAL, { seed: 3 }), moved = { ...img, data: new Uint8ClampedArray(img.data.length) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // picture shifted by 6 px down, 3 px right
    const from = (Math.max(0, y - 6) * W + Math.max(0, x - 3)) * 4;
    moved.data.set(img.data.subarray(from, from + 4), (y * W + x) * 4);
  }
  const d = Core.drift(moved, geo, refs);
  assert.ok(d && Math.abs(d.px - 6.7) < 1.1, JSON.stringify(d));
});
