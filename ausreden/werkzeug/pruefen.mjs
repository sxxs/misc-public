// Checks the script of every episode, the menus, versions and pictures without a browser: node werkzeug/pruefen.mjs
import fs from 'fs';
import { lies, alleSaetze, kennung, merken, wahlWorte } from '../js/skript.js';
import { FOLGEN } from '../js/folgen.js';
import { STELLEN, ausschnitt } from '../js/stellen.js';
import { TAETER, REIHE, WER, WO2, REPARATUR, AUSSAGE } from '../js/faelle.js';
import { TITEL, ADRESSE } from '../js/titel.js';
import { DING, WO, WEIL, WO3, WEIL3, WO4, WEIL4, WEIL5, FRECH, THEMEN, extraSaetze } from '../js/texte.js';
export const OPTIONEN = new Set(['luecken', 'milde', 'ohne', 'gross', 'verkleidung', 'enthuellung', 'merke', 'frech']);
const pfad = p => new URL('../' + p, import.meta.url), text = p => fs.readFileSync(pfad(p), 'utf8');
/* Walks through an episode like folge.js does; waehler(liste, nr) returns the index of the answer. Returns every line the player has to type, in full. */
export function weg(szenen, waehler, akte = [], ab = null) { // akte: remembered from the episode before. ab: { szene, merk } as from the scene menu. ablauf: all lines and commands in the order they happen
  const M = [...ab?.merk ?? []], gruppen = wahlWorte(szenen), tippt = [], besucht = [], ablauf = []; let nr = 0; const hat = w => M.includes(w) || akte.includes(w), gilt = z => !z.wenn || (z.wenn[0] === '!' ? !hat(z.wenn.slice(1)) : hat(z.wenn));
  for (let i = ab ? szenen.findIndex(s => s.id === ab.szene) : 0; i < szenen.length; i++) {
    if (besucht.length > 50) throw Error('Endlosschleife: ' + besucht.slice(0, 8)); besucht.push(szenen[i].id); ablauf.push({ art: 'szene', id: szenen[i].id });
    for (const z of szenen[i].zeilen) {
      if (!gilt(z)) continue; if (z.art === 'regie' && z.b === 'merke') merken(M, z.a[0], gruppen.filter(g => g.includes(z.a[0]))); if (z.art === 'regie' && z.b === 'geh') { i = szenen.findIndex(s => s.id === z.a[0]) - 1; break; }
      const l = z.art === 'wahl' ? z.liste[waehler(z.liste, nr++)] : z; if (l !== z) merken(M, l.o.merke, [z.liste.map(x => x.o.merke).filter(Boolean)]); else if (l.o?.merke) merken(M, l.o.merke, []); ablauf.push(l === z ? z : { art: 'tippen', text: l.text, o: l.o }, ...(l.danach ?? [])); if (l.o) tippt.push(l.text); for (const d of l.danach ?? []) if (d.art === 'tippen') tippt.push(d.text);
    }
  } return { tippt, besucht, ablauf, merk: M };
}
/* Continuity. Whoever says the first must have heard, on every route, the second before it */
const VORHER = [[/^Mein Beileid/, /sein Enkel/], [/^Regal sieben. Sehr/, /abgegeben: eine Direktorin/], [/wirklich ein Nudelsieb/, /^Eigentlich ist das ein Nudelsieb/], [/^Das ist ein Helm für sehr kleine Könige!/, /^Das ist ein Helm für sehr kleine Könige\.$/], [/^Ich dachte, da steht/, /^Das ist eine sehr schüchterne Statue/], [/^Nein. Nichts/, /Das Nichts ist weg/], [/^Schon wieder einer zu viel/, /^Fünfundzwanzig/], [/wieder eine Zwei/, /eine Zwei in Mathe/], [/^Ach, die ist das/, /abgegeben: eine Direktorin/], [/nicht noch ein Mantel/, /^Hier hängen nur Mäntel|^Nein. Hier hängen/], [/^Zieh den Mantel aus/, /ein freier Mantel|so rumhängen|sogar wenden/], [/ist nett. Das habe ich gespeichert/, /^Das speichere ich/], [/so viele Schulden/, /^Der Kaiser hatte keine Kinder/], [/^Schon wieder so eine schlechte/, /noch nie gehört/], [/^Satz drei! Du hast/, /^Und Satz drei/], [/Enkel vom Kaiser/, /sein Enkel/], [/nur zugelaufen. Ich/, /mir nur zugelaufen/], [/^Man muss nur laut genug lügen/, /^Man muss nur laut genug lügen/],
  // episode 4
  [/^Deine Mutter darf mich nicht treffen/, /^Meine Mutter darf Herrn Zahl nicht treffen/], [/^Löschen\? Wo brennt/, /^Bitte alles sofort löschen/], [/^Zwanzig Eltern antworten/, /Wo brennt es denn/], [/^Der steht schon vor der Tür/, /Alle mit Anhang/], [/^„?Kommt! Nicht alle/, /^Kommt nicht! Alle sind krank/], [/automatische Antwort/, /Das kommt automatisch/], [/^Ich bin zurzeit nicht da!/, /Herrn Zahl: Ich bin zurzeit nicht da/], [/nie alles in Ordnung/, /^Betreff: Alles in Ordnung/],
  [/^Hier steht: Kein Feuer/, /^Betreff: Kein Feuer/], [/^Die Nachricht hatten wir schon/, /Betreff: Wir bringen Eimer/], [/Endlich treffe ich Sie/, /Womit wirft sie denn/], [/^Ihr Kind ist wunderbar/, /heute so schön ruhig/], [/meinen Pudding gegessen/, /mein Pudding ist weg/], [/^Seit deiner Nachricht an alle/, /^Meine Mutter darf Herrn Zahl/], [/langsam bin ich auch alle/, /^Nein. Die sind alle/], [/Der gehört zu mir. Ich bin doch Eltern/, /^Da gehe ich hin. Ich bin doch Eltern/],
  [/Ausrufezeichen hängt wieder schief/, /Ausrufezeichen hing schief/], [/^„?Bleibt nicht! Nach Hause/, /Bleibt! Nicht nach Hause gehen/], [/Wer hat mich nass gemacht/, /trotzdem nass gemacht/], [/Wirklich an alle/, /^Gesendet. An alle/], [/Betreff: Doch/, /^Ich bin zurzeit nicht da\.$/],
  // episode 5
  [/^Wie lange ist gleich/, /^Ich bin gleich da/], [/^Seit wann\?$/, /Klammer auf\. Ausgestorben/], [/^Hier war eine Gans/, /In Gänsefüßchen/], [/^Ausgestorben\? Nein/, /Nein! Nein! Auf keinen Fall!\) ausgestorben/], [/^Höchstens noch drei Würstchen\.$/, /höchstens noch 3 Würstchen/], [/^Aber natürlich. Schreiben Sie alles/, /Ist der Dino ausgestorben/], [/Der ist noch warm|aber noch warm\.$/, /Finger weg vom Grill/], [/^Was heißt hier nur/, /er klemmt nur in der Tür/], [/^Das nennen Sie ein bisschen weg/, /nur ein bisschen weg/],
  [/das kommt nicht in den Test/, /Das kommt auch in den Test/], [/^Dann stimmt das Schild nicht/, /^Steht doch auf dem Schild/], [/schriftlich das Gegenteil/, /^Ausgestorben\? Nein/], [/Der Täter streitet alles ab/, /Das war ich nicht/], [/^Gleich war vor acht Stunden/, /^Ich bin gleich da/], [/wirklich ein Druckfehler/, /Das ist ein Druckfehler/], [/^Nur kurz weg\? Dann/, /^Steht doch auf dem Schild/], [/^Er war es nicht\?/, /Das war ich nicht/], [/^Aber so war es geschrieben/, /^ausgestorben\/lebendig/], [/^Der frisst doch nichts mehr/, /^Er frisst nichts mehr/], [/^Es hat schon Gänsefüßchen|^Zu spät\. Es hat schon/, /In Gänsefüßchen/], [/^Sehen Sie\? Zwei Sachen/, /zwei Sachen gleichzeitig\.$/], [/^Neun Millionen Jahre/, /bis 9/], [/^Und wofür lese ich dann/, /^Doch\.$/], [/^Eben\. Enten/, /^Das ist eine Ente/], [/^Mehr ging nicht in die Klammer/, /was kommt jetzt in die Klammer/]];
