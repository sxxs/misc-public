// Trollchen 2 - the underworld. Only one stage per world has one: whoever falls through the scratched gap (cols) lands there.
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
  // Pfeile: stepping stones have to be found by scratching, scribbled arrows help
  9: { cols: [9, 10], strich: [90, 104], map: fill(['#############..###', '#############S.###', '#############..###', '####............##', '###.............##', '##..............##', '##..........######', '##...#..........##', '##...#..........##', '##...#...##.....##', '##...#..........##', '##...#..........##', '##...###........##', '##...#..........##', '##.K.#...##.....##', '##.###..........##', '##..............##', '##.......##.....##', '##..............##', '##.D............##', '#####^^^^^^^^^^^##']),
    kritzel: [['↙ HIER LANG', 176, 152, 17, -.08, 'hint'], ['DIESER PFEIL STIMMT ↙', 134, 216, 14, .04, 'sky'], ['der auch ↙', 196, 316, 16, -.06, 'eye'], ['KALT →', 236, 352, 17, .06, 'sock'], ['KLO ←', 112, 352, 18, -.05, 'eye']],
    tips: ['Unten sagen alle Pfeile die Wahrheit. Man muss sie nur finden.', 'Stein für Stein nach links unten. Das Klo steht hinter der Mauer.'],
    rules: [{ on: ['time', 1.5], do: [[0, 'say', 'Hier hängen auch Pfeile. Hab ich gehört.']] }] },
  // Beschuss: polite saws in the dark, only their eyes and teeth show
  19: { cols: [8, 9], strich: [54, 122], map: fill(['########..########', '########S.########', '########..########', '##..............##', '##..............##', '##..............##', '##..............##', '##############..##', '##..............##', '##.......K......##', '##..............##', '##..............##', '##..##############', '##..............##', '##..............##', '##..............##', '##............D.##']),
    bodies: [{ id: 's1', k: 'saw', at: [4, 11], shy: 1, mv: { m: 'patrol', to: [12, 11], sp: 7 } }, { id: 's2', k: 'saw', at: [10, 16], shy: 1, mv: { m: 'patrol', to: [5, 16], sp: 8 } }],
    kritzel: [['STEH STILL', 82, 184, 20, -.05, 'hint'], ['DANN STEHEN SIE AUCH', 70, 204, 14, .02, 'eye'], ['FEIERABEND', 176, 96, 19, .06, 'sky'], ['LINKS VOR RECHTS', 130, 292, 15, -.04, 'eye']],
    tips: ['Sie haben genauso viel Angst wie du.', 'Stehen bleiben, schauen, drüberspringen. Dann weiter.'],
    rules: [{ on: ['near', 's1', 4], do: [[0, 'say', 'Da funkelt was. Hoffentlich Schmuck.']] }] },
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
