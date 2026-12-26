import { hop } from './contour.js'
import { scoreBand, playBand, guideBand } from './band.js'
import { rate } from './orchestra.js'

const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
import { pick, around, seconds, chord, mismatch, minor, inferKey, tune, snapPitch } from './harmony.js'
const midiFrequency = (p) => 440 * 2 ** ((p - 69) / 12)
function rhythm(notes) {
  const spans = notes
    .slice(1)
    .map((n, i) => n.start - notes[i].start)
    .sort((a, b) => a - b)
  return clamp(spans[Math.floor(spans.length / 2)] ?? seconds(notes[0]) * 0.65, 0.18, 0.64)
}

// Variant 2. A real-time-shaped second statement at a consonant interval,
// followed by the opening gesture played backwards to arrive at its first note.
function echo(notes, key, pulse, duration) {
  const first = notes[0].pitch,
    last = notes.at(-1).pitch
  const scale = key.scale.map((n) => key.root + n)
  const shift = pick([5, -5, 7, -7, 3, -3, 4, -4], (d) => {
    const join = Math.abs(first + d - last)
    return (
      Math.abs(join - 2) * 0.21 +
      Math.abs(d) * 0.05 +
      notes.reduce((s, n) => s + mismatch(n.pitch + d, scale) * seconds(n), 0)
    )
  })
  const tail = notes.slice(0, 3).reverse()
  let at = duration + 0.33 * pulse
  const close = tail.map((n, i) => {
    const length =
      i === tail.length - 1 ? Math.max(0.54, pulse * 1.65) : clamp(seconds(n), 0.13, pulse * 1.2)
    const out = { ...n, start: at, end: at + length }
    at += length + 0.035
    return out
  })
  return { shift, reply: [...notes.map((n) => ({ ...n, pitch: n.pitch + shift })), ...close], close }
}

// Variant 3. Treat the phrase like a question. Bring back its distinctive
// opening, then find an answering contour on the singer's own onset pattern.
// Score all candidate paths together to avoid a fixed, unrelated ending.
function dialog(notes, key, pulse) {
  const first = notes[0],
    last = notes.at(-1)
  const monotone = notes.every((n) => n.pitch === first.pitch)
  const register = notes.reduce((s, n) => s + n.pitch, 0) / notes.length
  const home = around(key.root, register)
  const scale = key.scale
    .flatMap((offset) => [-12, 0, 12].map((o) => home + o + offset))
    .filter((p) => Math.abs(p - register) <= 10)
  const hook = notes.slice(0, Math.max(1, Math.ceil(notes.length * 0.5)))
  const result = hook.map((n) => ({ ...n }))
  const rest = notes.slice(hook.length)
  // Very short inputs become a small sequence in the same rhythm.
  while (rest.length < 2) {
    const at = (rest.at(-1) ?? last).start + pulse
    rest.push({
      start: Math.max(at, (rest.at(-1) ?? last).end + 0.04),
      end: Math.max(at, (rest.at(-1) ?? last).end + 0.04) + pulse * 0.86,
      pitch: rest.length ? first.pitch : first.pitch + (key.scale === minor ? 3 : 4),
      level: 0.86,
    })
  }
  let paths = [{ cost: 0, pitch: result.at(-1).pitch, notes: [] }]
  for (const [i, n] of rest.entries()) {
    // A rhythmic motif can be sung on just one pitch. Let its accents
    // suggest a small arch, leaving the rhythm and opening untouched.
    const step = monotone ? (i === 0 ? -key.scale[2] : 2) : n.pitch - (rest[i - 1] ?? hook.at(-1)).pitch
    const final = i === rest.length - 1
    const next = final ? [home, around(key.root, last.pitch)] : scale
    paths = next.map((pitch) => {
      const cost = (p) => {
        const jump = pitch - p.pitch
        return (
          p.cost +
          Math.abs(jump + step) * 0.34 +
          Math.max(0, Math.abs(jump) - 5) * 1.8 +
          (jump === 0 && Math.abs(step) > 1 ? 2 : 0) +
          Math.abs(pitch - register) * 0.06 +
          (final ? Math.abs(jump) * 0.38 + (jump === 0 ? 1.7 : 0) : Math.abs(pitch - home) * 0.09) +
          (pitch === n.pitch && !final ? 0.95 : 0)
        )
      }
      const best = pick(paths, cost)
      return { pitch, cost: cost(best), notes: [...best.notes, { ...n, pitch }] }
    })
  }
  const reply = result.concat(pick(paths, (p) => p.cost).notes)
  reply.at(-1).end = reply.at(-1).start + Math.max(0.66, pulse * 1.65, seconds(reply.at(-1)))
  return { reply }
}

