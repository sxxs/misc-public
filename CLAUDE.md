# Claude Code Instructions

## Repository Structure

This is a mono-repo with multiple independent web projects:

```
misc-public/
├── index.html                 # Landing page with project links
├── .nojekyll                  # Disables Jekyll (see Deployment section)
├── ausreden/                  # only forwards to tippdichraus.de (own repository: sxxs/tipp-dich-raus)
├── langfinger/                # "Graf Langfinger": bat with a grabbing shadow, prototype (v0.7.0)
├── pocket-heist/              # Stealth strategy game (v2.4.x)
├── pocket-heist-2/            # "Einheit Eins" (until 2.11 "Pocket Heist 2"): isometric stealth game with level editor and replays (v2.61.0)
├── multiplication-troll-game/ # Math learning game (v1.2.x)
├── jumpcat/                   # "Die Laufkatze": knitted cat jump & run, Christmas edition (v2.5.2)
├── neon-mind/                 # 2-player reaction game (v1.0.0)
├── hashcards-pwa/             # Spaced repetition flashcards (v1.0.0)
├── was-gibts/                 # Family meal decider PWA (v1.10.1)
├── trollchen/                 # Troll platformer, version 1 (uses the voice clips in trollchen2/speech)
├── trollchen2/                # Troll platformer with solver and editor (v3.9.3)
├── beach/                     # Sandcastle & tide simulation game (v1.0.2)
├── wiai25-enhance/            # Static demo
├── uni-bamberg-wrapper/       # University website wrapper with CORS proxy
├── uni-bamberg-mockup/        # Mockup and crawler for uni-bamberg
└── README.md
```

## Deployment

All projects are deployed via GitHub Pages from the `main` branch:
- https://sxxs.github.io/misc-public/ (landing page)
- https://sxxs.github.io/misc-public/ausreden/ only forwards to https://tippdichraus.de/ (own server, own repository)
- https://sxxs.github.io/misc-public/langfinger/
- https://sxxs.github.io/misc-public/pocket-heist/
- https://sxxs.github.io/misc-public/pocket-heist-2/
- https://sxxs.github.io/misc-public/multiplication-troll-game/
- https://dielaufkatze.de/ (https://sxxs.github.io/misc-public/jumpcat/ only forwards to it)
- https://sxxs.github.io/misc-public/neon-mind/
- https://sxxs.github.io/misc-public/hashcards-pwa/
- https://sxxs.github.io/misc-public/was-gibts/
- https://hierkeinpony.de/
- https://sxxs.github.io/misc-public/beach/
- https://sxxs.github.io/misc-public/wiai25-enhance/

### GitHub Pages Configuration

**`.nojekyll`** - Disables Jekyll processing. Required because:
- `uni-bamberg-mockup/mockup/crawler` is a symlink to `../crawler`
- Jekyll fails on symlinks during build
- Without Jekyll, GitHub Pages serves static files directly

**`index.html`** - Root landing page. Required because:
- With `.nojekyll`, README.md is not auto-converted to index.html
- Provides clickable links to all projects

## Project Details

### Tipp dich raus! (folder `ausreden`)

Moved to its own repository, https://github.com/sxxs/tipp-dich-raus, in December 2026; the game lives at https://tippdichraus.de/ and its server fetches from there. Only four forwarding pages remain here. `ausreden/js/umzug.js` hands the saves of the old address over behind `#`: these files have to stay, and the game itself is not changed here.

### Graf Langfinger (folder `langfinger`)

Stealth game for one finger, a prototype (v0.7.0). Vanilla ES modules, no build step, no library, no request to another host. Up to 0.6 the bat switched lamps on and the count reached through whole rooms; players found the ceiling too safe, the edges of the light sticky and the clothes unclear. Since 0.7 all nights follow the rule of the trial night "Ochs am Berg" (red light, green light).

**Principle:** a small bat comes back to its castle after a hundred years; the caretaker's ghost has everything she owned. Bats have no hands, her shadow has: the Count. The only light is the ghost's lantern, it floats behind his back. In its circle the Count exists and steals. While the ghost whistles he looks ahead; when the whistle stops he may turn round, and then the Count has to be gone. Caught three times: the night starts again.

**Rules to keep:**
- A ghost can only take hold of shadows, never of the bat. Caught: he takes back the last thing, never an opened lock
- Being safe costs: in the dark nothing can be stolen and the light walks on. While there is nothing to steal in his light he hurries (`hurry`), nobody should wait
- The finger is measured from the middle of the light, a finger at rest keeps pace. Every edge of the light lets go after the same short pull, down too
- The warning is told by the whistle, the notes, the "?" and the golden rim that runs out; the whistle stops at once and comes back at once. When he only sneezes it is to be seen and heard from `TELL` on ("Ha…"): who reads it may stay
- After every theft he turns round
- Every night brings one new thing, said on the card before it: whistle (hat), low things and sneezing (bow tie), looking twice (monocle), a thing of the house that only his light reaches (watch), key and lock (moon), the key on his belt and the lid (star). `once` in `nights.js` makes sure everybody meets it. Then the whole castle, endless, each round with less warning
- What she wins back is worn by the Count and does nothing else. The bat wears nothing (she is small and looked overloaded), nothing has to be chosen
- A night that was lost gets a little easier each time (`mercy`), the castle does not. A star on the hanger for a night without being caught
- What waits outside the picture is announced at its edge
- The lamps of the house never burn and have no switch: a red knob made players tap it
- No text during play except "Ha…"; the hand (`strokes` in `view.js`) shows into the light, to the thing, and out when he falls silent
- `sim.js` is deterministic (60 Hz, seeded) and knows nothing of drawing or sound
- Look: flat inks, the circle of light is the brightest shape, the Count the only large black one
- Sound: 132 BPM, the Count is the bass. Calm he whistles to finger snaps, brushes and a clean guitar; startled the distorted guitar takes over. The metal guitar never plays while he is calm (asked for by the user)

**Files:** `nights.js` the nights as data (way, back, house, warning; format at the top) and the things as paths, `house.js` rooms and furniture, `sim.js` rules (`RULE`), `view.js` picture, finger, hint, picture on the cards, `figures.js`, `geist.js` ghost, lantern, clothes of the shadow, portrait, `icons.js` small SVG drawings, `audio.js`, `main.js` cards, saving (`localStorage` key `langfinger:v3`), sharing (`#n=rounds`). `?nacht=1` to `6`, `?schloss=3` start there, `?low` cheap rendering, `audiotest.html` all sounds

**Testing:** `node langfinger/test/sim.mjs` (quick, ordinary and slow scripted players in every night and round, nobody wins by hiding or by staying, every edge lets go, everything in reach; a few seconds) and `node langfinger/test/play.mjs [folder for pictures]` (browser with real touch events; about ten minutes, `ONLY=name` runs a part, several parts can run side by side). The difficulty is tuned on scripted players, not on children

**Versioning:** `VERSION` in `main.js`, every `?v=` in `index.html` (also in the import map, which lists all modules), the landing page, `README.md` and here; `test/sim.mjs` checks the first two

### Pocket Heist

Asymmetric 2-player stealth strategy game.

**Architecture:**
- `game.js` - Main game logic (~2300 lines)
- `style.css` - All styles with mobile-first approach
- `sw.js` - Service Worker for PWA
- `PLAN-*.md` - Implementation plans for features

**Key Systems:**
- **Rendering**: Canvas-based with dynamic `TILE_SIZE` calculation
- **Audio**: Tone.js for generative music (ambient/tense modes) and SFX
- **Pathfinding**: A* algorithm for player and guard movement
- **Vision Cones**: Raycasting with wall clipping (40 rays per cone)
- **Serialization**: LZString compression for level/replay codes

**Game Modes:**
- `architect` - Build levels with guards, cameras, traps
- `infiltrator` - Play through levels, reach the vault
- `replay` - Watch recorded playthroughs

**Touch Handling:**
- Tap to place/move
- Drag to paint walls (architect mode)
- No panning (auto-scale to fit screen)

### Einheit Eins (folder `pocket-heist-2`)

Called "Pocket Heist 2" until 2.11. The folder, the address, the storage keys and the codes (`PH2-`) keep the old name: links and saves depend on it. The first screen says "Dominik Herrmann präsentiert / Einheit Eins / Nur noch drei Kerne". `datenschutz.html` describes the hosting at GitHub Pages: change it when the game gets its own domain. New things kept in `localStorage` have to be named there.

Isometric stealth game for two, taking turns: one builds a level, the other solves it and sends the replay back (v2.61.0). Vanilla ES modules, no build step, no request to another host except the flights of the beta. Read `pocket-heist-2/README.md` first.

