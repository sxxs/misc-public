import { makeMotif, transcribe } from './melody.js'
import { arrange } from './orchestra.js'
import { analyse } from './contour.js'
import { interpret } from './interpret.js'
import { render } from './variations.js'

self.onmessage = ({ data: { parts, world, variant, pcm, rate, options, guide } }) => {
  if (pcm) {
    // Analyse only once. Keep the two interpretations independently so the
    // comparison never transcribes an already corrected or generated melody.
    const classic = makeMotif(transcribe(pcm, rate), parts[0]?.classic?.key)
    const analysis = analyse(pcm, rate)
    if (analysis && guide) analysis.guide = guide
    if ((!classic || guide) && !analysis) return self.postMessage({ empty: true })
    parts.push({ classic, analysis })
  }
  const available = [
    false,
    parts.every((p) => p.classic),
    parts.every((p) => p.analysis),
    parts.every((p) => p.analysis),
  ]
  if (!available[variant]) {
    if (!pcm || !available.some(Boolean)) return self.postMessage({ unavailable: true })
    variant = available[2] ? 2 : 1
  }
  const cleaned = variant === 1 ? [] : parts.map((p) => interpret(p.analysis, options))
  const counts =
    variant === 1 ? parts.map((p) => p.classic.motif.length) : cleaned.map((a) => a.notes.length)
  const score =
    variant === 1
      ? arrange(
          parts.map((p) => p.classic),
          world,
        )
      : render(cleaned, world, variant, options)
  self.postMessage({ ...score, parts, variant, available, counts }, [
    score.left.buffer,
    score.right.buffer,
  ])
}
