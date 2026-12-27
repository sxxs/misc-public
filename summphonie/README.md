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
4. Das ganze Stück läuft über dieselben vier Akkorde und schließt auf dem Grundton. Die Inspiration steht nur am Anfang eines Stücks zur Wahl, sie wird zur Strophe. Tonart und Akkorde bleiben für einen begleiteten Teil fest. Bei einem Tempowechsel folgt der Teil dem neuen Tempo.

Die App nutzt die vom Browser gemeldete Ausgabelatenz. Gerade bei Bluetooth-Kopfhörern und älteren Browsern kann der tatsächliche Versatz abweichen.

## Ein Motiv vergleichen

Einmal aufnehmen und dann „Echo“, „Dialog“, „Remix“ und „Song“ antippen. Jede Auswahl startet das Stück mit denselben Eingabedaten. „Original“ spielt die Aufnahme ohne Instrumente ab. „Zur Musik“ führt zurück zur aktiven Variante. Bei mehreren Teilen spielt „Original“ alle Eingaben nacheinander. „Neu anfangen“ verwirft das aktuelle Stück. „Ton speichern“ sichert die aktive Variante als Stereo-WAV.

- **Echo** ist voreingestellt. Das Soloinstrument folgt der geschätzten Tonhöhe und Lautstärke alle 10 Millisekunden. Die Antwort setzt dein Motiv auf einer anderen Tonstufe an. Ein zweites Instrument spielt das Thema zwei Schläge später nach und passt es an die Akkorde an.
- **Dialog** spielt einzelne Töne. Die Antwort beginnt wie dein Motiv und endet mit einer Kadenz. Dazu erfindet das Programm ein zweites Thema, das sich dort bewegt, wo deine Melodie hält.
- **Remix** spielt zuerst die Aufnahme, wie sie ist. Danach läuft die Phrase dreimal vier Takte lang, und die Band wächst: erst Akkorde, dann Rhythmus und Gegenstimme, dann alle mit einem Chor aus deiner eigenen Stimme. `voice.js` schneidet die Aufnahme in einzelne Schwingungen und setzt sie enger oder weiter wieder zusammen (PSOLA). So sitzt die Stimme auf Ton und Takt und klingt weiter nach dir. „Im Takt“ gilt hier immer, bei mehreren Teilen bekommt jeder Teil eine Runde.

- **Song** macht daraus ein Lied von anderthalb bis zweieinhalb Minuten, siehe unten.

Mit „Im Takt“ entsteht in Echo und Dialog aus einer Aufnahme ein Stück von 13 Takten:

1. **Thema** (4 Takte): dein Motiv und seine Antwort. Ein eintaktiges Motiv wird wiederholt, verkürzt und dann geschlossen. In langen Haltetönen antwortet das zweite Instrument.
2. **Zweites Thema** (4 Takte): das andere Instrument allein, über denselben Akkorden. Es endet offen.
3. **Alle zusammen** (4 Takte und Schlussakkord): beide Themen gleichzeitig mit voller Besetzung.

Bei mehreren Aufnahmen bekommt jede ihr eigenes Thema, alle in derselben Tonart. Danach kehrt das erste zurück. Ohne „Im Takt“ gibt es nur Motiv und Antwort im gesungenen Zeitmaß.

## Song

Der Ablauf ist Intro, Strophe, Refrain, Strophe, Refrain, Bridge, Refrain, Schluss. Ein Tipp auf einen Abschnitt springt dorthin. Die eigene Stimme singt wie im Remix, im letzten Refrain im Chor mit sich selbst. Bei langsamem Tempo fällt die halbe zweite Strophe weg.

