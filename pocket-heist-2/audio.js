// Recorded sound: effects, loops, the score in three stems and Vera's voice.
// Everything is made in advance by the scripts in werkzeug/.
const AC=window.AudioContext||window.webkitAudioContext
// Without this iPads mute the game together with the ringer.
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
const ctx=new AC({latencyHint:'interactive'})
const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g}
const limiter=ctx.createDynamicsCompressor()
limiter.threshold.value=-9;limiter.ratio.value=8;limiter.attack.value=.004;limiter.release.value=.18
limiter.connect(ctx.destination)
const master=gain(1,limiter),effects=gain(.9,master),speech=gain(1.15,master),beds=gain(1,master)
const veil=ctx.createBiquadFilter() // closes when the thief is cloaked or somebody speaks
veil.type='lowpass';veil.frequency.value=2400;veil.Q.value=.6;veil.connect(master)
const score=gain(.8,veil)
const listen=ctx.createAnalyser();listen.fftSize=256;listen.smoothingTimeConstant=.5;speech.connect(listen)

const sounds=['click','setzen','weg','drehen','taste','nein','start','kern1','kern2','kern3','kern4','tarnung','enttarnt','schalter','tor','notiz','koeder',
  'klemmt','laden','strom','dreh1','dreh2','alarm','erwischt','kurz','sieg','fern1','fern2']
const loops=['schweben','wache','schacht'],stems=['grund','schlag','alarm'],EDGE=.1
const level={click:.32,setzen:.5,weg:.4,drehen:.35,taste:.4,nein:.55,start:.7,kern1:.75,kern2:.75,kern3:.75,kern4:.75,tarnung:.7,enttarnt:.5,schalter:.75,tor:.85,
  notiz:.65,koeder:.8,klemmt:.5,laden:.35,strom:.6,dreh1:.28,dreh2:.28,alarm:.75,erwischt:.95,kurz:.95,sieg:.95,fern1:.35,fern2:.35}
