# Kein Pony (bis 3.6 „Trollchen 2“)

Der Held heißt Trollchen. Ordner, Speicherschlüssel und Cache heißen weiter `trollchen2`, sonst gehen Spielstände verloren.

Troll-Jump-'n'-Run: Ziel ist die grüne Tür, das Bild schummelt. Oben Tusche, unten Kratzbild.
56 Level in 7 Welten, 12 Unterwelten, Tagesturm, Endlosturm, Level-Editor mit Prüfer. Vanilla JS, kein Build.

## Dateien

- `sim.js`: Simulation mit festen 120 Schritten pro Sekunde, ohne DOM. Gleiche Eingaben ergeben immer denselben Lauf. Darauf bauen Geist, Vorführung und Prüfer auf.
- `levels.js`: `WORLDS` und `LEVELS` als reine Daten (Karte 18×24, `bodies`, `rules`, `signs`)
- `unten.js`: die Unterwelten (`UNTEN`, Schlüssel = Index des Levels darüber), gleiches Format wie `levels.js`
- `solver.js`: sucht einen Weg in der echten Simulation, in Node und als Web Worker
- `proof.js`: **generiert**, je Level und Unterwelt (`TProofU`) ein gefundener Lösungsweg (für „Vormachen“ und die Blitz-Zeit)
- `tower.js`: 18 Etagen-Bausteine, zufällig gestapelt (Tagesturm: Datum als Seed)
- `audio.js`: Musik und Geräusche (Web Audio), Kommentator. Die alten Sprachclips liegen in `speech/` (Version 1 in `../trollchen/` benutzt sie mit), neue in `stimme/`
- `stimme.js`: welche Sätze eine Aufnahme haben. `akte.js`: Unfallakte. `duell.js`: „Horsts Kekse“ (Räume, Fallen, Computer-Horst), ohne DOM
- `musik.js`: drei Ohrwürmer (`SONGS`, ein Zeichen je Sechzehntel, 16 je Takt, `!` ist die Hupe). Unten läuft derselbe rückwärts als langsamer Dub. `M.want(0..2, 'oben'|'unten')` oder `M.want('3')` für ein älteres Stück aus `audio.js`
- `stift.js`: die zwei Stifte (`P.world(w)` Tusche, `P.use(ctx, 3)` Kratzen), alle Figuren, Hüte und Dinge. `fonts.css`: eingebettete Schriften (OFL)
- `render.js`: Bild, Übergänge, Kartenbilder. `main.js`: Ablauf, Eingabe, Kommentare, Freispielen, Speichern. `menue.js`: Titel, Karte, Schrank, Werkstatt, Spieler, Technik (alles in `#map`). `editor.js`: Editor
- `app.js`: Unterschiede in der iOS-App (Capacitor), im Browser ohne Wirkung. Spielstände nur mit `TApp.set` und `TApp.del` schreiben (sie landen zusätzlich im nativen Speicher), Links nur mit `TApp.adresse()` bauen, Dateien nur mit `TApp.datei` herausgeben. Die App braucht das Plugin `@capacitor/preferences`
- `share.js`: Level als Link (`#l=`). Links sind fremde Daten: Nur was in den Listen dort steht, kommt durch

## Adresse

- Entwickelt wird dieser Ordner in einem eigenen Repository. Im öffentlichen liegt eine Kopie, die ein Skript dorthin bringt: Änderungen nur an der Quelle, sonst verweigert es die nächste Veröffentlichung
- Das Spiel liegt auf dem eigenen Server unter `hierkeinpony.de` (`hier-kein-pony.de` leitet dorthin). Einrichten und Prüfen: `tools/server/ANLEITUNG.md`
- Der Server holt nur diesen Ordner von `main`, ohne `tools/`. Nichts darf mit `../` hinausgreifen (`pruefen.js` achtet darauf), keine Inline-Skripte (`Content-Security-Policy` in `tools/server/htaccess`)
- `umzug.js` leitet die alte Adresse weiter (`LIVE = true`) und übergibt alle Spieler hinter dem `#`. `umzug()` in `main.js` prüft sie mit `gelesen`, fragt nach, wenn hier schon jemand spielt, und übernimmt jedes Paket nur einmal (`trollchen2_umzug`)
- Neue Daten im Browser oder neue Verbindungen: `datenschutz.html` mitändern

