// Episode player: reads a folgen/*.txt script and turns it into theatre.
import * as B from './buehne.js';
import * as R from './regie.js';
import { fx } from './ton.js';
import { spiele, fluss } from './musik.js';
import { tippe, waehle, eingabe, urteil, hinweis } from './tippen.js';
import { profil, name, waehleProfil, sichern } from './speicher.js';
import { schildText, LAUNE } from './figuren.js';
import { regieKostuem } from './kostuem.js';

export function lies(txt) {
  const szenen = []; let s = null, wahl = null, opt = null;
  txt.split(/\r?\n/).forEach((roh, nr) => {
    if (!roh.trim() || roh.startsWith('#')) return; const z = roh.trim(), innen = /^\s/.test(roh) && opt; let m;
    const rein = x => (innen ? opt.danach : s.zeilen).push({ ...x, nr });
    if (!innen && !z.startsWith('?')) { wahl = opt = null; }
    if ((m = z.match(/^==\s*(\S+)/))) { s = { id: m[1], zeilen: [] }; szenen.push(s); }
    else if (z[0] === '@') { const [b, ...a] = z.slice(1).split(/\s+/); rein({ art: 'regie', b, a, rest: z.slice(1 + b.length).trim() }); }
    else if (z[0] === '>' || z[0] === '?') {
      const [t, f = ''] = z.slice(1).split('|').map(x => x.trim()), o = {}; f.split(/\s+/).filter(Boolean).forEach(x => { const [k, v] = x.split('='); o[k] = v ?? true; });
      if (z[0] === '>') rein({ art: 'tippen', text: t, o }); else { opt = { text: t, frech: o.frech, danach: [], id: nr }; if (!wahl) { wahl = { art: 'wahl', liste: [] }; s.zeilen.push(wahl); } wahl.liste.push(opt); }
    } else if ((m = z.match(/^([A-ZÄÖÜ]+)(?:\s*\((\w+)\))?:\s*(.+)$/))) rein({ art: 'sag', wer: m[1], laune: m[2], text: m[3] });
    else console.warn('Folge, Zeile ' + (nr + 1) + ' nicht verstanden: ' + z);
  });
  return szenen;
}
export const anzahlAntworten = sz => sz.flatMap(s => s.zeilen).filter(z => z.art === 'wahl').reduce((n, z) => n + z.liste.length, 0);

const H = () => B.fig.HELD, fuell = t => t.replaceAll('{NAME}', name());
let schluss = false; export const lauf = { nr: 0 };
const NOTEN = r => { const f = r.fehler, p = r.pausen; if (!f && !p) return ['Eiskalt gelogen', 'Oscarreif', 'Glaubwürdig'][Math.random() * 3 | 0]; if (f + p <= 2) return ['Fast wahr', 'Geht durch', 'Klingt amtlich'][Math.random() * 3 | 0]; return ['Schwitzig, aber gut', 'Knapp', 'Naja. Aber charmant'][Math.random() * 3 | 0]; };

