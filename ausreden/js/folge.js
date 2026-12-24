// Episode player: reads a folgen/*.txt script and turns it into theatre.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx, lautlos } from './ton.js';
import { spiele, fluss, kratzer } from './musik.js';
import { tippe, waehle, eingabe, urteil, hinweis } from './tippen.js';
import { warte, jetzt } from './uhr.js';
import { ladeSaetze } from './stimme.js';
export { lies } from './skript.js';
import { alleSaetze, merken, wahlWorte } from './skript.js';
import { MOMENT, WEITER, extraSaetze } from './texte.js';
import { profil, name, waehleProfil, sichern, buche, beruhigt, neueSitzung } from './speicher.js';
import { befund } from './rueckblick.js';
import { schildText, LAUNE } from './figuren.js';
import { regieKostuem } from './kostuem.js';
import { FOLGEN } from './folgen.js';

let gruppen = []; const merke = (w, g = gruppen.filter(x => x.includes(w))) => merken(profil().merk ??= [], w, g);
/* what is remembered from the episodes before this one: akten[2] and so on, akte is that of episode 1 */
const frueher = () => FOLGEN.filter(f => f.nr < folge.nr).flatMap(f => (f.nr === 1 ? profil().akte : profil().akten?.[f.nr]) ?? []);
const gilt = z => { if (!z.wenn) return true; const nicht = z.wenn[0] === '!', w = nicht ? z.wenn.slice(1) : z.wenn, da = (profil().merk ?? []).includes(w) || frueher().includes(w); return nicht ? !da : da; };
let folge = FOLGEN[0], gesagt = '';
export const anzahlAntworten = sz => sz.flatMap(s => s.zeilen).filter(z => z.art === 'wahl').reduce((n, z) => n + z.liste.length, 0);

const H = () => B.fig.HELD, fuell = t => t.replaceAll('{NAME}', name());
const NOTEN = r => { const f = r.fehler, p = r.pausen; if (!f && !p) return ['Eiskalt gelogen', 'Oscarreif', 'Glaubwürdig'][Math.random() * 3 | 0]; if (f + p <= 2) return ['Fast wahr', 'Geht durch', 'Klingt amtlich'][Math.random() * 3 | 0]; return ['Schwitzig, aber gut', 'Knapp', 'Naja. Aber charmant'][Math.random() * 3 | 0]; };