**Rules to keep:**
- One finger plays or uses the tool, two fingers always move the camera, also in the editor. A second finger takes back what the first one began (`input.js`)
- Loading (asked for since 2.52): "bad reception" is 1.6 Mbit/s with 150 ms (`NETS` in `werkzeug/netz.mjs`, what Lighthouse takes for phones). There the first screen stands within five seconds, something is seen within one, and whoever waits is told so after 300 ms. Everything large goes through the one queue in `laden.js`, with a rank (list at its top): a new sound, picture or film never gets its own `fetch`. What the first screen does not need may not hold it up: `index.html` shows the name of the game before any script, the style sheet does not block
- A level is neither shown nor flown before all is there that it cannot be without, above all its guards (`needs` in `view.js`, `absent` in `app.js`). A new model belongs into `needs` (or comes late and is drawn only when `loaded`) and, if it is always needed with others, into a pack (`pakete.js`, `node werkzeug/pakete.mjs`, then raise `?v=` in `crate` in `view.js`; packs exist because a round trip each for 160 small files takes longer than their bytes). Sounds and music never hold anything up: the piece of a mission begins with its first track, the rest joins in step (`fill` in `partitur.js`)
- Every film exists twice, `film/klein/` is 960 wide for bad lines: after replacing a film run `sh werkzeug/filmklein.sh <name>` too. How good the line is is measured (`speed`), Safari does not tell. A film is fetched as a whole by `Reel` while one reads the first screen or flies home (`soon` in `app.js`, on a bad line from the first core on), because Safari on phones ignores `preload`. If it is not there yet it plays while it comes and everything else waits (`calm`); on a line too thin for that it is fetched first, with a percentage, and can be skipped. Nothing for ten seconds: it is over and comes again next time. With `saveData` nothing is fetched in advance
- `?netz` shows speed and queue on a real device. `node pocket-heist-2/werkzeug/netz.mjs schwach 8200` serves the game over a bad line to any phone in the same network
- The camera rides along by default; moved by hand it stays there until the next order. The editor starts with the hand tool, so nothing is painted by accident
- Beta: `flug.js` sends the flights of missions and trial levels to the author's own server (asked for), the only request to another host. No identifier on the device, no name, no time of day; a new field also has to be named in `datenschutz.html` and allowed in `werkzeug/server/flug.py`. The first screen announces it, the settings switch it off. `WHERE` empty: nothing is sent and nothing is announced. Setting up and reading: `werkzeug/server/SPIELVERLAEUFE.md`, `auswerten.mjs`; test `tests/flug.mjs`
- The simulation in `engine.js` is deterministic and replays depend on it: a change of rules raises `RULES` and keeps the old behaviour for older numbers
- The rendered models look clean, the backdrop is hazy: `age` in `view.js` and `haze.js` bring them together. Dirt must not hide the details of the models
- The place is a station in space. Music: slow and wide like The Expanse, two themes that answer each other (piano climbs in fifths, cello comes down), recorded instruments; the first score was rejected as too much James Bond, its theme lives on in the menu (`menue.py`: slow, no swing, no walking bass). The air of the station must never sound even: `breathe` and `creak` in `audio.js`
- Vera is a machine that gives orders, no friendly drone: her own dark head with one amber optic, seen through a bad camera, heard through a radio, short exact statements without courtesies. Her window is a small metal monitor without a heading (she says her name herself), but as soon as something happens in her picture it grows to at least 180 px, on every phone too: these small scenes are the fun of it
- Lights in the floor are worn LED strips (`led` in `view.js`), never even vector lines. What does not shine cannot be switched: a dark corner (`H`) is painted, not lit
- Guards notice within a third of a second, near ones faster; the cloak has one charge and only a data core refills it (asked for: the game was too easy). Every mission except 19 must be solvable without the cloak, checked by `tests/play.mjs`
- The player's drone turns to where it flies (`hero0` to `hero15`, `werkzeug/drohne.py`). Optional poses from the same models (`werkzeug/posen.py`) add intermediate headings, pitch, blinks and ear movements. Keep these in the display layer (`bewegung.js` and `view.js`).
- Spotted she starts so that it reads on a phone (asked for): `startle` in `bewegung.js` leaps and trembles, big eyes and spread ears from all sixteen sides (`SCARE` in `posen.py`), and when she is caught she turns her face to the screen. Picture only; with reduced motion no leap and no trembling. A sheet with another order of pictures needs another `?v=` (`drawnAgain` in `view.js`)
- A closed gate is a closed shutter across the passage with one lamp per switch; the switches still missing are pointed out
- Effects are cut from recordings generated with OpenAI Sound (`werkzeug/foley/`, allowed by the author as long as the licence fits) and from CC0 ones. All sounds are rendered by `werkzeug/`, sources and terms in `klang/QUELLEN.md`
- Vera's briefings: three per mission in `briefings.js`, numbers in them are checked against the level. After changing a text run `werkzeug/stimme.py`
- The briefings tell a small story beside the missions, like the mission videos of old strategy games (asked for): `mood` of a briefing changes her voice, her pose and the sound of her room (matter-of-fact, bored, a fly, a visitor behind the camera, an attack, more feeling than she admits), `do` of a line what happens in her picture. What the player has to know is still said in every version. The camera goes close to what she talks about. `?vera=1b` shows one version
- The long explanation is a telephone menu (`dial` in `briefing.js`, `t0` to `t9` in `briefings.js`): the useful sentence comes first in every topic, then the joke that begins at the very beginning. `t3g`, `t4k` and `t5r` replace `t3` to `t5` in levels with yellow gates, without a cloak or with cores in a back. It never blocks: hanging up starts the mission at any moment, any key interrupts
- Key 0 of the telephone is a small story of its own in seven calls (`telefon.js`, `t6` to `t6g`, asked for): at first she hangs up at once, in the sixth she stays on the line. Always in order, nobody misses one, the next only comes once enough missions are won. Nothing of it may be needed to understand the plot. Gold marks keys with something unheard, and a small dot the telephone in her menu. Her button never blinks for it: blinking means a hint. No rewards, no list of calls, no hints on keys 1 to 5. Whoever knows the keys hears the short menu (`t0k`), # plays the long one
- A success is an event (`cheer` in `app.js`, `daylight`, `triumph` and `waves` in `view.js`, fanfare `triumph.py`): light breaks through the green gate and pulls the drone out. Never upwards, that would look as if she had been picked up. VOLLER ERFOLG for the huge cheering, BRAVO for all others; largest after the first mission and in hard levels, any tap shortens it but the word always stays for a good second (children tap all the time, it used to be skipped), then Vera has a dry comment (`s0` to `s3`). Her comments hint at the plot, they do not explain it
- Missions open one after the other (`reached` in `app.js`), nobody loses what was open before
- Films are listed in `films` (`film.js`): title, subtitles, `after` = index of the mission they follow. They run once, before the next mission, or later for whoever is already further; afterwards they are in the list of missions. `film/dach.mp4` (small scene after mission 3, 1600 wide) and `film/diebe.mp4` (after mission 6, 1600 wide) and `film/logbuch1.mp4` (after mission 8, 1600 wide) and `film/logbuch2.mp4` (after mission 10, 1600 wide) and `film/lampen.mp4` (after mission 11, 1600 wide) and `film/logbuch3.mp4` (after mission 12, 1600 wide) and `film/dach2.mp4` (after mission 13, 1600 wide), `film/logbuch4.mp4` (after 14), `film/aufzug.mp4` (after 15, two films joined), `film/logbuch5.mp4` (after 17, no words), `film/fenster.mp4` (after 18), `film/ruhe.mp4` (after 20) and the credits `film/abspann.mp4`, all rendered on the user's Mac, their sources are not in this repository; raise `?v=` when a film is replaced. A new film also needs its name in `early` in `save.js`, and an entry in both browser tests
- The intro film (`film/vorspann.mp4`, 1600 wide, scenes `werkzeug/vorspann.py`, haze, dust, dirt and grain of the backdrop `werkzeug/patina.py`, first sound `werkzeug/filmton.py`, since 2.30.1 a mix by Codex with the same six takes of her voice, its separate tracks are in the private film repository, player and subtitles `film.js`) runs once before mission 1 and may never hold up the game. It has to be understood without sound. It must not explain why six hatches are empty
- The logbooks of Vera (`r1` to `r4`) begin with a black card, "Vor ein paar Tagen" (`card` in `films`, asked for): without it readers took them for the present
- The cloak is out of order from mission 7 on. In mission 13 Vera says it is repaired but mislaid (`12a`, decided by the user); from there on the button says "Verlegt" up to 19, where it lies on the floor. In 20 it says "Defekt" again: it was found, and "Leer" would promise that the warmth of the big core fills it
- The cheering after mission 1 is far too much on purpose, Vera comments on it (`s0` to `s2`): she praises loudest when she does not want questions. Not every mission may be celebrated that way
- The cloak comes back once, in 19 and trial level 16 (rules 17, field `C`, asked for: of very limited use). It lies on the floor as a flickering ring, nobody is told beforehand. In the cold rime settles on whoever wears it and the guards see the outline; within `WARM` fields of the big core she stays unseen, and only there it fills again, so nobody gets stuck. Whoever carries the core is never hidden: it is always the other drone that flies cloaked. Two guards look into the corridor to the left switch, and wherever the core is held one of them still does: without the cloak nobody passes, from no place of the core (`tests/play.mjs`). Number 19 is therefore the one mission that needs the cloak. Her word about the rime (`f18b`) interrupts the one about the find, the rime is gone after two seconds
- In 14 the wind does not carry anybody past guards: calculated, with the speed of the draught the limit for being seen leaves no width of a gap that works for everybody
- While Vera speaks everything else steps back (`room` in `audio.js`), a fanfare most of all; she must stay clearly louder
- A lure must be out of sight of the guard it calls, and useful: checked by `tests/play.mjs`
- A mission has one idea that can be said in a sentence (4: free order, the lure opens the court from the side; 5: fly behind the wave of current, never against it; 6: closed gates blind the guards too, so press the last switch last) and is measured before it is drawn: straight to a guarded core fails at every moment, or it is no puzzle. Try every way in and start times in steps of 3 or 29 (patrols repeat after 120+42n ticks, wires after 210, standing scanners after 333.3 = 9 x 37), otherwise the rhythm of the guards deceives
- The key core (`k`, grey ring) opens yellow gates (`G`) while it stands in a socket (`F`). It is no loot and may stay behind. Only a tap on the socket (`use`) moves it, flying past changes nothing. A gate hangs on the nearest socket, `cables` in `engine.js`, the cable on the floor shows it. Only the first pick-up of a core fills the cloak
- `cloak:false` in a level: the cloak is out of order there (mission 8, it would get past the open gate). 7: one key, two gates, and an open gate is the window of the guards behind it: what lies on one side is reached while the other gate is open. No cloak there either, one charge would lead in and the core inside would fill it for the way out. 8: close the gate behind you, with the gate open nobody gets home at any moment (`tests/play.mjs`)
- Harder means more to think about, not less time (asked for by the user): a new mission is a puzzle with one thought, and every window in it is measured at three seconds or more. One place in mission 11 needs exact timing (the core in the lower room), that is the limit and stays the exception
- Two drones from the start (`Z` in a level, missions 12 and 13): `swap` works from the first tick, the lure can be used again and again (`t2z` explains it on the telephone) and falls silent as soon as a key is plugged in, so that nobody is punished for being quick. A level without `Z` may not change by a single tick
- `links:[[gateX,gateY,socketX,socketY],...]` in a level lays the cables by hand (from a blue gate to a switch: that switch opens only this gate), otherwise a gate hangs on the nearest socket. The editor keeps them when something is moved. Two gates that hang on different sockets but touch are two gates
- 10 "Ladepause" and 12 "Strom im Gang" (new maps since 2.53, asked for: a key that does something else than open a gate) are trial levels 21 and 20, whoever changes one changes both. 10: guards charge, be inside when they wake. 12: in with the wave, home only in the dark when the other drone pulls the key. In 12 two of 75 states have no way out (one waits at the exit with the second key while the other flies in without it). 13 "Köder und Dieb": one calls, the other steals, then the roles change; whoever calls is safe only behind closed gates
- 14 "Zugluft": a fan blows through the hall, the closed gate in the middle is what one stops at, and what makes the way back calm. 15 "Beschlagen": the wind of one corridor fogs all of the glass, so one flies where it is calm; the sockets are crossed. 16 "Rohrpost" ends with a key in a bolt (small room before it, `porch`), 17 "Blickkontakt" with two levers held at once. They are trial levels 6, 7, 12 and 11, unchanged: whoever changes one changes both (`same` in `tests/play.mjs`). From 16 on no mission asks for both at the exit
- Missions from 14 on are seen whole where there is room (`newer`, `near` in `app.js`), and from 16 on a success is quiet (`glory.still`): no fanfare, no light through the floor
- `OPEN` in `engine.js`: how many missions are open, all twenty since 2.26 (asked for). All films and the credits are in since 2.30: the credits follow film 5 at once until they were seen (`then` in `film.js`, in the same video element, an iPad allows sound only to the one that was tapped), and whoever had won mission 20 before gets both before the bonus (`ending` in `app.js`). `?mission=19` and `20` still work before they are reached: no film comes first and nothing is kept (`unreached` in `app.js`)
- The way home (asked for since 2.37: the music shortly before the goal was never heard): from the last core to the win at least 12 s in a quick flight, first one thing to do or notice, then about 26 fields (6 to 9 s) on which nobody can lose any more. Not harder, only longer. Missions 2 to 11 and the harder 7 and 10 were lengthened (1 stays short, it is followed by the great cheering), 16 behind its last gate; measured with `safe` and `mood` of `stimmung.js`. With all cores a green mark at the edge of the picture points to the exit (`home` in `view.js`), in 9 first to the key and its socket
- The way home lies in the fog in 2, 3, 6, 7, 9, 11 and the harder 6 and 7 (`veil` in the table `wayside`, asked for: the surprise stays one, and large maps are no longer so small at the beginning). What leads there is a floor plate with a badly painted green arrow. Until somebody flies onto it neither overview, camera, briefing nor taps know the second part; then the fog opens and the camera may go there. Once per save Vera says that she cannot see the exit (`f2`). Picture only: rules and replays know nothing of it. Fog, never darkness: a dark room is the surprise of 18. Where floor goes on in the fog there is neither wall nor rail (`dim` in `haze.js`). Not in 4, 5, 8, 10 and 16: too little would be gained. The fog begins at the plate with the arrow and nowhere else, and never hides anything one has to fetch (`tests/play.mjs`; in 11 it hid the corner with a core, the floor seemed to end before it)
- 6: the switch beside the inner core opens one door only, the one before the arrow (asked for), by `links` from a `D` to an `A` field (`ties`, `shared` in `engine.js`). It does not count for the cage. With all cores a mark points at it as long as it is off
- No bare corridors, and no way that is long for its own sake (asked for twice): a short connection, then a room that is there for something, then the gate. What moves there moves because she comes by or because of what the player did before. 2 a store of floor plates where three arms polish one plate each for ever (`wiper`): whoever flies over it blows dust on it, the arm lifts its pad, waits and begins again; the last one has learned and makes room early (`patient`); 3 a waiting hall with an old board (`flaps`): it rattles when she comes in and shows arrows in all directions, only when she is nearly at the exit all of them show the way. Never digits or violet there, they would look like the code; 4 a switch room: the lamp at the number gate has a bad contact and fails when it opens, then cabinet after cabinet goes dark and starts again as she passes (only their small lamps, a whole room that gets dark is the surprise of 18); 5 a transformer room where the wave of current leaps on from coil to coil, white; 6 a washing bay between the four gates; 7 a small maze of turnstiles with two forks and two dead ends (asked for, the harder version too): those that lead on are still turning when one comes in, as if somebody had just gone through (a trace of somebody, confirmed by the author), the two wrong ones stand still, nobody says so. A tap on something far away leads only to the next fork there (`maze` in `app.js`, `queue` in `tests/touch.mjs`), rules and replays know nothing of it; 8 doors that open before the drone and fall shut behind her by themselves, lamp off, the last one jams (only behind the puzzle, out of sight of every guard); 9 a store of screws with a flat cleaning machine that pushes a heap along, makes room and so leads to the exit (a device, not a creature: not startled, no face, no coloured light, never disappears); 10 one heap of old guards that broke down for good, they see nothing, never the round ones, nothing that crushes them, and a loose cable; 11 a hall where loads are weighed: the hook the empty guard hung on goes ahead as far as the hall, never behind anybody, and a gantry crane (`gantry`, pale grey, not the yellow of cranes) carries the same container to a scale and back for ever, whose hand leaps. It waits for whoever is in its way: nothing there is dangerous. 16 the sorting room of the tube post: aisles between pigeonholes whose lids rattle, each sends an empty capsule ahead through a glass tube into a basket that is never emptied (`mail`). The harder versions have the rooms of their missions. Table `wayside` in `view.js`, pictures only, models `schrank` to `bank` in `werkzeug/spuren.py`. Colours with a meaning are not used for decoration (yellow, red, blue, green, violet), nor what belongs to later missions: cloth, food, breath, frost, warm light, a place where guards are built. Only moving the gate is not enough: on the old maps 11 to 18 fields at most, and the end of it in sight of guards (measured)
- The first guard of 9 lights the way from the start (asked for): one has to wait until it turns away, half of all moments are good, 2.7 s at a time
- 9: a key and a yellow gate before the green one, no danger after the guards (asked for); the happy part begins when the key goes in
- 8 was too easy for the author: since 2.37 a third socket and gate, seven times in or out
- 8 "Tür zu" is the map that was its harder version until 2.25 (the old one was far too easy for the children): the socket of the big gate is on the wrong side of it, a second key opens a way round. It has no harder version and no guard to call
- The bonus after mission 20 (`zugabe.js`, `encore` and `bonus` in `app.js`, asked for): maps cut out of the game, from the list of missions. Only the first is open (`OUT` in `zugabe.js`), the others are to come about one a month once the game is finished, as a bridge to a second part (asked for); `?zugabe` opens all of them for trying out. The maps are those of `proben.js` and are sent as `p…`. They stand outside the story, like outtakes: Vera names the reason why each was cut (`z0` on, `zs0` on, hints `zp…`) and may speak of script and test pilots, but only there. With an address `?probe=` they stay trial levels and keep nothing. Trial levels whose thought is already in a mission do not belong there. The first, "Verweht" (trial level 18), is a maze of wind without a guard, found by a search over every state: both sockets are needed, nobody gets stuck, a tap on the exit alone never arrives (`tests/play.mjs`). The pages of Vera's script fly about in it (`pages` in `props`). "Zu schwer" (trial level 19) is the old eighth mission, too easy, turned into a maze of gates (asked for: a bonus that is too easy is none): every gate that lets one through also gives a guard a window, eight switchings at least, twenty states, all searched. Who flies over the exit with all cores has won, also in the draught
- Music of 18 to 20 (`m18`, `m19`, `m20` in `partitur.js`, `courses` in `stimmung.js`, scores `werkzeug/spaet.py`): what is added comes quietly and in stages, the instruments never change all at once, loops stay even. 18 calls in the dark, 19 grows with the switches, 20 with the yellow gate, the core that comes down, the guard that is drawn round its wall and the last row of doors. 20 is the one late mission with a great ending (`paced` in `app.js`, `long` in `view.js`): the violin alone, the orchestra with the word and the whole house, Vera on the last chord; any tap shortens the picture, the music goes on
- The alarm is a call of its own over the music (`call` in `audio.js`), since 2.40.1 a pair of call and catch by Codex (`pairs`, `werkzeug/wachruf.py`, chosen by the author): `stahl`, a klaxon, for the guards on tracks, `rost`, a worn bell, for all others; the catch ends in a long theatrical impact (`verlust`, asked for, also after the spark when the current strikes, `&boom=0` leaves it out). `licht`, a scanner, was not chosen. Before that two low tones, "dödd-dödd" (`?alarm=doedd`), and a layer of music nobody heard (`?alarm=alt`). In mission 1 a drone that flies straight into the light is caught after 8 ticks: it has to speak at once and above 400 Hz. The music itself is never distorted: pieces of it stuck and broken were tried in 2.33 and turned down, a heartbeat before that. To compare by address: `?alarm=klingel`, `sirene`, `beides` (`werkzeug/sirene.py`), `?alarm=puls`
- 18 "Der große Kern" (rules 14, `frost` in a level): without the core in a place it gets dark and cold, the glass before the guards freezes over from the edges within a few seconds and thaws when the core is back (`misted`, `icing`). The thought: gates need the core plugged in, the corridor needs it unplugged. Ice must never look like clear glass. The goal is the patch of light, whoever carries the core rises in it (`riser`); no rays, no sparks. 19 "Falsche Richtung" is trial level 16. 20 "Heimweg für einen Kern" (new map since 2.34, asked for: the first one was far too easy, its last room solved itself after four random taps): in the left hatch the core draws both pairs of guards, in the right one it is too far from the left pair; the yellow gate opens only from below, so one flies down first and up again for the core. In the last room the switch lies beside the guard that freezes, but it has to be led away from it first, and the core changes sides twice. Nobody is seen in the lower half: there one tries in peace. Hints there: `p19c`, `p19d`. No step can be left out, searched with the greatest help. Ends with warm light over the floor (`homely`), quiet as well
- These rooms are lived in (asked for: the trial levels were too clean): each has a thing that answers to the drone (steam over a mug, tins that roll), a trace nobody explains (gloves that are gone once it has been dark) and a consequence one does not read from the map. Nobody is ever seen
- The objective says "Zum Ausgang", never "Beide zum Ausgang": Vera denies the other one. That both have to be there is said by a message as soon as one stands there alone (asked for)
- The light of a drone casts shadows (`licht.js`, asked for): a picture only, guards see neither better nor worse for it. It is worked out in fields and then tilted. The cones of the guards have to stay clearly readable in it, and under the cloak it nearly goes out
- Life in the shaft (`schacht.js`, asked for): rare, far away, pale, never explained; a light passes or a lamp on the far wall fails together with a distant noise. Not in warm colours
- The light fails in the first bonus level (`dunkel.js`, asked for): 1.4 s after the start, for the whole flight, back with the success. The surprise of mission 18 stays another one: there the room stays recognisable and the light hangs on the core. A picture only. What one needs shines by itself (`shining`: cores, gates, sockets, fans, exit, switches, lures), the wind is seen, where she has been stays faintly visible. Not more than two dips when it flickers. What is seen must not depend on the device: the coarse version lights the same fields (`dark` in `tests/touch.mjs`). `?dunkel` shows any level that way
- Effects follow what a device manages (`takt.js`, asked for): measured while nothing is drawn (that is the clock of the device, an iPhone saving power shows 30 pictures a second and must lose nothing), while Vera talks and all through the flight. It only ever goes down, one step after the other (`STEPS`), is kept, and tries one step more after two weeks; if nothing helped everything comes back. Settings: automatic, all, few. `?takt` shows the numbers on a real device. A new expensive effect belongs into `STEPS`
- The fog runs with the wind of the fans (`stir` in `haze.js`, a picture only). It never covers the signs on gates and sockets (`spare`), and over an open floor it is thinner than over the walls of a hall, or it outshines the whole map
- What is to be seen in 14 to 16 (`props`): a hat that flies with the wind and lies still without it, a scarf that shows whether it blows, a pane that fogs in the rhythm of a breath without a fan, a cloth round the tube (rendered, `schaltuch` in `werkzeug/spuren.py`). None can be touched. `f14` and `f16` are said once in a lifetime (`remark` in `app.js`)
- The edge of the floor (`edges`, `gap` in `haze.js`, asked for): a wall stands only where there is nothing but the shaft behind it. Where floor lies within three fields behind the edge there is a low rail: a wall there hid the gap, and the abyss looked like a box on the floor or the floor behind it like a step. Gaps up to four fields wide are dark and hold hardly any fog, or they do not look deep. One straight edge has one look from end to end
- Nothing high may stand directly in front of a socket, no crate in front of a switch and nothing high in front of a lever (`tests/play.mjs`): where light can fall on a goal, it has to be seen there. The first flights of Blickkontakt all failed, half of them at a lever whose light a crate hid: the sign beside it is not enough
- Decoration (`props` in `view.js`: the room behind a pane in 12, the blankets in 13; models from `werkzeug/spuren.py`) stands on fields nobody can reach or lies flat. It shows traces, never the one who left them: behind the pane only a dark arm out of focus, never a face, a body or a figure. What it shows begins when Vera talks about it (`script`, `wait` in a line of `briefings.js`). Vera may comment on it, she does not explain it
- Cores in the back of a guard (`backs` in a level, first in missions 9 and 10): whoever comes within 1.3 fields behind it gets all of them at once, and the guard sleeps for good. The open back must be readable from every side, from the front only a faint glow shows; asleep it breathes with closed eyes, never looks broken, and nobody explains the eyes, least of all a briefing before they were seen. A tap on the guard itself is safe from behind: the thief waits one field before it until the back turns up and stays there (`drain`, `step`), it must not hide the face. Overview and briefing show the cores above a guard whose back is turned away (`tell` in `view.js`)
- Three models of guards (`sort` in `view.js`), a picture only, it never changes what a guard does (`tests/play.mjs`): who patrols is an ochre box on tracks (`kette`), who stands an aged round one (`rund`), the second kind (`modul`) are open backs, guards marked `kin` and those marked `kind:[[x,y]]`. `lens` says where the red light is, cone and flare start there. Asleep the old ones sag, the second kind closes its eyes, no text explains that. The lamp on the lid keeps the box from passing for a crate. Models: `werkzeug/altwache.py`, `werkzeug/wachen.py`. Vera says "Wachen", never "Drohnen", for guards
- The empty guard (`W` in a level, mission 11) hangs on a hook in the only way out. With three cores (`NEED`) it is woken (`wake`), then two drones are flown in turns (`swap`) and both have to stand at the exit. Before that it is solid, but light passes. Waiting for two seconds unseen a drone ducks and is then only noticed from close by. `g.player` is always the one that is flown, `g.other` the one that waits. The mission has no other difficulty on purpose: the room at the exit is easy, there one learns to switch
- The second drone has one ear bent and rusty (`zwei0` to `zwei15`, from `werkzeug/drohne.py`), always the same ear. Vera denies that she exists: no briefing calls her a drone, a second unit or "ihr"; what she says about it must still tell what to do. What the player has to know about switching is said by the toasts, not by Vera. This holds for every hint too, up to the end of 20 (asked for): her first slip is "Ihr" in `f19`, before that she never says it (`tests/play.mjs`), the names come in film 5. Where another one is needed she says that somebody would have to do it and that there is nobody (`p11a`, `p18d`)
- In the interface it is "Kern", not "Datenkern"
- `possible` in `engine.js` checks a level with sockets: one key for two gates in a row is not enough
- Nothing of the plot planned for later missions goes into this public repository before it is played
- The route finder counts a wire as 9 fields: a tap across a long bridge must not lead round the back
- Whoever is seen makes the guards wary for the rest of the attempt (`WARY` in `engine.js`, rules 6): they turn to the spot, catch faster, the cloak lasts half as long and a core does not fill it. Whoever is never seen notices nothing of it. The game adapts between attempts without a word (`form`, `learn`, `suited` in `app.js`): from the second failure in a mission on help (`mercy`), after a win at the first try with alarm tighter limits (`strict`). Both are written into the replay as its first move
- Help that can be seen is never given unasked: a guard that fell asleep by itself after three failures frustrated the children, they do not want the game made easier for them. What helps without being asked must not be noticed (`mercy`: six ticks more until somebody is recognised per step, rules 7 also where the cloak is out of order). Every check in `tests/play.mjs` that a way fails also has to hold with the greatest help (`helped`)
- Key 6 of Vera's telephone (idea of the author): after the third failure in a mission she asks once (`r1`, `offer` in `app.js`), "Los" or "Telefon", nothing starts by itself and a tap beside the buttons is no answer. Whoever declines is never asked again, the key stays in the menu of the briefing. She calls the guard (`c1`, 17 seconds, any tap ends it with the same effect; `c2` from the second call on) and it falls asleep over her own menu: the lines quote `t0` and "Nun zu den Grundlagen". It sleeps until the mission is won, the next one can be called after three more failures (`listening`, `answering` and `rests` in `engine.js`, action `rest` in the replay); `c3`: nobody answers. The guards are fixed per mission and measured, two harder maps have none to spare: there the key keeps its old joke. Neither the result nor the list of missions mentions the call
- What stands between two `*` in `briefings.js` is a sound: it is shown and not spoken, `hear` says which one, rendered into the voice by `telefon` in `werkzeug/stimme.py`. `nods` is the moment the guard falls asleep
- Harder versions (`harder`): every one is the map of its mission with something on top (asked for, `more` and `plus` in `engine.js`; what may differ is listed in `tests/play.mjs`), so whoever changes a normal map checks the harder one too. 4 and 6 have one more guard, 14 a gate at the start. 7: a third socket, its key opens the gate before the last core and a window on the way home as well, so it has to come out again (7 switchings instead of 5; those guards never turn, or a hasty flight slips past; the gates stand behind the way, in front of it they hid it). 10: the guard at the exit has the last core in its back, a second socket for its station lies behind it (8 instead of 5). 12: the socket of the last gate also opens one between the two drones (8 instead of 6). They come when two of the last three new missions were won at the first try, by the switch on the tile of the mission or by the button after a success. What was chosen by hand stays, nothing changes the version after a failure. Briefing `h` and the index. Vera never says which version it is, the dialog and the list show it. Always look up a mission with `number(level)`, never with `missions.indexOf`
- Whoever is stuck can call Vera for a hint (`stuck`, `lost` in `app.js`), hints never come unasked (asked for): after two minutes without anything new (`PATIENCE`, asked for: at 90 seconds it was too easy), two more after the first was heard a second one that says nearly everything (`p0a`, `p0b` and so on, `hp6a` for a harder map). They can be asked for again after a failure. A hint is one line under nine seconds, points at something and has to be true at every moment of the mission: it may depend on nothing but the mission
- Calling Vera (asked for): her button (`.vera-call`) shows her live picture and lies next to the pause at every size, a gold line leads from what she says to it (`wiring`), key V. When it blinks a tap tells what is new at once (`waiting`, `pickUp`), otherwise it opens the menu: hint, briefing, telephone and every hint heard (`again`, a tile is one line there). After two minutes without anything new she only asks to be called (`k3` to `k5`), and only if a hint is there; a freed hint stays free (`frei…`). On phones the restart is in the pause, next to her button it would cost flights
- Mission 3 teaches the call, once per save (`zeichen`): the sign shows no digits until she was called (`empty`, `k1`, `k2`), the gate opens no number field before that. Only the picture and the texts know it: simulation, `g.pin` and replays do not. A hand points at the blinking button until she was called twice (`ruf`)
- Key 6 of her telephone calls a guard only before the first step (`listening`): in flight the replay would not know of it
- Every hint she gave stays (asked for): `again` in `app.js`, her menu lists them, also in the pause, after a failure and before the start. A hint from the list is told like a briefing, the flight waits. `given` says which ones: a new kind of hint has to be named there. What she merely remarks (`f…`) is not in it
- Rohrpost was too hard for younger children (asked for): five hints, one for each step (`TUBE`, `posted`), what is done already is left out. Each says when it holds ("Klappert es rechts …"), because it can be heard again at any moment; `tests/play.mjs` flies exactly what they say
- Children skip the briefing (asked for): whoever does, in a mission still to be won, hears the lines marked with `gist` in `briefings.js` that were not heard yet over the radio while flying (`skipped`, `essential` in `app.js`), at most ten seconds, each with its place marked. It holds nobody up and nothing says that somebody skipped. A tap on the picture turns to Vera's next sentence, only the button skips. The briefing can be seen again at any moment and the flight goes on where it was (`rebrief`): in her menu under her amber optic (`eye`, for whoever cannot read yet)
- On a phone the number of the mission stands before the cores (`lot`)
- Replay and sharing stand small at the bottom after a mission, large only after levels somebody built
- Messages have two lines, Vera above (`radio`), controls below: each replaces only itself, long ones stay longer. The advice after a failure has to be true in every mission
- No wall lamp hangs behind a core (`lamp` in `haze.js`). The cloak runs out in the ring under the drone, in six pieces
- The huge cheering belongs to missions 1 and 3, and to the harder versions of 4 and 10 at the first win (`great` in `app.js`)
- `interlude.js`: short moments of about five seconds between missions, at most places without a film but not at all of them: Vera's box after mission 1, the search for cores before 3, one core too many after 4, her list after 7, two faces after 9, the periscope after 19 (`film/periskop.mp4`, a short film without sound). Each shows something new, is understood without sound, is shown once, never together with a film, and any tap ends it, but only after 1.2 seconds (`HELD`): children tap "Weiter" twice, and the second tap used to end it unseen, for good. `cut` in `briefings.js` says where her comment stops in the result dialog, a whole joke has to be left there. In the list of missions a moment has a smaller, quieter button than a film (`glimpse` in `app.js`), as soon as the mission after it is open; before that only the arrow
- For 0.8 s after a success only the way on reacts in the dialog; a test waits 900 ms before it presses anything else
- After a failure the picture stands 0.7 s before the dialog (`stand` in `app.js`): the guard that caught and the caught drone must both be seen. It may never feel like waiting: any tap shortens it, R skips it, no tap may press a button that just appeared
- The ring under the drone tells the charge of the cloak. A core from the floor counts at once, its leap (`hops`) is only a picture
- The empty guard hangs limp on a crane (`hanging` in `view.js`), which needs a block behind her field, otherwise only a chain
- The help (`help.js`) is a set of cards, one subject each, at most seven, about 35 words, with a small scene flown by the real rules; "Zu zweit" comes last. Nothing is shown there before it was met (`met` in `app.js`)
- Trial levels in `proben.js`, only by address (`?probe=1` to `21`, some of them again in the bonus). 1 to 3: guards marked with `kin` in the level tell each other what they notice, and one goes to look at a lure (rules 8). They touch no save and stand in no list. No mission uses the mark until the children have played them
- Trial levels 4 and 5 (rules 9): `O I = ^` with `tube` is a tube with openings, flap and fan, a key core that hangs in the wind rattles and turns every head; `V` a bolt for a key core, `h` two levers that have to be held until the ring is full (six seconds, let go it empties at once), both take the place of cores and exit (`goal`); `Y` glass; `gaze` guards that look at each other see nothing else. Whoever came to a lure there searches on for six seconds (`STAY`), long enough for a slow child from the start; the lure itself may not call longer, or both levers would be dark without the thought. Models `werkzeug/post.py`
- Trial levels 6 to 8 (rules 10): `< > v u` fans carry whoever flies into the draught to its end, a shut gate stops it, a pane `Y` that is hit fogs as a whole. The big core (`M`, empty places `U`) gives power where it stands; away from its place every guard within six fields looks at it, through walls too, and that has to be seen (`pulls` in `view.js`). `Q` and `R` are hatches in a wall, open at the top so that both sides see what lies inside; `K`, `goal:'home'` and `goal:'gate'` replace cores and exit. A fogged pane must never look like a clear one
- Trial levels 9 to 12 (9 rules 10, the others rules 11). 9: the big core opens every gate, the window of three guards too; lay the cable of that window by hand (`links`), or it hangs on the nearest socket and the thought is gone. What went open or shut is said by `moved` in `app.js`, on a small screen the camera shows the whole map the first two times. 10: `carry`, the first drone begins with the big core; the free middle is an abyss, not crates, so that the guards behind it can be seen. 11: `split`, another lure parts a pair, only in a level that says so: trial level 5 stays as it is, flights that were sent depend on it. `stare`: the guards behind the panes do not turn their heads. `again`: whoever is seen only flies home, the pairs stay, and a guard that flies home looks at nobody, so that who meets whom hangs on the lures and not on the second. The author failed in level 5 on a phone because he saw neither the lures nor what they did: here all lures, levers and guards stay in the picture where there is room, the camera shows whom a call has reached (`answer` in `view.js`), and the ring of a lever is red while a guard looks at it and blue when it is free. Nothing high may stand in front of a lure (`tests/play.mjs`) 12: a `porch` without eye contact, done when no drone is left in it. Outside the picture the big core has a mark at the edge or on the badge of the other drone
- Trial levels 13 to 15 are other versions of missions 4, 10 and 12 in several stages (asked for: more to think about, number gates more than once). 13: `digits:'each'`, three signs with one digit each, the dots on a sign say its place, the order is free. 14: `calls`, the lure calls again and again; it is needed on the way in and again on the way out. 15: `digits:'held'`, the digits glow and the gate takes them only while the other drone stands on the sign. The missions themselves stay as they are until these were played
- Trial level 16 (rules 13): `cold` guards freeze. Such a guard always takes the neighbouring field nearest to the loose big core within `WARM` fields, through walls too, a corner holds it; without the core it flies home. It presses the switch it stands on. It says what it does with its body (rime on the lid, shaking, a sigh), and the rime on the floor melts where the core was. Walls before its chamber stay transparent
- Trial level 20 "Strom im Gang" (rules 15): a live floor `T` may hang on a socket, only by `links` (key in: current on, for a second everything glows yellow first, `SOON`; key out: dead, dark, silent, `dead` in `engine.js`). Without a link it is always live. One key opens the gate at the far end and puts the corridor before it under current: in one rides the wave, home is only possible in the dark, when the other drone pulls the key (drawn so that the way in leads towards smaller x). Asked for: the current has to be needed. Its first map was mission 12 mirrored, where nobody ever flew while the current was on, it was only a shut gate in disguise and was turned down. Measure for every new device: take it away, and the puzzle has to become easier or another one (here four times in or out instead of six). It is mission 12 since 2.53
- Trial level 21 "Ladepause" (rules 16, mission 10 since 2.53): guards charge at a station `J` when its socket has power (`docks`, `links`; two sockets may feed the same station, either is enough). Plugged in they sleep with the back to the wall, so one gets past them but not at their backs; pulled out they fly home and look at the entrance. The thought: be inside when they wake, by the second socket. Five times in or out at least, 173 states, nobody gets stuck (`tests/play.mjs`). A tap on a charging guard waits before it, it must not fail. The stations lie at the far wall so that the closed eyes are seen
- `porch` in a level is a small room before the real one where one new rule is tried without danger: nobody is caught there, whoever has done it begins behind it after a failure (`past`, the first move of the replay). It shows one rule, needs no text and may not give away the thought of the real room
- The game starts with a first screen (`welcome` in `app.js`): the shaft seen through a bad camera (slow drift, specks, a strip that slips now and then), title, one gold button that goes on where one was. A shared link leads past it. With `?test` it only shows with `&titel`
- No browser plays sound before the first touch, so the first screen begins with "Tippen zum Starten" (the whole screen is the button) and has its own piece, `titel.py`, which is full from the first beat (asked for: the menu loop begins too quietly)
- The start for newcomers (2.60, chosen by the author after a review): the whole first screen takes the tap, only the links in its footer are left out; in mission 1 a hand taps the nearest core until the first order (`novice` in `app.js`, never after a failure or a win); on a phone held upright the first try of a mission begins with a glide over the whole known map (`survey` in `view.js`), any order ends it. After a failure the button says "Briefing nochmal" as long as there is no hint, hints still take two minutes
- Keys stand on the action buttons for whoever used a key or a mouse last (`keyed` in `app.js`), a finger hides them again: a tablet with a keyboard is both, so never ask for the kind of device. Space cloak, E socket, Q (Tab) the other drone, V Vera, R, Esc; right click cloaks. The pause lists them. Nothing may name Q before the second drone was met (`paired`)
- Whatever cannot be done now is answered at once (`refuse` in `app.js`, asked for): a word why, a sound, red on the button and a mark on the drone, also without sound and with reduced motion. New actions go through it, never a silent return. A key or swipe against a wall stays silent on purpose: held keys do that all the time
- A quick swipe is exactly one field, a finger that stays flies on (`holding` in `app.js`). The camera runs ahead with every field flown and stays there when she stops (`ahead` in `view.js`): it never leaps on a single field and never swings back
- The settings (`settings` in `app.js`): three volumes, sound off with two taps from anywhere. Her voice has a limiter of its own (`audio.js`); whoever wants her louder turns the room down, her peaks are at the limit
- The big core is not collected by flying over it: a hand shows the tap once (`beckon` in `app.js`)
- The keyboard (`tasten.js`): quick taps are flown one after the other, a held key goes on along a wall and turns at the first opening. Only hand and picture, `engine.js` and replays see single steps. Whoever flies with it sees the four keys lie in the plane of the floor after a second of rest (`keycaps` in `view.js`), so each arrow points where it leads; up is golden. The control "like a drone" and other keyboard layouts were tried and dropped: confusing
- Her hover is a field that hums (`schweben`, `schub`, computed, notes of the music), never a motor: a recorded one sounded like a lawn trimmer. Flying guards have a coil too, but theirs pulses (`wache`, computed), those on tracks rattle (`raupe`) and are silent while they stand (asked for)
- Missions 2 and 3 keep the music of the first flights (`flug` in `partitur.js`), but with the last core it rises (asked for): within two seconds the theme of the title begins at its beginning in horns and violins over low strings and drums (`steigerung.py`). The way home is short there, so it comes at once and not in stages. Shortly before the goal they get the bright bars of Maschinenraum (he likes them, leave them), and their fanfares as before
- Missions 4 to 17 have music of their own, a piece per chapter (`partitur.js` the player and the pieces, `stimmung.js` which state counts, `klang/musik/kapitel/`, scores `werkzeug/kapitel.py` and `kapitel_alle.py`, all chosen by the user): 4 to 6 Maschinenraum, 7 and 8 Glasfaser, 9 and 10 Auf Zehenspitzen, 11 to 13 Zwiegespräch, 14 and 15 Schieflage, 16 and 17 Klavier mit Schaden. On the way an even loop, with the last core drums on the bar line and slowly the melody, shortly before the goal four bars in D major, then an ending of the piece itself. The fanfare is only for harder versions (asked for). It is fetched when the mission is chosen, only one piece is kept
- Two different harmonies are never crossfaded: what sounds fades under the swell (always the drum before the goal, always the cymbal before the end) and is silent exactly on the stroke, the note a leads to the new key. Every change comes in the pulse of what is sounding, otherwise it stumbles
- The music of a mission begins on its start screen and goes on, darker and quieter, under the briefing; the menu plays on until it is loaded, and in the list of missions. Under her radio in flight the room steps back by about 5 dB only (all asked for). `loud` in `partitur.js`: pieces that stand low are lifted on the way, compared above 400 Hz, which is what a phone plays
- Being seen gives one sound, the alarm (`call`, `alarmed` in `audio.js`): an effect before it was heard as a second alarm. The effect only plays where the music is turned off. Whoever flies straight into the light is caught after a third of a second, so the music steps back for 0.9 s (`first` in `audio.js`)
- What sounds in the place has the hall of the station around it (`hall` in `audio.js`, computed), the further away the more; panel, telephone and fanfares stay dry. Effects stand behind the music (`PLACE`), the air of the station has to be heard without listening for it (asked for)
- "Shortly before the goal" means nobody can lose any more: `safe` in `stimmung.js` plays the way home in a copy of the game. Where a guard has to be waited for, or less than four seconds are left, this part does not come
- The music has a leveler (`even` in `audio.js`, asked for: the high notes were much louder than the low ones). In flight it steps back by about 5 dB and opens only at the beginning and with the last core
- Patrols are two pictures: the tracks (`raupe<way>_<step>`) never turn, they run forwards and backwards with the way they have come (every third link carries a bright bar: what moves has to be coarse, or nobody sees it on a phone; `tracks` in `tests/touch.mjs`), only the head (`kopf0` to `kopf47`) turns on them (`chassis`, `jerk` in `view.js`). Turning the whole box looked cheap
- Patrols and number gates belong to the late missions too (asked for): at least every third mission from 12 on has a patrol (15 before the core, 18 beside the socket at the bottom), windows of four seconds. 11 and 14 have a number gate that bars the way to the exit, the sign lies where one has to be anyway (in 11 since 2.54 behind the empty guard, one light away from the gate). 15 and 18: wait, then fly, never exact timing. 2 and 7 are laid the other way round since 2.51 (asked for: 7 looked like 8, 2 like 3), and in 2 the room with the two gates is an island
- The number gate never shows the digits, they have to be remembered (asked for): they are only to be read at the sign, as long as one stays and whenever one comes back (`ciphers` in `app.js`); of three signs each shows its own digit and a tick once it was read. The gate only says in which order to type, and after a wrong try where to look again
- The digits of the number gate are others in every attempt at a mission (`pin` before the first step, rules 12); a level somebody built keeps its own. Since rules 12 the way finding does not see the wind either
- Safari on the iPad ends the full screen at every quick swipe down and no page can prevent it: the game pauses and offers the way back and the home screen. The save goes there as a code, see `save.js`
- The save as a code (`save.js`, asked for): "Missionen", "Spielstand" shows it, copies it, makes a link and takes one in. Short enough to be typed (`STAND-7K3M-…`, with a check sign), it only ever adds. One bit per name in `kept`: only append, never reorder, a new film fills a free place in `early`. Old codes (`STAND.…`) still work
- The save must survive Safari emptying `localStorage` (`stand.js`, asked for): the browser is asked to keep it, the address carries it (`#STAND-…`, not in trial levels, not in the single file), and a card (`karte.js`, own QR code in `qr.js`) can be kept as a picture. A save in the address is never added silently: nobody can know whether it is the own one or a friend's, so whoever has less is asked, whoever has the same or more notices nothing. The card is offered unasked only after the films of missions 3, 6 and 11, once each (`karten`), never more
- The missions are a map of tiles that has to fit on one screen without scrolling, also with 20 missions on an iPad. A film sits as a small button between the tiles where it belongs in the story; where there is none, or one that is not open yet, only an arrow: nothing is given away. The intro has its own button at the top. A mission with a harder version has a switch along the lower edge of its tile (`toggle` in `app.js`, asked for): a tap there only changes the version, the rest of the tile opens the chosen one. The mark at the top belongs to the normal version, the one on the switch to the harder one
- On a phone only one small line (cores, switches, key) stays at the top while flying. Safari on the iPhone has no full screen: the button explains the home screen instead (`phone` in `app.js`, `manifest.json`)

