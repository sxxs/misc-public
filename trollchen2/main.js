// Trollchen 2 - game loop, input, commentator, screens
(function () {
'use strict';
const { Sim, TS, W, H, HZ, PW, PH, dareFail, dareWon } = TSim, { LEVELS, WORLDS } = TLevels, A = TAudio, R = TRender, $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search), DEBUG = Q.get('debug') === '1', STEP = 12;
// ---- storage ----
const KEY = 'trollchen2_v1';
const save = Object.assign({ done: {}, deaths: 0, hat: '', own: [], day: {}, tower: 0, set: { music: true, sfx: true, voice: true, calm: false }, last: 0, skip: {}, dare: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { say('Speicher voll. Ich merke mir jetzt nichts mehr.', 1); } };
const now = new Date(), XMAS = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() < 7);
const HATS = [['', 'ohne', -1], ['xmas', 'Weihnachten', -2], ['cone', '', 0], ['chef', '', 1], ['helm', '', 2], ['cap', '', 3], ['prop', '', 4], ['crown', '', 5], ['pants', 'für 3 Mutproben', -3, 3], ['heap', 'für alle Mutproben', -3, 99]];
const DARES = LEVELS.filter(l => l.dare), dares = () => DARES.filter(l => save.dare[l.id]).length;
const worldDone = w => LEVELS.filter(l => l.world === w).every(l => save.done[l.id]), hatOk = h => h[2] === -1 || (h[2] === -2 ? XMAS : h[2] === -3 ? dares() >= Math.min(h[3], DARES.length) : worldDone(h[2]));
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
  if (e.type === 'touchstart') { unlock(); document.body.classList.remove('keyb'); layout(); }
  let v = 0; if (G.mode === 'play' && !e.target.closest?.('button')) { for (const t of e.touches) v |= hit(t.clientX, t.clientY); if (e.cancelable) e.preventDefault(); }
  else if (G.mode === 'play') for (const t of e.touches) if (!t.target.closest?.('button')) v |= hit(t.clientX, t.clientY);
  if (v & ~held.touch) pressedSince = true; held.touch = v; show();
}
for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(t, touches, { passive: false });
const mouse = e => { if (e.pointerType && e.pointerType !== 'mouse') return; const v = e.type !== 'pointerup' && (e.buttons & 1) && G.mode === 'play' && !e.target.closest?.('button') ? hit(e.clientX, e.clientY) : 0; if (e.type === 'pointerdown') unlock(); if (v & ~held.mouse) pressedSince = true; held.mouse = document.body.classList.contains('keyb') ? 0 : v; show(); };
for (const t of ['pointerdown', 'pointermove', 'pointerup']) document.addEventListener(t, mouse);
const KEYS = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4 };
const typing = e => /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || $('dlg').open || $('rep').open;
addEventListener('keydown', e => {
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = KEYS[e.code];
  if (k && G.mode === 'play') { e.preventDefault(); if (!e.repeat) { unlock(); held.keys |= k; pressedSince = true; if (!document.body.classList.contains('keyb')) { document.body.classList.add('keyb'); layout(); } } }
  else if (e.code === 'KeyR' && G.mode === 'play') restart();
  else if (e.code === 'KeyT' && G.mode === 'play' && !e.repeat) hintTap();
  else if (e.code === 'Escape') { if (G.tipOpen) closeTip(); else if (G.mode === 'play') pause(); else if (G.mode === 'pause') resume(); else if (G.mode === 'map') closeMap(); }
  else if (G.mode === 'card' && k && !e.repeat && performance.now() - G.cardAt > 500) { e.preventDefault(); $('cBtns').querySelector('.go')?.click(); }
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) held.keys &= ~k; });
function release() { held.keys = held.touch = held.mouse = 0; show(); }
addEventListener('blur', release); addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { release(); if (document.hidden) { if (G.mode === 'play' && G.sim.t > 60) pause(); } });
let unlocked = false;
function unlock() { A.init(); if (!unlocked && A.ctx) { unlocked = true; for (const k of ['music', 'sfx', 'voice']) A.set(k, save.set[k]); ['teleport', 'death_1', 'win', 'spike', 'bridge', 'levelStart'].forEach(c => A.load(c)); setTimeout(() => ['death_2', 'death_3', 'flip', 'fade', 'move', 'death_4'].forEach(c => A.load(c)), 4000); if (!save.last && G.kind === 'story' && G.idx === 0) say('Ah. Du bist wach.', 1); } }

// ---- commentator ----
let capT = 0, lastSay = -9e9;
function caption(t, sec) { $('cap').firstElementChild.textContent = t; $('cap').classList.add('on'); clearTimeout(capT); capT = setTimeout(() => $('cap').classList.remove('on'), (sec || Math.max(1.9, .9 + t.length * .055)) * 1000); }
A.onCaption = (t, d) => caption(t, d + .5);
function say(t, force) { const n = performance.now(); if (!force && (n - lastSay < 2500 || A.busy())) return false; lastSay = n; if (!A.busy()) A.ahem(); caption(t); return true; }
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
function deathTalk(s) {
  save.deaths++; const d = G.deaths, spot = s.cause + (s.x / 30 | 0) + ',' + (s.y / 30 | 0); G.same = spot === G.lastDie ? G.same + 1 : 0; G.lastDie = spot;
  if ([50, 100, 250, 500, 1000].includes(save.deaths)) return say(save.deaths + ' Stürze insgesamt. Ich hab mitgezählt, damit du nicht musst.', 1);
  if (d > 15 && d % 3) return;                    // silence is a joke too, and kinder
  if (d === 8) return say(LINES.kind[1], 1); if (d === 12 && canSkip()) return say('Überspringen geht auch. Oben beim Tipp. Ich verrate nichts.', 1); if (d > 12 && Math.random() < .5) return say(pick('kind', [LINES.kind[0], LINES.kind[2]]), 1);
  if (G.same === 2) return say(pick('same', LINES.same), 1);
  if (d === 1 || Math.random() < .5) { if (A.speak(d <= 3 ? 'death_1' : d <= 7 ? 'death_2' : d <= 12 ? 'death_3' : 'death_4')) return; }
  if (Math.random() < .6) say(pick(s.cause, LINES[s.cause] || LINES.spike));
}

