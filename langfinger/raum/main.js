// The test room as a game: input, picture, captions. Rules in sim.js, drawings in room.js, compose.js, ghost.js, cat.js and ../js/figures.js, sound in sound.js.
import * as S from './sim.js'; import * as R from './room.js'; import * as L from './compose.js'; import * as G from './ghost.js'; import * as K from './cat.js'; import * as F from '../js/figures.js'; import { createSound } from './sound.js'; import { createMusic } from './musik.js'; import { createCastle } from './burgspiel.js'; import { feier, SECONDS, crown, countOnPaper } from './beute.js'; import { shadowClothes } from '../js/geist.js';
const $ = s => document.querySelector(s), { abs, min, max, floor, sign, sin, hypot, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search);
const canvas = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }, cv = $('#c'), g = cv.getContext('2d'), [base, b2] = canvas(), [ink, k2] = canvas(), snd = createSound(), music = createMusic();
let party = null, castle = null, w = null, mode = 'card', night = 1, geo = null, get = null, mask = null, acc = 0, last = 0, drawn = -1, queue = [], fore = { n: -1, l: {} }, VW = 0, VH = 0, D = 1, note = null, runs = 0, marks = [];
let mem = { won: false, night: 1, castle: false, visits: 0, pets: 0 }; try { mem = { ...mem, ...JSON.parse(localStorage.getItem('langfinger:raum')) }; } catch { } const keep = () => { try { localStorage.setItem('langfinger:raum', JSON.stringify(mem)); } catch { } };

function size() {
  if (night === 5) { castle.V.size(); $('#say').style.top = ''; $('#say').style.bottom = 'calc(env(safe-area-inset-bottom) + 26px)'; return; } $('#say').style.bottom = '';
  VW = innerWidth; VH = innerHeight; D = min(2, devicePixelRatio || 1); const tall = VH > VW, u = min((VW - 12) / 6, (VH - (tall ? 200 : 118)) / 5.85, 130), top = tall ? max(70, (VH - u * 5.85) * .36) : 54;
  geo = { W: Math.round(VW * D), H: Math.round(VH * D), scale: u * D, ox: (VW - 6 * u) / 2 * D, oy: (top + 5.45 * u) * D }; for (const c of [cv, base, ink]) { c.width = geo.W; c.height = geo.H; } get = L.layers(geo); drawn = -1;
  $('#say').style.top = min(VH - 62, geo.oy / D + .42 * u + 10) + 'px';
}
const metres = c => c.setTransform(geo.scale, 0, 0, geo.scale, geo.ox, geo.oy), pixels = c => c.setTransform(1, 0, 0, 1, 0, 0), screen = (x, y) => [(geo.ox + x * geo.scale) / D, (geo.oy - y * geo.scale) / D];

