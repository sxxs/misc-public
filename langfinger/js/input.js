// Finger, mouse and keys become one thing: the wanted point on the wall (metres) and taps.
// Finger: relative, it never has to lie on the figure. Mouse: the head runs to the pointer. Keys: 2.5 m/s.
import { HOUSE } from './house.js';
const SLOP = 4, TAP_PX = 8, TAP_MS = 250, KEY = 2.5, MOVE = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };

/** @param on { ready(): plays right now?, soon(): the picture is still growing: fingers count from the first moment of play on, world(), view, first(): first gesture, kind('touch'|'mouse'), ping(px,py), pause() } */
export function createInput(on) {
  const want = { x: 0, y: 0 }, sent = { x: 0, y: 0 }, fingers = new Map(), keys = new Set(), mouse = { x: 0, y: 0, on: false, sx: 0, sy: 0 };
  let taps = [], quiet = 0, lastKnob = null, lastL = 0;
  const wake = () => { quiet = 0; }, house = (px, py) => { const p = on.view.toHouse(px, py); return Array.isArray(p) ? p : [p.x, p.y]; };

  /** Where does a tap at a pixel go? Knobs, lamps and the coffin attract it: a child's finger is wide. */
  function target(px, py, far = 34) {
    const w = on.world(), v = on.view; let best = null, d0 = far; const near = (x, y, to, r = 0) => { const [a, b] = v.toScreen(x, y), d = Math.hypot(a - px, b - py) - r; if (d < d0) { d0 = d; best = to; } };
    for (const l of HOUSE.lamps) if (l.knob) { near(l.knob.x, l.knob.y, l.knob); near(l.x, l.y, l.knob, 8); }
    const c = HOUSE.coffin; if (w.locks.schlossStern && w.locks.schlossMond) { const [a, b] = v.toScreen(c.x0, c.y1), [e, f] = v.toScreen(c.x1, c.y0); if (px > a - 12 && px < e + 12 && py > b - 12 && py < f + 12) best = { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }; }
    return best;
  }
  function tap(px, py) { const t = target(px, py), [x, y] = house(px, py); on.ping(px, py); taps.push(t || { x, y }); if (t) mouse.on = false; } // the pointer still lies on the knob: he must not run there when the light goes on
  const openHand = () => taps.push({ x: on.world().head.x, y: -5 });
  function nextKnob() { // L: the nearest cord; pressed again soon, the next one
    const b = on.world().bat, now = performance.now(), all = HOUSE.lamps.filter(l => l.knob).map(l => l.knob).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y));
    const k = now - lastL < 1500 && lastKnob ? all[(all.indexOf(lastKnob) + 1) % all.length] : all[0]; lastL = now; lastKnob = k; taps.push({ x: k.x, y: k.y });
  }
  const ui = e => e.target.closest?.('button,a,.over:not(.gone)');

  addEventListener('pointerdown', e => {
    on.first(); if (e.pointerType === 'mouse' && e.button) return; if (ui(e) || !on.ready() && !on.soon()) return; wake(); on.kind(e.pointerType === 'mouse' ? 'mouse' : 'touch');
    const drive = e.pointerType !== 'mouse' && ![...fingers.values()].some(f => f.drive);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, far: 0, drive, free: false, mouse: e.pointerType === 'mouse' });
  });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const d = Math.hypot(e.clientX - mouse.sx, e.clientY - mouse.sy); mouse.x = e.clientX; mouse.y = e.clientY; if (!on.ready()) { mouse.sx = mouse.x; mouse.sy = mouse.y; return; } if (!mouse.on && d > 6) { mouse.on = true; on.kind('mouse'); } if (mouse.on) { mouse.sx = mouse.x; mouse.sy = mouse.y; wake(); } }
    const f = fingers.get(e.pointerId); if (!f) return; f.far = Math.max(f.far, Math.hypot(e.clientX - f.x0, e.clientY - f.y0)); if (!on.ready()) { f.x = e.clientX; f.y = e.clientY; return; } if (f.mouse || !f.drive) return;
    if (!f.free) { if (f.far < SLOP) return; f.free = true; } // a trembling tap moves nobody; what was held back until here counts from here on, nothing is lost
    const k = 1 / on.view.scale; want.x += (e.clientX - f.x) * k; want.y -= (e.clientY - f.y) * k; f.x = e.clientX; f.y = e.clientY; wake();
  });
  /** A finger leaves. If it was the one that steers, one that is still down takes over. */
  function lift(e) {
    const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f?.drive) for (const o of fingers.values()) if (!o.mouse) { o.drive = o.free = true; o.far = 99; break; } return f;
  }
  addEventListener('pointerup', e => {
    const f = lift(e); if (!f || !on.ready() && !on.soon()) return; const age = e.timeStamp - f.t;
    if (f.mouse) { if (f.far < TAP_PX && age < 500) { mouse.sx = e.clientX; mouse.sy = e.clientY; tap(e.clientX, e.clientY); } }
    else if (f.far < TAP_PX && age < TAP_MS || f.far < 14 && age < 700 && target(f.x0, f.y0, 26)) tap(f.x0, f.y0); // small children press long: allowed where something can be tapped
    wake();
  });
  addEventListener('pointercancel', lift);
  document.addEventListener('mouseleave', () => { mouse.on = false; stop(); });
  addEventListener('contextmenu', e => { if (!ui(e)) e.preventDefault(); });

  const stop = () => { const w = on.world(); if (!w) return; const p = w.lead >= 0 ? w.head : w.bat; want.x = p.x; want.y = p.y; };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; on.first(); if (!on.ready() || document.activeElement?.closest?.('.over')) return;
    if (MOVE[e.code]) { e.preventDefault(); if (!keys.size) { mouse.on = false; mouse.sx = mouse.x; mouse.sy = mouse.y; stop(); } keys.add(e.code); wake(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { openHand(); wake(); } } else if ((e.key === 'l' || e.key === 'L') && !e.repeat) { nextKnob(); mouse.on = false; mouse.sx = mouse.x; mouse.sy = mouse.y; wake(); }
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); fingers.clear(); });

  return {
    want, get quiet() { return quiet; }, get busy() { return fingers.size > 0 || keys.size > 0; }, wake, target,
    /** Once per picture, before the steps. */
    frame(dt) {
      quiet += dt; const w = on.world();
      if (keys.size) { let x = 0, y = 0; for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; } const l = Math.hypot(x, y) || 1, p = w.lead >= 0 ? w.head : w.bat; const go = (a, v, b) => Math.max(b - .5, Math.min(b + .5, a + v / l * KEY * dt)); if (x) want.x = go(want.x, x, p.x); if (y) want.y = go(want.y, y, p.y); quiet = 0; }
      else if (mouse.on) { const [x, y] = house(mouse.x, mouse.y); want.x = x; want.y = y; }
    },
    /** Input of one step. */
    take(quant) { sent.x = quant(want.x); sent.y = quant(want.y); const t = taps.shift(); return { x: sent.x, y: sent.y, tap: t ? { x: quant(t.x), y: quant(t.y) } : null }; },
    /** The simulation knows the limits: take over what it made of the wish, so that the way back starts at once. */
    after(w) { if (Math.abs(w.want.x - sent.x) > 1e-6) want.x = w.want.x; if (Math.abs(w.want.y - sent.y) > 1e-6) want.y = w.want.y; },
    /** keep: the zoom into the house is over, fingers and taps from that time count */
    reset(w, keep) { want.x = w.want.x; want.y = w.want.y; if (!keep) { taps = []; fingers.clear(); } keys.clear(); mouse.on = false; mouse.sx = mouse.x; mouse.sy = mouse.y; quiet = 0; },
    drop(keep) { if (!keep) { taps = []; fingers.clear(); } keys.clear(); mouse.on = false; mouse.sx = mouse.x; mouse.sy = mouse.y; },
  };
}
