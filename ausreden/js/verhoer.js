// Endless interrogation: frames of frequent words repeat, the absurd ending changes.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx } from './ton.js';
import { spiele, fluss } from './musik.js';
import { tippe, finde, hinweis, urteil } from './tippen.js';
import { profil, schwaeche, sichern } from './speicher.js';
import { paint, F } from './papier.js';
import { regieKostuem } from './kostuem.js';

// [nominative, accusative]
const DING = [['ein sehr höflicher Waschbär', 'einen sehr höflichen Waschbären'], ['eine Ente mit Hut'], ['mein böser Zwilling', 'meinen bösen Zwilling'], ['ein Gespenst aus Bremen'], ['der Hund von nebenan', 'den Hund von nebenan'], ['eine sehr große Maus'], ['ein Pirat ohne Schiff', 'einen Piraten ohne Schiff'], ['ein Käse mit Gefühlen', 'einen Käse mit Gefühlen'], ['ein ganz kleiner Drache', 'einen ganz kleinen Drachen'], ['eine schlecht gelaunte Ziege'], ['ein Huhn mit Ausweis'], ['meine Oma'], ['ein Taucher im Urlaub', 'einen Taucher im Urlaub'], ['eine Schildkröte in Eile'], ['ein Brot mit eigener Meinung'], ['der Weihnachtsmann', 'den Weihnachtsmann'], ['ein Zauberer auf Probe', 'einen Zauberer auf Probe'], ['eine Wolke, die sich verlaufen hat'], ['ein beleidigter Pinguin', 'einen beleidigten Pinguin'], ['eine Nudel mit Plan']];
const WO = ['im Schrank', 'bei meiner Oma', 'auf dem Dach', 'unter dem Bett', 'in der Badewanne', 'in einem Karton', 'beim Zahnarzt', 'im Aquarium', 'auf einem Kamel', 'in einer sehr langen Schlange', 'nicht da'];
const WEIL = ['mein Hamster das so will', 'ich sonst nicht schlafen kann', 'heute Dienstag ist', 'das in meiner Familie so ist', 'der Arzt das gesagt hat', 'ich eine Wette verloren habe', 'es im Internet stand', 'mir keiner gesagt hat, dass das nicht geht', 'der Mond so komisch schaut', 'ich ein Künstler bin'];
const THEMEN = [
  { f: ['Wer hat den Kuchen gegessen?', 'Wer hat dem Kaiser einen Bart gemalt?', 'Wer hat im Brunnen gebadet?', 'Wer hat das Mammut rasiert?', 'Wer hat den Alarm ausgelöst?', 'Wer hat hier gepupst?', 'Wer hat die Ritter umgeworfen?'], a: ['Das war ich nicht. Das war {n}.', 'Ich habe nichts gemacht. Es war {n}.', 'Ich nicht. Aber da war {n}.', 'Das kann ich nicht sagen. Vielleicht war es {n}.'] },
  { f: ['Was ist in Ihrer Tasche?', 'Was bewegt sich da in Ihrem Rucksack?', 'Was haben Sie unter der Mütze?', 'Was verstecken Sie da?'], a: ['Das ist nur {n}.', 'Das ist nichts. Und wenn doch, ist es {n}.', 'Ich habe immer {a} dabei.', 'Nichts. Ich habe hier nur {a}.'] },
  { f: ['Wo waren Sie gestern um acht?', 'Wo waren Sie, als das Licht ausging?', 'Wo waren Sie die ganze Zeit?'], a: ['Ich war {o}.', 'Da war ich {o}. Und das ist nicht verboten.', 'Ich bin nicht hier gewesen. Ich war {o}.'] },
  { f: ['Warum sind Ihre Schuhe nass?', 'Warum tragen Sie einen falschen Bart?', 'Warum riecht es hier nach Käse?', 'Warum reden Sie mit dem Dino?', 'Warum laufen Sie rückwärts?'], a: ['Das ist nur so, weil {w}.', 'Das mache ich immer, weil {w}.', 'Ich darf das, weil {w}.'] },
  { f: ['Sind Sie etwa nervös?', 'Haben Sie etwas zu verbergen?', 'Kennen wir uns?', 'Sagen Sie die Wahrheit?'], a: ['Nein. Ich sehe immer so aus.', 'Das ist nicht mein Gesicht. Das ist nur geliehen.', 'Ich bin nicht hier. Ich bin nur die Vertretung.', 'Ja. Aber nur, wenn keiner fragt.', 'Dafür bin ich nicht zuständig.'] }
];
const JA = ['Hm. Das kann stimmen.', 'Schon wieder!', 'Ach, der Klassiker.', 'Das erklärt einiges.', 'Mein Schwager sagt das auch.', 'Das schreibe ich auf.', 'Gut. Weiter.', 'Na schön.'], NEIN = ['Ha! Erwischt!', 'Das glaubt Ihnen kein Mensch!', 'Sie schwitzen ja!', 'Das hat sogar der Dino gemerkt!'];
export const RANG = [[0, 'Vertretung der Vertretung'], [4, 'Nachtwache auf Probe'], [8, 'Vize-Statue'], [12, 'Oberausrede'], [17, 'Lügenbaron'], [24, 'Kaiser der Ausreden']];
export const rang = n => RANG.filter(r => n >= r[0]).pop()[1];

