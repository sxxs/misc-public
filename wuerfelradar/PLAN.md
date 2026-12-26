# Würfelradar: Bauplan für Claude Code

Stand: 26.12.2026. Arbeitstitel, darf sich ändern.

## Auftrag

Baue eine Webapp für Safari auf dem iPhone. Das iPhone lehnt am Tisch oder wird in der Hand gehalten und schaut auf ein Blatt mit farbigen Würfeln und Spielfiguren. Die App merkt sich ein Muster, ein anderer Spieler baut es nach, und die App meldet per Ton, wie nah jedes Teil an seinem Platz liegt.

Arbeite die Phasen in der angegebenen Reihenfolge ab. **Halte nach jeder Phase an**, zeige das Ergebnis und warte auf Freigabe. Beginne mit dem Durchstich. Er kann parallel zu Phase 0 entstehen. Vor Phase 1 fragst du die Ergebnisse aus Phase 0 und aus dem Durchstich ab.

## Repo und Veröffentlichung

- Repo: `sxxs/misc-public`, Ordner `wuerfelradar/`. Dieser Plan liegt dort als `PLAN.md`.
- Adresse: https://sxxs.github.io/misc-public/wuerfelradar/
- GitHub Pages liefert `main` direkt aus, ohne Build-Schritt. Deshalb gibt es hier kein Vite und kein Bundling. Der Quelltext ist die Auslieferung.
- Lies zuerst die `CLAUDE.md` im Wurzelordner. Es gelten ihre Regeln zu Versionen, Cache Busting, Mobile First, Feature-Branches und Sprache (Kommentare und Commits englisch, Spieltexte deutsch).
- Ändere nur `wuerfelradar/`. Ausnahme ab Phase 3: Einträge in `index.html`, `README.md` und `CLAUDE.md` des Wurzelordners.
- **Jeder Merge nach `main` ist eine Veröffentlichung.** Frage vorher. Der Test auf dem iPhone braucht HTTPS und läuft deshalb über `main`. Durchstich, Phase 1 und Phase 2 werden dort noch nicht von der Startseite verlinkt.
- Alle Projekte des Repos unter `sxxs.github.io` teilen sich einen Origin. Speicherschlüssel beginnen mit `wuerfelradar.`, ein Service Worker bleibt auf den eigenen Ordner beschränkt und löscht nur eigene Caches.
- Das Repo ist öffentlich. Testfotos zeigen nur Blatt und Spielteile. Entferne Metadaten einschließlich Standort vor dem Commit.

## Feste Vorgaben

1. Beim Spielen schaut niemand auf den Bildschirm. Alles Nötige ist hörbar.
2. Rückmeldung kommt über Töne: Je näher ein Teil am Ziel liegt, desto schneller piept es (Stakkato).
3. Es zählen Farbe und ungefähre Position. Augenzahl, Drehung und Teiletyp sind egal.
4. Würfel und Spielfiguren sind gleichberechtigt.
5. Das Spiel richtet sich an Kinder ab etwa 5 Jahren und Erwachsene. Der Jüngste muss ohne Lesen spielen können.
6. Kein Stativ nötig. Angelehnt mit flachem Blickwinkel ist der Normalfall, Freihand geht auch.
7. Das iPhone ist Schiedsrichter und darf überlistet werden. Reibung zwischen den Spielern ist erwünscht.
8. Kamerabilder verlassen das Gerät nie. Kein Backend, kein Tracking, keine Laufzeitabhängigkeit von fremden Servern.

## Entscheidungen und Gründe

| Entscheidung | Grund |
|---|---|
| Gemessen wird nur, wenn sich auf dem Blatt nichts bewegt (Startwert 0,7 s) | Beim Schieben verdeckt die Hand das Teil. Hautfarbe und Verzögerung stören dann nicht mehr. |
| Kein Live-Radar während der Bewegung | Mit Dauersignal findet man das Ziel durch bloßes Abfahren. Rückmeldung pro Zug verlangt Überlegung. |
| Flacher Blickwinkel wird unterstützt, Position kommt vom Fußpunkt | Der Flächenschwerpunkt wäre falsch: Bei 13 cm Kamerahöhe und 40 cm Abstand erscheint die Oberseite eines 1,5-cm-Würfels gut 5 cm zu weit hinten, der Kopf einer 3-cm-Figur 12 cm. |
| Die App entscheidet nachvollziehbar und fügt keine Zufallsfehler hinzu | Eine Lücke im Blickfeld kann man ausnutzen und aufdecken. Willkürliche Fehlurteile kann niemand beeinflussen, sie wirken wie ein Defekt. |
| Start mit Rot, Gelb, Grün, Blau | Elfenbein, Holz und Papier ähneln sich, Schwarz und Dunkelblau ebenfalls. |
| Weißes Blatt | Druckbar und als Referenz für den Weißabgleich nutzbar. Helle Teile fallen in Version 1 weg. |
| Teile werden nacheinander vertont | Bei gleichzeitigen Tönen ist unklar, welches Teil gemeint ist. |

