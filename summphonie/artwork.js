// Flat scenery. Every colour is a variable, so light, dark and each world share one drawing.
let seed = 41
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const path = (tone, d, attr = '') => `<path class="${tone}" d="${d}" ${attr}/>`
const dot = (tone, x, y, r, attr = '') => `<circle class="${tone}" cx="${x}" cy="${y}" r="${r}" ${attr}/>`

// The left half in the lit tone, the right half in the shadow tone.
const fir = (x, y, h, lit, shade) => {
  const half = 'L16 32H10L27 60H17L38 94H4V108H0Z'
  return `<g transform="translate(${x} ${y - h}) scale(${h / 108})">
    ${path(lit, 'M0 0' + half, 'transform="scale(-1 1)"')}${path(shade, 'M0 0' + half)}</g>`
}
const cloud = (tone, x, y, s) =>
  path(
    tone,
    'M0 0a34 34 0 0 1 40-34 52 52 0 0 1 98-14 40 40 0 0 1 62 26 24 24 0 0 1 24 22Z',
    `transform="translate(${x} ${y}) scale(${s})"`,
  )

const forest = () =>
  dot('disc', 770, 330, 92) +
  path('far', 'M0 500Q180 410 380 470T760 440T1200 460V700H0Z') +
  repeat(17, (i) => fir(20 + i * 74, 520 + (i % 3) * 12, 90 + random() * 70, 'far', 'far')) +
  path('mid', 'M0 560Q260 500 520 560T1200 530V700H0Z') +
  repeat(11, (i) => fir(40 + i * 114, 590 + (i % 2) * 14, 110 + random() * 70, 'mid', 'shade')) +
  path('near', 'M0 640Q330 580 640 635T1200 610V700H0Z') +
  [
    [70, 330],
    [215, 215],
    [985, 230],
    [1130, 350],
  ].map(([x, h]) => fir(x, 660, h, 'near', 'near')).join('') +
  repeat(16, (i) => dot('glow', 90 + i * 68, 470 + random() * 170, 3.5))

