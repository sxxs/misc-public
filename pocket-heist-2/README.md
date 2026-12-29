# Einheit Eins

Unterzeile: Nur noch drei Kerne. Hieß bis 2.11 „Pocket Heist 2“. Ordner, Adresse, Speicherschlüssel (`heist2.`) und Codes (`PH2-`) behalten den alten Namen, damit Links und Spielstände gültig bleiben.

Eigenständiges, statisches Browserspiel für zwei Personen. Öffne das Verzeichnis über HTTP, etwa mit `python3 -m http.server 8000`. Alternativ erzeugt `node offline.mjs` eine HTML-Datei zum Öffnen per Doppelklick. Node 22.12+ genügt, npm-Pakete sind nicht erforderlich.

## Zu zweit spielen

1. Im Editor eine Mission verändern oder mit dem Blatt-Symbol ein neues Raster anlegen. Ein zweiter Klick auf eine Wache dreht sie. Das Raster-Symbol öffnet Größe und PIN.
2. Testen und über „Level teilen“ den PH2-Code weitergeben. Die Prüfung kontrolliert die Erreichbarkeit mit Schaltern und Hinweisen. Das Timing muss man selbst testen.
3. Die zweite Person öffnet „Code laden“, sammelt alle Kerne und erreicht den Ausgang. Nach Erfolg oder Fehlschlag lässt sich der Lauf mit „Replay teilen“ als PH2R-Code zurückschicken.
4. Links setzen Zugriff auf dieselbe Spieladresse voraus. Die Codes funktionieren auch zwischen zwei Offline-Dateien der gleichen Version.

## Steuerung

- **Finger:** Tippen schickt die Drohne auf ein Feld, sie meidet dabei Stromfelder. Ein Finger, irgendwo aufgesetzt und gezogen, lenkt sie direkt, beim Loslassen hält sie am nächsten Feld. Zwei Finger verschieben und zoomen die Kamera.
- **Maus und Tasten:** Klicken oder WASD und Pfeiltasten entlang der Rasterachsen. Ziehen schwenkt, das Mausrad zoomt. Leertaste tarnt (eine Ladung, der Ring unter der Drohne erlischt dabei in sechs Stücken und bleibt dunkel; der nächste Kern lädt sie auf, wenn dich bis dahin keine Wache bemerkt; ab Mission 7 ist sie kaputt), Esc pausiert, R startet neu.
- **Schlüssel:** Eine Fassung antippen steckt den Kern mit dem grauen Ring hinein, noch einmal antippen zieht ihn heraus (auch mit dem Knopf oder Taste E).
- **Kamera:** fliegt von selbst mit. Nach dem Umsehen bleibt sie, wo man sie hingeschoben hat, bis zum nächsten Befehl oder Tipp auf das Fadenkreuz.
- **Telefon:** „Genauer, bitte“ im Briefing ruft Vera an. Tasten 1 bis 5 erklären Drohnen, Felder, Türen, Tarnung und Kerne: zuerst das Nützliche, dann alles ab Adam und Eva. Für gelbe Tore, defekte Tarnung und Kerne im Rücken gibt es eigene Antworten (`t3g`, `t4k`, `t5r`). Auflegen geht jederzeit. Nach drei Fehlschlägen in einer Mission fragt Vera einmal, ob sie eine Wache anrufen soll (Taste 6): Die schläft dann ein, bis die Mission geschafft ist.
- **Editor:** Zwei Finger bewegen immer die Ansicht, ein Finger benutzt das Werkzeug. Das Werkzeug Hand verschiebt, dreht und löscht Dinge. Wer mit einem Stift zeichnet, schiebt die Ansicht mit einem Finger.

Vor jeder Mission erklärt Vera den Auftrag, reihum in drei Fassungen (für eigene Level gibt es drei allgemeine). „Los“ überspringt sie, ein zweiter Versuch beginnt ohne Briefing.

Der letzte Entwurf und zwölf abgeschlossene Läufe bleiben lokal im Browser. Keine Anmeldung, kein Serverzustand. Die Codes enthalten das Level einschließlich Rätsellösung und sind nicht als manipulationssicher gedacht. Die erste Spielversion hat ein eigenes Format.

