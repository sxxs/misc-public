# Einheit Eins

Called "Pocket Heist 2" until 2.11. The folder, the address, the storage keys and the codes (`PH2-`) keep the old name: links and saves depend on it. The first screen says "Dominik Herrmann präsentiert / Einheit Eins / Nur noch drei Kerne". `datenschutz.html` describes the hosting at GitHub Pages: change it when the game gets its own domain. New things kept in `localStorage` have to be named there.

Isometric stealth game for two, taking turns: one builds a level, the other solves it and sends the replay back (version: `V` in `app.js`). Vanilla ES modules, no build step, no request to another host except the flights of the beta. Read `pocket-heist-2/README.md` first.

**Read before you change something there.** Claude Code loads these files by itself with the files they belong to, whoever works differently reads them by hand. They lie in `.claude/rules/` at the root of the repository:

| File | About | Belongs to |
| --- | --- | --- |
| `einheit-eins-level.md` | Levels, missions, rules of the simulation, trial levels, bonus | `engine.js`, `proben.js`, `zugabe.js`, `editor.js`, `tests/play.mjs`, `tests/solve.mjs` |
| `einheit-eins-raeume.md` | Rooms: way home, what stands and moves in them, decoration | `view.js`, `engine.js`, `werkzeug/spuren.py` |
| `einheit-eins-bild.md` | Picture: drones, guards, light, fog, effects | `view.js`, `haze.js`, `licht.js`, `schacht.js`, `dunkel.js`, `takt.js`, `bewegung.js`, `art/**`, `werkzeug/*.py` |
| `einheit-eins-vera.md` | Vera: how she speaks, briefings, hints, telephone, story | `app.js`, `briefing.js`, `briefings.js`, `telefon.js`, `interlude.js`, `werkzeug/stimme.py`, `klang/stimme/**` |
| `einheit-eins-ton.md` | Music, effects, alarm, loudness | `audio.js`, `partitur.js`, `stimmung.js`, `klang/**`, `werkzeug/*.py`, `werkzeug/foley/**` |
| `einheit-eins-bedienung.md` | Controls, screens, messages, celebrating | `app.js`, `input.js`, `tasten.js`, `help.js`, `style.css`, `index.html` |
| `einheit-eins-laden.md` | Loading, films, saving, flights, robustness, move to the own domain | `app.js`, `laden.js`, `pakete.js`, `film.js`, `film/**`, `interlude.js`, `save.js`, `stand.js`, `karte.js`, `share.js`, `flug.js`, `datenschutz.html` |

**Rules to keep, always:**
- One finger plays or uses the tool, two fingers always move the camera, also in the editor. A second finger takes back what the first one began (`input.js`)
- Beta: `flug.js` sends the flights of missions and trial levels to the author's own server (asked for), the only request to another host. No identifier on the device, no name, no time of day; a new field also has to be named in `datenschutz.html` and allowed in `werkzeug/server/flug.py`. The first screen announces it, the settings switch it off. `WHERE` empty: nothing is sent and nothing is announced. Setting up and reading: `werkzeug/server/SPIELVERLAEUFE.md`, `auswerten.mjs`; test `tests/flug.mjs`
- The simulation in `engine.js` is deterministic and replays depend on it: a change of rules raises `RULES` and keeps the old behaviour for older numbers
- Nothing of the plot planned for later missions goes into this public repository before it is played
- The level overview (`werkzeug/uebersicht/`, asked for: nobody could keep in mind any more what happens in which level) is an internal page, never published from this repository. Whoever adds or changes a level, or decoration in `wayside`/`props`, reads and corrects its words in `texte.mjs` and stamps them in the same pull request (`tests/uebersicht.mjs` fails otherwise, also on GitHub), and after the merge builds the page and publishes it again: `werkzeug/uebersicht/LIESMICH.md`. It is also the quickest way to look up how a level is solved

**Hangs together across topics** (the whole rule is in the file named):
- Whoever changes a mission changes the trial level with the same map, and the harder version, which is that map with something on top (`level`)
- Every mission except 19 is solvable without the cloak (`level`). Harder means more to think about, never less time (`level`)
- Help that can be seen, and hints, never come unasked (`vera`)
- Vera denies the second drone until her slip in 20, in hints, messages and the objective too (`vera`, `bild`, `bedienung`)
- Yellow, red, blue, green and violet mean something and are no decoration, nor is anything shown that belongs to a later mission (`raeume`)
- Nothing large is fetched past `laden.js`; a file replaced under its old name needs another `?v=`, a film its small version too (`laden`)
- The save only grows: append to `kept`, never reorder (`laden`). What is kept or sent anew is named in `datenschutz.html`
- Changed words of Vera have to be rendered again (`vera`), new text that she says must be true at every moment of the mission

**What Einheit Eins will not become:**
- No daily rewards, streaks or currencies
- No unasked help that visibly makes the game easier. Gestures that show the controls are fine (the hands in missions 1 and 3)
- Harder means more to think about, not less time. Single tasks may run on time (the levers in mission 17)
- No ready-made engine: replays depend on the own simulation

**Where a new rule goes:** into the file of its topic, in one bullet; here only what would be broken from another topic. This file stays under 80 lines.

**Testing:** `node pocket-heist-2/tests/play.mjs`, `node pocket-heist-2/tests/form.mjs` (versions, module lists, crafted codes, every single edit of every level), `node pocket-heist-2/tests/halten.mjs <address>` (keys, missing files, no storage, buttons and number pad on small screens), `node pocket-heist-2/tests/uebersicht.mjs` (words of the level overview), `node pocket-heist-2/tests/telefon.mjs` (what each key says and when), `node pocket-heist-2/tests/takt.mjs` (effects on slow devices), `node pocket-heist-2/tests/laden.mjs` (loading over bad lines, brings its own server, parts by name), `node pocket-heist-2/tests/tasten.mjs` (keyboard), `node pocket-heist-2/tests/stimmung.mjs` (what the music of 18 to 20 follows), `node pocket-heist-2/tests/story.mjs` (films, save code, voice files) and `node pocket-heist-2/tests/touch.mjs <address>` (browser, touch events), `node pocket-heist-2/tests/musik.mjs <address>` (music of the missions), `node pocket-heist-2/tests/radio.mjs <address>` (her window in eleven sizes) and `node pocket-heist-2/tests/film.mjs <address>` (the film). **Versioning:** `V` in `app.js`, every `?v=` in `index.html`, here, on the landing page and in the root `README.md` (`tests/form.mjs` checks it). Tests without a browser run on GitHub
