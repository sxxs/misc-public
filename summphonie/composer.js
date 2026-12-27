import { analyse } from './contour.js?v=15'
import { interpret } from './interpret.js?v=15'
import { render } from './variations.js?v=15'
import { reroll, advice } from './ideas.js?v=15'
import { commonKey, transposition } from './theme.js?v=15'

self.onmessage = ({ data: { parts, world, variant, pcm, rate, options, guide, bank, role = 0, led } }) => {
  if (pcm) {
    // Analyse only once, all variants work on the same result.
    const analysis = analyse(pcm, rate)
    if (!analysis) return self.postMessage({ empty: true })
    if (guide) analysis.guide = guide
    if (led) analysis.led = led
    // The remix needs the voice itself.
    const from = Math.max(0, Math.floor((analysis.origin - 0.08) * rate))
    const to = Math.ceil((analysis.origin + analysis.duration + 0.1) * rate)
    analysis.take = { pcm: pcm.slice(from, to), rate, lead: analysis.origin - from / rate }
    // A new take of a part replaces the old one.
    parts = [...parts.filter((p) => p.role !== role), { analysis, role }].sort((a, b) => a.role - b.role)
  }
  const takes = parts.map((p) => p.analysis)
  // The first part says in which key the piece is, the others follow.
  const key = commonKey(takes.slice(0, 1), options)
  const moves = takes.map((t, i) => (i ? transposition(t, key, options) : 0))
  const heard = takes.map((t, i) => interpret(t, { ...options, sync: options.sync || variant >= 4, key, by: moves[i] }))
  // The middle of the verse, a thrown chorus goes above it.
  const middle = (a) => a.notes.reduce((s, n) => s + n.pitch, 0) / a.notes.length
  const rolls = options.rolls ?? []
  const cleaned = heard
    .map((a, i) => ({ ...a, role: parts[i].role ?? 0 }))
    .map((a, i) => reroll(a, rolls[a.role], a.role, i ? middle(heard[0]) : null))
  const tips = [0, 1, 2].map((role) => (rolls[role]?.some(Boolean) ? null : advice(cleaned, role)))
  const counts = heard.map((a) => a.notes.length)
  const score = render(cleaned, world, variant, options, bank)
  self.postMessage({ ...score, parts, variant, counts, moves, tips }, [score.left.buffer, score.right.buffer])
}
