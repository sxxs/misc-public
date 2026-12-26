// A human thumb on a phone of 390 x 844: real input.js, sim.js and camera.js, and a player who reacts late, strokes badly, lifts and lays the thumb again.
// Measures how fiddly the controls are and whether the long nights and the castle can be finished.  node langfinger/test/daumen.mjs [runs per row, default 40] [-v]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { createWorld, step, snapshot, quant, find, TUNE } from '../js/sim.js'; import { HOUSE as H } from '../js/house.js'; import { camera, settle } from '../js/camera.js';

let bag = null; globalThis.addEventListener = (t, f) => bag && (bag[t] ||= []).push(f); globalThis.document = { addEventListener() {}, activeElement: null };
const { createInput } = await import('../js/input.js');
const W = 390, Hh = 844, { min, max, abs, hypot } = Math;
/** The phone: the shell of main.js and view.js around a world. */
function phone(w) {
  const base = min(W / 4, Hh / 7.2), cam = { x: 2, k: base, sky: 100 }, P = { w, cam, t: 0, finger: null, taps: 0 };
  const frame = () => { settle(cam, W); const free = Hh - 6.2 * cam.k; cam.sky = free * (free > 200 ? .55 : .62); };
  P.toHouse = (px, py) => ({ x: cam.x + (px - W / 2) / cam.k, y: 6.2 - (py - cam.sky) / cam.k }); P.toScreen = (x, y) => [W / 2 + (x - cam.x) * cam.k, cam.sky + (6.2 - y) * cam.k];
  const view = { get scale() { return cam.k; }, toHouse: P.toHouse, toScreen: P.toScreen };
  bag = {}; const input = createInput({ ready: () => !P.w.over, soon: () => false, world: () => P.w, view, first() {}, kind() {}, ping() {}, pause() {} }); const on = bag; bag = null; P.input = input; input.reset(w);
  const fire = (t, x, y) => { for (const f of on[t] || []) f({ pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, timeStamp: P.t * 1000, target: {}, preventDefault() {} }); };
  P.down = (x, y) => { P.finger = [x, y]; fire('pointerdown', x, y); }; P.to = (x, y) => { P.finger = [x, y]; fire('pointermove', x, y); }; P.up = () => { const f = P.finger; P.finger = null; fire('pointerup', ...f); };
  P.tick = () => { P.t += 1 / 60; input.frame(1 / 60); const i = input.take(quant); if (i.tap) P.taps++; step(P.w, i); input.after(P.w); camera(cam, P.w, 1 / 60, W, base, !!P.finger); frame(); return i; };
  camera(cam, w, Infinity, W, base, false); frame(); return P;
}
const PROFILE = { ruhig: { along: .06, across: .04, base: 2, over: 0, react: .22, liftDrift: 1.5, hold: .5, stroke: 170, aim: .1, tapErr: 6 }, normal: { along: .12, across: .08, base: 3, over: .06, react: .28, liftDrift: 3, hold: .4, stroke: 170, aim: .2, tapErr: 10 }, kind: { along: .2, across: .14, base: 5, over: .12, react: .4, liftDrift: 5, hold: .3, stroke: 150, aim: .3, tapErr: 14 } };
function rng(seed) { let r = seed * 7919 % 2147483647 || 1; const u = () => (r = r * 48271 % 2147483647) / 2147483647; return { u, n: () => { let s = 0; for (let i = 0; i < 12; i++) s += u(); return s - 6; } }; }
class End extends Error {} class Flee extends Error {}
/** The thumb and the eyes: ballistic strokes with endpoint error, late sight. Keeps the measures. */
function human(P, prof, seed, stray = 0) {
  const R = rng(seed), hist = [], M = { jump: 0, jumps: [], lost: 0, whip: 0, mism: [], moved: [], strokes: 0, t: 0 }; let armMute = 0, fx = 0, fy = 0, got = {}; const armH = [];
  const h = { M, R, on: false, careful: true, fear: 0, max: 240 };
  function tick() {
    const w0 = P.w, lead0 = w0.lead, s0 = lead0 >= 0 ? P.toScreen(w0.head.x, w0.head.y) : null, taps = P.taps; P.tick(); const w = P.w; M.t += 1 / 60;
    if (w.lead >= 0 && s0 && P.taps === taps) { const s = P.toScreen(w.head.x, w.head.y), d = hypot(s[0] - s0[0], s[1] - s0[1]); if (d > M.jump) M.jump = d; if (d > 25) { M.jumps.push(Math.round(d)); } }
    for (const [id, o] of Object.entries(w.things)) { if (o.at === 'pocket' || o.at === 'lock') got[id] = true; else if (got[id]) { M.lost++; got[id] = false; } }
    hist.push({ lead: w.lead, hx: w.head.x, hy: w.head.y, bx: w.bat.x, by: w.bat.y, k: P.cam.k, scr: w.lead >= 0 ? P.toScreen(w.head.x, w.head.y) : null, fx, fy }); if (hist.length > 90) hist.shift();
    { const a = [w.arm.x - w.head.x, w.arm.y - w.head.y]; armH.push(w.lead >= 0 && w.arm.out > 0 ? a : null); if (armH.length > 16) armH.shift(); const o = armH.length === 16 && armH[0], n = armH[15]; if (o && n && !armMute && hypot(n[0] - o[0], n[1] - o[1]) > .6) { M.whip++; armMute = 30; } if (armMute) armMute--; }
    { const n = Math.round(M.t * 60), now = hist.at(-1), o = hist[hist.length - 31]; if (!(n % 30) && o && now.scr && o.scr && o.lead === now.lead) { const q = hist[hist.length - 36] || o, m = hist[hist.length - 6], e = hypot(now.scr[0] - o.scr[0] - (m.fx - q.fx), now.scr[1] - o.scr[1] - (m.fy - q.fy)); M.mism.push(e); if (hypot(m.fx - q.fx, m.fy - q.fy) > 15) M.moved.push(e); } }
    if (w.over) throw new End(w.over); if (M.t > h.max) throw new End('time');
    h.fear = danger(w) ? h.fear + 1 / 60 : 0; if (h.on && h.careful && h.fear > prof.react + .45) throw new Flee();
  }
  const wait = s => { for (let i = 0; i < s * 60; i++) tick(); };
  const lift = () => { if (!P.finger) return; const [x, y] = P.finger, ex = R.n() * prof.liftDrift, ey = R.n() * prof.liftDrift; P.to(x + ex, y + ey); fx += ex; fy += ey; P.up(); tick(); };
  const place = (dx, dy) => { lift(); wait(.12); const m = (lo, hi, d) => d > 0 ? lo + R.u() * max(5, hi - lo - d) : hi - R.u() * max(5, hi - lo + d); P.down(m(45, 345, dx), m(430, 800, dy)); tick(); };
  function stroke(dx, dy) {
    if (stray && R.u() < stray) { tapPx(20 + R.u() * 350, 150 + R.u() * 650); }
    M.strokes++; const len = hypot(dx, dy) || 1, cap = min(1, prof.stroke / len); dx *= cap; dy *= cap; const al = 1 + prof.over + R.n() * prof.along, ac = R.n() * prof.across, ex = dx * al - dy * ac + R.n() * prof.base, ey = dy * al + dx * ac + R.n() * prof.base;
    if (!P.finger || P.finger[0] + ex < 15 || P.finger[0] + ex > 375 || P.finger[1] + ey < 330 || P.finger[1] + ey > 830 || R.u() > prof.hold) place(ex, ey);
    const T = .12 + .11 * Math.log2(1 + len * cap / 12), n = max(3, Math.round(T * 60)), [x0, y0] = P.finger; let lx = x0, ly = y0; for (let i = 1; i <= n; i++) { const u = i / n, e = u * u * u * (10 - 15 * u + 6 * u * u), nx = x0 + ex * e, ny = y0 + ey * e; P.to(nx, ny); fx += nx - lx; fy += ny - ly; lx = nx; ly = ny; tick(); }
  }
  const seen = () => hist[max(0, hist.length - 1 - Math.round(prof.react * 60))];
  /** Brings the head (or the bat) to a point of the wall, as he sees it. */
  function to(x, y, { until = null, max: lim = 9, tol = .15 } = {}) {
    x += R.n() * prof.aim * .5; y += R.n() * prof.aim * .5; const t0 = M.t; let calm = 0;
    while (M.t - t0 < lim) { if (until?.(P.w)) return true; wait(prof.react * (.8 + .4 * R.u())); if (until?.(P.w)) return true; const s = seen(), w = P.w, hx = s.lead >= 0 ? s.hx : s.bx, hy = s.lead >= 0 ? s.hy : s.by, dx = (x - hx) * s.k, dy = -(y - hy) * s.k; if (hypot(dx, dy) < tol * s.k) { if (!until || calm++ > 6) return !until; continue; } calm = 0; if (w.bat.mode === 'toKnob' || w.bat.mode === 'knob') { wait(.2); continue; } stroke(dx, dy); }
    return !!until?.(P.w);
  }
  function tapPx(px, py) { lift(); wait(.15); P.down(px + R.n() * prof.tapErr, py + R.n() * prof.tapErr); wait(.05 + R.u() * .06); const [x, y] = P.finger; P.to(x + R.n() * 1.2, y + R.n() * 1.2); P.up(); wait(.3); }
  const tapAt = (x, y) => { const [px, py] = P.toScreen(x, y); if (px < 10 || px > 380) return false; tapPx(px, py); return true; };
  return Object.assign(h, { tick, wait, lift, stroke, to, tapPx, tapAt, hist });
}
function danger(w) {
  const m = w.man, b = w.bat; if (m.mode === 'prize') return false; if (m.sees || m.mode === 'stare') return true; if (m.mode === 'sit') return false;
  const x = w.lead >= 0 ? w.head.x : b.x, same = (b.y > 3.1) === (m.y > 1.6) || (b.x > 4 && b.x < 8) || (m.x > 4 && m.x < 8 && abs(b.x - 6) < 4.5 && (m.y > 1.6) === (b.y > 3.1));
  return same && w.lead >= 0 && ((x - m.x) * m.dir > 0 || (b.x - m.x) * m.dir > 0) && min(abs(x - m.x), abs(b.x - m.x)) < 4.8;
}
// ---------- what the player knows to do
const LOCK = { stern: 'schlossStern', mond: 'schlossMond' };
function play(P, h, { wears, night, think, ignore }) {
  const got = id => P.w.things[id].at !== 'place', has = id => P.w.things[id].at === 'pocket';
  const lamp = (i, on = true) => { for (let k = 0; k < 6 && P.w.lamps[i].on !== on; k++) { const n = H.lamps[i].knob; if (!h.tapAt(n.x, n.y)) { h.to(n.x, P.w.bat.y, { max: 4, tol: 1 }); continue; } h.wait(.9); } };
  const lever = () => { if (P.w.lamps[2].on) return; lamp(0); if (!got('hebel')) { h.to(1.5, 1.9, { until: () => has('hebel') }); if (!has('hebel')) return; } h.to(4.45, 1.5, { until: w => w.lamps[2].on }); };
  const away = () => P.w.man.mode === 'sit' || P.w.man.away;
  function hide() { h.on = false; for (let i = 0; i < 12 && P.w.bat.mode !== 'hang' && P.w.bat.mode !== 'caught'; i++) h.stroke(0, -140); for (let i = 0; i < 60 * 40 && (danger(P.w) || !away()); i++) h.tick(); h.fear = 0; h.on = true; }
  function kitchen() {
    if (away() && !ignore) { if (!P.w.lamps[3].on && !P.w.lamps[0].on) lamp(0); h.on = false; h.to(2, 3.2, { max: 3, tol: .5 }); h.to(5, 2.6, { max: 4, tol: .5 }); h.to(6.4, 5.9, { max: 4, tol: .5 }); const gone = w => (w.man.y > 1 || w.man.y === 0 && w.man.x < 5.2 && w.man.dir < 0) && w.man.mode !== 'sit'; for (let i = 0; i < 60 * 32 && !gone(P.w); i++) h.tick(); h.on = true; if (away()) return; }
    if (P.w.bat.x < 8 && P.w.lead < 0) h.to(7.3, 1.6, { max: 4, tol: .4 }); h.to(10, 1.9, { until: () => has('stern'), max: 8 });
  }
  function library() { lamp(3); if (P.w.cart.x < .95) { if (P.w.held !== 'cart') h.to(1.5, 4.4, { until: w => w.held === 'cart' }); if (P.w.held !== 'cart') return; h.to(3.2, 4.4, { until: w => w.cart.x > 1.2 || w.held !== 'cart' }); if (P.w.held === 'cart') h.tapPx(200, 700); return; } h.to(3.1, 4.9, { until: () => has('mond'), max: 6 }); if (has('mond') && !ignore) lamp(3, false); }
  function use(id) { if (!P.w.lamps[2].on) { lever(); if (!P.w.lamps[2].on) return; } h.to(7.5, 4.6, { until: w => w.locks[LOCK[id]] }); }
  function fetch(id) {
    const o = P.w.things[id];
    if (P.w.lead === 2 && id === 'stern') { for (let i = 0; i < 8 && P.w.lead === 2; i++) h.stroke(0, -140); if (P.w.lead === 2) return; }
    if (P.w.lead === 2) h.to(max(4.2, min(7.8, o.x + (o.x < 6 ? .7 : -.7))), 4.4, { until: () => has(id), max: 5 }); else if (id === 'stern') kitchen(); else library();
  }
  const order = night === 'mond' ? ['mond'] : night === 'stern' ? ['stern'] : ['stern', 'mond'];
  h.on = true;
  while (true) {
    try {
      const w = P.w; if (think) h.wait(think * (.5 + h.R.u())); const held = find(w), next = order.find(id => !w.locks[LOCK[id]]);
      if (!w.locks.kasten) lever(); else if (held && held !== 'hebel') use(held); else if (next) fetch(next); else { h.on = false; if (!h.tapAt(9.7, 4)) h.to(w.lead >= 0 ? 7.5 : 9, 4.6, { max: 3 }); h.wait(.8); }
      h.tick();
    } catch (e) { if (e instanceof Flee) { try { hide(); } catch (e) { if (!(e instanceof Flee)) throw e; h.on = true; } continue; } throw e; }
  }
}
const NIGHT = { mond: 4, stern: 5 };
/** One run: caught means "Wieder rein" with everything kept, as in the game. */
export function trial({ scene, prof, think = 2, wears = null, seed = 1, stray = 0, ignore = false, one = false, max: lim }) {
  const mk = from => scene === 'castle' ? createWorld({ from, wears, room: from ? 'kammer' : null }) : createWorld({ night: NIGHT[scene], from, wears });
  const P = phone(mk(null)), h = human(P, PROFILE[prof], seed, stray); h.max = lim ?? (scene === 'castle' ? 480 : 240); h.careful = !ignore; let caught = 0;
  while (true) {
    try { play(P, h, { wears, night: scene === 'castle' ? null : scene, think, ignore }); } catch (e) {
      if (!(e instanceof End)) throw e;
      if (e.message === 'caught' && !one && caught < 12) { caught++; const s = snapshot(P.w); P.w = mk(s); P.input.reset(P.w); P.finger = null; h.fear = 0; continue; }
      return { ok: e.message === 'won' || e.message === 'worn', t: h.M.t, caught: caught + (e.message === 'caught'), ...h.M };
    }
  }
}
// ---------- single situations
const still = (P, s) => { for (let i = 0; i < s * 60; i++) P.tick(); };
/** A giant under the chandelier, as the lever leaves him. */
function giant() { const s = snapshot(createWorld({ room: 'sarg' })), w = createWorld({ from: s, room: 'kammer' }), P = phone(w); step(w, { x: 1.4, y: 2.8, tap: H.lamps[0].knob }); P.input.reset(w); still(P, 1.5); const pull = (tx, ty) => { P.down(200, 600); P.tick(); for (let i = 0; i < 90; i++) { const [x, y] = P.finger, c = P.w.lead >= 0 ? P.w.head : P.w.bat; P.to(x + Math.sign(tx - c.x) * min(6, abs(tx - c.x) * 30), y - Math.sign(ty - c.y) * min(6, abs(ty - c.y) * 30)); P.tick(); } P.up(); still(P, .6); }; pull(4.45, 1.5); still(P, 2); return { P, pull }; }
/** 40 px beyond the edge of the light (upwards, to the left, to the right) and let go: is he still there? */
function beyond(dir, seed) {
  const { P } = giant(), R = rng(seed); if (P.w.lead !== 2) return false; still(P, 1);
  P.down(200, 560); P.tick(); const c = () => P.w.head, move = (dx, dy, n) => { for (let i = 0; i < n && P.w.lead === 2; i++) { const [x, y] = P.finger; P.to(x + dx, y + dy); P.tick(); } };
  // drive to the edge: until the band begins to stretch (upwards) or the push is counted (sideways), then 40 px more
  for (let i = 0; i < 400 && !(dir[1] ? P.w.above > 0 : P.w.push); i++) { const [x, y] = P.finger; P.to(x + dir[0] * 4, y + dir[1] * 4); P.tick(); if (P.w.lead !== 2) return false; }
  move(dir[0] * 5, dir[1] * 5, 8); P.up(); still(P, 1); return P.w.lead === 2;
}
/** The thumb rests 0.12 s somewhere without a target: does the world stay as it was? */
function rest(seed) {
  const R = rng(seed); const { P } = giant(); still(P, 1); const q = structuredClone(P.w);
  let px, py; do { px = 30 + R.u() * 330; py = 200 + R.u() * 600; } while (P.input.target(px, py) || (() => { const h = P.toHouse(px, py); return abs(h.x - H.lamps[0].x) < 1 && abs(h.y - H.lamps[0].y) < 1; })());
  const i = { x: quant(P.w.want.x), y: quant(P.w.want.y) }; P.down(px, py); for (let k = 0; k < 7; k++) { P.tick(); step(q, i); } P.up(); for (let k = 0; k < 30; k++) { P.tick(); step(q, i); }
  const pick = w => JSON.stringify([w.lead, w.head, w.held, w.locks, w.lamps.map(l => l.on), Object.values(w.things).map(o => o.at)]); return pick(P.w) === pick(q);
}
/** From a head 1.2 m above the floor: how many strokes of 140 px until he is hidden? */
function hideStrokes(seed, prof) {
  const w = createWorld({ room: 'kammer' }), P = phone(w), h = human(P, PROFILE[prof], seed); h.careful = false; step(w, { x: 1.4, y: 2.8, tap: H.lamps[0].knob }); P.input.reset(w); h.wait(1.5); h.to(1.6, 1.2, { max: 6 }); if (w.lead < 0) return 9; let n = 0; while (w.lead >= 0 && n < 6) { h.stroke(0, -140); h.lift(); h.wait(.2); n++; } return n;
}