export function plan(analysis, variant, mode) {
  const { notes, track, duration, corrected, clock } = analysis
  const offset = corrected || analysis.guide ? 0 : tune(notes)
  const centered = notes.map((n) => ({ ...n, pitch: Math.round(n.pitch - offset) }))
  const key = analysis.key ?? inferKey(centered, mode)
  const pulse = clock?.beat ?? rhythm(notes)
  const echoing = variant === 2
  const opening = echoing ? notes : centered
  const response = echoing ? echo(notes, key, pulse, duration) : dialog(centered, key, pulse)
  const result = { ...response, opening, track, key, offset: echoing ? offset : 0, pulse }
  if (echoing && corrected) {
    // Transpose diatonically, otherwise a perfectly tuned note could land
    // outside the key when the echo starts.
    result.reply = response.reply.map((n) => ({ ...n, pitch: snapPitch(n.pitch, key) }))
    result.shifts = notes.map((n, i) => result.reply[i].pitch - n.pitch)
  }
  if (!clock) {
    const turn = duration + clamp(pulse * 0.28, 0.05, 0.14)
    return { ...result, turn, length: turn + response.reply.at(-1).end }
  }
  const { beat, span, beats, guide } = clock
  let replyBeats = beats
  if (echoing) {
    const extra = guide ? 0 : beats === 2 ? 2 : 4
    replyBeats += extra
    const close = guide
      ? []
      : response.close.map((n, i, arr) => {
          const start = span + (beat * i * extra) / 4
          const end = i === arr.length - 1 ? span + extra * beat : start + (beat * extra) / 4
          return { ...n, start, end }
        })
    result.close = close
    result.reply = result.reply.slice(0, opening.length).concat(close)
  } else {
    // One- and two-note calls grow extra notes in the generated reply.
    // Allocate them slots within the measure instead of delaying the next part.
    if (opening.length < 3) {
      const size = span / result.reply.length
      result.reply = result.reply.map((n, i, arr) => {
        const start = (Math.round(((i * size) / beat) * 2) * beat) / 2
        const end = i === arr.length - 1 ? span : (Math.round((((i + 1) * size) / beat) * 2) * beat) / 2
        return { ...n, start, end }
      })
    } else {
      result.reply.at(-1).end = guide ? opening.at(-1).end : span
    }
  }
  return { ...result, clock: { ...clock, replyBeats }, turn: span, length: span + replyBeats * beat }
}

// Match bass and chord changes to the accents and rests in this phrase.
// No backing pattern runs on an independent clock.
function harmonize(notes, part) {
  const slices = []
  let group = []
  for (const [i, n] of notes.entries()) {
    if (
      group.length &&
      (n.start - group[0].start > part.pulse * 1.85 ||
        n.start - group.at(-1).end > 0.28 ||
        i === notes.length - 1)
    ) {
      slices.push(group)
      group = []
    }
    group.push(n)
  }
  slices.push(group)
  return slices.map((chunk, i) => {
    const last = i === slices.length - 1
    const degree = pick([0, 5, 3, 4, 1, 2], (d) => {
      const tones = chord(part.key, d)
      return (
        chunk.reduce((s, n) => {
          const error = mismatch(n.pitch - part.offset, tones)
          return s + (0.22 + seconds(n)) * error ** 2
        }, 0) +
        (last && d !== 0 ? 0.55 : 0) +
        0.03 * d
      )
    })
    const start = chunk[0].start,
      end = chunk.at(-1).end
    const tones = chord(part.key, degree).map((n) => n + part.offset)
    return { start, end, tones, chunk }
  })
}

