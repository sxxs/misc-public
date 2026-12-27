import { pick, around, minor, keyOptions, fitKey, guideKey } from './harmony.js?v=18'
import { interpret } from './interpret.js?v=18'
import { triad } from './band.js?v=18'
import { push, riff } from './genres.js?v=18'

// Compose a small piece on the beat grid. All times here are beats.
//
//   1. Theme: the hummed motif, continued and closed by a cadence (4 bars)
//   2. Second theme over the same chords, played by another instrument
//   3. Both at once with the full band, and a closing chord
//
// The second theme is written against the first one from the start, that is
// why they fit together in the end. With several takes, each of them gets its
// theme, and the first one returns for the finale.

export const BLOCK = 16
const pc = (x) => ((x % 12) + 12) % 12
const strong = (at) => at % 2 === 0

export function chordOf(key, degree, offset) {
  const c = triad(key, degree, offset)
  // In minor the fifth degree gets its leading note, otherwise a cadence has
  // no pull.
  if (degree === 4 && key.scale === minor) {
    c.tones = [c.tones[0], c.tones[0] + 4, c.tones[2]]
    c.label = c.label.replace('m', '')
  }
  c.set = new Set(c.tones.map((t) => pc(Math.round(t - offset))))
  return c
}

// How badly do these notes sit on a chord between two beats?
function rub(notes, from, to, chord) {
  let cost = 0
  for (const n of notes) {
    const time = Math.min(n.end, to) - Math.max(n.at, from)
    if (time <= 0) continue
    const tone = pc(n.pitch)
    if (chord.set.has(tone)) continue
    // A semitone above a chord tone bites, other neighbours only colour.
    const bites = chord.set.has(pc(tone - 1)) || chord.set.has(pc(tone + 1))
    cost += Math.min(time, 1.5) * (bites ? 1.7 : 0.9) * (n.at >= from && strong(n.at) ? 1.4 : 0.8)
  }
  return cost
}

const motion = [0.42, 0.12, 0.4, 0, 0.12, 0.1, 0.3] // by steps of the root
function move(a, b, middle) {
  if (a === b) return middle ? 0 : motion[0]
  const backwards = a === 4 && (b === 3 || b === 1) ? 0.6 : 0
  return motion[(b - a + 7) % 7] + backwards + (middle ? 0.42 : 0)
}

// One path of chords, two beats each, instead of the best chord for every
// spot by itself. `set` fixes single places, for example a cadence.
function palette(key, offset, plain) {
  const small = key.scale === minor
  const extra = small ? [0, 9, 0.5, 0.05, 0.1, 0.05, 0.15] : [0, 0.15, 0.45, 0, 0, 0.05, 9]
  // Children's songs get along with three chords.
  if (plain) extra.forEach((x, d) => (extra[d] = [0, 3, 4].includes(d) ? 0 : 9))
  const all = extra.map((_, d) => d).filter((d) => extra[d] < 9)
  const chords = Object.fromEntries(all.map((d) => [d, chordOf(key, d, offset)]))
  return { chords, extra, all }
}
export function harmonise(notes, slots, key, offset, set = {}, plain = false) {
  const { chords, extra, all } = palette(key, offset, plain)
  return path(notes, slots, chords, extra, all, set).list
}
function path(notes, slots, chords, extra, all, set) {
  let paths = [{ cost: 0, list: [] }]
  for (let i = 0; i < slots; i++) {
    const options = set[i] === undefined ? all : [set[i]]
    paths = options.map((d) => {
      const own = rub(notes, i * 2, i * 2 + 2, chords[d]) + extra[d] + (i === 0 && d !== 0 ? 0.7 : 0)
      const cost = (p) =>
        p.cost +
        (p.list.length ? move(p.list.at(-1), d, i % 2 === 1) : 0) +
        // More than a bar on one chord stands still.
        (i > 1 && p.list.at(-1) === d && p.list.at(-2) === d ? 0.8 : 0)
      const best = pick(paths, cost)
      return { cost: cost(best) + own, list: [...best.list, d] }
    })
  }
  return pick(paths, (p) => p.cost)
}

