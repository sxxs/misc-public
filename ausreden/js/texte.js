// Sentence material of the interrogation and all lines outside the script.
import { fallSaetze } from './faelle.js';
export const WO = ['im Schrank', 'bei meiner Oma', 'auf dem Dach', 'unter dem Bett', 'in der Badewanne', 'in einem Karton', 'beim Zahnarzt', 'im Aquarium', 'auf einem Kamel', 'in einer sehr langen Schlange', 'nicht da'];
export const WEIL = ['mein Hamster das so will', 'ich sonst nicht schlafen kann', 'heute Dienstag ist', 'das in meiner Familie so ist', 'der Arzt das gesagt hat', 'ich eine Wette verloren habe', 'es im Internet stand', 'mir keiner gesagt hat, dass das nicht geht', 'der Mond so komisch schaut', 'ich ein Künstler bin'];
/* checks about a place, typed: wer answers "who else was there", mit "what did you bring back". Neither names the place. nah: groups that a sentence could fit both of, never used against each other */
export const ORT = {
  'im Schrank': { wer: 'Zwei Mäntel. Gesagt haben sie nichts.', mit: 'Bügel. Zwei Stück, sie hängen noch an mir.' },
  'bei meiner Oma': { wer: 'Eine Frau, die findet, dass ich zu dünn bin.', mit: 'Drei Stück Kuchen. Und eine Mütze, die ich nicht wollte.' },
  'auf dem Dach': { wer: 'Tauben. Wir haben uns nicht gegrüßt.', mit: 'Bloß einen Ziegel. Der war schon vorher lose.' },
  'unter dem Bett': { wer: 'Staub. Und eine Socke, die ich lange gesucht habe.', mit: 'Flusen. In jeder Tasche.' },
  'in der Badewanne': { wer: 'Nur Schaum. Darunter waren angeblich meine Füße.', mit: 'Schrumpelige Finger. Alle zehn.' },
  'in einem Karton': { wer: 'Keiner. Rundherum war nur Pappe.', mit: 'Klebeband. Es geht nicht mehr ab.' },
  'beim Zahnarzt': { wer: 'Ein Mann mit Bohrer. Geredet hat nur er.', mit: 'Zahnpasta zum Probieren. Und eine dicke Backe.' },
  'im Aquarium': { wer: 'Viele Fische. Geantwortet hat keiner.', mit: 'Nasse Socken. Und einen Fisch, der mitwollte.' },
  'auf einem Kamel': { wer: 'Jemand mit zwei Höckern. Er hat nur gekaut.', mit: 'Sand. Und einen Hintern, der immer noch schaukelt.' },
  'in einer sehr langen Schlange': { wer: 'Vor mir sehr viele. Hinter mir noch mehr.', mit: 'Gar nichts. Ich war noch nicht dran.' },
  'nicht da': { wer: 'Niemand. Ich ja auch nicht.', mit: 'Nichts. Ich bin ja gar nicht erst hingegangen.' },
  'in Regal 7': { wer: 'Links eine Vase, rechts ein Helm. Ich stand dazwischen.', mit: 'Mein Preisschild. Ich war im Angebot.' },
  'im Bus Nummer 14': { wer: 'Der Fahrer. Und 30 Leute ohne Sitzplatz.', mit: 'Vier Fahrkarten. Ich bin immer wieder eingestiegen.' },
  'auf einer Pyramide': { wer: 'Eine Mumie. Sie war nicht sehr gesprächig.', mit: 'Bloß einen Stein. Es sind ja noch 2 Millionen da.' },
  'beim Yoga mit 6 Ziegen': { wer: 'Lauter Tiere mit Bart. Alle standen auf einem Bein.', mit: 'Muskelkater. Und eine angeknabberte Matte.' },
  'in einem Taxi mit 3 Hexen': { wer: 'Drei Frauen mit spitzen Hüten. Der Fahrer hat nichts gefragt.', mit: 'Die Rechnung. Geteilt durch 4.' },
  'in Zimmer 204': { wer: 'Keine Seele. Nur in 203 hat jemand geklopft.', mit: 'Den Schlüssel. Den wollten sie eigentlich wiederhaben.' },
  'bei einem Boxkampf mit 2 Enten': { wer: 'Zwei mit Schnabel und Handschuhen. Ich war nur Schiedsrichter.', mit: 'Federn. Und ein blaues Auge.' },
  'als Sitzplatz in der U-Bahn': { wer: 'Ein Herr mit Zeitung. Er saß auf mir!', mit: 'Abdrücke. Sie sind von einem Herrn mit Zeitung.' },
  'beim Erste-Hilfe-Kurs für Dinos': { wer: 'Lauter große Echsen mit sehr kurzen Armen.', mit: 'Pflaster. Eins davon ist 3 Meter lang.' },
  'auf dem E-Bike von meiner Oma': { wer: 'Hinten saß nur ein Korb. Er war voller Kuchen.', mit: 'Ihren Helm mit Blümchen. Er passt leider!' },
  'beim Wer-zuerst-lacht-Turnier': { wer: 'Zehn Leute mit sehr ernsten Gesichtern.', mit: 'Den letzten Platz. Ich habe sofort gekichert!' },
  'beim Auf-der-Stelle-Rennen': { wer: 'Alle anderen. Weit gekommen ist keiner!', mit: 'Müde Beine. Dabei bin ich nirgends angekommen.' },
  'in der Ist-das-Kunst-Ausstellung': { wer: 'Leute, die lange einen Feuerlöscher angeschaut haben.', mit: 'Einen Eimer. Oder war das auch ein Bild?' },
  'im T-Shirt vom Kaiser': { wer: 'Sein Bauch. Viel Platz blieb mir nicht!', mit: 'Leider einen Suppenfleck. Er ist aber nicht von mir!' }
};
const NAH = [['im T-Shirt vom Kaiser', 'bei meiner Oma'], ['in Regal 7', 'in der Ist-das-Kunst-Ausstellung'], ['beim Wer-zuerst-lacht-Turnier', 'in der Ist-das-Kunst-Ausstellung'], ['in der Badewanne', 'im Aquarium'], ['in einer sehr langen Schlange', 'beim Zahnarzt', 'nicht da'], ['in einer sehr langen Schlange', 'im Bus Nummer 14'], ['in einer sehr langen Schlange', 'beim Auf-der-Stelle-Rennen', 'beim Wer-zuerst-lacht-Turnier'], ['bei meiner Oma', 'auf dem E-Bike von meiner Oma'], ['im Schrank', 'unter dem Bett', 'in einem Karton', 'in Regal 7', 'in Zimmer 204'], ['im Bus Nummer 14', 'als Sitzplatz in der U-Bahn', 'in einem Taxi mit 3 Hexen'], ['auf einem Kamel', 'auf einer Pyramide'], ['beim Yoga mit 6 Ziegen', 'bei einem Boxkampf mit 2 Enten', 'beim Auf-der-Stelle-Rennen'], ['bei einem Boxkampf mit 2 Enten', 'beim Wer-zuerst-lacht-Turnier']];
/* what can be held against somebody who claims to have been at `ort`: L are the places this player has met */
export const koeder = (ort, art, L) => L.filter(x => x !== ort && ORT[x][art][0] !== ORT[ort][art][0] && !NAH.some(g => g.includes(x) && g.includes(ort)));
// from episode 3 on, once digits and the rare letters x, y, q have been introduced
export const WO3 = ['in Regal 7', 'im Bus Nummer 14', 'auf einer Pyramide', 'beim Yoga mit 6 Ziegen', 'in einem Taxi mit 3 Hexen', 'in Zimmer 204', 'bei einem Boxkampf mit 2 Enten'];
export const WEIL3 = ['ich 12 Geschwister habe', 'meine Oma Xylophon spielt', 'das Quietschen sonst nicht aufhört', 'ich schon 9 Quarkbrote hatte', 'ein Yak mir das befohlen hat', 'um 8 Uhr mein Taxi kommt', 'ich seit 100 Jahren Hunger habe'];
// from the end of episode 4 on: ! ? : and the hyphen, only where German spelling really wants one. An ending ! or ? replaces the full stop (`punkt`)
export const WO4 = ['als Sitzplatz in der U-Bahn', 'beim Erste-Hilfe-Kurs für Dinos', 'auf dem E-Bike von meiner Oma', 'beim Wer-zuerst-lacht-Turnier', 'beim Auf-der-Stelle-Rennen', 'in der Ist-das-Kunst-Ausstellung', 'im T-Shirt vom Kaiser'];
export const WEIL4 = ['auf dem Schild stand: Bitte nicht lesen!', 'der Arzt gesagt hat: Nie wieder Montag!', 'mein Wecker gefragt hat: Muss das sein?', 'die Ente gerufen hat: Alle einsteigen!', 'mein E-Bike Heimweh hatte', 'im Kleingedruckten stand: Alles Quatsch!', 'meine Oma immer sagt: Wer fragt, muss abwaschen!'];
// from the end of episode 5 on: quotation marks. Spoken, so only where somebody is quoted, and only as the last thing in the sentence
export const WEIL5 = ['meine Oma gesagt hat: "Das merkt doch keiner."', 'mein Wecker gesagt hat: "Nur noch fünf Minuten."', 'auf der Torte stand: "Iss mich!"', 'der Dino geschrieben hat: "Ich war nur kurz weg."', 'mein Goldfisch gesagt hat: "Das habe ich vergessen."', 'das Echo gesagt hat: "Selber schuld!"', 'ein Stein gesagt hat: "Das war ich nicht."'];
/* bold answers to "where" and "why"; the second list comes with episode 4, the third with episode 5: a quotation, a dash where somebody changes his mind, very rarely an aside that everybody hears. Never a slash, nobody can say it. First letters: never I for a place, never D for a reason */
export const FRECH = { wo: ['Da war ich {o}. Und das ist nicht verboten.'], weil: ['Ich darf das, weil {w}.'], wo4: ['Da war ich {o}! Ist das etwa verboten?', 'Das ist geheim! Also gut: Ich war {o}.', 'Wo ich war? Ganz einfach: {o}!'], weil4: ['Immer diese Fragen! Ich darf das, weil {w}.', 'Ist das nicht klar? Das ist so, weil {w}.'],
  wo5: ['Mal überlegen - ach ja, da war ich {o}.', 'Zu Hause (also {o}).', 'Meine Oma sagt: "Das Kind war {o}." Und Oma lügt nie.', 'Nur kurz weg - nämlich {o}.'], weil5: ['Meine Oma sagt: "Das macht man heute so." Und zwar, weil {w}.', 'Eigentlich nur aus Versehen - und weil {w}.', 'Warum nicht? Ich mache das ja nur (aber immer), weil {w}.'] };