const GRUND = { HELD: .3, 'BRÖMMEL': .7, SCHACHT: .5, KOWALKE: .5, AUDIOGUIDE: -.3, STATUE: .4, IDA: .5, ZAHL: .2, KLASSE: -.9, MAMA: .55 }; // depth on stage
const regie = {
  ort: a => { B.setzOrt(a[0], a[1] === 'tag'); if (a[0] === 'saal') { const d = B.st.ort().dino; d.nase.visible = folge.nr > 1; d.auge.visible = false; regie.sockel(['voll']); } if (a[0] === 'halle') B.st.ort().xylo.visible = folge.nr > 2; B.st.ort().zurueck?.(); }, // since the end of episode 1 the dinosaur wears the emperor's nose
  merke: a => merke(a[0]), rucksack: a => { H().traeger.visible = a[0] === 'an'; },
  auf: a => { const zahl = (k, sonst) => { const x = a.find(y => y.startsWith(k + '=')); return x ? +x.slice(2) : sonst; }, f = B.auf(a[0], +a[1], { sofort: a[2] === 'sofort', z: zahl('z', GRUND[a[0]]), y: zahl('y', 0) }); if (a[0] === 'BRÖMMEL') regie.zeig(['nichts']); if (a[0] === 'STATUE') { f.kopf.visible = false; f.sofort({ armL: -.25, foreL: .4, armR: .3, foreR: -.3 }); f.schueler.forEach(m => { m.visible = false; }); } if (a[0] === 'BRÖMMEL') { const l = B.ortIst() === 'saal' && !a.includes('ohnelampe'); f.lampe.visible = l; f.setz(l ? { armR: 1.15, foreR: .42 } : { armR: .3, foreR: .3 }); } if (a[2] !== 'sofort') fx.wusch(1); return f; },
  rueck: a => { B.fig[a[0]].setz({ x: +a[1] }); fx.wusch(0); return warte(.35); }, // somebody on stage steps aside
  ab: a => { B.ab(a[0], +(a[1] ?? -8)); fx.wusch(0); },
  schuss: a => { B.schuss(a[0], a[1] === 'sofort'); R.setzBlase(); },
  // `aus`: no spotlight, `FIGUR y breite hell`: the spotlight comes on with that character and follows it
  licht: a => a[0] === 'aus' ? B.lichtAus(+(a[1] ?? .3)) : B.fig[a[0]] ? B.lichtFolgt(a[0], +a[1], +(a[2] ?? .3), +(a[3] ?? 1)) : B.licht(+a[0], +a[1], +(a[2] ?? .3), +(a[3] ?? 1)),
  musik: a => { fluss.ziel = .2; spiele(a[0] === 'aus' ? null : a[0], a[0] === 'aus'); },
  kratzer: () => { kratzer(); B.beben(.8); return warte(.42); }, alarm: a => { if (a[0] === 'aus') { B.st.alarm = false; return; } fx.alarm(); B.st.alarm = true; B.beben(1.2); return warte(2.15); }, ton: a => fx[a[0]]?.(), warte: a => warte(+a[0]), vorhang: a => R.vorhang(a[0] === 'auf'), stille: () => R.stille(),
  konfetti: () => B.konfetti(), telefon: a => { const f = B.fig.SCHACHT; f.hoerer.visible = a[0] === 'an'; f.setz(a[0] === 'an' ? { armR: 1.9, foreR: 1.15 } : { armR: .3, foreR: -.6 }); if (a[0] !== 'an') fx.stempel(); },
  held: a => H().setz(a[0] === 'schreck' ? { ...LAUNE.schreck, lookX: 0, armR: 1.9, foreR: .8, armL: -1.9, foreL: -.8 } : { ...LAUNE.neutral, ...R.ruheArm(H()), armL: -.12, foreL: .12 }),
  nase: a => { const an = a[0] === 'an'; H().nase.visible = an; H().haelt = an; H().setz(R.ruheArm(H())); if (an) fx.klatsch(); },
  // episode 3
  sockel: a => { const k = B.st.ort().kaiser; k.echt.visible = a[0] === 'voll'; k.salat.visible = a[0] === 'salat'; }, // what stands on the emperor's pedestal: voll, leer, salat, held
  tor: async () => { // first the code, readable on its own, then the shutter
    const o = B.st.ort(); R.stille(); B.schuss('schloss'); await warte(.75); o.anzeige.visible = true; fx.code(); await warte(1.3); B.schuss('zwei'); await warte(.45); o.aufZ = 1; fx.tor(); await warte(1.4);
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
  kostuem: a => regieKostuem(a[0]),
  muetze: () => { const f = H(); f.kranz.visible = f.sockel.visible = f.schild.visible = false; f.muetze.visible = true; f.impuls({ sq: -.12, nod: -.1 }); fx.klatsch(); },
  schluessel: () => fx.klingel(), beben: () => B.beben(1.4), nummer: () => { H().nummer.visible = true; H().impuls({ sq: -.06 }); fx.stempel(); },
  schild: () => R.schild(gesagt), schueler: () => B.fig.STATUE.schueler.forEach(m => { m.visible = true; }), // the statue wears the backpack
  async zaehlen() { const f = B.fig.ZAHL, k = B.fig.KLASSE; R.stille(); f.setz({ armR: 1.35, foreR: .5 }); for (let i = 0; i < 12; i++) { fx.zaehl(i); k.huepf(i * 3); f.impuls({ foreR: .25, nod: .03 }); f.setz({ lookX: i % 2 ? .6 : -.8 }); await warte(.11); } f.setz({ armR: .25, foreR: -.2 }); await warte(.3); },
  async ente() { R.stille(); B.flugente(); fx.quak(); for (const k in B.fig) if (B.fig[k].g.visible) B.fig[k].setz({ ...LAUNE.stutzt, lookX: -1, lookY: .8 }); await warte(1); for (const k in B.fig) B.fig[k].setz({ lookX: 1 }); await warte(1); fx.quak(); },
  async zwinkern() { const d = B.st.ort().dino; fx.klingel(); for (const an of [true, false, true]) { d.auge.visible = an; await warte(an ? .5 : .14); } d.auge.visible = false; },
  async suchlicht() { // the torch looks for the player
    for (const [x, y, w] of [[-4.3, 2.8, .13], [4.6, 2.4, .13], [.1, 3.6, .12], [2.15, 2.6, .14]]) { B.licht(x, y, w, .4); await warte(.62); } H().setz({ ...LAUNE.schreck, lookX: -1 }); B.licht(2.15, 2.1, .22, .55); await warte(.35);
  },
  async name() {
    const f = H(); schildText(f, ' '); f.schild.visible = true; B.schuss('hand'); R.setzBlase(); const n = (await eingabe(11, v => schildText(f, v.toUpperCase() || ' '))).toUpperCase(); waehleProfil(n); Object.assign(profil(), { merk: [], quer: false }); schildText(f, n); fx.stempel(); B.schuss('zwei');
    await R.sag('BRÖMMEL', 'froh', '{NAME}. Ein guter Name für eine Statue.', { weiter: true });
  },
  async titel() { R.stille(); await R.vorhang(false); await R.titelBild(name(), 'Folge ' + folge.nr, folge.titel); },
  async zwischentitel(a, rest) { const [k, g] = rest.split('|'); const b = befund(); if (b) await R.zwischentitel(b[0], b[1], 5200); neueSitzung(); await R.zwischentitel(k, g); },
  async klebt() { const f = H(); B.licht(2.1, 2, .1, .02); B.st.spotAus = true; await warte(.7); f.nase.visible = false; f.haelt = false; f.setz({ armR: .12, foreR: -.12 }); fx.splat(); B.beben(1); await warte(.9); const d = B.st.ort().dino; d.nase.visible = true; d.auge.visible = true; B.schuss('dino', true); B.licht(.1, 3.5, .2, .5); B.st.spotAus = false; fx.tusch(); await warte(1.6); d.auge.visible = false; await warte(.16); d.auge.visible = true; fx.klingel(); await warte(1.1); B.licht(.6, 2.2, .3, .5); B.schuss('zwei'); },
  async hatschi() { const f = B.fig.STATUE; f.setz({ tilt: .2, lean: .1, lid: 0 }); fx.hatschi(); for (const [m, s] of [['o', .28], ['zu', .17], ['a', .28], ['zu', .22]]) { f.sagMund(m); if (m !== 'zu') f.impuls({ nod: .05, tilt: .03 }); await warte(s); } f.sagMund('a'); f.sofort({ tilt: -.3, lean: -.14, lid: 1 }); B.beben(2.4); B.konfetti(24); await warte(.25); f.sagMund('zu'); await warte(1); },
  async schwarz() { spiele(null, true); fx.rums(); R.stille(true); await R.vorhang(false, true); await warte(1.1); }
};
async function ablenkung() { // suspicion is full: throw a duck
  buche('e'); beruhigt();
  const f = H(); fx.rums(); B.beben(1.5); const o = Object.keys(B.fig).filter(k => k !== 'HELD' && k !== 'AUDIOGUIDE' && k !== 'KLASSE' && B.fig[k].g.visible), wer = o[0]; if (wer) { await R.sag(wer, 'streng', MOMENT[wer]); }
  B.st.sus = .75; await tippe(['Da! Eine Ente!', 'Schauen Sie mal da!', 'Oh! Eine Ente mit Schal!'][Math.random() * 3 | 0], { verdacht: 0, milde: true, fuss: 'Schnell ablenken!' }); R.stille(); B.flugente(); fx.quak(); for (const k of o) B.laune(k, 'stutzt', { lookX: -1, lookY: .8, tilt: .12 }); f.setz({ lookX: -.8, lookY: .7 }); await warte(1); for (const k of o) B.fig[k].setz({ lookX: 1, tilt: -.12 }); await warte(1); fx.quak(); if (wer) await R.sag(wer, 'glaubt', WEITER, { weiter: true }); for (const k of o) B.fig[k].setz({ lookX: 1, lookY: 0, tilt: 0 }); B.st.sus = 0;
}
async function spieleZeile(z, o, vor) {
  const text = gesagt = fuell(z.text), prolog = o.milde; let r = null, ab = vor ? 1 : 0, s = vor?.streifen, iv = [], ente = false; // one duck per sentence at most: a long first word would otherwise start over for ever
  for (; ;) {
    r = await tippe(text, { luecken: +(o.luecken ?? 0), milde: o.milde, verdacht: prolog || o.gross || o.ohne || ente ? 0 : 1, ab, streifen: s, t0: vor?.t0, fuss: '', beiBuchstabe: p => { if (o.verkleidung) H().verkleide(p * 1.04); if (o.enthuellung) { H().verkleide(1 - p * 1.04); if (p > .5) H().muetze.visible = false; } if (o.gross) { fluss.min = .3 + p * .7; if (p > .12 && !regie.an) { regie.an = 1; spiele('schleich', true); } } } });
    iv = iv.concat(r.iv); if (r.grund !== 'verdacht') break; s = null; ente = true; $('#tippen').replaceChildren(); await ablenkung(); ab = text.lastIndexOf(' ', r.i - 1) + 1; if (r.i - ab > 12) ab = r.i; vor = { t0: jetzt() };
    if (ab >= text.length) break; // continue the same line at the word where it stopped, a giant word right where it stopped
    s = null; if (ab) { const rest = text.slice(ab); z = { ...z, text: rest }; const x = await tippe(rest, { verdacht: 0, luecken: +(o.luecken ?? 0) }); iv = iv.concat(x.iv); r.fehler += x.fehler; break; }
  }
  fluss.min = .25; regie.an = 0; R.stille(true); H().rutschZ = 0; H().angst = 0; B.st.sus = 0;
  if (!prolog && !o.ohne) urteil(NOTEN(r), 62, 57); if (!o.ohne) await R.vortrag(text, iv, { gut: r.pausen < 2, laenge: o.gross ? 2600 : 750 }); return r;
}
const $ = s => document.querySelector(s);
async function zeile(z, naechste) {
  if (z.art === 'regie') { const f = regie[z.b]; if (!f) return console.warn('Unbekannter Regiebefehl', z.b); await f(z.a, z.rest); }
  else if (z.art === 'sag') await R.sag(z.wer, z.laune, z.text, { weiter: !naechste || !['tippen', 'wahl'].includes(naechste.art) && !(naechste.art === 'regie' && ['schuss', 'name', 'licht'].includes(naechste.b) && z.dannAntwort) });
  else if (z.art === 'tippen') { merke(z.o.merke); await spieleZeile(z, z.o); }
  else if (z.art === 'wahl') { const w = await waehle(z.liste.map(l => ({ text: fuell(l.text), frech: l.frech }))); const l = z.liste[w.k], p = profil(); if (!p.wahl.includes(l.id)) p.wahl.push(l.id); merke(l.o.merke, [z.liste.map(x => x.o.merke).filter(Boolean)]); await spieleZeile(l, l.o, w); for (let i = 0; i < l.danach.length; i++) await zeile(l.danach[i], l.danach[i + 1] ?? naechste); }
}
/* Rebuild the stage in the middle of a scene: only commands that change how things look, without waiting. */
const LEISE = new Set(['ton', 'warte', 'vorhang', 'stille', 'konfetti', 'hatschi', 'suchlicht', 'schluessel', 'name', 'titel', 'zwischentitel', 'schwarz', 'held', 'beben', 'geh', 'schild', 'zaehlen', 'ente', 'zwinkern', 'maus', 'xylo']);
const vorspulen = zeilen => lautlos(() => {
  for (const z of zeilen) if (z.art === 'regie' && gilt(z) && !LEISE.has(z.b)) {
    if (z.b === 'auf') regie.auf([z.a[0], z.a[1], 'sofort', ...z.a.slice(2)]); else if (z.b === 'schuss') B.schuss(z.a[0], true); else if (z.b === 'ab') B.fig[z.a[0]].g.visible = false; else if (z.b === 'rueck') B.fig[z.a[0]].sofort({ x: +z.a[1] });
    else if (z.b === 'tor') { const o = B.st.ort(); o.anzeige.visible = true; o.auf = o.aufZ = 1; } else if (z.b === 'kiste') { const o = B.st.ort(); o.deckel = o.deckelZ = 1; } else if (z.b === 'balken') { const weg = z.a[0] === 'weg'; B.st.ort().balken.position.y = weg ? 8 : B.BALKEN; H().sofort({ sq: weg ? 0 : -.1 }); }
    else if (z.b === 'kratzer') spiele(null, true); else if (z.b === 'alarm') B.st.alarm = z.a[0] !== 'aus'; else if (z.b === 'klebt') { regie.nase(['aus']); const d = B.st.ort().dino; d.nase.visible = d.auge.visible = true; } else regie[z.b](z.a, z.rest);
  }
});
export async function spieleFolge(szenen, ab, f = FOLGEN[0]) { // ab: { szene, zeile, weiter } from the store (weiter: go on where it stopped, with all answers), or null for the beginning
  folge = f; gruppen = wahlWorte(szenen); H().sofort({ sq: 0 }); H().traeger.visible = f.nr === 1; // in episode 2 the statue has the backpack
  const P = profil(); if (!ab?.weiter) P.quer = !!ab; // quer: started somewhere in the middle, also when it is continued later. Such a run fills an empty file but never overwrites the one of a whole evening
  if (P.fertig2 && !P.akten?.[2] && P.merk?.some(w => ['klasse', 'museum', 'wechsel'].includes(w))) (P.akten ??= {})[2] = [...P.merk]; // episode 2 was finished before this was kept
  B.st.spotAus = false; B.st.sus = 0; neueSitzung(); beruhigt(); if (!ab?.zeile && !ab?.weiter) profil().merk = ab ? [...folge.vorgabe] : []; const von = Math.max(0, szenen.findIndex(s => s.id === ab?.szene)); ladeSaetze(extraSaetze().filter(x => x.text === WEITER || x.text === MOMENT[x.wer] || x.text.startsWith('{')));
  for (let i = von; i < szenen.length; i++) {
    const s = szenen[i], start = i === von && ab?.zeile && ab.zeile < s.zeilen.length ? ab.zeile : 0, merk = j => { if (i || folge.nr > 1) { profil().folge = folge.nr; profil().szene = s.id; profil().zeile = j; sichern(); } }; merk(start); hinweis(''); ladeSaetze(alleSaetze([s])); const G = profil().gesehen ??= []; if ((i || folge.nr > 1) && !G.includes(s.id)) G.push(s.id); let geh = null;
    s.zeilen.forEach((z, j) => { if (z.art === 'sag') { let k = j + 1; while (s.zeilen[k] && (!gilt(s.zeilen[k]) || s.zeilen[k].art === 'regie' && ['schuss', 'licht', 'name'].includes(s.zeilen[k].b))) k++; z.dannAntwort = ['tippen', 'wahl'].includes(s.zeilen[k]?.art) || s.zeilen[j + 1]?.b === 'name'; } });
    if (start) { vorspulen(s.zeilen.slice(0, start)); await R.vorhang(true); }
    for (let j = start; j < s.zeilen.length && geh === null; j++) {
      const z = s.zeilen[j]; if (!gilt(z)) continue; if (z.art === 'regie' && z.b === 'geh') { geh = szenen.findIndex(x => x.id === z.a[0]); continue; }
      if (z.art === 'sag') merk(j); await zeile(z, s.zeilen.slice(j + 1).find(gilt));
    }
    const E = (profil().merk ?? []).includes('ehrlich') ? 'ende-ehrlich' : 'ende-luege'; if (s.id === 'luege' && !profil().gesehen.includes(E)) profil().gesehen.push(E); if (geh !== null && geh >= 0) i = geh - 1;
  }
  const p = profil(); if (folge.nr > 1) { p['fertig' + folge.nr] = (p['fertig' + folge.nr] ?? 0) + 1; p.akten ??= {}; if (!p.quer || !p.akten[folge.nr]) p.akten[folge.nr] = [...p.merk]; } else { p.fertig++; if (!p.quer || !p.akte) p.akte = [...p.merk]; } p.szene = null; p.zeile = 0; sichern();
}
/* share of the lines already played, for the menu */
export const stand = (szenen, p) => { let alle = 0, da = 0, hier = ''; szenen.forEach(s => { const n = s.zeilen.length; if (s.id === p.szene) { da = alle + (p.zeile || 0); hier = s.titel; } alle += n; }); return { prozent: Math.round(da / alle * 100), hier }; };
