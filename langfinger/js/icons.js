// Small drawings for the cards, as SVG text: the things on their hangers and the end in the coffin.
import { CLOTHES } from './nights.js';
const C = { ink: '#090818', dark: '#0f0d26', night: '#1b1840', pat: '#2b2760', line: '#6d67b4', cream: '#fff1cf', light: '#eca034', deep: '#c9622c', torch: '#fdf4d6', moon: '#96bee1', bat: '#7854be', wing: '#4a2f86', yellow: '#ffcd28', red: '#d63c30', coffin: '#5a3a9e', green: '#1e826e', blue: '#3a4eaa', skin: '#e9a06f' };
// every shape twice: a cream rim with an ink line below, the colour on top, like the things in the game
const cut = (d, fill, r = .1) => `<path d="${d}" fill="none" stroke="${C.cream}" stroke-width="${r * 2.2}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${r}" stroke-linejoin="round" stroke-linecap="round"/>`;

const n = v => Math.round(v * 100) / 100;
const wings = [-1, 1].map(s => `M${s * .05} -.03Q${s * .16} -.2 ${s * .27} -.21Q${s * .42} -.16 ${s * .52} .03Q${s * .43} -.01 ${s * .385} .1Q${s * .3} .02 ${s * .235} .13Q${s * .16} .06 ${s * .06} .13Z`).join('');
const ears = [-1, 1].map(s => `M${s * .012} -.07Q${s * .05} -.2 ${s * .15} -.29Q${s * .17} -.13 ${s * .095} 0Z`).join(''), body = 'M-.105 .03a.105 .135 0 1 0 .21 0a.105 .135 0 1 0 -.21 0';
const STAR = 'M0 -.5L.147 -.202L.476 -.155L.238 .077L.294 .405L0 .25L-.294 .405L-.238 .077L-.476 -.155L-.147 -.202Z', MOON = 'M.18 -.44A.46 .46 0 1 0 .18 .44A.36 .36 0 1 1 .18 -.44Z';
const head = { stern: STAR, mond: MOON };
const icon = id => cut('M-.06 -.05L-.06 .62L.24 .62L.24 .48L.08 .48L.08 .38L.2 .38L.2 .26L.07 .26L.07 -.05Z', C.yellow, .07) + `<g transform="translate(0 -.32)">${cut(head[id], C.yellow, .07)}</g>`;

/** A piece of his clothes; empty: only its outline. */
const gem = (id, x, y, s, empty) => { const c = CLOTHES[id]; return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" stroke-linejoin="round" stroke-linecap="round" fill="none">` + (empty ? `<path d="${c.rim}${id === 'monokel' ? c.parts[3][0] : ''}" stroke="#8d88c9" stroke-width="2.6"/>` : `<path d="${c.rim}" stroke="${C.cream}" stroke-width="7"/><path d="${c.rim}" stroke="${C.ink}" stroke-width="3.5"/>` + c.parts.map(([d, f, w]) => w ? `<path d="${d}" stroke="${f}" stroke-width="${w}"/>` : `<path d="${d}" fill="${f}"/>`).join('')) + '</g>'; };
export const gemSVG = (id, empty) => `<svg viewBox="-26 -28 52 56" aria-hidden="true">${CLOTHES[id] ? gem(id, id === 'monokel' ? -2 : 0, id === 'monokel' ? -5 : 0, id === 'monokel' ? .85 : 1, empty) : keyIcon(id, empty)}</svg>`;
const keyIcon = (id, empty) => `<g transform="translate(0 3) scale(36)"${empty ? ' opacity=".55" style="filter:grayscale(1)"' : ''}>${icon(id)}</g>`;

/** Won: the lid is shut, a very long hand hangs out the sign. */
export const bedSVG = () => `<svg viewBox="0 -22 300 190" aria-hidden="true"><path d="M20 156H280" stroke="${C.line}" stroke-width="3"/>
<g class="arm"><path d="M150 118Q138 70 168 58Q186 52 192 70" fill="none" stroke="${C.cream}" stroke-width="20" stroke-linecap="round"/><path d="M150 118Q138 70 168 58Q186 52 192 70" fill="none" stroke="#33296e" stroke-width="15" stroke-linecap="round"/><path d="M192 66Q202 70 200 92M190 68Q192 80 188 98M186 66Q180 78 177 92M196 64Q210 68 212 84" fill="none" stroke="${C.cream}" stroke-width="8" stroke-linecap="round"/><path d="M192 66Q202 70 200 92M190 68Q192 80 188 98M186 66Q180 78 177 92M196 64Q210 68 212 84" fill="none" stroke="#33296e" stroke-width="4.5" stroke-linecap="round"/></g>
<path d="M58 156L50 120H250L242 156Z" fill="#41297a" stroke="${C.cream}" stroke-width="4" stroke-linejoin="round"/><path d="M70 146H230" stroke="${C.ink}" stroke-width="3"/>
<g class="lid"><path d="M44 120L76 96H224L256 120Z" fill="${C.coffin}" stroke="${C.cream}" stroke-width="4" stroke-linejoin="round"/><g transform="translate(112 108) scale(40 30)" fill="${C.yellow}">${[wings, ears, body].map(d => `<path d="${d}"/>`).join('')}</g></g>
<g class="sign"><path d="M178 106L186 122L198 104" fill="none" stroke="${C.cream}" stroke-width="2"/><rect x="126" y="120" width="120" height="25" rx="3" fill="${C.yellow}" stroke="${C.ink}" stroke-width="3"/><text x="186" y="138" font-size="15" text-anchor="middle" fill="${C.ink}">Bitte nicht wecken</text></g>
<g class="zz" fill="${C.cream}"><text x="70" y="82" font-size="18">Z</text><text x="86" y="60" font-size="25">Z</text><text x="108" y="34" font-size="34">Z</text></g></svg>`;
