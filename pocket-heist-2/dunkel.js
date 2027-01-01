// The first bonus level: shortly after the start the light fails (asked for). From then on only the lamp of the drone and the cones of the
// guards show the place, and what shines by itself (cores, signs on gates and sockets, fans, the exit). A picture only: rules and replays
// know nothing of it, and it hangs on the ticks, so a replay shows the same. ?dunkel does it in every level, for trying.
// Where a device goes without the shadows (takt.js), or with ?dunkel=einfach, the picture of the darkness is coarser. What can be seen has
// to be the same in both, or a weak device would change the puzzle: the lit area is always worked out with its shadows.
import {ray,spread} from './engine.js'
import {around,outline,LAMP} from './licht.js'
const wish=new URLSearchParams(location.search).get('dunkel')
export const failing=l=>wish!==null||l.name==='Verweht'&&!!l.links
export const FAILS=84 // the tick at which it begins
const END=FAILS+76,tau=Math.PI*2,iso=(x,y)=>[(x-y)*60,(x+y)*30],calm=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=v=>Math.max(0,Math.min(1,v)),soft=u=>u*u*(3-2*u)
// How dark it is, 0 to 1: it goes, comes back weakly, goes for good. Two dips only, flicker must not be quicker than that.
export function darkness(g,glory){
  const s=g.tick-FAILS
  if(glory)return 1-soft(clamp(glory.t/.9))
  if(s<=0)return 0
  if(calm.matches)return soft(clamp(s/76))
  return s<7?s/7*.85:s<26?.85-.5*soft((s-7)/19):s<34?.35+.6*(s-26)/8:s<46?.95:s<END-FAILS?.95-.3*Math.sin((s-46)/30*Math.PI)+.05*(s-46)/30:1
}
const HALO=1.75,BEAM=4.6,WIDE=.5 // fields around her, fields ahead of her, half the angle
const DEEP=.975,KNOWN=.16 // how black it gets; how much of it is taken away where she has been
const sheet=(w,h)=>{const a=document.createElement('canvas');a.width=Math.ceil(w);a.height=Math.ceil(h);return a}
// What a light at (x,y) reaches, walls and closed gates cut it off.
function reach(g,x,y,range,from,to,n){
  const pts=[]
  for(let i=0;i<=n;i++){const a=from+(to-from)*i/n,d=Math.min(range,ray(g,{cx:x,cy:y,range},a)+.04);pts.push(iso(x+Math.cos(a)*d,y+Math.sin(a)*d))}
  return pts
}
const RISE=Array.from({length:11},(_,i)=>-7*i) // the light climbs the walls behind the floor it falls on
function shape(x,pts,rise=RISE){x.beginPath();for(const up of rise){pts.forEach(([a,b],i)=>i?x.lineTo(a,b+up):x.moveTo(a,b+up));x.closePath()}}
export class Night{
  constructor(g,bounds){this.g=g;this.b=bounds;this.k=.25;this.known=sheet(bounds.w*this.k,bounds.h*this.k);this.was=''
    this.ground=new Path2D() // every field that is not an abyss, with the height of a wall on it: her lamp shines over a gap, but there is nothing to light in it
    for(const p of g.objects)if(p.t!==' '){const [a,b]=iso(p.x,p.y),q=this.ground;q.moveTo(a-61,b);q.lineTo(a-61,b-70);q.lineTo(a,b-101);q.lineTo(a+61,b-70);q.lineTo(a+61,b);q.lineTo(a,b+31);q.closePath()}
  }
  // The cones of the guards, and a little light around each of them, as they are now: {at, pts, r} in pixels of the level.
  cones(){
    const g=this.g,out=[]
    for(const b of g.guards){
      if(b.asleep)continue
      const [u,v]=iso(b.cx,b.cy)
      out.push({at:[u,v],pts:[[u,v],...reach(g,b.cx,b.cy,b.range,b.angle-spread,b.angle+spread,40)],r:b.range*110},{at:[u,v-22],r:62})
    }
    return out
  }
  // Her lamp: what it reaches comes from licht.js, always, also where a device goes without the shadows on the floor.
  lamps(heads,posts){
    return heads.map(([p,turn])=>{
      const what=around(this.g,p,posts),wedge=[iso(p.x,p.y)];for(let i=0;i<=12;i++){const a=turn-WIDE+2*WIDE*i/12;wedge.push(iso(p.x+Math.cos(a)*6,p.y+Math.sin(a)*6))}
      return {at:iso(p.x,p.y),wedge,lit:LAMP.map(([u,v])=>outline(p.x+u*.7,p.y+v*.7,what).map(q=>iso(...q)))}
    })
  }
  // One lamp on a canvas: a round light around her and a cone ahead. paint(r, pts) fills one of the lit areas.
  cast(x,lamp,paint){
    x.save();x.clip(this.ground);lamp.lit.forEach((pts,i)=>paint(HALO*72,pts,i))
    shape(x,lamp.wedge);x.clip();lamp.lit.forEach((pts,i)=>paint(BEAM*76,pts,i));x.restore()
  }
  draw(c,view,heads,signs,t,glory,cheap=wish==='einfach'||!view.shadows){
    const g=this.g,k=darkness(g,glory);this.k1=k
    if(!k)return
    const lamps=this.lamps(heads,view.rims?.posts||[]),{left,top}=this.b,q=cheap?.3:.6
    c.save();c.globalCompositeOperation='lighter' // a cool shine where it falls
    for(const l of lamps)this.cast(c,{...l,lit:[l.lit[0]]},(r,pts)=>{const f=c.createRadialGradient(...l.at,0,...l.at,r);f.addColorStop(0,'rgba(176,214,232,'+(cheap?.2:.1)*k+')');f.addColorStop(1,'rgba(120,170,200,0)');shape(c,pts,[0]);c.fillStyle=f;c.fill()})
    c.restore()
    // what she has seen stays faintly to be seen
    const now=heads.map(([p,a])=>[p.x.toFixed(1),p.y.toFixed(1),a.toFixed(1)]).join()
    if(now!==this.was&&k>.5){
      this.was=now;const x=this.known.getContext('2d');x.setTransform(this.k,0,0,this.k,-left*this.k,-top*this.k)
      for(const l of lamps)this.cast(x,{...l,lit:[l.lit[0]]},(r,pts)=>{const f=x.createRadialGradient(...l.at,0,...l.at,r);f.addColorStop(.85,'#000');f.addColorStop(1,'#0000');shape(x,pts);x.fillStyle=f;x.fill()})
    }
    const w=Math.ceil(view.width*q),h=Math.ceil(view.height*q)
    if(!this.dark||this.dark.width!==w||this.dark.height!==h)this.dark=sheet(w,h)
    const x=this.dark.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='copy';x.fillStyle='rgba(1,4,8,'+DEEP*k+')';x.fillRect(0,0,w,h)
    x.globalCompositeOperation='destination-out'
    x.setTransform(q*view.scale,0,0,q*view.scale,q*view.x,q*view.y)
    x.globalAlpha=KNOWN;x.drawImage(this.known,left,top,this.b.w,this.b.h);x.globalAlpha=1
    const fade=(at,r,end)=>{const f=x.createRadialGradient(...at,0,...at,r);f.addColorStop(0,'rgba(0,0,0,.97)');f.addColorStop(.6,'rgba(0,0,0,.85)');f.addColorStop(1,'rgba(0,0,0,'+end+')');return f}
    for(const l of this.cones()){if(l.pts)shape(x,l.pts);else{x.beginPath();x.arc(...l.at,l.r,0,tau)}x.fillStyle=fade(l.at,l.r,l.pts?.25:0);x.fill()}
    for(const l of lamps)this.cast(x,l,(r,pts,i)=>{x.globalAlpha=1/(l.lit.length-i);shape(x,pts);x.fillStyle=fade(l.at,r,0);x.fill()}) // in turns: together they take away all of it
    x.globalAlpha=1
    for(const [a,b,r,s=.9] of signs){const f=x.createRadialGradient(a,b,0,a,b,r);f.addColorStop(0,'rgba(0,0,0,'+s+')');f.addColorStop(.5,'rgba(0,0,0,'+s*.75+')');f.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=f;x.fillRect(a-r,b-r,2*r,2*r)}
    c.save();c.setTransform(view.dpr,0,0,view.dpr,0,0);c.imageSmoothingEnabled=true;c.drawImage(this.dark,0,0,view.width,view.height);c.restore()
  }
}
// What shines by itself. Everything that has to be known to solve the level is in here.
const shine={'*':[-34,62],k:[-36,62],E:[-44,104],G:[-44,70],P:[-44,80],D:[-44,70],F:[-16,66],N:[-6,60],A:[-6,58],M:[-40,80],U:[-16,62],K:[-40,90],V:[-40,80],h:[-26,62],T:[-6,46],L:[-6,46]}
export const shining=g=>g.objects.flatMap(p=>{
  if('<>vuQR'.includes(p.t)){const [x,y]=iso(p.x,p.y);return [[x,y-46,58,.45]]} // where the wind comes from
  const s=shine[p.t];if(!s||p.t==='*'&&g.taken.has(p.y*32+p.x)||p.t==='k'&&g.found.has(p.y*32+p.x))return []
  const [x,y]=iso(p.x,p.y);return [[x,y+s[0],s[1]]]
})