- The level overview (`werkzeug/uebersicht/`, asked for: nobody could keep in mind any more what happens in which level) is an internal page, never published from this repository. Whoever adds or changes a level, or decoration in `wayside`/`props`, reads and corrects its words in `texte.mjs` and stamps them in the same pull request (`tests/uebersicht.mjs` fails otherwise, also on GitHub), and after the merge builds the page and publishes it again: `werkzeug/uebersicht/LIESMICH.md`. It is also the quickest way to look up how a level is solved

- Robust by rule (review before the public beta, 2.56.0): a moment or film whose file does not come is tried once per visit, then the game goes on (`vain`, `offered` in `app.js`); `frame` asks for the next picture first, so one error never ends the loop; what cannot be kept lives in memory until the page is closed (`share.js`); a file that is missing at the start or a browser that is too old is said on the first picture (script in the head of `index.html`). Syntax that an older Safari cannot even read (lookbehind) is not used
- A film stopped from outside (headphones, a call) waits for a tap (`held` in `film.js`), it does not pass for broken
- The move to the own domain is prepared and switched off: `MOVED` in `stand.js`. Then the old address leads to the new one and takes the save along; what has to be done first stands in `werkzeug/server/SPIELVERLAEUFE.md`
- Her voices are kept with one channel and only the last 24 (`VOICES` in `audio.js`): decoded sound used to grow with every mission until an iPhone may end the page. The bank names them `vera/…`. A voice rendered again under its old name: raise `?v=` in `where`
- The tools for the empty guard and the other drone come into the editor after mission 11, or with a level that has them (`known` in `editor.js`): they gave the surprise away. What an edit leaves without its other half is cleaned up by `plain`
- In the texts about the flights nobody says "anonym": the privacy page says that one could guess. Whoever comes by a link sees the notice on the start of the first mission (`greeted`)

