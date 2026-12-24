// Melodies: complete tunes, all public domain. Token = pitch/beats, beats are QUARTER notes, '-' = rest.
// bar = quarters per bar, pick = pickup quarters before bar 1, bpm = quarters per minute.
// chords: one entry per bar after the pickup; 'A/B' = first half A, second half B (a chord change, not a slash bass).
export const SONGS = {
  alle: { title: 'Alle Jahre wieder', key: 'Eb', bar: 4, pick: 0, bpm: 92,
    chords: 'Eb Eb/Bb Ab Bb Eb/Ab Eb/Bb Ab/Bb Eb',
    melody: `Bb4/1.5 C5/0.5 Bb4/1 Ab4/1 G4/2 F4/2 Eb4/1 F4/0.5 G4/0.5 Ab4/1 G4/1 F4/4
      G4/1 Bb4/1 C5/1 Bb4/1 Eb5/2 D5/2 C5/1 Bb4/0.5 Ab4/0.5 G4/0.5 Ab4/0.5 Bb4/1 G4/4` },
  glocken: { title: 'Süßer die Glocken nie klingen', key: 'F', bar: 3, pick: 0, bpm: 132,
    chords: 'F C C F F Bb F/C F C7 C7/F C7 C7/F F Bb F/C F',
    melody: `A4/0.75 A4/0.25 A4/0.5 A4/0.5 G4/0.5 A4/0.5 C5/1.5 G4/1.5 G4/0.75 G4/0.25 G4/0.5 G4/0.5 F4/0.5 G4/0.5 A4/2 -/1
      C5/0.75 Bb4/0.25 A4/0.5 A4/0.5 G4/0.5 F4/0.5 F5/1.5 D5/1.5 C5/0.75 D5/0.25 C5/0.5 C5/0.5 Bb4/0.5 G4/0.5 F4/1.5 -/1.5
      G4/0.75 G4/0.25 G4/0.5 A4/0.5 A4/0.5 -/0.25 A4/0.25 C5/0.5 Bb4/0.5 Bb4/0.5 A4/1.5 G4/0.75 G4/0.25 G4/0.5 A4/0.5 A4/0.5 -/0.25 A4/0.25 C5/0.5 Bb4/0.5 Bb4/0.5 A4/1.5
      C5/0.75 Bb4/0.25 A4/0.5 A4/0.5 G4/0.5 F4/0.5 F5/1.5 D5/1.5 C5/0.75 D5/0.25 C5/0.5 C5/0.5 Bb4/0.5 G4/0.5 F4/1.5 -/1.5` },
  tannen: { title: 'O Tannenbaum', key: 'G', bar: 3, pick: 1, bpm: 96,
    chords: 'G G/Em Am/D G G/C D7 D7 G G G/Em Am/D G',
    melody: `D4/1
      G4/0.75 G4/0.25 G4/1 A4/1 B4/0.75 B4/0.25 B4/1.5 G4/0.5 A4/0.5 B4/0.5 C5/1 F#4/1 A4/1 G4/1 -/0.5 B4/0.5
      D5/0.5 B4/0.5 E5/1.5 D5/0.5 D5/0.75 C5/0.25 C5/1.5 C5/0.5 C5/0.5 A4/0.5 D5/1.5 C5/0.5 C5/0.75 B4/0.25 B4/1 D4/1
      G4/0.75 G4/0.25 G4/1 A4/1 B4/0.75 B4/0.25 B4/1.5 G4/0.5 A4/0.5 B4/0.5 C5/1 F#4/1 A4/1 G4/1` },
  stille: { title: 'Stille Nacht', key: 'C', bar: 3, pick: 0, bpm: 84,
    chords: 'C C G C F C F C G C C/G C',
    melody: `G4/0.75 A4/0.25 G4/0.5 E4/1.5 G4/0.75 A4/0.25 G4/0.5 E4/1.5 D5/1 D5/0.5 B4/1.5 C5/1 C5/0.5 G4/1.5
      A4/1 A4/0.5 C5/0.75 B4/0.25 A4/0.5 G4/0.75 A4/0.25 G4/0.5 E4/1.5 A4/1 A4/0.5 C5/0.75 B4/0.25 A4/0.5 G4/0.75 A4/0.25 G4/0.5 E4/1.5
      D5/1 D5/0.5 F5/0.75 D5/0.25 B4/0.5 C5/1.5 E5/1 -/0.5 C5/0.5 G4/0.5 E4/0.5 G4/0.75 F4/0.25 D4/0.5 C4/2.5 -/0.5` },
  kinder: { title: 'Ihr Kinderlein, kommet', key: 'C', bar: 2, pick: 0.5, bpm: 104,
    chords: 'C C G7 C C C G7 C G G7 C F C C G7 C',
    melody: `G4/0.5
      G4/1 E4/0.5 G4/0.5 G4/1 E4/0.5 G4/0.5 F4/1 D4/0.5 F4/0.5 E4/1 -/0.5 G4/0.5
      G4/1 E4/0.5 G4/0.5 G4/1 E4/0.5 G4/0.5 F4/1 D4/0.5 F4/0.5 E4/1 -/0.5 E4/0.5
      D4/1 D4/0.5 D4/0.5 F4/1 F4/0.5 F4/0.5 E4/1 E4/0.5 E4/0.5 A4/1 -/0.5 A4/0.5
      G4/1 G4/0.5 G4/0.5 C5/1 G4/0.5 E4/0.5 G4/1 F4/0.5 D4/0.5 C4/1 -/0.5` },
  winter: { title: 'Winter, ade', key: 'G', bar: 1.5, pick: 0, bpm: 100,
    chords: 'G G G/D7 G G D7 D7 G G D G/D7 G',
    melody: `B4/0.5 B4/0.5 A4/0.5 G4/1.5 B4/0.5 B4/0.5 A4/0.5 G4/1.5
      B4/0.5 C5/0.5 D5/0.5 D5/0.5 C5/0.25 B4/0.25 C5/0.5 A4/0.5 B4/0.5 C5/0.5 C5/0.5 B4/0.25 A4/0.25 B4/0.5
      B4/0.5 B4/0.5 C5/0.5 D5/1.5 B4/0.5 B4/0.5 A4/0.5 G4/1.5` },
  fuchs: { title: 'Fuchs, du hast die Gans gestohlen', key: 'F', bar: 2, pick: 0, bpm: 132,
    chords: 'F F Bb F Bb F C7 F C F C7 F C F',
    melody: `F4/0.5 G4/0.5 A4/0.5 Bb4/0.5 C5/0.5 C5/0.5 C5/0.5 C5/0.5 D5/0.5 Bb4/0.5 F5/0.5 D5/0.5 C5/1 -/1
      D5/0.5 Bb4/0.5 F5/0.5 D5/0.5 C5/1 -/1 C5/0.5 Bb4/0.5 Bb4/0.5 Bb4/0.5 Bb4/0.5 A4/0.5 A4/0.5 A4/0.5
      A4/0.5 G4/0.5 G4/0.5 C4/0.5 A4/1 -/1 C5/0.5 Bb4/0.5 Bb4/0.5 Bb4/0.5 Bb4/0.5 A4/0.5 A4/0.5 A4/0.5
      A4/0.5 G4/0.5 G4/0.5 A4/0.5 F4/1 -/1` },
  mann: { title: 'Morgen kommt der Weihnachtsmann', key: 'C', bar: 4, pick: 0, bpm: 120,
    chords: 'C F/C F/C G/C C/F C/G C/F C/G C F/C F/C G/C',
    melody: `C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2
      G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2
      C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2` },
  jingle: { title: 'Jingle Bells (Refrain)', key: 'G', bar: 4, pick: 0, bpm: 168,
    chords: 'G G G G C G A7 D7 G G G G C G D7 G',
    melody: `B4/1 B4/1 B4/2 B4/1 B4/1 B4/2 B4/1 D5/1 G4/1.5 A4/0.5 B4/4
      C5/1 C5/1 C5/1.5 C5/0.5 C5/1 B4/1 B4/1 B4/0.5 B4/0.5 B4/1 A4/1 A4/1 B4/1 A4/2 D5/2
      B4/1 B4/1 B4/2 B4/1 B4/1 B4/2 B4/1 D5/1 G4/1.5 A4/0.5 B4/4
      C5/1 C5/1 C5/1.5 C5/0.5 C5/1 B4/1 B4/1 B4/0.5 B4/0.5 D5/1 D5/1 C5/1 A4/1 G4/4` },
  froh: { title: 'O du fröhliche', key: 'F', bar: 4, pick: 0, bpm: 88,
    chords: 'F/Bb F F/Bb F F Bb/C C/G C C Gm F F F/Bb Bb/F F/C7 F',
    melody: `C5/2 D5/2 C5/1.5 Bb4/0.5 A4/1 Bb4/1 C5/2 D5/2 C5/1.5 Bb4/0.5 A4/1 Bb4/1
      C5/2 C5/2 D5/2 E5/1 F5/1 E5/2 D5/2 E5/2 -/2
      G4/1.5 A4/0.5 G4/1 A4/1 Bb4/1.5 C5/0.5 Bb4/2 A4/1.5 Bb4/0.5 A4/1 Bb4/1 C5/1.5 D5/0.5 C5/2
      F5/1 E5/1 D5/1 C5/1 F5/1 D5/1 C5/1 Bb4/1 A4/2 G4/2 F4/2 -/2` },
};
