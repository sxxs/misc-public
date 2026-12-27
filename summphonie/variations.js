import { scoreBand, guideBand, accompany, players, lilt } from './band.js?v=18'
import { rate } from './sounds.js?v=18'
import { Mixer, follow } from './sampler.js?v=18'
import { compose, remix } from './theme.js?v=18'
import { song as songOf, split } from './song.js?v=18'
import { Voice } from './voice.js?v=18'
import { strike } from './beat.js?v=18'
import { kits } from './synth.js?v=18'
import { casts, joins, below, phrase } from './genres.js?v=18'

const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
import { pick, around, seconds, mismatch, minor, inferKey, tune, snapPitch } from './harmony.js?v=18'
function rhythm(notes) {
  const spans = notes
    .slice(1)
    .map((n, i) => n.start - notes[i].start)
    .sort((a, b) => a - b)
  return clamp(spans[Math.floor(spans.length / 2)] ?? seconds(notes[0]) * 0.65, 0.18, 0.64)
}

// Variant 2. A real-time-shaped second statement at a consonant interval,
// followed by the opening gesture played backwards to arrive at its first note.
function echo(notes, key, pulse, duration) {
  const first = notes[0].pitch,
    last = notes.at(-1).pitch
  const scale = key.scale.map((n) => key.root + n)
  const shift = pick([5, -5, 7, -7, 3, -3, 4, -4], (d) => {
    const join = Math.abs(first + d - last)
    return (
      Math.abs(join - 2) * 0.21 +
      Math.abs(d) * 0.05 +
      notes.reduce((s, n) => s + mismatch(n.pitch + d, scale) * seconds(n), 0)
    )
  })
  const tail = notes.slice(0, 3).reverse()
  let at = duration + 0.33 * pulse
  const close = tail.map((n, i) => {
    const length =
      i === tail.length - 1 ? Math.max(0.54, pulse * 1.65) : clamp(seconds(n), 0.13, pulse * 1.2)
    const out = { ...n, start: at, end: at + length }
    at += length + 0.035
    return out
  })
  return { shift, reply: [...notes.map((n) => ({ ...n, pitch: n.pitch + shift })), ...close], close }
}

// Variant 3. Treat the phrase like a question. Bring back its distinctive
// opening, then find an answering contour on the singer's own onset pattern.
// Score all candidate paths together to avoid a fixed, unrelated ending.
function dialog(notes, key, pulse) {
  const first = notes[0],
    last = notes.at(-1)
  const monotone = notes.every((n) => n.pitch === first.pitch)
  const register = notes.reduce((s, n) => s + n.pitch, 0) / notes.length
  const home = around(key.root, register)
  const scale = key.scale
    .flatMap((offset) => [-12, 0, 12].map((o) => home + o + offset))
    .filter((p) => Math.abs(p - register) <= 10)
  const hook = notes.slice(0, Math.max(1, Math.ceil(notes.length * 0.5)))
  const result = hook.map((n) => ({ ...n }))
  const rest = notes.slice(hook.length)
  // Very short inputs become a small sequence in the same rhythm.
  while (rest.length < 2) {
    const at = (rest.at(-1) ?? last).start + pulse
    rest.push({
      start: Math.max(at, (rest.at(-1) ?? last).end + 0.04),
      end: Math.max(at, (rest.at(-1) ?? last).end + 0.04) + pulse * 0.86,
      pitch: rest.length ? first.pitch : first.pitch + (key.scale === minor ? 3 : 4),
      level: 0.86,
    })
  }
  let paths = [{ cost: 0, pitch: result.at(-1).pitch, notes: [] }]
  for (const [i, n] of rest.entries()) {
    // A rhythmic motif can be sung on just one pitch. Let its accents
    // suggest a small arch, leaving the rhythm and opening untouched.
    const step = monotone ? (i === 0 ? -key.scale[2] : 2) : n.pitch - (rest[i - 1] ?? hook.at(-1)).pitch
    const final = i === rest.length - 1
    const next = final ? [home, around(key.root, last.pitch)] : scale
    paths = next.map((pitch) => {
      const cost = (p) => {
        const jump = pitch - p.pitch
        return (
          p.cost +
          Math.abs(jump + step) * 0.34 +
          Math.max(0, Math.abs(jump) - 5) * 1.8 +
          (jump === 0 && Math.abs(step) > 1 ? 2 : 0) +
          Math.abs(pitch - register) * 0.06 +
          (final ? Math.abs(jump) * 0.38 + (jump === 0 ? 1.7 : 0) : Math.abs(pitch - home) * 0.09) +
          (pitch === n.pitch && !final ? 0.95 : 0)
        )
      }
      const best = pick(paths, cost)
      return { pitch, cost: cost(best), notes: [...best.notes, { ...n, pitch }] }
    })
  }
  const reply = result.concat(pick(paths, (p) => p.cost).notes)
  reply.at(-1).end = reply.at(-1).start + Math.max(0.66, pulse * 1.65, seconds(reply.at(-1)))
  return { reply }
}

