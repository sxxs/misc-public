import { rate } from './sounds.js?v=15'
import { hop } from './contour.js?v=15'
import { synths, voice as synth, beat } from './synth.js?v=15'

const hertz = (p) => 440 * 2 ** ((p - 69) / 12)
const extended = new WeakMap()

// Bowed and blown notes go on as long as the music needs them. Repeat the
// middle of the recording with a cross-fade long enough to hide the seam.
function sustain(data) {
  if (extended.has(data)) return extended.get(data)
  const start = Math.round(0.55 * rate),
    fade = Math.round(0.35 * rate),
    end = data.length - Math.round(0.08 * rate)
  const out = new Float32Array(Math.round(11 * rate))
  out.set(data.subarray(0, end))
  for (let at = end - fade; at + fade < out.length; at += end - start - fade) {
    for (let k = 0; k < end - start && at + k < out.length; k++) {
      const x = data[start + k]
      if (k < fade) {
        const mix = (k / fade) * (Math.PI / 2)
        out[at + k] = out[at + k] * Math.cos(mix) + x * Math.sin(mix)
      } else out[at + k] = x
    }
  }
  extended.set(data, out)
  return out
}

export class Mixer {
  constructor(seconds, bank = {}) {
    this.length = Math.ceil(seconds * rate)
    this.dry = [new Float32Array(this.length), new Float32Array(this.length)]
    this.send = [new Float32Array(this.length), new Float32Array(this.length)]
    this.bank = bank
    this.notes = new Map()
  }

  // One note, or a sung line: with `bend(t)` in semitones and `level(t)`.
  note({ inst, at, dur, pitch, vel, pan = 0, wet = 0.2, bend, level }) {
    if (synths[inst]) {
      const { release } = synths[inst]
      let next = synth(inst, pitch, bend)
      if (!bend) {
        // The same few notes come again and again.
        const key = inst + ' ' + pitch
        const known = this.notes.get(key) ?? { next, data: [] }
        this.notes.set(key, known)
        let k = 0
        next = (t) => (k < known.data.length ? known.data[k++] : ((known.data[k++] = known.next(t))))
      }
      return this.write({ at, dur, release, vel, pan, wet, level }, next)
    }
    const voice = this.bank[inst]
    if (!voice) return this.synth({ at, dur, pitch, vel, pan, wet, bend, level })
    let near = 0
    voice.notes.forEach((n, i) => {
      if (Math.abs(n - pitch) < Math.abs(voice.notes[near] - pitch)) near = i
    })
    const data = voice.sustained ? sustain(voice.samples[near]) : voice.samples[near]
    const release = voice.sustained ? 0.09 : Math.min(0.28, 0.08 + dur * 0.3)
    const speed = 2 ** ((pitch - voice.notes[near]) / 12)
    let place = 0
    this.write({ at, dur, release, vel, pan, wet, level }, (t) => {
      const k = Math.floor(place)
      if (k + 1 >= data.length) return null
      const x = data[k] + (data[k + 1] - data[k]) * (place - k)
      place += bend ? speed * 2 ** (bend(t) / 12) : speed
      return x
    })
  }

  // A piece of the recording.
  clip({ data, at, vel, pan = 0, wet = 0.2 }) {
    let k = 0
    this.write({ at, dur: data.length / rate, release: 0.01, vel, pan, wet }, () => data[k++] ?? null)
  }

  drum({ name, at, vel, pan = 0, wet = 0.08 }) {
    const made = beat(name)
    if (made) return this.clip({ data: made, at, vel, pan, wet })
    const kit = this.bank.drums
    if (!kit) {
      const kick = name === 'kick'
      let seed = Math.round(at * rate) + 137
      return this.write({ at, dur: 0.15, release: 0.1, vel, pan, wet }, (t) => {
        seed = (seed * 16807) % 2147483647
        return kick
          ? 0.5 * Math.sin(2 * Math.PI * (53 * t + 1.6 * (1 - Math.exp(-45 * t)))) * Math.exp(-15 * t)
          : 0.25 * (seed / 1073741824 - 1) * Math.exp(-(name === 'snare' ? 24 : 59) * t)
      })
    }
    const data = kit.samples[kit.names.indexOf(name)]
    let k = 0
    this.write({ at, dur: data.length / rate, release: 0.01, vel, pan, wet }, () => data[k++] ?? null)
  }

