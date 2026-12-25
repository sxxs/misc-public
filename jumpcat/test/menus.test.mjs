// The title's buttons are never covered (the invisible cat button included), and a run can be gone on with.
// Needs playwright and a server: JUMPCAT_URL=http://localhost:8151/jumpcat/ node --test jumpcat/test/menus.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const URL_ = process.env.JUMPCAT_URL;
let chromium = null;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* not installed */ }
const skip = !URL_ || !chromium ? 'set JUMPCAT_URL and install playwright' : false;

const SIZES = [[320, 568], [393, 660], [393, 852], [844, 390], [1440, 900]];
const SAVES = [null, { v: 1, storySeen: true, runs: 4, bestDoor: 31, reached: 31, finished: true, daily: {} }];

async function open(browser, size, save) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  await page.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); if (s) localStorage.setItem('jumpcat:v2', s); } }, save && JSON.stringify(save));
  await page.goto(URL_);
  await page.waitForSelector('.title [data-a="start"]');
  return page;
}

test('every title button can be hit everywhere', { skip, timeout: 55000 }, async () => {
  const browser = await chromium.launch();
  try {
    for (const size of SIZES) for (const save of SAVES) {
      const page = await open(browser, size, save);
      const bad = await page.evaluate(() => {
        const out = [];
        for (const b of document.querySelectorAll('#screen button:not(.cat-hit)')) {
          const r = b.getBoundingClientRect(), round = b.classList.contains('gear');
          for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
            const fx = 0.12 + 0.076 * i, fy = 0.15 + 0.07 * j;
            if (round && (fx - 0.5) ** 2 + (fy - 0.5) ** 2 > 0.16) continue;
            const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
            if (hit?.closest('button') !== b && !hit?.closest('.tick')) out.push(`${b.dataset.a} under ${hit?.closest('button')?.dataset.a ?? hit?.tagName}`);
          }
          if (r.height < 43.5 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`size ${b.dataset.a}`);
        }
        return [...new Set(out)];
      });
      assert.deepEqual(bad, [], `${size} ${save ? 'finished' : 'new'}`);
      await page.close();
    }
  } finally { await browser.close(); }
});

test('a run goes on after the app was closed, and ends for good on game over', { skip, timeout: 55000 }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await open(browser, [393, 660], { v: 1, storySeen: true, runs: 1 });
    const at = () => page.evaluate(() => ({ door: window.spiel.world.door, lives: window.spiel.world.lives, mode: window.spiel.mode }));
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('jumpcat:v2')));
    await page.click('[data-a="start"]');
    await page.evaluate(() => { window.spiel.bot(0); for (let i = 0; i < 3000 && window.spiel.world.door < 3; i++) window.spiel.step(60); window.spiel.bot(null); });
    const before = await at();
    assert.equal(before.door, 3);
    await page.reload();
    await page.waitForSelector('.title [data-a="start"]');
    assert.match(await page.textContent('[data-a="start"]'), /Weiter.*Türchen 3 · \d Leben/s);
    await page.click('[data-a="start"]');
    assert.deepEqual(await at(), before);
    await page.evaluate(() => window.spiel.kill());
    await page.waitForSelector('.over');
    assert.equal((await saved()).run, null);
  } finally { await browser.close(); }
});
