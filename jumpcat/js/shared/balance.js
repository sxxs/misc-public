// Balance. Only numbers in this file may be tuned after integration; keep the shapes.
export const lerp = (a, b, t) => a + (b - a) * t;
//               door: 1    2    3    4    5B   6    7    8    9    10B  11   12
export const D = [0, 0.00,0.03,0.07,0.11,0.12,0.13,0.18,0.23,0.28,0.28,0.29,0.35,
//               13   14   15B  16   17   18   19   20B  21   22   23   24B
                 0.46,0.53,0.46,0.57,0.66,0.74,0.83,0.62,0.90,0.97,1.05,0.80];
export const dOf = (door) => (door <= 24 ? D[door] : Math.min(1.60, 0.78 + 0.0235 * (door - 25)));
export const SPEED_MAX = 399;                               // still 0.95 s look-ahead on a 480 u view
export const speedOf = (d) => Math.min(SPEED_MAX, 225 * (1 + 0.5 * d));   // u/s
export const shareOf = (d) => Math.min(0.76, lerp(0.24, 0.74, d));   // gap / full double-jump reach
export const gapVar = [0.75, 1.0];                          // gap = reach * share * range(gapVar)
export const gapMin = 44;
export const widthOf = (d) => lerp(1.45, 0.68, Math.min(1, d));      // platform width in seconds of running
export const widthVar = [0.85, 1.2];
export const dyOf = (d) => lerp(24, 84, Math.min(1, d));    // max height change between neighbours
export const Y_RANGE = [-150, 60];
// From chapter 3 (d > 0.28) difficulty grows by combinations, not by raw speed.
const late = (d) => Math.max(0, d - 0.28);
// Heat: a player who keeps her lives gets a harder game, one who loses them gets it back.
export const HEAT = { up: 0.10, down: 0.10, max: 0.60, from: 2, doors: 14, stack: 0.45 };  // doors: how far ahead heat feels; stack: s of extra candle width per unit
export const D_MAX = 1.60;
export const hardOf = (door, heat = 0) => {
  const h = door + Math.round(heat * HEAT.doors);
  return door <= 24 ? Math.min(24, h) : h;
};
export const hazardsOf = (door, heat = 0) => {
  if (door <= 2) return 0;
  const hard = hardOf(door, heat);
  const base = Math.round(3 + 5 * Math.min(D_MAX, Math.max(0, dOf(door) + heat)));
  return hard <= 10 ? Math.min(6, base) : Math.min(10, base + Math.round((hard - 10) * 0.4));
};
export const preOf = (d) => Math.max(0.55, lerp(1.0, 0.80, Math.min(d, 0.28)) - 0.6 * late(d));    // s of free run before a hazard on its platform
export const postOf = (d) => Math.max(0.65, lerp(0.95, 0.75, Math.min(d, 0.28)) - 0.3 * late(d));  // s of free run behind it
// s from landing until a snow cap has crumbled away under her; she has to jump early
export const capDelay = (door) => (door <= 5 ? 0.65 : door <= 10 ? 0.50 : door <= 19 ? 0.42 : 0.36);
export const CAP_REST = 0.40;                               // s of running the cap is longer than that: running on never works
export const pairOf = (door) => (door <= 3 ? 0 : Math.min(0.95, 0.35 + (door - 4) * 0.04));       // chance of a second hazard on a platform
// chance that a hazard rolls towards her; in the endless part candle rows take over
export const waveOf = (door) => (door <= 10 ? 0 : door <= 24 ? Math.min(0.30, 0.15 + (door - 10) * 0.015) : 0.04);
// widest candle stack a door may hold, in seconds of running (the jump over it lasts about 0.63 s)
export const stackOf = (door, heat = 0) => {
  const base = door <= 2 ? 0 : door <= 10 ? lerp(0.38, 0.45, (door - 3) / 7) : door <= 24 ? lerp(0.45, 0.49, (door - 11) / 13) : 0.49 + (door - 24) * 0.002;
  // the hottest runs get a slightly tighter jump still; from door 20 on a touch more for everyone
  const cap = 0.515 + 0.01 * Math.max(0, Math.min(1, (heat - 0.3) / 0.3));
  return Math.max(0, Math.min(cap, base + heat * HEAT.stack + (door >= 20 ? 0.015 : 0)));
};
export const stackShareOf = (door) => (door <= 24 ? 0.9 : 0.95);   // how often a post is such a stack
export const DOOR_SECS = 14;                                // s of course after the threshold
export const THRESH_SECS = 1.9;                             // s of flat safe threshold under the door card
export const CARD_SECS = 1.7;
export const MERCY = 0.85;                                  // d factor after a door with 2+ lost lives, until a clean door
export const REWARD = { goal: 10, boss: 20, lifeEnd: 10, combo10: 5, combo20: 10, umbrella: 3 };
export const BOSS_LIVES = 1;                                // lives gained for a boss (max 9)
export const ITEM_EVERY = 2;                                // one power-up in every 2nd non-boss door
// milk: due every `every` doors (every `low` at one life); guaranteed in the door before a boss at <= eve lives
export const MILK = { every: 6, low: 3, eve: 1, endless: 12 };
export const RETRY = { step: 0.05, max: 0.15 };             // d taken off after game overs in a row at this start door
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
