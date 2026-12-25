// Trollchen 2 - deterministic simulation. No DOM, no clock, no randomness:
// the same inputs always give the same run. Used by the game, the ghost,
// the editor's solver and tools/verify.js.
(function (root) {
'use strict';
const TS = 20, COLS = 18, ROWS = 24, W = COLS * TS, H = ROWS * TS, HZ = 120, DT = 1 / HZ;
const PW = 14, PH = 18;
const PHYS = { run: 150, accG: 1500, accA: 1150, fric: 1900, fricA: 500, jump: 372, grav: 900, cut: 2.1, vmax: 620, spring: 560, belt: 70 };
const COYOTE = 11, BUFFER = 15, CRUMBLE = 66, WARN = 26;
const L = 1, R = 2, J = 4;

// Tile characters. 'u' (rising spike) exists only at runtime.
const SOLID = { '#': 1, '~': 1, 'o': 1, 'T': 1, '(': 1, ')': 1, P: 1 };
const isSolid = c => SOLID[c] === 1;

function parse(level) {
  const tiles = [], bodies = [];
  let spawn = [1, 1], cookie = -1;
  const ownDoor = (level.bodies || []).some(b => b.id === 'door');   // a door in 'bodies' (locked, hidden) replaces the map's D
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    let ch = (level.map[r] || '')[c] || '.';
    if (ch === 'S') { spawn = [c, r]; ch = '.'; }
    else if (ch === 'D') { if (!ownDoor) bodies.push({ id: 'door', k: 'door', at: [c, r, 1, 1] }); ch = '.'; }
    else if (ch === 'F') { bodies.push({ id: 'fake' + (bodies.length), k: 'fake', at: [c, r, 1, 1] }); ch = '.'; }
    else if (ch === 'K') cookie = r * COLS + c;
    tiles.push(ch);
  }
  return { tiles, spawn, cookie, bodies: bodies.concat(level.bodies || []) };
}

const NOEV = [];
function copyBody(b) {
  return { id: b.id, k: b.k, x: b.x, y: b.y, w: b.w, h: b.h, m: b.m, ax: b.ax, ay: b.ay, bx: b.bx, by: b.by, sp: b.sp, vy: b.vy, dx: b.dx, dy: b.dy,
    gone: b.gone, shy: b.shy, lock: b.lock, skin: b.skin, txt: b.txt, st: b.st, tm: b.tm, dir: b.dir, met: b.met };
}

class Sim {
  constructor(level, opt = {}, from) {
    if (from) { this.copy(from); return; }
    const P = parse(level);
    this.level = level; this.loud = opt.loud !== false;
    this.ph = opt.phys || PHYS; this.pad = opt.pad || 0;
    this.tiles = P.tiles; this.own = true;
    this.x = P.spawn[0] * TS + 3; this.y = P.spawn[1] * TS + 2;
    this.vx = 0; this.vy = level.under ? 380 : 0; this.face = 1;       // whoever arrives below is still falling
    this.g = level.grav === -1 ? -1 : 1; this.ctl = 1;
    this.ground = false; this.coy = 0; this.buf = 0; this.held = false; this.rising = false; this.ride = -1;
    this.t = 0; this.jumps = 0; this.idle = 0;
    this.gm = level.gm || 1; this.wrap = !!level.wrap; this.bc = -1; this.br = -1; this.frz = false;
    this.cookie = false; this.dead = false; this.won = false; this.cause = '';
    this.bodies = P.bodies.map(b => {
      const o = { id: b.id, k: b.k, x: b.at[0] * TS, y: b.at[1] * TS, w: (b.at[2] || 1) * TS, h: (b.at[3] || 1) * TS,
        m: 0, ax: 0, ay: 0, bx: 0, by: 0, sp: 0, vy: 0, dx: 0, dy: 0, gone: !!b.hide, shy: !!b.shy, lock: !!b.lock, skin: b.skin || '', txt: b.txt || '', st: b.nap ? 3 : 0, tm: b.nap ? 1e9 : 0, dir: 1 };
      if (b.k === 'guard') o.dir = b.mv && b.mv.to[0] < b.at[0] ? -1 : 1;
      if (b.mv) this.setMove(o, b.mv.m || 'patrol', b.mv.to, b.mv.sp, b.mv.fr);
      return o;
    });
    this.rules = (level.rules || []).map(() => 0);   // 0 armed, 1 fired, 2 fired and waiting to re-arm (rep)
    this.pend = []; this.crumb = []; this.ev = []; this.dolls = []; this.risen = null; this.loose = false; this.hit = -1;
    if (opt.dolls) { for (const [c, r] of opt.dolls) this.putDoll(c, r); }
  }
  clone() { return new Sim(null, null, this); }
  copy(o) {
    this.level = o.level; this.loud = false; this.ph = o.ph; this.pad = o.pad;
    this.tiles = o.tiles; o.own = false; this.own = false;      // tiles are copy-on-write
    this.x = o.x; this.y = o.y; this.vx = o.vx; this.vy = o.vy; this.face = o.face; this.g = o.g; this.ctl = o.ctl;
    this.ground = o.ground; this.coy = o.coy; this.buf = o.buf; this.held = o.held; this.rising = o.rising; this.ride = o.ride;
    this.t = o.t; this.jumps = o.jumps; this.idle = o.idle; this.gm = o.gm; this.wrap = o.wrap; this.bc = o.bc; this.br = o.br; this.frz = o.frz;
    this.cookie = o.cookie; this.dead = o.dead; this.won = o.won; this.cause = o.cause;
    const B = o.bodies, n = B.length, C = new Array(n);
    for (let i = 0; i < n; i++) C[i] = copyBody(B[i]);
    this.bodies = C; this.rules = o.rules.slice(); this.pend = o.pend.slice();
    this.crumb = o.crumb.length ? o.crumb.map(c => c.slice()) : []; this.ev = NOEV; this.moving = o.moving;
    this.hc = 0; this.hr = 0; this.dolls = o.dolls; this.risen = o.risen; this.loose = o.loose; this.hit = o.hit;
    this.usesIdle = o.usesIdle; this.usesJumps = o.usesJumps; this.tilesHash = o.tilesHash; this.tilesOf = o.tilesOf;
  }
  emit(...a) { if (this.loud) this.ev.push(a); }
  tile(c, r) { return c < 0 || c >= COLS || r < 0 || r >= ROWS ? '.' : this.tiles[r * COLS + c]; }
  setTile(i, ch) { if (!this.own) { this.tiles = this.tiles.slice(); this.own = true; } this.tiles[i] = ch; }
  // ---- dolls (world 7) -------------------------------------------------
  // Whoever falls stays behind as a cardboard figure: one solid tile 'P'. dolls: [column, row, tile it covers], oldest first; the list is replaced, never changed.
  // Where a doll put at (c, r) comes to rest: on the first ground below. -1: it drops out of the picture, or the place has to stay free.
  rest(c, r) {
    if (c < 0 || c >= COLS || isSolid(this.tile(c, r)) && isSolid(this.tile(c, --r))) return -1;
    while (r < ROWS && !isSolid(this.tile(c, r + 1))) r++;
    return r >= 0 && r < ROWS ? r : -1;
  }
  putDoll(c, r) {                                 // only when an attempt begins
    r = this.rest(c, r); if (r < 0 || this.tile(c, r) === 'K') return;
    const X = c * TS, Y = r * TS, hit = (x, y, w, h) => x < X + TS && x + w > X && y < Y + TS && y + h > Y;
    if (hit(this.x, this.y, PW, PH) || this.bodies.some(b => (b.k === 'door' || b.k === 'fake' || b.k === 'block' || b.k === 'guard') && hit(b.x, b.y, b.w, b.h))) return;
    this.dolls = this.dolls.concat([[c, r, this.tile(c, r)]]); this.setTile(r * COLS + c, 'P');
  }
  dropDoll(k) {                                   // take a doll away; a trap it kept shut comes up again, with the usual warning
    const [c, r, u] = this.dolls[k]; this.dolls = this.dolls.filter((_, i) => i !== k); this.loose = true;
    if (u === '^' || u === 'u') { this.setTile(r * COLS + c, '.'); this.act([0, 'set', [c, r], '^']); } else this.setTile(r * COLS + c, u);
  }
  settle() {                                      // the ground has changed: dolls fall, but never onto the player
    this.loose = false;
    for (let n = 0; n < 9; n++) {
      const k = this.dolls.findIndex(d => { if (isSolid(this.tile(d[0], d[1] + 1))) return false; if (this.x < (d[0] + 1) * TS && this.x + PW > d[0] * TS && this.y + PH > d[1] * TS + TS - 1) { this.loose = true; return false; } return true; }); if (k < 0) return;
      const [c, r] = this.dolls[k], old = this.dolls, keep = this.loose; this.dropDoll(k); this.loose = keep; const to = this.rest(c, r); if (to < 0) { this.emit('dolllost', c, r); continue; }
      const u = this.tile(c, to); this.setTile(to * COLS + c, 'P'); this.dolls = old.map((d, i) => i === k ? [c, to, u] : d); this.emit('dollfall', c, r, to);
    }
  }
  pressed([c, r, w, h]) { return this.x < (c + w) * TS && this.x + PW > c * TS && this.y < (r + h) * TS && this.y + PH > r * TS || this.dolls.some(d => d[0] >= c && d[0] < c + w && d[1] >= r && d[1] < r + h); }
  body(id) { return this.bodies.find(b => b.id === id); }
  setMove(o, m, to, sp, fr) {
    o.ax = o.x; o.ay = o.y; o.vy = 0;
    if (to) { o.bx = to[0] * TS; o.by = to[1] * TS; }
    if (fr) { o.ax = fr[0] * TS; o.ay = fr[1] * TS; }
    o.sp = (sp || 4) * TS;
    o.m = { go: 1, patrol: 2, wrap: 3, chase: 4, drop: 5, stop: 0, chasex: 6, mirror: 7, guard: 8 }[m] || 0;
  }
  // ---- actions ---------------------------------------------------------
  act(a) {
    const [, op, p, q, s, fr] = a;
    if (op === 'set') {
      const [c, r, w = 1, h = 1] = p;
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        const i = y * COLS + x, old = this.tiles[i];
        if (old === 'P' && !isSolid(q)) { this.dolls = this.dolls.map(d => d[0] === x && d[1] === y ? [x, y, q] : d); if (q === '^') this.emit('blocked', x, y); continue; }   // a doll keeps a trap shut
        if (old === 'P') this.dolls = this.dolls.filter(d => d[0] !== x || d[1] !== y);
        if (q === '^') { this.setTile(i, 'u'); this.pend.push([this.t + WARN, [0, 'arm', i]]); }
        else this.setTile(i, q);
        this.emit('tile', x, y, old, q);
      }
      if (SOLID[q]) this.squeeze(); this.loose = true;
      this.emit(q === '^' ? 'pop' : q === '.' ? 'vanish' : 'appear', p[0], p[1]);
    } else if (op === 'arm') { if (this.tiles[p] === 'u') this.setTile(p, '^'); }
    else if (op === 'go' || op === 'patrol' || op === 'wrap') { const b = this.body(p); if (b) { b.gone = false; this.setMove(b, op, q, s, fr); this.emit('move', b.k, p); } }
    else if (op === 'chase' || op === 'chasex') { const b = this.body(p); if (b) { b.gone = false; this.setMove(b, op, null, q); this.emit('move', b.k, p); } }
    else if (op === 'drop') { const b = this.body(p); if (b) { b.gone = false; this.setMove(b, 'drop'); this.emit('move', b.k, p); } }
    else if (op === 'pause') { this.frz = !this.frz; this.emit('freeze', this.frz); }
    else if (op === 'txt') { const b = this.body(p); if (b) { b.txt = q; this.emit('txt', p); } }
    else if (op === 'tpp') { this.emit('tp', this.x, this.y, p[0] * TS, p[1] * TS); this.x = p[0] * TS + 3; this.y = p[1] * TS + 2; this.vx = this.vy = 0; this.ground = false; this.ride = -1; }
    else if (op === 'wake') { const b = this.body(p); if (b && b.st === 3) { b.st = 1; b.tm = 42; this.emit('alert', b.x + b.w / 2, b.y); } }
    else if (op === 'stop') { const b = this.body(p); if (b) b.m = 0; }
    else if (op === 'tp') { const b = this.body(p); if (b) { this.emit('tp', b.x, b.y, q[0] * TS, q[1] * TS, b.k); b.x = q[0] * TS; b.y = q[1] * TS; b.m = 0; b.gone = false; } }
    else if (op === 'hide') { const b = this.body(p); if (b) { b.gone = true; this.emit('poof', b.x + b.w / 2, b.y + b.h / 2); } }
    else if (op === 'grav') { this.g = p === 1 || p === -1 ? p : -this.g; this.ground = false; this.coy = 0; this.rising = false; this.emit('grav', this.g); }
    else if (op === 'ctl') { this.ctl = p === 1 || p === -1 ? p : -this.ctl; this.emit('ctl', this.ctl); }
    else if (op === 'moon') { this.gm = p; this.emit('moon', p); }
    else if (op === 'rise') {                    // the dolls get up and run after the player
      const D = this.risen = this.dolls; for (let k = D.length - 1; k >= 0; k--) this.dropDoll(k);
      for (const [c, r] of D) this.bodies.push({ id: 'p' + c + '_' + r, k: 'guard', x: c * TS, y: r * TS, w: TS, h: TS, m: 8, ax: c * TS, ay: 0, bx: c * TS, by: 0, sp: (p || 3) * TS, vy: 0, dx: 0, dy: 0, gone: false, shy: false, lock: false, skin: 'puppe', txt: '', st: 3, tm: 90, dir: this.x > c * TS ? 1 : -1 });
      this.emit('rise', D.length);
    }
    else if (op === 'wrapx') { this.wrap = !!p; }
    else if (op === 'lock' || op === 'unlock') { const b = this.body(p); if (b && b.lock !== (op === 'lock')) { b.lock = op === 'lock'; this.emit(op, b.x + b.w / 2, b.y + b.h / 2); } }
    else if (op === 'kick') { if (p != null) this.vx = p * TS; if (q != null) this.vy = q * TS; this.ground = false; this.rising = false; this.emit('kick'); }
    else this.emit(op, p, q, s);                // say, voice, dark, shake, fakewin ... presentation only
  }
  cond(r) {
    const o = r.on, k = o[0];
    if (k === 'zone') {
      if (o[5] && !this.ground) return false;
      return this.x < (o[1] + o[3]) * TS && this.x + PW > o[1] * TS && this.y < (o[2] + o[4]) * TS && this.y + PH > o[2] * TS;
    }
    if (k === 'touch') {
      const b = this.body(o[1]); if (b && b.met && b.met === this.t - 1) return true; if (!b || b.gone) return false;
      const i = b.k === 'block' ? -2 : 2;
      return this.x < b.x + b.w - i && this.x + PW > b.x + i && this.y < b.y + b.h - i && this.y + PH > b.y + i;
    }
    if (k === 'bonk') return this.bc >= o[1] && this.bc < o[1] + (o[3] || 1) && this.br >= o[2] && this.br < o[2] + (o[4] || 1);
    if (k === 'time') return this.t >= o[1] * HZ;
    if (k === 'near') {
      const b = this.body(o[1]); if (!b || b.gone) return false;
      const dx = b.x + b.w / 2 - this.x - PW / 2, dy = b.y + b.h / 2 - this.y - PH / 2, d = o[2] * TS;
      return dx * dx + dy * dy < d * d;
    }
    if (k === 'air') return !this.ground;
    if (k === 'ground') return this.ground;
    if (k === 'bodyin') {
      const b = this.body(o[1]); if (!b || b.gone) return false;
      return b.x < (o[2] + o[4]) * TS && b.x + b.w > o[2] * TS && b.y < (o[3] + o[5]) * TS && b.y + b.h > o[3] * TS;
    }
    if (k === 'jump') return this.jumps >= o[1];
    if (k === 'idle') return this.idle >= o[1] * HZ;
    if (k === 'doll') return o.slice(1).every(([c, r, w, h]) => this.dolls.some(d => d[0] >= c && d[0] < c + w && d[1] >= r && d[1] < r + h));   // dolls only
    if (k === 'held' || k === 'free') {          // a button: the player or a doll on it
      const on = o.slice(1).every(q => this.pressed(q));   // several zones: all of them at once
      return on === (k === 'held');
    }
    if (k === 'cookie') return this.cookie;
    return false;
  }
  // ---- collision -------------------------------------------------------
  hitSolid(x, y) {                              // -1 none, -2 tile, >=0 body index
    const c0 = Math.floor(x / TS), c1 = Math.ceil((x + PW) / TS) - 1;
    const r0 = Math.floor(y / TS), r1 = Math.ceil((y + PH) / TS) - 1;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (SOLID[this.tile(c, r)]) { this.hc = c; this.hr = r; return -2; }
    const B = this.bodies;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.k === 'block' && !b.gone && x < b.x + b.w && x + PW > b.x && y < b.y + b.h && y + PH > b.y) return i;
    }
    return -1;
  }
  // ---- guards ----------------------------------------------------------
  // st: 0 on patrol, 1 startled (short "!"), 2 chasing, 3 dizzy after a jump on the head
  sees(b) {
    if (b.skin === 'puppe') return true;          // dolls that got up know exactly whom they want
    const dx = this.x + PW / 2 - b.x - b.w / 2, dy = this.y + PH / 2 - b.y - b.h / 2, d = Math.abs(dx);
    if (Math.abs(dy) > 30) return false;
    if (d > (dx * b.dir > 0 ? 6 * TS : 1.8 * TS)) return false;       // far ahead, or very close behind
    const r = Math.floor((b.y + b.h / 2) / TS), c0 = Math.floor((b.x + b.w / 2) / TS), c1 = Math.floor((this.x + PW / 2) / TS);
    for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) if (SOLID[this.tile(c, r)]) return false;
    return true;
  }
  walk(b, dir, v) {                             // guards respect walls and never leave their floor
    const nx = b.x + dir * v * DT, front = dir > 0 ? nx + b.w - 1 : nx + 1, c = Math.floor(front / TS), r = Math.floor((b.y + b.h / 2) / TS);
    if (nx < 0 || nx + b.w > W || SOLID[this.tile(c, r)] || !SOLID[this.tile(c, r + 1)]) return false;
    b.x = nx; b.dir = dir; return true;
  }
  guard(b) {
    const fr = Math.floor((b.y + b.h + 1) / TS);
    if (!SOLID[this.tile(Math.floor((b.x + 5) / TS), fr)] && !SOLID[this.tile(Math.floor((b.x + b.w - 5) / TS), fr)]) {
      b.vy = Math.min(560, b.vy + 1100 * DT); b.y += b.vy * DT; if (b.y > H + 60) b.gone = true; return;
    }
    if (b.vy) { b.vy = 0; b.y = fr * TS - b.h; }
    if (b.st === 3) { if (--b.tm <= 0) b.st = 0; return; }
    const see = this.sees(b);
    if (b.st === 0) {
      if (see) { b.st = 1; b.tm = 42; b.dir = this.x + PW / 2 > b.x + b.w / 2 ? 1 : -1; this.emit('alert', b.x + b.w / 2, b.y); return; }
      const lo = Math.min(b.ax, b.bx), hi = Math.max(b.ax, b.bx);
      if (b.x <= lo) b.dir = 1; else if (b.x >= hi) b.dir = -1;
      if (!this.walk(b, b.dir, b.sp)) b.dir = -b.dir;
    } else if (b.st === 1) { if (--b.tm <= 0) { b.st = 2; b.tm = 150; } }
    else {
      if (see) b.tm = 150; else if (--b.tm <= 0) { b.st = 0; this.emit('lost', b.x + b.w / 2, b.y); return; }
      const dx = this.x + PW / 2 - b.x - b.w / 2;
      if (Math.abs(dx) > 3) this.walk(b, (dx > 0) !== b.shy ? 1 : -1, Math.max(b.sp, 112));   // shy guards run away
    }
  }
  // Move along one axis; positions are resolved against the obstacle that was hit,
  // never against the old position (that was the endless-hop bug of version 1).
  slide(dx, dy) {
    let hit = -1;
    if (dx) {
      let nx = this.x + dx, h, n = 0;
      while ((h = this.hitSolid(nx, this.y)) !== -1 && n++ < 4) {
        hit = h; const l = h === -2 ? this.hc * TS : this.bodies[h].x, w = h === -2 ? TS : this.bodies[h].w;
        nx = dx > 0 ? l - PW : l + w;
      }
      if (n < 5 && (dx > 0 ? nx >= this.x - 1e-6 : nx <= this.x + 1e-6)) this.x = nx;
      if (this.wrap) { if (this.x < -PW) this.x += W + PW; else if (this.x > W) this.x -= W + PW; }
      else if (this.x < 0) { this.x = 0; hit = -2; } else if (this.x > W - PW) { this.x = W - PW; hit = -2; }
    }
    if (dy) {
      let ny = this.y + dy, h, n = 0;
      while ((h = this.hitSolid(this.x, ny)) !== -1 && n++ < 4) {
        hit = h; const t = h === -2 ? this.hr * TS : this.bodies[h].y, b = h === -2 ? TS : this.bodies[h].h;
        ny = dy > 0 ? t - PH : t + b;
      }
      if (n < 5 && (dy > 0 ? ny >= this.y - 1e-6 : ny <= this.y + 1e-6)) this.y = ny;
    }
    return hit;
  }
  // A wall or floor has just appeared inside the player: out by the shortest way, or crushed. Never stuck.
  squeeze() {
    const { x, y } = this; if (this.hitSolid(x, y) === -1) return;
    const l = Math.floor(x / TS) * TS, t = Math.floor(y / TS) * TS, out = [];
    for (let k = 0; k <= 2; k++) out.push([l + k * TS, y], [l + k * TS - PW, y], [x, t + k * TS], [x, t + k * TS - PH]);
    out.sort((a, b) => Math.abs(a[0] - x) + Math.abs(a[1] - y) - Math.abs(b[0] - x) - Math.abs(b[1] - y));
    for (const [nx, ny] of out) { if (Math.abs(nx - x) + Math.abs(ny - y) > 12) break; if (nx >= 0 && nx <= W - PW && this.hitSolid(nx, ny) === -1) { this.x = nx; this.y = ny; if (ny !== y) this.vy = 0; else this.vx = 0; return; } }
    this.die('crush');
  }
  die(cause) { if (this.dead || this.won) return; this.dead = true; this.cause = cause; this.emit('die', cause); }

  moveBodies() {
    const B = this.bodies;
    if (this.frz) return;
    for (let i = 0; i < B.length; i++) {
      const b = B[i]; b.dx = b.dy = 0;
      if (b.k === 'guard') { if (!b.gone) this.guard(b); continue; }
      if (!b.m || b.gone || (b.shy && !this.moving)) continue;
      let nx = b.x, ny = b.y; const s = b.sp * DT;
      if (b.m === 1 || b.m === 2 || b.m === 3) {
        const dx = b.bx - b.x, dy = b.by - b.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d <= s) {
          nx = b.bx; ny = b.by;
          if (b.m === 1) { b.m = 0; this.emit('arrive', b.k, b.id); }
          else if (b.m === 2) { const tx = b.ax, ty = b.ay; b.ax = b.bx; b.ay = b.by; b.bx = tx; b.by = ty; }
          else { nx = b.ax; ny = b.ay; }
        } else { nx += dx / d * s; ny += dy / d * s; }
      } else if (b.m === 4 || b.m === 6) {
        const dx = this.x + PW / 2 - b.x - b.w / 2, dy = b.m === 6 ? 0 : this.y + PH / 2 - b.y - b.h / 2, d = Math.sqrt(dx * dx + dy * dy);
        if (d > 1) { const q = Math.min(s, d); nx += dx / d * q; ny += dy / d * q; }
      } else if (b.m === 7) nx = W - this.x - PW / 2 - b.w / 2;
      else if (b.m === 5) {
        b.vy = Math.min(560, b.vy + 1100 * DT); ny += b.vy * DT;
        const r = Math.ceil((ny + b.h) / TS) - 1;
        for (let c = Math.floor(b.x / TS); c < Math.ceil((b.x + b.w) / TS); c++) if (SOLID[this.tile(c, r)]) {
          ny = r * TS - b.h; b.m = 0; this.emit('thud', b.x + b.w / 2, ny + b.h); break;
        }
        if (ny > H + 60) b.gone = true;
      }
      b.dx = nx - b.x; b.dy = ny - b.y;
      if (b.k !== 'block') {
        b.x = nx; b.y = ny;
        if (b.skin === 'besen') for (let q = this.dolls.length - 1; q >= 0; q--) { const [c, r] = this.dolls[q]; if (b.x + b.w / 2 > c * TS && b.x + b.w / 2 < c * TS + TS && b.y < r * TS + TS && b.y + b.h > r * TS) { this.dropDoll(q); this.emit('sweep', c, r); } }   // Horst sweeps up what he walks over
        continue;
      }
      // Solid body: carry the rider, push whoever is in the way, crush only without an exit.
      const ride = this.ride === i;
      b.gone = true;
      if (ride) { if (b.dy * this.g < 0 || b.dx) { this.slide(b.dx, 0); } }
      b.x = nx; b.y = ny;
      if (ride) {
        const ty = this.g > 0 ? ny - PH : ny + b.h, dy = ty - this.y;
        if (Math.abs(dy) < 8) this.slide(0, dy);
      }
      b.gone = false;
      if (this.x < b.x + b.w && this.x + PW > b.x && this.y < b.y + b.h && this.y + PH > b.y) {
        b.gone = true;
        const ex = b.dx > 0 ? b.x + b.w - this.x : b.dx < 0 ? b.x - this.x - PW : 0;
        const ey = b.dy > 0 ? b.y + b.h - this.y : b.dy < 0 ? b.y - this.y - PH : 0;
        if (ex && Math.abs(ex) <= Math.abs(b.dx) + 6) this.slide(ex, 0);
        else if (ey) this.slide(0, ey);
        b.gone = false;
        const l = this.x + PW - b.x, r = b.x + b.w - this.x, u = this.y + PH - b.y, d = b.y + b.h - this.y;     // only grazed: step aside, or the player would be stuck in the block
        if (l > 0 && r > 0 && u > 0 && d > 0 && Math.min(l, r, u, d) <= 3) { b.gone = true; if (Math.min(l, r) <= Math.min(u, d)) this.slide(l < r ? -l : r, 0); else this.slide(0, u < d ? -u : d); b.gone = false; if (!b.m && this.hitSolid(this.x, this.y) === i) this.die('crush'); }
        if (this.x < b.x + b.w - 3 && this.x + PW > b.x + 3 && this.y < b.y + b.h - 3 && this.y + PH > b.y + 3) this.die('crush');
      }
    }
  }

  step(inp) {
    if (this.dead || this.won) return;
    const P = this.ph; this.t++;
    // rules
    const R_ = this.level.rules;
    if (R_) for (let i = R_.length - 1; i >= 0; i--) {   // backwards: a rule with 'need' waits at least one tick
      const r = R_[i];
      if (this.rules[i] === 1) continue;
      if (this.rules[i] === 2) { if (!this.cond(r)) this.rules[i] = 0; continue; }
      if (r.need != null && !this.rules[r.need]) continue;
      if (this.cond(r)) {
        this.rules[i] = r.rep ? 2 : 1; this.emit('rule', i);
        for (const a of r.do) this.pend.push([this.t + Math.round(a[0] * HZ), a]);
      }
    }
    if (this.pend.length) {
      for (let i = 0; i < this.pend.length; i++) if (this.pend[i][0] <= this.t) { const a = this.pend[i][1]; this.pend.splice(i--, 1); this.act(a); }
    }
    this.bc = -1; this.moving = inp !== 0; this.moveBodies(); if (this.dead) return;

    // horizontal
    let ax = ((inp & R) ? 1 : 0) - ((inp & L) ? 1 : 0); ax *= this.ctl;
    if (ax) this.face = ax;
    this.idle = ax || (inp & J) ? 0 : this.idle + 1;
    const acc = (this.ground ? P.accG : P.accA) * DT, fr = (this.ground ? P.fric : P.fricA) * DT;
    if (ax) { this.vx += ax * acc * (this.vx * ax < 0 ? 1.7 : 1); if (Math.abs(this.vx) > P.run) this.vx = Math.max(-1, Math.min(1, this.vx / P.run)) * Math.max(P.run, Math.abs(this.vx) - acc * 1.4); }
    else this.vx = Math.abs(this.vx) <= fr ? 0 : this.vx - Math.sign(this.vx) * fr;

    // jump: one press = one jump. Holding never repeats.
    const jb = !!(inp & J);
    if (jb && !this.held) this.buf = BUFFER; else if (this.buf) this.buf--;
    this.held = jb;
    if (this.coy) this.coy--;
    if (this.buf && (this.ground || this.coy)) {
      if (this.level.flip) { this.g = -this.g; this.vy = 140 * this.g; this.emit('grav', this.g); }
      else { this.vy = -P.jump * this.g; this.rising = true; }
      this.ground = false; this.coy = 0; this.buf = 0; this.jumps++; this.ride = -1;
      this.emit('jump');
    }
    const up = this.vy * this.g < 0;
    if (!up) this.rising = false;
    this.vy += P.grav * this.gm * DT * this.g * (this.rising && !jb ? P.cut : 1);
    if (this.vy > P.vmax) this.vy = P.vmax; if (this.vy < -P.vmax) this.vy = -P.vmax;

    let belt = 0;
    if (this.ground) {
      const f = this.under(); if (f === ')') belt = P.belt; else if (f === '(') belt = -P.belt;
    }
    if (this.slide((this.vx + belt) * DT, 0) !== -1) this.vx = 0;
    const was = this.ground, v0 = this.vy;
    const h = this.slide(0, this.vy * DT);
    this.ground = false; this.ride = -1;
    if (h !== -1) {
      if (v0 * this.g > 0) {
        this.ground = true; if (h >= 0) this.ride = h;
        const f = this.under();
        if (f === 'T') { this.vy = -P.spring * this.g; this.ground = false; this.rising = false; this.emit('spring'); }
        else { this.vy = 0; if (!was) this.emit('land', Math.abs(v0)); }
      } else { this.vy = 0; if (h === -2) { this.bc = this.hc; this.br = this.hr; } this.emit('bonk', this.x + PW / 2, this.g > 0 ? this.y : this.y + PH); }
    } else if (was && v0 * this.g > 0) this.coy = COYOTE;
    if (this.ground) this.footing();

    // crumbling tiles
    if (this.crumb.length) for (let i = 0; i < this.crumb.length; i++) {
      const c = this.crumb[i];
      if (--c[1] <= 0) { this.setTile(c[0], '.'); this.emit('tile', c[0] % COLS, c[0] / COLS | 0, '~', '.'); this.crumb.splice(i--, 1); this.loose = true; }
    }
    if (this.loose && this.dolls.length) this.settle();
    this.hazards();
  }
  under() {
    const y = this.g > 0 ? this.y + PH + 1 : this.y - 1, r = Math.floor(y / TS);
    const m = this.tile(Math.floor((this.x + PW / 2) / TS), r); if (isSolid(m)) return m;
    const a = this.tile(Math.floor(this.x / TS), r); if (isSolid(a)) return a;
    return this.tile(Math.floor((this.x + PW - 0.01) / TS), r);
  }
  footing() {
    const y = this.g > 0 ? this.y + PH + 1 : this.y - 1, r = Math.floor(y / TS);
    for (let c = Math.floor((this.x + 2) / TS); c <= Math.floor((this.x + PW - 2) / TS); c++) {
      const ch = this.tile(c, r), i = r * COLS + c;
      if (ch === '~' && !this.crumb.some(k => k[0] === i)) { this.crumb.push([i, CRUMBLE]); this.emit('crumble', c, r); }
      if (ch === 'o') this.emit('ghost', c, r);
    }
  }
  hazards() {
    if (this.y > H + 10 || this.y < -PH - (this.g > 0 ? 200 : 10)) return this.die('fall');
    const x = this.x, y = this.y, e = 5 - this.pad;     // spikes forgive 5 px on every side
    for (let r = Math.floor(y / TS); r <= Math.floor((y + PH - 0.01) / TS); r++) for (let c = Math.floor(x / TS); c <= Math.floor((x + PW - 0.01) / TS); c++) {
      const ch = this.tile(c, r);
      if (ch === '^') { if (x < c * TS + TS - e && x + PW > c * TS + e && y < r * TS + TS - e && y + PH > r * TS + e) { const c2 = Math.floor((x + PW / 2) / TS); this.hit = r * COLS + (c2 > c && this.tile(c2, r) === '^' ? c2 : c); return this.die('spike'); } }
      else if (ch === 'K') { this.setTile(r * COLS + c, '.'); this.cookie = true; this.emit('cookie', c, r); }
      else if (ch === 'x' || ch === 'w') { this.setTile(r * COLS + c, '.'); this.emit('fake', c, r, ch); }
    }
    for (const b of this.bodies) {
      if (b.gone || b.k === 'block' || b.k === 'deco') continue;
      const i = b.k === 'door' || b.k === 'fake' ? 3 : 4 - this.pad;
      if (x < b.x + b.w - i && x + PW > b.x + i && y < b.y + b.h - i && y + PH > b.y + i) {
        if (b.k === 'guard') {
          if (b.st === 3 || b.shy) continue;
          if (this.vy * this.g > 0 && (this.g > 0 ? this.y + PH < b.y + 13 : this.y > b.y + b.h - 13)) {
            b.st = 3; b.tm = 260; this.vy = -420 * this.g; this.ground = false; this.rising = false; this.emit('stomp', b.x + b.w / 2, b.y); continue;
          }
        }
        if (b.k === 'door') { if (b.lock) continue; this.won = true; this.emit('win'); return; }
        if (b.k === 'fake') { b.gone = true; b.met = this.t; /* rules look before the step moves: a quick touch would be over unseen */ this.emit('fakedoor', b.x + b.w / 2, b.y + b.h / 2); }
        else return this.die(b.skin === 'puppe' ? 'puppe' : b.k);
      }
    }
  }
}

