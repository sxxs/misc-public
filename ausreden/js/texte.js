// Sentence material of the interrogation and all lines outside the script.
import { fallSaetze } from './faelle.js';
// [nominative, accusative]
export const DING = [['ein sehr höflicher Waschbär', 'einen sehr höflichen Waschbären'], ['eine Ente mit Hut'], ['mein böser Zwilling', 'meinen bösen Zwilling'], ['ein Gespenst aus Bremen'], ['der Hund von nebenan', 'den Hund von nebenan'], ['eine sehr große Maus'], ['ein Pirat ohne Schiff', 'einen Piraten ohne Schiff'], ['ein Käse mit Gefühlen', 'einen Käse mit Gefühlen'], ['ein ganz kleiner Drache', 'einen ganz kleinen Drachen'], ['eine schlecht gelaunte Ziege'], ['ein Huhn mit Ausweis'], ['meine Oma'], ['ein Taucher im Urlaub', 'einen Taucher im Urlaub'], ['eine Schildkröte in Eile'], ['ein Brot mit eigener Meinung'], ['der Weihnachtsmann', 'den Weihnachtsmann'], ['ein Zauberer auf Probe', 'einen Zauberer auf Probe'], ['eine Wolke, die sich verlaufen hat'], ['ein beleidigter Pinguin', 'einen beleidigten Pinguin'], ['eine Nudel mit Plan']];
export const WO = ['im Schrank', 'bei meiner Oma', 'auf dem Dach', 'unter dem Bett', 'in der Badewanne', 'in einem Karton', 'beim Zahnarzt', 'im Aquarium', 'auf einem Kamel', 'in einer sehr langen Schlange', 'nicht da'];
export const WEIL = ['mein Hamster das so will', 'ich sonst nicht schlafen kann', 'heute Dienstag ist', 'das in meiner Familie so ist', 'der Arzt das gesagt hat', 'ich eine Wette verloren habe', 'es im Internet stand', 'mir keiner gesagt hat, dass das nicht geht', 'der Mond so komisch schaut', 'ich ein Künstler bin'];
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
  { f: ['Was ist in Ihrer Tasche?', 'Was bewegt sich da in Ihrem Rucksack?', 'Was haben Sie unter der Mütze?', 'Was verstecken Sie da?'], a: ['Das ist nur {n}.', 'Das ist nichts. Und wenn doch, ist es {n}.', 'Ich habe immer {a} dabei.', 'Nichts. Ich habe hier nur {a}.'] },
  { f: ['Wo waren Sie gestern um acht?', 'Wo waren Sie, als das Licht ausging?', 'Wo waren Sie die ganze Zeit?'], a: ['Ich war {o}.', 'Da war ich {o}. Und das ist nicht verboten.', 'Ich bin nicht hier gewesen. Ich war {o}.'] },
  { f: ['Warum sind Ihre Schuhe nass?', 'Warum tragen Sie einen falschen Bart?', 'Warum riecht es hier nach Käse?', 'Warum reden Sie mit dem Dino?', 'Warum laufen Sie rückwärts?'], a: ['Das ist nur so, weil {w}.', 'Das mache ich immer, weil {w}.', 'Ich darf das, weil {w}.'] },
  { f: ['Sind Sie etwa nervös?', 'Haben Sie etwas zu verbergen?', 'Kennen wir uns?', 'Sagen Sie die Wahrheit?'], a: ['Nein. Ich sehe immer so aus.', 'Das ist nicht mein Gesicht. Das ist nur geliehen.', 'Ich bin nicht hier. Ich bin nur die Vertretung.', 'Ja. Aber nur, wenn keiner fragt.', 'Dafür bin ich nicht zuständig.'] }
];
export const JA = ['Hm. Das kann stimmen.', 'Schon wieder!', 'Ach, der Klassiker.', 'Das erklärt einiges.', 'Mein Schwager sagt das auch.', 'Das schreibe ich auf.', 'Gut. Weiter.', 'Na schön.'];
export const NEIN = ['Ha! Erwischt!', 'Das glaubt Ihnen kein Mensch!', 'Sie schwitzen ja!', 'Das hat sogar der Dino gemerkt!'];

export const START = 'So. Jetzt mal alles von vorn. Und zwar flott.';
// Kowalke is on first-name terms with everybody
const DU = {
  'Was ist in Ihrer Tasche?': 'Was ist in deiner Tasche?', 'Was bewegt sich da in Ihrem Rucksack?': 'Was bewegt sich da in deinem Rucksack?', 'Was haben Sie unter der Mütze?': 'Was hast du unter der Mütze?', 'Was verstecken Sie da?': 'Was versteckst du da?',
  'Wo waren Sie gestern um acht?': 'Wo warst du gestern um acht?', 'Wo waren Sie, als das Licht ausging?': 'Wo warst du, als das Licht ausging?', 'Wo waren Sie die ganze Zeit?': 'Wo warst du die ganze Zeit?',
  'Warum sind Ihre Schuhe nass?': 'Warum sind deine Schuhe nass?', 'Warum tragen Sie einen falschen Bart?': 'Warum trägst du einen falschen Bart?', 'Warum reden Sie mit dem Dino?': 'Warum redest du mit dem Dino?', 'Warum laufen Sie rückwärts?': 'Warum läufst du rückwärts?',
  'Sind Sie etwa nervös?': 'Bist du etwa nervös?', 'Haben Sie etwas zu verbergen?': 'Hast du etwas zu verbergen?', 'Sagen Sie die Wahrheit?': 'Sagst du die Wahrheit?', 'Das glaubt Ihnen kein Mensch!': 'Das glaubt dir kein Mensch!', 'Sie schwitzen ja!': 'Du schwitzt ja!'
};
export const fuerWen = (t, wer) => wer === 'KOWALKE' ? DU[t] ?? t : t;
export const saetzeVon = wer => [...THEMEN.flatMap(t => t.f), ...JA, ...NEIN].map(t => ({ wer, text: fuerWen(t, wer) })).concat(wer === 'BRÖMMEL' ? [{ wer, text: START }] : [], fallSaetze(wer));
// spoken outside the script, in the rescue scene
export const MOMENT = { 'BRÖMMEL': 'Moment mal! Sie schwitzen ja!', SCHACHT: 'Moment mal! Sie schwitzen ja!', KOWALKE: 'Moment mal! Du schwitzt ja!', STATUE: 'Moment mal! Sie schwitzen ja!', IDA: 'Moment mal! Du schwitzt ja!', ZAHL: 'Moment mal! Sie schwitzen ja!', MAMA: 'Moment mal! Da schwitzt doch jemand!', MUTTER: 'Aha. Da schwitzt aber jemand.' };
export const WEITER = 'Schon wieder die. Wo waren wir?';
export const extraSaetze = () => [...['BRÖMMEL', 'SCHACHT', 'KOWALKE'].flatMap(saetzeVon), ...Object.entries(MOMENT).map(([wer, text]) => ({ wer, text })), ...Object.keys(MOMENT).map(wer => ({ wer, text: WEITER })), { wer: 'BRÖMMEL', text: '{NAME}. Ein guter Name für eine Statue.' }];
