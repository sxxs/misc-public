// Episode 5: what the hero writes on. A brass sign, a white card and official forms, held up in front of the lens, so that the stage goes on behind them.
// The text stands there exactly as typed, letter by letter, with straight quotation marks.
import * as T from 'three';
import { card, paint, put, gruppe, F, reseed } from './papier.js';

const D = 4, HOCH = 2 * D * Math.tan(15 * Math.PI / 180); // distance from the lens, height of the picture there
const OBEN = HOCH * .425, UNTEN = -HOCH * .235; // free between the valance and the strip with the typed line
const GRUEN = '#6b5c3c', TINTE = '#1f3570', LINIE = '#b3a176';
let C, traeger, dunkel, blatt, plakat, besen, holz, da = null, wer = null, hoehe = 0, hoeheZ = 0, platz = 0, platzZ = 0, roll = 0;
/* Everything that is written. Emptied with every change of place */
const Z = {}; const leer = () => Object.assign(Z, { form: null, zeilen: [], stempel: [], name: '', zustand: 'aus', wort: '', frei: 99, weiss: '', haengt: false, zustandDavor: null, eigen: {} });
leer();

/* ---------- forms: questions already printed, n ruled lines for each answer ---------- */
const FORM = {
  antrag: { kopf: ['ANTRAG AUF ENTFERNUNG EINES WORTES'], gross: .112, nr: '14 c', felder: [['Stimmt das Wort?', 1], ['Grund:', 1]], feld: 1, fuss: 'Gilt nur mit Stempel.' },
  aussage: { kopf: ['AUSSAGE DER DIREKTORIN'], nr: '7', felder: [['Ist der Dino ausgestorben?', 2], ['', 2], ['', 2], ['Nachträge:', 1]], stempel: [['AMTLICH', .98, 2, -.1, .16], ['AMTLICH', .8, 3, .2]], hand: '#7b2a5c', fuss: 'Gilt nur mit Stempel.' },
  protokoll: { kopf: ['VERHÖR'], nr: '66', felder: [['', 1], ['Waren Sie es?', 1], ['Warum fallen Sie?', 1], ['Wer macht das wieder zu?', 1]], stempel: [['AMTLICH', 1.02, 2, -.14]], hand: '#c7b38c', fuss: 'Gilt nur mit Stempel.' },
  rueckseite: { kopf: ['ANTRAG, RÜCKSEITE'], nr: '14 c', felder: [['Ort:', 1], ['Zustand des Dinos:', 1]], stempel: [['GILT', 1.0, 1, -.1, -.38], ['ERLEDIGT', .72, 1, .06, .04]], hand: '#c7b38c', feld: 1, fuss: 'Bitte gut überlegen. Es wird so gemacht.' },
  fuss: { kopf: ['FUSSKONTROLLE'], nr: '2 F', felder: [['', 1], ['', 1], ['Bemerkungen:', 1]], fuss: 'Bitte vorher die Schuhe ausziehen.' }, // episode 7
  blatt: { kopf: ['ARBEITSBLATT'], schule: true, felder: [['1. Was hat er früher gefressen?', 1], ['2. DINOSAURIER (                         )', 0]] }
};
const B = 3.3, RAND = .22, GR = .15, ZL = .205, PX = 430; // width, margin, size of the ink, line height
function plan(art) { // where everything stands, from the top edge downwards
  const f = FORM[art]; let y = .3 + f.kopf.length * .175 + (f.schule ? .1 : 0); const felder = f.felder.map(([frage, n]) => { if (frage) y += .17; const q = { frage, yf: y, n, y: [] }; for (let i = 0; i < n; i++) { y += i ? ZL : .2; q.y.push(y); } y += frage || n > 1 ? .1 : .06; return q; }); return { ...f, felder, h: Math.max(1.3, y + .22) };
}
const breit = (g, t) => g.measureText(t).width;
/* the lines a text will need when it is complete: words never jump while they are typed */
export function brich(g, text, w) { const L = ['']; for (const wort of text.split(/(?<= )/)) { if (L.at(-1) && breit(g, L.at(-1) + wort.trimEnd()) > w) L.push(''); L[L.length - 1] += wort; } return L; }
function malBlatt() {
  if (!Z.form) return; const p = plan(Z.form), g = blatt.g; let grund = blatt.grund[Z.form];
  if (!grund) { reseed(77); grund = blatt.grund[Z.form] = paint(B, p.h, k => {
    const Y = y => p.h - y, W = B / 2, papier = p.schule ? '#fffaf0' : '#f3ecd6'; k.cut([[-W + .03, .03], [W - .04, .05], [W - .03, p.h - .03], [-W + .05, p.h - .04]], papier, { edge: .03, shade: .1, jit: .02 });
    if (p.schule) { for (let y = .1; y < p.h; y += .115) k.line([[-W + .05, y], [W - .05, y]], 'rgba(120,160,210,.2)', .006); for (let x = -W + .15; x < W; x += .115) k.line([[x, .05], [x, p.h - .05]], 'rgba(120,160,210,.2)', .006); k.line([[-W + RAND - .07, .05], [-W + RAND - .07, p.h - .05]], 'rgba(224,64,43,.4)', .009); }
    else { k.flat(-W + RAND, Y(.13), B - 2 * RAND, .012, GRUEN); k.text('MUSEUM FÜR FAST ALLES', -W + RAND, Y(.105), .06, GRUEN, 'Atkinson', 'left'); k.text('Formular ' + p.nr, W - RAND, Y(.105), .06, GRUEN, 'Atkinson', 'right'); k.text(p.fuss, -W + RAND, .1, .06, GRUEN, 'Atkinson', 'left'); }
    p.kopf.forEach((t, i) => k.text(t, -W + RAND, Y(.31 + i * .175 + (p.schule ? .02 : 0)), p.gross ?? .15, F.tusche, 'Bowlby', 'left'));
    if (p.schule) { // a dinosaur drawn by a teacher
      const s = GRUEN; k.g.save(); k.g.translate(W - .82, Y(.78)); k.g.scale(.36, .36); for (const q of [[[-1.3, .5], [-.7, .2], [-.4, .5], [.2, .6], [.5, 1.2], [.9, 1.3], [1.1, 1.05], [.75, .95], [.5, .3], [.2, .1], [.15, -.4]], [[-.3, .1], [-.3, -.4]], [[-1.3, .5], [-.8, -.05], [-.3, .05], [.1, .05]]]) k.line(q, s, .05); k.dot(.82, 1.14, .04, s); k.g.restore();
    }
    for (const q of p.felder) { if (q.frage) k.text(q.frage, -W + RAND, Y(q.yf), q.n ? .105 : .14, q.n ? GRUEN : F.tusche, 'Atkinson', 'left'); for (const y of q.y) { const kurz = p.feld && y < p.felder.at(-1).y.at(-1) - .2 && y > p.felder.at(-1).y.at(-1) - .7; k.line([[-W + RAND, Y(y + .04)], [W - RAND - (kurz ? .92 : 0), Y(y + .04)]], LINIE, .009); } } // it ends before the box for the stamp
    if (p.feld) { const y = p.felder.at(-1).y.at(-1); k.g.setLineDash([.05, .04]); k.g.strokeStyle = LINIE; k.g.lineWidth = .012; k.g.strokeRect(W - RAND - .86, Y(y - .2) + .03, .86, .4); k.g.setLineDash([]); k.text('Stempel', W - RAND - .43, Y(y - .2) + .2, .07, LINIE, 'Atkinson'); }
  }, PX); }
  if (blatt.art !== Z.form) { blatt.art = Z.form; blatt.c.width = grund.width; blatt.c.height = grund.height; blatt.t.dispose(); blatt.m.scale.y = p.h; blatt.schatten.scale.y = p.h; blatt.h = p.h; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, blatt.c.width, blatt.c.height); g.drawImage(grund, 0, 0); g.setTransform(PX, 0, 0, PX, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  if (p.schule) { g.font = `700 .1px Atkinson`; g.fillStyle = GRUEN; g.fillText('Name:', 1.62, .33); g.fillStyle = TINTE; g.font = `700 .13px Atkinson`; g.fillText(Z.name, 1.95, .33); }
  let mitte = null; Z.zeilen.forEach((z, i) => {
    const q = p.felder[i]; if (!q?.n) return; let s = GR; g.font = `700 ${s}px Atkinson`; let L = brich(g, z.text, B - 2 * RAND); while (L.length > q.n || L.some(t => breit(g, t.trimEnd()) > B - 2 * RAND)) { s -= .004; g.font = `700 ${s}px Atkinson`; L = brich(g, z.text, B - 2 * RAND); }
    g.fillStyle = TINTE; let rest = z.n; L.forEach((t, j) => { const u = t.slice(0, Math.max(0, rest)); g.fillText(u, RAND, q.y[j]); if (rest >= 0 && rest <= t.length && z.n < z.text.length && (rest < t.length || j === L.length - 1)) { g.fillStyle = F.rot; g.fillRect(RAND + breit(g, u) + .012, q.y[j] + .012, .085, .02); g.fillStyle = TINTE; } rest -= t.length; }); mitte = (q.y[0] + q.y.at(-1)) / 2;
  });
  for (const [t, x, i, r, dy = 0] of Z.stempel) { const q = p.felder[i], y = (q.y[0] + q.y.at(-1)) / 2 - .06 + dy; abdruck(g, t, x + B / 2, y, r); mitte = y; }
  blatt.t.needsUpdate = true; const n = Z.zeilen.length; if (mitte === null || !n) mitte = 0; blatt.mitte = mitte;
}
let abdrucke = {};
function abdruck(g, t, x, y, r) { // red ink, a little worn
  const c = abdrucke[t] ??= (() => { const c = document.createElement('canvas'), q = c.getContext('2d'), s = 100; q.font = `${s}px Bowlby`; const w = q.measureText(t).width; c.width = w + 90; c.height = 190; q.font = `${s}px Bowlby`; q.strokeStyle = q.fillStyle = '#d5301f'; q.lineWidth = 13; q.beginPath(); q.roundRect(10, 10, c.width - 20, 170, 16); q.stroke(); q.lineWidth = 4; q.beginPath(); q.roundRect(26, 26, c.width - 52, 138, 9); q.stroke(); q.fillText(t, 45, 131); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { q.globalAlpha = .2 + Math.random() * .7; q.beginPath(); q.ellipse(Math.random() * c.width, Math.random() * 190, 1 + Math.random() * 4, 1 + Math.random() * 2.4, Math.random() * 3, 0, 7); q.fill(); } return c; })();
  const h = .36, w = c.width / c.height * h; g.save(); g.translate(x, y); g.rotate(r); g.globalAlpha = .84; g.globalCompositeOperation = 'multiply'; g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
}

/* ---------- the brass sign and the white card, drawn once and shown both large and small ---------- */
const MB = 3.25, MH = 1.3, WB = 3.15, WH = 1.3; let messing, karte;
const flach = (w, h, px) => { const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, px, w, h }; };
const WORT = '(ausgestorben)', NEU = '(NUR KURZ WEG)';
function malMessing() {
  const { g, c, px } = messing; messing.grund ??= (reseed(5), paint(MB, MH, k => {
    k.cut([[-MB / 2 + .05, .05], [MB / 2 - .05, .05], [MB / 2 - .05, MH - .05], [-MB / 2 + .05, MH - .05]], '#dda733', { edge: .04, jit: .015, shade: .34 }); const G = k.g; G.strokeStyle = '#8a5f12'; G.lineWidth = .016; G.strokeRect(-MB / 2 + .13, .13, MB - .26, MH - .26); G.strokeStyle = 'rgba(255,240,190,.65)'; G.lineWidth = .01; G.strokeRect(-MB / 2 + .145, .115, MB - .26, MH - .26);
    G.strokeStyle = 'rgba(255,246,205,.13)'; G.lineWidth = .06; for (const x of [-1.2, -.95, .55, .8, 1.3]) { G.beginPath(); G.moveTo(x - .2, .1); G.lineTo(x + .25, MH - .1); G.stroke(); }
    for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const X = x * (MB / 2 - .215), Y = y ? MH - .215 : .215; k.dot(X, Y, .045, '#8a5f12'); k.dot(X - .005, Y + .006, .036, '#f0cb6a'); k.line([[X - .02, Y - .02], [X + .02, Y + .02]], '#7a5310', .01); } const s = .335; k.text('DINOSAURIER', .012, .724, s, 'rgba(255,240,190,.6)'); k.text('DINOSAURIER', 0, .735, s, '#4a2f08');
  }, px));
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(messing.grund, 0, 0); g.setTransform(px, 0, 0, px, 0, 0); g.textBaseline = 'alphabetic'; const y = 1.0, M = MB / 2;
  const tief = (t, x, yy, a = 'center') => { g.textAlign = a; g.fillStyle = 'rgba(255,240,190,.6)'; g.fillText(t, x + .009, yy + .011); g.fillStyle = '#4a2f08'; g.fillText(t, x, yy); };
  if (Z.wort === WORT) { g.font = '700 .27px Atkinson'; tief(WORT, M, y); messing.w = breit(g, WORT); messing.x0 = M - messing.w / 2; }
  else if (Z.wort === '') { g.font = '700 .3px Atkinson'; tief('(', M - .98, y + .01); tief(')', M + .98, y + .01); }
  else { g.font = '700 .3px Atkinson'; tief('(', M - .98, y + .01); tief(')', M + .98, y + .01); // freshly painted. Kowalke did not measure first: the G just fits in
    g.fillStyle = '#b3271a'; let x = M - .9; for (const [t, s] of [['NUR KURZ W', .235], ['E', .2], ['G', .15]]) { g.font = `${s}px Bowlby`; g.textAlign = 'left'; const b = breit(g, t); g.save(); if (t === 'G') { g.translate(x + .005, y - .012); g.scale(Math.min(1, (M + .925 - x) / b), 1.25); g.fillText(t, 0, 0); } else { g.translate(x, y); g.scale(.98, 1); g.fillText(t, 0, 0); } g.restore(); x += b * .98; } g.fillRect(M - .62, y + .01, .014, .075); g.fillRect(M + .3, y + .01, .012, .05); }
  if (Z.wort === WORT && Z.frei < WORT.length) { // soot, water marks: gone as far as the broom has come
    messing.schmutz ??= (reseed(9), paint(MB, MH, k => { const G = k.g; G.save(); G.beginPath(); G.rect(-MB / 2 + .08, .08, MB - .16, MH - .16); G.clip(); for (let i = 0; i < 70; i++) { const x = -1.5 + (i * .618 % 1) * 3, yy = .3 + Math.sin(i * 2.3) * .13; k.dot(x, yy, .12 + (i % 5) * .035, ['#2b2422', '#3a302b', '#443731', '#1f1a1a'][i % 4], .08 + (i % 4) * .02); } for (let i = 0; i < 26; i++) k.dot(-1.5 + (i * .41 % 1) * 3, .47 + (i * .73 % 1) * .16, .02 + (i % 3) * .015, 'rgba(43,36,34,.8)'); for (const [x, r] of [[-1.1, .15], [.2, .12], [1.15, .17]]) { G.strokeStyle = 'rgba(190,200,205,.4)'; G.lineWidth = .02; G.beginPath(); G.ellipse(x, .3, r, r * .7, 0, 0, 7); G.stroke(); } G.restore(); }, px));
    g.font = '700 .27px Atkinson'; const x = Z.frei ? messing.x0 + breit(g, WORT.slice(0, Z.frei)) + .01 : 0; messing.x = x; g.save(); g.beginPath(); g.moveTo(x, 0); for (let i = 0; i <= 9; i++) g.lineTo(x + (i % 2 ? .035 : 0), i * MH / 9); g.lineTo(MB, MH); g.lineTo(MB, 0); g.clip(); g.drawImage(messing.schmutz, 0, 0, MB, MH); g.restore();
  } messing.t.needsUpdate = true;
}
const IDA = 'Ida sagt: "Enten sind auch nur Dinos."', TEILUNG = 'Ida sagt: '.length;
function malKarte() {
  const { g, c, px } = karte; karte.grund ??= (reseed(6), paint(WB, WH, k => { const W = WB / 2; k.cut([[-W + .05, .06], [W - .05, .05], [W - .06, WH - .05], [-W + .05, WH - .06]], '#fffdf6', { edge: .035, jit: .02, shade: .08 });
    // a duck drawn by Ida
    const s = '#2f62b8'; k.g.save(); k.g.translate(W - .62, .93); k.g.scale(.3, .3); k.line([[-1, .1], [-.7, -.35], [.2, -.38], [.6, 0], [.5, .35], [.75, .6], [.6, .9], [.25, .85], [.2, .5], [-.4, .2], [-1, .1]], s, .055); k.line([[.74, .68], [1.05, .6], [.74, .52]], '#e08a1e', .055); k.dot(.5, .7, .045, s); for (const x of [-.25, .1]) k.line([[x, -.38], [x, -.7], [x + .18, -.7]], '#e08a1e', .055); k.g.restore(); }, px));
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(karte.grund, 0, 0); g.setTransform(px, 0, 0, px, 0, 0); g.fillStyle = '#2f62b8'; g.textAlign = 'left'; const t = Z.weiss, a = t.slice(0, TEILUNG), b = t.slice(TEILUNG);
  g.font = '700 .24px Atkinson'; g.fillText(a, .24, .5); g.font = '700 .205px Atkinson'; g.fillText(b, .24, .92); if (t.length < IDA.length) { const u = t.length >= TEILUNG; g.font = `700 ${u ? .205 : .24}px Atkinson`; g.fillStyle = F.rot; g.fillRect(.25 + breit(g, u ? b : a), u ? .94 : .52, .11, .025); } karte.t.needsUpdate = true;
}
/* ---------- episode 6: three surfaces for the text the player makes up. It stands there as typed, whatever it is; it only gets smaller, and a word that is too long breaks ---------- */
const HAND = { held: '#2f62b8', kowalke: '#5b3a1e' }, RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/, teile = t => globalThis.Intl?.Segmenter ? [...new Intl.Segmenter().segment(t)].map(x => x.segment) : [...t];
/* The largest size (at most max) at which text fits into w x h, and its lines. Words stay whole unless that would make everything tiny */
let mg; export function passe(text, w, h, max, zeile = 1.16) {
  mg ??= document.createElement('canvas').getContext('2d'); mg.font = '700 100px Atkinson'; const b = t => mg.measureText(t).width / 100, W = text.split(/(?<=[ \-/])/);
  const brich = (s, hart) => { const L = ['']; for (const wort of W) { if (b(L.at(-1) + wort.trimEnd()) * s <= w) { L[L.length - 1] += wort; continue; } if (b(wort.trimEnd()) * s <= w) { L.push(wort); continue; } if (!hart) return null; for (const z of teile(wort)) { if (L.at(-1) && b(L.at(-1) + z) * s > w && z !== ' ') L.push(''); L[L.length - 1] += z; } } return L; };
  const such = hart => { for (let s = max; s > .008; s *= .965) { const L = brich(s, hart); if (L && L.length * s * zeile <= h) return { s, L }; } return { s: 0, L: [text] }; }, ganz = such(false), hart = such(true); return { ...(ganz.s > hart.s * .6 ? ganz : hart), b, zeile };
}
/* writes it into the box; links: left-aligned (as while typing), strich: the red cursor behind the last letter */
export function schreibBlock(g, text, x, y, w, h, max, { farbe = HAND.held, links, strich, schraeg } = {}) {
  const P = passe(text, w, h, max), r = RTL.test(text), n = P.L.length, y0 = links ? y : y + (h - n * P.s * P.zeile) / 2; g.save(); g.font = `700 ${P.s}px Atkinson`; g.fillStyle = farbe; g.textBaseline = 'alphabetic'; g.direction = r ? 'rtl' : 'ltr'; g.textAlign = 'left'; let ex = x, ey = y0 + P.s * .92;
  P.L.forEach((t, i) => { const u = i < n - 1 ? t.trimEnd() : t, bb = P.b(u) * P.s, X = links ? r ? x + w - bb : x : x + (w - P.b(u.trimEnd()) * P.s) / 2; ey = y0 + (i + .92) * P.s * P.zeile - P.s * .06; g.save(); g.translate(X, ey); if (schraeg) g.transform(1, 0, -.16, 1, 0, 0); g.textAlign = r ? 'right' : 'left'; g.fillText(u, r ? bb : 0, 0); g.restore(); ex = r ? X - .12 : X + bb; });
  if (strich) { g.fillStyle = F.rot; g.fillRect(Math.min(ex + .02, x + w - .04), ey + P.s * .09, Math.max(.07, P.s * .42), Math.max(.016, P.s * .07)); } g.restore(); return P;
}
const pappe = (k, W, H, c, o) => k.cut([[-W / 2 + .05, .05], [W / 2 - .05, .06], [W / 2 - .06, H - .05], [-W / 2 + .05, H - .06]], c, { edge: .035, jit: .02, shade: .1, ...o });
/* w, h: size; kopf: the beginning that is typed as usual (x, baseline, size, colour); feld: box of the own text; seite: number of sheets the surface has */
const EIGEN = {
  aushang: { w: 3.2, h: 1.38, px: 400, kopf: [.2, .41, .255, F.tusche], feld: [.2, .5, 2.8, .76, .64], gross: [.2, .4, 2.8, .94, .95], grund: (k, rueck) => { pappe(k, 3.2, 1.38, rueck ? '#d9b884' : '#fffdf6'); if (rueck) { for (const x of [-1.32, 1.32]) { k.g.save(); k.g.translate(x, 1.18); k.g.rotate(x > 0 ? -.7 : .7); k.rect(-.24, -.06, .48, .12, 'rgba(255,250,225,.75)', { edge: 0 }); k.g.restore(); } k.line([[-1.4, .16], [1.38, .14]], '#c09a62', .012); } else for (const x of [-1.46, 1.46]) k.dot(x, 1.24, .035, '#b9ad97'); } },
  anzeige: { w: 3.3, h: 1.42, px: 400, kopf: [.2, .34, .2, F.gelb], feld: [.24, .54, 2.82, .7, .58], gross: [.24, .48, 2.82, .84, .82], grund: (k, rueck) => { k.cut([[-1.6, .05], [1.6, .05], [1.6, 1.37], [-1.6, 1.37]], '#1f3a66', { edge: .04, shade: .22, jit: .01 }); k.flat(-1.45, .96, 2.9, .012, 'rgba(255,255,255,.35)'); k.cut([[-1.48, .13], [1.48, .12], [1.47, .9], [-1.48, .91]], rueck ? '#d9b884' : '#fffdf6', { edge: .02, shade: .06 }); } },
  zettel: { w: 2.7, h: 1.38, px: 400, kopf: [.3, .47, .22, F.tusche], feld: [.28, .56, 2.14, .58, .5], grund: (k, rueck) => { k.cut([[-1.28, .06], [1.28, .07], [1.27, 1.06], [1.06, 1.31], [-1.06, 1.32], [-1.28, 1.06]], rueck ? '#e3bf85' : F.creme, { edge: .035, jit: .02, shade: .1 }); k.dot(0, 1.17, .075, F.pappe); k.dot(0, 1.17, .05, '#3a2a30'); k.line([[-1, .2], [1, .19]], '#d9c49a', .014); } },
  // episode 7: a note without gaps. The hero writes one for the door, the stranger holds up another one (rueck: his paper)
  notiz: { w: 3.2, h: 1.38, px: 400, grund: (k, rueck) => { pappe(k, 3.2, 1.38, rueck ? '#efe2c0' : '#fffdf6', rueck ? { jit: .05 } : {}); if (rueck) for (const p of [[[-1.5, .74], [-.4, .7], [1.5, .78]], [[-.52, .08], [-.48, .7], [-.56, 1.3]], [[.56, .08], [.5, .72], [.6, 1.3]]]) k.line(p, 'rgba(120,85,40,.28)', .014); else for (const x of [-1.46, 1.46]) k.dot(x, 1.24, .035, '#b9ad97'); }, mal: malNotiz },
  // episode 8: one of the small labels for things that must not be taken away, with a hole and a string
  etikett: { w: 3.2, h: 1.38, px: 400, grund: k => { k.cut([[-1.54, .69], [-1.28, .07], [1.53, .06], [1.52, 1.31], [-1.27, 1.32]], '#fff6d8', { edge: .035, jit: .015, shade: .1 }); k.line([[-1.17, .16], [1.43, .15], [1.42, 1.22], [-1.17, 1.23], [-1.17, .16]], F.rot, .018); k.dot(-1.33, .69, .075, '#c9a062'); k.dot(-1.33, .69, .045, '#2a1a22'); }, mal: malEtikett },
  // episode 9: a cardboard sign for the front door, one short line, as large as it goes. Wherever it hangs, kleinesSchild('eintritt', width) shows the same
  eintritt: { w: 3.2, h: 1.38, px: 400, grund: k => { pappe(k, 3.2, 1.38, '#fff6d8'); k.g.strokeStyle = F.rot; k.g.lineWidth = .05; k.g.strokeRect(-1.42, .18, 2.84, 1.02); for (const x of [-1.24, 1.24]) { k.dot(x, 1.24, .05, '#c9a062'); k.dot(x, 1.24, .03, '#2a1a22'); } }, mal: malGross },
  // episode 11: the slate of the ice-cream van, chalk in the hero's hand
  tafel: { w: 3.2, h: 1.38, px: 400, grund: k => { k.cut([[-1.56, .04], [1.56, .05], [1.55, 1.34], [-1.55, 1.33]], '#b98b52', { edge: .04, jit: .015, shade: .16 }); k.cut([[-1.43, .16], [1.43, .17], [1.42, 1.22], [-1.42, 1.21]], '#2c4a45', { edge: 0, jit: .01, shade: .1 }); for (let i = 0; i < 7; i++) k.ell(-1.05 + i * .36, .5 + (i * .618 % 1) * .42, .34, .1, 'rgba(255,255,255,.035)', { edge: 0 }); /* wiped, not washed */ }, mal: malKreide }
};
export const ANFANG = { aushang: 'Gleich hier:', anzeige: 'Grund der Verspätung:', zettel: 'Name:' };
/* one or more lines of a note, letter by letter. The stranger's hand trembles a little */
function malNotiz(g, e) {
  if (e.rueck) { let i = 0; const z = () => Math.sin(++i * 12.9898) * .5; g.fillStyle = '#5b3a1e'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; ['Ich war noch nie', 'auf einem', 'Familienfest.'].forEach((t, j) => { let x = [.3, .62, .42][j]; for (const c of t) { const s = .3 + z() * .035; g.font = `700 ${s}px Atkinson`; g.save(); g.translate(x, .44 + j * .37 + z() * .035); g.rotate(z() * .2); g.fillText(c, 0, 0); g.restore(); x += breit(g, c) + .014; } }); return; }
  if (!e.kopf.includes('(')) { const P = /^Unsere Ampel ist/.test(e.kopf) ? { s: .29, L: ['Unsere Ampel ', 'ist kaputt, und Kurz ', 'soll bitte kommen.'] } /* the stain needs the middle line */ : passe(e.kopf || 'x', 2.75, 1.06, .36, 1.12), t = e.kopf.slice(0, e.kopfN); g.font = `700 ${P.s}px Atkinson`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = HAND.held; let da = 0; P.L.forEach((z, i) => { const q = t.slice(da, da + z.length), y = .46 + i * P.s * 1.12; if (q || !i) g.fillText(q, .24, y); if (e.kopfN < e.kopf.length && e.kopfN >= da && e.kopfN < da + z.length) { g.fillStyle = F.rot; g.fillRect(.26 + breit(g, q), y + .04, P.s * .45, .026); g.fillStyle = HAND.held; } da += z.length; }); return; }
  const t = e.kopf.slice(0, e.kopfN), k = e.kopf.indexOf('('), zwei = e.kopfN >= k; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = HAND.held; const [a, b] = [t.slice(0, k).trimEnd(), t.slice(k)]; g.font = '700 .5px Atkinson'; g.fillText(a, .24, .6); let x = .24 + breit(g, a), y = .64, s = .5; if (zwei) { g.font = '700 .275px Atkinson'; g.fillText(b, .24, 1.06); x = .24 + breit(g, b); y = 1.1; s = .275; } if (e.kopfN < e.kopf.length) { g.fillStyle = F.rot; g.fillRect(x + .02, y, s * .45, .026); }
}
function malKreide(g, e) { g.font = '700 100px Atkinson'; const voll = g.measureText(e.kopf || 'x').width / 100, s = Math.min(.46, 2.5 / voll), t = e.kopf.slice(0, e.kopfN), x = 1.6 - voll * s / 2, y = .42 + s * .34; /* high up on the slate: the strip hangs over its lower half */ g.font = `700 ${s}px Atkinson`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fffbe8'; g.fillText(t, x, y); if (e.kopfN < e.kopf.length) { g.fillStyle = F.gelb; g.fillRect(x + breit(g, t) + .03, y + .06, s * .42, .035); } }
function malGross(g, e) { g.font = '100px Bowlby'; const voll = g.measureText(e.kopf || 'x').width / 100, s = Math.min(.5, 2.5 / voll); g.font = `${s}px Bowlby`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = HAND.held; const t = e.kopf.slice(0, e.kopfN), x = 1.6 - voll * s / 2, y = .7 + s * .36; g.fillText(t, x, y); if (e.kopfN < e.kopf.length) { g.fillStyle = F.rot; g.fillRect(x + breit(g, t) + .02, y + .05, s * .4, .035); } }
/* 'Nr. 13: Eimer' large, what stands in brackets below it. Also used for the one that is seen last, on a back */
export function malEtikett(g, e) {
  const t = e.kopf.slice(0, e.kopfN), auf = e.kopf.indexOf('('), k = auf < 0 ? e.kopf.length : auf, a = t.slice(0, k).trimEnd(), b = t.slice(k), zwei = e.kopfN > k; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = HAND.held;
  const gr = (text, s) => { g.font = `700 ${s}px Atkinson`; const w = breit(g, text), q = Math.min(s, s * 2.4 / Math.max(.01, w)); g.font = `700 ${q}px Atkinson`; return q; }, eins = gr(e.kopf.slice(0, k).trimEnd(), .4); // the size is that of the finished line, so nothing jumps while it is written
  g.fillText(a, .56, .66); let x = .56 + breit(g, a), y = .7, s = eins; if (zwei) { s = gr(e.kopf.slice(k), .215); g.fillText(b, .56, 1.06); x = .56 + breit(g, b); y = 1.1; } if (e.kopfN < e.kopf.length) { g.fillStyle = F.rot; g.fillRect(x + .02, y, s * .45, .026); }
}
const eig = k => (Z.eigen[k] ??= { kopf: '', kopfN: 99, text: '', strich: false, hand: 'held', rueck: false, gestrichen: false }), tafeln = {};
function malEigen(k) {
  const v = tafeln[k], e = eig(k), E = EIGEN[k], { g, c, px } = v; const grund = (v.grund ??= {})[e.rueck] ??= (reseed(31), paint(E.w, E.h, q => E.grund(q, e.rueck), px)); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(grund, 0, 0); g.setTransform(px, 0, 0, px, 0, 0); if (E.mal) { E.mal(g, e); v.t.needsUpdate = true; return; }
  const [x, y, s, farbe] = E.kopf, t = e.kopf.slice(0, e.kopfN), auf = k === 'anzeige'; g.font = `${s}px Bowlby`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = farbe; g.fillText(t, x, y); if (e.kopfN < e.kopf.length) { g.fillStyle = F.rot; g.fillRect(x + breit(g, t) + .02, y + .03, .13, .024); }
  const winzig = !e.strich && k !== 'zettel' && teile(e.text).length < 4; /* one to three signs stand there big and in the middle */
  if (e.text || e.strich) schreibBlock(g, e.text, ...winzig ? E.gross : E.feld, { farbe: HAND[e.hand], links: k !== 'zettel' && !winzig, strich: e.strich, schraeg: e.hand === 'kowalke' });
  if (e.gestrichen && !auf) { g.font = `${s}px Bowlby`; const b = breit(g, 'Gleich'); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#d5301f'; for (const [q, dy] of [[.06, 0], [.042, .06]]) { g.lineWidth = q; g.beginPath(); g.moveTo(x - .07, y - .06 + dy); g.quadraticCurveTo(x + b * .5, y - .14 + dy, x + b + .06, y - .1 - dy); g.stroke(); } }
  v.t.needsUpdate = true;
}
/* The own text on a surface. o: strich (cursor), hand ('held' or 'kowalke'), rueck (written on the back), gestrichen (the "Gleich" is struck out), kopf (the beginning, else complete) */
export function eigen(name, text, o = {}) { const e = eig(name); Object.assign(e, { kopf: ANFANG[name], kopfN: 99, strich: false }, o, { text }); if (tafeln[name]) malEigen(name); }
export const eigenIst = name => ({ ...eig(name) });
const matt = (t, o = {}) => new T.MeshBasicMaterial({ map: t, alphaTest: .4, side: T.DoubleSide, fog: false, ...o });
const nah = (w, h, draw, px = 300) => { const c = paint(w, h, draw, px), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, h), matt(t)); return m; };
/* a small copy of the sign ('messing') or of the card ('weiss') for the stage; always shows what stands on the large one */
export function kleinesSchild(art, breite) { if (tafeln[art] && !tafeln[art].grund) malEigen(art); const v = tafeln[art] ?? (art === 'weiss' ? karte : messing), m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: v.t, alphaTest: .4, roughness: .8, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: v.t, emissiveIntensity: .22 })); m.scale.set(breite, breite * v.h / v.w, 1); m.castShadow = true; return m; }