// One key for all takes. A few notes fit several scales equally well; the key
// in which they also get a sensible chord progression is the better guess.
const chordWeight = 0.3
export function commonKey(takes, options) {
  const guided = takes.find((t) => t.guide)
  if (guided) return guideKey(guided.guide)
  const lines = takes.map((t) => {
    const a = interpret(t, { ...options, sync: true, autoTune: false, key: null })
    return { notes: a.notes, beat: a.clock.beat, slots: a.clock.beats / 2 }
  })
  return pick(keyOptions(options.mode), (key) => {
    const { chords, extra, all } = palette(key, 0)
    return lines.reduce((sum, { notes, beat, slots }) => {
      const fit = fitKey(notes, key)
      const beats = notes.map((n) => ({
        at: n.start / beat,
        end: n.end / beat,
        pitch: Math.round(n.pitch - fit.offset),
      }))
      return sum + fit.cost + (chordWeight * path(beats, slots, chords, extra, all, {}).cost) / slots
    }, 0)
  })
}

// Without a band in the ear people begin somewhere else. How many semitones to
// move a later take so that it lies in the key of the piece?
export function transposition(take, key, options) {
  const { notes } = interpret(take, { ...options, sync: true, autoTune: false, key: null })
  const cost = (by) => fitKey(notes.map((n) => ({ ...n, pitch: n.pitch + by })), key).cost + 0.09 * Math.abs(by)
  return pick([0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6], cost)
}

// Find pitches for a given rhythm. `want` is the interval the line would like
// to take, `like` a pitch it would like to repeat, `against` other voices.
export function line(slots, { key, chordAt, low, high, from, against = [], end }) {
  const scale = []
  for (let p = Math.ceil(low); p <= high; p++)
    if (key.scale.some((s) => pc(key.root + s - p) === 0)) scale.push(p)
  const middle = (low + high) / 2
  let paths = [{ cost: 0, pitch: from, last: 0, list: [] }]
  slots.forEach((slot, i) => {
    const chord = chordAt(slot.at)
    const heavy = strong(slot.at) || slot.len >= 1
    const final = i === slots.length - 1
    // The leading note is outside the natural minor scale.
    const extra = [...chord.set].some((t) => !scale.some((p) => pc(p) === t))
      ? scale.map((p) => p + 1).filter((p) => p <= high && chord.set.has(pc(p)) && !scale.includes(p))
      : []
    let options = [...scale, ...extra]
    if (final && end !== undefined) options = options.filter((p) => pc(p - end) === 0)
    const next = options.map((pitch) => {
      let own = Math.abs(pitch - middle) * 0.035
      if (!chord.set.has(pc(pitch))) {
        const bites = [...chord.set].some((t) => pc(pitch - t) === 1)
        own += heavy ? (bites ? 3.4 : 1.9) : 0.25
      }
      if (slot.like !== undefined) own += Math.min(1.6, Math.abs(pitch - slot.like) * (slot.pull ?? 0.4))
      for (const n of against) {
        const time = Math.min(n.end, slot.at + slot.len) - Math.max(n.at, slot.at)
        if (time <= 0.1) continue
        const gap = Math.abs(n.pitch - pitch),
          kind = gap % 12
        own += Math.min(1, time) * (kind === 1 || kind === 11 ? 2.6 : kind === 2 || kind === 10 || kind === 6 ? 0.9 : 0)
        if (gap === 0) own += 0.7
      }
      const cost = (p) => {
        if (p.pitch === undefined) return p.cost
        const jump = pitch - p.pitch,
          size = Math.abs(jump)
        return (
          p.cost +
          (size === 0 ? 0.55 : size <= 2 ? 0 : size <= 5 ? 0.35 : size <= 9 ? 0.9 : 3) +
          // After a leap the ear expects a step back.
          (Math.abs(p.last) > 4 && jump * p.last > 0 ? 0.8 : 0) +
          (slot.want === undefined ? 0 : Math.min(2, Math.abs(jump - slot.want) * 0.22))
        )
      }
      const best = pick(paths, cost)
      return {
        cost: cost(best) + own,
        pitch,
        last: best.pitch === undefined ? 0 : pitch - best.pitch,
        list: [...best.list, pitch],
      }
    })
    if (next.length) paths = next
  })
  const found = pick(paths, (p) => p.cost).list
  return slots.map((s, i) => ({ at: s.at, end: s.at + s.len, pitch: found[i], level: s.level ?? 0.85 }))
}

export const shiftTime = (notes, by) => notes.map((n) => ({ ...n, at: n.at + by, end: n.end + by }))
const jumps = (notes) => notes.map((n, i) => (i ? n.pitch - notes[i - 1].pitch : undefined))

// Slots with the rhythm of `notes`. The last one before a gap keeps ringing.
export function rhythm(notes, from, to, by) {
  const want = jumps(notes)
  return notes
    .map((n, i) => ({ at: n.at, len: Math.min(n.end, to) - n.at, want: want[i], level: n.level }))
    .filter((s) => s.at >= from && s.at < to)
    .map((s) => ({ ...s, at: s.at + by }))
}

