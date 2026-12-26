// The shell: title, pause, end of a night, saving, sharing. Rules live in sim.js, the picture and the finger in view.js, the nights in nights.js.
import { NIGHTS, CASTLE } from './nights.js'; import { createStage, scene } from './view.js'; import { createAudio } from './audio.js'; import { portrait } from './geist.js'; import { bedSVG, gemSVG } from './icons.js';
export const VERSION = '0.7.0';
const $ = s => document.querySelector(s), q = new URLSearchParams(location.search), KEY = 'langfinger:v3', C = NIGHTS.length, CLOTHED = ['hut', 'fliege', 'monokel', 'uhr'];

// ---- saved: settings, the nights done (2: without being caught), the best round of the castle, what the player has learned -----------
const NEW = () => ({ mute: false, music: 'bass', got: {}, open: false, best: 0, knows: 0, tries: 0, lost: {} }); // lost: how often a night was lost in a row, it gets a little easier each time
let save = NEW(); try { const s = JSON.parse(localStorage.getItem(KEY)) || {}, old = JSON.parse(localStorage.getItem('langfinger:v2')) || {}; /* before 0.7 the nights had other rules: only the sound settings are taken over */
  save.mute = (s.mute ?? old.mute) === true; if ((s.music ?? old.music) === 'ruhig') save.music = 'ruhig'; for (const k of ['best', 'knows', 'tries']) if (s[k] > 0) save[k] = Math.min(999, s[k] | 0); save.open = s.open === true;
  for (const n of NIGHTS) { if (s.got?.[n.id] > 0) save.got[n.id] = s.got[n.id] > 1 ? 2 : 1; if (s.lost?.[n.id] > 0) save.lost[n.id] = s.lost[n.id] | 0; } } catch { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const mem = { get knows() { return save.knows; }, set knows(v) { save.knows = v; }, get tries() { return save.tries; } };

const snd = createAudio(), stage = createStage({ ink: $('#ink'), snd, mem, over: w => w.over === 'won' ? won(w) : lost(w) });
let phase = 'title', night = 0, round = 1, last = 0, friend = 0, woken = false, done = null;
const wake = () => { snd.start(); if (!woken) { woken = true; snd.music(save.music); snd.mute(save.mute); } }; for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, { capture: true });
document.body.classList.toggle('pointer', matchMedia('(hover:hover) and (pointer:fine)').matches);

// ---- nights -----------------------------------------------------------------------------------------------------------
const data = i => NIGHTS[i] || CASTLE, wear = () => CLOTHED.filter(id => save.got[id]);
/** Which of the short nights is next, or the castle. */
const upNext = () => { const i = save.open ? -1 : NIGHTS.findIndex(n => !save.got[n.id]); return i < 0 ? C : i; };
/** What stands on the card before a night: what is new, and what helps. */
const words = i => i < C ? [data(i).say, data(i).tip] : [save.best || friend ? `Nacht ${save.best + 1} im ganzen Schloss.` : CASTLE.say, friend ? `Jemand hat ${friend === 1 ? 'eine Nacht' : friend + ' Nächte'} geschafft.` : CASTLE.tip];
const target = i => { const n = data(i); return i === C ? 'stern' : n.id; };
function begin(i, r = i === C ? save.best + 1 : 1, seed) {
  night = i; round = r; save.tries++; store(); stage.set({ night: i, round: r, seed: seed ?? Date.now() % 99991 + 1, mercy: i === C ? 0 : save.lost[data(i).id] || 0, wear: wear().filter(id => id !== data(i).id) }); // what is stolen again is not worn before
  const c = cards.map(n => $('#' + n)).find(e => !e.hidden); phase = 'play'; $('#hud').hidden = false; document.activeElement?.blur?.(); if (c) { c.classList.add('gone'); setTimeout(() => { c.classList.remove('gone'); if (phase === 'play') c.hidden = true; }, 240); } stage.play();
}