- **Eine Aufnahme reicht.** Den fehlenden Refrain erfindet `invention` in `ideas.js` aus dem Rhythmus der Strophe, etwas höher und mit einer Idee, die wiederkommt. Statt der Bridge spielt das zweite Instrument ein Solo.
- **Weitere Teile** nimmt man mit „Refrain“ und „Bridge“ auf, jeden einzeln und beliebig oft. Nach einer neuen Aufnahme holt „Alte Aufnahme“ die vorige zurück.
- **Würfeln:** „Neue Töne“ schreibt die Tonhöhen neu und behält den Rhythmus, „Neuer Rhythmus“ umgekehrt (`reroll` in `ideas.js`). Im Song gilt das für den gewählten Teil, auch für einen erfundenen, in den anderen Varianten für alle Aufnahmen. Gesungen wird weiter mit der eigenen Stimme. Die Zahlen der Würfe stehen in `options.rolls`, dieselbe Zahl ergibt dieselbe Melodie. „Vorige Melodie“ geht Wurf für Wurf zurück bis zur gesummten.
- **Hilfe:** Zu jedem Teil steht ein Satz, der beim Singen hilft (`recipes`). Nach der Aufnahme steht dort eine Bemerkung zu dem, was gemessen wurde (`advice`): Zahl der Töne, Höhe im Vergleich zur Strophe, Tempo. „Vormachen“ spielt zwei Takte zum Nachsingen, jedes Mal neu. Die Sätze sind Faustregeln.
- **Vorspiel:** Vor jedem weiteren Teil spielt die Band zwei Takte in Tonart und Tempo des Stücks (`leadIn` in `app.js`). Danach ist es still, damit auch ohne Kopfhörer nur die Stimme ins Mikrofon kommt. Wer trotzdem in einer anderen Lage singt, wird passend verschoben (`transposition` in `theme.js`). Die Tonart gibt immer die Strophe vor.
- **Länge:** Im Song dauert eine Aufnahme bis zu 20 Sekunden, sonst fünf. Das Raster folgt dabei dem Tempo der Stimme, auch wenn sie langsamer oder schneller wird (`track` in `clock.js`). Was länger als vier Takte ist, wird auf mehrere Abschnitte verteilt (`split`).

## Feinabstimmung für Echo und Dialog

Die Feinabstimmung steht ganz unten und ist zugeklappt. Musikstil, Lautstärke und Effekte stehen offen darüber.

Tippe auf „Beispiel anhören“. Die Demo enthält drei gehaltene Töne mit kurzen Halbtönen am Anfang und Ende. Die Einstellung „Grob“ fasst sie zu drei Haupttönen zusammen. Zieh „Tonwechsel“ nach rechts, um die acht Einzelabschnitte zu hören. Die kleinen Balken zeigen Tonhöhe und Länge. Beim Loslassen wird dasselbe Motiv neu gespielt.

- **Tonwechsel** bestimmt, wie streng die Analyse kurze Nebentöne mit benachbarten längeren Tönen verbindet. Auf der linken Seite werden kleine Rutscher auch im Tonverlauf von Echo stärker geglättet. Bewusst kurz gesungene Verzierungen können dabei verloren gehen.
- **Auto-Tune** korrigiert die Instrumentalmelodie nach der Aufnahme auf die geschätzte oder vorgegebene Dur- oder Molltonleiter. Kleine Tonbewegungen bleiben je nach Reglerstellung teilweise erhalten. Bei ausgeschalteter Korrektur folgt Echo wieder der gesungenen Tonhöhe und Dialog verwendet chromatische Halbtöne. Das Original bleibt unverändert.
- **Im Takt** richtet die Einsatzzeiten am gemeinsamen Raster von Melodie und Begleitung aus. Kurze Lücken werden geschlossen, deutliche Pausen dürfen bleiben. Das Raster wird bei dichten Folgen automatisch feiner, damit keine Töne wegfallen. Die Vorgabe ist ein Achtelraster bei 100 BPM. Das Tempo der Stimme wird aus den Einsätzen geschätzt, nicht aus der Länge der Aufnahme. Die Tempoauswahl reicht von 75 bis 135 BPM. Ohne Taktkorrektur regelt „Notenlängen“ die Dauer vom einfachen Kurz-lang-Muster bis zur gemessenen Länge.
- **Dur und Moll** beeinflussen die Begleitung und die Fortsetzung. Bei sehr kurzen Motiven lässt sich die Tonart oft auf mehrere Arten deuten. Klingt die Begleitung falsch, hilft es, Dur oder Moll vorzugeben.
- **Musikstile** unterscheiden sich in Besetzung, Tempo und Anschlägen. Groovy nutzt einen Shuffle, Funky setzt Bass und kurze Akkorde gegeneinander, Rockig betont Quinten und Schlagzeug, Poppig hat einen durchgängigen Beat und Klassisch spielt gebrochene Dreiklänge mit gestrichenem Bass. Frei lässt zunächst das Motiv allein erklingen, solange die Popfolge ausgeschaltet ist.
- **Orchester, Bigband, Kinderlied und Weihnachten** stehen in `genres.js` und haben für jede Klangwelt eigene Soloinstrumente (`casts`). Orchester beginnt mit gezupften Streichern und endet mit Blech und Pauken. Bigband hat einen gehenden Bass, Triolenachtel, Vierklänge und ii–V-Kadenzen. Das zweite Thema von Dialog ist dort ein eintaktiges Riff (`riff`), betonte Töne kommen eine Achtel früher (`push`), Bläser werden kurz oder von unten angeschliffen gespielt (`phrase`). Die Blechbläser antworten in den Lücken der Melodie, vor dem Finale setzt die Band einen Takt lang aus, und im Finale spielen die Bläser die Melodie im Block mit. Kinderlied kommt mit drei Akkorden aus. Weihnachten bringt Chor, Glocken und Schellen, dazu einen Baum und Schnee im Bild.
- **Vier Pop-Akkorde** verteilt vier Akkorde auf Motiv und Antwort. Die Folge in Dur ist I–V–vi–IV, etwa C–G–Am–F. In Moll startet derselbe Kreis auf der Mollstufe i–VI–III–VII, etwa Am–F–C–G. Die Anzeige nutzt internationale Akkordnamen. Die Folge kann sich mit einzelnen Melodietönen reiben. Ohne den Schalter sucht das Programm eine zusammenhängende Akkordfolge, die zur Melodie passt und mit einer Kadenz endet.

