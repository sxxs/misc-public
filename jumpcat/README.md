# Die Laufkatze: Weihnachts-Edition

Ein Jump & Run im Strickpulli-Look. Die Katze hat den Weihnachtsbaum umgeworfen, jetzt ist sie draußen und läuft durch 24 Türchen bis zur Bescherung.

**Spielen:** https://sxxs.github.io/misc-public/jumpcat/ (zieht um nach https://dielaufkatze.de/)

## Was ist das

Die Katze läuft von selbst. Es gibt nur eine Aktion: springen. Jedes Türchen ist eine neu gewürfelte Strecke mit Wetter und Aufgabe (Sternenbogen, Runterschubsen, Dachlawine, Vogeljagd und weitere). Sie startet mit drei Leben; die Stubenkatze kann bis zu neun sammeln, die Straßenkatze höchstens drei behalten. Sterne sammeln; nach Türchen 24 geht es endlos weiter.

## Zwei Spielweisen

Umschalten im Zahnrad auf dem Titelbild; die Wahl wird gemerkt.

- **Stubenkatze** (gemütlich): die Voreinstellung.
- **Straßenkatze** (schwer): deutlich anspruchsvoller. Im Spiel an der Pfote am Herz zu erkennen.

Bestwerte und erreichte Kapitel zählen getrennt. Was die Straßenkatze erreicht, ist auch für die Stubenkatze offen, umgekehrt nicht. Trophäen, Christbaumschmuck und Entdeckungen gelten für beide.

## Nach dem Kalender

- **Heute:** jeden Tag eine neue Strecke, für alle dieselbe. Bestwert je Datum und Spielweise (60 Tage gespeichert), gezählt werden gelaufene Tage, es gibt keine Serie, die reißen kann. „Teilen“ verschickt einen Link mit Datum, Spielweise, Türchen und Sternen; wer ihn öffnet, läuft dieselbe Strecke.
- **Pullis:** 25 Wünsche, drei sind jeweils offen. Jeder erfüllte strickt ein Kleidungsstück, antippen zum Anziehen.
- **Weiter:** ein unterbrochener Lauf geht am Anfang des letzten Türchens weiter.
- **Kapitel:** Starttürchen 1, 6, 11, 16, 21; wer die Bescherung erreicht hat, kann direkt ab Türchen 25 endlos laufen.
- **Gabelungen** (endloser Teil und „Heute“): zwei Türen mit Preis und Gewinn; die gewählte Regel gilt für den Rest des Laufs.

## Steuerung

| Eingabe | Wirkung |
|---|---|
| Tippen, Klick, Leertaste, Pfeil hoch, W, Enter | springen |
| länger halten | höher springen |
| in der Luft noch einmal | Doppelsprung |
| Esc oder P | Pause |
| M | Musik an oder aus |

## Kapitel

| Türchen | Kapitel | Boss |
|---|---|---|
| 1–5 | Vorgarten | Detlef, der Schneemann |
| 6–10 | Weihnachtsmarkt | Die Weihnachtsgans |
| 11–15 | Winterwald | Der Nussknacker |
| 16–19 | Über den Dächern | |
| 20–24 | Wohnzimmer | Saugi (20), Der Baum (24) |
| ab 25 | Zwischen den Jahren | jedes sechste Türchen |

Jedes erreichte Kapitel ist ein Startpunkt auf dem Titelbild. Jeder Boss braucht drei Treffer; wer ohne Lebensverlust gewinnt, bekommt die goldene Trophäe.

## Wetter

Klar, Schnee, Nebel, Niesel bei 8 Grad, Grau, Blitzeis, Sturm, klarer Frost, Tauwetter, Polarlicht.

## Musik

Alles wird im Browser erzeugt (Web Audio), ohne Tondateien. Zwei eigene Themen tragen das Spiel: das der Katze (kurz, gezupft, mit Satz nach oben) und das des Baums (ruhig, Streicher). Sie fragen und antworten, fallen sich ins Wort und spielen erst dann zusammen; jedes Kapitel und jeder Boss hat eine eigene Fassung. Gemeinfreie Weihnachts- und Winterlieder klingen als Bruchstücke durch. Gesammelte Sterne holen das Katzenthema nach vorn, ab Kombo 5 mischt sich der Baum ein, beim letzten Leben wird es dünner und die Katze schnurrt.

Noten und Formen stehen in `js/audio/themes.js`, das Format ist am Anfang von `js/audio/arrange.js` erklärt.

## Technik

- Vanilla-ES-Module ohne Build-Schritt, keine Anfragen an fremde Server
- `js/sim` deterministische Simulation und Generator, `js/art` Strickbild (WebGL), `js/audio` Klang, `js/shell` Eingabe, HUD, Bildschirme, Spielstand, `js/shared` Konstanten, Balance, Texte, Lieder
- Spielstand in `localStorage` unter `jumpcat:v2`
- Installierbar und offline spielbar (`sw.js`)
- Nach neuen oder umbenannten Dateien in `js/` oder einem Versionswechsel: `node tools/stamp.mjs` (schreibt Import-Map und Cache-Liste)

## Debug-Parameter

`?debug` (Anzeige, ohne Service Worker), `seed`, `door`, `weather`, `challenge`, `boss`, `lives`, `mode=strasse`, `date=2026-07-01`, `hour=3`, `bot=0.05` (Zeitfehler in s), `mute`, `low`.

Mit `seed`, `door`, `weather`, `challenge`, `boss` oder `bot` startet das Spiel direkt und speichert nichts. In der Konsole steht `window.spiel` bereit (`goto(door)`, `setWeather(id)`, `step(n)`, `kill()`, `bot(sigma)`).

## Tests

```
node --test jumpcat/test/
node jumpcat/test/curve.mjs
node jumpcat/tools/stamp.mjs --check
```

`gallery.html` zeigt die Grafik einzeln, `audiotest.html` die Klänge.

## Version

2.0.0
