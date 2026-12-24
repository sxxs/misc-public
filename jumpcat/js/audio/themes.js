// The score of the game: two themes, written once in C (major and minor, in 4/4, 3/4, 6/8), and the forms
// that combine them. Pure data and string helpers, no Web Audio, runs in Node.
//
// Theme A, the cat:  tip tip tap (freeze) and POUNCE, too far, slides back.   E E G - E D C | A G - E D
// Theme B, the tree: the falling triad, upright, in half notes, never in a hurry.  C - G E | F E D
// They talk: the cat asks and the tree answers (G1), the tree asks and the cat answers (G2), they
// interrupt each other, and only then do they play together. Tokens and chords as in arrange.js.
//
// Bells and music box play from about C5 upwards only (oct: 12). The bass is a plucked double bass,
// low strings where it is solemn, tuba only on the Christmas market and for Detlef.

// ---- helpers on token strings ----------------------------------------------------------------
const map = (text, fn) => text.trim().split(/\s+/).map((tok) => { const [p, d] = tok.split('/'); return fn(p, Number(d)); }).join(' ');
export const scale = (text, k) => map(text, (p, d) => `${p}/${d * k}`);
const halves = (chords) => chords.trim().split(/\s+/).map((c) => (c.includes('/') ? c.replace('/', ' ') : `${c} ${c}`)).join(' ');
// march: two equal eighths on a beat become dotted eighth and sixteenth
const dotted = (text) => text.replace(/([A-G][b#]?\d)\/\.5 \1\/\.5/g, '$1/.75 $1/.25');

// ---- 4/4 major ---------------------------------------------------------------------------------
const HOOK = 'E4/.5 E4/.5 G4/.5 -/.5 E4/.5 D5/1 C5/.5';
const ASK = 'A4/.5 G4/.5 -/.5 E4/.5 D4/1 -/1';          // falls and stays open
const CLIMB = 'G4/.5 A4/.5 -/.5 B4/.5 C5/1 -/1';        // the same rhythm upwards, closed
const PLINK = 'G4/.5 F#4/.5 -/.5 F4/.5 E4/1 C5/.5 -/.5'; // tiptoes down, then one paw on the last bauble
export const C44 = {
  bar: 4, unit: 1,
  a: { chords: 'C F/G C G7/C F/C Dm/G7 C G7/C',
    a: `${HOOK} ${ASK} ${HOOK} ${CLIMB} A4/.5 A4/.5 C5/.5 -/.5 G4/.5 G4/.5 E5/.5 -/.5 F4/.5 F4/.5 D5/.5 -/.5 D5/.5 B4/.5 G4/.5 F4/.5 ${HOOK} ${PLINK}`,
    b: 'C5/2 G4/1 E4/1 F4/2 G4/1 A4/.5 B4/.5 C5/2 G4/1 E4/1 B3/2 E4/1 F4/.5 G4/.5 F4/2 E4/2 A4/2 B4/1 D5/1 C5/2 G4/1 E4/1 B3/2 C4/2',
    // the tree only comments, and only where the cat holds still
    k: '-/4 -/2 G4/1 A4/.5 B4/.5 -/4 -/2 E4/1 F4/.5 G4/.5 F4/2 E4/2 D4/2 -/2 -/4 B3/2 C4/2',
    bass: 'C3/1 D3/1 E3/1 G3/1 F3/1 C3/1 G3/1 D3/1 C3/1 D3/1 E3/1 F#3/1 G3/1 F3/1 C3/1 C3/.5 E3/.5 F3/1 A2/1 C3/1 G3/1 D3/1 A3/1 G3/1 F3/1 C3/1 D3/1 E3/1 F#3/1 G3/1 D3/1 C3/1 C3/1' },
  tuttiBass: 'C3/1 G2/1 C3/1 G3/1 F3/1 C3/1 G2/1 D3/1 C3/1 D3/1 E3/1 F#3/1 G3/1 A3/.5 G3/.5 C3/1 C3/.5 E3/.5 F3/1 A2/1 C3/1 G3/1 D3/1 A3/1 G3/.5 F3/.5 D3/.5 B2/.5 C3/1 E3/1 G3/1 F#3/1 G3/1 D3/1 C3/1 C3/1',
  g1: { // the cat asks
    q: { chords: 'C F/G', a: `${HOOK} ${ASK}`, bass: 'C3/.5 -/1.5 E3/.5 -/1.5 F3/.5 -/1.5 G3/.5 -/1.5' },
    r: { chords: 'C F/G', b: 'C5/2 G4/1 E4/1 F4/1 E4/1 D4/2', bass: 'C3/2 C3/2 F2/2 G2/2' },
    fight: { chords: 'C F G7 G7/C',
      a: `E4/.5 E4/.5 G4/.5 -/2.5 F4/.5 F4/.5 A4/.5 -/2.5 D5/.5 B4/.5 -/1 D5/.5 B4/.5 -/1 ${PLINK}`,
      b: '-/2 G4/1 E4/1 -/2 A4/1 F4/1 -/1 G4/1 -/1 F4/1 B3/2 C4/2',
      bass: 'C3/1 -/1 E3/1 -/1 F3/1 -/1 A3/1 -/1 G3/1 E3/1 D3/1 C3/1 D3/2 C3/2' } },
  g2: { // the tree asks
    q: { chords: 'C F/G', b: 'C5/2 G4/1 E4/1 F4/1 E4/1 D4/1 -/1', bass: 'C3/2 C3/2 F2/2 G2/2' },
    r: { chords: 'C G7/C', a: `${HOOK} ${CLIMB}`, bass: 'C3/.5 -/1.5 G2/.5 -/1.5 B2/.5 -/1.5 C3/.5 -/1.5' },
    fight: { chords: 'F C Dm/G7 G7/C',
      a: `-/2 A4/.5 A4/.5 C5/.5 -/.5 -/2 G4/.5 G4/.5 E5/.5 -/.5 -/1 A4/.5 F4/.5 -/1 D5/.5 B4/.5 ${PLINK}`,
      b: 'A4/2 -/2 G4/2 -/2 F4/1 -/1 B3/1 -/1 B3/2 C4/2',
      bass: 'F3/2 F3/2 C3/2 E3/2 D3/1 F3/1 G3/1 F#3/1 G3/1 D3/1 C3/2' } },
  sing: { chords: 'Am Em F C',
    a: 'A4/1.5 E4/.5 C5/2 B4/1.5 G4/.5 E4/2 A4/1.5 F4/.5 C5/1 D5/1 E5/1.5 D5/.5 G4/1 -/1',
    b: 'C5/2 A4/1 E4/1 E4/2 G4/1 B4/1 C5/2 A4/1 F4/1 G4/2 E4/1 G4/1',
    k: '-/2 E4/.5 E4/.5 A4/.5 -/.5 -/2 E4/.5 E4/.5 G4/.5 -/.5 -/4 -/4',
    bass: 'A2/2 E3/2 E3/2 B2/2 A2/2 A2/2 C3/2 C3/2' },
  climb: { chords: 'Dm F G G7', tacet: 2,
    a: 'F4/.5 F4/.5 A4/1 F4/.5 F4/.5 D5/1 A4/.5 A4/.5 C5/1 A4/.5 A4/.5 F5/1 D5/.5 D5/.5 B4/.5 B4/.5 G4/.5 G4/.5 D5/1 D5/.5 E5/.5 F5/1 -/2',
    b: 'F4/2 A4/2 C5/2 C5/2 B4/2 D5/2 B4/2 -/2',
    bass: 'D3/1 F3/1 D3/1 A3/1 F3/1 G3/1 F3/1 C3/1 G3/1 D3/1 B2/1 A2/1 G2/1 G3/1 -/2' },
  still: {
    plain: { chords: 'C F/G C G7/C', b: 'C5/2 G4/1 E4/1 F4/1 E4/1 D4/2 C5/2 G4/1 E4/1 B3/2 C4/2', k: '-/12 -/3 C5/.5 -/.5' },
    // the tree remembers a carol; the bells play it
    alle: { chords: 'C F/G C G7', b: 'C5/2 G4/1 E4/1 F4/2 -/6 -/4', q: '-/6 G4/1.5 A4/.5 G4/1 F4/1 E4/2 D4/2 -/2', k: '-/14 D5/.5 D5/.5 F5/.5 -/.5' },
    froh: { chords: 'F/C Dm/G7 C G7/C', b: 'F4/2 -/6 -/2 G4/1 E4/1 B3/2 C4/2', q: '-/2 G4/2 A4/2 G4/1.5 F4/.5 E4/1 -/3 -/4', k: '-/12 -/3 C5/.5 -/.5' },
    ruh: { chords: 'F/C Dm/G7 C G7/C', b: 'F4/2 E4/2 A4/2 B4/1 D5/1 -/8', q: '-/8 C5/2 G4/1 E4/1 G4/.75 F4/.25 D4/1 C4/2' },
  },
  turn: { chords: 'F/C Dm/G7', a: 'A4/2 G4/2 F4/1 -/1.5 B3/.5 C4/.5 D4/.5', bass: 'F3/2 E3/2 D3/2 G2/2' },
  turnMann: { chords: 'F/C Dm/G7', q: 'C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2', bass: 'F3/2 E3/2 D3/2 G2/2' },
  intro: { chords: 'C G7', bass: '-/.5 E3/.5 -/1 -/.5 E3/.5 -/1 -/.5 D3/.5 -/1.5 B2/.5 C3/.5 D3/.5' },
};
// Chapter 5, pass 3: the tree answers with a line of "Fuchs, du hast die Gans gestohlen"
const FOX = 'C5/2 G4/1 E4/1 C4/.5 D4/.5 E4/.5 F4/.5 G4/.5 G4/.5 G4/.5 G4/.5';
// Chapter 4, pass 3: the bridge opens as "Jingle Bells" in a minor colour
const JINGLE = 'E4/.5 E4/.5 E4/1 E4/.5 E4/.5 E4/1 E4/.5 G4/.5 C4/.75 D4/.25 E4/2 A4/1.5 F4/.5 C5/1 D5/1 E5/1.5 D5/.5 G4/1 -/1';

// Chapter 4: the same notes over sixths and sevenths
const swung = (o, chords) => ({ ...o, chords });
export const SWING = { ...C44,
  a: { ...C44.a, chords: 'C6/Am7 Dm7/G7 C6/Am7 G7/C6 F6/Em7 Dm7/G7 C6/Am7 G7/C6',
    bass: 'C3/1 G2/1 A2/1 C3/1 D3/1 C3/1 G3/1 D3/1 C3/1 G2/1 A2/1 E3/1 G3/1 D3/1 C3/1 C3/.5 E3/.5 F3/1 A3/1 E3/1 G3/1 D3/1 A2/1 G2/1 B2/1 C3/1 G2/1 A2/1 E3/1 G3/1 D3/1 C3/1 C3/1' },
  tuttiBass: 'C3/1 G2/1 A2/1 C3/1 D3/1 C3/1 G2/1 D3/1 C3/1 G2/1 A2/1 E3/1 G3/1 D3/1 C3/1 C3/.5 E3/.5 F3/1 C3/1 E3/1 G3/1 D3/1 A2/1 G2/.5 B2/.5 C3/.5 B2/.5 C3/1 G2/1 A2/1 E3/1 G3/1 D3/1 C3/1 C3/1',
  g1: { q: swung(C44.g1.q, 'C6 Dm7/G7'), r: swung(C44.g1.r, 'C6 Dm7/G7'), fight: swung(C44.g1.fight, 'C6 F6 G7 G7/C6') },
  g2: { q: swung(C44.g2.q, 'C6 Dm7/G7'), r: swung(C44.g2.r, 'C6 G7/C6'), fight: swung(C44.g2.fight, 'F6 C6 Dm7/G7 G7/C6') },
};
// Chapter 6, the tired cat: the first pounce falls short, the second start is late, the bauble is forgotten
export const TIRED = { ...C44,
  a: { ...C44.a, chords: 'C6 F/G C G7/C F/C Dm/G7 C G7/C',
    a: `E4/.5 E4/.5 G4/.5 -/.5 E4/.5 A4/1 G4/.5 ${ASK} E4/1 G4/.5 -/1 E4/.5 D5/.5 C5/.5 G4/.5 G4/.5 -/.5 D4/.5 E4/1 -/1
      A4/1 C5/1 G4/1 E5/1 F4/1 D5/1 D5/.5 B4/.5 G4/.5 F4/.5 ${HOOK} G4/.5 F#4/.5 -/.5 F4/.5 E4/2` },
};

// ---- 4/4 minor (the bosses) --------------------------------------------------------------------
const HOOKm = 'Eb4/.5 Eb4/.5 G4/.5 -/.5 Eb4/.5 D5/1 C5/.5';
const ASKm = 'Ab4/.5 G4/.5 -/.5 Eb4/.5 D4/1 -/1';
const PLINKm = 'G4/.5 F#4/.5 -/.5 F4/.5 Eb4/1 C5/.5 -/.5';
const BASSm = 'C3/1 D3/1 Eb3/1 G3/1 F3/1 C3/1 G2/1 D3/1 C3/1 D3/1 Eb3/1 F3/1 G3/1 D3/1 C3/1 Eb3/1 F3/1 C3/1 Eb3/1 C3/1 D3/1 F3/1 G3/1 F3/1 C3/1 D3/1 Eb3/1 F3/1 G3/1 D3/1 C3/1 C3/1';
export const M44 = {
  bar: 4, unit: 1,
  a: { chords: 'Cm Fm/G Cm G7/Cm Fm/Cm Ddim/G7 Cm G7/Cm',
    a: `${HOOKm} ${ASKm} ${HOOKm} ${CLIMB} Ab4/.5 Ab4/.5 C5/.5 -/.5 G4/.5 G4/.5 Eb5/.5 -/.5 F4/.5 F4/.5 D5/.5 -/.5 D5/.5 B4/.5 G4/.5 F4/.5 ${HOOKm} ${PLINKm}`,
    b: 'C5/2 G4/1 Eb4/1 F4/2 G4/1 A4/.5 B4/.5 C5/2 G4/1 Eb4/1 B3/2 Eb4/1 F4/.5 G4/.5 F4/2 Eb4/2 Ab4/2 G4/1 D5/1 C5/2 G4/1 Eb4/1 B3/2 C4/2',
    k: '-/4 -/2 G4/1 A4/.5 B4/.5 -/4 -/2 Eb4/1 F4/.5 G4/.5 F4/2 Eb4/2 D4/2 -/2 -/4 B3/2 C4/2', bass: BASSm },
  heads: 'Eb4/.5 Eb4/.5 G4/.5 -/2.5 -/4 Eb4/.5 Eb4/.5 G4/.5 -/2.5 -/4 Ab4/.5 Ab4/.5 C5/.5 -/2.5 -/4 Eb4/.5 Eb4/.5 G4/.5 -/2.5 -/3 C5/.5 -/.5',
  odd: `${HOOKm} -/4 ${HOOKm} -/4 Ab4/.5 Ab4/.5 C5/.5 -/.5 G4/.5 G4/.5 Eb5/.5 -/.5 -/4 ${HOOKm} -/3 C5/.5 -/.5`,
  g1: {
    q: { chords: 'Cm Fm/G', a: `${HOOKm} ${ASKm}`, bass: 'C3/.5 -/1.5 G3/.5 -/1.5 F3/.5 -/1.5 G3/.5 -/1.5' },
    r: { chords: 'Cm Fm/G', b: 'C5/2 G4/1 Eb4/1 F4/1 Eb4/1 D4/2', bass: 'C3/2 C3/2 F2/2 G2/2' },
    fight: { chords: 'Cm Fm G7 G7/Cm',
      a: `Eb4/.5 Eb4/.5 G4/.5 -/2.5 F4/.5 F4/.5 Ab4/.5 -/2.5 D5/.5 B4/.5 -/1 D5/.5 B4/.5 -/1 ${PLINKm}`,
      b: '-/2 G4/1 Eb4/1 -/2 Ab4/1 F4/1 -/1 G4/1 -/1 F4/1 B3/2 C4/2',
      bass: 'C3/1 -/1 Eb3/1 -/1 F3/1 -/1 Ab3/1 -/1 G3/1 D3/1 B2/1 C3/1 D3/2 C3/2' } },
  g2: {
    q: { chords: 'Cm Fm/G', b: 'C5/2 G4/1 Eb4/1 F4/1 Eb4/1 D4/1 -/1', bass: 'C3/2 C3/2 F2/2 G2/2' },
    r: { chords: 'Cm G7/Cm', a: `${HOOKm} ${CLIMB}`, bass: 'C3/.5 -/1.5 G2/.5 -/1.5 B2/.5 -/1.5 C3/.5 -/1.5' },
    fight: { chords: 'Fm Cm Ddim/G7 G7/Cm',
      a: `-/2 Ab4/.5 Ab4/.5 C5/.5 -/.5 -/2 G4/.5 G4/.5 Eb5/.5 -/.5 -/1 Ab4/.5 F4/.5 -/1 D5/.5 B4/.5 ${PLINKm}`,
      b: 'Ab4/2 -/2 G4/2 -/2 F4/1 -/1 B3/1 -/1 B3/2 C4/2',
      bass: 'F3/2 C3/2 C3/2 Eb3/2 D3/1 F3/1 G3/1 F3/1 G3/1 D3/1 C3/2' } },
};

// ---- 3/4 and 6/8: two bars for one of the original -----------------------------------------------
// The freeze stays a rest between the third and the fourth note, the pounce still comes before the bar line.
const HOOK3 = 'E4/.5 E4/.5 G4/.5 -/.5 E4/.5 D5/.5 C5/2 -/1';
const ASK3 = 'A4/1 G4/.5 -/.5 E4/1 D4/2 -/1';
const CLIMB3 = 'G4/1 A4/.5 -/.5 B4/1 C5/2 -/1';
const PLINK3 = 'G4/1 F#4/.5 -/.5 F4/1 E4/1 C5/.5 -/1.5';
const BASS3 = 'C3/1 -/2 E3/1 -/2 A3/1 -/2 G3/1 -/1 D3/1 C3/1 -/2 E3/1 -/2 G3/1 -/2 E3/1 -/1 C3/1 F3/1 -/2 C3/1 -/2 D3/1 -/2 G2/1 -/1 B2/1 C3/1 -/2 E3/1 -/1 F#3/1 G3/1 -/2 C3/1 -/2';
export const C34 = {
  bar: 3, unit: 2,
  a: { chords: 'C C F G C C G7 C F C Dm G7 C C G7 C',
    a: `${HOOK3} ${ASK3} ${HOOK3} ${CLIMB3} A4/.5 A4/.5 C5/2 G4/.5 G4/.5 E5/2 F4/.5 F4/.5 D5/2 D5/1 B4/1 G4/.5 F4/.5 ${HOOK3} ${PLINK3}`,
    b: 'C5/3 G4/2 E4/1 F4/3 G4/2 A4/.5 B4/.5 C5/3 G4/2 E4/1 B3/3 E4/2 F4/.5 G4/.5 F4/3 E4/3 A4/3 B4/2 D5/1 C5/3 G4/2 E4/1 B3/3 C4/3',
    k: '-/6 -/3 G4/2 A4/.5 B4/.5 -/6 -/3 E4/2 F4/.5 G4/.5 F4/3 E4/3 D4/3 -/3 -/6 B3/3 C4/3', bass: BASS3 },
  tuttiBass: BASS3,
  g1: {
    q: { chords: 'C C F G', a: `${HOOK3} ${ASK3}`, bass: 'C3/1 -/2 G3/1 -/2 F3/1 -/2 G3/1 -/2' },
    r: { chords: 'C C F G', b: 'C5/3 G4/2 E4/1 F4/2 E4/1 D4/3', bass: 'C3/3 C3/3 F2/3 G2/3' },
    fight: { chords: 'C C F F G7 G7 G7 C',
      a: `E4/.5 E4/.5 G4/.5 -/1.5 -/3 F4/.5 F4/.5 A4/.5 -/1.5 -/3 D5/.5 B4/.5 -/2 D5/.5 B4/.5 -/2 ${PLINK3}`,
      b: '-/3 G4/2 E4/1 -/3 A4/2 F4/1 -/1 G4/2 -/1 F4/2 B3/3 C4/3',
      bass: 'C3/1 -/2 G3/1 -/2 F3/1 -/2 A3/1 -/2 G3/1 -/2 D3/1 -/2 G3/1 -/1 D3/1 C3/1 -/2' } },
  g2: {
    q: { chords: 'C C F G', b: 'C5/3 G4/2 E4/1 F4/2 E4/1 D4/2 -/1', bass: 'C3/3 C3/3 F2/3 G2/3' },
    r: { chords: 'C C G7 C', a: `${HOOK3} ${CLIMB3}`, bass: 'C3/1 -/2 E3/1 -/2 B2/1 -/2 C3/1 -/2' },
    fight: { chords: 'F F C C Dm G7 G7 C',
      a: `-/3 A4/.5 A4/.5 C5/.5 -/1.5 -/3 G4/.5 G4/.5 E5/.5 -/1.5 -/2 A4/.5 F4/.5 -/2 D5/.5 B4/.5 ${PLINK3}`,
      b: 'A4/3 -/3 G4/3 -/3 F4/2 -/1 B3/2 -/1 B3/3 C4/3',
      bass: 'F3/1 -/2 C3/1 -/2 C3/1 -/2 E3/1 -/2 D3/1 -/2 G2/1 -/2 B2/1 -/1 D3/1 C3/1 -/2' } },
  sing: { chords: 'Am Am Em Em F F C C',
    a: 'A4/2 E4/1 C5/3 B4/2 G4/1 E4/3 A4/2 F4/1 C5/2 D5/1 E5/2 D5/1 G4/2 -/1',
    b: 'C5/3 A4/2 E4/1 E4/3 G4/2 B4/1 C5/3 A4/2 F4/1 G4/3 E4/2 G4/1',
    k: '-/3 E4/.5 E4/.5 A4/.5 -/1.5 -/3 E4/.5 E4/.5 G4/.5 -/1.5 -/12',
    bass: 'A3/1 -/2 E3/1 -/2 E3/1 -/2 E3/1 -/2 F3/1 -/2 F3/1 -/2 C3/1 -/2 C3/1 -/2' },
  climb: { chords: 'Dm Dm F F G G G7 G7', tacet: 3,
    a: 'F4/.5 F4/.5 A4/2 F4/.5 F4/.5 D5/2 A4/.5 A4/.5 C5/2 A4/.5 A4/.5 F5/2 D5/1 B4/1 G4/1 B4/1 G4/1 D5/1 D5/.5 E5/.5 F5/2 -/3',
    b: 'D4/3 A4/3 C5/3 C5/3 B4/3 D5/3 B4/3 -/3',
    bass: 'D3/1 -/2 F3/1 -/2 F3/1 -/2 A3/1 -/2 G3/1 -/2 D3/1 -/2 G3/1 -/2 -/3' },
  still: {
    plain: { chords: 'C C F G C C G7 C', b: 'C5/3 G4/2 E4/1 F4/2 E4/1 D4/3 C5/3 G4/2 E4/1 B3/3 C4/3', k: '-/21 -/1 C5/.5 -/1.5' },
    tannen: { chords: 'C C F G C C G7 C', b: 'C5/3 G4/2 E4/1 F4/3 D4/2 -/1 -/6 B3/3 C4/3', q: '-/11 G4/1 C5/.75 C5/.25 C5/1 D5/1 E5/.75 E5/.25 E5/1.5 -/.5 -/6' },
    glocken: { chords: 'F C Dm G7 C C G7 C', b: '-/6 A4/3 B4/2 D5/1 C5/3 G4/2 E4/1 B3/3 C4/3', q: 'A4/.75 A4/.25 A4/.5 A4/.5 G4/.5 A4/.5 C5/1.5 G4/1.5 -/18', k: '-/21 -/1 C5/.5 -/1.5' },
    stille: { chords: 'C C F G C C G7 C', b: 'C5/3 G4/1.5 E4/1.5 F4/3 D4/3 -/6 B3/3 C4/3', q: '-/12 G4/.75 A4/.25 G4/.5 E4/1.5 G4/.75 A4/.25 G4/.5 E4/1.5 -/6' },
    ruh: { chords: 'F C Dm G7 C C G7 C', b: 'F4/3 E4/3 A4/3 B4/1.5 D5/1.5 -/12', q: '-/12 C5/3 G4/1.5 E4/1.5 G4/.75 F4/.25 D4/2 C4/3' },
  },
  turn: { chords: 'G7 G7', a: '-/3 -/1.5 B3/.5 C4/.5 D4/.5', bass: 'G2/3 G2/3' },
};
const HOOK68 = 'E4/.5 E4/.5 G4/.5 -/.5 E4/.5 D5/.5 C5/1.5 -/1.5';
// 6/8 shares the notes of 3/4 except where its second strong beat needs a chord note
export const C68 = { ...C34, pulse: 1.5,
  half1: { chords: 'C C F G C C G7 C', a: `${HOOK68} ${ASK3} ${HOOK68} ${CLIMB3}`,
    k: '-/6 -/3 G4/1.5 G4/.5 A4/.5 B4/.5 -/6 -/3 E4/1.5 E4/.5 F4/.5 G4/.5', bass: 'C3/3 E3/3 F3/3 G3/3 C3/3 E3/3 G3/3 C3/3' },
  half2: { chords: 'F C Dm G7 C C G7 C',
    a: `A4/1 A4/.5 C5/1.5 G4/1 G4/.5 E5/1.5 F4/1 F4/.5 D5/1.5 D5/1 B4/.5 G4/1 F4/.5 ${HOOK68} ${PLINK3}`,
    b: 'F4/3 E4/3 A4/3 B4/1.5 D5/1.5 C5/3 G4/1.5 E4/1.5 B3/3 C4/3', bass: 'A2/3 C3/3 D3/3 G3/3 C3/3 E3/3 G3/3 C3/3' },
};
const min3 = (o) => ({ ...o, chords: o.chords.replace(/\bC\b/g, 'Cm').replace(/\bF\b/g, 'Fm').replace(/\bDm\b/g, 'Ddim'),
  ...Object.fromEntries(['a', 'b', 'k', 'bass'].filter((v) => o[v]).map((v) => [v, o[v].replace(/\bE(?=\d)/g, 'Eb')])) });
const sixth = (text) => text.replace(/\bA(?=\d)/g, 'Ab');                     // the lowered sixth, except in rising lines
const Q3 = min3(C34.g1.q), F3 = min3(C34.g1.fight), A3 = min3(C34.a);
export const M34 = {
  bar: 3, unit: 2,
  a: { ...A3, a: `${min3({ chords: '', a: `${HOOK3}` }).a} ${sixth(ASK3).replace('E4', 'Eb4')} ${HOOK3.replace(/E4/g, 'Eb4')} ${CLIMB3}
      Ab4/.5 Ab4/.5 C5/2 G4/.5 G4/.5 Eb5/2 F4/.5 F4/.5 D5/2 D5/1 B4/1 G4/.5 F4/.5 ${HOOK3.replace(/E4/g, 'Eb4')} ${PLINK3.replace('E4', 'Eb4')}`,
    b: 'C5/3 G4/2 Eb4/1 F4/3 G4/2 A4/.5 B4/.5 C5/3 G4/2 Eb4/1 B3/3 Eb4/2 F4/.5 G4/.5 F4/3 Eb4/3 Ab4/3 G4/2 D5/1 C5/3 G4/2 Eb4/1 B3/3 C4/3',
    bass: 'C3/1 -/2 Eb3/1 -/2 Ab3/1 -/2 G3/1 -/1 D3/1 C3/1 -/2 Eb3/1 -/2 B2/1 -/2 C3/1 -/1 Eb3/1 F3/1 -/2 C3/1 -/2 D3/1 -/2 G2/1 -/1 B2/1 C3/1 -/2 Eb3/1 -/1 F3/1 G3/1 -/2 C3/1 -/2' },
  g1: { q: { ...Q3, a: sixth(Q3.a) }, r: min3(C34.g1.r), fight: { ...F3, a: sixth(F3.a), b: sixth(F3.b), bass: sixth(F3.bass) } },
};

// ---- Saugi: everything in doubled note values, so that the tune walks while the kick runs -----------
const slow = (o) => ({ ...o, chords: halves(o.chords), ...Object.fromEntries(['a', 'b', 'k', 'bass'].filter((v) => o[v]).map((v) => [v, scale(o[v], 2).replace(/D5\/2 C5\/1/g, 'D5/1 C5/2')])) });
export const AUG = {
  a: { ...slow(M44.a),
    b: 'C5/4 G4/2 Eb4/2 F4/4 G4/2 G4/1 B4/1 C5/4 G4/2 Eb4/2 B3/4 Eb4/2 Eb4/1 G4/1 F4/4 Eb4/4 Ab4/4 G4/2 D5/2 C5/4 G4/2 Eb4/2 B3/4 C4/4',
    k: '-/8 -/4 G4/2 G4/1 B4/1 -/8 -/4 Eb4/2 Eb4/1 G4/1 F4/4 Eb4/4 D4/4 -/4 -/8 B3/4 C4/4' },
  heads: scale(M44.heads, 2),
  g1: { q: slow(M44.g1.q), r: { ...slow(M44.g1.r), b: 'C5/4 G4/2 Eb4/2 F4/3 Eb4/1 D4/4' }, fight: slow(M44.g1.fight) },
};

// ---- forms ---------------------------------------------------------------------------------------
// v(inst, oct, vel) names an instrument; a list of them doubles a line.
const v = (inst, oct = 0, vel = 0.9) => ({ inst, oct, vel });
const list = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const lay = (name, notes, who, extra) => Object.fromEntries(notes ? list(who).map((w, i) => [name + (i || ''), { ...w, ...extra, notes }]) : []);

// One section from a piece of material. o: { a, b, k, q, bass } instruments; missing ones stay silent.
function sec(name, m, o) {
  const { a, b, k, q, bass, low, kWhen, bWhen, ...rest } = o;
  return { name, chords: m.chords, tacet: m.tacet || 0, ...rest, voices: {
    ...lay('a', m.a, a, { gate: true }), ...lay('b', m.b, b, { when: bWhen }), ...lay('k', m.k, k, { when: kWhen }),
    ...lay('q', m.q, q, {}), ...lay('bass', m.bass, bass, {}) } };
}
// The dialogue: two units question, two units answer, then they cut each other off and end together.
function talk(m, which, o, extra = {}) {
  const g = m[which], cat = { a: o.lead, bass: o.pizz, pattern: o.tip, dyn: 0.42, ...extra }, tree = { b: o.tree, bass: o.arco, pattern: 'choral', dyn: 0.5, ...extra };
  return [sec(which + 'q', g.q, which === 'g1' ? cat : tree), sec(which + 'r', g.r, which === 'g1' ? tree : cat),
    sec(which + 'x', g.fight, { a: o.lead, b: o.tree, bass: o.pizz, pattern: o.tip, dyn: [0.5, 0.78], ...extra })];
}
const COMMENT = 'combo5+!combo10 pass=2+!combo10';           // the tree comments at combo 5, plays along at combo 10

function chapter(m, o) {
  const still = o.still, pass = (i) => ({ when: `pass=${i}` });
  const out = [];
  if (m.intro) out.push(sec('intro', m.intro, { bass: o.pizz, pattern: 'none', dyn: 0.6 }));
  out.push(sec('A', { ...m.a, b: null }, { a: o.lead, k: o.comment || o.tree, kWhen: COMMENT, bass: o.pizz, pattern: o.pat, dyn: 0.45 }));
  out[out.length - 1].voices.b = { ...list(o.tree)[0], vel: list(o.tree)[0].vel * 0.75, notes: m.a.b, when: 'combo10' };
  out.push(...talk(m, 'g1', o, { when: 'pass=0' }), ...talk(m, 'g2', o, { when: 'pass=1' }));
  const third = o.fox ? { ...m, g1: { ...m.g1, r: { ...m.g1.r, b: FOX, bass: 'C3/2 C3/2 F2/2 B2/2' } } } : m;
  out.push(...talk(third, 'g1', o, { when: 'pass=2' }));
  if (m.sing && !o.noBridge) {
    const chirp = { k: v('box', 12, 0.4), kWhen: 'pass=1 combo5' };
    out.push(sec('C', m.sing, { a: o.sing, b: o.under, bass: o.arco, pattern: 'choral', dyn: 0.5, ...chirp }));
    out[out.length - 1].voices.a.gate = false;                 // not the cat's tune: it sings with or without stars
    if (o.jingle) {
      out[out.length - 1].when = 'pass=0 pass=1';
      out.push(sec('Cj', { ...m.sing, a: JINGLE, b: null, k: null }, { a: o.sing, bass: o.arco, pattern: 'choral', dyn: 0.5, when: 'pass=2' }));
      out[out.length - 1].voices.a.gate = false;
    }
    out.push(sec('climb', m.climb, { a: o.lead, b: o.under, bass: o.pizz, pattern: o.pat, roll: true, dyn: [0.45, 0.85] }));
  }
  out.push(sec('AB', { ...m.a, bass: m.tuttiBass, k: null }, { a: o.tutti, b: o.treeTutti, bass: o.pizz, pattern: o.pat, bells: true, dyn: 0.8 }));
  out[out.length - 1].voices.cello = { inst: 'arco', oct: -12, vel: 0.5, notes: m.a.b, when: 'combo10' };
  still.forEach((key, i) => out.push(sec('still', m.still[key], { b: o.hush, k: v('box', 12, 0.5), q: { ...o.bell, oct: key === 'ruh' && o.tr < -3 ? 24 : 12 }, pattern: 'choral', dyn: 0.3, ...pass(i) })));
  if (o.mann) out.push(sec('turn', m.turnMann, { q: o.bell, bass: o.arco, pattern: 'choral', dyn: 0.35, ...pass(2) }));
  out.push(sec('turn', m.turn, { a: o.sing, bass: o.arco, pattern: 'choral', dyn: [0.35, 0.5], when: o.mann ? 'pass=0 pass=1' : '' }));
  return { bpm: o.bpm, bar: m.bar, swing: !!o.swing, detune: o.detune || 0, loopFrom: m.intro ? 1 : 0, gateBase: 0.35, mix: o.mix, sections: out.map((s) => ({ ...s, transpose: o.tr })) };
}

const PIZZ = v('bass', 0, 0.85), ARCO = v('arco', 0, 0.6);
const CELLO = v('strings', -12, 0.9), VIOLINS = v('strings', 0, 0.8), HUSH = v('strings', -12, 0.8), UNDER = v('strings', -12, 0.55), BELL = v('box', 12, 0.8);
const base = { pizz: PIZZ, arco: ARCO, tree: CELLO, treeTutti: VIOLINS, hush: HUSH, under: UNDER, bell: BELL, tip: 'tiptoe', pat: 'walk' };

const ch1 = chapter(C44, { ...base, tr: 2, bpm: 96, lead: v('box', 12, 0.8), sing: v('zither', 0, 0.8), tutti: [v('box', 12, 0.8), v('zither', 0, 0.45)], still: ['alle', 'ruh', 'plain'], mann: true });

const TUBA = v('tuba', 0, 0.8);
const ch2 = chapter(C34, { ...base, tr: -2, bpm: 142, lead: [v('organ', 0, 0.85), v('organ', 12, 0.3)], sing: v('zither', 0, 0.9), tutti: [v('organ', 0, 0.8), v('organ', 12, 0.3), v('box', 12, 0.45)],
  pizz: TUBA, arco: v('tuba', 0, 0.55), tree: [v('brass', -12, 0.8), v('strings', -12, 0.5)], comment: v('brass', -12, 0.6), treeTutti: [v('brass', -12, 0.8), v('strings', -12, 0.7)],
  pat: 'oompah3', tip: 'oompah3', still: ['tannen', 'glocken', 'plain'], detune: 6 });

const forest = { ...base, lead: v('zither', 0, 0.9), sing: v('zither', 0, 0.8), pizz: v('bass', -12, 0.75), arco: v('arco', -12, 0.6), tip: 'none', pat: 'sparse' };
const ch3 = (() => {
  const f = chapter(C68, { ...forest, tr: 7, bpm: 84, tutti: v('zither', 0, 0.8), noBridge: true, still: ['stille', 'ruh', 'plain'] });
  const o = { transpose: 7 };
  // half the theme before and half after the dialogue: 42 bars instead of 58
  const A = { ...sec('A', C68.half1, { a: forest.lead, k: forest.tree, kWhen: 'combo5 pass=2', bass: forest.arco, pattern: 'sparse', dyn: 0.4 }), ...o };
  const AB = { ...sec('AB', C68.half2, { a: [v('zither', 0, 1), v('zither', -12, 0.5)], b: CELLO, bass: v('arco', -12, 0.8), pattern: 'sparse', bells: true, dyn: 0.95 }), ...o };
  return { ...f, sections: f.sections.map((s) => (s.name === 'A' ? A : s.name === 'AB' ? AB : s)) };
})();

const ch4 = chapter(SWING, { ...base, tr: -4, bpm: 104, swing: true, lead: v('box', 12, 0.85), sing: v('piano', 0, 0.9), tutti: [v('box', 12, 0.85), v('piano', 0, 0.5)],
  pat: 'swing4', tip: 'tiptoe', still: ['plain', 'ruh', 'plain'], jingle: true, hush: v('strings', -12, 1) });

const FLUTE = `G4/1 E4/.5 G4/.5 G4/1 E4/.5 G4/.5 F4/1 D4/.5 F4/.5 E4/1 -/1 E4/.5 E4/.5 G4/.5 -/.5 E4/.5 B4/.5 C5/1 ${ASK}
  ${HOOK} G4/.5 A4/.5 -/.5 B4/.5 -/1 B4/.5 -/.5 C5/2 -/2`;
const ch5 = (() => {
  const f = chapter(C44, { ...base, tr: 3, bpm: 100, lead: [v('piano', 0, 0.95), v('piano', 12, 0.3)], sing: v('zither', 0, 0.8), tutti: [v('piano', 0, 0.95), v('piano', 12, 0.35), v('box', 12, 0.25)], treeTutti: [v('strings', -12, 0.95)],
    hush: v('strings', -12, 1), tip: 'none', pat: 'parlour', still: ['plain', 'froh', 'plain'], fox: true });
  // the school recorder practises "Ihr Kinderlein, kommet" until the cat's tune gets in the way
  f.sections[0] = { name: 'floete', chords: 'C G7/C C F/G C G7 C', bpm: 84, pattern: 'none', dyn: 0.6, voices: { a: { inst: 'recorder', oct: 12, star: true, vel: 0.6, notes: FLUTE } } };
  return f;
})();

const ch6 = (() => {
  const f = chapter({ ...TIRED, intro: null }, { ...base, tr: -3, bpm: 82, lead: [v('organ', 0, 0.55), v('organ', 12, 0.45)], sing: [v('piano', 0, 0.55), v('piano', 12, 0.5)], tutti: [v('organ', 0, 0.6), v('organ', 12, 0.45), v('piano', 12, 0.5)], treeTutti: [v('strings', -12, 0.95)],
    pat: 'sleepy', tip: 'none', noBridge: true, still: ['alle', 'froh', 'ruh'], detune: 10 });
  return f;
})();

// ---- bosses: a carol after every hit, then the next phase. phase 4 = after the third hit --------------
const phases = (o, parts) => ({ gateBase: 0.85, loopFrom: 1, start: 1, ...o, sections: parts.map((s) => ({ ...s, transpose: o.tr })) });
const fill = (chords, q, o) => sec('fill', { chords, q }, { when: 'never', dyn: 0.7, ...o });
const only = (n, s) => list(s).map((x) => ({ ...x, when: `phase=${n}` }));

const detlef = phases({ tr: -5, bpm: 126, bar: 3, phaseBpm: 6 }, [
  fill('G7 Cm', 'B4/.5 B4/.5 A4/.5 G4/1.5 Eb5/.5 Eb5/.5 D5/.5 C5/1.5', { q: v('brass', 0, 0.8), pattern: 'oompah3', wood: true }),
  // 1: the tuba tries the cat's tune and means to be menacing
  ...only(1, sec('d1', { ...M34.a, b: null, k: null, bass: null }, { a: [v('tuba', -12, 1), v('brass', -12, 0.6)], pattern: 'oompah3', wood: true, dyn: 0.6 })),
  ...only(2, talk(M34, 'g1', { lead: v('zither', 0, 0.9), tree: [v('tuba', -12, 0.9), v('brass', -12, 0.5)], pizz: v('tuba', 0, 0.6), arco: null, tip: 'oompah3' }, { wood: true, tacet: 0, dyn: 0.95 })),
  ...only(3, sec('d3', { ...M34.a, k: null }, { a: [v('brass', 0, 0.8), v('zither', 12, 0.4)], b: v('strings', -12, 1), bass: TUBA, pattern: 'oompah3', wood: true, dyn: 1 })),
]);
const gans = phases({ tr: 5, bpm: 138, bar: 4, phaseBpm: 6 }, [
  fill('F/G', 'C4/.5 D4/.5 E4/.5 F4/.5 G4/.5 G4/.5 G4/.5 G4/.5', { q: v('organ', 0, 0.9), pattern: 'polka' }),
  ...only(1, sec('g1', { ...C44.a, b: null, k: null }, { a: v('organ', 0, 0.85), bass: PIZZ, pattern: 'polka', dyn: 0.6 })),
  ...only(2, talk(C44, 'g1', { lead: v('organ', 0, 0.85), tree: v('brass', -12, 0.9), pizz: PIZZ, arco: PIZZ, tip: 'polka' }, { dyn: 0.75, tacet: 0, pattern: 'polka' })),
  ...only(2, sec('g2k', { ...C44.a, b: null }, { a: v('organ', 0, 0.85), k: v('brass', -12, 0.8), bass: PIZZ, pattern: 'polka', dyn: 0.8 })),
  ...only(3, sec('g3', { ...C44.a, k: null }, { a: [v('organ', 0, 0.85), v('zither', 0, 0.5)], b: [v('brass', -12, 0.8), v('strings', -12, 0.6)], bass: PIZZ, pattern: 'polka', bells: true, dyn: 1 })),
]);
const march = (m) => ({ ...m, a: m.a && dotted(m.a) });
const Mdot = { a: march(M44.a), g1: { q: march(M44.g1.q), r: M44.g1.r, fight: march(M44.g1.fight) } };
const nuss = phases({ tr: 2, bpm: 120, bar: 4 }, [
  fill('Fm/Cm Ddim/G7', 'C4/1 C4/1 G4/1 G4/1 Ab4/1 Ab4/1 G4/2', { q: [v('brass', 0, 0.7), v('box', 12, 0.4)], pattern: 'march' }),
  ...only(1, talk(Mdot, 'g1', { lead: v('brass', 0, 0.75), tree: v('strings', -12, 1), pizz: PIZZ, arco: ARCO, tip: 'march' }, { pattern: 'march', tacet: 0, dyn: 0.7 })),
  ...only(2, sec('n2', { ...Mdot.a, b: null }, { a: v('brass', 0, 0.8), k: v('strings', -12, 1), bass: PIZZ, pattern: 'march', dyn: 0.8 })),
  ...only(3, sec('n3', { ...Mdot.a, k: null }, { a: [v('brass', 0, 0.8), v('box', 12, 0.4)], b: v('strings', -12, 1), bass: PIZZ, pattern: 'march', bells: true, dyn: 0.85 })),
]);
const saugi = phases({ tr: 4, bpm: 176, bar: 4 }, [
  fill('Cm Cm', 'G4/1 G4/1 G4/2 G4/1 G4/1 G4/2', { q: v('box', 12, 0.9), pattern: 'techno' }),
  ...only(1, sec('s1', { chords: AUG.a.chords, a: AUG.heads }, { a: v('organ', 0, 0.85), pattern: 'techno', dyn: 0.6 })),
  ...only(2, talk(AUG, 'g1', { lead: v('organ', 0, 0.85), tree: v('strings', -12, 1), tip: 'techno' }, { pattern: 'techno', tacet: 0, dyn: 0.8 })),
  ...only(3, sec('s3', { ...AUG.a, k: null, bass: null }, { a: [v('organ', 0, 0.85), v('zither', 0, 0.5)], b: v('strings', -12, 1), pattern: 'techno', dyn: 0.85 })),
  // the lap of honour: the carol ends, the cat rides
  ...only(4, sec('lap', { chords: 'Eb Cm', q: 'G4/1 Bb4/1 Eb4/1.5 F4/.5 G4/4' }, { q: v('box', 12, 0.9), pattern: 'techno', bells: true, dyn: 0.9 })),
  ...only(4, sec('lap2', { ...AUG.a, k: null, bass: null }, { a: [v('box', 12, 0.8), v('organ', 0, 0.6)], b: v('strings', -12, 1), pattern: 'techno', bells: true, dyn: 0.95 })),
]);
// The tree: B leads, A fights its way back, a little more with every tier (each a semitone up).
const TREE = [v('strings', 0, 0.8), v('strings', -12, 0.9)], PAW = v('box', 12, 0.75);
const baum = phases({ tr: -3, bpm: 100, bar: 4, phaseBpm: 4, start: 0 }, [
  fill('G7/Cm Cm', 'G4/1 C5/.75 C5/.25 C5/1 D5/1 Eb5/.75 Eb5/.25 Eb5/1.5 -/1.5', { q: v('strings', 0, 1), pattern: 'hymn' }),
  ...only(1, sec('t1', { ...M44.a, a: M44.heads, k: null }, { a: PAW, b: TREE, bass: ARCO, pattern: 'hymn', dyn: 0.7 })),
  ...only(2, talk(M44, 'g2', { lead: PAW, tree: TREE, pizz: PIZZ, arco: ARCO, tip: 'tiptoe' }, { tacet: 0, dyn: 0.8 })),
  ...only(2, sec('t2', { ...M44.a, a: M44.odd, k: null }, { a: PAW, b: TREE, bass: ARCO, pattern: 'hymn', dyn: 0.85 })),
  ...only(3, sec('t3', { ...M44.a, b: null }, { a: [v('box', 12, 0.8), v('zither', 0, 0.6)], k: v('strings', -12, 1), bass: PIZZ, pattern: 'march', dyn: 0.85 })),
  ...only(3, sec('t4', { ...M44.a, k: null }, { a: [v('box', 12, 0.8), v('zither', 0, 0.6)], b: TREE, bass: PIZZ, pattern: 'hymn', bells: true, dyn: 1 })),
  // timber: the falling triad once, now in C major, then nothing until the crash
  ...only(4, { ...sec('timber', { chords: 'C C', b: 'C5/2 G4/2 E4/4' }, { b: v('strings', -12, 1), pattern: 'none', dyn: 0.6 }), bpm: 70 }),
  ...only(4, { name: 'quiet', chords: 'C', pattern: 'none', hold: true, voices: {} }),
]);

// ---- title, finale, game over ------------------------------------------------------------------------
const quietTalk = { lead: v('box', 12, 0.75), tree: HUSH, pizz: v('bass', 0, 0.6), arco: ARCO, tip: 'none' };
const title = { bpm: 76, bar: 4, sections: [
  sec('A', { ...C44.a, b: null, k: null }, { a: v('box', 12, 0.75), bass: v('bass', 0, 0.45), pattern: 'musicbox', dyn: 0.35 }),
  ...talk(C44, 'g1', quietTalk, { dyn: 0.45 }),
  sec('AB', { ...C44.a, k: null }, { a: v('box', 12, 0.75), b: v('strings', -12, 0.8), bass: ARCO, pattern: 'musicbox', dyn: 0.75 }),
  sec('still', C44.still.ruh, { b: HUSH, q: BELL, pattern: 'choral', dyn: 0.3 }),
  sec('turn', C44.turn, { a: v('piano', 0, 0.7), bass: ARCO, pattern: 'choral', dyn: 0.35 }),
] };
const finale = { bpm: 88, bar: 4, loopFrom: 0, sections: [
  sec('B', { ...C44.a, a: null, k: null }, { b: v('strings', -12, 0.9), bass: ARCO, pattern: 'musicbox', dyn: 0.4 }),     // the tree, standing again
  ...talk(C44, 'g2', { ...quietTalk, tree: CELLO, tip: 'tiptoe', arco: ARCO }, { dyn: 0.45 }),
  sec('AB', { ...C44.a, bass: C44.tuttiBass, k: null }, { a: [v('box', 12, 0.8), v('piano', 0, 0.6)], b: TREE, bass: PIZZ, pattern: 'walk', bells: true, dyn: 0.8 }),
  sec('C', C44.sing, { a: v('zither', 0, 0.8), b: UNDER, k: v('box', 12, 0.4), bass: ARCO, pattern: 'choral', dyn: 0.5 }),
  sec('climb', C44.climb, { a: [v('box', 12, 0.7), v('piano', 0, 0.6)], b: UNDER, bass: PIZZ, pattern: 'walk', roll: true, dyn: [0.5, 1] }),
  sec('AB2', { ...C44.a, bass: C44.tuttiBass, k: null }, { a: [v('box', 12, 0.85), v('zither', 0, 0.6), v('brass', 0, 0.4)], b: TREE, bass: PIZZ, pattern: 'hymn', bells: true, dyn: 0.95 }),
  sec('win', { chords: 'F/C Dm/G7 C C',
    a: 'A4/.5 A4/.5 C5/.5 -/.5 G4/.5 G4/.5 E5/.5 -/.5 F4/.5 F4/.5 D5/.5 -/.5 D5/.5 E5/.5 F5/.5 D5/.5 E5/1 E5/1 G5/1 -/1 E5/1 D6/1 C6/2',
    q: '-/8 E5/1 E5/1 G5/1 -/1 E5/1 D6/1 C6/2',
    b: 'F4/2 E4/2 A4/2 B4/1 D5/1 C5/2 G4/1 E4/1 C4/4', bass: 'A2/2 C3/2 D3/2 G3/2 C3/2 E3/1 G3/1 C3/4' },
  { a: [v('piano', 0, 0.8), v('zither', 0, 0.6)], q: v('box', 0, 0.9), b: TREE, bass: ARCO, pattern: 'hymn', bells: true, dyn: 1 }),
  sec('froh', { chords: 'C/F C C', q: 'G4/2 A4/2 G4/1.5 F4/.5 E4/2 -/4', bass: 'C3/2 F3/2 C3/8' }, { q: BELL, bass: ARCO, pattern: 'choral', dyn: 0.4 }),
] };
const over = { bpm: 66, bar: 4, once: true, sections: [
  sec('over', { chords: 'Cm Fm/G7', a: `${HOOKm} Ab4/.5 G4/.5 -/.5 Eb4/.5 D4/2`, bass: 'C3/4 F2/2 G2/2' }, { a: v('piano', 0, 0.95), bass: ARCO, pattern: 'choral', dyn: 0.5 }),
  { ...sec('plink', { chords: 'C', a: '-/1 E4/1 -/1 C5/.5 -/.5' }, { a: v('box', 12, 0.8), pattern: 'none', dyn: 0.5 }), bpm: 92 },
] };

export const TUNES = { title, ch1, ch2, ch3, ch4, ch5, ch6, detlef, gans, nuss, saugi, baum, finale, over };