## Signalweg

- `app.js`, `input.js` und `capture.js` erfassen bei freier Aufnahme bis zu fünf Sekunden einkanaliges Audio, im Song bis zu 20, im Inspirationsmodus zwei Takte. Bei Aufnahmeende wird der Mikrofonzugriff beendet. Die Aufnahme bleibt zum Vergleich im Arbeitsspeicher der Seite. Das Programm lädt sie weder hoch noch schreibt es sie in den Browserspeicher. Ein Neuladen verwirft den Stand. Die WAV-Datei enthält nur die Instrumentalmusik.
- `composer.js` verarbeitet die Aufnahme in einem Web Worker. Die Analyse läuft einmal pro Teil und gilt für alle Varianten und alle Klangwelten.
- `input.js` öffnet das Mikrofon. Die Freigabe wird direkt beim Tippen erfragt. Die Aufnahme beginnt erst, wenn Ton ankommt. Hängt die Audioausgabe, ist das Gerät belegt oder passt die Abtastrate nicht, folgt ein zweiter Versuch.
- `contour.js` schätzt die Tonhöhe mit einer YIN-Differenzfunktion. Mehrere Periodenkandidaten werden über aufeinanderfolgende Fenster und mit der Stimmlage verglichen. Eine zweite dynamische Optimierung bestimmt die Notengrenzen aus Tonhöhe und Lautstärke, damit auch „da da da“ auf einem Ton drei Noten ergibt. Das Beispiel erzeugt ein ungleichmäßig gesungenes synthetisches Motiv und durchläuft dieselben Analysen.
- `clock.js` schätzt den Puls und ordnet die Einsätze Notenwerten zu. `harmony.js` bestimmt Stimmung und Tonart gemeinsam und rückt die Töne in die Tonleiter. `interpret.js` fasst Nebentöne zusammen.
- `theme.js` komponiert auf dem Taktraster: Akkordfolge, Antwort, zweites Thema und Form. `band.js` schreibt die Begleitung der Musikstile. `variations.js` setzt beides zusammen und komponiert die freie Fassung ohne Takt.
- `sampler.js` spielt die aufgenommenen Instrumente ab und mischt sie mit Raumklang. `sounds.js` lädt nur die Instrumente, die gerade gebraucht werden. Fehlt eines, springt ein einfacher synthetischer Ton ein.
- `inspiration.js` plant Einzähler und Begleitung auf der Audio-Zeitachse.
- `sounds/` enthält Aufnahmen aus dem Soundfont FluidR3 (MIT-Lizenz, siehe `sounds/LICENSE.txt`). `tools/sounds.py` erzeugt sie neu und braucht dafür FluidSynth, das Paket `fluid-soundfont-gm` und ffmpeg.
- `artwork.js` zeichnet Klangwelten und Vogel, `style.css` enthält alle Farben, hell und dunkel (`prefers-color-scheme`). Beim Abspielen zeigt das Bild jeden Abschnitt als eine Seite Noten (`pages` aus `variations.js`): eigene Töne, erfundene Fortsetzung und zweite Stimme in drei Farben. Jede Stimme hat einen Vogel, der auf ihrem Ton sitzt. Die Schriftart Familjen Grotesk liegt mit ihrer Lizenz in `fonts/`.

## Beat, Effekte und Video