**Testing:** `node pocket-heist-2/tests/play.mjs`, `node pocket-heist-2/tests/form.mjs` (versions, module lists, crafted codes, every single edit of every level), `node pocket-heist-2/tests/halten.mjs <address>` (keys, missing files, no storage, buttons and number pad on small screens), `node pocket-heist-2/tests/uebersicht.mjs` (words of the level overview), `node pocket-heist-2/tests/telefon.mjs` (what each key says and when), `node pocket-heist-2/tests/takt.mjs` (effects on slow devices), `node pocket-heist-2/tests/laden.mjs` (loading over bad lines, brings its own server, parts by name), `node pocket-heist-2/tests/tasten.mjs` (keyboard), `node pocket-heist-2/tests/stimmung.mjs` (what the music of 18 to 20 follows), `node pocket-heist-2/tests/story.mjs` (films, save code, voice files) and `node pocket-heist-2/tests/touch.mjs <address>` (browser, touch events), `node pocket-heist-2/tests/musik.mjs <address>` (music of the missions), `node pocket-heist-2/tests/radio.mjs <address>` (her window in eleven sizes) and `node pocket-heist-2/tests/film.mjs <address>` (the film). **Versioning:** `V` in `app.js`, every `?v=` in `index.html`, here, on the landing page and in the root `README.md` (`tests/form.mjs` checks it). Tests without a browser run on GitHub

