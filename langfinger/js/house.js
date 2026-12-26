// The house as data, in metres: x to the right, y up, z out of the back wall (z = 0). A later level editor writes objects like this one.
export const HOUSE = {
  w: 12, h: 6.2, depth: 3.2,
  rooms: [
    { id: 'kammer', name: 'Kammer', x0: 0, x1: 4, y0: 0, y1: 3 },
    { id: 'treppe', name: 'Treppenhaus', x0: 4, x1: 8, y0: 0, y1: 6.2 },
    { id: 'kueche', name: 'Küche', x0: 8, x1: 12, y0: 0, y1: 3 },
    { id: 'biblio', name: 'Bibliothek', x0: 0, x1: 4, y0: 3.2, y1: 6.2 },
    { id: 'sarg', name: 'Sargkammer', x0: 8, x1: 12, y0: 3.2, y1: 6.2 },
  ],
  // partitions: planes x = c; light, bat, arm and count pass where z <= doorZ and y lies in one of the openings
  walls: [{ x: 4, open: [[0, 2.2], [3.2, 5.4]] }, { x: 8, open: [[0, 2.2], [3.2, 5.4]] }], doorZ: 1.4,
  slab: { y0: 3, y1: 3.2, hole: [4, 8] }, // ceiling between the storeys, open in the stairwell
  stairs: { x0: 4.6, y0: 0, x1: 7.4, y1: 3.2, landing: 3.2 }, // drawn as two lines, stops no light
  lamps: [ // bulb, candela, switch: a knob on a cord, or a lever box on the wall
    { id: 'kammer', x: 2, y: 2.7, z: 2.4, cd: 64, knob: { x: 2.25, y: 2.2 } },
    { id: 'kueche', x: 10, y: 2.7, z: 2.4, cd: 32, knob: { x: 10.25, y: 2.2 } },
    { id: 'leuchter', x: 6, y: 5.9, z: 2.4, cd: 160, box: 'kasten' },
    { id: 'biblio', x: 2.6, y: 5.9, z: 2.4, cd: 64, knob: { x: 2.85, y: 5.4 } },
  ],
  things: [
    { id: 'hebel', x: .95, y: 1.85, fits: 'kasten' },
    { id: 'stern', x: 10.9, y: 1.7, fits: 'schlossStern' },
    { id: 'mond', x: 2.3, y: 4.45, fits: 'schlossMond' },
  ],
  locks: [
    { id: 'kasten', x: 4.9, y: 1.2, thing: 'hebel', lamp: 'leuchter' },
    { id: 'schlossStern', x: 8.8, y: 4.3, thing: 'stern', hold: .8 },
    { id: 'schlossMond', x: 9.3, y: 4.3, thing: 'mond', hold: .8 },
  ],
  // H1 and H4: one lamp alone may hold there, and the chandelier outshines the kitchen lamp (test/solve.mjs, part licht)
  hooks: [{ id: 'H1', x: 7, y: 1.5 }, { id: 'H2', x: 4.4, y: 4.3 }, { id: 'H3', x: 7.6, y: 4.4 }, { id: 'H4', x: 7.4, y: 1.5 }],
  board: [{ x: 10.9, y: 1.7 }, { x: 11.2, y: 1.7 }, { x: 11.5, y: 1.7 }], // key board in the kitchen: whatever the caretaker finds ends up here
  shelf: { x0: .5, x1: 1.4, y: 1.7 },
  cart: { x: .1, w: .9, h: 1.9, d: .5, floor: 3.2, max: 1.35, grip: { dx: .1, dy: .6 } }, // grip: right edge + dx, floor + dy
  coffin: { x0: 8.7, x1: 10.7, y0: 3.2, y1: 4.7 },
  moon: { z0: 1.5, z1: 2.75, y0: 4.3, y1: 5.55, slope: .35, floor: 3.2, lux: 12, period: 24, cloud: [18, 22] }, // window in the left outer wall, direction (1, -slope, -1)
  chair: { x: 9.6 },
};
