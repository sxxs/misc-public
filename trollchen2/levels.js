// Trollchen 2 - the 48 stages. Pure data: map + bodies + rules. The editor produces the same format.
//
// Map 18 x 24:  # solid   ^ spike (turns towards free space)   ~ crumbles   o invisible   x looks solid, isn't
//               w paper spike (harmless)   g ghost wall (harmless)   T trampoline   ( ) belts   K cookie   S start   D door
// bodies: {id, k:block|saw|spike|door|deco|fake, at:[col,row,w,h], mv:{m,to,sp,fr}, hide, lock, shy, skin, txt}
// signs:  {at, t, alt (text after five falls), post:1 (stands on a pole)}; an arrow at either end shapes the board
// rules:  {on:[condition,...], do:[[delay, action, ...]], need:index, rep:1}
(function (root) {
'use strict';
const COLS = 18, ROWS = 24, E = '.'.repeat(COLS), F = '#'.repeat(COLS);
// M({row: '...'}, floorFrom): missing rows are empty, everything from floorFrom on is solid.
const M = (rows, floor = ROWS) => Array.from({ length: ROWS }, (_, r) => rows[r] || (r >= floor ? F : E));

const WORLDS = [
  { name: 'Probebühne', sub: 'Hier passiert fast nichts.' },
  { name: 'Treppenhaus', sub: 'Es geht aufwärts. Manchmal.' },
  { name: 'Maschinenraum', sub: 'Bitte nicht anfassen.' },
  { name: 'Nachtschicht', sub: 'Die Wachen sind nett. Zueinander.' },
  { name: 'Kopfstand', sub: 'Oben ist auch nur ein Vorschlag.' },
  { name: 'Hinter der Bühne', sub: 'Hier solltest du nicht sein.' },
];

const LEVELS = [
// ===== 1 Probebühne =====================================================
{ name: 'Hallo.', map: M({ 16: '..S.........D.....', 13: '.........K........' }, 17),
  signs: [{ at: [6, 14.3], t: 'TÜR (MEISTENS) →', post: 1 }],
  rules: [
    { on: ['near', 'door', 2.4], do: [[0, 'voice', 'teleport'], [0, 'go', 'door', [8, 11], 15], [0.36, 'go', 'door', [3, 16], 15]] },
    { on: ['near', 'door', 1.7], need: 0, do: [[0, 'say', 'Na gut. Ausnahmsweise.']] },
  ] },
{ name: 'Lücke', map: M({ 16: '.S..............D.', 17: '#######...########', 18: '#######...########', 19: '######.........###', 20: '######K....##..###', 21: '######.....##..###' }, 22),
  signs: [{ at: [4, 14.3], t: 'LÜCKE BLEIBT, WO SIE IST', post: 1 }],
  rules: [
    { on: ['zone', 7, 10, 2, 7], do: [[0, 'set', [10, 17, 3, 2], '.'], [0, 'set', [7, 17, 3, 2], '#'], [0.1, 'voice', 'bridge']] },
    { on: ['zone', 6, 20, 9, 2], need: 0, do: [[0.5, 'say', 'Die Lücke ist mitgekommen. Sie mag dich.']] },
  ] },
{ name: 'Pop-up', map: M({ 12: '.......K..........', 14: '......###.........', 16: '.S...............D' }, 17),
  signs: [{ at: [13, 13.6], t: 'STACHELFREI SEIT 0 TAGEN', alt: 'DER REKORD HÄLT. 0 TAGE.', post: 1 }],
  rules: [
    { on: ['zone', 4, 0, 14, 24], do: [[0, 'set', [2, 16], '^']] },
    { on: ['zone', 7, 0, 11, 24], do: [[0, 'set', [4, 16, 2, 1], '^'], [0.2, 'say', 'Daneben. Mit Absicht.']] },
    { on: ['zone', 9, 0, 9, 24], do: [[0, 'set', [6, 16, 2, 1], '^']] },
    { on: ['zone', 11, 0, 7, 24], do: [[0, 'voice', 'spike'], [0, 'set', [14, 16, 2, 1], '^']] },
  ] },
{ name: 'Zwei Türen', map: M({ 16: '.S..............D.', 17: '#########......###', 18: '#########......###', 19: '#########......###', 20: '#########......###', 21: '#########.K....###', 22: '#########TTTTTT###' }, 23),
  bodies: [{ id: 'papp', k: 'fake', at: [7, 16], skin: 'card' }, { id: 'steg', k: 'block', at: [9, 17, 6, 1], hide: 1, skin: 'plank' }],
  signs: [{ at: [8, 13.6], t: 'BEIDE TÜREN SIND ECHT', post: 1 }],
  rules: [{ on: ['touch', 'papp'], do: [[0, 'voice', 'teleport'], [0.25, 'go', 'steg', [9, 17], 4], [1, 'say', 'Pappe. Aber stabil.']] }] },
{ name: 'Abkürzung', map: M({ 5: '..((((((((((((((..', 6: '...............#..', 7: '...............#..', 8: '...............#..', 9: '...............#..', 10: '...............#..', 11: '.........K.....#..', 12: '...............#..', 13: '...............#..', 14: '.S.......^..^.D#..', 15: '######..########..', 16: '######..########..', 17: '######..########..', 18: '######............', 19: '######............', 20: '######............', 21: '################..', 22: '################..' }, 23),
  bodies: [{ id: 'lift', k: 'block', at: [16, 21, 2, 1], skin: 'lift' }],
  signs: [{ at: [8, 19], t: 'ABKÜRZUNG →' }],
  rules: [
    { on: ['zone', 16, 18, 2, 3], rep: 1, do: [[0.25, 'go', 'lift', [16, 5], 11], [0.4, 'say', 'Kurz ist sie ja.']] },
    { on: ['zone', 0, 6, 6, 9], rep: 1, do: [[0, 'go', 'lift', [16, 21], 12]] },
  ] },
{ name: 'Bröselboden', map: M({ 6: '........K.........', 9: '.S................', 10: '###~~~~~~~~~~~~###', 11: '###............###', 19: '..................' }, 20),
  bodies: [{ id: 'fata', k: 'fake', at: [16, 9] }, { id: 'door', k: 'door', at: [2, 19], hide: 1 }],
  signs: [{ at: [2, 7.5], t: 'TRÄGT BIS 3 GRAMM', post: 1 }],
  rules: [
    { on: ['touch', 'fata'], do: [[0, 'voice', 'fade'], [0.4, 'set', [12, 10, 6, 2], '.'], [0.4, 'shake', 6]] },
    { on: ['zone', 0, 14, 18, 6], do: [[0.3, 'go', 'door', [2, 19], 9], [0.4, 'say', 'Runter war richtig. Verrät dir nur keiner.']] },
  ] },
{ name: 'Nicht drücken!', map: M({ 7: '...............K..', 10: '..............###.', 11: '.........###......', 14: '....###...........', 16: '.S..............D.' }, 17),
  bodies: [{ id: 'door', k: 'door', at: [16, 16], lock: 1 }, { id: 'knopf', k: 'deco', at: [10, 10], skin: 'button' }],
  signs: [{ at: [10, 8], t: 'NICHT DRÜCKEN!' }],
  rules: [
    { on: ['touch', 'knopf'], do: [[0, 'press', 'knopf'], [0.1, 'shake', 10], [0.1, 'say', 'Was steht da? WAS STEHT DA?'], [1.4, 'unlock', 'door'], [1.6, 'say', 'Gut. War der Türöffner.']] },
    { on: ['touch', 'door'], do: [[0, 'say', 'Zu. Frag nicht, warum.']] },
  ] },
{ name: 'Türsteher', map: M({ 13: '......K...........', 16: '.S........^...D...' }, 17),
  signs: [{ at: [3, 14.3], t: 'EINLASS NUR ZU FUSS', alt: 'GEHEN. NICHT HÜPFEN.', post: 1 }],
  rules: [
    { on: ['air'], rep: 1, do: [[0, 'go', 'door', [14, 11], 22]] },
    { on: ['ground'], rep: 1, do: [[0.1, 'go', 'door', [14, 16], 16]] },
    { on: ['jump', 3], do: [[0, 'say', 'Du springst, sie springt. Fällt dir was auf?']] },
  ] },

// ===== 2 Treppenhaus ====================================================
{ name: 'Aufzug', map: M({ 0: '..^^^.............', 9: '................D.', 10: '......############', 15: '................K.', 16: '..............####', 18: '..........###.....', 20: '........S.........', 21: '##...#############', 22: '##...#############' }, 23),
  bodies: [{ id: 'lift', k: 'block', at: [2, 21, 3, 1], skin: 'lift' }],
  signs: [{ at: [6, 8], t: 'TÜR →' }],
  rules: [
    { on: ['zone', 2, 19, 3, 2, 1], do: [[0.3, 'patrol', 'lift', [2, 1], 5]] },
    { on: ['zone', 2, 4, 3, 4], do: [[0, 'say', 'Aussteigen wäre vorhin gewesen.']] },
  ] },
{ name: 'Pfeile', map: M({ 2: '........S.........', 4: '##...########...##', 5: '##...########...##', 6: '##^^^###.........#', 7: '########.........#', 9: '#................#', 10: '#...##########...#', 11: '#...##########...#', 12: '#.........####^^^#', 13: '#.........########', 15: '#................#', 16: '##...########...##', 17: '##...########...##', 18: '##www########...##', 19: '##...########...##', 20: '#K....D##.......##', 21: '#######.########.#' }, 21),
  bodies: [{ id: 'p1', k: 'deco', at: [8, 3], skin: 'arrow', txt: '→' }, { id: 'p2', k: 'deco', at: [8, 9], skin: 'arrow', txt: '←' }, { id: 'p3', k: 'deco', at: [8, 15], skin: 'arrow', txt: '→' }],
  rules: [{ on: ['zone', 13, 16, 3, 2], do: [[0, 'set', [13, 20, 3, 1], '^'], [0.1, 'say', 'Der Pfeil hatte einen schlechten Tag.']] }] },
{ name: 'Gipfel', map: M({ 2: '...............D..', 3: '...........#####..', 6: '......####........', 7: 'K.................', 8: '##................', 9: '..####............', 12: '.......####.......', 15: '..####............', 18: '.......####.......', 20: '..S...............' }, 21),
  signs: [{ at: [14, 18.6], t: 'AUSSICHT: MÄSSIG ↑', post: 1 }],
  rules: [{ on: ['near', 'door', 2.2], do: [[0, 'voice', 'teleport'], [0, 'set', [15, 3], '.'], [0.05, 'drop', 'door'], [1.3, 'say', 'Unten wäre sie auch gewesen. Vorher.']] }] },
{ name: 'Durchsichtig', map: M({ 8: '................D.', 9: '.............#####', 11: 'K.................', 12: '..ooo..ooo..xxx...', 15: '..ooo...xxx.......', 18: '...xxx.ooo........', 20: '.S................' }, 21),
  signs: [{ at: [13, 18.6], t: 'BITTE NICHT DURCHSCHAUEN', post: 1 }],
  rules: [
    { on: ['zone', 3, 17, 3, 2], do: [[0, 'say', 'Sah stabil aus, oder?']] },
    { on: ['zone', 7, 17, 3, 1, 1], do: [[0, 'say', 'Da ist nichts. Du stehst drauf.']] },
  ] },
{ name: 'Kopfnuss', map: M({ 11: '...############...', 14: '................K.', 16: '.S...^....^......D' }, 17),
  signs: [{ at: [9, 8.9], t: 'HELMPFLICHT ENDET HIER', post: 1 }],
  rules: [
    { on: ['zone', 3, 13, 2, 4], do: [[0, 'set', [4, 12, 3, 1], '^'], [0.1, 'say', 'Kurz tippen. Nicht feiern.']] },
    { on: ['zone', 8, 13, 2, 4], do: [[0, 'set', [9, 12, 4, 1], '^']] },
  ] },
{ name: 'Müdes Trampolin', map: M({ 8: '......#####.......', 9: '......^^^^^.......', 10: '................D.', 11: '............######', 13: '..K...............', 20: '..S...............' }, 21),
  bodies: [{ id: 'spr', k: 'deco', at: [8, 20], skin: 'spring' }],
  signs: [{ at: [12, 18.6], t: 'BITTE NICHT WECKEN', post: 1 }],
  rules: [
    { on: ['zone', 8, 20, 1, 1, 1], do: [[0, 'kick', null, -9], [0, 'press', 'spr'], [0.2, 'say', 'Gähn.']] },
    { on: ['zone', 8, 20, 1, 1, 1], need: 0, do: [[0, 'kick', null, -14], [0, 'press', 'spr'], [0.2, 'say', 'Es wird langsam wach.']] },
    { on: ['zone', 8, 20, 1, 1, 1], need: 1, rep: 1, do: [[0, 'kick', null, -31], [0, 'press', 'spr'], [0, 'shake', 5]] },
  ] },
{ name: 'Der Klotz', map: M({ 11: '.............K....', 14: '................D.', 15: '............######', 16: '............######', 17: '............######', 18: '............######', 19: '............######', 20: '.S..........######' }, 21),
  bodies: [{ id: 'klotz', k: 'block', at: [7, 3, 3, 3], skin: 'crusher' }],
  signs: [{ at: [4, 18.3], t: 'HIER FÄLLT NIE WAS RUNTER', alt: 'FAST NIE.', post: 1 }],
  rules: [
    { on: ['zone', 6, 16, 5, 5], do: [[0.05, 'drop', 'klotz'], [0, 'voice', 'move'], [1.2, 'say', 'Daneben. Jetzt ist er eine Treppe.']] },
  ] },
{ name: 'Einsturz', boss: 1, map: M({ 3: '.S................', 4: F, 8: '^^^^^^^...........', 9: F, 13: '........^^^^^^^^^^', 14: F, 18: '^^^^^^^^^^......K.', 19: F, 22: '...............D..' }, 23),
  signs: [{ at: [11, 2], t: 'TREPPE →' }],
  rules: [
    { on: ['zone', 12, 0, 6, 4], do: [[0, 'shake', 8], [0, 'say', 'Die Treppe ist heute etwas direkter.'], [0.7, 'set', [0, 4, 18, 1], '.'], [2.2, 'shake', 8], [2.4, 'set', [0, 8, 18, 2], '.'], [4, 'shake', 8], [4.2, 'set', [0, 13, 18, 2], '.'], [6, 'shake', 8], [6.2, 'set', [0, 18, 18, 2], '.']] },
  ] },

// ===== 3 Maschinenraum ==================================================
{ name: 'Höfliche Säge', map: M({ 12: '........K.........', 16: '.S..............D.' }, 17),
  bodies: [{ id: 's', k: 'saw', at: [5, 16], shy: 1, mv: { m: 'patrol', to: [13, 16], sp: 6 } }],
  signs: [{ at: [11, 14.3], t: 'RECHTS VOR LINKS', post: 1 }],
  rules: [
    { on: ['idle', 2.5], do: [[0, 'say', 'Nach dir.']] },
    { on: ['idle', 5], do: [[0, 'say', 'Nein, wirklich. Nach dir.']] },
  ] },
{ name: 'Verfolger', map: M({ 5: '.............#####', 6: '.............#....', 7: '.............#....', 8: '.............#....', 9: '.............#....', 10: '.............#....', 11: '......K......#....', 12: '.............#....', 13: '.............#....', 14: '.............#....', 15: '.....##......#....', 16: '.............#....', 17: '.............#....', 18: '........###..#....', 19: '.............#....', 20: '..S..........#..D.' }, 21),
  bodies: [{ id: 's', k: 'saw', at: [0, 20], hide: 1 }],
  signs: [{ at: [4, 18.5], t: 'TÜR? SÄGE FRAGEN', alt: 'SÄGE KANN WÄNDE', post: 1 }],
  rules: [
    { on: ['zone', 6, 0, 12, 24], do: [[0, 'chasex', 's', 4], [0, 'voice', 'move']] },
    { on: ['bodyin', 's', 13, 20, 1, 1], do: [[0, 'set', [13, 15, 1, 6], '.'], [0, 'shake', 6], [0.2, 'say', 'Danke fürs Mitbringen der Säge.']] },
  ] },
{ name: 'Laufband', map: M({ 13: '.............K....', 16: '.S......D.........', 17: '((((((((((((((((((' }, 18),
  signs: [{ at: [4, 14.3], t: 'HEUTE GELAUFEN: 0 M', post: 1 }],
  rules: [
    { on: ['near', 'door', 3], do: [[0, 'go', 'door', [19, 16], 10], [0, 'voice', 'teleport'], [2.2, 'tp', 'door', [-2, 16]], [2.25, 'wrap', 'door', [20, 16], 9, [-2, 16]], [3.4, 'say', 'Lauf ruhig. Sie kommt sowieso wieder vorbei.']] },
  ] },
{ name: 'Beschuss', map: M({ 13: '.........K........', 16: '.S..............D.', 17: '####..........####', 18: '####..........####', 19: '####..........####' , 20: '####..........####', 21: '####..........####', 22: '####^^^^^^^^^^####' }, 23),
  bodies: [
    { id: 'b1', k: 'block', at: [6, 17, 2, 1], skin: 'bullet', mv: { m: 'wrap', to: [2, 17], sp: 2.5, fr: [14, 17] } },
    { id: 'b2', k: 'block', at: [10, 17, 2, 1], skin: 'bullet', mv: { m: 'wrap', to: [2, 17], sp: 2.5, fr: [14, 17] } },
    { id: 'b3', k: 'block', at: [14, 17, 2, 1], skin: 'bullet', mv: { m: 'wrap', to: [2, 17], sp: 2.5, fr: [14, 17] } }],
  signs: [{ at: [2, 14.3], t: 'BADEN VERBOTEN', alt: 'SAISONKARTE? KASSE.', post: 1 }],
  rules: [{ on: ['time', 0.6], do: [[0, 'say', 'Achtung, Beschuss! Oder Gehweg.']] }] },
{ name: 'Countdown', map: M({ 12: '........K.........', 16: '.S..............D.' }, 17),
  bodies: [{ id: 'door', k: 'door', at: [16, 16], lock: 1 }, { id: 'uhr', k: 'deco', at: [15, 12, 3, 2], skin: 'clock', txt: '5' },
    { id: 's1', k: 'saw', at: [4, 16], mv: { to: [9, 16], sp: 8 } }, { id: 's2', k: 'saw', at: [14, 16], mv: { to: [9, 16], sp: 9 } }],
  signs: [{ at: [4, 14.3], t: 'KEINE PANIK. ODER DOCH.', post: 1 }],
  rules: [{ on: ['time', 1], do: [[0, 'txt', 'uhr', '4'], [0, 'say', 'Schnell! Die Uhr läuft!'], [1, 'txt', 'uhr', '3'], [2, 'txt', 'uhr', '2'], [3, 'txt', 'uhr', '1'], [4, 'txt', 'uhr', '0'], [4, 'unlock', 'door'], [4, 'hide', 's1'], [4.1, 'hide', 's2'], [4.4, 'say', 'Ach so. Bei null geht sie auf.']] }] },
{ name: 'Zwilling', map: M({ 10: '.....K............', 13: '........S.......D.', 14: F, 15: '#................#', 19: '#................#', 20: '#................#' }, 21),
  bodies: [{ id: 'door', k: 'door', at: [16, 13], lock: 1 }, { id: 'zwil', k: 'deco', at: [8, 20], skin: 'twin', mv: { m: 'mirror' } }, { id: 'knopf', k: 'deco', at: [15, 20], skin: 'button' }],
  signs: [{ at: [6, 17.8], t: 'KEIN ZWILLINGSRABATT', post: 1 }],
  rules: [
    { on: ['bodyin', 'zwil', 15, 20, 1, 1], do: [[0, 'press', 'knopf'], [0.1, 'unlock', 'door'], [0.2, 'say', 'Teamarbeit. Mit dir selbst.']] },
    { on: ['touch', 'door'], do: [[0, 'say', 'Zu. Frag mal unten.']] },
  ] },
{ name: 'Die Wand', map: M({ 6: F, 7: F, 16: '....S.............', 17: '##########..######', 18: '##########..######', 19: '##########K.######' }, 20),
  bodies: [{ id: 'wand', k: 'spike', at: [-3, 8, 2, 9], skin: 'wall' }, { id: 'door', k: 'door', at: [-7, 16] }],
  signs: [{ at: [12, 13.7], t: 'WÄNDE BITTE NICHT REIZEN', alt: 'DIE WAND FÜHRT', post: 1 }],
  rules: [
    { on: ['time', 0.7], do: [[0, 'go', 'wand', [15, 8], 4], [0, 'go', 'door', [11, 16], 4], [0, 'voice', 'move'], [0, 'shake', 4]] },
    { on: ['zone', 10, 18, 2, 2], do: [[0.8, 'say', 'Sie hat die Tür hintendran. Wie praktisch.']] },
  ] },
{ name: 'Endgegner', boss: 1, map: M({ 13: '..K...............', 16: '.S..............D.', 17: '######........####', 18: '######........####', 19: '######........####', 20: '######........####', 21: '######........####', 22: '######........####', 23: '######........####' }),
  bodies: [{ id: 'boss', k: 'saw', at: [14, 13, 4, 4], skin: 'boss' }, { id: 'hp', k: 'block', at: [5, 1, 10, 1], skin: 'hp', txt: 'GRUMBOLD DER SCHRECKLICHE' }],
  signs: [{ at: [3, 14.6], t: 'BITTE NICHT FÜTTERN', post: 1 }],
  rules: [
    { on: ['zone', 3, 0, 15, 24], do: [[0, 'shake', 8], [0, 'say', 'Das ist Grumbold. Er ist unbesiegbar.'], [1.4, 'go', 'boss', [9, 13], 5], [2.4, 'drop', 'boss'], [3.4, 'shake', 12], [3.5, 'say', 'Er hat die Grube vergessen.'], [4.6, 'drop', 'hp']] },
  ] },

// ===== 4 Nachtschicht (guards) ==========================================
{ name: 'Dienstbeginn', map: M({ 11: '........K.........', 14: '......####........', 16: '.S..............D.' }, 17),
  bodies: [{ id: 'w', k: 'guard', at: [9, 16], mv: { m: 'guard', to: [14, 16], sp: 2.5 } }],
  signs: [{ at: [2, 14.6], t: 'HORST SIEHT ALLES', post: 1 }],
  rules: [{ on: ['near', 'w', 4], do: [[0.5, 'say', 'Das ist Horst. Horst nimmt seinen Beruf ernst.']] }] },
{ name: 'Dienstausweis', map: M({ 12: '.....K............', 13: '..................', 14: '....###...........', 16: '......S.........D.' }, 17),
  bodies: [{ id: 'door', k: 'door', at: [16, 16], lock: 1 }, { id: 'knopf', k: 'deco', at: [2, 16], skin: 'button' }, { id: 'w', k: 'guard', at: [11, 16], mv: { m: 'guard', to: [14, 16], sp: 2.5 } }],
  signs: [{ at: [2, 13], t: 'NUR PERSONAL' }],
  rules: [
    { on: ['touch', 'knopf'], do: [[0, 'say', 'Kannst du lesen? Nur Personal.']] },
    { on: ['bodyin', 'w', 2, 16, 1, 1], do: [[0, 'press', 'knopf'], [0.1, 'unlock', 'door'], [0.3, 'say', 'Horst hat aufgemacht. Danke, Horst.']] },
  ] },
{ name: 'Schlafmütze', map: M({ 13: '......K...........', 16: '.S.............D..' }, 17),
  bodies: [{ id: 'w', k: 'guard', at: [9, 16], nap: 1, mv: { m: 'guard', to: [8, 16], sp: 2.5 } }],
  signs: [{ at: [6, 10], t: 'PSSST!' }],
  rules: [
    { on: ['jump', 1], do: [[0.1, 'wake', 'w'], [0.2, 'say', 'Toll. Jetzt ist er wach.']] },
    { on: ['near', 'door', 3], do: [[0, 'wake', 'w'], [0, 'shake', 4], [0.1, 'say', 'Knaaarz. Die Tür war das.']] },
  ] },
{ name: 'Räuberleiter', map: M({ 10: '........K.........', 11: '................D.', 12: '............######', 13: '............######', 14: '............######', 15: '............######', 16: '.S..........######' }, 17),
  bodies: [{ id: 'w', k: 'guard', at: [6, 16], mv: { m: 'guard', to: [10, 16], sp: 2 } }],
  signs: [{ at: [3, 14.3], t: 'LEITER BEIM WACHMANN', alt: 'DIE LEITER HEISST HORST', post: 1 }],
  rules: [{ on: ['zone', 12, 9, 6, 3], do: [[0, 'say', 'Horst sagt nichts. Horst sieht Sterne.']] }] },
{ name: 'Angsthase', map: M({ 4: '.S................', 5: '##############....', 8: '........K.........', 10: '................##', 11: '....##############', 16: '................D.' }, 17),
  bodies: [{ id: 'w1', k: 'guard', at: [9, 4], mv: { m: 'guard', to: [12, 4], sp: 2.5 } }, { id: 'w2', k: 'guard', at: [7, 10], mv: { m: 'guard', to: [12, 10], sp: 2.5 } }, { id: 'w3', k: 'guard', at: [8, 16], shy: 1, mv: { m: 'guard', to: [12, 16], sp: 2 } }],
  signs: [{ at: [2, 14.3], t: 'WIR STELLEN EIN', post: 1 }],
  rules: [{ on: ['zone', 0, 14, 18, 3, 1], do: [[0.6, 'say', 'Der da hat Angst vor dir. Sein erster Tag.']] }] },
{ name: 'Stromausfall', map: M({ 5: '................D.', 6: '............######', 9: '........####......', 10: '...K..............', 12: '....####..........', 15: '..........###.....', 18: '......###.........', 20: '.S................' }, 21),
  bodies: [{ id: 'w1', k: 'guard', at: [7, 20], mv: { m: 'guard', to: [14, 20], sp: 3 } }, { id: 'w2', k: 'guard', at: [12, 5], mv: { m: 'guard', to: [14, 5], sp: 1.5 } }],
  signs: [{ at: [3, 18.6], t: 'LICHT? MORGEN.', post: 1 }],
  rules: [{ on: ['time', 1.2], do: [[0, 'dark', 1], [0.4, 'say', 'Strom ist weg. Horst nicht.']] }] },
{ name: 'Bewachte Tür', map: M({ 13: '...........K......', 14: '##................', 15: '#.................', 16: '..#....S..........', 17: '##################' }, 17),
  bodies: [{ id: 'door', k: 'door', at: [0, 16], skin: 'card' }, { id: 'gold', k: 'fake', at: [16, 16] }, { id: 'w', k: 'guard', at: [12, 16], mv: { m: 'guard', to: [15, 16], sp: 3 } }],
  signs: [{ at: [13, 11], t: 'STRENG BEWACHTE TÜR →' }],
  rules: [{ on: ['touch', 'gold'], do: [[0, 'voice', 'teleport'], [0.3, 'say', 'Attrappe. Mit echtem Wachdienst.']] }, { on: ['zone', 0, 15, 2, 2], do: [[0, 'say', 'Hinten links. Da schaut nie jemand.']] }] },
{ name: 'Großalarm', boss: 1, map: M({ 13: '..K...............', 16: '...S............D.', 17: '##################', 18: '######.......#####', 19: '######.......#####', 20: '######.......#####', 21: '######.......#####', 22: '######.......#####', 23: '######.......#####' }),
  bodies: [{ id: 'door', k: 'door', at: [16, 16], lock: 1 }, { id: 'knopf', k: 'deco', at: [1, 16], skin: 'button' },
    { id: 'w1', k: 'guard', at: [11, 16], mv: { m: 'guard', to: [14, 16], sp: 3 } }, { id: 'w2', k: 'guard', at: [13, 16], mv: { m: 'guard', to: [15, 16], sp: 3 } }, { id: 'w3', k: 'guard', at: [15, 16], mv: { m: 'guard', to: [14, 16], sp: 3 } }],
  signs: [{ at: [1, 13], t: 'FALLTÜR' }],
  rules: [
    { on: ['time', 0.5], do: [[0, 'shake', 6], [0, 'say', 'Alarm! Horst hat Kollegen.']] },
    { on: ['touch', 'knopf'], rep: 1, do: [[0, 'press', 'knopf'], [0, 'set', [6, 17, 7, 1], '.'], [0, 'shake', 6], [0.4, 'unlock', 'door'], [2, 'set', [6, 17, 7, 1], '#']] },
  ] },

// ===== 5 Kopfstand ======================================================
{ name: 'Verkehrt', map: M({ 13: '.............K....', 16: '.S...^......^...D.' }, 17),
  bodies: [{ id: 'linie', k: 'deco', at: [9, 5, 1, 12], skin: 'line' }],
  signs: [{ at: [4, 14.3], t: 'GEISTERFAHRER WILLKOMMEN', alt: 'FAHRSCHULE: NEBENAN', post: 1 }],
  rules: [
    { on: ['time', 0], do: [[0, 'ctl', -1], [0.2, 'voice', 'flip']] },
    { on: ['zone', 9, 0, 9, 24], do: [[0, 'ctl', 1], [0.2, 'say', 'Wieder normal. Du hattest dich gerade gewöhnt.']] },
  ] },
{ name: 'Kipp', flip: 1, map: M({ 5: F, 6: F, 7: F, 8: '............#.....', 9: '............#.....', 10: '............#.....', 11: '.......#....#.....', 12: '.......#..K.#.....', 13: '.......#..........', 14: '.......#..........', 15: '.......#..........', 16: '.S.....#........D.' }, 17),
  signs: [{ at: [3, 14.3], t: 'OBEN: SIEHE UNTEN', post: 1 }],
  rules: [{ on: ['jump', 1], do: [[0.1, 'say', 'Springen heißt hier umziehen.']] }] },
{ name: 'Mondsprung', map: M({ 8: '........#########.', 9: '........^^^^^^^^^.', 13: '................K.', 16: '.S...............D', 17: '#####..###....####', 18: '#####..###....####', 19: '#####..###....####', 20: '#####..###....####', 21: '#####..###....####', 22: '#####..###....####', 23: '#####..###....####' }),
  signs: [{ at: [2, 14.3], t: 'TIEFE: JA', alt: 'TIEFE: BEKANNT', post: 1 }],
  rules: [{ on: ['zone', 7, 0, 11, 24], do: [[0, 'moon', 0.4], [0.1, 'say', 'Die Schwerkraft macht kurz Pause.']] }] },
{ name: 'Nichts tun', map: M({ 14: '....K.............', 16: '..S............D..' }, 17),
  signs: [{ at: [9, 14.3], t: 'WARTESCHLANGE: 1 PERSON', alt: 'BITTE WEITER WARTEN', post: 1 }],
  rules: [
    { on: ['near', 'door', 5], do: [[0, 'voice', 'teleport'], [0, 'go', 'door', [15, 6], 22], [0.6, 'say', 'Du bist ihr zu aufdringlich.']] },
    { on: ['idle', 3], do: [[0, 'chase', 'door', 4], [0, 'say', 'Siehst du. Geht doch.']] },
  ] },
{ name: 'Nachtlicht', map: M({ 8: '..............D...', 9: '............####..', 11: '.K.....####.......', 14: '..####............', 16: '........S.........' }, 17),
  bodies: [{ id: 'angel', k: 'fake', at: [16, 16], hide: 1, skin: 'lure' }],
  signs: [{ at: [12, 14.3], t: 'FOLGE DEM LICHT →', alt: 'LICHT IST AUCH NUR LICHT', post: 1 }],
  rules: [
    { on: ['time', 1.6], do: [[0, 'dark', 1], [0.6, 'go', 'angel', [16, 16], 1], [0.8, 'say', 'Oh. Da leuchtet ja eine Tür.']] },
    { on: ['near', 'angel', 2.2], do: [[0, 'set', [13, 17, 5, 7], '.'], [0, 'shake', 6]] },
  ] },
{ name: 'Rechts zu', wrap: 1, map: M({ 4: '...........##.....', 5: '...........##.....', 6: '...........##.....', 7: '...........##.....', 8: '...........##.....', 9: '...........##.....', 10: '...........##.....', 11: '...........##.....', 12: '...........##.....', 13: '........K..##.....', 14: '...........##.....', 15: '...........##.....', 16: '.....S.....##.D...', 0: '...........##.....', 1: '...........##.....', 2: '...........##.....', 3: '...........##.....' }, 17),
  signs: [{ at: [7, 10], t: 'GESPERRT' }],
  rules: [
    { on: ['zone', 9, 0, 2, 24], do: [[0, 'say', 'Tja. Rechts ist zu.']] },
    { on: ['zone', 16, 0, 2, 24], do: [[0, 'say', 'Die Bühne ist rund. Wusste ich auch nicht.']] },
  ] },
{ name: 'Schon wieder', map: M({ 13: '.........K........', 16: '....S....^........' }, 17),
  bodies: [{ id: 'door', k: 'door', at: [1, 16], lock: 1 }, { id: 'kreis', k: 'deco', at: [16, 16], skin: 'door' }, { id: 'zahl', k: 'deco', at: [8, 9, 3, 2], skin: 'clock', txt: '1' }],
  signs: [{ at: [11, 14.3], t: 'DIESMAL ANDERS →', post: 1 }],
  rules: [
    { on: ['touch', 'kreis'], do: [[0, 'tpp', [4, 16]], [0, 'txt', 'zahl', '2'], [0.3, 'say', 'Kommt dir das bekannt vor?']] },
    { on: ['touch', 'kreis'], need: 0, rep: 1, do: [[0, 'tpp', [4, 16]], [0, 'txt', 'zahl', '3'], [0.2, 'unlock', 'door'], [0.3, 'say', 'Vorne raus geht nicht. Und hinten?']] },
  ] },
{ name: 'Vier Viertel', boss: 1, map: M({ 5: F, 6: F, 7: F, 8: '.....^......^^....', 12: '.........K........', 16: '.S.^....^^......D.' }, 17),
  bodies: [{ id: 'takt', k: 'deco', at: [8, 2, 2, 2], skin: 'clock', txt: '♩' }],
  signs: [{ at: [6, 14.3], t: 'BITTE IM TAKT STOLPERN', alt: 'TAKTGEFÜHL AUSVERKAUFT', post: 1 }],
  rules: [{ on: ['time', 0], do: [].concat(...Array.from({ length: 40 }, (_, i) => i + 1).filter(t => t % 4).map(t => [[t, 'grav'], [t, 'txt', 'takt', String(t % 4)]]), Array.from({ length: 10 }, (_, i) => [i * 4 + 4, 'txt', 'takt', '…']), [[4.1, 'say', 'Pause. Steht so in den Noten.']]) }] },

// ===== 6 Hinter der Bühne ===============================================
{ name: 'Hallo. (2)', map: M({ 16: '..S.........D.....', 13: '.........K........' }, 17),
  signs: [{ at: [6, 14.3], t: 'TÜR. EINFACH TÜR. →', post: 1 }],
  rules: [
    { on: ['idle', 2], do: [[0, 'say', 'Worauf wartest du?']] },
    { on: ['near', 'door', 2.4], do: [[0, 'say', 'Was? Ist nur eine Tür.']] },
  ] },
{ name: 'Pause', map: M({ 5: '...........####...', 12: '.....K............', 13: '......#...........', 16: '.S..............D.' }, 17),
  bodies: [{ id: 'sym', k: 'deco', at: [6, 13], skin: 'pause' },
    { id: 's1', k: 'spike', at: [10, 11, 1, 5], skin: 'press', mv: { to: [10, 12], sp: 9 } }, { id: 's2', k: 'spike', at: [12, 12, 1, 5], skin: 'press', mv: { to: [12, 11], sp: 9 } }, { id: 's3', k: 'spike', at: [14, 11, 1, 5], skin: 'press', mv: { to: [14, 12], sp: 9 } }],
  signs: [{ at: [3, 14.6], t: 'PAUSE GEHT IMMER VOR', post: 1 }],
  rules: [{ on: ['bonk', 6, 13], do: [[0, 'press', 'sym'], [0, 'pause'], [0.5, 'pause'], [0.5, 'go', 's1', [10, 5], 6], [0.5, 'go', 's2', [12, 5], 6], [0.5, 'go', 's3', [14, 5], 6], [0.6, 'say', 'Pause! Die Maschinen holen sich Kaffee.']] }] },
{ name: 'Titel', map: M({ 9: '................D.', 10: '...............###', 11: '...............###', 12: '...............###', 13: '...............###', 14: '...............###', 15: '...............###', 16: '...............###', 17: '...............###', 18: '...K...........###', 19: '...............###', 20: '.S.............###' }, 21),
  bodies: 'TITEL'.split('').map((t, i) => ({ id: 't' + i, k: 'block', at: [3 + i * 2.4, 2, 2, 2], skin: 'letter', txt: t })),
  signs: [{ at: [8, 18.5], t: 'NICHT AM TITEL RÜTTELN', post: 1 }],
  rules: [{ on: ['zone', 13, 0, 2, 24], do: [[0, 'shake', 5], [0.1, 'say', 'Hoppla. Der hing nicht richtig fest.'], [0.2, 'go', 't0', [2, 19], 14], [0.35, 'go', 't1', [5, 17], 14], [0.5, 'go', 't2', [8, 15], 14], [0.65, 'go', 't3', [10.5, 13], 14], [0.8, 'go', 't4', [12.5, 11], 14]] }] },
{ name: 'Gewonnen!', map: M({ 13: '.....K............', 14: '...............D..', 15: '..............####', 20: '.S................' }, 21),
  bodies: [{ id: 'papp', k: 'fake', at: [15, 20] }, { id: 'tafel', k: 'block', at: [2, -5, 11, 3], hide: 1, skin: 'panel', txt: 'GEWONNEN!' }],
  signs: [{ at: [9, 18.5], t: 'SIEGEREHRUNG →', post: 1 }],
  rules: [{ on: ['touch', 'papp'], do: [[0, 'fakewin'], [0.2, 'go', 'tafel', [2, 18], 22], [2.2, 'say', 'Schöne Tafel. Trägt sogar.']] }] },
{ name: 'Jenseits', map: M({ 9: '..............####', 0: '............##....', 1: '............##....', 2: '............##....', 3: '............##....', 4: '............##....', 5: '............##....', 6: '............##....', 7: '............##....', 8: '............##....', 10: '............##....', 11: '............##....', 12: '............##....', 13: '........K...##....', 14: '............##....', 15: '............##....', 16: '.S....www...##..D.' }, 17),
  signs: [{ at: [3, 14.3], t: 'JENSEITS: GERADEAUS →', post: 1 }],
  rules: [{ on: ['zone', 6, 15, 3, 2], do: [[0, 'ghostmode'], [0.1, 'set', [12, 0, 2, 9], 'g'], [0.1, 'set', [12, 10, 2, 7], 'g'], [0.1, 'set', [12, 9, 2, 1], 'g'], [0.8, 'say', 'Oh. Na ja, als Geist kommt man auch voran.']] }] },
{ name: 'Ehrlich', map: M({ 2: '.................K', 5: '.S................', 6: '##########oooooo##', 7: '##########......##', 12: 'D................^', 13: '#####oooo#########' , 14: '#####....#########', 11: '..................' }, 24),
  signs: [{ at: [4, 2.6], t: 'Da vorne ist eine Brücke.' }, { at: [4, 3.4], t: 'Ehrlich.' }, { at: [11, 9], t: 'Rechts kommt ein Stachel.' }, { at: [3.5, 9.8], t: 'Noch eine Brücke. Ehrlich.' }],
  rules: [
    { on: ['zone', 10, 4, 6, 2, 1], do: [[0, 'say', 'Ich lüge nie. Fast nie.']] },
    { on: ['zone', 16, 5, 2, 1, 1], do: [[0.4, 'set', [16, 6, 2, 2], '.']] },
    { on: ['zone', 14, 9, 4, 4, 1], do: [[0, 'set', [14, 12], '^']] },
  ] },
{ name: 'Klassentreffen', map: M({ 2: 'K.................', 5: '.S................', 6: '###############...', 12: '..................', 13: '...###############', 14: '...###############', 19: '..................' }, 20),
  bodies: [{ id: 'knopf', k: 'deco', at: [8, 5], skin: 'button' }, { id: 'shiny', k: 'fake', at: [8, 19] }, { id: 'door', k: 'door', at: [15, 19], skin: 'card' }],
  signs: [{ at: [8, 3], t: 'NICHT DRÜCKEN!' }, { at: [8, 10.5], t: '← ABKÜRZUNG' }],
  rules: [
    { on: ['touch', 'knopf'], do: [[0, 'press', 'knopf'], [0.1, 'say', 'Diesmal war es ernst gemeint.'], [0.2, 'set', [5, 5, 3, 1], '^'], [0.2, 'set', [9, 5, 3, 1], '^']] },
    { on: ['zone', 0, 13, 3, 3], do: [[0.2, 'say', 'Ja, diesmal stimmt das Schild.']] },
    { on: ['near', 'shiny', 2], do: [[0.1, 'set', [6, 19, 1, 1], '^'], [0.1, 'set', [10, 19, 1, 1], '^']] },
    { on: ['touch', 'shiny'], do: [[0, 'voice', 'teleport']] },
  ] },
{ name: 'Die letzte Tür', boss: 1, map: M({ 5: '.S....^...........', 6: '##########~~~~##..', 9: '....K.............', 12: '..................', 13: '...###############', 19: '................D.' }, 20),
  bodies: [{ id: 's', k: 'saw', at: [4, 12], mv: { to: [13, 12], sp: 5 } }],
  signs: [{ at: [6, 17.3], t: 'AUSGANG. WIRKLICH. →', post: 1 }],
  rules: [
    { on: ['zone', 3, 16, 15, 4, 1], do: [[0, 'chase', 'door', 5], [0, 'shake', 6], [0.1, 'say', 'LAUF!'], [2, 'say', 'Oder bleib stehen. Sie will dich nur reinlassen.']] },
  ] },
];
LEVELS.forEach((l, i) => { l.world = i >> 3; l.id = i; });

const api = { WORLDS, LEVELS, M };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TLevels = api;
})(typeof self !== 'undefined' ? self : this);
