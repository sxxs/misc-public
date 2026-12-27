// node langfinger/raum/test.mjs : what the room promises, played by scripted players and searched exhaustively. Under a minute.
import * as S from './sim.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'BAD  ') + t); if (!c) bad++; }, note = t => console.log('     ' + t);
const { min, max, hypot } = Math, only = process.argv[2], part = n => !only || only.includes(n);
const world = (o = {}, cab = 'A') => { const w = S.createWorld(o); w.cab.at = cab; w.cab.x = S.ROOM.cab[cab]; return w; };
const has = (w, e) => w.events.some(x => x.e === e), CABS = ['A', 'B'];

// 1. nobody can sit out a round: every place, both places of the cabinet, dark room or a lamp on, every kind of round, no cat and no moon
if (part('1')) for (const cab of CABS) for (const lamp of [null, 'ceil', 'desk']) {
  const safe = {}, ids = Object.keys(S.stations(world({}, cab)));
  for (let seed = 1; seed <= 24; seed++) for (const id of ids) { const w = world({ seed: seed * 91 }, cab); w.visits = seed % 4; w.twice = seed % 3 > 0; w.ghost.T = 1; w.ghost.called = true; if (lamp) w.on[lamp] = true; S.step(w, { go: id }); let caught = false;
    for (let i = 0; i < 1500 && !caught; i++) { S.step(w); caught = has(w, 'caught'); if (has(w, 'leave')) break; } if (!caught) safe[id] = (safe[id] || 0) + 1; }
  ok(max(0, ...Object.values(safe)) <= 2, `cabinet ${cab}, ${lamp || 'dark'}: no place is safe for a whole round, but for 2 of 24 ${Object.keys(safe).length ? JSON.stringify(safe) : ''}`); }

// 2. swiping reaches every station from every other
if (part('2')) for (const cab of CABS) { const w = world({}, cab), ids = Object.keys(S.stations(w)), miss = []; let far = 0;
  for (const a of ids) { const d = { [a]: 0 }, q = [a]; while (q.length) { const x = q.shift(); for (const v of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = S.toward(w, ...v, x); if (n && !(n in d)) { d[n] = d[x] + 1; q.push(n); } } } for (const b of ids) if (!(b in d)) miss.push(a + '>' + b); else far = max(far, d[b]); }
  ok(!miss.length, `cabinet ${cab}: all places reachable, at most ${far} swipes ${miss}`); }

