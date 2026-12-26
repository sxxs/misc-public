import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse, examplePCM } from '../contour.js'
import { interpret, defaults } from '../interpret.js'
import { commonKey, compose } from '../theme.js'
import { accompany, players, triad } from '../band.js'
import { genres, below, push, riff } from '../genres.js'
import { major, minor } from '../harmony.js'
import { render, instruments, cast } from '../variations.js'
import { synths, beat } from '../synth.js'
import { table } from '../sounds/table.js'

const pc = (x) => ((Math.round(x) % 12) + 12) % 12
const lows = ['bass', 'contrabass', 'pizz', 'chip', 'sub']

for (const style of Object.keys(genres))
  test(`${style}: accompaniment stays in its bars, bass on the root`, () => {
    for (const key of [{ root: 0, scale: major }, { root: 9, scale: minor }])
      for (const level of [0, 0.5, 1, 2]) {
        const changes = [0, 3, 4, 0].map((d, i) => ({ ...triad(key, d, 0), at: 8 + i * 2, beats: 2 }))
        const events = accompany(style, changes, level, { fill: true })
        assert.ok(events.length > 8)
        for (const e of events) {
          assert.ok(e.at >= 8 && e.at < 16.05, `${e.inst ?? e.drum} at ${e.at}`)
          assert.ok(e.vel > 0 && e.vel < 1)
          assert.ok(e.drum ? table.drums.names.includes(e.drum) || beat(e.drum) : players[style].includes(e.inst), e.inst ?? e.drum)
        }
        // Before the drop the electronic bass is silent.
        for (const c of changes.slice(0, style === 'electro' ? 3 : 4)) {
          const bass = events.filter((e) => lows.includes(e.inst) && e.at >= c.at - 0.01 && e.at < c.at + (style === 'electro' ? 0.55 : 0.01)).sort((a, b) => a.pitch - b.pitch)[0]
          assert.ok(bass, 'no bass at ' + c.at)
          // A children's bass may take the fifth, but only inside a long chord.
          assert.equal(pc(bass.pitch), pc(c.root))
        }
      }
  })

test('Every soloist exists and plays inside the recorded range', () => {
  for (const style of Object.keys(genres))
    for (let world = 0; world < 4; world++) {
      for (const name of instruments(world, style)) assert.ok(table[name] || synths[name], name)
      const { lead, second } = cast(world, style)
      for (const [name, middle] of [lead, second].filter(([n]) => table[n])) {
        assert.ok(middle >= table[name].notes[0] - 4 && middle <= table[name].notes.at(-1), name)
      }
    }
})

test('Block harmony lies close below the melody', () => {
  for (let pitch = 60; pitch < 80; pitch++) {
    const found = below(pitch, [0, 4, 7])
    assert.equal(found.length, 2)
    assert.ok(found.every((p) => p < pitch - 2 && p > pitch - 16 && [0, 4, 7].includes(pc(p))))
  }
})

test('The pages of the picture cover the piece without gaps', () => {
  const raw = analyse(examplePCM(48000), 48000)
  for (const variant of [2, 3])
    for (const sync of [true, false]) {
      const options = { ...defaults, sync, style: 'swing' }
      const part = interpret(raw, { ...options, key: commonKey([raw], options) })
      const { pages, left, rate } = render([part], 0, variant, options)
      assert.equal(pages.length, sync ? 3 : 1)
      pages.forEach((p, i) => {
        if (i) assert.ok(Math.abs(p.from - pages[i - 1].to) < 1e-6)
        assert.ok(p.to <= left.length / rate)
        for (const n of [...p.lead, ...p.second]) assert.ok(n.at >= p.from - 1e-6 && n.end > n.at && n.end <= p.to + 0.01)
      })
      assert.equal(pages[0].lead.filter((n) => n.own).length, part.notes.length)
      assert.ok(pages[0].lead.some((n) => !n.own))
      if (sync) assert.ok(pages[2].second.length > 3)
    }
})

test('Big band: accents move forward, nothing overlaps, the band stops before the last chorus', () => {
  const notes = [[0, 2], [2, 2], [4, 1.5], [5.5, 0.5], [6, 2], [8, 4]].map(([at, len], i) => ({ at, end: at + len, pitch: 60 + i }))
  const out = push(notes, 1)
  assert.equal(out[0].at, 0)
  assert.ok(out.some((n) => n.push))
  out.forEach((n, i) => {
    assert.ok(n.end > n.at)
    if (i) assert.ok(out[i - 1].end <= n.at && n.at > out[i - 1].at)
  })
  assert.equal(notes[1].at, 2, 'the input stays as it is')
  assert.ok(riff(notes).at(-1)[0] + riff(notes).at(-1)[1] <= 3.5)
  const changes = [0, 1, 4, 0].map((d, i) => ({ ...triad({ root: 0, scale: major }, d, 0), at: i * 2, beats: 2 }))
  const events = accompany('swing', changes, 0.5, { fill: true, solo: true })
  assert.ok(events.filter((e) => e.inst && e.at > 4.4).length === 0)
  assert.ok(events.filter((e) => e.drum === 'snare' && e.at >= 5).length >= 6)
})

test('Big band: both themes and both variants work for short and long melodies', () => {
  for (const list of [[2], [1, 1, 1, 1], [1, 0.5, 0.5, 2, 1, 1, 2], [1, 1, 2, 1, 1, 2, 1, 1, 2]])
    for (const variant of [2, 3])
      for (const four of [false, true]) {
        let at = 0
        const notes = list.map((len, i) => ({ start: at * 0.6, end: (at += len) * 0.6 - 0.03, pitch: 60 + [0, 4, 7, 2, 5][i % 5], level: 0.9 }))
        const raw = { notes, origin: 0, duration: at * 0.6, track: notes.map((n) => [{ time: n.start, pitch: n.pitch, level: 0.9 }]) }
        const options = { ...defaults, style: 'swing', four }
        const song = compose([interpret(raw, { ...options, key: commonKey([raw], options) })], variant, options)
        for (const s of song.sections)
          for (const voice of [s.lead, s.voice ?? []])
            voice.forEach((n, i) => {
              assert.ok(n.end > n.at && n.at >= 0 && n.end <= s.length + 1e-6)
              if (i) assert.ok(n.at > voice[i - 1].at)
            })
      }
})

test('All files of the page ask for the same version', async () => {
  const { execFileSync } = await import('node:child_process')
  execFileSync(process.execPath, [new URL('../tools/stamp.mjs', import.meta.url).pathname, '--check'])
})
