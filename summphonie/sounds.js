import { table } from './sounds/table.js?v=10'

export const rate = 32000
const clickAt = 0.1

// Cut one row of recorded notes into samples. Works on plain numbers, so that
// the tests can use it without a browser.
export function cut(name, pcm) {
  const { notes, names, slot, held, sustained } = table[name]
  // The click tells how much the decoder shifted the recording.
  let click = 0
  for (let i = 0; i < 0.3 * rate; i++) if (Math.abs(pcm[i]) > Math.abs(pcm[click])) click = i
  const shift = Math.abs(pcm[click]) > 0.02 ? click - clickAt * rate : 0
  const samples = (notes ?? names).map((_, i) => {
    const from = Math.max(0, Math.round((0.5 + i * slot) * rate + shift - 0.004 * rate))
    const raw = pcm.slice(from, from + Math.round((slot - 0.02) * rate))
    let peak = 0
    for (const x of raw) peak = Math.max(peak, Math.abs(x))
    let start = 0
    while (start < raw.length - 1 && Math.abs(raw[start]) < peak * 0.012) start++
    const data = raw.slice(Math.max(0, start - 24), start + Math.round(held * rate))
    // Equal loudness for all notes of an instrument, drums keep their peak.
    let sum = 0
    const body = Math.min(data.length, Math.round(0.45 * rate))
    for (let k = 0; k < body; k++) sum += data[k] * data[k]
    const gain = names ? 0.5 / (peak || 1) : 0.11 / (Math.sqrt(sum / body) || 1)
    const fade = Math.min(data.length, Math.round(0.06 * rate))
    for (let k = 0; k < data.length; k++) data[k] *= gain
    for (let k = 0; k < fade; k++) data[data.length - 1 - k] *= k / fade
    return data
  })
  return { notes, names, sustained, samples }
}

const loaded = new Map()
async function fetchOne(name) {
  const response = await fetch('sounds/' + name + '.mp3')
  if (!response.ok) throw new Error(name)
  const offline = new OfflineAudioContext(1, 1, rate)
  const buffer = await offline.decodeAudioData(await response.arrayBuffer())
  return cut(name, buffer.getChannelData(0))
}

// Instruments that do not arrive are left out, the renderer replaces them by
// a synthetic tone. Music without a violin is better than no music.
export async function load(names) {
  const bank = {}
  await Promise.all(
    // Synthesizers have no recording.
    [...new Set(names)].filter((name) => table[name]).map(async (name) => {
      if (!loaded.has(name)) loaded.set(name, fetchOne(name))
      try {
        bank[name] = await loaded.get(name)
      } catch {
        loaded.delete(name)
      }
    }),
  )
  return bank
}
