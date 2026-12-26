import { answer, interval } from './melody.js'

export const worlds = [
  { name: 'Zauberwald', tempo: 103, lead: 'mallet', backing: 'harp', tail: 0.24 },
  { name: 'Sonnenstrand', tempo: 118, lead: 'steel', backing: 'pluck', tail: 0.15 },
  { name: 'Sternennacht', tempo: 88, lead: 'glass', backing: 'mallet', tail: 0.35 },
  { name: 'Wolkenschloss', tempo: 97, lead: 'keys', backing: 'strings', tail: 0.28 },
]

// Attack, release, exponential decay, relative partial frequencies and gains.
const voices = {
  mallet: [
    0.006,
    0.49,
    2.1,
    [
      [1, 1],
      [2, 0.28],
      [3, 0.13],
      [4.01, 0.12],
      [6.02, 0.08],
    ],
  ],
  harp: [
    0.01,
    0.49,
    2.9,
    [
      [1, 1],
      [2, 0.36],
      [3, 0.18],
      [4, 0.08],
      [5, 0.04],
    ],
  ],
  pluck: [
    0.006,
    0.18,
    4,
    [
      [1, 1],
      [2, 0.38],
      [3, 0.37],
      [4, 0.24],
      [5, 0.1],
      [6, 0.1],
    ],
  ],
  steel: [
    0.013,
    0.32,
    2.2,
    [
      [1, 1],
      [1.005, 0.34],
      [2, 0.34],
      [3.01, 0.16],
      [4, 0.12],
    ],
  ],
  glass: [
    0.025,
    1.04,
    1.2,
    [
      [1, 1],
      [2.001, 0.3],
      [3, 0.05],
      [4.015, 0.15],
      [5.01, 0.04],
    ],
  ],
  keys: [
    0.009,
    0.42,
    1.5,
    [
      [1, 1],
      [1.002, 0.25],
      [2, 0.44],
      [3.004, 0.15],
      [4.01, 0.12],
      [5, 0.09],
    ],
  ],
  strings: [
    0.19,
    0.4,
    0.3,
    [
      [0.996, 0.45],
      [1, 1],
      [1.006, 0.35],
      [2, 0.24],
      [2.991, 0.17],
      [4, 0.06],
      [5, 0.04],
    ],
  ],
  pad: [
    0.21,
    0.43,
    0.37,
    [
      [1, 1],
      [1.005, 0.4],
      [2, 0.1],
    ],
  ],
  bass: [
    0.03,
    0.22,
    1.5,
    [
      [1, 1],
      [2, 0.41],
      [3, 0.1],
    ],
  ],
}
const chords = [
  { bass: 0, notes: [0, 4, 7, 9] },
  { bass: -3, notes: [0, 4, 7, 9] },
  { bass: -5, notes: [-1, 2, 7, 9] },
  { bass: -7, notes: [0, 5, 9, 12] },
]
function harmony(notes, start, final, bar) {
  if (final) return chords[0]
  const scores = chords.map((chord, i) => {
    let score = i === [0, 1, 3, 2][bar % 4] ? 1 : 0
    for (const n of notes) {
      if (n.at >= start + 8 || n.at + n.duration <= start) continue
      const pitch = interval(n.degree)
      const distance = Math.min(
        ...chord.notes.map((t) => Math.abs(pitch - t - Math.round((pitch - t) / 12) * 12)),
      )
      score += Math.min(n.duration, 3) * (distance === 0 ? 1 : distance === 1 ? -2 : 0)
    }
    return score
  })
  return chords[scores.indexOf(Math.max(...scores))]
}

export const rate = 32000
const table = new Float32Array(4096)
for (let i = 0; i < table.length; i++) table[i] = Math.sin((i * Math.PI * 2) / table.length)