const palm = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})">
    ${path('near', 'M-7 0Q-22 130-66 262H-34Q4 130 7 0Z')}
    ${[-172, -128, -62, -14, 24]
      .map((a) => path('near', 'M0 0Q60-52 142 6Q112-6 92 2L86 20L76 0L56 12L50-6Q24-10 0 6Z', `transform="rotate(${a}) scale(1 ${a < -90 ? -1 : 1})"`))
      .join('')}</g>`
const beach = () =>
  dot('glow', 770, 480, 112) +
  path('far', 'M0 478H1200V700H0Z') +
  repeat(7, (i) => path('glow', `M${770 - 92 + i * 11} ${494 + i * 17}h${184 - i * 22}v6h-${184 - i * 22}z`)) +
  path('mid', 'M0 640Q240 560 560 610T1200 560V700H0Z') +
  path('near', 'M0 690Q90 640 260 668T420 700H0ZM1200 650Q1080 620 940 700H1200Z') +
  palm(214, 400, 1.15) +
  palm(1092, 440, 0.95)

const night = () =>
  repeat(54, (i) => dot('star', random() * 1200, random() * 420, i % 7 ? 2 : 4)) +
  path('glow', 'M800 236A74 74 0 1 0 866 352A66 66 0 1 1 800 236Z') +
  path('far', 'M0 520L150 420L240 480L400 372L560 500L700 430L850 520L1010 390L1200 500V700H0Z') +
  path('shade', 'M400 372L560 500L590 560L440 520ZM1010 390L1200 500V560L1060 520ZM150 420L240 480L262 540L190 500Z') +
  path('mid', 'M0 580Q300 500 620 580T1200 550V700H0Z') +
  path('near', 'M0 650Q340 600 700 650T1200 630V700H0Z') +
  repeat(21, (i) => fir(i * 60, 668, 50 + random() * 60, 'near', 'near'))

const tower = (x, y, w, h) =>
  path('wall', `M${x} ${y}h${w}v${h}h-${w}Z`) +
  path('wallshade', `M${x + w * 0.58} ${y}h${w * 0.42}v${h}h-${w * 0.42}Z`) +
  path('roof', `M${x - 9} ${y}L${x + w / 2} ${y - w * 1.35}L${x + w + 9} ${y}Z`) +
  path('near', `M${x + w * 0.22} ${y + 48}v-14a7 7 0 0 1 14 0v14Z`)
const castle = () =>
  cloud('far', 60, 420, 1.1) +
  cloud('far', 930, 380, 1.1) +
  tower(700, 440, 44, 170) +
  tower(812, 420, 44, 190) +
  tower(746, 370, 62, 240) +
  tower(676, 510, 36, 100) +
  tower(858, 500, 36, 110) +
  path('roof', 'M776 288V252L808 262L778 272V288Z') +
  cloud('far', 560, 610, 1.6) +
  cloud('far', 230, 590, 1.3) +
  cloud('mid', -60, 690, 2) +
  cloud('glow', 300, 700, 1.7) +
  cloud('mid', 880, 690, 1.9) +
  cloud('glow', 610, 712, 1.6) +
  path('glow', 'M0 690H1200V700H0Z')

// The tree of the style "Weihnachten", in every world.
const lights = [
  [0, 74], [-26, 118], [22, 128], [-44, 176], [0, 170], [42, 184],
  [-66, 236], [-22, 230], [26, 240], [70, 246], [-84, 300], [-36, 296], [12, 304], [58, 298], [94, 306],
]
const tree = `<svg class="tree" viewBox="-130 0 260 380">
  <path class="trunk" d="M-14 320h28v56h-28z"/>
  <path class="green" d="M0 30L-52 128H-30L-84 214H-54L-116 324H0Z"/>
  <path class="greener" d="M0 30L52 128H30L84 214H54L116 324H0Z"/>
  <path class="garland" d="M-40 140Q0 168 36 136M-66 222Q0 262 70 218M-98 300Q0 344 104 306"/>
  ${lights.map(([x, y], i) => `<circle class="light l${i % 3}" cx="${x}" cy="${y}" r="${i % 3 ? 7 : 5}"/>`).join('')}
  <path class="top" d="M0 0L8 19L29 21L13 34L18 54L0 43L-18 54L-13 34L-29 21L-8 19Z"/></svg>`
// Two copies on top of each other, so that the snow falls without a seam.
const snow = () => {
  const flakes = repeat(46, () => `<circle cx="${random() * 1200}" cy="${random() * 700}" r="${2 + random() * 4}"/>`)
  return `<svg class="snow" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice"><g>${flakes}<g transform="translate(0 -700)">${flakes}</g></g></svg>`
}

const scenes = [forest, beach, night, castle]
const bird = `<svg viewBox="0 0 124 112">
  <path class="legs" d="M58 86v22m-7 2 7-4 9 4M72 86v22m-7 2 7-4 9 4"/>
  <path class="wing" d="M32 66 2 84l9 11 34-12z"/>
  <path class="body" d="M24 70C26 44 44 26 66 22 70 9 92 7 98 24c6 18 2 42-14 56-18 14-50 12-60-10Z"/>
  <path class="belly" d="M99 34c5 17-1 34-15 46-11 9-26 9-36 5 24-4 43-25 40-48Z"/>
  <path class="wing flap" d="M32 60c15-14 36-13 44-6-4 20-25 28-44 6Z"/>
  <path class="beak up" d="m97 19 23-7-20 17z"/><path class="beak" d="m99 30 17 7-19-1z"/>
  <circle class="eye" cx="86" cy="25" r="4"/></svg>`

export function paint(names) {
  const drawing = (i, attr) =>
    `<svg class="art" data-world="${i}" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" ${attr}>${scenes[i]()}</svg>`
  document.querySelector('#landscape').innerHTML = names.map((_, i) => drawing(i, '')).join('')
  document.querySelector('#choices').innerHTML = names
    .map(
      (name, i) => `<button class="card" aria-pressed="${i === 0}">
        ${drawing(i, 'aria-hidden="true"')}<span>${name}</span></button>`,
    )
    .join('')
  document.querySelector('#festive').innerHTML = snow() + tree
  for (const el of document.querySelectorAll('.singer')) el.innerHTML = bird
  const count = 44
  document.querySelector('.bars').innerHTML = repeat(count, (i) => {
    const swell = Math.sin((i / (count - 1)) * Math.PI) ** 0.7
    const h = 10 + 84 * swell * Math.abs(Math.sin(i * 0.52) * 0.7 + Math.sin(i * 1.31) * 0.3)
    return `<i style="--h:${h.toFixed(1)}%"></i>`
  })
}
