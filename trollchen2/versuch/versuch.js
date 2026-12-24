// Trial: overworld in ink, underworld as scratch art. Falling through the pit leads down, the toilet leads up.
(function () {
'use strict';
const { Sim, TS, W, H, HZ, PW, PH } = TSim, P = STIFT, A = TAudio, M = MUSIK, { rr } = P, $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d');
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches, mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const G = { downs: 0, cut: -9, phase: 'play', where: 'oben', sim: null, acc: 0, t: 0, deaths: 0, falls: 0, sock: 0, beenDown: false, flew: false, met: false, shake: 0, parts: [], said: new Set(), marks: [], tips: 0 };
let S = 1, OX = 0, OY = 0, Q = 2, dpr = 1, art = {}, mask = null, tmp = null, sprites = {}, trail = null;

// ---- tally: OLD strokes were there before, every fall below adds one ----
const OLD = 8, MAX = 20;
function stroke(i) { const q = Math.floor(i / 5), k = i % 5, x = 84 + q * 26, w = Math.sin(i * 12.9) * 1.6; return k === 4 ? [[x - 4, 107 + w], [x + 21, 91 - w]] : [[x + k * 5 + w * .5, 90 + w], [x + k * 5 - w * .5, 108 - w]]; }
function tally() { const n = Math.min(MAX, OLD + G.downs), t = P.TH[3], fresh = (G.t - G.cut) / .16; for (let i = OLD; i < n; i++) { let [a, b] = stroke(i); if (i === OLD + G.downs - 1) { const k = cl(fresh); if (k <= 0) continue; b = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; if (G.t - G.cut < 1.2) glow(a[0], 99, 24, t.hint); } P.line([a, b], 2.2, false, G.t - G.cut < 1.2 && i === n - 1 ? t.hint : t.eye); } if (OLD + G.downs > MAX) P.text('usw.', 189, 107, 17, t.eye); }

// ---- baked pictures ----
const solid = (l, c, r) => c < 0 || c > 17 || r > 23 ? true : r < 0 ? l.map[0][c] === '#' : l.map[r][c] === '#';
function runs(l, f) {                            // exposed edges as long lines: top, bottom, left, right
  for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let a = 0; a < 24; a++) { let s = -1; for (let b = 0; b <= 24; b++) { const c = dr ? b : a, r = dr ? a : b, ok = c < 18 && r < 24 && solid(l, c, r) && !solid(l, c + dc, r + dr) && c + dc >= 0 && c + dc < 18; if (ok && s < 0) s = b; if (!ok && s >= 0) { const e = b, y = a + (dr + dc > 0 ? 1 : 0); f(dr ? [[s * TS, y * TS], [e * TS, y * TS]] : [[y * TS, s * TS], [y * TS, e * TS]], dr, dc); s = -1; } } }
}
function spikes(l, th) { for (let r = 0; r < 24; r++) for (let c = 0; c < 18; c++) if (l.map[r][c] === '^') { const x = c * TS, y = r * TS + TS, a = [[x + 1, y], [x + 7, y - 12], [x + 10, y - 21], [x + 13, y - 11], [x + 19, y]]; P.fill(a, th.eye); if (P.D === 1) P.fill([[x + 10, y - 21], [x + 13, y - 11], [x + 19, y], [x + 12, y]], th.K); P.line(P.wob(a, .4, false), P.D === 1 ? 1.4 : .8, false, P.D === 1 ? th.K : th.sky); } }
function bakeOben() {
  const l = WELTEN.OBEN, c = mk(W * Q, H * Q), x = c.getContext('2d'); x.scale(Q, Q); const t = P.use(x, 1, 4711);
  x.fillStyle = t.sky; x.fillRect(0, 0, W, H); for (let i = 0; i < 22; i++) P.brush([[rr(-20, 330), rr(4, 220)], [0, 0]].map((q, k, a) => k ? [a[0][0] + rr(20, 70), a[0][1] - rr(3, 12)] : q), rr(1, 2.4), false, '#17505e');
  P.fill(P.wob(P.ell(262, 118, 78, 78, 60), .7), t.moon); for (const [a, b, r] of [[232, 96, 13], [286, 140, 19], [262, 74, 7], [240, 150, 6]]) { P.fill(P.wob(P.ell(a, b, r, r * .7), .5), '#a9d3c6'); P.brush(P.ell(a, b, r, r * .7).slice(16, 30), 1.6); }
  P.clip(P.ell(262, 118, 78, 78, 60), () => { x.fillStyle = '#0e1020'; x.beginPath(); x.arc(262, 118, 82, 0, 7); x.moveTo(238 + 88, 98); x.arc(238, 98, 88, 0, 7); x.fill('evenodd'); });
  P.fill(P.wob([[-9, 262], [46, 222], [106, 250], [176, 194], [236, 242], [306, 200], [370, 250], [370, 480], [-9, 480]], 2), t.far); for (const [a, b] of [[46, 222], [176, 194], [306, 200]]) { const q = [[a, b], [a + 12, b + 30], [a + 5, b + 54], [a + 26, b + 98], [a + 62, b + 60]]; P.fill(P.wob(q, 1.4), '#22285f'); for (let i = 0; i < 7; i++) P.brush([[a - 2 - i, b + 12 + i * 9], [a - 12 - i * 3, b + 22 + i * 10]], rr(1.2, 2.4), false, '#22285f'); }
  P.fill(P.wob([[-9, 322], [56, 286], [126, 318], [206, 276], [286, 316], [370, 288], [370, 480], [-9, 480]], 2), t.mid); for (let i = 0; i < 26; i++) { const a = rr(0, 350), b = rr(322, 470); P.brush([[a, b], [a + rr(10, 24), b + rr(8, 20)]], rr(1, 2.2), false, '#362d73'); }
  // black ground, the light comes from the moon
  for (let r = 0; r < 24; r++) for (let q = 0; q < 18; q++) if (l.map[r][q] === '#') { x.fillStyle = t.ground; x.fillRect(q * TS - .3, r * TS - .3, TS + .6, TS + .6); }
  runs(l, (e, dr, dc) => { const m = P.wob(e, .8, false, 9); if (dr < 0) { P.brush(m, 6.5, false, t.edge); for (let a = e[0][0] + 6; a < e[1][0] - 6; a += rr(8, 20)) P.brush([[a, e[0][1] + rr(7, 14)], [a + rr(4, 12), e[0][1] + rr(9, 26)]], rr(1.2, 2.4), false, '#56608e'); } else P.brush(m, dc ? 3.6 : 2, false, dc ? '#8fa0cc' : '#56608e'); });
  spikes(l, t);
  // the giveaway: neon scratches around the hole and at the edge of the pit
  for (let i = 0; i < 26; i++) { const a = 201 + rr(0, 38), b = rr(425, 474), n = rr(6, 26); P.line([[a, 480 - rr(0, 6)], [a + (a - 220) * .1, 480 - n - (i % 4 ? 0 : 26)]], rr(.7, 1.8), false, ['#2fd6ff', '#22e0b0', '#d08bff', '#8dff6a'][i % 4]); void b; }
  for (const [a, b] of [[133, 352], [136, 360], [131, 366], [303, 356], [307, 364]]) P.line([[a, b], [a + 9, b - 7]], 1.3, false, '#2fd6ff');
  return c;
}
function bakeUnten() {
  const l = WELTEN.UNTEN, c = mk(W * Q, H * Q), x = c.getContext('2d'); x.scale(Q, Q); const t = P.use(x, 3, 1207); x.fillStyle = t.K; x.fillRect(0, 0, W, H);
  // air: scratches that swirl around the shaft
  const col = [t.sky, t.mid, '#2f7bff', '#d08bff']; for (let i = 0; i < 900; i++) { const a = rr(0, W), b = rr(0, H), c0 = Math.floor(a / TS), r0 = Math.floor(b / TS); if (solid(l, c0, r0)) continue; const an = Math.sin(a * .012 + 1) + Math.cos(b * .014) * 1.1, n = rr(8, 30); x.globalAlpha = rr(.25, .6); P.line([[a, b], [a + Math.cos(an) * n, b + Math.sin(an) * n]], rr(.6, 1.7), false, col[Math.floor(b / 125) % 4]); } x.globalAlpha = 1;
  // things others left on the walls
  const say = (s, a, b, z, r, c1) => { x.save(); x.translate(a, b); x.rotate(r); x.lineWidth = 5; x.strokeStyle = t.K; x.font = z + 'px H'; x.textAlign = 'left'; x.strokeText(s, 0, 0); P.text(s, 0, 0, z, c1); x.restore(); };
  say('HIER IST NICHTS', 226, 92, 17, -.08, t.eye); say('doch', 268, 111, 16, .1, t.sock); say('KLO', 86, 292, 22, -.05, t.hint); P.brush([[92, 300], [80, 312], [70, 322]], 5, false, t.hint); P.brush([[70, 311], [68, 324], [81, 323]], 4, false, t.hint); say('HORST HAT FREI', 178, 290, 16, .05, '#9fb4ff'); say('BITTE NICHT KRATZEN', 84, 178, 15, -.04, t.eye);
  for (let i = 0; i < OLD; i++) P.brush(stroke(i), 3, false, t.eye);
  // fish bones, because it is a cave
  const f = [[250, 188], [262, 184], [274, 183], [286, 185], [298, 190]]; P.brush(f, 4, false, t.eye); for (let i = 0; i < 4; i++) P.brush([[256 + i * 10, 176 + i], [259 + i * 10, 194 + i]], 3, false, t.eye); P.brush([[298, 190], [309, 182], [306, 198], [298, 190]], 3, false, t.eye); P.brush(P.ell(243, 189, 9, 8, 14), 3, true, t.eye); P.fill(P.ell(241, 187, 2, 2, 8), t.eye);
  for (let r = 0; r < 24; r++) for (let q = 0; q < 18; q++) if (l.map[r][q] === '#') { x.fillStyle = t.ground; x.fillRect(q * TS - .3, r * TS - .3, TS + .6, TS + .6); }
  runs(l, (e, dr, dc) => { const n = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) / 5; for (let i = 0; i < n; i++) { const u = (i + R0()) / n, a = e[0][0] + (e[1][0] - e[0][0]) * u, b = e[0][1] + (e[1][1] - e[0][1]) * u, d = rr(8, 26); P.line([[a - dc * 5, b - dr * 5], [a - dc * d + rr(-7, 7), b - dr * d + rr(-7, 7)]], rr(.7, 1.9), false, t.far); } P.brush(P.wob(e, .8, false, 8), dr < 0 ? 8 : 5, false, t.edge); });
  return c;
}
const R0 = () => P.R();
function bakeGlow() { const c = mk(W * Q, H * Q), x = c.getContext('2d'); x.scale(Q, Q); const t = P.use(x, 3, 99); spikes(WELTEN.UNTEN, t); return c; }
// Actors are drawn three times with a slightly different hand, so that the lines breathe
function spr(key, w, h, ax, ay, f) { const me = key[0] === '@', k = P.D + key + (me ? P.fig : CALM ? 0 : Math.floor(G.t * 7) % 3); let s = sprites[k]; if (!s) { const keep = P.D; s = sprites[k] = mk(w * Q, h * Q); const x = s.getContext('2d'); x.scale(Q, Q); x.translate(ax, ay); P.use(x, keep, me ? 4242 : 31 + k.length * 7 + (k.charCodeAt(k.length - 1) * 97)); f(); } return s; }
function put(x, y, key, w, h, ax, ay, f, o = {}) { const d = P.D, s = spr(key, w, h, ax, ay, f); P.use(g, d); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.sx || 1) * (o.flip ? -1 : 1), o.sy || 1); if (o.a != null) g.globalAlpha = o.a; g.drawImage(s, -ax, -ay, w, h); if (o.after) o.after(); g.restore(); }

