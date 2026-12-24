// Records the missing sentences of the narrator with ElevenLabs. Needs Node 18 or newer, nothing else.
//   ELEVENLABS_API_KEY=... node tools/aufnehmen.mjs --stimmen                 lists the voices of the account with their ids
//   ELEVENLABS_API_KEY=... node tools/aufnehmen.mjs --stimme --probe          five sentences, to compare them with the old clips
//   ELEVENLABS_API_KEY=... node tools/aufnehmen.mjs --stimme                  everything that is missing; can be stopped and started again
//   node tools/aufnehmen.mjs --liste                                          what is missing, and how many characters that is
//   node tools/aufnehmen.mjs --nochmal "Text"                                 throws one recording away, so that the next run makes a new one
//   Options: --stimme <other id>, --modell eleven_v3, --ruhe 0.5 (stability), --stil 0.2, --ohne-tipps
// The defaults are the narrator: "Chris Beck - Witty, Energetic and Bright", the voice of the clips of version 1. Do not change them,
// or new sentences sound like somebody else. Model and values were chosen by ear, those of the old clips are not known.
// The key is read from the environment only and is never written anywhere.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), D = path.dirname(fileURLToPath(import.meta.url)), DIR = path.join(D, '..', 'stimme'), all = require('./saetze.js'), { key } = require('../stimme.js');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, has = n => process.argv.includes('--' + n), file = id => path.join(DIR, id + '.mp3');
const ERZAEHLER = 'SfAtBxtKeIJ5PJmhPaty';
const KEY = process.env.ELEVENLABS_API_KEY, API = 'https://api.elevenlabs.io/v1/', H = { 'xi-api-key': KEY };
const need = () => { if (!KEY) { console.error('ELEVENLABS_API_KEY fehlt. Aufruf: ELEVENLABS_API_KEY=... node tools/aufnehmen.mjs ...'); process.exit(1); } };
fs.mkdirSync(DIR, { recursive: true });
// stimme.js gets the list of all recordings that exist and still belong to a sentence
function liste() { const ids = all.filter(s => fs.existsSync(file(s.id))).map(s => s.id).sort(), f = path.join(D, '..', 'stimme.js'), s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace(/const HABE = '[^']*';/, `const HABE = '${ids.join(' ')}';`)); return ids.length; }
const open = all.filter(s => !fs.existsSync(file(s.id)) && !(has('ohne-tipps') && s.tipp)), chars = l => l.reduce((n, s) => n + s.text.length, 0);
if (has('stimmen')) { need(); const r = await fetch(API + 'voices', { headers: H }); if (!r.ok) throw Error(r.status + ' ' + await r.text()); for (const v of (await r.json()).voices) console.log(v.voice_id, v.name, v.category || ''); }
else if (has('nochmal')) { const f = file(key(arg('nochmal', ''))); if (fs.existsSync(f)) { fs.unlinkSync(f); console.log('Weg. Beim nächsten Lauf neu.'); } else console.log('Dafür gibt es keine Aufnahme.'); liste(); }
else if (has('stimme')) {
  need(); const a = arg('stimme'), v = a && !a.startsWith('--') ? a : ERZAEHLER, todo = has('probe') ? open.slice(0, 5) : open; let n = 0;
  try {
    for (const s of todo) {
      let r; for (let k = 0; k < 4; k++) { r = await fetch(API + 'text-to-speech/' + encodeURIComponent(v) + '?output_format=mp3_44100_128', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ text: s.text, model_id: arg('modell', 'eleven_v3'), voice_settings: { stability: +arg('ruhe', .5), similarity_boost: .75, style: +arg('stil', .2) } }) }); if (r.status !== 429 && r.status < 500) break; await new Promise(q => setTimeout(q, 3000 * (k + 1))); }
      if (!r.ok) throw Error(r.status + ' ' + (await r.text()).slice(0, 300)); const b = Buffer.from(await r.arrayBuffer()); if (b.length < 2000) throw Error('Leere Aufnahme: ' + s.text); fs.writeFileSync(file(s.id), b); console.log(++n + '/' + todo.length, s.id, s.text);
    }
  } finally { console.log(liste(), 'von', all.length, 'Sätzen haben jetzt eine Aufnahme.'); }
}
else { for (const s of open) console.log(s.id.padEnd(12), s.text); console.log('\n' + open.length + ' von ' + all.length + ' Sätzen fehlen, zusammen ' + chars(open) + ' Zeichen.', liste() + ' Aufnahmen vorhanden.'); }