export function plan(analysis, variant, mode) {
  const { notes, track, duration, corrected, clock } = analysis
  const offset = corrected || analysis.guide ? 0 : tune(notes)
  const centered = notes.map((n) => ({ ...n, pitch: Math.round(n.pitch - offset) }))
  const key = analysis.key ?? inferKey(centered, mode)
  const pulse = clock?.beat ?? rhythm(notes)
  const echoing = variant === 2
  const opening = echoing ? notes : centered
  const response = echoing ? echo(notes, key, pulse, duration) : dialog(centered, key, pulse)
  const result = { ...response, opening, track, key, offset: echoing ? offset : 0, pulse }
  if (echoing && corrected) {
    // Transpose diatonically, otherwise a perfectly tuned note could land
    // outside the key when the echo starts.
    result.reply = response.reply.map((n) => ({ ...n, pitch: snapPitch(n.pitch, key) }))
    result.shifts = notes.map((n, i) => result.reply[i].pitch - n.pitch)
  }
  if (!clock) {
    const turn = duration + clamp(pulse * 0.28, 0.05, 0.14)
    return { ...result, turn, length: turn + response.reply.at(-1).end }
  }
  const { beat, span, beats, guide } = clock
  let replyBeats = beats
  if (echoing) {
    const extra = guide ? 0 : beats === 2 ? 2 : 4
    replyBeats += extra
    const close = guide
      ? []
      : response.close.map((n, i, arr) => {
          const start = span + (beat * i * extra) / 4
          const end = i === arr.length - 1 ? span + extra * beat : start + (beat * extra) / 4
          return { ...n, start, end }
        })
    result.close = close
    result.reply = result.reply.slice(0, opening.length).concat(close)
  } else {
    // One- and two-note calls grow extra notes in the generated reply.
    // Allocate them slots within the measure instead of delaying the next part.
    if (opening.length < 3) {
      const size = span / result.reply.length
      result.reply = result.reply.map((n, i, arr) => {
        const start = (Math.round(((i * size) / beat) * 2) * beat) / 2
        const end = i === arr.length - 1 ? span : (Math.round((((i + 1) * size) / beat) * 2) * beat) / 2
        return { ...n, start, end }
      })
    } else {
      result.reply.at(-1).end = guide ? opening.at(-1).end : span
    }
  }
  return { ...result, clock: { ...clock, replyBeats }, turn: span, length: span + replyBeats * beat }
}

export const worlds = ['Zauberwald', 'Sonnenstrand', 'Sternennacht', 'Wolkenschloss'].map((name) => ({ name }))

// Lead and second instrument of the four worlds: middle of the range, level.
export const ensembles = [
  { lead: ['clarinet', 69, 0.6], second: ['harp', 62, 0.95], room: 1.05 },
  { lead: ['nylon', 66, 1.1], second: ['steeldrum', 65, 0.7], room: 0.8 },
  { lead: ['vibes', 71, 1.15], second: ['cello', 55, 0.46], room: 1.3 },
  { lead: ['violin', 72, 0.6], second: ['horn', 57, 0.62], room: 1.2 },
]
export const cast = (world, style) => casts[style]?.[world] ?? ensembles[world]
export function instruments(world, style, beat) {
  const { lead, second } = cast(world, style)
  return [...new Set([lead[0], second[0], ...players[style], ...(beat ? ['drums'] : [])])]
}

const held = new Set(
  'pulse square saw hollow clarinet violin cello horn strings trumpet muted trombone sax flute recorder oboe accordion choir brass'.split(' '),
)
// A phrase breathes: weight on the bar, less on the small notes between.
const accent = (at) => (at % 4 === 0 ? 1.06 : at % 2 === 0 ? 1 : at % 1 === 0 ? 0.93 : 0.86)

// Without any correction the pitch track is still cut at rests, not at notes.
function perNote(analysis) {
  if (analysis.track.length === analysis.notes.length) return analysis
  const frames = analysis.track.flat()
  return {
    ...analysis,
    track: analysis.notes.map((n) => frames.filter((f) => f.time >= n.start - 1e-4 && f.time < n.end - 1e-4)),
  }
}

