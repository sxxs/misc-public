// Two stages of the trial: ink above, scratchboard below. Same data format as levels.js.
(function (root) {
const E = '..................';
const OBEN = { name: 'Zwei Türen', map: [E, E, E, E, E, E, E, E, E, E, E, E, E,
  '..........K.......', '...###............', E, '.S..............D.',
  '#######........###', '#######........###', '#######........###', '#######........###', '#######........###',
  '#######^^^..^^^###', '##########..######'],
  bodies: [{ id: 'papp', k: 'fake', at: [4, 13] }, { id: 'steg', k: 'block', at: [7, 17, 8, 1], hide: 1 }],
  rules: [{ on: ['touch', 'papp'], do: [[0.25, 'go', 'steg', [7, 17], 4]] }] };
// The toilet is the door. Everything deadly glows from the start, only ways and secrets are hidden.
const UNTEN = { name: 'Nerüt Iewz', map: [
  '#########..#######', '#########S.#######', '#########..#######',
  '#####..........###', '####............##', '###.............##',
  '###....#####....##', '###....#####....##', '###.............##', '###.............##',
  '###^^^^.........##', '#######....#######', '#######....#######',
  '####..........####', '###.........K..###', '##.........###..##', '##..............##',
  '##.D............##', '#####^^^##########', '##################', '##################', '##################', '##################', '##################'],
  bodies: [{ id: 'horst', k: 'deco', at: [13, 17] }], rules: [] };
const api = { OBEN, UNTEN };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WELTEN = api;
})(typeof self !== 'undefined' ? self : this);
