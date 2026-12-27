import {icon, mascot} from './art.js'
import {pick, decks, daily, optionsFor} from './tasks.js'
import {magnet, compare, names, colors} from './geometry.js'
import {Board, preview, die, shapeIcon} from './board.js?v=1.3.0'
import {click, roll, drum, clack, crash, celebrate, setMix, unlock, stageMode} from './effects.js?v=1.1.0'
import {simulation} from './stage.js?v=1.3.0'


const $ = selector => document.querySelector(selector)
const main = $('main')
const dialog = $('dialog')
const modes = {
  creative: ['Kreativ','Baue dein Motiv aus den Formen, die du würfelst.', 'Solo'],
  together: ['Gleichgedacht','Gleiche Würfe, zwei Bilder. Wie ähnlich denkt ihr?', 'Zu zweit'],
  tower: ['Wackelwerk','Baue dein Motiv. Bleibt es fünf Sekunden stehen?', 'Solo'],
  cinema: ['Kopfkino','Du baust im Geheimen. Wer erkennt dein Motiv?', 'Zu zweit'],
}
function home(){
  document.body.className = ''
  main.innerHTML = `
    <section class="hero">
      <div>
        <h1>Würfel dir<br>die <em>Welt!<svg aria-hidden="true" viewBox="0 0 270 27"><path d="M5 22Q95-6 263 10Q147 7 64 24"/></svg></em></h1>
        <p>Sechs Formen, ein Würfel<br>und deine Fantasie.</p>
      </div>
      <img src="giraffe.svg?v=1.3.0" alt="Eine Giraffe aus bunten Formen mit einem kleinen Vogel auf dem Rücken">
    </section>
    <section class="modes" aria-label="Spielmodus wählen">
      ${Object.entries(modes).map(([id,[title,desc,players]])=>`
        <button data-mode="${id}" class="card ${id}">
          <span class="row">${mascot(id)}<span class="tag">${icon(players==='Solo'?'solo':'duo')}${players}</span></span>
          <strong>${title}</strong><span class="desc">${desc}</span>
          <span class="go">${icon('arrow')}</span>
        </button>`).join('')}
    </section>
    <button class="daily" data-mode="daily">${icon('calendar')}<b>Tagesauftrag</b><span>Jeden Tag ein neues Motiv</span>${icon('arrow')}</button>`
}
$('#gallery').innerHTML = icon('gallery')+'<span>Galerie</span>'
$('#help').innerHTML = icon('help')
home()


