// Plays the house with the real rules. "Found" is a proof, "not found" is none.  node langfinger/test/solve.mjs [--write] [part]
// parts: a task (kammer treppe kueche biblio schluss: search with its trick on and off), wege (second ways), haus (players like human beings, with nothing and with each thing she can wear), naechte (the six nights), zeit (the caretaker), licht (locks), zufall (soft locks), hut, beweis
import { createWorld, step, snapshot, quant, clear, TUNE, handAt, find } from '../js/sim.js';
import { HOUSE as H } from '../js/house.js'; import { NIGHTS } from '../js/nights.js';
import { strength } from '../js/light.js';
import { writeFileSync } from 'node:fs';
import { play } from './spieler.mjs';
const Q = (x, y) => ({ x: quant(x), y: quant(y) });

const man = w => (w.man.mode === 'sit' ? 'sit' : 'up') + (w.man.y > 1 ? 9 : 0) + Math.floor(w.man.x / 1.35) + w.man.dir; // where he is, roughly
/** Plays a recorded run: { from, room, n, in: [[tick, x, y]], tap: [[tick, x, y]] } */
export function replay(rec) { const w = createWorld({ from: rec.from, room: rec.room, wears: rec.wears }); let i = 0, k = 0, q = {}; for (let t = 0; t < rec.n && !w.over; t++) { while (i < rec.in.length && rec.in[i][0] <= t) q = { x: rec.in[i][1], y: rec.in[i++][2] }; let tap = null; if (k < rec.tap.length && rec.tap[k][0] === t) tap = { x: rec.tap[k][1], y: rec.tap[k++][2] }; step(w, { ...q, tap }); } return w; }
// ---------- search: macro moves, cheapest time first ----------
/** opt: { points, taps, wait, done(w), bad(w), max: seconds, states } */
export function search(w0, opt) {
  if (opt.stages) { let w = w0, acts = [], states = 0, r; for (const st of opt.stages) { r = search(w, { ...opt, stages: null, ...st }); states += r.states; if (!r.ok) return { ok: false, states }; w = r.w; acts.push(...r.acts); } return { ...r, states, acts }; }
  const { points, taps = [], done, bad = () => false, see = () => {}, max = 40, states: limit = 30000, waits = [.4, 1.6] } = opt, buckets = [], seen = new Set(); let states = 0;
  const put = n => { const k = Math.floor(n.w.t / 6); (buckets[k] ||= []).push(n); }; put({ w: w0, p: null, a: null });
  const key = w => [w.bat.mode, w.lead, Math.round(w.bat.x * 2), Math.round(w.bat.y * 2), w.lead < 0 ? 0 : Math.round(w.head.x * 2.5) * 40 + Math.round(w.head.y * 2.5), w.held, w.free, ...Object.values(w.things).map(o => o.at + Math.round(o.x)), w.man.hat, w.lamps.map(l => l.on ? Math.floor(l.since / 3) : '-').join(), Math.round(w.cart.x * 5), Object.values(w.locks).map(Number).join(''), Math.round(w.man.x * 1.2), w.man.y > 1, w.man.mode, w.man.dir, Math.round(w.moon)].join('|');
  for (let b = 0; b < buckets.length; b++) for (const n of buckets[b] || []) {
    if (states > limit) return { ok: false, states };
    const c = n.w, acts = [...points.map(p => ['go', ...p]), ...taps.map(t => ['tap', ...t]), ...waits.map(s => ['wait', s]), ...(c.bat.mode === 'hang' ? [['bis']] : [])];
    for (const a of acts) {
      if (a[0] === 'go' && Math.abs(a[1] - c.want.x) + Math.abs(a[2] - c.want.y) < .1) continue;
      const w = structuredClone(c), t0 = w.t; let i = a[0] === 'go' ? Q(a[1], a[2]) : { x: w.inp.x, y: w.inp.y }, tap = a[0] === 'tap' ? { x: a[1], y: a[2] } : null, dead = false, still = 0;
      const lim = a[0] === 'wait' ? a[1] * 60 : a[0] === 'bis' ? 1200 : 100, m0 = man(c); const at0 = JSON.stringify([w.held, w.locks]);
      for (let k = 0; k < lim; k++) { step(w, { ...i, tap }); tap = null; see(w); if (w.over === 'caught' || w.bat.mode === 'caught' || bad(w)) { dead = true; break; } if (done(w)) { const l = [a]; for (let m = n; m.a; m = m.p) l.unshift(m.a); return { ok: true, t: w.t / 60, states, acts: l, w }; } if (a[0] === 'bis') { if (man(w) !== m0) break; continue; } if (a[0] !== 'wait' && k > 6 && (w.lead < 0 ? Math.abs(w.bat.vx) + Math.abs(w.bat.vy) < .15 : w.ready && Math.hypot(w.head.x - w.want.x, w.head.y - w.want.y) < .1) && w.bat.mode !== 'knob' && !w.turning && ++still > 8) break; }
      states++; if (dead || w.t / 60 > max) continue; const k = key(w); if (seen.has(k)) continue; seen.add(k); put({ w, p: n, a });
    }
  }
  return { ok: false, states };
}
/** Head positions from which a hand gets somewhere, plus hiding places. */
export const spots = (...rects) => rects.flatMap(([x0, x1, dx, y0, y1, dy]) => { const l = []; for (let x = x0; x <= x1 + .01; x += dx) for (let y = y0; y <= y1 + .01; y += dy) l.push([+x.toFixed(2), +y.toFixed(2)]); return l; });
export const knob = i => [H.lamps[i].knob.x, H.lamps[i].knob.y], OPEN = [0, -5], COFFIN = [9.7, 4];
/** A world in which some things are done already. stern, mond: 'pocket' (in her feet) or 'lock' (used). */
export const prepared = (o = {}) => { const s = snapshot(createWorld({ room: 'sarg' })); s.clock = o.clock ?? 0; for (const id of ['stern', 'mond']) if (o[id]) { s.things[id].at = o[id]; if (o[id] === 'lock') s.locks[id === 'stern' ? 'schlossStern' : 'schlossMond'] = true; } if (o.lever === false) { s.locks.kasten = false; s.things.hebel = { x: .95, y: 1.85, at: 'place' }; } return createWorld({ from: s, room: o.room || 'kammer', wears: o.wears }); };
const K = spots([.6, 3.6, .75, 1.05, 2.1, .35], [1.3, 3.3, 2, 2.85, 2.85, 1]), S = spots([4.4, 6.8, .6, 1.1, 1.7, .3], [5, 7, 2, 2.8, 2.8, 1]), C = spots([6.4, 7.6, .6, 1.1, 1.7, .3], [8.6, 11, .6, 1.05, 2.1, .35], [8.6, 8.6, 1, 2.85, 2.85, 1]), B = spots([.8, 3.6, .7, 4.3, 5.3, .35], [4.4, 5.2, .8, 4.3, 5, .35], [1.5, 3.5, 2, 6.05, 6.05, 1]), G = spots([4.4, 7.6, .8, 1.5, 5.1, .6], [6, 6, 1, 6.05, 6.05, 1]);
const FIN = [[4.5, 1.5], [6.2, 2.2], [7.5, 4.5], [5, 4.4]];
const has = (w, id) => w.things[id].at === 'pocket';
export const TASKS = {
  kammer: { start: () => prepared({ lever: false }), points: K, taps: [knob(0)], done: w => has(w, 'hebel'), off: () => sw(TUNE, 'tall', 1) },
  treppe: { start: () => prepared({ lever: false }), points: [...K, ...S], taps: [knob(0)], done: w => w.locks.kasten && w.lamps[2].on, off: () => sw(H, 'doorZ', -1) },
  kueche: { start: () => prepared({ room: 'kueche' }), points: [[2, 2.85], [6.4, 6], [9.9, 1.9], [10.2, 1.6], [7.8, 1.5], [5, 1.5]], wide: [...C, [5, 2.8], [2, 2.85], [5, 1.5]], taps: [knob(0)], done: w => has(w, 'stern') && w.bat.x < 7.5, off: () => sw(TUNE, 'stays', true) },
  biblio: { start: () => prepared({ room: 'biblio' }), points: B, taps: [knob(3)], done: w => has(w, 'mond'), off: () => { const a = sw(H.cart, 'max', H.cart.x), b = sw(H.moon, 'cloud', [99, 100]); return () => { a(); b(); }; } },
  schluss: { start: () => prepared({ room: 'kammer', stern: 'pocket', mond: 'lock' }), points: FIN, wide: [[3, 1.6], [4.6, 1.5], ...G], taps: [knob(0), COFFIN], done: w => w.bat.mode === 'coffin', off: () => sw(H.lamps[2], 'cd', 0) },
};
const HK = [[9.9, 1.9], [10.2, 1.6], [7.8, 1.5]], UPST = [6.4, 6];
/** Second ways: the same goal, but one way is forbidden or required. */
export const WAYS = {
  'kueche: Kammerlampe lockt': { start: () => prepared(), points: [[2, 2.85], UPST, ...HK], taps: [knob(0)], done: w => has(w, 'stern') && w.saw.kammer },
  'kueche: Leuchter lockt': { start: () => prepared(), taps: [knob(0)], bad: w => w.saw.kammer, stages: [{ points: [[4.5, 1.5]], done: w => w.lamps[2].on }, { points: [UPST, [2, 2.85]], done: w => w.saw.leuchter }, { points: [UPST, ...HK], done: w => has(w, 'stern') }] },
  'biblio: Wagen, keine Wolke': { start: () => prepared({ room: 'biblio' }), points: TASKS.biblio.points, taps: [knob(3)], done: w => has(w, 'mond'), on: () => sw(H.moon, 'cloud', [99, 100]) },
  'biblio: Wolke, Wagen fest': { start: () => prepared({ room: 'biblio', clock: 6 }), points: [[3.1, 4.7], [4, 4.7], [3, 5.3]], taps: [knob(3)], waits: [.4, 1.6, 4], done: w => has(w, 'mond'), on: () => sw(H.cart, 'max', H.cart.x) },
  'schluss: Mond zuletzt': { ...TASKS.schluss, start: () => prepared({ room: 'kammer', stern: 'lock', mond: 'pocket' }) },
};
const see = w => { const s = w.saw ||= {}, g = w.man.goal; if (g && w.man.mode === 'walk' && g.kind === 'light') s[H.lamps[g.lamp].id] = true; };
function sw(o, k, v) { const a = o[k]; o[k] = v; return () => { o[k] = a; }; }
export const WEARS = [null, 'hut', 'fliege', 'monokel', 'uhr'];
const tell = r => r.ok ? `gefunden, ${r.t.toFixed(1)} s, ${r.acts.length} Züge` : 'nicht gefunden'; let bad = 0; const check = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FEHLT ') + s); };
if (process.argv[1].endsWith('solve.mjs')) {
  const only = process.argv.slice(2).filter(a => a[0] !== '-');
  for (const k in TASKS) { if (only.length && !only.includes(k)) continue; const T = TASKS[k], t0 = performance.now(), a = search(T.start(), { see, ...T }), t1 = performance.now(); check(a.ok, `${k}: ${tell(a)} (${a.states} Zustände, ${Math.round(t1 - t0)} ms) ${a.ok ? JSON.stringify(a.acts) : ''}`); const back = T.off(), b = search(T.start(), { see, ...T, points: T.wide || T.points }); back(); check(!b.ok, `${k} ohne Kniff: ${tell(b)} (${b.states} Zustände, ${Math.round(performance.now() - t1)} ms) ${b.ok ? JSON.stringify(b.acts) : ''}`); }
  if (!only.length || only.includes('wege')) for (const k in WAYS) { const T = WAYS[k], back = T.on ? T.on() : () => {}, t0 = performance.now(), a = search(T.start(), { see, waits: [1.6], states: 40000, ...T }); back(); check(a.ok, `Weg ${k}: ${tell(a)} (${a.states} Zustände, ${Math.round(performance.now() - t0)} ms) ${a.ok ? JSON.stringify(a.acts) : ''}`); }
  if (!only.length || only.includes('zufall')) { // wild players, then a careful one has to be able to finish what they left behind
    const GAMES = +process.env.SPIELE || 60; let n = 0, hard = 0, wins = 0, ends = {}; const say = new Set(); let quick = 9, abroad = 9; const t0 = performance.now(); let r = 4711; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647;
    for (let g = 0; g < GAMES; g++) {
      const wears = WEARS[g % WEARS.length]; let w = g % 3 ? prepared({ lever: g % 2 ? false : undefined, wears }) : createWorld({ wears }), q = { x: 1.3, y: 2.8 }, pale = 0, warn = 0, got = {}, hats = 0; const m = { x: -1, n: 0 };
      for (let t = 0; t < 60 * 90; t++) {
        let tap = null; if (rnd() < 1 / 40) q = Q(rnd() * 12, rnd() * 6.2); if (rnd() < 1 / 90) { const k = Math.floor(rnd() * 7); tap = k < 4 ? H.lamps[[0, 1, 3, 0][k]].knob : k < 6 ? Q(rnd() * 12, rnd() * 6) : { x: 9.7, y: 4 }; } step(w, { ...q, tap });
        for (const e of w.events) { if (e.e === 'light') m.n = 0; if (e.e === 'hat') hats++; if (e.e === 'caught') { if (w.man.x > 8 && w.man.y === 0) quick = Math.min(quick, warn); else abroad = Math.min(abroad, warn); const d = w.bat.y - w.man.y; if (d < -.3 || d > 3.1 || !clear(w.man.x, w.man.y + 1.5, w.bat.x, w.bat.y)) say.add('Kescher durch Wand oder Decke'); } } warn = w.man.seen > 0 || w.man.beam > 0 ? warn + 1 / 60 : 0;
        { const t = w.man.torch; if (Math.abs(w.man.dir) !== 1 || !Number.isFinite(t.x + t.y)) say.add('Hausmeister ohne Richtung'); for (const p of [w.arm, ...Object.values(w.things)]) if (!(p.x >= 0 && p.x <= 12) && p.x !== -99) say.add('etwas ist durch die Außenwand'); }
        if (Object.entries(w.things).filter(([id, o]) => o.at === 'pocket' && ['hebel', 'stern', 'mond'].includes(id)).length > 1) say.add('zwei Funde'); for (const [id, o] of Object.entries(w.things)) { if (o.at === 'pocket' || o.at === 'lock') got[id] = true; else if (got[id]) say.add(`${id} verloren`); }
        if (hats > 1 || hats && wears !== 'hut') say.add('Hut zweimal oder ohne Hut genommen');
        if (w.over) { ends[w.over] = (ends[w.over] || 0) + 1; w = createWorld({ from: snapshot(w), room: Object.keys(w.visited)[Math.floor(rnd() * Object.keys(w.visited).length)], wears }); got = {}; hats = 0; continue; }
        if (w.held && (w.held !== 'cart' || w.lead < 0 || !w.lamps[w.lead].on)) say.add('hält etwas ohne Licht'); pale = w.held && handAt(w, w.arm.x, w.arm.y) < .5 ? pale + 1 : 0; if (pale > 60 * TUNE.fade + 2) say.add('hält blass zu lange');
        if (w.cart.x < H.cart.x - .001 || w.cart.x > H.cart.max + .001) say.add('Wagen außerhalb'); if (!Number.isFinite(w.bat.x + w.bat.y + w.head.x + w.arm.x + w.man.x)) say.add('keine Zahl');
        m.n = w.man.mode !== 'sit' && w.man.mode !== 'prize' && Math.abs(w.man.x - m.x) < .001 ? m.n + 1 : 0; m.x = w.man.x; if (m.n > 60 * 14) say.add(`Hausmeister steht fest (${w.man.mode})`);
      }
      n++; let f = null, ok = false; for (let k = 0; k < 6 && !ok; k++) { const p = play(f ? createWorld({ from: f, wears }) : w, { react: .3, err: .05, slow: 3, seed: g + k, max: (f ? 0 : w.t / 60) + 400 }); ok = p.w.over === 'won'; f = snapshot(p.w); } if (ok) wins++; else { hard++; if (process.argv.includes('-v')) console.log(g, JSON.stringify(f)); }
    }
    check(!say.size, `Zufall: ${n} Spiele zu 90 s, ${[...say].join(', ') || 'keine unmögliche Lage, nie zwei Funde, nichts verloren'}; Enden ${JSON.stringify(ends)}`); check(quick >= .55 && abroad >= .7, `vom „?“ bis zum Fang vergehen in seiner Küche mindestens ${quick.toFixed(2)} s, sonst ${abroad.toFixed(2)} s`); check(!hard, `danach gewinnt ein vorsichtiger Spieler ${wins} von ${n} (${Math.round(performance.now() - t0)} ms)`);
  }
  if (!only.length || only.includes('hut')) { // who never looks at him: the first time the hat goes, the second time she does
    let once = 0, without = 0; for (let i = 0; i < 20; i++) { let hats = 0; const w = prepared({ wears: 'hut' }); const watch = v => { for (const e of v.events) if (e.e === 'hat') hats++; return !!v.over; }; const r = play(w, { careful: false, blind: true, start: i * .5, seed: i + 1, max: 300, until: watch }); if (hats === 1) once++; if (hats === 0 && r.w.over !== 'caught') without++; }
    check(once + without === 20 && once > 10, `Hut: in ${once} von 20 Nächten genau einmal genommen, in ${without} kam es gar nicht dazu, nie zweimal`); }
  const run = (p, seed, log) => { let from = null, t = 0, hide = 0, wait = 0, trips = 0, caught = 0; for (;;) { const r = play(createWorld({ from, wears: p.wears }), { ...p, seed: seed * 31 + caught, start: caught ? 0 : seed * 7 % 23 / 2, max: 900 }); t += r.w.t / 60; hide += r.st.hide; wait += r.st.wait; trips += r.st.trips; if (r.w.over !== 'caught' || caught >= 15) return { won: r.w.over === 'won', t, hide, wait, trips, caught }; caught++; from = snapshot(r.w); } };
  if (!only.length || only.includes('haus')) { const N = 40, mid = a => [...a].sort((x, y) => x - y)[a.length >> 1], P = { 'perfekt': {}, '0,5 s und 10 px': { react: .5, err: .125, slow: 2.5 }, 'wie 9 Jahre': { react: .7, err: .16, slow: 2.5 }, 'wie 5 Jahre': { react: 1.2, err: .25, slow: 1.8 } }; // slow: metres of wall per second of the finger
    const tell2 = (k, l) => { const won = l.filter(r => r.won).length, sum = f => l.reduce((a, r) => a + f(r), 0); check(won === l.length, `${k}: ${won} von ${l.length} gewonnen, erwischt ${(sum(r => r.caught) / l.length).toFixed(1)}-mal je Nacht, Zeit ${mid(l.map(r => r.t)).toFixed(0)} s (längste ${Math.max(...l.map(r => r.t)).toFixed(0)}), versteckt ${Math.round(100 * sum(r => r.hide) / sum(r => r.t))} %, wartet, dass er geht ${Math.round(100 * sum(r => r.wait) / sum(r => r.t))} %, Gänge des Hausmeisters ${(sum(r => r.trips) / l.length).toFixed(1)}`); };
    for (const k in P) tell2(`Haus, ${k}`, Array.from({ length: k === 'perfekt' ? 1 : N }, (_, i) => run(P[k], i + 1)));
    for (const wears of WEARS) for (const order of [['stern', 'mond'], ['mond', 'stern']]) tell2(`Haus mit ${wears || 'nichts'}, erst ${order[0]}`, Array.from({ length: 8 }, (_, i) => run({ ...P['0,5 s und 10 px'], order, wears }, i + 1))); }
  if (!only.length || only.includes('naechte')) { // each night can be won, not without the thing it teaches, and not be spoiled by wild play
    const moon = () => { const a = sw(H.cart, 'max', H.cart.x), b = sw(H.moon, 'cloud', [99, 100]); return () => { a(); b(); }; }, near = [[.6, 1.4], [1.4, 1.9], [1.3, 2.85]], T = {
      hut: { points: near, taps: [knob(0)], off: () => sw(TUNE, 'reach', .05) }, fliege: { points: [...near, [2.6, 1.1], [3.4, 1.1], [4.5, 1.5], [6.2, 2.2], [7, 4.2]], taps: [knob(0)], off: () => sw(H.lamps[2], 'cd', 0) },
      monokel: { points: near, taps: [knob(0)], waits: [1.6, 6] }, uhr: { points: [[2, 2.85], [6.4, 6], [9.6, 1.6], [9.9, 1.3]], taps: [knob(0)], bare: { taps: [] }, off: () => () => {} },
      mond: { off: moon, order: ['mond'] }, stern: { off: () => sw(TUNE, 'stays', true), order: ['stern'] } };
    const long = (i, t, o) => { let w = createWorld({ night: i, wears: o.wears }), from = null; for (let k = 0; k < 8; k++) { const r = play(w, { react: .4, err: .1, slow: 3, order: t.order, seed: i + k + (o.seed || 0), max: o.max || 240, until: v => v.over === 'worn' || v.over === 'won' }); if (r.w.over === 'worn' || r.w.over === 'won') return { ok: true, t: r.w.t / 60, tries: k + 1 }; from = snapshot(r.w); w = createWorld({ night: i, from, wears: o.wears }); } return { ok: false }; };
    for (const [i, n] of NIGHTS.entries()) { const t = T[n.id];
      let r = 99 + i, left = 0, lost = 0, stuck = 0; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647;
      const wild = () => { const w = createWorld({ night: i }); let q = { ...w.want }; for (let k = 0; k < 60 * 40 && !w.over; k++) { let tap = null; if (rnd() < 1 / 45) q = Q(rnd() * (i < 1 ? 4 : 12), rnd() * 6.2); if (rnd() < 1 / 90) tap = [H.lamps[0].knob, H.lamps[3].knob, Q(rnd() * 12, rnd() * 6)][Math.floor(rnd() * 3)]; step(w, { ...q, tap }); } return w; };
      let a, b;
      if (n.long) {
        a = long(i, t, {}); const back = t.off(); b = long(i, t, { max: 100 }); back();
        const each = WEARS.slice(1).map(wears => long(i, t, { wears }).ok);
        for (let g = 0; g < 8; g++) { let w = wild(); if (w.over) { lost++; w = createWorld({ night: i, from: snapshot(w) }); } const x = play(w, { react: .3, err: .05, slow: 3, order: t.order, seed: g + 1, max: w.t / 60 + 400, until: v => v.over === 'worn' || v.over === 'won' }); if (x.w.over && x.w.over !== 'caught') left++; else { let ok = false, f = snapshot(x.w); for (let k = 0; k < 6 && !ok; k++) { const y = play(createWorld({ night: i, from: f }), { react: .3, err: .05, slow: 3, order: t.order, seed: g + 7 * k + 3, max: 300, until: v => v.over === 'worn' || v.over === 'won' }); ok = y.w.over === 'worn' || y.w.over === 'won'; f = snapshot(y.w); } if (ok) left++; else stuck++; } }
        check(a.ok && !b.ok && each.every(Boolean) && !stuck, `Nacht ${i + 1}, ${n.id}: ${a.ok ? `gewonnen nach ${a.tries} Anläufen` : 'nicht gewonnen'}; ohne Kniff: ${b.ok ? 'gewonnen' : 'nicht gewonnen'}; mit jedem Ding einzeln: ${each.filter(Boolean).length} von ${each.length}; nach wildem Spiel lösbar: ${left} (${lost} waren zu Ende, ${stuck} verfahren)`);
      } else {
        const o = { ...t, max: 90, states: 12000, done: w => w.over === 'worn' }; a = search(createWorld({ night: i }), o);
        if (t.off) { const back = t.off(); b = search(createWorld({ night: i }), { ...o, ...t.bare, max: 40, states: 4000 }); back(); } else { const w = createWorld({ night: i }), q = { ...w.want }; while (!w.over && w.t < 1200) step(w, q); b = { ok: w.over !== 'caught' }; }
        for (let g = 0; g < 8; g++) { const w = wild(); if (w.over) { lost++; continue; } const x = search(w, { ...o, max: 240, waits: [.4, 1.6, 6] }); if (x.ok) left++; else { stuck++; if (process.argv.includes('-v')) console.log(n.id, JSON.stringify(w.things), w.locks, w.lamps.map(l => l.on), w.man.mode, w.bat); } }
        check(a.ok && !b.ok && !stuck, `Nacht ${i + 1}, ${n.id}: ${tell(a)}; ${t.off ? 'ohne Kniff: ' + tell(b) : 'wer stehen bleibt, wird ' + (b.ok ? 'nicht ' : '') + 'erwischt'}; nach 40 s wildem Spiel lösbar: ${left} (${lost} schon zu Ende, ${stuck} verfahren)`); } } }
  if (!only.length || only.includes('zeit')) { { const w = createWorld(); step(w, { ...w.want }); check(w.man.mode === 'sit' && w.man.x === H.chair.x && w.lamps[1].on, 'er sitzt vom ersten Augenblick an wach in der Küche'); }
    { const w = prepared(), l = []; step(w, { x: 1.4, y: 2.8, tap: H.lamps[0].knob }); for (let t = 0; t < 1800 && w.man.mode === 'sit'; t++) { step(w, { ...w.want }); for (const e of w.events) if (e.e === 'hm') l.push(w.t / 60); } check(l[0] < 4, `Licht in der Kammer: er schaut nach ${l[0]?.toFixed(1)} s auf`); }
    { const start = () => prepared({ room: 'kammer', stern: 'pocket', mond: 'lock' }), a = play(start(), { until: w => w.lamps[2].on }).w.t, b = play(start(), { until: w => w.locks.schlossStern }).w.t; const v = start(); play(v, { until: w => w.lamps[2].on }); const i = { x: 6, y: 6 }, t0 = v.t; if (v.lamps[0].on) step(v, { ...i, tap: H.lamps[0].knob }); while (v.t < t0 + 60 * 60 && v.man.x > 8) step(v, i); const first = v.t - t0, need = b - a; check(first >= 2 * need, `Schloss: Leuchter an bis das Schloss offen ist ${(need / 60).toFixed(1)} s, Hausmeister im Treppenhaus nach ${(first / 60).toFixed(1)} s, Faktor ${(first / need).toFixed(2)}`); }
    const trip = (i, y) => { const w = prepared({ room: y > 3 ? 'biblio' : 'kammer' }); step(w, { x: 1.4, y, tap: H.lamps[i].knob }); let a = 0, b = 0; for (let t = 0; t < 60 * 90 && !b; t++) { step(w, { x: t < 150 ? 1.4 : .9, y: t < 150 ? y : y > 3 ? 7.2 : 3.9 }); if (!a && w.man.mode !== 'sit') a = w.t; if (a && w.man.mode === 'sit') b = w.t; } return `steht nach ${(a / 60).toFixed(1)} s auf, ` + (b ? `ist ${((b - a) / 60).toFixed(1)} s fort` : 'sitzt nach 90 s noch nicht wieder'); };
    console.log(`     Kammerlampe: Hausmeister ${trip(0, 2.85)}\n     Bibliothekslampe: ${trip(3, 6)}`); }
  if (!only.length || only.includes('licht')) { // locks and keys: where which lamp holds
    const L = on => H.lamps.map((l, i) => ({ ...l, on: on.includes(i) })), k = (i, on, p, moon = 0) => strength(H, L(on), i, p.x, p.y, H.cart.x, moon, null), l = id => H.locks.find(a => a.id === id), show = (s, v, holds) => check(v >= .5 === holds, `Kraft ${s}: ${v.toFixed(2)}`);
    show('Kammerlampe am Hebelkasten', k(0, [0, 1], l('kasten')), true); show('Leuchter am Schloss Stern', k(2, [2], l('schlossStern')), true); show('Leuchter am Schloss Mond', k(2, [2], l('schlossMond')), true); show('Bibliothek am Mondschlüssel im Mond', k(3, [3], H.things[2], 1), false); show('Bibliothek am Mondschlüssel in der Wolke', k(3, [3], H.things[2], 0), true); }
  if (!only.length || only.includes('licht')) { // a finger that drags on to the right: he bumps against the edge of his light and never lands beside the caretaker by himself
    const w = prepared(); w.lamps[2].on = true; let f = { x: 5.6, y: 2 }, bumps = 0, kitchen = false; for (let t = 0; t < 420; t++) { if (t > 90 && t < 330) f.x += .04; if (t < 90) { step(w, f); if (w.lead >= 0) f = { ...w.want }; continue; } step(w, { ...f }); f = { ...w.want }; if (w.events.some(e => e.e === 'bump')) bumps++; if (w.lead === 1) kitchen = true; } check(bumps > 1 && !kitchen && w.lead === 2 && !w.over, `Leuchter, 10 m weiter nach rechts gezogen: ${bumps}-mal angestoßen, ${kitchen ? 'landet' : 'landet nicht'} in der Küche`); }
  if (process.argv.includes('--write')) { let best = null; for (const react of [.15, .2, .25, .3, .35, .4]) for (const slow of [4, 6, 99]) { const r = play(createWorld(), { react, slow, max: 200 }); if (r.w.over === 'won' && (!best || r.w.t < best.w.t)) best = r; } const f = best.rec; writeFileSync(new URL('../js/proof.js', import.meta.url), `// Written by test/solve.mjs --write: one night that ends in the coffin (${(f.n / 60).toFixed(1)} s). in: [tick, x, y] wish from that tick on, tap: [tick, x, y].\nexport const PROOF = ${JSON.stringify(f)};\n`); console.log(`     js/proof.js: ${(f.n / 60).toFixed(1)} s, ${f.in.length} Züge, ${f.tap.length} Tipper`); }
  if (!only.length || only.includes('beweis') || process.argv.includes('--write')) { const { PROOF } = await import('../js/proof.js?' + Math.random()).catch(() => ({})); const a = PROOF.in && replay(PROOF), b = PROOF.in && replay(PROOF); check(a?.over === 'won' && JSON.stringify(a) === JSON.stringify(b), `js/proof.js gewinnt: ${a?.over}, zweimal gespielt dasselbe Ende`); }
  process.exit(bad ? 1 : 0);
}
