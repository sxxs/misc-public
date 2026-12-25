// Episode 6: the queue. Everybody in it is one paper card of his own with a front and a back, so that all of them can turn round at the same moment.
// Every function takes zack: true while the stage is being set (no waiting, no noise, final state at once). Everything is taken away with every change of place.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put, gruppe, F, reseed } from './papier.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, TU = F.tusche, f = n => B.fig[n];
let ohneArm = false, G = null, L = [], Q = {}, hund = null, inHand = [];

/* ---------- the people. S: height of the shoulders, c: coat, h: skin, haar, art: hair, was: what one sees from the front, hinten: what one sees only from behind ---------- */
const LEUTE = [
  { S: 1.64, c: '#7b2a5c', h: '#f0c4a4', haar: '#d8dbe6', art: 'dutt', was: 'oma', hinten: 'schleife' }, { S: 1.78, c: '#2f7f86', h: '#d9a07a', haar: '#eceef6', art: 'dutt', was: 'oma', hinten: 'netz' }, { S: 1.58, c: '#c93524', h: '#f3c39c', haar: '#c7b6dd', art: 'dutt', was: 'oma', hinten: 'katze' },
  { S: 2.5, c: '#2b4a7d', h: '#e0b489', haar: '#5a3a22', art: 'kurz', was: 'bart', hinten: 'rucksack' }, { S: 2.72, c: '#4f8a4c', h: '#8d5a3b', haar: TU, art: 'hut', was: 'brille', hinten: 'gurt' }, { S: 2.3, c: '#d99a1c', h: '#f5cba4', haar: '#c9682a', art: 'zopf', was: '', hinten: 'gurt' },
  { S: 1.24, c: '#e0402b', h: '#c98a5e', haar: TU, art: 'kappe', was: 'kind', hinten: 'ranzen' }, { S: 2.06, c: '#5c6a75', h: '#f3c39c', haar: '#cfd3d4', art: 'glatze', was: 'schlips', hinten: 'fleck' }, { S: 2.4, c: '#8a5a34', h: '#a06a45', haar: TU, art: 'locken', was: 'kette', hinten: 'rucksack' },
  { S: 2.16, c: '#e98fae', h: '#f0bd95', haar: '#e6c25a', art: 'lang', was: 'brille', hinten: 'tasche' }, { S: 2.6, c: '#3a3f57', h: '#eeb283', haar: '#d5301f', art: 'kamm', was: 'nadel', hinten: 'stern' }, { S: 1.4, c: '#ffd23f', h: '#f5cba4', haar: '#7a3b1e', art: 'kapuze', was: 'kind', hinten: 'fuchs' },
  { S: 1.94, c: '#7fa05a', h: '#e0b489', haar: '#2a1a22', art: 'dutt', was: 'kette', hinten: 'schal' }, { S: 2.46, c: '#b5502a', h: '#f0c4a4', haar: '#8a8f98', art: 'kurz', was: 'bart', hinten: 'fleck' }
];
const armRunter = (k, v, m) => { const { S, c, h } = v; k.kurve([[m * .62, S - 1.05], [m * .44, S - 1.1], [m * .38, S - .35], [m * .5, S - .2]].map(([x, y]) => [x, Math.max(y, .55)]), c, { edge: .03 }); k.ell(m * .53, Math.max(.52, S - 1.1), .11, .11, h, { n: 9, edge: .02 }); };
function beine(k, v) { const rock = v.was === 'oma' || ['lang', 'zopf'].includes(v.art) || v.was === 'kette'; if (rock) for (const s of [-1, 1]) k.cut([[s * .07, .1], [s * .21, .1], [s * .22, .9], [s * .07, .9]], v.h, { edge: .03 }); else for (const s of [-1, 1]) k.cut([[s * .05, .12], [s * .28, .12], [s * .34, Math.min(1.2, v.S - .6)], [s * .03, Math.min(1.2, v.S - .6)]], '#3a4560'); return rock ? .5 : Math.min(1, v.S * .4); }
function mensch(v, rueck) {
  const { S, c, h, haar, art, was, hinten } = v, K = S + .02;
  return card(1.9, S + 1.75, k => {
    const lw = (q, w) => { k.g.strokeStyle = q; k.g.lineWidth = w; }, u = beine(k, v);
    if (rueck) { for (const s of [-1, 1]) k.kurve([[s * .38, .03], [s * .06, .03], [s * .06, .24], [s * .3, .26]], TU); } else { k.kurve([[-.4, .03], [-.04, .03], [-.06, .2], [-.26, .22]], TU); k.kurve([[.04, .03], [.4, .03], [.26, .22], [.06, .2]], TU); }
    if (!rueck && ['lang', 'zopf', 'locken'].includes(art)) k.kurve([[-.52, K - .24], [.52, K - .24], [.58, K + .6], [0, K + 1.1], [-.58, K + .6]], haar);
    k.kurve([[-.5, u], [.5, u], [.46, (u + S) / 2], [.52, S - .3], [.2, S], [-.2, S], [-.52, S - .3], [-.46, (u + S) / 2]], c); armRunter(k, v, rueck ? 1 : -1);
    if (!rueck) { // coat: buttons, tie, beads
      k.line([[0, u + .1], [0, S - .3]], 'rgba(0,0,0,.25)', .025); for (let y = u + .3; y < S - .3; y += .32) k.dot(.08, y, .035, F.creme); if (was === 'schlips') { k.cut([[-.16, S], [.16, S], [0, S - .4]], F.creme, { edge: .02 }); k.cut([[-.05, S - .08], [.05, S - .08], [.09, S - .75], [0, S - .88], [-.09, S - .75]], F.rot, { edge: .02 }); }
      if (was === 'kette' || was === 'oma') for (const q of [-.2, -.1, 0, .1, .2]) k.dot(q, S - .17 + q * q * 2.4, .042, was === 'oma' ? '#fff' : F.gelb); if (hinten === 'rucksack' || hinten === 'ranzen') for (const s of [-1, 1]) k.line([[s * .27, S - .08], [s * .31, S - .75]], hinten === 'ranzen' ? '#2b4a7d' : '#7d3f24', .09); if (hinten === 'schal') k.kurve([[-.32, S - .14], [.32, S - .14], [.34, S + .1], [-.34, S + .1]], F.rot, { edge: .025 });
      if (was === 'nadel') { k.cut([[-.14, S], [.14, S], [0, S - .34]], '#e6e6dc', { edge: .02 }); k.dot(-.27, S - .5, .06, F.gelb); }
    } else { // the back: seam, slit, half belt, and what nobody has seen so far
      k.line([[0, u + .06], [0, S - .1]], 'rgba(0,0,0,.28)', .025); k.cut([[-.05, u + .02], [.05, u + .02], [0, u + .42]], 'rgba(0,0,0,.35)', { edge: 0, shade: 0 });
      const M = (u + S) / 2 + .1, H = S - .95;
      if (hinten === 'gurt') { k.rect(-.3, M - .06, .6, .13, c, { edge: .025 }); k.dot(-.23, M, .035, F.gold); k.dot(.23, M, .035, F.gold); }
      if (hinten === 'fleck') { k.cut([[-.24, M - .1], [.1, M - .12], [.12, M + .2], [-.22, M + .2]], '#c9a062', { edge: 0 }); for (const [a, b] of [[-.24, .2], [-.12, .2], [0, .2], [-.24, -.1], [-.12, -.1], [0, -.1]]) k.line([[a, M + b - .04], [a + .03, M + b + .04]], F.creme, .02); }
      if (hinten === 'rucksack' || hinten === 'ranzen') { const R = hinten === 'ranzen', a = R ? '#2b4a7d' : '#c9742a', b = R ? F.gelb : '#8e4a1c'; k.kurve([[-.42, H - .1], [.42, H - .1], [.46, H + .45], [.36, H + .85], [-.36, H + .85], [-.46, H + .45]], a, { edge: .04 }); k.rect(-.26, H - .02, .52, .32, b, { edge: .025 }); k.kurve([[-.4, H + .5], [.4, H + .5], [.36, H + .86], [-.36, H + .86]], R ? '#36598f' : '#a95d20', { edge: .025 }); k.dot(0, H + .5, .05, F.creme); if (R) for (const s of [-1, 1]) k.dot(s * .3, H + .15, .045, F.rot); else k.kurve([[-.44, H + .88], [.44, H + .88], [.44, H + 1.08], [-.44, H + 1.08]], '#4f8a4c', { edge: .03 }); }
      if (hinten === 'tasche') { k.line([[-.36, S - .1], [.42, u + .5]], '#5a3420', .07); k.kurve([[.14, u + .1], [.66, u + .1], [.64, u + .52], [.18, u + .52]], '#7d3f24', { edge: .03 }); }
      if (hinten === 'stern') { const P = []; for (let i = 0; i < 10; i++) { const a = i * .6283 + 1.57, q = i % 2 ? .13 : .31; P.push([Math.cos(a) * q, S - .72 + Math.sin(a) * q]); } k.cut(P, F.gelb, { edge: .025 }); }
      if (hinten === 'katze') { k.kurve([[-.2, u + .3], [.2, u + .3], [.22, u + .62], [-.22, u + .62]], '#241a22', { edge: .02 }); for (const s of [-1, 1]) k.cut([[s * .2, u + .56], [s * .05, u + .6], [s * .17, u + .78]], '#241a22', { edge: .02 }); k.dot(-.08, u + .47, .03, F.gelb); k.dot(.08, u + .47, .03, F.gelb); }
      if (hinten === 'schleife') { k.cut([[0, M], [-.27, M + .15], [-.27, M - .15]], F.creme, { edge: .025 }); k.cut([[0, M], [.27, M + .15], [.27, M - .15]], F.creme, { edge: .025 }); k.dot(0, M, .06, F.rot); }
      if (hinten === 'netz') { lw(F.creme, .03); for (let i = 0; i < 4; i++) k.line([[-.3 + i * .12, u + .15], [-.12 + i * .1, u + .62]], F.creme, .02); k.dot(-.06, u + .28, .1, '#e08a1e'); k.dot(.1, u + .3, .1, '#e08a1e'); k.dot(.02, u + .42, .1, '#b3271a'); }
      if (hinten === 'schal') { k.kurve([[-.34, S - .16], [.34, S - .16], [.36, S + .12], [-.36, S + .12]], F.rot, { edge: .03 }); k.cut([[.06, S - .1], [.3, S - .12], [.34, S - .92], [.1, S - .9]], F.rot, { edge: .03 }); for (const y of [.35, .6]) k.line([[.1, S - y], [.31, S - y]], F.creme, .06); }
      if (hinten === 'fuchs') { k.kurve([[0, .5], [.2, .3], [.6, .25], [.75, .55], [.5, .6], [.3, .75]], '#e08a1e', { edge: .03 }); k.kurve([[.56, .28], [.75, .32], [.76, .54], [.6, .5]], F.creme, { edge: 0 }); }
    }
    // head
    const ohr = () => { for (const s of [-1, 1]) k.ell(s * .42, K + .42, .08, .12, h, { n: 9, edge: .025 }); }; if (art === 'dutt') k.ell(0, K + 1.14, .23, .21, haar, { n: 11 }); if (art === 'kamm') k.cut([[-.12, K + .7], [.12, K + .7], [.24, K + 1.5], [.1, K + 1.34], [.02, K + 1.6], [-.08, K + 1.36], [-.2, K + 1.52]], haar, { edge: .035 });
    if (rueck) {
      if (art === 'kapuze') { k.kurve([[-.42, K - .1], [.42, K - .1], [.54, K + .5], [.34, K + 1.02], [0, K + 1.12], [-.34, K + 1.02], [-.54, K + .5]], c); k.line([[0, K], [0, K + 1.05]], 'rgba(0,0,0,.25)', .025); for (const s of [-1, 1]) k.cut([[s * .16, K + .98], [s * .44, K + .82], [s * .4, K + 1.24]], '#e08a1e', { edge: .025 }); return; }
      ohr(); const lang = art === 'lang' || art === 'locken'; k.rect(-.15, K - .1, .3, .22, h, { edge: .02 }); const kopf = art === 'glatze' || art === 'kamm' ? h : haar; k.kurve(lang ? [[-.5, K - .5], [0, K - .6], [.5, K - .5], [.56, K + .55], [.34, K + 1.02], [-.34, K + 1.02], [-.56, K + .55]] : [[-.32, K + .04], [.32, K + .04], [.46, K + .5], [.34, K + 1.02], [-.34, K + 1.02], [-.46, K + .5]], kopf);
      if (art === 'glatze') { k.kurve([[-.42, K + .16], [.42, K + .16], [.47, K + .5], [0, K + .4], [-.47, K + .5]], haar, { edge: .025 }); k.dot(.12, K + .78, .07, 'rgba(255,255,255,.45)'); } if (art === 'kamm') k.kurve([[-.08, K + .06], [.08, K + .06], [.12, K + .95], [-.12, K + .95]], haar, { edge: .02 });
      if (lang) for (const x of [-.26, -.08, .1, .28]) k.line([[x, K - .4], [x * .8, K + .8]], 'rgba(0,0,0,.18)', .025); if (art === 'dutt') { k.line([[-.3, K + .3], [-.1, K + .9]], 'rgba(0,0,0,.14)', .025); k.line([[.3, K + .3], [.1, K + .9]], 'rgba(0,0,0,.14)', .025); k.g.save(); k.ell(0, K + 1.08, .25, .22, haar, { n: 11 }); k.line([[-.12, K + 1.04], [.02, K + 1.18], [.13, K + 1.06]], 'rgba(0,0,0,.2)', .025); k.line([[-.3, K + 1.22], [.32, K + .98]], F.gold, .035); k.g.restore(); }
      if (art === 'zopf') { for (let i = 0; i < 5; i++) k.ell((i % 2 ? .03 : -.03), K + .14 - i * .2, .12 - i * .008, .13, haar, { n: 9, edge: .025 }); k.cut([[-.18, K - .84], [0, K - .74], [.18, K - .84], [.18, K - .66], [0, K - .74], [-.18, K - .66]], F.rot, { edge: .02 }); } if (art === 'kurz') { k.dot(0, K + .72, .05, 'rgba(0,0,0,.16)'); k.line([[-.04, K + .66], [.1, K + .74], [-.02, K + .84]], 'rgba(0,0,0,.18)', .02); }
      if (art === 'kappe') { k.kurve([[-.47, K + .5], [.47, K + .5], [.42, K + 1], [0, K + 1.14], [-.42, K + 1]], '#2f7f86'); k.kurve([[-.17, K + .5], [.17, K + .5], [.12, K + .68], [-.12, K + .68]], haar, { edge: .02 }); } if (art === 'hut') { k.kurve([[-.74, K + .7], [.74, K + .7], [.7, K + .86], [-.7, K + .86]], '#6b4f2a'); k.kurve([[-.42, K + .8], [.42, K + .8], [.36, K + 1.34], [-.36, K + 1.34]], '#6b4f2a'); k.line([[-.41, K + .9], [.41, K + .9]], F.rot, .1); } return;
    }
    if (art === 'kapuze') k.kurve([[-.42, K - .1], [.42, K - .1], [.54, K + .5], [.34, K + 1.06], [0, K + 1.14], [-.34, K + 1.06], [-.54, K + .5]], c); if (art === 'kapuze') for (const s of [-1, 1]) k.cut([[s * .16, K + 1], [s * .44, K + .84], [s * .4, K + 1.26]], '#e08a1e', { edge: .025 }); if (art === 'dutt') k.kurve([[-.48, K + .2], [.48, K + .2], [.46, K + .9], [0, K + 1.08], [-.46, K + .9]], haar);
    if (art !== 'kapuze') ohr(); k.kurve([[-.3, K], [0, K - .1], [.3, K], [.43, K + .45], [.32, K + .9], [-.32, K + .9], [-.43, K + .45]], h);
    if (art === 'glatze') for (const s of [-1, 1]) k.kurve([[s * .36, K + .4], [s * .5, K + .45], [s * .5, K + .78], [s * .38, K + .76]], haar, { edge: .025 }); else if (['kurz', 'kappe', 'hut'].includes(art)) k.cut([[-.45, K + .5], [-.46, K + .86], [-.25, K + 1.08], [.05, K + 1.02], [.3, K + 1.08], [.46, K + .84], [.45, K + .5], [.32, K + .72], [-.3, K + .74]], haar); else if (art === 'locken') for (const [x, y] of [[-.44, .6], [-.32, .85], [-.12, .98], [.1, 1], [.3, .86], [.44, .62]]) k.ell(x, K + y, .17, .16, haar, { n: 9, edge: .025 }); else if (art !== 'kamm') k.kurve([[-.46, K + .5], [-.42, K + .92], [0, K + 1.06], [.42, K + .92], [.46, K + .5], [.22, K + .76], [-.2, K + .74]], haar);
    if (art === 'zopf') { for (let i = 0; i < 4; i++) k.ell(.42 + (i % 2) * .03, K + .06 - i * .17, .1, .11, haar, { n: 9, edge: .025 }); } if (art === 'kappe') { k.kurve([[-.45, K + .74], [.45, K + .74], [.4, K + 1.04], [0, K + 1.16], [-.4, K + 1.04]], '#2f7f86'); k.kurve([[-.5, K + .68], [.5, K + .68], [.44, K + .82], [-.44, K + .82]], '#25666c', { edge: .025 }); } if (art === 'hut') { k.kurve([[-.74, K + .76], [.74, K + .76], [.7, K + .92], [-.7, K + .92]], '#6b4f2a'); k.kurve([[-.42, K + .86], [.42, K + .86], [.36, K + 1.38], [-.36, K + 1.38]], '#6b4f2a'); k.line([[-.41, K + .96], [.41, K + .96]], F.rot, .1); }
    const by = haar === TU || art === 'kamm' ? '#3b2018' : was === 'oma' ? '#9aa0ab' : haar; for (const s of [-1, 1]) { k.dot(s * .16, K + .5, .1, '#fffaf0', .115); k.dot(s * .16 + .01, K + .5, .05, TU); if (art !== 'hut') k.line([[s * .08, K + .7], [s * .25, K + .7]], by, .035); if (was === 'oma' || was === 'kind') k.dot(s * .27, K + .27, .07, 'rgba(224,64,90,.3)'); } k.kurve([[-.05, K + .3], [.06, K + .3], [.06, K + .4], [0, K + .46], [-.05, K + .4]], 'rgba(150,70,40,.55)', { edge: 0 });
    if (was === 'bart') k.kurve([[-.36, K + .3], [-.2, K - .12], [.2, K - .12], [.36, K + .3], [.18, K + .26], [0, K + .3], [-.18, K + .26]], haar, { edge: .02 }); k.kurve([[-.15, K + .2], [0, K + .1], [.15, K + .2], [0, K + .18]], '#6b2a22', { edge: 0 });
    if (was === 'brille' || was === 'oma') { lw(was === 'oma' ? F.rot : TU, .04); for (const s of [-.16, .16]) { k.g.beginPath(); k.g.arc(s, K + .5, .145, 0, 7); k.g.stroke(); } }
  });
}

