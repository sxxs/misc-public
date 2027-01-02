// Reads what `flug.py export` printed, flies every flight again with the rules of the game and says where a mission is hard.
//   node werkzeug/server/auswerten.mjs fluege.jsonl        all missions
//   node werkzeug/server/auswerten.mjs fluege.jsonl 6      one mission, every flight with a link to watch it (h6 harder version, p4 trial level)
// A flight on a map that was changed since is counted, but not flown again. Check out the old version to see it.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {create,action,step} from '../../engine.js'
import {encode,decode} from '../../share.js'
import {called,mark} from '../../flug.js'
globalThis.LZString=createRequire(import.meta.url)('../../lib/lz-string.min.js')
const [file,only]=process.argv.slice(2),place='https://sxxs.github.io/misc-public/pocket-heist-2/#'
const flights=readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)).filter(f=>f.run) // the export ends with a line that is no flight
const middle=l=>l.length?[...l].sort((a,b)=>a-b)[l.length>>1]:undefined
const clock=t=>t===undefined?'-':Math.floor(t/3600)+':'+String(Math.floor(t/60)%60).padStart(2,'0')
const ends={win:'geschafft',caught:'entdeckt',trap:'Kurzschluss',quit:'abgebrochen'}
function fly(f){ // null: the map or the rules are not the same any more, or it is no real flight
  const level=called(f.mission)
  if(!level||mark(level)!==f.map||f.ticks>216000)return null // over an hour: invented ones of any length would take for ever
  try{decode(f.code=encode({level,moves:f.moves,ticks:f.ticks,rules:f.rules}))}catch{return null}
  const g=create(level,f.rules);let i=0
  for(;;){
    while(f.moves[i]?.[0]===g.tick){const [,x,y]=f.moves[i++];action(g,x,y)}
    if(g.tick>=f.ticks||g.result||g.pinPrompt)break // at a lock without a PIN the time stands still
    step(g)
  }
  return g.tick===f.ticks&&(g.result||'quit')===f.end?g:null
}
const groups=Map.groupBy(flights,f=>f.mission),rank=m=>'hp'.indexOf(m[0])*100+ +m.replace(/\D/,'')
console.log(flights.length+' Flüge in '+new Set(flights.map(f=>f.run)).size+' Sitzungen (eine Sitzung = einmal Seite offen, dieselbe Person kann mehrere haben)')
for(const [m,list] of [...groups].sort((a,b)=>rank(a[0])-rank(b[0]))){
  if(only&&m!==only)continue
  const runs=[...Map.groupBy(list,f=>f.run).values()].map(l=>l.sort((a,b)=>a.flight-b.flight)),won=runs.filter(l=>l.some(f=>f.end==='win'))
  const n=e=>list.filter(f=>f.end===e).length,spots={},stops={};let odd=0
  for(const f of list){
    const g=fly(f);f.g=g
    if(!g){odd++;continue}
    f.at=Math.round(g.player.x)+','+Math.round(g.player.y)
    const to=f.end==='quit'?stops:f.end==='win'?null:spots
    if(to)to[f.at]=(to[f.at]||0)+1
  }
  const by=Object.entries(Object.groupBy(list,f=>(f.screen||'').split('-')[0])).filter(([k])=>k).map(([k,l])=>k[0].toUpperCase()+k.slice(1)+' '+l.filter(f=>f.end==='win').length+' von '+l.length)
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>'Feld '+k+' ('+v+'x)').join(', ')||'-'
  console.log('\n'+m.padEnd(4)+(called(m)?.name||'?')+'\n     '+list.length+' Flüge: '+Object.keys(ends).map(e=>n(e)+' '+ends[e]).join(', ')+
    '\n     geschafft in '+won.length+' von '+runs.length+' Sitzungen, Versuche bis dahin (Median) '+(middle(won.map(l=>l.findIndex(f=>f.end==='win')+1))??'-')+
    ', Flugzeit bei Erfolg (Median) '+clock(middle(list.filter(f=>f.end==='win').map(f=>f.ticks)))+
    (by.length?'\n     geschaffte Flüge je Gerät: '+by.join(', '):'')+'\n     erwischt bei: '+top(spots)+'\n     abgebrochen bei: '+top(stops)+(odd?'\n     '+odd+' Flüge nicht nachgeflogen (andere Karte oder nicht echt)':''))
  if(only)for(const f of list)console.log('\n     '+f.day+' '+f.run+' Nr. '+f.flight+' '+ends[f.end]+' nach '+clock(f.ticks)+(f.at?' bei '+f.at:'')+' · '+f.version+' · '+f.steering+(f.screen?' · '+f.screen:'')+(f.g?'\n     '+place+f.code:''))
}
