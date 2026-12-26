// The new instruments share a pitch track in real seconds. Nothing here assumes
// a tempo, a key or a maximum number of notes.
const clamp = (x, low, high) => Math.max(low, Math.min(x, high))
const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const hzToMidi = (hz) => 69 + 12 * Math.log2(hz / 440)
export const hop = 0.01

// YIN cumulative mean normalized difference. Retain several plausible periods
// until we know which trajectory is consistent across the phrase.
function periods(wave, start, rate) {
  const maxLag = Math.ceil(rate / 68)
  const size = Math.round(rate * 0.029)
  const d = new Float32Array(maxLag + 2)
  let sum = 0
  for (let k = 1; k < d.length; k++) {
    let diff = 0
    for (let i = start; i < start + size; i++) diff += (wave[i] - wave[i + k]) ** 2
    sum += diff
    d[k] = sum ? (diff * k) / sum : 1
  }
  const options = []
  let best = 1
  for (let k = Math.floor(rate / 1100); k <= maxLag; k++) {
    if (d[k] > 0.37 || d[k] >= d[k - 1] || d[k] > d[k + 1] || d[k] > best + 0.08) continue
    best = Math.min(best, d[k])
    const lag = k + (0.5 * (d[k - 1] - d[k + 1])) / (d[k - 1] + d[k + 1] - 2 * d[k])
    options.push({ pitch: hzToMidi(rate / lag), loss: d[k] })
  }
  return options
}

function trace(frames) {
  let previous = []
  function resolve() {
    let node = previous.reduce((a, b) => (!a || b.cost < a.cost ? b : a), null)
    while (node) {
      node.frame.pitch = node.pitch
      node = node.from
    }
    previous = []
  }
  for (const frame of frames) {
    if (!frame.options.length) {
      resolve()
      continue
    }
    previous = frame.options.map((o, i) => {
      let from,
        penalty = Infinity
      for (const p of previous) {
        const jump = Math.abs(o.pitch - p.pitch)
        const loss = p.cost + Math.min(0.62, jump * 0.093)
        if (loss < penalty) {
          from = p
          penalty = loss
        }
      }
      const cost = o.loss + (i ? 0.092 + 0.015 * i : 0) + (from ? penalty : 0)
      return { cost, from, frame, pitch: o.pitch }
    })
  }
  resolve()
}

// Find the lowest-cost subdivision into stable pitches. Short bends are cheap
// inside a note, sustained semitone changes justify a new one.
function split(run) {
  const sums = [0],
    squares = [0],
    cost = [0],
    back = []
  for (let j = 1; j <= run.length; j++) {
    const p = run[j - 1].pitch
    sums[j] = sums[j - 1] + p
    squares[j] = squares[j - 1] + p * p
    cost[j] = Infinity
    for (let i = 0; i <= j - 7; i++) {
      const variance = squares[j] - squares[i] - (sums[j] - sums[i]) ** 2 / (j - i)
      const candidate = cost[i] + variance + 3.1
      if (candidate < cost[j]) {
        cost[j] = candidate
        back[j] = i
      }
    }
  }
  const chunks = []
  for (let j = run.length; j > 0; j = back[j]) chunks.unshift(run.slice(back[j], j))
  for (let i = 1; i < chunks.length - 1; i++) {
    const chunk = chunks[i]
    if (chunk.length > 16) continue
    const a = chunks[i - 1].at(-1).pitch,
      b = chunks[i + 1][0].pitch
    const slope = chunk.at(-1).pitch - chunk[0].pitch
    if (Math.abs(slope) > 0.66 && slope * (b - a) > 0) {
      const half = Math.floor(chunk.length / 2)
      chunks[i - 1].push(...chunk.slice(0, half))
      chunks[i + 1].unshift(...chunk.slice(half))
      chunks.splice(i--, 1)
    }
  }
  return chunks.map((group) => ({
    start: group[0].time,
    end: group.at(-1).time + hop,
    pitch: median(group.map((f) => f.pitch)),
    level: median(group.map((f) => f.level)),
  }))
}

