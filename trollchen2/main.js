// Kein Pony - game loop, input, commentator, screens
(function () {
'use strict';
if (window.UMZIEHEN) return;                         // umzug.js is on its way to the new address, or app.js fetches the saves
const { Sim, TS, W, H, HZ, PW, PH, dareFail, dareWon } = TSim, { LEVELS, WORLDS } = TLevels, { UNTEN } = TUnten, A = TAudio, M = MUSIK, R = TRender, F = STIFT, $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search), DEBUG = Q.get('debug') === '1', STEP = 12, AK = TAkte;
// ---- storage ----
// Several people can play on one device: everybody has an own save, the first one keeps the old key. Switching reloads the page.
const LEUTE = 'trollchen2_leute', OPFER = 'trollchen2_opfer', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const leute = (l => l && Array.isArray(l.list) && l.list[l.cur] ? l : { cur: 0, list: [{ n: '', k: 'trollchen2_v1' }] })(read(LEUTE));
const KEY = leute.list[leute.cur].k, nameOf = i => leute.list[i].n || 'Spieler ' + (i + 1), me = () => nameOf(leute.cur);
const FRESH = () => ({ done: {}, deaths: 0, hat: '', own: [], day: {}, tower: 0, set: { music: true, sfx: true, voice: true, calm: false }, last: 0, skip: {}, dare: {}, fig: 1, sock: {}, down: {}, tally: {}, find: [], wait: 2, hop: '', spur: '', akte: AK.blank(), horst: 0, duel: 0, zettel: 0, rd: {}, post: [] });
const save = Object.assign(FRESH(), read(KEY) || {}); save.akte = Object.assign(AK.blank(), save.akte);
if (!save.akte.v) { save.akte.v = 2; save.akte.k = save.akte.z = save.akte.f = 0; }   // before 3.3.3 these three were counted wrongly
let alt = false, voll = false;                       // alt: another tab has written this save, so this one must not write any more
const store = () => { if (alt) return false; try { TApp.set(KEY, JSON.stringify(save)); if (leute.list.length > 1 || leute.list[0].n) TApp.set(LEUTE, JSON.stringify(leute)); dispatchEvent(new Event('spielstand')); /* for the app, on the web nobody listens */ return true; } catch (e) { if (!voll && G.mode !== 'editor') { voll = true; say('Speicher voll. Ich merke mir jetzt nichts mehr.', 1); } return false; } };
// The tab in front takes over what the other one has achieved and goes on writing; a tab in the back stops and reloads when it is looked at.
function dazu(q) {
  for (const [i, d] of Object.entries(q.done)) { const m = save.done[i]; if (!m) save.done[i] = d; else { m.m |= d.m; m.d = Math.min(m.d, d.d); if (d.t < m.t) { m.t = d.t; m.g = d.g; m.h = d.h; } } }
  for (const k of ['skip', 'dare', 'sock', 'down', 'day']) save[k] = Object.assign({}, q[k], save[k]); for (const k of ['deaths', 'tower', 'horst', 'duel']) save[k] = Math.max(save[k], q[k]); save.zettel |= q.zettel; save.find = [...new Set(save.find.concat(q.find))];
  for (const [k, max] of [['own', 60], ['post', 10]]) { const da = new Set(save[k].map(lkey)); for (const l of q[k]) if (!da.has(lkey(l)) && !(k === 'own' && save.own.some(o => o.name === l.name)) && save[k].length < max) save[k].push(l); }
}
addEventListener('storage', e => {
  if (e.key !== KEY && e.key !== LEUTE && e.key !== null) return; let q = null; try { q = e.newValue && JSON.parse(e.newValue); } catch (x) {} if (!q || !document.hasFocus() || document.hidden) { alt = true; return; }
  if (e.key === KEY) { q = gelesen({ app: 'trollchen2-stand', save: q }); if (q) dazu(q.save); else alt = true; return; }
  const i = Array.isArray(q.list) ? q.list.findIndex(p => p.k === KEY) : -1; if (i < 0) alt = true; else { leute.list = q.list; leute.cur = i; }
});
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });      // Safari brings old pages back as they were
const frisch = () => { if (alt && !document.hidden) location.reload(); }; addEventListener('focus', frisch); document.addEventListener('visibilitychange', frisch);
const now = new Date(), XMAS = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() < 7);
const HATS = [['', 'ohne', -1], ['xmas', 'Weihnachten', -2], ['cone', '', 0], ['chef', '', 1], ['helm', '', 2], ['cap', '', 3], ['prop', '', 4], ['crown', '', 5], ['besen', '', 6], ['pants', 'für 3 Mutproben', -3, 3], ['heap', 'für alle Mutproben', -3, 99], ['ente', 'Badeente', -4], ['topf', 'Kochtopf', -4], ['fisch', 'Fisch', -4], ['rolle', 'Klorolle', -4], ['poempel', 'Pömpel', -4], ['pony', 'Steckenpferd', -4]];
const DARES = LEVELS.filter(l => l.dare), dares = () => DARES.filter(l => save.dare[l.id]).length;
const worldDone = w => LEVELS.filter(l => l.world === w).every(l => save.done[l.id]), hatOk = h => h[2] === -1 || (h[2] === -2 ? XMAS : h[2] === -4 ? save.find.includes('hut:' + h[0]) : h[2] === -3 ? dares() >= Math.min(h[3], DARES.length) : worldDone(h[2]));
// ---- who can play, and what turns up by chance ----
const DEEP = Object.keys(UNTEN).map(Number), upper = i => !!(save.done[i] && save.done[i].m & 2), pairs = () => DEEP.filter(i => upper(i) && save.sock[i]).length;
const FIGS = [
  { n: 'Rübe', f: 1, ok: () => true }, { n: 'Zottel', f: 0, how: 'kommt beim ersten Sockenpaar', ok: () => pairs() > 0, hi: 'Zottel ist da! Jemand hat ein Sockenpaar gefunden, da wird man neugierig.' },
  { n: 'Klotz', f: 2, how: 'wohnt hinter dem Endgegner', ok: () => !!save.done[23], hi: 'Klotz spielt jetzt mit. Grumbold war sein Chef.' }, { n: 'Horst', f: 3, how: 'will erst sechs Sockenpaare', ok: () => pairs() >= 6, hi: 'Horst hat seine Socken wieder. Er spielt mit. In der Freizeit.' }];
const figOk = q => DEBUG || q.ok(), figNow = () => { const q = FIGS.find(x => x.f === save.fig); return q && figOk(q) ? q.f : 1; };
// Finds: every one turns up exactly once, after an irregular number of new achievements. No dates, no streaks, nothing expires.
const FINDS = { 'hut:ente': 'eine Badeente. Für den Kopf.', 'hop:hupe': 'eine Hupe. Springen klingt jetzt anders.', 'hut:topf': 'ein Kochtopf. Riecht nach Suppe.', 'spur:klecks': 'nasse Farbe an den Füßen.', 'hut:fisch': 'ein Fisch. Er war vorher auch schon tot.', 'hop:pups': 'ein Geräusch. Du wirst es beim Springen hören. Alle werden es hören.', 'hut:rolle': 'eine Klorolle. Fast voll.', 'spur:staub': 'ein Staubwölkchen. Es läuft dir nach.', 'hut:poempel': 'ein Pömpel. Unbenutzt. Angeblich.', 'hop:quak': 'ein Quaken. Die Ente dazu fehlt.', 'spur:glut': 'heiße Sohlen.', 'hut:pony': 'ein Besenstiel mit Pferdekopf. Also kein Pony.' };
function luck(n) { const left = Object.keys(FINDS).filter(k => !save.find.includes(k)); if (!n || !left.length || --save.wait > 0) return ''; save.wait = 2 + (Math.random() * 4 | 0); const k = left[Math.random() * Math.min(5, left.length) | 0], [a, b] = k.split(':'); save.find.push(k); save[a === 'hut' ? 'hat' : a] = b; return 'Lag im Weg: ' + FINDS[k]; }
const HOP = { hupe: () => { A.f('sawtooth', 233, 220, .16, .13); A.f('sawtooth', 294, 277, .16, .1); }, pups: () => { A.f('sawtooth', 95 + Math.random() * 30, 48, .2, .3); A.n(.16, 'lowpass', 420, 2, .3); }, quak: () => { A.f('square', 620, 380, .09, .13); A.f('sawtooth', 560, 330, .11, .12, .02); } };
const hop = () => (save.find.includes('hop:' + save.hop) && HOP[save.hop] || (() => A.jump()))();
// Which music: a hook per world, later worlds alternate with the older tracks
const tune = i => (i >> 3) % 3, older = i => i >> 3 >= 3 && i % 2 === 0;
const play = i => older(i) ? M.want(String(i >> 3)) : M.want(tune(i));
const doneCount = () => LEVELS.filter(l => save.done[l.id]).length, open = i => DEBUG || i <= doneCount() + LEVELS.filter(l => save.skip[l.id] && !save.done[l.id]).length + 2;     // always up to three stages to choose from
const fmt = t => (t / HZ).toFixed(1).replace('.', ',') + ' s', hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = h * 33 ^ s.charCodeAt(i); return (h >>> 0).toString(36); };

const G = { mode: 'play', kind: 'story', idx: 0, level: null, sim: null, acc: 0, deaths: 0, again: 0, said: new Set(), rec: [], ghost: null, gi: 0, demo: null, hearts: 0, floor: 0, over: 0, lastDie: '', same: 0, idleSaid: 0 };

// ---- input: always derived from what is pressed right now, so no key can get stuck ----
const held = { keys: 0, touch: 0, mouse: 0 }, pads = [...document.querySelectorAll('.key')];
let pressedSince = false;
const inputNow = () => held.keys | held.touch | held.mouse;
function show() { const v = held.touch | held.mouse; pads.forEach(p => p.classList.toggle('on', !!(v & p.dataset.k))); }
function hit(x, y) { let best = 0, bd = 1e9; for (const p of pads) { const r = p.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = +p.dataset.k; } } return bd < 30 ? best : 0; }
function touches(e) {
  if (e.type === 'touchend') unlock();              // iOS and Chrome only count the end of a touch as permission for sound
  if (e.type === 'touchstart') { unlock(); document.body.classList.remove('keyb'); layout(); }
  let v = 0; if (G.mode === 'play' && !e.target.closest?.('button')) { for (const t of e.touches) v |= hit(t.clientX, t.clientY); if (e.cancelable) e.preventDefault(); }
  else if (G.mode === 'play') for (const t of e.touches) if (!t.target.closest?.('button')) v |= hit(t.clientX, t.clientY);
  if (e.type === 'touchstart' && horstOn() && !e.target.closest?.('button')) for (const t of e.changedTouches) if (!hit(t.clientX, t.clientY)) horstTap(t.clientX, t.clientY);
  if (v & ~held.touch) pressedSince = true; held.touch = v; show();
}
for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(t, touches, { passive: false });
const mouse = e => { if (e.pointerType && e.pointerType !== 'mouse') return; const v = e.type !== 'pointerup' && (e.buttons & 1) && G.mode === 'play' && !document.body.classList.contains('keyb') && !e.target.closest?.('button') ? hit(e.clientX, e.clientY) : 0; if (e.type === 'pointerdown') { unlock(); if (horstOn() && !v && (e.buttons & 1) && !e.target.closest?.('button')) horstTap(e.clientX, e.clientY); } if (v & ~held.mouse) pressedSince = true; held.mouse = document.body.classList.contains('keyb') ? 0 : v; show(); };
for (const t of ['pointerdown', 'pointermove', 'pointerup']) document.addEventListener(t, mouse);
const KEYS = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4 };
const typing = e => /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || $('dlg').open || $('rep').open || $('akte').open;
addEventListener('keydown', e => {
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = KEYS[e.code];
  if (k && G.mode === 'play') { e.preventDefault(); if (!e.repeat) { unlock(); held.keys |= k; pressedSince = true; if (!document.body.classList.contains('keyb')) { document.body.classList.add('keyb'); layout(); } } }
  else if (e.code === 'KeyR' && G.mode === 'play') restart();
  else if (e.code === 'KeyT' && G.mode === 'play' && !e.repeat) hintTap();
  else if (e.code === 'Escape') { if (G.tipOpen) closeTip(); else if (G.film) filmEnd(); else if (G.mode === 'play') pause(); else if (G.mode === 'pause') resume(); else if (G.mode === 'map') TMenue.zurueck(); }
  else if (e.code === 'Space' && G.mode !== 'play' && e.target.closest?.('button') && !e.target.classList.contains('go')) return;
  else if (G.mode === 'card' && k && !e.repeat && performance.now() - G.cardAt > 500) { e.preventDefault(); $('cBtns').querySelector('.go')?.click(); }
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) held.keys &= ~k; });
function release() { held.keys = held.touch = held.mouse = 0; show(); }
addEventListener('blur', () => { release(); if (G.mode === 'play' && G.sim && G.sim.t > 60 && !G.tipOpen && !G.demo && !G.film && !$('dlg').open) pause(); }); addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { release(); if (document.hidden) { if (G.mode === 'play' && G.sim && G.sim.t > 60) pause(); } });
let unlocked = false;
function unlock() { A.init(); if (!unlocked && A.ctx) { unlocked = true; for (const k of ['music', 'sfx', 'voice']) A.set(k, save.set[k]); ['teleport', 'death_1', 'win', 'spike', 'bridge', 'levelStart'].forEach(c => A.load(c)); setTimeout(() => ['death_2', 'death_3', 'flip', 'fade', 'move', 'death_4'].forEach(c => A.load(c)), 4000); if (!save.last && G.kind === 'story' && G.idx === 0 && !G.level.under) setTimeout(() => { if (G.mode === 'play' && !inputNow() && G.sim.t < 900 && !G.sim.way) say('Ah. Du bist wach.', 1); }, 350); } }

