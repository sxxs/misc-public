// Where the picture looks. Pure: view.js draws with it, test/daumen.mjs plays a phone with it.
// cam: { x (metres in the middle of the screen), k (pixels per metre) }, W: width of the screen, base: the scale at rest.
const { min, max, exp } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, rate, dt) => dt === Infinity ? b : b + (a - b) * exp(-rate * dt);
/** Under the chandelier the picture stands still: the giant, both locks and the coffin. */
export const GIANT = { width: 7.3, x: 7.6 };
/** The whole house fits: nothing ever moves. Otherwise the middle stays on the house. */
export const settle = (cam, W) => { const half = W / 2 / cam.k; cam.x = 12.6 * cam.k <= W + 1 ? 6 : clamp(cam.x, half - .3, 12.3 - half); };
export function camera(cam, w, dt, W, base, finger) {
  const lead = w.lead >= 0, b = w.bat, x = lead ? w.head.x : b.x;
  if (lead && w.lamps[w.lead].id === 'leuchter') { // it moves on only when he would leave it, to the moon key in the library
    cam.k = ease(cam.k, min(base, W / GIANT.width), 2.5, dt); const half = W / 2 / cam.k; cam.x = ease(cam.x, clamp(GIANT.x, x + .5 - half, x - .5 + half), 3, dt); return settle(cam, W);
  }
  const pad = lead ? min(.5, .3 * w.h) : .5, lo = min(x - pad, b.x - .5), hi = max(x + pad, b.x + .5);
  const want = finger && dt !== Infinity ? cam.k : base; // no zoom while a finger is down
  cam.k = ease(cam.k, max(base * .56, min(want, max(base * .56, W / (hi - lo)))), 2.6, dt);
  const half = W / 2 / cam.k, dead = half * .6; let to = cam.x;
  if (dt === Infinity) to = x; else if (x > cam.x + dead) to = x - dead; else if (x < cam.x - dead) to = x + dead;
  to = hi - lo > 2 * half ? clamp(x, hi - half, lo + half) : clamp(to, hi - half, lo + half); cam.x = ease(cam.x, clamp(to, half - .3, max(half - .3, 12.3 - half)), 5, dt); settle(cam, W);
}
