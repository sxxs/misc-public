// Lists every spoken line as JSON: node werkzeug/saetze.mjs > saetze.json
import fs from 'fs'; import { lies, alleSaetze, gesprochen, kennung } from '../js/skript.js'; import { extraSaetze } from '../js/texte.js';
const wo = new URL('../folgen/', import.meta.url), da = {}; const alle = fs.readdirSync(wo).filter(f => f.endsWith('.txt')).flatMap(f => alleSaetze(lies(fs.readFileSync(new URL(f, wo), 'utf8'))));
for (const s of [...alle, ...extraSaetze()]) da[kennung(s.wer, s.text)] = { id: kennung(s.wer, s.text), wer: s.wer, laune: s.laune, text: gesprochen(s.text) };
console.log(JSON.stringify(Object.values(da), null, 1));
