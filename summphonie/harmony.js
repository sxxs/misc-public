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

function inferKey(notes, mode) {
  const first = notes[0].pitch,
    last = notes.at(-1).pitch
  const options =
    mode === 'major' || mode === 'minor'
      ? keys.filter((k) => k.scale === (mode === 'major' ? major : minor))
      : keys
  return pick(options, (key) => {
    const scale = key.scale.map((n) => n + key.root),
      home = chord(key, 0)
    let score = 0.12 * distance(first, key.root) + 0.055 * distance(last, key.root)
    for (const n of notes) {
      score += (0.25 + seconds(n)) * (3 * mismatch(n.pitch, scale) + 0.33 * mismatch(n.pitch, home))
    }
    return score
  })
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

export { pick, around, seconds, chord, mismatch, minor, major, inferKey, tune }
export function snapPitch(note, key) {
  const pitches = key.scale.map((n) => around(key.root + n, note))
  return pick(pitches, (p) => Math.abs(p - note))
}
export function guideKey(guide) {
  return { root: guide.root, scale: guide.minor ? minor : major }
}
