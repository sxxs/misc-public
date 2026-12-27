const paths = {
  gallery: '<rect x="5" y="5" width="16" height="15" rx="2" transform="rotate(6 13 12)"/><path d="m5 17 6-5 3 3 3-2 3 4M2 14 2 4q0-2 2-2h10"/><circle cx="16" cy="10" r="1"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  muted: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  help:'<path stroke-width="3" d="M7.5 8a4.6 4.5 0 1 1 7 3.6Q12 13 12 15M12 20v.2"/>',
  solo:'<circle cx="12" cy="7" r="4"/><path d="M4 21q0-7 8-7t8 7Z"/>',
  duo:'<circle cx="9" cy="7" r="3.5"/><path d="M2 20q0-6 7-6t7 6ZM16 4q6 3 0 6m2 4q4 1 4 6h-3"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  undo:'<path d="M3 4v7h7m-7 0q4-6 10-5a8 8 0 0 1 0 16" transform="translate(0 -1)"/>',
  turn:'<path d="M20 3v7h-7m7 0a8.6 8.6 0 1 0 0 5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  bin:'<path d="M3 6h18M10 3h4M6 6l1 15h10l1-15m-8 4v7m4-7v7"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-12 5 2 2 4-4"/>',
  pencil:'<path d="m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5"/>',
  fit:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="3"/>',
}
export const icon = key => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</svg>`

const face = `<g fill="currentColor"><ellipse cx="-11" cy="-2" rx="2" ry="3.5"/><ellipse cx="11" cy="-2" rx="2" ry="3.5"/></g><path d="M-5 4Q0 11 5 4"/>`
const art = {
  tower:`<g transform="translate(57 62) rotate(5)"><path d="M-20 19v11h-8m39-11v11h9M-34-4q-9-2-10-12M34-3q10 3 12-8"/>
    <rect x="-34" y="-19" width="68" height="38" rx="4" fill="#67bdff"/>
    <ellipse cx="-11" cy="0" rx="2" ry="3" fill="currentColor"/><ellipse cx="11" cy="0" rx="2" ry="3" fill="currentColor"/>
    <circle cx="0" cy="6" r="3"/>
    <path d="m-4-19 18-34 34 31Z" fill="#ffcc3b"/>
    </g><path d="m36 17-11-8m4 18-14-2m83 9 10-10m-3 20 12-2"/>`,
  creative:`<g transform="translate(49 51) rotate(-10)">
    <rect x="-32" y="-29" width="61" height="57" rx="7" fill="#ff6249"/>
    <path d="M-31-3q-16-5-12-17m72 20q19 1 20-10M-19 28l-4 9h-8m42-9v9h9"/>
    ${face}
    <g transform="translate(48 -11) rotate(34)">
    <path d="M-7 22v-52H7v52L0 36Z" fill="#ffcc38"/><path d="M-7-19h14v-7q0-10-14 0Z" fill="#fffdf3"/>
    <path d="M-7 22H7L0 36Z" fill="#fff2cb"/><path d="m-2 32 2 4 2-4ZM0-16v33"/></g>
    </g><path d="M15 19 9 10m18 7-1-9m73 56 10 5m-6-15 9-1"/>`,
  together:`<g transform="translate(35 54) rotate(-9)">
    <path d="M-8 27v10h-7M9 27l4 9h6M-27 4l-7-8"/><circle r="28" fill="#ffcd38"/>${face}</g>
    <g transform="translate(88 56) rotate(8)">
    <path d="M-10 21v11h-7M8 21l4 9h6M21-1q10 3 12-8"/>
    <path d="M-30 21 0-33l30 54Z" fill="#ff6a55"/><g transform="translate(0 6) scale(.8)">${face}</g></g>
    <path fill="#fffdf4" d="M59 25q-23-14-10-19 6-2 10 5 7-13 14-4 5 6-14 18Z"/>`,
  cinema:`<g transform="translate(54 54) rotate(8)">
    <path d="M-12 25v10h-9M9 26l5 9h8m-50-35q-8 4-13-7M27 1q8 6 17-11"/>
    <circle r="30" fill="#a18afa"/>
    <g fill="#fffef3"><circle cx="-12" cy="-5" r="12"/><circle cx="12" cy="-5" r="12"/></g>
    <path d="M-5 12q5 4 10-1m-28-20-6-4m52 4 6-4"/>
    <g fill="currentColor"><circle cx="-8" cy="-7" r="3"/><circle cx="16" cy="-7" r="3"/></g>
    </g><g transform="rotate(14 94 18)"><path fill="#fffdf3" d="M86 34q-18-5-11-18 2-7 11-7 12-14 23 0 17 1 12 16-2 9-19 9H96l-12 8Z"/>
    <path d="M93 16q0-5 5-5 8 1 3 7l-4 3v1m0 5v.1"/></g><path d="m17 27-9-5m18-3-4-10"/>`
}
export const mascot = mode => `<svg aria-hidden="true" viewBox="0 0 128 98" class="mascot" stroke="currentColor" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" fill="none">${art[mode]}</svg>`
