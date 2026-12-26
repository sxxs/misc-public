// Four styles that need more than a pattern: the ones where players take
// turns. Every function writes the accompaniment for a few bars. `tools`
// comes from band.js: play, drum, the changes and the level from 0 to 2.

// Own soloists per world, because a big band led by a steel drum is none.
// [instrument, middle of the range, loudness]
export const casts = {
  orchestra: [
    { lead: ['clarinet', 70, 0.62], second: ['cello', 55, 0.52], room: 1.4 },
    { lead: ['flute', 76, 0.95], second: ['horn', 57, 0.62], room: 1.4 },
    { lead: ['oboe', 71, 0.7], second: ['cello', 55, 0.52], room: 1.5 },
    { lead: ['violin', 74, 0.62], second: ['horn', 57, 0.62], room: 1.4 },
  ],
  swing: [
    { lead: ['clarinet', 71, 0.66], second: ['sax', 58, 0.55], room: 0.85 },
    { lead: ['trumpet', 68, 0.66], second: ['trombone', 55, 0.75], room: 0.85 },
    { lead: ['muted', 68, 0.68], second: ['sax', 57, 0.55], room: 1 },
    { lead: ['sax', 63, 0.8], second: ['muted', 70, 0.55], room: 0.9 },
  ],
  children: [
    { lead: ['clarinet', 70, 0.6], second: ['glocken', 82, 0.32], room: 0.8 },
    { lead: ['accordion', 69, 0.66], second: ['marimba', 60, 1.3], room: 0.8 },
    { lead: ['musicbox', 76, 0.95], second: ['clarinet', 60, 0.52], room: 1 },
    { lead: ['recorder', 77, 0.8], second: ['accordion', 60, 0.66], room: 0.9 },
  ],
  christmas: [
    { lead: ['violin', 72, 0.7], second: ['glocken', 82, 0.42], room: 1.3 },
    { lead: ['nylon', 67, 1.4], second: ['celesta', 76, 1.2], room: 1.1 },
    { lead: ['celesta', 76, 1.45], second: ['cello', 55, 0.72], room: 1.4 },
    { lead: ['trumpet', 69, 0.7], second: ['celesta', 77, 1.2], room: 1.4 },
  ],
}

// When both themes come together, more players join the first one:
// the same line in another octave, or chord notes right below it.
export const joins = {
  orchestra: { unison: [['strings', 0, 0.3], ['violin', 12, 0.2]] },
  swing: { block: ['brass', 0.2] },
  children: { unison: [['glocken', 12, 0.15]] },
  christmas: { unison: [['glocken', 12, 0.15]], block: ['choir', 0.16] },
}

// Two chord notes below the melody, close together, as a brass section plays.
export function below(pitch, tones) {
  const found = []
  for (let p = Math.round(pitch) - 3; found.length < 2 && p > pitch - 16; p--)
    if (tones.some((t) => (((Math.round(t) - p) % 12) + 12) % 12 === 0) && (!found.length || found[0] - p > 2)) found.push(p)
  return found
}

const spread = (v, by) => v.map((p) => p + by)

