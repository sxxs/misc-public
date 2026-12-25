// Review page. Needs only js/shared and js/art.
//   ?chapter=&weather=&boss=&door=   one full frame (add &t=seconds to freeze, &cat=, &stats=1)
//   ?scene=title|finale              one scene
//   ?scene=schubs&chapter=           the push off the edge, on a loop
//   ?sheet=cats|platforms|things|bosses|frames|contrast   one contact sheet
import { CHAPTERS, chapterOf, BOSS_DOORS, VIEW } from '../shared/const.js';
import { computeView, makeCam } from '../shared/view.js';
import { makeFixture, makeCat, plat, ent } from '../shared/fixture.js';
import { createRenderer } from './renderer.js';
import { createKnit } from './knit.js';
import { drawMouse } from './scenes.js';
import { drawPlatform } from './platforms.js';
import { chapterYarn, box, Y, CH } from './yarn.js';
import { drawCat, drawWear, WEAR_IDS } from './cat.js';
import { drawThing } from './things.js';
import { drawBoss } from './bosses.js';
import { text } from './sprite.js';

const q = new URLSearchParams(location.search);
const main = document.getElementById('main');
const WEATHERS = ['klar', 'schnee', 'nebel', 'niesel', 'grau', 'eis', 'sturm', 'frost', 'tau', 'polar'];
const cssNow = () => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, safe: { t: 0, r: 0, b: 0, l: 0 } });

// A composed stretch of level for one chapter, so that every frame shows platforms, a gap, stars and hazards.
export function demoWorld({ chapter = 1, door = 0, weather = 'schnee', boss = null, catState = null } = {}) {
  const d = door || (boss ? Number(Object.keys(BOSS_DOORS).find((k) => BOSS_DOORS[k] === boss)) : CHAPTERS[chapter - 1].first + 1);
  const ch = chapterOf(d);
  const w = makeFixture({ door: d, weather, boss });
  const o = { door: d };
  const polar = weather === 'polar';
  if (boss) {
    w.platforms = [plat(-500, 0, 800, 'solid', { ...o, role: 'arena' }), plat(300, 0, 800, 'solid', { ...o, role: 'arena' })];
    if (boss === 'nuss') w.platforms.push(plat(140, -22, 110, 'wippe', o));
    if (boss === 'baum') w.platforms = [plat(-200, 0, 380, 'solid', { ...o, role: 'step' }), plat(230, -60, 190, 'branch', { ...o, role: 'step' }), plat(60, -130, 180, 'solid', { ...o, role: 'step' }), plat(260, -200, 190, 'branch', { ...o, role: 'step' })];
    w.entities = [];
    if (boss === 'detlef') w.entities.push(ent('kugel', 150, 0, 60, 60, { size: 'B', vx: -40, state: 'roll' }));
    if (boss === 'gans') w.entities.push(ent('drop', 180, 0, 22, 34, { skin: 'knoedel', state: 'lying', landY: 0 }));
    if (boss === 'saugi') w.entities.push(ent('berg', 90, 0, 46, 30), ent('kabel', 230, 0, 110, 14));
    w.zones = [];
  } else {
    const ice = weather === 'eis';
    w.platforms = [
      plat(-420, 0, 560, 'solid', { ...o, role: 'threshold', skin: 0, ice: false }),
      plat(200, -34, 190, ['cap', 'bounce', 'branch', 'solid', 'solid', 'stapel'][ch - 1], { ...o, skin: 1, ice, state: ch === 1 ? 'armed' : 'idle', t: 0.3, bulb: ch === 2 ? 2 : 0 }),
      plat(455, 8, 230, 'solid', { ...o, skin: 2, ice }),
      plat(750, -30, 200, 'solid', { ...o, skin: 3, ice }),
    ];
    const s = (x, y) => ent('star', x, y, 24, 24, { value: polar ? 2 : 1, group: 1 });
    w.entities = [s(128, -70), s(162, -95), s(198, -104), s(234, -90), s(300, -55), s(334, -55),
      ent('post', 560, 8, 26, 34), ent('tasse', 366, -34, 18, 22, { skin: 1 }), ent('vogel', 640, 8, 20, 18),
      ent(ch === 4 ? 'milch' : ch === 2 ? 'gurke' : 'haufen', 880, -30, 30, 30, { n: 3 })];
    if (weather === 'niesel') w.entities.push(ent('schirm', 268, -34, 120, 90));
    w.zones = weather === 'sturm' ? [{ x0: 80, x1: 260, kind: 'tail' }] : [];
  }
  w.xStart = -420; w.cardT = 0; w.grey = 0.75; w.chapter = ch; w.door = d;
  w.cat = makeCat({ x: 40, px: 40, mood: weather === 'niesel' ? 'wet' : 'normal', wet: weather === 'niesel' ? 1 : 0, ...(catState || {}) });
  if (boss === 'baum') w.cat.x = w.cat.px = 60;
  return w;
}