export function analyse(pcm, sourceRate) {
  const factor = Math.max(1, Math.floor(sourceRate / 11025)),
    rate = sourceRate / factor
  const wave = new Float32Array(Math.floor(pcm.length / factor))
  let dc = 0
  for (let i = 0; i < wave.length; i++) {
    let x = 0
    for (let j = 0; j < factor; j++) x += pcm[i * factor + j] / factor
    dc += 0.024 * (x - dc)
    wave[i] = x - dc
  }
  const frames = []
  const width = Math.round(rate * 0.046),
    half = Math.round(rate * hop * 0.64)
  for (let i = 0; ; i++) {
    const start = Math.round(i * rate * hop)
    if (start + width > wave.length) break
    const center = start + Math.floor(width / 2)
    let energy = 0
    for (let k = center - half; k < center + half; k++) energy += wave[k] * wave[k]
    const rms = Math.sqrt(energy / (2 * half))
    frames.push({ time: i * hop, rms, options: [] })
  }
  const sorted = frames.map((f) => f.rms).sort((a, b) => a - b)
  const peak = sorted[Math.floor(sorted.length * 0.97)]
  if (!peak || peak < 0.0009) return null
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]
    if (f.rms < Math.max(0.00085, peak * 0.055)) continue
    f.options = periods(wave, Math.round(i * rate * hop), rate)
  }
  trace(frames)
  // Only bridge brief dropouts with energy, never fill a real rest.
  for (let i = 1; i < frames.length - 1; i++) {
    if (frames[i].pitch || frames[i].rms < peak * 0.09 || !frames[i - 1].pitch) continue
    const next = frames.slice(i + 1, i + 5).find((f) => f.pitch)
    if (next && Math.abs(next.pitch - frames[i - 1].pitch) < 1.8)
      frames[i].pitch = (next.pitch + frames[i - 1].pitch) / 2
  }
  const runs = []
  let run = []
  for (const f of frames) {
    if (!f.pitch) {
      run = []
      continue
    }
    if (!run.length) runs.push(run)
    run.push(f)
  }
  const track = [],
    notes = []
  let origin
  for (const voiced of runs) {
    if (voiced.length < 7) continue
    origin ??= voiced[0].time
    const smooth = voiced.map((f, i) => {
      const near = voiced.slice(Math.max(0, i - 2), i + 3)
      return {
        time: f.time - origin,
        pitch: median(near.map((n) => n.pitch)),
        level: clamp((median(near.map((n) => n.rms)) / peak) ** 0.56, 0.08, 1),
      }
    })
    track.push(smooth)
    notes.push(...split(smooth))
  }
  if (!notes.length) return null
  return { track, notes, origin: origin + 0.018, duration: notes.at(-1).end }
}

// Synthetic demonstration with unequal note lengths, a slide and a semitone.
// It passes through the very same microphone analysis as a real take.
export function examplePCM(rate, ornaments = false) {
  const pcm = new Float32Array(Math.ceil(2.82 * rate))
  // Three sustained targets with small, deliberate approach notes, suitable
  // for comparing detail settings against the six-note timing fixture.
  const events = ornaments
    ? [
        [0.08, 0.2, 59],
        [0.2, 0.6, 60],
        [0.6, 0.71, 61],
        [0.82, 0.93, 65],
        [0.93, 1.26, 64],
        [1.4, 1.51, 61],
        [1.51, 2.38, 62],
        [2.38, 2.5, 61],
      ]
    : [
        [0.08, 0.32, 58],
        [0.39, 0.54, 61],
        [0.59, 1.15, 65],
        [1.37, 1.6, 64],
        [1.65, 1.89, 65],
        [1.92, 2.65, 60],
      ]
  for (const [index, [a, b, note]] of events.entries()) {
    let phase = 0
    for (let i = Math.ceil(a * rate); i < b * rate; i++) {
      const t = i / rate - a
      const pitch = note - (index === 2 ? 1.6 : 0.16) * Math.exp(-t * 28) + 0.11 * Math.sin(30 * t)
      phase += (Math.PI * 2 * 440 * 2 ** ((pitch - 69) / 12)) / rate
      const volume = Math.min(1, t / 0.028, (b - a - t) / 0.043) * (0.22 + 0.03 * Math.sin(t * 7))
      pcm[i] = volume * (Math.sin(phase) + 0.36 * Math.sin(phase * 2) + 0.18 * Math.sin(phase * 3))
    }
  }
  return pcm
}
