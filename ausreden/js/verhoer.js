// Endless interrogation, case by case: somebody gets the blame, and that claim comes back in the next questions, in a trap, in the statement and as a witness in the next case.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx } from './ton.js';
import { spiele, fluss } from './musik.js';
import { tippe, waehle, finde, hinweis, urteil } from './tippen.js';
import { profil, schwaeche, sichern } from './speicher.js';
import { paint, F } from './papier.js';
import { START, saetzeVon, DING, WO, WEIL, WO3, WEIL3, WO4, WEIL4, WEIL5, FRECH, punkt, THEMEN, JA, NEIN, fuerWen } from './texte.js';
import { TAETER, danach, satz, WER, WO2, REPARATUR, AUSSAGE } from './faelle.js';
import { warte } from './uhr.js';
import { ladeSaetze } from './stimme.js';
import { regieKostuem } from './kostuem.js';

export const RANG = [[0, 'Vertretung der Vertretung'], [4, 'Nachtwache auf Probe'], [8, 'Vize-Statue'], [12, 'Oberausrede'], [17, 'Lügenbaron'], [24, 'Kaiser der Ausreden']];
export const rang = n => RANG.filter(r => n >= r[0]).pop()[1];

const zieh = (a, alt) => { let x; do x = a[Math.random() * a.length | 0]; while (alt.includes(x) && Math.random() < .93); alt.push(x); if (alt.length > Math.min(8, a.length - 1)) alt.shift(); return x; };
const eins = a => a[Math.random() * a.length | 0], alt = { t: [], f: [], a: [], d: [], o: [], w: [], n: [] };
/* how much a text trains what this player finds hard: slow patterns and words that were mistyped on the latest days */
function uebung(text) {
  const g = finde(text), T = profil().tage ?? {}, W = {}; for (const k of Object.keys(T).sort().slice(-14)) for (const [w, n] of Object.entries(T[k].w ?? {})) W[w] = (W[w] ?? 0) + n;
  return g.reduce((x, q) => x + schwaeche(q.g), 0) / (g.length || 1) + Math.min(1.5, text.toLowerCase().split(/[^a-zäöüß]+/).reduce((x, w) => x + (W[w] ?? 0), 0) * .3);
}
const beste = (n, f) => Array.from({ length: n }, f).map(x => [x, uebung(x) + Math.random() * .4]).sort((x, y) => y[1] - x[1])[0][0];
/* places and reasons with digits and rare letters only once episode 3 has introduced them, signs once episode 4 has, and only in the bold answer: the safe one stays easy */
const war = s => (profil().gesehen ?? []).includes(s), neu = (schwer, leicht, drei, vier, fuenf) => { const L = [...war('zwoelf') ? [drei] : [], ...war('antwort') ? [vier, vier] : [], ...war('neun') && fuenf ? [fuenf, fuenf] : []]; return schwer && L.length && Math.random() < .6 + .1 * L.length ? eins(L) : leicht; };
const ort = schwer => zieh(neu(schwer, WO, WO3, WO4), alt.o), grund = schwer => zieh(neu(schwer, WEIL, WEIL3, WEIL4, WEIL5), alt.w);
const frech = (was, x) => { const L = [...war('antwort') ? [FRECH[was + 4]] : [], ...war('neun') && !x.includes('"') ? [FRECH[was + 5], FRECH[was + 5]] : []]; return eins(L.length && Math.random() < .5 + .1 * L.length ? eins(L) : FRECH[was]); }; // one quotation in a sentence is enough
/* short and bold answer to a question about a culprit; after episode 5 some know a bolder one */
const paar = (t, k) => t.neu?.[k] && war('neun') && Math.random() < .65 ? [t[k][0], t.neu[k]] : t[k];
/* a question without memory */
export function frage(t = zieh(THEMEN, alt.t)) {
  const f = zieh(t.f, alt.f), frei = t.a.filter(a => !alt.a.includes(a)), a = beste(3, () => eins(frei.length ? frei : t.a)); alt.a.push(a); if (alt.a.length > 6) alt.a.shift(); const d = zieh(DING, alt.d);
  return { f, a: a.replace('{n}', d[0]).replace('{a}', d[1] ?? d[0]).replace('{o}', () => ort()).replace('{w}', () => grund()) };
}
const nasenBild = () => paint(.6, .7, k => { k.kurve([[-.2, .1], [-.05, .04], [.1, .04], [.24, .1], [.2, .24], [.08, .34], [.06, .62], [-.06, .62], [-.08, .34], [-.2, .24]], '#e8604c', { edge: .04 }); k.dot(-.09, .12, .035, '#8c1f12'); k.dot(.1, .12, .035, '#8c1f12'); }, 150);

