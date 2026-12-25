// Episode 6: the player's own words. After the given beginning everything is allowed: no clock, no suspicion, no typos, no statistics, and nobody reads them out.
// A real text field, invisible in the strip, takes the keys: only so dead keys (é, ñ), input methods and emoji work. What it holds is shown as plain text, never as HTML.
import { jetzt, pausiert, warte } from './uhr.js';
import { fx } from './ton.js';
import { proBild } from './buehne.js';
import { aufSchreiben, eile, hinweis, status } from './tippen.js';
import { name, eigenes, merkEigenes, letzteReaktion } from './speicher.js';
import { erkenne, sauber, sichtbar, zeichen, nummer, anzeige, eintrag, merkworte, LUECKEN, NICHTAUFHAENGEN } from './eigen.js';

const el = (t, c, text) => { const e = document.createElement(t); if (c) e.className = c; if (text !== undefined) e.textContent = text; return e; };
const HILFE = 8000, RAND = 20000, SCHLUSS = 6000, FRISCH = 500; // ms without a key: somebody helps, ideas at the edge, how to finish. And how long Enter is deaf after opening

/* ---------- what is kept ---------- */
/* what hangs there now, for the stage: { text, gruppe, wie }. wie: haengt (as written), steckt (put away without a word), dreht (written on the back), leer (somebody else filled it in). Without an own text the substitute, on every way into the story */
export function stand(lu) { const e = eintrag(lu, eigenes(lu)); return { text: anzeige(lu, e), gruppe: e.g, wie: e.g === 'ernst' ? 'steckt' : NICHTAUFHAENGEN.has(e.g) ? 'dreht' : e.g === 'leer' ? 'leer' : 'haengt' }; }
export const eigenwort = w => { const lu = w.split('_')[0]; return !!LUECKEN[lu] && merkworte(lu, eigenes(lu)).includes(w); }; // is this flag set?
/* A text that must not hang is not even stored, only its group. Until the next spoken line the bookmark still stands before the gap: whoever leaves now writes again */
function merke(lu, text) {
  const wer = name(), g = erkenne(lu, text, { name: wer === 'NIEMAND' ? '' : wer, was: lu === 'wer' ? stand('was').text : '' }), n = g === 'offen' ? nummer(lu, text, letzteReaktion(lu)) : 0;
  merkEigenes(lu, { t: g === 'leer' || NICHTAUFHAENGEN.has(g) ? '' : text, g, ...(n ? { n } : {}) });
}

