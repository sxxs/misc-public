import texts from './briefings.js'
import {number,harder,isGuard} from './engine.js'
import zugabe from './zugabe.js'
import {speak,hush,fetchVoice,voiceLevel} from './audio.js'
import {read,store} from './share.js'
import {piece,note} from './telefon.js'
import {wish} from './laden.js'

// Vera explains the mission while the camera looks at what she talks about.
export const briefingText=id=>texts.find(b=>b.id===id).lines.map(l=>l.text).join(' ')
// A harder version with a map of its own has its own words for some things: hp6a for p6a, hs7 for s7.
export const fitting=(id,level)=>harder[number(level)]===level&&texts.some(b=>b.id==='h'+id)?'h'+id:id
const versions=level=>{const k=number(level),z=zugabe.findIndex(m=>m.level===level),key=z>=0?'z'+z:k<0?'x':String(k);return {key,set:texts.filter(b=>z>=0?b.id===key:harder[k]===level?b.id==='h'+k:b.id.slice(0,-1)===key)}}
export const upcoming=level=>{const {key,set}=versions(level);return set[read('funk'+key,0)%set.length]?.id} // what she will tell next, to have it there in time
export class Briefing{
  // one: only this piece instead of a briefing, for example r1. guard: index of the guard on the telephone (z).
  // again: the version that is to be heard once more.
  constructor(level,view,one,guard,again){
    this.level=level;this.view=view;this.guard=guard;this.heard=new Set()
    if(one){this.set=texts.find(b=>b.id===one);this.t=-.55;this.line=-1;fetchVoice(one,0);return}
    const {key,set}=versions(level)
    const asked=set.findIndex(b=>location.search.includes('vera='+b.id)) // ?vera=1b shows one of them
    const same=set.findIndex(b=>b.id===again),turn=same>=0?same:asked<0?read('funk'+key,0)%set.length:asked
    if(same<0&&asked<0)store('funk'+key,turn+1)
    this.set=set[turn]
    this.t=-.55;this.line=-1
    view.script=this.set.lines.some(l=>this.pane(l.see))
    fetchVoice(set[turn].id,0)
    fetchVoice(set[(turn+1)%set.length].id,6) // the next one is there before it is needed
    prepareVera(0);prepareVera(5,1)
  }
  pane(see){const s=this.view.props.shop;return !!s&&Number.isInteger(see[0])&&Math.hypot(see[0]-s[0],see[1]-s[1])<1.6}
  spot(see){
    const all=this.level.rows.flatMap((row,y)=>[...row].map((t,x)=>({x,y,t})))
    if(Number.isInteger(see[0]))return {x:see[0],y:see[1]} // a field where no tile stands for it: the pane, the blankets
    if(see==='z')return all.filter(p=>isGuard(p.t))[this.guard]||all.find(p=>p.t==='S')
    const hits=all.filter(p=>see[0]==='W'?isGuard(p.t):see[0]==='Q'&&all.some(p=>p.t==='W')?p.t==='W':see==='R'?this.level.backs?.some(b=>b[0]===p.x&&b[1]===p.y):p.t===see[0])
    return hits[see[1]??Math.floor(hits.length/2)]||this.call&&this.place||all.find(p=>p.t==='S')
  }
  // The long explanation is a telephone menu: useful things first, then the very beginning of everything.
  // It never ends by itself, whoever has heard enough hangs up.
  dial(key){
    const first=!this.call
    this.call=true;this.asked=false
    if(!first&&key!=='#')note('t0') // whoever presses a key has understood the list
    if(this.polls){note('t6d');return this.say('t6u')} // every answer is the right one
    this.say(piece(key==='#'&&first?'k':key,this.level))
  }
  get polls(){return this.set.id==='t6d'&&this.line>0} // she has asked and waits for any key
  say(id){
    hush()
    this.set=texts.find(b=>b.id===id);this.t=-.35;this.line=-1;this.spoken=false
    fetchVoice(id,0)
    for(const next of ['t1',piece('0',this.level),...id==='t6d'?['t6u']:[],'t1w','t2','t2z','t3','t3g','t4','t4k','t5','t5r','t6','t7','t8','t9'])fetchVoice(next,5)
  }
  step(dt){
    this.t+=dt
    const {lines,time,id}=this.set
    if(!this.spoken&&this.t>=0){
      // On a slow line the subtitles go ahead and the voice joins at the next chance: at once at the beginning, later with a new sentence.
      if((this.t<(this.call?2.5:1.2)||this.fresh)&&speak(id,this.t))this.spoken=true
      this.fresh=false
    }
    let n=-1
    lines.forEach((l,i)=>{if(this.t>=l.at-.1)n=i})
    if(n!==this.line&&n>=0){
      // Heard: a topic once its useful part is over, a talk when it comes to its last line.
      if(this.call&&id!=='t6d'&&n>=(/^t[1-5]/.test(id)?1:lines.length-1))note(id)
      this.line=n;this.fresh=this.t>1;this.place=this.view.shown(this.spot(lines[n].see))
      if(this.pane(lines[n].see))this.view.shop={s:.1,wait:0} // what happens behind the pane begins when she talks about it
    }
    if(n>=0&&this.t>lines[n].at+.7*((lines[n+1]?.at??time)-lines[n].at))this.heard.add(n)
    // The camera goes close to what she talks about and keeps creeping nearer.
    if(n>=0)this.view.look(this.place,this.view.natural*(1.62+.05*Math.min(5,this.t-lines[n].at)))
    if(!this.call)return !this.offer&&this.t>=time+.25 // a question waits for its answer
    const keys=/^t0/.test(id)||id==='t6d' // she waits for a key
    if(id==='t6f')return false // this once she stays on the line and says nothing more
    if(/t[0-69]|c3/.test(id)&&this.t>time+(keys?9:.6))this.say(keys&&!this.asked?(this.asked=true,'t8'):'t7')
    else if(id==='t7'&&this.t>time+13&&!this.asked){this.asked=true;this.say('t8')}
    return false
  }
  next(){ // a tap on the picture: on to her next sentence. False: that was the last one
    const l=this.set.lines[this.line+1]
    if(!l)return false
    hush();this.t=Math.max(0,l.at-.05);this.spoken=false
    return true
  }
  get missed(){return (this.set.gist||[]).filter(i=>!this.heard.has(i))} // what one has to know and has not heard
  get mood(){return this.set.mood||''}
  get now(){ // what happens in her picture, for how long already and for how long still
    const {lines,time}=this.set,l=lines[this.line]
    return {line:this.line,mood:this.mood,awake:number(this.level)>14,act:this.t<time?l?.do||'':'',mute:l?.text[0]==='*',since:l?this.t-l.at:0,left:(lines[this.line+1]?.at??time)-this.t}
  }
  get nodding(){const l=this.set.lines.find(l=>l.nods);return l?this.t-l.at-l.nods:0} // seconds since the guard on the telephone began to fall asleep
  get text(){return this.set.lines[this.line]?.text||''}
  stop(){hush();this.view.script=false}
}
// Her picture: head movements (art/vera.webp, the moods in art/vera2.webp, werkzeug/vera.py) seen through a
// camera that has been hanging in some control room for decades, over a bad connection.
const strips=[]
// Her face comes before she is needed, the moods when nothing else is on its way. Without it her window shows a bad reception.
export function prepareVera(rank=1,z=0){
  if(strips[z])return
  const img=strips[z]=new Image()
  wish('vera'+z,rank,()=>{img.src=z?'art/vera2.webp':'art/vera.webp';return img.decode()}).catch(()=>{strips[z]=null})
}
// Middle of the optic, first and last light of the slot, for each frame of both, 0 to 1.
const PLACES=[[[.44,.447,.4,.651,.563,.658],[.471,.446,.417,.65,.581,.655],[.494,.441,.431,.648,.594,.651],[.505,.436,.438,.645,.6,.648],[.505,.43,.438,.642,.601,.645],[.501,.425,.436,.64,.6,.643],[.498,.424,.435,.64,.6,.643],[.499,.425,.438,.643,.602,.644],[.502,.429,.442,.647,.606,.646],[.501,.435,.443,.651,.606,.648],[.49,.441,.437,.655,.601,.651],[.467,.446,.424,.656,.588,.653],[.436,.448,.407,.655,.57,.654],[.406,.447,.391,.652,.551,.653],[.385,.443,.38,.648,.536,.65],[.376,.438,.374,.644,.528,.646],[.377,.432,.373,.641,.527,.643],[.381,.427,.373,.639,.529,.642],[.384,.425,.373,.639,.529,.642],[.383,.426,.371,.64,.526,.644],[.38,.429,.368,.642,.522,.648],[.381,.434,.367,.644,.521,.653],[.39,.44,.372,.647,.529,.656],[.41,.444,.384,.65,.544,.658]],
  [[.443,.519,.385,.689,.544,.715],[.461,.54,.394,.701,.553,.726],[.468,.549,.399,.707,.558,.729],[.46,.541,.398,.704,.557,.724],[.442,.52,.39,.692,.549,.713],[.424,.499,.381,.679,.539,.702],[.418,.49,.375,.672,.532,.698],[.425,.498,.377,.676,.535,.703],[.591,.423,.53,.649,.666,.623],[.616,.428,.543,.651,.67,.627],[.616,.428,.543,.651,.67,.627],[.591,.423,.53,.649,.666,.623],[.565,.418,.516,.647,.661,.619],[.565,.418,.516,.647,.661,.619],[.351,.379,.327,.599,.467,.621],[.452,.401,.422,.631,.592,.619],[.543,.371,.482,.608,.641,.602],[.409,.427,.369,.634,.532,.654],[.47,.478,.382,.688,.561,.713],[.47,.484,.375,.692,.555,.721],[.456,.484,.368,.69,.548,.721],[.444,.478,.367,.686,.546,.714],[.444,.472,.373,.683,.551,.706],[.457,.472,.381,.684,.559,.705]]]
