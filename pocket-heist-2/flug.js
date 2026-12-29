// During the beta the flights of the missions are sent to the author's own server, without a name and without anything that is kept on the
// device: `run` exists only until the page is closed. datenschutz.html#spielverlaeufe says what is sent: change both together.
import {missions,harder} from './engine.js'
import proben from './proben.js'
const WHERE='https://nurnochdreikerne.de/flug' // address of werkzeug/server/flug.py; empty: nothing is sent, and no screen mentions it
export const where=()=>globalThis.FLUG??(/^https:$/.test(globalThis.location?.protocol)&&!/[?&]test\b/.test(location.search)?WHERE:'')
// '6' the sixth mission, 'h6' its harder version, 'p4' the fourth trial level; levels somebody built have no name and are never sent.
export function named(level){
  for(const [sign,list] of [['',missions],['h',harder],['p',proben.map(p=>p.level)]])
    for(const [i,l] of Object.entries(list))if(l===level)return sign+(+i+1)
}
export const called=m=>m[0]==='p'?proben[m.slice(1)-1]?.level:m[0]==='h'?harder[m.slice(1)-1]:missions[m-1]
export function mark(level){ // a map that was changed since is recognised
  let h=2166136261
  for(const c of JSON.stringify(level))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0
  return h.toString(36)
}
const run=Array.from(globalThis.crypto.getRandomValues(new Uint8Array(12)),n=>(n%36).toString(36)).join('')
let count=0
// Only roughly, to see whether a small picture makes a mission hard: a finger and a short side under 600 is a phone. No model, no browser, no size.
export function screening(){
  const finger=matchMedia('(pointer:coarse)').matches,small=Math.min(screen.width,screen.height)<600
  return (!finger?'rechner':small?'handy':'tablet')+(innerHeight>innerWidth?'-hoch':'-quer')
}
// Sent at the end, and also when the page is hidden, because a phone may never come back: a later message about the same flight replaces it.
export function send(g,level,version,steering){
  const to=where(),m=to&&named(level)
  if(!m||g.sent===g.tick+(g.result||'')||!g.result&&g.tick<300)return
  g.sent=g.tick+(g.result||'');g.flight??=++count
  const body=JSON.stringify({run,flight:g.flight,version,mission:m,map:mark(level),end:g.result||'quit',ticks:g.tick,rules:g.rules,steering,screen:screening(),moves:g.log})
  // Not mode no-cors: together with no-referrer a browser then hides the origin, and the server takes nothing without one.
  if(body.length<6e4)fetch(to,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true,body}).catch(()=>{})
}
