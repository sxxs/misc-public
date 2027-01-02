import icons from './lib/icons.js'
import {NEED,OPEN,FILL,unseen,misted,create,missions,harder,answering,number,goal,tried,HOLD,cloakTime,action,step,at,validate,dirs,solid,trap,air,fresh,digits,glowing,route,shared} from './engine.js'
import {View,names as sprites,aimed,tracked,rolling} from './view.js'
import {Editor} from './editor.js'
import {store as keep,read,encode,decode} from './share.js'
import {unpack,isSave} from './save.js'
import {standing,onward,noted,address,blank,more,question,answer,offers,card,fill,keepCard} from './stand.js'
import {awake,tone,speak,hush,firstPiece,voiceLevel,fetchVoice,audioEnabled,loudness,speaking,enable,unlock,sound,music,machines,creak,rattle,draught,loadMore,prepareMusic,scored,alarmed,heard as begun} from './audio.js'
import {mood,piece} from './stimmung.js'
import {gestures,headings} from './input.js'
import {Briefing,face,briefingText,fitting,upcoming,prepareVera} from './briefing.js'
import {interference,film,films,prepare,reelStatus} from './film.js'
import {moments,moment,prepareMoment,titled} from './interlude.js'
import texts from './briefings.js'
import proben from './proben.js'
import zugabe,{OUT} from './zugabe.js'
import {guide,press,HAND} from './help.js'
import {send,where,named} from './flug.js'
import {Takt,STEPS} from './takt.js'
import {Keys,KEYS} from './tasten.js'
import {fresh as unheard} from './telefon.js'
import {failing,FAILS} from './dunkel.js'
import {begin as openLine,status as lineStatus,weak,saving as thrifty} from './laden.js'

