// The shell: title, pause, caught, won, the clock, hints without words, saving. Rules live in sim.js, the picture in view.js.
import { HOUSE } from './house.js'; import { createWorld, step, quant, snapshot, find, DT } from './sim.js'; import { createView } from './view.js'; import { createAudio } from './audio.js';
import { createInput } from './input.js'; import { BOX, showPlan, outSVG, bedSVG, gemSVG } from './plan.js'; import { NIGHTS, CASTLE, CLOTHES } from './nights.js'; import { portrait } from './geist.js'; import { rail } from './garderobe.js'; import { createProbe } from './ochsbild.js';
export const VERSION = '0.6.0';
const $ = s => document.querySelector(s), q = new URLSearchParams(location.search), KEY = 'langfinger:v2', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- saved: settings, the fastest night, what the player has learned, the night that was left -----------
const NEW = () => ({ mute: false, music: 'bass', best: null, can: {}, night: null, out: 0, got: {}, open: false, wear: null }); // got: the nights done, open: the whole castle, wear: the one thing on the bat
const owned = () => NIGHTS.filter(n => save.got[n.id] && CLOTHES[n.id]);
let save = NEW(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { save.mute = s.mute === true; if (s.music === 'ruhig') save.music = 'ruhig'; if (s.best > 0) save.best = Math.min(360, s.best); if (s.can && typeof s.can === 'object') save.can = s.can; if (s.night?.snap && typeof s.night.snap === 'object') save.night = s.night; save.out = s.out | 0; if (s.got && typeof s.got === 'object') for (const n of NIGHTS) if (s.got[n.id]) save.got[n.id] = 1; save.open = s.open === true || !s.got && s.best > 0; /* whoever has won before needs no lessons */ save.wear = s.wear === null ? null : owned().some(n => n.id === s.wear) ? s.wear : owned().at(-1)?.id || null; } } catch { }
const store = () => { if (!demo) try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

const view = createView($('#wall'), $('#ink'), { low: q.has('low'), calm }), snd = createAudio();
let w, les = null, slow = 0, first = 0, phase = 'title', acc = 0, last = 0, after = 0, rec, forced = null, play = null, friend = null, room = 'kammer', fair = true, demo = false, clockShown = '';
const input = createInput({ view, world: () => w, ready: () => phase === 'play' && !w.over && !play, soon: () => phase === 'zoom', first: () => { snd.start(); if (!input.woken) { input.woken = true; snd.music(save.music); snd.mute(save.mute); } }, kind: k => document.body.classList.toggle('pointer', k === 'mouse'), ping });
document.body.classList.toggle('pointer', matchMedia('(hover:hover) and (pointer:fine)').matches);
function ping(x, y) { const d = document.createElement('i'); d.className = 'ping'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.append(d); setTimeout(() => d.remove(), 360); }

// ---- time: one second is one minute, from midnight; at six it is over with the dark ------------------------
const LATE = 20; // minutes outside the door after every catch: whoever hides is home earlier than whoever does not care
const minutes = s => Math.min(360, Math.floor(s)), two = v => String(v).padStart(2, '0'), said = m => `${m / 60 | 0}\u00a0Uhr${m % 60 ? '\u00a0' + two(m % 60) : ''}`;
const roomAt = p => HOUSE.rooms.find(r => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 - .2 && p.y <= r.y1 + .1)?.id;

// ---- a world begins --------------------------------------------------------------------------------------------
function begin(from, at, nt = null) {
  w = createWorld({ from, room: at, night: nt, wears: save.wear }); les = nt; if (w.les) at = w.les.room; lesson.hat = 0; $('#clock').hidden = !!w.les; rec = { night: nt, wears: w.wears, from: from ? JSON.parse(JSON.stringify(from)) : null, room: at || null, n: 0, in: [], tap: [] }; acc = 0; after = 0; forced = null; play = null; room = at || 'kammer'; lesson.key = null; lesson.nope = -1e4; slow = 5; first = from || at && nt !== 0 ? 0 : 1e-3;
  input.reset(w); view.resize(); view.still(w); snd.pause(false);
}
/** The night as it can be taken up again: what sits in locks or hangs from her feet stays with her. */
const night = () => { const s = JSON.parse(JSON.stringify(snapshot(w))); return { snap: s, room: w.visited[room] ? room : 'kammer' }; };
const keep = () => { // a night that only began starts again with its first scene
  if (w && !w.les && !w.over && phase !== 'title' && Object.keys(w.visited).length > 1) {
  save.night = night(); store(); } };
function wake(nt) { // a damaged save must not lock anybody out
  if (nt) try { begin(nt.snap, nt.room); if (![w.clock, w.bat.x, w.bat.y, w.head.x].every(Number.isFinite)) throw 0; step(w, { ...w.want, tap: null }); snapshot(w); begin(nt.snap, nt.room); return true; } catch { save.night = null; }
  begin(null, null); return false;
}

// ---- the cards ---------------------------------------------------------------------------------------------------
const cards = ['title', 'pause', 'caught', 'worn', 'won', 'ochs'];
function show(name) { phase = name; for (const c of cards) $('#' + c).hidden = c !== name; $('#hud').hidden = !!name && name !== 'play'; input.drop(name === 'play' && !!w && !w.over); acc = 0; hint(null); const b = $('#' + name + ' .gold'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 0); else document.activeElement?.blur?.(); }
/** The wardrobe on a card: whatever she is not wearing hangs on a rail. It changes what she wears in the world that waits behind the card. */
function wardrobe(card) {
  rail(card.querySelector('.wardrobe'), owned(), save.wear, id => { save.wear = id; store(); w.wears = id && id !== w.les?.id ? id : null; rec.wears = w.wears; view.still(w); const p = card.querySelector('.portrait'); if (p) portrait(p, id ? [id] : []); wardrobe(card); });
}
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
    $('#hello').innerHTML = i ? NIGHTS[i].say : (friend ? `Jemand war um ${said(friend)} im Sarg. Du hast noch nicht mal einen Hut.` : 'Du warst hundert Jahre weg. Der Hausmeister hat abgeschlossen.') + '<span>Fledermäuse haben keine Hände. <b>Dein Schatten schon.</b></span>'; t.querySelector('.gold').textContent = i ? 'Weiter' : 'Los'; wardrobe(t); show('title'); return; }
  const again = wake(save.night); if (again) room = save.night.room; const t = $('#title'); showPlan(t.querySelector('.plan'), HOUSE, { ...planState(), last: again ? room : null, eyes: !again });
  $('#hello').textContent = friend ? `Jemand war um ${said(friend)} im Sarg. Schneller?` : again ? `Es ist ${said(minutes(w.clock))}.` : 'Da oben steht dein Sarg. Abgeschlossen.'; if (!again && !save.can.gross) $('#hello').innerHTML += '<span>Fledermäuse haben keine Hände. <b>Dein Schatten schon.</b></span>'; /* why the shadow can hold things */ t.querySelector('.gold').textContent = again ? 'Weiter' : 'Los'; wardrobe(t); show('title');
}
function pause() { if (phase === 'ochs') return probe.toggle(); if (phase !== 'play' || w.over) return; keep(); snd.pause(true); const p = $('#pause'); label(); hangers(p); showPlan(p.querySelector('.plan'), HOUSE, w.les ? planState() : { ...planState(), visited: { kammer: true, ...w.visited } }, w.les ? null : id => { const s = night().snap; if (w.man.mode !== 'sit') s.clock += 10; begin(s, id); enter(p); }); show('pause'); }
/** The nights as a row of hangers: what was done is there, the rest is an outline. Below, once it is open: the whole castle. */
function hangers(p) {
  p.querySelector('.hangers').replaceChildren(...NIGHTS.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = gemSVG(n.id, !save.got[n.id]); b.title = n.name; b.setAttribute('aria-label', n.name); if (les === i) { b.className = 'on'; b.setAttribute('aria-current', 'true'); } b.onclick = () => { goNight(i); enter(p); }; return b; }));
  const c = p.querySelector('.castle'); c.hidden = !save.open; c.classList.toggle('on', les === null); c.onclick = () => { if (les === null) return resume(); goNight(CASTLE); enter(p); };
}
const resume = () => { if (phase !== 'pause') return; snd.pause(false); show('play'); };
let sure = 0; const label = () => { $('[data-do=music]').textContent = 'Musik: ' + (save.music === 'bass' ? 'Bass' : 'ruhig'); $('[data-do=mute]').textContent = 'Ton: ' + (save.mute ? 'aus' : 'an'); const r = $('[data-do=reset]'); r.textContent = 'Alles zurücksetzen'; r.classList.remove('sure'); sure = 0; };