function orchestra({ play, drum, changes, level, first, total, fill, end, hands, near }) {
  if (end) {
    const v = hands[0],
      c = changes[0]
    for (const p of [...v, ...spread(v, 12)]) play('strings', c.at, 3, p, 0.2, { wet: 0.4 })
    v.forEach((p) => play('brass', c.at, 3, p, 0.17))
    play('cello', c.at, 3, near(c.root, 40), 0.34)
    play('contrabass', c.at, 3, near(c.root, 34), 0.5)
    for (let k = 0; k < 12; k++) play('timpani', c.at + k / 8, 0.12, near(c.root, 43), 0.2 + 0.02 * k)
    play('timpani', c.at + 1.5, 1.6, near(c.root, 43), 0.5)
    drum('crash', c.at, 0.32)
    return
  }
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 40)
    if (level < 0.5) {
      // Plucked strings leave the soloist room.
      for (let k = 0; k < c.beats; k++) {
        if (k % 2 === 0) play('pizz', c.at + k, 0.6, root, 0.62)
        else v.forEach((p) => play('pizz', c.at + k, 0.5, p, 0.3))
      }
      return
    }
    play('contrabass', c.at, c.beats * 0.95, near(c.root, 34), 0.5)
    play('cello', c.at, c.beats, root, 0.24, { wet: 0.3 })
    v.forEach((p) => play('strings', c.at, c.beats, p, level === 2 ? 0.17 : 0.14, { wet: 0.4 }))
    for (let k = 0; k < c.beats * 2; k++) play('pizz', c.at + k / 2, 0.4, [v[0], v[1], v[2], v[1]][k % 4] + 12, 0.24, { pan: -0.35 })
    if (level === 2) {
      v.forEach((p) => play('brass', c.at, c.beats * 0.92, p, 0.12, { pan: 0.35 }))
      spread(v, 12).forEach((p) => play('strings', c.at, c.beats, p, 0.12, { wet: 0.4 }))
      play('timpani', c.at, 1, near(c.root, 43), 0.42)
    }
  })
  if (level >= 0.5 && (fill || level === 2)) {
    // The roll grows into the next bar.
    const at = first + total - 1,
      tone = near(changes.at(-1).root, 43)
    for (let k = 0; k < 8; k++) play('timpani', at + k / 8, 0.12, tone, 0.12 + k * 0.035)
  }
  if (level === 2) drum('crash', first, 0.26)
}

function swing({ play, drum, changes, level, first, total, fill, end, hands, near }) {
  if (end) {
    // A short hit, then the last chord.
    const c = changes[0],
      v = hands[0]
    for (const [at, dur] of [[0, 0.25], [0.5, 2.8]]) {
      for (const p of spread(v, 12)) play('brass', c.at + at, dur, p, 0.24)
      v.forEach((p) => play('piano', c.at + at, dur, p, 0.3))
      drum('kick', c.at + at, 0.5)
    }
    play('contrabass', c.at + 0.5, 2.8, near(c.root, 38), 0.6)
    drum('crash', c.at + 0.5, 0.3)
    return
  }
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 38),
      next = changes[index + 1]
    // Walking bass: root, chord notes, and a half step into the next root.
    const walk = [root, near(c.tones[1], root + 2), near(c.tones[2], root + 4), near(c.tones[1], root + 2)]
    for (let k = 0; k < c.beats; k++) {
      const goal = next && near(next.root, root)
      const pitch = k && k === c.beats - 1 ? (next ? goal + (goal > walk[k - 1] ? -1 : 1) : walk[2]) : walk[k % 4]
      play('contrabass', c.at + k, 0.92, pitch, k % 2 ? 0.62 : 0.56, { wet: 0.08 })
    }
    // The piano comps around the beat, sparsely under a solo.
    for (let k = 0; k < c.beats; k += 2) {
      const bar = Math.round((c.at + k - first) / 2) % 4
      for (const [at, dur] of level < 0.5 ? [[[1.5, 0.3]], []][bar % 2] : [[[0, 0.4], [1.5, 0.3]], [[0.5, 0.3]], [[1, 0.4]], [[0.5, 0.3], [1.5, 0.3]]][bar])
        v.forEach((p) => play('piano', c.at + k + at, dur, p, 0.24, { pan: -0.3, wet: 0.1 }))
      if (level >= 1 && bar % 2) spread(v, 12).forEach((p) => play('brass', c.at + k + 1.5, 0.22, p, 0.17, { pan: 0.3 }))
    }
    if (level === 2) v.forEach((p) => play('sax', c.at, c.beats * 0.95, p, 0.08, { pan: -0.2 }))
  })
  for (let k = 0; k < total; k++) {
    const at = first + k,
      off = k % 2
    drum('ride', at, off ? 0.21 : 0.17)
    if (off) {
      drum('ride', at + 0.5, 0.12)
      drum('pedal', at, 0.26)
    }
    if (level >= 0.5) drum('kick', at, 0.18)
    if (level === 2 && off) drum('snare', at, 0.24)
    else if (level >= 0.5 && k % 4 === 3) drum('snare', at + 0.5, 0.12)
    if (fill && k === total - 1) for (const [when, vel] of [[0, 0.24], [0.5, 0.36]]) drum('snare', at + when, vel)
  }
  if (level === 2) drum('crash', first, 0.24)
}