// ---- scratching free ----
function newMask() { mask = mk(W * Q, H * Q); mask.getContext('2d').scale(Q, Q); tmp = mk(W * Q, H * Q); trail = null; }
function scratchAt(x, y, n, r) { const m = mask.getContext('2d'); m.lineCap = 'round'; m.strokeStyle = '#fff'; const an = Math.sin(x * .013) * 1.2 - .7; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, d = an + (Math.random() - .5) * .7, l = 7 + Math.random() * 15, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; m.lineWidth = 2 + Math.random() * 4.5; m.beginPath(); m.moveTo(px - Math.cos(d) * l, py - Math.sin(d) * l); m.lineTo(px + Math.cos(d) * l, py + Math.sin(d) * l); m.stroke(); } }
let hiss = 0;
function follow(s) { const x = s.x + PW / 2, y = s.y + PH / 2; if (!trail) { trail = [x, y]; scratchAt(x, y, 40, 46); return; } const d = Math.hypot(x - trail[0], y - trail[1]); if (d < 5) return; const k = Math.min(12, Math.ceil(d / 5)); for (let i = 1; i <= k; i++) scratchAt(trail[0] + (x - trail[0]) * i / k, trail[1] + (y - trail[1]) * i / k, 6, 54); trail = [x, y]; if (A.ctx && A.sfx && G.t - hiss > .07) { hiss = G.t; A.nz(A.ctx.currentTime, .045, 'bandpass', 2200 + Math.random() * 2600, 3, .16, A.fx); } }

