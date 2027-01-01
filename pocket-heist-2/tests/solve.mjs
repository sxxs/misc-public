// Is there a way through a mission that never touches a cone of light, without the cloak,
// with `spare` ticks before and after each moment? Searches fields and time together, returns the moves [tick,x,y] or null.
// `g` may be a game that has already begun: the search starts from there and leaves it at the end of the way.
import {resting,create,action,step,positionGuards,behind,ray,spread,solid,at,trap,dirs} from '../engine.js'
export function solve(level,targets,spare=24,g=create(level)){
  const grid=4,cache=new Map()
  const lit=(x,y,t)=>{
    g.tick=t;positionGuards(g)
    const dark=at(level,Math.round(x),Math.round(y))==='H'
    return g.guards.some(b=>{
      if(b.asleep||resting(b))return false
      const dx=x-b.cx,dy=y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
      return d<.6||(!dark||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>Math.cos(spread)&&ray(g,b,a,d)>=d
    })
  }
  const danger=(x,y,t)=>{
    const key=(t*1024+Math.round(y*16))*1024+Math.round(x*16)
    if(!cache.has(key)){
      const p={x:Math.round(x),y:Math.round(y)}
      const wire=()=>at(level,p.x,p.y)==='T'&&[-4,0,4].some(o=>{g.tick=t+o;return trap(g,p)<88}) // between the steps of the search too
      cache.set(key,wire()||[-spare,0,spare].some(o=>t+o>=0&&lit(x,y,t+o)))
    }
    return cache.get(key)
  }
  // All fields that can be held or reached unseen from (x, y), until `there` likes one. Returns [field, tick]:
  // the field knows where it was reached from; without a hit it is null when nothing is left, else undefined.
  const flood=(x,y,t,end,there)=>{
    let now=new Map([[y*32+x,[x,y]]])
    const later=new Map()
    for(;t<end;t+=grid){
      for(const p of later.get(t)||[])now.set(p[1]*32+p[0],p)
      later.delete(t)
      const next=new Map()
      for(const [k,p] of now){
        if(danger(p[0],p[1],t))continue
        if(there(p,t))return [p,t]
        next.set(k,p)
        for(const [dx,dy] of dirs){
          const a=p[0]+dx,b=p[1]+dy
          if(solid(g,a,b)&&at(level,a,b)!=='P')continue
          let safe=true
          for(let s=4;s<=16&&safe;s+=4)safe=!danger(p[0]+dx*s/16,p[1]+dy*s/16,t+s)
          if(safe)later.set(t+16,[...later.get(t+16)||[],[a,b,p,t]])
        }
      }
      now=next
      if(!now.size&&!later.size)return [null,t]
    }
    return [undefined,t]
  }
  let t=g.tick,{x,y}=g.player
  const moves=[]
  // A third entry: put the key core into the socket there or take it out, or empty the guard that belongs there.
  for(const [i,[tx,ty,use]] of targets.entries()){
    const b=g.guards.find(b=>b.x===tx&&b.y===ty)
    // Behind the guard for eight ticks, that is enough for the cores to jump out. No field is good that is a dead end.
    const there=(p,t)=>b?[0,4,8].every(o=>{g.tick=t+o;positionGuards(g);return behind(g,b,{x:p[0],y:p[1]})}):
      p[0]===tx&&p[1]===ty&&(use||i===targets.length-1||flood(tx,ty,t,t+320,()=>false)[0]!==null)
    cache.clear()
    const [found,when]=flood(x,y,t,t+3600,there)
    if(!found)return null
    t=when;[x,y]=found
    if(b){g.tick=t;positionGuards(g);b.asleep=t||1;t+=8}
    const leg=[]
    for(let p=found;p[2];p=p[2])leg.unshift([p[3],p[0],p[1]])
    if(use&&!b){const k=ty*32+tx;if(leg.length)leg.at(-1).splice(1,2,'use',k);else leg.push([t,'use',k]);if(!g.plugged.delete(k))g.plugged.add(k)}
    moves.push(...leg)
    if(at(level,x,y)==='A'){g.switches.add(y*32+x);g.open=g.switches.size===g.objects.filter(o=>o.t==='A').length}
  }
  Object.assign(g.player,{x,y});g.tick=t
  return moves
}
// Two drones fly a script on the real engine: [S or Z, x, y, use]. Before every leg they wait until the straight tap goes
// unseen and the place is good for a while. `hands`: ticks a child needs to switch and to tap. Returns the game or null.
export function pair(level,script,{hands=24,g=create(level)}={}){
  const run=(g,n)=>{for(;n>0&&!g.result;n--)step(g)}
  for(const [who,x,y,use] of script){
    if(!!g.player.second!==(who==='Z')){action(g,'swap');run(g,hands)}
    let good=null
    for(let wait=0;wait<900&&!good;wait+=6){
      const h=structuredClone(g);run(h,wait)
      if(h.result||h.wary>g.wary)break
      if((h.player.x!==x||h.player.y!==y||use)&&!action(h,...use?['use',y*32+x]:[x,y]))return null
      while(h.path.length&&!h.result&&!h.pinPrompt)step(h)
      if(h.pinPrompt){ // before a number gate the digits are typed, then she flies on
        action(h,'pin',h.pin);if(!h.unlocked)continue
        action(h,x,y);while(h.path.length&&!h.result)step(h)
      }
      if(h.result==='win')return h
      const e=structuredClone(h);run(e,90)
      if(!h.result&&!e.result&&!(e.wary>g.wary))good=h
    }
    if(!good)return null
    g=good
  }
  return g
}
// The puzzle without the flying: how often a key core has to go in or out at least, how many situations there are, and how
// many of them have no way out. `dead` names the fields nobody can pass as the sockets are filled now, `ride` the ways [from,to] over a
// live floor, which go in one direction only. `got` limits who may use a socket.
export function knot(level,dead=()=>[],ride=()=>[],got=()=>true){
  const g=create(level),id=o=>o.y*32+o.x,two=!!g.other,near=k=>[k-1,k+1,k-32,k+32]
  const things=[...g.objects.filter(o=>'*Ak'.includes(o.t)).map(o=>({from:[id(o)],t:o.t,keys:+(o.t==='k')})),
    ...g.guards.filter(b=>b.back).map(b=>({from:near(id(b)),keys:b.back.split('k').length-1}))]
  const switches=things.flatMap((o,i)=>o.t==='A'?[i]:[]),sockets=g.objects.filter(o=>o.t==='F').map(id),exit=id(g.objects.find(o=>o.t==='E'))
  const set=s=>{g.plugged=new Set(s.plugged);g.open=switches.every(i=>s.got.includes(i));const no=new Set(dead(g).map(([x,y])=>y*32+x));return k=>k<0||solid(g,k%32,k>>5)||no.has(k)}
  const flood=(k,no)=>{const f=new Set([k]);for(const q of f)for(const n of near(q))if(!f.has(n)&&!no(n))f.add(n);return f}
  const settle=s=>{ // whatever lies in reach is taken, but who of two takes a key core is a choice
    for(;;){
      const no=set(s),fields=s.at.map(k=>flood(k,no)),i=things.findIndex((o,i)=>!s.got.includes(i)&&!(two&&o.keys)&&o.from.some(k=>fields.some(f=>f.has(k))))
      if(i<0)return {...s,no,fields,got:s.got.sort((a,b)=>a-b),name:JSON.stringify([s.plugged.sort(),s.got,fields.map(f=>Math.min(...f)),s.keys])}
      s={...s,got:[...s.got,i],keys:s.keys.map((n,j)=>j?n:n+things[i].keys)}
    }
  }
  const first=settle({at:[g.player,...two?[g.other.drone]:[]].map(id),plugged:[],got:[],keys:two?[0,0]:[0]})
  const known=new Map([[first.name,0]]),back=new Map(),won=[];let least=Infinity,now=[first]
  for(let n=0;now.length;n++){
    const next=[]
    for(const s of now){ // grows while it is read: taking a key core costs nothing
      if(known.get(s.name)<n)continue
      if(things.every((o,i)=>s.got.includes(i)||o.t==='A'||o.t==='k')&&s.fields.every(f=>f.has(exit))){won.push(s.name);least=Math.min(least,n)}
      const add=(t,cost)=>{t=settle(t);(back.get(t.name)||back.set(t.name,[]).get(t.name)).push(s.name);if(known.has(t.name))return;known.set(t.name,n+cost);(cost?next:now).push(t)}
      set(s);for(const [a,b] of ride(g))s.fields.forEach((f,i)=>{if(f.has(a[1]*32+a[0])&&!f.has(b[1]*32+b[0]))add({...s,at:s.at.map((q,j)=>j===i?b[1]*32+b[0]:q)},0)})
      s.fields.forEach((f,i)=>{
        const mine=n=>s.keys.map((k,j)=>j===i?k+n:k)
        if(two)things.forEach((o,k)=>{if(o.keys&&!s.got.includes(k)&&o.from.some(q=>f.has(q)))add({...s,got:[...s.got,k],keys:mine(o.keys)},0)})
        for(const k of sockets){
          const out=s.plugged.includes(k)
          if(!f.has(k)||!out&&!s.keys[i]||!got(i))continue
          const t={plugged:out?s.plugged.filter(p=>p!==k):[...s.plugged,k],got:[...s.got],keys:mine(out?1:-1)}
          if(!two){add({...t,at:[k]},1);continue}
          const no=set(t),left=new Set([...s.fields[1-i]].filter(q=>!no(q))) // the other one is on either side of a gate that closes
          for(const q of left){flood(q,no).forEach(p=>left.delete(p));add({...t,at:i?[q,k]:[k,q]},1)}
        }
      })
    }
    now=next
  }
  const free=new Set(won);for(const k of free)for(const p of back.get(k)||[])free.add(p)
  return {least,states:known.size,stuck:known.size-free.size}
}
