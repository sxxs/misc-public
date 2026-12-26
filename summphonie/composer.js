import { analyse } from './contour.js'
import { interpret } from './interpret.js'
import { render } from './variations.js'
import { commonKey } from './theme.js'

self.onmessage = ({ data: { parts, world, variant, pcm, rate, options, guide, bank } }) => {
  if (pcm) {
    // Analyse only once, all variants work on the same result.
    const analysis = analyse(pcm, rate)
    if (!analysis) return self.postMessage({ empty: true })
    if (guide) analysis.guide = guide
    parts.push({ analysis })
  }
  const takes = parts.map((p) => p.analysis)
  const key = commonKey(takes, options)
  const cleaned = takes.map((t) => interpret(t, { ...options, key }))
  const counts = cleaned.map((a) => a.notes.length)
  const score = render(cleaned, world, variant, options, bank)
  self.postMessage({ ...score, parts, variant, counts }, [score.left.buffer, score.right.buffer])
}
