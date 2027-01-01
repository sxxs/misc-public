# Herkunft der Klänge

Die Skripte für den Ton liegen in `../werkzeug/`.

- `musik/`: eigene Kompositionen (`musik.py` für das Spiel, `menue.py` für Menü und Editor: das Thema der ersten Fassung, ruhiger; `titel.py` für den Startbildschirm, `triumph.py` für den Erfolg), gespielt mit der Klangbibliothek MuseScore General (MIT) über FluidSynth. Das tiefe Brummen und der Achtelpuls sind synthetisch.
- Für Titel, Menü und die drei Flugspuren mischt `werkzeug/kammer.py` zusätzlich Einzeltöne aus [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) bei. CC0 1.0, aufgenommen von Sam Gossner und Simon Dalzell, Schnitt Elan Hickler. Verwendet werden die Ordner `Strings/Cello Section/susvib`, `Strings/Cello Section/spic`, `Brass/F Horn/sus` und `Percussion/Timpani`. Die Bibliothek wird nur zum Rendern gebraucht.
  - Im Ordner `pocket-heist-2` mit NumPy, SciPy, mido, SoundFile, FluidSynth und FFmpeg ausführen. `VSCO=/pfad/zu/VSCO-2-CE MUSESCORE_SF=/pfad/zu/MuseScore_General_Full.sf3 python werkzeug/musik.py /pfad/zur/arbeit`
