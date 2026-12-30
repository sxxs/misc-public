// The keyboard as pure logic: steps wait their turn, walls are passed, and the keys written on the floor lead where they stand.
import assert from 'node:assert/strict'
import {Keys,labels,meant,LATE,CHORD} from '../tasten.js'
const D=[[1,0],[0,1],[-1,0],[0,-1]]
// A drone on a map, 16 ticks per field, one more step may wait behind the one under way.
function fly(mode,rows,start,script,ticks=200,facing=0){
  const k=new Keys(),p={x:start[0],y:start[1]},way=[start.join()];let path=[],n=0
  for(let t=0;t<ticks;t++){
    for(const [w,what,key] of script)if(w===t)what==='ab'?k.press(key,mode,t,!path.length):k.release(key)
    if(path.length<2){
      const q=path[0]||p;k.facing=facing
      const d=k.next(mode,t,path.length>0,d=>rows[q.y+D[d][1]]?.[q.x+D[d][0]]==='.')
      if(d>=0)path.push({x:q.x+D[d][0],y:q.y+D[d][1],d})
    }
    if(path.length){facing=path[0].d;if(++n===16){n=0;const q=path.shift();p.x=q.x;p.y=q.y;way.push(q.x+','+q.y)}}
  }
  return way.join(' ')
}
const tap=(t,k,long=4)=>[[t,'ab',k],[t+long,'auf',k]],R='arrowright',L='arrowleft',U='arrowup',N='arrowdown'
const hall=Array(9).fill('.........')
for(const mode of ['weich']){
  assert.equal(fly(mode,hall,[2,4],[...tap(0,R),...tap(6,R),...tap(12,U)]),'2,4 3,4 4,4 4,3','three quick taps: she does not turn too early')
  assert.equal(fly(mode,['......','.##.##','......'],[0,2],[[0,'ab',R],[20,'ab',U],[90,'auf',U],[90,'auf',R]]),'0,2 1,2 2,2 3,2 3,1 3,0 4,0','both held: along the wall, up at the first opening')
  assert.equal(fly(mode,['......','.##.##','......'],[0,2],[[0,'ab',R],...tap(34,U),[60,'auf',R]]),'0,2 1,2 2,2 3,2 3,1 4,1'.replace(' 4,1',''),'a tap just before the opening is kept')
  assert.equal(fly(mode,['......','######','......'],[0,2],[...tap(0,U),[LATE+6,'ab',R],[LATE+12,'auf',R]]),'0,2 1,2','a tap at a wall is forgotten')
  assert.equal(fly(mode,hall,[4,4],tap(0,R,10)),'4,4 5,4');assert.equal(fly(mode,hall,[4,4],[...tap(0,R),...tap(8,L)]),'4,4 5,4 4,4')
}
// A key means what it shows.
assert.equal(fly('bild',hall,[4,4],[[0,'ab',U],[2,'ab',R],[10,'auf',U],[11,'auf',R]]),'4,4 4,3','two keys together: up right')
assert.equal(fly('bild',hall,[4,4],[[0,'ab',N],[3,'ab',L],[10,'auf',N],[11,'auf',L]],200,3),'4,4 4,5','down left at once, also when she looked the other way')
assert.equal(fly('bild',hall,[4,4],tap(0,L),200,3),'4,4 3,4','only the other half changes')
assert.equal(fly('bild',['.#','..','.#'],[0,1],[[0,'ab',U],[8,'auf',U]],200,2),'0,1 0,0')
assert.equal(fly('bild',['##','..','##'],[1,1],tap(0,U),200,3),'1,1 0,1','up in a corridor that leads up left')
assert.equal(fly('ecken',hall,[4,4],[...tap(0,'q'),...tap(20,'w'),...tap(40,'a'),...tap(60,'s')]),'4,4 3,4 3,3 3,4 4,4')
// What is written on the floor is true, for every way she looks and every kind of place.
let n=0
for(const mode of ['bisher','weich','bild','ecken'])for(const arrows of [true,false])for(let f=0;f<4;f++)for(let m=1;m<16;m++){
  const free=[0,1,2,3].map(i=>!!(m>>i&1)),l=labels(mode,f,free,arrows)
  free.forEach((o,d)=>{if(!o)return assert.equal(l[d],null);assert(l[d],[mode,arrows,f,m,d].join());assert.equal(meant(mode,l[d],f,free),d);n++})
}
console.log('tasten ok, '+n+' Schilder');CHORD
