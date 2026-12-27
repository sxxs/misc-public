import { align } from './clock.js?v=18'
import { pick, keyOptions, fitKey, snapAll, guideKey } from './harmony.js?v=18'
import { hop } from './contour.js?v=18'

// Both controls go from essential (0) to full detail (4). Always work from
// the unmodified analysis, so changing a slider is reversible.
export const defaults = {
  pitch: 1,
  timing: 2,
  style: 'pop',
  four: false,
  mode: 'auto',
  sync: true,
  autoTune: true,
  bpm: 100,
  beat: null,
  voices: [1, 1],
  // Thrown melodies: numbers for tones and rhythm of verse, chorus, bridge.
  rolls: [[0, 0], [0, 0], [0, 0]],
}
const clamp = (x, low, high) => Math.max(low, Math.min(x, high))
const length = (n) => n.end - n.start
const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)]

function reduceNotes(input, detail) {
  const notes = input.map((n) => ({ ...n, weight: length(n) }))
  if (detail === 4) return notes
  // Only short, connected satellites are candidates. A real pause or a
  // sustained semitone is valuable information even at the coarse setting.
  const limit = [0.34, 0.235, 0.17, 0.12][detail]
  const min = [0.18, 0.125, 0.095, 0.075][detail]
  while (notes.length > 1) {
    let best
    for (const [i, n] of notes.entries()) {
      for (const j of [i - 1, i + 1]) {
        const peer = notes[j]
        if (!peer || peer.weight < n.weight) continue
        const gap = j < i ? n.start - peer.end : peer.start - n.end
        const delta = Math.abs(n.pitch - peer.pitch)
        if (gap > [0.075, 0.052, 0.034, 0.022][detail]) continue
        const near = delta < [1.95, 1.56, 1.36, 1.18][detail]
        const small = n.weight <= (near ? limit : min)
        const weak = n.weight < peer.weight * 0.73 || n.level < peer.level * 0.66
        const same = delta < 0.55 && gap < 0.025
        if (!same && !(small && (weak || n.weight < min))) continue
        const cost = delta + gap * 15 + n.weight * 4 - peer.weight * 0.5
        if (!best || cost < best.cost) best = { cost, i, n, peer }
      }
    }
    if (!best) break
    const { i, n, peer } = best
    // Keep the pitch of the stable core instead of averaging in the bend.
    peer.start = Math.min(n.start, peer.start)
    peer.end = Math.max(n.end, peer.end)
    notes.splice(i, 1)
  }
  return notes
}

export function interpret(analysis, options = {}) {
  const { pitch = 4, timing = 4, autoTune, sync, mode } = options
  const heard = analysis.track.flat()
  if (options.by) {
    const move = (n) => ({ ...n, pitch: n.pitch + options.by })
    analysis = { ...analysis, notes: analysis.notes.map(move), track: analysis.track.map((run) => run.map(move)) }
  }
  if (pitch === 4 && timing === 4 && !autoTune && !sync && !analysis.guide) return analysis
  const reduced = reduceNotes(analysis.notes, pitch)
  const clock = align(reduced, analysis, options)
  const key = analysis.guide
    ? guideKey(analysis.guide)
    : (options.key ?? pick(keyOptions(mode), (k) => fitKey(reduced, k).cost))
  const offset = autoTune && !analysis.guide ? fitKey(reduced, key).offset : 0
  const tuned = autoTune ? snapAll(reduced, key, offset) : null
  const typical = clamp(median(reduced.map(length)), 0.13, 0.85)
  // Set the short/long boundary from both sides of the distribution.
  // This also handles two notes where the longer one is the upper median.
  const ordered = reduced.map(length).sort((a, b) => a - b)
  const trim = Math.floor(ordered.length * 0.18)
  const shortUnit = clamp((ordered[trim] + ordered.at(-1 - trim)) / 3, 0.08, 1.65)
  const unit = timing === 0 ? shortUnit : Math.max(0.07, typical * [0, 0.53, 0.36, 0.25, 0][timing])
  const mix = [1, 1, 0.75, 0.42, 0][timing]
  const quantize = (duration, rest = false) => {
    if (!mix) return duration
    if (rest) return duration
    const maxSteps = [2, 4, 8, 16][timing]
    const base = unit
    const target = base * clamp(Math.round(duration / base), 1, maxSteps)
    return duration + (target - duration) * mix
  }
  const notes = [],
    track = []
  const frames = analysis.track.flat()
  let cursor = 0
  for (const [i, n] of reduced.entries()) {
    if (i) cursor += quantize(Math.max(0, n.start - reduced[i - 1].end), true)
    const start = clock?.times[i].start ?? cursor
    let end = clock?.times[i].end ?? start + quantize(length(n))
    if (clock && !sync) {
      end = Math.min(clock.times[i + 1]?.start ?? clock.span, start + quantize(end - start))
    }
    const duration = end - start
    const target = tuned ? tuned[i] : n.pitch
    // `from` and `to` are the place in the recording.
    notes.push({ start, end, pitch: target, level: n.level, from: n.start, to: n.end })
    // Rebuild the continuous Echo track too. Merely cleaning up the MIDI
    // notes would leave all the audible scoops in the resynthesized voice.
    const raw = frames.filter((f) => f.time >= n.start - 0.0001 && f.time < n.end - 0.0001)
    const count = Math.max(1, Math.round(duration / hop))
    const detail = [0, 0.09, 0.28, 0.62, 1][pitch]
    const run = []
    for (let k = 0; k < count; k++) {
      const frame = raw[Math.floor((k * raw.length) / count)] ?? n
      const deviation = frame.pitch - n.pitch
      run.push({
        time: start + k * hop,
        level: n.level + (frame.level - n.level) * (0.5 + 0.5 * detail),
        pitch:
          target +
          (autoTune
            ? clamp(deviation, -0.12, 0.12) * detail
            : pitch === 4
              ? deviation
              : clamp(deviation, -1, 1) * detail),
      })
    }
    track.push(run)
    cursor = end
  }
  return {
    ...analysis,
    notes,
    track,
    // As it was recorded, whatever happens to the notes.
    sung: heard,
    clock,
    corrected: !!autoTune,
    key: autoTune || analysis.guide || options.key ? key : null,
    duration: clock?.span ?? cursor,
  }
}
