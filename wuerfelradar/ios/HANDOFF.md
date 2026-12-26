# Übergabe: Würfelradar als iPhone-App

Reihenfolge zum Lesen: `CLAUDE.md` im Wurzelordner, `../PLAN.md` (Spiel, Töne, Entscheidungen), `PLAN.md` (dieser Versuch), dann diese Datei.

## Vorgaben des Auftraggebers

- Geräte: iPhone 17 Pro und 14 Pro. Beide haben LiDAR.
- Für die App nur in `wuerfelradar/ios/` arbeiten, `../index.html` nicht anfassen.
- Jeder Merge nach `main` ist eine Veröffentlichung. Die Freigabe galt nur für den Web-Durchstich.
- Das Repo ist öffentlich: keine Team-ID, keine Namen, keine Fotos mit Metadaten einchecken.
- Kommentare und Commits englisch, Texte in der App deutsch.

## Bauen und prüfen

Gebaut mit Xcode 27.3 und iOS SDK 27.3. In `wuerfelradar/ios`, mit einem Ordner außerhalb des Repos als `$OUT`:

```sh
swift test --package-path RadarKit --scratch-path $OUT/swift

xcodebuild -project Wuerfelradar.xcodeproj -scheme Wuerfelradar \
  -destination 'generic/platform=iOS' -derivedDataPath $OUT/ios CODE_SIGNING_ALLOWED=NO build

# Demo auf dem Mac, ohne Kamera: spielt eine Runde, legt Bilder ab und schreibt ein Protokoll
xcodebuild -project Wuerfelradar.xcodeproj -scheme Wuerfelradar \
  -destination 'platform=macOS,variant=Mac Catalyst' -derivedDataPath $OUT/mac CODE_SIGN_IDENTITY=- build
$OUT/mac/Build/Products/Debug-maccatalyst/Wuerfelradar.app/Contents/MacOS/Wuerfelradar \
  -demo -snapshots $OUT/bilder -protokolle $OUT/prot -window 402x874

# Rechnet die Bilder der Demo nach, überall muss „= identisch“ stehen
swift run -c release --package-path werkzeug/nachspiel --scratch-path $OUT/nachspiel nachspiel $OUT/prot/Protokolle/0001-*
```

Die Demo endet mit Code 0 nur, wenn die Runde gewonnen ist und alle Proben unterwegs stimmen: Das Menü hält das Spiel an und ist still, ein abgeschnittenes Urteil kommt noch einmal, ein verrutschtes Blatt fällt auf, die Runde überlebt das neue Ausrichten, auch wenn ARKit dabei neu beginnt. Eine andere Genauigkeit führt zu einem neuen Urteil. Ein Bild vom Festhängen beim Farbenlernen und das Bild zu einer Meldung landen im Protokoll. Sonst steht hinter `PROBLEM`, was fehlt. Weitere Schalter: `-manual` (Ecken von Hand), `-calm` (weniger Bewegung), `-rounds 2`. Ohne `-protokolle` landen die Protokolle unter `~/Library/Application Support`. Ohne `-snapshots` ist die Demo zu hören. Nach jeder Änderung an Ansichten die Bilder ansehen, mindestens 402x874, 874x402, 320x568 und 750x421: So viel bleibt etwa auf einem quer gehaltenen iPhone zwischen den Rändern übrig, die Titelleiste des Mac-Fensters abgezogen. Demos nacheinander laufen lassen, sie teilen sich den Schalter „Bilder mitschreiben“.

## Signieren und starten

1. `Config/Local.xcconfig.example` nach `Config/Local.xcconfig` kopieren und die eigene Team-ID eintragen. Git ignoriert die Kopie. Das Team nicht in Xcode unter „Signing & Capabilities“ wählen: Dann schreibt Xcode es in die Projektdatei, und die ist öffentlich.
2. Weist Apple die Bundle-ID ab, was bei kostenlosen Konten vorkommen kann, in derselben Datei eine eigene eintragen.
3. iPhone verbinden, dem Mac vertrauen und unter Einstellungen > Datenschutz & Sicherheit den Entwicklermodus einschalten.
4. `Wuerfelradar.xcodeproj` öffnen, Schema „Wuerfelradar“ und das iPhone wählen, starten. Meldet das iPhone einen nicht vertrauenswürdigen Entwickler: Einstellungen > Allgemein > VPN & Geräteverwaltung.
5. Vor jedem Commit: `git diff` auf `DEVELOPMENT_TEAM` prüfen.