// ---- narrator ----
let cap = null;
function say(t, once = t) { if (once && G.said.has(once)) return; G.said.add(once); cap = { s: t, t: G.t, d: 1.7 + t.length * .055 }; $('say').textContent = t; }
const wrap = (s, z, w) => { g.font = z + 'px H'; const o = ['']; for (const q of s.split(' ')) { const n = o[o.length - 1] + (o[o.length - 1] ? ' ' : '') + q; if (g.measureText(n).width > w && o[o.length - 1]) o.push(q); else o[o.length - 1] = n; } return o; };
function drawCap() {
  if (!cap) return; const k = G.t - cap.t; if (k > cap.d) { cap = null; return; } const under = G.where === 'unten', z = 20, L = wrap(cap.s, z, 300); P.use(g, under ? 3 : 1, cap.s.length * 131 + 7); const t = P.TH[P.D]; g.save(); g.globalAlpha = Math.min(1, (cap.d - k) * 5);
  if (!under) { const w = Math.max(...L.map(s => g.measureText(s).width)) + 24, h = L.length * 22 + 14; g.translate(10, 10); if (k < .1 && !CALM) g.scale(.8 + k * 2, .8 + k * 2); P.fill([[5, 6], [w + 5, 4], [w + 6, h + 5], [3, h + 6]], t.K); P.shape(P.rect(0, 0, w, h), t.box, 2.6, .7, 20); L.forEach((s, i) => P.text(s, 12, 24 + i * 22, z, t.K)); }
  else { for (const pass of [0, 1]) { let n = Math.floor(k * 34), y = 32; for (const s of L) { g.font = z + 'px H'; g.textAlign = 'left'; let x = 180 - g.measureText(s).width / 2; for (const c of s) { if (n-- <= 0) break; g.save(); g.translate(x, y + Math.sin(x * 1.7) * 1.6); g.rotate(Math.sin(x * 2.3) * .07); if (!pass) { g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = t.K; g.strokeText(c, 0, 0); } else { g.fillStyle = t.eye; g.fillText(c, 0, 0); } g.restore(); x += g.measureText(c).width; } y += 23; } } }
  g.restore();
}

