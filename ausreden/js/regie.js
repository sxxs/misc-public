// Direction: speech, performance of typed lines, curtain, title boards.
import * as B from './buehne.js';
import { fx, an, tuschRest } from './ton.js';
import { warte, nach } from './uhr.js';
import { sprich, still, klangfarbe } from './stimme.js';
import { name, lesen, schreiben } from './speicher.js';
import { paint, F, rnd } from './papier.js';
import { aufUeberspringen, status } from './tippen.js';
import { machPlatz } from './flaechen.js';
import { ZEILEN, TITEL } from './titel.js';
import { vertippe } from './vertipper.js';

const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
/* eile(true): somebody has left a board with Esc. The wait that is running and all that follow are over at once, until eile(false) */
let eilig = false, warten = null; export const eile = an => { eilig = an; if (an) warten?.(); };
const wartetAufTaste = ms => new Promise(r => { if (eilig) return r(); const ende = () => { halt(); aufUeberspringen(null); warten = null; status.weiter = false; r(); }, halt = nach(ms, ende); warten = ende; status.weiter = true; aufUeberspringen(ende); });
const NAMEN = { 'BRÖMMEL': 'Brömmel, Nachtwache', SCHACHT: 'Dr. von Schacht, Direktorin', KOWALKE: 'Kowalke, Hausmeister', AUDIOGUIDE: 'Audioguide', STATUE: 'Die echte Statue', IDA: 'Ida, sagt die Wahrheit', ZAHL: 'Herr Zahl, Lehrer', MAMA: 'Die echte Direktorin', MUTTER: 'Deine Mutter', DINO: 'Der Dino', FAHRGAST: 'Der Fahrgast', OPA: 'Opa', 'DRÜBEN': 'Drüben', LEHNE: 'Lehne, Lastwagen', KURZ: 'Kurz', 'BRÄUTIGAM': 'Der Bräutigam', SCHULE: 'Die Schule, am Telefon' };

/* where the right arm goes when nothing is performed: the receiver stays at the ear, the nose in the hand, the broom on the floor */
export const ruheArm = f => f.arm11 ? f.arm11 : f.hoerer.visible ? { armR: .95, foreR: 2.25 } : f.haelt ? { armR: .9, foreR: 1.35 } : f.besen.visible ? { armR: .5, foreR: .55 } : { armR: .12, foreR: -.12 };