// ---- commentator ----
let capT = 0, lastSay = -9e9;
function caption(t, sec) { if (G.mode === 'editor') return; $('cap').firstElementChild.textContent = t; $('cap').classList.add('on'); clearTimeout(capT); capT = setTimeout(() => $('cap').classList.remove('on'), (sec || Math.max(1.9, .9 + t.length * .055)) * 1000); }
A.onCaption = (t, d) => caption(t, d + .5);
// lv: a sentence that belongs to a stage. It may interrupt, and nothing general talks over it.
function say(t, force, lv) {
  const n = performance.now(), busy = A.busy(); if (!force && (n - lastSay < 2500 || busy)) return false; lastSay = n; const id = TStimme.has(t);
  if (id && !(busy && G.lvTalk && !lv) && A.sagen(id)) G.lvTalk = !!lv; else if (!busy) { G.lvTalk = false; A.ahem(); } caption(t); return true;
}
const decks = {}, pick = (k, list) => { if (!decks[k] || !decks[k].length) decks[k] = list.slice().sort(() => Math.random() - .5); return decks[k].pop(); };
const LINES = {
  spike: ['Spitz. Wie der Name schon sagt.', 'Der Stachel war zuerst da.', 'Ich hätte dich gewarnt. Hätte.', 'Du hast ihn gefunden.'],
  saw: ['Sie dreht sich nur. Für mehr kann sie nichts.', 'Die Säge hat Vorfahrt. Immer.', 'Knapp daneben. Also mittendrin.'],
  fall: ['Der Boden ist normalerweise zuverlässiger.', 'Unten ist auch ein Ort.', 'Da war kein Boden. Jetzt weißt du es.', 'Schwerkraft: funktioniert.'],
  crush: ['Von oben kommt auch was.', 'Der Klotz wollte nur kuscheln.', 'Etwas flach, dieser Versuch.'],
  guard: ['Verhaftet. Versuch es mit Verkleidung.', 'Horst ist sehr stolz auf sich.', 'Die Wache hat dich gesehen. Alle haben dich gesehen.', 'Von oben sind Wachen übrigens empfindlich.'],
  same: ['Dieselbe Stelle. Ich schreib’s auf.', 'Die Falle hat sich nicht bewegt. Du auch nicht.', 'Wieder da. Ihr kennt euch ja jetzt.', 'Die dritte Meinung wird auch nicht anders.'],
  first: ['Beim ersten Versuch. Das war so nicht geplant.', 'Ohne Sturz. Verdächtig.', 'Fehlerfrei. Ich prüfe das nach.'],
  hard: ['Das hat gedauert. Hat sich aber gelohnt.', 'Geschafft. Ich hatte schon Tee gekocht.', 'Dranbleiben kannst du jedenfalls.'],
  idle: ['Du stehst. Ist das Taktik?', 'Lass dir Zeit. Die Tür wird nicht jünger.', 'Ich sag jetzt nichts.', 'Die Pausentaste ist oben rechts.'],
  kind: ['Du bist nah dran. Ehrlich.', 'Soll ich es vormachen? Steht oben beim Tipp.', 'Kurz durchatmen. Dann klappt das.'],
};
// Proverbs, slightly off, and things somebody famous almost said. Each one is heard once before any of its occasion comes back
// (save.rd), with minutes in between: more often would be a tic.
const REDEN = {
  leben: ['Das Leben ist kein Ponyhof. Das hier auch nicht.'],
  fall: ['Es ist noch kein Meister vom Himmel gefallen. Du schon.', 'Viele Wege führen nach unten.', 'Hochmut kommt vor der Kante.', 'Stille Wasser sind tief. Löcher auch.', 'Was der Troll nicht kennt, da fällt er rein.', 'Ich denke, also falle ich.', 'Ein kleiner Schritt für dich. Ein tiefes Loch für die Menschheit.', 'Da liegt der Hase im Pfeffer. Und der Troll im Loch.'],
  spike: ['Wer A sagt, muss auch Aua sagen.', 'Morgenstund hat Stacheln im Mund.', 'Wer nicht hören will, muss hüpfen.', 'Keine Rose ohne Dornen. Die Rose ist heute aus.', 'Mit Speck fängt man … keine Ponys.', 'Veni, vidi, autsch.', 'Und wenn er nicht gestorben ist … Ach so. Doch.', 'Es war einmal ein Troll. War.'],
  saw: ['Wo gehobelt wird, fallen Trolle.', 'Halbe Sachen macht hier nur die Säge.', 'Ich komme wieder, sagt die Säge.', 'Der frühe Troll fängt die Säge.', 'Viele Köche verderben den Brei. Bei dir reicht eine Säge.'],
  crush: ['Alles Gute kommt von oben. Das hier auch.', 'Lieber den Spatz in der Hand als den Klotz auf dem Kopf.', 'Der Klügere gibt nach. Der Klotz nicht.', 'Sein oder nicht sein. Platt sein.', 'Pünktlichkeit ist die Höflichkeit der Klötze.'],
  guard: ['Wer zuletzt lacht, ist Horst.', 'Lügen haben kurze Beine. Horst auch. Er ist trotzdem schneller.', 'Du kannst nicht vorbei! Das wollte Horst schon immer mal sagen.', 'Wenn zwei sich streiten, freut sich Horst.'],
  same: ['Durch Schaden wird man Stammkunde.', 'Steter Tropfen höhlt den Troll.', 'Aller guten Dinge sind drei. Du hast da etwas falsch verstanden.', 'Gebranntes Kind scheut das Feuer. Du offenbar nicht.', 'Spieglein, Spieglein an der Wand, wer liegt da schon wieder im Sand?', 'Man soll aufhören, wenn es am schönsten ist. Also noch lange nicht.'],
  win: ['Auch ein blindes Huhn findet mal die Tür.', 'Ende gut, Tür zu.', 'Man soll die Tür nicht vor dem Abend loben.', 'Ente gut, alles gut. Pony fehlt.', 'Ich glaub, mein Pony pfeift.', 'Einem geschenkten Pony schaut man nicht ins Maul. Du bekommst aber keins.'],
  idle: ['Kommt Zeit, kommt Säge.', 'In der Ruhe liegt der Troll.', 'Schau mal da, ein rosarotes Pony! Reingelegt.', 'Wo ist Horst? Doch nicht etwa beim Ponyreiten?', 'Gut Ding will Pony haben.', 'Ich bin dein Vater. Quatsch. Ich bin nur der Erzähler.'],
  start: ['Das wird ein Spaziergang. Für mich.', 'Der Weg ist das Ziel. Sagt der Weg.', 'Houston, wir haben kein Pony.', 'Lieber eine Katze im Sack als ein Pony.', 'Möge der Boden mit dir sein.', 'Wer im Glashaus sitzt, soll nicht hüpfen.'],
};
const PONY = REDEN.idle[2], WO = REDEN.idle[3]; let redeT = 0, letzte = '';
function rede(k, p) {
  const n = performance.now(); if (G.kind !== 'story' || G.demo || A.busy() || !REDEN[k] || n - redeT < (redeT ? 150e3 : 45e3) || Math.random() > p) return false;
  const horst = (G.level.bodies || []).some(b => b.k === 'guard'), neu = t => !save.rd[TStimme.key(t)], l = (Object.keys(save.rd).length ? REDEN[k] : REDEN.leben).filter(t => t !== WO || !horst); if (!l.some(neu)) for (const t of l) if (t !== letzte || l.length < 2) delete save.rd[TStimme.key(t)];
  const r = l.filter(neu), t = r[Math.random() * r.length | 0]; if (!say(t, 1)) return false; save.rd[TStimme.key(t)] = 1; letzte = t; redeT = n; store();
  if (t === PONY && !G.under) R.gast = { k: 'pony', t: -4.5, x: 0 };      // and then there is one after all
  return true;
}
// the music follows the falls in rounds of 12: a semitone up at 3, 6 and 9, faster at 10, 11 and 12, then all over again
const ROUND = 12, inRound = d => d ? (d - 1) % ROUND + 1 : 0;
function deathTalk(s) {
  save.deaths++; const d = G.deaths, spot = s.cause + (s.x / 30 | 0) + ',' + (s.y / 30 | 0); G.same = spot === G.lastDie ? G.same + 1 : 0; G.lastDie = spot;
  if ([50, 100, 250, 500, 1000].includes(save.deaths)) return say(save.deaths + ' Stürze insgesamt. Ich hab mitgezählt, damit du nicht musst.', 1);
  if (d > 15 && d % 3) return;                    // silence is a joke too, and kinder
  if (inRound(d) === 9 || d > ROUND && inRound(d) === 1) return;   // begin() has a line about the music
  if (d === 8) return say(LINES.kind[1], 1); if (d === 12 && canSkip()) return say('Überspringen geht auch. Oben beim Tipp. Ich verrate nichts.', 1); if (d > 12 && Math.random() < .5) return say(pick('kind', [LINES.kind[0], LINES.kind[2]]), 1);
  if (rede(G.same === 2 ? 'same' : s.cause, .4)) return;
  if (G.same === 2) return say(pick('same', LINES.same), 1);
  if (d === 1 || Math.random() < .5) { if (A.speak(d <= 3 ? 'death_1' : d <= 7 ? 'death_2' : d <= 12 ? 'death_3' : 'death_4')) return; }
  if (Math.random() < .6) say(pick(s.cause, LINES[s.cause] || LINES.spike));
}

