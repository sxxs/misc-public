# Werkzeug

- `saetze.mjs` listet alle gesprochenen Sätze aus `folgen/` und `js/texte.js` als JSON.
- `stimmen.py` erzeugt daraus die Aufnahmen in `stimmen/` (Qwen3-TTS, Anleitung oben in der Datei). Es rechnet nur, was fehlt. Der Dateiname ist eine Prüfsumme aus Figur und Text: Nach einer Textänderung fehlt die Aufnahme, der Satz bleibt stumm, bis man das Skript laufen lässt.
- `pruefen.mjs` prüft die Skripte in ein paar Sekunden: unbekannte Optionen und Befehle, Sprungziele, gleiche Anfangsbuchstaben, fehlende Aufnahmen, Wege ohne Ende, wer auf der Bühne steht, was der Held trägt, ob nur Geschriebenes Zeichen wie `/` enthält und dabei eine Schreibfläche im Bild ist, und ob jede Anspielung vorbereitet war (`VORHER`, für neue Folgen ergänzen).
- `spieltest.mjs` spielt alle Folgen auf je drei Wegen im Browser (Playwright, etwa zehn Minuten) und vergleicht jeden getippten Satz mit dem Skript. Ein Teil des Namens als Argument spielt nur diese Läufe, zum Beispiel `"Folge 4"` oder `Zeichen` (echte Tastenereignisse für `@ ( ) " / -` auf PC, Mac und einer nicht deutschen Tastatur) oder `Reste` (was Folge 4 und 5 an den Figuren hinterlassen und ob Weiterspielen an jedem Satz dieselbe Bühne zeigt). `NACHEINANDER=1` braucht wenig Speicher, `GEDULD=400` gibt jedem Lauf mehr Sekunden. Je ein Lauf macht viele Tippfehler, damit die Ente oft unterbricht.
- `musik/` enthält die Kompositionen als Python-Skripte. `studio.py` rendert sie mit FluidSynth und der Klangbibliothek MuseScore General (MIT), `export.py` legt die Schleifen mit etwas Überlappung in `../musik/` ab.

Alle Dateien werden vor dem Veröffentlichen erzeugt. Das Spiel selbst braucht keinen Build-Schritt.
