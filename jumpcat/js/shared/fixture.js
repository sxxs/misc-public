// Hand-made world states so that renderer, HUD and audio can be built and reviewed without the simulation.
import { dOf, speedOf } from './balance.js';
import { chapterOf } from './const.js';
let id = 1;
export const plat = (x, y, w, kind = 'solid', o = {}) => ({ id: id++, x, y, baseY: y, w, kind, state: 'idle', t: 0, skin: id % 4, ice: false, bulb: 0, role: 'normal', door: 1, ...o });
export const ent = (type, x, y, w, h, o = {}) => ({ id: id++, type, x, y, w, h, state: 'idle', t: 0, skin: '', platId: 0, ...o });
export function makeCat(o = {}) {
  return { x: 0, y: 0, px: 0, py: 0, vx: 225, vy: 0, groundY: 0, state: 'run', grounded: true, platId: 1, jumps: 0, coyote: 0, buffer: 0,
    held: false, cut: false, invuln: 0, big: 0, tinsel: 0, box: false, wet: 0, sooty: false, sled: false, near: 0, landT: 9, jumpT: 9, mood: 'normal', moodT: 0, carry: null, ...o };
}
export function makeFixture({ door = 3, weather = 'schnee', challenge = 'bogen', boss = null, cat = {} } = {}) {
  id = 1; const d = dOf(door), v = speedOf(d);
  const platforms = [plat(-300, 0, 700, 'solid', { role: 'threshold' }), plat(470, -30, 260, 'cap', { state: 'armed' }), plat(800, -70, 120, 'bounce'), plat(960, -20, 300, 'branch'),
    plat(1320, 20, 260, 'karton'), plat(1640, -40, 200, 'stapel'), plat(1900, 0, 900, 'sled'), plat(2860, 0, 300, 'solid', { ice: true }), plat(3220, -30, 240, 'solid', { bulb: 2 })];
  const entities = [0, 1, 2, 3, 4, 5].map((i) => ent('star', 170 + i * 30, -60 - 60 * Math.sin((i / 5) * Math.PI), 24, 24, { value: 1, group: 1 }));
  entities.push(ent('post', 350, 0, 26, 34), ent('drop', 560, -200, 22, 34, { state: 'shake', y0: -200, landY: -30 }), ent('pulse', 1100, -20, 30, 60, { state: 'on' }),
    ent('tasse', 700, -30, 18, 22), ent('vogel', 860, -160, 20, 18), ent('gurke', 1020, -20, 34, 12), ent('teig', 1180, -20, 24, 18), ent('haufen', 1400, 20, 50, 16, { n: 3 }),
    ent('puff', 1610, 60, 60, 240), ent('schirm', 1740, -40, 120, 90), ent('milch', 60, -90, 30, 30), ent('karton', 1500, -30, 30, 30), ent('minze', 1960, -80, 30, 30), ent('lametta', 2060, -80, 30, 30));
  const B = { detlef: { x: 290, y: 0, w: 110, h: 150 }, gans: { x: 260, y: -210, w: 70, h: 40 }, nuss: { x: 290, y: 0, w: 120, h: 230 }, saugi: { x: -170, y: 0, w: 120, h: 60 }, baum: { x: 240, y: 0, w: 300, h: 2000 } };
  return {
    seed: 1, time: 0, tick: 0, phase: boss ? 'boss' : 'run', door, chapter: chapterOf(door), d, speed: v, weather, weather2: null, cardT: 1.7, xStart: -300, xEnd: 3500,
    challenge: { id: boss ? null : challenge, mode: 'collect', count: 5, goal: 8, total: 10, state: 'open' }, cat: makeCat(cat), platforms, entities, zones: [{ x0: 100, x1: 700, kind: 'tail' }],
    boss: boss && { id: boss, hp: 3, phase: 1, state: 'idle', t: 0, misses: 0, clean: true, load: 0, need: 3, gap: 170, open: 0, tier: 0, sway: 0, ...B[boss] },
    lives: 9, stars: 12, combo: 5, grey: 0.4, doorLosses: 0, mercy: 1, eggs: {}, stats: { time: 0, falls: 0, hits: 0, schubs: 0 }, events: [],
  };
}
