import { openMic, explain, wake, session as audioSession, ticking } from './input.js?v=18'
import { inspiration } from './inspiration.js?v=18'
import { defaults, interpret } from './interpret.js?v=18'
import { paint } from './artwork.js?v=18'
import { asWave } from './wave.js?v=18'
import { drummer } from './drummer.js?v=18'
import { effects } from './effects.js?v=18'
import { chain, at as effectAt, print } from './fx.js?v=18'
import { painter, camera, canFilm } from './show.js?v=18'
import { examplePCM } from './contour.js?v=18'
import { guideKey } from './harmony.js?v=18'
import { instruments, worlds } from './variations.js?v=18'
import { load } from './sounds.js?v=18'
import { guideAudio } from './variations.js?v=18'
import { players } from './band.js?v=18'
import { roles } from './song.js?v=18'
import { example as idea, recipes } from './ideas.js?v=18'
import { cast } from './variations.js?v=18'

const $ = (selector) => document.querySelector(selector)
paint(worlds.map((w) => w.name))
const cards = [...document.querySelectorAll('.card')]
const bars = [...document.querySelectorAll('.bars i')]
const singer = $('.singer:not(.second)')
const partner = $('.singer.second')
const primary = $('#primary'),
  secondary = $('#secondary')
const help = $('#help-dialog')
// Seconds of a take. A part of a song may be a real verse.
const limits = { short: 5, song: 20 }
const variants = [...document.querySelectorAll('.switch button')]
const descriptions = [
  $('#method').textContent,
  'Zwei Themen antworten sich.',
  'Deine Stimme singt, die Band wächst in drei Schritten.',
  'Ein ganzes Lied mit Strophe, Refrain und Bridge.',
]
// Numbers of the variants in the composer, in the order of the buttons.
const numbers = [2, 3, 4, 5]
const describe = () => descriptions[numbers.indexOf(variant)]
let variant = 2
let recordings = []
const cache = new Map()
const settings = $('#settings')
const genres = [...document.querySelectorAll('.genres button')]
let options = { ...defaults }
let committedOptions = options
let details = { counts: [], changes: [], keys: [] }
const pitchLabels = ['Sehr grob', 'Grob', 'Mittel', 'Fein', 'Alle Details']
const lengthLabels = ['2 Längen', '4 Längen', 'Leicht gerastert', 'Fast frei', 'Original']
function getKey(scene, number) {
  // The sounds of a beat are named by its number.
  return JSON.stringify([scene, number, options], (key, value) => (key === 'sounds' ? undefined : value))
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
  if (!parts.length) {
    el.textContent = describe()
    return
  }
  const phrases = parts.map((p, i) =>
    interpret(p.analysis, { ...choice, sync: choice.sync || variant >= 4, key: details.keys[i] && guideKey(details.keys[i]), by: details.moves?.[i] }),
  )
  let offset = 0
  const notes = phrases.flatMap((phrase) => {
    const moved = phrase.notes.map((n) => ({ at: offset + n.start, end: offset + n.end, pitch: n.pitch, own: true }))
    offset += phrase.duration + 0.22
    return moved
  })
  const bars = draw([notes], 0, offset - 0.22)
  if (bars.length) perch(singer, bars[0].el)
  el.textContent = notes.length + (notes.length === 1 ? ' Ton · ' : ' Töne · ') + describe()
}
// The bird sits on the note that sounds, or beside the wave.
function perch(bird, note) {
  bird.classList.toggle('perched', !!note)
  if (bird === partner) bird.hidden = !note
  bird.style.left = note ? `clamp(22px, calc(${note.style.left} + 14px), calc(100% - 30px))` : ''
  bird.style.top = note ? `calc(var(--head) + (100% - var(--head)) * ${parseFloat(note.style.top) / 100})` : ''
}
// While the music plays, the picture shows the section that sounds. Every
// voice has its own bird.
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
  document.body.dataset.genre = options.style
  $('#pitch').value = options.pitch
  $('#timing').value = options.timing
  $('#mode').value = options.mode
  const guided = parts.length > 0 && parts.every((p) => p.analysis?.guide)
  $('#four').disabled = guided
  $('#mode').disabled = guided
  if (guided) $('#mode').value = parts[0].analysis.guide.minor ? 'minor' : 'major'
  $('#four').checked = guided || options.four
  $('#four-label').textContent = guided ? 'Mitspielakkorde' : 'Vier Pop-Akkorde'
  $('#autoTune').checked = options.autoTune
  $('#sync').checked = options.sync
  $('#bpm').value = options.bpm
  $('#bpm').disabled = !options.sync && variant < 4 && !parts.some((p) => p.analysis?.guide)
  $('#timing-label').textContent = options.sync ? 'Rhythmusraster' : 'Notenlängen'
  $('#timingHint').innerHTML = options.sync
    ? '<span>Einfach</span><span>Feine Schritte</span>'
    : '<span>Kurz oder lang</span><span>Wie gesummt</span>'
  genres.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.style === options.style)))
  updateSliders()
  options.voices.forEach((v, i) => mixVoice(i, v * 100))
  $('#voice-name').textContent = variant >= 4 ? 'Deine Stimme' : 'Erste Stimme'
  $('#beat span').textContent = options.beat ? 'Dein Beat' : 'Beat machen'
  shown = null
  chords()
  method()
  showSong()
}
// The parts of the song and its course. Tapping a part records it.
const partButtons = [...document.querySelectorAll('.parts button')]
const own = (role) => !example && parts.some((p) => p.role === role)
const nextRole = () => (example ? 0 : roles.findIndex((_, role) => !own(role)))
let before = null
// The part that the buttons below are about, and what was thrown before.
let chosen = 0
let throws = []
const number = () => 1 + Math.floor(Math.random() * 1e6)
const thrown = (role) => options.rolls[role].some(Boolean)
function throwDice(which) {
  // In the short pieces all takes change, in a song only the chosen part.
  const targets = variant === 5 ? [chosen] : parts.map((p) => p.role ?? 0)
  throws.push(options.rolls)
  const rolls = options.rolls.map((roll, role) => (targets.includes(role) ? roll.with(which, number()) : roll))
  entry = variant === 5 ? { role: chosen } : 'music'
  adjust({ rolls })
}
$('#tones').onclick = () => throwDice(0)
$('#rhythm').onclick = () => throwDice(1)
$('#unroll').onclick = () => {
  entry = variant === 5 ? { role: chosen } : 'music'
  adjust({ rolls: throws.pop() })
}
function lockSong(locked = false) {
  // The verse comes first, the other parts follow its key.
  partButtons.forEach((el) => (el.disabled = locked))
  $('#sing').disabled = locked || (chosen > 0 && (!parts.length || example))
  for (const el of [$('#show'), $('#tones'), $('#rhythm'), $('#unroll'), $('#undo'), ...$('#flow').children]) el.disabled = locked
}
function showSong() {
  $('#song').hidden = $('#flow').hidden = variant !== 5
  partButtons.forEach((el, role) => {
    el.classList.toggle('own', own(role))
    el.setAttribute('aria-pressed', String(role === chosen))
    el.querySelector('small').textContent =
      parts.length && thrown(role) ? 'gewürfelt' : own(role) ? 'von dir' : parts.length && !example ? 'erfunden' : role ? 'später' : 'zuerst'
  })
  const remark = own(chosen) ? details.tips?.[chosen] : null
  $('#tip').textContent = remark ?? recipes[chosen]
  $('#sing span').textContent = own(chosen) ? 'Neu summen' : 'Summen'
  $('#dice').hidden = !parts.length
  $('#unroll').hidden = !throws.length
  $('#undo').hidden = !before
  if (before) $('#undo span').textContent = 'Alte Aufnahme: ' + roles[before.role]
  const flow = variant === 5 && audioBuffer && cues ? cues.filter((c) => c.head) : []
  $('#flow').replaceChildren(
    ...flow.map((c) => {
      const el = document.createElement('button')
      el.textContent = c.name
      el.time = c.time
      el.onclick = () => {
        entry = c.time
        replay()
      }
      return el
    }),
  )
  lockSong(['permission', 'working', 'recording'].includes(state))
}
partButtons.forEach((el, role) => {
  el.onclick = () => {
    chosen = role
    showSong()
  }
})
$('#sing').onclick = () => listen(chosen)
$('#show').onclick = () => demonstrate(chosen)
$('#undo').onclick = () => {
  const { parts: old, recordings: raws, rolls } = before
  options = { ...options, rolls }
  throws = []
  before = null
  cache.clear()
  recordings = raws
  compose(old, false, null)
}
function mixVoice(i, value) {
  const range = $('#voice' + (i + 1))
  range.value = value
  range.style.setProperty('--percentage', value / 1.5 + '%')
  $('#voice' + (i + 1) + 'Text').textContent = Math.round(value) + ' %'
}
for (const i of [0, 1]) {
  const range = $('#voice' + (i + 1))
  range.oninput = () => mixVoice(i, +range.value)
  range.onchange = () => {
    // Go on where the music is, so that the change can be compared.
    entry = position()
    adjust({ voices: options.voices.with(i, range.value / 100) })
  }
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
    if (parts.length) method({ ...options, [id]: +slider.value })
  }
  slider.onchange = () => adjust({ [id]: +slider.value })
}
$('#mode').onchange = (e) => adjust({ mode: e.target.value })
$('#sync').onchange = (e) => adjust({ sync: e.target.checked })
$('#autoTune').onchange = (e) => adjust({ autoTune: e.target.checked })
$('#bpm').onchange = (e) => adjust({ bpm: +e.target.value })
$('#four').onchange = (e) => adjust({ four: e.target.checked })
// Style, beat and levels are choices of their own and stay.
$('#restore').onclick = () => {
  const { pitch, timing, four, mode, sync, autoTune, bpm } = defaults
  adjust({ pitch, timing, four, mode, sync, autoTune, bpm })
}
genres.forEach((el) => (el.onclick = () => adjust({ style: el.dataset.style })))

