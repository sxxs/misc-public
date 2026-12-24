// Background music: one loop in two layers. `ruhig` plays all the time, `voll` fades in while the player types fluently.
import { ac, bus, rausch } from './ton.js';
const VERSION = '0.4.4', RAND = .1; // seconds of the loop repeated before and after it in the file, so that mp3 padding is never heard
export const STUECKE = { gassenhauer: { name: 'Ich war’s nicht!' }, schleicher: { name: 'Der Schleicher' }, bergkoenig: { name: 'Bergkönig auf Socken' }, habanera: { name: 'Habanera' } };
const SZENE = { titel: 'gassenhauer', traum: 'schleicher', schleich: 'schleicher', tango: 'habanera', polka: 'gassenhauer', verhoer: 'bergkoenig' }; // mood in the script -> piece
export const fluss = { v: 0, ziel: 0, min: .25 };
const gueltig = n => n in STUECKE || n === 'aus' ? n : 'wechsel';
let wahl = gueltig(localStorage.getItem('ausreden:musik')), stimmung = 'titel', spielt = null, soll = false, uhr = 0, nr = 0; const puffer = {};
export const welche = () => wahl;
const stueck = () => wahl === 'wechsel' ? SZENE[stimmung] ?? 'schleicher' : wahl;
const lade = n => puffer[n] ??= Promise.all([fetch('musik/dauer.json?v=' + VERSION).then(r => r.json()), ...['ruhig', 'voll'].map(s => fetch(`musik/${n}-${s}.mp3?v=${VERSION}`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)))]).catch(() => { delete puffer[n]; return null; });
function weg(zeit) { if (!spielt) return; const s = spielt; spielt = null; s.aus.gain.setTargetAtTime(0, ac.currentTime, zeit / 3); s.q.forEach(q => q.stop(ac.currentTime + zeit * 1.5)); }
async function an() {
  const n = stueck(); if (!ac || !soll || !(n in STUECKE)) return; if (spielt?.n === n) { nr++; return; } const ich = ++nr, p = await lade(n); if (!p || ich !== nr || !soll || stueck() !== n) return; weg(.8);
  const [dauer, ...b] = p, L = dauer[n], aus = ac.createGain(), t = ac.currentTime + .05; aus.gain.setValueAtTime(0, t); aus.gain.linearRampToValueAtTime(1, t + 1.2); aus.connect(bus.musik);
  const q = [], g = b.map((buf, i) => { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf; s.loop = true; s.loopStart = RAND / 2; s.loopEnd = RAND / 2 + L; v.gain.value = i ? 0 : 1; s.connect(v).connect(aus); s.start(t, RAND); q.push(s); return v; });
  spielt = { n, q, aus, voll: g[1], b, L, t }; uhr ||= setInterval(() => { fluss.v += (Math.max(fluss.min, fluss.ziel) - fluss.v) * .05; if (spielt) spielt.voll.gain.setTargetAtTime(Math.min(1, Math.max(0, (fluss.v - .3) / .45)), ac.currentTime, .6); }, 100);
}
/* the script names a mood; the player may fix one piece for everything or switch the music off */
export function spiele(name, sofort) { soll = !!name; if (name) stimmung = name; if (!soll) { nr++; if (ac) weg(sofort ? .25 : 1.5); } else an(); }
/* Somebody grabs the record: the music now playing is torn back and forth under the needle, then stops dead. */
const RISS = [[0, 1], [.1, .25], [.2, -4.2], [.3, -.4], [.38, 5], [.47, .3], [.55, -5.5], [.66, -.3], [.72, 3.4], [.95, 0]]; // time, speed of the record
export function kratzer() {
  const s = spielt; soll = false; nr++; if (!ac) return; const t = ac.currentTime + .01, sr = ac.sampleRate, D = RISS.at(-1)[0];
  if (s) {
    const n = D * sr | 0, B = ac.createBuffer(2, n, sr); let p = RAND / 2 + (Math.max(0, t - s.t) + RAND / 2) % s.L; const voll = s.voll.gain.value, tempo = new Float32Array(n);
    for (let i = 0, k = 0; i < n; i++) { const z = i / sr; while (k < RISS.length - 2 && z > RISS[k + 1][0]) k++; const [a, u] = RISS[k], [b, v] = RISS[k + 1]; tempo[i] = u + (v - u) * Math.min(1, (z - a) / (b - a)); }
    for (let c = 0; c < 2; c++) { const X = s.b.map(x => x.getChannelData(Math.min(c, x.numberOfChannels - 1))), aus = B.getChannelData(c); let q = p * sr; for (let i = 0; i < n; i++) { q += tempo[i]; const j = Math.min(X[0].length - 2, Math.max(0, q | 0)), f = q - Math.floor(q), an = X.map(x => x[j] + (x[j + 1] - x[j]) * f); aus[i] = (an[0] + an[1] * voll) * Math.min(1, Math.abs(tempo[i]) * 2) * 2; } }
    const g = ac.createBufferSource(); g.buffer = B; g.connect(bus.musik); g.start(t); spielt = null; s.aus.gain.cancelScheduledValues(t); s.aus.gain.setValueAtTime(1, t); s.aus.gain.linearRampToValueAtTime(0, t + .008); s.q.forEach(x => x.stop(t + .03));
  }
  for (const [z, f, f2, d] of [[.13, 900, 3400, .13], [.31, 3200, 800, .13], [.48, 800, 4200, .16], [.67, 2600, 500, .2]]) rausch(t + z, { f, f2, q: 2.2, a: .02, d, v: .3 }); // the needle itself
}
export function vorbereiten() { an(); }
export function waehleStueck(n) { wahl = gueltig(n); localStorage.setItem('ausreden:musik', wahl); if (wahl === 'aus') { nr++; if (ac) weg(.5); } else an(); }