/* ---------- what they hold up. Drawn with the arm that holds it, over the card; m: which side the arm is on, r: seen from behind ---------- */
const arm = (k, v, m, hx, hy) => { if (ohneArm) return () => {}; const { S, c, h } = v, ex = m * .82, ey = (S - .3 + hy) / 2 - .22; k.kurve([[m * .3, S - .16], [m * .52, S - .42], [ex + m * .06, ey - .14], [ex + m * .12, ey + .06], [m * .5, S - .1]], c, { edge: .03 }); k.kurve([[ex - m * .12, ey - .08], [ex + m * .12, ey - .06], [hx + m * .1, hy - .02], [hx - m * .1, hy - .02]], c, { edge: .03 }); return () => k.ell(hx, hy, .11, .11, h, { n: 9, edge: .02 }); };
const halsband = (k, x, y, c) => { const G = k.g; for (const [q, w] of [[F.pappe, .15], [c, .1]]) { G.strokeStyle = q; G.lineWidth = w; G.beginPath(); G.ellipse(x, y, .22, .17, 0, 0, 7); G.stroke(); } k.dot(x, y - .22, .075, F.gold); };
/* a big wooden peg across the nose, open end first; it sticks out at the side, so that one also sees it from behind */
const KLFARBE = ['#d5301f', '#2f6fb8', '#2f9a57'], waeschklammer = (k, x, y, s, m, c) => { const G = k.g; G.save(); G.translate(x, y); G.rotate(m * .26); G.scale(m * s, s); for (const q of [-1, 1]) k.cut([[-.24, q * .015], [.28, q * .05], [.8, q * .13], [.82, q * .26], [.3, q * .19], [-.24, q * .14]], c, { edge: .028, jit: .006 }); k.dot(.29, 0, .12, '#dfe6ea'); k.dot(.29, 0, .07, '#6c7682'); k.line([[.2, .17], [.38, .17]], '#dfe6ea', .035); k.line([[.2, -.17], [.38, -.17]], '#dfe6ea', .035); G.restore(); };
const DINGE = {
  leer: (k, v, m) => armRunter(k, v, m),
  leine(k, v, m) { const y = v.S + .22, C = v.S > 2 ? '#c93524' : '#2f6fb8', h = arm(k, v, m, m * .74, y); k.line([[m * .74, y], [m * .95, y - .45], [m * .78, y - .9], [m * .92, y - 1.2]], C, .1); halsband(k, m * .92, y - 1.42, C); h(); },
  steif(k, v, m) { const y = v.S + .2, C = '#c93524', h = arm(k, v, m, m * .72, y); k.line([[m * .72, y], [m * .88, y + .5], [m * 1.08, y + 1]], C, .1); halsband(k, m * 1.12, y + 1.2, C); h(); },
  gabel(k, v, m) { const y = v.S + .3, x = m * .74, C = '#dfe6ea', h = arm(k, v, m, x, y); k.kurve([[x - .05, y - .4], [x + .05, y - .4], [x + .035, y + .62], [x - .035, y + .62]], C, { edge: .03 }); k.kurve([[x - .17, y + .72], [x, y + .56], [x + .17, y + .72], [x + .16, y + .9], [x - .16, y + .9]], C, { edge: .03 }); for (const q of [-.13, -.045, .045, .13]) k.rect(x + q - .024, y + .82, .048, .36, C, { edge: .016, jit: .004 }); h(); },
  blumen(k, v, m) { const y = v.S + .12, x = m * .72, h = arm(k, v, m, x, y); for (const [a, b] of [[-.2, .5], [0, .64], [.2, .5], [-.1, .4], [.12, .38]]) k.line([[x, y - .1], [x + a, y + b]], F.gruen, .045); k.cut([[x - .07, y - .34], [x + .07, y - .34], [x + .27, y + .24], [x - .27, y + .24]], F.creme, { edge: .025 }); [[-.22, .52, F.rot], [.02, .7, F.gelb], [.24, .52, '#e98fae'], [-.08, .42, '#fff'], [.13, .37, F.rot]].forEach(([a, b, c]) => { for (let i = 0; i < 5; i++) k.dot(x + a + Math.cos(i * 1.257) * .075, y + b + Math.sin(i * 1.257) * .075, .062, c); k.dot(x + a, y + b, .045, c === F.gelb ? '#8a4a1c' : F.gelb); }); h(); },
  klammer(k, v, m, r) { const K = v.S + .02; armRunter(k, v, m); waeschklammer(k, m * .02, K + .36, 1, m, KLFARBE[Math.round(v.S * 50) % 3]); if (!r) for (const s of [-1, 1]) k.line([[s * .27, K + .66], [s * .07, K + .74]], TU, .035); },
  lupe(k, v, m, r) { const K = v.S + .52, x = m * (r ? .5 : .17), h = arm(k, v, m, m * .5, v.S + .02); k.line([[m * .52, v.S], [x + m * .16, K - .2]], '#7d4629', .09); k.dot(x, K, .3, F.gold); k.dot(x, K, .245, r ? '#bfe4ee' : '#dff4f8'); if (!r) { k.dot(x, K, .17, '#fffaf0'); k.dot(x + .02, K, .095, TU); k.dot(x + .05, K + .04, .03, '#fff'); } k.line([[x - .14, K + .08], [x - .06, K + .16]], '#fff', .035); h(); },
  rechner(k, v, m) { const y = v.S + .22, x = m * .74, h = arm(k, v, m, x, y); k.kurve([[x - .22, y - .02], [x + .22, y - .02], [x + .22, y + .3], [x + .22, y + .62], [x - .22, y + .62], [x - .22, y + .3]], '#4c5963', { edge: .03 }); k.flat(x - .16, y + .42, .32, .13, '#b7e0a8'); k.text('3+?', x + .13, y + .44, .11, TU, 'Atkinson', 'right'); for (let i = 0; i < 9; i++) k.dot(x - .11 + i % 3 * .11, y + .14 + (i / 3 | 0) * .1, .035, i === 2 ? F.rot : F.creme); h(); },
  finger(k, v, m) { const y = v.S + .42, x = m * .74; arm(k, v, m, x, y); k.kurve([[x - .14, y - .1], [x + .14, y - .1], [x + .17, y + .14], [x - .17, y + .14]], v.h, { edge: .025 }); for (let i = 0; i < 4; i++) k.kurve([[x - .15 + i * .085, y + .06], [x - .08 + i * .085, y + .06], [x - .075 + i * .1, y + .4 - Math.abs(i - 1.5) * .05], [x - .165 + i * .1, y + .4 - Math.abs(i - 1.5) * .05]], v.h, { edge: .022 }); k.kurve([[x - m * .14, y - .02], [x - m * .3, y + .14], [x - m * .26, y + .22], [x - m * .1, y + .1]], v.h, { edge: .022 }); },
  fern(k, v, m, r) { const K = v.S + .5, hs = [1, -1].map(s => arm(k, v, m * s, m * s * .36, K - .06)); for (const s of [-1, 1]) if (r) k.rect(s * .3 - .06, K - .02, .12, .2, '#241a22', { edge: .02 }); else { k.ell(s * .17, K, .19, .2, '#2c2a40', { n: 14, edge: .03 }); k.dot(s * .17, K, .135, '#7fc4dc'); k.line([[s * .17 - .07, K + .02], [s * .17 + .01, K + .1]], '#fff', .035); } if (!r) k.rect(-.05, K - .04, .1, .12, '#4c5963', { edge: .015 }); hs.forEach(h => h()); }
};
/* what the queue takes out, by the group of the first own text. More than one: everybody something else. null: nothing, they just stand there */
export const HOLT = { tier: ['leine', 'leine', 'steif', 'leine'], essen: ['gabel'], mensch: ['blumen'], derb: ['klammer'], kurz: ['lupe'], zahl: ['rechner', 'finger'], tasten: ['fern'], dino: ['fern'], nichts: ['fern'], leer: ['fern'], beleidigung: ['fern'], sexuell: ['fern'], offen: ['leine', 'gabel', 'fern', 'lupe', 'blumen', 'gabel', 'leine', 'lupe', 'fern'], voll: ['leine', 'gabel', 'fern', 'lupe', 'blumen', 'gabel', 'leine', 'lupe', 'fern'], ernst: null };