## Vor jedem Push

```
node tools/pruefen.js          # eine Sekunde: Beweise nachspielen, Versionen, Dateiliste des Service Workers, Aufnahmen
node tools/spieltest.mjs       # etwa 20 Sekunden: Menüs, Modi, Links, Speichern, zwei Tabs, ohne Netz (Playwright); mit Wort dahinter nur passende Tests
```

`tools/vorschau.mjs` zeichnet `vorschau.png` für Links in Messengern und die drei Symbole `icon-*.png` neu.

## Menü

- `G.mode`: `play`, `pause`, `card`, `map` (alle Menüseiten, welche sagt `TMenue.seite`), `editor`. `toMenu()` in `main.js` ist der einzige Eingang ins Menü; ein unterbrochener Lauf wartet in `G.back` und geht mit „Weiter“ dort weiter
- Der Titel hat einen großen Knopf (`weiter()` in `menue.js`). Neues kommt hinter eine der vorhandenen Seiten, nicht als weiterer Knopf auf den Titel. Türme, Kekse und Werkstatt erscheinen erst nach drei Leveln
- Jede Seite hat oben links einen Zurück-Pfeil zum Titel. Esc und die Zurück-Taste des Telefons tun dasselbe (`TMenue.zurueck`, ein Eintrag im Verlauf als Reserve)
- Nach einem Level ohne Neuigkeit geht es ohne Karte weiter; eine Karte gibt es ab drei Stürzen, bei Funden, Mutproben und am Ende einer Welt
- Der erste Besuch beginnt direkt in Level 1. `#l=` Level per Link (bleibt in `save.post`), `#s=N` Level der Geschichte, `#turm` Turm von heute
- Hat ein anderer Tab gespeichert, schreibt dieser nicht mehr (`alt`) und lädt beim nächsten Blick neu
- Sprachaufnahmen liegen in einem eigenen Cache (`trollchen2-stimme-1` in `sw.js`). Wird ein Satz unter gleichem Namen neu aufgenommen, die Nummer erhöhen

## Nach Änderungen an Physik, Leveln oder Turm

```bash
node tools/verify.js           # alle 56 Level und 12 Unterwelten, schreibt proof.js nur, wenn alle bestehen (ca. 2 min)
node tools/verify.js 4 104     # nur Level 4 und die Unterwelt darunter, ohne proof.js
node tools/verify-tower.js 30  # die nächsten 30 Tagestürme und Stichproben
node tools/verify-tower-all.js # alle 4896 Turm-Kombinationen (dauert lange, im Hintergrund starten)
```

```bash
node tools/spielraum.js        # wie gutmütig sind die Sprünge? Alle Räume, ca. 2 min; mit `keks` dahinter samt Keks oder Socke
```

Sucht je Raum den gutmütigsten Weg und nennt, wie weit der Absprung daneben liegen darf (in Millisekunden). Unter 100 ist
unfair, ab 300 bequem. Gemessen wird nur der Zeitpunkt des Absprungs, nicht Überraschungen, das Lenken in der Luft oder
der Weg zum Kellerloch. Welt 7 wird mit den Figuren aus `plan` gemessen.

Geprüft wird jedes Level zweimal: normal und mit einer ungeschickten Figur (95 % Tempo, 97 % Sprungkraft,
größere Trefferfläche). Außerdem muss der Keks erreichbar sein,
und in Leveln mit Keller die Socke und das Loch in einem Lauf.

```bash
node tools/sackgassen.js       # alle Level, Unterwelten und Turmetagen (ca. 6 min, im Hintergrund starten)
node tools/sackgassen.js 5 u46 t3
```

Sucht Stellen, an denen man weder gewinnen noch sterben kann: `verify.js` zeigt nur, dass es einen Weg gibt. Die Suche
nimmt Stichproben, ein ✓ ist also kein Beweis. „vermutlich“ und „unklar“ erst nachspielen (`way` enthält die Tasten, je
0,1 s eine). Typische Ursachen: ein Aufzug, der ohne den Spieler fährt, ein Steg, der die Stacheln abdeckt, und
Figuren, die den letzten Stachel zustellen (dann `neu`: der Knopf zum Aufräumen blinkt).
Der Prüfer beweist nur „schaffbar“. „Keinen Weg gefunden“ heißt nicht „unmöglich“.

