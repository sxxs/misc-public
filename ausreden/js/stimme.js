// Recorded voices of the supporting characters (rendered in advance, see werkzeug/stimmen). The hero stays silent: that is the player.
import { ac, bus } from './ton.js';
import { kennung } from './skript.js';
import { jetzt } from './uhr.js';
const VERSION = '0.10.0', puffer = {}; let da = null;
const liste = fetch('stimmen/liste.json?v=' + VERSION).then(r => r.json()).catch(() => []).then(l => { da = new Set(l); });
async function lade(id) { // keeps the bytes until there is an audio context to decode them
  const p = puffer[id] ??= { roh: fetch(`stimmen/${id}.mp3?v=${VERSION}`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null) };
  if (p.buf || !ac) return p; const roh = await p.roh; if (!roh || p.buf) return p; p.dec ??= ac.decodeAudioData(roh.slice(0)).then(b => { p.buf = b; p.kurve = kurve(b); }).catch(() => { }); await p.dec; return p;
}
export async function ladeSaetze(saetze) { await liste; for (const s of saetze) { const id = kennung(s.wer, s.text); if (da.has(id)) await lade(id); } }
/* loudness curve per 1/50 s for the lips, plus the share of speech already spoken for the letters */
function kurve(b) {
  const d = b.getChannelData(0), n = b.sampleRate / 50 | 0, L = []; let max = 0; for (let i = 0; i < d.length; i += n) { let q = 0; const e = Math.min(d.length, i + n); for (let k = i; k < e; k++) q += d[k] * d[k]; const v = Math.sqrt(q / (e - i)); L.push(v); max = Math.max(max, v); }
  const laut = L.map(v => v / (max || 1)), summe = []; let s = 0; laut.forEach(v => { if (v > .07) s++; summe.push(s); }); return { laut, anteil: summe.map(v => v / (s || 1)) };
}
let laeuft = null;
export function still() { if (!laeuft) return; const { q, g } = laeuft; laeuft = null; g.gain.setTargetAtTime(0, ac.currentTime, .025); try { q.stop(ac.currentTime + .15); } catch { } }
/* returns null if there is no recording, else { dauer, stand() -> {laut, anteil, fertig} } */
export async function sprich(wer, text, x = 0) {
  if (!ac) return null; await liste; const id = kennung(wer, text); if (!da.has(id)) return null; const p = await Promise.race([lade(id), new Promise(r => setTimeout(r, 1500))]); if (!p?.buf) return null;
  still(); const q = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(); q.buffer = p.buf; pan.pan.value = x; q.connect(g).connect(pan).connect(bus.stimme); q.start(); const t0 = jetzt(), spaet = Math.min(.4, ac.outputLatency || ac.baseLatency || 0); // lips wait for the loudspeaker, wireless ones are late
  laeuft = { q, g };
  return { dauer: p.buf.duration, stand() { const t = Math.max(0, (jetzt() - t0) / 1000 - spaet), i = Math.min(p.kurve.laut.length - 1, t * 50 | 0); return { laut: t < p.buf.duration ? p.kurve.laut[i] : 0, anteil: p.kurve.anteil[i], fertig: t >= p.buf.duration }; } };
}