/* Cards are painted once per session and shared by everybody who looks the same; only the memory of the graphics card is given back */
const lager = {}, holeBild = (key, mach) => (lager[key] ??= (reseed(1000 + key.length * 37 + key.charCodeAt(0) * 7 + key.charCodeAt(1)), mach()));
const bild = (i, r) => holeBild(`${i}${r ? 'h' : 'v'}`, () => mensch(LEUTE[i], r)), sache = (i, d, r) => holeBild(`${i}${d}${r ? 'h' : 'v'}`, () => card(2.9, LEUTE[i].S + 2.3, k => DINGE[d](k, LEUTE[i], r ? -1 : 1, r), { cast: d !== 'leer' }));
const DACKEL = r => holeBild('dackel' + r, () => card(2.4, 1.5, k => { const D = '#8a4a26', D2 = '#5f2f16'; for (const x of [-.62, -.44, .32, .5]) k.rect(x - .06, .04, .13, .28, D2, { edge: .02 }); k.kurve([[-.74, .22], [.6, .22], [.7, .5], [.5, .66], [-.6, .62], [-.8, .5]], D); k.rect(-.45, .24, .8, .42, '#2f6b57', { edge: .03 }); k.line([[-.45, .46], [.35, .46]], F.gelb, .05); k.kurve([[-.74, .5], [-1, .84], [-.94, .9], [-.62, .6]], D, { edge: .025 }); k.kurve([[.42, .5], [.62, .5], [1.04, .62], [1.06, .76], [.8, .98], [.52, .98], [.42, .8]], D); k.kurve([[.46, .92], [.62, .92], [.64, .5], [.5, .4], [.38, .56]], D2, { edge: .025 }); k.dot(1.04, .73, .055, TU); k.dot(.78, .82, .035, TU); k.line([[.8, .6], [.96, .6]], D2, .02); if (r === 'k') waeschklammer(k, .98, .72, .55, -1, KLFARBE[1]); }));