export function render(takes, world, variant, options = { style: 'free' }, bank = {}) {
  const analyses = takes.map(perNote)
  const style = options.style ?? 'free'
  const { room, ...chosen } = cast(world, style)
  const [loud, loud2] = options.voices ?? [1, 1]
  const lead = chosen.lead.with(2, chosen.lead[2] * loud),
    second = chosen.second.with(2, chosen.second[2] * loud2)
  const own = options.beat
  // What the picture shows: one page of notes per section, times in seconds.
  const pages = []
  const cues = [],
    changes = []
  const events = []
  let keys
  // Everything goes through one list, so that band and melody share the clock.
  const melody = ([inst, , gain], n, start, { beat = 1, run, vel = 1, at = n.at, pan = 0 } = {}) => {
    const from = start + lilt(style, at) * beat,
      to = start + lilt(style, n.end) * beat
    const dur = Math.max(0.06, to - from)
    const sung = run?.length > 2 ? follow(run) : null
    const jazz = style === 'swing' && !sung && held.has(inst) ? phrase(n, dur) : null
    events.push({
      inst,
      at: from,
      dur: jazz ? jazz.dur : held.has(inst) ? dur * 0.985 : dur + 0.08,
      pitch: n.pitch,
      vel: gain * vel * (sung ? 1 : 0.55 + 0.45 * (n.level ?? 0.9)),
      pan,
      wet: 0.28,
      ...(jazz && { bend: jazz.bend }),
      ...(sung && { bend: sung.bend, level: sung.level }),
    })
  }
  let length, pulse
  let begin = 0.05
  if (analyses.every((a) => a.clock)) {
    const parts = analyses.flatMap(split).map((a) => ({
      ...a,
      tuning: a.corrected || a.guide ? 0 : tune(a.notes),
      key: a.key ?? plan(a, variant, options.mode).key,
    }))
    const song = (variant === 5 ? songOf : variant === 4 ? remix : (p, o, r) => compose(p, variant, o, r))(parts, options, {
      lead: lead[1],
      second: second[1],
    })
    const { beat } = song
    const singers = variant >= 4 ? analyses.map((a) => new Voice(a.take, a.sung)) : []
    const voices = parts.map((p) => singers[p.source])
    if (variant === 4) {
      // First the recording as it is, then everything else.
      const { pcm, lead: early, seconds: time } = voices[0]
      events.push({ clip: pcm, at: begin, vel: 1.25, wet: 0.12 })
      const notes = (analyses[0].sungNotes ?? analyses[0].notes).map((n) => ({
        at: begin + early + n.from,
        end: begin + early + n.to,
        pitch: n.pitch,
        own: true,
      }))
      cues.push({ index: 0, time: begin, responding: false, kind: 'solo' })
      pages.push({ kind: 'solo', from: begin, to: begin + time + 0.25, lead: notes, second: [] })
      begin += time + 0.25
    }
    pulse = { from: begin, beat }
    song.sections.forEach((s, number) => {
      const { theme, kind } = s
      const at = begin + s.start * beat
      const solo = kind === 'second'
      const back = s.chords.map((c) => ({ ...c, at: c.at - s.start }))
      if (kind !== 'end') {
        const index = parts[theme.index].source
        cues.push({ index, time: at, responding: kind !== 'theme', kind, step: s.step, ...(s.name && { name: s.name, hint: s.hint, power: s.power, head: s.head }) })
        if (kind === 'theme' && theme.answer)
          cues.push({ index, time: at + theme.answer * beat, responding: true, kind: 'answer' })
      }
      for (const n of s.sing ?? []) {
        const voice = voices[theme.index],
          { from, to } = theme.part.notes[n.run]
        const start = at + lilt(style, n.at) * beat
        const add = (pitch, vel, pan) => {
          const { data, before } = voice.sing({ from, to, length: at + lilt(style, n.end) * beat - start, pitch })
          events.push({ clip: data, at: Math.max(0, start - before), vel: vel * loud, pan, wet: 0.24 })
        }
        // A song is long, there the voice sits deeper in the band.
        add(n.sung, variant === 5 ? 0.9 : 1.35)
        // In the last round the voice sings along with itself.
        if (s.choir ?? s.level === 2) {
          const chord = back.findLast((c) => c.at <= n.at + 1e-6)
          below(n.pitch, chord.tones.map((t) => t - theme.tuning)).forEach((p, i) =>
            add(n.sung + p - n.pitch, variant === 5 ? 0.36 : 0.5, i ? 0.55 : -0.55),
          )
        }
      }
      for (const n of s.lead) {
        const own = n.run === undefined ? undefined : theme.part.track[n.run]
        // Echo keeps the bends of the voice, dialogue plays plain notes.
        const pitch = kind === 'end' ? n.pitch : n.pitch + theme.tuning
        melody(lead, { ...n, pitch }, at, {
          beat,
          run: variant === 2 ? own : undefined,
          // Next to the real voice the instrument only colours.
          vel: accent(n.at) * (solo ? 0.7 : s.sing ? 0.55 : 1),
          pan: s.voice ? -0.16 : 0,
        })
      }
      for (const n of s.voice ?? [])
        melody(second, { ...n, pitch: n.pitch + theme.tuning }, at, { beat, vel: accent(n.at) * (solo ? 1.25 : 0.8), pan: solo ? 0 : 0.22 })
      const join = kind === 'finale' && joins[style]
      for (const n of join ? s.lead : []) {
        const extra = (inst, pitch, vel, pan) =>
          melody([inst, 0, vel], { ...n, pitch: pitch + theme.tuning }, at, { beat, vel: accent(n.at), pan })
        for (const [inst, by, vel] of join.unison ?? []) extra(inst, n.pitch + by, vel, 0.3)
        if (join.block) {
          const chord = back.findLast((c) => c.at <= n.at + (n.push ? 0.5 : 0) + 1e-6)
          const tones = style === 'swing' ? [...chord.tones, chord.color] : chord.tones
          for (const p of below(n.pitch, tones.map((t) => t - theme.tuning))) extra(join.block[0], p, join.block[1], -0.3)
        }
      }
      const alone = style === 'free' && kind === 'theme' && theme.answer ? theme.answer : 0
      for (const n of s.fill ?? [])
        if (n.at >= alone) melody(second, { ...n, pitch: n.pitch + theme.tuning }, at, { beat, vel: accent(n.at) * 0.62, pan: 0.22 })
      const shape = (notes, own) =>
        (notes ?? []).map((n) => ({
          at: at + lilt(style, n.at) * beat,
          end: at + lilt(style, n.end) * beat,
          pitch: n.pitch,
          own: own && n.run !== undefined && !n.made && !(n.at >= (theme.answer ?? 16)),
        }))
      const first = shape(s.sing ?? s.lead, true),
        other = shape(s.voice ?? s.fill?.filter((n) => n.at >= alone))
      if (kind === 'end') {
        // The closing chord belongs to the page of the finale.
        const page = pages.at(-1)
        page.lead.push(...first)
        page.second.push(...other)
        page.to = at + s.length * beat
      } else pages.push({ kind, from: at, to: at + s.length * beat, lead: first, second: other })
      const band = (from, to, level, extra) => {
        const some = back.filter((c) => c.at >= from && c.at < to)
        if (!some.length) return
        for (const e of accompany(style, some, level, { ...extra, tune: solo ? s.voice : (s.sing ?? s.lead) })) {
          // The rhythm waits for the second round.
          if (e.drum && (s.step === 1 || s.quiet || (own && kind !== 'end'))) continue
          events.push({ ...e, at: at + lilt(style, e.at) * beat, dur: e.dur * beat })
        }
      }
      // The own beat takes the place of the drums of the style.
      if (own && kind !== 'end' && s.step !== 1 && !s.quiet)
        for (const e of strike(own, alone, s.length, s.level === 2)) {
          const when = at + lilt(style, e.at) * beat,
            noise = own.sounds?.[e.drum]
          if (noise) events.push({ clip: noise, at: when, vel: e.vel * 1.25, wet: 0.06 })
          // A little of the real drum gives the mouth some weight.
          events.push({ ...e, drum: kits[style]?.[e.drum] ?? e.drum, at: when, vel: noise ? (e.drum === 'kick' ? e.vel * 0.4 : 0) : e.vel })
        }
      if (kind === 'end') band(0, 4, 2, { end: true })
      else if (solo) {
        band(0, 8, 0)
        band(8, 16, 0.5, { fill: true, solo: true })
      } else {
        // "Frei" leaves the motif alone.
        band(alone, 8, s.level)
        band(Math.max(8, alone), 16, s.level, { fill: s.level > 0.5 && number < song.sections.length - 2 })
      }
      if (kind !== 'end')
        changes.push(...s.chords.map((c) => ({ index: parts[theme.index].source, section: number, at: begin + c.at * beat, label: c.label })))
    })
    keys = analyses.map((_, i) => parts.find((p) => p.source === i).key)
    length = begin + song.beats * beat + 1.4
  } else {
    // Free timing: motif and answer as they were sung, without a bar grid.
    let start = begin
    const parts = analyses.map((a) => plan(a, variant, options.mode))
    parts.forEach((part, index) => {
      const band = scoreBand(part, { ...options, style })
      const { opening, reply, track, shift } = part
      const response = start + band.turn
      cues.push(
        { index, time: start, responding: false, kind: 'theme' },
        { index, time: response, responding: true, kind: 'answer' },
      )
      const mean = opening.reduce((s, n) => s + n.pitch, 0) / opening.length
      const octave = 12 * Math.round((lead[1] - mean) / 12)
      const sing = (n, at, run, by = 0) => {
        const from = run ? follow(run).pitch : n.pitch
        melody(lead, { ...n, at: n.start, pitch: from + by + octave }, at, { run, at: n.start })
        pages.at(-1).lead.push({ at: at + n.start, end: at + n.end, pitch: n.pitch + by, own: at === start })
      }
      pages.push({ kind: 'theme', from: start, to: start + band.length, lead: [], second: [] })
      opening.forEach((n, i) => sing(n, start, variant === 2 ? track[i] : null))
      if (variant === 2) {
        // Runs can contain several notes, so follow them one by one.
        opening.forEach((n, i) => sing(n, response, track[i], part.shifts?.[i] ?? shift))
        part.close.forEach((n) => sing(n, response))
      } else reply.forEach((n) => sing(n, response))
      const chords = band.changes.map((c) => ({ ...c, at: c.at / band.beat }))
      for (const half of [0, 1]) {
        const some = chords.slice(half * 2, half * 2 + 2)
        if (!half && style === 'free') continue
        for (const e of accompany(style, some, half ? 1 : 0.5)) {
          events.push({ ...e, at: start + e.at * band.beat, dur: e.dur * band.beat })
        }
      }
      if (style !== 'free' || options.four)
        changes.push(...band.changes.map((c) => ({ index, section: index, at: start + c.at, label: c.label })))
      start += band.length
    })
    keys = parts.map((p) => p.key)
    length = start + 1
  }
  const [left, right] = mix(events, length, bank, room)
  return {
    left,
    right,
    rate,
    cues,
    pages,
    pulse,
    changes,
    keys: keys.map((k) => ({ root: k.root, minor: k.scale === minor })),
  }
}

