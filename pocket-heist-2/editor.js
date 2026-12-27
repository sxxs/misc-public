import {at,isGuard} from './engine.js'
const brushes=[
  ['#','box','Wand','Blockiert Wege und Sicht. Ziehen malt mehrere Felder.'],
  ['B','toy-brick','Kiste','Niedrige Deckung gegen die Sicht der Drohnen.'],
  ['.','eraser','Radierer','Setzt ein Feld auf leeren Boden zurück.'],
  [' ','square-dashed','Abgrund','Entfernt ein Stück der Plattform.'],
  ['S','bot','Start','Versetzt die Spieldrohne.'],
  ['E','log-out','Ausgang','Erst mit allen Kernen nutzbar.'],
  ['*','diamond','Kern','Alle Datenkerne müssen eingesammelt werden.'],
  ['T','zap','Impuls','Rot ist tödlich. Gelb kündigt den nächsten Stromstoß an.'],
  ['0','route','Patrouille','Fliegt bis zu drei Felder. Nochmal tippen dreht die Route.'],
  ['4','radar','Scanner','Schwenkt am Platz. Nochmal tippen dreht den Blick.'],
  ['A','toggle-left','Schalter','Alle Schalter zusammen öffnen alle blauen Tore.'],
  ['D','door-closed','Tor','Bleibt zu, bis alle Schalter aktiviert sind.'],
  ['N','file-digit','Hinweis','Zeigt die drei Ziffern für das PIN-Rätsel.'],
  ['P','lock-keyhole','PIN-Tor','Öffnet mit den Ziffern des Hinweises in umgekehrter Reihenfolge.'],
  ['H','eye-off','Schatten','Im Schatten sehen dich Wachen nur auf kurze Distanz.'],
  ['L','volume-2','Köder','Lenkt den Blick naher Drohnen vier Sekunden auf dieses Feld. Einmalig.'],
  ['pan','hand','Schieben','Verschiebe die Ansicht. Zum Zoomen Mausrad oder ± nutzen.']
]
export class Editor{
  tool='#'
  past=[]
  future=[]
  dir=0
  constructor(level){
    this.level=structuredClone(level)
    this.level.pin??='417'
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
    if(t===old||!first&&!'#B. T'.includes(t))return false
    if(first)this.checkpoint()
    if(t==='S'||t==='E')l.rows=l.rows.map(r=>r.replace(t,'.'))
    l.rows[y]=l.rows[y].slice(0,x)+t+l.rows[y].slice(x+1)
    return true
  }
  panel(button,esc){
    return '<aside class="tools">'+
      '<div class="heading"><input id="name" maxlength="32" aria-label="Levelname" value="'+esc(this.level.name)+'">'+button('config','grid-3x3','Größe und PIN')+'</div>'+
      '<div class="row">'+button('new','file-plus-2','Neu')+button('undo','undo-2','Rückgängig')+button('redo','redo-2','Wiederholen')+button('save','save','Entwurf sichern')+'</div>'+
      '<div class="palette">'+brushes.map(([id,icon,label,help])=>button('brush-'+id,icon,help,label,this.tool===id?'active':'')).join('')+'</div>'+
      '<p>'+brushes.find(b=>b[0]===this.tool)[3]+'</p></aside>'
  }
  configure(w,h,pin,fresh){
    this.checkpoint()
    const prev=this.level.rows
    const rows=Array.from({length:h},(_,i)=>(fresh?'':prev[i]||'').slice(0,w).padEnd(w,'.'))
    if(fresh){
      rows[1]='.'.repeat(w-2)+'E.'
      rows[h-2]='.S'+'.'.repeat(w-2)
      rows[Math.floor(h/2)]='.'.repeat(Math.floor(w/2))+'*'+'.'.repeat(Math.ceil(w/2)-1)
    }
    this.level={name:fresh?'Mein Coup':this.level.name,rows,pin}
  }
}
