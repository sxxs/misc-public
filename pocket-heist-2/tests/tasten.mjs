// The keyboard as pure logic: steps wait their turn and walls are passed.
import assert from 'node:assert/strict'
import {Keys,LATE} from '../tasten.js'
const D=[[1,0],[0,1],[-1,0],[0,-1]]
// A drone on a map, 16 ticks per field, one more step may wait behind the one under way.
function fly(rows,start,script,ticks=200){
  const k=new Keys(),p={x:start[0],y:start[1]},way=[start.join()];let path=[],n=0
  for(let t=0;t<ticks;t++){
    for(const [w,what,key] of script)if(w===t)what==='ab'?k.press(key,t):k.release(key)
    if(path.length<2){
      const q=path[0]||p,d=k.next(t,path.length>0,d=>rows[q.y+D[d][1]]?.[q.x+D[d][0]]==='.')
      if(d>=0)path.push({x:q.x+D[d][0],y:q.y+D[d][1]})
    }
    if(path.length&&++n===16){n=0;const q=path.shift();p.x=q.x;p.y=q.y;way.push(q.x+','+q.y)}
  }
  assert(!k.busy);return way.join(' ')
}
const tap=(t,k,long=4)=>[[t,'ab',k],[t+long,'auf',k]],R='arrowright',L='arrowleft',U='arrowup'
const hall=Array(9).fill('.........'),gaps=['......','.##.##','......']
assert.equal(fly(hall,[2,4],[...tap(0,R),...tap(6,R),...tap(12,U)]),'2,4 3,4 4,4 4,3','three quick taps: she does not turn too early')
assert.equal(fly(gaps,[0,2],[[0,'ab',R],[20,'ab',U],[90,'auf',U],[90,'auf',R]]),'0,2 1,2 2,2 3,2 3,1 3,0 4,0','both held: along the wall, up at the first opening')
assert.equal(fly(gaps,[0,2],[[0,'ab',R],...tap(34,U),[60,'auf',R]]),'0,2 1,2 2,2 3,2 3,1','a tap just before the opening is kept')
assert.equal(fly(['......','######','......'],[0,2],[...tap(0,U),[LATE+6,'ab',R],[LATE+12,'auf',R]]),'0,2 1,2','a tap at a wall is forgotten')
assert.equal(fly(hall,[4,4],tap(0,R,10)),'4,4 5,4','a short tap is one field');assert.equal(fly(hall,[4,4],[...tap(0,'d'),...tap(8,L)]),'4,4 5,4 4,4')
console.log('tasten ok')