// The hummed motif becomes a theme of four bars.
export function makeTheme(motif, length, key, offset, loop, echo, style) {
  const plain = style === 'children'
  const mean = motif.reduce((s, n) => s + n.pitch, 0) / motif.length
  const low = Math.min(mean - 7, ...motif.map((n) => n.pitch - 2)),
    high = Math.max(mean + 7, ...motif.map((n) => n.pitch + 2))
  // Jazz goes to the fifth degree from the second one, not from the fourth.
  const jazz = style === 'swing' && !loop && key.scale !== minor
  const chordList = (degrees) =>
    degrees.map((d, i) => chordOf(key, jazz && d === 3 && degrees[i + 1] === 4 ? 1 : d, offset))
  let degrees = loop
  const at = (chords) => (beat) => chords[Math.min(chords.length - 1, Math.floor(beat / 2))]
  const common = { key, low, high, end: key.root }

  if (length > 8) {
    // A long take is a theme already.
    const open = motif.at(-1).end <= 12.01
    degrees ??= harmonise(motif, 8, key, offset, open ? { 6: 4, 7: 0 } : { 7: 0 }, plain)
    const chords = chordList(degrees)
    // Three bars get a fourth one that closes.
    const close = open
      ? line(
          [
            { at: 12, len: 1 },
            { at: 13, len: 1 },
            { at: 14, len: 2 },
          ],
          { ...common, from: motif.at(-1).pitch, chordAt: at(chords) },
        )
      : []
    return { notes: [...motif, ...close], chords, answer: open ? 12 : null }
  }
  if (length === 8) {
    // Two bars question, two bars answer: same beginning, new ending.
    if (!degrees) {
      const first = harmonise(motif, 4, key, offset, {}, plain)
      degrees = [...first, first[0], first[1], first[1] === 4 ? 3 : 4, 0]
      // The answer may lean on another chord before it closes.
      if (degrees[4] === 0 && degrees[5] === 0) degrees[5] = 3
    }
    const chords = chordList(degrees)
    let hook = motif.filter((n) => n.at < 4).map((n) => ({ ...n, end: Math.min(n.end, 4) }))
    if (!hook.length) hook = shiftTime(motif, -4).map((n) => ({ ...n, end: Math.min(n.end, 4) }))
    let opening = hook.map((n) => ({ ...n, at: n.at + 8, end: n.end + 8 }))
    if (echo) {
      // The echo starts a third or a fourth away, whichever fits the chords.
      const slots = rhythm(hook, 0, 4, 8)
      const options = [2, 3, -2, -3, 4].map((steps) => steps * 1.72)
      const tries = options.map((by) =>
        line(slots.map((s, i) => ({ ...s, like: hook[i].pitch + by })), { key, low: low - 3, high: high + 3, chordAt: at(chords) }),
      )
      const clash = (notes) =>
        rub(notes, 8, 10, chords[4]) +
        rub(notes, 10, 12, chords[5]) +
        notes.reduce((s, n, i) => s + (i && Math.sign(n.pitch - notes[i - 1].pitch) !== Math.sign(slots[i].want) ? 0.7 : 0), 0)
      opening = pick(tries, clash).map((n, i) => ({ ...n, run: hook[i].run }))
    }
    const body = rhythm(motif, 4, 6, 8)
    const run = body.length ? body : rhythm(hook, 0, 2, 12)
    const tail = [...run.map((s) => ({ ...s, len: Math.min(s.len, 14 - s.at) })), { at: 14, len: 2, level: 0.9 }]
    const close = line(tail, { ...common, from: opening.at(-1).pitch, chordAt: at(chords) })
    return { notes: [...motif, ...opening, ...close], chords, answer: 8 }
  }
  // One bar: say it, say it again on the next chord, chase its beginning,
  // close. Most folk songs and themes of the classical period do this.
  if (!degrees) {
    const first = harmonise(motif, 2, key, offset, {}, plain)
    const rest = harmonise([], 6, key, offset, { 0: first[0] === 0 ? 4 : 0, 4: 4, 5: 0 }, plain)
    degrees = [...first, rest[0], rest[0], plain ? 0 : 5, 3, 4, 0]
  }
  const chords = chordList(degrees)
  const chordAt = at(chords)
  const slots = rhythm(motif, 0, 4, 4)
  const variants = [1, -1, 2, -2, -3].map((steps) =>
    line(slots.map((s, i) => ({ ...s, like: motif[i].pitch + steps * 1.72 })), { key, low, high, chordAt }),
  )
  const second = pick(variants, (v) => rub(v, 4, 8, { set: chords[2].set }) + Math.abs(v[0].pitch - motif[0].pitch) * 0.05)
  let head = rhythm(motif, 0, 2, 0)
  if (head.length < 2) head = rhythm(motif, 0, 4, 0).map((s) => ({ ...s, at: s.at / 2, len: s.len / 2 }))
  head = head.map((s) => ({ ...s, len: Math.min(s.len, 2 - s.at) }))
  const chase = line(
    [8, 10, 12].flatMap((by) => head.map((s, i) => ({ ...s, at: s.at + by, want: i ? s.want : undefined }))).concat({
      at: 14,
      len: 2,
      level: 0.9,
    }),
    { ...common, from: second.at(-1).pitch, chordAt },
  )
  return { notes: [...motif, ...second, ...chase], chords, answer: 4 }
}

