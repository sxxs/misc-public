// Kein Pony - level editor. Edits the same data format the built-in stages use.
(function () {
'use strict';
if (window.UMZIEHEN) return;
const { TS, W, H, COLS, ROWS, Sim, isSolid, HZ } = TSim, R = TRender, A = TAudio, M = MUSIK, T = TGame, $ = id => document.getElementById(id);
const TOOLS = [
  ['bau', '#', 'Boden'], ['bau', '.', 'Radierer'], ['bau', 'S', 'Start'], ['bau', 'D', 'Tür'], ['bau', '^', 'Stachel'], ['bau', '~', 'Brösel'], ['bau', 'T', 'Trampolin'], ['bau', 'x', 'Schein-boden'], ['bau', 'o', 'Unsicht-bar'], ['bau', 'w', 'Papp-stachel'], ['bau', '(', 'Band ←'], ['bau', ')', 'Band →'], ['bau', 'K', 'Keks'],
  ['wer', 'guard', 'Wache'], ['wer', 'saw', 'Säge'], ['wer', 'shy', 'Höfliche Säge'], ['wer', 'nap', 'Schläfer'], ['wer', 'lift', 'Lift'], ['wer', 'klotz', 'Fall-klotz'], ['wer', 'fake', 'Papptür'], ['wer', 'sign', 'Schild'], ['wer', '.', 'Radierer'],
  ['fal', 'pop', 'Stachel poppt'], ['fal', 'hole', 'Falltür'], ['fal', 'wall', 'Mauer kommt'], ['fal', 'door', 'Tür flieht'], ['fal', 'grav', 'Kopf-stand'], ['fal', 'ctl', 'Links ist rechts'], ['fal', 'kick', 'Schleuder'], ['fal', 'dark', 'Licht aus'], ['fal', 'say', 'Spruch'], ['fal', '.', 'Radierer'],
];
const TABS = [['bau', 'Bauen'], ['wer', 'Wer & was'], ['fal', 'Fallen'], ['set', 'Welt']];
const HELP = { guard: 'Wische den Weg der Wache. Sie jagt dich, wenn sie dich sieht.', saw: 'Wische den Weg der Säge.', shy: 'Wische den Weg. Sie fährt nur, wenn du dich bewegst.', nap: 'Tippe hin. Ein Sprung in der Nähe weckt die Wache.', lift: 'Wische den Weg des Lifts.', klotz: 'Tippe hin. Fällt, sobald du drunter läufst.', fake: 'Tippe hin. Sieht echt aus.', sign: 'Tippe hin und schreib was drauf.' };
const ASK2 = { pop: 'Und wo kommen die Stacheln?', hole: 'Und wo geht der Boden weg?', wall: 'Und wo steht dann die Mauer?', door: 'Und wohin flieht die Tür?' };
const WAITS = [['sofort', 0], ['gleich', 0.4], ['spät', 1.2]];
const E = { l: null, slot: -1, tab: 'bau', tool: '#', undo: [], zone: null, drag: null, wait: 0, sim: null, busy: false };
const blank = () => { const m = Array.from({ length: ROWS }, (_, r) => r >= 20 ? '#'.repeat(COLS) : '.'.repeat(COLS)); m[19] = '.S..............D.'; const n = [...Array(99).keys()].map(i => i ? 'Meine Falle ' + (i + 1) : 'Meine Falle').find(n => !T.save.own.some(l => l.name === n)); return { name: n || 'Meine Falle', world: 0, map: m, bodies: [], rules: [], signs: [] }; };
const sig = l => { let h = 7; for (const c of JSON.stringify([l.map, l.bodies, l.rules, l.flip, l.wrap, l.gm])) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
const setCh = (c, r, ch) => { if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return; const m = E.l.map; if ('SDK'.includes(ch)) for (let y = 0; y < ROWS; y++) m[y] = m[y].replace(ch, '.'); if (ch !== 'S' && m[r][c] === 'S') return tip('Den Start kannst du nur verschieben.'); m[r] = m[r].slice(0, c) + ch + m[r].slice(c + 1); };
function tip(t) { $('eTip').textContent = E.weg ? 'Speicher voll. Dieses Level überlebt das Schließen nicht.' : t || ''; }
function snap() { E.undo.push(JSON.stringify(E.l)); if (E.undo.length > 80) E.undo.shift(); }
function changed() { E.sim = new Sim(E.l); R.dirty = true; const own = T.save.own; if (E.slot < 0) { own.push(E.l); E.slot = own.length - 1; } own[E.slot] = E.l; E.weg = !T.store(); btns(); }
const proven = () => E.l.ok === sig(E.l);
function btns() { $('eUndo').disabled = !E.undo.length; $('eShare').textContent = proven() ? 'Verschicken' : 'Verschicken …'; $('eCheck').textContent = E.busy ? 'Abbrechen' : proven() ? 'Schaffbar ✓' : 'Ist das schaffbar?'; }
const free = p => { let i = 1; while (E.l.bodies.some(b => b.id === p + i)) i++; return p + i; };

// ---- opening ----
function open(level, fresh) {
  if (level || fresh) { E.l = level ? TShare.clean(level) : blank(); E.slot = -1; E.undo = []; if (level) { E.l.name = level.name.slice(0, 22) + ' (Kopie)'; } }
  T.hideAll(); T.G.mode = 'editor'; T.G.fromEd = true; $('ed').hidden = false; $('hud').hidden = $('pad').hidden = true; $('eName').value = E.l.name; E.zone = E.drag = null; $('cap').classList.remove('on'); M.want(0); A.pause(false); A.respawn(); A.near = 0;
  E.sim = new Sim(E.l); R.level(E.sim, E.l.world); R.iris = R.irisTo = 0; R.marks = []; pal(); T.layout(); tip(fresh ? 'Wische ins Bild. Fallen gibt es im dritten Reiter.' : '');
}
function openOwn(i) { E.slot = i; E.l = T.save.own[i]; E.undo = []; open(); }

// ---- palette ----
function icon(k) {
  const c = document.createElement('canvas'); c.width = c.height = 76; const g = c.getContext('2d'), w = R.world; g.scale(1.9, 1.9); g.translate(10, 14); const s = new Sim({ map: blank().map }), P = R.PAL[E.l.world], b = (o) => ({ x: 0, y: 0, w: 20, h: 20, m: 0, st: 0, dir: 1, dx: 0, skin: '', bx: 9, ...o });
  const box = (f, e) => { g.fillStyle = '#0003'; g.fillRect(2, 3, 20, 20); g.fillStyle = e; g.fillRect(0, 0, 20, 20); g.fillStyle = f; g.fillRect(0, 0, 20, 5); };
  const st = R.time; R.time = 0; g.lineWidth = 2;
  if (k === '#') box(P.top, P.tile); else if (k === 'x') { g.globalAlpha = .75; box(P.top, P.tile); g.globalAlpha = 1; g.strokeStyle = '#0e1020'; g.setLineDash([3, 3]); g.strokeRect(0, 0, 20, 20); }
  else if (k === '.') { g.save(); g.rotate(-.5); g.fillStyle = '#ff86b4'; g.fillRect(-4, 8, 22, 12); g.fillStyle = '#2fd6ff'; g.fillRect(8, 8, 11, 12); g.restore(); }
  else if (k === 'o') { g.strokeStyle = '#0e1020'; g.setLineDash([3, 3]); g.strokeRect(1, 1, 18, 18); }
  else if (k === 'S') R.troll(g, 10, 21, { face: 1 }); else if (k === 'D') { g.translate(1, 6); g.scale(.86, .86); R.door(g, b({ k: 'door' }), s); } else if (k === 'fake') { g.translate(1, 6); g.scale(.86, .86); R.door(g, b({}), s, true); }
  else if (k === '^' || k === 'pop') { R.spike(g, 0, 0, 0, 1); if (k === 'pop') { g.fillStyle = '#7a4fd0'; g.font = '900 12px system-ui'; g.fillText('↑', 5, -3); } } else if (k === 'w') R.spike(g, 0, 0, 0, .82, true);
  else if ('~T()K'.includes(k)) { const m = Array(24).fill('.'.repeat(18)); m[0] = k + '.'.repeat(17); R.world = E.l.world; R.dynTiles(g, new Sim({ map: m }), 0); R.world = w; }
  else if (k === 'guard' || k === 'nap') R.guard(g, b({ k: 'guard', st: k === 'nap' ? 3 : 0, tm: 1e9, shy: 1 }), s); else if (k === 'saw' || k === 'shy') R.body(g, b({ k: 'saw', shy: k === 'shy' }), s);
  else if (k === 'lift') R.body(g, b({ k: 'block', skin: 'plank', x: -5, w: 30, y: 6, h: 10 }), s); else if (k === 'klotz') R.body(g, b({ k: 'block', skin: 'crusher', x: -3, y: -3, w: 26, h: 26 }), s);
  else { const q = { sign: '▤', hole: '⇊', wall: '▥', door: '⇢', grav: '⇅', ctl: '⇄', kick: '⇧', dark: '☾', say: '❝' }[k]; g.fillStyle = '#0e1020'; g.font = '900 24px system-ui'; g.textAlign = 'center'; g.fillText(q, 10, 19); }
  R.time = st; return c;
}
function pal() {
  const tb = $('eTabs'), p = $('ePal'); tb.textContent = p.textContent = '';
  for (const [k, n] of TABS) { const b = T.el('button', '', n); b.setAttribute('aria-pressed', E.tab === k); b.onclick = () => { A.ui(); E.tab = k; E.zone = null; const f = TOOLS.find(t => t[0] === k); if (f) sel(f[1]); else tip(''); pal(); }; tb.append(b); }
  const wide = (t, on, f) => { const b = T.el('button', 'tool wide', t); b.setAttribute('aria-pressed', !!on); b.onclick = () => { A.ui(); f(); }; p.append(b); };
  if (E.tab === 'set') {
    const ed = f => () => { snap(); f(); changed(); pal(); };
    wide('Kulisse: ' + TLevels.WORLDS[E.l.world].name, 0, () => { snap(); E.l.world = (E.l.world + 1) % TLevels.WORLDS.length; changed(); R.level(E.sim, E.l.world); pal(); });
    wide('Sprung kippt', E.l.flip, ed(() => { E.l.flip ? delete E.l.flip : E.l.flip = 1; })); wide('Mond', E.l.gm, ed(() => { E.l.gm ? delete E.l.gm : E.l.gm = .5; })); wide('Runde Bühne', E.l.wrap, ed(() => { E.l.wrap ? delete E.l.wrap : E.l.wrap = 1; }));
    wide(E.l.tip ? 'Tipp: ' + (E.l.tip.length > 16 ? E.l.tip.slice(0, 15) + '…' : E.l.tip) : 'Tipp schreiben', E.l.tip, async () => { const t = await T.ask('Welchen Tipp bekommt, wer nicht weiterkommt? Leer lassen heißt: keiner.', E.l.tip || ''); if (t === null) return; snap(); if (t.trim()) E.l.tip = t.trim().slice(0, 70); else delete E.l.tip; changed(); pal(); });
    wide('Code & Log', 0, () => T.openReport(E.l));
    wide('Leer machen', 0, async () => { if (await T.ask('Alles abbauen? Mit dem Pfeil oben kannst du es zurückholen.', null, 'Abbauen')) { snap(); const n = E.l.name; E.l = blank(); E.l.name = n; changed(); R.level(E.sim, E.l.world); pal(); } });
  } else {
    if (E.tab === 'fal') wide('Wann: ' + WAITS[E.wait][0], 0, () => { E.wait = (E.wait + 1) % 3; pal(); });
    for (const [t, k, n] of TOOLS) if (t === E.tab) { const b = T.el('button', 'tool'); b.append(icon(k), document.createTextNode(n)); b.setAttribute('aria-pressed', E.tool === k); b.onclick = () => { A.ui(); sel(k); p.querySelectorAll('.tool').forEach(x => { if (!x.classList.contains('wide')) x.setAttribute('aria-pressed', x === b); }); }; p.append(b); }
  }
  btns();
}
function sel(k) { E.tool = k; E.zone = null; tip(E.tab === 'fal' && k !== '.' ? 'Wische dort, wo Trollchen die Falle auslöst.' : HELP[k] || ''); }

// ---- drawing on stage ----
const pos = e => [(e.clientX - R.ox) / R.s / TS, (e.clientY - R.oy) / R.s / TS];
const rect = d => { const x0 = Math.max(0, Math.min(d.a[0], d.b[0]) | 0), y0 = Math.max(0, Math.min(d.a[1], d.b[1]) | 0), x1 = Math.min(COLS - 1, Math.max(d.a[0], d.b[0]) | 0), y1 = Math.min(ROWS - 1, Math.max(d.a[1], d.b[1]) | 0); return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
const c = $('c'); let pid = null;
const paintTool = () => E.tool.length === 1 && E.tool !== '.';
function paint(a, b) { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2) || 1; for (let i = 0; i <= n; i++) { const x = Math.floor(a[0] + (b[0] - a[0]) * i / n), y = Math.floor(a[1] + (b[1] - a[1]) * i / n); if (E.tool === '.') erase(x, y); else setCh(x, y, E.tool); } E.sim = new Sim(E.l); R.dirty = true; }
function erase(x, y) {
  const inB = q => x >= Math.floor(q[0]) && x < q[0] + (q[2] || 1) && y >= Math.floor(q[1]) && y < q[1] + (q[3] || 1), L = E.l; if (L.map[y] && L.map[y][x] && L.map[y][x] !== '.') return setCh(x, y, '.');
  if (E.drag.gone) return;                        // one object per swipe, tiles without limit
  let i = L.bodies.findIndex(b => inB(b.at)); if (i >= 0) { const id = L.bodies[i].id; L.bodies.splice(i, 1); L.rules = L.rules.filter(r => !r.do.some(a => a[2] === id)); E.drag.gone = 1; return; }
  i = L.signs.findIndex(s => Math.abs(s.at[0] - x) < 2 && Math.abs(s.at[1] - y) < 1); if (i >= 0) { L.signs.splice(i, 1); E.drag.gone = 1; return; }
  i = L.rules.findIndex(r => inB(r.on.slice(1))); if (i >= 0) { L.rules.splice(i, 1); E.drag.gone = 1; }
}
c.addEventListener('pointerdown', e => {
  if (T.G.mode !== 'editor' || pid !== null) return; const p = pos(e); if (p[0] < -.3 || p[1] < -.3 || p[0] > COLS + .3 || p[1] > ROWS + .3) return; A.init(); pid = e.pointerId; try { c.setPointerCapture(pid); } catch (x) {}
  E.drag = { a: p, b: p }; if (E.tab === 'set') { pid = null; E.drag = null; return tip('Zum Bauen oben auf einen anderen Reiter.'); } snap(); if (E.tool.length === 1) paint(p, p);
});
c.addEventListener('pointermove', e => { if (e.pointerId !== pid || !E.drag) return; const p = pos(e); if (E.tool.length === 1) paint(E.drag.b, p); E.drag.b = p; });
const end = e => { if (e.pointerId !== pid) return; pid = null; const d = E.drag; E.drag = null; if (!d) return; if (e.type === 'pointercancel') { E.l = JSON.parse(E.undo.pop()); if (E.slot >= 0) T.save.own[E.slot] = E.l; E.sim = new Sim(E.l); R.dirty = true; return; } if (E.tool.length === 1) { changed(); if (paintTool()) A.f('triangle', 300 + Math.random() * 60, 0, .04, .1); } else place(d); };
c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
async function place(d) {
  const L = E.l, k = E.tool, q = rect(d), x = q[0], y = q[1], a = [Math.max(0, Math.min(17, d.a[0] | 0)), Math.max(0, Math.min(23, d.a[1] | 0))], b = [Math.max(0, Math.min(17, d.b[0] | 0)), Math.max(0, Math.min(23, d.b[1] | 0))], undo = () => { E.undo.pop(); };
  if (L.bodies.length >= 24 || L.rules.length >= 24) { undo(); return tip('Mehr passt nicht ins Bild.'); }
  const done = t => { A.button(); changed(); tip(t || ''); };
  if (E.tab === 'fal') {
    const w = WAITS[E.wait][1];
    if (!E.zone && ASK2[k]) { undo(); E.zone = q; A.ui(); return tip(ASK2[k]); }
    const on = ['zone', ...(E.zone || q)], add = (...acts) => L.rules.push({ on, do: acts });
    if (k === 'pop') add([w, 'set', q, '^']); else if (k === 'hole') add([w, 'set', q, '.']); else if (k === 'wall') add([w, 'set', q, '#']); else if (k === 'door') { if (!L.map.some(r => r.includes('D'))) { undo(); E.zone = null; return tip('Erst eine Tür bauen.'); } add([w, 'go', 'door', b, 14]); }
    else if (k === 'grav' || k === 'ctl') L.rules.push({ on, do: [[w, k]], rep: 1 }); else if (k === 'kick') L.rules.push({ on, do: [[w, 'kick', null, -27]], rep: 1 }); else if (k === 'dark') add([w, 'dark', 1]);
    else if (k === 'say') { const t = await T.ask('Was soll der Kommentator sagen?', 'Ich hätte dich gewarnt.'); if (!t) return undo(); add([w, 'say', t.slice(0, 70)]); T.say(t.slice(0, 70), 1); }
    E.zone = null; return done('Falle sitzt. Radieren: auf den Rahmen tippen.');
  }
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]) >= 1, to = far ? b : [Math.min(17, a[0] + 4), a[1]];
  if (k === 'guard' || k === 'nap') { let gy = a[1]; while (gy < 22 && !isSolid(L.map[gy + 1][a[0]])) gy++; const id = free('w'); L.bodies.push({ id, k: 'guard', at: [a[0], gy], ...(k === 'nap' ? { nap: 1 } : {}), mv: { m: 'guard', to: [to[0], gy], sp: 2.5 } }); if (k === 'nap') L.rules.push({ on: ['zone', Math.max(0, a[0] - 4), Math.max(0, gy - 4), Math.min(9, 18 - Math.max(0, a[0] - 4)), 4], do: [[0, 'wake', id]] }); }
  else if (k === 'saw' || k === 'shy') L.bodies.push({ id: free('s'), k: 'saw', at: a, ...(k === 'shy' ? { shy: 1 } : {}), mv: { m: 'patrol', to, sp: k === 'shy' ? 6 : 4 } });
  else if (k === 'lift') { const t2 = far ? b : [a[0], Math.max(0, a[1] - 5)]; L.bodies.push({ id: free('l'), k: 'block', at: [a[0], a[1], 2, 1], skin: 'lift', mv: { m: 'patrol', to: t2, sp: 3 } }); }
  else if (k === 'klotz') { const cx = Math.min(16, a[0]); let r = a[1] + 2; while (r < 23 && !isSolid((L.map[r] || '')[cx]) && !isSolid((L.map[r] || '')[cx + 1])) r++; const id = free('k'); L.bodies.push({ id, k: 'block', at: [cx, a[1], 2, 2], skin: 'crusher' }); L.rules.push({ on: ['zone', Math.max(0, cx - 1), a[1] + 2, 4, Math.max(1, r - a[1] - 2)], do: [[WAITS[E.wait][1], 'drop', id]] }); }
  else if (k === 'fake') L.bodies.push({ id: free('f'), k: 'fake', at: a });
  else if (k === 'sign') { if (L.signs.length >= 8) { undo(); return tip('Genug Schilder. Liest eh keiner.'); } const t = await T.ask('Was steht auf dem Schild?', 'Ungefährlich.'); if (!t) return undo(); L.signs.push({ at: a, t: t.slice(0, 26) }); }
  done();
}
// ---- overlay ----
const ACT = { set: { '^': 'Stacheln', '.': 'weg', '#': 'Mauer' }, go: 'Tür', grav: '⇅', ctl: '⇄', kick: '⇧', dark: 'dunkel', say: 'Spruch', drop: 'Klotz', wake: 'weckt' };
function over(g) {
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < COLS; i++) { g.moveTo(i * TS, 0); g.lineTo(i * TS, H); } for (let i = 1; i < ROWS; i++) { g.moveTo(0, i * TS); g.lineTo(W, i * TS); } g.stroke();
  const fr = (q, col, label, dash) => { g.fillStyle = col.replace('1)', '.16)'); g.fillRect(q[0] * TS, q[1] * TS, q[2] * TS, q[3] * TS); g.strokeStyle = col; g.lineWidth = 2.4; g.setLineDash(dash ? [6, 4] : []); g.strokeRect(q[0] * TS + 1, q[1] * TS + 1, q[2] * TS - 2, q[3] * TS - 2); g.setLineDash([]); if (label) { g.font = '12px T,system-ui'; g.textAlign = 'left'; const w = g.measureText(label).width + 8; g.fillStyle = col; g.fillRect(q[0] * TS, q[1] * TS, w, 14); g.fillStyle = '#0e1020'; g.fillText(label, q[0] * TS + 4, q[1] * TS + 10.5); } };
  const L = E.l, on = 'rgba(201,255,63,1)', to = 'rgba(255,134,180,1)', line = (a, b, col) => { g.strokeStyle = col; g.lineWidth = 2.4; g.setLineDash([2, 5]); g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 26, b[0], b[1]); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; };
  g.globalAlpha = E.tab === 'fal' ? 1 : .45; const mid = q => [(q[0] + (q[2] || 1) / 2) * TS, (q[1] + (q[3] || 1) / 2) * TS];
  for (const r of L.rules) { const z = r.on.slice(1), a = r.do[0], n = a[1] === 'set' ? ACT.set[a[3]] : ACT[a[1]] || ''; fr(z, on, n, 1); let t = null; if (a[1] === 'set') { t = a[2]; fr(t, to); } else if (a[1] === 'go') { t = [...a[3], 1, 1]; fr(t, to); } else if (a[1] === 'drop' || a[1] === 'wake') { const b = L.bodies.find(q => q.id === a[2]); if (b) t = b.at; } if (t) line(mid(z), mid(t), on); }
  g.globalAlpha = 1; for (const b of L.bodies) if (b.mv) line(mid(b.at), mid([...b.mv.to, b.at[2] || 1, b.at[3] || 1]), 'rgba(255,255,255,.8)');
  if (E.zone) fr(E.zone, on, 'Auslöser', 1); if (E.drag && E.tool.length > 1) { if (E.tab === 'fal' && !(E.zone && E.tool === 'door')) fr(rect(E.drag), E.zone ? to : on); else line([E.drag.a[0] * TS, E.drag.a[1] * TS], [E.drag.b[0] * TS, E.drag.b[1] * TS], '#fff'); }
  const s = E.sim; R.troll(g, s.x + 7, s.y + 18, { face: 1 });
}
function draw(dt) { R.draw({ sim: E.sim, a: 1, edit: true, signs: E.l.signs, over }, dt); }