const colours = [
  // Sustained voice, keyboard overtones, attack, decay and room level.
  [[1, 0.28, 0.11, 0.025], [1, 0.43, 0.13, 0.08, 0.04], 0.009, 1.8, 0.18],
  [[1, 0.56, 0.12, 0.08], [1, 0.55, 0.3, 0.14, 0.08], 0.005, 2.9, 0.11],
  [[1, 0.1, 0.036, 0.08], [1, 0.23, 0.06, 0.19, 0.04], 0.016, 1.55, 0.28],
  [[1, 0.43, 0.23, 0.12], [1, 0.41, 0.26, 0.12, 0.05], 0.012, 1.28, 0.21],
]

// Phase-continuous resynthesis reads pitch AND dynamics every 10 ms. No mic
// samples are mixed into either the instrument track or the exported audio.
function sing(buffer, run, start, shift, colour, volume) {
  const base = Math.round((start + run[0].time) * rate)
  const stride = hop * rate,
    total = run.length * stride
  let phase = 0
  for (let i = 0; i < run.length; i++) {
    const a = run[i],
      b = run[i + 1] ?? a
    const f = midiFrequency(a.pitch + shift),
      delta = midiFrequency(b.pitch + shift) - f
    for (let k = 0; k < stride; k++) {
      const j = i * stride + k,
        ratio = k / stride
      const attack = Math.min(1, j / (rate * 0.018), (total - j) / (rate * 0.032))
      phase += ((f + ratio * delta) * 2 * Math.PI) / rate
      const x = Math.sin(phase),
        c = Math.cos(phase)
      const sample =
        x +
        colour[1] * 2 * x * c +
        colour[2] * x * (3 - 4 * x * x) +
        colour[3] * 4 * x * c * (1 - 2 * x * x)
      buffer[base + j] += sample * volume * attack * (a.level + (b.level - a.level) * ratio)
    }
  }
}

function tone(
  buffer,
  when,
  duration,
  pitch,
  gain,
  partials,
  attack,
  decay,
  sustain = 0,
  maxRelease = 0.48,
) {
  const start = Math.round(when * rate),
    release = Math.min(maxRelease, duration * 0.54 + 0.06)
  const size = Math.min(buffer.length - start, Math.ceil((duration + release) * rate))
  const base = (2 * Math.PI * midiFrequency(pitch)) / rate
  for (let p = 0; p < partials.length; p++) {
    // Slight inharmonicity keeps the bell and string attacks distinct.
    const delta = base * (p + 1) * (1 + 0.00014 * p * p)
    if (delta >= Math.PI) break
    const damp = Math.exp((-decay * (1 + p * 0.81)) / rate)
    let amp = gain * partials[p]
    for (let j = 0; j < size; j++) {
      const envelope =
        Math.min(1, j / (rate * attack)) * Math.min(1, (1 - (j / rate - duration) / release) ** 2)
      buffer[start + j] += Math.sin(delta * j) * envelope * (amp + (p === 0 ? sustain * gain : 0))
      amp *= damp
    }
  }
}

function room(signal, amount) {
  // Diffuse early reflections, deliberately short so rests remain audible.
  const stereo = [new Float32Array(signal), new Float32Array(signal)]
  let peak = 0.42
  for (const [index, channel] of stereo.entries()) {
    for (const delay of index ? [953, 1367, 2141, 3023] : [1117, 1559, 1823, 2729]) {
      const line = new Float32Array(delay)
      let low = 0
      for (let j = 0; j < channel.length; j++) {
        const at = j % delay
        low = 0.48 * low + 0.52 * line[at]
        line[at] = signal[j] + low * 0.54
        channel[j] += low * amount * 0.38
      }
    }
    for (let j = 0; j < channel.length; j++) {
      channel[j] *= Math.min(1, (channel.length - j - 1) / (0.22 * rate))
      peak = Math.max(peak, Math.abs(channel[j]))
    }
  }
  for (const channel of stereo) for (let i = 0; i < channel.length; i++) channel[i] *= 0.9 / peak
  return stereo
}

