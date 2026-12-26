import test from 'node:test'
import assert from 'node:assert/strict'
import { take } from './hum.mjs'
import { interpret, defaults } from '../interpret.js'
import { commonKey } from '../theme.js'
import { reroll, example, advice, dull } from '../ideas.js'
import { song, split } from '../song.js'
import { render, instruments } from '../variations.js'
import { bankFor } from './bank.mjs'

const verse = [[60, 1], [62, 1], [64, 1], [60, 1], [64, 1], [65, 1], [67, 2]]
const raw = take(verse)
const key = commonKey([raw], defaults)
const plain = interpret(raw, { ...defaults, key })
const pc = (x) => ((x % 12) + 12) % 12
const inKey = (p) => key.scale.some((s) => pc(key.root + s - p) === 0)
const pitches = (a) => a.notes.map((n) => n.pitch).join()
const starts = (a) => a.notes.map((n) => n.start.toFixed(2)).join()
const each = (from, count) => Array.from({ length: count }, (_, i) => from + i * 7919)

test('Without dice nothing changes, the same number gives the same melody', () => {
  assert.equal(reroll(plain, [0, 0]), plain)
  assert.deepEqual(reroll(plain, [5, 9], 1), reroll(plain, [5, 9], 1))
})

test('New tones keep the rhythm, new rhythm keeps the length', () => {
  for (const role of [0, 1, 2]) {
    const seen = new Set()
    for (const seed of each(11, 40)) {
      const a = reroll(plain, [seed, 0], role, 62)
      assert.equal(starts(a), starts(plain))
      assert.notEqual(pitches(a), pitches(plain))
      seen.add(pitches(a))
      const b = reroll(plain, [0, seed], role)
      for (const x of [a, b, reroll(plain, [seed, seed + 1], role, 62)]) {
        assert.equal(x.track.length, x.notes.length)
        if (x !== b) assert.ok(!dull(x.notes.map((n) => n.pitch)), role + ' ' + pitches(x))
        x.notes.forEach((n, i) => {
          assert.ok(inKey(n.pitch), `${n.pitch}`)
          assert.ok(n.end > n.start && n.end <= x.clock.span + 1e-6 && n.to > n.from)
          assert.ok(!i || n.start >= x.notes[i - 1].end - 1e-6)
          assert.ok(Math.abs(n.pitch - 63) <= 13)
          if (i) assert.ok(Math.abs(n.pitch - x.notes[i - 1].pitch) <= 12)
        })
      }
    }
    assert.ok(seen.size > 30, `${seen.size} different ones`)
  }
})

test('A thrown chorus lies above the verse', () => {
  const mean = (a) => a.notes.reduce((s, n) => s + n.pitch, 0) / a.notes.length
  const up = each(3, 60).filter((seed) => mean(reroll(plain, [seed, 0], 1, mean(plain))) > mean(plain))
  assert.ok(up.length > 50, `${up.length} of 60`)
})

test('Examples to sing after stay in the range of a child and fill two bars', () => {
  for (const role of [0, 1, 2])
    for (const seed of each(5, 60)) {
      const list = example(role, seed, key)
      assert.equal(list.at(-1).end, 8)
      assert.ok(list.every((n) => n.pitch >= 53 && n.pitch <= 79 && inKey(n.pitch)))
      assert.ok(Math.max(...list.map((n) => n.pitch)) - Math.min(...list.map((n) => n.pitch)) <= 15)
    }
})

test('The chorus nobody hummed is not boring', () => {
  for (const line of [verse, [[60, 1], [64, 1], [67, 2]], [[60, 2], [60, 1], [62, 1]], [[69, 1], [67, 1], [65, 1], [64, 1]]]) {
    const a = take(line)
    const k = commonKey([a], defaults)
    const s = song(split({ ...interpret(a, { ...defaults, key: k }), role: 0 }, 0), defaults)
    const list = s.sections.find((x) => x.name === 'Refrain').sing.map((n) => n.pitch)
    assert.ok(new Set(list).size >= 4, list.join())
    const still = list.filter((p, i) => i && p === list[i - 1]).length / list.length
    assert.ok(still < 0.35, list.join())
  }
})

test('The remark tells what is in the recording', () => {
  const part = (notes, role) => ({ role, notes: notes.map(([pitch, d], i) => ({ pitch, start: i * d, end: (i + 1) * d })) })
  const low = part([[60, 1], [62, 1], [64, 1], [62, 1], [60, 1]], 0)
  assert.match(advice([low, part([[60, 1], [62, 1], [59, 1], [60, 1]], 1)], 1), /nicht höher/)
  assert.match(advice([low, part([[67, 1], [69, 1], [71, 1], [67, 1]], 1)], 1), /liegt höher/)
  assert.match(advice([low, part([[67, 0.4], [69, 0.4], [71, 0.4], [67, 0.4]], 1)], 1), /kurze Töne/)
  assert.match(advice([part([[60, 1], [62, 1]], 0)], 0), /wenige/)
  assert.equal(advice([low], 0), null)
  assert.equal(advice([low], 1), null)
})

test('Thrown parts work in every variant, also those nobody hummed', () => {
  const long = interpret(take([...verse, ...verse, ...verse]), { ...defaults, key })
  for (const [variant, rolls] of [[2, [[3, 4], [0, 0], [0, 0]]], [3, [[0, 4], [0, 0], [0, 0]]], [4, [[7, 1], [0, 0], [0, 0]]], [5, [[0, 0], [8, 0], [0, 9]]]]) {
    const options = { ...defaults, bpm: 135, rolls }
    const list = [{ ...reroll(interpret(raw, { ...options, key }), rolls[0], 0), role: 0 }]
    const s = render(list, 1, variant, options, bankFor(instruments(1, 'pop')))
    assert.ok(s.left.every((v) => Number.isFinite(v) && Math.abs(v) < 0.99))
  }
  for (const seed of each(2, 40)) {
    const options = { ...defaults, rolls: [[seed, seed], [seed, seed % 2], [seed % 3, seed]] }
    const pieces = split({ ...reroll(long, options.rolls[0], 0), role: 0 }, 0)
    const s = song(pieces, options)
    for (const x of s.sections)
      for (const n of x.sing ?? []) assert.ok(x.theme.part.notes[n.run] && Math.abs(n.sung - x.theme.part.notes[n.run].pitch) <= 14, `${x.name} ${n.sung}`)
    const bridge = s.sections.find((x) => x.name === 'Bridge')
    assert.ok(bridge.sing?.length)
  }
})