`node tools/verify-duell.js` prüft die sechs Räume von „Horsts Kekse“, `node tools/verify-duell.js 4 2` lässt zusätzlich in Raum 2 einen Testspieler gegen Horst antreten.

## Stimme

Der Erzähler ist mit ElevenLabs aufgenommen: 77 kurze Clips aus Version 1 und alle festen Sätze aus Version 2 (`stimme/`). Neue Sätze sind Textblasen, bis es eine Aufnahme gibt.
Stimme: „Chris Beck - Witty, Energetic and Bright“ (`SfAtBxtKeIJ5PJmhPaty`), Modell `eleven_v3`, stability 0.5, similarity 0.75, style 0.2. Das sind die Standardwerte in `tools/aufnehmen.mjs`. Modell und Werte der alten Clips sind nicht überliefert, diese hier sind nach Gehör gewählt.

Neue oder geänderte Sätze aufnehmen (im Ordner `trollchen2`, der Key kommt nur aus der Umgebung und gehört nie ins Repo):

```bash
node tools/aufnehmen.mjs --liste                                      # was fehlt, ohne Key
node --env-file=<Datei mit ELEVENLABS_API_KEY> tools/aufnehmen.mjs --stimme   # nimmt nur Fehlendes auf
node tools/aufnehmen.mjs --nochmal "Text"                             # Aufnahme verwerfen, danach wieder --stimme
```

Danach prüfen: Clips mit Whisper (`large-v3-turbo`, Deutsch) transkribieren und mit `tools/saetze.js` vergleichen, Pausen mit `ffmpeg -af silencedetect` suchen. Beim ersten Durchgang (323 Sätze) waren sechs Clips undeutlich, einer hatte fast drei Sekunden Pause.
- Undeutlich: bis zu dreimal neu aufnehmen, die beste Fassung behalten. Einzelne Laute wie „Gähn.“ erkennt Whisper nie, die nach Gehör prüfen
- „Dreimal aufs Trampolin …“ (`rcragh1gk3`) kam jedes Mal mit langer Pause. Sie ist herausgeschnitten: `silenceremove=stop_periods=-1:stop_duration=0.6:stop_threshold=-45dB`. Nach einer Neuaufnahme wiederholen

Herkunft: Die Clips aus Version 1 entstanden am 24.05.2026, 14:13 bis 14:39 UTC (Zeitstempel in ihrer C2PA-Signatur). Die Stimme kam 42 Sekunden vor dem ersten Clip ins ElevenLabs-Konto, der Hörvergleich hat sie bestätigt. `eleven_v3` klang den alten Clips ähnlicher als `eleven_multilingual_v2`, die alten klingen etwas mehr nach Studio. Das damalige Modell stünde nur in der ElevenLabs-History (`GET /v1/history`, Recht `speech_history_read`).

`tools/saetze.js` sammelt alle Sätze aus den Quelltexten, `tools/aufnehmen.mjs` nimmt die fehlenden auf (Anleitung oben in der Datei) und trägt sie in `stimme.js` ein.
Der Dateiname ist eine Prüfsumme des Textes: Wer einen Satz ändert, muss ihn neu aufnehmen, sonst ist er wieder stumm. Danach Version erhöhen.

- Eine Stimme für alles, keine zweite daneben. Sätze mit wechselnden Zahlen bleiben stumm
- Ein angefangener Satz wird beim Wechsel in ein anderes Level zu Ende gesprochen. Muss er einem neuen weichen, wird er kurz ausgeblendet (`still` in `audio.js`), nie hart abgeschnitten
- Es spricht immer nur ein Clip. Levelsätze (`say(t, 1, 1)`) lösen andere ab, allgemeine Sätze unterbrechen keinen Levelsatz
- Kein Satz verrät eine Falle, bevor sie zuschlägt
- Verdrehte Redensarten stehen in `REDEN` (`main.js`), nach Anlass sortiert, gemerkt in `save.rd` nach Prüfsumme. Die erste ist immer die vom Ponyhof. Danach mindestens zweieinhalb Minuten Abstand, und keine kommt wieder, bevor alle ihres Anlasses dran waren. Höchstens jede fünfte handelt von Ponys, sonst ist der Titelwitz verbraucht. Nach „Reingelegt.“ kommt wirklich eins

