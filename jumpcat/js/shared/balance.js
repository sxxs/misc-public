// Balance. Only numbers in this file may be tuned after integration; keep the shapes.
export const lerp = (a, b, t) => a + (b - a) * t;
//               door: 1    2    3    4    5B   6    7    8    9    10B  11   12
export const D = [0, 0.00,0.03,0.07,0.11,0.12,0.13,0.18,0.23,0.28,0.28,0.29,0.35,
//               13   14   15B  16   17   18   19   20B  21   22   23   24B
                 0.46,0.53,0.46,0.57,0.66,0.74,0.83,0.62,0.90,0.97,1.05,0.80];
export const dOf = (door) => (door <= 24 ? D[door] : Math.min(1.60, 0.78 + 0.0235 * (door - 25)));
export const SPEED_MAX = 399;                               // still 0.95 s look-ahead on a 480 u view
export const speedOf = (d, max = SPEED_MAX) => Math.min(max, 225 * (1 + 0.5 * d));   // u/s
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
export const HEAT = { from: 2, doors: 14, stack: 0.45 };  // doors: how far ahead heat feels; stack: s of extra candle width per unit
export const D_MAX = 1.60;
export const hardOf = (door, heat = 0) => {
  const h = door + Math.round(heat * HEAT.doors);
  return door <= 24 ? Math.min(24, h) : h;
};
export const hazardsOf = (door, heat = 0, mode = 'stube') => {
  const m = MODES[mode];
  if (door < m.hazardsFrom) return 0;
  const hard = hardOf(door, heat);
  const base = Math.round(3 + 5 * Math.min(D_MAX, Math.max(0, dOf(door) + heat)));
  return (door > 5 ? m.hazards : 0) + (hard <= 10 ? Math.min(6, base) : Math.min(10, base + Math.round((hard - 10) * 0.4)));
};
export const preOf = (d) => Math.max(0.55, lerp(1.0, 0.80, Math.min(d, 0.28)) - 0.6 * late(d));    // s of free run before a hazard on its platform
export const postOf = (d) => Math.max(0.65, lerp(0.95, 0.75, Math.min(d, 0.28)) - 0.3 * late(d));  // s of free run behind it
// s from landing until a snow cap has crumbled away under her; she has to jump early
export const capDelay = (door) => (door <= 5 ? 0.65 : door <= 10 ? 0.50 : door <= 19 ? 0.42 : 0.36);
export const CAP_REST = 0.40;                               // s of running the cap is longer than that: running on never works
export const pairOf = (door) => (door <= 3 ? 0 : Math.min(0.95, 0.35 + (door - 4) * 0.04));       // chance of a second hazard on a platform
// widest candle stack a door may hold, in seconds of running (the jump over it lasts about 0.63 s)
export const stackOf = (door, heat = 0) => {
  const base = door <= 2 ? 0 : door <= 10 ? lerp(0.38, 0.45, (door - 3) / 7) : door <= 24 ? lerp(0.45, 0.49, (door - 11) / 13) : 0.49 + (door - 24) * 0.002;
  // the hottest runs get a slightly tighter jump still; from door 20 on a touch more for everyone
  const cap = 0.515 + 0.01 * Math.max(0, Math.min(1, (heat - 0.3) / 0.3));
  return Math.max(0, Math.min(cap, base + heat * HEAT.stack + (door >= 20 ? 0.015 : 0)));
};
export const stackShareOf = (door) => (door <= 24 ? 0.9 : 0.95);   // how often a post is such a stack
// What stands in the way, chapter by chapter: weights for each kind of obstacle. Every chapter has a
// lead of its own; hangers come in phrases (phrase: added chance), crumbling runs as platforms (runs).
// post: single thing or candle row, kugel: a rolling bauble, welle: a rolling flame, drop: falls, pulse: pops up.
export const MIX = {
  1: { kugel: 5, post: 3 },                                              // Vorgarten: rolling baubles
  2: { drop: 3, kugel: 3, welle: 1, post: 5 },                           // Weihnachtsmarkt: falling hearts
  3: { welle: 2, drop: 2, pulse: 1, kugel: 1, post: 5, phrase: 0.35 },   // Winterwald: things that hang
  4: { drop: 2, pulse: 2, welle: 2, kugel: 2, post: 5, runs: 1 },        // Dächer: crumbling runs
  5: { pulse: 5, kugel: 3, drop: 2, welle: 1, post: 7 },                 // Wohnzimmer: things that pop up
  6: { kugel: 2, welle: 2, drop: 2, pulse: 2, post: 5 },                 // between the years one of them leads (LEADS)
};
export const LEADS = ['kugel', 'drop', 'phrase', 'runs', 'pulse', 'welle'];
export const FROM = { drop: 6, pulse: 8 };                  // first level a kind turns up
// one door per chapter without a single post
export const postFree = (door) => [4, 8, 13, 18, 22].includes(door) || (door > 24 && (door - 25) % 5 === 2);
export const RUN = 3;                                       // crumbling caps in a row

