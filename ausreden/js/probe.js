// Rehearsal stage (?probe): a list of places in the episode, each plays by itself. Nothing is saved.
import * as R from './regie.js';
import { status, hinweis } from './tippen.js';
import { profil, gastModus, ohneSpeichern, probeStand } from './speicher.js';
import { ort, heim, spielplan, namensseite } from './heim.js';
import { spieleFolge, aufraeumen } from './folge.js';
import { spiele } from './musik.js';
import { starte } from './ton.js';
import { STELLEN, ausschnitt } from './stellen.js';
import { FOLGEN } from './folgen.js';
import { probeSchalter } from './ausstellung.js';
import { spieleVerhoer } from './verhoer.js';
import { TAETER } from './faelle.js';
import { probeSammlung } from './sammlung.js';
/* the boards around the play, with invented players: [title, what to look at, name -> profile (the first one is active), which board] */
const GESEHEN = FOLGEN.flatMap(f => Object.keys(f.kurz)), fertig = n => Object.fromEntries(FOLGEN.slice(0, n).map(f => [f.nr > 1 ? 'fertig' + f.nr : 'fertig', 1])), lauf = (nr, szene) => ({ lauf: { [nr]: { szene, zeile: 3, merk: [], quer: false } }, zuletzt: nr });
const BRETTER = [
  ['Erster Besuch', 'Klopfen, Zettel, ein falscher Buchstabe im Titel', {}, 'klopfen'],
  ['Startseite: Folge 1 angefangen', 'Weiter und Von vorn', { PAULI: { gesehen: ['nase', 'garderobe'], ...lauf(1, 'garderobe') } }, 'heim'],
  ['Startseite: mittendrin', 'Weiter in Folge 2, darunter drei kleine Streifen', { PAULI: { gesehen: GESEHEN.slice(0, 8), best: 1, ...fertig(1), ...lauf(2, 'bus') } }, 'heim'],
  ['Startseite: neue Folge', 'Folge 3 wartet', { PAULI: { gesehen: GESEHEN.slice(0, 15), best: 5, ...fertig(2) } }, 'heim'],
  ['Startseite: alles gespielt', 'Das Verhör steht groß in der Mitte', { PAULI: { gesehen: GESEHEN, best: 9, ...fertig(5) } }, 'heim'],
  ['Spielplan', 'Sieben Plakate, dahinter die Seiten der Folgen', { PAULI: { gesehen: GESEHEN.slice(0, 26), ...fertig(3), ...lauf(4, 'eimer') } }, 'spielplan'],
  ['Namen', 'Sieben Kinder, drei mit P. Auch einen unbekannten Namen probieren', Object.fromEntries(['PAULI', 'PAULA', 'PIA', 'MILA', 'EMIL', 'LOTTE', 'BEN'].map(n => [n, { ...fertig(1), gesehen: ['nase'] }])), 'namen'],
  ['Plakat für Handys', 'Erscheint sonst nur ohne Tastatur. Eine Taste führt zurück', {}, 'handzettel']
];
const SAMMLUNG = ['Sammlung: Unter dem Tuch', 'Zwei Bilder enthüllen, dann das letzte. Selbst tippen'];
const KLEMMT = ['Sammlung: Das Tuch klemmt', 'Das erste Tuch anklicken, nicht tippen. Dann tippen oder dreimal klicken'];
const VERHOER = ['Verhör: Was passt zur Akte?', 'Alles Behauptete kommt in die Akte und wird geprüft. Einen falschen Satz tippen: beißt sich, lange Nase, Flicklüge. Rücktaste führt zurück zur Wahl. Am besten selbst tippen'], VERHOER3 = ['Verhör ab Fall 3: Die Akte wird umgedreht', 'Jetzt zählt das Gedächtnis. Nach einem Widerspruch hilft die Akte bis zum Ende des Falls'];
const SCHALTER = ['Ausstellung: Ausrede mit Tippfehlern', 'Trockene Kommentare, am besten selbst vertippen', null, null, null, { fehler: 9 }]; // one typo in nine keys