const labels={...Object.fromEntries(Object.entries(modes).map(([k,v])=>[k,v[0]])),daily:'Tagesauftrag'}
const instructions={
  creative:'Du bekommst immer nur einen Wurf zu sehen. Was machst du daraus?',
  together:'Baut nacheinander am selben Gerät. Denk beim Bauen wie dein Gegenüber! Beide bekommen dieselben Würfe. Am Ende vergleichen wir die Umrisse.',
  tower:'Baue dein Motiv auf dem Sockel. Dann wirkt die Schwerkraft. Nach fünf Sekunden muss die Figur ruhig stehen, ohne dass ein Teil herunterfällt.',
  cinema:'Nur du darfst jetzt schauen! Nach dem Bauen gibst du das Gerät weiter. Dein Gegenüber muss aus vier Aufträgen den richtigen erraten.',
  daily:'Heute bekommen alle dasselbe Motiv und dieselben zwölf Würfe.'
}
let game=null,board=null,snap,target,phase='home',toastTimer
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem('formidable:'+key))??fallback}catch{return fallback}
}
function save(key,value){
  try{localStorage.setItem('formidable:'+key,JSON.stringify(value));return true}catch{return false}
}
let album=read('album',[])
if(!Array.isArray(album))album=[]
const oldSound=read('sound',true)
const channels={music:'Musik',effects:'Effekte'}
const mix={music:read('music',oldSound?36:0),effects:read('effects',oldSound?75:0)}
const last={music:36,effects:75}
function updateMix(){
  setMix(mix.music,mix.effects)
  $('#sound').innerHTML=icon(mix.music||mix.effects?'sound':'muted')
  $('#sound').setAttribute('aria-label','Musik und Effekte')
  for(const key of Object.keys(channels)){
    const row=$('#'+key)
    if(!row)continue
    row.querySelector('input').value=mix[key]
    row.querySelector('button').innerHTML=icon(mix[key]?'sound':'muted')
    row.querySelector('button').setAttribute('aria-pressed',String(mix[key]>0))
    row.querySelector('output').textContent=mix[key]+' %'
  }
}
updateMix()
$('#sound').onclick=()=>{
  modal('Tonstudio',`
    <p>„Papierjazz“ · Kontrabass, Besen und Streicher</p>
    ${Object.entries(channels).map(([key,title])=>`
      <div class="channel" id="${key}">
        <div class="row"><label for="${key}Level">${title}</label><output></output></div>
        <div class="row"><button class="pill" aria-label="${title} an oder aus"></button>
        <input type="range" min="0" max="100" step="1" id="${key}Level"></div>
      </div>`).join('')}
    <button class="action" id="done">Fertig ${icon('check')}</button>`,game?.mode)
  updateMix()
  for(const key of Object.keys(channels)){
    const row=$('#'+key)
    function changeLevel(level){
      if(mix[key])last[key]=mix[key]
      mix[key]=level
      save(key,level)
      updateMix()
      unlock()
    }
    const slider=row.querySelector('input')
    slider.oninput=()=>changeLevel(Number(slider.value))
    slider.onchange=()=>{if(key==='effects')clack()}
    row.querySelector('button').onclick=()=>{
      changeLevel(mix[key]?0:last[key])
      if(key==='effects')clack()
    }
  }
  $('#done').onclick=()=>dialog.close()
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  unlock()
  if(!button.matches('#place,#start,.channel button'))click()
},true)
function toast(text){
  $('#toast').textContent=text
  $('#toast').className='visible'
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('#toast').className='',2600)
}
function modal(title,content,mode='creative'){
  dialog.className=mode
  dialog.innerHTML=`<button class="pill close" aria-label="Schließen">${icon('close')}</button><h2 id="modalTitle">${title}</h2>${content}`
  $('.close').onclick=()=>dialog.close()
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function reset(){
  stageMode(false)
  dialog.close()
  phase='home'
  game=null
  board?.destroy()
  board=null
  $('#gallery').hidden=false
  $('#help').hidden=false
  home()
}
$('#home').onclick=()=>{
  if(phase==='home'||phase==='result')return reset()
  modal('Aufhören?',`<p>Der aktuelle Bau geht verloren.</p>
    <div class="buttons"><button class="action" id="stay">Weiterspielen</button><button id="leave">Runde beenden</button></div>`)
  $('#stay').onclick=()=>dialog.close()
  $('#leave').onclick=reset
}
const legend=()=>`<div class="legend">${names.map((name,i)=>`<span title="${name}">${shapeIcon(i)}${i+1}</span>`).join('')}</div>`
$('#help').onclick=()=>{
  modal('So geht’s',`
    ${game?`<p><b>${labels[game.mode]}</b> · ${instructions[game.mode]}</p>`:''}
    ${legend()}
    <p><b>1. Würfeln</b> · Jede Zahl steht für eine Form. Nach dem Legen würfelt das Spiel automatisch weiter.</p>
    <p><b>2. Anlegen</b> · Zieh die Form oder tippe aufs Blatt. Die erste Form ist frei, danach rastet jede an einer anderen ein. Du kannst drehen und die Größe wechseln.</p>
    <p><b>3. Festlegen</b> · Mit „Legen“ sitzt der Stein. Der Zurück-Pfeil nimmt den letzten Zug zurück, die Würfe bleiben gleich.</p>
    <details><summary>Tastatur</summary><p>Pfeile bewegen, Q und E drehen, G wechselt die Größe. Eingabe legt, Rücktaste nimmt zurück.</p></details>
    <button class="action" id="okay">Alles klar ${icon('check')}</button>`,game?.mode)
  $('#okay').onclick=()=>dialog.close()
}
main.onclick=e=>{
  const mode=e.target.closest('[data-mode]')?.dataset.mode
  if(mode)setup(mode)
}
function setup(mode){
  const fixed=mode==='daily'?daily():null
  let deck='Gemischt', count=12
  modal(labels[mode],`
    <div class="intro">${mascot(fixed?'creative':mode)}<p>${instructions[mode]}</p></div>
    ${fixed?`<div class="brief"><b>Heute</b><strong>${fixed.word}</strong></div>`:`
    <label class="row">Aufträge<select id="deck">${['Gemischt',...Object.keys(decks),...(mode==='cinema'?[]:['Eigener Auftrag'])].map(k=>`<option>${k}</option>`).join('')}</select></label>
    <div class="brief" id="brief"><strong id="word"></strong><button class="pill" id="shuffle" aria-label="Anderer Auftrag">${icon('turn')}</button></div>
    <input id="custom" hidden aria-label="Dein Auftrag" maxlength="48" placeholder="Dein eigener Bauauftrag" autocomplete="off">
    <div class="row" id="length">Formen<div class="choices">${[8,12,18].map(n=>`<button aria-pressed="${n===count}">${n}</button>`).join('')}</div></div>`}
    <button class="action" id="start"><img src="dice.svg" alt="">${fixed?'12 Formen · ':''}Loswürfeln</button>`,mode)
  if(!fixed){
    const refresh=()=>{
      deck=$('#deck').value
      const custom=deck==='Eigener Auftrag'
      $('#custom').hidden=!custom
      $('#brief').hidden=custom
      if(custom)$('#custom').focus()
      else $('#word').textContent=pick(deck)
    }
    $('#shuffle').onclick=refresh
    $('#deck').onchange=refresh
    $('#length').onclick=e=>{
      if(!e.target.matches('button'))return
      count=Number(e.target.textContent)
      for(const b of $('#length').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===e.target))
    }
    refresh()
  }
  $('#start').onclick=()=>{
    const word=fixed?.word??(deck==='Eigener Auftrag'?$('#custom').value.trim():$('#word').textContent)
    if(!word){$('#custom').focus();return}
    game={mode,word,rolls:fixed?.rolls??Array.from({length:count},()=>Math.floor(Math.random()*6))}
    dialog.close()
    play()
  }
}

