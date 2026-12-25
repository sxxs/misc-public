import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, writeSave, defaults, record, reachedIn, recordDaily, dailyBest, dayKey, DAILY_KEEP } from '../js/shell/save.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const load = (raw) => { store.set('jumpcat:v2', typeof raw === 'string' ? raw : JSON.stringify(raw)); return loadSave(); };

test('a 2.0.2 save is kept in full', () => {
  const old = {
    v: 1, bestDoor: 27, bestStars: 900, reached: 27, ornaments: new Array(24).fill(1),
    trophies: { detlef: 2, gans: 1, nuss: 2, saugi: 1, baum: 1 }, eggs: ['maus', 'bauch'], hints: ['item'], music: false, sfx: true, storySeen: true,
  };
  const d = load(old);
  for (const [k, v] of Object.entries(old)) assert.deepEqual(d[k], v, k);
  assert.equal(d.mode, 'stube');
  assert.equal(d.finished, true);
  assert.equal(d.strasseFinished, false);
  assert.deepEqual([d.wishes.done, d.wear, d.dailyCount], [[], '', 0]);
});

test('broken saves fall back, new fields survive a round trip', () => {
  for (const raw of ['{', 'null', '[1]', '{"wishes":5,"daily":"x","mode":"katze"}']) assert.equal(load(raw).mode, 'stube');
  const d = defaults();
  d.mode = 'strasse'; d.strasse = { bestDoor: 7, bestStars: 3, reached: 6 }; d.wishes = { done: ['drei'], n: { gurke10: 4 } }; d.wear = 'karton';
  recordDaily(d, '2026-12-24', 'stube', 4, 50);
  writeSave(d);
  assert.deepEqual(loadSave(), d);
});

test('modes: separate records, street chapters open for the Stubenkatze only', () => {
  const d = defaults();
  d.reached = 6; d.strasse.reached = 16;
  assert.equal(record(d, 'strasse'), d.strasse);
  assert.equal(reachedIn(d, 'stube'), 16);
  d.reached = 21;
  assert.equal(reachedIn(d, 'strasse'), 16);
});

test('daily: best per date and mode, days counted once, 60 dates kept', () => {
  const d = defaults();
  recordDaily(d, '2026-12-01', 'stube', 5, 10);
  recordDaily(d, '2026-12-01', 'stube', 3, 40);
  recordDaily(d, '2026-12-01', 'strasse', 2, 1);
  assert.deepEqual(dailyBest(d, '2026-12-01', 'stube'), { door: 5, stars: 40 });
  assert.equal(d.dailyCount, 1);
  for (let i = 1; i <= 70; i++) recordDaily(d, dayKey(new Date(2027, 0, i, 12)), 'stube', 1, 0);
  assert.equal(Object.keys(d.daily).length, DAILY_KEEP);
  assert.equal(d.dailyCount, 71);
  assert.equal(dailyBest(d, '2026-12-01', 'stube'), null);
});

test('two open copies do not overwrite each other', () => {
  store.clear();
  const a = loadSave(), b = loadSave();
  a.bestDoor = 14; a.wishes.done = ['drei']; a.runs = 2; a.music = false;
  writeSave(a);
  b.sfx = false; b.eggs = ['maus'];
  writeSave(b);
  const d = loadSave();
  assert.deepEqual([d.bestDoor, d.wishes.done, d.runs, d.eggs, d.music, d.sfx], [14, ['drei'], 2, ['maus'], true, false]);
});

test('the run to go on with survives, a broken one is dropped', () => {
  const run = { snap: { door: 7 }, door: 7, lives: 2, mode: 'strasse', daily: null, dare: { door: 9, stars: 50 } };
  assert.deepEqual(load({ run }).run, run);
  for (const bad of [{ door: 7 }, { ...run, mode: 'x' }, { ...run, snap: 3 }, 5]) assert.equal(load({ run: bad }).run, null);
});