if (!isMainThread) { parentPort.on('message', ({ id, job }) => { parentPort.postMessage({ id, r: trial(job) }); }); }
else if (process.argv[1]?.endsWith('daumen.mjs')) {
  const N = +process.argv.slice(2).find(a => /^\d+$/.test(a)) || 40, verbose = process.argv.includes('-v'), t0 = performance.now(), jobs = [], rows = [];
  const row = (name, make, n = N) => { const l = []; for (let i = 0; i < n; i++) l.push(jobs.push(make(i)) - 1); const r = { name, l }; rows.push(r); return r; };
  const PR = Object.keys(PROFILE), seven = [];
  for (const scene of ['mond', 'stern', 'castle']) for (const wears of [null, 'hut', 'fliege']) for (const think of [2, 5]) for (const prof of PR) seven.push(Object.assign(row(`${scene} ${prof} ${think} s ${wears ? 'mit ' + wears : 'ohne alles'}`, i => ({ scene, prof, think, wears, seed: i + 1 })), { scene, think, wears }));
  const strays = PR.map(prof => row(`Schloss, ${prof}, 5 % Fehltipper`, i => ({ scene: 'castle', prof, think: 1, seed: 100 + i, stray: .05 }), 20));
  const blindS = row('Nacht stern, wer ihn nicht beachtet (mit Hut)', i => ({ scene: 'stern', prof: PR[i % 3], think: i % 2, wears: 'hut', seed: 200 + i, ignore: true, one: true }), 120), blindM = row('Nacht mond, dasselbe', i => ({ scene: 'mond', prof: PR[i % 3], think: i % 2, wears: 'hut', seed: 300 + i, ignore: true, one: true }), 120);
  const res = [], n = max(1, min(4, availableParallelism())); let next = 0, done = 0;
  await new Promise(ok => { const ws = []; const feed = wk => { if (next < jobs.length) { wk.postMessage({ id: next, job: jobs[next] }); next++; } }; for (let k = 0; k < n; k++) { const wk = new Worker(new URL(import.meta.url), { argv: [] }); ws.push(wk); wk.on('message', ({ id, r }) => { res[id] = r; if (++done === jobs.length) { ws.forEach(q => q.terminate()); ok(); } else feed(wk); }); wk.on('error', e => { console.error(e); process.exit(1); }); feed(wk); } });
  let bad = 0; const check = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + s); };
  const of = r => r.l.map(i => res[i]), q = (a, p) => a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)] : 0, all = res.filter(Boolean), minutes = all.reduce((a, r) => a + r.t, 0) / 60;
  const jump = max(...all.map(r => r.jump)), jumps = all.reduce((a, r) => a + r.jumps.length, 0);
  check(jump <= 25, `1 der Kopf springt ohne Tipper auf eine Lampe höchstens ${jump.toFixed(0)} px je Bild (${jumps}-mal über 25)`);
  check(all.every(r => !r.lost), `2 nichts Genommenes geht verloren (${all.reduce((a, r) => a + r.lost, 0)} Verluste in ${all.length} Spielen, davon ${3 * 20} mit Fehltippern)`);
  { let up = 0, side = 0; for (let i = 0; i < 20; i++) { up += beyond([0, -1], i + 1); side += beyond([i % 2 ? 1 : -1, 0], i + 1); } check(up === 20 && side === 20, `3 unterm Leuchter 40 px über den Lichtrand und losgelassen: Graf bleibt, oben ${up}/20, seitlich ${side}/20`); }
  { let ok = 0; for (let i = 0; i < 40; i++) ok += rest(i + 1); check(ok === 40, `4 Daumen 0,12 s woanders abgelegt: Welt unverändert in ${ok}/40`); }
  const whips = all.reduce((a, r) => a + r.whip, 0) / minutes, aimless = strays.flatMap(of), am = aimless.reduce((a, r) => a + r.t, 0) / 60, wa = aimless.reduce((a, r) => a + r.whip, 0) / am;
  check(wa <= 5, `5 Arm mehr als 0,6 m in 0,25 s: ${wa.toFixed(1)} je Minute mit Fehltippern (alle Spiele ${whips.toFixed(1)}, höchstens 5)`);
  const mm = q(all.flatMap(r => r.mism), .5); check(mm <= 30, `6 Finger gegen Bild je 0,5 s: Median ${mm.toFixed(0)} px, 90 % unter ${q(all.flatMap(r => r.mism), .9).toFixed(0)} (höchstens 30); nur Fenster mit bewegtem Finger: Median ${q(all.flatMap(r => r.moved), .5).toFixed(0)}`);
  for (const r of seven) { const l = of(r), ok = l.filter(x => x.ok), need = r.scene === 'castle' ? 37 : 39, med = q(ok.map(x => x.t), .5); check(ok.length >= need * N / 40 && (r.think > 2 || r.scene === 'castle' || med <= 90), `7 ${r.name.padEnd(36)} ${ok.length}/${N}, Zeit ${med.toFixed(0)}/${q(ok.map(x => x.t), .9).toFixed(0)} s, erwischt ${(l.reduce((a, x) => a + x.caught, 0) / N).toFixed(1)}, Striche ${q(l.map(x => x.strokes), .5)}`); }
  const fail = r => of(r).filter(x => !x.ok).length / r.l.length; check(fail(blindS) >= .8, `8 ${blindS.name}: scheitert in ${Math.round(100 * fail(blindS))} % (mindestens 80)`); console.log(`     ${blindM.name}: scheitert in ${Math.round(100 * fail(blindM))} %`);
  { const l = []; for (const prof of PR) for (let i = 0; i < 20; i++) l.push(hideStrokes(i + 1, prof)); check(l.every(k => k <= 2), `9 aus 1,2 m Höhe verstecken: höchstens ${max(...l)} Striche (${l.filter(k => k === 1).length} von ${l.length} mit einem)`); }
  if (verbose) for (const r of rows) console.log(r.name, of(r).filter(x => x.ok).length);
  console.log(`     ${Math.round((performance.now() - t0) / 1000)} s`); process.exit(bad ? 1 : 0);
}