// ---- levels ----
const lkey = l => hash(l.map.join('') + JSON.stringify([l.bodies, l.rules]));
const unpack = p => { const o = []; for (const [n, i] of p) for (let k = 0; k < n; k++) o.push(i); return o; };
const fromProof = s => { const o = []; for (const c of s) for (let k = 0; k < STEP; k++) o.push(+c); return o; };
function start(kind, idx, level, o = {}) {
  G.kind = kind; G.idx = idx; G.level = level; G.world = level.world | 0; G.deaths = 0; G.said.clear(); G.demo = null; G.lastDie = ''; G.same = 0; G.tips = 0; G.dareGo = !!o.dare; G.title = kind === 'story' && idx === 0; R.marks = []; G.solved = null;
  if (kind === 'story') { if (save.last !== idx) { save.last = idx; store(); } }
  logRun(); G.sim = null; const lk = lkey(level); if (!G.log || G.log.key !== lk) G.log = { key: lk, kind, idx, level, runs: [] };
  A.setWorld(G.world); A.deaths = 0; hideAll(); G.mode = 'play'; begin(); R.curtain = 1; R.curtainTo = 0;
  $('hName').textContent = kind === 'story' ? (idx + 1) + '. ' + level.name : kind === 'day' ? 'Tagesturm' : kind === 'tower' ? 'Etage ' + (G.floor * 3 + 1) + '–' + (G.floor * 3 + 3) : level.name;
  if (dareOn()) say('Mutprobe: ' + level.dare.t, 1);
  if (!o.quiet && !dareOn() && kind === 'story' && idx > 0 && Math.random() < .3) setTimeout(() => { if (G.mode === 'play' && G.sim.t < 200) A.speak('levelStart'); }, 500);
  layout();
}
function begin() {
  logRun(); closeTip(); G.dareBad = false;
  G.sim = new Sim(G.level); G.acc = 0; G.rec = []; G.over = 0; G.idleSaid = 0; R.level(G.sim, G.world); R.hat = G.hatNow = hatNow(); A.inv = false; A.near = 0; A.respawn();
  let inp = null; const d = G.kind === 'story' && save.done[G.idx]; if (d && d.g && d.h === lkey(G.level)) inp = unpack(d.g);
  G.ghost = inp && !G.demo && !save.set.calm ? new Sim(G.level, { loud: false }) : null; G.gin = inp; hud();
}
const hatNow = () => { const h = HATS.find(x => x[0] === save.hat); return h && hatOk(h) ? save.hat : ''; };
// ---- bug reports: level data + key presses. The simulation is deterministic, so tools/replay.js repeats the run exactly. ----
const VERSION = '2.4.0', errs = [];
addEventListener('error', e => { if (errs.length < 5) errs.push(String(e.message).slice(0, 200) + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno); });
addEventListener('unhandledrejection', e => { if (errs.length < 5) errs.push('promise: ' + String(e.reason).slice(0, 200)); });
const rle = a => { const o = []; for (let i = 0, j; i < a.length; i = j) { j = i; while (j < a.length && a[j] === a[i]) j++; o.push(a[i] + '*' + (j - i)); } return o.join(' '); };
function runOf(s) { return { end: s.dead ? s.cause : s.won ? 'win' : 'offen', t: s.t, x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100, in: rle(G.rec) }; }
function logRun() { const s = G.sim; if (!s || !G.log || G.demo || !G.rec.length || s.logged) return; s.logged = true; const q = runOf(s); if (q.end === 'offen') q.end = 'abbruch'; G.log.runs.push(q); if (G.log.runs.length > 8) G.log.runs.shift(); }
function report(level, note) {
  const L = G.log, s = G.sim, runs = L ? L.runs.slice() : [], pure = l => { const o = Object.assign({}, l); for (const k of ['ok', 'id', 'tips']) delete o[k]; return o; };
  if (L && s && !G.demo && !s.logged && G.rec.length) runs.push(runOf(s));
  const o = { app: 'trollchen2', v: VERSION, date: new Date().toISOString(), note: note || '', kind: level ? 'editor' : L.kind, nr: !level && L.kind === 'story' ? L.idx + 1 : undefined, stuerze: G.deaths,
    screen: [innerWidth, innerHeight, devicePixelRatio], ua: navigator.userAgent, errors: errs.slice(), level: pure(level || L.level) };
  if (level && L && runs.length && lkey(level) !== L.key) { if (L.kind === 'custom') o.runLevel = pure(L.level); else runs.length = 0; }       // edited since the last test, or an unrelated stage
  o.runs = runs; return JSON.stringify(o);
}
function openReport(level) {
  release(); const d = $('rep'), n = $('rNote'), out = $('rOut'), st = $('rStat'); n.value = ''; out.hidden = true; st.textContent = 'Enthält Levelcode, die letzten Versuche mit allen Tastendrücken und den Browsertyp. Sonst nichts.';
  const text = () => report(level, n.value.slice(0, 500));
  $('rCopy').onclick = async () => { const t = text(); try { await navigator.clipboard.writeText(t); st.textContent = 'Kopiert (' + t.length.toLocaleString('de-DE') + ' Zeichen). Jetzt in den Chat einfügen.'; } catch (e) { out.hidden = false; out.value = t; out.focus(); out.select(); st.textContent = 'Der Browser lässt mich nicht. Text markieren und selbst kopieren.'; } };
  $('rFile').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text()], { type: 'application/json' })); a.href = u; a.download = 'trollchen2-log.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); st.textContent = 'Datei gespeichert: trollchen2-log.json'; };
  $('rClose').onclick = () => d.close(); d.showModal(); n.blur();
}
function restart() { if (G.mode !== 'play') return; if (G.demo) return stopDemo(); A.ui(); G.deaths += G.sim.t > 120 && !G.sim.dead && G.kind === 'tower' ? 1 : 0; begin(); }
function hud() {
  const s = G.sim, bits = []; if (G.kind === 'tower') bits.push('♥'.repeat(Math.max(0, G.hearts)) + '♡'.repeat(Math.max(0, 5 - G.hearts))); else if (!dareOn()) bits.push(G.deaths === 1 ? '1 Sturz' : G.deaths + ' Stürze');
  bits.push(fmt(s.t)); if (s.cookie) bits.push('Keks!'); const da = dareOn(); if (da) { bits.length = 0; bits.push(G.level.dare.t); } $('hInfo').textContent = G.demo ? 'Vorführung' : bits.join(' · '); $('hInfo').className = da ? G.dareBad ? 'dare bad' : 'dare' : '';
  $('bHint').hidden = G.sim.won && !G.demo; const ht = G.demo ? 'Selber spielen' : 'Tipp'; if ($('bHint').textContent !== ht) $('bHint').textContent = ht; $('bHint').classList.toggle('nudge', !G.demo && !G.tips && G.deaths >= 3);
}
// "Vormachen": the commentator plays the proven solution
function demo() {
  if (G.demo) return stopDemo(); closeTip(); A.ui();
  const go = inp => { logRun(); G.demo = inp; hideAll(); G.mode = 'play'; begin(); say('Zuschauen. Nicht klatschen.', 1); };
  if (G.kind === 'story') return go(fromProof(TProof[G.idx].in)); if (G.solved) return go(G.solved);
  say('Moment. Ich probiere es kurz selbst.', 1); solve(G.level).then(r => { if (r.ok && r.valid) { G.solved = fromProof(r.inputs.join('')); go(G.solved); } else say('Ich finde gerade auch keinen Weg.', 1); });
}
// ---- dares ----
const dareOn = () => G.kind === 'story' && !!G.level.dare && !G.demo && !!(G.dareGo || (save.done[G.idx] && !save.dare[G.idx]));
// "Tipp": a bubble that stops the stage. First a cryptic hint, then a clearer one, then the demo. Any game key closes it.
const canSkip = () => G.kind === 'story' && G.deaths >= 10 && !save.done[G.idx] && G.idx < LEVELS.length - 1;
function closeTip() { G.tipOpen = false; $('tip').hidden = true; $('bHint').setAttribute('aria-expanded', 'false'); }
function hintTap() { if (G.demo) return demo(); A.ui(); if (G.tipOpen && !moreTips()) return closeTip(); showTip(); }
const moreTips = () => G.kind === 'tower' || G.kind === 'day' ? false : !!G.level.tips && G.tips < G.level.tips.length;
function showTip() {
  if (G.mode !== 'play' || G.sim.won) return; const t = tip(), box = $('tipBtns'); G.tipOpen = true; pressedSince = false; $('cap').classList.remove('on'); $('tipText').textContent = t; box.textContent = ''; $('tip').hidden = false; $('bHint').setAttribute('aria-expanded', 'true');
  const add = (n, f, go) => { const b = el('button', 'btn' + (go ? ' go' : ''), n); b.onclick = () => { unlock(); f(); }; box.append(b); };
  if (moreTips()) add('Deutlicher', () => { A.ui(); showTip(); }, 1);
  if (G.kind !== 'tower' && (!moreTips() || G.deaths >= 5)) add('Vormachen', demo, !moreTips());
  if (canSkip()) add('Überspringen', () => { A.ui(); save.skip[G.idx] = 1; store(); start('story', G.idx + 1, LEVELS[G.idx + 1], { quiet: 1 }); say('Übersprungen. Das Level tut so, als wäre nichts gewesen.', 1); });
}
// The first hint is cryptic, the second one clearer
const NOTIP = { tower: ['Türme sind von oben nach unten leichter.', 'Schau erst, was sich bewegt. Dann beweg dich.', 'Ganz unten ist die Tür. Mehr weiß ich auch nicht.'], custom: ['Wer das gebaut hat, schweigt. Verdächtig.', 'Frag den, der es gebaut hat. Er lacht bestimmt gerade.', 'Dafür gibt es keinen Tipp. Nur Mitgefühl.'] };
function tip() { const l = G.level, t = l.tips || (l.tip ? [l.tip] : null); if (t) return t[Math.min(G.tips++, t.length - 1)]; G.tips++; return pick('nt' + G.kind, NOTIP[G.kind === 'custom' ? 'custom' : 'tower']); }
function stopDemo() { G.demo = null; G.mode = 'play'; begin(); }
let worker = null;
function solve(level, onP) {
  if (worker) worker.terminate();
  return new Promise(res => { try { worker = new Worker('solver.js?v=2.4.0'); } catch (e) { return res({ ok: false, err: 1 }); } const w = worker; let strict = false, found = null; const send = () => w.postMessage({ level: JSON.parse(JSON.stringify(level)), clumsy: !strict, ms: strict ? 20000 : 25000 });
    w.onmessage = e => { if (e.data.progress) { onP && onP(e.data.progress); return; } const r = e.data;
      if (r.ok) { const s = new Sim(level, { loud: false }); for (const i of fromProof(r.inputs.join(''))) s.step(i); r.valid = s.won; r.tight = strict && !found; if (!s.won && !strict) { found = r; strict = true; return send(); } w.terminate(); return res(r); }
      if (!strict) { strict = true; return send(); } w.terminate(); res(found || r); };
    w.onerror = () => res({ ok: false, err: 1 }); send(); });
}

