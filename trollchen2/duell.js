// Trollchen 2 - the duel: somebody runs, Horst sets the traps. Horst is a second person (taps into the picture) or the computer.
// Pure logic without DOM, so tools/verify-duell.js can play it.
(function (root) {
'use strict';
const S = typeof require === 'function' && typeof module !== 'undefined' ? require('./sim.js') : root.TSim;
const { TS, COLS, ROWS, PW, PH, HZ } = S;
// every arena can be finished without traps; platforms are [row, first column, last column], a floor reaches down to the edge of the picture
// The biscuits belong to Horst. They turn up one after the other, always far away; the door opens when all of them are gone.
const make = (name, floors, plats, s, d, keks) => {
  const m = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  for (const [r, a, b] of floors) for (let y = r; y < ROWS; y++) for (let c = a; c <= b; c++) m[y][c] = '#';
  for (const [r, a, b] of plats) for (let c = a; c <= b; c++) m[r][c] = '#';
  m[s[1]][s[0]] = 'S';
  return { name, map: m.map(r => r.join('')), bodies: ['k1', 'k2'].map(id => ({ id, k: 'block', skin: 'crusher', at: [0, 0, 1.4, 1.4], hide: 1 })).concat({ id: 'door', k: 'door', at: [d[0], d[1] - 1, 1, 2], lock: 1 }), rules: [], signs: [], keks };
};
const ARENEN = [
  make('Der lange Flur', [[19, 0, 17]], [[16, 6, 11]], [1, 18], [16, 18], [[14, 18], [2, 18], [9, 15], [16, 18], [1, 18]]),
  make('Zwei Stockwerke', [[20, 0, 17]], [[17, 14, 17], [14, 2, 12]], [1, 19], [3, 13], [[12, 19], [16, 16], [4, 13], [8, 19], [15, 16]]),
  make('Die Grube', [[17, 0, 4], [17, 13, 17]], [[18, 7, 10], [14, 6, 11]], [1, 16], [2, 16], [[8, 17], [15, 16], [9, 13], [2, 16], [16, 16]]),
  make('Aktenlager', [[21, 0, 17]], [[18, 4, 7], [15, 9, 12], [12, 14, 17]], [1, 20], [16, 20], [[10, 20], [16, 11], [5, 17], [15, 20], [11, 14]]),
  make('Hin und zurück', [[21, 0, 17]], [[18, 14, 17], [15, 3, 12], [12, 0, 1], [9, 3, 15]], [1, 20], [14, 8], [[15, 17], [2, 20], [5, 14], [16, 20], [4, 8]]),
  make('Kantine', [[19, 0, 7], [19, 11, 17]], [[16, 3, 6], [16, 12, 15], [13, 7, 11]], [1, 18], [2, 18], [[5, 15], [15, 18], [9, 12], [1, 18], [14, 15]]),
];
const WARN = 46, UP = 250, SHAKE = 60, GAP = 330, HANG = 56, LIE = 170;      // ticks: spike warning and life, floor warning and gap, block warning and rest
class Duell {
  constructor(sim, o = {}) { this.s = sim; this.max = 3; this.e = o.start == null ? 2 : o.start; this.fill = o.fill || 170; this.skill = o.skill || .6; this.got = (o.got || 0) - 1; this.keks = sim.level.keks; this.rnd = o.rnd || Math.random; this.jobs = []; this.next = 40; this.count = { spike: 0, hole: 0, block: 0 }; const f = (ch, i = sim.level.map.join('').indexOf(ch)) => [i % COLS, i / COLS | 0]; const q = sim.level.bodies.find(b => b.k === 'door').at; this.safe = [f('S'), [q[0], q[1] + 1]]; }
  // Horst stands next to the door and watches
  look() { const [c, r] = this.safe[1], s = this.s, x = (c > 8 ? c - 1 : c + 1) * TS; return this.h = Object.assign(this.h || { k: 'guard', w: 20, h: 26, shy: 1, st: 0, tm: 0, m: 0, dx: 1, skin: '' }, { x, y: (r + 1) * TS - 26, dir: s.x > x ? 1 : -1 }); }
  tick() {
    const s = this.s; this.e = Math.min(this.max, this.e + 1 / this.fill); if (!this.open && (!this.goal || s.tiles[this.goal[1] * COLS + this.goal[0]] !== 'K')) this.serve();
    for (let i = 0; i < this.jobs.length; i++) { const j = this.jobs[i]; if (s.t < j[0]) continue; if (j[1]() === false) j[0] = s.t + 8; else this.jobs.splice(i--, 1); }
  }
  // the next biscuit, or the door
  serve() { const s = this.s, g = this.goal = this.keks[++this.got]; if (g) { s.setTile(g[1] * COLS + g[0], 'K'); s.emit('serve', g[0], g[1]); } else { this.open = true; s.act([0, 'unlock', 'door']); } }
  at(t, f) { this.jobs.push([this.s.t + t, f]); }
  near(c, r) { return this.safe.some(q => Math.abs(q[0] - c) <= 1 && Math.abs(q[1] - r) <= 2); }
  body(c, r) { const s = this.s; return s.x < (c + 1) * TS && s.x + PW > c * TS && s.y < (r + 1) * TS && s.y + PH > r * TS; }
  // a tap at (x, y) in tiles: near the ceiling a block, on a floor a hole, in the air a spike on the floor below. Returns what happened, '' if nothing.
  tap(x, y) {
    const s = this.s, c = Math.floor(x); let r = Math.floor(y); if (s.dead || s.won || c < 0 || c >= COLS || r < 0 || r >= ROWS) return '';
    if (r < 3) return this.block(c); if (s.tile(c, r) === '#') { while (r > 0 && s.tile(c, r - 1) === '#') r--; return this.hole(c, r); }
    while (r < ROWS - 1 && s.tile(c, r + 1) !== '#') r++; return r < ROWS - 1 ? this.spike(c, r) : '';
  }
  pay(n) { if (this.e < n) return false; this.e -= n; return true; }
  spike(c, r) {
    const s = this.s, i = r * COLS + c; if (s.tiles[i] !== '.' || this.near(c, r) || this.body(c, r) || !this.pay(1)) return '';
    s.setTile(i, 'u'); s.emit('pop', c, r); this.count.spike++;
    this.at(WARN, () => { if (s.tiles[i] === 'u') s.setTile(i, '^'); }); this.at(WARN + UP, () => { if (s.tiles[i] === '^') { s.setTile(i, '.'); s.emit('tile', c, r, '^', '.'); } }); return 'spike';
  }
  hole(c, r) {
    const s = this.s, col = []; for (let y = r; y < ROWS && s.tile(c, y) === '#'; y++) col.push(y); if (this.near(c, r - 1) || !this.pay(1)) return '';
    this.count.hole++; const top = r * COLS + c, up = top - COLS; s.setTile(top, '~'); s.crumb.push([top, SHAKE]); s.emit('crumble', c, r);
    this.at(SHAKE + 1, () => { for (const y of col) s.setTile(y * COLS + c, '.'); if (s.tiles[up] === '^' || s.tiles[up] === 'u') s.setTile(up, '.'); s.emit('tile', c, r, '#', '.'); });
    this.at(SHAKE + GAP, () => { if (col.some(y => this.body(c, y))) return false; for (const y of col) s.setTile(y * COLS + c, '#'); s.emit('tile', c, r, '.', '#'); }); return 'hole';
  }
  block(c) {
    const s = this.s, b = s.bodies.find(q => q.skin === 'crusher' && q.gone); if (!b || this.safe.some(q => Math.abs(q[0] - c) <= 1) || !this.pay(2)) return '';
    this.count.block++; b.gone = false; b.m = 0; b.vy = 0; b.x = b.px = Math.max(0, Math.min(COLS * TS - b.w, (c + .5) * TS - b.w / 2)); b.y = b.py = 2; b.hang = 1; s.emit('press', b.id + s.t);
    this.at(HANG, () => { b.hang = 0; s.setMove(b, 'drop'); }); const gone = () => { if (b.m === 5) return false; if (b.gone) return; b.gone = true; s.emit('poof', b.x + b.w / 2, b.y + b.h / 2); }; this.at(HANG + LIE, gone); return 'block';
  }
  // Horst on his own: guesses where the runner will be when the trap is ready, guards the biscuit, and with practice sets two side by side
  ai() {
    const s = this.s, k = this.skill; if (s.t < this.next || s.dead || s.won) return ''; this.next = s.t + 24 + this.rnd() * 150 * (1.25 - k); if (this.e < 1 || this.rnd() > .4 + k * .6) return '';
    const g = this.goal || (this.open ? [this.safe[1][0] + (s.x > this.safe[1][0] * TS ? 2 : -2), this.safe[1][1]] : null), far = g ? Math.abs(g[0] - s.x / TS) + Math.abs(g[1] - s.y / TS) : 99, err = (1 - k) * 3, dir = Math.sign(s.vx) || (g ? Math.sign(g[0] * TS - s.x) : 1) || 1;
    let x = (s.x + PW / 2 + s.vx * (WARN + 10) / HZ) / TS + (this.rnd() - .5) * err, r = Math.floor((s.y + PH / 2) / TS); if (g && far < 7 && far > 2 && this.rnd() < k * .7) { x = g[0] + .5 - (this.rnd() < .5 ? dir : 0); r = g[1]; }
    const c = Math.floor(x), w = this.rnd(); let q = r; while (q < ROWS - 1 && s.tile(c, q) !== '#') q++;
    if (this.e >= 2 && w < .2) return this.tap(c, 0); const what = w < .42 ? this.tap(c, q) : this.tap(c, Math.max(3, r)); if (what && this.e >= 1 && this.rnd() < k - .35) this.tap(c + dir, what === 'hole' ? q : Math.max(3, r)); return what;
  }
}
const api = { ARENEN, Duell };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TDuell = api;
})(typeof self !== 'undefined' ? self : this);
