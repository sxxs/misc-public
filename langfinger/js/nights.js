// The six nights before the castle, one thing each. In the first four the count gets a piece of his clothes back; she wears one of them at a time, and the one she wears does something.
//   x, y: where the thing waits (metres)   room: where the bat wakes up   show: rooms on the small plan
//   say: the card before the night   done: the card after it   kann: what the thing does while worn   tip: the card when caught
//   man: 'away' he has the night off | 'comes' he is on his way with the thing inside him | 'tea' it lies on the table beside him
//   lever: the lever lies on its shelf   quick: he notices a new light after so many seconds
//   long: a key and a lock of the castle; what was done stays when he catches her   ends: the lock that ends the night   done2: the other lock is open already
export const NIGHTS = [
  { id: 'hut', name: 'Der Hut', room: 'kammer', x: .95, y: 1.85, man: 'away', show: ['kammer'],
    say: 'Fledermäuse haben keine Hände. Dein Schatten schon.', done: 'Der Hut sitzt.', kann: 'Erwischt dich der Hausmeister, nimmt er erst mal nur den Hut.' },
  { id: 'fliege', name: 'Die Fliege', room: 'kammer', x: 7.19, y: 4.77, man: 'away', lever: true, show: ['kammer', 'treppe'],
    say: 'Das Bild oben trägt deine Fliege. Da kommt nur ein Riese ran.', done: 'Fünf Meter Graf mit Fliege.', kann: 'Mit Fliege fliegst du schneller.' },
  { id: 'monokel', name: 'Das Monokel', room: 'kammer', x: .95, y: 1.85, man: 'comes', show: ['kammer', 'treppe'],
    say: 'Der Hausmeister spukt hier und weiß es nicht. Er hat dein Monokel, und er kommt. Schnell nach oben ins Dunkle!', done: 'Scharf.', kann: 'Jetzt siehst du, wo er hinwill.', tip: 'Oben im Dunkeln hätte ich dich nie gefunden.' },
  { id: 'uhr', name: 'Die Uhr', room: 'kammer', x: 10.38, y: 1, man: 'tea', quick: 5, show: ['kammer', 'treppe', 'kueche'],
    say: 'Deine Uhr liegt neben seinem Tee. Er steht nur auf, wenn woanders Licht brennt.', done: 'Höchste Zeit.', kann: 'Der Ring um die Lampe zeigt, wann er sie bemerkt.', tip: 'Ich bleibe sitzen, solange nirgends Licht brennt.' },
  { id: 'mond', name: 'Der Mondschlüssel', room: 'biblio', x: 2.3, y: 4.45, long: true, ends: 'schlossMond', show: ['kammer', 'treppe', 'biblio', 'sarg'],
    say: 'Der erste Schlüssel zum Sarg hängt im Mondlicht, und da wird der Graf blass. Nimmst du ihn, kommt der Hausmeister nachsehen.', done: 'Ein Schloss ist auf.', kann: '' },
  { id: 'stern', name: 'Der Sternschlüssel', room: 'kammer', x: 10.9, y: 1.7, long: true, done2: true, show: ['kammer', 'treppe', 'kueche', 'sarg'],
    say: 'Der zweite Schlüssel hängt in seiner Küche. Solange er dort sitzt, passt er auf.', done: '', kann: '' },
];
export const CASTLE = NIGHTS.length; // the number of the whole house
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
};