// Second theme for the dialogue. It moves where the first one rests and holds
// where that one is busy, and keeps the pattern of its first two bars.
export function counter(theme, key, low, high, style) {
  const chordAt = (beat) => theme.chords[Math.min(7, Math.floor(beat / 2))]
  if (style === 'swing') {
    // A riff: one bar that comes three times, bent to the chords, then a close.
    const bar = riff(theme.notes)
    const setting = { key, chordAt, low, high, against: theme.notes }
    const slots = (start) => bar.map(([at, len, up], i) => ({ at: start + at, len, level: i ? 0.85 : 0.95, like: low + 4 + up, pull: 0.5 }))
    const first = line(slots(0), setting)
    const again = [4, 8].flatMap((start) =>
      slots(start).map((s, i) => ({ ...s, like: first[i].pitch })),
    )
    const close = [{ at: 12, len: 1 }, { at: 13.5, len: 2.5, level: 0.95 }]
    return [...first, ...line([...again, ...close], { ...setting, from: first.at(-1).pitch })]
  }
  const busy = (from) => theme.notes.filter((n) => n.at >= from && n.at < from + 2).length
  const pattern = []
  for (let half = 0; half < 4; half++) {
    const notes = Math.max(busy(half * 2), half < 3 ? busy(half * 2 + 8) : 0)
    pattern.push(
      notes >= 3
        ? [[0, 2]]
        : notes === 2
          ? half % 2
            ? [[0, 1], [1, 1]]
            : [[0, 1.5], [1.5, 0.5]]
          : half % 2
            ? [[0, 0.5], [0.5, 0.5], [1, 1]]
            : [[0, 1], [1, 0.5], [1.5, 0.5]],
    )
  }
  const slots = [0, 1, 2, 3].flatMap((half) =>
    pattern[half].map(([at, len]) => ({
      at: half * 2 + at,
      len,
      level: at ? 0.75 : 0.9,
      // One arch over two bars gives the line a direction.
      like: low + 3 + (high - low - 5) * Math.sin((Math.PI * (half * 2 + at + 1)) / 9),
      pull: 0.16,
    })),
  )
  const setting = { key, chordAt, low, high, against: theme.notes }
  const first = line(slots, setting)
  // Keep the shape when the pattern returns, adapted to the new chords.
  const again = slots
    .filter((s) => s.at < 6)
    .map((s, i) => ({ ...s, at: s.at + 8, like: first[i].pitch, pull: 0.4 }))
    .concat({ at: 14, len: 2, level: 0.9 })
  return [...first, ...line(again, { ...setting, from: first.at(-1).pitch })]
}

// Second voice for the echo: the theme itself, two beats later, bent to the
// chords of the moment.
function canon(theme, key, low, high) {
  const middle = (low + high) / 2
  const mean = theme.notes.reduce((s, n) => s + n.pitch, 0) / theme.notes.length
  const octave = 12 * Math.round((middle - mean) / 12)
  const want = jumps(theme.notes)
  const slots = theme.notes
    .map((n, i) => ({ at: n.at + 2, len: Math.min(n.end + 2, 14) - n.at - 2, want: want[i], like: n.pitch + octave, level: n.level * 0.85 }))
    .filter((s) => s.at < 14 && s.len > 0.1)
  return line([...slots, { at: 14, len: 2, level: 0.85 }], {
    key,
    low: low - 4,
    high: high + 4,
    against: theme.notes,
    chordAt: (beat) => theme.chords[Math.min(7, Math.floor(beat / 2))],
  })
}