function children({ play, drum, changes, level, first, total, end, hands, near }) {
  if (end) {
    const c = changes[0]
    play('contrabass', c.at, 1.8, near(c.root, 40), 0.62)
    hands[0].forEach((p, i) => play('nylon', c.at + i * 0.07, 2.4, p, 0.45))
    drum('clap', c.at + 1, 0.3)
    drum('clap', c.at + 1.5, 0.3)
    drum('triangle', c.at + 2, 0.25)
    return
  }
  // Oom-pah: bass and chord take turns.
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 40),
      fifth = root + 7 > 46 ? root - 5 : root + 7
    for (let k = 0; k < c.beats; k++) {
      const count = Math.round(c.at + k - first) % 4
      if (count % 2 === 0) play('contrabass', c.at + k, 0.7, count && c.beats > 2 ? fifth : root, 0.58, { wet: 0.1 })
      else {
        v.forEach((p, i) => play('nylon', c.at + k + i * 0.02, 0.5, p, 0.36))
        if (level >= 1) v.forEach((p) => play('accordion', c.at + k, 0.35, p, 0.1, { pan: -0.3 }))
      }
      if (level === 2) v.forEach((p) => play('nylon', c.at + k + 0.5, 0.3, p + 12, 0.16, { pan: 0.35 }))
    }
  })
  drum('triangle', first, 0.16)
  for (let k = 0; k < total; k++) {
    if (level >= 0.5 && k % 2) drum('clap', first + k, level === 2 ? 0.26 : 0.18)
    if (level === 2) for (const half of [0, 0.5]) drum('tamb', first + k + half, half ? 0.08 : 0.13)
  }
}

function christmas({ play, drum, changes, level, first, total, end, hands, near }) {
  const chime = (c, at) => play('bells', at, 3, near(c.tones[0], 72), 0.26, { wet: 0.5 })
  if (end) {
    const c = changes[0],
      v = hands[0]
    play('contrabass', c.at, 3.2, near(c.root, 40), 0.6)
    ;[...v, ...spread(v, 12)].forEach((p, i) => play('piano', c.at + i * 0.1, 3, p, 0.3))
    v.forEach((p) => play('choir', c.at, 3, p, 0.2, { wet: 0.4 }))
    v.forEach((p) => play('strings', c.at, 3, p, 0.17, { wet: 0.4 }))
    chime(c, c.at)
    for (let k = 0; k < 8; k++) drum('sleigh', c.at + k / 4, 0.24 - k * 0.025)
    return
  }
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 40)
    play('contrabass', c.at, c.beats, root, 0.46)
    const notes = [v[0], v[1], v[2], v[1] + 12]
    for (let k = 0; k < c.beats * 2; k++) play('piano', c.at + k / 2, 1, notes[k % 4], k % 4 ? 0.21 : 0.3)
    if (level >= 0.5) v.forEach((p) => play('choir', c.at, c.beats, p, level === 2 ? 0.15 : 0.11, { wet: 0.45 }))
    if (level === 2) v.forEach((p) => play('strings', c.at, c.beats, p + 12, 0.11, { wet: 0.4 }))
  })
  if (level >= 0.5) chime(changes[0], first)
  for (let k = 0; k < total; k++) {
    drum('sleigh', first + k, level < 0.5 ? 0.12 : 0.26)
    if (level >= 0.5) drum('sleigh', first + k + 0.5, 0.14)
    if (level === 2 && k % 2 === 0) drum('kick', first + k, 0.3)
  }
  if (level < 0.5) drum('triangle', first, 0.14)
}

export const genres = {
  orchestra: { write: orchestra, volume: 0.8, tempo: 92, players: ['pizz', 'strings', 'contrabass', 'cello', 'brass', 'timpani', 'violin', 'drums'] },
  swing: { write: swing, volume: 0.68, tempo: 124, players: ['piano', 'contrabass', 'brass', 'sax', 'drums'] },
  children: { write: children, volume: 0.75, tempo: 108, players: ['nylon', 'contrabass', 'accordion', 'glocken', 'drums'] },
  christmas: { write: christmas, volume: 0.76, tempo: 96, players: ['piano', 'contrabass', 'choir', 'strings', 'glocken', 'bells', 'drums'] },
}