function play(){
  phase='play'
  const {mode,word,first}=game
  const tower=mode==='tower'
  $('#gallery').hidden=true
  $('#help').hidden=false
  document.body.className='playing'
  main.innerHTML=`
    <section class="workshop ${mode}">
      <div class="heading">
        <button class="pill" id="back" aria-label="Zur Startseite">${icon('back')}</button>
        <div><small>${labels[mode]}${mode==='together'?' · Person '+(first?2:1):''}</small><h2 id="task"></h2></div>
        <button id="undo" class="pill" aria-label="Zug zurück" title="Zug zurück">${icon('undo')}</button>
      </div>
      <div class="paper">
        <canvas aria-label="Baufläche – tippen oder ziehen"></canvas>
        ${tower?'<div class="lights"></div>':'<div class="binding"></div>'}
        <div id="hint"></div>
        <div class="curtain left"></div><div class="curtain right"></div><div id="countdown" role="status"></div>
      </div>
      <aside>
        <div id="progress"></div>
        <div id="roll" aria-live="polite"></div>
        ${legend()}
        <div class="tools">
          <div class="choices"><button id="small">Klein</button><button id="big">Groß</button></div>
          <div class="choices rotate"><button id="ccw" aria-label="Links drehen">${icon('turn')}</button><b id="angle"></b><button id="cw" aria-label="Rechts drehen">${icon('turn')}</button></div>
        </div>
        <button class="action" id="place"></button>
      </aside>
    </section>`
  $('#task').textContent=word
  $('#back').onclick=()=>$('#home').click()
  $('#undo').onclick=undo
  $('#ccw').onclick=()=>change(-15)
  $('#cw').onclick=()=>change(15)
  $('#small').onclick=()=>change(0,.6)
  $('#big').onclick=()=>change(0,1)
  $('#place').onclick=place
  board=new Board($('canvas'),tower,move)
  next()
}
function next(previous){
  const i=board.placed.length,n=game.rolls.length,type=game.rolls[i]
  const tower=game.mode==='tower'
  board.active=previous??{type,size:1,angle:0,x:0,y:0}
  const last=board.placed.at(-1)
  target=previous?[previous.x,previous.y]:last?[last.x,last.y-104]:[0,0]
  change(0)
  $('#progress').innerHTML=`<div class="row"><b>Form ${i+1} von ${n}</b><span>${Math.round(i/n*100)} %</span></div><div class="steps">${game.rolls.map((t,j)=>`<i style="background:${j<i?colors[t]:j===i?'var(--ink)':'transparent'}"></i>`).join('')}</div>`
  $('#roll').innerHTML=die(type)+`<div><small>Gewürfelt</small><strong>${names[type]}</strong></div>`
  $('.legend').querySelectorAll('span').forEach((el,j)=>el.classList.toggle('selected',type===j))
  $('#place').innerHTML=(i+1<n?'Legen':tower?'Standprobe':game.mode==='cinema'||(game.mode==='together'&&!game.first)?'Weitergeben':'Fertig')+icon('check')
  $('#undo').disabled=!i
  $('#hint').textContent=i>1?'':i?'Die Form rastet automatisch ein.':tower?'Zieh die Form auf dem Sockel.':'Zieh die Form oder tippe aufs Blatt.'
  if(!previous)roll(i ? .105 : 0)
}
function move(point){
  target=point
  const p=board.active
  if(!p)return
  ;[p.x,p.y]=snap(point)
  board.draw()
}
function change(degrees,size){
  const p=board.active
  if(size)p.size=size
  p.angle=p.type===2?0:(p.angle+degrees+360)%360
  snap=magnet(board.placed,p,board.tower)
  move(target)
  board.reframe()
  $('#angle').textContent=p.angle+'°'
  $('#cw').disabled=$('#ccw').disabled=p.type===2
  $('#small').setAttribute('aria-pressed',String(p.size===.6))
  $('#big').setAttribute('aria-pressed',String(p.size===1))
}
function undo(){
  if(phase!=='play'||!board.placed.length)return
  next(board.placed.pop())
  board.reframe(true)
}
function place(){
  if(phase!=='play'||board.drag)return
  clack()
  board.mark()
  board.placed.push(board.active)
  board.active=null
  if(board.placed.length<game.rolls.length)return next()
  board.reframe(true)
  game.pieces=board.placed
  if(game.mode==='tower')return standTest()
  if(game.mode==='together'&&!game.first){
    game.first=game.pieces
    return pass()
  }
  if(game.mode==='cinema')return pass()
  if(game.first)game.score=compare(game.first,game.pieces)
  finish()
}
document.addEventListener('keydown',e=>{
  if(dialog.open||phase!=='play'||e.ctrlKey||e.altKey||e.metaKey)return
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(dir){
    move(target.map((v,i)=>v+dir[i]*(e.shiftKey?2:12)))
    board.reframe()
  }else if(e.key==='Backspace')undo()
  else if(e.key==='Enter'&&document.activeElement===document.body){if(!e.repeat)place()}
  else if(e.key.toLowerCase()==='g')change(0,board.active.size===1 ? .6 : 1)
  else if(['q','e'].includes(e.key.toLowerCase()))change(e.key.toLowerCase()==='q'?-15:15)
  else return
  e.preventDefault()
})

