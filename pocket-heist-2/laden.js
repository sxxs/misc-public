// Everything large comes through here: one queue for pictures, voices, music and films, so that on a bad line what is needed now does
// not share the line with what may be needed later. Nothing here knows the game, who asks says how urgent it is:
//   0 somebody is waiting for it   1 this mission: its pictures, her voice   2 what sounds on this screen   3 the film that comes next
//   4 the music and the main sounds of this mission   5 the next mission   6 the other sounds   9 everything else
// A film is fetched in pieces and kept as a whole: Safari on phones ignores `preload` and loads a film only when it plays.
// How good the line is is measured, not asked: Safari does not tell. ?netz shows the numbers on a real device.
const FEW=5,MANY=12 // at once: HTTP/1.1 allows six connections, one stays free for a film that plays
const TRIES=[700,2000,5000],SILENT=15000 // pauses before the next try; nothing arrived for so long: begin again
const PIECE=262144
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const jobs=new Map(),running=new Set(),kept=new Map()
let narrow=null // how many things may be fetched while a film plays that is still on its way
// ---- how good the line is
let bytes=0,span=0,last=0,wide=false
export const saving=()=>!!globalThis.navigator?.connection?.saveData
function measure(from,to,n){ // only what is large says something about the line, and what ran side by side counts once
  const t=to-Math.max(from,last)
  if(to<=last){bytes+=n;return}
  last=to;bytes=bytes*.75+n;span=span*.75+Math.max(4,t)
}
if(globalThis.PerformanceObserver&&globalThis.document)try{
  performance.setResourceTimingBufferSize?.(1500)
  wide=/^h[23]/.test(performance.getEntriesByType('navigation')[0]?.nextHopProtocol||'')
  new PerformanceObserver(l=>{for(const e of l.getEntries()){
    const n=e.transferSize??0
    if(n>4e4)measure(e.responseStart||e.startTime,e.responseEnd,n)
  }}).observe({type:'resource',buffered:true})
}catch{}
// Exact is what comes in here itself: all bytes of everything that arrives at the same time, over the time in which something arrives.
let got=0,took=0,before=null,open=0
function arrived(n){
  const now=performance.now()
  if(before!==null){got+=n;took+=now-before}
  before=now
  if(took>3000){got/=2;took/=2}
}
export const speed=()=>got>1e5?got/Math.max(4,took)*8e3:bytes>1e5?bytes/span*8e3:null // bits per second, null: not known yet
// Not known counts as bad: then the small film comes, which is never wrong.
export const weak=()=>saving()||!(speed()>=5e6)
// ---- the queue
const room=()=>narrow!==null?narrow:wide?MANY:FEW
function next(){
  let large=0;for(const j of running)large+=j.large
  const wait=[...jobs.values()].filter(j=>!j.on).sort((a,b)=>a.rank-b.rank||a.n-b.n)
  for(const j of wait){
    if(j.rank>0&&running.size>=room())return
    // On a bad line large things come one after the other, and the next one only when nothing more urgent is on its way.
    if(j.rank>0&&j.large&&large>=(weak()?1:3))continue
    if(j.rank>3&&weak()&&[...running].some(r=>r.rank<j.rank))return
    if(j.rank>2&&!begun)return
    j.on=true;running.add(j);large+=j.large;work(j)
  }
}
async function work(j){
  for(let k=0;;k++){
    try{const v=await j.run();finish();j.yes(v);return}
    catch(err){
      if(err.name==='Yield'){j.on=false;running.delete(j);setTimeout(next);return}
      if(k>=TRIES.length||err.final||err.name==='AbortError'){finish();j.no(err);return}
      await pause(globalThis.navigator?.onLine===false?TRIES[TRIES.length-1]:TRIES[k])
    }
  }
  function finish(){running.delete(j);jobs.delete(j.key);setTimeout(next)} // first hear what its owner wants next: the next piece of a film
}
let count=0,due=false,begun=false
export const begin=()=>{begun=true;next()} // the first screen is there: from now on also what is only needed later
// The same thing asked for twice is fetched once, the more urgent wish counts.
function queue(key,rank,large,run){
  let j=jobs.get(key)
  if(j){if(rank<j.rank){j.rank=rank;next()}return j.done}
  j={key,rank,large,run,on:false,n:count++}
  j.done=new Promise((yes,no)=>{j.yes=yes;j.no=no});j.done.catch(()=>{})
  jobs.set(key,j)
  if(!due){due=true;queueMicrotask(()=>{due=false;next()})} // first hear everybody, then decide
  return j.done
}
// A request that says something now and then, or is begun again. part: what is there already is kept, and the next try goes on behind it.
async function ask(url,range,outer,part){
  if(part?.n)range='bytes='+part.n+'-'
  const abort=new AbortController(),leave=()=>abort.abort();let timer;outer?.addEventListener('abort',leave)
  if(outer?.aborted)leave()
  const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>abort.abort(Object.assign(Error('silent '+url),{name:'Silent'})),SILENT)}
  alive();let mine=false
  try{
    const r=await fetch(url,{signal:abort.signal,...range?{headers:{Range:range}}:{}})
    if(!r.ok)throw Object.assign(Error(r.status+' '+url),{final:r.status===404})
    if(part&&(r.status!==206||r.headers.get('Content-Encoding'))){part.parts=[];part.n=0}
    mine=true;open++
    const parts=part?part.parts:[],reader=r.body?.getReader();let n=part?part.n:0
    if(reader)for(;;){const {done,value}=await reader.read();if(done)break;alive();arrived(value.length);parts.push(value);n+=value.length;if(part&&!r.headers.get('Content-Encoding'))part.n=n}
    else{const b=new Uint8Array(await r.arrayBuffer());parts.push(b);n=b.length}
    const all=new Uint8Array(n);let at=0;for(const p of parts){all.set(p,at);at+=p.length}
    return {status:r.status,all,total:+/\/(\d+)$/.exec(r.headers.get('Content-Range')||'')?.[1]||n}
  }finally{if(mine&&!--open)before=null;clearTimeout(timer);outer?.removeEventListener('abort',leave)}
}
export const file=(url,rank=6,large=false)=>{
  const k=kept.get(url)
  if(k){kept.delete(url);if(jobs.has(url))queue(url,rank);return k}
  const part={n:0,parts:[]};let stop
  const p=queue(url,rank,large,async()=>{
    stop=new AbortController();let gone=false;stop.signal.addEventListener('abort',()=>gone=true)
    try{return (await ask(url,null,stop.signal,part)).all.buffer}catch(err){throw gone?Object.assign(Error('yields'),{name:'Yield'}):err}
  })
  const j=jobs.get(url);if(j)j.yield??=()=>stop?.abort()
  return p
}
// For later: it stays here until somebody asks for it with `file`.
export function ahead(url,rank=5,large=false){if(!kept.has(url)){const p=file(url,rank,large);kept.set(url,p);p.catch(()=>{if(kept.get(url)===p)kept.delete(url)})}}
// run: gives a promise, rejected when it has to be tried again. For pictures.
export const wish=(key,rank,run)=>queue(key,rank,false,run)
export const sooner=(key,rank)=>{const j=jobs.get(key);if(j&&rank<j.rank){j.rank=rank;next()}}
// A film is being fetched while it plays. 0: it needs the whole line, what is on its way waits and goes on later where it was. 1: one
// thing at a time beside it. null: nothing plays, or it is there.
export function calm(n){
  if(narrow===n)return
  narrow=n
  if(n===0)for(const j of running)if(j.rank>0)j.yield?.()
  next()
}
globalThis.addEventListener?.('online',next)
// ---- a film, piece by piece. blob: once it is there as a whole.
export class Reel{
  have=0;total=0;blob=null;failed=false;over=false;parts=[];abort=new AbortController()
  constructor(url,rank=3){this.url=url;this.rank=rank;this.go()}
  async go(){
    try{
      while(!this.over&&(!this.total||this.have<this.total)){
        const size=Math.max(PIECE,Math.min(16*PIECE,Math.round((speed()||0)/8/PIECE)*PIECE)) // about a second
        const from=this.have,{status,all,total}=await queue(this.url+'#'+from,this.rank,true,()=>ask(this.url,'bytes='+from+'-'+(from+size-1),this.abort.signal))
        if(this.over)return
        if(status===200){this.parts=[all];this.have=this.total=all.length} // a server without ranges sent everything
        else{this.parts.push(all);this.have+=all.length;this.total=total;if(!all.length)throw Error('empty')}
      }
      if(this.over)return
      this.blob=new Blob(this.parts,{type:'video/mp4'});this.parts=[]
    }catch{this.failed=!this.over}
  }
  hurry(){this.rank=0;sooner(this.url+'#'+this.have,0)}
  get left(){return this.blob?0:!this.total||!speed()?1/0:(this.total-this.have)*8/speed()} // seconds still to come
  get part(){return this.total?this.have/this.total:0}
  stop(){this.over=true;this.abort.abort();this.parts=[];this.blob=null}
}
// For the tests and ?netz
export const status=()=>({speed:speed(),weak:weak(),wide,narrow,running:[...running].map(j=>j.rank+' '+j.key),waiting:jobs.size-running.size,kept:kept.size})
if(/[?&]netz\b/.test(globalThis.location?.search||'')){
  const o=document.body.appendChild(Object.assign(document.createElement('output'),{id:'netz'}))
  setInterval(()=>{const s=status();o.textContent=(s.speed?(s.speed/1e6).toFixed(1)+' Mbit/s':'misst …')+(s.weak?' · schwach':'')+(wide?' · h2':'')+' · '+running.size+' laufen, '+s.waiting+' warten\n'+s.running.slice(0,4).map(r=>r.split('/').at(-1)).join('\n')},250)
}
