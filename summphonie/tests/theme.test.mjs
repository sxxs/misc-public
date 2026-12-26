import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse } from '../contour.js'
import { interpret, defaults } from '../interpret.js'
import { commonKey, compose } from '../theme.js'
import { minor } from '../harmony.js'

// Different little melodies, in quarter notes: [pitch, length]
const melodies = {
  'one bar': [[60, 1], [64, 1], [67, 1], [64, 1]],
  'two bars': [[67, 1], [64, 1], [64, 2], [65, 1], [62, 1], [62, 2]],
  'minor': [[57, 1], [60, 1], [64, 1.5], [62, 0.5], [60, 1], [59, 1], [57, 2]],
  'one note': [[62, 2]],
  'same note': [[60, 0.5], [60, 0.5], [60, 1], [60, 0.5], [60, 0.5], [60, 1]],
  'low voice, wide': [[43, 1], [50, 1], [55, 1], [47, 1], [48, 0.5], [50, 0.5], [43, 3]],
  'long': [[60, 1], [62, 1], [64, 1], [65, 1], [67, 2], [67, 2], [69, 1], [69, 1], [67, 2]],
}
const take = (list, beat = 0.55) => {
  let at = 0
  const notes = list.map(([pitch, length]) => {
    const n = { start: at, end: at + length * beat - 0.04, pitch: pitch + 0.2, level: 0.9 }
    at += length * beat
    return n
  })
  return { notes, origin: 0, duration: at, track: notes.map((n) => [{ time: n.start, pitch: n.pitch, level: 0.9 }]) }
}
const pc = (x) => ((x % 12) + 12) % 12

for (const [name, list] of Object.entries(melodies))
  for (const variant of [2, 3])
    for (const four of [false, true])
      test(`${name}, variant ${variant}${four ? ', four chords' : ''}`, () => {
        const raw = take(list)
        const options = { ...defaults, four }
        const key = commonKey([raw], options)
        const part = interpret(raw, { ...options, key })
        const song = compose([part], variant, options)
        assert.deepEqual(song.sections.map((s) => s.kind), ['theme', 'second', 'finale', 'end'])
        const [theme, , finale, end] = song.sections
        // The hummed motif opens the piece, in one octave or another.
        part.notes.forEach((n, i) => assert.equal(pc(theme.lead[i].pitch), pc(Math.round(n.pitch))))
        assert.deepEqual(finale.lead, theme.lead)
        // It closes on the tonic, and so does the piece.
        if (theme.theme.answer) assert.equal(pc(theme.lead.at(-1).pitch - key.root), 0)
        assert.equal(pc(end.lead[0].pitch - key.root), 0)
        assert.equal(end.chords[0].degree, 0)
        if (!four) assert.equal(finale.chords.at(-1).degree, 0)
        for (const s of song.sections)
          for (const voice of [s.lead, s.voice ?? []]) {
            voice.forEach((n, i) => {
              assert.ok(n.end > n.at && n.end <= s.length + 1e-6, JSON.stringify(n))
              if (i) assert.ok(n.at >= voice[i - 1].at)
            })
          }
        // Both themes together: no semitone rubs that last.
        for (const a of finale.voice)
          for (const b of finale.lead) {
            const both = Math.min(a.end, b.end) - Math.max(a.at, b.at)
            const gap = pc(a.pitch - b.pitch)
            if (both >= 1) assert.ok(gap !== 1 && gap !== 11, JSON.stringify([a, b]))
          }
      })

test('A melody in A minor is not taken for something else, wherever it is tuned', () => {
  for (const tuning of [-0.45, -0.2, 0, 0.3]) {
    const raw = take([[57, 1], [59, 1], [60, 1], [64, 1], [62, 0.5], [60, 0.5], [59, 1], [57, 2]])
    raw.notes.forEach((n) => (n.pitch += tuning - 0.2))
    const key = commonKey([raw], defaults)
    assert.deepEqual([key.root, key.scale], [9, minor])
  }
})

// Voices with a weak fundamental, as on "mm" into a phone.
function voice(notes, partials, { rate = 48000, dip = 0 } = {}) {
  const pcm = new Float32Array(rate * (notes.at(-1)[1] + 0.2))
  let phase = 0
  for (const [index, [a, b, pitch]] of notes.entries())
    for (let i = Math.round(a * rate); i < b * rate; i++) {
      const t = i / rate
      phase += (2 * Math.PI * 440 * 2 ** ((pitch + 0.15 * Math.sin(34 * t) - 69) / 12)) / rate
      const soft = dip && index ? 1 - dip * Math.exp(-(((t - a) / 0.03) ** 2)) : Math.min(1, (t - a) / 0.03)
      pcm[i] = 0.15 * soft * partials.reduce((s, p, k) => s + p * Math.sin((k + 1) * phase), 0)
    }
  return pcm
}
test('Strong overtones do not lift a note by an octave', () => {
  const notes = [[0.05, 0.5, 45], [0.5, 1, 49], [1, 1.5, 52], [1.5, 2.1, 45]]
  for (const partials of [[0.25, 1, 0.3, 0.5], [0.3, 0.2, 0.2, 1], [0.35, 0.8, 1, 0.2]]) {
    const found = analyse(voice(notes, partials), 48000).notes
    assert.deepEqual(found.map((n) => Math.round(n.pitch)), notes.map((n) => n[2]))
  }
})
test('A repeated note counts twice when the voice only dips', () => {
  const notes = [[0.05, 0.5, 57], [0.5, 1, 57], [1, 1.5, 60], [1.5, 2, 60]]
  const found = analyse(voice(notes, [1, 0.4, 0.2], { dip: 0.75 }), 48000).notes
  assert.deepEqual(found.map((n) => Math.round(n.pitch)), [57, 57, 60, 60])
})
