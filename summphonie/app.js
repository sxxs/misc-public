import { openMic, explain, wake } from './input.js'
import { inspiration } from './inspiration.js'
import { defaults, interpret } from './interpret.js'
import { paint } from './artwork.js?v=3'
import { worlds, asWave } from './orchestra.js'
import { examplePCM } from './contour.js'
import { guideKey } from './harmony.js'
import { instruments } from './variations.js'
import { load } from './sounds.js'

const $ = (selector) => document.querySelector(selector)
paint(worlds.map((w) => w.name))
const cards = [...document.querySelectorAll('.card')]
const bars = [...document.querySelectorAll('.bars i')]
const singer = $('.singer:not(.second)')
const partner = $('.singer.second')
const primary = $('#primary'),
  secondary = $('#secondary')
const help = $('#help-dialog')
const limit = 5
const variants = [...document.querySelectorAll('.switch button')]
const descriptions = [
  'Fünftonskala mit festem Takt.',
  $('#method').textContent,
  'Zwei Themen antworten sich.',
]
let variant = 2
let recordings = []
let available = [false, true, true, true]
const cache = new Map()
const settings = $('#settings')
const genres = [...document.querySelectorAll('.genres button')]
let options = { ...defaults }
let committedOptions = options
let details = { counts: [], changes: [], keys: [] }
const pitchLabels = ['Sehr grob', 'Grob', 'Mittel', 'Fein', 'Alle Details']
const lengthLabels = ['2 Längen', '4 Längen', 'Leicht gerastert', 'Fast frei', 'Original']
function getKey(scene, number) {
  return JSON.stringify([scene, number, number === 1 ? null : options])
}
function updateSliders() {
  for (const [id, labels] of [
    ['pitch', pitchLabels],
    ['timing', lengthLabels],
  ]) {
    const range = $('#' + id)
    const label =
      id === 'timing' && options.sync
        ? ['Viertel', 'Betonte Viertel', 'Achtel', 'Sechzehntel', 'Sehr fein'][range.value]
        : labels[range.value]
    range.setAttribute('aria-valuetext', label)
    range.style.setProperty('--percentage', Number(range.value) * 25 + '%')
    $('#' + id + 'Text').textContent = label
  }
}
// Notes as bars in the picture. `voices` holds one or two lists of notes
// with `at`, `end` and `pitch`.
function draw(voices, from, to) {
  $('.roll')?.remove()
  const all = voices.flat()
  if (!all.length) return []
  const low = Math.min(...all.map((n) => n.pitch)),
    high = Math.max(...all.map((n) => n.pitch))
  const chart = document.createElement('span')
  chart.className = 'roll' + (high - low > 12 || all.length > 14 ? ' dense' : '')
  const bars = voices.flatMap((notes, voice) =>
    notes.map((n) => {
      const el = document.createElement('i')
      el.className = voice ? 'other' : n.own ? '' : 'new'
      el.style.left = ((n.at - from) / (to - from)) * 100 + '%'
      el.style.width = 'max(3px, calc(' + ((n.end - n.at) / (to - from)) * 100 + '% - 2px))'
      el.style.top = 50 + (50 * (high + low - 2 * n.pitch)) / Math.max(5, high - low) + '%'
      chart.append(el)
      return { el, voice, at: n.at, end: n.end }
    }),
  )
  $('.stage').append(chart)
  return bars
}
function method(choice = options) {
  const el = $('#method')
  $('.roll')?.remove()
  perch(singer, null)
  perch(partner, null)
  const count = details.counts.reduce((sum, n) => sum + n, 0)
  if (variant === 1 || !parts.length) {
    el.textContent =
      (count ? count + (count === 1 ? ' Ton · ' : ' Töne · ') : '') + descriptions[variant - 1]
    return
  }
  const phrases = parts.map((p, i) =>
    interpret(p.analysis, { ...choice, key: details.keys[i] && guideKey(details.keys[i]) }),
  )
  let offset = 0
  const notes = phrases.flatMap((phrase) => {
    const moved = phrase.notes.map((n) => ({ at: offset + n.start, end: offset + n.end, pitch: n.pitch, own: true }))
    offset += phrase.duration + 0.22
    return moved
  })
  const bars = draw([notes], 0, offset - 0.22)
  if (bars.length) perch(singer, bars[0].el)
  el.textContent = notes.length + (notes.length === 1 ? ' Ton · ' : ' Töne · ') + descriptions[variant - 1]
}
// The bird sits on the note that sounds, or beside the wave.
function perch(bird, note) {
  bird.classList.toggle('perched', !!note)
  if (bird === partner) bird.hidden = !note
  bird.style.left = note ? `clamp(22px, calc(${note.style.left} + 14px), calc(100% - 30px))` : ''
  bird.style.top = note ? `calc(var(--head) + (100% - var(--head)) * ${parseFloat(note.style.top) / 100})` : ''
}
// While the music plays, the picture shows the section that sounds. Every
// voice has its own bird. The classic variant has no notes to show.
let pages = []
let page = null
let sheet = []
function follow(time) {
  const next = pages.findLast((p) => p.from <= time + 0.02) ?? pages[0]
  if (!next) return
  if (next !== page) {
    page = next
    sheet = draw([page.lead, page.second], page.from, page.to)
    // Whoever begins later waits at the first note.
    for (const [voice, bird] of [singer, partner].entries())
      perch(bird, sheet.find((n) => n.voice === voice)?.el)
    singer.hidden = !page.lead.length
  }
  for (const n of sheet) {
    const on = time >= n.at - 0.02 && time < n.end
    if (on && !n.on) perch(n.voice ? partner : singer, n.el)
    if (on !== !!n.on) n.el.classList.toggle('on', (n.on = on))
  }
}
let shown = null
function chords(section = 0, now = -1) {
  const target = $('#changes')
  const steps = details.changes.filter((c) => c.section === section)
  if (shown !== section) {
    shown = section
    target.replaceChildren()
    const part = steps[0]?.index ?? 0
    const minor = details.keys[part]?.minor ?? options.mode === 'minor'
    const names = steps.map((c) => c.label)
    // A loop that comes twice is shown once.
    const half = names.length / 2
    if (names.length > 4 && names.slice(0, half).join() === names.slice(half).join()) names.length = half
    const labels = steps.length
      ? names
      : options.four
        ? minor
          ? ['i', 'VI', 'III', 'VII']
          : ['I', 'V', 'vi', 'IV']
        : []
    for (const text of labels) {
      const el = document.createElement('span')
      el.textContent = text
      target.append(el)
    }
    if (labels.length) {
      const source = document.createElement('small')
      source.textContent = parts[part]?.analysis?.guide
        ? 'Inspiration'
        : options.four
          ? 'Popfolge'
          : 'Automatisch'
      target.append(source)
    }
    if (!labels.length) target.textContent = 'Akkorde passend zur Melodie'
  }
  const chips = target.querySelectorAll('span')
  const active = steps.findLastIndex((c) => c.at <= now)
  chips.forEach((el, i) => el.classList.toggle('on', active >= 0 && i === active % chips.length))
}
function showSettings() {
  document.body.dataset.genre = variant === 1 ? '' : options.style
  $('#pitch').value = options.pitch
  $('#timing').value = options.timing
  $('#mode').value = options.mode
  const guided = parts.length > 0 && parts.every((p) => p.analysis?.guide) && variant !== 1
  $('#four').disabled = guided
  $('#mode').disabled = guided
  if (guided) $('#mode').value = parts[0].analysis.guide.minor ? 'minor' : 'major'
  $('#four').checked = guided || options.four
  $('#four-label').textContent = guided ? 'Mitspielakkorde' : 'Vier Pop-Akkorde'
  $('#autoTune').checked = options.autoTune
  $('#sync').checked = options.sync
  $('#bpm').value = options.bpm
  $('#bpm').disabled = !options.sync && !parts.some((p) => p.analysis?.guide)
  $('#timing-label').textContent = options.sync ? 'Rhythmusraster' : 'Notenlängen'
  $('#timingHint').innerHTML = options.sync
    ? '<span>Einfach</span><span>Feine Schritte</span>'
    : '<span>Kurz oder lang</span><span>Wie gesummt</span>'
  genres.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.style === options.style)))
  updateSliders()
  shown = null
  chords()
  method()
}
function adjust(patch) {
  options = { ...options, ...patch }
  showSettings()
  if (parts.length) compose(parts, example, null)
  else committedOptions = options
}
for (const id of ['pitch', 'timing']) {
  const slider = $('#' + id)
  slider.oninput = () => {
    updateSliders()
    if (parts.length && variant !== 1) method({ ...options, [id]: +slider.value })
  }
  slider.onchange = () => adjust({ [id]: +slider.value })
}
$('#mode').onchange = (e) => adjust({ mode: e.target.value })
$('#sync').onchange = (e) => adjust({ sync: e.target.checked })
$('#autoTune').onchange = (e) => adjust({ autoTune: e.target.checked })
$('#bpm').onchange = (e) => adjust({ bpm: +e.target.value })
$('#four').onchange = (e) => adjust({ four: e.target.checked })
$('#restore').onclick = () => adjust(defaults)
genres.forEach((el) => (el.onclick = () => adjust({ style: el.dataset.style })))