## Technik

- `engine.js` simuliert bei 60 festen Schritten pro Sekunde. Eingaben werden mit dem aktuellen Schritt gespeichert. Sichtprüfung und Lichtkegel nutzen dieselbe Rasterabtastung.
- `view.js` kombiniert in Blender vorgerenderte Modelle, eine generierte Schachtkulisse, prozedurale Metalloberflächen und animierte Canvas-Lichtschichten. Der Boden liegt in einem eigenen Puffer.
- `haze.js` legt die Luft als eigene WebGL-Ebene darüber. Jeder Bildpunkt läuft seine Sichtlinie durch ein Nebelfeld ab, bis er auf die Kulisse trifft (Höhenkarte). Lampen, Kerne und Sichtkegel beleuchten den Nebel (Lichtkarte), schwebende Drohnen schieben ihn weg (Spurkarte). Auf langsamen Geräten sinkt erst die Auflösung, dann fällt die Ebene weg.
- Zweite Drohne (`Z`): Sie fliegt von Anfang an mit, beide müssen zum Ausgang. In solchen Leveln ruft der Köder beliebig oft und verstummt, sobald ein Schlüssel eingesteckt wird. `links:[[TorX,TorY,FassungX,FassungY],…]` legt fest, welches Tor an welcher Fassung hängt, sonst ist es die nächste.
- Schwierigkeit: `harder` in `engine.js` enthält schwerere Fassungen (4, 6, 7, 8, 10, 12). Sie kommen, wenn zwei der letzten drei neuen Missionen beim ersten Versuch gelungen sind, oder über den Schalter auf der Karte der Mission. Vom zweiten Fehlschlag an brauchen die Wachen unmerklich länger, um jemanden zu erkennen (`mercy`). Sichtbare Hilfe gibt es nur auf Wunsch: Welche Wachen ans Telefon gehen, steht in `rests`, der Anruf in `offer`, `listening` und `ring` (`app.js`). Wer 90 Sekunden lang nichts Neues schafft, bekommt über Funk einen Tipp, nach weiteren 90 den zweiten (`tips` in `app.js`).
- Beiwerk (`props` in `view.js`) steht nur dort, wo niemand hinkommt, oder liegt flach. Die Modelle rechnet `werkzeug/spuren.py`. `"wait": 1.5` in einer Zeile von `briefings.js` lässt danach so lange Stille, damit man etwas ansehen kann.
- Schlüsselkern (`k`), Fassung (`F`) und gelbes Tor (`G`): Das Tor ist offen, solange der Schlüssel in der nächstgelegenen Fassung steckt. Im Replay steht das Umstecken als `[Schritt,'use',y*32+x]`. `cloak:false` in einem Level schaltet die Tarnung ab.
- Wachen mit offenem Rücken stehen im Level unter `backs` als `[x, y, 'Kerne']`: ein bis drei Zeichen, `*` für einen Kern, `k` für einen Schlüssel. Ist der Dieb höchstens 1,3 Felder hinter der Wache, springen alle Kerne zu ihm und die Wache schläft für immer (Ereignis `drain`, `asleep` an der Wache). Wer die Wache selbst antippt, wartet ein Feld vor ihr, bis der Rücken zu ihm zeigt, und bleibt dort stehen. In der Übersicht und im Briefing schweben die Kerne über Wachen, deren Rücken man nicht sieht. Der Editor gibt einer angetippten Wache drei Kerne oder nimmt sie heraus. Einen Schlüssel im Rücken kann er nur bewahren. Die offene Klappe (`art/rueck3` bis `rueck13`) kommt aus `werkzeug/ruecken.py`, die Kerne darin, der Sprung zum Dieb und die Augen aus `view.js` (`rear`, `leaps`, `sleeper`).
- Nach einem Fehlschlag steht das Bild 0,7 Sekunden, bevor der Dialog kommt (`stand` in `app.js`, `freeze`, `dusk` und `mark` in `view.js`): Der Lichtkegel der Wache, die den Alarm gefüllt hat, flammt auf, die erwischte Drohne trägt einen roten Ring, bei einem Kurzschluss blitzt das Feld. Sind Wache und Drohne nicht im Bild, fährt die Kamera schnell hin (0,9 Sekunden). Ein Tipp kürzt ab, trifft aber keinen Knopf, R startet sofort neu. In der Simulation läuft dabei keine Zeit, `seer` und `struck` in `engine.js` dienen nur der Anzeige.
- Der Ring unter der Drohne zeigt die Ladung der Tarnung (`charging` in `view.js`): leer bleibt er dunkel, mit dem nächsten Kern gehen die sechs Stücke nacheinander wieder an. Kerne und Schlüssel vom Boden springen in 0,3 Sekunden zur Drohne (`hops`), gezählt sind sie sofort.
- `view.js` lässt die gerenderten Modelle beim Laden altern (`age`): Staub, Rost, Kratzer.
- `input.js` unterscheidet Tippen, Ziehen und Zwei-Finger-Gesten. Ein zweiter Finger macht rückgängig, was der erste begonnen hat.
- `briefings.js` enthält Veras Texte mit Zeitmarken, `briefing.js` spielt sie ab.
- Das Spiel beginnt mit einem Startbildschirm: der Schacht durch eine schlechte Kamera gesehen, ein Knopf macht dort weiter, wo man war (`welcome` in `app.js`; mit `?test` nur zusammen mit `&titel`). Geteilte Links führen daran vorbei.
- Das Symbol ist das Gesicht der Drohne: `werkzeug/symbol.py` rechnet `art/icon-*.png`, `logo.svg` ist danach gezeichnet. `datenschutz.html` beschreibt das Hosting bei GitHub Pages und muss beim Umzug auf eine eigene Domain angepasst werden.
- Vor der ersten Berührung erlaubt kein Browser Ton. Deshalb beginnt der Startbildschirm mit „Tippen zum Starten“ und hat ein eigenes Musikstück (`werkzeug/titel.py`).
- Ein schnelles Wischen ist genau ein Feld, ein liegender Finger fliegt weiter. Safari auf dem iPad beendet das Vollbild bei schnellem Wischen nach unten, das lässt sich nicht verhindern: Das Spiel hält dann an und bietet den Weg zurück oder den Home-Bildschirm an. Der Spielstand wandert als kurzer Code dorthin und auf jedes andere Gerät („Missionen“, „Spielstand“, `save.js`): kopieren, abtippen oder als Link schicken. Einlesen fügt nur hinzu.
- Die Missionen sind Kacheln auf einem Bildschirm. Zwischen ihnen sitzen die Filme als kleine Knöpfe an ihrer Stelle in der Geschichte, sonst ein Pfeil. Ein noch nicht freigespielter Film sieht aus wie keiner. Ein Lesezeichen am Knopf heißt: übersprungen, noch nicht zu Ende gesehen.
- Meldungen haben zwei Zeilen: oben Veras Funk, darunter Hinweise zur Bedienung (`toast` und `radio` in `app.js`). Jede ersetzt nur sich selbst, eine lange bleibt länger stehen.
- Wird die wartende Drohne entdeckt, steht der Alarmbalken über ihr oder, wenn sie nicht im Bild ist, an ihrem Gesicht am Rand. Der Rat nach einem Fehlschlag (`caughtHint`) nennt zuerst, was immer stimmt, offene Tore nur als Zweites.
- An der Wand hinter einem Kern hängt keine Lampe (`lamp` in `haze.js`), sie würde sein Leuchten überstrahlen.
- Auf dem Telefon bleibt beim Fliegen oben nur eine kleine Zeile. Safari auf dem iPhone kennt kein Vollbild für Webseiten; dort hilft „Zum Home-Bildschirm“ (`manifest.json`), der Vollbildknopf erklärt es.
- Missionen öffnen sich nacheinander. Wer in einer älteren Fassung schon weiter war, behält alles (`reached` in `app.js`).
- `film.js` zeigt die Filme: den Vorspann (`film/vorspann.mp4`) beim ersten Start der ersten Mission, „Auf dem Dach“ (`film/dach.mp4`) zwischen Mission 3 und 4, „Diebe“ (`film/diebe.mp4`) zwischen Mission 6 und 7, „Logbuch: Das Fest“ (`film/logbuch1.mp4`) zwischen Mission 8 und 9, „Logbuch: Kein Strom“ (`film/logbuch2.mp4`) zwischen Mission 10 und 11, „Die Lampen“ (`film/lampen.mp4`) nach Mission 11, „Logbuch: Der Plan“ (`film/logbuch3.mp4`) nach Mission 12, „Zwei Kerne“ (`film/dach2.mp4`) nach Mission 13. Jeder läuft einmal von selbst, danach über einen Knopf in der Missionsauswahl. Die Untertitel stehen dort mit Zeiten. Fehlt der Film oder hängt er drei Sekunden, geht das Spiel sofort weiter.
- `audio.js` spielt fertige Aufnahmen aus `klang/`: drei synchrone Musikspuren (Grund, Schlagzeug, Alarm), ein eigenes Stück für Menü und Editor, ein Raumrauschen, das dauernd schwankt, Geräusche, Schleifen, Stimme. Herkunft und Lizenzen stehen in `klang/QUELLEN.md`.
- `werkzeug/` erzeugt die Klänge (`musik.py`, `menue.py`, `triumph.py`, alle auf `orchester.py`; `geraeusche.py`, `stimme.py`) und mit Blender als Python-Paket (`bpy`) die Tore (`tore.py`), die offenen Rücken der Wachen (`ruecken.py`), Veras Kopf (`vera.py`) und die Szenen des Vorspanns (`vorspann.py`; `patina.py` legt danach Nebel, Staub, Schmutz und Korn wie im Hintergrundbild darüber, `filmton.py` macht den Ton). Das schlechte Kamerabild entsteht erst im Browser (`briefing.js`). Nach einer Textänderung in `briefings.js` muss `stimme.py` laufen.
- Eine leere Wache (`W`) versperrt den Weg, bis man ihr drei Kerne gibt. Danach fliegen zwei Drohnen abwechselnd (`wake` und `swap` in `engine.js`), beide müssen zum Ausgang.
- Wachen brauchen je nach Entfernung 0,13 bis 0,33 Sekunden, bis sie den Dieb erkannt haben. Alle Missionen sind ohne Tarnung lösbar, auch wenn man jedem Sichtkegel 0,4 Sekunden Abstand lässt.
- Replays tragen seit 2.1 die Nummer ihrer Regeln (`RULES` in `engine.js`), damit alte Codes weiter genau so ablaufen wie früher. Wer Bewegung, Wegsuche oder Sicht ändert, erhöht sie und behält das alte Verhalten für ältere Nummern.
- `lib/` enthält außerdem LZ-String (MIT), Lucide-Symbole (ISC/MIT), Barlow und IBM Plex Mono (OFL) samt Lizenzen.
- `node tests/play.mjs` löst alle dreizehn Missionen und die schwereren Fassungen ohne Tarnung und mit 0,4 Sekunden Reserve (Suche in `solve.mjs`), prüft Codes, die deterministische Wiedergabe, Editor, Sichtlinien und Briefings.
- `node tests/touch.mjs <Adresse> [Bilderordner]` spielt und baut im Browser mit echten Touch-Ereignissen (Playwright).
- `node tests/film.mjs <Adresse> [Bilderordner]` prüft die Filme und die Reihenfolge der Missionen im Browser: einmal, überspringbar, nie im Weg.
- `node tests/story.mjs` prüft ohne Browser die Liste der Filme (Reihenfolge, Platz im Spielstand-Code, Datei, Untertitelzeiten) und ob es zu jedem Funkspruch eine Aufnahme gibt. Es druckt, was man Mission für Mission zu lesen und zu hören bekommt.
- Version: `V` in `app.js` und jedes `?v=` in `index.html`.