## Geklärte Annahmen

| Annahme | Ergebnis | Beleg |
|---|---|---|
| World Tracking nutzt nur das Hauptobjektiv | stimmt. A4 quer passt hochkant aus 30 cm nicht ins Bild. Die App läuft deshalb auch quer und nimmt 4:3, wenn es das gibt | Apple-Mitarbeiter im Entwicklerforum, Beitrag 831657 |
| Belichtung und Weißabgleich lassen sich festhalten | vorgesehen, ab iOS 16. Ohne Ultraweitwinkel liefert ARKit das Kameragerät nicht, dann bleibt alles automatisch | SDK-Header zu `configurableCaptureDeviceForPrimaryCamera`. Wirkung nur am Gerät prüfbar |
| Vision findet ein leeres Blatt bei etwa 20° Blickwinkel | ja, aber 2 bis 6 px daneben. Danach richtet `CornerFinder` das Bild nach der Schwerkraft auf, sucht ein zweites Mal und zieht die Kanten nach: 224 von 224 innerhalb von 3 px, höchstens 0,42 px | künstliche Bilder, kein echter Tisch |
| Ton kommt trotz Stummschalter | ja, mit Kategorie `playback` | Apple-Dokumentation |

Nicht brauchbar war `VNDetectDocumentSegmentationRequest`: Es versagt bei gedrehtem Sensorbild.

## Was geprüft ist

- `swift test` in `RadarKit`: 130 Tests, darunter zwölf ganze Abläufe (unter anderem angelehnt, in der Hand mit bewegter Kamera, abends, ruhende Hand, falsche Kopie, abgeschnittenes Blatt, verrutschtes Blatt, Runde nach neuem Ausrichten, Verrutschen gleich danach). In `werkzeug/nachspiel`: 11 Tests
- Positionsfehler über 60 Aufbauten mit je drei Teilen: Median 0,18 cm, höchstens 0,88 cm bei Eckfehlern bis 3 px. Mit nachgezogenen Kanten 0,15 und 0,40 cm. Die Web-Fassung lag bei etwa 0,2 und 1,1 cm
- iOS-Build in Debug und Release ohne Fehler und ohne Warnung im eigenen Code
- Eckensuche mit Teilen auf dem Blatt, 144 berechnete Bilder: ohne Teile in den Ecken 117 von 120 innerhalb von 1 px, mit Teilen in den Ecken oft 15 bis 60 px daneben. Darum dürfen beim neuen Ausrichten Teile liegen bleiben, nur nicht in den Ecken
- Demo in vier Fenstergrößen gewonnen, jede Ansicht angesehen, auch Menü, Einstellungen, Protokolle und „Problem melden“
- Protokoll der Demo mit `nachspiel` nachgerechnet: jedes ausgewertete Bild identisch, auch aus einem Zip mit mehreren Sitzungen
- Demo mitten in der Runde hart beendet: Protokoll lesbar, der nächste Start meldet den Abbruch
- Kosten des Mitschreibens auf dem Mac, Release, je drei Läufe zu 60 s: 20,0 Bilder/s mit und ohne, 2,4 ms je Bild mit und ohne. Bei 240 Bildern/s 1,30 statt 1,29 ms. Vom iPhone gibt es keine Zahlen
- Kopien zum Teilen verschwinden nach dem Teilen und beim Löschen der Protokolle, auf dem Mac ohne Teilen-Dialog geprüft
- Ton auf dem Mac mit nachgestellten Meldungen: Unterbrechung, verfallener Klang, Hintergrund und ein neues Urteil ohne gemeldetes Ende. Ein echter Anruf war nicht dabei

Alle Bilder darin sind berechnet: ohne Glanz, Mischlicht und Verzeichnung. Ein Teil hat einen Bildhauptpunkt neben der Mitte und fx ungleich fy, wie echte Kameras. Unter Linux wurde das fertige Paket nicht gebaut.

## Prüfliste fürs Gerät