/* what is spoken stands in curly quotation marks, what is written keeps the straight ones */
export const zeichen = t => t.replace(/"([^"]*)"/g, '„$1“');
/* from episode 5 on a tail that sticks out sideways ends beside the face, not on the glasses */
export const augenFrei = { an: false };
/* Episode 8: a voice without its head on the stage. fn returns the point on the screen the strip points at, or null while the figure itself is to be seen. x: where on the stage the others look, unten: the strip hangs below that point (heads in a hole of the ceiling), dumpf: through a pillow. Gone with every change of place */
const quellen = {}; export function quelle(wer, fn, o = {}) { if (fn) quellen[wer] = { fn, ...o }; else delete quellen[wer]; }
const herkunft = wer => { const q = quellen[wer], p = q?.fn(); return p ? { ...q, p } : null; };
/* they whisper: smaller strips, softer voices. Only the director stays as loud as ever */
const FLUESTERT = ['HELD', 'KOWALKE', 'MUTTER']; let fluestern = false; export function leise(an) { fluestern = an; for (const w of FLUESTERT) klangfarbe(w, an ? { v: .45 } : null); }
B.raeumer.add(() => { for (const k in quellen) delete quellen[k]; leise(false); klangfarbe(null); });
let blase = null, blaseWer = null;
export function stille(sofort) { machPlatz(false); if (!blase) return; const b = blase; blase = null; if (sofort) b.remove(); else { b.classList.add('weg'); setTimeout(() => b.remove(), 170); } }
function neueBlase(wer, text, art) { // art: 'dino', the audioguide reads out what the dinosaur has typed
  text = zeichen(text); const f = B.fig[wer], tel = f.amTelefon; stille(true); still(); machPlatz(true); const q = herkunft(wer), x = q ? q.p[0] : schirm(wer)[0], rechts = x > innerWidth * .52, b = el('div', 'zettel blase' + (rechts ? ' rechts' : '') + (wer === 'HELD' ? ' ich' : '') + (wer === 'AUDIOGUIDE' ? ' geraet' : '') + (art ? ' ' + art : '') + (tel ? ' telefon' : '') + (fluestern && FLUESTERT.includes(wer) ? ' leise' : '') + (q?.dumpf ? ' dumpf' : ''));
  if (wer !== 'HELD') { const w = el('span', 'wer'); w.textContent = (tel ? 'Dr. von Schacht, am Telefon' : NAMEN[wer] ?? wer) + (art === 'dino' ? ' (für den Dino)' : ''); b.append(w); }
  const p = el('div', 'p'); b.append(p); const sp = [...text].map(c => { const s = el('span', 'zu'); s.textContent = c; p.append(s); return s; }); b.append(el('span', 'zipfel'));
  $('#blasen').append(b); blase = b; blaseWer = wer; setzBlase(); return sp;
}
/* Like B.schirm, also for somebody who lies in bed (episode 10): there the whole figure is turned about its feet */
const schirm = (k, h = B.fig[k].kopfH) => { const f = B.fig[k], w = f.g.rotation.z, s = h * f.g.scale.y; return f.liegt ? B.punkt(f.Z.x - Math.sin(w) * s, f.Z.y + Math.cos(w) * s, f.g.position.z) : B.schirm(k, h); };
const liegend = k => { const f = B.fig[k], [x, y] = schirm(k, f.headY + .7), [, o] = B.punkt(f.Z.x, f.Z.y + f.g.scale.y, f.g.position.z), e = B.punkt(f.Z.x, f.Z.y, f.g.position.z)[1] - o; return { k, x, r: e * .8, haar: y - e * .72, stirn: y - e * .62, augen: y, kinn: y + e * .6 }; };
/* the head of a character on the screen: middle, half width, top of the hair, forehead, eyes, chin */
const kopf = k => { if (B.fig[k].liegt) return liegend(k); const f = B.fig[k], y = h => schirm(k, h)[1], h = f.headY; return { k, x: schirm(k)[0], r: (y(0) - y(1)) * .55, haar: y(f.scheitel ?? h + 1.3), stirn: y(h + 1.25), augen: y(h + .8), kinn: y(h) }; };
/* On the long street of act 2 only those count whom the picture shows */
const strasse = () => B.ortIst() === 'strasse', imBild = k => { const x = schirm(k)[0]; return x > -innerWidth * .06 && x < innerWidth * 1.06; };
/* also called after a change of shot, so that the strip never covers a face */
export function setzBlase() {
  if (!blase) return; const her = herkunft(blaseWer); if (her) return setzQuelle(blase, her); const b = blase, wer = blaseWer === 'FAHRGAST' ? 'FREMDER' : blaseWer /* one figure, two names */, [x] = schirm(wer), rechts = b.classList.contains('rechts'); b.style.maxWidth = ''; b.style.minWidth = 'min-content'; // a giant word may need more than the gap
  let y = innerHeight * .125; const off = innerWidth * .078;
  // keep the strip in the gap between speaker and the nearest other head that is tall enough to reach it
  const unten = y + b.offsetHeight + innerHeight * .03;
  const oben = k => schirm(k, B.fig[k].scheitel)[1], andere = Object.keys(B.fig).filter(k => k !== wer && B.fig[k].g.visible && k !== 'AUDIOGUIDE' && k !== 'KLASSE' && k !== 'ELTERN' && k !== 'IDA' && (B.fig[k].g.position.z > -.95 || strasse()) && (!strasse() || imBild(k)) && oben(k) < unten), rand = L => { const a = L.map(k => schirm(k)[0]); return rechts ? Math.max(0, ...a.filter(q => q < x)) + off : Math.min(innerWidth, ...a.filter(q => q > x)) - off; };
  let grenze = rand(andere); if (Math.abs((rechts ? x - off : x + off) - grenze) < innerWidth * .22) { y = innerHeight * .1; grenze = rand(andere.filter(k => oben(k) < oben(wer))); } // no room: rather over the hair of somebody smaller than over the speaker's own face
  let W = b.offsetWidth; const platz = Math.abs((rechts ? x - off : x + off) - grenze); if (W > platz && platz > innerWidth * .22) { b.style.maxWidth = platz + 'px'; W = b.offsetWidth; }
  let l = rechts ? x - off - W : Math.min(x + off, grenze - W); l = Math.max(innerWidth * .035, Math.min(innerWidth * .965 - W, l));
  const z = b.lastChild, em = parseFloat(getComputedStyle(b).fontSize), naeher = Object.keys(B.fig).some(k => { if (strasse() && !imBild(k)) return false; const t = l + Math.max(1.28 * em, Math.min(W - 1.28 * em, x - l)); return k !== wer && B.fig[k].g.visible && Math.abs(schirm(k)[0] - t) < Math.abs(x - t); });
  if (naeher && oben(wer) > y + b.offsetHeight + .5 * em) l = Math.max(innerWidth * .035, Math.min(innerWidth * .965 - W, rechts ? x - W + 1.9 * em : x - 1.9 * em)); // somebody else stands closer to the tail: right above the speaker's head then
  // how badly a strip would sit: covered faces and hair, a tail that ends nearer to somebody else. The tail hangs from the lower edge or, beside a tall head, sticks out sideways
  const ich = kopf(wer), leute = Object.keys(B.fig).filter(k => k !== wer && B.fig[k].g.visible && !['KLASSE', 'ELTERN'].includes(k) && (strasse() ? imBild(k) : Math.abs(B.fig[k].Z.x) < 7)).map(kopf).map(q => augenFrei.an && q.k === 'DINO' ? { ...q, r: q.r * 1.7, stirn: q.haar, schwer: 1.8 } : q), schutz = augenFrei.an ? (B.st.ort()?.schutz ?? []).map(([x0, x1, y0, y1, z, schwer = wer === 'KOWALKE' ? 5 : 1.5]) => { const [a, u] = B.punkt(x0, y0, z), [c, o] = B.punkt(x1, y1, z); return { x: (a + c) / 2, r: (c - a) / 2, o, u, schwer }; }) : [], deckt = (l, y, w, h, q, a, e) => Math.max(0, Math.min(l + w, q.x + q.r) - Math.max(l, q.x - q.r)) * Math.max(0, Math.min(y + h, e) - Math.max(y, a)) / (2 * q.r * Math.max(1, e - a));
  const weit = (q, s, t) => Math.hypot(Math.max(0, Math.abs(q.x - s) - q.r * .5), Math.max(0, q.haar - t, t - q.kinn)), enden = (l, y, w, h) => { const u = [[l + Math.max(1.28 * em, Math.min(w - 1.28 * em, x - l)), y + h + .85 * em, 0]], s = x < l ? -1 : x > l + w ? 1 : 0; if (s && ich.augen < y + h + 1.5 * em) u.push([s < 0 ? l - .85 * em : l + w + .85 * em, Math.max(y + .7 * em, Math.min(y + h - .45 * em, ich.augen)), s]); return u; };
  const maengel = (l, y, w, h, nurUnten) => { let n = deckt(l, y, w, h, ich, ich.stirn, ich.kinn) * 9 + deckt(l, y, w, h, ich, ich.haar, ich.stirn) * .9, best = null; for (const q of leute) n += deckt(l, y, w, h, q, q.stirn, q.kinn) * (augenFrei.an ? 7 : 4) * (q.schwer ?? 1) + deckt(l, y, w, h, q, q.haar, q.stirn) * (augenFrei.an ? 1.2 : .5); for (const q of schutz) n += deckt(l, y, w, h, q, q.o, q.u) * q.schwer; for (const e of enden(l, y, w, h)) { if (nurUnten && e[2]) continue; const d = weit(ich, e[0], e[1]), v = d / innerWidth * 6 + (augenFrei.an && e[2] ? Math.max(0, 1 - Math.abs(e[0] - ich.x) / ich.r) * 6 : 0) + (leute.some(q => d + 4 > weit(q, e[0], e[1]) * .8) ? 3 : 0); if (!best || v < best.v) best = { v, e }; } return { n: n + best.v, e: best.e }; };
  let h = b.offsetHeight, seite = 0, spitzeY = 0; const jetzig = maengel(l, y, W, h, true).n, hoch = h > innerHeight * .24; const ab = augenFrei.an ? .7 : 1.6, besser = augenFrei.an ? .4 : 1; if (jetzig > ab || hoch) { // the usual place is bad: look for the best one, also with other proportions
    let gut = null; const vorher = l, breite = b.style.maxWidth; for (const m of [b.style.maxWidth, ...augenFrei.an ? [innerWidth * .175 + 'px'] : [], innerWidth * .24 + 'px', innerWidth * .3 + 'px', innerWidth * .46 + 'px', innerWidth * .58 + 'px']) { b.style.maxWidth = m; const w = b.offsetWidth, hh = b.offsetHeight; const tief = (ich.haar - hh - 1.05 * em) / innerHeight; /* right above somebody small */ for (const yy of augenFrei.an && tief > .13 && tief < .45 ? [.1, .125, tief] : [.1, .125]) for (let i = 0; i <= 70; i++) { const ll = innerWidth * .035 + (innerWidth * .93 - w) * i / 70; if (yy === tief && leute.some(q => deckt(ll, innerHeight * yy, w, hh, q, q.stirn, q.kinn) > .04)) continue; const q = maengel(ll, innerHeight * yy, w, hh), n = q.n + Math.abs(ll - vorher) / innerWidth * .6 + hh / innerHeight * 3 + (augenFrei.an ? Math.max(0, hh / innerHeight - .24) * 25 : 0) /* no towers of six lines */; if (!gut || n < gut.n) gut = { n, l: ll, y: innerHeight * yy, m, e: q.e }; } }
    if (hoch || gut.n < jetzig - besser) { ({ l, y } = gut); [, spitzeY, seite] = gut.e; } b.style.maxWidth = hoch || gut.n < jetzig - besser ? gut.m : breite; W = b.offsetWidth; h = b.offsetHeight; // hardly better, as with a speaker outside the picture: stay
  }
  if (innerHeight > innerWidth && !seite) { // upright window: half the stage above the heads is empty, so the strip hangs right above the speaker, and beside the noses and the file of the interrogation
    const tief = Math.min(ich.haar, ...leute.filter(q => q.x + q.r > l && q.x - q.r < l + W).map(q => q.haar)) - h - 1.1 * em; if (tief > y) y = tief;
    for (const q of document.querySelectorAll('#stand > :not(.weg, .leer)')) { const r = q.getBoundingClientRect(); if (r.bottom > y - .7 * em && r.top < y + h && r.left < l + W + .5 * em && r.right > l) l = Math.max(innerWidth * .035, r.left - W - .5 * em); }
  }
  b.style.left = l + 'px'; b.style.top = y + 'px';
  // the tail points at the speaker, wherever the strip had to go
  if (seite) { Object.assign(z.style, { left: (seite < 0 ? -.85 : W / em - .15) * em + 'px', right: 'auto', width: '1em', height: '1.1em', bottom: 'auto', top: spitzeY - y - .55 * em + 'px', clipPath: seite < 0 ? 'polygon(100% 0, 100% 100%, 0 50%)' : 'polygon(0 0, 0 100%, 100% 50%)' }); return; }
  const spitze = Math.max(1.28 * em, Math.min(W - 1.28 * em, x - l)), links = spitze < W / 2;
  z.style.cssText = `right: auto; left: ${links ? spitze - .08 * em : spitze - 1.22 * em}px; clip-path: polygon(0 0, 100% 0, ${links ? 6 : 94}% 100%)`;
}
/* The strip of a voice that comes from a point. Every place on the stage is tried: no face and no hair covered, nothing of what `schutz` names, close to the point, the tail as short as possible */
function setzQuelle(b, { p: [px, py], unten, hinten, frei, nah, streng, r = 0 }) { // nah: the tail has to reach the point, somebody else might be standing right beside it.
 // streng: not even the edge of a face, the strip rather goes further away.
 // frei: gives more places to be left free, as in `schutz`. hinten: from behind the camera, the strip goes to the lower edge
  const W0 = innerWidth, H0 = innerHeight, em = parseFloat(getComputedStyle(b).fontSize), z = b.querySelector('.zipfel'), leute = Object.keys(B.fig).filter(k => B.fig[k].g.visible && !hinten).map(kopf).filter(q => q.x > -q.r && q.x < W0 + q.r), schutz = [...B.st.ort()?.schutz ?? [], ...frei?.() ?? []].map(([x0, x1, y0, y1, zz, schwer = 1.5]) => { const [a, u] = B.punkt(x0, y0, zz), [c, o] = B.punkt(x1, y1, zz); return { x: (a + c) / 2, r: (c - a) / 2, o, u, schwer }; });
  const deckt = (l, y, w, h, q, a, e) => Math.max(0, Math.min(l + w, q.x + q.r) - Math.max(l, q.x - q.r)) * Math.max(0, Math.min(y + h, e) - Math.max(y, a)) / (2 * q.r * Math.max(1, e - a)); b.style.minWidth = 'min-content'; let gut = null;
  for (const m of ['', W0 * .22 + 'px', W0 * .3 + 'px', W0 * .44 + 'px']) {
    b.style.maxWidth = m; const w = b.offsetWidth, h = b.offsetHeight, oben = unten ? Math.max(H0 * .1, py + r + .9 * em) : H0 * .115, tief = Math.max(oben, H0 * (hinten ? .93 : unten || nah ? .8 : .7) - h);
    for (let j = 0; j <= 14; j++) for (let i = 0; i <= 40; i++) {
      const l = W0 * .035 + (W0 * .93 - w) * i / 40, y = oben + (tief - oben) * j / 14, nx = Math.max(l, Math.min(l + w, px)), ny = Math.max(y, Math.min(y + h, py)), d = Math.hypot(px - nx, py - ny); let n = Math.max(0, d - r - .8 * em) / W0 * 7 + (d < r + .4 * em ? 6 : 0) + h / H0 * 2 + (h > H0 * .27 ? 2 : 0) + (nah && hinten !== true ? Math.max(0, d - r - 4.2 * em) / H0 * 30 : 0);
      for (const q of leute) { const g = deckt(l, y, w, h, q, q.stirn, q.kinn); n += g * 14 + (streng && g > .01 ? 4 : 0) + deckt(l, y, w, h, q, q.haar, q.stirn) * 2.5; } for (const q of schutz) n += deckt(l, y, w, h, q, q.o, q.u) * q.schwer; if (!gut || n < gut.n) gut = { n, l, y, m, w, h };
    }
  }
  b.style.maxWidth = gut.m; const { l, y, w, h } = gut; b.style.left = l + 'px'; b.style.top = y + 'px';
  // the tail: a triangle from the nearest edge towards the point, at most four letters long
  const hoch = py > y + h ? 1 : py < y ? -1 : 0, seite = hoch ? 0 : px < l ? -1 : 1, bx = hoch ? Math.max(1.5 * em, Math.min(w - 1.5 * em, px - l)) : seite < 0 ? .1 * em : w - .1 * em, by = hoch > 0 ? h - .1 * em : hoch < 0 ? .1 * em : Math.max(.9 * em, Math.min(h - .9 * em, py - y)); let dx = px - l - bx, dy = py - y - by; const L = Math.hypot(dx, dy) || 1, k = Math.min(1, Math.max(.7 * em, Math.min(4 * em, L - r - .15 * em)) / L); dx *= k; dy *= k;
  const P = [hoch ? [bx - .6 * em, by] : [bx, by - .5 * em], hoch ? [bx + .6 * em, by] : [bx, by + .5 * em], [bx + dx, by + dy]], X = P.map(q => q[0]), Y = P.map(q => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y), bw = Math.max(...X) - x0 || 1, bh = Math.max(...Y) - y0 || 1; z.style.cssText = `left: ${x0}px; top: ${y0}px; right: auto; bottom: auto; width: ${bw}px; height: ${bh}px; clip-path: polygon(${P.map(q => `${(q[0] - x0) / bw * 100}% ${(q[1] - y0) / bh * 100}%`).join(', ')})`;
}
const mag = (wer, ziel) => { const q = herkunft(wer), x = q?.x ?? B.fig[wer].Z.x; for (const k in B.fig) if (k !== wer && B.fig[k].g.visible) B.fig[k].setz({ lookX: Math.sign(x - B.fig[k].Z.x) || .3, ...(q?.blick === undefined || quellen[k] ? {} : { lookY: q.blick }) }); };

