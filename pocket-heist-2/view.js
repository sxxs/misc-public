import {create, at, NEED, isGuard, ray, spread, trap, solid, dirs, limit, cloakTime, missions, harder, KIN, scout, goal, lying, wind, tied, HOLD, air, blows as turned, loose, drawn, sources,dead,digits,warmed,misted,frozen,shared} from './engine.js'
import {Haze, lamp, edges, gap} from './haze.js'
import {LIGHT} from './interlude.js'
import {shine,sides} from './licht.js'
import {shaft as deep} from './schacht.js'
import {Night,shining} from './dunkel.js'
import {resting,animate,startle,pilotFrame,guardFrame} from './bewegung.js'
import {wish,sooner,file,saving} from './laden.js'
import {packs,packOf,unpack} from './pakete.js'

const images={}
const turns=(name,from=0,to=15)=>Array.from({length:to-from+1},(_,i)=>name+(i+from))
// Every picture goes through the queue of laden.js. Missing ones are never an error: nothing is drawn there until they have come.
const asked=new Set(),drawnAgain=/^pose(hero|zwei)$/ // a sheet with another order of pictures needs another address, or an old copy is cut up wrongly
function load(key,rank=1){
  if(images[key]||asked.has(key)){if(!images[key]&&rank<5){sooner('art/'+key,rank);sooner(crate(packOf(key)),rank)}return}
  asked.add(key)
  const pack=globalThis.KLANG?null:packOf(key) // the single-file edition carries them one by one
  const whole=pack?pieces(pack,rank).then(all=>all[key]).catch(()=>null):null // without the pack the picture alone may still be had
  const one=()=>wish('art/'+key,rank,()=>{
    const img=new Image();img.alt=key
    img.src='art/'+key+'.webp'+(drawnAgain.test(key)?'?v=2':'')
    return img.decode().then(()=>img)
  })
  const cut=blob=>{const img=new Image(),url=URL.createObjectURL(blob);img.alt=key;img.src=url;return img.decode().then(()=>{URL.revokeObjectURL(url);return img})}
  ;(whole?whole.then(b=>b?cut(b):one()):one()).then(img=>{asked.delete(key);age(key,img);images[key]=img},()=>{asked.delete(key);lost.add(key)})
}
const boxes=new Map(),crate=p=>'art/pakete/'+p+'.bin?v=1' // raise it when a pack was made again
function pieces(p,rank){
  if(!boxes.has(p)){const all=file(crate(p),rank).then(unpack);boxes.set(p,all);all.catch(()=>boxes.delete(p))}
  return boxes.get(p)
}
const lost=new Set() // could not be fetched after several tries
const loaded=key=>images[key]?.complete&&images[key].naturalWidth>0
const gates=kinds=>kinds.flatMap(k=>['0x','0y','1x','1y'].map(e=>'tor'+k+e))
// What a level cannot be without: it is not shown, and above all not flown, before this is there. Everything else may come later.
export const names={used:null} // for tests/laden.mjs: a set here collects what is drawn
function needs(g){
  const map=g.level.rows.join(''),q=props(g.level),kinds=new Set(g.guards.map(sort)),all=['block','base','crate',...turns('hero')]
  all.push(...gates([...'DPEG'].filter(k=>map.includes(k))))
  if(kinds.has('rund'))all.push(...turns('rund'))
  if(kinds.has('modul'))all.push(...turns('modul'))
  if(g.guards.some(b=>b.back))all.push(...turns('modulauf',3,13),'modulteil')
  if(kinds.has('kette')||q.pile||q.stands?.leer)all.push(...turns('kopf',0,47),...[0,1,2,3].flatMap(d=>turns('raupe'+d+'_',0,11)))
  if(/[WZ]/.test(map))all.push(...turns('zwei'),'haengt14','haken','kran')
  if(q.hook||q.gantry||q.stands)all.push('haken')
  if(q.shop)all.push('werk','werkteil0','werkteil1','werkarm')
  if(q.bed)all.push('decke')
  if(q.bulks)all.push(...gates(['D']))
  if(/[OVYh]/.test(map))all.push(...parts)
  if(/[<>vu]/.test(map))all.push(...turns('luefter',0,3),...turns('laeufer',0,5))
  if(/[QR]/.test(map))all.push('lukewx','lukewy','lukesx','lukesy')
  return all
}
// Guards without power are needed late, nobody waits for them. An old one stops the way it stands, one of four.
const later=packs.aus
// Tube, bolt, levers and panes (werkzeug/post.py), only for levels that have them.
const parts=packs.post
const stone='#BOI=^Y<>vuQR' // what stands there as a block
const tau=Math.PI*2, sin=Math.sin,cos=Math.cos
let zoomed=1 // how large a pixel of the level is on the screen
const cyan='#46ecff',gold='#ffb126',green='#4affba',red='#ff3039',violet='#bf92ff',yellow='#ffd23c'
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
// Light strips set into the floor: worn diodes behind scratched covers. No stretch is as
// bright as the next, one is nearly dead, one has a loose contact, dirt lies on all of them.
const strips={}
function strip(shape,r,col,seed){
  const key=shape+r+col+(seed%6)
  if(strips[key])return strips[key]
  const S=3,m=16,w=(r+m)*2*S,h=(r/2+m)*2*S,rng=random((seed%6)*7919+Math.round(r)*31+5),pts=[]
  const per=shape==='o'?Math.max(28,Math.round(r*3.2)):Math.round(r*2.4/4)*4
  for(let i=0;i<per;i++){
    const a=i/per
    if(shape==='o')pts.push([r*cos(a*tau),r/2*sin(a*tau)])
    else{const k=a*4,e=Math.floor(k),u=k-e,C=[[-r,0],[0,-r/2],[r,0],[0,r/2],[-r,0]];pts.push([C[e][0]+(C[e+1][0]-C[e][0])*u,C[e][1]+(C[e+1][1]-C[e][1])*u])}
  }
  // Slow waves along the strip, single diodes on top.
  const wave=[1,2,3,5].map(f=>[f,rng()*tau,.5/f**.5]),dead=rng(),loose=(dead+.3+.4*rng())%1
  const far=(a,b)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  const power=pts.map((_,i)=>{
    const a=i/per
    let v=.66+.3*wave.reduce((s,[f,p,k])=>s+k*sin(a*tau*f+p),0)+.3*(rng()-.5)
    if(shape!=='o')v*=.55+.45*Math.min(1,Math.min(...[0,.25,.5,.75].map(q=>far(a,q)))/.03) // the corners are only joints
    if(far(a,dead)<.045)v*=.2
    return Math.max(.07,Math.min(1.1,v))
  })
  const layer=part=>{
    const out=sheet(w,h),x=out.getContext('2d')
    x.scale(S,S);x.translate(r+m,r/2+m);x.globalCompositeOperation='lighter'
    pts.forEach((p,i)=>{
      if(far(i/per,loose)<.055!==part)return
      const q=pts[(i+1)%per],v=power[i]
      const cut=(w,a,color)=>{x.globalAlpha=Math.min(1,a);x.lineCap='round';line2(x,...p,...q,color,w)}
      cut(13,.035*v,col);cut(7,.07*v,col);cut(3.4,.22*v,col);cut(.9+.8*v,.85*v,col)
      if(v>.62)cut(.7*v,(v-.55)*1.5,'#ffffff')
      if(rng()<.3){x.globalAlpha=.45*v;x.fillStyle='#ffffff';x.beginPath();x.arc(p[0],p[1],.75,0,7);x.fill()} // a diode shows through
    })
    x.globalCompositeOperation='destination-out' // dirt and scratches
    for(let i=0;i<per*.5;i++){
      const p=pts[Math.floor(rng()*per)],l=2+rng()*7
      x.globalAlpha=.2+.5*rng();line2(x,p[0]-l/2,p[1]+rng()*3-1.5,p[0]+l/2,p[1]+rng()*3-1.5,'#000',.4+rng()*1.5)
    }
    return out
  }
  return strips[key]={steady:layer(false),loose:layer(true),w:w/S,h:h/S}
}
function led(shape,x,y,r,col,seed=0,t=0,k=1){
  const s=strip(shape,r,col,seed),was=c.globalAlpha
  c.save();c.globalCompositeOperation='lighter'
  c.globalAlpha=was*k*(.93+.05*sin(t*2.1+seed)+.02*sin(t*31+seed))
  c.drawImage(s.steady,x-s.w/2,y-s.h/2,s.w,s.h)
  const n=sin(t*1.3+seed*2.4)+sin(t*3.1+seed) // most of the time the contact holds
  c.globalAlpha*=n>1.45?(sin(t*47)>.1?.25:.9):.85
  c.drawImage(s.loose,x-s.w/2,y-s.h/2,s.w,s.h)
  c.restore()
}
function label(t,x,y,size,color){
  c.fillStyle=color;c.font='bold '+size+'px Arial';c.textAlign='center';c.fillText(t,x,y)
}
function sprite(name,x,y,k=1,which=0){
  const r=101.82*k,set=worn[name],img=set?set[which%set.length]:images[name]
  names.used?.add(name)
  if(!img){load(name,0);return}
  c.drawImage(img,x-r,y-r+(name==='base'?1:-1)*26.45*k,r*2,r*2)
}
// All the optional sheets have eight columns. The centre of each cutout is
// the original camera centre. Keep the 16 stills usable even on a lost connection.
function poseSprite(model,i,x,y,k=1){
  const key='pose'+model,img=images[key],w=img.width/8,size=203.64*k*w/320
  c.drawImage(worn[key]?.[0]||img,i%8*w,Math.floor(i/8)*w,w,w,x-size/2,y-size/2-26.45*k,size,size)
}
// The same picture covered with rime: pale, with the grain of the frost in it, so that her outline stands out on the dark floor.
const pale={}
function whitened(name,x,y,k){
  const r=101.82*k,img=images[name];if(!img)return
  let s=pale[name]
  if(!s){
    s=pale[name]=sheet(256);const q=s.getContext('2d')
    q.drawImage(img,0,0,256,256);q.globalCompositeOperation='source-atop'
    q.fillStyle='#cfe6ef9c';q.fillRect(0,0,256,256);q.drawImage(frosty[1],0,0,256,256);q.globalAlpha=.8;q.drawImage(frosty[0],0,0,128,128);q.drawImage(frosty[0],128,128,128,128)
  }
  c.drawImage(s,x-r,y-r-26.45*k,r*2,r*2)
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
const sheet=(w,h=w)=>{const a=document.createElement('canvas');a.width=Math.max(1,Math.ceil(w));a.height=Math.max(1,Math.ceil(h));return a}
// Cloudy patches of one colour: soft for dust, with a hard edge (small gap) for oil and water.
function patches(color,cells,lo,gap,seed){
  const s=256,out=sheet(s),x=out.getContext('2d'),rng=random(seed),d=x.createImageData(s,s),sum=new Float32Array(s*s)
  for(let n=cells,amp=1;n<=128;n*=2,amp*=.5){
    const v=Array.from({length:n*n},rng)
    for(let j=0;j<s;j++)for(let i=0;i<s;i++){
      const a=Math.floor(i*n/s),b=Math.floor(j*n/s),f=i*n/s-a,g=j*n/s-b,e=(a+1)%n,h=(b+1)%n,p=f*f*(3-2*f),q=g*g*(3-2*g)
      sum[j*s+i]+=amp*((v[b*n+a]*(1-p)+v[b*n+e]*p)*(1-q)+(v[h*n+a]*(1-p)+v[h*n+e]*p)*q)
    }
  }
  const [R,G,B]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
  sum.forEach((v,i)=>{
    const a=Math.max(0,Math.min(1,(v/1.9-lo)/gap))
    d.data[i*4]=R;d.data[i*4+1]=G;d.data[i*4+2]=B;d.data[i*4+3]=255*a*a*(3-2*a)
  })
  x.putImageData(d,0,0)
  return out
}
// The rendered models come out of the workshop spotless. Here they get the years
// they spent in the shaft: dust on the lids, runs of rust, scuffs, dull blacks.
const worn={}
let grime,dust,rust
function age(key,img){
  if(key==='posehero'||key==='posezwei'){
    // Same cool shade underneath as on the stills, with the eyes left clear.
    const film=sheet(img.width,img.height),q=film.getContext('2d'),size=img.width/8
    film.alt=key;q.drawImage(img,0,0);q.globalCompositeOperation='source-atop'
    for(let y=size/2;y<img.height;y+=size){
      const f=q.createLinearGradient(0,y-42,0,y+54)
      f.addColorStop(0,'#1d262419');f.addColorStop(1,'#1c232156')
      q.fillStyle=f;q.fillRect(0,y-size/2,img.width,size)
    }
    const d=q.getImageData(0,0,img.width,img.height),p=d.data
    for(let i=0;i<p.length;i+=4)if(p[i+2]>140&&p[i+2]-p[i]>15)p[i+3]=0
    q.putImageData(d,0,0);q.globalCompositeOperation='destination-over';q.drawImage(img,0,0)
    worn[key]=[film]
    return
  }
  const drone=/^(hero|zwei)\d|^haengt14$/.test(key)
  if(!drone&&!['block','crate','base'].includes(key))return
  grime??=patches('#0a0f0e',5,.42,.3,41);dust??=patches('#93a39d',6,.4,.34,42);rust??=patches('#7a4423',9,.5,.16,43)
  const make=(img,seed,box)=>{
    const s=img.naturalWidth,out=sheet(s),x=out.getContext('2d'),rng=random(seed),k=s/384
    x.drawImage(img,0,0)
    const cover=(what,a,mode,size=1.6)=>{
      x.globalCompositeOperation=mode;x.globalAlpha=a
      const o=-rng()*s*(size-1);x.drawImage(what,o,-rng()*s*(size-1),s*size,s*size)
    }
    cover(grime,box?.42:.13,'source-over')
    if(box){
      const lid=241.9-box*1.886
      cover(rust,.12,'source-over',1.2)
      // Dust settles on the lid and thins out down the sides.
      x.save();x.beginPath();x.moveTo(192-114,lid);x.lineTo(192,lid-57);x.lineTo(192+114,lid);x.lineTo(192,lid+57);x.closePath();x.clip()
      // Repaired lids and worn transport straps, painted once into the cached
      // variations. Keep the ochre rails and all luminous switches unambiguous.
      x.save();x.globalAlpha=1;x.transform(1,.5,-1,.5,192,lid)
      if(key==='block'&&seed===2*97){
        x.fillStyle='#132434';x.fillRect(-32,-13,28,40)
        for(let i=0;i<6;i++)line2(x,-30,-10+i*6,-6,-10+i*6,'#76858b',2)
      }else if(key==='block'&&seed===3*97){
        x.fillStyle='#617783';x.fillRect(-31,-28,32,49)
        x.fillStyle='#354551';x.fillRect(-30,-27,31,47)
        x.fillStyle='#121c25';for(const u of [-26,-4])for(const v of [-23,16])x.fillRect(u,v,2,2)
        line2(x,-24,-10,-6,-10,'#c8d1c495',4)
      }else if(key==='crate'&&seed===6*97){
        for(const u of [-34,34])for(let i=-28;i<30;i+=14)
          line2(x,u-6,i,u+6,i-7,'#342c24ac',6)
      }else if(key==='crate'&&seed===7*97){
        x.fillStyle='#dfd1a499';x.fillRect(-19,16,30,12)
        for(let i=-16;i<8;i+=3)line2(x,i,18,i,25,'#25323aab',1+i%2*.5)
      }
      x.restore()
      cover(dust,.34,'source-over',1.3);cover(dust,.16,'screen',2.2)
      for(let i=0;i<26;i++){
        const a=150+rng()*90,b=lid-28+rng()*56
        x.globalAlpha=.1+.25*rng();line2(x,a,b,a+rng()*40-20,b+rng()*16-8,rng()<.5?'#c9d6d2':'#050a0c',.5+rng())
      }
      x.restore()
      x.globalCompositeOperation='source-over'
      for(let i=0;i<11;i++){ // runs below the rim
        const a=84+rng()*216,b=lid+57-Math.abs(a-192)*.5+4+rng()*8,l=22+rng()*66,f=x.createLinearGradient(0,b,0,b+l)
        const col=rng()<.6?'#8a4b22':'#0a1113'
        f.addColorStop(0,col);f.addColorStop(1,col+'00')
        x.globalAlpha=.16+.3*rng();x.fillStyle=f;x.fillRect(a,b,1+rng()*5,l)
      }
      for(let i=0;i<34;i++){ // paint chipped off the rims
        const t=rng()*2-1,a=192+t*112,b=lid+57-Math.abs(t)*56+rng()*5
        x.globalAlpha=.25+.5*rng();x.fillStyle=rng()<.6?'#a9bdbf':'#8a5a35';x.fillRect(a,b,1+rng()*3.4,.8+rng()*1.8)
      }
      const f=x.createLinearGradient(0,lid+60,0,300);f.addColorStop(0,'#05101400');f.addColorStop(1,'#050f13')
      x.globalAlpha=.4;x.fillStyle=f;x.fillRect(0,0,s,s)
    }else{
      for(let i=0;i<30;i++){
        const a=s*(.25+.5*rng()),b=s*(.22+.42*rng())
        x.globalAlpha=.12+.3*rng();line2(x,a,b,a+rng()*16*k-8*k,b+rng()*8*k,rng()<.7?'#33403f':'#9a6a45',.6+rng()*1.1)
      }
      const f=x.createLinearGradient(0,s*.42,0,s*.66);f.addColorStop(0,'#1d262400');f.addColorStop(1,'#1c2321')
      x.globalAlpha=.24;x.globalCompositeOperation='source-over';x.fillStyle=f;x.fillRect(0,0,s,s)
    }
    x.globalAlpha=box?.13:.04;x.globalCompositeOperation='source-over';x.fillStyle='#2b6470';x.fillRect(0,0,s,s)
    x.globalAlpha=1;x.globalCompositeOperation='destination-in';x.drawImage(img,0,0)
    return out
  }
  if(key==='block')worn.block=[1,2,3,4].map(i=>make(img,i*97,66))
  if(key==='crate')worn.crate=[5,6,7].map(i=>make(img,i*97,49))
  if(key==='base')worn.base=[make(img,9,40)]
  // Eyes and lenses have to stay clean: the dirt keeps off bright spots.
  // The guards come out of the workshop dirty, they are left alone.
  if(drone){
    const a=make(img,key.length*31+key.charCodeAt(3)),x=a.getContext('2d'),m=sheet(a.width),y=m.getContext('2d',{willReadFrequently:true})
    y.drawImage(img,0,0)
    const d=y.getImageData(0,0,m.width,m.height),p=d.data
    for(let i=0;i<p.length;i+=4)if(!(p[i+2]>200&&p[i+2]-p[i]>22))p[i+3]=0
    y.putImageData(d,0,0);x.globalCompositeOperation='source-over';x.drawImage(m,0,0)
    worn[key]=[a]
  }
}
function line2(x,a,b,p,q,color,w){x.strokeStyle=color;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(p,q);x.stroke()}
const frosty=[patches('#dff1f7',5,.46,.3,71),patches('#ffffff',18,.5,.2,72)]
const spill=[patches('#04090b',4,.5,.14,61),patches('#8fa29c',3,.44,.4,62),patches('#5b3a22',7,.54,.16,63),patches('#ffffff',4,.545,.02,64)]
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
  const grate=p.t==='.'&&rng()<.1
  if(!grate&&p.t==='.'&&(p.x*13+p.y*7)%17===3){
    // A dull overlapping patch, with two rows of spot welds.
    rect(-42,-26,45,34,'#1c2a32');rect(-41,-27,44,33,'#465661')
    for(let i=-37;i<0;i+=8)for(const j of [-23,2])oval(i,j,1.3,1.3,'#222f36','#7d898f',.55)
    line([[-30,-14],[-22,-16],[-16,-12],[-8,-15]],'#79848797',1.4)
  }
  if(grate){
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
// Raised retaining panels follow the back edges of any floor plan, a rail where floor lies behind the gap (`edges` in haze.js).
function rim({x:a,y:b,sign,open,first,last},lit){
  const [x,y]=iso(a,b),n=sign<0?b:a
  c.save();c.translate(x+sign*30,y-15)
  c.transform(1,sign*.5,0,1,0,0)
  const end=sign*31 // the end one can see: of a line along y the lower left one, along x the lower right one
  const back=(h,d)=>{path([[-30,-h],[-30+d*sign,-h-d],[30+d*sign,-h-d],[30,-h]])} // the upper side, level and away from the floor
  const face=(h,d)=>{path([[end,2],[end,-h],[end+d*sign,-h-d],[end+d*sign,2-d]])}
  if(open){
    const h=7,top=29
    if(last){face(h,6);fill('#0b151b')}
    rect(-31,-h,62,h+2,'#0c1820');rect(-30,-h+2,60,h-2,'#22343f')
    if(lit){rect(-19,-h+2,38,3.4,'#dcfbff');glow(0,-h+4,52,18,cyan,.5)}
    back(h,6);fill('#4a5f6b');stroke('#121c21',.8)
    const post=u=>{rect(u-2,-top-3,4,top,'#0a1319');rect(u-1.3,-top-3,1.5,top,'#8ea1a8')}
    c.translate(3*sign,-3)
    for(const [z,w] of [[top,3.4],[17,2.2]]){rect(-30,-z-1,60,w+1.6,'#0a1319');rect(-30,-z-.4,60,w*.5,w>3?'#a9babf':'#70848c')}
    post(0);if(first)post(-29*sign);if(last)post(29*sign)
    c.restore();return
  }
  const h=lit?40:32
  if(last){face(h,7);fill('#0b151b');stroke('#31454f',.7)}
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
  back(h,7);fill('#425663');stroke('#121c21',1)
  c.restore()
}
function buildFloor(g,bounds,edit,quick){
  const layer=document.createElement('canvas')
  const {left,top,w,h}=bounds
  const res=Math.min(quick?.6:1.65,(quick?1200:3100)/w)
  layer.width=Math.ceil(w*res);layer.height=Math.ceil(h*res)
  c=layer.getContext('2d')
  c.scale(res,res);c.translate(-left,-top)
  const rng=random(12)
  const list=g.objects.slice().sort((a,b)=>a.x+a.y-b.x-b.y)
  g.level.rows.forEach((r,j)=>[...r].forEach((_,i)=>{if(gap(g.level,i,j))glow(...iso(i,j),118,60,'#01070b',1,'source-over')}))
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
      if(sign===1?gap(g.level,p.x+1,p.y):gap(g.level,p.x,p.y+1)){ // down there no light arrives
        const f=c.createLinearGradient(0,6,0,62);f.addColorStop(0,'#01070b00');f.addColorStop(1,'#01070bf0');rect(-30,2,60,72,f)
      }
      c.restore()
    }
  }
  const own=p=>g.level.still?random(p.y*97+p.x+12):rng // with a room that shows only later both pictures need the same plates
  for(const p of list)tile(g,p,own(p))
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
    if(stone.includes(p.t)&&p.t!=='Y'){
      path([[x-61,y],[x,y-32],[x+61,y],[x+35,y+42],[x-24,y+61],[x-83,y+30]])
      fill('#01091265')
      glow(x-6,y+12,112,65,'#000611',.98,'source-over')
    }
    for(const sign of [-1,1]){
      if(at(g.level,p.x-(sign===-1?1:0),p.y-(sign===1?1:0))!==' ')continue
      const lit=lamp(p)
      glow(x+sign*30,y-12,96,39,'#010913',.85,'source-over')
      if(lit)lights.push([x+sign*24,y-6])
    }
  }
  for(const p of list){
    if(p.x%5||p.y%5)continue
    const [x,y]=iso(p.x,p.y)
    glow(x,y,245,156,'#000a17',.57,'source-over')
  }
  // Oil, rust and dust lie across the plates, squashed into the plane of the floor.
  const lay=(what,size,a,mode,ox=0)=>{
    c.save();c.globalCompositeOperation=mode;c.globalAlpha=a
    c.scale(1,.5);c.translate(ox,ox*.6);const p=c.createPattern(what,'repeat')
    c.scale(size,size);c.fillStyle=p;c.fillRect((left-ox)/size-2,(top*2-ox*.6)/size-2,w/size+4,h*2/size+4);c.restore()
  }
  lay(spill[0],3.4,.5,'source-over');lay(spill[2],1.9,.16,'source-over',310);lay(spill[1],3.9,.26,'screen',140)
  for(const p of list){ // drifts of dust where nobody walks: along walls and boxes
    if(stone.includes(p.t))continue
    const rng=own(p)
    for(const [dx,dy] of dirs){
      const t=at(g.level,p.x+dx,p.y+dy)
      if(!stone.includes(t)&&!(t===' '&&dx+dy<0))continue
      const [x,y]=iso(p.x+dx*.44,p.y+dy*.44)
      glow(x+rng()*20-10,y+rng()*10-5,34+rng()*26,15+rng()*9,'#8aa09c',.09+rng()*.1,'source-over')
    }
  }
  for(const [x,y] of lights){
    glow(x,y,160,103,'#6ccaff',.33)
    glow(x,y,67,46,'#69caff',.3)
  }
  c.restore()
  if(!quick)puddles(g,bounds,list,lights)
  const {stands={},wrecks=[],table=[]}=edit?{}:props(g.level),low=new Set([...Object.values(stands).flat(),...wrecks,table].map(String))
  for(const e of edges(g.level).sort((a,b)=>a.x+a.y-b.x-b.y))if(!stone.includes(at(g.level,e.x,e.y))||at(g.level,e.x,e.y)==='Y'||low.has(e.x+','+e.y))rim(e, // nothing of it is to be seen behind a block
   lamp({...e,t:at(g.level,e.x,e.y)}))
  if(edit){
    for(let y=0;y<g.level.rows.length;y++)for(let x=0;x<g.level.rows[y].length;x++)
      diamond(...iso(x,y),59,'#5daacd12','#b2efff46',1)
  }
  return layer
}
// Standing water: dark, with a hard edge, and it mirrors the lamps on the wall.
function puddles(g,{left,top,w,h},list,lights){
  const k=.75,wet=sheet(w*k,h*k),x=wet.getContext('2d'),main=c
  x.scale(k,k);x.translate(-left,-top)
  x.save();x.scale(3.1,1.55);x.fillStyle=x.createPattern(spill[3],'repeat');x.fillRect(left/3.1-2,top/1.55-2,w/3.1+4,h/1.55+4);x.restore()
  x.globalCompositeOperation='destination-in';x.beginPath()
  for(const p of list){
    if('#BETDPGFk*OI=^YVh<>vuQRMUK'.includes(p.t))continue
    const [a,b]=iso(p.x,p.y)
    x.moveTo(a-60.5,b);x.lineTo(a,b-30.5);x.lineTo(a+60.5,b);x.lineTo(a,b+30.5);x.closePath()
  }
  x.fill()
  x.globalCompositeOperation='source-in';x.fillStyle='#0b2029';x.fillRect(left,top,w,h)
  x.globalCompositeOperation='source-atop'
  c=x
  const f=x.createLinearGradient(left,top+h,left+w,top);f.addColorStop(0,'#0f2c3700');f.addColorStop(1,'#3f8494')
  x.globalAlpha=.6;rect(left,top,w,h,f);x.globalAlpha=1
  for(const [a,b] of lights){glow(a,b+52,30,120,'#9fe9ff',.85,'source-atop');glow(a,b+40,150,90,'#4aa9c4',.5,'source-atop')}
  for(const p of list)if(stone.includes(p.t)){const [a,b]=iso(p.x,p.y);glow(a,b+46,72,40,'#02080b',.9,'source-atop')}
  c=main
  c.globalAlpha=.62;c.drawImage(wet,left,top,w,h);c.globalAlpha=1
}
// The light of a guard is an old work lamp (chosen from drafts): it lies on the floor, so that joints, grates and rivets stand out of the
// red, glows in the middle, and dust shows in the air. Everybody sees it, also who does not see red: it is much brighter than the floor
// around it. What lies on the floor inside the outline is exactly what the guard sees (`ray`, `spread`).
const specks=(()=>{const r=random(7);return Array.from({length:600},()=>({x:r()*12,y:r()*12,z:r()*46,r:.5+1.3*r()**3,turn:r()*tau,v:.3+r()}))})()
function shades(x,y,r,...stops){const f=c.createRadialGradient(x,y,0,x,y,r);for(const [k,color] of stops)f.addColorStop(k,color);return f}
function beam(g,p){
  p=napping(g,p)
  const last=p.asleep?1-(g.tick-p.asleep)/20:1 // the cone dies away with the red light
  if(last<=0||tied(g,p))return
  const pts=[],[x,y]=iso(p.cx,p.cy)
  for(let i=-32;i<=32;i++){
    const a=p.angle+i*spread/32,d=ray(g,p,a)
    pts.push(iso(p.cx+cos(a)*d,p.cy+sin(a)*d))
  }
  return {p,last,x,y,pts,area:[[x,y],...pts]}
}
// First the floor. Switches, lures and live floor come after it: they shine by themselves and have to be read in the light too.
function onFloor({p,last,x,y,area}){
  const far=p.range*85,us=area.map(q=>q[0]-x),vs=area.map(q=>(q[1]-y)*2),l=Math.min(...us),o=Math.min(...vs),box=[l,o,Math.max(...us)-l,Math.max(...vs)-o] // no larger than needed, blending is expensive
  const wash=(how,a,...stops)=>{c.save();c.globalCompositeOperation=how;c.globalAlpha=a*last;c.translate(x,y);c.scale(1,.5);c.fillStyle=shades(0,0,far,...stops);c.fillRect(...box);c.restore()}
  const pool=(size,color,a)=>{ // the middle of the beam, lying on the floor
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a*last;c.translate(...iso(p.cx+cos(p.angle)*p.range*.5,p.cy+sin(p.angle)*p.range*.5))
    c.transform(60,30,-60,30,0,0);c.rotate(p.angle);c.scale(p.range*.56*size,.85*size);c.fillStyle=shades(0,0,1,[0,color],[.55,color+'70'],[1,color+'00']);c.fillRect(-1,-1,2,2);c.restore()
  }
  c.save();path(area);c.clip()
  wash('multiply',.95,[0,'#ff7a5c'],[.5,'#ff5a44'],[1,'#f04434']) // red light leaves nothing of the blue
  wash('color-dodge',1,[0,'#dc8c6c'],[.3,'#cf7050'],[.62,'#c65a40'],[1,'#b84a34']) // and brings out the relief
  wash('lighter',1,[0,'#e0341e28'],[1,'#d0301c20']) // also where the floor is black
  pool(1,'#ff4c28',.34);pool(.6,'#ff9a66',.26)
  c.restore()
}
// Then the edge and the air above it, over everything that lies there.
function vision(g,b,light,t,dusty,hold){ // hold: this one has just caught somebody
  if(!light){if(tied(g,b))gaze(g,b);return}
  const {p,last,x,y,pts,area}=light,[u,v]=eyeline(b)
  c.save();c.lineJoin='round';c.globalCompositeOperation='lighter'
  c.save();path(area);c.clip();c.globalAlpha=last;path(area);fill('#d0301c26')
  c.globalAlpha=.08*last;for(const k of [32,24,16,9,3]){path(area);stroke('#ff6038',k)} // brighter towards the edge, and only inside of it
  const wary=g.wary>0,beat=wary?1+.25*sin(g.tick/9):1 // they know somebody is here: a hard bright edge
  c.globalAlpha=(wary?.55:.3)*last;line(pts,'#ffb391',(wary?9:4.5)*beat);c.globalAlpha=(wary?1:.75)*last;line(pts,'#ffe2d2',(wary?4:1.8)*beat)
  c.restore()
  c.globalAlpha=.8*last
  path([[u,v],...pts]);fill(shades(u,v,p.range*62,[0,'#ffb394'],[.1,'#ff6a48cc'],[.4,'#ff3a2850'],[1,'#ff2a1c00'])) // the air between the lens and the floor
  if(dusty)for(const m of specks){ // dust stays in the room and is only seen while the light is on it
    const near=(d,at)=>((d-at)%12+18)%12-6,still=quiet.matches,a=near(m.x+(still?0:t*.05*m.v),p.cx),b=near(m.y+(still?0:t*.03*sin(m.turn)),p.cy),d=Math.hypot(a,b)
    if(d>p.range||d<.35)continue
    const q=Math.atan2(b,a)-p.angle,turn=Math.atan2(sin(q),cos(q)),seen=still?.7:.45+.55*sin(t*m.v*1.7+m.turn)
    if(seen<=0||Math.abs(turn)>spread*.97||d>ray(g,p,p.angle+turn))continue
    const [X,Y]=iso(p.cx+a,p.cy+b)
    c.globalAlpha=seen*last*(1-.5*d/p.range);c.beginPath();c.arc(X,Y-m.z*(1-.55*d/p.range),m.r,0,tau);fill('#ffd9c4')
  }
  if(hold){
    const t=hold.t,k=soft(since(t,0,.09))*(quiet.matches?1:1+.8*(1-since(t,.09,.3)))
    const f=shades(x,y,330,[0,'#ff6a4a'],[.7,'#ff302a99'],[1,'#ff302a66'])
    c.globalAlpha=.42*k;path(area);fill(f);c.globalAlpha=Math.min(1,.8*k);path(area);stroke('#ff9a86',2.4)
    c.globalAlpha=1;flare(u,v,red,1.5*k)
  }
  c.restore()
  return area
}
// Two that look at each other: no cone any more, only a narrow line from eye to eye, drawn once for both.
function gaze(g,p){
  const o=p.tie.to;if(g.guards.indexOf(p)>g.guards.indexOf(o))return
  const [a,b]=[p,o].map(q=>iso(q.cx,q.cy)),t=g.tick/60
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round'
  line([a,b],'#ff9a8a18',34);line([a,b],'#ffb8a830',16);c.restore()
}
// Calculate once, before the floor is drawn. The beam starts at the rendered
// lens. The far edge always follows the exact simulation angle and ray lengths.
const optics=new WeakMap()
function guardPose(g,b,t){
  const kind=sort(b),box=kind==='kette',up=b.kin?pricked(g,b):0
  let model=box?'kopf':kind
  const angle=b.angle-Math.PI/4
  const coarse=guardFrame(angle,16)
  if(b.back&&loaded('modulauf'+coarse.index))model='modulauf'
  else if(!b.back&&up>.4&&loaded('modulhoch'+coarse.index))model='modulhoch'
  const count=box?48:!loaded('pose'+model)?16:kind==='rund'?48:32
  let frame=count===16?coarse:guardFrame(angle,count)
  if(model==='modulauf'&&count===32&&frame.extra>=0){
    // Only the back half of the open housing exists.
    if(frame.extra<3||frame.extra>12)frame=coarse
    else frame.extra-=3
  }
  const bob=box||quiet.matches?0:3.2*sin(t*(kind==='modul'?2.15:2.4)+b.x+b.y*1.7)
  const j=box&&!quiet.matches?-jerk(b):0
  const warm=b.cold&&!b.asleep?thawed(g,b):0
  const shake=b.cold&&warm<.5?1.3*sin(t*47+b.cx)*(.55+.45*sin(t*2.3+b.cy)):0
  const dx=j*(b.dx-b.dy)+shake,dy=j*(b.dx+b.dy)*.5
  const [x,y]=iso(b.cx,b.cy)
  const eye=lens(b,x+dx,y-15+bob+dy,frame.a)
  return {...frame,model,bob,dx,dy,warm,up,eye,focus:g.alarm&&b===g.seer?clamp(g.alarm/limit(g),0,1):0}
}
const eyeline=b=>optics.get(b).eye
function glances(g,t){
  for(const p of g.guards)if(tied(g,p)&&g.guards.indexOf(p)<g.guards.indexOf(p.tie.to)){
    const [a,b]=[eyeline(p),eyeline(p.tie.to)],now=1-since(g.tick-p.tie.from,40,30),n=Math.max(2,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/26))
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round'
    line([a,b],'#ff4a3a55',11+16*now);line([a,b],'#ffc9b8',3.2+3*now)
    for(let i=0;i<n;i++)for(const k of [((i+t*1.6)/n)%1,1-((i+.5+t*1.6)/n)%1]){const x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;glow(x,y,9,8,'#ffe6da',.8)}
    glow(...a,34+40*now,30+30*now,red,.8);glow(...b,34+40*now,30+30*now,red,.8);c.restore()
  }
}
function core(x,y,t){
  const z=y-39+4*sin(t*2.7+x)
  glow(x,y,96,46,'#ffa311',.42)
  oval(x,y,20,10,'#602e13a8');led('o',x,y,20,gold,Math.round(x/60),t)
  oval(x,y,12,6,'#ffb22768','#ffec93',1)
  glow(x,z,70,73,'#ff9105',.48)
  glow(x,z,25,55,'#ffbb12',.54)
  // Six faces turn around the vertical axis. The near edges catch the light
  // one after the other while the gold silhouette stays legible at phone scale.
  const a=[x,z-23],tip=[x,z+19],angle=quiet.matches?0:t*.83+x*.02
  const rim=i=>[x+16*cos(angle+i*tau/6),z-3+6*sin(angle+i*tau/6)]
  const faces=[]
  for(let i=0;i<6;i++)faces.push({i,depth:sin(angle+(i+.5)*tau/6)})
  faces.sort((u,v)=>u.depth-v.depth)
  for(const {i,depth} of faces){
    const l=rim(i),r=rim(i+1),light=clamp(.52-.5*cos(angle+(i+.5)*tau/6),0,1)
    path([a,l,r]);fill('rgb(255,'+Math.round(171+71*light)+','+Math.round(19+122*light)+')')
    path([tip,l,r]);fill('rgb(255,'+Math.round(99+76*light)+',12)')
    if(depth>0)line([a,l,tip,r,a],'#fff4b1bf',1.15)
  }
  flare(x,z-21,gold,.52)
  for(let j=0;j<5;j++)rect(x+sin(j*3.5+x)*21,z+31-((t*19+j*9)%47),1.6,2,'#fff78e')
}
// The key core: the same crystal, held by a thick grey ring. It opens yellow gates and is no loot.
function ring(x,y,r,back){
  c.beginPath();c.ellipse(x,y,r,r*.44,0,back?Math.PI:0,back?tau:Math.PI)
  stroke('#1a242a',8);stroke('#8d9ba3',5.6);c.save();c.translate(0,-1.4);stroke('#d9e3e6',1.4);c.restore()
}
function keycore(x,y,t,k=1){
  c.save();c.translate(x,y);c.scale(k,k)
  glow(0,0,64,60,yellow,.55)
  ring(0,1,24,true)
  path([[0,-21],[13,-2],[3,2]]);fill('#ffe27a')
  path([[0,-21],[-13,-2],[3,2]]);fill('#fffbe0')
  path([[-13,-2],[3,2],[0,18]]);fill('#ffd23c')
  path([[13,-2],[3,2],[0,18]]);fill('#e89c14')
  path([[0,-21],[13,-2],[0,18],[-13,-2]]);stroke('#fff7cf',1.2)
  ring(0,1,24,false)
  for(const a of [.25,.75])oval(24*cos(a*Math.PI),1+10.6*sin(a*Math.PI),2.6,2.6,'#2b363c')
  c.restore()
}
// Where the sign of a socket stands: in front, or where nothing high that is nearer to the eye would hide it.
function free(g,p){
  const [x,y]=iso(p.x,p.y),near=g.objects.filter(o=>'#BGDPOI=^Y<>vuQR'.includes(o.t)&&Math.abs(o.x-p.x)<4&&Math.abs(o.y-p.y)<4).map(o=>iso(o.x,o.y))
  const hidden=([a,b])=>near.some(([u,v])=>v>b-4&&Math.abs(u-a)<70&&b>v-104)
  const all=[[0,27],[53,2],[-53,2],[0,-36]].map(([a,b])=>[x+a,y+b])
  return all.find(q=>!hidden(q))||all[0]
}
// The socket: a low stand with a ring of steel. Empty it is a dark hole, filled the core stands in it.
function socket(g,p,x,y,t){
  const full=g.plugged.has(p.y*32+p.x),ask=!full&&g.keys>0
  glow(x,y,80,42,'#000308',.8,'source-over')
  oval(x,y+5,44,22,'#0a1317');oval(x,y,44,22,'#26353d','#5c6d75',2)
  for(let i=0;i<8;i++)oval(x+37*cos(i*tau/8+.2),y+18.4*sin(i*tau/8+.2),1.9,1.3,'#0b1418')
  oval(x,y-3,27,13.5,'#3a4a52','#97a6ad',4);oval(x,y-2,21,10,'#04090c')
  if(full||ask)led('o',x,y,36,yellow,p.x+p.y,t,full?1.2:.55+.45*sin(t*4))
  if(full){glow(x,y,110,60,yellow,.4);keycore(x,y-24,t,1.15)}
  const all=marks(g)
  if(all.length>1)sign(...free(g,p),all.indexOf(p.y*32+p.x),full,7.5)
}
// A cable on the floor joins every socket with its gate. With the core in it, light runs along.
const lanes=new WeakMap()
function lane(g){ // the shortest way over the floor, fields only
  if(lanes.has(g.level))return lanes.get(g.level)
  const out=[],done=new Set(),sockets=marks(g)
  for(const p of g.objects){
    if(!'GITJ'.includes(p.t)||p.t==='T'&&!g.cables.has(p.y*32+p.x)||done.has(p.y*32+p.x))continue
    const gate=[p]
    for(const a of gate)for(const b of g.objects)if(b.t===p.t&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1&&!gate.includes(b))gate.push(b)
    for(const a of gate)done.add(a.y*32+a.x)
    for(const from of sources(g,p.y*32+p.x))if(from!==undefined){
    const seen=new Set([from]),todo=[[{x:from%32,y:from>>5}]]
    for(const way of todo){
      const a=way.at(-1)
      if(gate.some(b=>b.x===a.x&&b.y===a.y)){out.push({from,nr:sockets.indexOf(from),way:way.map(q=>iso(q.x,q.y))});break}
      for(const [dx,dy] of dirs){
        const x=a.x+dx,y=a.y+dy,k=y*32+x
        if(seen.has(k)||' #BO=^VY<>vuQRK'.includes(at(g.level,x,y))||at(g.level,x,y)==='I'&&!gate.some(b=>b.x===x&&b.y===y))continue
        seen.add(k);todo.push([...way,{x,y}])
      }
    }
    }
  }
  lanes.set(g.level,out)
  return out
}
// Several sockets: each has a sign of its own, and its gates carry the same. Cables that share a corridor lie side by side.
const marks=g=>g.marks??=g.objects.filter(o=>o.t==='F'||'MU'.includes(o.t)&&[...g.cables.keys()].some(k=>sources(g,k).includes(o.y*32+o.x))).map(o=>o.y*32+o.x)
function wires(g,t,tell){
  const all=lane(g),n=Math.max(...all.map(l=>l.nr),0),turn=tell&&n?Math.floor(t/2.4)%(n+1):-1,by=!tell&&g.keys&&marks(g).find(k=>Math.hypot(k%32-g.player.x,(k>>5)-g.player.y)<.7)
  for(const {from,nr,way} of all){
    const on=g.plugged.has(from),pts=way.map(([x,y])=>[x,y+6+(nr-n/2)*10]),call=!on&&(turn===nr||by===from)
    c.save();c.lineJoin='round';c.lineCap='round'
    line(pts.map(([x,y])=>[x,y+3]),'#00000090',9);line(pts,'#10191d',8);line(pts,on?'#6d5a22':'#3c4a50',4.4);line(pts.map(([x,y])=>[x,y-1.4]),'#8fa0a640',1.2)
    if(on||call){
      c.globalCompositeOperation='lighter';c.globalAlpha=on?.55:.3;line(pts,yellow,2.4);c.globalAlpha=on?1:.8
      c.setLineDash([10,56]);c.lineDashOffset=-t*95;line(pts,'#fff3b8',3.4)
    }
    c.restore()
  }
}
// Circle, triangle, square, cross ...: painted on enamel, bright while the core is in.
let signs=[] // where signs were drawn in this picture, the haze leaves them free
function sign(x,y,k,on,r=9){
  r=Math.max(r,8/zoomed-4.5) // about 15 pixels on the screen, also in the overview of a phone
  signs.push([x,y,r])
  c.beginPath();c.roundRect(x-r-5,y-r-4,2*r+10,2*r+8,4);fill('#0c171cf0');stroke(on?yellow:'#76868d',1.8)
  const col=on?yellow:'#d9e2df';c.lineJoin='round'
  if(on)glow(x,y,30,26,yellow,.55)
  if(k%5===0)oval(x,y,r*.72,r*.72,null,col,3.2)
  else if(k%5===1){path([[x,y-r*.85],[x+r*.9,y+r*.7],[x-r*.9,y+r*.7]]);fill(col)}
  else if(k%5===2)rect(x-r*.72,y-r*.72,r*1.44,r*1.44,col)
  else if(k%5===3){line([[x-r*.7,y-r*.7],[x+r*.7,y+r*.7]],col,3.4);line([[x+r*.7,y-r*.7],[x-r*.7,y+r*.7]],col,3.4)}
  else{path([[x,y-r],[x+r*.8,y],[x,y+r],[x-r*.8,y]]);stroke(col,3)}
  c.lineJoin='miter'
}
// Only transitions between two observed states move. Entering a level or a replay
// with an already open door never plays the opening animation.
const travel=new WeakMap()
function strokeOf(p,on,t,duration){
  let s=travel.get(p)
  if(!s||quiet.matches||t<s.start){
    s={on,start:t-duration,from:+on}
    travel.set(p,s)
  }
  const value=s.from+(+s.on-s.from)*soft(since(t,s.start,duration))
  if(s.on!==on){
    s.from=value;s.on=on;s.start=t
  }
  return quiet.matches?+on:value
}
// A gate stands across its passage: between walls left and right, or before and behind.
function gate(g,p,x,y,t){
  const exit=p.t==='E',open=exit?g.taken.size===g.total&&!pull.shut:!solid(g,p.x,p.y),color=exit?green:p.t==='P'?violet:p.t==='G'?yellow:'#42beff'
  const wall=(a,b)=>' #BDPGOI=^Y<>vuQR'.includes(at(g.level,p.x+a,p.y+b))
  const side=exit||wall(1,0)+wall(-1,0)>=wall(0,1)+wall(0,-1)?'x':'y'
  if(exit){x+=24;y-=12}
  glow(x,y,open?105:92,open?66:54,color,open?.42:.34)
  const rise=strokeOf(p,open,t,.22),step=loaded('posetor')?Math.round(rise*7):open?7:0
  if(step>0&&step<7){
    poseSprite('tor','DPEG'.indexOf(p.t)*12+(side==='y'?6:0)+step-1,x,y)
    glow(x,y-7-rise*64,34,11,color,.35)
  }else sprite('tor'+p.t+(step===7?1:0)+side,x,y)
  if(open)glow(x,y-42,46,62,color,.16+.03*sin(t*2+x))
  if(p.t==='G'){ // the middle field of a gate carries the sign of its socket
    const all=marks(g),is=(d,q=p)=>at(g.level,q.x+(side==='x'?d:0),q.y+(side==='y'?d:0))==='G'
    let a=0,b=0;while(is(-a-1))a++;while(is(b+1))b++
    if(all.length>1&&a===Math.ceil((a+b)/2))sources(g,p.y*32+p.x).forEach((k,i,from)=>sign(x+(side==='x'?14:-14)+(i-(from.length-1)/2)*(2*Math.max(9,8/zoomed-4.5)+16),y-88,all.indexOf(k),g.plugged.has(k)))
  }
  if(p.t==='D'&&!open){ // one lamp for each switch
    const tie=g.ties?.get(p.y*32+p.x),all=tie===undefined?shared(g):[0],lit=tie===undefined?all.filter(o=>g.switches.has(o.y*32+o.x)).length:+g.switches.has(tie)
    for(let i=0;i<all.length;i++){
      const a=x+(i-(all.length-1)/2)*17,b=y-113,on=i<lit
      oval(a,b,6.5,6.5,'#071318',on?green:'#7f949c',1.8)
      if(on){oval(a,b,3.4,3.4,green);glow(a,b,20,20,green,.6)}
    }
  }
}
function pad(g,p,x,y,time){
  const key=p.y*32+p.x
  const seed=p.x*5+p.y*11
  if(p.t==='H'){ // no lamp here: a dark corner, marked with worn paint
    glow(x,y,122,66,'#000308',1,'source-over');glow(x,y,96,50,'#000308',.9,'source-over')
    c.save();c.translate(x,y);c.transform(1,.5,-1,.5,0,0);c.globalAlpha=.5
    c.setLineDash([9,3,14,5]);for(const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]])line([[a*36,b*20],[a*36,b*36],[a*20,b*36]],'#b9c8c6',2.6);c.setLineDash([])
    c.restore();c.save();c.translate(x,y);c.scale(1,.62);c.globalAlpha=.6 // a closed eye
    c.beginPath();c.arc(0,-13,24,.18*Math.PI,.82*Math.PI);stroke('#c3d2cf',3)
    for(const a of [.24,.37,.5,.63,.76])line([[24*cos(a*Math.PI),-13+24*sin(a*Math.PI)],[33*cos(a*Math.PI),-13+33*sin(a*Math.PI)]],'#c3d2cf',2.6)
    c.restore()
  }
  if(p.t==='L'){
    const active=g.lure?.until>g.tick&&g.lure.x===p.x&&g.lure.y===p.y
    const col=active?gold:g.lures.has(key)?'#78909a':'#ff8461'
    diamond(x,y,45,'#161e2c');led('d',x,y,45,col,seed,time)
    for(const i of [1,2,3])led('o',x,y,i*9,col,seed+i,time,active?1:.75)
    if(active){
      for(let i=0;i<2;i++){
        const n=(time*1.6+i*.5)%1
        oval(x,y,120*n,60*n,null,col+Math.floor(255*(1-n)).toString(16).padStart(2,'0'),2)
      }
      if(g.two){ // how long it still calls, then it can be used again
        const left=(g.lure.until-g.tick)/(g.lure.until-g.lure.start)
        c.beginPath();c.ellipse(x,y,56,28,0,-Math.PI/2,-Math.PI/2+tau*left);stroke('#2a1c08',8);c.beginPath();c.ellipse(x,y,56,28,0,-Math.PI/2,-Math.PI/2+tau*left);stroke(gold,4)
      }
    }else if(g.two&&g.lure?.x===p.x&&g.lure.y===p.y&&g.tick-g.lure.until<60){ // ready again
      const n=(g.tick-g.lure.until)/60
      glow(x,y,95,52,'#ff8461',.8*(1-n));oval(x,y,45+40*n,22+20*n,null,'#ffb39b'+Math.floor(255*(1-n)).toString(16).padStart(2,'0'),3)
    }
  }
  if(p.t==='T'){
    const n=trap(g,p),hot=n<88,off=dead(g,p) // off: no current at all, no light in it
    const color=off?'#3d4c52':hot?red:n>176?gold:'#74949f'
    diamond(x,y,52,'#17262b');if(off)path([[x,y-25.5],[x+51,y],[x,y+25.5],[x-51,y]]),stroke('#2c3a40',3);else led('d',x,y,51,color,seed,time,hot?1.2:.8)
    for(let i=-2;i<=2;i++){
      const a=i*10
      line([[x+a-23,y+(a+23)/2],[x+a+23,y+(a-23)/2]],color,hot?3:1.6)
      if(hot)flare(x+a-23,y+(a+23)/2,red,.41)
    }
    if(!off)glow(x,y,82,42,color,hot?.6:.15)
    if(hot&&!quiet.matches&&n%37<7){
      const a=10*((seed+Math.floor(n/37))%4-2),b=14*sin(seed+n*.32)
      const u=x+a+b,v=y+(a-b)/2
      line([[u,v],[u+5,v-3],[u+4,v+2],[u+10,v+5]],'#ffd4b9',1.45)
      glow(u+5,v,15,12,'#ffb998',.45)
    }
    if(g.since&&g.cables.has(key)){ // the middle of it carries the sign of its socket, like a gate
      const from=g.cables.get(key),all=marks(g),mine=[...g.cables].filter(([k,f])=>f===from&&at(g.level,k%32,k>>5)==='T').map(([k])=>k).sort((a,b)=>a-b)
      if(all.length>1&&mine[mine.length>>1]===key)sign(x,y+20,all.indexOf(from),!off,8)
    }
  }
  if(p.t==='J'){ // a charging point: a plate with two contacts, and the signs of the sockets that feed it
    const from=sources(g,key),on=from.some(k=>g.plugged.has(k)),all=marks(g)
    diamond(x,y,50,'#141d22');path([[x,y-25],[x+50,y],[x,y+25],[x-50,y]]);stroke(on?'#8a7426':'#3c4a50',3)
    oval(x,y,33,16.5,'#0a1114',on?yellow:'#5d6c70',3);for(const s of [-1,1])rect(x+s*11-3,y-4+s*3,6,8,on?'#fff3b8':'#8fa0a6')
    if(on){led('o',x,y,40,yellow,seed,time,.8+.2*sin(time*2.2));glow(x,y,95,48,yellow,.35)}
    if(all.length>1)from.forEach((k,i)=>sign(x-34+i*28,y+32+i*14,all.indexOf(k),g.plugged.has(k),7.5))
  }
  if(p.t==='C'&&!g.cape?.found){ // her ring lies on the floor without her: six pieces, and now and then one of them is not there either. It is cloaked
    oval(x,y,50,25,'#06121ab8');glow(x,y,95,52,cyan,.5);led('o',x,y,43,cyan,3,time,.3)
    c.save();c.beginPath();for(let j=0;j<6;j++)if(sin(time*1.1+j*2.1)>-.35){const a=(j/6-.25)*tau+.09;c.moveTo(x,y);c.ellipse(x,y,86,43,0,a,a+tau/6-.18);c.closePath()}
    c.clip();led('o',x,y,43,cyan,3,time,1.1);led('o',x,y,43,cyan,3,time,1);c.restore()
    for(let i=0;i<9;i++){const a=i*2.4+seed,r=.35+.6*scatter(seed+i);oval(x+43*r*cos(a),y+21*r*sin(a),2.2,1.3,'#dff1f7')}
  }
  if('AN'.includes(p.t)){
    const col=p.t==='N'?violet:g.switches.has(key)?green:'#48acff'
    glow(x,y,75,40,col,.4)
    diamond(x,y,45,'#0e222f');led('d',x,y,45,col,seed,time)
    if(p.t==='A'){
      const press=strokeOf(p,g.switches.has(key),time,.16),z=y-6+6*press
      oval(x,y+1,23,12,'#030e16')
      oval(x,z,21,11,'#172936');oval(x,z,21,11,col+'38');led('o',x,z,21,col,seed+2,time,1.2)
      oval(x,z-1,9,5,col)
      if(press>0&&press<1)glow(x,y,48,25,col,.45*sin(press*Math.PI))
    }else{
      // Digits are only to be read while a drone stands there, and never while the gate asks for them. A sign that was read gets a tick.
      // Three signs with one digit each: the dots say which place it has. Digits that only glow while somebody stands there.
      const kind=digits(g.level),i=kind==='each'?g.objects.filter(o=>o.t==='N').findIndex(o=>o.x===p.x&&o.y===p.y):-1
      const on=kind&&!g.pinPrompt&&[g.player,g.other?.drone].some(d=>d&&Math.round(d.x)===p.x&&Math.round(d.y)===p.y)
      const w=kind==='held'?26:19
      rect(x-w,y-38,2*w,kind==='each'?42:34,'#130d20');rect(x-w+1,y-37,2*w-2,kind==='each'?40:31,col+(kind==='held'&&!on||i>=0&&!on&&g.known.has(i)?'38':'70'))
      if(on)glow(x,y-20,90,60,col,.9)
      label(i>=0?on&&g.known.has(i)?g.pin[i]:g.known.has(i)?'✓':'?':on?g.pin:kind==='held'?'···':g.blank?'– – –':'?',x,y-12,on?22:26,'white')
      if(i>=0)for(let n=0;n<3;n++)oval(x+(n-1)*10,y-3,3,3,n===i?'white':'#ffffff45')
    }
  }
}
// The ring under the drone shows the charge of the cloak. 1: full, 0 and below: dark. It begins to light up again a
// moment after the core was taken, when the core has arrived.
let ring6=1,flying=[],seized=null // cores on their way from the floor, and the drone that was just caught
export function settle(ring=1){const was=ring6;flying=[];ring6=ring;return was} // another game is drawn now (help.js): nothing of the last one goes on
function charging(g,dt){
  const ready=!g.cloak&&(g.level.cloak===false||g.cape&&!g.cape.found||(g.rules>2?g.charge:!g.cool))
  ring6=ready?Math.min(1,ring6+dt/.4):-.5
}
// A wedge on the floor in front of her: coming towards the camera her left is on the right. In front of her body it is drawn
// after everything else, so that no gate hides it.
// The keys of the keyboard, lying in the plane of the floor and floating a little above it: so each arrow points where it leads.
// Up is golden, to have one to go by. A way that is shut is only hinted at.
const SIGNS=[['→','D'],['↓','S'],['←','A'],['↑','W']]
function keycaps(g,{letters,k,open},time){
  const p=g.player,r=.27
  for(const d of [3,2,0,1]){
    const [dx,dy]=dirs[d],[x,y]=iso(p.x+dx*.95,p.y+dy*.95),up=16+2.5*sin(time*2.2),free=open[d]
    const plate=(high,r)=>{c.save();c.translate(x,y-high);c.transform(60,30,-60,30,0,0);c.beginPath();c.roundRect(-r,-r,2*r,2*r,.09);c.restore()}
    c.save();c.globalAlpha=k*(free?1:.28)
    plate(0,r*.95);fill('#00060b80')
    plate(up-6,r);fill(d===3?'#8a5a10':'#5c717f')
    plate(up,r);fill(d===3?gold:'#dfe9ef')
    c.translate(x,y-up);c.transform(60,30,-60,30,0,0);c.fillStyle=c.strokeStyle='#0a141c'
    if(letters){c.font='800 .4px Barlow,sans-serif';c.textAlign='center';c.textBaseline='middle';c.scale(.01,.01);c.font='800 38px Barlow,sans-serif';c.fillText(SIGNS[d][1],0,2)}
    else{c.rotate(d*Math.PI/2);c.lineWidth=.065;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(-.13,0);c.lineTo(.13,0);c.moveTo(.02,-.11);c.lineTo(.13,0);c.lineTo(.02,.11);c.stroke()}
    c.restore()
  }
}
// A patrol: its tracks always lie along its way and run forwards or backwards, as far as it has come. Only the head on top turns. When the
// tracks start or stop the head follows a moment later (`jerk`): it is only bolted on.
const LINKS=.335 // three links of the track in the model, from one bright bar to the next: coarse enough to be seen running on a phone, werkzeug/altwache.py
const jolts=new WeakMap(),along=p=>(p.cx-p.x)*p.dx+(p.cy-p.y)*p.dy
export const tracked=p=>sort(p)==='kette'
export const rolling=p=>Math.abs(jolts.get(p)?.v||0)>.1
function jerk(p){const j=jolts.get(p);return j?clamp((j.v-j.soft)*2.4,-3.4,3.4):0}
function riding(g,dt){
  if(dt>0)for(const p of g.guards)if(sort(p)==='kette'){
    const at=along(p),j=jolts.get(p)
    if(!j||Math.abs(at-j.at)>.5){jolts.set(p,{at,v:0,soft:0});continue}
    j.v+=((at-j.at)/dt-j.v)*Math.min(1,dt*30);j.at=at;j.soft+=(j.v-j.soft)*Math.min(1,dt*7)
  }
}
function chassis(p,x,z){
  const d=dirs.findIndex(([u,v])=>u===p.dx&&v===p.dy)
  sprite('raupe'+d+'_'+(Math.floor(p.run/SIZE.kette/LINKS*12)%12+12)%12,x,z,SIZE.kette)
}
function robot(g,p,x,y,time,hero,far,edge){ // edge: her face stands at the edge of the picture and carries the alarm
  const col=hero?cyan:red
  const which=hero?'':sort(p),box=which==='kette'
  const pose=hero&&poses.get(p.drone)
  const pickup=hero&&!quiet.matches&&flying.find(f=>f.drone===p.drone&&!f.key&&f.u>.74)
  const pop=pickup?7*sin(Math.PI*since(pickup.u,.74,.92)):0
  const bob=hero?(quiet.matches?0:sin(time*(p.second?2.05:2.4)+(p.second?2:0))*3.2+pose.bob-pop-pose.hop):p.head.bob
  let z=y-15+bob-(hero&&(!riser||p.drone===riser)?lift:0)
  if(hero&&pull.k<=0&&(!riser||p.drone===riser))return // gone through the gate
  if(box){glow(x,y,74,37,'#00010a',1,'source-over');glow(x,y+2,58,28,'#00010a',.9,'source-over')} // it stands on the floor
  else glow(x,y,53-bob,24-bob*.5,'#00010a',clamp(.94+bob*.028,.6,1),'source-over')
  if(hero){
    const other=p.drone!==g.player,white=other||!g.cape?0:g.cape.rime,s=p.second?(g.tick-g.awake)/60:9 // since the empty guard woke up
    if(seized===p.drone){oval(x,y,43,21,red+'26');led('o',x,y,43,red,3,time,1.1);glow(x,y,90,58,red,.4)}
    else if(other)oval(x,y,34,17,null,cyan+'55',1.6)
    else{
      oval(x,y,43,21,cyan+'12');glow(x,y,90,58,cyan,.34)
      if(g.cloak||ring6<1){ // the ring falls into six pieces that go out one after the other, and come back like that
        const n=g.cloak?Math.ceil(6*g.cloak/cloakTime(g)):Math.max(0,Math.ceil(6*ring6)),from=g.cloak?6-n:0
        led('o',x,y,43,cyan,3,time,g.cloak?.16:.24)
        c.save();c.beginPath()
        for(let j=from;j<from+n;j++){const a=(j/6-.25)*tau+.09;c.moveTo(x,y);c.ellipse(x,y,86,43,0,a,a+tau/6-.18);c.closePath()}
        c.clip();led('o',x,y,43,cyan,3,time,1.1);led('o',x,y,43,cyan,3,time,.7);c.restore()
      }else led('o',x,y,43,cyan,3,time,1.1)
    }
    if(other)c.globalAlpha=g.other.ducked?.7:1
    else if(g.cloak||g.hidden)c.globalAlpha=.55+.45*white
    const a=pose.turn+pose.glance-Math.PI/4,i=(Math.round(a*16/tau)%16+16)%16,bright=s>1.36||s>1.2&&s<1.27
    const hop=s<2.4?-HANG*(1-since(s,1.6,.24)**2)+11*sin(Math.PI*since(s,1.84,.32)):0 // falls off the hook
    if(p.second&&s<1.6)swinging(x,y,time,1,()=>{ // the lights come on, and there is tension in her again
      sprite(bright?'zwei'+i:'haengt14',x,y-15-HANG,1.19);chain(x,y,0,!behind(g))
      if(bright)glow(x-24*sin(a),y-15-HANG-31+9*cos(a),33,19,cyan,.37*(.4+.6*cos(a)))
    })
    else{
      const k=!riser||p.drone===riser?pull.k:1,model=p.second?'zwei':'hero',base=model+i
      const hidden=!other&&g.cloak,alert=!!g.alarm&&g.watched===p.drone
      const lid=hidden?1:pose.lid
      const frame=white||s<2.5||!loaded('pose'+model)?-1:pilotFrame(a,pose.pitch,lid,!hidden&&pose.listen,alert)
      const cy=z+hop-26*(1-k)
      c.save()
      if(pose.roll||pose.shiver){c.translate(x,cy-40);c.rotate(pose.roll+pose.shiver);c.translate(-x,40-cy)}
      if(frame<0)sprite(base,x,cy,1.19*k)
      else poseSprite(model,frame,x,cy,1.19*k)
      if(white){
        c.globalAlpha=white;whitened(base,x,cy,1.19*k)
        glow(x,z-30,62,50,'#dff1f7',.25*white,'source-over')
      }
      c.restore()
      if(p.second&&s<2.5)chain(x,y,34*since(s,1.6,.9),!behind(g))
    }
    c.globalAlpha=1
    if(cos(a)>-.2&&s>=1.6)glow(x-24*sin(a),z+hop-31+9*cos(a),33,19,cyan,(g.watched===p.drone&&g.alarm?.68:pose.lid===2?.07:.37)*(.4+.6*cos(a)))
    for(let i=0,n=(other?g.other.keys||0:g.keys)-flying.filter(f=>f.key&&f.drone===p.drone).length;i<n;i++)keycore(x+54+i*28,z-40+sin(time*2.2+i)*4,time,other?.7:.85) // what she carries with her
    const h=z-97+(other?0:sin(time*3)*3)
    if(other&&far){path([[x-9,h],[x+9,h],[x,h+8]]);stroke('#a9f4ff',2)} // in the overview it has to be found too
    if(!other){
      path([[x-11,h],[x+11,h],[x,h+10]]);fill(cyan)
      glow(x,h,27,19,cyan,.44)
    }
    if(g.alarm&&g.watched===p.drone&&!(other&&edge)){
      rect(x-28,h-13,56,5,'#0d161c')
      rect(x-28,h-13,Math.min(56,g.alarm*56/limit(g)),5,red)
    }
  }else if(p.asleep||p.dock?.lid>0)sleeper(g,napping(g,p),x,y,time)
  else{
    const {model,index,extra,a,eye:[u,v],dx,dy,focus,up,warm}=p.head
    if(box)chassis(p,x,z)
    x+=dx;z+=dy
    const h=z-(which==='modul'?106:box?80:82)
    glow(x,y-3,55,31,col,(box?.3:.45)+focus*.28)
    if(p.back)rear(x,z,a)
    if(!box&&extra>=0)poseSprite(model,extra,x,z,SIZE[which])
    else sprite(model+(box?p.head.heading:index),x,z,SIZE[which])
    if(p.back)rear(x,z,a,p.back,time)
    if(p.cold)icy(p,x,z,time,warm)
    if(up){const [q,w]=spot(x,z,a,.012,-.095,.982,SIZE.modul);glow(q,w,24,24,'#ff8a2e',up*(.75+.25*sin(time*16)))}
    if(cos(a)>-.24){
      flare(u,v,col,1+focus*.36)
      if(focus)oval(u,v,8-5*focus,8-5*focus,null,'#ffefe7',1.5)
    }else glow(x,v,16,10,col,.6+focus*.35)
    if(box&&!quiet.matches){
      // A short puff from the vent between patrols, offset for each machine.
      const steam=(time+p.y*2.7+p.x)%8
      if(steam<.8&&!p.rolling){
        const [q,w]=spot(x,z,a,0,-.08,.76,SIZE.kette)
        const f=steam/.8
        glow(q+f*7,w-20*f,5+f*14,5+f*12,'#cee5ed',.24*sin(Math.PI*f))
      }
    }
    if(box){const [q,w]=spot(x,z,a,.235,-.235,.745,SIZE.kette),on=.25+.75*Math.max(0,sin(time*3+p.d));glow(q,w,17,15,col,on);oval(q,w,2.4,2,'#ffc4b8')} // a lamp on the lid: from behind it must not pass for a crate
    if(drawn(g,p)>.4){glow(x,h-6,28,24,'#ff9a2e',.7);label('?',x,h,33,'#ffc98a')} // no small core: it would seem to carry one
    else if(p.tie)0
    else if(p.kin){if(p.trip&&(g.tick<p.trip.turn||p.trip.end===Infinity)){glow(x,h-21,26,24,gold,.6);label('?',x,h-10+3*sin(time*5),40,gold)}}
    else if(g.noise&&p.look!==undefined){glow(x,h-6,24,20,yellow,.5);label('?',x,h,30,yellow)}
    else if(g.spot&&g.tick<g.spot.until&&Math.hypot(g.spot.x-p.cx,g.spot.y-p.cy)<6){glow(x,h-6,26,22,red,.55);label('?',x,h,32,'#ffd9cf')}
    else if(g.lure&&g.tick<g.lure.until&&Math.hypot(g.lure.x-p.cx,g.lure.y-p.cy)<6){glow(x,h-6,24,20,gold,.5);label('?',x,h,30,gold)}
  }
}
const heat=new WeakMap(),thawed=(g,p)=>{const k=p.cold,v=(heat.get(k)||0);const n=v+((warmed(g,p)?1:0)-v)*.02;heat.set(k,n);return n}
// ---- three models. What patrols is an old box on tracks (kette), what stands and only turns an old round one (rund), both made by
// werkzeug/altwache.py and wachen.py. The second kind (modul, wachen.py) hovers and is drawn for every guard that a level marks
// (`kind`), that has an open back or that is of the second kind in the rules too (`kin`). The model never changes what a guard does.
const sort=p=>p.kind||p.kin||p.back?'modul':p.length?'kette':'rund'
const SIZE={modul:1.19,kette:1.1,rund:1.1},LENS={modul:[.02,.345,.665],kette:[0,.44,.39],rund:[0,.41,.415]} // how far to the side, in front and up
const lens=(p,x,z,a)=>{const k=sort(p);return spot(x,z,a,...LENS[k],SIZE[k])} // where its red light is in the picture
// The second kind: ears down while nothing is the matter, up with the lamp on as soon as it has noticed something or was told. A beep
// is an arc from one head to the next; the way to a lure is drawn on the floor before it goes.
const pricked=(g,p)=>p.tie?0:p.trip?+(g.tick<p.trip.turn):p.call&&g.tick<p.call.until&&g.tick>=p.call.from-8?Math.min(1,(g.tick-p.call.from+8)/8,(p.call.until-g.tick)/12):0
const head=b=>{const [x,y]=iso(b.cx,b.cy);return [x,y-104]}
function whispers(g,t){
  for(const w of g.beeps){
    const s=(g.tick-w.at)/KIN.hop;if(s<0||s>2)continue
    const [a,b]=[head(g.guards[w.from]),head(g.guards[w.to])],col=w.red?red:gold,k=Math.min(1,s),high=30+.12*Math.hypot(a[0]-b[0],a[1]-b[1])
    const at=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-high*4*u*(1-u)]
    const pts=[];for(let u=Math.max(0,s-1);u<=k+.001;u+=.04)pts.push(at(u))
    c.save();c.globalAlpha=s>1?2-s:1
    if(pts.length>1){line(pts,'#0b141899',9);c.setLineDash([3,9]);c.lineCap='round';line(pts,col,5);c.setLineDash([]);c.lineCap='butt'}
    if(s<1){const [x,y]=at(k);glow(x,y,34,34,col,.9);oval(x,y,5,5,'#fff')}
    for(const [[x,y],n] of [[a,s],[b,s-1]])if(n>0&&n<1)oval(x,y,12+30*n,(12+30*n)*.7,null,col+Math.floor(255*(1-n)).toString(16).padStart(2,'0'),4)
    c.restore()
  }
}
function errands(g,hover,t,k=1){ // k: how strongly it is drawn, once more over the walls that hide the floor
  const way=(from,cells,stop,a)=>{
    const pts=[from,...cells].map(p=>iso(p.x,p.y));if(pts.length<2)return
    c.save();c.globalAlpha=a*k;c.lineCap='round';c.setLineDash([1,15]);c.lineDashOffset=-t*30;line(pts,'#201204',11);line(pts,gold,6);c.setLineDash([]);c.lineCap='butt'
    if(stop){const [x,y]=pts.at(-1);diamond(x,y,46,gold+'26');for(const k of [30,16])oval(x,y,k,k/2,null,gold,3)}
    c.restore()
  }
  for(const b of g.guards)if(b.trip&&!b.asleep&&!b.tie){
    const go=g.tick<b.trip.turn,left=b.trip.cells.filter(q=>q.t>g.tick&&(!go||q.t<=b.trip.there))
    way({x:b.cx,y:b.cy},left,go,go?1:.4)
  }
  // Somebody is about to call: who will come, and up to where.
  const z=g.path.at(-1),p=g.player,rings=o=>g.lure?.until>g.tick&&(!g.gaze||g.lure.x===o.x&&g.lure.y===o.y),lure=g.objects.find(o=>o.t==='L'&&!rings(o)&&(z&&z.x===o.x&&z.y===o.y||hover?.x===o.x&&hover.y===o.y||Math.hypot(o.x-p.x,o.y-p.y)<2.3))
  const best=lure&&scout(g,lure)
  if(best){
    way({x:best.b.cx,y:best.b.cy},best.trip.cells.filter(q=>q.t<=best.trip.there),true,.5+.15*sin(t*4))
    const [x,y]=iso(best.b.cx,best.b.cy);if(k===1)oval(x,y,40,20,null,gold,3)
  }
}
// ---- the empty guard: a drone without light on the hook of a crane, high above the floor. The crane (werkzeug/spuren.py) stands on
// the block behind her field. On its post hang a plate with three empty fields and the red eye that was taken off her. The fields
// fill one after the other, her eyes open, she straightens up, the hook lets go.
const HANG=42,TOP=236 // how far she hangs above the place where a drone hovers, and the pulley above the floor
const behind=g=>[[0,-1],[-1,0]].find(([a,b])=>'#B'.includes(at(g.level,g.empty.x+a,g.empty.y+b))) // where the crane stands, if there is room
const swings=t=>.032*sin(t*1.05)+.014*sin(t*1.73+1)
function swinging(x,y,t,k,draw){ // everything on the chain swings about the pulley
  c.save();c.translate(x,y-TOP);c.rotate(swings(t)*k);c.translate(-x,TOP-y);draw();c.restore()
}
const desk=(g,x,y)=>{const s=behind(g)?.[0]?-1:1;return [x+64*s,y-184]} // the plate with the fields
function link(x,y,flat){ // one link of the chain, seen from the front or from its side
  c.beginPath()
  if(flat){c.ellipse(x,y,5.4,8.4,0,0,tau);stroke('#0a1216',6.4);stroke('#8b9ba3',3.4)}
  else{c.roundRect(x-2.3,y-9,4.6,18,2.3);fill('#0a1216');rect(x-1.1,y-7.5,2.4,15,'#a9b7bd')}
}
function chain(x,y,up,away){ // away: there is no crane, it comes out of the dark
  const low=y-TOP+(away?-150:10),end=y-15-HANG-80-up;let i=0
  for(let v=end;v>low;v-=11,i++){c.globalAlpha=away?Math.min(1,(v-low)/120):1;link(x,v,i%2)}
  c.globalAlpha=1
  if(!images.haken)return load('haken',0)
  c.drawImage(images.haken,x-121.2,y-15-HANG-31.5-121.2-up,242.4,242.4)
}
// up: how far the hook has gone, 0 to 1. lamp: how bright the work lamp on her is.
function crane(g,x,y,up,full,t,call=0,lamp=1){
  const from=behind(g),s=from?.[0]?-1:1
  if(from){
    c.save();c.translate(x,y);c.scale(s,1)
    if(images.kran)c.drawImage(images.kran,30-152.73,-165.63-152.73,305.46,305.46)
    if(lamp>0){ // its light falls on her and on the floor
      const a=.85+.15*(sin(t*2.3)+sin(t*31))*.5
      c.globalCompositeOperation='lighter';c.globalAlpha=lamp*a
      const f=c.createLinearGradient(0,-222,0,6);f.addColorStop(0,'#ffe2acc0');f.addColorStop(.6,'#ffd89a50');f.addColorStop(1,'#ffd89a00')
      for(const w of [28,40,52]){c.globalAlpha=lamp*a*.45;path([[15,-225],[33,-225],[14+w,4],[4-w,4]]);fill(f)}
      c.globalAlpha=1;glow(24,-224,26,17,'#ffdf9e',.95*lamp*a);glow(24,-224,70,46,'#ffb85c',.4*lamp*a)
    }
    c.restore()
  }
  const [w,h]=desk(g,x,y),u=w+6*s,v=h+58+sin(t*.9)
  line([[u,h+20],[u,v-11]],'#0a1216',5);line([[u,h+20],[u,v-11]],'#6d7f88',2.4) // the module that was taken off her: dark, with a last glimmer
  sprite('modulteil',u,v+62,1.19);glow(u+26,v+13,24,24,red,.2+.14*Math.max(0,sin(t*1.7)))
  c.beginPath();c.roundRect(w-49,h-21,98,42,7);fill('#0c171cf7');stroke('#71848d',2.4)
  for(let i=0;i<3;i++){
    const a=w+(i-1)*29
    if(i<full){c.globalAlpha=1-up;glow(a,h,22,24,gold,.7);small(a,h,'*',1,1.05);c.globalAlpha=1}
    if(i>=full||up>0){
      c.globalAlpha=i<full?up:1
      if(call)glow(a,h,21,23,gold,.55*call)
      path([[a,h-13],[a+8.5,h-1.500],[a,h+12.500],[a-8.500,h-1.500]]);fill('#020607');stroke(call>.35?'#ffd98a':'#a3b1b7',1.8);c.globalAlpha=1
    }
  }
}
function hanging(g,x,y,t){
  const s=g.awake?(g.tick-g.awake)/60:-1
  if(behind(g))glow(x,y+2,74,38,'#ffcf8a',.42*(1-since(s,2.2,1.4))) // where the light of the lamp falls
  if(s>=0){ // robot() draws her now, the crane stays where it is
    const up=since(s,1.6,.9);crane(g,x,y,up,Math.min(3,Math.floor(Math.max(0,s-.25)/.2)),t,0,1-since(s,2.2,1.4))
    if(up>=1&&!(props(g.level).hook&&s>2.9))swinging(x,y,t,.6,()=>chain(x,y,34,!behind(g)))
    return
  }
  const near=Math.hypot(g.player.x-g.empty.x,g.player.y-g.empty.y)<4.5,a=x-TOP*.6*swings(t)
  glow(a,y,72,36,'#00010a',.85,'source-over');glow(a,y,34,17,'#00010a',.9,'source-over') // her own shadow, far below her
  crane(g,x,y,0,0,t,g.taken.size>=NEED&&near?.5+.5*sin(t*5):0)
  swinging(x,y,t,1,()=>{sprite('haengt14',x,y-15-HANG,1.19);chain(x,y,0,!behind(g))})
}
function gifts(g){ // the cores on their way from the thief to her
  const s=g.giver?(g.tick-g.awake)/60:9
  if(s>1)return
  const [p,q]=iso(g.giver.x,g.giver.y),[x,y]=iso(g.empty.x,g.empty.y),[u0,v0]=desk(g,x,y)
  for(let j=0;j<3;j++){
    const u=since(s,j*.2,.34);if(u<=0||u>=1)continue
    const h=p+(u0+(j-1)*29-p)*u,l=q-42+(v0-q+42)*u-40*4*u*(1-u)
    glow(h,l,34,34,'#ff9d1e',.7);small(h,l,'*',1,1+.75*sin(u*Math.PI))
  }
}
// ---- guards with cores in the back. a: heading, 0 looks into the camera, so -cos(a) is how much of the back is seen.
const spot=(x,z,a,side,far,high,k=SIZE.modul)=>[x+k*84.85*(cos(a)*side-sin(a)*far),z+k*(42.43*(sin(a)*side+cos(a)*far)-73.48*high)]
const slots=(x,z,a)=>[-1,0,1].map(i=>spot(x,z,a,i*.147,-.31,.465))
function rear(x,z,a,back,t=0){
  const seen=-cos(a),[u,v]=spot(x,z,a,0,-.33,.465)
  if(back===undefined){glow(u,v,seen>-.2?62:50,46,'#ff9d1e',.5);return} // behind the body, from the front only a rim of light is left
  const i=(Math.round(a*16/tau)%16+16)%16
  if(i<3||i>13)return
  const all=slots(x,z,a),pulse=.85+.15*sin(t*2.7+x)
  glow(u,v,30+34*Math.max(0,seen),40,'#ff9105',.55*pulse)
  if(seen<-.1)return
  for(const [j,k] of [...back].entries())small(...all[j+(back.length===1?1:0)],k,.3+.7*Math.max(0,seen),.95)
  glow(u,v,14+36*Math.max(0,seen),24,'#ffc247',.3*pulse)
}
// A core as it sits in a back: the crystal from the floor without its sparkle, the key with its ring.
function small(x,y,kind,w=1,k=1){
  const hoop=back=>{c.save();c.translate(x,y);c.scale(.42*k*Math.max(.55,w),.46*k);ring(0,3,25,back);c.restore()}
  if(kind==='k')hoop(true)
  const a=[x,y-12.5*k],b=[x+7.6*w*k,y-1.5*k],d=[x-7.6*w*k,y-1.5*k],e=[x,y+11.5*k],f=[x+w*k,y+2*k]
  c.lineJoin='round';path([a,b,e,d]);stroke('#5a2a06',2.2)
  path([a,b,f]);fill('#ffc128');path([a,d,f]);fill('#fff6a1');path([d,f,e]);fill('#ffab0c');path([b,f,e]);fill('#ff6b04')
  path([a,b,e,d]);stroke('#fff5b4',.9);c.lineJoin='miter'
  if(kind==='k')hoop(false)
}
// Without power. An old guard stops where it is and sinks down. The second kind: the red light goes out, it turns round, two
// bright lights look about and fall shut. From then on it breathes.
// A guard that charges shuts its eyes too, but it keeps its cores and stays as it stands.
const naps=new WeakMap()
function napping(g,p){
  const m=p.dock;if(!m||p.asleep||!m.lid){if(m)naps.delete(p);return p}
  const on=naps.get(p)||{from:g.tick,lid:0};if(m.lid>=on.lid)on.lid=m.lid;else on.up=true;naps.set(p,on)
  return {...p,nap:true,asleep:on.up?g.tick-60*.5*m.lid:on.from}
}
function dozing(g,p,time){
  const s=(g.tick-p.asleep)/60,which=sort(p)
  if(which!=='modul'){
    const [x,y]=iso(p.cx,p.cy),box=which==='kette',down=soft(since(s,.5,box?.5:.32))
    return {s,a:Math.round((p.angle-Math.PI/4)*16/tau)*tau/16,x,z:y-15+(box?0:sin(time*2.4+p.cx)*3.2*(1-down)+17*down),old:true}
  }
  const from=p.angle-Math.PI/4,wrap=v=>Math.atan2(sin(v),cos(v))
  const back=wrap((p.from??p.angle)-Math.PI/4),to=Math.abs(back)<1.1?(back>0?-.79:.79):back>0?.79:-.79 // to the side of the thief, or past it when it would cover the face
  const a=Math.round((from+(p.nap?0:wrap(to-from)*soft(since(s,.75,.65))))*16/tau)*tau/16
  const down=soft(since(s,3.7,.9)),breath=sin(time*1.5+p.cx*2)*down,[x,y]=iso(p.cx,p.cy)
  return {s,a,x,z:y-15+(sin(time*2.4+p.cx)*3.2)*(1-down)+9*down-1.3*breath}
}
function sleeper(g,p,x,y,time){
  const pose=dozing(g,p,time),{s,a,z}=pose,which=sort(p),i=(Math.round(a*16/tau)%16+16)%16
  const on=s<.34||s>.42&&s<.5,[u,v]=lens(p,x,z,a) // the red light flickers once more
  if(on)glow(x,y-3,55,31,red,.4)
  if(p.back&&cos(a)>.05)rear(x,z,a,p.nap?p.back:'',time)
  const off=p.back&&i>2&&i<14?'modulleer':which==='modul'?'modulaus':which+'aus',lit=p.back&&i>2&&i<14?'modulauf':which
  if(which==='kette'){chassis(p,x,z);sprite(!on&&loaded('kopfaus'+i)?'kopfaus'+i:'kopf'+i*3,x,z,SIZE[which])}
  else sprite((!on&&loaded(off+i)?off:lit)+i,x,z,SIZE[which])
  if(p.back&&cos(a)<=.05)rear(x,z,a,p.nap?p.back:'',time)
  if(on&&cos(a)>-.24)flare(u,v,red,1)
  eyes(pose)
}
function eyes({s,a,x,z,old},shine=true){
  if(old||s<1.45||cos(a)<.5)return
  const blink=[2.05,3.1].reduce((v,b)=>Math.min(v,Math.abs(s-b)/.09),1)
  const open=Math.min(since(s,1.45,.16),blink,s<3.4?1:1-.45*since(s,3.4,.25)-.55*since(s,3.95,.45))
  const look=s<2.2?0:s<2.7?1:s<3.1?-1:0
  for(const side of [-1,1]){
    const [u,v]=spot(x,z,a,side*.092+look*.025,.35,.43),w=.75+.25*cos(a)
    if(open>.12){
      if(shine)glow(u,v,20,20,'#8ff0ff',.6*open)
      oval(u,v,5.6*w,7*open,'#c9fbff');oval(u-1,v-1.5*open,2.6*w,3.2*open,'#ffffff')
    }else{ // shut: a soft arc
      c.beginPath();c.ellipse(u,v-1.5,5.4*w,4,0,.12*Math.PI,.88*Math.PI);stroke('#8fe3f0',2.1)
    }
  }
}
// The cores jump out one after the other, in an arc to the thief.
function leaps(g){
  for(const b of g.guards){
    const s=b.asleep?(g.tick-b.asleep)/60:9
    if(s>1.2||!b.back)continue
    const [x,y]=iso(b.cx,b.cy),z=y-15,a=b.angle-Math.PI/4,all=slots(x,z,a),[p,q]=iso(g.player.x,g.player.y)
    for(const [j,kind] of [...b.back].entries()){
      const u=(s-j*.17)/.42,[m,n]=all[j+(b.back.length===1?1:0)]
      if(u>=1){ // caught
        const f=1-(u-1)*1.6
        if(f>0){c.globalAlpha=f;glow(p,q-42,60*(2-f),44*(2-f),gold,.8);c.globalAlpha=1}
        continue
      }
      const at=v=>[m+(p-m)*v,n+(q-42-n)*v-74*4*v*(1-v)],k=Math.max(0,u),[h,l]=at(k)
      if(u>0)for(let i=5;i;i--){const [e,f]=at(Math.max(0,k-i*.06));glow(e,f,15-i,15-i,gold,.75-i*.12)}
      else if(cos(a)>.2)continue // still hidden behind the body
      glow(h,l,34,34,'#ff9d1e',.7);small(h,l,kind,1,1+.75*sin(k*Math.PI))
    }
  }
}
// A core from the floor leaps up and into the drone, a key to the place where it is carried. It counts already.
function hops(g,dt){
  flying=flying.filter(f=>{
    f.u+=dt/(f.tube?.55:.3)
    const keys=!f.key?0:f.drone===g.player?g.keys:g.other?.keys||0
    if(f.key?f.u>=1||!keys:f.u>=1.7)return false
    const [a,b]=iso(f.x,f.y),[p,q]=iso(f.drone.x,f.drone.y),n=b-(f.tube?PIPE*UP:f.key?36:39),to=f.key?[p+26+keys*28,q-55]:[p,q-46]
    if(f.u>=1){
      const k=1-(f.u-1)/.7
      c.globalAlpha=k;glow(...to,48*(1.8-k),36*(1.8-k),gold,.75);c.globalAlpha=1
      return true
    }
    const at=v=>[a+(to[0]-a)*v,n+(to[1]-n)*v-(f.key?34:66)*4*v*(1-v)],[h,l]=at(f.u)
    for(let i=6;i;i--)glow(...at(Math.max(0,f.u-i*.06)),17-i,17-i,gold,.8-i*.11)
    if(f.tube)glow(h,l,60,50,yellow,.7)
    if(f.key)keycore(h,l,0,1.3-.45*f.u)
    else{glow(h,l,38,38,'#ff9d1e',.7);small(h,l,'*',1,1.8-.9*f.u)}
    return true
  })
}
// ---- the moment of being caught. The cone of the guard flares (vision), everything around it gets darker, the drone is marked.
const quiet=matchMedia('(prefers-reduced-motion:reduce)')
function dusk(view,{t,drone,guard,cone}){
  const W=view.width,H=view.height,s=sheet(W/4,H/4),x=s.getContext('2d'),k=soft(since(t,0,.12))
  x.scale(1/4,1/4);x.fillStyle='rgba(1,5,9,'+.6*k+')';x.fillRect(0,0,W,H)
  x.translate(view.x,view.y);x.scale(view.scale,view.scale);x.globalCompositeOperation='destination-out'
  if(cone){x.beginPath();cone.forEach(p=>x.lineTo(...p));x.closePath();x.fill();x.lineJoin='round';x.lineWidth=16;x.globalAlpha=.5;x.stroke();x.globalAlpha=1}
  for(const [p,r] of [[iso(drone.x,drone.y),125],...guard?[[iso(guard.cx,guard.cy),105]]:[]]){
    const f=x.createRadialGradient(p[0],p[1]-34,r*.5,p[0],p[1]-34,r)
    f.addColorStop(0,'#000');f.addColorStop(1,'#0000');x.fillStyle=f;x.fillRect(p[0]-r,p[1]-34-r,2*r,2*r)
  }
  c.save();c.setTransform(view.dpr,0,0,view.dpr,0,0);c.drawImage(s,0,0,W,H);c.restore()
}
function mark({t,drone,trap}){
  const [x,y]=iso(drone.x,drone.y),n=quiet.matches?1:soft(since(t,0,.24)),r=62+95*(1-n)
  c.save();c.globalAlpha=.35+.65*n
  oval(x,y,r,r/2,null,'#ff303955',9);oval(x,y,r,r/2,null,'#ffb0a0',2.6);c.restore()
  if(!trap)return
  const [u,v]=iso(Math.round(drone.x),Math.round(drone.y)),f=quiet.matches?.35:.35+.65*(1-since(t,.05,.4))
  glow(u,v-14,190,130,red,.8*f);glow(u,v-20,95,80,'#ffe3d6',.85*f)
  const rng=random(quiet.matches?7:7+Math.floor(t*10)*13) // the current jumps over
  c.save();c.globalCompositeOperation='lighter';c.lineJoin='round'
  for(let i=0;i<5;i++){ // from edge to edge of the field, one of them up to the drone
    const a=(i+rng())*tau/5,z=a+1.7+rng()*1.6,from=[u+56*cos(a),v+28*sin(a)],end=i?[u+56*cos(z),v+28*sin(z)]:[u+12*cos(z),v-44],pts=[from]
    for(const w of [.25,.5,.75])pts.push([from[0]+(end[0]-from[0])*w+22*(rng()-.5),from[1]+(end[1]-from[1])*w-20*rng()])
    pts.push(end);line(pts,'#ff5a3caa',5);line(pts,'#fff1e8',1.6)
  }
  c.restore()
}
// ---- the tube, the bolt and the levers
const PIPE=1.13,UP=73.48 // height of the tube, pixels of one unit of height
function part(name,x,y,high=.36,wide=2.4,k=1){ // high: what the camera looked at, wide: how much it saw
  if(!loaded(name))return
  const r=wide/2*84.85*k;c.drawImage(images[name],x-r,y-high*UP*k-r,2*r,2*r)
}
const side=(a,b)=>b.x>a.x?'o':b.x<a.x?'w':b.y>a.y?'s':'n'
function pipe(g,p,x,y,t,covered){
  const T=g.level.tube||[],i=T.findIndex(([a,b])=>a===p.x&&b===p.y),q=k=>T[k]&&{x:T[k][0],y:T[k][1]}
  if(p.t==='^')return part('fan'+Math.floor(t*22)%3,x,y,.75)
  if(p.t==='I'){
    const on=!solidFlap(g,p);part('klappe'+ +on,x,y,.75)
    if(on)glow(x,y-112,60,50,yellow,.35)
    const all=marks(g);if(all.length>1)sign(x-2,y-(on?172:160),all.indexOf(g.cables.get(p.y*32+p.x)),on)
    return
  }
  const ways=[q(i-1),q(i+1)].filter(Boolean).map(o=>side(p,o))
  if(p.t==='O'){
    const open=[['o',1,0],['s',0,1]].find(([k,a,b])=>!solid(g,p.x+a,p.y+b))?.[0]||'o'
    const name=['mund'+ways[0]+open,'mundno','mundws'].find(loaded);if(name)part(name,x,y,.75)
    const [u,v]=open==='o'?[x+39,y-23]:[x-39,y-23],near=g.keys>0||g.noise?.at===i
    glow(u,v,58,52,yellow,near?.35+.2*sin(t*4):.16)
    return
  }
  part([ways.join(''),ways.reverse().join('')].map(k=>'rohr'+k).find(loaded),x,y,.75)
}
const solidFlap=(g,p)=>!g.plugged.has(g.cables.get(p.y*32+p.x))
// A key core in the tube is always to be seen, whatever stands before it. Rattling it jumps and knocks, behind a shut flap it lies still.
function parcel(g,k,t){
  const p=lying(g,k.at),[x,y]=iso(p.x,p.y),loud=k.moving||k.at===wind(g),held=loud&&!k.moving,o=at(g.level,Math.round(p.x),Math.round(p.y))==='O'
  const a=held?Math.abs(sin(t*23))*9+3*sin(t*51):0,b=held?5*sin(t*37):0,h=y-PIPE*UP+(loud?0:7)-(o?3:0)
  if(k.moving)for(let i=1;i<6;i++){const q=lying(g,Math.max(0,k.at-i*.22)),[u,v]=iso(q.x,q.y);glow(u,v-PIPE*UP,26-3*i,20-2*i,yellow,.5-.08*i)}
  if(held){
    const soft=g.noise?.held>120?.5:1
    for(let i=0;i<3;i++){const n=(t*1.5+i/3)%1;c.globalAlpha=(1-n)*soft;oval(x,h,26+66*n,(26+66*n)*.62,null,'#ffe28a',4.5*(1-n)+1)}c.globalAlpha=1
    for(const [i,s] of [[-1,1],[1,1],[-1,.6],[1,.6]].entries()){const u=x+s[0]*(40+8*sin(t*40+i)),v=h-20*s[1];c.globalAlpha=soft;line([[u,v],[u+s[0]*12,v-6*s[1]]],'#fff3b8',3.4)}c.globalAlpha=1
  }
  glow(x,h,70,60,yellow,loud?.5:.16);keycore(x+b,h-a,t,o?.98:.8)
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.3;oval(x-7,h-13,15,5,'#e6fbff');c.restore() // the glass over it
}
// ---- fans and wind. The fan sits in a block of the wall: from above one sees it turn and where it blows.
function blower(p,x,y,t){ // rendered (luefter in werkzeug/spuren.py): collar, hood and grille, in it the rotor
  part('luefter'+turned[p.t],x,y,.75);part('laeufer'+Math.floor(t*(quiet.matches?6:23)+p.x)%6,x,y,.75)
}
const fraction=n=>n-Math.floor(n),scatter=i=>fraction(sin(i*127.1)*43758.5)
function gusts(g,t){
  const calmer=quiet.matches?.25:1
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round'
  for(const e of air(g).ends){
    const [dx,dy]=dirs[e.d],long=Math.abs(e.x-e.from.x)+Math.abs(e.y-e.from.y),n=Math.round(long*5)
    const place=(u,w,h)=>{const [a,b]=iso(e.from.x+dx*u-dy*w,e.from.y+dy*u+dx*w);return [a,b-h]}
    for(let i=0;i<n;i++){
      const s=scatter(i+1),w=(scatter(i+31)-.5)*.72,h=6+scatter(i+67)*62,u=.5+fraction(s+t*(5.4+2*scatter(i+9))*calmer/long)*long,l=.5+.8*scatter(i+5)
      const k=Math.min(1,(u-.4)/.8,(long+.5-u)/.5);if(k<=0)continue
      c.globalAlpha=k*(.2+.4*scatter(i+13))
      if(i%6===0){const q=place(u,w+.09*sin(t*9+i),h+7*sin(t*11+i));oval(...q,2.3,1.7,'#f3e6cf')} // lint and dust
      else line([place(Math.max(.5,u-l),w,h),place(u,w,h)],'#c9eefb',1.1+1.5*scatter(i+21))
    }
    for(let i=0;i<6;i++){ // where it ends it turns up and dies away
      const n=fraction(t*1.5*calmer+i/6),w=(i-2.5)*.14,q=place(long+.42-.35*n,w,24+66*n);c.globalAlpha=.5*(1-n)
      c.beginPath();c.arc(...q,5+9*n,.6*Math.PI,1.9*Math.PI);stroke('#d9f4fd',2)
    }
  }
  c.restore()
}
// A pane that is fogged is white, from the one that is hit outwards; clear it is nothing but its frame and a glint.
function mist(x,y,k,seed){
  if(k<=0)return
  const T=y-73,faces=[[[x-59,T],[x,T+30],[x,y+29],[x-59,y-1]],[[x+59,T],[x,T+30],[x,y+29],[x+59,y-1]],[[x-59,T],[x,T-30],[x+59,T],[x,T+30]]]
  c.save();const was=c.globalAlpha;c.globalAlpha=was*k
  faces.forEach((f,i)=>{
    const q=c.createLinearGradient(0,T-10,0,y+30);q.addColorStop(0,['#d3e4e8f0','#bdd2d8f0','#e6f1f3ea'][i]);q.addColorStop(1,['#a9c0c7e0','#90a9b2e0','#d5e4e8ea'][i])
    path(f);fill(q)
  })
  path(faces[0]);c.clip();for(let i=0;i<5;i++){const u=x-55+scatter(seed+i)*52,v=T+18+scatter(seed+i+9)*30;line([[u,v],[u+1,v+10+26*scatter(seed+i+3)]],'#7f99a280',1.6)} // drops run down
  c.restore()
}
// A pane that freezes over: needles grow from its edges towards the middle. As long as a hole is left there, one is seen through it.
let needles
function icing(){ // one square of rime flowers, white on nothing, the edges of the square first (red: from when on)
  const n=128,a=sheet(n,n),q=a.getContext('2d'),d=q.createImageData(n,n),rng=random(91),at=new Float32Array(n*n).fill(9)
  const grow=(x,y,a,l,t)=>{for(let i=0;i<l&&x>=0&&y>=0&&x<n&&y<n;i++){const k=(y|0)*n+(x|0),v=t+i/150;for(const j of [k,k+1,k+n])if(v<at[j])at[j]=v;x+=cos(a);y+=sin(a);a+=(rng()-.5)*.12;if(l>9&&i%4===3)for(const s of [-1,1])grow(x,y,a+s*1.05,(l-i)*.34,v+.02)}}
  for(let i=0;i<64;i++){const s=i%4,u=rng()*n,p=[[u,0],[n-1,u],[u,n-1],[0,u]][s];grow(...p,[1,2,3,4][s]*Math.PI/2+(rng()-.5)*1.3,26+rng()*44,rng()*.12)}
  for(let i=0;i<46;i++)grow(n*(.2+.6*rng()),n*(.2+.6*rng()),rng()*tau,16+rng()*22,.56) // the last hole closes at once
  return Array.from({length:9},(_,i)=>{ // nine pictures from a few needles to the whole
    const b=sheet(n,n),z=b.getContext('2d'),e=z.createImageData(n,n),t=.05+i/8*.6
    for(let k=0;k<n*n;k++){const X=k%n/n-.5,Y=(k/n|0)/n-.5,edge=Math.max(Math.abs(X),Math.abs(Y))*2,haze=Math.max(0,Math.min(1,(edge-(1-t*1.35))*3)),on=at[k]<t?1:0;e.data.set([236,248,253,Math.min(255,on*190+haze*110)],k*4)}
    z.putImageData(e,0,0);return b})
}
function ice(x,y,k,blind){
  if(k<=.02)return
  needles??=icing()
  const T=y-73,b=needles[Math.min(8,Math.floor(k*9))],was=c.globalAlpha
  const faces=[[[x-59,T],[x,T+30],[x,y+29],[x-59,y-1]],[[x+59,T],[x,T+30],[x,y+29],[x+59,y-1]],[[x-59,T],[x,T-30],[x+59,T],[x,T+30]]]
  c.save()
  if(blind)faces.forEach((f,i)=>{const q=c.createLinearGradient(0,T-10,0,y+30);q.addColorStop(0,['#a9cfdff4','#8fbacdf4','#c4e2edf0'][i]);q.addColorStop(1,['#6d9fb6f0','#5a8aa1f0','#9cc8d9f0'][i]);path(f);fill(q)})
  c.globalAlpha=was*(blind?.62:.95)
  for(const m of [[59/128,30/128,0,72/128,x-59,T],[59/128,-30/128,0,72/128,x,T+30],[59/128,-30/128,59/128,30/128,x-59,T]]){c.save();c.transform(...m);c.drawImage(b,0,0);c.restore()}
  c.restore()
}
// ---- the big core: a large warm crystal between two caps of steel
function crystal(x,y,t,k=1){
  c.save();c.translate(x,y);c.scale(k,k)
  glow(0,0,150,135,'#ff8a1c',.5);glow(0,0,70,80,'#ffc45c',.75)
  const f=sin(t*1.1)*7
  path([[0,-44],[27,-14],[f,2]]);fill('#ffb63c');path([[0,-44],[-27,-14],[f,2]]);fill('#fff0c0')
  path([[-27,-14],[-27,16],[f,2]]);fill('#ffd77e');path([[27,-14],[27,16],[f,2]]);fill('#ff8a24')
  path([[-27,16],[0,44],[f,2]]);fill('#ff9d2e');path([[27,16],[0,44],[f,2]]);fill('#e85a12')
  path([[0,-44],[27,-14],[27,16],[0,44],[-27,16],[-27,-14]]);stroke('#fff4cf',2)
  for(const [v,h] of [[-14,-9],[16,9]]){c.beginPath();c.ellipse(0,v,29,11,0,h<0?Math.PI:0,h<0?tau:Math.PI);stroke('#27343b',7);c.beginPath();c.ellipse(0,v,29,11,0,h<0?Math.PI:0,h<0?tau:Math.PI);stroke('#c3d0d5',3)}
  flare(0,-6,'#ffd9a0',.9);c.restore()
}
const ghost=(x,y,k,a,t)=>{c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha=a;c.setLineDash([7,6]);c.lineDashOffset=-t*9;path([[0,-44],[27,-14],[27,16],[0,44],[-27,16],[-27,-14]]);stroke('#ffcf86',3);c.restore()} // here it belongs
const wanted=g=>g.core?.by===g.player // she has it in hand
const mouth=(g,p)=>(g.level.frost||g.level.cold)&&at(g.level,p.x-1,p.y)==='B' // a stove stands behind this place, the core belongs behind its round door
function stove(g,p,t){ // p: the block it stands on (kessel in werkzeug/spuren.py)
  const [x,y]=iso(p.x,p.y),full=g.core?.at===p.y*32+p.x+1,flicker=.92+.06*sin(t*7.3)+.05*sin(t*11.9)
  glow(x+8,y+6,120,64,'#000308',.8,'source-over')
  model('kessel',p.x,p.y,3,1)
  const [u,v]=iso(p.x+.36,p.y),h=v-59
  if(full){glow(u,h,52,60,'#ff8a24',.9*flicker);glow(u+56,v+22,170,84,'#ff9a3c',.42*flicker);glow(u+90,v+44,320,170,'#ff8a2c',.2*flicker)}
  else glow(u-6,h+12,22,14,'#ff5a1c',.12+.05*sin(t*2.1))
}
function berth(g,p,x,y,t){ // its place, with or without it
  const full=g.core?.at===p.y*32+p.x,ask=!full&&wanted(g)
  if(mouth(g,p)){
    const [u,v]=iso(p.x-.52,p.y)
    led('o',x,y,40,'#ff9a2e',p.x+p.y,t,full?1:ask?.75+.45*sin(t*4):.35)
    if(!full)ghost(u,v-59,.72,ask?.8+.2*sin(t*4):.5,t)
    return
  }
  glow(x,y,92,50,'#000308',.85,'source-over')
  oval(x,y+7,53,26.5,'#0a1317');oval(x,y,53,26.5,'#2b3a42','#7b8c94',2.4);oval(x,y-3,40,20,'#3a4a52','#a5b4bb',4);oval(x,y-2,32,16,'#04090c')
  for(let i=0;i<4;i++){const a=i*tau/4+tau/8;rect(x+46*cos(a)-4,y+23*sin(a)-9,8,11,'#b9801f')}
  if(full||ask||goal(g.level)==='home'&&p.t==='U')led('o',x,y,46,'#ff9a2e',p.x+p.y,t,full?1.2:ask?.75+.45*sin(t*4):.5)
  if(!full)ghost(x,y-52,1.05,ask?.65+.3*sin(t*4):.4,t)
  const all=marks(g),i=all.indexOf(p.y*32+p.x);if(all.length>1&&i>=0)sign(...free(g,p),i,full,7.5)
}
// A hatch through a wall, open at the top so that both sides see what lies in it: Q is wide enough for the big core, R only for a key core
// (luke in werkzeug/spuren.py). Whatever lies in it lights it up from below.
function flap(g,p,x,y,t){
  const wide=p.t==='Q',k=p.y*32+p.x,key=g.flaps.has(k),big=g.core?.flap===k,near=Math.abs(g.player.x-p.x)+Math.abs(g.player.y-p.y)<1.6,r=wide?42:28,col=wide?'#ffab3d':yellow
  const along=!solid(g,p.x+1,p.y)||!solid(g,p.x-1,p.y),name='luke'+(wide?'w':'s')+(along?'x':'y')
  if(!loaded(name)){sprite('block',x,y,1,p.x*7+p.y*13);return}
  part(name,x,y,.5)
  c.save();path([[x-r-8,y-66],[x,y-66-(r+8)/2],[x+r+8,y-66],[x,y-66+(r+8)/2]]);c.clip();glow(x,y-52,r*1.25,r*.8,col,key||big?.75:.2);c.restore()
  if(key||big)glow(x+(along?31:-31),y-30,26,30,col,.3)
  if(key){glow(x,y-88,50,44,yellow,.4);keycore(x,y-90,t,1.15)}
  else if(!big){const ask=near&&(wide&&wanted(g)||g.keys>0);wide&&(wanted(g)||!g.keys)?ghost(x,y-98,.78,ask?.65+.3*sin(t*4):.35,t):(c.save(),c.globalAlpha=ask?.75+.25*sin(t*4):.4,ring(x,y-80,15,true),ring(x,y-80,15,false),c.restore())}
}
// The hole high above: only its light can be seen, a beam with snow in it and a bright patch on the floor. The core goes up there.
function skylight(g,p,x,y,t,glory){
  const ask=wanted(g),s=glory?glory.t:-1,H=560,k=.8+.08*sin(t*.7)+(ask?.25+.2*sin(t*4):0)
  c.save();c.globalCompositeOperation='lighter'
  for(const [w,a] of [[1,.13],[.72,.12],[.44,.12]]){const f=c.createLinearGradient(0,y,0,y-H);f.addColorStop(0,'rgba(178,226,240,'+a*k+')');f.addColorStop(.6,'rgba(150,208,228,'+a*k*.7+')');f.addColorStop(1,'rgba(150,208,228,0)')
    path([[x-54*w,y],[x-40*w,y-H],[x+40*w,y-H],[x+54*w,y]]);c.fillStyle=f;c.fill();c.beginPath();c.ellipse(x,y,54*w,27*w,0,0,Math.PI);c.fill()}
  c.restore()
  glow(x,y,74,38,'#bfeaf6',.62*k);glow(x,y,150,74,'#7fc4da',.2*k)
  for(let i=0;i<16;i++){const u=fraction(t*(.05+.04*scatter(i))+scatter(i+31)),a=scatter(i+7)*tau+t*.3,q=(.2+.75*scatter(i+3))*46;c.globalAlpha=.75*Math.min(1,(1-u)*6)*Math.min(1,u*5);oval(x+q*cos(a),y+q*.5*sin(a)-H*.8*(1-u),1.7,1.7,'#eafaff')}
  c.globalAlpha=1
  if(s>=0&&s<4){const u=soft(since(s,.5,2.7));c.globalAlpha=1-since(u,.72,.28);if(c.globalAlpha>0)crystal(x+26*(1-u),y-64-330*u,t,.98);c.globalAlpha=1}
  if(s<0){const n=ask?.7+.3*sin(t*4):.42;ghost(x,y-66,1.05,n,t);oval(x,y,50,25,null,ask?'#ffcf86':'#ffcf8670',2.4)}
}
function luke(g,p,x,y,t,glory){ // the hatch in the floor that takes the big core
  if(g.level.frost)return skylight(g,p,x,y,t,glory)
  const s=glory?glory.t:g.result==='win'?9:-1,n=s<.45?0:s<.8?1:s<1.15?2:3,ask=wanted(g)
  glow(x,y,96,52,'#000308',.8,'source-over');led('o',x,y,57,n?gold:'#ff9a2e',5,t,n?1.2:ask?.8+.4*sin(t*4):.5)
  part('riegel'+n,x,y,.36,2.4,1.2);if(!n&&s<0)ghost(x,y-60,1.05,ask?.65+.3*sin(t*4):.4,t)
}
// Where the big core is to be drawn: it glides from the place into the hands and into the hatch. How high, how large.
function bigplace(g,far){
  const c=g.core,k=c.at??c.flap
  if(c.by){const [x,y]=iso(c.by.x,c.by.y);return [x+56,y-64,.98,c.by.x+.3,c.by.y+.3]}
  const [x,y]=iso(k%32,k>>5);if(c.at!==null&&mouth(g,{x:k%32,y:k>>5})){const [u,v]=iso(k%32-.52,k>>5);return [u,v-59,.74,k%32-.4,(k>>5)+.1]}
  return c.at!==null?[x,y-56,1.22,k%32+.1,(k>>5)+.1]:[x,y-110,.92,k%32+.2,(k>>5)+.2]
}
// Everybody near looks at it, through walls too: a wave to where it reaches and a thread to every head that has turned.
function pulls(g,t,high){
  const p=loose(g);if(!p)return
  const [x,y]=iso(p.x,p.y),R=6*Math.SQRT2
  if(!high){const n=fraction(t*.32);c.globalAlpha=.55*(1-n)*Math.min(1,n*6);oval(x,y,R*60*n,R*30*n,null,'#ffb45a',3);c.globalAlpha=1;return}
  for(const b of g.guards){
    const k=drawn(g,b);if(k<.1)continue
    const e=eyeline(b),q=[g.big?.[0]??x,g.big?.[1]??y-50]
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.5*k;c.lineCap='round';c.setLineDash([2,11]);c.lineDashOffset=-t*34;line([q,e],'#ffb45a',3.6);c.restore()
  }
}
// The hatch in the floor of one field. frame 0 to 3: how far it is open.
function hatch(g,p,x,y,t,glory){
  const s=glory?glory.t:g.bolt?9:-1,n=s<.45?0:s<.8?1:s<1.15?2:3
  glow(x,y,88,46,'#000308',.8,'source-over')
  const ask=g.keys>0||g.other?.keys>0
  led('o',x,y,52,n?gold:yellow,5,t,n?1.2:ask?.8+.4*sin(t*4):.5)
  part('riegel'+n,x,y);if(!n){glow(x,y-20,46,26,yellow,ask?.45+.3*sin(t*4):.3);if(s>=0)keycore(x,y-40,t,1.1)}
}
const middle=l=>{if(l.shaft)return l.shaft;const h=[];l.rows.forEach((r,y)=>[...r].forEach((k,x)=>k==='h'&&h.push([x,y])));return [(h[0][0]+h[1][0])/2,(h[0][1]+h[1][1])/2]} // the large one that hangs on two levers
export const aimed=g=>goal(g.level)==='bolt'?(({x,y})=>({x,y}))(g.objects.find(o=>o.t==='V')):goal(g.level)==='levers'?(([x,y])=>({x,y}))(middle(g.level)):goal(g.level)==='gate'?gateway(g):goal(g.level)?(({x,y})=>({x,y}))(g.objects.find(o=>o.t===(goal(g.level)==='hatch'?'K':'U'))):null
function gateway(g){ // the middle of the gate that has to be opened
  const [x,y]=g.level.gate,t=at(g.level,x,y),all=[{x,y}];for(const a of all)for(const [dx,dy] of dirs){const q={x:a.x+dx,y:a.y+dy};if(at(g.level,q.x,q.y)===t&&!all.some(o=>o.x===q.x&&o.y===q.y))all.push(q)}
  return {x:all.reduce((n,p)=>n+p.x,0)/all.length,y:all.reduce((n,p)=>n+p.y,0)/all.length}
}
const holds=(g,p)=>[g.player,g.other?.drone].some(d=>d&&d.x===p.x&&d.y===p.y)
function shaft(g,t,glory){
  const [a,b]=middle(g.level),[x,y]=iso(a,b),s=glory?glory.t:g.result==='win'?9:-1,n=s<0?Math.min(6,Math.floor(g.hold/60)):s<.5?6:s<.9?7:8
  part('deckel'+n,x,y,.5,3.6,.8)
  if(g.hold>0&&n<7)glow(x,y-38,90,54,gold,.12+.1*n/6)
}
const pulled=new WeakMap()
// Does the light of a guard fall on this field? The ring of a lever says so: red as long as it is watched, blue as soon as it is free.
const watched=(g,p)=>g.guards.some(b=>{
  const dx=p.x-b.cx,dy=p.y-b.cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
  return !b.asleep&&d<b.range&&Math.cos(a-b.angle)>Math.cos(tied(g,b)?.05:spread)&&ray(g,b,a,d)>=d
})
function lever(g,p,x,y,t,dt){
  if(!pulled.has(p))pulled.set(p,0)
  const on=holds(g,p),was=pulled.get(p),k=on?Math.min(1,was+dt/.22):Math.max(0,was-dt/.16),both=on&&g.objects.every(o=>o.t!=='h'||holds(g,o)),one=!on&&g.objects.some(o=>o.t==='h'&&holds(g,o))
  pulled.set(p,k)
  glow(x,y,80,42,'#000308',.75,'source-over')
  const ring=(col,a)=>led('o',x,y,56,col,p.x,t,a)
  const free=!on&&!watched(g,p),col=free?'#5fd0ff':'#ff4a3d'
  ring(on?'#a9bcc0':col,on?.4:one?.7+.5*sin(t*5):free?.75:.6) // pressed: pale and empty, until both are
  if(one)glow(x,y,90,48,col,.3+.2*sin(t*5))
  if(g.hold>0){ // how long both are held: six pieces, one for each second
    c.save();c.beginPath()
    for(let j=0,n=g.hold/60;j<n;j++){const e=(j/6-.25)*tau+.05;c.moveTo(x,y);c.ellipse(x,y,110,55,0,e,e+(tau/6-.1)*Math.min(1,n-j));c.closePath()}
    c.clip();oval(x,y,57,28.5,null,'#ffc23c',9);glow(x,y,150,80,gold,.5);led('o',x,y,56,gold,p.x,t,1.2);led('o',x,y,56,gold,p.x,t,1);led('o',x,y,59,gold,p.x,t,.8);c.restore()
    if(both)glow(x,y,110,60,gold,.35)
  }
  part('hebel'+(k<.3?0:k<.8?1:2),x+4,y,.36,2.4,1.12)
}
// The cables from both levers to the large hatch.
const leads=new WeakMap()
function lines(g,t){
  if(!leads.has(g.level)){
    const m=middle(g.level),out=[]
    for(const p of g.objects.filter(o=>o.t==='h')){
      const seen=new Set([p.y*32+p.x]),todo=[[p]]
      for(const way of todo){
        const a=way.at(-1);if(Math.hypot(a.x-m[0],a.y-m[1])<1.95){out.push({p,way:[...way.map(q=>iso(q.x,q.y)),iso(...m)]});break}
        for(const [dx,dy] of dirs){const x=a.x+dx,y=a.y+dy,k=y*32+x;if(seen.has(k)||(' '+stone+'V').includes(at(g.level,x,y)))continue;seen.add(k);todo.push([...way,{x,y}])}
      }
    }
    leads.set(g.level,out)
  }
  for(const {p,way} of leads.get(g.level)){
    const on=holds(g,p),pts=way.map(([x,y])=>[x,y+6])
    c.save();c.lineJoin='round';c.lineCap='round'
    line(pts.map(([x,y])=>[x,y+3]),'#00000090',9);line(pts,'#10191d',8);line(pts,on?'#6d5a22':'#3c4a50',4.4);line(pts.map(([x,y])=>[x,y-1.4]),'#8fa0a640',1.2)
    if(on){c.globalCompositeOperation='lighter';c.globalAlpha=.55;line(pts,yellow,2.4);c.globalAlpha=1;c.setLineDash([10,56]);c.lineDashOffset=-t*95;line(pts,'#fff3b8',3.4)}
    c.restore()
  }
}
// The bolt is open: warm light out of the floor. Nobody is pulled away here.
// Mission 20: no rays and no sparks, it just gets warm. The light creeps out over the floor.
function homely(g,{t,long,end,say}){
  const m=aimed(g),[x,y]=iso(m.x-.4,m.y),on=soft(since(t,.4,2.6)),v=.94+.06*sin(t*7)*sin(t*2.3)
  c.save();c.globalCompositeOperation='lighter'
  if(long){ // the warmth goes through the whole house in two steps, the second with the last chord
    const wide=soft(since(t,end-.4,6)),last=soft(since(t,say-.7,2.5))
    if(wide>0){const {rows}=g.level,[a,b]=iso(rows[0].length/2,rows.length/2);glow(x+(a-x)*wide,y+(b-y)*wide,700+1300*wide,400+800*wide,'#ff9a3c',(.42*wide+.2*last)*v)}
  }
  glow(x+20,y+4,150+520*on,80+280*on,'#ff9a3c',.34*v);glow(x,y-50,90+60*on,80+50*on,'#ffc978',.5*v)
  c.restore()
}
function unlocked(g,{t,end},view){
  const m=aimed(g),big='levers gate hatch'.includes(goal(g.level)),[x,y0]=iso(m.x,m.y),y=y0-(big?34:8),on=since(t,big?.6:.9,.5)*(1-.55*since(t,end+.2,1)),r=big?58:36
  if(on>0){
    c.save();c.globalCompositeOperation='lighter'
    const h=(big?420:330)*(.6+.4*on),f=c.createLinearGradient(0,y,0,y-h);f.addColorStop(0,'#fff0c8');f.addColorStop(.25,'#ffc55c88');f.addColorStop(1,'#ffb12600')
    if(goal(g.level)!=='gate')for(const w of [.5,.8,1.1,1.5]){c.globalAlpha=on*.3;path([[x-r*w*.8,y],[x+r*w*.8,y],[x+r*w*2.1,y-h],[x-r*w*2.1,y-h]]);fill(f)}
    glow(x,y,190*on,110*on,gold,.6);glow(x,y,70,40,'#fff6dc',.9*on)
    burst(x,y-20,t-(big?.7:1),46,520,11,[gold,'#fff3cf','#ffd98a']);burst(x,y-20,t-end,70,900,300,[gold,'#fff3cf',cyan])
    c.globalAlpha=1;c.restore()
  }
}
// ---- what somebody left behind, only to be looked at: {what:[x,y]} by mission. shop: the middle of its front, bed: its middle.
const same=(l,m)=>l===m||l.name===m.name&&l.rows.join()===m.rows.join()
// With all cores the exit may lie far outside a small picture: where to go now. A single key for a single socket comes first.
function home(g){
  if(!g.total||g.taken.size<g.total||goal(g.level)||g.empty&&!g.awake)return null
  const of=t=>g.objects.filter(o=>o.t===t),[k]=of('k'),[f]=of('F')
  if(k&&!g.plugged.size&&of('k').length===1&&of('F').length===1&&!g.other&&!g.guards.some(b=>b.back?.includes('k')))return g.keys?f:k
  const shut=g.ties&&g.objects.find(o=>o.t==='A'&&!g.switches.has(o.y*32+o.x));if(shut)return shut // the door to the way home is still shut
  const signs=of('N');if(of('P').length===1&&signs.length===1&&!g.unlocked&&!g.other)return g.note?of('P')[0]:signs[0]
  return of('E')[0]
}
let painted
function arrow(a,b,[dx,dy]){ // painted by hand on a plate of the floor: too little paint, two strokes of the brush, a drip. It points into the fog
  if(!painted){
    const s=painted=sheet(204),x=s.getContext('2d'),rng=random(5);x.scale(2,2);x.translate(51,51);x.lineCap='round'
    const stroke=(p,wide)=>{
      for(let i=0;i<wide;i++){ // every bristle for itself, each runs dry somewhere else
        const o=(i/(wide-1)-.5)*wide*1.15,dry=.72+.34*rng();x.strokeStyle=['#45c98d','#5ad8a0','#37b37a'][i%3];x.globalAlpha=.75+.25*rng();x.lineWidth=1.3+rng();x.beginPath()
        for(let j=0;j<=14;j++){
          const u=j/14*dry*(p.length-1),n=Math.min(p.length-2,Math.floor(u)),f=u-n,[c0,d0]=p[n],[c1,d1]=p[n+1],l=Math.hypot(c1-c0,d1-d0)
          x.lineTo(c0+(c1-c0)*f-(d1-d0)/l*o+rng()*.8,d0+(d1-d0)*f+(c1-c0)/l*o+rng()*.8)
        }
        x.stroke()
      }
    }
    stroke([[-37,7],[-12,2],[12,1],[35,-3]],17);stroke([[6,-37],[22,-20],[41,-3]],15);stroke([[39,0],[25,17],[4,34]],15)
    x.globalAlpha=.8;for(const [u,v,r] of [[-24,24,1.8],[-19,29,1.1],[-30,21,.9],[14,38,1.5]]){x.fillStyle='#2f9d6c';x.beginPath();x.arc(u,v,r,0,tau);x.fill()}
    x.globalCompositeOperation='destination-out';x.globalAlpha=1
    for(let i=0;i<70;i++){x.fillStyle='rgba(0,0,0,'+(.25+.5*rng())+')';x.beginPath();x.ellipse(rng()*92-46,rng()*92-46,.5+rng()*4.5,.4+rng()*1.2,rng()*3,0,tau);x.fill()}
  }
  const [x,y]=iso(a,b);c.save();c.translate(x,y);c.transform(1,.5,-1,.5,0,0);c.scale(.6,.6);c.rotate(Math.atan2(dy,dx));c.drawImage(painted,-49,-49,98,98);c.restore()
}
const SOFT=2.6 // fields between dark and bright at the edge of the light that uncovers a room
function veiled(x,[a,b],r,soft,k,box){ // only what lies within the circle around a field stays, a circle on the floor
  const [u,v]=iso(a,b),R=Math.max(.01,r)*84.85
  x.setTransform(k,0,0,k*.5,(u-box.left)*k,(v-box.top)*k)
  const f=x.createRadialGradient(0,0,0,0,0,R);f.addColorStop(0,'#000');f.addColorStop(Math.max(0,1-soft/Math.max(r,soft)),r<soft?'rgba(0,0,0,'+r/soft+')':'#000');f.addColorStop(1,'#0000')
  x.globalCompositeOperation='destination-in';x.fillStyle=f;x.fillRect(-9000,-9000,18000,18000)
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over'
}
// What makes the ways home of the earlier missions rooms of their own: a short way, then a room that is there for something, then the gate.
// Pictures only, nothing of it is known to the engine. No letter, no cloth, no food, no footprint, nothing warm: all that belongs to later missions.
// stands: what stands on a field instead of its block or crate (drawn by `stand`).
// fuse: the lamp at this number gate flickers, and fails as soon as the gate opens, then, when she comes near, cabinet after cabinet, in the order of the list. Each
// starts again when she passes. Only their own small lamps go out, never the room (that is the surprise of mission 18).
// maze: [x0, y0, x1, y1]: between the turnstiles she does not find the way by herself (`lost` in app.js), two of them lead nowhere. still: those two stand
// still, the others are still turning as if somebody had just gone through. Nobody says so.
// sparks: [wire, coils]: when the wave of current has reached this wire it leaps from coil to coil, white (yellow would be a core).
// rinse: fields between the brushes where she is sprayed.
// wrecks: old guards that broke down for good, only those with tracks; they see nothing. pile: more of them on top [x,y,height], the first slides down.
// bulks (x, y, side, as in `gate`: x stands across a way along y): doors that open before her and fall shut behind her by themselves, no
// obstacle, out of sight of every guard. Their lamp flickers when they open and goes out when they shut, the last one jams.
// sweeper: the way of a flat cleaning machine that makes room whenever she comes up behind it, and so leads to the exit. A device: it is not
// startled, has no face, its lamp is dull white (yellow would be a core), and it never disappears: at the end it stands at its post.
// hook: the way of the hook the empty guard hung on. It goes ahead to the hall, never behind her: it must not look as if it wants to grab.
// wischer, wischerx: an arm that polishes the plate beside it, in y or in x. Whoever flies over it blows dust on it: it lifts its pad, waits and begins again. patient: the one that has learned and makes room early.
// board: an old board with flaps in a waiting hall. It rattles when she comes in at `hall` and shows arrows in all directions; only when she is nearly at `exit` all of them show the way. Never digits: they would look like the code.
// gantry: [x, from, to]: a crane that carries the same container from the block at `from` to the scale at `to` (`waage`) and back, for ever (asked for).
// veil: the way home that Vera does not see, and nobody else before she is there. hidden: its fields, they do not count for the size the whole map is
// shown at in the beginning (asked for: large maps became too small). open: what has to have happened before. door: the last field of the first part, dir: where it goes on, what is pointed at as long as the exit cannot be, a plate with a badly painted
// green arrow (green is the exit). Nobody gets past it: as soon as she flies over it the camera may look into the second part too, and looks there for a moment. fog: middle and half size of the bank at the border. A room without danger only, and only
// behind a narrow entrance: what one has to plan for is never hidden. Rules, way finding and replays know nothing of it.
const across=(y,...xs)=>xs.map(x=>[x,y]),washing=[[5,15],[6,17],[11,15],[12,17]],bay=[[8,16],[9,16]]
const wayside=[
  [missions[1],{veil:{hidden:p=>p.y>14,door:[0,14],dir:[0,1],fog:[5,17,5.5,1.9]},patient:[7,21],stands:{wischer:[[7,21]],wischerx:[[9,18],[0,21]],stapel:[[7,23],[8,21],[9,21],...across(18,0,1,2,3,4,5,6,7,8),...across(21,2,3,4,5,6)]}}],
  [missions[2],{veil:{hidden:p=>p.x>17,open:g=>g.unlocked,door:[17,2],dir:[1,0],fog:[19.3,6,1.8,6.5]},board:{exit:[23,0],hall:[18.5,2.5]},stands:{leer:[[18,0],[19,0],[21,0],[22,0]],tafel:[[20,0]],bank:[1,2,3,4,5,6,7,8,9,10,11].map(y=>[21,y])}}],
  ...[missions[3],harder[3]].map(m=>[m,{fuse:[20,12],stands:{schrank:across(19,18,17,16,15,14,13,12,11,10)}}]),
  [missions[4],{sparks:[[4,19],[[3,19],[4,20],[7,20],[10,20],[13,20]]],stands:{spule:[[3,19],...across(20,4,7,10,13)]}}],
  ...[missions[5],harder[5]].map(m=>[m,{veil:{hidden:p=>p.x<2&&p.y>7||p.y>13,door:[0,7],dir:[0,1],fog:[-.9,11.8,1.6,3.6]},stands:{buerste:washing},rinse:bay}]),
  ...[missions[6],harder[6]].map(m=>[m,{veil:{hidden:p=>p.x>13&&p.y>6||p.x>10&&p.y>13,door:[14,6],dir:[0,1],fog:[15.6,9.6,2.2,2.2]},maze:[11,14,21,22],still:[[16,15],[18,19]],stands:{kreuz:[[12,15],[16,15],[13,17],[12,19],[18,19],[15,21]],gelaender:[[13,15],[14,15],[15,15],[18,15],[15,16],[11,17],[12,17],[15,17],[16,17],[17,17],[18,17],[19,17],[13,19],[14,19],[15,19],[16,19],[17,19],[20,19],[17,20],[11,21],[12,21],[13,21],[14,21],[17,21],[18,21],[19,21],[20,21]]}}]),
  [missions[7],{bulks:[[13,8,'x'],[9,9,'y'],[6,8,'x']]}],
  [missions[8],{veil:{hidden:p=>p.y>9,door:[1,9],dir:[0,1],fog:[6.5,12,6.5,1.7]},sweeper:[[10,12],[13,12],[13,14],[8,14],[8,16],[13,16]],stands:{schrauben:[[9,11],[10,13],[11,15]]}}],
  ...[missions[9],harder[9]].map(m=>[m,{wrecks:[10,11,12,13].flatMap(y=>across(y,20,21,22)),pile:[[22,11.1,40],[21,10.6,40],[21,11.6,40],[21.5,11.1,78],[20.6,12.2,38]],cable:[19.2,14.6],rad:true,cans:[[20,15]]}]),
  [missions[15],{cloth:[7,0],stands:{fach:[...[8,9,10,11,12,13].map(y=>[12,y]),...[8,9,10,11].map(y=>[14,y]),...across(13,14,15,16,17),...[9,10,11,12].map(y=>[17,y])],korb:[[16,10],[13,13]]},mail:[[12,8],[12,13],[17,13],[17,10],[16,10]]}],
  [missions[10],{veil:{hidden:p=>p.x>17||p.y<3&&p.x>13,door:[16,3],dir:[0,-1],fog:[19.1,1.6,2.1,5]},hook:[[11,8],[16,8],[16,1]],gantry:[20,2,7],stands:{waage:[[21,7]]}}]]
