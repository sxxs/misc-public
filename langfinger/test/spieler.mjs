// A player for the tests: reacts late, aims badly, plays by what can be seen. Used by solve.mjs and blind.mjs.
import { step, quant } from '../js/sim.js';
import { HOUSE as H } from '../js/house.js';
/** opt: react (s), err (m), slow (m/s of the finger), careful (looks out for the caretaker), tidy (switches the chamber lamp off), seed */
export function play(w, opt = {}) {
  const { react = 0, err = 0, slow = 99, careful = true, seed = 1, max = 600, until = w => w.over, order = ['stern', 'mond'], log = null, start = 0 } = opt;
  let r = seed * 7919 % 2147483647 || 1; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647, off = () => err * (rnd() + rnd() - 1);
  const rec = { from: opt.from ?? null, room: null, n: 0, in: [], tap: [] }, st = { hide: 0, work: 0, wait: 0, trips: 0, hides: 0 }; let last = '', mode = 'work', wasUp = false, fear = 0; const f = { x: w.want.x, y: w.want.y };
  const end = () => w.over || until(w) || w.t > max * 60;
  function tick(tap) {
    const i = { x: quant(f.x), y: quant(f.y) }, k = i.x + ' ' + i.y; if (k !== last) { rec.in.push([rec.n, i.x, i.y]); last = k; } if (tap) rec.tap.push([rec.n, tap.x, tap.y]);
    const was = w.want.x + w.want.y; step(w, { ...i, tap: tap || null }); rec.n++; if (Math.abs(w.want.x - i.x) + Math.abs(w.want.y - i.y) > .02) { f.x = w.want.x; f.y = w.want.y; }
    st[mode] += 1 / 60; const up = w.man.mode !== 'sit' && !w.man.quiet; if (up && !wasUp) st.trips++; wasUp = up; if (log) for (const e of w.events) if (!['step', 'cloud'].includes(e.e)) log(`${(w.t / 60).toFixed(1)} ${e.e} ${e.id || e.lamp || e.why || ''} ${e.on ?? ''} | man ${w.man.mode} ${w.man.x.toFixed(1)} ${w.man.y.toFixed(1)} | bat ${w.bat.x.toFixed(1)} ${w.bat.y.toFixed(1)} head ${w.lead} ${w.head.x.toFixed(1)} ${w.head.y.toFixed(1)} ${w.held || ''}`);
    fear = danger(w) ? fear + 1 / 60 : 0; if (end()) throw 'end'; if (careful && mode === 'work' && fear > react) throw 'flee';
  }
  const pause = s => { for (let i = 0; i < s * 60; i++) tick(); }, think = () => pause(react * (.6 + .8 * rnd()));
  const till = (c, s) => { for (let i = 0; i < s * 60 && !c(w); i++) tick(); think(); return c(w); };
  function go(x, y, c = null, s = 2.5) { x += off(); y += off(); for (let i = 0; i < s * 60; i++) { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy), v = slow / 60, k = d <= v ? 1 : v / d; f.x += dx * k; f.y += dy * k; tick(); if (c ? c(w) : k === 1 && (w.lead < 0 ? Math.hypot(w.bat.vx, w.bat.vy) < .1 : Math.hypot(w.head.x - w.want.x, w.head.y - w.want.y) < .08)) break; } think(); return c ? c(w) : true; }
  const tapAt = (x, y) => { tick({ x: quant(x + off()), y: quant(y + off()) }); think(); }, open = () => { tick({ x: 0, y: -5 }); think(); };
  const lamp = (i, on) => { for (let k = 0; k < 4 && w.lamps[i].on !== on; k++) { tapAt(H.lamps[i].knob.x, H.lamps[i].knob.y); till(w => w.bat.mode === 'fly' || w.bat.mode === 'hang', 3); } };
  const away = () => { const m = w.man; return m.mode === 'sit' || m.quiet; };
  function hide() { st.hides++; if (log) log((w.t / 60).toFixed(1) + ' HIDE ' + JSON.stringify([w.man.sees, w.man.mode, w.man.x, w.man.dir, w.head.x, w.lead])); mode = 'hide'; const y = w.bat.y > 3.1 || (w.bat.x > 4 && w.bat.x < 8) ? 6.05 : 2.85; for (let i = 0; i < 240 && w.bat.mode !== 'hang'; i++) { f.y = Math.min(f.y + Math.min(slow, 6) / 60, w.lead >= 0 ? f.y + 1 : y); if (w.lead < 0 && w.bat.x > 4 && w.bat.x < 8) f.y = Math.min(y, f.y); tick(); } till(w => !danger(w) && away(), 30); mode = 'work'; }
  const got = id => w.things[id].at[0] === 'H' || w.things[id].at === 'lock', grab = id => { const o = w.things[id]; return o.at === 'floor' ? [o.x > w.head.x ? o.x - .3 : o.x + .3, o.y + .85 - .3 + .3] : [o.x, o.y]; };
  function lever() {
    if (w.locks.kasten && w.lamps[2].on) return; lamp(0, true);
    if (!w.locks.kasten && w.held !== 'hebel') { const o = w.things.hebel; if (o.at === 'place') go(1.5, 1.9, w => w.held === 'hebel'); else if (o.at === 'floor') go(o.x + (o.x > 3 ? -.3 : .3), 1.1, w => w.held === 'hebel'); else { pause(1); return; } if (w.held !== 'hebel') return; }
    go(4.45, 1.5, w => w.lamps[2].on, 4);
  }
  function kitchen(id = 'stern') {
    const o = w.things[id]; if (['fall', 'caretaker'].includes(o.at)) return pause(1);
    if (away() && o.at !== 'floor' && !opt.blind) { if (!w.lamps[3].on) { lamp(0, false); if (w.clock - w.lamps[0].last > 5) { lamp(0, true); lamp(0, false); } lamp(0, true); go(2, 2.9); } mode = 'hide'; if (w.bat.x < 4) go(5, w.bat.y > 3.1 ? 5.2 : 2.6); const gone = w => (w.man.y > 1 || w.man.y === 0 && w.man.dir < 0 && w.man.x < 5.2 + 1.2 * react) && w.man.mode !== 'sit'; if (!gone(w)) { go(6.4, 5.9); mode = 'wait'; till(gone, 32); } mode = 'work'; if (away()) return; }
    if (w.bat.x < 8) go(7.3, 1.6); if (o.at === 'floor') go(o.x + .2, 1.1, w => w.held === id); else go(o.x - .9, 1.9, w => w.held && w.held !== 'cart', 3.5); if (!w.held || w.held === 'cart') return; go(7.7, 1.5); open();
  }
  function library() {
    if (w.things.mond.at === 'board') return kitchen('mond'); lamp(3, true); if (w.things.mond.at === 'place' && w.cart.x < .95 && !opt.cloud) { go(1.5, 4.4, w => w.held === 'cart'); if (w.held !== 'cart') return; go(3.1, 4.4, w => w.cart.x > 1.15, 4); if (w.held === 'cart') open(); }
    if (opt.cloud) { mode = 'wait'; go(3, 4.9); till(w => w.moon < .2, 25); mode = 'work'; }
    go(3.1, 4.9, w => w.held === 'mond'); if (w.held !== 'mond') return; go(4.1, 4.7); open(); if (got('mond') && !opt.leaveOn) lamp(3, false);
  }
  function finish() {
    if (w.locks.schlossStern && w.locks.schlossMond) { tapAt(9.7, 4); till(w => w.over, 4); return; }
    if (!w.lamps[2].on) { lever(); lamp(0, false); }
    for (const id of order) { const l = id === 'stern' ? 'schlossStern' : 'schlossMond'; if (w.locks[l]) continue; const o = w.things[id]; if (!w.held) { if (o.at[0] !== 'H') return; go(o.x + (o.x < 6 ? .7 : -.7), o.y < 3 ? 2.2 : 4.4); open(); till(w => w.held, 1); if (!w.held || w.held === 'cart') return; } const k = w.held === 'stern' ? 'schlossStern' : 'schlossMond'; go(7.5, 4.6, w => w.locks[k], 4); if (!w.locks[k]) return; }
  }
  try { if (start) pause(start); while (!end()) { try { const t = w.t; if (careful && danger(w)) throw 'flee'; if (w.t > 60 * max) throw 'end'; if (w.held && w.held !== 'cart' && w.held !== 'hebel' && w.lead === 1) { go(7.7, 1.5); open(); } else if (!w.locks.kasten) lever(); else if (opt.upFirst && w.things.mond.at === 'place' && w.lead !== 2) library(); else if (!got('stern') && !w.locks.schlossStern && w.lead !== 2) kitchen(); else if (!got('mond') && w.lead !== 2) library(); else finish(); if (w.t === t) pause(.3); } catch (e) { if (e !== 'flee') throw e; hide(); } } } catch (e) { if (e !== 'end') throw e; }
  return { w, st, rec };
}
/** What a watchful player calls danger: the caretaker is up, comes this way or stares. */
export function danger(w) {
  const m = w.man, b = w.bat; if (m.quiet) return false; if (m.sees || m.mode === 'stare') return true; if (m.mode === 'sit') return false;
  const x = w.lead >= 0 ? w.head.x : b.x, same = (b.y > 3.1) === (m.y > 1.6) || (b.x > 4 && b.x < 8) || (m.x > 4 && m.x < 8 && Math.abs(b.x - 6) < 4.5 && (m.y > 1.6) === (b.y > 3.1));
  return same && w.lead >= 0 && ((x - m.x) * m.dir > 0 || (b.x - m.x) * m.dir > 0) && Math.min(Math.abs(x - m.x), Math.abs(b.x - m.x)) < 4.8;
}