const V='2.61.0'
const elsewhere=onward()
if(elsewhere){location.replace(elsewhere);await new Promise(()=>{})} // the old address after the move, nothing begins here any more
const $=q=>document.querySelector(q),canvas=$('#world'),main=$('main'),dialog=$('dialog')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'
const gem='<svg class="gem" viewBox="0 0 24 24"><path d="M12 0 22 11 12 24 2 11Z" fill="#ffb126"/><path d="M12 0 12 13 2 11Z" fill="#fff3a4"/><path d="M12 13 22 11 12 24Z" fill="#ea720b"/></svg>'
function btn(id,k,title,label='',cls=''){
  return '<button data-id="'+id+'" class="'+cls+(label?'':' icon')+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+(k?icon(k):'')+(label?'<span>'+label+'</span>':'')+'</button>'
}
const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="#ffae32"/></svg>' // Vera on her monitor: also for whoever cannot read yet
const pad=n=>String(n).padStart(2,'0')
const clock=t=>pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)
// The levels of ?probe=1 to 21 are only for trying: nothing done in them is kept, and nothing else leads there.
const lateOne=new URLSearchParams(location.search).get('mission') // 19 and 20 can be played by their address before they are reached
const wished=new URLSearchParams(location.search).get('probe'),probe=()=>trying?proben.findIndex(p=>p.level===level):-1
let trying=!!wished // the same maps come again after the last mission, there they count
const bonus=()=>trying?-1:zugabe.findIndex(z=>z.level===level)
const store=(k,v)=>{if(probe()>=0&&!/^(sound|laut|senden|effekte|takt)$/.test(k))return false;const done=keep(k,v);noted(k);return done}
if(!wished&&!read('saetze',0)){ // the briefings were rewritten in 2.9: whoever has heard old ones begins with the first again
  for(const k of '01234567x')if(read('funk'+k,0))keep('funk'+k,0)
  keep('saetze',1)
}
// Levels without cores and exit (`goal` in engine.js): what has to be done stands in their place.
const aim=()=>level.frost?'Großen Kern unter das Loch bringen':aims[goal(level)] // what the goal is called where it is not the exit
const aims={bolt:'Schlüssel in den Riegel stecken',levers:'Beide Hebel halten, bis der Ring voll ist',hatch:'Großen Kern in die Luke setzen',home:'Großen Kern einsetzen',gate:'Das Tor öffnen'}
const thing={bolt:'Riegel',levers:'Riegel',gate:'Tor'} // what the first line speaks about, otherwise the big core
let tour=0,porch=null // until when the camera shows the goal at the first start; the level whose first room is done
const view=new View(canvas,$('#air'),$('#back'))
const today=()=>Math.floor(Date.now()/864e5),takt=new Takt(read('effekte','auto'),read('takt',null),today())
view.effects(STEPS[takt.step])
const gauge=/[?&]takt\b/.test(location.search)&&document.body.appendChild(Object.assign(document.createElement('output'),{id:'takt'})) // for trying on real devices: what was measured
function watch(ms,what){
  if(takt.tick(ms,what,today())){view.effects(STEPS[takt.step]);store('takt',takt.kept)}
  if(gauge&&!(gauge.n=(gauge.n||0)+1&15))gauge.textContent=(takt.median?'Bild '+takt.median.toFixed(1)+' ms':'misst …')+' · Gerät '+takt.rhythm.toFixed(1)+' ms · Stufe '+takt.step+' von '+(STEPS.length-1)
}
let level=missions[0],g,mode='preview',editor,testing=false,record,speed=1,index=0
let glory=null,said=''
let hold=null,deaf=0 // the moment of being caught, and until when no tap reaches a button afterwards
let movie=null // the film while it runs
let between=null // the short moment between two missions, interlude.js
const offered=new Set() // films that were tried since the page was loaded
let modal='',pin='',replays=read('runs',[]),push=[],acc=0,briefing=null
let time=0,last=0,dirty=false
// Two lines that never erase each other: what Vera says over the radio, and below it a word about the controls. A new
// message only replaces the one on its own line, and every line goes by its own time.
function toast(s,ms=Math.max(2900,1200+s.length*48),line='hint'){ // a long one stays longer
  const box=$('#toast')
  if(!s){box.replaceChildren();return}
  box.querySelector('.'+line)?.remove()
  const text=document.createElement('span')
  text.className=line;text.textContent=s
  line==='radio'?box.prepend(text):box.append(text)
  setTimeout(()=>text.remove(),ms)
}
// Something cannot be done now. That is never swallowed: a word why, a sound, and a mark on the button and on the drone, where one looks.
let refused=0
function refuse(s,id,kind){
  toast(s);$('#toast .hint').classList.add('no')
  if(time-refused>.25)sound('nein',{volume:.7})
  refused=time
  gripe(kind)
  shake($('main [data-id="'+id+'"]'))
  if(mode!=='play')return
  const [x,y]=view.screen(g.player)
  denied.style.left=x+'px';denied.style.top=y+'px';shake(denied)
}
// Whoever tries the same again and again hears Vera about it, on top of the sign and the sound that come at once. Seldom, or it gets
// on everybody's nerves: from the third time on, then not for a while, never while something else is going on, never the same line twice running.
const GRIPES={empty:'n1',cloaked:'n2',broken:'n3',mislaid:'n4',way:'n5',socket:'n6',gate:'n7'},PAUSE=45,uttered={}
let tries=0,stubborn='',griped=-PAUSE,nagged=0
function gripe(kind){
  tries=kind&&kind===stubborn&&time-nagged<8?tries+1:1;stubborn=kind;nagged=time
  if(!kind||tries<2||!speaks()||time-griped<PAUSE)return
  // "The guards see you too" needs one that is awake.
  const all=[...'abc'].map(c=>GRIPES[kind]+c).filter(id=>id!=='n1c'&&(id!=='n1a'||g.guards.some(b=>!b.asleep))),id=all[(all.indexOf(uttered[kind])+1)%all.length] // n1 has only two
  if(id===uttered[kind])return
  fetchVoice(id) // there when it is needed
  if(tries<3||time<talk||speaking()||gist.length||g.alarm||g.result||g.pinPrompt||hold||glory||between||briefing||movie||waiting()==='zeichen'||$('#toast .radio'))return // without sound "Ruf an" stands there until she is called
  uttered[kind]=id;griped=time;radio(id)
}
function shake(box){if(box){box.classList.remove('no');void box.offsetWidth;box.classList.add('no')}} // from the beginning every time
// The keys stand on the buttons for whoever used a key or a mouse last, not for a kind of device: a tablet with a keyboard is both.
let keyed=matchMedia('(hover:hover) and (pointer:fine)').matches
document.body.classList.toggle('keyed',keyed)
for(const kind of ['pointerdown','keydown'])window.addEventListener(kind,e=>{
  if(kind==='keydown'&&/INPUT|TEXTAREA/.test(e.target.tagName))return // the keyboard on the glass of a phone
  const on=kind==='keydown'||e.pointerType==='mouse'
  if(on!==keyed)document.body.classList.toggle('keyed',keyed=on)
},true)
const cap=k=>'<kbd aria-hidden="true">'+k+'</kbd>',capped=(k,html)=>html.replace('</button>',cap(k)+'</button>')
const paired=()=>!!g.other||read('zwei',false)||read('won10',false) // the other drone is no secret any more
const sockets=()=>/[FMUKQRO]/.test(level.rows.join(''))
const legend=()=>'<p class="keylist">'+[['Pfeile</kbd> <kbd>WASD','fliegen'],['Leertaste','tarnen, auch Rechtsklick'],...sockets()?[['E','einstecken, herausziehen']]:[],...g.other?[['Q','Drohne wechseln']]:[],...speaks()?[['V','Vera']]:[],['R','Neustart'],['Esc','Pause']].map(([k,what])=>'<span>'+cap(k)+' '+what+'</span>').join(' ')+'</p>'
let talk=0 // until when Vera speaks during a mission
function radio(id,place){ // she says something without stopping the game, and what she means is marked
  const text=briefingText(id),long=Math.max(texts.find(b=>b.id===id).time,2.5+text.length*.055)
  speak(id,0,true);toast('Vera: „'+text+'“',id[0]==='k'&&!audioEnabled()?1e7:long*1000+900,'radio') // without sound a call for her stays until she is called
  talk=time+long;if(place)view.hint={...place,from:time,until:time+long+4}
}
// Whoever skips the briefing of a mission that is still to be won hears what has to be done while flying already: the lines
// marked with `gist` that were not heard, one after the other, each with its place on the map. It holds nobody up.
let gist=[],told={}
function skipped(b){
  if(b.again||b.call||won())return
  gist=b.missed.map(i=>({set:b.set,i}))
}
function essential(){
  if(!gist.length||time<talk||empty()&&g.note)return // the sign is empty: nothing about it until she was called
  const {set,i}=gist.shift(),l=set.lines[i],end=set.lines[i+1]?.at??set.time,long=audioEnabled()?end-l.at:2.5+l.text.length*.055
  speak(set.id,l.at-.05,true,end);toast('Vera: „'+l.text+'“',long*1000+(gist.length?0:900),'radio')
  talk=time+long;view.hint={...Briefing.prototype.spot.call({level},l.see),from:time,until:time+long+(gist.length?0:4)}
}
const won=()=>{const n=number(level);return n>=0?read((harder[n]===level?'schwer':'won')+n,false):bonus()<0||read(zugabe[bonus()].key,false)}
// The briefing once more, at any moment: the same version, and the flight goes on where it was.
const speaks=()=>mode==='play'&&!testing&&probe()<0
const start=again=>{briefing=new Briefing(level,view,'',undefined,again&&told.level===level?told.id:'');briefing.again=!!again;told={level,id:briefing.set.id}}
// Children tap all the time: a tap turns the page, only the button skips. The call with the guard ends with any tap.
const leaf=()=>briefing.rings?begin():briefing.call||briefing.offer||briefing.next()||begin()
function rebrief(id,full=!id){ // or one of her hints, told the same way. A function decides only in the flight it is told in
  if(!speaks()&&!(id&&mode==='preview')||briefing||hold||glory)return
  const go=()=>{
    const one=typeof id==='function'?id():id
    if(!one)return start(true)
    briefing=new Briefing(level,view,one);briefing.again=briefing.short=true;briefing.hint=true
  }
  if(modal==='end'||lostBox)return lostBox=null,setup('play',level,go)
  if(modal)hide()
  input.stop();release();push=[];fingers.clear();toast('');talk=0;tour=0;view.hint=null
  if(full)gist=[] // after a hint the lines of a skipped briefing go on
  go();hud()
}
// ---- Calling Vera. Her button lies at the same place all the time and shows her picture. When it blinks she has something new, and a
// tap tells it at once; otherwise the tap opens everything she has to offer. Hints never come unasked, she only says that one is there.
let lostBox=null // the dialog after a failure, while the menu stands in its place
const empty=()=>mode==='play'&&!testing&&number(level)===2&&!read('zeichen',false)&&!won() // the sign of mission 3 shows nothing until she was called once
const freed=()=>'frei'+tips().id
const waiting=()=>speaks()&&(empty()&&g.note&&!g.result?'zeichen':read(freed(),false)&&next()?'tipp':'')
function dial(){
  if(briefing||hold||glory||between)return
  const what=waiting()
  if(!what||modal&&what==='tipp')return again() // a dialog does not blink: there the menu shows that a hint is new
  pickUp(what)
}
function pickUp(what){
  store('ruf',read('ruf',0)+1) // she was called: after the second time nobody has to be shown how
  if(what==='tipp')return rebrief(release1)
  store('zeichen',true);g.blank=false;rebrief('k2');if(briefing)briefing.signs=true
}
function release1(){ // the next hint is told now
  const id=next()
  if(!id)return
  heard1(id);store(freed(),false);stuck.t=0;stuck.stage=level.tube&&posted()
  return id
}
function again(){
  if(briefing||hold||glory)return
  const n=given(),was=modal,html=dialog.innerHTML,fresh=waiting()==='tipp'
  const tile=(id,k,name,off)=>'<button data-id="'+id+'" class="pick'+(id==='hint'&&fresh?' new':id==='phone'&&unheard(level).length?' more':'')+'"'+(off?' disabled':'')+'>'+k+'<b>'+name+'</b></button>'
  came=was==='pause'?()=>pause(paused):null;lostBox=was==='end'?()=>{modal='end';dialog.innerHTML=html}:null
  show('said','Vera','<div class="calls">'+(mode==='play'?tile('hint',icon('lightbulb'),'Tipp',!fresh&&!n.length)+tile('rebrief',eye,'Briefing')+tile('phone',icon('phone'),'Telefon'):'')+'</div>'+
    (n.length?'<div class="stack">'+n.map((id,i)=>'<button data-id="say-'+id+'" class="says"><b>'+(i+1)+'</b><span>'+esc(briefingText(id))+'</span></button>').join('')+'</div>':mode==='play'&&!fresh?'<p class="of">Noch kein Tipp. Kommst du nicht weiter, meldet sich Vera.</p>':''))
}
function telephone(){rebrief();if(briefing)call('#');else queue.push(()=>{start(true);call('#')})}
// Her picture on the button, and a gold line to what she says.
const wire=document.createElement('i');wire.id='wire';canvas.after(wire)
canvas.insertAdjacentHTML('afterend',HAND.replace('hand','hand pointer'))
const pointer=$('.pointer')
let pulse=0,from=null,shownAt=-1
function wiring(dt){
  const b=$('main [data-id=brief].vera-call'),ring=b&&waiting(),text=$('#toast .radio'),on=mode==='play'&&!modal&&!briefing&&!hold&&!glory&&b
  from=from&&(from.t-=dt)>0?from:null
  if(b){
    b.classList.toggle('ringing',!!ring);b.classList.toggle('flash',!!from)
    const beat=Math.floor(time*(ring||voiceLevel()>.02?13:3)) // at rest a few pictures a second are enough
    if(beat!==shownAt){shownAt=beat;face(b.querySelector('canvas'),time,{line:0,mood:'',awake:number(level)>14,act:'',mute:false,since:9,left:9})}
  }
  const box=on&&(text&&/^Vera/.test(text.textContent)?$('#toast').getBoundingClientRect():from?.box)
  if(box&&box.width){
    const q=b.getBoundingClientRect(),x=q.left+q.width/2,over=box.left<x-4,left=x,right=over?x+2:box.left,top=over?box.bottom:box.top+box.height/2
    wire.style.cssText='opacity:'+(from&&!text?Math.min(1,from.t*2):1)+';left:'+left+'px;top:'+Math.min(top,q.top)+'px;width:'+Math.max(2,right-left)+'px;height:'+Math.max(0,q.top-top)+'px'
  }else wire.style.opacity=0
  // Whoever has not called her twice sees a hand on the button as long as it blinks.
  pulse=on&&ring&&read('ruf',0)<2?pulse+dt:0
  const n=(pulse-.8)*60,q=pulse&&b.getBoundingClientRect(),f=n>0?press(calmer.matches?40:n%96,40,[q.left+q.width/2,q.top+q.height*.4],14):null
  pointer.style.opacity=f?f.a:0
  if(f){pointer.style.transform='translate('+f.x.toFixed(1)+'px,'+f.y.toFixed(1)+'px)';pointer.classList.toggle('down',f.down)}
}
// Safari on the iPhone gives no page the full screen; from the home screen the game starts without its bars.
const phone=/iPhone|iPod/.test(navigator.userAgent)&&!navigator.standalone
// Safari on the iPad ends the full screen at every quick swipe down, and no page can prevent it. From the home screen nothing does.
const tablet=!navigator.standalone&&(/iPad/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
const wide=!navigator.standalone&&(document.fullscreenEnabled||phone)
let leaving=false
function top(){
  $('header').innerHTML='<button data-id="title" class="brand" aria-label="Einheit Eins, zum Startbildschirm"><img alt="" src="logo.svg?v=2">EINHEIT <b>EINS</b></button>'+
    '<nav>'+[['missions','crosshair','Missionen'],['editor','pencil-ruler','Level bauen'],['replays','clapperboard','Meine Flüge']].map(([id,k,label],i)=>btn(id,k,label,label,(mode==='edit'||testing?1:mode==='replay'?2:0)===i?'active':'')).join('')+'</nav>'+
    '<div class="settings">'+btn('settings','settings','Einstellungen','','clean')+btn('help','circle-help','Spielhilfe','','clean')+
    (wide?'<i></i>'+btn('full',document.fullscreenElement?'minimize':'maximize','Vollbild','','clean'):'')+'</div>'
  $('nav button.active').setAttribute('aria-current','true')
}
function hud(){
  top()
  const edit=mode==='edit',preview=mode==='preview',r=mode==='replay',num=number(level)+1
  main.className=edit||preview?'':briefing?'briefed':'playbar'
  document.body.classList.toggle('flying',main.className==='playbar') // on a phone everything that is not needed goes
  if(briefing){
    const actions=briefing.offer?btn('dial-#','phone','Telefon öffnen','Telefon')+btn('skip','fast-forward','Los ohne Anruf','Los'):
      briefing.call?btn('skip','phone','Auflegen und losfliegen','Auflegen'):
      (briefing.hint&&mode==='play'?btn('more','ellipsis','Mehr – alles von Vera','Mehr'):briefing.short?'':btn('dial-#','phone','Genauer, bitte – Vera anrufen','Genauer, bitte'))+
      btn('skip','fast-forward',briefing.short?'Los – weiterfliegen':'Los – Briefing überspringen','Los','launch')
    main.innerHTML='<section class="vera" aria-label="Funkspruch von Vera">'+
      '<div class="monitor" aria-hidden="true"><canvas width="528" height="396"></canvas></div>'+
      '<p aria-live="polite" aria-atomic="true"></p><div class="ways">'+actions+'</div></section>'+
      (briefing.call?'<div class="keys" role="group" aria-label="Telefontasten">'+[['1','Drohnen'],['2','Felder'],['3','Türen'],['4','Tarnung'],['5','Kerne'],['6',listening()===undefined?undefined:'Wache'],['7'],['8'],['9'],['*'],['0','Gespräch'],['#','Menü']].map(([k,label=' '])=>'<button data-id="dial-'+k+'"'+(k==='6'&&briefing.hot?' class="new"':'')+'><b>'+k+'</b><small>'+label+'</small></button>').join('')+'</div>':'')
    return
  }
  const kind=testing?'Testlauf':r?'Replay':num?'':probe()>=0?'Probe '+(probe()+1):bonus()>=0?'Zugabe '+(bonus()+1):'Eigene Mission'
  const name=esc(zugabe[bonus()]?.name||level.name)
  const heading=kind?'<small>'+kind+'</small><h1>'+name+'</h1>':
    '<h1 aria-label="Mission '+pad(num)+' '+name+'"><b>'+pad(num)+'</b> '+name+'</h1>'
  // On a phone there is no room for the name: the number stands before the cores.
  const lot=!edit&&!preview&&num?'<span class="lot"><b>'+pad(num)+'</b></span>':''
  const brief='<section class="brief">'+heading+lot+
    (thing[goal(level)]?'<div class="objective" id="bolt">'+icon('lock-keyhole')+thing[goal(level)]+' <strong></strong></div>':'')+(g.core?'<div class="objective" id="big">'+gem+' Großer Kern <strong></strong></div>':'')+
    (goal(level)?'<div class="objective exit">'+icon('crosshair')+'<span>'+aim()+'</span></div>':
    '<div class="objective" id="cores">'+gem+' Kerne <strong></strong></div>'+
    '<div class="objective exit">'+icon('log-out')+'<span>Zum Ausgang</span></div>')+
    (level.rows.join('').includes('k')||g.guards.some(b=>b.back?.includes('k'))?'<div class="objective" id="key">'+icon('key-round')+'Schlüssel <strong></strong></div>':'')+
    (level.rows.join('').includes('A')?'<div class="objective" id="switches">'+icon('toggle-left')+'Schalter <strong></strong></div>':'')+(preview&&probe()>=0?'<p>'+esc(proben[probe()].text)+'</p>':'')+(preview&&(probe()>=0||!greeted&&named(level))?beta():'')+'</section>'
  const camera='<div class="group">'+btn('out','minus','Verkleinern')+btn('in','plus','Vergrößern')+'</div>'+(edit||preview?btn('fit','scan','Ansicht einpassen'):'<span id="lens"></span>')
  const share=btn('share','share-2','Level teilen','Level teilen','optional-label')
  const left=edit?btn('leave','arrow-left','Bauen beenden')+btn('load','link','Code laden','Code laden'):
    preview&&probe()>=0?hops(probe()):
    preview?btn('load','link','Code laden','Code laden')+btn('share','share-2','Level teilen')+(given().length?'<button data-id="brief" class="icon" title="Vera nochmal" aria-label="Vera nochmal hören">'+eye+'</button>':''):
    (testing?btn('back','pencil-ruler','Zurück zum Bauen'):'')+'<div class="group"><span class="timer"></span>'+capped('Esc',btn('pause','pause','Pause · Esc'))+'</div>'+(speaks()?'<button data-id="brief" class="vera-call" title="Vera anrufen · V" aria-label="Vera anrufen"><canvas width="176" height="132" aria-hidden="true"></canvas><b>VERA</b>'+icon('phone')+cap('V')+'</button>':'')+capped('R',btn('restart','rotate-ccw','Neustart · R'))
  const center=preview?btn('start','play','Mission starten','Mission starten','primary'):
    edit?btn('test','play','Testen','Testen','primary')+share:
    r?btn('speed','fast-forward','Geschwindigkeit',speed+'×')+btn('shareRun','share-2','Replay teilen'):
    '<button id="cloak" data-id="cloak" title="Tarnung · Leertaste oder rechte Maustaste">'+icon('eye-off')+'<span>Tarnung</span><b></b>'+cap('Leertaste')+'</button>'+(/[FMQR]/.test(level.rows.join(''))?capped('E',btn('use','plug','Einstecken oder herausziehen · E','Einstecken','primary')):'')+(/[WZ]/.test(level.rows.join(''))?capped('Q',btn('swap','arrow-left-right','Die andere Drohne fliegen · Q','Umschalten','primary'+(read('zwei',false)?'':' new'))):'')
  main.innerHTML=(edit?editor.panel(btn,esc):brief)+'<div class="left">'+left+'</div><div class="center '+(preview?'start':'')+'">'+center+'</div><div class="right">'+camera+'</div>'
  lenses();status();measure();shownAt=-1
}
const hops=n=>(n?btn('probe-'+(n-1),'chevron-left','Vorige Probe','Probe '+n):'')+(proben[n+1]?btn('probe-'+(n+1),'chevron-right','Nächste Probe','Probe '+(n+2)):'')
function measure(){ // what the words at the top left cover: nothing one needs may lie there
  const q=$('.brief')?.getBoundingClientRect()
  view.words={right:q?.right||0,bottom:q?.bottom||0,head:$('header').offsetHeight}
}
// One button for the camera: overview while it rides along, back to the thief otherwise.
function lenses(){
  const box=$('#lens'),rides=view.following||whole()
  if(!box||box.dataset.rides===String(rides))return
  box.dataset.rides=rides
  box.innerHTML=rides?btn('fit','scan','Überblick'):btn('ride','locate-fixed','Zurück zur Drohne','','call')
}
function here(){ // the socket the drone stands on, or -1
  const {x,y}=g.player
  if(g.path.length)return -1
  if(/[FVMUK]/.test(at(level,x,y)))return y*32+x
  const o=g.objects.find(o=>/[OQR]/.test(o.t)&&Math.abs(o.x-x)+Math.abs(o.y-y)===1) // or an opening of the tube or a hatch beside it
  return o?o.y*32+o.x:-1
}
// Key E a moment too early, on the last field before the socket: it counts for that socket, just as a tap on it does.
function coming(){const q=g.path.at(-1);return q&&'FVMUK'.includes(at(level,q.x,q.y))?q.y*32+q.x:-1}
// E pressed again out of impatience must not take out at once what has just gone in by itself: for half a second it does nothing there.
const eager={g:null,until:0}
// The small cores are collected by flying over them, the big one is not. Whoever hovers over it for the first time sees a hand that taps it.
let grasped=false,over=0
// The very first flight: the same hand taps the first core until she flies. Who cannot read yet has nothing else that tells how.
const novice=()=>mode==='play'&&number(level)===0&&!testing&&!won()&&!failed(0)&&!g.log.some(m=>typeof m[1]==='number')
const nearest=()=>{const o=g.objects.filter(o=>o.t==='*').sort((a,b)=>Math.hypot(a.x-g.player.x,a.y-g.player.y)-Math.hypot(b.x-g.player.x,b.y-g.player.y))[0];return o.y*32+o.x}
canvas.insertAdjacentHTML('afterend',HAND.replace('hand','hand grasp'))
canvas.insertAdjacentHTML('afterend','<i class="denied" aria-hidden="true">'+icon('x')+'</i>')
const denied=$('.denied'),finger=$('.grasp'),calmer=matchMedia('(prefers-reduced-motion:reduce)')
function beckon(dt){
  const first=novice(),k=first?nearest():g.core?.at,on=mode==='play'&&!modal&&!hold&&!briefing&&(first?!tour:!grasped&&k!==undefined&&k!==null&&!g.use&&here()===k)
  over=on?over+dt:0
  const n=(over-.6)*60,f=on&&n>0?press(calmer.matches?40:n%96,40,view.screen({x:k%32,y:k>>5}),14):null
  finger.style.opacity=f?f.a:0
  if(f){finger.style.transform='translate('+f.x.toFixed(1)+'px,'+(f.y-50*view.scale).toFixed(1)+'px)';finger.classList.toggle('down',f.down)}
}
function use(k){
  if(action(g,'use',k)===false){refuse('Kein freier Weg');return}
  ride()
}
function swap(){
  if(!g.other)return
  // On the way to a socket: she stops, and that has to be said.
  const stays=g.use!==null&&mode==='play'&&!/[MUKQR]/.test(at(level,g.use%32,g.use>>5))&&(g.plugged.has(g.use)?'Angehalten. Der Schlüssel steckt noch.':g.keys?'Angehalten. Der Schlüssel steckt noch nicht.':'')
  push=[];fingers.clear();action(g,'swap');ride();status()
  if(stays)toast(stays)
  if(mode==='play'&&!read('zwei',false)){store('zwei',true);$('[data-id=swap]')?.classList.remove('new')}
}
let asked=0 // when the empty guard was last touched without enough cores
function wake(){
  if(action(g,'wake')===false){refuse('Kein freier Weg');return}
  asked=time;ride()
}
function status(){
  if(mode==='edit'){
    $('[data-id=undo]').disabled=!editor.past.length
    $('[data-id=redo]').disabled=!editor.future.length
    return
  }
  if($('#big')){
    const c=g.core,text=c.at!==null?'steckt':c.flap!==null?'in der Klappe':c.by===g.player?'dabei':'drüben'
    $('#big strong').textContent=text;$('#big').classList.toggle('done',g.result==='win'&&!thing[goal(level)])
  }
  if(!thing[goal(level)]&&goal(level))0
  else if($('#bolt')){
    const open=g.result==='win',text=open?'offen':g.hold?'noch '+Math.ceil((HOLD-g.hold)/60)+' s':'zu'
    $('#bolt strong').textContent=text;$('#bolt').classList.toggle('done',open)
  }else{
    $('#cores strong').textContent=g.taken.size+' / '+g.total
    $('#cores').classList.toggle('done',g.taken.size===g.total)
  }
  if($('#switches')){
    $('#switches strong').textContent=g.switches.size+' / '+g.objects.filter(o=>o.t==='A').length
    $('#switches').classList.toggle('done',g.objects.every(o=>o.t!=='A'||g.switches.has(o.y*32+o.x)))
  }
  const exit=$('.exit span'),want=aim()||'Zum Ausgang' // not that both have to: Vera denies the other one, and a message says it as soon as one stands there alone
  if(exit.textContent!==want){exit.textContent=want;measure()}
  if($('#key'))$('#key strong').textContent=g.keys?(g.keys>1?g.keys+' ':'')+'dabei':g.other?.keys?'drüben':g.post?.length?(g.post.length>1?g.post.length+' ':'')+'im Rohr':g.flaps?.size?'in der Klappe':[...g.plugged].some(k=>at(level,k%32,k>>5)==='F')?'steckt':'suchen'
  if($('[data-id=swap]'))$('[data-id=swap]').hidden=!g.other
  if($('[data-id=use]')){ // only while the drone hovers over a socket
    const k=here(),tube=at(level,k%32,k>>5)==='O',sort=at(level,k%32,k>>5),wide=/[QR]/.test(sort),place=/[MUK]/.test(sort),mine=g.core?.by===g.player,full=wide?g.flaps.has(k)||g.core?.flap===k:tube?g.post.some(p=>!p.moving&&level.tube[p.at]?.[0]===k%32&&level.tube[p.at][1]===k>>5):g.plugged.has(k),text=wide||place?full?'Herausnehmen':wide?'In die Klappe':'Einsetzen':tube?full?'Herausnehmen':'Ins Rohr':full?'Herausziehen':'Einstecken'
    $('[data-id=use]').hidden=k<0||!full&&(place?!mine:sort==='Q'?!mine&&!g.keys:!g.keys)
    if($('[data-id=use] span').textContent!==text)$('[data-id=use] span').textContent=text
  }
  if($('.timer'))$('.timer').textContent=clock(g.tick)
  if($('#cloak')){
    const empty=!g.charge&&!g.cloak
    $('#cloak').classList.toggle('empty',empty)
    $('#cloak').classList.toggle('active',!!g.cloak)
    $('#cloak span').textContent=level.cloak===false||g.cape&&!g.cape.found?mislaid()?'Verlegt':'Defekt':g.cloak?'Getarnt':empty?'Leer':'Tarnung'
    $('#cloak b').style.width=100*(g.cloak?Math.min(1,g.cloak/cloakTime(g)):g.charge||(g.cape?.fill||0)/FILL)+'%'
  }
}
function hide(){
  if(modal==='pin'&&g.pinPrompt)action(g,'pin','')
  dialog.close();modal='';fingers.clear();push=[]
}
function show(id,title,html,close=true){
  modal=id;fingers.clear();push=[];input.stop()
  if(briefing){hush();briefing.spoken=false;briefing.fresh=true}
  dialog.setAttribute('aria-labelledby','dialog-title')
  dialog.innerHTML=(close?btn('close','x','Schließen','','close clean'):'')+'<h2 id="dialog-title">'+esc(title)+'</h2>'+html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function dismiss(){ // another version may have been chosen in the list of missions: then its map is the one to be seen
  const list=modal==='missions',next=modal==='card'&&then
  if(modal==='settings'){hush();if(briefing)briefing.spoken=false} // she goes on where she was
  const back=(modal==='settings'||modal==='said')&&came,end=modal==='said'&&lostBox
  if(end){lostBox=null;return end()}
  hide()
  if(back)return back()
  if(next)next()
  if(list&&mode==='preview'&&$('#title').hidden&&suited(level)!==level)setup('preview',suited(level))
}
const firm=()=>modal==='end'||modal==='found' // these want an answer
dialog.addEventListener('cancel',e=>{e.preventDefault();if(!firm())dismiss()})
dialog.addEventListener('close',()=>{ // the browser closed it all the same
  if(!modal||dialog.open)return
  firm()?dialog.showModal():dismiss()
})
let pressed=null // a mouse that let go of a slider outside did not tap beside the dialog
dialog.addEventListener('pointerdown',e=>{
  pressed=e.target
  const shut=e.target.closest?.('button:disabled');if(shut){shake(shut);sound('nein',{volume:.5})} // a lock answers too
})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog||pressed!==dialog||firm()||modal==='card'&&then)return // the offered card comes only once: a stray tap beside it does not take it away
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
})
// Flights go to the author unless somebody switched that off, see flug.js. Levels of the editor and replays never do.
const sending=()=>read('senden',true)!==false
function flown(){if(mode==='play'&&!testing&&sending())send(g,level,V,'stelle')}
let greeted=false // the first screen was there and has announced it; a link leads past it, then the start of a mission does
const beta=()=>where()?'<div class="beta"><b>BETAVERSION</b><span>'+(sending()?'Spielverläufe werden ohne Namen gesendet.':'Du sendest keine Spielverläufe.')+'</span> <a href="datenschutz.html#spielverlaeufe" target="_blank" rel="noopener">Datenschutzinformation</a></div>':''
function setup(next,mission=level,brief=false){
  takt.pause() // loading it is no stutter
  flown()
  welcome(false)
  between?.stop();between=null
  if(glory)uncheer()
  hold=null;view.freeze(null);document.body.classList.remove('caught')
  const same=level===mission&&view.game&&mode!=='edit',first=mode==='preview'
  briefing?.stop();briefing=null
  if(!same||first)overture=time+(next==='play'?11:0)
  hide();toast('');mode=next;level=mission;fingers.clear();push=[];acc=0;index=0;speed=1;dirty=false
  if(next!=='play'&&next!=='replay')testing=false
  if(next!=='edit')view.marked=null
  view.stick=null
  if(time<talk)hush() // a hint does not go on into the next try
  talk=0;gist=[];view.hint=null;queue=[]
  if(probe()>=0)brief=false
  const n=number(level),own=next==='play'&&n>=0&&!testing
  if(own){
    level=mission=version(n)
    if(harder[n])store('fassung'+n,chosen(n))
  }
  g=create(level,next==='replay'?record.rules??1:undefined)
  if(own){
    const kind=Math.min(3,failed(n)-1),{seen}=form()
    if(kind>0)action(g,'mercy',kind);else if(seen)action(g,'strict',seen)
    for(const i of answering(level).slice(0,calls().length))action(g,'rest',i)
    if(stuck.level!==level)stuck={level,t:0,all:0,known:new Set()}
  }
  if(level.pin&&(own||next==='play'&&(probe()>=0||bonus()>=0))){const d=[...'123456789'].sort(()=>Math.random()-.5);action(g,'pin',d.slice(0,3).join(''))} // three different ones, never remembered from the last attempt
  const run=next==='play'||next==='replay'
  if(next!=='play')porch=porch===mission&&next!=='preview'?porch:null
  else if(porch===level)action(g,'past',1) // whoever has done the first room goes on behind it, until the level is begun anew
  if(goal(level)||fresh(level)||level.gaze||failing(level))loadMore()
  tour=0;before=ajar();glimpses=0
  view.load(g,next==='edit',run&&same) // the camera flies on from where it is
  if(brief)queue.push(brief===true?()=>start():brief)
  if(own)queue.push(offer)
  if(!following()&&run)view.follow(view.natural)
  hud()
  if(next==='preview')view.fit() // now the words are there
  if(run&&!briefing){sound('start');greet()}
  if(run&&newer()&&!briefing)near()
  if(first&&next==='play'&&goal(level)&&!briefing){ // the goal first, then to the drone; any order ends it
    tour=time+2.6;view.look(aimed(g),view.natural*(whole()?1.1:1));view.hint={...aimed(g),from:time,until:tour};toast(aim()+'.',4200)
  }
}
// The picture of the first screen comes from a bad camera: specks, now and then a torn line or a strip that slips aside.
let noise,slip=0
function disturb(now){
  noise??=interference($('#noise'));noise(now)
  if(now<slip||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const i=$('#back i'),on=slip&&!i.style.opacity // on for a moment, then a pause
  slip=now+(on?60+Math.random()*110:Math.random()<.35?90:3500+Math.random()*6000)
  if(on){
    const y=Math.random()*88,h=1.5+Math.random()*8
    i.style.cssText='opacity:1;clip-path:inset('+y+'% 0 '+(100-y-h)+'% 0);transform:translateX('+(Math.random()<.5?-1:1)*(.6+Math.random()*1.6)+'%)'
  }else i.style.cssText=''
}
// The first screen: only the shaft, the drone in its light and what to do next.
function welcome(on){
  const box=$('#title'),n=reached(),fresh=!read('won0',false)
  document.body.classList.toggle('welcome',on);box.hidden=!on;greeted||=on
  if(on&&audioEnabled())firstPiece()
  if(!on){box.innerHTML='';return}
  if(g.objects.length){g=create({name:'',rows:['     ','     ','     ']});view.load(g)} // no station in the haze
  // No browser plays sound before the first touch: that touch opens the screen, and the music is there with it.
  box.classList.toggle('asleep',audioEnabled()&&!awake())
  address()
  box.innerHTML='<img src="art/hero0.webp" alt=""><div class="by">DOMINIK HERRMANN PRÄSENTIERT</div><h1>EINHEIT <b>EINS</b></h1><div class="sub">NUR NOCH DREI KERNE</div><button class="tap" data-id="wake">Tippen zum Starten</button>'+
    '<button data-id="go" class="primary">'+icon('play')+'<span>'+(fresh?'Spielen':'Weiter')+'</span></button>'+(fresh?'':'<p>Mission '+pad(n+1)+' · '+esc(missions[n].name)+'</p>')+
    '<div class="aside">'+btn('missions','crosshair','Missionen','Missionen','clean')+btn('editor','pencil-ruler','Level bauen','Level bauen','clean')+btn('replays','clapperboard','Meine Flüge','Meine Flüge','clean')+'</div>'+
    '<div class="corner">'+btn('settings','settings','Einstellungen','','clean')+btn('help','circle-help','Spielhilfe','','clean')+(wide?btn('full','maximize','Vollbild','','clean'):'')+'</div><footer>'+beta()+built+'</footer>'
}
// The game adapts. last: how the last three missions went that were new, 1 for a win at the first try (`even` in saves up to
// 2.13); with two of them the next mission comes in its harder version. seen: how often the guards had noticed somebody in such
// a win. From the second failure in a mission on a little help comes without a word. Help that can be seen is never given
// unasked, it frustrates: after the third failure Vera asks once whether she shall call a guard, see `offer`.
const form=()=>{const f=read('form',{});return {last:f.last??Array(Math.min(3,f.even||0)).fill(1),seen:f.seen||0}},failed=n=>read('fehl'+n,0)
// Which version of a mission is played, 1 the harder one: what was chosen by hand or played last, a new mission goes by the form.
const chosen=n=>harder[n]?read('fassung'+n,null)??+(form().last.reduce((a,b)=>a+b,0)>1&&!read('won'+n,false)):0
const version=n=>chosen(n)?harder[n]:missions[n]
const suited=l=>{const n=number(l);return n<0||testing?l:version(n)}
let queue=[] // what Vera still has to say before a try
const following=()=>{while(queue.length)if(queue.shift()()!==false)return true} // false: there is no reason for it any more
// Key 6 of Vera's telephone: she calls a guard, goes through her menu with it, and it falls asleep, in this version of the
// mission until it is won. Kept is how many failures there were at each call, after three more another guard may answer.
const line=(hard=harder[number(level)]===level)=>'anruf'+number(level)+(hard?'s':''),calls=()=>read(line(),[])
function listening(){ // the guard that would answer now
  const n=number(level),had=mode==='play'&&!testing&&!g.tick&&n>=0&&calls() // the simulation knows the call only before the first step
  return had&&failed(n)>=(had.at(-1)||0)+3?answering(level)[had.length]:undefined
}
function offer(){ // once in every mission
  const guard=listening()
  if(guard===undefined||calls().length||read('angebot'+number(level),false))return false
  briefing=new Briefing(level,view,'r1',guard);briefing.offer=true;g.offered=true
  fetchVoice('c1');fetchVoice('c2')
}
const answered=()=>store('angebot'+number(level),true)
function ring(guard){
  const b=g.guards[guard],known=read('angerufen',false)
  store(line(),[...calls(),failed(number(level))]);store('angerufen',true);answered()
  b.angle=b.d*Math.PI/2
  const late=g.log.filter(m=>/^(pin|past)$/.test(m[1]));g.log=g.log.filter(m=>!late.includes(m)) // who sleeps comes before the digits of this attempt, otherwise the replay does not know of it
  action(g,'rest',guard);g.log.push(...late);b.asleep=0 // settled now, whenever the call is cut short; the picture shows it when she nods off
  briefing.stop();briefing=new Briefing(level,view,known?'c2':'c1',guard)
  Object.assign(briefing,{short:true,rings:b,from:time});hud()
}
function learn(n,win){ // before the win is stored
  const {last,seen}=form(),fails=failed(n),fresh=!fails&&!read('won'+n,false)
  store('fehl'+n,win?0:fails+1)
  if(win)for(const hard of [false,true])if(read(line(hard),0))store(line(hard),[]) // everybody is awake again
  store('form',{last:fresh?[...last,+win].slice(-3):last,seen:win?!fails&&g.wary>0?Math.min(2,seen+1):seen:fails?0:seen})
}
// Whoever gives up after more than a minute has failed too: some maps catch hardly anybody, but one can be stuck there.
function giveUp(){
  if(mode!=='play'||testing||g.result||g.stored||number(level)<0||g.tick<3600)return
  g.stored=true;learn(number(level),false)
}
// Whoever is stuck can call Vera for a hint: two minutes of flying without anything new, all tries of a mission together, and after
// two more a second one that says nearly everything. She only says that she can be called. t: that time, all: the whole time, known: what was there before.
const PATIENCE=120 // at 90 it was too easy
let stuck={level:null,t:0,all:0,known:new Set()}
const tips=()=>{const n=number(level),id=bonus()>=0?'zp'+bonus():n<0?'':fitting('p'+n+'a',level).slice(0,-1);return {id,key:'tipp'+id.replace('p',''),given:id?read('tipp'+id.replace('p',''),0):0}}
// Everything of it that she has said already, in the order of the mission.
const given=()=>{const {id,given}=tips();return id?[id+'v',...[id+'a',id+'b'].slice(0,number(level)===15?0:given),...number(level)===15?TUBE:[id+'c',id+'d']].filter(k=>texts.some(b=>b.id===k)&&(/[ab]$/.test(k)&&number(level)!==15||read(k,false))):[]}
function next(){ // the hint that is of use now and was not told yet
  if(level.porch&&porch!==level){ // in the small room before the real one only the hint about it
    const id=tips().id+'v'
    return texts.some(b=>b.id===id)&&!read(id,false)?id:''
  }
  const more=further();if(more)return more.find(id=>!read(id,false))||''
  const {id,given}=tips()
  if(!id||given>1||g.taken.size===g.total&&(number(level)===8||g.empty&&g.other))return ''
  if(g.empty&&g.other&&number(level)===10&&given)return '' // the guard is awake: how to wake her is no hint any more
  return id+'ab'[given]
}
function heard1(id){/[ab]$/.test(id)&&id.slice(0,-1)===tips().id&&number(level)!==15?store(tips().key,tips().given+1):store(id,true)}
function lost(){
  const now=['f'+[...g.plugged].sort()+'|'+g.keys+'|'+(g.other?.keys||0),'u'+!!g.unlocked,'n'+!!g.note,...(g.post||[]).map(k=>'p'+k.at),'v'+(porch===level),...g.guards.flatMap((b,i)=>b.tie?['b'+i]:[]),'w'+!!(g.awake&&g.empty),...[...g.taken].map(k=>'c'+k),...[...g.switches].map(k=>'a'+k),...[...g.found].map(k=>'k'+k)]
  stuck.t+=1/60;stuck.all+=1/60
  for(const k of now)if(!stuck.known.has(k)){stuck.known.add(k);stuck.t=0}
  if(read(freed(),false)||empty()&&g.note)return // she has asked already, the button blinks
  // Rohrpost has five steps: whoever has done one after a hint may have the next hint at once, without a word about it.
  if(level.tube&&stuck.stage!==undefined&&posted()>stuck.stage&&next()){stuck.stage=undefined;store(freed(),true);return}
  if(stuck.t<PATIENCE||g.tick<240||g.alarm||g.spot&&g.tick<g.spot.until||time<talk||g.pinPrompt)return
  stuck.t=0
  if(next()){
    store(freed(),true)
    if(!won()&&!g.offered){const n=read('frage',0);store('frage',n+1);radio('k'+(3+n%3))}
  }else if(g.empty&&g.other&&number(level)===10&&g.taken.size===g.total)toast(g.unlocked?'Beide Drohnen müssen zum Ausgang.':'Beide Drohnen müssen zum Ausgang. Das violette Tor will drei Ziffern, sie stehen beim violetten Zeichen.')
  else if(number(level)===8&&g.taken.size===g.total&&!g.plugged.size)toast('Vor dem grünen Tor ist ein gelbes. Es braucht den Schlüssel.')
}
// Rohrpost was too hard for the smallest.
// Five hints for its five steps, one after the other. What is done already is left out.
const TUBE=['p15a','p15b','p15c','p15d','p15e']
function posted(){
  const end=level.tube.length-1,lies=k=>g.post.some(p=>p.at===k&&!p.moving)
  if(g.keys&&g.player.x>8||g.other?.keys&&g.other.drone.x>8)return 4 // the key from the far end is taken
  return !lies(end)?0:g.noise?.at===0?3:[g.player,g.other?.drone].some(d=>d&&d.x>8&&d.x<11&&d.y>5)?2:1 // 2: somebody waits before the yellow gate
}
// The last part of a mission has a hint of its own: before it nobody knows what it speaks of, in it the others are of no use any more.
const further=()=>number(level)===15?TUBE.slice(posted()):number(level)===17&&g.found.size?['p17c']:number(level)===18&&cloaked()?['p18c','p18d']:number(level)===19&&(g.core.by?.y??(g.core.at??g.core.flap)>>5)>5.5?['p19c','p19d']:null
// In mission 19 the cloak is of use in one place only. Two hints for it: for whoever has found it and waits there, has pressed both
// other switches or has heard the two hints about them. Once both were told those about the other switches can still come.
const cloaked=()=>{const a=g.objects.find(o=>o.t==='A'&&o.x<5),p=g.player;return !g.switches.has(a.y*32+a.x)&&(tips().given>1||!read('p18d',false)&&(g.switches.size>1||g.cape.found&&p.x<7&&p.y<7))}
const pointed=id=>Briefing.prototype.spot.call({level},texts.find(b=>b.id===id).lines[0].see)
// What she says once in a lifetime about something that is to be seen.
function remark(){
  const say=(id,place)=>{store(id,true);radio(id,place)},n=number(level)
  if(n===18&&g.cape.white&&!read('f18b',false)){store('f18',true);return say('f18b',g.player)} // the rime only lasts as long as the cloak: this cannot wait until she has finished
  if(time<talk||g.alarm)return
  if(n>=0&&!read('f2',false)&&g.taken.size===g.total&&view.veil&&!view.veil.r)say('f2',{x:view.veil.door[0],y:view.veil.door[1]})
  if(n===14&&!read('f14',false)&&g.other&&g.other.still>120&&view.props.breath){ // somebody waits before the pane that fogs by itself
    const [x,y]=view.props.breath,d=g.other.drone
    if(Math.hypot(d.x-x,d.y-y)<1.6)say('f14',{x,y})
  }
  if(n===17&&!read('f17',false)&&misted(g,0))say('f17',g.core.by||g.player)
  if(n===18&&!read('f18',false)&&g.cape.found)say('f18',g.objects.find(o=>o.t==='C'))
  if(n===19&&!read('f19',false)&&g.player.t==='S'&&[g.player,g.other?.drone].some(d=>d&&!d.second&&d.y>5.5))say('f19',g.player)
  if(n===16&&!read('f16',false)){const b=g.guards.find(b=>b.tie&&g.tick>b.tie.from+100);if(b)say('f16',{x:b.cx,y:b.cy})}
}
// Missions open one after the other. Whoever got further before that rule keeps what was reached.
const unreached=n=>n>reached() // played by its address: no film comes before it, and the win is not kept
const mislaid=()=>number(level)>11&&number(level)<19||bonus()>=0 // Vera has repaired the cloak and cannot find it, she says so in mission 13. It lies in 19, so in 20 it is broken again
const reached=()=>missions.reduce((n,m,i)=>read('won'+i,false)?Math.min(i+1,OPEN-1):n,0)
// Shows a film and goes on with next. False: there is none, go on at once.
function cinema(id,next){
  if(movie)return true
  const loud=audioEnabled()
  const back=()=>{movie=null;if(loud){enable(true);unlock()}top()}
  // A skip still counts for progression. A local bookmark is only for the first
  // viewing. Skipping a replay must never mark a familiar film as unfinished.
  const known=(skipped,which)=>{
    if(skipped?!read(which,false):read('skipped.'+which,false))store('skipped.'+which,skipped)
    store(which,true)
  }
  const close=film(id,{sound:loud,known,follow:other=>!read(other,false),done(){back();next()}})
  if(!close)return false
  movie=()=>{close();back()}
  hide();input.stop()
  enable(false) // the station falls silent, the score swells again afterwards
  return true
}
// The first film that belongs before this mission and was not seen: all earlier ones come first.
const due=k=>k<0?undefined:Object.keys(films).find(id=>k>(films[id].after??-1)&&!read(id,false)&&!offered.has(id)&&(films[id].after!==undefined||k===0))
function opening(next){
  const id=!unreached(number(level))&&due(number(level))
  if(!id)return pass(number(level),next)
  offered.add(id)
  return cinema(id,()=>offers(id)?keepsake(id,next):next())
}
// Whoever won the last mission before the last films were there gets them before the bonus.
function ending(next){
  const id=read('won'+(OPEN-1),false)&&due(OPEN)
  if(!id)return next()
  offered.add(id)
  if(!cinema(id,next))next()
}
// The save as a picture (stand.js): after three of the films without being asked, once each, otherwise from the dialog of the save.
let then=null // what goes on when it is closed
function keepsake(id,next){
  then=next
  if(id){store('karten',[...read('karten',[]),id]);deaf=performance.now()+600} // the tap that ended the film, or its twin, must not press a button
  show('card','Spielstandkarte',card(btn,!!id),!!id)
  fill(dialog)
}
// Only for whoever stands exactly there, and where no film has its place.
const vain=new Set() // moments that could not be shown since the page was loaded
const open=n=>moments[n]&&!vain.has(n)&&reached()===n&&!read('won'+n,false)&&!read(moments[n],false)&&!Object.values(films).some(f=>f.after===n-1)
function pass(n,next){
  if(between)return true
  if(!open(n))return false
  hide();input.stop()
  between=moment(n,view,{begun:()=>store(moments[n],true),done(){between=null;vain.add(n);next()}})
  return true
}
// A moment once more, from the list of missions and back to it. The search needs its map, whatever is on the screen.
function glimpse(n){
  if(between)return
  const {game,edit,x,y,scale,base,want,following,shot}=view
  hide();input.stop();document.body.classList.add('glimpse')
  if(n===2)view.load(create(suited(missions[n])))
  const clear=()=>{document.body.classList.remove('glimpse');if(n===2){view.load(game,edit,true);Object.assign(view,{x,y,scale,base,want,following,shot})}}
  const m=moment(n,view,{begun:()=>store(moments[n],true),done(){between=null;clear();deaf=performance.now()+600;options()}})
  between={step:m.step,stop(){m.stop();clear()}}
}
// Only the first start of a mission comes with a briefing, a second try does not.
function play(again=false){
  if(!again&&mode==='preview'&&opening(()=>play()))return
  setup('play',level,!again&&!testing)
}
function call(key){ // Vera explains everything, whether it is needed or not
  if(!briefing)return
  const first=!briefing.call
  if(briefing.offer){answered();briefing.offer=false;briefing.hot=true}else if(first)key='#'
  tone(key,true)
  if(briefing.polls)return briefing.dial(key)
  if(key==='6'&&listening()!==undefined)return ring(listening())
  briefing.dial(key==='6'&&calls().length?'c':key)
  if(first)hud()
  shine()
}
// Gold on the keys that say something one has not heard.
const shine=()=>{const l=unheard(level);document.querySelectorAll('.keys button').forEach(b=>b.classList.toggle('fresh',l.includes(b.dataset.id.slice(5))))}
function greet(){ // the first time there are two of them from the start
  if(mode==='play'&&g.two&&!goal(level)&&!read('zwei',false))toast('Zwei Drohnen. „Umschalten“ oder ein Tipp auf die andere, dann fliegst du sie.',5200)
}
function begin(){
  if(briefing?.offer)answered()
  if(briefing?.rings){
    if(time-briefing.from<.9)return // the second tap of a quick finger
    briefing.rings.asleep=-600 // as `rest` in engine.js leaves it
  }
  if(briefing)skipped(briefing)
  const box=$('.vera')?.getBoundingClientRect(),signs=briefing?.signs
  briefing?.stop();briefing=null
  from=box&&{box,t:.9} // the line leads from her window to her button
  if(signs)setTimeout(()=>{if(mode==='play'&&g.note&&!modal)toast(ciphers(),7000)},300)
  if(mode==='preview'){hud();view.fit();return}
  if(following()){hud();return}
  if(!newer())near()
  hud();sound('start')
  if(newer())near()
  else if(!g.tick&&innerWidth<=700&&innerHeight>innerWidth){tour=time+2.6;view.survey()} // a phone held upright shows hardly any core: all of it first
  fetchVoice(words()) // what she says at the end is there before it is needed
  if(!read('intro2',false)){
    toast(!keyed?'Tippen: hinfliegen. Finger ziehen: lenken. Zwei Finger: umsehen.':
      'Klicken oder Pfeiltasten: fliegen. Leertaste oder Rechtsklick: tarnen. Mit der Maus ziehen: umsehen.',7000)
    store('intro2',true)
  }
  greet()
}
const idea=['Wachen & Strom','Schalter & Tore','PIN-Rätsel & Schleusen','Vier Kerne, freie Reihenfolge','Brücken unter Strom','Käfig mit drei Toren','Ein Schlüssel, zwei gelbe Tore','Ohne Tarnung zurück','Kerne im Rücken der Wachen','Wachen an der Ladestation','Eine Wache im Weg','Zwei Drohnen, Strom im Gang','Eine ruft, eine stiehlt','Ein Lüfter im Flur','Wachen hinter Glas','Ein Schlüssel im Rohr','Zwei Hebel zugleich','Ein großer Kern','Ein großer Kern, zwei Drohnen','Der große Kern soll nach Hause']
const called=i=>version(i).name.replace(/\Bschl/,'\u00adschl')
const about=i=>version(i).name+(chosen(i)?', schwere Fassung':': '+idea[i])+(read(chosen(i)?'schwer'+i:'won'+i,false)&&(chosen(i)||!read('nurschwer'+i,false))?', geschafft':'')
function toggle(i){ // the switch on a tile: only the choice changes, and the tile shows it
  store('fassung'+i,1-chosen(i))
  const go=$('.map [data-id=mission-'+i+']'),strip=$('.map [data-id=fassung-'+i+']')
  strip.setAttribute('aria-checked',!!chosen(i));strip.parentNode.classList.toggle('tough',!!chosen(i))
  go.title=about(i);go.querySelector('span').textContent=called(i)
}
function options(){ // everything on one screen: a tile per mission, between them the films at their place in the story
  const last=reached()
  const reel=(id,label='')=>{
    const missed=read('skipped.'+id,false)
    return btn('see-'+id,'film',films[id].title+(missed?' nachholen (übersprungen)':' ansehen'),label,missed?'reel missed':'reel')
  }
  // The credits stand beside the bonus, two buttons in one place would make the row too high for a phone.
  // Where no film has its place there may be a short moment, open as soon as the mission after it is.
  // A film that is not open yet looks like no film at all. In an old save a mission in between may never have been won:
  // there the film that was seen on the way counts.
  const link=k=>{
    const list=Object.entries(films).filter(([id,f])=>id!=='abspann'&&f.after===k&&(read('won'+k,false)||k<last&&read(id,false)))
    const short=!list.length&&moments[k+1]&&k<last&&!Object.values(films).some(f=>f.after===k)?btn('glimpse-'+(k+1),'image',titled(k+1)+' ansehen','','reel glance'):''
    return '<span class="link">'+(list.map(([id])=>reel(id)).join('')||short||'<i aria-hidden="true">'+icon('chevron-right')+'</i>')+'</span>'
  }
  show('missions','Missionen','<div class="first">'+reel('film','Vorspann')+'</div><div class="map">'+missions.slice(0,OPEN).map((m,i)=>{
    const shut=i>last,won=read('won'+i,false),two=harder[i]&&!shut,look='tile'+(i===last&&!won?' next':won?' won':'')
    const go=cls=>'<button data-id="mission-'+i+'"'+cls+(shut?' disabled title="Noch verschlossen"':' title="'+esc(about(i))+'"')+'><b>'+pad(i+1)+'</b><span>'+(shut?icon('lock-keyhole'):called(i))+'</span>'+
      (won&&!(harder[i]&&read('nurschwer'+i,false))?'<em>'+icon('check')+'</em>':'')+'</button>'
    return '<div>'+(two?'<div class="'+look+' two'+(chosen(i)?' tough':'')+'">'+go(' class="go"')+
      '<button data-id="fassung-'+i+'" class="strip" role="switch" aria-checked="'+!!chosen(i)+'" aria-label="Mission '+(i+1)+' schwer'+(read('schwer'+i,false)?', geschafft':'')+'"><i></i>schwer'+(read('schwer'+i,false)?icon('check'):'')+'</button></div>':go(' class="'+look+'"'))+
      (i<OPEN-1||films&&Object.values(films).some(f=>f.after===i)?link(i):'')+'</div>'
  }).join('')+(finished()?'<div>'+(read('won'+(OPEN-1),false)?'<span class="link">'+reel('abspann')+'</span>':'')+'<button data-id="encore" class="tile extra"><b>+'+zugabe.filter((z,i)=>released(i)).length+'</b><span>Zugabe</span></button></div>':'')+'</div><div class="aside">'+btn('load','link','Code laden','Code laden','clean')+btn('saving','save','Spielstand mitnehmen','Spielstand','clean')+btn('editor','pencil-ruler','Level bauen','Level bauen','clean')+'</div>')
}
// After the last mission: maps that were cut out of the game, see zugabe.js. The first ones are open, the others come later; the address
// ?zugabe opens all of them for trying out.
const finished=()=>read('won'+(OPEN-1),false)||/[?&]zugabe\b/.test(location.search)
const released=i=>i<OUT||read(zugabe[i].key,false)||/[?&]zugabe\b/.test(location.search)
function encore(){
  show('encore','Zugabe','<p>Diese Missionen haben es nicht ins Spiel geschafft. Vera weiß, warum.'+(zugabe.every((z,i)=>released(i))?'':' Weitere folgen.')+'</p><div class="map plain">'+zugabe.map((z,i)=>{
    const won=read(z.key,false),shut=!released(i)
    return '<div><button data-id="zug-'+i+'" class="tile'+(won?' won':'')+'"'+(shut?' disabled title="Kommt später"':'')+'><b>'+(i+1)+'</b><span>'+(shut?icon('lock-keyhole'):esc(z.name))+'</span>'+(won?'<em>'+icon('check')+'</em>':'')+'</button></div>'
  }).join('')+'</div><div class="aside">'+btn('missions','arrow-left','Alle Missionen','Alle Missionen','clean')+'</div>')
}
function listRuns(){
  show('replays','Meine Flüge',(replays.length?'<p>Tippe auf einen Flug, dann siehst du ihn noch einmal.</p>':'')+'<div class="stack">'+(replays.length?replays.map((r,i)=>
    '<button class="option" data-id="run-'+i+'">'+icon('play')+'<span class="details">'+esc(r.level.name)+'<small>'+clock(r.ticks)+' · '+(r.won?'Geschafft':'Nicht geschafft')+' · '+new Date(r.date).toLocaleDateString('de-DE')+'</small></span>'+icon('chevron-right')+'</button>').join(''):
    '<p>Hier kannst du dir deine letzten zwölf Flüge noch einmal ansehen. Noch ist keiner da.</p>')+
    '<p>Hat dir jemand ein Level oder einen Flug geschickt?</p>'+btn('load','link','Code laden','Code laden')+'</div>')
}
const built='<span>Gebaut von Claude, einer KI von Anthropic.</span>'+(location.protocol==='file:'?'':' <span><a href="impressum.html" target="_blank" rel="noopener">Impressum</a> <a href="datenschutz.html" target="_blank" rel="noopener">Datenschutz</a></span>')
// What somebody has met: in the missions that were won, and in the level that is on the screen now. The help shows nothing else.
function met(){
  const last=reached(),here=$('#title').hidden&&mode!=='edit'?[level]:[],known=[missions[0],...missions.filter((m,i)=>i<last||read('won'+i,false)),...here]
  const has=t=>known.some(m=>m.rows.join('').includes(t))
  return {has,keys:keyed,back:read('won8',false)||!!(here.length&&g.guards.some(b=>b.back&&b.asleep)),look:known.some(m=>m.kin&&!m.gaze),cold:known.some(m=>m.cold),gaze:read('f16',false)||read('won16',false),single:here.length?number(level)>14||!!goal(level):last>14,two:read('zwei',false)||read('won10',false)||!!(here.length&&g.other),broken:mode!=='play'?'':level.cloak===false||g.cape&&!g.cape.found?mislaid()?'verlegt':'kaputt':g.cape?'reif':'',next:last+1,
    call:read('angerufen',false)||missions.some((m,i)=>failed(i)||read('angebot'+i,false)),hard:+(Object.keys(harder).filter(i=>i<=last).at(-1)??-1)+1}
}
function subject(){ // during a mission the help opens at what the drone stands in front of
  if(mode==='edit')return ['zuzweit','bauen']
  if(mode!=='play')return []
  const what={T:'strom',A:'schalter',D:'schalter',L:'koeder',N:'pin',P:'pin',F:'schluessel',k:'schluessel',G:'schluessel','<':'luefter',Y:g.gaze?'blick':'glas',O:'rohr',I:'rohr',V:'rohr',h:'hebel',M:'gross',U:'gross',Q:'klappe'},look=level.kin&&!g.gaze,{x,y}=g.player
  const near=g.objects.filter(o=>what[o.t]&&Math.hypot(o.x-x,o.y-y)<2.3).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]
  return g.wary>0||g.alarm?['verstecken','entdeckt']:near?['raum',near.t==='L'&&look?'nachsehen':what[near.t]]:[]
}
function help(){
  show('help','Spielhilfe',`<div class="help"></div><div class="credits"><p>Idee und Spielleitung: Dominik Herrmann. ${built}</p><details><summary>Version ${V}</summary>Stimme: Qwen3-TTS · Musik mit MuseScore General und VSCO 2 · Chor aus <a href="https://doi.org/10.5281/zenodo.1442513" target="_blank" rel="noopener">VocalSet</a> von Julia Wilkins, Prem Seetharaman, Alison Wahl und Bryan Pardo (<a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>), bearbeitet · Klang: OpenAI Astra 6.3 · Geräusche: OpenAI Sound, SFX Kit und Freesound (CC0) · Icons von Lucide · Barlow und IBM Plex Mono</details></div>`)
  guide($('.help'),met(),icon,subject())
}
function share(payload){
  const code=encode(payload)
  if(code.length>64000){
    show('long','Replay zu lang','<p>Dieser Flug hat zu lange gedauert, um ihn zu verschicken. Ansehen kannst du ihn trotzdem.</p>')
    return
  }
  const web=location.protocol!=='file:',then=payload.moves?'dann kann sich jemand anderes diesen Flug ansehen.':'dann kann jemand anderes dieses Level spielen.'
  const text='<textarea readonly id="code" aria-label="Spielcode">'+code+'</textarea>',send=label=>navigator.share?btn('send','send',label,label,web?'primary':''):''
  show('share',payload.moves?'Replay teilen':'Level teilen',web?
    '<p>Schick den Link weiter, '+then+'</p><div class="stack">'+send('Link teilen …')+btn('url','link','Link kopieren','Link kopieren',navigator.share?'':'primary')+'</div><p id="feedback"></p>'+
      '<div class="stack spare"><p>Klappt der Link nicht, nimm den Code. Er wird im Spiel unter „Code laden“ eingefügt.</p>'+text+btn('copy','copy','Code kopieren','Code kopieren','clean small')+'</div>':
    '<p>Schick den Code weiter, '+then+' Er wird im Spiel unter „Code laden“ eingefügt.</p><div class="stack">'+text+btn('copy','copy','Code kopieren','Code kopieren','primary')+send('Teilen …')+'</div><p id="feedback"></p>')
}
function load(){
  show('load','Code laden','<p>Ein Code ist ein Text, in dem ein Level, ein Replay oder ein Spielstand steckt. Hast du einen bekommen, füge ihn hier ein.</p><div class="stack"><textarea id="code" aria-label="Spielcode" placeholder="Code oder Link"></textarea><div class="error"></div>'+btn('import','download','Öffnen','Öffnen','primary')+'</div>')
  $('#code').focus()
}
// The home screen app and every other device have a storage of their own: how far somebody is goes there as a code.
function adopt(code){ // only adds, nothing that was won here is lost
  for(const k of unpack(code))store(k,true)
  setup('preview',suited(missions[reached()]));welcome(true);toast('Spielstand übernommen.')
}
function saving(){
  const code=standing()
  show('save','Spielstand mitnehmen',(code?'<p>Dein Spielstand ist nur auf diesem Gerät gespeichert. Mit diesem Code spielst du auf einem anderen weiter. Du kannst ihn kopieren oder abtippen.</p><div class="stack"><input id="code" class="save" readonly aria-label="Dein Spielstand" value="'+code+'"><div class="row">'+
    btn('copy','copy','Code kopieren','Code kopieren','primary')+(location.protocol==='file:'?'':btn('url','link','Link kopieren','Link kopieren'))+(navigator.share?btn('send','send','Teilen','Teilen …'):'')+'</div>'+(reached()?btn('card','download','Als Bild sichern','Als Bild sichern'):'')+'<p id="feedback"></p></div>':'<p>Schaffe zuerst eine Mission, dann steht hier ein Code für deinen Spielstand.</p>')+
    '<h3>Von einem anderen Gerät</h3><div class="stack"><input id="other" class="save" aria-label="Code vom anderen Gerät" placeholder="STAND-…" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"><div class="error"></div>'+btn('adopt','download','Einlesen','Einlesen')+'<small>Was du hier schon geschafft hast, bleibt erhalten. Selbst gebaute Level und Replays sind nicht dabei.</small></div>')
}
function install(){
  show('home','Ohne Safari spielen','<p>'+(phone?'Safari auf dem iPhone kennt keinen Vollbildmodus für Webseiten.':'In Safari beendet schnelles Wischen nach unten das Vollbild. Das kann das Spiel nicht verhindern.')+' Vom Home-Bildschirm aus startet es ohne Safari:</p><p>1. Tippe in Safari auf „Teilen“.<br>2. Wähle „Zum Home-Bildschirm“.<br>3. Öffne Einheit Eins dort.</p>'+
    (!standing()?'':'<p>Dort beginnt ein eigener Spielstand. Mit diesem Code nimmst du deinen mit:</p><div class="stack"><textarea id="code" readonly hidden aria-label="Spielstand">'+standing()+'</textarea>'+btn('stand','copy','Spielstand kopieren','Spielstand kopieren')+'<small id="feedback"></small></div>'))
}
function openPayload(obj){
  if(obj.moves){testing=false;record=obj;setup('replay',obj.level)}
  else setup('preview',obj.level)
}
function edit(){
  const draft=read('draft',null)
  if(draft&&JSON.stringify(draft)!==JSON.stringify(level)&&!testing){
    show('draft','Level bauen','<div class="stack">'+btn('draft','hammer','An deinem Level weiterbauen','An deinem Level weiterbauen')+'<small>'+esc(draft.name)+'</small>'+btn('current','pencil-ruler','Eine Kopie umbauen','Kopie von „'+esc(level.name)+'“ umbauen')+'<small>Dein eigenes Level geht dabei verloren, sobald du etwas änderst.</small>'+btn('new','file-plus-2','Neu','Neues Level')+'</div>')
  }else openEditor(level)
}
function openEditor(l){
  editor=new Editor(l)
  setup('edit',editor.level)
  if(number(l)>=0)toast('Das ist eine Kopie der Mission. Bau sie um, wie du willst.')
}
function refresh(quick=false){
  level=editor.level;g=create(level)
  dirty=quick?'quick':'fine'
  store('draft',level)
  status()
}
function configure(fresh){
  const l=editor?.level||level
  show(fresh?'new':'config',fresh?'Neues Level':'Größe und PIN',
    '<div class="stack"><div class="row"><label>Breite<input id="w" type="number" min="5" max="24" value="'+(fresh?11:l.rows[0].length)+'"></label><label>Höhe<input id="h" type="number" min="5" max="24" value="'+(fresh?11:l.rows.length)+'"></label></div>'+
    '<label>PIN für alle Zahlentore<input id="pass" type="text" inputmode="numeric" maxlength="3" value="'+esc(l.pin||'417')+'"></label><small>'+(fresh?'Das Level, an dem du zuletzt gebaut hast, geht dabei verloren.':'Beim Verkleinern entfallen Felder am rechten und unteren Rand.')+'</small><div class="error"></div>'+btn('apply','check','Übernehmen','Übernehmen','primary')+'</div>')
}
// What the sign says under the drone that is flown. The digits are only to be seen there, never at the gate: they have to be remembered
// (asked for). Whoever forgot them flies back: the sign tells them again, and as long as she stays. Only Vera's first call names them anywhere.
// At a single sign they stand the wrong way round, that is its riddle.
function ciphers(){
  const kind=digits(level),d=g.pin.split('')
  if(kind==='held')return 'Die Ziffern leuchten, solange hier jemand steht.'
  if(kind!=='each')return d.reverse().join(' · ')+'  – lies sie rückwärts'
  const here=g.objects.filter(o=>o.t==='N').findIndex(o=>o.x===Math.round(g.player.x)&&o.y===Math.round(g.player.y))
  return d.map((n,i)=>i===here?n:'_').join(' · ')+'\u2003'+(g.note?'Das sind alle drei.':g.known.size===1?'Zwei fehlen noch.':'Eine fehlt noch.')
}
function unknown(){ // nobody can type what only Vera knows
  action(g,'pin','');sound('nein',{volume:.5})
  toast(g.note?'Das Tor will drei Ziffern. Vera hat sie.':'Das Tor will drei Ziffern. Flieg zum violetten Zeichen.')
}
function askPin(){
  pin='';$('#toast .hint')?.remove() // it may still show the digits
  const kind=digits(level),text=kind==='held'?glowing(g)?'Die andere steht am Zeichen, die Ziffern leuchten. Tippe sie ein.':'Die Ziffern sind dunkel. Sie leuchten nur, solange eine Drohne auf dem violetten Zeichen steht.':
    kind==='each'?g.note?'Tippe die drei Ziffern ein. Die Punkte am Zeichen sagen, wohin jede gehört.':g.known.size?'Es fehlen noch Ziffern.':'Die Ziffern liegen bei den violetten Zeichen.':
    g.note?'Tippe die drei Ziffern ein, die letzte zuerst.':'Den Hinweis findest du beim violetten Fragezeichen.'
  show('pin','PIN eingeben','<p>'+text+'</p><div class="pin">_ _ _</div><div class="digits">'+
    [...'123456789','del','0','ok'].map(d=>btn('digit-'+d,d==='del'?'arrow-left':d==='ok'?'check':null,d,d.length===1?d:'',d==='ok'?'primary':'')).join('')+'</div><p class="error"></p>')
}
function digit(d){
  if(d==='ok'){
    if(digits(level)==='held'&&!glowing(g)){$('.error').textContent='Solange die Ziffern dunkel sind, nimmt das Tor nichts an.';pin='';sound('nein')}
    else if(pin===g.pin){action(g,'pin',pin);hide()}
    else{$('.error').textContent='Falsche PIN. '+(digits(level)==='each'?'Die Zeichen zeigen':'Das Zeichen zeigt')+' die Ziffern noch einmal.';pin='';sound('nein')}
  }else if(d==='del')pin=pin.slice(0,-1)
  else if(pin.length<3)pin+=d
  $('.pin').textContent=pin.padEnd(3,'_').split('').join(' ')
}
// How large a success is celebrated: the very first mission and hard levels get everything.
// Of the missions only the first and the third: whoever is always praised that way stops listening.
// Two harder versions get it as well, at the first win. Decided once per attempt, before the win is stored.
const great=()=>g.great??=(n=>goal(level)?false:n<0?g.guards.length>3||g.total>4||g.tick>60*60:[0,2].includes(n)||[3,9].includes(n)&&harder[n]===level&&!read('schwer'+n,false))(number(level))
const praise=()=>great()?'Voller Erfolg':'Bravo'
const WORDS=['s0','s1','s2','s4','s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','s15','s16','s17','s18','s19','s20'] // what Vera says after each mission, s3 after a level from somebody else
const words=()=>bonus()>=0?'zs'+bonus():fitting(WORDS[number(level)]||'s3',level)
const tune=()=>{const p=piece(level);return p&&g?{piece:p,state:mood(g)}:null} // the music of this mission, see stimmung.js
// What comes after this mission is fetched on the way home, on a bad line from the first core on: the film or the moment, then the
// pictures, her voice and the music of the next mission.
function soon(k){
  if(k<1||testing||unreached(k-1))return
  if(due(k))prepare(due(k));else prepareMoment(k)
  if(k>=OPEN||thrifty())return
  const l=suited(missions[k])
  view.ahead(l);fetchVoice(upcoming(l),5);prepareMusic(piece(l))
}
// The level is only shown once all is there that it cannot be without, above all its guards. Until then nothing moves. What is missing
// is said after a quarter of a second, and when it cannot be had there is a button.
let since0=0,said0=''
function absent(now){
  const part=view.here,yes=part<1&&$('#title').hidden&&!between,box=$('#load')
  document.body.classList.toggle('absent',yes)
  if(!yes)since0=0;else since0||=now
  const what=!yes||now-since0<250||modal?'':view.lost?'lost':'Die Karte wird geladen · '+Math.round(part*100)+' %'
  if(what!==said0){
    said0=what
    box.hidden=!what
    if(what==='lost')box.innerHTML='<span>Keine Verbindung. Die Karte ist noch nicht ganz da.</span>'+btn('again-map','rotate-ccw','Noch einmal versuchen','Noch einmal versuchen')
    else if(what){if(!box.querySelector('i'))box.innerHTML='<i></i><span></span>';box.lastChild.textContent=what}
    else box.innerHTML=''
  }
  return yes
}
window.addEventListener('online',()=>{if(view.lost)view.again()})
function cheer(){
  view.hint=null;talk=0;gist=[]
  const size=great()?3:2,k=number(level)
  glory={t:0,size,end:size>2?5.4:3,id:words()}
  said=''
  const box=$('#glory');box.className=size>2?'big':'';box.innerHTML=''
  document.body.classList.add('cheering')
  soon(k+1)
  if(goal(level))sound('riegel')
  if(!goal(level)||k>=0||bonus()>=0)fetchVoice(glory.id)
  glory.still=k>14 // from there on Vera has nothing to celebrate: no fanfare, no light running through the floor
  if(level===missions[19]&&audioEnabled()&&scored())Object.assign(glory,{long:true,...paced(2)})
  view.cheer(glory);if(!glory.still&&!scored())sound(size>2?'triumph':'triumph2');sound('sieg',{volume:glory.still?.8:.55})
}
// The last mission ends with a piece of its own (m20sieg): a violin alone, the orchestra after 11.4 seconds, the last chord after
// 25.7. The picture goes with it. It begins on a beat, so what counts is when it really began (`shift`, seconds after the win).
const paced=shift=>({end:shift+11.4,say:shift+26.3,over:shift+31})
function celebrate(dt){
  glory.t+=dt
  if(glory.long){const s=begun('m20sieg');if(s>0)Object.assign(glory,paced(glory.t-s))}
  view.cheer(glory)
  const box=$('#glory')
  if(glory.t>=glory.end&&!box.innerHTML)
    box.innerHTML='<h2 aria-label="'+praise()+'">'+praise().toUpperCase().split(' ').map(w=>'<span>'+[...w].map(l=>'<i>'+l+'</i>').join('')+'</span>').join(' ')+'</h2>'
  if(glory.long)box.classList.toggle('gone',glory.t>glory.end+4)
  if(glory.t>(glory.long?glory.say:glory.end+1.4))comment(glory.id)
  if(glory.t>(glory.long?glory.over:glory.end+(glory.size>2?3:2.3))){uncheer();finish()}
}
function comment(id){
  if(said||goal(level)&&number(level)<0&&bonus()<0)return // she says nothing in a trial level
  const {lines,cut}=texts.find(b=>b.id===id)
  said=lines.slice(0,cut).map(l=>l.text).join(' ');speak(id,0,true,lines[cut]?.at)
} // once, also for those who tap the cheering away
function uncheer(){
  glory=null;view.cheer(null)
  $('#glory').innerHTML='';document.body.classList.remove('cheering')
}
// A tap or a key shortens it: first straight to the word, which always gets its time, then on to the dialog. The dialog comes a moment later, so that the same tap does not press a button there.
for(const kind of ['pointerdown','keydown'])window.addEventListener(kind,e=>{
  if(!glory)return
  e.stopPropagation();e.preventDefault()
  if(glory.t<glory.end){if(glory.t>.9){glory.t=glory.end;glory.long=false}}
  else if(glory.long&&glory.t>glory.end+1.2){glory.long=false;glory.t=glory.end+3}
  else if(glory.t>glory.end+1.2)glory.t=Math.max(glory.t,glory.end+3)
},true)
// The moment of being caught: the picture stands, one sees which guard it was and which drone. No time runs in the
// simulation. A tap or a key shortens it, and R or the button for a restart goes on at once.
function stand(){
  const trap=g.result==='trap'
  push=[];input.stop();release()
  hold={t:0,from:last,at:time,trap,drone:(trap?g.struck:g.watched)||g.player,guard:trap?null:g.seer}
  view.freeze(hold);hold.end=hold.to?.9:.7
  document.body.classList.add('caught')
}
function reveal(){hold=null;deaf=performance.now()+350;finish()}
for(const kind of ['pointerdown','keydown','click'])window.addEventListener(kind,e=>{
  if(!hold&&(kind!=='click'||performance.now()>deaf)||e.ctrlKey||e.metaKey||e.altKey)return
  e.stopPropagation();e.preventDefault()
  if(kind==='click'||e.repeat)return // the tap that shortened it must not press what appears under the finger
  if(mode==='play'&&(e.key?.toLowerCase()==='r'||e.target.closest?.('[data-id=restart]'))){reveal();play(true)}
  else hold.end=Math.min(hold.end,Math.max(.35,hold.t+.08)) // whoever taps all the time still sees it
},true)
// What went wrong, in one or two sentences that are true in every mission. The waiting drone is the one not flown now.
function caughtHint(){
  if(g.cape&&g.cloak&&!unseen(g)&&g.watched===g.player&&!g.contact)return 'Der Reif zeigt deinen Umriss. Nah am großen Kern hält die Tarnung.'
  if(goal(level)==='bolt'&&g.noise&&!g.contact)return 'Es klappert noch. Alle Wachen sehen dorthin.'
  if(goal(level)==='bolt'&&!g.contact)return 'Im Rohr war es still. Die Wachen haben sich umgesehen.' // no waiting helps there
  if(goal(level)==='levers'&&!g.contact)return (g.other&&g.watched===g.other.drone?'Eine Wache sah die wartende Drohne.':'Eine Wache sah dich.')+' Sie hatte gerade nichts anderes im Blick.'
  if(g.core&&!level.frost&&g.core.at===null&&!g.contact&&g.core.by===g.watched)return 'Alle Wachen in der Nähe sehen zum großen Kern. Wer ihn trägt, braucht eine Wand davor.'
  if(g.core&&!level.frost&&g.core.at===null&&!g.contact)return 'Zum großen Kern sehen nur die Wachen in seiner Nähe. Alle anderen sehen sich um.'
  if(!g.contact&&g.seer&&g.watched&&(g.fans||g.core)){ // no waiting helps before a clear pane, nor where the big core holds a gate open
    const who=g.other&&g.watched===g.other.drone?'die wartende Drohne':'dich',on=t=>{for(let i=1;i<40;i++)if(at(level,Math.round(g.seer.cx+(g.watched.x-g.seer.cx)*i/40),Math.round(g.seer.cy+(g.watched.y-g.seer.cy)*i/40))===t)return true}
    if(on('Y'))return 'Eine Wache sah '+who+' durch das Glas. Solange es klar ist, hilft kein Warten.'
    if(g.core)return on('G')?'Eine Wache sah '+who+' durch ein offenes Tor. Sieh nach, was es offen hält.':'Eine Wache sah '+who+'. Warten allein hilft hier nicht.'
  }
  const gate=[...g.cables].some(([a,k])=>g.plugged.has(k)&&at(level,a%32,a>>5)==='G')?' Und sieh nach, welches Tor offen steht: Wachen sehen hindurch.':'' // never as the cause: a patrol may have stood in the same hall
  if(g.other&&g.watched===g.other.drone)return g.contact?'Eine Wache kam zu nah an die wartende Drohne. Lass sie dort warten, wo keine Wache vorbeikommt.':
    'Die wartende Drohne stand im Licht. Bring sie in Deckung, bevor du umschaltest.'+gate
  if(g.contact)return g.cloak?'So nah erkennt dich eine Wache auch mit Tarnung. Halte Abstand.':'Du warst zu nah an einer Wache. Halte Abstand.'
  if(g.seer?.stare)return 'Diese Wache sieht nicht weg. Warten allein hilft hier nicht.'+gate
  return 'Warte in Deckung, bis der Sichtkegel vorbei ist.'+(gate||(level.backs?' Hinter einer Wache bist du sicher, bis sie sich dreht.':g.charge?' Oder tarne dich, bevor er kommt.':''))
}
let ended=0 // when the dialog at the end appeared
function finish(){
  const win=g.result==='win',r=mode==='replay',num=number(level)
  if(!r&&!g.stored){
    flown()
    g.stored=true
    record={level,moves:g.log,ticks:g.tick,rules:g.rules}
    if(!testing&&probe()<0){
      replays=[{...record,won:win,date:Date.now()},...replays].slice(0,12)
      store('runs',replays)
      if(num>=0)learn(num,win)
      if(win&&bonus()>=0)store(zugabe[bonus()].key,true)
      if(win&&num>=0){
        great()
        const hard=harder[num]===level
        if(hard?!read('won'+num,false):read('nurschwer'+num,false))store('nurschwer'+num,hard) // the normal version has a mark of its own
        if(!unreached(num))store('won'+num,true)
        if(hard)store('schwer'+num,true)
      }
    }
  }
  if(win&&!g.cheered){g.cheered=true;cheer();return}
  if(win)comment(words())
  ended=performance.now()
  const outcome=win?praise():g.result==='caught'?'Entdeckt':g.result==='trap'?'Kurzschluss':''
  const context=r&&outcome?'Replay · '+level.name:testing?'Testlauf':level.name
  show('end',outcome||'Replay beendet',
    '<p>'+esc(context)+'<br>'+clock(g.tick)+(goal(level)?'':' · '+g.taken.size+' / '+g.total+' Kerne')+(harder[num]===level?' · <b class="hard">Schwere Fassung</b>':'')+'</p>'+
    (win&&goal(level)&&num<0&&bonus()<0?'<p>'+({hatch:'Der große Kern ist in der Luke.',home:'Der große Kern steckt.',gate:'Das Tor ist offen.'}[goal(level)]||'Der Riegel ist offen.')+'</p>':win?'<p class="said">Vera: „'+(said||briefingText(words()))+'“</p>':g.result==='trap'?'<p>'+(g.struck&&g.cables.has(Math.round(g.struck.y)*32+Math.round(g.struck.x))?'Der Boden stand unter Strom. Sieh nach, was ihn einschaltet.':'Flieg hinüber, solange die Felder grau sind.')+'</p>':g.result==='caught'?'<p>'+caughtHint()+'</p>':'')+
    '<div class="stack'+(bonus()>=0||!win&&speaks()?' duo':'')+'">'+(testing?btn('back','pencil-ruler','Zurück zum Bauen','Zurück zum Bauen','primary'):
      win&&num>=0&&num<OPEN-1&&!r?btn('mission-'+(num+1),'chevron-right','Weiter','Nächste Mission','primary'):win&&!r&&proben[probe()+1]&&probe()>=0?btn('probe-'+(probe()+1),'chevron-right','Weiter','Nächste Probe','primary'):win&&num===OPEN-1&&!r&&due(num+1)?btn('see-'+due(num+1),'film','Weiter','Weiter','primary'):win&&num===OPEN-1&&!r&&finished()?btn('encore','chevron-right','Zugabe','Zugabe','primary'):win&&!r&&zugabe[bonus()+1]&&bonus()>=0&&released(bonus()+1)?btn('zug-'+(bonus()+1),'chevron-right','Weiter','Nächste Zugabe','primary'):'')+
      btn('retry','rotate-ccw','Nochmal spielen','Nochmal spielen',win?'':'primary')+(!win&&speaks()?'<button data-id="'+(waiting()||given().length?'brief':'rebrief')+'">'+eye+'<span>'+(waiting()||given().length?'Vera anrufen':'Briefing nochmal')+'</span></button>':'')+ // without a hint her menu would be a dead end
      (win&&!r&&!testing&&harder[num]&&harder[num]!==level?btn('hard-'+num,'crosshair','Schwere Fassung spielen','Schwere Fassung spielen'):win&&!r&&!testing&&harder[num]===level?btn('norm-'+num,'crosshair','Normale Fassung spielen','Normale Fassung spielen'):'')+
      (probe()>=0?btn('watch','clapperboard','Replay ansehen','Replay ansehen'):bonus()>=0?btn('encore','arrow-left','Alle Zugaben','Alle Zugaben')+'<div class="aside">'+btn('watch','clapperboard','Replay ansehen','Replay ansehen','clean small')+'</div>':num>=0?btn('home','arrow-left','Übersicht','Zur Übersicht')+'<div class="aside">'+btn('watch','clapperboard','Replay ansehen','Replay ansehen','clean small')+btn('shareRun','share-2','Replay teilen','Replay teilen','clean small')+'</div>':
        btn('watch','clapperboard','Replay ansehen','Replay ansehen')+btn('shareRun','share-2','Replay teilen','Replay teilen')+btn('home','arrow-left','Übersicht','Zur Übersicht'))+'</div>',false)
}
function pause(fell=false){
  paused=fell
  const flies=mode==='play'&&!testing,own=flies&&harder[number(level)]===level&&(tips().given>1||stuck.all>180) // whoever is stuck there may have the other one
  show('pause',mode==='replay'?'Replay pausiert':testing?'Testlauf pausiert':'Pause',
    '<p class="of">'+esc(level.name)+'</p>'+(fell?'<p>Safari beendet das Vollbild, sobald man schnell nach unten wischt.</p>':'')+'<div class="stack duo">'+
    (fell?btn('again','maximize','Weiter im Vollbild','Weiter im Vollbild','primary')+btn('install','download','Ohne Safari spielen','So passiert das nie wieder'):'')+btn('close','play','Weiter',fell?'Weiter ohne Vollbild':'Weiter',fell?'':'primary')+
    (flies&&speaks()&&!briefing?'<button data-id="brief">'+eye+'<span>Vera anrufen</span></button>':'')+btn('restart','rotate-ccw','Neustart','Neustart')+(porch===level?btn('anew','rotate-ccw','Ganz von vorn','Ganz von vorn'):'')+(own?btn('norm-'+number(level),'crosshair','Normale Fassung spielen','Normale Fassung spielen'):'')+(testing?btn('back','pencil-ruler','Zurück zum Bauen','Zurück zum Bauen'):'')+btn('home','arrow-left','Übersicht','Zur Übersicht')+'<div class="aside">'+btn('settings','settings','Einstellungen','Einstellungen','clean small')+ton('mute','clean small')+'</div></div>'+(mode==='play'?legend():''))
}
// ---- settings. How loud things are. Closed, they lead back to where one was, also into the pause.
const usual={musik:75,vera:75,klang:75},laut={...usual,...read('laut',{})}
let paused=false,came=null,quiet=0
const ton=(id,cls)=>btn(id,audioEnabled()?'volume-2':'volume-x',audioEnabled()?'Ton ausschalten':'Ton einschalten',audioEnabled()?'Ton ausschalten':'Ton einschalten',cls)
const tell=()=>btn('senden','share-2','Spielverläufe ohne Namen senden','Spielverläufe senden: '+(sending()?'an':'aus'),'clean small')
const amount={auto:'automatisch',alle:'alle',wenige:'wenige'}
const effects=()=>btn('effekte','wind','Effekte: automatisch, alle oder wenige','Effekte: '+amount[takt.choice]+(takt.choice==='auto'&&takt.step?' (reduziert)':''),'clean small')
function settings(again=false){
  if(!again)came=modal==='pause'?()=>pause(paused):null
  hush();fetchVoice('0a')
  const slider=(k,label)=>'<label>'+label+'<input type="range" min="0" max="100" data-laut="'+k+'" value="'+laut[k]+'" style="--v:'+laut[k]/100+'"></label>'
  const tile=(id,k,name,text,on)=>'<button data-id="'+id+'" class="pick" role="radio" aria-checked="'+on+'">'+icon(k)+'<b>'+name+'</b><small>'+text+'</small></button>'
  show('settings','Einstellungen','<div class="wishes"><div>'+slider('musik','Musik')+slider('vera','Vera')+slider('klang','Geräusche')+ton('sound')+'</div>'+
    '<div>'+
    '<div class="aside">'+effects()+(where()?tell():'')+btn('usual','rotate-ccw','Zurücksetzen','Zurücksetzen','clean small')+'</div></div></div>')
}
function hearing(yes){ // sound on or off
  enable(yes);store('sound',yes)
  if(yes){unlock();if(!$('#title').hidden)firstPiece()}
  if(modal==='settings')$('dialog [data-id=sound]').outerHTML=ton('sound')
}
dialog.addEventListener('input',e=>{
  const k=e.target.dataset.laut
  if(!k)return
  laut[k]=+e.target.value;e.target.style.setProperty('--v',laut[k]/100)
  store('laut',laut);loudness(laut)
  if(!audioEnabled())hearing(true) // whoever moves it wants to hear something
  if(k==='vera'&&!speaking())speak('0a',.25,true,2.5)
  if(k==='klang'&&performance.now()>quiet){quiet=performance.now()+450;sound('schalter')}
})
document.addEventListener('click',async e=>{
  const id=e.target.closest('button')?.dataset.id
  if(!id&&e.target.closest('.vera')&&briefing&&!modal)leaf()
  if(!id)return
  // Whoever still taps from the cheering does not end up in the mission just won or in a replay: only the way on works at once.
  if(modal==='end'&&g.result==='win'&&performance.now()-ended<800&&!e.target.closest('.primary'))return
  unlock(id==='wake')
  if(/^(settings|missions|replays|editor|help|pause|brief)$/.test(id))sound('auf')
  else if(/^(close|home|leave|title)$/.test(id))sound('zu')
  else if(/^(mission|hard|norm|run)-/.test(id))sound('wahl')
  else if(!/^(wake|start|skip|dial-.|fassung-.+|test|retry|cloak|ok)$/.test(id))sound(id.startsWith('digit-')?'taste':'click')
  if(/^(mission|hard|norm)-/.test(id)){
    const n=+id.split('-')[1]
    giveUp()
    if(id[0]!=='m')store('fassung'+n,+(id[0]==='h'))
    setup('preview',suited(missions[n]))
    if(number(level))opening(()=>{}) // a film between two missions comes at once, the opening with the first start
    return
  }
  if(id.startsWith('fassung-'))return toggle(+id.slice(8))
  if(id.startsWith('digit-'))return digit(id.slice(6))
  if(id.startsWith('say-')){rebrief(id.slice(4));return}
  if(id.startsWith('zug-')){trying=false;giveUp();setup('preview',zugabe[+id.slice(4)].level);return}
  if(id.startsWith('probe-')){trying=true;const n=+id.slice(6);history.replaceState(null,'','?probe='+(n+1)+(window.heist?'&test':''));setup('preview',proben[n].level);return}
  if(id.startsWith('run-')){const r=replays[+id.slice(4)],s=JSON.stringify(r.level);return openPayload({...r,level:[...missions,...Object.values(harder),...zugabe.map(z=>z.level)].find(l=>JSON.stringify(l)===s)||r.level})}
  if(id.startsWith('brush-')){
    editor.tool=id.slice(6);if(editor.tool!=='pan')editor.marked=view.marked=null
    panel();return
  }
  if(id.startsWith('glimpse-'))return glimpse(+id.slice(8))
  if(id.startsWith('see-')){if(!cinema(id.slice(4),options))options();return}
  switch(id){
    case 'sound':case 'mute':hearing(!audioEnabled());if(id==='mute')pause(paused);break
    case 'settings':settings();break
    case 'senden':store('senden',!sending());$('dialog [data-id=senden]').outerHTML=tell();if($('#title .beta'))$('#title .beta').outerHTML=beta();break
    case 'effekte':takt.choice={auto:'alle',alle:'wenige',wenige:'auto'}[takt.choice];takt.pause();store('effekte',takt.choice);view.effects(STEPS[takt.step]);$('dialog [data-id=effekte]').outerHTML=effects();break
    case 'usual':Object.assign(takt,{choice:'auto',auto:0,done:false,before:0});store('effekte','auto');store('takt',takt.kept);view.effects(STEPS[0]);Object.assign(laut,usual);store('laut',laut);loudness(laut);hearing(true);settings(true);break
    case 'full':
      if(phone){
        install()
        break
      }
      leaving=!!document.fullscreenElement
      try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
      catch{toast('Vollbild ist hier nicht verfügbar.')}
      break
    case 'install':install();break
    case 'stand':
      try{await navigator.clipboard.writeText(standing());$('#feedback').textContent='Kopiert! Füge ihn dort unter „Code laden“ ein.'}
      catch{$('#code').hidden=false;$('#code').select();$('#feedback').textContent='Das hat nicht geklappt. Der Code ist markiert, kopiere ihn von Hand.'}
      break
    case 'again':
      hide()
      try{await document.documentElement.requestFullscreen()}catch{}
      break
    case 'help':help();break
    case 'missions':options();break
    case 'encore':ending(encore);break
    case 'replays':listRuns();break
    case 'title':setup('preview',suited(missions[reached()]));welcome(true);break
    case 'wake':$('#title').classList.remove('asleep');break
    case 'go':setup('preview',suited(missions[reached()]));play();break
    case 'home':giveUp();setup('preview',mode==='edit'?missions[0]:level);break
    case 'leave':setup('preview',validate(level)?missions[0]:structuredClone(level));break
    case 'close':dismiss();break
    case 'in':view.zoom(1.25);break
    case 'out':view.zoom(.8);break
    case 'fit':view.fit();lenses();break
    case 'ride':ride();break
    case 'start':play();break
    case 'again-map':view.again();break
    case 'skip':begin();break
    case 'dial-#':case 'dial-*':case 'dial-0':case 'dial-1':case 'dial-2':case 'dial-3':case 'dial-4':case 'dial-5':case 'dial-6':case 'dial-7':case 'dial-8':case 'dial-9':call(id[5]);break
    case 'turn':edited(editor.turn(),'drehen');break
    case 'fill':edited(editor.fill(),editor.loaded?'setzen':'weg');break
    case 'delete':edited(editor.remove(),'weg');break
    case 'pause':pause();break
    case 'brief':dial();break
    case 'more':briefing?.stop();briefing=null;hud();again();break
    case 'hint':waiting()==='tipp'?pickUp('tipp'):rebrief(given().at(-1));break
    case 'phone':telephone();break
    case 'rebrief':rebrief();break
    case 'retry':play(true);break
    case 'restart':giveUp();mode==='replay'?setup('replay'):play(true);break
    case 'anew':porch=null;play(true);break
    case 'cloak':cloak();break
    case 'use':if(here()>=0)use(here());break
    case 'swap':swap();break
    case 'watch':setup('replay');break
    case 'speed':speed=speed===4?.5:speed*2;hud();break
    case 'shareRun':share({level:record.level,moves:record.moves,ticks:record.ticks,rules:record.rules??1});break
    case 'share':{
      const err=validate(level)
      if(err)toast(err)
      else share({level})
      break
    }
    case 'copy':case 'url':case 'send':{
      const code=$('#code').value
      const url=location.href.split('#')[0]+'#'+code
      if(id==='send'){
        try{await navigator.share(modal==='share'&&location.protocol!=='file:'?{title:'Einheit Eins',url}:{title:'Einheit Eins',text:code})}catch{}
        break
      }
      try{await navigator.clipboard.writeText(id==='copy'?code:url);$('#feedback').textContent='Kopiert!'}
      catch{$('#code').select();$('#feedback').textContent='Das hat nicht geklappt. Der Code ist markiert, kopiere ihn von Hand.'}
      break
    }
    case 'load':load();break
    case 'saving':saving();break
    case 'card':keepsake();break
    case 'keepCard':keepCard(text=>{if($('#feedback'))$('#feedback').textContent=text});break
    case 'take':adopt(answer());$('#title').classList.remove('asleep');break // this was the first touch
    case 'stay':answer();hide();$('#title').classList.remove('asleep');blank();address();if(due(0))prepare(due(0));break
    case 'adopt':
      try{adopt($('#other').value.trim())}
      catch(err){$('.error').textContent=err.message}
      break
    case 'import':{
      try{
        const code=$('#code').value.trim()
        if(isSave(code))adopt(code)
        else openPayload(decode(code))
      }
      catch(err){$('.error').textContent=err.message}
      break
    }
    case 'editor':if(mode!=='edit')edit();break
    case 'draft':openEditor(read('draft',level));break
    case 'current':openEditor(level);break
    case 'save':toast(store('draft',level)?'Dein Level ist gespeichert.':'Der Speicher ist voll.');break
    case 'undo':case 'redo':editor.undo(id==='undo');editor.marked=view.marked=null;refresh();panel();break
    case 'config':case 'new':configure(id==='new');break
    case 'apply':{
      const w=+$('#w').value,h=+$('#h').value,pin=$('#pass').value
      if(![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=24)||!/^\d{3}$/.test(pin)){
        $('.error').textContent='Größe 5–24, PIN genau drei Ziffern.';break
      }
      if(mode!=='edit')editor=new Editor(level)
      editor.configure(w,h,pin,modal==='new')
      setup('edit',editor.level);store('draft',level);break
    }
    case 'test':{
      const err=validate(level)
      if(err)toast(err)
      else{testing=true;play()}
      break
    }
    case 'back':setup('edit',editor.level);break
  }
})
main.addEventListener('input',e=>{
  if(e.target.id==='name'){
    level.name=e.target.value.trim()||'Mein Level'
    store('draft',level)
  }
})
// -------------------------------------------------- hands on the picture
// Between the turnstiles of mission 7 she does not find the way by herself: a tap on something far away leads to the next fork, and from a
// fork nowhere. Only the hand knows this, the rules and the replays see ordinary orders.
let mazed
function maze(x,y){
  const m=view.props.maze;if(!m||mode!=='play')return false
  const inside=p=>p.x>=m[0]&&p.y>=m[1]&&p.x<=m[2]&&p.y<=m[3],start=g.path[0]||g.player,path=route(g,x,y)
  if(!path||path.length<9||!path.some(inside))return false // what lies near is simply flown to
  const fork=p=>inside(p)&&dirs.filter(([a,b])=>!solid(g,p.x+a,p.y+b)).length>2,stop=path.findIndex(p=>fork(p)&&(p.x!==start.x||p.y!==start.y))
  if(!fork(start)&&(stop<0||stop===path.length-1))return false
  if(mazed!==g||fork(start)){mazed=g;toast('Zwischen den Drehkreuzen musst du den Weg selbst suchen, Stück für Stück.')}
  if(fork(start))return true
  action(g,path[stop].x,path[stop].y);ride();return true
}
function move(x,y){
  const o=g.other?.drone
  if(view.hides(x,y)){refuse('Dort ist noch Nebel.');return}
  if(o&&o.x===x&&o.y===y&&at(level,x,y)!=='E'&&(g.player.x!==x||g.player.y!==y))swap()
  else if(at(level,x,y)==='W'&&!g.awake)wake()
  else if(/[FOVMUKQR]/.test(at(level,x,y)))use(y*32+x)
  else if(maze(x,y))return
  else if(action(g,x,y))ride()
  else if(at(level,x,y)==='D'){
    const tie=g.ties?.has(y*32+x),all=tie?1:shared(g).length,left=shared(g).filter(o=>!g.switches.has(o.y*32+o.x)).length
    toast('Verriegelt. '+(tie?'Diese Tür hat einen eigenen Schalter.':all===1?'Der blaue Schalter öffnet dieses Tor.':left===all?(all===2?'Erst beide':'Erst alle '+all)+' blauen Schalter öffnen dieses Tor.':'Noch '+left+(left===1?' blauer Schalter fehlt.':' blaue Schalter fehlen.')))
    view.locked=time+6;sound('klemmt');gripe('gate')
  }
  else if(at(level,x,y)==='I'){toast(g.plugged.has(g.cables.get(y*32+x))?'Die Klappe ist offen.':'Die Klappe ist zu. Ihr Kabel führt zu einer Fassung.');sound('klemmt')}
  else if(at(level,x,y)==='G'){toast(g.core?'Kein Strom. Folge dem Kabel.':'Kein Strom. Stecke den Schlüssel in die Fassung am Ende des Kabels.');sound('klemmt');gripe('gate')}
  else if(g.empty&&!g.awake)refuse('Kein freier Weg. Im Gang hängt etwas.')
  else refuse('Kein freier Weg','',/[ #B]/.test(at(level,x,y))?'way':'') // what lies behind a gate is reached later, a core most of all: nothing from her that sounds like never
}
const newer=()=>probe()>=0||bonus()>=0||number(level)>12 // trial levels, and the missions that were tried out as such
const whole=()=>newer()&&view.base>.33 // a small one of them is seen whole all the time
function near(){ // the picture a try begins with
  if(newer())view.fit()
  if(!whole())view.follow(view.natural*(!newer()?1:g.post?.76:g.split?.84:1))
  if(newer())lenses()
}
function ride(){ // the camera comes back to the thief
  if(tour){if(view.hint?.until===tour)view.hint=null;tour=0;view.fit()}
  if(whole())return
  if(!view.following){view.follow();lenses()}
}
function free(){ // or it belongs to the player, who looks around
  if(mode==='play'||mode==='replay')lenses()
}
let origin=null,held=null,hinted=false,since=0,rest=0
const input=gestures(canvas,{
  locked:()=>!!modal||!!hold,
  first:unlock,
  tap(x,y,p){
    if(briefing)return leaf()
    if(mode==='edit'){
      if(p.button===2)return edited(editor.paint(view.pick(x,y),true,true),'weg')
      if(editor.tool==='pan')return choose(view.pick(x,y))
      return edited(editor.paint(view.pick(x,y),true),editor.tool==='.'||editor.tool===' '?'weg':'setzen')
    }
    if(mode==='preview')return play()
    if(mode!=='play')return
    if(!p.touch&&(p.button===2||p.ctrl))return cloak() // right click: the one action that lies nowhere in the picture
    if(view.badge&&Math.hypot(x-view.badge[0],y-view.badge[1])<36)return swap() // her face at the edge of the picture
    const q=view.target(x,y)
    if(at(level,q.x,q.y)!==' ')move(q.x,q.y)
    else refuse('Kein freier Weg','','way')
  },
  drag(x,y,p){
    if(briefing)return false
    if(mode==='edit'){
      const q=view.pick(x,y)
      if(p.button===2||editor.paints){
        held={erase:p.button===2,changed:false}
        stroke(q)
        return true
      }
      if(editor.tool==='pan'&&editor.movable(q)){held={from:q};editor.marked=view.marked=q;return true}
      return false
    }
    // A finger anywhere on the glass is a stick. A mouse has the keyboard for that and pans.
    if(mode==='play'&&p.touch){origin={x,y};view.stick={x,y,dir:-1};return true}
    return false
  },
  move(x,y,when){
    if(origin){
      const dx=x-origin.x,dy=y-origin.y,d=Math.hypot(dx,dy)
      if(d>62){origin.x+=dx*(1-62/d);origin.y+=dy*(1-62/d)} // the stick follows a long thumb
      const begins=!push.length
      push=d>17?headings(dx,dy):[]
      rest=0
      view.stick={...origin,dir:push[0]??-1}
      if(begins&&push.length){since=performance.now();ride();walk()}
      return
    }
    view.hover=view.pick(x,y)
    if(held?.from)view.marked=view.hover
    else if(held)stroke(view.hover)
  },
  end(){
    if(held?.from)edited(editor.shift(held.from,view.marked),'setzen')
    else if(held&&dirty)dirty='fine'
    release()
  },
  cancel(){ // a second finger came down: what the first one did was not meant
    if(held?.changed){editor.undo(true);editor.future=[];refresh()}
    release()
  },
  hover(x,y){view.hover=x==null||mode==='replay'||briefing?null:mode==='edit'?view.pick(x,y):view.target(x,y)},
  pan(dx,dy){if(!briefing){view.pan(dx,dy);view.hover=null;free()}},
  pinch(k,x,y,wheel){if(!briefing){view.zoom(k,x,y,wheel);free()}}
})
function release(){
  origin=null;held=null;push=[];view.stick=null
  view.marked=editor&&mode==='edit'?editor.marked:null
}
function stroke(q){
  if(editor.paint(q,!held.changed,held.erase)){
    held.changed=true;refresh(true)
    sound(held.erase||'. '.includes(editor.tool)?'weg':'setzen',{volume:.6})
  }
}
function edited(done,what){
  if(!done)return
  view.marked=editor.marked
  refresh();sound(what);panel()
}
function choose(q){
  const old=editor.marked
  editor.marked=editor.level.rows[q.y]?.[q.x]&&!' .'.includes(at(editor.level,q.x,q.y))&&!(old&&old.x===q.x&&old.y===q.y)?q:null
  view.marked=editor.marked
  sound('click');panel()
}
function panel(){ // rebuilds the tools without losing their scroll position
  const box=$('.palette'),x=box?.scrollLeft||0,y=$('.tools')?.scrollTop||0
  hud()
  $('.palette').scrollLeft=x;$('.tools').scrollTop=y
}
// ---- the keyboard, see tasten.js
const fingers=new Keys(),stepped=new WeakSet() // fields she was sent to by a key
const ahead=()=>g.path[0]||g.player
function vacant(d){ // from the field she is on the way to
  const p=ahead(),x=p.x+dirs[d][0],y=p.y+dirs[d][1]
  if(g.guards.some(b=>b.asleep&&g.tick-b.asleep<200&&Math.hypot(b.cx-x,b.cy-y)<1))return false // it is just falling asleep: watch
  return at(level,x,y)==='W'&&!g.awake?time-asked>3:!solid(g,x,y)||at(level,x,y)==='P'
}
function type(){
  if(mode!=='play'||g.result||!fingers.busy)return
  if(g.path.length>1){
    if(stepped.has(g.path.at(-1))||!fingers.queue.length)return
    action(g,g.path[0].x,g.path[0].y) // a key takes over from a field that was tapped
  }
  const d=fingers.next(g.tick,g.path.length>0,vacant)
  if(d<0)return
  const p=ahead(),x=p.x+dirs[d][0],y=p.y+dirs[d][1]
  if(at(level,x,y)==='W'&&!g.awake){fingers.clear();wake();return}
  action(g,x,y);if(g.path.length)stepped.add(g.path.at(-1))
  ride()
}
// Every way on the floor is a diagonal of the picture, and after a rest nobody knows any more which key leads where. So whoever flies
// with the keyboard sees the keys lie around her as soon as she stands still, turned the way the floor is.
let typed='',idle=0
function hint(dt){
  idle=g.path.length||mode!=='play'||modal||hold||briefing||!typed?0:idle+dt
  view.keys=idle>1?{letters:typed==='wasd',k:Math.min(1,(idle-1)/.25),open:[0,1,2,3].map(vacant)}:null
}
window.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA/.test(e.target.tagName))return
  const k=e.key.toLowerCase()
  if(modal){
    if(k==='escape'){e.preventDefault();if(!e.repeat&&!firm())dismiss();return} // Chromium asks the page only once, the second time it closes the dialog without
    if(modal==='pin'&&/^(\d|backspace|enter)$/.test(k)){
      e.preventDefault();digit(k==='enter'?'ok':k==='backspace'?'del':k)
    }
    return
  }
  if(e.repeat)return
  if(briefing){
    if(briefing.rings){e.preventDefault();begin()}
    else if((briefing.call||briefing.offer)&&/^[\d*#]$/.test(k))call(k)
    else if(k!=='escape'&&e.target.closest('button'))return // the button that was reached with Tab
    else if(['enter','escape',' '].includes(k)){e.preventDefault();begin()}
    return
  }
  if((k==='enter'||k===' '&&!$('#title').hidden)&&mode==='preview'&&!e.target.closest('button')){unlock();play();return}
  unlock()
  if(e.key==='Escape'&&(mode==='play'||mode==='replay')){e.preventDefault();pause()} // or the same key closes the new dialog at once
  if(k==='r'&&mode==='play'){giveUp();play(true)}
  if(mode==='edit'&&(e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();editor.undo(!e.shiftKey);refresh();panel()}
  if(mode==='edit'&&editor.marked&&(k==='delete'||k==='backspace'))edited(editor.remove(),'weg')
  if(k==='v'&&mode==='play'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();speaks()?dial():refuse('Vera ist hier nicht zu erreichen.','brief')}
  if((k==='tab'||k==='q')&&mode==='play'&&paired()){e.preventDefault();g.other?swap():refuse('Hier fliegst du allein.','swap')} // before she was met nothing gives the other drone away
  if((k==='e'||k==='enter')&&mode==='play'&&here()>=0&&!e.target.closest('button')){e.preventDefault();if(eager.g!==g||g.tick>=eager.until){eager.g=null;use(here())}}
  else if(k==='e'&&mode==='play'&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&coming()>=0){const k=coming();fingers.clear();eager.g=g;eager.until=0;use(k)}
  else if(k==='e'&&mode==='play'&&!e.ctrlKey&&!e.metaKey)refuse(!sockets()?'Hier gibt es nichts einzustecken.':g.path.length?'Erst anhalten, dann einstecken.':'Hier ist keine Fassung.','use',g.path.length?'':'socket')
  if(k===' '&&mode!=='play'&&e.target.closest('button'))return
  if(k===' '||k in KEYS&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault()
    if(mode==='preview')return
    if(mode==='play'){
      if(k===' ')cloak()
      else{typed=/^arrow/.test(k)?'pfeile':'wasd';fingers.press(k,g.tick);type()}
    }
  }
})
function cloak(){
  if(g.charge&&!g.cloak)action(g,'cloak')
  else if(g.cloak)refuse('Du bist schon getarnt.','cloak',g.cape?'':'cloaked') // where rime shows the outline nobody is invisible
  else if(level.cloak===false||g.cape&&!g.cape.found)refuse(mislaid()?'Die Tarnung ist verlegt.':'Tarnung in Reparatur.','cloak',mislaid()?'mislaid':'broken')
  else{
    refuse(g.cape?'Tarnung leer. Wo es warm ist, lädt sie wieder auf.':'Tarnung leer. '+(g.taken.size===g.total?'Es ist kein Kern mehr übrig.':
      g.noticed?'Sie haben dich bemerkt, darum lädt der nächste Kern sie nicht auf.':'Der nächste Kern lädt sie auf, wenn dich bis dahin keiner bemerkt.'),'cloak',g.cape?'':'empty')
  }
}
// A quick swipe is one field. Only a finger that stays, or rests, flies on.
function holding(){return performance.now()-since>210||rest>4}
function walk(){
  if(mode!=='play'||g.path.length>1&&!push.length)return
  // The thumb may point between two directions: a wall is passed along the other one.
  const p=g.path[0]||g.player
  for(const d of push){
    const x=p.x+dirs[d][0],y=p.y+dirs[d][1]
    if(g.guards.some(b=>b.asleep&&g.tick-b.asleep<200&&Math.hypot(b.cx-x,b.cy-y)<1))return // it is just falling asleep: watch
    if(at(level,x,y)==='W'&&!g.awake&&time-asked>3){wake();return}
    if(!solid(g,x,y)||at(level,x,y)==='P'){action(g,x,y);ride();return}
  }
}
window.onkeyup=e=>fingers.release(e.key.toLowerCase())
window.onblur=()=>{fingers.clear();push=[];input.stop();release()}
document.onvisibilitychange=()=>{
  if(document.hidden)flown()
  if(document.hidden&&!modal&&!movie&&!hold&&(mode==='play'||mode==='replay'))pause()
}
window.onresize=()=>{
  measure();view.resize()
  if(modal&&!movie){view.steer(9);view.draw(time,0)} // behind a dialog nothing is drawn, and a canvas of a new size is empty
}
document.onfullscreenchange=()=>{
  top()
  if(!document.fullscreenElement&&!leaving&&tablet&&mode==='play'&&!modal&&!movie&&!briefing&&!hold)pause(true)
  leaving=false
}
function update(){
  const r=mode==='replay'
  if(r){
    while(record.moves[index]?.[0]===g.tick){
      const [,x,y]=record.moves[index++]
      action(g,x,y)
    }
    if(g.tick>=record.ticks||g.pinPrompt){finish();return}
  }else if(fingers.busy)type()
  else if(!g.path.length&&(!push.length||holding()))walk()
  const cloaked=g.cloak
  step(g)
  if(failing(level)&&g.tick===FAILS){sound('versiegen');sound('sinken',{volume:.9,rate:.7})}
  if(failing(level)&&g.tick===FAILS+46)sound('klack',{rate:.7})
  if(cloaked===1)sound('enttarnt')
  if(level.porch&&!r&&porch!==level&&tried(g))porch=level
  if(!g.path.length&&(g.note||g.known.size)&&digits(level)!=='held'&&at(level,g.player.x,g.player.y)==='N'&&(r||!empty())&&!$('#toast .hint'))toast(ciphers())
  if(g.hidden&&!hinted){hinted=true;toast('Dunkle Nische: Wachen sehen dich hier nur aus der Nähe.')}
  if(!r&&!read('ruecken',false)&&g.guards.some(b=>b.back&&!b.asleep&&!b.dock?.lid&&Math.hypot(b.cx-g.player.x,b.cy-g.player.y)<3.6&&
      Math.cos(Math.atan2(g.player.y-b.cy,g.player.x-b.cx)-b.angle)>0)){ // whoever comes from behind needs no hint
    store('ruecken',true);toast('Der Rücken dieser Wache ist offen. Komm von hinten.')
  }
  if(!r&&g.empty&&!g.awake&&!g.hailed&&g.taken.size>=NEED&&Math.hypot(g.empty.x-g.player.x,g.empty.y-g.player.y)<1.6){
    g.hailed=true;radio('f11')
  }
  if(!r&&!testing&&(number(level)>=0||bonus()>=0)){essential();remark();lost()}
  if(warned&&Math.hypot(g.lure.x-g.player.x,g.lure.y-g.player.y)>1.05){warned.remove();warned=null} // she is away already
  surroundings()
  for(const event of g.events){
    report(event)
    if((event==='plug'||event==='pull')&&eager.g===g&&!eager.until)eager.until=g.tick+30
    if(event==='drain'&&!r)store('ruecken',true)
    if(event==='note'&&!r&&empty()){g.blank=true;radio('k1',g.objects.find(o=>o.t==='N'))}
    else if(event==='note')toast(ciphers())
    if(event==='lure'&&g.guards.some(b=>b.kin&&b.trip&&!b.asleep)){if(!level.porch||porch===level)toast('Der Köder ruft. Eine kommt nachsehen. Weg hier!',6000);warned=$('#toast .hint')}
    else if(event==='lure')toast(g.two?'Der Köder ruft. Gleich sehen die Wachen hierher.':'Köder aktiv. Gleich sehen die Wachen hierher. Weg hier!')
    if(event==='key'||event==='drain'&&g.guards.some(b=>b.asleep===g.tick&&b.back.includes('k')))toast(g.post?'Ein Schlüssel. Tippe an, wo er hinein soll.':'Ein Schlüssel. Tippe eine Fassung an, um ihn einzustecken.')
    if(event==='plug')toast(g.core?'Eingesteckt.'+moved(true):'Eingesteckt.'+hangs(' offen.')+(feeds('T')?' Der Boden steht unter Strom.':'')+(loads()?loads().filter(k=>g.plugged.has(k)).length>1?' Die Wachen laden schon.':' Die Wachen fliegen zur Ladestation.':''))
    if(event==='pull')shutAt=g.tick
    if(event==='pull')toast(g.core?'Herausgezogen.'+moved():'Herausgezogen.'+hangs(' zu.')+(feeds('T')?' Der Strom im Boden ist aus.':'')+(loads()?loads().some(k=>g.plugged.has(k))?' Die Wachen laden weiter.':' Die Wachen fliegen zurück auf ihren Posten.':''))
    if(event==='calling')toast('Der Köder ruft noch.')
    if(event==='meet'&&warned){warned.remove();warned=null} // nobody comes any more, they look at each other
    if(event==='still')toast((g.events.includes('pull')||g.tick-shutAt<200?'Klappe zu. ':'')+'Im Rohr ist es still.')
    if(event==='shy')toast('Gesehen. Das ging daneben, probier etwas anderes.')
    if(event==='empty')refuse(g.core&&/[MUK]/.test(at(level,Math.round(g.player.x),Math.round(g.player.y)))?'Hier fehlt der große Kern.':'Hier fehlt der Schlüssel: der Kern mit dem grauen Ring.')
    if(event==='lift')grasped=true
    if(event==='lift')toast('Du hast den großen Kern.'+moved())
    if(event==='seat'&&!g.result)toast('Er steckt.'+moved(true))
    if(event==='flap')toast('Liegt in der Klappe. Von der anderen Seite kommt man auch heran.')
    if(event==='wary'&&g.wary===1)toast('Sie haben '+(g.other&&g.watched===g.other.drone?'die wartende Drohne':'dich')+' bemerkt. Jetzt passen alle besser auf.')
    if(event==='dry')toast('Keine neue Tarnung: Sie haben dich bemerkt.')
    if(event==='open')toast('Tor geöffnet')
    if(event==='door')toast(number(level)===5?'Die Tür neben dem Start ist offen.':'Eine Tür ist aufgegangen.')
    if(event==='switch')toast('Schalter '+shared(g).filter(o=>g.switches.has(o.y*32+o.x)).length+' von '+shared(g).length+'. Die Tore öffnen erst, wenn alle an sind.')
    if(event==='locked')toast('Sammle zuerst alle Kerne.')
    if(event==='few')toast('Drei leere Felder. Da fehlen noch Kerne.')
    if(event==='wake'&&!r)toast('Mit „Umschalten“ fliegst du die andere Drohne.')
    if(event==='apart')toast('Alle Kerne sind da. Jetzt fehlt noch die andere Drohne.')
    if(event==='pin'&&!r){if(empty())unknown();else askPin()}
  }
  if(g.ice!==undefined)glazed()
  g.events=[]
  if(g.result){status();g.result==='win'?finish():stand()}
}
// The gates that stand open, one field for each, and what became of them when a core went in or out. With the big core one gate may have
// two sources, so only what happened counts. On a small screen the camera shows all of it, the first two times.
const ajar=()=>new Set(g.objects.filter(o=>o.t==='G'&&!solid(g,o.x,o.y)&&at(level,o.x-1,o.y)!=='G'&&at(level,o.x,o.y-1)!=='G').map(o=>o.y*32+o.x))
let before=new Set(),glimpses=0
function moved(up){
  const now=ajar(),n=[...up?now:before].filter(k=>!(up?before:now).has(k)).length;before=now
  if(n>1&&!whole()&&glimpses++<2&&mode==='play'){tour=time+2.4;view.fit()}
  return n?' '+['Ein Tor geht','Zwei Tore gehen','Drei Tore gehen','Vier Tore gehen'][Math.min(n,4)-1]+(up?' auf.':' zu.'):''
}
// The glass is blind or clear again: said, and on a small screen shown the first time.
let blind=false,looks=0
function glazed(){
  const now=misted(g,0);if(now===blind||g.tick<2){blind=now;return}
  blind=now;sound('klack',{volume:.5})
  if(mode==='play')toast(now?'Das Glas ist zugefroren.':'Das Glas ist wieder klar.')
  if(now&&!whole()&&looks++<1&&mode==='play'){tour=time+2.2;view.look({x:12,y:1.5},view.natural*.9)}
}
const feeds=t=>[...g.cables].some(([a,k])=>k===Math.round(g.player.y)*32+Math.round(g.player.x)&&at(level,a%32,a>>5)===t)
const loads=()=>{const k=Math.round(g.player.y)*32+Math.round(g.player.x),l=(level.links||[]).filter(c=>at(level,c[0],c[1])==='J'),mine=l.find(c=>c[3]*32+c[2]===k);return mine&&l.filter(c=>c[0]===mine[0]&&c[1]===mine[1]).map(c=>c[3]*32+c[2])} // all sockets of the charging points that hang on the one she stands on
const hangs=what=>feeds('I')?' Klappe'+what:feeds('G')?(several()?' Gelbe Tore':' Gelbes Tor')+what:'' // what the socket she stands on moves
let shutAt=-999 // when a flap was shut last
let warned=null // the message that says to leave the lure
function several(){ // does the socket the drone stands on open more than one gate?
  const k=Math.round(g.player.y)*32+Math.round(g.player.x),mine=[...g.cables].filter(c=>c[1]===k&&!'TJ'.includes(at(level,c[0]%32,c[0]>>5))).map(c=>c[0])
  return mine.filter(a=>!mine.includes(a-1)&&!mine.includes(a-32)).length>1
}
const names={lift:'schalter',seat:'tor',flap:'einlegen',unflap:'schalter',blown:'enttarnt',cloak:'tarnung',switch:'schalter',open:'tor',door:'tor',note:'notiz',lure:'koeder',locked:'klemmt',few:'klemmt',apart:'schalter',swap:'click',caught:'erwischt',trap:'kurz',win:'sieg',post:'einlegen',unpost:'schalter',calling:'klemmt',cape:'setzen',full:'aufhorchen',rime:'enttarnt',still:'klack',meet:'blick',part:'feder',shy:'nein',sigh:'seufzer'}
function report(event){
  if(event==='collect')sound('kern'+Math.min(4,g.taken.size))
  else if(event==='key')sound('kern1',{rate:.8})
  else if(event==='drain')sound('schalter',{rate:1.3,volume:.8})
  else if(event==='plug'){sound('schalter');if(!loads()||feeds('G'))sound('tor');if(feeds('T')||loads())sound('laden')}
  else if(event==='dock'||event==='undock')sound(event==='dock'?'drehen':'standby',{volume:.5})
  else if(event==='pull'){sound('schalter',{rate:.75});sound('torzu',{volume:.8})}
  else if(event==='empty')sound('klemmt')
  // Wary can follow alert by only two ticks. Use one signal per sighting.
  else if(event==='alert')alarmed(g.wary>0,!!g.seer&&tracked(g.seer))
  else if(event==='beep')tone(g.beeps.some(b=>b.at===g.tick&&b.red)?'9':'6')
  else if(names[event])sound(names[event])
}
// Where something sounds from: louder nearby, left and right as in the picture.
function heard(p,reach){
  const d=Math.hypot(p.x-g.player.x,p.y-g.player.y),[x]=view.screen(p)
  return {volume:Math.max(0,1-d/reach)**1.5,pan:(x/view.width-.5)*1.5}
}
function surroundings(){
  for(const p of g.objects){
    if(p.t!=='T')continue
    const n=trap(g,p)
    if(n===0)sound('strom',heard(p,6))
    else if(n===177)sound('laden',heard(p,5))
  }
  if(g.noise&&g.tick===g.noise.since+24)sound('aufhorchen') // all heads have turned
  for(const p of g.objects)if(p.t==='h'){
    const on=[g.player,g.other?.drone].some(d=>d?.x===p.x&&d.y===p.y)
    if(on!==!!p.on){p.on=on;sound(on?'hebel':'feder',heard(p,14))}
  }
  if(g.hold&&g.hold%60===0&&g.hold>(g.held||0))sound('bolzen',{rate:.9+g.hold/1800})
  g.held=g.hold
  for(const b of g.guards)if(b.asleep&&b.back){ // the moment of draining, see sleeper() and leaps() in view.js
    const n=g.tick-b.asleep,j=(n-25)/10,p=heard({x:b.cx,y:b.cy},9)
    if(b.back[j])sound(b.back[j]==='k'?'kern1':'kern'+(j+1),b.back[j]==='k'?{rate:.8}:{volume:.8})
    if(n===22)sound('enttarnt',{rate:.62,...p})
    if(n===87||n===186)sound('taste',{rate:1.9,volume:p.volume*.6,pan:p.pan})
    if(n===240)sound('enttarnt',{rate:.42,volume:p.volume*.5,pan:p.pan})
  }
  if(g.other&&g.tick-g.awake<240){ // the moment of waking, see gifts() and hook() in view.js
    const n=g.tick-g.awake
    if(n===20||n===32||n===44)sound('kern'+((n-20)/12+1),{volume:.8})
    if(n===73)sound('taste',{rate:1.9,volume:.6})
    if(n===82)sound('enttarnt',{rate:1.3,volume:.8})
    if(n===97)sound('schalter',{rate:.8})
    if(n===106)sound('dreh1',{rate:1.3,volume:.7})
  }
  for(const b of g.guards){ // a patrol is heard when it begins to turn
    if(b.length&&!b.asleep&&g.tick%(120+b.length*42)===68+b.length*42)sound(b.x%2?'dreh1':'dreh2',heard({x:b.cx,y:b.cy},7))
  }
}
view.heard=()=>{const [x,y]=view.props.shop,p=heard({x,y},11);if(!modal)sound('schalter',{rate:1.5,volume:.5*p.volume,pan:p.pan})} // something clicks into place behind the pane
let was={x:0,y:0},pace=0,overture=0 // how long the music stays open at the beginning of a mission, not after a failure
function ambience(running,dt){
  const p=g.player,v=Math.min(1,Math.hypot(p.x-was.x,p.y-was.y)/Math.max(dt,.001)/3.7)
  was={x:p.x,y:p.y};pace+=(v-pace)*Math.min(1,dt*9)
  if(g.post){ // after two seconds of rattling it steps back a little, everybody has heard it then
    const n=running&&g.noise,q=n&&heard(n,34)
    rattle(!!n&&!n.held,n?(n.held>120?.2:.5)*(.45+.55*q.volume):0,n?q.pan:0)
  }else rattle(false,0,0)
  let nearFan=false
  if(running&&g.fans){ // the nearest field of a draught
    const all=[...air(g).draught.keys()].map(k=>({x:k%32,y:k>>5})),q=all.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0],n=q?heard(q,12):{volume:0,pan:0}
    const from=q&&air(g).ends.map(e=>({...e,far:Math.hypot(e.from.x-p.x,e.from.y-p.y)})).sort((a,b)=>a.far-b.far)[0]
    nearFan=n.volume>.28
    draught(q?.08+.5*n.volume:0,from?heard(from.from,99).pan:n.pan) // from the side where the fan is
  }else draught(0,0)
  const near=g.guards.filter(b=>!b.asleep&&!(b.dock?.lid>.5)&&!tracked(b)),rolls=g.guards.filter(b=>!b.asleep&&tracked(b)&&rolling(b)) // whoever turns its head stands still
  const loud=l=>l.map(b=>heard({x:b.cx,y:b.cy},6.5)).sort((a,b)=>b.volume-a.volume)
  const busy=!!g.noise||nearFan
  machines(running,pace,loud(near),loud(rolls),busy,running&&g.guards.some(b=>b.tie)&&!g.alarm)
  if(running&&!busy)creak()
}
const run=()=>mode==='play'||mode==='replay'
function frame(now){
  requestAnimationFrame(frame) // first: one error must not stop the game for good
  const dt=Math.max(0,Math.min(.15,(now-last)/1000))
  const ms=now-last;last=now
  if(!movie)watch(ms,modal?'idle':briefing||between||mode==='preview'?'brief':'play')
  if(movie){ // nothing moves behind the film
    music('glory');return
  }
  if(between)between.step(dt)
  if(modal)music(modal==='end'?'end':!$('#title').hidden?'title':mode==='edit'||/^(missions|encore|replays)$/.test(modal)&&mode==='preview'?'menu':mode==='preview'?'start':modal!=='settings'?'rest':briefing?'brief':'play',0,false,true,$('#title').hidden?tune():null) // in the settings the music is heard as it is in flight
  if(!modal){
    time+=dt;rest++
    if(!$('#title').hidden)disturb(now)
    if(dirty){view.load(g,true,true,dirty==='quick');dirty=false}
    if(glory)celebrate(dt)
  }
  if(!modal){
    if(hold&&(hold.t=(now-hold.from)/1000)>=hold.end)reveal()
    const gone=absent(now),running=(mode==='play'||mode==='replay')&&!briefing&&!between&&!glory&&!view.hold&&!gone
    if(running&&!g.soon&&mode==='play'&&number(level)>=0&&(goal(level)||g.taken.size>=g.total||weak()&&g.taken.size)){g.soon=true;soon(number(level)+1)}
    if((briefing||between)&&overture>time)overture=time+9 // she speaks first
    music(glory?'glory':briefing||between?'brief':running||view.hold?'play':mode==='edit'?'edit':$('#title').hidden?'start':'title',g.alarm,!!g.cloak,time<overture||g.total>0&&g.taken.size>=g.total,$('#title').hidden?tune():null)
    if(mode==='preview'||briefing&&!g.tick){ // in the middle of a flight they stand as they are
      for(const b of g.guards)if(!b.asleep&&b!==briefing?.rings)b.angle=b.d*Math.PI/2+.15*Math.sin(time*1.35+b.x)
    }
    if(briefing&&!gone){
      const done=briefing.step(dt),text=$('.vera p')
      if(text.textContent!==briefing.text){text.textContent=briefing.text;if(briefing.call)shine()}
      $('.vera').classList.toggle('scene',!!briefing.now.act) // something happens there: look here
      face($('.vera canvas'),time,briefing.now)
      if(briefing.nodding>0&&briefing.rings){ // the red light goes out, it turns its head and drops off; that there are bright eyes is seen in mission 9 and not here
        const s=briefing.nodding*90
        briefing.rings.asleep=-Math.min(599,Math.ceil(s<84?s:s+190))
      }
      if(done)begin()
    }
    if(tour&&time>tour){tour=0;view.fit();if(!whole())view.follow();lenses()}
    if(running){
      acc+=dt*60*speed
      while(acc>=1&&!modal&&!hold&&!glory){acc--;update()} // on a slow device the cheering must not be skipped
      if(!modal&&Math.floor(g.tick/6)!==g.shown){g.shown=Math.floor(g.tick/6);status()}
    }
    view.dark=run()&&failing(level)
    view.tell=mode==='preview'||!!briefing // what the guards carry is shown above them
    ambience(running,dt)
    beckon(dt);wiring(dt);hint(dt);if(view.kicked){sound('klack',{...heard(view.kicked,9),rate:1.5});view.kicked=null}if(view.failed){view.failed=false;if(running)creak(true)}if(view.rattled){const q=heard(view.rattled,13);for(let i=0;i<14;i++)setTimeout(()=>sound('klack',{...q,volume:(q.volume??1)*(.3+.2*(i%3)),rate:1.9+.15*(i%4)}),i*i*3.5+i*45);view.rattled=null}if(view.slammed){const q=heard(view.slammed,9);sound('torzu',{...q,volume:(q.volume??1)*.45,rate:1.15});view.slammed=null}
    if(!gone&&(!between||view.search))view.draw(view.hold?.at??time,dt) // behind a still nothing can be seen
  }else{absent(now);ambience(false,dt)}
}
{ // the style sheet does not hold up the first picture (index.html), but everything that is measured needs it
  const css=document.querySelector('link[rel=stylesheet]')
  if(css?.media==='print')await new Promise(done=>css.addEventListener('load',done)) // without it there is no game: index.html says so
}
enable(read('sound',true));loudness(laut)
setup('preview',suited(missions[reached()]))
function fromLink(){ // true: there is something to see or to answer
  const hash=location.hash
  if(!hash)return false
  if(isSave(hash)){ // the own address again, or a save from somebody else: ask before anything is added
    let list
    try{list=more(hash)}catch(err){toast(err.message);blank()}
    if(!list){address();return false}
    movie?.();setup('preview',suited(missions[reached()]));welcome(true)
    show('found',...question(list,OPEN,btn),false)
    return true
  }
  movie?.()
  try{openPayload(decode(hash))}
  catch(err){toast(err.message)}
  blank()
  return true
}
const trial=proben[wished-1],linked=fromLink()
if(trial&&!linked)setup('preview',trial.level)
const early=+lateOne>18&&missions[lateOne-1];if(early&&!linked)setup('preview',early)
if(!linked&&!trial&&!early&&!/[?&]test\b(?!.*titel)/.test(location.search))welcome(true) // the tests begin behind it
if(!linked&&!trial&&!early&&due(0))prepare(due(0))
fetchVoice(upcoming(level),1);prepareVera(1);if(!thrifty())view.rest();openLine()
if(!linked&&/[?&]zugabe\b/.test(location.search)){welcome(false);encore()}
window.onhashchange=fromLink
requestAnimationFrame(frame)
// What the tests may see (?test).
if(/[?&]test\b/.test(location.search))window.heist=()=>({mode,guards:g.guards.length,tick:g.tick,player:[g.player.x,g.player.y],rows:[...level.rows],backs:level.backs,taken:g.taken.size,following:view.following,
  camera:[view.x,view.y,view.scale],briefing:!!briefing,between:!!between,glory:glory?.t,hold:hold?.t,text:briefing?.text,voice:voiceLevel(),result:g.result,where:(x,y)=>view.screen({x,y})})
if(window.heist)window.heist.game=()=>g
if(window.heist){window.heist.view=view;window.heist.names=sprites}
if(window.heist)window.heist.loading=()=>({...lineStatus(),here:view.here,reels:reelStatus()})
if(window.heist)window.heist.act=(...a)=>action(g,...a)
if(window.heist){window.heist.stuck=()=>stuck;window.heist.reach=(x,y)=>!!route(g,x,y);window.heist.quiet=()=>{talk=0;griped=-PAUSE}}
if(window.heist)window.heist.win=()=>{ // straight to the moment of success
  if(goal(level)){g.bolt=true;g.result='win';finish();return}
  for(let i=0;i<g.total;i++)g.taken.add(2048+i)
  const {x,y}=g.objects.find(o=>o.t==='E')
  Object.assign(g.player,{x,y});g.path=[]
  if(g.empty&&!g.other){g.awake=1;g.giver={x,y};g.other={drone:{x,y,t:'S',second:true},path:[],still:0}}
  if(g.two)Object.assign(g.other.drone,{x,y})
  g.result='win';finish()
}
main.addEventListener('click',e=>{if(e.detail&&briefing)document.activeElement.blur()}) // pressed with a finger or the mouse: the next key is for the game, not for that button
