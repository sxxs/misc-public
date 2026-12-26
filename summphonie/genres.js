// Styles that need more than a pattern: the ones where players take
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
  chip: [
    { lead: ['pulse', 74, 0.72], second: ['square', 62, 0.6], room: 0.35 },
    { lead: ['square', 71, 0.78], second: ['pulse', 62, 0.55], room: 0.35 },
    { lead: ['pulse', 77, 0.68], second: ['chip', 62, 0.8], room: 0.5 },
    { lead: ['square', 74, 0.78], second: ['pulse', 64, 0.55], room: 0.35 },
  ],
  electro: [
    { lead: ['saw', 71, 1.05], second: ['pluck', 64, 1.8], room: 0.9 },
    { lead: ['pluck', 72, 2.6], second: ['hollow', 60, 0.75], room: 0.9 },
    { lead: ['hollow', 72, 1.1], second: ['pluck', 66, 1.8], room: 1.4 },
    { lead: ['saw', 74, 1.05], second: ['hollow', 60, 0.75], room: 1.2 },
  ],
}

// When both themes come together, more players join the first one:
// the same line in another octave, or chord notes right below it.
export const joins = {
  orchestra: { unison: [['strings', 0, 0.3], ['violin', 12, 0.2]] },
  swing: { block: ['brass', 0.2] },
  children: { unison: [['glocken', 12, 0.15]] },
  chip: { unison: [['square', -12, 0.26], ['blip', 12, 0.24]] },
  electro: { unison: [['saw', 12, 0.16]], block: ['hollow', 0.2] },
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

// Accents in jazz come before the beat. Notes on the first and third beat of a
// bar move an eighth forward, if the note before them can spare it.
export function push(notes, from) {
  const out = notes.map((n) => ({ ...n }))
  let last = -9
  out.forEach((n, i) => {
    const before = out[i - 1]
    if (!before || n.at < from || n.at % 2 || n.at - last < 3) return
    if (n.end - n.at < 1 || n.at - before.at < 1) return
    last = n.at
    n.at -= 0.5
    n.push = true
    before.end = Math.min(before.end, n.at)
  })
  return out
}

// One bar for the second theme: [beat, length, height above the lowest note in
// semitones, bent to the chord later]. All of them leave air at the end. Take the one that gets least in the way of the melody.
const riffs = [
  [[0, 1, 7], [1.5, 0.5, 3], [2.5, 1, 0]],
  [[0.5, 0.5, 0], [1, 0.5, 4], [1.5, 1.5, 9]],
  [[1, 0.5, 9], [1.5, 0.5, 7], [2, 0.5, 4], [2.5, 1, 0]],
  [[0, 0.5, 0], [0.5, 1, 7], [2, 0.5, 9], [2.5, 1, 4]],
]
export function riff(notes) {
  const hits = (bar) =>
    [0, 4, 8].reduce(
      (sum, start) => sum + bar.filter(([at]) => notes.some((n) => Math.abs(n.at - start - at) < 0.2)).length,
      0,
    ) / bar.length
  return riffs.reduce((a, b) => (hits(b) < hits(a) - 0.01 ? b : a))
}

// How a horn shapes a note: eighths off the beat and quarters short, long
// notes scooped from below with a vibrato that comes late.
export function phrase(n, seconds) {
  const length = n.end - n.at
  const short = length <= 0.55 ? n.at % 1 > 0.4 : length <= 1.05
  const dur = seconds * (short ? 0.62 : 0.94)
  const deep = length >= 1 && !short ? 0.9 : n.at % 1 > 0.4 ? 0.35 : 0
  const bend = (t) =>
    -deep * Math.exp(-t / 0.045) +
    (length >= 1.5 ? 0.22 * Math.min(1, Math.max(0, t - 0.3) / 0.4) * Math.sin(33 * t) : 0)
  return { dur, bend }
}

function swing({ play, drum, changes, level, first, total, fill, end, solo, tune, hands, near }) {
  if (end) {
    // A short hit, then the last chord.
    const c = changes[0],
      v = hands[0]
    for (const [at, dur] of [[0, 0.25], [0.5, 2.8]]) {
      for (const p of spread(v, 12)) play('brass', c.at + at, dur, p, 0.24)
      v.forEach((p) => play('piano', c.at + at, dur, p, 0.3))
      drum('kick', c.at + at, 0.5)
      drum('snare', c.at + at, 0.3)
    }
    play('contrabass', c.at + 0.5, 2.8, near(c.root, 38), 0.6)
    drum('crash', c.at + 0.5, 0.3)
    return
  }
  // Before the last chorus the band stops for a bar and the drums lead in.
  const stop = solo && fill ? first + total - 4 : Infinity
  const quiet = (at) => at >= stop + 0.4
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 38),
      next = changes[index + 1]
    // Walking bass: root, chord notes, and a half step into the next root.
    const walk = [root, near(c.tones[1], root + 2), near(c.tones[2], root + 4), near(c.tones[1], root + 2)]
    for (let k = 0; k < c.beats; k++) {
      if (quiet(c.at + k)) continue
      const goal = next && near(next.root, root)
      const pitch = k && k === c.beats - 1 ? (next ? goal + (goal > walk[k - 1] ? -1 : 1) : walk[2]) : walk[k % 4]
      play('contrabass', c.at + k, c.at + k === stop ? 0.4 : 0.92, pitch, k % 2 ? 0.62 : 0.56, { wet: 0.08 })
    }
    // The piano comps around the beat, sparsely under a solo.
    for (let k = 0; k < c.beats; k += 2) {
      const at = c.at + k,
        bar = Math.round((at - first) / 2) % 4
      if (at === stop) {
        v.forEach((p) => play('piano', at, 0.25, p, 0.3, { pan: -0.3 }))
        spread(v, 12).forEach((p) => play('brass', at, 0.22, p, 0.2, { pan: 0.3 }))
      }
      if (at >= stop) continue
      for (const [on, dur] of level < 0.5 ? [[[1.5, 0.3]], []][bar % 2] : [[[0, 0.4], [1.5, 0.3]], [[0.5, 0.3]], [[1, 0.4]], [[0.5, 0.3], [1.5, 0.3]]][bar])
        v.forEach((p) => play('piano', at + on, dur, p, 0.24, { pan: -0.3, wet: 0.1 }))
    }
    if (level === 2) v.forEach((p) => play('sax', c.at, c.beats * 0.95, p, 0.08, { pan: -0.2 }))
  })
  // The brass answers where the melody holds a note or rests: two hits off
  // the beat, never on top of an entry.
  const hits = []
  if (level >= 0.5)
    for (let at = first + 0.5; at < Math.min(stop, first + total - 0.5); at += 1) {
      const free = !tune.some((n) => n.at > at - 0.8 && n.at < at + 0.45)
      const bar = Math.floor((at - first) / 4)
      if (free && hits.filter((h) => Math.floor((h - first) / 4) === bar).length < 2) hits.push(at)
    }
  hits.forEach((at, i) => {
    const index = changes.findLastIndex((c) => c.at <= at + 0.5)
    const long = i % 2 === 1
    spread(hands[index], 12).forEach((p) => play('brass', at, long ? 0.6 : 0.2, p, level === 2 ? 0.2 : 0.15, { pan: 0.3 }))
    drum('snare', at, 0.16)
  })
  for (let k = 0; k < total; k++) {
    const at = first + k,
      off = k % 2
    if (at >= stop) {
      // Growing eighths and accents instead of time.
      const bar = k - (total - 4)
      drum('kick', at, bar ? 0.3 : 0.5)
      if (!bar) drum('crash', at, 0.16)
      for (const [when, vel] of [[], [[0, 0.2], [0.5, 0.3]], [[0, 0.24], [0.5, 0.36]], [[0, 0.3], [0.33, 0.34], [0.66, 0.42]]][bar])
        drum('snare', at + when, vel)
      if (bar) drum('pedal', at, 0.2)
      continue
    }
    drum('ride', at, off ? 0.21 : 0.17)
    if (off) {
      drum('ride', at + 0.5, 0.12)
      drum('pedal', at, 0.26)
    }
    if (level >= 0.5) drum('kick', at, 0.18)
    if (level === 2 && off) drum('snare', at, 0.24)
    else if (level >= 0.5 && k % 4 === 3) drum('snare', at + 0.5, 0.1)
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

// A console has only a few voices: chords are played as very fast arpeggios.
function chip({ play, drum, changes, level, first, total, fill, end, hands, near }) {
  if (end) {
    const c = changes[0]
    const v = [...hands[0], ...spread(hands[0], 12)]
    v.forEach((p, i) => play('blip', c.at + i / 8, 0.2, p + 12, 0.5))
    hands[0].forEach((p) => play('square', c.at + 1, 1.6, p, 0.26))
    play('chip', c.at, 2.6, near(c.root, 45), 0.62)
    drum('kick8', c.at, 0.6)
    drum('crash8', c.at + 1, 0.3)
    return
  }
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 45)
    const run = [v[0], v[1], v[2], v[0] + 12]
    const pace = level === 0 ? 2 : 4
    for (let k = 0; k < c.beats * pace; k++) {
      const up = level === 2 && Math.floor(k / 4) % 2 ? 12 : 0
      play('blip', c.at + k / pace, 0.9 / pace, run[k % 4] + 12 + up, k % 4 ? 0.3 : 0.4, { pan: k % 2 ? 0.35 : -0.35, wet: 0.05 })
    }
    for (let k = 0; k < c.beats * 2; k++) {
      if (level === 0 && k % 2) continue
      play('chip', c.at + k / 2, level ? 0.42 : 0.9, root + (k % 2 ? 12 : 0), 0.62, { wet: 0.02 })
    }
  })
  for (let k = 0; k < total; k++) {
    const at = first + k,
      roll = fill && k >= total - 2
    if (level === 0) {
      drum('hat8', at + 0.5, 0.14)
      continue
    }
    if (k % 2 === 0) drum('kick8', at, 0.62)
    else if (!roll) drum('snare8', at, level === 2 ? 0.42 : 0.34)
    if (k % 4 === 2) drum('kick8', at + 0.5, 0.42)
    for (const [when, vel] of [[0, 0.17], [0.5, 0.2], ...(level === 2 ? [[0.75, 0.12]] : [])]) drum('hat8', at + when, vel)
    if (roll) for (let n = 0; n < 4; n++) drum('snare8', at + n / 4, 0.16 + 0.05 * n + 0.08 * (k - total + 2))
  }
  if (level === 2) drum('crash8', first, 0.24)
}

