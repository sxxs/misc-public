import {at,dirs,isGuard,cabled,fresh} from './engine.js'
import {read} from './share.js'
const brushes=[
  ['pan','hand','Hand','Verschiebt die Ansicht. Dinge antippen zum Drehen und Löschen oder an einen anderen Platz ziehen. Wachen tragen auf Wunsch drei Kerne im Rücken.'],
  ['#','box','Wand','Blockiert Wege und Sicht. Ziehen malt mehrere Felder.'],
  ['B','toy-brick','Kiste','Niedrige Deckung gegen die Sicht der Wachen.'],
  ['.','eraser','Radierer','Setzt ein Feld auf leeren Boden zurück.'],
  [' ','square-dashed','Abgrund','Entfernt ein Stück der Plattform.'],
  ['S','bot','Start','Versetzt die Spieldrohne.'],
  ['E','log-out','Ausgang','Erst mit allen Kernen nutzbar.'],
  ['*','diamond','Kern','Alle Kerne müssen eingesammelt werden.'],
  ['T','zap','Impuls','Rot ist tödlich. Gelb kündigt den nächsten Stromstoß an.'],
  ['0','route','Patrouille','Fährt bis zu drei Felder. Nochmal tippen dreht die Route.'],
  ['4','radar','Scanner','Schwenkt am Platz. Nochmal tippen dreht den Blick.'],
  ['A','toggle-left','Schalter','Alle Schalter zusammen öffnen alle blauen Tore.'],
  ['D','door-closed','Tor','Bleibt zu, bis alle Schalter aktiviert sind.'],
  ['k','key-round','Schlüssel','Kern mit grauem Ring. Er passt in jede Fassung und zählt nicht als Beute.'],
  ['F','plug','Fassung','Steckt ein Schlüssel darin, ist das gelbe Tor offen, zu dem ihr Kabel führt.'],
  ['G','door-open','Gelbes Tor','Offen, solange der Schlüssel steckt. Es hängt immer an der nächsten Fassung.'],
  ['W','bot','Leere Wache','Hängt im Weg. Drei Kerne wecken sie, danach fliegen zwei Drohnen. Höchstens eine.'],
  ['Z','bot','Zweite Drohne','Fliegt von Anfang an mit, zum Umschalten. Beide müssen zum Ausgang. Höchstens eine.'],
  ['N','file-digit','Hinweis','Zeigt die drei Ziffern für das PIN-Rätsel.'],
  ['P','lock-keyhole','PIN-Tor','Öffnet mit den Ziffern des Hinweises in umgekehrter Reihenfolge.'],
  ['H','eye-off','Schatten','Im Schatten sehen dich Wachen nur auf kurze Distanz.'],
  ['L','volume-2','Köder','Wachen in der Nähe schauen ein paar Sekunden hierher. Klappt nur einmal.']
]
// What this editor has no brush for (a tube, a room before the real one) goes as a whole as soon as something in it is changed.
function plain(l){
  const tube=l.tube?.every(([x,y])=>'OI='.includes(at(l,x,y)))&&l.rows.join('').match(/[OI=]/g)?.length===l.tube.length
  if(!tube){delete l.tube;l.rows=l.rows.map(r=>r.replace(/[OI=^]/g,'#'))}
  if(l.porch&&!l.porch.to.every(p=>at(l,...p)==='.'))delete l.porch
  const many=/M/.test(l.rows.join('')) // only then a gate may hang on two sources
  if(l.links){l.links=l.links.filter((c,i)=>cabled(l,c)&&!l.links.slice(0,i).some(o=>o[0]===c[0]&&o[1]===c[1]&&(o[2]===c[2]&&o[3]===c[3]||!many&&at(l,c[0],c[1])!=='J')));if(!l.links.length)delete l.links}
  if(l.docks){l.docks=l.docks.filter(([a,b,c,d],i)=>isGuard(at(l,a,b))&&at(l,a,b)>'3'&&at(l,c,d)==='J'&&l.links?.some(o=>o[0]===c&&o[1]===d)&&!l.docks.slice(0,i).some(o=>o[0]===a&&o[1]===b||o[2]===c&&o[3]===d));if(!l.docks.length)delete l.docks}
  for(const k of ['kin','kind','stare','cold'])if(l[k]){l[k]=l[k].filter(b=>isGuard(at(l,...b))&&(k!=='cold'||fresh(l)&&at(l,...b)>'3'));if(!l[k].length)delete l[k]}
  if(l.porch&&!((l.gaze||l.kin)&&/Z/.test(l.rows.join(''))))delete l.porch
  if(l.gate&&!/[GDP]/.test(at(l,...l.gate))){delete l.gate;delete l.goal}
}
// The empty guard and the other drone are the surprise of mission 11: their tools come once it was won, or with a level that has them.
const known=l=>read('won10',false)||read('zwei',false)||/[WZ]/.test(l.rows.join(''))
const told=([id,,,help],l)=>help+(id==='L'&&known(l)?' Mit der zweiten Drohne immer wieder.':'')
export class Editor{
  tool='pan' // starts with the hand, so nobody paints by accident
  marked=null
  past=[]
  future=[]
  dir=0
  constructor(level){
    this.level=structuredClone(level)
    this.level.pin??='417'
  }
  get paints(){return this.tool!=='pan'&&'#B. TH'.includes(this.tool)}
  movable({x,y}){
    const t=at(this.level,x,y)
    return isGuard(t)||'SE*ADNPLTkFGZMUKQR<>vu'.includes(t)&&t!==' '
  }
  put(x,y,t){
    const l=this.level,old=at(l,x,y)
    l.rows[y]=l.rows[y].slice(0,x)+t+l.rows[y].slice(x+1)
    if(!isGuard(t))this.load(x,y)
    if('OI=^VhY'.includes(old)&&old!==' '&&t!==old||l.porch||l.gate)plain(l)
    this.dock()
    for(const k of ['kin','kind','stare'])if(l[k]){const left=l[k].filter(b=>isGuard(at(l,...b)));if(left.length)l[k]=left;else delete l[k]}
    if(t!==old&&'FGMUTJ'.includes(old))this.wire(c=>{
      if(c[2]===x&&c[3]===y)return null
      if(c[0]!==x||c[1]!==y)return c
      const next=dirs.map(([a,b])=>[x+a,y+b]).find(([a,b])=>at(l,a,b)===old) // the rest of the gate keeps its cable
      return next&&[...next,c[2],c[3]]
    })
  }
  wire(change){ // the cables of the level, one by one; without a result a cable is gone
    const l=this.level,links=(l.links||[]).map(change).filter(Boolean)
    if(links.length)l.links=links;else delete l.links
  }
  dock(docks=this.level.docks){ // which guard charges where: gone with the guard or its place
    const l=this.level,left=(docks||[]).filter(([a,b,c,d])=>isGuard(at(l,a,b))&&at(l,c,d)==='J')
    if(left.length)l.docks=left;else delete l.docks
  }
  load(x,y,back){ // the cores in the back of the guard there, none without `back`
    const l=this.level,rest=(l.backs||[]).filter(b=>b[0]!==x||b[1]!==y)
    if(back)rest.push([x,y,back])
    if(rest.length)l.backs=rest;else delete l.backs
  }
  shift(from,to){
    const l=this.level
    if(!to||!l.rows[to.y]?.[to.x]||from.x===to.x&&from.y===to.y)return false
    const target=at(l,to.x,to.y),back=l.backs?.find(b=>b[0]===from.x&&b[1]===from.y)?.[2],links=l.links,docks=l.docks,here=p=>b=>b[0]===p.x&&b[1]===p.y,kind=l.kind?.some(here(from))
    const own=['kin','stare','cold'].filter(k=>l[k]?.some(here(from)))
    this.checkpoint()
    this.put(to.x,to.y,at(l,from.x,from.y))
    if(l.gate&&l.gate[0]===from.x&&l.gate[1]===from.y)l.gate=[to.x,to.y]
    this.put(from.x,from.y,'SE'.includes(target)?target:'.') // start and exit are never lost, they swap
    this.load(to.x,to.y,back)
    const kinds=(l.kind||[]).filter(b=>!here(to)(b));if(kind)kinds.push([to.x,to.y])
    if(kinds.length)l.kind=kinds;else delete l.kind
    const moved=(x,y)=>x===from.x&&y===from.y?[to.x,to.y]:[x,y]
    this.dock(docks?.map(([a,b,c,d])=>[...moved(a,b),...moved(c,d)]))
    if(links){ // a cable goes along with its socket or gate
      this.level.links=links
      this.wire(c=>{const d=[...moved(c[0],c[1]),...moved(c[2],c[3])];return 'GTJ'.includes(at(this.level,d[0],d[1]))&&/[FMU]/.test(at(this.level,d[2],d[3]))&&d})
    }
    for(const k of own)l[k]=[...(l[k]||[]).filter(b=>!here(to)(b)),[to.x,to.y]]
    plain(l);this.marked=to
    return true
  }
  turn(){
    const {x,y}=this.marked,t=+at(this.level,x,y)
    this.checkpoint()
    this.put(x,y,String((t&4)+(t+1)%4))
    return true
  }
  get loaded(){return this.level.backs?.find(b=>b[0]===this.marked.x&&b[1]===this.marked.y)?.[2]}
  fill(){ // three cores into the back of the marked guard, or out again
    const {x,y}=this.marked
    this.checkpoint();this.load(x,y,this.loaded?undefined:'***')
    return true
  }
  remove(){
    if(!this.marked)return false
    const {x,y}=this.marked
    if('SE'.includes(at(this.level,x,y)))return false
    this.checkpoint();this.put(x,y,'.');plain(this.level);this.marked=null
    return true
  }
  checkpoint(){
    this.past.push(structuredClone(this.level))
    if(this.past.length>60)this.past.shift()
    this.future=[]
  }
  undo(back){
    const [from,to]=back?[this.past,this.future]:[this.future,this.past]
    if(!from.length)return
    to.push(this.level)
    this.level=from.pop()
  }
  paint({x,y},first,erase=false){
    const l=this.level
    let t=erase?'.':this.tool
    if(!l.rows[y]?.[x]||t==='pan')return false
    const old=at(l,x,y)
    if(isGuard(t)){
      if(!first)return false
      if(isGuard(old)&&Math.floor(+old/4)===Math.floor(+t/4))this.dir=(+old+1)%4
      t=String(+t+this.dir)
    }
    if(t===old||!first&&!'#B. TH'.includes(t))return false
    if(first)this.checkpoint()
    if('SEWZ'.includes(t))l.rows=l.rows.map(r=>r.replace('WZ'.includes(t)?/[WZ]/:t,'.')) // one second drone, hanging or awake
    this.put(x,y,t);plain(l)
    return true
  }
  panel(button,esc){
    return '<aside class="tools">'+
      '<div class="heading"><input id="name" maxlength="32" aria-label="Levelname" value="'+esc(this.level.name)+'">'+button('config','grid-3x3','Größe und PIN')+'</div>'+
      '<div class="row">'+button('new','file-plus-2','Neu')+button('undo','undo-2','Rückgängig')+button('redo','redo-2','Wiederholen')+button('save','save','Level speichern')+'</div>'+
      '<div class="palette">'+brushes.filter(b=>!/[WZ]/.test(b[0])||this.tool===b[0]||known(this.level)).map(b=>button('brush-'+b[0],b[1],told(b,this.level),b[2],this.tool===b[0]?'active':'')).join('')+'</div>'+
      (this.marked?'<div class="row chosen">'+(isGuard(at(this.level,this.marked.x,this.marked.y))?button('turn','rotate-ccw','Wache drehen','Drehen')+button('fill','diamond',this.loaded?'Kerne aus dem Rücken nehmen':'Drei Kerne in den Rücken',this.loaded?'Kerne raus':'3 Kerne'):'')+
        ('SE'.includes(at(this.level,this.marked.x,this.marked.y))?'<small>Zum Verschieben ziehen.</small>':button('delete','trash-2','Löschen','Löschen'))+'</div>':'')+
      '<p>'+told(brushes.find(b=>b[0]===this.tool),this.level)+'</p></aside>'
  }
  configure(w,h,pin,fresh){
    this.checkpoint()
    const prev=this.level.rows,backs=!fresh&&this.level.backs?.filter(b=>b[0]<w&&b[1]<h)
    const kind=!fresh&&this.level.kind?.filter(b=>b[0]<w&&b[1]<h)
    const links=!fresh&&this.level.links?.filter(c=>c[0]<w&&c[1]<h&&c[2]<w&&c[3]<h)
    const rows=Array.from({length:h},(_,i)=>(fresh?'':prev[i]||'').slice(0,w).padEnd(w,'.'))
    if(fresh){
      rows[1]='.'.repeat(w-2)+'E.'
      rows[h-2]='.S'+'.'.repeat(w-2)
      rows[Math.floor(h/2)]='.'.repeat(Math.floor(w/2))+'*'+'.'.repeat(Math.ceil(w/2)-1)
    }
    this.level={name:fresh?'Mein Level':this.level.name,rows,pin,...(!fresh&&this.level.cloak===false?{cloak:false}:{}),...(backs?.length?{backs}:{}),...(kind?.length?{kind}:{}),...(links?.length?{links}:{}),...Object.fromEntries(['kin','stare','docks','again','gaze','split','carry','tube','porch','shaft','goal','gate','digits','calls','cold','frost'].filter(k=>!fresh&&this.level[k]).map(k=>[k,this.level[k]]))}
    if(this.level.kin){this.level.kin=this.level.kin.filter(b=>isGuard(at(this.level,...b)));if(!this.level.kin.length)delete this.level.kin}
    plain(this.level)
    if(this.level.docks)this.level.docks=this.level.docks.filter(c=>c[0]<w&&c[1]<h&&c[2]<w&&c[3]<h)
    if(this.level.links){this.level.links=this.level.links.filter(c=>cabled(this.level,c));if(!this.level.links.length)delete this.level.links}
  }
}
