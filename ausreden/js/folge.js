// Episode player: reads a folgen/*.txt script and turns it into theatre.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx, lautlos } from './ton.js';
import { spiele, fluss, kratzer } from './musik.js';
import { tippe, waehle, eingabe, urteil, hinweis, beimBlaettern, schwitztAnders } from './tippen.js';
import { warte, jetzt } from './uhr.js';
import { ladeSaetze } from './stimme.js';
export { lies } from './skript.js';
import { alleSaetze, merken, wahlWorte } from './skript.js';
import { note, MOMENT, WEITER, HUHNSAETZE, SCHWITZ11, extraSaetze } from './texte.js';
import { profil, name, hatName, waehleProfil, sichern, buche, beruhigt, neueSitzung } from './speicher.js';
import { befund } from './rueckblick.js';
import { schildText, LAUNE, SITZ, nachricht } from './figuren.js';
import { regieKostuem } from './kostuem.js';
import { FOLGEN } from './folgen.js';
import * as D from './druckfehler.js';
import * as Fl from './flaechen.js';
import { befehle6, einstellung6, nachZeile6, schildFrei } from './regie6.js';
import { befehle7, einstellung7 } from './regie7.js';
import { befehle8, einstellung8, nachAuf8, raeume8, blickWeg } from './regie8.js';
import { befehle9, einstellung9, nachAuf9, raeume9, getippt9, blickWeg9, nah9 } from './regie9.js';
import { befehle10, einstellung10, nachAuf10, raeume10, getippt10, nachZeile10, sinkt10, leise10, blickWeg10, nah10 } from './regie10.js';
import { befehle11, einstellung11, nachAuf11, raeume11, getippt11, nachZeile11, ablenkung11 } from './regie11.js';
import { befehle12, einstellung12, getippt12, nachZeile12 } from './regie12.js';
import { befehle13, einstellung13, getippt13, nachZeile13, ablenkung13 } from './regie13.js';
import { schreibe, eigenwort, stand as eigen } from './schreiben.js';

/* The evening that is being played: { nr, szene, zeile, merk, quer, einzeln }. merk: the answers so far. Its bookmark in the profile is a copy, made at every spoken line.
   quer: started somewhere in the middle, also when it is continued later; it never overwrites the file of a whole evening. einzeln: a single scene from the menu, leaves no bookmark */
let lauf = null; export const laufend = () => lauf;
function lesezeichen(szene, zeile) {
  Object.assign(lauf, { szene, zeile }); if (lauf.einzeln || !hatName()) return; const p = profil(), anfang = lauf.nr === 1 && !lauf.szeneNr; // the prologue starts over: its first line belongs to the entrance
  p.lauf[lauf.nr] = { szene, zeile: anfang ? 0 : zeile, merk: anfang ? [] : [...lauf.merk], quer: lauf.quer }; p.zuletzt = lauf.nr; sichern();
}
/* where to go on: { f, lauf } (lauf: the bookmark, or undefined if that episode has not been begun), or null when all has been played and nothing is open */
export function weiterBei(p = profil()) { const f = FOLGEN.find(f => f.nr === p.zuletzt && p.lauf[f.nr]) ?? FOLGEN.find(f => !p[f.nr > 1 ? 'fertig' + f.nr : 'fertig']); return f ? { f, lauf: p.lauf[f.nr] } : null; }
let gruppen = []; const merke = (w, g = gruppen.filter(x => x.includes(w))) => merken(lauf.merk, w, g);
/* what is remembered from the episodes before this one: akten[2] and so on, akte is that of episode 1 */
const frueher = () => FOLGEN.filter(f => f.nr < folge.nr).flatMap(f => (f.nr === 1 ? profil().akte : profil().akten?.[f.nr]) ?? []);
const gilt = z => { if (!z.wenn) return true; const nicht = z.wenn[0] === '!', w = nicht ? z.wenn.slice(1) : z.wenn, da = lauf.merk.includes(w) || frueher().includes(w) || eigenwort(w); return nicht ? !da : da; };
let folge = FOLGEN[0], gesagt = '';
export const anzahlAntworten = sz => sz.flatMap(s => s.zeilen).filter(z => z.art === 'wahl').reduce((n, z) => n + z.liste.length, 0);

const H = () => B.fig.HELD, fuell = t => t.replaceAll('{NAME}', name());

