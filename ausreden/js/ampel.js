// Act 2: the traffic light with its box, the building fence with its signs, and the board with the kinds of ice cream. Red belongs to the lamp: nothing else on the street is red.
import { card, paint, put, gruppe, reseed } from './papier.js';
import { rund, innen, hell, hof, klar, ZEIT } from './pappe11.js';
import { st } from './buehne.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, S = 'Atkinson', TINTE = '#26303c';
export const NUMMER = '030 23125 011'; // from a range that is kept free for films

/* one card: low boards in front of the pit, a U-turn sign that can be read from the ice-cream van, the arrow to the school, the way for people on foot */
function schilder(g) {
  reseed(1201); return put(g, card(6.6, 4.8, k => { // x of the street minus 7
    const x = q => q - 7; for (const q of [4.3, 5.7, 8.2, 9.9]) { k.rect(x(q) - .055, 0, .11, q < 6 ? 3.3 : 1.3, '#8d9299', { edge: .02 }); } k.rect(x(6.4) - .045, 0, .09, 2.3, '#8d9299', { edge: .02 });
    for (const y of [.42, .92]) { const p = k.rect(x(4.1), y, 6, .3, '#fffaf0', { edge: .03 }); innen(k, p, () => { for (let q = 3.6; q < 10.6; q += .62) k.cut([[x(q), y - .02], [x(q + .3), y - .02], [x(q + .48), y + .34], [x(q + .18), y + .34]], '#f2b632', { edge: 0, shade: 0, jit: 0 }); }); }
    for (const q of [4.6, 7.4, 9.4]) { k.kurve([[x(q) - .1, 1.22], [x(q) + .1, 1.22], [x(q) + .1, 1.44], [x(q) - .1, 1.44]], '#ffcf57', { edge: .02 }); }
    const y = q => q - 7.13;
    k.rect(y(4.14), 3.16, 1.72, 1.4, '#fffdf4', { edge: .045 }); k.g.strokeStyle = TINTE; k.g.lineWidth = .035; k.g.strokeRect(y(4.23), 3.25, 1.54, 1.22); // no red here: a black arrow, struck out in black
    k.g.lineWidth = .11; k.g.lineCap = 'round'; k.g.beginPath(); k.g.moveTo(y(5.22), 3.8); k.g.lineTo(y(5.22), 4.05); k.g.arc(y(5), 4.05, .22, 0, Math.PI); k.g.lineTo(y(4.78), 3.92); k.g.stroke(); k.cut([[y(4.6), 3.98], [y(4.96), 3.98], [y(4.78), 3.74]], TINTE, { edge: 0, jit: 0 }); k.line([[y(4.5), 3.76], [y(5.5), 4.36]], '#fffdf4', .13); k.line([[y(4.5), 3.76], [y(5.5), 4.36]], TINTE, .07); k.text('Wenden', y(5), 3.51, .225, TINTE); k.text('verboten', y(5), 3.31, .205, TINTE);
    k.cut([[x(4.5), 2.5], [x(5.62), 2.5], [x(5.9), 2.77], [x(5.62), 3.04], [x(4.5), 3.04]], '#f2c14e', { edge: .035 }); k.text('Schule,', x(4.62), 2.8, .185, TINTE, 'Bowlby', 'left'); k.text('Lieferung', x(4.62), 2.59, .165, TINTE, 'Bowlby', 'left');
    // people on foot
    k.ell(x(6.4), 2.6, .43, .43, '#2f6fb4', { n: 26, edge: .04 }); k.g.strokeStyle = '#fffdf4'; k.g.lineWidth = .025; k.g.beginPath(); k.g.arc(x(6.4), 2.6, .37, 0, 7); k.g.stroke(); const w = '#fffdf4', a = x(6.4); k.dot(a + .02, 2.83, .07, w); k.line([[a, 2.7], [a - .02, 2.52]], w, .11); k.line([[a - .02, 2.5], [a - .15, 2.31]], w, .06); k.line([[a, 2.5], [a + .1, 2.4], [a + .13, 2.3]], w, .06); k.line([[a + .02, 2.7], [a + .17, 2.58]], w, .045); k.line([[a - .02, 2.7], [a - .15, 2.55]], w, .045);
    k.rect(a - .62, 1.72, 1.24, .4, '#fffdf4', { edge: .03 }); k.text('Fußgänger frei', a, 1.86, .148, TINTE);
  }, { px: 150, cast: false }), 7, 0, -.78);
}