Verworfen: WebXR (fehlt in Safari auf dem iPhone), Erkennung der Augenzahl, Spracheingabe, verstimmte Akkorde als Abstandsanzeige (kleine Verstimmungen sind für Ungeübte schwer zu hören).

## Spielmodi

### A. Nachbauen (Kernspiel)

1. Spieler A legt 2 bis 5 Teile und tippt auf den Bildschirm. Die ganze Fläche ist der Knopf.
2. Die App wartet, bis sich auf dem Blatt nichts bewegt, speichert das Muster und sagt zur Kontrolle: „Gemerkt: zwei rote, ein gelbes.“
3. Nach der Einprägezeit (Startwert 5 s) sagt sie: „Abräumen.“ Ein leeres Blatt startet den Nachbau.
4. Spieler B baut nach. Liegen gleich viele Teile wie im Muster und bewegt sich auf dem Blatt 1,5 s nichts, prüft die App selbstständig.
5. Jedes Teil wird von links nach rechts vertont. Danach darf B korrigieren.
6. Gewonnen ist die Runde, wenn alle Teile sitzen. Es gibt höchstens drei Prüfungen. Nach einem Erfolg kommt ein Teil dazu.

### Schummeln und Einspruch (Zusatzregel für Modus A)

Beim Start wählbar, auf Stufe „leicht“ zunächst aus.

**Erlaubt** ist alles, was die Sicht der Kamera ausnutzt: Teile hintereinander verstecken, einen großen Holzwürfel als Sichtschutz aufstellen, ein überzähliges Teil dahinter verschwinden lassen. Die beiden großen Holzwürfel erkennt die App absichtlich nicht.

**Verboten** ist es, das iPhone zu berühren, das Blatt zu verschieben oder die Linse zu verdecken.

**Einspruch:** Glaubt der Gegner dem Urteil nicht, tippt er auf den Bildschirm, nimmt das iPhone und hält es von oben über das Blatt. Die App misst erneut, sobald der Blickwinkel mindestens 60° beträgt, und nennt das endgültige Urteil.

- Einspruch berechtigt: Der Schummler verliert die Runde.
- Einspruch unberechtigt: Der Gegner verliert einen Punkt.
- Pro Runde gibt es einen Einspruch. Während des Einspruchs berührt niemand die Teile.

Die Ansage „Gemerkt: zwei rote, ein gelbes“ bleibt auch hier. Sie verrät, ob beim Legen der Vorlage etwas versteckt wurde.

### B. Radar-Schatzsuche

Die App wählt 1 bis 3 farbige Ziele und nennt nur die Farben. Der Spieler setzt ein Teil, nimmt die Hand weg und hört die Piepfolge. Erlaubt sind sieben Züge pro Ziel. Ziele liegen mindestens 5 cm auseinander.

### C. Blitz

Die App ruft Farbe und Blattviertel, zum Beispiel „Gelb, hinten links!“. Sie misst die Zeit, bis das richtige Teil liegt. „Vorn“ ist die Seite des Spielers und wird auf dem Blatt markiert.

## Tonsprache

- Pro Farbe eine feste Tonhöhe, Startwerte: Blau C4, Grün E4, Gelb G4, Rot C5.
- Pro Teil etwa 1,2 s Stakkato. Pause zwischen den Tönen: 600 ms bei 12 cm oder mehr, 70 ms knapp außerhalb der Toleranz, dazwischen monoton abnehmend.
- Treffer: ein gehaltener Ton von 0,8 s in der Tonhöhe der Farbe.
- Falsche oder überzählige Farbe: kurzes tiefes Brummen.
- Fehlende Farbe: Ansage, zum Beispiel „Grün fehlt“.
- Alles richtig: kurze Tonfolge aus allen Farben des Musters.
- Unklare Erkennung: eigener neutraler Ton und Ansage, zum Beispiel „Zwei Teile berühren sich“. Die App rät nie.

Alle Werte stehen in einer Konfigurationsdatei.

