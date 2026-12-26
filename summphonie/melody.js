// A pitch frame covers several periods even for a low voice. All musical
// computations below use fractional MIDI numbers and seconds until quantization.
export function pitchFrame(samples, rate) {
  let mean = 0,
    energy = 0
  for (const x of samples) mean += x
  mean /= samples.length
  for (const x of samples) energy += (x - mean) ** 2
  const rms = Math.sqrt(energy / samples.length)
  if (rms < 0.002) return null

  // McLeod normalized square difference. Keep the earliest strong peak to
  // distinguish the fundamental from multiples of its period.
  const maxLag = Math.ceil(rate / 70)
  const score = new Float32Array(maxLag + 2)
  let strongest = 0,
    negative = false,
    denom = 2 * energy
  const peaks = []
  for (let lag = 1; lag < score.length; lag++) {
    let corr = 0
    denom -= (samples[lag - 1] - mean) ** 2 + (samples[samples.length - lag] - mean) ** 2
    for (let i = lag; i < samples.length; i++) corr += (samples[i] - mean) * (samples[i - lag] - mean)
    score[lag] = (2 * corr) / denom
    if (score[lag] < 0) negative = true
    const peak = score[lag - 1]
    if (
      negative &&
      lag - 1 >= rate / 1050 &&
      peak >= 0.7 &&
      peak >= score[lag] &&
      peak > score[lag - 2]
    ) {
      strongest = Math.max(strongest, peak)
      peaks.push(lag - 1)
    }
  }
  const p = peaks.find((k) => score[k] >= strongest * 0.92)
  if (!p) return null
  const lag = p + (0.5 * (score[p - 1] - score[p + 1])) / (score[p - 1] + score[p + 1] - 2 * score[p])
  return { pitch: 69 + 12 * Math.log2(rate / (440 * lag)), rms }
}
const median = (values) => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)]
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))

export function transcribe(pcm, rate) {
  const step = Math.max(1, Math.floor(rate / 11025))
  const wave = new Float32Array(Math.floor(pcm.length / step))
  for (let i = 0; i < wave.length; i++) {
    for (let k = 0; k < step; k++) wave[i] += pcm[i * step + k] / step
  }
  rate /= step
  const size = Math.round(rate * 0.052),
    hop = Math.round(rate * 0.02)
  const frames = []
  for (let i = 0; i + size <= wave.length; i += hop)
    frames.push(pitchFrame(wave.subarray(i, i + size), rate))
  const voiced = frames.filter(Boolean)
  if (!voiced.length) return []
  const floor = Math.max(0.002, median(voiced.map((f) => f.rms)) * 0.1)
  const clean = frames.map((f, i) => {
    if (!f || f.rms < floor) return null
    // Measure gaps on a shorter, non-overlapping window. A 52 ms pitch
    // frame can straddle two separate articulations of the same note.
    const center = i * hop + Math.floor((size - hop) / 2)
    let power = 0
    for (let k = center; k < center + hop; k++) power += wave[k] * wave[k]
    if (power < hop * floor ** 2) return null
    const neighbors = frames.slice(Math.max(0, i - 1), i + 2).filter(Boolean)
    return neighbors.length === 3 ? median(neighbors.map((n) => n.pitch)) : f.pitch
  })
  const groups = []
  let group
  for (let i = 0; i < clean.length; i++) {
    const p = clean[i]
    if (p === null) continue
    // Require a sustained pitch change, ignoring brief slides and vibrato.
    const delta = group ? p - median(group.values.slice(-9)) : 0
    if (
      !group ||
      i - group.end > 2 ||
      (Math.abs(delta) > 1.05 &&
        Math.abs((clean[i + 1] ?? p) - p) < 0.85 &&
        Math.abs((clean[i + 2] ?? p) - p) < 1.15)
    ) {
      group = { start: i, values: [] }
      groups.push(group)
    }
    group.end = i
    group.values.push(p)
  }
  const notes = groups
    .filter((g) => g.values.length >= 5)
    .map((g) => ({
      start: (g.start * hop) / rate,
      end: (g.end * hop + size) / rate,
      pitch: median(g.values),
      drift: g.values.at(-1) - g.values[0],
    }))
  // Avoid turning the middle of a continuous portamento into a short note.
  return notes.filter((n, i) => {
    const before = notes[i - 1],
      after = notes[i + 1]
    if (!before || !after || n.end - n.start > 0.19 || Math.abs(n.drift) < 0.7) return true
    return (
      before.end < n.start ||
      n.end < after.start ||
      (n.pitch - before.pitch) * (after.pitch - n.pitch) <= 0
    )
  })
}

