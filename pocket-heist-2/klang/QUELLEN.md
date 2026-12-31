# Herkunft der Klänge

Die Skripte für den Ton liegen in `../werkzeug/`.

- `musik/`: eigene Kompositionen (`musik.py` für das Spiel, `menue.py` für Menü und Editor: das Thema der ersten Fassung, ruhiger; `titel.py` für den Startbildschirm, `triumph.py` für den Erfolg), gespielt mit der Klangbibliothek MuseScore General (MIT) über FluidSynth. Das tiefe Brummen und der Achtelpuls sind synthetisch.
- Für Titel, Menü, die Flugmusik und die Missionen 18 bis 20 mischt `werkzeug/kammer.py` zusätzlich Einzeltöne aus [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) bei. CC0 1.0, aufgenommen von Sam Gossner und Simon Dalzell, Schnitt Elan Hickler. Verwendet werden die Ordner `Strings/Cello Section/susvib`, `Strings/Cello Section/spic`, `Brass/F Horn/sus` und `Percussion/Timpani`. Die Bibliothek wird nur zum Rendern gebraucht.
  - Im Ordner `pocket-heist-2` mit NumPy, SciPy, mido, SoundFile, FluidSynth und FFmpeg ausführen. `VSCO=/pfad/zu/VSCO-2-CE MUSESCORE_SF=/pfad/zu/MuseScore_General_Full.sf3 python werkzeug/musik.py /pfad/zur/arbeit`
  - Für Menü und Titel denselben Aufruf jeweils mit `menue.py` und `titel.py` ausführen. Klavier, Celli und Horn nutzen die gleichen Einstellungen wie im Flug.
  - `musik.py` exportiert `grund` und `schlag` und ruft für den Alarm `gefahr.py` auf. Den synthetischen Doppelschlag kann man auch einzeln mit `python werkzeug/gefahr.py /pfad/zur/arbeit` erzeugen. Das Warnsignal unter `sfx/` spielt unabhängig davon.
  - Für die Missionen 18 bis 20 mit denselben Umgebungsvariablen `python werkzeug/rettung.py /pfad/zur/arbeit` ausführen. Optional einen oder mehrere Namen anhängen. `glas` reagiert auf beschlagene Scheiben, `spur` auf die Wachen, die dem Kern folgen, und `heimweg` auf die Übergabe und den Abstieg. Die zweite Stimme (Dateiname mit `2`) läuft jeweils synchron mit und wird im Spiel ein- und ausgeblendet.
  - Alle diese Flugspuren haben 24 Takte bei 84 BPM, pro Spur 3 024 000 Samples bei 44,1 kHz plus 100 ms an jedem Ende. Beim Testen besonders auf die leisen Passagen nach dem Alarm und vor dem Schleifenanfang achten.
- `stimme/`: Qwen3-TTS (Apache 2.0). Vera ist eine entworfene Stimme und ahmt niemanden nach. Vocoder und Funkgerät rechnet `stimme.py`, ebenso die Töne und das Schnarchen im Anruf bei einer Wache (synthetisch, das Knacken beim Abheben ist `sfx/taste`).
- `sfx/` ab 2.24.1. Die Arbeitskopien in `werkzeug/foley/` wurden mit OpenAI Sound für Einheit Eins erzeugt (Mono, 24 kHz, FLAC). [Aufnahmeprotokoll und Nutzungsbedingungen](../werkzeug/foley/README.md). Die Schnitte, Tonhöhen, Resonanzen, räumlichen Reflexionen und Schleifen stehen in `geraeusche.py`. Das Schwebefeld besteht aus berechneten Teiltönen und einer Luftschicht. Die Wachen pulsieren, auf Ketten kommt das Rasseln der Glieder hinzu. Das Spiel lädt nur die fertig gemischten MP3s.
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
