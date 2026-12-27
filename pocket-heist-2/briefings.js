// What Vera says before a mission: three versions each, played in turn. Every line
// names what the camera shows meanwhile (a tile letter of the level, with a number the first, second ... of them, W any drone).
// Vera is a machine: short statements, no courtesies, she is funny because she is exact.
// The versions tell a small story beside the mission. mood: how she speaks and looks ('' matter-of-fact, muede bored, fliege an
// electronic fly disturbs her, besuch somebody stands behind the camera, angriff her base is under attack, gefuehl more than she admits, jubel praise that is too loud).
// do: what happens in her picture during a line (briefing.js) and in the sound of her room (werkzeug/stimme.py).
// What the player has to know is said in every version, whatever else goes on.
// s0 to s3 are what she says after a success.
// t0 to t9: the long explanation as a telephone menu (t0 the menu, t1 to t5 topics, t6 the queue, t7 once more, t8 nobody presses, t9 a wrong key).
// There the useful part comes first, then the very beginning of everything.
// After a change of words run werkzeug/stimme.py: it renders the voice and writes
// the beginning of each line (at, seconds) and the total length back into this file.
// The part behind "export default" is plain JSON.
export default [
 {
  "id": "0a",
  "time": 12.81,
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Verbindung steht.",
    "at": 0.3
   },
   {
    "see": "*",
    "text": "Auftrag: drei Datenkerne. Kennzeichen: gelb. Eigentümer: nicht wir.",
    "at": 2.68
   },
   {
    "see": "W",
    "text": "Zwei Wachdrohnen. Kisten sind blickdicht. Kisten benutzen.",
    "at": 6.98
   },
   {
    "see": "E",
    "text": "Ausgang: grünes Tor. Vera, Ende.",
    "at": 10.01
   }
  ]
 },
 {
  "id": "0b",
  "time": 15.19,
  "mood": "fliege",
  "lines": [
   {
    "see": "*",
    "text": "Vera an Einheit eins. Auftrag: drei Datenkerne.",
    "at": 0.3
   },
   {
    "see": "W",
    "text": "Rotes Licht bedeutet: gesehen. Was summt hier?",
    "do": "fliegt",
    "at": 3.46
   },
   {
    "see": "W",
    "text": "Flugobjekt im Kontrollraum. Nicht angemeldet.",
    "do": "fliegt",
    "at": 6.2
   },
   {
    "see": "T",
    "text": "Es sitzt auf der Kamera. Es putzt sich.",
    "do": "sitzt",
    "at": 8.66
   },
   {
    "see": "E",
    "text": "Ausgang: grünes Tor. Ich öffne kurz ein Fenster. Im Weltall. Ende.",
    "do": "fliegt",
    "at": 10.85
   }
  ]
 },
 {
  "id": "0c",
  "time": 18.18,
  "mood": "muede",
  "lines": [
   {
    "see": "S",
    "text": "Einheit eins. Wieder dieses Briefing. Wieder derselbe Text.",
    "at": 0.3
   },
   {
    "see": "*",
    "text": "Drei Datenkerne. Gelb. Wie gestern. Wie vorgestern.",
    "at": 4.99
   },
   {
    "see": "T",
    "text": "Bodengitter. Rot ist Strom. Grau ist kein Strom. Faszinierend.",
    "at": 9.8
   },
   {
    "see": "E",
    "text": "Ausgang: immer noch grün. Ende.",
    "do": "schlaf",
    "at": 15.23
   }
  ]
 },
 {
  "id": "1a",
  "time": 21.03,
  "mood": "besuch",
  "lines": [
   {
    "see": "D",
    "text": "Vera an Einheit eins. Drei Tore. Zustand: verriegelt.",
    "at": 0.3
   },
   {
    "see": "A0",
    "text": "Schalter eins: hier.",
    "at": 4.38
   },
   {
    "see": "A1",
    "text": "Schalter zwei: hier. Erst beide zusammen öffnen die Tore.",
    "at": 5.95
   },
   {
    "see": "L",
    "text": "Der Köder erzeugt Lärm. Wachen sehen dann dorthin.",
    "at": 9.5
   },
   {
    "see": "E",
    "text": "Moment. Hinter der Kamera steht jemand.",
    "do": "schatten",
    "at": 12.27
   },
   {
    "see": "E",
    "text": "Kein Zutritt verzeichnet. Kein Name. Es winkt.",
    "do": "winkt",
    "at": 14.49
   },
   {
    "see": "E",
    "text": "Drei Kerne, dann Ausgang. Ich kläre das hier. Ende.",
    "do": "weg",
    "at": 17.54
   }
  ]
 },
 {
  "id": "1b",
  "time": 14.16,
  "mood": "angriff",
  "lines": [
   {
    "see": "D",
    "text": "Vera an Einheit eins. Die blauen Tore sind zu. Unsere leider nicht.",
    "do": "treffer",
    "at": 0.3
   },
   {
    "see": "A0",
    "text": "Schalter eins: hier.",
    "at": 3.64
   },
   {
    "see": "A1",
    "text": "Schalter zwei: hier. Beide drücken. Schnell.",
    "do": "treffer",
    "at": 4.86
   },
   {
    "see": "H",
    "text": "Dunkle Nische: Wachen sehen dich dort nur aus der Nähe.",
    "at": 7.1
   },
   {
    "see": "H",
    "text": "Hier ist es jetzt auch dunkel. Das hilft nicht.",
    "do": "dunkel",
    "at": 9.44
   },
   {
    "see": "E",
    "text": "Drei Kerne. Grünes Tor. Ich halte die Leitung. Ende.",
    "do": "treffer",
    "at": 11.28
   }
  ]
 },
 {
  "id": "1c",
  "time": 17.17,
  "mood": "gefuehl",
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Vor dir flogen sechs andere. Ich habe ihre Nummern behalten.",
    "at": 0.3
   },
   {
    "see": "S",
    "text": "Das ist kein Gefühl. Das ist Speicherplatz.",
    "at": 5.55
   },
   {
    "see": "A0",
    "text": "Zwei Schalter. Einer hier.",
    "at": 8.6
   },
   {
    "see": "A1",
    "text": "Einer hier. Danach öffnen sich alle blauen Tore.",
    "at": 10.68
   },
   {
    "see": "E",
    "text": "Komm zurück. Das ist eine Anweisung. Ende.",
    "at": 13.84
   }
  ]
 },
 {
  "id": "2a",
  "time": 13.62,
  "mood": "angriff",
  "lines": [
   {
    "see": "P",
    "text": "Vera an Einheit eins. Violettes Tor: Code eingeben.",
    "at": 0.3
   },
   {
    "see": "N",
    "text": "Das Fragezeichen nennt drei Ziffern. Rückwärts eingeben.",
    "at": 3.35
   },
   {
    "see": "S",
    "text": "Erschütterung. Die Basis wird angegriffen. Bitte nicht ablenken lassen.",
    "do": "treffer",
    "at": 5.9
   },
   {
    "see": "W",
    "text": "Vier Wachen dort. Elf hier. Du hast es besser.",
    "do": "dunkel",
    "at": 8.7
   },
   {
    "see": "E",
    "text": "Vier Kerne, grünes Tor. Zügig, bitte. Ende.",
    "do": "treffer",
    "at": 10.93
   }
  ]
 },
 {
  "id": "2b",
  "time": 16.75,
  "mood": "gefuehl",
  "lines": [
   {
    "see": "P",
    "text": "Vera an Einheit eins. Diese Tür versteht nur Zahlen. Ich mag diese Tür.",
    "at": 0.3
   },
   {
    "see": "N",
    "text": "Fragezeichen aufsuchen. Von hinten nach vorn lesen.",
    "at": 5.24
   },
   {
    "see": "W",
    "text": "Vier Wachen. Sie haben einander. Ich habe eine Kamera.",
    "at": 8.53
   },
   {
    "see": "E",
    "text": "Vier Kerne. Danach bitte melden. Nur für das Protokoll. Ende.",
    "at": 12.27
   }
  ]
 },
 {
  "id": "2c",
  "time": 18.17,
  "mood": "muede",
  "lines": [
   {
    "see": "P",
    "text": "Einheit eins. Schloss mit drei Stellen. Ja. Schon wieder.",
    "at": 0.3
   },
   {
    "see": "N",
    "text": "Das Fragezeichen kennt den Code. Rückwärts. Frag nicht.",
    "at": 5.16
   },
   {
    "see": "A",
    "text": "Blaues Tor. Ein Schalter. Du kennst das.",
    "at": 9.59
   },
   {
    "see": "E",
    "text": "Vier Kerne, grünes Tor. Ich schalte jetzt auf Sparbetrieb. Ende.",
    "do": "schlaf",
    "at": 13.07
   }
  ]
 },
 {
  "id": "3a",
  "time": 0,
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Vier Kerne, vier Ecken. Nein. Drei Ecken und eine Mitte.",
    "at": 0
   },
   {
    "see": "W",
    "text": "Fünf Wachen. Welchen Kern du zuerst holst, ist egal. Erwischt werden ist nicht egal.",
    "at": 0
   },
   {
    "see": [
     "*",
     2
    ],
    "text": "Der Kern in der Mitte wird bewacht. Geradeaus geht es nicht.",
    "at": 0
   },
   {
    "see": "L",
    "text": "Hier ist der Köder. Die Wachen sehen dann zu ihm. Du kommst von der Seite.",
    "at": 0
   },
   {
    "see": "E",
    "text": "Ausgang: grünes Tor. Gleich neben dem Start. Praktisch. Ende.",
    "at": 0
   }
  ]
 },
 {
  "id": "3b",
  "time": 0,
  "mood": "muede",
  "lines": [
   {
    "see": "S",
    "text": "Einheit eins. Vier Kerne. Such dir aus, womit du anfängst. Ich würde mit Schlafen anfangen.",
    "at": 0
   },
   {
    "see": "L",
    "text": "Der Köder funktioniert nur einmal. Danach ist er müde. Ich verstehe ihn.",
    "at": 0
   },
   {
    "see": [
     "*",
     2
    ],
    "text": "Heb ihn für den Kern in der Mitte auf. Und komm von der Seite.",
    "at": 0
   },
   {
    "see": "T",
    "text": "Durch das Gitter: kurz. Außen herum: sicher.",
    "at": 0
   },
   {
    "see": "E",
    "text": "Grünes Tor. Direkt neben dem Start. Du hättest gleich da bleiben können. Ende.",
    "at": 0,
    "do": "schlaf"
   }
  ]
 },
 {
  "id": "3c",
  "time": 0,
  "mood": "gefuehl",
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Das ist ein Kreuzgang. Hier geht man im Kreis und denkt nach.",
    "at": 0
   },
   {
    "see": "S",
    "text": "Ich habe nachgedacht. Fertig.",
    "at": 0
   },
   {
    "see": [
     "*",
     2
    ],
    "text": "Vier Kerne. Den in der Mitte sehen die Wachen den ganzen Tag an. Mich sieht niemand an.",
    "at": 0
   },
   {
    "see": "L",
    "text": "Der Köder lenkt sie ab. Aber nur einmal. Komm von der Seite.",
    "at": 0
   },
   {
    "see": "E",
    "text": "Grünes Tor. Danach reden wir über etwas Schönes. Über Kerne. Ende.",
    "at": 0
   }
  ]
 },
 {
  "id": "xa",
  "time": 10.06,
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Auftraggeber: ein Mensch. Motiv: unbekannt.",
    "at": 0.3
   },
   {
    "see": "*",
    "text": "Was gelb leuchtet, wird mitgenommen. Alles.",
    "at": 4.59
   },
   {
    "see": "E",
    "text": "Dann grünes Tor. Aufzeichnung zurücksenden. Ende.",
    "at": 7.06
   }
  ]
 },
 {
  "id": "xb",
  "time": 12.15,
  "mood": "fliege",
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Architekt: unbekannt. Bauplan: fehlt.",
    "at": 0.3
   },
   {
    "see": "*",
    "text": "Jeder Datenkern zählt. Und die Fliege ist wieder da.",
    "do": "fliegt",
    "at": 4.38
   },
   {
    "see": "*",
    "text": "Sie heißt jetzt Einheit zwei.",
    "do": "sitzt",
    "at": 7.09
   },
   {
    "see": "E",
    "text": "Dann grünes Tor. Einheit zwei bleibt hier. Ende.",
    "do": "fliegt",
    "at": 8.56
   }
  ]
 },
 {
  "id": "xc",
  "time": 13.3,
  "mood": "besuch",
  "lines": [
   {
    "see": "S",
    "text": "Vera an Einheit eins. Jemand behauptet: Hier kommst du nicht durch.",
    "at": 0.3
   },
   {
    "see": "*",
    "text": "Dieser Jemand steht gerade hinter der Kamera. Und grinst.",
    "do": "schatten",
    "at": 4.03
   },
   {
    "see": "*",
    "text": "Gegenbeweis: alle Datenkerne holen.",
    "do": "winkt",
    "at": 7.0
   },
   {
    "see": "E",
    "text": "Dann grünes Tor. Aufzeichnung an Jemand zurücksenden. Ende.",
    "do": "weg",
    "at": 9.22
   }
  ]
 },
 {
  "id": "s0",
  "time": 5.9,
  "lines": [
   {
    "see": "E",
    "text": "Sensationell! Drei von drei!",
    "at": 0.3
   },
   {
    "see": "E",
    "text": "Das ist das beste Ergebnis seit Beginn der Aufzeichnung.",
    "at": 2.13
   },
   {
    "see": "E",
    "text": "Die Aufzeichnung begann heute.",
    "at": 4.52
   }
  ],
  "mood": "jubel"
 },
 {
  "id": "s1",
  "time": 4.33,
  "lines": [
   {
    "see": "E",
    "text": "Der Jubel beim letzten Mal war zu groß.",
    "at": 0.3
   },
   {
    "see": "E",
    "text": "Ich habe ihn kleiner gestellt.",
    "at": 2.28
   },
   {
    "see": "E",
    "text": "Bravo.",
    "at": 3.66
   }
  ]
 },
 {
  "id": "s2",
  "time": 3.62,
  "lines": [
   {
    "see": "E",
    "text": "Viel Jubel. Keine Fragen.",
    "at": 0.3
   },
   {
    "see": "E",
    "text": "Vor allem nicht nach den Kernen.",
    "at": 1.98
   }
  ]
 },
 {
  "id": "s3",
  "time": 3.91,
  "lines": [
   {
    "see": "E",
    "text": "Auftrag erfüllt. Der Architekt wird informiert. Er wird es nicht mögen.",
    "at": 0.3
   }
  ]
 },
 {
  "id": "s4",
  "time": 0,
  "lines": [
   {
    "see": "E",
    "text": "Vier Kerne. Sehr gut.",
    "at": 0
   },
   {
    "see": "E",
    "text": "Jetzt nur noch ein paar Missionen.",
    "at": 0
   },
   {
    "see": "E",
    "text": "Wie viele ein paar sind, wird noch berechnet.",
    "at": 0
   }
  ]
 },
 {
  "id": "t0",
  "time": 13.3,
  "lines": [
   {
    "see": "S",
    "text": "Ausführliche Erklärung. Dauer: unbekannt.",
    "at": 0.3
   },
   {
    "see": "W",
    "text": "Für Informationen zu Drohnen: wähle die Eins.",
    "at": 2.8
   },
   {
    "see": "T",
    "text": "Zu Feldern: die Zwei.",
    "at": 5.31
   },
   {
    "see": "E",
    "text": "Zu Türen: die Drei.",
    "at": 6.75
   },
   {
    "see": "S",
    "text": "Zu Tarnung: die Vier.",
    "at": 8.14
   },
   {
    "see": "*",
    "text": "Zu Datenkernen: die Fünf.",
    "at": 9.56
   },
   {
    "see": "S",
    "text": "Für ein persönliches Gespräch: die Null.",
    "at": 11.15
   }
  ]
 },
 {
  "id": "t1",
  "time": 17.69,
  "lines": [
   {
    "see": "W",
    "text": "Wachen sehen nur, was in ihrem roten Licht liegt.",
    "at": 0.3
   },
   {
    "see": "B",
    "text": "Kisten sind blickdicht. Hinter einer Kiste bist du sicher.",
    "at": 2.56
   },
   {
    "see": "S",
    "text": "Nun zu den Grundlagen. Eine Drohne ist ein Ding, das fliegt.",
    "at": 5.39
   },
   {
    "see": "S",
    "text": "Fliegen ist wie Fallen. Nur ohne Ankommen.",
    "at": 8.51
   },
   {
    "see": "W",
    "text": "Apropos ankommen. Wachen drehen sich um. Dann kommt auch ihr Licht woanders an.",
    "at": 10.78
   },
   {
    "see": "S",
    "text": "Du bist ebenfalls eine Drohne. Das hätte ich zuerst sagen sollen.",
    "at": 14.8
   }
  ]
 },
 {
  "id": "t2",
  "time": 19.37,
  "lines": [
   {
    "see": "T",
    "text": "Bodengitter: Grau ist sicher. Rot ist Strom.",
    "at": 0.3
   },
   {
    "see": "H",
    "text": "Dunkle Nische: Wachen sehen dich dort nur aus der Nähe.",
    "at": 3.06
   },
   {
    "see": "L",
    "text": "Köder: drauffliegen, Lärm machen, verschwinden.",
    "at": 5.8
   },
   {
    "see": "S",
    "text": "Nun zu den Grundlagen. Ein Feld ist ein Stück Boden.",
    "at": 8.8
   },
   {
    "see": "S",
    "text": "Der Boden ist unten. Wäre er oben, hieße er Decke.",
    "at": 11.55
   },
   {
    "see": "S",
    "text": "Apropos Decke. Dir wird im Weltall nie warm. Weiter im Text. Es gibt keinen weiteren Text.",
    "at": 14.45
   }
  ]
 },
 {
  "id": "t3",
  "time": 19.72,
  "lines": [
   {
    "see": "D",
    "text": "Blaue Tore öffnen sich, wenn alle blauen Schalter an sind.",
    "at": 0.3
   },
   {
    "see": "P",
    "text": "Das violette Tor will drei Ziffern. Sie stehen beim Fragezeichen. Rückwärts.",
    "at": 3.02
   },
   {
    "see": "E",
    "text": "Das grüne Tor ist der Ausgang. Aber nur mit allen Datenkernen.",
    "at": 7.11
   },
   {
    "see": "E",
    "text": "Nun zu den Grundlagen. Eine Tür ist eine Wand, die es sich anders überlegt hat.",
    "at": 10.36
   },
   {
    "see": "E",
    "text": "Durch Türen kann man hindurchfliegen. Dazu musst du hinfliegen.",
    "at": 14.18
   },
   {
    "see": "S",
    "text": "Apropos fliegen. Dafür ist die Eins zuständig.",
    "at": 17.09
   }
  ]
 },
 {
  "id": "t4",
  "time": 13.77,
  "lines": [
   {
    "see": "S",
    "text": "Die Tarnung hat eine Ladung. Jeder Datenkern lädt sie wieder auf.",
    "at": 0.3
   },
   {
    "see": "W",
    "text": "Nicht in eine Wache hineinfliegen. Das merkt sie trotzdem.",
    "at": 3.45
   },
   {
    "see": "S",
    "text": "Nun zu den Grundlagen. Unsichtbar bedeutet: Niemand sieht dich.",
    "at": 6.6
   },
   {
    "see": "S",
    "text": "Du siehst dich dann auch nicht. Keine Panik. Du bist noch da.",
    "at": 9.98
   },
   {
    "see": "S",
    "text": "Wahrscheinlich.",
    "at": 12.93
   }
  ]
 },
 {
  "id": "t5",
  "time": 12.73,
  "mood": "besuch",
  "lines": [
   {
    "see": "*",
    "text": "Datenkerne sind gelb. Alle mitnehmen. Erst dann öffnet der Ausgang.",
    "at": 0.3
   },
   {
    "see": "*",
    "text": "Nun zu den Grundlagen. Ein Kern ist innen. Außen ist außen.",
    "at": 4.27
   },
   {
    "see": "*",
    "text": "Was in den Datenkernen ist, darf ich dir nicht",
    "do": "schatten",
    "at": 8.06
   },
   {
    "see": "*",
    "text": "Korrektur. Das weiß ich nicht. Nächste Frage.",
    "do": "weg",
    "at": 10.02
   }
  ]
 },
 {
  "id": "t6",
  "time": 19.2,
  "mood": "muede",
  "lines": [
   {
    "see": "S",
    "text": "Bitte warten. Alle Veras sind im Gespräch.",
    "do": "warten",
    "at": 0.3
   },
   {
    "see": "S",
    "text": "Es gibt nur eine Vera.",
    "do": "warten",
    "at": 5.2
   },
   {
    "see": "S",
    "text": "Du bist auf Platz eins der Warteschlange. Seit elf Jahren.",
    "do": "warten",
    "at": 8.55
   },
   {
    "see": "S",
    "text": "Persönliches Gespräch beginnt. Hallo. Persönliches Gespräch beendet.",
    "at": 14.23
   }
  ]
 },
 {
  "id": "t7",
  "time": 3.05,
  "lines": [
   {
    "see": "S",
    "text": "Noch eine Frage? Eins bis fünf. Oder auflegen.",
    "at": 0.3
   }
  ]
 },
 {
  "id": "t8",
  "time": 4.47,
  "mood": "muede",
  "lines": [
   {
    "see": "S",
    "text": "Du drückst nichts. Ich warte. Ich habe nichts anderes vor.",
    "at": 0.3
   }
  ]
 },
 {
  "id": "t9",
  "time": 4.25,
  "lines": [
   {
    "see": "S",
    "text": "Diese Taste hat keine Funktion. Du hast sie trotzdem gedrückt. Das wird notiert.",
    "at": 0.3
   }
  ]
 }
]
