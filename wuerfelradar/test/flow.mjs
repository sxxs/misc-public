// Plays the whole flow in Chromium with a simulated camera: node wuerfelradar/test/flow.mjs [folder for screenshots]
// It says nothing about Safari, the real camera or real light.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { camera, corners, die, pawn, hand, render } from './scene.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const page0 = readFileSync(new URL('../index.html', import.meta.url));
const server = createServer((q, a) => { if (q.url !== '/') { a.writeHead(404).end(); return; } a.writeHead(200, { 'content-type': 'text/html' }).end(page0); });
await new Promise((ok) => server.listen(0, ok));

const W = 960, H = 540, cam = camera({ height: 14, dist: 28, width: W, tall: H });
const picture = (things) => Buffer.from(render(cam, things).data.buffer).toString('base64');

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 750, height: 340 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
const errors = [], foreign = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
page.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) foreign.push(r.url()); });
await page.addInitScript(([w, h]) => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = w; c.height = h;
  let now = null;
  window.setPicture = (b64) => { now = new ImageData(new Uint8ClampedArray(Uint8Array.from(atob(b64), (x) => x.charCodeAt(0)).buffer), w, h); };
  setInterval(() => { if (now) { g.putImageData(now, 0, 0); } }, 40);
  window.said = [];
  if (window.speechSynthesis) speechSynthesis.speak = (u) => { if (u.text.trim()) window.said.push(u.text); };
  navigator.mediaDevices.getUserMedia = async () => c.captureStream(25);
}, [W, H]);

const show = async (things) => page.evaluate((b) => window.setPicture(b), picture(things));
const state = (name) => page.waitForFunction((n) => window.radar.state === n && !window.radar.busy, name, { timeout: 15000 });
const shot = (name) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null);
// a hand reaches in, then the new picture lies there
const change = async (things) => { await show([...things, hand(15, 6)]); await page.waitForTimeout(400); await show(things); };
const sounds = (from) => page.evaluate((n) => window.radar.played.slice(n).map((s) => s.kind), from);
const count = () => page.evaluate(() => window.radar.played.length);

try {
  await page.goto(`http://localhost:${server.address().port}/`);
  await show([]);
  await page.click('#go');
  await state('ecken');
  await page.waitForTimeout(300);

  // corners, in a mixed order
  const box = await page.locator('#overlay').boundingBox(), k = Math.min(box.width / W, box.height / H);
  const at = ([x, y]) => [box.x + (box.width - W * k) / 2 + x * k, box.y + (box.height - H * k) / 2 + y * k];
  const c = corners(cam);
  for (const i of [2, 0, 3, 1]) await page.mouse.click(...at(c[i]));
  // put one wrong and drag it back
  await page.mouse.move(...at(c[0])); await page.mouse.down(); await page.mouse.move(box.x + 60, box.y + 60); await page.waitForTimeout(200); await shot('1-ecken');
  await page.mouse.move(...at(c[0])); await page.mouse.up();
  const geo = await page.evaluate(() => ({ size: window.radar.geo.size, cam: window.radar.geo.cam }));
  assert.deepEqual(geo.size, [29.7, 21], 'landscape sheet recognised');
  assert.ok(Math.abs(geo.cam[2] - 14) < 1.5, `camera height ${geo.cam[2]}`);
  await page.click('#turn');
  assert.deepEqual(await page.evaluate(() => window.radar.geo.size), [21, 29.7]);
  await page.click('#turn');
  await page.click('#cornersOk');

  await state('farben');
  await change([die('rot', 5, 6, 0.3), die('gelb', 12, 12), pawn('gruen', 19, 7), pawn('blau', 25, 14)]);
  await state('muster');

  const pattern = [die('rot', 6, 6), die('rot', 21, 13, 0.5), pawn('gelb', 13, 9)];
  await change(pattern);
  await page.waitForTimeout(2500);
  assert.equal(await page.evaluate(() => window.radar.state), 'muster', 'nothing is stored without a tap');
  await page.mouse.click(box.x + 40, box.y + 40);
  await state('abraeumen');
  assert.deepEqual(await page.evaluate(() => window.said), ['Gemerkt: zwei rote, ein gelbes.']);
  await change([]);
  await state('nachbauen');

  // building: two of three pieces are no answer, a resting hand neither
  let n = await count();
  await change(pattern.slice(0, 2));
  await page.waitForTimeout(2500);
  assert.deepEqual(await sounds(n), [], 'silent while the number is wrong');
  await show([...pattern, hand(24, 3)]);
  await page.waitForTimeout(2500);
  assert.equal(await page.evaluate(() => window.radar.result), null, 'no judgement under a hand');

  // one piece 9 cm off
  await page.click('#diagBtn');
  await change([pattern[0], { ...pattern[1], y: 4 }, pattern[2]]);
  n = await count();
  await page.waitForFunction(() => window.radar.result, null, { timeout: 15000 });
  let items = await page.evaluate(() => window.radar.result.items);
  assert.deepEqual(items.map((i) => [i.color, i.hit]), [['rot', true], ['gelb', true], ['rot', false]]);
  assert.ok(Math.abs(items[2].dist - 9) < 0.7, `distance ${items[2].dist}`);
  let kinds = await sounds(n);
  assert.deepEqual(kinds.slice(-3 - 0).every((s) => s === 'beep' || s === 'hit'), true);
  assert.ok(kinds.filter((s) => s === 'hit').length >= 2 && kinds.includes('beep'), kinds.join());
  await page.waitForTimeout(500); await shot('2-diagnose');

  // it stays silent until something moves
  await page.waitForFunction(() => !window.radar.busy); n = await count();
  await page.waitForTimeout(2500);
  assert.equal(await count(), n, 'one check per change');

  // corrected, slightly off
  await change([{ ...pattern[0], x: 7 }, { ...pattern[1], y: 12 }, pattern[2]]);
  await page.waitForFunction(() => window.radar.result?.won, null, { timeout: 15000 });
  await state('muster');
  const log = await page.evaluate(() => window.radar.log);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
  assert.match(download.suggestedFilename(), /^wuerfelradar-.*\.jpg$/);

  // a wrong colour hums
  await page.click('#diagBtn');
  await change([die('blau', 8, 8), die('gruen', 20, 8)]);
  await page.mouse.click(box.x + 40, box.y + 40);
  await state('abraeumen');
  await change([]);
  await state('nachbauen');
  n = await count();
  await change([die('blau', 8, 8), die('rot', 20, 8)]);
  await page.waitForFunction(() => window.radar.result, null, { timeout: 15000 });
  assert.deepEqual(await sounds(n), ['hit', 'buzz']);
  assert.deepEqual(await page.evaluate(() => window.radar.result.missing), ['gruen']);

  // small upright phone: everything stays reachable
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForTimeout(300); await shot('3-hochkant');
  for (const b of await page.locator('body > .bar button:visible').all()) { const r = await b.boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= 320 && r.y + r.height <= 568 && r.height >= 44); }

  assert.deepEqual(errors, []);
  assert.deepEqual(foreign, [], 'no request to another host');
  console.log(log.join('\n'));
  console.log('flow ok');
} catch (e) {
  await shot('fehler');
  console.log(await page.evaluate(() => [window.radar.state, document.getElementById('status').innerText, ...window.radar.log].join('\n')).catch(() => ''));
  console.log(errors);
  throw e;
} finally { await browser.close(); server.close(); }
