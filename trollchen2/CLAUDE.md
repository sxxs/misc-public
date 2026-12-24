# Trollchen 2

Troll-Jump-'n'-Run im Papiertheater: Ziel ist die gelbe Tür, die Bühne schummelt.
48 Level in 6 Welten, Tagesturm, Endlosturm, Level-Editor mit Prüfer. Vanilla JS, kein Build.

## Dateien

- `sim.js`: Simulation mit festen 120 Schritten pro Sekunde, ohne DOM. Gleiche Eingaben ergeben immer denselben Lauf. Darauf bauen Geist, Vorführung und Prüfer auf.
- `levels.js`: `WORLDS` und `LEVELS` als reine Daten (Karte 18×24, `bodies`, `rules`, `signs`)
- `solver.js`: sucht einen Weg in der echten Simulation, in Node und als Web Worker
- `proof.js`: **generiert**, je Level ein gefundener Lösungsweg (für „Vormachen“ und die Blitz-Zeit)
- `tower.js`: 18 Etagen-Bausteine, zufällig gestapelt (Tagesturm: Datum als Seed)
- `audio.js`: Musik und Geräusche (Web Audio), Kommentator. Die Sprachclips liegen in `../trollchen/speech/`
- `render.js`: Zeichnen. `main.js`: Ablauf, Eingabe, Kommentare, Spielplan. `editor.js`: Editor
- `share.js`: Level als Link (`#l=`). Links sind fremde Daten: Nur was in den Listen dort steht, kommt durch

## Nach Änderungen an Physik, Leveln oder Turm

```bash
node tools/verify.js           # alle 48 Level, schreibt proof.js nur, wenn alle bestehen (ca. 65 s)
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

## Tipps

`TIPS` in `levels.js`: je Level zwei Texte, erst kryptisch, dann deutlicher. Ändert sich ein Level, den Tipp mitprüfen.
Der Knopf oben ist immer da und hält das Spiel an: kryptisch, dann deutlicher, dann „Vormachen“, ab zehn Stürzen „Überspringen“ (`save.skip`). Eigene Level haben `tip` (im Editor, Reiter Bühne).

## Mutproben

`DARES` in `levels.js`: freiwillige Zusatzaufgabe für ein Level (`jumps`, `stop`, `unseen`, `rule`), geprüft von `dareFail`/`dareWon` in `sim.js`.
Beide lesen nur den aktuellen Zustand, deshalb kann der Prüfer sie beweisen. Sichtbar erst, wenn das Level geschafft ist. Preise: zwei Hüte.

## Fehlerberichte

„Fehler melden“ (Pause) und „Code & Log“ (Editor, Reiter Bühne) exportieren Levelcode und die letzten Versuche als JSON.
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

## Trial: ink and scratchboard (`versuch/`)

Separate page, not linked from the game and not in the service worker. It tests an overworld in ink and an underworld as scratch art, using `sim.js` and `audio.js` unchanged.
- `welten.js` two stages (same format as `levels.js`, both proven), `stift.js` the two pens and all figures (`P.use(ctx, 1|3)`), `versuch.js` flow, transitions, narrator, last page, `fonts.css` embedded fonts (OFL)
- The gap at the bottom of the pit leads down; below, the toilet is the door and flies back up
- Below, walking scratches the picture free (`mask`), and it stays free after a death. Spikes, toilet and sock are drawn above the darkness: everything deadly is visible from the start
- `reset('unten')` or the button UNTEN starts below directly
- `musik.js` replaces the score of `audio.js` on this page: three hooks (`SONGS`, one token per 16th, `!` is the honk in place of the expected note), the underworld plays the chosen hook backwards as slow dub with record scratching. New bars must have 16 steps
- `STIFT.fig` selects one of three figures (`zottel`, `ruebe`, `klotz`). They must not look like a green round monster with an antenna. Sprites whose key starts with `@` have one steady hand (no crawling lines on the player)
- The tally on the wall below gets a stroke per death (`G.downs`)
- Decided for the game: only some stages get an underworld, the other pits stay deadly; surprises are spread irregularly, without daily rewards or pressure
