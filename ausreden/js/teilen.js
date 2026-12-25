// Passing the game on: the share sheet of the device, otherwise copying, otherwise an address to write down. Only a link, never a player's name. Used by the game and by erwachsene.html.
import { TITEL, SPRUCH, GATTUNG, ADRESSE } from './titel.js';

const KOPIERT = 'Kopiert. Du warst es nicht.', SYMBOL = '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5M6 11.5H4.5v9h15v-9H18"/></svg>';
/* Call it from a click only, browsers insist on that. sag(text): shows a message for a moment. Returns 'geteilt', 'abgebrochen', 'kopiert' or 'blatt' */
export async function teile(sag = () => { }) {
  const daten = { title: TITEL, text: `${GATTUNG} ${SPRUCH}`, url: ADRESSE };
  if (navigator.share && (navigator.canShare?.(daten) ?? true)) try { await navigator.share(daten); return 'geteilt'; } catch (e) { if (e?.name === 'AbortError') return 'abgebrochen'; } // anything else: copy instead
  try { await navigator.clipboard.writeText(ADRESSE); sag(KOPIERT); return 'kopiert'; } catch { blatt(); return 'blatt'; }
}
/* Makes a button share. Its word stands in a <span>, so that a style sheet can hide it where there is no room; for the 2.5 s in which the button has something to say it carries the class `sagt` */
export function anschliessen(b) {
  const s = b.querySelector('span'), wort = s.textContent; let uhr = 0; const zeig = (t, an) => { s.textContent = t; b.setAttribute('aria-label', t); b.classList.toggle('sagt', an); }; s.setAttribute('aria-live', 'polite');
  b.onclick = () => teile(t => { clearTimeout(uhr); zeig(t, true); uhr = setTimeout(zeig, 2500, wort, false); }); return b;
}
/* A finished button with a sign in front of the word */
export function teilKnopf(klasse = '', wort = 'Weitersagen') { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.className = klasse; b.innerHTML = SYMBOL; s.textContent = wort; b.append(' ', s); return anschliessen(b); }
function blatt() { // copying is not allowed: the address on a sheet of paper, already selected
  document.querySelector('#adresse')?.remove(); const d = document.createElement('dialog'); d.id = 'adresse';
  d.innerHTML = `<style>#adresse { margin: auto; border: 0; padding: 1.3em 1.5em 1.4em; width: min(34em, calc(100vw - 32px)); background: #fff4dc; color: #17161c; font: 700 18px/1.3 Atkinson, system-ui, sans-serif; box-shadow: 0 7px 0 rgba(10, 5, 12, .34), 0 14px 30px rgba(0, 0, 0, .5); }
#adresse::backdrop { background: rgba(7, 19, 23, .72); } #adresse h2 { margin: 0 0 .6em; font: 400 24px/1.1 Bowlby, sans-serif; }
#adresse input { box-sizing: border-box; width: 100%; padding: .6em .7em; border: 2px solid #17161c; border-radius: 0; background: #fff; color: inherit; font: inherit; user-select: text; -webkit-user-select: text; }
#adresse button { margin-top: .9em; min-height: 44px; padding: .5em 1.3em; border: 0; background: #ffd23f; color: inherit; font: inherit; cursor: pointer; } #adresse :focus-visible { outline: 3px solid #1d5a5c; outline-offset: 2px; }</style>
<h2 id="adresse-kopf">Dann eben abschreiben:</h2><input readonly aria-labelledby="adresse-kopf"><button type="button">Fertig</button>`;
  d.setAttribute('aria-labelledby', 'adresse-kopf'); const i = d.querySelector('input'); i.value = ADRESSE; d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove();
  for (const e of ['keydown', 'keyup']) d.addEventListener(e, x => x.stopPropagation()); // the game listens on the window: Esc closes this sheet and does not open the pause
  document.body.append(d); d.showModal(); i.focus(); i.select();
}
