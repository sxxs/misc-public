import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, interpret } from '../interpret.js'
import { plan, render, guideAudio } from '../variations.js'
import { scoreBand } from '../band.js'
import { captureWindow } from '../input.js'

const raw = (entries, extra = {}) => ({
  origin: 0,
  track: [],
  duration: entries.at(-1)[1],
  notes: entries.map(([start, end, pitch]) => ({ start, end, pitch, level: 0.9 })),
  ...extra,
})
const motif = raw([
  [0, 0.452, 60.35],
  [0.508, 0.927, 64.16],
  [1.045, 1.58, 67.26],
])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, `${a} vs ${b}`)

test('Three slightly early/late notes keep their pulse without inserted rests at any tempo', () => {
  for (const bpm of [75, 100, 115, 135]) {
    const a = interpret(motif, { ...defaults, bpm })
    const beat = 60 / bpm
    assert.deepEqual(
      a.notes.map((n) => n.pitch),
      [60, 64, 67],
    )
    a.notes.forEach((n, i) => {
      close(n.start, i * beat)
      close(n.end, a.notes[i + 1]?.start ?? 4 * beat)
    })
    for (const [i, run] of a.track.entries()) {
      assert.ok(run.every((n) => Math.abs(n.pitch - a.notes[i].pitch) < 0.02))
    }
  }
})
test('Keep an intentional rest, remove a small dropout and respect uncorrected notes', () => {
  const a = raw([
    [0, 0.56, 59.86],
    [0.63, 1.23, 64.28],
    [1.78, 2.4, 61.78],
  ])
  const fixed = interpret(a, defaults)
  close(fixed.notes[0].end, 0.6)
  close(fixed.notes[1].end, 1.2)
  close(fixed.notes[2].start, 1.8)
  const natural = interpret(a, { ...defaults, sync: false, timing: 4, autoTune: false })
  assert.deepEqual(
    natural.notes.map((n) => n.pitch),
    a.notes.map((n) => n.pitch),
  )
  close(natural.notes[1].start, 0.63)
})
test('Absolute grid holds under dense notes and changing style', () => {
  const input = raw(Array.from({ length: 18 }, (_, i) => [i * 0.17, i * 0.17 + 0.16, 60 + (i % 6) * 2]))
  for (let timing = 0; timing < 5; timing++) {
    const take = interpret(input, { ...defaults, timing })
    let last = -1
    for (const n of take.notes) {
      assert.ok(n.start > last && n.end > n.start)
      last = n.start
    }
    for (const variant of [2, 3]) {
      const p = plan(take, variant)
      const band = scoreBand(p, { ...defaults, style: 'rock' })
      close(band.beat, 0.6)
      close(p.turn, band.turn)
      close(p.length, band.length)
      assert.ok(p.reply.at(-1).end <= band.length - band.turn + 1e-6)
    }
  }
})
test('Parts, answer and beat remain phase-locked without the old 430 ms gap', () => {
  for (const v of [2, 3]) {
    const a = interpret(motif, defaults)
    const result = render([a, a], 0, v, defaults)
    // Theme, theme, both together: sixteen beats each.
    const themes = result.cues.filter((c) => c.kind === 'theme')
    close(themes[1].time - themes[0].time, 16 * 0.6)
    assert.deepEqual([...new Set(result.cues.map((c) => c.kind))], ['theme', 'answer', 'finale'])
    result.cues.forEach((c) => close((c.time - 0.05) / 0.6, Math.round((c.time - 0.05) / 0.6)))
  }
})
test('Record window discards the count-in and stops at the last frame', () => {
  const pcm = new Float32Array(6)
  assert.equal(captureWindow(pcm, new Float32Array([10, 11, 12, 13]), -2), false)
  assert.equal(captureWindow(pcm, new Float32Array([14, 15, 16]), 2), false)
  assert.equal(captureWindow(pcm, new Float32Array([17, 18, 19]), 5), true)
  assert.deepEqual(Array.from(pcm), [12, 13, 14, 15, 16, 17])
})
test('Inspiration keeps a late entrance, its key, tempo and chord changes through both passes', () => {
  const guide = { root: 7, minor: false, beat: 0.6 }
  const loop = guideAudio(guide, 'pop')
  close(loop.samples.length / loop.rate, 4.8)
  assert.ok(loop.samples.every(Number.isFinite))
  assert.ok(loop.samples.some((v) => Math.abs(v) > 0.25))
  const take = raw(
    [
      [0, 0.55, 66.18],
      [0.64, 1.15, 67.04],
      [1.22, 1.81, 69.13],
    ],
    { guide, origin: 0.59 },
  )
  for (const bpm of [100, 120]) {
    const beat = 60 / bpm
    const a = interpret(take, { ...defaults, bpm })
    close(a.notes[0].start, beat)
    assert.equal(a.notes[0].pitch, 66)
    for (const variant of [2, 3]) {
      const song = render([a], 1, variant, { ...defaults, bpm })
      close(song.cues[1].time - song.cues[0].time, 8 * beat)
      // Three rounds of sixteen beats, all over the same four chords.
      assert.equal(song.changes.length, 24)
      song.changes.forEach((c, i) => {
        close(c.at - 0.05, 2 * i * beat)
        assert.equal(c.label, loop.band.changes[i % 4].label)
      })
    }
  }
})

import { pulse, place } from '../clock.js'
test('The pulse comes from the onsets, not from the length of the take', () => {
  // Quarter, two eighths, dotted quarter, eighth, half: sung a bit unevenly
  // at several speeds. The last note is held for different times.
  const rhythm = [0, 1, 1.5, 2, 3.5, 4]
  const uneven = [0, 0.02, -0.015, 0.01, -0.02, 0.015]
  for (const beat of [0.45, 0.52, 0.6, 0.7])
    for (const hold of [0.6, 1.4, 2.2]) {
      const onsets = rhythm.map((r, i) => r * beat + uneven[i])
      const take = raw(onsets.map((t, i) => [t, (onsets[i + 1] ?? t + hold * beat) - 0.03, 60 + [0, 4, 7, 12, 5, 9][i]]))
      const found = pulse(take.notes)
      assert.ok(Math.abs(found / beat - 1) < 0.04, `${beat} ${hold} ${found}`)
      const { notes, clock } = interpret(take, defaults)
      notes.forEach((n, i) => close(n.start / clock.beat, rhythm[i]))
      assert.equal(clock.beats, 8)
    }
})
test('Onsets keep their order on the grid, however dense', () => {
  const { all } = place([0, 0.02, 0.05, 0.3, 0.31], 0.6, [0, 0.1, 1, 3])
  all.forEach((at, i) => i && assert.ok(at > all[i - 1]))
})