// ---- flow ----
function hud() { const u = G.where === 'unten'; document.body.classList.toggle('under', u); $('name').textContent = u ? 'Nerüt Iewz' : 'Zwei Türen'; $('info').textContent = (G.deaths === 1 ? '1 Sturz' : G.deaths + ' Stürze') + (G.sock ? ' · ' + G.sock + (G.sock === 1 ? ' Socke' : ' Socken') : ''); }
function begin(where, x, y) { G.where = where; G.phase = 'play'; G.sim = new Sim(where === 'oben' ? WELTEN.OBEN : WELTEN.UNTEN); if (x != null) { G.sim.x = x; G.sim.y = y; } if (G['has' + where]) takeSock(G.sim); G.acc = 0; trail = null; const s = G.sim; s.px = s.x; s.py = s.y; if (M.where !== where || M.silent) M.go(where, x != null ? 8 : 0); hud(); }
const takeSock = s => { for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i] === 'K') s.setTile(i, '.'); };
function reset(where) { Object.assign(G, { downs: 0, cut: -9, deaths: 0, falls: 0, sock: 0, beenDown: false, met: false, marks: [], parts: [], rocket: null, bang: null, hasoben: false, hasunten: false, tips: 0 }); G.said.clear(); cap = null; $('end').hidden = true; newMask(); begin(where); if (where === 'unten') { G.beenDown = true; G.sim.vy = 200; say('Hallo? Hörst du mich noch?'); } }
function puff(x, y, n, c, v = 90) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = v * (.3 + Math.random()); G.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 30, t: 0, l: .35 + Math.random() * .4, c: c[i % c.length] }); } }
const BANG = ['PIKS!', 'AUTSCH!', 'PIEKS!'];
function events(s) {
  const up = G.where === 'oben', x = s.x + PW / 2, y = s.y + PH;
  for (const e of s.ev) switch (e[0]) {
    case 'jump': A.jump(); G.sq = -.6; if (!up) scratchAt(x, y, 8, 40); break;
    case 'land': if (e[1] > 90) { A.land(e[1]); G.sq = Math.min(1, e[1] / 460); puff(x, y, 4, up ? ['#d3efe2'] : ['#2fd6ff', '#d08bff'], 40); if (!up) { scratchAt(x, y, Math.min(60, e[1] / 8), 40 + e[1] / 12); if (e[1] > 300) { G.shake = 5; say('Hier war ich noch nie. Geh du vor.'); } } } break;
    case 'bonk': A.bonk(); if (!up) scratchAt(x, s.y, 14, 34); break;
    case 'cookie': A.cookie(); G.sock++; G['has' + G.where] = true; say(up ? 'Eine Socke. Eine.' : 'Die zweite Socke! Also doch ein Paar.'); puff(x, s.y, 10, ['#e58bd0', '#f4fff9']); hud(); break;
    case 'fakedoor': A.paper(); puff(e[1], e[2], 16, ['#8f86c4', '#0e1020', '#e4eeea'], 120); say('Pappe. Aber stabil.'); A.speak('teleport'); break;
    case 'move': if (e[2] === 'steg') { A.button(); G.steg = G.t; } break;
    case 'die': died(s); break;
    case 'win': up ? won() : flush(s); break;
  }
  s.ev.length = 0;
}
function died(s) {
  if (G.where === 'oben' && s.cause === 'fall') return dive(s);
  G.deaths++; G.phase = 'dead'; G.pt = 0; G.shake = 10; const x = s.x + PW / 2, y = s.y + 8; A.died(); puff(x, y, 20, G.where === 'oben' ? ['#5fb562', '#0e1020', '#f4fff9'] : ['#8dff6a', '#e9f6ff', '#d08bff'], 150); G.bang = { x: Math.max(70, Math.min(290, x)), y: Math.max(70, y - 36), t: G.t, s: BANG[G.deaths % 3], a: (Math.random() - .5) * .3 }; if (G.where === 'oben') G.marks.push([x, y]); else { scratchAt(x, y, 70, 74); G.downs++; G.cut = G.t + .28; const [a] = stroke(Math.min(MAX - 1, OLD + G.downs - 1)); scratchAt(a[0], 99, 26, 22); if (A.ctx && A.sfx) M.V.scratch(A.ctx.currentTime + .28, 0, .13, A.fx); }
  if (G.where === 'oben') { if (G.deaths === 1) say('Unten ist nichts. Glaub mir.'); else if (G.deaths === 3) say('Die Kratzer am Rand? Altersbedingt.'); else A.speak('death_1'); } else if (G.downs % 2) say(['Da führt jemand eine Liste.', 'War das wichtig, was da gerade kaputtging?', 'Die Wand reicht noch eine Weile.', 'Deine Kratzer sind noch da. Immerhin.'][(G.downs >> 1) % 4], 'u' + G.downs);
  hud(); navigator.vibrate?.(20);
}
function dive(s) { G.phase = 'dive'; G.pt = 0; G.from = s.x + PW / 2; G.beenDown = true; G.vis = s; cap = null; A.grav(false); M.stop(); A.f('sawtooth', 520, 38, .8, .16); if (!mask) newMask(); for (let i = 0; i < 12; i++) scratchAt(190, i * 10, 10, 34); }
function flush(s) { G.phase = 'up'; G.pt = 0; G.vis = s; say('Ist das dein Ernst?'); A.cookie(); setTimeout(() => { if (G.phase === 'up') { A.grav(true); M.stop(); if (A.ctx && A.sfx) A.nz(A.ctx.currentTime, 1.3, 'bandpass', 500, .8, .5, A.fx, 2600); } }, 650); }
function won() { G.phase = 'won'; G.pt = 0; A.win(); puff(330, 330, 40, ['#c9ff3f', '#7a4fd0', '#f4fff9'], 190); setTimeout(() => A.speak('win'), 300); }
$('tip').onclick = () => { wake(); const T = G.where === 'oben' ? ['Auch eine falsche Tür öffnet etwas.', 'Rauf zur Papptür. Oder einfach geradeaus rennen.'] : ['Wo du warst, bleibt es hell. Stacheln leuchten von selbst.', 'Durch das Loch in der Mitte, dann nach links zum Klo.']; say(T[Math.min(1, G.tips++)], null); };
$('re').onclick = () => { wake(); if (G.phase === 'play') begin(G.where); };
$('snd').onclick = () => { wake(); const on = !A.music; for (const k of ['music', 'sfx', 'voice']) A.set(k, on); $('sndw').style.opacity = on ? 1 : 0; };
$('again').onclick = $('goUp').onclick = () => { wake(); reset('oben'); }; $('goDown').onclick = () => { wake(); reset('unten'); };