// ---- levels ----
const lkey = l => hash(l.map.join('') + JSON.stringify([l.bodies, l.rules]));
const unpack = p => { const o = []; for (const [n, i] of p) for (let k = 0; k < n; k++) o.push(i); return o; };
const fromProof = s => { const o = []; for (const c of s) for (let k = 0; k < STEP; k++) o.push(+c); return o; };
function start(kind, idx, level, o = {}) {
  G.trans = R.trans = null; G.top = level; G.under = !!(o.under && kind === 'story' && UNTEN[idx]); if (G.under) level = UNTEN[idx];
  G.kind = kind; G.idx = idx; G.level = level; G.world = level.world | 0; G.deaths = 0; G.said.clear(); G.back = null; G.gast = !!o.gast; G.demo = G.film = G.D = null; G.takes = []; G.lastDie = ''; G.same = 0; G.tips = 0; G.carry = 0; G.dolls = []; G.laid = 0; G.parts = null; G.lvTalk = false; /* the narrator may finish his sentence */ for (const r of level.rules || []) for (const a of r.do) if (a[1] === 'say' && A.ctx) { const id = TStimme.has(a[2] || ''); if (id) A.clip(id, 'stimme/'); } G.dareGo = !!o.dare; G.title = kind === 'story' && idx === 0; R.marks = []; G.solved = null;
  if (kind === 'story' && !o.gast) { if (save.last !== idx) { save.last = idx; store(); } }
  logRun(); G.sim = null; newLog(); A.deaths = 0; M.mood(0, 0); hideAll(); if (!A.busy()) $('cap').classList.remove('on'); G.mode = 'play';
  if (G.under) M.want(tune(idx), 'unten'); else if (kind === 'story') play(idx); else if (kind === 'custom') M.want(1); else M.want(kind === 'day' ? 2 : kind === 'duell' ? 1 + G.du.n % 2 : ((G.floor | 0) + 1) % 3);
  begin(); R.iris = 1; R.irisTo = 0; R.irisAt = [G.sim.x + 7, G.sim.y]; title(); if (kind === 'story' && !G.under && level.zettel && !(save.zettel >> (idx - 48) & 1) && !o.dare) { R.gast = null; layout(); return zettel(idx, level); }
  if (dareOn()) say('Mutprobe: ' + level.dare.t, 1);
  if (!o.quiet && !dareOn() && kind === 'story' && idx > 0 && Math.random() < .3) setTimeout(() => { if (G.mode === 'play' && !G.trans && G.sim.t < 200 && !rede('start', .5)) A.speak('levelStart'); }, 500);
  // now and then somebody passes by in the background
  G.pony = 0; R.gast = kind === 'story' && !G.under && idx > 1 && Math.random() < .16 ? { k: ['klo', 'ente', 'auge', 'pony'][Math.random() * 4 | 0], t: -2 - Math.random() * 5, x: 90 + Math.random() * 180 } : null; layout();
}
// ---- world 7: whoever falls stays behind as a doll. G.dolls: where they stand, G.laid: how many since the last clean-up ----
const PAPPE = ['Der bleibt jetzt da.', 'Den räumt heute keiner weg.', 'Da steht jetzt einer. Vorhin warst das noch du.', 'Sieht dir ähnlich.', 'Schöner Platz. Hast du dir selbst ausgesucht.', 'Haltung sehr gut. Landung na ja.', 'Den kannst du noch brauchen.', 'Pappe nimmt so was nicht persönlich.'];
const FEGEN = ['Horst hat ihn mitgenommen. Wohin, sagt er nicht.', 'Weg. Horst nennt das Streik.', 'Er hat ganz vorsichtig gefegt. Das streitet er ab.'], REST = ['Der Älteste ist jetzt Konfetti.', 'Vier sind einer zu viel. Der Erste ist in Rente.'];
// a note from Horst before the stage, only the first time
function zettel(idx, l) {
  const n = save.deaths, t = n || !l.zettel0 ? l.zettel : l.zettel0; card('Zettel von Horst', t.replace('{mal}', n === 1 ? 'einmal' : n.toLocaleString('de-DE') + '-mal') + '\n\ngez. Horst', [['Na gut', () => { save.zettel |= 1 << (idx - 48); store(); hideAll(); G.mode = 'play'; begin(); R.iris = 1; R.irisTo = 0; }, 1]]);
}
function laid(s) {
  const was = (s.risen || s.dolls).length, L = TSim.layDoll(s), full = was === G.level.dolls && L.length === was && s.cause !== 'fall', neu = L.length > was || full && L[L.length - 1].join() !== (s.risen || s.dolls)[was - 1].slice(0, 2).join();
  G.dolls = L; if (!neu) return; G.laid++; A.f('square', 190, 120, .09, .16, .1); if (full) return say(pick('rest', REST), 1); if (G.deaths > 1 && Math.random() < .5) say(pick('pappe', PAPPE), 1);
}
function newLog() { const lk = lkey(G.level); if (!G.log || G.log.key !== lk) G.log = { key: lk, kind: G.kind, idx: G.idx, level: G.level, runs: [] }; }
function title() { const { kind, level, idx } = G; $('hName').textContent = G.under ? level.name : kind === 'story' ? (idx + 1) + '. ' + level.name : kind === 'day' ? 'Tagesturm' : kind === 'duell' ? (G.du.zwei ? (G.du.shift ? 'Zweite' : 'Erste') + ' Schicht' : 'Raum ' + (G.du.n + 1) + ': ' + level.name) : kind === 'tower' ? 'Etage ' + (G.floor * 3 + 1) + '–' + (G.floor * 3 + 3) : level.name; }
// a best run recorded before a change of the physics may no longer arrive: then there is no ghost (checked once per stage and visit)
const ghosts = {};
function reaches(level, inp) { const s = new Sim(level, { loud: false }); while (s.t < inp.length + 2 && !s.dead && !s.won) s.step(inp[s.t] || 0); return s.won; }
function begin() {
  logRun(); closeTip(); $('bRe').classList.remove('nudge'); G.dareBad = false; G.trans = R.trans = null; document.body.classList.toggle('under', G.under);
  G.sim = new Sim(G.level, { dolls: G.level.dolls ? G.dolls : null }); G.sim.d0 = G.dolls; G.acc = 0; G.rec = []; G.over = 0; G.idleSaid = 0; G.roll = 0; A.rollOff(); G.D = G.kind === 'duell' ? new TDuell.Duell(G.sim, G.du.zwei ? { got: G.got, fill: 165 } : { got: G.got, start: 1, fill: Math.max(85, 210 - G.du.n * 14), skill: Math.min(.92, .3 + G.du.n * .07) }) : null; F.fig = figNow(); R.spur = save.find.includes('spur:' + save.spur) ? save.spur : ''; R.level(G.sim, G.world); R.hat = G.hatNow = hatNow(); A.inv = false; A.near = 0; A.respawn();
  if (G.under) { R.tally = save.tally[G.idx] || 0; R.met = !!save.down[G.idx] && save.down[G.idx] > 1; if (G.carry & 2) for (let i = 0; i < G.sim.tiles.length; i++) if (G.sim.tiles[i] === 'K') G.sim.setTile(i, '.'); }
  const n = inRound(Math.max(0, G.deaths - (G.level.dolls ? G.level.plan.length : 0))), up = Math.min(3, n / 3 | 0), was = A.shift; G.mood = [up, Math.max(0, n - 9)]; M.mood(...G.mood); if (up !== was) { if (!up) say(pick('again', ['So. Von vorn. Die Musik tut, als wäre nichts gewesen.', 'Die Musik hat aufgegeben und fängt neu an. Du auch?', 'Zurück auf Anfang. Gilt nur für die Musik.']), 1); if (up === 3) say(pick('lift', ['Höher geht die Musik nicht. Du bist dran.', 'Noch höher, und nur Hunde hören mit.', 'Das war der letzte Halbton. Mehr hab ich nicht.']), 1); }
  let inp = null; const d = G.kind === 'story' && !G.under && !G.level.dolls && save.done[G.idx]; if (d && d.g && d.h === lkey(G.level)) { inp = unpack(d.g); if (ghosts[G.idx] !== d.g && !reaches(G.level, inp)) { delete d.g; delete d.h; inp = null; store(); } else ghosts[G.idx] = d.g; }
  G.ghost = inp && !G.demo && !save.set.calm ? new Sim(G.level, { loud: false }) : null; G.gin = inp; hud();
}
// ---- the way down (through the scratched gap) and back up (by toilet) ----
function dive(s) {
  logRun(); G.over = 0; const up = R.snap({ sim: s, signs: G.level.signs, deaths: G.deaths }), from = s.x + PW / 2; G.carry = s.cookie ? 1 : 0; G.said.clear(); G.takes = []; G.lastDie = ''; G.same = 0; G.tips = 0; R.marks = []; A.grav(false); A.f('sawtooth', 520, 38, .8, .16); M.stop(); $('cap').classList.remove('on');
  save.down[G.idx] = (save.down[G.idx] || 0) + 1; store(); G.under = true; G.level = UNTEN[G.idx]; newLog(); begin(); title();
  if (R.lv.mask && save.down[G.idx] === 1) R.scratchAt(G.sim.x, 60, 60, 50); const lo = R.snap({ sim: G.sim, hide: 1 }); G.trans = { k: 'dive', end: 1.1 }; R.trans = { k: 'dive', t: 0, up, lo, from, to: G.sim.x + PW / 2 }; R.under = true;
}
function flush(s) {
  logRun(); if (G.demo) { stopDemo(); return say('So. Jetzt du.', 1); } const d = s.body('door'), a = G.level, top = new Sim(G.top), t = top.body('door'), from = [d.x + 12, d.y + 20]; if (s.cookie) G.carry |= 2; say(pick('klo', ['Ist das dein Ernst?', 'Bitte anschnallen.', 'Das bezahlt keine Versicherung.']), 1); A.win(); release();
  const lo = R.snap({ sim: s, hide: 1 }), up = R.snap({ sim: top, signs: G.top.signs, deaths: 0 }); G.sim = s; G.level = a; R.stage(a, G.world, s); G.trans = { k: 'up', end: 2.1, sound: 0 }; R.trans = { k: 'up', t: 0, up, lo, from, to: [t.x + 10, Math.max(40, t.y + 12)], back: true };
}
function transEnd() {
  const k = G.trans.k; G.trans = null; if (k === 'dive') { R.trans = null; M.want(tune(G.idx), 'unten'); say(save.down[G.idx] === 1 ? 'Hallo? Hörst du mich noch?' : pick('dive', ['Schon wieder hier unten.', 'Die Kratzer sind noch von dir.', 'Man gewöhnt sich an die Luft.']), 1); return; }
  const [x, y] = R.trans.to; R.trans = null; G.under = false; document.body.classList.remove('under'); G.level = G.top; title(); G.sim = new Sim(G.top); R.level(G.sim, G.world); G.sim.won = true; G.via = 1; const b = G.sim.body('door'); if (b) b.gone = true; G.sim.x = x - 7; G.sim.y = y; R.puff(x, y, 40, ['#c9ff3f', '#7a4fd0', '#f4fff9'], 190, 60, 5, 1); R.word(['RUMMS!', 'KRACH!', 'SPLASH!'], x, y); R.shake = 12; A.thud(); A.paper(); play(G.idx); won(G.sim);
}
const hatNow = () => { const h = HATS.find(x => x[0] === save.hat); return h && hatOk(h) ? save.hat : ''; };
// ---- bug reports: level data + key presses. The simulation is deterministic, so tools/replay.js repeats the run exactly. ----
const VERSION = '3.9.3', errs = [];
addEventListener('error', e => { if (errs.length < 5) errs.push(String(e.message).slice(0, 200) + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno); });
addEventListener('unhandledrejection', e => { if (errs.length < 5) errs.push('promise: ' + String(e.reason).slice(0, 200)); });
const rle = a => { const o = []; for (let i = 0, j; i < a.length; i = j) { j = i; while (j < a.length && a[j] === a[i]) j++; o.push(a[i] + '*' + (j - i)); } return o.join(' '); };
function runOf(s) { return { end: s.dead ? s.cause : s.won ? 'win' : 'offen', t: s.t, x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100, dolls: G.level.dolls ? s.d0 : undefined, in: rle(G.rec) }; }
function logRun() { const s = G.sim; if (!s || !G.log || G.demo || G.film || !G.rec.length || s.logged) return; s.logged = true; AK.ran(save.akte, s, G.still); G.still = 0; const q = runOf(s); if (q.end === 'offen') q.end = 'abbruch'; G.log.runs.push(q); if (G.log.runs.length > 8) G.log.runs.shift(); }
function report(level, note) {
  const L = G.log, s = G.sim, runs = L ? L.runs.slice() : [], pure = l => { const o = Object.assign({}, l); for (const k of ['ok', 'id', 'tips', 'kritzel', 'strich', 'cols', 'horst', 'zettel', 'zettel0']) delete o[k]; return o; };
  if (L && s && !G.demo && !s.logged && G.rec.length) runs.push(runOf(s));
  const o = { app: 'trollchen2', v: VERSION, date: new Date().toISOString(), note: note || '', kind: level ? 'editor' : L.kind + (L.level.under ? '-unten' : ''), nr: !level && L.kind === 'story' ? L.idx + 1 : undefined, stuerze: G.deaths,
    screen: [innerWidth, innerHeight, devicePixelRatio], ua: navigator.userAgent, errors: errs.slice(), level: pure(level || L.level) };
  if (level && L && runs.length && lkey(level) !== L.key) { if (L.kind === 'custom') o.runLevel = pure(L.level); else runs.length = 0; }       // edited since the last test, or an unrelated stage
  o.runs = runs; return JSON.stringify(o);
}
function openReport(level) {
  release(); const d = $('rep'), n = $('rNote'), out = $('rOut'), st = $('rStat'); n.value = ''; out.hidden = true; st.textContent = 'Darin stehen das Level, deine letzten Versuche und der Browsertyp. Sonst nichts.';
  const text = () => report(level, n.value.slice(0, 500));
  $('rCopy').onclick = async () => { const t = text(); try { await navigator.clipboard.writeText(t); st.textContent = 'Kopiert (' + t.length.toLocaleString('de-DE') + ' Zeichen). Schick es dem, der dir das Spiel gezeigt hat.'; } catch (e) { out.hidden = false; out.value = t; out.focus(); out.select(); st.textContent = 'Der Browser lässt mich nicht. Text markieren und selbst kopieren.'; } };
  $('rFile').onclick = async () => { const r = await TApp.datei('trollchen2-log.json', new Blob([text()], { type: 'application/json' })); if (r !== 'abbruch') st.textContent = { geteilt: 'Weitergegeben.', kopiert: 'Kopiert. Jetzt irgendwo einfügen.', nicht: 'Die Datei will nicht raus. Nimm „Kopieren“.' }[r] || 'Datei gespeichert: trollchen2-log.json'; };
  $('rClose').onclick = () => d.close(); d.showModal(); n.blur();
}
function restart() { if (G.mode !== 'play' || G.trans) return; if (G.demo) return stopDemo(); if (G.sim.won) return; A.ui(); if (G.sim.t > 120 && !G.sim.dead && /tower|duell/.test(G.kind)) { G.deaths++; if (G.kind === 'duell') G.hearts--; } if (G.kind === 'duell' && !G.du.zwei && G.hearts <= 0) return duellAus(); if (G.kind === 'tower' && G.hearts <= 0) return towerEnd(); if (G.level.dolls) { if (G.dolls.length) say('Aufgeräumt. Der Knopf streikt nicht.', 1); G.dolls = []; G.laid = 0; } begin(); }
function hud() {
  const s = G.sim, bits = []; if (G.kind === 'duell') { const D = G.D, e = D ? Math.floor(D.e) : 0; bits.push(D && D.open ? 'Tür offen!' : 'Keks ' + Math.min(5, Math.max(0, G.got) + 1) + '/5'); if (G.du.zwei) bits.push(G.deaths === 1 ? '1 Sturz' : G.deaths + ' Stürze', '●'.repeat(e) + '○'.repeat(3 - e), Math.ceil(G.du.left / HZ) + ' s'); else bits.push('♥'.repeat(Math.max(0, G.hearts)) + '♡'.repeat(Math.max(0, 3 - G.hearts))); $('hInfo').textContent = bits.join(' · '); $('hInfo').className = ''; $('bHint').hidden = true; return; }
  const leise = G.kind === 'story' && G.idx === 0 && !save.done[0] && !G.deaths && !s.way;      // nothing to count before the very first step
  if (G.level.dolls && !G.demo) bits.push('Figuren ' + s.dolls.length + '/' + G.level.dolls);
  if (G.kind === 'tower') bits.push('♥'.repeat(Math.max(0, G.hearts)) + '♡'.repeat(Math.max(0, 5 - G.hearts))); else if (!dareOn() && !leise) bits.push(G.deaths === 1 ? '1 Sturz' : G.deaths + ' Stürze');
  if (!leise) bits.push(fmt(s.t)); if (s.cookie || G.under && G.carry & 2) bits.push(G.under || G.level.unten ? 'Socke!' : 'Keks!'); const da = dareOn(); if (da) { bits.length = 0; bits.push(G.level.dare.t); } $('hInfo').textContent = G.film ? 'Pannenfilm. Alle auf einmal.' : G.demo ? 'Vorführung' : bits.join(' · '); $('hInfo').className = da ? G.dareBad ? 'dare bad' : 'dare' : '';
  $('bHint').hidden = G.sim.won && !G.demo; const ht = G.film ? 'Fertig' : G.demo ? 'Selber spielen' : 'Tipp'; if ($('bHint').textContent !== ht) $('bHint').textContent = ht; $('bHint').classList.toggle('ruf', !!G.demo || G.deaths >= 3); $('bHint').classList.toggle('nudge', !G.demo && !G.tips && G.deaths >= 3);
}
// "Vormachen": the commentator plays the proven solution
function demo() {
  if (G.demo) return stopDemo(); closeTip(); A.ui();
  const go = inp => { logRun(); if (Array.isArray(inp[0])) { G.keep = G.dolls; G.dolls = []; G.parts = inp; inp = inp[0]; } G.demo = inp; hideAll(); G.mode = 'play'; begin(); say('Zuschauen. Nicht klatschen.', 1); };
  if (G.kind === 'story') { const p = (G.under ? TProofU : TProof)[G.idx]; return go(p.p ? p.p.concat(p.in).map(fromProof) : fromProof(p.in)); } if (G.solved) return go(G.solved);
  say('Moment. Ich probiere es kurz selbst.', 1); const l = G.level; solve(l).then(r => { if (G.level !== l) return; if (r.ok && r.valid) { G.solved = fromProof(r.inputs.join('')); if (G.mode === 'play' && !G.demo && !G.sim.won) go(G.solved); } else if (G.mode === 'play') say('Ich finde gerade auch keinen Weg.', 1); });
}
// ---- dares ----
const dareOn = () => G.kind === 'story' && !!G.level.dare && !G.demo && !!(G.dareGo || (save.done[G.idx] && !save.dare[G.idx]));
// "Tipp": a bubble that stops the stage. First a cryptic hint, then a clearer one, then the demo. Any game key closes it.
const canSkip = () => G.kind === 'story' && !G.under && G.deaths >= 10 && !save.done[G.idx] && G.idx < LEVELS.length - 1;
function closeTip() { G.tipOpen = false; $('tip').hidden = true; $('bHint').setAttribute('aria-expanded', 'false'); }
function hintTap() { if (G.kind === 'duell') return; if (G.demo) return demo(); A.ui(); if (G.tipOpen && !moreTips()) return closeTip(); showTip(); }
const moreTips = () => G.kind === 'tower' || G.kind === 'day' ? false : !!G.level.tips && G.tips < G.level.tips.length;
function showTip() {
  if (G.mode !== 'play' || G.sim.won || G.trans) return; const t = tip(), box = $('tipBtns'); G.tipOpen = true; $('tip').classList.toggle('low', G.sim.y < 170); pressedSince = false; $('cap').classList.remove('on'); $('tipText').textContent = t; { const id = TStimme.has(t); if (id) A.sagen(id); } box.textContent = ''; $('tip').hidden = false; $('bHint').setAttribute('aria-expanded', 'true');
  const add = (n, f, go) => { const b = el('button', 'btn' + (go ? ' go' : ''), n); b.onclick = () => { unlock(); f(); }; box.append(b); };
  if (moreTips()) add('Deutlicher', () => { A.ui(); showTip(); }, 1);
  if (G.kind !== 'tower' && (!moreTips() || G.deaths >= 5)) add('Vormachen', demo, !moreTips());
  if (canSkip()) add('Überspringen', () => { A.ui(); save.skip[G.idx] = 1; store(); start('story', G.idx + 1, LEVELS[G.idx + 1], { quiet: 1 }); say('Übersprungen. Das Level tut so, als wäre nichts gewesen.', 1); });
}
// The first hint is cryptic, the second one clearer
const NOTIP = { tower: ['Türme sind von oben nach unten leichter.', 'Schau erst, was sich bewegt. Dann beweg dich.', 'Ganz unten ist die Tür. Mehr weiß ich auch nicht.'], custom: ['Wer das gebaut hat, schweigt. Verdächtig.', 'Frag den, der es gebaut hat. Er lacht bestimmt gerade.', 'Dafür gibt es keinen Tipp. Nur Mitgefühl.'] };
function tip() { const l = G.level, t = l.tips || (l.tip ? [l.tip] : null); if (t) return t[Math.min(G.tips++, t.length - 1)]; G.tips++; return pick('nt' + G.kind, NOTIP[G.kind === 'custom' ? 'custom' : 'tower']); }
function stopDemo() { if (G.film) return filmEnd(); if (G.parts) { G.parts = null; G.dolls = G.keep; } G.demo = null; G.mode = 'play'; begin(); }
let worker = null;
function solve(level, onP) {
  if (worker) worker.terminate();
  return new Promise(res => { try { worker = new Worker('solver.js?v=3.9.3'); } catch (e) { return res({ ok: false, err: 1 }); } const w = worker; let strict = false, found = null; const send = () => w.postMessage({ level: JSON.parse(JSON.stringify(level)), clumsy: !strict, ms: strict ? 20000 : 25000 });
    w.onmessage = e => { if (e.data.progress) { onP && onP(e.data.progress); return; } const r = e.data;
      if (r.ok) { const s = new Sim(level, { loud: false }); for (const i of fromProof(r.inputs.join(''))) s.step(i); r.valid = s.won; r.tight = strict && !found; if (!s.won && !strict) { found = r; strict = true; return send(); } w.terminate(); return res(r); }
      if (!strict) { strict = true; return send(); } w.terminate(); res(found || r); };
    w.onerror = () => res({ ok: false, err: 1 }); send(); });
}

