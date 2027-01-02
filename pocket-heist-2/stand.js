// What keeps the progress alive outside of localStorage, which Safari empties after seven days of use without this site:
// the browser is asked to keep it, the address carries it, and now and then there is a card with it for the photos.
import {pack,unpack,kept,isSave} from './save.js'
import {read} from './share.js'
import {sketch,png} from './karte.js'
export const standing=()=>pack(k=>read(k,false)===true)
// The move to the own domain. From then on the old address leads there and takes the save along behind the # (no server sees that part),
// where the game asks as with any save in the address. Nothing is deleted here. A link to a level, a replay or to more than is kept here
// goes first: the own save stays where it is and comes along the next time. Set MOVED only when the domain serves this version or a newer one.
const MOVED=false,OLD='sxxs.github.io',HOME='https://nurnochdreikerne.de/'
export function onward({hostname,search,hash}=location,moved=MOVED){
  if(!moved||hostname!==OLD)return
  let link=hash
  if(isSave(hash))try{if(unpack(hash).every(k=>read(k,false)===true))link=''}catch{link=''}
  const code=link?'':standing()
  return HOME+search+(link||code&&'#'+code)
}
const won=has=>Array.from({length:24},(_,i)=>i).filter(i=>has('won'+i)),here=()=>won(k=>read(k,false)===true)
const set=hash=>{try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}} // Safari refuses after a hundred in half a minute
// The save stands in the address, so that a reload, a bookmark and an open tab still have it. Not in trial levels and not in
// the single file. Without a mission won there is nothing worth keeping.
export function address(){
  if(open||location.protocol==='file:'||/[?&]probe=/.test(location.search)||!here().length)return
  const hash='#'+standing()
  if(location.hash!==hash)set(hash)
}
let open=null // the save in the address that waits for an answer, it stays there until then
export const answer=()=>{const code=open;open=null;return code}
export const blank=()=>set('')
let asked=false,due=false
export function noted(k){ // something was stored under this name
  if(!kept.includes(k))return
  if(k.startsWith('won'))persist()
  if(!due)queueMicrotask(()=>{due=false;address()}) // a save that is taken over stores many names at once
  due=true
}
function persist(){ // once per visit. Firefox would show a question of its own, the others decide in silence
  if(asked||/Firefox/.test(navigator.userAgent))return
  asked=true
  try{navigator.storage.persist().catch(()=>{})}catch{}
}
// What a link has that is missing here, only missions count. Nothing: null, and nobody notices that there was a save in it.
export function more(code){
  const list=unpack(code)
  open=list.some(k=>/^(won|schwer)/.test(k)&&!read(k,false))?code:null
  return open&&list
}
const next=(list,all)=>Math.min(list.at(-1)+2,all)
// The link may be the own address after the browser forgot everything, or come from somebody else: nobody but the player knows.
export function question(list,all,btn){
  const there=won(k=>list.includes(k)),mine=here(),count=l=>l.length===1?'1 Mission':l.length+' Missionen'
  return mine.length?['Zwei Spielstände','<p>In der Adresse: '+count(there)+' geschafft.<br>Auf diesem Gerät: '+count(mine)+' geschafft.</p><div class="stack">'+
    btn('take','plus','Beide zusammenlegen','Beide zusammenlegen','primary')+btn('stay','x','Nur meinen behalten','Nur meinen behalten')+'<small>Beim Zusammenlegen geht nichts verloren, was du hier geschafft hast.</small></div>']:
    ['Weiterspielen?','<p>In der Adresse steht noch ein Spielstand: '+count(there)+' geschafft.</p><div class="stack">'+
    btn('take','play','Weiter bei Mission '+next(there,all),'Weiter bei Mission '+next(there,all),'primary')+btn('stay','rotate-ccw','Von vorn','Von vorn')+'<small>Hat dir jemand anderes den Link geschickt? Mit „Von vorn“ fängst du selbst bei Mission 1 an.</small></div>']
}
// The card (karte.js). The picture is ready before anybody taps: Safari opens its share sheet only directly in a tap.
const after=['dach','film1','film2'] // the films after missions 3, 6 and 11
export const offers=id=>after.includes(id)&&here().length&&!read('karten',[]).includes(id)
const device=/iPhone|iPod|Android.*Mobile/.test(navigator.userAgent)?'das Handy':/iPad/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1?'das Tablet':'der Browser'
const app=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches
let file,shown
export function card(btn,unasked){
  return '<div class="card"><img alt="Spielstandkarte mit Code und QR-Code"><div><p>Falls '+device+' deinen Spielstand einmal vergisst: Mit diesem Bild spielst du weiter, wo du warst. Hebe es '+(device==='der Browser'?'gut':'bei deinen Fotos')+' auf.</p>'+
    (app()?'<p>Beim Scannen öffnet sich Safari. Hier in der App tippst du den Code stattdessen ein.</p>':'')+
    '<div class="stack">'+btn('keepCard','download','Bild sichern','Bild sichern','primary')+(unasked?btn('close','chevron-right','Weiter','Weiter'):btn('saving','arrow-left','Zurück','Zurück'))+'</div><p id="feedback"></p></div></div>'
}
export const fill=async box=>{ // draws it into the dialog
  file=null
  const save=box.querySelector('.primary'),img=box.querySelector('img'),code=standing(),home=location.protocol==='file:'?document.querySelector('[property="og:image"]').content.split('art/')[0]:location.origin+location.pathname
  save.disabled=true
  try{
    file=new File([await png(await sketch({code,mission:here().at(-1)+1,url:home+'#'+code}))],'Einheit-Eins-Spielstand.png',{type:'image/png'})
    URL.revokeObjectURL(shown);img.src=shown=URL.createObjectURL(file);save.disabled=false
  }catch{ // no picture, then the code alone
    img.replaceWith(Object.assign(document.createElement('b'),{textContent:code}))
    save.remove()
  }
}
export const keepCard=async say=>{
  if(!file)return
  if(navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]})}
    catch(err){if(err.name!=='AbortError')say('Das hat nicht geklappt. Halte den Finger auf das Bild, dann kannst du es sichern.')}
    return
  }
  Object.assign(document.createElement('a'),{href:shown,download:file.name}).click()
  say('Das Bild liegt jetzt bei deinen Downloads.')
}
