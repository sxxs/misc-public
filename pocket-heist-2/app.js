import icons from './lib/icons.js'
import {create,missions,action,step,at,validate,dirs,solid} from './engine.js'
import {View,ready} from './view.js'
import {Editor} from './editor.js'
import {store,read,encode,decode} from './share.js'
import {audioEnabled,enable,unlock,sound,music} from './audio.js'

const $=q=>document.querySelector(q),canvas=$('#world'),main=$('main'),dialog=$('dialog')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'
const gem='<svg class="gem" viewBox="0 0 24 24"><path d="M12 0 22 11 12 24 2 11Z" fill="#ffb126"/><path d="M12 0 12 13 2 11Z" fill="#fff3a4"/><path d="M12 13 22 11 12 24Z" fill="#ea720b"/></svg>'
function btn(id,k,title,label='',cls=''){
  return '<button data-id="'+id+'" class="'+cls+(label?'':' icon')+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+(k?icon(k):'')+(label?'<span>'+label+'</span>':'')+'</button>'
}
const pad=n=>String(n).padStart(2,'0')
const clock=t=>pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)
const view=new View(canvas)
let level=missions[0],g,mode='preview',editor,testing=false,record,speed=1,index=0
let follow=false,notice,modal='',pin='',replays=read('runs',[]),keys=[],drag,acc=0
let time=0,last=0,dirty=false
function toast(s){
  clearTimeout(notice)
  $('#toast').textContent=s
  notice=setTimeout(()=>$('#toast').textContent='',2900)
}
function top(){
  $('header').innerHTML='<button data-id="home" class="brand" aria-label="Pocket Heist 2"><img alt="" src="logo.svg">POCKET HEIST <b>2</b></button>'+
    '<nav>'+[['missions','crosshair','Missionen'],['editor','pencil-ruler','Editor'],['replays','clapperboard','Replays']].map(([id,k,label],i)=>btn(id,k,label,label,(mode==='edit'||testing?1:mode==='replay'?2:0)===i?'active':'')).join('')+'</nav>'+
    '<div class="settings">'+btn('sound',audioEnabled()?'volume-2':'volume-x',audioEnabled()?'Ton ausschalten':'Ton einschalten','','clean')+btn('help','circle-help','Spielhilfe','','clean')+
    (document.fullscreenEnabled?'<i></i>'+btn('full',document.fullscreenElement?'minimize':'maximize','Vollbild','','clean'):'')+'</div>'
}
function hud(){
  top()
  const edit=mode==='edit',preview=mode==='preview',r=mode==='replay',num=missions.indexOf(level)+1
  main.className=edit||preview?'':'playbar'
  const title=testing?'Testlauf':r?'Replay':num?'Mission '+pad(num):'Eigene Mission'
  const brief='<section class="brief"><div class="overline">'+title+'</div><h1>'+esc(level.name)+'</h1>'+
    '<div class="objective" id="cores">'+gem+' Datenkerne <strong></strong></div>'+
    '<div class="objective">'+icon('log-out')+'Ausgang erreichen</div>'+
    (level.rows.join('').includes('A')?'<div class="objective" id="switches">'+icon('toggle-left')+'Schalter <strong></strong></div>':'')+'</section>'
  const camera='<div class="group">'+btn('out','minus','Verkleinern')+btn('in','plus','Vergrößern')+'</div>'+btn('fit','scan','Ansicht einpassen')
  const share=btn('share','share-2','Level teilen','Level teilen','optional-label')
  const left=edit?btn('leave','arrow-left','Editor verlassen')+btn('load','link','Code laden','Code laden'):
    preview?btn('load','link','Code laden','Code laden')+btn('share','share-2','Level teilen'):
    (testing?btn('back','pencil-ruler','Zum Editor'):'')+'<div class="group"><span class="timer"></span>'+btn('pause','pause','Pause')+'</div>'+btn('restart','rotate-ccw','Neustart')
  const center=preview?btn('start','play','Mission starten','Mission starten','primary'):
    edit?btn('test','play','Testen','Testen','primary')+share:
    r?btn('speed','fast-forward','Geschwindigkeit',speed+'×')+btn('shareRun','share-2','Replay teilen'):
    '<button id="cloak" data-id="cloak" title="Tarnung · Leertaste">'+icon('eye-off')+'<span>Tarnung</span><b></b></button>'
  main.innerHTML=(edit?editor.panel(btn,esc):brief)+'<div class="left">'+left+'</div><div class="center '+(preview?'start':'')+'">'+center+'</div><div class="right">'+camera+'</div>'
  status()
}
function status(){
  if(mode==='edit'){
    $('[data-id=undo]').disabled=!editor.past.length
    $('[data-id=redo]').disabled=!editor.future.length
    return
  }
  $('#cores strong').textContent=g.taken.size+' / '+g.total
  $('#cores').classList.toggle('done',g.taken.size===g.total)
  if($('#switches')){
    $('#switches strong').textContent=g.switches.size+' / '+g.objects.filter(o=>o.t==='A').length
    $('#switches').classList.toggle('done',!!g.open)
  }
  if($('.timer'))$('.timer').textContent=clock(g.tick)
  if($('#cloak')){
    $('#cloak').disabled=!!g.cool
    $('#cloak').classList.toggle('active',!!g.cloak)
    $('#cloak span').textContent=g.cloak?'Getarnt':g.cool?Math.ceil(g.cool/60)+' s':'Tarnung'
    $('#cloak b').style.width=100*(g.cloak?g.cloak/144:1-g.cool/540)+'%'
  }
}
function hide(){
  if(modal==='pin'&&g.pinPrompt)action(g,'pin','')
  dialog.close();modal='';keys=[]
}
function show(id,label,title,html,close=true){
  modal=id;keys=[];drag=null
  dialog.innerHTML=(close?btn('close','x','Schließen','','close clean'):'')+'<div class="overline">'+label+'</div><h2>'+esc(title)+'</h2>'+html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
dialog.addEventListener('cancel',e=>{e.preventDefault();if(modal!=='end')hide()})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog||modal==='end')return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()
})
function setup(next,mission=level,keep=false){
  hide();toast('');mode=next;level=mission;keys=[];acc=0;index=0;speed=1;dirty=false
  if(next!=='play'&&next!=='replay')testing=false
  g=create(level);view.load(g,next==='edit',keep)
  follow=next==='play'||next==='replay'
  if(follow&&!keep&&(level.rows[0].length>12||innerWidth<700))view.zoom(Math.max(1,.74/view.scale))
  hud()
  if(follow)sound('start')
}
function play(){
  setup('play',level,mode==='preview'&&view.scale!==view.base)
  if(!read('intro',false)){
    toast('Tippe auf ein Feld zum Laufen. Tarnung schützt vor Drohnen.')
    store('intro',true)
  }
}
function options(){
  show('missions','Einsatzzentrale','Missionen','<div class="stack">'+missions.map((m,i)=>
    '<button data-id="mission-'+i+'" class="option"><span class="num">'+pad(i+1)+'</span><span class="details">'+m.name+
    '<small>'+['Drohnen & Impulsfelder','Schalter & Tore','PIN-Rätsel & Schleusen'][i]+'</small></span>'+icon(read('won'+i,false)?'check':'chevron-right')+'</button>').join('')+
    btn('load','link','Code laden','Code laden')+btn('editor','pencil-ruler','Level bauen','Level bauen','primary')+'</div>')
}
function listRuns(){
  show('replays','Archiv','Replays','<div class="stack">'+(replays.length?replays.map((r,i)=>
    '<button class="option" data-id="run-'+i+'">'+icon('play')+'<span class="details">'+esc(r.level.name)+'<small>'+clock(r.ticks)+' · '+(r.won?'Erfolgreich':'Gescheitert')+' · '+new Date(r.date).toLocaleDateString('de-DE')+'</small></span>'+icon('chevron-right')+'</button>').join(''):
    '<p>Hier erscheinen deine letzten zwölf abgeschlossenen Läufe. Du kannst auch den Replay-Code der anderen Person laden.</p>')+
    btn('load','link','Code laden','Code laden')+'</div>')
}
function help(){
  show('help','Handbuch','So geht der Coup',`
    <h3>Zu zweit, zeitversetzt</h3><p>Baue ein Level im Editor. Teste es und schicke den Level-Code an die andere Person. Sie löst den Coup und schickt dir das Replay zurück. Drei fertige Missionen stehen zum Üben bereit.</p>
    <h3>Steuerung</h3><p>Tippe auf das Zielfeld oder nutze WASD bzw. Pfeiltasten entlang des Rasters. Ziehe zum Verschieben, zoome mit Mausrad oder ±. Esc pausiert, R startet neu.</p>
    <h3>Ungesehen zum Ausgang</h3><p>Sammle alle goldenen Kerne und erreiche das grüne Tor. Rote Sichtkegel füllen die Alarmanzeige. Wände und Kisten schützen. Tarnung (Leertaste) macht dich 2,4 Sekunden unsichtbar.</p>
    <h3>Schatten & Köder</h3><p>Auf dunklen Augenfeldern sehen dich Wachen nur aus nächster Nähe. Orange Schallringe lenken nahe Wachen einmalig vier Sekunden ab. Verlasse das Feld schnell.</p>
    <h3>Strom & Schleusen</h3><p>Rote Impulsfelder zerstören dich auch mit Tarnung. Warte auf Grau. Gelb warnt vor Strom. Aktiviere alle blauen Schalter für die blauen Tore. Besuche das violette Fragezeichen und tippe dann das PIN-Tor an.</p>
    <h3>Editor</h3><p>Wähle ein Werkzeug und tippe auf ein Feld. Ziehe für Wände, Boden und Kisten. Tippe erneut auf eine Drohne zum Drehen. Das Raster neben dem Namen ändert Größe und PIN. Dein letzter Entwurf bleibt lokal gespeichert.</p>
    <small>Musik und Soundeffekte mit ZzFX · Icons von Lucide · Barlow und IBM Plex Mono</small>`)
}
function share(payload){
  const code=encode(payload)
  if(code.length>64000){
    show('long','Transfer','Replay zu lang','<p>Dieser Lauf überschreitet die maximale Codegröße.</p>')
    return
  }
  show('share',payload.moves?'Lauf zurückschicken':'Zu zweit spielen',payload.moves?'Replay teilen':'Level teilen',
    '<p>Schicke den Code an die andere Person. Sie öffnet „Code laden“ in Pocket Heist 2. Der Link funktioniert bei Zugriff auf diese Spieladresse.</p><div class="stack"><textarea readonly id="code" aria-label="Spielcode">'+code+'</textarea>'+
    btn('copy','copy','Code kopieren','Code kopieren','primary')+(location.protocol==='file:'?'':btn('url','link','Link kopieren','Link kopieren'))+(navigator.share?btn('send','send','Teilen','Teilen …'):'')+'</div><p id="feedback"></p>')
}
function load(){
  show('load','Transfer','Code laden','<div class="stack"><textarea id="code" aria-label="Spielcode" placeholder="Level-Code, Replay-Code oder Link"></textarea><div class="error"></div>'+btn('import','download','Öffnen','Öffnen','primary')+'</div>')
  $('#code').focus()
}
function openPayload(obj){
  if(obj.moves){testing=false;record=obj;setup('replay',obj.level)}
  else setup('preview',obj.level)
}
function edit(){
  const draft=read('draft',null)
  if(draft&&JSON.stringify(draft)!==JSON.stringify(level)&&!testing){
    show('draft','Werkstatt','Level bearbeiten','<div class="stack">'+btn('draft','hammer','Entwurf fortsetzen','Entwurf fortsetzen')+'<small>'+esc(draft.name)+'</small>'+btn('current','pencil-ruler','Aktuelle Mission bearbeiten','Kopie von „'+esc(level.name)+'“')+btn('new','file-plus-2','Neu','Neues Level')+'</div>')
  }else openEditor(level)
}
function openEditor(l){
  editor=new Editor(l)
  setup('edit',editor.level)
}
function refresh(){
  level=editor.level;g=create(level)
  dirty=true
  store('draft',level)
  status()
}
function configure(fresh){
  const l=editor?.level||level
  show(fresh?'new':'config','Werkstatt',fresh?'Neues Level':'Raster & PIN',
    '<div class="stack"><div class="row"><label>Breite<input id="w" type="number" min="5" max="24" value="'+(fresh?11:l.rows[0].length)+'"></label><label>Höhe<input id="h" type="number" min="5" max="24" value="'+(fresh?11:l.rows.length)+'"></label></div>'+
    '<label>PIN für alle Zahlentore<input id="pass" type="text" inputmode="numeric" maxlength="3" value="'+esc(l.pin||'417')+'"></label><small>'+(fresh?'Ersetzt den lokalen Entwurf.':'Beim Verkleinern entfallen Felder am rechten und unteren Rand.')+'</small><div class="error"></div>'+btn('apply','check','Übernehmen','Übernehmen','primary')+'</div>')
}
function askPin(){
  pin=''
  show('pin','Zugangskontrolle','PIN eingeben','<p>'+(g.note?'Lies den Hinweis von rechts nach links. Signalfolge <b>'+level.pin.split('').reverse().join(' · ')+'</b>':'Den Hinweis findest du beim violetten Fragezeichen.')+'</p><div class="pin">_ _ _</div><div class="digits">'+
    [...'123456789','del','0','ok'].map(d=>btn('digit-'+d,d==='del'?'arrow-left':d==='ok'?'check':null,d,d.length===1?d:'',d==='ok'?'primary':'')).join('')+'</div><p class="error"></p>')
}
function digit(d){
  if(d==='ok'){
    if(pin===level.pin){action(g,'pin',pin);hide()}
    else{$('.error').textContent='Falsche PIN.';pin='';sound('alert')}
  }else if(d==='del')pin=pin.slice(0,-1)
  else if(pin.length<3)pin+=d
  $('.pin').textContent=pin.padEnd(3,'_').split('').join(' ')
}
function finish(){
  const win=g.result==='win',r=mode==='replay',num=missions.indexOf(level)
  if(!r&&!g.stored){
    g.stored=true
    record={level,moves:g.log,ticks:g.tick}
    if(!testing){
      replays=[{...record,won:win,date:Date.now()},...replays].slice(0,12)
      store('runs',replays)
      if(win&&num>=0)store('won'+num,true)
    }
  }
  const title=win?'Coup gelungen':g.result==='caught'?'Entdeckt':g.result==='trap'?'Kurzschluss':'Replay beendet'
  show('end',r?'Replay':testing?'Testlauf':esc(level.name),title,
    '<p>'+clock(g.tick)+' · '+g.taken.size+' / '+g.total+' Datenkerne</p>'+
    (win?'':g.result==='trap'?'<p>Überquere das Impulsfeld, solange es grau ist.</p>':'<p>Nutze Deckung oder aktiviere die Tarnung vor dem Sichtkegel.</p>')+
    '<div class="stack">'+(testing?btn('back','pencil-ruler','Zum Editor','Zum Editor','primary'):
      win&&num>=0&&num<missions.length-1&&!r?btn('mission-'+(num+1),'chevron-right','Weiter','Nächste Mission','primary'):'')+
      btn('retry','rotate-ccw','Nochmal spielen','Nochmal spielen',win?'':'primary')+
      btn('watch','clapperboard','Replay ansehen','Replay ansehen')+btn('shareRun','share-2','Replay teilen','Replay teilen')+
      btn('home','arrow-left','Übersicht','Zur Übersicht')+'</div>',false)
}
function pause(){
  show('pause',mode==='replay'?'Replay':'Mission pausiert',level.name,'<div class="stack">'+btn('close','play','Weiter','Weiter','primary')+
    btn('restart','rotate-ccw','Neustart','Neustart')+(testing?btn('back','pencil-ruler','Zum Editor','Zum Editor'):'')+btn('home','arrow-left','Übersicht','Zur Übersicht')+'</div>')
}
document.addEventListener('click',async e=>{
  const id=e.target.closest('button')?.dataset.id
  if(!id)return
  unlock();sound('click')
  if(id.startsWith('mission-'))return setup('preview',missions[+id.slice(8)])
  if(id.startsWith('digit-'))return digit(id.slice(6))
  if(id.startsWith('run-'))return openPayload(replays[+id.slice(4)])
  if(id.startsWith('brush-')){
    editor.tool=id.slice(6);hud();return
  }
  switch(id){
    case 'sound':enable(!audioEnabled());store('sound',audioEnabled());top();break
    case 'full':
      try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
      catch{toast('Vollbild ist hier nicht verfügbar.')}
      break
    case 'help':help();break
    case 'missions':options();break
    case 'replays':listRuns();break
    case 'home':setup('preview',mode==='edit'?missions[0]:level);break
    case 'leave':setup('preview',validate(level)?missions[0]:structuredClone(level));break
    case 'close':hide();break
    case 'in':view.zoom(1.25);break
    case 'out':view.zoom(.8);break
    case 'fit':view.fit();follow=false;break
    case 'start':play();break
    case 'pause':pause();break
    case 'retry':play();break
    case 'restart':mode==='replay'?setup('replay'):play();break
    case 'cloak':action(g,'cloak');break
    case 'watch':setup('replay');break
    case 'speed':speed=speed===4?.5:speed*2;hud();break
    case 'shareRun':share({level:record.level,moves:record.moves,ticks:record.ticks});break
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
        try{await navigator.share({title:'Pocket Heist 2',text:code})}catch{}
        break
      }
      try{await navigator.clipboard.writeText(id==='copy'?code:url);$('#feedback').textContent='Kopiert!'}
      catch{$('#code').select();$('#feedback').textContent='Kopiere den markierten Code manuell.'}
      break
    }
    case 'load':load();break
    case 'import':{
      try{openPayload(decode($('#code').value))}
      catch(err){$('.error').textContent=err.message}
      break
    }
    case 'editor':if(mode!=='edit')edit();break
    case 'draft':openEditor(read('draft',level));break
    case 'current':openEditor(level);break
    case 'save':toast(store('draft',level)?'Entwurf lokal gespeichert':'Speicher voll');break
    case 'undo':case 'redo':editor.undo(id==='undo');refresh();hud();break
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
    level.name=e.target.value.trim()||'Mein Coup'
    store('draft',level)
  }
})
function move(x,y){
  follow=true
  if(!action(g,x,y))toast('Kein freier Weg')
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  if(drag||modal)return
  unlock()
  const x=e.clientX,y=e.clientY
  canvas.setPointerCapture(e.pointerId)
  const paint=mode==='edit'&&editor.tool!=='pan'&&e.button!==1
  drag={x,y,id:e.pointerId,paint,erase:e.button===2}
  if(paint){
    drag.changed=editor.paint(view.pick(x,y),true,drag.erase)
    if(drag.changed)refresh()
  }
}
canvas.onpointermove=e=>{
  const x=e.clientX,y=e.clientY
  view.hover=mode==='replay'?null:mode==='edit'?view.pick(x,y):view.target(x,y)
  if(!drag||drag.id!==e.pointerId)return
  const dx=x-drag.x,dy=y-drag.y
  if(drag.paint){
    if(editor.paint(view.hover,!drag.changed,drag.erase)){drag.changed=true;refresh()}
  }else if(drag.moved||Math.hypot(dx,dy)>6){
    drag.moved=true;follow=false
    view.x+=dx;view.y+=dy
    drag.x=x;drag.y=y;view.hover=null
  }
}
canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.moved&&!drag.paint&&(mode==='play'||mode==='preview')){
    const p=view.target(e.clientX,e.clientY)
    if(at(level,p.x,p.y)!==' '){
      if(mode==='preview')play()
      move(p.x,p.y)
    }
  }
  drag=null
  if(e.pointerType!=='mouse')view.hover=null
}
canvas.onpointercancel=()=>{drag=null}
canvas.onpointerleave=()=>view.hover=null
canvas.onwheel=e=>{e.preventDefault();view.zoom(e.deltaY<0?1.12:1/1.12,e.clientX,e.clientY)}
const controls={arrowup:3,w:3,arrowdown:1,s:1,arrowleft:2,a:2,arrowright:0,d:0}
window.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA/.test(e.target.tagName))return
  const k=e.key.toLowerCase()
  if(modal){
    if(modal==='pin'&&/^(\d|backspace|enter)$/.test(k)){
      e.preventDefault();digit(k==='enter'?'ok':k==='backspace'?'del':k)
    }
    return
  }
  if(e.repeat)return
  if(k==='enter'&&mode==='preview'&&!e.target.closest('button')){unlock();play();return}
  unlock()
  if(e.key==='Escape'&&(mode==='play'||mode==='replay'))pause()
  if(k==='r'&&mode==='play')play()
  if(mode==='edit'&&(e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();editor.undo(!e.shiftKey);refresh();hud()}
  if(k===' '||controls[k]!=null){
    e.preventDefault()
    if(mode==='preview'){play();if(k===' ')return}
    if(mode==='play'){
      if(k===' ')action(g,'cloak')
      else{keys.push(k);walk()}
    }
  }
})
function walk(){
  if(!keys.length||mode!=='play')return
  const [dx,dy]=dirs[controls[keys.at(-1)]],p=g.path[0]||g.player
  const x=p.x+dx,y=p.y+dy
  if(!solid(g,x,y)||at(level,x,y)==='P')move(x,y)
}
window.onkeyup=e=>keys=keys.filter(k=>k!==e.key.toLowerCase())
window.onblur=()=>{keys=[];drag=null}
document.onvisibilitychange=()=>{
  if(document.hidden&&!modal&&(mode==='play'||mode==='replay'))pause()
}
window.onresize=()=>view.resize()
document.onfullscreenchange=top
function update(){
  const r=mode==='replay'
  if(r){
    while(record.moves[index]?.[0]===g.tick){
      const [,x,y]=record.moves[index++]
      action(g,x,y)
    }
    if(g.tick>=record.ticks||g.pinPrompt){finish();return}
  }else if(!g.path.length)walk()
  if(g.path.length&&g.tick%16===0)sound('step')
  step(g)
  for(const event of g.events){
    sound(event)
    if(event==='note')toast('Signalfolge  '+level.pin.split('').reverse().join(' · ')+'  – lies sie rückwärts')
    if(event==='lure')toast('Köder aktiv · schnell in Deckung!')
    if(event==='open')toast('Schleuse geöffnet')
    if(event==='locked')toast('Sammle zuerst alle Datenkerne.')
    if(event==='pin'&&!r)askPin()
  }
  g.events=[]
  if(g.result){status();finish()}
}
function frame(now){
  const dt=Math.max(0,Math.min(.15,(now-last)/1000))
  last=now
  if(!modal){
    time+=dt
    if(dirty){view.load(g,true,true);dirty=false}
    const running=mode==='play'||mode==='replay'
    music(running,g.alarm>0)
    if(mode==='preview'){
      for(const b of g.guards)b.angle=b.d*Math.PI/2+.15*Math.sin(time*1.35+b.x)
    }
    if(running){
      acc+=dt*60*speed
      while(acc>=1&&!modal){update();acc--}
      if(!modal&&Math.floor(g.tick/6)!==g.shown){g.shown=Math.floor(g.tick/6);status()}
    }
    view.draw(time,follow)
  }
  requestAnimationFrame(frame)
}
await ready
enable(read('sound',true))
setup('preview')
function fromLink(){
  if(location.hash){
    try{openPayload(decode(location.hash))}
    catch(err){toast(err.message)}
    history.replaceState(null,'',location.pathname+location.search)
  }
}
fromLink()
window.onhashchange=fromLink
requestAnimationFrame(frame)