class Wartender {
  constructor(i, ort) { this.i = i; this.v = LEUTE[i]; this.g = gruppe(G); this.p = gruppe(this.g); this.x = this.zx = ort[0]; this.z = this.zz = ort[1]; this.phase = i * 1.7 + L.length; this.warte = 0; this.dreh = -1; this.r = false; this.ding = 'leer'; this.huepf = this.lehn = this.lehnZ = 0; const m = bild(i, false); this.karte = put(this.p, new T.Mesh(m.geometry, m.material)); this.karte.castShadow = this.karte.receiveShadow = true; this.arm = put(this.p, new T.Mesh(sache(i, 'leer', false).geometry, m.material), 0, 0, .07); this.arm.castShadow = true; this.zeig(); this.y = hoehe(this.z); this.g.position.set(this.x, this.y, this.z); }
  zeig() { const s = sache(this.i, this.ding, this.r); this.karte.material = bild(this.i, this.r).material; this.arm.material = s.material; this.arm.geometry = s.geometry; this.arm.position.z = this.r && this.ding !== 'leer' ? -.05 : .07; }
  geh(x, z, nach = 0) { this.zx = x; this.zz = z; this.warte = nach; }
  sofort() { this.x = this.zx; this.z = this.zz; this.warte = 0; this.y = hoehe(this.z); this.g.position.set(this.x, this.y, this.z); }
  wende(nach) { this.dreh = -nach - 1; this.dreht = true; }
  tick(n) {
    let y = 0, r = Math.sin(n * .11 + this.phase) * .016; const dx = this.zx - this.x, dz = this.zz - this.z, d = Math.hypot(dx, dz);
    if (this.warte > 0) this.warte--; else if (d > .02) { const v = Math.min(d, Math.max(.16, d * .13)); this.x += dx / d * v; this.z += dz / d * v; y = Math.abs(Math.sin(n * 1.35 + this.phase)) * .11; r = Math.sin(n * 1.35 + this.phase) * .055; }
    this.huepf *= .55; this.lehn += (this.lehnZ - this.lehn) * .4; y += this.huepf; if (this.klatsch > 0) { this.klatsch--; y += Math.abs(Math.sin(n * .9 + this.phase)) * .2; r += Math.sin(n * .9 + this.phase) * .06; }
    if (this.dreht) { const t = ++this.dreh; if (t > 0) { const W = [.42, 1.12, null, -1.0, -.3, .14, 0]; if (t === 3) { this.r = !this.r; this.zeig(); } const w = W[t - 1] ?? 1.5; this.p.rotation.y = t === 3 ? -1.42 : w; y += [.1, .2, .24, .14, .03, 0, 0][t - 1] ?? 0; if (t >= 7) { this.dreht = false; this.p.rotation.y = 0; } } }
    this.y += (hoehe(this.z) - this.y) * .5; this.g.position.set(this.x, y + this.y, this.z); this.p.rotation.z = r + this.lehn; this.p.scale.y = 1 + (this.huepf < .02 ? Math.sin(n * .19 + this.phase) * .006 : 0);
  }
}