Bei „Schummeln erlaubt“ sagt die App nur, was sie sieht, zum Beispiel „Ich sehe drei Teile“. Hinweise auf mögliche Verdeckung gibt sie nicht, denn das ist Aufgabe des Gegners.

## Schwierigkeitsstufen (Startwerte)

| Stufe | Teile | Toleranz |
|---|---|---|
| leicht | 2 | 4 cm |
| mittel | 3 bis 4 | 2,5 cm |
| schwer | 5 | 1,5 cm, nur bei steilem Blickwinkel, sonst 2,5 cm |

## Technik

**Stack:** JavaScript als ES-Module, Typen über JSDoc, kein Framework und kein Build-Schritt. `node --test` für die Logik, Playwright nur in der Entwicklung für den Ablauf mit simuliertem Kamerabild. Fremde Bibliotheken liegen mit Lizenztext als Kopie in `vendor/`, kein CDN.

**Marker:** Mindestens acht verschiedene ArUco-Marker rund um den Blattrand. Bei flachem Blick verdecken vordere Teile die hinteren Marker, deshalb müssen drei beliebige Marker für die Homographie genügen. Kandidat ist `js-aruco2`. Prüfe vorher Lizenz, Pflegezustand und Paketgröße. OpenCV.js nur, wenn der Kandidat scheitert.

**Aufstellung und Objektiv:** Lehnt das iPhone nach hinten gekippt an einem Glas, zeigt die Rückkamera leicht nach oben und das nahe Blatt fällt möglicherweise aus dem Bild. Prüfe drei Auswege: fast senkrecht aufstellen, auf ein Buch stellen, Ultraweitwinkel nutzen (Zoom 0,5, soweit Safari ihn auf dem Gerät anbietet). Der Ultraweitwinkel verzeichnet stärker, miss den Fehler am Bildrand. Beim Aufstellen sagt die App, was fehlt, zum Beispiel „Ich sehe die linke Ecke nicht“.

**Freihand:** Die Homographie wird für jedes Bild neu berechnet. Ruhe wird im entzerrten Bild gemessen, denn das Rohbild wackelt immer. Bewegungsunscharfe Bilder verwerfen.

**Blickwinkel:** Aus der Homographie und einer geschätzten Brennweite ableiten. Er steuert den Einspruch und die erlaubte Schwierigkeitsstufe.

**Verarbeitung je Messung:**

1. Marker suchen, Homographie berechnen, Blatt auf 20 Pixel/cm entzerren (ein 1,5-cm-Würfel hat dann 30 Pixel).
2. Papierhelligkeit an mehreren Stellen messen und das Bild damit normieren.
3. Pixel nach Farbton und Sättigung den vier kalibrierten Farben zuordnen.
4. Löcher schließen (Würfelaugen), Flächen bilden, zu kleine und zu große verwerfen.
5. Fußpunkt bestimmen: der kameranahe Rand der Fläche, um eine halbe Teilbreite nach hinten versetzt. Position in cm ausgeben, dazu Farbe und Konfidenz.
6. Mehrere ruhige Bilder zusammenfassen (Median).

**Zuordnung:** Pro Farbe die Zuordnung mit der kleinsten Abstandssumme zwischen Soll und Ist. Bei höchstens fünf Teilen genügt vollständiges Ausprobieren.

**Parallaxe:** Bleibt das iPhone stehen, misst die App Vorlage und Kopie auf dieselbe Weise und der Restfehler hebt sich bei gleichem Teiletyp weitgehend auf. Freihand und beim Einspruch gilt das nicht, dort muss der Fußpunkt für sich genommen stimmen. Ist er verdeckt, sinkt die Konfidenz und die Toleranz bleibt gleich.

**Module:**

```
wuerfelradar/
  index.html
  PLAN.md
  spielblatt.svg
  js/
    config.js
    camera/   Kamerastart, Bildrate, Ruheerkennung
    vision/   Marker, Entzerrung, Farben, Flächen (reine Funktionen)
    game/     Zustandsautomat je Modus, Zuordnung, Wertung (reine Funktionen)
    audio/    Töne, Ansagen
    ui/       Start, Kalibrierung, Einstellungen, Diagnose
  vendor/     Markererkennung mit Lizenz
  test/       Tests, fixtures/ mit Fotos und JSON-Sollwerten
```

`vision/` und `game/` greifen nicht auf das DOM zu und laufen in Node.

## Safari auf iOS