// ---- drawing ----
function actor(s, a, dt) {
  const x = s.px + (s.x - s.px) * a + PW / 2, y = s.py + (s.y - s.py) * a + PH; G.sq = (G.sq || 0) * Math.exp(-dt * 13); let q = G.sq; if (!s.ground) q -= Math.min(.32, Math.abs(s.vy) / 1300);
  const run = s.ground && Math.abs(s.vx) > 25, st = run ? [0, 1, 0, -1][Math.floor(G.t * 13) % 4] : 0, blink = (G.t % 3.3) < .1, fear = !s.ground && s.vy > 260, key = '@t' + st + (s.ground ? 'g' : 'a') + (blink ? 'b' : '') + (fear ? 'f' : '');
  let lx = 1, ly = .1; if (s.idle > 300) { lx = 0; ly = 0; } if (!s.ground) ly = s.vy > 0 ? .8 : -.7;
  put(x, y, key, 48, 48, 24, 40, () => P.troll({ step: st, shut: blink, fear, mouth: s.ground ? 0 : 'o', up: s.ground ? 0 : s.vy > 0 ? -1 : 1 }), { flip: s.face < 0, sx: 1 + q * .3, sy: 1 - q * .3, after: blink ? null : () => P.pupils(lx, ly) });
}
const glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, c + '77'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
function paintOben(s, a, dt, who) {
  P.use(g, 1); g.drawImage(art.oben, 0, 0, W, H); const t = P.TH[1];
  for (const m of G.marks) { P.line([[m[0] - 4, m[1] - 4], [m[0] + 4, m[1] + 4]], 2.2, false, t.acc); P.line([[m[0] + 4, m[1] - 4], [m[0] - 4, m[1] + 4]], 2.2, false, t.acc); }
  const steg = s.body('steg'); if (!steg.gone) put(140, 340, 'steg', 172, 30, 6, 6, () => { const p = P.shape(P.rect(0, 0, 160, 15), t.fake, 0, .7, 12); P.clip(p, () => { P.fill(P.rect(-4, 9, 170, 9), t.K); for (let i = 0; i < 160; i += 8) P.brush([[i, 1], [i + 4, 8], [i + 8, 1]], .9, false, t.K); }); P.brush(p, 2.4, true, t.K); P.brush([[0, 0], [160, 0]], 4, false, t.edge); });
  const papp = s.body('papp'); if (!papp.gone) put(90, 280, 'papp', 40, 40, 20, 34, () => { P.door(t.fake); P.line([[-6, -22], [5, -19]], 1, false, t.K); }, { rot: Math.sin(G.t * 1.7) * .02 });
  glow(330, 328, 40, t.door); put(330, 340, 'door', 40, 40, 20, 34, () => P.door(t.door), { sy: 1 + Math.sin(G.t * 3) * .02 });
  if (!G.hasoben) put(210, 271 + Math.sin(G.t * 3) * 2.5, 'sock', 40, 40, 16, 20, () => P.sock(t.sock), { rot: Math.sin(G.t * 2) * .15 });
  if (who) actor(s, a, dt);
}
function paintUnten(s, a, dt, who) {
  const t = P.TH[3], q = tmp.getContext('2d'), px = s.x + PW / 2, py = s.y + 9; g.fillStyle = t.K; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = .1; g.drawImage(art.unten, 0, 0, W, H); g.restore();
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, tmp.width, tmp.height); q.drawImage(mask, 0, 0); if (who) { q.setTransform(Q, 0, 0, Q, 0, 0); const r = q.createRadialGradient(px, py, 12, px, py, 50); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(px - 50, py - 50, 100, 100); q.setTransform(1, 0, 0, 1, 0, 0); } q.globalCompositeOperation = 'source-in'; q.drawImage(art.unten, 0, 0); g.drawImage(tmp, 0, 0, W, H);
  P.use(g, 3); g.drawImage(art.glow, 0, 0, W, H); tally();
  if (G.met) put(280, 359, 'horst', 70, 52, 35, 46, () => P.horst()); const bl = (G.t % 4.1) < .14, ex = Math.max(-1, Math.min(1, (px - 280) / 70)), ey = Math.max(-1, Math.min(1, (py - 332) / 70)); if (!bl) for (const m of [-4, 5]) { g.fillStyle = t.eye; g.beginPath(); g.arc(280 + m, 333.5, G.met ? 3.2 : 4.4, 0, 7); g.fill(); g.fillStyle = t.K; g.beginPath(); g.arc(280 + m + ex * 1.7, 333.5 + ey * 1.7, 1.6, 0, 7); g.fill(); }
  glow(70, 342, 46, t.door); if (G.phase !== 'up') put(70, 360, 'klo', 66, 66, 34, 60, () => P.toilet());
  if (!G.hasunten) { glow(250, 290, 18, t.sock); put(250, 291 + Math.sin(G.t * 3) * 2.5, 'sock', 40, 40, 16, 20, () => P.sock(t.sock), { rot: Math.sin(G.t * 2) * .15 }); }
  if (who) actor(s, a, dt);
}
function rocket(x, y, r, rider) { put(x, y, 'fly' + (rider ? 1 : 0), 90, 130, 42, 80, () => P.toilet({ fire: P.rr(0, 1), rider: rider ? () => { const c = 9; P.shift(c, -9, () => P.troll({ mouth: 'tongue' })); } : 0 }), { rot: r }); }
function word() { const b = G.bang; if (!b) return; const k = G.t - b.t; if (k > .8) { G.bang = null; return; } const under = G.where === 'unten', t = P.use(g, under ? 3 : 1, 77); g.save(); g.translate(b.x, b.y); g.rotate(b.a); const z = CALM ? 1 : k < .08 ? k / .08 * 1.2 : 1 + Math.max(0, .16 - k) * 2; g.scale(z, z); g.globalAlpha = Math.min(1, (.8 - k) * 6); g.font = '34px T'; const w = g.measureText(b.s).width / 2 + 16; if (!under) { const p = []; for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI, r = i % 2 ? .78 : 1.1 + P.R() * .22; p.push([Math.cos(a) * w * r, Math.sin(a) * 33 * r]); } P.fill(p.map(q => [q[0] + 4, q[1] + 6]), t.K); P.fill(p, t.hint); P.brush(p, 3, true); P.text(b.s, 0, 12, 34, t.K, 'T', 'center'); } else { for (let i = 0; i < 46; i++) { const a = P.R() * 6.283, r = P.rr(.8, 1.3); P.line([[Math.cos(a) * w * r, Math.sin(a) * 30 * r], [Math.cos(a) * w * (r + .35), Math.sin(a) * 30 * (r + .35)]], P.rr(1, 3), false, [t.sky, t.sock, t.hint][i % 3]); } g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = t.K; g.textAlign = 'center'; g.strokeText(b.s, 0, 12); P.text(b.s, 0, 12, 34, t.eye, 'T', 'center'); } g.restore(); }
P.shift = (x, y, f) => { const c = P.ctx(); c.save(); c.translate(x, y); f(); P.pupils(.7, .2); c.restore(); };
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, cl = k => Math.max(0, Math.min(1, k));
function seam(y, n) { for (let i = 0; i < n; i++) { const x = Math.random() * W, l = 8 + Math.random() * 46; P.line([[x, y + 5], [x + (Math.random() - .5) * 14, y - l]], .8 + Math.random() * 2.4, false, ['#2fd6ff', '#22e0b0', '#d08bff', '#8dff6a', '#e9f6ff'][i % 5]); } g.fillStyle = P.TH[3].K; g.fillRect(-9, y, W + 18, 8); }
function draw(dt) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); const under = G.where === 'unten'; g.fillStyle = under ? '#07070d' : '#0e1020'; g.fillRect(0, 0, innerWidth, innerHeight); G.shake = Math.max(0, G.shake - dt * 28); const sh = CALM ? 0 : G.shake;
  g.save(); g.translate(OX, OY); g.scale(S, S); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh); const s = G.sim, a = G.phase === 'play' ? G.acc : 1;
  if (G.phase === 'dive') {
    const k = ease(cl(G.pt / 1.15)), off = k * H; g.save(); g.translate(0, -off); paintOben(G.vis, 1, 0, false); g.translate(0, H); G.where = 'unten'; paintUnten(G.dummy, 1, 0, false); g.restore(); if (k > 0 && k < 1) { P.use(g, 3); seam(H - off, 60); }
    const x = G.from + (197 - G.from) * k, y = 470 - k * 440, lower = y > H - off, st = P.use(g, lower ? 3 : 1); for (let i = 0; i < 9; i++) { const q = x + (Math.random() - .5) * 44, e = y - 24 - Math.random() * 50; P.line([[q, e], [q, e - 20 - Math.random() * 40]], 1.4, false, lower ? st.sky : st.edge); } P.use(g, lower ? 3 : 1); put(x, y, '@fall', 48, 48, 24, 40, () => P.troll({ fear: 1, mouth: 'o', up: -1 }), { sy: 1.2, sx: .9, rot: Math.sin(G.pt * 9) * .15, after: () => P.pupils(.2, .9) });
  } else if (G.phase === 'up') {
    const k = ease(cl((G.pt - .75) / 1.5)), off = (1 - k) * H, u = cl((G.pt - .75) / 1.5); g.save(); g.translate(0, -off); paintOben(G.dummy2, 1, 0, false); g.translate(0, H); paintUnten(G.vis, 1, 0, false); g.restore(); if (k > 0 && k < 1) { P.use(g, 3); seam(H - off, 60); }
    const j = G.pt < .75 ? (Math.random() - .5) * 3 : 0, x = 70 + ease(u) * 248 + j, y = 360 - Math.sin(u * 1.5708) * 170 + j, lower = y > H - off; P.use(g, lower ? 3 : 1); if (G.pt < .55) { put(x, y, 'sit', 90, 130, 42, 80, () => P.toilet({ rider: () => P.shift(9, -9, () => P.troll({ mouth: 'tongue' })) })); } else rocket(x, y, .28 * Math.sin(u * 3.14), true);
  } else { under ? paintUnten(s, a, dt, G.phase !== 'dead') : paintOben(s, a, dt, G.phase !== 'dead' && G.phase !== 'won'); if (G.rocket) { const r = G.rocket; r.t += dt; P.use(g, 1); rocket(318 + r.t * 30, 190 - r.t * r.t * 420 - r.t * 60, .28 - r.t * .3, false); if (r.t > 1.1) G.rocket = null; } }
  for (let i = G.parts.length; i--;) { const p = G.parts[i]; p.t += dt; if (p.t > p.l) { G.parts.splice(i, 1); continue; } p.vy += 260 * dt; const x = p.x, y = p.y; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.t / p.l; P.line([[x - p.vx * .03, y - p.vy * .03], [p.x, p.y]], 3, false, p.c); g.globalAlpha = 1; }
  word(); drawCap(); if (G.phase === 'won') { const k = cl((G.pt - .55) * 3); g.fillStyle = '#0e1020'; g.beginPath(); g.rect(0, 0, W, H); g.arc(330, 328, Math.max(0, (1 - k) * 480), 0, 7, true); g.fill(); }
  g.restore(); P.use(g, G.where === 'unten' ? 3 : 1, 5); g.save(); g.translate(OX, OY); g.scale(S, S); g.drawImage(under ? art.frame3 : art.frame1, -6, -6, W + 12, H + 12); g.restore();
}
function bakeFrame(d) { const c = mk((W + 12) * Q, (H + 12) * Q), x = c.getContext('2d'); x.scale(Q, Q); x.translate(6, 6); const t = P.use(x, d, 17); const p = P.wob(P.rect(1, 1, W - 2, H - 2), .9, true, 18); x.fillStyle = t.K; x.beginPath(); x.rect(-6, -6, W + 12, H + 12); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill('evenodd'); P.brush(p, d === 1 ? 2.6 : 4, true, d === 1 ? t.edge : t.line); return c; }