const zieh = (a, alt) => { let x; do x = a[Math.random() * a.length | 0]; while (alt.includes(x) && Math.random() < .93); alt.push(x); if (alt.length > Math.min(8, a.length - 1)) alt.shift(); return x; };
const alt = { t: [], f: [], a: [], d: [], o: [], w: [] };
export function frage() {
  const t = zieh(THEMEN, alt.t), f = zieh(t.f, alt.f);
  // three candidates, prefer the one that trains the weakest patterns
  const kand = Array.from({ length: 3 }, () => t.a[Math.random() * t.a.length | 0]).map(a => { const g = finde(a.replace(/\{.\}/g, '')); return { a, s: g.reduce((x, q) => x + schwaeche(q.g), 0) / (g.length || 1) - (alt.a.includes(a) ? 2 : 0) + Math.random() * .3 }; }).sort((x, y) => y.s - x.s);
  const a = kand[0].a; alt.a.push(a); if (alt.a.length > 6) alt.a.shift(); const d = zieh(DING, alt.d);
  return { f, a: a.replace('{n}', d[0]).replace('{a}', d[1] ?? d[0]).replace('{o}', () => zieh(WO, alt.o)).replace('{w}', () => zieh(WEIL, alt.w)) };
}
const nasenBild = () => paint(.6, .7, k => { k.kurve([[-.2, .1], [-.05, .04], [.1, .04], [.24, .1], [.2, .24], [.08, .34], [.06, .62], [-.06, .62], [-.08, .34], [-.2, .24]], '#e8604c', { edge: .04 }); k.dot(-.09, .12, .035, '#8c1f12'); k.dot(.1, .12, .035, '#8c1f12'); }, 150);

export async function spieleVerhoer() {
  const stand = document.querySelector('#stand'), H = B.fig.HELD; B.setzOrt('verhoer'); regieKostuem('wache'); H.nase.visible = false; H.haelt = false; H.setz({ armR: .12, foreR: -.12 }); B.auf('BRÖMMEL', -2.75, { sofort: 1, z: .7 }); B.auf('HELD', 2.15, { sofort: 1 }); B.schuss('zwei', true); B.licht(.2, 2.1, .42, 1); spiele('verhoer', true); B.fig['BRÖMMEL'].setz({ armR: .25, foreR: .3 }); B.fig['BRÖMMEL'].lampe.visible = false;
  let punkte = 0, nasen = 3, wer = 'BRÖMMEL'; const zahl = R.el('div', 'zahl', '0'), nb = [0, 1, 2].map(nasenBild); stand.replaceChildren(...nb, zahl); await R.vorhang(true);
  await R.sag(wer, 'streng', 'So. Jetzt mal alles von vorn. Und zwar flott.', { weiter: true });
  while (nasen > 0) {
    if (punkte && punkte % 6 === 0 && punkte !== spieleVerhoer.w) { spieleVerhoer.w = punkte; const neu = wer === 'BRÖMMEL' ? 'SCHACHT' : wer === 'SCHACHT' ? 'KOWALKE' : 'BRÖMMEL'; B.ab(wer); fx.wusch(0); B.auf(neu, -2.75); fx.wusch(1); wer = neu; await R.warte(.7); if (neu === 'BRÖMMEL') B.fig[neu].setz({ armR: .25, foreR: .3 }); }
    const q = frage(), druck = Math.max(.55, 1.5 - punkte * .075); await R.sag(wer, 'prueft', q.f); const r = await tippe(q.a, { verdacht: 2, druck, fuss: punkte < 2 ? 'Flüssig bleiben! Der Verdacht läuft, sobald du anfängst.' : '' });
    B.st.sus = 0; H.angst = 0; H.rutschZ = 0; hinweis('');
    if (r.grund === 'verdacht') { nasen--; nb[nasen].classList.add('weg'); document.querySelector('#tippen').replaceChildren(); fx.rums(); B.beben(1.6); H.setz({ tilt: .18, lid: 0, browA: .5, browY: .2 }); fluss.ziel = .1; await R.sag(wer, 'streng', NEIN[Math.random() * NEIN.length | 0], { weiter: true }); H.setz({ tilt: 0, browA: .1, browY: 0, lid: .1 }); }
    else { punkte++; zahl.textContent = punkte; fx.stempel(); if (r.gezuendet > 1 || !r.fehler) urteil(['Glaubwürdig', 'Eiskalt', 'Amtlich', 'Oscarreif'][Math.random() * 4 | 0], 62, 57); H.sagMund('grins'); await R.sag(wer, 'glaubt', JA[Math.random() * JA.length | 0]); await R.warte(.45); }
  }
  const p = profil(), rekord = punkte > p.best; if (rekord) p.best = punkte; sichern(); R.stille(); stand.replaceChildren(); spieleVerhoer.w = 0; B.fig['BRÖMMEL'].lampe.visible = true; B.fig['BRÖMMEL'].setz({ armR: 1.15, foreR: .42 }); spiele('schleich'); if (rekord) { fx.tusch(); B.konfetti(110); await R.warte(1.2); } await R.vorhang(false); return { punkte, rekord, rang: rang(punkte) };
}