// 3. the way out: wherever light reaches a hidden bat, somebody who only then reacts (.4 s) and swipes (one hop each, .3 s between two) still gets to a dark place, and from there
// again, to the end of the visit. The light of whole visits is recorded, then searched backwards. The moon starts at 60 moments spread over 13 s.
const STEP = 3, D = STEP * S.DT;
function film(w) { // the visit without her
  const f = []; let n = 0; while (!has(w, 'enter') && n++ < 900) { S.step(w); w.seen = 0; }
  for (let i = 0; i < 1800; i++) { if (i % STEP === 0) f.push({ on: { ...w.on }, cab: { ...w.cab }, ghost: { x: w.ghost.x, dir: w.ghost.dir, in: w.ghost.in, lit: w.ghost.lit }, moon: { ...w.moon } }); S.step(w); w.seen = 0; if (has(w, 'leave')) break; }
  return f;
}
function swipes(w) { const st = S.stations(w), E = {}; for (const a in st) { E[a] = new Set(); for (let i = 0; i < 48; i++) { const n = S.toward(w, Math.cos(i * Math.PI / 24), Math.sin(i * Math.PI / 24), a); if (n) E[a].add(n); } } return E; }
function search(f, react, again = .3) {
  const pos = S.stations(f[0]), ids = Object.keys(pos), E = swipes(f[0]), N = f.length, L = {}, paths = {}; for (const id of ids) L[id] = f.map(w => S.lit(w, { x: pos[id][0], y: pos[id][1] }));
  for (const a of ids) { paths[a] = []; const more = p => { for (const n of E[p.at(-1)]) if (!p.includes(n)) { const q = [...p, n]; paths[a].push(q); if (q.length < 4) more(q); } }; more([a]); }
  const on = (id, i) => { while (i < N && !L[id][i]) i++; return i; }, memo = {}, R = Math.round(react / D), A = Math.round(again / D), top = S.NIGHTS[3].seen - .02; let calls = 0; const fails = [];
  const good = (id, t) => { // light comes to id at frame t: can she live on?
    if (t >= N) return true; const k = id + t; if (k in memo) return memo[k]; calls++; let e = t; while (e < N && L[id][e]) e++; if ((e - t) * D < top && good(id, on(id, e))) return memo[k] = true;
    for (const p of paths[id]) { let seen = 0, i = t, go = t + R; const see = (x, y) => { seen = i < N && S.lit(f[i], { x, y }) ? seen + D : max(0, seen - D * 1.5); i++; return seen < top; }; let alive = true;
      for (let j = 1; j < p.length && alive; j++, go += A) { const [ax, ay] = pos[p[j - 1]], [bx, by] = pos[p[j]], n = Math.ceil((S.RULE.hop + S.RULE.per * hypot(bx - ax, by - ay)) / D); while (i < go && alive) alive = see(ax, ay); for (let q = 1; q <= n && alive; q++) { const z = q / n, s = z * z * (3 - 2 * z); alive = see(ax + (bx - ax) * s, ay + (by - ay) * s + Math.sin(s * Math.PI) * .12); } }
      const to = p.at(-1); if (alive && (i >= N || !L[to][i]) && good(to, on(to, i))) return memo[k] = true; } return memo[k] = false; };
  for (const id of ids) for (let t = 1; t < N; t++) if (L[id][t] && !L[id][t - 1] && !good(id, t)) fails.push([id, +(t * D).toFixed(2), +f[t].ghost.x.toFixed(1), f[t].ghost.dir, f[t].moon.on ? 'moon' : '']);
  const start = ids.filter(id => !L[id][0] && good(id, on(id, 0))); let dark = 0, k = 0; for (let i = 0; i < N; i++) { k = ids.some(id => !L[id][i]) ? 0 : k + 1; dark = max(dark, k * D); }
  return { calls, fails, start, dark, len: N * D };
}
if (part('3')) for (const extras of [false, true]) for (const cab of CABS) for (const lamp of [null, 'ceil', 'desk']) {
  let onsets = 0, fail = 0, start = 99, dark = 0, len = [], where = {}, stuck = 0; const n = extras ? 60 : 40;
  for (let s = 1; s <= n; s++) { const w = world({ seed: s * 131, extras }, cab); w.visits = s % 5; w.twice = s % 3 > 0; w.ghost.T = 1.4; w.ghost.called = true; if (lamp) w.on[lamp] = true; if (extras) { w.moon.wait = s * .618 % 1 * 13; w.cat.wait = 1 + s % 7; w.cat.at = ['cabT', 'under', 'cabR'][s % 3]; }
    const r = search(film(w), .4); onsets += r.calls; fail += r.fails.length; start = min(start, r.start.length); dark = max(dark, r.dark); len.push(r.len); for (const f of r.fails) where[f[0]] = (where[f[0]] || 0) + 1; if (only && r.fails.length && stuck++ < 4) note(JSON.stringify(r.fails)); }
  const t = `${extras ? 'cat+moon' : 'ghost'}, cabinet ${cab}, ${lamp || 'dark'}: visit ${min(...len).toFixed(1)}-${max(...len).toFixed(1)} s, good hiding places when he enters >= ${start}, longest moment without any dark place ${dark.toFixed(2)} s, ${onsets} moments of light, no way out from ${fail} ${JSON.stringify(where)}`;
  ok(start >= 1 && dark <= .2 && fail <= onsets * (extras ? .002 : 0), t); } // with cat and moon one in 500 is let through

