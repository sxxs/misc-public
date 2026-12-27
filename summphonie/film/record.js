// "Die Platte": the world is one black record. Its groove carries a staff, the light is the needle: it leaps
// from note to note and cuts the melody into the groove. The record turns, the room and its lamps stand still.
// Notes are small dull dots on the track, nothing else is written. A second voice has a track of its own while it sings. d is the place across the staff, s along the groove.
import {WebGLRenderer,Scene,PerspectiveCamera,Mesh,InstancedMesh,BufferGeometry,Float32BufferAttribute,InstancedBufferAttribute,
  PlaneGeometry,CircleGeometry,ShaderMaterial,CanvasTexture,Vector2,Vector3,Vector4,Matrix4,Color,
  CustomBlending,OneFactor,DstColorFactor,OneMinusSrcAlphaFactor,MaxEquation,DoubleSide,DataTexture,RedFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'

const TAU=Math.PI*2, RIM=5, BAND=8   // one staff space = 1; BAND: how far in the staff of the second voice lies
const chance=x=>{const y=Math.sin(x*127.1+3.7)*43758.5453;return y-Math.floor(y)}
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*x*(x*(x*6-15)+10)}
const LEAD=new Color(1,.60,.27), SECOND=new Color(.50,.76,.88)

// ---------- notation ----------
const SHARP=[0,0,1,1,2,3,3,4,4,5,5,6], FLAT=[0,1,1,2,2,3,4,4,5,5,6,6]
const steps=(pitch,flats)=>{const p=Math.round(pitch),c=((p%12)+12)%12;return Math.floor(p/12)*7+(flats?FLAT:SHARP)[c]-41} // step 0 = B4, the middle line
function wantsFlats(notes){ // the major key that fits best decides the spelling
  const w=new Array(12).fill(0);for(const n of notes)w[((Math.round(n.pitch)%12)+12)%12]+=Math.min(1.5,n.end-n.at)
  let best=-1,key=0;for(const k of [0,7,5,2,10,9,3,4,8,11,1,6]){const s=[0,2,4,5,7,9,11].reduce((a,i)=>a+w[(k+i)%12],0);if(s>best+1e-6)best=s,key=k}
  return [5,10,3,8,1].includes(key)}
function shiftFor(notes){ // whole octaves, so that most of the voice stays near the staff
  if(!notes.length)return 0
  let best=1e9,shift=0;for(let k=-5;k<=5;k++){let c=Math.abs(k)*.02*notes.length;for(const n of notes){const s=Math.abs(steps(n.pitch+12*k));c+=Math.max(0,s-6)**2+s*.02}if(c<best)best=c,shift=k*12}return shift}
function readVoice(pages,name){const all=[];for(const p of pages)for(const n of p[name]||[])if(n.end>n.at)all.push({at:n.at,end:n.end,pitch:n.pitch})
  all.sort((a,b)=>a.at-b.at||b.pitch-a.pitch);return all.filter((n,i)=>!i||n.at-all[i-1].at>.03)}

