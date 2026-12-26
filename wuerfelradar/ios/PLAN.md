# Würfelradar als iPhone-App: Bauplan

Versuch neben dem Web-Durchstich (`../index.html`, Bauplan `../PLAN.md`). Zielgeräte: iPhone 17 Pro und 14 Pro, iOS 17 oder neuer. Kein Netz, kein Tracking, keine fremden Bibliotheken. Kamerabilder verlassen das Gerät nie, außer jemand teilt selbst ein Bild oder ein Protokoll.

Stand: Version 0.3.0. Die ersten Fassungen liefen auf einem iPhone, das Prinzip überzeugt. Am Tisch störte: Das Papier rutscht ständig, es gab zu viele Prüfungen und zu lange Klänge, und die Knöpfe am unteren Rand sind hinter dem Glas schlecht zu erreichen. Darum stecken jetzt vier Hütchen das Feld ab, Papier geht weiter. Diese Fassung ist nur mit künstlichen Bildern auf dem Mac geprüft. Die Fragen unten sind offen. Bauen, Signieren und die Prüfliste fürs Gerät stehen in `HANDOFF.md`.

## Was der Versuch klären soll

Diese Fragen beantwortet nur das Gerät:

1. Hält ARKit die Lage des Felds, wenn das iPhone angelehnt steht, angetippt wird oder verrutscht? Reicht das stille Nachführen an den Hütchen?
2. Geht das Spiel auch freihand?
3. Erkennt LiDAR eine Hand über dem Feld zuverlässiger als die Hautfarbe?
4. Hilft es, Belichtung und Weißabgleich nach dem Lernen festzuhalten?
5. Findet die App vier Hütchen und die Teile auf echtem Holz, auch wenn das Licht wandert?
6. Wie gut trifft LiDAR die Tischfläche? Davon hängen alle Maße des Felds ab.

Würfel misst LiDAR vermutlich nicht: Bei 1,5 cm Kantenlänge ist es zu grob. Farbe und Ort kommen aus dem Kamerabild. Die gemessene Höhe je Teil steht trotzdem im Protokoll.

## Umfang

Derselbe Ablauf wie im Web-Durchstich: Feld abstecken, Feld leer, vier Farben lernen, Muster legen und tippen, „Gemerkt“, abräumen, nachbauen, Urteil als Töne. Dazu:

- Feld zwischen vier Hütchen oder Würfeln auf dem bloßen Tisch. Haben sie vier verschiedene Farben, entfällt das Farbenlernen
- Statt der Hütchen ein Blatt Papier beliebiger Größe
- Die App findet die Ecken selbst, sonst antippen und mit Lupe zurechtziehen. „Andere Kante“ legt fest, wo vorn ist
- Hilfe nach dem Piepen: wärmer oder kälter als bei der Prüfung davor, auf Wunsch mit Richtung. Links, rechts und „zur vorderen Kante“ gelten vom Feld aus, denn das iPhone kann an jeder Seite stehen
- „Noch mal“ spielt das letzte Urteil ohne neue Prüfung
- Anzahl der Teile fest oder steigend, Knöpfe oben oder unten, Sprachbefehle (nur ohne Netz erkannt, sonst aus)
- Zeichnung auf dem Feld: Radarstrahl, Ringe um erkannte Teile, Ringe im Takt der Töne, Feier nach „Alles richtig!“
- Startmenü mit Bildgeschichte „So geht’s“, die vor dem ersten Spiel von selbst kommt
- Menü im Spiel: Weiter, neues Muster, Feld neu ausrichten, Farben neu lernen, Einstellungen, Diagnose, Problem melden, Ende
- Einstellungen: Genauigkeit, Wartezeit, Anzahl Teile, Hilfe, Knöpfe, Sprachbefehle, Lautstärke, Ansagen, Suchstrahl, Belichtung festhalten, LiDAR-Hand, Bilder mitschreiben, Schwellen der Erkennung
- Protokolle: Jedes Spiel schreibt mit, was die App gesehen und entschieden hat. Der Mac kann die Bilder nachrechnen
- Diagnose mit Werten, Reglern und Verlauf
- Demo mit berechneten Bildern, für alle Geräte ohne ARKit

Nicht dabei: Einspruch, Schwierigkeitsstufen, weitere Spielmodi, gedruckte Marker.

## Regeln

