// Episode 11: the small paper things of its gags. A scrap that hops from window to window, handbrakes, a jelly bear and a sneeze that stand still in the air, letters as large as the sky, notes out of the horn, ten spoons in one tub, soup on a face.
// Nothing of this belongs to the state of the scene: each thing lives in one shot and is gone after the next cut (`weg`).
import * as T from 'three';
import { card, put, gruppe, F, reseed } from './papier.js';
import { rund } from './pappe11.js';
import { loeffelKarte } from './leute11.js';
import { warte } from './uhr.js';

const TAKT = 1 / 12, TINTE = '#26303c';
export function dinge11(g, autos, horn) {
  let nr = 0; const alle = [], klein = (p, m, x = 0, y = 0, z = 0) => { put(p, m, x, y, z); m.visible = false; alle.push(m); return m; };

  /* „Zeit.“: what he has said flies on to the next one */
  let zettel; const bauZettel = () => zettel ??= klein(g, card(1.05, .66, k => { k.cut([[-.44, .08], [.42, .05], [.45, .52], [-.41, .56]], '#fffdf4', { edge: .035 }); k.text('Zeit.', 0, .2, .3, TINTE); }, { px: 190, cast: false }));
  const fenster = i => { const a = autos[i]; return a ? [a.x + a.kopf.position.x, 1.75] : i < 0 ? [autos[0].x + 2.4, 1.9] : [autos[3].x - 1.8, 1.9]; };
  /* the lever comes up from behind the door, in the corner of the window */
  const hebel = []; const bauHebel = i => hebel[i] ??= (() => { const h = gruppe(autos[i].kopf, .47, -.9, .15); put(h, card(.34, .86, k => { k.rect(-.055, .02, .11, .46, '#8d9299', { edge: .024 }); rund(k, -.1, .38, .2, .4, .08, '#33383d', { edge: .028 }); k.dot(0, .78, .05, '#f2b632'); }, { px: 190, cast: false })); h.visible = false; alle.push(h); return h; })();

  /* in the air, and there they stay */
  let baer, nies; const bauBaer = () => baer ??= (() => { const h = gruppe(autos[3].kopf, 0, 0, .42), m = card(.36, .44, k => { const c = '#5fae4a'; for (const s of [-1, 1]) { k.ell(s * .075, .06, .05, .05, c, { n: 9, edge: .016 }); k.ell(s * .1, .19, .045, .045, c, { n: 9, edge: .016 }); k.ell(s * .065, .375, .036, .036, c, { n: 9, edge: .014 }); } k.ell(0, .16, .092, .115, c, { n: 12, edge: .018 }); k.ell(0, .305, .08, .075, c, { n: 12, edge: .018 }); for (const s of [-1, 1]) k.dot(s * .028, .315, .012, '#1f3d1a'); k.dot(-.03, .2, .02, 'rgba(255,255,255,.7)'); }, { px: 260, cast: false }); m.geometry.translate(0, -.2, 0); put(h, m); h.visible = false; alle.push(h); return h; })();
  const bauNies = () => nies ??= klein(autos[2].kopf, card(.95, .7, k => { k.kurve([[-.36, .2], [-.1, .1], [.2, .16], [.36, .34], [.2, .54], [-.12, .56], [-.34, .42]], '#f4f8f6', { edge: .03, shade: .05 }); for (const [x, y, q] of [[.42, .5, .03], [.4, .16, .025], [-.02, .62, .025]]) k.dot(x, y, q, '#dfeef2'); k.text('tschi', .01, .25, .17, '#5e7690'); }, { px: 190, cast: false }), .62, .3, .44);

  /* The whispered sentence, as it arrives on the meadow: three lines over the roof */
  let laut; const bauLaut = () => laut ??= (() => { const L = ['Pst, Opa,', 'wenn das einer hört,', 'wollen alle etwas.'], G = gruppe(g, -6.35, 6.05, -.6); L.forEach((t, i) => { const m = card(9.2, 1.15, k => { for (const [c, d] of [['#7d5a35', .09], ['#fff6e2', .06]]) { k.g.lineJoin = 'round'; for (let a = 0; a < 12; a++) k.text(t, Math.cos(a * .524) * d, .3 + Math.sin(a * .524) * d, .74, c); } k.text(t, 0, .3, .74, TINTE); }, { px: 110, cast: false }); put(G, m, [-.1, .12, -.05][i], 1.72 - i * .84, .02 * i); m.rotation.z = [.02, -.012, .015][i]; }); G.visible = false; alle.push(G); return G; })();

  /* out of the horn: round notes, and an angular clack for each gap */
  const noten = []; const bauNote = klack => { const m = klein(g, klack ? card(1.02, .6, k => { k.cut([[-.44, .12], [-.2, .06], [.44, .1], [.4, .42], [.1, .5], [-.4, .44]], '#d9d4c6', { edge: .035 }); k.text('klack', 0, .19, .25, '#4d5057'); }, { px: 170, cast: false }) : card(.6, .8, k => { k.line([[.1, .2], [.1, .68], [.27, .52]], '#7d5a35', .13); k.line([[.1, .2], [.1, .68], [.27, .52]], '#fff1cf', .085); k.line([[.1, .2], [.1, .68], [.27, .52]], '#5e4a8a', .05); k.ell(-.01, .19, .15, .11, '#8a6ac0', { edge: .032, n: 14 }); }, { px: 170, cast: false })); return { m, klack, t: -1, dx: 0 }; };

  /* ten spoons, one tub */
  let stern; const bauStern = () => stern ??= (() => { const G = gruppe(g, -3.7, 2.62, -.55); for (let i = 0; i < 10; i++) { const a = -1.75 + i * 3.5 / 9, h = gruppe(G, 0, .12, .02 * (i % 3)); const m = loeffelKarte(); m.rotation.z = Math.PI; m.scale.set(1.5, 1.5, 1); m.position.set(0, 1.3, 0); h.add(m); h.rotation.z = -a; } G.visible = false; alle.push(G); return G; })();

  return {
    /* from window i to the next, i -1: from the lorry. Resolves when it has arrived */
    async zeit(i) { const ich = nr, m = bauZettel(), [x0, y0] = fenster(i), [x1, y1] = fenster(i + 1); m.visible = true; for (let t = 0; t <= 5; t++) { if (ich !== nr) return; const p = t / 5; m.position.set(x0 + (x1 - x0) * p, y0 - .05 + (y1 - y0) * p + Math.sin(p * Math.PI) * .85, -.2); m.rotation.z = Math.sin(p * 5) * .25; await warte(TAKT); } },
    zettelWeg() { if (zettel) zettel.visible = false; },
    async hebel(i) { const ich = nr, h = bauHebel(i); h.visible = true; for (const [y, w] of [[-.5, -.9], [-.2, -.5], [-.02, .14], [-.08, 0]]) { if (ich !== nr) return; h.position.y = y; h.rotation.z = w; await warte(TAKT); } },
    /* thrown again and again by whoever sits there. n: ticks */
    wirft(n) { const h = bauBaer(), t = n % 16 / 9; h.visible = t < 1; h.position.set(-.5 + t * .5, .12 + Math.sin(Math.min(1, t) * 2.35) * .95 - t * .22, .42); h.rotation.z = -t * 5; },
    starr(an) { if (!an) { if (baer) baer.visible = false; if (nies) nies.visible = false; return; } const h = bauBaer(); h.visible = true; h.position.set(-.26, .4, .42); h.rotation.z = -.5; bauNies().visible = true; },
    async laut() { const ich = nr, G = bauLaut(); G.visible = true; G.scale.setScalar(1); G.children.forEach(m => { m.visible = false; }); for (const m of G.children) { m.visible = true; for (const s of [1.25, .94, 1]) { if (ich !== nr) return; m.scale.set(s, s, 1); await warte(TAKT); } } for (let i = 0; i < 90; i++) { if (ich !== nr) return; G.position.x = -6.35 + (i % 2 ? .05 : -.05) * Math.max(.25, 1 - i / 14); await warte(TAKT); } },
    note(klack) { const n = noten.find(q => q.t < 0 && q.klack === !!klack) ?? (noten.length < 14 ? noten[noten.push(bauNote(!!klack)) - 1] : null); if (n) { n.t = 0; n.dx = (klack ? [.3, .5, .7] : [-.15, .05, .2])[noten.indexOf(n) % 3]; } },
    stern(an) { if (an || stern) bauStern().visible = !!an; },
    tick(n) { const p = horn; for (const q of noten) { if (q.t < 0) continue; const t = q.t++ / 26; if (t >= 1) { q.t = -1; q.m.visible = false; continue; } q.m.visible = true; q.m.position.set(p[0] + q.dx * t * 5, p[1] - .2 + (q.klack ? .55 * t : 1.15 * t), -.6); q.m.rotation.z = q.klack ? (q.t % 8 < 4 ? .12 : -.08) : Math.sin(q.t * .7) * .16; const s = Math.min(1, .5 + t * 4) * (t > .85 ? (1 - t) / .15 : 1); q.m.scale.set(s, s, 1); } },
    /* after a cut: only what belongs to this picture stays. The notes fly on, they are sound */
    weg() { nr++; for (const m of alle) if (!noten.some(q => q.m === m)) m.visible = false; },
    leer() { nr++; for (const m of alle) m.visible = false; for (const q of noten) q.t = -1; }
  };
}