export function arrange(parts, worldIndex) {
  const world = worlds[worldIndex]
  const unit = 30 / world.tempo
  const duration = parts.reduce((s, p) => s + 2 * p.length * unit, 0) + 1.55
  const left = new Float32Array(Math.ceil(duration * rate)),
    right = new Float32Array(left.length)
  const cues = []
  function sound(voice, note, start, beats, level, pan = 0) {
    const [attack, release, decay, harmonics] = voices[voice]
    const freq = 440 * 2 ** ((note - 69) / 12)
    const begin = Math.floor(start * rate),
      sustain = beats * unit
    const count = Math.min(left.length - begin, Math.ceil(rate * (sustain + release)))
    const buffer = new Float32Array(count)
    for (const [ratio, strength] of harmonics) {
      const step = (4096 * freq * ratio) / rate
      const damping = Math.exp((-decay * (ratio < 1.6 ? 1 : ratio * 0.85)) / rate)
      let amp = strength * level
      for (let j = 0; j < count; j++) {
        buffer[j] += table[(j * step) & 4095] * amp
        amp *= damping
      }
    }
    for (let i = 0; i < count; i++) {
      const t = i / rate
      const sample =
        buffer[i] * Math.min(1, t / attack) * Math.min(1, (1 - (t - sustain) / release) ** 2)
      left[begin + i] += sample * (1 - pan)
      right[begin + i] += sample * (1 + pan)
    }
  }
  let noise = 1337
  function drum(start, kick, volume) {
    const begin = Math.floor(start * rate)
    for (let i = 0; i < rate * 0.25; i++) {
      const t = i / rate
      noise = (noise * 16807) % 2147483647
      const sample =
        volume *
        (kick
          ? Math.sin(2 * Math.PI * (54 * t + 1 - Math.exp(-65 * t))) * Math.exp(-18 * t)
          : (noise / 1073741824 - 1) * Math.exp(-45 * t))
      left[begin + i] += sample
      right[begin + i] += sample
    }
  }
  let time = 0.06,
    bar = 0
  for (const [index, part] of parts.entries()) {
    const root = part.key.tonic
    for (const responding of [false, true]) {
      const notes = responding ? answer(part, index) : part.motif
      cues.push({ index, time, responding })
      for (const n of notes) {
        const note = root + interval(n.degree)
        const when = time + n.at * unit
        sound(world.lead, note, when, n.duration * 0.94, 0.34)
        if (responding && (index > 0 || worldIndex === 3))
          sound('strings', note - 12, when, n.duration, 0.046, -0.2)
      }
      for (let start = 0; start < part.length; start += 8, bar++) {
        const final = responding && start + 8 === part.length
        const chord = harmony(notes, start, final, bar)
        const base = time + start * unit
        const backing = responding || index > 0
        for (const [i, n] of chord.notes.entries()) {
          sound(
            worldIndex === 3 ? 'strings' : 'pad',
            root - 12 + n,
            base + i * 0.016,
            7.6,
            backing ? 0.04 : 0.025,
            (i - 1.5) * 0.24,
          )
        }
        sound('bass', root - 24 + chord.bass, base, 3.8, backing ? 0.21 : 0.12)
        if (!backing) continue
        sound('bass', root - 24 + (final ? 0 : chord.bass + 7), base + 4 * unit, 3.5, 0.16)
        const pattern = [
          [0, 2, 3, 5, 6],
          [1, 3, 4, 7],
          [0, 3, 5],
          [0, 4],
        ][worldIndex]
        pattern.forEach((at, i) => {
          const note = root - 12 + chord.notes[[0, 2, 3, 1, 2][i]]
          if (worldIndex === 1) {
            for (const n of chord.notes.slice(0, 3))
              sound('pluck', root - 12 + n, base + unit * at, 0.8, 0.059, 0.3)
          } else {
            sound(
              world.backing,
              note,
              base + unit * at,
              worldIndex === 3 ? 4 : 1.55,
              0.105,
              i % 2 ? 0.42 : -0.42,
            )
          }
        })
        if (worldIndex === 1 || index >= 2) {
          for (let k = 0; k < 8; k++)
            drum(base + unit * k, k % 4 === 0, k % 4 === 0 ? 0.12 : k % 2 === 0 ? 0.043 : 0.016)
        }
        if (final) sound('glass', root + 12, base + 6 * unit, 2, 0.073, 0.27)
      }
      time += part.length * unit
    }
  }
  // Cross-fed delays with a low-pass feedback path keep the attack clear.
  const a = Math.round(unit * 1.5 * rate),
    b = Math.round(unit * 2.25 * rate)
  let l = 0,
    r = 0,
    peak = 0.58
  for (let i = 0; i < left.length; i++) {
    if (i > a) l = 0.6 * l + 0.4 * right[i - a]
    if (i > b) r = 0.6 * r + 0.4 * left[i - b]
    const fade = Math.min(1, (left.length - 1 - i) / (0.42 * rate))
    left[i] = (left[i] + l * world.tail) * fade
    right[i] = (right[i] + r * world.tail) * fade
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  }
  for (const buf of [left, right]) for (let i = 0; i < buf.length; i++) buf[i] *= 0.92 / peak
  return { left, right, rate, cues }
}

export function asWave(buffer) {
  const data = new ArrayBuffer(44 + buffer.length * 4)
  const view = new DataView(data)
  const put = (offset, string) =>
    [...string].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  put(0, 'RIFF')
  view.setUint32(4, data.byteLength - 8, true)
  put(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  put(36, 'data')
  view.setUint32(40, data.byteLength - 44, true)
  for (let c = 0; c < 2; c++) {
    const channel = buffer.getChannelData(c)
    for (let i = 0; i < channel.length; i++) view.setInt16(44 + 4 * i + c * 2, channel[i] * 32767, true)
  }
  return new Blob([data], { type: 'audio/wav' })
}
