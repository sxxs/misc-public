// Trollchen 2 - level <-> link. Links come from strangers, so nothing passes that is not on a list here.
(function (root) {
'use strict';
const TILES = '.#^~owxT()KSD', KINDS = ['block', 'saw', 'guard', 'fake', 'spike', 'deco'], SKINS = ['', 'card', 'lift', 'crusher', 'plank', 'press', 'button', 'spring'],
  MODES = ['patrol', 'wrap', 'guard', 'go', 'chasex'], ACTS = ['set', 'go', 'drop', 'grav', 'ctl', 'dark', 'say', 'kick', 'moon', 'shake', 'chase', 'chasex', 'wake', 'unlock', 'patrol', 'press'];
const num = (v, lo, hi, d = 0) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 100) / 100)) : d; };
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';
const id = v => typeof v === 'string' && /^[a-z][a-z0-9]{0,9}$/.test(v) ? v : 'x';
const box = a => Array.isArray(a) ? [num(a[0], -3, 20), num(a[1], -3, 26), num(a[2], 1, 18, 1), num(a[3], 1, 24, 1)] : [0, 0, 1, 1];
const pt = a => Array.isArray(a) ? [num(a[0], -3, 20), num(a[1], -3, 26)] : [0, 0];
function clean(l) {
  if (!l || !Array.isArray(l.map) || l.map.length !== 24) return null;
  let S = 0, D = 0, K = 0;
  const map = l.map.map(r => Array.from({ length: 18 }, (_, i) => { let c = typeof r === 'string' && TILES.includes(r[i] || '?') ? r[i] : '.'; if (c === 'S' && S++) c = '.'; if (c === 'D' && D++) c = '.'; if (c === 'K' && K++) c = '.'; return c; }).join(''));
  const o = { name: str(l.name, 28) || 'Ohne Namen', world: num(l.world, 0, 5) | 0, map, bodies: [], rules: [], signs: [] };
  for (const f of ['flip', 'wrap']) if (l[f]) o[f] = 1; if (l.gm) o.gm = num(l.gm, .2, 2, 1); { const t = str(l.tip || (Array.isArray(l.tips) ? l.tips[0] : ''), 70); if (t) o.tip = t; }
  for (const b of (Array.isArray(l.bodies) ? l.bodies : []).slice(0, 24)) {
    if (!b || !KINDS.includes(b.k)) continue; const n = { id: id(b.id), k: b.k, at: box(b.at) };
    if (SKINS.includes(b.skin) && b.skin) n.skin = b.skin; for (const f of ['shy', 'nap', 'hide']) if (b[f]) n[f] = 1;
    if (b.mv && MODES.includes(b.mv.m || 'patrol')) n.mv = { m: b.mv.m || 'patrol', to: pt(b.mv.to), sp: num(b.mv.sp, .5, 20, 3) }; o.bodies.push(n);
  }
  for (const r of (Array.isArray(l.rules) ? l.rules : []).slice(0, 24)) {
    if (!r || !Array.isArray(r.on) || !Array.isArray(r.do) || r.on[0] !== 'zone') continue;
    const n = { on: ['zone', ...box(r.on.slice(1, 5))], do: [] }; if (r.rep) n.rep = 1;
    for (const a of r.do.slice(0, 6)) {
      if (!Array.isArray(a) || !ACTS.includes(a[1])) continue; const t = num(a[0], 0, 10), k = a[1];
      if (k === 'set') { if ('.#^~'.includes(a[3]) && a[3]) n.do.push([t, k, box(a[2]), a[3]]); }
      else if (k === 'go' || k === 'patrol') n.do.push([t, k, id(a[2]), pt(a[3]), num(a[4], 1, 20, 8)]);
      else if (k === 'say') n.do.push([t, k, str(a[2], 70)]);
      else if (k === 'kick') n.do.push([t, k, null, num(a[3], -31, 31, -25)]);
      else if (k === 'chase' || k === 'chasex') n.do.push([t, k, id(a[2]), num(a[3], 1, 9, 4)]);
      else if (['drop', 'wake', 'unlock', 'press'].includes(k)) n.do.push([t, k, id(a[2])]);
      else if (k === 'dark' || k === 'shake' || k === 'moon') n.do.push([t, k, num(a[2], k === 'moon' ? .2 : 0, 10, 1)]);
      else n.do.push([t, k]);
    }
    if (n.do.length) o.rules.push(n);
  }
  for (const s of (Array.isArray(l.signs) ? l.signs : []).slice(0, 8)) if (s) o.signs.push({ at: pt(s.at), t: str(s.t, 26), ...(str(s.alt, 26) ? { alt: str(s.alt, 26) } : {}), ...(s.post ? { post: 1 } : {}) });
  return o;
}
const b64 = u8 => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
function encode(l) {
  const c = clean(l), rle = c.map.join('').replace(/(.)\1{2,}/g, (m, ch) => ch + m.length + ';');
  return '1' + b64(new TextEncoder().encode(JSON.stringify([c.name, c.world, rle, c.bodies, c.rules, c.signs, c.flip || 0, c.wrap || 0, c.gm || 0].concat(c.tip ? [c.tip] : []))));
}
function decode(s) {
  try {
    if (typeof s !== 'string' || s[0] !== '1' || s.length > 12000) return null;
    const a = JSON.parse(new TextDecoder().decode(un64(s.slice(1)))); if (!Array.isArray(a) || typeof a[2] !== 'string') return null;
    let m = ''; a[2].replace(/(.)(?:(\d{1,3});)?/g, (_, ch, n) => { if (m.length <= 432) m += ch.repeat(n ? Math.min(432, +n) : 1); return ''; });
    if (m.length !== 432) return null;
    return clean({ name: a[0], world: a[1], map: Array.from({ length: 24 }, (_, i) => m.slice(i * 18, i * 18 + 18)), bodies: a[3], rules: a[4], signs: a[5], flip: a[6], wrap: a[7], gm: a[8], tip: a[9] });
  } catch (e) { return null; }
}
const api = { clean, encode, decode };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TShare = api;
})(typeof self !== 'undefined' ? self : this);