// ---- the cards ----------------------------------------------------------------------------------------------------------
const cards = ['title', 'pause', 'end'];
function show(name) { phase = name; for (const c of cards) { $('#' + c).hidden = c !== name; $('#' + c).classList.remove('gone'); } $('#hud').hidden = !!name; setTimeout(() => $('#' + name + ' .gold').focus({ preventScroll: true }), 0); }
function title() {
  const c = $('#title'), i = upNext(), [say, tip] = words(i), again = i || save.best || save.tries; scene(c.querySelector('.pic'), 'steal', target(i), wear()); c.querySelector('.say').textContent = say; c.querySelector('.tip').textContent = tip; if (!i && !save.tries) c.querySelector('.say').innerHTML = say + '<br>Fledermäuse haben keine Hände. Dein Schatten schon.';
  c.querySelector('.gold').textContent = again ? 'Weiter' : 'Los'; $('#end').dataset.next = i; show('title');
}
function pause() {
  if (phase !== 'play' || stage.w.over) return; stage.pause(); const p = $('#pause'), n = data(night); label(); scene(p.querySelector('.pic'), 'steal', target(night), stage.w.over ? wear() : wear().filter(id => id !== n.id)); p.querySelector('h2').textContent = night === C ? `Das ganze Schloss, Nacht ${round}` : n.name; p.querySelector('.tip').textContent = n.tip;
  p.querySelector('.hangers').replaceChildren(...NIGHTS.map((m, i) => { const b = document.createElement('button'), has = save.got[m.id]; b.type = 'button'; b.innerHTML = gemSVG(m.id, !has); b.title = m.name; b.setAttribute('aria-label', m.name + (has > 1 ? ', ohne erwischt zu werden' : has ? ', geschafft' : '')); b.className = (i === night ? 'on ' : '') + (has > 1 ? 'star' : ''); if (i === night) b.setAttribute('aria-current', 'true'); b.onclick = () => begin(i); return b; }));
  const c = p.querySelector('.castle'); c.hidden = !save.open || night === C; c.onclick = () => { save.open = true; begin(C); }; show('pause');
}
const resume = () => { if (phase !== 'pause') return; phase = 'play'; $('#pause').hidden = true; $('#hud').hidden = false; document.activeElement?.blur?.(); stage.play(); };
let sure = 0; const label = () => { $('[data-do=music]').textContent = 'Musik: ' + (save.music === 'bass' ? 'Bass' : 'ruhig'); $('[data-do=mute]').textContent = 'Ton: ' + (save.mute ? 'aus' : 'an'); const r = $('[data-do=reset]'); r.textContent = 'Alles zurücksetzen'; r.classList.remove('sure'); sure = 0; };

