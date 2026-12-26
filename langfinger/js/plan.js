// The house plan (title, pause, caught) and the two small scenes, drawn as SVG text from the house data. 1 m = 100 units, y points down.
import { CLOTHES } from './nights.js';
export const BOX = { x: -.7, y: 7.9, w: 13.4, h: 8.3 }; // the part of the world the plan shows, in metres (upper left corner, size)
const C = { ink: '#090818', dark: '#0f0d26', night: '#1b1840', pat: '#2b2760', line: '#6d67b4', cream: '#fff1cf', light: '#eca034', deep: '#c9622c', torch: '#fdf4d6', moon: '#96bee1', bat: '#7854be', wing: '#4a2f86', yellow: '#ffcd28', red: '#d63c30', coffin: '#5a3a9e', green: '#1e826e', blue: '#3a4eaa', skin: '#e9a06f' };
const n = v => Math.round(v * 100) / 100, X = x => n(x * 100), Y = y => n(-y * 100);
const rect = (x0, y0, x1, y1, a) => `<rect x="${X(x0)}" y="${Y(y1)}" width="${X(x1 - x0)}" height="${X(y1 - y0)}" ${a}/>`;
const at = (x, y, s, inner, c = '') => `<g transform="translate(${X(x)} ${Y(y)}) scale(${n(s * 100)})"${c && ` class="${c}"`}>${inner}</g>`;
// every shape twice: a cream rim with an ink line below, the colour on top, like the things in the game
const cut = (d, fill, r = .1) => `<path d="${d}" fill="none" stroke="${C.cream}" stroke-width="${r * 2.2}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${r}" stroke-linejoin="round" stroke-linecap="round"/>`;

// ---- figures, unit size about 1 -------------------------------------------------
const wings = [-1, 1].map(s => `M${s * .05} -.03Q${s * .16} -.2 ${s * .27} -.21Q${s * .42} -.16 ${s * .52} .03Q${s * .43} -.01 ${s * .385} .1Q${s * .3} .02 ${s * .235} .13Q${s * .16} .06 ${s * .06} .13Z`).join('');
const ears = [-1, 1].map(s => `M${s * .012} -.07Q${s * .05} -.2 ${s * .15} -.29Q${s * .17} -.13 ${s * .095} 0Z`).join(''), body = 'M-.105 .03a.105 .135 0 1 0 .21 0a.105 .135 0 1 0 -.21 0';
const face = grim => [-1, 1].map(s => `<ellipse cx="${s * .048}" cy="-.005" rx=".043" ry=".05" fill="${C.yellow}"/><ellipse cx="${s * .048 + .006}" cy="0" rx=".014" ry=".034" fill="${C.ink}"/>` + (grim ? `<path d="M0 -.022L${s * .1} -.062L0 -.09Z" fill="${C.wing}"/>` : '')).join('') + `<path d="${grim ? 'M-.04 .085Q0 .06 .045 .088' : 'M-.045 .062Q.01 .105 .055 .06'}" fill="none" stroke="${C.cream}" stroke-width=".013" stroke-linecap="round"/><path d="M.012 ${grim ? .074 : .08}l.015 .036l.015 -.036z" fill="${C.cream}"/>`;
/** The bat: awake with open wings, or sitting with folded wings and in a bad mood. */
export const bat = sit => { const w = sit ? 'M-.07 -.05Q-.25 -.02 -.23 .27Q-.17 .2 -.12 .27Q-.06 .2 0 .27Q.06 .2 .12 .27Q.17 .2 .23 .27Q.25 -.02 .07 -.05Z' : wings, d = w + ears + body; return `<path d="${d}" fill="${C.cream}" stroke="${C.cream}" stroke-width=".055" stroke-linejoin="round"/><path d="${d}" fill="${C.bat}"/><path d="${w}" fill="${C.wing}"/><path d="${body}" fill="${C.bat}"/><path d="${[-1, 1].map(s => `M${s * .04} -.08Q${s * .07} -.17 ${s * .13} -.235Q${s * .135} -.13 ${s * .085} -.045Z`).join('')}" fill="${C.red}"/>${face(sit)}`; };
const STAR = 'M0 -.5L.147 -.202L.476 -.155L.238 .077L.294 .405L0 .25L-.294 .405L-.238 .077L-.476 -.155L-.147 -.202Z', MOON = 'M.18 -.44A.46 .46 0 1 0 .18 .44A.36 .36 0 1 1 .18 -.44Z';
const head = { stern: STAR, mond: MOON };
const icon = id => id === 'hebel' ? cut('M-.09 .5L-.06 -.2L.06 -.2L.09 .5Z', '#8d88c9', .07) + cut('M-.2 -.36a.2 .2 0 1 0 .4 0a.2 .2 0 1 0 -.4 0', C.red, .07)
  : cut('M-.06 -.05L-.06 .62L.24 .62L.24 .48L.08 .48L.08 .38L.2 .38L.2 .26L.07 .26L.07 -.05Z', C.yellow, .07) + `<g transform="translate(0 -.32)">${cut(head[id], C.yellow, .07)}</g>`;
