// The climb up the tree: 27 steps in three tiers of nine.
import { range, int, rnd } from '../shared/rng.js';
import { reach } from './physics.js';

export const BAUM_SPEED = 270;

export function buildBaum(B) {
  const v = B.v, r = B.r;
  for (let tier = 0; tier < 3; tier++) {
    let ball = -1;
    for (let i = 0; i < 9; i++) {
      if (i % 3 === 0 && tier > 0) ball = i + (i === 6 ? int(r, 0, 1) : int(r, 0, 2));
      const top = i === 8;
      const dropHere = tier > 0 && i === ball && !top;
      const prev = B.last;
      const dy = -Math.round(range(r, 58, 72));
      const max = reach(v, prev.kind === 'branch' ? dy - 24 : dy, { dbl: true });
      const gap = max * range(r, 0.45, 0.54);
      const kind = top || dropHere ? 'solid' : (rnd(r) < 0.5 ? 'branch' : 'solid');
      const w = v * (top ? 1.6 : dropHere ? 1.7 : range(r, 0.62, 0.68));
      const p = B.put(prev.x + prev.w + gap, prev.y + dy, w, kind, { role: 'step', tier: tier + 1, top });
      B.gaps.push({ prev, next: p, gap, dy, max });
      B.last = p;
      B.group++;
      for (let k = 0; k < (i % 2 ? 2 : 0); k++) {
        B.ent('star', p.x + p.w / 2 - 17 + k * 34, p.y - 10, 24, 24, { value: B.ctx.eggs.nacht ? 2 : 1, group: B.group });
      }
      if (dropHere) {
        const x = p.x + 0.95 * v;
        B.ent('drop', x, p.y - 190, 22, 34, { platId: p.id, state: 'hang', y0: p.y - 190, landY: p.y, skin: 'kugel' });
      }
      if (top) {
        if (tier < 2) B.ent('milch', p.x + p.w * 0.6, p.y - 40, 30, 30, { platId: p.id });
        else B.ent('star', p.x + p.w * 0.6, p.y - 30, 24, 24, { value: 10, group: B.group, top: true });
      }
    }
  }
}
