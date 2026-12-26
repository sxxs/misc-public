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

# Demo auf dem Mac, ohne Kamera: spielt eine Runde und legt Bilder ab
xcodebuild -project Wuerfelradar.xcodeproj -scheme Wuerfelradar \
  -destination 'platform=macOS,variant=Mac Catalyst' -derivedDataPath $OUT/mac CODE_SIGN_IDENTITY=- build
$OUT/mac/Build/Products/Debug-maccatalyst/Wuerfelradar.app/Contents/MacOS/Wuerfelradar \
  -demo -snapshots $OUT/bilder -window 402x874
```

Die Demo endet mit Code 0 nur, wenn die Runde gewonnen ist. Weitere Schalter: `-manual` (Ecken von Hand), `-calm` (weniger Bewegung), `-rounds 2`. Nach jeder Änderung an Ansichten die Bilder ansehen, mindestens 402x874, 874x402 und 320x568.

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

- `swift test`: 95 Tests, darunter acht ganze Abläufe (angelehnt, in der Hand mit bewegter Kamera, abends, ruhende Hand, falsche Kopie, abgeschnittenes Blatt, beim Nachbauen und beim Abräumen verrutschtes Blatt)
- Positionsfehler über 60 Aufbauten mit je drei Teilen: Median 0,18 cm, höchstens 0,88 cm bei Eckfehlern bis 3 px. Mit nachgezogenen Kanten 0,15 und 0,40 cm. Die Web-Fassung lag bei etwa 0,2 und 1,1 cm
- iOS-Build in Debug und Release ohne Fehler und ohne Warnung im eigenen Code
- Demo in vier Fenstergrößen gewonnen, Bilder angesehen
- Ton auf dem Mac mit nachgestellten Meldungen: Unterbrechung, Hintergrund und ein neues Urteil ohne gemeldetes Ende. Ein echter Anruf war nicht dabei

Alle Bilder darin sind berechnet: ohne Glanz, Mischlicht und Verzeichnung. Ein Teil hat einen Bildhauptpunkt neben der Mitte und fx ungleich fy, wie echte Kameras. Unter Linux wurde das fertige Paket nicht gebaut.

## Prüfliste fürs Gerät

- [ ] Kamera erlauben, ablehnen und in den Einstellungen nachträglich erlauben
- [ ] Blatt wird gefunden, Gitter sitzt, auch auf hellem Tisch. Ecken von Hand mit Lupe
- [ ] Hochkant und quer: Aus welchem Abstand passt A4 ins Bild? Verdecken Kamerainsel oder Rand etwas?
- [ ] Zehn Runden angelehnt mit je drei Teilen, App und Web-Fassung mit denselben Teilen im selben Licht
- [ ] iPhone antippen, anstoßen, verrücken: Bleibt das Gitter auf dem Blatt? („Blattkante neben dem Soll“ im Protokoll)
- [ ] Blatt nach dem Merken um 2 und um 5 cm verschieben: Kommt der neutrale Ton mit „verrutscht“? Und kommt er nie, wenn nichts verrutscht ist?
- [ ] iPhone frei über das Blatt halten: Steht „vorn“ an der Kante des Spielers?
- [ ] Neben das Bild und auf die Schrift tippen: Wird das Muster gemerkt? Lösen die Knöpfe nur sich selbst aus?
- [ ] Freihand: Kommt die Messung zur Ruhe oder ist die Schwelle zu streng?
- [ ] Hand ruht auf dem Blatt: Meldet LiDAR sie? Gibt es ohne Hand Fehlalarme über weißem Papier?
- [ ] Farben bei Tageslicht und Abendlicht, mit und ohne festgehaltene Belichtung
- [ ] Ton: Lautstärke, Klang, Stummschalter, Bluetooth. Gehört hat ihn noch niemand
- [ ] Anruf, Wecker, Kopfhörer und App-Wechsel mitten in der Runde und mitten im Urteil: Ist danach Ton da?
- [ ] Wärme und Rechenzeit je Bild nach längerem Spiel
- [ ] VoiceOver und große Schrift

Notieren: Gerät, iOS-Version, womit das iPhone gestützt war, dazu das Protokoll aus der Diagnose. Protokolle und Bilder nicht einchecken.

## Fallen

- **Achsen:** ARKit-Kamera x rechts, y oben, Blick entlang −z, Meter. Bild x rechts, y unten, Pixel. Blatt in cm mit z nach oben.
- **Ausrichtung:** `capturedImage` kommt immer in Sensorlage (quer). „Vorn“ ist die kameranahe Blattkante, nicht die untere Bildkante. Hängt das iPhone über dem Blatt, sagt die nächste Kante nichts: Dann ist vorn, wohin die Unterseite des iPhones zeigt (`quarterTurns` in `placeSheet`). Auch die Prüfung auf verdeckten Fuß schaut in Richtung des Punkts unter der Kamera.
- **Intrinsics** zählen ab der Mitte des linken oberen Pixels, ändern sich von Bild zu Bild und müssen mit dem Arbeitsbild skaliert werden.
- **Bildformat:** zwei Ebenen YCbCr, voller Wertebereich. Die Schwellen erwarten gammakodiertes RGB wie im Web.
- **Warum die Erkennung so rechnet:** Alles, was über den Tisch ragt, liegt vom Punkt unter der Kamera aus auf demselben Strahl, nur weiter hinten. Die Richtung stimmt also, und der nahe Rand der Fläche ist der Fuß. Halbe Breite dazu ergibt die Mitte. Oberhalb von 70° Blickwinkel gilt der Flächenschwerpunkt.
- **Blattkante neben dem Soll** (`drift()`): „nicht gefunden“ heißt, die Kante liegt weiter weg als die Suche reicht (2,5 cm), oder der Tisch ist so hell wie das Papier. War sie beim Merken da und fehlt jetzt oder liegt über 1 cm anders, gibt es kein Urteil, sondern den neutralen Ton. „Nicht prüfbar“ heißt, die Stelle ist nicht im Bild. Dann urteilt die App ohne diese Kontrolle.
- **Ton nach Unterbrechungen:** iOS meldet weder das Einschlafen der App noch jedes Ende einer Unterbrechung. `SoundPlayer` hält die Engine deshalb selbst an, richtet danach alles neu ein und spielt ein ungehörtes Urteil von vorn, wenn es höchstens 30 s alt ist.
- **Stillstehendes iPhone:** ARKit braucht Bewegung, um die Szene zu verstehen. Ecken gelten erst, wenn das Tracking normal ist.
- **Tipp auf das Bild** setzt die Ruhezeit zurück, weil er das iPhone erschüttert.
- **Referenz** für Schwellen und Texte bleibt der Block `<script id="core">` in `../index.html`.
