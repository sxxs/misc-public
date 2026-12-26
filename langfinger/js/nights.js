// The five short nights before the castle. Each one teaches a single thing, and each one gives the count a piece of his clothes back.
//   item: where it waits (metres)   room: where the bat wakes up   show: rooms on the small plan
//   man: 'away' he has the night off | 'comes' he is on his way with the item in his pocket | 'tea' he sits in the kitchen
//   lever: the lever lies on its shelf   quick: he notices a new light after so many seconds
export const NIGHTS = [
  { id: 'hut', name: 'Der Hut', room: 'kammer', x: .95, y: 1.85, man: 'away', show: ['kammer'],
    say: 'Fledermäuse haben keine Hände. Dein Schatten schon.', done: 'Der Hut sitzt.' },
  { id: 'fliege', name: 'Die Fliege', room: 'kammer', x: 7.19, y: 4.77, man: 'away', lever: true, show: ['kammer', 'treppe'],
    say: 'Das Bild oben trägt deine Fliege. Da kommt nur ein Riese ran.', done: 'Fünf Meter Graf mit Fliege.' },
  { id: 'monokel', name: 'Das Monokel', room: 'kammer', x: .95, y: 1.85, man: 'comes', show: ['kammer', 'treppe'],
    say: 'Der Hausmeister hat dein Monokel, und er kommt. Schnell nach oben ins Dunkle!', done: 'Jetzt siehst du ihn zuerst.', tip: 'Oben im Dunkeln hätte ich dich nie gefunden.' },
  { id: 'uhr', name: 'Die Uhr', room: 'kammer', x: 10.38, y: 1, man: 'tea', quick: 5, show: ['kammer', 'treppe', 'kueche'],
    say: 'Deine Uhr liegt auf seinem Tisch. Er steht nur auf, wenn woanders Licht brennt.', done: 'Höchste Zeit.', tip: 'Ich bleibe sitzen, solange nirgends Licht brennt.' },
  { id: 'rose', name: 'Die Rose', room: 'biblio', x: 2.3, y: 4.45, man: 'away', show: ['biblio'],
    say: 'Mondlicht macht den Grafen blass, und blasse Hände halten nichts.', done: 'Fertig angezogen.' },
];
export const CASTLE = NIGHTS.length; // the number of the whole house
const V = '#7854be', Y = '#ffcd28', R = '#d63c30', G = '#1e826e', C = '#fff1cf', K = '#090818', O = '#b07a10';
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
  rose: { rim: 'M-3 5L-2 24H2L3 14Q12 14 14 6Q8 4 4 7Q13 3 12 -6Q13 -16 3 -17Q-8 -19 -12 -9Q-14 2 -3 5Z', at: [-.092, .262], s: .36, rot: -.25,
    parts: [['M-2 4L-2 24H2L2 4Z', G], ['M2 14Q12 15 14 6Q6 4 2 11Z', G], ['M12 -6Q13 -16 3 -17Q-8 -19 -12 -9Q-14 3 -2 6Q12 5 12 -6Z', R], ['M-6 -8Q-2 -14 4 -10Q7 -5 1 -3Q-4 -3 -2 -7M-9 -3Q-3 3 6 0', '#8e1f1c', 1.8]] },
};