/* the interrogator's file: what the player claimed. Turned over during the trap question */
function akte() {
  const k = R.el('div', 'zettel akte leer'), p = R.el('div', 'p'), Z = {}; k.append(p); p.append(R.el('b', '', 'Akte')); for (const [w, t] of [['wer', 'Schuld'], ['wo', 'Du warst'], ['weil', 'Weil']]) { const z = R.el('div', 'zeile'), v = R.el('span'); z.append(R.el('small', '', t), v); z.hidden = true; p.append(z); Z[w] = [z, v]; }
  return { k, setz(w, t) { Z[w][1].textContent = t; Z[w][0].hidden = false; k.classList.remove('leer'); fx.papier(.5); }, zu(an) { k.classList.toggle('zu', an); fx.papier(); }, neu() { for (const w in Z) Z[w][0].hidden = true; k.classList.add('leer'); } };
}
const fuell = (t, o) => punkt(t.replace(/\{(.)\}/g, (_, k) => o[k]));

export async function spieleVerhoer() {
  const stand = document.querySelector('#stand'), H = B.fig.HELD, p = profil(); let zeuge = TAETER.find(t => t.id === p.verhoer), wer = zeuge ? danach(zeuge.wer) : 'BRÖMMEL', punkte = 0, bisher = p.best, nasen = 3, runde = 0, erste = true, taeter = null;
  const stell = () => { if (wer === 'BRÖMMEL') B.fig[wer].setz({ armR: .25, foreR: .3 }); }; B.fig['BRÖMMEL'].lampe.visible = false;
  B.setzOrt('verhoer'); regieKostuem('wache'); H.nase.visible = false; H.haelt = false; H.setz({ armR: .12, foreR: -.12 }); B.auf(wer, -2.75, { sofort: 1, z: .7 }); B.auf('HELD', 2.15, { sofort: 1 }); B.schuss('zwei', true); B.licht(.2, 2.1, .42, 1); spiele('verhoer', true); stell();
  const zahl = R.el('div', 'zahl', '0'), nb = [0, 1, 2].map(nasenBild), A = akte(); stand.replaceChildren(...nb, zahl, A.k); ladeSaetze(saetzeVon(wer)); await R.vorhang(true);
  const sag = (laune, t, o) => R.sag(wer, laune, t, o), ja = () => sag('glaubt', eins(JA), { weiter: true, kurz: true });
  const zaehle = n => { zahl.textContent = punkte += n; if (punkte > p.best) { p.best = punkte; sichern(); } }; // a record is kept at once, also when the player leaves in the middle
  /* one or two answers; a bold one counts double. Returns which one was given, whether or not it was believed */
  const antwort = async (texte, { dreist = -1, wert = 1, fuss = '' } = {}) => {
    B.st.sus = 0; let k = 0, w = null; if (texte.length > 1) { w = await waehle(texte.map((text, i) => ({ text, frech: i === dreist })), { fuss: fuss || (dreist >= 0 && runde < 9 ? 'Kurz ist sicher. Frech zählt doppelt.' : undefined) }); k = w.k; }
    const r = await tippe(texte[k], { verdacht: 2, druck: Math.max(.55, 1.5 - runde * .05), fuss: runde < 2 ? 'Flüssig bleiben! Der Verdacht läuft, sobald du anfängst.' : '', ...(w ? { ab: 1, t0: w.t0, streifen: w.streifen } : {}) }); runde++;
    B.st.sus = 0; H.angst = 0; H.rutschZ = 0; hinweis('');
    if (r.grund === 'verdacht') { nasen--; nb[nasen].classList.add('weg'); document.querySelector('#tippen').replaceChildren(); fx.rums(); B.beben(1.6); H.setz({ tilt: .18, lid: 0, browA: .5, browY: .2 }); fluss.ziel = .1; await sag('streng', fuerWen(eins(NEIN), wer), { weiter: true }); H.setz({ tilt: 0, browA: .1, browY: 0, lid: .1 }); }
    else { const n = k === dreist ? 2 : wert; zaehle(n); fx.stempel(); if (n > 1) urteil(k === dreist ? 'Frech! Zählt doppelt' : 'Lückenlos! Zählt doppelt', 62, 57); else if (r.gezuendet > 1 || !r.fehler) urteil(eins(['Glaubwürdig', 'Eiskalt', 'Amtlich', 'Oscarreif']), 62, 57); H.sagMund('grins'); }
    return { k, ok: r.grund !== 'verdacht' };
  };
  /* the trap: who or where was it again? A wrong answer costs no nose, but a longer lie that makes both true */
  const falle = async (was, wahr, falsch) => {
    A.zu(true); await sag('prueft', satz(was, wer)); const F = was === 'wer' ? WER : WO2, k = +(Math.random() < .5), t = [0, 1].map(i => fuell(F[i], { n: i === k ? wahr : falsch, o: i === k ? wahr : falsch })), a = await antwort(t, { wert: 1, fuss: 'Was hast du vorhin behauptet?' }); if (nasen < 1) return; A.zu(false);
    if (a.k === k) { if (a.ok) { zaehle(1); urteil('Gut gemerkt! Zählt doppelt', 62, 50); await sag('glaubt', satz('richtig', wer), { weiter: true }); } return; }
    B.beben(.8); await sag('streng', satz('falsch', wer)); const b = await antwort([fuell(REPARATUR[was], { n: wahr, o: wahr, x: falsch })]); if (b.ok) await ja();
  };
  const fall = async () => {
    if (zeuge) { const z = zeuge; zeuge = null; if (erste) await sag('streng', satz('wieder', wer), { weiter: true }); await sag('prueft', z.z); const a = await antwort(paar(z, 'az'), { dreist: 1 }); if (nasen < 1) return; if (a.ok) await ja(); } else if (erste) await sag('streng', START, { weiter: true });
    erste = false; const eigene = TAETER.filter(t => t.wer === wer), x = zieh(eigene, alt.n), y = zieh(eigene.filter(t => t !== x), alt.n), T = THEMEN[0], ich = T.a.filter(a => a[0] === 'I'), das = T.a.filter(a => a[0] === 'D');
    await sag('prueft', zieh(T.f, alt.f)); let a = await antwort([fuell(eins(das), x), fuell(eins(ich), y)], { fuss: runde < 9 ? 'Wer soll es gewesen sein? Merk es dir gut.' : '' }); const t = taeter = [x, y][a.k], anderer = [y, x][a.k]; p.verhoer = t.id; sichern(); A.setz('wer', t.n); if (nasen < 1) return;
    await sag('stutzt', t.q1); await antwort(paar(t, 'a1'), { dreist: 1 }); if (nasen < 1) return; await sag('prueft', t.q2); a = await antwort(paar(t, 'a2'), { dreist: 1 }); if (nasen < 1) return; if (a.ok) await sag('glaubt', t.r, { weiter: true });
    await sag('prueft', fuerWen(zieh(THEMEN[2].f, alt.f), wer)); const o = [ort(), ort(true)]; while (o[1] === o[0]) o[1] = eins(WO); a = await antwort([`Ich war ${o[0]}.`, fuell(frech('wo', o[1]), { o: o[1] })], { dreist: 1 }); const wo = o[a.k], wo2 = o[1 - a.k]; A.setz('wo', wo); if (nasen < 1) return; if (a.ok) await ja();
    const q = frage(THEMEN[eins([1, 4])]); await sag('prueft', fuerWen(q.f, wer)); a = await antwort([q.a]); if (nasen < 1) return; if (a.ok) await ja();
    if (Math.random() < .6) await falle('wer', t.n, anderer.n); else await falle('wo', wo, wo2); if (nasen < 1) return;
    await sag('prueft', fuerWen(zieh(THEMEN[3].f, alt.f), wer)); const w = [beste(2, () => grund()), beste(2, () => grund(true))]; while (w[1] === w[0]) w[1] = eins(WEIL); a = await antwort([`Das ist nur so, weil ${w[0]}.`, fuell(frech('weil', w[1]), { w: w[1] })]); A.setz('weil', w[a.k]); if (nasen < 1) return; if (a.ok) await ja();
    await sag('streng', satz('alles', wer)); a = await antwort([fuell(AUSSAGE, { n: t.n, o: wo, w: w[a.k] })], { wert: 2 }); if (nasen < 1) return; if (a.ok) await sag('glaubt', satz('akte', wer), { weiter: true }); zeuge = t;
  };
  for (; ;) { await fall(); if (nasen < 1) break; const neu = danach(wer); B.ab(wer); fx.wusch(0); A.neu(); B.auf(neu, -2.75); fx.wusch(1); wer = neu; ladeSaetze(saetzeVon(wer)); await warte(.7); stell(); }
  const rekord = punkte > bisher; sichern(); R.stille(); stand.replaceChildren(); B.fig['BRÖMMEL'].lampe.visible = true; B.fig['BRÖMMEL'].setz({ armR: 1.15, foreR: .42 }); spiele('schleich'); if (rekord) { fx.tusch(); B.konfetti(110); await warte(1.2); } await R.vorhang(false); return { punkte, rekord, rang: rang(punkte), taeter: taeter?.n };
}
