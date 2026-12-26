import { pick, around, minor } from './harmony.js?v=9'
import { BLOCK, chordOf, shiftTime, rhythm, makeTheme, counter, merge, line, harmonise } from './theme.js?v=9'

// A whole song of about two minutes out of up to three hummed parts: verse,
// chorus and bridge. What was not hummed is invented. The own voice sings,
// also the invented notes. Times are beats, as in theme.js.
export const roles = ['Strophe', 'Refrain', 'Bridge']

// A long take becomes several pieces of at most four bars.
export function split(take, source) {
  const { clock, notes, track } = take
  const beat = clock.beat
  const pieces = []
  for (let from = 0; from < clock.beats; from += BLOCK) {
    const to = Math.min(from + BLOCK, clock.beats)
    const some = notes.map((n, i) => ({ n, run: track[i] })).filter(({ n }) => n.start >= from * beat - 1e-6 && n.start < to * beat - 1e-6)
    if (!some.length) continue
    pieces.push({
      ...take,
      source,
      clock: { ...clock, beats: to - from, span: (to - from) * beat },
      notes: some.map(({ n }) => ({ ...n, start: n.start - from * beat, end: Math.min(n.end, to * beat) - from * beat })),
      track: some.map(({ run }) => run?.map((f) => ({ ...f, time: f.time - from * beat }))),
    })
  }
  return pieces
}

// Every note needs a piece of the recording to be sung with: long enough,
// and not too far away in pitch.
function cast(notes, part, beat, lift) {
  const { tuning = 0 } = part
  return notes.map((n) => {
    const sung = n.pitch - lift + tuning
    if (n.run !== undefined) return { ...n, sung }
    const long = (n.end - n.at) * beat
    const cost = (i) => {
      const s = part.notes[i]
      return Math.abs(s.pitch - sung) * 0.4 + Math.max(0, long - 2.4 * (s.to - s.from)) * 4
    }
    return { ...n, sung, run: pick([...part.notes.keys()], cost), made: true }
  })
}

// The chorus nobody hummed: the rhythm of the verse, one bar that comes back
// three times, a little higher, over chords that begin away from home.
function invent(verse, key, tuning, plain) {
  const small = key.scale === minor
  const degrees = small ? [5, 6, 0, 0, 5, 6, 0, 0] : plain ? [3, 4, 0, 0, 3, 4, 0, 0] : [3, 4, 0, 5, 3, 4, 0, 0]
  const chords = degrees.map((d) => chordOf(key, d, tuning))
  const chordAt = (b) => chords[Math.min(7, Math.floor(b / 2))]
  const mean = verse.reduce((s, n) => s + n.pitch, 0) / verse.length
  const setting = { key, chordAt, low: mean - 4, high: mean + 9 }
  let bar = rhythm(verse, 0, 4, 0)
  if (bar.length < 3) bar = [[0, 1], [1, 0.5], [1.5, 0.5], [2, 2]].map(([at, len]) => ({ at, len }))
  // The other way round: what went up now comes down.
  const slots = (start) => bar.map((s, i) => ({ ...s, at: start + s.at, want: s.want === undefined ? undefined : -s.want, like: mean + (i ? 3 : 5), pull: i ? 0.12 : 0.4 }))
  const first = line(slots(0), setting)
  const again = (start) => slots(start).map((s, i) => ({ ...s, like: first[i].pitch, pull: 0.5 }))
  const close = [{ at: 12, len: 1 }, { at: 13, len: 1 }, { at: 14, len: 2, level: 0.95 }]
  return { notes: [...first, ...line([...again(4), ...again(8), ...close], { ...setting, from: first.at(-1).pitch, end: key.root })], chords }
}

