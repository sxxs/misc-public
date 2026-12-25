// Save data. Anything broken or unavailable (private mode) falls back to defaults.
const KEY = 'jumpcat:v2', MOVED = 'jumpcat:umzug';
const BOSSES = ['detlef', 'gans', 'nuss', 'saugi', 'baum'];

export const MODES = ['stube', 'strasse'];
// Best values and reached chapters are kept per way to play; the old top-level fields are the Stubenkatze's.
export const record = (data, mode) => (mode === 'strasse' ? data.strasse : data);
// What the Straßenkatze has reached is open to the Stubenkatze too, not the other way round.
export const reachedIn = (data, mode) => (mode === 'strasse' ? data.strasse.reached : Math.max(data.reached, data.strasse.reached));

export function defaults() {
  return {
    v: 1, mode: 'stube', bestDoor: 0, bestStars: 0, reached: 1,
    strasse: { bestDoor: 0, bestStars: 0, reached: 1 },
    ornaments: new Array(24).fill(0),
    trophies: Object.fromEntries(BOSSES.map((id) => [id, 0])),
    eggs: [], hints: [], music: true, sfx: true, storySeen: false,
    finished: false, strasseFinished: false,     // has seen the Bescherung (in any way / as Straßenkatze)
    wishes: { done: [], n: {} }, wear: '',
    daily: {}, dailyCount: 0,                     // 'YYYY-MM-DD|mode' -> { door, stars }; days ever played
    runs: 0,                                      // runs that ended (game over or Bescherung)
    run: null,                                    // the run to go on with: { snap, door, lives, mode, daily, dare? }
    jumped: false,                                // has jumped at least once
  };
}

export function loadSave() {
  try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return defaults(); }
}

// Whatever comes in, a complete and valid save goes out.
export function clean(raw) {
  const out = defaults();
  try {
    if (raw && typeof raw === 'object') {
      for (const k of ['bestDoor', 'bestStars', 'reached']) {
        if (Number.isFinite(raw[k])) out[k] = raw[k];
        if (Number.isFinite(raw.strasse?.[k])) out.strasse[k] = raw.strasse[k];
      }
      if (MODES.includes(raw.mode)) out.mode = raw.mode;
      for (const k of ['music', 'sfx', 'storySeen']) if (typeof raw[k] === 'boolean') out[k] = raw[k];
      if (Array.isArray(raw.ornaments)) out.ornaments = out.ornaments.map((_, i) => (raw.ornaments[i] ? 1 : 0));
      if (raw.trophies) for (const id of BOSSES) if ([0, 1, 2].includes(raw.trophies[id])) out.trophies[id] = raw.trophies[id];
      for (const k of ['eggs', 'hints']) if (Array.isArray(raw[k])) out[k] = raw[k].filter((e) => typeof e === 'string');
      const text = (list) => (Array.isArray(list) ? list.filter((e) => typeof e === 'string') : []);
      out.wishes.done = [...new Set(text(raw.wishes?.done))];
      for (const [k, v] of Object.entries(raw.wishes?.n ?? {})) if (Number.isFinite(v)) out.wishes.n[k] = v;
      if (typeof raw.wear === 'string') out.wear = raw.wear;
      for (const [k, v] of Object.entries(raw.daily ?? {})) {
        if (Number.isFinite(v?.door) && Number.isFinite(v?.stars)) out.daily[k] = { door: v.door, stars: v.stars };
      }
      if (Number.isFinite(raw.dailyCount)) out.dailyCount = raw.dailyCount;
      // Saves from before these flags: the last ornament and the endless doors tell the same.
      out.finished = raw.finished === true || !!out.ornaments[23] || Math.max(out.bestDoor, out.strasse.bestDoor) >= 25;
      out.strasseFinished = raw.strasseFinished === true || out.strasse.bestDoor >= 25;
      // Saves from before the counter: any trace of play means at least one run is behind her.
      const played = out.bestDoor > 1 || out.bestStars > 0 || out.strasse.bestDoor > 1 || out.dailyCount > 0;
      out.runs = Number.isFinite(raw.runs) ? raw.runs : played ? 1 : 0;
      out.jumped = typeof raw.jumped === 'boolean' ? raw.jumped : out.runs > 0 || played;
      const r = raw.run;
      if (r && r.snap && typeof r.snap === 'object' && Number.isFinite(r.door) && Number.isFinite(r.lives) && MODES.includes(r.mode)) {
        out.run = { snap: r.snap, door: r.door, lives: r.lives, mode: r.mode, daily: typeof r.daily === 'string' ? r.daily : null };
        if (Number.isFinite(r.dare?.door) && Number.isFinite(r.dare?.stars)) out.run.dare = { door: r.dare.door, stars: r.dare.stars };
      }
    }
  } catch { /* defaults */ }
  return out;
}