// ---- last page ----
function page() {
  const c = $('page'), vw = Math.min(innerWidth - 20, 440), h = Math.min(innerHeight - 150 - 40, vw * 1.5), w = Math.max(230, Math.min(vw, h / 1.42)), z = Math.min(3, dpr * 1.2); c.width = w * z; c.height = w * 1.42 * z; c.style.width = w + 'px'; c.style.height = w * 1.42 + 'px'; const x = c.getContext('2d'); x.scale(w * z / 390, w * z / 390); const t = P.use(x, 1, 21), HH = 554;
  x.fillStyle = t.page; x.fillRect(0, 0, 390, HH); let p = [[6, 6], [384, 6], [384, 372], [6, 336]];
  P.clip(p, () => { x.fillStyle = t.acc; x.fillRect(0, 0, 390, 380); for (let a = 0; a < 6.28; a += .13) { const s = rr(150, 200); P.fill([[195 + Math.cos(a + .02) * s, 250 + Math.sin(a + .02) * s], [195 + Math.cos(a) * 600, 250 + Math.sin(a) * 600], [195 + Math.cos(a + rr(.03, .07)) * 600, 250 + Math.sin(a + .05) * 600]], t.far); } x.save(); x.translate(190, 372); x.scale(10.4, 10.4); P.troll({ mouth: 'tongue' }); P.pupils(.8, .2); x.restore(); }); P.brush(P.wob(p, .8, true, 16), 5, true);
  x.save(); x.translate(20, 70); x.rotate(-.05); x.font = '70px T'; x.lineJoin = 'round'; x.strokeStyle = t.K; x.lineWidth = 13; const head = G.beenDown ? 'WO WARST DU?' : 'NA ALSO.'; if (G.beenDown) x.font = '58px T'; x.strokeText(head, 0, 0); x.fillStyle = t.hint; x.fillText(head, 0, 0); x.restore();
  const box = (s, a, b, right) => { x.font = '17px H'; const q = x.measureText(s).width + 20, l = right ? a - q : a; P.use(x, 1); P.shape(P.rect(l, b, q, 29), t.box, 2.4, .6, 20); P.text(s, l + 10, b + 20.5, 17, t.K); };
  const l = [[6, 350], [186, 367], [186, 548], [6, 548]], r = [[198, 368], [384, 386], [384, 548], [198, 548]]; P.clip(l, () => { x.fillStyle = t.sky; x.fillRect(0, 340, 200, 220); x.fillStyle = t.K; x.fillRect(0, 524, 200, 40); P.brush([[0, 524], [190, 524]], 5, false, t.edge); x.save(); x.translate(138, 524); x.scale(2.7, 2.7); P.door(t.door); x.restore(); x.save(); x.translate(56, 524); x.scale(2.4, 2.4); P.troll(); P.pupils(1, 0); x.restore(); for (let i = 0; i < G.sock; i++) { x.save(); x.translate(88 + i * 13, 440 + i * 6); x.rotate(.2 + i * .3); P.sock(t.sock); x.restore(); } }); P.brush(P.wob(l, .8, true, 14), 4, true);
  P.clip(r, () => { if (G.beenDown) { const u = P.use(x, 3, 51); x.fillStyle = u.K; x.fillRect(190, 360, 200, 200); for (let i = 0; i < 170; i++) { const a = rr(0, 6.283), q = rr(62, 170), n = rr(8, 40); P.line([[292 + Math.cos(a) * q, 470 + Math.sin(a) * q], [292 + Math.cos(a) * (q + n), 470 + Math.sin(a) * (q + n)]], rr(.6, 2.2), false, [u.sky, u.far, u.mid, '#d08bff'][Math.floor(a / 1.58)]); } x.save(); x.translate(G.met ? 292 : 284, 516); x.scale(1.75, 1.75); if (G.met) { P.horst(); for (const m of [-4, 5]) { P.fill(P.ell(m, -25.5, 3.2, 3.2, 14), u.eye); P.fill(P.ell(m - 1, -25.5, 1.6, 1.6, 10), u.K); } } else P.toilet(); x.restore(); } else { x.fillStyle = t.mid; x.fillRect(190, 360, 200, 200); x.fillStyle = t.K; x.fillRect(190, 510, 60, 50); x.fillRect(330, 510, 60, 50); for (let i = 0; i < 40; i++) P.line([[254 + rr(0, 72), 552], [254 + rr(0, 72), 548 - rr(10, 70)]], rr(.8, 2.4), false, ['#2fd6ff', '#22e0b0', '#d08bff', '#8dff6a'][i % 4]); P.text('?', 290, 480, 74, t.hint, 'T', 'center'); } }); P.use(x, 1); P.brush(P.wob(r, .8, true, 14), 4, true);
  box(G.deaths ? (G.deaths === 1 ? '1 Sturz.' : G.deaths + ' Stürze.') : 'Kein Sturz.', 12, 372); box(G.beenDown ? G.met ? 'Horst will nicht darüber reden.' : 'Da unten war noch jemand.' : 'Da unten war übrigens nichts.', 380, 514, 1); $('end').hidden = false; $('end').scrollTop = 0; $('say').textContent = head;
}