const GRUND = { HELD: .3, 'BRÖMMEL': .7, SCHACHT: .5, KOWALKE: .5, AUDIOGUIDE: -.3, STATUE: .4 }; // depth on stage
const regie = {
  ort: a => B.setzOrt(a[0]),
  auf: a => { const z = a.find(x => x.startsWith('z=')), f = B.auf(a[0], +a[1], { sofort: a[2] === 'sofort', z: z ? +z.slice(2) : GRUND[a[0]] }); if (a[0] === 'BRÖMMEL') { const l = B.ortIst() === 'saal' && !a.includes('ohnelampe'); f.lampe.visible = l; f.setz(l ? { armR: 1.15, foreR: .42 } : { armR: .3, foreR: .3 }); } if (a[2] !== 'sofort') fx.wusch(1); return f; },
  ab: a => { B.ab(a[0]); fx.wusch(0); },
  schuss: a => { B.schuss(a[0], a[1] === 'sofort'); R.setzBlase(); },
  licht: a => B.licht(+a[0], +a[1], +(a[2] ?? .3), +(a[3] ?? 1)),
  musik: a => { fluss.ziel = .2; spiele(a[0] === 'aus' ? null : a[0], a[0] === 'aus'); },
  ton: a => fx[a[0]]?.(), warte: a => R.warte(+a[0]), vorhang: a => R.vorhang(a[0] === 'auf'), stille: () => R.stille(),
  konfetti: () => B.konfetti(), telefon: a => { const f = B.fig.SCHACHT; f.hoerer.visible = a[0] === 'an'; f.setz(a[0] === 'an' ? { armR: 1.9, foreR: 1.15 } : { armR: .3, foreR: -.6 }); if (a[0] !== 'an') fx.stempel(); },
  held: a => H().setz(a[0] === 'schreck' ? { ...LAUNE.schreck, lookX: 0, armR: 1.9, foreR: .8, armL: -1.9, foreL: -.8 } : { ...LAUNE.neutral, armR: H().haelt ? .9 : .12, foreR: H().haelt ? 1.35 : -.12, armL: -.12, foreL: .12 }),
  nase: a => { const an = a[0] === 'an'; H().nase.visible = an; H().haelt = an; H().setz(an ? { armR: .9, foreR: 1.35 } : { armR: .12, foreR: -.12 }); if (an) fx.klatsch(); },
  kostuem: a => regieKostuem(a[0]),
  muetze: () => { const f = H(); f.kranz.visible = f.sockel.visible = f.schild.visible = false; f.muetze.visible = true; f.impuls({ sq: -.12, nod: -.1 }); fx.klatsch(); },
  schluessel: () => fx.klingel(),
  async suchlicht() { // the torch looks for the player
    for (const [x, y, w] of [[-4.3, 2.8, .13], [4.6, 2.4, .13], [.1, 3.6, .12], [2.15, 2.6, .14]]) { B.licht(x, y, w, .4); await R.warte(.62); } H().setz({ ...LAUNE.schreck, lookX: -1 }); B.licht(2.15, 2.1, .22, .55); await R.warte(.35);
  },
  async name() {
    const f = H(); schildText(f, ' '); f.schild.visible = true; B.schuss('hand'); R.setzBlase(); const n = (await eingabe(11, v => schildText(f, v.toUpperCase() || ' '))).toUpperCase(); waehleProfil(n); schildText(f, n); fx.stempel(); B.schuss('zwei');
    await R.sag('BRÖMMEL', 'froh', `${n}. Ein guter Name für eine Statue.`, { weiter: true });
  },
  async titel() { R.stille(); await R.vorhang(false); await R.titelBild(name(), 'Folge 1', 'Ich bin nicht hier'); },
  async zwischentitel(a, rest) { const [k, g] = rest.split('|'); await R.zwischentitel(k, g); },
  async klebt() { const f = H(); B.licht(2.1, 2, .1, .02); B.st.spotAus = true; await R.warte(.7); f.nase.visible = false; f.haelt = false; f.setz({ armR: .12, foreR: -.12 }); fx.splat(); B.beben(1); await R.warte(.9); const d = B.st.ort().dino; d.nase.visible = true; d.auge.visible = true; B.schuss('dino', true); B.licht(.1, 3.5, .2, .5); B.st.spotAus = false; fx.tusch(); await R.warte(1.6); d.auge.visible = false; await R.warte(.16); d.auge.visible = true; fx.klingel(); await R.warte(1.1); B.licht(.6, 2.2, .3, .5); B.schuss('zwei'); },
  async hatschi() { const f = B.fig.STATUE; f.setz({ tilt: .2, lean: .1, lid: 0 }); fx.hatschi(); for (const m of ['a', 'zu', 'a']) { f.sagMund(m); await R.warte(.25); } f.sagMund('a'); f.sofort({ tilt: -.3, lean: -.14, lid: 1 }); B.beben(2.4); B.konfetti(24); await R.warte(.25); f.sagMund('zu'); await R.warte(.7); },
  async schwarz() { schluss = true; spiele(null, true); fx.rums(); R.stille(true); await R.vorhang(false, true); await R.warte(1.1); }
};
async function ablenkung() { // suspicion is full: throw a duck
  const f = H(); fx.rums(); B.beben(1.5); const o = Object.keys(B.fig).filter(k => k !== 'HELD' && k !== 'AUDIOGUIDE' && B.fig[k].g.visible), wer = o[0]; if (wer) { await R.sag(wer, 'streng', wer === 'KOWALKE' ? 'Moment mal! Du schwitzt ja!' : 'Moment mal! Sie schwitzen ja!'); }
  B.st.sus = .75; await tippe(['Da! Eine Ente!', 'Schauen Sie mal da!', 'Oh! Eine Ente mit Schal!'][Math.random() * 3 | 0], { verdacht: 0, milde: true, fuss: 'Schnell ablenken!' }); R.stille(); B.flugente(); fx.quak(); for (const k of o) B.laune(k, 'stutzt', { lookX: -1, lookY: .8, tilt: .12 }); f.setz({ lookX: -.8, lookY: .7 }); await R.warte(1); for (const k of o) B.fig[k].setz({ lookX: 1, tilt: -.12 }); await R.warte(1); fx.quak(); if (wer) await R.sag(wer, 'glaubt', 'Schon wieder die. Wo waren wir?', { weiter: true }); for (const k of o) B.fig[k].setz({ lookX: 1, lookY: 0, tilt: 0 }); B.st.sus = 0;
}
async function spieleZeile(z, o, vor) {
  const text = fuell(z.text), prolog = o.milde; let r = null, ab = vor ? 1 : 0, s = vor?.streifen, iv = [];
  for (; ;) {
    r = await tippe(text, { luecken: +(o.luecken ?? 0), milde: o.milde, verdacht: prolog || o.gross || o.ohne ? 0 : 1, abbruch: +o.abbruch || 0, ab, streifen: s, t0: vor?.t0, fuss: '', beiBuchstabe: p => { if (o.verkleidung) H().verkleide(p * 1.04); if (o.gross) { fluss.min = .3 + p * .7; if (p > .12 && !regie.an) { regie.an = 1; spiele('schleich', true); } } } });
    iv = iv.concat(r.iv); if (r.grund !== 'verdacht') break; s = null; $('#tippen').replaceChildren(); await ablenkung(); ab = text.lastIndexOf(' ', r.i - 1) + 1; vor = { t0: performance.now() };
    if (ab >= text.length) break; // continue the same line where it stopped
    s = null; if (ab) { const rest = text.slice(ab); z = { ...z, text: rest }; const x = await tippe(rest, { verdacht: 0, luecken: +(o.luecken ?? 0) }); iv = iv.concat(x.iv); r.fehler += x.fehler; break; }
  }
  fluss.min = .25; regie.an = 0; if (r.grund === 'abbruch') return; R.stille(true); H().rutschZ = 0; H().angst = 0; B.st.sus = 0;
  if (!prolog && !o.ohne) urteil(NOTEN(r), 62, 57); if (!o.ohne) await R.vortrag(text, iv, { gut: r.pausen < 2, laenge: o.gross ? 4200 : 1300 }); return r;
}
const $ = s => document.querySelector(s);
async function zeile(z, naechste) {
  if (z.art === 'regie') { const f = regie[z.b]; if (!f) return console.warn('Unbekannter Regiebefehl', z.b); await f(z.a, z.rest); }
  else if (z.art === 'sag') await R.sag(z.wer, z.laune, fuell(z.text), { weiter: !naechste || !['tippen', 'wahl'].includes(naechste.art) && !(naechste.art === 'regie' && ['schuss', 'name', 'licht'].includes(naechste.b) && z.dannAntwort) });
  else if (z.art === 'tippen') await spieleZeile(z, z.o);
  else if (z.art === 'wahl') { const w = await waehle(z.liste.map(l => ({ text: fuell(l.text), frech: l.frech }))); const l = z.liste[w.k], p = profil(); if (!p.wahl.includes(l.id)) p.wahl.push(l.id); await spieleZeile(l, {}, w); for (let i = 0; i < l.danach.length; i++) await zeile(l.danach[i], l.danach[i + 1]); }
}
export async function spieleFolge(szenen, abSzene) {
  schluss = false; B.st.spotAus = false; B.st.sus = 0; const von = Math.max(0, szenen.findIndex(s => s.id === abSzene));
  for (let i = von; i < szenen.length; i++) { const s = szenen[i]; if (i) { profil().szene = s.id; sichern(); } hinweis('');
    s.zeilen.forEach((z, j) => { if (z.art === 'sag') { let k = j + 1; while (s.zeilen[k]?.art === 'regie' && ['schuss', 'licht', 'name'].includes(s.zeilen[k].b)) k++; z.dannAntwort = ['tippen', 'wahl'].includes(s.zeilen[k]?.art) || s.zeilen[j + 1]?.b === 'name'; } });
    for (let j = 0; j < s.zeilen.length; j++) await zeile(s.zeilen[j], s.zeilen[j + 1]); }
  const p = profil(); p.fertig++; p.szene = null; sichern();
}
