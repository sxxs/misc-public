import { guideKey } from './harmony.js?v=10'
import { genres } from './genres.js?v=10'

// Four harmonic slots per sung part, two under the motif and two under its
// answer. Fit the band's beat to the voice, leaving the lead's timing intact.
const tempo = { free: 94, groove: 93, funk: 109, rock: 125, pop: 110, classical: 84 }
for (const [name, g] of Object.entries(genres)) tempo[name] = g.tempo
const near = (note, register) => note + 12 * Math.round((register - note) / 12)
const sharp = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const flat = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
export function triad(key, degree, offset) {
  const root = key.root + key.scale[degree]
  const third = (key.scale[(degree + 2) % 7] - key.scale[degree] + 12) % 12
  const relativeMajor = (key.root + (key.scale[2] === 3 ? 3 : 0)) % 12
  const names = [1, 3, 5, 8, 10].includes(relativeMajor) ? flat : sharp
  const label = names[root % 12] + (third === 3 ? 'm' : '')
  // The fourth note of a jazz chord. A sixth where the seventh would rub
  // against a melody that rests on the root.
  const seventh = (key.scale[(degree + 6) % 7] - key.scale[degree] + 12) % 12
  const color = root + (seventh === 11 ? 9 : seventh) + offset
  return { root: root + offset, tones: [0, third, 7].map((d) => root + d + offset), color, label, degree }
}

function fitMeter(part, style) {
  const target = 60 / tempo[style]
  const lead = part.opening.at(-1).end
  const answer = part.reply.at(-1).end
  let best
  for (let a = 2; a <= 20; a += 2)
    for (let b = 2; b <= 24; b += 2) {
      const beat = Math.max((lead + 0.075) / a, (answer + 0.04) / b)
      const error =
        Math.abs(Math.log(beat / target)) +
        0.24 * (beat * (a + b) - lead - answer) +
        0.11 * ((a % 4 !== 0) + (b % 4 !== 0))
      if (!best || error < best.error) best = { beat, a, b, error }
    }
  return best
}
function match(notes, from, to, tones) {
  let cost = 0
  for (const n of notes) {
    const duration = Math.max(0, Math.min(n.end, to) - Math.max(n.start, from))
    const d = Math.min(...tones.map((p) => Math.abs(near(p, n.pitch) - n.pitch)))
    // Prefer chord tones. Sustained semitone collisions are less agreeable
    // than a passing second or ninth.
    cost += duration * (d < 0.55 ? 0 : d < 1.45 ? 2.1 : 1)
  }
  return cost
}

// A guide is two bars of 4/4. The record pass and the result use exactly
// these same chord voicings, changes and tempo for both calls and replies.
export function guideBand(guide, style, beat = guide.beat) {
  const key = guideKey(guide)
  const degrees = guide.minor ? [0, 5, 2, 6] : [0, 4, 5, 3]
  const changes = degrees.map((d, i) => ({ ...triad(key, d, 0), at: i * beat * 2, beats: 2 }))
  return { beat, turn: beat * 8, length: beat * 8, style, changes }
}

export function scoreBand(part, { style, four }) {
  if (part.clock?.guide) {
    const backing = guideBand(part.clock.guide, style, part.clock.beat)
    const repeat = backing.changes.map((c) => ({ ...c, at: c.at + backing.length }))
    return { ...backing, changes: [...backing.changes, ...repeat], length: backing.length * 2 }
  }
  const { beat, a, b } = part.clock
    ? { beat: part.clock.beat, a: part.clock.beats, b: part.clock.replyBeats }
    : fitMeter(part, style)
  const turn = a * beat,
    length = (a + b) * beat
  const minor = part.key.scale[2] === 3
  const degrees = minor ? [0, 5, 2, 6] : [0, 4, 5, 3]
  const possible = (minor ? [0, 5, 2, 6, 3, 4] : [0, 4, 5, 3, 1, 2]).map((d) =>
    triad(part.key, d, part.offset),
  )
  const changes = []
  for (let i = 0; i < 4; i++) {
    const beats = i < 2 ? a / 2 : b / 2
    const from = (i % 2) * beats * beat,
      to = from + beats * beat
    const notes = i < 2 ? part.opening : part.reply
    let choice
    if (four) choice = possible.find((c) => c.degree === degrees[i])
    else {
      const cost = (c) =>
        match(notes, from, to, c.tones) +
        (changes.at(-1)?.degree === c.degree ? 0.23 : 0) +
        (i === 3 && c.degree !== 0 ? 0.18 : 0)
      choice = possible.reduce((x, y) => (cost(y) < cost(x) ? y : x))
    }
    changes.push({ ...choice, at: from + (i < 2 ? 0 : turn), beats })
  }
  return { turn, length, beat, changes, style }
}

