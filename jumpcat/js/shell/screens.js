// HTML screens: story, title, pause, resume ticks, game over, Bescherung.
import { T } from '../shared/texts.js';
import { CHAPTERS, START_DOORS, VERSION } from '../shared/const.js';
import { ICON } from './icons.js';
import { esc } from './hud.js';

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

// one patch for all of them, so that a lucky run does not push the buttons off the screen
const giftText = (names) => (names.length > 2 ? T.wardrobe.several(names.length) : names.length ? T.wardrobe.unlocked(names.join(', ')) : '');
const giftChips = (names) => (names.length ? `<span class="gain">${ICON.jumper}<b>${esc(giftText(names))}</b></span>` : '');

export function createScreens(root) {
  let timers = [], cleanup = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; cleanup?.(); cleanup = null; };

  function open(kind, html) {
    clear();
    root.onkeydown = root.onpointerdown = root.onclick = null;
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
      settings[k] = onSwitch(k);        // setSetting repaints the switch
    });
  }

  // A sheet: its head with the title and the round close button stays put while the body scrolls.
  // A tap beside it and Escape close it too.
  function sheet(kind, title, body, onBack) {
    open(`dim sheet ${kind}`, `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header><h2>${esc(title)}</h2><button type="button" class="close" data-a="back" aria-label="${esc(T.menu.close)}">${ICON.close}</button></header>${body}</div>`);
    on('[data-a="back"]', onBack);
    root.querySelector('.close').focus({ preventScroll: true });
    root.onkeydown = (e) => { if (e.key === 'Escape') onBack(); };
    // Only a press that started on the backdrop: a scroll that ends beside the sheet does not close it.
    let pressed = false;
    root.onpointerdown = (e) => { pressed = e.target === root; };
    root.onclick = (e) => { if (pressed && e.target === root) onBack(); };
  }
  // Share button: the answer (copied, or the text itself) appears below it.
  const bindShare = (onShare) => on('[data-a="share"]', async (b) => {
    const said = await onShare();
    let p = root.querySelector('.shared');
    if (!p) { p = document.createElement('p'); p.className = 'shared'; p.setAttribute('role', 'status'); b.after(p); }
    p.textContent = said;
  });

  return {
    hide() { clear(); root.hidden = true; root.innerHTML = ''; root.className = 'screen'; root.onkeydown = root.onpointerdown = root.onclick = null; },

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

    // One gold button, one row below it, and the gear. Nothing else: the cat and the tree stay free.
    // main = { word, line, paw }; catArea(panelTop) says where the cat sits in the picture.
    title({ flags, main, nav, today, catArea, onStart, onDaily, onChapters, onPullis, onSettings, onCat }) {
      const notes = ['nikolaus', 'juli', 'herbst', 'nacht'].filter((k) => flags[k]).map((k) => T.egg[k]);
      if (flags.neujahr) notes.unshift(T.egg.neujahr);
      const small = (a, icon, text, mark = '') => `<button type="button" class="btn nav" data-a="${a}">${icon}<span>${esc(text)}</span>${mark}</button>`;
      const row = [
        nav.chapters ? small('chapters', ICON.chapters, T.chapters) : '',
        nav.more ? small('daily', ICON.today, T.daily.name, today ? `<i class="tick">${ICON.check}</i>` : '') : '',
        nav.more ? small('pullis', ICON.jumper, T.menu.pullis) : '',
      ].join('');
      open('title', `
        <h1 class="sr-only">${esc(T.title)}: ${esc(T.subtitle)}</h1>
        <button type="button" class="cat-hit" data-a="cat" tabindex="-1" aria-hidden="true"></button>
        <button type="button" class="gear" data-a="settings" aria-label="${esc(T.menu.settings)}">${ICON.gear}</button>
        ${notes.length ? `<div class="note">${notes.map(esc).join('<br>')}</div>` : ''}
        <div class="panel">
          <button type="button" class="btn primary main" data-a="start"><span class="word">${main.paw ? ICON.paw : ''}${esc(main.word)}</span>${main.line ? `<small>${esc(main.line)}</small>` : ''}</button>
          ${row ? `<div class="navrow">${row}</div>` : ''}
        </div>`);
      on('[data-a="start"]', onStart);
      on('[data-a="daily"]', onDaily);
      on('[data-a="chapters"]', onChapters);
      on('[data-a="pullis"]', onPullis);
      on('[data-a="settings"]', onSettings);
      on('[data-a="cat"]', onCat);
      root.querySelector('[data-a="start"]').focus({ preventScroll: true });
      // The invisible cat button is cut off at the panel, so it never lies over a control.
      const panel = root.querySelector('.panel'), cat = root.querySelector('.cat-hit');
      const place = () => {
        const p = panel.getBoundingClientRect(), a = catArea(p.top);
        const beside = p.left >= a.left + a.width / 2;           // short landscape: the panel is on the right
        const width = beside ? Math.min(a.width, p.left - a.left - 4) : a.width;
        const height = beside ? a.height : Math.min(a.height, p.top - 4 - a.top);
        Object.assign(cat.style, { left: `${Math.round(a.left)}px`, top: `${Math.round(a.top)}px`, width: `${Math.max(0, Math.floor(width))}px`, height: `${Math.max(0, Math.floor(height))}px` });
      };
      place();
      window.addEventListener('resize', place);
      cleanup = () => window.removeEventListener('resize', place);
    },

    // The gear: how hard, sound, version, legal pages (these speak of the own server, so not on github.io).
    settings({ mode, data, onMode, onSwitch, onBack }) {
      const modes = ['stube', 'strasse'].map((m) => `<button type="button" role="radio" class="mode" data-mode="${m}">
          <i aria-hidden="true">${ICON.paw}</i><span><b>${esc(T.mode[m].sub)}</b><small>${esc(T.mode[m].name)}</small></span></button>`).join('');
      sheet('settings', T.menu.settings, `<div class="modes" role="radiogroup" aria-label="${esc(T.mode.pick)}">${modes}</div>
        <div class="row">${switches(data)}</div><p class="version">v${VERSION}</p>
        ${/github\.io$/.test(location.hostname) ? '' : `<p class="legal"><a href="impressum.html">${esc(T.menu.imprint)}</a><a href="datenschutz.html">${esc(T.menu.privacy)}</a></p>`}`, onBack);
      bindSwitches({ music: data.music, sfx: data.sfx }, onSwitch);
      const radios = [...root.querySelectorAll('[data-mode]')];
      const paint = (m) => {
        for (const r of radios) {
          const on = r.dataset.mode === m;
          r.setAttribute('aria-checked', on);
          r.tabIndex = on ? 0 : -1;
        }
      };
      const choose = (m) => { onMode(m); paint(m); };
      on('[data-mode]', (r) => choose(r.dataset.mode));
      radios.forEach((r, i) => r.addEventListener('keydown', (e) => {
        if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
        e.preventDefault();
        const next = radios[(i + 1) % radios.length];        // two sides: every arrow goes to the other one
        next.focus();
        choose(next.dataset.mode);
      }));
      paint(mode);
    },

    // A result that came with a link: one card, one button to run the same course.
    dare({ door, stars, old, onGo, onBack }) {
      sheet('dare', T.dare.card(door, stars), `<p class="ask">${esc(T.dare.ask)}</p>${old ? `<p>${esc(T.dare.old)}</p>` : ''}
        ${btn('go', T.dare.go, 'big primary')}`, onBack);
      on('[data-a="go"]', onGo);
      root.querySelector('[data-a="go"]').focus({ preventScroll: true });
    },

    // One row per chapter, the endless part last.
    chapters({ mode, reached, finished, onStart, onBack }) {
      const row = (door, name, openRow) => `<button type="button" class="chap" data-door="${door}" ${openRow ? '' : 'disabled'}><b>${door}</b><span>${esc(openRow ? name : T.locked)}</span></button>`;
      sheet('chapters', T.chapters, `${mode === 'strasse' ? modeName(mode) : ''}<div class="chaps">${START_DOORS.map((door, i) => row(door, CHAPTERS[i].name, reached >= door)).join('')}${finished ? row(25, T.menu.endless, true) : ''}</div>`, onBack);
      on('[data-door]', (b) => onStart(Number(b.dataset.door)));
    },

    // Wishes and wardrobe in one. open: [{ garment, text, progress }], done: [{ id, name }], more: still to come.
    pullis({ open: list, done, more, wear, seen, paint, onWear, onBack }) {
      const wish = (w) => `<li class="wish"><span class="pic" data-pic="${w.garment}"></span><span><small>${esc(T.menu.knit)}</small><b>${esc(T.wardrobe.item[w.garment])}</b><span>${esc(w.text)}${w.progress ? ` <em>${w.progress}</em>` : ''}</span></span></li>`;
      const tile = (i) => `<button type="button" class="garment" data-wear="${i.id}" aria-pressed="${i.id === wear}"><span class="pic" data-pic="${i.id}"></span><b>${esc(i.name)}</b></button>`;
      sheet('pullis', T.menu.pullis, `${list.length ? `<ul class="knitting">${list.map(wish).join('')}</ul>` : `<p>${esc(T.wish.all)}</p>`}
        <h3>${esc(T.menu.knitted)}</h3>
        <div class="garments">${[{ id: '', name: T.wardrobe.none }, ...done].map(tile).join('')}</div>
        ${more > 0 ? `<p>${esc(T.menu.more(more))}</p>` : ''}
        ${seen ? `<p class="small">${esc(seen)}</p>` : ''}`, onBack);
      root.querySelectorAll('[data-pic]').forEach((h) => paint(h, h.dataset.pic, false));
      const all = [...root.querySelectorAll('[data-wear]')];
      on('[data-wear]', (b) => {
        onWear(b.dataset.wear);
        for (const other of all) other.setAttribute('aria-pressed', other === b);
      });
    },

    // The panel keeps clear of the cat on every screen shape (see placePause).
    // ask: restart and menu want a second tap, the run would be gone.
    pause({ sound, cat, mods, ask, onPoke, onResume, onRestart, onTitle, onSound }) {
      open('pause', `
        <button type="button" class="cat-spot" tabindex="-1" aria-hidden="true"></button>
        <div class="card" role="dialog" aria-label="${esc(T.pause)}">
          <h2>${esc(T.pause)}</h2><p>${esc(T.pauseSeek)}</p>
          ${btn('resume', T.resume, 'big primary')}
          <div class="row">${btn('restart', T.restart)}${btn('title', T.toTitle)}<button type="button" class="btn switch sound" data-a="sound" aria-pressed="${sound}" aria-label="${esc(T.aria.sfx)}">${sound ? ICON.sound : ICON.mute}</button></div>
          ${mods.length ? `<p class="mods-line"><b>${esc(T.fork.active)}:</b> ${mods.map(esc).join(', ')}</p>` : ''}</div>`);
      const card = root.querySelector('.card'), spot = root.querySelector('.cat-spot');
      const place = () => placePause(card, spot, cat());
      place();
      window.addEventListener('resize', place);
      cleanup = () => window.removeEventListener('resize', place);
      // A first tap asks on the button itself, a second one within two seconds does it.
      const sure = (sel, act) => on(sel, (b) => {
        if (!ask || b.dataset.sure) return act();
        const label = b.textContent;
        b.dataset.sure = '1';
        b.textContent = T.menu.sure;
        later(() => { delete b.dataset.sure; b.textContent = label; }, 2000);
      });
      on('.cat-spot', onPoke);
      on('[data-a="resume"]', onResume);
      sure('[data-a="restart"]', onRestart);
      sure('[data-a="title"]', onTitle);
      on('[data-a="sound"]', (b) => {
        const v = onSound();
        b.setAttribute('aria-pressed', v);
        b.innerHTML = v ? ICON.sound : ICON.mute;
      });
      root.querySelector('[data-a="resume"]').focus({ preventScroll: true });
    },

    // Three short ticks before the game runs again.
    ticks(onTick, onDone) {
      open('ticks', '<div class="card tick-card"><i></i><i></i><i></i></div>');
      const dots = [...root.querySelectorAll('i')];
      dots.forEach((d, i) => later(() => { d.classList.add('on'); onTick(); }, i * 400));
      later(onDone, 1200);
    },

    // Big result, one joke, one big button. compare = the verdict of a dare, wish = the closest one.
    over({ door, stars, mode, line, compare, record, bestToday, trophy, gifts, wish, retry, retryLine, onShare, onAgain, onEasier, onTitle, onMouse }) {
      const gains = [
        record ? `<span class="gain record"><canvas width="128" height="80" aria-hidden="true"></canvas><b>${esc(T.over.record)}</b></span>` : '',
        trophy ? `<span class="gain">${ICON.star}<b>${esc(T.boss[trophy].card)}</b></span>` : '',
        giftChips(gifts),
      ].join('');
      // Never a scrolling page, however long the run was: one remark (the verdict of a dare before the
      // best of today before a joke), and the next wish only if nothing was just finished.
      const remark = compare ? `<b>${esc(compare)}</b>` : esc(bestToday || line);
      open('dim over', `<div class="card" role="dialog" aria-label="${esc(T.over.title)}">
        <div class="tell">
          <h2>${esc(T.over.title)}</h2>
          <p class="result">${esc(T.over.result(door, stars))}</p>
          ${mode === 'strasse' ? modeName(mode) : ''}
          <p>${remark}</p>
          ${gains ? `<div class="gains">${gains}</div>` : ''}
          ${wish && !gifts.length ? `<p class="next">${ICON.jumper}<span>${esc(wish.text)}${wish.progress ? ` <b>${wish.progress}</b>` : ''}</span></p>` : ''}
        </div>
        <div class="act">
          <button type="button" class="btn big primary wait" data-a="again">${esc(retry)}${retryLine ? `<small>${esc(retryLine)}</small>` : ''}</button>
          ${onEasier ? btn('easier', T.mode.asStube, 'small wait') : ''}
          <div class="row">${btn('share', T.dare.share, 'small wait')}${btn('title', T.toTitle, 'small wait')}</div>
        </div></div>`);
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

    finale({ lives, mode, compare, gifts, onShare, onEndless, onHard, onBench }) {
      open('finale', `<div class="panel" aria-live="polite">
        <h2>${esc(T.gift.title)}</h2>
        ${mode === 'strasse' ? modeName(mode) : ''}
        <p class="line">${esc(T.gift.price)}</p>
        <p class="line">${esc(T.gift.box)}</p>
        <p class="line">${esc(T.gift.bonus(lives))}</p>
        ${compare ? `<p><b>${esc(compare)}</b></p>` : ''}
        ${gifts.length ? `<div class="gains">${giftChips(gifts)}</div>` : ''}
        <div class="row end">${btn('on', T.gift.on, 'primary')}${onHard ? btn('hard', T.menu.hard) : ''}${btn('share', T.dare.share)}${btn('bench', T.gift.done)}</div></div>`);
      bindShare(onShare);
      const lines = [...root.querySelectorAll('.line')];
      lines.forEach((l, i) => later(() => l.classList.add('on'), 1500 + i * 2200));
      const end = root.querySelector('.end');
      const buttons = [...end.querySelectorAll('button')];
      buttons.forEach((b) => { b.disabled = true; });
      later(() => { end.classList.add('on'); buttons.forEach((b) => { b.disabled = false; }); buttons[0].focus({ preventScroll: true }); }, 9000);
      on('[data-a="on"]', onEndless);
      on('[data-a="hard"]', onHard);
      on('[data-a="bench"]', onBench);
    },
    // M and the speaker button change the sound while a switch is on screen.
    setSwitch(k, v) {
      const b = root.querySelector(`[data-s="${k}"]`);
      if (!b) return;
      b.setAttribute('aria-pressed', v);
      b.querySelector('span').textContent = v ? T.on : T.off;
    },
  };
}