/* ---------- where they stand. In the hall one line along the back wall, front end left, that curls round at the right ---------- */
const HINTEN = -2.5, VORN = -1.45, STUFE = .85, hoehe = z => B.ortIst() === 'halle' && z < -2.05 ? STUFE : 0, reihe = (x0, x1, z, d = .86) => { const P = [], n = Math.round(Math.abs(x1 - x0) / d); for (let i = 0; i <= n; i++) P.push([x0 + (x1 - x0) * i / n, z + (i % 2 ? .1 : -.08)]); return P; };
const bogen = [...reihe(-7.5, 7.2, HINTEN), [7.7, -1.9], ...reihe(6.9, 3.5, VORN)];
const PLATZ = {
  omas: [[4, -.9], [4.85, -1.1], [5.7, -.9]], tuer: reihe(-.1, 8, HINTEN), eltern: bogen.slice(0, 22), voll: bogen, laenger: [...bogen, [2.75, VORN], [2.05, VORN - .1], [1.35, VORN]], kreis: [[-6.4, -1.5], [-5.6, -1.62], ...bogen, [2.75, VORN]],
  draussen: [[-2.05, -.55], ...reihe(-1.25, 7, -.95, .84)]
};
const DN = PLATZ.draussen.length, LINKS = [[-3.95, -.6], [-4.8, -.75], [-5.65, -.6]], MASSE = [...reihe(-8.4, -3.2, -1.7, .85), [-6.5, -.7], [-7.35, -.55], [-8.2, -.7]];
const FOLGE = [0, 1, 2, 9, 4, 6, 7, 5, 3, 8, 12, 11, 10, 13]; // who comes in which order
/* In the hall the back row stands on a long step, so that it looks over the heads of those in front */
function buehne() { if (!G) { G = gruppe(B.szene()); if (B.ortIst() === 'halle') put(G, card(18, 1.1, k => { k.rect(-8.9, .02, 17.8, STUFE - .1, '#8e2f3a', { edge: .04, jit: .01 }); k.rect(-8.95, STUFE - .12, 17.9, .14, '#c9a062', { edge: .03, jit: .01 }); for (let x = -8.4; x < 8.6; x += 1.4) { k.g.strokeStyle = '#6d2029'; k.g.lineWidth = .05; k.g.strokeRect(x + .1, .16, 1.2, STUFE - .42); } }, { px: 90 }), 0, 0, -2.12); } return G; }
/* everybody goes to his place; who is missing comes in from aussen */
function stellt(P, zack, aussen, von = 0) {
  buehne(); P.forEach(([x, z], k) => { const i = von + k; let p = L[i]; if (!p) { p = L[i] = new Wartender(FOLGE[i % FOLGE.length], zack ? [x, z] : aussen); if (Q.dinge) p.ding = Q.dinge[i % Q.dinge.length]; p.r = !!Q.rueck; p.zeig(); p.neu = true; } p.geh(x, z, zack ? 0 : p.neu ? (k - (Q.war ?? 0)) * 1.4 | 0 : k % 5); p.neu = false; if (zack) p.sofort(); }); Q.war = L.length;
}
/* the dog in his little coat: where he stands; versteckt: behind somebody's coat */
export function dackel(x, z, zack) { buehne(); if (!hund) { hund = gruppe(G, x, 0, z); const m = DACKEL(''); hund.m = put(hund, new T.Mesh(m.geometry, m.material)); hund.m.castShadow = true; hund.n = 0; if (!zack) hund.position.x = 9; } hund.z = [x, z]; if (zack) hund.position.set(x, 0, z); }
const alle = g => L.forEach(g);
/* the things: art is the group of the first own text. The people in front who have a hand free take one too */
function holt(art, zack) {
  const D = Q.dinge = (art in HOLT ? HOLT[art] : HOLT.offen) ?? ['leer']; const wer = i => D[i % D.length]; alle((p, i) => { p.ding = wer(i); p.zeig(); if (!zack) p.huepf = .16 + (i % 3) * .05; }); if (hund) { const m = DACKEL(D[0] === 'klammer' ? 'k' : ''); hund.m.material = m.material; } inHand.forEach(m => m.removeFromParent()); inHand = [];
  for (const [n, i] of [['ZAHL', 2], ['MAMA', 1]]) { const g = f(n); if (!g.g.visible) continue; if (Q.halten) g[zack ? 'sofort' : 'setz']({ armR: .25, foreR: -.22 }); if (D[0] === 'leer') continue; Q.halten = true; vornHand(g, wer(i), zack); } if (!zack && D[0] !== 'leer') { fx.papier(); fx.wusch(0); }
}
/* a single thing without an arm, for the characters who have arms of their own */
function vornHand(g, d, zack) {
  if (d === 'fern' || d === 'lupe' || d === 'klammer') { const e = g.eyes[0], y = e.g.position.y, m = holeBild('gesicht' + d, () => card(d === 'klammer' ? 2.6 : 1, 1, k => { if (d === 'klammer') waeschklammer(k, 0, .4, 1.15, 1, KLFARBE[0]); else if (d === 'fern') { for (const s of [-1, 1]) { k.ell(s * .2, .5, .2, .22, '#2c2a40', { n: 14, edge: .03 }); k.dot(s * .2, .5, .14, '#7fc4dc'); k.line([[s * .2 - .07, .52], [s * .2 + .01, .6]], '#fff', .035); } k.rect(-.05, .46, .1, .12, '#4c5963', { edge: .015 }); } else { k.line([[.2, .3], [.4, .04]], '#7d4629', .09); k.dot(.02, .55, .3, F.gold); k.dot(.02, .55, .245, '#dff4f8'); k.dot(.02, .55, .17, '#fffaf0'); k.dot(.04, .55, .095, TU); } })), q = new T.Mesh(m.geometry, m.material); put(g.head, q, d === 'lupe' ? .2 : .01, y - (d === 'klammer' ? .62 : .5), .24); inHand.push(q); return; }
  const m = holeBild('solo' + d, () => card(1.4, 3, k => { const v = { S: 1.2, c: 'rgba(0,0,0,0)', h: 'rgba(0,0,0,0)' }; ohneArm = true; try { DINGE[d](k, v, .0001, false); } finally { ohneArm = false; } })), h = g.armR.userData.hand, q = new T.Mesh(m.geometry, m.material);
  const s = gruppe(h, 0, 0, .06); put(s, q, 0, -HAND_Y[d], 0); inHand.push(s); s.halt = () => { s.rotation.z = -(g.P.armR + g.P.foreR) - g.P.lean; }; s.halt(); g[zack ? 'sofort' : 'setz']({ armR: 1.6, foreR: 1.2 });
}
const HAND_Y = { leine: 1.35, steif: 1.4, gabel: 1.5, blumen: 1.32, rechner: 1.42, finger: 1.62 };

