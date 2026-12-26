// The new instruments share a pitch track in real seconds. Nothing here assumes
// a tempo, a key or a maximum number of notes.
const clamp = (x, low, high) => Math.max(low, Math.min(x, high))
const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const hzToMidi = (hz) => 69 + 12 * Math.log2(hz / 440)
export const hop = 0.01

export const voice = { window: 0.034, rival: 0.035, double: 0.095, register: 0.02, free: 8 }

// YIN cumulative mean normalized difference. Retain several plausible periods
// until we know which trajectory is consistent across the phrase.
function periods(wave, start, rate) {
  const maxLag = Math.ceil(rate / 68)
  const size = Math.round(rate * voice.window)
  const d = new Float32Array(maxLag + 2)
  let sum = 0
  for (let k = 1; k < d.length; k++) {
    let diff = 0
    for (let i = start; i < start + size; i++) diff += (wave[i] - wave[i + k]) ** 2
    sum += diff
    d[k] = sum ? (diff * k) / sum : 1
  }
  const options = []
  for (let k = Math.floor(rate / 1100); k <= maxLag; k++) {
    if (d[k] > 0.42 || d[k] >= d[k - 1] || d[k] > d[k + 1]) continue
    const lag = k + (0.5 * (d[k - 1] - d[k + 1])) / (d[k - 1] + d[k + 1] - 2 * d[k])
    // Twice the true period fits just as well as the period itself, so a longer
    // one has to pay if a shorter one is about as good. If it fits clearly
    // better, the shorter one is only a strong overtone.
    const rival = options.some((o) => o.loss < d[k] + voice.rival)
    options.push({ pitch: hzToMidi(rate / lag), loss: d[k], extra: rival ? voice.double : 0 })
  }
  return options
}

// With a known register, a period far away from it needs better evidence. This
// is what keeps single notes from jumping by one or two octaves.
function trace(frames, register) {
  let previous = []
  function resolve() {
    let node = previous.reduce((a, b) => (!a || b.cost < a.cost ? b : a), null)
    while (node) {
      node.frame.pitch = node.pitch
      node = node.from
    }
    previous = []
  }
  for (const frame of frames) {
    if (!frame.options.length) {
      resolve()
      continue
    }
    previous = frame.options.map((o) => {
      let from,
        penalty = Infinity
      for (const p of previous) {
        const jump = Math.abs(o.pitch - p.pitch)
        const loss = p.cost + Math.min(0.62, jump * 0.093)
        if (loss < penalty) {
          from = p
          penalty = loss
        }
      }
      const far = register ? Math.max(0, Math.abs(o.pitch - register) - voice.free) : 0
      const cost = o.loss + o.extra + far * voice.register + (from ? penalty : 0)
      return { cost, from, frame, pitch: o.pitch }
    })
  }
  resolve()
}

// Depth of the loudness dip around each frame in decibels, measured against
// the weaker of its two shoulders. "Da-da-da" or "mm-mm" on one pitch shows
// here only, the pitch track runs straight through.
function dips(run) {
  const db = run.map((f) => 20 * Math.log10(Math.max(f.rms, 1e-6)))
  const reach = 11
  return db.map((v, i) => {
    let left = -Infinity,
      right = -Infinity
    for (let k = Math.max(0, i - reach); k < i; k++) left = Math.max(left, db[k])
    for (let k = i + 1; k <= Math.min(db.length - 1, i + reach); k++) right = Math.max(right, db[k])
    const depth = Math.min(left, right) - v
    // Only the bottom of a dip counts, so that one dip is one boundary.
    const bottom = v <= Math.min(...db.slice(Math.max(0, i - 4), i + 5))
    return bottom && depth > 0 ? depth : 0
  })
}

export const model = {
  slack: 0.5, // semitones around a note that cost nothing (vibrato)
  cap: 1.1, // most that a single frame may cost: slides stay cheap
  change: 5.3, // price of a new note at another pitch
  repeat: 6.2, // price of the same pitch again, without a dip
  dip: 0.95, // refund per decibel of dip
  dipMax: 8,
  shortest: 8, // frames
}

