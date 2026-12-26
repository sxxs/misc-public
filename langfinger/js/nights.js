// The nights as data. In all of them the ghost carries the light behind his back and the count steals in it (rules: sim.js). Every night brings one new thing.
//   way: [x, y of his floor, seconds he stays, what he does there]; start: where he begins; first: s until he falls silent for the first time
//   back: what hangs on his back, one after the other   x: behind him, y: above his floor (m)
//   house: what stands in the house; only when his light comes by it can be reached. after: what is needed first, lock: this key turns in it and stays
//   need: s of pulling   warn: s from the end of the whistle to the turn   fake: how often he only sneezes   twice: how often he looks again at once
//   once: what the first silence is about ('fake', 'twice'), so that everybody meets what is new
//   calm, slip: other values than in RULE (sim.js)
//   say, tip: the card before the night   done: the card after it
const STERN = { id: 'stern', x: .3, y: .92, need: 3 }, CAP = { id: 'muetze', x: .1, y: 1.56, need: 3.6 }, MOND = { id: 'mond', x: 2.3, y: 4.45, need: 3 };
const L_STERN = { id: 'schlossStern', x: 8.8, y: 4.3, need: 1.8, lock: 'stern', after: ['stern'] }, L_MOND = { id: 'schlossMond', x: 9.3, y: 4.3, need: 1.8, lock: 'mond', after: ['mond'] }, LID = { id: 'sarg', x: 9.82, y: 3.95, need: 2.4 };
export const NIGHTS = [
  { id: 'hut', name: 'Der Hut', warn: 1.6, first: 2.4, calm: [2, 2.8], slip: .05, fake: 0, twice: 0, start: { x: 1.7, y: 0, dir: 1 }, way: [[7, 0], [1.2, 0]],
    back: [{ id: 'hut', x: .02, y: 1.95, need: 6.4 }], house: [],
    say: 'Du warst hundert Jahre weg. Jetzt trägt der Hausmeister deinen Hut.', tip: 'Solange er pfeift, klau. Wird er still: raus aus dem Licht!', done: 'Der Hut sitzt.' },
  { id: 'fliege', name: 'Die Fliege', warn: 1.35, first: 2.6, once: 'fake', fake: .4, twice: 0, start: { x: 1.7, y: 0, dir: 1 }, way: [[10.8, 0], [1.2, 0]],
    back: [{ id: 'keks', x: .3, y: .95, need: 4.2 }, { id: 'fliege', x: .42, y: .5, need: 4.2 }], house: [],
    say: 'Deine Fliege hängt tief an seinem Gürtel. Dafür musst du klein sein.', tip: 'Er hat Schnupfen: Bei „Ha…“ muss er nur niesen.', done: 'Fledermaus mit Fliege.' },
  { id: 'monokel', name: 'Das Monokel', warn: 1.25, first: 2.6, once: 'twice', fake: .15, twice: .55, start: { x: 3, y: 0, dir: 1 }, way: [[4.6, 0], [7.4, 3.2], [11, 3.2], [7.4, 3.2], [4.6, 0], [1.2, 0]],
    back: [{ id: 'loeffel', x: .4, y: .5, need: 3 }, { id: 'socke', x: .3, y: .95, need: 3 }, { id: 'monokel', x: .3, y: 1.15, need: 4 }], house: [],
    say: 'Er hat dein Monokel und guckt jetzt gern zweimal hin.', tip: 'Warte, bis er wieder pfeift.', done: 'Endlich wieder scharf sehen.' },
  { id: 'uhr', name: 'Die Uhr', warn: 1.2, first: 2.6, fake: .2, twice: .2, start: { x: 5.6, y: 0, dir: 1 }, way: [[11.4, 0], [9.7, 0, 8, 'tea'], [2.6, 0], [11.4, 0]],
    back: [{ id: 'keks', x: .3, y: .95, need: 3 }, { id: 'socke', x: .4, y: .5, need: 3 }], house: [{ id: 'uhr', x: 10.38, y: .85, need: 4 }],
    say: 'Deine Uhr liegt in der Küche neben seinem Tee.', tip: 'Klauen kannst du nur, wo sein Licht ist. Geh mit ihm mit.', done: 'Höchste Zeit.' },
  { id: 'mond', name: 'Der Mondschlüssel', warn: 1.15, first: 2.6, fake: .2, twice: .25, start: { x: 6, y: 3.2, dir: -1 }, way: [[1.2, 3.2, 7, 'dust'], [10.4, 3.2, 7, 'dust']],
    back: [{ id: 'socke', x: .4, y: .5, need: 3 }, { id: 'loeffel', x: .3, y: .95, need: 3 }, { id: 'keks', x: .3, y: 1.15, need: 3.4 }], house: [MOND, L_MOND], lid: true,
    say: 'Der Mondschlüssel hängt oben in der Bibliothek, das Schloss dazu am Sarg.', tip: 'Beim Staubwischen bleibt er eine Weile stehen.', done: 'Ein Schloss ist auf.' },
  { id: 'stern', name: 'Der Sternschlüssel', warn: 1.1, first: 2.6, fake: .2, twice: .25, start: { x: 9.7, y: 0, dir: -1, rest: 5, what: 'tea' }, way: [[4.6, 0], [7.4, 3.2], [10.4, 3.2, 8, 'dust'], [7.4, 3.2], [4.6, 0], [11.4, 0], [9.7, 0, 5, 'tea']],
    back: [STERN, { id: 'loeffel', x: .4, y: .5, need: 3 }, CAP], house: [L_STERN, { ...LID, after: ['schlossStern'] }], open: ['schlossMond'],
    say: 'Den Sternschlüssel trägt er selbst. Hol ihn dir, schließ auf und zieh den Deckel weg.', tip: 'Er merkt immer, wenn ihm etwas fehlt.', done: '' },
];
export const CASTLE = { id: 'schloss', name: 'Das ganze Schloss', warn: 1.2, first: 2.6, fake: .2, twice: .2, start: { x: 1.7, y: 0, dir: 1 }, way: [[11.4, 0], [9.7, 0, 5, 'tea'], [4.6, 0], [7.4, 3.2], [10.4, 3.2, 7, 'dust'], [1.2, 3.2, 7, 'dust'], [10.4, 3.2, 7, 'dust'], [7.4, 3.2], [4.6, 0], [1.2, 0]],
  back: [{ id: 'socke', x: .4, y: .5, need: 2.6 }, STERN, { id: 'keks', x: .4, y: .5, need: 3 }, CAP], house: [MOND, L_MOND, L_STERN, { ...LID, after: ['schlossMond', 'schlossStern'] }],
  say: 'Kaum schläfst du, schließt er wieder ab.', tip: 'Jede Nacht passt er besser auf.', done: '' };
