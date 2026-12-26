// The rules (red light, green light): the only light is carried by the ghost. Deterministic, 60 Hz; knows nothing of drawing or sound.
// His lantern floats behind his back and throws a circle on the wall. In this circle the bat has her count, and he steals: from the ghost's back, and from the house where the light comes by.
// While the ghost whistles he looks ahead. When the whistle stops he may turn round, and a ghost can take hold of shadows: then the count has to be gone.
// Everything the finger wants is measured from the middle of the circle: a finger at rest keeps pace with the light.
import { NIGHTS, CASTLE } from './nights.js';
export const DT = 1 / 60;
export const RULE = {
  R: 1.3, up: 1.5, back: 1.05,        // circle of light: radius, height of its middle above his floor, distance behind him (m)
  out: .15, far: .45,                 // m the wish has to be outside before the count lets go; how far outside it may be at most, so that the way back is short
  small: 1, head: 7, ease: 16, bat: 6, hand: 7, reach: .6, shoulder: .8, low: .75, stoop: .95,
  walk: 1, faster: .06,               // m/s, more in every round of the castle
  calm: [2, 4.6],                     // s between two stops
  hurry: 3.2,                         // times as fast while there is nothing to steal in his light: nobody should have to wait
  less: .1, perLoot: .03, least: .5, mercy: .12, // the warning: less in every round and with every thing that is missing, more after every lost try
  look: 1.15, blink: .1,              // s he looks; s of mercy at its start
  more: .06, slip: .6,                // pulling takes longer in every round; share of it that slips back per second without a hand
  snatch: 1.1, lives: 3,
};
const TELL = .4; // from this share of the warning on it is to be seen and heard that he only has to sneeze
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, abs = Math.abs, len = (x, y) => Math.sqrt(x * x + y * y);
const ceiling = (x, y) => x > 4 && x < 8 ? 6.2 : y > 3 ? 6.2 : 3;