// The two ways to play. Every difference between them stands in this table.
export const MODES = {
  stube: {                                   // cosy (default)
    heatStart: 0, heatUp: 0.16, heatDown: 0.10, heatMax: 1.1, speedMax: 399,
    pre: 0.8, post: 0.8, pairSpace: 1.0, pair: 0.4, triple: 0.3, hazards: 4, postShare: 0.45, bunch: 0.7, cluster: 12, hazardsFrom: 3, secs: 0, phrase: 0.18, phraseLate: 0.25, width: 1, stack: 0.14, stackCap: 0.595, earlyCap: 0.55,
    mercy: 0.85, milk: 15, milkLow: 8, eveLives: 0, cleanBossOnly: true, maxLives: 9, forkLives: 5, endlessLives: 3, bossTier: 0, bossHeat: 0, capMul: 1,
  },
  strasse: {                                 // hard
    heatStart: 0.9, heatUp: 0.14, heatDown: 0, heatMax: 0.9, speedMax: 430,
    pre: 0.6, post: 0.6, pairSpace: 0.65, pair: 0.8, triple: 0.7, hazards: 10, postShare: 0.36, bunch: 0.9, bunchFree: 0.55, cluster: 12, hazardsFrom: 2, secs: 4, phrase: 0.05, phraseLate: 0.08, width: 0.92, stack: 0.2, stackCap: 0.596, earlyCap: 0.52,
    mercy: 1, milk: 99, milkLow: 99, eveLives: -1, cleanBossOnly: true, maxLives: 3, forkLives: 3, endlessLives: 3, bossTier: 1, bossHeat: 0.5, capMul: 0.85,
  },
};

// The course of a door belongs to its place: one shape per ordinary door, never twice in a row.
export const SHAPES = {
  1: 'rolling', 2: 'wide', 3: 'up', 4: 'storeys', 6: 'awnings', 7: 'zigzag', 8: 'flats', 9: 'rhythm',
  11: 'down', 12: 'ice', 13: 'islands', 14: 'low', 16: 'zigzag', 17: 'up', 18: 'wide', 19: 'down',
  21: 'storeys', 22: 'rhythm', 23: 'crumble',
};
// w: platform width factor, gap: gap factor, y: height pattern, free: hazard-free platforms between two others
export const SHAPE = {
  rolling: {},
  flats:   { w: 1.9, gap: 0.4, y: 'flat' },
  up:      { y: 'up', gap: 0.8 },
  down:    { y: 'down', gap: 0.9 },
  zigzag:  { y: 'zigzag', gap: 0.8 },
  islands: { w: 0.62, gap: 0.7, free: 2 },
  wide:    { w: 1.25, gap: 1.35, y: 'flat' },
  rhythm:  { y: 'flat', even: true },
  low:     { y: 'flat', w: 1.3, gap: 0.6, phrase: 0.8 },
  crumble: { feature: 'cap', rate: 0.8, free: 1 },
  awnings: { feature: 'bounce', rate: 0.7, free: 1 },
  ice:     { w: 1.4, gap: 0.8, ice: true },
  storeys: { w: 1.4, gap: 0.6, y: 'flat', deck: true, free: 1 },
};

