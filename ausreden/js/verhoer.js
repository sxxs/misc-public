// Endless interrogation, case by case: everything the player claims goes into the file, and then the interrogator checks it. Of two sentences one fits the file, the other bites it. Which one depends only on what was typed before.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx } from './ton.js';
import { spiele, fluss } from './musik.js';
import { tippe, waehle, finde, hinweis, urteil, status } from './tippen.js';
import { profil, schwaeche, sichern } from './speicher.js';
import { paint, F } from './papier.js';
import { START, saetzeVon, WO, WEIL, WO3, WEIL3, WO4, WEIL4, WEIL5, FRECH, punkt, THEMEN, JA, NEIN, fuerWen, ORT, koeder } from './texte.js';
import { TAETER, danach, satz, WER, REPARATUR, AUSSAGE, OFFEN, druck, abzug, rang } from './faelle.js';
import { warte } from './uhr.js';
import { ladeSaetze } from './stimme.js';
import { regieKostuem } from './kostuem.js';
export { rang };

const zieh = (a, alt) => { let x; do x = a[Math.random() * a.length | 0]; while (alt.includes(x) && Math.random() < .93); alt.push(x); if (alt.length > Math.min(8, a.length - 1)) alt.shift(); return x; };
const eins = a => a[Math.random() * a.length | 0], alt = { f: [], o: [], w: [], x: [], n: {} }; // n: culprits, for each interrogator
const mische = a => { for (let i = a.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [a[i], a[k]] = [a[k], a[i]]; } return a; };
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
const nasenBild = () => paint(.6, .7, k => { k.kurve([[-.2, .1], [-.05, .04], [.1, .04], [.24, .1], [.2, .24], [.08, .34], [.06, .62], [-.06, .62], [-.08, .34], [-.2, .24]], '#e8604c', { edge: .04 }); k.dot(-.09, .12, .035, '#8c1f12'); k.dot(.1, .12, .035, '#8c1f12'); }, 150);


/* the interrogator's file: what the player claimed. wer, t1, t2 (about the culprit), wo, weil. During a check it gets a paper clip and either lies open with the line outlined or is turned over */
function akte() {
  const k = R.el('div', 'zettel akte leer'), p = R.el('div', 'p'), Z = {}; k.append(p, R.el('i', 'klammer')); p.append(R.el('b', '', 'Akte')); for (const [w, t] of [['wer', 'Schuld'], ['t1', ''], ['t2', ''], ['wo', 'Du warst'], ['weil', 'Weil']]) { const z = R.el('div', 'zeile'), n = R.el('small'), v = R.el('span'); n.textContent = t; z.append(n, v); z.hidden = true; p.append(z); Z[w] = [z, v, n]; }
  return {
    k, text: w => Z[w][1].textContent, titel: w => Z[w][2].textContent, flicken(w) { Z[w][0].classList.add('flicken'); fx.klatsch(); },
    setz(w, t, titel) { if (titel) Z[w][2].textContent = titel; Z[w][1].textContent = t; Z[w][0].hidden = false; k.classList.remove('leer'); fx.papier(.5); },
    pruef(an) { k.classList.toggle('prueft', an); if (!an) this.umrande(); }, umrande(w) { for (const x in Z) Z[x][0].classList.toggle('an', x === w); }, zu(an) { if (k.classList.contains('zu') === an) return; k.classList.toggle('zu', an); fx.papier(); },
    neu() { for (const w in Z) { Z[w][0].hidden = true; Z[w][0].classList.remove('flicken', 'an'); } k.classList.remove('zu', 'prueft'); k.classList.add('leer'); }
  };
}
/* the line of the file and the sentence that bites it, side by side where the player has just typed */
function widerspruch(titel, wert, gesagt) {
  const b = R.el('div', 'biss'), zettel = (cls, n, t) => { const z = R.el('div', 'zettel ' + cls), p = R.el('div', 'p'), s = R.el('small'), v = R.el('span'); s.textContent = n; v.textContent = t; p.append(s, v); z.append(p); return z; };
  b.append(zettel('', 'In der Akte · ' + titel, wert), zettel('', 'Gerade getippt', gesagt), R.el('div', 'beisst', 'BEISST SICH')); document.querySelector('#tippen').replaceChildren(b);
}
const fuell = (t, o) => punkt(t.replace(/\{(.)\}/g, (_, k) => o[k]));
/* an explanation that is shown once in the life of a player, otherwise `sonst` */
const einmal = (was, text, sonst = '') => { const G = profil().gelernt; if (G.includes(was)) return sonst; G.push(was); sichern(); return text; };

