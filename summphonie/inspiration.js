import { guideAudio } from './variations.js?v=11'
import { players } from './band.js?v=11'
import { load } from './sounds.js?v=11'
import { openMic, explain, captureWindow } from './input.js?v=11'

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
    mic,
    asking = false,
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
    mic?.stop()
    mic = null
    asking = false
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
  document.addEventListener('visibilitychange', () => {
    // The question for the microphone may itself cover the page.
    if (document.hidden && dialog.open && !asking) exit()
  })
  window.addEventListener('pagehide', () => {
    if (dialog.open) exit()
  })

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
  async function preview(message) {
    stop()
    const id = version
    const style = $('#jam-style').value
    record.disabled = true
    const bank = await load(players[style])
    if (id !== version) return
    controls.disabled = false
    record.disabled = false
    record.textContent = 'Dazu summen'
    $('#jam-title').textContent = 'Inspiration'
    info.textContent = message || 'Hör erst mal zu. Nach vier Klicks summst du zwei Takte mit.'
    $('#jam-bpm').textContent = bpm + ' BPM'
    $('#slower').disabled = bpm <= 75
    $('#faster').disabled = bpm >= 135
    guide = { ...progressions[$('#progression').selectedIndex], beat: 60 / bpm }
    sound = guideAudio(guide, style, bank)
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
    asking = true
    const alive = () => id === version
    let pcm, captureAt
    function finish() {
      if (!alive()) return
      const options = { bpm, style: $('#jam-style').value }
      const take = { pcm, rate: ctx.sampleRate }
      stop()
      dialog.close()
      complete(take, guide, options)
    }
    try {
      const opened = await openMic({
        audio,
        echo: true,
        alive,
        receive: (samples, time) => {
          if (!alive() || captureAt === undefined) return
          if (captureWindow(pcm, samples, Math.round((time - captureAt) * ctx.sampleRate))) finish()
        },
      })
      if (!alive()) return opened.stop()
      asking = false
      mic = opened
      ctx = mic.ctx
      bus = mic.bus
      const { beat } = guide
      pcm = new Float32Array(Math.round(8 * beat * ctx.sampleRate))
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
      if (!alive()) return
      const [heading, text] = await explain(error)
      if (alive()) preview(heading + '. ' + text)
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