// Dares are read off the current state only, so the solver can prune with them.
const dareFail = (s, d) => (d.jumps != null && s.jumps > d.jumps) || !!(d.stop && s.idle > 36 && s.idle !== s.t) || !!(d.unseen && s.bodies.some(b => b.k === 'guard' && (b.st === 1 || b.st === 2)));
const dareWon = (s, d) => s.won && !dareFail(s, d) && (d.rule == null || !!s.rules[d.rule]);
// A gap that leads to the underworld (level.unten: first and last column); every other fall is just a fall.
const fellInto = (s, cols) => !!cols && s.dead && s.cause === 'fall' && s.y > H && s.x + PW / 2 > cols[0] * TS && s.x + PW / 2 < (cols[1] + 1) * TS;
// The list of dolls for the next attempt: the ones still standing, plus the one that has just fallen. Falling out of the picture leaves nothing.
function layDoll(s) {
  const max = s.level.dolls | 0; if (!max) return null;
  const old = (s.risen || s.dolls).map(d => [d[0], d[1]]); if (s.dead && s.cause === 'spike' && s.hit >= 0) old.push([s.hit % COLS, s.hit / COLS | 0]); else if (s.dead && s.cause !== 'fall') old.push([Math.max(0, Math.min(COLS - 1, Math.floor((s.x + PW / 2) / TS))), Math.max(0, Math.min(ROWS - 1, Math.floor((s.y + PH / 2) / TS)))]);
  const L = new Sim(s.level, { loud: false, dolls: old }).dolls.map(d => [d[0], d[1]]), zones = [].concat(...(s.level.rules || []).filter(r => r.on[0] === 'held' || r.on[0] === 'doll' && r.on[1][2] < 9).map(r => r.on.slice(1)));
  const on = (d, [c, r, w, h]) => d[0] >= c && d[0] < c + w && d[1] >= r && d[1] < r + h;
  while (L.length > max) { const k = L.findIndex(d => zones.every(z => !on(d, z) || L.some(e => e !== d && on(e, z)))); L.splice(k < 0 || k === L.length - 1 ? 0 : k, 1); }   // too many: the oldest one goes that no button needs
  return L;
}
const api = { Sim, layDoll, fellInto, dareFail, dareWon, parse, isSolid, TS, COLS, ROWS, W, H, HZ, DT, PW, PH, PHYS, L, R, J };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSim = api;
})(typeof self !== 'undefined' ? self : this);
