// Short moments between missions, each once and never together with a film: after mission 1 Vera's box, full and then empty,
// before mission 3 she looks for new cores, in the dark on the real map (`search` in view.js), after 4 the core too many, after 7
// she counts, after 9 two faces, after 19 what she sees through the periscope (the only one that moves, a short film without
// sound). The stills come from the scene of the films. Any tap and any key ends a moment, but not within the first second
// (`HELD`): the second of two quick taps on the button before it ended it unseen, for good. They are
// understood without sound, and her words are cut out of recordings that exist. Afterwards they are in the list of missions.
import texts from './briefings.js'
import {speak,hush,fetchVoice,sound} from './audio.js'
import {interference} from './film.js'
export const moments={1:'kasten',2:'suche',4:'fest',7:'liste',9:'gesichter',19:'richtung'} // before which mission (counted from 0) -> under which name it is kept that it was seen
const words=(id,i,at,gone=99,from,text)=>{ // one line of a recording, beginning at a second of the moment, read until gone
  const {lines,time}=texts.find(b=>b.id===id)
  return {id,at,gone,from:from??lines[i].at,until:lines[i+1]?.at??time,text:text??lines[i].text}
}
const HELD=1.2 // so long a tap does not end it
export const LIGHT=4.2 // when the light goes on over the map
// shots: which still from which second on, soft: how long it takes to blend in.
const plans={
  1:{title:'Veras Kasten',end:5.6,shots:[[0,'kasten1'],[3,'kasten0']],said:[words('s0',3,.35,3),words('s2',2,3.4)]},
  2:{title:'Vera sucht neue Kerne',end:LIGHT+.8,said:[words('s2',3,1,LIGHT)]},
  4:{title:'Der vierte Kern',end:5.9,shots:[[0,'fest1'],[3.4,'fest0']],said:[words('s4',1,.45,3.4),words('s4',2,3.95)]},
  7:{title:'Veras Liste',end:5.7,said:[words('s7',2,.3),words('s7',3,2.85)]},
  9:{title:'Zwei Gesichter',end:6.1,shots:[[0,'schlaf2'],[.75,'schlaf1',.25],[2.3,'schlaf0',.35],[4.5,'schlaf1',.3]],said:[words('s9',1,1.15,4.2),words('s9',2,4.6)]},
  19:{title:'Falsche Richtung',end:6.5,clip:'film/periskop.mp4?v=1',said:[words('s2',2,5.08,99,4.27,'Merkwürdig.')],noises:[[2.72,'dreh2',.5,.8],[3.06,'klack',.3,.7]]}
}
export const titled=n=>plans[n].title
const drone='<svg viewBox="0 0 24 24"><path class="full" d="M7.4 5.8 7 3M16.6 5.8l.4-2.8"/><rect x="2.5" y="7" width="19" height="14" rx="6.5"/><path class="full" d="M9 13v2.6M15 13v2.6"/></svg>'
const hatch='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5.6"/></svg>'
// What she counts: [name, sign, how many, from which second, seconds from one to the next]
const count=[['Luken',hatch,7,.55,.16],['Drohnen',drone,1,2.05,0],['Diebe','',0,3.75,0]]
const list='<div class="screen"><canvas></canvas><b>ICH ZÄHLE</b>'+count.map(([name,sign,n])=>'<div><span>'+name+':</span><i>'+sign.repeat(n)+'</i><strong></strong></div>').join('')+'</div>'
const inks=['#ee3a86','#38b6dd','#ffb02e','#e9ece6','#4cc163','#ff6a2b']
const paper=()=>Array.from({length:34},(_,i)=>{ // confetti: the near pieces are large, fast and out of focus
  const near=i%9===4,u=k=>(Math.sin(i*k+k)*43758.5%1+1)%1,long=near?1.5:2.4+u(3)*1.6
  return '<i style="left:'+(u(7)*100).toFixed(1)+'%;width:'+(near?4.2:1.1+u(5)*.6).toFixed(2)+'%;background:'+inks[i%6]+';animation-duration:'+long.toFixed(2)+'s;animation-delay:'+(-u(11)*long).toFixed(2)+'s;--a:'+Math.round(u(13)*360)+'deg;--x:'+((u(17)-.5)*9).toFixed(1)+'cqw'+(near?';filter:blur(3px)':'')+'"></i>'
}).join('')
const pictures={}
export function prepareMoment(n){ // before it is needed
  if(!moments[n])return
  for(const {id} of plans[n].said)fetchVoice(id)
  if(plans[n].clip&&!pictures[n])pictures[n]=Object.assign(document.createElement('video'),{src:plans[n].clip,muted:true,playsInline:true,preload:'auto',disableRemotePlayback:true})
  for(const [,key] of plans[n].shots||[])pictures[key]??=Object.assign(new Image(),{src:'art/'+key+'.webp',alt:''})
}
// begun is called when there is something to see, done at the end. Returns {step,stop}: stop ends it without calling done.
export function moment(n,view,{begun,done}){
  prepareMoment(n);hush()
  const {title,end,said,shots=[],noises=[]}=plans[n],clip=plans[n].clip&&pictures[n],box=document.createElement('div'),shown=shots.map(([,key])=>pictures[key].cloneNode())
  box.id='moment';box.className=moments[n];box.setAttribute('role','dialog');box.setAttribute('aria-label',title)
  box.innerHTML=(n===2?'<b>SUCHE NEUE KERNE</b>':n===7?list:'<div class="still"></div>')+'<p aria-live="polite"></p>'
  box.querySelector('.still')?.append(...shown,...clip?[clip]:[])
  if(n===4)box.firstChild.insertAdjacentHTML('beforeend','<div class="paper">'+paper()+'</div>')
  const text=box.querySelector('p'),rows=[...box.querySelectorAll('.screen>div')],noise=n===7&&interference(box.querySelector('canvas'))
  let t=0,wait=0,over=false,spoken,told=false,sharp=0,broken=false,heard=0
  if(clip){clip.currentTime=0;clip.play().catch(()=>broken=true)} // an iPad that saves power does not play: then it is left out
  if(n===2){view.search={t:0};document.body.classList.add('searching')}
  function stop(){
    if(over)return false
    over=true;hush();lights();clip?.pause?.()
    // It is gone at once, but the tap that ended it must not press what lies behind.
    box.classList.add('over');setTimeout(()=>{box.remove();window.removeEventListener('keydown',key,true)},350)
    return true
  }
  function lights(){document.body.classList.remove('searching');if(over)view.search=null}
  const finish=()=>{if(stop())done()}
  function key(e){e.stopPropagation();e.preventDefault();if(!e.repeat&&t>HELD)finish()}
  box.addEventListener('pointerdown',e=>{e.preventDefault();if(t>HELD)finish()})
  box.addEventListener('click',e=>e.stopPropagation())
  window.addEventListener('keydown',key,true)
  document.body.append(box)
  function look(){ // the stills lie on each other, each is there from its second on
    for(const [i,[from,,soft=0]] of shots.entries())shown[i].style.opacity=t<from?0:soft?Math.min(1,(t-from)/soft):1
    if(n===4)box.classList.toggle('morning',t>=shots[1][0])
  }
  function tally(){
    noise(performance.now())
    let found=0
    for(const [k,[,,all,from,each]] of count.entries()){
      const row=rows[k],have=t<from?-1:each?Math.min(all,1+Math.floor((t-from)/each)):all
      row.classList.toggle('on',t>=(k===2?2.4:from-.3));row.classList.toggle('told',have===all)
      row.querySelector('strong').textContent=have<0?'':have;[...row.querySelectorAll('svg')].forEach((s,i)=>s.classList.toggle('on',i<have))
      found+=have+1
    }
    if(found>sharp){const last=found===11;sharp=found;sound(last?'setzen':'taste',{volume:last?.6:.4,rate:last?.8:1})}
  }
  look()
  return {stop,step(dt){
    if(over)return
    if(shown.some(p=>!p.complete||!p.naturalWidth)){ // a slow line must not hold up the game
      if((wait+=dt)>1.5||shown.some(p=>p.complete&&!p.naturalWidth))finish()
      return
    }
    if(clip){ // its picture leads, a film that hangs must not hold up the game either
      if(broken||clip.error||(wait=clip.currentTime>t||clip.ended?0:wait+dt)>1.5)return finish()
      if(!clip.currentTime)return
    }
    if(!told){told=true;begun();if(n===4)sound('sieg',{volume:.4})}
    t=clip&&!clip.ended?Math.max(t,clip.currentTime):t+dt
    while(heard<noises.length&&t>=noises[heard][0]){const [,key,volume,rate]=noises[heard++];sound(key,{volume,rate})}
    const now=said.findLast(l=>t>=l.at&&t<l.gone),line=now?.text||''
    if(text.textContent!==line)text.textContent=line
    if(now&&now!==spoken&&t<now.at+now.until-now.from-.3&&speak(now.id,now.from+t-now.at,false,now.until))spoken=now
    if(n===2){
      view.search.t=t
      const found=view.search.found||0
      if(found>sharp){sharp=found;sound('taste',{volume:.5,rate:.8+.12*found})}
      if(t>=LIGHT&&!box.classList.contains('light')){box.classList.add('light');lights();sound('setzen',{volume:.5,rate:.8})}
    }else if(noise)tally()
    else look()
    if(t>=end)finish()
  }}
}