export const punkt = t => t.replace(/([!?]|[.!?]")[.!]/g, '$1');
export const THEMEN = [
  { f: ['Wer hat den Kuchen gegessen?', 'Wer hat dem Kaiser einen Bart gemalt?', 'Wer hat im Brunnen gebadet?', 'Wer hat das Mammut rasiert?', 'Wer hat den Alarm ausgelöst?', 'Wer hat hier gepupst?', 'Wer hat die Ritter umgeworfen?'], a: ['Das war ich nicht. Das war {n}.', 'Ich habe nichts gemacht. Es war {n}.', 'Ich nicht. Aber da war {n}.', 'Das kann ich nicht sagen. Vielleicht war es {n}.'] },
  { f: ['Wo waren Sie gestern um acht?', 'Wo waren Sie, als das Licht ausging?', 'Wo waren Sie die ganze Zeit?'], a: ['Ich war {o}.', 'Da war ich {o}. Und das ist nicht verboten.', 'Ich bin nicht hier gewesen. Ich war {o}.'] },
  { f: ['Warum sind Ihre Schuhe nass?', 'Warum tragen Sie einen falschen Bart?', 'Warum riecht es hier nach Käse?', 'Warum reden Sie mit dem Dino?', 'Warum laufen Sie rückwärts?'], a: ['Das ist nur so, weil {w}.', 'Das mache ich immer, weil {w}.', 'Ich darf das, weil {w}.'] }
];
export const JA = ['Hm. Das kann stimmen.', 'Schon wieder!', 'Ach, der Klassiker.', 'Das erklärt einiges.', 'Mein Schwager sagt das auch.', 'Das schreibe ich auf.', 'Gut. Weiter.', 'Na schön.'];
export const NEIN = ['Ha! Erwischt!', 'Das glaubt Ihnen kein Mensch!', 'Sie schwitzen ja!', 'Das hat sogar der Dino gemerkt!'];

export const START = 'So. Jetzt mal alles von vorn. Und zwar flott.';
// Kowalke is on first-name terms with everybody
const DU = {
  'Wo waren Sie gestern um acht?': 'Wo warst du gestern um acht?', 'Wo waren Sie, als das Licht ausging?': 'Wo warst du, als das Licht ausging?', 'Wo waren Sie die ganze Zeit?': 'Wo warst du die ganze Zeit?',
  'Warum sind Ihre Schuhe nass?': 'Warum sind deine Schuhe nass?', 'Warum tragen Sie einen falschen Bart?': 'Warum trägst du einen falschen Bart?', 'Warum reden Sie mit dem Dino?': 'Warum redest du mit dem Dino?', 'Warum laufen Sie rückwärts?': 'Warum läufst du rückwärts?',
  'Das glaubt Ihnen kein Mensch!': 'Das glaubt dir kein Mensch!', 'Sie schwitzen ja!': 'Du schwitzt ja!'
};
export const fuerWen = (t, wer) => wer === 'KOWALKE' ? DU[t] ?? t : t;
export const saetzeVon = wer => [...THEMEN.flatMap(t => t.f), ...JA, ...NEIN].map(t => ({ wer, text: fuerWen(t, wer) })).concat(wer === 'BRÖMMEL' ? [{ wer, text: START }] : [], fallSaetze(wer));
// spoken outside the script, in the rescue scene
export const MOMENT = { 'BRÖMMEL': 'Moment mal! Sie schwitzen ja!', SCHACHT: 'Moment mal! Sie schwitzen ja!', KOWALKE: 'Moment mal! Du schwitzt ja!', STATUE: 'Moment mal! Sie schwitzen ja!', IDA: 'Moment mal! Du schwitzt ja!', ZAHL: 'Moment mal! Sie schwitzen ja!', MAMA: 'Moment mal! Da schwitzt doch jemand!', MUTTER: 'Aha. Da schwitzt aber jemand.' };
export const WEITER = 'Schon wieder die. Wo waren wir?';
/* Episode 11 and the others on the street: the hen speaks into the radio instead of a duck flying past, and sweat has other reasons */
export const HUHN = { frage: 'Sagst du etwas?', tippt: 'Moment, das Huhn ist dran!', antwort: 'Dann warten wir so lange.' }, HUHNSAETZE = [HUHN.frage, HUHN.antwort].map(text => ({ wer: 'OPA', text }));
export const SCHWITZ11 = ['Du schwitzt. Langsamer kommst du hier genauso weit.', 'Jetzt nur nicht hetzen. Es ist sowieso Rot.', 'Ganz ruhig. Das Huhn schwitzt auch nicht.', 'Das ist kein Schweiß. Das ist Zitroneneis.'];
export const extraSaetze = () => [...['BRÖMMEL', 'SCHACHT', 'KOWALKE'].flatMap(saetzeVon), ...Object.entries(MOMENT).map(([wer, text]) => ({ wer, text })), ...Object.keys(MOMENT).map(wer => ({ wer, text: WEITER })), { wer: 'BRÖMMEL', text: '{NAME}. Ein guter Name für eine Statue.' }, ...HUHNSAETZE];
/* The stamp after a typed line. The first list belongs to lines marked `luege` in the script, where the hero really tells a lie; everything else gets a remark about the typing */
export const NOTEN = { luege: [['Eiskalt gelogen', 'Oscarreif', 'Glaubwürdig', 'Gelogen wie gedruckt'], ['Fast wahr', 'Geht durch', 'Klingt amtlich']], sonst: [['Ohne Wackler', 'Sitzt', 'Blitzsauber', 'Kein Radiergummi nötig'], ['Kann man lesen', 'Fast ohne Wackler', 'Ordentlich genug']], knapp: ['Schwitzig, aber gut', 'Knapp', 'Naja. Aber charmant'] };
export function note(r, luege, zufall = Math.random) { const n = r.fehler + r.pausen, L = n > 2 ? NOTEN.knapp : NOTEN[luege ? 'luege' : 'sonst'][n ? 1 : 0]; return L[zufall() * L.length | 0]; }