const framed = window.self !== window.top, two = v => String(v).padStart(2, '0');
/** One second is one minute, from midnight. */
const clock = w => { const m = Math.max(1, Math.round(w.t / 60)); return `${m / 60 | 0}:${two(m % 60)} Uhr`; }, caughtSay = n => n ? n === 1 ? 'Einmal erwischt.' : n + '-mal erwischt.' : 'Kein einziges Mal erwischt!';
function card({ bed = false, face = false, pic = 'steal', h, say = '', next = '', tip = '', go, to, share = false }) {
  const c = $('#end'), p = c.querySelector('.pic'); p.hidden = bed; c.querySelector('.scene').hidden = !bed; c.querySelector('.scene').innerHTML = bed ? bedSVG() : ''; p.classList.toggle('portrait', face); if (face) portrait(p, wear()); else if (!bed) scene(p, pic, pic === 'lost' ? null : target(night), wear());
  c.querySelector('h2').textContent = h; c.querySelector('.say').textContent = say; c.querySelector('.next').textContent = next; c.querySelector('.tip').textContent = tip; c.querySelector('.then').hidden = !next && !tip; c.querySelector('.row .gold').textContent = go; c.querySelector('[data-do=send]').hidden = !share || framed; c.dataset.next = to; show('end');
}
function won(w) {
  const n = data(night), how = caughtSay(w.lost); if (night < C) { save.got[n.id] = Math.max(save.got[n.id] || 0, w.lost ? 1 : 2); delete save.lost[n.id]; } else { save.best = Math.max(save.best, round); done = { round, at: clock(w) }; } if (night >= C - 1) save.open = true; store();
  const to = Math.min(night + 1, C), [next, tip] = words(to); if (night === C) return card({ bed: true, h: `Um ${clock(w)} im Sarg`, say: `Nacht ${round} geschafft. ${how}`, next: CASTLE.tip, go: `Nacht ${round + 1}`, to: C, share: true });
  if (night === C - 1) return card({ bed: true, h: 'Endlich im eigenen Bett', say: how, next: CASTLE.say, tip: 'Hol dir alles in einer Nacht zurück.', go: 'Das ganze Schloss', to: C });
  card({ face: CLOTHED.includes(n.id), h: n.done, say: how, next, tip, go: 'Weiter', to });
}
const SAYS = ['Hab ich dich, Schatten!', 'Durch die Wand? Ich nehme die Tür, wie jeder andere.', 'Hier spukt es nicht. Das wüsste ich.', 'Hundert Jahre kein Urlaub. Und dann du.', 'Schon wieder du!'];
function lost(w) { const n = data(night); if (night < C) save.lost[n.id] = (save.lost[n.id] || 0) + 1; store(); card({ pic: 'lost', h: `„${SAYS[(save.tries - 1) % SAYS.length]}“`, say: night === C ? `Nacht ${round}, dreimal erwischt.` : 'Dreimal erwischt.', tip: night === C ? 'Wird er still, musst du raus, auch wenn etwas fast ab ist.' : n.tip, go: 'Nochmal', to: night }); }
async function send() {
  const url = location.origin + location.pathname + '#n=' + done.round, text = `Ich lag in Nacht ${done.round} schon um ${done.at} im Sarg. Und du?`;
  try { if (navigator.share) return await navigator.share({ title: 'Graf Langfinger', text, url }); await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert'); } catch (e) { if (e?.name !== 'AbortError') toast('Das ging leider nicht'); }
}
let toasted; const toast = t => { $('#toast').textContent = t; $('#toast').className = 'on'; clearTimeout(toasted); toasted = setTimeout(() => $('#toast').className = '', 1800); };
const DO = {
  go: () => begin(+$('#end').dataset.next, phase === 'end' && +$('#end').dataset.next === C && night === C ? stage.w.over === 'won' ? round + 1 : round : undefined), resume, send,
  music: () => { save.music = save.music === 'bass' ? 'ruhig' : 'bass'; store(); label(); snd.music(save.music); }, mute: () => { save.mute = !save.mute; store(); label(); snd.mute(save.mute); if (phase !== 'pause') toast(save.mute ? 'Ton: aus' : 'Ton: an'); },
  reset: b => { const now = performance.now(); if (!sure) { sure = now; b.classList.add('sure'); b.textContent = 'Wirklich alles?'; return; } if (now - sure < 900) return; /* a child's double tap deletes nothing */ save = NEW(); try { localStorage.removeItem('langfinger:v2'); } catch { } store(); snd.music(save.music); snd.mute(false); friend = 0; title(); },
};
let menuAt = [-999, 0, 0]; const sameTap = e => performance.now() - menuAt[0] < 400 && Math.hypot(e.clientX - menuAt[1], e.clientY - menuAt[2]) < 20; $('#menu').addEventListener('pointerup', e => { if (e.pointerType === 'mouse' || phase !== 'play') return; menuAt = [performance.now(), e.clientX, e.clientY]; snd.tick(); pause(); }); // while another finger steers, the browser sends no click
addEventListener('click', e => { if (sameTap(e)) { e.stopPropagation(); e.preventDefault(); } }, true); // and that click must not land on what has just come up under the finger
addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.closest('.gone')) return; snd.tick(); if (b.id === 'menu') return pause(); if (b.dataset.do !== 'reset') label(); DO[b.dataset.do]?.(b); });
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') phase === 'pause' ? resume() : pause(); if (e.key === 'm' || e.key === 'M') DO.mute(); });

// ---- running ------------------------------------------------------------------------------------------------------------
function frame(now) { requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; if (!document.hidden && phase === 'play') stage.frame(Math.max(0, Math.min(.1, real)), real); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (phase === 'play' && !stage.w.over) pause(); else snd.pause(true); store(); } else { last = performance.now(); if (phase === 'play') snd.pause(false); } }); addEventListener('pagehide', store);
let sized; const size = () => { stage.resize(); clearTimeout(sized); sized = setTimeout(() => stage.resize(), 250); }; addEventListener('resize', size); addEventListener('orientationchange', size);
function link() { const m = /^#n=(\d{1,3})$/.exec(location.hash); friend = m ? Math.min(99, +m[1]) : 0; } addEventListener('hashchange', () => { link(); if (phase === 'title') title(); });
window.game = { stage, snd, VERSION, begin, get w() { return stage.w; }, get phase() { return phase; }, get save() { return save; } };
link(); label(); $('#ver').textContent = VERSION; title();
{ const n = +q.get('nacht'); if (n >= 1 && n <= C) begin(n - 1); else if (q.get('schloss') > 0) begin(C, Math.min(99, q.get('schloss') | 0)); } // ?nacht=3, ?schloss=2
requestAnimationFrame(t => { last = t; frame(t); window.ready = true; });
