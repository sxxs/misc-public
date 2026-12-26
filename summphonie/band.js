import { guideKey } from './harmony.js'
import { rate } from './orchestra.js'

// Four harmonic slots per sung part, two under the motif and two under its
// answer. Fit the band's beat to the voice, leaving the lead's timing intact.
const tempo = { free: 94, groove: 93, funk: 109, rock: 125, pop: 110, classical: 84 }
const near = (note, register) => note + 12 * Math.round((register - note) / 12)
const sharp = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const flat = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
function triad(key, degree, offset) {
  const root = key.root + key.scale[degree]
  const third = (key.scale[(degree + 2) % 7] - key.scale[degree] + 12) % 12
  const relativeMajor = (key.root + (key.scale[2] === 3 ? 3 : 0)) % 12
  const names = [1, 3, 5, 8, 10].includes(relativeMajor) ? flat : sharp
  const label = names[root % 12] + (third === 3 ? 'm' : '')
  return { root: root + offset, tones: [0, third, 7].map((d) => root + d + offset), label, degree }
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

// Synthesize the kit locally. The kick drops in pitch, the snare combines a
// resonant shell with noise, and the hats use a high-passed noise burst.
function percussion(buffer, at, kind, volume) {
  const first = Math.round(at * rate)
  const kick = kind === 'kick',
    snare = kind === 'snare'
  const span = kick ? 0.28 : snare ? 0.17 : 0.09
  let seed = first + 137,
    last = 0
  for (let j = 0; j < span * rate && first + j < buffer.length; j++) {
    seed = (seed * 16807) % 2147483647
    const t = j / rate,
      x = seed / 1073741824 - 1
    let v
    if (kick) v = Math.sin(2 * Math.PI * (53 * t + 1.6 * (1 - Math.exp(-45 * t)))) * Math.exp(-15 * t)
    else if (snare) v = (x + 0.4 * Math.sin(2 * Math.PI * 181 * t)) * Math.exp(-24 * t)
    else v = (x - last) * Math.exp(-59 * t)
    last = x
    buffer[first + j] += v * volume
  }
}

export function playBand(buffer, start, band, tone) {
  const { style, beat, changes } = band
  let index = 0
  for (const event of changes) {
    const { at, tones, beats, root } = event
    const bass = near(root, 41)
    const chord = tones.map((p) => near(p, 59)).sort((a, b) => a - b)
    const play = (
      when,
      duration,
      note,
      volume,
      partials,
      attack,
      decay,
      sustain = 0,
      release = 0.14,
    ) => {
      tone(
        buffer,
        start + at + when * beat,
        Math.min(duration, beats - when) * beat,
        note,
        volume,
        partials,
        attack,
        decay,
        sustain,
        release,
      )
    }
    const pad = (volume) =>
      chord.forEach((p, i) => play(0.014 * i, beats, p, volume, [1, 0.32, 0.13], 0.1, 0.66, 0.42, 0.3))
    if (style === 'free' || style === 'pop' || style === 'classical')
      pad(style === 'classical' ? 0.041 : 0.031)
    if (style === 'free') {
      play(0, beats, bass, 0.102, [1, 0.5, 0.15], 0.04, 0.74, 0.24)
      continue
    }
    for (let k = 0; k < beats; k++, index++) {
      const count = index % 4
      const drum = (fraction, kind, vol) =>
        percussion(buffer, start + at + (k + fraction) * beat, kind, vol)
      const low = (fraction, pitch, duration, vol) =>
        play(k + fraction, duration, pitch, vol, [1, 0.53, 0.27, 0.12], 0.007, 2, 0.15, 0.075)
      const stab = (fraction, duration, vol, decay) =>
        chord.forEach((p, i) => {
          play(
            k + fraction + i * 0.009,
            duration,
            p,
            vol,
            [1, 0.55, 0.31, 0.16, 0.09],
            0.004,
            decay,
            0.07,
            0.055,
          )
        })
      if (style === 'classical') {
        if (!k) play(0, beats, bass + 12, 0.084, [1, 0.6, 0.23, 0.09], 0.06, 0.65, 0.25, 0.32)
        // Broken triads with a bowed bass, no drums.
        for (let j = 0; j < 3; j++) {
          const degree = k % 2 ? 2 - j : j
          play(
            k + j / 3,
            0.61,
            chord[degree],
            0.092 - j * 0.012,
            [1, 0.42, 0.22, 0.11, 0.08],
            0.012,
            3.8,
            0,
            0.24,
          )
        }
      } else if (style === 'groove') {
        // Laid-back shuffle with a late backbeat and electric piano.
        if (count % 2 === 0) drum(0, 'kick', 0.185)
        else drum(0.035, 'snare', 0.105)
        drum(0, 'hat', 0.025)
        drum(0.63, 'hat', 0.032)
        if (k === 0 || count === 2) low(0, bass, 0.79, 0.144)
        if (count % 2) low(0.63, bass + 7, 0.31, 0.105)
        if (!k || count % 2 === 1) stab(0.04, 0.57, 0.047, 2.4)
        if (count === 2) stab(0.63, 0.24, 0.046, 3.8)
      } else if (style === 'funk') {
        // Interlocking sixteenth-note bass, muted offbeat chords and hats.
        if (count === 0 || count === 2) drum(0, 'kick', 0.17)
        if (count === 1 || count === 3) drum(0, 'snare', 0.12)
        if (count === 1) drum(0.75, 'kick', 0.13)
        for (let n = 0; n < 4; n++) drum(n / 4, 'hat', [0.036, 0.013, 0.024, 0.016][n])
        if (!k || count % 2 === 0) low(0, bass, 0.33, 0.15)
        low(count % 2 ? 0.75 : 0.5, bass + (count % 2 ? 7 : 12), 0.2, 0.12)
        if (count % 2 === 0) stab(0.25, 0.135, 0.062, 5.4)
        stab(count % 2 ? 0.5 : 0.75, 0.13, 0.06, 5.4)
      } else if (style === 'rock') {
        // Dense, slightly detuned fifths. A quiet third keeps the mode audible.
        drum(0, count % 2 ? 'snare' : 'kick', count % 2 ? 0.152 : 0.216)
        drum(0, 'hat', 0.052)
        drum(0.5, 'hat', 0.031)
        if (count === 2) drum(0.5, 'kick', 0.17)
        low(0, bass, 0.91, 0.118)
        for (const half of [0, 0.5]) {
          const amount = half ? 0.036 : 0.053
          for (const d of [12, 19.035, 24.015])
            play(
              k + half,
              0.42,
              bass + d,
              amount,
              [1, 0.73, 0.6, 0.4, 0.32, 0.22, 0.17, 0.09],
              0.004,
              1.9,
              0.26,
              0.06,
            )
        }
        play(k, 0.85, near(tones[1], 61), 0.043, [1, 0.37], 0.02, 1.4)
      } else if (style === 'pop') {
        drum(0, 'kick', 0.163)
        if (count % 2) drum(0.016, 'snare', 0.1)
        drum(0.5, 'hat', 0.037)
        low(0, bass + (k % 2 ? 12 : 0), 0.82, 0.122)
        play(k + 0.5, 0.4, chord[(index + 1) % 3] + 12, 0.087, [1, 0.33, 0.1], 0.009, 3.7)
      }
    }
  }
}