// 4. players. They see what is on the screen, never the clock of the ghost.
function player({ mind = true, all = true, react = .35, glow = react, slip = 0, small = false, late = false, order = ['hut', 'key', 'uhr'] } = {}) {
  let wait = .5; return w => { // react: between two actions, glow: how fast she obeys the warning
    if (mind && !late && !w.ghost.in && w.act && w.ghost.T < S.RULE.warn - glow) wait = min(wait, 0);
    if ((wait -= S.DT) > 0) return {}; const b = w.bat, g = w.ghost; if (b.k < 1 || g.mode === 'catch') return {}; wait = .1; const st = S.stations(w), ids = Object.keys(st);
    const go = id => { if (b.at === id) return {}; wait = react; return { go: slip && S.rnd(w) < slip ? ids[S.rnd(w) * ids.length | 0] : id }; }, tap = () => (wait = react, { tap: true });
    if (mind && (g.in || !late && g.T <= S.RULE.warn - glow)) { // hide where it stays dark for the next second if he goes on like this
      const u = { on: w.on, cab: w.cab, moon: { ...w.moon }, ghost: { ...g, in: true, lit: !(w.on.ceil || w.on.desk) } }, x = g.in ? g.x : 5.75, goal = w.on.ceil ? 3.2 : w.on.desk ? 4.6 : g.dir < 0 ? .55 : 5.8, dir = g.in ? Math.sign(goal - x) || g.dir : -1, v = {};
      for (const id of ids) { v[id] = -.25 * hypot(st[id][0] - b.x, st[id][1] - b.y); for (const a of [0, .15, .4, .7, 1]) { u.ghost.x = dir < 0 ? max(goal, x - a * S.RULE.walk) : min(goal, x + a * S.RULE.walk); u.ghost.dir = dir; u.moon.c = w.moon.c + a * S.MOON.speed; if (!S.lit(u, { x: st[id][0], y: st[id][1] })) v[id] += a ? 1 : 1.5; } if (S.catHere(w, id)) v[id] -= .4; }
      const best = ids.reduce((p, q) => v[q] > v[p] ? q : p); return v[best] > v[b.at] + .5 ? go(best) : {}; }
    if (w.act) return {}; const left = order.filter(id => !w.got[id] && !(id === 'hut' && w.torn) && (all || id === 'key')), next = left[0];
    const job = !next ? 'door' : next === 'hut' ? 'hook' : w.cab.at === 'A' ? 'cabR' : next === 'key' ? 'key' : 'shelf';
    const lamp = small && (job === 'door' || job === 'cabR') ? 'desk' : 'ceil', at = lamp === 'ceil' ? 'cord' : 'desk'; if (!w.on[lamp]) return b.at === at ? tap() : go(at);
    return b.at === job ? tap() : go(job); };
}
function crowd(o, extras, n = 200) { let t = [], lost = 0, v = []; for (let s = 1; s <= n; s++) { const w = world({ seed: s * 77, extras }), p = player(o); while (!w.over && w.t < 300) S.step(w, p(w)); if (w.over === 'won') { t.push(w.t); v.push(w.visits); lost += 3 - w.lives; } }
  t.sort((a, b) => a - b); v.sort((a, b) => a - b); return { win: t.length / n, lo: t[n * .1 | 0] || 0, mid: t[t.length >> 1] || 0, hi: t[t.length * .9 | 0] || 0, visits: v[0] || 0, v: v[v.length >> 1] || 0, lost: lost / t.length || 0 }; }
