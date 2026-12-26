# Würfelradar als iPhone-App: Bauplan

Versuch neben dem Web-Durchstich (`../index.html`, Bauplan `../PLAN.md`). Zielgeräte: iPhone 17 Pro und 14 Pro, iOS 17 oder neuer. Kein Netz, kein Tracking, keine fremden Bibliotheken. Kamerabilder verlassen das Gerät nie, außer jemand teilt selbst ein Bild oder ein Protokoll.

Stand: Version 0.2.0. Die erste Fassung lief auf einem iPhone, das Prinzip überzeugt. Menü, Einstellungen und Protokolle sind neu und nur mit künstlichen Bildern auf dem Mac geprüft. Die vier Fragen unten sind offen. Bauen, Signieren und die Prüfliste fürs Gerät stehen in `HANDOFF.md`.

## Was der Versuch klären soll

Diese vier Fragen beantwortet nur das Gerät:

1. Hält ARKit die Lage des Blatts, wenn das iPhone angelehnt steht, angetippt wird oder verrutscht?
2. Geht das Spiel auch freihand?
3. Erkennt LiDAR eine Hand über dem Blatt zuverlässiger als die Hautfarbe?
4. Hilft es, Belichtung und Weißabgleich nach dem Farbenlernen festzuhalten?

Würfel misst LiDAR vermutlich nicht: Bei 1,5 cm Kantenlänge ist es zu grob. Farbe und Ort kommen aus dem Kamerabild. Die gemessene Höhe je Teil steht trotzdem im Protokoll.

## Umfang

Derselbe Ablauf wie im Web-Durchstich: Blatt festlegen, Blatt leer, vier Farben lernen, Muster legen und tippen, „Gemerkt“, abräumen, nachbauen, Urteil als Töne. Dazu:

- Eckenvorschlag, sonst antippen und mit Lupe zurechtziehen, hochkant oder quer
- Zeichnung auf dem Blatt: Radarstrahl, Ringe um erkannte Teile, Ringe im Takt der Töne, Feier nach „Alles richtig!“
- Startmenü mit Bildgeschichte „So geht’s“, die vor dem ersten Spiel von selbst kommt
- Menü im Spiel: Weiter, neues Muster, Blatt neu ausrichten, Farben neu lernen, Einstellungen, Diagnose, Problem melden, Ende
- Einstellungen: Genauigkeit, Wartezeit, Lautstärke, Ansagen, Suchstrahl, Belichtung festhalten, LiDAR-Hand, Bilder mitschreiben, Schwellen der Erkennung
- Protokolle: Jedes Spiel schreibt mit, was die App gesehen und entschieden hat. Der Mac kann die Bilder nachrechnen
- Diagnose mit Werten, Reglern und Verlauf
- Demo mit berechneten Bildern, für alle Geräte ohne ARKit

Nicht dabei: Einspruch, Schwierigkeitsstufen, weitere Spielmodi, gedruckte Marker.

## Regeln

- Das Muster ist beim Nachbauen nie zu sehen, auch nicht angedeutet. Ringe zeigen nur, was gerade auf dem Blatt liegt. Einzige Ausnahme ist die Diagnose.
- Nie raten: Hand im Bild, unsichere Lage, verrutschtes oder abgeschnittenes Blatt und wechselnde Ergebnisse führen zum neutralen Ton, nicht zu einem Urteil.
- Nie stumm warten: Kommt die App beim Merken, Abräumen oder Prüfen nicht weiter, ist nach einigen Sekunden der neutrale Ton zu hören und der Grund steht da.
- Beim Merken ist der ganze Bildschirm der Knopf, nicht nur das Kamerabild. Andere Knöpfe gehen vor.
- Solange das Menü offen ist, misst die App nichts und bleibt still, und der Bildschirm darf ausgehen. Schneidet es ein Urteil ab, kommt das Urteil danach noch einmal.
- Ändert jemand Genauigkeit oder Erkennung, prüft die App die liegende Kopie neu.
- Bilder schreibt die App nur mit, wenn es eingeschaltet ist. Ausnahme ist das eine Bild bei „Problem melden“, und dort steht es dabei.
- Das Protokoll enthält nichts Persönliches von selbst: kein Gerätename, kein Name eines Kopfhörers. Es bleibt auf dem iPhone, bis es jemand teilt oder per Kabel abholt.
- Keine Vibration, sie erschüttert das angelehnte iPhone.
- „Bewegung reduzieren“ ersetzt Strahl, wachsende Ringe und Konfetti durch ruhige Zeichen.

## Aufbau

- `RadarKit/`: Swift-Paket ohne Apple-Frameworks
  - `RadarTypes`: gemeinsame Typen, Koordinaten, Einstellungen, Protokoll `Eyes`
  - `RadarVision`: Blattlage aus vier Ecken, Projektion, Erkennung, Ruhe, LiDAR-Hand
  - `RadarGame`: Zustandsautomat, Zuordnung, Urteil, Tonfolge, Klangsynthese
  - `RadarLog`: Zeilen und Dateien eines Protokolls, `replay()` rechnet ein aufgezeichnetes Bild noch einmal
  - `RadarScene`: Raytracer für Tests und Demo. Er hat eigene Kameramathematik und importiert `RadarVision` nie, sonst macht er deren Fehler mit
  - `Tests/RadarFlowTests`: ganze Runden vom Raytracer bis zum Urteil
- `App/`: dünne Schicht aus SwiftUI, ARKit, Vision und AVFoundation. Was sich ohne Gerät prüfen lässt, gehört nach `RadarKit`.
  - `Camera`: ARKit-Sitzung, Kopien von Bild und Tiefe, Eckensuche, Belichtung festhalten
  - `Model`: `RadarWorker` rechnet auf eigener Warteschlange, `AppModel` gibt das Ergebnis an die Ansichten
    `Preferences` hält, was der Spieler eingestellt hat
  - `Log`: `Witness` beobachtet das Spiel, `Recorder` schreibt auf eigenen Warteschlangen
  - `Views`, `Sound`, `Demo`
- `Wuerfelradar.xcodeproj`: von Hand geschrieben. Der Ordner `App/` ist synchronisiert, neue Dateien darin gehören von selbst zur App. Alle Einstellungen stehen in `Config/Base.xcconfig`.
- `werkzeug/`: Protokolle holen (`protokolle-holen.sh`) und nachrechnen (`nachspiel/`), Anleitung in `LIESMICH.md`. `icon.swift` zeichnet das App-Icon

## Blattlage

ARKit liefert Lage und Brennweite der Kamera. Aus vier Bildecken und der bekannten Größe von A4 folgt die Lage des Blatts im Raum, ohne Ebenenerkennung. Danach steht das Blatt in Weltkoordinaten fest und wird in jedes Kamerabild projiziert.

Ob es dort noch liegt, prüfen die Papierkanten: beim Merken, vor dem Nachbauen und vor jedem Urteil. Weichen sie seit dem Merken um mehr als 1 cm ab oder sind sie verschwunden, muss das Blatt neu ausgerichtet werden. Bei gleicher Größe bleibt das Muster dabei gültig, sonst beginnt eine neue Runde. Findet ARKit die Stelle nicht wieder und beginnt neu, zeigt der Spieler, welche Kante vorn war.
