let setup
export async function connectMic(ctx, stream, receive) {
  if (ctx.audioWorklet) {
    setup ??= ctx.audioWorklet.addModule('capture.js').then(
      () => true,
      () => false,
    )
  }
  const input = ctx.createMediaStreamSource(stream)
  let node
  if (await setup) {
    node = new AudioWorkletNode(ctx, 'capture')
    node.port.onmessage = ({ data }) => receive(data.samples, data.time)
  } else {
    node = ctx.createScriptProcessor(1024, 1, 1)
    node.onaudioprocess = (e) =>
      receive(e.inputBuffer.getChannelData(0), ctx.currentTime - e.inputBuffer.duration)
  }
  input.connect(node).connect(ctx.destination)
  return { input, node }
}

// Copy only the overlap with the requested recording interval. This keeps
// count-in samples out and late UI message delivery cannot move the downbeat.
export function captureWindow(buffer, block, offset) {
  const first = Math.max(0, -offset),
    last = Math.min(block.length, buffer.length - offset)
  if (last > first) buffer.set(block.subarray(first, last), offset + first)
  return offset + block.length >= buffer.length
}
