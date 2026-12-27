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
    const hits=all.filter(p=>see==='W'?isGuard(p.t):p.t===see)
    return hits[Math.floor(hits.length/2)]||all.find(p=>p.t==='S')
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
// Her face: a dark visor, two eyes that blink and narrow while she speaks.
export function face(canvas,t,line){
  const s=canvas.width,x=canvas.getContext('2d'),v=voiceLevel()
  x.setTransform(s/120,0,0,s/120,0,0);x.clearRect(0,0,120,120)
  const oval=(a,b,w,h,fill)=>{x.beginPath();x.ellipse(a,b,w,h,0,0,7);x.fillStyle=fill;x.fill()}
  const sway=Math.sin(t*1.1)*2,tilt=Math.sin(t*.7+line)*.07
  // A ring of light that follows the voice.
  x.lineWidth=2
  for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2,l=2+v*13*Math.abs(Math.sin(i*2.4+t*9)*Math.sin(i*.9-t*5))
    x.strokeStyle='rgba(98,224,245,'+(.28+.6*v)+')'
    x.beginPath();x.moveTo(60+Math.cos(a)*47,60+Math.sin(a)*47);x.lineTo(60+Math.cos(a)*(47+l),60+Math.sin(a)*(47+l));x.stroke()
  }
  x.save();x.translate(60,60+sway);x.rotate(tilt)
  let g=x.createRadialGradient(-12,-20,4,0,0,44);g.addColorStop(0,'#f4fbfb');g.addColorStop(.7,'#b9cbce');g.addColorStop(1,'#5f7a82')
  oval(0,0,39,35,g)
  g=x.createLinearGradient(0,-22,0,24);g.addColorStop(0,'#16252c');g.addColorStop(1,'#04090c')
  oval(0,3,32,24,g)
  oval(-9,-11,15,4,'#ffffff18')
  x.beginPath();x.ellipse(0,3,32,24,0,0,7);x.clip()
  const blink=t%3.7<.13||t%8.1<.1,h=blink?1:8.5-v*2.4,look=Math.sin(t*.43+line*2)*3
  for(const e of [-1,1]){
    x.save();x.translate(e*12+look,3);x.rotate(e*-.09)
    const f=x.createRadialGradient(0,0,0,0,0,17);f.addColorStop(0,'#62e8ffcc');f.addColorStop(1,'#62e8ff00')
    x.fillStyle=f;x.fillRect(-17,-17,34,34)
    oval(0,0,6.6,h,'#bff8ff')
    // The lower lid rises when she is amused.
    oval(0,h*1.75+3.5-v*3,10,h,'#0a161d')
    x.restore()
  }
  x.restore()
  x.fillStyle='rgba(120,230,250,.05)'
  for(let i=(t*22)%4;i<120;i+=4)x.fillRect(0,i,120,1.4)
}
