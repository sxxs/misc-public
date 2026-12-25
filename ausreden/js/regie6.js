// Episode 6: the stage commands of the script, put together from schlange.js, gleich.js, voegel.js and druckfehler.js. A command that is missing here is the one of folge.js.
// Each gets its arguments, zack (the stage is being set or the curtain is closed: final state at once) and the commands of folge.js.
import * as T from 'three';
import * as B from './buehne.js';
import { card, put } from './papier.js';
import * as R from './regie.js';
import * as D from './druckfehler.js';
import * as G from './gleich.js';
import * as S from './schlange.js';
import * as V from './voegel.js';
import * as Fl from './flaechen.js';
import { fx } from './ton.js';
import { warte } from './uhr.js';
import { LAUNE } from './figuren.js';
import { stand } from './schreiben.js';

const f = n => B.fig[n], eigen = lu => { const e = stand(lu); return { text: e.text, wie: e.wie }; }; // what hangs there: own text, or the substitute
/* bubbles keep off the board, see setzBlase in regie.js: [x0, x1, y0, y1, z, weight] */
const schuetze = x => { B.st.ort().schutz = x === null ? null : [[x - 1.75, x + 1.75, 3.65, 5.25, -.86, 1.2]]; };
let hand = false, nah = false, liste = false, lesen = false; B.raeumer.add(() => { hand = nah = liste = lesen = false; if (f('HELD').mund !== 'zu') f('HELD').sagMund('zu'); });
export const schildFrei = () => lesen; // he reads the sign: neither stamp nor verdict may cover it
/* the beam of the lamp */
let kegel = null; const strahl = b => { if (!kegel) { kegel = card(3.4, 2.6, k => { const G = k.g, l = G.createLinearGradient(-1.6, 0, 1.6, 0); l.addColorStop(0, 'rgba(255,240,150,.95)'); l.addColorStop(1, 'rgba(255,240,150,.12)'); G.fillStyle = l; G.beginPath(); G.moveTo(-1.6, 1.08); G.lineTo(1.6, .1); G.lineTo(1.6, 2.5); G.lineTo(-1.6, 1.52); G.fill(); }, { cast: false }); kegel.material = new T.MeshBasicMaterial({ map: kegel.material.map, transparent: true, depthWrite: false, fog: false }); put(b.lampe, kegel, 2.1, -.96, -.02); } return kegel; };

