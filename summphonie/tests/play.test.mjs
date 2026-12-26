import test from 'node:test'
import assert from 'node:assert/strict'
import { drums, steps, listen, hits, strike, ideas } from '../beat.js'
import { presets, moves, points, at, neutral, suggest } from '../fx.js'
import { synths, voice, kits, beat } from '../synth.js'
import { rate as out } from '../sounds.js'
import { analyse, examplePCM } from '../contour.js'
import { interpret, defaults } from '../interpret.js'
import { commonKey } from '../theme.js'
import { render, instruments } from '../variations.js'
import { bankFor } from './bank.mjs'
import { pitchFrame } from './pitch.mjs'

let seed = 9
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
// A mouth: "boom" is a low hum, "chak" broad noise, "ts" only its top.
function mouth(pattern, bpm, rate, { bars = 2, loose = 0.012, hum = 0.001 } = {}) {
  const pcm = Float32Array.from({ length: rate * 5 }, () => (random() - 0.5) * hum)
  const truth = []
  for (let k = 0; k < bars * steps; k++)
    for (const drum of drums) {
      if (!pattern[drum][k % steps]) continue
      const time = 0.4 + (k * 30) / bpm + (random() - 0.5) * 2 * loose
      const start = Math.round(time * rate)
      if (start > pcm.length - 0.15 * rate) continue
      truth.push(drum)
      let a = 0,
        b = 0
      for (let i = 0; i < 0.12 * rate && start + i < pcm.length; i++) {
        const t = i / rate,
          x = random() * 2 - 1
        a += 0.35 * (x - a)
        b += 0.7 * (x - b)
        const env = Math.min(1, t / 0.004) * Math.exp(-t * 28)
        pcm[start + i] += env * { kick: 0.5 * Math.sin(2 * Math.PI * 105 * t) + 0.03 * a, snare: 0.7 * a, hat: 0.25 * (x - b) }[drum]
      }
    }
  return { pcm, truth }
}
const single = (kick, snare, hat = '........') =>
  Object.fromEntries(Object.entries({ kick, snare, hat }).map(([k, v]) => [k, [...v].map((c) => c === 'x')]))

test('A beat made with the mouth is written down as it was meant', () => {
  let good = 0,
    all = 0
  for (const rate of [44100, 48000])
    for (const [pattern, bpm] of [
      [single('x...x...', '..x...x.'), 100],
      [single('x..x....', '..x...x.'), 100],
      [single('x...x...', '..x...x.', '.x.x.x.x'), 90],
      [single('x.x.....', '....x...', '......x.'), 120],
      [single('x...x.x.', '..x.....'), 80],
      [single('x..xx...', '..x...x.'), 110],
    ]) {
      const { pcm, truth } = mouth(pattern, bpm, rate)
      const found = hits(pcm, rate)
      assert.equal(found.length, truth.length)
      const result = listen(pcm, rate)
      all++
      if (drums.every((d) => result.steps[d].join() === pattern[d].join()) && Math.abs(result.bpm - bpm) <= 5) good++
      for (const d of drums) if (truth.includes(d)) assert.ok(result.sounds[d].length > 0.05 * out)
    }
  assert.ok(good >= all - 2, `${good} of ${all}`)
})

test('Silence, noise and a single knock are no beat', () => {
  assert.equal(listen(new Float32Array(48000), 48000), null)
  assert.equal(listen(Float32Array.from({ length: 96000 }, () => (random() - 0.5) * 0.02), 48000), null)
  assert.equal(listen(mouth(single('x.......', '........'), 100, 48000, { bars: 1 }).pcm, 48000), null)
})

test('Effects stay in range, and plain is really plain', () => {
  const marks = [0.12, 0.39, 0.66]
  for (const [name, make] of Object.entries(presets))
    for (const move of Object.keys(moves)) {
      const curve = make(marks)
      assert.equal(curve.length, points)
      assert.ok(curve.every((v) => v >= 0 && v <= 1), name)
      for (let t = 0; t <= 36; t += 0.05) {
        const s = at({ curve, move }, t, 36, { from: 4, beat: 0.6 })
        assert.ok(s.low >= 200 && s.low <= 15500 && s.high >= 11 && s.high <= 2200 && s.gain > 0 && s.gain <= 1 && s.peak <= 9)
      }
    }
  assert.ok(neutral({ curve: presets.Normal(), move: 'none' }))
  assert.ok(!neutral({ curve: presets.Radio(marks), move: 'none' }))
  assert.equal(presets.Radio([0.5]).length, points)
  for (const style of ['pop', 'children', 'electro']) {
    const s = suggest(style, 'x')
    assert.ok(presets[s.name] && moves[s.move])
  }
})

test('Synthesizers are in tune and as loud as recordings', () => {
  for (const name of Object.keys(synths))
    for (const pitch of name === 'sub' || name === 'chip' ? [44, 50, 57] : [57, 69, 81]) {
      const next = voice(name, pitch)
      const data = Float32Array.from({ length: Math.round(0.3 * out) }, (_, i) => next(i / out))
      assert.ok(data.every((x) => Math.abs(x) < 0.9))
      const part = data.slice(Math.round(0.1 * out), Math.round(0.2 * out))
      const found = pitchFrame(part, out)
      const off = found.pitch - pitch
      assert.ok(Math.abs(off - 12 * Math.round(off / 12)) < 0.25, `${name} ${pitch} ${found.pitch}`)
    }
  for (const names of Object.values(kits)) for (const n of Object.values(names)) assert.ok(beat(n).every(Number.isFinite))
})

test('Own beat, own noises and the levels of both voices arrive in the music', () => {
  const pcm = examplePCM(48000, true)
  const raw = analyse(pcm, 48000)
  raw.take = { pcm, rate: 48000, lead: raw.origin }
  const bank = bankFor(instruments(0, 'pop', true))
  const song = (more, style = 'pop') => {
    const options = { ...defaults, style, ...more }
    return render([interpret(raw, { ...options, key: commonKey([raw], options) })], 0, 4, options, bank)
  }
  const differ = (a, b, from, to) => {
    let sum = 0
    for (let i = Math.round(from * out); i < to * out; i++) sum += (a.left[i] - b.left[i]) ** 2
    return Math.sqrt(sum / ((to - from) * out))
  }
  const plain = song({})
  const steps2 = plain.cues.find((c) => c.step === 2).time
  const beatSong = song({ beat: { steps: ideas[3], id: 1 } })
  assert.ok(differ(plain, beatSong, steps2, steps2 + 4) > 0.02)
  const { sounds } = listen(mouth(ideas[1], 100, 48000).pcm, 48000)
  const mine = song({ beat: { steps: ideas[3], sounds, id: 2 } })
  assert.ok(differ(beatSong, mine, steps2, steps2 + 4) > 0.02)
  for (const voices of [[0, 1], [1, 0], [1.5, 1.5]]) {
    const changed = song({ voices })
    assert.ok(differ(plain, changed, steps2, steps2 + 8) > 0.005, voices.join())
    assert.ok(changed.left.every((x) => Math.abs(x) < 0.99))
  }
  for (const style of ['chip', 'electro']) {
    const s = song({ beat: { steps: ideas[0], id: 3 } }, style)
    assert.ok(s.left.some((x) => Math.abs(x) > 0.2) && s.left.every((x) => Math.abs(x) < 0.99))
    assert.ok(s.pulse.beat > 0.4)
  }
  assert.equal(strike({ steps: ideas[0] }, 0, 4, true).filter((e) => e.drum === 'kick').length, 2)
})
