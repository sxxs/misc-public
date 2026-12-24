# Trollchen 2

Troll-Jump-'n'-Run: Ziel ist die grüne Tür, das Bild schummelt. Oben Tusche, unten Kratzbild.
48 Level in 6 Welten, 12 Unterwelten, Tagesturm, Endlosturm, Level-Editor mit Prüfer. Vanilla JS, kein Build.

## Dateien

- `sim.js`: Simulation mit festen 120 Schritten pro Sekunde, ohne DOM. Gleiche Eingaben ergeben immer denselben Lauf. Darauf bauen Geist, Vorführung und Prüfer auf.
- `levels.js`: `WORLDS` und `LEVELS` als reine Daten (Karte 18×24, `bodies`, `rules`, `signs`)
- `unten.js`: die Unterwelten (`UNTEN`, Schlüssel = Index des Levels darüber), gleiches Format wie `levels.js`
- `solver.js`: sucht einen Weg in der echten Simulation, in Node und als Web Worker
- `proof.js`: **generiert**, je Level und Unterwelt (`TProofU`) ein gefundener Lösungsweg (für „Vormachen“ und die Blitz-Zeit)
- `tower.js`: 18 Etagen-Bausteine, zufällig gestapelt (Tagesturm: Datum als Seed)
- `audio.js`: Musik und Geräusche (Web Audio), Kommentator. Die Sprachclips liegen in `../trollchen/speech/`
- `musik.js`: drei Ohrwürmer (`SONGS`, ein Zeichen je Sechzehntel, 16 je Takt, `!` ist die Hupe). Unten läuft derselbe rückwärts als langsamer Dub. `M.want(0..2, 'oben'|'unten')` oder `M.want('3')` für ein älteres Stück aus `audio.js`
- `stift.js`: die zwei Stifte (`P.world(w)` Tusche, `P.use(ctx, 3)` Kratzen), alle Figuren, Hüte und Dinge. `fonts.css`: eingebettete Schriften (OFL)
- `render.js`: Bild, Übergänge, Kartenbilder. `main.js`: Ablauf, Eingabe, Kommentare, Karte, Freispielen. `editor.js`: Editor
- `share.js`: Level als Link (`#l=`). Links sind fremde Daten: Nur was in den Listen dort steht, kommt durch

## Nach Änderungen an Physik, Leveln oder Turm

```bash
node tools/verify.js           # alle 48 Level und 12 Unterwelten, schreibt proof.js nur, wenn alle bestehen (ca. 2 min)
node tools/verify.js 4 104     # nur Level 4 und die Unterwelt darunter, ohne proof.js
node tools/verify-tower.js 30  # die nächsten 30 Tagestürme und Stichproben
node tools/verify-tower-all.js # alle 4896 Turm-Kombinationen (dauert lange, im Hintergrund starten)
```

Geprüft wird jedes Level zweimal: normal und mit einer ungeschickten Figur (95 % Tempo, 97 % Sprungkraft,
größere Trefferfläche). Außerdem muss der Keks erreichbar sein.
Der Prüfer beweist nur „schaffbar“. „Keinen Weg gefunden“ heißt nicht „unmöglich“.

## Kacheln

`#` Boden, `^` Stachel, `~` Brösel, `o` unsichtbar, `x` Scheinboden, `w` Pappstachel, `T` Trampolin,
`(` `)` Laufband, `K` Keks, `S` Start, `D` Tür. Gibt es in `bodies` eine `door`, zählt nur sie.

## Regeln

`{ on: [Bedingung, ...], do: [[Sekunden, Aktion, ...]], rep: 1 }`

- Bedingungen: `zone touch bonk time near air ground bodyin jump idle cookie`
- Aktionen: `set go patrol wrap chase chasex drop stop tp tpp hide grav ctl kick moon wrapx lock unlock pause txt wake` und Darstellung (`say voice dark shake` …)
- Neue Kacheln, Körper oder Aktionen, die der Editor nutzen soll, auch in `share.js` eintragen.

Wachen: `k: 'guard'`, `mv: { m: 'guard', to: [x, y] }`. Sie pendeln, erschrecken kurz, wenn sie
Trollchen sehen, und rennen dann los. Ein Sprung auf den Kopf macht sie kurz benommen.

## Schilder

`signs: [{ at: [x, y], t, alt, post: 1 }]`: `alt` ersetzt den Text ab fünf Stürzen, `post` stellt das Schild auf einen Pfahl.
Ein Pfeil am Textende (`→`) oder Anfang (`←`) macht daraus einen Wegweiser. Schilder ändern nichts am Spiel.

## Schwierigkeit

- Ab Level 2 braucht jedes Level mindestens zwei Pointen. Die zweite trifft den, der die erste gerade verstanden hat. Schwerer heißt neue Überraschung, nicht pixelgenauer Sprung: Die ungeschickte Figur im Prüfer muss es schaffen
- Der Grundgag: Man glaubt sich schon am Ziel, dann geht noch etwas auf. Nicht in jedem Level, sonst wird es erwartbar. Die letzte Falle auch immer wieder anders bauen (Boden, Säge aus der Tür, Steuerung, Kellerloch)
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
- Version erhöhen in `index.html` (`?v=`), `sw.js`, `solver.js` (`importScripts`) und in `main.js` (`VERSION`, Worker-Aufruf)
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
- `FINDS`: Hüte, Sprunggeräusche und Spuren. Nach zwei bis fünf neuen Erfolgen (`save.wait`) taucht eines auf, jedes genau einmal. Keine Tagesbelohnung, keine Serien, nichts verfällt, nichts kostet etwas
- Manchmal zieht im Hintergrund etwas vorbei (`R.gast`), ohne Einfluss auf das Spiel