export const befehle6 = {
  aushang: (a, zack) => { if (!zack) R.stille(); return G.aushang(a[0], zack, a[0] === 'haengt' || a[0] === 'gestrichen' ? eigen('was') : {}); },
  anzeige: async (a, zack) => { if (a[0] === 'zuckt') return G.schwanzZuckt(zack); if (a[0] === 'seite') { if (!zack) R.stille(); const x = G.anzeige('seite', zack); schuetze(null); return x; } schuetze(.1); return G.anzeige(a[0], zack, a[0] === 'haengt' ? eigen('warum') : {}); },
  namenszettel: (a, zack) => G.namenszettel(a[0], zack, a[0] === 'ente' ? { ...eigen('wer'), ente: V.alteEnte() } : {}),
  nummernzettel: (a, zack) => G.nummernzettel(a[0], +a[1], zack),
  schlange: (a, zack) => a[0] === 'hundweg' ? S.hundWeg(zack) : S.schlange(a[0], zack, stand('was').gruppe),
  zeig: (a, zack, regie) => a[0] === 'kescher' ? G.kescher(true, zack) : regie.zeig(a),
  liste: (a, zack) => { liste = true; return G.liste(zack); },
  zeigt: (a, zack) => { if (!zack) R.stille(); return G.zeigtSchild(zack); },
  grosser: (a, zack) => { if (!zack) R.stille(); return G.grosser(a[0], zack); },
  entschuldigung: (a, zack) => { if (!zack) R.stille(); return G.entschuldigung(zack, eigen('warum').text); },
  blickt: (a, zack) => G.dinoBlickt(a[0], zack),
  aufsteigen: (a, zack) => { if (!zack) R.stille(); return G.aufsteigen6(zack); },
  handinhand: (a, zack) => { hand = true; return G.handinhand(zack); },
  voegel: (a, zack) => { if (!zack) R.stille(); return V.voegel(a[0], zack); },
  /* both turn their heads to where the queue ends, slowly, and see it. He first, then she; nobody smiles */
  async blickenbeide(a, zack) { if (zack) return; R.stille(); const h = f('HELD'), m = f('MUTTER'); h.setz({ ...LAUNE.stutzt, lookX: .7, lookY: .1 }); m.setz({ ...LAUNE.neutral, lookX: -.7, lookY: -.2 }); await warte(.8); h.sagMund('o'); for (const x of [.4, 0, -.45, -.8, -1]) { h.setz({ lookX: x, lookY: -.05, lid: .05, tilt: -x * .1, lean: -x * .03 }); await warte(.16); m.setz({ lookX: Math.min(-.7, x), lookY: -.05, lid: .3, tilt: -x * .08 }); await warte(.1); } },
  /* lampe: the guard thinks, puts the net away, switches his lamp on and off again, and bows. statue: a spotlight, and nothing at all happens */
  async auftritt(a, zack, regie) {
    if (a[0] === 'statue') B.lichtFolgt('STATUE', 2.7, .24, .5); if (zack) return; R.stille(); if (a[0] === 'statue') { fx.klatsch(); await warte(1.9); return; }
    const b = f('BRÖMMEL'), k = strahl(b); b.setz({ ...LAUNE.neutral, lookX: -.6, lookY: 1, tilt: .1 }); await warte(.9); G.kescher(false, false); await warte(.25); b.lampe.visible = true; b.lampeW = 1.5; k.visible = false; b.lampe.position.set(0, -.2, .3); b.setz({ ...LAUNE.froh, armR: .12, foreR: 2.5, tilt: 0, lookX: 0, lookY: 1 }); await warte(.6); /* upwards, so that everybody sees the beam */
    fx.klatsch(); k.visible = true; B.licht(1.1, 2.7, .2, .55); if (f('KOWALKE').g.visible) f('KOWALKE').setz({ ...LAUNE.streng, lookX: -1, lookY: .6 }); await warte(1.2); fx.klatsch(); k.visible = false; regie.licht(['-.3', '2.4', '.62', '1.1']); await warte(.6); b.setz({ lean: .24, nod: .3, sq: -.05, lookY: -.6, armR: .4, foreR: .2 }); await warte(.55); b.lampe.visible = false; b.lampeW = 0; b.setz({ ...LAUNE.froh, lean: 0, nod: 0, sq: 0 }); G.kescher(true, true); await warte(.25);
  }
};
/* shots that need something done first: the sign comes forward on its post, the head of the dinosaur is somewhere else every time. Returns the shot */
export function einstellung6(name, sofort) {
  const vor = nah; nah = name === 'sockelschild'; if (nah && !vor) { if (!sofort) R.stille(); G.schildNah(true, sofort); } else if (vor && !nah) G.schildNah(false, sofort);
  if (lesen || name === 'sockeldino') { lesen = name === 'sockeldino'; B.st.ort().schutz = lesen ? [[-3.35, -1.25, 1.5, 2.6, -.7, 7], [-.75, .75, 2.9, 4.1, -1.3, 9]] : null; }
  if (['anzeigenah', 'gruppe', 'tafelnah'].includes(name) && !sofort) R.stille(); if (name === 'dino' && B.ortIst() === 'halle') { const d = f('DINO'), P = { ...d.P }; Object.assign(d.P, d.Z); d.stelle(0); const x = d.Z.x + d.kopfX() + .45, y = d.Z.y + d.kopfPos[1] + .5; Object.assign(d.P, P); d.stelle(0); /* where the head will be, not where it is on its way */ return [x, y, 5.6, x, y, d.g.position.z]; }
  if (name === 'grosser' && B.ortIst() === 'eingang') return [-5, 3.6, 13.6, -5, 3.4, 0];
  if (name === 'held2') { const x = f('HELD').Z.x; return [x - .1, 2.9, 11, x - .1, 2.75, 0]; } return G.SCHUSS6[name] ?? name;
}
/* after every line of the hero: mother and child hold hands until the curtain, the list stays in his hand */
export const nachZeile6 = () => { if (hand) G.handinhand(false); if (liste) G.haeltListe(false); };