const FORK_NAPS = 2;
// Modifiers chosen at a fork (names and texts: T.fork.mod). max: how often one can be taken.
export const MODS = {
  glatt:   { kind: 'stars', stars: 2, max: 1, not: 'eilig' },      // ice and hurry: too fast to jump cleanly
  nebel:   { kind: 'stars', stars: 2, max: 1 },
  tief:    { kind: 'stars', stars: 2, max: 2 },
  eilig:   { kind: 'lives', lives: 1, max: 2, not: 'glatt' },
  kerzen:  { kind: 'lives', lives: 1, max: 2 },
  broesel: { kind: 'lives', lives: 1, max: 2 },
  sieben:  { kind: 'lives', lives: 2, stars: 0.5, max: 2 },
  leicht:  { kind: 'odd', max: 1 },
  magnet:  { kind: 'odd', lives: -1, max: 1 },
  ruhe:    { kind: 'odd', stars: 0.5, max: FORK_NAPS },     // three doors only
};
export const FORK = {
  daily: [3, 8, 13, 18, 23], from: 26, every: 3,               // calendar forks (daily run only); then every 3rd ordinary door
  at: 3.2, after: 1.2,                                      // s of flat before the choice, and behind it
  deck: 108,                                                // height of the upper path (u)
  ruheDoors: 3, naps: FORK_NAPS, napGap: 9, starCap: 8,
};

// Sight in fog: seconds of running ahead at slow and at fast doors.
export const FOG = { slow: 1.15, fast: 0.95, vSlow: 225, vFast: 420, far: 1100, secs: 1 };

// The endless part tightens door by door and never quite stops doing so, so that every run ends.
// Per door after 24: speed, hazards, chance of a second one, candle width, seconds of course.
export const ENDLESS = { speed: 2, speedMax: 445, hazards: 2, pair: 0.05, bunch: 0.06, stack: 0.004, stackCap: 0.59, squeeze: 0.66, ease: 40, secs: 0.2, longer: 9 };
const endlessN = (door) => Math.max(0, door - 24);
// free run before and after hazards: approaches ENDLESS.squeeze, never reaches it
export const squeezeOf = (door) => ENDLESS.squeeze + (1 - ENDLESS.squeeze) * Math.exp(-endlessN(door) / ENDLESS.ease);

// Today's run: the same for everyone, so nothing in it follows how this player is doing.
// It starts at the level of about door 5 and climbs faster than the calendar.
export const DAILY = { start: 5, rise: 1.25, top: 23, heat: 0.6, secs: 12 };
// The level a door is built at: its number, except in today's run.
export const levelOf = (door, daily) => {
  if (!daily || door > 24) return door;
  const n = Math.min(DAILY.top, Math.round(DAILY.start + (door - 1) * DAILY.rise));
  return n === 15 || n === 20 ? n - 1 : n;                  // the table is easier at a boss level
};
// its heat by the door number: about 60 % of what a clean run would feel
export const dailyHeat = (door, mode) => {
  const m = MODES[mode];
  return m.heatStart + Math.min(m.heatMax - m.heatStart, m.heatUp * Math.max(0, door - HEAT.from)) * DAILY.heat;
};
// seconds of course behind the threshold
export const secsOf = (door, daily) => (daily && door <= 24 ? DAILY.secs : DOOR_SECS) + (door > 24 ? ENDLESS.longer : 0) + ENDLESS.secs * endlessN(door);

// Seconds of free run before and behind a hazard on its platform, never less than one can react to.
export const FREE_MIN = { before: 0.48, after: 0.45, light: 0.12 };
export const freeBefore = (d, m, door, light) => Math.max(FREE_MIN.before, preOf(d) * m.pre * squeezeOf(door)) + (light ? FREE_MIN.light : 0);
export const freeAfter = (d, m, door, light) => Math.max(FREE_MIN.after, postOf(d) * m.post * squeezeOf(door)) + (light ? FREE_MIN.light : 0);

// Hangers: lower edge above the platform (u), top edge, the door they start at.
export const HANGER = { low: 64, high: 128, polar: 15, top: 300, from: 7 };