function select(number, scene) {
  variant = number
  world = scene
  setting()
  cards.forEach((card, i) => card.setAttribute('aria-pressed', String(i === world)))
  variants.forEach((el, i) => {
    el.setAttribute('aria-pressed', String(numbers[i] === variant))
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
let entry = 0,
  pulse,
  begun = null,
  filter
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
const more = () => (nextRole() < 0 ? 'Neu anfangen' : roles[nextRole()] + ' summen')
function update(next, message) {
  state = next
  document.body.dataset.state = next
  const playing = ['playing', 'reference', 'idea'].includes(state),
    recordingNow = state === 'recording'
  const busy = ['permission', 'working'].includes(next)
  const ready = state === 'ready' || state === 'home'
  document.body.classList.toggle('active', playing || recordingNow)
  document.body.classList.toggle('listening', recordingNow)
  // Keep the sliders focused for keyboard users during a re-render.
  const adjusting = state === 'working' && parts.length && options !== committedOptions && !capturing
  settings.disabled = (busy && !adjusting) || recordingNow
  $('#sound').disabled = settings.disabled
  if (!playing || state === 'reference') chords()
  primary.disabled = busy
  const locked = busy || recordingNow
  lockSong(locked)
  $('#inspire').hidden = !ready || (parts.length > 0 && !example)
  $('#inspire').classList.toggle('extra', !!parts.length)
  $('#original').hidden = !recordings.length || busy || recordingNow
  button(
    $('#original'),
    state === 'reference' ? 'Zur Musik' : 'Original',
    state === 'reference' ? 'again' : 'play',
  )
  for (const el of [...variants, $('#beat')]) el.disabled = busy || recordingNow
  const heard = (ready || state === 'playing') && !!audioBuffer
  $('#save').hidden = !heard
  $('#film').hidden = !heard || !canFilm()
  $('#reset').hidden = !ready || !parts.length || example || nextRole() < 0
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
      title('Einen Moment …', variant === 5 ? 'Dein Song entsteht.' : 'Deine Melodie entsteht.')
      button(primary, 'Komponiere …', 'mic')
      break
    case 'idea':
      title(roles[chosen] + ' zum Nachsingen', 'Hör zweimal zu und sing es dann nach oder mach es anders.')
      button(primary, 'Stopp', 'stop')
      button(secondary, roles[chosen] + ' summen', 'mic')
      break
    case 'reference':
    case 'playing':
      title(example ? 'Das Beispiel' : 'Dein Motiv', worlds[world].name + ' spielt die ersten Töne.')
      button(primary, 'Stopp', 'stop')
      button(
        secondary,
        example ? 'Selbst summen' : more(),
        nextRole() < 0 ? 'again' : 'mic',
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
          nextRole() < 0
            ? 'Alle Teile sind von dir. Speichere dein Stück oder mach ein Video.'
            : 'Vergleiche die Varianten oder summ den nächsten Teil.',
        )
        button(primary, 'Nochmal anhören', 'play')
        button(
          secondary,
          more(),
          nextRole() < 0 ? 'again' : 'mic',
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
  begun = null
  skip = null
  $('#lead-in').hidden = true
  for (const el of $('#flow').children) el.classList.remove('on')
  studio.playhead(null)
  microphone?.stop()
  microphone = null
  recording = null
  for (const bar of bars) bar.style.removeProperty('transform')
}
function reset() {
  silence()
  parts = []
  recordings = []
  before = null
  chosen = 0
  throws = []
  // The recorded sounds of a beat go too. Its pattern stays, the band plays it.
  beatbox.forget()
  const beat = options.beat?.sounds ? { ...options.beat, sounds: null, id: ++beatNumber } : options.beat
  options = committedOptions = { ...options, beat, rolls: defaults.rolls }
  cache.clear()
  details = { counts: [], changes: [], keys: [] }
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
  filter = chain(ctx)
  filter.output.connect(meter)
}
// Safari can leave a context running without a sound, after the microphone, a
// break or a change of headphones, and nothing in the page can tell. So every
// tap gets a new one. Without a tap a new one would not be allowed to start,
// then the old one goes on.
async function audio(fresh) {
  audioSession()
  const tapped = navigator.userActivation?.isActive ?? true
  if (!ctx || ctx.state === 'closed' || fresh || (tapped && !microphone)) buildAudio(fresh?.rate)
  if (!((await wake(ctx)) && (await ticking(ctx))) && !fresh) {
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
  source.connect(reference ? meter : filter.input)
  source.onended = () => {
    silence()
    idle()
  }
  const from = reference ? 0 : Math.max(0, Math.min(entry, playingBuffer.duration - 1))
  entry = 0
  const begin = ctx.currentTime - from
  begun = reference ? null : begin
  source.start(0, from)
  let current = -1
  function tick() {
    const t = ctx.currentTime - begin
    const index = timeline.findLastIndex((c) => c.time <= t)
    if (index >= 0 && index !== current) {
      current = index
      const { kind, step, responding, index: part, name: heading5, hint } = timeline[index]
      const prefix = parts.length > 1 ? `Teil ${part + 1} von ${parts.length} · ` : ''
      const place = timeline.slice(0, index + 1).filter((c) => c.head).length - 1
      ;[...$('#flow').children].forEach((el, i) => el.classList.toggle('on', i === place))
      const name = worlds[world].name
      const steps = {
        1: ['Schritt 1', 'Deine Stimme sitzt jetzt im Takt, dazu kommen Akkorde.'],
        2: ['Schritt 2', 'Rhythmus und eine Gegenstimme steigen ein.'],
      }
      const [heading, text] = heading5 ? [heading5, hint] : {
        solo: example ? ['Das Beispiel', 'So klingt die Aufnahme allein.'] : ['Nur du', 'So hast du es eingesungen.'],
        step: steps[Math.min(step, 2)],
        answer: ['Die Antwort', prefix + name + ' setzt die Melodie fort.'],
        second: ['Das zweite Thema', 'Ein anderes Instrument antwortet über denselben Akkorden.'],
        finale: step
          ? ['Schritt ' + step, 'Die ganze Band spielt, und du singst mit dir selbst im Chor.']
          : ['Alle zusammen', 'Beide Themen spielen gleichzeitig.'],
      }[kind ?? (responding && 'answer')] ?? [
        example ? 'Das Beispiel' : 'Dein Motiv',
        prefix +
          (example ? 'Hör dir das kurze Motiv an.' : 'So klingen deine Töne ' + locations[world] + '.'),
      ]
      title(heading, text)
    }
    if (!reference) {
      follow(t)
      filter.set(effectAt(studio.fx, t, playingBuffer.duration, pulse))
      studio.playhead(t / playingBuffer.duration)
    }
    if (index >= 0 && details.changes.length)
      chords(details.changes.findLast((c) => c.at <= t + 0.01)?.section ?? 0, t + 0.01)
    meter.getFloatTimeDomainData(levels)
    animate(rms(levels), t, t / playingBuffer.duration)
    frame = requestAnimationFrame(tick)
  }
  tick()
}
// Seconds into the piece that plays, or 0.
const position = () => (begun === null || state !== 'playing' ? 0 : ctx.currentTime - begun)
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

async function compose(nextParts, isDemo, take, number = variant, scene = world, guide = null, role = 0) {
  silence()
  const pcm = take?.pcm
  capturing = !!take
  // What was thrown for the old take does not belong to the new one.
  if (take) options = { ...options, rolls: nextParts.length ? options.rolls.with(role, [0, 0]) : defaults.rolls }
  update('working')
  const id = session
  try {
    // The composer works without a running output, for example when a take ends
    // by itself. Only playing needs one.
    const audible = await audio().then(
      () => true,
      () => false,
    )
    const begin = () =>
      audible ? arrive() : idle(['Dein Stück ist fertig', 'Tippe auf „Nochmal anhören“, dann geht es los.'])
    if (id !== session) return
    const cached = cache.get(getKey(scene, number))
    if (!pcm && cached) {
      committedOptions = options
      details = cached.details
      audioBuffer = cached.buffer
      cues = cached.cues
      select(number, scene)
      pages = cached.pages
      pulse = cached.pulse
      begin()
      return
    }
    const bank = await load(instruments(scene, options.style, options.beat))
    if (id !== session) return
    worker = new Worker('./composer.js?v=18', { type: 'module' })
    worker.onerror = () => {
      if (id === session) soundError()
    }
    worker.onmessage = ({ data }) => {
      if (id !== session) return
      worker.terminate()
      worker = null
      if (data.empty) {
        idle(['Noch einmal?', 'Kein klarer Ton erkannt. Summ etwas näher am Mikrofon.'])
        return
      }
      const buf = ctx.createBuffer(2, data.left.length, data.rate)
      buf.copyToChannel(data.left, 0)
      buf.copyToChannel(data.right, 1)
      if (pcm) {
        cache.clear()
        const old = new Map(nextParts.map((p, i) => [p.role, recordings[i]]))
        before = old.has(role) ? { role, parts: nextParts, recordings, rolls: committedOptions.rolls } : null
        chosen = role
        throws = []
        const at = data.parts.findIndex((p) => p.role === role)
        recordings = data.parts.map((p, i) => (i === at ? keepRecording(take, p.analysis) : old.get(p.role)))
      }
      capturing = false
      committedOptions = options
      details = { counts: data.counts, changes: data.changes ?? [], keys: data.keys ?? [], moves: data.moves, tips: data.tips }
      parts = data.parts
      audioBuffer = buf
      example = isDemo
      cues = data.cues
      select(data.variant, scene)
      pages = data.pages ?? []
      pulse = data.pulse
      // A song takes thirty megabytes.
      if (cache.size >= 3) cache.delete(cache.keys().next().value)
      cache.set(getKey(world, variant), { buffer: audioBuffer, cues, pages, pulse, details })
      begin()
    }
    worker.postMessage({
      parts: nextParts,
      world: scene,
      variant: number,
      pcm,
      rate: take?.rate,
      led: take?.led,
      role,
      guide,
      options,
      bank,
    })
  } catch {
    if (id === session) soundError()
  }
}
// A new piece: the effects follow its sections. After a change of the beat it
// starts where the beat comes in.
function arrive() {
  const length = audioBuffer.duration
  studio.marks(cues.filter((c) => c.kind !== 'solo' && c.head !== false && c.power !== 0).map((c) => c.time / length))
  if (entry.role !== undefined) entry = cues.find((c) => c.name === roles[entry.role])?.time ?? 0
  // The recording at the beginning of a remix is known by now.
  if (entry === 'music') entry = cues.find((c) => c.kind !== 'solo')?.time ?? 0
  if (entry === 'beat') entry = Math.max(0, (cues.find((c) => c.step === 2)?.time ?? 0) - 1.2)
  play()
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
// Two bars of the band, so that the next part is sung in the same key and at
// the same pace. Then it is quiet: nothing but the voice reaches the
// microphone, also without headphones.
function leadIn(bank, start) {
  const beat = 60 / options.bpm
  const { samples, rate } = guideAudio({ ...details.keys[0], beat }, options.style, bank)
  const buffer = ctx.createBuffer(1, samples.length, rate)
  const data = buffer.getChannelData(0)
  data.set(samples)
  const fade = beat * rate
  for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, Math.max(0, (data.length - i) / fade - 0.3) * 1.5)
  for (let k = 4; k < 8; k++)
    for (let j = 0, at = Math.round(k * beat * rate); j < rate * 0.07; j++)
      data[at + j] += 0.3 * Math.sin((2 * Math.PI * (k === 4 ? 1215 : 810) * j) / rate) * Math.exp((-60 * j) / rate)
  source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(master)
  source.start(start)
  return start + 8 * beat
}
// A short melody for this part, new every time, twice over the band.
let paced = false
async function demonstrate(role) {
  silence()
  update('working')
  const id = session
  const { lead } = cast(world, options.style)
  try {
    await audio()
    const bank = await load([...players[options.style], lead[0]])
    if (id !== session) return
    const beat = 60 / options.bpm
    const key = details.keys[0] ?? { root: 0, minor: options.mode === 'minor' }
    const tune = idea(role, number(), guideKey(key))
    const { samples, rate } = guideAudio({ ...key, beat }, options.style, bank, tune, lead)
    const buffer = ctx.createBuffer(1, samples.length * 2, rate)
    buffer.copyToChannel(samples, 0)
    buffer.copyToChannel(samples, 0, samples.length)
    update('idea')
    const notes = tune.map((n) => ({ at: n.at * beat, end: n.end * beat, pitch: n.pitch, own: true }))
    const round = 8 * beat
    const shownBefore = pages
    pages = [{ from: 0, to: round, lead: notes, second: [] }]
    source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(meter)
    source.onended = () => {
      silence()
      paced = true
      idle(['Jetzt du!', 'Sing es nach oder mach dein eigenes daraus.'])
    }
    const begin = ctx.currentTime
    source.start()
    follow(0)
    pages = shownBefore
    const tick = () => {
      const t = ctx.currentTime - begin
      for (const n of sheet) {
        const on = t % round >= n.at - 0.02 && t % round < n.end
        if (on && !n.on) perch(singer, n.el)
        if (on !== !!n.on) n.el.classList.toggle('on', (n.on = on))
      }
      meter.getFloatTimeDomainData(levels)
      animate(rms(levels), t, t / (2 * round))
      frame = requestAnimationFrame(tick)
    }
    tick()
  } catch {
    if (id === session) soundError()
  }
}
let skip = null
async function listen(role = 0) {
  silence()
  // A new first take of a piece that has no other parts stays free.
  const leading = !example && parts.some((p) => p.role !== role)
  const limit = variant === 5 || role ? limits.song : limits.short
  const sounds = leading ? load(players[options.style]) : null
  update('permission')
  const id = session
  const alive = () => id === session
  let take
  function collect(samples, time) {
    if (!take || recording !== take || time < take.from) return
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
    take = { pcm: new Float32Array(rate * limit), rate, size: 0, volume: 0, last: performance.now(), from: 0, role }
    // Whoever has just heard an example sings at its pace.
    if (paced) take.led = 60 / options.bpm
    paced = false
    if (leading) {
      const bank = await sounds
      if (!alive()) return
      take.led = 60 / options.bpm
      const latency = Math.min(0.18, (ctx.outputLatency || 0) + (ctx.baseLatency || 0))
      const end = leadIn(bank, ctx.currentTime + 0.1)
      take.from = end + latency
      update('recording')
      title('Hör zu …', roles[role] + ': Gleich bist du dran, ohne Musik.')
      button(primary, 'Sofort loslegen', 'mic')
      $('#lead-in').hidden = false
      await new Promise((done) => {
        skip = () => {
          source?.stop()
          take.from = ctx.currentTime + latency + 0.12
          done()
        }
        const wait = () => {
          if (!alive()) return done()
          const beat = Math.floor((ctx.currentTime - end) / take.led)
          ;[...$('#lead-in').children].forEach((el, i) => el.classList.toggle('on', beat >= -4 && i <= beat + 4))
          if (beat >= -4) title(String(Math.max(1, -beat)), roles[role] + ': Gleich bist du dran, ohne Musik.')
          if (ctx.currentTime >= end - 0.05) done()
          else frame = requestAnimationFrame(wait)
        }
        wait()
      })
      if (!alive()) return
      cancelAnimationFrame(frame)
      skip = null
      take.last = performance.now()
    }
    recording = take
    update('recording')
    if (leading || limit > 5) title('Ich höre zu!', leading ? 'Summ jetzt: ' + roles[role] + '.' : 'Bis zu 20 Sekunden. Tippe auf „Fertig“, wenn du fertig bist.')
    const started = ctx.currentTime
    // The clock on the button counts samples that arrived, not wall time.
    function tick() {
      const elapsed = take.size / rate
      animate(take.volume * 2, elapsed, elapsed / limit)
      primary.querySelector('span').textContent =
        'Fertig · ' + Math.max(1, Math.ceil(limit - elapsed)) + ' s'
      if (leading) {
        // The light goes on in the pace of the band.
        const beat = Math.floor((ctx.currentTime - started) / take.led) % 4
        ;[...$('#lead-in').children].forEach((el, i) => el.classList.toggle('on', i === beat))
      }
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
  const { pcm, size, rate, led, role } = recording
  // Whoever adds a part wants a song.
  compose(example ? [] : parts, false, { pcm: pcm.slice(0, size), rate, led }, role ? 5 : variant, world, null, role)
}
function newTake() {
  const role = nextRole()
  if (role < 0) reset()
  else listen(role)
}
primary.onclick = () => {
  if (state === 'recording') skip ? skip() : finish()
  else if (['playing', 'reference', 'idea'].includes(state)) {
    silence()
    idle()
  } else if (!parts.length || example) listen(0)
  else replay()
}
secondary.onclick = () => {
  if (['permission', 'recording'].includes(state)) {
    silence()
    idle()
  } else if (state === 'idea') listen(example ? 0 : chosen)
  else if (state === 'playing' || state === 'reference') newTake()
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
const studio = effects({ suggestFor: () => options.style, replay: () => state === 'ready' && replay() })
let beatNumber = 0
const beatbox = drummer({
  audio: async (fresh) => {
    await audio(fresh)
    if (muted) $('#volume').click()
    return { ctx, bus: master }
  },
  closed: () => idle(),
  complete: (beat) => {
    entry = 'beat'
    const { bpm, ...rest } = beat ?? {}
    const patch = { beat: beat && { ...rest, id: ++beatNumber } }
    if (bpm) patch.bpm = bpm
    if (beat && variant < 4) patch.sync = true
    if (!parts.length) entry = 0
    adjust(patch)
    if (!parts.length) idle(beat && ['Dein Beat ist bereit', 'Jetzt summ eine Melodie dazu.'])
  },
})
$('#beat').onclick = () => {
  silence()
  idle()
  beatbox.open(options)
}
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
  $('#volume').classList.toggle('off', muted)
  $('#volume use').setAttribute('href', muted ? '#mute' : '#sound')
  $('#volume').setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton ausschalten')
}
const fileName = (ending) =>
  [
    'Summphonie',
    worlds[world].name,
    variants[numbers.indexOf(variant)].textContent.trim(),
    genres.find((el) => el.dataset.style === options.style).textContent.trim(),
    options.four && '4Akkorde',
  ]
    .filter(Boolean)
    .join('-') +
  '.' +
  ending
// Phones get their own menu with "save" and "send", computers a download.
async function hand(blob, name) {
  const file = new File([blob], name, { type: blob.type })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
$('#save').onclick = async () => {
  const name = fileName('wav')
  hand(asWave(await print(audioBuffer, studio.fx, pulse)), name)
}

// The film: plays the piece once and records picture and sound meanwhile.
const cinema = $('#cinema'),
  result = $('#result')
let screen = $('#screen')
let film, awake, shooting, dropFilm
function cut() {
  dropFilm?.()
  dropFilm = null
  shooting = null
  cancelAnimationFrame(frame)
  film?.stop().catch(() => {})
  film = null
  awake?.release().catch(() => {})
  awake = null
}
function leaveCinema() {
  cut()
  silence()
  if (result.src) URL.revokeObjectURL(result.src)
  result.removeAttribute('src')
  result.load()
  cinema.close()
  idle()
}
// The dark film brings a 3D library along, it is loaded only when wanted.
const painters = {
  birds: async () => painter,
  notes: async () => (await import('./lib/notefilm.min.js?v=18')).painter,
}
$('#film').onclick = () => {
  silence()
  idle()
  $('#film-kinds').hidden = false
  screen.hidden = $('.film-track').hidden = result.hidden = $('#film-save').hidden = true
  $('#film-info').textContent = 'Welchen Film möchtest du?'
  cinema.showModal()
}
for (const el of $('#film-kinds').children) el.onclick = () => shoot(el.dataset.film)
async function shoot(kind) {
  $('#film-kinds').hidden = true
  $('.film-track').hidden = false
  $('#film-info').textContent = 'Der Film wird vorbereitet …'
  $('#film-bar').style.transform = 'scaleX(0)'
  // A canvas keeps its first way of drawing, so every film gets a new one.
  const fresh = screen.cloneNode()
  screen.replaceWith(fresh)
  screen = fresh
  screen.hidden = false
  const run = (shooting = {})
  const id = session
  const alive = () => shooting === run && id === session
  try {
    await audio()
    const { duration } = audioBuffer
    const start = await painters[kind]()
    if (!alive()) return
    const paintFrame = await start(screen, {
      world,
      festive: options.style === 'christmas',
      pages,
      cues,
      pulse,
      duration,
    })
    if (!alive()) return paintFrame.dispose?.()
    dropFilm = paintFrame.dispose
    paintFrame(0)
    navigator.wakeLock?.request('screen').then(
      (lock) => (alive() ? (awake = lock) : lock.release()),
      () => {},
    )
    film = camera(screen, ctx, meter)
    $('#film-info').textContent = 'Das Video wird aufgenommen. Lass die Seite so lange offen.'
    source = ctx.createBufferSource()
    source.buffer = audioBuffer
    source.connect(filter.input)
    const begin = ctx.currentTime + 0.15
    source.start(begin)
    let last = -1,
      pictures = 0,
      gap = 0
    const tick = () => {
      if (!alive()) return
      const t = Math.max(0, ctx.currentTime - begin)
      filter.set(effectAt(studio.fx, t, duration, pulse))
      if (t >= duration) return finishFilm()
      // Thirty pictures a second are enough and spare the phone.
      if (t - last > 0.028) {
        if (pictures++) gap = Math.max(gap, t - last)
        last = t
        meter.getFloatTimeDomainData(levels)
        paintFrame(t, rms(levels))
        $('#film-bar').style.transform = `scaleX(${t / duration})`
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    async function finishFilm() {
      const size = [screen.width, screen.height]
      const blob = await film.stop()
      film = null
      if (!alive()) return
      cut()
      silence()
      const name = fileName(blob.type.includes('mp4') ? 'mp4' : 'webm')
      result.src = URL.createObjectURL(blob)
      screen.hidden = true
      result.hidden = $('#film-save').hidden = false
      $('#film-info').textContent = 'Fertig! Schau es dir an oder speichere es.'
      // For trying it on a phone: how smooth was the recording?
      if (new URLSearchParams(location.search).has('messen'))
        $('#film-info').textContent = `${Math.round(pictures / duration)} Bilder pro Sekunde, längste Lücke ${Math.round(gap * 1000)} ms, ${size.join(' × ')}${paintFrame.ms ? `, ${Math.round(paintFrame.ms)} ms je Bild` : ''}, ${blob.type}`
      $('#film-save').onclick = () => hand(blob, name)
    }
  } catch {
    if (!alive()) return
    cut()
    silence()
    $('#film-info').textContent = 'Das Video hat nicht geklappt. Versuch es noch einmal oder speichere nur den Ton.'
  }
}
$('#film-exit').onclick = leaveCinema
cinema.oncancel = (e) => {
  e.preventDefault()
  leaveCinema()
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
  el.onclick = () => compare(numbers[i], world)
})
function leave() {
  // A hidden page paints no pictures, the film would have a hole.
  if (shooting) return leaveCinema()
  if (['recording', 'permission', 'playing', 'reference', 'idea', 'working'].includes(state)) {
    silence()
    idle()
  }
}
window.addEventListener('pagehide', leave)
document.addEventListener('visibilitychange', () => {
  // The question for the microphone may itself cover the page.
  if (!document.hidden || state === 'permission') return
  leave()
  // Safari interrupts the output of a page that is left, and the old one stays
  // silent when somebody comes back. Dialogs look after themselves.
  if (document.querySelector('dialog[open]:not(#help-dialog)')) return
  ctx?.close().catch(() => {})
  ctx = master = null
})
