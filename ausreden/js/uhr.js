// Game clock that stands still while the pause menu is open. All waiting goes through it.
let summe = 0, seit = 0;
export const pausiert = () => seit > 0;
export const jetzt = () => (seit || performance.now()) - summe;
export function pause(an) { if (an && !seit) seit = performance.now(); else if (!an && seit) { summe += performance.now() - seit; seit = 0; } }
/* resolves after ms of game time, returns a cancel function through `halt` */
export function nach(ms, f) { const z = jetzt() + ms; let id, ab = false; const t = () => { if (ab) return; const r = z - jetzt(); if (r <= 1 && !seit) f(); else id = setTimeout(t, seit ? 100 : Math.max(4, r)); }; id = setTimeout(t, ms); return () => { ab = true; clearTimeout(id); }; }
export const warte = s => new Promise(r => nach(s * 1000, r));
