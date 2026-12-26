import { minor, tune } from './harmony.js?v=10'
import { chordOf, line } from './theme.js?v=10'

// New melodies by dice. The voice stays, the rest is written again: the
// pitches, the rhythm or both. The same number always gives the same melody.
export function random(seed) {
  let x = (seed * 2654435761) >>> 0 || 1
  const next = () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    x >>>= 0
    return x / 4294967296
  }
  for (let i = 0; i < 5; i++) next()
  return { next, of: (list) => list[Math.floor(next() * list.length)] }
}

// Two beats each: chords that leave home for a verse, that come home in a
// chorus, that go somewhere else in a bridge.
const loops = {
  major: [
    [[0, 0, 3, 4], [0, 5, 3, 4], [0, 4, 5, 3], [0, 3, 0, 4]],
    [[3, 4, 0, 5], [0, 4, 5, 3], [5, 3, 0, 4], [3, 0, 4, 0]],
    [[5, 5, 3, 4], [3, 3, 0, 4], [5, 2, 3, 4]],
  ],
  minor: [
    [[0, 5, 2, 6], [0, 0, 5, 6], [0, 3, 0, 4]],
    [[5, 6, 0, 0], [2, 6, 0, 5], [0, 5, 2, 6]],
    [[3, 3, 0, 0], [5, 5, 2, 6], [3, 0, 5, 6]],
  ],
}
// The line of a melody in semitones, from its beginning (0) to its end (1).
const shapes = [
  [(x) => 6 * x - 3, (x) => 3 * Math.sin(2 * Math.PI * x), (x) => 4 * Math.sin(Math.PI * x) - 2, (x) => 1.5 * Math.sin(5 * x)],
  [(x) => 5 - 7 * x, (x) => 6 * Math.sin(Math.PI * x) - 1, (x) => 4 * Math.cos(2 * Math.PI * x), (x) => 4 - 5 * Math.abs(2 * x - 1)],
  [(x) => 3 - 6 * x, (x) => 3 - 6 * Math.sin(Math.PI * x), (x) => 6 * x - 2],
]
// Lengths that fill one bar, and bars that end a phrase.
const bars = [
  [[1, 0.5, 0.5, 1, 1], [0.5, 0.5, 1, 0.5, 0.5, 1], [1, 1, 0.5, 0.5, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 0.5, 0.5, 1, 1], [1, 1, 1, 1]],
  [[2, 1, 1], [1.5, 0.5, 2], [1, 1, 2], [1.5, 1.5, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2]],
  [[2, 2], [3, 1], [4], [2, 1, 1], [1, 1, 2]],
]
const ends = [
  [[1, 1, 2], [0.5, 0.5, 1, 2], [1, 3], [2, 2]],
  [[2, 2], [1, 3], [1, 1, 2], [4]],
  [[4], [2, 2]],
]
function rhythm(role, beats, dice, busy) {
  // About as busy as before, so that it stays singable.
  const near = (list) => {
    const some = [dice.of(list), dice.of(list), dice.of(list)]
    return busy ? some.reduce((a, b) => (Math.abs(b.length - busy) < Math.abs(a.length - busy) ? b : a)) : some[0]
  }
  const count = Math.max(1, Math.round(beats / 4))
  const a = near(bars[role]),
    b = near(bars[role])
  return Array.from({ length: count }, (_, i) => (count > 1 && i % 4 === (count > 3 ? 3 : count - 1) ? near(ends[role]) : i % 2 && count > 3 ? b : a)).flatMap((bar, i) => {
    let at = i * 4
    return bar.map((len) => ({ at: (at += len) - len, end: at }))
  })
}

// Pitches for a rhythm. A second half with the same rhythm repeats the first.
function pitches(slots, { role, beats, key, tuning = 0, middle, dice, chords, end }) {
  const loop = chords ?? dice.of(loops[key.scale === minor ? 'minor' : 'major'][role])
  const chordAt = (at) => chordOf(key, loop[Math.floor(at / 2 + 1e-6) % loop.length], tuning)
  const shape = dice.of(shapes[role]),
    size = 0.9 + 0.7 * dice.next()
  const half = beats / 2
  const same = (n) => slots.findIndex((m) => Math.abs(m.at + half - n.at) < 0.13)
  const repeats = beats >= 8 && dice.next() < (role === 1 ? 0.9 : 0.6)
  const wish = slots.map((n) => middle + size * shape(repeats ? (n.at % half) / half : n.at / beats) + 5 * (dice.next() - 0.5))
  slots.forEach((n, i) => {
    const twin = repeats && n.at >= half && i < slots.length - 1 ? same(n) : -1
    if (twin >= 0) wish[i] = wish[twin]
  })
  return line(
    slots.map((n, i) => ({ at: n.at, len: Math.max(0.1, n.end - n.at), like: wish[i], pull: 0.7, level: n.level })),
    { key, chordAt, low: middle - 7, high: middle + 8, end },
  ).map((n) => n.pitch)
}

