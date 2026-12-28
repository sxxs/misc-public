# Claude Code Instructions

## Repository Structure

This is a mono-repo with multiple independent web projects:

```
misc-public/
├── index.html                 # Landing page with project links
├── .nojekyll                  # Disables Jekyll (see Deployment section)
├── ausreden/                  # "Tipp dich raus!": paper theatre typing game (v0.22.0)
├── langfinger/                # "Graf Langfinger": bat with a grabbing shadow, prototype (v0.7.0)
├── pocket-heist/              # Stealth strategy game (v2.4.x)
├── pocket-heist-2/            # "Pocket Heist 2": isometric stealth game with level editor and replays (v2.7.0)
├── multiplication-troll-game/ # Math learning game (v1.2.x)
├── jumpcat/                   # "Die Laufkatze": knitted cat jump & run, Christmas edition (v2.5.2)
├── neon-mind/                 # 2-player reaction game (v1.0.0)
├── hashcards-pwa/             # Spaced repetition flashcards (v1.0.0)
├── was-gibts/                 # Family meal decider PWA (v1.10.1)
├── trollchen/                 # Troll platformer, version 1 (uses the voice clips in trollchen2/speech)
├── trollchen2/                # Troll platformer with solver and editor (v3.9.1)
├── beach/                     # Sandcastle & tide simulation game (v1.0.2)
├── wiai25-enhance/            # Static demo
├── uni-bamberg-wrapper/       # University website wrapper with CORS proxy
├── uni-bamberg-mockup/        # Mockup and crawler for uni-bamberg
└── README.md
```

## Deployment

All projects are deployed via GitHub Pages from the `main` branch:
- https://sxxs.github.io/misc-public/ (landing page)
- https://sxxs.github.io/misc-public/ausreden/ only forwards to https://tippdichraus.de/ (own server, see below)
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

Called "Ausreden" until 0.10; folder, address and storage keys keep that name. Paper theatre typing game in episodes (v0.22.0). Physical keyboard required. Lives at https://tippdichraus.de/ on an own Apache server, which fetches `ausreden/` from `main` every two minutes (`werkzeug/server/AUTOMATIK.md`; first set up with `ANLEITUNG.md`). The action `tippdichraus.de` turns red when a push does not arrive there: look at it after every push to `main`. Changes to `server/htaccess` have to be installed by hand. Vanilla ES modules, no build step, no service worker.

**Learning goal:** fast typing of real German sentences with any fingers, not ten-finger technique. Frequent words and patterns (`GRIFFE` in `tippen.js`) repeat in ever new funny lines; a pattern typed cleanly and quickly gives a stamp, a sound and a chain.

**Concept:** read `ausreden/KONZEPT.md` before writing or changing an episode: what each episode teaches, how the humour works, ideas for later. Add new ideas and decisions there.