## Horsts Kekse

Einer holt fünf Kekse nacheinander, Horst stellt Fallen: Tippen in die Luft ergibt einen Stachel, auf den Boden ein Loch, ganz oben einen Klotz. Zu zweit (nach jeder Schicht wird getauscht) oder gegen den Computer.
Jede Falle kündigt sich an, kostet einen Punkt (Klotz zwei) und verschwindet wieder. Neben Start und Tür geht nichts. Es gibt keine Medaillen. Ein zweiter laufender Spieler wäre ein anderes Spiel: Prüfer, Geist und Vorführung kennen genau eine Figur.

## Spieler, Akte, Pannenfilm

- Mehrere Spieler je Gerät: `trollchen2_leute` führt die Liste, der erste behält den Schlüssel `trollchen2_v1`. Wechseln lädt die Seite neu. „Sichern“ schreibt eine Datei, „Laden“ legt daraus einen neuen Spieler an (`gelesen` lässt nur Bekanntes durch: neue Felder im Spielstand dort eintragen)
- Eigene Level der anderen Spieler stehen unter „Eigene Level“ zum Reinfallen, der Erbauer sieht, wer wie oft gestürzt ist (`trollchen2_opfer`)
- Die Unfallakte (`akte.js`) zeigt nur gezählte Zahlen, höchstens drei Einträge je Blatt, keine Diagramme
- Pannenfilm: `G.takes` hält die Eingaben der letzten Versuche, `film()` spielt alle gleichzeitig neben dem Siegerlauf ab
- Der Trommelwirbel vor der Tür kommt zufällig, mit und ohne Falle dahinter, damit er nichts verrät

## Kacheln

`#` Boden, `^` Stachel, `~` Brösel, `o` unsichtbar, `x` Scheinboden, `w` Pappstachel, `T` Trampolin,
`(` `)` Laufband, `K` Keks, `S` Start, `D` Tür. Gibt es in `bodies` eine `door`, zählt nur sie.

## Regeln

`{ on: [Bedingung, ...], do: [[Sekunden, Aktion, ...]], rep: 1 }`

- Bedingungen: `zone touch bonk time near air ground bodyin jump idle cookie`, in Welt 7 auch `held free doll`
- Aktionen: `set go patrol wrap chase chasex drop stop tp tpp hide grav ctl kick moon wrapx lock unlock pause txt wake` und Darstellung (`say voice dark shake` …)
- Neue Kacheln, Körper oder Aktionen, die der Editor nutzen soll, auch in `share.js` eintragen.

Wachen: `k: 'guard'`, `mv: { m: 'guard', to: [x, y] }`. Sie pendeln, erschrecken kurz, wenn sie
Trollchen sehen, und rennen dann los. Ein Sprung auf den Kopf macht sie kurz benommen.

## Welt 7: Pappfiguren

Wo Trollchen stürzt, bleibt eine feste Pappfigur stehen (Kachel `P`), auch in den nächsten Versuchen. Die Figuren sind Teil der Simulation: `new Sim(level, { dolls: [[Spalte, Zeile], …] })`, `layDoll(sim)` liefert die Liste für den nächsten Versuch.