// ---------- shaders ----------
const HEAD='precision highp float;\n'
const DOT_V=HEAD+`attribute vec4 aNote;uniform float uT;varying vec2 vQ;varying vec3 vP;varying float vAge,vVoice,vEnd,vSeed;
void main(){vAge=uT-aNote.x;vEnd=uT-aNote.y;vVoice=aNote.z;vSeed=fract(aNote.x*7.13)*50.+aNote.z*9.;vQ=position.xy*1.5;
vec4 w=instanceMatrix*vec4(vQ,0.,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
// a flat spot where the lacquer is roughened: dull, with a faint glow of its own that grows shortly before its turn.
// The light strikes it: it flares, a thin ring runs out over the record, and it cools to a dim ember.
const DOT_F=HEAD+`uniform vec3 uLight,uSecond,uC0,uC1;uniform float uT,uAll,uGlow2,uFlare;varying vec2 vQ;varying vec3 vP;varying float vAge,vVoice,vEnd,vSeed;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){float r=length(vQ),w=fwidth(r)+1e-4,on=smoothstep(-.02,.02,vAge),age=max(vAge,0.),hit=on*exp(-age*3.),sing=on*(1.-smoothstep(-.1,.7,vEnd));
float grain=mix(noise(vQ*30.+vSeed),.5,smoothstep(.012,.05,w)),flick=.5+.5*sin(uT*(1.1+fract(vSeed)*1.7)+vSeed*3.),front=uFlare-(uT-vAge),lit=smoothstep(0.,.25,front),size=(.25+.05*fract(vSeed*3.7))+.05*hit+(.2+.12*lit)*uAll,k=max(w,.03),dot_=smoothstep(size+k,size-k,r);
vec3 tone=mix(uC0,uC1,vVoice),q=mix(uLight,uSecond,vVoice)-vP;float near=mix(1.,uGlow2,vVoice)/(1.+dot(q,q)*.10),soon=smoothstep(-1.6,-.05,vAge);
vec3 wait=tone*(.23+.15*soon+.30*near)*(.8+.4*grain);
vec3 done=tone*(.36+.16*flick+.45*max(sing,exp(-age*1.4)))*(.9+.2*grain)+vec3(1.,.90,.72)*hit*.75*smoothstep(size,0.,r);
float x=(r-.3-1.15*(1.-exp(-age*5.)))/(.035+w),ring=on*exp(-x*x)*exp(-age*6.)*.55;
float dist=length(cameraPosition-vP),far=mix(1.-smoothstep(38.,84.,dist),1.,uAll);
vec3 c=(mix(wait,done,on)+(tone*.45*uAll+vec3(1.,.88,.68)*lit*(.45+.5*exp(-max(front,0.)*2.5)))*on)*dot_+tone*ring*(1.-dot_);
gl_FragColor=vec4(min(c,1.)*far,dot_);}`
const DISC_V=HEAD+`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const LINE=`float line(float x,float hw,float w){float k=max(hw,w*.5);return clamp((k-abs(x))/w+.5,0.,1.)*hw/k;}\n`
const DISC_F=HEAD+LINE+`varying vec3 vP;uniform sampler2D uCut;uniform vec3 uLight,uSecond,uLamp,uLamp2,uC0,uC1;uniform vec4 uHit[3];uniform vec3 uHot[8];uniform float uR0,uEnd,uEdge,uGlow,uGlow2,uAll,uPower,uNow,uPitch;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float brush(vec3 T,vec3 V,vec3 L,float n,float m){vec3 h=normalize(L+V);float t=dot(T,h);return exp(-t*t*n)*pow(max(h.y,0.),m);}
void main(){vec2 p=vec2(vP.x,-vP.z);float rho=length(p);vec2 r=p/rho;float a=atan(p.y,p.x);if(a<0.)a+=6.283185;
float q=(uR0-rho)/uPitch-a/6.283185,turn=floor(q+.5),d=(q-turn)*uPitch,F=a+turn*6.283185,s=uR0*F-uPitch/12.56637*F*F;
float w=abs(dot(r,dFdx(p)))+abs(dot(r,dFdy(p)))+1e-4;
vec3 V=normalize(cameraPosition-vP),T=vec3(-r.y,0.,-r.x);
float micro=.25+1.5*texture2D(uCut,vec2(rho/32.,.5)).r;      // the fine grooves; the mip levels keep them from shimmering
micro*=.62+.76*noise(p*.32)*(.6+.8*noise(p*1.3+7.));                 // handled before: the shine is uneven
float far=mix(1.-smoothstep(30.,95.,length(cameraPosition-vP))*.9,1.,uAll);
vec3 ql=uLight-vP;float dl=dot(ql,ql);
float calm=mix(1.-.65*exp(-dl*.012),1.,uAll);              // the room steps back around the light
vec3 c=vec3(.010,.010,.011);float b1=brush(T,V,normalize(uLamp-vP),mix(170.,60.,uAll),3.);
c+=micro*vec3(.50,.51,.53)*b1*(.32+.5*uAll)*far*calm;
#ifndef LOW
c+=micro*vec3(.74,.40,.20)*brush(T,V,normalize(uLamp2-vP),mix(200.,110.,uAll),3.)*(.06+.70*uPower*uPower*(1.-uAll)+.4*uAll)*far*calm;
#endif
// the needle light and the second voice: a pool, stretched across the grooves
c+=uC0*uGlow*micro*(brush(T,V,normalize(ql),50.,1.)/(1.+dl*.045)+.16/(1.+dl*.16));
if(uGlow2>.01){vec3 qs=uSecond-vP;float ds=dot(qs,qs);c+=uC1*uGlow2*micro*(brush(T,V,normalize(qs),60.,1.)*.5/(1.+ds*.07)+.12/(1.+ds*.2));}
// fine dust: three layers turned against each other, in drifts, seen only where light grazes it
{float lit=b1*.35*far+uGlow*.55/(1.+dl*.10);if(lit>.004&&uAll<1.){float dust=0.,drift=smoothstep(.45,.85,noise(p*.45+31.));vec2 g=p*2.3;float k=2.3;
for(int i=0;i<3;i++){vec2 cell=floor(g);float n=hash(cell+float(i)*17.),e=length(fract(g)-vec2(hash(cell+3.7),hash(cell+9.1)))/k,z=.004+.012*pow(hash(cell+5.3),6.);
dust+=step(1.-.05-.40*drift,n)*(1.-smoothstep(0.,z+w*.9,e))*min(1.,z/w*1.6)*(.3+.7*hash(cell+1.9));g=mat2(.80,.60,-.60,.80)*g*1.37+5.3;k*=1.37;}
c+=vec3(.85,.76,.66)*dust*lit*(1.-uAll);}}
// the staff: five deeper grooves. In a chorus they are gilded.
if(abs(d)<3.){float in5=smoothstep(-7.,-3.,s)*(1.-smoothstep(uEnd-1.,uEnd+10.,s));
vec3 staff=(vec3(.40,.39,.38)+b1*.3)*far*mix(1.,1.5,uAll)*(s<uNow?.75:1.)+uC0*uGlow*.75/(1.+dl*.02);
float hot=0.;for(int i=0;i<8;i++)hot=max(hot,uHot[i].z*smoothstep(uHot[i].x-1.,uHot[i].x+2.,s)*(1.-smoothstep(uHot[i].y-2.,uHot[i].y,s)));
staff=mix(staff,uC0*(.62*far+.9/(1.+dl*.012))*.8+vec3(.10,.07,.03)*far,hot);c+=uC0*hot*micro*.05*far*smoothstep(3.,2.,abs(d))*in5;
c+=staff*line(d-clamp(floor(d+.5),-2.,2.),.047+.035*uAll,w)*in5;}
// what was played runs on inside the groove, both ways
for(int i=0;i<3;i++){vec4 h=uHit[i];if(h.z<1.4){float x=abs(s-h.x),e=x-h.z*17.,y=d-h.y,g=exp(-e*e*.55-h.z*3.4-y*y*.32)*abs(h.w);c+=(h.w>0.?uC0:uC1)*g*(.08+.26*micro);}}
c*=smoothstep(0.,.5,uEdge-rho);c+=vec3(.5)*(b1+.12)*line(uEdge-rho-.35,.12,w)*uAll;
c+=(fract(sin(gl_FragCoord.x*.71+gl_FragCoord.y*3.17)*437.5)-.5)/150.;
gl_FragColor=vec4(c,1.);}`
// the staff of the second voice, there only while it sings
const STAFF_V=HEAD+`attribute vec3 aBand;varying vec3 vP,vB;void main(){vP=position;vB=aBand;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const STAFF_F=HEAD+LINE+`uniform vec3 uSecond,uC1;uniform float uGlow2,uAll,uNow;varying vec3 vP,vB;
void main(){vec3 q=uSecond-vP;float far=mix(1.-smoothstep(30.,80.,length(cameraPosition-vP))*.9,1.,uAll);
vec3 c=vec3(.30,.36,.39)*far*(vB.x<uNow?.75:1.)+uC1*uGlow2*.75/(1.+dot(q,q)*.02);
gl_FragColor=vec4(c*line(vB.y-clamp(floor(vB.y+.5),-2.,2.),.044+.03*uAll,fwidth(vB.y))*vB.z,0.);}`
// every piece of a trail is a capsule on the screen: round ends, so no corners show in narrow bends or at the head
const TRAIL_V=HEAD+`attribute vec3 aTo;attribute vec2 aAt,aCorner;uniform float uT,uMirror,uWide;uniform vec2 uView;uniform vec3 uHead;varying vec2 vL;varying vec4 vS;varying float vLen,vFar;
float wide(float age,float w){return max(uWide*(.04+.17*exp(-age*1.9))*projectionMatrix[1][1]*uView.y/w,1.6);}
void main(){gl_Position=vec4(2.,2.,2.,1.);if(uT<=aAt.x||(uMirror<0.&&uT-aAt.y>1.2))return;
vec3 p=position,q=uT<aAt.y?uHead:aTo;p.y+=.03*sin(aAt.x*8.+uT*1.7)*clamp(uT-aAt.x-.3,0.,5.);q.y+=.03*sin(aAt.y*8.+uT*1.7)*clamp(uT-aAt.y-.3,0.,5.);p.y*=uMirror;q.y*=uMirror;vec4 a=projectionMatrix*viewMatrix*vec4(p,1.),b=projectionMatrix*viewMatrix*vec4(q,1.);if(a.w<1.||b.w<1.)return;
vec3 A=a.xyz/a.w,B=b.xyz/b.w;vec2 pa=A.xy*uView*.5,t=B.xy*uView*.5-pa;vLen=length(t);t=vLen>.01?t/vLen:vec2(1.,0.);
vS=vec4(wide(uT-aAt.x,a.w),wide(max(uT-aAt.y,0.),b.w),uT-aAt.x,max(uT-aAt.y,0.));float R=max(vS.x,vS.y);
vL=vec2((aCorner.x>0.?vLen:0.)+aCorner.x*R,aCorner.y*R);vFar=aCorner.x>0.?b.w:a.w;
gl_Position=vec4((pa+t*vL.x+vec2(-t.y,t.x)*vL.y)*2./uView,aCorner.x>0.?B.z:A.z,1.);}`
const TRAIL_F=HEAD+`uniform vec3 uTone;uniform float uDim,uAll,uT;varying vec2 vL;varying vec4 vS;varying float vLen,vFar;
void main(){float u=clamp(vL.x/max(vLen,.01),0.,1.),side=length(vec2(vL.x-u*vLen,vL.y))/mix(vS.x,vS.y,u),age=mix(vS.z,vS.w,u);if(side>1.)discard;
float k=exp(-side*side*7.),core=exp(-side*side*60.),y=exp(-age*1.7),old=.08*exp(-age*.25)+.13*uAll;
float b=(uT-age)*9.,fb=fract(b),n=mix(fract(sin(floor(b)*78.2)*43758.5),fract(sin((floor(b)+1.)*78.2)*43758.5),fb*fb*(3.-2.*fb));k*=.55+.75*n;core*=.5+.8*n;
vec3 c=uTone*(k*(y*1.1+old))+vec3(1.,.93,.80)*core*exp(-age*4.)*.9;gl_FragColor=vec4(c*uDim*(1.-smoothstep(34.,76.,vFar)*(1.-uAll)),0.);}`
const GLOW_V=HEAD+`attribute vec4 aNote;uniform float uT,uAll,uFlare;varying vec2 vQ;varying float vK,vVoice;
void main(){float age=uT-aNote.x;vK=age>0.?.24*exp(-age*3.2)+.07*step(age,aNote.y-aNote.x)+uAll*.07:0.;float lit=smoothstep(0.,.25,uFlare-aNote.x);vK+=age>0.?lit*(.32+.5*exp(-max(uFlare-aNote.x,0.)*2.)):0.;vVoice=aNote.z;vQ=position.xy;
vec4 e=viewMatrix*vec4(instanceMatrix[3].xyz+vec3(0.,.2,0.),1.);e.xy+=position.xy*(1.9+1.5*vK+1.8*lit);gl_Position=vK<.004?vec4(2.,2.,2.,1.):projectionMatrix*e;}`
const GLOW_F=HEAD+`uniform vec3 uC0,uC1;varying vec2 vQ;varying float vK,vVoice;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float g=exp(-r*5.)*(1.-r);gl_FragColor=vec4(mix(uC0,uC1,vVoice)*g*vK*mix(.55,.34,vVoice),0.);}`
const ORB_V=HEAD+`uniform vec3 uAt;uniform float uSize;varying vec2 vQ;void main(){vQ=position.xy;vec4 e=viewMatrix*vec4(uAt,1.);e.xy+=position.xy*uSize;gl_Position=projectionMatrix*e;}`
const ORB_F=HEAD+`uniform vec3 uTone;uniform float uK,uT;varying vec2 vQ;void main(){float r=length(vQ);if(r>1.)discard;float an=atan(vQ.y,vQ.x);r*=1.+smoothstep(.1,.4,r)*(.10*sin(an*3.+uT*3.1)+.07*sin(an*5.-uT*4.3)+.05*sin(an*2.+uT*7.));float f=(1.-r)*(1.-r);
gl_FragColor=vec4((uTone*(exp(-r*r*26.)*.42+.04/(r+.12)*f)+vec3(1.,.97,.9)*smoothstep(.115,.075,r))*uK,0.);}`
const PRINT_V=HEAD+`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const PRINT_F=HEAD+`uniform sampler2D uMap;uniform float uK,uPaper;uniform vec3 uLamp;varying vec2 vU;varying vec3 vP;
void main(){vec4 m=texture2D(uMap,vU);vec3 h=normalize(normalize(uLamp-vP)+normalize(cameraPosition-vP));
gl_FragColor=vec4(m.rgb*uK*mix(1.,.55+.9*pow(max(h.y,0.),12.),uPaper),m.a*mix(uK,1.,uPaper));}`
// where a section begins: a thin line across the staff, a double one for a new part
const CUT_V=HEAD+`attribute vec3 aCut;varying vec3 vC,vP;void main(){vC=aCut;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const CUT_F=HEAD+LINE+`uniform vec3 uC0;uniform float uT,uAll;varying vec3 vC,vP;void main(){float age=uT-vC.y,k=age>0.?exp(-age*1.6):0.,x=vC.z>.5?abs(vC.x)-.15:vC.x;
float far=mix(1.-smoothstep(34.,80.,length(cameraPosition-vP)),1.,uAll);gl_FragColor=vec4((vec3(.50,.47,.43)+uC0*k*1.2)*line(x,.04,fwidth(vC.x))*far,0.);}`
// sparks of an impact
const SPARK_V=HEAD+`attribute vec3 aVel,aBorn;attribute vec2 aCorner;uniform float uT;uniform vec2 uView;varying vec2 vQ;varying vec2 vK;
void main(){float age=uT-aBorn.x,u=age/aBorn.z;gl_Position=vec4(2.,2.,2.,1.);if(u<=0.||u>=1.)return;float g=(1.-exp(-age*2.2))/2.2;vec3 p=position+aVel*g;p.y=abs(p.y-7.*age*age);
vec4 c=projectionMatrix*viewMatrix*vec4(p,1.);float px=max(.045*projectionMatrix[1][1]*uView.y/c.w,1.2);vQ=aCorner;vK=vec2((1.-u)*(1.-u)*min(1.,40./c.w),aBorn.y);c.xy+=aCorner*px*2./uView*c.w;gl_Position=c;}`
const SPARK_F=HEAD+`uniform vec3 uC0,uC1;varying vec2 vQ,vK;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4((mix(uC0,uC1,vK.y)+vec3(.5,.42,.3)*vK.x)*vK.x*(1.-r),0.);}`
// film grain: new 24 times a second, lighter and darker, soft and about a pixel and a half wide
const GRAIN_F=HEAD+`uniform float uT;varying vec2 vU;float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float k=floor(uT*24.);vec2 p=vU*vec2(480.,853.)+vec2(hash(vec2(k,3.)),hash(vec2(k,8.)))*400.,i=floor(p),f=fract(p);
float n=mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y)-.5;gl_FragColor=vec4(vec3(1.,.97,.93)*max(n,0.)*.055,max(-n,0.)*.17);}`
// the end: the picture itself is multiplied until it burns out
const BURN_F=HEAD+`uniform float uK;varying vec2 vU;void main(){gl_FragColor=vec4(vec3(1.,.93,.82)*uK,1.);}`
const WHITE_F=HEAD+`uniform float uK;varying vec2 vU;void main(){vec2 q=(vU-.5)*vec2(1.,1.78);gl_FragColor=vec4(vec3(1.,.90,.74)*uK*(uK+exp(-dot(q,q)*3.)),0.);}`
const MARK_V=HEAD+`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=vec3(0.);gl_Position=vec4(position.xy,0.,1.);}`

// ---------- the film ----------
export async function painter(canvas,data){
  try{await Promise.race([Promise.all([document.fonts.load('500 40px Familjen'),document.fonts.load('600 40px Familjen')]),new Promise(r=>setTimeout(r,1500))])}catch{}
  const W=720,H=1280,duration=Math.max(1,data.duration||1),pages=data.pages||[],cues=data.cues||[]
  const renderer=new WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.setClearColor(0x000000,1);renderer.info.autoReset=true
  const scene=new Scene(),camera=new PerspectiveCamera(46,W/H,.5,600)

  // voices
  const lead=readVoice(pages,'lead'),second=readVoice(pages,'second'),both=[...lead,...second].sort((a,b)=>a.at-b.at)
  const gaps=lead.slice(1).map((n,i)=>n.at-lead[i].at).filter(g=>g<2).sort((a,b)=>a-b)
  const beat=clamp(data.pulse?.beat||gaps[gaps.length>>1]||.6,.3,1.2)
  const speed=clamp(1.75/(gaps[Math.floor(gaps.length*.12)]||.3),4.6,8.5)
  const flats=wantsFlats(both)
  for(const [v,list] of [[0,lead],[1,second]]){const shift=shiftFor(list);for(const n of list){
    let step=steps(n.pitch+shift,flats);while(step>8)step-=7;while(step<-8)step+=7
    n.voice=v;n.d=step/2+v*BAND;n.s=n.at*speed
  }}
  const sink=Math.max(0,-3.6-Math.min(0,...lead.map(n=>n.d)))   // a melody deep below its staff: look lower
  // stretches in which a voice sings: its staff, its light and the framing follow them
  const stretches=(list,gap=2.6)=>{const o=[];for(const n of list){const l=o.at(-1);if(l&&n.at-l[1]<gap)l[1]=Math.max(l[1],n.end);else o.push([n.at,n.end])}return o}
  const sung=stretches(second),told=stretches(lead),pans=stretches(second,7),holds=stretches(lead,7),there=(list,t)=>{let k=0;for(const [x,y] of list)k=Math.max(k,smooth(x-4.6,x-.1,t)*(1-smooth(y+.1,y+5,t)));return k}   // slow, the camera glides over

  // the spiral: r^2 = R0^2 - s*PITCH/pi
  const PITCH=second.length?17:10.5,total=duration*speed,inner=15,R0=Math.sqrt(inner*inner+total*PITCH/Math.PI),edge=R0+RIM,wide=edge+14  // while the film runs the record goes on beyond the picture
  const radius=s=>Math.sqrt(Math.max(1,R0*R0-s*PITCH/Math.PI)),angle=s=>TAU*(R0-radius(s))/PITCH
  const place=(s,d,y,out)=>{const r=radius(s)-d,a=angle(s);return out.set(r*Math.cos(a),y,-r*Math.sin(a))}
  const frame=(s,d,y,m=new Matrix4())=>{const a=angle(s),c=Math.cos(a),q=Math.sin(a),r=radius(s)-d;return m.set(-q,-c,0,r*c, 0,0,1,y, -c,q,0,-r*q, 0,0,0,1)}

  // ---- shared uniforms ----
  const U={uT:{value:0},uLight:{value:new Vector3()},uSecond:{value:new Vector3(0,-99,0)},uLamp:{value:new Vector3()},uLamp2:{value:new Vector3()},uC0:{value:LEAD},uC1:{value:SECOND},
    uAll:{value:0},uGlow:{value:1},uGlow2:{value:0},uPower:{value:0},uNow:{value:0},uHit:{value:[0,1,2].map(()=>new Vector4(-99,0,9,0))},uR0:{value:R0},uEnd:{value:total},uEdge:{value:edge},uPitch:{value:PITCH},uCut:{value:null},uFlare:{value:-9},uHot:{value:Array.from({length:8},()=>new Vector3(-99,-99,0))},uView:{value:new Vector2(W,H)}}
  const made=[],keep=o=>(made.push(o),o)
  const material=(v,f,own={},opt={})=>keep(new ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:{...U,...own},...opt}))
  const ADD={transparent:true,depthWrite:false,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:OneFactor,blendDstAlpha:OneFactor}
  const put=(geo,mat,order)=>{keep(geo);const m=new Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=order;m.matrixAutoUpdate=false;scene.add(m);return m}

  // ---- record ----
  {const n=2048,px=new Uint8Array(n),hash=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)}
    const noise=(x,m,o)=>{const i=Math.floor(x),f=x-i,k=f*f*(3-2*f);return mix(hash(i%m+o),hash((i+1)%m+o),k)-.5}   // m: period, so that the ends meet
    for(let i=0;i<n;i++){const u=i/n;px[i]=clamp(.5+noise(u*13,13,0)*.42+noise(u*74,74,99)*.36+noise(u*290,290,500)*.5)*255}
    const t=keep(new DataTexture(px,n,1,RedFormat));t.wrapS=RepeatWrapping;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.uCut.value=t}
  const disc=new CircleGeometry(wide,160);disc.rotateX(-Math.PI/2);const lacquer=material(DISC_V,DISC_F,{},{depthWrite:false,defines:{}});put(disc,lacquer,0)

  // ---- notes ----
  const m4=new Matrix4()
  const instanced=(geo,mat,items,order)=>{keep(geo);const m=new InstancedMesh(geo,mat,items.length),a=new Float32Array(items.length*4)
    items.forEach((o,i)=>{m.setMatrixAt(i,frame(o.s,o.d,.02,m4));a.set([o.n.at,o.n.end,o.n.voice,o.head],i*4)});geo.setAttribute('aNote',new InstancedBufferAttribute(a,4));m.frustumCulled=false;m.renderOrder=order;scene.add(m);made.push(m)}
  if(both.length)instanced(new PlaneGeometry(2,2),material(DOT_V,DOT_F,{},{...ADD,blendDst:OneMinusSrcAlphaFactor}),both.map(n=>({n,s:n.s,d:n.d,head:1})),3)
  if(both.length)instanced(new PlaneGeometry(2,2),material(GLOW_V,GLOW_F,{},{...ADD,depthTest:false}),both.map(n=>({n,s:n.s,d:n.d,head:1})),5)

  if(second.length){const pos=[],band=[],v=new Vector3()
    for(const [x,y] of sung){const s0=(x-1.3)*speed,s1=(y+1.1)*speed,k=Math.ceil((s1-s0)/1.2),fade=s=>smooth(s0,s0+4,s)*(1-smooth(s1-4,s1,s))
      for(let i=0;i<k;i++)for(const [a,e] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]]){const s=mix(s0,s1,(i+a)/k);pos.push(...place(s,BAND+e*2.6,.008,v).toArray());band.push(s,e*2.6,fade(s))}}
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('aBand',new Float32BufferAttribute(band,3));put(g,material(STAFF_V,STAFF_F,{},{...ADD,side:DoubleSide}),1)}

  // ---- sections: strength of each cue, the choruses and the lines between ----
  const strong=c=>c.power!=null?clamp(c.power/Math.max(1,...cues.map(x=>x.power||0))):c.kind==='finale'?1:c.kind==='step'?clamp((c.step||1)/3):.45
  const chorus=[];cues.forEach((c,i)=>{const end=cues[i+1]?.time??duration;if(c.name==='Refrain'||(!c.name&&c.kind==='finale')){const l=chorus.at(-1);if(l&&c.time-l[1]<.1)l[1]=end;else chorus.push([c.time,end])}})
  chorus.splice(8);chorus.forEach((c,i)=>{c[2]=chorus.length===1?.9:mix(.65,1,i/(chorus.length-1));U.uHot.value[i].set(c[0]*speed-.8,c[1]*speed-.8,c[2])})   // each one stronger than the last
  const heat=t=>{let k=0;for(const [x,y,h] of chorus)k=Math.max(k,h*smooth(x-.6,x+.5,t)*(1-smooth(y-.2,y+1.6,t)));return k}
  {const pos=[],at=[],v=new Vector3();cues.forEach((c,i)=>{if(!i||c.time<.5||c.time>duration-1)return;const s=c.time*speed-.85,two=c.head||!c.name?1:0
      for(const b of there(pans,c.time+.05)>.9&&sung.some(([x,y])=>c.time>x-.3&&c.time<y+.3)?[0,BAND]:[0])for(const [a,e] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){pos.push(...place(s+a*.6,b+e*2,.012,v).toArray());at.push(a*.6,c.time,two)}})
    if(pos.length){const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('aCut',new Float32BufferAttribute(at,3));put(g,material(CUT_V,CUT_F,{},{...ADD,side:DoubleSide,depthTest:false}),1)}}
  {const pos=[],vel=[],born=[],corner=[],idx=[],v=new Vector3(),few=both.length>300?.4:1
    both.forEach((n,j)=>{const hot=heat(n.at+.1),count=Math.round((2+10*hot)*(n.voice?.6:1)*few*(.6+.8*chance(j*5.1)));place(n.s,n.d,.05,v)
      for(let i=0;i<count;i++){const q=j*31.7+i*2.3,a=chance(q)*TAU,h=(1.2+4*chance(q+1))*(1+.5*hot),k=pos.length/3,life=.35+.7*chance(q+3)
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(v.x,v.y,v.z);vel.push(Math.cos(a)*h,(2+5*chance(q+2))*(1+.4*hot),Math.sin(a)*h);born.push(n.at,n.voice,life);corner.push(x,y)}idx.push(k,k+1,k+2,k,k+2,k+3)}})
    if(pos.length){const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('aVel',new Float32BufferAttribute(vel,3));g.setAttribute('aBorn',new Float32BufferAttribute(born,3));g.setAttribute('aCorner',new Float32BufferAttribute(corner,2));g.setIndex(idx);put(g,material(SPARK_V,SPARK_F,{},ADD),6)}}
  put(new PlaneGeometry(2,2),material(MARK_V,GRAIN_F,{},{...ADD,blendDst:OneMinusSrcAlphaFactor,depthTest:false}),6.5)   // below the lights themselves, they stay clean
  const burn={value:0},white={value:0},veils=[...[0,1,2].map(()=>put(new PlaneGeometry(2,2),material(MARK_V,BURN_F,{uK:burn},{...ADD,blendSrc:DstColorFactor,depthTest:false}),20)),put(new PlaneGeometry(2,2),material(MARK_V,WHITE_F,{uK:white},{...ADD,depthTest:false}),21)]

  const rests=[];{let e=0;for(const n of [...both,{at:duration+9,end:duration+9}]){if(n.at-e>3.2)rests.push([e,Math.min(n.at,duration+9)]);e=Math.max(e,n.end)}}
  // in a rest of the whole band the light touches the staff on every second beat, seeded and low
  const touches=[],pulse=data.pulse?.beat>0?data.pulse:{from:0,beat};for(const [x,y] of rests)if(y<=duration&&y-x>4){const w=pulse.beat*2*Math.max(1,Math.round(.55/pulse.beat))
    let k=Math.ceil((x+1.2-pulse.from)/w),last=0;for(let t;(t=pulse.from+k*w)<y-1.5;k++){let d;do{d=Math.floor(Math.abs(Math.sin(k*12.9898+4.1)*43758.5453)%1*7-3)/2+(last>.9?-1:last<-.9?1:0)}while(d===last&&(d+=.5)&&0);last=d;touches.push({at:t,end:t,s:t*speed,d,voice:0,soft:1})}}
  // ---- flight of a light: on the note exactly at its start, a leap in between, in long rests it rides in the groove ----
  const flight=(list,tall,base)=>(t,out)=>{
    let lo=0,hi=list.length;while(lo<hi){const m=lo+hi>>1;list[m].at<=t?lo=m+1:hi=m}
    const a=list[lo-1],b=list[lo],y0=.1;let d=base,y=y0
    if(a&&!b){const u=t-a.at;d=mix(a.d,base,smooth(.4,2.4,u));y+=Math.max(0,Math.sin(clamp(u/.7)*Math.PI))*1.2*tall}
    else if(b){const stop=a?a.at:Math.min(0,b.at-2),span=b.at-stop,jump=Math.min(span,1.25),u=(t-(b.at-jump))/jump,from=a?a.d:base
      if(u<0){const k=t-stop;d=mix(from,base,smooth(.4,2.2,Math.min(k,2.2))*smooth(0,1.5,b.at-jump-t+(span>4?1.5:0))*(span>4?1:0));y+=a?Math.sin(clamp(k/.55)*Math.PI)*1.1*tall*Math.min(1,(span-jump)/.55):0}
      else{const start=span>4?base:from;d=mix(start,b.d,mix(u,smooth(0,1,u),.35));y+=4*u*(1-u)*(span>jump+.05?smooth(-.1,.45,u):1)*(b.soft?.35:1)*tall*clamp(1.5+jump*6+Math.abs(b.d-start)*.18,1.8,7.4)*(.84+.36*chance(b.at*3.1));d+=(chance(b.at*7.7)-.5)*3.2*u*(1-u)*Math.min(1,jump)}}  // the longer, the higher
    out.s=t*speed;out.d=d;out.y=y;return out}
  const fly=flight([...lead,...touches].sort((a,b)=>a.at-b.at),second.length?.86:1,0),fly2=flight(second,.7,BAND)
  const SOFT={...ADD,side:DoubleSide,blendEquation:MaxEquation}   // the brighter one wins: no knots where a trail folds or crosses itself
  const trails=[]   // only the part that can be seen is drawn
  const trail=(list,fly,tone,wide)=>{
    const rate=both.length>500?40:60,first=list===lead?0:Math.max(0,(list[0]?.at??0)-1.2),last=list===lead?duration:Math.min(duration,(list.at(-1)?.at??0)+.8),n=Math.ceil((last-first)*rate),pts=[],o={}
    // the times of the landings are sampled exactly, so that the bounce keeps its sharp foot
    const foot=new Set();let times=[];for(let i=0;i<=n;i++)times.push(first+i/rate);for(const m of list===lead?[...lead,...touches]:list){times.push(m.at-.0005,m.at+.0005);foot.add(m.at+.0005)}
    // the top of a quick leap is a narrow bend and needs more points
    list.forEach((m,i)=>{const h=Math.min(1.25,m.at-(list[i-1]?.at??m.at-2))/2;for(let k=-6;k<=6;k++)times.push(m.at-h+k*Math.max(.002,h*h*.12))});times.sort((a,b)=>a-b);times=times.filter((t,i)=>!i||foot.has(t)||t-times[i-1]>.001)
    const quiet=list===lead?()=>false:t=>!list.some(m=>t>m.at-1.25&&t<m.end+.9)
    for(const t of times){fly(t,o);pts.push(place(o.s,o.d,o.y,new Vector3()))}
    const upTo=[],idx=[],pos=[],to=[],at=[],corner=[];pts.forEach((p,i)=>{const o=pts[i-1]
      if(i&&!foot.has(times[i])&&!quiet(times[i])){const k=pos.length/3;for(const c of [-1,1])for(const e of [-1,1]){pos.push(o.x,o.y,o.z);to.push(p.x,p.y,p.z);at.push(times[i-1],times[i]);corner.push(c,e)}
        idx.push(k,k+2,k+1,k+1,k+2,k+3)}upTo.push(idx.length)})
    const count=t=>{let lo=0,hi=times.length;while(lo<hi){const m=lo+hi>>1;times[m]<=t?lo=m+1:hi=m}return upTo[Math.min(lo+1,times.length-1)]}   // indices up to t and a little more
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('aTo',new Float32BufferAttribute(to,3));g.setAttribute('aCorner',new Float32BufferAttribute(corner,2));g.setAttribute('aAt',new Float32BufferAttribute(at,2));g.setIndex(idx)
    const own=(m,k)=>({uHead:list===lead?U.uLight:U.uSecond,uTone:{value:tone},uMirror:{value:m},uDim:{value:k},uWide:{value:wide}})
    const g2=keep(new BufferGeometry());g2.attributes=g.attributes;g2.setIndex(g.index)   // the mirror image shares the buffers, but not the range
    trails.push(t=>{const e=count(t),b=count(t-1.4);g.setDrawRange(0,e);g2.setDrawRange(b,e-b)})
    put(g2,material(TRAIL_V,TRAIL_F,own(-1,.22),{...SOFT,depthTest:false}),1);put(g,material(TRAIL_V,TRAIL_F,own(1,1),SOFT),6)}
  trail(lead,fly,LEAD,1);if(second.length)trail(second,fly2,SECOND,.75)
  const orb=(at,tone,size)=>{const g=new PlaneGeometry(2,2),mirror={value:new Vector3()},k={value:1},dim={value:1}
    put(g,material(ORB_V,ORB_F,{uAt:mirror,uTone:{value:tone},uSize:{value:size},uK:dim},{...ADD,depthTest:false}),1)
    const m=put(g,material(ORB_V,ORB_F,{uAt:at,uTone:{value:tone},uSize:{value:size},uK:k},{...ADD,depthTest:false}),7);return {mirror:mirror.value,k,dim,m}}
  const orb1=orb(U.uLight,LEAD,2.1),orb2=second.length?orb(U.uSecond,SECOND,1.6):null

  // ---- print: small name, label in the middle ----
  const canvas2d=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
  const texture=c=>{const t=keep(new CanvasTexture(c));t.anisotropy=4;return t}
  const spaced=(g,text,x,y,gap)=>{for(const ch of text){g.fillText(ch,x,y);x+=g.measureText(ch).width+gap}return x}
  const [mc,mg]=canvas2d(256,32);mg.font="500 20px Familjen, 'Helvetica Neue', Arial, sans-serif";mg.fillStyle='#cdbfb2';mg.textBaseline='middle';const mw=spaced(mg,'Summphonie',2,17,3)
  const mark={value:.5};{const geo=new PlaneGeometry(2*256/W,2*32/H);geo.translate((256-mw)/W,-.75,0);put(geo,material(MARK_V,PRINT_F,{uMap:{value:texture(mc)},uK:mark,uPaper:{value:0}},{transparent:true,depthWrite:false,depthTest:false}),9)}
  {const [c,g]=canvas2d(512,512);g.fillStyle='#4a120d';g.fillRect(0,0,512,512)
    g.strokeStyle='rgba(255,196,140,.5)';g.lineWidth=1.6;for(const r of [240,234]){g.beginPath();g.arc(256,256,r,0,TAU);g.stroke()}
    g.fillStyle='#f0c79c';g.textAlign='center';g.textBaseline='middle';g.font="600 46px Familjen, 'Helvetica Neue', Arial, sans-serif";g.fillText('Summphonie',256,150)
    g.lineWidth=2;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(166,366+i*9);g.lineTo(346,366+i*9);g.stroke()}
    g.fillStyle='#000';g.beginPath();g.arc(256,256,15,0,TAU);g.fill()
    const r=clamp(radius(total)-PITCH/2-2,5,9),geo=new CircleGeometry(r,72);geo.rotateX(-Math.PI/2);geo.rotateY(angle(total)+Math.PI/2);geo.translate(0,.01,0)
    put(geo,material(PRINT_V,PRINT_F,{uMap:{value:texture(c)},uK:{value:1.15},uPaper:{value:1}}),1)}

  // ---- camera: smooth shots per section, high in long rests, the whole record at the end ----
  const shots=(cues.length?cues:[{time:0}]).map((c,i)=>{const p=strong(c),swing=[0,1,-1,.5][i%4];return {time:c.time||0,p,far:mix(25,28,p),tilt:mix(.74,.60,p)+swing*.03,yaw:mix(.46,.60,p)+swing*.06}})
  const lastAt=both.at(-1)?.at??0,out0=clamp(Math.max(Math.min(lastAt+.35,duration-3),duration-6),0,duration),out1=mix(out0,duration,.58)
  const shot=(t,key)=>{let v=shots[0][key];for(let i=1;i<shots.length;i++)v=mix(v,shots[i][key],smooth(shots[i].time-2.6,shots[i].time+1.6,t));return v}
  const eye=new Vector3(),aim=new Vector3(),er=new Vector3(),et=new Vector3(),o={},o2={},goal=new Vector3(),top=new Vector3()
  const hits=[...both,...touches].sort((a,b)=>a.at-b.at)

  const wander=(t,f,p)=>Math.sin(t*f+p)*.6+Math.sin(t*f*1.73+p*2.1)*.4   // slow and never quite the same
  function paint(t,level=0){
    t=clamp(t,0,duration);const s=t*speed,a=angle(s),r=radius(s),power=shot(t,'p'),all=smooth(out0,out1,t),dive=clamp((t-out1)/Math.max(.1,duration-out1)),hot=heat(t)*(1-all),free=1-all
    er.set(Math.cos(a),0,-Math.sin(a));et.set(-Math.sin(a),0,-Math.cos(a))
    let rest=0;for(const [x,y] of rests)if(y<duration)rest=Math.max(rest,smooth(x,x+3.6,t)*(1-smooth(y-3.4,y+.1,t)))
    const open=1-smooth(0,4.5,t)
    const duo=there(pans,t),solo=there(holds,t),up=duo*mix(1,.5,solo)   // up: how far the look goes to the second staff
    let D=shot(t,'far')+open*4+rest*11+duo*solo*7+2.4*wander(t,.16,2.6)-hot*2,el=shot(t,'tilt')+open*.16+rest*.10+(.07*wander(t,.19,1.3)+.004*wander(t,2.3,5))*free,yaw=mix(shot(t,'yaw')-rest*.2,.36,duo*.8)+(.13*wander(t,.23,.4)+.006*wander(t,1.9,2))*free
    place(s+2.4+.7*wander(t,.29,4)*free-duo*solo+up*(BAND-2)*Math.tan(yaw)*mix(-.1,.62,solo),1.2-rest*2+up*(BAND-2)-up*(1-solo)*4-sink*(1-up*.4),0,aim)
    const D2=edge*4.4,el2=1.3;D=Math.exp(mix(mix(Math.log(D),Math.log(D2),all),Math.log(4),dive**2.4));el=mix(el,mix(el2,1.5,dive),all);yaw=yaw*(1-smooth(0,.9,all))+1.5*dive*dive   // out, then down into the middle
    goal.set(0,0,0);aim.lerp(goal,smooth(.25,1,all))
    const c=Math.cos(el)*D;eye.copy(aim).addScaledVector(er,c*Math.cos(yaw)).addScaledVector(et,-c*Math.sin(yaw));eye.y+=Math.sin(el)*D
    camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);camera.rotateZ(.045*wander(t,.21,3)*free);camera.updateMatrixWorld()
    U.uFlare.value=t>out0+.15?mix(-1,duration+2,clamp((t-out0-.15)/(out1-out0))):-9   // all notes light up once more, from the first to the last
    const b=smooth(.2,.99,dive);burn.value=b;white.value=b**3*1.05;for(const v of veils)v.visible=b>0
    // lamps of the room, they do not turn with the record
    U.uLamp.value.copy(er).multiplyScalar(-r-60).addScaledVector(et,75);U.uLamp.value.y=62
    U.uLamp2.value.copy(er).multiplyScalar(-40).addScaledVector(et,-120);U.uLamp2.value.y=50
    fly(t,o);place(o.s,o.d,o.y,U.uLight.value);const loud=clamp(level*2.4)
    for(const f of trails)f(t)
    U.uT.value=t;U.uNow.value=s;U.uAll.value=all;U.uEdge.value=mix(wide,edge,smooth(0,.6,all));U.uPower.value=power*(.8+.5*loud)
    const flicker=(t,p)=>1+.13*Math.sin(t*11.3+p)*Math.sin(t*4.7+p*2)+.09*Math.sin(t*27.1+p)*Math.sin(t*6.1+1)
    U.uGlow.value=(.52+.42*power+.35*loud+.35*hot)*flicker(t,0)*(1-all*.4)*mix(1,.4,duo*(1-solo))/(1+o.y*.04)
    const air=y=>.42+.5*smooth(.5,1.8,y);orb1.k.value=air(o.y)*flicker(t,0)*(1+.1*hot)*mix(1,.5,duo*(1-solo));orb1.mirror.copy(U.uLight.value);orb1.mirror.y*=-1;orb1.dim.value=.3/(1+o.y*.35)
    if(orb2){fly2(t,o2);let k=0;for(const n of second)k=Math.max(k,smooth(n.at-1.1,n.at-.35,t)*(1-smooth(n.end+.1,n.end+.9,t)))
      place(o2.s,o2.d,o2.y,U.uSecond.value);orb2.k.value=k*air(o2.y)*.8*flicker(t,2);U.uGlow2.value=k*.9*flicker(t,2);orb2.mirror.copy(U.uSecond.value);orb2.mirror.y*=-1;orb2.dim.value=k*.25/(1+o2.y*.35);orb2.m.visible=k>.001}
    let i=0;for(let j=hits.length-1;j>=0&&i<3;j--){const n=hits[j],age=t-n.at;if(age>=0&&age<2){U.uHit.value[i++].set(n.s,n.d,age,(n.voice?-.8:n.soft?.6:1)*(.7+.5*power))}}
    for(;i<3;i++)U.uHit.value[i].set(-99,0,9,0)
    mark.value=.5*smooth(.5,2,t)*(1-all)
    renderer.render(scene,camera)}
  paint.info=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
  paint.screen=(t,v=0)=>{paint(t);top.copy(v?U.uSecond.value:U.uLight.value).project(camera);return [(top.x+1)/2,(1-top.y)/2]} // where the light is in the picture, for tests
  paint.eye=t=>{paint(t);return [...camera.position.toArray(),...camera.quaternion.toArray()]}   // for tests
  paint.dispose=()=>{for(const x of made)x.dispose?.();renderer.dispose();renderer.forceContextLoss?.()}
  // A weak phone would drop frames: measure once, then one lamp less and a smaller picture.
  const gl=renderer.getContext(),px=new Uint8Array(4),clock=t=>{const a=performance.now();paint(t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-a}
  clock(0);clock(duration*.5);const ms=[.3,.5,.7].map(k=>clock(duration*k)).sort((a,b)=>a-b)[1];paint.ms=ms
  if(ms>24&&!data.fine){lacquer.defines.LOW=1;lacquer.needsUpdate=true;renderer.setSize(540,960,false);U.uView.value.set(540,960)}
  return paint}