/* A supporting character speaks. The letters appear with the recording; without one they appear at reading pace. weiter: another spoken line follows, so leave time to read. */
export async function sag(wer, laune, roh, { weiter = false, kurz = false } = {}) {
  const rest = tuschRest(); if (rest > .05) await warte(rest); // never speak into the fanfare
  const text = roh.replaceAll('{NAME}', name()), f = B.fig[wer], dino = wer === 'AUDIOGUIDE' && laune === 'dino'; B.fig.AUDIOGUIDE.kralle(dino);
  if (dino) { stille(); let halt = false; aufUeberspringen(() => { halt = true; }); status.weiter = true; for (const k in B.fig) if (B.fig[k].g.visible && !k.startsWith('DINO')) B.fig[k].setz({ lookX: Math.sign(-6 - B.fig[k].Z.x) }); const D = B.fig.DINO.g.visible ? B.fig.DINO : B.fig.DINOKOPF; await D.tippt('kurz', () => halt); aufUeberspringen(null); status.weiter = false; } // first the claw, then the voice
  if (laune) B.laune(wer, laune); mag(wer); f.setz({ lookX: !f.amTelefon && f.Z.x > 1 ? -1 : 1 }); f.redet = true;
  const sp = neueBlase(wer, text, dino ? 'dino' : ''); let schnell = false; aufUeberspringen(() => { schnell = true; }); status.weiter = true; fx.papier(.5);
  const ton = await sprich(wer, roh, wer === 'HELD' ? .2 : -.2), stumm = (sp.length * 34 + 200) / 1000; let i = 0, zeit = 0, takt = 0, mund = 0;
  for (; ;) {
    const s = ton?.stand(), p = schnell ? 1 : ton ? s.anteil * 1.04 + .02 : zeit / stumm, bis = Math.min(sp.length, Math.ceil(p * sp.length)); for (; i < bis; i++) sp[i].className = '';
    if (schnell || (ton ? s.fertig : zeit >= stumm)) break; const c = text[Math.max(0, i - 1)], offen = ton ? s.laut > .13 : /[a-zäöüß]/i.test(c);
    if (zeit >= mund) { mund = zeit + .085; f.sagMund(offen ? B.mundFuer(c) : 'zu'); if (offen && ++takt % 4 === 1) f.impuls({ nod: .03, tilt: (Math.random() - .5) * .05, foreL: (Math.random() - .5) * .35 }); }
    await warte(.03); zeit += .03;
  }
  for (; i < sp.length; i++) sp[i].className = ''; f.sagMund('zu'); f.redet = false; aufUeberspringen(null); status.weiter = false; if (schnell) still();
  if (weiter) await wartetAufTaste(schnell ? 500 + text.length * 40 : kurz ? 250 : ton ? 650 : 650 + text.length * 40);
}
/* The hero performs what was typed, in the typed rhythm, compressed to about a second. */
export async function vortrag(text, iv, { laenge = 1350, gut = true, art = '' } = {}) {
  const f = B.fig.HELD; stille(true); const sp = neueBlase('HELD', text, art), sum = iv.reduce((a, b) => a + Math.min(b, 900), 0) || 1, k = Math.min(.55, laenge / sum); let ab = false; aufUeberspringen(() => { ab = true; }); status.weiter = true; mag('HELD');
  const voll = !!(f.beide?.visible && f.beide.parent); // both hands are holding something: they stay there
  f.setz({ ...(voll ? {} : f.hoerer.visible || f.besen.visible ? ruheArm(f) : { armR: 1.15, foreR: .75 }), ...(f.traegt || voll ? {} : { armL: -.75, foreL: -.5 }), lean: gut ? -.03 : .06, lookX: -1, lookY: .1, browA: gut ? -.08 : .4, browY: .12, lid: gut ? .22 : 0 });
  for (let i = 0; i < sp.length; i++) { sp[i].className = ''; if (ab) continue; const c = text[i]; if (/[a-zäöüß]/i.test(c)) { f.sagMund(B.mundFuer(c)); f.impuls({ nod: .02 }); } else f.sagMund('zu'); await warte(Math.min(900, iv[i] ?? 60) * k / 1000); }
  f.sagMund(gut ? 'grins' : 'zu'); if (!ab) await warte(.32); aufUeberspringen(null); status.weiter = false; f.setz({ ...(voll ? {} : ruheArm(f)), ...(f.traegt || voll ? {} : { armL: -.12, foreL: .12 }), lean: 0, browA: .1, browY: 0, lid: .1 });
}