export function einrichten(kamera, szene) {
  C = kamera; szene.add(C); traeger = gruppe(C, 0, 0, -D); traeger.visible = false;
  dunkel = new T.Mesh(new T.PlaneGeometry(12, 6), new T.MeshBasicMaterial({ color: '#0a0510', transparent: true, opacity: 0, depthWrite: false })); put(C, dunkel, 0, 0, -D - .4); dunkel.visible = false; dunkel.renderOrder = 5;
  const schatten = (g, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#0a0510', transparent: true, opacity: .45, depthWrite: false })); m.scale.set(w, h, 1); m.renderOrder = 6; put(g, m, .05, -.06, -.06); return m; };
  const b = gruppe(traeger), c = document.createElement('canvas'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; blatt = { c, g: c.getContext('2d'), t, G: b, m: put(b, new T.Mesh(new T.PlaneGeometry(1, 1), matt(t))), schatten: schatten(b, B - .04, 1), grund: {}, h: 1, mitte: 0 }; blatt.m.scale.x = B; b.rotation.z = -.012; b.visible = false;
  messing = flach(MB, MH, 400); karte = flach(WB, WH, 400); const p = gruppe(traeger); plakat = { G: p, messing: gruppe(p), weiss: gruppe(p) }; p.visible = false;
  for (const [n, v] of [['messing', messing], ['weiss', karte]]) { const m = put(plakat[n], new T.Mesh(new T.PlaneGeometry(v.w, v.h), matt(v.t))); m.rotation.z = n === 'weiss' ? .012 : 0; schatten(plakat[n], v.w - .08, v.h - .08); }
  for (const n in EIGEN) { const v = tafeln[n] = flach(EIGEN[n].w, EIGEN[n].h, EIGEN[n].px), q = plakat[n] = gruppe(p); put(q, new T.Mesh(new T.PlaneGeometry(v.w, v.h), matt(v.t))).rotation.z = n === 'anzeige' ? 0 : -.008; schatten(q, v.w - .08, v.h - .08); q.visible = false; }
  // the word that came off, a strip of brass
  plakat.streifen = put(plakat.messing, nah(2.1, .5, k => { k.cut([[-.98, .06], [.98, .08], [.97, .42], [-.98, .41]], '#dda733', { edge: .03 }); k.text('(ausgestorben)', .008, .158, .235, 'rgba(255,240,190,.6)', 'Atkinson'); k.text('(ausgestorben)', 0, .168, .235, '#4a2f08', 'Atkinson'); }, 400), .5, -.86, .03); plakat.streifen.rotation.z = -.09;
  // the hero's thumbs hold the white card
  for (const s of [-1, 1]) { const h = put(plakat.weiss, nah(.7, .8, k => { k.kurve([[s * .3, .02], [s * .3, .5], [s * .02, .62], [s * -.16, .72], [s * -.26, .6], [s * -.1, .4], [s * -.02, .04]], F.haut, { edge: .03 }); k.kurve([[s * .33, .0], [s * .33, .22], [s * -.03, .22], [s * -.03, .0]], '#dfe6ea', { edge: .03 }); }), s * (WB / 2 - .02), -.72, .04); h.rotation.z = s * .12; }
  // the broom that wipes the soot away
  besen = put(plakat.messing, nah(1.5, 1.9, k => { k.kurve([[-.12, .5], [0, .46], [.62, 1.78], [.52, 1.84]], '#b98b52', { edge: .025 }); k.kurve([[-.32, .4], [.12, .3], [.2, .52], [-.24, .62]], '#8a5a30', { edge: .025 }); for (let i = 0; i < 9; i++) k.kurve([[-.34 + i * .052, .44 - i * .012], [-.29 + i * .052, .43 - i * .012], [-.36 + i * .056, .05], [-.42 + i * .056, .06 + (i % 2) * .03]], i % 2 ? '#e2b552' : '#c9963a', { edge: .012 }); }), 0, 0, .06); besen.visible = false;
  holz = gruppe(traeger, 0, 0, .2); holz.visible = false;
}
/* ---------- what the commands use ---------- */
export const FLAECHEN = ['schildchen', 'formular', ...Object.keys(EIGEN)];
export const offen = () => da;
/* shows a surface or, with null, takes it away; at once: no movement */
export function zeig(name, sofort) {
  if (!FLAECHEN.includes(name)) name = null; const neu = name && da !== name; da = name; hoeheZ = name ? 1 : 0; platzZ = 0; if (name) { wer = name; blatt.G.visible = name === 'formular'; plakat.G.visible = !blatt.G.visible; if (neu) { if (blatt.G.visible) malBlatt(); else if (EIGEN[name]) malEigen(name); else { malMessing(); malKarte(); } hoehe = Math.min(hoehe, .25); platz = 0; roll = rollZiel(); } stelle(); } if (sofort) hoehe = hoeheZ; if (sofort) stelle();
}
/* somebody speaks while the surface is in the picture: it makes room at the top */
export const machPlatz = an => { platzZ = an && da ? 1 : 0; };
export function formular(art, name = '') { Z.form = art; Z.zeilen = []; Z.stempel = []; Z.name = name; if (da === 'formular') { malBlatt(); roll = rollZiel(); } }
/* the next answer on the form. n: how many letters of it are there */
export function eintrag(text, n = text.length, neu = true) { if (neu) Z.zeilen.push({ text, n }); else Object.assign(Z.zeilen.at(-1) ?? {}, { text, n }); malBlatt(); }
/* the state of the brass sign and of the card; ort decides whether the word is still on it */
export function schild(zustand, ort) {
  const alt = Z.zustand; if (zustand === 'weiss') { Z.zustandDavor = alt; Z.weiss = ''; Z.haengt = false; Z.zustand = 'weiss'; } else { Z.zustand = zustand; Z.wort = zustand === 'kurz' ? NEU : ['klammer', 'sockel'].includes(zustand) || ort === 'eingang' ? '' : WORT; Z.frei = zustand === 'schmutzig' ? 0 : 99; }
  if (messing) { malMessing(); malKarte(); if (da) stelle(); }
}
export function haengt() { Z.haengt = true; Z.weiss = IDA; if (Z.zustand === 'weiss') Z.zustand = Z.zustandDavor ?? 'sockel'; malKarte(); stelle(); }
export const schildZustand = () => ({ zustand: Z.zustand, haengt: Z.haengt, wort: Z.wort });
/* One typed line: i letters of text stand there. Called with every letter, with i = 0 at the beginning, and with the whole line when a scene is set up from the middle */
export function schreibe(name, text, i) {
  if (name === 'formular') { if (!Z.form) return; const z = Z.zeilen.at(-1); eintrag(text, i, !z || z.text !== text); } else if (name === 'schildchen') { if (Z.zustand === 'weiss') { Z.weiss = text.slice(0, i); malKarte(); } else { Z.frei = i >= text.length ? 99 : i; malMessing(); wisch = 3; } } else if (EIGEN[name]) { const e = eig(name); if (e.kopf !== text || i === 0) Object.assign(e, { text: '', rueck: false, gestrichen: false }); Object.assign(e, { kopf: text, kopfN: i, strich: i >= text.length && !e.text }); malEigen(name); }
}
let wisch = 0;
/* The stamp comes down. Returns the imprint at once when nothing may move. warte, bums: from the caller, who also makes the noise */
export async function stempel(sofort, warte, bums) {
  const f = FORM[Z.form]; if (!f?.stempel) return; const s = f.stempel[Math.min(Z.stempel.length, f.stempel.length - 1)]; if (sofort) { Z.stempel.push(s); if (da === 'formular') malBlatt(); return; } if (da !== 'formular') { Z.stempel.push(s); bums?.(); return; }
  if (hoehe < .97) await warte(.4); // the sheet is still on its way up
  holz.children.slice().forEach(m => { holz.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }); const h = put(holz, nah(2.6, 2.6, k => { // whose hand it is can be seen by the sleeve: it comes up from the lower right, where the valance does not cover it
    k.kurve([[.16, 2.32], [.5, 2.3], [.8, 1.95], [.92, 1.1], [1.1, .02], [.44, .02], [.42, 1], [.34, 1.66], [.12, 1.86]], f.hand, { edge: .045 }); k.line([[.62, 1.98], [.74, 1.3], [.84, .3]], 'rgba(0,0,0,.24)', .03); k.kurve([[.1, 2.38], [.27, 2.42], [.34, 1.84], [.16, 1.78]], F.creme, { edge: .035 });
    k.rect(-.09, 1.7, .18, .3, '#8a5a30', { edge: .03 }); k.rect(-.45, 1.45, .9, .28, '#a9743b', { edge: .04 }); k.rect(-.43, 1.4, .86, .08, '#b3271a', { edge: .02 }); k.kurve([[-.32, 1.98], [-.2, 1.8], [.14, 1.8], [.2, 2.02], [.16, 2.3], [-.14, 2.36], [-.32, 2.22]], F.haut2, { edge: .035 }); for (const y of [1.93, 2.05, 2.17]) k.line([[-.27, y], [-.02, y - .02]], '#b67a55', .018);
  }), 0, -.1, 0);
  Z.stempel.push(s); const p = plan(Z.form), q = p.felder[s[2]], y0 = (q.y[0] + q.y.at(-1)) / 2 - .06 + (s[4] ?? 0); Z.stempel.pop(); blatt.mitte = y0; roll = rollZiel(); stelle(); const x = s[1], y = blatt.G.position.y + blatt.h / 2 - y0; holz.visible = true;
  for (const [dx, dy, g, t] of [[.7, -.5, 1.12, 1], [.3, .2, 1.1, 1], [.04, .16, 1.08, 5], [.05, .25, 1.1, 2], [0, 0, 1, 1]]) { holz.position.set(x + dx, y + dy, .2); holz.scale.setScalar(g); await warte(t / 12); } Z.stempel.push(s); malBlatt(); stelle(); bums?.(); h.scale.y = .97; await warte(.3); h.scale.y = 1; for (const [dx, dy] of [[.05, .3], [.6, -.2], [1.3, -1.2]]) { holz.position.set(x + dx, y + dy, .2); await warte(1 / 12); } holz.visible = false;
}
export function zurueck() { if (!C) return; leer(); da = null; hoehe = hoeheZ = platz = platzZ = 0; traeger.visible = dunkel.visible = besen.visible = holz.visible = false; }

let warWeiss = false; const rollZiel = () => { const h = blatt.h, raum = OBEN - UNTEN; if (h <= raum) return (OBEN + UNTEN) / 2; const y = .02 + blatt.mitte - h / 2 + .06; return Math.max(OBEN - h / 2, Math.min(UNTEN + h / 2, y)); }; // the line being written stays in the middle of the free space
function stelle() {
  const e = hoehe * (2 - hoehe), s = Math.min(1, C.aspect / 1.62); traeger.visible = hoehe > .02; dunkel.visible = hoehe > .02; dunkel.material.opacity = .5 * e; traeger.scale.setScalar(s); if (!traeger.visible) return;
  const ab = -(1 - e) * 2.2 - platz * .3; blatt.G.position.y = roll + ab; const m = (OBEN + UNTEN) / 2; plakat.G.position.y = m + ab + (Z.zustand === 'klammer' ? .17 : 0); if (da) warWeiss = Z.zustand === 'weiss'; const w = warWeiss, eg = EIGEN[wer]; /* on its way down it stays what it was */ plakat.weiss.visible = w && !eg; plakat.messing.visible = !w && !eg; for (const k in EIGEN) plakat[k].visible = k === wer; plakat.streifen.visible = Z.zustand === 'klammer';
}
export function tick(n) { // 12 steps per second
  if (!traeger || (hoehe < .01 && !hoeheZ)) { if (traeger?.visible) stelle(); return; } hoehe += (hoeheZ - hoehe) * .55; if (Math.abs(hoeheZ - hoehe) < .02) hoehe = hoeheZ; platz += (platzZ - platz) * .5; roll += (rollZiel() - roll) * .4; stelle();
  besen.visible = !EIGEN[wer] && Z.zustand === 'schmutzig' && Z.frei < WORT.length; if (besen.visible) { const x = (Z.frei ? messing.x : messing.x0 ?? .7) - MB / 2; besen.position.set(x + .28 + (wisch % 2 ? .05 : 0), .46 + (wisch > 0 ? (wisch % 2) * .05 - .02 : 0), .06); besen.rotation.z = wisch > 0 ? (wisch % 2 ? .1 : -.06) : 0; if (wisch > 0) wisch--; } // it only moves with the letters
}
/* for the preview: what is on the surfaces */
export const inhalt = () => JSON.parse(JSON.stringify(Z));