/* A wave from the dinosaur outwards: whoever stands next to him turns first. The characters in front turn over like a sheet of paper and then look at the new first one, except the director: she is last and looks the wrong way. Then one more in the crowd, late */
const VORNE = ['KLASSE', 'ZAHL', 'IDA', 'MAMA', 'MUTTER', 'KOWALKE'], NEUVORN = 1.15, welle = x => Math.min(9, Math.abs(x - NEUVORN) * 1.25 | 0), blicke = (w, zack) => f(w)[zack ? 'sofort' : 'setz']({ lookX: w === 'MAMA' ? -1 : Math.sign(NEUVORN - f(w).Z.x), lookY: w === 'MAMA' ? 0 : .5 });
async function blatt(g, nach) { const alt = Q; await warte(nach * TAKT); for (const r of [.5, 1.15, 1.5, -1.3, -.6, .12, 0]) { if (Q !== alt) break; g.g.rotation.y = r; g.impuls({ sq: .03, nod: .02 }); await warte(TAKT); } g.g.rotation.y = 0; }
async function dreht(zack) {
  Q.rueck = !Q.rueck; Q.stille = true; if (zack) { for (const w of VORNE) if (f(w).g.visible) blicke(w, true); alle(p => { p.r = Q.rueck; p.dreht = false; p.p.rotation.y = 0; p.zeig(); }); if (hund) hund.scale.x = -1; return; }
  const spaet = L.reduce((a, p, i) => Math.abs(p.x - .15) < Math.abs(L[a].x - .15) ? i : a, 0); alle((p, i) => p.wende(i === spaet ? 24 : welle(p.x)));
  fx.wusch(-1); fx.papier(1); for (const w of VORNE) { const g = f(w); if (g.g.visible) blatt(g, w === 'MAMA' ? 14 : welle(g.P.x)).then(() => blicke(w, false)); }
  await warte(.09); fx.papier(1); fx.wusch(1); B.beben(.5); if (hund) hund.dreh = 3; await warte(.16); fx.papier(.8); fx.klatsch(); await warte(.5); fx.papier(1); fx.trappel(); await warte(1.25); fx.papier(.5); await warte(.5); // the late one
}
/* everybody one step closer together, towards the front */
function rueckt(zack) { if (Q.eng) return; Q.eng = true; alle((p, i) => { const m = p.zx < .6 ? -1.6 : 5; p.geh(p.zx + (m - p.zx) * .1, p.zz + .12, zack ? 0 : i % 4); if (zack) p.sofort(); }); if (!zack) fx.trappel(); }

