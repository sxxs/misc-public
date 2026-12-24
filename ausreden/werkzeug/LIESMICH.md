# Werkzeug

- `saetze.mjs` listet alle gesprochenen Sätze aus `folgen/` und `js/texte.js` als JSON.
- `stimmen.py` erzeugt daraus die Aufnahmen in `stimmen/` (Qwen3-TTS, Anleitung oben in der Datei). Es rechnet nur, was fehlt. Der Dateiname ist eine Prüfsumme aus Figur und Text: Nach einer Textänderung fehlt die Aufnahme, der Satz bleibt stumm, bis man das Skript laufen lässt.
- `pruefen.mjs` prüft das Skript in einer Sekunde: unbekannte Optionen und Befehle, Sprungziele, gleiche Anfangsbuchstaben, fehlende Aufnahmen, Wege ohne Ende.
- `spieltest.mjs` spielt beide Folgen auf je drei Wegen im Browser (Playwright, etwa zwei Minuten) und vergleicht jeden getippten Satz mit dem Skript. Je ein Lauf macht viele Tippfehler, damit die Ente oft unterbricht.
- `musik/` enthält die Kompositionen als Python-Skripte. `studio.py` rendert sie mit FluidSynth und der Klangbibliothek MuseScore General (MIT), `export.py` legt die Schleifen mit etwas Überlappung in `../musik/` ab.

Alle Dateien werden vor dem Veröffentlichen erzeugt. Das Spiel selbst braucht keinen Build-Schritt.
