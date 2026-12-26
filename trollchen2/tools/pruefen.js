// node tools/pruefen.js - quick check before every push (a second): proofs, versions, files, recordings, links
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), D = path.join(__dirname, '..'), lies = f => fs.readFileSync(path.join(D, f), 'utf8'); global.self = global.self || {};
const { Sim, layDoll } = require('../sim.js'), { LEVELS } = require('../levels.js'), { UNTEN } = require('../unten.js'), P = {}, fehler = []; const ok = (b, t) => { if (!b) fehler.push(t); };
new Function('window', 'self', lies('proof.js') + ';window.P=typeof TProof!=="undefined"?TProof:window.TProof||self.TProof;window.U=typeof TProofU!=="undefined"?TProofU:window.TProofU||self.TProofU')(P, P);
const lauf = (l, ein, dolls) => { const s = new Sim(l, { dolls: dolls || null, loud: false }); while (!s.dead && !s.won && s.t < ein.length * 12 + 2) s.step(+(ein[s.t / 12 | 0] || 0)); return s; };
LEVELS.forEach((l, i) => { const p = P.P[i]; let dolls = l.dolls ? [] : null; for (const t of p.p || []) { const s = lauf(l, t, dolls); ok(s.dead, i + 1 + ' ' + l.name + ': Sturz fehlt'); dolls = layDoll(s); } const s = lauf(l, p.in, dolls); ok(s.won && s.t === p.t, i + 1 + ' ' + l.name + ': Beweis stimmt nicht mehr (' + s.t + ' statt ' + p.t + ')'); });
for (const i in UNTEN) { const s = lauf(UNTEN[i], P.U[i].in); ok(s.won, 'Unterwelt ' + i + ': Beweis stimmt nicht mehr'); }
// a fake door must set off its rule however the player runs or falls into it (once it was missed when a step was long enough)
let zu = 7; const rnd = () => (zu = zu * 16807 % 2147483647) / 2147483647;
for (const l of LEVELS.concat(Object.values(UNTEN))) for (const b of (l.bodies || []).filter(b => b.k === 'fake')) {
  const n = (l.rules || []).findIndex(r => r.on[0] === 'touch' && r.on[1] === b.id && r.need == null); if (n < 0) continue; let miss = 0, da = 0;
  for (let k = 0; k < 150; k++) { const s = new Sim(l), q = s.body(b.id), ein = rnd() * 7 | 0; q.gone = false; s.x = q.x - 30 + rnd() * 70; s.y = q.y - 90 + rnd() * 85; s.vx = (rnd() - .5) * 300; s.vy = rnd() * 500; for (let t = 0; t < 90 && !q.gone; t++) s.step(ein); if (!q.gone || s.dead) continue; s.step(ein); s.step(ein); da++; if (!s.rules[n]) miss++; }
  ok(da > 20 && !miss, l.name + ': falsche Tür ' + b.id + ' bleibt ' + miss + ' von ' + da + ' Mal ohne Wirkung');
}
const V = /const VERSION = '([\d.]+)'/.exec(lies('main.js'))[1]; for (const f of ['index.html', 'sw.js', 'solver.js', 'main.js']) for (const m of lies(f).matchAll(/\?v=([\d.]+\d)|trollchen2-(\d+\.\d+\.\d+)/g)) ok((m[1] || m[2]) === V, f + ': Version ' + (m[1] || m[2]) + ' statt ' + V);
if (fs.existsSync(path.join(D, '../index.html'))) for (const f of ['../index.html', '../README.md', '../CLAUDE.md']) ok(lies(f).includes(V), f + ': Version ' + V + ' fehlt');
const core = new Function('self', 'caches', 'location', lies('sw.js') + ';return CORE')({ addEventListener() {} }, {}, {}); for (const m of lies('index.html').matchAll(/(?:src|href)="([\w-]+\.(?:js|css)\?v=[\d.]+)"/g)) ok(core.includes(m[1]), 'sw.js: ' + m[1] + ' fehlt in CORE'); for (const f of core) ok(f === './' || fs.existsSync(path.join(D, f.split('?')[0])), 'CORE: ' + f + ' gibt es nicht');
ok(fs.readdirSync(path.join(D, 'speech')).filter(f => f.endsWith('.mp3')).length === 77, 'speech/: nicht 77 Clips'); for (const f of ['impressum.html', 'datenschutz.html']) for (const m of lies(f).matchAll(/\?v=([\d.]+\d)/g)) ok(m[1] === V, f + ': Version ' + m[1] + ' statt ' + V);
for (const f of fs.readdirSync(D).filter(f => /\.(js|css|html)$/.test(f))) ok(!/['"(]\.\.\//.test(lies(f)), f + ': greift aus dem Ordner hinaus, der Server hat nur ihn');
for (const f of fs.readdirSync(D).filter(f => f.endsWith('.js'))) try { execFileSync(process.execPath, ['--check', path.join(D, f)], { stdio: 'pipe' }); } catch (e) { fehler.push(f + ': Syntaxfehler'); }
const { has } = require('../stimme.js'), stumm = require('./saetze.js').filter(s => !fs.existsSync(path.join(D, 'stimme', s.id + '.mp3'))); if (stumm.length) console.log('Hinweis: ' + stumm.length + ' Sätze ohne Aufnahme');
for (const s of require('./saetze.js')) ok(!!has(s.text) === fs.existsSync(path.join(D, 'stimme', s.id + '.mp3')), 'stimme.js passt nicht zu den Dateien: ' + s.text);
console.log(fehler.length ? fehler.join('\n') : 'Alles in Ordnung: ' + LEVELS.length + ' Level, ' + Object.keys(UNTEN).length + ' Unterwelten, Version ' + V); process.exitCode = fehler.length ? 1 : 0;