/** night: 0..5 or NIGHTS.length for the castle; round: only the castle has more than one; mercy: how often this night was lost. */
export function createWorld({ night = 0, round = 1, seed = 1, mercy = 0 } = {}) {
  const n = NIGHTS[night] || CASTLE, s = n.start, w = { t: 0, night, n, round, mercy: Math.min(4, mercy), seed: (seed * 7919 + round * 104729 + night * 611953) % 2147483647 || 1, over: null, events: [], on: false,
    done: Object.fromEntries((n.open || []).map(id => [id, true])), stack: [], pull: {}, count: 0, lost: 0, gone: null, // done: what he has or has opened; stack: what the ghost can still take back, last first
    man: { x: s.x, y: s.y, dir: s.dir, face: s.dir, mode: 'walk', tm: 0, len: 0, next: n.first, way: 0, rest: s.rest || 0, what: s.what || null, fake: false, again: 0, turn: false },
    lan: { x: 0, y: 0 }, want: { x: -.2, y: 1.45 }, head: { x: 0, y: 0 }, h: 1, bat: { x: 0, y: 0, vx: 0, vy: 0 }, arm: { x: 0, y: 0, out: 0, side: 1, there: false, id: null } };
  w.lan.x = w.man.x - w.man.dir * RULE.back; w.lan.y = w.man.y + RULE.up; const p = dark(w); w.bat.x = p.x; w.bat.y = p.y; return w;
}
const random = w => (w.seed = w.seed * 48271 % 2147483647) / 2147483647;
/** Where a thing on his back hangs, in the house. */
export const onBack = (w, o) => ({ ...o, x: w.man.x - w.man.dir * o.x, y: w.man.y + o.y });
export const next = w => w.n.back.find(o => !w.done[o.id]);
/** What can be taken now: things of the house whose key is there, and the next one on his back. */
export const wanted = w => { const l = w.n.house.filter(o => !w.done[o.id] && (o.after || []).every(id => w.done[id])), b = next(w); if (b) l.push(onBack(w, b)); return l; };
/** What this circle of light offers: first what stands in the house, because it is soon out of the light again. */
export const goal = w => wanted(w).find(o => abs(o.x - w.lan.x) < 1.25 && abs(o.y - w.lan.y) < 1.5) || null;
/** Where the finger has to be for it, from the middle of the light. */
export function aim(w, o = goal(w)) { if (!o) return null; const fl = w.lan.y - RULE.up, dx = o.x - w.lan.x, low = o.y - fl < RULE.low; return { x: clamp(dx - .6 * (dx < 0 ? -1 : 1), -.6, .6), y: low ? -.1 : clamp(o.y - fl - .75, .15, .6) }; }
const dark = w => { const x = clamp(w.lan.x + w.want.x, .2, 11.8), fl = w.lan.y - RULE.up; return { x, y: clamp(w.lan.y + w.want.y, fl + .12, ceiling(x, fl + 1) - .12) }; };
/** s from the end of the whistle to the turn. */
export const warning = w => Math.max(RULE.least, w.n.warn - RULE.less * (w.round - 1) - RULE.perLoot * w.count + RULE.mercy * w.mercy);
export const effort = (w, o) => o.need * (1 + RULE.more * (w.round - 1));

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
  const a = w.arm, R = RULE, fl = w.lan.y - R.up, sx = w.head.x, sy = fl + w.h * R.shoulder, l = w.on ? wanted(w).filter(q => reaches(w, q)) : [], o = l.find(q => q.id === a.id) || l[0] || null; a.there = false; a.id = o ? o.id : null; // he stays with what he holds
  if (!w.on) { a.out = 0; } else {
    if (a.out <= 0) { a.x = sx; a.y = sy; } const tx = o ? o.x : sx, ty = o ? o.y : sy, dx = tx - a.x, dy = ty - a.y, d = len(dx, dy), k = Math.min(1, R.hand * DT / (d || 1)); a.x += dx * k; a.y += dy * k; if (abs(a.x - sx) > .05) a.side = a.x > sx ? 1 : -1;
    a.out = o ? clamp(len(a.x - sx, a.y - sy) / (w.h * R.reach), .15, 1) : Math.max(0, a.out - DT / .12); a.there = !!o && len(a.x - o.x, a.y - o.y) < .06; }
  for (const id in w.pull) if (!a.there || id !== a.id) { w.pull[id] -= DT * (w.n.slip || R.slip) / 3; if (w.pull[id] <= 0) delete w.pull[id]; }
  if (!a.there) return; const p = w.pull[o.id] = (w.pull[o.id] || 0) + DT / effort(w, o); if (p < 1) return;
  delete w.pull[o.id]; w.done[o.id] = true; w.count++; a.id = null; if (o.lock) { w.stack = w.stack.filter(id => id !== o.lock); say('lock', { id: o.id, x: o.x, y: o.y }); } else { w.stack.push(o.id); say('grab', { id: o.id, x: o.x, y: o.y }); }
  if ([...w.n.back, ...w.n.house].every(q => w.done[q.id])) { w.over = 'won'; say('won'); return; }
  const m = w.man; if (m.mode === 'walk' || m.fake) { m.mode = 'warn'; m.tm = 0; m.len = Math.max(.6, warning(w)); m.fake = false; m.again = 0; say('warn', { x: m.x, y: m.y + 1.9 }); } // something is missing: he always turns round for that
}
function ghost(w, say) {
  const m = w.man, R = RULE, n = w.n, WAY = n.way, fast = !next(w) && !goal(w) ? R.hurry : 1; m.tm += DT; const turns = () => m.turn = (WAY[m.way][0] - m.x) * m.dir < 0; // here his way goes back: he has to turn round
  if (m.mode === 'walk') {
    m.next -= DT;
    if (m.rest > 0) { m.rest -= DT * fast * fast; if (m.rest <= 0) { m.rest = 0; m.what = null; turns(); } }
    else {
      const v = (R.walk + R.faster * (w.round - 1)) * DT * fast, p = WAY[m.way], dx = p[0] - m.x, dy = p[1] - m.y, d = len(dx, dy), k = Math.min(1, v / (d || 1)); m.x += dx * k; m.y += dy * k;
      if (d <= v) { m.x = p[0]; m.y = p[1]; m.way = (m.way + 1) % WAY.length; if (p[2]) { m.rest = p[2]; m.what = p[3]; say('rest', { what: p[3] }); } else turns(); }
      if (Math.floor(w.t * 11 / 300) > Math.floor((w.t - 1) * 11 / 300)) say('step', { foot: m.foot = 1 - (m.foot || 0), x: m.x, y: m.y });
    }
    if (m.turn || m.next <= 0) { m.mode = 'warn'; m.tm = 0; m.len = warning(w); const r1 = random(w), r2 = random(w); m.fake = !m.turn && r1 < Math.min(.5, n.fake + .04 * (w.round - 1)); m.again = r2 < Math.min(.6, n.twice + .05 * (w.round - 1)) ? 1 : 0; if (n.once && !m.met && !m.turn) { m.met = true; m.fake = n.once === 'fake'; m.again = n.once === 'twice' ? 1 : 0; } say('warn', { x: m.x, y: m.y + 1.9 }); }
  } else if (m.mode === 'warn') { if (m.fake && m.tm > m.len * TELL && m.tm - DT <= m.len * TELL) say('ha', { x: m.x, y: m.y + 1.6 }); if (m.tm >= m.len) { m.tm = 0; if (m.fake) { m.mode = 'sneeze'; say('sneeze', { x: m.x, y: m.y + 1.6 }); } else { m.mode = 'look'; m.face = -m.dir; say('look', { x: m.x, y: m.y + 1.9 }); } } }
  else if (m.mode === 'sneeze') { if (m.tm > .5) go(w); }
  else if (m.mode === 'look') {
    if (w.on && m.tm > R.blink) { m.mode = 'snatch'; m.tm = 0; w.arm.out = 0; w.arm.there = false; w.pull = {}; w.lost++; say('snatch', { x: w.head.x, y: w.head.y }); return; }
    if (m.tm >= R.look) { if (m.again) { m.again = 0; m.mode = 'warn'; m.tm = 0; m.len = Math.max(.7, warning(w)); m.fake = false; m.face = m.dir; say('warn', { x: m.x, y: m.y + 1.9 }); } else { if (m.turn) { m.dir = -m.dir; m.turn = false; say('back', {}); } m.face = m.dir; go(w); } }
  } else if (m.mode === 'snatch' && m.tm >= R.snatch) {
    w.on = false; w.want.x = 0; w.want.y = R.R + R.far; const id = w.stack.pop(); if (id) { delete w.done[id]; w.count--; w.gone = id; } if (w.lost >= R.lives) { w.over = 'lost'; say('lost'); return; }
    if (m.turn) { m.dir = -m.dir; m.turn = false; } m.face = m.dir; go(w); m.next = Math.max(m.next, 2.4);
  }
}
/** He is going to sneeze and will not turn round. */
export const tickles = w => w.man.mode === 'warn' && w.man.fake && w.man.tm > w.man.len * TELL;
function go(w) { const m = w.man, [a, b] = w.n.calm || RULE.calm, f = Math.max(.6, 1 - .05 * (w.round - 1)); m.mode = 'walk'; m.tm = 0; m.next = (a + (b - a) * random(w)) * f; }
