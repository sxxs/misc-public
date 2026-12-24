// DOM HUD: row 1 (lives, stars, goal, sound, pause) and one text slot.
import { T } from '../shared/texts.js';
import { ICON } from './icons.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Priorities of the slot. A lower one is dropped while a higher one is up.
export const PRIO = { other: 1, goal: 2, card: 3, boss: 4 };

export function createHud(root, { onPause, onSound }) {
  root.innerHTML = '';
  const row = el('div', 'hud-row');
  const left = el('div', 'hud-group');
  const right = el('div', 'hud-group');
  const lives = el('div', 'chip', `${ICON.wool}<b></b>`);
  const stars = el('div', 'chip', `${ICON.star}<b></b>`);
  const goal = el('div', 'chip goal', `<span class="gi"></span><b></b>`);
  const soundBtn = el('button', 'hud-btn', ICON.sound);
  soundBtn.type = 'button';
  soundBtn.setAttribute('aria-label', `${T.music} / ${T.sfx}`);
  const pauseBtn = el('button', 'hud-btn', ICON.pause);
  pauseBtn.type = 'button';
  pauseBtn.setAttribute('aria-label', T.aria.pause);
  pauseBtn.addEventListener('click', () => { pauseBtn.blur(); onPause(); });
  soundBtn.addEventListener('click', () => { soundBtn.blur(); onSound(); });
  left.append(lives, stars);
  right.append(goal, soundBtn, pauseBtn);
  row.append(left, right);
  const slot = el('div', 'slot');
  const live = el('div', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  root.append(row, slot, live);

  let cur = null;          // { prio, until, html, cls }
  let waiting = [];        // items that may wait for the slot
  let t = 0;               // seconds of running game time, stops with the game
  let boss = null;         // bubble bookkeeping
  let shown = { lives: null, stars: null, goal: null };
  let platSeen = 0, lastPlat = 0, hints = null;
  let lastSpoken = '';

  function paint() {
    const html = cur ? cur.html : '';
    const cls = 'slot' + (cur ? ' on ' + cur.cls : '');
    if (slot.innerHTML !== html) slot.innerHTML = html;
    if (slot.className !== cls) slot.className = cls;
  }
  function put(item) {
    cur = item;
    if (item.speak && item.speak !== lastSpoken) { live.textContent = item.speak; lastSpoken = item.speak; }
    paint();
  }
  // wait: seconds the item may queue while something more important is up.
  function show(cls, html, { prio = PRIO.other, dur = 1.4, wait = 0, speak = '' } = {}) {
    const item = { cls, html, prio, dur, speak, until: t + dur };
    if (cur && cur.prio > prio && cur.until > t) {
      if (wait > 0) waiting.push({ ...item, deadline: t + wait });
      return;
    }
    put(item);
  }
  const toast = (text, opts) => show('toast', `<div>${esc(text)}</div>`, opts);

  function card(e) {
    const what = e.boss ? T.boss[e.boss].card : T.challenge[e.challenge]?.card;
    const weather = [e.weather, e.weather2].filter(Boolean).map((w) => T.weather[w]).join(' + ');
    const line = [weather, what].filter(Boolean).join(' · ');
    show('doorcard', `<div class="num">${e.door}</div><div class="sub">${esc(line)}</div>`,
      { prio: PRIO.card, dur: 1.7, speak: `${T.door(e.door)}. ${line}` });
  }

  function bossBubble(world) {
    const b = world.boss;
    if (!b || b.state === 'done') {
      if (boss) { boss = null; if (cur && cur.prio === PRIO.boss) { cur = null; paint(); } }
      return;
    }
    const tx = T.boss[b.id];
    if (!tx) return;
    if (!boss || boss.id !== b.id) boss = { id: b.id, hp: b.hp, hits: 0, line: '', until: 0 };
    if (b.hp < boss.hp) {
      boss.line = tx.hit[Math.min(boss.hits, tx.hit.length - 1)];
      boss.hits++; boss.until = t + 1.8;
    }
    boss.hp = b.hp;
    let line = '';
    if (b.state === 'intro') line = tx.intro;
    else if (b.state === 'end' || b.hp <= 0) line = tx.end;
    else if (boss.until > t) line = boss.line;
    else if (!boss.hits) line = tx.hint;
    const max = 3;
    const marks = Array.from({ length: max }, (_, i) => `<i class="${i < b.hp ? 'full' : ''}"></i>`).join('');
    const html = `<div class="who"><span>${esc(tx.card)}</span><span class="marks" aria-label="${b.hp}/${max}">${marks}</span></div>${line ? `<div class="say${boss.hits && line === boss.line ? ' big' : ''}">${esc(line)}</div>` : ''}`;
    // The door card stays up first; the bubble takes over from it.
    if (cur && cur.cls === 'doorcard' && cur.until > t) return;
    if (!cur || cur.html !== html) put({ cls: 'bubble', html, prio: PRIO.boss, until: Infinity, speak: line ? `${tx.card}: ${line}` : '' });
  }

  function setText(chip, value) { const b = chip.querySelector('b'); if (b.textContent !== value) b.textContent = value; }

  function goalChip(world) {
    const c = world.challenge;
    const active = c && c.id && !world.boss && T.challenge[c.id];
    goal.hidden = !active;
    if (!active) { shown.goal = null; return; }
    const value = c.mode === 'survive' ? (c.total ? `${c.count}/${c.total}` : '') : `${Math.min(c.count, 999)}/${c.goal}`;
    const key = `${c.id}|${value}|${c.state}`;
    if (key === shown.goal) return;
    shown.goal = key;
    goal.querySelector('.gi').innerHTML = c.state === 'win' ? ICON.check : (c.state === 'fail' || c.state === 'lost') ? ICON.cross : ICON[c.id] || ICON.star;
    setText(goal, value);
    goal.setAttribute('aria-label', `${T.challenge[c.id].goal} ${value}`);
  }

  return {
    root,
    toast, show,
    setSound(on) { soundBtn.innerHTML = on ? ICON.sound : ICON.mute; soundBtn.setAttribute('aria-pressed', String(on)); },
    // Show the three movement hints of door 1.
    setHints(on) { hints = on ? { hold: false, double: false } : null; platSeen = 0; lastPlat = 0; if (on) toast(T.hintTap, { dur: 2.4, wait: 4 }); },
    reset() {
      cur = null; waiting = []; boss = null; t = 0; hints = null; lastSpoken = '';
      shown = { lives: null, stars: null, goal: null }; paint();
    },
    // Test helper: put an arbitrary door card / boss bubble into the slot.
    card, bossBubble,
    onEvent(e, world) {
      switch (e.type) {
        case 'door': card(e); break;
        case 'goal': { const c = T.challenge[e.id] || T.challenge[world.challenge?.id]; if (c) toast(e.win ? c.win : c.fail, { prio: PRIO.goal, wait: 2 }); break; }
        case 'pickup': if (T.pickup[e.id]) toast(T.pickup[e.id]); break;
        case 'hit': if (!e.box && e.lives > 0) toast(T.hit[Math.floor(Math.random() * T.hit.length)]); break;
        case 'rescued': toast(T.rescue[Math.floor(Math.random() * T.rescue.length)]); break;
        case 'combo': if (T.combo[e.n]) toast(T.combo[e.n], { dur: 1 }); break;
        case 'schirm': toast(T.umbrella); break;
        case 'grey': toast(T.grey); break;
        case 'boss': if (e.step === 'done') {
          const clean = world.boss?.clean;
          boss = null; cur = null;
          toast(clean ? `${T.bossClean} ${T.bossWin}` : T.bossWin, { prio: PRIO.goal, dur: 2, wait: 2 });
        } break;
        default:
      }
    },
    update(world, dt) {
      t += dt;
      if (cur && cur.until <= t) { cur = null; paint(); }
      waiting = waiting.filter((w) => w.deadline > t);
      if (!cur && waiting.length) {
        waiting.sort((a, b) => b.prio - a.prio);
        const next = waiting.shift();
        put({ ...next, until: t + next.dur });
      }
      if (shown.lives !== world.lives) { shown.lives = world.lives; setText(lives, String(world.lives)); lives.setAttribute('aria-label', T.livesLeft(world.lives)); }
      if (shown.stars !== world.stars) { shown.stars = world.stars; setText(stars, String(world.stars)); }
      goalChip(world);
      bossBubble(world);
      if (hints) {
        const p = world.cat.platId;
        if (world.cat.grounded && p && p !== lastPlat) { if (lastPlat) platSeen++; lastPlat = p; }
        if (platSeen >= 2 && !hints.hold) { hints.hold = true; toast(T.hintHold, { dur: 2.4, wait: 3 }); }
        if (platSeen >= 4 && !hints.double) { hints.double = true; toast(T.hintDouble, { dur: 2.4, wait: 3 }); }
        if (hints.double || world.door > 1) hints = null;
      }
    },
  };
}