export const SAVE_KEY = KEY;

// Two open copies must not wipe each other out: what was earned only grows. Settings, mode, garment
// and the run to go on with are those of the copy that writes.
export function merge(data, other) {
  for (const [mine, theirs] of [[data, other], [data.strasse, other.strasse]]) {
    for (const k of ['bestDoor', 'bestStars', 'reached']) mine[k] = Math.max(mine[k], theirs[k]);
  }
  data.ornaments = data.ornaments.map((v, i) => Math.max(v, other.ornaments[i]));
  for (const id of BOSSES) data.trophies[id] = Math.max(data.trophies[id], other.trophies[id]);
  for (const k of ['eggs', 'hints']) data[k] = [...new Set([...data[k], ...other[k]])];
  data.wishes.done = [...new Set([...data.wishes.done, ...other.wishes.done])];
  for (const [k, v] of Object.entries(other.wishes.n)) data.wishes.n[k] = Math.max(v, data.wishes.n[k] ?? 0);
  for (const [k, v] of Object.entries(other.daily)) {
    const mine = data.daily[k];
    data.daily[k] = { door: Math.max(v.door, mine?.door ?? 0), stars: Math.max(v.stars, mine?.stars ?? 0) };
  }
  for (const k of ['dailyCount', 'runs']) data[k] = Math.max(data[k], other[k]);
  for (const k of ['finished', 'strasseFinished', 'storySeen', 'jumped']) data[k] = data[k] || other[k];
  return data;
}

export function writeSave(data) {
  try {
    if (localStorage.getItem(KEY)) merge(data, loadSave());
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* private mode */ }
}

// The save handed over from the old address (umzug.js): added to what is here, once. The run to go on with
// comes along only if there is none here.
export function adopt(moved) {
  if (!moved || typeof moved !== 'object') return false;
  try {
    if (localStorage.getItem(MOVED)) return false;
    const old = clean(moved);
    const data = localStorage.getItem(KEY) ? merge(loadSave(), old) : old;
    if (!data.run) data.run = old.run;
    if (!data.wear) data.wear = old.wear;
    localStorage.setItem(KEY, JSON.stringify(data));
    localStorage.setItem(MOVED, '1');
    return true;
  } catch { return false; }
}

export const DAILY_KEEP = 60;       // dates

export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dailyBest = (data, date, mode) => data.daily[`${date}|${mode}`] ?? null;

// Keeps the best door and the most stars of a date and mode. There is no streak: a missed day costs nothing.
export function recordDaily(data, date, mode, door, stars) {
  if (!Object.keys(data.daily).some((k) => k.startsWith(`${date}|`))) data.dailyCount++;
  const key = `${date}|${mode}`, old = data.daily[key];
  data.daily[key] = { door: Math.max(door, old?.door ?? 0), stars: Math.max(stars, old?.stars ?? 0) };
  const dates = [...new Set(Object.keys(data.daily).map((k) => k.split('|')[0]))].sort().reverse().slice(0, DAILY_KEEP);
  for (const k of Object.keys(data.daily)) if (!dates.includes(k.split('|')[0])) delete data.daily[k];
}
