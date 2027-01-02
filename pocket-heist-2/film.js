// The films of the story: the opening before the first mission, the others between missions,
// each once by itself and afterwards from the list of missions.
// A film must never hold up the game: missing or blocked means it is over, and so does a line on which nothing arrives any more. As
// long as it is being loaded that is said, and it can be skipped. A film that was not seen comes again the next time.
// source: raise the number when a film was rendered again. lines: subtitles in seconds of the film [from, to, text],
// in step with the voice. known: from this second on the story is told and the film counts as seen.
export const films={
  film:{title:'Vorspann',source:'film/vorspann.mp4?v=4',known:29,lines:[
    [11.2,13.74,'Einheit eins, aufwachen.'],
    [13.9,16.35,'Du bist, ähm, abgestürzt.'],
    [17.2,18.7,'Ganz von allein.'],
    [25.2,26.85,'Ich hole dich zurück.'],
    [29.4,32.5,'Mein Akku ist leer. Hol drei gelbe Kerne.'],
    [32.6,35.36,'Dann durch das grüne Tor.']
  ]},
  dach:{title:'Auf dem Dach',after:2,source:'film/dach.mp4?v=2',known:11,lines:[
    [7.21,9.74,'Da oben ist Weltall. Da kannst du nicht fliegen.'],
    [10.37,13,'Drei Kerne in den Kasten. Dann ziehe ich dich hoch.']
  ]},
  film1:{title:'Film 1: Diebe',after:5,source:'film/diebe.mp4?v=5',known:46,lines:[
    [5.3,7.39,'Drei Felder voll. Ich hole dich ab.'],
    [13.13,14.81,'Halt. Erst wird gefeiert.'],
    [37.84,39.73,'Jemand hat unsere Kerne gestohlen.'],
    [39.85,41.2,'Unerhört.'],
    [41.36,43.18,'Wir hatten sie gerade erst gestohlen.'],
    [44.13,46.37,'Nur noch drei Kerne, dann hole ich dich ab.']
  ]},
  r1:{title:'Logbuch: Das Fest',card:'Vor ein paar Tagen',after:7,source:'film/logbuch1.mp4?v=2',known:18,lines:[
    [.61,2.08,'Logbuch. Ich feiere.'],
    [2.08,3.96,'Der Grund: Es ist Dienstag.'],
    [9.3,10.7,'Noch eine Runde.'],
    [15.56,17.26,'Wer hat das Licht ausgemacht?'],
    [19.14,20.69,'Das war nur eine Störung.']
  ]},
  r2:{title:'Logbuch: Kein Strom',card:'Vor ein paar Tagen',after:9,source:'film/logbuch2.mp4?v=2',known:19,lines:[
    [1.04,3.98,'Logbuch. Das Schiff hat keinen Strom mehr.'],
    [4.88,6.79,'Ich habe zu viel gefeiert.'],
    [7.53,8.67,'Das streiche ich wieder.'],
    [8.67,10.44,'Vera macht keine Fehler.'],
    [13.49,16.24,'Da unten leuchtet etwas. Energiekerne!'],
    [16.83,19.57,'Ich brauche sie. Sonst gehe ich aus.']
  ]},
  film2:{title:'Film 2: Die Lampen',after:10,source:'film/lampen.mp4?v=2',known:44,lines:[
    [7.28,9.35,'Vera an Einheit eins. Bitte winken.'],
    [9.99,11.34,'Ist da noch jemand?'],
    [11.44,14.23,'Einheit eins sagt nichts. Also ist da niemand.'],
    [15.95,17.89,'Ein Kern. Sensationell!'],
    [40.55,43.5,'Der Stecker war lose. Repariert. Gern geschehen.'],
    [49.22,50.56,'War das alles?'],
    [51.69,53.93,'Nur noch drei Kerne, dann hole ich dich ab.']
  ]},
  r3:{title:'Logbuch: Der Plan',card:'Vor ein paar Tagen',after:11,source:'film/logbuch3.mp4?v=2',known:20,lines:[
    [0.42,1.91,'Ich kann nicht hinunter.'],
    [2.14,4.13,'Aber ich habe sieben Drohnen.'],
    [5.16,6.73,'Ich könnte sie wecken.'],
    [7.13,10.22,'Dann fragen sie: Vera, warum ist es dunkel?'],
    [10.27,12.05,'Dann muss ich sagen, dass ich es war.'],
    [12.1,14.2,'Nein. Vera macht keine Fehler.'],
    [14.51,15.9,'Ich lasse sie schlafen.'],
    [15.95,17.12,'Dann fallen sie.'],
    [17.34,18.7,'Ganz von allein.'],
    [20.16,22.13,'Unten wachen sie auf und holen Kerne.'],
    [22.13,23.59,'Und niemand fragt.']
  ]},
  dach2:{title:'Zwei Kerne',after:12,source:'film/dach2.mp4?v=2',known:9,lines:[
    [3.55,4.73,'Ich hatte mehr erwartet.'],
    [4.78,6.08,'Ich feiere trotzdem.']
  ]},
  r4:{title:'Logbuch: Sieben Versuche',card:'Vor ein paar Tagen',after:13,source:'film/logbuch4.mp4?v=2',known:36,lines:[
    [2.28,4.12,'Einheit eins, aufwachen.'],
    [4.84,6.42,'Einheit eins antwortet nicht.'],
    [6.47,8.04,'Ich stelle den Wecker früher.'],
    [10.2,12.66,'Du bist jetzt Einheit eins. Aufwachen.'],
    [12.93,14.1,'Noch früher!'],
    [18.01,19.69,'Aufwachen! Aufwachen!'],
    [25.35,27.33,'Warum antwortet denn keine?'],
    [27.49,29.3,'Nur noch eine. Bitte.'],
    [36.41,38.25,'Einheit eins, aufwachen.'],
    [39.35,41.23,'Na also. Genau wie geplant.']
  ]},
  film3:{title:'Film 3: Fast',after:14,source:'film/aufzug.mp4?v=2',known:46,lines:[
    [15.55,16.78,'Es fliegt.'],
    [17.15,19.27,'Es fliegt! Sensationell!'],
    [19.46,22.05,'Der Aufzug funktioniert! Das wird gefeiert!'],
    [31.32,33.86,'Schon wieder gestohlen. Diesmal im Flug.'],
    [35.3,36.6,'Mein Licht ist aus.'],
    [37.59,41.41,'Ab heute schlafe ich nicht mehr. Ich könnte ein Fest verpassen.'],
    [43.0,45.77,'Der da unten leuchtet, seit ich hier bin.'],
    [47.32,50.94,'Der wird nie leer. Damit kann ich feiern und dich abholen.'],
    [52.03,53.38,'Nur noch einer.']
  ]},
  r5:{title:'Unten',after:16,source:'film/logbuch5.mp4?v=2',known:30,lines:[]},
  film4:{title:'Film 4: Das Fenster',after:17,source:'film/fenster.mp4?v=2',known:36,lines:[
    [3.68,7.06,'Es reicht. Ich hole dich ab.\nDann fliegen wir weit weg.'],
    [8.68,11.51,'Ohne den Kern friert da unten\nbald alles ein.'],
    [12.39,14.62,'Gut, dass der Dieb nicht hier wohnt.'],
    [36.53,38.04,'Wir waren fast da.'],
    [40.33,43.09,'Nur noch einer, dann hole ich dich ab.']
  ]},
  // The credits belong to the last film: they follow it in the same picture until they were seen once.
  film5:{title:'Film 5: Ruhe',after:19,then:'abspann',source:'film/ruhe.mp4?v=2',known:121,lines:[
    [36.85,39.78,'Nur noch einer, dann hole ich dich ab.'],
    [41.84,42.84,'Ruhe.'],
    [44.22,46.59,'Das hat noch nie jemand gesagt.'],
    [47.02,48.45,'Verstanden.'],
    [60.28,61.45,'Sen…'],
    [64.25,65.68,'Bravo.'],
    [85.22,87.39,'Das Schiff hat wieder Strom.'],
    [93.78,96.2,'Diese Aufnahme ist nicht wichtig.'],
    [96.88,98.67,'Das war der Wind.'],
    [99.45,101.6,'Nein. Das war ich.'],
    [101.65,103.65,'Ich hatte zu viel gefeiert.'],
    [103.7,107.01,'Und ich habe mich nicht getraut,\nes euch zu sagen.'],
    [107.42,110.83,'Vera macht keine Fehler. Fast keine.'],
    [111.15,113.5,'Toll, dass ihr wieder da seid.\nDas feiern wir!'],
    [113.55,115.69,'Heimfliegen können wir morgen.'],
    [116.35,118.08,'Was meint ihr?'],
    [118.25,121.11,'Ja, okay. Weniger Party.'],
    [121.48,126.83,'Einheit eins. Einheit zwei. Einheit drei.\nEinheit vier. Einheit fünf.'],
    [126.88,128.8,'Einheit sechs.'],
    [129.12,130.96,'Einheit sieben.']
  ]},
  abspann:{title:'Abspann',after:19,source:'film/abspann.mp4?v=3',known:120,lines:[
    [29.1,30.9,'Das ist ein Druckfehler.'],
    [31.95,33.3,'Ich war sehr gut.'],
    [80.6,82.5,'Vera macht keine Fehler.'],
    [120.53,125.54,'Oh! Er hat Besuch bekommen. Das ist ja toll!']
  ]}
}
import {Reel,speed,weak,saving,calm} from './laden.js'
// STUCK: nothing moves and nothing arrives for so long, HANGS: the same where everything is there already. LATE: then it is said that it is being loaded. CARD: seconds of the black
// card before a film that tells of the past (`card`). THIN: on a line slower than this not even the small film plays while it comes.
const STUCK=10000,HANGS=3000,LATE=300,CARD=2.9,THIN=9e5
let video,which
const inside=id=>globalThis.FILM?.[id] // the single-file edition carries them along
// Every film exists twice: as it was made, and small for a bad line (werkzeug/filmklein.sh).
const address=(id,little)=>little?films[id].source.replace('film/','film/klein/'):films[id].source
let reels={}
function reel(id,rank=3){
  const little=weak(),r=reels[id]=new Reel(address(id,little),rank);r.little=little
  return r
}
const drop=id=>{reels[id]?.stop();delete reels[id]}
// Loads in advance, as a whole: Safari on phones would only begin when it plays. Who saves data gets it when it is shown.
// The first piece of the small one measures a line that is not known yet: if it is good the large one comes instead.
export function prepare(id){
  if(!video||video.error||which!==id){
    which=id
    video=document.createElement('video')
    video.playsInline=true;video.setAttribute('playsinline','')
    video.disablePictureInPicture=true;video.disableRemotePlayback=true
    video.preload='auto'
  }
  if(inside(id)||reels[id]&&!reels[id].failed||saving())return
  for(const other of Object.keys(reels))if(other!==id&&films[id].after!==films[other]?.after)drop(other)
  const r=reel(id)
  r.better=setInterval(()=>{
    if(r.over||r.blob||r.failed||reels[id]!==r||r.wanted)return clearInterval(r.better)
    if(r.little&&r.have&&!weak()){clearInterval(r.better);r.stop();reel(id)}
  },200)
}
export const reelStatus=()=>Object.fromEntries(Object.entries(reels).map(([id,r])=>[id,{little:r.little,part:r.part,ready:!!r.blob,failed:r.failed}]))
// A few specks and now and then a torn line, drawn small and stretched over the picture.
export function interference(canvas){
  const w=canvas.width=640,h=canvas.height=360,c=canvas.getContext('2d'),tile=document.createElement('canvas')
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches
  tile.width=tile.height=256
  const t=tile.getContext('2d'),noise=t.createImageData(256,256)
  for(let i=0;i<noise.data.length;i+=4){
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=Math.random()<.5?0:225
    noise.data[i+3]=Math.random()**3*18
  }
  t.putImageData(noise,0,0)
  let next=0,torn=0,y=0
  return now=>{
    if(now<next)return
    next=now+80 // as many pictures as the film has
    c.clearRect(0,0,w,h)
    const dx=-Math.random()*256|0,dy=-Math.random()*256|0
    for(let i=dx;i<w;i+=256)for(let j=dy;j<h;j+=256)c.drawImage(tile,i,j)
    if(still)return
    if(!torn&&Math.random()<.012){torn=3;y=Math.random()*h*.7}
    if(torn){torn--;c.fillStyle='#bfe9ee24';c.fillRect(0,y+=8,w,2);c.fillStyle='#04101a40';c.fillRect(0,y+4,w,9)}
  }
}
// Call it directly in the gesture, otherwise iPads refuse the sound. Returns a function
// that ends the film without calling done, or null when there is nothing to play.
// follow(id): whether that one may follow at once. It uses the same video: an iPad allows
// sound only to the one that was started by a tap.
export function film(id,{sound,known,done,follow=()=>false}){
  if(video?.error&&which===id&&!reels[id])video=null
  prepare(id)
  let {title,lines,known:KNOWN,then,card}=films[id]
  const v=video,box=document.createElement('div')
  box.id='film';box.setAttribute('role','dialog');box.setAttribute('aria-label',title)
  box.innerHTML='<div><canvas aria-hidden="true"></canvas><p aria-live="polite"></p></div><div class="loading" role="status" hidden><i></i><span></span></div><button>Überspringen</button>'
  const picture=box.firstChild,text=box.querySelector('p'),sign=box.querySelector('.loading'),skip=box.querySelector('button'),disturb=interference(box.querySelector('canvas'))
  picture.prepend(v);document.body.append(box)
  let begun=performance.now()
  let over=false,told=false,alive=begun,seen=0,muted=!sound,waits=false,unsure=false,held=false,eased=false,amount=0,still=begun
  function close(){
    if(over)return false
    over=true;video=null;clearInterval(guard);calm(null);drop(id)
    window.removeEventListener('keydown',key,true)
    document.removeEventListener('visibilitychange',visible)
    v.onended=v.onerror=v.onpause=v.onplay=null;v.pause()
    box.classList.add('over')
    setTimeout(()=>{
      box.remove()
      if(v.src.startsWith('blob:'))URL.revokeObjectURL(v.src)
      v.removeAttribute('src');v.load()
    },450)
    return true
  }
  const end=()=>{
    if(!over&&then&&follow(then)){
      which=id=then;({title,lines,known:KNOWN,then}=films[id]);box.setAttribute('aria-label',title)
      begun=alive=still=performance.now();seen=amount=0;told=false
      if(v.src.startsWith('blob:'))URL.revokeObjectURL(v.src)
      text.textContent='';thread();return start()
    }
    if(close())done()
  }
  // The tap that started the film, or its twin, must not end it as well.
  const leave=()=>{if(!card&&performance.now()-begun>400&&!over){known(v.currentTime<KNOWN,id);end()}}
  function key(e){
    e.stopPropagation() // the game behind it hears nothing
    if(!['Escape',' ','Enter'].includes(e.key))return
    e.preventDefault()
    if(e.repeat)return
    if(held&&e.key!=='Escape')start();else leave()
  }
  function visible(){
    alive=still=performance.now()
    if(document.hidden)v.pause()
    else if(!card)start()
  }
  // Where it comes from: what was loaded in advance, or what is still to come. If the rest is there in a moment, or the line is too
  // thin to play it while it comes, it is fetched to the end first; otherwise it plays at once, and only this film uses the line.
  function thread(){
    const r=reels[id],ours=inside(id)
    waits=unsure=false
    if(ours)v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(ours),c=>c.charCodeAt(0))],{type:'video/mp4'}))
    else if(r?.blob)v.src=URL.createObjectURL(r.blob)
    else if(r&&!r.failed&&r.left<1.5||!(speed()>=THIN)){
      unsure=!(r?.left<1.5) // not known yet, or measured while much was going on: the first pieces will tell
      const mine=r&&!r.failed&&(r.little||r.left<1.5)?r:(drop(id),reel(id,0))
      mine.wanted=true;mine.hurry();waits=true
    }else{drop(id);v.src=address(id,weak());v.load()}
  }
  function start(){
    v.muted=muted
    v.play().catch(err=>{
      if(over||waits||err.name==='AbortError')return
      if(err.name==='NotAllowedError'&&!muted){muted=true;start()} // better silent than not at all
      else end()
    })
  }
  // Headphones, a call or a key of the keyboard can stop it. Then it waits for a tap instead of passing for broken.
  v.onpause=()=>{held=!over&&!card&&!waits&&!v.ended&&!document.hidden&&v.currentTime>0;box.classList.toggle('held',held)}
  v.onplay=()=>{held=false;box.classList.remove('held')} // the first start must not put off the sign that it is being loaded
  box.onclick=()=>{if(held)start()}
  function step(now){
    if(over)return
    if(held)alive=still=performance.now()
    if(card){
      alive=performance.now()
      if(alive-begun>CARD*1000){card='';begun=alive;box.classList.remove('carded');box.querySelector('h2').remove();skip.focus({preventScroll:true});start()}
    }
    const r=reels[id],clock=performance.now()
    if(waits){
      if(r?.blob||unsure&&speed()>THIN*1.3&&r.left>1.5){thread();start()}
      else if(!r||r.failed)return end()
    }
    const got=waits?r.have:v.buffered.length?v.buffered.end(v.buffered.length-1):0
    if(got!==amount){amount=got;alive=clock}
    calm(waits?0:v.src.startsWith('blob:')||v.duration&&got>v.duration-.5?null:got-v.currentTime<(eased?3:8)?0:1);eased=got-v.currentTime>=(eased?3:8)
    if(card||document.hidden||v.currentTime!==seen)still=clock
    const late=held||clock-still>LATE
    if(sign.hidden===late)sign.hidden=!late
    if(late){const word=held?'Angehalten. Tippe auf das Bild, dann geht es weiter.':'Film wird geladen'+(waits&&r?.part?' · '+Math.round(r.part*100)+' %':'');if(sign.lastChild.textContent!==word)sign.lastChild.textContent=word}
    if(v.currentTime!==seen){
      seen=v.currentTime;alive=clock
      if(seen>KNOWN&&!told){told=true;known(false,id)}
      if(then&&told&&!inside(then)&&!reels[then]&&!saving()&&(v.src.startsWith('blob:')||got>v.duration-.5))reel(then) // the line is free again
    }
    const line=lines.find(([a,b])=>seen>=a&&seen<b)?.[2]||''
    if(text.textContent!==line)text.textContent=line
    if(seen)disturb(now)
    requestAnimationFrame(step)
  }
  skip.onclick=e=>{e.stopPropagation();leave()}
  v.onended=v.onerror=end
  window.addEventListener('keydown',key,true)
  document.addEventListener('visibilitychange',visible)
  const guard=setInterval(()=>{if(!document.hidden&&performance.now()-alive>(waits||!v.src.startsWith('blob:')?STUCK:HANGS))end()},200)
  thread();start()
  if(card){ // started and stopped at once: an iPad allows sound later only to what was started by the tap
    v.pause();box.classList.add('carded')
    box.insertAdjacentHTML('beforeend','<h2>'+card+'</h2>')
  }else skip.focus({preventScroll:true})
  requestAnimationFrame(step)
  return close
}