// Which recordings a style needs, besides the two leading instruments.
export const players = {
  free: ['piano', 'strings', 'contrabass'],
  pop: ['piano', 'bass', 'drums', 'strings', 'steel'],
  groove: ['epiano', 'bass', 'drums', 'strings'],
  funk: ['clean', 'epiano', 'bass', 'drums'],
  rock: ['drive', 'bass', 'drums', 'piano'],
  classical: ['piano', 'contrabass', 'strings'],
}
for (const [name, g] of Object.entries(genres)) players[name] = g.players

// Move from chord to chord by the shortest way, as a pianist's hand does.
function voicing(tones, previous) {
  const options = []
  for (const low of [50, 52, 54, 56, 58]) {
    options.push(tones.map((t) => t + 12 * Math.ceil((low - t) / 12)).sort((a, b) => a - b))
  }
  const cost = (v) =>
    previous
      ? v.reduce((s, p, i) => s + Math.abs(p - previous[i]), 0) + Math.abs(v[1] - 60) * 0.15
      : Math.abs(v[1] - 60)
  return options.reduce((a, b) => (cost(b) < cost(a) ? b : a))
}

// The melody has to stay in front: level of the whole band per style, and of
// the bright cymbals.
const volume = { free: 0.85, pop: 0.72, groove: 0.74, funk: 0.6, rock: 0.62, classical: 0.85 }
for (const [name, g] of Object.entries(genres)) volume[name] = g.volume
const metal = { crash: 0.5, hat: 0.65, open: 0.6, ride: 0.75, pedal: 0.6, sleigh: 0.45, tamb: 0.6, triangle: 0.5 }

export const swing = { groove: 0.62, swing: 0.65 }
// Late off-beats for the band and the melody alike, position in beats.
export function lilt(style, at) {
  const late = swing[style]
  if (!late) return at
  const whole = Math.floor(at + 1e-6),
    part = at - whole
  return whole + (part < 0.5 ? part * 2 * late : late + (part - 0.5) * 2 * (1 - late))
}

