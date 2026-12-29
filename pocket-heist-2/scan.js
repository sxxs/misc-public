// Excerpts of the published victory messages, keyed by the mission just won
// (one-based). The next floor is already selected, including its difficulty.
import remarks from './briefings.js'
import {scope} from './scope.js'
import {audioEnabled,fetchVoice,hush,sound,speak} from './audio.js'

const cues={1:['s0',3],2:['s2',2],4:['s4',1],5:['s5',1],7:['s8',2],9:['s9',1]}
export function signal(n){
  if(!cues[n])return null
  const [id,index]=cues[n],take=remarks.find(b=>b.id===id)
  return {take,index,from:take.lines[index].at}
}

export function scan(dialog,game,{take,index,from}){
  const draw=scope(dialog.querySelector('canvas'),game)
  const caption=dialog.querySelector('p')
  const {id,lines,time}=take
  fetchVoice(id)
  // The lens motor precedes speech. The latch goes in the quiet tail.
  sound(Math.random()<.5?'dreh1':'dreh2',{volume:.28,rate:1.32})
  // During “Sie sind weg” there is nothing to see yet. The next room's
  // cores appear with the new request, even with reduced motion or no audio.
  const reveal=id==='s2'?lines[index+1].at-from+.45:0
  const lock=time-from+.55
  let t=0,spoken=false,latched=false
  // Leave enough reading time on short final lines, even with sound off.
  const length=Math.max(time-from+.65,lines.at(-1).at-from+1.6)
  return {
    pause(){hush();spoken=false},
    step(dt){
      if(document.hidden)return false
      t+=dt
      const at=from+t-.45
      if(!spoken&&t>=.35&&at<time&&audioEnabled())spoken=speak(id,at)
      while(lines[index+1]?.at<=at)index++
      if(caption.textContent!==lines[index].text)caption.textContent=lines[index].text
      if(t>=reveal)draw(Math.min(1,(t-reveal)/(lock-reveal)))
      if(!latched&&t>=lock){
        latched=true
        sound('setzen',{volume:.13,rate:1.17})
      }
      return t>=length+.45
    }
  }
}
