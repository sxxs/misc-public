// Reads the levels out of the game and says what can be worked out from a map. Used by bauen.mjs, stempel.mjs and tests/uebersicht.mjs.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {missions,harder,create,goal} from '../../engine.js'
import proben from '../../proben.js'
import zugabe,{OUT} from '../../zugabe.js'
import {mark,called} from '../../flug.js'
export {called,mark,create}
const src=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8')
// The place where the decoration of the maps is listed in view.js, without the comments before it.
export function decoration(){
  const s=src('view.js'),a=s.indexOf('const washing=')<0?s.indexOf('const across='):s.indexOf('const washing='),b=s.indexOf('const wants=')
  if(a<0||b<a)throw Error('Die Tabelle des Beiwerks (wayside, props) steht in view.js nicht mehr, wo lesen.mjs sie sucht.')
  return createHash('sha256').update(s.slice(a,b)).digest('hex').slice(0,8)
}
export const version=()=>src('app.js').match(/\bV='([\d.]+)'/)?.[1]
const plain=({name,kind,shaft,...l})=>JSON.stringify(Object.entries(l).sort(([a],[b])=>a<b?-1:1))
// Every map once. A trial level that became a mission is named there as `auch`.
export function levels(){
  const all=missions.flatMap((m,i)=>[{id:String(i+1),level:m,art:'mission'},...harder[i]?[{id:'h'+(i+1),level:harder[i],art:'schwer'}]:[]])
  proben.forEach((p,i)=>{
    const id='p'+(i+1),twin=all.find(a=>plain(a.level)===plain(p.level)),z=zugabe.findIndex(z=>z.level===p.level)
    if(twin)return (twin.auch??=[]).push(id)
    all.push({id,level:p.level,art:z<0?'probe':'zugabe',...z<0?{}:{name:zugabe[z].name,zug:z,offen:z<OUT}})
  })
  return all
}
const GOALS={'':l=>create(l).other||/W/.test(l.rows.join(''))?'alle Kerne, beide Drohnen zum Ausgang':'alle Kerne, dann zum Ausgang',bolt:()=>'Schlüssel in den Riegel',levers:()=>'beide Hebel zugleich halten',hatch:()=>'großer Kern in die Luke',home:()=>'großer Kern an seinen Platz',gate:()=>'das blaue Tor öffnen'}
// Groups of fields of one kind that touch: gates are counted that way.
function groups(l,t){
  const left=new Set(l.rows.flatMap((r,y)=>[...r].flatMap((c,x)=>c===t?[x+','+y]:[])));let n=0
  while(left.size){n++;const todo=[left.values().next().value];left.delete(todo[0]);while(todo.length){const [x,y]=todo.pop().split(',').map(Number);for(const k of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].map(String))if(left.delete(k))todo.push(k)}}
  return n
}
// What is in a level: [name, how many]. The names are also the filters on the page.
export function facts(l){
  const g=create(l),all=l.rows.join(''),n=t=>all.split(t).length-1,some=re=>(all.match(re)||[]).length
  const backs=(l.backs||[]).map(b=>b[2]).join(''),out=[]
  const put=(name,k)=>{if(k)out.push([name,k===true?0:k])}
  put('Zweite Drohne',n('Z')>0);put('Leere Wache',n('W')>0)
  put('Kerne',g.total);put('Kerne im Rücken',(l.backs||[]).length);put('Schlüssel',n('k')+backs.split('k').length-1);put('Großer Kern',!!g.core)
  put('Wachen',g.guards.length);put('Patrouillen',g.guards.filter(b=>b.length).length);put('Wachen sehen nach',(l.kin||[]).length);put('Frierende Wachen',(l.cold||[]).length);put('Blickkontakt',!!l.gaze)
  put('Fassungen',n('F'));put('Gelbe Tore',groups(l,'G'));put('Schalter',n('A'));put('Blaue Tore',groups(l,'D'));put('Zahlentor',n('P')>0)
  put('Köder',n('L'));put('Stromfelder',n('T'));put('Dunkle Ecken',n('H'));put('Ladeplätze',n('J'));put('Lüfter',some(/[<>vu]/g));put('Glas',n('Y')>0);put('Frost',!!l.frost)
  put('Rohr',!!l.tube);put('Riegel',n('V')>0);put('Hebel',n('h'));put('Klappen',some(/[QR]/g));put('Vorraum',!!l.porch)
  return {was:out,ziel:GOALS[goal(l)](l),tarnung:l.cloak!==false,mass:[Math.max(...l.rows.map(r=>r.length)),l.rows.length]}
}
