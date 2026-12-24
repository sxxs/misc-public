// Useless knowledge and excuses for the exhibition. Facts must be true; what is only estimated says so.
export const BUCHSTABE = {
  a: 'Das A war früher ein Ochsenkopf. Dreh es um, dann siehst du die Hörner.', b: 'Das B war vor dreitausend Jahren ein Haus. Heute hat es immerhin noch zwei Zimmer.', c: 'Das C ist im Deutschen selten allein. Meistens hat es ein H oder ein K dabei.', d: 'Das D war früher das Zeichen für eine Tür.',
  e: 'Etwa jeder sechste Buchstabe in deutschen Texten ist ein E.', f: 'Auf der Taste F ist eine kleine Beule. So findet der Zeigefinger nach Hause.', g: 'Das G haben die Römer aus einem C gebastelt. Sie haben einen Strich drangeklebt.', h: 'Das H steht oft nur da und sagt nichts. Zum Beispiel in Uhr, Zahl und Huhn, da hinten.',
  i: 'Das I ist der dünnste Buchstabe. Es trägt den Punkt nur, wenn es klein ist.', j: 'Das J ist einer der jüngsten Buchstaben. Früher war es einfach ein I.', k: 'Das K war früher das Zeichen für eine Hand.', l: 'Das L war früher ein Stock, mit dem man Ochsen antreibt.', m: 'Das M war früher das Zeichen für Wasser. Man sieht noch die Wellen.',
  n: 'Das N ist nach dem E der zweithäufigste Buchstabe im Deutschen.', o: 'Das O war früher das Zeichen für ein Auge. Es schaut dich an.', p: 'Das P war früher das Zeichen für einen Mund.', q: 'Das Q ist der seltenste Buchstabe im Deutschen. Ohne U geht es fast nie aus dem Haus.', r: 'Das R war früher das Zeichen für einen Kopf.',
  s: 'Das S war früher eckig und lag auf der Seite.', t: 'Das T war früher einfach ein Kreuz. Damit konnte jeder unterschreiben.', u: 'U und V waren bei den Römern derselbe Buchstabe.', v: 'V und U waren bei den Römern derselbe Buchstabe. Sie reden nicht gern darüber.', w: 'Das W heißt auf Englisch „doppeltes U“. Es sieht aber aus wie ein doppeltes V.',
  x: 'Mit X beginnt im Deutschen fast nichts. Das Xylophon trägt die ganze Verantwortung.', y: 'Auf englischen Tastaturen sitzt das Y dort, wo bei uns das Z sitzt.', z: 'Auf englischen Tastaturen sitzt das Z dort, wo bei uns das Y sitzt.',
  'ä': 'Die Punkte auf dem Ä waren früher ein winziges E.', 'ö': 'Die Punkte auf dem Ö waren früher ein winziges E.', 'ü': 'Die Punkte auf dem Ü waren früher ein winziges E.', 'ß': 'Ein großes ẞ gibt es offiziell erst seit 2017. Es hat lange darauf gewartet.'
};
export const HOEHE = [[1.2, 'ein Kaiserpinguin'], [5.5, 'eine Giraffe'], [12, 'ein Schulbus'], [30, 'ein Blauwal'], [93, 'die Freiheitsstatue mit Sockel'], [157, 'der Kölner Dom'], [330, 'der Eiffelturm'], [828, 'das höchste Haus der Welt'], [2962, 'die Zugspitze'], [8849, 'der Mount Everest']]; // metres
export const SCHWER = [[4, 'eine Katze', 'KATZE'], [25, 'ein Biber', 'BIBER'], [100, 'ein Panda', 'PANDA'], [190, 'ein Löwe', 'LÖWE'], [500, 'ein Pferd', 'PFERD'], [1500, 'ein Flusspferd', 'FLUSSPFERD'], [5000, 'ein Elefant', 'ELEFANT']]; // kilograms
export const WISSEN = [
  'Das Wort „Proporz“ liegt komplett in der oberen Buchstabenreihe. Was es bedeutet, weiß hier keiner.', '„Reliefpfeiler“ kann man vorwärts und rückwärts lesen. Es wird davon nicht besser.', 'Enten können mit einem offenen Auge schlafen. Sie passen dabei auf, wer sie wirft.',
  'QWERTZ ist kein Wort. Es sind nur die ersten sechs Buchstabentasten, die nebeneinander wohnen.', 'In „Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich“ kommt jeder Buchstabe vor. Viktor war es nicht.', 'Eine Statue hat noch nie einen Tippfehler gemacht. Sie hat auch noch nie getippt.',
  'Die Leertaste ist die breiteste Taste. Sie macht trotzdem nur nichts.', 'Auf F und J sind kleine Beulen. Auf den anderen Tasten sind höchstens Krümel.', 'Eine Schnecke schafft ungefähr drei Meter in der Stunde. Sie tippt dabei nicht.', 'Das Fragezeichen sieht aus wie ein Ohr. Ob das Absicht ist, fragt sich sogar das Museum.',
  'Ein Specht klopft bis zu zwanzigmal in der Sekunde. Er hat aber nur eine Taste.', 'Die längste Pause im Museum macht der Dino. Sie dauert seit 66 Millionen Jahren.'
];
/* excuses: text, answer of the administration, stamp, and what turns up later. {X} is the letter in question */
export const AUSREDEN = [
  { id: 'katze', t: 'Die Katze lag auf der Tastatur.', a: 'Wir brauchen nur noch die Unterschrift der Katze.', s: 'GENEHMIGT', z: 'Die Katze hat sich gemeldet. Sie war an dem Tag beim Friseur.' },
  { id: 'wach', t: 'Meine Finger waren noch nicht wach.', a: 'Bitte weck die Finger künftig einzeln.', s: 'GENEHMIGT', z: 'Deine Finger sollten jetzt ausgeschlafen sein. Das wird überprüft.' },
  { id: 'vertretung', t: 'Ich war das nicht. Das war meine Vertretung.', a: 'Verstehen wir gut. Hier arbeitet auch niemand selbst.', s: 'GENEHMIGT', z: 'Deine Vertretung lässt ausrichten, dass sie es auch nicht war.' },
  { id: 'bewegt', t: 'Das {X} hat sich bewegt.', a: 'Das {X} bleibt bis zur Klärung in Haft.', s: 'WIRD GEPRÜFT', z: 'Das {X} wurde freigelassen. Es gab keine Beweise. Es schaut dich jetzt so an.', x: true },
  { id: 'test', t: 'Natürlich war das nur ein Test, ob jemand aufpasst.', a: 'Es hat niemand aufgepasst. Danke für den Hinweis.', s: 'GENEHMIGT', z: 'Seit deinem Hinweis passt hier jemand auf. Er ist sehr müde.' },
  { id: 'immer', t: 'Schon immer war das so.', a: 'Gegen diesen Satz sind wir machtlos.', s: 'GENEHMIGT', z: 'Kowalke hat deine Ausrede gelesen. Er hat sie eingerahmt.' },
  { id: 'absicht', t: 'Eigentlich war das Absicht.', a: 'Absicht muss man vorher anmelden. Schalter drei, der ist zu.', s: 'ABGELEHNT', z: 'Schalter drei hatte heute kurz offen. Du hast es verpasst.' },
  { id: 'mieter', t: 'Unter meiner Tastatur wohnt jemand.', a: 'Dann muss er Miete zahlen.', s: 'GENEHMIGT', z: 'Der Mieter unter deiner Tastatur hat sich beschwert. Du tippst ihm zu laut.' },
  { id: 'fuesse', t: 'Heute habe ich mit den Füßen getippt.', a: 'Dafür war es sehr ordentlich. Bitte Socken anziehen.', s: 'GENEHMIGT', z: 'Die Tastatur hat nach deinen Füßen gefragt. Es war keine freundliche Frage.' },
  { id: 'licht', t: 'Leider war das Licht zu laut.', a: 'Das Licht wurde ermahnt.', s: 'GENEHMIGT', z: 'Das Licht ist jetzt leiser. Weitere Ausreden mit Licht entfallen.' },
  { id: 'opa', t: 'Oma sagt, das macht man heute so.', a: 'Mit deiner Oma legen wir uns nicht an.', s: 'GENEHMIGT', z: 'Wir haben deine Oma angerufen. Es gab Kuchen. Der Fall ist erledigt.' },
  { id: 'fertig', t: 'Kann sein. Aber war ich nicht trotzdem toll?', a: 'Diese Frage steht nicht im Formular.', s: 'ABGELEHNT', z: 'Die Verwaltung hat abgestimmt, ob du trotzdem toll warst. Es steht zwei zu zwei.' }
];
