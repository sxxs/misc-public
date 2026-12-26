# Übergabe: Würfelradar als iPhone-App

Stand: 26.12.2026. Für die Sitzung, die auf dem Mac mit Xcode weiterbaut. Reihenfolge zum Lesen: `CLAUDE.md` im Wurzelordner, `../PLAN.md` (Spiel, Töne, Entscheidungen), `PLAN.md` (dieser Versuch), dann diese Datei.

## Stand

| Teil | Zustand |
|---|---|
| Web-Durchstich `../index.html`, 0.1.0 | fertig, auf `main`. Auf einem echten iPhone noch nicht getestet |
| Tests dazu in `../test/` | 20 Tests bestehen, Ablauftest in Chromium besteht |
| `RadarKit/Package.swift`, `RadarTypes/Types.swift` | geschrieben, unter Linux mit Swift 6.2.4 gebaut (mit leeren Platzhaltern in den anderen Zielen) |
| `RadarVision`, `RadarGame`, alle Swift-Tests | fehlen. Das Paket baut erst, wenn in jedem Ziel eine Quelldatei liegt |
| `App/`, Xcode-Projekt, `werkzeug/projekt.rb` | fehlen. `PLAN.md` beschreibt das Ziel |

Branch: `claude/hopeful-knuth-w6j6tc`. Er enthält `main` und zusätzlich nur `wuerfelradar/ios/`.

## Vorgaben des Auftraggebers

- Die App entsteht parallel zum Web-Durchstich, in einem mittelgroßen Workflow (unter 10 Agenten).
- Geräte: iPhone 17 Pro und 14 Pro. Beide haben LiDAR.
- Nur in `wuerfelradar/` arbeiten (Regel aus `../PLAN.md`). `../index.html` dabei nicht anfassen.
- Jeder Merge nach `main` ist eine Veröffentlichung. Die bisherige Freigabe galt nur für den Web-Durchstich.
- Das Repo ist öffentlich: keine Team-ID, keine Namen, keine Fotos mit Metadaten einchecken.
- Kommentare und Commits englisch, Texte in der App deutsch.

## Die Referenz: Block `<script id="core">` in `../index.html`

Die Rechenlogik ist dort fertig und getestet. Nach Swift übertragen statt neu erfinden:

| JavaScript | Ziel in Swift | Was sich ändert |
|---|---|---|
| `homography`, `pose`, `geometry` | `RadarVision` | Brennweite ist durch ARKit bekannt, die Schätzung entfällt |
| `paperMap`, `detect`, `learn` | `RadarVision` | siehe „Fallen“ |
| `blocks`, `motion` | `RadarVision` | Raster in Blattkoordinaten statt in Bildpixeln, sonst zählt jede Bewegung des iPhones als Bewegung auf dem Blatt |
| `cornerPatches`, `drift` | entfällt | ARKit verfolgt die Lage |
| `assign`, `combine`, `judge`, `rememberText`, `pause`, `score` | `RadarGame` | unverändert, Zeiten in Sekunden |
| Zustände in `<script id="app">`, Funktion `step` | `RadarGame` | Zustandsautomat mit übergebener Zeit, sieht die Kamera nur über das Protokoll `Eyes` |

`../test/logic.test.mjs` und `../test/images.test.mjs` liefern die Testfälle, `../test/scene.mjs` den Raytracer für künstliche Bilder. Der Raytracer behält seine eigene Kameramathematik, damit er Fehler der App nicht mitmacht.

Vergleichswerte aus dem Web: 60 zufällige angelehnte Aufbauten mit je drei Teilen, alle Farben richtig, Positionsfehler im Median etwa 0,2 cm, höchstens 1,1 cm bei Eckfehlern bis 3 px (Bild 960 px breit). Künstliche Bilder ohne Glanz, Mischlicht und Verzeichnung.

## Warum die Erkennung so rechnet

Alles, was über den Tisch ragt, liegt vom Punkt unter der Kamera aus auf demselben Strahl, nur weiter hinten. In Polarkoordinaten um diesen Punkt stimmt deshalb die Richtung, und der nahe Rand der Fläche ist der Fuß. Halbe Breite dazu ergibt die Mitte. Oberhalb von 70° Blickwinkel gilt stattdessen der Flächenschwerpunkt.

## Fallen