- [ ] Kamera erlauben, ablehnen und in den Einstellungen nachträglich erlauben
- [ ] Blatt wird gefunden, Gitter sitzt, auch auf hellem Tisch. Ecken von Hand mit Lupe
- [ ] Hochkant und quer: Aus welchem Abstand passt A4 ins Bild? Verdecken Kamerainsel oder Rand etwas?
- [ ] Zehn Runden angelehnt mit je drei Teilen, App und Web-Fassung mit denselben Teilen im selben Licht
- [ ] iPhone antippen, anstoßen, verrücken: Bleibt das Gitter auf dem Blatt? (`drift` im Protokoll)
- [ ] Blatt nach dem Merken um 2 und um 5 cm verschieben: Kommt der neutrale Ton mit „verrutscht“? Und kommt er nie, wenn nichts verrutscht ist?
- [ ] iPhone frei über das Blatt halten: Steht „vorn“ an der Kante des Spielers?
- [ ] Neben das Bild und auf die Schrift tippen: Wird das Muster gemerkt? Lösen die Knöpfe nur sich selbst aus?
- [ ] Freihand: Kommt die Messung zur Ruhe oder ist die Schwelle zu streng?
- [ ] Hand ruht auf dem Blatt: Meldet LiDAR sie? Gibt es ohne Hand Fehlalarme über weißem Papier?
- [ ] Farben bei Tageslicht und Abendlicht, mit und ohne festgehaltene Belichtung
- [ ] Ton: Lautstärke, Klang, Stummschalter, Bluetooth. Gehört hat ihn noch niemand
- [ ] Anruf, Wecker, Kopfhörer und App-Wechsel mitten in der Runde und mitten im Urteil: Ist danach Ton da?
- [ ] VoiceOver und große Schrift, auch in Menü und Einstellungen

Menü und Einstellungen:

- [ ] Menü öffnet beim Antippen, aber nicht durch Ärmel oder Ellbogen. Danach geht die Runde weiter, ein abgeschnittenes Urteil kommt noch einmal
- [ ] Blatt nach einem echten Verrutschen neu ausrichten, auch mit liegenden Teilen: Bleibt das Muster, stimmen die Abstände danach? Fällt ein zweites Verrutschen gleich danach auf?
- [ ] iPhone verdecken und weglegen, bis ARKit neu beginnt (Zeile „Stelle nicht wiedergefunden“): Fragt die App nach der vorderen Kante?
- [ ] Menü offen liegen lassen: Geht der Bildschirm aus, geht die Runde danach weiter?
- [ ] Genauigkeit nach einem Urteil ändern: Kommt ein neues?
- [ ] Lautstärke in der App, Ansagen nach den Tönen
- [ ] „Belichtung festhalten“ und „Hand mit LiDAR erkennen“ aus und an: Ändert sich etwas an Farben und Fehlalarmen?
- [ ] „Problem melden“ mit offener Tastatur, hochkant und quer, mit und ohne „Bilder mitschreiben“
- [ ] App beenden und neu starten: Sind die Einstellungen noch da?

Protokolle:

- [ ] `protokolle-holen.sh` holt die Sitzungen, `nachspiel` rechnet sie nach. „= gleich bis auf Rundung“ ist auch in Ordnung
- [ ] Ein Protokoll und alle teilen (AirDrop), eines und alle löschen. Kommt auch ein großes Zip ganz an? Es wird 60 s nach dem Schließen des Dialogs gelöscht
- [ ] Zeilen `performance`: Bilder je Sekunde, ausgelassene Bilder und Rechenzeit, mit und ohne „Bilder mitschreiben“
- [ ] Wärme nach längerem Spiel (Zeilen „Wärme“)
- [ ] `look`: Bleiben Belichtung, ISO und Weißabgleich nach dem Farbenlernen gleich?
- [ ] App wegwischen, während gespielt wird: Meldet die nächste Sitzung den Abbruch?

Womit das iPhone gestützt war und wie das Licht war, steht in keinem Protokoll: notieren. Gerät, iOS-Version, Werte und Bilder stehen darin. Protokolle und Bilder nicht einchecken.

## Fallen

