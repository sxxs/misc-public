let context,fxGain,musicGain,wood,track
let music=0,effects=0,stage=false
const pending=new Set()

function level(gain,value,fade){
  if(gain)gain.gain.setTargetAtTime(value,context.currentTime,fade)
}
function mix(){
  level(fxGain,effects,.015)
  level(musicGain,music*(stage ? .17 : 1),stage ? .14 : .28)
}

async function loadClip(file,ready){
  if(pending.has(file))return
  pending.add(file)
  try{
    const response=await fetch(new URL('./audio/'+file+'.mp3',import.meta.url))
    if(response.ok)ready(await context.decodeAudioData(await response.arrayBuffer()))
  }catch{
    // Sound is optional. The synthesized clicks still work offline.
  }finally{pending.delete(file)}
}

function loadAudio(){
  if(!context)return
  if(effects&&!wood)loadClip('holz',buffer=>{wood=buffer})
  if(music&&!track)loadClip('papierjazz',buffer=>{
    track=context.createBufferSource()
    track.buffer=buffer
    track.loop=true
    track.connect(musicGain)
    track.start()
  })
}

// Called in a gesture, including on iOS, never on page load.
export function unlock(){
  if(!window.AudioContext||(!effects&&!music))return
  try{
    if(!context){
      context=new AudioContext()
      fxGain=context.createGain()
      musicGain=context.createGain()
      fxGain.gain.value=effects
      musicGain.gain.value=0
      fxGain.connect(context.destination)
      musicGain.connect(context.destination)
      mix()
    }
    if(context.state!=='running')context.resume().catch(()=>{})
    loadAudio()
  }catch{}
}
document.addEventListener('visibilitychange',()=>{
  if(!context)return
  if(document.hidden)context.suspend().catch(()=>{})
  else unlock()
})
export function setMix(musicPercent,fxPercent){
  music=musicPercent/100
  effects=fxPercent/100
  mix()
  loadAudio()
}
export function stageMode(active){
  stage=active
  mix()
}

function knock(frequency,length,volume,delay=0){
  if(!effects||!context)return
  const time=context.currentTime+delay
  const osc=context.createOscillator(),gain=context.createGain()
  osc.frequency.setValueAtTime(frequency,time)
  osc.frequency.exponentialRampToValueAtTime(frequency*.32,time+length)
  gain.gain.setValueAtTime(volume,time)
  gain.gain.exponentialRampToValueAtTime(.0001,time+length)
  osc.connect(gain).connect(fxGain)
  osc.start(time)
  osc.stop(time+length)
}
// Different parts of one foley recording, with a little pitch variation.
function sample(start,duration,volume,delay=0,rate=1){
  if(!wood||!effects)return false
  const source=context.createBufferSource()
  source.buffer=wood
  source.playbackRate.value=rate*(.96+Math.random()*.08)
  const gain=context.createGain()
  gain.gain.value=volume
  source.connect(gain).connect(fxGain)
  source.start(context.currentTime+delay,start,duration)
  return true
}
export const click=()=>knock(780,.07,.07)
export function roll(delay=0){
  if(sample(0,.69,.66,delay,1.3))return
  for(let i=0;i<6;i++)knock(380+Math.random()*180,.05,.11,delay+i*.03+i*i*.005)
}
export function clack(){
  if(!sample(2.135,.24,.87))knock(375,.12,.17)
}
export function crash(){
  sample(3.90,1.35,1,.02,.78)
  sample(3.90,1.35,.72,.16,1.1)
  drum()
}
export const drum=()=>knock(145,.23,.26)
export function pop(){
  knock(560,.14,.12)
  knock(980,.18,.08,.08)
}
export function celebrate(){
  pop()
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  for(let i=0;i<50;i++){
    const bit=document.createElement('i')
    bit.className='confetti'
    bit.style.background=['#ffc638','#ff705a','#77adff','#76d6a5','#b69afa'][i%5]
    document.body.append(bit)
    const x=Math.random()*100
    bit.animate([{transform:`translate(${x}vw,-20px)`},{transform:`translate(${x+Math.random()*30-15}vw,105vh) rotate(${Math.random()*800}deg)`}],
      {duration:1000+Math.random()*900,delay:Math.random()*280}).onfinish=()=>bit.remove()
  }
}
