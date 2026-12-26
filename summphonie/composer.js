import { analyse } from './contour.js?v=8'
import { interpret } from './interpret.js?v=8'
import { render } from './variations.js?v=8'
import { commonKey } from './theme.js?v=8'

self.onmessage = ({ data: { parts, world, variant, pcm, rate, options, guide, bank } }) => {
  if (pcm) {
    // Analyse only once, all variants work on the same result.
    const analysis = analyse(pcm, rate)
    if (!analysis) return self.postMessage({ empty: true })
    if (guide) analysis.guide = guide
    // The remix needs the voice itself.
    const from = Math.max(0, Math.floor((analysis.origin - 0.08) * rate))
    const to = Math.ceil((analysis.origin + analysis.duration + 0.1) * rate)
    analysis.take = { pcm: pcm.slice(from, to), rate, lead: analysis.origin - from / rate }
    parts.push({ analysis })
  }
  const takes = parts.map((p) => p.analysis)
  const key = commonKey(takes, options)
  const cleaned = takes.map((t) => interpret(t, { ...options, sync: options.sync || variant === 4, key }))
  const counts = cleaned.map((a) => a.notes.length)
  const score = render(cleaned, world, variant, options, bank)
  self.postMessage({ ...score, parts, variant, counts }, [score.left.buffer, score.right.buffer])
}