/* ---------- curtain and frame ---------- */
function malVorhang(c, spiegel) {
  const W = c.width = 700, H = c.height = 900, g = c.getContext('2d'); if (spiegel) { g.translate(W, 0); g.scale(-1, 1); }
  g.fillStyle = '#a81f27'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W - 16, 0); for (let y = 0; y <= H; y += 30) g.lineTo(W - 16 + Math.sin(y * .012) * 7 + (Math.random() - .5) * 3, y); g.lineTo(0, H); g.fill(); g.save(); g.clip();
  for (let x = -20; x < W; x += 78) { const l = g.createLinearGradient(x, 0, x + 78, 0); l.addColorStop(0, 'rgba(30,0,20,.62)'); l.addColorStop(.28, 'rgba(60,0,20,.1)'); l.addColorStop(.52, 'rgba(255,150,110,.36)'); l.addColorStop(.75, 'rgba(60,0,20,.12)'); l.addColorStop(1, 'rgba(30,0,20,.62)'); g.fillStyle = l; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 78, 0); g.quadraticCurveTo(x + 92, H * .5, x + 78, H); g.lineTo(x, H); g.quadraticCurveTo(x + 14, H * .5, x, 0); g.fill(); }
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(15,0,20,.6)'); v.addColorStop(.3, 'transparent'); v.addColorStop(1, 'rgba(15,0,20,.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore();
  g.strokeStyle = '#d99a1c'; g.lineWidth = 9; g.beginPath(); for (let y = 0; y <= H; y += 30) g.lineTo(W - 20 + Math.sin(y * .012) * 7, y); g.stroke();
}
function malRahmen() { // valance on top, narrow drapes left and right, floorboard edge
  const c = $('#rahmen'), W = c.width = innerWidth * Math.min(2, devicePixelRatio), H = c.height = innerHeight * Math.min(2, devicePixelRatio), g = c.getContext('2d'), h = H * .062, n = Math.max(9, Math.round(W / (H * .15)));
  const bogen = (dy, col, tief) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, h * .6 + dy); for (let i = n; i > 0; i--) { const x = i * W / n; g.quadraticCurveTo(x - W / n / 2, h * tief + dy, x - W / n, h * .6 + dy); } g.fill(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = H * .025; g.shadowOffsetY = H * .012; bogen(h * .07, '#d99a1c', 1.45); g.restore(); bogen(0, '#a81f27', 1.4);
  g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < n; i++) { const x = i * W / n, l = g.createLinearGradient(x, 0, x + W / n, 0); l.addColorStop(0, 'rgba(25,0,20,.55)'); l.addColorStop(.5, 'rgba(255,150,110,.2)'); l.addColorStop(1, 'rgba(25,0,20,.55)'); g.fillStyle = l; g.fillRect(x, 0, W / n, h * .98); } g.restore();
  for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = H * .03; const w = W * .024; g.fillStyle = '#8d1822'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 1.25, 0); g.bezierCurveTo(w * 1.2, H * .4, w * .5, H * .55, w * .62, H * .62); g.bezierCurveTo(w * .8, H * .75, w * 1.1, H * .85, w * 1.15, H); g.lineTo(0, H); g.fill(); g.shadowBlur = 0; g.fillStyle = '#d99a1c'; g.fillRect(0, H * .605, w * .68, H * .016); g.strokeStyle = 'rgba(25,0,20,.5)'; g.lineWidth = w * .14; for (const k of [.3, .65]) { g.beginPath(); g.moveTo(w * k * 1.2, 0); g.bezierCurveTo(w * k * 1.1, H * .4, w * k * .5, H * .55, w * k * .6, H * .62); g.bezierCurveTo(w * k * .8, H * .75, w * k, H * .85, w * k * 1.1, H); g.stroke(); } g.restore(); }
  bogen(0, 'rgba(0,0,0,0)', 1.4);
}
export function einrichten() {
  malVorhang($('#vorhang .links')); malVorhang($('#vorhang .rechts'), true); malRahmen(); addEventListener('resize', malRahmen); addEventListener('resize', () => { for (const ms of [50, 400]) setTimeout(setzBlase, ms); }); // the camera comes first
  const k = document.createElement('canvas'); k.width = k.height = 180; const g = k.getContext('2d'), im = g.createImageData(180, 180); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); $('#korn').style.backgroundImage = `url(${k.toDataURL()})`;
}
export async function vorhang(auf, sofort) { const v = $('#vorhang'); if (v.classList.contains('auf') === auf) return; if (!auf) stille(); v.classList.toggle('sofort', !!sofort); v.classList.toggle('auf', auf); if (sofort) return; if (an()) fx.vorhang(); await warte(auf ? .75 : 1.05); }

