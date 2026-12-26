import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse } from '../contour.js'
import { interpret, defaults } from '../interpret.js'
import { commonKey, transposition } from '../theme.js'
import { song, split } from '../song.js'
import { render, instruments } from '../variations.js'
import { bankFor } from './bank.mjs'

const rate = 48000
// [pitch, beats] sung with small pauses, `pace` gives the length of a beat.
function hum(line, pace, first = 0.3) {
  const total = line.reduce((s, [, beats], i) => s + beats * pace(i), 0)
  const pcm = new Float32Array(Math.ceil((total + first + 0.4) * rate))
  let at = first,
    phase = 0
  line.forEach(([pitch, beats], k) => {
    const length = beats * pace(k),
      sound = length - 0.07
    for (let i = 0; i < sound * rate; i++) {
      const t = i / rate
      phase += (2 * Math.PI * 440 * 2 ** ((pitch + 0.1 * Math.sin(33 * t) - 69) / 12)) / rate
      const env = Math.min(1, t / 0.025, (sound - t) / 0.04)
      pcm[Math.round(at * rate) + i] = 0.22 * env * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase))
    }
    at += length
  })
  return pcm
}
function take(line, pace = () => 0.55, more = {}) {
  const pcm = hum(line, pace)
  const a = analyse(pcm, rate)
  a.take = { pcm, rate, lead: a.origin }
  return { ...a, ...more }
}
const verse = [[60, 1], [62, 1], [64, 1], [60, 1], [64, 1], [65, 1], [67, 2]]
const chorus = [[67, 1], [69, 0.5], [67, 0.5], [65, 1], [64, 1], [60, 2], [62, 1], [67, 1]]
const bridge = [[65, 2], [69, 2], [67, 2], [64, 2]]
function prepare(takes, options) {
  const key = commonKey(takes.slice(0, 1), options)
  return takes.map((t, role) => ({ ...interpret(t, { ...options, key, by: role ? transposition(t, key, options) : 0 }), role }))
}
const pieces = (list) => list.flatMap(split).map((p) => ({ ...p, tuning: 0 }))

test('One part or three parts give a song between one and a half and two and a half minutes', () => {
  const takes = [take(verse), take(chorus), take(bridge)]
  for (const count of [1, 2, 3])
    for (let bpm = 75; bpm <= 135; bpm += 15) {
      const options = { ...defaults, bpm }
      const s = song(pieces(prepare(takes.slice(0, count), options)), options)
      const seconds = s.beats * s.beat
      assert.ok(seconds > 88 && seconds < 150, `${count} parts at ${bpm}: ${seconds}`)
      const names = s.sections.filter((x) => x.head).map((x) => x.name)
      assert.deepEqual(names, ['Intro', 'Strophe', 'Refrain', 'Strophe', 'Refrain', 'Bridge', 'Refrain', 'Schluss'])
      let at = 0
      for (const x of s.sections) {
        assert.equal(x.start, at)
        at += x.length
        assert.equal(x.chords.reduce((sum, c) => sum + c.beats, 0), x.length)
        for (const list of [x.sing ?? [], x.lead])
          list.forEach((n, i) => assert.ok(n.end > n.at && n.end <= x.length + 1e-6 && (!i || n.at >= list[i - 1].end - 1e-6), x.name))
        for (const n of x.sing ?? []) {
          const source = x.theme.part.notes[n.run]
          assert.ok(source && Math.abs(n.sung - source.pitch) <= 12, `${x.name} ${n.sung} ${source?.pitch}`)
        }
      }
    }
})

test('A long take keeps its beat although the singer slows down, and fills several blocks', () => {
  const line = Array.from({ length: 28 }, (_, i) => [[60, 1], [64, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 2]][i % 7])
  for (const drift of [-0.12, 0.12]) {
    const a = take(line, (i) => 0.6 * (1 + (drift * i) / 28))
    const p = interpret(a, { ...defaults, key: commonKey([a], defaults) })
    const at = p.notes.map((n) => Math.round((n.start / p.clock.beat) * 100) / 100)
    let sum = 0
    assert.deepEqual(at, line.map(([, b]) => (sum += b) - b))
    assert.equal(p.clock.beats, 32)
    assert.deepEqual(split(p, 0).map((x) => [x.clock.beats, x.notes.length]), [[16, 14], [16, 14]])
  }
})

test('A later part follows the pace and the key of the first one', () => {
  const key = commonKey([take(verse)], defaults)
  for (const by of [0, 1, 2, 3, -2, -3]) {
    const moved = take(chorus.map(([p, b]) => [p + by, b]))
    const back = transposition(moved, key, defaults)
    if (by === 0) assert.equal(back, 0)
    const p = interpret(moved, { ...defaults, key, by: back })
    // The intervals survive, wherever somebody begins.
    const jumps = (xs) => xs.slice(1).map((x, i) => x - xs[i])
    const wrong = jumps(p.notes.map((n) => n.pitch)).filter((x, i) => Math.abs(x - jumps(chorus.map((c) => c[0]))[i]) > 1)
    assert.equal(wrong.length, 0, `${by} ${back} ${p.notes.map((n) => n.pitch)}`)
  }
  // Two notes per beat or one? The pace before the take decides.
  const even = [60, 62, 64, 65, 67, 65, 64, 62].map((p) => [p, 1])
  const p = interpret(take(even, () => 0.4, { led: 0.8 }), { ...defaults, key })
  assert.equal(p.clock.beats, 4)
  assert.equal(interpret(take(even, () => 0.8, { led: 0.8 }), { ...defaults, key }).clock.beats, 8)
})

test('The song renders with the own voice and with headroom', () => {
  for (const [style, world, count] of [['pop', 0, 3], ['swing', 1, 1], ['electro', 2, 2], ['free', 3, 1]]) {
    const options = { ...defaults, style, bpm: 135 }
    const list = prepare([take(verse), take(chorus), take(bridge)].slice(0, count), options)
    const s = render(list, world, 5, options, bankFor(instruments(world, style)))
    let peak = 0
    for (const x of s.left) peak = Math.max(peak, Math.abs(x))
    assert.ok(peak > 0.2 && peak < 0.99)
    assert.ok(s.left.length / s.rate > 88)
    s.pages.slice(1).forEach((p, i) => assert.ok(p.from >= s.pages[i].to - 1e-6))
    assert.equal(s.keys.length, count)
  }
})
