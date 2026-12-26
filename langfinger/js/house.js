// The house as data, in metres: x to the right, y up, z out of the back wall (z = 0).
export const HOUSE = {
  w: 12, h: 6.2,
  rooms: [
    { id: 'kammer', name: 'Kammer', x0: 0, x1: 4, y0: 0, y1: 3 },
    { id: 'treppe', name: 'Treppenhaus', x0: 4, x1: 8, y0: 0, y1: 6.2 },
    { id: 'kueche', name: 'Küche', x0: 8, x1: 12, y0: 0, y1: 3 },
    { id: 'biblio', name: 'Bibliothek', x0: 0, x1: 4, y0: 3.2, y1: 6.2 },
    { id: 'sarg', name: 'Sargkammer', x0: 8, x1: 12, y0: 3.2, y1: 6.2 },
  ],
  // partitions: planes x = c with their openings
  walls: [{ x: 4, open: [[0, 2.2], [3.2, 5.4]] }, { x: 8, open: [[0, 2.2], [3.2, 5.4]] }],
  slab: { y0: 3, y1: 3.2, hole: [4, 8] }, // ceiling between the storeys, open in the stairwell
  stairs: { x0: 4.6, y0: 0, x1: 7.4, y1: 3.2, landing: 3.2 }, // drawn as two lines, stops no light
  lamps: [{ x: 2, y: 2.7 }, { x: 10, y: 2.7 }, { x: 6, y: 5.9, big: true }, { x: 2.6, y: 5.9 }], // they do not burn any more: the only light is his
  board: [{ x: 10.9, y: 1.7 }, { x: 11.2, y: 1.7 }, { x: 11.5, y: 1.7 }], // key board in the kitchen: whatever the caretaker finds ends up here
  shelf: { x0: .5, x1: 1.4, y: 1.7 },
  coffin: { x0: 8.7, x1: 10.7, y0: 3.2, y1: 4.7 },
  moon: { y0: 4.3, y1: 5.55 }, // window in the left outer wall
  chair: { x: 9.6 },
};