const props=l=>wayside.find(([m])=>same(l,m))?.[1]||(same(l,missions[11])||same(l,harder[11])?{shop:[9.5,8.5]}:same(l,missions[12])?{bed:[1.76,-.08]}:same(l,missions[13])||same(l,harder[13])?{hat:[15,5],scarf:[4,5]}:same(l,missions[14])?{breath:[8,10]}:l.name==='Der große Kern'&&l.frost?{rime:true,gloves:[2.5,7.5],mug:[3,10]}:l.name==='Heimweg für einen Kern'&&l.goal==='home'?{rime:true,prints:[[9,7],[8.6,9],[8.4,11.2],[8.3,13.2],[5.2,13.6]],shelves:[[2.5,5.5],[7.5,5.5]],table:[9,13],bed:[1.95,13.75],cans:[[3,4],[8,6]]}:l.name==='Verweht'&&l.links?{pages:[[7,1],[5,7],[6,9]]}:l.cold?{rime:true,plant:[9,2],prints:[[13,19],[13,15.4],[7,15],[7,1.2],[10.2,1.1]]}:{})
const wants=q=>[...Object.keys(q.stands||{}).flatMap(k=>k==='buerste'?turns(k,0,3):k.startsWith('wischer')?turns(k,0,10):k==='kreuz'?turns(k,0,11):k==='schrauben'||k==='leer'?[]:[k]),...q.rad?turns('rad',0,5):[],...q.cloth?['rohrtuch']:[],...q.mail?['huelse0','huelse1']:[],...q.gantry?['portal0','portal1','ladung']:[]]
const FIELD=84.85 // pixels of one unit of the models
const things=['kessel','leine0','leine1','becher','tisch','bord',...Array.from({length:6},(_,i)=>'dose'+i)] // missions 18 and 20
// A rendered thing with its foot on a field: wide = fields its picture shows, high = how far above the foot the middle of the picture is.
function model(name,a,b,wide,high,up=0,flip=false){
  if(!loaded(name))return
  const [x,y]=iso(a,b),r=wide*FIELD/2
  c.save();c.translate(x,y-high*73.48-up);if(flip)c.scale(-1,1);c.drawImage(images[name],-r,-r,2*r,2*r);c.restore()
}
// Mission 18: a pair of gloves on a warm pipe. It goes dark when the core is taken, and when the light is back they are gone.
function gloves(g,[a,b],s){
  const k=frozen(g);if(k>=1)s.gone=true
  model('leine0',a,b,1.6,.7);if(!s.gone){const was=c.globalAlpha;c.globalAlpha=was*(1-k);model('leine1',a,b,1.6,.7);c.globalAlpha=was}
}
function mug(g,[a,b],t){ // it steams as long as it is warm
  model('becher',a,b,.84,.11,72)
  const [x,y]=iso(a,b),k=1-frozen(g)
  if(k>.05)for(let i=0;i<5;i++){const u=fraction(t*.3+i/5);glow(x+8*sin(t*1.3+i*2+u*4)*u,y-92-58*u,13+17*u,17+18*u,'#f2fafc',.95*k*Math.sin(u*Math.PI),'source-over')}
}
// Mission 20: a tin that rolls away from whoever flies past.
const WARM='#ffdca0'
function lamps(g,[x0,y0,x1,y1],lit,t){
  for(const p of g.objects){
    if(p.x<x0||p.x>x1||p.y<y0||p.y>y1||'#B'.includes(p.t))continue
    const k=p.y*32+p.x,[x,y]=iso(p.x,p.y)
    if(!lit.has(k)&&[g.player,g.other?.drone].some(d=>d&&Math.hypot(d.x-p.x,d.y-p.y)<.75))lit.set(k,t)
    const s=lit.has(k)?t-lit.get(k):-1,v=s<0?0:s<.5?(sin(s*61)>-.2?.35+s:.1):1 // an old tube: it flickers before it holds
    c.save();c.lineCap='round'
    const free=(u,v)=>!' #B'.includes(at(g.level,u,v)||' '),along=(free(p.x-1,p.y)+free(p.x+1,p.y))>=(free(p.x,p.y-1)+free(p.x,p.y+1))?1:-1
    c.beginPath();c.moveTo(x-22,y-11*along);c.lineTo(x+22,y+11*along);stroke('#05090c',9);stroke('#585d5a',5.5);stroke('#23292b',2.6)
    c.restore()
    if(v>0){glow(x,y,150,80,'#ffb04e',.5*v);glow(x,y,56,30,WARM,.55*v);c.save();c.lineCap='round';c.globalAlpha=v;c.beginPath();c.moveTo(x-21,y-10.5*along);c.lineTo(x+21,y+10.5*along);stroke(WARM,4);stroke('#fff6e2',1.8);c.restore()}
  }
}
// 1 right when the drone is there, dying away afterwards.
function nudge(g,s,x,y,t,near=1.3){
  if([g.player,g.other?.drone].some(d=>d&&Math.hypot(d.x-x,d.y-y)<near)){if(!s.near){s.near=true;s.at=t}}else s.near=false
  return s.at===undefined?0:Math.exp(-(t-s.at)*1.1)
}
// ---- what stands beside the ways home. s keeps its state.
const beside=(g,x,y,r)=>[g.player,g.other?.drone].some(d=>d&&Math.hypot(d.x-x,d.y-y)<r)
const above=(x,y,z)=>{const [u,v]=iso(x,y);return [u,v-z*73.48]}
const COLD='#d9f2f4',SPARK='#eef8ff'
function bolt([a,b],[u,v],k=1){ // a spark between two points, another one in every picture
  const n=Math.max(3,Math.round(Math.hypot(u-a,v-b)/16)),pts=[[a,b]];for(let i=1;i<n;i++)pts.push([a+(u-a)*i/n+(Math.random()-.5)*15,b+(v-b)*i/n+(Math.random()-.5)*15-14*Math.sin(i/n*Math.PI)]);pts.push([u,v])
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=k;line(pts,'#7fb8e088',8);line(pts,SPARK,2.6);c.restore();glow(u,v,24,22,'#cfe9ff',.45*k);glow(a,b,24,22,'#cfe9ff',.45*k)
}
function spray(x,y,n,k){ // a few drops or sparks that fall, k: 0 to 1 how long they have been flying
  for(let i=0;i<n;i++){const w=i*2.4+x,r=(18+i*13%34)*k,u=x+cos(w)*r*1.4,v=y+sin(w)*r*.5-60*k*(1-k)*(1+i%3*.3)+46*k*k;line([[u,v],[u-cos(w)*3,v-4]],SPARK+(k>.6?'77':'dd'),1.8)}
}
function cabinet(g,s,x,y,t,fell){ // fell: seconds since its fuse went, undefined before the gate is open
  model('schrank',x,y,2.4,.7)
  const out=fell>0;if(out&&!s.out){s.out=t;s.bang=true}
  if(out&&s.on===undefined&&fell>.5&&beside(g,x,y,1.75))s.on=t
  const up=s.on===undefined?-1:t-s.on
  for(let w=0;w<2;w++)for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const q=-.31+i*.095,[u,v]=w?above(x+.47,y-q,1.18-j*.1):above(x+q,y+.47,1.18-j*.1),n=i*3+j*7+w*5+x
    const lit=!out?sin(t*(1.1+n%4*.6)+n*1.7)>-.35:up>.08*(i+j*5)&&(up<1.1||sin(t*(1.1+n%4*.6)+n*1.7)>-.35)
    if(lit){oval(u,v,2.1,2.3,j?'#9fe4e6':COLD);glow(u,v,11,11,j?'#6fd0d6':COLD,.55)}
  }
  if(out&&t-s.out<.45){const k=(t-s.out)/.45,p=above(x+.1,y+.47,1);glow(...p,120*(1-k)+20,90*(1-k)+20,'#dff3ff',.9*(1-k));spray(...p,9,k)}
}
function failing([x,y],s,on,t){ // the lamp at the number gate. Hanging by its cable, a bad contact long before the gate opens
  const [u,v]=above(x,y-.1,2.15);if(on&&s.out===undefined)s.out=t
  const d=s.out===undefined?-1:t-s.out,k=d<0?(sin(t*2.1)+sin(t*3.7+1)>1.15?+(sin(t*47)>.1)*.8:sin(t*.83)>.93?.25:1):d<.16?1.9:0
  line([[u,v-190],[u,v-12]],'#0a1216',3.4);line([[u,v-190],[u,v-12]],'#35454c',1.4)
  path([[u-15,v],[u+15,v],[u+7,v-12],[u-7,v-12]]);fill('#3c4a4f');stroke('#0b1316',2);oval(u,v+1,11,4,k?'#f2fbfb':'#1a2529')
  if(k){const f=c.createLinearGradient(0,v,0,v+170);f.addColorStop(0,'#cfeef077');f.addColorStop(1,'#cfeef000');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,.55*k);path([[u-11,v],[u+11,v],[u+62,v+165],[u-62,v+165]]);fill(f);c.restore();glow(u,v+2,42*k,30*k,COLD,Math.min(1,.8*k));glow(u,v+160,110,54,'#a8dfe2',.3*Math.min(1,k))}
  if(d>=0&&d<.8)spray(u,v,14,d/.8)
}
function brush(g,s,x,y,t,dt){
  s.v??=0;const near=beside(g,x,y,2.1);s.v=near?Math.min(1,s.v+dt*3):Math.max(0,s.v-dt*.55);s.a=(s.a||0)+s.v*dt*26
  model('buerste'+Math.floor(s.a)%4,x,y,2.4,.7)
  if(s.v>.3)for(let i=0;i<7;i++){const u=fraction(t*1.9+i/7),w=i*2.1+Math.floor(t*1.9+i/7)*1.3,[a,b]=above(x,y,.35+(i*.37)%1),r=24+34*u;line([[a+cos(w)*r,b+sin(w)*r*.5+30*u*u],[a+cos(w)*(r-5),b+sin(w)*(r-5)*.5+30*u*u-3]],'#d5eef2'+(u>.6?'66':'bb'),1.7)}
}
function flaps(g,s,{exit,hall},x,y,t){
  s.at??=Array.from({length:8},(_,i)=>(i*3+1)%8);s.since??=-9;const there=beside(g,...exit,3.4),turn=there?'there':beside(g,...hall,1.3)?'in':s.turn==='there'?'away':s.turn
  if(turn!==s.turn){const first=s.turn===undefined&&turn===undefined;s.turn=turn;if(!first){s.n=(s.n||0)+1;s.since=t;s.to=s.at.map((_,i)=>there?0:(i*3+s.n*2+1)%8||4);s.click=true}}
  model('tafel',x,y,6.4,1.3)
  for(let i=0;i<8;i++){
    const u=t-s.since,end=.55+i*.13,run=u<end,f=run?Math.floor(u/.075):0,half=run?u/.075%1:1,way=run?(s.at[i]+f*3+i)%8:s.to?s.to[i]:s.at[i]
    const [a,b]=above(x-1.65+(i%4)*1.1,y+.19,1.93-(i>3?.66:0));c.save();c.transform(60,30,0,73.48,a,b)
    c.fillStyle=s.turn?'#bfc4ba':'#7d857f';c.fillRect(-.43,-.25,.86,.5)
    c.save();c.rotate(way*Math.PI/4);c.fillStyle='#10181b';c.beginPath();for(const [p,q] of [[.2,0],[.03,-.17],[.03,-.06],[-.19,-.06],[-.19,.06],[.03,.06],[.03,.17]])c.lineTo(p,q);c.fill();c.restore()
    if(run){c.fillStyle='#8b9188';c.fillRect(-.43,half<.5?-.25*(1-half*2):0,.86,half<.5?.25*(1-half*2):.25*(half*2-1))}
    c.fillStyle='#10181bcc';c.fillRect(-.43,-.008,.86,.016);c.restore()
    if(!run&&s.to)s.at[i]=s.to[i]
  }
}
function wiper(g,s,kind,x,y,t,dt,patient){
  const a=kind==='wischerx'?x+1:x,b=kind==='wischerx'?y:y+1,over=beside(g,a,b,.62),near=beside(g,a,b,patient?3.6:1.15)
  s.clean??=.8;s.up??=0;s.a??=x*.3;if(near){if(!s.near)s.click=true;s.last=t}s.near=near;if(over)s.clean=Math.max(0,s.clean-dt*4)
  const wait=near||s.last!==undefined&&t-s.last<.8;s.up=wait?Math.min(1,s.up+dt*4.5):Math.max(0,s.up-dt*1.6)
  if(!s.up){s.a+=dt*.95;s.clean=Math.min(1,s.clean+dt/7)}
  const spot=(r,k)=>{c.beginPath();for(const [i,[u,v]] of [[-r,-r],[r,-r],[r,r],[-r,r]].entries()){const [p,q]=iso(a+u,b+v);i?c.lineTo(p,q):c.moveTo(p,q)}c.closePath();c.globalAlpha=k};c.save()
  spot(.45,.16+.5*s.clean);c.fillStyle='#b4c9cd';c.fill();spot(.45,.5+.4*s.clean);c.strokeStyle='#e3eeee';c.lineWidth=1.6;c.stroke()
  const k=(t*.22+x*.37)%1;if(s.clean>.9&&k<.3){spot(.44,1);c.clip();const [p,q]=iso(a,b),d=-90+600*k;c.globalAlpha=.75;line([[p+d-22,q+44],[p+d+22,q-44]],'#ffffff',9)}
  c.restore();for(let i=0;i<16;i++){const f=clamp(1-s.clean*1.5+(i%5)*.1,0,1);if(f){c.globalAlpha=f*.8;const [p,q]=iso(a+fraction(i*.618)*.8-.4,b+fraction(i*.377+.2)*.8-.4);oval(p,q,3.5+i%3,1.9+i%3*.5,'#232c2b')}}c.globalAlpha=1
  model(kind+(s.up?7+Math.ceil(s.up*3):Math.floor(s.a*8)%8),x,y,3.2,.6)
}
function rinsing(g,s,fields,t){ // three bursts from both sides, only while she is there; then she shines for a moment
  const [x,y]=fields[0],here=beside(g,x+.5,y,1.05);if(here&&!s.in){s.at=t}s.in=here
  const u=s.at===undefined?9:t-s.at
  for(const [a,b] of fields)for(const e of [-1,1]){const [p,q]=iso(a,b+e*.47);oval(p,q,7,3.6,'#0a1114','#6e7f85',1.6)}
  if(u<1.6)for(const [a,b] of fields)for(const e of [-1,1])for(let j=0;j<3;j++){
    const d=u-j*.42;if(d<0||d>.6)continue
    for(let i=0;i<6;i++){const k=Math.min(1,d/.6*(.55+i*.09)),[p,q]=above(a+(i%3-1)*.1*k,b+e*(.47-.62*k),.1+1.15*k-.35*k*k);glow(p,q,11+27*k,11+22*k,'#e6f4f6',.85*(1-d/.6),'source-over');line([[p,q],[p-(i-2.5)*2,q+9]],SPARK+'cc',1.6)}
  }
  if(u>1.5&&u<3.2){const d=g.player,[p,q]=iso(d.x,d.y);for(let i=0;i<3;i++){const k=(u-1.6-i*.35)/.5;if(k<0||k>1)continue;const a=p+[-17,15,2][i],b=q-[46,58,30][i],r=15*Math.sin(k*Math.PI);line([[a-r,b],[a+r,b]],'#ffffff',1.8);line([[a,b-r],[a,b+r]],'#ffffff',1.8);glow(a,b,r+5,r+5,'#eafcff',.9)}}
}
const PITCH=Math.PI/24
function turnstile(g,s,x,y,t,dt,still){ // it turns on for a while after she has gone through, and it was turning when she came in
  s.a??=0;s.v??=0
  if(!s.seen&&!still&&beside(g,x,y,5.5)){s.seen=true;s.v=3.4}
  for(const d of [g.player,g.other?.drone]){
    if(!d)continue
    let q=d.x-x,r=d.y-y;const along=Math.abs(r)>Math.abs(q);if(along)[q,r]=[r,-q];if(s.along!==along){s.along=along;s.last=undefined} // she passes along x
    if(Math.abs(Math.abs(q)-1)>.5||Math.abs(r)>.75)continue
    const way=s.last!==undefined?Math.sign(r-s.last):0;s.last=r
    if(way){if(!s.push){s.push=true;s.clack=true}s.used=true;s.v=way*Math.sign(q)*5.2}
  }
  if(!beside(g,x,y,1.6)){s.push=false;s.last=undefined}
  s.v*=Math.exp(-dt*(Math.abs(s.v)<.5?1.6:.75));if(s.seen&&!s.used)s.v=Math.max(.7,s.v);else if(Math.abs(s.v)<.06)s.v=0
  s.a+=s.v*dt
  model('kreuz'+((Math.floor(s.a/PITCH)%12)+12)%12,x,y,2.4,.7)
}
function screws(x,y,k){ // an open crate full of them, k: it rattles
  const [u,v]=above(x,y,.86)
  path([[u,v-25],[u+46,v-2],[u,v+21],[u-46,v-2]]);fill('#0b1012')
  for(let i=0;i<46;i++){const a=i*2.4,r=Math.sqrt(i/46),p=u+cos(a)*r*36+k*Math.random()*3,q=v-3+sin(a)*r*16-(1-r)*13-k*Math.random()*5,w=i*1.9;line([[p-cos(w)*5,q-sin(w)*3],[p+cos(w)*5,q+sin(w)*3]],i%3?'#8d9a9c':'#a6784e',2.2);oval(p+cos(w)*5,q+sin(w)*3,2.5,2,i%4?'#c0cbcb':'#c08f62')}
}
function litter(s,t){ // the heap the cleaning machine pushes along
  const dx=cos(s.look),dy=sin(s.look),[u,v]=iso(s.x+dx*.5,s.y+dy*.5)
  glow(u,v+2,26,13,'#000308',.7,'source-over')
  for(let i=0;i<15;i++){const a=i*2.4,r=Math.sqrt(i/15),j=s.fast?sin(t*40+i*2)*1.4:0,p=u+cos(a)*r*17+j,q=v+sin(a)*r*8-(1-r)*7+j*.5,w=i*1.9+(s.fast?Math.floor(t*12+i)*.4:0);line([[p-cos(w)*3.6,q-sin(w)*2.2],[p+cos(w)*3.6,q+sin(w)*2.2]],i%3?'#98a5a7':'#a6784e',1.8);oval(p+cos(w)*3.6,q+sin(w)*2.2,1.9,1.5,'#c6d0d0')}
}
function loosecable([a,b],s,t){ // torn off somewhere above, it sparks now and then
  const [x,y]=iso(a,b),w=swings(t*1.3)*260,u=x+w,v=y-50,pts=[];for(let i=0;i<=12;i++){const k=i/12;pts.push([x+w*k*k+9*sin(k*5),y-330+280*k])}
  for(let i=0;i<12;i++){c.globalAlpha=Math.min(1,.06+i*.14);line(pts.slice(i,i+2),'#05090b',6.5);line(pts.slice(i,i+2),'#3a474c',3)}c.globalAlpha=1;for(const e of [-4,0,5])line([[pts[12][0],v-2],[pts[12][0]+e,v+9]],'#b98a63',1.5)
  const n=Math.floor(t/2.6),k=(t/2.6-n)*2.6-fraction(n*.618)*1.2;if(k>0&&k<.5){const p=[pts[12][0],v+9];if(k<.16)glow(...p,95,75,'#dff1ff',.95);spray(...p,12,k/.5);glow(p[0],y,90,42,'#a9d3f0',.5*(1-k*2))}
}
function journey(g,way,s,t,dt){ // the free hook: ahead of whoever is further, then it swings above its place
  if(!s.path){s.path=[way[0]];for(const [x,y] of way.slice(1)){let [a,b]=s.path.at(-1);while(a!==x||b!==y){a+=Math.sign(x-a);b+=Math.sign(y-b);s.path.push([a,b])}}s.u=0;s.v=0}
  const free=g.awake&&(g.tick-g.awake)/60>2.9;if(!free)return false
  const far=Math.max(...[g.player,g.other?.drone].filter(Boolean).map(d=>{let k=0,m=9;s.path.forEach(([x,y],i)=>{const q=Math.hypot(x-d.x,y-d.y);if(q<m){m=q;k=i}});return m<2?k:0})),n=s.path.length-1
  const to=Math.min(n,far+3.2),want=s.u<to?Math.min(4.6,1+(to-s.u)*2):0;s.v+=(want-s.v)*Math.min(1,dt*3.2);if(s.u>=n-.02&&!s.end){s.end=t;s.v=0}
  s.u=Math.min(n,s.u+s.v*dt);const i=Math.min(n-1,Math.floor(s.u)),f=s.u-i,[a,b]=s.path[i],[x,y]=s.path[i+1];s.x=a+(x-a)*f;s.y=b+(y-b)*f;s.lean=(s.lean||0)+((((x-a)-(y-b))*s.v*.017)-(s.lean||0))*Math.min(1,dt*3)
  return true
}
function hook(s,t){
  const [x,y]=iso(s.x,s.y),e=s.end?Math.exp(-(t-s.end)*.55)*.13*sin((t-s.end)*3.1):0
  c.save();c.translate(x,y-TOP-170);c.rotate(s.lean+e+swings(t)*.5);c.translate(-x,TOP+170-y);chain(x,y,40,true);c.restore()
  glow(x,y+2,26,13,'#000308',.6,'source-over')
}
function port(x,y,w,i,j,open,ink){ // a lid of a pigeonhole, hinged at its upper edge. w: 0 looks along y, 1 along x
  const q=-.28+.28*i,z=.26+.33*j,l=.1;c.beginPath()
  for(let n=0;n<14;n++){const a=n/14*tau,u=q+cos(a)*l,h=z+l-(l-sin(a)*l)*(1-open*.85),o=.47+open*.1*(1-sin(a))/2;c[n?'lineTo':'moveTo'](...(w?above(x+o,y-u,h):above(x+u,y+o,h)))}
  c.closePath();fill(ink);stroke('#10191c',1.3)
}
const TUBE=1.12
function pigeonholes(view,g,s,x,y,t){ // its lids rattle while she flies past, and the first time one capsule goes into the tube
  const k=nudge(g,s,x,y,t,1.45),n=x*7+y*5;model('fach',x,y,2.4,.5)
  for(let w=0;w<2;w++)for(let i=0;i<3;i++)for(let j=0;j<2;j++){const m=(n+i*5+j*3+w*4)%7;if(m<2)continue
    port(x,y,w,i,j,m<5?k*Math.max(0,sin((t-(s.at||0))*(13+m)+i*2+j)):0,m%2?'#33464c':m===4?'#7d8a88':'#40545a')}
  if(s.at===t&&!s.sent){s.sent=true;view.loose.mail.push({x,y,at:t})}
}
function tube(way,sent,t,dt,land){ // glass on the cabinets, and what rushes through it
  let all=0;const legs=way.slice(1).map((b,i)=>{const a=way[i],l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);all+=l;return {a,b,l,from:all-l}})
  const on=u=>{const q=legs.find(q=>u<=q.from+q.l)||legs.at(-1),f=Math.min(1,(u-q.from)/q.l);return [q.a[0]+(q.b[0]-q.a[0])*f,q.a[1]+(q.b[1]-q.a[1])*f,q.a[1]===q.b[1]]}
  const pts=way.map(([x,y])=>above(x,y,TUBE));pts.push(above(...way.at(-1),.9))
  c.save();c.lineJoin='round';c.globalAlpha=.8;line(pts,'#0a1418',17);line(pts,'#24414a',13.5);c.globalAlpha=1
  for(const s of sent){ // up out of the cabinet, along the tube, down into the basket
    if(s.u===undefined){const q=legs.find(({a,b})=>Math.min(a[0],b[0])<=s.x&&Math.max(a[0],b[0])>=s.x&&Math.min(a[1],b[1])<=s.y&&Math.max(a[1],b[1])>=s.y);s.u=q?q.from+Math.abs(s.x-q.a[0])+Math.abs(s.y-q.a[1]):0}
    const d=t-s.at-.18;if(d<0||s.done)continue
    if(!s.fall){s.u=Math.min(all,s.u+dt*Math.min(9,2+d*9));if(s.u>=all)s.fall=t}
    const [x,y,flat]=on(s.u),[u,v]=above(x,y,TUBE),f=s.fall?(t-s.fall)/.22:0;if(f>=1){s.done=true;land();continue}
    const im=images[flat?'huelse0':'huelse1'];if(im)c.drawImage(im,u-21,v-21+26*f,42,42);if(!f)glow(u,v,26,18,COLD,.35)
  }
  line(pts.map(([a,b])=>[a-1,b-4]),'#d9f2f455',2.6);line(pts.map(([a,b])=>[a,b+5]),'#9fc6cc2e',1.6)
  for(const q of legs)for(let i=0;i<=q.l;i++){const [x,y]=on(Math.min(all,q.from+i)),[u,v]=above(x,y,TUBE);oval(u,v,4.5,9.5,'#2e4046')}
  c.restore()
}
const eased=(u,d)=>u<=0?0:u>=d?1:.5-.5*Math.cos(Math.PI*u/d)
// Its round, in seconds: up, over to the scale, down, weighed, up, back, down, a rest. Nobody is there who wants to know the weight. It waits for whoever
// is in the way of a leg or of the load: nobody can be hurt by it.
const ROUND=[.6,2.6,.5,1.9,.5,2.6,.5,1.1]
function gantry(g,[x,from,to],s,t,dt){
  s.u??=0;s.y??=from
  let n=0,u=s.u;while(u>=ROUND[n]){u-=ROUND[n];n++}
  const way=n===1?1:n===5?-1:0,near=[g.player,g.other?.drone].some(d=>d&&[-2,0,2].some(k=>Math.abs(d.x-x-k)<.8)&&(d.y-s.y)*way>-.6&&(d.y-s.y)*way<1.7)
  s.pace=(s.pace??1)+((way&&near?0:1)-(s.pace??1))*Math.min(1,dt*7);if(s.pace<.02)s.pace=0
  s.u=(s.u+dt*s.pace)%ROUND.reduce((a,b)=>a+b)
  const k=eased(u,ROUND[n]),was=s.y
  s.y=n===1?from+(to-from)*k:n===5?to+(from-to)*k:n>1&&n<5?to:from
  s.up=.22*(n===0||n===4?k:n===1||n===5?1:n===2||n===6?1-k:0)
  s.lean=(s.lean||0)+((s.y-was)/Math.max(dt,.001)*.03-(s.lean||0))*Math.min(1,dt*4)
  const on=n===3;if(on!==!!s.on){s.on=on;s.turned=t;if(on)s.slam=true}
}
function rails([x,from,to]){
  for(const a of [x-2.02,x+2.02]){const p=iso(a,from-.95),q=iso(a,to+.95);line([p,q],'#05090b',8);line([[p[0],p[1]-2],[q[0],q[1]-2]],'#7c8a8e',2.6);for(const e of [p,q])oval(e[0],e[1]-2,7,5,'#27343a')}
}
function freight([x],s,t){ // the container on its hook
  const w=s.up>.02?-s.lean+.012*sin(t*2.6)*s.up*4:0,[a,b]=above(x,s.y,3),k=.86+s.up
  c.save();c.translate(a,b);c.rotate(w);c.translate(-a,-b);model('ladung',x,s.y,2.4,.7+k)
  const top=above(x,s.y,k+.99)[1]+40;for(let v=top-100,i=0;v>b-4;v-=11,i++)link(a,v,i%2)
  if(images.haken)c.drawImage(images.haken,a-121.2,top-121.2,242.4,242.4);c.restore()
}
function scale(g,s,x,y,load,t){ // the big hand jumps when the container lands, falls back without it, and trembles when she comes by; the small one stays where it is
  model('waage',x,y,2.4,.9)
  const [u,v0]=above(x,y,1.42),v=v0+4,d=load.turned===undefined?-1:t-load.turned,near=nudge(g,s,x,y,t,1.3)
  const f=Math.exp(-d*2.4)*cos(d*9),e=d<0?0:load.on?1-f:Math.max(-.05,f),hand=(w,l,ink,b)=>{const a=-Math.PI/2+w;line([[u-cos(a)*7,v-sin(a)*6],[u+cos(a)*l,v+sin(a)*l*.87]],ink,b)}
  hand(1.1,19,'#6c6a60',2.2);hand(-2.27+3.3*e+.16*near*sin((t-(s.at||0))*21),29,'#10181b',3.2);oval(u,v,4,3.6,'#10181b')
}
function stand(view,g,kind,s,p,x,y,t,dt){
  if(kind==='schrank'){const all=view.props.stands.schrank,i=all.findIndex(([a,b])=>a===p.x&&b===p.y),f=view.loose.fuse;if(!i&&f.out!==undefined&&f.go===undefined&&beside(g,p.x,p.y,4.2))f.go=t;cabinet(g,s,p.x,p.y,t,f.go===undefined?undefined:t-f.go-.1-i*.17);if(s.bang){s.bang=false;view.kicked=p}}
  else if(kind==='waage')scale(g,s,p.x,p.y,view.loose.gantry,t)
  else if(kind==='leer');
  else if(kind==='bank')model('bank',p.x,p.y,2.4,.5,0,true)
  else if(kind==='tafel'){flaps(g,s,view.props.board,p.x,p.y,t);if(s.click){s.click=false;view.rattled=p}}
  else if(kind==='stapel')model('stapel',p.x,p.y,2.4,.5)
  else if(kind.startsWith('wischer')){const q=view.props.patient;wiper(g,s,kind,p.x,p.y,t,dt,q&&q[0]===p.x&&q[1]===p.y);if(s.click){s.click=false;view.kicked=p}}
  else if(kind==='spule')model('spule',p.x,p.y,2.4,.7)
  else if(kind==='buerste')brush(g,s,p.x,p.y,t,dt)
  else if(kind==='gelaender')model('gelaender',p.x,p.y,2.4,.7,0,(k=>k(1,0)>k(0,1))((a,b)=>(at(g.level,p.x+a,p.y+b)==='B')+(at(g.level,p.x-a,p.y-b)==='B'))) // turned where it leads along x
  else if(kind==='fach')pigeonholes(view,g,s,p.x,p.y,t)
  else if(kind==='korb'){const k=nudge(g,s,p.x,p.y,t),l=s.hit===undefined?0:Math.exp(-(t-s.hit)*7);c.save();c.translate(x,y);c.rotate(.02*k*sin(t*23)+.03*l*sin(t*50));c.translate(-x,-y);model('korb',p.x,p.y,2.4,.5,3*l);c.restore()}
  else if(kind==='kreuz'){turnstile(g,s,p.x,p.y,t,dt,view.props.still?.some(([a,b])=>a===p.x&&b===p.y));if(s.clack){s.clack=false;view.kicked=p}}
  else if(kind==='schrauben'){const k=nudge(g,s,p.x,p.y,t,1.4);sprite('crate',x,y,1,p.x);screws(p.x,p.y,k>.25?1:0);if(s.at===t)view.kicked=p}
}
function leaping(g,[[a,b],coils],t){ // the wave has run into the first coil: on from ball to ball, towards the exit
  const u=trap(g,{x:a,y:b})/60,top=([x,y],i)=>above(x+[-.2,.2,-.06][i],y+[.2,.02,-.22][i],1.4)
  coils.forEach((q,i)=>{const k=u-i*.16;if(k<0||k>.55)return;const on=1-k/.55
    for(let j=0;j<3;j++)glow(...top(q,j),20,20,'#cfe9ff',.6*on);glow(...iso(q[0],q[1]+.9),120,58,'#9ccdf0',.45*on)
    if(k<.22){bolt(top(q,0),top(q,1),.9);if(coils[i+1])bolt(top(q,1),top(coils[i+1],0))}})
}
function wreck(g,p,x,y,s,t){
  const n=Math.round(p.x*5+p.y*3),side=n%2?1:-1,k=nudge(g,s,p.x,p.y,t)
  glow(x,y+3,62,31,'#00030a',.75,'source-over')
  c.save();c.translate(x,y+4);c.rotate(side*.09+k*.05*sin((t-(s.at||0))*13));c.translate(-x,-y-4)
  const put=(key,u,v)=>{const q=greyed(key,.34,.7),w=101.82*SIZE.kette;if(q)c.drawImage(q,u-w,v-w-26.45*SIZE.kette,2*w,2*w)}
  put('raupe'+(n%4)+'_'+n%12,x,y-9)
  c.translate(x,y-20);c.rotate(side*(.2+k*.09*sin((t-(s.at||0))*9+1)));c.translate(-x,20-y)
  put('kopfaus'+(n*3+2)%16,x+side*5,y-5)
  c.restore()
}
// A rendered picture without its colour, darker. Not with `filter`, Safari does not know it.
const dull={}
function greyed(key,dark=.1,left=.2){
  if(dull[key])return dull[key]
  const i=images[key];if(!i?.width)return null
  const o=document.createElement('canvas'),x=o.getContext('2d');o.width=i.width;o.height=i.height
  x.drawImage(i,0,0);x.globalCompositeOperation='saturation';x.globalAlpha=1-left;x.fillStyle='#808080';x.fillRect(0,0,o.width,o.height)
  x.globalCompositeOperation='multiply';x.globalAlpha=dark;x.fillStyle='#000';x.fillRect(0,0,o.width,o.height)
  x.globalCompositeOperation='destination-in';x.globalAlpha=1;x.drawImage(i,0,0)
  return dull[key]=o
}
function bulk(g,[a,b,side],s,x,y,t,dt,slam,jams){
  const near=beside(g,a,b,1.45);s.k??=0
  if(near){s.since??=t;s.shut=false;const u=t-s.since,to=jams&&u<.62?u<.2?.34:u<.5?.12:.3:1;s.k+=clamp(to-s.k,-dt*6,dt*5.5);if(jams&&!s.stuck&&u>.2){s.stuck=true;slam?.()}}
  else{s.since=undefined;s.stuck=false;if(s.k>0){s.v=(s.v||0)+dt*16;s.k=Math.max(0,s.k-s.v*dt);if(!s.k){s.v=0;s.at=t;s.shut=true;slam?.()}}}
  const jolt=s.at===undefined?0:Math.exp(-(t-s.at)*9)*sin((t-s.at)*60)*2.2,shake=jams&&near&&t-s.since<.62?sin(t*70)*1.6:0,open=greyed('torD1'+side),shut=greyed('torD0'+side);if(!open||!shut)return
  const put=i=>c.drawImage(i,x-101.82+shake,y-101.82-26.45+jolt,203.64,203.64)
  put(open)
  if(s.k<1){c.save();c.beginPath();c.rect(x-102,y-140,204,140-4+28-118*s.k);c.clip();put(shut);c.restore()} // the shutter goes up into its frame
  // its lamp: on while nobody is near, a bad contact while it opens, off once it has fallen shut behind her
  const dark=s.at!==undefined&&!near,v=dark?0:near?(sin(t*53)+sin(t*31)>-.5?1:.15):.85,q=y-99+jolt
  c.beginPath();c.roundRect(x-15,q-5,30,10,4);fill('#0a1216');stroke('#6f8087',1.6);c.beginPath();c.roundRect(x-11,q-2.6,22,5.2,2.6);fill(v>.3?'#f0fbfb':'#1c292e')
  if(v){glow(x,q,50,30,COLD,.8*v);glow(x,y+6,150,76,'#a8dfe2',.34*v)}
  const u=s.at===undefined?9:t-s.at;if(u<.9)for(const e of [-1,1])for(let i=0;i<5;i++){const k=u/.9*(.6+i*.1);glow(x+e*(30+52*k)*(side==='x'?1:.8),y+e*(side==='x'?15+26*k:-15-26*k)-4-10*k,10+22*k,8+13*k,'#dfeef0',.42*(1-u/.9),'source-over')} // pressure let out below
}
// `u` counts fields along its way. It sweeps in small circles, makes room when somebody comes up behind it, and trundles back when nobody is near.
function sweep(g,way,s,t,dt){
  if(!s.path){
    s.path=[way[0]];for(const [x,y] of way.slice(1)){let [a,b]=s.path.at(-1);while(a!==x||b!==y){a+=Math.sign(x-a);b+=Math.sign(y-b);s.path.push([a,b])}}
    s.u=0;s.to=0;s.turn=0
  }
  const n=s.path.length-1,on=u=>{const i=Math.min(n-1,Math.floor(u)),f=u-i,[a,b]=s.path[i],[x,y]=s.path[i+1];return [a+(x-a)*f,b+(y-b)*f,x-a,y-b]}
  const [a,b]=on(s.u),d=Math.hypot(g.player.x-a,g.player.y-b)
  if(d<1.75&&s.to<=s.u+.6&&s.u<n){s.to=Math.min(n,Math.ceil(s.u)+4);s.from=t}
  else if(d>7&&s.u>0&&s.to>=s.u)s.to=Math.max(0,s.u-.01)
  const flee=s.to>s.u,wait=t-(s.from??-9)<.12
  if(flee&&!wait)s.u=Math.min(s.to,s.u+dt*Math.min(5.6,1+9*(t-s.from)))
  else if(s.to<s.u){s.u=Math.max(0,s.u-dt*.9);s.to=d>5?Math.max(0,s.u-.01):s.u}
  const [x,y,p,q]=on(s.u),end=s.u>=n-.01,idle=!flee&&s.to===s.u||end,r=idle&&!end?.16:0
  s.turn+=dt*(end?0:idle?1.5:0)
  s.look=flee&&!end?Math.atan2(q,p):s.to<s.u?Math.atan2(-q,-p):end?s.look:s.turn
  s.x=x+(end?.22:0)+r*cos(s.turn);s.y=y+(end?-.3:0)+r*sin(s.turn);s.fast=flee&&!wait
}
function sweeper(s,x,y,t){
  c.save();c.translate(x,y);c.scale(1.45,1.45);c.translate(-x,-y)
  const dx=cos(s.look)-sin(s.look),dy=(cos(s.look)+sin(s.look))/2,z=y
  glow(x,y+2,50,26,'#000308',.8,'source-over')
  for(const e of [-1,1]){ // two brushes at the front
    const u=x+dx*12-e*dy*13,v=y+dy*12+e*dx*3.4-1,w=t*(s.fast?26:9)*e
    for(let i=0;i<5;i++)line([[u,v],[u+cos(w+i*1.257)*8,v+sin(w+i*1.257)*4]],'#c4cbc3',1.5)
  }
  oval(x,z-3,19,10,'#1a2327','#05090b',2);c.fillStyle='#5d6c70';c.fillRect(x-19,z-9,38,6);oval(x,z-9,19,10,'#9fadab','#121b1e',1.6);oval(x,z-10,11,5.6,'#6c7a7b','#1a2528',1.2)
  line([[x-dx*3-dy*8,z-9.5-dy*3+dx*3],[x-dx*3+dy*8,z-9.5-dy*3-dx*3]],'#3a484b',2.6) // a worn stripe
  const u=x-dx*14,v=z-7-dy*14,shine=s.fast?1:.6 // its lamp, at the back
  oval(u,v,3.4,2.8,'#dfe6e4');glow(u,v,30,22,'#cfdcdc',.5*shine)
  c.restore()
}
function roll(g,s,dt,kick){
  const free=(x,y)=>{const t=at(g.level,Math.round(x),Math.round(y));return t!==' '&&!solid(g,Math.round(x),Math.round(y))}
  for(const d of [g.player,g.other?.drone]){
    if(!d||s.v>.6)continue
    const dx=s.x-d.x,dy=s.y-d.y,l=Math.hypot(dx,dy);if(l>.62)continue
    const along=Math.abs(dx)>Math.abs(dy),way=along?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1]
    const ways=[way,[-way[1],way[0]],[way[1],-way[0]]].filter(([a,b])=>free(s.x+a*.9,s.y+b*.9));if(!ways.length)continue
    s.d=ways[0];s.v=3.4;s.lies=true;kick?.()
  }
  if(!s.v)return
  const nx=s.x+s.d[0]*s.v*dt,ny=s.y+s.d[1]*s.v*dt
  if(free(nx+s.d[0]*.3,ny+s.d[1]*.3)){s.x=nx;s.y=ny;s.turn+=s.v*dt/.052/tau*5*.25}else{s.d=[-s.d[0],-s.d[1]];s.v*=.35;kick?.()}
  s.v=Math.max(0,s.v-dt*2.3)
}
function tin(s,name='dose'){
  const [x,y]=iso(s.x,s.y);glow(x,y+2,15,8,'#000308',.7,'source-over')
  model(name+(s.lies?1+((Math.floor(s.turn)%5)+5)%5:0),s.x,s.y,name==='rad'?1:.6,.06,0,!!s.d?.[1])
}
// Where it is dark until the big core has been near: rooms keep the light it brought.
function warmth(g,s){
  const q=loose(g)||(g.core?.at!=null?{x:g.core.at%32,y:g.core.at>>5}:null)
  if(q)for(const p of g.objects)if(Math.hypot(p.x-q.x,p.y-q.y)<3.6)s.add(p.y*32+p.x)
}
// Mission 14: a knitted hat that flies with the wind as far as it can and lies still without it, and a scarf on a pipe that shows whether
// it blows. Nobody can touch them, nobody has to.
function hat(g,[x0,y0],s,dt,t){
  s.at??={x:x0,y:y0}
  const field=(x,y)=>air(g).draught.get(Math.round(y)*32+Math.round(x)),d=field(s.at.x,s.at.y)
  s.v??=0
  if(d!==undefined){
    const [dx,dy]=dirs[d],n={x:Math.round(s.at.x)+dx,y:Math.round(s.at.y)+dy},free=field(n.x,n.y)!==undefined
    const left=free?1:Math.max(0,(Math.round(s.at.x)-s.at.x)*dx+(Math.round(s.at.y)-s.at.y)*dy+.18)
    s.v=left>0?Math.min(6.5,s.v+dt*9):0
    s.at.x+=dx*Math.min(left||0,s.v*dt);s.at.y+=dy*Math.min(left||0,s.v*dt);s.blown=1
  }else{s.v=Math.max(0,s.v-dt*14);s.blown=Math.max(0,(s.blown||0)-dt*2.5)}
  s.turn=(s.turn||0)+s.v*dt*1.5
  s.high=(s.high||0)+((s.v>.4?1:0)-(s.high||0))*Math.min(1,dt*6)
}
function cap(x,y,s,t){ // werkzeug/spuren.py
  if(!loaded('muetze'))return
  const high=s.high||0,r=FIELD*.72,h=y-11-high*(26+7*sin(t*8))
  glow(x,y+2,40-12*high,20-6*high,'#000308',.6-.25*high,'source-over')
  c.save();c.translate(x,h);c.rotate(high*sin(s.turn*2.1)*.6+(s.blown&&!high?sin(t*13)*.06:0));c.drawImage(images.muetze,-r,-r,2*r,2*r);c.restore()
}
// The pages of a script that fly with the wind like the hat, and lie flat on the floor where it leaves them.
function page(x,y,s,t){
  const high=s.high||0,w=17,h=24
  x+=26*(1-high);y+=9*(1-high)
  glow(x,y+2,26-8*high,13-4*high,'#000308',.6-.25*high,'source-over')
  c.save();c.translate(x,y-3-high*(34+9*sin(t*7+s.n)));c.scale(1,.5+high*.35*sin(s.turn*3.1+s.n));c.rotate(.5+s.n*1.3+high*sin(s.turn*1.7)*1.2)
  c.fillStyle='#b9b4a2';c.fillRect(-w,-h,2*w,2*h);c.fillStyle='#8d8a7d';c.fillRect(-w,h-3,2*w,3)
  c.fillStyle='#4a4c4c';c.fillRect(-9,-h+6,18,3) // a heading in the middle, below it what is said, like in every script
  for(let i=0;i<5;i++)c.fillRect(-12+(i%2)*3,-h+15+i*6,[22,16,24,13,19][(i+s.n)%5],1.6)
  c.restore()
}
function scarf(g,[a,b],s,t,dt){ // tied to a pipe over the hall
  const on=air(g).draught.has(b*32+a);s.k=(s.k||0)+((on?1:0)-(s.k||0))*Math.min(1,dt*(on?5:3));s.n=(s.n||0)+dt*13
  if(!loaded('schal0'))return
  const [x,y]=iso(a-.25,b),r=FIELD,name=s.k>.5&&loaded('schal6')?'schal'+(1+Math.floor(s.n)%6):'schal0'
  c.drawImage(images[name],x-r,y-1.05*73.48-r,2*r,2*r)
}
// Mission 15: a pane that fogs in the rhythm of a breath, without a fan. Nobody is to be seen behind it.
const breathing=t=>{const u=(t%4.6)/4.6;return u<.3?soft(u/.3):u<.42?1:Math.max(0,1-(u-.42)/.5)}
function breath(x,y,t){
  const k=breathing(t);if(k<.02)return
  c.save();path([[x+58,y-70],[x+2,y-42],[x+2,y+26],[x+58,y-1]]);c.clip() // the side that looks outwards
  c.translate(x+31,y-24);c.transform(1,-.5,0,1,0,0);c.scale(.55+.45*soft(Math.min(1,k*1.3)),.55+.45*soft(Math.min(1,k*1.3)))
  const f=c.createRadialGradient(0,0,3,0,0,25);f.addColorStop(0,'rgba(232,244,247,'+.86*k+')');f.addColorStop(.55,'rgba(214,232,237,'+.6*k+')');f.addColorStop(1,'rgba(205,226,232,0)')
  c.beginPath();c.arc(0,0,26,0,tau);fill(f);c.restore()
}
// Mission 16: somebody has tied a grey cloth round the tube.
function cloth(x,y){part('rohrtuch',x,y,PIPE-.1,1.6)} // werkzeug/spuren.py
// Where it freezes: rime on the floor, thickest along the walls. The big core melts it for good, so its way stays visible as a dark wet
// trail. What was pressed into the rime goes with it.
function rime(g,{left,top,w,h},prints){
  const k=.8,a=sheet(w*k,h*k),x=a.getContext('2d'),was=c,rng=random(77);c=x
  x.scale(k,k);x.translate(-left,-top)
  const floor=g.objects.filter(p=>!stone.includes(p.t)&&p.t!==' ')
  const shape=()=>{x.beginPath();for(const p of floor){const [u,v]=iso(p.x,p.y);x.moveTo(u-60,v);x.lineTo(u,v-30);x.lineTo(u+60,v);x.lineTo(u,v+30);x.closePath()}}
  x.save();shape();x.clip()
  x.globalAlpha=.27;rect(left,top,w,h,'#b4d6e2')
  const lay=(what,size,al)=>{x.save();x.globalAlpha=al;x.scale(size,size/2);x.fillStyle=x.createPattern(what,'repeat');x.fillRect(left/size,top*2/size,w/size,h*2/size);x.restore()}
  lay(frosty[0],3.1,.4);lay(frosty[1],.9,.2)
  x.globalAlpha=1
  for(const p of floor)for(const [dx,dy] of dirs){
    const t=at(g.level,p.x+dx,p.y+dy);if(!stone.includes(t)&&t!==' ')continue
    for(let i=0;i<3;i++){const s=rng()-.5,[u,v]=iso(p.x+dx*(.47-rng()*.1)+(dy?s:0),p.y+dy*(.47-rng()*.1)+(dx?s:0));glow(u,v,24+rng()*20,11+rng()*8,'#e9f7fb',.5,'source-over')}
  }
  x.globalCompositeOperation='destination-out'
  let side=1,left0=0
  for(let i=1;i<(prints?.length||0);i++){ // one step every half field, left and right in turns
    const [a0,b0]=prints[i-1],[a1,b1]=prints[i],d=Math.hypot(a1-a0,b1-b0),e=[(a1-a0)/d,(b1-b0)/d]
    for(let q=left0;q<d;q+=.55){
      side=-side;const m=[a0+e[0]*q-e[1]*.13*side,b0+e[1]*q+e[0]*.13*side]
      for(const [from,to,wide] of [[-.2,-.08,.075],[-.03,.2,.095]]){
        const ring=[];for(let n=0;n<12;n++){const z=n/12*tau,l=(from+to)/2+(to-from)/2*cos(z),o=wide*sin(z);ring.push(iso(m[0]+e[0]*l-e[1]*o,m[1]+e[1]*l+e[0]*o))}
        path(ring);fill('#000000d0')
      }
    }
  }
  x.restore();c=was
  return {a,k,left,top,w,h,at:null}
}
// The fields of the rooms where somebody freezes: the walls before them stay transparent, everybody has to see the switch in there.
function inside(g){
  const m=new Set(g.guards.filter(b=>b.cold).map(b=>b.y*32+b.x))
  for(const k of m)for(const [a,b] of dirs)if(!solid(g,k%32+a,(k>>5)+b))m.add(k+a+b*32)
  return m.size?[...m].map(k=>iso(k%32,k>>5)):null
}
function melt(r,g,dt){ // along the way it came since the last picture, and slowly more where it stays
  const q=loose(g),was=r.at;r.at=q?{x:q.x,y:q.y}:null;if(!q)return
  const far=was?Math.hypot(q.x-was.x,q.y-was.y):0,n=far>3?0:Math.ceil(far/.12),x=r.a.getContext('2d')
  const drop=(a,b,k)=>{
    const [u,v]=iso(a,b);x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-out';x.translate((u-r.left)*r.k,(v-r.top)*r.k);x.scale(112*r.k,56*r.k)
    const f=x.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'rgba(0,0,0,'+k+')');f.addColorStop(.5,'rgba(0,0,0,'+k*.6+')');f.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=f;x.fillRect(-1,-1,2,2);x.restore()
  }
  for(let i=1;i<=n;i++)drop(was.x+(q.x-was.x)*i/n,was.y+(q.y-was.y)*i/n,.2)
  if(!n)drop(q.x,q.y,Math.min(.3,dt*1.2))
}
// A plant in a tin on the wall beside the place of the big core: it stands up in the warmth and hangs its head without.
function plant(x,y,k,t){
  const h=y-73
  glow(x,h+4,26,12,'#000308',.6,'source-over')
  const leaf=(x0,y0,a,l,wide,col)=>{c.save();c.translate(x0,y0);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-wide,l,0);c.quadraticCurveTo(l*.5,wide,0,0);fill(col);stroke('#16301f',1);c.restore()}
  const mix=(a,b)=>'rgb('+a.map((v,i)=>Math.round(b[i]+(v-b[i])*k)).join()+')',green=mix([104,170,88],[122,118,74]),dark=mix([66,128,70],[92,88,58])
  const sway=.03*sin(t*1.3),bend=(1-k)*1.9
  let u=x,v=h-20,a=-Math.PI/2+sway
  const pts=[[u,v]]
  for(let i=0;i<9;i++){a+=bend/9*(i>2?1.35:.3);u+=5.4*cos(a);v+=5.4*sin(a);pts.push([u,v])}
  line(pts,'#1b3323',5);line(pts,dark,3)
  for(const [i,s,l] of [[3,-1,17],[4,1,18],[6,-1,16],[7,1,15],[9,-.35,15],[9,.5,14]]){const q=pts[i],b=Math.atan2(q[1]-pts[i-1][1],q[0]-pts[i-1][0]);leaf(q[0],q[1],b+s*(.95+(1-k)*.75),l,5+k*1.6,i%2?green:dark)}
  path([[x-13,h-21],[x-11,h+3],[x+11,h+3],[x+13,h-21]]);const f=c.createLinearGradient(x-13,0,x+13,0);f.addColorStop(0,'#59676b');f.addColorStop(.35,'#a9b6b7');f.addColorStop(1,'#38454a');fill(f);stroke('#111a1e',1.2)
  c.beginPath();c.ellipse(x,h+3,11,4.5,0,0,Math.PI);fill('#4a575b')
  c.beginPath();c.ellipse(x,h-21,13,5,0,0,tau);fill('#2a2018');stroke('#8d9a9b',1.4)
  for(const z of [-13,-6])line([[x-12,h+z],[x,h+z+3.4],[x+12,h+z]],'#2c383c70',1)
}
// A guard that freezes: white on its lid, it shakes, and now and then steam comes out of its joints.
function icy(p,x,z,time,warm){
  const seed=p.x*3+p.y,u=(time+seed)%3.4/3.4
  c.save()
  if(warm<1){
    c.globalAlpha=1-warm
    c.beginPath();c.moveTo(x-25,z-55);c.quadraticCurveTo(x-20,z-73,x,z-75);c.quadraticCurveTo(x+20,z-73,x+25,z-55)
    for(let i=0;i<7;i++){const q=x+25-(i+.5)*50/7;c.lineTo(q,z-55+7+9*scatter(seed+i));c.lineTo(x+25-(i+1)*50/7,z-56+3*sin(i))}
    c.closePath();const f=c.createLinearGradient(0,z-76,0,z-42);f.addColorStop(0,'#f4fcffee');f.addColorStop(1,'#a9d3e2a0');fill(f)
  }
  c.restore()
  if(u<.5&&warm<.6){const q=u/.5;glow(x+20+16*q,z-40-20*q,8+15*q,7+11*q,'#d9ecf2',.4*(1-q),'source-over')}
}
function bedding([a,b]){
  const [x,y]=iso(a,b),r=1.12*FIELD
  glow(x,y+4,92,48,'#000308',.75,'source-over');glow(x,y-6,150,84,'#ffb070',.3)
  if(images.decke)c.drawImage(images.decke,x-r,y-11-r,2*r,2*r)
  glow(x+8,y-20,96,54,'#ffa860',.2)
}
// A room behind a pane (werkzeug/spuren.py). A guard sleeps on the bench, an arm comes out of the dark, puts the red
// part on its face, and the eyes are red. s: seconds since it began, below 0 nothing happens. After a while the lamp fails, and
// when it burns again everything lies there as before.
const SHOP={on:3.1,out:13.5,again:25,end:27}
function workshop([a0,b0],s,t){
  const [x,y]=iso(a0,b0),P=(a,b,z)=>[x+(a-b)*60,y+(a+b)*30-z*73.48],[mx,my]=P(0,-.3,.95)
  const pic=(img,w,[u,v]=[0,0])=>{if(!img)return;const r=w*FIELD/2;c.drawImage(img,mx-r+u,my-r+v,2*r,2*r)},wrap=(a,b,z)=>{const [u,v]=P(a,b,z);return [u-x,v-y]}
  const flicker=s>SHOP.on&&s<SHOP.on+.8?sin(s*61)>-.1:s>SHOP.on,red=s>SHOP.on&&s<SHOP.end-1.5?flicker?1:.15:0
  const lamp=s<SHOP.out?1:s<SHOP.out+.7?+(sin(s*53)>.2):s<SHOP.again?0:s<SHOP.again+.6?+(sin(s*47)>.1):1,fresh=s>SHOP.again-1
  pic(images.werk,3.2)
  const pane=[P(-.885,.06,.47),P(.885,.06,.47),P(.885,.06,1.675),P(-.885,.06,1.675)],[lx,ly]=P(.01,-.159,1.062)
  c.save();path(pane);c.clip()
  const near=soft(since(s,0,2.1)),press=soft(since(s,2.6,.45)),gone=soft(since(s,3.7,1.7)) // it comes, puts it on, goes
  const breath=.6+.4*sin(t*1.3)
  const on=s>=2.9&&!fresh
  if(!on)for(const [a,b,z] of [[-.032,-.043,.844],[.13,-.131,.844]]){ // asleep like every guard that ran out: two closed arcs, breathing
    const [u,v]=P(a,b,z);glow(u,v,13,8,'#8fc9d4',.05*breath)
    c.beginPath();c.ellipse(u,v-1.5,5.6,4.4,0,.12*Math.PI,.88*Math.PI);c.globalAlpha=.55+.4*breath;stroke('#c4f0f6',2.1);c.globalAlpha=1
  }
  if(s>=0&&s<5.6){
    const way=wrap(1.5*(1-near)+.12*(1-press),-.9*(1-near)-.10*(1-press),.7*(1-near)+.07*(1-press)+.05*sin(t*2.3)*(1-near)),back=wrap(1.5*gone,-.9*gone,.55*gone)
    const hand=[way[0]+back[0],way[1]+back[1]]
    c.globalAlpha=.25*lamp;pic(images.werkarm,2,[hand[0]+20,hand[1]-13]);c.globalAlpha=1 // its shadow on the wall
    if(!on)pic(images.werkteil0,3.2,way)
    else pic(red>.5?images.werkteil1:images.werkteil0,3.2)
    pic(images.werkarm,2,hand)
  }else if(on)pic(red>.5?images.werkteil1:images.werkteil0,3.2)
  if(lamp<1)path(pane),fill('rgba(3,7,9,'+.86*(1-lamp)+')')
  if(red&&!fresh){
    const k=red*(s>SHOP.again-6?Math.max(0,1-(s-SHOP.again+6)/4):1)*(.9+.1*sin(t*2.6))
    glow(lx,ly,75,66,red>.5?'#ff3039':'#5a1014',.75*k);glow(lx,ly,62,3.5,'#ff3039',.8*k);glow(lx,ly,11,10,'#ffb0a8',.9*k)
    c.globalAlpha=.16*k;c.globalCompositeOperation='lighter';path(pane);fill('#ff2a20');c.globalCompositeOperation='source-over';c.globalAlpha=1
  }
  // The glass: what stands before it is mirrored a little, dirt in the corners, two old scratches.
  const f=c.createLinearGradient(pane[3][0],pane[3][1],pane[1][0],pane[1][1]);f.addColorStop(0,'#a8e6f438');f.addColorStop(.45,'#7fb9c80c');f.addColorStop(1,'#a8e6f41c')
  path(pane);fill(f)
  for(const [a,w] of [[-.55,.2],[-.24,.07],[.5,.13]]){path([P(a,.06,.4),P(a+w,.06,.4),P(a+w+.42,.06,1.7),P(a+.42,.06,1.7)]);fill('#d3f4fb1f')}
  line([P(-.7,.06,.8),P(-.5,.06,.95)],'#e6fbff50',.9);line([P(.55,.06,1.35),P(.75,.06,1.2)],'#e6fbff40',.8)
  c.globalAlpha=.3;for(const [a,z] of [[-.88,.45],[.88,.45],[-.88,1.68],[.88,1.68]])glow(...P(a,.06,z),44,30,'#5d6a60',.8,'source-over')
  c.restore()
  return lamp*(1-.55*red)
}
// ---- the moment of success: light breaks through the green gate and pulls. The thief spins against
// it, the cores go first, the floor answers in waves, and with the last chord it is through.
// It leaves by the gate and never upwards: nobody has picked it up yet (that is what the films tell).
// t: seconds, end: when the last chord falls, size 2 or 3.
let riser=null // of two drones only the one that carries the big core goes up
let lift=0,pull={k:1,back:0,x:0,shut:false} // k: size, back: fields away from the gate, x: sideways into the opening
const since=(t,a,d)=>clamp((t-a)/d,0,1),soft=u=>u*u*(3-2*u)
const blows=({end,size})=>size>2?[.6,1.8,3,4.2,end]:[.6,1.8,end]
const kick=(glory,fall)=>Math.max(0,...blows(glory).map(s=>glory.t<s?0:1-(glory.t-s)*fall))
const shake=glory=>{const {t,end,size}=glory;return size*(t<end?4*kick(glory,2.6)+1.5*since(t,end-1,1):8*Math.max(0,1-(t-end)*1.2))}
const opening=(x,y)=>[x+13,y-47] // the middle of the exit in the picture
function daylight(x,y,glory){
  const {t,end,size}=glory,[u,v]=opening(x,y),on=since(t,.55,.12)*(1-since(t,end+.35,.5))
  if(!on)return
  const grow=since(t,.6,end-.6),hit=kick(glory,1.7),after=Math.max(0,t-end),power=.45+.4*grow+.5*hit
  c.save();c.globalCompositeOperation='lighter'
  // Over the floor, away from the gate.
  const far=(1.4+2.2*grow+1.1*hit)*(1+after),f=c.createLinearGradient(x-11,y-5,x-11-60*far,y-5+30*far)
  f.addColorStop(0,'#d8fff0');f.addColorStop(.3,'#4affba88');f.addColorStop(.75,'#4affba12');f.addColorStop(1,'#4affba00')
  for(const w of [6,14,23,33]){c.globalAlpha=on*Math.min(1,power)*.3;path([[x-11,y-28],[x+36,y-6],[x+36-60*far+w*far,y-6+30*far+w*far/2],[x-11-60*far-w*far,y-28+30*far-w*far/2]]);fill(f)}
  // Rays into the air, slowly turning.
  for(let i=0;i<14;i++){
    const a=i*tau/14+chance(i+3)*.3+t*(i%2?.16:-.11),w=.05+.09*chance(i+31),r=(150+(size>2?560:330)*grow+190*hit)*(.55+.6*chance(i+70))*(1+after*1.5)
    const q=c.createRadialGradient(u,v,8,u,v,r);q.addColorStop(0,'#eafff6');q.addColorStop(.25,i%3?'#4affba88':'#ffd98a88');q.addColorStop(1,'#4affba00')
    for(const k of [.25,.5,.75,1,1.3]){c.globalAlpha=on*power*(.045+.05*chance(i+11));path([[u,v],[u+cos(a-w*k)*r,v+sin(a-w*k)*r],[u+cos(a+w*k)*r,v+sin(a+w*k)*r]]);fill(q)} // soft edges
  }
  c.globalAlpha=on;path([[x-35,y-77],[x+12,y-54],[x+12,y+5],[x-35,y-17]]);fill('#eafff6')
  glow(u-22,v,90+70*hit+50*grow,110+60*hit+50*grow,green,.7);glow(u-22,v,(300+500*hit)*(1+after),16+20*hit,'#c8ffe9',.75)
  c.restore()
}
function waves(g,{t,end,size}){
  const starts=[[.6,cyan],...(size>2?[[1.8,green],[3,cyan],[4.2,green]]:[[1.8,green]]),[end,gold],[end+.25,'#fff3cf'],...(size>2?[[end+.6,gold],[end+1,green]]:[])]
  c.save();c.globalCompositeOperation='lighter'
  for(const p of g.objects){
    const from=aimed(g)||g.player,d=Math.hypot(p.x-from.x,p.y-from.y)
    for(const [s,col] of starts){
      const r=(t-s)*(s<end?6.5:11),k=1-Math.abs(d-r)/1.3
      if(r<0||k<=0)continue
      const [x,y]=iso(p.x,p.y)
      c.globalAlpha=k*(s<end?.5:.85)*Math.max(.25,1-d/22);diamond(x,y,57,col+'66',col,2.5)
    }
  }
  c.restore()
}
const chance=n=>{const a=sin(n*12.9898+4.1)*43758.5453;return a-Math.floor(a)}
function burst(x,y,t,n,speed,seed,colors){
  if(t<0||t>2.2)return
  for(let i=0;i<n;i++){
    const a=chance(seed+i*3)*tau,v=speed*(.35+.65*chance(seed+i*3+1)),slow=(1-Math.exp(-t*2.2))/2.2
    const px=x+cos(a)*v*slow,py=y+sin(a)*v*slow*.8+90*t*t,k=(1-t/2.2)*(.6+.4*sin(t*31+i))
    c.globalAlpha=Math.max(0,k);line([[px,py],[px-cos(a)*v*.07*(1-t/2.2),py-(sin(a)*v*.06-5*t)]],colors[i%colors.length],i%3?4:6.5)
  }
}
function triumph(g,{t,end,size},view){
  const [x,y]=iso(g.player.x,g.player.y),[u,v]=opening(x,y),up=soft(since(t,.7,end-1.9)),zip=since(t,end-.12,.24)**2,tense=since(t,end-1.3,1.2)
  pull={k:zip<1?1-.72*zip:0,back:Math.max(.0001,(1.35*soft(since(t,.8,end-1.8))-.3*tense*tense+.05*tense*sin(t*47))*(1-zip)),x:13*zip,shut:t>end+.75}
  lift=((size>2?58:42)*up+4*tense*sin(t*61))*(1-zip)+.001
  c.save();c.globalCompositeOperation='lighter'
  const px0=x-60*pull.back,py0=y+30*pull.back-41-lift
  // Dust and sparks from everywhere are drawn in, faster and faster.
  if(t>.6&&t<end+.1)for(let i=0;i<(size>2?64:40);i++){
    const n=t*(.34+.5*up+.3*chance(i+5))+chance(i+40),k=n%1,a=chance(i*7+Math.floor(n)*3)*tau,r=(170+430*chance(i+90))*(1-k)**1.6,l=.05+.11*k
    c.globalAlpha=Math.min(1,k*3)*(.25+.65*up);line([[u+cos(a)*r,v+sin(a)*r*.7],[u+cos(a)*r*(1+l),v+sin(a)*r*.7*(1+l)]],i%4?'#9dffdc':gold,1.4+1.8*k)
  }
  const n=Math.max(g.total,3)
  for(let i=0;i<n;i++){ // every core that was taken; they are the first to go
    const born=since(t,.7+i*.22,.5),a=t*(2.1+up*4)+i*tau/n,r=74+10*up,go=since(t,end-(size>2?1.35:.8)+i*(size>2?.95:.5)/n,.34)**2
    if(!born||go>=1)continue
    const px=(px0+cos(a)*r)*(1-go)+u*go,py=(py0+sin(a)*r*.42+(1-born)*60)*(1-go)+v*go
    if(go){c.globalAlpha=.8;line([[px,py],[px+(px0-u)*.5*(1-go),py+(py0-v)*.5*(1-go)]],gold,5)}
    c.globalAlpha=born;glow(px,py,44,34,gold,.8);diamond(px,py,9,'#ffd98a',"#fff",1.5)
  }
  if(zip>0&&t<end+.35){ // the streak it leaves
    c.globalAlpha=1-since(t,end+.05,.3);const a=x-62,b=y-41-(size>2?28:15)
    line([[a,b],[u,v]],'#5ee6ff66',46);line([[a,b],[u,v]],'#d5f8ff',14)
  }
  c.globalAlpha=1
  burst(u,v,t-.6,size*22,430,7,['#d5fff0',cyan,green])
  burst(u,v,t-end,size*60,1150,300,[gold,'#fff3cf',green,cyan])
  if(size>2)for(let i=0;i<7;i++){ // all over the station
    const p=g.objects[Math.floor(chance(i*17+3)*g.objects.length)],[a,b]=iso(p.x,p.y),s=t-end-.25-i*.24
    if(s>0&&s<.4)glow(a,b-210,240,170,i%2?gold:cyan,.8*(1-s/.4))
    burst(a,b-210,s,46,520,900+i*150,i%2?[gold,'#fff3cf','#ff8461']:[cyan,green,'#ffffff'])
  }
  const flash=.4*Math.max(0,1-Math.abs(t-.62)*7)+.95*Math.max(0,1-(t-end)*2.6)*(t>=end)
  if(flash>0){c.globalAlpha=Math.min(1,flash);rect(-view.x/view.scale-40,-view.y/view.scale-40,view.width/view.scale+80,view.height/view.scale+80,'#eafff8')}
  c.restore()
}
// The thief looks where it flies: a quick turn, the shorter way round.
const poses=new WeakMap() // drone -> where it was, where it wants to look, where it looks
function steering(g,dt,still,caught){
  for(let [p,path] of [[g.player,g.path],...(g.other?[[g.other.drone,g.other.path]]:[])]){
    if(!poses.has(p))poses.set(p,resting(p,g.two))
    const pose=poses.get(p)
    if(p.second&&pose.want===undefined&&g.giver&&g.tick-g.awake>125)pose.want=Math.atan2(g.giver.y-p.y,g.giver.x-p.x)
    const seen=!!g.alarm&&g.watched===p
    if(caught&&seen){path=[];pose.want=Math.PI/4+Math.sign(sin(pose.turn-Math.PI/4))*Math.PI/8} // it is over: she turns to whoever is looking at the screen, or her face would mostly not be seen
    const spin=pose.turn
    animate(pose,p,path,dt,g.alarm,still||quiet.matches||p.second&&g.tick-g.awake<150,g.tick)
    startle(pose,dt,seen,quiet.matches)
    if(lift)pose.turn=spin+dt*(2+lift*.17)
  }
}
const motes=Array.from({length:150},(_,i)=>[Math.random(),Math.random(),Math.random(),i<17])
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// Things hanging right in front of the lens, far out of focus.
function blurry(w,h,draw){
  const small=sheet(w/9,h/9),x=small.getContext('2d')
  x.scale(1/9,1/9);x.lineCap='round';draw(x)
  const mid=sheet(w/3,h/3),y=mid.getContext('2d')
  y.imageSmoothingQuality='high'
  for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4],[0,0]]){y.globalAlpha=dx||dy?.34:.4;y.drawImage(small,dx,dy,mid.width,mid.height)}
  return mid
}
const near=[
  blurry(620,560,x=>{
    for(let i=0;i<6;i++){
      x.strokeStyle='#030a0d';x.lineWidth=13+i*3
      x.beginPath();x.moveTo(-40,40+i*46);x.bezierCurveTo(150,250+i*46,330,300+i*22,430+i*30,-60);x.stroke()
      x.strokeStyle='#1d4a57';x.lineWidth=2.5
      x.beginPath();x.moveTo(-40,33+i*46);x.bezierCurveTo(150,241+i*46,330,291+i*22,425+i*30,-60);x.stroke()
    }
  }),
  blurry(900,520,x=>{
    x.fillStyle='#030a0d'
    x.beginPath();x.moveTo(900,60);x.lineTo(900,540);x.lineTo(30,540);x.closePath();x.fill()
    x.strokeStyle='#030a0d';x.lineWidth=16
    for(let i=0;i<9;i++){x.beginPath();x.moveTo(120+i*100,470-i*52);x.lineTo(120+i*100,350-i*52);x.stroke()}
    x.lineWidth=20;x.beginPath();x.moveTo(40,400);x.lineTo(920,-58);x.stroke()
    x.strokeStyle='#2a5f6d';x.lineWidth=4;x.beginPath();x.moveTo(40,389);x.lineTo(920,-69);x.stroke()
    x.fillStyle='#ff9a3c';x.fillRect(560,330,34,16)
  })
]
export class View {
  shot=null       // where the camera is headed: {x,y,scale} in the world
  following=false // it rides along with the thief
  shadows=true    // the light of the drones on floor and walls
  dust=true       // in the light of the guards
  sharp=2         // at most so many pixels per point
  hands=0
  must=[]         // the pictures this level cannot be without
  hold=null       // the moment of being caught, from app.js
  words={right:0,bottom:0,head:0} // what the text at the top left covers, and the bar
  constructor(canvas,air,back){
    this.canvas=canvas;this.back=back
    this.haze=new Haze(air)
    this.resize()
  }
  resize(){
    this.width=innerWidth;this.height=innerHeight
    this.dpr=Math.min(devicePixelRatio,this.sharp)
    this.canvas.width=this.width*this.dpr;this.canvas.height=this.height*this.dpr
    if(this.game&&!this.following)this.fit()
  }
  effects({shadows,fog,wind,sharp,dust}){ // how much the device manages, see takt.js
    this.shadows=shadows;this.dust=dust;Object.assign(this.haze,{fixedQuality:true,quality:fog,calm:!wind})
    if(sharp!==this.sharp){this.sharp=sharp;this.dpr=Math.min(devicePixelRatio,sharp);this.canvas.width=this.width*this.dpr;this.canvas.height=this.height*this.dpr}
  }
  // Size at which one plays: about the same number of fields on every device.
  get natural(){return clamp(Math.sqrt(this.width*this.height)/1050,.56,1.25)}
  load(g,edit=false,keep=false,quick=false){
    this.game=g;this.edit=edit
    const pts=edit?[iso(0,0),iso(g.level.rows[0].length-1,0),iso(0,g.level.rows.length-1),iso(g.level.rows[0].length-1,g.level.rows.length-1)]:g.objects.length?g.objects.map(p=>iso(p.x,p.y)):[[0,0]]
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
    const left=Math.min(...xs)-85,top=Math.min(...ys)-125
    this.bounds={left,top,w:Math.max(...xs)+85-left,h:Math.max(...ys)+112-top}
    const own=!edit&&props(g.level).veil,veil=own&&{...own,at:[own.door[0]+own.dir[0]*.5,own.door[1]+own.dir[1]*.5]}
    this.area=this.bounds;this.veil=null;this.nod=null
    if(veil){ // two pictures of the floor, the second one is laid over the first as far as the light has come
      const all={...g.level,still:true},known={...all,dim:(x,y)=>at(g.level,x,y)!==' '&&veil.hidden({x,y}),rows:all.rows.map((r,y)=>[...r].map((t,x)=>veil.hidden({x,y})?' ':t).join(''))}
      const less=Object.create(g,{level:{value:known},objects:{value:g.objects.filter(p=>!veil.hidden(p))}}),back=g.objects.filter(veil.hidden)
      const box=list=>{const q=list.map(p=>iso(p.x,p.y)),u=q.map(p=>p[0]),v=q.map(p=>p[1]),left=Math.min(...u)-85,top=Math.min(...v)-125;return {left,top,w:Math.max(...u)+85-left,h:Math.max(...v)+112-top}}
      const far=Math.max(...back.map(p=>Math.hypot(p.x-veil.at[0],p.y-veil.at[1])))
      this.veil={...veil,less,bank:veil.fog,far:far+SOFT,r:0,box:box(back),from:box(less.objects),full:buildFloor(Object.create(g,{level:{value:all}}),this.area,edit,quick)}
      this.bounds=this.veil.from
    }
    this.floor=buildFloor(this.veil?.less||g,this.area,edit,quick)
    this.rimmed()
    const must=this.must=g.objects.length?needs(g):[];must.forEach(k=>load(k))
    if(props(g.level).hat&&!images.muetze)['muetze',...turns('schal',0,6)].forEach(k=>load(k))
    if((props(g.level).gloves||props(g.level).table)&&!images.kessel)things.forEach(k=>load(k))
    for(const k of wants(props(g.level)))if(!images[k])load(k)
    const map=g.level.rows.join('')
    // Extra poses can arrive after play starts. Never delay the level or its film.
    if(g.objects.length&&!edit&&!saving()){
      load('posehero',4)
      if(/[WZ]/.test(map))load('posezwei',4)
      if(g.guards.some(b=>sort(b)==='rund'))load('poserund',4)
      if(g.guards.some(b=>sort(b)==='modul'))load('posemodul',4)
      if(g.guards.some(b=>b.back))load('posemodulauf',4)
      if(g.beeps)load('posemodulhoch',4)
      if(/[DPEG]/.test(map))load('posetor',5)
    }
    if(g.beeps&&!images.modulhoch0)turns('modulhoch').forEach(k=>load(k))
    flying=[];ring6=1;this.mail=null;this.gone=new Set([...g.taken,...g.found])
    this.props=props(g.level);this.rime=this.props.rime&&!edit?rime(g,this.area,this.props.prints):null;this.fresh=1;this.rooms=edit?null:inside(g);this.loose={pages:(this.props.pages||[]).map((_,n)=>({n})),hat:{},scarf:{},gloves:{},cans:(this.props.cans||[]).map(([x,y])=>({x:x+.22,y:y+.2,v:0,turn:0})),lit:new Set(),lamps:new Map(),bulks:(this.props.bulks||[]).map(()=>({})),sweeper:{},wrecks:{},stands:new Map(Object.entries(this.props.stands||{}).flatMap(([kind,all])=>all.map(([x,y])=>[y*32+x,{kind}]))),fuse:{},rinse:{},cable:{},hook:{},gantry:{},mail:[],pile:(this.props.pile||[]).map(()=>({}))};this.thaw=0;this.shop={s:-1,wait:0};this.script=false
    this.haze.load(g,this.area,this.props,this.veil?.less)
    if(!keep)this.fit()
    this.hover=null
  }
  // What the level cannot be without: how much of it is there, 1 when it can be shown, and whether something could not be fetched.
  get here(){const n=this.must.length;return n?this.must.filter(k=>images[k]).length/n:1}
  get lost(){return this.must.some(k=>lost.has(k)&&!images[k])}
  again(){lost.clear();this.must.forEach(k=>load(k,0))}
  // For later: the next level, and when nothing else is left all that was not asked for.
  ahead(level){needs(create(level)).forEach(k=>load(k,5))}
  rest(){[...new Set([...later,...turns('rund'),...turns('modul'),...turns('kopf',0,47),...turns('zwei'),...gates([...'DPG'])])].forEach(k=>load(k,9))}
  fit(){
    const {left,top,w,h}=this.bounds,W=this.width,H=this.height
    const side=this.edit&&(W>760||W>H&&H<=530)?244:0
    const v=this.edit&&!side?226:W<=700?160:120
    this.base=Math.min((W-side)*(W>760?.89:.995)/(w-16),(H-v)/(h-54))
    this.scale=this.base
    this.x=(W+side)/2-(left+w/2)*this.scale
    this.y=H/2+(this.edit&&!side?-65:W<=700?38:1)-(top+h/2)*this.scale
    if(!this.edit&&W>700){ // nobody and nothing one needs may lie under the words at the top left: aside first, then smaller
      const {right:r,bottom:b}=this.words,want=this.game.objects.filter(p=>!this.hides(p.x,p.y)&&(this.game.beeps||this.game.core||'SZWk*FLAENOVh^C'.includes(p.t))).map(p=>iso(p.x,p.y));if(this.veil)want.push(iso(...this.veil.door))
      const under=()=>want.some(p=>p[0]*this.scale+this.x<r+34*this.scale&&p[1]*this.scale+this.y<b+70*this.scale)
      for(let i=0;i<48&&under();i++){
        this.scale=this.base*(1-.02*(i>>2))
        const mid=W/2-(left+w/2)*this.scale,far=Math.max(mid,W-10-(left+w-27)*this.scale)
        this.x=mid+(far-mid)*(i%4+1)/4
        this.y=H/2+Math.min(26,H*.03)-(top+h/2)*this.scale
      }
      this.base=this.scale
    }
    this.shot=null;this.following=false
  }
  // Is this field still unknown? Then nothing points at it and no tap leads there.
  rimmed(){ // what the light of the drones falls on: walls, and the posts of the rails
    const all=edges((this.veil?.less||this.game).level),rails=all.filter(e=>e.open)
    this.rims={walls:all.filter(e=>!e.open),posts:rails.flatMap(({x,y,sign,first,last})=>[...first?[-.48]:[],0,...last?[.48]:[]].map(u=>sign<0?[x-.52,y+u]:[x+u,y-.52]))}
  }
  hides(x,y){return !!this.veil&&!this.veil.r&&this.veil.hidden({x,y})}
  shown(p){const d=this.veil?.door;return p&&this.hides(p.x,p.y)?{...p,x:d[0],y:d[1]}:p}
  seen(p){const q=this.veil;return !q||!q.hidden(p)?1:clamp((q.r-Math.hypot(p.x-q.at[0],p.y-q.at[1]))/SOFT,0,1)}
  unveil(g,dt){
    const q=this.veil,p=g.player,there=Math.hypot(p.x-q.at[0],p.y-q.at[1])<.6||q.hidden(p)
    if(!q.r&&!(there&&(!q.open||q.open(g)))&&!this.glory)return
    if(!q.r)this.found?.()
    q.r+=dt*(2.5+Math.min(Math.max(5,q.far/3),q.r*1.5))
    this.nod??={t:0,to:iso(q.fog[0]-q.at[0]+1,(q.fog[1]-q.at[1])*.5)}
    const k=Math.min(1,q.r/q.far),e=k*k*(3-2*k),{from:a}=q,b=this.area,mix=n=>a[n]+(b[n]-a[n])*e
    this.bounds=k<1?{left:mix('left'),top:mix('top'),w:mix('w'),h:mix('h')}:b
    if(k<1){this.haze.unveil(q.at,q.r,SOFT);return}
    this.haze.load(g,b,this.props);this.floor=q.full;this.veil=null;this.rimmed()
  }
  uncover(){ // the part of the floor the light has reached
    const {r,at,box:b,full}=this.veil,k=Math.min(1,this.scale*this.dpr),l=this.layer??=sheet(1),w=Math.ceil(b.w*k),h=Math.ceil(b.h*k),x=l.getContext('2d'),a=this.area,f=full.width/a.w
    if(l.width!==w||l.height!==h){l.width=w;l.height=h}
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='copy';x.drawImage(full,(b.left-a.left)*f,(b.top-a.top)*f,b.w*f,b.h*f,0,0,w,h)
    veiled(x,at,r,SOFT,k,b);c.drawImage(l,b.left,b.top,b.w,b.h)
  }
  get range(){return [Math.min(this.base*.75,.5),Math.max(2.2,this.base*2.6)]}
  follow(scale){
    this.following=true;this.shot=null // the briefing's last look would keep the picture too high
    if(scale)this.want=clamp(scale,...this.range)
    this.want??=this.scale
  }
  look(p,scale=this.natural){ // a camera move of the briefing
    const [x,y]=iso(p.x,p.y)
    this.following=false;this.shot={x,y:y-20,scale:clamp(scale,...this.range)}
  }
  survey(){ // a glide to what fit() shows
    const {left,top,w,h}=this.bounds
    this.following=false;this.shot={x:left+w/2,y:top+h/2,scale:this.base,cy:this.height/2+(this.width<=700?38:1)}
  }
  // The camera stands still while the guard and the drone it caught can both be seen, otherwise it goes there quickly (to).
  freeze(hold){
    this.hold=hold;seized=hold?.drone||null
    if(!hold)return
    const W=this.width,H=this.height,{right,bottom,head}=this.words,s=this.scale,flat=H<=530
    const x0=62,x1=W-62,y0=Math.min(head+20,H*.2)+95*s,y1=H-(flat?70:165)
    const pts=[hold.drone,...hold.guard?[{x:hold.guard.cx,y:hold.guard.cy}]:[]],seen=pts.map(p=>this.screen(p))
    if(seen.every(([x,y])=>x>x0&&x<x1&&y>y0&&y<y1&&!(x<right+30&&y-95*s<bottom)))return
    const all=pts.map(p=>iso(p.x,p.y)),mid=i=>(all[0][i]+all.at(-1)[i])/2,wide=i=>Math.abs(all[0][i]-all.at(-1)[i])||1
    hold.to={x:mid(0),y:mid(1),scale:Math.min(s,(x1-x0)/wide(0),(y1-y0)/wide(1)),cx:W/2,cy:(y0+y1)/2}
  }
  get ring(){return ring6}
  // A person moves the picture: from now on it belongs to them.
  pan(dx,dy){
    this.following=false;this.shot=null
    this.x+=dx;this.y+=dy;this.keep()
  }
  cheer(glory){ // close to the thief first, then the whole station
    this.glory=glory
    if(!glory){lift=0;riser=null;pull={k:1,back:0,x:0,shut:false};return}
    const aim=aimed(this.game)
    if(glory.long&&aim){ // slowly away from it, and with the orchestra the whole house
      if(glory.t<glory.end-.4)this.look(aim,this.natural*(1.35-.25*since(glory.t,1,glory.end-1)))
      else{const {left,top,w,h}=this.bounds;this.following=false;this.shot={x:left+w/2,y:top+h/2-30,scale:clamp(this.base*.95,...this.range)}}
      return
    }
    if(aim){if(glory.t<glory.end-.05){this.look(aim,this.natural*1.35);if(riser)this.shot.y-=lift*.62}else this.shot=null;return}
    if(glory.t<glory.end-.05){this.look(this.game.player,this.natural*1.5);this.shot.x+=lift*.2;this.shot.y-=lift*.3}
    else{const {left,top,w,h}=this.bounds;this.following=false;this.shot={x:left+w/2,y:top+h/2-30,scale:clamp(this.base*.95,...this.range)}}
  }
  zoom(k,x=this.width/2,y=this.height/2,ride=true){
    const [lo,hi]=this.range
    if(this.following&&ride){this.want=clamp(this.want*k,lo,hi);return}
    this.following=false;this.shot=null
    const s=clamp(this.scale*k,lo,hi)
    this.x=x+(this.x-x)*s/this.scale;this.y=y+(this.y-y)*s/this.scale;this.scale=this.want=s
    this.keep()
  }
  keep(){ // some of the level always stays in the picture
    const {left,top,w,h}=this.bounds,s=this.scale
    this.x=clamp(this.x,this.width*.3-(left+w)*s,this.width*.7-left*s)
    this.y=clamp(this.y,this.height*.3-(top+h)*s,this.height*.7-top*s)
  }
  // The picture runs ahead of the drone, so that one sees what is coming. It gains with every field flown, never by leaps, and
  // does not swing back when she stops: there one waits and looks.
  ahead(p,x,y){
    const l=this.lead,far=!l||l.p!==p||l.g!==this.game||Math.hypot(x-l.x,y-l.y)>150
    let [u,v]=far?[0,0]:[l.u+(x-l.x)*.8,l.v+(y-l.y)*.8]
    const k=Math.max(1,Math.abs(u)*this.scale/(this.width*.17),Math.abs(v)*this.scale/(this.height*.14));u/=k;v/=k
    this.lead={p,g:this.game,x,y,u,v}
    return [u,v]
  }
  // Who called wants to see whom it reached: until that guard is there, and a second longer, it, its way and the drone are in the picture.
  answer(g){
    if(!g.beeps||g.result)return null
    const b=g.guards.find(b=>b.trip?.lure&&!b.asleep&&(b.tie?g.tick<b.tie.from+75:g.tick<b.trip.there+60))
    if(!b)return null
    const ways=b.tie?[b,b.tie.to]:[b,...b.trip.cells.filter(q=>q.t>g.tick&&q.t<=b.trip.there).map(q=>({cx:q.x,cy:q.y}))]
    const p=[g.player,...ways.map(q=>({x:q.cx,y:q.cy}))].map(q=>iso(q.x,q.y)),xs=p.map(q=>q[0]),ys=p.map(q=>q[1])
    const x0=Math.min(...xs)-70,x1=Math.max(...xs)+70,y0=Math.min(...ys)-120,y1=Math.max(...ys)+50,W=this.width,H=this.height
    return {x:(x0+x1)/2,y:(y0+y1)/2,scale:clamp(Math.min((W-70)/(x1-x0),(H-(W<=700?250:160))/(y1-y0)),this.range[0],this.want)}
  }
  steer(dt){
    let to=this.hold?this.hold.to:this.shot
    if(this.following&&!this.hold){
      const g=this.game,[x,y]=iso(g.player.x,g.player.y);let [lx,ly]=this.ahead(g.player,x,y)
      if(this.nod){ // the second part of the level has just appeared: a look into it, and back to her
        const n=this.nod,k=Math.sin(Math.PI*Math.min(1,(n.t+=dt)/3.4))**2,m=Math.min(.22*Math.min(this.width,this.height)/this.scale,260),l=Math.hypot(...n.to)
        lx+=n.to[0]/l*m*k;ly+=n.to[1]/l*m*k;if(n.t>3.4)this.nod=null
      }
      // Near an edge the picture stays with the level instead of showing the void.
      const b=this.bounds,inside=(v,lo,size,half)=>{
        const m=g.post?.95:.66,a=lo+half*m,z=lo+size-half*m // where something rattles and who looks there belong into one picture
        return clamp(a<z?clamp(v,a,z):lo+size/2,v-half*.45,v+half*.45)
      }
      to=this.answer(g)||{x:inside(x+lx,b.left,b.w,this.width/2/this.scale),y:inside(y+ly-14,b.top,b.h,this.height/2/this.scale),scale:this.want}
      if(g.gaze){ // what one calls with, who may come and what has to be held: all of it in the picture wherever that is possible
        const p=[...g.objects.filter(o=>o.t==='L'||o.t==='h'||isGuard(o.t)),g.player].map(o=>iso(o.x,o.y))
        const keep=(v,i,before,after,half)=>{const lo=Math.max(...p.map(q=>q[i]))+after-half,hi=Math.min(...p.map(q=>q[i]))-before+half;return lo<=hi?clamp(v,lo,hi):v}
        to.x=keep(to.x,0,45,45,this.width/2/to.scale);to.y=keep(to.y,1,110,40,(this.height/2-(this.width<=700?110:60))/to.scale)
      }
    }
    if(!to)return
    const k=this.hold?quiet.matches?1:1-Math.exp(-dt*13):1-Math.exp(-dt*(this.shot?2.6:3.6)),cx=this.width/2,cy=to.cy??this.height*(this.shot?.4:.51) // Vera's panel covers the lower part
    const fx=(cx-this.x)/this.scale,fy=(cy-this.y)/this.scale
    this.scale*=(to.scale/this.scale)**k
    this.x=cx-(fx+(to.x-fx)*k)*this.scale
    this.y=cy-(fy+(to.y-fy)*k)*this.scale
  }
  work(dt){ // it begins when somebody comes near or looks, in a briefing that talks about it with her words (script), and again after a pause
    const o=this.shop,[a,b]=this.props.shop,p=this.game.player,[x,y]=this.screen({x:a,y:b}),seen=x>30&&x<this.width-60&&y>60&&y<this.height+40
    if(o.s>=0){o.s+=dt;if(o.s>SHOP.on&&!o.told){o.told=true;this.heard?.()}if(o.s>SHOP.end)this.shop={s:-1,wait:-9}}
    else if(seen&&!this.script&&(this.tell||Math.hypot(p.x-a,p.y-b)<6.4)){o.wait+=dt;if(o.wait>1.6)o.s=0}
  }
  screen(p){const [x,y]=iso(p.x,p.y);return [x*this.scale+this.x,y*this.scale+this.y]}
  pick(x,y){
    x=(x-this.x)/this.scale;y=(y-this.y)/this.scale
    return {x:Math.round(x/120+y/60),y:Math.round(y/60-x/120)}
  }
  target(x,y){
    const g=this.game
    for(const p of g.objects){ // an opening of the tube is large: its bowl on the lid and the hole in the wall
      if(!'OQR'.includes(p.t))continue
      const [a,b]=iso(p.x,p.y),dx=(x-this.x)/this.scale-a,dy=(y-this.y)/this.scale-b
      if(Math.abs(dx)<Math.max(58,24/this.scale)&&dy<22&&dy>-125)return p
    }
    for(const p of g.objects)if(p.t==='h'){ // a lever stands high above its field, and on a phone it is small
      const [a,b]=iso(p.x,p.y),w=Math.max(40,Math.min(60,22/this.scale))
      if(Math.abs((x-this.x)/this.scale-a)<w&&Math.abs((y-this.y)/this.scale-b+26)<w+8)return p
    }
    if(g.core&&g.core.at!==null){ // the big core stands high above its place
      const p={x:g.core.at%32,y:g.core.at>>5},[a,b]=iso(p.x,p.y),dy=(y-this.y)/this.scale-b
      if(Math.abs((x-this.x)/this.scale-a)<Math.max(34,22/this.scale)&&dy<18&&dy>-112)return p
    }
    for(const p of g.objects){
      if(!'*ENPDGkW'.includes(p.t)||this.hides(p.x,p.y)||p.t==='W'&&g.awake||p.t==='*'&&g.taken.has(p.y*32+p.x)||p.t==='k'&&g.found.has(p.y*32+p.x))continue
      const [a,b]=iso(p.x,p.y)
      const dx=(x-this.x)/this.scale-a-(p.t==='E'?23:0),dy=(y-this.y)/this.scale-b
      if(!(Math.abs(dx)<('*k'.includes(p.t)?19:31)&&dy<0&&dy>-('*k'.includes(p.t)?64:p.t==='W'?79+HANG:79)))continue
      // Through an open gate the floor behind it is meant, over a closed one only if there is any.
      if('GDP'.includes(p.t)&&(!solid(g,p.x,p.y)||dy<-42)){const q=this.pick(x,y);if(!solid(g,q.x,q.y))continue}
      return p
    }
    if(g.other&&!g.other.path.length){ // the other drone itself
      const {x:u,y:v}=g.other.drone,[a,b]=iso(u,v),dx=(x-this.x)/this.scale-a,dy=(y-this.y)/this.scale-b
      if(Math.abs(dx)<32&&dy<6&&dy>-76)return {x:u,y:v}
    }
    return this.pick(x,y)
  }
  draw(t,dt=.016){
    const g=this.game,W=this.width,H=this.height
    this.steer(dt);steering(g,dt,this.edit||this.hold||this.glory,!!this.hold);riding(g,dt);charging(g,dt)
    c=this.canvas.getContext('2d');zoomed=this.scale;signs=this.signs=[]
    c.setTransform(this.dpr,0,0,this.dpr,0,0)
    c.clearRect(0,0,W,H)
    const {left,top,w,h}=this.bounds
    // The backdrop is far away, so it hardly moves; the cables are close and move more than the level.
    const mx=W/2-this.x-(left+w/2)*this.scale,my=H/2-this.y-(top+h/2)*this.scale
    const shift=[clamp(-mx*.09,-W*.07,W*.07),clamp(-my*.09,-H*.07,H*.07)]
    if(this.back)this.back.style.transform='translate3d('+shift[0].toFixed(1)+'px,'+shift[1].toFixed(1)+'px,0) scale(1.16)'
    if(!this.edit&&!this.glory)deep(c,t,{W,H,shift,glow,still:quiet.matches},()=>{this.failed=true})
    c.save();const jolt=this.glory?shake(this.glory):0
    c.translate(this.x+jolt*sin(t*71),this.y+jolt*cos(t*59));c.scale(this.scale,this.scale)
    if(this.veil&&!this.edit)this.unveil(g,dt)
    const objects=this.veil?g.objects.filter(p=>this.seen(p)>0):g.objects
    c.drawImage(this.floor,...(a=>[a.left,a.top,a.w,a.h])(this.area));if(this.veil?.r)this.uncover()
    if(this.props.veil&&!this.edit)arrow(...this.props.veil.door,this.props.veil.dir)
    const lights=this.edit||this.glory||!this.shadows?[]:[...g.player.t==='S'?[[g.player,1]]:[],...g.other?[[g.other.drone,.55]]:[]]
    for(const [p,k] of lights)shine(c,this.veil?.less||g,p,k,this.rims,iso)
    const onto=lights.map(([p,k])=>[p,p===g.player&&g.cloak?.15*k:k])
    if(this.veil){c.save();c.beginPath();for(const p of objects){const [x,y]=iso(p.x,p.y);c.moveTo(x-61,y);c.lineTo(x,y-31);c.lineTo(x+61,y);c.lineTo(x,y+31);c.closePath()}c.clip()} // a cable ends where the fog begins
    wires(g,t,this.tell);if(this.veil)c.restore();if(goal(g.level)==='levers')lines(g,t)
    if(this.props.shop){ // warm light falls out of the pane
      const [x,y]=iso(this.props.shop[0]-.25,this.props.shop[1]+.65),k=this.lamp??1
      if(k>0){glow(x,y,150,72,'#ffab55',.42*k);glow(x+24,y-12,86,30,'#ffcf90',.35*k)}
    }
    if(this.props.bed)bedding(this.props.bed)
    if(this.rime&&!this.edit){
      const cold=g.ice===undefined?1:frozen(g);if(g.ice===undefined)melt(this.rime,g,dt)
      if(this.glory&&goal(g.level)==='home')this.thaw=Math.min(1,this.thaw+dt*.45) // the core is home: it gets warm everywhere
      c.globalAlpha=cold*(1-this.thaw);if(c.globalAlpha>0)c.drawImage(this.rime.a,this.area.left,this.area.top,this.area.w,this.area.h);c.globalAlpha=1
    }
    if(g.ice!==undefined&&!this.edit&&g.ice>0){ // the lamps go out from the place of the core outwards
      const [a,b]=iso(...(q=>[q.x,q.y])(g.objects.find(p=>p.t==='M'))),n=frozen(g),R=300+1500*n,f=c.createRadialGradient(a,b,0,a,b,R);f.addColorStop(0,'rgba(1,7,14,'+.62*n+')');f.addColorStop(.75,'rgba(1,7,14,'+.55*n+')');f.addColorStop(1,'rgba(1,7,14,0)')
      c.fillStyle=f;c.fillRect(left-3000,top-3000,w+6000,h+6000)
    }
    if(this.props.table&&!this.edit)warmth(g,this.loose.lit)
    if(this.props.sweeper&&!this.edit&&!this.hides(...this.props.sweeper[0]))sweep(g,this.props.sweeper,this.loose.sweeper,t,dt)
    if(this.props.lamps&&!this.edit)lamps(g,this.props.lamps,this.loose.lamps,t)
    if(this.props.rinse&&!this.edit&&!this.hides(...this.props.rinse[0]))rinsing(g,this.loose.rinse,this.props.rinse,t)
    if(this.props.hat)hat(g,this.props.hat,this.loose.hat,dt,t)
    if(!this.edit)this.loose.pages.forEach((s,i)=>hat(g,this.props.pages[i],s,dt,t))
    for(const b of g.guards)optics.set(b,guardPose(g,b,t))
    const beams=this.glory?[]:g.guards.map(b=>beam(g,b)),near=({x,y})=>Math.abs((x*this.scale+this.x)-W/2)<W/2+330*this.scale&&Math.abs((y*this.scale+this.y)-H/2)<H/2+330*this.scale,pads=objects.filter(p=>'ANTHLJC'.includes(p.t))
    for(const p of pads)if(p.t==='H')pad(g,p,...iso(p.x,p.y),t)
    for(const b of beams)if(b&&near(b))onFloor(b)
    for(const p of pads)if(p.t!=='H')pad(g,p,...iso(p.x,p.y),t)
    if(g.beeps&&!this.edit&&!this.glory)errands(g,this.hover,t)
    if(g.core&&!this.edit&&!this.glory)pulls(g,t)
    if(this.glory){if(!this.glory.still)waves(g,this.glory)}
    else g.guards.forEach((b,i)=>{const hold=this.hold?.guard===b&&this.hold,cone=vision(g,b,beams[i],t,this.dust,hold);if(hold)hold.cone=cone})
    if(g.path.length){
      const pts=[g.player,...g.path].map(p=>iso(p.x,p.y))
      c.setLineDash([6,6]);line(pts,cyan,2.3);c.setLineDash([])
      diamond(...pts.at(-1),42,cyan+'22');led('d',...pts.at(-1),42,cyan,1,t)
    }
    for(const p of g.objects){ // what has just been taken from the floor flies to the drone that took it
      const k=p.y*32+p.x,far=q=>Math.hypot(q.x-p.x,q.y-p.y)
      if(this.gone.has(k)||!(p.t==='*'?g.taken:p.t==='k'?g.found:this.gone).has(k))continue
      this.gone.add(k);flying.push({x:p.x,y:p.y,u:0,key:p.t==='k',drone:g.other&&far(g.other.drone)<far(g.player)?g.other.drone:g.player})
    }
    if(g.post){ // a key core taken out of the tube flies to the drone that took it: nobody shall think it was swallowed
      for(const k of this.mail||[])if(!g.post.includes(k)){const p=lying(g,k.at);flying.push({x:p.x,y:p.y,u:0,key:true,tube:true,drone:g.player})}
      this.mail=[...g.post]
    }
    if(this.glory&&g.level.frost){const u=soft(since(this.glory.t,.5,2.7));lift=330*u+.001;riser=g.core.by||g.player;pull={...pull,k:1-since(u,.72,.28)}} // whoever carries it goes up with it, into the light
    const items=objects.filter(p=>'#B*EDPGFkOI=^YVh<>vuQRMUK'.includes(p.t)||p.t==='W'&&g.empty)
    if(goal(g.level)==='levers'){const [x,y]=middle(g.level);items.push({t:'shaft',x,y})}
    if(g.core&&!(this.glory&&goal(g.level)==='hatch')){
      const to=bigplace(g),was=this.big?.g===g?this.big.q:to,k=1-Math.exp(-dt*14);this.big={g,q:to.map((v,i)=>was[i]+(v-was[i])*k)};g.big=this.big.q
      items.push({t:'big',x:to[3],y:to[4]})
    }
    if(g.fans){ // the white spreads from pane to pane and goes back everywhere at once
      const fog=air(g).fog;if(this.panes?.g!==g)this.panes={g,k:new Map(g.objects.filter(p=>p.t==='Y').map(p=>[p.y*32+p.x,fog.has(p.y*32+p.x)?1:0]))}
      const m=this.panes.k;for(const [k,v] of m)m.set(k,fog.has(k)?!fog.get(k)||[k-1,k+1,k-32,k+32].some(n=>m.get(n)>.3)?Math.min(1,v+dt*7):v:Math.max(0,v-dt*2.2))
    }
    for(const k of g.post||[]){const p=lying(g,k.at);items.push({t:'post',k,x:p.x+.4,y:p.y+.4})}
    for(const b of g.guards)items.push({...b,x:b.cx,y:b.cy,run:along(b),head:optics.get(b),rolling:rolling(b)}) // a copy that stands where it is now: how far it has come is only known here
    if(this.props.hat){const q=this.loose.hat.at;items.push({t:'hat',x:q.x,y:q.y-.02});items.push({t:'scarf',x:this.props.scarf[0],y:this.props.scarf[1]+1.05})}
    if(this.loose.sweeper.path&&!this.edit)items.push({t:'sweeper',x:this.loose.sweeper.x,y:this.loose.sweeper.y})
    if(!this.edit)for(const [i,q] of (this.props.bulks||[]).entries())items.push({t:'bulk',i,x:q[0],y:q[1]-.001})
    if(!this.edit){
      for(const [i,q] of (this.props.pile||[]).entries())items.push({t:'pile',i,x:q[0],y:q[1]})
      if(this.props.mail)items.push({t:'tube',x:40,y:40})
      if(this.props.cable)items.push({t:'cable',x:this.props.cable[0],y:this.props.cable[1]})
      if(this.props.hook&&journey(g,this.props.hook,this.loose.hook,t,dt))items.push({t:'hook',x:this.loose.hook.x,y:this.loose.hook.y+.6})
      if(this.props.gantry){
        const q=this.props.gantry,s=this.loose.gantry;gantry(g,q,s,t,dt);if(s.slam){s.slam=false;this.slammed={x:q[0],y:q[2]}}
        items.push({t:'rails',x:this.veil?q[0]:0,y:this.veil?q[1]:0},{t:'leg',x:q[0]-2,y:s.y+.45},{t:'load',x:q[0],y:s.y+.05},{t:'span',x:q[0]+2,y:s.y+.45})
      }
    }
    if(this.props.gloves)items.push({t:'gloves',x:this.props.gloves[0],y:this.props.gloves[1]+.001})
    for(const [x,y] of this.props.shelves||[])items.push({t:'shelf',x,y:y+.001})
    if(!this.edit)for(const s of this.loose.pages)items.push({t:'page',s,x:s.at.x,y:s.at.y-.02})
    if(this.props.cans&&!this.edit)for(const s of this.loose.cans){roll(g,s,dt,()=>{this.kicked=s});items.push({t:'can',s,x:s.x,y:s.y-.1})}
    const o=g.other?.drone,close=o?Math.max(0,.8-Math.hypot(o.x-g.player.x,o.y-g.player.y)):0 // side by side on one field
    if(g.player.t==='S')items.push({...g.player,drone:g.player,y:g.player.y+pull.back})
    if(o)items.push({...o,drone:o,x:o.x-close*.75,y:o.y+pull.back+close*.1})
    items.sort((a,b)=>a.x+a.y-b.x-b.y)
    // Walls in front of the thief are seen through, and of a guard while it falls asleep.
    const tired=g.guards.filter(b=>b.asleep&&g.tick-b.asleep<330),hides=(x,y)=>([u,v])=>Math.abs(u-x)<70&&y>v&&y-v<68
    const show=[iso(g.player.x,g.player.y),...this.props.hat?[iso(this.loose.hat.at.x,this.loose.hat.at.y)]:[],...g.empty&&!g.awake&&!this.edit?[iso(g.empty.x,g.empty.y)]:[],...o?[iso(o.x,o.y)]:[],...tired.map(b=>iso(b.cx,b.cy))]
    if(this.props.shop){this.work(dt);this.lamp=workshop(this.props.shop,this.shop.s,t)} // behind everything that can be flown past
    for(const p of items){
      const [x,y]=iso(p.x,p.y),faint=this.veil?this.seen(p):1,main=c,size=this.props.gantry?900:360
      if(faint<1){ // it comes out of the dark: drawn aside first, because what it is made of sets its own transparency
        const l=this.aside??=sheet(1),n=Math.ceil(size*this.scale*this.dpr);if(l.width!==n)l.width=l.height=n
        c=l.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,n,n);c.scale(n/size,n/size);c.translate(size/2-x,size*2/3-y)
      }
      if(p.t==='*'){
        if(!g.taken.has(p.y*32+p.x))core(x,y,t)
      }else if(p.t==='k'){
        if(!g.found.has(p.y*32+p.x)){oval(x,y,21,10,'#00060a90');led('o',x,y,20,yellow,p.x,t,.8);keycore(x,y-36+4*sin(t*2.3+x),t,1.3);flare(x,y-60+4*sin(t*2.3+x),yellow,.4)}
      }else if(p.t==='F')socket(g,p,x,y,t)
      else if(p.t==='gloves')gloves(g,this.props.gloves,this.loose.gloves)
      else if(p.t==='shelf'){if(show.some(hides(...iso(p.x-.5,p.y-.5))))c.globalAlpha=.42;model('bord',p.x,p.y,1.6,.55);c.globalAlpha=1}
      else if(p.t==='can')tin(p.s,this.props.rad?'rad':'dose')
      else if(p.t==='sweeper'){const q=this.loose.sweeper,front=cos(q.look)+sin(q.look)>0;if(!front)litter(q,t);sweeper(q,x,y,t);if(front)litter(q,t)}
      else if(p.t==='bulk'){if(show.some(hides(x,y)))c.globalAlpha=.42;bulk(g,this.props.bulks[p.i],this.loose.bulks[p.i],x,y,t,dt,()=>{this.slammed=p},p.i===this.props.bulks.length-1);c.globalAlpha=1}
      else if(p.t==='hook')hook(this.loose.hook,t)
      else if(p.t==='tube'){const q=this.props.mail,[a,b]=q.at(-1);tube(q,this.loose.mail,t,dt,()=>{this.kicked={x:a,y:b};this.loose.stands.get(b*32+a).hit=t})}
      else if(p.t==='rails')rails(this.props.gantry)
      else if(p.t==='load'){if(show.some(hides(x,y-40)))c.globalAlpha=.42;freight(this.props.gantry,this.loose.gantry,t);c.globalAlpha=1}
      else if(p.t==='leg'||p.t==='span'){
        const q=this.props.gantry[0],b=this.loose.gantry.y // seen through as soon as somebody is behind the bridge or a leg
        if(show.some(([u,v])=>{const [a,d]=iso(q,b),[e]=iso(q+1,b),[,f]=iso(q+1,b),k=(u-a)/(e-a);return p.t==='span'&&Math.abs(k)<2.4&&Math.abs(d+k*(f-d)-228-v+45)<50||hides(x,y)([u,v])}))c.globalAlpha=.42
        model(p.t==='leg'?'portal0':'portal1',q,b,6.4,1.5);c.globalAlpha=1
      }
      else if(p.t==='cable')loosecable(this.props.cable,this.loose.cable,t)
      else if(p.t==='pile'){ // the first one slides down a little when she comes by
        const s=this.loose.pile[p.i],z=this.props.pile[p.i][2];if(!p.i&&!s.slid&&beside(g,p.x,p.y,1.5)){s.slid=t;this.kicked=p}
        const u=s.slid===undefined?0:Math.min(1,(t-s.slid)/.55),k=u*u,[a,b]=iso(p.x-.0+.16*k,p.y+.7*k);if(show.some(hides(x,y-z*.4)))c.globalAlpha=.42;wreck(g,p,a,b-z*(1-.62*k),s,t);c.globalAlpha=1
      }
      else if(p.t==='B'&&this.props.wrecks?.some(([a,b])=>a===p.x&&b===p.y))wreck(g,p,x,y,this.loose.wrecks[p.y*32+p.x]??={},t)
      else if(p.t==='page')page(x,y,p.s,t)
      else if(p.t==='hat')cap(x,y,this.loose.hat,t)
      else if(p.t==='scarf')scarf(g,this.props.scarf,this.loose.scarf,t,dt)
      else if(p.t==='shaft')shaft(g,t,this.glory)
      else if(p.t==='post')parcel(g,p.k,t)
      else if(p.t==='V')hatch(g,p,x,y,t,this.glory)
      else if(p.t==='h')lever(g,p,x,y,t,dt)
      else if('MU'.includes(p.t))berth(g,p,x,y,t)
      else if(p.t==='K')luke(g,p,x,y,t,this.glory)
      else if(p.t==='big'){const [u,v,k]=this.big.q;glow(x,y,120,64,'#ff9a2e',.3);crystal(u,v+(g.core.by?4:3)*sin(t*2),t,k)}
      else if(p.t==='W')hanging(g,x,y,t)
      else if(p.t==='S'||isGuard(p.t))robot(g,p,x+(p.t==='S'?pull.x:0),y,t,p.t==='S',!this.following,!!this.badge)
      else{
        const covered=this.edit?this.hover&&Math.abs(iso(this.hover.x,this.hover.y)[0]-x)<64&&
          iso(this.hover.x,this.hover.y)[1]<=y&&iso(this.hover.x,this.hover.y)[1]>=y-64:
          show.some(hides(x,y))||!!this.rooms?.some(hides(x,y))
        if(covered)c.globalAlpha=.42
        const own=!this.edit&&this.loose.stands.get(p.y*32+p.x)
        if(own)stand(this,g,own.kind,own,p,x,y,t,dt)
        else if(p.t==='Y'){part('glas',x,y)
          if(!quiet.matches){
            const u=(t*.15+p.x*.18+p.y*.09)%1
            if(u<.28){
              const d=u/.28
              c.save();c.globalAlpha*=.28*sin(Math.PI*d)
              const a=x-52+d*48,b=y-53+d*24
              line([[a,b],[a+9,b-21]],'#d2f3ff',4)
              c.restore()
            }
          }
          if(g.fans&&this.panes?.g===g)mist(x,y,this.panes.k.get(p.y*32+p.x)||0,p.x*7+p.y);if(g.ice)ice(x,y,frozen(g),misted(g,p.y*32+p.x));if(this.props.breath&&p.x===this.props.breath[0]&&p.y===this.props.breath[1])breath(x,y,t)}
        else if('<>vu'.includes(p.t)){sprite('block',x,y,1,p.x*7+p.y*13);blower(p,x,y,t)}
        else if('QR'.includes(p.t))flap(g,p,x,y,t)
        else if(p.t==='B'&&mouth(g,{x:p.x+1,y:p.y})&&'MU'.includes(at(g.level,p.x+1,p.y))&&!this.edit)stove(g,p,t)
        else if(p.t==='B'&&this.props.table&&p.x===this.props.table[0]&&p.y===this.props.table[1])model('tisch',p.x,p.y+.1,1.8,.3)
        else if(stone.includes(p.t)){sprite(p.t==='B'?'crate':'block',x,y,1,p.x*7+p.y*13);if(!'#B'.includes(p.t))pipe(g,p,x,y,t);if(this.props.cloth&&p.x===this.props.cloth[0]&&p.y===this.props.cloth[1])cloth(x,y);if(this.props.mug&&p.x===this.props.mug[0]&&p.y===this.props.mug[1])mug(g,this.props.mug,t);if(this.props.plant&&p.x===this.props.plant[0]&&p.y===this.props.plant[1]){const q=g.core?.by||(g.core?.at!=null?{x:g.core.at%32,y:g.core.at>>5}:null),near=q&&Math.hypot(q.x-p.x,q.y-p.y)<3.4;this.fresh+=((near?1:0)-this.fresh)*Math.min(1,dt*(near?1.6:.45));plant(x,y,this.fresh,t)}}
        else gate(g,p,x,y,t)
        if(lights.length&&(stone.includes(p.t)&&p.t!=='Y'||'DPG'.includes(p.t)&&solid(g,p.x,p.y)))sides(c,g,p.x,p.y,[x,y],onto)
        if(this.props.fuse&&!this.edit&&p.x===this.props.fuse[0]&&p.y===this.props.fuse[1]){c.globalAlpha=1;failing(this.props.fuse,this.loose.fuse,g.unlocked,t)}
        if(p.t==='E'&&this.glory)daylight(x,y,this.glory)
        c.globalAlpha=1
        for(const b of tired)if(hides(x,y)(iso(b.cx,b.cy)))eyes(dozing(g,b,t),false) // bright enough to shine through
      }
      if(faint<1){c=main;c.globalAlpha=faint;c.drawImage(this.aside,x-size/2,y-size*2/3,size,size);c.globalAlpha=1}
    }
    if(this.dark&&!this.edit){ // the light has failed: what comes after this shines in the dark
      if(this.night?.g!==g)this.night=new Night(g,this.bounds)
      const heads=[g.player,...o?[o]:[]].filter(p=>p.t==='S').map(p=>[p,poses.get(p)?.turn??0])
      this.night.draw(c,this,heads,shining(g),t,this.glory)
      const air=this.night.k1;this.haze.canvas.style.opacity=air?1-.93*air:''
      if(air&&g.path.length){c.save();c.globalAlpha=.55*air;const pts=[g.player,...g.path].map(p=>iso(p.x,p.y));c.setLineDash([6,6]);line(pts,cyan,2);c.setLineDash([]);diamond(...pts.at(-1),42,null,cyan,1.6);c.restore()}
    }else if(this.night){this.night=null;this.haze.canvas.style.opacity=''}
    if(this.props.sparks&&!this.edit)leaping(g,this.props.sparks,t)
    if(this.keys&&!this.edit&&!this.glory)keycaps(g,this.keys,t)
    if(g.ice!==undefined&&misted(g,0)){ // the same behind ice
      for(const b of g.guards)if(at(g.level,b.x,b.y+1)==='Y'&&!b.asleep){const [x,y]=iso(b.cx,b.cy);glow(x,y-22,34,30,red,.45)}
    }
    if(g.fans){
      if(this.panes)for(const b of g.guards){ // behind white glass only a red spot is left of them
        const k=Math.round(b.cy)*32+Math.round(b.cx),v=Math.max(0,...[k+1,k+32,k+33].map(n=>this.panes.k.get(n)||0));if(v>.1&&!b.asleep){const [x,y]=iso(b.cx,b.cy);glow(x,y-22,34,30,red,.5*v)}
      }
      if(!this.glory)gusts(g,t)
    }
    if(g.core&&!this.edit&&!this.glory)pulls(g,t,true)
    leaps(g);hops(g,dt);gifts(g);if(g.gaze&&!this.glory)glances(g,t)
    if(g.beeps&&!this.edit&&!this.glory){errands(g,this.hover,t,.3);whispers(g,t)}
    if(this.edit||this.tell)for(const b of g.guards){ // what a guard carries, its back may be turned away
      if(!b.back||b.asleep||!this.edit&&cos(b.angle-Math.PI/4)<-.2)continue
      const [a,d]=iso(b.cx,b.cy),k=this.edit?1:1.75
      if(this.tell)glow(a,d-124,75,42,'#ff9d1e',.75)
      for(const [i,t] of [...b.back].entries())small(a+(i-(b.back.length-1)/2)*20*k,d-104-9*k,t,1,k)
    }
    if(this.edit){
      for(const b of g.guards){
        const [a,d]=iso(b.x,b.y)
        line([[a,d],iso(b.x+b.dx*(b.length||.75),b.y+b.dy*(b.length||.75))],gold,3)
      }
    }
    if(this.glory)aimed(g)?g.level.frost||(this.props.bed?homely(g,this.glory):unlocked(g,this.glory,this)):triumph(g,this.glory,this)
    const q=this.hover
    if(q&&!this.hides(q.x,q.y)&&g.level.rows[q.y]?.[q.x]&&(this.edit||!solid(g,q.x,q.y))){
      diamond(...iso(q.x,q.y),58,'#c7fcff30',this.edit?gold:cyan,2.5)
    }
    if(this.hint&&!this.glory&&t<this.hint.until){ // what Vera's hint is about
      const [x,y]=iso(this.hint.x,this.hint.y),n=t*.55%1,k=Math.min(1,(t-this.hint.from)*2,this.hint.until-t)
      c.save();c.globalAlpha=Math.max(0,k)*(1-n);oval(x,y,40+46*n,20+23*n,null,gold,3.5);c.globalAlpha=Math.max(0,k);oval(x,y,42,21,null,'#ffd98a',2.2)
      const h=y-118-7*Math.abs(sin(t*3));path([[x-13,h-8],[x+13,h-8],[x,h+9]]);fill(gold);stroke('#3a2200',1.5);c.restore()
    }
    if(this.marked)diamond(...iso(this.marked.x,this.marked.y),63+2*sin(t*5),gold+'22',gold,3)
    // Light suspended in the haze over the rear wall.
    const lit=[...g.player.t==='S'?[g.player]:[],...o?[o]:[],...g.guards.filter(b=>b.asleep).map(b=>({x:b.cx,y:b.cy}))].map(p=>iso(p.x,p.y))
    for(const p of objects){
      if(!lamp(p))continue
      const [x,y]=iso(p.x,p.y)
      for(const sign of [-1,1]){
        if(at(g.level,p.x-(sign===-1?1:0),p.y-(sign===1?1:0))!==' '||p.t==='E')continue
        const k=Math.min(1,...lit.map(([a,b])=>Math.max(.12,(Math.hypot(a-x-30*sign,(b-y)*1.5)-30)/90))) // whoever stands before a lamp keeps the own colours
        glow(x+30*sign,y-39,93,64,'#64ceff',(.13+.04*sin(t*2+x))*k*(1-(this.night?.k1||0))*(this.veil?this.seen(p):1)*(g.ice!==undefined?1-frozen(g):this.props.table?(this.loose.lit.has(p.y*32+p.x)?1.5:.15):1))
      }
    }
    const missing=this.edit||!(g.switches.size||this.locked>t)?[]:(!g.open?shared(g):this.locked>t?g.objects.filter(p=>p.t==='A'):[]).filter(p=>!g.switches.has(p.y*32+p.x))
    for(const p of missing){ // the switch that is still wanted calls
      const [x,y]=iso(p.x,p.y),f=c.createLinearGradient(0,y,0,y-190)
      f.addColorStop(0,'#48acff88');f.addColorStop(1,'#48acff00')
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.6+.3*sin(t*3)
      path([[x-21,y],[x+21,y],[x+27,y-190],[x-27,y-190]]);fill(f)
      const n=t*.6%1;c.globalAlpha=1-n;oval(x,y,21+50*n,11+25*n,null,'#48acff',2.5);c.restore()
    }
    if(this.hold){dusk(this,this.hold);mark(this.hold)}
    c.restore()
    if(!this.edit)this.lens(W,H,mx,my)
    for(const p of missing)this.pointer(...this.screen(p),t)
    if(g.beeps&&!this.edit&&!this.glory)for(const b of g.guards)if(b.trip?.lure&&!b.asleep&&!b.tie&&g.tick<b.trip.turn)this.pointer(...this.screen({x:b.cx,y:b.cy}),t,gold,4)
    const way=!this.edit&&!this.glory&&!this.tell&&this.shown(home(g));if(way)this.pointer(...this.screen(way),t,way.t==='E'?green:way.t==='A'?'#48acff':yellow,way.t==='k'?1:5)
    if(this.hint&&!this.glory&&t<this.hint.until)this.pointer(...this.screen(this.hint),t,gold)
    if(g.post&&!this.edit&&!this.glory){ // where the key cores in the tube are, also outside the picture: one that lies quiet, then the noise
      for(const k of g.post)if(!k.moving&&k.at!==g.noise?.at)this.pointer(...this.screen(lying(g,k.at)),t,'#7d949b',1)
      if(g.noise)this.pointer(...this.screen(g.noise),t,yellow,2)
    }
    this.badge=o&&!this.edit&&!this.glory&&!this.tell&&this.hold?.drone!==o?this.friend(o,t):null
    if(g.core?.at===null&&!this.edit&&!this.glory&&g.core.by!==g.player){ // the big core turns heads from outside the picture too: on her badge, or where its hatch is
      if(!g.core.by)this.pointer(...this.screen(loose(g)),t,'#ffab3d',3)
      else if(this.badge)crystal(this.badge[0]+21,this.badge[1]-19,t,.4)
    }
    // Dust in three depths. The large flakes are close to the lens and out of focus.
    for(const [u,v,n,big] of motes){
      const k=big?1.5:.6+n*.7,x=((u*W-mx*k*.9+sin(n*9+t*.26)*23)%W+W)%W,y=((v*H-my*k*.9-t*9*(1+n))%H+H)%H
      if(big){c.globalAlpha=.035+.03*sin(t*.7+u*50);oval(x,y,7+n*15,7+n*15,u>.75?'#ffc99a':'#a8dfee')}
      else{c.globalAlpha=.24+.2*sin(t*1.6+u*50);oval(x,y,n*1.4+.3,n*1.4+.3,u>.83?'#ffc36d':'#bbebff')}
    }
    c.globalAlpha=1
    if(this.search)this.seek(this.search,t)
    if(this.stick)this.lever(this.stick)
    this.haze.draw(this,t,dt)
  }
  // Vera looks for cores: the map lies in the dark, every core is a blurred warm spot that becomes sharp, the last one a good
  // moment after the others. Then the light goes on. Works with every map, also with cores in the back of a guard.
  seek(s,t){
    const g=this.game,W=this.width,H=this.height,still=matchMedia('(prefers-reduced-motion:reduce)').matches
    s.cores??=[...g.objects.filter(p=>p.t==='*').map(p=>[...iso(p.x,p.y),-39]),...g.guards.flatMap(b=>[...b.back||''].filter(k=>k==='*').map((_,i,all)=>{const [x,y]=iso(b.cx,b.cy);return [x+(i-(all.length-1)/2)*35,y,-120]}))].sort((a,b)=>a[0]-b[0])
    const n=s.cores.length,dark=.94*(1-soft(since(s.t,LIGHT,.8))),size=Math.max(this.scale,.42)
    rect(0,0,W,H,'rgba(2,9,14,'+dark+')')
    s.found=0
    for(const [i,[a,b,h]] of s.cores.entries()){
      const from=.5+(i<n-1?.7*i/Math.max(1,n-2):1.75),x=a*this.scale+this.x,y=(b+h)*this.scale+this.y,near=since(s.t,from-.4,.6)
      const u=since(s.t,from,1.35),k=still?+(u>.5):soft(u),r=1-k
      if(!near)continue
      if(k>.9)s.found++
      c.globalAlpha=near*(dark/.94)
      const p=x+r*26*sin(t*1.3+i*2)*!still,q=y+r*14*cos(t*1.7+i)*!still
      glow(p,q,(46+96*r)*size,(42+84*r)*size,'#ff8a1e',.62-.2*r);glow(p,q,(22+66*r)*size,(24+54*r)*size,'#ffc247',.8-.35*r)
      c.globalAlpha*=k*k;small(p,q,'*',1,1.75*Math.max(this.scale,.36))
      if(u<1&&k>.6)oval(x,y,(90-52*k)*size,(90-52*k)*size,null,'#ffd98a',1.6) // got it
      c.globalAlpha=1
    }
  }
  // The other drone is outside the picture: her face at the edge, a tap there switches to her.
  friend(o,t){
    let [x,y]=this.screen(o);y-=30*this.scale
    const W=this.width,H=this.height,m=40,top=Math.min(150,H*.24),flat=H<=530,low=H-(flat?88:150)
    const {right,bottom,head}=this.words,under=(x,y,d)=>x<right+d&&y<bottom+d // the words at the top left would cover her, and the bar
    if(x>8&&x<W-8&&y>head+18+20*this.scale&&y<H-(flat?-6:40)&&!under(x,y,0))return null
    let a=clamp(x,m,W-m),b=clamp(y,Math.min(Math.max(top,head+m+8),H/2),Math.max(low,H/2))
    if(under(a,b,m))x-right>y-bottom?a=right+m:b=bottom+m
    c.save();c.translate(a,b)
    const g=this.game,seen=g.alarm&&g.watched===o,col=seen?red:'#6fdcec' // out there they have just seen her
    oval(0,0,27,27,'#081a26ea',col,2);if(seen){rect(-24,-40,48,5,'#0d161c');rect(-24,-40,Math.min(48,g.alarm*48/limit(g)),5,red)}c.beginPath();c.arc(0,0,25,0,tau);c.clip();const face=worn[o.second?'zwei1':'hero1'];if(face)c.drawImage(face[0],-58,-55,116,116);c.restore()
    c.save();c.translate(a,b);c.rotate(Math.atan2(y-b,x-a));const k=32+2*sin(t*3);path([[k,-8],[k+9,0],[k,8]]);fill(col);c.restore()
    return [a,b]
  }
  // At the edge of the picture: over there, outside.
  pointer(x,y,t,col='#48acff',key=0){ // key: 1 there it lies, 2 there it rattles, 3 the big core, 4 a guard on its way to a lure, 5 the way home
    const W=this.width,H=this.height,m=46,top=Math.min(120,H*.16),low=H-110
    if(x>m&&x<W-m&&y>top&&y<low)return
    let b=clamp(y,top,low);const a=clamp(x,key&&b<this.words.bottom+m?this.words.right+m:m,W-m)
    if((key===3||key===5)&&this.badge&&Math.hypot(a-this.badge[0],b-this.badge[1])<56)b=this.badge[1]+(this.badge[1]>low-60?-58:58)
    c.save();c.translate(a,b)
    oval(0,0,23,23,'#081a26e0',col,2)
    if(key===3)crystal(0,0,t,.36)
    else if(key===4)label('?',0,9,24,gold)
    else if(key===5){oval(0,0,9,9,null,col,2.4);oval(0,0,3.6,3.6,col)}
    else if(key){const n=key-1;keycore(n*2*sin(t*37),-n*3*Math.abs(sin(t*23)),t,.6);if(n)oval(0,0,25+14*(t*1.5%1),25+14*(t*1.5%1),null,'#ffe28a60',2)}
    else{oval(0,0,9,9,null,col===gold?gold:'#8fccff',2.4);oval(0,0,3.6,3.6,col===gold?gold:'#8fccff')}
    c.rotate(Math.atan2(y-b,x-a));const k=29+(key===1?0:3*sin(t*5))
    path([[k,-9],[k+11,0],[k,9]]);fill(col);c.restore()
  }
  lens(W,H,mx,my){
    const k=clamp(Math.sqrt(W*H)/1050,.5,1.3)
    c.globalAlpha=.9
    c.drawImage(near[0],-70-clamp(mx*.35,-60,240),-60-clamp(my*.35,-50,240),500*k,450*k)
    c.drawImage(near[1],W-520*k-clamp(mx*.35,-260,60)+30,H-270*k-clamp(my*.35,-240,60)+70*k,700*k,405*k)
    c.globalAlpha=1
  }
  // The stick under the thumb. Its arms are the four directions of the grid.
  lever({x,y,dir}){
    c.save();c.translate(x,y)
    oval(0,0,58,58,'#07141a90','#8fd9e960',1.5)
    dirs.forEach(([dx,dy],i)=>{
      const a=Math.atan2((dx+dy)*30,(dx-dy)*60),col=i===dir?cyan:'#8fd9e960'
      c.save();c.rotate(a)
      path([[34,-9],[48,0],[34,9]]);fill(col)
      c.restore()
    })
    c.restore()
  }
}