export function ampelbau(g, zeit) {
  const signs = schilder(g); reseed(1202); const A = gruppe(g, 3.2, 0, -.7), LX = 0, RY = 5.3, GEH = '#3c454c';
  put(A, card(1.9, 6.3, k => { k.cut([[-.62, .02], [.62, .02], [.5, .3], [-.5, .3]], '#f2b632', { edge: .035 }); k.rect(-.36, .28, .72, .34, '#d9d4c6', { edge: .03 }); k.rect(-.075, .5, .15, 2.75, '#8d9299', { edge: .025 }); k.line([[.03, .6], [.03, 3.1]], '#b9bec2', .025);
    rund(k, -.56, 3.1, 1.12, 2.96, .24, GEH, { edge: .055 }); rund(k, -.47, 3.19, .94, 2.78, .18, '#2b3238', { edge: 0 }); const linse = (y, c, d) => { k.dot(LX, y, .41, '#1a1f23'); k.dot(LX, y, .37, c); k.dot(-.1, y + .13, .09, d); }; linse(RY, '#5b1f1c', '#7c3a34'); linse(RY - .9, '#4d421d', '#6a5d30'); linse(RY - 1.8, '#1f4030', '#365c49'); }, { px: 130, cast: false }));
  const an = gruppe(A, LX, RY, .03); hell(put(an, card(1, 1, k => { k.dot(0, .5, .4, '#e22718'); k.dot(0, .5, .33, '#ff3b26'); k.dot(-.02, .52, .2, '#ff6a4c'); k.dot(-.11, .63, .085, '#ffd0bf'); }, { px: 170 }), 0, -.5, 0)); const schein = put(an, hof(1.55, '255,52,30', .78), 0, 0, .06);
  // hoods throw a little shade over each lens
  put(A, card(1.1, 2.6, k => { for (const y of [2.06, 1.16, .26]) { k.g.strokeStyle = '#20272c'; k.g.lineWidth = .1; k.g.beginPath(); k.g.arc(0, y, .43, .35, Math.PI - .35); k.g.stroke(); } }, { px: 130, cast: false }), 0, RY - 2.06, .05);
  let ist = 'aus', nr = 0; const zeig = w => { an.visible = w; };
  const ampel = { setz: (w, zack) => { nr++; const neu = w !== ist; ist = w; zeig(w === 'rot'); if (neu && w === 'rot' && !zack) fx.klack(.4); }, flackert: async zack => { const ich = ++nr; ist = 'rot'; if (zack) { zeig(true); return; } for (const [w, s] of [[1, .3], [0, .14], [1, .2], [0, .85], [1, .1]]) { if (ich !== nr) return; zeig(!!w); if (!w) fx.summton(.4); else if (s === .1) fx.klack(.4); /* dark for so long that one begins to hope */ await warte(s); } } };

  /* the box: flap with the knob, very small print, a label that is half torn off, behind it a number */
  const K = gruppe(A, .7, 1.36, .08); put(K, card(1.4, 1.85, k => { rund(k, -.58, .05, 1.16, 1.7, .08, '#b7c0c2', { edge: .045 }); k.g.strokeStyle = 'rgba(60,70,76,.4)'; k.g.lineWidth = .014; k.g.strokeRect(-.52, .11, 1.04, 1.58); for (const [x, y] of [[-.49, .14], [.49, .14], [-.49, 1.66], [.49, 1.66]]) k.dot(x, y, .022, '#6b757a');
    rund(k, -.43, 1.03, .86, .6, .06, '#5d6a70', { edge: .012 }); k.rect(-.46, .545, .92, .43, '#fffdf4', { edge: .012 }); ['Beide Seiten gedrückt.', 'Zur Sicherheit: Rot.', 'Knopf gesperrt.', 'Bitte warten.'].forEach((t, i) => k.text(t, -.42, .875 - i * .098, .076, TINTE, S, 'left'));
    k.rect(-.46, .13, .92, .36, '#fffdf4', { edge: .012 }); k.text('Bei Störung:', -.42, .37, .092, TINTE, S, 'left'); k.text(NUMMER, 0, .2, .9 * .125, TINTE, 'Bowlby'); }, { px: 420, cast: false }));
  const knopf = gruppe(K, 0, 1.33, .03); put(knopf, card(.62, .62, k => { k.dot(0, .31, .25, '#39434a'); k.dot(0, .31, .215, '#c07a08'); k.dot(-.01, .325, .19, '#ffb910'); k.dot(-.06, .39, .05, '#fff0b0'); }, { px: 320, cast: false }), 0, -.31, 0);
  const klappe = gruppe(K, 0, 1.66, .07); klar(put(klappe, card(1, .72, k => { const p = rund(k, -.45, .03, .9, .65, .06, 'rgba(196,232,244,.24)', { edge: 0, shade: 0 }); k.g.strokeStyle = 'rgba(255,255,255,.95)'; k.g.lineWidth = .022; k.g.stroke(p); k.g.strokeStyle = 'rgba(60,80,92,.7)'; k.g.lineWidth = .008; k.g.stroke(p); k.line([[-.36, .22], [-.16, .58]], 'rgba(255,255,255,.75)', .035); k.line([[-.28, .2], [-.14, .46]], 'rgba(255,255,255,.55)', .015); k.flat(-.43, .06, .86, .16, 'rgba(255,253,244,.94)'); k.text('Nur Bauleitung', 0, .1, .92 * .103, TINTE); for (const x of [-.3, .3]) k.rect(x - .06, .645, .12, .04, '#6b757a', { edge: 0 }); }, { px: 420 }), 0, -.68, 0));
  const riegel = put(K, card(.3, .16, k => rund(k, -.1, .03, .2, .09, .03, '#39434a', { edge: .012 }), { px: 320, cast: false }), 0, .955, .09); riegel.visible = false; // the flap is locked
  let bald = null, fest = false; // what it will be in a moment: this counts for the state
  const etikett = gruppe(K, 0, .13, .035), vornE = put(etikett, card(1.1, .5, k => { k.cut([[-.47, .02], [.4, .02], [.47, .12], [.36, .17], [.45, .25], [.33, .3], [.41, .38], [-.47, .38]], '#ffd23f', { edge: .014, jit: .008 }); k.text('Leihampel', -.425, .205, .145, TINTE, 'Bowlby', 'left'); k.text('bis zum', -.42, .08, .085, TINTE, S, 'left'); }, { px: 420, cast: false })), hintenE = put(etikett, card(1.1, .5, k => { k.cut([[-.47, .02], [.4, .02], [.47, .12], [.36, .17], [.45, .25], [.33, .3], [.41, .38], [-.47, .38]], '#f0e4c0', { edge: .014, jit: .008 }); }, { px: 200, cast: false }));
  // the hand of the child, only for the picture from close by: without | under the flap | on the knob | pressing
  const hand = gruppe(K, 0, 1.33, .3), HAND = [null, [-.5, -.26], [-.05, -.02], [0, 0]]; put(hand, card(1.1, 1.6, k => { k.kurve([[-.2, .0], [.24, .0], [.2, .62], [-.17, .62]], '#2a9d9a', { edge: .03 }); k.rect(-.2, .56, .43, .1, '#1f7a7a', { edge: .02 }); k.kurve([[-.15, .64], [.17, .64], [.21, .92], [.14, 1.06], [-.14, 1.06], [-.18, .84]], '#d99f6e', { edge: .024 }); k.kurve([[-.085, .98], [.05, .98], [.055, 1.38], [-.01, 1.45], [-.075, 1.38]], '#d99f6e', { edge: .022 }); k.kurve([[-.045, 1.35], [.02, 1.35], [.015, 1.42], [-.035, 1.42]], '#f3cda6', { edge: 0 }); for (const x of [.07, .13]) k.line([[x, .92], [x + .005, 1.05]], '#c98a5a', .016); k.kurve([[-.17, .78], [-.25, .9], [-.21, 1.02], [-.13, .96]], '#d99f6e', { edge: .02 }); }, { px: 380, cast: false }), .01, -1.43, 0); hand.visible = false; hand.rotation.z = -1.15; let hw = 0;
  const flapp = p => { klappe.rotation.x = -1.95 * p; }; let auf = 0, eck = 0;
  const kasten = {
    gleich: z => { bald = z; },
    klappe: async (o, zack) => { const z = o ? 1 : 0; bald = null; fest = false; if (z === auf && !riegel.visible) return flapp(z); auf = z; if (o) riegel.visible = false; if (zack) return flapp(z); fx.klack(.4); for (const p of o ? [.5, 1.1, 1] : [.4, 0, .1, 0]) { flapp(p); await warte(TAKT); } },
    hand: async (w, zack) => { const von = HAND[hw] ?? [-1.3, -.6], z = HAND[w]; hw = w; if (!z || zack) { hand.visible = !!z; if (z) hand.position.set(z[0], 1.33 + z[1], .3); return; } hand.visible = true; for (const p of w === 3 ? [1] : [.35, .8, 1.04, 1]) { if (hw !== w) return; hand.position.set(von[0] + (z[0] - von[0]) * p, 1.33 + von[1] + (z[1] - von[1]) * p, .3); await warte(TAKT); } },
    /* it springs shut and locks */
    gesperrt: async (o = true, zack) => { const p = o && kasten.klappe(false, zack); fest = !!o; if (p && !zack) await p; riegel.visible = !!o; },
    druck: async zack => { if (zack) return; fx.tock(.3); for (const s of [.8, .74, .78, 1]) { knopf.scale.set(s, s, 1); knopf.position.y = 1.33 - (1 - s) * .05; await warte(s === .78 ? .2 : TAKT); } },
    /* um: it folds down along its lower edge and stays like that */
    aufkleber: async (um, zack) => { const z = um ? 1 : 0, setz = p => { etikett.rotation.x = p * 2.9; vornE.visible = p < .5; hintenE.visible = p >= .5; }; if (zack || z === eck) { eck = z; return setz(z); } eck = z; fx.papier(.7); if (um) for (const p of [.06, .02, .08, .3, .62, 1.04, .97, 1]) { setz(p); await warte(TAKT); } else setz(0); },
    ort: [3.9, 1.36, -.55], g: K
  };
  return { g: A, ampel, kasten, schilder: signs, zustand: () => ({ ampel: ist, kasten: { auf: bald ?? auf, eck, riegel: fest } }), tick: () => { const d = st.dunkel || st.hell < .4 ? 1.25 : 1; if (Math.abs(schein.scale.x - d) > .01) { const s = schein.scale.x + (d - schein.scale.x) * .3; schein.scale.set(s, s, 1); } }, zurueck: () => { ampel.setz('rot', true); kasten.klappe(false, true); riegel.visible = false; kasten.aufkleber(false, true); kasten.hand(0, true); knopf.scale.set(1, 1, 1); knopf.position.y = 1.33; } };
}