const scale = [0, 2, 4, 7, 9]
export const interval = (d) => 12 * Math.floor(d / 5) + scale[((d % 5) + 5) % 5]
const nearest = (values, cost) => values.reduce((best, n) => (cost(n) < cost(best) ? n : best))
const degrees = Array.from({ length: 41 }, (_, i) => i - 20)
function fit(notes, root) {
  // Choose scale pitches together. Flattening two distinct sung notes costs
  // more than a small adjustment to either one.
  let prev
  let cost = 0
  const mapped = notes.map((n, i) => {
    const error = (d) => {
      let value = (interval(d) + root - n.pitch) ** 2
      if (i) {
        const sung = n.pitch - notes[i - 1].pitch
        const played = interval(d) - interval(prev)
        value += 0.34 * (sung - played) ** 2
        if (Math.abs(sung) > 1 && Math.sign(sung) !== Math.sign(played)) value += 2.5
      }
      return value
    }
    const degree = nearest(degrees, error)
    cost += error(degree)
    prev = degree
    return degree
  })
  cost += Math.abs(root - notes[0].pitch) * 0.11
  return { root, cost, mapped }
}

export function makeMotif(raw, key) {
  if (!raw.length) return null
  // Limit to one onset per eighth note. Keep the longest events if necessary.
  const notes = [...raw]
    .sort((a, b) => b.end - b.start - (a.end - a.start))
    .slice(0, 16)
    .sort((a, b) => a.start - b.start)
  let fitResult
  if (key) {
    const shift = Math.round((median(notes.map((n) => n.pitch)) - key.root) / 12)
    fitResult = fit(notes, key.root + shift * 12)
  } else {
    const options = Array.from({ length: 49 }, (_, i) => fit(notes, notes[0].pitch + i / 4 - 6))
    fitResult = nearest(options, (o) => o.cost)
    key = {
      root: fitResult.root,
      tonic: 60 + Math.round(fitResult.root - 60) - 12 * Math.round((fitResult.root - 62) / 12),
    }
  }
  const origin = notes[0].start
  const span = notes.at(-1).end - origin
  // Expand a short idea to one bar, longer ones to two. Voice and response
  // always occupy equal amounts of musical time.
  const length = (span < 2.35 && notes.length <= 7) || notes.length === 1 ? 8 : 16
  const time = (t) => ((t - origin) / span) * length
  let last = -1
  const starts = notes.map((n, i) => {
    const position = time(n.start)
    const beat = 2 * Math.round(position / 2)
    const desired = Math.abs(beat - position) < 0.64 ? beat : Math.round(position)
    return (last = clamp(desired, last + 1, length - (notes.length - i)))
  })
  const motif = notes.map((n, i) => ({
    at: starts[i],
    duration: clamp(Math.round(time(n.end) - time(n.start)), 1, (starts[i + 1] ?? length) - starts[i]),
    degree: clamp(fitResult.mapped[i], -4, 9),
  }))
  return { motif, length, key }
}

export function answer({ motif, length }, round) {
  const first = motif[0].degree
  const lift = round % 2 === 0 ? 1 : -1
  const echo = motif
    .filter((n) => n.at < length - 4)
    .map((n) => ({
      at: n.at,
      duration: Math.min(n.duration, length - 4 - n.at),
      degree: clamp(n.degree + lift, -3, 8),
    }))
  const last = echo.at(-1)
  if (last && last.at + last.duration < length - 5) {
    echo.push({ at: length - 6, duration: 2, degree: clamp(last.degree + lift, -3, 8) })
  } else if (last && echo.length === 1 && last.duration > 2) {
    last.duration = 2
    echo.push({ at: 2, duration: 2, degree: clamp(first + lift * 2, -3, 8) })
  }
  const from = echo.at(-1)?.degree ?? first
  const tonic = nearest([0, 5], (d) => Math.abs(d - from))
  const direction = from > tonic ? 1 : -1
  echo.push(
    { at: length - 4, duration: 1, degree: tonic + direction * 2 },
    { at: length - 3, duration: 1, degree: tonic + direction },
    { at: length - 2, duration: 2, degree: tonic },
  )
  return echo
}
