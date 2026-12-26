// The trial night "Ochs am Berg" (red light, green light): the best light is carried by the ghost. Deterministic, 60 Hz; knows nothing of drawing or sound.
// His lantern floats behind his back and throws a circle on the wall. In this circle the bat has her count, and he steals from the ghost's back.
// While the ghost whistles he looks ahead. When the whistle stops he may turn round, and a ghost can take hold of shadows: then the count has to be gone.
// Everything the finger wants is measured from the middle of the circle: a finger at rest keeps pace with the light.
export const DT = 1 / 60;
export const RULE = {
  R: 1.3, up: 1.5, back: 1.05,        // circle of light: radius, height of its middle above his floor, distance behind him (m)
  out: .15, far: .45,                 // m the wish has to be outside before the count lets go; how far outside it may be at most, so that the way back is short
  small: 1, head: 7, ease: 16, bat: 6, hand: 7, reach: .6, shoulder: .8, low: .75, stoop: .95,
  walk: 1, faster: .06,               // m/s, more in every round
  first: 3.2, calm: [2, 4.6],         // s until he first stops; s between two stops
  warn: 1.35, less: .1, perLoot: .06, least: .5, // s from the end of the whistle to the turn: less in every round and with every thing that is missing
  look: 1.15, blink: .1,              // s he looks; s of mercy at its start
  need: [2.4, 3, 3.6], more: .08, slip: .6, // s of pulling for each thing, more in every round; share of it that slips back per second without a hand
  fake: [0, .22, .3], twice: [0, 0, .3],     // how often he only sneezes; how often he looks again at once
  snatch: 1.1, lives: 3,
};
/** What he wears on his back, in this order. x: behind him, y: above his floor. */
export const LOOT = [{ id: 'stern', x: .3, y: .92 }, { id: 'mond', x: .4, y: .5 }, { id: 'muetze', x: .1, y: 1.56 }];
const WAY = [[10.8, 0], [4.6, 0], [7.4, 3.2], [11, 3.2], [1.2, 3.2], [7.4, 3.2], [4.6, 0], [1.2, 0]];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, abs = Math.abs, len = (x, y) => Math.sqrt(x * x + y * y);
const ceiling = (x, y) => x > 4 && x < 8 ? 6.2 : y > 3 ? 6.2 : 3;

export function createOchs({ round = 1, seed = 1 } = {}) {
  const w = { t: 0, round, seed: (seed * 7919 + round * 104729) % 2147483647 || 1, over: null, events: [], loot: 0, lost: 0, prog: 0, on: false,
    man: { x: 1.7, y: 0, dir: 1, face: 1, mode: 'walk', tm: 0, len: 0, next: RULE.first, way: 0, fake: false, again: 0, turn: false },
    lan: { x: 0, y: 0 }, want: { x: -.2, y: 1.45 }, head: { x: 0, y: 0 }, h: 1, bat: { x: 0, y: 0, vx: 0, vy: 0 }, arm: { x: 0, y: 0, out: 0, side: 1, there: false }, got: null };
  w.lan.x = w.man.x - RULE.back; w.lan.y = RULE.up; const p = dark(w); w.bat.x = p.x; w.bat.y = p.y; return w;
}
const random = w => (w.seed = w.seed * 48271 % 2147483647) / 2147483647;
/** Where a thing hangs, in the house. */
export const spot = (w, i = w.loot) => { const o = LOOT[i], m = w.man; return o && { id: o.id, x: m.x - m.dir * o.x, y: m.y + o.y }; };
const dark = w => { const x = clamp(w.lan.x + w.want.x, .2, 11.8), fl = w.lan.y - RULE.up; return { x, y: clamp(w.lan.y + w.want.y, fl + .12, ceiling(x, fl + 1) - .12) }; };
/** s from the end of the whistle to the turn. */
export const warning = w => Math.max(RULE.least, RULE.warn - RULE.less * (w.round - 1) - RULE.perLoot * w.loot);
export const effort = w => RULE.need[w.loot] * (1 + RULE.more * (w.round - 1));

