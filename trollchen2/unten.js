// Trollchen 2 - the underworld. Two stages per world have one: whoever falls through the scratched gap (cols) lands there.
// Same format as levels.js; the toilet is the door. Deadly things glow from the start, only ways, walls and scribbles are hidden.
// strich: where the tally of falls is scratched   kritzel: [text, x, y (pixels), size, turn, colour]   horst: he bathes here (column, row of the floor)
(function (root) {
'use strict';
const B = '#'.repeat(18), fill = m => { while (m.length < 24) m.push(B); return m; };
const UNTEN = {
  // Zwei Türen: a gentle first visit
  3: { cols: [10, 11], strich: [84, 99], map: fill(['#########..#######', '#########S.#######', '#########..#######', '#####..........###', '####............##', '###.............##', '###....#####....##', '###....#####....##', '###.............##', '###.............##', '###^^^^.........##', '#######....#######', '#######....#######', '####..........####', '###.........K..###', '##.........###..##', '##..............##', '##.D............##', '#####^^^##########']),
    horst: [14, 18], kritzel: [['HIER IST NICHTS', 226, 92, 17, -.08, 'eye'], ['doch', 268, 111, 16, .1, 'sock'], ['KLO ↓', 84, 296, 22, -.05, 'hint'], ['HORST HAT FREI', 178, 290, 16, .05, 'sky'], ['BITTE NICHT KRATZEN', 84, 178, 15, -.04, 'eye']],
    tips: ['Wo du warst, bleibt es hell. Stacheln leuchten von selbst.', 'Durch das Loch in der Mitte, dann nach links zum Klo.'],
    rules: [{ on: ['near', 'door', 3], do: [[0, 'say', 'Das ist kein Ausgang. Das ist ein Klo.']] }] },
  // Bröselboden: a run over crumbling ground, and the first toilet is taken
  5: { cols: [14, 15], strich: [54, 82], map: fill(['##############..##', '##############S.##', '##############..##', '##..............##', '##..............##', '##..............##', '##...~~~~~~~~~~~##', '##..............##', '##..............##', '##...^^^^^^^^^^^##', '##...#############', '##..............##', '##......K.......##', '##..............##', '##..............##', '##################', '##..............##', '##..............##', '##..............##', '##.D....^^......##']),
    bodies: [{ id: 'f1', k: 'fake', at: [13, 14] }],
    kritzel: [['NICHT TRÖDELN', 150, 100, 19, -.05, 'hint'], ['trägt 1 Gramm', 196, 170, 15, .05, 'eye'], ['KLO →', 96, 250, 20, -.06, 'sky'], ['KLO ←', 200, 360, 20, .05, 'sock']],
    tips: ['Das erste Klo ist immer besetzt.', 'Nach links rennen, unten nach rechts, durch den Boden, wieder nach links.'],
    rules: [{ on: ['near', 'f1', 1.4], do: [[0, 'say', 'Besetzt.'], [0.4, 'set', [11, 15, 5, 1], '.'], [0.4, 'shake', 8]] }, { on: ['near', 'door', 3.6], do: [[0, 'set', [5, 19], '^'], [0.3, 'say', 'Hände waschen nicht vergessen.']] }] },
  // Pfeile: stepping stones have to be found by scratching, scribbled arrows help
  9: { cols: [9, 10], strich: [90, 104], map: fill(['#############..###', '#############S.###', '#############..###', '####............##', '###.............##', '##..............##', '##..........######', '##...#..........##', '##...#..........##', '##...#...##.....##', '##...#..........##', '##...#..........##', '##...###........##', '##...#..........##', '##.K.#...##.....##', '##.###..........##', '##..............##', '##.......##.....##', '##..............##', '##.D............##', '#####^^^^^^^^^^^##']),
    kritzel: [['↙ HIER LANG', 176, 152, 17, -.08, 'hint'], ['DIESER PFEIL STIMMT ↙', 134, 216, 14, .04, 'sky'], ['der auch ↙', 196, 316, 16, -.06, 'eye'], ['KALT →', 236, 352, 17, .06, 'sock'], ['KLO ←', 112, 352, 18, -.05, 'eye']],
    tips: ['Unten sagen alle Pfeile die Wahrheit. Man muss sie nur finden.', 'Stein für Stein nach links unten. Das Klo steht hinter der Mauer.'],
    rules: [{ on: ['time', 1.5], do: [[0, 'say', 'Hier hängen auch Pfeile. Hab ich gehört.']] }] },
  // Einsturz: upstairs everything fell down, so down here everything falls up
  15: { cols: [6, 7], strich: [180, 82], map: fill(['######..##########', '######S.##########', '######..##########', '##..............##', '##..............##', '##...........#####', '##..............##', '##..............##', '##.............K##', '##..............##', '##..............##', '##..............##', '##.......##T....##', '##..............##', '##..............##', '##..............##', '##..............##', '##..............##', '##.......^^.....##', '######TT##########']),
    bodies: [{ id: 'door', k: 'door', at: [14, 4] }],
    kritzel: [['TREPPE ↑', 60, 300, 20, -.06, 'hint'], ['FALLEN GEHT AUCH NACH OBEN', 66, 212, 14, .03, 'eye'], ['bitte festhalten', 220, 330, 15, -.05, 'sock'], ['1. STOCK', 232, 268, 17, .05, 'sky']],
    tips: ['Unten ist hier nur der Anlauf.', 'Zweimal Trampolin bis ganz oben. Danach steht das Klo unten links.'],
    rules: [{ on: ['time', 0.8], do: [[0, 'say', 'Aha. Hier fällt man nach oben.']] }, { on: ['near', 'door', 2], do: [[0, 'voice', 'teleport'], [0, 'tp', 'door', [2, 18]], [0.1, 'set', [12, 5, 4, 1], '.'], [0.1, 'shake', 8], [0.6, 'say', 'Das Klo war schneller unten.']] }] },
  // Beschuss: polite saws in the dark, only their eyes and teeth show
  19: { cols: [8, 9], strich: [54, 122], map: fill(['########..########', '########S.########', '########..########', '##..............##', '##..............##', '##..............##', '##..............##', '##############..##', '##..............##', '##.......K......##', '##..............##', '##..............##', '##..##############', '##..............##', '##..............##', '##..............##', '##............D.##']),
    bodies: [{ id: 's1', k: 'saw', at: [4, 11], shy: 1, mv: { m: 'patrol', to: [12, 11], sp: 7 } }, { id: 's2', k: 'saw', at: [10, 16], shy: 1, mv: { m: 'patrol', to: [5, 16], sp: 8 } }],
    kritzel: [['STEH STILL', 82, 184, 20, -.05, 'hint'], ['DANN STEHEN SIE AUCH', 70, 204, 14, .02, 'eye'], ['FEIERABEND', 176, 96, 19, .06, 'sky'], ['LINKS VOR RECHTS', 130, 292, 15, -.04, 'eye']],
    tips: ['Sie haben genauso viel Angst wie du.', 'Stehen bleiben, schauen, drüberspringen. Dann weiter.'],
    rules: [{ on: ['near', 's1', 4], do: [[0, 'say', 'Da funkelt was. Hoffentlich Schmuck.']] }] },
  // Endgegner: Grumbold landed here as well, and he needs to go
  23: { cols: [8, 11], strich: [240, 204], map: fill(['#########..#######', '#########S.#######', '#########..#######', '##..............##', '##..............##', '##..............##', '##..............##', '##..............##', '##############..##', '##..............##', '##...K..........##', '##..............##', '##......^.......##', '##..##############', '##..............##', '##..............##', '##..............##', '##..............##', '##............D.##']),
    bodies: [{ id: 'boss', k: 'saw', at: [2, 4, 4, 4], skin: 'boss' }],
    kritzel: [['GRUMBOLDS WG', 196, 88, 19, .05, 'sky'], ['RENN', 250, 128, 22, -.06, 'hint'], ['er will nur spielen', 120, 214, 15, .03, 'eye'], ['BITTE ANKLOPFEN', 60, 318, 17, -.04, 'sock']],
    tips: ['Er ist auch nur gefallen. Und er muss auch mal.', 'Rechts runter, links runter. Dann warten, bis er fertig ist.'],
    rules: [{ on: ['time', 0.7], do: [[0, 'chasex', 'boss', 5], [0, 'shake', 5], [0, 'say', 'Grumbold ist auch hier gelandet. Er freut sich.']] }, { on: ['zone', 2, 9, 6, 4], do: [[0, 'tp', 'boss', [12, 9]], [0.5, 'chasex', 'boss', 5]] },
      { on: ['zone', 2, 15, 3, 4], do: [[0, 'tp', 'boss', [8, 15]], [0.2, 'say', 'Besetzt. Grumbold war schneller.'], [1.8, 'go', 'boss', [8, 20], 4], [2, 'say', 'Er lässt dir den Vortritt. Nach sich.']] }] },
  // Dienstbeginn: two service lifts, and the second one finishes work early
  24: { cols: [14, 15], strich: [54, 82], map: fill(['##############..##', '##############S.##', '##############..##', '##..............##', '##..............##', '##..............##', '##..............##', '##.........#######', '##..............##', '##......K.......##', '##..............##', '####............##', '##..............##', '##............D.##', '##...........#####', '##...........#####', '##...........#####', '##...........#####', '##^^^^^^^^^^^#####']),
    bodies: [{ id: 'a', k: 'block', at: [8, 7, 3, 1], mv: { to: [4, 7], sp: 2.5 } }, { id: 'b', k: 'block', at: [4, 11, 3, 1], hide: 1 }],
    kritzel: [['DIENSTAUFZUG', 140, 96, 18, -.05, 'sky'], ['HÖCHSTENS 1 HORST', 186, 206, 15, .04, 'eye'], ['FEIERABEND: GLEICH', 110, 300, 16, -.04, 'hint'], ['nicht runterschauen', 70, 338, 14, .03, 'sock']],
    tips: ['Pünktlich Schluss machen kann hier jeder.', 'Mit dem ersten Brett nach links, mit dem zweiten nach rechts. Abspringen, bevor es fällt.'],
    rules: [{ on: ['zone', 2, 9, 2, 2, 1], do: [[0, 'go', 'b', [12, 11], 3], [0.3, 'say', 'Bitte einsteigen. Der fährt nur einmal.']] }, { on: ['bodyin', 'b', 10, 11, 1, 1], do: [[0, 'say', 'Feierabend.'], [0, 'shake', 4], [0.25, 'drop', 'b']] }] },
  // Großalarm: the guards who fell through the trap door are having their break
  31: { cols: [6, 12], strich: [190, 318], map: fill(['########..########', '########S.########', '########..########', '##..............##', '##..............##', '##..............##', '##..............##', '####..############', '##..............##', '##.........K....##', '##..............##', '##..............##', '############..####', '##..............##', '##..............##', '##..............##', '##.D............##']),
    bodies: [{ id: 'w1', k: 'guard', at: [12, 6], nap: 1, mv: { m: 'guard', to: [14, 6], sp: 2 } }, { id: 'w2', k: 'guard', at: [8, 11], nap: 1, mv: { m: 'guard', to: [6, 11], sp: 2 } }, { id: 'w3', k: 'guard', at: [8, 16], nap: 1, mv: { m: 'guard', to: [10, 16], sp: 2 } }],
    kritzel: [['PAUSENRAUM', 62, 90, 21, -.05, 'sky'], ['PSSST', 226, 88, 19, .08, 'hint'], ['WECKEN VERBOTEN', 62, 188, 15, .03, 'eye'], ['hüpfen auch', 62, 206, 14, -.03, 'sock'], ['noch 5 Minuten', 180, 292, 16, .05, 'eye']],
    tips: ['Gute Wachen schlafen nur in der Pause.', 'Nicht springen, nur laufen. Wer springt, weckt alle drei.'],
    rules: [{ on: ['jump', 1], do: [[0.1, 'wake', 'w1'], [0.1, 'wake', 'w2'], [0.1, 'wake', 'w3'], [0.2, 'say', 'Wer war das? Alle drei schauen dich an.']] }, { on: ['time', 1], do: [[0, 'say', 'Pst. Hier schnarcht jemand. Mehrstimmig.']] }] },
  // Mondsprung: jumping swaps floor and ceiling
  34: { cols: [5, 6], strich: [58, 106], flip: 1, map: fill(['##################', '###S.#############', '###..#############', '##..........^^..##', '##..............##', '##..............##', '##.....^^.......##', '##############..##', '##..^^...^^.....##', '##..............##', '##......K.......##', '##..............##', '##.....^^..^^...##', '##..##############', '##......^^......##', '##..............##', '##..............##', '##...^^.....^.D.##']),
    kritzel: [['UNTEN IST DAS NEUE OBEN', 66, 76, 14, -.03, 'eye'], ['OBEN AUCH', 180, 104, 17, .06, 'sock'], ['MIR IST SCHLECHT', 116, 214, 16, -.05, 'hint'], ['gez. Horst', 186, 232, 14, .04, 'sky'], ['FAST ZU HAUSE', 100, 330, 17, .04, 'eye']],
    tips: ['Hier unten gibt es zwei Böden.', 'Springen wechselt zwischen Boden und Decke. Rechtzeitig, vor den Stacheln.'],
    rules: [{ on: ['jump', 1], do: [[0.1, 'say', 'Noch tiefer? Ach nein. Höher. Tiefer?']] }] },
  // Nachtlicht: belts in the dark, and a light that moves house
  36: { cols: [13, 17], strich: [54, 82], map: fill(['##############..##', '##############S.##', '##############..##', '##..............##', '##..............##', '##......^.......##', '##..))))))))))))##', '##..............##', '##.......K......##', '##..............##', '##........^.....##', '##((((((((((((..##', '##..............##', '##..............##', '##..............##', '##..............##', '##.D............##']),
    kritzel: [['ALLES FLIESST →', 150, 88, 18, -.04, 'sky'], ['ZURÜCK, MARSCH', 60, 186, 17, .05, 'eye'], ['LICHT AN', 60, 276, 18, -.06, 'hint'], ['LICHT AUS', 220, 290, 18, .05, 'sock']],
    tips: ['Wer dem Licht nachläuft, läuft zweimal.', 'Gegen die Bänder springen. Das Klo wechselt am Ende die Seite.'],
    rules: [{ on: ['time', 1], do: [[0, 'say', 'Der Boden will woanders hin als du.']] }, { on: ['near', 'door', 3], do: [[0, 'voice', 'teleport'], [0, 'tp', 'door', [14, 16]], [0.1, 'set', [8, 16, 2, 1], '^'], [0.3, 'say', 'Licht aus. Licht an.']] }] },
  // Gewonnen!: hardly any gravity, until the very last moment
  43: { cols: [14, 16], strich: [250, 110], gm: 0.4, map: fill(['##############..##', '##############S.##', '##############..##', '##....^^^^^^#...##', '##..........#...##', '##..........#...##', '####........#...##', '##..........#...##', '##..........#...##', '##.....K....#...##', '##.....####.#...##', '##..........#...##', '##..........#...##', '##..........#...##', '##..............##', '##..............##', '##..............##', '##......^^......##']),
    bodies: [{ id: 'door', k: 'door', at: [2, 5] }],
    kritzel: [['2. PLATZ', 60, 300, 20, -.05, 'sky'], ['LEICHT GEWONNEN', 96, 176, 16, .04, 'hint'], ['SCHWER VERDIENT', 130, 330, 15, -.03, 'eye'], ['trostpreis: klo', 60, 240, 14, .05, 'sock']],
    tips: ['Wer schwebt, sollte weich landen wollen.', 'In großen Sprüngen nach links oben. Danach steht das Klo rechts unten.'],
    rules: [{ on: ['time', 1], do: [[0, 'say', 'Du schwebst. Muss am Erfolg liegen.']] }, { on: ['near', 'door', 1.8], do: [[0, 'moon', 1], [0, 'voice', 'teleport'], [0, 'tp', 'door', [14, 17]], [0, 'set', [2, 6, 2, 1], '.'], [0.2, 'say', 'Gewonnen. Und schon wieder nicht.']] }] },
  // Ehrlich: upstairs every sign is honest, down here all three toilets lie. So the left one is real.
  45: { cols: [11, 12], strich: [52, 184], map: fill(['##########..######', '##########S.######', '##########..######', '##..............##', '##..............##', '##..K...........##', '##.###..........##', '##..............##', '##......####....##', '##......####....##', '##..............##', '##..............##', '##..............##', '##.D............##']),
    bodies: [{ id: 'f1', k: 'fake', at: [8, 13] }, { id: 'f2', k: 'fake', at: [13, 13] }],
    kritzel: [['ALLE DREI KLOS LÜGEN', 126, 84, 17, -.03, 'hint'], ['HIER NICHT', 48, 214, 15, -.05, 'eye'], ['HIER!', 150, 216, 17, .05, 'eye'], ['HIER!', 254, 214, 17, -.04, 'eye'], ['ganz ehrlich', 168, 152, 14, .03, 'sock']],
    tips: ['Oben stimmt jedes Schild. Rate, wie es unten ist.', 'Alle drei lügen. Welches sagt, dass es nicht das richtige ist?'],
    rules: [{ on: ['time', 1.2], do: [[0, 'say', 'Drei Klos. Eins ist frei.']] },
      { on: ['touch', 'f1'], do: [[0, 'say', 'Besetzt.'], [0.45, 'set', [7, 13, 3, 1], '^']] }, { on: ['touch', 'f2'], do: [[0, 'say', 'Auch besetzt.'], [0.45, 'set', [12, 13, 3, 1], '^']] }] },
};
const backwards = s => s.toLowerCase().split('').reverse().join('').replace(/(^| )(.)/g, (_, a, b) => a + b.toUpperCase());
function init(LEVELS) { for (const i in UNTEN) { const u = UNTEN[i], l = LEVELS[i]; Object.assign(u, { name: backwards(l.name), id: +i, world: l.world, under: 1, bodies: u.bodies || [], signs: [] }); l.unten = u.cols; } return UNTEN; }
const api = { UNTEN, init };
if (typeof module !== 'undefined' && module.exports) { init(require('./levels.js').LEVELS); module.exports = api; } else { init(root.TLevels.LEVELS); root.TUnten = api; }
})(typeof self !== 'undefined' ? self : this);