const lamp = on => `<path d="M0 -.6V-.3" stroke="${C.line}" stroke-width=".04"/><circle cy=".03" r=".12" fill="${on ? C.torch : '#2d2960'}"/><path d="M-.4 .02Q-.33 -.22 -.1 -.3L-.07 -.42H.07L.1 -.3Q.33 -.22 .4 .02Q0 -.06 -.4 .02Z" fill="${C.green}" stroke="${on ? C.cream : C.ink}" stroke-width=".04"/>`;
const knob = `<path d="M0 -.5V0" stroke="${C.cream}" stroke-width=".03"/><circle r=".12" fill="${C.red}" stroke="${C.ink}" stroke-width=".04"/>`;
// the ghost of the caretaker from the side, sitting with a cup or floating with his lantern hand; floor at 0,0, 1.7 high, he looks to the right
const skin = '#cfe0ee', ink = `stroke="${C.ink}" stroke-width=".04" stroke-linejoin="round"`;
const capSVG = `<path d="M-.215 -.1Q-.25 -.33 0 -.34Q.22 -.33 .2 -.15L.32 -.12Q.33 -.085 .25 -.09Q0 -.15 -.215 -.1Z" fill="${C.blue}" ${ink}/><circle cx=".09" cy="-.235" r=".032" fill="${C.yellow}"/>`;
const faceSVG = `<ellipse cx=".02" cy="-.04" rx=".035" ry=".045" fill="#fff" ${ink}/><ellipse cx=".14" cy="-.04" rx=".04" ry=".05" fill="#fff" ${ink}/><circle cx=".03" cy="-.035" r=".016" fill="${C.ink}"/><circle cx=".15" cy="-.035" r=".016" fill="${C.ink}"/><path d="M.09 .04Q-.03 0 -.09 .1Q0 .085 .03 .115Q.08 .12 .1 .085Q.13 .125 .18 .11Q.22 .08 .29 .085Q.23 0 .09 .04Z" fill="#fff" stroke="${C.ink}" stroke-width=".018"/><circle cx=".12" cy=".02" r=".05" fill="#f0805a" stroke="${C.ink}" stroke-width=".018"/>`;
const sheet = `<path d="M.02 -1.55Q.24 -1.52 .2 -1.3Q.22 -1.1 .3 -.85Q.36 -.6 .28 -.4Q.2 -.22 -.05 -.2Q-.3 -.18 -.55 -.05Q-.4 -.3 -.3 -.5Q-.36 -.8 -.22 -1.05Q-.2 -1.2 -.2 -1.3Q-.22 -1.52 .02 -1.55Z" fill="${skin}" stroke="${C.cream}" stroke-width=".09" stroke-linejoin="round"/><path d="M.02 -1.55Q.24 -1.52 .2 -1.3Q.22 -1.1 .3 -.85Q.36 -.6 .28 -.4Q.2 -.22 -.05 -.2Q-.3 -.18 -.55 -.05Q-.4 -.3 -.3 -.5Q-.36 -.8 -.22 -1.05Q-.2 -1.2 -.2 -1.3Q-.22 -1.52 .02 -1.55Z" fill="${skin}" ${ink}/><circle cx=".12" cy="-.82" r=".03" fill="${C.yellow}" ${ink}/><circle cx=".15" cy="-.62" r=".03" fill="${C.yellow}" ${ink}/>`;
const ghostHead = `<g transform="translate(.02 -1.31)">${faceSVG}<g transform="translate(0 -.035)">${capSVG}</g></g>`;
const paw = (d, x, y) => `<path d="${d}" fill="none" stroke="${C.cream}" stroke-width=".17" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${skin}" stroke-width=".11" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r=".07" fill="${skin}" ${ink}/>`;
const sitting = `<g transform="translate(0 -.06)">${sheet}${ghostHead}${paw('M.05 -.95Q.2 -.75 .4 -.95', .4, -.95)}<path d="M.42 -1.1h.17v.15h-.17zM.59 -1.06h.07v.07h-.07" fill="${C.cream}" stroke="${C.ink}" stroke-width=".03"/></g>`;
const standing = `${sheet}${ghostHead}${paw('M.05 -.95Q.25 -.8 .46 -.9', .46, -.9)}`;

