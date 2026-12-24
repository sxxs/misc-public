// Save data. Anything broken or unavailable (private mode) falls back to defaults.
const KEY = 'jumpcat:v2';
const BOSSES = ['detlef', 'gans', 'nuss', 'saugi', 'baum'];

export function defaults() {
  return {
    v: 1, bestDoor: 0, bestStars: 0, reached: 1,
    ornaments: new Array(24).fill(0),
    trophies: Object.fromEntries(BOSSES.map((id) => [id, 0])),
    eggs: [], hints: [], music: true, sfx: true, storySeen: false,
  };
}

export function loadSave() {
  const out = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === 'object') {
      for (const k of ['bestDoor', 'bestStars', 'reached']) if (Number.isFinite(raw[k])) out[k] = raw[k];
      for (const k of ['music', 'sfx', 'storySeen']) if (typeof raw[k] === 'boolean') out[k] = raw[k];
      if (Array.isArray(raw.ornaments)) out.ornaments = out.ornaments.map((_, i) => (raw.ornaments[i] ? 1 : 0));
      if (raw.trophies) for (const id of BOSSES) if ([0, 1, 2].includes(raw.trophies[id])) out.trophies[id] = raw.trophies[id];
      for (const k of ['eggs', 'hints']) if (Array.isArray(raw[k])) out[k] = raw[k].filter((e) => typeof e === 'string');
    }
  } catch { /* defaults */ }
  return out;
}

export function writeSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ }
}
