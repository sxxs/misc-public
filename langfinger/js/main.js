// The shell: title, pause, caught, won, the clock, hints without words, saving. Rules live in sim.js, the picture in view.js.
import { HOUSE } from './house.js'; import { createWorld, step, quant, snapshot, inReach, DT } from './sim.js'; import { createView } from './view.js'; import { createAudio } from './audio.js';
import { createInput } from './input.js'; import { BOX, showPlan, outSVG, bedSVG, gemSVG, coffinSVG } from './plan.js'; import { NIGHTS, CASTLE } from './nights.js'; import { portrait } from './figures.js';
export const VERSION = '0.4.0';
const $ = s => document.querySelector(s), q = new URLSearchParams(location.search), KEY = 'langfinger:v2', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- saved: settings, the fastest night, what the player has learned, the night that was left -----------
const NEW = () => ({ mute: false, music: 'bass', best: null, can: {}, night: null, out: 0, got: {}, open: false }); // got: the clothes he has back, open: the whole castle
let save = NEW(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { save.mute = s.mute === true; if (s.music === 'ruhig') save.music = 'ruhig'; if (s.best > 0) save.best = Math.min(360, s.best); if (s.can && typeof s.can === 'object') save.can = s.can; if (s.night?.snap && typeof s.night.snap === 'object') save.night = s.night; save.out = s.out | 0; if (s.got && typeof s.got === 'object') for (const n of NIGHTS) if (s.got[n.id]) save.got[n.id] = 1; save.open = s.open === true || !s.got && s.best > 0; /* whoever has won before needs no lessons */ } } catch { }
const store = () => { if (!demo) try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

const view = createView($('#wall'), $('#ink'), { low: q.has('low'), calm }), snd = createAudio();
let w, les = null, slow = 0, first = 0, phase = 'title', acc = 0, last = 0, after = 0, rec, forced = null, play = null, friend = null, room = 'kammer', fair = true, demo = false, clockShown = '';
const input = createInput({ view, world: () => w, ready: () => phase === 'play' && !w.over && !play, soon: () => phase === 'zoom', first: () => { snd.start(); if (!input.woken) { input.woken = true; snd.music(save.music); snd.mute(save.mute); } }, kind: k => document.body.classList.toggle('pointer', k === 'mouse'), ping });
document.body.classList.toggle('pointer', matchMedia('(hover:hover) and (pointer:fine)').matches);
function ping(x, y) { const d = document.createElement('i'); d.className = 'ping'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.append(d); setTimeout(() => d.remove(), 360); }

// ---- time: one second is one minute, from midnight; at six it is over with the dark ------------------------
const minutes = s => Math.min(360, Math.floor(s)), two = v => String(v).padStart(2, '0'), said = m => `${m / 60 | 0}\u00a0Uhr${m % 60 ? '\u00a0' + two(m % 60) : ''}`;
const roomAt = p => HOUSE.rooms.find(r => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 - .2 && p.y <= r.y1 + .1)?.id;

// ---- a world begins --------------------------------------------------------------------------------------------
function begin(from, at, nt = null) {
  w = createWorld({ from, room: at, night: nt }); les = nt; if (w.les) at = w.les.room; view.wear(NIGHTS.filter(n => save.got[n.id]).map(n => n.id)); lesson.pale = 0; $('#clock').hidden = !!w.les; rec = { night: nt, from: from ? JSON.parse(JSON.stringify(from)) : null, room: at || null, n: 0, in: [], tap: [] }; acc = 0; after = 0; forced = null; play = null; room = at || 'kammer'; lesson.key = null; lesson.nope = -1e4; slow = 5; first = from || at && nt !== 0 ? 0 : 1e-3;
  input.reset(w); view.resize(); view.still(w); snd.pause(false);
}
/** The night as it can be taken up again: what hangs on hooks and sits in locks stays, the rest is on the board. */
const night = () => { const s = JSON.parse(JSON.stringify(snapshot(w))); return { snap: s, room: w.visited[room] ? room : 'kammer' }; };
const keep = () => { // a night that only began starts again with its first scene
  if (w && !w.les && !w.over && phase !== 'title' && Object.keys(w.visited).length > 1) {
  save.night = night(); store(); } };
function wake(nt) { // a damaged save must not lock anybody out
  if (nt) try { begin(nt.snap, nt.room); if (![w.clock, w.bat.x, w.bat.y, w.head.x].every(Number.isFinite)) throw 0; step(w, { ...w.want, tap: null }); snapshot(w); begin(nt.snap, nt.room); return true; } catch { save.night = null; }
  begin(null, null); return false;
}

// ---- the cards ---------------------------------------------------------------------------------------------------
const cards = ['title', 'pause', 'caught', 'worn', 'won'];
function show(name) { phase = name; for (const c of cards) $('#' + c).hidden = c !== name; $('#hud').hidden = !!name && name !== 'play'; input.drop(name === 'play' && !!w && !w.over); acc = 0; hint(null); const b = $('#' + name + ' .gold'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 0); else document.activeElement?.blur?.(); }
const planState = () => w.les ? { visited: Object.fromEntries(w.les.show.map(id => [id, true])), things: w.things, locks: w.locks, last: roomAt(w.bat), tea: w.lamps[1].on && w.man.mode === 'sit', item: { id: w.les.id, ...pick2(w.things[w.les.id]) }, man: w.man.away ? null : w.man } : ({ visited: w.visited, locks: w.locks, things: w.things, last: room, tea: w.lamps[1].on && w.man.mode === 'sit', man: w.man });
const pick2 = o => o.at === 'caretaker' ? { x: w.man.x - .75, y: w.man.y + 2.1 } : { x: o.x, y: o.y };
/** The plan grows until it lies exactly on the house: that is where one is. */
let zoom = null;
function enter(card) {
  snd.start(); snd.pause(false); const el = card.querySelector('.plan'); view.resize(); view.still(w, { tour: !!first || !!w.les && w.les.man !== 'comes' });
  if (!el) { phase = 'zoom'; document.activeElement?.blur?.(); card.classList.add('gone'); zoom = { card, el: card, t: 0, len: calm ? .1 : .35, k: 1, flat: true }; return; }
  const r = el.getBoundingClientRect(), k0 = r.width / BOX.w, k1 = view.scale, [x1, y1] = view.toScreen(BOX.x, BOX.y);
  phase = 'zoom'; document.activeElement?.blur?.(); card.classList.add('gone'); zoom = { card, el, t: 0, len: calm ? .15 : .85, k: k1 / k0, x: x1 - r.left, y: y1 - r.top };
}
function zooming(dt) {
  const z = zoom; z.t += dt; const p = Math.min(1, z.t / z.len), e = p * p * (3 - 2 * p), k = Math.pow(z.k, e), f = z.k === 1 ? e : (k - 1) / (z.k - 1); // even speed for the eye: the size grows by factors
  if (!calm && !z.flat) z.el.style.transform = `translate(${z.x * f}px,${z.y * f}px) scale(${k})`; z.card.style.opacity = Math.min(1, (1 - p) / .4);
  if (p === 1) { z.card.classList.remove('gone'); z.card.style.opacity = z.el.style.transform = ''; zoom = null; show('play'); input.reset(w, true); }
}
/** Which of the short nights is next, or the whole castle. */
const upNext = () => { const i = save.open ? -1 : NIGHTS.findIndex(n => !save.got[n.id]); return i < 0 ? CASTLE : i; };
/** One of the short nights, or the castle as it was left. */
function goNight(i) { if (i >= CASTLE) { save.open = true; store(); if (wake(save.night)) room = save.night.room; } else begin(null, null, i); }
function title() {
  const i = upNext(); if (i < CASTLE) { goNight(i); const t = $('#title'); showPlan(t.querySelector('.plan'), HOUSE, planState());
    $('#hello').innerHTML = i ? NIGHTS[i].say : (friend ? `Jemand war um ${said(friend)} im Sarg. Du hast noch nicht mal einen Hut.` : 'Ohne Hut steigt kein Graf in seinen Sarg.') + '<span>Fledermäuse haben keine Hände. <b>Dein Schatten schon.</b></span>'; t.querySelector('.gold').textContent = i ? 'Weiter' : 'Los'; show('title'); return; }
  const again = wake(save.night); if (again) room = save.night.room; const t = $('#title'); showPlan(t.querySelector('.plan'), HOUSE, { ...planState(), last: again ? room : null, eyes: !again });
  $('#hello').textContent = friend ? `Jemand war um ${said(friend)} im Sarg. Schneller?` : again ? `Es ist ${said(minutes(w.clock))}.` : 'Da oben steht dein Sarg. Abgeschlossen.'; if (!again && !save.can.weit) $('#hello').innerHTML += '<span>Fledermäuse haben keine Hände. <b>Dein Schatten schon.</b></span>'; /* why the shadow can hold things */ t.querySelector('.gold').textContent = again ? 'Weiter' : 'Los'; show('title');
}
function pause() { if (phase !== 'play' || w.over) return; keep(); snd.pause(true); const p = $('#pause'); label(); hangers(p); showPlan(p.querySelector('.plan'), HOUSE, w.les ? planState() : { ...planState(), visited: { kammer: true, ...w.visited } }, w.les ? null : id => { const s = night().snap; if (w.man.mode !== 'sit') s.clock += 10; begin(s, id); enter(p); }); show('pause'); }
/** The nights as a row of hangers: what he has back is there, the rest is an outline. The coffin is the whole castle. */
function hangers(p) {
  const el = p.querySelector('.hangers'); el.replaceChildren(...[...NIGHTS, null].map((n, i) => { const b = document.createElement('button'), on = n ? les === i : les === null, name = n ? n.name : 'Das ganze Schloss'; b.type = 'button'; b.innerHTML = n ? gemSVG(n.id, !save.got[n.id]) : coffinSVG(); b.title = name; b.setAttribute('aria-label', name); if (on) { b.className = 'on'; b.setAttribute('aria-current', 'true'); }
    b.onclick = () => { if (on && !n) return resume(); goNight(i); enter(p); }; return b; }));
}
const resume = () => { if (phase !== 'pause') return; snd.pause(false); show('play'); };
let sure = 0; const label = () => { $('[data-do=music]').textContent = 'Musik: ' + (save.music === 'bass' ? 'Bass' : 'ruhig'); $('[data-do=mute]').textContent = 'Ton: ' + (save.mute ? 'aus' : 'an'); const r = $('[data-do=reset]'); r.textContent = 'Alles zurücksetzen'; r.classList.remove('sure'); sure = 0; };

// what the caretaker says: the first times why, later whatever he likes
const WHY = { light: 'Wer im Licht flattert, fliegt raus.', torch: 'Huch, eine Motte. Eine große!' }, SAYS = ['Das Museum öffnet um zehn.', 'Eintrittskarte? Dachte ich mir.', 'Und tschüss, Vögelchen.', 'Nachts wird gelüftet. Du zuerst.', 'Schon wieder du!', 'Füße abtreten nicht vergessen.', 'Ich sag das jetzt zum letzten Mal. Wieder.'];
function caught() {
  if (w.les) { const c = $('#caught'), n = w.les, tip = n.tip || WHY.light, line = lesson.told === n.id ? SAYS[save.out % SAYS.length] : tip; lesson.told = lesson.told === n.id ? null : n.id; save.out++; store(); begin(null, null, les); snd.pause(true);
    c.querySelector('.scene').innerHTML = outSVG(); c.querySelector('h2').textContent = `„${line}“`; c.querySelector('[data-do=fresh]').hidden = true; showPlan(c.querySelector('.plan'), HOUSE, planState()); show('caught'); return; }
  $('#caught [data-do=fresh]').hidden = false;
  const nt = save.night || night(), c = $('#caught'), why = w.man.by || 'light';
  const line = !save.can['why_' + why] ? WHY[why] : w.held === 'hebel' ? 'Der Hebel bleibt hier!' : w.held === 'stern' || w.held === 'mond' ? 'Und die Schlüssel zähl ich jetzt nach.' : SAYS[save.out % SAYS.length]; save.can['why_' + why] = 1; save.out++; store();
  begin(nt.snap, nt.room); snd.pause(true); c.querySelector('.scene').innerHTML = outSVG(); c.querySelector('h2').textContent = `„${line}“`;
  showPlan(c.querySelector('.plan'), HOUSE, planState(), id => { begin(nt.snap, id); enter(c); }); show('caught');
}
/** He is dressed a little more: how he looks now, and what comes next. */
function worn() {
  const i = les, n = NIGHTS[i], c = $('#worn'); save.got[n.id] = 1; const all = NIGHTS.every(n => save.got[n.id]); if (all) save.open = true; store(); snd.pause(true); portrait(c.querySelector('.portrait'), NIGHTS.filter(n => save.got[n.id]).map(n => n.id));
  c.querySelector('h2').textContent = n.id === 'rose' && !all ? 'Rot steht dir.' : n.done; c.querySelector('p').textContent = NIGHTS[i + 1]?.say || 'Jetzt der Sarg: zwei Schlösser, zwei Schlüssel, ein Schloss voller Lampen.'; c.dataset.next = i + 1; show('worn');
}
let done = 0;
function won() { snd.pause(true); // its end rings out
  done = Math.max(1, minutes(w.clock)); const old = save.best, c = $('#won'); if (fair && (!old || done < old)) save.best = done; save.night = null; store();
  c.querySelector('.scene').innerHTML = bedSVG(); c.querySelector('h2').textContent = `Um ${said(done)} im Sarg`; const n = m => m === 1 ? 'Eine Minute' : m + ' Minuten';
  c.querySelector('p').textContent = friend ? (done < friend ? n(friend - done) + ' vor der Konkurrenz.' : done > friend ? n(done - friend) + ' zu spät. Da schnarcht schon jemand.' : 'Auf die Minute gleich. Rutsch mal.') : done >= 360 ? 'Gerade noch. Die Sonne klopft schon.' : !old ? 'Endlich wieder im eigenen Bett.' : done < old ? 'So früh lagst du noch nie.' : `Deine schnellste Nacht: ${said(old)}`; show('won');
}
async function send() {
  const url = location.origin + location.pathname + '#t=' + done, text = `Ich war um ${said(done)} im Sarg. Schneller?`;
  try { if (navigator.share) return await navigator.share({ title: 'Graf Langfinger', text, url }); await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert'); } catch (e) { if (e?.name !== 'AbortError') toast('Das ging leider nicht'); }
}
let toasted; const toast = t => { $('#toast').textContent = t; $('#toast').className = 'on'; clearTimeout(toasted); toasted = setTimeout(() => $('#toast').className = '', 1800); };
const fresh = () => { if (demo) { demo = false; fair = true; } save.night = null; store(); begin(null, null); };
const DO = {
  go: () => { if (phase === 'title') enter($('#title')); }, resume, send, again: () => { if (phase === 'caught') enter($('#caught')); }, next: () => { const c = $('#worn'); goNight(+c.dataset.next); enter(c); },
  fresh: () => { const c = $('#' + phase); fresh(); if (c.id === 'won') { title(); enter($('#title')); } else enter(c); },
  music: () => { save.music = save.music === 'bass' ? 'ruhig' : 'bass'; store(); label(); snd.music(save.music); }, mute: () => { save.mute = !save.mute; store(); label(); snd.mute(save.mute); if (phase !== 'pause') toast(save.mute ? 'Ton: aus' : 'Ton: an'); },
  reset: b => { const now = performance.now(); if (!sure) { sure = now; b.classList.add('sure'); b.textContent = 'Wirklich alles?'; return; } if (now - sure < 900) return; /* a child's double tap deletes nothing */ save = NEW(); store(); snd.music(save.music); snd.mute(false); friend = null; title(); },
};
let menuAt = [-999, 0, 0]; $('#menu').addEventListener('pointerup', e => { if (e.pointerType === 'mouse' || phase !== 'play') return; menuAt = [performance.now(), e.clientX, e.clientY]; snd.tick?.(); pause(); }); // while another finger steers, the browser sends no click
addEventListener('click', e => { const b = e.target.closest('button'); if (!b || phase === 'zoom' || performance.now() - menuAt[0] < 400 && Math.hypot(e.clientX - menuAt[1], e.clientY - menuAt[2]) < 20) return; /* that click belongs to the same tap */ snd.tick?.(); if (b.id === 'menu') return pause(); if (b.dataset.do !== 'reset') label(); DO[b.dataset.do]?.(b); });
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') phase === 'pause' ? resume() : pause(); if (e.key === 'm' || e.key === 'M') DO.mute(); });

// ---- hints without words: a hand shows the gesture, once at the start and again when nothing happens -----------
const lesson = { nope: -1e4, key: null, t: 0, p: 0, on: false, a: null, b: null };
function teach() { // in one of the short nights
  const b = w.bat, m = w.man, id = w.les.id, g = w.things[id], me = [w.head.x, w.head.y], bat = [b.x, b.y], up = !m.away && m.mode !== 'sit'; if (w.dress) return null;
  if (w.lead >= 0 && w.lead !== 1 && !m.away && coming()) return ['versteck', 0, me, [w.head.x, w.head.y + 4]];
  const cord = (i, s) => { const k = HOUSE.lamps[i].knob, sx = view.toScreen(k.x, k.y)[0]; return sx > 24 && sx < innerWidth - 24 ? ['licht', s, [k.x, k.y]] : ['zumlicht', s, bat, [k.x, b.y]]; };
  if (id === 'uhr') {
    if (w.lead === 1) return ['hinuhr', 3, me, [g.x, g.y]]; if (w.lead === 0) return ['weg', 1.2, me, [w.head.x + 4, w.head.y]];
    if (!up) return w.lamps[0].on ? null : b.x > 4.4 ? ['zumlicht', 4, bat, [2.3, b.y]] : cord(0, save.can.licht ? 3 : 1.1);
    return m.x < 5 && m.y < 1 ? b.x < 9 ? ['hinein', .8, bat, [9.6, 1.8]] : null : b.x > 4 && b.x < 8 && b.y < 4 ? ['hoch', .4, bat, [b.x, b.y + 3]] : null;
  }
  if (w.lead < 0) return up && !(g.at === 'place' && m.x > 6.3 && m.dir > 0) ? null : cord(id === 'rose' ? 3 : 0, save.can.licht ? 3 : 1.1);
  if (id === 'rose') { if (w.held === 'cart') return w.cart.x > 1.15 ? ['los', .8, me] : ['schieb', .6, me, [w.head.x + 3, w.head.y]]; if (lesson.pale > 1.2 && w.cart.x < .95) return ['wagen', .5, me, [1.5, 4.4]]; }
  if (id === 'fliege' && w.lead === 0) { if (!w.held && !w.locks.kasten) { const o = w.things.hebel; return ['hin', 2.5, me, [o.x, o.y]]; } const c = HOUSE.locks[0]; return [w.held ? 'weithebel' : 'kasten', w.held ? 1.5 : 1, me, [c.x - .4, 1.5]]; }
  if (id === 'hut' && !save.can.gross) return ['gross', 1, me, [w.head.x, w.head.y + 1.3]];
  return w.held ? null : ['hin' + id, 2.5, me, [g.x, g.y]];
}
function learn() { // what should be shown now: [name, seconds of patience, tap point | drag from, to] in metres
  const b = w.bat, can = save.can, idle = 12; if (w.over || play || view.touring || b.mode !== 'fly' && b.mode !== 'hang') return null; if (w.les) return teach();
  if (!can.versteck && w.lead >= 0 && coming()) return ['versteck', 0, [w.head.x, w.head.y], [w.head.x, w.head.y + 4]]; // the most important trick, shown the first time it is needed
  const box = w.locks.kasten && !w.lamps[2].on, again = box && (w.t - lesson.nope < 1500 || HOUSE.things.every(t => /^H|lock/.test(w.things[t.id].at)));
  if (w.locks.schlossStern && w.locks.schlossMond) { const c = HOUSE.coffin; return ['sarg', 1.5, [(c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2]]; }
  if (w.lead < 0) { if (b.mode === 'hang' && can.licht && !again) return null; if (can.licht && w.man.mode !== 'sit') return null; // whoever hides from him needs no advice
    const k = again ? HOUSE.lamps[0].knob : HOUSE.lamps.filter(l => l.knob && l.id !== 'kueche').map(l => l.knob).sort((p, r) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(r.x - b.x, r.y - b.y))[0]; const wait = again && w.t - lesson.nope < 1500 ? .4 : can.licht ? idle : 1.1, sx = view.toScreen(k.x, k.y)[0]; return sx > 24 && sx < innerWidth - 24 ? ['licht', wait, [k.x, k.y]] : ['zumlicht', wait, [b.x, b.y], [k.x, b.y]]; } // the lamp is out of the picture: first that way
  if (again && !w.held && w.lead === 0) { const c = HOUSE.locks[0]; return ['kasten', w.t - lesson.nope < 1500 ? 1 : 6, [w.head.x, w.head.y], [c.x - .4, 1.5]]; }
  if (!w.held) { if (!can.gross) return ['gross', 1, [w.head.x, w.head.y], [w.head.x, w.head.y + 1.3]]; const near = HOUSE.things.map(t => w.things[t.id]).filter(t => t.at !== 'lock' && t.at !== 'caretaker').sort((p, r) => Math.hypot(p.x - w.head.x, p.y - w.head.y) - Math.hypot(r.x - w.head.x, r.y - w.head.y))[0]; return near && Math.hypot(near.x - w.head.x, near.y - w.head.y) < 4 ? ['hin' + near.at, can.weit ? idle : 4, [w.head.x, w.head.y], [near.x, near.y]] : null; }
  if (w.held === 'cart') return null; const lock = HOUSE.locks.find(l => l.thing === w.held), up = w.lead === 2; let to = lock;
  if (w.held !== 'hebel' && !up) { const free = HOUSE.hooks.filter(h => !Object.values(w.things).some(t => t.at === h.id)), here = free.find(h => inReach(w, h.x, h.y)); if (here) return ['haken', can.auf ? idle : 2.5, [here.x, here.y]]; to = free.sort((p, r) => Math.hypot(p.x - w.head.x, p.y - w.head.y) - Math.hypot(r.x - w.head.x, r.y - w.head.y))[0] || lock; }
  return Math.abs(to.x - w.head.x) > .7 ? ['weit' + w.held, can.weit ? idle : 2.2, [w.head.x, w.head.y], [to.x, w.head.y]] : ['hoch' + w.held, idle, [w.head.x, w.head.y], [w.head.x, w.head.y + (to.y > w.head.y ? 1 : -1)]];
}
/** The caretaker walks this way or already looks at him. */
function coming() { const m = w.man, b = w.bat; if (m.quiet || m.mode === 'sit') return false; return !!m.sees || (b.y > 3.1) === (m.y > 1.6) && Math.min(Math.abs(m.x - b.x), Math.abs(m.x - w.head.x)) < 5.5 && (b.x - m.x) * m.dir > -1; }
function hint(l) { const was = lesson.on; lesson.on = !!l; if (was !== lesson.on) $('#hint').classList.toggle('on', lesson.on); if (lesson.on && !was) lesson.p = 0; }
const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function hints(dt) {
  const l = phase === 'play' ? learn() : null; if ((l && l[0]) !== lesson.key) { lesson.key = l && l[0]; lesson.t = 0; } if (input.quiet < .15) lesson.t = 0; lesson.t += dt;
  lesson.now = l; hint(l && lesson.t > l[1] ? l : null); if (!lesson.on) return;
  const W = innerWidth, H = innerHeight, edge = ([x, y]) => [Math.max(34, Math.min(W - 40, x)), Math.max(70, Math.min(H - 70, y))]; let [ax, ay] = edge(view.toScreen(...l[2])), bx = ax, by = ay; lesson.p += dt / (l[3] ? 2.5 : 1.7); const p = lesson.p % 1;
  if (l[3]) { let [ex, ey] = view.toScreen(...l[3]), dx = ex - ax, dy = ey - ay, len = Math.hypot(dx, dy) || 1, want = Math.max(90, Math.min(len, Math.min(W, H) * .36)); dx *= want / len; dy *= want / len;
    if (document.body.classList.contains('pointer')) { /* the head runs to the pointer: shown where it is */ } else if (view.whole) { // the whole house is to be seen: beside him, and never over something else that could be meant
      const no = [...HOUSE.lamps.filter(l => l.knob).map(l => l.knob), ...HOUSE.locks, ...Object.values(w.things).filter(t => t.at !== 'hand')].map(t => view.toScreen(t.x, t.y)), free = o => ax + o > 40 && ax + o < W - 40 && no.every(([x, y]) => [0, .5, 1].every(k => Math.hypot(ax + o + dx * k - x, ay + dy * k - y) > 40)); ax += [75, -75, 110, -110, 150, -150].find(free) || 0; }
    else { const up = Math.abs(dy) > Math.abs(dx); ax = (up ? W * .74 : W * .46) - dx / 2; ay = H - 78 - (dy > 0 ? dy : 0) - (up ? 0 : dy < 0 ? 0 : 6); } // a finger shows it down where the thumb is: it need not lie on the figure
    const u = ease((p - .22) / .45); bx = ax + dx * u; by = ay + dy * u; }
  const down = l[3] ? ease((p - .1) / .08) * (1 - ease((p - .78) / .08)) : ease((p - .3) / .08) * (1 - ease((p - .55) / .08)), seen = ease(p / .1) * (1 - ease((p - .88) / .12)), off = (1 - ease(p / (l[3] ? .16 : .34))) * 30;
  $('#hint .hand').setAttribute('transform', `translate(${bx + off * .7} ${by + off}) scale(${1.12 - down * .16})`); $('#hint .hand').style.opacity = seen; const ring = $('#hint .ring'), rp = l[3] ? 0 : Math.max(0, Math.min(1, (p - .36) / .3)); ring.setAttribute('cx', bx); ring.setAttribute('cy', by); ring.setAttribute('r', 14 + rp * 26); ring.style.opacity = l[3] ? down * .7 : rp > 0 ? 1 - rp : 0;
  $('#hint .trail').setAttribute('d', l[3] && down > .5 ? `M${bx} ${by}L${ax} ${ay}` : ''); $('#hint .trail').style.opacity = seen * .9;
}

// ---- playing ---------------------------------------------------------------------------------------------------------
function heard(e) {
  snd.event(e, w); view.effect(e); const can = save.can, learned = k => { if (!can[k]) { can[k] = 1; store(); } }, buzz = p => { try { navigator.vibrate?.(p); } catch { } };
  if (e.e === 'light' && e.on && e.by === 'bat') { learned('licht'); buzz(12); } else if (e.e === 'light' && e.by === 'lever' && e.on) { learned('weit'); buzz([20, 40, 90]); }
  else if (e.e === 'grab') { learned('gross'); buzz(18); } else if (e.e === 'hook') { learned('auf'); buzz(10); keep(); } else if (e.e === 'lock') { learned('auf'); buzz([15, 30, 40]); keep(); } else if (e.e === 'clang') buzz(35); else if (e.e === 'hang' && w.man.mode !== 'sit' && !w.man.quiet) learned('versteck'); else if (e.e === 'nope' && (e.id === 'kasten' || e.id === 'leuchter')) { lesson.nope = w.t; lesson.t = 0; } else if (e.e === 'bump') buzz(8);
  if (e.e === 'worn') buzz([20, 40, 60]); if (e.e === 'caught') { if (!w.les) save.night = night(); store(); snd.end('caught'); buzz([40, 50, 90]); } else if (e.e === 'won') { snd.end('won'); }
}
function tick() {
  let i; if (play) { const t = play.t++; while (play.i < play.in.length && play.in[play.i][0] <= t) play.at = play.in[play.i++]; const p = play.tap.find(p => p[0] === t); i = { x: play.at[1], y: play.at[2], tap: p ? { x: p[1], y: p[2] } : null }; if (t >= play.n) play = null; }
  else { if (forced) { input.want.x = forced.x ?? input.want.x; input.want.y = forced.y ?? input.want.y; } i = input.take(quant); if (forced?.tap) { i.tap = { x: quant(forced.tap.x), y: quant(forced.tap.y) }; forced.tap = null; } }
  const t = rec.n++, l = rec.in[rec.in.length - 1]; if (!l || l[1] !== i.x || l[2] !== i.y) rec.in.push([t, i.x, i.y]); if (i.tap) rec.tap.push([t, i.tap.x, i.tap.y]);
  step(w, i); input.after(w); if (w.les?.id === 'rose') lesson.pale = w.arm.reach === 'rose' && w.arm.k < .5 ? lesson.pale + DT : lesson.pale; /* he reaches for it and is too pale */ for (const e of w.events) heard(e); if (w.over) after = 0;
  const r = roomAt(w.bat); if (r && r !== room && w.visited[r]) { room = r; keep(); } if (w.lead >= 0 && w.h > 1.7 && !save.can.gross) save.can.gross = 1;
}
let count = 0, sum = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.max(0, Math.min(.1, real)); last = now; if (document.hidden) return;
  if (phase === 'play' && real < .25) { sum += real; if (++count === 50) { if (sum / count > .023) view.coarser?.(); count = sum = 0; } }
  if (phase === 'zoom') zooming(dt);
  if (phase === 'play') {
    if (!w.over && !game.hold) { input.frame(dt); const late = slow > 0 && lesson.on && lesson.key === 'versteck' && w.man.sees; if (late) slow -= dt; acc += late ? dt * .35 : dt; /* time to learn it: the house holds its breath */ let n = 0; while (acc >= DT && n++ < 5 && !w.over) { acc -= DT; tick(); } if (n >= 5) acc = Math.min(acc, DT); }
    else if (w.over) { after += dt; if (after > (w.over === 'won' ? 2.8 : w.over === 'worn' ? 1.9 : 1.15)) w.over === 'won' ? won() : w.over === 'worn' ? worn() : caught(); }
    const m = minutes(w.clock), c = `${m / 60 | 0}:${two(m % 60)}`; if (c !== clockShown) { $('#clock').textContent = clockShown = c; $('#clock').classList.toggle('day', m >= 360); }
  }
  if (phase === 'play' || phase === 'zoom') { view.draw(w, dt, first ? { intro: phase === 'zoom' ? 0 : Math.min(1, first += dt / 1.6) } : {}); hints(dt); snd.frame(w, dt); } // behind a card the next night already waits, silent
}
const hidden = () => { if (document.hidden) { if (phase === 'play' && !w.over) pause(); else snd.pause(true); store(); } else { last = performance.now(); if (phase === 'play' || phase === 'zoom') snd.pause(false); } };
document.addEventListener('visibilitychange', hidden); addEventListener('pagehide', () => { keep(); });
let sized; const size = () => { view.resize(); clearTimeout(sized); sized = setTimeout(() => view.resize(), 250); }; addEventListener('resize', size); addEventListener('orientationchange', size);
function link() { const m = /^#t=(\d{1,3})(?!\d)/.exec(location.hash); friend = m && +m[1] > 0 ? Math.min(360, +m[1]) : null; } addEventListener('hashchange', () => { link(); if (phase === 'title') title(); });

const game = window.game = {
  get w() { return w; }, view, snd, VERSION, input, hold: false, get phase() { return phase; }, get rec() { return rec; }, get hint() { return lesson.on ? lesson.key : null; }, get show() { return lesson.on ? lesson.now : null; }, // what the hand shows, in metres
  step(n = 1) { while (n-- > 0 && !w.over) tick(); }, act(i) { forced = i ? { ...i } : null; }, begin(from = null, at = null, nt = null) { begin(from, at, nt); view.resize(); show('play'); input.reset(w); },
  replay(r) { begin(r.from, r.room); play = { ...r, t: 0, i: 0, at: r.in[0] || [0, w.want.x, w.want.y] }; show('play'); },
};
link(); $('#ver').textContent = VERSION; if (window.self !== window.top) $('[data-do=send]').hidden = true; // no sharing out of a frame
label(); if (q.has('room') && HOUSE.rooms.some(r => r.id === q.get('room'))) { fair = false; game.begin(null, q.get('room')); } else if (q.get('nacht') >= 1 && q.get('nacht') <= NIGHTS.length) game.begin(null, null, q.get('nacht') - 1); else if (q.has('still')) game.begin(); else title();
if (q.has('watch')) import('./proof.js').then(m => { demo = true; fair = false; game.replay(m.PROOF); }); // only a show: nothing of it is saved
requestAnimationFrame(t => { last = t; frame(t); window.ready = true; });
