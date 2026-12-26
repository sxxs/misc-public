// The remix as a small film: the birds sing the notes, and every step of the
// music brings more glitter. Everything is a function of the time.
const W = 720,
  H = 1280
const P = (d) => new Path2D(d)
const bird = {
  legs: P('M58 86v22m-7 2 7-4 9 4M72 86v22m-7 2 7-4 9 4'),
  wing: P('M32 66 2 84l9 11 34-12z'),
  body: P('M24 70C26 44 44 26 66 22 70 9 92 7 98 24c6 18 2 42-14 56-18 14-50 12-60-10Z'),
  belly: P('M99 34c5 17-1 34-15 46-11 9-26 9-36 5 24-4 43-25 40-48Z'),
  flap: P('M32 60c15-14 36-13 44-6-4 20-25 28-44 6Z'),
  up: P('m97 19 23-7-20 17z'),
  beak: P('m99 30 17 7-19-1z'),
  crown: P('M66 12 62-14 74-2 82-20 90-2 102-14 98 12Z'),
}
const heart = P('M0 9C-22-6-10-20 0-9 10-20 22-6 0 9Z')
const star = P('M0-12 3.4-3.6 12-3.4 5.3 2.1 7.6 11 0 5.8-7.6 11-5.3 2.1-12-3.4-3.4-3.6Z')
const coats = [
  ['#ef4b2b', '#b22d1a', '#ffe3c4'],
  ['#3f7be0', '#1f4da3', '#e4ecfb'],
  ['#ffc93c', '#e08e0b', '#fff6d6'],
  ['#ff6fb1', '#c93a80', '#ffe3f0'],
  ['#43c59e', '#1f8a6b', '#e0fff4'],
  ['#a06bff', '#6b3bc9', '#efe4ff'],
]
const chance = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const ease = (x) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

// Take a drawing of the page with the colours it has right now.
async function photograph(svg, box, width, height) {
  const copy = svg.cloneNode(true)
  const from = [svg, ...svg.querySelectorAll('*')],
    to = [copy, ...copy.querySelectorAll('*')]
  from.forEach((el, i) => {
    const style = getComputedStyle(el)
    for (const name of ['fill', 'stroke', 'strokeWidth', 'opacity'])
      to[i].style[name] = style[name]
    to[i].removeAttribute('class')
  })
  copy.style.visibility = 'visible'
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('viewBox', box)
  copy.setAttribute('width', width)
  copy.setAttribute('height', height)
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(image, 0, 0, width, height)
  return canvas
}