export const merge = (chords, start) => {
  const out = []
  chords.forEach((c, i) => {
    const last = out.at(-1)
    if (last && last.degree === c.degree && i % 4) last.beats += 2
    else out.push({ ...c, at: start + i * 2, beats: 2 })
  })
  return out
}

// `parts` are interpreted takes with a clock. `lead` and `second` give the
// middle of the range of the two instruments.
export function compose(parts, variant, options, { lead = 69, second = 57 } = {}) {
  const beat = parts[0].clock.beat
  const themes = parts.map((part, index) => {
    const { key, clock, notes, tuning = 0 } = part
    const small = key.scale === minor
    const mean = notes.reduce((s, n) => s + n.pitch, 0) / notes.length
    const octave = 12 * Math.round((lead - mean) / 12)
    const motif = notes.map((n, i) => ({
      at: n.start / beat,
      end: n.end / beat,
      pitch: Math.round(n.pitch - tuning) + octave,
      level: n.level,
      run: i,
    }))
    const four = small ? [0, 5, 2, 6] : [0, 4, 5, 3]
    const loop = clock.guide ? [...four, ...four] : options.four ? four.flatMap((d) => [d, d]) : null
    const length = clock.beats <= 4 ? 4 : clock.beats <= 8 ? 8 : 16
    const theme = makeTheme(motif, length, key, tuning, loop, variant === 2, options.style)
    const register = around(second, theme.notes.reduce((s, n) => s + n.pitch, 0) / theme.notes.length - 9)
    const low = Math.max(second - 9, Math.min(second, register) - 7),
      high = Math.min(second + 11, low + 16)
    const voice = (variant === 2 ? canon : counter)(theme, key, low, high, options.style)
    // Written against the straight melody, played with the accents in front.
    if (options.style === 'swing') theme.notes = push(theme.notes, theme.answer ?? 12)
    return { ...theme, index, key, tuning, octave, part, voice }
  })

  const sections = []
  let start = 0
  const add = (section) => {
    sections.push({ start, length: BLOCK, ...section })
    start += section.length ?? BLOCK
  }
  // While the melody holds a long note, the second instrument answers with
  // the piece of its own theme that belongs there.
  const fills = (t) =>
    t.voice.filter((v) => {
      const over = t.notes.findLast((n) => n.at <= v.at)
      return v.at < 14 && (!over || (v.at - over.at >= 1.5 && over.end - over.at >= 2.5) || v.at >= over.end)
    })
  themes.forEach((t, i) =>
    add({ kind: 'theme', theme: t, lead: t.notes, fill: fills(t), level: Math.min(1, i) || 0.5 }),
  )
  const home = themes[0]
  if (themes.length === 1) {
    // The second instrument alone, in the last bar the first one picks up.
    const pickup = home.notes.filter((n) => n.at < 2)
    const degrees = home.chords.map((c) => c.degree)
    const chords = home.chords.slice()
    let voice = home.voice
    if (!home.part.clock.guide && !options.four && degrees[7] === 0) {
      const jazz = options.style === 'swing' && home.key.scale !== minor
      chords[6] = chordOf(home.key, jazz ? 1 : 3, home.tuning)
      chords[7] = chordOf(home.key, 4, home.tuning)
      const kept = voice.filter((n) => n.at < 12)
      voice = kept.concat(
        line(
          options.style === 'swing'
            ? [
                { at: 12, len: 0.5 },
                { at: 12.5, len: 1.5 },
              ]
            : [
                { at: 12, len: 1 },
                { at: 13, len: 1 },
                { at: 14, len: 2 },
              ],
          {
            key: home.key,
            chordAt: (b) => chords[Math.floor(b / 2)],
            low: second - 9,
            high: second + 11,
            from: kept.at(-1)?.pitch,
          },
        ),
      )
    }
    const answer = pickup.length > 1
      ? line(
          pickup.map((n, i) => ({ at: 14 + n.at, len: Math.min(n.end, 2) - n.at, want: i ? n.pitch - pickup[i - 1].pitch : undefined, level: 0.7 })),
          { key: home.key, chordAt: () => chords[7], low: lead - 9, high: lead + 9, against: voice },
        )
      : []
    add({ kind: 'second', theme: { ...home, chords }, lead: answer, voice, level: 0 })
  }
  const top = options.style === 'swing' ? push(home.notes, 1) : home.notes
  add({ kind: 'finale', theme: home, lead: top, voice: home.voice, level: 2 })
  const tonic = chordOf(home.key, 0, home.tuning)
  const last = home.notes.at(-1).pitch
  const close = { at: 0, end: 3.4, level: 0.9 }
  add({
    kind: 'end',
    length: 4,
    theme: { ...home, chords: [tonic, tonic] },
    lead: [{ ...close, pitch: around(home.key.root, last) }],
    voice: [{ ...close, pitch: around(home.key.root + tonic.tones[1] - tonic.tones[0], home.voice.at(-1).pitch) }],
    level: 2,
  })
  for (const s of sections) s.chords = merge(s.theme.chords, s.start)
  return { sections, beat, beats: start }
}

