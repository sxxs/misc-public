// Rehearsal stage (?probe): a list of places in the episode, each plays by itself. Nothing is saved.
import * as R from './regie.js';
import { status, hinweis } from './tippen.js';
import { profil, gastModus, ohneSpeichern } from './speicher.js';
import { spieleFolge, aufraeumen } from './folge.js';
import { spiele } from './musik.js';
import { starte } from './ton.js';
import { STELLEN, ausschnitt } from './stellen.js';
import { FOLGEN } from './folgen.js';
import { probeSchalter } from './ausstellung.js';
import { spieleVerhoer } from './verhoer.js';
import { TAETER } from './faelle.js';
import { probeSammlung } from './sammlung.js';
const SAMMLUNG = ['Sammlung: Unter dem Tuch', 'Zwei Bilder enthüllen, dann das letzte. Selbst tippen'];
const VERHOER = ['Verhör mit Gedächtnis', 'Alte Ausreden kommen zurück, freche Antworten jetzt mit Zitat, Klammer und Gedankenstrich. Läuft, bis alle Nasen weg sind'];
const SCHALTER = ['Ausstellung: Ausrede mit Tippfehlern', 'Trockene Kommentare, am besten selbst vertippen', null, null, null, { fehler: 9 }]; // one typo in nine keys

function tippeAllein({ nimm, fehler, mal } = {}) { // presses the keys at the pace of a practised child
  let ab = false, i = 0, gewaehlt = false, ente = false; const druck = k => dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true }));
  const los = () => {
    if (ab) return; let ms = 95 + Math.random() * 70; const e = status.erwartet;
    if (Array.isArray(e)) { if (!gewaehlt) { gewaehlt = true; ms = 1300; } else { druck((nimm && status.text.find(t => nimm.test(t)) || status.text[mal ? Math.random() * 2 | 0 : 0])[0]); gewaehlt = false; } }
    else if (e) { if (/Ente|Schauen Sie mal da/.test(status.text)) ente = true; i++; if (fehler && !ente && i > 3 && i % (fehler === true ? 3 : fehler) === 0) { const q = 'qwertzuiopasdfghjklyxcvbnm'; druck(q[(q.indexOf(e.toLowerCase()) + 1) % 26]); ms = 240; } else druck(e); } else ms = 60;
    setTimeout(los, ms);
  }; los(); return () => { ab = true; };
}
export async function probe(szenen, menue) {
  let allein = true; ohneSpeichern(); gastModus();
  for (; ;) {
    await R.vorhang(false); aufraeumen(); R.stille(true); spiele(null); hinweis('');
    const wahl = await new Promise(r => {
      const k = R.el('div', 'zettel karte probe'), p = R.el('div', 'p'); k.append(p); p.append(R.el('div', 'kopf', 'MUSEUM FÜR FAST ALLES · PROBEBÜHNE'), R.el('h1', '', 'Was soll geprobt werden?')); const l = R.el('div', 'liste');
      [VERHOER, SAMMLUNG, SCHALTER, ...STELLEN].forEach(s => { const b = R.el('button'); b.type = 'button'; b.append(R.el('b', '', s[0]), R.el('span', '', s[1])); b.onclick = () => { b.blur(); starte(); r(s); }; l.append(b); });
      const t = R.el('label'), c = R.el('input'); c.type = 'checkbox'; c.checked = allein; c.onchange = () => { allein = c.checked; }; t.append(c, ' Tippt von allein'); p.append(l, t); R.tafel(k);
    });
    R.tafel(); const o = wahl[5] ?? {}; if (wahl === SAMMLUNG) { gastModus(); await probeSammlung(R.tafel, menue); continue; }
    if (wahl === VERHOER) { gastModus(); profil().gesehen = ['zwoelf', 'antwort', 'neun']; profil().iv = Array(60).fill(190); profil().verhoer = TAETER[Math.random() * TAETER.length | 0].id; const halt = allein ? tippeAllein({ mal: 1 }) : null; await spieleVerhoer(); halt?.(); document.querySelector('#stand').replaceChildren(); continue; }
    if (wahl === SCHALTER) { gastModus(); const halt = allein ? tippeAllein(o) : null; await probeSchalter(R.tafel, menue); halt?.(); continue; }
    const f = FOLGEN.find(x => szenen[x.nr].some(s => s.id === wahl[2])), { szene, zeile } = ausschnitt(szenen[f.nr], wahl); gastModus(); profil().iv = Array(60).fill(190); profil().merk = o.merk ?? []; profil().quote = { q: .04, n: 200 };
    const halt = allein ? tippeAllein(o) : null; await spieleFolge([szene], { szene: szene.id, zeile }, f); halt?.(); await R.warte(1.2);
  }
}
