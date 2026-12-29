// Excerpts of existing recordings, keyed by the mission just won (one-based).
// The phone can replay the main excerpt independently of the picture.
import remarks from './briefings.js'
import {scope} from './scope.js'
import {receiver} from './receiver.js'
import {audioEnabled,fetchVoice,hush,sound,speak} from './audio.js'

const cues={1:['s0',3],2:['s5',1],4:['s4',1],5:['s2',2],7:['s8',2],9:['s9',1]}
function excerpt(id,index){
  const take=remarks.find(b=>b.id===id)
  return {take,index,from:take.lines[index].at}
}
export function signal(n){
  if(!cues[n])return null
  return {n,...excerpt(...cues[n])}
}

export function scan(dialog,game,cue){
  const canvas=dialog.querySelector('canvas'),caption=dialog.querySelector('p')
  const draw=scope(canvas,game),clips=[]
  // All cuts use the original line marks. The clock also drives the captions
  // if muted or a late download joins in the middle of a sentence.
  function add({take,index,from},start,cut=false){
    fetchVoice(take.id)
    const end=cut?take.lines[index+1].at:take.time
    clips.push({take,index,from,start,end,stop:start+end-from})
    return start+end-from
  }
  let raise=0,empty=0
  const order=cue.n===1?1.45:1.15
  if(cue.n===1){
    const promise=add(cue,.4)
    empty=promise+.32
    raise=add(excerpt('s2',2),empty+.3,true)+.28
  }else if(cue.n===2||cue.n===5){
    // “Empty” refers to the receiver, never to the next floor.
    empty=cue.n===2?.86:0
    raise=add(cue,.32,true)+.25
    add(excerpt(cue.take.id,cue.index+1),raise+order+.12)
  }else add(cue,order+.15)

  const box=raise?receiver(canvas):null
  const search=raise+order
  const last=clips.at(-1),line=last.take.lines.at(-1)
  const lock=Math.max(search+2.55,last.stop+.12)
  const end=last.stop<raise?lock+.65:Math.max(lock+.65,last.start+line.at-last.from+1.6)
  let t=0,shown,spoken,raised=false,latched=false
  return {
    pause(){hush();spoken=null},
    step(dt){
      if(document.hidden)return false
      t+=dt
      const clip=clips.find(a=>t>=a.start-.1&&t<a.stop)
      let text=''
      if(clip){
        const {take,from,start,end}=clip,at=from+t-start
        if(clip!==spoken&&audioEnabled()&&speak(take.id,at,false,end))spoken=clip
        while(take.lines[clip.index+1]?.at<=at)clip.index++
        text=take.lines[clip.index].text
      }else if(t>=last.stop&&last.stop>raise)text=last.take.lines.at(-1).text
      if(caption.textContent!==text)caption.textContent=text
      if(t<raise){
        if(shown!==(t<empty)){shown=t<empty;box(shown)}
      }else{
        if(!raised){
          canvas.parentElement.className='scope'
          sound(Math.random()<.5?'dreh1':'dreh2',{volume:.28,rate:1.32})
          raised=true
        }
        draw((t-search)/(t<search?order:lock-search))
        if(!latched&&t>=lock){
          latched=true
          sound('setzen',{volume:.13,rate:1.17})
        }
      }
      return t>=end
    }
  }
}
