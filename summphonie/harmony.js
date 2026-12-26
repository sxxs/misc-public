const pc = (x) => ((x % 12) + 12) % 12
const pick = (xs, cost) => xs.reduce((a, b) => (cost(b) < cost(a) ? b : a))
const distance = (a, b) => Math.abs(pc(a - b + 6) - 6)
const around = (tone, near) => tone + 12 * Math.round((near - tone) / 12)
const seconds = (n) => n.end - n.start
const major = [0, 2, 4, 5, 7, 9, 11],
  minor = [0, 2, 3, 5, 7, 8, 10]
const keys = [major, minor].flatMap((scale) =>
  Array.from({ length: 12 }, (_, root) => ({ root, scale })),
)
const triads = [0, 2, 4]
function chord(key, degree) {
  return triads.map((i) => key.root + key.scale[(degree + i) % 7])
}
function mismatch(p, tones) {
  return Math.min(...tones.map((t) => distance(p, t)))
}

function keyOptions(mode) {
  return mode === 'major' || mode === 'minor'
    ? keys.filter((k) => k.scale === (mode === 'major' ? major : minor))
    : keys
}
// How often the twelve tones occur in tonal music (Krumhansl and Kessler),
// centred. Tells C major from A minor and from F major.
const centred = (xs) => xs.map((x) => x - xs.reduce((a, b) => a + b) / 12)
const profiles = new Map([
  [major, centred([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])],
  [minor, centred([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])],
])
const taste = { profile: 1.3, wide: 0.33, cap: 4.3, home: 0.3, first: 0.04, last: 0.24 }
// Works on pitches as they were sung, in fractions of a semitone.
function keyCost(notes, key, offset = 0) {
  const scale = key.scale.map((n) => n + key.root),
    home = chord(key, 0)
  const from = (n) => Math.min(...[0, 7, 4].map((t, i) => distance(n.pitch - offset, home[0] + t) * 0.3 + i * 0.35))
  let score = taste.first * from(notes[0]) + taste.last * 3 * from(notes.at(-1))
  let total = 0
  for (const n of notes) {
    const weight = 0.25 + Math.min(1, seconds(n)),
      miss = mismatch(n.pitch - offset, scale)
    score += weight * (Math.min(taste.cap, (miss / taste.wide) ** 2 / 2) + taste.home * Math.min(2, mismatch(n.pitch - offset, home)))
    const x = pc(n.pitch - offset - key.root),
      k = Math.floor(x),
      usual = profiles.get(key.scale)
    score -= taste.profile * weight * (usual[k] + (usual[(k + 1) % 12] - usual[k]) * (x - k))
    total += weight
  }
  return score / total
}
// Tuning and key depend on each other: a melody that lies between the piano
// keys can be rounded up or down, and only one of the two gives a scale.
function fitKey(notes, key) {
  let best
  for (let offset = -0.5; offset < 0.5; offset += 0.0625) {
    const cost = keyCost(notes, key, offset)
    if (!best || cost < best.cost) best = { cost, offset }
  }
  return best
}
function inferKey(notes, mode) {
  return pick(keyOptions(mode), (key) => keyCost(notes, key))
}
// Move all notes to the scale together. Whoever drifts by a quarter tone still
// sings the right intervals, so those count as well as the pitches.
export function snapAll(notes, key, offset) {
  let paths = [{ cost: 0, list: [] }]
  notes.forEach((n, i) => {
    const sung = n.pitch - offset
    const near = key.scale
      .map((s) => around(key.root + s, sung))
      .sort((a, b) => Math.abs(a - sung) - Math.abs(b - sung))
      .slice(0, 3)
    paths = near.map((p) => {
      const cost = (q) =>
        q.cost + (i ? 0.8 * Math.min(4, (p - q.list.at(-1) - (n.pitch - notes[i - 1].pitch)) ** 2) : 0)
      const best = pick(paths, cost)
      return { cost: cost(best) + (p - sung) ** 2, list: [...best.list, p] }
    })
  })
  return pick(paths, (p) => p.cost).list
}

// Estimate tuning once. A voice that consistently sings 25 cents flat still
// gets the same intervals.
function tune(notes) {
  let x = 0,
    y = 0
  for (const n of notes) {
    x += Math.cos(n.pitch * 2 * Math.PI) * seconds(n)
    y += Math.sin(n.pitch * 2 * Math.PI) * seconds(n)
  }
  return Math.atan2(y, x) / (2 * Math.PI)
}

export { pick, around, seconds, chord, mismatch, minor, major, inferKey, keyOptions, fitKey, tune }
export function snapPitch(note, key) {
  const pitches = key.scale.map((n) => around(key.root + n, note))
  return pick(pitches, (p) => Math.abs(p - note))
}
export function guideKey(guide) {
  return { root: guide.root, scale: guide.minor ? minor : major }
}