/* ---------- the board: the clock of episode 11 ---------- */
const SORTEN = [['zitrone', 'Zitrone', '#ffe873'], ['erdbeere', 'Erdbeere', '#ffb3c8'], ['blau', 'Blau', '#9fd0ff'], ['banane', 'Banane', '#fff3b8']];
export function tafelbild(k, da, text, B = 1.3, H = 1.72) { // da: per kind 1 there, .5 half wiped, 0 gone. text: what the hero wrote instead
  k.rect(-B / 2 + .05, .05, B - .1, H - .1, '#a9713f', { edge: .035, jit: .015 }); k.flat(-B / 2 + .13, .13, B - .26, H - .26, '#2c4a45'); const G = k.g, w = (y, a) => { for (let i = 0; i < 6; i++) k.line([[-.44, y + (i - 2.5) * .035], [.44 - (i % 3) * .06, y + (i - 2.5) * .035 + .015]], `rgba(235,245,238,${a})`, .035); };
  if (text) { w(.95, .05); w(.5, .05); const [a, b] = text.split(/(?<=:) /); G.save(); k.text(a, 0, b ? 1.04 : .8, .27, '#fdfbf0', S); if (b) { k.text(b, 0, .42, .5, '#fdfbf0', S); k.line([[-.4, .3], [.42, .33]], 'rgba(253,251,240,.8)', .03); } G.restore(); return; }
  SORTEN.forEach(([id, t, c], i) => { const y = 1.27 - i * .345, q = da[id]; if (q < 1) w(y + .08, q ? .16 : .1); if (q > 0) { G.save(); if (q < 1) { G.beginPath(); G.rect(.06, 0, 2, 3); G.clip(); } k.text(t, 0, y, .262, c, S); k.text(t, .006, y + .004, .262, 'rgba(255,255,255,.25)', S); G.restore(); } });
}
export function tafel11(g, wagen, mast) {
  const B = 1.3, H = 1.72, PX = 240, G = gruppe(g); let nr = 0, da = {}, text = null; const m = put(G, card(B, H, k => tafelbild(k, {}, null), { px: PX, cast: false })); put(G, card(.5, .3, k => k.line([[-.2, .02], [0, .24], [.2, .02]], '#d9c49a', .03), { px: 120, cast: false }), 0, H - .06, -.01);
  const male = () => { reseed(1210); m.material.map.image = paint(B, H, k => tafelbild(k, da, text), PX); m.material.map.needsUpdate = true; };
  const amWagen = () => { r.wo = 'wagen'; G.position.set(-2.05, 2.62, -1.34); G.rotation.z = -.012; }, amMast = () => { r.wo = 'haengt'; G.position.set(3.2, 3.1, -.58); G.rotation.z = .02; };
  const wisch1 = async (s, zack) => { if (!(s in da) || !da[s]) return; const ich = nr; if (!zack) { da[s] = .5; male(); fx.wischt(-.2); await warte(.22); if (ich !== nr) return; } da[s] = 0; male(); };
  const geht = new Set(); // is being wiped off: as good as gone
  const r = { g: G, wo: 'wagen', ort: [-2.05, 3.4, -1.3], zustand: () => ({ wo: r.wo, text, da: SORTEN.map(([s]) => da[s] && !(geht.has(s)) ? 1 : 0) }), wisch: async (s, zack) => { nr++; for (const q of s === 'rest' ? ['blau', 'banane'] : [s]) await wisch1(q, zack); }, vor: L => L.forEach(q => geht.add(q)), leer: () => { nr++; for (const [s] of SORTEN) da[s] = 0; text = null; male(); amWagen(); },
    /* under the red lamp, where the other two lamps would be: nobody needs them */
    haengt: (t = 'Heute: Rot.', zack) => { nr++; text = t; for (const [s] of SORTEN) da[s] = 0; male(); amMast(); if (!zack) fx.klack(.3); }, zurueck: () => { nr++; geht.clear(); text = null; for (const [s] of SORTEN) da[s] = 1; male(); amWagen(); } }; return r;
}