const mean = (notes) => notes.reduce((s, n) => s + n.pitch, 0) / notes.length
const steps = (list) => list.slice(1).map((p, i) => p - list[i])
export const dull = (list) => new Set(list).size < Math.min(3, list.length)
// How boring or awkward is a line? Tones that stand still, too few of them,
// and leaps that nobody hits.
export function bland(list) {
  const moves = steps(list).map(Math.abs)
  const share = (test) => moves.filter(test).length / Math.max(1, moves.length)
  return (
    1.6 * share((x) => x === 0) +
    0.5 * Math.max(0, Math.min(4, list.length - 1) - new Set(list).size) +
    0.8 * share((x) => x > 7) +
    (dull(list) ? 2 : 0)
  )
}
// The best of several ideas.
function best(count, idea) {
  let found
  for (let i = 0; i < count; i++) {
    const list = idea()
    const cost = bland(list)
    if (!found || cost < found.cost) found = { cost, list }
  }
  return found.list
}

// `take` is an interpreted recording, `roll` the numbers for tones and rhythm.
// `above` is the middle of the verse, a chorus should lie over it.
export function reroll(take, [tones, beatSeed] = [0, 0], role = 0, above = null) {
  if (!tones && !beatSeed) return take
  const { clock, key } = take
  // Without a grid the pulse is only a scale for the chords.
  const beat = clock?.beat ?? 0.6
  const beats = clock?.beats ?? Math.max(4, Math.ceil(take.notes.at(-1).end / beat / 4) * 4)
  const tuning = take.corrected || take.guide ? 0 : tune(take.notes)
  let notes = take.notes.map((n, i) => ({ ...n, run: i })),
    track = take.track
  if (beatSeed && clock) {
    const slots = rhythm(role, beats, random(beatSeed), notes.length / (beats / 4))
    notes = slots.map((s, i) => {
      // The notes stay in order. Each is sung with a piece that is long enough.
      const place = (i * take.notes.length) / slots.length
      const long = (s.end - s.at) * beat
      const cost = (k) => Math.abs(k - place) + 5 * Math.max(0, long / 2.5 - (take.notes[k].to - take.notes[k].from))
      const run = [...take.notes.keys()].reduce((a, b) => (cost(b) < cost(a) ? b : a))
      const pitch = take.notes[Math.min(take.notes.length - 1, Math.floor(place))].pitch
      return { ...take.notes[run], pitch, start: s.at * beat, end: s.end * beat, run }
    })
  }
  if (tones && key) {
    const slots = notes.map((n) => ({ at: n.start / beat, end: n.end / beat, level: n.level }))
    const old = steps(notes.map((n) => Math.round(n.pitch)))
    const own = mean(notes) - tuning
    const four = clock?.guide ? (key.scale === minor ? [0, 5, 2, 6] : [0, 4, 5, 3]) : undefined
    const dice = random(tones)
    let found
    for (let i = 0; i < 6; i++) {
      const middle = role === 1 && above !== null ? Math.max(own, Math.min(own + 5, above - tuning + 3.5)) : own + 2 * (dice.next() - 0.5)
      const list = pitches(slots, { role, beats, key, tuning, middle, dice, chords: four })
      // Different from what was sung, and not only one or two tones.
      const same = steps(list).filter((x, k) => Math.abs(x - old[k]) < 0.5).length / Math.max(1, old.length)
      const cost = same + bland(list)
      if (!found || cost < found.cost) found = { cost, list }
    }
    notes = notes.map((n, i) => ({ ...n, pitch: found.list[i] + tuning }))
  }
  // Echo follows the voice: move its line along, stretched to the new length.
  const lines = notes.map((n) => {
    const run = track[n.run] ?? [],
      source = take.notes[n.run]
    if (!run.length || track.length !== take.notes.length) return run
    const from = run[0].time,
      stretch = (n.end - n.start) / Math.max(0.02, source.end - source.start)
    const count = Math.max(1, Math.round(run.length * stretch))
    return Array.from({ length: count }, (_, k) => {
      const f = run[Math.min(run.length - 1, Math.floor(k / stretch))]
      return { ...f, time: n.start + ((run[1]?.time ?? from + 0.01) - from) * k, pitch: f.pitch + n.pitch - source.pitch }
    })
  })
  return {
    ...take,
    notes: notes.map(({ run, ...n }) => n),
    track: lines,
    sungNotes: take.sungNotes ?? take.notes,
    rolled: true,
  }
}

