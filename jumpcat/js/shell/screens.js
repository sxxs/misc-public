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

const modeName = (m) => `<p class="modename">${m === 'strasse' ? ICON.paw : ''}<b>${esc(T.mode[m].name)}</b> · ${esc(T.mode[m].sub)}</p>`;

const wishList = (list, title) => `<div class="wishbox"><h3>${esc(title)}</h3><ul class="wishes">${
  list.map((w) => `<li><i aria-hidden="true"></i><span>${esc(w.text)}${w.progress ? ` <b>${w.progress}</b>` : ''}</span></li>`).join('')}</ul></div>`;
const giftChips = (gifts) => gifts.map((g) => `<span class="gain">${ICON.jumper}<b>${esc(T.wardrobe.unlocked(g))}</b></span>`).join('');

export function createScreens(root) {
  let timers = [], cleanup = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; cleanup?.(); cleanup = null; };

  function open(kind, html) {
    clear();
    root.onkeydown = root.onpointerdown = null;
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

  // A scrolling sheet with a title and the way back.
  function sheet(kind, title, body, onBack) {
    open(`dim sheet ${kind}`, `<div class="card" role="dialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${body}${btn('back', T.back)}</div>`);
    on('[data-a="back"]', onBack);
    root.scrollTop = 0;
    root.querySelector('[data-a="back"]').focus({ preventScroll: true });
    root.onkeydown = (e) => { if (e.key === 'Escape') onBack(); };
  }
  // Share button: the answer (copied, or the text itself) appears below it.
  const bindShare = (onShare) => on('[data-a="share"]', async (b) => {
    const said = await onShare();
    let p = root.querySelector('.shared');
    if (!p) { p = document.createElement('p'); p.className = 'shared'; p.setAttribute('role', 'status'); b.after(p); }
    p.textContent = said;
  });

  return {
    hide() { clear(); root.hidden = true; root.innerHTML = ''; root.className = 'screen'; root.onkeydown = root.onpointerdown = null; },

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

    // Los! first and biggest, then the way to play, today's run, and three small doors to the rest.
    title({ flags, offline, catArea, mode, data, recordOf, daily, onStart, onDaily, onMode, onChapters, onWishes, onWardrobe, onSwitch, onCat }) {
      const modes = ['stube', 'strasse'].map((m) => `<button type="button" role="radio" class="mode" data-mode="${m}">
          <i aria-hidden="true">${ICON.paw}</i><span><b>${esc(T.mode[m].name)}</b><small>${esc(T.mode[m].sub)}</small></span></button>`).join('');
      const notes = ['nikolaus', 'juli', 'herbst', 'nacht'].filter((k) => flags[k]).map((k) => T.egg[k]);
      if (offline) notes.push(T.offline);
      const small = (a, icon, text) => `<button type="button" class="btn small door-btn" data-a="${a}">${icon}<span>${esc(text)}</span></button>`;
      open('title', `
        <h1 class="sr-only">${esc(T.title)}: ${esc(T.subtitle)}</h1>
        <button type="button" class="cat-hit" data-a="cat" tabindex="-1" aria-hidden="true" style="left:${Math.round(catArea.left)}px;top:${Math.round(catArea.top)}px;width:${Math.round(catArea.width)}px;height:${Math.round(catArea.height)}px"></button>
        <div class="note" ${notes.length || flags.neujahr ? '' : 'hidden'}>${flags.neujahr ? `<b>${esc(T.egg.neujahr)}</b> ` : ''}${notes.map(esc).join('<br>')}</div>
        <div class="panel">
          ${btn('start', T.start, 'big primary')}
          <div class="modes" role="radiogroup" aria-label="${esc(T.mode.pick)}">${modes}</div>
          <button type="button" class="btn today" data-a="daily">${ICON.today}<span><b>${esc(T.daily.name)}</b><small data-today></small></span></button>
          <div class="trio">${small('chapters', ICON.chapters, T.chapters)}${small('wishes', ICON.wishes, T.wish.title)}${small('wardrobe', ICON.jumper, T.wardrobe.title)}</div>
          <p class="tag best" data-best></p>
          <div class="row">${switches(data)}</div>
          <p class="tag version">v${VERSION}</p>
        </div>`);
      on('[data-a="start"]', () => onStart(1));
      on('[data-a="daily"]', onDaily);
      on('[data-a="chapters"]', onChapters);
      on('[data-a="wishes"]', onWishes);
      on('[data-a="wardrobe"]', onWardrobe);
      on('[data-a="cat"]', onCat);
      bindSwitches({ music: data.music, sfx: data.sfx }, onSwitch);
      const radios = [...root.querySelectorAll('[data-mode]')];
      const paintMode = (m) => {
        for (const r of radios) {
          const on = r.dataset.mode === m;
          r.setAttribute('aria-checked', on);
          r.tabIndex = on ? 0 : -1;
        }
        const rec = recordOf(m);
        const best = root.querySelector('[data-best]');
        // The line keeps its place when only the other side has a record, so nothing jumps.
        best.hidden = !recordOf('stube').bestDoor && !recordOf('strasse').bestDoor;
        best.style.visibility = rec.bestDoor ? '' : 'hidden';
        best.textContent = T.best(rec.bestDoor, rec.bestStars);
        const today = daily.best(m);
        root.querySelector('[data-today]').textContent = today ? T.daily.best(today.door, today.stars) : daily.days ? T.daily.none : T.daily.sub;
      };
      const choose = (m) => { onMode(m); paintMode(m); };
      on('[data-mode]', (r) => choose(r.dataset.mode));
      radios.forEach((r, i) => r.addEventListener('keydown', (e) => {
        if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
        e.preventDefault();
        const next = radios[(i + 1) % radios.length];        // two sides: every arrow goes to the other one
        next.focus();
        choose(next.dataset.mode);
      }));
      paintMode(mode);
      root.querySelector('[data-a="start"]').focus({ preventScroll: true });
    },

    chapters({ mode, reached, finished, onStart, onBack }) {
      const tiles = START_DOORS.map((door, i) => {
        const openTile = reached >= door;
        return `<button type="button" class="tile" data-door="${door}" ${openTile ? '' : 'disabled'}><b>${door}</b><span>${esc(openTile ? CHAPTERS[i].name : T.locked)}</span></button>`;
      }).join('');
      sheet('chapters', T.chapters, `${modeName(mode)}<div class="tiles">${tiles}</div>
        ${finished ? btn('endless', T.endless, 'primary') : ''}`, onBack);
      on('[data-door]', (b) => onStart(Number(b.dataset.door)));
      on('[data-a="endless"]', () => onStart(25));
    },

    wishes({ open: list, done, total, extra, onBack }) {
      sheet('wishes', T.wish.title, `<p><b>${esc(T.wish.done(done.length, total))}</b></p>
        ${list.length ? wishList(list, T.wish.open) : `<p>${esc(T.wish.all)}</p>`}
        ${done.length ? `<ul class="wishes done">${done.map((w) => `<li>${ICON.check}<span>${esc(w)}</span></li>`).join('')}</ul>` : ''}
        ${extra.map((l) => `<p class="small">${esc(l)}</p>`).join('')}`, onBack);
    },

    // items: { id, name, locked, how }; paint(holder, id, locked) draws the cat into it.
    wardrobe({ items, wear, paint, onWear, onBack }) {
      const count = items.filter((i) => !i.locked).length;
      const tile = (i) => `<button type="button" class="garment" data-wear="${i.id}" aria-pressed="${i.id === wear}" ${i.locked ? 'aria-disabled="true"' : ''}>
        <span class="pic"></span><b>${esc(i.name)}</b><small>${esc(i.locked ? `${T.wardrobe.locked}: ${i.how}` : '')}</small></button>`;
      sheet('wardrobe', T.wardrobe.title, `<p>${esc(T.wardrobe.count(count, items.length))}</p>
        <div class="garments">${[{ id: '', name: T.wardrobe.none, locked: false, how: '' }, ...items].map(tile).join('')}</div>`, onBack);
      const all = [...root.querySelectorAll('[data-wear]')];
      all.forEach((b) => paint(b.querySelector('.pic'), b.dataset.wear, b.getAttribute('aria-disabled') === 'true'));
      on('[data-wear]', (b) => {
        if (b.getAttribute('aria-disabled') === 'true') return;
        onWear(b.dataset.wear);
        for (const other of all) other.setAttribute('aria-pressed', other === b);
      });
    },

    // The panel keeps clear of the cat on every screen shape (see placePause).
    pause({ settings, cat, wishes, mods, onPoke, onResume, onRestart, onTitle, onSwitch }) {
      open('pause', `
        <button type="button" class="cat-spot" tabindex="-1" aria-hidden="true"></button>
        <div class="card" role="dialog" aria-label="${esc(T.pause)}">
          <h2>${esc(T.pause)}</h2><p>${esc(T.pauseSeek)}</p>
          ${btn('resume', T.resume, 'big primary')}
          <div class="row">${btn('restart', T.restart)}${btn('title', T.toTitle)}</div>
          <div class="row">${switches(settings)}</div>
          ${mods.length ? `<p class="mods-line"><b>${esc(T.fork.active)}:</b> ${mods.map(esc).join(', ')}</p>` : ''}
          ${wishes.length ? wishList(wishes, T.wish.title) : ''}</div>`);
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

    over({ door, stars, mode, line, record, ornaments, trophy, retry, gifts, wishes, daily, onShare, onAgain, onEasier, onTitle, onMouse }) {
      const gains = [
        ...ornaments.map((n) => `<span class="gain">${ICON.bauble}<b>${n}</b></span>`),
        trophy ? `<span class="gain">${ICON.star}<b>${esc(T.boss[trophy].card)}</b></span>` : '',
        giftChips(gifts),
      ].join('');
      open('dim over', `<div class="card" role="dialog" aria-label="${esc(T.over.title)}">
        <h2>${esc(T.over.title)}</h2>
        <p class="result">${esc(T.over.result(door, stars))}</p>
        ${modeName(mode)}
        ${daily ? `<p class="today-line"><b>${esc(daily.best)}</b><br>${esc(daily.days)}</p>` : ''}
        <p>${esc(line)}</p>
        ${record ? `<div class="record"><canvas width="128" height="80" aria-hidden="true"></canvas><p><b>${esc(T.over.record)}</b><br>${esc(T.over.mouse)}</p></div>` : ''}
        ${gains ? `<div class="gains">${gains}</div>` : ''}
        ${btn('again', retry, 'big primary wait')}
        ${daily ? btn('share', T.daily.share, 'wait') : ''}
        ${onEasier ? btn('easier', T.mode.asStube, 'small wait') : ''}
        ${btn('title', T.toTitle, 'wait')}
        ${wishes.length ? wishList(wishes, T.wish.title) : ''}</div>`);
      bindShare(onShare);
      const cv = root.querySelector('.record canvas');
      if (cv) onMouse(cv);
      const buttons = [...root.querySelectorAll('.btn')];
      // Nobody should hit these by accident.
      buttons.forEach((b) => { b.disabled = true; });
      later(() => { buttons.forEach((b) => { b.disabled = false; b.classList.remove('wait'); }); buttons[0].focus({ preventScroll: true }); }, 500);
      on('[data-a="again"]', onAgain);
      on('[data-a="easier"]', onEasier);
      on('[data-a="title"]', onTitle);
    },

    finale({ lives, mode, gifts, daily, onShare, onEndless, onBench }) {
      open('finale', `<div class="panel" aria-live="polite">
        <h2>${esc(T.gift.title)}</h2>
        ${modeName(mode)}
        <p class="line">${esc(T.gift.price)}</p>
        <p class="line">${esc(T.gift.box)}</p>
        <p class="line">${esc(T.gift.bonus(lives))}</p>
        ${gifts.length ? `<div class="gains">${giftChips(gifts)}</div>` : ''}
        <div class="row end">${btn('on', T.gift.on, 'primary')}${btn('bench', T.gift.done)}${daily ? btn('share', T.daily.share) : ''}</div></div>`);
      bindShare(onShare);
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
