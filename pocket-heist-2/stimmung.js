// What the music of a mission has to know: which piece belongs to it, and how far the player has come. No drawing, no sound.
import {action,at,cells,goal,harder,loose,number,route,step,warmed} from './engine.js'
const PIECES={1:'flug',2:'flug',3:'maschinenraum',4:'maschinenraum',5:'maschinenraum',6:'glasfaser',7:'glasfaser',8:'zehen',9:'zehen',
  10:'gespraech',11:'gespraech',12:'gespraech',13:'schieflage',14:'schieflage',15:'klavier',16:'klavier',17:'m18',18:'m19',19:'m20'} // index of the mission
export const piece=level=>PIECES[number(level)]
const lever=(g,p)=>at(g.level,p.x,p.y)==='h'
// The last thing to do. With an empty guard it begins when both can fly home.
export function late(g){
  const kind=goal(g.level)
  if(kind==='bolt'){const v=cells(g.level).find(o=>o.t==='V');return !!g.keys&&!!route(g,v.x,v.y)}
  if(kind==='levers')return lever(g,g.player)||!!g.other&&lever(g,g.other.drone)
  return g.total>0&&g.taken.size>=g.total&&(!g.empty||!!g.other)
}
const FAR=560
// Nobody can lose any more: the game is played on in a copy, straight to the goal. How many ticks that takes, or nothing if
// somebody would be seen on the way. It is exact, because the simulation knows no chance.
export function safe(g){
  if(g.alarm||g.pinPrompt||g.result)return null
  const h=structuredClone({...g,events:[],log:[]}),kind=goal(g.level),e=cells(g.level).find(o=>o.t===(kind==='bolt'?'V':'E'))
  const fly=()=>{while(!h.result&&!h.alarm&&!h.pinPrompt&&h.path.length&&h.tick-g.tick<FAR)step(h)}
  if(kind==='levers'){if(!lever(h,h.player)||!lever(h,h.other.drone))return null;while(!h.result&&!h.alarm&&h.tick-g.tick<FAR)step(h)}
  else if(kind==='bolt'){if(!action(h,'use',e.y*32+e.x))return null;fly()}
  else{
    if(!action(h,e.x,e.y))return null
    fly()
    if(!h.result&&h.other&&!h.alarm){action(h,'swap');if(!action(h,e.x,e.y))return null;fly();step(h)}
  }
  return h.result==='win'&&!h.alarm?h.tick-g.tick:null
}
// 18: the big core is in a place, or it is away from it. 19: how many switches. 20: the yellow gate, the big core comes
// down, it is on the side of the guard that freezes, that one was drawn round its wall, then the row of doors before the stove.
const LONG=4114 // ticks, 96 beats: whoever does not fly on gets the quieter loop until the last gate is open
const courses={
  17:g=>g.result==='win'?'licht':loose(g)?'gezogen':'steckt',
  18:g=>g.result==='win'?'ende':['keiner','einer'][g.switches.size]||'zwei',
  19:(g,m)=>{
    const p=loose(g),{y}=p||{y:0},guard=g.guards.find(b=>b.cold)
    if(g.result==='win')return 'sieg'
    if(p&&y>11.5)return 'tuer'
    if(y<5.5)return g.plugged.has(6*32+2)?'halb':'weit'
    if(guard.cold.y>10.5)m.follows??=g.tick
    if(g.switches.size&&!m.open){m.open=true;if(m.follows!=null&&g.tick-m.follows>LONG)m.follows=g.tick}
    if(m.follows!=null)return g.tick-m.follows>LONG?'niemand':'folgt'
    if(p.x<4.5)m.over=true
    return m.over?'lockt':'unten'
  }
}
const memo=new WeakMap()
// weg: on the way. kerne: all cores. ziel: only the way home is left, and it is safe. Then the ending: quiet, or the fanfare for a harder version.
export function mood(g){
  const m=memo.get(g)||{state:'weg',next:0,since:0};memo.set(g,m)
  const own=courses[number(g.level)]
  if(own)return own(g,m)
  if(g.result==='win')return m.state=harder[number(g.level)]!==g.level&&piece(g.level)!=='flug'?'schluss':g.great?'jubel':'fanfare'
  if(g.result)return m.state='weg'
  if(m.state==='weg'&&late(g)){m.state='kerne';m.since=g.tick}
  else if(m.state==='ziel'&&g.alarm)m.state='kerne'
  else if(m.state==='kerne'&&g.tick>=m.next&&(goal(g.level)==='levers'||g.tick-m.since>240)){
    m.next=g.tick+20
    const n=safe(g);if(n>=250&&n<FAR)m.state='ziel' // shorter than four seconds the change would only just have arrived
  }
  return m.state
}
