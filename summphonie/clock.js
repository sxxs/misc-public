// One phase reference for melody, answer and accompaniment. Work with
// absolute onset times: rounding successive durations would accumulate drift.
export function align(notes, analysis, { bpm = 100, timing = 2, sync }) {
  const guide = analysis.guide
  if (!sync && !guide) return null
  const beat = 60 / bpm
  const duration = notes.at(-1).end
  // Infer a bar count once from the source rather than changing the note
  // pattern whenever the listener adjusts playback speed.
  const beats = guide ? 8 : duration < 1.46 ? 2 : duration < 3.45 ? 4 : 8
  const span = beats * beat
  let stretch = guide ? beat / guide.beat : span / duration
  if (!guide && notes.length >= 3) {
    // A held or clipped last note is a poor estimate of tempo. With evenly
    // spaced attacks, lock the pulse to their median and let the last ring.
    const intervals = notes
      .slice(1)
      .map((n, i) => n.start - notes[i].start)
      .sort((a, b) => a - b)
    const median = intervals[Math.floor(intervals.length / 2)]
    const even = intervals.every((n) => Math.abs(n - median) < median * 0.25)
    if (even && notes.length <= beats * 2 && duration - notes.at(-1).start < median * 1.65) {
      const step = beats >= notes.length ? beat : beat / 2
      if (step * notes.length >= span * 0.7) stretch = step / median
    }
  }
  // Guided capture is already aligned to the downbeat. Retain pickups, rests
  // and late entries instead of stretching the first sound to time zero.
  const origin = guide ? analysis.origin : 0
  let subdivision = [1, 2, 2, 4, 8][timing]
  while (notes.length > subdivision * beats) subdivision *= 2
  const slots = subdivision * beats
  const unit = beat / subdivision
  const ideal = (t) => (t + origin) * stretch
  const target = (t) => {
    const value = ideal(t) / unit
    // The second position favours the beat but admits a clear offbeat.
    if (timing === 1 && subdivision === 2) {
      const quarter = 2 * Math.round(value / 2)
      if (Math.abs(value - quarter) < 0.73) return quarter
    }
    return Math.round(value)
  }
  let previous = -1
  const starts = notes.map((n, i) => {
    const at = Math.max(previous + 1, Math.min(slots - (notes.length - i), target(n.start)))
    previous = at
    return at * unit
  })
  const times = notes.map((n, i) => {
    const next = notes[i + 1],
      limit = starts[i + 1] ?? span
    const naturalEnd = ideal(n.end)
    const gap = next ? (next.start - n.end) * stretch : limit - naturalEnd
    const start = starts[i]
    // Short breath noises and detector dropouts shouldn't become rests.
    const deliberate = (next || guide) && gap > beat * 0.42 && gap > (limit - start) * 0.34
    const end = deliberate ? Math.min(limit, Math.max(start + unit, target(n.end) * unit)) : limit
    if (!sync) {
      const rawStart = Math.max(0, Math.min(span - 0.01, ideal(n.start)))
      return { start: rawStart, end: Math.min(span, Math.max(rawStart + 0.01, naturalEnd)) }
    }
    return { start, end }
  })
  return { times, beat, beats, span, guide }
}