- Im Level: `dolls: 3` (so viele bleiben, dann zerbröselt die älteste, die auf keinem Knopf steht), `plan: [[c, r], …]` (gewollte Plätze in Reihenfolge), `zettel` (Horsts Nachricht vor dem Level, erscheint einmal, `save.zettel` ist eine Bitmaske; `{mal}` wird die echte Sturzzahl)
- Eine Figur rutscht bis auf festen Grund, deckt Stacheln ab und hält aufsteigende Stacheln unten. Verschwindet der Boden, fällt sie, aber nie auf den Spieler. Beim Tod im Stachel steht sie in genau dieser Stachelkachel. An Start, Tür, Keks und im Startplatz von Körpern bleibt nichts stehen, ein Sturz aus dem Bild hinterlässt nichts
- Bedingungen `held` / `free` (Spieler oder Figur in der Zone) und `doll` (nur Figuren), jeweils mit einer Zone oder mehreren Listen `[x, y, w, h]`: dann alle zugleich. Aktion `rise`: alle stehen auf und rennen los, im nächsten Versuch stehen sie wieder an ihrem Platz. `neu` lässt den Neustartknopf wackeln. Ein `deco` mit Haut `besen` ist Horst: Er fegt weg, worüber er läuft
- Der Prüfer beweist jede Etappe von `plan` einzeln (dort stürzen, die anderen bleiben stehen), dann Tür und Keks, und er meldet jede Figur, ohne die es auch ginge. In `proof.js` stehen die Etappen in `p`. „Vormachen“ spielt sie nacheinander, danach liegen die Figuren des Spielers wieder da
- Vier Kacheln Höhe brauchen genau eine Figur, fünf nur einen Sprung auf einen Kopf. Ein Stachelfeld ist ab sieben Kacheln sicher zu breit
- Jede zweite Pointe richtet sich gegen das Opfern selbst (umsonst, im Weg, am falschen Knopf). Sonst wird aus dem Witz eine Gebühr
- Wer nicht mehr sterben kann und feststeckt, muss vom Neustartknopf erfahren (Satz und `neu`)
- Dritte Medaille ist „Sparsam“ (höchstens so viele Figuren wie `plan` seit dem Aufräumen). Kein Geist, kein Pannenfilm, nicht im Editor und nicht in Links (`share.js` lässt nichts davon durch)

## Schilder

`signs: [{ at: [x, y], t, alt, post: 1 }]`: `alt` ersetzt den Text ab fünf Stürzen, `post` stellt das Schild auf einen Pfahl.
Ein Pfeil am Textende (`→`) oder Anfang (`←`) macht daraus einen Wegweiser. Schilder ändern nichts am Spiel.

## Schwierigkeit

- Ab Level 2 braucht jedes Level mindestens zwei Pointen. Die zweite trifft den, der die erste gerade verstanden hat. Schwerer heißt neue Überraschung, nicht pixelgenauer Sprung: Die ungeschickte Figur im Prüfer muss es schaffen
- Der Grundgag: Man glaubt sich schon am Ziel, dann geht noch etwas auf. Nicht in jedem Level, sonst wird es erwartbar. Die letzte Falle auch immer wieder anders bauen (Boden, Säge aus der Tür, Steuerung, Kellerloch)
- Köder und Wechsel: Ein Level bringt einen Reflex bei, das nächste bestraft genau ihn. Gebaute Paare: Lücke, die mitkommt → Lücke, die bleibt (2 → 3), unsichtbarer Boden → unsichtbarer Block überm Loch (12 → 13), Tür erreicht → Tür steht wieder am Anfang (26 → 27), erste Linie dreht die Steuerung → zweite ist nur ein Strich (33), Stillstehen hilft → Stillstehen sticht (36 → 37), Rand ist offen → Rand hat Stacheln (38), Pausenblock hält die Maschinen an → der zweite weckt sie (42), Pappstacheln → echte → wieder Pappe (45). Der Köder darf nichts versprechen, was das Spiel vorher nicht wirklich so gemacht hat, sonst ist es nur Zufall
- Tödliches (Säge, Wache, Klotz) erscheint nie näher als drei Kacheln an der Stelle, die es auslöst. Der Prüfer meldet Verstöße, beweist sonst aber nur, dass es einen Weg gibt, nicht dass er fair ist
- Eine flüchtende Tür darf nicht durch die Figur fliegen, sonst gewinnt man aus Versehen (`tp` statt `go`)
- Die Musik folgt den Stürzen in Runden zu 12 (`inRound`, `M.mood`): bei 3, 6 und 9 je einen Halbton höher, bei 10, 11 und 12 je 6 % schneller, beim 13. wieder Grundton und normales Tempo. Der Erzähler sagt etwas beim dritten Halbton und beim Neubeginn. Neues Level oder Karte: alles normal

## Tipps

`TIPS` in `levels.js`: je Level zwei Texte, erst kryptisch, dann deutlicher. Ändert sich ein Level, den Tipp mitprüfen.
Der Knopf oben ist immer da und hält das Spiel an: kryptisch, dann deutlicher, dann „Vormachen“, ab zehn Stürzen „Überspringen“ (`save.skip`). Eigene Level haben `tip` (im Editor, Reiter Welt).

