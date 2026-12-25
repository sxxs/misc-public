// Places worth rehearsing. No DOM, also checked by werkzeug/pruefen.mjs.
/* [title, what to look for, scene, first line, last line, { merk, nimm: answers to pick, fehler: typos }] */
export const STELLEN = [
  ['Folge 6: Gleich hier (zum Ausprobieren mit Kindern)', 'Selbst tippen! Etwas aufs Schild schreiben, was kommt dann? Danach fragt der Dino: „Bin ich das?“. Beliebig oft, nichts wird gespeichert', 'gleich', /^Schreiben Sie auf/, /^Im Angebot!/, { selbst: true, dann: ['dran', /^Wo denn/, /^@schuss alle$/] }],
  ['Folge 6: Es wird aufgerufen', 'Nummernausgabe, Auftritt Brömmel und Statue, Herr Zahl zählt', 'nummern', /^Personal zuerst/, /^@grosser nickt/, { merk: ['nummern'] }],
  ['Folge 6: Am Schwanz', 'Die Schlange frisst Brömmel', 'schwanz', /^Sie wächst/, /^@grosser nickt/, { merk: ['schwanz'], nimm: /Schild/ }],
  ['Folge 6: Grund der Verspätung', 'Die zweite eigene Zeile, die Mutter wacht auf', 'grund', /^Verspätung darf/, /^Nur ein paar Leute/, { merk: ['nummern'] }],
  ['Folge 6: Alle bitte einmal umdrehen', 'Die ganze Schlange dreht sich auf einmal, dann der Sockel', 'dran', /^Vor ihm sind noch sechs/, /^So\. Jetzt ist es da/, { merk: ['nummern'] }],
  ['Folge 6: Der Name', 'Eine alte Ente, dann der Horizont', 'ente', /^Ohne Namen/, /^@schwarz/, { merk: ['nummern'] }],
  ['Folge 5: Der Besen und das kleine Wort', 'Was unter dem Schmutz steht', 'doch', /Bisher stand ich/, /Seit wann/],
  ['Folge 5: Zwei Sachen gleichzeitig', 'Mit wem redet sie gerade? Dazu der Stempel', 'diktat', /Unser Dino ist alt\.$/, /nie gesagt/, { merk: ['diktat'] }],
  ['Folge 5: Der Zeuge fällt', 'Krach, Loch, und Kowalke hört mit', 'zeuge', /Haben Sie die Dinos/, /Den stelle ich ein/, { merk: ['zeuge'] }],
  ['Folge 5: Der Dino klemmt in der Tür', 'Rums, Omas, Schieben', 'eingang', /Auch gut/, /Gleich war vor/, { merk: ['diktat'] }],
  ['Folge 5: Bitte stillhalten', 'Alle erstarren, nur einer nicht', 'neun', /^Das hier ist unser Dino\. Klammer/, /Ach so/, { merk: ['diktat'] }],
  ['Folge 5: Die Ente landet', 'Er steigt vom Sockel, keiner dreht sich um', 'neun', /gibt es nicht mehr/, /Eben\. Enten/, { merk: ['diktat'] }],
  ['Folge 5: Doch.', 'Großaufnahme', 'neun', /Schade, dass er/, /ganze Nacht vor/, { merk: ['diktat'] }],
  ['Folge 5: Nur kurz weg', 'Der Abschied und das letzte Bild', 'kurzweg', /Mehr ging nicht/, /^@schwarz/, { merk: ['diktat'] }],
  ['Folge 4: Der Klammeraffe', 'Erstes @ mit Hinweis, das H fällt aus dem Computer. Am besten selbst tippen', 'post', /In die Mitte gehört/, /^Was\? Nicht an alle/],
  ['Folge 4: Zwanzig Eimer', 'Die Eltern rennen, Zahl verschwindet mit Sieb in der Besenkammer', 'eimer', /^@eltern eimer/, /^@auf SCHACHT/, { nimm: /20 Meter/ }],
  ['Folge 4: Das Ausrufezeichen hängt schief', 'Kowalkes Schild, dann drei Omas und ein Hund', 'eimer', /^Noch mehr Leute/, /^@ton rums/],
  ['Folge 4: Der Mechaniker', 'Neue Stimme und neue Figur: die Mutter', 'mechaniker', /Sind Sie der Mechaniker/, /Das kann dauern/, { nimm: /fegen/ }],
  ['Folge 4: In der Besenkammer', 'Querschnitt, Klopfen, automatische Antwort', 'kammer', /^Und ich habe nur ein Sieb/, /Wie ist mein Kind/, { merk: ['kammer'] }],
  ['Folge 4: Endlich treffe ich Sie!', 'Rauch und ein Eimer Wasser', 'empfang', /Und wo ist Herr Zahl/, /Mitten ins Sieb/],
  ['Folge 4: Wer hat den Pudding gegessen?', 'Alle Blicke, dann der lange Satz', 'empfang', /^Nur eine Frage/, /Das kann nur meins/],
  ['Folge 4: Was will der Dino?', 'Leerer Platz, nasse Spuren, Schatten', 'antwort', /^@musik traum/, /^@schwarz/],
  ['Folge 3: Gib acht!', 'Der Code zum Depot, Rolltor, wachsende Wörter', 'depot', /^Den Code darf/, /Guten Tag, Yvonne/, { nimm: /haltermaus/ }],
  ['Folge 3: Vorsicht, Kopf!', 'Die Kiste und was darin liegt', 'depot', /^Vorsicht, Kopf!/, /Kopfsalat/, { nimm: /Perfekt/ }],
  ['Folge 3: Die echte Direktorin', 'Neue Stimme, neue Figur', 'salat', /nur kurz weg/, /neue Frisur/, { nimm: /Gurken/ }],
  ['Folge 3: Majestät', 'Der Held als Kaiser', 'kaiser', /Jetzt die Ausrüstung/, /wie 12/, { nimm: /riechen/ }],
  ['Folge 3: Sitzen geblieben', 'Die Statue kommt aus der Schule', 'zwoelf', /Und Nummer zwölf/, /sehr sympathisch/, { nimm: /mitgehen/ }],
  ['Folge 3: Es fehlt nichts', 'Langer Satz mit Ziffern, dann der Alarm', 'zwoelf', /Dann eben du/, /Museum bleibt offen/, { nimm: /fallen lassen/ }],
  ['Folge 2: Durchzählen!', 'Stimmen von Herrn Zahl und Ida', 'fuehrung', /Nichts anfassen/, /Eigentlich fehlt/, { nimm: /Eigentlich fehlt/ }],
  ['Folge 2: Eine Ausrede wird ein Schild', 'Messingschild, „Warum?“', 'fuehrung', /Und was ist das/, /kommt in den Test/],
  ['Folge 2: Die Ente', 'Ida lügt zum ersten Mal', 'fuehrung', /Mit wem redest/, /doch nur ausgedacht/],
  ['Folge 2: Stillhalten!', 'Niesen im Schulbus', 'bus', /Fünfundzwanzig/, /keiner eine Statue/],
  ['Folge 2: Das Fundbüro', 'Regal vier und Regal sieben', 'fund', /Mitnehmen darf/, /^@alarm/],
  ['Folge 2: Die Verkleidung fällt', 'Langer Satz, dann knickt der Lehrer ein', 'finale', /Welches Kind/, /Ich heiße nur so/, { merk: ['koenig', 'nichts', 'fund'] }],
  ['Folge 2: Der Test', 'Ende „Klasse“', 'schule', /schreiben wir den Test/, /wieder eine Zwei/, { merk: ['koenig'] }],
  ['Der Audioguide fährt herein', 'Kein Aufblitzen am Ziel', 'nase', /^@auf AUDIOGUIDE/, /ist doch kaputt/],
  ['„Zweitausend Jahre“', 'Aussprache der Direktorin', 'buero', /Krank\? Was hat sie/, /Sie hat Rücken/],
  ['Als Mantel in der Garderobe', '„Beneidenswert“ bei Brömmel', 'garderobe', /wem gehören Sie/, /freier Mantel/, { nimm: /freier Mantel/ }],
  ['Ins Schwitzen kommen', 'Viele Tippfehler, dann die Ente', 'garderobe', /Hallo\? Ist hier/, /Hier hängen nur/, { fehler: true }],
  ['Das Wort „nicht“', 'Pausen und Betonung bei Kowalke', 'keller', /Merkst du was/, /Merkst du was/],
  ['Tusch und Tränen', 'Kowalke wartet den Tusch ab', 'keller', /Und wer macht das weg/, /Mir kommen die Tränen/],
  ['Alarm!', 'Kurzer Kratzer, dann Museumsalarm mit rotem Licht', 'keller', /Hier, der Schlüssel/, /die Treppe/],
  ['Der Aufzug klemmt', 'Geheimer Weg', 'aufzug', /Sie haben den Aufzug/, /Das speichere ich/],
  ['Die große Lüge', 'Zwei Zeilen Text, nichts darf verschwinden', 'luege', /Erklären Sie das/, /befördere Sie/],
  ['Die Wahrheit', 'Das andere Ende', 'luege', /Erklären Sie das/, /befördere Sie/, { nimm: /Ich war es/ }],
  ['Der Dino zwinkert, die echte Statue kommt', 'Niesen, Lippen der Statue, letzter Satz', 'luege', /immer noch in der Hand/, /^@schwarz/]
];
const text = z => z.art === 'regie' ? `@${z.b} ${z.rest}` : z.art === 'wahl' ? z.liste.map(l => l.text).join(' / ') : z.text;
/* cuts one place out of the script; throws if the script has changed so that it cannot be found */
export function ausschnitt(szenen, [titel, , id, von, bis]) {
  const s = szenen.find(x => x.id === id), a = s?.zeilen.findIndex(z => von.test(text(z))) ?? -1, e = a < 0 ? -1 : s.zeilen.findIndex((z, i) => i >= a && bis.test(text(z)));
  if (a < 1 || e < 0) throw Error(`Probe „${titel}“: Stelle nicht gefunden`); return { szene: { ...s, zeilen: s.zeilen.slice(0, e + 1) }, zeile: a };
}
