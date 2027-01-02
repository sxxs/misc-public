// The air of the shaft: a volumetric layer on a WebGL canvas above the 2D world.
// Every pixel marches down its line of sight until it hits what stands there
// (height map), through drifting fog that the lamps, drones and cores light up
// (light map) and that hovering robots push aside (wake map). The world below is
// never read back, so the layer costs one pass and can simply be left out.
import {at,ray,spread,trap,solid,air,dirs} from './engine.js'

const UNIT=16, PAD=3, LOW=-90, SPAN=220 // light map cells per tile, margin in tiles, heights in the map
export const tall={'#':66,B:49,O:66,I:66,'=':66,'^':66,Y:66}
const VERTEX='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAGMENT=`precision highp float;
uniform sampler2D height,light,wake,noise,wind;
uniform vec2 size,origin,extent,grid;
uniform vec3 cam;
uniform float time,dense,lift,haste;
uniform vec4 room;uniform vec3 known; // a room nobody knows yet stands full of fog: its middle and half its size, and how far it has lifted (x, y, r)
vec2 cell(vec2 w){return vec2(w.x/120.+w.y/60.,w.y/60.-w.x/120.);}
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float bank_(vec2 g){return smoothstep(.36,.64,texture2D(noise,g*.045+vec2(time*.006,-time*.004)).r*.6+texture2D(noise,g*.11-vec2(time*.009,time*.003)).g*.4);}
// Shafts of daylight fall from the upper right, like those in the backdrop.
float beam(vec2 g,float z){
  vec2 q=g+vec2(-.2,1.)*z*.0135;
  float s=dot(q,vec2(.92,.39));
  float a=texture2D(noise,vec2(s*.052+time*.0016,.37)).r*.62+texture2D(noise,vec2(s*.17-time*.0023,.71)).r*.38;
  return smoothstep(.47,.66,a)*(.62+.38*texture2D(noise,q*.045).r);
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 w=(px-cam.xy)/cam.z;
  vec2 uv=(w-origin)/extent;
  float ground=${LOW}.,free=1.,deep=0.;
  if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.){vec3 h=texture2D(height,uv).rgb;deep=smoothstep(.1,.5,h.b-h.r);ground=h.r*${SPAN}.+(${LOW}.);free=clamp(h.g/max(h.r,.004),0.,1.);}
  float base=max(ground,0.);
  const int N=9;
  // Beyond the platform the air is thinner, or the shaft behind would vanish.
  float open_=mix(.36,1.,smoothstep(-90.,-76.,ground));
  float top=104.,stepz=(top-ground)/float(N);
  float z=top-stepz*hash(gl_FragCoord.xy);
  float through=1.;
  vec3 col=vec3(0.);
  vec3 air=vec3(.050,.158,.196);
  for(int i=0;i<N;i++){
    vec2 g=cell(w+vec2(0.,z));
    vec2 m=(g+${PAD}.5)/grid;
    float a=texture2D(noise,g*.043+vec2(time*.0042,-time*.0027)+z*.0011).r;
    float b=texture2D(noise,g*.127+vec2(-time*.0075,time*.0052)-z*.0024).g;
    float n=a*.66+b*.34;
    float bank=smoothstep(.42,.66,n);
    float up=max(z,0.);
    float d=(bank*bank*2.7+.10)*exp(-up/24.)+.075+.16*bank*exp(-up/80.);
    if(z<0.)d=(.85+bank*1.2)*(1.-.82*deep); // little fog in a narrow gap: it has to look deep
    d*=open_;
    float on=step(0.,min(min(m.x,m.y),min(1.-m.x,1.-m.y)));
    vec3 glow=texture2D(light,m).rgb*on;
    float clear=texture2D(wake,m).r*on;
    // In a draught the fog is torn into long banks that run with the wind, and where it ends they pile up and rise.
    vec3 blow=texture2D(wind,m).rgb*on;
    vec2 dir=(blow.rg*255.-128.)/127.*on;
    float wind_=smoothstep(.12,.7,length(dir))*step(0.,z)*free;
    float hush=0.,pale=0.,thin=mix(.36,1.,smoothstep(2.,24.,ground)); // over an open floor one looks through more of it than over a wall
    if(wind_>0.){
      dir=normalize(dir);
      float along=dot(g,dir)-time*haste,across=dot(g,vec2(-dir.y,dir.x));
      float c=texture2D(noise,vec2(along*.0625,across*.16+up*.0021)).r*.68+texture2D(noise,vec2(along*.1875,across*.43-up*.004)).g*.32;
      float torn=smoothstep(.44,.66,c);
      float lid=1.-smoothstep(62.,104.,up); // the halls are deep: only what stands above the front wall is seen
      d=mix(d,(torn*2.6+.05)*lid*thin,wind_);
      pale=wind_*torn*lid;
      d+=wind_*blow.b*(.4+1.2*torn)*lid*thin;
    }
    if(room.z>0.){
      vec2 o=abs(g-room.xy)-room.zw;
      float full=(1.-smoothstep(-1.5,.5,max(o.x,o.y)+(n-.5)*2.2))*smoothstep(-2.6,0.,length(g-known.xy)-known.z)*(1.-smoothstep(36.,96.,up+(n-.5)*50.))*smoothstep(-70.,0.,z);
      if(full>.002){float c=bank_(g);d=mix(d,2.6+2.2*c,full);pale+=full*(.05+.12*c);hush=full;}
    }
    d*=1.-.86*clear*exp(-up/60.);
    float s=beam(g,z);
    vec3 lit=air*(.85+.5*n)*(1.-.3*hush)+glow*glow*3.1*exp(-up/46.)*(1.-1.1*wind_*(1.-thin))+vec3(.26,.56,.64)*s*1.15*(1.-.8*hush)+vec3(.25,.42,.46)*pale;
    float t=exp(-d*dense*stepz*.0132);
    col+=through*(1.-t)*lit;
    through*=t;
    z-=stepz;
  }
  // Light that lands on the floor and lids, and dust that keeps deep blacks grey.
  float s=ground>-1.?beam(cell(w+vec2(0.,ground)),ground):0.;
  col+=through*(vec3(.075,.17,.20)*s*.75+vec3(.011,.026,.032)*lift);
  float alpha=1.-through;
  vec2 v=px/size-.5;
  float edge=smoothstep(.30,.98,dot(v,v)*2.);
  float grain=hash(gl_FragCoord.xy+fract(time*7.)*61.)-.5;
  col*=1.-.5*edge;
  alpha=mix(alpha,1.,.42*edge)+grain*.022;
  col+=max(grain,0.)*.012;
  gl_FragColor=vec4(col,clamp(alpha,0.,1.));
}`

export const lamp=p=>(p.x+p.y)%4===1&&!'*kMU'.includes(p.t) // on the wall behind this field; it would drown the glow of a core
// The edges at the back of the floor: {x,y,sign} (-1 along y, 1 along x). A wall stands only where there is nothing behind it. Where floor lies
// behind the gap (`open`), a wall would hide how deep it is and the gap would look like a box standing on the floor: there is only a rail.
// Where the floor goes on in the fog (`dim`, see veil in view.js) there is neither.
// One straight line has one look from end to end. last: here it ends, one sees its end.
export function edges(l){
  const out=[],none=(x,y)=>at(l,x,y)===' ',void_=(x,y)=>none(x,y)&&!l.dim?.(x,y)
  const behind=(x,y,sign)=>{for(let i=1;i<=3;i++)for(let j=0;j<=3;j++)if(sign<0?!none(x-i,y-j):!none(x-j,y-i))return true;return false}
  for(const sign of [-1,1]){
    const on=(x,y)=>!none(x,y)&&(sign<0?void_(x-1,y):void_(x,y-1)&&at(l,x,y)!=='E'),[dx,dy]=sign<0?[0,1]:[1,0]
    l.rows.forEach((r,y)=>[...r].forEach((_,x)=>{
      if(!on(x,y)||on(x-dx,y-dy))return
      const run=[];for(let a=x,b=y;on(a,b);a+=dx,b+=dy)run.push({x:a,y:b,sign})
      const open=run.some(p=>behind(p.x,p.y,sign));run.forEach((p,i)=>out.push({...p,open,first:!i,last:i===run.length-1}))
    }))
  }
  return out
}
// A field of a gap that is up to four fields wide: one looks down between two edges, it is dark there.
export const gap=(l,x,y)=>{
  if(at(l,x,y)!==' '||l.dim?.(x,y))return false
  const far=(dx,dy)=>[1,2,3,4].find(i=>at(l,x+i*dx,y+i*dy)!==' ')||9
  return far(-1,0)+far(1,0)<6||far(0,-1)+far(0,1)<6
}
const calm=matchMedia('(prefers-reduced-motion:reduce)')
const iso=(x,y)=>[(x-y)*60,(x+y)*30],clampTo=(v,n)=>Math.max(0,Math.min(n-1,v))
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
// Smooth tiling noise in two channels.
function clouds(){
  const s=256,c=sheet(s,s),x=c.getContext('2d'),d=x.createImageData(s,s)
  let seed=5
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let ch=0;ch<2;ch++){
    const sum=new Float32Array(s*s)
    for(let n=4,amp=1;n<=128;n*=2,amp*=.53){
      const v=Array.from({length:n*n},rnd)
      for(let j=0;j<s;j++)for(let i=0;i<s;i++){
        const u=i*n/s,w=j*n/s,a=Math.floor(u),b=Math.floor(w),f=u-a,g=w-b
        const p=f*f*(3-2*f),q=g*g*(3-2*g),e=(a+1)%n,h=(b+1)%n
        sum[j*s+i]+=amp*((v[b*n+a]*(1-p)+v[b*n+e]*p)*(1-q)+(v[h*n+a]*(1-p)+v[h*n+e]*p)*q)
      }
    }
    let lo=Infinity,hi=-Infinity
    for(const v of sum){lo=Math.min(lo,v);hi=Math.max(hi,v)}
    sum.forEach((v,i)=>d.data[i*4+ch]=255*(v-lo)/(hi-lo))
  }
  for(let i=3;i<d.data.length;i+=4)d.data[i]=255
  x.putImageData(d,0,0)
  return c
}

export class Haze{
  quality=.7
  slow=0
  calm=false // no wind in it
  constructor(canvas){
    this.canvas=canvas
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null})
    canvas.addEventListener('webglcontextrestored',()=>{this.start();if(this.game)this.load(this.game,this.bounds,this.props,this.less)})
    this.start()
  }
  start(){
    const gl=this.gl=this.canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'low-power'})
    if(!gl)return
    const prog=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){
      const s=gl.createShader(type)
      gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(prog,s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())console.warn(gl.getShaderInfoLog(s))
    }
    gl.linkProgram(prog)
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){this.gl=null;return}
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0);gl.bindAttribLocation(prog,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(prog,'p'),2,gl.FLOAT,false,0,0)
    this.at=Object.fromEntries(['size','origin','extent','grid','cam','time','dense','lift','haste','room','known'].map(k=>[k,gl.getUniformLocation(prog,k)]))
    this.tex={}
    ;['height','light','wake','noise','wind'].forEach((k,i)=>{
      this.tex[k]=gl.createTexture()
      gl.uniform1i(gl.getUniformLocation(prog,k),i)
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.tex[k])
      const wrap=k==='noise'?gl.REPEAT:gl.CLAMP_TO_EDGE
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    })
    this.upload('noise',this.clouds??=clouds())
  }
  upload(k,source){
    const gl=this.gl,i=['height','light','wake','noise','wind'].indexOf(k)
    gl.activeTexture(gl.TEXTURE0+i)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
  }
  load(g,bounds,props={},less=null){ // less: the same place without the room nobody knows yet
    this.props=props
    const fresh=this.game?.level!==g.level
    this.game=g;this.bounds=bounds;this.less=less
    if(!this.gl)return
    this.upload('height',this.high=this.heights(less||g,bounds));this.spared=''
    this.part=less&&{low:this.high,top:this.heights(g,bounds),mix:sheet(this.high.width,this.high.height)}
    const cols=g.level.rows[0].length+2*PAD+1,rows=g.level.rows.length+2*PAD+1
    this.grid=[cols,rows]
    this.lamps=this.fixed(less||g,cols,rows)
    if(less){this.part.dark=this.lamps;this.part.bright=this.fixed(g,cols,rows);this.part.lit=sheet(this.lamps.width,this.lamps.height)}
    this.light=sheet(cols*UNIT,rows*UNIT)
    if(fresh||!this.wind||this.wind.width!==cols||this.wind.height!==rows){this.wind=sheet(cols,rows);this.blown=new Map()}
    this.stirred=true
    if(fresh||!this.wake||this.wake.width!==cols*8||this.wake.height!==rows*8){
      this.wake=sheet(cols*8,rows*8)
      const x=this.wake.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,cols*8,rows*8)
    }
  }
  // The room is uncovered as far as r fields from at: its floor rises out of the fog and its lamps go on.
  unveil([a,b],r,soft){
    const q=this.part;if(!this.gl||!q)return
    const lay=(to,from,over,draw)=>{
      const x=to.getContext('2d'),s=this.spare0??=sheet(1,1);if(s.width!==to.width||s.height!==to.height){s.width=to.width;s.height=to.height}
      const y=s.getContext('2d');y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='copy';y.drawImage(over,0,0);y.globalCompositeOperation='destination-in'
      draw(y);const f=y.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,'#000');f.addColorStop(Math.max(0,1-soft/Math.max(r,soft)),r<soft?'rgba(0,0,0,'+r/soft+')':'#000');f.addColorStop(1,'#0000')
      y.fillStyle=f;y.fillRect(-99,-99,198,198)
      x.globalCompositeOperation='copy';x.drawImage(from,0,0);x.globalCompositeOperation='source-over';x.drawImage(s,0,0);return to
    }
    const {left,top,w}=this.bounds,k=q.low.width/w,[u,v]=iso(a,b)
    this.upload('height',this.high=lay(q.mix,q.low,q.top,y=>y.setTransform(84.85*k,0,0,42.43*k,(u-left)*k,(v-top)*k)))
    this.lamps=lay(q.lit,q.dark,q.bright,y=>y.setTransform(UNIT,0,0,UNIT,(a+PAD+.5)*UNIT,(b+PAD+.5)*UNIT))
  }
  // What the eye meets at each point of the floor plan, as height above the floor.
  heights(g,{left,top,w,h}){
    const k=Math.min(.5,2048/Math.max(w,h)),c=sheet(w*k,h*k),x=c.getContext('2d')
    x.scale(k,k);x.translate(-left,-top)
    const grey=z=>{const v=Math.round(255*(z-LOW)/SPAN);return 'rgb('+v+','+v+','+v+')'}
    x.fillStyle=grey(LOW);x.fillRect(left,top,w,h)
    // An upright face, seen from z0 at its foot to z1 at its upper edge.
    const face=(a,b,sign,z0,z1)=>{
      x.save();x.translate(a,b);x.transform(1,sign*.5,0,1,0,0)
      const f=x.createLinearGradient(0,-z0,0,-z1)
      f.addColorStop(0,grey(z0));f.addColorStop(1,grey(z1))
      x.fillStyle=f;x.fillRect(-31,-z1,62,z1-z0);x.restore()
    }
    const lid=(a,b,r,z)=>{x.beginPath();x.moveTo(a-r,b-z);x.lineTo(a,b-r/2-z);x.lineTo(a+r,b-z);x.lineTo(a,b+r/2-z);x.fillStyle=grey(z);x.fill()}
    const list=g.objects.slice().sort((a,b)=>a.x+a.y-b.x-b.y),back=new Map(edges(g.level).map(e=>[e.sign+','+e.x+','+e.y,e.open?8:36]))
    for(const p of list){
      const [a,b]=iso(p.x,p.y)
      face(a+30,b+15,-1,-78,0);face(a-30,b+15,1,-78,0)
    }
    if(this.props.shop){ // the room behind the pane stands beside the floor
      const [u,v]=this.props.shop
      x.beginPath();for(const [i,j,z] of [[-1,0,-20],[-1,0,141],[-1,-.85,141],[1,-.85,141],[1,-.85,-20],[1,0,-20]]){const [a,b]=iso(u+i,v+j);x.lineTo(a,b-z)}
      x.fillStyle=grey(141);x.fill()
      for(const i of [-.5,.5])face(...iso(u+i,v),1,0,141)
      face(...iso(u+1,v-.42),-1,0,141)
    }
    for(const p of list)lid(...iso(p.x,p.y),61,0)
    x.globalCompositeOperation='lighter' // more blue than red marks a narrow gap
    g.level.rows.forEach((r,j)=>[...r].forEach((_,i)=>{if(gap(g.level,i,j)){const [a,b]=iso(i,j);x.save();x.translate(a,b);x.scale(100,50)
      const f=x.createRadialGradient(0,0,.2,0,0,1);f.addColorStop(0,'#00f');f.addColorStop(1,'#00f0');x.fillStyle=f;x.fillRect(-1,-1,2,2);x.restore()}}))
    x.globalCompositeOperation='source-over'
    if(g.level.shaft)lid(...iso(...g.level.shaft),120,34) // the large hatch stands beside the floor
    for(const p of list){
      const [a,b]=iso(p.x,p.y),z=tall[p.t]
      for(const sign of [-1,1]){const up=back.get(sign+','+p.x+','+p.y);if(up)face(a+30*sign,b-15,sign,0,up)}
      if(z){
        face(a+30,b+15,-1,0,z);face(a-30,b+15,1,0,z);lid(a,b,60,z)
      }
    }
    return c
  }
  spot(x,gx,gy,r,color,a=1){
    x.save();x.translate((gx+PAD+.5)*UNIT,(gy+PAD+.5)*UNIT);x.scale(r*UNIT,r*UNIT);x.globalAlpha*=a
    const f=x.createRadialGradient(0,0,0,0,0,1)
    f.addColorStop(0,color);f.addColorStop(.4,color+'70');f.addColorStop(1,color+'00')
    x.fillStyle=f;x.fillRect(-1,-1,2,2);x.restore()
  }
  fixed(g,cols,rows){
    const c=sheet(cols*UNIT,rows*UNIT),x=c.getContext('2d')
    x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='lighter'
    for(const p of g.objects){
      if(lamp(p)){
        if(at(g.level,p.x-1,p.y)===' ')this.spot(x,p.x-.4,p.y,2.1,'#3f8fa6',.8)
        if(p.t!=='E'&&at(g.level,p.x,p.y-1)===' ')this.spot(x,p.x,p.y-.4,2.1,'#3f8fa6',.8)
      }
      if((p.x+p.y)%3===1){
        if(at(g.level,p.x+1,p.y)===' ')this.spot(x,p.x+.9,p.y,1.1,'#b4581c',.6)
        if(at(g.level,p.x,p.y+1)===' ')this.spot(x,p.x,p.y+.9,1.1,'#b4581c',.6)
      }
      if(p.t==='E')this.spot(x,p.x,p.y,1.9,'#26a673',.9)
      if(p.t==='N')this.spot(x,p.x,p.y,1.4,'#7b55c4',.8)
    }
    if(g.level.shaft)this.spot(x,...g.level.shaft,1.9,'#a8702c',.6)
    if(this.props.shop)this.spot(x,this.props.shop[0],this.props.shop[1]+.5,1.9,'#a8702c',.55)
    x.globalCompositeOperation='darken';x.fillStyle='rgb(190,130,140)';x.fillRect(0,0,c.width,c.height) // three lamps in a corner are not three times as bright
    this.there={w:c.width,h:c.height,d:x.getImageData(0,0,c.width,c.height).data}
    return c
  }
  shine(x,p,r,a){ // the light of a drone: less of it where the lamps are bright already, or she would drown in it
    const {w,h,d}=this.there,i=Math.round((p.x+PAD+.5)*UNIT),j=Math.round((p.y+PAD+.5)*UNIT)
    this.spot(x,p.x,p.y,r,'#2fa9b8',a*(1-.85*(d[(clampTo(j,h)*w+clampTo(i,w))*4+2]||0)/140))
  }
  paint(t){
    const g=this.game,x=this.light.getContext('2d')
    x.globalCompositeOperation='copy';x.drawImage(this.lamps,0,0)
    x.globalCompositeOperation='lighter'
    for(const p of g.objects){
      const k=p.y*32+p.x
      if(p.t==='*'&&!g.taken.has(k))this.spot(x,p.x,p.y,1.7,'#d07a14',.85+.1*Math.sin(t*2.7+p.x))
      if(p.t==='T'&&trap(g,p)<88)this.spot(x,p.x,p.y,1.3,'#d8242c',.7+.3*Math.random())
      if(p.t==='k'&&!g.found.has(k)||p.t==='F'&&g.plugged.has(k))this.spot(x,p.x,p.y,1.5,'#d0a03a',.8)
      if('<>vu'.includes(p.t))this.spot(x,p.x,p.y,1.2,'#4a8fa0',.5)
      if(p.t==='G')this.spot(x,p.x,p.y,solid(g,p.x,p.y)?1.2:1.9,'#c08a1c',solid(g,p.x,p.y)?.4:.75)
      if(p.t==='A')this.spot(x,p.x,p.y,1.2,g.switches.has(k)?'#26a673':'#2c78b8',.7)
      if((p.t==='D'||p.t==='P')&&solid(g,p.x,p.y))this.spot(x,p.x,p.y,1.4,p.t==='D'?'#2c78b8':'#7b55c4',.7)
      if(p.t==='L'&&g.lure?.until>g.tick&&g.lure.x===p.x&&g.lure.y===p.y)this.spot(x,p.x,p.y,3,'#d07a14',.8)
    }
    if(g.core){const q=g.core.by||{x:(g.core.at??g.core.flap)%32,y:(g.core.at??g.core.flap)>>5};this.spot(x,q.x,q.y,3.2,'#d8781c',.95)}
    for(const b of g.guards){
      if(b.back&&!b.asleep)this.spot(x,b.cx-.45*Math.cos(b.angle),b.cy-.45*Math.sin(b.angle),.8,'#d07a14',.55)
      if(b.asleep||b.dock?.lid>.5)continue
      const X=v=>(v+PAD+.5)*UNIT
      x.save()
      const f=x.createRadialGradient(X(b.cx),X(b.cy),0,X(b.cx),X(b.cy),b.range*UNIT)
      f.addColorStop(0,'#ff3a28');f.addColorStop(.5,'#c0201fb0');f.addColorStop(1,'#a0181800')
      x.fillStyle=f;x.beginPath();x.moveTo(X(b.cx),X(b.cy))
      for(let i=-16;i<=16;i++){
        const a=b.angle+i*spread/16,d=ray(g,b,a)
        x.lineTo(X(b.cx+Math.cos(a)*d),X(b.cy+Math.sin(a)*d))
      }
      x.fill();x.restore()
    }
    if(g.player.t==='S')this.shine(x,g.player,1.5,g.cloak?.35:.75)
    if(g.other)this.shine(x,g.other.drone,1.2,.45)
    const w=this.wake.getContext('2d')
    w.globalCompositeOperation='source-over'
    if((this.count=(this.count||0)+1)%3===0){w.fillStyle='rgba(0,0,0,.035)';w.fillRect(0,0,this.wake.width,this.wake.height)}
    const push=(gx,gy,r,a)=>{
      const cx=(gx+PAD+.5)*8,cy=(gy+PAD+.5)*8,f=w.createRadialGradient(cx,cy,0,cx,cy,r*8)
      f.addColorStop(0,'rgba(255,255,255,'+a+')');f.addColorStop(1,'rgba(255,255,255,0)')
      w.fillStyle=f;w.fillRect(cx-r*8,cy-r*8,r*16,r*16)
    }
    if(g.player.t==='S')push(g.player.x,g.player.y,1.05,.2)
    if(g.other)push(g.other.drone.x,g.other.drone.y,.8,.12)
    for(const b of g.guards)push(b.cx,b.cy,.8,.12)
  }
  // The signs on gates and sockets stay readable: no fog is blown across them. Green less than red in the height map says where.
  spare(signs){
    if(!this.game.fans)return
    const key=signs.map(s=>s.map(Math.round)).join()
    if(key===this.spared)return
    this.spared=key
    const {left,top,w}=this.bounds,c=sheet(this.high.width,this.high.height),x=c.getContext('2d'),k=c.width/w
    x.drawImage(this.high,0,0);x.scale(k,k);x.translate(-left,-top);x.globalCompositeOperation='multiply'
    for(const [a,b,r] of signs){
      const R=2.6*r+10,f=x.createRadialGradient(a,b,0,a,b,R)
      f.addColorStop(0,'#f0f');f.addColorStop(.55,'#f0f');f.addColorStop(1,'#fff');x.fillStyle=f;x.fillRect(a-R,b-R,2*R,2*R)
    }
    this.upload('height',c)
  }
  // One dot per field: where the wind goes (red, green, 128 is calm) and where it ends (blue). It sets in and dies down within half a second.
  stir(dt){
    const {draught,ends}=this.calm?{draught:new Map(),ends:[]}:air(this.game),stop=new Set(ends.map(e=>e.y*32+e.x))
    for(const [k,d] of draught){const b=this.blown.get(k);if(!b||b.d!==d)this.blown.set(k,{d,a:0,end:0})}
    let moved=this.stirred
    for(const [k,b] of this.blown){
      const to=draught.has(k)?1:0,end=stop.has(k)?1:0
      if(b.a===to&&b.end===end)continue
      const near=(v,w)=>Math.abs(w-v)<.01?w:v+(w-v)*Math.min(1,dt*5)
      b.a=near(b.a,to);b.end=near(b.end,end);moved=true
      if(!b.a&&!to)this.blown.delete(k)
    }
    if(!moved)return
    this.stirred=false
    const {width:w,height:h}=this.wind,x=this.wind.getContext('2d'),p=x.createImageData(w,h)
    for(let i=0;i<w*h;i++)p.data.set([128,128,0,255],i*4)
    for(const [k,{d,a,end}] of this.blown)p.data.set([128+127*a*dirs[d][0],128+127*a*dirs[d][1],255*a*end,255],((k>>5)+PAD)*w*4+(k%32+PAD)*4)
    x.putImageData(p,0,0);this.upload('wind',this.wind)
  }
  draw(view,t,dt){
    const gl=this.gl
    if(!gl||!this.light)return
    // In the game takt.js decides how much of it there is (fixedQuality). Elsewhere: less resolution first, no fog at all as the last resort.
    if(dt>.027&&dt<.2)this.slow++
    else this.slow=Math.max(0,this.slow-.4)
    if(this.slow>50&&!this.fixedQuality){this.quality*=.72;this.slow=0}
    if(this.quality<.24){this.canvas.style.display='none';this.away=true;return}
    if(this.away){this.canvas.style.display='';this.away=false}
    const W=Math.round(view.width*this.quality),H=Math.round(view.height*this.quality)
    if(this.canvas.width!==W||this.canvas.height!==H){this.canvas.width=W;this.canvas.height=H}
    this.paint(t);this.stir(dt);this.spare(view.signs||[])
    this.upload('light',this.light);this.upload('wake',this.wake)
    const q=W/view.width,u=this.at,b=this.bounds
    gl.viewport(0,0,W,H)
    gl.uniform2f(u.size,W,H);gl.uniform2f(u.origin,b.left,b.top);gl.uniform2f(u.extent,b.w,b.h)
    gl.uniform2f(u.grid,...this.grid);gl.uniform3f(u.cam,view.x*q,view.y*q,view.scale*q)
    const q0=view.veil;gl.uniform4f(u.room,...q0?q0.bank:[0,0,0,0]);gl.uniform3f(u.known,...q0?[...q0.at,q0.r*1.25]:[0,0,0])
    gl.uniform1f(u.time,t%4000);gl.uniform1f(u.dense,view.edit?.42:1);gl.uniform1f(u.lift,1);gl.uniform1f(u.haste,calm.matches?.8:3.2)
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}
