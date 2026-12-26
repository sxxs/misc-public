// Independent pitch measurement for the tests (McLeod).
// A pitch frame covers several periods even for a low voice. All musical
// computations below use fractional MIDI numbers and seconds until quantization.
export function pitchFrame(samples, rate) {
  let mean = 0,
    energy = 0
  for (const x of samples) mean += x
  mean /= samples.length
  for (const x of samples) energy += (x - mean) ** 2
  const rms = Math.sqrt(energy / samples.length)
  if (rms < 0.002) return null

  // McLeod normalized square difference. Keep the earliest strong peak to
  // distinguish the fundamental from multiples of its period.
  const maxLag = Math.ceil(rate / 70)
  const score = new Float32Array(maxLag + 2)
  let strongest = 0,
    negative = false,
    denom = 2 * energy
  const peaks = []
  for (let lag = 1; lag < score.length; lag++) {
    let corr = 0
    denom -= (samples[lag - 1] - mean) ** 2 + (samples[samples.length - lag] - mean) ** 2
    for (let i = lag; i < samples.length; i++) corr += (samples[i] - mean) * (samples[i - lag] - mean)
    score[lag] = (2 * corr) / denom
    if (score[lag] < 0) negative = true
    const peak = score[lag - 1]
    if (
      negative &&
      lag - 1 >= rate / 1050 &&
      peak >= 0.7 &&
      peak >= score[lag] &&
      peak > score[lag - 2]
    ) {
      strongest = Math.max(strongest, peak)
      peaks.push(lag - 1)
    }
  }
  const p = peaks.find((k) => score[k] >= strongest * 0.92)
  if (!p) return null
  const lag = p + (0.5 * (score[p - 1] - score[p + 1])) / (score[p - 1] + score[p + 1] - 2 * score[p])
  return { pitch: 69 + 12 * Math.log2(rate / (440 * lag)), rms }
}