/* ---------- writing ---------- */
/* z: the line of the script. sag(line, long): somebody speaks, resolves when it is over (long: and has been read). still: takes the bubble away. zeig(text, { strich, hand }): the surface that fills the picture */
export function schreibe(z, { sag, still = () => { }, zeig = () => { } } = {}) {
  return new Promise(fertig => {
    const lu = z.name, max = +z.o.max || LUECKEN[lu].max, s = el('div', 'zettel streifen eigen'), blatt = el('div', 'papier'), p = el('div', 'p'), t = el('span', 'eigentext'), feld = el('input', 'schreibfeld'); blatt.append(el('i')); s.append(blatt, p); p.append(el('span', 'anf', z.text + ' '), t, el('span', 'b leer jetzt', ' ')); s.append(feld);
    t.dir = 'auto'; Object.assign(feld, { type: 'text', autocomplete: 'off', spellcheck: false }); for (const [k, v] of [['autocorrect', 'off'], ['autocapitalize', 'off'], ['aria-label', z.text + ' Schreib, was du willst'], ['data-1p-ignore', ''], ['data-lpignore', 'true']]) feld.setAttribute(k, v); document.querySelector('#tippen').replaceChildren(s);
    let v = '', auf = jetzt(), letzte = auf, setzt = false, zu = false, geholfen = false, vollGesagt = false, leer = null, rand = null, redet = null, tipp = '', gehalten = true; const los = () => { gehalten = false; }; addEventListener('keyup', los); // the colon of the beginning may still be held down
    const fuss = h => { if (h !== tipp) hinweis(tipp = h); };
    const passen = () => { // the longer the text, the smaller the letters; only when they would become too small it takes a second line
      s.classList.remove('voll'); s.style.fontSize = ''; const gross = parseFloat(getComputedStyle(s).fontSize), da = innerWidth * .86, breit = s.offsetWidth; if (breit <= da) return; const k = Math.max(gross * .5, gross * da / breit); s.style.fontSize = k + 'px'; if (s.offsetWidth > da + 2) s.classList.add('voll');
    };
    const mal = () => { t.textContent = v; passen(); zeig(v, { strich: true }); status.eigen.text = v; fuss(sichtbar(v) ? '' : z.o.fuss ?? ''); if (sichtbar(v)) { rand?.remove(); rand = null; } };
    /* one after the other: who still speaks is hurried up. Meanwhile the player may go on writing */
    const ruhe = async () => { while (redet) { eile(); await warte(.03); } }, ruf = async (k, lang) => { const r = z.ruf?.[k]; if (!r || !sag) return; await ruhe(); if (zu) return; const q = redet = sag(r, lang); try { await q; } finally { if (redet === q) redet = null; } };
    const nimm = () => { // the field has changed
      if (zu) return; letzte = jetzt(); const vor = v; let neu = sauber(feld.value); if (!setzt) { neu = neu.replace(/^\s+/, ''); const Z = zeichen(neu); let zuviel = Z.length > max; if (zuviel) neu = Z.slice(0, max).join(''); while (neu.length > max * 8) { neu = zeichen(neu).slice(0, -1).join(''); zuviel = true; } if (neu !== feld.value) feld.value = neu; if (zuviel) { fx.papier(.35); if (!vollGesagt) { vollGesagt = true; ruf('voll'); } } } // what stands there stays, only what does not fit any more is left out
      v = neu; if (!redet) still(); if (v === vor) return; if (v.length < vor.length) fx.papier(.6); else fx.taste(v.length); mal();
    };
    const schluss = async text => {
      zu = true; aufSchreiben(null); weg(); removeEventListener('keyup', los); removeEventListener('resize', passen); feld.remove(); rand?.remove(); hinweis(''); status.erwartet = null; status.eigen = null; merke(lu, text); s.classList.add('fertig'); setTimeout(() => s.remove(), 270); zeig(text || LUECKEN[lu].ersatz, { hand: text ? 'held' : 'kowalke' }); await ruhe(); still(); await warte(text ? .5 : 1.6); fertig(stand(lu)); // what somebody else has filled in must be read before the picture changes
    };
    const enter = () => { if (jetzt() - auf < FRISCH) return; letzte = jetzt(); const text = v.trim(); if (sichtbar(text)) return schluss(text); if (!leer) { const l = leer = { seit: jetzt(), aus: false }; fx.papier(.5); ruf('leer', true).then(() => { l.aus = true; }); } else if (leer.aus && jetzt() - leer.seit >= 1000) schluss(''); };
    const nah = () => { if (document.activeElement !== feld) feld.focus({ preventScroll: true }); };
    aufSchreiben((e, altGr) => { // true: nobody else needs this key
      if (e.key === 'Escape') return e.isComposing; if (!e.repeat) gehalten = false; else if (gehalten) { e.preventDefault(); return true; } if (e.key === 'Tab') { e.preventDefault(); return true; } if ((e.metaKey || e.ctrlKey) && !altGr) { if (/^[ayz]$/i.test(e.key)) e.preventDefault(); return true; }
      if (/^(Arrow|Page|Home$|End$|Delete$|Insert$)/.test(e.key) && !e.isComposing) { e.preventDefault(); return true; } nah(); if (e.isComposing || e.keyCode === 229) return true; if (!e.repeat) letzte = jetzt();
      if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) enter(); return true; }
      if (!e.isTrusted) { if (e.key === 'Backspace') feld.value = zeichen(feld.value).slice(0, -1).join(''); else if (zeichen(e.key).length === 1) feld.value += e.key; nimm(); } // the bots of the tests and of the rehearsal stage
      return true;
    });
    feld.addEventListener('beforeinput', e => { if (e.inputType === 'insertReplacementText' && zeichen(e.data ?? e.dataTransfer?.getData('text/plain') ?? '').length === 1) return; /* the accent menu of a Mac: hold e, choose é. Whole words are spelling correction */ if (/^insertFrom|^insertReplacement|^history/.test(e.inputType)) e.preventDefault(); }); for (const k of ['paste', 'drop']) feld.addEventListener(k, e => e.preventDefault());
    feld.addEventListener('compositionstart', () => { setzt = true; }); feld.addEventListener('compositionend', () => { setzt = false; nimm(); }); feld.addEventListener('input', nimm); addEventListener('resize', passen);
    const weg = proBild(() => { // stands still during the pause, as jetzt() does
      if (zu || pausiert()) return; nah(); const still = jetzt() - letzte; if (sichtbar(v) || setzt) { if (still > SCHLUSS) fuss(z.o.fuss ?? ''); return; }
      if (!geholfen && still > HILFE) { geholfen = true; ruf('hilfe'); } if (!rand && still > RAND && z.o.rand) { rand = el('div', 'randnotiz', z.o.rand); s.append(rand); }
    });
    status.erwartet = 'EIGEN'; status.text = z.text; status.eigen = { name: lu, max, text: '' }; nah(); mal();
  });
}
