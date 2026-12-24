// Balance. Only numbers in this file may be tuned after integration; keep the shapes.
export const lerp = (a, b, t) => a + (b - a) * t;
//               door: 1    2    3    4    5B   6    7    8    9    10B  11   12
export const D = [0, 0.00,0.03,0.07,0.11,0.12,0.13,0.18,0.23,0.28,0.28,0.29,0.35,
//               13   14   15B  16   17   18   19   20B  21   22   23   24B
                 0.41,0.47,0.46,0.46,0.53,0.60,0.67,0.62,0.66,0.75,0.84,0.80];
export const dOf = (door) => (door <= 24 ? D[door] : Math.min(1.10, 0.78 + 0.02 * (door - 25)));
export const speedOf = (d) => 225 * (1 + 0.5 * d);          // u/s
export const shareOf = (d) => Math.min(0.76, lerp(0.24, 0.74, d));   // gap / full double-jump reach
export const gapVar = [0.75, 1.0];                          // gap = reach * share * range(gapVar)
export const gapMin = 44;
export const widthOf = (d) => lerp(1.45, 0.68, Math.min(1, d));      // platform width in seconds of running
export const widthVar = [0.85, 1.2];
export const dyOf = (d) => lerp(24, 84, Math.min(1, d));    // max height change between neighbours
export const Y_RANGE = [-150, 60];
export const hazardsOf = (door) => (door <= 2 ? 0 : Math.min(6, Math.round(0.6 + 5 * dOf(door))));
export const preOf = (d) => lerp(1.0, 0.80, d);             // s of free run before a hazard on its platform
export const postOf = (d) => lerp(0.95, 0.75, d);           // s of free run behind it
export const capDelay = (d) => lerp(1.05, 0.70, d);         // s until a snow cap slides
export const DOOR_SECS = 14;                                // s of course after the threshold
export const THRESH_SECS = 1.9;                             // s of flat safe threshold under the door card
export const CARD_SECS = 1.7;
export const MERCY = 0.85;                                  // d factor after a door with 2+ lost lives, until a clean door
export const REWARD = { goal: 10, boss: 20, lifeEnd: 10, combo10: 5, combo20: 10, umbrella: 3 };
export const BOSS_LIVES = 2;                                // lives gained for a boss (max 9)
export const ITEM_EVERY = 2;                                // one power-up in every 2nd non-boss door
export const POWER = { minze: 6, lametta: 10, magnet: 130 };  // s, s, u
// Weather per chapter: [id, weight]. minDoor below overrides.
export const WEATHER_BAG = {
  1: [['klar', 1], ['schnee', 3], ['nebel', 1], ['grau', 1], ['tau', 1]],
  2: [['niesel', 3], ['nebel', 2], ['schnee', 1], ['grau', 2]],
  3: [['frost', 2], ['eis', 3], ['schnee', 2], ['nebel', 1], ['tau', 1]],
  4: [['sturm', 3], ['frost', 2], ['polar', 1], ['schnee', 1], ['nebel', 1]],
  5: [['klar', 1]],                                         // indoors; the window shows a rolled weather, no gameplay
  6: [['schnee', 1], ['nebel', 1], ['niesel', 1], ['grau', 1], ['eis', 1], ['sturm', 1], ['frost', 1], ['tau', 1], ['polar', 1]],
};
export const WEATHER = {        // harsh: never two harsh doors in a row; v: speed factor; share: gap share factor
  klar:   { harsh: 0, v: 1.00, share: 1.00, minDoor: 1 },
  schnee: { harsh: 0, v: 1.00, share: 1.00, minDoor: 1 },
  nebel:  { harsh: 1, v: 0.92, share: 0.90, minDoor: 2 },
  niesel: { harsh: 0, v: 1.00, share: 1.00, minDoor: 3 },
  grau:   { harsh: 0, v: 1.00, share: 1.00, minDoor: 3 },
  eis:    { harsh: 1, v: 1.00, share: 0.90, minDoor: 11 },
  sturm:  { harsh: 1, v: 1.00, share: 0.90, minDoor: 16 },
  frost:  { harsh: 0, v: 1.00, share: 1.00, minDoor: 6 },
  tau:    { harsh: 0, v: 1.00, share: 0.95, minDoor: 3 },
  polar:  { harsh: 0, v: 1.00, share: 1.00, minDoor: 16 },
};
export const CHALLENGE = {      // chapters where allowed, first door
  bogen:    { ch: [1, 2, 3, 4, 5, 6], min: 1 },
  schubsen: { ch: [1, 2, 4, 5, 6],    min: 2 },
  lawine:   { ch: [1, 3, 4, 6],       min: 3 },
  vogel:    { ch: [1, 3, 4, 6],       min: 4 },
  markise:  { ch: [2, 6],             min: 6 },
  lichter:  { ch: [2, 4, 5, 6],       min: 7 },
  karton:   { ch: [2, 5, 6],          min: 7 },
  naschen:  { ch: [2, 5, 6],          min: 8 },
  punkt:    { ch: [3, 4, 5, 6],       min: 11 },
  gurke:    { ch: [2, 3, 5, 6],       min: 9 },
  zapfen:   { ch: [3, 4, 6],          min: 12 },
  schlitten:{ ch: [3, 6],             min: 12 },
  stapel:   { ch: [2, 5, 6],          min: 9 },
  kerzen:   { ch: [2, 5, 6],          min: 8 },
};
// Doors whose challenge is fixed, so every new element is met first on its own.
export const FIXED = { 1: 'bogen', 2: 'schubsen', 3: 'lawine', 6: 'markise', 11: 'punkt', 21: 'schubsen' };