// Every object / platform kind of one chapter as the real renderer draws it (good, bad, neutral in rows).
//   ?scene=objects&chapter=1..6 and ?scene=kinds&chapter=1..6
const OBJECTS = [
  [['star', {}], ['star', { value: 2 }], ['milch'], ['karton'], ['minze']],
  [['lametta'], ['haufen', { n: 3 }], ['vogel'], ['punkt'], ['faden', { w: 40, h: 60 }]],
  [['post', { w: 26, h: 34 }], ['post', { skin: 'kerzen', n: 2, w: 34 }], ['post', { skin: 'huegel' }], ['drop', { state: 'lying', h: 34 }], ['drop', { skin: 'kugel', state: 'lying', h: 40 }]],
  [['pulse', { state: 'on', h: 50, t: 0.5 }], ['welle', { w: 26, h: 30 }], ['kugel', { size: 's', state: 'roll', h: 30, vx: 0 }]],
  [['tasse', { skin: 1 }], ['gurke'], ['teig'], ['puff', { h: 90 }], ['kabel', { w: 110 }]],
];
function catalogue(r, world, view, kinds) {
  const cam = makeCam();
  cam.anchor = 0; cam.x = cam.px = 0; cam.y = cam.py = 0;
  const col = view.w / (kinds ? 2 : 5);
  world.cat.y = world.cat.py = 1e5;
  world.boss = null; world.zones = [];
  world.platforms = []; world.entities = [];
  if (kinds) {
    ['solid', 'cap', 'bounce', 'ice', 'branch', 'stapel', 'karton', 'sled'].forEach((kind, i) => {
      world.platforms.push(plat((i % 2) * col + 30, -450 + Math.floor(i / 2) * 120, col - 70, kind === 'ice' ? 'solid' : kind,
        { door: world.door, ice: kind === 'ice', skin: 0 }));
    });
  } else {
    OBJECTS.forEach((row, j) => {
      const y = -440 + j * 110;
      world.platforms.push(plat(8, y, view.w - 16, 'solid', { door: world.door, skin: 0, role: 'normal' }));
      row.forEach(([type, extra], i) => world.entities.push(ent(type, (i + 0.5) * col, y - (type === 'star' || type === 'vogel' || type === 'punkt' ? 4 : 0), 24, 24, { id: 100 + j * 10 + i, skin: '', ...(extra || {}) })));
    });
  }
  if (!kinds) {                  // hanging hazards: two low widths and a high one, each over its own ground
    const y = 180;
    world.platforms.push(plat(8, y, view.w - 16, 'solid', { door: world.door, skin: 0, role: 'normal' }));
    [[0.15, 40, true], [0.45, 130, true], [0.82, 85, false]].forEach(([at, w, low], i) => world.entities.push(ent('haenger', at * view.w, y - (low ? 64 : 118), w, 96, { id: 200 + i, low, skin: '' })));
  }
  for (const now of [5, 5.2]) r.draw(world, cam, view, { alpha: 1, now });
}

// ?scene=wardrobe: all garments as the wardrobe screen draws them, plus their silhouettes
function wardrobe() {
  document.body.style.cssText = 'margin:0;background:#33527A';
  main.remove();
  for (const locked of [false, true]) for (const id of [null, ...WEAR_IDS]) {
    const c = document.createElement('canvas');
    c.width = 138; c.height = 120; c.title = id || 'bare';
    c.style.cssText = 'display:inline-block;width:138px;height:120px';
    document.body.append(c);
    drawWear(c, id, { locked });
  }
}

