// Vera's telephone: which piece a key plays, and which pieces were heard on this device.
import {number} from './engine.js'
import {read,store} from './share.js'
// Key 0, a small story of its own in seven calls: in the first she hangs up at once, in the sixth she stays on the line.
// from: how many missions have to be won, film: what has to be seen before. Always in this order, so nobody misses one;
// nothing of it is needed to understand the plot, and none gives away what is still to come.
export const TALKS=[['t6',0],['t6b',3],['t6c',6],['t6d',9],['t6e',11],['t6f',15],['t6g',20,'film5']]
const heard=()=>read('telefon',[])
export const knows=id=>heard().includes(id)
export const note=id=>!knows(id)&&store('telefon',[...heard(),id])
const won=()=>{let n=0;for(let i=0;i<24;i++)if(read('won'+i,false))n=i+1;return n}
const ready=([,from,film])=>won()>=from&&(!film||read(film,false))
const waiting=()=>{const next=TALKS.find(([id])=>!knows(id));return next&&ready(next)?next[0]:null}
const talk=()=>waiting()||TALKS.findLast(([id])=>knows(id))[0] // nothing new: the last one again
// The topics 1 to 5: what is new in a level takes the place of the general piece with the same number.
function topic(key,level){
  const has=t=>level.rows.some(r=>r.includes(t))
  const second={12:'z',13:'l',14:'g',15:'p',16:'b'}[number(level)]
  return 't'+key+(key==='1'&&has('W')?'w':key==='2'&&second?second:key==='3'&&has('G')&&!has('P')?'g':key==='4'&&(level.cloak===false||has('C'))?'k':key==='5'&&level.backs?'r':key==='5'&&has('M')||key==='5'&&has('Q')?level.frost?'m':'n':'')
}
// c: nobody answers, k: she keeps the list of keys short for whoever has heard it.
export const piece=(key,level)=>key==='#'?'t0':key==='k'?knows('t0')?'t0k':'t0':key==='0'?talk():key==='c'?'c3':'12345'.includes(key)?topic(key,level):'t9'
// The keys with something new. A topic only counts as new for whoever knows an earlier version of it, otherwise everything would shine at the beginning.
export const fresh=level=>[...(waiting()?['0']:[]),...[...'12345'].filter(k=>{const id=topic(k,level);return !knows(id)&&heard().some(h=>h[0]==='t'&&h[1]===k)})]
