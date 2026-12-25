import test from 'node:test';
import assert from 'node:assert/strict';
import { WISHES, openWishes, settle, createTracker, unlocked } from '../js/shell/wishes.js';
import { defaults } from '../js/shell/save.js';
import { T } from '../js/shared/texts.js';

const world = (o = {}) => ({ lives: 3, xStart: 0, xEnd: 1000, entities: [], boss: null, ...o });
const ids = (d) => openWishes(d).map((w) => w.id);

test('25 wishes, 25 garments, every one with a text', () => {
  assert.equal(WISHES.length, 25);
  assert.equal(new Set(WISHES.map((w) => w.wear)).size, 25);
  for (const w of WISHES) assert.ok(T.wish.item[w.id] && T.wardrobe.item[w.wear], w.id);
  assert.equal(Object.keys(T.wardrobe.item).length, 25);
  for (const [id, wear] of [['detlef', 'schnee'], ['gans', 'gans'], ['nuss', 'nuss'], ['saugi', 'saugi'], ['baum', 'baum'], ['strasse24', 'koenig']]) {
    assert.equal(WISHES.find((w) => w.id === id).wear, wear);
  }
});

test('three open; street wishes wait for the Straßenkatze', () => {
  const d = defaults();
  assert.deepEqual(ids(d), ['rein1', 'drei', 'schubs25']);
  d.wishes.done = WISHES.slice(0, 9).map((w) => w.id);
  assert.deepEqual(ids(d), ['fahrt', 'leben9', 'sturm']);
  d.strasse.bestDoor = 2;
  assert.deepEqual(ids(d), ['strasse10', 'fahrt', 'leben9']);
  d.strasse.bestDoor = 0;
  d.wishes.done = WISHES.filter((w) => !w.strasse).map((w) => w.id);
  assert.deepEqual(ids(d), ['strasse10', 'strasse24']);
});

test('a perfect door, three clean doors, counting wishes', () => {
  const d = defaults(), t = createTracker(d);
  const star = { type: 'star', x: 500 };
  t.onEvent({ type: 'door', door: 1, weather: 'klar' }, world({ entities: [star] }));
  t.onEvent({ type: 'star', x: 500, combo: 1 }, world());
  const got = t.onEvent({ type: 'door', door: 2, weather: 'klar' }, world({ xStart: 1000, xEnd: 2000 }));
  assert.deepEqual(got, ['rein1']);
  t.onEvent({ type: 'door', door: 3, weather: 'klar' }, world());
  assert.deepEqual(t.onEvent({ type: 'door', door: 4, weather: 'klar' }, world()), ['drei']);
  for (let i = 0; i < 24; i++) t.onEvent({ type: 'schubs' }, world());
  assert.equal(d.wishes.n.schubs25, 24);
  assert.ok(t.onEvent({ type: 'schubs' }, world()).includes('schubs25'));
  assert.deepEqual(unlocked(d), ['ringel', 'karton', 'kuechen']);
});

test('a hit ends the clean row, a boxed one does not', () => {
  for (const [box, want] of [[false, false], [true, true]]) {
    const d = defaults(), t = createTracker(d);
    let got = [];
    for (let n = 1; n <= 4; n++) {
      got = got.concat(t.onEvent({ type: 'door', door: n }, world()));
      if (n === 2) t.onEvent({ type: 'hit', box }, world());
    }
    assert.equal(got.includes('drei'), want);
  }
});

test('the save proves a wish as soon as it opens, never before', () => {
  const d = defaults();
  d.trophies.detlef = 2;
  d.finished = true;
  assert.deepEqual(settle(d), []);
  d.wishes.done = ['rein1', 'drei', 'schubs25'];
  assert.deepEqual(settle(d), ['detlef']);
  d.wishes.done = WISHES.slice(0, 18).map((w) => w.id);
  assert.deepEqual(settle(d), ['bescherung']);
});

test('door wishes count today\'s runs, and six lives are enough', () => {
  const d = defaults();
  d.strasse.reached = 12;
  d.wishes.done = WISHES.slice(0, 9).map((w) => w.id);
  assert.equal(settle(d)[0], 'strasse10');
  d.wishes.done = WISHES.slice(0, 11).map((w) => w.id);
  const t = createTracker(d);
  assert.deepEqual(t.onEvent({ type: 'pickup', id: 'milch' }, world({ lives: 6 })), ['leben9']);
});

test('a free fall keeps the chapter, a lost life does not; milk counts until door 17', () => {
  for (const [lives, want] of [[3, true], [2, false]]) {
    const d = defaults();
    d.wishes.done = WISHES.slice(0, 16).filter((w) => w.id !== 'kapitel').map((w) => w.id);
    const t = createTracker(d);
    let got = [];
    for (let n = 1; n <= 6; n++) {
      got = got.concat(t.onEvent({ type: 'door', door: n }, world({ lives: n < 2 ? 3 : lives })));
      if (n === 1) t.onEvent({ type: 'fall' }, world({ lives: 3 }));
    }
    assert.equal(got.includes('kapitel'), want);
  }
  for (const [door, want] of [[16, false], [17, true]]) {
    const d = defaults();
    d.wishes.done = WISHES.slice(0, 14).map((w) => w.id);
    assert.equal(createTracker(d).onEvent({ type: 'door', door }, world()).includes('milch0'), want);
  }
});
