// Save data. Anything broken or unavailable (private mode) falls back to defaults.
const KEY = 'jumpcat:v2';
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
  };
}

export function loadSave() {
  const out = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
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
    }
  } catch { /* defaults */ }
  return out;
}

export function writeSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ }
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