/** A piece of his clothes; empty: only its outline. */
const gem = (id, x, y, s, empty) => { const c = CLOTHES[id]; return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" stroke-linejoin="round" stroke-linecap="round" fill="none">` + (empty ? `<path d="${c.rim}${id === 'monokel' ? c.parts[3][0] : ''}" stroke="#8d88c9" stroke-width="2.6"/>` : `<path d="${c.rim}" stroke="${C.cream}" stroke-width="7"/><path d="${c.rim}" stroke="${C.ink}" stroke-width="3.5"/>` + c.parts.map(([d, f, w]) => w ? `<path d="${d}" stroke="${f}" stroke-width="${w}"/>` : `<path d="${d}" fill="${f}"/>`).join('')) + '</g>'; };
export const gemSVG = (id, empty) => `<svg viewBox="-26 -28 52 56" aria-hidden="true">${CLOTHES[id] ? gem(id, id === 'monokel' ? -2 : 0, id === 'monokel' ? -5 : 0, id === 'monokel' ? .85 : 1, empty) : keyIcon(id, empty)}</svg>`;
const keyIcon = (id, empty) => `<g transform="translate(0 3) scale(36)"${empty ? ' opacity=".55" style="filter:grayscale(1)"' : ''}>${icon(id)}</g>`;

// ---- the plan ----------------------------------------------------------------------
/** @param s { visited: {id:true}, last: room id, locks, things, tea: kitchen lamp burns and he sits there, man: {x,y,dir} otherwise, eyes: bool } */
export function planSVG(H, s = {}) {
  const seen = s.visited || {}, th = s.things || {}, locks = s.locks || {}, all = H.rooms, L = id => H.lamps.find(l => l.id === id), o = [];
  // the same roof as in the game: battlements, two corner turrets, one in the middle, chimney
  { let d = `M${X(-.35)} ${Y(0)}V${Y(6.4)}`; for (let x = -.35; x < 12; x += .635) d += `V${Y(6.64)}H${X(x + .34)}V${Y(6.48)}H${X(Math.min(12.35, x + .635))}`; o.push(`<path d="${d}V${Y(0)}Z" fill="${C.ink}" stroke="${C.line}" class="th"/><path d="M${X(9.2)} ${Y(6.45)}V${Y(7.1)}H${X(9.6)}V${Y(6.45)}" fill="${C.ink}" stroke="${C.line}" class="th"/>`);
    for (const [x, q, h] of [[-.05, .42, .95], [12.05, .42, .95], [6, .5, .62]]) { const y = H.h + h * .62; o.push(`<path d="M${X(x - q * .8)} ${Y(H.h)}V${Y(y)}H${X(x + q * .8)}V${Y(H.h)}Z" fill="${C.ink}" stroke="${C.line}" class="th"/><path d="M${X(x - q)} ${Y(y)}L${X(x)} ${Y(H.h + h + .62)}L${X(x + q)} ${Y(y)}Z" fill="${C.pat}" stroke="${C.line}" stroke-linejoin="round" class="th"/>`); } }
  for (const r of all) {
    const v = seen[r.id] || r.id === 'kueche' && s.tea, y1 = r.y1;
    o.push(rect(r.x0 + .06, r.y0, r.x1 - .06, y1 - .02, `fill="${v ? C.night : C.dark}" stroke="${C.line}" class="th"`));
    if (v) for (let i = 0; i < 4; i++) for (let j = 0; j < (y1 - r.y0 > 4 ? 6 : 3); j++) o.push(`<circle cx="${X(r.x0 + .5 + i)}" cy="${Y(r.y0 + .5 + j + (i % 2) * .4)}" r="7" fill="${C.pat}"/>`);
  }
  const arc = (l, r) => { let d = `M${X(r.x0 + .08)} ${Y(r.y0)}`; for (let i = 0; i <= 12; i++) { const x = r.x0 + .08 + (r.x1 - r.x0 - .16) * i / 12; d += `L${X(x)} ${Y(l.y - Math.sqrt((x - l.x) ** 2 + l.z ** 2) / 4.7)}`; } return `<path d="${d}V${Y(r.y0)}Z" fill="${C.light}"/>`; };
  const kitchen = all.find(r => r.id === 'kueche'); if (s.tea) o.push(arc(L('kueche'), kitchen)); if (s.tea) for (let i = 0; i < 8; i++) o.push(`<circle cx="${X(kitchen.x0 + .5 + i % 4)}" cy="${Y(.5 + (i / 4 | 0) + i % 2 * .4)}" r="7" fill="${C.deep}"/>`);
  // slabs, partitions, stairs
  o.push(rect(0, 3, 4, 3.2, `fill="${C.line}"`), rect(8, 3, 12, 3.2, `fill="${C.line}"`)); for (const w of H.walls) o.push(rect(w.x - .07, 2.2, w.x + .07, 3.2, `fill="${C.line}"`), rect(w.x - .07, 5.4, w.x + .07, 6.2, `fill="${C.line}"`), `<path d="M${X(w.x)} ${Y(0)}V${Y(2.2)}M${X(w.x)} ${Y(3.2)}V${Y(5.4)}" stroke="${C.ink}" stroke-width="12"/>`);
  { const t = H.stairs, k = 8; let d = `M${X(t.x0)} ${Y(t.y0)}`; for (let i = 1; i <= k; i++) d += `V${Y(t.y0 + (t.y1 - t.y0) * i / k)}H${X(t.x0 + (t.x1 - t.x0) * i / k)}`; o.push(`<path d="${d}M${X(4.1)} ${Y(t.landing)}H${X(7.9)}" fill="none" stroke="${C.line}" class="th"/>`); }
  // furniture that names the rooms: shelf, books, moonlight
  if (seen.kammer) o.push(rect(H.shelf.x0, H.shelf.y - .08, H.shelf.x1, H.shelf.y, `fill="${C.line}"`));
  if (seen.biblio) o.push(`<path d="${[[H.moon.z0, H.moon.y0], [H.moon.z0, H.moon.y1], [H.moon.z1, H.moon.y1], [H.moon.z1, H.moon.y0]].map(([x, y], i) => (i ? 'L' : 'M') + X(x) + ' ' + Y(y - H.moon.slope * x)).join('')}Z" fill="${C.moon}"/>`, rect(.3, 3.2, 1.2, 5.1, `fill="#5e3a3d" stroke="${C.ink}" stroke-width="6"`), `<path d="M36 ${Y(3.8)}h78M36 ${Y(4.4)}h78M50 ${Y(3.8)}v-40M66 ${Y(3.8)}v-40M95 ${Y(4.4)}v-40M52 ${Y(4.4)}v-45" stroke="${C.ink}" stroke-width="7"/>`);
  if (s.tea || seen.kueche) o.push(rect(H.board[0].x - .25, 1.95, H.board[2].x + .25, 2.05, `fill="${C.deep}" stroke="${C.ink}" stroke-width="4"`)); if (s.tea) o.push(at(H.chair.x, 0, 1.05, sitting));
  for (const l of H.lamps) if (seen[l.id === 'leuchter' ? 'treppe' : l.id] || l.id === 'kueche' && s.tea) { o.push(at(l.x, l.y, 1.2, lamp(l.id === 'kueche' && s.tea))); if (l.knob) o.push(at(l.knob.x, l.knob.y, 1, knob)); }
  if (!seen.treppe && !seen.biblio && !Object.keys(locks).some(k => locks[k])) o.push(`<circle class="puls" cx="${X(H.lamps[0].knob.x)}" cy="${Y(H.lamps[0].knob.y)}" r="26" fill="none" stroke="${C.cream}" stroke-width="7"/>`);
  // lever box, keys where they are now
  if (seen.treppe || locks.kasten) { const k = H.locks[0]; o.push(rect(k.x - .28, k.y - .4, k.x + .28, k.y + .4, `fill="${C.pat}" stroke="${C.cream}" stroke-width="6"`), locks.kasten ? at(k.x, k.y, .7, icon('hebel')) : ''); }
  for (const t of H.things) { const q = th[t.id]; if (t.id === 'hebel' && locks.kasten || locks[t.fits] || q && !['place', 'table'].includes(q.at)) continue; const p = q || t, room = all.find(r => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1); if (room && (seen[room.id] || room.id === 'kueche' && s.tea)) o.push(at(p.x, p.y, t.id === 'hebel' ? .75 : .7, icon(t.id))); }
  if (s.item) { o.push(`<circle class="puls" cx="${X(s.item.x)}" cy="${Y(s.item.y)}" r="52" fill="none" stroke="${C.yellow}" stroke-width="8"/>`, CLOTHES[s.item.id] ? gem(s.item.id, s.item.x * 100, -s.item.y * 100, 1.7) : ''); } // what this night is about
  // the goal: coffin in a glass case with two locks, to be seen from the first moment
  { const c = H.coffin; o.push(`<g class="case">`, rect(c.x0, c.y0, c.x1, c.y1, `fill="#20305e" stroke="${C.moon}" stroke-width="9"`), at((c.x0 + c.x1) / 2 + .25, c.y0 + .72, 1, `<path d="M-.3 .55L-.45 -.25L-.2 -.6H.2L.45 -.25L.3 .55Z" fill="${C.coffin}" stroke="${C.cream}" stroke-width=".07" stroke-linejoin="round"/><g transform="translate(0 -.18) scale(.55)" fill="${C.yellow}">${[wings, ears, body].map(d => `<path d="${d}"/>`).join('')}</g>`)); for (const k of H.locks.slice(1)) o.push(at(k.x, k.y, 1, `<circle r=".27" fill="${locks[k.id] ? C.yellow : C.ink}" stroke="${C.cream}" stroke-width=".05"/><path transform="scale(.36)" d="${head[k.thing]}" fill="${locks[k.id] ? C.ink : C.yellow}"/>`)); o.push('</g>'); }
  if (s.man && !s.tea) { const m = s.man.y > 3 && s.man.x > 8 ? { x: 11.45, y: s.man.y, dir: -1 } : s.man, d = m.dir < 0 ? -1 : 1; /* beside the case, not in front of its locks */ o.push(`<circle cx="${X(m.x + 1.2 * d)}" cy="${Y(m.y + 1.15)}" r="34" fill="${C.torch}" opacity=".5"/><g transform="translate(${X(m.x)} ${Y(m.y)}) scale(${105 * d} 105)">${standing}</g>`); }
  if (s.last) { const r = all.find(r => r.id === s.last); if (r) o.push(rect(r.x0 + .1, r.y0 + .04, r.x1 - .1, r.y1 - .08, `fill="none" stroke="${C.yellow}" stroke-width="16" class="last"`), at(...{ kammer: [2.7, 1.5], treppe: [6, 3.9], kueche: [8.75, 2.35], biblio: [3.3, 5.1], sarg: [11.2, 5.3] }[r.id] || [(r.x0 + r.x1) / 2, r.y0 + 1.5], 1.2, bat(false), 'flap')); }
  if (s.eyes) { const l = seen.kammer || !s.last ? [1.3, 2.62] : null; if (l) o.push(`<g class="eyes" transform="translate(${X(l[0])} ${Y(l[1])})"><ellipse cx="-17" rx="13" ry="16" fill="${C.yellow}"/><ellipse cx="17" rx="13" ry="16" fill="${C.yellow}"/><ellipse cx="-14" rx="5" ry="11" fill="${C.ink}"/><ellipse cx="20" rx="5" ry="11" fill="${C.ink}"/></g>`); }
  return `<svg viewBox="${X(BOX.x)} ${Y(BOX.y)} ${X(BOX.w)} ${X(BOX.h)}" aria-hidden="true"><path d="M${X(BOX.x)} ${Y(0)}H${X(BOX.x + BOX.w)}" stroke="${C.line}" class="th"/>${o.join('')}</svg>`;
}
/** Puts the plan into el; visited rooms become buttons when pick is given. */
export function showPlan(el, H, s, pick) {
  el.innerHTML = planSVG(H, s); if (!pick) return;
  for (const r of H.rooms) if (s.visited?.[r.id]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'room' + (r.id === s.last ? ' on' : ''); b.dataset.room = r.id; b.textContent = r.name; b.style.cssText = `left:${(r.x0 - BOX.x) / BOX.w * 100}%;top:${(BOX.y - r.y1) / BOX.h * 100}%;width:${(r.x1 - r.x0) / BOX.w * 100}%;height:${(r.y1 - r.y0) / BOX.h * 100}%`; b.onclick = () => pick(r.id); el.append(b);
  }
}

// ---- two small scenes ----------------------------------------------------------------
/** Thrown out: the door, the ghost who lifts his cap, the doormat. The door shuts, she stays. */
export const outSVG = () => `<svg viewBox="0 0 300 168" aria-hidden="true">
<circle cx="252" cy="34" r="17" fill="${C.torch}"/><circle cx="260" cy="29" r="15" fill="${C.ink}"/>
<path d="M0 0H118V22H126V48H114V74H124V100H116V126H122V150H0Z" fill="${C.night}"/><path d="M0 22H118M0 48H114M0 74H114M0 100H116M0 126H116M20 0V22M80 0V22M50 22V48M12 48V74M50 74V100M12 100V126M50 126V150" stroke="${C.pat}" stroke-width="2.5"/>
<path d="M0 150H300" stroke="${C.line}" stroke-width="3"/><path class="beam" d="M100 150H262L100 60Z" fill="${C.light}"/>
<path d="M28 150V48Q28 20 64 20Q100 20 100 48V150Z" fill="${C.light}" stroke="${C.cream}" stroke-width="5"/>
<g class="keeper"><g transform="translate(62 150) scale(64)">${sheet}<g transform="translate(.02 -1.31)">${faceSVG}<path d="M-.02 -.27Q-.06 -.39 .05 -.37M.02 -.27Q.05 -.35 .13 -.32" fill="none" stroke="${C.cream}" stroke-width=".025"/></g>${paw('M.1 -.95Q.45 -.9 .75 -1.15', .75, -1.15)}<g class="cap" transform="translate(.82 -1.12)">${capSVG}</g></g></g>
<g class="door"><path d="M28 150V48Q28 20 64 20Q100 20 100 48V150Z" fill="#7a3b22" stroke="${C.cream}" stroke-width="5"/><path d="M46 27V148M64 22V148M82 27V148" stroke="${C.ink}" stroke-width="3"/><circle cx="90" cy="92" r="4.5" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2"/></g>
<g><path d="M168 150L160 163H272L262 150Z" fill="${C.deep}" stroke="${C.ink}" stroke-width="3"/><text x="215.500" y="161" font-size="11" text-anchor="middle" fill="${C.cream}" letter-spacing=".8">WILLKOMMEN</text></g>
<g class="thrown"><g transform="translate(214 123) scale(96)">${bat(true)}</g></g></svg>`;
/** Won: the lid is shut, a very long hand hangs out the sign. */
export const bedSVG = () => `<svg viewBox="0 -22 300 190" aria-hidden="true"><path d="M20 156H280" stroke="${C.line}" stroke-width="3"/>
<g class="arm"><path d="M150 118Q138 70 168 58Q186 52 192 70" fill="none" stroke="${C.cream}" stroke-width="20" stroke-linecap="round"/><path d="M150 118Q138 70 168 58Q186 52 192 70" fill="none" stroke="#33296e" stroke-width="15" stroke-linecap="round"/><path d="M192 66Q202 70 200 92M190 68Q192 80 188 98M186 66Q180 78 177 92M196 64Q210 68 212 84" fill="none" stroke="${C.cream}" stroke-width="8" stroke-linecap="round"/><path d="M192 66Q202 70 200 92M190 68Q192 80 188 98M186 66Q180 78 177 92M196 64Q210 68 212 84" fill="none" stroke="#33296e" stroke-width="4.5" stroke-linecap="round"/></g>
<path d="M58 156L50 120H250L242 156Z" fill="#41297a" stroke="${C.cream}" stroke-width="4" stroke-linejoin="round"/><path d="M70 146H230" stroke="${C.ink}" stroke-width="3"/>
<g class="lid"><path d="M44 120L76 96H224L256 120Z" fill="${C.coffin}" stroke="${C.cream}" stroke-width="4" stroke-linejoin="round"/><g transform="translate(112 108) scale(40 30)" fill="${C.yellow}">${[wings, ears, body].map(d => `<path d="${d}"/>`).join('')}</g></g>
<g class="sign"><path d="M178 106L186 122L198 104" fill="none" stroke="${C.cream}" stroke-width="2"/><rect x="126" y="120" width="120" height="25" rx="3" fill="${C.yellow}" stroke="${C.ink}" stroke-width="3"/><text x="186" y="138" font-size="15" text-anchor="middle" fill="${C.ink}">Bitte nicht wecken</text></g>
<g class="zz" fill="${C.cream}"><text x="70" y="82" font-size="18">Z</text><text x="86" y="60" font-size="25">Z</text><text x="108" y="34" font-size="34">Z</text></g></svg>`;
