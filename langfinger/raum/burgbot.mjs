// An ordinary person as a program, for burgtest.mjs and burgplay.mjs.
import * as S from './burg.js';
const { hypot } = Math;
/** Sees only what is dark now, needs time to decide, sometimes swipes wrong. Hides when he is in the room or about to come in. */
export function human({ react = .8, slip = .1, loot = true, mind = true } = {}) {
  let wait = 1, held = 0; const dist = (w, a, b) => { const q = [[a]], v = new Set([a]); while (q.length) { const p = q.shift(); if (p.at(-1) === b) return p; for (const n in S.near(w, p.at(-1))) if (!v.has(n)) { v.add(n); q.push([...p, n]); } } return null; };
  return w => { const b = w.bat, g = w.ghost; if ((wait -= S.DT) > 0 || b.k < 1 || g.mode === 'catch') return {}; const N = S.near(w), ids = Object.keys(N), go = id => { if (!id || id === b.at) return {}; if (mind && N[id] && N[id][0] !== b.room && N[id][0] === g.room && !(g.room === b.room) && (held += .3) < 9) { wait = .3; return {}; } held = 0; wait = react; return { go: S.rnd(w) < slip ? ids[S.rnd(w) * ids.length | 0] : id }; };
    const r = S.ROOMS[b.room], close = g.room === b.room || g.path.length && g.x > r.x0 - .7 && g.x < r.x1 + .7 && Math.abs(g.y - (b.room === 'halle' ? g.y : r.y0)) < 2, lit = S.lit(w);
    if (mind && close && lit) { if (w.wound && w.act) return { stop: true }; const dark = ids.filter(id => !S.lit(w, { x: N[id][1], y: N[id][2] }, N[id][0]) || N[id][0] !== g.room && N[id][0] !== b.room).sort((p, q) => hypot(N[p][1] - b.x, N[p][2] - b.y) - hypot(N[q][1] - b.x, N[q][2] - b.y)); return go(dark[0]); }
    if (mind && close && !(b.room === 'turm' && w.got.crown)) { wait = .3; return {}; } if (w.act) return {};
    const jobs = [...(loot ? [['hut', 'khook', 'kammer'], ['monokel', 'hpic', 'halle'], ['uhr', 'swatch', 'schlaf']] : []), ['push', 'bright', 'buecher'], ['key', 'bkey', 'buecher'], ['open', 'hc', 'halle'], ['crank', 'ccrank', null], ['crown', 'tcrown', null], ['exit', 'k0', null]], j = jobs.find(([n]) => !w.got[n] && !w.did[n] && !(n === 'hut' && w.torn));
    if (b.at === 'cfire' && !w.friend) { wait = react; return { tap: true }; } if (j[2] && !w.on[j[2]]) { const cord = { kammer: 'kcord', halle: 'hcord', buecher: 'bcord', schlaf: 'scord' }[j[2]]; if (b.at === cord) { wait = react; return { tap: true }; } const p = dist(w, b.at, cord); return go(p?.[1]); }
    if (b.at === j[1]) { if (!lit && j[0] !== 'exit') { wait = .3; return {}; } wait = react; return { tap: true }; } return go(dist(w, b.at, j[1])?.[1]); }; }