function select(number, scene) {
  variant = number
  world = scene
  setting()
  cards.forEach((card, i) => card.setAttribute('aria-pressed', String(i === world)))
  variants.forEach((el, i) => {
    el.setAttribute('aria-pressed', String(i + 1 === variant))
    el.classList.toggle('unavailable', !available[i + 1])
  })
  showSettings()
}

// The bar of the browser takes the colour of the sky.
function setting() {
  document.body.dataset.world = world
  $('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--sky').trim()
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', setting)

let world = 0,
  state = 'home',
  muted = false,
  example = false,
  parts = [],
  audioBuffer
let ctx, master, meter, source, frame, worker, microphone, recording, timeout
setting()
showSettings()
let session = 0
let capturing = false

const locations = ['im Zauberwald', 'am Sonnenstrand', 'in der Sternennacht', 'im Wolkenschloss']
const initial = [$('h1').textContent, $('.intro p').textContent]
const title = (heading, detail) => {
  $('h1').textContent = heading
  $('.intro p').textContent = detail
}
function button(el, label, icon) {
  el.querySelector('span').textContent = label
  el.querySelector('use').setAttribute('href', '#' + icon)
}
function update(next, message) {
  state = next
  document.body.dataset.state = next
  const playing = state === 'playing' || state === 'reference',
    recordingNow = state === 'recording'
  const busy = ['permission', 'working'].includes(next)
  const ready = state === 'ready' || state === 'home'
  document.body.classList.toggle('active', playing || recordingNow)
  document.body.classList.toggle('listening', recordingNow)
  // Keep the sliders focused for keyboard users during a re-render.
  const adjusting = state === 'working' && parts.length && options !== committedOptions && !capturing
  settings.disabled = (busy && !adjusting) || recordingNow || variant === 1
  $('#restore').disabled = settings.disabled
  $('#locked').hidden = variant !== 1
  if (!playing || state === 'reference') chords()
  primary.disabled = busy
  $('#inspire').hidden = !ready || parts.length >= 4 || variant === 1
  $('#inspire').classList.toggle('extra', !!parts.length)
  $('#original').hidden = !recordings.length || busy || recordingNow
  button(
    $('#original'),
    state === 'reference' ? 'Zur Musik' : 'Original',
    state === 'reference' ? 'again' : 'play',
  )
  for (const [i, el] of variants.entries()) el.disabled = busy || recordingNow || !available[i + 1]
  $('#save').hidden = !ready || !audioBuffer
  $('#reset').hidden = !ready || !parts.length || example || parts.length >= 4
  secondary.disabled = state === 'working'
  secondary.style.visibility = state === 'working' ? 'hidden' : ''
  $('#how').disabled = recordingNow || busy
  for (const card of cards) card.disabled = recordingNow || state === 'permission' || state === 'working'
  primary.style.setProperty('--progress', 0)
  switch (state) {
    case 'permission':
      title('Mikrofon erlauben', 'Gib dein Mikrofon frei, damit ich dich hören kann.')
      button(primary, 'Warte auf Mikrofon', 'mic')
      button(secondary, 'Abbrechen', 'close')
      break
    case 'recording':
      title('Ich höre zu!', 'Summ ein paar Töne oder sing „da da da“.')
      button(primary, 'Fertig · 5 s', 'stop')
      button(secondary, 'Abbrechen', 'close')
      break
    case 'working':
      title('Einen Moment …', 'Deine Melodie entsteht.')
      button(primary, 'Komponiere …', 'mic')
      break
    case 'reference':
    case 'playing':
      title(example ? 'Das Beispiel' : 'Dein Motiv', worlds[world].name + ' spielt die ersten Töne.')
      button(primary, 'Stopp', 'stop')
      button(
        secondary,
        example ? 'Selbst summen' : parts.length < 4 ? 'Weitersummen' : 'Neu anfangen',
        parts.length < 4 ? 'mic' : 'again',
      )
      break
    default:
      if (!parts.length) {
        title(...initial)
        button(primary, 'Aufnahme starten', 'mic')
        button(secondary, 'Beispiel anhören', 'play')
      } else if (example) {
        title('Jetzt bist du dran!', 'Vergleiche die Varianten oder summ selbst.')
        button(primary, 'Selbst summen', 'mic')
        button(secondary, 'Nochmal anhören', 'play')
      } else {
        title(
          'Deine Summphonie',
          parts.length < 4
            ? 'Vergleiche die Varianten oder summ weiter.'
            : 'Vier Teile sind fertig. Speichere dein Stück oder starte neu.',
        )
        button(primary, 'Nochmal anhören', 'play')
        button(
          secondary,
          parts.length < 4 ? 'Weitersummen' : 'Neu anfangen',
          parts.length < 4 ? 'mic' : 'again',
        )
      }
      if (message) title(...message)
  }
}
function idle(message) {
  capturing = false
  if (options !== committedOptions) {
    options = committedOptions
    showSettings()
  }
  update(parts.length ? 'ready' : 'home', message)
}
function silence() {
  if (page) {
    page = null
    sheet = []
    singer.hidden = false
    method()
  }
  session++
  clearTimeout(timeout)
  cancelAnimationFrame(frame)
  worker?.terminate()
  worker = null
  if (source) {
    source.onended = null
    source.stop()
    source.disconnect()
    source = null
  }
  microphone?.stop()
  microphone = null
  recording = null
  for (const bar of bars) bar.style.removeProperty('transform')
}
function reset() {
  silence()
  parts = []
  recordings = []
  cache.clear()
  details = { counts: [], changes: [], keys: [] }
  available = [false, true, true, true]
  select(variant, world)
  example = false
  audioBuffer = null
  idle()
}
function soundError() {
  silence()
  idle(['Ton nicht verfügbar', 'Öffne die Seite in einem aktuellen Browser und versuch es erneut.'])
}
function buildAudio(rate) {
  ctx?.close().catch(() => {})
  try {
    ctx = new AudioContext(rate ? { sampleRate: rate } : {})
  } catch {
    ctx = new AudioContext()
  }
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 1
  meter = ctx.createAnalyser()
  meter.fftSize = 1024
  meter.connect(master).connect(ctx.destination)
}
// A context that does not start again is replaced instead of waited for.
async function audio(fresh) {
  if (!ctx || ctx.state === 'closed' || fresh) buildAudio(fresh?.rate)
  if (!(await wake(ctx)) && !fresh) {
    buildAudio()
    await wake(ctx)
  }
  if (ctx.state !== 'running') throw new Error('Audio output is not available')
  return { ctx, bus: master }
}
const levels = new Float32Array(1024)
function animate(level, time, progress) {
  primary.style.setProperty('--progress', Math.min(1, progress))
  for (let i = 0; i < bars.length; i++) {
    const size = 0.16 + Math.min(1.2, level * 10) * (0.72 + 0.5 * Math.sin(i * 0.65 - time * 12) ** 2)
    bars[i].style.transform = 'scaleY(' + size + ')'
  }
}
function rms(samples) {
  let sum = 0
  for (const x of samples) sum += x * x
  return Math.sqrt(sum / samples.length)
}
let cues
function play(reference = false) {
  const playingBuffer = reference ? originalAudio() : audioBuffer
  const timeline = reference ? [] : cues
  update(reference ? 'reference' : 'playing')
  if (reference)
    title(
      'Das Original',
      example ? 'So klingt das Beispiel vor der Bearbeitung.' : 'So hast du die Melodie gesummt.',
    )
  source = ctx.createBufferSource()
  source.buffer = playingBuffer
  source.connect(meter)
  source.onended = () => {
    silence()
    idle()
  }
  const begin = ctx.currentTime
  source.start()
  let current = -1
  function tick() {
    const t = ctx.currentTime - begin
    const index = timeline.findLastIndex((c) => c.time <= t)
    if (index >= 0 && index !== current) {
      current = index
      const { kind, responding, index: part } = timeline[index]
      const prefix = parts.length > 1 ? `Teil ${part + 1} von ${parts.length} · ` : ''
      const name = worlds[world].name
      const [heading, text] = {
        answer: ['Die Antwort', prefix + name + ' setzt die Melodie fort.'],
        second: ['Das zweite Thema', 'Ein anderes Instrument antwortet über denselben Akkorden.'],
        finale: ['Alle zusammen', 'Beide Themen spielen gleichzeitig.'],
      }[kind ?? (responding && 'answer')] ?? [
        example ? 'Das Beispiel' : 'Dein Motiv',
        prefix +
          (example ? 'Hör dir das kurze Motiv an.' : 'So klingen deine Töne ' + locations[world] + '.'),
      ]
      title(heading, text)
    }
    if (!reference) follow(t)
    if (index >= 0 && details.changes.length)
      chords(details.changes.findLast((c) => c.at <= t + 0.01)?.section ?? 0, t + 0.01)
    meter.getFloatTimeDomainData(levels)
    animate(rms(levels), t, t / playingBuffer.duration)
    frame = requestAnimationFrame(tick)
  }
  tick()
}
function originalAudio() {
  const gap = Math.floor(ctx.sampleRate * 0.32)
  // Takes can differ in sample rate, for example with and without a headset.
  const takes = recordings.map(({ pcm, rate }) => {
    if (rate === ctx.sampleRate) return pcm
    const step = rate / ctx.sampleRate
    return Float32Array.from({ length: Math.floor((pcm.length - 1) / step) }, (_, i) => {
      const at = Math.floor(i * step)
      return pcm[at] + (pcm[at + 1] - pcm[at]) * (i * step - at)
    })
  })
  const length = takes.reduce((n, r) => n + gap + r.length, -gap)
  const raw = ctx.createBuffer(1, length, ctx.sampleRate)
  let at = 0
  for (const pcm of takes) {
    raw.copyToChannel(pcm, 0, at)
    at += pcm.length + gap
  }
  return raw
}

function keepRecording({ pcm, rate }, analysis) {
  if (!analysis) return { pcm, rate }
  const from = Math.max(0, Math.floor((analysis.origin - 0.08) * rate))
  const to = Math.ceil((analysis.origin + analysis.duration + 0.1) * rate)
  return { pcm: pcm.slice(from, to), rate }
}

async function compose(nextParts, isDemo, take, number = variant, scene = world, guide = null) {
  silence()
  const pcm = take?.pcm
  capturing = !!take
  update('working')
  const id = session
  try {
    await audio()
    if (id !== session) return
    const cached = cache.get(getKey(scene, number))
    if (!pcm && cached) {
      committedOptions = options
      details = cached.details
      select(number, scene)
      audioBuffer = cached.buffer
      cues = cached.cues
      pages = cached.pages
      play()
      return
    }
    const bank = number === 1 ? {} : await load(instruments(scene, options.style))
    if (id !== session) return
    worker = new Worker('./composer.js', { type: 'module' })
    worker.onerror = () => {
      if (id === session) soundError()
    }
    worker.onmessage = ({ data }) => {
      if (id !== session) return
      worker.terminate()
      worker = null
      if (data.unavailable) {
        idle(['Noch einmal?', 'Für diese Variante fehlen klare Töne. Summ mit kurzen Pausen.'])
        return
      }
      if (data.empty) {
        idle(['Noch einmal?', 'Kein klarer Ton erkannt. Summ etwas näher am Mikrofon.'])
        return
      }
      const buf = ctx.createBuffer(2, data.left.length, data.rate)
      buf.copyToChannel(data.left, 0)
      buf.copyToChannel(data.right, 1)
      if (pcm) {
        cache.clear()
        recordings = [
          ...(nextParts.length ? recordings : []),
          keepRecording(take, data.parts.at(-1).analysis),
        ]
      }
      capturing = false
      committedOptions = options
      details = { counts: data.counts, changes: data.changes ?? [], keys: data.keys ?? [] }
      available = data.available
      parts = data.parts
      select(data.variant, scene)
      if (!available.slice(1).every(Boolean))
        $('#method').textContent = 'Die blassen Varianten haben zu wenige Töne erkannt.'
      audioBuffer = buf
      example = isDemo
      cues = data.cues
      pages = data.pages ?? []
      if (cache.size >= 3) cache.delete(cache.keys().next().value)
      cache.set(getKey(world, variant), { buffer: audioBuffer, cues, pages, details })
      play()
    }
    worker.postMessage({
      parts: nextParts,
      world: scene,
      variant: number,
      pcm,
      rate: take?.rate,
      guide,
      options,
      bank,
    })
  } catch {
    if (id === session) soundError()
  }
}
async function replay(reference = false) {
  silence()
  const id = session
  update('working')
  try {
    await audio()
    if (id === session) play(reference)
  } catch {
    soundError()
  }
}
async function demo() {
  try {
    await audio()
    if (!parts.length && state === 'home') compose([], true, { pcm: examplePCM(48000, true), rate: 48000 })
  } catch {
    soundError()
  }
}
async function listen() {
  silence()
  update('permission')
  const id = session
  const alive = () => id === session
  let take
  function collect(samples) {
    if (!take || recording !== take) return
    const n = Math.min(take.pcm.length - take.size, samples.length)
    take.pcm.set(samples.subarray(0, n), take.size)
    take.size += n
    take.last = performance.now()
    take.volume = Math.max(rms(samples), take.volume * 0.92)
    if (take.size === take.pcm.length) finish()
  }
  // Browsers sometimes shrink the question to a small sign.
  timeout = setTimeout(() => {
    if (alive() && state === 'permission')
      title('Mikrofon erlauben', 'Siehst du keine Frage? Tippe auf das Mikrofon in der Adresszeile.')
  }, 5000)
  try {
    const mic = await openMic({ audio, receive: collect, alive })
    if (!alive()) return mic.stop()
    clearTimeout(timeout)
    microphone = mic
    const rate = ctx.sampleRate
    take = { pcm: new Float32Array(rate * limit), rate, size: 0, volume: 0, last: performance.now() }
    recording = take
    update('recording')
    // The clock on the button counts samples that arrived, not wall time.
    function tick() {
      const elapsed = take.size / rate
      animate(take.volume * 2, elapsed, elapsed / limit)
      primary.querySelector('span').textContent =
        'Fertig · ' + Math.max(1, Math.ceil(limit - elapsed)) + ' s'
      if (performance.now() - take.last > 1500) {
        // The device went away in the middle. Use what is there.
        if (elapsed > 0.8) finish()
        else fail(Object.assign(new Error(), { name: 'Silent' }))
        return
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
  } catch (error) {
    if (alive()) fail(error)
  }
}
async function fail(error) {
  silence()
  const id = session
  const message = await explain(error)
  if (id === session) idle(message)
}
function finish() {
  if (!recording) return
  const { pcm, size, rate } = recording
  compose(example ? [] : parts, false, { pcm: pcm.slice(0, size), rate })
}
function newTake() {
  if (parts.length >= 4) reset()
  else listen()
}
primary.onclick = () => {
  if (state === 'recording') finish()
  else if (state === 'playing' || state === 'reference') {
    silence()
    idle()
  } else if (!parts.length || example) listen()
  else replay()
}
secondary.onclick = () => {
  if (['permission', 'recording'].includes(state)) {
    silence()
    idle()
  } else if (state === 'playing' || state === 'reference') newTake()
  else if (!parts.length) demo()
  else if (example) replay()
  else newTake()
}
$('#original').onclick = () => replay(state !== 'reference')
const openInspiration = inspiration({
  audio: async (fresh) => {
    await audio(fresh)
    if (muted) $('#volume').click()
    return { ctx, bus: master }
  },
  closed: () => idle(),
  complete: (take, guide, settings) => {
    options = { ...options, ...settings, sync: true }
    compose(example ? [] : parts, false, take, variant, world, guide)
  },
})
$('#inspire').onclick = () => {
  silence()
  openInspiration(options)
}
$('#reset').onclick = reset
$('#how').onclick = () => help.showModal()
$('#dismiss').onclick = $('#gotit').onclick = () => help.close()
$('#volume').onclick = () => {
  muted = !muted
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015)
  $('#volume use').setAttribute('href', muted ? '#mute' : '#sound')
  $('#volume').setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton ausschalten')
}
$('#save').onclick = () => {
  const link = document.createElement('a')
  const style =
    variant === 1
      ? ''
      : '-' +
        genres.find((el) => el.dataset.style === options.style).textContent.trim() +
        (options.four ? '-4Akkorde' : '')
  link.download = 'Summphonie-' + worlds[world].name + '-V' + variant + style + '.wav'
  link.href = URL.createObjectURL(asWave(audioBuffer))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
function compare(number, scene) {
  if (!parts.length) select(number, scene)
  else if (number === variant && world === scene) replay()
  else compose(parts, example, null, number, scene)
}
cards.forEach((card, i) => {
  card.onclick = () => compare(variant, i)
})
variants.forEach((el, i) => {
  el.onclick = () => compare(i + 1, world)
})
function leave() {
  if (['recording', 'permission', 'playing', 'reference', 'working'].includes(state)) {
    silence()
    idle()
  }
}
window.addEventListener('pagehide', leave)
document.addEventListener('visibilitychange', () => {
  // The question for the microphone may itself cover the page.
  if (document.hidden && state !== 'permission') leave()
})
