import { points, presets, moves, suggest } from './fx.js?v=10'

// The pad on which the sound curve is drawn, with its presets.
export function effects({ suggestFor, replay }) {
  const $ = (s) => document.querySelector(s)
  const pad = $('#fx-pad'),
    canvas = $('#fx-pad canvas'),
    head = $('#fx-pad i')
  let marks = [0.12, 0.39, 0.66]
  const fx = { name: 'Normal', curve: presets.Normal(marks), move: 'none' }

  const chip = (parent, text, action) => {
    const el = document.createElement('button')
    el.textContent = text
    el.onclick = action
    $(parent).append(el)
    return el
  }
  const names = Object.keys(presets).map((name) => [name, chip('#fx-presets', name, () => use(name))])
  const steps = Object.entries(moves).map(([move, text]) => [move, chip('#fx-moves', text, () => use(fx.name, move))])
  function use(name, move = fx.move) {
    fx.move = move
    if (name) {
      fx.name = name
      fx.curve = presets[name](marks)
    }
    show()
    replay()
  }
  $('#fx-idea').onclick = () => {
    const { name, move } = suggest(suggestFor(), fx.name + fx.move)
    use(name, move)
  }
  function show() {
    for (const [name, el] of names) el.setAttribute('aria-pressed', String(name === fx.name))
    for (const [move, el] of steps) el.setAttribute('aria-pressed', String(move === fx.move))
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w) return
    const sharp = Math.min(3, devicePixelRatio || 1)
    canvas.width = w * sharp
    canvas.height = h * sharp
    const g = canvas.getContext('2d')
    const style = getComputedStyle(pad)
    g.scale(sharp, sharp)
    g.fillStyle = style.getPropertyValue('--line')
    g.fillRect(0, h / 2 - 1, w, 2)
    for (const m of marks) g.fillRect(m * w, 0, 1.5, h)
    const y = (v) => h - 6 - v * (h - 12)
    g.beginPath()
    fx.curve.forEach((v, i) => g.lineTo((i / (points - 1)) * w, y(v)))
    g.strokeStyle = style.getPropertyValue('--ink')
    g.lineWidth = 4
    g.lineJoin = g.lineCap = 'round'
    g.stroke()
    g.lineTo(w, h / 2)
    g.lineTo(0, h / 2)
    g.globalAlpha = 0.16
    g.fillStyle = style.getPropertyValue('--accent')
    g.fill()
  }

  let last = null
  function paint(e) {
    const box = pad.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * (points - 1)
    let v = Math.max(0, Math.min(1, 1 - (e.clientY - box.top - 6) / (box.height - 12)))
    // The plain sound is easy to hit.
    if (Math.abs(v - 0.5) < 0.05) v = 0.5
    const from = last ?? { x, v }
    const a = Math.round(Math.min(from.x, x)),
      b = Math.round(Math.max(from.x, x))
    for (let i = a; i <= b; i++) {
      const share = Math.abs(x - from.x) < 0.5 ? 1 : (i - from.x) / (x - from.x)
      fx.curve[i] = from.v + (v - from.v) * Math.max(0, Math.min(1, share))
    }
    last = { x, v }
    fx.name = null
    show()
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    last = null
    paint(e)
  }
  pad.onpointermove = (e) => {
    if (last && e.buttons) paint(e)
  }
  pad.onpointerup = pad.onpointercancel = () => {
    if (last) replay()
    last = null
  }
  new ResizeObserver(show).observe(pad)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', show)
  show()

  return {
    fx,
    marks(next) {
      if (next.length) marks = next
      if (fx.name) fx.curve = presets[fx.name](marks)
      show()
    },
    playhead(share) {
      head.style.visibility = share === null ? '' : 'visible'
      if (share !== null) head.style.left = share * 100 + '%'
    },
  }
}