**Rules to keep:**
- Reading is free: the clock starts with the first key. Suspicion (`B.st.sus`) rises only in pauses inside a sentence, relative to the player's own pace (`takt()`)
- The key to press is never lit up at once, only after hesitation (paper keyboard). Only exception: the first `@` is explained in words at once, the second after two seconds (`affen` in the profile). Slips with AltGr/Option or a forgotten ⇧ get a hint and never count as typos (`ausrutscher` in `tippen.js`)
- The hero never speaks aloud: that is the player
- Remarks like „Eiskalt gelogen“ (`NOTEN` in `texte.js`) belong only to typed lines marked `luege` in the script, where the hero really tells a lie or an excuse; mark them in every new episode
- Every typed line is either spoken or written (table in `KONZEPT.md`): `/` and `@` only in written lines, straight `"` and `-` in every typed line, „ “ in the lines of the others. Checked by `pruefen.mjs`
- Music stays in the background: no walking bass, no flute-like leads (rejected by the user)
- Sweating follows the player's own error rate (`merkTaste` in `speicher.js`): generous start, then two or three typos in a row or a tenth more than usual. Only the first miss at a letter counts
- Progress is shown outside the dialogue, in the dry tone of the museum administration: a remark after each scene and the reviews (Woche, Monat, Jahr) as an exhibition about the player in `ausstellung.js`: hand-made exhibits drawn from the counted numbers, true useless knowledge (`wissen.js`), at the exit an excuse for the typos that is filed (`profil().recht`) and comes back later. Typos in the excuse itself are commented on while typing (`PROTOKOLL`) and the excuse is quoted exactly as typed; it never enters the statistics (`ungezaehlt`). `sammlung.js` holds 15 pictures that have to be earned: `ok` decides from what the player has done, `hinweis` is shown before, the cloth comes off by typing, hung pictures return as a loan in the exhibition. No tables, no bar charts (rejected by the user as too technical). Every number is counted from the diary `profil().tage`, never invented
- The story branches: answers set flags (`merke=wort`), `[wort]` / `[!wort]` make a line conditional, `@geh` jumps to a scene. Routes: Garderobe or Büro, stairs or Aufzug, lie or truth
- Inside a strip (`.streifen`) never animate transform, opacity or filter: each letter would get its own graphics layer, and parts of the text went missing
- Nobody speaks into the fanfare (`tuschRest` in `ton.js`)
- Continuity on every route: a scene begins in the costume the one before ended in; if not, the script gives a reason and says `@kostuem k umgezogen`. Lines that refer back are recorded in variants behind `[flag]`, and `VORHER` / `EINMAL` in `werkzeug/pruefen.mjs` say what must have been heard before. Every optional scene sets its own flag with `@merke`, because it can be entered from the menu
- The interrogation checks its file: every claim becomes a line (culprit, two facts about him, place, reason). Two checks per case, three from case 3 on: of two sentences one fits the file, the other bites it, and only what was typed before decides which. The wrong one is typed to its end without a warning, then: stamp, no points, one long nose, a lie that makes both true. The next contradiction takes the long nose off, too slow costs a whole normal one (`abzug`). In cases 1 and 2 (`OFFEN`) the file lies open and the line is outlined, later it is turned over during every check; after a contradiction the help is back until the case is over. Backspace leads back to the choice while at most three letters stand there, checks only (`zurueckBis`)
- Whoever gets the blame returns with the next interrogator or in a later session (`profil().verhoer`) as a witness. Bold answers (`frech`) count double, also in what they claim. In `faelle.js` the joke belongs behind the last key: into `q2`, `r` and `z`; `r` must fit both answers, `pruef.r` both mistakes, and all combinations of `a1` and `a2` must make sense. The length of a claim must not tell the right sentence. New checks and places (`ORT`, `NAH` for pairs that cannot be told apart) are first solved by somebody who does not know them: `pruefen.mjs --widerspruch`, solutions with `--loesung`
- Pressure per case is `druck` in `faelle.js`. Change it, noses or ranks only after `node ausreden/werkzeug/tempo.mjs`: a careful slow child has to reach case 4, guessing ends around case 4, nobody goes on for ever
- The cloth of the collection jams (`KLEMMT` in `sammlung.js`) only for real clicks: the second one, then every third, once per visit, never at the last picture, each line once per player. Typing, three clicks, "Später" and Esc always lead out
- The answers of one choice exclude each other: a new answer, or `@merke` at the start of a route, removes the flags of the others (`merken` in `skript.js`). A run that starts with a single scene (`einzeln` in `folge.js`) leaves no bookmark, and no run that began in the middle (`quer`) overwrites the file of a finished episode
- `@ort` clears the stage, also when the place stays the same: everybody needed in a scene gets an `@auf` there (checked by `pruefen.mjs`)
- A line is always typed to its last letter, nothing may cut it off (an intended cut looked like a bug)
- The pause menu (Esc or button) is always reachable, progress is saved at every spoken line. All waiting must go through `uhr.js`, which stops during the pause
- Bookmarks: one per episode, `profil().lauf[nr] = { szene, zeile, merk, quer }`, `zuletzt` is the episode played last (`weiterBei` in `folge.js` decides what "Weiter" means). The answers of the running evening live in `lauf` (`laufend()`), not in the profile. Saves of the old format are moved on loading (`umziehen` in `speicher.js`)
- Storage only through `speicher.js` (`lesen`, `schreiben`, `sichern`): it may be blocked, full, damaged or shared with a second tab, and the game must go on. Keys only through the listener in `tippen.js`
- Home and boards (`heim.js`): one large strip, at most three small ones with exactly one line each, no percentages. All first letters on a board differ, also with those of the scene names (none with H, V or Z). Every action has a visible button too, Esc always leads back, never a dialog before replaying
- The title is mistyped once per page load by a neighbour key (`vertipper.js`, with a block list); no wrong letter for `!`
- `js/umzug.js` (classic script, first in the head of every page) forwards the old github.io address and hands the saves over once behind `#`; never overwrite a player there. The pages on github.io have to stay
- No request to another host, no tracking, no names or typed sentences in shared links (`teilen.js`). "Für Erwachsene" (with imprint and privacy statement) stays reachable from home, first visit, pause and phone poster. Never write "Tippspiel": in German that is betting on football
- Progress is claimed only when it is real (`schneller` in `rueckblick.js`), a voice that does not arrive never blocks the play, slow computers get a cheaper picture by themselves (`BILD` in `buehne.js`)
- Own text (episode 6, `?>` in the script): kept exactly as typed, never judged, corrected or praised; no clock, suspicion, typos or statistics; no figure speaks it; plain text only (`textContent` or canvas). Sad, insulting and sexual texts come off the sign and only their group is stored. The lines for `offen` must fit everything, also something serious that slips through
- The story has no game over: full suspicion leads to a distraction line (a duck). Only the endless interrogation has lives (noses)

