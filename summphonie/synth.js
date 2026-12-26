import { rate } from './sounds.js?v=14'

// Instruments that never were recorded: the sound chip of an old console and
// the synthesizers of a club. Loudness as the recorded ones, about 0.11.

// Softens the jump of a wave, so that high notes do not whistle.
const blep = (p, d) => {
  if (p < d) return (p / d) * 2 - (p / d) ** 2 - 1
  if (p > 1 - d) return ((p - 1) / d) ** 2 + ((p - 1) / d) * 2 + 1
  return 0
}
const saw = (p, d) => 2 * p - 1 - blep(p, d)
const pulse = (p, d, width) => (p < width ? 1 : -1) + blep(p, d) - blep((p + 1 - width) % 1, d) - (2 * width - 1)
const vibrato = (t, depth) => (t < 0.28 ? 0 : depth * Math.min(1, (t - 0.28) * 4) * Math.sin(36 * t))

// `wave(phase, step, time)`, `tone(time)` is the cutoff in hertz.
export const synths = {
  pulse: { release: 0.03, shake: 0.16, env: (t) => 0.62 + 0.5 * Math.exp(-9 * t), wave: (p, d) => 0.12 * pulse(p, d, 0.25) },
  square: { release: 0.03, shake: 0.1, env: (t) => 0.62 + 0.5 * Math.exp(-9 * t), wave: (p, d) => 0.1 * pulse(p, d, 0.5) },
  blip: { release: 0.02, env: (t) => Math.exp(-7 * t), wave: (p, d) => 0.17 * pulse(p, d, 0.125) },
  // Sixteen steps, as the triangle of the console.
  chip: { release: 0.02, env: () => 1, wave: (p) => 0.19 * (Math.round((4 * Math.abs(p - 0.5) - 1) * 7.5) / 7.5) },
  saw: { release: 0.09, attack: 0.012, shake: 0.14, spread: 0.09, env: () => 1, tone: (t) => 2600 + 3200 * Math.exp(-6 * t), wave: (p, d) => 0.16 * saw(p, d) },
  hollow: { release: 0.09, attack: 0.012, shake: 0.12, spread: 0.06, env: () => 1, tone: () => 2300, wave: (p, d) => 0.14 * pulse(p, d, 0.5) },
  pluck: { release: 0.12, spread: 0.1, env: (t) => Math.exp(-5 * t), tone: (t) => 380 + 5200 * Math.exp(-16 * t), wave: (p, d) => 0.3 * saw(p, d) },
  pad: { release: 0.12, attack: 0.16, spread: 0.13, env: () => 1, tone: () => 1500, wave: (p, d) => 0.18 * saw(p, d) },
  sub: { release: 0.04, attack: 0.004, env: (t) => 0.75 + 0.4 * Math.exp(-12 * t), tone: (t) => 260 + 1300 * Math.exp(-14 * t), wave: (p, d) => 0.13 * Math.sin(2 * Math.PI * p) + 0.12 * saw(p, d) },
}

// Reads one note sample by sample, as the mixer wants it.
export function voice(name, pitch, bend) {
  const s = synths[name]
  const parts = s.spread ? [-s.spread, s.spread] : [0]
  const phases = parts.map((_, i) => (i ? 0.37 : 0))
  let a = 0,
    b = 0
  return (t) => {
    const note = pitch + (bend ? bend(t) : vibrato(t, s.shake ?? 0))
    let x = 0
    parts.forEach((by, i) => {
      const step = (440 * 2 ** ((note + by - 69) / 12)) / rate
      phases[i] = (phases[i] + step) % 1
      x += s.wave(phases[i], step, t) / Math.sqrt(parts.length)
    })
    x *= s.env(t) * Math.min(1, t / (s.attack ?? 0.002))
    if (!s.tone) return x
    const k = 1 - Math.exp((-2 * Math.PI * s.tone(t)) / rate)
    a += k * (x - a)
    b += k * (a - b)
    return b
  }
}

const steps = (x, n) => Math.round(x * n) / n
// [seconds, wave(time, noise, held)]: `held(n)` repeats every value n times.
const kit = {
  kick8: [0.2, (t) => 0.5 * steps(Math.sin(2 * Math.PI * (48 * t + 5 * (1 - Math.exp(-28 * t)))), 7) * (1 - t / 0.2)],
  snare8: [0.16, (t, _, held) => (0.42 * held(4) + 0.12 * Math.sign(Math.sin(1100 * t))) * Math.exp(-17 * t)],
  hat8: [0.05, (t, _, held) => 0.4 * held(1) * Math.exp(-70 * t)],
  crash8: [0.7, (t, _, held) => 0.4 * held(2) * Math.exp(-5 * t)],
  kickE: [0.34, (t) => 0.52 * Math.tanh(1.7 * Math.sin(2 * Math.PI * (47 * t + 3.4 * (1 - Math.exp(-34 * t))))) * Math.min(1, (0.34 - t) / 0.2)],
  clapE: [0.26, (t, band) => 1.5 * band * (t < 0.033 ? Math.exp(-150 * (t % 0.011)) : Math.exp(-19 * (t - 0.033)))],
  hatE: [0.05, (t, _, held, high) => 0.34 * high * Math.exp(-75 * t)],
  openE: [0.2, (t, _, held, high) => 0.34 * high * Math.exp(-13 * t)],
  crashE: [1.4, (t, _, held, high) => 0.36 * high * Math.exp(-3.2 * t)],
  // Two seconds of rushing noise that lead into the next part.
  rise: [2, (t, band, held, high) => (0.9 * band * (1 - t / 3) + 0.2 * high * (t / 2)) * (t / 2) ** 2],
}
const beats = new Map()
export function beat(name) {
  if (!kit[name]) return null
  if (!beats.has(name)) {
    const [seconds, wave] = kit[name]
    const data = new Float32Array(Math.round(seconds * rate))
    let seed = 4711,
      last = 0,
      value = 0,
      count = 0,
      low = 0,
      wide = 0
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647
      const noise = seed / 1073741824 - 1
      const held = (n) => {
        if (count-- <= 0) {
          value = noise
          count = n - 1
        }
        return value
      }
      wide += 0.33 * (noise - wide)
      low += 0.09 * (wide - low)
      data[i] = wave(i / rate, wide - low, held, (noise - last) / 1.4)
      last = noise
    }
    beats.set(name, data)
  }
  return beats.get(name)
}
// What "boom, chak, ts" of an own beat become in these styles.
export const kits = {
  chip: { kick: 'kick8', snare: 'snare8', hat: 'hat8' },
  electro: { kick: 'kickE', snare: 'clapE', hat: 'hatE' },
}
