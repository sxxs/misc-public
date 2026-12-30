// The laboratory, only with ?labor in the address: the keys 1 to 4 change how the keyboard steers while flying, 5 the sound of the
// machines, 6 the keys on the floor, X marks the moment in which she did not do what was meant. Every key is written down with the
// tick and the place. Nothing is sent and nothing is kept: the notes are lost with the page, unless somebody saves the file.
import {MODES} from './tasten.js'
const ARROW={arrowup:0,arrowright:90,arrowdown:180,arrowleft:270}
export class Labor{
  mode='bisher';klang=false;signs=true;family='';notes=[]
  constructor(game){
    this.game=game
    document.body.insertAdjacentHTML('beforeend','<aside id="labor" aria-label="Labor"></aside><div id="kappen" aria-hidden="true">'+'<kbd></kbd>'.repeat(4)+'</div>')
    this.box=document.querySelector('#labor');this.caps=[...document.querySelectorAll('#kappen kbd')]
    this.box.onpointerenter=()=>{clearTimeout(this.rest);this.box.classList.remove('klein')};this.box.onpointerleave=()=>{this.rest=setTimeout(()=>this.box.classList.add('klein'),1500)}
    this.box.onclick=e=>{const b=e.target.closest('button');if(b){b.blur();b.dataset.k==='datei'?this.save():this.command(b.dataset.k)}}
    this.show()
  }
  show(){ // after a few seconds only the choice stays, so that it covers nothing
    clearTimeout(this.rest);this.box.classList.remove('klein');this.rest=setTimeout(()=>this.box.classList.add('klein'),4000)
    const b=(k,text,on)=>'<button data-k="'+k+'" aria-pressed="'+!!on+'"><kbd>'+k.toUpperCase()+'</kbd>'+text+'</button>'
    this.box.innerHTML=MODES.map(([id,name],i)=>b(''+(i+1),name,this.mode===id)).join('')+'<hr>'+b('5','Klang neu',this.klang)+b('6','Tasten am Boden',this.signs)+'<hr>'+
      b('x','Falsch geflogen')+'<button data-k="datei">Aufzeichnung sichern</button>'
  }
  command(k){
    const m=MODES[k-1]
    if(m)this.mode=m[0]
    else if(k==='5')this.klang=!this.klang
    else if(k==='6')this.signs=!this.signs
    else if(k!=='x')return false
    this.note(k==='x'?'falsch':k==='5'?'klang':k==='6'?'boden':'modus',k==='5'?this.klang:k==='6'?this.signs:this.mode)
    if(k!=='x')this.game.changed(k==='5'?'klang':'modus')
    this.show()
    if(k==='x'){const e=this.box.querySelector('[data-k=x]');e.classList.add('ja');setTimeout(()=>e.classList.remove('ja'),500)}
    return true
  }
  now(){ // one entry per flight
    const g=this.game.flight()
    if(this.flight?.g!==g){this.flight={g,start:this.mode,about:this.game.about(),keys:[]};this.notes.push(this.flight)}
    return this.flight
  }
  note(what,value){const f=this.now();f.keys.push([f.g.tick,what,value,...this.game.where()])}
  key(down,k){
    if(/^arrow/.test(k))this.family='pfeile'
    else if(/^[wasdq]$/.test(k))this.family='buchstaben'
    if(/^(arrow.*|[wasdqe]|tab|enter| )$/.test(k))this.note(down?'ab':'auf',k)
  }
  save(){
    const flights=this.notes.map(({g,about,keys,start})=>({...about,start,result:g.result||'offen',ticks:g.tick,moves:g.log,keys}))
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({flights})],{type:'application/json'}));a.download='steuerung.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)
  }
  floor(list,at,scale){
    this.caps.forEach((e,d)=>{
      const keys=list[d]
      e.classList.toggle('on',!!keys);if(!keys)return
      const text=keys.map(k=>k in ARROW?'<i style="rotate:'+ARROW[k]+'deg">↑</i>':k.toUpperCase()).join('<small>+</small>')
      if(e.said!==text){e.said=text;e.innerHTML=text}
      const [x,y]=at(d);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%) scale('+Math.max(.8,Math.min(1.25,scale*1.3)).toFixed(2)+')'
    })
  }
}
