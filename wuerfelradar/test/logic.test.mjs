import test from 'node:test';
import assert from 'node:assert/strict';
import { Core, cfg } from './core.mjs';
import { camera, corners, see, random } from './scene.mjs';

const P = (color, x, y) => ({ color, x, y });
const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} is not ${b} ± ${tol}`);

test('homography maps the corners exactly and its inverse leads back', () => {
  const from = [[0, 0], [29.7, 0], [29.7, 21], [0, 21]], to = [[-300, 80], [310, 95], [180, -60], [-170, -62]];
  const H = Core.homography(from, to), G = Core.invert(H);
  from.forEach((p, i) => { const q = Core.project(H, ...p); near(q[0], to[i][0], 1e-6); near(q[1], to[i][1], 1e-6); });
  const back = Core.project(G, ...Core.project(H, 7, 13));
  near(back[0], 7, 1e-6); near(back[1], 13, 1e-6);
  assert.equal(Core.homography(from, [[0, 0], [1, 1], [2, 2], [3, 3]]), null, 'points on one line');
});

test('corners may be tapped in any order', () => {
  const c = corners(camera({ side: 6, roll: 4, width: 960, tall: 540 }));
  const orders = [[0, 1, 2, 3], [3, 2, 1, 0], [2, 0, 3, 1], [1, 3, 0, 2]];
  for (const o of orders) assert.deepEqual(Core.sortCorners(o.map((i) => c[i])), c);
  assert.equal(Core.sortCorners([[0, 0], [100, 0], [50, 100], [50, 30]]), null, 'a point inside the others');
  assert.equal(Core.sortCorners(c.slice(0, 3)), null);
});

test('pose: camera position, sheet coordinates and which way the sheet lies', () => {
  const rnd = random(7), U = (a, b) => a + (b - a) * rnd();
  let right = 0, n = 0;
  for (let i = 0; i < 300; i++) {
    const size = i % 2 ? [29.7, 21] : [21, 29.7], f = i % 3 ? 0.78 : 0.42;
    const cam = camera({ height: U(10, 30), dist: U(12, 40), side: U(-8, 8), roll: U(-5, 5), f, size, width: 960, tall: 540 });
    const known = Core.geometry(corners(cam), 960, 540, size);
    for (let j = 0; j < 3; j++) near(known.cam[j], cam.pos[j], 1.5, 'camera');
    const p = Core.toSheet(known, ...see(cam, [8, 15, 0]));
    near(p[0], 8, 1e-3); near(p[1], 15, 1e-3);
    n++; if (Core.geometry(corners(cam), 960, 540).size[0] === size[0]) right++;
  }
  assert.ok(right / n > 0.98, `sheet direction right in ${right} of ${n}`);
});

test('hue: wrap-around at red', () => {
  assert.equal(Core.hueDiff(355, 10), 15);
  assert.equal(Core.hueDiff(10, 355), 15);
  assert.equal(Core.hueOf(1, 0, 0), 0);
  assert.equal(Core.hueOf(0, 1, 0), 120);
  assert.equal(Core.hueOf(0, 0, 1), 240);
});

test('learning: every colour once, otherwise an error', () => {
  const part = (hue) => ({ hue, sat: 0.7 });
  assert.deepEqual(Core.learn([part(225), part(350), part(150), part(42)]).protos.map((p) => p.id), ['blau', 'rot', 'gruen', 'gelb']);
  assert.ok(Core.learn([part(225), part(350), part(150)]).error);
  assert.ok(Core.learn([part(225), part(0), part(5), part(50)]).error, 'red twice, no green');
  assert.ok(Core.learn([part(225), part(28), part(40), part(135)]).error, 'orange next to yellow');
});

test('assignment: smallest sum, not nearest first', () => {
  // greedy would pair 0 with 1 (distance 1) and leave a pair at distance 5
  const pairs = Core.assign([{ x: 0, y: 0 }, { x: 3, y: 0 }], [{ x: 2, y: 0 }, { x: 5, y: 0 }]);
  assert.deepEqual(pairs, [[0, 0], [1, 1]]);
  assert.equal(Core.assign([], [{ x: 1, y: 1 }]).length, 0);
  assert.deepEqual(Core.assign([{ x: 0, y: 0 }, { x: 9, y: 0 }], [{ x: 8, y: 0 }]), [[1, 0]], 'fewer found than wanted');
  assert.deepEqual(Core.assign([{ x: 8, y: 0 }], [{ x: 0, y: 0 }, { x: 9, y: 0 }]), [[0, 1]], 'more found than wanted');
});

test('assignment agrees with trying every order, up to five pieces', () => {
  const rnd = random(3), pt = () => ({ x: rnd() * 29, y: rnd() * 21 });
  const orders = (l) => (l.length < 2 ? [l] : l.flatMap((v, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [v, ...r])));
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (let n = 1; n <= 5; n++) for (let k = 0; k < 20; k++) {
    const a = Array.from({ length: n }, pt), b = Array.from({ length: n }, pt);
    const best = Math.min(...orders(b).map((o) => o.reduce((s, q, i) => s + d(a[i], q), 0)));
    near(Core.assign(a, b).reduce((s, [i, j]) => s + d(a[i], b[j]), 0), best, 1e-9);
  }
});

test('judging: tolerance, order, same colours, missing and surplus pieces', () => {
  const pattern = [P('rot', 5, 5), P('rot', 20, 10), P('gelb', 12, 3)];
  const good = Core.judge(pattern, [P('rot', 21, 11), P('gelb', 12, 3), P('rot', 4, 5)], 4);
  assert.ok(good.won);
  assert.deepEqual(good.items.map((i) => i.x), [4, 12, 21], 'from left to right');

  assert.ok(Core.judge([P('blau', 5, 5)], [P('blau', 9, 5)], 4).won, 'exactly on the tolerance is a hit');
  assert.ok(!Core.judge([P('blau', 5, 5)], [P('blau', 9.01, 5)], 4).won);

  const wrong = Core.judge(pattern, [P('rot', 5, 5), P('blau', 20, 10), P('gelb', 12, 3)], 4);
  assert.deepEqual(wrong.missing, ['rot']);
  assert.deepEqual(wrong.items.map((i) => i.extra), [false, false, true]);
  assert.ok(!wrong.won);

  const more = Core.judge([P('rot', 5, 5)], [P('rot', 25, 5), P('rot', 5, 6)], 4);
  assert.deepEqual(more.items.map((i) => [i.x, i.extra]), [[5, false], [25, true]]);
  assert.ok(!more.won);
  assert.ok(!Core.judge(pattern, [], 4).won);
  assert.ok(!Core.judge([], [], 4).won);
});

test('several frames: median, majority, and no guess', () => {
  const f = (...parts) => ({ parts, odd: [] }), odd = { parts: [], odd: [{}] };
  const r = Core.combine([f(P('rot', 5, 5)), f(P('rot', 5.2, 5)), f(P('rot', 9, 9)), f(P('rot', 5.1, 5.1)), f()]);
  assert.ok(r.ok); near(r.parts[0].x, 5.15, 1e-9); near(r.parts[0].y, 5.05, 1e-9);
  assert.equal(Core.combine([f(P('rot', 5, 5)), f(), f(P('blau', 5, 5)), f(), f(P('rot', 5, 5))]).reason, 'unsteady');
  assert.equal(Core.combine([odd, odd, odd, f(), f()]).reason, 'odd');
  assert.equal(Core.combine([]).ok, false);
  // two pieces of one colour found in changing order keep their places
  const two = Core.combine([f(P('rot', 2, 2), P('rot', 20, 9)), f(P('rot', 20, 9), P('rot', 2, 2)), f(P('rot', 2, 2), P('rot', 20, 9))]);
  assert.deepEqual(two.parts.map((p) => p.x), [2, 20]);
});

test('announcement', () => {
  assert.equal(Core.rememberText([P('gelb', 1, 1), P('rot', 1, 1), P('rot', 2, 2)]), 'Gemerkt: zwei rote, ein gelbes.');
  assert.equal(Core.rememberText([P('gruen', 1, 1), P('blau', 1, 1), P('blau', 2, 2)]), 'Gemerkt: ein grünes, zwei blaue.');
});

test('pause between beeps never grows when a piece comes closer', () => {
  let last = Infinity;
  for (let d = 40; d >= 0; d -= 0.05) { const p = Core.pause(d, cfg); assert.ok(p <= last + 1e-9 && p > 0); last = p; }
  assert.equal(Core.pause(12, cfg), 600);
  assert.equal(Core.pause(30, cfg), 600);
  near(Core.pause(4.001, cfg), 70, 1);
  for (const tolerance of [1, 8, 12, 15]) assert.ok(Number.isFinite(Core.pause(13, { ...cfg, tolerance })));
});

test('sounds: one piece after the other, never at once', () => {
  const pattern = [P('rot', 5, 5), P('gelb', 12, 3), P('blau', 25, 5)];
  const { sounds, total } = Core.score(Core.judge(pattern, [P('rot', 5, 5), P('gelb', 12, 13), P('gruen', 25, 5)], 4), cfg);
  assert.equal(sounds[0].kind, 'hit'); near(sounds[0].freq, 523.25, 1e-9); assert.equal(sounds[0].ms, 800);
  assert.equal(sounds.at(-1).kind, 'buzz');
  const beeps = sounds.filter((s) => s.kind === 'beep');
  assert.ok(beeps.length >= 2 && beeps.every((s) => s.freq === 392));
  for (let i = 1; i < sounds.length; i++) assert.ok(sounds[i].at >= sounds[i - 1].at + sounds[i - 1].ms);
  assert.ok(total >= sounds.at(-1).at + sounds.at(-1).ms);
  const n = (y) => Core.score(Core.judge([P('rot', 5, 0)], [P('rot', 5, y)], 4), cfg).sounds.length;
  assert.ok(n(5) > n(8) && n(8) > n(12), 'closer means more beeps');
  const won = Core.score(Core.judge(pattern, pattern, 4), cfg).sounds;
  assert.equal(won.length, 3 + 4, 'three hits and the closing notes');
});
