# Würfelradar als iPhone-App: Bauplan

Stand: 26.12.2026. Versuch neben dem Web-Durchstich (`../index.html`, Bauplan `../PLAN.md`). Zielgeräte: iPhone 17 Pro und 14 Pro, iOS 17 oder neuer. Kein Netz, kein Tracking, keine fremden Bibliotheken. Kamerabilder verlassen das Gerät nie.

## Was der Versuch klären soll

1. Hält ARKit die Lage des Blatts, wenn das iPhone angelehnt steht, angetippt wird oder verrutscht?
2. Geht das Spiel auch freihand?
3. Erkennt LiDAR eine Hand über dem Blatt zuverlässiger als die Hautfarbe?
4. Hilft es, Belichtung und Weißabgleich nach dem Farbenlernen festzuhalten?

Würfel misst LiDAR nicht: Bei 1,5 cm Kantenlänge ist es zu grob. Farbe und Ort kommen aus dem Kamerabild.

## Umfang

Derselbe Ablauf wie im Web-Durchstich: Blatt festlegen, Blatt leer, vier Farben lernen, Muster legen und tippen, „Gemerkt“, abräumen, nachbauen, Urteil als Töne. Dazu Diagnose mit Reglern, Protokoll und Bild speichern.

Nicht dabei: Einspruch, Schwierigkeitsstufen, weitere Spielmodi, gedruckte Marker, Gestaltung.

## Aufbau

- `RadarKit/`: Swift-Paket ohne Apple-Frameworks, unter Linux gebaut und getestet (`swift test`).
  - `RadarTypes`: gemeinsame Typen, Koordinaten, Einstellungen, Protokoll `Eyes`
  - `RadarVision`: Blattlage aus vier Ecken, Projektion, Erkennung, Ruhe, LiDAR-Hand
  - `RadarGame`: Zustandsautomat, Zuordnung, Urteil, Tonfolge, Klangsynthese
- `App/`: dünne Schicht aus SwiftUI, ARKit, Vision und AVFoundation. Alles, was sich ohne Gerät prüfen lässt, gehört nach `RadarKit`.
- `Wuerfelradar.xcodeproj`: erzeugt mit `werkzeug/projekt.rb`

## Blattlage

ARKit liefert Lage und Brennweite der Kamera. Aus vier Bildecken und der bekannten Größe von A4 folgt die Lage des Blatts im Raum, ohne Ebenenerkennung. Danach steht das Blatt in Weltkoordinaten fest und wird in jedes Kamerabild projiziert.