// The accompaniment as a list of notes. Times are beats, `level` goes from 0
// (alone with the melody) over 1 (band) to 2 (everybody).
export function accompany(style, changes, level, { fill = false, end = false, solo = false, tune = [] } = {}) {
  const events = []
  let hand
  const first = changes[0].at
  const total = changes.at(-1).at + changes.at(-1).beats - first
  const drum = (name, at, vel) => events.push({ drum: name, at, vel: vel * volume[style] * (metal[name] ?? 1) })
  const play = (inst, at, dur, pitch, vel, extra) => 
    events.push({ inst, at, dur, pitch, vel: vel * volume[style] * (inst === 'clean' ? 0.8 : 1), ...extra })
  if (genres[style]) {
    // Without the root in jazz, the bass has it.
    const tones = (c) => (style === 'swing' ? [c.tones[1], c.tones[2], c.color] : c.tones)
    const hands = changes.map((c) => (hand = voicing(tones(c), hand)))
    genres[style].write({ play, drum, changes, level, first, total, fill, end, solo, tune, hands, near })
    return events
  }
  if (end) {
    const c = changes[0],
      v = voicing(c.tones),
      root = near(c.root, 40)
    const [keys, low] = players[style]
    v.forEach((p, i) => play(keys, c.at + (style === 'classical' || style === 'free' ? i * 0.09 : 0), 3.2, p, 0.42))
    play(low === 'strings' ? 'contrabass' : low, c.at, 3.2, root, 0.62)
    if (players[style].includes('strings')) v.forEach((p) => play('strings', c.at, 3, p, 0.22))
    if (players[style].includes('drums')) {
      drum('kick', c.at, 0.75)
      drum('crash', c.at, 0.3)
    }
    return events
  }
  changes.forEach((c, index) => {
    const v = (hand = voicing(c.tones, hand))
    const root = near(c.root, 40),
      fifth = root + 7 > 48 ? root - 5 : root + 7
    const next = changes[index + 1]
    if (level === 2 && players[style].includes('strings'))
      v.forEach((p) => play('strings', c.at, c.beats, p + 12, style === 'classical' ? 0.2 : 0.13, { wet: 0.35 }))
    if (style === 'free') {
      play('contrabass', c.at, c.beats, root, 0.42)
      if (level) v.forEach((p) => play('strings', c.at, c.beats, p, 0.15, { wet: 0.4 }))
      const notes = [v[0], v[1], v[2], v[1]]
      for (let k = 0; k < c.beats * 2; k++) play('piano', c.at + k / 2, 1, notes[k % 4], k ? 0.2 : 0.27)
      return
    }
    if (style === 'classical') {
      play('contrabass', c.at, c.beats * 0.9, root, 0.46)
      // Broken triads: low, high, middle, high.
      const notes = [v[0], v[2], v[1], v[2]]
      for (let k = 0; k < c.beats * 2; k++) play('piano', c.at + k / 2, 0.6, notes[k % 4], k % 4 ? 0.2 : 0.29)
      if (level === 1) v.forEach((p) => play('strings', c.at, c.beats, p, 0.13, { wet: 0.35 }))
      return
    }
    for (let k = 0; k < c.beats; k++) {
      const at = c.at + k,
        count = (at - first) % 4
      if (style === 'pop') {
        play('bass', at, 0.9, count === 3 && !next ? fifth : root, k ? 0.42 : 0.52)
        if (count === 1 || count === 3) play('bass', at + 0.5, 0.45, k % 2 ? root : fifth, 0.32)
        v.forEach((p) => play('piano', at, 0.85, p, count % 2 ? 0.17 : 0.23))
        if (level === 2) v.forEach((p, i) => play('steel', at + 0.5 + i * 0.012, 0.4, p + 12, 0.1, { pan: 0.45 }))
      } else if (style === 'groove') {
        if (!k) v.forEach((p) => play('epiano', at, 0.9, p, 0.27))
        if (count % 2) v.forEach((p) => play('epiano', at + 0.5, 0.4, p, 0.2))
        play('bass', at, count === 0 ? 1.2 : 0.55, count === 2 ? fifth : root, 0.48)
        if (count === 3) play('bass', at + 0.5, 0.4, next ? near(next.root, root) - 1 : fifth, 0.36)
      } else if (style === 'funk') {
        if (count % 2 === 0) play('bass', at, 0.4, root, 0.54)
        play('bass', at + (count % 2 ? 0.75 : 0.5), 0.2, count % 2 ? fifth : root + 12, 0.4)
        for (const [when, vel] of count % 2 ? [[0.5, 0.26]] : [[0.25, 0.22], [0.75, 0.24]])
          v.forEach((p) => play('clean', at + when, 0.13, p + 12, vel, { pan: 0.4, wet: 0.06 }))
        if (!k) v.forEach((p) => play('epiano', at, 0.8, p, 0.18, { pan: -0.3 }))
      } else {
        for (const half of [0, 0.5]) {
          play('bass', at + half, 0.45, root, half ? 0.38 : 0.48)
          const long = level === 0
          if (!long || (!half && !k))
            for (const p of [root + 12, root + 19])
              play('drive', at + half, long ? c.beats : 0.42, p, half ? 0.13 : 0.19, { pan: p % 2 ? 0.45 : -0.45, wet: 0.08 })
        }
        // The power chords leave the third open, the piano says it.
        if (!k) v.forEach((p) => play('piano', at, c.beats * 0.9, p, 0.17))
      }
    }
  })
  if (players[style].includes('drums')) {
    for (let k = 0; k < total; k++) {
      const at = first + k,
        count = k % 4
      const roll = fill && k === total - 1
      if (level === 0) {
        if (count % 2) drum('stick', at, 0.16)
        drum('hat', at + 0.5, 0.1)
      } else {
        if (style === 'funk') {
          if (count % 2 === 0) drum('kick', at, 0.6)
          if (count === 1) drum('kick', at + 0.75, 0.42)
          for (let n = 0; n < 4; n++) drum('hat', at + n / 4, [0.17, 0.07, 0.13, 0.08][n])
        } else {
          if (count % 2 === 0) drum('kick', at, 0.62)
          if (count === 2 && style !== 'groove') drum('kick', at + 0.5, 0.42)
          if (count === 1 && style === 'groove') drum('kick', at + 0.5, 0.36)
          const cymbal = level === 2 && style !== 'groove' ? 'ride' : 'hat'
          drum(cymbal, at, 0.16)
          drum(cymbal, at + 0.5, 0.11)
        }
        if (count % 2 && !roll) drum(level < 1 ? 'stick' : 'snare', at, level === 2 ? 0.46 : 0.32)
      }
      if (roll) for (const [when, vel] of [[0, 0.3], [0.25, 0.2], [0.5, 0.34], [0.75, 0.42]]) drum('snare', at + when, vel)
    }
    if (level === 2) drum('crash', first, 0.24)
  }
  return events
}