const V = '#7854be', Y = '#ffcd28', R = '#d63c30', C = '#fff1cf', K = '#090818', O = '#b07a10';
/** The clothes, 100 units = 1 m, y down. rim: what gets the ink line and the light rim. parts: [path, fill] or [path, stroke, width].
 *  at: place on the count in his own units (head = 0,0, floor = .92), s: size there, rot */
export const CLOTHES = {
  hut: { rim: 'M-12 7L-14 -17Q0 -21 14 -17L12 7Q18 7 22 4Q21 13 0 14Q-21 13 -22 4Q-18 7 -12 7Z', at: [.012, -.165], s: .52, rot: .1,
    parts: [['M-12 7L-14 -17Q0 -21 14 -17L12 7Q18 7 22 4Q21 13 0 14Q-21 13 -22 4Q-18 7 -12 7Z', V], ['M-12.7 -1Q0 3 12.7 -1L12 7Q0 10.500 -12 7Z', R], ['M-9.500 -14L-8.500 -4', '#b9a0ea', 2.2]] },
  fliege: { rim: 'M-3 -3L-19 -12Q-22 0 -19 12L-3 4H3L19 12Q22 0 19 -12L3 -3Z', at: [0, .158], s: .36, rot: 0,
    parts: [['M-3 -3L-19 -12Q-22 0 -19 12L-3 4H3L19 12Q22 0 19 -12L3 -3Z', R], ['M-5 -5.500H5V6H-5Z', '#f0705a'], ['M-7 -1L-15 -5M-7 2L-15 5M7 -1L15 -5M7 2L15 5', '#8e1f1c', 1.4]] },
  monokel: { rim: 'M-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0', at: [.041, -.022], s: .36, rot: 0,
    parts: [['M-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0', 'rgba(190,222,245,.4)'], ['M-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0', Y, 4], ['M-5 -6Q-1 -8.500 3 -7', '#ffffff', 1.8], ['M10 6Q19 12 14 22Q11 27 16 31', K, 5], ['M10 6Q19 12 14 22Q11 27 16 31', Y, 2.2]] },
  uhr: { rim: 'M-4 -17H4V-12A13 13 0 1 1 -4 -12Z', at: [.052, .4], s: .34, rot: .12,
    parts: [['M-4 -17H4V-12A13 13 0 1 1 -4 -12Z', Y], ['M-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', C], ['M0 -6V0L4.500 2.500', K, 2.2]], chain: 'M0 -17Q-14 -12 -26 -34' },
  // things of the ghost, taken along for the fun of it
  keks: { rim: 'M-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0', parts: [['M-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0', '#d99a4e'], ['M-7 -6h.1M5 -8h.1M8 3h.1M-3 3h.1M-8 6h.1M2 10h.1', '#6b3a1c', 5]] },
  loeffel: { rim: 'M-7 -14Q-7 -24 0 -24Q7 -24 7 -14Q7 -6 2 -4L3 22H-3L-2 -4Q-7 -6 -7 -14Z', parts: [['M-7 -14Q-7 -24 0 -24Q7 -24 7 -14Q7 -6 2 -4L3 22H-3L-2 -4Q-7 -6 -7 -14Z', '#cfd6ea'], ['M-3 -17Q-3 -21 0 -21', '#ffffff', 2]] },
  socke: { rim: 'M-9 -20H7V4L17 11Q19 20 10 20H0Q-9 18 -9 6Z', parts: [['M-9 -20H7V4L17 11Q19 20 10 20H0Q-9 18 -9 6Z', '#e07a5a'], ['M-9 -11H7M-9 -3H7', C, 4], ['M10 9Q8 14 11 19', '#8e3a2a', 2]] },
};