## Mutproben

`DARES` in `levels.js`: freiwillige Zusatzaufgabe für ein Level (`jumps`, `stop`, `unseen`, `rule`), geprüft von `dareFail`/`dareWon` in `sim.js`.
Beide lesen nur den aktuellen Zustand, deshalb kann der Prüfer sie beweisen. Sichtbar erst, wenn das Level geschafft ist. Preise: zwei Hüte.

## Fehlerberichte

„Fehler melden“ (Pause) und „Code & Log“ (Editor, Reiter Welt) exportieren Levelcode und die letzten Versuche als JSON.
Die Simulation ist deterministisch, deshalb lässt sich jeder Versuch exakt nachspielen:

```bash
node tools/replay.js bericht.json      # alle Versuche: Ereignisse, Ende, Abweichung von der Aufzeichnung
node tools/replay.js bericht.json 2    # nur Versuch 2, mit Position alle 0,25 s
```

Stimmt das Nachspielen, der Spieler hat aber etwas anderes gesehen, liegt der Fehler in `render.js`.

## Sonst

- `?debug=1` schaltet alle Level frei, `?debug=1&l=26` springt zu einem Level
- Fortschritt: `localStorage['trollchen2_v1']`. Level werden über ihre Position gespeichert: neue Level hinten anhängen
- Version erhöhen in `index.html`, `impressum.html`, `datenschutz.html` (`?v=`), `sw.js`, `solver.js` (`importScripts`) und in `main.js` (`VERSION`, Worker-Aufruf)
- Eingabe wird bei jedem Ereignis neu aus den gedrückten Tasten und Fingern berechnet. Keine Zustände daneben merken, sonst klemmen Knöpfe

## Aussehen

- Farben haben Bedeutung: weiß und spitz ist tödlich, flieder ist Pappe, giftgrün ist die Tür oder ein Hinweis. Keine gelb-rot-braune Grundstimmung, keine App-Store-Sticker
- Linien an der Spielfigur bewegen sich nicht. Sprites, deren Schlüssel mit `@` beginnt, werden nur einmal gezeichnet, alle anderen in wechselnden Fassungen
- Die Figuren dürfen nicht wie ein rundes grünes Monster mit Antenne aussehen
- Unten kratzt Trollchen das Bild frei (Maske in `R.stage`), das bleibt nach einem Sturz so. Stacheln, Klo und Socke liegen über dem Dunkel: Tödliches ist immer von Anfang an zu sehen

## Unterwelten

- `level.unten = [erste, letzte Spalte]` ist das Loch im Boden, setzt `unten.js`. Wer dort hinausfällt, stirbt nicht, sondern landet unten (`dive`). Andere Gruben bleiben tödlich. Nicht jedes Level bekommt eine Unterwelt, bisher zwei je Welt. Das Loch darf auch erst durch eine Falle aufgehen (`set` auf `.` bis zur letzten Zeile), die Kratzer erscheinen dann mit ihm
- Das Klo unten ist die Tür (`flush`). Es fliegt zur oberen Tür, das Level gilt dann als geschafft, aber ohne Zeit und Geist
- Oben hängt statt des Kekses eine Socke (Medaille 2), unten die zweite (`save.sock`). `strich: [x, y]` legt fest, wo die Strichliste der Stürze steht (`save.tally`)
- Der Prüfer kontrolliert auch, dass das Loch erreichbar ist

## Freispielen und Überraschungen

- `FIGS` in `main.js`: Rübe von Anfang an, Zottel beim ersten Sockenpaar, Klotz nach Level 24, Horst nach sechs Paaren
- Der Hut `pony` ist ein Steckenpferd (`P.stecken`): Es steht vor der Figur, nicht auf dem Kopf. Auch das App-Symbol zeigt es
- `FINDS`: Hüte, Sprunggeräusche und Spuren. Nach zwei bis fünf neuen Erfolgen (`save.wait`) taucht eines auf, jedes genau einmal. Keine Tagesbelohnung, keine Serien, nichts verfällt, nichts kostet etwas
- Manchmal zieht im Hintergrund etwas vorbei (`R.gast`), ohne Einfluss auf das Spiel. Ist es ein Pony, sagt der Erzähler danach „Da war kein Pony.“ Mehr wird dazu nie erklärt