// ---- buttons ----
$('eBack').onclick = () => { A.ui(); stopCheck(); T.G.fromEd = false; T.G.back = null; T.G.kind = 'story'; T.G.level = TLevels.LEVELS[T.G.idx = T.save.last || 0]; T.G.sim = new Sim(T.G.level); T.G.world = T.G.level.world; TMenue.werkstatt(); };
$('eUndo').onclick = () => { if (!E.undo.length) return; A.ui(); E.zone = null; E.l = JSON.parse(E.undo.pop()); $('eName').value = E.l.name; changed(); R.level(E.sim, E.l.world); pal(); tip(''); };
$('eName').oninput = () => { E.l.name = $('eName').value.slice(0, 28) || 'Ohne Namen'; if (E.slot >= 0) T.store(); };
$('eName').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
const ready = () => { if (!E.l.map.some(r => r.includes('D'))) { tip('Ohne Tür kommt keiner raus. Bau eine.'); return false; } return true; };
$('ePlay').onclick = () => { if (!ready()) return; stopCheck(); A.init(); A.ui(); T.G.fromEd = true; T.start('custom', 0, JSON.parse(JSON.stringify(E.l))); T.G.testSig = sig(E.l); };
let run = 0; function stopCheck() { run++; E.busy = false; }
async function check(weiter) {
  if (E.busy) { stopCheck(); btns(); tip(''); return; } if (!ready()) return; A.init(); E.busy = true; btns(); const my = ++run, l = JSON.parse(JSON.stringify(E.l)), s = sig(l); tip('Moment. Ich spiele es in Gedanken durch.');
  const r = await T.solve(l, n => { if (my === run) tip('Ich probiere … ' + n.toLocaleString('de-DE') + ' Stellungen'); }); if (my !== run) return; E.busy = false; tip('');
  if (r.ok) { if (sig(E.l) === s) { E.l.ok = s; changed(); } A.win(); const t = (r.ticks / HZ).toFixed(1).replace('.', ','); if (weiter === true && proven()) { btns(); if (await T.ask('Schaffbar. Mein Weg dauert ' + t + ' Sekunden.', null, 'Verschicken', 'Schließen')) schicken(); return; } if (r.valid ? await T.ask((r.tight ? 'Schaffbar, aber fies: Es geht nur mit sehr genauem Timing.' : 'Schaffbar.') + ' Mein Weg dauert ' + t + ' Sekunden.', null, 'Vormachen', 'Schließen') : (T.say('Schaffbar.', 1), false)) T.demoOf(l, T.fromProof(r.inputs.join(''))); }
  else { btns(); A.bonk(); await T.ask(r.err ? 'Mein Prüfer startet hier nicht. Spiel es selbst durch, das zählt auch.' : 'Ich habe keinen Weg gefunden. Meistens fehlt dann eine Stufe oder ein Sprung ist zu weit.\n\nGanz sicher unmöglich ist es nicht: Wenn du es selbst schaffst, zählt das auch.', null, 'OK', ''); }
  btns();
}
$('eCheck').onclick = () => check();
$('eShare').onclick = async () => { A.init(); if (!ready()) return; if (!proven()) { tip('Erst beweisen, dass es geht.'); return check(true); } schicken(); };
const schicken = () => { T.share('Ich hab dir ein Level gebaut: ' + E.l.name + '. Viel Glück.', TApp.adresse() + '#l=' + TShare.encode(E.l), null, tip); };
window.TEditor = { open, openOwn, draw, proven() { if (T.G.testSig === sig(E.l)) { E.l.ok = T.G.testSig; T.store(); } }, E };
})();