// ---- picture ----
const WANT = { exit: [5.4, 1.1], key: [1.25, 1.45], uhr: [.5, 1.22], hut: [5.2, 3.99] };
/** Where the count stands and what he reaches for: his feet on the floor, beside the thing, never in front of it. */
function shade() {
  const b = w.bat; if (b.k < 1 || w.ghost.mode === 'catch' || !S.handy(w)) return null; const a = w.act, to = a && (a.id === 'push' ? [w.cab.x + .56, 1.05] : a.id === 'pet' ? [w.cat.x, w.cat.y + .5] : WANT[a.id]);
  const h = b.y > 3 ? 2.5 : 2.25, side = to ? sign(to[0] - b.x) || 1 : 1, x = a && { key: 2.2, uhr: 1.4 }[a.id] || max(.8, min(5.2, b.x - side * (b.y > 3 ? .7 : .5))); return { h, x, u: h / F.FLOOR, to, side: to ? sign(to[0] - x) : 1, out: to ? min(1, a.p * a.need / .35) : 0 };
}
/** Something black on the lit part of the wall only. paint draws white on black. */
function shadow(c, paint) {
  pixels(k2); k2.globalCompositeOperation = 'source-over'; k2.fillStyle = '#000'; k2.fillRect(0, 0, geo.W, geo.H); paint(k2); pixels(k2); k2.globalCompositeOperation = 'difference'; k2.fillStyle = '#fff'; k2.fillRect(0, 0, geo.W, geo.H); k2.globalCompositeOperation = 'lighten'; k2.fillStyle = F.INK; k2.fillRect(0, 0, geo.W, geo.H);
  k2.globalCompositeOperation = 'destination-in'; k2.drawImage(mask, 0, 0); pixels(c); c.globalCompositeOperation = 'multiply'; c.drawImage(ink, 0, 0); c.globalCompositeOperation = 'source-over'; metres(c);
}
const mistaken = () => w.ghost.pet > 0 && w.cat?.at === 'cabT' && !w.cat.to;
function room(t) { // wall, light and shadow: 30 times a second are enough
  const c = b2; pixels(c); c.fillStyle = '#090818'; c.fillRect(0, 0, geo.W, geo.H); mask = L.compose(c, { ...geo, world: w, ...get(w) }); metres(c);
  R.door(c, w.ghost.in ? 0 : w.ghost.T < w.r.warn ? 1 - w.ghost.T / w.r.warn : 0); R.moonPane(c, w.moon.on ? 1 : w.extras ? clamp(1 - w.moon.wait / 2, 0, 1) : 0); const s = shade();
  if (mistaken()) shadow(c, x => { x.setTransform(geo.scale * 1.5, 0, 0, geo.scale * 1.5, geo.ox + (w.cat.x + sign(S.lantern(w).x - w.cat.x)) * geo.scale, geo.oy - 1.95 * geo.scale); K.catShadow(x, { t, col: '#fff' }); });
  else if (s) shadow(c, x => { x.setTransform(geo.scale * s.u, 0, 0, geo.scale * s.u, geo.ox + s.x * geo.scale, geo.oy - s.h * geo.scale); F.count(x, '#fff', '#000', { sway: t * 2, mood: w.seen > .1 ? 'oh' : 'grin', open: w.seen > .1 ? 1.3 : 1, look: s.to ? [s.side * .8, -.3] : [0, 0], arm: s.to && { out: s.out, side: s.side, x: (s.to[0] - s.x) / s.u * s.out, y: (s.h - s.to[1]) / s.u, grip: s.out } }); shadowClothes(x, '#fff', '#000', ['hut', 'uhr'].filter(i => w.got[i])); });
  R.ceilLamp(c, w.on.ceil, { pull: w.act?.id === 'ceil' ? 1 : 0 }); R.deskLamp(c, w.on.desk); const th = (id, n, z) => { if (w.got[n]) return; const jig = w.act?.id === n ? sin(w.t * 34) * .05 : 0; F.thing(c, id, R.PLACE[n][0] + jig * .3, -R.PLACE[n][1], { s: z, rot: jig }); };
  if (w.cab.x > 2.2) th('stern', 'key', 1.1); th('uhr', 'uhr', .9); th('hut', 'hut', .9); if (s?.to && s.out === 1 && w.act.id === 'hut') { c.fillStyle = F.INK; F.fist(c, s.to[0], -s.to[1], s.u * .7, s.side); }
}
const ring = (x, y, r, p, col, lw = .05) => { g.lineCap = 'round'; for (const [c, l] of [[F.INK, lw + .04], [col, lw]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, -PI / 2, -PI / 2 + PI * 2 * p); g.stroke(); } };
function text(s, x, y, z, col = F.CREAM) { g.font = `${z}px Lang, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * .28; g.strokeStyle = F.INK; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
function bubble(s, x, y) { g.font = '.27px Lang, system-ui, sans-serif'; const b = g.measureText(s).width / 2 + .16; x = clamp(x, b + .05, 5.95 - b); g.beginPath(); g.roundRect(x - b, y - .24, b * 2, .48, .2); g.fillStyle = F.CREAM; g.strokeStyle = F.INK; g.lineWidth = .05; g.stroke(); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = F.INK; g.fillText(s, x, y + .01); }
function draw() {
  const t = floor(w.t * 12) / 12, n = floor(w.t * 30); if (n !== drawn) { drawn = n; room(t); } pixels(g); g.drawImage(base, 0, 0); metres(g);
  const b = w.bat, safe = !S.lit(w), o = b.k >= 1 && R.PERCH[b.at] || [0, 0], bx = b.x + o[0], by = b.y + o[1] + (b.k >= 1 && S.catHere(w, 'cabT') && b.at === 'cabT' ? .5 : 0), danger = w.ghost.in || w.ghost.T < w.r.warn, st = S.stations(w);
  if (danger && w.r.see && w.ghost.mode !== 'catch') { const n = floor(w.t * 4); if (n !== fore.n) fore = { n, l: S.ahead(w) }; }
  if (w.ghost.mode !== 'catch') for (const id in st) if (id !== b.at) { const [x, y] = st[id], bad = danger && (w.r.see ? fore.l[id] >= .5 : S.lit(w, { x, y })), good = danger && w.r.see && !bad; g.beginPath(); g.arc(x, -y, good ? .11 + .025 * sin(w.t * 6) : .055, 0, 7); g.lineWidth = .05; g.strokeStyle = F.INK; g.stroke(); g.fillStyle = bad ? F.RED : danger ? '#b9a6ff' : F.CREAM; g.globalAlpha = danger ? 1 : .6; g.fill(); g.globalAlpha = 1; }
  const c = w.cat; if (c) { const dir = c.to ? sign(({ cabT: w.cab.x, under: 4.6, cabR: w.cab.x + .85 })[c.to] - c.from[0]) || 1 : 1, pose = c.to ? 'jump' : c.purr ? note?.cat ? 'talk' : 'purr' : w.t - c.last < .8 ? 'meow' : c.up > 0 ? 'stand' : 'sit'; g.save(); g.translate(c.x, -c.y); g.scale(dir, 1); K.cat(g, { t, pose, blink: t % 4 < .1 ? 1 : 0, look: [clamp(Math.round((bx - c.x) * dir * 5) / 5, -1, 1), clamp(Math.round((c.y + .35 - by) * 3) / 5, -1, 1)], lit: S.lit(w, { x: c.x, y: c.y + K.HEAD }) }); g.restore(); }
  if (c && !c.to && !w.friend && !c.purr && !w.ghost.in) { const s = .1, x = c.x, y = -c.y - 1 - .05 * sin(w.t * 5); F.outlined(g, () => { g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.6, y, x - s, y - s, x, y - s * .3); g.bezierCurveTo(x + s, y - s, x + s * 1.6, y, x, y + s); }, F.RED, .02, .02); }
  const h = w.ghost; if (h.in) {
    const l = S.lantern(w), p = h.plan[0], stop = h.pet > 0 || p && abs(p[0] - h.x) < .02 || h.wait > 0, mood = h.mode === 'catch' ? 'catch' : h.pet > 0 ? 'sweet' : w.seen > .08 ? 'sus' : 'calm', a = { t, mood, walk: stop || h.mode === 'catch' ? 0 : 1, tilt: stop ? 0 : .12, lit: S.lit(w, { x: h.x, y: 1 }), lanternOn: h.lit, hand: [Math.round((l.x - h.x) * h.dir * 50) / 50, -S.LANTERN.y - G.HANG] };
    g.save(); g.beginPath(); g.rect(0, -5.4, 6, 6); g.clip(); g.translate(h.x, 0); g.scale(h.dir, 1); G.ghost(g, a); G.lantern(g, a); g.restore();
    const hx = clamp(h.x, .5, 5.5); if (h.mode === 'catch') bubble('Hab ich dich, Schatten!', hx, -2.45); else if (h.pet > 0) bubble('Ach, Miez.', hx, -2.4); else if (w.seen > .08) { ring(hx, -2.35, .27, clamp(w.seen / w.r.seen, 0, 1), F.RED, .07); text('?', hx, -2.34, .4); }
  }
  const e = S.offer(w); if (h.mode === 'catch') { const f = clamp(1 - h.wait / S.RULE.caught, 0, 1), side = h.dir, tx = h.x + side * .95, ty = 1.05; for (let i = 0; i < 3; i++) { g.globalAlpha = (1 - f) * .5; F.bat(g, bx + (5.35 - bx) * f - i * .1, -(by + (3 - by) * f), .75, { flap: sin(w.t * 40), mood: 'oh', dim: true, rim: F.LILAC }); } g.globalAlpha = 1; g.fillStyle = F.INK; g.save(); g.translate(tx, -ty); g.rotate(sin(w.t * 26) * .15); g.scale(1.1 * (1 - f * .4), 1.1 * (1 - f * .4)); F.batShape(g, sin(w.t * 30)); g.restore(); } // he shakes the shadow, the bat gets away
  else F.bat(g, bx, -by, .75, { flap: b.k < 1 ? sin(w.t * 40) : sin(t * 5) * .3, dim: safe, rim: safe ? F.LILAC : F.CREAM, mood: w.seen > .1 ? 'oh' : 'smirk', blink: t % 3.7 < .1 });
  if (w.act) ring(bx, -by, .52, w.act.p, F.GOLD, .07); else if (e && !e.dark) { g.globalAlpha = .55 + .4 * sin(w.t * 7); ring(bx, -by, .5 + .04 * sin(w.t * 7), 1, F.GOLD, .04); g.globalAlpha = 1; }
  for (const m of marks) { const a = w.t - m.t; g.globalAlpha = clamp(1.6 - a * 1.4, 0, 1); if (m.id === 'meow') text('Miau!', m.x, -m.y - .3 * a, .36); else F.thing(g, m.id === 'key' ? 'stern' : m.id, m.x + (bx - m.x) * clamp(a * 3, 0, 1), -m.y - (by - m.y) * clamp(a * 3, 0, 1), { s: 1.2 - a * .4 }); g.globalAlpha = 1; } marks = marks.filter(m => w.t - m.t < 1.1);
  g.setTransform(D, 0, 0, D, 0, 0); hud(g, w, geo.ox / D + 20, max(30, (geo.oy - 5.45 * geo.scale) / D - 26)); if (party) feier(g, VW, VH, D, party.id, party.t, party.had);
}
/** Lives and what she has got back. */
function hud(g, w, x0 = 24, y = 34) { for (let i = 0; i < 3; i++) { g.globalAlpha = i < w.lives ? 1 : .22; F.bat(g, x0 + i * 32, y, 25, {}); } (night === 5 ? ['key', 'hut', 'uhr', 'monokel'] : ['key', 'hut', 'uhr']).forEach((n, i) => { if (night === 5 && n === 'key' && w.did.open) return; g.globalAlpha = w.got[n] ? 1 : .28; F.thing(g, n === 'key' ? 'stern' : n, x0 + 108 + i * 32, y, { s: 34 }); }); g.globalAlpha = 1;
}

// ---- words below the room: only what is needed next, and only until somebody got out once ----
const RIDDLES = ['Was schwer ist, steht selten zufällig da.', 'Das Dunkle wandert, wenn das Helle geht. Wandere mit.', 'Er sucht Ohren. Ich habe auch welche.', 'Wer etwas nimmt, den hört man. Wer wartet, den nicht.', 'Zweimal schaut nur, wer beim ersten Mal nichts sah.'];
const tell = (s, d = 2.6, cat = false) => { note = { s, until: w.t + d, cat }; };
function words() {
  if (w.ghost.in && w.seen > .1 && w.ghost.mode !== 'catch') return 'Raus aus dem Licht!';
  if (note && w.t < note.until) return note.s; if (w.ghost.mode === 'catch' || w.ghost.pet > 0) return ''; note = null; const h = w.ghost, at = w.bat.at, o = S.offer(w); if (mem.won && w.night !== 1) return '';
  if (h.in && w.night === 1) return fore.l[at] < .5 ? 'Schön still bleiben.' : 'Ein lila Punkt bleibt dunkel. Flieg hin.'; if (h.in && w.visits <= 2) return h.lit ? 'Wandert der Schatten, wander mit.' : 'Er macht erst die Lampe aus.'; if (!h.in && h.T < w.r.warn) return w.r.see === 99 ? fore.l[at] < .5 ? 'Er kommt! Hier bist du sicher.' : 'Er kommt! Flieg zu einem lila Punkt.' : 'Er kommt! Such dir einen dunklen Platz.'; if (h.in) return '';
  const light = w.on.ceil; if (!light) return at === 'cord' ? 'Tippen: Licht an.' : w.visits ? 'Weg ist er. Mach wieder Licht.' : 'Wisch zur Lampenschnur in der Mitte.';
  if (w.act) return ''; if (w.cab.at === 'A') return at === 'cabR' ? 'Tippen: Dein Schatten schiebt.' : 'Hinter dem Schrank steckt etwas. Flieg rechts daneben.';
  if (!w.got.key) return at === 'key' ? 'Tippen: Dein Schatten greift.' : 'Der Schlüssel! Flieg hin.'; return at === 'door' && o ? 'Tippen: aufschließen.' : 'Mit dem Schlüssel zur Tür. Oder erst noch Beute?';
}
let shown = ''; const caption = () => { const s = mode === 'play' ? words() : ''; if (s !== shown) $('#say').textContent = shown = s; };

function hear() {
  for (const e of w.events) { const at = n => R.PLACE[n];
    if (['hop', 'land', 'nohands', 'huh', 'caught', 'miez', 'out', 'meow', 'moon', 'lost', 'drop'].includes(e.e)) snd.play(e.e); if (e.e === 'enter' || e.e === 'leave') snd.play('door'); if (e.e === 'catup') snd.play('mrr');
    if (e.e === 'start') snd.play(e.id === 'push' ? 'push' : e.id === 'ceil' || e.id === 'desk' ? 'click' : 'grab'); if (e.e === 'nohands') tell('Im Dunkeln hast du keine Hände.');
    if (e.e === 'done') { if (['uhr', 'hut'].includes(e.id)) { party = { id: e.id, t: 0, had: ['hut', 'uhr'].filter(i => i !== e.id && w.got[i]) }; if (!music.shot('beute')) snd.play('got'); } if (e.id === 'key') { snd.play('got'); marks.push({ id: e.id, t: w.t, x: at(e.id)[0], y: at(e.id)[1] }); } if (['key', 'uhr', 'hut'].includes(e.id)) tell(e.still ? 'Im Mondlicht hört er nichts.' : 'Das hat er gehört!', 2); if (e.id === 'push') tell('Das hat gerumpelt!', 1.6); if (e.id === 'pet') { mem.pets++; keep(); if (mem.pets > 1) tell('Die Katze flüstert: „' + RIDDLES[(mem.pets - 2) % RIDDLES.length] + '“', 5, true); else tell('Sie schnurrt. Einmal wird sie dir helfen.', 3.4); } }
    if (e.e === 'meow') { marks.push({ id: 'meow', t: w.t, x: clamp(w.cat.x, .5, 5.5), y: w.cat.y + .8 }); if (!w.ghost.in) tell('Das Miauen lockt ihn an!', 2.2); } if (e.e === 'moon') tell('Der Mond! In seinem Licht nimmst du lautlos.', 3.4); if (e.e === 'rescue') { snd.play('meow'); tell('Die Katze lenkt ihn ab!', 2.4); } if (e.e === 'stop' || e.e === 'tick') snd.play(e.e); if (e.e === 'caught') music.shot('erwischt'); if (e.e === 'past') tell('Puh. Er geht vorbei.', 2); if (e.e === 'tidy') tell('Er räumt auf.', 2.2);
    if (e.e === 'takeback') tell(e.id === 'key' ? 'Er hängt den Schlüssel zurück.' : e.id === 'hut' ? 'Puh! Er hat nur den Hut erwischt.' : 'Er holt sich die Uhr zurück.', 2.8); if (e.e === 'out' && w.ghost.mode !== 'catch') tell('Licht aus. Jetzt nimmt er die Laterne.', 2); }
  if (w.over) { const won = w.over === 'won', n = ['hut', 'uhr'].filter(i => w.got[i]).length; if (won) { snd.play('won'); mem.won = true; mem.night = max(mem.night, min(4, w.night + 1)); keep(); music.shot('sieg'); } setTimeout(() => card(won ? 'Entwischt!' : 'Dreimal erwischt', won ? `${Math.round(w.t)} Sekunden, ${n === 2 ? 'mit Hut und Uhr' : n ? w.got.hut ? 'mit dem Hut' : 'mit der Uhr' : 'ohne Beute'}, ${w.lives === 3 ? 'nie erwischt' : w.lives === 2 ? 'einmal erwischt' : 'zweimal erwischt'}.` : 'Er sieht dich nur im Licht. Der Schrank wirft einen Schatten, und der wandert mit seiner Laterne.', false, won ? min(4, w.night + 1) : w.night), won ? 500 : 900); mode = 'end'; }
}

// ---- shell ----
let picked = 1; const NEW = ['Ein gutes Versteck hält den ganzen Besuch.', 'Er geht bis zur Wand. Die Schatten wandern.', 'Mit Katze und Mondlicht.', 'Für Könner: Er ist schnell und schaut manchmal zweimal.'];
function begin(n, go = false) { night = n; party = null; $('#card').hidden = true; document.activeElement?.blur(); if (n === 5) { mode = 'play'; size(); castle.begin({ seed: +q.get('seed') || (Date.now() + runs++ * 7919) % 1e9 | 1, go }); return; } size(); w = S.createWorld({ seed: +q.get('seed') || (Date.now() + runs++ * 7919) % 1e9 | 1, night, extras: S.NIGHTS[night - 1].extras }); marks = []; note = null; queue = []; fore = { n: -1, l: {} }; acc = 0; drawn = -1; mode = 'play'; $('#card').hidden = true; document.activeElement?.blur(); }
function pick(n) { picked = n; for (const b of document.querySelectorAll('#nights button')) b.setAttribute('aria-pressed', +b.dataset.n === n); $('#new').textContent = NEW[n - 1]; $('#go').textContent = `Nacht ${n} spielen`; }
function card(h, t, back = false, n = night) { mode = 'card'; $('#castle').textContent = castle.saved && !back ? 'Weiter, wo du warst' : mem.castle ? 'Noch einmal ins Schloss' : 'Ins Schloss'; $('#castle').classList.add('gold'); $('#card h1').textContent = h; $('#text').textContent = t; $('#rule').hidden = true; $('#back').hidden = !back; pick(min(4, n === 5 ? clamp(mem.night, 1, 4) : n)); $('#card').hidden = false; }
const pause = () => { if (mode === 'play') card('Pause', 'Im Licht hat dein Schatten Hände, aber der Geist sieht dich. Im Dunkeln bist du sicher.', true); };
$('#go').onclick = () => begin(picked); $('#castle').onclick = () => begin(5, !!castle.saved && $('#back').hidden); $('#stop').onclick = () => night === 5 ? castle.input({ stop: true }) : queue.push({ stop: true }); for (const b of document.querySelectorAll('#nights button')) b.onclick = () => pick(+b.dataset.n); $('#back').onclick = () => { mode = 'play'; $('#card').hidden = true; }; $('#menu').onclick = pause;
$('#mute').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); snd.mute(on); };
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { snd.start(); if (snd.ctx) music.load(snd.ctx, snd.out); }, { capture: true }); const put = i => night === 5 ? castle.input(i) : party ? party.t = max(party.t, party.t > 1.4 ? SECONDS - .25 : 0) : queue.push(i);
let touch = null; cv.addEventListener('pointerdown', e => { if (touch) return; touch = { id: e.pointerId, x: e.clientX, y: e.clientY, done: false }; });
addEventListener('pointermove', e => { if (!touch || touch.done || e.pointerId !== touch.id) return; const dx = e.clientX - touch.x, dy = touch.y - e.clientY; if (hypot(dx, dy) > 24) { touch.done = true; put({ swipe: [dx, dy] }); } }); // the hop starts while the finger still moves
addEventListener('pointerup', e => { if (!touch || e.pointerId !== touch.id) return; const { x, y, done } = touch; touch = null; if (done) return; if (night === 5) { const id = castle.busy ? null : castle.near(x, y); castle.input(id && id !== castle.w.bat.at ? { go: id } : { tap: true }); return; } let best = null, d = 34; const st = S.stations(w); for (const id in st) { const [a, b] = screen(...st[id]), r = hypot(a - x, b - y); if (r < d) { d = r; best = id; } } put(best && best !== w.bat.at ? { go: best } : { tap: true }); });
addEventListener('pointercancel', () => { touch = null; });
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'Escape') return pause(); if (mode !== 'play') return; if (KEYS[e.key]) { e.preventDefault(); put({ swipe: KEYS[e.key] }); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); put({ tap: true }); } else if (e.key === 'u') put({ stop: true }); });
document.addEventListener('visibilitychange', () => { snd.pause(document.hidden); if (document.hidden) pause(); }); addEventListener('resize', size);
function frame(now) {
  requestAnimationFrame(frame); const dt = min(.1, (now - last) / 1000); last = now; if (document.hidden) return; const cw = night === 5 ? castle.w : w; $('#stop').hidden = !(mode === 'play' && cw?.got.uhr && !party && !(night === 5 && castle.busy)); $('#stop').disabled = !cw?.wound || cw.stop > 0; $('#stop').classList.toggle('on', cw?.stop > 0);
  if (night === 5) { const s = castle.frame(dt, mode === 'play'); const say = mode === 'play' ? s : ''; if (say !== shown) $('#say').textContent = shown = say; return; }
  if (mode === 'play' && party) { if (party.t < 1 && party.t + dt >= 1) snd.play('haha'); party.t += dt; if (party.t > SECONDS) party = null; } else if (mode === 'play') { acc += dt; while (acc >= S.DT && mode === 'play' && !party) { acc -= S.DT; S.step(w, queue.shift() || {}); hear(); } }
  const h = w.ghost, n = h.in ? 1 : h.T < w.r.warn ? .75 : clamp(1 - h.T / 12, 0, .7); snd.quiet(music.ready); music.mix({ low: w.stop ? .15 : mode === 'play' ? 1 : .7, graf: mode === 'play' && !w.stop && S.lit(w) ? 1 : 0, geist: w.stop || w.seen > .08 || mode !== 'play' ? 0 : n, voll: w.act && !['ceil', 'desk', 'pet'].includes(w.act.id) ? .5 : 0, x: h.in ? h.x / 3 - 1 : 1 }); snd.frame(n, h.in ? h.x / 3 - 1 : 1, mode === 'play' && h.mode !== 'catch' && !(w.seen > .08), mode === 'play' && w.cat?.purr > 0); draw(); caption();
}
castle = createCastle({ cv, snd, music, mem, keep, ended: (won, t) => { mode = 'end'; setTimeout(() => card(won ? 'Entwischt!' : 'Erwischt!', t), won ? 700 : 900); } }); castle.hud = (g, w) => hud(g, w); pick(clamp(mem.night, 1, 4));
w = S.createWorld({ seed: 3 }); w.on.ceil = true; w.bat = { ...w.bat, at: 'cabR', x: 2.25, y: 1 }; size(); document.fonts?.load?.('20px Lang');
window.raum = { S, castle, music, get night() { return night; }, get w() { return w; }, get mode() { return mode; }, begin, send: i => queue.push(i), draw }; requestAnimationFrame(t => { last = t; frame(t); });
