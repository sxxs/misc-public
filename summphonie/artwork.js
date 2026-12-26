// The same seed keeps the scenery still when controls or playback change.
let seed = 41
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const path = (d, color, attr = '') => `<path d="${d}" fill="${color}" ${attr}/>`
const dot = (x, y, r, c, a = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${a}"/>`
const grad = (id, ...colors) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const sparkle = (x, y, s, c) =>
  path('M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12', c, `transform="translate(${x} ${y}) scale(${s})"`)
function fir(x, y, h, color, w = 1) {
  const half = repeat(
    6,
    (i) =>
      `L${(i + 2) * 2.8} ${(i + 1) * 15 + 5}Q${i * 3} ${(i + 1) * 15 + 2} ${(i + 1) * 1.5} ${(i + 1) * 15 - 3}`,
  )
  return `<g transform="translate(${x} ${y - h}) scale(${(w * h) / 100} ${h / 100})">${path('M0 0' + half + 'L3 100H-1Z', color)}${path('M0 0' + half + 'L3 100H-1Z', color, 'transform="scale(-1 1)"')}</g>`
}
function cloud(x, y, s, c) {
  return path(
    'M0 0Q7-18 25-16C24-48 61-62 85-44C100-114 211-113 217-39C241-57 277-44 285-20Q312-22 326-6C274 2 47 4 0 0',
    c,
    `transform="translate(${x} ${y}) scale(${s})"`,
  )
}
function backdrop() {
  const clouds = [
    [-140, 235, 1.3],
    [65, 276, 0.5],
    [268, 230, 0.24],
    [1100, 223, 0.46],
    [1210, 313, 1.32],
    [1190, 354, 0.43],
    [-170, 462, 1.3],
    [101, 466, 0.58],
    [1190, 494, 1.3],
    [1030, 494, 0.65],
  ]
  const treeline = (d, base, slope, count, hue, size) =>
    path(d, hue) +
    repeat(count, (i) => {
      const x = (i / count) * 1440,
        dist = Math.min(x, 1440 - x)
      if (dist > 415) return ''
      return fir(x, base + dist * slope, size * (0.22 + random() * 0.85) * (1 - dist / 525), hue, 1.03)
    })
  document.querySelector('#landscape').innerHTML =
    `<svg viewBox="0 0 1440 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>${grad('clouds', '#fffef9', '#fff1e0aa')}${grad('near', '#8877bf', '#65569f')}${grad('edge', '#64549c', '#40366f')}</defs>
  ${repeat(92, (i) => {
    const x = random() * 1440,
      y = random() * 600
    if (Math.abs(x - 720) < 340) return ''
    return i % 4
      ? dot(x, y, random() * 2 + 0.7, 'white', 0.85)
      : sparkle(x, y, random() * 0.7 + 0.28, 'white')
  })}
  ${clouds.map(([x, y, s]) => cloud(x, y, s, 'url(#clouds)')).join('')}
  ${path('M0 497Q84 479 155 512T335 558T630 620C785 671 886 623 1057 563S1300 527 1440 469V900H0', '#ffcfbc')}
  ${path('M0 501Q85 509 199 566T546 634L835 640Q972 603 1093 596C1224 592 1324 484 1440 513V900H0', '#e7b6c4')}
  ${treeline('M0 576Q167 605 313 654Q557 739 823 713T1196 627Q1363 570 1440 566V900H0', 592, 0.265, 250, '#c9a5ce', 60)}
  ${treeline('M0 617C208 635 308 757 562 766L863 748C1060 764 1300 621 1440 616V900H0', 638, 0.32, 180, '#a48ad0', 110)}
  ${treeline('M0 687Q130 711 293 800T770 819Q952 838 1193 757T1440 671V900H0', 710, 0.407, 116, '#8775bd', 162)}
  ${path('M0 708Q150 726 292 805T881 831Q1042 803 1200 761T1440 701V900H0', 'url(#near)')}
  ${treeline('M0 776Q86 779 246 859T631 906L1069 893Q1230 873 1326 807Q1376 777 1440 771V900H0', 807, 0.42, 90, '#64549c', 186)}
  ${fir(38, 835, 283, '#64549c')}${fir(1351, 852, 253, '#64549c')}${fir(1436, 837, 316, '#64549c')}
  ${path('M0 784Q120 796 262 862T970 913C1180 916 1317 803 1440 783V900H0', 'url(#edge)')}
  ${repeat(100, (i) => {
    const dx = random() * 345,
      x = i % 2 ? dx : 1440 - dx,
      y = 650 + random() * 260 + dx * 0.53
    return i % 9 ? dot(x, y, random() * 2.2 + 1, '#ffecad', 0.8) : sparkle(x, y, 0.75, '#ffecad')
  })}
  </svg>`
}
const stars = (n) =>
  repeat(n, (i) => {
    let x = random() * 240,
      y = random() * 89
    return i % 6
      ? dot(x, y, 0.3 + random(), '#fff9e3', 0.9)
      : sparkle(x, y, 0.19 + random() * 0.26, '#fffada')
  })
function woods() {
  return (
    grad('trees', '#288787', '#acedd0', '#ffef97') +
    path('M0 0H240V144H0', 'url(#trees)') +
    repeat(25, (i) => fir(i * 10, 112, random() * 47 + 37, '#63b2a1')) +
    path('M0 72 Q64 90 125 86T240 62V144H0', '#348c81') +
    path(
      'M116 85 Q154 86 119 92 T135 103 Q172 110 110 138H62Q161 112 112 106T112 92T116 85',
      '#ffeda3',
    ) +
    repeat(14, (i) =>
      fir(
        i % 2 ? i * 6 : 240 - i * 6,
        110,
        120 - i * 5 + random() * 18,
        i < 6 ? '#123e54' : '#186460',
        1.25,
      ),
    ) +
    path('M0 83Q81 92 126 127Q173 96 240 86V144H0', '#093749') +
    repeat(33, (i) => {
      let x = random() * 240,
        y = random() * 86 + 14
      return dot(x, y, 5, '#fffd86', 0.13) + dot(x, y, 1.6, '#fffda5')
    }) +
    sparkle(86, 45, 0.55, 'white') +
    sparkle(161, 60, 0.38, 'white')
  )
}
function palm(x, y, s) {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    path('M-3 0 Q-8 43-34 75H-18Q0 41 2 0', '#582d52') +
    repeat(7, (i) =>
      path(
        'M0 0Q34-25 55 11Q44 4 33 4L32 1L31 4L20 3L18-1L18 3Q9 2 0 6',
        '#582d52',
        `transform="rotate(${i * 44 - 38}) scale(${i == 2 ? 0.69 : 1})"`,
      ),
    ) +
    '</g>'
  )
}
function coast() {
  return (
    grad('sunset', '#fc8882', '#ffbd72', '#ffe8a0') +
    path('M0 0H240V144H0', 'url(#sunset)') +
    dot(132, 63, 38, '#ffee9d', 0.25) +
    dot(132, 63, 26, '#fff6b8') +
    cloud(149, 49, 0.23, '#ffd18a') +
    path('M0 72Q24 47 54 56T103 75H150Q194 54 210 58T240 50V109H0', '#d96a6a') +
    path('M0 74H240V144H0', '#ff9468') +
    repeat(32, (i) => {
      let y = random() * 37 + 74
      return path(`M${random() * 230} ${y}h${random() * 40}v1h-20Z`, '#ffd08066')
    }) +
    repeat(18, (i) =>
      path(`M${121 + random() * 12} ${74 + i * 2}h${random() * 22 + 3}v1.5h-27`, '#fff5b1'),
    ) +
    path('M0 74Q23 70 54 90T177 119L240 86V144H0', '#843e59') +
    palm(51, 32, 1) +
    palm(12, 57, 0.67) +
    path('M0 85Q80 114 155 110T240 77V144H0', '#562f51') +
    path('M87 35q4-3 8 1q3-5 8-4q-5 2-7 7zM100 47q3-2 6 0q1-3 5-3l-5 6z', '#943e58')
  )
}
function night() {
  return (
    grad('night', '#222170', '#6250b5', '#ed99d6') +
    path('M0 0H240V144H0', 'url(#night)') +
    stars(88) +
    dot(139, 43, 35, '#fefad6', 0.06) +
    dot(139, 43, 27, '#fefad6', 0.09) +
    path('M145 21A22 22 0 1 0 160 55A23 23 0 0 1 145 21', '#fff4ba') +
    sparkle(69, 29, 0.59, '#fff7b2') +
    sparkle(180, 48, 0.43, 'white') +
    path('M0 54L41 82L78 62L125 95L183 68L199 81L240 59V144H0', '#7250a8') +
    path('M0 44L66 82L91 79L154 106L212 73L240 54V144H0', '#423987') +
    repeat(27, (i) => fir(i * 9.5, 130, Math.abs(i - 13) * 4 + random() * 26 + 15, '#201e5e')) +
    path('M0 66Q109 145 240 81V144H0', '#18184d')
  )
}
function castle() {
  const tower = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-9" y="0" width="18" height="73" fill="#ffe4c1"/>
    <rect y="0" width="9" height="73" fill="#d685ac"/>
    ${path('M-12 1L0-28L12 1Z', '#8a457d')}${path('M-12 1L0-28L0 1Z', '#bb5078')}
    ${path('M-4 18V10q2-6 4 0V18', '#96517d')}
    ${path('M0-26v-14l12 4-11 3v7', '#d55072')}</g>`
  return (
    grad('rose', '#ac8cdb', '#fcaeb6', '#ffe9b4') +
    path('M0 0H240V144H0', 'url(#rose)') +
    stars(32) +
    cloud(-42, 80, 0.52, '#fff1c8') +
    cloud(136, 82, 0.48, '#fff1c8') +
    tower(97, 61, 0.87) +
    tower(129, 43, 1.03) +
    tower(153, 63, 0.89) +
    tower(115, 72, 0.72) +
    tower(140, 83, 0.68) +
    path('M0 100Q35 72 69 92Q92 82 110 99Q147 83 178 88T240 76V144H0', '#be71a2') +
    cloud(-29, 109, 0.44, '#ffd4ba') +
    cloud(89, 121, 0.58, '#ffdbc4') +
    cloud(-65, 132, 0.48, '#d987ac') +
    cloud(105, 143, 0.55, '#ce79a9') +
    sparkle(62, 50, 0.58, '#fffacd')
  )
}
export function paint(names) {
  backdrop()
  const scenes = [woods, coast, night, castle]
  document.querySelector('#choices').innerHTML = names
    .map(
      (name, i) => `
    <button class="card" aria-pressed="${i === 0}">
      <svg class="art" viewBox="0 0 240 144" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scenes[i]()}</svg>
      <span>${name}</span><svg class="tick"><use href="#check"/></svg>
    </button>`,
    )
    .join('')
  document.querySelector('.notes').innerHTML = `<svg viewBox="0 0 360 236">
    ${sparkle(39, 97, 0.86, '#ffad38')}${sparkle(257, 25, 0.74, '#ffbb35')}${sparkle(298, 162, 0.62, '#ff9762')}
    ${path('M0 30V0L29-6V22a8 6 -20 1 1-5-5V3L5 7V30a8 6 -20 1 1-5-5Z', '#8d69dc', 'transform="translate(67 29) rotate(-17) scale(.93)"')}
    ${path('M0 24V0Q20 9 14 19Q11 12 5 12V26A9 7-15 1 1 0 20Z', '#ff8061', 'transform="translate(302 33) rotate(13)"')}
    ${dot(95, 83, 3, '#ffad7b')}${dot(328, 96, 3, '#ffb35a')}${dot(58, 176, 3.8, '#b592f1')}
    </svg>`
  const heights = [
    7, 12, 22, 32, 19, 12, 29, 53, 72, 48, 30, 55, 95, 119, 81, 50, 33, 66, 79, 49, 26, 38, 53, 36, 23,
    12, 7,
  ]
  for (const bars of document.querySelectorAll('.bars')) {
    bars.innerHTML = heights
      .map(
        (h, i) =>
          `<i style="--h:${(h / 120) * 100}%;--i:${i};--opacity:${0.28 + 0.67 * Math.sin((i / 26) * Math.PI)}"></i>`,
      )
      .join('')
  }
}