// Viterbi over a quarter-tone-fine grid of held pitches. A frame costs what it
// deviates from the held pitch, up to a cap: scoops, slides and vibrato are
// cheaper than an extra note, a held semitone is not.
function split(run) {
  const m = model
  const pitches = run.map((f) => f.pitch)
  const low = Math.floor(Math.min(...pitches)) - 1,
    count = Math.ceil((Math.max(...pitches) - low + 1) * 4)
  const dip = dips(run)
  let cost = new Float64Array(count)
  const from = []
  for (let t = 0; t < run.length; t++) {
    const next = new Float64Array(count),
      back = new Int32Array(count)
    let best = 0
    for (let s = 1; s < count; s++) if (cost[s] < cost[best]) best = s
    const refund = Math.min(m.dipMax, dip[t] * m.dip)
    for (let s = 0; s < count; s++) {
      const off = Math.abs(pitches[t] - (low + s / 4))
      const emit = Math.min(m.cap, Math.max(0, off - m.slack))
      // Negative back pointers mark a new note that starts at this frame.
      let c = cost[s],
        b = s
      if (t) {
        const near = Math.abs(best - s) < 3
        const change = cost[best] + (near ? m.repeat : m.change) - refund
        if (change < c) {
          c = change
          b = -best - 1
        }
        const again = cost[s] + m.repeat - refund
        if (again < c) {
          c = again
          b = -s - 1
        }
      }
      next[s] = c + emit
      back[s] = b
    }
    from.push(back)
    cost = next
  }
  let s = 0
  for (let k = 1; k < count; k++) if (cost[k] < cost[s]) s = k
  const chunks = []
  let end = run.length
  for (let t = run.length - 1; t >= 0; t--) {
    const b = from[t][s]
    if (b >= 0 && t) continue
    chunks.unshift({ from: t, to: end, dip: dip[t] })
    end = t
    if (t) s = -b - 1
  }
  // Too short to be a note: give the frames to the neighbour closer in pitch.
  const value = (c) => median(pitches.slice(c.from, c.to))
  for (let i = 0; i < chunks.length && chunks.length > 1; i++) {
    const c = chunks[i]
    if (c.to - c.from >= m.shortest) continue
    const p = value(c),
      a = chunks[i - 1],
      b = chunks[i + 1]
    if (!b || (a && Math.abs(value(a) - p) < Math.abs(value(b) - p))) a.to = c.to
    else b.from = c.from
    chunks.splice(i, 1)
    i = Math.max(-1, i - 2)
  }
  // A slow slide can hold long enough to look like a note on the way.
  for (let i = 1; i < chunks.length - 1; i++) {
    const c = chunks[i]
    if (c.to - c.from > 20) continue
    const slope = pitches[c.to - 1] - pitches[c.from]
    const way = value(chunks[i + 1]) - value(chunks[i - 1])
    if (Math.abs(slope) < 0.75 || slope * way <= 0) continue
    const middle = (c.from + c.to) >> 1
    chunks[i - 1].to = chunks[i + 1].from = middle
    chunks.splice(i--, 1)
  }
  return chunks.map((c) => {
    const group = run.slice(c.from, c.to)
    // The first part of a sung note is often a scoop, the end falls off.
    const skip = Math.floor(group.length * 0.2)
    const core = group.slice(skip, group.length - Math.floor(skip / 2))
    return {
      start: group[0].time,
      end: group.at(-1).time + hop,
      pitch: median(core.map((f) => f.pitch)),
      level: median(group.map((f) => f.level)),
    }
  })
}

