import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse, examplePCM } from '../contour.js'
import { interpret, defaults } from '../interpret.js'
import { commonKey, remix } from '../theme.js'
import { render, instruments } from '../variations.js'
import { Voice } from '../voice.js'
import { rate } from '../sounds.js'
import { bankFor } from './bank.mjs'
import { pitchFrame } from './pitch.mjs'

function take(sampleRate, ornaments) {
  const pcm = examplePCM(sampleRate, ornaments)
  const raw = analyse(pcm, sampleRate)
  raw.take = { pcm, rate: sampleRate, lead: raw.origin }
  return raw
}
function parts(raws, options) {
  const key = commonKey(raws, options)
  return raws.map((r) => interpret(r, { ...options, key }))
}

test('The own voice reaches every pitch and length', () => {
  for (const sampleRate of [44100, 48000, 16000]) {
    const raw = take(sampleRate)
    const voice = new Voice(raw.take, raw.track.flat())
    for (const n of raw.notes)
      for (const by of [-7, -3, 0, 4])
        for (const length of [0.3, 0.55]) {
          const pitch = Math.round(n.pitch) + by
          const { data, before } = voice.sing({ from: n.start, to: n.end, length, pitch })
          assert.ok(data.every(Number.isFinite))
          const long = Math.min(length, (n.end - n.start) * 2.6)
          assert.ok(Math.abs(data.length / rate - before - long) < 0.04)
          const from = Math.round((before + long * 0.4) * rate)
          const found = pitchFrame(data.slice(from, from + Math.round(0.08 * rate)), rate)
          assert.ok(found && Math.abs(found.pitch - pitch) < 0.4, JSON.stringify({ sampleRate, by, length, pitch, found: found?.pitch }))
        }
  }
})

test('The remix grows in three rounds and keeps the phrase', () => {
  for (const four of [false, true]) {
    const options = { ...defaults, four }
    const list = parts([take(48000, true)], options)
    const song = remix(list, options)
    assert.deepEqual(song.sections.map((s) => s.kind), ['step', 'step', 'finale', 'end'])
    assert.deepEqual(song.sections.map((s) => s.level), [0, 1, 2, 2])
    const [a, b] = song.sections
    assert.deepEqual(a.sing, b.sing)
    for (const s of song.sections) {
      s.sing.forEach((n, i) => assert.ok(n.end > n.at && (!i || n.at >= s.sing[i - 1].end - 1e-6)))
      assert.ok(s.sing.at(-1).end <= s.length + 1e-6)
      assert.equal(s.chords.reduce((sum, c) => sum + c.beats, 0), s.length)
    }
  }
})

test('Remix renders in every world and style with headroom, one to four takes', () => {
  const cases = [
    ['pop', 0, 1],
    ['swing', 1, 2],
    ['free', 2, 1],
    ['orchestra', 3, 1],
    ['children', 0, 4],
    ['christmas', 1, 1],
  ]
  for (const [style, world, count] of cases) {
    const options = { ...defaults, style }
    const list = parts(Array.from({ length: count }, () => take(48000, true)), options)
    const song = render(list, world, 4, options, bankFor(instruments(world, style)))
    for (const channel of [song.left, song.right]) {
      assert.ok(channel.every((v) => Number.isFinite(v) && Math.abs(v) < 0.99))
      assert.ok(channel.some((v) => Math.abs(v) > 0.2))
    }
    assert.equal(song.pages[0].kind, 'solo')
    song.pages.slice(1).forEach((p, i) => assert.ok(p.from >= song.pages[i].to - 1e-6))
    assert.equal(song.cues.filter((c) => c.kind === 'finale').length, 1)
  }
})