- **Achsen:** ARKit-Kamera x rechts, y oben, Blick entlang −z, Meter. Bild x rechts, y unten, Pixel. Blatt in cm mit z nach oben. Umrechnung an genau einer Stelle, mit Test.
- **Ausrichtung:** `capturedImage` kommt immer in Sensorlage (quer), egal wie das iPhone steht. „Vorn“ ist deshalb die kameranahe Blattkante in Blattkoordinaten, nicht die untere Bildkante wie in `sortCorners`. Auch die Prüfung auf verdeckten Fuß (`covered`) schaut im Web nach unten im Bild und muss in Richtung des Punkts unter der Kamera schauen.
- **Intrinsics** gelten für die Auflösung von `capturedImage` und müssen mitskaliert werden, wenn das Arbeitsbild kleiner ist.
- **Bildformat:** zwei Ebenen YCbCr, voller Wertebereich. Die Schwellen der Erkennung erwarten gammakodiertes RGB wie im Web.
- **Blattlage:** Aus vier Ecken, bekannter A4-Größe und Intrinsics direkt lösen, dann mit der Kameralage in Weltkoordinaten umrechnen. Quer oder hoch: beide rechnen, kleinerer Rückprojektionsfehler gewinnt, von Hand umschaltbar. Die Blattnormale muss ungefähr nach oben zeigen, das ist eine gute Plausibilitätsprüfung.
- **Stillstehendes iPhone:** ARKit braucht Bewegung, um die Szene zu verstehen. Ecken erst annehmen, wenn das Tracking normal ist. Wird es eingeschränkt, nicht werten, sondern „unklar“ melden.
- **Hand:** Mit LiDAR zählen Tiefenpunkte über `handHeight`. Die Hautfarbe (`skin` in `detect`) ist nur der Ersatz ohne LiDAR, sie löst bei Mischlicht vermutlich Fehlalarm aus.
- **LiDAR misst keine Würfel.** Eine Studie zum iPhone 12 Pro nennt etwa ±1 cm bei Objekten über 10 cm. Im Protokoll trotzdem die gemessene Höhe je Teil mitschreiben, das beantwortet die Frage für diese Geräte.
- **Tipp auf „Muster merken“** setzt die Ruhezeit zurück, weil er das iPhone erschüttert.
- **Nie raten:** Hand im Bild, wechselnde Ergebnisse oder falsche Anzahl führen zum neutralen Ton, nicht zu einem Urteil.

## Ungeprüfte Annahmen

An der Apple-Dokumentation oder am Gerät klären, bevor Code darauf aufbaut:

- ARKit nutzt für World Tracking nur das Hauptobjektiv, nicht den Ultraweitwinkel. Dann passt A4 quer bei hochkant gehaltenem iPhone und 30 cm Abstand nicht ins Bild.
- `configurableCaptureDeviceForPrimaryCamera` erlaubt es, Belichtung und Weißabgleich während der Sitzung festzuhalten.
- Vision erkennt ein leeres weißes A4-Blatt bei etwa 20° Blickwinkel gut genug für einen Eckenvorschlag. Antippen und Verschieben muss trotzdem gehen.
- Ton kommt mit der Kategorie `playback` auch bei aktivem Stummschalter.

## Vorgeschlagener Workflow

1. **Bauen, parallel:** (a) `RadarVision` mit Raytracer und Tests, (b) `RadarGame` mit Tests und Klangsynthese, (c) ARKit-Schicht: Sitzung, Bild- und Tiefenkopie, Eckenvorschlag, Belichtung festhalten, (d) SwiftUI, Tonausgabe, Diagnose, Protokoll, Xcode-Projekt. `RADAR_ONLY=vision` oder `RADAR_ONLY=game` baut eine Hälfte allein, jeder Agent nimmt einen eigenen `--scratch-path`.
2. **Zusammenführen, ein Agent:** Ablauftest vom Raytracer bis zum Urteil, `xcodebuild` für iOS, Umgebungsvariable `RADAR_ONLY` entfernen.
3. **Prüfen, parallel:** Achsen und Einheiten; Apple-APIs, Threads und Speicher; Ablauf und Bedienung gegen die Pläne.
4. **Beheben, ein Agent:** danach alle Tests und den Build noch einmal.

Das Xcode-Projekt darf auf dem Mac auch anders entstehen als mit `werkzeug/projekt.rb`. Dann `PLAN.md` anpassen.

## Fertig, wenn

- `swift test` in `RadarKit` besteht, mit Fehlern der Position in der Größenordnung der Web-Fassung.
- `xcodebuild` für ein iOS-Gerät ohne Fehler durchläuft.
- Die App auf dem iPhone startet und eine Runde mit drei Teilen spielt. ARKit läuft nicht im Simulator.
- Am Ende steht, was am Gerät geprüft wurde und was nicht.

## Danach am Gerät

Zehn Runden angelehnt mit je drei Teilen, in beiden Fassungen mit denselben Teilen und demselben Licht. Dazu die vier Fragen aus `PLAN.md`. Notieren: Gerät, iOS-Version, womit das iPhone gestützt war, Protokoll.