// Four to the floor, the bass between the beats, a long rise before the drop.
function electro({ play, drum, changes, level, first, total, fill, end, hands, near }) {
  if (end) {
    const c = changes[0]
    hands[0].forEach((p) => {
      play('pluck', c.at, 1.2, p + 12, 0.5)
      play('pad', c.at, 3, p, 0.4)
    })
    play('sub', c.at, 2.6, near(c.root, 36), 0.8)
    drum('kickE', c.at, 0.8)
    drum('crashE', c.at, 0.34)
    return
  }
  const stop = fill ? first + total - 2 : Infinity
  changes.forEach((c, index) => {
    const v = hands[index],
      root = near(c.root, 36)
    for (let k = 0; k < c.beats; k++) {
      const at = c.at + k
      // Starting anew after every beat makes the pad breathe with the drum.
      v.forEach((p, i) => play('pad', at + (level ? 0.2 : 0), level ? 0.72 : 1, p, level === 2 ? 0.42 : 0.5, { pan: (i - 1) * 0.5, wet: 0.35 }))
      if (at >= stop) continue
      if (level === 0) play('sub', at, 0.9, root, 0.5)
      else
        for (const [when, up] of level === 2 ? [[0.25, 0], [0.5, 0], [0.75, 12]] : [[0.5, 0]])
          play('sub', at + when, 0.22, root + up, 0.74, { wet: 0.02 })
    }
    // Three, three, two: the pattern of half the dance floor.
    if (level)
      for (let k = 0; k < c.beats * 4; k++) {
        if (level < 2 && ![0, 3, 6].includes(k % 8)) continue
        const p = [v[0], v[1], v[2], v[1]][k % 4] + 12
        play('pluck', c.at + k / 4, 0.24, p, [0, 3, 6].includes(k % 8) ? 0.42 : 0.2, { pan: k % 2 ? 0.45 : -0.45, wet: 0.3 })
      }
  })
  for (let k = 0; k < total; k++) {
    const at = first + k
    if (level === 0) {
      drum('hatE', at + 0.5, 0.2)
      continue
    }
    if (at < stop) {
      drum('kickE', at, 0.52)
      drum('openE', at + 0.5, level === 2 ? 0.15 : 0.11)
      if (k % 2) drum('clapE', at, level === 2 ? 0.27 : 0.21)
      if (level === 2) for (const when of [0.25, 0.75]) drum('hatE', at + when, 0.1)
    }
    if (fill && k >= total - 4) {
      const n = k >= total - 2 ? 4 : 2
      for (let i = 0; i < n; i++) drum('clapE', at + i / n, 0.07 + 0.045 * (k - total + 4) + 0.02 * i)
    }
  }
  if (fill && total >= 4) drum('rise', first + total - 3.2, 0.28)
  if (level === 2) drum('crashE', first, 0.17)
}

export const genres = {
  chip: { write: chip, volume: 0.46, tempo: 125, players: ['chip', 'blip', 'square'] },
  electro: { write: electro, volume: 0.6, tempo: 124, players: ['pad', 'sub', 'pluck', 'hollow'] },
  orchestra: { write: orchestra, volume: 0.8, tempo: 92, players: ['pizz', 'strings', 'contrabass', 'cello', 'brass', 'timpani', 'violin', 'drums'] },
  swing: { write: swing, volume: 0.68, tempo: 124, players: ['piano', 'contrabass', 'brass', 'sax', 'drums'] },
  children: { write: children, volume: 0.75, tempo: 108, players: ['nylon', 'contrabass', 'accordion', 'glocken', 'drums'] },
  christmas: { write: christmas, volume: 0.76, tempo: 96, players: ['piano', 'contrabass', 'choir', 'strings', 'glocken', 'bells', 'drums'] },
}