/* ---------- boards ---------- */
export function tafel(...kinder) { $('#tafel').replaceChildren(...kinder); }
const FARB = [F.rot, F.gelb, '#2f7f86', F.creme, '#e98fae', F.gelb, F.rot, '#7fb0a0'];
function buchstabe(b, i) { // one paper letter; i: decides the colour
  const cg = document.createElement('canvas').getContext('2d'), f = FARB[i % 8]; cg.font = '92px Bowlby'; const bw = cg.measureText(b).width / 100 + .22, c = paint(bw, 1.2, k => { k.g.font = '.92px Bowlby'; const w = k.g.measureText(b).width / 2; k.cut([[-w - .055, .1], [w + .06, .06], [w + .035, 1.06], [-w - .035, 1.1]], f, { edge: .035 }); k.text(b, .02, .235, .92, 'rgba(0,0,0,.28)'); k.text(b, 0, .26, .92, f === F.creme || f === F.gelb ? F.tusche : F.creme); }, 260);
  c.style.rotate = (rnd() * 7 - 3.5) + 'deg'; const h = el('span', 'faden'); h.append(c); h.breit = bw; return h;
}
let vertippt = false; export const nochmalVertippen = () => { vertippt = false; }; /* for rehearsals */ const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');
/* The title in hanging letters, one row per entry. gag: once per page load one letter is a slip of the finger at first; it falls and the right one is lowered.
   Afterwards the element knows `falsch` (the letter that belongs there, while the wrong one hangs) and `richtig()` (puts it right at once) */
