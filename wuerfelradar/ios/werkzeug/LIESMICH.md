# Werkzeug: Protokolle holen und nachrechnen

Die App schreibt auf, was sie sieht und entscheidet. Damit lässt sich am Mac klären, was am Tisch schiefging, ohne dabei gewesen zu sein. Alles bleibt auf dem iPhone, bis es jemand teilt oder abholt.

**Aufnahmen gehören nie ins Repo.** Es ist öffentlich, und die Bilder zeigen jemandes Tisch. `protokolle-holen.sh` und `nachspiel --bilder` weigern sich, dorthin zu schreiben, und `../.gitignore` übergeht die üblichen Namen. Umbenannte Dateien übergeht es nicht.

## Holen

```sh
werkzeug/protokolle-holen.sh ~/Desktop/protokolle          # einziges gekoppeltes iPhone
werkzeug/protokolle-holen.sh ~/Desktop/protokolle <UDID>   # wenn es mehrere sind
```

Das geht per Kabel oder WLAN, wenn Xcode die App installiert hat. Mit eigener Bundle-ID `WUERFELRADAR_ID=…` davorsetzen. Sonst teilt der Besitzer die Protokolle aus der App als Zip.

Probieren ohne iPhone: Die Demo auf dem Mac schreibt mit `-protokolle <Ordner>` genauso (siehe `../HANDOFF.md`).

Mitlesen, während das iPhone am Mac hängt: Konsole öffnen, nach Subsystem `io.github.sxxs.wuerfelradar` filtern. Zeilen der Art `performance` stehen dort nur mit „Debug-Meldungen einbeziehen“. Was jemand bei „Problem melden“ tippt, steht nur in der Sitzung, nicht in der Konsole.

## Nachrechnen

`$OUT` ist ein Ordner außerhalb des Repos.

```sh
alias nachspiel='swift run -c release --package-path werkzeug/nachspiel --scratch-path $OUT/nachspiel nachspiel'

nachspiel ~/Desktop/protokolle                              # Übersicht
nachspiel ~/Desktop/protokolle/0007-k3fa                    # Verlauf, dann jeder Moment neu berechnet
nachspiel …/0007-k3fa --moment 7 --bilder $OUT/bilder       # ein Moment mit beschriftetem Bild
nachspiel …/0007-k3fa --set satMin=0.3 --set minArea=0.5    # Was hätte die App mit anderen Werten gesehen?
```

`--alles` zeigt alle Daten jeder Zeile. Das Ergebnis je Moment:

| Ausgabe | Bedeutung |
|---|---|
| `= identisch` | Der Mac sieht im Bild genau das, was das iPhone sah |
| `= gleich bis auf Rundung` | Nur die letzten Stellen weichen ab, weil Sinus und Co. je System anders runden |
| `≠ …` | Andere Werte wirken, oder RadarKit ist nicht mehr der Stand der App. Ohne `--set` endet das Programm dann mit Code 2 |

Im Bild: blaues Gitter alle 5 cm, Umriss des Felds mit dicker Kante vorn, Ringe um die Hütchen. Farbiger Kasten und Kreuz: nachgerechnetes Teil und sein Fußpunkt. Dünner weißer Kasten: was die App sah. Magenta: kein Teil. Gestrichelt: Muster mit der Toleranz als Radius.

## Was in einer Sitzung liegt

```
0007-k3fa/
  sitzung.json          App, iOS, Gerätetyp, Kamera, wie sie endete
  verlauf.jsonl         eine Zeile je Ereignis
  momente/007.json      alles, um ein Bild noch einmal zu berechnen
  momente/007.png       Arbeitsbild, verlustfrei, in Sensorlage
  momente/007-tiefe.f32, 007-sicherheit.u8   LiDAR: Float32 in Metern (little endian) und 0 bis 2, zeilenweise, Größe in der JSON
```

`state` in `sitzung.json`: `ended` beendet, `background` zuletzt im Hintergrund (dort beendet iOS Apps ohne Meldung), `running` läuft noch oder brach ab, `broken` war beim nächsten Start noch offen. `broken` heißt Absturz, Abbruch durch iOS, vom Benutzer weggewischt oder von Xcode gestoppt. Die nächste Sitzung beginnt dann mit einer Zeile, die sagt, ob kurz davor eine Speicherwarnung kam.