### Multiplication Troll Game

Retro math learning game with troll mechanics.

**Key Features:**
- Tasks change while typing (troll mechanic)
- On-screen keyboard for mobile
- Falling blocks gameplay
- Audio feedback (correct/wrong/game over)

### Die Laufkatze (folder `jumpcat`)

Called "JumpCat" and "Weihnachts-Katzen" until 2.4; folder and storage keys keep the old name. Lives at https://dielaufkatze.de/ on the own Apache server, which fetches `jumpcat/` from `main` every two minutes (`tools/server/ANLEITUNG.md`; changes to `tools/server/htaccess` are installed by hand). The old address on github.io forwards and hands over the save once (`umzug.js`, `adopt` in `save.js`; `LIVE = false` there stops the forwarding). The action `dielaufkatze.de` turns red when a push does not arrive there. No request to another host, no tracking. The present game is the Christmas edition (`T.subtitle`); an edition for the rest of the year is an idea, not begun.

Jump & run in a knitted-jumper look (v2.5.2, a rewrite of the old v6.2). One action: jump. 24 advent doors in 6 chapters, bosses at doors 5, 10, 15, 20 and 24, endless afterwards. Vanilla ES modules, no build step, no assets besides the icons.

**Rules to keep:**
- `js/sim` is a deterministic fixed-step simulation (120 Hz, seeded). It knows nothing of drawing or sound; everything else listens to its events
- Every generated door must be passable: `node --test jumpcat/test/*.test.mjs` plays 200 runs with a perfect bot. `node jumpcat/test/curve.mjs [runs]` shows how far players of different precision get
- Runs start with 3 lives. Two modes, table `MODES` in `balance.js`: `stube` (cosy, default, 9 lives at most) and `strasse` (hard, 3 at most). Difficulty adapts through `world.heat` (up after clean doors, down after a lost life)
- Jumping must not always be right: `haenger` hang from above, below low ones she stays on the ground (the drawn cat ducks), below high ones only a short hop fits
- Every ordinary door is a place of its own (`world.place`, `T.place`, `js/art/places.js`) with its own course shape (`SHAPES`); two doors must never look alike
- Fog limits sight (`world.sight`, about 1 s ahead); drawing and bot obey it, and she runs slower
- The title stays simple: one gold button (continue where she was), one row (Kapitel, Heute, Pullis) that appears with progress, a gear. No screen may scroll at game over; nothing may cover a button (`test/menus.test.mjs`)
- First run: a finger with "Tippen!" until the first jump, the clock runs slower before the first gap; one explanation at a time
- A run survives closing the app: `snapshot(world)` at every door start, `createWorld({ resume })`
- Today's run is identical for everybody: nothing in its course may depend on lives or performance
- Posts must not dominate: every chapter has a lead obstacle of its own; blind tapping must not beat a boss
- `sw.js` serves `?v=` files from the cache only with an exact match and never mixes versions; `js/shell/update.js` reloads on the title only
- Shared results are links `#heute=date.mode.door.stars` (`js/shell/share.js`); every `STARS_PER_BOX` (119) stars give a cardboard box
- Long play: today's run (`daily`, seeded by date, the same on every device, own records), 25 wishes (`js/shell/wishes.js`) that each knit a garment, forks (`js/sim/forks.js`) with lasting modifiers from door 26 on and before each chapter of today's run
- Visual language: being recognised at a glance comes before the knitted look. Good things sit centred with clear space in a calm light frame (round or rounded square); only stars have rays; a life is a heart, nothing else is one. Hazards keep their natural bright colours and get a red spiky rim plus the red "!" sign, which never stands on anything harmless. Tasty things are collected, never avoided. Things, cat and signs are smooth shapes on layers of their own, only the world behind is knitted. Functional platforms look the same in every chapter
- Pushing (`tasse`) only in doors whose task it is; the first thing falls without any input, and the fall must be visible
- A whole row of stars and all stars of a door pay (`ROW`, `REWARD.allstars`); stars that depend on luck do not count (`optional`)
- Second lane in the sky (`js/sim/sky.js`, `js/art/skylane.js`, table `SKY` in `balance.js`): doors 4, 7, 12, 17, 22, then every 3-4 doors by seed, never at a boss or a fork. Five worlds (`world.sky.theme`) with courses of their own and five ways up (`world.sky.way`); all ways share one sign (warm light, small pale stars rising). Nothing hurts up there, missing a step or falling never costs a life, and the lane above is never visible from below: it has to stay a surprise. Doors without a stair are bit-identical to 2.3.0 (`test/sky.test.mjs`, except 21 and 23). `?sky=1` starts at door 4 and never touches the save; `lane=top` sends the bot up
- New fields of the world need a default in `restore` (`world.js`), otherwise runs saved by older versions break
- Good things sit at running height or at the end of a star arc, never next to a hazard
- The cat must stand out while running; only the pause hides her (hat and eyes stay visible)
- No bells as bass; bells play from about C5 upwards
- Never change `channelCount` of a running audio node (Safari goes silent for good). Test sound in WebKit too, e.g. WebKitGTK via `WebKitWebDriver`