export function schriftzug(zeilen = ZEILEN, { gag = false } = {}) {
  const t = el('div', 'titel'), S = {}; t.setAttribute('role', 'img'); t.setAttribute('aria-label', TITEL); if (typeof zeilen === 'string') zeilen = [zeilen]; let n = 0;
  zeilen.forEach((z, y) => { const r = el('div', 'reihe'); [...z].forEach((b, i) => { if (b === ' ') { r.append(el('span', 'luft' + (z.slice(0, i) === ZEILEN[0] ? ' ende' : ''))); return; } const s = S[y + '-' + i] = el('span', 'bst'), h = buchstabe(b, n); s.style.width = h.breit + 'em'; s.style.setProperty('--s', ((n % 2 ? 1 : -1) * (7 + rnd() * 9)) + 'deg'); s.style.animationDelay = n * .05 + 's'; s.farbe = n++; s.append(h); r.append(s); }); t.append(r); });
  const v = gag && !vertippt && !RUHIG.matches && vertippe(zeilen, lesen('ausreden:vertippt')); if (!v) return t; vertippt = true; schreiben('ausreden:vertippt', v.ort);
  const s = S[v.ort], h = buchstabe(v.ist, s.farbe); h.classList.add('schief'); h.style.setProperty('--b', h.breit + 'em'); const breit = s.style.width; s.style.width = Math.max(h.breit, parseFloat(breit)) + 'em'; s.replaceChildren(h); t.falsch = v.soll;
  t.richtig = selbst => { if (!t.falsch || !t.isConnected) return; t.falsch = null; h.classList.add('faellt'); if (selbst) fx.griff('stempel', 3); else fx.papier(.6); const neu = buchstabe(v.soll, s.farbe); neu.classList.add('kommt'); if (selbst) neu.classList.add('schnell'); s.style.width = breit; s.append(neu); setTimeout(() => { if (t.isConnected) fx.klatsch(); }, selbst ? 160 : 760); setTimeout(() => h.remove(), 1000); };
  nach(2700, () => t.richtig()); return t; // it hangs still after about a second
}
export function unterzeile(klein, gross, ohne) { const z = el('div', 'zettel unter' + (ohne ? ' ohne' : '')), p = el('div', 'p'); if (klein) { const s = el('small'); s.textContent = klein; p.append(s); } p.append(gross); z.append(p); return z; }
export async function titelBild(name, klein, gross) {
  const n = el('div', 'name-in'); n.textContent = `${name} in:`; const t = schriftzug(); tafel(n, t, unterzeile(klein, gross)); for (let i = 0; i < 9; i++) setTimeout(() => fx.klatsch(), 420 + i * 60); setTimeout(() => fx.tusch(), 1050);
  await warte(.6); await wartetAufTaste(4300); t.classList.add('weg'); fx.wusch(1); await warte(.55); tafel();
}
/* what was just made up is now a brass plate on the wall */
export async function schild(text) { const z = el('div', 'messing'), p = el('div', 'p'); p.textContent = text; z.append(el('small', '', 'MUSEUM FÜR FAST ALLES'), p); tafel(z); fx.rums(); fx.stempel(); await wartetAufTaste(2300); z.classList.add('weg'); await warte(.25); tafel(); }
export async function zwischentitel(klein, gross, ms = 1700) { const u = unterzeile(klein, gross, true); if (gross.length > 40) u.classList.add('lang'); tafel(u); await wartetAufTaste(ms); tafel(); }
export { wartetAufTaste, warte, el };