// Which frames a mood uses: strip, first, how many, how many a second.
const MOVES={'':[0,0,24,2.7],fliege:[0,0,24,2.7],besuch:[0,0,24,2.7],muede:[1,0,8,1.1],angriff:[1,14,4,1.6],gefuehl:[1,18,6,1.3],jubel:[0,0,24,6],seite:[1,8,6,1.7]}
const W=176,H=132,feed=document.createElement('canvas'),x=feed.getContext('2d',{willReadFrequently:true})
feed.width=W;feed.height=H
// Somebody who should not be there: a silhouette between the lamp and her, out of focus because
// it stands right at the camera. Drawn small and shown large, with a rim of light.
const tiny=document.createElement('canvas'),q=tiny.getContext('2d'),rim=document.createElement('canvas'),q2=rim.getContext('2d')
tiny.width=rim.width=88;tiny.height=rim.height=66
function visitor(t,n){
  const {act,since}=n
  // Comes in from the right, looks round, waves, and is sent away.
  const here=act==='schatten'?Math.min(1,since/1.3):act==='winkt'?1:Math.max(0,1-Math.max(0,since-.3)/1.5)
  if(here<=0)return
  const a=100-soft(here)*31+Math.sin(t*1.3),b=25+Math.sin(t*1.9)*.8+(here<1?Math.abs(Math.sin(since*7))*-1.6:0)
  q.clearRect(0,0,88,66);q.fillStyle=q.strokeStyle='#000';q.lineCap='round';q.lineJoin='round'
  q.beginPath();q.ellipse(a,b,8.5,10.5,.08,0,7);q.fill()
  for(const k of [0,1,2]){q.beginPath();q.moveTo(a-3+k*3,b-9);q.lineTo(a-5+k*4,b-14);q.lineWidth=2;q.stroke()} // hair that nobody has combed
  q.fillRect(a-3.5,b+7,8,9)
  q.beginPath();q.moveTo(a-17,66);q.quadraticCurveTo(a-17,b+14,a-3,b+14);q.lineTo(a+6,b+14);q.quadraticCurveTo(a+20,b+14,a+22,66);q.fill()
  if(act==='winkt'){
    const k=soft(Math.min(1,since/.45)),w=Math.sin(t*9)*.4-.12,u=a-23,v=60-k*18,U=u+Math.sin(w)*15,V=v-Math.cos(w)*15
    q.lineWidth=7;q.beginPath();q.moveTo(a-11,b+22);q.lineTo(u,v);q.lineTo(U,V);q.stroke()
    q.beginPath();q.arc(U,V,5,0,7);q.fill();q.lineWidth=2.5
    for(let f=-2;f<=2;f++){const g=w+f*.34-(f===-2?.35:0),l=f===-2?8:11.5-Math.abs(f);q.beginPath();q.moveTo(U,V);q.lineTo(U+Math.sin(g)*l,V-Math.cos(g)*l);q.stroke()}
  }
  q2.globalCompositeOperation='source-over';q2.clearRect(0,0,88,66);q2.drawImage(tiny,0,0)
  q2.globalCompositeOperation='source-in';q2.fillStyle='rgb(150,205,205)';q2.fillRect(0,0,88,66)
  x.imageSmoothingEnabled=true
  x.globalAlpha=.42;x.drawImage(rim,-2.4,-1.8,W,H);x.globalAlpha=.88;x.drawImage(tiny,0,0,W,H);x.globalAlpha=1
}
const soft=u=>u*u*(3-2*u)
// The fly: electronic, not registered. In the air it is small and blurred, on the lens of the camera it is huge.
export const flight=t=>[.5+.44*Math.sin(t*1.9)*Math.cos(t*.53+1),.4+.3*Math.sin(t*2.7+.8),.55+.45*Math.sin(t*1.23)]
function fly(t,sits,since,left){
  x.save()
  if(!sits){
    const [a,b,near]=flight(t),[c,d]=flight(t-.05),r=1.6+near*near*7
    x.translate(a*W,b*H);x.rotate(Math.atan2((b-d)*H,(a-c)*W))
    x.fillStyle='rgba(170,215,215,.3)'
    const w=.5+.5*Math.sin(t*90)
    for(const k of [-1,1]){x.beginPath();x.ellipse(-r*.2,k*r*(1+.5*w),r*.55,r*1.25,k*.5,0,7);x.fill()}
    x.fillStyle='rgba(8,11,12,.92)';x.beginPath();x.ellipse(0,0,r*1.25,r*.62,0,0,7);x.fill()
    x.fillStyle='#ff5a35';x.fillRect(r*.7,-r*.25,Math.max(1,r*.4),Math.max(1,r*.4))
  }else{
    // It lands, runs a little, cleans its legs, and leaves.
    const come=Math.max(0,1-since/.18),go=Math.max(0,1-left/.2),walk=Math.sin(Math.min(1,Math.max(0,since-.9)/.5)*Math.PI/2)
    x.translate(W*(.66-.1*walk),H*(.4+.12*walk)-(come+go)*90);x.rotate(-2.2+.5*walk);x.scale(1+come,1+come)
    x.fillStyle='rgba(150,190,190,.34)'
    for(const k of [-1,1]){x.beginPath();x.ellipse(-15,k*11,20,8,k*.32,0,7);x.fill()}
    x.strokeStyle='rgba(6,8,9,.95)';x.lineWidth=2.2;x.lineJoin='round'
    for(const k of [-1,1])for(let i=0;i<3;i++){
      const rub=i===2&&since>1.4?Math.sin(t*19+k)*3:0,step=walk>0&&walk<1?Math.sin(t*38+i*2+k)*3:0
      x.beginPath();x.moveTo(-3+i*6,k*6);x.lineTo(-8+i*11+step,k*17);x.lineTo(i===2&&since>1.4?27+rub:-17+i*18+step,k*(i===2&&since>1.4?4+rub*.4:27));x.stroke()
    }
    x.fillStyle='rgba(9,12,13,.97)'
    x.beginPath();x.ellipse(-10,0,14,9,0,0,7);x.fill();x.beginPath();x.ellipse(5,0,8,7.5,0,0,7);x.fill()
    x.strokeStyle='rgba(95,120,120,.8)';x.lineWidth=1
    for(let i=0;i<4;i++){x.beginPath();x.ellipse(-3-i*5,0,2.5,8-i*.9,0,-1.4,1.4);x.stroke()}
    x.fillStyle='rgba(16,20,21,1)';x.beginPath();x.arc(15,0,6,0,7);x.fill()
    x.fillStyle='#ff5a35';for(const k of [-1,1]){x.beginPath();x.arc(18,k*3.6,2.3,0,7);x.fill()}
    if(Math.sin(t*7)>.3){x.fillStyle='#8dfcff';x.fillRect(-12,-1,2,2)}
  }
  x.restore()
}
let shown=-1,held=0
export function face(canvas,t,now){
  const {line,mood,act,since,left}=now,beat=Math.floor(t*13) // the camera manages thirteen pictures a second
  const [z,first,count,pace]=MOVES[act==='schatten'||act==='winkt'?'seite':mood],strip=strips[z]
  if(!strip)prepareVera(0,z)
  if(beat===shown)return
  shown=beat
  if(!strip?.naturalWidth){ // no picture yet: specks and a bright line that wanders
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,s=w/88
    c.fillStyle='#0a1416';c.fillRect(0,0,w,h)
    for(let i=0;i<420;i++){c.fillStyle='rgba(170,215,210,'+(Math.random()*.34).toFixed(2)+')';c.fillRect(Math.floor(Math.random()*88)*s,Math.floor(Math.random()*66)*s,s*(1+Math.random()*3),s)}
    c.fillStyle='rgba(190,235,228,.22)';c.fillRect(0,(t*.43%1)*h,w,h*.05)
    return
  }
  let i=Math.floor(t*pace)%count
  if(act==='fliegt'){ // she follows it with her eye, always a little late: frame 4 looks right, frame 14 left
    held+=Math.sign(Math.round(4+10*(1-flight(t-.25)[0]))-held);i=held
  }else if(act==='sitzt')i=9 // straight at us
  else held=Math.min(14,Math.max(4,i))
  i+=first
  const v=now.mute?0:voiceLevel(),S=strip.naturalHeight,P=PLACES[z][i]
  const hit=act==='treffer'?Math.max(0,1-since/.9):0,dark=act==='dunkel'?(since<.7&&beat%3?.8:.24):act==='schlaf'?Math.max(.12,Math.min(1,.12+left/1.6)):1
  // The strip is square, the picture is not: its upper three quarters.
  const top=.06,px=a=>a*W,py=b=>(b-top)*W
  x.globalCompositeOperation='source-over';x.globalAlpha=1
  x.fillStyle='#000';x.fillRect(0,0,W,H)
  x.save()
  if(hit){x.translate(W/2+Math.sin(beat*2.4)*hit*9,H/2+Math.cos(beat*3.1)*hit*8);x.rotate(Math.sin(beat*1.7)*hit*.07);x.scale(1.08,1.08);x.translate(-W/2,-H/2)}
  x.drawImage(strip,i*S,top*S,S,S*H/W,0,0,W,H)
  x.restore()
  if(dark<1){x.fillStyle='rgba(0,2,4,'+(1-dark)+')';x.fillRect(0,0,W,H)}
  x.globalCompositeOperation='lighter'
  const light=(a,b,r,k)=>{
    const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba(255,190,90,'+k+')');g.addColorStop(1,'rgba(255,110,20,0)')
    x.fillStyle=g;x.fillRect(a-r,b-r,2*r,2*r)
  }
  const lidded=mood==='muede'&&!now.awake?.35:1 // from mission 16 on she does not sleep any more
  light(px(P[0]),py(P[1]),12+20*v,(.08+.42*v)*lidded+(act==='dunkel'?.55:0)+(mood==='gefuehl'?.1+.1*Math.sin(t*2.1):0))
  if(mood==='angriff'){ // the lamp of the alarm goes round
    const a=W*(.5+.9*Math.sin(t*4.4)),g=x.createLinearGradient(a-60,0,a+60,0)
    g.addColorStop(0,'rgba(255,30,10,0)');g.addColorStop(.5,'rgba(255,40,12,.55)');g.addColorStop(1,'rgba(255,30,10,0)')
    x.fillStyle=g;x.fillRect(0,0,W,H)
    if(since<.08&&hit){x.fillStyle='rgba(255,215,170,.75)';x.fillRect(0,0,W,H)}
  }
  for(let k=0;k<11;k++){ // the slot shows what she says
    const u=k/10,a=px(P[2]+(P[4]-P[2])*u),b=py(P[3]+(P[5]-P[3])*u),l=v*(1-Math.abs(u-.5)*1.3)*(.55+.45*Math.sin(beat*2.3+k*1.9))
    x.fillStyle='rgba(255,140,40,'+Math.min(1,.15+l*1.5)+')';x.fillRect(a-1,b-1.5-l*7,2,3+l*14)
  }
  x.globalCompositeOperation='source-over'
  if(act==='treffer'&&since<2.6)for(let k=0;k<46;k++){ // dust and splinters from the ceiling
    const a=Math.abs(Math.sin(k*91.7))*W,b=(Math.abs(Math.sin(k*37.3))*-40)+(since*(60+k%7*22))
    x.fillStyle='rgba(190,200,190,'+Math.max(0,.7-since*.27)+')';x.fillRect(a+Math.sin(since*3+k)*3,b,k%5?1:2.5,k%5?2:2.5)
  }
  if(mood==='besuch'&&'schatten winkt weg'.includes(act)&&act)visitor(t,now)
  if(act==='fliegt'||act==='sitzt')fly(t,act==='sitzt',since,left)
  const image=x.getImageData(0,0,W,H),src=image.data,out=x.createImageData(W,H),d=out.data
  const noise=n=>{const a=Math.sin(n*127.1+beat*311.7)*43758.55;return a-Math.floor(a)}
  // The picture breaks up when she begins, and now and then for a moment.
  const fresh=t-change.t
  if(line!==change.line){change.line=line;change.t=t}
  const bad=Math.max(fresh<.28?.9:0,noise(Math.floor(beat/3)%50)>(mood==='angriff'?.8:.95)?.55:0,hit,act==='schlaf'&&left<.5?.9:0,mood==='gefuehl'?.03:.08),roll=(t*31)%(H+50)-25,jump=bad>.5?Math.floor((noise(3)-.5)*14):0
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
  if(act==='dunkel'&&beat%12<8){x.fillStyle='rgba(255,120,60,.95)';x.fillText('NOTSTROM',W/2-20,H-7);x.fillStyle='rgba(205,240,232,.75)'}
  for(let k=0;k<5;k++){x.globalAlpha=k<(bad>.5?1:3+(noise(1)>.7))?.8:.22;x.fillRect(W-25+k*4,12-k*1.6-1,2.4,k*1.6+2)}
  x.globalAlpha=1
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=true;c.drawImage(feed,0,0,canvas.width,canvas.height)
}
const change={line:-2,t:-9}