// ---- choice of figure and hook ----
const SAVE = 'trollchen2:versuch', open = () => !$('end').hidden || !$('wahl').hidden; try { const o = JSON.parse(localStorage.getItem(SAVE)) || {}; P.fig = o.fig != null ? o.fig % 3 : 1; M.song = o.song % 3 || 0; } catch (e) { P.fig = 1; }
function face(c, i) { const z = Math.min(3, dpr), w = 96, h = 100, x = c.getContext('2d'), keep = P.fig; c.width = w * z; c.height = h * z; x.scale(z, z); P.use(x, 1, 4242); P.fig = i; x.translate(i ? 46 : 51, 92); x.scale(2.6, 2.6); P.troll({}); P.pupils(.8, .1); P.fig = keep; }
function choose() { $('wahl').hidden = false; $('wahl').scrollTop = 0; document.body.classList.remove('under'); document.querySelectorAll('[data-fig]').forEach(b => { b.classList.toggle('sel', +b.dataset.fig === P.fig); b.setAttribute('aria-pressed', +b.dataset.fig === P.fig); face(b.firstElementChild, +b.dataset.fig); }); marks(); }
function marks() { document.querySelectorAll('[data-song]').forEach(b => { const on = +b.dataset.song === M.song; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); $('hear').textContent = M.where === 'unten' ? 'Jetzt: unten. Oben anhören' : 'Jetzt: oben. Unten anhören'; try { localStorage.setItem(SAVE, JSON.stringify({ fig: P.fig, song: M.song })); } catch (e) {} }
document.querySelectorAll('[data-fig]').forEach(b => b.onclick = () => { wake(); P.fig = +b.dataset.fig; sprites = {}; A.jump(); choose(); });
document.querySelectorAll('[data-song]').forEach(b => b.onclick = () => { wake(); M.song = +b.dataset.song; M.go(M.where); marks(); });
$('hear').onclick = () => { wake(); M.go(M.where === 'unten' ? 'oben' : 'unten'); marks(); };
$('los').onclick = () => { wake(); $('wahl').hidden = true; M.silent = true; reset('oben'); };
$('pick').onclick = () => { wake(); $('end').hidden = true; M.go('oben'); choose(); };

// ---- input ----
const held = { keys: 0, touch: 0, mouse: 0 }, pads = [...document.querySelectorAll('.key')], KEYS = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4 };
const show = () => { const v = held.touch | held.mouse; pads.forEach(p => p.classList.toggle('on', !!(v & p.dataset.k))); };
const hit = (x, y) => { let b = 0, d = 30; for (const p of pads) { const r = p.getBoundingClientRect(), q = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (q < d) { d = q; b = +p.dataset.k; } } return b; };
const touch = e => { if (open()) { held.touch = 0; if (e.type === 'touchstart') wake(); return show(); } if (e.type === 'touchstart') { wake(); if (document.body.classList.contains('keyb')) { document.body.classList.remove('keyb'); layout(); } } let v = 0; for (const t of e.touches) if (!t.target.closest?.('button')) v |= hit(t.clientX, t.clientY); if (!e.target.closest?.('button') && e.cancelable) e.preventDefault(); held.touch = v; show(); };
for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(t, touch, { passive: false });
for (const t of ['pointerdown', 'pointermove', 'pointerup']) document.addEventListener(t, e => { if (e.pointerType !== 'mouse') return; if (t === 'pointerdown') wake(); held.mouse = t !== 'pointerup' && e.buttons & 1 && !document.body.classList.contains('keyb') && !e.target.closest?.('button') ? hit(e.clientX, e.clientY) : 0; show(); });
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = KEYS[e.code]; if (k && !open()) { e.preventDefault(); if (!e.repeat) { wake(); held.keys |= k; if (!document.body.classList.contains('keyb')) { document.body.classList.add('keyb'); layout(); } } } else if (e.code === 'KeyR') $('re').click(); });
addEventListener('keyup', e => { if (KEYS[e.code]) held.keys &= ~KEYS[e.code]; }); const drop = () => { held.keys = held.touch = held.mouse = 0; show(); }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { drop(); if (A.ctx) document.hidden ? A.ctx.suspend() : A.ctx.resume(); }); addEventListener('contextmenu', e => e.preventDefault());
let woke = false; function wake() { A.init(); if (!woke && A.ctx) { woke = true; for (const c of ['teleport', 'death_1', 'win']) A.load(c); M.go(M.where); } }

