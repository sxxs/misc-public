// Is there a way through a mission that never touches a cone of light, without the cloak,
// with `spare` ticks before and after each moment? Searches fields and time together, returns the moves [tick,x,y] or null.
import {create,positionGuards,ray,spread,solid,at,trap,dirs} from '../engine.js'
export function solve(level,targets,spare=24){
  const g=create(level),grid=4,cache=new Map()
  const lit=(x,y,t)=>{
    g.tick=t;positionGuards(g)
    const dark=at(level,Math.round(x),Math.round(y))==='H'
    return g.guards.some(b=>{
      const dx=x-b.cx,dy=y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
      return d<.6||(!dark||d<1.3)&&d<b.range&&Math.cos(a-b.angle)>Math.cos(spread)&&ray(g,b,a,d)>=d
    })
  }
  const danger=(x,y,t)=>{
    const key=(t*1024+Math.round(y*16))*1024+Math.round(x*16)
    if(!cache.has(key)){
      const p={x:Math.round(x),y:Math.round(y)}
      const wire=()=>{g.tick=t;return at(level,p.x,p.y)==='T'&&trap(g,p)<88}
      cache.set(key,wire()||[-spare,0,spare].some(o=>t+o>=0&&lit(x,y,t+o)))
    }
    return cache.get(key)
  }
  let t=0,{x,y}=g.player
  const moves=[]
  for(const [tx,ty,use] of targets){ // a third entry: put the key core into the socket there, or take it out
    let now=new Map([[y*32+x,[x,y]]]),found=null
    cache.clear()
    const later=new Map(),end=t+3600
    for(;t<end&&!found;t+=grid){
      for(const p of later.get(t)||[])now.set(p[1]*32+p[0],p)
      const next=new Map()
      for(const [k,p] of now){
        if(danger(p[0],p[1],t))continue
        if(p[0]===tx&&p[1]===ty){found=p;break}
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
    }
    if(!found)return null
    t-=grid;x=tx;y=ty
    const leg=[]
    for(let p=found;p[2];p=p[2])leg.unshift([p[3],p[0],p[1]])
    if(use){const k=ty*32+tx;if(leg.length)leg.at(-1).splice(1,2,'use',k);else leg.push([t,'use',k]);if(!g.plugged.delete(k))g.plugged.add(k)}
    moves.push(...leg)
    if(at(level,x,y)==='A'){g.switches.add(y*32+x);g.open=g.switches.size===g.objects.filter(o=>o.t==='A').length}
  }
  return moves
}