| Thema | Stand | Umgang |
|---|---|---|
| Kamera | Nur über HTTPS | GitHub Pages liefert HTTPS. |
| Auflösung | Ohne Angabe laut WebKit-Quelltext 640 × 480 | 1920 × 1080 als `ideal` anfordern, gelieferten Wert anzeigen. |
| Tonfreigabe | Erst nach einer Geste | `AudioContext` und erste Ansage beim Tipp auf „Start“ auslösen. |
| Stummschalter | Schaltet Web Audio stumm (WebKit-Bug 237322) | `navigator.audioSession.type = "playback"` setzen, laut Bugeintrag ab iOS 17. Auf dem Gerät prüfen. |
| Bildschirmsperre | Beendet das Kamerabild | Wake Lock anfordern und nach Rückkehr erneuern. In Homescreen-Apps ab iOS 18.4 behoben (WebKit-Bug 254545). |
| Weißabgleich | `whiteBalanceMode` laut Sekundärquelle ab iOS 17.4 | Fähigkeit abfragen und nach der Kalibrierung fixieren, wenn möglich. |
| Belichtung | `exposureMode` fehlt laut Sekundärquelle | Über das Papierweiß normieren. |
| Sprachausgabe | Kann verzögert starten (Annahme) | Töne tragen das Spiel. Ansagen dürfen ausfallen, ohne den Ablauf zu blockieren. |

## Phasen

### Phase 0: Tests ohne Software (macht der Auftraggeber)

**Papiertest:** Ein Erwachsener spielt die App mit einem verdeckten Zielblatt und piept selbst. Je fünf Runden Nachbauen und Schatzsuche pro Zug, danach zum Vergleich Schatzsuche mit Dauersignal.

- Ein Modus fällt weg, wenn nach fünf Runden kein Kind weiterspielen will.
- Spielen die Kinder die Fassung mit Dauersignal deutlich lieber, wird die Entscheidung gegen Live-Radar neu verhandelt.

**Schummeltest:** Fünf Runden Nachbauen mit Schummeln und Einspruch. Den Schiedsrichter spielt ein Erwachsener, der mit dem Kinn auf Tischhöhe und einem geschlossenen Auge urteilt. Die Regel fällt weg oder wird entschärft, wenn der Jüngste wiederholt frustriert aussteigt.

**Fototest:** Weißes A4-Blatt, übliches Licht, mindestens 15 Fotos mit unterschiedlich verteilten Teilen: angelehnt mit normalem Objektiv, angelehnt mit 0,5-fachem Zoom, freihand von schräg oben. Einige am Abend, keine Gesichter im Bild.

- Bedingung: In mindestens einer angelehnten Aufstellung ist das ganze Blatt sichtbar, und Rot, Gelb, Grün und Blau sind mit bloßem Auge klar trennbar.
- Die Fotos dienen als Anschauung. Testdaten mit Sollwerten entstehen in Phase 1, weil dafür das Spielblatt mit Markern nötig ist.

### Durchstich: eine HTML-Datei, vollständig im Browser

Ziel: so früh wie möglich auf dem echten iPhone prüfen, ob Farben, flacher Blickwinkel und Töne zusammen funktionieren. Der Code darf danach weggeworfen werden.

**Umfang:** eine einzelne Datei `wuerfelradar/index.html` mit JavaScript, ohne Build-Schritt, ohne Bibliothek, ohne Server-Logik. Alles rechnet auf dem iPhone. GitHub Pages liefert sie über HTTPS aus, weil Safari die Kamera sonst nicht freigibt.

**Ablauf:**

1. „Start“ gibt Kamera und Ton frei.
2. Statt Markern tippt man einmal die vier Ecken eines weißen A4-Blatts im Bild an. Das iPhone lehnt fest, Freihand geht hier noch nicht.
3. Je ein rotes, gelbes, grünes und blaues Teil auflegen, die App lernt die Farben.
4. Muster aus 2 bis 3 Teilen legen, tippen, abräumen, nachbauen.
5. Bei Ruhe vertont die App jedes Teil: Stakkato nach Abstand, Dauerton bei Treffer (Toleranz 4 cm).

Eine einfache Diagnoseansicht zeigt erkannte Fußpunkte, Farben und Abstände. Schwellwerte sind dort verstellbar, ein Knopf speichert das aktuelle Bild auf dem Gerät.

**Weglassen:** Marker, Einspruch, Sprachausgabe außer „Gemerkt“, Schwierigkeitsstufen, Gestaltung, Offline-Betrieb.

**Abnahme:** Zehn Runden angelehnt mit je drei Teilen. In mindestens acht Runden stimmen alle Farben und alle Treffer. Zusätzlich notieren, welche Aufstellung und welcher Zoom das ganze Blatt gezeigt haben.

