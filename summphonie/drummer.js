import { drums, steps, empty, ideas, listen, loudness } from './beat.js?v=18'
import { rate as soundRate, load } from './sounds.js?v=18'
import { openMic, explain } from './input.js?v=18'

const names = { kick: 'Bumm', snare: 'Tschak', hat: 'Tss' }
const intro = 'Tippe auf die Felder oder mach den Beat mit Mund und Händen vor.'

// The window in which a beat is tapped or beatboxed. It plays all the time,
// so that every tap is heard at once.
export function drummer({ audio, complete, closed }) {
  const dialog = document.querySelector('#drummer')
  const $ = (s) => dialog.querySelector(s)
  const info = $('#beat-info'),
    record = $('#beat-record'),
    own = $('#beat-own'),
    apply = $('#beat-apply'),
    loop = $('#beat-loop')
  const seconds = 5
  let pattern = empty(),
    bpm = 100,
    noises = null,
    fromVoice = false,
    lastIdea = -1
  let ctx, bus, mic, timer, raf, buffers, take
  let version = 0,
    asking = false,
    playing = false,
    sources = []

  const cells = {}
  for (const drum of drums) {
    const line = document.createElement('div')
    line.className = 'beat-row'
    line.dataset.drum = drum
    const label = document.createElement('b')
    label.textContent = names[drum]
    line.append(label)
    cells[drum] = Array.from({ length: steps }, (_, s) => {
      const el = document.createElement('button')
      el.setAttribute('aria-label', `${names[drum]} ${s + 1}`)
      el.onclick = () => {
        pattern[drum][s] = !pattern[drum][s]
        show()
        if (pattern[drum][s] && !playing) hit(drum, ctx.currentTime, 1)
      }
      line.append(el)
      return el
    })
    $('#beat-grid').append(line)
  }
  const show = () => {
    for (const drum of drums) cells[drum].forEach((el, s) => el.setAttribute('aria-pressed', String(pattern[drum][s])))
    own.closest('label').hidden = !noises
    apply.disabled = !drums.some((d) => pattern[d].some(Boolean))
  }

  function hit(drum, when, vel) {
    if (!buffers) return
    const mine = own.checked && noises?.[drum]
    const source = ctx.createBufferSource()
    source.buffer = mine ? noises.buffers[drum] : buffers[drum]
    if (!source.buffer) return
    const gain = ctx.createGain()
    gain.gain.value = loudness[drum] * vel * 1.3
    source.connect(gain).connect(bus)
    source.start(when)
    sources.push(source)
    source.onended = () => (sources = sources.filter((s) => s !== source))
  }
  function quiet() {
    clearInterval(timer)
    cancelAnimationFrame(raf)
    for (const s of sources) s.stop()
    sources = []
    playing = false
    loop.textContent = 'Anhören'
    for (const el of dialog.querySelectorAll('.now')) el.classList.remove('now')
  }
  function start() {
    quiet()
    playing = true
    loop.textContent = 'Stopp'
    const begin = ctx.currentTime + 0.08
    const step = 30 / bpm
    let next = 0,
      shown = -1
    // A few steps ahead on the audio clock, timers only top it up.
    const plan = () => {
      while (begin + next * step < ctx.currentTime + 0.16) {
        for (const drum of drums)
          if (pattern[drum][next % steps]) hit(drum, Math.max(ctx.currentTime, begin + next * step), 1)
        next++
      }
    }
    plan()
    timer = setInterval(plan, 40)
    const tick = () => {
      const s = Math.floor((ctx.currentTime - begin) / step)
      if (s !== shown && s >= 0) {
        for (const drum of drums) {
          cells[drum][(((shown % steps) + steps) % steps)].classList.remove('now')
          cells[drum][s % steps].classList.add('now')
        }
        shown = s
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
  }
  function stop() {
    version++
    quiet()
    mic?.stop()
    mic = null
    take = null
    asking = false
    record.textContent = 'Beat vormachen'
    record.disabled = false
  }
  function exit() {
    stop()
    dialog.close()
    closed()
  }
  const toBuffer = (data) => {
    const buffer = ctx.createBuffer(1, data.length, soundRate)
    buffer.copyToChannel(data, 0)
    return buffer
  }

  function finish() {
    const { pcm, size, rate } = take
    stop()
    const result = listen(pcm.slice(0, size), rate)
    if (!result) {
      info.textContent = 'Ich habe keinen Beat gehört. Mach es etwas lauter, zum Beispiel „bumm tschak bumm bumm tschak“.'
      return
    }
    pattern = result.steps
    bpm = result.bpm
    fromVoice = true
    noises = { ...result.sounds, buffers: {} }
    for (const drum of drums) if (noises[drum]) noises.buffers[drum] = toBuffer(noises[drum])
    own.checked = true
    show()
    info.textContent = `Das ist dein Beat, Tempo ${bpm}. Tippe auf Felder, um ihn zu ändern.`
    start()
  }
  record.onclick = async () => {
    if (take) return take.size > take.rate * 0.6 ? finish() : undefined
    stop()
    const id = version
    const alive = () => id === version
    record.disabled = true
    record.textContent = 'Mikrofon wird aktiviert …'
    asking = true
    try {
      const opened = await openMic({
        audio,
        alive,
        receive: (samples) => {
          if (!take || !alive()) return
          const n = Math.min(take.pcm.length - take.size, samples.length)
          take.pcm.set(samples.subarray(0, n), take.size)
          take.size += n
          take.last = performance.now()
          record.textContent = 'Fertig · ' + Math.max(1, Math.ceil(seconds - take.size / take.rate)) + ' s'
          if (take.size === take.pcm.length) finish()
        },
      })
      if (!alive()) return opened.stop()
      asking = false
      mic = opened
      ctx = mic.ctx
      bus = mic.bus
      take = { pcm: new Float32Array(Math.round(seconds * ctx.sampleRate)), size: 0, rate: ctx.sampleRate, last: performance.now() }
      record.disabled = false
      record.textContent = 'Fertig · ' + seconds + ' s'
      info.textContent = 'Los! Mach „bumm tschak“, klatsch oder klopf auf den Tisch.'
      const own = take
      timer = setInterval(() => {
        if (take !== own || performance.now() - own.last < 1500) return
        if (own.size > own.rate * 0.8) finish()
        else {
          stop()
          info.textContent = 'Das Mikrofon liefert keinen Ton. Versuch es noch einmal.'
        }
      }, 300)
    } catch (error) {
      if (!alive()) return
      const [heading, text] = await explain(error)
      if (!alive()) return
      stop()
      info.textContent = heading + '. ' + text
    }
  }
  loop.onclick = () => (playing ? quiet() : start())
  own.onchange = () => {}
  $('#beat-idea').onclick = () => {
    if (take || asking) return
    let next
    do next = Math.floor(Math.random() * ideas.length)
    while (next === lastIdea)
    lastIdea = next
    pattern = structuredClone(ideas[next])
    show()
    start()
  }
  $('#beat-clear').onclick = () => {
    pattern = empty()
    show()
  }
  $('#beat-auto').onclick = () => {
    stop()
    dialog.close()
    complete(null)
  }
  apply.onclick = () => {
    stop()
    dialog.close()
    const mine = own.checked && noises
    const sounds = mine ? Object.fromEntries(drums.filter((d) => noises[d]).map((d) => [d, noises[d]])) : null
    complete({ steps: structuredClone(pattern), sounds, bpm: fromVoice ? bpm : null })
    fromVoice = false
  }
  $('#beat-exit').onclick = exit
  dialog.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open && !asking) exit()
  })
  window.addEventListener('pagehide', () => {
    if (dialog.open) exit()
  })

  const open = async (options) => {
    stop()
    const id = version
    bpm = options.bpm
    fromVoice = false
    if (options.beat) pattern = structuredClone(options.beat.steps)
    else if (!drums.some((d) => pattern[d].some(Boolean))) pattern = structuredClone(ideas[0])
    $('#beat-auto').hidden = !options.beat
    info.textContent = intro
    show()
    dialog.showModal()
    try {
      const nodes = await audio()
      const { drums: kit } = await load(['drums'])
      if (id !== version) return
      ctx = nodes.ctx
      bus = nodes.bus
      buffers = Object.fromEntries(drums.map((d) => [d, kit && toBuffer(kit.samples[kit.names.indexOf(d)])]))
    } catch {
      if (id === version) info.textContent = 'Der Browser konnte die Trommeln nicht starten.'
    }
  }
  // Throw away what was recorded here.
  const forget = () => {
    stop()
    noises = null
    own.checked = false
    show()
  }
  return { open, forget }
}
