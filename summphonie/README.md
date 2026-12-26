# Summphonie

Eine statische Webseite zum Summen und Weiterkomponieren. Öffne die Vorschau möglichst direkt im Browser. Wähle eine Klangwelt und tippe auf „Beispiel anhören“ oder „Aufnahme starten“. Für die Aufnahme braucht der Browser Zugriff auf das Mikrofon.

## Lokal starten

Im Verzeichnis `summphonie/` mit Python 3 ausführen.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

[Lokale Seite öffnen](http://127.0.0.1:3000/)

Für ein Telefon den Inhalt von `summphonie/` über HTTPS bereitstellen. Für den Mikrofonzugriff ist ein sicherer Kontext erforderlich. Beim Öffnen als Datei funktionieren die JavaScript-Module nicht. Die Anwendung benötigt weder eine Installation noch API-Schlüssel.

## Zu Akkorden summen

Wähle „Inspiration“ in Echo oder Dialog. Eine Schleife mit vier Akkorden spielt sofort, ohne Zugriff auf das Mikrofon. Tonart, Musikstil und Tempo kannst du beim Zuhören einstellen. Für den ersten Versuch eignen sich C-Dur, Poppig und 100 BPM.

1. Setz möglichst Kopfhörer auf. Bei offenen Lautsprechern kann die Begleitung trotz Echounterdrückung in die Aufnahme gelangen.
2. Tippe auf „Dazu summen“ und erlaube den Mikrofonzugriff. Nach vier Klicks beginnt die Aufnahme automatisch.
3. Summ zwei Takte lang mit. Jeder Akkord dauert zwei Schläge. Die Aufnahme endet nach dem achten Schlag. Die vier Punkte markieren den Puls, die hervorgehobene Kachel den aktuellen Akkord.
4. Die erzeugte Melodie und ihre Antwort laufen jeweils über dieselben vier Akkorde. Wenn du bereits eigene Teile hast, wird die neue Aufnahme angehängt. Tonart und Akkorde bleiben für einen begleiteten Teil fest. Bei einem Tempowechsel folgt der Teil dem neuen Tempo.

Die App nutzt die vom Browser gemeldete Ausgabelatenz. Gerade bei Bluetooth-Kopfhörern und älteren Browsern kann der tatsächliche Versatz abweichen.

## Ein Motiv vergleichen

Einmal aufnehmen und dann 1, 2 und 3 antippen. Jede Auswahl startet das Stück mit denselben Eingabedaten. „Original“ spielt die Aufnahme ohne Instrumente ab. „Zur Musik“ führt zurück zur aktiven Variante. Bei mehreren Teilen spielt „Original“ alle Eingaben nacheinander. „Neu anfangen“ verwirft das aktuelle Stück. Die Schaltfläche mit dem Pfeil nach unten speichert die aktive Variante als Stereo-WAV.

- **1 · Klassik** verwendet den bisherigen Algorithmus aus `melody.js` und `orchestra.js` unverändert. Tonerkennung nach McLeod, Dur-Pentatonik, ein oder zwei 4/4-Takte, Achtelraster und rhythmisch feste Begleitung. Das ursprüngliche Gesamtprojekt liegt zusätzlich im separaten Archiv `Summphonie-Variante-1.zip`.
- **2 · Echo** ist voreingestellt. Ein synthetisches Instrument folgt der geschätzten Tonhöhe und Lautstärke alle 10 Millisekunden. Die Antwort versetzt diese Kurve um ein zur Melodie passendes Intervall. Bei freien Aufnahmen erklingen zum Schluss bis zu drei Töne des Anfangs in umgekehrter Reihenfolge.
- **3 · Dialog** teilt den Tonverlauf in stabile Abschnitte und rundet die Tonhöhe nach einer gemeinsamen Stimmungskorrektur auf Halbtöne. Das Rhythmusraster oder die freien Notenlängen bestimmen das Timing. Der Anfang kehrt wieder. Für die Antwort bewertet das Programm mögliche Tonfolgen nach Intervallbewegung, Sprungweite und Rückkehr zum geschätzten Grundton. Wiederholte gleich hohe Töne können so einen melodischen Bogen bekommen.

## Feinabstimmung für Echo und Dialog

Tippe auf „Beispiel anhören“. Die Demo enthält drei gehaltene Töne mit kurzen Halbtönen am Anfang und Ende. Die Einstellung „Grob“ fasst sie zu drei Haupttönen zusammen. Zieh „Tonwechsel“ nach rechts, um die acht Einzelabschnitte zu hören. Die kleinen Balken zeigen Tonhöhe und Länge. Beim Loslassen wird dasselbe Motiv neu gespielt.

- **Tonwechsel** bestimmt, wie streng die Analyse kurze Nebentöne mit benachbarten längeren Tönen verbindet. Auf der linken Seite werden kleine Rutscher auch im Tonverlauf von Echo stärker geglättet. Bewusst kurz gesungene Verzierungen können dabei verloren gehen.
- **Auto-Tune** korrigiert die Instrumentalmelodie nach der Aufnahme auf die geschätzte oder vorgegebene Dur- oder Molltonleiter. Kleine Tonbewegungen bleiben je nach Reglerstellung teilweise erhalten. Bei ausgeschalteter Korrektur folgt Echo wieder der gesungenen Tonhöhe und Dialog verwendet chromatische Halbtöne. Das Original bleibt unverändert.
- **Im Takt** richtet die Einsatzzeiten am gemeinsamen Raster von Melodie und Begleitung aus. Kurze Lücken werden geschlossen, deutliche Pausen dürfen bleiben. Das Raster wird bei dichten Folgen automatisch feiner, damit keine Töne wegfallen. Die Vorgabe ist ein Achtelraster bei 100 BPM. Die Tempoauswahl reicht von 75 bis 135 BPM. Ohne Taktkorrektur regelt „Notenlängen“ die Dauer vom einfachen Kurz-lang-Muster bis zur gemessenen Länge.
- **Dur und Moll** beeinflussen die Begleitung und die Fortsetzung. Bei sehr kurzen Motiven lässt sich die Tonart oft auf mehrere Arten deuten.
- **Musikstile** unterscheiden sich in Besetzung, Tempo und Anschlägen. Groovy nutzt einen Shuffle, Funky setzt Bass und kurze Akkorde gegeneinander, Rockig betont Quinten und Schlagzeug, Poppig hat einen durchgängigen Beat und Klassisch spielt gebrochene Dreiklänge mit gestrichenem Bass. Frei lässt zunächst das Motiv allein erklingen, solange die Popfolge ausgeschaltet ist.
- **Vier Pop-Akkorde** verteilt vier Akkorde auf Motiv und Antwort. Die Folge in Dur ist I–V–vi–IV, etwa C–G–Am–F. In Moll startet derselbe Kreis auf der Mollstufe i–VI–III–VII, etwa Am–F–C–G. Die Anzeige nutzt internationale Akkordnamen. Die Folge kann sich mit einzelnen Melodietönen reiben. Ohne den Schalter werden die Akkorde pro Abschnitt nach den gesungenen oder erzeugten Tönen ausgewählt.

## Signalweg

- `app.js`, `input.js` und `capture.js` erfassen bei freier Aufnahme bis zu fünf Sekunden einkanaliges Audio, im Inspirationsmodus zwei Takte. Bei Aufnahmeende wird der Mikrofonzugriff beendet. Die Aufnahme bleibt zum Vergleich im Arbeitsspeicher der Seite. Das Programm lädt sie weder hoch noch schreibt es sie in den Browserspeicher. Ein Neuladen verwirft den Stand. Die WAV-Datei enthält nur die Instrumentalmusik.
- `composer.js` verarbeitet die Aufnahme in einem Web Worker. Beide Analysen werden einmal pro Teil berechnet und für alle Varianten und Klangwelten verwendet. Wenn ein Verfahren zu wenige brauchbare Töne findet, wird die zugehörige Auswahl deaktiviert.
- `contour.js` schätzt die Tonhöhe mit einer YIN-Differenzfunktion. Mehrere Periodenkandidaten werden über aufeinanderfolgende Fenster verglichen. Eine zweite dynamische Optimierung bestimmt die Notengrenzen. Das Beispiel erzeugt ein ungleichmäßig gesungenes synthetisches Motiv und durchläuft dieselben Analysen.
- `variations.js` komponiert und rendert Echo und Dialog. Die vier Klangwelten verändern bei diesen Varianten die Klangfarbe und den Raumklang. Die freie Begleitung setzt bei der Antwort ein.
- `inspiration.js` plant Einzähler und Begleitung auf der Audio-Zeitachse. `clock.js` setzt relative Einsatzzeiten und Pausen ins Taktraster, `harmony.js` übernimmt Tonart und Stimmung.
- `interpret.js` reduziert Nebentöne und vereinfacht Längen aus der ursprünglichen Analyse. `band.js` legt das Tempo und die Akkorde für jeden Teil fest und synthetisiert die Begleitstimmen.
- `artwork.js`, `bird.svg` und `style.css` zeichnen die Seite. Die Schriftarten Baloo 2 und Nunito liegen mit ihren Lizenzen in `fonts/`.

## Tests

`node --test tests/*.test.mjs` prüft mit synthetischen Signalen Tonerkennung, Wiederholungen, Halbtonschritte, rhythmische Abstände, Antwortbildung und Stereoausgabe. Für beide neuen Varianten werden am gerenderten Beispiel die Tonhöhen und Einsätze in allen vier Klangwelten geprüft. Getestet mit Node 24.

`python3 tests/browser.py` und `python3 tests/inspiration.py` prüfen die Seite bei laufendem Server mit Python Playwright und Chromium unter `/usr/bin/chromium`. Beide verwenden ein simuliertes Mikrofon und schreiben Testdaten nach `scratch/`.

## Beim Ausprobieren

Summ drei bis fünf Töne mit kurzen Pausen. Hör zu, ob du das Motiv schon vor der Antwort erkennst. Wechsel dann die Klangwelt. Zum Vergleich sing dieselben Töne auf „da“. Stark gleitende Übergänge, sehr kurze Töne oder laute Hintergrundmusik können die Erkennung verfälschen. Die Tonerkennung ist für eine einzelne Stimme ausgelegt.