// Remix: the hummed phrase goes round and round, and every time the band
// around it grows. One round per take, at least three.
export function remix(parts, options, { lead = 69, second = 57 } = {}) {
  const beat = parts[0].clock.beat
  const themes = parts.map((part, index) => {
    const { key, clock, notes, tuning = 0 } = part
    const small = key.scale === minor
    const length = clock.beats <= 4 ? 4 : clock.beats <= 8 ? 8 : 16
    const phrase = notes.map((n, i) => ({
      at: n.start / beat,
      end: n.end / beat,
      pitch: Math.round(n.pitch - tuning),
      sung: n.pitch,
      level: n.level,
      run: i,
    }))
    const loop = Array.from({ length: BLOCK / length }, (_, k) => shiftTime(phrase, k * length)).flat()
    const four = small ? [0, 5, 2, 6] : [0, 4, 5, 3]
    const plain = options.style === 'children'
    let degrees = clock.guide ? [...four, ...four] : options.four ? four.flatMap((d) => [d, d]) : null
    if (!degrees) {
      // The phrase stays the same, so the chords have to move: the second
      // half starts somewhere else and leads back to the beginning.
      const first = harmonise(loop, 8, key, tuning, {}, plain)
      const other = plain ? 3 : pick([5, 3, small ? 2 : 1].filter((d) => d !== first[0]), (d) => rub(loop, 8, 10, chordOf(key, d, tuning)))
      degrees = harmonise(loop, 8, key, tuning, { 0: first[0], 1: first[1], 4: other === first[0] ? 0 : other }, plain)
    }
    const chords = degrees.map((d) => chordOf(key, d, tuning))
    const mean = loop.reduce((s, n) => s + n.pitch, 0) / loop.length
    const octave = 12 * Math.round((lead - mean) / 12)
    const top = loop.map((n) => ({ ...n, pitch: n.pitch + octave }))
    const register = around(second, lead - 9)
    const low = Math.max(second - 9, Math.min(second, register) - 7)
    const theme = { notes: top, chords, answer: null, index, key, tuning, part }
    return { ...theme, loop, voice: counter(theme, key, low, Math.min(second + 11, low + 16), options.style) }
  })
  const rounds = themes.length === 1 ? [0, 0, 0] : [...themes.keys(), 0]
  const sections = rounds.map((index, i) => {
    const t = themes[index],
      last = i === rounds.length - 1
    return {
      kind: last ? 'finale' : 'step',
      step: i + 1,
      start: i * BLOCK,
      length: BLOCK,
      theme: t,
      sing: t.loop,
      lead: last ? t.notes : [],
      voice: last ? t.voice : undefined,
      // From the second round on another instrument answers in the pauses.
      fill: i && !last ? t.voice.filter((v) => v.at >= 8 || !t.loop.some((n) => Math.abs(n.at - v.at) < 0.4)) : [],
      level: last ? 2 : Math.min(1, i),
    }
  })
  const home = themes[0]
  const tonic = chordOf(home.key, 0, home.tuning)
  const start = rounds.length * BLOCK
  const last = home.loop.at(-1)
  const close = { at: 0, end: 3.4, level: 0.9 }
  sections.push({
    kind: 'end',
    start,
    length: 4,
    theme: { ...home, chords: [tonic, tonic] },
    sing: [{ ...last, ...close, sung: around(home.key.root, last.pitch) + home.tuning, pitch: around(home.key.root, last.pitch) }],
    lead: [{ ...close, pitch: around(home.key.root, home.notes.at(-1).pitch) }],
    voice: [{ ...close, pitch: around(home.key.root + tonic.tones[1] - tonic.tones[0], home.voice.at(-1).pitch) }],
    level: 2,
  })
  for (const s of sections) s.chords = merge(s.theme.chords, s.start)
  return { sections, beat, beats: start + 4 }
}
