import {at, isGuard, ray, spread, trap, solid, dirs} from './engine.js'

const images={}
export const ready=Promise.all(['block','base','crate','hero',...Array.from({length:16},(_,i)=>'bot'+i)].map(key=>{
  const img=images[key]=new Image()
  img.src='art/'+key+'.webp'
  return img.decode()
}))
const tau=Math.PI*2, sin=Math.sin,cos=Math.cos
const cyan='#46ecff',gold='#ffb126',green='#4affba',red='#ff3039',violet='#bf92ff'
const iso=(x,y)=>[(x-y)*60,(x+y)*30]
let c
function path(pts,close=true){
  c.beginPath()
  pts.forEach(([x,y])=>c.lineTo(x,y))
  if(close)c.closePath()
}
function fill(color){c.fillStyle=color;c.fill()}
function stroke(color,w=1){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function line(points,col,w){path(points,false);stroke(col,w)}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,col,edge,size){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau)
  if(col)fill(col)
  if(edge)stroke(edge,size)
}
function diamond(x,y,r,col,edge,size){
  path([[x-r,y],[x,y-r/2],[x+r,y],[x,y+r/2]])
  if(col)fill(col)
  if(edge)stroke(edge,size)
}
function glow(x,y,w,h,col,a=1,blend='lighter'){
  c.save();c.translate(x,y);c.scale(w,h);c.globalCompositeOperation=blend;c.globalAlpha*=a
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,col);g.addColorStop(.38,col+'75');g.addColorStop(1,col+'00')
  rect(-1,-1,2,2,g);c.restore()
}
function flare(x,y,col,k=1){
  glow(x,y,33*k,29*k,col,.39)
  glow(x,y,73*k,3*k,col,.55)
  glow(x,y,11*k,9*k,col,.98)
  oval(x,y,2*k,1.3*k,'white')
}
function label(t,x,y,size,color){
  c.fillStyle=color;c.font='bold '+size+'px Arial';c.textAlign='center';c.fillText(t,x,y)
}
function sprite(name,x,y,k=1){
  const r=101.82*k
  c.drawImage(images[name],x-r,y-r+(name==='base'?1:-1)*26.45*k,r*2,r*2)
}
function random(seed){
  let i=seed
  return ()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296)
}
function metal(){
  // Pitted, worn flooring, with coarse aggregates over a fine grain.
  const texture=document.createElement('canvas'),s=512
  texture.width=texture.height=s
  const ctx=texture.getContext('2d'),rng=random(771)
  ctx.fillStyle='#888';ctx.fillRect(0,0,s,s)
  for(const n of [8,32,128,512]){
    const a=document.createElement('canvas')
    a.width=a.height=n
    const t=a.getContext('2d'),data=t.createImageData(n,n)
    for(let i=0;i<data.data.length;i+=4){
      data.data[i]=data.data[i+1]=data.data[i+2]=rng()*255
      data.data[i+3]=255
    }
    t.putImageData(data,0,0)
    ctx.globalAlpha=n===s?.41:.25
    ctx.drawImage(a,0,0,s,s)
  }
  for(let i=0;i<520;i++){
    const x=rng()*s,y=rng()*s
    ctx.strokeStyle=i%2?'#27231c':'#f8f6dd'
    ctx.globalAlpha=.23*rng();ctx.lineWidth=rng()*2
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rng()*32,y+rng()*11-6);ctx.stroke()
  }
  return texture
}
const texture=metal()
function tile(g,p,rng){
  const [x,y]=iso(p.x,p.y)
  const l=g.level
  const edge=(dx,dy)=>at(l,p.x+dx,p.y+dy)===' '
  c.save()
  c.translate(x,y)
  c.transform(1,.5,-1,.5,0,0)
  c.scale(.6,.6)
  rect(-51,-51,102,102,'#0e191f')
  rect(-49,-49,98,98,'#536572')
  const s=42+Math.floor(rng()*12)
  rect(-49,-47,97,96,'rgb('+s+','+(s+17)+','+(s+29)+')')
  for(const i of [-44,44])for(const j of [-44,44]){
    oval(i,j+1,1.55,1.55,'#84909a80')
    oval(i,j,1.5,1.5,'#121d24')
  }
  if(p.t==='.'&&rng()<.1){
    rect(-39,-38,78,78,'#5e6a71');rect(-39,-40,78,78,'#202e37')
    for(let i=-33;i<=33;i+=6){
      rect(-33,i,66,4,'#101a23');rect(-33,i+4,66,1.4,'#58636b')
    }
    rect(-3,-34,6,69,'#253440')
  }
  if(p.t==='.'&&rng()<.17){
    rect(-39,-39,18,3,'#98a5ac82')
    for(let i=0;i<5;i++)rect(-39+i*4,-32,1,6,'#98a5ac82')
  }
  if(p.t==='S'){
    for(let i=0;i<4;i++){
      line([[-24,-39],[-39,-39],[-39,-24]],cyan,3)
      c.rotate(tau/4)
    }
  }
  for(const [dx,dy] of dirs){
    if(edge(dx,dy)){
      c.save();c.rotate(Math.atan2(dy,dx))
      rect(33,-50,17,100,'#16232b')
      if(dx+dy>0 && (p.x+p.y)%4<=1){
        for(let i=-49;i<45;i+=14){
          path([[35,i],[46,i+6],[46,i+13],[35,i+7]]);fill('#c08a36')
        }
      }else rect(36,-49,2,98,'#a4bac07f')
      rect(48,-50,2,100,'#667985')
      c.restore()
    }
  }
  if(p.x===3&&p.y===8&&p.t==='.'&&l.name==='Sektor Null'){
    label('01',0,18,53,'#bccad180')
    rect(-30,25,60,3,'#bccad180')
  }
  c.restore()
}
// Raised retaining panels follow the back edges of any floor plan.
function rim(x,y,sign,n,lit){
  c.save();c.translate(x+sign*30,y-15)
  c.transform(1,sign*.5,0,1,0,0)
  const h=lit?40:32
  rect(-31,-h,62,h+2,'#0c1820')
  rect(-29,-h+3,58,h-6,'#243846')
  rect(-26,-h+6,52,h-11,'#172732')
  rect(-30,-h,60,2,'#73868d')
  for(let i of [-1,1]){
    rect(26*i-2,-h,5,h,'#384a55')
    rect(26*i,-h,2,h,'#0a161f')
  }
  if(lit){
    rect(-21,-h+10,42,8,'#080e13')
    rect(-18,-h+12,36,3,'#dcfbff')
    glow(0,-h+13,66,30,cyan,.52)
  }else if(n%2){
    for(let j=0;j<4;j++)rect(-18,-22+j*4,36,2,'#080f15')
  }else{
    rect(-11,-h+7,22,17,'#3b505c')
    rect(-6,-h+10,12,2,gold)
  }
  c.transform(1,0,0,1,0,-h)
  path([[-30,0],[-30-7*sign,-7],[30-7*sign,-7],[30,0]])
  fill('#425663');stroke('#121c21',1)
  c.restore()
}
function buildFloor(g,bounds,edit){
  const layer=document.createElement('canvas')
  const {left,top,w,h}=bounds
  const res=Math.min(1.65,3100/w)
  layer.width=Math.ceil(w*res);layer.height=Math.ceil(h*res)
  c=layer.getContext('2d')
  c.scale(res,res);c.translate(-left,-top)
  const rng=random(12)
  const list=g.objects.slice().sort((a,b)=>a.x+a.y-b.x-b.y)
  for(const p of list){
    const [x,y]=iso(p.x,p.y)
    const right=at(g.level,p.x+1,p.y)===' ',front=at(g.level,p.x,p.y+1)===' '
    if(!right&&!front)continue
    sprite('base',x,y)
    for(const sign of [-1,1]){
      if(sign===1?!right:!front)continue
      const a=x+sign*30,b=y+15
      c.save();c.translate(a,b);c.transform(1,-sign*.5,0,1,0,0)
      rect(-30,7,60,62,'#01091170')
      if((p.x+p.y)%3===1){
        rect(-15,9,30,6,'#06080b')
        rect(-12,10,24,2.4,'#ffb451')
        glow(0,11,45,20,'#ff6a10',.64)
      }
      if((p.x+p.y)%4===1){
        for(let j=0;j<3;j++){
          c.beginPath();c.moveTo(-20+j*4,47);c.bezierCurveTo(-15,77+j*11,46+j*4,72+j*6,56,58)
          stroke('#070e14',3.3);stroke('#3d515b',.65)
        }
      }
      c.restore()
    }
  }
  for(const p of list)tile(g,p,rng)
  c.save()
  c.beginPath()
  for(const p of list){
    const [x,y]=iso(p.x,p.y)
    c.moveTo(x-60,y);c.lineTo(x,y-30);c.lineTo(x+60,y);c.lineTo(x,y+30);c.closePath()
  }
  c.clip()
  c.globalCompositeOperation='overlay'
  c.globalAlpha=.75
  rect(left,top,w,h,c.createPattern(texture,'repeat'))
  c.globalCompositeOperation='source-over';c.globalAlpha=1
  const lights=[]
  for(const p of list){
    const [x,y]=iso(p.x,p.y)
    if('#B'.includes(p.t)){
      path([[x-61,y],[x,y-32],[x+61,y],[x+35,y+42],[x-24,y+61],[x-83,y+30]])
      fill('#01091265')
      glow(x-6,y+12,112,65,'#000611',.98,'source-over')
    }
    for(const sign of [-1,1]){
      if(at(g.level,p.x-(sign===-1?1:0),p.y-(sign===1?1:0))!==' ')continue
      const lit=(p.x+p.y)%4===1
      glow(x+sign*30,y-12,96,39,'#010913',.85,'source-over')
      if(lit)lights.push([x+sign*24,y-6])
    }
  }
  for(const p of list){
    if(p.x%5||p.y%5)continue
    const [x,y]=iso(p.x,p.y)
    glow(x,y,245,156,'#000a17',.57,'source-over')
  }
  for(const [x,y] of lights){
    glow(x,y,160,103,'#6ccaff',.39)
    glow(x,y,67,46,'#69caff',.35)
  }
  c.restore()
  for(const p of list){
    const [x,y]=iso(p.x,p.y)
    if(at(g.level,p.x-1,p.y)===' ')rim(x,y,-1,p.y,(p.x+p.y)%4===1)
    if(p.t!=='E'&&at(g.level,p.x,p.y-1)===' ')rim(x,y,1,p.x,(p.x+p.y)%4===1)
  }
  if(edit){
    for(let y=0;y<g.level.rows.length;y++)for(let x=0;x<g.level.rows[y].length;x++)
      diamond(...iso(x,y),59,'#5daacd12','#b2efff46',1)
  }
  return layer
}
function vision(g,p){
  const pts=[],[x,y]=iso(p.cx,p.cy)
  for(let i=-32;i<=32;i++){
    const a=p.angle+i*spread/32,d=ray(g,p,a)
    pts.push(iso(p.cx+cos(a)*d,p.cy+sin(a)*d))
  }
  const shade=c.createRadialGradient(x,y,0,x,y,265)
  shade.addColorStop(0,'#ff2918c9');shade.addColorStop(.62,'#f91c2166');shade.addColorStop(1,'#fd202039')
  c.save();c.globalCompositeOperation='lighter'
  path([[x,y],...pts]);fill(shade);stroke('#ff402879',1.2)
  line(pts,'#ff392a9a',1.5)
  const beam=c.createLinearGradient(x,y-40,x,y+55)
  beam.addColorStop(0,'#ff362e55');beam.addColorStop(1,'#ff2b1f09')
  path([[x,y-39],...pts]);fill(beam)
  c.restore()
}
function core(x,y,t){
  const z=y-39+4*sin(t*2.7+x)
  glow(x,y,96,46,'#ffa311',.42)
  oval(x,y,20,10,'#602e13a8',gold,1.6)
  oval(x,y,12,6,'#ffb22768','#ffec93',1)
  glow(x,z,70,73,'#ff9105',.48)
  glow(x,z,25,55,'#ffbb12',.54)
  // Suspended faceted crystal
  const a=[x,z-23],b=[x+16,z-3],d=[x-16,z-3],e=[x,z+19],f=[x+sin(t)*6,z+3]
  path([a,b,f]);fill('#ffc128')
  path([a,d,f]);fill('#fff6a1')
  path([d,f,e]);fill('#ffab0c')
  path([b,f,e]);fill('#ff6b04')
  path([a,b,e,d]);stroke('#fff5b4',1.6)
  line([a,f,e],'#fff9c1',1.1)
  flare(x,z-21,gold,.52)
  for(let j=0;j<5;j++)rect(x+sin(j*3.5+x)*21,z+31-((t*19+j*9)%47),1.6,2,'#fff78e')
}
function gate(x,y,t,exit,open){
  const color=exit?green:t==='P'?violet:'#42beff'
  glow(x,y,105,66,color,.32)
  diamond(x,y,51,color+'35',color,2)
  if(!open||exit){
    c.save();c.translate(x+(exit?24:0),y-(exit?12:0));c.transform(1,.5,0,1,0,0)
    rect(-32,-76,64,76,'#09171c')
    rect(-27,-70,54,70,'#425662')
    rect(-22,-67,44,67,'#111f28')
    rect(-19,-64,38,64,color+'35')
    for(let i=-1;i<=1;i+=2){
      rect(29*i-5,-76,10,76,'#324656')
      rect(29*i-2,-73,3,68,'#071318')
      rect(22*i-1.6,-68,3.2,68,color)
    }
    rect(-23,-69,46,3,color)
    glow(0,-39,49,60,color,.33)
    if(exit){
      line([[-7,-51],[5,-40],[-7,-29]],'#bfffea',4)
      line([[3,-51],[15,-40],[3,-29]],green,4)
    }else label(t==='P'?'PIN':'×',0,-32,16,'white')
    c.restore()
    flare(x+(exit?23:0),y-(exit?80:68),color,.77)
  }
}
function pad(g,p,x,y,time){
  const key=p.y*32+p.x
  if(p.t==='H'){
    glow(x,y,108,62,'#000611',1,'source-over')
    diamond(x,y,51,'#020917b8','#4681b5',1.5)
    oval(x,y,15,7,null,'#91bedc',2)
    line([[x-12,y+10],[x+12,y-10]],'#91bedc',2.4)
  }
  if(p.t==='L'){
    const active=g.lure?.until>g.tick&&g.lure.x===p.x&&g.lure.y===p.y
    const col=active?gold:g.lures.has(key)?'#78909a':'#ff8461'
    diamond(x,y,45,'#161e2c',col,1.7)
    for(const i of [1,2,3])oval(x,y,i*9,i*4.5,null,col,1.7)
    if(active)for(let i=0;i<2;i++){
      const n=(time*1.6+i*.5)%1
      oval(x,y,120*n,60*n,null,col+Math.floor(255*(1-n)).toString(16).padStart(2,'0'),2)
    }
  }
  if(p.t==='T'){
    const n=trap(g,p),hot=n<88
    const color=hot?red:n>176?gold:'#74949f'
    diamond(x,y,52,'#17262b',color,1.6)
    for(let i=-2;i<=2;i++){
      const a=i*10
      line([[x+a-23,y+(a+23)/2],[x+a+23,y+(a-23)/2]],color,hot?3:1.6)
      if(hot)flare(x+a-23,y+(a+23)/2,red,.41)
    }
    glow(x,y,82,42,color,hot?.6:.15)
  }
  if('AN'.includes(p.t)){
    const col=p.t==='N'?violet:g.switches.has(key)?green:'#48acff'
    glow(x,y,75,40,col,.4)
    diamond(x,y,45,'#0e222f',col,2)
    if(p.t==='A'){
      oval(x,y-3,21,11,col+'50',col,3)
      oval(x,y-4,9,5,col)
    }else{
      rect(x-19,y-38,38,34,'#130d20');rect(x-18,y-37,36,31,col+'70')
      label('?',x,y-12,26,'white')
    }
  }
}
function robot(g,p,x,y,time,hero){
  const col=hero?cyan:red
  const z=y-15+sin(time*2.4+p.x)*3.2
  glow(x,y,53,24,'#00010a',1,'source-over')
  if(hero){
    oval(x,y,43,21,cyan+'16',cyan,2)
    glow(x,y,90,58,cyan,.34)
    if(g.cloak||g.hidden)c.globalAlpha=.55
    sprite('hero',x,z,1.19)
    c.globalAlpha=1
    glow(x-8,z-25,33,19,cyan,.37)
    const h=z-97+sin(time*3)*3
    path([[x-11,h],[x+11,h],[x,h+10]]);fill(cyan)
    glow(x,h,27,19,cyan,.44)
    if(g.alarm){
      rect(x-28,h-13,56,5,'#0d161c')
      rect(x-28,h-13,Math.min(56,g.alarm*1.4),5,red)
    }
  }else{
    const i=Math.round((p.angle-Math.PI*.25)*16/tau)
    const a=i*tau/16
    glow(x,y-3,55,31,col,.45)
    sprite('bot'+((i%16+16)%16),x,z,1.1)
    if(cos(a)>-.24)flare(x-sin(a)*40,z-35+cos(a)*20,col,1)
    else glow(x,z-33,16,10,col,.6)
  }
}
const motes=Array.from({length:115},()=>[Math.random(),Math.random(),Math.random()])
export class View {
  constructor(canvas){
    this.canvas=canvas
    this.resize()
  }
  resize(){
    this.width=innerWidth;this.height=innerHeight
    this.dpr=Math.min(devicePixelRatio,2)
    this.canvas.width=this.width*this.dpr;this.canvas.height=this.height*this.dpr
    if(this.game)this.fit()
  }
  load(g,edit=false,keep=false){
    this.game=g;this.edit=edit
    const pts=edit?[iso(0,0),iso(g.level.rows[0].length-1,0),iso(0,g.level.rows.length-1),iso(g.level.rows[0].length-1,g.level.rows.length-1)]:g.objects.map(p=>iso(p.x,p.y))
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
    const left=Math.min(...xs)-85,top=Math.min(...ys)-125
    this.bounds={left,top,w:Math.max(...xs)+85-left,h:Math.max(...ys)+112-top}
    this.floor=buildFloor(g,this.bounds,edit)
    if(!keep)this.fit()
    this.hover=null
  }
  fit(){
    const {left,top,w,h}=this.bounds,W=this.width,H=this.height
    const side=this.edit&&(W>760||W>H&&H<=530)?244:0
    const v=this.edit&&!side?226:W<=700?160:120
    this.base=Math.min((W-side)*(W>760?.89:.995)/(w-16),(H-v)/(h-54))
    this.scale=this.base
    this.x=(W+side)/2-(left+w/2)*this.scale
    this.y=H/2+(this.edit&&!side?-65:W<=700?38:1)-(top+h/2)*this.scale
  }
  zoom(k,x=this.width/2,y=this.height/2){
    const s=Math.max(.65*this.base,Math.min(Math.max(2.4,this.base*3),this.scale*k))
    this.x=x+(this.x-x)*s/this.scale;this.y=y+(this.y-y)*s/this.scale;this.scale=s
  }
  pick(x,y){
    x=(x-this.x)/this.scale;y=(y-this.y)/this.scale
    return {x:Math.round(x/120+y/60),y:Math.round(y/60-x/120)}
  }
  target(x,y){
    const g=this.game
    for(const p of g.objects){
      if(!'*ENPD'.includes(p.t)||p.t==='*'&&g.taken.has(p.y*32+p.x))continue
      const [a,b]=iso(p.x,p.y)
      const dx=(x-this.x)/this.scale-a-(p.t==='E'?23:0),dy=(y-this.y)/this.scale-b
      if(Math.abs(dx)<(p.t==='*'?19:31)&&dy<0&&dy>-(p.t==='*'?64:79))return p
    }
    return this.pick(x,y)
  }
  draw(t,follow){
    const g=this.game,W=this.width,H=this.height
    c=this.canvas.getContext('2d')
    c.setTransform(this.dpr,0,0,this.dpr,0,0)
    c.clearRect(0,0,W,H)
    const {left,top,w,h}=this.bounds
    if(follow){
      const [x,y]=iso(g.player.x,g.player.y)
      const mx=Math.min(W*.25,185),my=Math.min(H*.3,190)
      const dx=x*this.scale+this.x,dy=y*this.scale+this.y
      this.x+=.12*(Math.max(0,mx-dx)+Math.min(0,W-mx-dx))
      this.y+=.12*(Math.max(0,my-dy)+Math.min(0,H-my-dy))
    }
    c.save();c.translate(this.x,this.y);c.scale(this.scale,this.scale)
    c.drawImage(this.floor,left,top,w,h)
    for(const p of g.objects){
      if('ANTHL'.includes(p.t))pad(g,p,...iso(p.x,p.y),t)
    }
    for(const b of g.guards)vision(g,b)
    if(g.path.length){
      const pts=[g.player,...g.path].map(p=>iso(p.x,p.y))
      c.setLineDash([6,6]);line(pts,cyan,2.3);c.setLineDash([])
      diamond(...pts.at(-1),42,cyan+'38',cyan,2)
    }
    const items=g.objects.filter(p=>'#B*EDP'.includes(p.t))
    for(const b of g.guards)items.push({...b,x:b.cx,y:b.cy})
    if(g.player.t==='S')items.push(g.player)
    items.sort((a,b)=>a.x+a.y-b.x-b.y)
    for(const p of items){
      const [x,y]=iso(p.x,p.y)
      if(p.t==='*'){
        if(!g.taken.has(p.y*32+p.x))core(x,y,t)
      }else if(p.t==='S'||isGuard(p.t))robot(g,p,x,y,t,p.t==='S')
      else{
        const [u,v]=iso(g.player.x,g.player.y)
        const covered=this.edit?this.hover&&Math.abs(iso(this.hover.x,this.hover.y)[0]-x)<64&&
          iso(this.hover.x,this.hover.y)[1]<=y&&iso(this.hover.x,this.hover.y)[1]>=y-64:
          Math.abs(u-x)<70&&y>v&&y-v<68
        if(covered)c.globalAlpha=.42
        if('#B'.includes(p.t))sprite(p.t==='#'?'block':'crate',x,y)
        else gate(x,y,p.t,p.t==='E',!solid(g,p.x,p.y))
        c.globalAlpha=1
      }
    }
    if(this.edit){
      for(const b of g.guards){
        const [a,d]=iso(b.x,b.y)
        line([[a,d],iso(b.x+b.dx*(b.length||.75),b.y+b.dy*(b.length||.75))],gold,3)
      }
    }
    const q=this.hover
    if(q&&g.level.rows[q.y]?.[q.x]&&(this.edit||!solid(g,q.x,q.y))){
      diamond(...iso(q.x,q.y),58,'#c7fcff30',this.edit?gold:cyan,2.5)
    }
    // Light suspended in the haze over the rear wall.
    for(const p of g.objects){
      if((p.x+p.y)%4!==1)continue
      const [x,y]=iso(p.x,p.y)
      for(const sign of [-1,1]){
        if(at(g.level,p.x-(sign===-1?1:0),p.y-(sign===1?1:0))!==' '||p.t==='E')continue
        glow(x+30*sign,y-39,93,64,'#64ceff',.18+.04*sin(t*2+x))
      }
    }
    c.restore()
    for(const [u,v,n] of motes){
      const x=u*W+sin(n+t*.26)*23,y=((v-t*.009*(1+n))%1+1)%1*H
      c.globalAlpha=.27+.22*sin(t*1.6+u*50)
      oval(x,y,n*1.5+.25,n*1.5+.25,u>.83?'#ffc36d':'#bbebff')
    }
    c.globalAlpha=1
  }
}