**Files:** `js/shared` constants, balance, all German texts (`texts.js`); `js/sim` generator, bosses, bot; `js/art` drawing on four small canvases (1 px = 1 stitch), knitted by one WebGL pass (`knit.js`); `js/audio` Web Audio synthesis, themes in `themes.js`, format at the top of `arrange.js`; `js/shell` input, HUD, screens, save (`localStorage` key `jumpcat:v2`)

**Versioning:** `VERSION` in `js/shared/const.js`, then `node jumpcat/tools/stamp.mjs` (writes import map, cache list and version params; also run it after adding or renaming files, `--check` verifies)

**Testing:** `?debug`, `seed`, `door`, `weather`, `boss`, `lives`, `mode=strasse`, `bot=0.05`, `mute`; `gallery.html` shows all drawings, `audiotest.html` all music

### Neon Mind (Panic Edition)

Fast-paced 2-player reaction game (v1.0.0).

**Gameplay:**
- Two players face each other on one device (split screen, top rotated 180°)
- A shape flashes briefly in the center
- Players race to tap the matching shape from 4 options
- First to 10 points wins

**Mechanics:**
- Correct answer: +1 point
- Wrong answer: -1 point (can't go below 0)
- Leader handicap: flash duration decreases as point lead grows
- Base flash time: 500ms, minimum: 100ms

**Shapes:**
- Tetris-style pieces: I, O, T, S, Z, J, L, X
- Easter egg shapes (20% chance): Glider, Space Invader, Pac-Man

**Technical:**
- Single-file architecture (React via CDN)
- Tailwind CSS for styling
- Web Audio API for SFX and synthwave music
- No build step required

### Was gibt's?

Family meal decider PWA (v1.10.1). Static, no server, no accounts.

**Workflow:**
- People: Felix, Jakob, Moritz, Kathrin, Dominik (v1.1 "Eltern" state auto-migrates to both parents)
- Each family member rates the dishes ("Sichtung"), optionally plays ranking duels ("Turnier")
- Any rating can be revised later via the searchable list under "Sichtung"
- State lives in `localStorage`; transfer between devices via link (share/copy button
  + QR code), or the typed code as fallback
- Tablet aggregates results ("Ergebnis" incl. Bestenliste per person and overall)
  and builds a weekly plan ("Wochenplan")
- Family code (person index 7) carries all persons at once - for pushing the
  tablet's aggregate state back to every device; also carries the paused-dishes
  list, the accepted plan and the happiness history (appended blocks, backward and
  forward compatible: old decoders ignore trailing blocks, old codes read as zeros).
  Plan-only code = person index 6 (~25 chars), shares just the week's plan
- Links carry the code in the `#` fragment (never sent to a server). Receiving one
  opens a dialog first: what's inside, what gets overwritten, one checkbox per part
  (ratings / paused / plan / history), then "Übernehmen". The state from before is
  snapshotted to `wasgibts:v2:undo` for a one-click undo, valid 24h. The import field
  also accepts a pasted full link - on iOS a home-screen app has its own storage, so
  a link from WhatsApp lands in Safari instead
- Weekly plan: Mon-Fri one simple dinner each (effort <= 2 preferred), Sat/Sun lunch +
  dinner; one weekend slot is pizza/burger/grilling (`grillen` tag or name match),
  one slot is an experiment picked from the WHOLE Entdeckungspool (fresh-not-in-history
  preferred at 70%). Optional weekday lunches via per-day chips (Mo-Fr, persisted in
  `S.lunch`): very simple dishes (effort 1 preferred) or sometimes "Reste vom
  Vorabend" (needs a previous-day dinner, so never Monday; no shopping items)
- Fill order: brotzeit -> klassiker -> experiment -> weekend -> weekday dinners ->
  lunches (weekend first because candidates are scarcest there). If the top-44 pool
  can't fill a slot, the rest of the eligible list is used as reserve - slots
  practically never stay empty. Diversity caps (2x nudeln, 1x spaetzle/teig/suess/
  suppe, 2x kartoffel/reis/brot, 3x sonst at 9 meals) scale with meal count;
  brotzeit-tagged dishes don't count toward the brot cap
- Plan layout: one row per day - day name, lunch (compact + dimmed), dinner. All
  dinners line up in one column; weekdays without lunch show a "+ Mittagessen" cell
  (`groupSlots()` derives the rows from the slot labels, so accepted and draft plans
  share the layout)
- Plan controls: per-slot swap button (keeps klassiker/experiment role), per-slot
  replace via full-text search (name/tags/base/ingredients/`w`, shows per-person
  ratings and the resulting change in the family average; hand-picked dishes get
  `man:1` + auto-pin and survive the eligibility filter), drag & drop via the ⠿ grip
  (card on card swaps two meals, day bar on day bar swaps whole days; pointer events,
  mouse can drag the whole card; "Reste" only lands on a weekday lunch from Tuesday
  on), per-slot pin (survives reroll), accept plan (freezes it, share as text,
  shopping list from `z` ingredients), "Plan bearbeiten" (accepted plan goes back to
  an all-pinned draft, drops its history entry and adds the plan's lunch days to
  `S.lunch` without discarding the stored chip selection), repetition brake (avoids dishes
  of last 2 accepted plans, brotzeit + klassiker exempt), Brotzeit-Woche toggle (2x
  `brotzeit`-tagged dishes on Mon/Tue or Tue/Wed evenings), pause list (globally
  disable dishes - excluded from plan only)
- Happiness meter (`happyOf`/`happyBox`): per-person bar above the plan, live on every
  edit (gern 2, ok 1, unknown 0.75, veto 0.5 -> percent of "all gern"), plus the values
  of the last accepted plans and a hint who came off worst - so a weak week can be
  balanced out the next one. `S.history` keeps 8 plans for this; the repetition brake
  still only reads the first 2
- Accepted plan is stored as `S.plan.slots` [{l,id}|{l,reste:1}]; the old v1.7
  format `S.plan.ids` (fixed 9 slots) is migrated on load
- Tournament: per-dish duel counters (`S.dcnt`, device-local); demoting a favorite
  clears its Elo, re-promoted dishes get priority in duel pairing; per-person duel
  recommendation on start tiles and tournament reset button
- Veto model: up to 3 vetoes keep a dish plannable with an "Extrawurst" note for
  the veto people (max 2 Extrawurst meals per plan, nobody twice a week, -1.5
  score malus PER veto so multi-veto dishes appear rarely); 4+ vetoes exclude it.
  The app suggests an Extrawurst dish that all veto people rate gern/ok (simple,
  in season, not paused) - shown in the accepted plan, shared text, and shopping
  list (with its ingredients). Fairster Kompromiss stays veto-free.
- Season tags: `sommer` dishes excluded from plan Nov-Mar, `winter` dishes May-Sep
  (`inSeason()`, plan only)
- Ergebnis analyses: Streit-Index (most polarizing), Unentdeckte Perlen (all rate
  >= ok but outside plan's top-44 pool), Veto-Bilanz (sole-veto counts per person),
  Turnier-Check (favorites losing most local duels)
- Backup: full device state as JSON download/upload under "Übertragen" (covers
  dcnt/plan/history/paused - more than the family code)

**Dish list (`dishes.json`):**
- Position in the file is the dish's stable ID - append-only!
- Never insert, delete, or reorder mid-file; retire dishes with `"aus": true` instead
- Renaming and fixing fields (`b`, `p`, `e`, `t`, `w`) is safe; max 511 entries
- `w` = kid-friendly "Was ist das?" explanation, shown on the Sichtung card
- Kid-friendly dish names; explain foreign dishes via `w`
- New dishes show up in everyone's Sichtung queue automatically
- Transfer codes (format v3) carry the dish count, so codes from older/shorter
  lists stay readable after the list grows

**Technical:**
- Version shown in the header (`.ver` element) - bump it together with README/CLAUDE.md
- App logic in `index.html`, dish list fetched from `dishes.json`
- Network-first service worker: list updates propagate on next online load
  (no cache-name bump needed for content changes)
- Offline-capable PWA (manifest + service worker + icons)

### Kein Pony (`trollchen2/`, until 3.6 "Trollchen 2"; Trollchen is the hero)

Troll platformer (v3.9.3), vanilla JS without a build step. Deterministic simulation shared by game,
editor, solver and ghost. Read `trollchen2/CLAUDE.md` before changing levels or physics.

**Do not change `trollchen2/` here.** It is a published copy, a script brings new versions from a repository of its own and
refuses to run when the copy was changed. `trollchen/` uses the clips in `trollchen2/speech`.

### Beach

Casual sandcastle game for kids (v1.0.2). Single file `beach/index.html`, three.js r128 from cdnjs.

**Simulation (heightfield, 128x136 cells):**
- Water: virtual-pipes shallow water; bottom rows and the open sea floor (`seaMask`) follow the tide curve
- Hydraulic erosion + sediment advection; slumping with wetness-dependent angle of repose
- Packed sand (`pk`) for towers: steep walls, loosened when water stands on or next to it
- Sand is conserved: digging throws sand beside the stroke, piling pulls it in, towers take it from a ring (never from other towers)

**View:** orthographic 3D camera (45°, rotatable/zoomable with two fingers or buttons), rendered at 180x290 for a pixel look; skirt mesh and sea sheet around the play area

**Decor:** Claude crab (peeks in from the screen edge, waves/winks, scratches its head at obstacles), seagull (steals shells), jumping fish at high water, shells at falling tide, drift line (Spülsaum)

**Modes:** free play (daily beach seeded by date, or random) and 5 missions in `MISSIONS` (shells, rescue fish, moat, towel, castle); progress in `localStorage` key `beach:done`

**Audio:** Web Audio only: sand scrape + grains, sea noise, generative music (Karplus-Strong guitar or ukulele/marimba), more tense at high water

### Uni Bamberg Wrapper

Website wrapper that fetches and displays uni-bamberg.de content.

**Components:**
- `cors-proxy.py` - Python CORS proxy server
- `script.js` - Content fetching and caching
- `start-proxy.sh` - Launch script

## Development Guidelines

### Versioning
- Each project has its own version in the main JS file
- Update version numbers in: JS file, index.html (CSS/JS refs), sw.js
- Use semantic versioning (MAJOR.MINOR.PATCH)

### Cache Busting
All projects use:
1. Meta tags: `Cache-Control`, `Pragma`, `Expires`
2. Version query params: `style.css?v=X.X.X`, `game.js?v=X.X.X`
3. Network-first Service Worker

### PWA Setup
All three games are installable PWAs with:
- `manifest.json`
- `sw.js` (Service Worker)
- Icons (192px, 512px, apple-touch-icon)
- Apple meta tags for iOS

### Mobile First
- Test on iPhone SE (320px) as minimum width
- Use `clamp()` for responsive font sizes
- Touch targets minimum 44px
- Avoid zoom on input focus (iOS)

## Git Workflow

- Work on feature branches, merge to `main`
- `main` branch deploys automatically to GitHub Pages
- Delete merged branches to keep repo clean

## Language

- Code comments: English
- User-facing text: German (for games)
- Commit messages: English
