// DOM HUD: row 1 (lives, stars, goal, sound, pause) and one text slot.
import { T } from '../shared/texts.js';
import { ICON } from './icons.js';
import { MODS, STARS_PER_BOX } from '../shared/balance.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Priorities of the slot. A lower one is dropped while a higher one is up.
// first = one-time explanation of a thing, hint = the three jump hints of door 1.
export const PRIO = { other: 1, goal: 2, first: 2.5, hint: 2.7, card: 3, boss: 4 };
const FIRST_DUR = 2.5, FIRST_WAIT = 1.5, FIRST_GAP = 4;
const GROUND = new Set(['haenger', 'haengerHoch', 'hazard', 'tasse', 'haufen', 'schirm', 'ice', 'puff', 'drop', 'faden']);   // never in the sky lane
const leaving = (w) => w.cat.lane === 'sky' || (!!w.sky && w.cat.x > w.sky.up - 200 && w.cat.x < w.sky.join);   // at the stair or above
const SEEN_AFTER = 1.5;          // an explanation counts as seen only after this long on screen

export function createHud(root, { onPause, onSound, seenFirst = () => false, onFirst = () => {}, reduced = () => false }) {
  root.innerHTML = '';
  const row = el('div', 'hud-row');
  const left = el('div', 'hud-group');
  const right = el('div', 'hud-group');
  const lives = el('div', 'chip lives', `<span class="ball">${ICON.heart}</span><b></b>`);
  const stars = el('div', 'chip stars', `<span class="ring">${ICON.star}</span><b></b>`);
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
  // the two doors of a fork (high and low, like the doors) and the modifiers that apply
  const forkTop = el('div', 'fork top'), forkBot = el('div', 'fork bot'), modRow = el('div', 'mods');
  let shownFork = '', shownMods = '';
  // what a modifier gives and takes, as symbols: stars x2 or x½, hearts +1, +2 or -1
  function effects(id) {
    const m = MODS[id] || {};
    const hearts = m.lives ? `<span>${ICON.heart}${m.lives > 0 ? `+${m.lives}` : `\u2212${-m.lives}`}</span>` : '';
    const star = m.stars ? `<span>${ICON.star}${m.stars < 1 ? '\u00d7\u00bd' : `\u00d7${m.stars}`}</span>` : '';
    return hearts + star || `<span>${ICON.mod[id] || ''}</span>`;
  }
  function forkAndMods(world) {
    const f = world.fork, key = f ? `${f.top}|${f.bottom}` : '';
    if (key !== shownFork) {
      shownFork = key;
      for (const [box, side] of [[forkTop, 'top'], [forkBot, 'bottom']]) {
        const m = f && T.fork.mod[f[side]];
        box.innerHTML = m ? `<span class="effects">${effects(f[side])}</span><b>${esc(m.name)}</b>` : '';
        box.classList.toggle('on', !!m);
      }
      root.classList.toggle('forking', !!f);
      if (f) { live.textContent = ['top', 'bottom'].map((s) => `${T.fork[s]}: ${T.fork.mod[f[s]]?.name}. ${T.fork.mod[f[s]]?.sub}`).join(' '); }
    }
    const mods = (world.mods || []).filter((id) => T.fork.mod[id]);
    if (mods.join() !== shownMods) {
      shownMods = mods.join();
      modRow.innerHTML = mods.map((id) => `<span title="${esc(T.fork.mod[id].name)}">${ICON.mod[id] || ''}</span>`).join('');
    }
  }
  const live = el('div', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  // next to the cat: the pulsing finger of the very first run, and the word for a hit
  const finger = el('div', 'finger', `${ICON.finger}<b></b>`), ouch = el('div', 'ouch'), praise = el('div', 'praise');
  finger.querySelector('b').textContent = T.menu.tap;
  finger.hidden = ouch.hidden = praise.hidden = true;
  let ouchUntil = 0, praiseUntil = 0;
  root.append(row, slot, forkTop, forkBot, modRow, finger, ouch, praise, live);

  let cur = null;          // { prio, until, html, cls }
  let waiting = [];        // items that may wait for the slot
  let t = 0;               // seconds of running time, stops with the game
  let quiet = false;       // door 1 of the very first run: no door card, no jokes
  let boss = null;         // bubble bookkeeping
  let shown = { lives: null, stars: null, goal: null };
  let hints = null;
  let lastSpoken = '';
  let firsts = [], lastFirst = -Infinity, reading = null;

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
  // Explanations are never dropped or shortened by jokes.
  function show(cls, html, { prio = PRIO.other, dur = 1.4, wait = 0, speak = '' } = {}) {
    const item = { cls, html, prio, dur, speak, until: t + dur };
    if (cur && cur.prio > prio && cur.until > t) {
      if (wait > 0) waiting.push({ ...item, deadline: t + wait });
      return;
    }
    put(item);
  }
  const toast = (text, opts) => { if (!quiet) show('toast', `<div>${esc(text)}</div>`, opts); };
  // an instruction, in its own gold look
  const tip = (text, icon = '') => show('toast first', `<div>${icon}<span>${esc(text)}</span></div>`, { prio: PRIO.hint, dur: FIRST_DUR, wait: 3 });

  function card(e, place) {
    const line = (e.boss ? T.boss[e.boss].card : T.challenge[e.challenge]?.card) || '';
    const where = e.boss ? '' : T.place[place] || '';
    show('doorcard', `<div class="head"><b class="num">${e.door}</b>${where ? `<b class="place">${esc(where)}</b>` : ''}</div><div class="sub">${esc(line)}</div>`,
      { prio: PRIO.card, dur: 1.7, speak: `${T.door(e.door)}. ${[where, line].filter(Boolean).join('. ')}` });
  }

  // One-time explanations wait for their turn; only a shown one counts as seen.
  function pumpFirst(world) {
    if (!finger.hidden) return;                    // one thing at a time: first the finger
    const up = leaving(world);
    firsts = firsts.filter((f) => f.deadline >= t && !seenFirst(f.key) && !(up && GROUND.has(f.key)));
    const f = firsts[0];
    if (!f || t - lastFirst < FIRST_GAP) return;
    const text = T.first[f.key], icon = ICON.first[f.key] || ICON.first.item;
    if (cur && cur.cls === 'bubble') {
      // During a boss fight the bubble is up all the time: the explanation becomes its line.
      const b = world.boss;
      if (!boss || b.state === 'intro' || b.state === 'end' || boss.until > t) return;
      boss.line = text; boss.icon = icon; boss.until = t + FIRST_DUR;
    } else if (cur && cur.prio >= PRIO.first && cur.until > t) {
      return;
    } else {
      show('toast first', `<div>${icon}<span>${esc(text)}</span></div>`, { prio: PRIO.first, dur: FIRST_DUR });
    }
    firsts.shift();
    lastFirst = t;
    reading = { key: f.key, text: esc(text), since: t };
  }
  // Seen only if it really stood there long enough.
  function markRead() {
    if (!reading) return;
    if (!slot.textContent.includes(T.first[reading.key])) { reading = null; return; }
    if (t - reading.since >= SEEN_AFTER) { onFirst(reading.key); reading = null; }
  }

  // Halten after the first jump, "in the air again" after a held one; each once, ever.
  function moveHints(world) {
    const c = world.cat;
    if (!hints) return;
    if (c.jumps > 0) {
      if (hints.jumpedAt === null) hints.jumpedAt = t;
      if (c.jumps === 1 && c.held && !c.cut && c.jumpT > 0.22) hints.held = true;
    }
    if (hints.jumpedAt !== null && !seenFirst('hold') && !hints.saidHold && t - hints.jumpedAt > 1.2 && !cur) {
      hints.saidHold = t;
      tip(T.hintHold, ICON.finger);
      onFirst('hold');
    }
    if (hints.held && !seenFirst('double') && !cur && c.grounded && t - (hints.saidHold || 0) > 3) {
      tip(T.hintDouble, ICON.finger);
      onFirst('double');
      hints = null;
    }
  }

  function bossBubble(world) {
    const b = world.boss;
    if (!b || b.state === 'done') {
      if (boss) { boss = null; if (cur && cur.prio === PRIO.boss) { cur = null; paint(); } }
      return;
    }
    const tx = T.boss[b.id];
    if (!tx) return;
    if (!boss || boss.id !== b.id) boss = { id: b.id, hp: b.hp, hits: 0, line: '', icon: '', until: 0 };
    if (b.hp < boss.hp) {
      boss.icon = '';
      boss.line = tx.hit[Math.min(boss.hits, tx.hit.length - 1)];
      boss.hits++; boss.until = t + 1.8;
    }
    boss.hp = b.hp;
    let line = '';
    if (b.state === 'intro') line = tx.intro;
    else if (b.state === 'end' || b.hp <= 0) line = tx.end;
    else if (boss.until > t) line = boss.line;
    else if (!boss.hits) line = tx.hint;
    const max = 3, tree = b.id === 'baum';
    const marks = Array.from({ length: max }, (_, i) => `<i class="${i < b.hp ? 'full' : ''}">${tree ? ICON.thread : ''}</i>`).join('');
    // The tree: how far to the next thread.
    const bar = tree && b.hp > 0 && Number.isFinite(b.toFaden)
      ? `<div class="bar" aria-hidden="true"><i style="width:${Math.round((Math.max(0, Math.min(9, 9 - b.toFaden)) / 9) * 100)}%"></i></div>` : '';
    const own = boss.line && line === boss.line;
    const say = line ? `<div class="say${boss.hits && own && !boss.icon ? ' big' : ''}">${own ? boss.icon : ''}${esc(line)}</div>` : '';
    const html = `<div class="who"><span>${esc(tx.card)}</span><span class="marks${tree ? ' threads' : ''}" aria-label="${b.hp}/${max}">${marks}</span></div>${bar}${say}`;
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
    // The street cat carries a small paw on the heart.
    setMode(mode) {
      const street = mode === 'strasse';
      lives.classList.toggle('strasse', street);
      let paw = lives.querySelector('.paw');
      if (street && !paw) { paw = el('span', 'paw', ICON.paw); paw.title = T.mode.strasse.name; lives.append(paw); }
      if (!street) paw?.remove();
      shown.lives = null;
    },
    setSound(on) { soundBtn.innerHTML = on ? ICON.sound : ICON.mute; soundBtn.setAttribute('aria-pressed', String(on)); },
    // Teach holding and jumping twice. first: the very first run of all.
    setHints(on, first = false) {
      hints = on ? { jumpedAt: null, held: false, saidHold: 0 } : null;
      quiet = first;
    },
    tip,
    // p = CSS px of the cat, or null to take the finger away
    finger(p) {
      finger.hidden = !p;
      if (p) Object.assign(finger.style, { left: `${Math.round(p.x)}px`, top: `${Math.round(p.y)}px` });
    },
    hurt(p) {
      ouch.textContent = T.hit[Math.floor(Math.random() * T.hit.length)];
      Object.assign(ouch.style, { left: `${Math.round(p.x)}px`, top: `${Math.round(p.y)}px` });
      ouch.hidden = false;
      ouchUntil = t + 1;
      if (reduced()) return;
      lives.classList.remove('bump');
      void lives.offsetWidth;
      lives.classList.add('bump');
    },
    // a whole row of stars, or all of a door: said where it happened, not in the text slot
    praise(p, text, big = false) {
      const wide = root.clientWidth || innerWidth;
      praise.className = `praise${big ? ' big' : ''}`;
      praise.innerHTML = `${esc(text)}${ICON.star}`;
      praise.hidden = false;
      const half = praise.offsetWidth * 0.56 + 8;       // it swells by 12 % for a moment
      Object.assign(praise.style, { left: `${Math.round(Math.max(half, Math.min(wide - half, p.x)))}px`, top: `${Math.round(Math.max(150, p.y))}px` });
      praise.style.animation = 'none';
      void praise.offsetWidth;
      praise.style.animation = '';
      praiseUntil = t + (big ? 1.8 : 0.9);
    },
    reset() {
      cur = null; waiting = []; boss = null; t = 0; hints = null; lastSpoken = ''; reading = null; quiet = false;
      finger.hidden = ouch.hidden = praise.hidden = true;
      firsts = []; lastFirst = -Infinity;
      forkAndMods({});
      shown = { lives: null, stars: null, goal: null }; paint();
    },
    // Test helper: put an arbitrary door card / boss bubble into the slot.
    card, bossBubble,
    onEvent(e, world) {
      switch (e.type) {
        case 'first':
          if (leaving(world) && GROUND.has(e.key)) break;       // out of sight below; told in another run
          if (T.first[e.key] && !seenFirst(e.key) && !firsts.some((f) => f.key === e.key)) {
            firsts.push({ key: e.key, deadline: t + FIRST_WAIT });
            pumpFirst(world);
          }
          break;
        case 'door':
          if (e.door > 1) quiet = false;
          if (!quiet) card(e, world?.place ?? e.door);
          break;
        case 'fork': if (e.step === 'taken' && T.fork.mod[e.id]) toast(`${T.fork.active}: ${T.fork.mod[e.id].name}`, { prio: PRIO.goal, dur: 2, wait: 3 }); break;
        case 'goal': { const c = T.challenge[e.id] || T.challenge[world.challenge?.id]; if (c) toast(e.win ? c.win : c.fail, { prio: PRIO.goal, wait: 2 }); break; }
        case 'pickup': if (T.pickup[e.id]) toast(T.pickup[e.id]); break;
        case 'rescued': toast(T.rescue[Math.floor(Math.random() * T.rescue.length)]); break;
        case 'starBox': if (!e.stored) toast(T.starBox, { prio: PRIO.goal, dur: 2, wait: 3 }); break;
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
      if (shown.lives !== world.lives) { shown.lives = world.lives; setText(lives, String(world.lives)); lives.setAttribute('aria-label', T.livesLeft(world.lives) + (lives.classList.contains('strasse') ? `, ${T.mode.strasse.name}` : '')); }
      if (shown.stars !== world.stars) {
        shown.stars = world.stars;
        setText(stars, String(world.stars));
        stars.style.setProperty('--box', `${Math.round((world.boxStars / STARS_PER_BOX) * 100)}%`);        // the ring fills towards the next cardboard box
      }
      if (!ouch.hidden && t > ouchUntil) ouch.hidden = true;
      if (!praise.hidden && t > praiseUntil) praise.hidden = true;
      goalChip(world);
      forkAndMods(world);
      markRead();
      pumpFirst(world);
      bossBubble(world);
      moveHints(world);
    },
  };
}