const GRUND = { HELD: .3, 'BRÖMMEL': .7, SCHACHT: .5, KOWALKE: .5, AUDIOGUIDE: -.3, STATUE: .4, FREMDER: .9, FAHRGAST: .4, IDA: .5, ZAHL: .2, KLASSE: -.9, MAMA: .55, MUTTER: .5, ELTERN: -1, DINO: -.7, DINOKOPF: -1, OPA: .8, LEHNE: .7 }; // depth on stage
/* Episode 4. zack: the stage is being set, nothing may wait or move. Behind the closed curtain it is the same */
let zack = false; const zu = () => zack || !$('#vorhang').classList.contains('auf');
/* The message being written: on the computer or on the audioguide, whichever fills the picture */
let geraet = null; const post = { an: '', betreff: '', text: '' };
const zeigPost = () => { const c = geraet === 'pc'; if (!geraet) return; nachricht(c ? B.st.ort().schirm : B.fig.AUDIOGUIDE.anzeige, [c ? 'An: ' + post.an : post.an, post.betreff, post.text].filter((t, i) => !i || t)); };
function schreibPost(text, i) { if (Fl.offen()) return Fl.schreibe(Fl.offen(), text, i); if (!geraet) return; const t = text.slice(0, i); if (/^Betreff:/.test(text)) post.betreff = t; else if (text.includes('@')) post.an = t; else post.text = t; zeigPost(); }
const NAH5 = { alle: [-.1, 3, 14.2, -.1, 2.8, 0], held2: [1.1, 3.02, 12.3, 1.1, 2.86, 0] }; // room for a duck at the top
const einstellung = name => { // some shots depend on where somebody stands; the two writing machines are switched on and off here
  const g = B.fig.AUDIOGUIDE, o = B.st.ort(); geraet = name === 'bildschirm' ? 'pc' : name === 'guide' ? 'guide' : null; g.schreibt(geraet === 'guide'); if (geraet) zeigPost(); if (geraet || Fl.FLAECHEN.includes(name)) R.stille(); if (folge.nr === 5 && name === 'dino') { const d = B.fig.DINO, x = d.Z.x + d.kopfX() - .45, y = d.Z.y + d.kopfPos[1] + .55; return [x, y, 5.6, x, y, d.g.position.z]; } if (folge.nr === 5 && NAH5[name]) return NAH5[name]; if (folge.nr === 4 && name === 'statue') return [-2.35, 2.65, 7.4, -2.3, 2.6, 0]; if (folge.nr === 4 && name === 'held2') return [2.75, 3, 7.9, 2.75, 3.2, 0]; if (name !== 'guide') return name; const x = g.Z.x, z = g.g.position.z; return [x, 2.36, z + 2.15, x, 2.42, z];
};
const rennt = async (art, bis) => { // the parents run past, from the lift to the hall; resolves at x = bis, the rest happens in passing
  const f = B.fig.ELTERN, s = B.fig.SCHACHT, ort = B.ortIst(); R.stille(); f.satz(art); f.rennt = true; f.g.position.z = 1.35; f.sofort({ x: -9.5, y: 0 }); f.g.position.x = -9.5; f.g.visible = true; f.setz({ lookX: 1 }); fx.trappel(); if (art === 'hund') fx.wuff();
  let los; const da = new Promise(r => { los = r; }); (async () => { let mit = false; for (let x = -9.5; x < 9.6 && B.ortIst() === ort; x += .62) { f.sofort({ x }); if (x >= bis) los(); if (art === 'hund' && s.g.visible && (mit ||= x > s.P.x - .4)) { s.sofort({ x: x + .4, ...LAUNE.schreck, armL: -2.2, foreL: -.6, armR: 2.2, foreR: .6, y: Math.abs(Math.sin(x * 2)) * .3 }); s.sagMund('a'); } await warte(art === 'hund' ? 1 / 14 : 1 / 12); } f.rennt = false; f.g.visible = false; if (mit && B.ortIst() === ort) { s.g.visible = false; s.sagMund('zu'); s.sofort({ y: 0, armL: -.5, foreL: 1.5, armR: .3, foreR: -.6 }); } los(); })(); return da;
};
const regie = {
  ort: a => { geraet = null; R.stille(true); Object.assign(post, { an: '', betreff: '', text: '' }); B.setzOrt(a[0], a[0] === 'halle' && folge.nr === 4 ? 'abend' : a[0] === 'halle' && folge.nr >= 5 ? a[1] === 'tag' ? 'heute' : folge.nr === 10 ? 'mitbett' : 'nacht' : folge.nr >= 6 ? a[1] : a[1] === 'tag'); if (a[0] === 'saal') { const d = B.st.ort().dino; d.nase.visible = folge.nr > 1; d.auge.visible = false; regie.sockel(['voll']); } if (a[0] === 'halle') B.st.ort().xylo.visible = folge.nr === 3; B.st.ort().zurueck?.(); if (folge.nr >= 5) { grundhaltung(); if (a[0] === 'fund') D.schirme(false); } }, // since the end of episode 1 the dinosaur wears the emperor's nose
  merke: a => merke(a[0]), rucksack: a => { H().traeger.visible = a[0] === 'an'; },
  auf: a => { if (B.fig[a[0]] === B.fig.FREMDER) B.fig.FREMDER.gast = a[0] === 'FAHRGAST'; const zahl = (k, sonst) => { const x = a.find(y => y.startsWith(k + '=')); return x ? +x.slice(2) : sonst; }, f = B.auf(a[0], +a[1], { sofort: a[2] === 'sofort', z: zahl('z', GRUND[a[0]]), y: zahl('y', 0) }); if (a[0] === 'BRÖMMEL') { regie.zeig(['nichts']); f.eimer.visible = false; } if (a[0] === 'ZAHL') { f.sieb.visible = false; f.trocken(true); f.scheitel = 4.9; f[a[2] === 'sofort' ? 'sofort' : 'setz']({ armL: -.3, foreL: 1, armR: .25, foreR: -.2 }); } if (a[0] === 'KOWALKE') { f.mopp.visible = !H().besenbart.visible && !H().besen.visible && !(folge.nr >= 5 && B.ortIst() !== 'fund'); /* the hero may have it */ if (B.ortIst() === 'eingang' && folge.nr === 5) D.stempelHand('KOWALKE', true); } if (a[0] === 'MUTTER') { f.handy.visible = f.eimer.visible = false; f.kipp = 0; f.setz({ armL: -.38, foreL: .5, armR: .2, foreR: -.1 }); } if (a[0] === 'ELTERN') { f.rennt = false; f.klatscht = 0; f.satz('warten'); } if (a[0] === 'AUDIOGUIDE') f.schreibt(false); if (a[0] === 'STATUE') { f.kopf.visible = f.stuhl.visible = false; f.sofort({ armL: -.25, foreL: .4, armR: .3, foreR: -.3 }); f.schueler.forEach(m => { m.visible = false; }); } if (a[0] === 'BRÖMMEL') { const l = B.ortIst() === 'saal' && !a.includes('ohnelampe') || a.includes('lampe'); f.lampe.visible = l; const tief = l && B.ortIst() === 'depot'; f.lampeW = tief ? -.62 : 0; f.lampe.position.set(...tief ? [-.48, .05] : [.28, -.34], .06); f.setz(tief ? { armR: 1.75, foreR: .1 } : l ? { armR: 1.15, foreR: .42 } : { armR: .3, foreR: .3 }); } if (a[0] === 'DINO') { if (B.ortIst() === 'eingang') { f.dreh(-1); f.haengt = .7; } if (a.includes('nass')) f.nass(true); if (a.includes('sockel')) D.aufSockel(); } if (folge.nr === 8) nachAuf8(a[0]); if (folge.nr === 9) nachAuf9(a); if (folge.nr === 10) nachAuf10(a); if (folge.nr >= 11) nachAuf11(a); if (a[2] !== 'sofort') fx.wusch(1); return f; },
  rueck: a => { B.fig[a[0]].setz({ x: +a[1] }); fx.wusch(0); return warte(.35); }, // somebody on stage steps aside
  ab: a => { B.ab(a[0], +(a[1] ?? (a[0] === 'ELTERN' ? -10.5 : -8))); fx.wusch(0); },
  schuss: async a => { // the form at the door lies outside on the table: it flies in before a line and back after it
    const auf = Fl.FLAECHEN.includes(a[0]), vor = Fl.offen(), flug = !zu() && B.ortIst() === 'eingang'; if (a[0] === 'formular' && B.ortIst() === 'eingang') D.zeigt('nichts', zu()); if (flug && a[0] === 'formular') { R.stille(); await D.blattFlug('held'); } const E = einstellung(a[0]); B.schuss(folge.nr === 6 ? einstellung6(E, zu()) : folge.nr === 7 ? einstellung7(E, zu()) : folge.nr === 8 ? einstellung8(E, zu()) : folge.nr === 9 ? einstellung9(E, zu()) : folge.nr === 10 ? einstellung10(E, zu()) : folge.nr === 13 ? einstellung13(E, zu()) : folge.nr === 12 ? einstellung12(E, zu()) : folge.nr === 11 ? einstellung11(E, zu()) : E, a[1] === 'sofort'); R.setzBlase(); if (auf) D.beimSchreiben(a[0]);
    if (vor === 'formular' && !auf) { D.nachDemSchreiben(zu()); if (flug) await D.blattFlug('tisch'); }
  },
  // `aus`: no spotlight, `FIGUR y breite hell`: the spotlight comes on with that character and follows it
  licht: a => a[0] === 'aus' ? B.lichtAus(+(a[1] ?? .3)) : B.fig[a[0]] ? B.lichtFolgt(a[0], +a[1], +(a[2] ?? .3), +(a[3] ?? 1)) : B.licht(+a[0], +a[1], +(a[2] ?? .3), +(a[3] ?? 1)),
  musik: a => { fluss.ziel = .2; spiele(a[0] === 'aus' ? null : a[0], a[0] === 'aus'); },
  kratzer: () => { kratzer(); B.beben(.8); return warte(.42); }, alarm: a => { if (a[0] === 'aus') { B.st.alarm = false; return; } fx.alarm(); B.st.alarm = true; B.beben(1.2); return warte(2.15); }, ton: a => fx[a[0]]?.(), warte: a => warte(+a[0]), vorhang: a => R.vorhang(a[0] === 'auf'), stille: () => R.stille(),
  konfetti: () => B.konfetti(), telefon: a => { const f = B.fig.SCHACHT; f.hoerer.visible = a[0] === 'an'; f.setz(a[0] === 'an' ? { armR: 1.9, foreR: 1.15 } : { armR: .3, foreR: -.6 }); D.hoerer(null); if (a[0] !== 'an') fx.stempel(); },
  held: a => H().setz(a[0] === 'schreck' ? { ...LAUNE.schreck, lookX: 0, armR: 1.9, foreR: .8, armL: -1.9, foreL: -.8 } : { ...LAUNE.neutral, ...R.ruheArm(H()), armL: -.12, foreL: .12 }),
  nase: a => { const an = a[0] === 'an'; H().nase.visible = an; H().haelt = an; H().setz(R.ruheArm(H())); if (an) fx.klatsch(); },
  // episode 3
  sockel: a => { const k = B.st.ort().kaiser; k.echt.visible = a[0] === 'voll'; k.salat.visible = a[0] === 'salat'; }, // what stands on the emperor's pedestal: voll, leer, salat, held
  tor: async a => { // first the code, readable on its own, then the shutter. offen: it is up already
    const o = B.st.ort(); if (a[0] === 'offen') { o.anzeige.visible = true; o.auf = o.aufZ = 1; return; } R.stille(); B.schuss('schloss'); await warte(.75); o.anzeige.visible = true; fx.code(); await warte(1.3); B.schuss('zwei'); await warte(.45); o.aufZ = 1; fx.tor(); await warte(1.4);
  },
  balken: async a => { // a beam on two ropes comes down on the hero's head and stays there until `weg`
    const b = B.st.ort().balken, f = H(), fahrt = async Y => { for (const y of Y) { b.position.y = y; await warte(.07); } };
    if (a[0] === 'weg') { f.setz({ sq: 0 }); await fahrt([3.9, 4.6, 5.6, 6.8, 8]); return; }
    fx.wusch(0); f.setz({ ...LAUNE.schreck, lookX: 0, lookY: 1 }); b.rotation.z = -.05; await fahrt([7.2, 6.6, 5.8, 4.8]); b.position.y = B.BALKEN; fx.rums(); B.beben(1.4); f.sofort({ sq: -.2, lid: 1 }); f.impuls({ nod: -.12, tilt: .1 }); f.setz({ sq: -.1 }); await warte(.09); b.rotation.z = .07; await fahrt([B.BALKEN + .35, B.BALKEN + .45, B.BALKEN + .2]); b.position.y = B.BALKEN; b.rotation.z = .03; fx.klatsch(); await warte(.5);
  }, kiste: () => { B.st.ort().deckelZ = 1; fx.klatsch(); fx.papier(); },
  maus: async () => { const o = B.st.ort(); R.stille(); B.schuss('yvonne'); await warte(.5); o.mausZ = 1; fx.fiep(); await warte(2.2); o.mausZ = 0; await warte(.25); B.schuss('zwei'); await warte(.5); },
  xylo: () => { fx.xylo(); H().setz({ lookX: 1 }); return warte(1.1); }, kopf: () => { const f = B.fig.STATUE; f.kopf.visible = true; f.setz({ armR: .15, foreR: 2.65 }); },
  zeig: a => { const f = B.fig['BRÖMMEL']; for (const k in f.zeigt) f.zeigt[k].visible = k === a[0]; f.setz(f.zeigt[a[0]] ? { armR: .75, foreR: 1 } : { armR: .3, foreR: .3 }); if (f.zeigt[a[0]]) fx.papier(.6); }, bart: () => { const f = H(); f.bart.visible = true; B.fig['BRÖMMEL'].zeigt.bart.visible = false; f.impuls({ sq: -.06, tilt: .08 }); fx.klatsch(); },
  anruf: a => { const f = H(), an = a[0] === 'an'; f.hoerer.visible = an; f.setz(R.ruheArm(f)); if (!an) fx.stempel(); },
  kostuem: a => { regieKostuem(a[0]); H().setz(R.ruheArm(H())); },
  muetze: () => { const f = H(); f.kranz.visible = f.sockel.visible = f.schild.visible = false; f.muetze.visible = true; f.impuls({ sq: -.12, nod: -.1 }); fx.klatsch(); },
  schluessel: () => fx.klingel(), beben: () => B.beben(1.4), nummer: () => { H().nummer.visible = true; H().impuls({ sq: -.06 }); fx.stempel(); },
  // episode 4
  computer: a => { const o = B.st.ort(); o.computer.visible = true; o.leuchtet(a[0] === 'an'); },
  senden: async a => { // the message becomes a letter. verschluckt: the first letter falls out of the computer before
    const o = B.st.ort(), pc = !!o.computer?.visible, g = B.fig.AUDIOGUIDE, weg = () => { post.betreff = post.text = ''; if (a[0]) post.an = post.an.replace(/^h/, '') || 'alle@museum'; zeigPost(); }; if (zack) return weg(); await warte(.25);
    if (B.ortIst() === 'eingang') { post.text = post.text.replace(/^[^(]*|[^)]*$/g, ''); zeigPost(); fx.klingel(); await warte(1); } // this is all that is read at the other end
    if (a[0]) {
      const t = post.an, h = o.h; o.adresse(t); await warte(.8); o.adresse(t, true); h.position.set(o.hx, o.hy - .12, .1); h.scale.setScalar(o.gross / .3); h.visible = true; fx.wackel(); for (const r of [.22, -.28, .34, -.38, .3]) { h.rotation.z = r; await warte(1 / 12); }
      let v = .02; for (let i = 0; i < 6; i++) { v -= .055; h.position.y += v; h.position.x += .02; h.position.z = .4; h.rotation.z -= .34; h.scale.multiplyScalar(1.12); await warte(1 / 12); if (i === 1) fx.plopp(); } fx.klatsch(); for (const [x, y] of [[.07, .16], [.07, .06], [.06, -.12], [.05, -.3], [.05, -.55]]) { h.position.x += x; h.position.y += y; h.rotation.z -= .5; await warte(1 / 12); } h.visible = false;
      for (const l of [.7, .35, .1, 0]) { o.adresse(t, true, l); await warte(1 / 12); } await warte(.85);
    } else await warte(.25);
    fx.wusch(1); fx.papier(); weg(); if (pc) await B.brief(4.02, 1.95, .3, true); else await B.brief(g.P.x, 2.1, g.g.position.z + .25, true);
  },
  eltern: a => { const f = B.fig.ELTERN, w = a[0]; if (w === 'warten' || w === 'froh') { if (!zu()) fx.papier(); return f.satz(w); } if (zack) return; if (w === 'klatschen') { f.klatscht = 18; fx.applaus(); return; } return rennt(w, w === 'hund' ? 7.5 : 4); },
  sieb: () => { const f = B.fig.ZAHL; f.sieb.visible = true; f.scheitel = 5.35; if (!zu()) { f.impuls({ nod: -.08 }); fx.klatsch(); } },
  kammer: async a => { // rein: Herr Zahl hides; auf: the front wall is gone
    const o = B.st.ort(), f = B.fig.ZAHL; if (a[0] === 'auf') { o.zettel.visible = true; return o.offen(true); } if (zack) { f.g.visible = false; return; }
    R.stille(); o.aufZ = 1; fx.tuer(); f.setz({ ...LAUNE.schreck, lookX: 1, x: .55 }); await warte(.42); f.g.position.z = -.15; f.setz({ x: 1.05, sq: -.14 }); await warte(.25); f.g.position.z = -.75; await warte(.25); o.aufZ = 0; await warte(.2); fx.rums(); B.beben(.8); f.g.visible = false; f.sofort({ sq: 0 }); await warte(.15);
  },
  besenbart: a => { const f = H(), an = a[0] === 'an'; f.besenbart.visible = an; f.besen.visible = !an; f.setz(R.ruheArm(f)); if (an) B.fig.KOWALKE.mopp.visible = false; if (!zu()) { f.impuls({ sq: -.07, tilt: .1 }); fx.klatsch(); if (!an) fx.besen(); } }, // off: the broom ends up in the hand
  besen: a => { const f = H(); f.besen.visible = a[0] === 'an'; f.setz(R.ruheArm(f)); },
  tafel: async a => { const z = B.st.ort().zettel, fertig = () => { if (z && a[0] === 'kommt') z.visible = true; }; if (zack) { if (a[0] === 'weg') B.tafelWeg(); else B.tafel(a[0], true); return fertig(); } if (a[0] === 'weg') return B.tafelHoch(fx); R.stille(); await B.tafelSpiel(a[0], fx); fertig(); },
  eimer: a => { const f = B.fig[a[0]]; f.eimer.visible = true; f.setz({ armR: .3, foreR: .3 }); },
  dino: a => { const o = B.st.ort(); o.nass.visible = true; o.dinass.visible = a[0] === 'nass'; if (a[0] === 'nass') { if (!zu()) fx.wasser(); return; } R.stille(); o.dino.g.visible = false; o.spur.visible = o.umriss.visible = true; },
  grill: a => { // an: with sausages; leer: they are gone; vergessen: one is left and turns black; kalt: rolled aside
    const o = B.st.ort(), w = a[0], da = o.grillX < 9; o.belegt(w); if (w === 'leer') { if (!zu()) fx.papier(); return; } o.grillX = w === 'kalt' ? folge.nr === 5 ? 5.25 : 4.75 : 4.25; if (da && w !== 'kalt') return; if (zu()) { o.grill.position.x = o.grillX; o.grill.visible = true; } else { fx.wusch(1); fx.zisch(); } },
  rauch: a => { const o = B.st.ort(), an = a[0] === 'an'; o.rauchZ = an ? 1 : 0; if (zack) o.wolken.forEach(m => { m.userData.s = o.rauchZ; }); else if (an) fx.zisch(); },
  stuhl: () => { const f = B.fig.STATUE; f.stuhl.visible = true; f.sofort({ y: -SITZ, armL: -.35, foreL: .8, armR: .35, foreR: -.8 }); },
  handy: a => { const f = B.fig.MUTTER, an = a[0] === 'an'; f.handy.visible = an; f.setz(an ? { armR: 2.75, foreR: .2, lookY: .8 } : { armR: .2, foreR: -.1, lookY: 0 }); },
  platsch: async () => { // the mother takes the guard's bucket and hits, over the hero's head, exactly the right one
    const m = B.fig.MUTTER, b = B.fig['BRÖMMEL'], h = H(); const o = B.st.ort(); if (zack) { b.eimer.visible = false; b.sofort({ armR: .9, foreR: .4 }); o.belegt('dampf'); return; } R.stille(); m.setz({ x: .1, armR: 1.1, foreR: .2, lookX: 1 }); await warte(.3); b.eimer.visible = false; b.setz({ ...LAUNE.stutzt, armR: .9, foreR: .4 }); m.eimer.visible = true; fx.klatsch(); m.setz({ armR: -.75, foreR: -.35, lean: .14 }); m.kipp = .25; await warte(.36);
    fx.wusch(1); h.setz({ ...LAUNE.schreck, sq: -.2, lookX: -1, lookY: .8 }); m.sofort({ armR: 1.2, foreR: .4, lean: -.12 }); m.setz({ armR: 2, foreR: .5, lean: -.16 }); m.kipp = 1.9; const g = await B.schwall(.95, 2.9, 4.2, 2.7); fx.wasser(); fx.zisch(); B.beben(2); o.rauchZ = 0; o.belegt('dampf'); await warte(.32); B.weg(g);
    m.eimer.visible = false; m.kipp = 0; m.setz({ armR: .2, foreR: -.1, lean: 0, x: -.65 }); h.setz({ sq: 0, lookX: 1, lookY: 0 }); await warte(.2);
  },
  nass: a => { const f = B.fig[a[0]]; f.trocken(false); f.setz({ ...LAUNE.muede, armR: .5, foreR: -.2, armL: -.5, foreL: .3 }); },
  blicke: a => { for (const k in B.fig) if (k !== a[0] && B.fig[k].g.visible) B.fig[k].setz({ ...LAUNE.neutral, lid: .02, lookX: Math.sign(B.fig[a[0]].Z.x - B.fig[k].Z.x) }); const f = B.fig[a[0]]; f.setz({ ...LAUNE.schreck, lookX: -.6, lookY: 0 }); if (!zu()) fx.klatsch(); },
  schatten: async () => { const { schatten: s, lid } = B.st.ort(), h = H(), E = [2.4, 1.3]; s.visible = true; lid.visible = false; if (zack) { s.position.set(E[0], E[1], 1.25); lid.visible = true; return; } h.setz({ ...LAUNE.neutral, lookX: -1 }); for (let i = 0; i <= 20; i++) { const p = i / 20; s.position.set(-7 + (E[0] + 7) * (1 - (1 - p) ** 2), E[1] + .5 * (1 - p), 1.25); if (i === 13) h.setz({ ...LAUNE.schreck, lookX: -1, lookY: 1 }); await warte(1 / 12); } await warte(.35); for (const an of [true, false, true]) { lid.visible = an; if (an) fx.klingel(); await warte(an ? .3 : .12); } },
  // episode 5, see druckfehler.js
  schildchen: a => D.schildchen(a[0], zu()),
  haengt: () => D.haengt(zu()),
  formular: a => D.formular(a[0], name(), zu()),
  hoerer: a => { if (!zu()) R.stille(); return D.hoerer(a[0], zu()); }, // nobody else's words hang over the call
  tippt: a => zu() ? null : (R.stille(), B.fig.DINO.tippt(a[0] === 'lange' ? 'lang' : 'kurz')),
  zeigt: a => D.zeigt(a[0], zu()),
  blickt: a => D.blickt(a[0], zu()),
  dinokopf: a => D.dinokopf(a[0], zu()),
  stein: a => { if (a[0] === 'faellt') { R.stille(); Fl.eintrag('Er sagt ganz leise: "Das war ich nicht."'); } return D.stein(a[0], zu()); }, // what was said aloud before enters the report by itself
  klemmt: () => { R.stille(); return D.klemmt(zu()); },
  omas: a => { if (a[0] === 'warten') R.stille(); return D.omas(a[0], zu()); },
  schieben: () => { R.stille(); return D.schieben(zu()); },
  kissen: a => D.kissen(a[0], zu()),
  rueckwaerts: () => { R.stille(); return D.rueckwaerts(zu()); },
  wackelt: () => D.wackelt(zu()),
  starr: a => { if (!zu()) R.stille(); return D.starr(a[0] === 'an', zu()); },
  absteigen: () => { R.stille(); return D.absteigen(zu()); },
  landung: () => { R.stille(); return D.landung(zu()); },
  aufsteigen: () => { R.stille(); return D.aufsteigen(zu()); },
  koffer: () => D.koffer(),
  setzen: () => D.setzen(zu()),
  schild: () => R.schild(gesagt), schueler: () => B.fig.STATUE.schueler.forEach(m => { m.visible = true; }), // the statue wears the backpack
  async zaehlen() { const f = B.fig.ZAHL, k = B.fig.KLASSE; R.stille(); f.setz({ armR: 1.35, foreR: .5 }); for (let i = 0; i < 12; i++) { fx.zaehl(i); k.huepf(i * 3); f.impuls({ foreR: .25, nod: .03 }); f.setz({ lookX: i % 2 ? .6 : -.8 }); await warte(.11); } f.setz({ armR: .25, foreR: -.2 }); await warte(.3); },
  async ente() { R.stille(); B.flugente(); fx.quak(); for (const k in B.fig) if (B.fig[k].g.visible) B.fig[k].setz({ ...LAUNE.stutzt, lookX: -1, lookY: .8 }); await warte(1); for (const k in B.fig) B.fig[k].setz({ lookX: 1 }); await warte(1); fx.quak(); },
  async zwinkern() { const d = B.st.ort().dino; fx.klingel(); for (const an of [true, false, true]) { d.auge.visible = an; await warte(an ? .5 : .14); } d.auge.visible = false; },
  async suchlicht() { // the torch looks for the player
    for (const [x, y, w] of [[-4.3, 2.8, .13], [4.6, 2.4, .13], [.1, 3.6, .12], [2.15, 2.6, .14]]) { B.licht(x, y, w, .4); await warte(.62); } H().setz({ ...LAUNE.schreck, lookX: -1 }); B.licht(2.15, 2.1, .22, .55); await warte(.35);
  },
  async name() {
    const f = H(); schildText(f, ' '); f.schild.visible = true; B.schuss('hand'); R.setzBlase(); let n = name(); if (hatName()) { await warte(.45); for (let i = 1; i <= n.length; i++) { schildText(f, n.slice(0, i)); fx.taste(i); await warte(.09); } await warte(.3); } else { n = (await eingabe(11, v => schildText(f, v.toUpperCase() || ' '))).toUpperCase(); waehleProfil(n); lesezeichen(lauf.szene, 0); } schildText(f, n); fx.stempel(); B.schuss('zwei');
    await R.sag('BRÖMMEL', 'froh', '{NAME}. Ein guter Name für eine Statue.', { weiter: true });
  },
  async titel() { R.stille(); await R.vorhang(false); await R.titelBild(name(), 'Folge ' + folge.nr, folge.titel); },
  async zwischentitel(a, rest) { const [k, g, ms, ohne] = rest.split('|'); if (!ohne) { const b = befund(); if (b) await R.zwischentitel(b[0], b[1], 5200); neueSitzung(); } /* ohne: what was typed is counted with the next remark */ await R.zwischentitel(k, g, +ms || undefined); },
  async klebt() { const f = H(); B.licht(2.1, 2, .1, .02); B.st.spotAus = true; await warte(.7); f.nase.visible = false; f.haelt = false; f.setz({ armR: .12, foreR: -.12 }); fx.splat(); B.beben(1); await warte(.9); const d = B.st.ort().dino; d.nase.visible = true; d.auge.visible = true; B.schuss('dino', true); B.licht(.1, 3.5, .2, .5); B.st.spotAus = false; fx.tusch(); await warte(1.6); d.auge.visible = false; await warte(.16); d.auge.visible = true; fx.klingel(); await warte(1.1); B.licht(.6, 2.2, .3, .5); B.schuss('zwei'); },
  async hatschi() { const f = B.fig.STATUE; f.setz({ tilt: .2, lean: .1, lid: 0 }); fx.hatschi(); for (const [m, s] of [['o', .28], ['zu', .17], ['a', .28], ['zu', .22]]) { f.sagMund(m); if (m !== 'zu') f.impuls({ nod: .05, tilt: .03 }); await warte(s); } f.sagMund('a'); f.sofort({ tilt: -.3, lean: -.14, lid: 1 }); B.beben(2.4); B.konfetti(24); await warte(.25); f.sagMund('zu'); await warte(1); },
  async schwarz() { spiele(null, true); fx.rums(); R.stille(true); await R.vorhang(false, true); await warte(1.1); }
};
async function ablenkung() { // suspicion is full: throw a duck
  buche('e'); beruhigt(); if (folge.nr === 13) return ablenkung13(); if (folge.nr >= 11) return ablenkung11(); const zurueck = folge.nr === 8 ? blickWeg() : folge.nr === 9 ? blickWeg9() : folge.nr === 10 ? blickWeg10() : null; if (zurueck) await warte(.35); // nobody sees a duck through the hole in the floor, nor in a close-up
  const f = H(); fx.rums(); B.beben(1.5); const o = Object.keys(B.fig).filter(k => k !== 'HELD' && k !== 'AUDIOGUIDE' && k !== 'KLASSE' && k !== 'ELTERN' && k !== 'FREMDER' && !k.startsWith('DINO') && B.fig[k].g.visible && !B.fig[k].eis && !B.fig[k].schlaeft && Math.abs(B.fig[k].Z.x) < 6.5), wer = o[0]; /* neither a statue nor somebody who is asleep or only calls in from outside */ if (wer) { await R.sag(wer, 'streng', MOMENT[wer]); }
  B.st.sus = .75; const ente = ['Schauen Sie mal da!', 'Oh! Eine Ente mit Schal!', 'Da! Eine Ente!']; await tippe(ente[Math.random() * (folge.nr >= 5 ? 2 : 3) | 0], { verdacht: 0, milde: true, fuss: 'Schnell ablenken!' }); R.stille(); B.flugente(); fx.quak(); for (const k of o) B.laune(k, 'stutzt', { lookX: -1, lookY: .8, tilt: .12 }); f.setz({ lookX: -.8, lookY: .7 }); await warte(1); for (const k of o) B.fig[k].setz({ lookX: 1, tilt: -.12 }); await warte(1); fx.quak(); if (wer) await R.sag(wer, 'glaubt', WEITER, { weiter: true }); for (const k of o) B.fig[k].setz({ lookX: 1, lookY: 0, tilt: 0 }); B.st.sus = 0; zurueck?.();
}
/* Sentences that come back with gaps later in the episode: whoever has typed one in full is told so at the first gaps, once per player */
let mitLuecken = new Set();
function lueckenSatz(text, o) {
  const p = profil(); if (+(o.luecken ?? 0) !== 1 || p.lueckenKlar || !p.behauptet?.includes(text)) return ''; p.lueckenKlar = true; return 'Das hast du schon einmal behauptet.';
}
async function spieleZeile(z, o, vor) {
  schreibPost(z.text, 0); const text = gesagt = fuell(z.text), fuss = lueckenSatz(text, o); if (fuss) hinweis(fuss); const prolog = o.milde; let r = null, ab = vor ? 1 : 0, s = vor?.streifen, iv = [], ente = false; // one duck per sentence at most: a long first word would otherwise start over for ever
  for (; ;) {
    r = await tippe(text, { luecken: +(o.luecken ?? 0), milde: o.milde, unten: folge.nr === 5 && !!(Fl.offen() || geraet) || folge.nr === 6 && schildFrei() || folge.nr === 9 && nah9() || folge.nr === 10 && nah10(), still: folge.nr === 10 && (leise10() || !!o.ruhig) || folge.nr >= 11 && !!o.ruhig, leise: folge.nr >= 10 && !!o.ruhig, verdacht: prolog || o.gross || o.ohne || o.ruhig || ente ? 0 : 1, ab, streifen: s, t0: vor?.t0, fuss, beiBuchstabe: (p, n, t) => { schreibPost(t, n); if (o.verkleidung) H().verkleide(p * 1.04); if (o.enthuellung) { H().verkleide(1 - p * 1.04); if (p > .5) H().muetze.visible = false; } if (folge.nr === 10 && sinkt10(n, t)) return; /* everything gets quieter instead */ if (o.gross) { fluss.min = .3 + p * .7; if (p > .12 && !regie.an) { regie.an = 1; spiele(o.gross === true ? 'schleich' : o.gross, true); } /* gross=rotphase: the music of its own */ } } });
    iv = iv.concat(r.iv); if (r.grund !== 'verdacht') break; s = null; ente = true; $('#tippen').replaceChildren(); await ablenkung(); ab = text.lastIndexOf(' ', r.i - 1) + 1; if (r.i - ab > 12) ab = r.i; vor = { t0: jetzt() };
    if (ab >= text.length) break; // continue the same line at the word where it stopped, a giant word right where it stopped
    s = null; if (ab) { const rest = text.slice(ab); z = { ...z, text: rest }; const x = await tippe(rest, { verdacht: 0, luecken: +(o.luecken ?? 0) }); iv = iv.concat(x.iv); r.fehler += x.fehler; break; }
  }
  if (!o.luecken && mitLuecken.has(text)) { const B = profil().behauptet ??= []; if (!B.includes(text)) B.push(text); }
  fluss.min = .25; regie.an = 0; R.stille(true); H().rutschZ = 0; H().angst = 0; B.st.sus = 0;
  if (!prolog && !o.ohne && !(folge.nr === 10 && (leise10() || o.ruhig)) && !(folge.nr >= 11 && o.ruhig) && !o.sofort) urteil(note(r, o.luege), ...folge.nr === 6 && schildFrei() || folge.nr === 9 && nah9() || folge.nr === 10 && nah10() || folge.nr >= 11 ? [79, 71] : [62, 57]); if (!o.ohne && !o.sofort /* somebody else says the same in this moment */) await R.vortrag(text, iv, { gut: r.pausen < 2, laenge: o.gross ? 2600 : 750, art: folge.nr >= 11 && o.ruhig ? 'winzig' : '' }); if (folge.nr === 6) nachZeile6(); if (folge.nr === 10) nachZeile10(gesagt, false); if (folge.nr === 11) await nachZeile11(gesagt, false); if (folge.nr === 12) await nachZeile12(gesagt, false); if (folge.nr === 13) await nachZeile13(gesagt, false); return r;
}
/* own words: the beginning is typed as usual, the rest belongs to the player. Everything else about it is in schreiben.js */
async function spieleEigen(z) {
  const fl = Fl.offen(), zeig = (t, o) => { if (fl) Fl.eigen(fl, t, { kopf: z.text, hand: 'held', rueck: false, gestrichen: false, ...o }); }; schreibPost(z.text, 0); await tippe(z.text, { unten: !!fl, verdacht: 0, beiBuchstabe: (p, n, t) => schreibPost(t, n) });
  B.st.sus = H().angst = H().rutschZ = 0; await schreibe(z, { sag: (r, lang) => R.sag(r.wer, r.laune, r.text, { weiter: lang }), still: () => R.stille(), zeig });
}
const $ = s => document.querySelector(s);
/* Episode 1 says once that speech can be skipped, from the fourth spoken line on, during the first one that lasts long enough to read it, and only to players who have not found out by themselves */
async function sprecher(...a) {
  const p = profil(), tipp = folge.nr === 1 && ++lauf.gesprochen > 3 && a[2].length >= 40 && !p.geblaettert && !p.blaetterTipp; if (tipp) { p.blaetterTipp = true; hinweis('Zu langsam? <b>Leertaste</b> blättert weiter'); }
  beimBlaettern(() => { profil().geblaettert = true; if (tipp) hinweis(''); }); try { await R.sag(...a); } finally { beimBlaettern(null); if (tipp) hinweis(''); }
}
const tu = z => { const n = (folge.nr === 6 ? befehle6 : folge.nr === 7 ? befehle7 : folge.nr === 8 ? befehle8 : folge.nr === 9 ? befehle9 : folge.nr === 10 ? befehle10 : folge.nr === 11 ? befehle11 : folge.nr === 12 ? befehle12 : folge.nr === 13 ? befehle13 : {})[z.b]; if (n) return n(z.a, zu(), regie); if (!regie[z.b]) return console.warn('Unbekannter Regiebefehl', z.b); return regie[z.b](z.a, z.rest); }; // episodes 6 to 13 bring their own commands, see regie6.js to regie13.js
async function zeile(z, naechste) {
  if (folge.nr === 9 && ['tippen', 'wahl'].includes(z.art)) getippt9(false); if (folge.nr === 10 && z.art === 'tippen') getippt10(z.text, false); if (folge.nr === 11 && z.art === 'tippen') getippt11(z.text, false); if (folge.nr === 12 && z.art === 'tippen') getippt12(z.text, false); if (folge.nr === 13 && z.art === 'tippen') getippt13(z.text, false); if (z.art === 'regie') await tu(z);
  else if (z.art === 'sag') await sprecher(z.wer, z.laune, z.text, { weiter: !naechste || !['tippen', 'wahl'].includes(naechste.art) && !(naechste.art === 'regie' && ['schuss', 'name', 'licht'].includes(naechste.b) && !['bildschirm', 'guide', ...Fl.FLAECHEN].includes(naechste.a[0]) && z.dannAntwort), kurz: folge.nr === 10 && lauf.szene === 'runde' });
  else if (z.art === 'eigen') await spieleEigen(z);
  else if (z.art === 'tippen') { merke(z.o.merke); await spieleZeile(z, z.o); }
  else if (z.art === 'wahl') { const w = await waehle(z.liste.map(l => ({ text: fuell(l.text), frech: l.frech }))); const l = z.liste[w.k], p = profil(); if (!p.wahl.includes(l.id)) p.wahl.push(l.id); merke(l.o.merke, [z.liste.map(x => x.o.merke).filter(Boolean)]); await spieleZeile(l, l.o, w); for (let i = 0; i < l.danach.length; i++) await zeile(l.danach[i], l.danach[i + 1] ?? naechste); }
}
/* Rebuild the stage in the middle of a scene: only commands that change how things look, without waiting. */
const LEISE = new Set(['ton', 'warte', 'vorhang', 'stille', 'konfetti', 'hatschi', 'suchlicht', 'schluessel', 'name', 'titel', 'zwischentitel', 'schwarz', 'held', 'beben', 'geh', 'schild', 'zaehlen', 'ente', 'zwinkern', 'maus', 'xylo', 'tippt', 'wackelt', 'schieben', 'gardine', 'welle']);
const vorspulen = zeilen => { zack = true; try { stelle(zeilen); } finally { zack = false; } };
const stelle = zeilen => lautlos(() => {
  const riese = z => { if (folge.nr !== 10 && z.o?.gross && gilt(z)) spiele(z.o.gross === true ? 'schleich' : z.o.gross, true); }; // the music of a giant sentence begins while it is typed: whoever goes on behind it hears it too
  for (const z of zeilen) if (riese(z), folge.nr === 9 && ['tippen', 'wahl'].includes(z.art) && gilt(z)) getippt9(true), z.art === 'tippen' && Fl.offen() && Fl.schreibe(Fl.offen(), fuell(z.text), z.text.length); else if (folge.nr === 10 && z.art === 'tippen' && gilt(z)) getippt10(z.text, true), nachZeile10(z.text, true); else if (folge.nr === 11 && z.art === 'tippen' && gilt(z)) { if (Fl.offen()) Fl.schreibe(Fl.offen(), fuell(z.text), z.text.length); getippt11(z.text, true); nachZeile11(z.text, true); } else if (folge.nr === 12 && z.art === 'tippen' && gilt(z)) { if (Fl.offen()) Fl.schreibe(Fl.offen(), fuell(z.text), z.text.length); getippt12(z.text, true); nachZeile12(z.text, true); } else if (folge.nr === 13 && z.art === 'tippen' && gilt(z)) { if (Fl.offen()) Fl.schreibe(Fl.offen(), fuell(z.text), z.text.length); getippt13(z.text, true); nachZeile13(z.text, true); } else if (z.art === 'eigen') { if (Fl.offen()) { const e = eigen(z.name); Fl.eigen(Fl.offen(), e.text, { kopf: z.text, hand: e.wie === 'haengt' ? 'held' : 'kowalke', rueck: e.wie === 'dreht' }); } } else if (z.art === 'tippen' && gilt(z) && Fl.offen()) Fl.schreibe(Fl.offen(), fuell(z.text), z.text.length); else if (z.art === 'regie' && gilt(z) && (!LEISE.has(z.b) || folge.nr === 11 && z.b === 'schluessel')) {
    if (z.b === 'auf') (folge.nr === 13 ? (a => befehle13.auf(a, true, regie)) : folge.nr === 12 ? (a => befehle12.auf(a, true, regie)) : regie.auf)([z.a[0], z.a[1], 'sofort', ...z.a.slice(2)]); else if (z.b === 'schuss') regie.schuss([z.a[0], 'sofort']); else if (z.b === 'ab') B.fig[z.a[0]].g.visible = false; else if (z.b === 'rueck' && folge.nr < 8) B.fig[z.a[0]].sofort({ x: +z.a[1] });
    else if (z.b === 'tor') { const o = B.st.ort(); o.anzeige.visible = true; o.auf = o.aufZ = 1; } else if (z.b === 'kiste') { const o = B.st.ort(); o.deckel = o.deckelZ = 1; } else if (z.b === 'balken') { const weg = z.a[0] === 'weg'; B.st.ort().balken.position.y = weg ? 8 : B.BALKEN; H().sofort({ sq: weg ? 0 : -.1 }); }
    else if (z.b === 'kratzer') spiele(null, true); else if (z.b === 'alarm') B.st.alarm = z.a[0] !== 'aus'; else if (z.b === 'klebt') { regie.nase(['aus']); const d = B.st.ort().dino; d.nase.visible = d.auge.visible = true; } else tu(z);
  }
});
/* The pose every figure has when nobody has touched it. Episode 5 bends arms that the others never set: put back before each of its scenes and as soon as it is over */
let GRUNDPOSE = null; const grundhaltung = () => { raeume8(); raeume9(); raeume10(); raeume11(); if (GRUNDPOSE) for (const k in B.fig) { const f = B.fig[k]; D.starr(false, true); f.sofort(GRUNDPOSE.get(f)); f.sagMund('zu'); f.redet = false; } };
export const aufraeumen = () => { if (folge.nr >= 5) grundhaltung(); B.heldIst(); };
/* ab: null for the beginning; { ...bookmark, weiter: true } to go on; { szene, zeile, merk } for a single scene (merk: other answers than `vorgabe`). Returns whether anything was played: an empty script finishes nothing and touches no bookmark */
export async function spieleFolge(szenen, ab, f = FOLGEN[0]) {
  if (!szenen?.length) return false; const anf = szenen.findIndex(s => s.id === ab?.szene), P = profil();
  lauf = { nr: f.nr, szene: null, zeile: 0, merk: [...ab ? ab.merk ?? (ab.weiter ? P.lauf[f.nr]?.merk ?? [] : f.vorgabe) : []], quer: ab ? !ab.weiter || !!ab.quer : false, einzeln: !!ab && !ab.weiter, gesprochen: 0 };
  if (folge.nr >= 5) grundhaltung(); GRUNDPOSE ??= new Map([...Object.values(B.fig), ...B.alleHelden()].map(f => [f, { ...f.Z }])); B.heldIst(f.held); schwitztAnders(f.held && SCHWITZ11); if (f.nr === 11 && P.fertig10 && !lauf.merk.includes('zehn')) lauf.merk.push('zehn'); /* act 2 begins: whoever has seen the end of act 1 is told what day it is */ folge = f; R.augenFrei.an = f.nr >= 5; gruppen = wahlWorte(szenen); mitLuecken = new Set(szenen.flatMap(s => s.zeilen).filter(z => z.o?.luecken).map(z => z.text)); H().sofort({ sq: 0 }); H().traeger.visible = f.nr === 1; // in episode 2 the statue has the backpack
  B.st.spotAus = false; B.st.sus = 0; neueSitzung(); beruhigt(); const von = Math.max(0, anf); ladeSaetze(extraSaetze().filter(x => x.text === WEITER || x.text === MOMENT[x.wer] || x.text.startsWith('{') || f.held && HUHNSAETZE.some(h => h.text === x.text)));
  for (let i = von; i < szenen.length; i++) {
    const s = szenen[i], start = i === anf && ab?.zeile && ab.zeile < s.zeilen.length ? ab.zeile : 0; lauf.szeneNr = i; lesezeichen(s.id, start); hinweis(''); ladeSaetze(alleSaetze([s])); const G = profil().gesehen ??= []; if ((i || folge.nr > 1) && !G.includes(s.id)) G.push(s.id); let geh = null;
    s.zeilen.forEach((z, j) => { if (z.art === 'sag') { let k = j + 1; while (s.zeilen[k] && (!gilt(s.zeilen[k]) || s.zeilen[k].art === 'regie' && ['schuss', 'licht', 'name'].includes(s.zeilen[k].b))) k++; z.dannAntwort = ['tippen', 'wahl'].includes(s.zeilen[k]?.art) || s.zeilen[j + 1]?.b === 'name'; } });
    if (start) { vorspulen(s.zeilen.slice(0, start)); await R.vorhang(true); }
    for (let j = start; j < s.zeilen.length && geh === null; j++) {
      const z = s.zeilen[j]; if (!gilt(z)) continue; if (z.art === 'regie' && z.b === 'geh') { geh = szenen.findIndex(x => x.id === z.a[0]); continue; }
      if (z.art === 'sag') lesezeichen(s.id, j); await zeile(z, s.zeilen.slice(j + 1).find(gilt));
    }
    const E = lauf.merk.includes('ehrlich') ? 'ende-ehrlich' : 'ende-luege'; if (s.id === 'luege' && !profil().gesehen.includes(E)) profil().gesehen.push(E); if (geh !== null && geh >= 0) i = geh - 1;
  }
  if (folge.nr >= 5) { if (zu()) grundhaltung(); R.augenFrei.an = false; } // in the rehearsal stage the curtain may still be open: aufraeumen() then
  const p = profil(); if (folge.nr > 1) { p['fertig' + folge.nr] = (p['fertig' + folge.nr] ?? 0) + 1; p.akten ??= {}; if (!lauf.quer || !p.akten[folge.nr]) p.akten[folge.nr] = [...lauf.merk]; } else { p.fertig++; if (!lauf.quer || !p.akte) p.akte = [...lauf.merk]; } if (!lauf.einzeln) delete p.lauf[folge.nr]; lauf = null; sichern(); return true;
}
/* share of the lines already played, for the menu; p: a bookmark */
export const stand = (szenen, p) => { let alle = 0, da = 0, hier = ''; szenen.forEach(s => { const n = s.zeilen.length; if (s.id === p.szene) { da = alle + (p.zeile || 0); hier = s.titel; } alle += n; }); return { prozent: Math.round(da / alle * 100), hier }; };