const EINMAL = [/So eine schlechte Ausrede habe ich ja noch nie/, /^Fünfundzwanzig/];
/* What the hero wears and holds. A scene must begin the way the one before ended, unless the script gives a reason (`umgezogen`) */
export function anschluss(ablauf, sag) {
  let an = 'aus', nase = false, bart = '', davor = '', neu = false, szene = '', erste = true, gehoert = [];
  for (const z of ablauf) {
    if (z.art === 'szene') { szene = z.id; davor = bart; neu = true; continue; }
    if (z.art === 'regie') {
      if (z.b === 'kostuem') { bart = ''; if (z.a[1] === 'umgezogen') neu = false; } else if (z.b === 'besenbart') bart = z.a[0] === 'an' ? 'Besenbart' : 'Besen'; else if (z.b === 'besen') bart = z.a[0] === 'an' ? 'Besen' : '';
      if (z.b === 'kostuem') { const k = z.a[0]; if (k !== an && !erste && z.a[1] !== 'umgezogen') sag(`Anschluss: Szene ${szene} zeigt „${k}“, vorher trug der Held „${an}“`); an = k; erste = false; if (k === 'aus') nase = false; }
      else if (z.b === 'muetze') an = an === 'mantel' ? 'mantelwache' : 'wache'; else if (z.b === 'klebt') nase = false;
      else if (z.b === 'nase') { const n = z.a[0] === 'an'; if (n !== nase && szene !== 'nase') sag(`Anschluss: Szene ${szene}: Nase ${n ? 'plötzlich in der Hand' : 'plötzlich weg'}`); nase = n; }
    } else if (z.text) {
      if (neu && bart !== davor) sag(`Anschluss: Szene ${szene}: Held mit „${bart || 'nichts'}“, vorher mit „${davor || 'nichts'}“`); neu = false;
      for (const [a, b] of VORHER) if (z.art === 'sag' && a.test(z.text) && !gehoert.some(t => b.test(t))) sag(`Anschluss: „${z.text}“ in ${szene}, aber „${b.source}“ kam auf diesem Weg nicht vor`);
      for (const e of EINMAL) if (z.art === 'sag' && e.test(z.text) && gehoert.some(t => e.test(t))) sag(`Anschluss: „${z.text}“ kommt zweimal vor`);
      gehoert.push(z.text); if (z.o?.verkleidung) an = 'statue'; if (z.o?.enthuellung) an = 'aus';
    }
  }
}
/* Spoken or written (KONZEPT.md). `ohne`: the hero does not say the line aloud. Written signs may only stand where he writes, on a surface or a screen that fills the picture, and what he says aloud never lies there */
const FLAECHE = new Set(['schildchen', 'formular', 'guide', 'bildschirm']);
export function geschrieben(ablauf, sag) {
  let da = ''; for (const z of ablauf) if (z.art === 'szene') da = ''; else if (z.b === 'schuss') da = FLAECHE.has(z.a[0]) ? z.a[0] : ''; else if (z.art === 'tippen') { if (z.o?.ohne && /[\/@("]/.test(z.text) && !da) sag(`„${z.text}“ wird geschrieben, aber keine Schreibfläche ist im Bild`); if (!z.o?.ohne && da) sag(`„${z.text}“ wird gesprochen, aber im Bild ist noch @schuss ${da}`); }
}
/* one typed line, or one spoken by somebody else (wer): which signs it may contain */
export function zeichenfehler(t, { ohne = false, wer = '' } = {}) {
  if (wer) { const x = t.match(/[\/@"–—]/); return x ? `„${x[0]}“ kann man nicht sprechen (Zitate stehen dort in „ “)` : ''; }
  const x = t.match(/[^A-Za-zÄÖÜäöüß0-9 @.,;:!?'"()\/\-]/); if (x) return `„${x[0]}“ lässt sich nicht einfach tippen` + ('„“”–—'.includes(x[0]) ? ' (gerade Anführungszeichen, einfacher Strich)' : ''); if (!ohne && /[\/@]/.test(t)) return `„${t.match(/[\/@]/)[0]}“ gibt es nur in geschriebenen Zeilen (ohne)`;
  if ((t.match(/"/g) ?? []).length % 2) return 'ein Anführungszeichen fehlt'; let k = 0; for (const c of t) { k += c === '(' ? 1 : c === ')' ? -1 : 0; if (k < 0 || k > 1) break; } if (k) return 'eine Klammer fehlt'; if (/\( | \)/.test(t)) return 'Leerzeichen an der Klammer'; return !ohne && /(^|[^ ])-( |$)|(^| )-[^ ]/.test(t) ? 'ein Gedankenstrich braucht auf beiden Seiten ein Leerzeichen' : '';
}
/* Who is on stage. Whoever speaks, types or is moved needs an entrance (@auf) since the last @ort and must not have left */
const BRAUCHT = { telefon: ['SCHACHT'], zeig: ['BRÖMMEL'], bart: ['HELD', 'BRÖMMEL'], kopf: ['STATUE'], schueler: ['STATUE'], hatschi: ['STATUE'], zaehlen: ['ZAHL'], anruf: ['HELD'], balken: ['HELD'], nummer: ['HELD'], muetze: ['HELD'], sieb: ['ZAHL'], handy: ['MUTTER'], platsch: ['MUTTER', 'BRÖMMEL', 'HELD'], stuhl: ['STATUE'], schatten: ['HELD'], tippt: ['DINO'], blickt: ['DINO'], hoerer: ['SCHACHT'], klemmt: ['DINO'], omas: ['DINO'], schieben: ['DINO'], kissen: ['MUTTER'], rueckwaerts: ['DINO'], wackelt: ['DINO'], starr: ['DINO'], absteigen: ['DINO'], landung: ['DINO'], aufsteigen: ['DINO'], koffer: ['DINO'], setzen: ['KLASSE', 'ZAHL'] };
/* commands and shots that need the things of one place, or somebody to hold them */
const NUR = { computer: 'buero', kammer: 'flur', grill: 'halle', rauch: 'halle', dino: 'halle', schatten: 'halle', platsch: 'halle', klemmt: 'eingang', omas: 'eingang', schieben: 'eingang', rueckwaerts: 'eingang', haengt: 'halle', wackelt: 'halle', absteigen: 'halle', landung: 'halle', aufsteigen: 'halle', koffer: 'halle' }, NURSCHUSS = { bildschirm: 'buero', kammer: 'flur', kammertuer: 'flur', grill: 'halle', dinoleer: 'halle', stein: 'depot', draussen: 'eingang', tuerweit: 'eingang', abreise: 'halle', mutter: 'halle' };
export function besetzung(ablauf, sag) {
  let da = new Set(), szene = '', ort = '', pc = false, blatt = false, schild = false; const fehlt = (wer, was) => { if (!da.has(wer)) sag(`Szene ${szene}: ${wer} ist nicht auf der Bühne: ${was}`); };
  for (const z of ablauf) {
    const muss = z.art === 'regie' && (NUR[z.b] ?? (z.b === 'schuss' && NURSCHUSS[z.a[0]])); if (muss && muss !== ort) sag(`Szene ${szene}: @${z.b} ${z.a} geht nur in ${muss}`);
    if (z.b === 'computer') pc = true; if (z.b === 'schildchen') schild = true; if (z.b === 'formular') blatt = true; if (z.b === 'schuss' && (z.a[0] === 'formular' && !blatt || z.a[0] === 'schildchen' && !schild)) sag(`Szene ${szene}: @schuss ${z.a[0]} ohne Blatt oder Schild`); if (z.b === 'stein' && z.a[0] === 'samt') fehlt('BRÖMMEL', '@stein samt'); if (z.b === 'zeigt') fehlt(z.a[0] === 'oben' ? 'KOWALKE' : 'DINO', '@zeigt ' + z.a); if (z.b === 'senden' && !pc || z.b === 'schuss' && z.a[0] === 'guide') fehlt('AUDIOGUIDE', `@${z.b} ${z.a}`);
    if (z.art === 'szene') szene = z.id; else if (z.art === 'sag') fehlt(z.wer, `„${z.text}“`); else if (z.art === 'tippen') fehlt('HELD', `„${z.text}“`);
    else if (z.b === 'ort') { da = new Set(); ort = z.a[0]; pc = blatt = schild = false; } else if (z.b === 'auf') da.add(z.a[0]); else if (z.b === 'ab') { fehlt(z.a[0], '@ab'); da.delete(z.a[0]); } else if (['rueck', 'eimer', 'nass', 'blicke'].includes(z.b)) fehlt(z.a[0], '@' + z.b);
    else if (z.b === 'kammer') { if (z.a[0] === 'rein') { fehlt('ZAHL', '@kammer rein'); da.delete('ZAHL'); } } else if (z.b === 'eltern') { if (!['eimer', 'hund'].includes(z.a[0])) fehlt('ELTERN', '@eltern ' + z.a[0]); } else for (const w of BRAUCHT[z.b] ?? []) fehlt(w, '@' + z.b);
  }
}
/* Everything around the play: letters of the boards, import maps, one version, pictures, storage, hosts */
const doppelt = L => { const a = L.map(x => x[0].toUpperCase()); return new Set(a).size < a.length; };
export function huelle(sag) {
  const js = fs.readdirSync(pfad('js')).filter(x => x.endsWith('.js')), code = Object.fromEntries(js.map(d => [d, text('js/' + d)])), seiten = Object.fromEntries(['index.html', 'erwachsene.html', 'impressum.html', 'datenschutz.html'].map(d => [d, text(d)]));
  const heim = [['Weiter', 'Von vorn'], ['Weiter', 'Spielplan', 'Verhör', 'Ausstellung'], ['Verhör', 'Spielplan', 'Ausstellung']].map(L => [...L, 'Namen wechseln']); for (const w of new Set(heim.flat())) if (!code['heim.js'].includes(`'${w}'`)) sag('pruefen.mjs', `„${w}“ steht nicht mehr in heim.js`);
  for (const L of [...heim, [...FOLGEN.map(f => f.wort), 'Zurück'], ...FOLGEN.map((f, i) => [...(FOLGEN[i + 1] ? ['Folge ' + FOLGEN[i + 1].nr] : []), 'Verhör', 'Nochmal', 'Hauptmenü']), ...FOLGEN.map(f => [...Object.values(f.kurz), 'Hier weiter', 'Von vorn', 'Zurück'])]) if (doppelt(L)) sag('Menü', `gleiche Anfangsbuchstaben: ${L.join(', ')}`);
  for (const d of js) for (const m of code[d].matchAll(/(?:menue|wahl)\(\[((?:'[^']+'(?:, )?)+)\]/g)) { const L = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]); if (doppelt(L)) sag(d, `gleiche Anfangsbuchstaben im Menü: ${L.join(', ')}`); }
  for (const f of FOLGEN) for (const w of Object.values(f.kurz)) if ('HVZ'.includes(w[0])) sag('folgen.js', `„${w}“: H, V und Z gehören auf der Seite der Folge zu Hier weiter, Von vorn und Zurück`);
  // a module that is missing in the import map would be loaded twice after an update, or old
  for (const [d, start] of [['index.html', js], ['erwachsene.html', [...seiten['erwachsene.html'].matchAll(/from '\.\/js\/(\w+\.js)'/g)].map(m => m[1])]]) { const M = JSON.parse(seiten[d].match(/<script type="importmap">([^]*?)<\/script>/)[1]).imports, da = new Set(start); for (const x of da) for (const m of code[x].matchAll(/from '\.\/(\w+\.js)'/g)) da.add(m[1]); for (const x of da) if (x !== 'main.js' && x !== 'umzug.js' && !M[`./js/${x}`]) sag(d, `${x} fehlt in der Importliste`); for (const k in M) if (!fs.existsSync(pfad(M[k].split('?')[0]))) sag(d, `Importliste nennt ${k}, das es nicht gibt`); }
  const V = code['main.js'].match(/VERSION = '([^']+)'/)[1], alt = {}; const zeig = (wo, v) => { if (v !== V) (alt[wo] ??= new Set()).add(v); }; // MEDIEN in ton.js is no version of the game
  for (const d in seiten) { for (const m of seiten[d].matchAll(/\?v=(\d+\.\d+\.\d+)/g)) zeig(d, m[1]); for (const m of seiten[d].matchAll(/Version (\d+\.\d+\.\d+)/g)) zeig(d, m[1]); }
  zeig('../index.html', text('../index.html').match(/href="https:\/\/tippdichraus\.de\/">\s*<span class="version">v([\d.]+)/)?.[1]); zeig('../README.md', text('../README.md').match(/tippdichraus\.de\/\)\*\* \| v([\d.]+)/)?.[1]); for (const m of text('../CLAUDE.md').matchAll(/typing game[^(\n]*\(v([\d.]+)\)/g)) zeig('../CLAUDE.md', m[1]);
  for (const d in alt) sag(d, `Version ${[...alt[d]].join(', ')}, in main.js steht ${V}`);
  const mass = b => { for (let i = 2; i < b.length;) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`; i += 2 + n; } }, vorschau = seiten['index.html'].match(/og:image" content="([^"]+)"/)[1];
  for (const [d, soll, kb] of [...FOLGEN.map(f => [`bilder/folge-${f.nr}.jpg`, '800x500', 90]), ['bilder/verhoer.jpg', '800x500', 90], [vorschau.replace(ADRESSE, ''), '1200x630', 300]]) { if (!fs.existsSync(pfad(d))) { sag(d, 'fehlt'); continue; } const b = fs.readFileSync(pfad(d)); if (mass(b) !== soll) sag(d, `ist ${mass(b)} statt ${soll}`); if (b.length > kb * 1024) sag(d, `${b.length >> 10} kB, höchstens ${kb}`); }
  if (!vorschau.startsWith(ADRESSE)) sag('index.html', 'og:image braucht die ganze Adresse'); for (const d of ['index.html', 'erwachsene.html']) { if (!seiten[d].includes(vorschau)) sag(d, 'anderes Vorschaubild'); if (!seiten[d].match(/<title>(.*)<\/title>/)[1].includes(TITEL)) sag(d, `<title> ohne „${TITEL}“`); }
  if (!seiten['erwachsene.html'].includes(`Zum Spielen: ${ADRESSE}<`)) sag('erwachsene.html', 'die gedruckte Adresse ist nicht die aus titel.js');
  if (JSON.parse(text('manifest.webmanifest')).name.indexOf(TITEL) < 0) sag('manifest.webmanifest', `ohne „${TITEL}“`);
  for (const d of js) { if (d !== 'umzug.js' && d !== 'speicher.js' && /localStorage\./.test(code[d])) sag(d, 'localStorage gehört allein speicher.js: lesen() und schreiben()'); if (d !== 'tippen.js' && /(?<!\w)addEventListener\('keydown'/.test(code[d]) && d !== 'teilen.js') sag(d, 'Tasten gehen nur über den Empfänger in tippen.js'); if (d !== 'umzug.js' && d !== 'titel.js' && /https?:\/\/(?!www\.w3\.org)/.test(code[d])) sag(d, 'fremde Adresse'); }
  for (const d in seiten) if (/<(?:script|img|iframe|source)[^>]+https?:|rel="(?:stylesheet|preload|icon)"[^>]+https?:/.test(seiten[d])) sag(d, 'lädt etwas von einem fremden Server'); for (const d in seiten) if (/Tippspiel/.test(seiten[d])) sag(d, '„Tippspiel“ heißt auf Deutsch etwas anderes');
  console.log(`Hülle: ${js.length} Module, Version ${V}`);
}
if (process.argv[1]?.endsWith('pruefen.mjs')) {
  const fehler = [], sag = (d, t) => fehler.push(d + ': ' + t), da = new Set(JSON.parse(text('stimmen/liste.json'))), folge = text('js/folge.js'), block = folge.slice(folge.indexOf('const regie = {'), folge.indexOf('async function ablenkung')), befehle = new Set(['geh', ...[...block.matchAll(/(?:^\s+|, )(?:async )?([a-zäöü]+)(?:: |\()/gm)].map(m => m[1])]);
  const buehne = text('js/buehne.js'), schuesse = new Set([...buehne.slice(buehne.indexOf('const SCHUSS'), buehne.indexOf('};', buehne.indexOf('const SCHUSS'))).matchAll(/(\w+): \[/g)].map(m => m[1])), ton = text('js/ton.js'), toene = new Set([...ton.slice(ton.indexOf('export const fx = {')).matchAll(/^  (\w+)\(.*\{/gm)].map(m => m[1])), figuren = new Set([...buehne.match(/const bau = \{(.*?)\}/)[1].matchAll(/([A-ZÄÖÜ]+)'?:/g)].map(m => m[1]));
  const frueher = new Set(), alleIds = new Set(); // answers of earlier episodes may only change what others say: the player's own lines must not depend on them
  for (const { datei: d, nr, kurz, wege, vorgabe } of FOLGEN) {
    const S = lies(text('folgen/' + d), w => sag(d, w)), ids = S.map(s => s.id), Z = S.flatMap(s => s.zeilen).flatMap(z => z.art === 'wahl' ? [z, ...z.liste.flatMap(l => l.danach)] : [z]), tipp = Z.flatMap(z => z.art === 'wahl' ? z.liste : z.art === 'tippen' ? [z] : []);
    if (new Set(ids).size < ids.length) sag(d, 'Szene doppelt'); const gemerkt = new Set(tipp.map(t => t.o.merke).filter(Boolean));
    for (const t of tipp) { for (const k in t.o) if (!OPTIONEN.has(k)) sag(d, `unbekannte Option „${k}“ bei „${t.text}“ (ein Satz darf nie vorzeitig enden)`); const x = zeichenfehler(t.text.replaceAll('{NAME}', ''), t.o); if (x) sag(d, `${x}: „${t.text}“`); }
    for (const s of alleSaetze(S)) { const x = zeichenfehler(s.text, s); if (x) sag(d, `${x}: ${s.wer}: ${s.text}`); } const neben = tipp.filter(t => !t.o.ohne && t.text.includes('(')); if (neben.length > 1) sag(d, `mehr als eine gesprochene Klammer: ${neben.map(t => t.text).join(' / ')}`);
    for (const z of Z) {
      if (z.art === 'wahl') { const a = z.liste.map(l => l.text[0].toLowerCase()); if (z.liste.length < 2) sag(d, `nur eine Antwort: „${z.liste[0].text}“`); if (new Set(a).size < a.length) sag(d, `gleicher Anfangsbuchstabe: ${z.liste.map(l => l.text).join(' / ')}`); }
      if (z.art === 'regie') { if (!befehle.has(z.b)) sag(d, `Zeile ${z.nr + 1}: unbekannter Befehl @${z.b}`); if (z.b === 'schuss' && !schuesse.has(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Einstellung ${z.a[0]} gibt es nicht`); if (z.b === 'ton' && !toene.has(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Ton ${z.a[0]} gibt es nicht`); if (['auf', 'ab', 'rueck'].includes(z.b) && !figuren.has(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Figur ${z.a[0]} gibt es nicht`); if (z.b === 'geh' && !ids.includes(z.a[0])) sag(d, `Zeile ${z.nr + 1}: Szene ${z.a[0]} gibt es nicht`); }
      const w = z.wenn?.replace('!', ''); if (w && !gemerkt.has(w) && !(frueher.has(w) && (z.art === 'sag' || ['kostuem', 'rucksack'].includes(z.b)))) sag(d, `Zeile ${z.nr + 1}: [${z.wenn}] wird nirgends gesetzt`);
    }
    for (const s of alleSaetze(S)) if (!da.has(kennung(s.wer, s.text)) || !fs.existsSync(pfad(`stimmen/${kennung(s.wer, s.text)}.mp3`))) sag(d, `keine Aufnahme: ${s.wer}: ${s.text}`);
    gemerkt.forEach(w => frueher.add(w)); for (const k of [...Object.keys(kurz), ...wege.map(w => w[0]).filter(w => !w.startsWith('ende-'))]) if (!ids.includes(k)) sag(d, `folgen.js nennt die Szene ${k}, die es nicht gibt`); for (const w of vorgabe) if (!gemerkt.has(w)) sag(d, `folgen.js gibt ${w} vor, das nie gesetzt wird`);
    for (const i of ids) { if (alleIds.has(i)) sag(d, `Szene ${i} gibt es schon in einer anderen Folge`); alleIds.add(i); }
    for (const s of STELLEN.filter(s => ids.includes(s[2]))) try { ausschnitt(S, s); } catch (e) { sag(d, e.message); }
    // entering by the scene menu: the presets must not answer one question twice, and every scene must play to the end with everybody in place
    const gruppen = wahlWorte(S), buehnenfehler = new Set(); for (const g of gruppen) if (g.filter(w => vorgabe.includes(w)).length > 1) sag(d, `folgen.js gibt zwei Antworten derselben Frage vor: ${g}`);
    for (const i of Object.keys(kurz).filter(i => ids.includes(i))) for (let k = 0; k < 200; k++) { const w = weg(S, l => Math.random() * l.length | 0, [], { szene: i, merk: [...vorgabe] }); besetzung(w.ablauf, t => buehnenfehler.add(t)); geschrieben(w.ablauf, t => buehnenfehler.add(t)); for (const g of gruppen) if (g.filter(x => w.merk.includes(x)).length > 1) buehnenfehler.add(`Einstieg bei ${i}: zwei Antworten derselben Frage gemerkt: ${g}`); if (w.besucht.at(-1) !== ids.at(-1)) buehnenfehler.add(`Einstieg bei ${i} endet in ${w.besucht.at(-1)}`); } buehnenfehler.forEach(t => sag(d, t));
    const erreicht = new Set(); let n = 0; for (let k = 0; k < 4000; k++) { const w = weg(S, l => Math.random() * l.length | 0); n = Math.max(n, w.tippt.length); w.besucht.forEach(b => erreicht.add(b)); if (w.besucht.at(-1) !== ids.at(-1)) { sag(d, 'ein Weg endet in ' + w.besucht.at(-1)); break; } } for (const i of ids) if (!erreicht.has(i)) sag(d, `Szene ${i} ist nie erreichbar`);
    console.log(`${d}: ${S.length} Szenen, ${tipp.length} Sätze zum Tippen, längster Weg ${n}`);
  }
  for (const s of extraSaetze()) if (!da.has(kennung(s.wer, s.text)) || !fs.existsSync(pfad(`stimmen/${kennung(s.wer, s.text)}.mp3`))) sag('Verhör', `keine Aufnahme: ${s.wer}: ${s.text}`);
  for (const t of TAETER) for (const [k, neu] of ['a1', 'a2', 'az'].flatMap(k => [[k], ...t.neu?.[k] ? [[k, t.neu[k]]] : []])) { const [a, b] = neu ? [t[k][0], neu] : t[k]; if (a[0] === b[0]) sag('Verhör', `gleicher Anfangsbuchstabe: ${a} / ${b}`); if (b.length <= a.length) sag('Verhör', `die freche Antwort ist nicht länger: ${b}`); }
  for (const t of TAETER) for (const k in t.neu) if (!['a1', 'a2', 'az'].includes(k)) sag('Verhör', `neu.${k} bei ${t.id} gibt es nicht`);
  for (const [a, b] of [...FRECH.wo, ...FRECH.wo4, ...FRECH.wo5].map(x => ['Ich war', x]).concat([...FRECH.weil, ...FRECH.weil4, ...FRECH.weil5].map(x => ['Das ist nur so', x]))) if (a[0] === b[0]) sag('Verhör', `gleicher Anfangsbuchstabe: ${a} / ${b}`);
  for (const w of REIHE) if (TAETER.filter(t => t.wer === w).length < 3) sag('Verhör', `zu wenige Schuldige bei ${w}`);
  for (const t of [...TAETER.flatMap(t => [t.n, ...t.a1, ...t.a2, ...t.az, ...Object.values(t.neu ?? {})]), ...DING.flat(), ...WO, ...WEIL, ...WO3, ...WEIL3, ...WO4, ...WEIL4, ...WEIL5, ...Object.values(FRECH).flat(), ...THEMEN.flatMap(t => t.a), ...WER, ...WO2, ...Object.values(REPARATUR), AUSSAGE]) { const x = zeichenfehler(t.replace(/\{.\}/g, 'x')); if (x) sag('Verhör', `${x}: „${t}“`); } // everything there is spoken
  for (const s of extraSaetze()) { const x = zeichenfehler(s.text.replaceAll('{NAME}', ''), s); if (x) sag('Verhör', `${x}: ${s.text}`); }
  // all episodes in a row, with every combination of remembered answers that chance finds in 6000 evenings
  const teile = FOLGEN.map(f => lies(text('folgen/' + f.datei), () => { })), gemeldet = new Set(), wege = new Set(); for (let k = 0; k < 6000; k++) { let akte = [], alles = []; for (const S of teile) { const w = weg(S, l => Math.random() * l.length | 0, akte); alles.push(...w.ablauf); akte = [...akte, ...w.merk]; wege.add(w.merk.join()); } anschluss(alles, t => gemeldet.add(t)); besetzung(alles, t => gemeldet.add(t)); } gemeldet.forEach(t => sag('Folgen', t)); console.log(`Anschlüsse: ${wege.size} verschiedene Wege geprüft`);
  for (const [a] of VORHER) if (!teile.flatMap(alleSaetze).some(z => a.test(z.text))) sag('pruefen.mjs', `Anschlussregel ohne Satz: ${a.source}`);
  huelle(sag);
  for (const s of STELLEN) if (!alleIds.has(s[2])) sag('stellen.js', `Szene ${s[2]} gibt es nicht`);
  console.log(fehler.length ? 'FEHLER\n' + fehler.join('\n') : 'alles in Ordnung'); process.exitCode = fehler.length ? 1 : 0;
}
