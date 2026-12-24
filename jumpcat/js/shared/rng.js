// Deterministic random numbers. Never use Math.random in js/sim.
export function hash(...parts) {            // any strings/numbers -> uint32
  let h = 2166136261;
  for (const ch of parts.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function makeRng(seed) {             // mulberry32; state is plain, so worlds stay cloneable
  const r = { s: seed >>> 0 };
  return r;
}
export function rnd(r) {
  r.s = (r.s + 0x6D2B79F5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (r, a, b) => a + (b - a) * rnd(r);
export const int = (r, a, b) => a + Math.floor(rnd(r) * (b - a + 1));   // inclusive
export const pick = (r, arr) => arr[Math.floor(rnd(r) * arr.length)];
export function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
