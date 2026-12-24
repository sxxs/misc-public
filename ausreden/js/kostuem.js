// Costume changes of the hero, shared by episodes and interrogation.
import * as B from './buehne.js';
import { name } from './speicher.js';
import { schildText } from './figuren.js';
export function regieKostuem(k) {
  const f = B.fig.HELD; f.muetze.visible = k === 'wache'; f.mantel.visible = k === 'mantel'; f.nummer.visible = false; f.armL.visible = f.armR.visible = k !== 'mantel'; f.verkleide(k === 'aus' || k === 'mantel' ? 0 : 1); f.kranz.visible = f.sockel.visible = f.schild.visible = k === 'statue';
  if (k === 'aus') { f.haelt = false; f.nase.visible = false; f.setz({ armR: .12, foreR: -.12 }); } else if (k === 'statue') schildText(f, name());
}