// ---- simulation events -> picture, sound, words ----
function events(s) {
  for (const e of s.ev) {
    const P = R.PAL[G.world], cx = s.x + PW / 2, fy = s.g > 0 ? s.y + PH : s.y;
    switch (e[0]) {
      case 'jump': A.jump(); R.squash = -.7; R.puff(cx, fy, 4, 'rgba(255,255,255,.7)', 30, 0, 3, .3); break;
      case 'land': if (e[1] > 90) { A.land(e[1]); R.squash = Math.min(1, e[1] / 480); if (e[1] > 220) R.puff(cx, fy, 6, 'rgba(255,255,255,.7)', 46, 0, 3.4, .35); } break;
      case 'bonk': A.bonk(); break;
      case 'spring': A.spring(); R.squash = -1; break;
      case 'kick': A.spring(); R.squash = -1; break;
      case 'tile': R.dirty = true; if (e[4] === '.' && e[3] !== '.') R.puff(e[1] * TS + 10, e[2] * TS + 10, 4, [P.tile, P.top], 60, 60, 5, .7); if (e[4] === '#') R.puff(e[1] * TS + 10, e[2] * TS, 3, P.top, 40, 30, 4, .4); break;
      case 'pop': A.spike(); A.troll(); R.shake = Math.max(R.shake, 3); break;
      case 'vanish': A.crumble(); A.troll(); break;
      case 'appear': A.button(); break;
      case 'crumble': A.crumble(); break;
      case 'ghost': (R.ghosted = R.ghosted || {})[e[2] * 18 + e[1]] = 1; break;
      case 'fake': R.dirty = true; A.paper(); R.puff(e[1] * TS + 10, e[2] * TS + 10, 6, e[3] === 'w' ? '#efe3c8' : [P.tile, P.top], 70, 60, 5, .6); break;
      case 'cookie': A.cookie(); R.puff(e[1] * TS + 10, e[2] * TS + 10, 12, ['#f0bd74', '#57301a', '#ffd447'], 90, 50, 4, .7); if (!G.demo && !G.said.has('k')) { G.said.add('k'); if (!save.cookieSaid) { save.cookieSaid = 1; say('Ein Keks. Behalten darfst du ihn erst an der Tür.'); } } break;
      case 'move': if (e[1] === 'door') { A.hop(); A.troll(); } break;
      case 'tp': A.hop(); R.puff(e[1] + 10, e[2] + 10, 8, '#ffd447'); R.puff(e[3] + 10, e[4] + 10, 8, '#ffd447'); break;
      case 'thud': A.thud(); R.shake = 9; R.puff(e[1], e[2], 12, 'rgba(255,255,255,.8)', 90, 10, 5, .5); break;
      case 'grav': A.grav(e[1] < 0); A.inv = e[1] < 0; R.squash = -.8; R.flash = .7; R.dirty = true; break;
      case 'ctl': A.grav(e[1] > 0); R.flash = .7; break;
      case 'moon': A.grav(true); R.flash = .4; break;
      case 'alert': A.alert(); break;
      case 'stomp': A.stomp(); R.puff(e[1], e[2], 9, '#ffd447', 80, 40, 4, .5); if (!save.stomp) { save.stomp = 1; say('Ein Hut ist kein Helm.'); } break;
      case 'press': if (!R.press[e[1]]) A.button(); R.press[e[1]] = 1; break;
      case 'unlock': A.cookie(); R.dirty = true; R.puff(e[1], e[2], 10, '#ffd447'); break;
      case 'poof': case 'fakedoor': A.paper(); R.puff(e[1], e[2] - 6, 16, ['#cfa871', '#ffce3a', '#8a5a12'], 100, 60, 6, .8); if (e[0] === 'fakedoor') A.troll(); break;
      case 'shake': R.shake = e[1]; A.thud(); break;
      case 'dark': R.darkTo = e[1] ? 1 : 0; A.grav(false); break;
      case 'fakewin': A.fanfare(); R.confetti(); break;
      case 'ghostmode': A.died(); setTimeout(() => A.respawn(), 500); R.spirit = true; R.puff(cx, s.y + 9, 14, '#fff', 80); R.dirty = true; break;
      case 'freeze': R.flash = .5; A.ui(); break;
      case 'voice': if (!G.demo && !G.said.has(e[1])) { G.said.add(e[1]); lastSay = performance.now(); if (!A.speak(e[1]) && e[1] === 'teleport') caption('Nope.'); } break;
      case 'say': if (!G.demo && !G.said.has(e[1])) { if (e[1] && say(e[1], 1)) G.said.add(e[1]); } break;
      case 'die': died(s); break;
      case 'win': won(s); break;
    }
  }
  s.ev.length = 0;
}
function died(s) {
  const x = s.x + PW / 2, y = Math.max(8, Math.min(H - 8, s.y + PH / 2)); R.shake = 11; R.puff(x, y, 22, ['#7ac75f', '#4f9440', '#fffdf6'], 150, 90, 6, .8); R.marks.push([Math.max(6, Math.min(W - 6, x)), y]); if (R.marks.length > 14) R.marks.shift();
  R.word(BANG[s.cause] || BANG.spike, x, y); G.over = performance.now(); pressedSince = false; if (G.demo) { A.fxDeath(); return; }
  G.deaths++; A.deaths = G.deaths; A.died(); deathTalk(s); if (G.kind === 'tower') G.hearts--; navigator.vibrate?.(25); store(); hud();
}
const BANG = { spike: ['PIKS!', 'AUTSCH!', 'PIEKS!'], saw: ['RATSCH!', 'ZACK!', 'SÄÄÄG!'], fall: ['PLUMPS!', 'UUUPS!', 'TSCHÜSS!'], crush: ['PLATSCH!', 'FLACH!', 'MATSCH!'], guard: ['HAB DICH!', 'ERWISCHT!', 'HALT!'] };
const MED = [['Geschafft', '<path d="M7 22V7q0-4 5-4t5 4v15z" fill="#5a3a10"/><circle cx="14.6" cy="13" r="1.3" fill="#ffcf5c"/>'], ['Keks', '<circle cx="12" cy="12" r="9" fill="#a3622a"/><g fill="#3b1d10"><circle cx="9" cy="9" r="1.5"/><circle cx="15" cy="10" r="1.5"/><circle cx="11" cy="15" r="1.5"/></g>'], ['Blitz', '<path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="#c4323a"/>'], ['Mutprobe', '<path d="M4 13h16c0 5-3.500 8-8 8s-8-3-8-8z" fill="#5c1f2a"/><path d="M8.500 17h7v3.500a3.500 3 0 0 1-7 0z" fill="#ff5a8a"/><circle cx="8" cy="7" r="2.300" fill="#3b1d17"/><path d="M14 7.500q2-2.500 4 0" stroke="#3b1d17" stroke-width="2.200" fill="none"/>']];
const parOf = i => Math.round(TProof[i].t * 1.45 + 0.8 * HZ);
function won(s) {
  A.win(); A.near = 0; R.confetti(); release(); G.over = performance.now(); if (G.demo) return;
  let text = '', med = null, neu = 0; G.dareNew = false;
  if (G.kind === 'story') {
    const i = G.idx, d = save.done[i] || { m: 0, t: 1e9, d: 1e9 }, before = d.m, wasWorld = worldDone(G.world), par = parOf(i); if (d.h && d.h !== lkey(G.level)) { d.t = 1e9; delete d.g; } d.m |= 1 | (s.cookie ? 2 : 0) | (s.t <= par ? 4 : 0); neu = d.m & ~before; const rec = d.t < 1e9 && s.t < d.t;
    if (s.t < d.t) { d.t = s.t; const g = []; for (const x of G.rec) { const l = g[g.length - 1]; if (l && l[1] === x) l[0]++; else g.push([1, x]); } d.g = g; d.h = lkey(G.level); } d.d = Math.min(d.d, G.deaths); save.done[i] = d; med = d.m; const da = G.level.dare; if (da) { if (!save.dare[i] && !G.dareBad && dareWon(s, da)) { save.dare[i] = 1; neu |= 8; G.dareNew = true; const n = dares(); if (n === 3) G.pants = 'Neu in der Garderobe: eine Unterhose. Für den Kopf.'; if (n === DARES.length) G.pants = 'Alle Mutproben! Der Preis liegt in der Garderobe. Er dampft.'; } if (save.dare[i]) med |= 8; }
    text = (G.deaths ? (G.deaths === 1 ? '1 Sturz' : G.deaths + ' Stürze') : 'Kein Sturz') + ' · ' + fmt(s.t) + (rec ? ' · Bestzeit!' : d.m & 4 ? '' : ' · Blitz ab ' + fmt(par)); if (!wasWorld && worldDone(G.world)) G.unlockHat = G.world;
  } else if (G.kind === 'day') { const k = String(TTower.daySeed(new Date())), o = save.day[k]; if (!o || s.t < o.t) save.day[k] = { t: s.t, d: o ? Math.min(o.d, G.deaths) : G.deaths }; for (const q of Object.keys(save.day).sort().slice(0, -30)) delete save.day[q]; text = G.deaths + (G.deaths === 1 ? ' Sturz · ' : ' Stürze · ') + fmt(s.t); }
  else if (G.kind === 'tower') { G.floor++; if (s.cookie && G.hearts < 5) G.hearts++; save.tower = Math.max(save.tower, G.floor * 3); }
  else { text = G.deaths + (G.deaths === 1 ? ' Sturz · ' : ' Stürze · ') + fmt(s.t); if (G.fromEd) TEditor.proven(); }
  store(); if (G.deaths === 0 && Math.random() < .5) say(pick('first', LINES.first), 1); else if (G.deaths > 14) say(pick('hard', LINES.hard), 1); else if (Math.random() < .75) A.speak('win');
  setTimeout(() => { R.curtainTo = 1; setTimeout(() => winCard(text, med, neu), 260); }, 620);
}
function winCard(text, med, neu) {
  if (G.kind === 'tower') return towerNext();
  const last = G.kind === 'story' && G.idx === LEVELS.length - 1;
  if (G.kind === 'story' && G.idx === 0 && !last && !save.seen) { save.seen = 1; store(); return start('story', 1, LEVELS[1]); }        // no dialog after the very first door
  const b = [];
  if (G.kind === 'story') { if (!last) b.push(['Weiter', () => { const n = G.idx + 1; start('story', n, LEVELS[n]); }, 1]); const da = G.level.dare; if (da && !save.dare[G.idx]) { b.push(['Mutprobe', () => start('story', G.idx, G.level, { quiet: 1, dare: 1 })]); text += '\nMutprobe: ' + da.t; } else if (G.dareNew) text += '\nMutprobe bestanden: ' + da.t; if (G.pants) { text += '\n' + G.pants; G.pants = null; } b.push(['Nochmal', () => start('story', G.idx, G.level, { quiet: 1 })], ['Spielplan', map]); }
  else if (G.kind === 'day') b.push(['Ergebnis teilen', shareDay, 1], ['Nochmal', () => start('day', 0, G.level)], ['Spielplan', map]);
  else { if (G.fromEd) b.push(['Weiterbauen', () => TEditor.open(), 1]); else b.push(['Nachbauen', () => TEditor.open(G.level), 0], ['Spielplan', map]); b.push(['Nochmal', () => start('custom', 0, G.level)]); }
  let title = last ? 'Vorhang.' : G.kind === 'day' ? 'Tagesturm geschafft' : pick('t', ['Geschafft.', 'Na also.', 'Drin.', 'Offen.', 'Tür zu, Affe tot.', 'Applaus.']);
  if (last) text = 'Alle Bühnen gesehen. Du darfst jetzt stolz sein. Kurz.\n' + text; if (G.unlockHat != null) { text += ' · Neuer Hut im Spielplan!'; G.unlockHat = null; }
  card(title, text, b, med == null ? '' : MED.slice(0, G.level.dare ? 4 : 3).map((m, i) => `<div class="medal ${med >> i & 1 ? 'got' : ''} ${neu >> i & 1 ? 'new' : ''}"><i><svg viewBox="0 0 24 24">${m[1]}</svg></i>${m[0]}</div>`).join(''));
}
function card(title, text, btns, html = '') {
  hideAll(); G.mode = 'card'; G.cardAt = performance.now(); $('cTitle').textContent = title; $('cText').textContent = text; $('medals').innerHTML = html; const box = $('cBtns'); box.textContent = '';
  for (const [t, f, go] of btns) { const b = document.createElement('button'); b.className = 'btn' + (go ? ' go' : ''); b.textContent = t; b.onclick = () => { A.ui(); f(b); }; box.append(b); } $('card').hidden = false;
}
// ---- tower ----
function towerStart() { G.floor = 0; G.hearts = 5; G.seed = Math.floor(Math.random() * 1e6); towerLevel(); }
function towerLevel() { const l = TTower.tower(G.seed + G.floor * 17, G.floor); l.world = (G.floor + 1) % 6; const h = G.hearts; start('tower', 0, l); G.hearts = h; hud(); }
function towerNext() { say(pick('tw', ['Drei Etagen tiefer. Nennt sich trotzdem Aufstieg.', 'Der Turm geht weiter. Türme tun das.', 'Noch ein Stockwerk. Der Aufzug ist kaputt.']), 1); towerLevel(); }
const shareDay = () => { const r = save.day[String(TTower.daySeed(new Date()))]; share('Trollchen 2, Tagesturm vom ' + new Date().toLocaleDateString('de-DE') + ': ' + fmt(r.t) + ', ' + r.d + (r.d === 1 ? ' Sturz.' : ' Stürze.') + ' Und du?', location.origin + location.pathname + '#turm'); };
async function share(text, url) { try { if (navigator.share) { await navigator.share({ title: 'Trollchen 2', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + ' ' + url); say('Kopiert. Jetzt irgendwo einfügen.', 1); } catch (e) { ask('Zum Kopieren:', text + ' ' + url, 'OK', ''); } }
function ask(text, val, ok = 'OK', no = 'Abbrechen') { return new Promise(res => { release(); const d = $('dlg'); $('dNo').textContent = no; $('dNo').hidden = !no; $('dText').textContent = text; $('dIn').hidden = val == null; $('dIn').value = val || ''; $('dIn').maxLength = (val || '').length > 60 ? 99999 : 70; $('dOk').textContent = ok; d.returnValue = 'no'; d.onclose = () => res(d.returnValue === 'ok' ? (val == null ? true : $('dIn').value) : null); d.showModal(); }); }
$('dIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('dOk').click(); } });

// ---- screens ----
function hideAll() { closeTip(); for (const i of ['card', 'map', 'ed']) $(i).hidden = true; $('hud').hidden = false; $('pad').hidden = false; release(); }
function pause() { if (G.mode !== 'play' || G.sim.won) return; closeTip(); if (G.fromEd && G.kind === 'custom') { G.demo = null; return TEditor.open(); } A.pause(true); const t = G.level.name; card('Pause', G.kind === 'story' ? WORLDS[G.world].name + ': ' + t : t === 'Turm' ? 'Der Turm wartet.' : t, [['Weiter', resume, 1], ['Spielplan', () => { A.pause(false); map(); }]].concat([['Fehler melden', () => openReport()]])); G.mode = 'pause'; }
function resume() { A.pause(false); hideAll(); G.mode = 'play'; }
function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
function map() {
  A.pause(false); hideAll(); G.mode = 'map'; $('hud').hidden = $('pad').hidden = true; $('map').hidden = false; A.setWorld('menu'); A.deaths = 0; const B = $('mBody'); B.textContent = '';
  const m = Object.values(save.done).reduce((a, d) => a + (d.m & 1) + (d.m >> 1 & 1) + (d.m >> 2 & 1), 0); $('mStat').textContent = `${doneCount()} von ${LEVELS.length} Bühnen · ${m} von ${LEVELS.length * 3} Medaillen · ${dares()} von ${DARES.length} Mutproben · ${save.deaths === 1 ? '1 Sturz' : save.deaths + ' Stürze'}`;
  const sec = (h, p) => { const s = el('section', 'act'); s.append(el('h2', '', h), el('p', '', p)); B.append(s); return s; }, btn = (t, f, go) => { const b = el('button', 'btn' + (go ? ' go' : ''), t); b.onclick = () => { A.init(); A.ui(); f(); }; return b; };
  const tw = sec('Trollturm', 'Drei Etagen, jeden Tag neu zusammengesetzt, für alle gleich. Oder endlos mit fünf Herzen.'), r = el('div', 'row'), day = save.day[String(TTower.daySeed(new Date()))]; r.append(btn(day ? 'Heute: ' + fmt(day.t) : 'Turm von heute', dayStart, !day), btn(save.tower ? 'Endlos (Rekord: ' + save.tower + ' Etagen)' : 'Endlos', towerStart)); tw.append(r);
  WORLDS.forEach((w, wi) => {
    const s = sec((wi + 1) + '. ' + w.name, w.sub), g = el('div', 'grid'); LEVELS.filter(l => l.world === wi).forEach(l => {
      const d = save.done[l.id], ok = open(l.id) || d, b = el('button', 'lv' + (ok ? '' : ' lock') + (l.id === G.idx && G.kind === 'story' ? ' cur' : '')); b.style.background = R.PAL[wi].dark; b.append(el('b', '', ok ? l.id + 1 : '?'), el('small', '', ok ? l.name.replace('Klassentreffen', 'Klassen\u00adtreffen') : 'verhüllt')); const e = el('em'); for (let k = 0; k < 3; k++) e.append(el('u', d && d.m >> k & 1 ? 'g' : '')); b.append(e); if (l.dare && d) { const q = el('i', 'dm' + (save.dare[l.id] ? ' got' : ''), save.dare[l.id] ? '★' : '!'); q.title = 'Mutprobe: ' + l.dare.t; b.append(q); }
      b.onclick = () => { A.init(); if (!ok) { say('Erst die davor.', 1); return; } A.ui(); start('story', l.id, l); }; g.append(b); }); s.append(g);
  });
  const o = sec('Eigene Bühnen', 'Selber Fallen bauen und verschicken. Ich prüfe auf Wunsch, ob man das schaffen kann.'), nr = el('div', 'row'); nr.append(btn('Neues Level bauen', () => TEditor.open(null, true), 1)); o.append(nr);
  save.own.forEach((l, i) => { const q = el('div', 'own'); q.append(el('b', '', l.name), btn('Spielen', () => { G.fromEd = false; start('custom', 0, l); }), btn('Bauen', () => TEditor.openOwn(i)), btn('Löschen', async () => { if (await ask('„' + l.name + '“ wirklich löschen?', null, 'Löschen')) { save.own.splice(i, 1); store(); map(); } })); o.append(q); });
  const h = sec('Garderobe', 'Für jede fertige Welt gibt es einen Hut. Für Mutproben etwas anderes.'), hr = el('div', 'hats'); HATS.forEach(q => { if (q[2] === -2 && !XMAS) return; const b = el('button'); b.disabled = !hatOk(q); b.setAttribute('aria-pressed', hatNow() === q[0]); b.setAttribute('aria-label', q[1] || 'Hut aus Welt ' + (q[2] + 1)); const c = el('canvas'); c.width = 112; c.height = 116; const g = c.getContext('2d'); g.scale(3, 3); R.troll(g, 18.6, 34, { hat: q[0], face: 1 }); b.append(c); b.onclick = () => { save.hat = q[0]; store(); A.ui(); hr.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }; hr.append(b); }); h.append(hr);
  const e = sec('Technik', 'Ton und Wackeln.'), er = el('div', 'row'); for (const [k, n] of [['music', 'Musik'], ['sfx', 'Geräusche'], ['voice', 'Stimme'], ['calm', 'Ruhiges Bild']]) { const b = el('button', 'btn'), up = () => { b.textContent = n + ': ' + (save.set[k] ? 'an' : 'aus'); b.setAttribute('aria-pressed', !!save.set[k]); }; up(); b.onclick = () => { save.set[k] = !save.set[k]; if (k !== 'calm') A.set(k, save.set[k]); R.still = save.set.calm; store(); up(); A.ui(); }; er.append(b); } e.append(er);
  $('map').scrollTop = 0; $('mBack').hidden = !G.level;
}
function dayStart() { const l = TTower.tower(TTower.daySeed(new Date())); l.world = TTower.daySeed(new Date()) % 6; start('day', 0, l); }
function closeMap() { const n = LEVELS.find(l => !save.done[l.id]) || LEVELS[0]; if (G.kind === 'story' && !G.sim.won) start('story', G.idx, LEVELS[G.idx], { quiet: 1 }); else start('story', n.id, n, { quiet: 1 }); }
$('mBack').onclick = () => { A.init(); A.ui(); closeMap(); }; $('bMenu').onclick = () => { unlock(); G.demo ? (stopDemo(), pause()) : pause(); }; $('bRe').onclick = () => { unlock(); restart(); }; $('bHint').onclick = () => { unlock(); hintTap(); }; $('tipX').onclick = () => { A.ui(); closeTip(); };

function layout() {
  const vw = innerWidth, vh = innerHeight, cs = getComputedStyle($('pad')), sb = parseFloat(cs.bottom) || 0, st = parseFloat(getComputedStyle($('hud')).top) || 0, kb = document.body.classList.contains('keyb');
  if (G.mode === 'editor') { const b = $('edBot').getBoundingClientRect().height, t = $('edTop').getBoundingClientRect().height; R.size(vw, vh, t, b); } else { const land = !kb && vw > vh * 1.15; document.body.classList.toggle('land', land); if (land) R.size(vw, vh, 6 + st, 8 + sb); else R.size(vw, vh, 54 + st, kb ? 26 : 134 + sb); }
  $('cap').style.top = R.oy + 10 + 'px'; $('tip').style.top = R.oy + 6 + 'px'; $('eTip').style.top = R.oy + 8 + 'px';
}
addEventListener('resize', layout);

// ---- main loop: 120 fixed steps per second, whatever the display does ----
let lastT = 0;
function tick() {
  const s = G.sim; let i;
  if (G.demo) i = G.demo[s.t] || 0; else i = inputNow();
  s.px = s.x; s.py = s.y; for (const b of s.bodies) { b.px = b.x; b.py = b.y; }
  if (!G.demo) G.rec.push(i); s.step(i); if (!G.dareBad && !s.dead && G.level.dare && dareFail(s, G.level.dare)) { G.dareBad = true; if (dareOn() && !G.said.has('dare')) { G.said.add('dare'); say(pick('dare', ['Mutprobe vergeigt. Die Tür nimmt dich trotzdem.', 'Das war’s mit der Mutprobe. Hat keiner gesehen. Außer mir.', 'Mutprobe futsch. Oben rechts geht’s von vorn.']), 1); } } if (G.ghost && G.gin) G.ghost.step(G.gin[G.ghost.t] || 0); if (s.ev.length) events(s);
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; const s = G.sim;
  if (G.mode === 'play' && !$('dlg').open) {
    if (s.dead || s.won) {
      const since = performance.now() - G.over; if (s.dead && ((since > 480 && !G.tipOpen) || (since > 190 && pressedSince))) { if (G.demo) stopDemo(); else if (G.kind === 'tower' && G.hearts <= 0) { A.respawn(); card('Turm zu Ende', G.floor * 3 + ' Etagen. Rekord: ' + save.tower + '.', [['Nochmal', towerStart, 1], ['Spielplan', map]]); } else begin(); }
      else if (s.won && G.demo && since > 900) { stopDemo(); say('So. Jetzt du.', 1); }
    } else if (G.tipOpen && !pressedSince) G.acc = 0;
    else {
      if (G.tipOpen) closeTip();
      G.acc = Math.min(G.acc + dt * HZ, 14); while (G.acc >= 1 && !s.dead && !s.won) { G.acc--; tick(); }
      if (s.t % 6 < 3) hud();
      const d = s.body('door'); A.near = d && !d.gone && !d.lock ? Math.max(0, 1 - Math.hypot(d.x - s.x, d.y - s.y) / 120) : 0;
      if (s.idle > 8 * HZ && !G.idleSaid && !G.demo && s.t > 9 * HZ) { G.idleSaid = 1; say(pick('idle', LINES.idle)); }
      const first = G.kind === 'story' && G.idx === 0 && !save.done[0]; pads[1].classList.toggle('pulse', first && s.x < 60 && s.idle > 60); pads[2].classList.toggle('pulse', G.kind === 'story' && G.idx === 1 && !save.done[1] && s.x > 90 && s.x < 135 && s.idle > 40);
    }
  }
  for (const k in R.press) if (G.level && /spr/.test(k)) { R.press[k] -= dt * 4; if (R.press[k] <= 0) delete R.press[k]; }
  if (!$('card').hidden) R.peek($('peek'), dt, G.mode === 'card');
  if (G.mode === 'editor') TEditor.draw(dt); else if (G.mode !== 'map') R.draw({ sim: G.sim, a: G.mode === 'play' && !G.sim.dead && !G.sim.won ? G.acc : 1, ghost: G.ghost, signs: G.level.signs, deaths: G.deaths, title: G.title }, G.mode === 'pause' ? 0 : dt);
}
window.TGame = { openReport, report, G, save, store, say, ask, share, solve, start, map, layout, el, fromProof, hideAll, demoOf(l, inp) { G.fromEd = true; start('custom', 0, l); G.solved = inp; G.demo = inp; begin(); say('Zuschauen. Nicht klatschen.', 1); } };
// ---- go: no title menu, the page opens on a stage ----
R.init($('c')); R.snow = XMAS; R.still = save.set.calm; if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.body.classList.add('keyb');
if (XMAS && !save.xmas) { save.xmas = 1; if (!save.hat) save.hat = 'xmas'; }
function boot() {
  const h = location.hash; G.fromEd = false;
  if (h.startsWith('#l=')) { const l = TShare.decode(h.slice(3)); history.replaceState(null, '', location.pathname + location.search); if (l) { start('custom', 0, l); return card('Post für dich', 'Jemand hat ein Level gebaut: „' + l.name + '“. Vertrau niemandem.', [['Spielen', () => start('custom', 0, l), 1], ['Zum Spielplan', map]]); } start('story', save.last || 0, LEVELS[save.last || 0]); return say('Der Link ist kaputt. Schade.', 1); }
  if (h === '#turm') { history.replaceState(null, '', location.pathname + location.search); return dayStart(); }
  const n = DEBUG && Q.get('l') ? LEVELS[Q.get('l') - 1] : LEVELS.find(l => !save.done[l.id] && l.id >= (save.last || 0)) || LEVELS[save.last || 0]; start('story', n.id, n, { quiet: 1 });
}
addEventListener('hashchange', () => { if (/^#(l=|turm)/.test(location.hash)) boot(); });
boot(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
