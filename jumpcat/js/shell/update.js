// Service worker and new versions. A home-screen app is resumed, not restarted, so it has to ask.
const EVERY = 5 * 60e3;
let fresh = false;

// calm(): true when a reload disturbs nobody (title without an open sheet)
export async function startUpdates(calm) {
  if (!('serviceWorker' in navigator)) return;
  const known = !!navigator.serviceWorker.controller;   // the very first install is no update
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (known) { fresh = true; reloadIfFresh(calm); } });
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    let asked = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || Date.now() - asked < EVERY) return;
      asked = Date.now();
      reg.update().catch(() => {});
    });
  } catch { /* the game works without it */ }
}

// Also to be called whenever the title is shown.
export function reloadIfFresh(calm) {
  if (!fresh || !calm()) return;
  fresh = false;
  location.reload();
}
