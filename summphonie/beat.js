import { place, pulse } from './clock.js?v=10'
import { rate as target } from './sounds.js?v=10'

// The rhythm people make themselves: one bar of eight steps for three noises.
export const drums = ['kick', 'snare', 'hat']
export const steps = 8
export const loudness = { kick: 0.8, snare: 0.5, hat: 0.32 }

const row = (text) => [...text].map((c) => c === 'x')
const bar = (kick, snare, hat) => ({ kick: row(kick), snare: row(snare), hat: row(hat) })
export const empty = () => bar('........', '........', '........')
export const ideas = [
  bar('x...x...', '..x...x.', 'xxxxxxxx'),
  bar('x..x....', '..x...x.', 'x.x.x.x.'),
  bar('x.x.x.x.', '..x...x.', '.x.x.x.x'),
  bar('x..xx...', '..x...xx', '.x.x.x..'),
  bar('x.....x.', '...x..x.', 'x.x.x.x.'),
  bar('x...x.x.', '..xx....', '.......x'),
  bar('x..x..x.', '....x...', 'xx.xx.xx'),
]

const loud = (pcm, from, to) => {
  let sum = 0
  // A "ts" is quiet but bright, so quick changes count more.
  for (let i = Math.max(1, from); i < to && i < pcm.length; i++) sum += (pcm[i] + 1.5 * (pcm[i] - pcm[i - 1])) ** 2
  return Math.sqrt(sum / Math.max(1, to - from))
}

// How bright a noise is: the centre of its spectrum in octaves above 100 Hz.
function brightness(pcm, from, rate) {
  const n = Math.round(0.045 * rate)
  let sum = 0,
    weighted = 0
  for (let octave = 0; octave <= 6.6; octave += 0.2) {
    const w = (2 * Math.PI * 100 * 2 ** octave) / rate
    // A few short windows, so that noise gives a steady value.
    let power = 0
    for (let part = 0; part < 3; part++) {
      const size = Math.floor(n / 3)
      let re = 0,
        im = 0
      for (let i = 0; i < size; i++) {
        const x = (pcm[from + part * size + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
        re += x * Math.cos(w * i)
        im += x * Math.sin(w * i)
      }
      power += re * re + im * im
    }
    // Equal steps in octaves cover more and more hertz.
    power *= 2 ** octave
    sum += power
    weighted += power * octave
  }
  return weighted / (sum || 1)
}

// Every "boom", "chak", clap or knock in a recording.
export function hits(pcm, rate) {
  const hop = Math.round(0.005 * rate)
  const level = Array.from({ length: Math.floor(pcm.length / hop) }, (_, i) => loud(pcm, i * hop, (i + 2) * hop))
  const peak = Math.max(0, ...level)
  if (peak < 0.004) return []
  const floor = level.slice().sort((a, b) => a - b)[Math.floor(level.length * 0.2)]
  const gate = Math.max(peak * 0.1, floor * 3)
  const found = []
  for (let i = 1; i < level.length; i++) {
    const before = Math.min(...level.slice(Math.max(0, i - 9), i))
    const top = Math.max(...level.slice(i, i + 5))
    if (level[i] < gate || top < before * 2.4) continue
    if (found.length && (i - found.at(-1).i) * 0.005 < 0.11) continue
    found.push({ i, time: i * 0.005, level: top })
  }
  // Two hits of the same clatter: keep only what stands out.
  const list = found.map(({ i, time, level: l }) => {
    const bright = brightness(pcm, i * hop, rate)
    return { time, level: l, bright, drum: bright < 2.6 ? 'kick' : bright > 5.5 ? 'hat' : 'snare' }
  })
  // "Boom ts boom ts" is a drum and its answer, not a hat alone.
  if (!list.some((h) => h.drum === 'snare') && list.some((h) => h.drum === 'kick'))
    for (const h of list) if (h.drum === 'hat') h.drum = 'snare'
  return list
}

// Several bars become one: a step stays when it comes in at least half of them.
export function listen(pcm, rate) {
  const list = hits(pcm, rate)
  if (list.length < 2) return null
  const from = list[0].time
  const notes = list.map((h, i) => ({ start: h.time, end: list[i + 1]?.time ?? h.time + 0.3 }))
  let beat = pulse(notes)
  const grid = place(notes.map((n) => n.start - from), beat, [0, 0.4, 9, 20]).all.map((x) => Math.round(x / 4))
  // A bar begins with a boom, also when the first noise got lost.
  const boom = Math.max(0, list.findIndex((h) => h.drum === 'kick'))
  const shift = steps - (grid[boom] % steps)
  const at = grid.map((x) => x + shift)
  const last = at.at(-1)
  const pattern = empty()
  for (const drum of drums)
    for (let s = 0; s < steps; s++) {
      const chances = Math.max(1, Math.floor((last - s) / steps) - Math.ceil((at[0] - s) / steps) + 1)
      const count = at.filter((a, i) => a % steps === s && list[i].drum === drum).length
      pattern[drum][s] = count > 0 && count >= chances / 2
    }
  // Loose playing can leave a noise without any step. Put its first one back.
  for (const drum of drums) {
    const first = list.findIndex((h) => h.drum === drum)
    if (first >= 0 && !pattern[drum].some(Boolean)) pattern[drum][at[first] % steps] = true
  }
  while (60 / beat > 137) beat *= 2
  while (60 / beat < 73) beat /= 2
  const bpm = Math.max(75, Math.min(135, Math.round(60 / beat / 5) * 5))
  return { steps: pattern, bpm, sounds: cutOut(pcm, rate, list) }
}

// The loudest example of every noise becomes an instrument.
function cutOut(pcm, rate, list) {
  const sounds = {}
  for (const drum of drums) {
    const own = list.filter((h) => h.drum === drum)
    if (!own.length) continue
    const best = own.reduce((a, b) => (b.level > a.level ? b : a))
    const next = list[list.indexOf(best) + 1]?.time ?? Infinity
    const from = Math.max(0, best.time - 0.008)
    const seconds = Math.min(0.4, next - 0.012 - from, pcm.length / rate - from)
    const data = new Float32Array(Math.max(1, Math.floor(seconds * target)))
    let peak = 0
    for (let i = 0; i < data.length; i++) {
      const x = (from + i / target) * rate,
        k = Math.floor(x)
      data[i] = (pcm[k] ?? 0) + ((pcm[k + 1] ?? 0) - (pcm[k] ?? 0)) * (x - k)
      peak = Math.max(peak, Math.abs(data[i]))
    }
    const tail = Math.min(data.length, Math.round(0.05 * target))
    for (let i = 0; i < data.length; i++)
      data[i] *= (0.5 / (peak || 1)) * Math.min(1, i / 90, (data.length - i) / tail)
    sounds[drum] = data
  }
  return sounds
}

// The bar as events for the renderer, times in beats.
export function strike(beat, from, to, full) {
  const events = []
  for (let k = Math.ceil(from * 2); k < to * 2; k++)
    for (const drum of drums) {
      if (!beat.steps[drum][k % steps]) continue
      const accent = k % 4 === 0 ? 1.08 : k % 2 ? 0.86 : 1
      events.push({ drum, at: k / 2, vel: loudness[drum] * accent * (full ? 1 : 0.85) })
    }
  return events
}
