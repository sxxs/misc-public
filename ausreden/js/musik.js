// Sneaky jazz, composed as step tables. Layers come and go with the player's typing flow.
import { ac, bus, zupf, klang, rausch, mtof, saite } from './ton.js';

const _ = null;
/* Every bar has 8 eighths. bass: 4 quarter notes or 8 eighths. mel: [step, midi, length in eighths]. */
const STUECKE = {
  schleich: { bpm: 112, swing: .64, besen: 1, klang: 'klarinette',
    bass: [[38, 41, 45, 48], [50, 48, 47, 46], [43, 46, 50, 52], [45, 49, 52, 51], [50, 48, 47, 46], [46, 50, 53, 51], [45, 43, 40, 37], [38, 45, 38, 37]],
    akk: [[65, 69, 72], [65, 69, 71], [65, 67, 70, 76], [67, 70, 73], [65, 69, 72], [65, 68, 74], [67, 73, 76], [65, 69, 71]],
    mel: [[[1, 74, 1], [2, 73, 1], [3, 74, 2], [6, 69, 1]], [[1, 72, 1], [2, 71, 1], [3, 72, 1], [4, 77, 3]], [[0, 76, 1], [1, 74, 1], [3, 70, 1], [4, 67, 3]], [[1, 73, 1], [2, 76, 1], [3, 79, 1], [4, 77, 1], [5, 76, 2]], [[1, 74, 1], [2, 73, 1], [3, 74, 2], [6, 81, 1]], [[0, 80, 2], [3, 77, 1], [4, 74, 1], [5, 72, 1], [6, 70, 1]], [[1, 69, 1], [2, 73, 1], [3, 76, 1], [4, 79, 1], [6, 76, 1]], [[0, 74, 1], [3, 74, 1], [4, 62, 2]]] },
  tango: { bpm: 118, swing: .5, besen: 0, klang: 'geige', kasta: 1,
    bass: [[43, _, _, 43, 50, _, 46, _], [43, _, _, 43, 50, _, 42, _], [48, _, _, 48, 55, _, 51, _], [50, _, _, 50, 45, _, 42, _], [43, _, _, 43, 50, _, 46, _], [51, _, _, 51, 46, _, 43, _], [50, _, _, 50, 45, _, 42, _], [43, _, 50, _, 43, _, _, _]],
    akk: [[62, 67, 70], [62, 67, 70], [63, 67, 72], [60, 66, 69], [62, 67, 70], [63, 67, 70], [60, 66, 69], [62, 67, 70]],
    mel: [[[0, 79, 3], [3, 78, 1], [4, 79, 1], [5, 82, 1], [6, 81, 1], [7, 79, 1]], [[0, 74, 5]], [[0, 84, 3], [3, 82, 1], [4, 81, 1], [5, 82, 1], [6, 79, 1], [7, 75, 1]], [[0, 74, 3], [4, 78, 3]], [[0, 79, 3], [3, 78, 1], [4, 79, 1], [5, 82, 1], [6, 86, 2]], [[0, 87, 2], [2, 86, 1], [3, 82, 1], [4, 79, 3]], [[0, 78, 1], [1, 81, 1], [2, 84, 1], [3, 81, 1], [4, 78, 1], [5, 74, 1], [6, 72, 1], [7, 69, 1]], [[0, 67, 2], [2, 74, 2], [4, 67, 2]]] },
  polka: { bpm: 104, swing: .58, besen: 0, klang: 'fagott', blechdose: 1,
    bass: [[36, 43, 36, 43], [36, 43, 40, 38], [41, 48, 41, 45], [43, 38, 43, 47], [36, 43, 36, 43], [45, 40, 45, 40], [38, 45, 43, 38], [36, 43, 36, _]],
    akk: [[60, 64, 67], [60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 67], [60, 64, 69], [59, 62, 65], [60, 64, 67]],
    mel: [[[0, 55, 1], [2, 60, 1], [3, 59, 1], [4, 60, 1], [6, 64, 1]], [[0, 62, 1], [1, 60, 1], [2, 57, 1], [4, 55, 2]], [[0, 57, 1], [2, 60, 1], [3, 59, 1], [4, 60, 1], [6, 65, 1]], [[0, 64, 1], [1, 62, 1], [2, 59, 1], [4, 62, 2]], [[0, 55, 1], [2, 60, 1], [3, 59, 1], [4, 60, 1], [6, 67, 1]], [[0, 69, 2], [3, 67, 1], [4, 64, 1], [6, 60, 1]], [[0, 62, 1], [1, 63, 1], [2, 62, 1], [4, 59, 1], [5, 57, 1], [6, 55, 1]], [[0, 60, 1], [2, 55, 1], [4, 48, 2]]] },
  verhoer: { bpm: 126, swing: .56, besen: 1, tick: 1, klang: 'vibra',
    bass: [[40, _, 40, 40, 43, _, 46, 45], [40, _, 40, 40, 38, _, 39, _], [40, _, 40, 40, 43, _, 46, 45], [47, _, 46, _, 45, _, 42, _], [45, _, 45, 45, 48, _, 51, 50], [40, _, 40, 40, 38, _, 39, _], [48, _, 48, _, 47, _, 47, _], [40, _, 40, _, 47, _, 39, _]],
    akk: [[64, 67, 71], [64, 67, 71], [64, 67, 70], [63, 66, 69], [64, 69, 72], [64, 67, 71], [63, 66, 69], [64, 67, 71]],
    mel: [[[0, 76, 1], [3, 79, 1], [6, 78, 1]], [[1, 76, 1], [4, 71, 2]], [[0, 76, 1], [3, 82, 1], [6, 81, 1]], [[1, 78, 1], [4, 75, 2]], [[0, 81, 1], [3, 84, 1], [6, 83, 1]], [[1, 79, 1], [4, 76, 2]], [[0, 78, 1], [1, 81, 1], [2, 84, 1], [4, 83, 1], [6, 81, 1]], [[0, 79, 1], [2, 76, 1], [4, 64, 2]]] },
  traum: { bpm: 70, swing: .5, besen: 0, klang: 'vibra', leise: 1,
    bass: [[38, _, _, _], [36, _, _, _], [34, _, _, _], [33, _, _, _]], akk: [[65, 69, 76], [64, 67, 74], [62, 65, 72], [61, 67, 70]],
    mel: [[[0, 81, 4], [5, 76, 2]], [[0, 79, 4], [5, 74, 2]], [[0, 77, 4], [5, 72, 2]], [[0, 76, 3], [4, 73, 4]]] }
};
let stueck = null, naechst = null, schritt = 0, wann = 0, uhr = 0; export const fluss = { v: 0, ziel: 0, min: .25 };
export function grundton() { return stueck ? (STUECKE[stueck].akk[(schritt >> 3) % STUECKE[stueck].akk.length][0]) : 62; }
export function spiele(name, sofort) { if (!ac) { naechst = name; return; } if (!uhr) uhr = setInterval(tick, 25); if (sofort || !stueck || !name) { stueck = name; schritt = 0; wann = ac.currentTime + .06; naechst = null; } else if (name !== stueck) naechst = name; }
export function vorbereiten() { for (const k in STUECKE) STUECKE[k].bass.flat().forEach(m => m && saite(m)); if (naechst) spiele(naechst, true); }
function tick() {
  if (!ac || !stueck) return; fluss.v += (Math.max(fluss.min, fluss.ziel) - fluss.v) * .03; if (wann < ac.currentTime - .5) wann = ac.currentTime + .05;
  while (stueck && wann < ac.currentTime + .14) { spielSchritt(STUECKE[stueck], schritt, wann, fluss.v); const S = STUECKE[stueck], halb = 60 / S.bpm; wann += schritt % 2 ? halb * (1 - S.swing) : halb * S.swing; schritt++; if (schritt % 8 === 0 && naechst) { stueck = naechst; naechst = null; schritt = 0; } }
}
export function spielSchritt(S, i, t, f) {
  const n = S.bass.length, bar = (i >> 3) % n, s = i % 8, runde = (i >> 3) / n | 0, e = 30 / S.bpm, leise = S.leise ? .6 : 1;
  const b = S.bass[bar], m = b.length === 8 ? b[s] : s % 2 ? null : b[s >> 1];
  if (m) { zupf(m, t, .62 * leise, S.leise ? 1.7 : e * 1.7, bus.musik, 900); klang(t, { f: mtof(m), d: e * 1.5, v: .17 * leise, ziel: bus.musik }); }
  if (S.besen && f > .2) { const v = Math.min(1, f * 1.4); if (s % 2 === 0) rausch(t, { typ: 'highpass', f: 5200, a: .02, d: .1, v: (s % 4 === 2 ? .075 : .04) * v, x: .25, ziel: bus.musik }); else if (s === 3 || s === 7) rausch(t, { typ: 'highpass', f: 7000, d: .04, v: .05 * v, x: .25, ziel: bus.musik }); if (s === 4 && f > .5) klang(t, { f: 160, f2: 110, d: .07, v: .11, ziel: bus.musik }); }
  if (S.tick) { klang(t, { f: s % 2 ? 1900 : 2500, d: .014, v: .05, x: s % 2 ? .4 : -.4, ziel: bus.musik }); }
  if (S.kasta && f > .25 && [0, 3, 4, 6, 7].includes(s)) rausch(t, { f: 2600, q: 5, d: .025, v: .16, x: -.3, ziel: bus.musik });
  if (S.blechdose && f > .2 && s % 2) { klang(t, { typ: 'triangle', f: s === 3 ? 830 : 1240, d: .06, v: .07, x: .35, ziel: bus.musik }); rausch(t, { f: 3400, q: 6, d: .04, v: .1, x: .35, ziel: bus.musik }); }
  const A = S.akk[bar];
  if (f > .32 || S.leise) { // comping
    const da = S.kasta ? s === 0 || s === 3 || s === 6 : S.blechdose ? s % 4 === 2 : S.leise ? s === 0 : (bar % 2 ? s === 3 || s === 6 : s === 1 || s === 4);
    if (da) A.forEach((q, j) => S.kasta ? klang(t + j * .006, { typ: 'sawtooth', f: mtof(q), a: .008, d: .1, v: .035, cut: 1500, x: (j - 1) * .3, ziel: bus.musik }) : vibra(q, t + j * .012, (S.leise ? .07 : .055) * Math.min(1, f + .35), S.leise ? 2.4 : .7, (j - 1) * .35));
  }
  if (f > .5 || S.leise || runde % 2 === 1 && f > .3) for (const [st, note, len] of S.mel[bar % S.mel.length]) if (st === s) melodie(S.klang, note, t, len * e * .92, .75 + f * .35);
  if (f > .82 && !S.leise && s === 4 && bar % 2) A.forEach(q => klang(t, { typ: 'sawtooth', f: mtof(q), a: .02, d: .14, v: .04, cut: 2300, x: -.35, ziel: bus.musik }));
}
function vibra(m, t, v, d, x) { klang(t, { f: mtof(m), d, v, x, ziel: bus.musik }); klang(t, { f: mtof(m) * 4, d: d * .3, v: v * .22, x, ziel: bus.musik }); }
function melodie(art, m, t, d, v) {
  if (art === 'vibra') { vibra(m, t, .13 * v, Math.max(.6, d), .15); return; }
  const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(); const f = mtof(m), geige = art === 'geige', fag = art === 'fagott';
  o.type = geige || fag ? 'sawtooth' : 'square'; o.frequency.setValueAtTime(f * (geige ? .97 : .985), t); o.frequency.exponentialRampToValueAtTime(f, t + .045);
  l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(d > .3 ? f * .011 : 0, t + .3); l.connect(lg).connect(o.frequency);
  lp.type = 'lowpass'; lp.frequency.value = geige ? 2100 : fag ? 720 : 1250; lp.Q.value = fag ? 3 : .7; const p = (geige ? .075 : fag ? .2 : .1) * v;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + (geige ? .05 : .02)); g.gain.setValueAtTime(p, t + Math.max(.05, d * .7)); g.gain.exponentialRampToValueAtTime(.0001, t + d + .06);
  o.connect(lp).connect(g).connect(bus.musik); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1);
}
export { STUECKE };
