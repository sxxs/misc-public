// The light of a drone falls on the floor and on what stands around her, and everything that stands there casts a shadow. A picture only:
// nobody sees better or worse because of it. What is lit is worked out in the plane of the floor, in fields, and only then tilted.
import {at,solid,cloakTime,frozen} from './engine.js'

const tau=Math.PI*2,R=5.2
export const LAMP=[[0,0],[.13,.05],[-.1,.1]] // a lamp is no point: three of them, and the shadows get softer the further away they fall
// What can stand in her light within reach: whole fields, and round things like a guard or the post of a rail.
export function around(g,p,posts){
  const boxes=[],rounds=[],X=Math.round(p.x),Y=Math.round(p.y),n=Math.ceil(R),dark=(x,y)=>{const t=at(g.level,x,y);return t!==' '&&!'YW'.includes(t)&&solid(g,x,y)}
  for(let y=Y-n;y<=Y+n;y++)for(let x=X-n;x<=X+n;x++) // only what turns a side towards her
    if((x!==X||y!==Y)&&Math.hypot(x-p.x,y-p.y)<R+.7&&dark(x,y)&&(x!==X&&!dark(x-Math.sign(x-X),y)||y!==Y&&!dark(x,y-Math.sign(y-Y))))boxes.push([x-.5,y-.5,x+.5,y+.5])
  for(const b of g.guards)if(Math.hypot(b.cx-p.x,b.cy-p.y)>.5)rounds.push([b.cx,b.cy,.3])
  for(const [x,y] of posts)if(Math.abs(x-p.x)<R&&Math.abs(y-p.y)<R)rounds.push([x,y,.032])
  return {boxes,rounds}
}
// How far light comes from here in this direction.
function reach(x,y,a,{boxes,rounds}){
  const dx=Math.cos(a)||1e-9,dy=Math.sin(a)||1e-9;let d=R
  for(const [l,t,r,b] of boxes){
    const u=(l-x)/dx,v=(r-x)/dx,s=(t-y)/dy,w=(b-y)/dy,near=Math.max(Math.min(u,v),Math.min(s,w)),far=Math.min(Math.max(u,v),Math.max(s,w))
    if(near<=far&&near>0&&near<d)d=near
  }
  for(const [u,v,r] of rounds){
    const along=(u-x)*dx+(v-y)*dy,off=Math.abs((u-x)*dy-(v-y)*dx)
    if(along>0&&off<r)d=Math.min(d,along)
  }
  return d
}
export function outline(x,y,what){ // the corners of the lit area, seen from x,y
  const angles=[];for(let i=0;i<48;i++)angles.push(i*tau/48)
  const add=a=>angles.push(a-1e-4,a+1e-4)
  for(const [l,t,r,b] of what.boxes)for(const [u,v] of [[l,t],[r,t],[l,b],[r,b]])if(Math.hypot(u-x,v-y)<R+1)add(Math.atan2(v-y,u-x))
  for(const [u,v,r] of what.rounds){const d=Math.hypot(u-x,v-y);if(d>r&&d<R){const a=Math.atan2(v-y,u-x),w=Math.asin(r/d);add(a-w);add(a+w);if(r>.1)for(const k of [-.6,-.25,.25,.6])angles.push(a+k*w)}}
  return angles.map(a=>((a%tau)+tau)%tau).sort((a,b)=>a-b).map(a=>{const d=reach(x,y,a,what);return [x+Math.cos(a)*d,y+Math.sin(a)*d]})
}
// strength: 1 for the drone that is flown, less for the other one. walls: the high edges of the floor. iso: field to picture.
export function shine(c,g,p,strength,{walls,posts},iso){
  const dark=g.ice===undefined?0:frozen(g),power=strength*(1+.9*dark)*(p===g.player&&g.cloak?.12+.1*(1-g.cloak/cloakTime(g)):1)
  if(power<.05)return
  const what=around(g,p,posts),X=Math.round(p.x),Y=Math.round(p.y),n=Math.ceil(R),[ox,oy]=iso(0,0)
  c.save();c.beginPath() // only where there is a floor
  c.transform(60,30,-60,30,ox,oy)
  for(let y=Y-n;y<=Y+n;y++)for(let x=X-n,from=null;x<=X+n+1;x++){const floor=x<=X+n&&at(g.level,x,y)!==' ';if(floor)from??=x;else if(from!==null){c.rect(from-.505,y-.505,x-from+.01,1.01);from=null}}
  c.clip()
  for(const [u,v] of LAMP){ // what she lights gets brighter, and what lies behind something gets darker
    const x=p.x+u,y=p.y+v,lit=outline(x,y,what),f=c.createRadialGradient(x,y,0,x,y,R),s=c.createRadialGradient(x,y,0,x,y,R)
    f.addColorStop(0,'#8fe0e8');f.addColorStop(.12,'#74c8d2d0');f.addColorStop(.35,'#57a8b6a0');f.addColorStop(.68,'#3d879658');f.addColorStop(1,'#1d4f5e00')
    s.addColorStop(0,'#01080d');s.addColorStop(.6,'#01080df0');s.addColorStop(1,'#01080d00')
    c.beginPath();for(const q of lit)c.lineTo(...q);c.closePath()
    c.globalCompositeOperation='lighter';c.globalAlpha=.26*power;c.fillStyle=f;c.fill()
    c.rect(x-R,y-R,2*R,2*R);c.globalCompositeOperation='source-over';c.globalAlpha=.36*Math.min(1,power);c.fillStyle=s;c.fill('evenodd')
  }
  c.restore()
  for(const e of walls){ // the panels at the edge catch it
    const a=e.x+(e.sign<0?-.5:0),b=e.y+(e.sign<0?0:-.5),d=Math.hypot(a-p.x,b-p.y)
    if(d<R-.4&&reach(p.x,p.y,Math.atan2(b-p.y,a-p.x),what)>d-.3)face(c,iso(e.x,e.y),e.sign,-15,34,power*.6*(1-d/R)**1.3,e.sign<0?p.y-e.y:p.x-e.x)
  }
}
// The same light on an upright side: of a wall, a crate. slip: how far along the side she is, there it is brightest.
function face(c,[x,y],sign,base,high,a,slip){
  if(a<.02)return
  c.save();c.translate(x+30*sign,y+base);c.transform(1,base<0?sign*.5:-sign*.5,0,1,0,0)
  const u=(base<0?sign:-sign)*60*Math.max(-1.4,Math.min(1.4,slip)),f=c.createRadialGradient(u,-26,0,u,-26,92)
  f.addColorStop(0,'#6fd2de');f.addColorStop(.4,'#3f95a480');f.addColorStop(1,'#1d4f5e00')
  c.globalCompositeOperation='lighter';c.globalAlpha*=a;c.fillStyle=f;c.fillRect(-30,-high,60,high);c.restore()
}
// What stands on x,y shows two sides: the one along +x and the one along +y. Each is lit if she is in front of it and nothing is in between.
export function sides(c,g,x,y,at_,lamps){
  for(const [p,k] of lamps){
    const dx=p.x-x,dy=p.y-y;if(Math.abs(dx)>R||Math.abs(dy)>R)continue
    for(const sign of [1,-1]){
      const front=sign>0?dx-.5:dy-.5,slip=sign>0?dy:dx
      if(front<=0||solid(g,x+(sign>0),y+(sign<0)))continue
      const d=Math.hypot(front,slip);if(d>R-1)continue
      const clear=free(g,p,sign>0?x+.52:x,sign>0?y:y+.52)
      if(clear)face(c,at_,sign,15,73,k*.75*(1-d/(R-1))**1.4*Math.min(1,front/.3)*Math.min(1,front/d+.25),slip)
    }
  }
}
function free(g,p,x,y){ // nothing that stops light between her and this point
  const n=Math.ceil(Math.hypot(x-p.x,y-p.y)*4)
  for(let i=1;i<n;i++){const u=Math.round(p.x+(x-p.x)*i/n),v=Math.round(p.y+(y-p.y)*i/n),t=at(g.level,u,v);if(t!==' '&&!'YW'.includes(t)&&solid(g,u,v))return false}
  return true
}
