import { analyse } from '../contour.js'

const rate = 48000
// [pitch, beats] sung with small pauses, `pace` gives the length of a beat.
function hum(line, pace, first = 0.3) {
  const total = line.reduce((s, [, beats], i) => s + beats * pace(i), 0)
  const pcm = new Float32Array(Math.ceil((total + first + 0.4) * rate))
  let at = first,
    phase = 0
  line.forEach(([pitch, beats], k) => {
    const length = beats * pace(k),
      sound = length - 0.07
    for (let i = 0; i < sound * rate; i++) {
      const t = i / rate
      phase += (2 * Math.PI * 440 * 2 ** ((pitch + 0.1 * Math.sin(33 * t) - 69) / 12)) / rate
      const env = Math.min(1, t / 0.025, (sound - t) / 0.04)
      pcm[Math.round(at * rate) + i] = 0.22 * env * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase))
    }
    at += length
  })
  return pcm
}
export function take(line, pace = () => 0.55, more = {}) {
  const pcm = hum(line, pace)
  const a = analyse(pcm, rate)
  a.take = { pcm, rate, lead: a.origin }
  return { ...a, ...more }
}
