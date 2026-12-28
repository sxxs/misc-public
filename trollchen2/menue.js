// Kein Pony - title screen and everything one tap behind it: map, wardrobe, workshop, players, settings.
// All of it lives in #map while G.mode is 'map'. main.js keeps the game state (toMenu, back) and lends the rest through TGame.
(function () {
'use strict';
const { LEVELS, WORLDS } = TLevels, R = TRender, F = STIFT, A = TAudio, $ = id => document.getElementById(id);
let T, G, save, seite = '', welt = 0, art = null;            // T: window.TGame, only complete after main.js
const ICON = { zurueck: 'M15 5l-7 7 7 7', regler: 'M5 7h14M5 12h14M5 17h14M9 4v6M15 9v6M8 14v6' };
const el = (t, c, x) => T.el(t, c, x), land = () => innerWidth > innerHeight * 1.15;
const tap = f => () => { A.init(); A.ui(); f(); };
const btn = (t, f, c = '') => { const b = el('button', 'btn ' + c, t); b.onclick = tap(f); return b; };
const ico = (k, name, f) => { const b = el('button', 'ink'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`; b.setAttribute('aria-label', name); b.onclick = tap(f); return b; };
const row = (...b) => { const r = el('div', 'row'); r.append(...b); return r; };
const leinwand = (w, h) => { const c = el('canvas'), z = Math.min(2, window.devicePixelRatio || 1), g = c.getContext('2d'); c.width = w * z; c.height = h * z; c.style.width = w + 'px'; c.style.height = h + 'px'; g.scale(z, z); c.setAttribute('aria-hidden', 'true'); return [c, g]; };
// the baked backdrop of a world, cropped to fill the space
const cover = (g, w, vw, vh) => { const b = R.hinten(w), k = Math.max(vw / b.width, vh / b.height), sw = vw / k, sh = vh / k; g.drawImage(b, (b.width - sw) / 2, (b.height - sh) * .45, sw, sh, 0, 0, vw, vh); };

function auf(name, klasse) {
  T = window.TGame; G = T.G; save = T.save; T.toMenu(); seite = name; art = null; const m = $('map'); m.className = 'screen ' + klasse; m.textContent = ''; spaet = false; m.scrollTop = 0; return m;
}
function kopf(m, t, rechts) { const h = el('header', 'kopf'), z = ico('zurueck', 'Zurück', titel), u = el('h1', '', t); h.append(z, u); if (rechts) h.append(rechts); m.append(h); m.focus({ preventScroll: true }); return h; }
const kasten = (m, h, p) => { const s = el('section', 'act'); s.append(el('h2', '', h)); if (p) s.append(el('p', '', p)); m.append(s); return s; };
// redraws the open page without losing the place or the focused button
function nochmal() { const m = $('map'), y = m.scrollTop, i = [...m.querySelectorAll('button')].indexOf(document.activeElement); ({ titel, karte: () => karte(welt), schrank, spieler, werkstatt })[seite](); m.scrollTop = y; if (i >= 0) m.querySelectorAll('button')[i]?.focus({ preventScroll: true }); }

// ---- title: one picture, one button, everything else one tap away ----
const mehr = () => T.doneCount() >= 3 || save.own.length || save.tower || save.horst || save.post.length || Object.keys(save.day).length;
function weiter() {
  const n = T.naechstes(), day = save.day[String(TTower.daySeed(new Date()))];
  if (T.laeuft()) return ['Weiter', (G.kind === 'story' ? (G.idx + 1) + '. ' + G.level.name : { day: 'Turm von heute', tower: 'Turm', duell: 'Horsts Kekse' }[G.kind] || G.level.name) + ', läuft noch', T.back];
  if (n) return [T.doneCount() ? 'Weiter' : 'Anfangen', (n.id + 1) + '. ' + n.name, () => T.start('story', n.id, n, { quiet: 1 })];
  return ['Turm von heute', day ? 'Heute: ' + T.fmt(day.t) : 'Jeden Tag ein anderer.', T.dayStart];
}
function titel() {
  const m = auf('titel', 'titel' + (innerHeight < 640 && !land() ? ' klein' : '') + (land() ? ' quer' : '')), bild = el('div', 'bild'), un = el('div', 'unten'), voll = mehr(), [t, u, f] = weiter();
  const h = btn('', f, 'go haupt'); h.append(el('span', '', t), el('small', '', u)); un.append(h);
  const k = btn('', () => karte(), 'breit'); k.append(el('span', '', 'Karte'), el('small', '', T.doneCount() + ' von ' + LEVELS.length)); un.append(k);
  if (voll) { const d = el('div', 'drei'); for (const [a, n, g] of [['turm', 'Trollturm', turm], ['horst', 'Horsts Kekse', kekse], ['bau', 'Selber bauen', werkstatt]]) { const b = el('button', 'ink'); b.append(zeichen(a), el('b', '', n)); b.onclick = tap(g); d.append(b); } un.append(d); }
  m.append(bild, un); malen(bild, voll);
  const o = el('div', 'oben'); o.append(btn(T.me(), spieler), ico('regler', 'Einstellungen', technik)); bild.append(o); m.focus({ preventScroll: true });
}
function malen(bild, voll) {
  const w = bild.clientWidth, h = bild.clientHeight, quer = land(), kl = innerHeight < 640 && !quer, flach = quer && innerHeight < 560, n = T.naechstes(), wi = T.laeuft() ? G.world : n ? n.world : 6, hat = T.hatNow(), [c, g] = leinwand(w, h);
  const boden = h - (quer ? 46 : kl ? voll ? 66 : 46 : voll ? 80 : 54), z = Math.min(quer && flach ? 4.2 : 6, (h - (quer ? 156 : kl ? voll ? 192 : 160 : voll ? 218 : 190)) / (hat === 'pony' ? 42 : hat ? 31 : 27)), lw = Math.min(w - (quer ? 24 : 20), 430), xt = w * (hat === 'pony' ? .25 : .31), xd = Math.min(w * .77, w - z * 15);
  cover(g, wi, w, h); F.world(wi); F.on(g, 1, 3, q => { const p = [[-9, boden], [w * .3, boden - 3], [w * .7, boden + 2], [w + 9, boden - 1], [w + 9, h + 9], [-9, h + 9]]; F.fill(p, q.K); F.line(p.slice(0, 4), 4, false, q.edge); });
  const gl = g.createRadialGradient(xd, boden - 50, 5, xd, boden - 50, z * 22); gl.addColorStop(0, '#c9ff3f77'); gl.addColorStop(1, '#c9ff3f00'); g.fillStyle = gl; g.fillRect(0, 0, w, h); bild.append(c);
  // the door is a button. It has seen this game before.
  const tw = z * 30, th = z * 38, [dc, dg] = leinwand(tw, th), d = el('button', 'tuer'); d.setAttribute('aria-label', 'Grüne Tür'); d.style.cssText = `left:${xd - tw / 2}px;top:${boden - th + z * 3}px;width:${tw}px;height:${th}px`; dg.translate(tw / 2, th - z * 3); dg.scale(z * .95, z * .95); F.on(dg, 1, 8, q => F.tuer(q.door || '#c9ff3f', {})); d.append(dc); let weg = 0;
  d.onclick = () => { A.init(); if (++weg > 3) { A.ui(); return weiter()[2](); } A.hop(); d.className = 'tuer w' + weg; }; bild.append(d);
  const [lc, lg] = leinwand(w, Math.min(h, 250)), y = quer ? flach ? 116 : 134 : kl ? 104 : 142; lc.className = 'logo'; lg.translate((w - lw) / 2, y - 92 * lw / 360); lg.scale(lw / 360, lw / 360); R.drawTitle(lg, 0);
  const fw = z * 48, fh = z * 50, [fc, fg] = leinwand(fw, fh); fc.className = 'figur'; fc.style.left = xt - z * 18 + 'px'; fc.style.top = boden + 2 - fh + z * 2 + 'px'; bild.append(fc, lc); art = { g: fg, z, w: fw, h: fh, hat, wi, t: 0, k: '' }; blick(0);
  if (voll) { const b = el('button', 'um'); b.style.cssText = `left:${xt - z * 16}px;width:${z * 32}px;top:${boden - z * 30}px;height:${z * 30 + (quer || kl ? 30 : 36)}px`; b.append(el('span', '', 'Umziehen')); b.onclick = tap(schrank); bild.append(b); }
}
// Trollchen looks around and blinks
function blick(dt) {
  if (!art || seite !== 'titel') return; const a = art; a.t += dt; const lid = !R.still && Math.sin(a.t * .9) > .97 ? 1 : 0, lx = R.still ? .8 : Math.round(Math.sin(a.t * .7) * 6) / 6, k = lid + ',' + lx; if (k === a.k) return; a.k = k;
  const g = a.g; g.save(); g.clearRect(0, 0, a.w, a.h); g.translate(a.z * 18, a.h - a.z * 2); g.scale(a.z, a.z); F.world(a.wi); F.on(g, 1, 4242, () => F.as(T.figNow(), () => { F.troll({ hat: a.hat, lid }); if (!lid) F.pupils(lx, .1); })); g.restore();
}
function zeichen(k) {
  const w = 84, h = 58, [c, g] = leinwand(w, h); F.on(g, 1, 7, q => {
    const K = q.K; if (k === 'turm') for (let i = 0; i < 4; i++) { const p = F.rect(w / 2 - 19 + (i % 2 ? 4 : -3), h - 13 - i * 13, 38, 10); F.fill(p, ['#7a4fd0', '#22b8a6', '#8f7bff', '#ff86b4'][i]); F.brush(p, 2.2, true, K); }
    if (k === 'bau') { const b = F.rect(w / 2 - 25, h - 17, 50, 13); F.fill(b, '#7a4fd0'); F.brush(b, 2.4, true, K); for (const x of [-22, -9]) { const p = [[w / 2 + x, h - 18], [w / 2 + x + 6, h - 34], [w / 2 + x + 12, h - 18]]; F.fill(p, '#f4fff9'); F.brush(p, 2, true, K); } g.setLineDash([4, 4]); g.strokeStyle = K; g.lineWidth = 2.4; g.strokeRect(w / 2 + 5, h - 39, 20, 20); g.setLineDash([]); F.line([[w / 2 + 15, h - 35], [w / 2 + 15, h - 23]], 2.6, false, K); F.line([[w / 2 + 9, h - 29], [w / 2 + 21, h - 29]], 2.6, false, K); }
    if (k === 'horst') { g.save(); g.translate(w / 2 - 11, h - 3); g.scale(h / 38, h / 38); F.as(3, () => { F.wache({}, 0, 0); F.pupils(.8, .2, 3); }); g.restore(); g.save(); g.translate(w / 2 + 22, h - 15); g.scale(1.25, 1.25); F.keks(); g.restore(); }
  }); return c;
}

// ---- a card on top of a menu page (the game's own cards would end the interrupted run) ----
function blatt(t, x, knoepfe, dazu) {
  zu(); const s = el('div', 'sheet blatt'), p = el('div', 'paper'), r = el('div', 'row'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', t); p.tabIndex = -1; p.append(el('h2', '', t), el('p', '', x)); if (dazu) p.append(dazu); p.append(r);
  for (const [n, f, go] of knoepfe) r.append(btn(n, () => { if (f !== 0) zu(); if (f) f(); }, go ? 'go big' : '')); s.append(p); s.onclick = e => { if (e.target === s) zu(); }; $('map').append(s); p.focus({ preventScroll: true }); return s;
}
let spaet = false;              // turned while a card was open: redraw afterwards
function zu() { const b = document.querySelector('#map .blatt'); if (!b) return false; b.remove(); if (spaet) { spaet = false; nochmal(); } return true; }
function turm() { const day = save.day[String(TTower.daySeed(new Date()))]; blatt('Trollturm', 'Drei Etagen, jeden Tag anders, für alle gleich. Oder endlos mit fünf Herzen.', [[day ? 'Turm von heute: ' + T.fmt(day.t) : 'Turm von heute', T.dayStart, 1], [save.tower ? 'Endlos (Rekord: ' + save.tower + ')' : 'Endlos', T.towerStart], ['Zurück']]); }
function kekse() { blatt('Horsts Kekse', 'Fünf Kekse, eine Tür. Horst stellt die Fallen: der echte, oder jemand, der neben dir sitzt.', [['Gegen Horst' + (save.horst ? ' (Rekord: ' + save.horst + ')' : ''), () => T.duell(0), 1], ['Zu zweit', () => T.duell(1)], ['Zurück']]); }
function technik() {
  const u = el('div', 'cset'); u.append(T.schalter()); const v = el('p', 'klein', 'Version ' + T.VERSION + ' · '), seite = (t, u) => { const l = el('a', '', t); l.href = u; if (!TApp.nativ) { l.target = '_blank'; l.rel = 'noopener'; } return l; }; v.append(seite('Impressum', 'impressum.html'), ' · ', seite('Datenschutz', 'datenschutz.html'));      // two taps from the title
  blatt('Technik', 'Ton und Wackeln.', [['Fehler melden', () => T.openReport()], ['Wer war das?', wer], ['Zurück']], u).querySelector('.paper').append(v);
}
function wer() {
  blatt('Wer war das?', 'Idee und Spielleitung: Dominik Herrmann. Gebaut von Claude, einer KI von Anthropic. Schuld ist Horst.\n\nSchriften: Londrina Solid von Marcelo Magalhães, Patrick Hand SC von Patrick Wagesreiter. Beide SIL Open Font License.\nDie Stimme ist künstlich (ElevenLabs). Die Schadenfreude ist echt.\nMusik und Geräusche rechnet dein Gerät selbst aus.', [['Zurück', technik]], (() => { const p = el('p', 'klein', 'Datenschutz: Dein Spielstand liegt nur auf diesem Gerät. Keine Konten, keine Werbung, keine Statistik. Mehr dazu steht unter Technik.'); return p; })());
}

// ---- map: one world per page ----
const HOCH = [[17, 13], [50, 9], [83, 17], [70, 36], [38, 39], [17, 63], [50, 63], [82, 78]], BREIT = [[12, 30], [37, 19], [62, 31], [87, 20], [87, 63], [62, 73], [37, 61], [12, 72]];
function karte(w) {
  T = window.TGame; G = T.G; save = T.save; const n = T.naechstes(), cur = T.laeuft() && G.kind === 'story' || G.kind === 'story' && G.mode === 'card' ? G.idx : n ? n.id : save.last || 0; const von = G.mode !== 'map' || seite !== 'karte';
  const m = auf('karte', 'seite' + (land() ? ' weit' : '')), quer = land(), flach = quer && innerHeight < 560, zahl = T.doneCount(), med = Object.values(save.done).reduce((a, d) => a + (d.m & 1) + (d.m >> 1 & 1) + (d.m >> 2 & 1), 0); if (w == null) w = von ? LEVELS[cur].world : welt; welt = w;
  const st = el('span'); st.append(zahl + ' von ' + LEVELS.length, el('br'), med + (med === 1 ? ' Medaille' : ' Medaillen'));
  const reihe = el('nav', 'welten'); reihe.setAttribute('aria-label', 'Welten'); WORLDS.forEach((x, i) => { const L = LEVELS.filter(l => l.world === i), ok = L.every(l => save.done[l.id]), op = L.some(l => T.open(l.id) || save.done[l.id]), b = el('button', ok ? 'ok' : op ? 'cu' : 'zu', ok || op ? i + 1 : '?'); b.setAttribute('aria-pressed', i === w); b.setAttribute('aria-label', 'Welt ' + (i + 1) + ', ' + x.name + (ok ? ', geschafft' : op ? '' : ', noch zu')); b.onclick = tap(() => { karte(i); $('map').querySelectorAll('.welten button')[i].focus({ preventScroll: true }); }); reihe.append(b); });
  const h = kopf(m, 'Karte', flach ? null : st); if (flach) h.append(reihe); else m.append(reihe);
  const L = LEVELS.filter(l => l.world === w), any = L.some(l => T.open(l.id) || save.done[l.id]), fehlt = w * 8 - 2 - zahl - LEVELS.filter(l => save.skip[l.id] && !save.done[l.id]).length;
  const na = el('div', 'wn'); na.append(el('h2', '', WORLDS[w].name), el('span', '', any ? WORLDS[w].sub : fehlt === 1 ? 'Noch zu. Ein Level fehlt dir.' : 'Noch zu. Es fehlen ' + fehlt + ' Level.')); m.append(na);
  const tief = L.filter(l => l.unten && save.down[l.id]), pw = Math.min(quer ? 760 : 560, innerWidth - 20) - 8, frei = innerHeight - (flach ? 112 : 176) - tief.length * 54, ph = Math.round(quer ? Math.max(236, Math.min(460, frei)) : Math.max(300, Math.min(frei, pw * 1.42)));
  const P = quer ? BREIT : HOCH, pan = el('div', 'pan' + (any ? '' : ' zu')), [c, g] = leinwand(pw, ph), pt = P.map(q => [q[0] / 100 * pw, q[1] / 100 * ph]); pan.style.width = pw + 'px'; pan.style.height = ph + 'px'; cover(g, w, pw, ph); F.world(w); F.on(g, 1, 60 + w, t => {
    const way = F.smooth(quer ? [[-30, pt[0][1] + 8], ...pt.slice(0, 4), [pw + 4, ph * .43], ...pt.slice(4), [-30, pt[7][1]]] : [[-30, pt[0][1] + 8], ...pt, [pw + 40, pt[7][1] + 8]], 7).slice(6, -8); g.globalAlpha = .92; F.brush(way, 26, false, t.K); g.globalAlpha = 1; const k = L.filter(l => save.done[l.id]).length; F.brush(way, 3, false, '#56608e'); if (k) F.brush(way.slice(0, Math.max(3, Math.round(way.length * k / 8))), 6, false, t.hint);
    for (const l of tief) { const [x, y] = pt[l.id % 8]; for (let i = 0; i < 26; i++) { const a = x + F.rr(-15, 15); F.line([[a, y + 26], [a + F.rr(-3, 3), y + 30 + F.rr(6, 26)]], F.rr(.8, 2.2), false, ['#2fd6ff', '#22e0b0', '#d08bff', '#8dff6a'][i % 4]); } } }); pan.append(c);
  L.forEach((l, k) => {
    const d = save.done[l.id], ok = T.open(l.id) || d, b = el('button', 'lv' + (ok ? d ? ' ok' : ' neu' : ' lock') + (l.id === cur ? ' cur' : '')), e = el('em'), nm = el('small', '', ok ? l.name : ''), da = l.dare && d && T.dareZeit(l.id); b.style.left = P[k][0] + '%'; b.style.top = P[k][1] + '%'; b.append(el('b', '', ok ? l.id + 1 : '?'), e); if (ok) for (let q = 0; q < 3; q++) e.append(el('u', d && d.m >> q & 1 ? 'g' : ''));
    nm.style.left = Math.max(12, Math.min(88, P[k][0])) + '%'; nm.style.top = `calc(${P[k][1]}% + 27px)`; nm.setAttribute('aria-hidden', 'true');
    b.setAttribute('aria-label', !ok ? 'Level ' + (l.id + 1) + ', noch zu' : (l.id + 1) + '. ' + l.name + (d ? ', geschafft, ' + (d.m & 2 ? 'Keks geholt, ' : 'Keks fehlt, ') + (d.m & 4 ? 'schnell genug' : 'noch zu langsam') : '') + (da ? save.dare[l.id] ? ', Mutprobe bestanden' : ', Mutprobe offen' : '')); if (!ok) { b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1; }
    if (da) b.append(el('i', 'dm' + (save.dare[l.id] ? ' got' : ''), save.dare[l.id] ? '★' : '!'));
    b.onclick = () => { A.init(); if (!ok) return void T.say('Erst die davor.', 1); A.ui(); T.start('story', l.id, l); }; pan.append(b, nm);
    if (l.id === cur) { const f = el('canvas', 'ich'); f.style.left = P[k][0] + '%'; f.style.top = P[k][1] + '%'; R.face(f, 60, 66, { z: 1.35, fig: T.figNow(), hat: T.hatNow() }); f.style.width = '60px'; f.style.height = '66px'; pan.append(f); }
  }); m.append(pan);
  for (const l of tief) { const up = T.upper(l.id), u = el('button', 'tief'); u.append(el('b', '', T.UNTEN[l.id].name), el('span', '', up && save.sock[l.id] ? 'Sockenpaar komplett' : save.sock[l.id] ? 'Eine Socke fehlt. Oben.' : up ? 'Eine Socke fehlt. Unten.' : 'Zwei Socken fehlen.')); u.setAttribute('aria-label', 'Unterwelt von ' + l.name); u.onclick = tap(() => T.start('story', l.id, l, { under: 1, quiet: 1 })); m.append(u); }
  let x0 = null; pan.ontouchstart = e => { x0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }; pan.ontouchend = e => { if (!x0) return; const q = e.changedTouches[0], dx = q.clientX - x0[0], dy = q.clientY - x0[1]; x0 = null; const z = welt - Math.sign(dx); if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && WORLDS[z]) { e.preventDefault(); A.paper(); karte(z); } };
}

// ---- wardrobe ----
function schrank() {
  const m = auf('schrank', 'seite'); kopf(m, 'Schrank'); const { FIGS, HATS } = T;
  const wh = kasten(m, 'Figur', 'Manche kommen erst, wenn etwas passiert ist.'), fr = el('div', 'figs'); FIGS.forEach(q => { const ok = T.figOk(q), b = el('button', 'ink' + (ok ? '' : ' nein')), c = el('canvas'); b.disabled = !ok; b.setAttribute('aria-pressed', T.figNow() === q.f); R.face(c, 80, 84, { z: 2.1, fig: q.f, hat: ok ? T.hatNow() : '' }); b.append(c, el('b', '', ok ? q.n : '???')); if (!ok) b.append(el('small', '', q.how)); b.onclick = () => { A.init(); save.fig = q.f; T.store(); T.hop(); nochmal(); }; fr.append(b); }); wh.append(fr);
  const h = kasten(m, 'Hüte', 'Gibt es für fertige Welten und Mutproben. Der Rest liegt irgendwann im Weg.'), hr = el('div', 'hats'); HATS.forEach(q => { const ok = T.hatOk(q); if (q[2] === -2 && !T.XMAS || q[2] === -4 && !ok) return; const b = el('button', 'ink'), c = el('canvas'); b.disabled = !ok; b.setAttribute('aria-pressed', T.hatNow() === q[0]); b.setAttribute('aria-label', q[1] || 'Hut aus Welt ' + (q[2] + 1)); R.face(c, 60, 70, { z: 1.45, fig: T.figNow(), hat: q[0] }); b.append(c); b.onclick = tap(() => { save.hat = q[0]; T.store(); nochmal(); }); hr.append(b); }); h.append(hr);
  const ex = row(); for (const [k, off, names] of [['hop', 'normal', { hupe: 'Hupe', pups: 'Pups', quak: 'Quak' }], ['spur', 'keine', { klecks: 'Farbe', staub: 'Staub', glut: 'Glut' }]]) { const have = Object.keys(names).filter(n => save.find.includes(k + ':' + n)); if (!have.length) continue; const all = [''].concat(have), t = () => (k === 'hop' ? 'Sprung: ' : 'Spur: ') + (names[save[k]] || off), b = btn(t(), () => { save[k] = all[(all.indexOf(save[k]) + 1) % all.length]; T.store(); if (k === 'hop') T.hop(); b.textContent = t(); }); ex.append(b); } if (ex.children.length) h.append(ex);
}

// ---- workshop: own stages, stages that came by link, stages of the others on this device ----
function werkstatt() {
  const m = auf('werkstatt', 'seite'); kopf(m, 'Selber bauen'); const o = kasten(m, 'Deine Level', 'Selber Fallen bauen und verschicken. Ich prüfe auf Wunsch, ob man das schaffen kann.'), zeile = (s, name, ...b) => { const q = el('div', 'own'); q.append(el('b', '', name), ...b); s.append(q); }, spiel = l => { G.fromEd = false; T.start('custom', 0, l); };
  o.append(row(btn('Neues Level bauen', () => TEditor.open(null, true), 'go'))); if (!save.own.length) o.append(el('p', 'leer', 'Noch nichts gebaut. Horst ist erleichtert.'));
  save.own.forEach((l, i) => { zeile(o, l.name, btn('Spielen', () => spiel(l)), btn('Bauen', () => TEditor.openOwn(i)), btn('Löschen', async () => { if (await T.ask('„' + l.name + '“ wirklich löschen?', null, 'Löschen')) { save.own.splice(i, 1); T.store(); nochmal(); } })); T.beute(o, l); });
  if (save.post.length) { const p = kasten(m, 'Post', 'Kam per Link. Vertrau niemandem.'); save.post.forEach((l, i) => zeile(p, l.name, btn('Spielen', () => spiel(l)), btn('Wegwerfen', () => { save.post.splice(i, 1); T.store(); nochmal(); }))); }
  const von = []; T.leute.list.forEach((p, i) => { if (i === T.leute.cur) return; const q = T.read(p.k); for (const l of (q && Array.isArray(q.own) ? q.own : []).slice(0, 12)) von.push([l, i]); });
  if (von.length) { const s = kasten(m, 'Von den anderen'); for (const [l, i] of von) zeile(s, l.name + ' (von ' + T.nameOf(i) + ')', btn('Reinfallen', () => spiel(l))); }
}

// ---- players ----
function spieler() {
  const m = auf('spieler', 'seite'); kopf(m, 'Spieler'); const L = T.leute, w = kasten(m, 'Wer bist du?', 'Jeder hat einen eigenen Spielstand. Er liegt nur auf diesem Gerät.'), r = row();
  L.list.forEach((p, i) => { const b = btn(T.nameOf(i), () => { if (i !== L.cur) T.wechsel(i); }); b.setAttribute('aria-pressed', i === L.cur); r.append(b); }); if (L.list.length < 8) r.append(btn('+ Neuer Spieler', T.neuer)); w.append(r);
  const a = kasten(m, 'Unfallakte', (save.deaths === 1 ? '1 Sturz.' : save.deaths.toLocaleString('de-DE') + ' Stürze.') + ' Horst führt Buch.'), n = T.dares(), so = T.pairs(); a.append(row(btn('Aufschlagen', T.akte))); if (n || so) a.append(el('p', 'leer', [n ? n + ' von ' + T.DARES.length + ' Mutproben' : '', so ? so + ' von ' + T.DEEP.length + ' Sockenpaaren' : ''].filter(Boolean).join(' · ')));
  const s = kasten(m, 'Spielstand', TApp.nativ ? 'Geräte gehen verloren. Eine Datei bleibt.' : 'Der Browser räumt manchmal auf. Eine Datei nicht.'); s.append(row(btn('Sichern', T.sichern), btn('Laden', () => $('stand').click()), btn('Umbenennen', T.umbenennen))); if (L.list.length > 1) s.append(row(btn('„' + T.me() + '“ löschen', T.weg)));
  dispatchEvent(new CustomEvent('spielerseite', { detail: { kasten: (h, p) => kasten(m, h, p), row, btn } }));    // the app adds a section here
}

// Esc and the back button of the phone. False: there is nothing left to go back to.
function zurueck() { if (zu()) return true; if (seite === 'titel') return false; titel(); return true; }
let dreh = 0; addEventListener('resize', () => { clearTimeout(dreh); dreh = setTimeout(() => { if (!T || G.mode !== 'map') return; if (document.querySelector('#map .blatt')) spaet = true; else nochmal(); }, 150); });
window.TMenue = { titel, karte, schrank, werkstatt, spieler, zurueck, blick, get seite() { return seite; } };
})();
