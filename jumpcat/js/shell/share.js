// Sharing a result, and reading one that came with a link: #heute=2026-12-25.stube.14.212
// (day, way to play, door, stars). Only that is in the link, nothing about the player.
import { T } from '../shared/texts.js';

const home = () => new URL('./', location.href).href.split('#')[0];
const DARE = /^#heute=(\d{4}-\d{2}-\d{2})\.(stube|strasse)\.(\d{1,3})\.(\d{1,5})$/;

export function dareLink({ date, mode, door, stars }, base = home()) {
  return `${base}#heute=${date}.${mode}.${door}.${stars}`;
}

// { date, mode, door, stars } or null. Days that do not exist or lie in the future are ignored
// (one day ahead is fine: somewhere it is already tomorrow).
export function parseDare(hash, now = new Date()) {
  const m = DARE.exec(hash || '');
  if (!m) return null;
  const day = new Date(`${m[1]}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== m[1]) return null;
  if (day.getTime() > now.getTime() + 36 * 3600e3) return null;
  const door = Number(m[3]);
  return door >= 1 ? { date: m[1], mode: m[2], door, stars: Number(m[4]) } : null;
}

// Reads the dare once and takes it out of the address, so that a reload shows the title again.
export function readDare() {
  const dare = parseDare(location.hash);
  if (location.hash.startsWith('#heute=')) history.replaceState(null, '', location.pathname + location.search);
  return dare;
}

// Opens the share sheet, else copies. Returns a text to show: '' after the sheet, "Kopiert." or the text itself.
export async function shareResult({ kind, date, mode, door, stars }) {
  const url = kind === 'daily' ? dareLink({ date, mode, door, stars }) : home();
  const text = kind === 'daily' ? T.dare.text(door, stars) : kind === 'finale' ? T.dare.finale : T.dare.plain(door, stars);
  try {
    if (navigator.share) { await navigator.share({ text, url }); return ''; }
  } catch (e) { if (e.name === 'AbortError') return ''; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return T.daily.copied; } catch { return `${text} ${url}`; }
}