export function render(analyses, world, variant, options = { style: 'free' }) {
  const parts = analyses.map((a) => {
    const part = plan(a, variant, options.mode)
    if (part.clock?.guide || options.four || options.style !== 'free') {
      const band = scoreBand(part, options)
      return { ...part, band, turn: band.turn, length: band.length }
    }
    return part
  })
  const changes = []
  const length = parts.reduce((s, p) => s + p.length, 1.05)
  const buffer = new Float32Array(Math.ceil(length * rate)),
    cues = []
  const [wind, keys, attack, decay, wet] = colours[world]
  let start = 0.05
  for (const [index, part] of parts.entries()) {
    const { opening, reply, track, shift, turn } = part
    const response = start + turn
    cues.push({ index, time: start, responding: false }, { index, time: response, responding: true })
    const keysAt = (notes, time, volume) => {
      for (const [i, n] of notes.entries()) {
        const next = notes[i + 1]
        // Damp the lead before the next attack to preserve close intervals.
        const release = next ? Math.min(0.095, Math.max(0.038, (next.start - n.end) * 0.43)) : 0.29
        const damp = next ? Math.min(0.036, seconds(n) * 0.14) : 0
        tone(
          buffer,
          time + n.start,
          seconds(n) - damp,
          n.pitch,
          volume * (0.5 + 0.5 * n.level),
          keys,
          attack,
          decay,
          0.13,
          release,
        )
      }
    }
    if (variant === 2) {
      for (const [runIndex, run] of track.entries()) {
        sing(buffer, run, start, 0, wind, 0.31)
        sing(buffer, run, response, part.shifts?.[runIndex] ?? shift, wind, 0.245)
      }
      keysAt(part.close, response, 0.31)
    } else {
      keysAt(opening, start, 0.32)
      keysAt(reply, response, 0.34)
    }
    if (part.band) {
      playBand(buffer, start, part.band, tone)
      changes.push(...part.band.changes.map((c) => ({ index, at: start + c.at, label: c.label })))
    } else
      for (const { start: at, end, tones, chunk } of harmonize(reply, part)) {
        const bass = around(tones[0], 43)
        const span = end - at
        tone(buffer, response + at, span, bass, 0.102, [1, 0.44, 0.17], 0.038, 1, 0.17)
        tones.forEach((p, i) => {
          const note = around(p, 54)
          tone(buffer, response + at + 0.022 * i, span, note, 0.036, [1, 0.3, 0.07], 0.11, 0.65, 0.25)
        })
        if (variant === 3) {
          // A second instrument picks out the spaces between sung attacks.
          for (const [i, n] of chunk.entries()) {
            const gap = (chunk[i + 1]?.start ?? end) - n.start
            if (gap < 0.24) continue
            const pitch = around(tones[(i + 1) % 3], n.pitch - 9)
            tone(buffer, response + n.start + gap * 0.51, gap * 0.39, pitch, 0.087, wind, 0.028, 2.5)
          }
        }
      }
    start += part.length
  }
  const [left, right] = room(buffer, wet)
  return {
    left,
    right,
    rate,
    cues,
    changes,
    keys: parts.map((p) => ({ root: p.key.root, minor: p.key.scale === minor })),
  }
}

// Wrap release tails into the start of the loop to avoid a click at the seam.
export function guideAudio(guide, style) {
  const band = guideBand(guide, style)
  const frames = Math.round(band.length * rate)
  const scratch = new Float32Array(frames + rate)
  playBand(scratch, 0, band, tone)
  const samples = scratch.slice(0, frames)
  let peak = 0.2
  for (let i = 0; i < frames; i++) {
    samples[i] += scratch[i + frames] ?? 0
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.49 / peak
  return { samples, rate, band }
}