// ---------- full frames ----------
function fullFrame() {
  document.body.className = 'full';
  main.remove();
  const canvas = document.createElement('canvas');
  canvas.className = 'stage';
  document.body.append(canvas);
  const r = createRenderer(canvas, { reduced: q.has('reduced'), adaptive: false });
  if (q.has('measure')) r.collectMasks();
  if (q.has('poke')) r.poke();
  const scene = q.get('scene');
  const boss = q.get('boss'), door = Number(q.get('door')) || 0, chapter = Number(q.get('chapter')) || (door ? chapterOf(door) : 1);
  const weather = q.get('weather') || 'schnee';
  const world = demoWorld({ chapter, door, weather, boss });
  if (q.get('mood')) world.cat.mood = q.get('mood');
  window.galleryRenderer = r;
  if (scene === 'objects' || scene === 'kinds') {
    const v = computeView(cssNow());
    r.resize(v);
    catalogue(r, world, v, scene === 'kinds');
    return;
  }
  if (q.has('measure') && !boss) {       // every kind of hazard next to the cat, for the contrast check
    world.entities = world.entities.filter((e) => e.type === 'star');
    world.entities.push(ent('post', 112, 0, 26, 34), ent('welle', 236, -34, 26, 30), ent('drop', 290, -34, 22, 34, { state: 'lying', y0: -190, landY: -34 }),
      ent('post', 360, -34, 34, 34, { skin: 'kerzen', n: 2 }));
  }
  const frozen = q.has('t') ? Number(q.get('t')) : null;
  let view = computeView(cssNow());
  addEventListener('resize', () => { view = computeView(cssNow()); r.resize(view); });
  r.resize(view);
  const x0 = Number(q.get('x') || 0), times = [];
  const frame = (ms) => {
    const t = frozen ?? ms / 1000;
    const cam = makeCam();
    if (boss === 'saugi') { cam.anchor = VIEW.saugiAnchor; cam.minW = VIEW.saugiW; view = computeView(cssNow(), cam.minW); r.resize(view); }
    const move = q.has('run') ? (t * 120) % 500 : x0;
    world.cat.x = world.cat.px = (boss === 'baum' ? 60 : 40) + move;
    cam.x = cam.px = world.cat.x;
    if (scene === 'schubs') fakeSchubs(world, r, cam, frozen ?? (ms / 1000) % 2.4);
    cam.y = cam.py = Number(q.get('camy') || 0);
    const t0 = performance.now();
    if (scene === 'title') r.drawTitle(view, { ornaments: Array.from({ length: 24 }, (_, i) => i < Number(q.get('orn') || 14)), trophies: { detlef: 2, gans: 1, nuss: 1, saugi: 2, baum: 1 }, now: t, letters: 0 });
    else if (scene === 'finale') r.drawFinale(view, frozen ?? (ms / 1000) % 12, { lives: 5 });
    else r.draw(world, cam, view, { alpha: 1, now: t, focus: Number(q.get('focus') || 0) });
    times.push(performance.now() - t0);
    window.galleryStats = { mean: times.reduce((a, b) => a + b, 0) / times.length, max: Math.max(...times.slice(5)), n: times.length, ...r.stats };
    if (times.length > 600) times.splice(0, 300);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ?scene=schubs: she runs up to a thing at the end of a platform and pushes it off (events faked here).
function fakeSchubs(world, r, cam, t) {
  const p = world.platforms[2], x = p.x + p.w - 24, hit = 1.0;
  let cup = world.entities.find((e) => e.type === 'tasse');
  world.entities = world.entities.filter((e) => e.type !== 'tasse' && Math.abs(e.x - x) > 200);
  cup = { ...(cup || ent('tasse', x, p.y, 18, 22)), x, y: p.y, platId: p.id, state: t >= hit ? 'gone' : t >= hit - 0.25 ? 'wackel' : 'idle' };
  world.entities.push(cup);
  world.cat.x = world.cat.px = x - 9 - (hit - t) * 225; world.cat.y = world.cat.py = p.y; world.cat.groundY = p.y; cam.x = cam.px = x - 60;
  const phase = t >= hit ? 2 : t >= hit - 0.25 ? 1 : 0;
  if (phase !== world.fakePhase) {
    if (phase === 1) r.onEvent({ type: 'pfote', id: cup.id, x, y: p.y }, world);
    if (phase === 2) r.onEvent({ type: 'schubs', x, y: p.y, skin: 0, n: 1, of: 3 }, world);
    world.fakePhase = phase;
  }
}

// ---------- contact sheets ----------
// One knit canvas; each cell draws into the world layer with (0,0) at the given anchor.
function sheet(title, cellW, cellH, cells, { perRow = 0, scale = 1, bg = '#33527A' } = {}) {
  const h2 = document.createElement('h2');
  h2.textContent = title;
  const wrap = document.createElement('div');
  wrap.className = 'scroll';
  const holder = document.createElement('div');
  holder.className = 'labels';
  const canvas = document.createElement('canvas');
  const labels = [];
  holder.append(canvas);
  wrap.append(holder);
  main.append(h2, wrap);
  const n = perRow || Math.max(1, Math.floor((Math.min(innerWidth, 1400) - 24) / (cellW * scale)));
  const W = Math.min(cells.length, n) * cellW * scale, H = Math.ceil(cells.length / n) * cellH * scale;
  const k = createKnit(canvas);
  canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  k.resize(W, H, scale, Math.min(devicePixelRatio || 1, 2));
  const cw = cellW / k.unit, chh = cellH / k.unit;
  cells.forEach((c, i) => {
    const s = document.createElement('span');
    s.textContent = c.label;
    s.style.left = `${(i % n) * cellW * scale + 3}px`; s.style.top = `${Math.floor(i / n) * cellH * scale + 1}px`;
    holder.append(s); labels.push(s);
  });
  return (t) => {
    k.begin();
    const b = k.g.back, g = k.g.world;
    cells.forEach((c, i) => {
      const x = Math.round((i % n) * cw), y = Math.round(Math.floor(i / n) * chh);
      box(b, x, y, Math.ceil(cw), Math.ceil(chh), c.bg || bg);
      box(b, x, y, 1, Math.ceil(chh), '#1c1b28'); box(b, x, y, Math.ceil(cw), 1, '#1c1b28');
      g.save();
      g.setTransform(1, 0, 0, 1, x + Math.round(cw * (c.ax ?? 0.5)), y + Math.round(chh * (c.ay ?? 0.8)));
      c.draw(g, k, t);
      g.restore();
    });
    k.present({ time: t });
  };
}

const sheets = {
  cats() {
    const states = [
      ['run', {}], ['rising', { state: 'air', grounded: false, vy: -400, jumpT: 0.1 }], ['falling', { state: 'air', grounded: false, vy: 500 }],
      ['double', { state: 'air', grounded: false, vy: -300, jumps: 2, jumpT: 0.15 }], ['landing', { landT: 0.05 }], ['idle', { vx: 0, landT: 4 }],
      ['wet', { mood: 'wet', wet: 1 }], ['scared', { mood: 'scared', near: 0.5 }], ['hunt', { mood: 'hunt' }], ['rage', { mood: 'rage', big: 4 }],
      ['smug', { mood: 'smug', moodT: 0.6 }], ['hurt', { mood: 'hurt', invuln: 1.2 }], ['box', { box: true }], ['tinsel', { tinsel: 5 }],
      ['sooty', { sooty: true }], ['sled', { sled: true }], ['carried', { state: 'carried', grounded: false }], ['sleepy', { mood: 'sleepy' }],
    ];
    const cells = states.map(([label, o]) => ({
      label, ay: 0.85,
      draw(g, k, t) {
        const cat = makeCat({ ...o, x: (t * (o.vx === 0 ? 0 : 225)) % 3000 });
        const world = { weather: 'klar', chapter: 1, cat, door: 2, speed: 225, boss: null, time: t, phase: 'run', cardT: 0 };
        drawCat(g, cat, world, t, { unit: k.unit, now: t });
      },
    }));
    return [sheet('Katze (1×)', 120, 130, cells), sheet('Katze bei Telefongröße (320 px)', 150, 160, cells, { scale: 2 / 3 })];
  },
  platforms() {
    const kinds = ['solid', 'cap', 'bounce', 'branch', 'karton', 'stapel', 'sled', 'wippe'];
    const out = [];
    for (let ch = 1; ch <= 6; ch++) {
      const c = chapterYarn(ch);
      const cells = [];
      const add = (label, o, weather = 'klar') => cells.push({
        label, ax: 0.08, ay: 0.4, bg: c.sky[3],
        draw(g, k, t) {
          const p = { id: 3, x: 0, y: 0, w: 130, kind: 'solid', state: 'idle', t: 0.5, skin: 0, ice: false, bulb: 0, role: 'normal', door: CHAPTERS[ch - 1].first + 1, ...o };
          drawPlatform(g, p, { weather, chapter: ch, door: p.door, cardT: 0 }, t, { unit: k.unit, now: t });
        },
      });
      for (let skin = 0; skin < 4; skin++) add(`solid ${skin}`, { skin });
      for (const kind of kinds.slice(1)) add(kind, { kind, w: kind === 'karton' ? 60 : 120 });
      add('cap armed', { kind: 'cap', state: 'armed' }); add('cap falling', { kind: 'cap', state: 'falling', t: 0.4 }); add('bounce dip', { kind: 'bounce', state: 'armed' });
      add('ice', { ice: true }); add('bulb off', { bulb: 1 }); add('bulb on', { bulb: 2 }); add('schnee', {}, 'schnee'); add('nebel', {}, 'nebel'); add('tau', {}, 'tau'); add('arena', { role: 'arena' });
      out.push(sheet(`Plattformen Kapitel ${ch}`, 160, 90, cells));
    }
    return out;
  },
  things() {
    const list = [
      ['star', 24, 24, {}], ['star', 24, 24, { value: 2 }], ['star', 24, 24, { state: 'flying' }], ['milch', 30, 30], ['karton', 30, 30], ['minze', 30, 30], ['lametta', 30, 30],
      ['post', 26, 34], ['post', 26, 34, { skin: 'huegel', w: 40, h: 20 }], ...[1, 2, 3, 4].map((n) => ['post', 14 * n + 6, 34, { skin: 'kerzen', n }]),
      ...['hang', 'shake', 'fall', 'lying'].map((state) => ['drop', 22, 34, { state }]), ['drop', 22, 34, { skin: 'knoedel', state: 'lying' }], ['drop', 22, 34, { skin: 'kugel', state: 'fall' }],
      ...['off', 'warn', 'on'].map((state) => ['pulse', 30, 60, { state }]), ['welle', 26, 30], ...[0, 1, 2, 3].map((skin) => ['tasse', 18, 22, { skin }]),
      ['vogel', 20, 18], ['gurke', 34, 12], ['gurke', 34, 12, { state: 'used' }], ['teig', 24, 18], ['haufen', 50, 16, { n: 3 }], ['punkt', 12, 12], ['puff', 60, 240],
      ['schirm', 120, 90], ['schirm', 120, 90, { state: 'used' }], ['kugel', 34, 34, { size: 's', state: 'roll' }], ['kugel', 60, 60, { size: 'B', state: 'roll' }],
      ...['idle', 'dragged', 'eaten'].map((state) => ['berg', 46, 30, { state }]), ['kabel', 110, 14], ['kabel', 110, 14, { state: 'dragged' }], ['nuss', 18, 18, { x0: -60, y0: 40, x1: 40, y1: -60, t: 0.2 }],
    ];
    const out = [];
    for (let ch = 1; ch <= 6; ch++) {
      const chSpecific = ['post', 'drop', 'pulse', 'tasse'];
      const l = ch === 1 ? list : list.filter(([type]) => chSpecific.includes(type));
      out.push(sheet(`Dinge Kapitel ${ch}`, 130, 120, l.map(([type, w, h, o = {}]) => ({
        label: `${type} ${o.state || o.skin || o.n || ''}`, ay: 0.85, bg: chapterYarn(ch).sky[3],
        draw(g, k, t) {
          const e = ent(type, 0, 0, w, h, { y0: -190, landY: 0, ...o });
          drawThing(g, e, { chapter: ch, weather: 'klar', door: CHAPTERS[ch - 1].first, cat: makeCat(), speed: 225, time: t }, t, { unit: k.unit, now: t });
        },
      }))));
    }
    return out;
  },
  bosses() {
    const states = {
      detlef: ['intro', 'idle', 'aim', 'roll', 'hurt', 'end', 'done'], gans: ['intro', 'fly', 'drop', 'aim', 'swoop', 'hurt', 'end', 'done'],
      nuss: ['intro', 'idle', 'aim', 'stamp', 'hurt', 'end', 'done'], saugi: ['intro', 'idle', 'choke', 'lap', 'done'], baum: ['intro', 'climb', 'pat', 'timber', 'done'],
    };
    const out = [];
    for (const [id, list] of Object.entries(states)) {
      const cells = [];
      const ch = chapterOf(Number(Object.keys(BOSS_DOORS).find((d) => BOSS_DOORS[d] === id)));
      for (let phase = 1; phase <= 3; phase++) for (const state of list) {
        cells.push({
          label: `${state} ${phase}`, ay: 0.9, bg: chapterYarn(ch).sky[2],
          draw(g, k, t) {
            const boss = { id, x: 0, y: 0, w: 120, h: 150, hp: 4 - phase, phase, state, t: t % 2, misses: 0, clean: true, load: phase - 1, need: 3, gap: 120, open: state === 'idle' ? 0.8 : 0, tier: phase - 1, sway: 0 };
            drawBoss(g, boss, { chapter: ch, weather: 'klar', boss, cat: makeCat(), time: t, speed: 250 }, t, { unit: k.unit, now: t });
          },
        });
      }
      out.push(sheet(`Boss ${id}`, id === 'baum' ? 330 : 220, id === 'baum' ? 430 : id === 'nuss' ? 280 : 230, cells, { perRow: list.length }));
    }
    return out;
  },
  // WCAG contrast of the star (gold body or its dark rim, whichever carries it) against sky and mid layer.
  contrast() {
    const lum = (hex) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const STAR = [Y.gold, '#3A1E14'];
    let html = '<h2>Stern-Kontrast (beste Stern-Farbe gegen Himmel / Mittelschicht, Ziel ≥ 3)</h2><table><tr><th>Kapitel</th><th>Himmel min</th><th>Mitte</th></tr>';
    let worst = 99;
    for (let i = 0; i < CH.length; i++) {
      const best = (bg) => Math.max(...STAR.map((s) => ratio(s, bg)));
      const sky = Math.min(...CH[i].sky.map(best)), mid = best(CH[i].mid);
      worst = Math.min(worst, sky, mid);
      html += `<tr><td>${i + 1} ${CHAPTERS[i].name}</td><td>${sky.toFixed(2)}</td><td>${mid.toFixed(2)}</td></tr>`;
    }
    window.contrastWorst = worst;
    const d = document.createElement('div');
    d.innerHTML = `${html}</table><p>Schlechtester Wert: ${worst.toFixed(2)}</p>`;
    main.append(d);
    return [];
  },
  frames() {
    const h = document.createElement('h2');
    h.textContent = 'Kapitel × Wetter';
    main.append(h);
    for (const [w, hh] of [[390, 844], [844, 390]]) {
      for (let ch = 1; ch <= 6; ch++) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px';
        for (const weather of WEATHERS) {
          const f = document.createElement('iframe');
          f.loading = 'lazy'; f.width = w * 0.6; f.height = hh * 0.6; f.title = `${ch} ${weather}`;
          f.style.cssText = `border:0;width:${w}px;height:${hh}px;transform:scale(.6);transform-origin:0 0;margin:0 ${-w * 0.4}px ${-hh * 0.4}px 0`;
          f.src = `gallery.html?chapter=${ch}&weather=${weather}`;
          row.append(f);
        }
        main.append(row);
      }
    }
    return [];
  },
};

if (q.get('scene') === 'wardrobe') wardrobe();
else if (['chapter', 'weather', 'boss', 'door', 'scene'].some((k) => q.has(k))) fullFrame();
else {
  const nav = document.createElement('p');
  nav.innerHTML = ['cats', 'platforms', 'things', 'bosses', 'frames', 'contrast'].map((s) => `<a href="?sheet=${s}">${s}</a>`).join('')
    + '<a href="?scene=title">Titel</a><a href="?scene=finale">Finale</a>'
    + CHAPTERS.map((c) => `<a href="?chapter=${c.id}&weather=schnee">${c.name}</a>`).join('')
    + Object.values(BOSS_DOORS).map((b) => `<a href="?boss=${b}">${b}</a>`).join('');
  main.append(nav);
  const h = document.createElement('h2');
  h.textContent = 'Maus';
  const mouse = document.createElement('canvas');
  mouse.width = 128; mouse.height = 80;
  const mg = mouse.getContext('2d');
  mg.scale(2, 2);
  drawMouse(mg, 32, 34);
  main.append(h, mouse);
  // a few sheets by default (each needs its own WebGL context)
  const which = q.get('sheet') ? [q.get('sheet')] : ['contrast', 'cats', 'things', 'platforms'];
  const painters = which.flatMap((s) => (sheets[s] ? sheets[s]() : []));
  const loop = (ms) => { for (const p of painters) p(ms / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
void createRenderer; void text;
