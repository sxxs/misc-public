// HTML screens: story, title, pause, resume ticks, game over, Bescherung.
import { T } from '../shared/texts.js';
import { CHAPTERS, START_DOORS, VERSION } from '../shared/const.js';
import { ICON } from './icons.js';
import { esc } from './hud.js';
import { EGG_IDS } from './eggs.js';

// Put the pause panel into the roomiest free area around the cat: above, below, right or left of her.
function placePause(card, spot, cat) {
  const put = (el, x, y) => { el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(y)}px`; };
  put(spot, Math.max(0, Math.min(cat.w - 68, cat.x - 34)), Math.max(0, Math.min(cat.h - 68, cat.y - 34)));
  const keep = { l: cat.x - 44, r: cat.x + 44, t: cat.y - 46, b: cat.y + 32 };
  const top = cat.top + 58, areas = [
    { l: 0, r: cat.w, t: top, b: keep.t },
    { l: 0, r: cat.w, t: keep.b, b: cat.h },
    { l: keep.r, r: cat.w, t: top, b: cat.h },
    { l: 0, r: keep.l, t: top, b: cat.h },
  ];
  card.style.transform = 'none';
  let best = null;
  // Full layout first; the flat one (buttons side by side) for low areas.
  // The card is never wider than the area it is tried in (but not narrower than its buttons need).
  const shape = (area, flat) => {
    card.classList.toggle('flat', flat);
    card.style.maxWidth = `${Math.max(290, area.r - area.l - 12)}px`;
    return [card.offsetWidth, card.offsetHeight];
  };
  for (const flat of [false, true]) {
    for (const a of areas) {
      const [w, h] = shape(a, flat);
      const scale = Math.min(1, (a.r - a.l - 12) / w, (a.b - a.t - 8) / h);
      if (!best || scale > best.scale + 0.02) best = { a, scale, flat };
    }
  }
  const { a, scale, flat } = best;
  const [w, h] = shape(a, flat);
  card.style.transform = `scale(${scale})`;
  // Scaled around its centre.
  put(card, (a.l + a.r) / 2 - w / 2, (a.t + a.b) / 2 - h / 2);
}

export function createScreens(root) {
  let timers = [], cleanup = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; cleanup?.(); cleanup = null; };

  function open(kind, html) {
    clear();
    root.className = `screen ${kind}`;
    root.innerHTML = html;
    root.hidden = false;
    return root;
  }
  const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
  const btn = (action, label, cls = '') => `<button type="button" class="btn ${cls}" data-a="${action}">${esc(label)}</button>`;
  const switches = (s) => ['music', 'sfx'].map((k) =>
    `<button type="button" class="btn small switch" data-s="${k}" aria-pressed="${s[k]}">${esc(T[k])}: <span>${s[k] ? T.on : T.off}</span></button>`).join('');
  function bindSwitches(settings, onSwitch) {
    on('[data-s]', (b) => {
      const k = b.dataset.s;
      const v = onSwitch(k);
      settings[k] = v;
      b.setAttribute('aria-pressed', v);
      b.querySelector('span').textContent = v ? T.on : T.off;
    });
  }

  return {
    hide() { clear(); root.hidden = true; root.innerHTML = ''; root.className = 'screen'; },

    story(onDone) {
      open('story', `<div class="card story-card" aria-live="polite">${T.story.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`);
      const lines = [...root.querySelectorAll('p')];
      let i = 0, done = false;
      const finish = () => { if (done) return; done = true; clear(); onDone(); };
      const next = () => {
        if (i >= lines.length) return finish();
        lines[i++].classList.add('on');
        clear(); later(next, 1600);
      };
      // Tap or key: next line, a tap after the last line starts.
      root.onpointerdown = (e) => { e.preventDefault(); next(); };
      root.tabIndex = -1; root.focus();
      root.onkeydown = (e) => { if (!e.repeat) next(); };
      next();
      this.story.end = () => { root.onpointerdown = root.onkeydown = null; };
    },

    title({ data, flags, offline, catArea, onStart, onSwitch, onCat }) {
      const tiles = CHAPTERS.slice(0, START_DOORS.length).map((c, i) => {
        const door = START_DOORS[i], openTile = data.reached >= door;
        return `<button type="button" class="tile c${c.id}" data-door="${door}" ${openTile ? '' : 'disabled'}>
          <b>${door}</b><span>${esc(openTile ? c.name : T.locked)}</span></button>`;
      }).join('');
      const notes = ['nikolaus', 'juli', 'herbst', 'nacht'].filter((k) => flags[k]).map((k) => T.egg[k]);
      if (offline) notes.push(T.offline);
      open('title', `
        <h1 class="sr-only">${esc(T.title)}: ${esc(T.subtitle)}</h1>
        <button type="button" class="cat-hit" data-a="cat" tabindex="-1" aria-hidden="true" style="left:${Math.round(catArea.left)}px;top:${Math.round(catArea.top)}px;width:${Math.round(catArea.width)}px;height:${Math.round(catArea.height)}px"></button>
        <div class="note" ${notes.length || flags.neujahr ? '' : 'hidden'}>${flags.neujahr ? `<b>${esc(T.egg.neujahr)}</b> ` : ''}${notes.map(esc).join('<br>')}</div>
        <div class="panel">
          ${btn('start', T.start, 'big primary')}
          <div class="tiles" role="group" aria-label="${esc(T.chapters)}">${tiles}</div>
          ${data.bestDoor ? `<p class="tag best">${esc(T.best(data.bestDoor, data.bestStars))}</p>` : ''}
          ${data.eggs.length ? `<p class="tag best">${esc(T.seen(data.eggs.length, EGG_IDS.length))}</p>` : ''}
          <div class="row">${switches(data)}</div>
          <p class="tag version">v${VERSION}</p>
        </div>`);
      on('[data-a="start"]', () => onStart(1));
      on('[data-door]', (b) => onStart(Number(b.dataset.door)));
      on('[data-a="cat"]', onCat);
      bindSwitches({ music: data.music, sfx: data.sfx }, onSwitch);
      root.querySelector('[data-a="start"]').focus({ preventScroll: true });
    },

    // The panel keeps clear of the cat on every screen shape (see placePause).
    pause({ settings, cat, onPoke, onResume, onRestart, onTitle, onSwitch }) {
      open('pause', `
        <button type="button" class="cat-spot" tabindex="-1" aria-hidden="true"></button>
        <div class="card" role="dialog" aria-label="${esc(T.pause)}">
          <h2>${esc(T.pause)}</h2><p>${esc(T.pauseSeek)}</p>
          ${btn('resume', T.resume, 'big primary')}
          <div class="row">${btn('restart', T.restart)}${btn('title', T.toTitle)}</div>
          <div class="row">${switches(settings)}</div></div>`);
      const card = root.querySelector('.card'), spot = root.querySelector('.cat-spot');
      const place = () => placePause(card, spot, cat());
      place();
      window.addEventListener('resize', place);
      cleanup = () => window.removeEventListener('resize', place);
      on('.cat-spot', onPoke);
      on('[data-a="resume"]', onResume);
      on('[data-a="restart"]', onRestart);
      on('[data-a="title"]', onTitle);
      bindSwitches(settings, onSwitch);
      root.querySelector('[data-a="resume"]').focus({ preventScroll: true });
    },

    // Three short ticks before the game runs again.
    ticks(onTick, onDone) {
      open('ticks', '<div class="card tick-card"><i></i><i></i><i></i></div>');
      const dots = [...root.querySelectorAll('i')];
      dots.forEach((d, i) => later(() => { d.classList.add('on'); onTick(); }, i * 400));
      later(onDone, 1200);
    },

    over({ door, stars, line, record, ornaments, trophy, retry, onAgain, onTitle, onMouse }) {
      const gains = [
        ...ornaments.map((n) => `<span class="gain">${ICON.bauble}<b>${n}</b></span>`),
        trophy ? `<span class="gain">${ICON.star}<b>${esc(T.boss[trophy].card)}</b></span>` : '',
      ].join('');
      open('dim over', `<div class="card" role="dialog" aria-label="${esc(T.over.title)}">
        <h2>${esc(T.over.title)}</h2>
        <p class="result">${esc(T.over.result(door, stars))}</p>
        <p>${esc(line)}</p>
        ${record ? `<div class="record"><canvas width="128" height="80" aria-hidden="true"></canvas><p><b>${esc(T.over.record)}</b><br>${esc(T.over.mouse)}</p></div>` : ''}
        ${gains ? `<div class="gains">${gains}</div>` : ''}
        ${btn('again', retry, 'big primary wait')}
        ${btn('title', T.toTitle, 'wait')}</div>`);
      const cv = root.querySelector('.record canvas');
      if (cv) onMouse(cv);
      const buttons = [...root.querySelectorAll('.btn')];
      // Nobody should hit these by accident.
      buttons.forEach((b) => { b.disabled = true; });
      later(() => { buttons.forEach((b) => { b.disabled = false; b.classList.remove('wait'); }); buttons[0].focus({ preventScroll: true }); }, 500);
      on('[data-a="again"]', onAgain);
      on('[data-a="title"]', onTitle);
    },

    finale({ lives, onEndless, onBench }) {
      open('finale', `<div class="panel" aria-live="polite">
        <h2>${esc(T.gift.title)}</h2>
        <p class="line">${esc(T.gift.price)}</p>
        <p class="line">${esc(T.gift.box)}</p>
        <p class="line">${esc(T.gift.bonus(lives))}</p>
        <div class="row end">${btn('on', T.gift.on, 'primary')}${btn('bench', T.gift.done)}</div></div>`);
      const lines = [...root.querySelectorAll('.line')];
      lines.forEach((l, i) => later(() => l.classList.add('on'), 1500 + i * 2200));
      const end = root.querySelector('.end');
      const buttons = [...end.querySelectorAll('button')];
      buttons.forEach((b) => { b.disabled = true; });
      later(() => { end.classList.add('on'); buttons.forEach((b) => { b.disabled = false; }); buttons[0].focus({ preventScroll: true }); }, 9000);
      on('[data-a="on"]', onEndless);
      on('[data-a="bench"]', onBench);
    },
  };
}
