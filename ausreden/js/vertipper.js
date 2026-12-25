// The title is mistyped once, the way one misses a key when typing blind: a neighbour key on the German keyboard, never swapped letters. No DOM, works for any title.
const REIHEN = [['QWERTZUIOP', 0], ['ASDFGHJKL', .25], ['YXCVBNM', .75]]; // umlauts are left out: with their dots they do not look like a slip
const ort = c => { for (let y = 0; y < 3; y++) { const [r, v] = REIHEN[y], i = r.indexOf(c); if (i >= 0) return [i + v, y]; } return null; };
export const nachbarn = c => { const p = ort(c); return !p ? [] : [...REIHEN.map(r => r[0]).join('')].filter(d => { const q = ort(d); return d !== c && Math.abs(q[1] - p[1]) <= 1 && Math.abs(q[0] - p[0]) <= 1; }); };
/* what must not hang there, even for a second: parts of a word, compared with everything in capitals and without spaces */
const SPERRE = /FI[CK][KH]|FUCK|FOTZ|ARSC|PISS|SCHEI|TITT|SEX|HUR|NUTT|WICH|MILF|DILDO|PENIS|PORN|NAZI|JUD|SIEG|HEIL|KKK|SS|HH|KOT|ASS|DICK|COCK|TOT|GEIL|SAU|DOOF|KACK|MIST/;
export const verboten = (falsch, richtig) => { const s = x => x.replace(/ /g, ''), m = s(falsch).match(SPERRE); return !!m && !s(richtig).includes(m[0]); };
/* every slip the title allows: { zeile, i, ist, soll } (i: place in the row) */
export function vertipper(zeilen) {
  const L = []; zeilen.forEach((t, zeile) => [...t].forEach((soll, i) => { for (const ist of nachbarn(soll)) if (!verboten(zeilen.map((z, k) => k === zeile ? t.slice(0, i) + ist + t.slice(i + 1) : z).join(' '), zeilen.join(' '))) L.push({ zeile, i, ist, soll }); })); return L;
}
/* one of them, at another place than the last time (ort: "row-place") */
export function vertippe(zeilen, letzter, zufall = Math.random) {
  const L = vertipper(zeilen), O = [...new Set(L.map(x => x.zeile + '-' + x.i))].filter(o => o !== letzter), o = O[zufall() * O.length | 0], W = L.filter(x => x.zeile + '-' + x.i === o); return W.length ? { ...W[zufall() * W.length | 0], ort: o } : null;
}
