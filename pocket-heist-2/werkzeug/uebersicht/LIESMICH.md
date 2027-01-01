# Levelübersicht

Eine interne Seite mit allen Karten: Bilder als Galerie oder Liste, Idee, Lösungsweg mit Nummern im Bild, Elemente, Veras Tipps. Sie ist ein privates Artefakt auf claude.ai, kein Teil des Spiels. Die Adresse steht im Projektgedächtnis.

| Was | Woher | Wird es von selbst richtig? |
|---|---|---|
| Bilder, Maße, Elemente, Ziel, Tipps, Filme | `bauen.mjs` und `lesen.mjs` lesen das Spiel | ja, bei jedem Bauen |
| Idee, Lösungsweg, was es zu sehen gibt | `texte.mjs`, von Hand | nein, aber an einen Fingerabdruck der Karte gebunden |

`node tests/uebersicht.mjs` (ohne Browser, eine Sekunde, läuft auch auf GitHub bei jedem Pull Request) schlägt fehl, wenn eine Karte neu ist, sich geändert hat, ein Schritt ins Leere zeigt oder das Beiwerk in `view.js` anders ist. Nicht bemerkt werden geänderte Regeln bei gleicher Karte: Wer `RULES` erhöht, liest die Texte der betroffenen Level selbst nach.

## Nach einer Änderung an einem Level

1. Text in `texte.mjs` gegen die neue Karte lesen und anpassen. Den Weg aus der Lösung in `tests/play.mjs` nehmen, nicht raten.
2. `node werkzeug/uebersicht/stempel.mjs 12 h12` (oder `beiwerk`). Erst lesen, dann stempeln: Der Stempel behauptet, dass jemand gelesen hat.
3. `node tests/uebersicht.mjs`

## Nach dem Merge auf `main`

1. `node werkzeug/uebersicht/bauen.mjs <Ordner außerhalb des Repositorys>`. Alle Bilder brauchen ein bis zwei Minuten. Mit Namen dahinter (`… 12 h12`) entstehen nur diese neu, wenn der Ordner schon voll ist. Bei Änderungen an `view.js` oder `haze.js` alle.
2. Alle Dateien des Ordners als neue Version desselben Artefakts veröffentlichen.

Vergisst das jemand, holt eine tägliche geplante Aufgabe es nach: Sie vergleicht `commit` in `level.json` mit `main`.

## Später: Flüge

Die Seite hat je Level einen Platz dafür (`fluege`). Die Flüge tragen unter `map` denselben Fingerabdruck wie `karte` hier, also lassen sich Flüge auf alten Karten aussortieren. Abholen und nachfliegen: `werkzeug/server/SPIELVERLAEUFE.md`, Abschnitt 4. Nur zusammengefasste Zahlen kommen auf die Seite, nie einzelne Verläufe.