function mix(events, length, bank, room) {
  const mixer = new Mixer(length, bank)
  for (const e of events) {
    if (e.at >= length) continue
    if (e.clip) {
      mixer.clip({ ...e, data: e.clip })
      continue
    }
    if (e.drum) mixer.drum({ name: e.drum, at: e.at, vel: e.vel, pan: { hat: 0.3, ride: 0.35, open: 0.3, crash: -0.3 }[e.drum] ?? 0 })
    else mixer.note(e)
  }
  return mixer.finish(room)
}

// Two bars of accompaniment as a seamless loop: the tails at the end sound
// into the beginning.
export function guideAudio(guide, style, bank = {}, tune = [], lead) {
  const band = guideBand(guide, style)
  const frames = Math.round(band.length * rate)
  const mixer = new Mixer(band.length * 2 + 0.2, bank)
  const changes = band.changes.map((c, i) => ({ ...c, at: i * 2 }))
  for (const round of [0, 1])
    for (const e of accompany(style, changes, 1)) {
      const at = (round * 8 + lilt(style, e.at)) * band.beat
      if (e.drum) mixer.drum({ name: e.drum, at, vel: e.vel })
      else mixer.note({ ...e, at, dur: e.dur * band.beat })
    }
  // A melody over it, for somebody to sing after.
  for (const round of tune.length ? [0, 1] : [])
    for (const n of tune) {
      const [inst, middle, gain] = lead
      const mean = tune.reduce((s, x) => s + x.pitch, 0) / tune.length
      const pitch = n.pitch + 12 * Math.round((middle - mean) / 12)
      const from = lilt(style, n.at)
      mixer.note({ inst, at: (round * 8 + from) * band.beat, dur: Math.max(0.1, (lilt(style, n.end) - from) * band.beat * 0.95), pitch, vel: gain * 1.5 })
    }
  const [left, right] = mixer.finish()
  const samples = new Float32Array(frames)
  let peak = 0.2
  for (let i = 0; i < frames; i++) {
    samples[i] = (left[i + frames] + right[i + frames]) / 2
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  // The second round already contains the tails of the first. Fade the seam.
  const seam = Math.round(0.006 * rate)
  for (let i = 0; i < seam; i++) {
    const mix = i / seam,
      j = frames - seam + i
    samples[j] = samples[j] * (1 - mix) + ((left[j] + right[j]) / 2) * mix
  }
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.49 / peak
  return { samples, rate, band }
}