const show = (n, r) => `${n.padEnd(28)} wins ${(r.win * 100).toFixed(0).padStart(3)} %  ${r.lo.toFixed(0)}/${r.mid.toFixed(0)}/${r.hi.toFixed(0)} s (10/50/90 %)  visits >= ${r.visits}, usually ${r.v}  lives lost ${r.lost.toFixed(2)}`;
if (part('4')) for (const extras of [false, true]) { const x = extras ? 'cat+moon, ' : 'ghost, ', play = (n, o, f) => { const r = crowd(o, extras); f ? ok(f(r), show(x + n, r)) : note(show(x + n, r)); };
  play('careful, all', {}, r => r.win > .9 && r.mid >= 45 && r.mid <= 90 && r.visits >= 2); play('careful, key', { all: false }, r => r.win > .9 && r.mid >= 25 && r.mid <= 40 && r.visits >= 2);
  play('slow .65 s, all', { react: .65 }, r => r.win > .7); play('slow .65 s, key', { react: .65, all: false }, r => r.win > .8); play('clumsy 15 %, all', { react: .45, slip: .15 }, r => r.win > .5); play('small lamp where it does, all', { small: true }, r => r.win > .9);
  for (const f of [.8, 1.1]) play(`obeys at once, finger ${f} s, all`, { react: f, glow: .35 }, r => r.win > (extras ? .7 : .9) && r.mid < 90);
  play('hides only when he is in, all', { late: true }, r => r.visits >= 4);
  for (const o of [['key', 'uhr', 'hut'], ['uhr', 'hut', 'key']]) play('order ' + o.join(' '), { order: o });
  play('blind, all', { mind: false }, r => r.win < .05); play('blind, key', { mind: false, all: false }, r => r.win < .05); play('blind .15 s, key', { mind: false, all: false, react: .15 }, r => r.win < .05); play('blind robot, key', { mind: false, all: false, react: 0 }, r => r.win < .05); }

// who knows two places only, never looks at the ghost and hops from one to the other when light has been on her: no such pair may win (the first room is won with three lives)
if (part('4')) { const pairs = [], P = Object.keys(S.stations(world())); for (const a of P) for (const b of P) if (a !== b) pairs.push([a, b]);
  const two = ([a, b], n, react, late, extras) => { let win = 0, lost = 0; for (let s = 1; s <= n; s++) { const w = world({ seed: s * 77, extras }), base = player({ react, late }); let l = 0; while (!w.over && w.t < 300) { const g = w.ghost, at = w.bat.at; let i = {};
      if (g.mode === 'catch') ; else if (!(g.in || !late && g.T <= S.RULE.warn - react)) { l = 0; i = base(w); } else if (w.bat.k >= 1) { if (at !== a && at !== b) i = { go: a }; else { l = S.lit(w) && g.in ? l + S.DT : 0; if (l > react) { l = 0; i = { go: at === a ? b : a }; } } } S.step(w, i); } win += w.over === 'won'; lost += 3 - w.lives; } return { p: a + '/' + b, win: win / n, lost: lost / n }; };
  for (const extras of [false, true]) { const all = pairs.map(p => two(p, 30, .35, false, extras)).sort((x, y) => y.win - x.win), t = all.slice(0, 4).map(r => two(r.p.split('/'), 150, .35, false, extras)); const u = two(['under', 'cabT'], 200, .35, false, extras), l = two(['under', 'cabT'], 200, .5, true, extras), f = r => `${r.p} ${(r.win * 100).toFixed(0)} % (${r.lost.toFixed(1)} lives)`;
    note(`${extras ? 'cat+moon' : 'ghost'}: only two places, never looking at him: ${f(u)}, bold ${f(l)}`); note('the best pairs of all: ' + t.map(f).join(', ')); } }

