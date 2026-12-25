import test from 'node:test';
import assert from 'node:assert/strict';
import { dareLink, parseDare } from '../js/shell/share.js';

const now = new Date('2026-12-25T12:00:00Z');
const dare = { date: '2026-12-24', mode: 'strasse', door: 14, stars: 212 };

test('a shared result survives the way through a link', () => {
  const url = new URL(dareLink(dare, 'https://example.org/spiel/'));
  assert.deepEqual(parseDare(url.hash, now), dare);
});

test('broken links and days in the future are ignored', () => {
  for (const h of ['', '#heute=', '#heute=2026-02-30.stube.3.4', '#heute=2027-01-05.stube.3.4', '#heute=2026-12-24.boese.3.4',
    '#heute=2026-12-24.stube.0.4', '#heute=2026-12-24.stube.3.4<b>', '#heute=2026-12-24.stube.3.999999']) assert.equal(parseDare(h, now), null, h);
});