const bank={}
let on=true,playing=null,parts=null,pending
async function data(path){
  const inside=globalThis.KLANG?.[path] // the single-file edition carries its sounds along
  if(inside)return Uint8Array.from(atob(inside),c=>c.charCodeAt(0)).buffer
  const r=await fetch('klang/'+path)
  if(!r.ok)throw Error(path)
  return r.arrayBuffer()
}
const decode=b=>new Promise((yes,no)=>ctx.decodeAudioData(b,yes,no))
const fetchSound=(key,path)=>bank[key]??=data(path).then(decode).then(b=>bank[key]=b).catch(()=>{bank[key]=undefined})
const ready=key=>bank[key] instanceof AudioBuffer?bank[key]:null
// A loop carries a tenth of a second more on both ends, which hides the seam.
function loop(key,to,when=ctx.currentTime){
  const s=ctx.createBufferSource()
  s.buffer=ready(key);s.loop=true;s.loopStart=EDGE;s.loopEnd=s.buffer.duration-EDGE
  s.connect(to);s.start(when,EDGE)
  return s
}
export const load=()=>pending??=(async()=>{
  await Promise.all([...sounds,...loops].map(k=>fetchSound(k,'sfx/'+k+'.mp3')))
  await Promise.all(stems.map(k=>fetchSound(k,'musik/'+k+'.mp3')))
  if(stems.every(ready)){
    const when=ctx.currentTime+.08
    parts=Object.fromEntries(stems.map(k=>{const g=gain(0,score);loop(k,g,when);return [k,g]}))
  }
})()
export function unlock(){
  if(!on||document.hidden)return
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  load()
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx.suspend().catch(()=>{})
  else if(on)ctx.resume().catch(()=>{})
})
export function sound(k,{volume=1,rate=1,pan=0}={}){
  if(!on||ctx.state!=='running'||volume<.02)return
  if(!ready(k)){if(k==='click')load();return}
  const s=ctx.createBufferSource()
  s.buffer=bank[k]
  s.playbackRate.value=rate*(/^kern|sieg|notiz|koeder/.test(k)?1:.97+Math.random()*.06)
  const g=gain(volume*(level[k]??.6),effects)
  if(pan&&ctx.createStereoPanner){
    const p=ctx.createStereoPanner();p.pan.value=Math.max(-.85,Math.min(.85,pan));s.connect(p).connect(g)
  }else s.connect(g)
  s.start()
}
export const audioEnabled=()=>on
export function enable(v){
  on=v
  master.gain.setTargetAtTime(v?1:0,ctx.currentTime,.03)
  if(!v)hush()
}
// ------------------------------------------------------------------ score
// What sounds in each place: [bed and themes, drums, brightness of the veil]
const scenes={menu:[.5,0,2600],edit:[.3,0,1100],brief:[.26,0,900],play:[.62,.62,17000],end:[.3,0,700],rest:[.24,0,600]}
let state='',calm=0
const aim=(p,v,s)=>p.setTargetAtTime(v,ctx.currentTime,s)
export function music(scene,alarm=0,cloak=false){
  if(!parts)return
  const now=ctx.currentTime
  if(alarm>0)calm=now+1.4 // the alarm stays a moment longer than the red light
  const danger=scene==='play'&&now<calm
  const next=scene+danger+cloak
  if(next===state)return
  const [bed,drums,bright]=scenes[scene]
  aim(parts.grund.gain,danger?bed*.72:bed,danger?.1:.5)
  aim(parts.schlag.gain,danger?drums*1.2:drums,danger?.06:.35)
  aim(parts.alarm.gain,danger?.62:0,danger?.05:.55)
  aim(veil.frequency,cloak&&scene==='play'?620:bright,cloak?.05:.3)
  state=next
}
// ------------------------------------------------------------------ what hums
let hum
const drones=[]
export function machines(run,speed,near){ // near: up to three drones as {volume,pan}
  if(!on||ctx.state!=='running'||!loops.every(ready))return
  if(!hum){
    hum=gain(0,effects);hum.source=loop('schweben',hum)
    hum.air=gain(0,beds);loop('schacht',hum.air)
    for(let i=0;i<3;i++){
      const g=gain(0,effects),p=ctx.createStereoPanner?.()
      if(p){p.connect(g);loop('wache',p).playbackRate.value=.92+i*.09}else loop('wache',g)
      drones.push({g,p})
    }
  }
  aim(hum.gain,run?.05+.13*speed:0,.09);aim(hum.source.playbackRate,.86+.34*speed,.08)
  aim(hum.air.gain,.42,.6)
  drones.forEach(({g,p},i)=>{
    const n=run&&near[i]
    aim(g.gain,n?n.volume*.12:0,.12)
    if(n&&p)aim(p.pan,Math.max(-.8,Math.min(.8,n.pan)),.12)
  })
}
let distant=0
export function creak(){ // somewhere in the shaft something large settles
  if(ctx.currentTime<distant)return
  if(distant&&ready('fern1'))sound(Math.random()<.5?'fern1':'fern2',{pan:Math.random()*1.4-.7,rate:.8+Math.random()*.3})
  distant=ctx.currentTime+14+Math.random()*22
}
// ------------------------------------------------------------------ voice
export function hush(){
  if(playing){
    const {source,g}=playing
    playing=null
    aim(g.gain,0,.03)
    try{source.stop(ctx.currentTime+.2)}catch{}
  }
}
export const fetchVoice=id=>fetchSound('v'+id,'stimme/'+id+'.mp3')
// Starts the recording from a given second. False: play on with subtitles only.
export function speak(id,from=0){
  hush()
  const b=ready('v'+id)
  if(!b||!on||ctx.state!=='running'||from>b.duration)return false
  const source=ctx.createBufferSource(),g=gain(1,speech)
  source.buffer=b;source.connect(g);source.start(0,from)
  playing={source,g}
  return true
}
const bins=new Uint8Array(listen.frequencyBinCount)
export function voiceLevel(){
  if(!playing)return 0
  listen.getByteFrequencyData(bins)
  let s=0
  for(let i=1;i<26;i++)s+=bins[i]
  return Math.min(1,s/25/150)
}
