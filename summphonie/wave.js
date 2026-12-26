// Stereo WAV file with 16 bits per sample.
export function asWave(buffer) {
  const data = new ArrayBuffer(44 + buffer.length * 4)
  const view = new DataView(data)
  const put = (offset, string) =>
    [...string].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  put(0, 'RIFF')
  view.setUint32(4, data.byteLength - 8, true)
  put(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  put(36, 'data')
  view.setUint32(40, data.byteLength - 44, true)
  for (let c = 0; c < 2; c++) {
    const channel = buffer.getChannelData(c)
    for (let i = 0; i < channel.length; i++) view.setInt16(44 + 4 * i + c * 2, channel[i] * 32767, true)
  }
  return new Blob([data], { type: 'audio/wav' })
}
