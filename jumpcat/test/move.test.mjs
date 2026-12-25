// The move to dielaufkatze.de: what umzug.js packs at the old address arrives at the new one, once and cleaned.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { adopt, clean, defaults, loadSave } from '../js/shell/save.js';

const KEY = 'jumpcat:v2';
const code = readFileSync(new URL('../umzug.js', import.meta.url), 'utf8');
const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
function visit(address, localStorage, live = true) {
  const url = new URL(address);
  const window = {}, out = { window, to: null, hash: null };
  const location = { hostname: url.hostname, pathname: url.pathname, search: url.search, hash: url.hash, replace: (to) => { out.to = to; } };
  vm.runInNewContext(code.replace(/var LIVE = (true|false)/, `var LIVE = ${live}`), { window, location, localStorage, history: { replaceState: (a, b, to) => { out.hash = to; } } });
  return out;
}
const old = () => ({ ...defaults(), bestDoor: 12, bestStars: 340, reached: 11, runs: 5, wear: 'karton', jumped: true, daily: { '2026-12-25|stube': { door: 9, stars: 120 } },
  run: { snap: { snap: 1, name: 'ä # % "' }, door: 7, lives: 4, mode: 'stube', daily: null } });

test('the save travels behind the #, with the link that was opened', () => {
  const a = visit('https://sxxs.github.io/misc-public/jumpcat/?x=1#heute=2026-12-25.stube.9.120', store({ [KEY]: JSON.stringify(old()) }));
  assert.match(a.to, /^https:\/\/dielaufkatze\.de\/\?x=1#umzug=/);
  const b = visit(a.to, store());
  assert.equal(b.hash, '/?x=1#heute=2026-12-25.stube.9.120');
  assert.deepEqual(clean(JSON.parse(JSON.stringify(b.window.UMZUG))), clean(old()));
});

test('nothing to hand over, other pages, not live', () => {
  assert.equal(visit('https://sxxs.github.io/misc-public/jumpcat/', store()).to, 'https://dielaufkatze.de/');
  assert.equal(visit('https://sxxs.github.io/misc-public/jumpcat/impressum.html', store({ [KEY]: '{}' })).to, 'https://dielaufkatze.de/impressum.html');
  assert.equal(visit('https://sxxs.github.io/misc-public/jumpcat/', store({ [KEY]: '{}' }), false).to, null);
  assert.equal(visit('http://localhost:8151/jumpcat/', store()).to, null);
  assert.equal(visit('https://dielaufkatze.de/#umzug=%7Bkaputt', store()).window.UMZUG, undefined);
});

test('adopting adds, never takes away, and happens once', () => {
  globalThis.localStorage = store();
  assert.equal(adopt(undefined), false);
  assert.equal(adopt(old()), true);
  assert.deepEqual(loadSave(), clean(old()));
  assert.equal(adopt({ ...old(), bestDoor: 99 }), false);
  globalThis.localStorage = store({ [KEY]: JSON.stringify({ ...defaults(), bestDoor: 20, bestStars: 10, run: { ...old().run, door: 3 } }) });
  adopt(old());
  const d = loadSave();
  assert.deepEqual([d.bestDoor, d.bestStars, d.run.door, d.wear], [20, 340, 3, 'karton']);
  globalThis.localStorage = store();
  adopt({ bestDoor: 'x', run: 5, wishes: [] });
  assert.deepEqual(loadSave(), defaults());
});