// 5. lamps are no trick
if (part('5')) {
  let first = 0, worst = 0, off = 0; for (let s = 1; s <= 60; s++) for (const [lamp, at] of [['ceil', 'cord'], ['desk', 'desk']]) { // switching on and off as fast as it goes: he comes as if she had switched it on once
    const w = world({ seed: s * 13 }); w.ghost.T = 30; S.step(w, { go: at }); while (w.bat.k < 1) S.step(w); let t0 = null, n = 0; while (!w.ghost.in && w.t < 40) { S.step(w, { tap: true }); if (has(w, 'done')) { n++; t0 ??= w.t; } } worst = max(worst, w.t - t0); first = max(first, n); }
  ok(worst <= S.NIGHTS[3].desk[1] + .1, `up to ${first} switchings in a row: he stands in the room at most ${worst.toFixed(1)} s after the first one`);
  for (let s = 1; s <= 60; s++) { const w = world({ seed: s * 29 }); w.visits = 1; w.ghost.T = 20; S.step(w, { go: 'cord' }); while (w.bat.k < 1) S.step(w); S.step(w, { tap: true }); while (!has(w, 'done')) S.step(w); S.step(w, { tap: true }); const t = w.t; while (!w.ghost.in && w.t < 40) S.step(w); off = max(off, w.t - t); }
  ok(off <= S.NIGHTS[3].ceil[1] + .1, `lamp on and off again: he still comes, after at most ${off.toFixed(1)} s`);
  ok(min(S.NEED.push, S.NEED.key, S.NEED.uhr, S.NEED.hut, S.NEED.exit) >= S.NIGHTS[3].seen + .5 - 1e-9, 'no grab is short enough to be done under his eyes'); ok(max(...Object.values(S.NEED)) <= 2.5, 'no grab is longer than 2.5 s');
  let win = 0; for (let s = 1; s <= 200; s++) { const w = world({ seed: s * 77 }), p = player({ mind: false, all: false }); let wait = 0; while (!w.over && w.t < 240) { wait -= S.DT; const g = w.ghost, bright = w.on.ceil || w.on.desk; let i; // works until the glow, then only switches the lamp off (and on again as soon as he is inside)
    if (g.in || g.T < S.RULE.warn - .35) { i = {}; if (wait <= 0 && w.bat.k >= 1) { if (w.bat.at !== 'cord') i = { go: 'cord' }; else if (!!bright !== g.in || S.rnd(w) < .3) i = { tap: true }; wait = .35; } } else i = p(w); S.step(w, i); } if (w.over === 'won') win++; }
  ok(win < 10, `who only plays with the switch wins ${win / 2} %`);
}

