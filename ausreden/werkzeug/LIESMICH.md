# Werkzeug

- `saetze.mjs` listet alle gesprochenen Sätze aus `folgen/` und `js/texte.js` als JSON.
- `stimmen.py` erzeugt daraus die Aufnahmen in `stimmen/` (Qwen3-TTS, Anleitung oben in der Datei). Es rechnet nur, was fehlt. Der Dateiname ist eine Prüfsumme aus Figur und Text: Nach einer Textänderung fehlt die Aufnahme, der Satz bleibt stumm, bis man das Skript laufen lässt.
- `musik/` enthält die Kompositionen als Python-Skripte. `studio.py` rendert sie mit FluidSynth und der Klangbibliothek MuseScore General (MIT), `export.py` legt die Schleifen mit etwas Überlappung in `../musik/` ab.

Alle Dateien werden vor dem Veröffentlichen erzeugt. Das Spiel selbst braucht keinen Build-Schritt.
