const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const failure = (name) => Object.assign(new Error(name), { name })

// Safari may leave resume() pending for ever, for example after a phone call
// or while another app holds the audio session. Never wait for it alone.
export async function wake(ctx, patience = 1500) {
  if (ctx.state !== 'running') {
    await Promise.race([Promise.resolve(ctx.resume()).catch(() => {}), wait(patience)])
  }
  return ctx.state === 'running'
}

// iPhones play a web page like a ring tone: silent when the switch at the side
// is off. As "playback" it is heard like music. The microphone needs another
// category, and a playback session would refuse it.
let recording = false
export function session(on = recording) {
  recording = on
  try {
    if (!navigator.audioSession) return
    // Passing through "auto" wakes a session that was interrupted meanwhile.
    if (!on) navigator.audioSession.type = 'auto'
    navigator.audioSession.type = on ? 'play-and-record' : 'playback'
  } catch {
    // Older browsers decide for themselves.
  }
}

// After a call or a recording a context can claim to run while its clock
// stands still. Then nothing is heard.
export async function ticking(ctx, patience = 1500) {
  const from = ctx.currentTime
  for (let waited = 0; waited < patience; waited += 20) {
    if (ctx.currentTime > from) return true
    await wait(20)
  }
  return ctx.currentTime > from
}

async function request(echo) {
  if (!navigator.mediaDevices?.getUserMedia) throw failure('Unsupported')
  const wish = {
    audio: { channelCount: 1, autoGainControl: true, noiseSuppression: false, echoCancellation: echo },
  }
  try {
    return await navigator.mediaDevices.getUserMedia(wish)
  } catch (error) {
    // A refusal is final. Anything else gets a second chance: the device can
    // still be busy with the previous take, or dislike one of the settings.
    if (['NotAllowedError', 'SecurityError', 'NotFoundError'].includes(error.name)) throw error
    await wait(350)
    return navigator.mediaDevices.getUserMedia({ audio: true })
  }
}

const modules = new WeakMap()
async function connect(ctx, stream, receive) {
  if (ctx.audioWorklet && !modules.has(ctx)) {
    const loaded = ctx.audioWorklet.addModule('capture.js?v=14').then(
      () => true,
      () => false,
    )
    modules.set(ctx, Promise.race([loaded, wait(2500).then(() => false)]))
  }
  const worklet = await modules.get(ctx)
  const input = ctx.createMediaStreamSource(stream)
  let node
  if (worklet) {
    node = new AudioWorkletNode(ctx, 'capture')
    node.port.onmessage = ({ data }) => receive(data.samples, data.time)
  } else {
    node = ctx.createScriptProcessor(1024, 1, 1)
    node.onaudioprocess = (e) =>
      receive(new Float32Array(e.inputBuffer.getChannelData(0)), ctx.currentTime - e.inputBuffer.duration)
  }
  input.connect(node).connect(ctx.destination)
  return { input, node }
}

// Open the microphone and return only when it delivers sound. Call this
// directly from the tap: the permission question comes first, before anything
// else is awaited. `audio` gives the running audio context, or with a sample
// rate a fresh one. `alive` tells whether somebody is still waiting.
export async function openMic({ audio, receive, alive, echo = false, patience = 1600 }) {
  session(true)
  const asking = request(echo).catch((error) => {
    session(false)
    throw error
  })
  const warm = audio().catch(() => null)
  const stream = await asking
  const track = stream.getAudioTracks()[0]
  let nodes
  const release = () => {
    nodes?.input.disconnect()
    nodes?.node.disconnect()
    nodes = null
  }
  const stop = () => {
    release()
    stream.getTracks().forEach((t) => t.stop())
    session(false)
  }
  try {
    // The second round uses a context that is built after the microphone went
    // on. It has the sample rate of the device that is in use now, which may
    // be a headset.
    for (const fresh of [false, true]) {
      if (!alive()) throw failure('Cancelled')
      const out = fresh ? await audio({ rate: track?.getSettings?.().sampleRate }) : await warm
      if (!out || !(await wake(out.ctx))) continue
      let sounding
      const heard = new Promise((done) => (sounding = done))
      let open = false
      try {
        nodes = await connect(out.ctx, stream, (samples, time) => {
          // A microphone that is still off delivers exact zeros.
          if (!open && samples.some((x) => x !== 0)) {
            open = true
            sounding(true)
          }
          if (open) receive(samples, time)
        })
      } catch {
        continue
      }
      if (await Promise.race([heard, wait(patience).then(() => false)])) {
        if (!alive()) throw failure('Cancelled')
        return { ...out, stop, track }
      }
      release()
    }
    throw failure('Silent')
  } catch (error) {
    stop()
    throw error
  }
}

// What went wrong, and what helps, as [heading, sentence].
export async function explain(error) {
  if (error.name === 'Unsupported') {
    return window.isSecureContext
      ? ['Kein Zugriff', 'Dieser Browser gibt das Mikrofon nicht frei. Öffne die Seite in Safari oder Chrome.']
      : ['Mikrofon fehlt', 'Öffne die Seite über HTTPS in Safari oder Chrome.']
  }
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
    if (/system/i.test(error.message))
      return [
        'Mikrofon gesperrt',
        'Dein Gerät erlaubt dem Browser kein Mikrofon. Schalte es in den Systemeinstellungen beim Datenschutz frei.',
      ]
    const state = await navigator.permissions
      ?.query({ name: 'microphone' })
      .then((p) => p.state)
      .catch(() => null)
    return state === 'prompt'
      ? ['Noch keine Freigabe', 'Tippe noch einmal und wähle dann „Erlauben“.']
      : [
          'Mikrofon gesperrt',
          'Tippe auf das Symbol links in der Adresszeile, erlaube das Mikrofon und lade die Seite neu.',
        ]
  }
  if (error.name === 'NotFoundError') return ['Kein Mikrofon', 'Schließ ein Mikrofon an und versuch es noch einmal.']
  if (error.name === 'Silent')
    return [
      'Das Mikrofon ist stumm',
      'Es kommt kein Ton an. Schließ andere Apps, die es benutzen, oder nimm das Headset ab.',
    ]
  return ['Mikrofon belegt', 'Eine andere App benutzt es gerade. Schließ sie und versuch es noch einmal.']
}

// Copy only the overlap with the requested recording interval. This keeps
// count-in samples out and late UI message delivery cannot move the downbeat.
export function captureWindow(buffer, block, offset) {
  const first = Math.max(0, -offset),
    last = Math.min(block.length, buffer.length - offset)
  if (last > first) buffer.set(block.subarray(first, last), offset + first)
  return offset + block.length >= buffer.length
}
