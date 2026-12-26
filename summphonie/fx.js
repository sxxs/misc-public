// One curve over the whole piece moves a DJ filter: 0.5 is the plain sound,
// below it gets dull like under water, above it gets thin like a small radio.
// On top there are movements in time with the beat.
export const points = 65

const mix = (a, b, x) => a + (b - a) * Math.max(0, Math.min(1, x))
const curve = (fn) => Array.from({ length: points }, (_, i) => fn(i / (points - 1)))

// `marks` are the beginnings of the sections, as parts of the whole piece.
export const presets = {
  Normal: () => curve(() => 0.5),
  Auftauchen: (marks) => 
    // In a long piece the sound is there with the first chorus.
    curve((x) => mix(0.1, 0.5, (x - marks[0]) / ((marks.length > 3 ? marks[1] : marks.at(-1)) - marks[0]))),
  Radio: (marks) => curve((x) => (x < (marks[1] ?? 0.5) ? 0.86 : 0.5)),
  Drop: (marks) =>
    curve((x) => {
      const next = marks.slice(1).find((m) => m > x + 1e-6)
      const from = marks.findLast((m) => m <= x + 1e-6) ?? 0
      if (!next) return 0.5
      return mix(0.5, 0.92, ((x - from) / (next - from) - 0.6) / 0.37)
    }),
  Wellen: (marks) => curve((x) => (x < marks[0] ? 0.5 : 0.31 + 0.19 * Math.cos((x - marks[0]) * 2 * Math.PI * 6))),
  Tauchgang: (marks) =>
    curve((x) => {
      const from = marks[1] ?? 0.4,
        to = marks[2] ?? 0.7
      const y = (x - from) / (to - from)
      return y <= 0 || y >= 1 ? 0.5 : 0.5 - 0.4 * Math.sin(Math.PI * y) ** 0.6
    }),
}
export const moves = { none: 'Ruhig', wah: 'Wah-wah', pump: 'Pumpen', chop: 'Stottern' }

// What fits the piece: calm styles get slow curves, dance styles more movement.
export function suggest(style, last) {
  const calm = ['classical', 'orchestra', 'free', 'children', 'christmas'].includes(style)
  const list = calm
    ? [['Auftauchen', 'none'], ['Tauchgang', 'none'], ['Wellen', 'none'], ['Radio', 'none']]
    : [['Drop', 'pump'], ['Auftauchen', 'pump'], ['Radio', 'chop'], ['Drop', 'chop'], ['Wellen', 'wah'], ['Auftauchen', 'wah'], ['Radio', 'pump']]
  const other = list.filter(([a, b]) => a + b !== last)
  const [name, move] = other[Math.floor(Math.random() * other.length)]
  return { name, move }
}

export const neutral = ({ curve: c, move }) => move === 'none' && c.every((v) => Math.abs(v - 0.5) < 0.02)

// All values of the filter at one moment. `pulse` is { from, beat } in seconds.
export function at({ curve: c, move }, time, duration, pulse) {
  const x = Math.max(0, Math.min(1, time / duration)) * (points - 1)
  const i = Math.min(points - 2, Math.floor(x))
  const v = c[i] + (c[i + 1] - c[i]) * (x - i)
  const down = Math.max(0, (0.48 - v) / 0.48),
    up = Math.max(0, (v - 0.52) / 0.48)
  let low = 15500 * (230 / 15500) ** down,
    gain = 1 - 0.15 * Math.max(down, up)
  const high = 12 * (2100 / 12) ** up
  let peak = Math.min(1, 4 * down) * 7
  const { from = 0, beat = 0.6 } = pulse ?? {}
  const pos = (time - from) / beat
  // The recording at the beginning stays as it is.
  if (pos >= 0) {
    const part = pos % 1
    if (move === 'wah') {
      low = Math.min(low, 520 * 9 ** Math.sin(Math.PI * part) ** 2)
      peak = Math.max(peak, 9)
    }
    if (move === 'pump') gain *= 0.28 + 0.72 * Math.min(1, part / 0.55) ** 1.4
    // Sixteenths, only at the end of every second bar.
    if (move === 'chop' && pos % 8 >= 6) gain *= (pos * 4) % 1 < 0.55 ? 1 : 0.06
  }
  return { low, high, gain, peak }
}

export function chain(ctx) {
  const low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  low.type = 'lowpass'
  high.type = 'highpass'
  const limit = ctx.sampleRate * 0.48
  low.frequency.value = Math.min(limit, 15500)
  high.frequency.value = 12
  low.Q.value = high.Q.value = 0
  low.connect(high).connect(gain)
  const params = [low.frequency, high.frequency, low.Q, gain.gain]
  const values = (s) => [Math.min(limit, s.low), s.high, s.peak, s.gain]
  return {
    input: low,
    output: gain,
    // Live: go there within a few milliseconds.
    set: (s) => values(s).forEach((v, i) => params[i].setTargetAtTime(v, ctx.currentTime, 0.008)),
    // For a file: everything at once.
    write(fx, duration, pulse) {
      const count = Math.ceil(duration * 100)
      const tracks = params.map(() => new Float32Array(count + 1))
      for (let k = 0; k <= count; k++)
        values(at(fx, (k / count) * duration, duration, pulse)).forEach((v, i) => (tracks[i][k] = v))
      tracks.forEach((t, i) => params[i].setValueCurveAtTime(t, 0, duration))
    },
  }
}

// The finished piece with its effects, for saving.
export async function print(buffer, fx, pulse) {
  if (neutral(fx)) return buffer
  const ctx = new OfflineAudioContext(2, buffer.length, buffer.sampleRate)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = chain(ctx)
  filter.write(fx, buffer.duration, pulse)
  source.connect(filter.input)
  filter.output.connect(ctx.destination)
  source.start()
  const out = await ctx.startRendering()
  let peak = 0
  for (const c of [0, 1]) for (const x of out.getChannelData(c)) peak = Math.max(peak, Math.abs(x))
  if (peak > 0.95) for (const c of [0, 1]) out.getChannelData(c).forEach((x, i, all) => (all[i] = (x * 0.95) / peak))
  return out
}
