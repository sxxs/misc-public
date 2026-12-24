export const VERSION = '2.0.2';
export const DT = 1 / 120;                  // s, fixed simulation step
// World units ("u"). x to the right, y DOWN, y = 0 is the default platform top. Speeds u/s, accelerations u/s^2.
export const PHYS = {
  jump: 650, dbl: 560,                      // take-off speeds
  gHold: 1700, gCut: 3400, gFall: 2100,     // rising with button held / rising released / falling
  term: 780,                                // max fall speed
  coyote: 0.10, buffer: 0.13,               // s
  ledge: 16,                                // feet up to 16 u below a top while falling still land
  halfW: 13, catH: 36,                      // cat hitbox: x +-13, y-36 .. y
  hazInset: 4,                              // hazard boxes shrink by this on left, right and top
  bounce: 640, bounceHold: 780,             // awning
  puffRise: -170, puffG: 0.35,              // chimney puff: target vy while held, gravity factor while not held
  killBelow: 260,                           // u below the platform last stood on
  invuln: 1.5,                              // s after a hit or a mitten rescue
  polarG: 0.85, iceV: 1.10, tailV: 1.18, headV: 0.85,
};
export const LIVES = 3;                     // at the start of a run
export const MAX_LIVES = 9;                 // she can collect up to nine, being a cat
export const VIEW = { minW: 480, saugiW: 560, minH: 440, maxW: 1000, anchor: 0.21, saugiAnchor: 0.42, hudH: 56 };
export const PAL = {
  papier: '#F4EDE0', russ: '#232B33', rot: '#B5332E', tanne: '#1F4A3D', gold: '#F2B544', holz: '#C98B4E',
  hut: '#D8261C',                           // the hat: only this colour, only on the hat
  zimt: '#8A4B2A', guss: '#FFF8EC',         // cinnamon star, icing
};
export const CHAPTERS = [                   // index = chapter - 1; col: [far, mid, near] of the parallax layers
  { id: 1, name: 'Vorgarten',             first: 1,  last: 5,  sky: ['#F2E4DB', '#E9D8CF', '#E0C8C0'], col: ['#D9B8B0', '#B9B3B5', '#9FB0B5'] },
  { id: 2, name: 'Weihnachtsmarkt',       first: 6,  last: 10, sky: ['#A9B0B3', '#9AA3A7', '#8C9498'], col: ['#7E878C', '#6F777C', '#C8452F'] },
  { id: 3, name: 'Winterwald',            first: 11, last: 15, sky: ['#E3EFEC', '#D8E9E5', '#CFE3DF'], col: ['#A9CBC1', '#2F6B57', '#C98B4E'] },
  { id: 4, name: 'Über den Dächern',      first: 16, last: 19, sky: ['#2B2440', '#362C50', '#413561'], col: ['#4A3560', '#352A4C', '#F6E7B8'] },
  { id: 5, name: 'Wohnzimmer',            first: 20, last: 24, sky: ['#D6B77F', '#C9A66B', '#BD975C'], col: ['#A97A4C', '#8E5A3C', '#7B2D3A'] },
  { id: 6, name: 'Zwischen den Jahren',   first: 25, last: 1e9, sky: ['#D2CCC1', '#C8C1B6', '#BDB6AA'], col: ['#A8A196', '#8D877E', '#6E6A64'] },
];
export const chapterOf = (door) => CHAPTERS.find((c) => door >= c.first && door <= c.last).id;
export const START_DOORS = [1, 6, 11, 16, 21];
export const BOSS_DOORS = { 5: 'detlef', 10: 'gans', 15: 'nuss', 20: 'saugi', 24: 'baum' };