- Das Muster ist beim Nachbauen nie zu sehen, auch nicht angedeutet. Ringe zeigen nur, was gerade im Feld liegt. Einzige Ausnahme ist die Diagnose.
- Nie raten: Hand im Bild, unsichere Lage, verrutschtes Blatt, abgeschnittenes Feld und wechselnde Ergebnisse führen zum neutralen Ton, nicht zu einem Urteil.
- Prüfen, ohne zu stören: Ein verrücktes oder umgefallenes Hütchen hält das Spiel nicht an. Nur wenn alle verschoben sind und sich das Feld nicht nachführen lässt, gibt es den neutralen Ton. Hat sich nichts bewegt, kommt nur ein kurzer Klang statt des ganzen Urteils.
- Was auf dem leeren Tisch liegt, wird nicht heimlich gelernt: Sieht die App dort noch etwas, sagt sie es. „Ist leer“ entscheidet der Spieler, zum Beispiel bei Astlöchern und Spiegelungen.
- Ein Feld, das nicht zur wartenden Runde passt, wird erst vorgeschlagen, wenn das alte nicht zu finden ist.
- Sagen, was wahrscheinlich ist: Zwei Teile, die sich berühren, sind so groß wie eine Hand. Dann fragt die App zuerst danach und bietet weiter „Merken“ an, nicht das neue Ausrichten. Stehen vier Hütchen da, die kein Feld ergeben, nennt sie den Grund sofort.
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
  - `RadarVision`: Tischfläche (`PlaneKeeper`), Feld aus Hütchen oder Papier, stilles Nachführen (`FieldFollower`), Aussehen des leeren Tischs (`TableLook`), Projektion, Erkennung, Ruhe, LiDAR-Hand
  - `RadarGame`: Zustandsautomat, Zuordnung, Urteil mit Hilfe, Tonfolge, Klangsynthese, Bedeutung der Sprachbefehle
  - `RadarLog`: Zeilen und Dateien eines Protokolls, `replay()` rechnet ein aufgezeichnetes Bild noch einmal
  - `RadarScene`: Raytracer für Tests und Demo. Er hat eigene Kameramathematik und importiert `RadarVision` nie, sonst macht er deren Fehler mit
  - `Tests/RadarFlowTests`: ganze Runden vom Raytracer bis zum Urteil
- `App/`: dünne Schicht aus SwiftUI, ARKit, Vision und AVFoundation. Was sich ohne Gerät prüfen lässt, gehört nach `RadarKit`.
  - `Camera`: ARKit-Sitzung, Kopien von Bild und Tiefe, Tischfläche zu jedem Bild, Ecken des Papiers, Belichtung festhalten
  - `Model`: `RadarWorker` rechnet auf eigener Warteschlange, `AppModel` gibt das Ergebnis an die Ansichten. `CornerDesk` ist der Schritt mit den Ecken, `Preferences` hält, was der Spieler eingestellt hat
  - `Log`: `Witness` beobachtet das Spiel, `Recorder` schreibt auf eigenen Warteschlangen
  - `Views`, `Sound`, `Demo`
- `Wuerfelradar.xcodeproj`: von Hand geschrieben. Der Ordner `App/` ist synchronisiert, neue Dateien darin gehören von selbst zur App. Alle Einstellungen stehen in `Config/Base.xcconfig`.
- `werkzeug/`: Protokolle holen (`protokolle-holen.sh`) und nachrechnen (`nachspiel/`), Anleitung in `LIESMICH.md`. `icon.swift` zeichnet das App-Icon

## Lage des Felds

Zu jedem Bild gehört die Tischfläche. LiDAR misst sie, gemittelt über mehrere Bilder. Zeigte der Anfang eine Schachtel neben dem Feld, gibt sie nach, sobald eine andere Fläche mehrere Bilder lang deutlich größer ist. Ohne LiDAR zählt die waagerechte Ebene von ARKit, auf die der größte Teil des Bilds fällt. Aus vier Bildpunkten und dieser Fläche folgen Ort und Größe des Felds in Zentimetern, ohne dass die Größe vorher bekannt ist. Danach steht das Feld in Weltkoordinaten fest und wird in jedes Kamerabild projiziert.

**Hütchen:** Die Ecken sind die Füße der vier Hütchen. Solange das Feld leer ist, lernt die App, wie der Tisch dazwischen aussieht: Was später davon abweicht, ist ein Teil. Vor jeder Prüfung schaut sie, wo die Hütchen im Bild stehen. Haben sich alle gemeinsam ein wenig verschoben, lag ARKit daneben, und das Feld wird still nachgeführt. Hat sich nur eines bewegt, war es jemand am Tisch, und das Feld bleibt.

**Papier:** Die Ecken sind die des Blatts. Ohne Tischfläche geht nur A4, dessen Größe dann die Lage ergibt. Ob das Blatt noch dort liegt, prüfen die Papierkanten: beim Merken, vor dem Nachbauen und vor jedem Urteil. Weichen sie seit dem Merken um mehr als 1 cm ab oder sind sie verschwunden, muss das Blatt neu ausgerichtet werden.

**Neu ausrichten:** Passt das neue Feld zum alten, bekommt es dessen Koordinaten und das Muster bleibt gültig, sonst beginnt eine neue Runde. Beginnt ARKit neu, sagen vier verschiedene Farben, wo vorn war. Sonst zeigt es der Spieler.
