// The 25 wishes: three are open at a time, each fulfilled one knits a garment. Pure: no DOM, no storage.
import { CHAPTERS, BOSS_DOORS, chapterOf } from '../shared/const.js';

// The furthest door, today's runs included (they unlock chapters but keep their own records).
const far = (r) => Math.max(r.bestDoor, r.reached);
const best = (d) => Math.max(far(d), far(d.strasse));
const counted = (id, need) => ({ need, have: (d) => d.wishes.n[id] ?? 0 });
const clean = (boss) => ({ fact: (d) => d.trophies[boss] === 2 });

// Order: easy to hard. `fact` / `have`: already readable from the save; all others happen during a run.
export const WISHES = [
  { id: 'rein1', wear: 'ringel' },
  { id: 'drei', wear: 'karton' },
  { id: 'schubs25', wear: 'kuechen', ...counted('schubs25', 25) },
  { id: 'gurke10', wear: 'karo', ...counted('gurke10', 10) },
  { id: 'detlef', wear: 'schnee', ...clean('detlef') },
  { id: 'kombo30', wear: 'stern' },
  { id: 'einfach', wear: 'norweger' },
  { id: 'heute3', wear: 'schal', need: 3, have: (d) => d.dailyCount },
  { id: 'gans', wear: 'gans', ...clean('gans') },
  { id: 'strasse10', wear: 'mond', strasse: true, fact: (d) => far(d.strasse) >= 10 },
  { id: 'fahrt', wear: 'kissen' },
  { id: 'leben9', wear: 'oma' },          // six lives since 2.2.0; the id stays for old saves
  { id: 'sturm', wear: 'regen' },
  { id: 'nebel', wear: 'elfe', ...counted('nebel', 3) },
  { id: 'milch0', wear: 'zebra' },
  { id: 'nuss', wear: 'nuss', ...clean('nuss') },
  { id: 'kapitel', wear: 'rentier' },
  { id: 'saugi', wear: 'saugi', ...clean('saugi') },
  { id: 'bescherung', wear: 'geschenk', fact: (d) => d.finished },
  { id: 'baum', wear: 'baum', ...clean('baum') },
  { id: 'gabel5', wear: 'kugel', ...counted('gabel5', 5) },
  { id: 'tuer30', wear: 'polar', fact: (d) => best(d) >= 30 },
  { id: 'heute7', wear: 'keks', need: 7, have: (d) => d.dailyCount },
  { id: 'tuer40', wear: 'gold', fact: (d) => best(d) >= 40 },
  { id: 'strasse24', wear: 'koenig', strasse: true, fact: (d) => d.strasseFinished },
];
export const GARMENTS = WISHES.map((w) => w.wear);
export const wishFor = (wear) => WISHES.find((w) => w.wear === wear);
export const unlocked = (data) => WISHES.filter((w) => data.wishes.done.includes(w.id)).map((w) => w.wear);

export function openWishes(data) {
  const todo = WISHES.filter((w) => !data.wishes.done.includes(w.id));
  const street = data.strasse.bestDoor > 0 || data.strasse.reached > 1 || todo.every((w) => w.strasse);
  return todo.filter((w) => street || !w.strasse).slice(0, 3);
}

// The open wish with the most progress: the one worth showing after a run.
export function closestWish(data) {
  const share = (w) => (w.need ? Math.min(1, w.have(data) / w.need) : 0);
  return openWishes(data).reduce((a, w) => (!a || share(w) > share(a) ? w : a), null);
}

export const progressOf = (data, w) => (w.need ? { have: Math.min(w.need, w.have(data)), need: w.need } : null);

// Tick off open wishes the save already proves; a newly opened one may be done at once. Returns the new ids.
export function settle(data) {
  const out = [];
  for (let more = true; more;) {
    more = false;
    for (const w of openWishes(data)) {
      if (!(w.fact?.(data) || (w.need && w.have(data) >= w.need))) continue;
      data.wishes.done.push(w.id);
      out.push(w.id);
      more = true;
    }
  }
  return out;
}

// Watches one run. onEvent(simEvent, world) returns the ids of wishes fulfilled by it.
export function createTracker(data, { mode = 'stube', startDoor = 1 } = {}) {
  let door = null;                 // the door she is in
  let milk = false, streak = 0;
  let chapter = 0;                 // chapter she entered at its first door and has not lost a life in
  let lives = null;

  return {
    onEvent(e, world) {
      const open = new Set(openWishes(data).map((w) => w.id));
      const got = [];
      const grant = (id) => { if (open.has(id) && !data.wishes.done.includes(id)) { data.wishes.done.push(id); got.push(id); } };
      const count = (id) => { if (open.has(id)) data.wishes.n[id] = (data.wishes.n[id] ?? 0) + 1; };
      const scratch = () => { if (door) door.clean = false; streak = 0; };
      // A free fall costs no life and keeps the chapter.
      if (lives !== null && world.lives < lives) chapter = 0;
      lives = world.lives;
      const finishDoor = () => {
        if (!door || door.done) return;
        door.done = true;
        if (!door.boss && door.stars > 0 && door.picked >= door.stars) grant('rein1');
        if (door.clean) {
          if (++streak >= 3) grant('drei');
          if (door.fog) count('nebel');
          if (door.storm) grant('sturm');
        }
        if (!door.double) grant('einfach');
        if (chapter && door.n === CHAPTERS[chapter - 1].last) grant('kapitel');
      };

      switch (e.type) {
        case 'door': {
          if (door && e.door === door.n + 1) finishDoor();
          const w = [e.weather, e.weather2];
          door = {
            n: e.door, boss: !!BOSS_DOORS[e.door], clean: true, double: false, done: false, picked: 0, fog: w.includes('nebel'), storm: w.includes('sturm'),
            x0: world.xStart, x1: world.xEnd,
            stars: (world.entities || []).filter((s) => s.type === 'star' && s.x >= world.xStart && s.x < world.xEnd).length,
          };
          const c = chapterOf(e.door);
          if (c <= 5 && CHAPTERS[c - 1].first === e.door) chapter = c;
          if (startDoor === 1 && e.door >= 17 && !milk) grant('milch0');
          break;
        }
        case 'star':
          if (door && e.x >= door.x0 && (door.boss || e.x < door.x1)) door.picked++;
          if (e.combo >= 30) grant('kombo30');
          break;
        case 'hit': if (!e.box) scratch(); break;
        case 'fall': scratch(); break;
        case 'double': if (door) door.double = true; break;
        case 'pickup': if (e.id === 'milch') milk = true; break;
        case 'schubs': count('schubs25'); break;
        case 'gurke': count('gurke10'); break;
        case 'saugtaxi': grant('fahrt'); break;
        case 'fork': if (e.step === 'taken') count('gabel5'); break;
        case 'boss': if (e.step === 'done' && world.boss?.clean && open.has(e.id)) grant(e.id); break;
        case 'finale':
          finishDoor();
          data.finished = true;
          if (mode === 'strasse') data.strasseFinished = true;
          break;
        default:
      }
      if (world.lives >= 6) grant('leben9');
      return got.length || e.type === 'door' || e.type === 'finale' || e.type === 'schubs' || e.type === 'gurke' || e.type === 'fork'
        ? got.concat(settle(data)) : got;
    },
  };
}