// what the ghost says: the first times why, later whatever he likes
const WHY = { light: 'Im Dunkeln hätte ich dich nicht gesehen.', torch: 'Eine Motte! Mit Ohren!' }, SAYS = ['Hier spukt es nicht. Das wüsste ich.', 'Durch die Wand? Ich nehme die Tür, wie jeder andere.', 'Licht aus, Fenster zu, Fledermaus raus.', 'Schon wieder undicht, diese Tasse.', 'Hundert Jahre kein Urlaub. Und dann du.', 'Schon wieder du!'];
function caught() {
  const c = $('#caught'), why = w.man.by || 'light';
  if (w.les) { const n = w.les, kept = n.long ? snapshot(w) : null, tip = n.tip || WHY[why], line = lesson.told === n.id ? SAYS[save.out % SAYS.length] : tip; lesson.told = lesson.told === n.id ? null : n.id; save.out++; store(); begin(kept, null, les); snd.pause(true); // on the long nights nothing she got is lost
    c.querySelector('.scene').innerHTML = outSVG(); c.querySelector('h2').textContent = `„${line}“`; c.querySelector('[data-do=fresh]').hidden = true; c.querySelector('.kept').textContent = n.long ? 'Was du hast, behältst du.' : ''; showPlan(c.querySelector('.plan'), HOUSE, planState()); wardrobe(c); show('caught'); return; }
  c.querySelector('[data-do=fresh]').hidden = false; const nt = save.night || night(), line = !save.can['why_' + why] ? WHY[why] : SAYS[save.out % SAYS.length]; save.can['why_' + why] = 1; save.out++; store();
  begin(nt.snap, nt.room); snd.pause(true); c.querySelector('.kept').textContent = `${LATE} Minuten vor der Tür. Was du hast, behältst du.`; c.querySelector('.scene').innerHTML = outSVG(); c.querySelector('h2').textContent = `„${line}“`;
  showPlan(c.querySelector('.plan'), HOUSE, planState(), id => { begin(nt.snap, id); enter(c); }); wardrobe(c); show('caught');
}
/** One night done: how he looks now, what it does, and what comes next. The new piece is put on at once. */
function worn() {
  const i = les, n = NIGHTS[i], c = $('#worn'); save.got[n.id] = 1; if (CLOTHES[n.id]) save.wear = n.id; store(); snd.pause(true); portrait(c.querySelector('.portrait'), save.wear ? [save.wear] : []);
  c.querySelector('h2').textContent = n.done; const k = c.querySelector('.kann'); k.textContent = n.kann; k.hidden = !n.kann; c.querySelector('.say').textContent = NIGHTS[i + 1]?.say || ''; c.dataset.next = i + 1; wardrobe(c); show('worn');
}
let done = 0;
function won() { snd.pause(true); // its end rings out
  const last = !!w.les, c = $('#won'); done = Math.max(1, minutes(w.clock)); const old = save.best; if (last) { save.got.stern = 1; save.open = true; } else if (fair && (!old || done < old)) save.best = done; save.night = null; store();
  c.querySelector('.scene').innerHTML = bedSVG(); c.querySelector('h2').textContent = `Um ${said(done)} im Sarg`; const n = m => m === 1 ? 'Eine Minute' : m + ' Minuten';
  c.querySelector('p').textContent = friend ? (done < friend ? n(friend - done) + ' vor der Konkurrenz.' : done > friend ? n(done - friend) + ' zu spät. Da schnarcht schon jemand.' : 'Auf die Minute gleich. Rutsch mal.') : done >= 360 ? 'Gerade noch. Der Hausmeister hat Feierabend.' : last || !old ? 'Endlich wieder im eigenen Bett.' : done < old ? 'So früh lagst du noch nie.' : `Deine schnellste Nacht: ${said(old)}`;
  c.querySelector('[data-do=fresh]').textContent = last ? 'Das ganze Schloss' : 'Noch eine Nacht'; wardrobe(c); show('won');
}
async function send() {
  const url = location.origin + location.pathname + '#t=' + done, text = `Ich war um ${said(done)} im Sarg. Schneller?`;
  try { if (navigator.share) return await navigator.share({ title: 'Graf Langfinger', text, url }); await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert'); } catch (e) { if (e?.name !== 'AbortError') toast('Das ging leider nicht'); }
}
let toasted; const toast = t => { $('#toast').textContent = t; $('#toast').className = 'on'; clearTimeout(toasted); toasted = setTimeout(() => $('#toast').className = '', 1800); };
const fresh = () => { if (demo) { demo = false; fair = true; } save.night = null; store(); begin(null, null); };
const probe = createProbe({ ink: $('#ink'), snd, leave: () => title() }); // the trial night: a game of its own beside the others
function trial() { keep(); show('ochs'); snd.start(); view.resize(); probe.open(); }
const DO = {
  ochs: trial, ochsgo: () => probe.go(), ochsend: () => probe.close(),
  go: () => { if (phase === 'title') enter($('#title')); }, resume, send, again: () => { if (phase === 'caught') enter($('#caught')); }, next: () => { const c = $('#worn'); goNight(+c.dataset.next); enter(c); },
  fresh: () => { const c = $('#' + phase); fresh(); if (c.id === 'won') { title(); enter($('#title')); } else enter(c); },
  music: () => { save.music = save.music === 'bass' ? 'ruhig' : 'bass'; store(); label(); snd.music(save.music); }, mute: () => { save.mute = !save.mute; store(); label(); snd.mute(save.mute); if (phase !== 'pause') toast(save.mute ? 'Ton: aus' : 'Ton: an'); },
  reset: b => { const now = performance.now(); if (!sure) { sure = now; b.classList.add('sure'); b.textContent = 'Wirklich alles?'; return; } if (now - sure < 900) return; /* a child's double tap deletes nothing */ save = NEW(); store(); snd.music(save.music); snd.mute(false); friend = null; title(); },
};
let menuAt = [-999, 0, 0]; $('#menu').addEventListener('pointerup', e => { if (e.pointerType === 'mouse' || phase !== 'play' && phase !== 'ochs') return; menuAt = [performance.now(), e.clientX, e.clientY]; snd.tick?.(); pause(); }); // while another finger steers, the browser sends no click
addEventListener('click', e => { if (performance.now() - menuAt[0] < 400 && Math.hypot(e.clientX - menuAt[1], e.clientY - menuAt[2]) < 20) { e.stopPropagation(); e.preventDefault(); } }, true); // and that click must not land on what has just come up under the finger
addEventListener('click', e => { const b = e.target.closest('button'); if (!b || phase === 'zoom' || performance.now() - menuAt[0] < 400 && Math.hypot(e.clientX - menuAt[1], e.clientY - menuAt[2]) < 20) return; /* that click belongs to the same tap */ snd.tick?.(); if (b.id === 'menu') return pause(); if (b.dataset.do !== 'reset') label(); DO[b.dataset.do]?.(b); });
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') phase === 'pause' ? resume() : pause(); if (e.key === 'm' || e.key === 'M') DO.mute(); });

// ---- hints without words: a hand shows the gesture, once at the start and again when nothing happens -----------
const lesson = { nope: -1e4, key: null, t: 0, p: 0, on: false, a: null, b: null, hat: 0, told: null };
const me = () => [w.head.x, w.head.y], at = () => [w.bat.x, w.bat.y];
/** The knob of lamp i: tap it, or first go that way if it is out of the picture. */
const cord = (i, s) => { const k = HOUSE.lamps[i].knob, sx = view.toScreen(k.x, k.y)[0]; return sx > 24 && sx < innerWidth - 24 ? ['licht', s, [k.x, k.y]] : ['zumlicht', s, at(), [k.x, w.bat.y]]; };
const dark = s => ['versteck', s, me(), [w.head.x, w.head.y + 4]]; // out of the light into the dark
/** Length in px of the stroke the hand shows. For hiding it is long enough to get there in one go. */
const strokeOf = (name, len) => Math.max(90, Math.min(len, Math.min(innerWidth, innerHeight) * (name === 'versteck' ? .48 : .36)));
const goTo = (name, s, to) => [name, s, w.lead >= 0 ? me() : at(), to];
/** He sits beside what she wants: light in the chamber brings him there, then the way into the kitchen is free. */
function lure(id) {
  const b = w.bat, m = w.man, g = w.things[id];
  if (w.lead === 1) return ['hin' + id, .5, me(), [g.x, g.y]]; if (w.lead === 0) return dark(1.2);
  if (m.mode === 'sit') return w.lamps[0].on ? null : b.x > 4.4 ? ['zumlicht', 4, at(), [2.3, b.y]] : cord(0, save.can.licht ? 3 : 1.1);
  return m.x < 5 && m.y < 1 && m.mode !== 'home' ? b.x < 9 ? ['hinein', .2, at(), [9.6, 1.8]] : null : b.x > 4 && b.x < 8 && b.y < 4 ? ['hoch', .4, at(), [b.x, b.y + 3]] : null;
}
/** He is up and about near the stairs: nobody should fly into the light now. */
const near = () => { const m = w.man; return !m.away && m.mode !== 'sit' && !(m.mode === 'home' && m.y < 1 && m.x > 7); };
/** She carries the lever or a key: to the chamber lamp, to the box, under the chandelier, to the lock. */
function bring(f) {
  if (w.lead === 3 && w.lamps[3].on) return cord(3, 2);
  if (w.lead === 1) return dark(0); // he is already on his way to the kitchen: into the dark, not towards him
  if (f !== 'hebel' && w.lamps[2].on) { const l = HOUSE.locks.find(q => q.thing === f); return w.lead === 2 ? goTo('hinschloss', 2.5, [l.x - 1, l.y + .3]) : near() ? null : goTo('hinein', 1.5, [5.6, 2.6]); } // the hall is lit, but he still walks about in it: wait
  if (w.lead !== 0) return cord(0, save.can.licht ? 3 : 1.1);
  const c = HOUSE.locks[0]; return ['kasten', 1.2, me(), [c.x - .4, 1.5]];
}
/** Exactly one gesture for every step on the way to the coffin: the lever, then the keys, then the lid. */
function quest(order) {
  const f = find(w); if (w.locks.schlossStern && w.locks.schlossMond) { const c = HOUSE.coffin; return ['sarg', 1.5, [(c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2]]; }
  if (f) return bring(f);
  if (!w.locks.kasten) { if (w.lead === 0) { const o = w.things.hebel; return ['hinhebel', 2.5, me(), [o.x, o.y]]; } return cord(0, save.can.licht ? 3 : 1.1); }
  const id = order.find(k => !w.locks[k === 'mond' ? 'schlossMond' : 'schlossStern']), g = w.things[id]; if (id !== 'stern' && w.locks.kasten && !w.lamps[2].on && w.lead === 0) return bring(id); // the box lights the hall again
  if (id === 'stern') return lure(id); // lure him to the chamber, wait until he is there, then into the kitchen
  if (w.lead === 3) { if (w.held === 'cart') return w.cart.x > 1.15 ? ['los', .8, me()] : ['schieb', .6, me(), [w.head.x + 3, w.head.y]]; if (w.cart.x < .95 && w.moon > 0) return ['wagen', .5, me(), [1.5, 4.4]]; return ['hinmond', 2.5, me(), [g.x, g.y]]; }
  if (w.lead === 2) return dark(1);
  return cord(3, save.can.licht ? 3 : 1.1);
}
function teach() { // in one of the first four nights
  const b = w.bat, m = w.man, id = w.les.id, g = w.things[id], up = !m.away && m.mode !== 'sit'; if (w.dress) return null;
  if (w.lead >= 0 && w.lead !== 1 && !m.away && coming()) return dark(0);
  if (id === 'uhr') return lure(id);
  if (w.lead < 0) return up && !(g.at === 'place' && m.x > 6.3 && m.dir > 0) ? null : cord(0, save.can.licht ? 3 : 1.1);
  if (id === 'fliege' && w.lead === 0 && !w.locks.kasten) { if (!find(w)) { const o = w.things.hebel; return ['hinhebel', 2.5, me(), [o.x, o.y]]; } const c = HOUSE.locks[0]; return ['weithebel', 1.5, me(), [c.x - .4, 1.5]]; }
  if (id === 'fliege' && w.lead === 0) return ['kasten', 1.2, me(), [HOUSE.locks[0].x - .4, 1.5]];
  if (id === 'hut' && !save.can.gross) return ['gross', 1, me(), [w.head.x, w.head.y + 1.3]];
  return w.held ? null : ['hin' + id, 2.5, me(), [g.x, g.y]];
}
function learn() { // what should be shown now: [name, seconds of patience, tap point | drag from, to] in metres
  const b = w.bat, can = save.can; if (w.over || play || view.touring || b.mode !== 'fly' && b.mode !== 'hang') return null;
  if (lesson.hat > 0 && w.lead >= 0) return dark(0); // the hat is gone: now up into the dark
  if (w.les && !w.les.long) return teach();
  if (w.lead >= 0 && w.lead !== 1 && coming() && (!can.versteck || w.les)) return dark(0); // the most important trick
  if (w.les) { const l = quest([w.les.id]); return w.lead < 0 && near() && /licht/.test(l?.[0]) ? null : l; } // no new light while he is still about
  const again = w.locks.kasten && !w.lamps[2].on && w.t - lesson.nope < 1500;  // whoever hides from him needs no advice
  if (!can.gross && w.lead === 0 && !find(w) && !w.locks.kasten) return ['gross', 1, me(), [w.head.x, w.head.y + 1.3]]; // the first time under a lamp: nearer to it he grows
  const l = quest(['mond', 'stern']); if (w.lead < 0 && can.licht && w.man.mode !== 'sit' && !w.man.away && !again && l?.[0] !== 'hinein') return null; /* whoever hides from him needs no advice, except to use the moment he is gone */ return l && can.weit && !again && l[0] !== 'sarg' && l[1] > .5 /* not where every second counts */ ? [l[0], Math.max(l[1], 4), l[2], l[3]] : l;
}
/** He comes this way or already looks at him. */
function coming() { const m = w.man, b = w.bat; if (m.away || m.mode === 'sit' || m.mode === 'prize') return false; return !!m.sees || (b.y > 3.1) === (m.y > 1.6) && Math.min(Math.abs(m.x - b.x), Math.abs(m.x - w.head.x)) < 5.5 && (b.x - m.x) * m.dir > -1; }
function hint(l) { const was = lesson.on; lesson.on = !!l; if (was !== lesson.on) $('#hint').classList.toggle('on', lesson.on); if (lesson.on && !was) lesson.p = 0; }
const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function hints(dt) {
  if (lesson.hat > 0) lesson.hat -= dt; const l = phase === 'play' ? learn() : null; if ((l && l[0]) !== lesson.key) { lesson.key = l && l[0]; lesson.t = 0; } if (input.quiet < .15) lesson.t = 0; lesson.t += dt;
  lesson.now = l; hint(l && lesson.t > l[1] ? l : null); if (!lesson.on) return;
  const W = innerWidth, H = innerHeight, edge = ([x, y]) => [Math.max(34, Math.min(W - 40, x)), Math.max(70, Math.min(H - 70, y))]; let [ax, ay] = edge(view.toScreen(...l[2])), bx = ax, by = ay; lesson.p += dt / (l[3] ? 2.5 : 1.7); const p = lesson.p % 1;
  if (l[3]) { let [ex, ey] = view.toScreen(...l[3]), dx = ex - ax, dy = ey - ay, len = Math.hypot(dx, dy) || 1, want = strokeOf(l[0], len); dx *= want / len; dy *= want / len;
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
  else if (e.e === 'grab') { learned('gross'); buzz(18); if (e.id !== 'cart') keep(); } else if (e.e === 'lock') { learned('auf'); buzz([15, 30, 40]); keep(); } else if (e.e === 'hat') { lesson.hat = 4; buzz([30, 40, 30]); } else if (e.e === 'hang' && w.man.mode !== 'sit') { learned('versteck'); lesson.hat = 0; } else if (e.e === 'nope' && (e.id === 'kasten' || e.id === 'leuchter')) { lesson.nope = w.t; lesson.t = 0; } else if (e.e === 'bump') buzz(8);
  if (e.e === 'worn') buzz([20, 40, 60]); if (e.e === 'caught') { if (!w.les) { save.night = night(); save.night.snap.clock += LATE; } store(); snd.end('caught'); buzz([40, 50, 90]); } else if (e.e === 'won') { snd.end('won'); }
}
function tick() {
  let i; if (play) { const t = play.t++; while (play.i < play.in.length && play.in[play.i][0] <= t) play.at = play.in[play.i++]; const p = play.tap.find(p => p[0] === t); i = { x: play.at[1], y: play.at[2], tap: p ? { x: p[1], y: p[2] } : null }; if (t >= play.n) play = null; }
  else { if (forced) { input.want.x = forced.x ?? input.want.x; input.want.y = forced.y ?? input.want.y; } i = input.take(quant); if (forced?.tap) { i.tap = { x: quant(forced.tap.x), y: quant(forced.tap.y) }; forced.tap = null; } }
  const t = rec.n++, l = rec.in[rec.in.length - 1]; if (!l || l[1] !== i.x || l[2] !== i.y) rec.in.push([t, i.x, i.y]); if (i.tap) rec.tap.push([t, i.tap.x, i.tap.y]);
  step(w, i); input.after(w); for (const e of w.events) heard(e); if (w.over) after = 0;
  const r = roomAt(w.bat); if (r && r !== room && w.visited[r]) { room = r; keep(); } if (w.lead >= 0 && w.h > 1.7 && !save.can.gross) save.can.gross = 1;
}
let count = 0, sum = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.max(0, Math.min(.1, real)); last = now; if (document.hidden) return;
  if (phase === 'play' && real < .25) { sum += real; if (++count === 50) { if (sum / count > .023) view.coarser?.(); count = sum = 0; } }
  if (phase === 'ochs') return probe.frame(dt);
  if (phase === 'zoom') zooming(dt);
  if (phase === 'play') {
    if (!w.over && !game.hold) { input.frame(dt); const late = slow > 0 && lesson.on && lesson.key === 'versteck' && w.man.sees; if (late) slow -= dt; acc += late ? dt * .35 : dt; /* time to learn it: the house holds its breath */ let n = 0; while (acc >= DT && n++ < 5 && !w.over) { acc -= DT; tick(); } if (n >= 5) acc = Math.min(acc, DT); }
    else if (w.over) { after += dt; if (after > (w.over === 'won' ? 2.8 : w.over === 'worn' ? 1.9 : 1.15)) w.over === 'won' ? won() : w.over === 'worn' ? worn() : caught(); }
    const m = minutes(w.clock), c = `${m / 60 | 0}:${two(m % 60)}`; if (c !== clockShown) { $('#clock').textContent = clockShown = c; $('#clock').classList.toggle('day', m >= 360); }
  }
  if (phase === 'play' || phase === 'zoom') { view.draw(w, dt, { finger: input.busy, ...(first ? { intro: phase === 'zoom' ? 0 : Math.min(1, first += dt / 1.6) } : {}) }); hints(dt); snd.frame(w, dt); } // behind a card the next night already waits, silent
}
const hidden = () => { if (document.hidden) { if (phase === 'ochs') probe.halt(); if (phase === 'play' && !w.over) pause(); else snd.pause(true); store(); } else { last = performance.now(); if (phase === 'play' || phase === 'zoom') snd.pause(false); } };
document.addEventListener('visibilitychange', hidden); addEventListener('pagehide', () => { keep(); });
let sized; const size = () => { view.resize(); probe.resize(); clearTimeout(sized); sized = setTimeout(() => { view.resize(); probe.resize(); }, 250); }; addEventListener('resize', size); addEventListener('orientationchange', size);
function link() { const m = /^#t=(\d{1,3})(?!\d)/.exec(location.hash); friend = m && +m[1] > 0 ? Math.min(360, +m[1]) : null; } addEventListener('hashchange', () => { link(); if (phase === 'title') title(); });

const game = window.game = {
  get w() { return w; }, probe, view, snd, VERSION, input, hold: false, get phase() { return phase; }, get rec() { return rec; }, get hint() { return lesson.on ? lesson.key : null; }, get show() { return lesson.on ? lesson.now : null; }, strokeOf, // what the hand shows, in metres; how long its stroke is drawn, in px
  step(n = 1) { while (n-- > 0 && !w.over) tick(); }, act(i) { forced = i ? { ...i } : null; }, begin(from = null, at = null, nt = null) { begin(from, at, nt); view.resize(); show('play'); input.reset(w); },
  replay(r) { const keepWear = save.wear; save.wear = r.wears || null; begin(r.from, r.room); save.wear = keepWear; play = { ...r, t: 0, i: 0, at: r.in[0] || [0, w.want.x, w.want.y] }; show('play'); },
};
link(); $('#ver').textContent = VERSION; if (window.self !== window.top) $('[data-do=send]').hidden = true; // no sharing out of a frame
label(); if (q.has('room') && HOUSE.rooms.some(r => r.id === q.get('room'))) { fair = false; game.begin(null, q.get('room')); } else if (q.get('nacht') >= 1 && q.get('nacht') <= NIGHTS.length) game.begin(null, null, q.get('nacht') - 1); else if (q.has('still')) game.begin(); else { title(); if (q.has('ochs')) trial(); }
if (q.has('watch')) import('./proof.js').then(m => { demo = true; fair = false; game.replay(m.PROOF); }); // only a show: nothing of it is saved
requestAnimationFrame(t => { last = t; frame(t); window.ready = true; });