Eine Zeile im Verlauf hat `t` (Sekunden seit Beginn), `kind`, `text` und `data`. Gleiche Zeilen hintereinander werden gezählt: `repeated` nennt, wie oft die Zeile noch kam. Die Phasen heißen wie im Code: `corners` Ecken, `empty` Feld leer, `colors` Farben lernen, `pattern` Muster legen, `clearing` abräumen, `rebuild` nachbauen.

| `kind` | Inhalt |
|---|---|
| `app` | Beginn und Ende, Vordergrund, „Spiel hält an“ und „geht weiter“ (Menü), Wärme, Stromsparen, freier Platz, „Moment 7: Urteil“ |
| `camera` | Format, hochkant oder quer, Erlaubnis, Unterbrechung, Belichtung festgehalten oder frei |
| `tracking` | `reason` in den Worten von ARKit, `lost`: war vorher sicher |
| `phase` | `from`, `to`; beim Merken `pattern` |
| `sheet` | Feld oder Blatt gesetzt: `field` (`table` Hütchen, `paper`), `outline` Ecken in cm und `corners` in Pixeln (vorn links, vorn rechts, hinten rechts, hinten links), `marks` Farben der Hütchen, `width`, `depth` cm, `error` Abstand in Pixeln (nur A4 ohne bekannte Tischfläche), `cameraHeight` cm, `angle` Grad, `byHand`. „Feld still nachgeführt“: `by` cm |
| `colors` | Farbton und Sättigung je gelernter Farbe; vorher der Satz, warum das Lernen nicht weitergeht |
| `measure` | abgeschlossene Messung: `pieces`, `odd` (kein Teil), `frames`, davon `raisedFrames` mit Hand laut LiDAR und `oddFrames` mit Fremdem, `still` Sekunden Ruhe, `motion`, `drift` |
| `verdict` | `items` mit `distance` in cm und `hit`, `moved` seit der Prüfung davor, `trend` (`warmer`, `colder`, `same`), `direction`; `missing`, `pattern`, `tolerance` |
| `unclear` | neutraler Ton mit Grund |
| `sound`, `tap`, `setting` | Klang mit Ausgabe, `volume` des iPhones und `appVolume` aus den Einstellungen (0 bis 1); ob ein abgebrochener Klang noch einmal kam oder verfiel; Knöpfe, Sprachbefehle mit `confidence`, Tipp auf das Bild und ob er wirkte; alter und neuer Wert |
| `performance` | alle 5 s: `rate` Bilder je Sekunde, `dropped` ausgelassen, `cost` und `worst` in ms, `motion`, `look` Belichtung. „Vorlauf“: die letzten 10 s Bild für Bild, nur wenn danach etwas schiefging. Ein `-` bei Teile, Fremdes und Hand heißt: nicht ausgewertet, zum Beispiel weil sich noch etwas bewegte. Es heißt nicht „keine Hand“ |
| `problem`, `error` | vom Besitzer gemeldet (`words`: was er dazu getippt hat) oder von der App bemerkt; Fehler von iOS mit Nummer |

Ein Teil: `x`, `y` Fußpunkt in cm ab vorn links, `width`, `height` in cm, `hue` 0 bis 360, `saturation` 0 bis 1, `covered` Fuß verdeckt, `lidar` Höhe in cm, `box` Kasten im Bild (links, oben, rechts, unten). `motion` ist der Anteil des Felds in Prozent, der sich verändert hat. `drift` ist der Abstand der Hütchen oder der Papierkante vom Soll in cm.

In der JSON eines Moments stehen seit Format 2 auch `field` (Art, Umriss, Hütchen), `ground` (gelerntes Aussehen des leeren Tischs) und `plane` (Tischfläche in Weltkoordinaten). Sitzungen der Version 0.2 haben sie nicht. nachspiel liest sie weiter und nimmt dann A4 auf Papier an.