const EIGENE = { was: 'ein Hund, der Mathe kann', warum: 'Er hat den Wecker gefressen', wer: 'Quaki' }; // what the rehearsal stage writes when it types by itself
function tippeAllein({ nimm, fehler, mal } = {}) { // presses the keys at the pace of a practised child
  let ab = false, i = 0, gewaehlt = false, ente = false; const druck = k => dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true }));
  const los = () => {
    if (ab) return; let ms = 95 + Math.random() * 70; const e = status.erwartet;
    if (Array.isArray(e)) { if (!gewaehlt) { gewaehlt = true; ms = 1300; } else { druck((nimm && status.text.find(t => nimm.test(t)) || status.text[mal ? Math.random() * 2 | 0 : 0])[0]); gewaehlt = false; } }
    else if (e === 'EIGEN') { const n = status.eigen, soll = EIGENE[n.name]; if (n.text === soll) druck('Enter'); else druck(soll[n.text.length] ?? 'Backspace'); }
    else if (e) { if (/Ente|Schauen Sie mal da/.test(status.text)) ente = true; i++; if (fehler && !ente && i > 3 && i % (fehler === true ? 3 : fehler) === 0) { const q = 'qwertzuiopasdfghjklyxcvbnm'; druck(q[(q.indexOf(e.toLowerCase()) + 1) % 26]); ms = 240; } else druck(e); } else ms = 60;
    setTimeout(los, ms);
  }; los(); return () => { ab = true; };
}
export async function probe(szenen, menue, bretter) { // bretter: the two boards that live in main.js
  let allein = true; ohneSpeichern(); gastModus();
  for (; ;) {
    ort('spiel'); await R.vorhang(false); aufraeumen(); R.stille(true); spiele(null); hinweis('');
    const wahl = await new Promise(r => {
      const k = R.el('div', 'zettel karte probe'), p = R.el('div', 'p'); k.append(p); p.append(R.el('div', 'kopf', 'MUSEUM FÜR FAST ALLES · PROBEBÜHNE'), R.el('h1', '', 'Was soll geprobt werden?')); const l = R.el('div', 'liste');
      [STELLEN[0], ...BRETTER, VERHOER, VERHOER3, KLEMMT, SAMMLUNG, SCHALTER, ...STELLEN.slice(1)] /* the first one is for children */.forEach(s => { const b = R.el('button'); b.type = 'button'; b.append(R.el('b', '', s[0]), R.el('span', '', s[1])); b.onclick = () => { b.blur(); starte(); r(s); }; l.append(b); });
      const t = R.el('label'), c = R.el('input'); c.type = 'checkbox'; c.checked = allein; c.onchange = () => { allein = c.checked; }; t.append(c, ' Tippt von allein'); const a = R.el('a', '', 'Seite für Erwachsene'); a.href = 'erwachsene.html'; a.style.color = 'inherit'; p.append(l, t, ' ', a); R.tafel(k);
    });
    R.tafel(); if (BRETTER.includes(wahl)) { gastModus(); probeStand(wahl[2], Object.keys(wahl[2])[0] ?? null); if (profil().fertig) profil().menueKlar = true; R.nochmalVertippen(); await ({ heim, spielplan, namen: namensseite }[wahl[3]] ?? bretter[wahl[3]])(szenen); R.tafel(); probeStand({}, null); continue; }
    const o = wahl[5] ?? {}; if (wahl === SAMMLUNG || wahl === KLEMMT) { gastModus(); await probeSammlung(R.tafel, menue, wahl === KLEMMT); continue; }
    if (wahl === VERHOER || wahl === VERHOER3) { gastModus(); profil().gesehen = ['zwoelf', 'antwort', 'neun']; profil().iv = Array(60).fill(190); profil().verhoer = TAETER[Math.random() * TAETER.length | 0].id; const halt = allein ? tippeAllein({ mal: 1 }) : null; await spieleVerhoer({ ab: wahl === VERHOER3 ? 3 : 1 }); halt?.(); document.querySelector('#stand').replaceChildren(); continue; }
    if (wahl === SCHALTER) { gastModus(); const halt = allein ? tippeAllein(o) : null; await probeSchalter(R.tafel, menue); halt?.(); continue; }
    const f = FOLGEN.find(x => szenen[x.nr].some(s => s.id === wahl[2])), spiele1 = async teil => { const { szene, zeile } = ausschnitt(szenen[f.nr], teil); await spieleFolge([szene], { szene: szene.id, zeile, merk: o.merk ?? [] }, f); };
    if (o.selbst) { // for children: always typed by themselves, again and again. The second part shows what was written in the first
      for (; ;) { gastModus(); profil().iv = Array(60).fill(320); await spiele1(wahl); await R.warte(.6); await R.vorhang(false); aufraeumen(); R.stille(true); await spiele1([wahl[0], '', ...o.dann]); await R.warte(1.6); await R.vorhang(false); aufraeumen(); R.stille(true); spiele(null); hinweis(''); const w = await menue(['Nochmal', 'Aufhören']); if (w === 'Aufhören') break; }
      continue;
    }
    gastModus(); profil().iv = Array(60).fill(190); profil().quote = { q: .04, n: 200 };
    const halt = allein ? tippeAllein(o) : null; await spiele1(wahl); halt?.(); await R.warte(1.2);
  }
}
