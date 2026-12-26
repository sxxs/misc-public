import test from 'node:test'
import assert from 'node:assert/strict'
import { pitchFrame, transcribe, makeMotif, answer, interval } from '../melody.js'
import { arrange, worlds } from '../orchestra.js'

function synthetic(rate, frequencies, { glide = 0, gap = 0, level = 0.2 } = {}) {
  const wave = new Float32Array(rate * frequencies.length * 0.5)
  let phase = 0
  for (let i = 0; i < wave.length; i++) {
    const t = i / rate,
      k = Math.floor(t * 2),
      part = t % 0.5
    let f = frequencies[k]
    if (glide && k > 0) f += (frequencies[k - 1] - f) * Math.max(0, 1 - part / glide)
    f *= 1 + 0.018 * Math.sin(t * 5 * 2 * Math.PI)
    phase += (2 * Math.PI * f) / rate
    if (part < 0.5 - gap)
      wave[i] = level * (Math.sin(phase) + 0.63 * Math.sin(2 * phase) + 0.08 * Math.sin(3 * phase))
  }
  return wave
}

for (const rate of [44100, 48000]) {
  for (const [name, pitches, opts] of [
    ['gliding up and down', [220, 261.2, 294, 245], { glide: 0.075 }],
    ['slow portamento', [220, 261.2, 294, 245], { glide: 0.19 }],
    ['high register', [480, 581, 633, 536], {}],
    ['low register', [82, 98, 120, 105], {}],
    ['four equal notes', [250, 250, 250, 250], { gap: 0.08 }],
    ['quiet notes', [220, 261.2, 294, 245], { level: 0.012 }],
  ]) {
    test(rate + ' Hz ' + name, () => {
      const notes = transcribe(synthetic(rate, pitches, opts), rate)
      assert.equal(notes.length, pitches.length, JSON.stringify(notes))
      notes.forEach(({ pitch }, i) =>
        assert.ok(Math.abs(pitch - (69 + 12 * Math.log2(pitches[i] / 440))) < 0.5),
      )
      const part = makeMotif(notes)
      part.motif.slice(1).forEach(({ degree }, i) => {
        assert.equal(Math.sign(degree - part.motif[i].degree), Math.sign(pitches[i + 1] - pitches[i]))
      })
    })
  }
}
test('silence and empty data', () => {
  assert.equal(makeMotif(transcribe(new Float32Array(96000), 48000)), null)
  assert.equal(makeMotif([]), null)
})
test('metrical bounds, shared key and cadence', () => {
  let key
  for (let count = 1; count < 30; count++) {
    const part = makeMotif(
      Array.from({ length: count }, (_, i) => ({
        start: i * 0.16,
        end: i * 0.16 + 0.14,
        pitch: 59 + (i % 6) * 2,
      })),
      key,
    )
    key ??= part.key
    assert.deepEqual(part.key, key)
    const reply = answer(part, count)
    for (const phrase of [part.motif, reply]) {
      let end = 0
      for (const note of phrase) {
        assert.ok(note.at >= end && note.duration > 0)
        end = note.at + note.duration
      }
      assert.ok(end <= part.length)
    }
    assert.equal(interval(reply.at(-1).degree) % 12, 0)
  }
})
test('stereo rendering, timing and headroom in every world', () => {
  const part = makeMotif(transcribe(synthetic(44100, [190, 265, 215, 240]), 44100))
  for (const i of worlds.keys()) {
    const song = arrange([part, part], i)
    assert.equal(song.left.length, song.right.length)
    assert.deepEqual(
      song.cues.map((c) => c.responding),
      [false, true, false, true],
    )
    for (const channel of [song.left, song.right]) {
      assert.ok(channel.every((v) => Number.isFinite(v) && Math.abs(v) < 0.95))
      assert.ok(channel.some((v) => Math.abs(v) > 0.25))
      assert.equal(Math.abs(channel.at(-1)), 0)
    }
  }
})

import { analyse, examplePCM } from '../contour.js'
import { plan, render, instruments } from '../variations.js'
import { bankFor } from './bank.mjs'
const bank = bankFor([0, 1, 2, 3].flatMap((world) => instruments(world, 'free')))

