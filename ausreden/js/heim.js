// The boards in front of the curtain: home, programme (Spielplan), page of an episode, names. One large strip, at most three small ones with one line each.
import * as R from './regie.js';
import { waehle, tippe, eingabe, hinweis } from './tippen.js';
import { profil, name, namen, hatName, waehleProfil, gastModus, sichern, abgleich, beiAenderung } from './speicher.js';
import { stand, weiterBei } from './folge.js';
import { neue } from './sammlung.js';
import { FOLGEN } from './folgen.js';
import { TITEL, SPRUCH } from './titel.js';

const T = document.querySelector('#tippen'), { el } = R;
/* Which board is up: heim, plan, folge, namen, tafel, ausweis, erst, klopfen, handy, or spiel for the play itself. The style sheet and the pause go by it */
export const ort = o => { document.body.dataset.ort = o; }, imSpiel = () => document.body.dataset.ort === 'spiel';

/* Menu items are typed (or clicked), like everything else. bei: patzer(n) while typing, buchstabe(share, n, text), fertig(result of tippe, null after a click; whether it was a real click and not Enter), ungezaehlt, anders(f) and platz(k) as in waehle,
   zurueck: result for Esc (by itself the strip that leads back, if there is one). While a word is being typed, Esc and Backspace lead back to the choice */
export const HEIM = ['Zurück', 'Später', 'Hauptmenü'];
export async function menue(liste, fuss = profil().menueKlar ? '' : 'Lostippen oder anklicken', bei = {}) {
  const zurueck = bei.zurueck ?? HEIM.find(x => liste.includes(x)), ende = x => { T.classList.remove('menue'); T.replaceChildren(); hinweis(''); if (hatName() && !profil().menueKlar) { profil().menueKlar = true; sichern(); } return x; };
  for (; ;) {
    T.classList.add('menue'); T.classList.toggle('viele', liste.length > 4); const w = await waehle(liste.map(text => ({ text })), { cls: 'menue', klick: true, fuss, anders: bei.anders, platz: bei.platz, zurueck }); if (w.k < 0) return ende(w.x);
    const text = liste[w.k]; let e = null; if (w.t0) e = await tippe(text, { ab: 1, t0: w.t0, streifen: w.streifen, milde: true, menue: true, beiPatzer: bei.patzer, beiBuchstabe: bei.buchstabe, ungezaehlt: bei.ungezaehlt });
    if (e?.grund === 'zurueck') { bei.buchstabe?.(0, 0, text); continue; } w.streifen.remove(); bei.fertig?.(e?.klick ? null : e, w.maus || !!e?.maus); return ende(text);
  }
}

