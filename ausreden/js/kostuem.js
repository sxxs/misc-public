// Costume changes of the hero, shared by episodes and interrogation.
import * as B from './buehne.js';
import { name } from './speicher.js';
import { schildText } from './figuren.js';
// aus: as a child; statue; wache: statue with a cap; mantel; mantelwache: coat with a cap; kittel: overall; kaiser: statue without plinth, the beard comes extra
export function regieKostuem(k) {
  const f = B.fig.HELD; const mantel = k.startsWith('mantel'); f.muetze.visible = k.endsWith('wache'); f.mantel.visible = mantel; f.nummer.visible = k === 'mantelwache'; f.armL.visible = f.armR.visible = !mantel; f.verkleide(k === 'aus' || k === 'kittel' || mantel ? 0 : 1); f.kittel.forEach(m => { m.visible = k === 'kittel'; }); f.bart.visible = f.hoerer.visible = f.besenbart.visible = f.besen.visible = false; if (k === 'kittel') f.traeger.visible = false; f.kranz.visible = f.sockel.visible = f.schild.visible = k === 'statue';
  if (k === 'kaiser') f.kranz.visible = true;
  if (k === 'aus') { f.haelt = false; f.nase.visible = false; f.setz({ armR: .12, foreR: -.12 }); } else if (k === 'statue') schildText(f, name());
}
