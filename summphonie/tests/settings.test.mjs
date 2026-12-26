import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse, examplePCM } from '../contour.js'
import { interpret, defaults } from '../interpret.js'
import { render, plan, instruments } from '../variations.js'
import { bankFor } from './bank.mjs'
const bank = bankFor(instruments(0, 'free'))
import { scoreBand } from '../band.js'
import { pitchFrame } from './pitch.mjs'

const raw = analyse(examplePCM(48000, true), 48000)
const cleaned = interpret(raw, defaults)
for (const rate of [44100, 48000]) {
  test('Three targets with upper and lower satellites at ' + rate, () => {
    const analysis = analyse(examplePCM(rate, true), rate)
    const copy = structuredClone(analysis)
    assert.equal(analysis.notes.length, 8)
    for (const pitch of [0, 1, 2]) {
      const music = interpret(analysis, { pitch, timing: 4 })
      assert.deepEqual(
        music.notes.map((n) => Math.round(n.pitch)),
        [60, 64, 62],
      )
      assert.equal(music.track.length, 3)
      music.track.forEach((run, i) =>
        assert.ok(run.every((f) => Math.abs(f.pitch - music.notes[i].pitch) < 0.3)),
      )
      assert.equal(music.duration, analysis.duration)
    }
    assert.deepEqual(interpret(analysis, { pitch: 4, timing: 4 }), copy)
    assert.deepEqual(analysis, copy)
  })
}
test('Both variants play the three stable targets, with no separate grace attacks', () => {
  for (const v of [2, 3]) {
    const audio = render([cleaned], 0, v, { style: 'free' }, bank)
    for (const [i, n] of cleaned.notes.entries()) {
      const expect = [60, 64, 62][i]
      for (const t of [n.start + 0.15, (n.start + n.end) / 2, n.end - 0.073]) {
        const mid = Math.round((t + 0.05) * audio.rate)
        const frame = pitchFrame(audio.left.slice(mid - 960, mid + 960), audio.rate)
        const off = frame.pitch - expect
        assert.ok(Math.abs(off - 12 * Math.round(off / 12)) < 0.35, JSON.stringify({ v, t, frame, expect }))
      }
    }
  }
})
test('Keep sustained semitones, repeated notes with a pause and crisp staccato', () => {
  const notes = [
    [0, 0.45, 60],
    [0.45, 0.92, 61],
    [1.05, 1.42, 61],
    [1.56, 1.67, 62],
  ].map(([start, end, pitch]) => ({ start, end, pitch, level: 1 }))
  const result = interpret({ notes, track: [] }, { pitch: 0, timing: 4 })
  assert.deepEqual(
    result.notes.map(({ from, to, ...n }) => n),
    notes,
  )
})
test('Granularity only alters time values and preserves rests', () => {
  const fine = interpret(raw, { pitch: 1, timing: 4 })
  const simple = interpret(raw, { pitch: 1, timing: 0 })
  const lengths = (p) => p.notes.map((n) => Math.round(1000 * (n.end - n.start)))
  assert.equal(new Set(lengths(simple)).size, 2)
  assert.equal(new Set(lengths(fine)).size, 3)
  assert.deepEqual(
    fine.notes.map((n) => n.pitch),
    simple.notes.map((n) => n.pitch),
  )
  assert.ok(simple.notes[1].start > simple.notes[0].end)
  for (let pitch = 0; pitch <= 4; pitch++)
    for (let timing = 0; timing <= 4; timing++) {
      const part = interpret(raw, { pitch, timing })
      let time = 0
      for (const n of part.notes) {
        assert.ok(n.start >= time && n.end > n.start)
        time = n.end
      }
      assert.equal(time, part.duration)
    }
})
test('Major and minor versions of the four chords transpose correctly in all keys', () => {
  const p = plan(cleaned, 3)
  for (let root = 0; root < 12; root++)
    for (const minor of [false, true]) {
      const key = { root, scale: minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11] }
      const band = scoreBand({ ...p, key }, { style: 'pop', four: true })
      assert.deepEqual(
        band.changes.map((c) => c.root - root),
        minor ? [0, 8, 3, 10] : [0, 7, 9, 5],
      )
      assert.deepEqual(
        band.changes.map((c) => c.tones[1] - c.root),
        minor ? [3, 4, 4, 4] : [4, 4, 3, 4],
      )
      if (!minor && root === 0)
        assert.deepEqual(
          band.changes.map((c) => c.label),
          ['C', 'G', 'Am', 'F'],
        )
      if (minor && root === 9)
        assert.deepEqual(
          band.changes.map((c) => c.label),
          ['Am', 'F', 'C', 'G'],
        )
    }
})
const inMajor = interpret(raw, { ...defaults, mode: 'major' })
test('Accompaniment has distinct waveforms, stable chord timing and headroom', () => {
  for (const variant of [2, 3]) {
    const signatures = new Set()
    for (const style of ['free', 'groove', 'funk', 'rock', 'pop', 'classical', 'orchestra', 'swing', 'children', 'christmas']) {
      for (const four of [false, true]) {
        const song = render([inMajor], 0, variant, { style, four, mode: 'major' })
        assert.equal(song.keys[0].minor, false)
        if (four) assert.equal(song.changes.length, 12)
        for (const [i, c] of song.changes.entries()) {
          if (i) assert.ok(c.at > song.changes[i - 1].at)
          assert.ok(c.at < song.left.length / song.rate)
        }
        assert.ok(song.left.every((x) => Number.isFinite(x) && Math.abs(x) < 0.93))
        if (four) {
          const start = Math.floor(song.cues[0].time * song.rate)
          const levels = Array.from({ length: 20 }, (_, i) => {
            const at = start + i * 1600
            return Math.sqrt(song.left.slice(at, at + 1600).reduce((sum, x) => sum + x * x, 0) / 1600)
          })
          signatures.add(levels.map((v) => (v / Math.max(...levels)).toFixed(2)).join(','))
        }
      }
    }
    assert.equal(signatures.size, 10)
  }
})