/* ab: the case to begin with (rehearsal stage) */
export async function spieleVerhoer({ ab = 1 } = {}) {
  B.heldIst(); const stand = document.querySelector('#stand'), H = B.fig.HELD, p = profil(); let zeuge = TAETER.find(t => t.id === p.verhoer), wer = zeuge ? danach(zeuge.wer) : 'BRÖMMEL', punkte = 0, bisher = p.best, halbe = 6, runde = 0, nr = ab, erste = true, taeter = null, hilfe = false, bestaetigt = false;
  const stell = () => { if (wer === 'BRÖMMEL') B.fig[wer].setz({ armR: .25, foreR: .3 }); }; B.fig['BRÖMMEL'].lampe.visible = false;
  B.setzOrt('verhoer'); regieKostuem('wache'); H.nase.visible = false; H.haelt = false; H.setz({ armR: .12, foreR: -.12 }); B.auf(wer, -2.75, { sofort: 1, z: .7 }); B.auf('HELD', 2.15, { sofort: 1 }); B.schuss('zwei', true); B.licht(.2, 2.1, .42, 1); spiele('verhoer', true); stell();
  const zahl = R.el('div', 'zahl', '0'), nb = [0, 1, 2].map(nasenBild), A = akte(); stand.replaceChildren(...nb, zahl, A.k); ladeSaetze(saetzeVon(wer)); await R.vorhang(true);
  const sag = (laune, t, o) => R.sag(wer, laune, t, o), ja = () => sag('glaubt', eins(JA), { weiter: true, kurz: true }), aus = () => halbe < 1;
  const zaehle = n => { zahl.textContent = punkte += n; if (punkte > p.best) { p.best = punkte; sichern(); } }; // a record is kept at once, also when the player leaves in the middle
  /* what a mistake costs. There is never more than one long nose; too slow takes a normal one as long as there is one */
  const nase = was => { halbe = abzug(halbe, was); const da = nb.filter(n => !n.classList.contains('weg')), soll = Math.ceil(halbe / 2); let lang = da.find(n => n.classList.contains('lang')); while (da.length > soll) { const n = was === 'tempo' && da.findLast(x => x !== lang) || lang || da.at(-1); n.classList.add('weg'); da.splice(da.indexOf(n), 1); if (n === lang) lang = null; } if (halbe % 2 && !lang) da.at(-1).classList.add('lang'); };
  const treffer = () => { fx.rums(); B.beben(1.6); H.setz({ tilt: .18, lid: 0, browA: .5, browY: .2 }); fluss.ziel = .1; }, gefasst = () => H.setz({ tilt: 0, browA: .1, browY: 0, lid: .1 });
  /* one or two sentences; a bold one counts double. pruef: number of the one that fits the file. Returns which one was given and whether it was typed in time */
  const antwort = async (texte, { dreist = -1, wert = 1, fuss = '', pruef = -1, lob = 'Lückenlos! Zählt doppelt', beiWahl } = {}) => {
    let k = 0, r; for (; ;) {
      B.st.sus = 0; let w = null; beiWahl?.(false); if (texte.length > 1) { w = await waehle(texte.map((text, i) => ({ text, frech: i === dreist })), { fuss: fuss || (dreist >= 0 && runde < 12 ? 'Frech zählt doppelt.' : undefined) }); k = w.k; beiWahl?.(true); }
      r = await tippe(texte[k], { verdacht: 2, druck: druck(nr), fuss: runde < 2 ? 'Flüssig bleiben! Der Verdacht läuft, sobald du anfängst.' : '', ...(pruef >= 0 ? { zurueckBis: 3, zurueckFuss: 'Verdrückt? Die <b>Rücktaste ⌫</b> führt zurück zur Wahl.' } : {}), ...(w ? { ab: 1, t0: w.t0, streifen: w.streifen } : {}) });
      if (r.grund !== 'zurueck') break;
    } runde++; B.st.sus = 0; H.angst = 0; H.rutschZ = 0; hinweis('');
    if (r.grund === 'verdacht') { nase('tempo'); document.querySelector('#tippen').replaceChildren(); treffer(); await sag('streng', fuerWen(eins(NEIN), wer), { weiter: true }); gefasst(); return { k, ok: false }; }
    if (pruef >= 0 && k !== pruef) return { k, ok: true };
    const n = k === dreist ? 2 : wert; zaehle(n); fx.stempel(); if (n > 1) urteil(k === dreist ? 'Frech! Zählt doppelt' : lob, 62, 57); else if (r.gezuendet > 1 || !r.fehler) urteil(eins(['Glaubwürdig', 'Eiskalt', 'Amtlich', 'Oscarreif']), 62, 57); H.sagMund('grins'); return { k, ok: true };
  };
  /* The check: `gut` fits the line `zeile` of the file, `schlecht` bites it. In the first cases, and after a contradiction until the case is over, the file helps; otherwise it is turned over */
  const pruefung = async ({ zeile, frage, gut, schlecht, rede, flick }) => {
    const offen = nr <= OFFEN || hilfe, T = mische([gut, schlecht]), k = T.indexOf(gut); A.pruef(true); A.zu(!offen); if (offen) A.umrande(zeile); await sag('prueft', frage); status.pruefung = { richtig: k, zeile, offen };
    const a = await antwort(T, { pruef: k, wert: 2, lob: offen ? undefined : 'Gut gemerkt! Zählt doppelt', beiWahl: weg => A.umrande(offen && !weg ? zeile : ''), fuss: einmal('pruefung', 'Was passt zu deiner Akte? Der andere Satz beißt sich.', offen ? 'Was passt zur Akte?' : 'Was hast du vorhin behauptet?') }); status.pruefung = null; if (aus()) return;
    if (a.k !== k && a.ok) {
      hilfe = true; A.zu(false); A.umrande(zeile); widerspruch(A.titel(zeile), A.text(zeile), T[a.k]); treffer(); fx.stempel(); const fiel = halbe % 2; nase('biss'); hinweis(einmal('widerspruch', 'Die Nase wird lang. Beim nächsten Mal fällt sie.', fiel ? 'Die lange Nase ist ab.' : '')); await warte(.8); await R.wartetAufTaste(2400); await sag('streng', rede, { weiter: true }); hinweis(''); gefasst(); if (aus()) return;
      B.st.sus = 0; const f = einmal('flick', 'Flick es! Diese Lüge macht beides wahr.', 'Flick es!'); await tippe(flick, { fuss: f, start: f }); H.angst = 0; H.rutschZ = 0; hinweis(''); A.flicken(zeile); A.pruef(false); await ja(); return;
    }
    A.zu(false); A.pruef(false); if (a.ok && !bestaetigt && Math.random() < .5) { bestaetigt = true; await sag('glaubt', satz('richtig', wer), { weiter: true }); } else if (a.ok && Math.random() < .4) await ja();
  };
  const fall = async () => {
    hilfe = bestaetigt = false; if (zeuge) { const z = zeuge; zeuge = null; if (erste) await sag('streng', satz('wieder', wer), { weiter: true }); await sag('prueft', z.z); const a = await antwort(paar(z, 'az'), { dreist: 1 }); if (aus()) return; if (a.ok) await ja(); } else if (erste) await sag('streng', START, { weiter: true });
    erste = false; const eigene = TAETER.filter(t => t.wer === wer), N = alt.n[wer] ??= [], x = zieh(eigene, N), y = zieh(eigene.filter(t => t !== x), N), [W, O, G] = THEMEN, ich = W.a.filter(a => a[0] === 'I'), das = W.a.filter(a => a[0] === 'D');
    await sag('prueft', zieh(W.f, alt.f)); let a = await antwort([fuell(eins(das), x), fuell(eins(ich), y)], { fuss: einmal('akte', 'Merk dir, was du sagst. Alles kommt in die Akte.', nr === OFFEN + 1 ? 'Ab jetzt wird die Akte beim Nachfragen umgedreht. Merk dir alles!' : nr <= OFFEN ? 'Wer soll es gewesen sein? Alles kommt in die Akte.' : '') }); const t = taeter = [x, y][a.k], anderer = [y, x][a.k]; p.verhoer = t.id; sichern(); A.setz('wer', t.n); if (aus()) return;
    const K = {}, behaupte = async (n, frage) => { const L = paar(t, 'a' + n); await sag(n === 1 ? 'stutzt' : 'prueft', frage); const a = await antwort(L, { dreist: 1 }); K['a' + n] = a.k; A.setz('t' + n, a.k && L[1] !== t['a' + n][1] && t.neu['k' + n] || t['k' + n][a.k], t['t' + n]); return a; };
    await behaupte(1, t.q1); if (aus()) return; a = await behaupte(2, t.q2); if (aus()) return; if (a.ok) await sag('glaubt', t.r, { weiter: true });
    await sag('prueft', fuerWen(zieh(O.f, alt.f), wer)); const o = [ort(), ort(true)]; while (o[1] === o[0]) o[1] = eins(WO); a = await antwort([`Ich war ${o[0]}.`, fuell(frech('wo', o[1]), { o: o[1] })], { dreist: 1 }); const wo = o[a.k], wo2 = o[1 - a.k]; A.setz('wo', wo); if (aus()) return; if (a.ok) await ja();
    let weil; const TEIL = {
      async weil() { await sag('prueft', fuerWen(zieh(G.f, alt.f), wer)); const w = [beste(2, () => grund()), beste(2, () => grund(true))]; while (w[1] === w[0]) w[1] = eins(WEIL); const a = await antwort([`Das ist nur so, weil ${w[0]}.`, fuell(frech('weil', w[1]), { w: w[1] })]); weil = w[a.k]; A.setz('weil', weil); if (!aus() && a.ok) await ja(); },
      async taeter() { const q = t.pruef, i = K[q.von]; await pruefung({ zeile: 't' + q.von[1], frage: q.q, gut: q.a[i], schlecht: q.a[1 - i], rede: q.r, flick: q.flick }); },
      async ort() { const art = eins(['wer', 'mit']), L = koeder(wo, art, [...WO, ...war('zwoelf') ? WO3 : [], ...war('antwort') ? WO4 : []]), x = L.includes(wo2) && Math.random() < .5 ? wo2 : zieh(L, alt.x); await pruefung({ zeile: 'wo', frage: satz('ort' + art, wer), gut: ORT[wo][art], schlecht: ORT[x][art], rede: satz('ortfalsch' + eins([1, 2]), wer), flick: fuell(eins(REPARATUR.wo), { o: wo, x }) }); },
      async wer() { const F = mische([...WER]); await pruefung({ zeile: 'wer', frage: satz('wer', wer), gut: fuell(F[0], t), schlecht: fuell(F[1], anderer), rede: satz('falsch', wer), flick: fuell(REPARATUR.wer[0], { n: t.n, x: anderer.n }) }); }
    };
    let folge; do folge = mische(['weil', 'taeter', 'ort', ...nr > OFFEN ? ['wer'] : []]); while (folge[0] === 'ort' || nr > OFFEN && folge.indexOf('wer') > folge.indexOf('taeter')); // the place not at once, and the question about the culprit names him
    for (const x of folge) { await TEIL[x](); if (aus()) return; }
    await sag('streng', satz('alles', wer)); a = await antwort([fuell(AUSSAGE, { n: t.n, o: wo, w: weil })], { wert: 2 }); if (aus()) return; if (a.ok) await sag('glaubt', satz('akte', wer), { weiter: true }); zeuge = t;
  };
  for (; ;) { await fall(); if (aus()) break; nr++; const neu = danach(wer); B.ab(wer); fx.wusch(0); A.neu(); B.auf(neu, -2.75); fx.wusch(1); wer = neu; ladeSaetze(saetzeVon(wer)); await warte(.7); stell(); }
  const rekord = punkte > bisher; status.pruefung = null; hinweis(''); sichern(); R.stille(); document.querySelector('#tippen').replaceChildren(); stand.replaceChildren(); B.fig['BRÖMMEL'].lampe.visible = true; B.fig['BRÖMMEL'].setz({ armR: 1.15, foreR: .42 }); spiele('schleich'); if (rekord) { fx.tusch(); B.konfetti(110); await warte(1.2); } await R.vorhang(false); return { punkte, rekord, rang: rang(punkte), taeter: taeter?.n };
}
