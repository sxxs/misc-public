// Pure text side of the game: script parser and the key of a recorded line. No DOM, also used by werkzeug/stimmen.
export function lies(txt, warnen = console.warn) {
  const szenen = []; let s = null, wahl = null, opt = null, eigen = null;
  txt.split(/\r?\n/).forEach((ganz, nr) => {
    const wenn = ganz.match(/^\[(!?\w+)\]\s*/), roh = wenn ? ganz.slice(wenn[0].length) : ganz; // [flag] and [!flag]: the line depends on an earlier answer
    if (!roh.trim() || roh.startsWith('#')) return; const z = roh.trim(), innen = /^\s/.test(roh) && opt; let m;
    const rein = x => (innen ? opt.danach : s.zeilen).push(wenn ? { ...x, nr, wenn: wenn[1] } : { ...x, nr });
    if (!innen && !z.startsWith('?')) { wahl = opt = null; } if (!/^\s/.test(roh)) eigen = null;
    if ((m = z.match(/^==\s*(\S+)\s*(.*)$/))) { s = { id: m[1], titel: m[2], zeilen: [] }; szenen.push(s); }
    else if (z.startsWith('?>')) { // own text: a given beginning, then whatever the player likes. The indented lines below belong to the writing itself
      const [t, f = ''] = z.slice(2).split('|').map(x => x.trim()), [name, ...r] = f.split(/\s+/), o = { ohne: true }; r.forEach(x => { const [k, v] = x.split('='); o[k] = v ?? true; }); wahl = opt = null; eigen = { art: 'eigen', text: t, name, o, ruf: {} }; rein(eigen); eigen = s.zeilen.at(-1);
    } else if (eigen && /^\s/.test(roh) && (m = z.match(/^([a-z]+):\s*(.+)$/))) { const q = m[2].match(/^([A-ZÄÖÜ]+)(?:\s*\((\w+)\))?:\s*(.+)$/); if (q) eigen.ruf[m[1]] = { art: 'sag', wer: q[1], laune: q[2], text: q[3], nr }; else eigen.o[m[1]] = m[2]; }
    else if (z[0] === '@') { const [b, ...a] = z.slice(1).split(/\s+/); rein({ art: 'regie', b, a, rest: z.slice(1 + b.length).trim() }); }
    else if (z[0] === '>' || z[0] === '?') {
      const [t, f = ''] = z.slice(1).split('|').map(x => x.trim()), o = {}; f.split(/\s+/).filter(Boolean).forEach(x => { const [k, v] = x.split('='); o[k] = v ?? true; });
      if (z[0] === '>') rein({ art: 'tippen', text: t, o }); else { opt = { text: t, frech: o.frech, o, danach: [], id: kennung('?', t) }; if (!wahl) { wahl = { art: 'wahl', liste: [] }; s.zeilen.push(wahl); } wahl.liste.push(opt); }
    } else if ((m = z.match(/^([A-ZÄÖÜ]+)(?:\s*\((\w+)\))?:\s*(.+)$/))) rein({ art: 'sag', wer: m[1], laune: m[2], text: m[3] });
    else warnen('Folge, Zeile ' + (nr + 1) + ' nicht verstanden: ' + z);
  });
  return szenen;
}
/* Remembered answers. The answers of one choice exclude each other: whoever decides anew, or enters the scene of another route, loses the flag from before. gruppen: the flags of every choice */
export const wahlWorte = sz => sz.flatMap(s => s.zeilen).filter(z => z.art === 'wahl').map(z => z.liste.map(l => l.o.merke).filter(Boolean));
export function merken(M, w, gruppen) { for (const g of gruppen) for (const x of g) if (x !== w && M.includes(x)) M.splice(M.indexOf(x), 1); if (w && !M.includes(w)) M.push(w); }
export const alleSaetze = sz => sz.flatMap(s => s.zeilen).flatMap(z => z.art === 'wahl' ? z.liste.flatMap(l => l.danach) : z.art === 'eigen' ? Object.values(z.ruf) : [z]).filter(z => z.art === 'sag');
/* What is spoken: a player's name cannot be recorded in advance, so it only stands in the strip. */
export function gesprochen(text) { const t = text.replace(/„?\{NAME\}[.!,]?\s*/g, '').replace(/[„“]/g, '').trim(); return t[0].toUpperCase() + t.slice(1); }
export function kennung(wer, text) { let h = 2166136261; for (const c of new TextEncoder().encode(wer + '|' + gesprochen(text))) { h ^= c; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