export function step(w, inp) {
  w.events = []; if (w.over) return w; const say = (e, o) => w.events.push({ e, ...o }); w.t++; ghost(w, say); if (w.over) return w;
  const m = w.man, L = w.lan, R = RULE, tx = m.x - m.dir * R.back, ty = m.y + R.up, dx = tx - L.x, dy = ty - L.y, d = len(dx, dy), v = Math.min(d, 4.5 * DT) / (d || 1); L.x += dx * v; L.y += dy * v; // it glides over his head to the other side when he turns back
  // the wish, held near the circle
  let x = Number.isFinite(inp?.x) ? inp.x : w.want.x, y = Number.isFinite(inp?.y) ? inp.y : w.want.y; { const r = len(x, y), far = R.R + R.far; if (r > far) { x *= far / r; y *= far / r; } } w.want.x = x; w.want.y = y;
  if (m.mode === 'snatch') return w;
  const r = len(x, y), was = w.on; w.on = was ? r <= R.R + R.out : r < R.R; const fl = L.y - R.up, b = w.bat;
  if (w.on) {
    const k = Math.min(1, (R.R - .1) / (r || 1)), hx = L.x + x * k, hy = Math.max(L.y + y * k, fl + R.small); if (!was) { w.head.x = hx; w.head.y = hy; w.arm.out = 0; say('in', { x: hx, y: hy }); }
    const ex = hx - w.head.x, ey = hy - w.head.y, e = len(ex, ey), q = e < .002 ? 1 : Math.min(R.head, e * R.ease + 1) * DT / e; w.head.x += ex * Math.min(1, q); w.head.y += ey * Math.min(1, q); w.h = Math.max(.9, w.head.y - fl);
    const s = w.h / .6, top = L.y + R.R - .22; fly(b, L.x + (w.head.x - L.x) / s, top + (w.head.y - top) / s, R.bat);
  } else { if (was) say('out', { x: w.head.x, y: w.head.y }); const p = dark(w); fly(b, p.x, p.y, R.bat); }
  hand(w, say); return w;
}
function fly(b, x, y, v) { const dx = x - b.x, dy = y - b.y, d = len(dx, dy), k = Math.min(1, v * DT / (d || 1)); b.x += dx * k; b.y += dy * k; b.vx = dx * k / DT; b.vy = dy * k / DT; }
/** Can the hand get there? A small count bows for what hangs low. */
export function reaches(w, o) { const fl = w.lan.y - RULE.up, dx = o.x - w.head.x; return len(dx, o.y - fl - w.h * RULE.shoulder) <= w.h * RULE.reach || o.y - fl < RULE.low && w.h < 1.9 && abs(dx) <= RULE.stoop; }
function hand(w, say) {
  const a = w.arm, R = RULE, fl = w.lan.y - R.up, sx = w.head.x, sy = fl + w.h * R.shoulder, o = w.on && spot(w), can = o && reaches(w, o); a.there = false;
  if (!w.on) { a.out = 0; } else {
    if (a.out <= 0) { a.x = sx; a.y = sy; } const tx = can ? o.x : sx, ty = can ? o.y : sy, dx = tx - a.x, dy = ty - a.y, d = len(dx, dy), k = Math.min(1, R.hand * DT / (d || 1)); a.x += dx * k; a.y += dy * k; if (abs(a.x - sx) > .05) a.side = a.x > sx ? 1 : -1;
    a.out = can ? clamp(len(a.x - sx, a.y - sy) / (w.h * R.reach), .15, 1) : Math.max(0, a.out - DT / .12); a.there = !!can && len(a.x - o.x, a.y - o.y) < .06; }
  if (!a.there) { w.prog = Math.max(0, w.prog - DT * R.slip / R.need[w.loot]); return; }
  w.prog += DT / effort(w); if (w.prog < 1) return;
  w.prog = 0; w.loot++; say('grab', { id: o.id, x: o.x, y: o.y }); if (w.loot === LOOT.length) { w.over = 'won'; say('won'); return; }
  const m = w.man; if (m.mode === 'walk' || m.fake) { m.mode = 'warn'; m.tm = 0; m.len = Math.max(.6, warning(w)); m.fake = false; m.again = 0; say('warn', { x: m.x, y: m.y + 1.9 }); } // something is missing: he always turns round for that
}
function ghost(w, say) {
  const m = w.man, R = RULE; m.tm += DT;
  if (m.mode === 'walk') {
    m.next -= DT; let v = (R.walk + R.faster * (w.round - 1)) * DT; const p = WAY[m.way], dx = p[0] - m.x, dy = p[1] - m.y, d = len(dx, dy), k = Math.min(1, v / (d || 1)); m.x += dx * k; m.y += dy * k;
    if (d <= v) { m.x = p[0]; m.y = p[1]; m.way = (m.way + 1) % WAY.length; m.turn = (WAY[m.way][0] - m.x) * m.dir < 0; } // here his way goes back: he has to turn round
    if (Math.floor(w.t * 11 / 300) > Math.floor((w.t - 1) * 11 / 300)) say('step', { foot: m.foot = 1 - (m.foot || 0), x: m.x, y: m.y });
    if (m.turn || m.next <= 0) { m.mode = 'warn'; m.tm = 0; m.len = warning(w); m.fake = !m.turn && random(w) < Math.min(.4, R.fake[w.loot] + .05 * (w.round - 1)); m.again = random(w) < Math.min(.5, R.twice[w.loot] + .06 * (w.round - 1)) ? 1 : 0; say('warn', { x: m.x, y: m.y + 1.9 }); }
  } else if (m.mode === 'warn') { if (m.tm >= m.len) { m.tm = 0; if (m.fake) { m.mode = 'sneeze'; say('sneeze', { x: m.x, y: m.y + 1.6 }); } else { m.mode = 'look'; m.face = -m.dir; say('look', { x: m.x, y: m.y + 1.9 }); } } }
  else if (m.mode === 'sneeze') { if (m.tm > .5) go(w); }
  else if (m.mode === 'look') {
    if (w.on && m.tm > R.blink) { m.mode = 'snatch'; m.tm = 0; w.arm.out = 0; w.arm.there = false; w.prog = 0; w.lost++; say('snatch', { x: w.head.x, y: w.head.y }); return; }
    if (m.tm >= R.look) { if (m.again) { m.again = 0; m.mode = 'warn'; m.tm = 0; m.len = Math.max(.7, warning(w)); m.fake = false; m.face = m.dir; say('warn', { x: m.x, y: m.y + 1.9 }); } else { if (m.turn) { m.dir = -m.dir; m.turn = false; say('back', {}); } m.face = m.dir; go(w); } }
  } else if (m.mode === 'snatch' && m.tm >= R.snatch) {
    w.on = false; w.want.x = 0; w.want.y = R.R + R.far; if (w.loot) { w.loot--; w.got = LOOT[w.loot].id; } if (w.lost >= R.lives) { w.over = 'lost'; say('lost'); return; }
    if (m.turn) { m.dir = -m.dir; m.turn = false; } m.face = m.dir; go(w); m.next = Math.max(m.next, 2.4);
  }
}
function go(w) { const m = w.man, [a, b] = RULE.calm, f = Math.max(.6, 1 - .06 * (w.round - 1)); m.mode = 'walk'; m.tm = 0; m.next = (a + (b - a) * random(w)) * f; }