Momente entstehen bei: Feld oder Blatt gesetzt, Hütchen oder Blatt nicht gefunden, Farben gelernt, Muster gemerkt, Abgeräumt (die App hielt das Feld für leer), Urteil, unklar, Problem gemeldet. Dazu „Feld nicht leer“ und „Farben nicht gelernt“, wenn es dort 8 s nicht weitergeht, einmal je Grund und höchstens dreimal. Warten schon drei, fällt der nächste aus, und das steht im Verlauf.

Bilder und Tiefe liegen nur dabei, wenn sie in den Einstellungen der App erlaubt sind; Debug-Builds erlauben sie von selbst. Bei „Problem melden“ entscheidet der Schalter „Bild mitgeben“, wenn sie sonst aus sind. Behalten werden höchstens 20 Sitzungen und 300 MB. Ist auf dem iPhone weniger als 1 GB frei, kommen keine Bilder dazu. Für gemeldete Probleme gibt es 40 MB Reserve, und es genügen 200 MB freier Platz.

## Typische Fragen

| Frage | Wo die Antwort steht |
|---|---|
| Teil nicht erkannt | Moment ansehen, `Sättigung` mit `satMin` vergleichen, dann `--set satMin=…` oder `minArea=…` |
| Farben werden nicht gelernt | Zeilen `colors` mit dem Grund, Moment „Farben nicht gelernt“ |
| Falsche Farbe | `colors` beim Lernen gegen `hue` in `measure`. War `look` beim Lernen anders oder nicht festgehalten? |
| Entfernung im Urteil falsch | `verdict`: `items` gegen `pattern`, dann `drift`. Über 1 cm: verrutscht |
| Immer wieder „unklar“ | Zeile `unclear` nennt den Grund, der Vorlauf davor zeigt Bewegung, Hand und Lage Bild für Bild |
| Hand nicht bemerkt | Moment „Abgeräumt“ oder „Urteil“: `raised` und `odd`. Im Vorlauf zählen nur Zeilen ohne `-` |
| Hand gemeldet, wo keine ist | `raisedFrames` kommt vom LiDAR (`handHeight`, `handArea`), `oddFrames` von der Farbe |
| Gitter sitzt schief | `sheet`: `angle`, `byHand`; Bild von „Feld gesetzt“ mit `--bilder`. Die Zeile „Tischfläche“ sagt, wie weit das Feld neben der gemessenen Fläche liegt |
| Alle Maße zu groß oder zu klein | Tischfläche falsch: `camera` nennt, ob LiDAR oder ARKit sie gemessen hat. `cameraHeight` mit dem Lineal vergleichen |
| Hütchen werden nicht gefunden | Zeile „Hütchen nicht gefunden“ mit `why`, dazu der Moment |
| Blatt wird nicht gefunden | Moment „Blatt nicht gefunden“. Die Ecken des Papiers sucht Vision nur in der App, nachspiel wiederholt das nicht |
| Teile gesehen, wo Holz ist | Moment „Feld nicht leer“ oder „Urteil“, dann `--set groundDistance=…` |
| Feld wandert | „Feld still nachgeführt“ mit `by`, dazu `drift` in `measure` |
| Sprachbefehl überhört | `tap`: „zu unsicher“ oder „passt gerade nicht“, sonst `problem` |
| Tipp ohne Wirkung | `tap`: `phase`, `canTap`, `wantsStore` |
| Kein Ton | `sound`: `plays`, `output`, `volume`, `appVolume`; nach einem Anruf „Klang noch einmal von vorn“ oder „Klang verfallen“; `error` nennt den Fehler |
| Ruckelt oder wird warm | `performance`: `cost`, `dropped`; `app`: Wärme |
| App war plötzlich weg | erste `problem`-Zeile der nächsten Sitzung. Absturzberichte zeigt Xcode unter Window > Devices and Simulators |

Neue Felder dürfen dazukommen: Fehlende Einstellungen gelten beim Lesen als Standard, unbekannte werden übergangen. Ändert sich die Bedeutung eines Feldes, `Moment.currentFormat` in `RadarKit/Sources/RadarLog/Moment.swift` erhöhen. Das Paket prüfen: `swift test --package-path werkzeug/nachspiel --scratch-path $OUT/nachspiel`.

`icon.swift` zeichnet das App-Icon.