function layout() {
  const vw = innerWidth, vh = innerHeight, kb = document.body.classList.contains('keyb'), land = !kb && vw > vh * 1.15; document.body.classList.toggle('land', land); const st = parseFloat(getComputedStyle($('hud')).top) || 0, sb = parseFloat(getComputedStyle($('pad')).bottom) || 0, top = land ? 6 + st : 60 + st, bot = land ? 8 + sb : kb ? 18 : 134 + sb;
  dpr = Math.min(3, devicePixelRatio || 1); S = Math.max(.4, Math.min((vw - 12) / W, (vh - top - bot) / H)); OX = (vw - W * S) / 2; OY = top + Math.max(0, (vh - top - bot - H * S) / 2); cv.width = vw * dpr; cv.height = vh * dpr; cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  const q = Math.max(1, Math.min(2.4, S * dpr)); if (Math.abs(q - Q) > .05 || !art.oben) { Q = q; sprites = {}; const old = mask; art = { oben: bakeOben(), unten: bakeUnten(), glow: bakeGlow(), frame1: bakeFrame(1), frame3: bakeFrame(3) }; newMask(); if (old) mask.getContext('2d').drawImage(old, 0, 0, W, H); }
  if (!$('end').hidden) page();
}
addEventListener('resize', () => { if (art.oben) layout(); });
let last = 0;
function frame(n) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000 || 0); last = n; if (open()) return; G.t += dt; const s = G.sim;
  if (G.phase === 'play') {
    G.acc = Math.min(12, G.acc + dt * HZ); while (G.acc >= 1 && G.phase === 'play') { G.acc--; s.px = s.x; s.py = s.y; s.step(held.keys | held.touch | held.mouse); if (s.ev.length) events(s); }
    if (G.where === 'unten' && G.phase === 'play') { follow(s); const x = s.x + 7, y = s.y + 9; if (!G.met && Math.hypot(x - 280, y - 345) < 74) { G.met = true; scratchAt(280, 338, 90, 46); say('Horst?! Er sagt, er hat frei.'); A.thud(); } else if (y > 230) say('Da sind Augen. Ich sag nur, was ich seh.'); if (x < 130 && y > 300) say('Das ist kein Ausgang. Das ist ein Klo.'); }
    if (G.where === 'oben' && G.phase === 'play') { if (s.x > 95 && s.y > 250 && !G.beenDown) say('Das Loch ist nur ein Loch.'); if (s.t >= 60 && G.deaths === 0 && !G.beenDown) say('Beide Türen sind echt. Sagt der, der sie gemalt hat.'); }
    A.near = G.where === 'oben' ? Math.max(0, 1 - Math.hypot(330 - s.x, 330 - s.y) / 120) : 0;
  } else { G.pt += dt;
    if (G.phase === 'dead' && G.pt > .5) { begin(G.where); A.respawn(); }
    else if (G.phase === 'dive' && G.pt > 1.15) { begin('unten'); G.sim.y = 26; G.sim.py = 26; G.sim.vy = 380; say('Hallo? Hörst du mich noch?'); }
    else if (G.phase === 'up' && G.pt > 2.25) { begin('oben', 305, 172); G.rocket = { t: 0 }; G.sim.vy = -120; say('Da bist du ja. Ich hab überall gesucht. Fast.'); }
    else if (G.phase === 'won' && G.pt > 1.25) page(); }
  if (!open()) draw(dt);
}
window.V = { G, held, begin, reset, page };
A.onCaption = (t) => say(t, null);
if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.body.classList.add('keyb');
const load = document.fonts ? Promise.all(['20px T', '20px H'].map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve();
load.then(() => { G.dummy = new Sim(WELTEN.UNTEN); G.dummy2 = new Sim(WELTEN.OBEN); for (const d of [G.dummy, G.dummy2]) { d.px = d.x; d.py = d.y; } layout(); choose(); begin('oben'); requestAnimationFrame(frame); });
})();
