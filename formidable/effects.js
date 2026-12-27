let context
let enabled=true
export function toggleSound(value){enabled=value}

function knock(frequency,length,volume,delay=0){
  if(!enabled || !window.AudioContext)return
  try{
    context??=new AudioContext()
    const time=context.currentTime+delay
    const osc=context.createOscillator(),gain=context.createGain()
    osc.frequency.setValueAtTime(frequency,time)
    osc.frequency.exponentialRampToValueAtTime(frequency*.32,time+length)
    gain.gain.setValueAtTime(volume,time)
    gain.gain.exponentialRampToValueAtTime(.0001,time+length)
    osc.connect(gain).connect(context.destination)
    osc.start(time)
    osc.stop(time+length)
  }catch{}
}
export const click=()=>knock(780,.07,.07)
export function roll(){
  for(let i=0;i<6;i++)knock(380+Math.random()*180,.05,.11,i*.03+i*i*.005)
}
export const drum=()=>knock(145,.18,.18)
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