for (const rate of [44100, 48000]) {
  for (const [name, frequencies, options] of [
    ['legato semitones', [220, 233.08, 246.94, 233.08], {}],
    ['portamento', [220, 261.2, 294, 245], { glide: 0.19 }],
    ['higher pitch', [480, 581, 633, 536], {}],
    ['low and quiet', [82, 98, 120, 105], { level: 0.006 }],
    ['rearticulation', [250, 250, 250, 250], { gap: 0.06 }],
  ]) {
    test('new analysis ' + name + ' at ' + rate, () => {
      const pcm = synthetic(rate, frequencies, options)
      const analysis = analyse(pcm, rate)
      const pitches = analysis.notes.map((n) => Math.round(n.pitch * 10) / 10)
      assert.equal(pitches.length, frequencies.length, JSON.stringify(pitches))
      pitches.forEach((p, i) => assert.ok(Math.abs(p - 69 - 12 * Math.log2(frequencies[i] / 440)) < 0.5))
    })
  }
}
test('new analysis rejects silence and unpitched noise', () => {
  let seed = 5
  const noise = Float32Array.from(
    { length: 44100 },
    () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.11,
  )
  assert.equal(analyse(new Float32Array(44100), 44100), null)
  assert.equal(analyse(noise, 44100), null)
})
test('new variants retain irregular timing, chromatic steps and rests in the rendered waveform', () => {
  const analysis = analyse(examplePCM(48000), 48000)
  const expected = [58, 61, 65, 64, 65, 60]
  const starts = [0, 0.31, 0.51, 1.29, 1.57, 1.84]
  for (let variant of [2, 3]) {
    const phrase = plan(analysis, variant)
    for (const world of worlds.keys()) {
      const song = render([analysis], world, variant, undefined, bank)
      // The old segmenter ignores changes below 1.05 semitones. Measure
      // attacks by energy and pitch independently at each expected note.
      const window = (start, duration) =>
        song.left.slice(Math.round(song.rate * start), Math.round(song.rate * (start + duration)))
      const rms = (samples) => Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)
      const lengths = [0.24, 0.15, 0.56, 0.23, 0.24, 0.73]
      starts.forEach((start, i) => {
        const at = 0.05 + start
        const frame = pitchFrame(window(at + lengths[i] / 2 - 0.035, 0.07), song.rate)
        // The lead plays in the octave of its instrument.
        const off = frame.pitch - expected[i]
        assert.ok(Math.abs(off - 12 * Math.round(off / 12)) < 0.2, JSON.stringify({ variant, world, i, off }))
        assert.ok(Math.abs(phrase.opening[i].start - start) < 0.02)
        assert.ok(Math.abs(phrase.opening[i].end - start - lengths[i]) < 0.02)
      })
    }
    assert.deepEqual(
      phrase.opening.map((n) => Math.round(n.pitch)),
      expected,
    )
    if (variant === 2) {
      assert.deepEqual(
        phrase.close.map((n) => Math.round(n.pitch)),
        expected.slice(0, 3).reverse(),
      )
      analysis.notes.forEach((n, i) =>
        assert.ok(Math.abs(phrase.reply[i].pitch - n.pitch - phrase.shift) < 0.001),
      )
    } else {
      assert.deepEqual(phrase.opening.slice(0, 3), phrase.reply.slice(0, 3))
      assert.notDeepEqual(
        phrase.reply.map((n) => n.pitch),
        expected,
      )
      assert.equal((phrase.reply.at(-1).pitch - phrase.key.root) % 12, 0)
    }
  }
})
test('a different gesture changes the response, even with the same starting and ending note', () => {
  for (const variant of [2, 3]) {
    const reply = (freqs) => plan(analyse(synthetic(48000, freqs, { gap: 0.09 }), 48000), variant).reply
    const a = reply([200, 250, 300, 230, 200]),
      b = reply([200, 300, 250, 230, 200])
    assert.notDeepEqual(
      a.map((n) => Math.round(n.pitch)),
      b.map((n) => Math.round(n.pitch)),
    )
  }
})
test('new renderers support one to four parts, including single notes', () => {
  const a = analyse(synthetic(44100, [233]), 44100)
  const b = analyse(examplePCM(44100), 44100)
  for (const variant of [2, 3])
    for (const w of worlds.keys()) {
      const song = render(w === 3 ? [a, b, a, b] : [a], w, variant)
      assert.equal(song.cues.length, w === 3 ? 8 : 2)
      for (const channel of [song.left, song.right]) {
        assert.ok(channel.every((v) => Number.isFinite(v) && Math.abs(v) < 0.95))
        assert.ok(channel.some((v) => Math.abs(v) > 0.25))
        assert.equal(Math.abs(channel.at(-1)), 0)
      }
    }
})
test('dialog develops a repeated pitch without losing its rhythm', () => {
  const analysis = analyse(synthetic(48000, [200, 200, 200, 200], { gap: 0.075 }), 48000)
  const { reply, opening } = plan(analysis, 3)
  assert.deepEqual(
    reply.map((n) => n.start),
    opening.map((n) => n.start),
  )
  assert.ok(new Set(reply.map((n) => n.pitch)).size > 1)
})
