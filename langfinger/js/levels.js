// Rooms. Wall: x 0 to 8.4 from left to right, y up from the floor. Things on the floor: x, z (0 = wall, 8 = lamp).
// value: what a piece brings if it stays as large as it hangs on the wall. torch.path: [x, y, seconds of rest].
const schrank = [[-.5, .5, 1.75]], staender = [[-.34, .34, 2.05]];
export const LEVELS = [
  { name: 'Die Krone', paper: 0, says: 'Zieh. Dein Schatten ist länger als du.', guard: { x: 6.7, sleeps: true }, items: [{ kind: 'krone', x: 4.6, y: 6.2, w: 1.7, value: 900 }], best: 1 },
  { name: 'Klein greifen, groß tragen', paper: 1, says: 'Ein kleiner Schatten trägt große Beute.', guard: { x: 6.9 }, torch: { r: 1.45, speed: 1.5, path: [[6.9, 6.6, .6], [4.2, 8.2, .3], [2.4, 5.4, .5], [4.6, 3.6, .3]] },
    items: [{ kind: 'diamant', x: 3.2, y: 4.7, w: 1.5, value: 1200 }, { kind: 'vase', x: 6.6, y: 6.1, w: 1.15, tall: 1.5, value: 800 }] },
  { name: 'Hinter dem Schrank', paper: 2, says: 'Schatten im Schatten sieht keiner.', guard: { x: 7.1 }, torch: { r: 1.75, speed: 2.1, path: [[1.6, 4.4, .2], [4.4, 3.1, .2], [7.0, 4.6, .3], [4.4, 7.4, .2]] }, things: [{ kind: 'schrank', x: 4.35, z: 4.4, r: .5, shape: schrank }],
    items: [{ kind: 'krone', x: 7.0, y: 5.4, w: 1.5, value: 900 }, { kind: 'diamant', x: 4.3, y: 7.7, w: 1.4, value: 1200 }, { kind: 'ente', x: 2.5, y: 5.6, w: 1.2, value: 300 }] },
  { name: 'Der Schlüssel', paper: 3, says: 'Der Schlüssel passt. Wenn er groß genug ist.', guard: { x: 1.9 }, torch: { r: 1.5, speed: 1.6, path: [[2.6, 3.4, .4], [6.6, 3.6, .5], [6.2, 7.4, .3], [2.4, 7.2, .4]] },
    items: [{ kind: 'schluessel', x: 6.9, y: 4.0, w: .62, tall: 2.1 }, { kind: 'diamant', x: 3.9, y: 7.0, w: 1.9, value: 3000, hidden: true }], lock: { x: 3.9, y: 7.0, size: 1.25 } },
  { name: 'Die Katze', paper: 4, says: 'Wer groß sein will, hält sich eine Katze.', guard: { x: 7.0 }, torch: { r: 1.7, speed: 2.0, path: [[2.2, 3.4, .2], [6.4, 3.2, .3], [6.6, 7.2, .5], [2.6, 7.8, .4]] }, cat: { z: 6.55, from: 3.45, to: 4.9, speed: .27, rest: 1.4 },
    items: [{ kind: 'vase', x: 3.0, y: 4.6, w: 1.0, tall: 1.5, value: 800 }, { kind: 'krone', x: 5.2, y: 5.2, w: 1.4, value: 900 }, { kind: 'diamant', x: 6.5, y: 7.3, w: 1.5, value: 1600 }] },
];
