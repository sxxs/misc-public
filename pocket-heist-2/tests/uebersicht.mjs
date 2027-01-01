// Does the overview of the levels still tell the truth? Every map needs its words in werkzeug/uebersicht/texte.mjs, and they have to be
// written for the map as it is now. Without a browser, one second. What to do when it fails: werkzeug/uebersicht/LIESMICH.md.
import assert from 'node:assert/strict'
import texte,{beiwerk} from '../werkzeug/uebersicht/texte.mjs'
import {levels,mark,facts,decoration,version} from '../werkzeug/uebersicht/lesen.mjs'
const all=levels(),wrong=[]
for(const {id,level} of all){
  const t=texte[id],what=id+' „'+level.name+'“'
  if(!t){wrong.push(what+': neu oder umbenannt, in texte.mjs fehlen Idee und Lösungsweg.');continue}
  if(t.karte!==mark(level))wrong.push(what+': die Karte ist eine andere als die, für die der Text geschrieben wurde. Text lesen, anpassen, dann: node werkzeug/uebersicht/stempel.mjs '+id)
  if(!t.idee||!t.weg?.length)wrong.push(what+': Idee oder Lösungsweg fehlt.')
  for(const [words,x,y] of t.weg||[])if(!words||(level.rows[y]?.[x]??' ')===' ')wrong.push(what+': der Schritt „'+words+'“ zeigt auf '+[x,y]+', dort ist kein Boden.')
  assert(facts(level).was.length)
}
for(const id in texte)if(!all.some(l=>l.id===id))wrong.push(id+': steht in texte.mjs, die Karte gibt es nicht mehr (oder sie ist jetzt dieselbe wie eine Mission).')
if(beiwerk!==decoration())wrong.push('Das Beiwerk in view.js (wayside, props) hat sich geändert: in texte.mjs `sehen` der betroffenen Level prüfen, dann: node werkzeug/uebersicht/stempel.mjs beiwerk')
assert(version(),'Version in app.js nicht gefunden')
if(wrong.length){console.error('Die Levelübersicht stimmt nicht mehr:\n- '+wrong.join('\n- '));process.exit(1)}
console.log('Levelübersicht: '+all.length+' Karten, alle Texte passen')
