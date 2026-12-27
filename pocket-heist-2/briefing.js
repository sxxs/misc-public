import texts from './briefings.js'
import {missions,isGuard} from './engine.js'
import {speak,hush,fetchVoice,voiceLevel} from './audio.js'
import {read,store} from './share.js'

// Vera explains the mission while the camera looks at what she talks about.
export class Briefing{
  constructor(level,view){
    this.level=level;this.view=view
    const k=missions.indexOf(level),key=k<0?'x':String(k),set=texts.filter(b=>b.id[0]===key)
    const turn=read('vera'+key,0)%set.length
    store('vera'+key,turn+1)
    this.set=set[turn]
    this.t=-.55;this.line=-1
    fetchVoice(set[turn].id)
    fetchVoice(set[(turn+1)%set.length].id) // the next one is there before it is needed
  }
  spot(see){
    const all=this.level.rows.flatMap((row,y)=>[...row].map((t,x)=>({x,y,t})))
    const hits=all.filter(p=>see[0]==='W'?isGuard(p.t):p.t===see[0])
    return hits[see[1]??Math.floor(hits.length/2)]||all.find(p=>p.t==='S')
  }
  step(dt){
    this.t+=dt
    const {lines,time,id}=this.set
    if(!this.spoken&&this.t>=0){
      // On a slow line the subtitles go ahead and the voice joins at the next chance.
      if(speak(id,this.t))this.spoken=true
      else if(this.t>1.2)this.spoken=true
    }
    let n=-1
    lines.forEach((l,i)=>{if(this.t>=l.at-.1)n=i})
    if(n!==this.line&&n>=0){this.line=n;this.view.look(this.spot(lines[n].see),this.view.natural*(n?1.12:.95))}
    return this.t>=time+.25
  }
  get text(){return this.set.lines[this.line]?.text||''}
  stop(){hush()}
}
// Her picture: a loop of head movements (art/vera.webp, werkzeug/vera.py) seen through a
// camera that has been hanging in some control room for decades, over a bad connection.
const strip=new Image()
strip.src='art/vera.webp'
// Middle of the optic, first and last light of the slot, for each frame, 0 to 1.
const PLACES=[[.44,.447,.4,.651,.563,.658],[.471,.446,.417,.65,.581,.655],[.494,.441,.431,.648,.594,.651],[.505,.436,.438,.645,.6,.648],[.505,.43,.438,.642,.601,.645],[.501,.425,.436,.64,.6,.643],[.498,.424,.435,.64,.6,.643],[.499,.425,.438,.643,.602,.644],[.502,.429,.442,.647,.606,.646],[.501,.435,.443,.651,.606,.648],[.49,.441,.437,.655,.601,.651],[.467,.446,.424,.656,.588,.653],[.436,.448,.407,.655,.57,.654],[.406,.447,.391,.652,.551,.653],[.385,.443,.38,.648,.536,.65],[.376,.438,.374,.644,.528,.646],[.377,.432,.373,.641,.527,.643],[.381,.427,.373,.639,.529,.642],[.384,.425,.373,.639,.529,.642],[.383,.426,.371,.64,.526,.644],[.38,.429,.368,.642,.522,.648],[.381,.434,.367,.644,.521,.653],[.39,.44,.372,.647,.529,.656],[.41,.444,.384,.65,.544,.658]]
const W=176,H=132,feed=document.createElement('canvas'),x=feed.getContext('2d',{willReadFrequently:true})
feed.width=W;feed.height=H
let shown=-1
export function face(canvas,t,line){
  const beat=Math.floor(t*13) // the camera manages thirteen pictures a second
  if(beat===shown||!strip.naturalWidth)return
  shown=beat
  const v=voiceLevel(),n=PLACES.length,i=Math.floor(t*2.7)%n,S=strip.naturalHeight,P=PLACES[i]
  // The strip is square, the picture is not: its upper three quarters.
  const top=.06,px=a=>a*W,py=b=>(b-top)*W
  x.globalCompositeOperation='source-over';x.globalAlpha=1
  x.drawImage(strip,i*S,top*S,S,S*H/W,0,0,W,H)
  x.globalCompositeOperation='lighter'
  const light=(a,b,r,k)=>{
    const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba(255,190,90,'+k+')');g.addColorStop(1,'rgba(255,110,20,0)')
    x.fillStyle=g;x.fillRect(a-r,b-r,2*r,2*r)
  }
  light(px(P[0]),py(P[1]),12+20*v,.08+.42*v)
  for(let k=0;k<11;k++){ // the slot shows what she says
    const u=k/10,a=px(P[2]+(P[4]-P[2])*u),b=py(P[3]+(P[5]-P[3])*u),l=v*(1-Math.abs(u-.5)*1.3)*(.55+.45*Math.sin(beat*2.3+k*1.9))
    x.fillStyle='rgba(255,140,40,'+Math.min(1,.15+l*1.5)+')';x.fillRect(a-1,b-1.5-l*7,2,3+l*14)
  }
  const image=x.getImageData(0,0,W,H),src=image.data,out=x.createImageData(W,H),d=out.data
  const noise=n=>{const a=Math.sin(n*127.1+beat*311.7)*43758.55;return a-Math.floor(a)}
  // The picture breaks up when she begins, and now and then for a moment.
  const since=t-change.t
  if(line!==change.line){change.line=line;change.t=t}
  const bad=Math.max(since<.28?.9:0,noise(Math.floor(beat/3)%50)>.95?.55:0,.08),roll=(t*31)%(H+50)-25,jump=bad>.5?Math.floor((noise(3)-.5)*14):0
  let seed=beat*7919+1|0
  for(let b=0;b<H;b++){
    const band=Math.floor(b/7),tear=noise(band+9)<bad*.42?Math.round((noise(band+70)-.5)*34*bad):Math.round(Math.sin(b*.11+t*3)*.6)
    const lost=noise(band+200)<bad*.16,scan=b%2?.8:1.06,hum=1-.24*Math.exp(-(((b-roll)/13)**2))
    for(let a=0;a<W;a++){
      const from=(Math.min(H-1,Math.max(0,b+jump))*W+Math.min(W-1,Math.max(0,a+tear)))*4,red=(Math.min(H-1,Math.max(0,b+jump))*W+Math.min(W-1,Math.max(0,a+tear+1)))*4
      seed=Math.imul(seed,1664525)+1013904223|0
      const grain=((seed>>>16&255)/255-.5)*(lost?210:46+60*bad),r=src[red],g=src[from+1],l=src[from+2],grey=.12*r+.5*g+.38*l
      const e=(a/W-.5)**2*1.5+(b/H-.5)**2*1.7,k=scan*hum*(1.12-e*1.35),warm=Math.max(0,r-l),o=(b*W+a)*4,y=(lost?34:(grey-26)*1.55+20)+grain
      d[o]=(y*.74+warm*1.25)*k;d[o+1]=(y+warm*.5)*k;d[o+2]=(y*.97+warm*.04)*k;d[o+3]=255
    }
  }
  x.putImageData(out,0,0)
  x.globalCompositeOperation='source-over';x.font='8px Mono, monospace';x.fillStyle='rgba(205,240,232,.75)'
  x.fillText('VERA  K-07',7,13)
  const s=Math.floor(t);x.fillText(String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+':'+String(beat%13*7).padStart(2,'0'),7,H-7)
  for(let k=0;k<5;k++){x.globalAlpha=k<(bad>.5?1:3+(noise(1)>.7))?.8:.22;x.fillRect(W-25+k*4,12-k*1.6-1,2.4,k*1.6+2)}
  x.globalAlpha=1
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=true;c.drawImage(feed,0,0,canvas.width,canvas.height)
}
const change={line:-2,t:-9}