- Missionen 18 bis 20 (`m18*`, `m19*`, `m20*`): eigene Kompositionen (`spaet.py`), gespielt mit Aufnahmen aus VS Chamber Orchestra Community Edition (CC0 1.0, `saal.py`) und MuseScore General (MIT). Der Chor in Mission 18 (`chor.py`) besteht aus Einzeltönen der Sammlung [VocalSet](https://doi.org/10.5281/zenodo.1442513) von Julia Wilkins, Prem Seetharaman, Alison Wahl und Bryan Pardo, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), geschnitten, in der Tonhöhe verändert und gemischt
  - Für Menü und Titel denselben Aufruf jeweils mit `menue.py` und `titel.py` ausführen. Klavier, Celli und Horn nutzen die gleichen Einstellungen wie im Flug.
  - `grund`, `schlag` und `alarm` immer zusammen exportieren. 24 Takte bei 84 BPM, pro Spur 3 024 000 Samples bei 44,1 kHz plus 100 ms an jedem Ende. Beim Testen besonders auf die leisen Passagen nach dem Alarm und vor dem Schleifenanfang achten.
- `musik/alarm-klingel.mp3`, `alarm-sirene.mp3`, `alarm-beides.mp3`: drei Alarme zum Vergleichen, berechnet von `sirene.py`, der Schlag auf Stahl aus `werkzeug/foley/metal.flac`. Der frühere Alarm des Spiels (zwei tiefe Töne, `?alarm=doedd`) wird in `audio.js` berechnet.
- `musik/kapitel/`: eigene Kompositionen für die Missionen 4 bis 17 und für das Ende von 2 und 3 (`steigerung.py`; `kapitel.py` für „Zwiegespräch“, `kapitel_alle.py` für die fünf anderen und alle Schlüsse, Orchester `saal.py`, Zupfinstrumente `zupf.py`, Wirbel und Becken `wusch.py`). Orchester aus der oben genannten VS Chamber Orchestra Community Edition, das Cembalo aus der [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/7f9e4b50cf48d03092cbcb8091c77bc67cd81409) (CC0 1.0), Klavier und Schlagwerk teils aus MuseScore General (MIT).
  - Aufruf wie oben, zusätzlich mit `VCSL=/pfad/zu/VCSL`. 24 Takte bei 84 BPM, `ziel` 4 Takte, jeweils 100 ms mehr an jedem Ende. `weg`, `trieb` und `alle` laufen im Gleichschritt und werden immer zusammen exportiert.
- `stimme/`: Qwen3-TTS (Apache 2.0). Vera ist eine entworfene Stimme und ahmt niemanden nach. Vocoder und Funkgerät rechnet `stimme.py`, ebenso die Töne und das Schnarchen im Anruf bei einer Wache (synthetisch, das Knacken beim Abheben ist `sfx/taste`).
- `sfx/` ab 2.24.1. Die Arbeitskopien in `werkzeug/foley/` wurden mit OpenAI Sound für Einheit Eins erzeugt (Mono, 24 kHz, FLAC). [Aufnahmeprotokoll und Nutzungsbedingungen](../werkzeug/foley/README.md). Die Schnitte, Tonhöhen, Resonanzen, räumlichen Reflexionen und Schleifen stehen in `geraeusche.py`. Das Schwebefeld besteht aus berechneten Teiltönen und einer Luftschicht. Die Wachen pulsieren, auf Ketten kommt das Rasseln der Glieder hinzu. Das Spiel lädt nur die fertig gemischten MP3s.
- Die Vertonung (Auswahl, Schnitt und Mischung der Geräusche ab 2.24.1) stammt von OpenAI Astra 6.3 (Angabe des Autors), ebenso der Ton des Films `film/logbuch5.mp4` ab 2.30.2. Dessen Aufnahmen wurden mit OpenAI Sound erzeugt.
- Das Bedienfeld nutzt Relais, Tasten und Metall aus derselben Sammlung. Beim Aufwecken zieht ein Relais an. Öffnen und Schließen haben gegenläufige Resonanzen. Die Missionswahl greift den Glasklang des ersten Kerns auf.
- Neu rechnen mit `python werkzeug/geraeusche.py /pfad/zur/arbeit` (NumPy, SciPy, SoundFile, FFmpeg). Weitere Argumente wählen einzelne Effekte, etwa `tor schalter`. Die Schleifen brauchen für `audio.js` auf beiden Seiten genau 100 ms Überhang.
- `sieg` und `seufzer` bleiben aus der bisherigen Fassung erhalten. Der frühere Alarm ertönt als `warnung`, wenn bereits wachsame Wachen die Drohne erneut entdecken. Die früheren Effekte (`geraeusche_alt.py`, Ausgabe ausschließlich in den Unterordner sfx_alt im Arbeitsordner) und der alte Siegesklang verwenden CC0-Aufnahmen aus folgenden Bibliotheken.
  - SFX Kit von Wyzowl: <https://huggingface.co/datasets/wyzowl/sfx-kit>
  - Clips aus FSD50K, dort einzeln als CC0 gekennzeichnet, Originale unter `https://freesound.org/s/<Nummer>`:
    - 255650: Wine Glass Hit G#5 (spectral9)
    - 255651: Wine Glass Hit A5 (spectral9)
    - 255654: Wine Glass Hit C6 (spectral9)
    - 255658: Wine Glass Hit B4 (spectral9)
    - 255662: Wine Glass Hit Eb5 (spectral9)
    - 257908: elevator door open 2a (Yoyodaman234)
    - 271370: singing bowl strike sound (inoshirodesign)
    - 275443: Pneumatic door close 1.WAV (Sandermotions)
    - 340632: Factory_Crane_Bang.wav (mickyman5000)
    - 353531: Motor 04 (robertsvard)
    - 362431: basement Pravdi st. 24 160928_0260.wav (AlexanderChe)
    - 386114: Anvil - Lokomo 125 kg - Hammer on 3mm steel 1 time short v2 (ldezem)
    - 386117: Anvil - Lokomo A 100 kg - Forging hot steel 1 time short (ldezem)
    - 386252: Pneumatic drill - Desoutter - Start 1 (ldezem)
    - 396240: Welding_Electric Sparks.wav (weaveofkev)
    - 398820: fan 01.wav (Anthousai)
    - 406197: door metal big heavy close kinda slam thud echo offmic.wav (kyles)
    - 424390: scanner preview color.wav (GamerGuy150)
    - 434344: Buzzing old fridge (draftcraft)
    - 48980: Metal Door Slam_SoundSmith.wav (Lunardrive)

## Kurze Zwischenszenen

Das neue Konfetti stammt aus [streu.flac](../werkzeug/foley/README.md). Die übrigen sieben Effekte verwenden Material aus derselben Spielbibliothek und synthetische Resonanzen. Der Klang des Suchlichts verwendet die Glaskante des Kerns. Die Liste hat eine kurze Mechanik mit einem tieferen Anschlag bei null. Das Auge der Wache und die Optik des Periskops benutzen dieselbe Blende. Die Zwischenszenen geben alle Effekte über den Geräuschregler aus und blenden sie beim Verlassen gemeinsam aus. Die Stimme bleibt auf Veras eigenem Regler.

Die acht Dateien lassen sich im Spielordner separat erzeugen.

```sh
python werkzeug/geraeusche.py /tmp/einheit-klang streu suchlicht zaehler leer versiegen standby blende sinken
```

Der Test `node tests/zwischenklang.mjs http://localhost:8231/` erwartet einen lokalen Server mit dem Spiel unter dieser Adresse. Er prüft die Einsätze im Web-Audio-Mischer, den Abbruch, die Stummschaltung und die Wiedergabe mit dem Periskopvideo.

## Alarm und Fang zur Auswahl

`python3 werkzeug/wachruf.py` erzeugt mit NumPy, SciPy und ffmpeg die Paare `musik/alarm-{rost,stahl,licht}.mp3` und `sfx/erwischt-{rost,stahl,licht}.mp3` sowie `sfx/verlust.mp3`. Alle zehn verwendeten Aufnahmen stammen aus OpenAI Sound. [Prompts und Nutzungsbedingungen](../werkzeug/foley/README.md).

| Parameter | Warnruf | Abstand der Einsätze |
|---|---|---|
| `?alarm=rost` | Verschlissene Klingel aus `rufglocke.flac` mit schwingendem Gehäuse | 357 ms |
| `?alarm=stahl` | Druckluft aus `membran.flac` und Schütz aus `schuetz.flac` | 536 ms |
| `?alarm=licht` | Suchstrahl aus `scanner.flac` mit zwei absinkenden Frequenzen über dem tiefen D | 268 ms |

Die Angaben gelten für die zwei Einsätze innerhalb eines Rufs. Alle Schleifen dauern zwei Schläge bei 84 BPM. Der Ruf beginnt spätestens am nächsten 64stel eines Schlags (11,2 ms). Bei einer Flucht läuft er im Takt aus. Mit ausgeschalteter Musik kommt das erste Paar über den Geräuschregler. Ohne Parameter klingt `stahl` für Wachen auf Ketten und `rost` für alle anderen. Mit Parameter gilt die Auswahl für alle Wachen. Der frühere Standard ist `?alarm=doedd`.

Beim Fang schließen Stift, Schütz und Kolben aus `fangriegel.flac`, `schuetz.flac` und `anschlag.flac`. Der Metallanteil kommt aus `rufglocke.flac` oder `wecker.flac`. Bei einem Fang und bei einem Stromschlag (`kurz`) kommt der 3,60 Sekunden lange Einschlag hinzu. `verlust.flac` liefert die tiefe Bewegung, `druckwelle.flac` die Resonanz des Rumpfs und `reaktor.flac` das raue Nachklingen. Die Funktion `loss()` ergänzt die hörbaren Obertöne für kleine Lautsprecher und zwei unterschiedliche Raumantworten. Der Bass bleibt mittig. Er folgt dem Geräuschregler und blendet beim Neustart aus. Mit `?alarm=licht&boom=0` bleibt der Riegel allein. Der Schalter funktioniert auch bei Rost und Stahl.