- `beat.js` erkennt in einer Aufnahme einzelne Schläge, unterscheidet nach der Helligkeit des Klangs Bumm, Tschak und Tss und fasst mehrere Takte zu einem mit acht Feldern zusammen. Das lauteste Beispiel jeder Art wird auf Wunsch selbst zum Instrument. `drummer.js` ist das Fenster dazu. Ein eigener Beat ersetzt das Schlagzeug des Stils.
- `fx.js` legt eine Kurve über das ganze Stück, die ein Filter steuert: unten dumpf, oben dünn, in der Mitte normal. Dazu kommen Bewegungen im Takt. Beim Abspielen wirkt alles sofort, für „Ton speichern“ rechnet ein `OfflineAudioContext` dasselbe. `effects.js` zeichnet das Feld.
- `impressum.html` und `datenschutz.html` teilen sich `page.css`. Die Datenschutzseite beschreibt genau, was das Programm tut: keine Übertragung von Aufnahmen, kein Speichern im Browser, Hosting bei GitHub. Ändert sich daran etwas, muss sie mit geändert werden. `tests/legal.py` prüft die nachprüfbaren Aussagen.
- `synth.js` erzeugt die Klänge der Stile 8-Bit und Elektro ohne Aufnahmen.
- `film/birds.webp` und `film/notes.webp` sind die Vorschaubilder bei der Auswahl, Standbilder aus den Filmen. Nach größeren Änderungen am Aussehen neu aufnehmen.
- `film/record.js` malt den zweiten Film, „Notenlicht“, mit three.js: Die Notenzeile läuft als Rille über eine Schallplatte, ein Licht springt genau zum Beginn jedes Tons in seinen Punkt, der davon aufleuchtet und dann weiter glimmt. Dünne Querlinien trennen die Abschnitte, im Refrain sind die Linien golden. Über allem liegt ein leichtes Filmkorn. Am Ende leuchten alle Töne noch einmal auf, und die Kamera stürzt in die Mitte, bis das Bild ausbrennt. Die Seite lädt davon nur die gebündelte Datei `lib/notefilm.min.js`, und erst wenn jemand diesen Film wählt. Nach jeder Änderung neu bauen: `npm i --no-save three@0.188.0 esbuild && node tools/film.mjs` (`node_modules` gehört nicht ins Repository).
- Mit `?messen` in der Adresse steht nach der Aufnahme eines Videos, wie viele Bilder pro Sekunde es wurden, wie lang die größte Lücke war und wie groß das Bild ist.
- `show.js` malt das Video mit den Vögeln und nimmt beide Filme auf. Jedes Bild hängt nur von der Zeit im Stück ab. `MediaRecorder` nimmt Bild und Ton beim Abspielen auf, das dauert so lange wie das Stück.
- Safari unterbricht die Audioausgabe einer verlassenen Seite und meldet das nicht. Darum bekommt jeder Tipp eine neue Ausgabe (`audio` in `app.js`).

## Tests

`node --test tests/*.test.mjs` prüft mit synthetischen Signalen Tonerkennung, Wiederholungen, Oberton-Fehler, Notenwerte, Tonart, Form und Stereoausgabe. Die Tests brauchen ffmpeg für die Instrumente. Getestet mit Node 24.

`python3 tests/browser.py`, `tests/inspiration.py`, `tests/mic.py`, `tests/leave.py`, `tests/studio.py` und `tests/song.py` prüfen die Seite bei laufendem Server mit Python Playwright und Chromium unter `/usr/bin/chromium` (anderer Pfad: Umgebungsvariable `CHROME`). Sie verwenden ein simuliertes Mikrofon und schreiben Testdaten nach `scratch/`. `mic.py` stellt Störungen nach: hängende Audioausgabe, belegtes Gerät, stummes Mikrofon, verweigerte Freigabe. `leave.py` verlässt die Seite und kehrt zurück, wie auf dem iPhone. `studio.py` prüft Beat, Effekte, Lautstärken und Video, `song.py` die Aufnahme der einzelnen Teile.

## Beim Ausprobieren

Summ drei bis fünf Töne mit kurzen Pausen. Hör zu, ob du das Motiv schon vor der Antwort erkennst. Wechsel dann die Klangwelt. Zum Vergleich sing dieselben Töne auf „da“. Stark gleitende Übergänge, sehr kurze Töne oder laute Hintergrundmusik können die Erkennung verfälschen. Die Tonerkennung ist für eine einzelne Stimme ausgelegt.

Vor jedem Veröffentlichen `node tools/stamp.mjs <Version>` mit der nächsten Zahl aufrufen. Das schreibt dieselbe Version in alle Verweise zwischen den Dateien. Sonst mischt der Browser bis zu zehn Minuten lang alte und neue Module, und die Seite bleibt stumm.