export function song(pieces, options, { lead = 69, second = 57 } = {}) {
  const beat = pieces[0].clock.beat
  const plain = options.style === 'children'
  const near = around(second, lead - 9)
  const low = Math.max(second - 9, Math.min(second, near) - 7),
    high = Math.min(second + 11, low + 16)
  const popular = (part) => {
    const four = part.key.scale === minor ? [0, 5, 2, 6] : [0, 4, 5, 3]
    return part.clock.guide ? [...four, ...four] : options.four ? four.flatMap((d) => [d, d]) : null
  }
  // One block of four bars. A verse goes on and closes, a chorus repeats.
  const block = (part, index, repeats) => {
    const { key, clock, notes, tuning = 0 } = part
    const mean = notes.reduce((s, n) => s + n.pitch, 0) / notes.length
    const lift = 12 * Math.round((lead - mean) / 12)
    const motif = notes.map((n, i) => ({
      at: n.start / beat,
      end: n.end / beat,
      pitch: Math.round(n.pitch - tuning) + lift,
      level: n.level,
      run: i,
    }))
    const length = clock.beats <= 4 ? 4 : clock.beats <= 8 ? 8 : 16
    const loop = popular(part)
    let theme
    if (repeats && length < 16) {
      const all = Array.from({ length: BLOCK / length }, (_, k) => shiftTime(motif, k * length)).flat()
      const kept = length === 4 ? all.filter((n) => n.at < 12) : all
      const degrees = loop ?? harmonise(kept, 8, key, tuning, length === 4 ? { 6: 4, 7: 0 } : { 7: 0 }, plain)
      const chords = degrees.map((d) => chordOf(key, d, tuning))
      const close =
        length === 4
          ? line([{ at: 12, len: 1 }, { at: 13, len: 1 }, { at: 14, len: 2 }], {
              key,
              chordAt: (b) => chords[Math.min(7, Math.floor(b / 2))],
              low: mean + lift - 7,
              high: mean + lift + 7,
              from: kept.at(-1).pitch,
              end: key.root,
            })
          : []
      theme = { notes: [...kept, ...close], chords }
    } else theme = makeTheme(motif, length, key, tuning, loop, false, options.style)
    return finish(theme, part, index, lift)
  }
  const finish = ({ notes, chords }, part, index, lift) => {
    const { key, tuning = 0 } = part
    const theme = { notes: cast(notes, part, beat, lift), chords, answer: null, index, key, tuning, part }
    return { ...theme, voice: counter(theme, key, low, high, options.style) }
  }
  const of = (role, repeats) => pieces.flatMap((p, i) => ((p.role ?? 0) === role ? [block(p, i, repeats)] : []))
  const given = [0, 1, 2].map((role) => of(role, role === 1))
  // Without a verse the first part that is there does its work.
  const verse = given[0].length ? given[0] : block(pieces[0], 0, false) && [block(pieces[0], 0, false)]
  let chorus = given[1]
  if (!chorus.length) {
    const { part, index, key, tuning, notes } = verse[0]
    const mean = part.notes.reduce((s, n) => s + n.pitch, 0) / part.notes.length
    chorus = [finish(invent(notes, key, tuning, plain), part, index, 12 * Math.round((lead - mean) / 12))]
  }
  const bridge = given[2]

  // The second instrument speaks where the voice holds a note or rests.
  const fills = (t) =>
    t.voice.filter((v) => {
      const over = t.notes.findLast((n) => n.at <= v.at)
      return v.at < 14 && (!over || (v.at - over.at >= 1.5 && over.end - over.at >= 2.5) || v.at >= over.end)
    })
  const cut = (t, from, length) => ({
    ...t,
    chords: t.chords.slice(from / 2, (from + length) / 2),
    notes: shiftTime(t.notes.filter((n) => n.at >= from && n.at < from + length), -from).map((n) => ({ ...n, end: Math.min(n.end, length) })),
    voice: shiftTime(t.voice.filter((n) => n.at >= from && n.at < from + length), -from).map((n) => ({ ...n, end: Math.min(n.end, length) })),
  })

  // Slow songs leave something out, so that all of them take between one and
  // a half and two and a half minutes.
  const most = 146 / beat
  // Two bars of intro are enough, only a fast song needs four.
  const start = 200 * beat < 90 ? BLOCK : 8
  const short = 12 * BLOCK + 20 > most
  const sections = []
  let at = 0
  const add = (name, hint, theme, more) => {
    const length = more.length ?? BLOCK
    sections.push({ kind: 'part', start: at, length, name, hint, theme, lead: [], ...more, head: sections.at(-1)?.name !== name })
    at += length
  }
  const own = (role) => (given[role].length ? 'Den hast du gesummt.' : 'Den hat die App aus deiner Strophe erfunden.')
  const sung = (t, more) => ({ sing: t.notes, fill: fills(t), ...more })
  const verseAt = (i) => verse[i % verse.length]
  const chorusAt = (i) => chorus[i % chorus.length]
  const refrain = (last) => {
    const hint = last ? 'Noch einmal mit allen.' : own(1)
    const [a, b] = [chorusAt(0), chorusAt(1)]
    add('Refrain', hint, a, sung(a, { lead: a.notes, level: last ? 2 : 1, choir: last, power: last ? 3 : 2 }))
    add('Refrain', hint, b, { sing: b.notes, lead: b.notes, voice: b.voice, level: 2, choir: true, kind: last ? 'finale' : 'part', power: last ? 3 : 2 })
  }

  const intro = cut(chorusAt(0), BLOCK - start, start)
  add('Intro', 'Die Band stimmt sich ein.', intro, { length: start, lead: intro.notes, level: 0, quiet: true, power: 0 })
  add('Strophe', 'Deine Stimme beginnt.', verseAt(0), sung(verseAt(0), { fill: [], level: 0.5, power: 1 }))
  add('Strophe', 'Deine Stimme beginnt.', verseAt(1), sung(verseAt(1), { level: 1, power: 1 }))
  refrain(false)
  // The second verse goes on with what is left of a long take.
  const [c, d] = [verseAt(2), verseAt(3)]
  if (!short) add('Strophe', 'Erst ein Instrument, dann wieder du.', c, { lead: c.notes, voice: c.voice, level: 0.5, power: 1 })
  add('Strophe', short ? 'Und wieder du.' : 'Erst ein Instrument, dann wieder du.', d, sung(d, { level: 1, power: 1 }))
  refrain(false)
  if (bridge.length) {
    const hint = 'Ohne Schlagzeug, zum Luftholen.'
    bridge.slice(0, short ? 1 : 2).forEach((b) => add('Bridge', hint, b, sung(b, { voice: b.voice.filter((n) => n.at >= 8), level: 0.5, quiet: true, power: 1 })))
  } else add('Bridge', 'Das zweite Instrument spielt ein Solo.', verse[0], { kind: 'second', voice: verse[0].voice, level: 0, power: 1 })
  refrain(true)
  const outro = cut(chorusAt(1), 8, 8)
  add('Schluss', 'Die letzte Zeile klingt nach.', outro, { length: 8, sing: outro.notes, lead: outro.notes, level: 0.5, quiet: true, choir: true, power: 1 })

  const home = chorusAt(1)
  const { key, tuning } = home
  const tonic = chordOf(key, 0, tuning)
  const last = home.notes.at(-1)
  const goal = around(key.root, last.pitch)
  const close = { at: 0, end: 3.4, level: 0.9 }
  sections.push({
    kind: 'end',
    start: at,
    length: 4,
    theme: { ...home, chords: [tonic, tonic] },
    sing: [{ ...last, ...close, pitch: goal, sung: last.sung + goal - last.pitch }],
    lead: [{ ...close, pitch: goal }],
    voice: [{ ...close, pitch: around(key.root + tonic.tones[1] - tonic.tones[0], home.voice.at(-1).pitch) }],
    level: 2,
  })
  for (const s of sections) s.chords = merge(s.theme.chords, s.start)
  return { sections, beat, beats: at + 4 }
}
