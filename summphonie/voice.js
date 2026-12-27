import { rate } from './sounds.js?v=15'

// Puts the recorded voice itself on the beat and in tune, instead of
// replacing it by an instrument. The recording is cut into single periods
// (pitch-synchronous overlap-add). Closer or wider spacing changes the pitch,
// repeating or skipping periods the length. The sound of the voice stays.

const hertz = (p) => 440 * 2 ** ((p - 69) / 12)
const median = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1]

function resample(pcm, from) {
  const step = from / rate
  const out = new Float32Array(Math.floor((pcm.length - 1) / step))
  for (let i = 0; i < out.length; i++) {
    const at = i * step,
      k = Math.floor(at)
    // Averaging two neighbours takes the edge off what lies above the new limit.
    const a = k ? (pcm[k - 1] + 2 * pcm[k] + pcm[k + 1]) / 4 : pcm[0]
    const b = (pcm[k] + 2 * pcm[k + 1] + (pcm[k + 2] ?? 0)) / 4
    out[i] = a + (b - a) * (at - k)
  }
  return out
}

// `take` is { pcm, rate, lead }: `lead` seconds before the first note.
export class Voice {
  constructor(take, frames) {
    this.lead = take.lead
    const pcm = resample(take.pcm, take.rate)
    // Rumble and handling noise sit below every voice.
    let slow = 0
    for (let i = 0; i < pcm.length; i++) {
      slow += 0.014 * (pcm[i] - slow)
      pcm[i] -= slow
    }
    this.frames = frames.filter((f) => f.pitch)
    this.pcm = pcm
    let sum = 0,
      count = 0
    for (const f of this.frames) {
      const at = Math.round((f.time + this.lead) * rate)
      for (let i = at; i < at + 160 && i < pcm.length; i++, count++) sum += pcm[i] ** 2
    }
    const gain = 0.11 / (Math.sqrt(sum / (count || 1)) || 1)
    for (let i = 0; i < pcm.length; i++) pcm[i] *= gain
    this.cache = new Map()
  }

  get seconds() {
    return this.pcm.length / rate
  }

  // Sung pitch at a time of the recording.
  pitch(time) {
    const { frames } = this
    let low = 0,
      high = frames.length - 1
    while (low < high) {
      const mid = (low + high) >> 1
      if (frames[mid].time < time) low = mid + 1
      else high = mid
    }
    const a = frames[Math.max(0, low - 1)],
      b = frames[low]
    return Math.abs(a.time - time) < Math.abs(b.time - time) ? a.pitch : b.pitch
  }

  // Beginnings of the periods between two samples: always the point that
  // looks most like the one before.
  marks(from, to) {
    const { pcm, lead } = this
    const period = (i) => rate / hertz(this.pitch(i / rate - lead))
    let first = from
    const reach = Math.min(to, from + period(from))
    for (let i = from; i < reach; i++) if (pcm[i] > pcm[first]) first = i
    const out = [first]
    while (true) {
      const last = out.at(-1),
        p = period(last)
      if (last + p >= to || out.length > 6000) return out
      const half = Math.round(p / 2)
      let best = -Infinity,
        at = Math.round(last + p)
      for (let i = Math.round(last + p * 0.86); i <= last + p * 1.14; i++) {
        let same = 0,
          energy = 1e-9
        for (let k = -half; k < half; k += 2) {
          const x = pcm[i + k] ?? 0
          same += x * (pcm[last + k] ?? 0)
          energy += x * x
        }
        const score = same / Math.sqrt(energy) - Math.abs(i - last - p) * 1e-5
        if (score > best) {
          best = score
          at = i
        }
      }
      out.push(at)
    }
  }

  // One note: `from` and `to` are times in the recording, `length` is how long
  // it shall last, `pitch` where it shall be. Returns samples that begin
  // `before` seconds ahead of the beat, so that a "d" or "h" is not lost.
  sing({ from, to, length, pitch, keep = 0.35 }) {
    const key = [from, to, length.toFixed(3), pitch.toFixed(2)].join()
    if (this.cache.has(key)) return this.cache.get(key)
    const { pcm, lead } = this
    const start = Math.max(0, Math.round((from + lead) * rate)),
      stop = Math.min(pcm.length, Math.round((to + lead) * rate))
    const before = Math.min(start, Math.round(0.03 * rate))
    // Nobody hums on for ever: rather let a note end early.
    const wanted = Math.round(Math.min(length, ((stop - start) / rate) * 2.6) * rate)
    const out = new Float32Array(before + wanted + Math.round(0.03 * rate))
    const marks = this.marks(start, stop)
    const centre = median(marks.map((m) => this.pitch(m / rate - lead)))
    // The attack keeps its pace, only the rest is stretched.
    const attack = Math.min(0.06 * rate, (stop - start) / 3, wanted / 3)
    const source = (t) =>
      t < attack ? start + t : start + attack + ((t - attack) * (stop - start - attack)) / Math.max(1, wanted - attack)
    let k = 0
    for (let t = marks[0] - start; t < wanted; ) {
      const goal = source(t)
      while (k + 1 < marks.length && Math.abs(marks[k + 1] - goal) <= Math.abs(marks[k] - goal)) k++
      const m = marks[k]
      const sung = this.pitch(m / rate - lead)
      const own = rate / hertz(sung)
      const drift = Math.max(-keep, Math.min(keep, sung - centre))
      const next = rate / hertz(pitch + drift)
      const half = Math.round(own),
        at = before + Math.round(t)
      const gain = Math.min(1.6, next / own)
      for (let i = -half; i <= half; i++) {
        const j = at + i
        if (j < 0 || j >= out.length) continue
        out[j] += (pcm[m + i] ?? 0) * (0.5 + 0.5 * Math.cos((Math.PI * i) / half)) * gain
      }
      t += next
    }
    // The breath or consonant ahead comes unchanged and hands over.
    const fade = Math.round(0.008 * rate)
    for (let i = 0; i < before + fade; i++) {
      const x = pcm[start - before + i] ?? 0
      const up = Math.min(1, i / fade)
      if (i < before) out[i] = x * up
      else out[i] = out[i] * ((i - before) / fade) + x * (1 - (i - before) / fade)
    }
    // Quiet notes come forward, but not all the way.
    let sum = 0
    for (let i = before; i < before + wanted; i++) sum += out[i] ** 2
    const lift = Math.min(2.2, (0.11 / (Math.sqrt(sum / wanted) || 1)) ** 0.6)
    const tail = Math.round(0.035 * rate)
    for (let i = 0; i < out.length; i++) {
      const rest = before + wanted + tail / 2 - i
      out[i] *= lift * Math.max(0, Math.min(1, rest / tail))
    }
    const result = { data: out, before: before / rate }
    this.cache.set(key, result)
    return result
  }
}