**Files:**
- `folgen/folge-1.txt` to `folge-13.txt` - scripts of the episodes; the format is explained at the top of the first, commands are in `regie` in `folge.js`. `js/folgen.js` lists the episodes (title, scene names for the menu, routes); scene ids are unique across episodes
- Episodes depend on returning and ambiguous lines: a sentence is planted casually and comes back soon after, within the same episode, where it fits unexpectedly. The plan is at the top of `folge-2.txt` to `folge-13.txt`. New planted lines get a rule in `VORHER`. Answers of earlier episodes (`profil().akte`, `akten[2]` ...) may change what others say, never what the player types
- `skript.js` script parser and key of a recorded line (pure, also used by the tools), `texte.js` sentences outside the script, `folge.js` player, `regie.js` speech bubbles, curtain, title, `tippen.js` typing engine, `verhoer.js` interrogation (claims, file, checks), `faelle.js` its culprits, their questions and checks, ranks and rules (pure), `speicher.js` progress per name (`localStorage` key `ausreden:v1`), `heim.js` home, programme, page of an episode, names, `main.js` start, pause, evening loop, staff card, first visit, phone poster
- Licence since 0.22.0: `folgen`, `stimmen`, `musik`, `bilder` under CC BY-NC 4.0, everything else under PolyForm Noncommercial 1.0.0 (`LICENSE` is the overview, wording in `LICENSE-INHALTE.txt` and `LICENSE-PROGRAMM.txt`, also named in `erwachsene.html`); up to 0.21.0 it was MIT. Contributions by others need their consent to a commercial use by the owner
- `titel.js` is the one place for title, taglines and public address; where they also stand in static files is listed in `werkzeug/LIESMICH.md`. `erwachsene.html`, `impressum.html` and `datenschutz.html` share `seite.css`. `bilder/` is rendered by `werkzeug/bilder.mjs`. A small classic script in `index.html` puts up a note when the modules do not start
- Writing surfaces: `@schuss schildchen`, `formular`, `guide` or `bildschirm` fills the picture with what the hero writes on (`flaechen.js`, forms in `FORM`), typed lines there carry `ohne`; `druckfehler.js` and `dino.js` hold the props and the dinosaur of episode 5, every function takes `zack` (final state at once, for resuming)
- Episode 6: `eigen.js` recognises what kind of thing was written (pure, word lists, no dictionary) and gives the flags `was_tier`, `warum_klo`, `wer_offen` ...; `schreiben.js` input and saving, `stand(lu)` is what hangs there; `regie6.js` its stage commands and shots, on top of `schlange.js` (queue), `gleich.js` (sign, board, dinosaur), `voegel.js` (birds). A bot sees `status.erwartet === 'EIGEN'` and `status.eigen`
- Episode 7 has nothing new to type, only the story. `regie7.js` its stage commands and shots (listed at the top of `folge-7.txt`), on top of `schwarm.js` (birds in the hall, the corridor and the cloakroom), `aufzug.js` (lift that opens, front door, photo) and `fremder.js` (the stranger, figure `FREMDER`, never speaks and is never named; who he is stands only in the script). It has to work without episode 6. The surface `notiz` shows either the hero's note or the stranger's (`rueck`).
- Episode 8 has nothing new to type either. `regie8.js` its stage commands and the shots of the ceiling, on top of `dachort.js` and `dach.js` (attic, its small and its large hole), `blick.js` (what is seen through the hole), `federn.js` (feathers, dust, drops), `decke.js` (office ceiling in its states, the four heads, labels) and `daheim.js` (the hero's front door). The passenger is the figure `FREMDER` under the name `FAHRGAST`, without beak, feathers and pillow (`gast`). `@stimme` gives somebody who is not on the stage a voice from a point (`quelle` in `regie.js`), `@leise` plays quietly what was recorded normally (`klangfarbe` in `stimme.js`), `fest` of a figure holds a posture against the moods. The label on the hero's back is heard, never seen before the last picture.
- Episode 9 has nothing new to type and is understood without episode 8. `regie9.js` its stage commands, on top of `zimmerort.js`, `moebel.js` and `zimmer.js` (the hero's room, one door, states voll, menge, ordentlich, leer) and `figuren9.js` (backs, clothes, things to carry; drawings only). `daheim.js` has the front door by day. Everybody comes into the room from the left and leaves there. `geht` walks somebody: his goal counts at once, so strips and looks are right, the figure follows. `reicht` bends an arm until the hand is seen at a point; it stops short of it, because nobody but the mother may touch the hero and nobody touches a labelled thing. Nobody stands in front of a thing the line is about: with six people in the room the places in the script are measured, look at a picture of the scene after moving anybody (`PLATZ` in `zimmerort.js`). `@hand` folds the mother's arm before her own shoulder first, so that it never swings through his face; `@wache liest` moves the torch to the label of the sock. The number sticks on the overall, not on the child, and nobody may say so.
- Episode 10 has nothing new to type either. `regie10.js` its stage commands and most shots, on top of `nachtort.js` (hall and front door at night), `hallenacht.js`, `glastuer.js`, `fahrt.js` (street), `rollbett.js` (the bed on castors, `LIEGE` says where a head and feet go) and `figuren10.js` (torch light, cap, socks, sitting legs). Whoever lies is the real figure, its group turned about its feet (`liegt`, set by `legt`); `schirm` in `regie.js` finds the head for bubbles. After `@sinkt an` every „und dann“ of the next typed line puts somebody to sleep and nothing gets louder: no music, no stamps. Sleeping eyes need `lid: 2`. What lies on a figure is undone in `raeume10`. The dinosaur only moves in `@dino horcht`; that nobody notices him, and that the rope is never lit by the statue, is the joke. The bed is the stage: nobody stands in front of it while a line is about it (the places are measured, `PLATZ10` in `hallenacht.js`). The bed rolls while she speaks (`@bett rollt` does not wait), because nothing is typed from „Mama, rück mal ein Stück.“ to the last line
- Episode 11 opens act 2: another street, another hero, nobody from the museum. `held: 'eiswagen'` in `folgen.js` makes `heldIst` in `buehne.js` swap the figure behind `fig.HELD`; whatever takes a picture or plays outside an episode calls `B.heldIst()` first. No gender of the hero is ever stated. The street (`strassenort.js` on top of `wagen.js`, `ampel.js`, `kabine.js`, `wiese11.js`, `tasche11.js`, with the light of several times of day) and its figures (`figuren11.js`, `leute11.js`) are made for ten episodes. `regie11.js` holds the stage commands: longer ways happen in the cut (`rueck`), places outside are kept in `Q.platz` whatever the picture shows, and the ten people change as one block (`FORM`, `@leute`). Somebody who speaks outside the picture is heard from its edge. Instead of the duck the hen is on the radio (`ablenkung11`). The whispered line booms only after its last letter (`nachZeile11`). What is small and counts gets a shot of its own (`SCHUSS11`, who is in it: `NUR`): the finger on the knob, the drop on the cone, the number, and beside Kurz a small traffic light on the seat (`tasche11.js`) that explains her sentence. A freeze is seen only after movement: `@leute eigen` before `starr`. Props that live for one picture only (the word that hops from window to window, the levers, the notes from the roof, the giant letters after „Pst, Opa“, the spoons) are in `dinge11.js` and go with every cut (`weg`). `r.stunde` sets light and painted shadows of an hour together, `r.zustand` lists every switch of the street for `zustand11`: a new switch belongs in there. The paper keyboard asks `tastenSeite11` where nobody stands.
- Episode 12 has nothing new to type and is understood without episode 11. `regie12.js` holds its stage commands on top of `regie11.js`: whatever it does not define is done there, `kern` is the way in, and an episode puts its hooks into `Q` (`figuren`, `einstellung`, `stimmen`, `schutz`, `tick`, `mitLeuten`). Episodes 13 to 20 should do the same instead of copying. `kino12.js` is the cinema of school chairs, from behind and, as a set of its own, from the front (`X12`); `dinge12.js` the things that wander along the row (words, jar, note), the suitcase, the snail and two close-ups. What stays in the grass grows from scene to scene and is state: `@lehne reihe`, `@lehne glas`, `@leute kino`, `@gang` before the curtain opens. Kurz stands on her feet once `@auf KURZ` was said, before that she sits in her car at the end of the row. „kurz“ and „Kurz“ differ only in what is typed. The school on the telephone (`SCHULE`) has the voice of `ZAHL` and is never named. Sets seen from the front must be painted about 40 units wide, otherwise a wide window shows their edge
- Episode 13 has nothing new to type and is understood without episodes 11 and 12. `regie13.js` holds its stage commands on top of `regie12.js`; `figuren13.js` has the bridegroom (figure `BRÄUTIGAM`, his bouquet and his worry are stages, not moods), Opa asleep and the pyjamas, `dinge13.js` what is carried (bouquet, toothbrush, glass, bowl, foam, the hand over a mouth), `nacht13.js` the shots and the light of the evening, the circle, the box and the note at the hatch (`rest` counts what is still to be seen of it: none in every other episode), `innen13.js` the bed in the van. The pictures get fuller and then quieter: rows, a circle round the glowing cone, one bench, one lamp under a blanket. In the night faces, typed strip, red light and cone are the only strong lights, and the amber lamp never turns green. Every used attempt is a cross on the box. Above it a board like the street, „Hier“ on the left, „Drüben“ on the right (`N.pfeile`): each side's arrow points at the word of whoever is to drive first, so the same sentence from both sides makes → ← or ← →, never two arrows that agree. The arrows are read in peace before the cross is stamped. Opa's open eye is seen before the confession and stays open; from „Kurz denkt mit Lampe.“ on every typed line is `ruhig`, so that the hen never interrupts him. `sofort` lets the next voice answer right after the last key, without remark. Lehne never sits down
- Music and silence: `@musik aus` before a punchline is wanted, but it has to come back when the ordinary dialogue goes on. The music of a giant sentence starts while typing, so `stelle` in `folge.js` starts it for whoever goes on behind it
- Between the acts: the scene `applaus` at the end of episode 10 (`@reihe` in `regie10.js`, curtain call) and `umbau` at the beginning of episode 11 (`umbau.js`, the scenery is changed on the open stage while Brömmel guards it). `umbau.js` sorts the pieces of a place by size and position, nothing is listed: look at it again after changing the street or the hall. `?akt=1` and `?akt=2` lead there directly, also without a name
- `papier.js` paper cards from canvas drawings, `figuren.js` characters, `orte.js` sets, `buehne.js` three.js stage, light, camera (characters move at 12 fps, light and camera at full rate)
- `ton.js` synthesised effects and volumes, `stimme.js` recorded voices (`stimmen/<key>.mp3`) with lip sync, `musik.js` two-layer loops (`musik/<piece>-ruhig|voll.mp3`), the second layer follows the typing flow
- `werkzeug/` renders voices (Qwen3-TTS) and music (FluidSynth) in advance, see `werkzeug/LIESMICH.md`. **After changing any spoken line, render its voice again**, otherwise that line is silent
- `lib/three.min.js` is a tree-shaken three.js 0.188 bundle: only the exports used exist, rebuild it with esbuild to add more

**Versioning:** bump `0.22.0` in `VERSION` in `main.js`, all `?v=` of `index.html`, `erwachsene.html` (there also in the text), `impressum.html` and `datenschutz.html`, in the landing page, `README.md` and here; `pruefen.mjs` reports what was forgotten. `MEDIEN` in `ton.js` (voices, music, fanfare) is raised only when sound has been rendered again under an existing name; new sentences need nothing, because `stimmen/liste.json` is loaded without `?v=`

**Rehearsal stage:** `?probe` lists interesting places (`stellen.js`), each plays by itself and saves nothing (`probe.js`), and the boards around the play with invented players (`BRETTER`). Add a place there whenever the user should look at or listen to a change

**Testing:** run both before every push: `node ausreden/werkzeug/pruefen.mjs` (scripts, menus, versions, pictures, the fixed lists of `eigentest.mjs`, about a minute) and `node ausreden/werkzeug/spieltest.mjs` (plays thirty-seven routes in a browser, about fifteen minutes, not while voices are being rendered: both need much memory, `NACHEINANDER=1` needs less; `"Folge 2"` as argument plays only that episode, `Zeichen` only the real key events for `@ ( ) " / -`, `Reste` only what episodes 4, 5 and 6 leave behind on the figures, `"Folge 8: Ente"` the duck while everybody looks down through the hole of episode 8, `"Eigener Text"` every group of reactions at the gaps of episode 6, `Hülle` home, names, bookmarks, failures, sharing, phone poster and the jammed cloth, about a minute, `Verhör` the interrogation with right answers, with wrong ones and back to the choice; every line must be typed to its end). `?low` (cheap rendering) and `window.spiel.status.erwartet` (expected key) allow a bot to play it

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

### Pocket Heist 2 (folder `pocket-heist-2`)

Isometric stealth game for two, taking turns: one builds a level, the other solves it and sends the replay back (v2.7.0). Vanilla ES modules, no build step, no request to another host. Read `pocket-heist-2/README.md` first.

**Rules to keep:**
- One finger plays or uses the tool, two fingers always move the camera, also in the editor. A second finger takes back what the first one began (`input.js`)
- The camera rides along by default; moved by hand it stays there until the next order. The editor starts with the hand tool, so nothing is painted by accident
- The simulation in `engine.js` is deterministic and replays depend on it: a change of rules raises `RULES` and keeps the old behaviour for older numbers
- The rendered models look clean, the backdrop is hazy: `age` in `view.js` and `haze.js` bring them together. Dirt must not hide the details of the models
- The place is a station in space. Music: slow and wide like The Expanse, two themes that answer each other (piano climbs in fifths, cello comes down), recorded instruments; the first score was rejected as too much James Bond, its theme lives on in the menu (`menue.py`: slow, no swing, no walking bass). The air of the station must never sound even: `breathe` and `creak` in `audio.js`
- Vera is a machine that gives orders, no friendly drone: her own dark head with one amber optic, seen through a bad camera, heard through a radio, short exact statements without courtesies
- Lights in the floor are worn LED strips (`led` in `view.js`), never even vector lines. What does not shine cannot be switched: a dark corner (`H`) is painted, not lit
- Guards notice within a third of a second, near ones faster; the cloak has one charge and only a data core refills it (asked for: the game was too easy). Every mission must be solvable without the cloak, checked by `tests/play.mjs`
- The player's drone turns to where it flies (`hero0` to `hero15`, `werkzeug/drohne.py`)
- A closed gate is a closed shutter across the passage with one lamp per switch; the switches still missing are pointed out
- Effects are mixed from CC0 recordings. All sounds are rendered by `werkzeug/`, sources in `klang/QUELLEN.md`
- Vera's briefings: three per mission in `briefings.js`, numbers in them are checked against the level. After changing a text run `werkzeug/stimme.py`
- The briefings tell a small story beside the missions, like the mission videos of old strategy games (asked for): `mood` of a briefing changes her voice, her pose and the sound of her room (matter-of-fact, bored, a fly, a visitor behind the camera, an attack, more feeling than she admits), `do` of a line what happens in her picture. What the player has to know is still said in every version. The camera goes close to what she talks about. `?vera=1b` shows one version
- The long explanation is a telephone menu (`dial` in `briefing.js`, `t0` to `t9` in `briefings.js`): the useful sentence comes first in every topic, then the joke that begins at the very beginning. It never blocks: hanging up starts the mission at any moment, any key interrupts
- A success is an event (`cheer` in `app.js`, `triumph` and `waves` in `view.js`, fanfare `triumph.py`): largest after the first mission and in hard levels, any tap shortens it, then Vera has a dry comment (`s0` to `s3`). Her comments hint at the plot, they do not explain it
- The intro film (`film/vorspann.mp4`, scenes `werkzeug/vorspann.py`, haze, dust, dirt and grain of the backdrop `werkzeug/patina.py`, sound `werkzeug/filmton.py`, player and subtitles `film.js`) runs once before mission 1 and may never hold up the game. It has to be understood without sound. It must not explain why six hatches are empty
- The cheering after mission 1 is far too much on purpose, Vera comments on it (`s0` to `s2`): she praises loudest when she does not want questions. Not every mission may be celebrated that way
- While Vera speaks everything else steps back (`room` in `audio.js`), a fanfare most of all; she must stay clearly louder
- A lure must be out of sight of the guard it calls, and useful: checked by `tests/play.mjs`
- A mission has one idea that can be said in a sentence (4: free order, the lure opens the court from the side; 5: fly behind the wave of current, never against it; 6: closed gates blind the guards too, so press the last switch last) and is measured before it is drawn: straight to a guarded core fails at every moment, or it is no puzzle. Try every way in and start times in steps of 3 or 29 (patrols repeat after 120+42n ticks, wires after 210, standing scanners after 333.3 = 9 x 37), otherwise the rhythm of the guards deceives
- The key core (`k`, grey ring) opens yellow gates (`G`) while it stands in a socket (`F`). It is no loot and may stay behind. Only a tap on the socket (`use`) moves it, flying past changes nothing. A gate hangs on the nearest socket, `cables` in `engine.js`, the cable on the floor shows it. Only the first pick-up of a core fills the cloak
- `cloak:false` in a level: the cloak is out of order there (mission 8, it would get past the open gate). 7: one key, two gates, the guard does not come before the key is understood. 8: close the gate behind you, with the gate open nobody gets home at any moment (`tests/play.mjs`)
- `possible` in `engine.js` checks a level with sockets: one key for two gates in a row is not enough
- Nothing of the plot planned for later missions goes into this public repository before it is played
- The route finder counts a wire as 9 fields: a tap across a long bridge must not lead round the back
- The huge cheering belongs to missions 1 and 3 (`great` in `app.js`)

**Testing:** `node pocket-heist-2/tests/play.mjs` and `node pocket-heist-2/tests/touch.mjs <address>` (browser, touch events) and `node pocket-heist-2/tests/film.mjs <address>` (the film). **Versioning:** `V` in `app.js`, every `?v=` in `index.html`, here and in `README.md`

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

Troll platformer (v3.9.1), vanilla JS without a build step. Deterministic simulation shared by game,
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