  synth({ at, dur, pitch, vel, pan, wet, bend, level }) {
    let phase = 0
    this.write({ at, dur, release: 0.12, vel, pan, wet, level }, (t) => {
      phase += (2 * Math.PI * hertz(pitch + (bend?.(t) ?? 0))) / rate
      const body = 0.3 * Math.exp(-2 * t) + 0.08
      return Math.min(1, t / 0.008) * body * (Math.sin(phase) + 0.35 * Math.sin(2 * phase) * Math.exp(-3 * t))
    })
  }

  write({ at, dur, release, vel, pan, wet, level }, next) {
    const first = Math.round(at * rate)
    const count = Math.min(this.length - first, Math.ceil((dur + release) * rate))
    const right = Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2,
      left = Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2
    for (let j = 0; j < count; j++) {
      const t = j / rate
      let x = next(t)
      if (x === null) break
      x *= vel * (level ? level(t) : 1)
      if (t > dur) x *= Math.max(0, 1 - (t - dur) / release) ** 2
      const i = first + j
      this.dry[0][i] += x * left
      this.dry[1][i] += x * right
      this.send[0][i] += x * left * wet
      this.send[1][i] += x * right * wet
    }
  }

  // Room, gentle limiter and a common level for all pieces.
  finish(size = 1) {
    const out = this.dry.map((channel, side) => {
      const wet = new Float32Array(this.length)
      const input = this.send[side],
        other = this.send[1 - side]
      for (const ms of side ? [31.3, 37.9, 42.1, 46.7] : [29.7, 36.1, 41.3, 44.9]) {
        const line = new Float32Array(Math.round((ms * size * rate) / 1000))
        let low = 0
        for (let i = 0, k = 0; i < this.length; i++, k = k + 1 === line.length ? 0 : k + 1) {
          const y = line[k]
          low += 0.62 * (y - low)
          line[k] = input[i] * 0.7 + other[i] * 0.3 + low * 0.8
          wet[i] += y * 0.32
        }
      }
      for (const ms of [5.1, 1.7]) {
        const line = new Float32Array(Math.round((ms * rate) / 1000))
        for (let i = 0, k = 0; i < this.length; i++, k = k + 1 === line.length ? 0 : k + 1) {
          const y = line[k] - 0.6 * wet[i]
          line[k] = wet[i] + 0.6 * y
          wet[i] = y
        }
      }
      for (let i = 0; i < this.length; i++) wet[i] += channel[i]
      return wet
    })
    let sum = 0,
      peak = 0
    for (const c of out) for (const x of c) sum += x * x
    const drive = 0.17 / (Math.sqrt(sum / (2 * this.length)) || 1)
    for (const c of out)
      for (let i = 0; i < c.length; i++) {
        c[i] = Math.tanh(c[i] * drive)
        peak = Math.max(peak, Math.abs(c[i]))
      }
    for (const c of out)
      for (let i = 0; i < c.length; i++)
        c[i] *= (0.89 / (peak || 1)) * Math.min(1, (c.length - 1 - i) / (0.35 * rate))
    return out
  }
}

// Lead line that follows the pitch and the loudness of the voice.
export function follow(run, shift = 0) {
  const pitch = run.map((f) => f.pitch).sort((a, b) => a - b)[run.length >> 1] + shift
  const read = (t, key) => {
    const x = t / hop,
      i = Math.min(run.length - 1, Math.floor(x)),
      a = run[i][key],
      b = (run[i + 1] ?? run[i])[key]
    return a + (b - a) * Math.min(1, x - i)
  }
  return {
    pitch,
    bend: (t) => read(t, 'pitch') + shift - pitch,
    level: (t) => 0.45 + 0.55 * read(t, 'level'),
  }
}