/* ---------- parts of a board ---------- */
let V = ''; export const einrichten = version => { V = version; };
const text = (tag, cls, t) => { const e = el(tag, cls); e.textContent = t; return e; };
export function brett(o, ...teile) { ort(o); const h = el('div', 'heim ' + (o === 'heim' ? 'start' : o)); h.append(...teile); R.tafel(h); return h; }
/* A picture that does not arrive is asked for again, five times within about half a minute. Meanwhile, and if it never comes, the empty frame says so instead of standing there green. It is drawn on a canvas and not hung up as an <img>: in Safari the frame sometimes stayed empty although the picture had probably arrived (seen by a player, not reproduced here; suspected: late decoding inside a turned, clipped, shadowed sheet) */
const LEER = 'Das Bild wird noch aufgehängt.';
export function foto(datei, cls = 'still') {
  const f = el('div', cls), i = el('img'), wo = `bilder/${datei}.jpg?v=${V}`; let n = 0; i.fetchPriority = 'high'; const sagt = setTimeout(() => { f.dataset.leer = LEER; }, 1500);
  i.onload = () => { const c = el('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); clearTimeout(sagt); delete f.dataset.leer; f.replaceChildren(c); }; i.onerror = () => { f.dataset.leer = LEER; if (++n < 6) setTimeout(() => { i.src = `${wo}&${n + 1}`; }, 600 * 2 ** (n - 1)); }; i.src = wo; return f;
}
export const zettel = (t, cls = '') => { const z = el('div', 'zettel note ' + cls), p = el('div', 'p'); p.append(...[t].flat().map(x => text('span', '', x))); z.append(p); return z; };
const platz = (cls = '') => el('div', 'platz ' + cls);
/* the paper poster: a still, a small red line, a title, one or two lines, the large strip */
function plakat(bild, klein, titel, zeilen, knopf) {
  const z = el('div', 'zettel aushang'), p = el('div', 'p'), t = el('div', 'text'), gross = platz('gross' + (knopf.length > 8 ? ' lang' : '')); t.append(text('small', '', klein), text('h1', '', titel)); for (const x of zeilen) if (x) t.append(text('p', '', x)); t.append(gross); p.append(foto(bild), t); z.append(p); return { z, gross };
}
const zuletzt = (S, l) => { const t = l && S?.length ? stand(S, l).hier : ''; return t ? `Zuletzt: ${t}` : ''; };
const fertig = (f, p = profil()) => p[f.nr > 1 ? 'fertig' + f.nr : 'fertig'];
/* the open question from the end of the episode before */
const frage = f => FOLGEN.find(x => x.nr === f.nr - 1)?.frage ?? SPRUCH;

/* ---------- home ---------- */
let gehangen = false; // the letters swing in once per page load
/* returns { f, ab } to play an episode, or { w: 'Verhör' | 'Ausstellung' | 'Spielplan' | 'Namen wechseln' }, w: null if the player has been deleted in another tab */
export async function heim(szenen) {
  const p = profil(), W = weiterBei(p), hier = W?.lauf, n = text('div', 'name-in', `${name()} in:`), titel = R.schriftzug(TITEL.toUpperCase(), { gag: true }), best = p.best ?? 0; titel.classList.toggle('haengt', gehangen); gehangen = true;
  const L = [], P = [], tueren = el('div', 'tueren'), wechseln = platz('blass wechseln'), tuer = (w, zeile, cls) => { const d = el('div', 'tuer'), q = platz(); d.append(q, text('p', cls, zeile)); tueren.append(d); L.push(w); P.push(q); }; let A;
  if (W) { A = plakat('folge-' + W.f.nr, `FOLGE ${W.f.nr}${hier || !p.fertig ? '' : ' · NEU'}`, W.f.titel, [hier ? zuletzt(szenen[W.f.nr], hier) : frage(W.f)], 'Weiter'); L.push('Weiter'); }
  else { A = plakat('verhoer', `FOLGE ${FOLGEN.at(-1).nr + 1} WIRD NOCH GEPROBT`, 'Bis dahin wirst du verhört.', [best ? `Rekord: ${best} ${best === 1 ? 'Ausrede' : 'Ausreden'}` : 'Noch kein Rekord.'], 'Verhör'); L.push('Verhör'); }
  P.push(A.gross);
  if (W && !p.fertig) { if (hier) tuer('Von vorn', 'Noch einmal ganz still stehen'); }
  else { tuer('Spielplan', 'Alle Folgen, alle Szenen'); if (W) tuer('Verhör', 'Lügen, bis es auffliegt.' + (best ? ` Rekord: ${best}` : '')); if (neue().length) tuer('Ausstellung', 'Neu: etwas unter einem Tuch', 'neu'); else tuer('Ausstellung', 'Alles über dich. Leider.'); }
  L.push('Namen wechseln'); P.push(wechseln); brett('heim', titel, n, wechseln, A.z, tueren);
  let raus; const halt = beiAenderung(() => { abgleich(); if (!hatName()) raus?.(null); }), w = await menue(L, undefined, { platz: k => P[k], anders: f => { raus = f; } }); halt(); R.tafel(); return w === 'Weiter' ? { f: W.f, ab: hier ? { ...hier, weiter: true } : null } : w === 'Von vorn' ? { f: W.f, ab: null } : { w };
}

/* ---------- programme and page of an episode: { f, ab }, or null for the way back ---------- */
export async function spielplan(szenen) {
  for (; ;) {
    const p = profil(), W = weiterBei(p), viele = FOLGEN.length > 6, r = el('div', 'raster' + (viele ? ' zwei' : '')), P = [], unten = platz(); r.style.setProperty('--n', viele ? Math.ceil(FOLGEN.length / 2) : FOLGEN.length);
    for (const f of FOLGEN) {
      const da = W?.lauf && W.f === f, k = el('div', 'folge' + (da ? ' da' : '')), q = platz(), s = da ? 'HIER BIST DU' : fertig(f, p) ? 'GESEHEN' : ''; k.append(foto('folge-' + f.nr), text('span', 'nr', f.nr)); if (s) k.append(text('i', '', s)); k.append(text('h3', '', f.titel), q); r.append(k); P.push(q);
    }
    brett('plan', zettel('Was wird heute gegeben?'), r, unten); const x = await menue([...FOLGEN.map(f => f.wort), 'Zurück'], undefined, { platz: k => P[k] ?? unten }); R.tafel(); if (x === 'Zurück') return null;
    const y = await seite(szenen, FOLGEN.find(f => f.wort === x)); if (y) return y;
  }
}
async function seite(szenen, f) {
  const p = profil(), hier = p.lauf[f.nr], gesehen = i => p.gesehen.includes(i), da = Object.keys(f.kurz).filter(gesehen), gross = hier ? 'Hier weiter' : 'Von vorn';
  const zu = hier || fertig(f, p) ? f.wege.filter(([i]) => f.kurz[i] && !gesehen(i)).length : 0; // optional scenes only: the others come by themselves
  const A = plakat('folge-' + f.nr, 'FOLGE ' + f.nr, f.titel, [hier ? zuletzt(szenen[f.nr], hier) : fertig(f, p) ? '' : frage(f), zu ? zu === 1 ? 'Eine Tür ist noch zu.' : `${zu} Türen sind noch zu.` : ''], gross), oben = el('div', 'reihe1'), unten = el('div', 'reihe1 blass');
  const L = [gross], P = [A.gross], dazu = (r, t) => { const q = platz(); r.append(q); L.push(t); P.push(q); }; for (const i of da) dazu(oben, f.kurz[i]); if (hier) dazu(unten, 'Von vorn'); dazu(unten, 'Zurück');
  brett('seite', A.z, oben, unten); const x = await menue(L, undefined, { platz: k => P[k] }); R.tafel(); if (x === 'Zurück') return null;
  return { f, ab: x === 'Hier weiter' ? { ...hier, weiter: true } : x === 'Von vorn' ? null : { szene: da.find(i => f.kurz[i] === x) } };
}

/* ---------- names ---------- */
/* returns 'neu' for a new player, who starts with episode 1, otherwise nothing */
export async function namensseite() {
  for (; ;) {
    abgleich(); if (!namen().length) return; let ende; const N = namen(), da = hatName(), r = el('div', 'reihe1' + (N.length > 12 ? ' klein' : '')), knopf = (t, x, cls) => { const b = el('button', 'zettel karteichen ' + cls), q = text('div', 'p', t); b.type = 'button'; b.append(q); b.onclick = () => { b.blur(); ende(x); }; return b; };
    N.slice(0, 24).forEach(n => r.append(knopf(n, { n }, ''))); const h = brett('namen', zettel('Wer steht heute auf der Bühne?'), r); if (da) h.append(knopf('Zurück', { zurueck: 1 }, 'zurueck'));
    const halt = beiAenderung(() => { abgleich(); if (namen().join('\n') !== N.join('\n') || hatName() !== da) ende({ neu: 1 }); }); // somebody has come or gone in another tab
    const e = await eingabe(11, null, { fuss: 'Tipp deinen Namen und drück <b>Enter ⏎</b>. Neu hier? Auch gut.', anders: f => { ende = f; }, zurueck: da ? { zurueck: 1 } : undefined }); halt(); T.replaceChildren(); R.tafel(); if (e.neu) continue;
    if (e.zurueck) return; const n = (e.n ?? e).toUpperCase(), alt = N.find(x => x.toUpperCase() === n); if (alt) { if (alt !== name()) waehleProfil(alt); return; }
    ort('tafel'); R.tafel(R.unterzeile('Personalabteilung', `${n} steht auf keiner Liste.`, true)); const w = await menue(['Neu hier', 'Vertippt'], undefined, { zurueck: 'Vertippt' }); R.tafel(); if (w === 'Neu hier') { gastModus(); waehleProfil(n); return 'neu'; }
  }
}