// 6. the chain, and no dead end: after 40 s of wild tapping and swiping the room can still be won
if (part('6')) {
  const can = (cab, lamp, at) => { const w = world({}, cab); w.on[lamp] = true; const st = S.stations(w); if (!st[at]) return false; Object.assign(w.bat, { at, x: st[at][0], y: st[at][1] }); w.got.key = at === 'door'; const o = S.offer(w); return !!o && !o.dark && o.id; };
  ok(!can('A', 'ceil', 'key') && !can('A', 'ceil', 'shelf') && can('A', 'ceil', 'cabR') === 'push' && can('B', 'ceil', 'key') === 'key' && can('B', 'ceil', 'shelf') === 'uhr', 'key and watch only after the cabinet has been pushed');
  ok(can('A', 'desk', 'cabR') === 'push' && !can('B', 'desk', 'key') && !can('B', 'desk', 'shelf') && !can('A', 'desk', 'hook') && can('B', 'desk', 'door') === 'exit', 'the small lamp is enough for cabinet and door, for nothing else');
  ok(can('A', 'ceil', 'hook') === 'hut' && can('B', 'ceil', 'hook') === 'hut' && can('A', 'ceil', 'door') === 'exit', 'the hat hangs free, the lock needs light');
  for (const [cab, at] of [['B', 'cabR'], ['B', 'cabL']]) ok(!can(cab, 'ceil', at), `the cabinet cannot be pushed back from ${at}`);
  { let through = 0, k = 0; for (let T = .05; T < 2; T += .05) for (const lamp of ['ceil', 'desk']) { k++; const w = world({ seed: 3 }); w.got.key = true; w.on[lamp] = true; w.ghost.T = T; w.ghost.called = true; let near = false; for (let i = 0; i < 300 && !w.over; i++) { S.step(w, i ? {} : { tap: true }); if (w.ghost.in) near = true; } if (w.over === 'won' && near) through++; } ok(!through, `the door never opens through the ghost (${k} tries)`); }
  { let on = 0; for (let s = 1; s <= 30; s++) for (const id of ['cabR', 'hook', 'door']) { const w = world({ seed: s, extras: true }); w.got.key = true; w.ghost.T = 60; w.cat.at = 'under'; w.cat.wait = 60; w.moon.on = true; S.step(w, { go: id }); for (let i = 0; i < 500 && w.moon.on; i++) { S.step(w, { tap: true }); if (has(w, 'start')) on++; } } ok(!on, 'moonlight never starts a grab it could not finish'); }
  { let miau = 0, past = 0; for (let s = 1; s <= 200; s++) { const w = world({ seed: s, extras: true }); w.visits = 1; w.ghost.T = 30; w.cat.at = 'under'; w.cat.wait = w.moon.wait = 99; S.step(w, { go: 'under' }); for (let i = 0; i < 700 && !has(w, 'enter'); i++) { S.step(w); if (has(w, 'meow')) miau++; if (has(w, 'past')) past++; } } ok(miau === 200 && !past, `a meow always brings him (${miau} times)`); }
  { let miez = 0; const n = 50; for (let s = 1; s <= n; s++) { const w = world({ seed: s, extras: true }); w.cat.wait = w.moon.wait = 1e9; w.ghost.T = 1; w.ghost.called = true; let l = 0; for (let i = 0; i < 6000 && w.visits < 4 && !w.over; i++) { w.cat.wait = 1e9; l = S.lit(w) && w.ghost.in && w.cat.ears && w.ghost.pet <= 0 ? l + S.DT : 0; S.step(w, l > .35 ? { go: 'shelf' } : !w.ghost.in && w.bat.at !== 'cabT' ? { go: 'cabT' } : {}); if (has(w, 'miez')) miez++; } } ok(miez >= n * 2.5, `"Ach, Miez" works again in every visit (${miez} times in ${n} rooms of 3 visits)`); }
  { let vis = 0, both = 0, miez = 0; for (let s = 1; s <= 300; s++) { const w = world({ seed: s * 77, extras: true }), p = player(); let a = 0, b = 0; while (!w.over && w.t < 300) { S.step(w, p(w)); if (has(w, 'enter')) { vis++; a = b = 0; } if (w.ghost.in) { if (w.moon.on) a = 1; if (has(w, 'catjump')) b = 1; } if (has(w, 'miez')) miez++; if (has(w, 'leave') && a && b) both++; } }
    ok(!both, `moon and a jumping cat never in one visit (${both} of ${vis})`); note(`"Ach, Miez" happens ${miez} times in 300 careful games`); }
  let n = 0, win = 0, back = 0, slow = 0; for (let s = 1; s <= 200; s++) { const w = world({ seed: s * 53, extras: s % 2 > 0 }); w.lives = 99; let k = 0; while (!w.over && w.t < 40) { S.step(w, ++k % 25 ? {} : S.rnd(w) < .5 ? { tap: true } : { swipe: [S.rnd(w) - .5, S.rnd(w) - .5] }); if (has(w, 'tidy')) back++; } if (w.over) continue; n++; w.lives = 99; const t = w.t, p = player(); while (!w.over && w.t < 300) S.step(w, p(w)); if (w.over === 'won') { win++; slow = max(slow, w.t - t); } }
  ok(win === n, `${win} of ${n} wild rooms can still be won, the slowest in ${slow.toFixed(0)} s (the cabinet was put back ${back} times)`);
}
// 7. the nights for people. She sees only what is dark now (and the dots of that night), needs time to decide and sometimes swipes wrong; she hides when it gets warm at the door, and moves on when the light has reached her.
if (part('7')) {
  const human = ({ react = .8, slip = .1, dots = true }) => { let wait = 1, sure = null; return w => { const b = w.bat, g = w.ghost, st = S.stations(w), ids = Object.keys(st); if ((wait -= S.DT) > 0 || b.k < 1 || g.mode === 'catch') return {}; const near = l => l.sort((p, q) => hypot(st[p][0] - b.x, st[p][1] - b.y) - hypot(st[q][0] - b.x, st[q][1] - b.y))[0];
    const go = id => { if (!id || id === b.at) return {}; wait = react; return { go: S.rnd(w) < slip ? ids[S.rnd(w) * ids.length | 0] : id }; };
    if (g.in || g.T < w.r.warn - react * .7) { if (w.act) return go(near(ids.filter(id => id !== b.at && !S.lit(w, { x: st[id][0], y: st[id][1] })))); const see = dots && w.r.see ? S.ahead(w) : null, dark = ids.filter(id => !S.lit(w, { x: st[id][0], y: st[id][1] })), good = see ? ids.filter(id => see[id] < .5) : dark;
      if (good.includes(b.at) || !see && !S.lit(w)) { wait = .3; return {}; } wait = .3; return go(near((good.length ? good : dark).filter(id => id !== b.at))); }
    if (w.act) return {}; const next = ['key', 'hut', 'uhr'].find(n => !w.got[n] && !(n === 'hut' && w.torn)), job = !next ? 'door' : next === 'hut' ? 'hook' : w.cab.at === 'A' ? 'cabR' : next === 'key' ? 'key' : 'shelf'; if (!w.on.ceil) return b.at === 'cord' ? (wait = react, { tap: true }) : go('cord'); return b.at === job ? (wait = react, { tap: true }) : go(job); }; };
  const run = (night, o, n = 60) => { let win = 0, lost = 0, t = 0; for (let s = 1; s <= n; s++) { const w = S.createWorld({ seed: s * 77, night, extras: S.NIGHTS[night - 1].extras }), p = human(o); while (!w.over && w.t < 400) S.step(w, p(w)); if (w.over === 'won') { win++; t += w.t; } lost += 3 - w.lives; } return { win: win / n, lost: lost / n, t: t / win }; };
  const want = { 1: [.95, .8], 2: [.8, .5], 3: [.65, .35], 4: [0, 0] };
  for (const night of [1, 2, 3, 4]) for (const [i, [name, o]] of [['ordinary .8 s', {}], ['slow 1.2 s, clumsy', { react: 1.2, slip: .18 }], ['ignores the dots', { dots: false }], ['first time ever', { react: 1.7, slip: .3 }]].entries()) { const r = run(night, o), s = `night ${night}, ${name.padEnd(20)} wins ${(r.win * 100).toFixed(0)} %, ${r.lost.toFixed(2)} times caught, ${r.t.toFixed(0)} s`; i < 2 ? ok(r.win >= want[night][i], s) : note(s); }
  for (const night of [1, 2, 3]) for (const all of [false, true]) { let win = 0, lost = 0; for (let s = 1; s <= 60; s++) { const w = S.createWorld({ seed: s * 77, night }), p = player({ mind: false, all, react: .6 }); while (!w.over && w.t < 300) S.step(w, p(w)); win += w.over === 'won'; lost += 3 - w.lives + (w.torn ? 1 : 0); } const t = `night ${night}: who never hides wins ${(win / .6).toFixed(0)} % ${all ? 'with everything' : 'with the key only'}, it costs ${(lost / 60).toFixed(1)} lives or hats`; all ? ok(lost >= 60, t) : note(t); }
  for (const lamp of [null, 'ceil', 'desk']) for (const cab of CABS) { const w = S.createWorld({ seed: 5, night: 1 }); w.cab.at = cab; w.cab.x = S.ROOM.cab[cab]; if (lamp) w.on[lamp] = true; w.ghost.T = 2; w.ghost.called = true; const a = S.ahead(w), g = Object.keys(a).filter(id => a[id] < .5); ok(g.length, `night 1, cabinet ${cab}, ${lamp || 'dark'}: dark for the whole visit: ${g}`); }
}
process.exitCode = bad ? 1 : 0;