/* art as in the script: omas tuer eltern voll laenger kreis draussen | holt (gruppe) | draengelt klatscht nickt rueckt | waechst haelt warnschild mittendrin | dreht */
export async function schlange(art, zack, gruppeWas) {
  if (art === 'holt') return holt(gruppeWas, zack); if (art === 'dreht') return dreht(zack); if (art === 'rueckt') return rueckt(zack);
  if (art === 'klatscht') { if (zack) return; alle(p => { p.klatsch = 16; }); fx.applaus(); return; }
  if (art === 'nickt') { if (zack) return; for (let i = 0; i < 2; i++) { alle(p => { p.p.scale.y = .95; p.huepf = -.07; }); await warte(.2); } return; }
  if (art === 'draengelt') { if (zack) return; fx.trappel(); for (const l of [-.17, .1, -.13, 0]) { alle((p, i) => { p.lehnZ = l * (i % 2 ? 1 : .6); if (l) p.huepf = .1; }); await warte(.17); } return; }
  if (art === 'haelt') { const b = f('BRÖMMEL'); b[zack ? 'sofort' : 'setz']({ armL: -.25, foreL: .3, armR: 1.32, foreR: -.05, lean: -.08, lookX: 1, lookY: -.3 }); if (b.zeigt.kescher) b.zeigt.kescher.visible = false; if (L[0]) { L[0].lehnZ = .05; L[0].geh(-1.88, -.35); if (zack) L[0].sofort(); } if (!zack) fx.klatsch(); return; }
  if (art === 'warnschild') { if (L.length < DN + 3) await schlange('waechst', true); stellt(MASSE, zack, [-9.5, -1], DN + 3); if (!Q.warn) { const g = Q.warn = gruppe(G, -4.7, 0, .9); put(g, holeSchild(), 0, 0, 0); if (!zack) { fx.klatsch(); fx.trappel(); g.rotation.z = -.3; warte(TAKT).then(() => { g.rotation.z = .06; }).then(() => warte(TAKT)).then(() => { g.rotation.z = -.02; }); } } return; }
  if (art === 'waechst') { if (!L.length) stellt(PLATZ.draussen, true, [9, -1]); stellt(LINKS, zack, [-9.5, -.7], DN); if (!zack) fx.trappel(); return; }
  if (art === 'mittendrin') { if (L.length < DN + 3) await schlange('waechst', zack); L[DN].geh(-4, -.12); L[0].geh(-1.98, -.12); L[DN + 1].geh(-4.85, -.3); L[DN + 2].geh(-5.7, -.15); if (zack) alle(p => p.sofort()); if (!zack) fx.trappel(); return; }
  const neu = PLATZ[art]; if (!neu) return console.warn('Unbekannt: @schlange', art); Q.art = art; stellt(neu, zack, art === 'laenger' ? [0, -2.4] : [9.2, -1.6]); if (!zack && art !== 'omas') fx.trappel(); if (art === 'omas') dackel(2.75, 1, zack); else if (art === 'draussen') dackel(-.05, -.3, zack); else dackel(...art === 'tuer' || art === 'eltern' ? [-2.35, .85] : [2.45, -.75], zack);
}
const holeSchild = () => card(2.6, 2.6, k => { k.rect(-.05, .05, .1, 1.3, '#8a5a34', { edge: .03 }); k.ell(0, .1, .36, .09, '#6b4f2a', { edge: .03 }); k.cut([[-1.18, 1.05], [1.18, 1.03], [1.16, 2.3], [-1.17, 2.32]], F.gelb, { edge: .045 }); k.g.strokeStyle = TU; k.g.lineWidth = .04; k.g.strokeRect(-1.05, 1.17, 2.1, 1.02); k.text('VORSICHT,', 0, 1.8, .27); k.text('SCHLANGE!', 0, 1.42, .3, F.rot); }, { px: 200, glow: '#ffffff', glowI: .12 });
/* for "It has eaten the dog?": he walks in between the legs until only his tail looks out */
export function hundWeg(zack) { if (!hund) return; hund.scale.x = -1; dackel(-4.3, -.2, zack); if (!zack) return warte(.8); }
export const wieViele = () => L.length;
/* the line moves on by itself: every few seconds everybody takes the place in front of him, the first one goes round to the end. Only while nobody has turned round and the board is still there */
export const steht = () => { Q.stille = true; };