export async function painter(canvas, { world, festive, pages, cues, pulse, duration }) {
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  const landscape = document.querySelector(`#landscape [data-world='${world}']`)
  const sky = getComputedStyle(landscape).backgroundColor
  const [scenery, tree] = await Promise.all([
    photograph(landscape, `${[566, 582, 640, 590][world]} 0 394 700`, W, H),
    festive && photograph(document.querySelector('#festive .tree'), '-130 0 260 380', 260, 380),
    document.fonts.load('700 60px Familjen'),
  ])
  const { from: first = 0, beat = 0.6 } = pulse ?? {}
  const voices = ['lead', 'second'].map((key) => pages.flatMap((p) => p[key]).sort((a, b) => a.at - b.at))
  const lanes = voices.map((notes, i) => {
    const pitches = notes.map((n) => n.pitch)
    const low = Math.min(...pitches),
      high = Math.max(...pitches)
    const [top, height] = i ? [800, 170] : [420, 260]
    return (pitch) => top + height * (1 - (pitch - low) / Math.max(4, high - low))
  })
  const scenes = cues.map((c) => ({
    time: c.time,
    name: c.name,
    head: c.head,
    power: c.power ?? { solo: 0, theme: 1, answer: 2, second: 2, step: Math.min(2, c.step ?? 1), finale: 3 }[c.kind] ?? 1,
  }))
  const words = [['Nur ich!'], ['Akkorde!', 'Mit Musik!'], ['Beat!', 'Weiter!'], ['ALLE!']]
  const remix = cues.some((c) => c.kind === 'solo')

  function drawBird(x, y, size, coat, { open = 0, flap = 0, tilt = 0, glasses, crown } = {}) {
    const [body, wing, belly] = coats[coat]
    g.save()
    g.translate(x, y)
    g.rotate(tilt)
    g.scale(size, size)
    g.translate(-64, -108)
    g.lineWidth = 4
    g.strokeStyle = '#23143a'
    g.stroke(bird.legs)
    g.fillStyle = wing
    g.fill(bird.wing)
    g.fillStyle = body
    g.fill(bird.body)
    g.fillStyle = belly
    g.fill(bird.belly)
    g.save()
    g.translate(74, 56)
    g.rotate(flap)
    g.translate(-74, -56)
    g.fillStyle = wing
    g.fill(bird.flap)
    g.restore()
    g.fillStyle = '#23143a'
    g.save()
    g.translate(97, 24)
    g.rotate(-0.55 * open)
    g.translate(-97, -24)
    g.fill(bird.up)
    g.restore()
    g.fill(bird.beak)
    g.beginPath()
    if (glasses) {
      g.roundRect(70, 17, 15, 12, 4)
      g.roundRect(87, 17, 13, 12, 4)
      g.rect(56, 19, 46, 3)
    } else g.arc(86, 25, 4, 0, 7)
    g.fill()
    if (glasses) {
      g.fillStyle = '#ffffffb0'
      g.fillRect(73, 20, 4, 3)
      g.fillRect(90, 20, 4, 3)
    }
    if (crown) {
      g.fillStyle = '#ffd34d'
      g.fill(bird.crown)
      g.fillStyle = '#ff4f9a'
      for (const [cx, cy] of [[74, 6], [82, 4], [90, 6]]) {
        g.beginPath()
        g.arc(cx, cy, 2.6, 0, 7)
        g.fill()
      }
    }
    g.restore()
  }
  function shape(path, x, y, size, turn, color, alpha = 1) {
    g.save()
    g.globalAlpha *= alpha
    g.translate(x, y)
    g.rotate(turn)
    g.scale(size, size)
    g.fillStyle = color
    g.fill(path)
    g.restore()
  }
  function headline(text, size, y, wobble) {
    g.font = `700 ${size}px Familjen, sans-serif`
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    const letters = [...text]
    const widths = letters.map((c) => g.measureText(c).width)
    let x = (W - widths.reduce((a, b) => a + b, 0)) / 2
    letters.forEach((c, i) => {
      g.save()
      g.translate(x, y + Math.sin(wobble + i * 0.7) * size * 0.09)
      g.strokeStyle = '#23143a'
      g.lineWidth = size * 0.2
      g.strokeText(c, 0, 0)
      g.fillStyle = ['#ffe14d', '#ff8ac2', '#7ff0ff', '#b6ff8a'][i % 4]
      g.fillText(c, 0, 0)
      g.restore()
      x += widths[i]
    })
  }

  return (t, level = 0) => {
    const k = Math.max(0, scenes.findLastIndex((s) => s.time <= t + 0.02))
    const scene = scenes[k] ?? { time: 0, power: 1 }
    const since = t - scene.time
    const before = scenes[k - 1]?.power ?? 0
    // How much of every stage is there: grows within a second.
    const amount = (stage) => (scene.power >= stage ? (before >= stage ? 1 : ease(since / 0.9)) : before >= stage ? 1 - ease(since / 0.9) : 0)
    const one = amount(1),
      two = amount(2),
      three = amount(3)
    const pos = (t - first) / beat
    const bounce = pos > 0 ? Math.abs(Math.cos(Math.PI * pos)) ** 2 : 0

    g.globalAlpha = 1
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)
    const zoom = 1.02 + 0.025 * two * bounce
    g.drawImage(scenery, (W - W * zoom) / 2, H - H * zoom, W * zoom, H * zoom)
    if (tree) g.drawImage(tree, W - 280, H - 560)

    // Coloured light over the scenery
    if (one > 0) {
      const light = g.createLinearGradient(0, 0, W, H)
      const hue = 300 + t * 14
      light.addColorStop(0, `hsl(${hue} 95% 62%)`)
      light.addColorStop(0.5, `hsl(${hue + 55} 95% 60%)`)
      light.addColorStop(1, `hsl(${hue + 130} 95% 58%)`)
      g.globalAlpha = 0.24 * one + 0.2 * two + 0.1 * three
      g.fillStyle = light
      g.fillRect(0, 0, W, H)
    }
    // Slow rays from the disco ball
    if (two > 0) {
      g.save()
      g.translate(W / 2, 250)
      g.rotate(t * 0.16)
      g.globalAlpha = 0.2 * two
      for (let i = 0; i < 14; i++) {
        g.rotate((2 * Math.PI) / 14)
        g.fillStyle = i % 2 ? '#fff3a8' : '#ffb3dc'
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(1500, -150)
        g.lineTo(1500, 150)
        g.fill()
      }
      g.restore()
    }
    if (three > 0) {
      const colors = ['#ff4d4d', '#ff9a3c', '#ffe14d', '#5fd66b', '#4aa8ff', '#9b6bff']
      g.lineWidth = 27
      g.globalAlpha = 0.8
      colors.forEach((c, i) => {
        g.strokeStyle = c
        g.beginPath()
        g.arc(W / 2, 820, 430 - i * 26, Math.PI, Math.PI * (1 + three))
        g.stroke()
      })
      // Clouds at both feet
      g.globalAlpha = three
      g.fillStyle = '#fff'
      for (const side of [0, W])
        for (const [dx, dy, r] of [[-70, 10, 46], [-20, -14, 62], [45, -4, 56], [98, 16, 40]]) {
          g.beginPath()
          g.arc(side + (side ? -dx : dx) , 832 + dy, r * three, 0, 7)
          g.fill()
        }
    }
    if (two > 0) {
      const y = -110 + 330 * two
      g.globalAlpha = 1
      g.strokeStyle = '#23143a'
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(W / 2, 0)
      g.lineTo(W / 2, y)
      g.stroke()
      g.save()
      g.beginPath()
      g.arc(W / 2, y + 30, 82, 0, 7)
      g.fillStyle = '#8a86b8'
      g.fill()
      g.clip()
      for (let r = -4; r <= 4; r++)
        for (let c = -6; c <= 6; c++) {
          const width = Math.cos((r / 5) * 1.35)
          const turn = (((c / 6.5) * 1.5 + t * 0.5 + 9) % 0.23) + (c / 6.5) * 1.5
          const shine = chance(r * 31 + c * 7 + Math.floor(t * 2.2 + chance(r + c * 9) * 5))
          g.fillStyle = `hsl(${(shine * 90 + 260 + t * 30) % 360} 90% ${62 + shine * 34}%)`
          g.fillRect(W / 2 + Math.sin(turn) * 84 * width, y + 30 + r * 19 - 8, 14 * width * Math.max(0.2, Math.cos(turn)), 15)
        }
      g.restore()
    }
    // Hearts and stars float up all the time
    for (let i = 0; i < 26; i++) {
      const share = i < 10 ? one : i < 18 ? two : three
      if (share <= 0) continue
      const speed = 60 + chance(i) * 90
      const y = H + 40 - ((t * speed + chance(i + 40) * 1400) % (H + 90))
      const x = chance(i + 80) * W + Math.sin(t * 1.3 + i) * 34
      shape(i % 3 ? heart : star, x, y, (1.1 + chance(i + 7) * 1.7) * share, Math.sin(t + i) * 0.4, ['#ff5fa2', '#ffd34d', '#ffffff', '#ff8ac2'][i % 4], 0.85)
    }

    // The notes run towards the birds and leave a trail of colour
    const hero = 185,
      pace = remix && k === 0 ? 200 : 165
    voices.forEach((notes, voice) => {
      if (!notes.length) return
      const lane = lanes[voice]
      const heroX = voice ? hero + 60 : hero
      for (const n of notes) {
        const x = heroX + (n.at - t) * pace,
          end = heroX + (n.end - t) * pace - 6
        if (end < -40 || x > W + 40) continue
        const y = lane(n.pitch),
          thick = voice ? 20 : 28
        const reach = Math.min(1, ease((n.at - t + 0.4) / 0.2) || 1)
        g.globalAlpha = x > W - 90 ? Math.max(0, (W + 40 - x) / 130) : reach
        g.fillStyle = '#23143a'
        g.beginPath()
        g.roundRect(x - 5, y - thick / 2 - 5, Math.max(16, end - x) + 10, thick + 10, 10)
        g.fill()
        const played = n.at <= t
        g.fillStyle = played ? `hsl(${(n.at * 90 + voice * 120) % 360} 95% 65%)` : voice ? '#7fb2ff' : n.own === false ? '#ffd34d' : '#fff'
        g.beginPath()
        g.roundRect(x, y - thick / 2, Math.max(6, end - x), thick, 7)
        g.fill()
        // Every note bursts into hearts, stars and glitter
        const age = t - n.at
        if (age >= 0 && age < 1.3)
          for (let i = 0; i < 4 + scene.power * 3; i++) {
            const seed = n.at * 53 + i * 17 + voice * 5
            const a = chance(seed) * 2 * Math.PI,
              r = (40 + chance(seed + 1) * 150) * ease(age / 0.9)
            g.globalAlpha = 1
            shape(i % 3 === 0 ? heart : star, heroX + 40 + Math.cos(a) * r, y - 30 + Math.sin(a) * r + age * age * 60, 0.7 + chance(seed + 2) * 1.2, a + age * 2, coats[(i + voice) % 6][0], 1 - age / 1.3)
          }
      }
      g.globalAlpha = 1
      const i = notes.findLastIndex((n) => n.at <= t + 0.09)
      const now = notes[i],
        next = notes[i + 1] ?? now
      const landed = lane((now ?? next).pitch),
        goal = lane(next.pitch)
      // Jump in time for the next note
      const jump = Math.max(0, Math.min(1, 1 - (next.at - t) / 0.2))
      const hop = now && now !== next && next.at > t ? jump : 0
      const y = landed + (goal - landed) * ease(hop) - Math.sin(Math.PI * hop) * 46
      const sings = now && t < now.end
      const visible = !voice || notes[0].at - t < 1.2
      if (visible)
        drawBird(heroX, y - (voice ? 12 : 16), (voice ? 1.35 : 1.75) * (1 + 0.05 * (sings ? Math.min(1, level * 5) : 0)), voice, {
          open: sings ? 0.45 + 0.55 * Math.abs(Math.sin(t * 13)) : 0,
          flap: sings || hop ? Math.sin(t * 16) * 0.3 : Math.sin(t * 2) * 0.05,
          tilt: Math.sin(Math.PI * pos) * 0.07 * one,
          glasses: scene.power >= 2,
          crown: scene.power >= 3,
        })
    })

    // The choir comes up from below
    if (two > 0)
      for (let i = 0; i < 5; i++) {
        const share = i % 2 ? three : two
        const swing = Math.sin(Math.PI * (pos + (i % 2)))
        drawBird(78 + i * 141, H + 150 - 172 * share - 26 * Math.abs(swing) * share, 1.05, [2, 3, 4, 5, 2][i], {
          open: 0.5 + 0.5 * swing,
          flap: swing * 0.45,
          tilt: swing * 0.13,
          glasses: i === 2,
        })
      }
    // Confetti in the last round
    if (three > 0) {
      for (let i = 0; i < 80; i++) {
        const y = ((t * (130 + chance(i) * 160) + chance(i + 5) * 1500) % (H + 60)) - 40
        const x = chance(i + 9) * W + Math.sin(t * 2 + i) * 28
        g.save()
        g.globalAlpha = three
        g.translate(x, y)
        g.rotate(t * 3 + i)
        g.scale(1, Math.cos(t * 5 + i))
        g.fillStyle = coats[i % 6][0]
        g.fillRect(-9, -5, 18, 10)
        g.restore()
      }
    }
    // Title: the step at its beginning, the name of the piece at the end
    g.globalAlpha = 1
    const rest = duration - t
    if (rest < 3.2) headline('Summphonie', 104 * ease((3.2 - rest) / 0.5) + 1, 330, t * 5)
    else if (since < 2.6 && scene.head !== false) {
      const text = scene.name ? scene.name + '!' : words[scene.power][remix ? 0 : words[scene.power].length - 1]
      const size = 120 * ease(since / 0.25) * (1 + 0.25 * Math.exp(-since * 7)) * ease((2.6 - since) / 0.3)
      if (size > 2) headline(text, size, 1045, t * 5)
    }
    g.font = '700 26px Familjen, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.fillStyle = '#ffffffd0'
    g.strokeStyle = '#23143a90'
    g.lineWidth = 5
    if (rest >= 3.2) {
      g.strokeText('Summphonie', W / 2, 52)
      g.fillText('Summphonie', W / 2, 52)
    }
  }
}

const kinds = [
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01F,opus',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
]
export const canFilm = () =>
  !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && kinds.some((k) => MediaRecorder.isTypeSupported(k)))

// Picture and sound into one file. `tap` is the node that carries the music.
export function camera(canvas, ctx, tap) {
  const sound = ctx.createMediaStreamDestination()
  tap.connect(sound)
  const picture = canvas.captureStream(30)
  const stream = new MediaStream([...picture.getVideoTracks(), ...sound.stream.getAudioTracks()])
  const mimeType = kinds.find((k) => MediaRecorder.isTypeSupported(k))
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4500000, audioBitsPerSecond: 160000 })
  const chunks = []
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const done = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(';')[0] }))
    recorder.onerror = (e) => reject(e.error ?? new Error('recorder'))
  })
  done.catch(() => {})
  recorder.start(1000)
  return {
    stop() {
      if (recorder.state !== 'inactive') recorder.stop()
      const release = () => {
        tap.disconnect(sound)
        for (const track of stream.getTracks()) track.stop()
      }
      return done.finally(release)
    },
  }
}
