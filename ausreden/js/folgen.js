// The episodes: script, title, what the menus and the staff card say about them. No DOM.
// wort: typed in the programme (Spielplan), all with different first letters, none with Z. kurz: the scenes on the page of the episode, no first letter twice, none with H, V or Z
// vorgabe: remembered answers when somebody starts in the middle; wege: optional routes with a hint for the staff card while one is missing
// held: who plays the hero, `eiswagen` from act 2 on; without it the one from the museum, see heldIst in buehne.js
// probt: true hides an episode from home, programme and staff card. It then plays only on the rehearsal stage and with ?vorschau in the address
export const ALLE = [
  { nr: 1, wort: 'Nase', datei: 'folge-1.txt', titel: 'Ich bin nicht hier', vorgabe: [], frage: 'Wer ist hier eigentlich echt?', beruf: 'Statue, Nachtwache, Führer', stempel: 'BEFÖRDERT',
    kurz: { nase: 'Nase', garderobe: 'Garderobe', buero: 'Büro', keller: 'Keller', aufzug: 'Aufzug', luege: 'Lüge' },
    wege: [['garderobe', 'In der Garderobe hängt ein Mantel, der dich nie kennengelernt hat.'], ['aufzug', 'Der Aufzug fragt, warum nie jemand mit ihm fährt.'], ['ende-ehrlich', 'Die Wahrheit hast du noch nicht probiert. Verständlich.'], ['buero', 'Die Direktorin wartet noch auf deinen Besuch.'], ['ende-luege', 'Die ganz große Lüge fehlt noch in deiner Akte.']] },
  { nr: 2, wort: 'Schule', datei: 'folge-2.txt', titel: 'Bitte nichts glauben', vorgabe: ['koenig', 'nichts'], frage: 'Wo war die echte Direktorin elf Jahre lang?', beruf: 'Kind, vermutlich', stempel: 'GEZÄHLT',
    kurz: { morgen: 'Morgen', fuehrung: 'Führung', bus: 'Bus', fund: 'Regal', finale: 'Nichts', schule: 'Schule', bleibt: 'Ida', wechsel: 'Wechsel', anruf: 'Telefon' },
    wege: [['bus', 'Im Schulbus sitzt jemand auf deinem Platz.'], ['fund', 'Im Fundbüro wurdest du schon abgegeben.'], ['schule', 'In der Klasse fehlt noch jemand. Zahl hat nichts gemerkt.'], ['bleibt', 'Im Museum wäre noch ein Sockel frei.'], ['wechsel', 'Die Statue würde sich auch mal abwechseln.']] },
  { nr: 3, wort: 'Inventur', datei: 'folge-3.txt', titel: 'Es fehlt nichts', vorgabe: ['depot'], frage: 'Und wie erklärt man das alles den Eltern?', beruf: 'Vertretungsdirektorinnenvertretung', stempel: 'ABGEHAKT',
    kurz: { inventur: 'Inventur', kopf: 'Kopf', depot: 'Depot', salat: 'Salat', kaiser: 'Majestät', zwoelf: 'Nichts', telefon: 'Telefon' },
    wege: [['depot', 'Im Depot wartet eine Kiste auf jemanden, der acht gibt.'], ['kaiser', 'Der Sockel des Kaisers wäre für dich noch frei.']] },
  { nr: 4, wort: 'Post', datei: 'folge-4.txt', titel: 'Betreff: Alles in Ordnung', vorgabe: ['mechaniker'], frage: 'Was will der Dino?', beruf: 'Absender (an alle)', stempel: 'GESENDET', kurz: { elternabend: 'Klingel', post: 'Post', eimer: 'Eimer', mechaniker: 'Mechaniker', kammer: 'Besenkammer', grill: 'Grill', empfang: 'Treffer', antwort: 'Antwort' }, wege: [['mechaniker', 'Im Aufzug sucht eine Mutter noch einen Mechaniker.'], ['kammer', 'In der Besenkammer wäre noch Platz für eine automatische Antwort.']] },
  { nr: 5, wort: 'Druckfehler', datei: 'folge-5.txt', titel: 'Druckfehler', vorgabe: ['diktat'], frage: 'Wie lange ist kurz, wenn man ein Dino ist?', beruf: 'Zeuge/Schildermaler (nur kurz)', stempel: 'AMTLICH',
    kurz: { doch: 'Doch', fundbuero: 'Fundbüro', diktat: 'Büro', zeuge: 'Stein', eingang: 'Eingang', neun: 'Neun Uhr', kurzweg: 'Weg' },
    wege: [['diktat', 'Die Direktorin kann zwei Sachen gleichzeitig. Das müsste mal jemand aufschreiben.'], ['zeuge', 'Im Depot schweigt ein Zeuge. Du könntest für ihn reden.']] },
  { nr: 6, wort: 'Gleich', datei: 'folge-6.txt', titel: 'Gleich hier', vorgabe: ['nummern'], frage: 'Wer räumt den Ausgang, wenn draußen alle verwandt sind?', beruf: 'Fachkraft für gleich', stempel: 'ANGESTELLT',
    kurz: { warten: 'Kurz', gleich: 'Gleich', nummern: 'Nummern', schwanz: 'Schwanz', grund: 'Tafel', dran: 'Dran', ente: 'Ente' },
    wege: [['nummern', 'Es sind noch Nummern übrig. Man müsste sie nur aufrufen.'], ['schwanz', 'Am hinteren Ende der Schlange war noch keiner von uns.']] },
  { nr: 7, wort: 'Familie', datei: 'folge-7.txt', titel: 'Familie ist umsonst', vorgabe: ['foto'], frage: 'Was ist im dritten Stock, wenn das Haus nur zwei hat?', beruf: 'Nicht verwandt', stempel: 'UMSONST',
    kurz: { hinten: 'Afrika', familie: 'Gummistiefel', foto: 'Foto', spur: 'Mantel', beweis: 'Beweis', fuss: 'Kontrolle', oben: 'Oben' },
    wege: [['foto', 'Das Familienfoto wurde nie gemacht. Der Platz an der Wand ist noch frei.'], ['spur', 'In der Garderobe hängt ein Mantel, nach dem noch keiner gefragt hat.']] },
  { nr: 8, wort: 'Regen', datei: 'folge-8.txt', titel: 'Über mir steht niemand', vorgabe: ['specht'], frage: 'Wem gehört eigentlich das Kind?', beruf: 'Fachkraft für nichts Besonderes', stempel: 'UNDICHT',
    kurz: { regen: 'Regen', tropfen: 'Eimer', specht: 'Specht', lauschen: 'Loch', boden: 'Boden', kissen: 'Kissen', tschuess: 'Tschüss', wirklich: 'Wirklich' },
    wege: [['specht', 'Im Büro knarrt die Decke. Jemand müsste erklären, warum.'], ['lauschen', 'Oben ist noch ein Platz am Loch frei. Bitte leise.']] },
  { nr: 9, wort: 'Original', datei: 'folge-9.txt', titel: 'Bitte nicht berühren', vorgabe: ['rundgang'], frage: 'Wer liegt da in meinem Bett?', beruf: 'Ausstellungsstück (Nr. 15)', stempel: 'UNBERÜHRT',
    kurz: { brot: 'Teller', zimmer: 'Unordnung', kasse: 'Eintritt', rundgang: 'Früher', eintritt: 'Kein Eintritt', abend: 'Abend', heimlich: 'Leise', umzug: 'Raus', leer: 'Socke' },
    wege: [['rundgang', 'In deinem Zimmer wartet eine Klasse auf ihre Führung. Du weißt, wo alles liegt.'], ['eintritt', 'An deiner Haustür hängt noch kein Schild. Es müsste schön groß sein.']] },
  { nr: 10, wort: 'Bett', schluss: 'Ende vom ersten Akt', datei: 'folge-10.txt', titel: 'Nur noch fünf Minuten', vorgabe: ['draussen'], frage: 'Warum fährt mein Bett?', beruf: 'Fachkraft fürs Einschlafen', stempel: 'AUSGESCHLAFEN',
    kurz: { tuer: 'Tür', draussen: 'Klingel', dieb: 'Socke', besetzt: 'Besetzt', insbett: 'Augen', geschichte: 'Und dann', runde: 'Runde', applaus: 'Ende' },
    wege: [['draussen', 'Eine Tür ist erst richtig zu, wenn man sie auch von außen geprüft hat.'], ['dieb', 'Es fehlt noch ein Geständnis. Die Socke hast du ja schon.']] },
  { nr: 11, akt: 'Zweiter Akt', wort: 'Ampel', datei: 'folge-11.txt', held: 'eiswagen', titel: 'Nach Ihnen', vorgabe: ['eis'], frage: 'Wer hat es hier eigentlich eilig?', beruf: 'Bauleitung (bis zu den Knien)', stempel: 'GELIEHEN', amt: 'BAUSTELLE AN DER AMPEL · AUSWEIS', lob: 'Du warst überall und hast alles gesagt. Rot ist trotzdem noch.',
    kurz: { umbau: 'Umbau', rot: 'Rot', weste: 'Weste', reihe: 'Eilig', eis: 'Suppe', durchsage: 'Lautsprecher', gerecht: 'Knopf', spaeter: 'Topf', stoerung: 'Anruf' },
    wege: [['eis', 'Das Eis hält nicht mehr lange. Es müsste nur jemand anfangen.'], ['durchsage', 'Auf dem Dach vom Eiswagen ist ein Lautsprecher. Er war den ganzen Tag still.']] },
  { nr: 12, wort: 'Kompott', datei: 'folge-12.txt', held: 'eiswagen', titel: 'Stille Post', vorgabe: ['fenster'], frage: 'Wer sagt es ihr?', beruf: 'Bauleitung (wird noch gewartet)', stempel: 'AUSGERICHTET', amt: 'BAUSTELLE AN DER AMPEL · AUSWEIS', lob: 'Du hast alles ausgerichtet. Auch die Stühle.',
    kurz: { ausrichten: 'Kurz', fenster: 'Fenster', zettel: 'Papier', ihrihr: 'Ihr', licht: 'Schnecke', kino: 'Rot', kasten: 'Weste' },
    wege: [['fenster', 'Flüstern geht schnell. Nur kommt hinten etwas anderes an.'], ['zettel', 'Was geschrieben ist, bleibt. Es sei denn, jemand stellt etwas darauf ab.']] },
  { nr: 13, probt: true, wort: 'Leitung', datei: 'folge-13.txt', held: 'eiswagen', titel: 'Die Bauleitung muss ins Bett', vorgabe: ['genau'], frage: 'Was darf der Bräutigam sagen?', beruf: 'Bauleitung (nur bis acht)', stempel: 'NICHT STÖREN', amt: 'BAUSTELLE AN DER AMPEL · AUSWEIS', lob: 'Du hast alles gestanden. Die Autos auch.',
    kurz: { freigabe: 'Dasselbe', feierabend: 'Feierabend', genau: 'Genau', schoener: 'Schöner', kommen: 'Kommen', acht: 'Acht', nacht: 'Nacht' },
    wege: [['genau', 'Wort für Wort. Auch die Worte, die er lieber behalten hätte.'], ['schoener', 'Etwas mehr Gefühl. Drüben nimmt es genau.']] }
];
export const FOLGEN = ALLE.filter(f => !f.probt || /[?&](vorschau|probe)\b/.test(globalThis.location?.search ?? ''));
