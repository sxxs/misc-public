# Pocket Heist 2

Eigenständiges, statisches Browserspiel für zwei Personen. Öffne das Verzeichnis über HTTP, etwa mit `python3 -m http.server 8000`. Alternativ erzeugt `node offline.mjs` eine HTML-Datei zum Öffnen per Doppelklick. Node 22.12+ genügt, npm-Pakete sind nicht erforderlich.

## Zu zweit spielen

1. Im Editor eine Mission verändern oder mit dem Blatt-Symbol ein neues Raster anlegen. Ein zweiter Klick auf eine Wache dreht sie. Das Raster-Symbol öffnet Größe und PIN.
2. Testen und über „Level teilen“ den PH2-Code weitergeben. Die Prüfung kontrolliert die Erreichbarkeit mit Schaltern und Hinweisen. Das Timing muss man selbst testen.
3. Die zweite Person öffnet „Code laden“, sammelt alle Kerne und erreicht den Ausgang. Nach Erfolg oder Fehlschlag lässt sich der Lauf mit „Replay teilen“ als PH2R-Code zurückschicken.
4. Links setzen Zugriff auf dieselbe Spieladresse voraus. Die Codes funktionieren auch zwischen zwei Offline-Dateien der gleichen Version.

Klick oder Tap setzt ein Ziel, WASD und Pfeiltasten folgen den Rasterachsen. Leertaste tarnt, Esc pausiert, R startet neu. Ziehen schwenkt die Kamera, das Mausrad zoomt. Im Editor das Hand-Werkzeug zum Schwenken wählen. Der letzte Entwurf und zwölf abgeschlossene Läufe bleiben lokal im Browser. Keine Anmeldung, kein Serverzustand. Die Codes enthalten das Level einschließlich Rätsellösung und sind nicht als manipulationssicher gedacht. Die erste Spielversion hat ein eigenes Format.

## Technik

- `engine.js` simuliert bei 60 festen Schritten pro Sekunde. Eingaben werden mit dem aktuellen Schritt gespeichert. Sichtprüfung und Lichtkegel nutzen dieselbe Rasterabtastung.
- `view.js` kombiniert in Blender vorgerenderte Modelle, eine generierte Schachtkulisse, prozedurale Metalloberflächen und animierte Canvas-Lichtschichten. Der Boden liegt in einem eigenen Puffer.
- `audio.js` erzeugt die eigene adaptive Musik und Effekte mit ZzFX (Frank Force, MIT). Die Audiowiedergabe beginnt bei der ersten Interaktion.
- `lib/` enthält außerdem LZ-String (MIT), Lucide-Symbole (ISC/MIT), Barlow und IBM Plex Mono (OFL) samt Lizenzen.
- `node tests/play.mjs` prüft alle drei Missionen, Codes, die deterministische Wiedergabe sowie Editor und Sichtlinien.
