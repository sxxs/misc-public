// Two short moments between missions, each once and never together with a film: after mission 1 Vera's box, full and then
// empty (stills from the scene of the films), before mission 3 she looks for new cores, in the dark on the real map (`search` in view.js).
// Any tap and any key ends them at once. They are understood without sound, and her words are cut out of recordings that exist.
import texts from './briefings.js'
import {speak,hush,fetchVoice,sound} from './audio.js'
export const moments={1:'kasten',2:'suche'} // before which mission (counted from 0) -> under which name it is kept that it was seen
const words=(id,i,at)=>{ // one line of a recording, beginning at a second of the moment
  const {lines,time}=texts.find(b=>b.id===id),from=lines[i].at
  return {id,at,from,until:lines[i+1]?.at??time,text:lines[i].text}
}
const EMPTY=3 // when the cores are gone
export const LIGHT=4.2 // when the light goes on over the map
const plans={1:{label:'Veras Kasten',end:5.6,said:[words('s0',3,.35),words('s2',2,EMPTY+.4)]},2:{label:'Vera sucht neue Kerne',end:LIGHT+.8,said:[words('s2',3,1)]}}
const pictures={}
export function prepareMoment(n){ // before it is needed
  if(!moments[n])return
  for(const {id} of plans[n].said)fetchVoice(id)
  if(n===1)for(const key of ['kasten1','kasten0'])pictures[key]??=Object.assign(new Image(),{src:'art/'+key+'.webp',alt:''})
}
// begun is called when there is something to see, done at the end. Returns {step,stop}: stop ends it without calling done.
export function moment(n,view,{begun,done}){
  prepareMoment(n);hush()
  const {label,end,said}=plans[n],box=document.createElement('div'),shown=n===1?[pictures.kasten1,pictures.kasten0]:[]
  box.id='moment';box.className=moments[n];box.setAttribute('role','dialog');box.setAttribute('aria-label',label)
  box.innerHTML=(n===1?'<div></div>':'<b>SUCHE NEUE KERNE</b>')+'<p aria-live="polite"></p>'
  box.querySelector('div')?.append(...shown)
  const text=box.querySelector('p')
  let t=0,wait=0,over=false,spoken,told=false,sharp=0
  if(n===2){view.search={t:0};document.body.classList.add('searching')}
  function stop(){
    if(over)return false
    over=true;hush();lights()
    // It is gone at once, but the tap that ended it must not press what lies behind.
    box.classList.add('over');setTimeout(()=>{box.remove();window.removeEventListener('keydown',key,true)},350)
    return true
  }
  function lights(){document.body.classList.remove('searching');if(over)view.search=null}
  const finish=()=>{if(stop())done()}
  function key(e){e.stopPropagation();e.preventDefault();if(!e.repeat)finish()}
  box.addEventListener('pointerdown',e=>{e.preventDefault();finish()})
  box.addEventListener('click',e=>e.stopPropagation())
  window.addEventListener('keydown',key,true)
  document.body.append(box)
  return {stop,step(dt){
    if(over)return
    if(shown.some(p=>!p.complete||!p.naturalWidth)){ // a slow line must not hold up the game
      if((wait+=dt)>1.5||shown.some(p=>p.complete&&!p.naturalWidth))finish()
      return
    }
    if(!told){told=true;begun()}
    t+=dt
    const now=said.findLast(l=>t>=l.at&&(n!==1||t>=EMPTY===l.at>=EMPTY)),line=now&&(n===1||t<LIGHT)?now.text:''
    if(text.textContent!==line)text.textContent=line
    if(now&&now!==spoken&&t<now.at+now.until-now.from-.3&&speak(now.id,now.from+t-now.at,false,now.until))spoken=now
    if(n===1)box.classList.toggle('empty',t>=EMPTY)
    else{
      view.search.t=t
      const found=view.search.found||0
      if(found>sharp){sharp=found;sound('taste',{volume:.5,rate:.8+.12*found})}
      if(t>=LIGHT&&!box.classList.contains('light')){box.classList.add('light');lights();sound('setzen',{volume:.5,rate:.8})}
    }
    if(t>=end)finish()
  }}
}