export function analyse(pcm, sourceRate) {
  const factor = Math.max(1, Math.floor(sourceRate / 11025)),
    rate = sourceRate / factor
  const wave = new Float32Array(Math.floor(pcm.length / factor))
  let dc = 0
  for (let i = 0; i < wave.length; i++) {
    let x = 0
    for (let j = 0; j < factor; j++) x += pcm[i * factor + j] / factor
    dc += 0.024 * (x - dc)
    wave[i] = x - dc
  }
  const frames = []
  const width = Math.round(rate * (0.017 + voice.window)),
    half = Math.round(rate * hop * 0.64)
  for (let i = 0; ; i++) {
    const start = Math.round(i * rate * hop)
    if (start + width > wave.length) break
    const center = start + Math.floor(width / 2)
    let energy = 0
    for (let k = center - half; k < center + half; k++) energy += wave[k] * wave[k]
    const rms = Math.sqrt(energy / (2 * half))
    frames.push({ time: i * hop, rms, options: [] })
  }
  const sorted = frames.map((f) => f.rms).sort((a, b) => a - b)
  const peak = sorted[Math.floor(sorted.length * 0.97)]
  if (!peak || peak < 0.0009) return null
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]
    if (f.rms < Math.max(0.00085, peak * 0.055)) continue
    f.options = periods(wave, Math.round(i * rate * hop), rate)
  }
  trace(frames)
  const heard = frames.filter((f) => f.pitch).map((f) => f.pitch)
  if (!heard.length) return null
  trace(frames, median(heard))
  // Only bridge brief dropouts with energy, never fill a real rest.
  for (let i = 1; i < frames.length - 1; i++) {
    if (frames[i].pitch || frames[i].rms < peak * 0.09 || !frames[i - 1].pitch) continue
    const next = frames.slice(i + 1, i + 5).find((f) => f.pitch)
    if (next && Math.abs(next.pitch - frames[i - 1].pitch) < 1.8)
      frames[i].pitch = (next.pitch + frames[i - 1].pitch) / 2
  }
  const runs = []
  let run = []
  for (const f of frames) {
    if (!f.pitch) {
      run = []
      continue
    }
    if (!run.length) runs.push(run)
    run.push(f)
  }
  const track = [],
    notes = []
  let origin
  for (const voiced of runs) {
    if (voiced.length < 7) continue
    origin ??= voiced[0].time
    const smooth = voiced.map((f, i) => {
      const near = voiced.slice(Math.max(0, i - 2), i + 3)
      return {
        time: f.time - origin,
        rms: f.rms,
        pitch: median(near.map((n) => n.pitch)),
        level: clamp((median(near.map((n) => n.rms)) / peak) ** 0.56, 0.08, 1),
      }
    })
    track.push(smooth)
    notes.push(...split(smooth))
  }
  if (!notes.length) return null
  return { track, notes, origin: origin + 0.018, duration: notes.at(-1).end }
}

// Synthetic demonstration with unequal note lengths, a slide and a semitone.
// It passes through the very same microphone analysis as a real take.
export function examplePCM(rate, ornaments = false) {
  const pcm = new Float32Array(Math.ceil(2.82 * rate))
  // Three sustained targets with small, deliberate approach notes, suitable
  // for comparing detail settings against the six-note timing fixture.
  const events = ornaments
    ? [
        [0.08, 0.2, 59],
        [0.2, 0.6, 60],
        [0.6, 0.71, 61],
        [0.82, 0.93, 65],
        [0.93, 1.26, 64],
        [1.4, 1.51, 61],
        [1.51, 2.38, 62],
        [2.38, 2.5, 61],
      ]
    : [
        [0.08, 0.32, 58],
        [0.39, 0.54, 61],
        [0.59, 1.15, 65],
        [1.37, 1.6, 64],
        [1.65, 1.89, 65],
        [1.92, 2.65, 60],
      ]
  for (const [index, [a, b, note]] of events.entries()) {
    let phase = 0
    for (let i = Math.ceil(a * rate); i < b * rate; i++) {
      const t = i / rate - a
      const pitch = note - (index === 2 ? 1.6 : 0.16) * Math.exp(-t * 28) + 0.11 * Math.sin(30 * t)
      phase += (Math.PI * 2 * 440 * 2 ** ((pitch - 69) / 12)) / rate
      const volume = Math.min(1, t / 0.028, (b - a - t) / 0.043) * (0.22 + 0.03 * Math.sin(t * 7))
      pcm[i] = volume * (Math.sin(phase) + 0.36 * Math.sin(phase * 2) + 0.18 * Math.sin(phase * 3))
    }
  }
  return pcm
}