**Bei Misserfolg:** zuerst erhöht aufstellen, dann das Licht verbessern, dann Farben reduzieren. Hilft nichts davon, vor Phase 1 über das Konzept sprechen.

### Phase 1: Erkennung

Liefert: druckbares Spielblatt, Kamerastart, Kalibrierung („Leg je ein rotes, gelbes, grünes und blaues Teil auf das Blatt“), Diagnoseansicht mit erkannten Teilen, Testdaten mit Sollwerten.

Abnahme auf dem echten iPhone, 30 Aufbauten mit je 3 bis 5 Teilen: je 10 angelehnt, freihand und von oben, in jeder Gruppe die Hälfte bei Abendlicht. Gezählt werden nur Teile, deren Fußpunkt sichtbar ist.

| Aufstellung | Farbe richtig | Fehler im Median | Fehler bei 95 % der Teile |
|---|---|---|---|
| von oben | 95 % | höchstens 0,5 cm | höchstens 1 cm |
| angelehnt, freihand | 95 % | höchstens 1 cm | höchstens 2 cm |

Außerdem: keine Messung, solange sich eine Hand über dem Blatt bewegt. Eine ruhig liegende Hand führt zu „Hand weg, bitte“ oder zu einer Messung ohne die verdeckten Teile, nie zu einem falschen roten Teil.

**Abbruch:** Werden nach zwei Korrekturrunden keine 90 % bei der Farbe erreicht, nicht weiterbauen. Dann über farbige Aufkleber oder weniger Farben entscheiden. Scheitert nur die angelehnte Position, zuerst größere Toleranzen und ein erhöhter Stand.

### Phase 2: Töne

Liefert: Tonmodul und Hörprobe mit Schieberegler für den Abstand.

Abnahme: Zwei Personen ordnen ohne Blick auf den Bildschirm „nah“, „mittel“, „weit“ und „Treffer“ in mindestens 9 von 10 Fällen richtig zu. Ton kommt auch bei aktivem Stummschalter.

### Phase 3: Nachbauen

Liefert: Modus A vollständig, drei Stufen, Schummeln mit Einspruch.

Abnahme: Zehn Runden hintereinander ohne Blick auf den Bildschirm und ohne Neuladen. Höchstens eine falsche Bewertung bei sichtbaren Teilen. Drei absichtlich versteckte Teile werden angelehnt übersehen und beim Einspruch von oben gefunden. Zwischen Ruhe und erstem Ton vergehen höchstens 0,5 s.

### Phase 4: Schatzsuche

Liefert: Modus B. Nutzt Erkennung, Zuordnung und Töne unverändert.

Abnahme: Der Jüngste schafft eine Runde auf „leicht“ nach einmaligem Vormachen.

### Phase 5: Blitz und Feinschliff

Liefert: Modus C, Offline-Betrieb als Homescreen-App, kurze Anleitung.

Abnahme: Start im Flugmodus funktioniert, Kamera und Ton inklusive.

## Automatische Tests

- `vision/`: jedes Testfoto gegen seine Sollwerte
- `game/`: Zuordnung bei mehreren gleichfarbigen Teilen, fehlende und überzählige Teile, Grenzfälle der Toleranz
- `audio/`: Pausenlänge nimmt mit sinkendem Abstand nie zu
- Ablauf: ein vollständiges Nachbauen mit simulierter Kamera

Diese Tests ersetzen die Abnahme auf dem iPhone nicht.

## Nicht in Version 1

Helle und schwarze Teile, Augenzahlen, Live-Radar, Mehrgeräte-Spiel, Highscore im Netz, Spracheingabe.

## Offene Fragen an den Auftraggeber

1. Welches iPhone-Modell und welche iOS-Version?
2. Woran lehnt das iPhone üblicherweise, und welche Aufstellung hat im Fototest das ganze Blatt gezeigt?
3. Reicht A4? Bei fünf Teilen und Markern am Rand wird es eng, A3 aus zwei Blättern ist die Alternative.

## Quellen

- Stummschalter: https://bugs.webkit.org/show_bug.cgi?id=237322
- Wake Lock: https://bugs.webkit.org/show_bug.cgi?id=254545
- Audio Session: https://developer.mozilla.org/docs/Web/API/AudioSession/type
- Weißabgleich und Belichtung (Sekundärquelle): https://github.com/xcwds/xcwds/pull/360
- Zoom in Safari (Sekundärquelle): https://github.com/xcwds/xcwds/pull/360
- Standardauflösung (Sekundärquelle): https://github.com/xcwds/xcwds/pull/358