export const DOOR_SECS = 14;                                // s of course after the threshold
export const THRESH_SECS = 1.9;                             // s of flat safe threshold under the door card
export const CARD_SECS = 1.7;
export const REWARD = { goal: 10, boss: 20, lifeEnd: 10, umbrella: 3, schubs: 2, allstars: 15 };
export const ROW = { n: 5, min: 4, bonus: 3, max: 6 };      // stars in a row; bonus for a whole row, one more per row in a streak
export const ALLSTARS_MIN = 10;                             // stars a door must hold for the bonus
// The sky lane (trial: off except with ?sky=1). Times are seconds of running, heights in u.
export const SKY = {
  on: true,
  // the doors of the calendar that have one, and what it is like up there; afterwards every 3 or 4 doors
  doors: [4, 7, 12, 17, 22], themes: ['wolken', 'mond', 'rentier', 'polar', 'pakete'], every: [3, 4],
  // goals that can be finished before the stair (each sky door draws one, 'bogen' among them)
  goals: ['schubsen', 'lawine', 'zapfen', 'gurke'],
  before: 0.2, goalBefore: 0.3, upper: [6.6, 7.6],    // share of the door before the stair
  lead: 1.0, steps: 4, pitch: 0.64, tread: 0.42, rise: 90, height: 450,
  drop: 0.38, join: 2.0,             // the way down, and the floor both lanes share
  fall: 175, sail: 1.0,              // below the clouds by this much: the hat opens
  // what the clouds are like, in turn; heights in u against the middle one
  pattern: ['sink', 'bounce', 'high', 'crumble', 'low', 'high'], lift: 68, gap: [0.45, 0.66],
  pad: 0.62, fling: 85, sinkRate: 65, sinkMax: 150,
  rich: 1.3,                         // stars above, against the same stretch of an ordinary door
  moonG: 0.55,                       // gravity up at the moon
  drift: 0.2, bob: 16,               // reindeer: how far she is carried ahead (s of running), how much they bob
  quick: 1.15,                       // on the ribbons of light she runs faster
  streetMoon: 2.0,                   // fast and light at once: longer pieces up there for the Straßenkatze
  // which way leads up in the fixed doors; afterwards one of the last four by seed
  ways: ['treppe', 'krumm', 'voegel', 'lift', 'broesel'],
  narrow: 0.9,                       // the Straßenkatze's pieces on the way up, against the cosy ones
  herd: 0.1, liftSpeed: 420, liftStay: 0.7, liftSink: 220,
  // staying up gets harder from door 4 to door 22: wider gaps, shorter pieces
  shrink: [0.85, 0.22],                 // length of the pieces on the way up, door 4 -> door 22
  harder: { gap: [1.5, 1.66], width: [0.65, 0.55] },
  // each world has its own measure: [gap, length]
  tune: { wolken: [1, 0.55], mond: [1.15, 0.75], rentier: [0.9, 1], polar: [1.1, 0.42], pakete: [1.1, 0.8] },
};
export const STARS_PER_BOX = 119;                         // every so many stars: a cardboard box (shield)
// a jump that counts against a boss: off the ground after at least this long, and no second jump
export const RUNUP = 0.25;
export const BOSS_LIVES = 1;                                // lives gained for a boss (max 9)
export const ITEM_EVERY = 3;                                // one power-up in every 3rd non-boss door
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
  nebel:  { harsh: 1, v: 0.83, share: 0.90, minDoor: 2 },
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
  lawine:   { ch: [1, 3, 4, 5, 6],      min: 3 },
  vogel:    { ch: [1, 3, 4, 5, 6],      min: 4 },
  markise:  { ch: [2, 6],             min: 6 },
  lichter:  { ch: [2, 4, 5, 6],       min: 7 },
  karton:   { ch: [2, 6],             min: 7 },
  naschen:  { ch: [2, 6],             min: 8 },
  punkt:    { ch: [3, 4, 5, 6],       min: 11 },
  gurke:    { ch: [2, 3, 6],          min: 9 },
  zapfen:   { ch: [3, 4, 5, 6],         min: 12 },
  schlitten:{ ch: [3, 6],             min: 12 },
  stapel:   { ch: [2, 6],             min: 9 },
  kerzen:   { ch: [2, 6],             min: 8 },
};
// Doors whose challenge is fixed, so every new element is met first on its own.
export const FIXED = { 1: 'bogen', 2: 'schubsen', 3: 'lawine', 6: 'markise', 9: 'naschen', 11: 'punkt', 21: 'schubsen' };
