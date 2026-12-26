// The recorded instruments without a browser. Needs ffmpeg.
import { execFileSync } from 'node:child_process'
import { cut, rate } from '../sounds.js'

export function bankFor(names) {
  const bank = {}
  for (const name of names) {
    const file = new URL('../sounds/' + name + '.mp3', import.meta.url).pathname
    const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1e9 })
    bank[name] = cut(name, new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)))
  }
  return bank
}
