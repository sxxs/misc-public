// One button: pointer, Space, ArrowUp, W, Enter. take() is read once per simulation step.
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter']);

export function createInput(area, { onKey, onBlur, onPress }) {
  const held = new Set();
  let pressed = 0;
  const press = (id) => { if (held.has(id)) return; held.add(id); pressed++; onPress?.(); };
  const release = (id) => held.delete(id);

  area.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    area.setPointerCapture?.(e.pointerId);
    press('p' + e.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    area.addEventListener(type, (e) => release('p' + e.pointerId));
  }
  for (const type of ['touchstart', 'touchmove', 'touchend']) {
    area.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('dblclick', (e) => e.preventDefault());
  window.addEventListener('gesturestart', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (onKey?.(e)) { e.preventDefault(); return; }
    if (JUMP_KEYS.has(e.code)) {
      // Focused buttons keep their own Space/Enter behaviour.
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (!e.repeat) press(e.code);
    }
  });
  window.addEventListener('keyup', (e) => release(e.code));

  const drop = () => { held.clear(); pressed = 0; onBlur?.(); };
  window.addEventListener('blur', drop);
  window.addEventListener('pagehide', drop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  return {
    take() { const r = { down: held.size > 0, pressed }; pressed = 0; return r; },
    clear() { held.clear(); pressed = 0; },
  };
}
