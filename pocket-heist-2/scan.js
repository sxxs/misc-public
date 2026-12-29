// Excerpts of the published victory messages, keyed by the mission just won
// (one-based). The next floor is already selected, including its difficulty.
import remarks from './briefings.js'
import {audioEnabled,fetchVoice,hush,speak} from './audio.js'

const cues={1:['s0',3],2:['s2',2],4:['s4',1],5:['s5',1],7:['s8',2],9:['s9',1]}
export function signal(n){
  if(!cues[n])return null
  const [id,index]=cues[n],take=remarks.find(b=>b.id===id)
  return {take,index,from:take.lines[index].at}
}

// Show the real footprint and loose cores. A moving cargo is not a fixed echo.
function radar(canvas,rows){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const cols=rows[0].length,step=Math.floor(Math.min((w-80)/cols,(h-40)/rows.length))
  const left=(w-step*cols)/2,top=(h-step*rows.length)/2
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  return progress=>{
    const beam=still?w:left+step*cols*progress
    ctx.clearRect(0,0,w,h)
    for(let y=0;y<rows.length;y++)for(let x=0;x<cols;x++){
      const cell=rows[y][x]
      if(cell===' ')continue
      const u=left+x*step,v=top+y*step,lit=u<beam
      ctx.fillStyle=!lit?'#122e3a':cell==='#'?'#235164':'#469596'
      ctx.fillRect(u,v,step-2,step-2)
      if(!lit||cell!=='*')continue
      ctx.fillStyle='#ffcb56'
      ctx.shadowBlur=14;ctx.shadowColor='#ffad25'
      ctx.beginPath();ctx.arc(u+step/2-1,v+step/2-1,step*.42,0,Math.PI*2);ctx.fill()
      ctx.shadowBlur=0
    }
    if(!still&&progress<1){
      const trail=ctx.createLinearGradient(beam-85,0,beam,0)
      trail.addColorStop(0,'#52ede000');trail.addColorStop(1,'#52ede063')
      ctx.fillStyle=trail;ctx.fillRect(beam-85,0,85,h)
      ctx.fillStyle='#a1ffef';ctx.fillRect(beam,0,3,h)
    }
  }
}

export function scan(dialog,level,{take,index,from}){
  const draw=radar(dialog.querySelector('canvas'),level.rows)
  const caption=dialog.querySelector('p')
  const {id,lines,time}=take
  fetchVoice(id)
  let t=0,spoken=false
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
      draw(Math.min(1,t/(length-.3)))
      return t>=length+.45
    }
  }
}