// A part nobody hummed, eight bars of half a phrase: four bars over chords.
// `verse` gives the rhythm when only the tones are thrown. Without dice the
// chorus is always the same one.
export function invention(role, [tones, beatSeed], { key, tuning, middle, verse, plain }) {
  const dice = random(tones || beatSeed + 1 || 1)
  const loop = plain ? [3, 4, 0, 0] : dice.of(loops[key.scale === minor ? 'minor' : 'major'][role])
  const chords = [...loop, ...loop.slice(0, 2), ...(role === 1 ? [4, 0] : loop.slice(2))]
  let slots = beatSeed ? rhythm(role, 8, random(beatSeed)) : verse.filter((n) => n.at < 8).map((n) => ({ at: n.at, end: Math.min(n.end, 8) }))
  if (role === 2 && !beatSeed) slots = rhythm(2, 8, dice)
  if (slots.length < 3) slots = rhythm(role, 8, dice)
  const all = [...slots, ...slots.map((n) => ({ at: n.at + 8, end: n.end + 8 }))]
  const list = best(6, () => pitches(all, { role, beats: 16, key, tuning, middle, dice, chords, end: role === 1 ? key.root : undefined }))
  return { notes: all.map((n, i) => ({ ...n, pitch: list[i], level: 0.85 })), chords: chords.map((d) => chordOf(key, d, tuning)) }
}

// Two bars to sing after: a melody that does what the advice says.
export function example(role, seed, key) {
  const dice = random(seed)
  const slots = rhythm(role, 8, dice)
  const middle = [63, 67, 65][role]
  const list = best(6, () => pitches(slots, { role, beats: 8, key, middle, dice, chords: key.scale === minor ? [0, 5, 2, 6] : [0, 4, 5, 3] }))
  return slots.map((n, i) => ({ ...n, pitch: list[i], level: 0.9 }))
}

// What helps before singing.
export const recipes = [
  'Die Strophe erzählt. Sing eher tief und in kleinen Schritten, wie beim Sprechen.',
  'Der Refrain ist der Teil, den alle mitsingen. Fang höher an als in der Strophe und sing eine kurze Idee zweimal.',
  'Die Bridge ist die Überraschung. Mach etwas anderes als vorher, zum Beispiel wenige lange Töne.',
]
// One remark on what was sung, the most useful one. Works on what is played.
export function advice(parts, role) {
  const part = parts.find((p) => (p.role ?? 0) === role)
  if (!part) return null
  const { notes } = part
  const pace = (p) => p.notes.length / Math.max(1, p.notes.at(-1).end)
  const verse = role && parts.find((p) => (p.role ?? 0) === 0)
  if (notes.length < 4) return 'Das waren nur wenige Töne. Mit fünf bis acht hat die Band mehr zum Spielen.'
  if (dull(notes.map((n) => Math.round(n.pitch)))) return 'Deine Melodie bleibt fast auf einem Ton. Geh auch mal hoch oder runter.'
  if (role === 1 && verse) {
    const higher = mean(notes) - mean(verse.notes)
    if (higher < 1) return 'Dein Refrain liegt nicht höher als die Strophe. Sing ihn höher, dann hebt er sich ab.'
    if (pace(part) > 1.35 * pace(verse)) return 'Dein Refrain hat viele kurze Töne. Mit längeren lässt er sich leichter mitsingen.'
    return 'Dein Refrain liegt höher als die Strophe. So hört man, dass jetzt etwas Neues kommt.'
  }
  if (role === 2 && verse && pace(part) > 0.8 * pace(verse)) return 'Deine Bridge ist so schnell wie die Strophe. Längere Töne machen sie zur Überraschung.'
  return null
}
