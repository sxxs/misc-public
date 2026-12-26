// One phase reference for melody, answer and accompaniment. The pulse of the
// singer is estimated from the onsets, then all onsets move to note values
// together. Work with absolute onset times: rounding successive durations
// would accumulate drift.

// Price of a position in the bar, per slider setting: on the beat, on the
// eighth, on the sixteenth, on the thirty-second. Finer positions are never
// forbidden, they need better evidence.
const prices = [
  [0, 1.6, 4, 7],
  [0, 0.7, 2.6, 6],
  [0, 0.12, 1.1, 5],
  [0, 0.08, 0.4, 3],
  [0, 0.03, 0.1, 0.4],
]
const spread = 0.045 // seconds that a relaxed singer is off the beat

// Give every onset a position in the bar, in 32nds of a beat grid of eight.
// Dynamic programming keeps the order without pushing later notes aside.
export function place(onsets, beat, price, offset = 0) {
  let paths = [{ at: -1, cost: 0, all: [] }]
  for (const [i, onset] of onsets.entries()) {
    const value = ((onset + offset) / beat) * 8
    const next = []
    for (let at = Math.max(0, Math.floor(value) - 5); at <= Math.ceil(value) + 5; at++) {
      const level = at % 8 === 0 ? 0 : at % 4 === 0 ? 1 : at % 2 === 0 ? 2 : 3
      const miss = ((value - at) / 8) * beat
      const local = (miss / spread) ** 2 / 2 + price[level]
      let best
      for (const p of paths) if (p.at < at && (!best || p.cost < best.cost)) best = p
      if (best) next.push({ at, cost: best.cost + local, all: [...best.all, at] })
    }
    paths = next.length ? next : [{ ...paths[0], at: paths[0].at + 1, all: [...paths[0].all, i ? paths[0].at + 1 : 0] }]
  }
  return paths.reduce((a, b) => (b.cost < a.cost ? b : a))
}

// A long take without a click in the ear gets faster or slower. The grid
// follows: every onset moves it a little towards the singer and corrects the
// tempo. Returns the positions, and for each of them the time and the length
// of a beat of the grid at this place, in seconds.
export function track(onsets, beat, price) {
  let paths = [{ at: 0, time: 0, beat, cost: 0, all: [] }]
  for (const [i, onset] of onsets.entries()) {
    const next = new Map()
    for (const p of paths) {
      const value = p.at + ((onset - p.time) / p.beat) * 8,
        first = i ? p.at + 1 : 0
      for (let at = Math.max(first, Math.floor(value) - 5); at <= Math.max(first, Math.ceil(value) + 5); at++) {
        const level = at % 8 === 0 ? 0 : at % 4 === 0 ? 1 : at % 2 === 0 ? 2 : 3
        const miss = ((value - at) / 8) * p.beat
        const cost = p.cost + (miss / spread) ** 2 / 2 + price[level]
        if (next.has(at) && cost >= next.get(at).cost) continue
        const pace = p.beat + (0.15 * miss) / Math.max(1, (at - p.at) / 8)
        next.set(at, { at, cost, time: onset - 0.6 * miss, beat: Math.max(beat * 0.75, Math.min(beat * 1.33, pace)), from: p })
      }
    }
    paths = [...next.values()]
      .sort((a, b) => a.cost - b.cost)
      .slice(0, 24)
      .map(({ from, ...p }) => ({ ...p, all: [...from.all, p] }))
  }
  return paths[0].all
}
// From here on, in seconds, a take is long.
const long = 6

// The pulse that makes the onsets fall on simple note values. Without a
// reference a tempo and its double fit equally well, so prefer walking pace,
// or the pace that was played before the take (`led`).
export function pulse(notes, led) {
  const first = notes[0].start
  // The beginning of a long take is enough, later the grid follows.
  const onsets = notes.map((n) => n.start - first).filter((t) => t <= long)
  if (onsets.length < 2) return led ??  Math.max(0.45, Math.min(0.9, notes[0].end - first))
  let best
  for (let beat = 0.36; beat <= 1.05; beat *= 1.012) {
    const found = place(onsets, beat, prices[2])
    // Straighten the estimate with a least-squares fit through the origin.
    let xy = 0,
      xx = 0
    found.all.forEach((at, i) => {
      xy += (at / 8) * onsets[i]
      xx += (at / 8) ** 2
    })
    const exact = xx ? Math.max(0.34, Math.min(1.1, xy / xx)) : beat
    const cost = place(onsets, exact, prices[2]).cost + (led ? 16 * Math.log2(exact / led) ** 2 : 2.2 * Math.log2(exact / 0.58) ** 2)
    if (!best || cost < best.cost) best = { beat: exact, cost }
  }
  return best.beat
}

export function align(notes, analysis, { bpm = 100, timing = 2, sync }) {
  const guide = analysis.guide
  if (!sync && !guide) return null
  const beat = 60 / bpm
  const source = guide ? guide.beat : pulse(notes, analysis.led)
  const stretch = beat / source
  // Guided capture is already aligned to the downbeat. Retain pickups, rests
  // and late entries instead of moving the first sound to time zero.
  let origin = guide ? analysis.origin : -notes[0].start
  const onsets = notes.map((n) => n.start + origin)
  const price = prices[timing]
  if (guide) {
    // Headphones and reaction time delay everybody by a constant amount.
    let best
    for (let shift = -0.14; shift <= 0.081; shift += 0.02) {
      const cost = place(onsets, source, price, shift).cost + (shift / 0.09) ** 2
      if (!best || cost < best.cost - 1e-9) best = { cost, shift }
    }
    origin += best.shift
  }
  const moved = notes.map((n) => n.start + origin)
  const grid = !guide && moved.at(-1) > long ? track(moved, source, price) : null
  const placed = grid?.map((g) => g.at) ?? place(moved, source, price).all
  // Where a time near onset `i` belongs in the straight tempo.
  const ideal = (t, i) =>
    grid ? (grid[i].at / 8 + (t + origin - grid[i].time) / grid[i].beat) * beat : (t + origin) * stretch
  // Whole bars. A last note that ends a little late does not open a new one.
  const sung = Math.max(placed.at(-1) / 8 + 0.25, ideal(notes.at(-1).end, notes.length - 1) / beat - 0.55)
  const beats = guide ? 8 : 4 * Math.max(1, Math.ceil(sung / 4 - 1e-6))
  const span = beats * beat
  // A guided take may start late in the last bar, but must stay inside.
  const slots = beats * 8
  for (let i = placed.length - 1, limit = slots; i >= 0; i--) {
    placed[i] = Math.max(0, Math.min(placed[i], limit - 1))
    limit = placed[i]
  }
  const starts = placed.map((at) => (at / 8) * beat)
  const times = notes.map((n, i) => {
    const next = notes[i + 1],
      limit = starts[i + 1] ?? span
    const naturalEnd = ideal(n.end, i)
    const gap = next ? (next.start - n.end) * stretch : limit - naturalEnd
    const start = starts[i]
    // Short breath noises and detector dropouts shouldn't become rests.
    const deliberate = (next || guide) && gap > beat * 0.42 && gap > (limit - start) * 0.34
    const end = deliberate
      ? Math.min(limit, Math.max(start + beat / 4, (Math.round((naturalEnd / beat) * 2) * beat) / 2))
      : limit
    if (!sync) {
      const rawStart = Math.max(0, Math.min(span - 0.01, naturalEnd - (n.end - n.start) * stretch))
      return { start: rawStart, end: Math.min(span, Math.max(rawStart + 0.01, naturalEnd)) }
    }
    return { start, end }
  })
  return { times, beat, beats, span, guide }
}