- **Achsen:** ARKit-Kamera x rechts, y oben, Blick entlang −z, Meter. Bild x rechts, y unten, Pixel. Blatt in cm mit z nach oben.
- **Ausrichtung:** `capturedImage` kommt immer in Sensorlage (quer). „Vorn“ ist die kameranahe Blattkante, nicht die untere Bildkante. Hängt das iPhone über dem Blatt, sagt die nächste Kante nichts: Dann ist vorn, wohin die Unterseite des iPhones zeigt (`quarterTurns` in `placeSheet`). Auch die Prüfung auf verdeckten Fuß schaut in Richtung des Punkts unter der Kamera.
- **Intrinsics** zählen ab der Mitte des linken oberen Pixels, ändern sich von Bild zu Bild und müssen mit dem Arbeitsbild skaliert werden.
- **Bildformat:** zwei Ebenen YCbCr, voller Wertebereich. Die Schwellen erwarten gammakodiertes RGB wie im Web.
- **Warum die Erkennung so rechnet:** Alles, was über den Tisch ragt, liegt vom Punkt unter der Kamera aus auf demselben Strahl, nur weiter hinten. Die Richtung stimmt also, und der nahe Rand der Fläche ist der Fuß. Halbe Breite dazu ergibt die Mitte. Oberhalb von 70° Blickwinkel gilt der Flächenschwerpunkt.
- **Blattkante neben dem Soll** (`drift()`): „nicht gefunden“ heißt, die Kante liegt weiter weg als die Suche reicht (2,5 cm), oder der Tisch ist so hell wie das Papier. War sie beim Merken da und fehlt jetzt oder liegt über 1 cm anders, gibt es kein Urteil, sondern den neutralen Ton. „Nicht prüfbar“ heißt, die Stelle ist nicht im Bild. Dann urteilt die App ohne diese Kontrolle.
- **Ton nach Unterbrechungen:** iOS meldet weder das Einschlafen der App noch jedes Ende einer Unterbrechung. `SoundPlayer` hält die Engine deshalb selbst an, richtet danach alles neu ein und spielt ein ungehörtes Urteil von vorn, wenn es höchstens 30 s alt ist.
- **Stillstehendes iPhone:** ARKit braucht Bewegung, um die Szene zu verstehen. Ecken gelten erst, wenn das Tracking normal ist.
- **Menü offen heißt keine Bilder:** `Gate` in `AppModel` hält sie vom Spiel fern, und `idle` sagt der Kamera, dass sie nichts kopieren und zeichnen soll. ARKit läuft weiter, sonst ginge die Lage verloren. Nachrichten, die der Worker noch schickt, warten in `late`. „Problem melden“ hält deshalb das letzte Bild vor dem Öffnen des Menüs fest und muss über `worker.problem()` gehen: Nur der Worker hat Bild und Spielstand.
- **Neu ausrichten behält das Muster** nur bei gleicher Blattgröße. `facing(like:)` dreht das neu gefundene Blatt so, dass vorn dort bleibt, wo es war. Beide Blätter müssen aus derselben ARKit-Welt stammen. Hat ARKit neu begonnen, weiß die App nicht, welche lange Kante vorn war, und fragt (`asksForFront`).
- **Soll der Blattkante nach dem Ausrichten** kommt aus den ersten Bildern danach (`settleEdge`), nicht aus der fertigen Kopie: Bis dahin kann das Blatt schon wieder verrutscht sein.
- **Kopien zum Teilen** gehören nach `ShareFolder`, sonst überleben sie das Löschen der Protokolle.
- **Getipptes** steht im Protokoll unter `Entry.typed` und darf nicht in die Konsole von iOS: Dort löscht es niemand.
- **Mitschreiben:** `Witness` vergleicht den Spielstand vor und nach jedem Bild, das Spiel selbst weiß nichts davon. `Recorder` darf nie jemanden warten lassen. Was in den Dateien steht, erklärt `werkzeug/LIESMICH.md`.
- **Nachrechnen gilt nur für gleichen Code:** Eine Änderung an `RadarVision` macht aus „= identisch“ ein „≠“. Dafür ist das Werkzeug da: Es zeigt, was sich an alten Aufnahmen ändert.
- **Tipp auf das Bild** setzt die Ruhezeit zurück, weil er das iPhone erschüttert.
- **Referenz** für Schwellen und Texte bleibt der Block `<script id="core">` in `../index.html`.
