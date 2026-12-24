// Trollturm: stacks three hand-made floors (8 rows each) into one stage. Date seed = same tower for everyone.
// Every floor only touches its own 8 rows, so floors can be combined freely (tools/verify-tower.js checks that).
(function (root) {
'use strict';
const E = '..................', F = '##################';
// a: air rows above the walking row (bottom-up order not needed, only listed ones), w: walking row 5, f: floor row 6, b: row 7
const C = (w, o = {}) => ({ map: [o[0] || E, o[1] || E, o[2] || E, o[3] || E, o[4] || E, w, o.f || F, o.b || F], bodies: o.bodies || [], rules: o.rules || [], hard: o.hard || 0 });
const CHUNKS = [
  C('......^...........', { rules: [{ on: ['zone', 8, 0, 3, 6], do: [[0, 'set', [11, 5, 2, 1], '^']] }] }),
  C('..................', { f: '#####^^^###^^^####' }),
  C('..................', { f: '####~~~~~~~~~~####', b: '####^^^^^^^^^^####' }),
  C('..................', { bodies: [{ id: 'k', k: 'block', at: [7, 0, 3, 2], skin: 'crusher' }], rules: [{ on: ['zone', 5, 2, 7, 4], do: [[0.05, 'drop', 'k']] }] }),
  C('..................', { bodies: [{ id: 's', k: 'saw', at: [5, 5], mv: { to: [12, 5], sp: 4 } }] }),
  C('..................', { bodies: [{ id: 'g', k: 'guard', at: [11, 5], mv: { m: 'guard', to: [14, 5], sp: 2.5 } }] , hard: 1 }),
  C('.......^^^^.......', { 3: '.....#............', 4: '.....#............', f: '####T#############', 2: '..................', hard: 1 }),
  C('..................', { f: '######xx##########', b: '######^^##########', rules: [{ on: ['zone', 6, 5, 2, 2], do: [[0, 'say', 'Pappboden.']] }] }),
  C('........^...^.....', { f: '#####((((((((((###', hard: 1 }),
  C('.....www..^.www...'),
  C('..................', { b: '#####^^^^^^^^#####', rules: [{ on: ['zone', 6, 0, 3, 6], do: [[0.45, 'set', [5, 6, 3, 1], '.'], [0.75, 'set', [8, 6, 3, 1], '.'], [1.05, 'set', [11, 6, 2, 1], '.'], [0, 'shake', 4]] }] }),
  C('..................', { f: '#####^^^^^^^^#####', bodies: [{ id: 'p', k: 'block', at: [5, 6, 2, 1], skin: 'lift', mv: { to: [11, 6], sp: 2.5 } }], hard: 1 }),
  C('..................', { bodies: [{ id: 's', k: 'saw', at: [6, 5], shy: 1, mv: { to: [13, 5], sp: 6 } }] }),
  C('.......o..........', { 4: '.......o..........', 3: '..................' }),
  C('.....^............', { bodies: [{ id: 'g', k: 'guard', at: [10, 5], nap: 1, mv: { m: 'guard', to: [12, 5], sp: 2 } }], rules: [{ on: ['zone', 6, 0, 12, 5], do: [[0, 'wake', 'g']] }], hard: 1 }),
  C('......^.....^.....', { rules: [{ on: ['zone', 7, 0, 2, 6], do: [[0, 'set', [9, 5], '^']] }], hard: 1 }),
  C('..................', { bodies: [{ id: 'a', k: 'block', at: [6, 0, 2, 2], skin: 'crusher' }, { id: 'b', k: 'block', at: [10, 0, 2, 2], skin: 'crusher' }], rules: [{ on: ['zone', 5, 2, 3, 4], do: [[0.05, 'drop', 'a']] }, { on: ['zone', 9, 2, 3, 4], do: [[0.25, 'drop', 'b']] }] }),
  C('..................', { f: '#####^^^^^^^^#####', 3: '......xx..........', 4: '.......ooo........', hard: 1, rules: [{ on: ['zone', 7, 1, 3, 3, 1], do: [[0, 'say', 'Luft mit Tragkraft.']] }] }),
];
const flip = { '(': ')', ')': '(' };
const mirrorRow = r => r.split('').reverse().map(c => flip[c] || c).join('');
const mx = (c, w = 1) => 18 - c - w;
function place(chunk, floor, mirror, n) {
  const y = floor * 8, id = x => x + n, box = b => [mirror ? mx(b[0], b[2] || 1) : b[0], b[1] + y, b[2] || 1, b[3] || 1];
  const width = {}; chunk.bodies.forEach(b => { width[b.id] = b.at[2] || 1; });
  return {
    map: chunk.map.map(r => mirror ? mirrorRow(r) : r),
    bodies: chunk.bodies.map(b => ({ ...b, id: id(b.id), at: box(b.at), ...(b.mv ? { mv: { ...b.mv, to: [mirror ? mx(b.mv.to[0], b.at[2] || 1) : b.mv.to[0], b.mv.to[1] + y] } } : {}) })),
    rules: chunk.rules.map(r => ({ ...r, on: r.on[0] === 'zone' ? ['zone', ...box(r.on.slice(1, 5)), ...r.on.slice(5)] : r.on,
      do: r.do.map(a => a[1] === 'set' ? [a[0], 'set', box(a[2]), a[3]] : ['drop', 'wake'].includes(a[1]) ? [a[0], a[1], id(a[2])] : a) })),
  };
}
const put = (row, c, s) => row.slice(0, c) + s + row.slice(c + s.length);
function assemble(ids) {
  const map = [], bodies = [], rules = [];
  ids.forEach((k, i) => {
    const m = i % 2 === 1, p = place(CHUNKS[k], i, m, i);
    if (i < 2) for (const r of [6, 7]) p.map[r] = put(p.map[r], m ? 0 : 16, '..');      // way down
    if (i === 0) p.map[5] = put(p.map[5], 1, 'S');
    if (i === 2) p.map[5] = put(p.map[5], 16, 'D');
    if (i === 1) p.map[2] = put(p.map[2], 9, 'K');
    map.push(...p.map); bodies.push(...p.bodies); rules.push(...p.rules);
  });
  return { name: 'Turm', map, bodies, rules, tower: ids };
}
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tower(seed, height = 9) {                // height: how far up the endless tower; low = only easy floors
  const r = rng(seed * 7919 + height * 104729 + 13), pool = CHUNKS.map((_, i) => i).filter(i => !CHUNKS[i].hard || height >= 2), ids = [];
  while (ids.length < 3) { const k = pool[Math.floor(r() * pool.length)]; if (!ids.includes(k)) ids.push(k); }
  return assemble(ids);
}
const daySeed = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const api = { CHUNKS, assemble, tower, daySeed };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TTower = api;
})(typeof self !== 'undefined' ? self : this);
