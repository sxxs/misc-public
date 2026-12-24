// Background music: one loop in two layers. `ruhig` plays all the time, `voll` fades in while the player types fluently.
import { ac, bus } from './ton.js';
const VERSION = '0.2.1', RAND = .1; // seconds of the loop repeated before and after it in the file, so that mp3 padding is never heard
export const STUECKE = { samtpfoten: { name: 'Samtpfoten' }, aufzug: { name: 'Falsches Stockwerk' }, nachtschicht: { name: 'Nachtschicht' }, flohmarkt: { name: 'Flohmarkt' } };
export const fluss = { v: 0, ziel: 0, min: .25 };
let wahl = localStorage.getItem('ausreden:musik') ?? 'nachtschicht', spielt = null, soll = false, uhr = 0, nr = 0; const puffer = {};
export const welche = () => wahl;
const lade = n => puffer[n] ??= Promise.all([fetch('musik/dauer.json?v=' + VERSION).then(r => r.json()), ...['ruhig', 'voll'].map(s => fetch(`musik/${n}-${s}.mp3?v=${VERSION}`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)))]).catch(() => { delete puffer[n]; return null; });
function weg(zeit) { if (!spielt) return; const s = spielt; spielt = null; s.aus.gain.setTargetAtTime(0, ac.currentTime, zeit / 3); s.q.forEach(q => q.stop(ac.currentTime + zeit * 1.5)); }
async function an() {
  if (!ac || !soll || !(wahl in STUECKE) || spielt?.n === wahl) return; const n = wahl, ich = ++nr, p = await lade(n); if (!p || ich !== nr || !soll || wahl !== n) return; weg(.8);
  const [dauer, ...b] = p, L = dauer[n], aus = ac.createGain(), t = ac.currentTime + .05; aus.gain.setValueAtTime(0, t); aus.gain.linearRampToValueAtTime(1, t + 1.2); aus.connect(bus.musik);
  const q = [], g = b.map((buf, i) => { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf; s.loop = true; s.loopStart = RAND / 2; s.loopEnd = RAND / 2 + L; v.gain.value = i ? 0 : 1; s.connect(v).connect(aus); s.start(t, RAND); q.push(s); return v; });
  spielt = { n, q, aus, voll: g[1] }; uhr ||= setInterval(() => { fluss.v += (Math.max(fluss.min, fluss.ziel) - fluss.v) * .05; if (spielt) spielt.voll.gain.setTargetAtTime(Math.min(1, Math.max(0, (fluss.v - .3) / .45)), ac.currentTime, .6); }, 100);
}
/* the script only says whether there is music; which piece plays is the player's choice */
export function spiele(name, sofort) { soll = !!name; if (!soll) { nr++; if (ac) weg(sofort ? .25 : 1.5); } else an(); }
export function vorbereiten() { an(); }
export function waehleStueck(n) { wahl = n; localStorage.setItem('ausreden:musik', n); if (!(n in STUECKE)) { nr++; if (ac) weg(.5); } else an(); }
