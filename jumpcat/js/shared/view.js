import { VIEW } from './const.js';
import { lerp } from './balance.js';
// Pure layout maths, used by shell (WP4), renderer and gallery (WP2).
// css = { w, h, dpr, safe: { t, r, b, l } } in CSS px.
export function computeView(css, minW = VIEW.minW) {
  let scale = Math.min(css.w / minW, css.h / VIEW.minH);      // CSS px per world unit
  const stageW = Math.min(css.w, VIEW.maxW * scale);          // wider windows get theatre wings left and right
  return {
    css, scale,
    dpr: Math.min(css.dpr || 1, 2),
    w: stageW / scale, h: css.h / scale,                      // visible world size in u
    left: (css.w - stageW) / 2,                               // CSS px of the left wing
    ground: css.h / scale * (css.h > css.w ? 0.62 : 0.68),    // u from the top edge to y = 0 when cam.y = 0
  };
}
export const makeCam = () => ({ x: 0, y: 0, px: 0, py: 0, anchor: VIEW.anchor, minW: VIEW.minW, shake: 0 });
// Call once per simulation step, after step(world, input).
export function updateCam(cam, world, dt) {
  const c = world.cat, saugi = world.boss && world.boss.id === 'saugi' && world.boss.state !== 'done';
  const baum = world.boss && world.boss.id === 'baum';
  const k = 1 - Math.exp(-dt * 2.5);
  cam.px = cam.x; cam.py = cam.y;
  cam.anchor += ((saugi ? VIEW.saugiAnchor : VIEW.anchor) - cam.anchor) * k;
  cam.minW += ((saugi ? VIEW.saugiW : VIEW.minW) - cam.minW) * k;
  cam.x = c.x;                                                // cat stays at anchor * view.w
  // on the way up and above the clouds the camera keeps her where she always is
  const high = world.sky ? Math.max(0, Math.min(1, (-c.groundY - 60) / 240)) : 0;
  const sail = c.carry && c.carry.sail;
  const ty = sail ? c.y * (0.6 + 0.4 * Math.max(0, Math.min(1, (-c.y - 60) / 240)))
    : c.groundY * (baum ? 1 : 0.6 + 0.4 * high) + Math.min(0, c.y - c.groundY + 170) * 0.8
      + (high > 0 ? Math.max(0, c.y - c.groundY - 30) * high : 0);   // up there it follows her down, too
  cam.y += (ty - cam.y) * (1 - Math.exp(-dt * (sail ? 8 : 5)));
  cam.shake = Math.max(0, cam.shake - dt * 2.5);
}
// World -> CSS px. a = interpolation 0..1 between the previous and the current step.
export function toScreen(view, cam, x, y, a = 1) {
  return {
    x: view.left + (x - lerp(cam.px, cam.x, a) + cam.anchor * view.w) * view.scale,
    y: (y - lerp(cam.py, cam.y, a) + view.ground) * view.scale,
  };
}
