# Herkunft der Klänge

Alle Dateien hier erzeugen die Skripte in `../werkzeug/`.

- `musik/`: eigene Kompositionen (`musik.py` für das Spiel, `menue.py` für Menü und Editor: das Thema der ersten Fassung, ruhiger; `titel.py` für den Startbildschirm, `triumph.py` für den Erfolg), gespielt mit der Klangbibliothek MuseScore General (MIT) über FluidSynth. Das tiefe Brummen und der Achtelpuls sind synthetisch.
- `stimme/`: Qwen3-TTS (Apache 2.0). Vera ist eine entworfene Stimme und ahmt niemanden nach. Vocoder und Funkgerät rechnet `stimme.py`, ebenso die Töne und das Schnarchen im Anruf bei einer Wache (synthetisch, das Knacken beim Abheben ist `sfx/taste`).
- `sfx/`: aus CC0-Aufnahmen gemischt (`geraeusche.py`); `schweben` und `schub` (die eigene Drohne) und `wache` (fliegende Wachen) sind gerechnet, `raupe` (Wachen auf Ketten) aus 353531, 386114 und dem SFX Kit.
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
