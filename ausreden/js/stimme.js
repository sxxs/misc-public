// Recorded voices of the supporting characters (rendered in advance, see werkzeug/stimmen). The hero stays silent: that is the player.
import { ac, bus, MEDIEN } from './ton.js';
import { kennung } from './skript.js';
import { jetzt } from './uhr.js';
// The list grows with every new sentence, so it is asked for again each time: with ?v= the browser keeps it for a year, and whoever had played before did not hear the new sentences
const puffer = {}, hole = (pfad, s) => fetch(`stimmen/${pfad}${pfad === 'liste.json' ? '' : '?v=' + MEDIEN}`, { cache: pfad === 'liste.json' ? 'no-cache' : 'default', signal: AbortSignal.timeout?.(s * 1000) }).then(r => { if (!r.ok) throw Error(r.status); return r; }); let da = null;
const holListe = () => hole('liste.json', 10).then(r => r.json()).then(l => { da = new Set(l); }), liste = holListe().catch(() => new Promise(r => setTimeout(r, 1000)).then(holListe)).catch(() => { da = new Set(); }); // tried again once
async function lade(id) { // keeps the bytes until there is an audio context to decode them. What failed is forgotten, so the next time asks again
  const weg = () => { delete puffer[id]; return null; }, p = puffer[id] ??= { roh: hole(id + '.mp3', 20).then(r => r.arrayBuffer()).catch(weg) };
  if (p.buf || !ac) return p; const roh = await p.roh; if (!roh || p.buf) return p; p.dec ??= ac.decodeAudioData(roh.slice(0)).then(b => { p.buf = b; p.kurve = kurve(b); }).catch(weg); await p.dec; return p;
}
export async function ladeSaetze(saetze) { await liste; for (const s of saetze) { const id = kennung(s.wer, s.text); if (da.has(id)) await lade(id); } }
/* loudness curve per 1/50 s for the lips, plus the share of speech already spoken for the letters */
function kurve(b) {
  const d = b.getChannelData(0), n = b.sampleRate / 50 | 0, L = []; let max = 0; for (let i = 0; i < d.length; i += n) { let q = 0; const e = Math.min(d.length, i + n); for (let k = i; k < e; k++) q += d[k] * d[k]; const v = Math.sqrt(q / (e - i)); L.push(v); max = Math.max(max, v); }
  const laut = L.map(v => v / (max || 1)), summe = []; let s = 0; laut.forEach(v => { if (v > .07) s++; summe.push(s); }); return { laut, anteil: summe.map(v => v / (s || 1)) };
}
let laeuft = null;
export function still() { if (!laeuft) return; const { q, g } = laeuft; laeuft = null; g.gain.setTargetAtTime(0, ac.currentTime, .025); try { q.stop(ac.currentTime + .15); } catch { } }
/* A voice may keep the play waiting for a moment, list and recording together, and less for the list, which has been on its way since the page was loaded. Once that was in vain the next lines hardly wait at all, until one arrives in time again */
const GEDULD = 1500; let geduld = GEDULD;
async function rechtzeitig(wer, text) {
  let uhr; const zuSpaet = new Promise(r => { uhr = setTimeout(r, da ? geduld : Math.min(geduld, 900), 'spaet'); }), p = await Promise.race([liste.then(() => { const id = kennung(wer, text); return da.has(id) ? lade(id) : null; }), zuSpaet]); clearTimeout(uhr);
  if (p === 'spaet') geduld = 200; else if (p?.buf) { geduld = GEDULD; return p; } return null;
}
/* how a voice sounds until the next change of place: v its volume, tief a low-pass in Hz (through a pillow), hoch a high-pass (out of a radio). null: as recorded */
const farbe = {}; export function klangfarbe(wer, o) { if (o) farbe[wer] = { ...farbe[wer], ...o }; else if (wer) delete farbe[wer]; else for (const k in farbe) delete farbe[k]; }
export const klang = wer => farbe[wer] ?? null; // for the test: how somebody sounds just now
/* returns null if there is no recording, else { dauer, stand() -> {laut, anteil, fertig} } */
export async function sprich(wer, text, x = 0) {
  if (!ac) return null; const p = await rechtzeitig(wer, text); if (!p) return null;
  still(); const q = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(); q.buffer = p.buf; pan.pan.value = x; const { v = 1, tief, hoch } = farbe[wer] ?? {}; g.gain.value = v; let ende = q.connect(g); if (tief) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tief; lp.Q.value = .5; ende = ende.connect(lp); } if (hoch) { const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = hoch; hp.Q.value = .9; ende = ende.connect(hp); } ende.connect(pan).connect(bus.stimme); q.start(); const t0 = jetzt(), spaet = Math.min(.4, ac.outputLatency || ac.baseLatency || 0); // lips wait for the loudspeaker, wireless ones are late
  laeuft = { q, g };
  return { dauer: p.buf.duration, stand() { const t = Math.max(0, (jetzt() - t0) / 1000 - spaet), i = Math.min(p.kurve.laut.length - 1, t * 50 | 0); return { laut: t < p.buf.duration ? p.kurve.laut[i] : 0, anteil: p.kurve.anteil[i], fertig: t >= p.buf.duration }; } };
}