B.schritte.add(n => {
  if (!G) return; for (const p of L) p.tick(n); for (const s of inHand) s.halt?.();
  if (hund) { hund.n++; const [x, z] = hund.z, dx = x - hund.position.x, dz = z - hund.position.z, d = Math.hypot(dx, dz), v = Math.min(d, .3); if (d > .02) { hund.position.x += dx / d * v; hund.position.z += dz / d * v; } hund.position.y = d > .05 ? n % 2 * .07 : 0; hund.rotation.z = d > .05 ? 0 : Math.sin(n * .5) * .012; if (hund.dreh && !--hund.dreh) hund.scale.x *= -1; }
  if (Q.art === 'kreis' && !Q.stille && n % 58 === 0 && L.length) { const P = L.map(p => [p.zx, p.zz]), e = L.shift(); L.push(e); L.forEach((p, i) => { if (p === e) return; p.geh(...P[i], i % 6); }); e.x = .9; e.z = -1.95; e.geh(...P.at(-1), 5); }
  else if (n % 23 === 0 && L.length) { const p = L[(n * 7 / 23 | 0) % L.length]; p.lehnZ = p.lehnZ ? 0 : (n % 46 ? .05 : -.05); }
});
B.raeumer.add(() => { inHand.forEach(m => m.removeFromParent()); inHand = []; if (G) { G.removeFromParent(); G = null; for (const k in lager) { const m = lager[k]; m.geometry.dispose(); m.material.map.dispose(); m.material.bumpMap?.dispose(); m.material.dispose(); } } L = []; Q = {}; hund = null; });
