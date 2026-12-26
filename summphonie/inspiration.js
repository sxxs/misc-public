import { guideAudio } from './variations.js'
import { connectMic, captureWindow } from './input.js'

const progressions = [
  { root: 0, minor: false },
  { root: 9, minor: true },
  { root: 7, minor: false },
  { root: 2, minor: true },
]

export function inspiration({ audio, complete, closed }) {
  const dialog = document.querySelector('#jam')
  const $ = (s) => dialog.querySelector(s)
  const controls = $('fieldset'),
    record = $('#join'),
    info = $('#jam-info')
  const dots = [...dialog.querySelectorAll('.pulses i')]
  const chordNodes = [...dialog.querySelectorAll('.loop b')]
  let ctx,
    bus,
    stream,
    connection,
    source,
    raf,
    timeout,
    guide,
    sound,
    bpm,
    version = 0

  function stop() {
    ++version
    cancelAnimationFrame(raf)
    clearTimeout(timeout)
    if (source) {
      source.stop()
      source.disconnect()
      source = null
    }
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    connection?.input.disconnect()
    connection?.node.disconnect()
    connection = null
  }
  function exit() {
    stop()
    dialog.close()
    closed()
  }
  $('#exit').onclick = exit
  dialog.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  const visible = () => {
    if (document.hidden && dialog.open) exit()
  }
  document.addEventListener('visibilitychange', visible)
  window.addEventListener('pagehide', visible)

  function setBeat(index) {
    dots.forEach((dot, i) => dot.classList.toggle('on', i === ((index % 4) + 4) % 4))
    chordNodes.forEach((el, i) => el.classList.toggle('on', index >= 0 && i === Math.floor(index / 2)))
  }
  function playBuffer(buffer, start, loop) {
    source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = loop
    source.connect(bus)
    source.start(start)
  }
  function preview(message) {
    stop()
    controls.disabled = false
    record.disabled = false
    record.textContent = 'Dazu summen'
    $('#jam-title').textContent = 'Inspiration'
    info.textContent = message || 'Hör erst mal zu. Nach vier Klicks summst du zwei Takte mit.'
    $('#jam-bpm').textContent = bpm + ' BPM'
    $('#slower').disabled = bpm <= 75
    $('#faster').disabled = bpm >= 135
    guide = { ...progressions[$('#progression').selectedIndex], beat: 60 / bpm }
    sound = guideAudio(guide, $('#jam-style').value)
    sound.band.changes.forEach((c, i) => (chordNodes[i].textContent = c.label))
    const buffer = ctx.createBuffer(1, sound.samples.length, sound.rate)
    buffer.copyToChannel(sound.samples, 0)
    const start = ctx.currentTime + 0.03
    playBuffer(buffer, start, true)
    let last
    function tick() {
      const beat = Math.floor(
        ((Math.max(0, ctx.currentTime - start) % buffer.duration) * 8) / buffer.duration,
      )
      if (beat !== last) {
        setBeat(beat)
        last = beat
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
  }
  for (const s of ['#progression', '#jam-style']) $(s).onchange = () => preview()
  $('#slower').onclick = () => {
    bpm = Math.max(75, bpm - 5)
    preview()
  }
  $('#faster').onclick = () => {
    bpm = Math.min(135, bpm + 5)
    preview()
  }
  record.onclick = async () => {
    stop()
    const id = version
    controls.disabled = true
    record.disabled = true
    record.textContent = 'Mikrofon wird aktiviert …'
    info.textContent = 'Erlaube den Mikrofonzugriff.'
    try {
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: true,
        },
      })
      if (id !== version) {
        mic.getTracks().forEach((t) => t.stop())
        return
      }
      stream = mic
      await ctx.resume()
      if (id !== version) return
      const { beat } = guide
      const pcm = new Float32Array(Math.round(8 * beat * ctx.sampleRate))
      let captureAt
      function finish() {
        if (id !== version) return
        const options = { bpm, style: $('#jam-style').value }
        stop()
        dialog.close()
        complete(pcm, guide, options)
      }
      const nodes = await connectMic(ctx, mic, (samples, time) => {
        if (id !== version || captureAt === undefined) return
        const offset = Math.round((time - captureAt) * ctx.sampleRate)
        if (captureWindow(pcm, samples, offset)) finish()
      })
      if (id !== version) {
        nodes.input.disconnect()
        nodes.node.disconnect()
        return
      }
      connection = nodes
      // Render all four clicks and the backing together. UI timers are used
      // only for the lights and a watchdog if the audio input stops.
      const countFrames = Math.round(4 * beat * sound.rate)
      const buffer = ctx.createBuffer(1, countFrames + sound.samples.length, sound.rate)
      const channel = buffer.getChannelData(0)
      channel.set(sound.samples, countFrames)
      for (let i = 0; i < 4; i++) {
        const at = Math.round(i * beat * sound.rate)
        for (let j = 0; j < sound.rate * 0.08; j++) {
          const t = j / sound.rate
          channel[at + j] = 0.35 * Math.sin(2 * Math.PI * (i ? 810 : 1215) * t) * Math.exp(-60 * t)
        }
      }
      const start = ctx.currentTime + 0.12
      const latency = Math.min(0.18, (ctx.outputLatency || 0) + (ctx.baseLatency || 0))
      captureAt = start + countFrames / sound.rate + latency
      playBuffer(buffer, start, false)
      let last
      function tick() {
        const pos = Math.floor((ctx.currentTime - captureAt) / beat)
        const step = Math.max(-4, Math.min(7, pos))
        if (step !== last) {
          setBeat(step)
          $('#jam-title').textContent = step < 0 ? 'Gleich geht’s los!' : 'Jetzt summen!'
          info.textContent =
            step < 0
              ? 'Nach dem vierten Klick geht es los.'
              : 'Die Aufnahme endet nach dem vierten Akkord.'
          record.textContent =
            step < 0 ? 'Einzählen · ' + (step + 5) + ' / 4' : 'Aufnahme · ' + (step + 1) + ' / 8'
          last = step
        }
        raf = requestAnimationFrame(tick)
      }
      tick()
      timeout = setTimeout(finish, (captureAt + beat * 8 - ctx.currentTime + 1) * 1000)
    } catch (error) {
      if (id === version)
        preview(
          error.name === 'NotAllowedError'
            ? 'Mikrofon gesperrt. Erlaube den Zugriff im Browser.'
            : 'Mikrofon nicht verfügbar. Du kannst weiter zuhören.',
        )
    }
  }
  return async (options) => {
    const id = ++version
    controls.disabled = true
    record.disabled = true
    dialog.showModal()
    try {
      const audioNodes = await audio()
      if (id !== version) return
      ctx = audioNodes.ctx
      bus = audioNodes.bus
      bpm = options.bpm
      $('#jam-style').value = options.style
      $('#progression').selectedIndex = options.mode === 'minor' ? 1 : 0
      preview()
    } catch {
      if (id === version) info.textContent = 'Der Browser konnte die Begleitung nicht starten.'
    }
  }
}