function standTest(replay=false){
  phase='show'
  stageMode(true)
  $('#help').hidden=true
  $('#undo').disabled=true
  const scene=simulation(game.pieces)
  const intro=replay?500:2600
  const speed=replay ? .5 : 1
  const paper=$('.paper')
  document.body.classList.add('showtime')
  paper.classList.add('stage')
  board.stageFrame=game.pieces
  board.dark=true
  paper.insertAdjacentHTML('beforeend','<div class="footlights"></div>')
  board.draw()
  $('#hint').textContent=''
  $('aside').innerHTML=`<section class="theatre"><div class="watch" aria-hidden="true"><div class="dial"><b>5,0</b><i></i></div></div><div><small>Standprobe</small><h2>Hält das?</h2><p>5 Sekunden mit Schwerkraft</p></div></section>`
  if(replay){
    $('.theatre h2').textContent='Zeitlupe'
    $('.theatre p').textContent='Halbe Geschwindigkeit'
  }
  const watch=$('.watch')
  const digits=watch.querySelector('b')
  let time=0,last=performance.now(),beat=-1,drop=false,verdict=false
  const testBoard=board
  function step(now){
    if(phase!=='show'||board!==testBoard)return
    if(!dialog.open&&!document.hidden)time+=Math.min(now-last,80)
    last=now
    const elapsed=(time-intro-450)*speed
    const tick=Math.floor(time/800)
    if(time<intro&&!replay){
      if(beat!==tick){
        beat=tick
        drum()
        $('#countdown').innerHTML=`<strong>${['3','2','1',''][beat]}</strong>`
      }
    }else{
      if(!paper.classList.contains('live')){
        paper.classList.add('live')
        $('#countdown').textContent=''
        drum()
      }
      if(elapsed>0&&!verdict){
        board.placed=scene.advance(elapsed)
        board.draw()
        const {standing,fallen}=scene.result()
        const remaining=Math.max(0,5000-elapsed)
        watch.style.setProperty('--sweep',360-remaining*.072+'deg')
        const text=(Math.ceil(remaining/100)/10).toFixed(1).replace('.',',')
        if(digits.textContent!==text)digits.textContent=text
        if(fallen&&!drop){
          drop=true
          crash()
          paper.classList.add('shake')
          $('.theatre h2').textContent='Oh je…'
        }
        if(elapsed>=5000){
          verdict=true
          game.standing=standing
          game.fallen=fallen
          game.after=board.placed.filter(p=>p.y<=20)
          paper.classList.add(standing?'success':'fail')
          $('#countdown').innerHTML='<strong>'+(standing?'Steht!':fallen?'Krach!':'Wackelt!')+'</strong>'
          $('.theatre h2').textContent=standing?'Geschafft!':'Auweia!'
          if(standing)celebrate()
          else drum()
        }
      }
      if(elapsed>=5000+speed*1550)return finish(replay)
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
function leaveBoard(){
  stageMode(false)
  board?.destroy()
  board=null
  $('#help').hidden=false
  document.body.className=''
}
function pass(){
  phase='pass'
  leaveBoard()
  const quiz=game.mode==='cinema'
  main.innerHTML=`<section class="sheet ${game.mode}">
    ${mascot(game.mode)}<h2>Bitte weitergeben!</h2>
    <p>${quiz?'Jetzt darf die zweite Person raten. Welcher Auftrag steckt hinter dem Bild?':'Person 2 ist dran. Gleicher Auftrag, dieselben Würfe. Wie hat die erste Person wohl gebaut?'}</p>
    <button class="action" id="ready">Ich bin bereit ${icon('arrow')}</button>
  </section>`
  $('#ready').onclick=quiz?guess:play
}
function guess(){
  phase='guess'
  main.innerHTML=`<section class="sheet cinema">
    <h2>Was ist das?</h2>
    <canvas class="drawing" width="800" height="510"></canvas>
    <div class="answers"></div>
  </section>`
  preview($('.drawing'),game.pieces)
  for(const word of optionsFor(game.word)){
    const b=document.createElement('button')
    b.className='action'
    b.textContent=word
    b.onclick=()=>{game.guess=word;finish()}
    $('.answers').append(b)
  }
}
function outcome(entry){
  switch(entry.mode){
    case 'together':return entry.score+' % Übereinstimmung'
    case 'cinema':return entry.guess===entry.word?'Richtig geraten!':'Daneben! Dein Tipp war „'+entry.guess+'“.'
    case 'tower':
      if(entry.height)return `Steht! ${entry.height} cm` // Legacy height challenge
      return entry.standing?'Standprobe bestanden!':entry.fallen?'Eingestürzt!':'Noch zu wackelig!'
    case 'daily':return 'Tagesauftrag geschafft!'
    default:return 'Formidable!'
  }
}
function stagePictures(){
  return `<div class="pair"><div><canvas class="drawing" width="650" height="620"></canvas>Bauplan</div><div><canvas class="drawing" width="650" height="620"></canvas>Nach 5 Sekunden</div></div>`
}
function paintStage(entry,canvases){
  const frame=entry.pieces.concat(entry.after)
  preview(canvases[0],entry.pieces,null,frame)
  preview(canvases[1],entry.after,null,frame)
}
function drawings(entry){
  if(entry.after)return stagePictures()
  return entry.first?`<div class="pair"><div><canvas class="drawing" width="650" height="560"></canvas>Person 1</div><div><canvas class="drawing" width="650" height="560"></canvas>Person 2</div></div>
    <button id="overlay" class="pill">Übereinanderlegen</button>
    <p class="note">Wir zentrieren beide Bilder und gleichen die Größe an. Je mehr Fläche sich deckt, desto höher euer Wert. Grün zeigt, wo ihr euch einig seid.</p>`:
    '<canvas class="drawing" width="920" height="600"></canvas>'
}
function paintDrawings(entry){
  const canvases=document.querySelectorAll('.drawing')
  if(entry.after)return paintStage(entry,canvases)
  if(!entry.first)return preview(canvases[0],entry.pieces)
  const pair=$('.pair')
  preview(pair.querySelector('canvas'),entry.first)
  preview(pair.querySelector('div:last-child canvas'),entry.pieces)
  $('#overlay').onclick=()=>{
    const combined=pair.classList.toggle('combined')
    $('#overlay').textContent=combined?'Nebeneinander':'Übereinanderlegen'
    preview(pair.querySelector('canvas'),entry.first,combined?entry.pieces:null)
    pair.firstElementChild.lastChild.textContent=combined?'Blau · Person 1   /   Gelb · Person 2':'Person 1'
  }
}
function finish(replay=false){
  phase='result'
  leaveBoard()
  $('#gallery').hidden=false
  const entry=game
  entry.date=new Date().toLocaleDateString('de-DE')
  if(!replay)album=[entry,...album].slice(0,30)
  const stored=save('album',album)
  const tower=entry.mode==='tower'
  main.innerHTML=`<section class="sheet result ${entry.mode}">
    <small>${labels[entry.mode]} · ${entry.pieces.length} Formen</small>
    <h2></h2><h3></h3>
    ${drawings(entry)}
    <div class="buttons">
      <button class="pill" id="save" aria-label="Bild herunterladen" title="Bild herunterladen">${icon('download')}</button>
      <button class="action" id="again">${tower?'Neuer Auftrag':'Noch mal'} ${icon('turn')}</button>
    </div>
    <div class="resultLinks"><button id="menu">${icon('back')} Startseite</button>
    ${tower?'<button id="retry">Umbauen</button><button id="slow">Zeitlupe</button>':''}</div>
    <p class="note">${stored?'In deiner Galerie auf diesem Gerät gespeichert.':'Speicher gesperrt oder voll. Lade dein Bild herunter.'}</p>
  </section>`
  $('.sheet h2').textContent=outcome(entry)
  $('.sheet h3').textContent=entry.word
  paintDrawings(entry)
  $('#menu').onclick=reset
  $('#save').onclick=()=>download(entry)
  $('#again').onclick=()=>setup(entry.mode)
  if(tower)$('#slow').onclick=()=>{
    play()
    board.placed=entry.pieces
    board.active=null
    board.reframe(true)
    standTest(true)
  }
  if(tower)$('#retry').onclick=()=>{
    game={...entry,pieces:entry.pieces.slice()}
    play()
    board.placed=game.pieces.slice(0,-1)
    next({...game.pieces.at(-1)})
    board.reframe(true)
  }
  if(!tower&&(!entry.guess||entry.guess===entry.word))celebrate()
  else if(!tower)drum()
}
const stock=new Image()
stock.src='grain.webp'
function download(entry){
  const c=document.createElement('canvas')
  c.width=1500;c.height=1100
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fcf8ec'
  ctx.fillRect(0,0,c.width,c.height)
  if(stock.naturalWidth){
    ctx.save()
    ctx.globalAlpha=.095
    ctx.globalCompositeOperation='multiply'
    ctx.fillStyle=ctx.createPattern(stock,'repeat')
    ctx.fillRect(0,0,c.width,c.height)
    ctx.restore()
  }
  if(entry.mode!=='tower'){
    ctx.fillStyle='#7898ae58'
    for(let x=45;x<1500;x+=32)for(let y=160;y<875;y+=32){
      ctx.beginPath()
      ctx.arc(x,y,1.8,0,Math.PI*2)
      ctx.fill()
    }
  }
  ctx.fillStyle='#22201f'
  ctx.textAlign='center'
  ctx.font='600 76px Fredoka'
  ctx.fillText(entry.word,750,110,1360)
  const pics=entry.after?[entry.pieces,entry.after]:entry.first?[entry.first,entry.pieces]:[entry.pieces]
  pics.forEach((ps,i)=>{
    const image=document.createElement('canvas')
    image.width=1450/pics.length;image.height=750
    if(entry.after){
      preview(image,ps,null,entry.pieces.concat(entry.after))
      ctx.font='600 34px Fredoka'
      ctx.fillText(i?'Nach 5 Sekunden':'Bauplan',25+(i+.5)*image.width,880)
    }else preview(image,ps)
    ctx.drawImage(image,25+i*image.width,150)
  })
  ctx.font='600 44px Fredoka'
  ctx.fillText(labels[entry.mode]+' · '+outcome(entry),750,955,1400)
  ctx.font='500 33px Familjen'
  ctx.fillText('Formidable!   /   '+entry.date,750,1030)
  const link=document.createElement('a')
  link.download='Formidable-'+entry.date+'.png'
  link.href=c.toDataURL()
  link.click()
}
$('#gallery').onclick=gallery
function gallery(){
  modal('Galerie',album.length?`<p>Deine letzten 30 Werke auf diesem Gerät.</p><div class="album"></div>`:'<p>Hier ist noch Platz für dein erstes Werk. Jede fertige Runde landet automatisch in der Galerie.</p>')
  for(const entry of album){
    const button=document.createElement('button')
    button.innerHTML='<canvas width="360" height="230"></canvas><b></b><small></small>'
    button.querySelector('b').textContent=entry.word
    button.querySelector('small').textContent=labels[entry.mode]
    preview(button.querySelector('canvas'),entry.pieces,null,entry.mode==='tower'?entry.pieces:null)
    button.onclick=()=>{
      modal('',`<p></p>${entry.after?stagePictures():'<canvas width="760" height="500"></canvas>'}
        ${entry.first?'<canvas width="760" height="500"></canvas>':''}
        <div class="buttons"><button class="pill" id="return" aria-label="Zur Galerie">${icon('back')}</button><button class="action" id="png">PNG ${icon('download')}</button><button class="pill" id="delete" aria-label="Werk löschen">${icon('bin')}</button></div>`,entry.mode)
      $('#modalTitle').textContent=entry.word
      $('dialog p').textContent=entry.date+' · '+outcome(entry)
      if(entry.after)paintStage(entry,dialog.querySelectorAll('canvas'))
      else preview($('dialog canvas'),entry.first||entry.pieces)
      if(entry.first)preview($('dialog canvas:last-of-type'),entry.pieces)
      $('#return').onclick=gallery
      $('#png').onclick=()=>download(entry)
      $('#delete').onclick=()=>{
        modal('Werk löschen?',`<p>Dieses Werk aus der Galerie entfernen?</p><div class="buttons"><button class="action" id="keep">Behalten</button><button id="remove">Löschen</button></div>`)
        $('#keep').onclick=gallery
        $('#remove').onclick=()=>{
          album=album.filter(item=>item!==entry)
          if(!save('album',album))toast('Änderung nur für diese Sitzung.')
          gallery()
        }
      }
    }
    $('.album').append(button)
  }
}