// ---- simulation events -> picture, sound, words ----
// for the accident file: a door counts once per attempt, and only if it moves away from the player
function fled(s, x, y, nx, ny) { if (G.demo || s.fled || Math.hypot(nx - s.x, ny - s.y) <= Math.hypot(x - s.x, y - s.y)) return; s.fled = true; save.akte.k++; }
function events(s) {
  for (const e of s.ev) {
    const P = R.PAL[G.world], cx = s.x + PW / 2, fy = s.g > 0 ? s.y + PH : s.y;
    switch (e[0]) {
      case 'jump': G.demo ? A.jump() : hop(); R.squash = -.6; R.puff(cx, fy, 4, G.under ? '#2fd6ff' : '#d3efe2', 40, 0, 3, .3); if (G.under) R.scratchAt(cx, fy, 8, 40); break;
      case 'land': if (e[1] > 90) { A.land(e[1]); R.squash = Math.min(1, e[1] / 480); if (e[1] > 220) R.puff(cx, fy, 6, G.under ? ['#2fd6ff', '#d08bff'] : '#d3efe2', 60, 0, 3.4, .35); if (G.under) { R.scratchAt(cx, fy, Math.min(60, e[1] / 8), 40 + e[1] / 12); if (e[1] > 300) R.shake = Math.max(R.shake, 5); } } break;
      case 'bonk': A.bonk(); break;
      case 'spring': A.spring(); R.squash = -1; break;
      case 'kick': A.spring(); R.squash = -1; break;
      case 'tile': R.dirty = true; if (e[4] === '.' && e[3] !== '.') R.puff(e[1] * TS + 10, e[2] * TS + 10, 4, [P.tile, P.top], 60, 60, 5, .7); if (e[4] === '#') R.puff(e[1] * TS + 10, e[2] * TS, 3, P.top, 40, 30, 4, .4); break;
      case 'pop': A.spike(); A.troll(); R.shake = Math.max(R.shake, 3); break;
      case 'vanish': A.crumble(); A.troll(); break;
      case 'appear': A.button(); break;
      case 'crumble': A.crumble(); break;
      case 'ghost': (R.ghosted = R.ghosted || {})[e[2] * 18 + e[1]] = 1; break;
      case 'fake': R.dirty = true; A.paper(); R.puff(e[1] * TS + 10, e[2] * TS + 10, 6, e[3] === 'w' ? '#a99fe6' : [P.tile, P.top], 70, 60, 5, .6); break;
      case 'cookie': A.cookie(); R.puff(e[1] * TS + 10, e[2] * TS + 10, 12, ['#ff86b4', '#f4fff9', '#c9ff3f'], 90, 50, 4, .7); if (!G.demo && (G.under || G.level.unten)) { say(G.under ? (upper(G.idx) || G.carry & 1 ? 'Die zweite Socke! Also doch ein Paar.' : 'Eine Socke. Die andere hängt wohl oben.') : save.sock[G.idx] ? 'Da ist ja die andere!' : 'Eine Socke. Eine.', 1); } else if (G.kind === 'duell') { save.duel++; } else if (!G.demo && !G.said.has('k')) { G.said.add('k'); if (!save.cookieSaid) { save.cookieSaid = 1; say('Ein Keks. Behalten darfst du ihn erst an der Tür.'); } } break;
      case 'serve': A.button(); R.puff(e[1] * TS + 10, e[2] * TS + 10, 9, ['#ff86b4', '#f4fff9'], 70, 20, 4, .6); break;
      case 'move': if (e[1] === 'door') { A.rollOff(1); A.hop(); A.troll(); const d = s.body('door'); if (d && d.m === 1) fled(s, d.x, d.y, d.bx, d.by); } break;
      case 'tp': if (e[5] === 'door') { fled(s, e[1], e[2], e[3], e[4]); A.rollOff(1); } A.hop(); R.puff(e[1] + 10, e[2] + 10, 8, '#c9ff3f'); R.puff(e[3] + 10, e[4] + 10, 8, '#c9ff3f'); break;
      case 'thud': A.thud(); R.shake = 9; R.puff(e[1], e[2], 12, 'rgba(255,255,255,.8)', 90, 10, 5, .5); break;
      case 'grav': A.grav(e[1] < 0); A.inv = e[1] < 0; R.squash = -.8; R.flash = .7; R.dirty = true; break;
      case 'ctl': A.grav(e[1] > 0); R.flash = .7; break;
      case 'moon': A.grav(true); R.flash = .4; break;
      case 'alert': A.alert(); break;
      case 'stomp': A.stomp(); R.puff(e[1], e[2], 9, '#c9ff3f', 80, 40, 4, .5); if (!save.stomp) { save.stomp = 1; say('Ein Hut ist kein Helm.'); } break;
      case 'press': if (!R.press[e[1]]) A.button(); R.press[e[1]] = 1; break;
      case 'unlock': A.cookie(); R.dirty = true; R.puff(e[1], e[2], 10, '#c9ff3f'); break;
      case 'dollfall': case 'dolllost': A.thud(); R.puff(e[1] * 20 + 10, e[2] * 20 + 10, 8, '#dfe9ee', 60, 40, 4, .5); R.dirty = true; break;
      case 'blocked': A.paper(); R.puff(e[1] * 20 + 10, e[2] * 20 + 16, 8, ['#dfe9ee', '#f4fff9'], 70, 40, 4, .5); break;
      case 'sweep': A.paper(); R.dirty = true; R.puff(e[1] * 20 + 10, e[2] * 20 + 14, 18, ['#dfe9ee', '#ff86b4', '#0e1020'], 120, 60, 5, .8); if (!G.demo && !G.level.rules.some(r => r.on[0] === 'free' && r.do.some(a => a[1] === 'say')) && Math.random() < .5) say(pick('feg', FEGEN), 1); break;
      case 'neu': if (!G.demo) $('bRe').classList.add('nudge'); break;
      case 'rise': A.troll(); R.dirty = true; R.shake = 5; break;
      case 'poof': case 'fakedoor': A.paper(); R.puff(e[1], e[2] - 6, 16, ['#a99fe6', '#0e1020', '#e4eeea'], 100, 60, 6, .8); if (e[0] === 'fakedoor') A.troll(); break;
      case 'shake': R.shake = e[1]; A.thud(); break;
      case 'dark': R.darkTo = e[1] ? 1 : 0; A.grav(false); break;
      case 'fakewin': A.fanfare(); R.confetti(); break;
      case 'ghostmode': A.died(); setTimeout(() => A.respawn(), 500); R.spirit = !R.spirit; R.puff(cx, s.y + 9, 14, '#f4fff9', 80); R.dirty = true; break;
      case 'freeze': R.flash = .5; A.ui(); break;
      case 'voice': if (!G.demo && !G.said.has(e[1])) { G.said.add(e[1]); lastSay = performance.now(); if (!A.speak(e[1]) && e[1] === 'teleport') caption('Nope.'); } break;
      case 'say': if (!G.demo && !G.said.has(e[1])) { if (e[1] && say(e[1], 1, 1)) G.said.add(e[1]); } break;
      case 'die': died(s); break;
      case 'win': G.under ? flush(s) : won(s); return;
    }
  }
  s.ev.length = 0;
}
const PINK = '#ff5c93', BLOOD = [['#45d6cf', '#ff86b4'], ['#dcebf5', '#8f7bff'], [PINK, '#a82560'], ['#c9d4ff', '#c9ff3f']];
const BELOW = ['Da führt jemand eine Liste.', 'Noch ein Strich. Ordentlich.', 'Die Wand reicht noch eine Weile.', 'Deine Kratzer sind noch da. Immerhin.', 'Unten kann man auch hinfallen. Gut zu wissen.'];
function died(s) {
  if (G.kind === 'story' && !G.under && !G.demo && TSim.fellInto(s, G.level.unten)) { s.ev.length = 0; return dive(s); }
  const x = s.x + PW / 2, y = Math.max(8, Math.min(H - 8, s.y + PH / 2)); R.shake = 11; R.puff(x, y, 22, BLOOD[F.fig].concat('#f4fff9'), 150, 90, 5, .8); if (!G.under && !G.level.dolls) R.marks.push([Math.max(6, Math.min(W - 6, x)), y]); if (R.marks.length > 14) R.marks.shift();
  R.word(BANG[s.cause] || BANG.spike, x, y); G.over = performance.now(); pressedSince = false; if (G.demo) { A.fxDeath(); return; }
  AK.fell(save.akte, s.cause, G.kind === 'story' ? G.idx : null, x, y, G.under); if (G.takes.length < 24 && G.rec.length < 7200) G.takes.push(G.rec.slice()); A.rollOff();
  G.deaths++; A.deaths = G.deaths; A.died(); if (G.kind === 'custom') opfer(0); if (G.kind === 'duell') { save.deaths++; G.hearts--; if (Math.random() < .45) say(pick('du', DUELL), 1); } else if (G.under) { save.deaths++; save.tally[G.idx] = (save.tally[G.idx] || 0) + 1; R.scratchAt(x, y, 70, 74); R.addStroke(); if (A.ctx && A.sfx) M.V.scratch(A.ctx.currentTime + .28, 0, .13, A.fx); if (G.deaths % 2) say(pick('below', BELOW), 1); } else if (G.level.dolls) { save.deaths++; laid(s); if (G.deaths === 8 || G.deaths === 14) say(LINES.kind[1], 1); } else deathTalk(s); if (G.kind === 'tower') G.hearts--; navigator.vibrate?.(25); store(); hud();
}
const BANG = { spike: ['PIKS!', 'AUTSCH!', 'PIEKS!'], saw: ['RATSCH!', 'ZACK!', 'SÄÄÄG!'], fall: ['PLUMPS!', 'UUUPS!', 'TSCHÜSS!'], crush: ['PLATSCH!', 'FLACH!', 'MATSCH!'], puppe: ['HUCH!', 'DRÄNGLER!', 'HINTEN ANSTELLEN!'], guard: ['HAB DICH!', 'ERWISCHT!', 'HALT!'] };
const MED = [['Geschafft', '<path d="M6 22V7l3-4h6l3 4v15z" fill="#c9ff3f"/><path d="M15 3l3 4v15h-5z" fill="#0e1020"/>'], ['Keks', '<circle cx="12" cy="12" r="9" fill="#f4fff9"/><path d="M5 11q2-6 7-6t7 6l-3 2-3 4-3-3z" fill="#ff86b4"/>'], ['Blitz', '<path d="M14 1L4 14h6l-2 9 11-14h-6z" fill="#2fd6ff"/>'], ['Mutprobe', '<path d="M3 11h18c0 6-4 9-9 9s-9-3-9-9z" fill="#0e1020"/><path d="M8.5 15h7v5.500a3.500 3 0 0 1-7 0z" fill="#ff86b4"/><circle cx="8" cy="6" r="2.600" fill="#0e1020"/><path d="M14 7q2-3 5 0" fill="none"/>']];
const SOCK = '<path d="M3 3h6v9l5 3q2 4-2 5l-6-1q-3-2-3-5z" fill="#e58bd0"/>', SOCK2 = '<path d="M14 2h6v8l3 3q1 4-3 4l-4-1q-2-2-2-5z" fill="#ff8be0"/>';
const SPAR = '<path d="M5 6h14v14H5z" fill="#f4fff9"/><path d="M8 10l3 3m0-3l-3 3m5-3l3 3m0-3l-3 3" fill="none"/>';
const medals = (i, m) => { const q = MED.map(x => x.slice()); if (LEVELS[i] && LEVELS[i].dolls) q[2] = ['Sparsam', SPAR]; if (LEVELS[i] && LEVELS[i].unten) { const both = m & 2 && save.sock[i]; q[1] = [both ? 'Sockenpaar' : 'Socke', (m & 2 || !save.sock[i] ? SOCK : '') + (save.sock[i] ? SOCK2 : '')]; } return q; };
const dareZeit = i => i > 7 || worldDone(0);              // dares wait until the first world is done
const parOf = i => Math.round(TProof[i].t * 1.45 + 0.8 * HZ);
const note = t => { (G.notes = G.notes || []).push(t); };
function won(s) {
  A.rollOff(); A.win(); A.near = 0; R.confetti(); release(); G.over = performance.now(); if (G.demo) return;
  let text = '', med = null, neu = 0; G.dareNew = false; const via = G.via; G.via = 0; const had = FIGS.map(q => q.ok());
  if (G.kind === 'story') {
    const doll = G.level.dolls && G.level.plan.length, i = G.idx, d = save.done[i] || { m: 0, t: 1e9, d: 1e9 }, before = d.m; if (!before && !via && !G.deaths && !save.akte.l[i]) save.akte.f++; const wasWorld = worldDone(G.world), par = parOf(i); if (d.h && d.h !== lkey(G.level)) { d.t = 1e9; delete d.g; } d.m |= 1 | (s.cookie || via && G.carry & 1 ? 2 : 0) | (!via && (doll ? G.laid <= doll : s.t <= par) ? 4 : 0); neu = d.m & ~before; let more = 0; if (via && G.carry & 2 && !save.sock[i]) { save.sock[i] = 1; neu |= 2; more = 1; } const rec = !via && d.t < 1e9 && s.t < d.t;
    if (doll) d.t = Math.min(d.t, s.t); else if (!via && s.t < d.t) { d.t = s.t; const g = []; for (const x of G.rec) { const l = g[g.length - 1]; if (l && l[1] === x) l[0]++; else g.push([1, x]); } d.g = g; d.h = lkey(G.level); } d.d = Math.min(d.d, G.deaths); save.done[i] = d; med = d.m; const da = G.level.dare; if (da) { if (!via && !save.dare[i] && !G.dareBad && dareWon(s, da)) { save.dare[i] = 1; neu |= 8; G.dareNew = true; const n = dares(); if (n === 3) note('Neu im Schrank: eine Unterhose. Für den Kopf.'); if (n === DARES.length) note('Alle Mutproben! Der Preis liegt im Schrank. Er dampft.'); } if (save.dare[i]) med |= 8; }
    if (via) { text = 'Durch den Hinterausgang.'; if (save.sock[i] && !upper(i)) text += '\nDie andere Socke hängt oben.'; else if (upper(i) && !save.sock[i]) text += '\nDie andere Socke liegt noch unten.'; else if (more) text += '\nEin Paar! ' + pairs() + ' von ' + DEEP.length + '.'; } else text = (G.deaths ? (G.deaths === 1 ? '1 Sturz' : G.deaths + ' Stürze') : 'Kein Sturz') + ' · ' + fmt(s.t) + (rec ? ' · Bestzeit!' : d.m & 4 ? '' : doll ? ' · Sparsam mit ' + (doll === 1 ? 'einer Figur' : doll + ' Figuren') : ' · Blitz ab ' + fmt(par)); if (!wasWorld && worldDone(G.world)) { note('Neuer Hut im Schrank!'); const w = WORLDS[G.world + 1]; if (w && i % 8 === 7 && i !== 47) note('Welt ' + (G.world + 2) + ': ' + w.name + '. ' + w.sub); } if (!before && doneCount() === 3) note('Auf dem Titel gibt es jetzt mehr: Turm, Kekse, Werkzeug.'); G.neuGeschafft = !before; FIGS.forEach((q, k) => { if (!had[k] && q.ok()) { note(q.hi); G.newFig = q.f; } }); const l = i > 0 && i !== 47 && i !== LEVELS.length - 1 && luck((neu ? 1 : 0)); if (l) note(l);
  } else if (G.kind === 'day') { const k = String(G.day), o = save.day[k]; if (!o || s.t < o.t) save.day[k] = { t: s.t, d: o ? Math.min(o.d, G.deaths) : G.deaths }; for (const q of Object.keys(save.day).sort().slice(0, -30)) delete save.day[q]; text = G.deaths + (G.deaths === 1 ? ' Sturz · ' : ' Stürze · ') + fmt(s.t); }
  else if (G.kind === 'tower') { G.floor++; if (s.cookie && G.hearts < 5) G.hearts++; save.tower = Math.max(save.tower, G.floor * 3); }
  else if (G.kind === 'duell') { G.du.ok = true; }
  else { text = G.deaths + (G.deaths === 1 ? ' Sturz · ' : ' Stürze · ') + fmt(s.t); if (G.fromEd) TEditor.proven(); else opfer(1); }
  G.take = !via && !G.level.dolls && /story|custom/.test(G.kind) && G.takes.length > 2 ? G.rec.slice() : null;
  store(); if (rede('win', .3)); else if (G.deaths === 0 && Math.random() < .5) say(pick('first', LINES.first), 1); else if (G.deaths > 14) say(pick('hard', LINES.hard), 1); else if (Math.random() < .75) A.speak('win');
  const run = G.sim, d = s.body('door'); R.irisAt = d && !d.gone ? [d.x + 10, d.y + 8] : [s.x + 7, s.y + 9]; setTimeout(() => { if (G.sim !== run) return; R.irisTo = 1; setTimeout(() => { if (G.sim === run) winCard(text, med, neu, via); }, 300); }, via ? 900 : 620);
}
function winCard(text, med, neu, via) {
  if (G.kind === 'tower') return towerNext(); if (G.kind === 'duell') return duellNext();
  const last = G.kind === 'story' && G.idx === LEVELS.length - 1;
  const erst = G.kind === 'story' && G.neuGeschafft && !via; G.neuGeschafft = false;
  // nothing worth a card: straight on to the next door
  if (erst && !last && !G.gast && G.idx !== 47 && !G.notes && G.newFig == null && !G.dareNew && !dareOn() && !(G.level.dare && dareZeit(G.idx)) && G.deaths < 3) { const t = text.replace(/ · (Blitz ab|Sparsam mit).*/, '') + (med & 2 && !G.level.unten ? ' · Keks!' : '') + (med & 4 ? G.level.dolls ? ' · Sparsam!' : ' · Blitz!' : ''), n = G.idx + 1; start('story', n, LEVELS[n], { quiet: 1 }); if (G.mode === 'play') caption(t, 1.7); return; }
  if (erst && G.idx === 47 && !G.ende) { G.ende = 1; return card('Ende.', 'Danke fürs Fallen. ' + save.deaths.toLocaleString('de-DE') + '-mal.', [['Schön war’s', () => { A.troll(); winCard(text, med, neu, via); }, 1]]); } G.ende = 0;
  const b = [];
  if (G.kind === 'story') { if (!last) b.push(['Weiter', () => { const l = G.gast ? naechstes() : null, n = l ? l.id : G.idx + 1; start('story', n, LEVELS[n]); }, 1]); const da = G.level.dare; if (da && !save.dare[G.idx] && dareZeit(G.idx)) { b.push(['Mutprobe', () => start('story', G.idx, G.level, { quiet: 1, dare: 1 })]); text += '\nMutprobe: ' + da.t; } else if (G.dareNew) text += '\nMutprobe bestanden: ' + da.t; b.push(['Nochmal', () => start('story', G.idx, G.level, { quiet: 1, gast: G.gast })], ['Karte', map]); if (G.newFig != null) { const f = G.newFig; G.newFig = null; b.splice(1, 0, [FIGS.find(q => q.f === f).n + ' spielt', () => { save.fig = f; store(); const n = last ? G.idx : G.idx + 1; start('story', n, LEVELS[n]); }]); } }
  else if (G.kind === 'day') b.push(['Ergebnis teilen', shareDay, 1], ['Nochmal', () => start('day', 0, G.level)], ['Zum Titel', titel]);
  else { if (G.fromEd) b.push(['Weiterbauen', () => TEditor.open(), 1]); else b.push(['Nachbauen', () => TEditor.open(G.level), 0], ['Zum Titel', titel]); b.push(['Nochmal', () => start('custom', 0, G.level)]); }
  if (G.take) b.splice(1, 0, ['Alle ' + (G.takes.length + 1) + ' auf einmal', film]);
  let title = G.kind === 'story' && G.idx === 47 ? 'Dachte ich.' : via ? 'Wo warst du?' : G.kind === 'day' ? 'Tagesturm geschafft' : pick('t', ['Geschafft.', 'Na also.', 'Drin.', 'Durch die Tür.', 'Tür zu, Affe tot.', 'Applaus.']);
  if (last) { title = 'Feierabend.'; text = 'Horst hat keinen weggeworfen. In seinem Wachzimmer sitzen ' + (save.deaths < 10 ? 'alle' : 'alle ' + save.deaths.toLocaleString('de-DE')) + ', nach Namen sortiert. Alle heißen Trollchen.\nNeben der Keksdose ist noch ein Stuhl frei.\n' + text; b[0] && (b[b.length - 1][0] === 'Karte' || b.some(q => q[0] === 'Karte')) && (b.find(q => q[0] === 'Karte')[0] = 'Hinsetzen'); b.find(q => q[0] === 'Hinsetzen')[1] = sitzen; } const notes = G.notes; G.notes = null;
  if (last) { b.forEach(q => { q[2] = q[0] === 'Hinsetzen'; }); b.sort((p, q) => q[2] - p[2]); }
  card(title, text, b, med == null ? '' : medals(G.idx, med).slice(0, G.level.dare && dareZeit(G.idx) ? 4 : 3).map((m, i) => `<div class="medal ${med >> i & 1 ? 'got' : ''} ${neu >> i & 1 ? 'new' : ''}"><i><svg viewBox="0 0 24 24">${m[1]}</svg></i>${m[0]}</div>`).join(''), notes); if (last) { const c = el('canvas', 'zimmer'); R.zimmer(c); $('cNotes').prepend(c); }
}
// the free chair
function sitzen() {
  const knoepfe = [['Weitersagen', () => share('Ich habe „Kein Pony“ durchgespielt. ' + save.deaths.toLocaleString('de-DE') + ' Stürze. Die Tür ist grün, mehr verrate ich nicht. Und du?', ADRESSE()), 1], ['Zum Titel', titel]], bild = () => { const c = el('canvas', 'zimmer'); R.zimmer(c, { fig: figNow(), hat: hatNow() }); $('cNotes').prepend(c); };
  card('Setz dich.', 'Horst schiebt dir die Dose rüber. Er sagt nichts. Er hat Feierabend.', knoepfe); bild(); const at = G.cardAt; setTimeout(() => { if (G.mode === 'card' && G.cardAt === at) $('cText').textContent += '\nDie grüne Tür steht übrigens offen. Seit vorhin.'; }, 3200);
}
const ADRESSE = () => TApp.adresse();
function card(title, text, btns, html = '', notes) {
  G.cardArgs = [title, text, btns, html, notes]; $('cSet').textContent = ''; hideAll(); G.mode = 'card'; G.cardAt = performance.now(); $('cTitle').textContent = title; $('cText').textContent = text; $('medals').innerHTML = html; const nb = $('cNotes'); nb.textContent = ''; for (const t of notes || []) nb.append(el('p', '', t)); const box = $('cBtns'); box.textContent = '';
  for (const [t, f, go] of btns) { const b = document.createElement('button'); b.className = 'btn' + (go ? ' go big' : ''); b.textContent = t; b.onclick = () => { A.ui(); f(b); }; box.append(b); } $('card').hidden = false; $('card').scrollTop = 0; $('card').firstElementChild.focus({ preventScroll: true });
}
// ---- tower ----
function towerStart() { G.floor = 0; G.hearts = 5; G.seed = Math.floor(Math.random() * 1e6); towerLevel(); }
function towerLevel() { const l = TTower.tower(G.seed + G.floor * 17, G.floor); l.world = (G.floor + 1) % 6; const h = G.hearts; start('tower', 0, l); G.hearts = h; hud(); }
function towerEnd() { A.respawn(); card('Turm zu Ende', G.floor * 3 + ' Etagen. Rekord: ' + save.tower + '.', [['Nochmal', towerStart, 1], ['Zum Titel', titel]]); }
function towerNext() { say(pick('tw', ['Drei Etagen tiefer. Nennt sich trotzdem Aufstieg.', 'Der Turm geht weiter. Türme tun das.', 'Noch ein Stockwerk. Der Aufzug ist kaputt.']), 1); towerLevel(); }
const shareDay = () => { const n = G.day, r = save.day[String(n)]; share('Kein Pony, Tagesturm vom ' + n % 100 + '.' + (n / 100 % 100 | 0) + '.' + (n / 10000 | 0) + ': ' + fmt(r.t) + ', ' + r.d + (r.d === 1 ? ' Sturz.' : ' Stürze.') + ' Und du?', ADRESSE() + '#turm'); };
async function share(text, url, bild, melde = t => say(t, 1)) { try { if (bild && navigator.canShare && navigator.canShare({ files: [bild] })) { await navigator.share({ files: [bild], text: text + ' ' + url }); return; } if (bild) { const r = await TApp.datei(bild.name, bild); if (r !== 'abbruch') melde(r === 'nicht' ? 'Das Bild will nicht raus.' : 'Bild gespeichert.'); return; } if (navigator.share) { await navigator.share({ title: 'Kein Pony', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + ' ' + url); melde('Kopiert. Jetzt irgendwo einfügen.'); } catch (e) { ask('Zum Kopieren:', text + ' ' + url, 'OK', ''); } }
function ask(text, val, ok = 'OK', no = 'Abbrechen') { return new Promise(res => { release(); const d = $('dlg'); $('dNo').textContent = no; $('dNo').hidden = !no; $('dText').textContent = text; $('dIn').hidden = val == null; $('dIn').value = val || ''; $('dIn').maxLength = (val || '').length > 60 ? 99999 : 70; $('dOk').textContent = ok; d.returnValue = 'no'; d.onclose = () => res(d.returnValue === 'ok' ? (val == null ? true : $('dIn').value) : null); d.showModal(); }); }
$('dIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('dOk').click(); } });

// ---- the duel: one runs, Horst sets the traps ----
const DUELL = ['Horst notiert das.', 'Der Keks war es nicht wert.', 'Horst hat Zeit. Er wird nach Stunden bezahlt.', 'Das war Absicht. Von Horst.'], SCHICHT = 75;
const horstOn = () => G.kind === 'duell' && G.du && G.du.zwei && G.mode === 'play' && !!G.D && !G.sim.dead && !G.sim.won;
function horstTap(cx, cy) { const x = (cx - R.ox) / R.s / TS, y = (cy - R.oy) / R.s / TS; if (x < 0 || y < 0 || x >= 18 || y >= 24) return; const r = G.D.tap(x, y); if (!r) { A.bonk(); R.puff(x * TS, y * TS, 3, '#8f9bb8', 40, 0, 3, .3); } else R.puff(x * TS, y * TS, 7, PINK, 60, 0, 4, .4); }
function duell(zwei) {
  G.back = null;
  G.du = { zwei, n: 0, a: Math.random() * 6 | 0, shift: 0, res: [], sum: [0, 0] }; G.hearts = 3;
  if (!zwei) return duellGo();
  const t = 'Einer läuft und holt fünf Kekse, dann geht die Tür auf. Der andere ist Horst und tippt ins Bild:\nin die Luft: Stachel\nauf den Boden: Loch\nganz oben: Klotz\nDanach wird getauscht.';
  card('Einer ist Horst', t, [['Los', duellGo, 1], ['Zum Titel', titel]]);
}
function duellGo() { const d = G.du, h = G.hearts, a = TDuell.ARENEN[(d.a + d.n) % 6]; G.got = 0; d.left = SCHICHT * HZ; d.ok = false; start('duell', 0, { ...a, world: (d.a + d.n) % 6 }, { quiet: 1 }); G.hearts = h; hud(); if (!d.n && !d.zwei) say('Horst passt auf seine Kekse auf. Gewöhnlich.', 1); }
function duellNext() {
  const d = G.du; if (!d.zwei) { d.n++; save.horst = Math.max(save.horst, d.n); store(); if (d.n % 2 === 0 && G.hearts < 3) G.hearts++; duellGo(); return say(pick('dn', ['Fünf Kekse weniger. Horst holt die nächste Dose.', 'Horst hat jetzt Verdacht geschöpft.', 'Nächster Raum. Horst war schon da.']), 1); }
  const z = r => (r.f === 1 ? '1 Sturz' : r.f + ' Stürze') + (r.ok ? ', ' + Math.round(r.t) + ' s' : ', dann war Feierabend'); d.res.push({ f: G.deaths + (d.ok ? 0 : 3), t: SCHICHT - d.left / HZ, ok: d.ok });
  if (!d.shift) { d.shift = 1; return card('Schichtwechsel', 'Erste Schicht: ' + z(d.res[0]) + (d.ok ? '' : ' (3 Strafstürze)') + '.\nJetzt tauschen. Wer Horst war, läuft.', [['Los', duellGo, 1], ['Zum Titel', titel]]); }
  const [a, b] = d.res, w = a.f - b.f || a.t - b.t; d.sum[w <= 0 ? 0 : 1]++;
  card(w <= 0 ? 'Erste Schicht gewinnt' : 'Zweite Schicht gewinnt', 'Erste Schicht: ' + z(a) + '.\nZweite Schicht: ' + z(b) + '.\nStand: ' + d.sum[0] + ' zu ' + d.sum[1] + '.', [['Nächster Raum', () => { d.shift = 0; d.res = []; d.n++; duellGo(); }, 1], ['Zum Titel', titel]]);
}
function duellAus() { A.respawn(); card('Horst behält den Rest', (G.du.n === 1 ? '1 Raum' : G.du.n + ' Räume') + ' leer gegessen. Rekord: ' + save.horst + '.', [['Nochmal', () => { G.du.n = 0; G.du.a = Math.random() * 6 | 0; G.hearts = 3; duellGo(); }, 1], ['Zum Titel', titel]]); }
// ---- all attempts at once: every fall of this stage next to the run that made it ----
function film() {
  logRun(); const args = G.cardArgs, w = G.take, list = G.takes.slice(); G.filmArgs = args; G.film = { list: list.map(r => ({ s: new Sim(G.level, { loud: false }), r })), t: 0, rate: Math.max(1, Math.min(3, Math.max(w.length, ...list.map(r => r.length)) / (11 * HZ))), acc: 0 };
  G.demo = w; hideAll(); G.mode = 'play'; A.ui(); R.marks = []; begin(); R.iris = R.irisTo = 0; caption('Und jetzt alle.');
}
function filmStep() {
  for (const f of G.film.list) { if (f.s.dead || f.s.won) continue; f.s.step(f.r[f.s.t] || 0); if (!f.s.dead) continue; const x = f.s.x + 7, y = Math.max(8, Math.min(H - 8, f.s.y + 9)); R.puff(x, y, 14, BLOOD[F.fig].concat('#f4fff9'), 140, 90, 5, .7); R.word(BANG[f.s.cause] || BANG.spike, x, y); R.marks.push([Math.max(6, Math.min(W - 6, x)), y]); R.shake = Math.min(9, R.shake + 4); if (performance.now() - (G.film.boom || 0) > 90) { G.film.boom = performance.now(); A.fxDeath(); } }
}
// the last picture stays: all crosses at once, to show around
function filmEnd(ganz) {
  const n = G.film.list.length + 1, z = R.s * (window.devicePixelRatio ? $('c').width / innerWidth : 1), k = el('canvas', 'film'), g = k.getContext('2d'); k.width = 720; k.height = 960 + 76; g.fillStyle = '#0e1020'; g.fillRect(0, 0, 720, 1036); g.drawImage($('c'), R.ox * z / R.s, R.oy * z / R.s, W * z, H * z, 0, 0, 720, 960); g.fillStyle = '#c9ff3f'; g.font = '40px T,system-ui'; g.fillText('Kein Pony', 22, 1012); g.fillStyle = '#f4fff9'; g.textAlign = 'right'; g.font = '30px H,system-ui'; g.fillText(n + ' Versuche an „' + G.level.name + '“', 698, 1010);
  G.film = G.demo = null; R.iris = R.irisTo = 1; const zu = () => card(...G.filmArgs); if (ganz !== true) return zu();
  const nr = G.kind === 'story' && !G.under ? G.idx + 1 : 0; card(n + ' Versuche. ' + (n - 1) + ' Meinungen.', '', [['Bild teilen', () => k.toBlob(b => share('Kein Pony, „' + G.level.name + '“: ' + (n - 1) + ' Stürze. Die Tür ist grün, mehr verrate ich nicht. Und du?', ADRESSE() + (nr ? '#s=' + nr : ''), b && new File([b], 'trollchen2.png', { type: 'image/png' })), 'image/png'), 1], ['Zurück', zu]]); k.setAttribute('role', 'img'); k.setAttribute('aria-label', 'Alle Versuche auf einem Bild'); $('cNotes').append(k);
}
// ---- who has fallen into whose stage (on this device) ----
function opfer(ok) { if (G.fromEd) return; const o = read(OPFER) || {}, k = lkey(G.level), q = (o[k] = o[k] || {}), z = (q[me()] = q[me()] || [0, 0]); if (ok) z[1] = 1; else z[0]++; const ks = Object.keys(o); if (ks.length > 80) delete o[ks[0]]; try { TApp.set(OPFER, JSON.stringify(o)); } catch (e) {} }

// ---- screens ----
function hideAll() { closeTip(); for (const i of ['card', 'map', 'ed', 'tasten']) $(i).hidden = true; $('hud').hidden = false; $('pad').hidden = false; release(); }
function pause() { if (G.mode !== 'play' || G.sim.won || G.trans) return; closeTip(); if (G.fromEd && G.kind === 'custom') { G.demo = null; return TEditor.open(); } A.pause(true); const t = G.level.name; card('Pause', G.under ? 'Unter „' + G.top.name + '“. Oben weiß keiner, wo du bist.' : G.kind === 'story' ? WORLDS[G.world].name + ': ' + t : G.kind === 'duell' ? 'Horst wartet. Er ist gut darin.' : t === 'Turm' ? 'Der Turm wartet.' : t, [['Weiter', resume, 1], ['Karte', map], ['Zum Titel', titel]].concat(G.under ? [['Wieder hoch', () => { A.pause(false); start('story', G.idx, LEVELS[G.idx], { quiet: 1 }); }]] : []).concat([['Fehler melden', () => openReport()]])); if (document.body.classList.contains('keyb')) $('cSet').append(el('p', 'klein', 'R: von vorn · T: Tipp · Esc: weiter')); G.mode = 'pause'; $('cSet').append(schalter()); }
const RUHE = matchMedia('(prefers-reduced-motion:reduce)');
// the four switches, in the pause and on the map
function schalter() { const er = el('div', 'row set'); for (const [k, n] of [['music', 'Musik'], ['sfx', 'Geräusche'], ['voice', 'Stimme'], ['calm', 'Ruhiges Bild']]) { const b = el('button', 'btn'), up = () => { const an = !!save.set[k] || k === 'calm' && RUHE.matches; b.textContent = n + ': ' + (an ? 'an' : 'aus'); b.setAttribute('aria-pressed', an); }; up(); b.onclick = () => { save.set[k] = !save.set[k]; if (k !== 'calm') A.set(k, save.set[k]); calm(); store(); up(); A.ui(); }; er.append(b); } return er; }
function resume() { A.pause(false); hideAll(); G.mode = 'play'; }
function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
// ---- into the menu (menue.js draws it). An interrupted run waits in G.back and goes on where it was ----
function toMenu() {
  if (G.mode === 'pause') G.back = { sim: G.sim, under: G.under, mood: G.mood || [0, 0] }; else if (G.mode !== 'map') G.back = null;
  if (G.mode !== 'map') { A.pause(false); M.mood(0, 0); A.deaths = 0; if (M.where === 'unten' || M.silent) M.want(tune(G.idx | 0)); }
  G.trans = R.trans = null; hideAll(); document.body.classList.remove('under'); G.under = R.under = false; G.mode = 'map'; $('hud').hidden = $('pad').hidden = $('tasten').hidden = true; $('map').hidden = false; F.fig = figNow(); try { sessionStorage.removeItem(POST); } catch (e) {}
}
const map = () => TMenue.karte(), titel = () => TMenue.titel(), laeuft = () => !!G.back && G.back.sim === G.sim && !G.sim.won;
// the stage that comes next: from the last one on, then whatever was left out, then nothing
const naechstes = () => LEVELS.find(l => !save.done[l.id] && l.id >= (save.last || 0)) || LEVELS.find(l => !save.done[l.id]) || null;
// ---- several players, saving and loading ----
const speicherVoll = () => ask('Der Speicher ist voll.', null, 'Schade', '');
const wechsel = (i, list = leute.list) => { store(); try { TApp.set(LEUTE, JSON.stringify({ cur: i, list })); } catch (e) { return void speicherVoll(); } location.reload(); };
const clean = t => (t || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14);
async function neuer() { const n = clean(await ask('Neuer Spieler. Wie heißt du?', '')); if (!n) return; wechsel(leute.list.length, leute.list.concat({ n, k: 'trollchen2_v1:' + Date.now().toString(36) })); }
async function umbenennen() { const n = clean(await ask('Wie heißt du?', leute.list[leute.cur].n)); if (!n) return; leute.list[leute.cur].n = n; store(); TMenue.spieler(); }
async function weg() { if (!await ask('„' + me() + '“ löschen? Alles davon ist dann weg: Level, Hüte, Akte.', null, 'Löschen')) return; TApp.del(KEY); alt = true; try { TApp.set(LEUTE, JSON.stringify({ cur: 0, list: leute.list.filter((_, i) => i !== leute.cur) })); } catch (e) {} location.reload(); }
async function sichern() { store(); const r = await TApp.datei('trollchen2-' + (me().replace(/[^\wäöüÄÖÜß-]+/g, '-') || 'stand') + '.json', new Blob([JSON.stringify({ app: 'trollchen2-stand', v: 1, n: leute.list[leute.cur].n, save })], { type: 'application/json' })); if (r === 'kopiert' || r === 'nicht') ask(r === 'nicht' ? 'Das Sichern klappt hier nicht.' : 'Als Datei geht es hier nicht. Der Stand ist kopiert: In einer Notiz einfügen und aufheben.', null, 'OK', ''); navigator.storage?.persist?.().catch(() => {}); }
// A save from a file is foreign data: only known fields of the right kind get through.
function gelesen(q) {
  if (!q || q.app !== 'trollchen2-stand' || !q.save || typeof q.save !== 'object') return null; const o = FRESH(), s = q.save, num = v => Number.isFinite(v) ? v : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, flat = v => Object.fromEntries(Object.entries(obj(v)).slice(0, 400).filter(e => /^[\w:]{1,16}$/.test(e[0]) && Number.isFinite(e[1])));
  for (const k of ['deaths', 'tower', 'last', 'fig', 'wait', 'horst', 'duel', 'seen', 'xmas', 'stomp', 'cookieSaid', 'zettel']) if (Number.isFinite(s[k])) o[k] = Math.max(0, Math.floor(s[k])); o.last = Math.min(o.last, LEVELS.length - 1);
  for (const k of ['hat', 'hop', 'spur']) if (typeof s[k] === 'string') o[k] = s[k].slice(0, 12); for (const k of ['skip', 'dare', 'sock', 'down', 'tally', 'rd']) o[k] = flat(s[k]); for (const k in o.set) if (typeof obj(s.set)[k] === 'boolean') o.set[k] = s.set[k];
  for (const [i, d] of Object.entries(obj(s.done))) if (LEVELS[i] && d && num(d.m) & 1) { const e = o.done[i] = { m: d.m & 7, t: Math.max(1, num(d.t)), d: Math.max(0, num(d.d)) }; if (typeof d.h === 'string' && Array.isArray(d.g) && d.g.length < 4000 && d.g.every(p => Array.isArray(p) && p[0] > 0 && p[0] < 9000 && p[1] >= 0 && p[1] < 8)) { e.h = d.h.slice(0, 12); e.g = d.g.map(p => [p[0] | 0, p[1] | 0]); } }
  for (const [k, d] of Object.entries(obj(s.day)).slice(-30)) if (/^\d{1,9}$/.test(k) && d) o.day[k] = { t: num(d.t), d: num(d.d) }; o.find = (Array.isArray(s.find) ? s.find : []).filter((k, i, a) => FINDS[k] && a.indexOf(k) === i); for (const [k, max] of [['own', 60], ['post', 10]]) o[k] = (Array.isArray(s[k]) ? s[k] : []).slice(0, max).map(l => TShare.clean(l)).filter(Boolean);
  const a = obj(s.akte); for (const k of ['c', 'l', 'o']) o.akte[k] = flat(a[k]); for (const k of ['j', 'm', 'z', 'k', 'f', 'v']) o.akte[k] = Math.max(0, num(a[k])); return { n: clean(typeof q.n === 'string' ? q.n : ''), save: o };
}
// What umzug.js brought from the old address. Anybody can write such a link: it goes through the same check as a file, never overwrites
// anybody, and whoever has played here already is asked first. The same packet is taken over once, so players deleted since then stay away.
const UMZUG = 'trollchen2_umzug';
async function umzug(p) {
  const da = [].concat(read(UMZUG) || []), h = String(hash(JSON.stringify([p.leute, p.opfer]))); if (da.includes(h)) return false;
  const neu = p.leute.slice(0, 8).map(q => q && gelesen({ app: 'trollchen2-stand', n: q.n, save: q.save })).filter(Boolean); if (!neu.length) return false;
  const leer = leute.list.length === 1 && !leute.list[0].n && !doneCount() && !save.deaths && !save.own.length;
  if (!leer && !await ask('Von der alten Adresse kommt etwas mit: ' + neu.map(q => (q.n || 'Spieler ohne Namen') + ' (' + Object.keys(q.save.done).length + ' Level, ' + q.save.deaths + ' Stürze)').join(', ') + '. Dazunehmen? Dein Stand hier bleibt, wie er ist.', null, 'Dazunehmen')) return false;
  const list = leer ? [] : leute.list.slice(), t = Date.now().toString(36), o = read(OPFER) || {};
  try {
    neu.forEach((q, i) => { const k = leer && !i ? 'trollchen2_v1' : 'trollchen2_v1:' + t + i; TApp.set(k, JSON.stringify(q.save)); list.push({ n: q.n || (leer ? '' : 'Umgezogen'), k }); });
    TApp.set(LEUTE, JSON.stringify({ cur: leer ? (neu[p.cur] ? p.cur : 0) : leute.cur, list }));
    for (const [k, q] of Object.entries(p.opfer || {}).slice(-80)) if (/^[\w-]{1,16}$/.test(k) && !o[k] && q && typeof q === 'object') o[k] = Object.fromEntries(Object.entries(q).slice(0, 8).filter(e => clean(e[0]) && Array.isArray(e[1])).map(([n, z]) => [clean(n), [Math.max(0, z[0] | 0), z[1] ? 1 : 0]]));
    TApp.set(OPFER, JSON.stringify(o)); TApp.set(UMZUG, JSON.stringify(da.concat(h).slice(-20)));
  } catch (e) { speicherVoll(); return false; }
  return true;
}
$('stand').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || f.size > 4e6) return; let q = null; try { q = gelesen(JSON.parse(await f.text())); } catch (x) {} if (!q) return void ask('Das ist kein Spielstand von hier.', null, 'Schade', '');
  if (!await ask('Spielstand' + (q.n ? ' von ' + q.n : '') + ' laden: ' + Object.keys(q.save.done).length + ' Level, ' + q.save.deaths + ' Stürze. Er kommt als neuer Spieler dazu.', null, 'Laden')) return;
  const k = 'trollchen2_v1:' + Date.now().toString(36); try { TApp.set(k, JSON.stringify(q.save)); } catch (x) { return void speicherVoll(); } wechsel(leute.list.length, leute.list.concat({ n: q.n || 'Geladen', k }));
};
// who fell into this stage of mine
function beute(o, l) { const q = (read(OPFER) || {})[lkey(l)]; if (!q) return; const t = Object.entries(q).slice(0, 6).map(([n, z]) => n + ': ' + (z[0] === 1 ? '1 Sturz' : z[0] + ' Stürze') + (z[1] ? '' : ', nie angekommen')).join('. '); if (t) o.append(el('p', 'beute', t + '.')); }
// ---- the accident file ----
let blatt = 0;
function akte() {
  const c = save.akte, all = AK.seite({ a: c, save, name: i => LEVELS[i] ? LEVELS[i].name : '?', dives: Object.values(save.down).reduce((p, q) => p + q, 0), socks: pairs(), skips: Object.keys(save.skip).filter(i => !save.done[i]).length, duel: save.duel, old: save.deaths - Object.values(c.c).reduce((p, q) => p + q, 0) });
  const L = $('aList'); L.textContent = ''; $('aName').textContent = 'Betrifft: ' + me() + '. ' + (save.deaths === 1 ? '1 Sturz.' : save.deaths.toLocaleString('de-DE') + ' Stürze.'); if (!all.length) L.append(el('p', '', 'Noch nichts passiert. Ich habe Zeit.'));
  for (let i = 0; i < Math.min(3, all.length); i++) { const e = all[(blatt * 3 + i) % all.length], d = el('div'); d.append(el('b', '', e[1]), el('p', '', e[2])); L.append(d); } $('aNext').hidden = all.length <= 3; if (!$('akte').open) $('akte').showModal(); $('akte').scrollTop = 0;
}
$('aNext').onclick = () => { A.paper(); blatt++; akte(); }; $('aClose').onclick = () => { A.ui(); $('akte').close(); };
const calm = () => { R.still = save.set.calm || RUHE.matches; };
function dayStart() { G.day = TTower.daySeed(new Date()); const l = TTower.tower(G.day); l.world = G.day % 6; start('day', 0, l); }
// back from the map: the interrupted run goes on where it was, with its dolls, hearts and falls
function back() {
  const b = G.back; if (!b || b.sim !== G.sim || G.sim.won) return false; G.under = b.under; hideAll(); document.body.classList.toggle('under', G.under); F.fig = figNow(); R.level(G.sim, G.world); R.hat = G.hatNow = hatNow(); G.mode = 'play'; M.mood(...b.mood); if (G.under) M.want(tune(G.idx), 'unten'); layout(); return true;
}
$('bMenu').onclick = () => { unlock(); if (G.film) return filmEnd(); G.demo ? (stopDemo(), pause()) : pause(); }; $('bRe').onclick = () => { unlock(); restart(); }; $('bHint').onclick = () => { unlock(); hintTap(); }; $('tipX').onclick = () => { A.ui(); closeTip(); };

function layout() {
  const vw = innerWidth, vh = innerHeight, cs = getComputedStyle($('pad')), sb = parseFloat(cs.bottom) || 0, st = parseFloat(getComputedStyle($('hud')).top) || 0, kb = document.body.classList.contains('keyb');
  const side = G.mode === 'editor' && vw > vh * 1.15 && vh < 560; document.body.classList.toggle('side', side);
  if (side) R.size(vw, vh, 6 + st, 6, $('edBot').getBoundingClientRect().width); else if (G.mode === 'editor') { const b = $('edBot').getBoundingClientRect().height, t = $('edTop').getBoundingClientRect().height; R.size(vw, vh, t, b); } else { const land = !kb && vw > vh * 1.15; document.body.classList.toggle('land', land); if (land) R.size(vw, vh, 8 + st, 8 + sb); else R.size(vw, vh, 58 + st, kb ? 20 : (parseFloat(cs.height) || 130) + 4 + sb); }
  $('tasten').style.top = Math.min(innerHeight - 74, R.oy + 408 * R.s) + 'px'; $('cap').style.top = R.oy + (G.title ? 176 * R.s : 10) + 'px'; $('tip').style.top = R.oy + 6 + 'px'; $('eTip').style.top = R.oy + 8 + 'px';
}
addEventListener('resize', layout);

// below: the picture is scratched free along the way
let hiss = 0;
function below(s) {
  if (R.follow(s) && A.ctx && A.sfx && R.time - hiss > .07) { hiss = R.time; A.nz(A.ctx.currentTime, .045, 'bandpass', 2200 + Math.random() * 2600, 3, .16, A.fx); }
  const h = G.level.horst; if (h && !R.met && Math.hypot(s.x + 7 - h[0] * TS, s.y + 9 - h[1] * TS + 14) < 74) { R.met = true; R.scratchAt(h[0] * TS, h[1] * TS - 20, 90, 46); say('Horst?! Er sagt, er hat frei.', 1); A.thud(); }
}

// ---- main loop: 120 fixed steps per second, whatever the display does ----
let lastT = 0;
function tick() {
  const s = G.sim; let i;
  if (G.film) filmStep(); if (G.D) { G.D.tick(); G.got = Math.max(0, G.D.got); if (!G.du.zwei) G.D.ai(); }
  if (G.demo) i = G.demo[s.t] || 0; else i = G.feed ? G.feed[s.t] || 0 : inputNow();   // feed: recorded input, for tests
  s.px = s.x; s.py = s.y; for (const b of s.bodies) { b.px = b.x; b.py = b.y; }
  if (!G.demo) G.rec.push(i); s.step(i); { const w = Math.abs(s.x - s.px); if (w < 40) s.way = (s.way || 0) + w; if (s.idle && !G.demo) G.still = (G.still || 0) + 1; } if (!G.dareBad && !s.dead && G.level.dare && dareFail(s, G.level.dare)) { G.dareBad = true; if (dareOn() && !G.said.has('dare')) { G.said.add('dare'); say(pick('dare', ['Mutprobe vergeigt. Die Tür nimmt dich trotzdem.', 'Das war’s mit der Mutprobe. Hat keiner gesehen. Außer mir.', 'Mutprobe futsch. Oben rechts geht’s von vorn.']), 1); } } if (G.ghost && G.gin) G.ghost.step(G.gin[G.ghost.t] || 0); if (s.ev.length) events(s);
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; const s = G.sim;
  if (G.mode === 'play' && G.trans) {
    const q = R.trans; if (q.k === 'up' && !G.trans.sound && q.t > .6) { G.trans.sound = 1; A.grav(true); M.stop(); if (A.ctx && A.sfx) A.nz(A.ctx.currentTime, 1.3, 'bandpass', 500, .8, .5, A.fx, 2600); } if (q.t >= G.trans.end) transEnd();
  } else if (G.mode === 'play' && !$('dlg').open) {
    if (s.dead || s.won) {
      const since = performance.now() - G.over; if (s.dead && ((since > 480 && !G.tipOpen) || (since > 190 && pressedSince))) { if (G.demo && G.parts && G.parts.length > 1) { G.dolls = TSim.layDoll(s); G.parts = G.parts.slice(1); G.demo = G.parts[0]; begin(); } else if (G.demo) stopDemo(); else if (G.kind === 'duell' && !G.du.zwei && G.hearts <= 0) duellAus(); else if (G.kind === 'tower' && G.hearts <= 0) towerEnd(); else begin(); }
      else if (s.won && G.film) { G.acc = Math.min(G.acc + dt * HZ * G.film.rate, 30); while (G.acc >= 1) { G.acc--; filmStep(); } if (since > 1100 && G.film.list.every(f => f.s.dead || f.s.won || f.s.t > f.r.length) || since > 9000) filmEnd(true); }
      else if (s.won && G.demo && since > 900) { stopDemo(); say('So. Jetzt du.', 1); }
    } else if (G.tipOpen && !pressedSince) G.acc = 0;
    else {
      if (G.tipOpen) closeTip();
      G.acc = Math.min(G.acc + dt * HZ * (G.film ? G.film.rate : 1), G.film ? 36 : 14); while (G.acc >= 1 && !s.dead && !s.won) { G.acc--; tick(); }
      if (G.kind === 'duell' && G.du.zwei && G.mode === 'play' && !s.won && !s.dead && (G.du.left -= dt * HZ) <= 0) { G.du.left = 0; s.won = true; A.thud(); release(); return duellNext(); }
      if (s.t % 6 < 3) hud(); if (G.under && !G.trans && !s.dead) below(s);
      const d = s.body('door'); A.near = d && !d.gone && !d.lock ? Math.max(0, 1 - Math.hypot(d.x - s.x, d.y - s.y) / 120) : 0;
      if (A.near > .08 && !G.roll && !G.demo && G.kind === 'story' && !G.under) { G.roll = 1; if (Math.random() < .3) A.roll(); }
      if (R.gast && R.gast.k === 'pony') G.pony = 1; else if (G.pony) { G.pony = 0; say('Da war kein Pony.', 1); }
      if (s.idle > 8 * HZ && !G.idleSaid && !G.demo && !G.D && s.t > 9 * HZ) { G.idleSaid = 1; if (!rede('idle', .5)) say(pick('idle', LINES.idle)); }
      const neu = !doneCount() && !G.under && !G.demo && (G.kind !== 'story' || G.idx === 0); pads[1].classList.toggle('pulse', neu && s.idle > 60 && (G.kind !== 'story' || s.x < 60)); $('tasten').hidden = !(neu && !G.tipOpen && (s.way || 0) < 70 && document.body.classList.contains('keyb')); pads[2].classList.toggle('pulse', G.kind === 'story' && G.idx === 1 && !save.done[1] && s.x > 90 && s.x < 135 && s.idle > 40);
    }
  }
  for (const k in R.press) if (G.level && /spr/.test(k)) { R.press[k] -= dt * 4; if (R.press[k] <= 0) delete R.press[k]; }
  if (G.mode === 'map') TMenue.blick(dt);
  if (!$('card').hidden) R.peek($('peek'), dt, G.mode === 'card');
  if (G.mode === 'editor') TEditor.draw(dt); else if (G.mode !== 'map') R.draw({ sim: G.sim, a: G.mode === 'play' && !G.sim.dead && !G.sim.won ? G.acc : 1, ghost: G.ghost, film: G.film && G.film.list, horst: G.D && G.D.look(), signs: G.level.signs, deaths: G.deaths, title: G.title && !G.under }, G.mode === 'pause' ? 0 : dt);
}
window.TGame = { VERSION, HATS, DARES, DEEP, XMAS, hatOk, hatNow, figOk, figNow, hop, open, doneCount, dares, dareZeit, pairs, upper, fmt, me, nameOf, read, wechsel, neuer, umbenennen, sichern, weg, schalter, beute, dayStart, towerStart, titel, toMenu, laeuft, back, naechstes, lkey, duell, duellNext, horstTap, film, akte, gelesen, leute, UNTEN, dive, FIGS, luck, openReport, report, G, save, store, say, ask, share, solve, start, map, layout, el, fromProof, hideAll, demoOf(l, inp) { G.fromEd = true; start('custom', 0, l); G.solved = inp; G.demo = inp; begin(); say('Zuschauen. Nicht klatschen.', 1); } };
// ---- the back button of the phone means one screen back. One entry in the history is kept in reserve and used up by it ----
let wache = !!(history.state && history.state.troll);
const aufpassen = () => { if (wache || G.mode === 'map' && TMenue.seite === 'titel' && !document.querySelector('#map .blatt')) return; wache = true; history.pushState({ troll: 1 }, ''); };
for (const t of ['click', 'touchend', 'keydown']) addEventListener(t, () => { aufpassen(); setTimeout(aufpassen, 0); });
addEventListener('popstate', () => {
  wache = false; if (/^#(l=|s=|turm)/.test(location.hash)) return;           // a link opened in the running game: hashchange takes care of it
  const d = document.querySelector('dialog[open]'); if (d) return d.close(); if (G.tipOpen) return closeTip(); if (G.film) return filmEnd();
  if (G.mode === 'play') return G.demo ? stopDemo() : pause(); if (G.mode === 'editor') return $('eBack').click(); if (G.mode === 'pause' || G.mode === 'card') return titel(); if (!TMenue.zurueck()) history.back();
});
// ---- go: the very first visit opens on the first stage, every later one on the title ----
R.init($('c')); R.snow = XMAS; calm(); if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.body.classList.add('keyb');
if (XMAS && !save.xmas) { save.xmas = 1; if (!save.hat) save.hat = 'xmas'; }
const POST = 'trollchen2_offen';
function boot() {
  const h = location.hash, neu = !doneCount() && !save.deaths, wie = document.body.classList.contains('keyb') ? '\nPfeiltasten laufen, Leertaste springt.' : ''; G.fromEd = false; if (h) history.replaceState(history.state, '', location.pathname + location.search);
  // a stage from somebody else is kept, also over a reload
  let l = h.startsWith('#l=') ? TShare.decode(h.slice(3)) : null; if (l) { const k = lkey(l); save.post = [l].concat(save.post.filter(q => lkey(q) !== k)).slice(0, 10); store(); try { sessionStorage.setItem(POST, k); } catch (e) {} }
  else if (!h) { let k = ''; try { k = sessionStorage.getItem(POST); } catch (e) {} l = k && save.post.find(q => lkey(q) === k); }
  if (l) { start('custom', 0, l); return card('Post für dich', 'Jemand hat ein Level gebaut: „' + l.name + '“. Vertrau niemandem.' + wie, [['Spielen', () => start('custom', 0, l), 1], ['Zum Titel', titel]]); }
  if (h === '#turm') { dayStart(); if (neu) card('Turm von heute', 'Drei Etagen, ganz unten ist die Tür. Das Bild schummelt.' + wie, [['Los', dayStart, 1], ['Erst mal üben', () => start('story', 0, LEVELS[0], { quiet: 1 })]]); return; }
  const s = /^#s=(\d{1,2})$/.exec(h), g = s && LEVELS[s[1] - 1]; if (g) return start('story', g.id, g, { quiet: 1, gast: 1 });
  const q = DEBUG && LEVELS[Q.get('l') - 1], n = q || naechstes() || LEVELS[LEVELS.length - 1]; start('story', n.id, n, { quiet: 1 });
  if (h.startsWith('#l=')) return say('Der Link ist kaputt. Schade.', 1); if (q) return; if (!neu) return titel(); setTimeout(() => { if (G.mode === 'play' && !(G.sim.way > 0) && G.idx === 0) caption('Ah. Du bist wach.', 3.5); }, 800);
}
addEventListener('hashchange', () => { if (/^#(l=|s=|turm)/.test(location.hash)) boot(); });
const fonts = document.fonts ? Promise.race([Promise.all(['20px T', '20px H'].map(f => document.fonts.load(f))), new Promise(k => setTimeout(k, 1500))]).catch(() => {}) : Promise.resolve();
fonts.then(async () => { if (window.UMZUG && await umzug(window.UMZUG).catch(() => false)) { alt = true; return location.reload(); } window.UMZUG = null; boot(); requestAnimationFrame(frame); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
