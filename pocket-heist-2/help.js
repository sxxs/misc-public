// The help: one subject per card, to be swiped left and right. Every picture is a small level of its own, flown by the
// real rules (engine.js) and drawn by the real view (view.js), so it cannot show anything the game does not do.
// What somebody has not met yet has no place here: `met` decides, a card or a subject that nobody would understand is left out.
import {create,step,action,positionGuards,missions,harder,cloakTime,limit} from './engine.js'
import {View,settle} from './view.js'
import {Haze} from './haze.js'
import {face} from './briefing.js'

const still=matchMedia('(prefers-reduced-motion:reduce)')
const mouse=matchMedia('(hover:hover) and (pointer:fine)').matches
const room=(...rows)=>({name:'',rows})
// ---- the hand. Everything is counted in ticks of the scene, 60 a second.
export const press=(n,at,[x,y],stay=9)=>{ // it comes from below, touches, and goes again
  if(n<at-30||n>at+stay+22)return null
  const k=n<at?(n-at+30)/30:n>at+stay?1-(n-at-stay)/22:1,off=34*(1-k)**1.5
  return {x:x+off*.6,y:y+off,down:n>=at&&n<=at+stay,a:Math.min(1,k*1.7),n:n-at}
}
const drag=(n,at,p,v,stay=10,pace=9)=>{ // touches, moves on by v and stays
  const k=Math.max(0,Math.min(1,(n-at-3)/pace)),f=press(n,at,p,stay)
  return f&&{...f,x:f.x+v[0]*k,y:f.y+v[1]*k}
}
const field=(s,x,y)=>s.view.screen({x,y})
const middle=(s,q)=>{const e=s.box.querySelector(q)?.getBoundingClientRect(),b=s.box.getBoundingClientRect();return e?[e.x-b.x+e.width/2,e.y-b.y+e.height*.62]:[0,0]}
const lit=(s,q,on)=>s.box.querySelector(q)?.classList.toggle('on',!!on)
const go=(x,y)=>g=>action(g,x,y)
// ---- two devices next to each other, for what goes from one to the other
const soft=u=>(u=Math.max(0,Math.min(1,u)))*u*(3-2*u)
const upright=(W,H)=>H>W*.7 // a phone held upright: one above the other, a little to the side, so that both are larger
const pane=(W,H)=>{const h=upright(W,H)?Math.min(H*.46,W*.53*.74):Math.min(H*.66,W*.385*.74);return [h/.74,h]}
function devices(s,names,inside){
  const {W,H,ctx:c}=s,[w,h]=pane(W,H),two=upright(W,H),mid=(H-h)/2-H*.02,gap=Math.min(W*.13,90)
  const x=two?[17,W-w-17]:[W/2-gap/2-w,W/2+gap/2],y=two?[17,H-h-17]:[mid,mid]
  for(const i of [0,1]){
    c.fillStyle='#02070bc0';c.beginPath();c.ellipse(x[i]+w/2,y[i]+h+9,w*.52,9,0,0,7);c.fill()
    c.fillStyle='#16222d';c.strokeStyle='#7e9ab0';c.lineWidth=1.5
    c.beginPath();c.roundRect(x[i]-7,y[i]-7,w+14,h+14,11);c.fill();c.stroke()
    c.fillStyle='#050d15';c.fillRect(x[i],y[i],w,h);inside?.(i,x[i],y[i],w,h)
    c.font='600 '+Math.max(13,Math.min(17,W*.035))+'px Barlow,sans-serif';c.textAlign='center';c.fillStyle='#dbe6ee'
    if(two){c.textAlign=i?'right':'left';c.fillText(names[i],i?x[1]+w:x[0],i?y[1]-15:y[0]+h+26);c.textAlign='center'}
    else c.fillText(names[i],x[i]+w/2,y[i]+h+30)
  }
  return {x,y,w,h}
}
function travel(s,d,u,back,draw){ // something flies in an arc from one screen to the other
  if(u<=0||u>=1)return
  const c=s.ctx,k=soft(u),i=back?1:0,a=d.x[i]+d.w/2,b=d.x[1-i]+d.w/2,z=1-.52*Math.sin(Math.PI*Math.min(1,Math.max(0,u)))
  c.save();c.translate(a+(b-a)*k,d.y[i]+(d.y[1-i]-d.y[i])*k+d.h/2-Math.sin(Math.PI*k)*d.h*.34);c.scale(z,z)
  draw(c);c.restore()
}
// ---- the scenes. do: [tick, what happens], hand: where the fingers are, from: the tick of the game it begins with (that is
// how far the guards and the current are), end: length, pose: the moment that stands for all of it
const put=(rows,x,y,t)=>rows.map((r,i)=>i===y?r.slice(0,x)+t+r.slice(x+1):r)
const floor=['.......','.*...E.','.......','.......','.S.....'],crate=put(floor,3,3,'B'),guard=put(crate,5,3,'6')
const flight=[[25,go(1,1)],[95,go(5,1)]]
export const scenes={
  ziel:{room:room('......E..','*...5...*','.........','S........','......B..'),from:0,do:[[20,go(0,1)],[62,go(0,0)],[78,go(8,0)],[206,go(8,1)],[232,go(8,0)],[248,go(6,0)]],end:350,pose:30,
    text:'Sammle alle goldenen Kerne. Flieg dann durch das grüne Tor. Pass auf die Wachen auf: Ihr rotes Licht darf dich nicht treffen.'},
  fliegen:{room:room('.......','...B...','.S.....','.......','.......'),end:640,pose:62,
    do:[[60,go(5,1)],[210,go(5,2)],[322,go(4,2)],[336,go(3,2)],[352,go(2,2)],[368,go(1,2)]],
    hand(s,n){
      if(mouse){lit(s,'.taste',n>205&&n<222||n>318&&n<382);s.words('.taste kbd',n>300?'←':'↓');return [press(n,60,field(s,5,1)),n>440&&n<600?drag(n,470,[s.W*.6,s.H*.6],[-s.W*.16,-s.H*.1],70,40):null]}
      const e=s.unit,p=[s.W*.7,s.H*.68]
      return n<170?[press(n,60,field(s,5,1))]:n<290?[drag(n,205,p,[-e*46,e*23],13)]:n<430?[drag(n,316,p,[-e*46,-e*23],62)]:
        [drag(n,470,[s.W*.42,s.H*.6],[-s.W*.16,s.H*.04],80,55),drag(n,470,[s.W*.56,s.H*.5],[s.W*.1,-s.H*.08],80,55)]
    },
    camera:n=>1+.42*soft((n-473)/55)*(1-soft((n-575)/40)),
    step:n=>n<170?0:n<290?1:n<430?2:3,
    steps:mouse?['Klicken: Die Drohne fliegt dorthin.','Pfeiltaste: ein Feld weit.','Taste halten: Sie fliegt weiter.','Mit der Maus ziehen: umsehen. Mausrad: zoomen.']:
      ['Tippen: Die Drohne fliegt dorthin.','Wischen: ein Feld weit.','Finger liegen lassen: Sie fliegt weiter.','Zwei Finger: umsehen und zoomen.'],
    prop:mouse?()=>'<div class="taste"><kbd>↓</kbd></div>':null,
    text:mouse?'Ein Klick auf die Drohne hält sie an. Esc macht Pause, R startet neu.':'Ein Tipp auf die Drohne hält sie an.'},
  kiste:{name:'Kiste',room:room('........','S......*','..B.B...','........','...7....'),do:[[30,go(2,1)],[215,go(4,1)],[285,go(7,1)]],end:390,pose:158,
    text:'Hinter Kisten und Wänden sieht dich keine Wache. Warte dort, bis das rote Licht weg ist. Dann flieg weiter.'},
  ecke:{name:'Dunkle Ecke',met:m=>m.has('H'),room:room('.......','S..H..*','.......','.......','...7...'),do:[[30,go(3,1)],[215,go(6,1)]],end:330,pose:160,
    text:'Auf diesem Zeichen ist es dunkel. Hier sieht dich eine Wache nur, wenn sie ganz nah ist.'},
  entdeckt:{name:'Entdeckt',room:room('........','S.......','........','........','...6....'),from:92,do:[[20,go(2,1)],[40,go(0,1)]],end:195,pose:45,
    // nearer, slower and with a larger bar: this moment is what the text speaks of
    pace:n=>n<27?1:n<47?.22:n<112?.6:1,camera(n,s){const u=soft((n-6)/22)*(1-soft((n-135)/40));return [1+(s.W<480?.5:.3)*u,1.5,1.8,u]},
    prop:()=>'<div class="balken"><b></b></div>',
    each(s,g){const e=s.box.querySelector('.balken'),k=s.view.scale,[x,y]=field(s,g.player.x,g.player.y);e.style.opacity=g.alarm?1:0;e.style.transform='translate('+x.toFixed(1)+'px,'+(y-120*k).toFixed(1)+'px) translate(-50%,-50%)';e.firstChild.style.width=Math.min(100,100*g.alarm/limit(g))+'%'},
    text:'Füllt sich der rote Balken, erkennt dich gerade eine Wache. Schnell weg! Danach passen alle Wachen besser auf, bis der Versuch vorbei ist.'},
  tarnung:{room:room('.........','S.......*','.........','....7....'),from:200,do:[[60,g=>action(g,'cloak')],[66,go(8,1)]],end:320,pose:125,
    hand:(s,n)=>[press(n,60,middle(s,'.tarn'))],
    prop:i=>'<div class="tarn">'+i('eye-off')+'<span>Tarnung</span><b></b></div>',
    each(s,g){lit(s,'.tarn',g.cloak);s.words('.tarn span',g.cloak?'Getarnt':g.charge?'Tarnung':'Leer');const b=s.box.querySelector('.tarn b');if(b)b.style.width=100*(g.cloak?g.cloak/cloakTime(g):g.charge)+'%'},
    text:m=>m.broken==='reif'?'Getarnt sieht dich keine Wache, solange du sie nicht berührst. In der Kälte zeigt Reif deinen Umriss. Nah am großen Kern hält die Tarnung, und nur dort lädt sie wieder auf.':m.broken?'Hier ist die Tarnung '+m.broken+'. Sonst macht sie dich kurz unsichtbar, und der Ring unter der Drohne zeigt, wie lange noch.':
      'Getarnt sieht dich keine Wache, solange du sie nicht berührst. Der Ring unter der Drohne zeigt, wie lange noch. Der nächste Kern füllt ihn wieder, aber nur, wenn dich keiner bemerkt hat.'+(m.keys?' Taste: Leertaste, mit der Maus auch Rechtsklick.':'')},
  strom:{name:'Strom',sign:'zap',room:room('...  ...','S..TT..*','...  ...'),from:120,do:[[20,go(2,1)],[112,go(7,1)]],end:270,pose:60,
    text:'Rot heißt Strom, der trifft dich auch getarnt. Gelb heißt: Gleich kommt er. Flieg hinüber, solange die Felder grau sind.'},
  schalter:{name:'Schalter',sign:'toggle-left',met:m=>m.has('A'),room:room('.A..#...','....#...','.S..D..*','.... ...','.A.. ...'),do:[[30,go(1,0)],[85,go(1,4)],[175,go(7,2)]],end:360,pose:75,
    text:'Flieg über die blauen Schalter. Sind alle an, gehen die blauen Tore auf.'},
  koeder:{name:'Köder',sign:'volume-2',met:m=>m.has('L'),room:room('.........','........*','.........','.S...7...','L........'),from:240,do:[[30,go(0,4)],[64,go(0,1)],[114,go(8,1)]],end:320,pose:150,
    text:m=>'Flieg über die orangen Ringe und schnell weg. Der Köder ruft, und die Wachen in der Nähe schauen ein paar Sekunden dorthin. '+(m.two?'Das klappt nur einmal, mit zwei Drohnen immer wieder.':'Das klappt nur einmal.')},
  pin:{name:'Zahlentor',sign:'lock-keyhole',met:m=>m.has('P'),room:{...room('....#...','.N..P..*','.S.. ...'),pin:'258'},do:[[30,go(1,1)],[118,go(4,1)],[238,g=>action(g,'pin','258')],[262,go(7,1)]],end:380,pose:80,
    prop:()=>'<div class="ziffern"></div>',
    each(s,g,n){const on=n>48&&n<128||n>168&&n<246;lit(s,'.ziffern',on);s.words('.ziffern',n<150?'8 · 5 · 2':[0,1,2].map(i=>n>184+i*16?'258'[i]:'_').join(' '))},
    text:'Flieg zum violetten Fragezeichen. Es zeigt dir drei Ziffern und wie du sie lesen musst. Merk sie dir, tippe dann das violette Tor an und gib sie ein.'},
  schluessel:{name:'Schlüssel',sign:'key-round',met:m=>m.has('F'),room:room('....#...','.k..G..*','.... ...','.SF. ...'),do:[[30,go(1,1)],[112,g=>action(g,'use',3*32+2)],[205,go(7,1)]],end:350,pose:190,
    hand:(s,n)=>[press(n,112,field(s,2,3))],
    text:m=>'Der Kern mit dem grauen Ring ist ein Schlüssel. Tippe auf die Fassung: Er steckt, und das gelbe Tor ist offen. Noch ein Tipp zieht ihn heraus.'+(m.two?' Einstecken kann ihn nur, wer ihn dabeihat.':'')+(m.keys?' Taste: E.':'')},
  ruecken:{name:'Offener Rücken',sign:'shield-off',met:m=>m.back,room:{...room('.......','...7...','.......','.......','...S...'),backs:[[3,1,'***']],cloak:false},from:40,do:[[45,go(3,2)],[170,go(5,3)]],end:420,pose:60,
    text:'Manche Wachen haben hinten eine offene Klappe. Komm von hinten ganz nah heran: Alle Kerne springen zu dir, und die Wache schläft ein.'},
  luefter:{name:'Lüfter',sign:'wind',met:m=>m.has('<'),room:room('...S....','.B.....<','........'),do:[[30,go(5,1)],[215,go(6,2)]],end:330,pose:78,
    text:'Gerätst du in den Wind, trägt er dich mit. Dagegen kommst du nicht an. Erst wo ihn etwas aufhält, bleibst du stehen.'},
  glas:{name:'Glas',sign:'app-window',met:m=>m.has('G<')&&m.has('YY'),room:{...room('..5......','YYYYY..G<','.........','*.....FSk'),cloak:false},do:[[24,go(8,3)],[80,g=>action(g,'use',3*32+6)],[170,go(0,3)]],end:360,pose:215,
    hand:(s,n)=>[press(n,80,field(s,6,3))],
    text:'Durch Glas sehen dich die Wachen. Bläst kalte Luft dagegen, beschlägt es, und niemand sieht mehr hindurch. Hört der Wind auf, wird es wieder klar.'},
  nachsehen:{name:'Nachsehen',sign:'eye',met:m=>m.look,room:{...room('......#..','.BBBB.#..','......6.*','.S....#..','.L....#..'),kin:[[6,2]],cloak:false},do:[[20,go(1,4)],[52,go(0,0)],[200,go(8,2)]],end:430,pose:215,
    text:'Manche Wachen fliegen zum Köder und sehen nach. Ruf sie und flieg schnell weg. Solange sie suchen, ist ihr Platz frei.'},
  rohr:{name:'Rohrpost',sign:'mailbox',met:m=>m.has('O'),room:{...room('=========','O.......O','^........','.k...5...','.S.......'),tube:[[0,1],...Array.from({length:9},(_,i)=>[i,0]),[8,1]],cloak:false},do:[[24,go(1,3)],[80,g=>action(g,'use',32)]],end:330,pose:150,
    hand:(s,n)=>[press(n,80,field(s,0,1))],
    text:'Tippe auf die Öffnung: Der Schlüssel fliegt durchs Rohr, bis ihn etwas aufhält. Dort klappert er, und alle Wachen sehen hin. Ein Tipp holt ihn wieder heraus.'},
  hebel:{name:'Hebel',sign:'hand-grab',met:m=>m.has('h'),room:{...room('.......','.h...h.','.......','.S...Z.','.......'),shaft:[3,1],cloak:false},do:[[30,go(1,1)],[100,g=>action(g,'swap')],[125,go(5,1)]],end:420,pose:300,
    text:'Flieg auf einen Hebel und bleib dort. Werden beide zugleich gehalten, füllt sich der Ring. Lässt du los, ist er leer. Rot heißt: Eine Wache sieht hin.'},
  blick:{name:'Blickkontakt',sign:'bot',met:m=>m.gaze,room:{...room('...5....','........','......4.','..L.....','S.......','.......*'),gaze:true,kin:[[3,0],[6,2]],cloak:false},from:120,do:[[38,go(2,3)],[88,go(0,5)],[240,go(7,5)]],end:440,pose:268,
    text:'Sehen sich zwei Wachen in die Augen, sehen sie nichts anderes mehr.'},
  gross:{name:'Großer Kern',sign:'gem',met:m=>m.has('M'),room:{...room('....#...','.M..G...','.S..#..*','....#...'),cloak:false},do:[[60,g=>action(g,'use',32+1)],[200,g=>action(g,'use',32+1)],[270,go(7,2)]],end:430,pose:130,
    hand:(s,n)=>[press(n,60,field(s,1,1)),press(n,200,field(s,1,1))],
    text:'Tippe ihn an, dann trägst du ihn. Tippe auf einen leeren Platz, dann steckt er. Solange er steckt, sind alle Tore an seinen Kabeln offen.'},
  hinsehen:{name:'Alle sehen hin',sign:'locate',met:m=>m.cold,room:{...room('........','M.S.....','########','...6....','........'),cloak:false},do:[[30,g=>action(g,'use',32)],[90,go(3,1)],[190,go(7,1)]],end:360,pose:170,
    text:'Ist der große Kern in der Nähe, sehen die Wachen nur noch zu ihm, auch durch Wände. Hinter ihrem Rücken ist dann frei.'},
  klappe:{name:'Breite Klappe',sign:'package-open',met:m=>m.has('Q'),room:{...room('.MS.....','........','###Q####','........','.....Z..'),cloak:false},do:[[20,g=>action(g,'use',1)],[70,g=>action(g,'use',2*32+3)],[190,g=>action(g,'swap')],[215,g=>action(g,'use',2*32+3)],[320,go(6,4)]],end:430,pose:180,
    text:'Tippe sie an, und der große Kern liegt darin. Auf der anderen Seite holt ihn die zweite Drohne heraus.'},
  zwei:{name:'Zwei Drohnen',sign:'arrow-left-right',met:m=>m.two,room:{...room('......E','.S.....','.......','.......','..Z....'),cloak:false},do:[[30,go(6,0)],[190,g=>action(g,'swap')],[215,go(6,0)]],end:390,pose:175,
    hand:(s,n)=>[press(n,190,middle(s,'.tausch'))],
    prop:i=>'<div class="tausch">'+i('arrow-left-right')+'<span>Umschalten</span></div>',each(s,g,n){lit(s,'.tausch',n>188&&n<202)},
    text:m=>'„Umschalten“'+(m.keys?', die Taste Q':'')+' oder ein Tipp auf die andere Drohne: Dann fliegst du sie. '+(m.single?'':'Am Ende müssen beide am Ausgang sein. ')+'Wer zwei Sekunden still wartet, duckt sich, und Wachen sehen ihn nur noch aus der Nähe.'},
  tipp:{name:'Tipp',room:room('...#...','.S.#.*.','...#...','.......','.......'),do:[[215,go(5,1)]],end:380,pose:150,
    prop:()=>'<div class="funk"><canvas width="176" height="132"></canvas></div>',
    each(s,g,n){
      lit(s,'.funk',n>60);const c=s.box.querySelector('.funk canvas');if(c)face(c,s.time,{line:0,mood:'',act:'',mute:true,since:n/60,left:9})
      s.view.hint=n>80&&n<230?{x:5,y:1,from:s.time-(n-80)/60,until:s.time+(230-n)/60}:null
    },
    text:'Kommst du zwei Minuten lang nicht weiter, blinkt der Knopf mit Veras Bild. Ruf sie an, dann hörst du einen Tipp. Im selben Menü: das Briefing, das Telefon und alle Tipps von vorher.'},
  anruf:{name:'Anruf',met:m=>m.call,room:room('.......','...S...','.......','...5...','.......','.......'),do:[[96,g=>{g.guards[0].asleep=g.tick}]],end:330,pose:60,
    hand:(s,n)=>[press(n,60,middle(s,'.wahl'))],
    prop:()=>'<div class="wahl"><b>6</b><small>Wache</small></div>',each(s,g,n){lit(s,'.wahl',n>58&&n<80)},
    text:'Klappt eine Mission dreimal nicht, kann Vera eine Wache anrufen: Taste 6 auf ihrem Telefon. Sie schläft, bis du gewonnen hast. Du darfst auch Nein sagen. In manchen schweren Missionen geht keine Wache ran.'},
  schwer:{name:'Schwer',met:m=>m.hard,end:260,pose:150,
    hand:(s,n)=>[press(n,60,middle(s,'.strip')),press(n,190,middle(s,'.strip'))],
    prop:(i,m)=>'<div class="two tile"><span class="go"><b>'+String(m.hard).padStart(2,'0')+'</b><span>'+missions[m.hard-1].name+'</span></span><span class="strip"><i></i>schwer</span></div>',
    each(s,g,n){const on=n>=60&&n<190;s.box.querySelector('.two').classList.toggle('tough',on)
      const t=s.box.querySelector('.go span'),k=s.met.hard-1,name=(on?harder:missions)[k].name;if(t.textContent!==name)t.textContent=name},
    text:'Manche Missionen gibt es normal und schwer. Der Schalter unten auf ihrer Karte stellt um. Du kannst jederzeit zurück.'},
  stand:{name:'Spielstand',met:m=>m.next>1,end:300,pose:112,
    paint(s,g,n){
      const d=devices(s,['Dieses Gerät','Anderes Gerät']),c=s.ctx,there=n>165,show=(i,on)=>{
        const m=d.x[i]+d.w/2,u=d.h/100,y=d.y[i]
        c.globalAlpha=on?1:.3;if(s.hero.complete&&on)c.drawImage(s.hero,m-52*u,y-22*u,104*u,104*u)
        c.fillStyle=on?'#ffae32':'#a2b3c2';c.font='700 '+22*u+'px Cond,sans-serif';c.fillText(on?'Mission '+String(s.met.next).padStart(2,'0'):'Mission 01',m,y+82*u);c.globalAlpha=1
      }
      show(0,true);show(1,there)
      travel(s,d,(n-60)/105,false,()=>{const u=d.h/100;c.fillStyle='#0b141e';c.strokeStyle='#ffae32';c.lineWidth=2;c.beginPath();c.roundRect(-84*u,-19*u,168*u,38*u,8*u);c.fill();c.stroke()
        c.fillStyle='#fff';c.font=22*u+'px Mono,monospace';c.fillText('STAND-7K3M',0,8*u)})
    },
    text:'Du willst auf einem anderen Gerät weiterspielen? Unter „Missionen“ und „Spielstand“ steht ein kurzer Code. Gib ihn dort an derselben Stelle ein. Oder sichere ihn als Bild und scanne es.'},
  zuzweit:{name:'So geht es',from:120,end:900,pose:225,double:true,
    // the left device builds, the level goes over, the right one flies it, the recording comes back and runs on the left
    films:[[0,250,0,{name:'',rows:floor},[],true],[60,250,0,{name:'',rows:crate},[],true],[120,250,0,{name:'',rows:guard},[],true],[275,560,1,{name:'',rows:guard},flight],[640,900,0,{name:'',rows:guard},flight]],
    hand(s,n){const at=s.spots;return at?[press(n,60,at(0,3,3)),press(n,120,at(0,5,3)),press(n,300,at(1,1,1)),press(n,370,at(1,5,1))]:[]},
    text:'Bau ein eigenes Level und schick es zum Beispiel einem Freund. Er fliegt es und schickt dir das Replay zurück: die Aufnahme von seinem Flug.'},
  bauen:{name:'Level bauen',low:62,room:{name:'',rows:floor},edit:true,do:[[95,(g,s)=>s.swap({name:'',rows:crate})],[215,(g,s)=>s.swap({name:'',rows:guard})]],end:360,pose:216,
    prop:i=>'<div class="werkzeug"><span class="a">'+i('box')+'Wand</span><span class="b">'+i('toy-brick')+'Kiste</span><span class="c">'+i('radar')+'Scanner</span></div>',
    hand:(s,n)=>[n<75?press(n,40,middle(s,'.b')):n<150?press(n,95,field(s,3,3)):n<196?press(n,162,middle(s,'.c')):press(n,215,field(s,5,3))],
    each(s,g,n){lit(s,'.b',n>40&&n<162);lit(s,'.c',n>=162&&n<350)},
    text:'Wähle ein Ding aus und tippe dann auf ein Feld. Mit dem Werkzeug „Hand“ verschiebst, drehst und löschst du. „Testen“ probiert dein Level aus.'}
}
export const cards=[
  ['ziel','Ziel','Darum geht es',['ziel']],
  ['fliegen','Fliegen','So fliegst du',['fliegen']],
  ['verstecken','Verstecken','Versteck dich',['kiste','ecke','entdeckt']],
  ['tarnung','Tarnung','Kurz unsichtbar',['tarnung']],
  ['raum','Im Raum','Dinge im Raum',['strom','schalter','koeder','pin','schluessel','ruecken','luefter','glas','nachsehen','rohr','hebel','blick','gross','hinsehen','klappe','zwei']],
  ['tipps','Tipps','Gut zu wissen',['tipp','anruf','schwer','stand']],
  ['zuzweit','Zu zweit','Zu zweit spielen',['zuzweit','bauen']]
]
const EDGE=16 // ticks to fade in and out of a scene
let air // one layer of haze for all cards, only the card that is seen moves
// ---- the picture of one card
class Stage{
  constructor(box,met){
    this.box=box;this.met=met;this.canvas=box.querySelector('canvas');this.props=box.querySelector('.props');this.hands=[...box.querySelectorAll('.hand')]
    this.time=3;this.hero=new Image();this.hero.src='art/hero1.webp'
  }
  words(q,text){const e=this.box.querySelector(q);if(e&&e.textContent!==text)e.textContent=text}
  size(){
    const W=this.box.clientWidth,H=this.box.clientHeight,dpr=Math.min(devicePixelRatio,2)
    if(!W||W===this.W&&H===this.H)return
    this.W=W;this.H=H;this.canvas.width=W*dpr;this.canvas.height=H*dpr
    this.ctx=this.canvas.getContext('2d');this.dpr=dpr;this.screen=null
    this.box.classList.toggle('narrow',W<480)
    if(this.view)this.fit()
  }
  show(id){
    this.id=id;this.scene=scenes[id];this.level=null;this.screen=null;this.box.classList.toggle('pair',!!this.scene.double)
    this.props.innerHTML=this.scene.prop?.(k=>glyph(k),this.met)||''
    this.begin()
  }
  begin(){this.n=0;this.shot=null;this.shots=[];this.spots=null;if(this.scene.room)this.swap(this.scene.room,true)}
  swap(level,fresh){ // another level, or the same one from the beginning
    const same=this.level===level,edit=!!this.scene.edit||!!this.shot?.[5]
    this.level=level;this.g=create(level)
    if(fresh){this.g.tick=this.scene.from||0;positionGuards(this.g)}
    this.view??=new Scene(this)
    if(same){this.view.game=this.g;this.view.gone=new Set();settle()}else this.view.load(this.g,edit)
    this.fit()
  }
  fit(){
    const v=this.view,[W,H]=this.scene.double?this.screen||=pane(this.W,this.H):[this.W,this.H-(this.W<480&&this.scene.low||0)]
    v.width=W;v.height=this.scene.double?H:this.H;v.dpr=this.dpr
    if(this.scene.double){this.pane??=document.createElement('canvas');this.pane.width=W*this.dpr;this.pane.height=H*this.dpr;v.canvas=this.pane}else v.canvas=this.canvas
    if(!this.level)return
    const pts=v.game.objects.map(p=>[(p.x-p.y)*60,(p.x+p.y)*30]),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
    const a=Math.min(...xs)-62,b=Math.max(...xs)+62,c=Math.min(...ys)-92,d=Math.max(...ys)+62
    const k=this.unit=Math.min(W*1.05/(b-a),H/(d-c),1.3)
    v.home=[W/2-(a+b)/2*k,H/2-(c+d)/2*k,k];[v.x,v.y,v.scale]=v.home
  }
  advance(){ // one tick
    const s=this.scene
    if(s.double){
      const now=s.films.findLast(f=>this.n>=f[0]&&this.n<f[1])
      if(now&&now!==this.shot){this.shot=now;this.swap(now[3],true);this.since=this.n}
      this.cut=!!now
      if(now)for(const [at,what] of now[4])if(this.n-this.since===at)what(this.g,this)
    }else for(const [at,what] of s.do||[])if(this.n===at)what(this.g,this)
    if(this.g&&!this.g.result){if(!this.scene.edit&&!this.shot?.[5])step(this.g);this.g.events=[]}
    this.n++
  }
  draw(dt){
    this.size()
    if(!this.W)return
    const s=this.scene,c=this.ctx,n=this.n,W=this.W,H=this.H
    this.time+=dt
    s.each?.(this,this.g,n)
    if(this.view&&this.level){
      const v=this.view,[k,fx,fy,u]=[s.camera?.(n,this)??1].flat(),[X,Y,K]=v.home // nearer, to the middle or to a field, which comes to the middle with u=1
      const [a,b]=fx===undefined?[W/2,H/2]:[(fx-fy)*60*K+X,(fx+fy)*30*K+Y]
      v.scale=K*k;v.x=a-(a-X)*k+(W/2-a)*(u||0);v.y=b-(b-Y)*k+(H/2-b)*(u||0)
      if(s.double)[v.x,v.y,v.scale]=v.home
      v.draw(this.time,dt)
    }
    c.setTransform(this.dpr,0,0,this.dpr,0,0)
    if(s.double)this.pair(n)
    else if(!s.room){c.clearRect(0,0,W,H);s.paint?.(this,this.g,n)}
    if(!still.matches)this.canvas.style.opacity=Math.min(1,n/EDGE,(s.end-n)/EDGE)
    const hands=s.hand?.(this,n)||[]
    this.hands.forEach((e,i)=>{
      const f=hands[i]
      e.style.opacity=f?f.a:0
      if(!f)return
      e.style.transform='translate('+f.x.toFixed(1)+'px,'+f.y.toFixed(1)+'px)';e.classList.toggle('down',f.down)
    })
    if(s.steps){const k=s.step(n);if(k!==this.told){this.told=k;this.box.parentNode.querySelectorAll('li').forEach((e,i)=>e.classList.toggle('on',i===k))}}
  }
  pair(n){
    const c=this.ctx,s=this.scene
    c.clearRect(0,0,this.W,this.H)
    const side=this.shot?.[2]??0
    if(this.cut){ // each screen keeps its last picture
      const keep=this.shots[side]??=document.createElement('canvas')
      if(keep.width!==this.pane.width||keep.height!==this.pane.height){keep.width=this.pane.width;keep.height=this.pane.height}
      const x=keep.getContext('2d');x.fillStyle='#0a1a24';x.fillRect(0,0,keep.width,keep.height);x.drawImage(this.pane,0,0)
    }
    const d=devices(this,['Du','Dein Mitspieler'],(i,...at)=>{if(this.shots[i]){c.globalAlpha=this.cut&&i===side?1:.45;c.drawImage(this.shots[i],...at);c.globalAlpha=1}})
    const card=(shot,replay)=>()=>{
      c.fillStyle='#0a1a24';c.fillRect(-d.w/2,-d.h/2,d.w,d.h);if(shot)c.drawImage(shot,-d.w/2,-d.h/2,d.w,d.h)
      c.strokeStyle='#ffae32';c.lineWidth=4;c.strokeRect(-d.w/2,-d.h/2,d.w,d.h)
      if(replay){c.fillStyle='#ffae32';c.beginPath();c.moveTo(-d.h*.16,-d.h*.2);c.lineTo(d.h*.2,0);c.lineTo(-d.h*.16,d.h*.2);c.fill()}
    }
    travel(this,d,(n-175)/95,false,card(this.shots[0]))
    travel(this,d,(n-555)/85,true,card(this.shots[1],true))
    if(!this.view)return // the very first picture, before the first film
    const [vx,vy,k]=this.view.home
    this.spots=(i,x,y)=>[d.x[i]+(x-y)*60*k+vx,d.y[i]+(x+y)*30*k+vy]
  }
  pose(){ // stands still at the moment that says most
    this.begin()
    while(this.n<this.scene.pose)this.advance()
    settle();this.draw(.4)
  }
  free(){ // can be shown again afterwards
    for(const c of [this.canvas,this.pane,this.view?.floor,...this.shots||[]])if(c)c.width=c.height=0
    this.id=this.view=this.pane=this.level=this.screen=null;this.shots=[];this.W=this.seen=0
  }
}
class Scene extends View{ // the view of the game on a small canvas, without what belongs to a whole screen
  constructor(stage){super(stage.canvas,{addEventListener(){},getContext(){return null}});this.haze={load(){},draw:(v,t,dt)=>mist(v,t,dt)}}
  resize(){} // Stage does that
  fit(){}
  lens(){}
  pointer(){}
  friend(){return null}
}
function mist(v,t,dt){ // the haze is drawn into the same canvas, so that it stays when the card does
  if(v.edit)return
  if(air===undefined){air=new Haze(document.createElement('canvas'));air.quality=.6}
  if(!air.gl)return
  if(air.owner!==v||air.floor!==v.floor){air.owner=v;air.floor=v.floor;air.load(v.game,v.bounds,{})}
  air.game=v.game;air.draw(v,t,dt)
  if(air.quality<.24)return
  const c=v.canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.drawImage(air.canvas,0,0,v.canvas.width,v.canvas.height)
}
let glyph=()=>''
export const HAND='<i class="hand"><svg viewBox="0 0 40 64" aria-hidden="true">'+(mouse?'<path d="M2 2 2 28 9 22 14 33 19 31 14 20 23 20Z" fill="#f2f7fc" stroke="#050d15" stroke-width="2"/>':
  '<path d="M4 12C4 5 9 2 13.5 2S23 5 23 12L25 28C32 30 38 35 38 44L36 64 14 64C11 54 5 44 4.5 34Z" fill="#dfe9ef" stroke="#050d15" stroke-width="2"/><path d="M8.5 12C8.5 8 11 6.5 13.5 6.5S18.5 8 18.5 12L18.5 15C15.5 16.5 11.5 16.5 8.5 15Z" fill="#fff" stroke="#8ea3b1" stroke-width="1"/>')+'</svg></i>'
// ---- the cards. met says what somebody knows already, `at` where to begin: a card and perhaps one of its subjects.
export function guide(box,met,draw,at=[]){
  glyph=draw
  const text=s=>typeof s.text==='function'?s.text(met):s.text
  const words=s=>(s.steps?'<ol>'+s.steps.map(l=>'<li>'+l.replace(/^[^:]+:/,'<b>$&</b>')+'</li>').join('')+'</ol>':'')+(text(s)?'<p>'+text(s)+'</p>':'')
  const list=cards.map(([id,tab,title,all])=>({id,tab,title,all:all.filter(k=>!scenes[k].met||scenes[k].met(met))}))
  const pages=list.flatMap((c,card)=>c.all.map(k=>({c,card,k}))) // every subject is a page of its own: whoever only goes on misses nothing
  const slide=({c,k:id},i)=>'<section aria-label="'+c.title+(c.all.length>1?': '+scenes[id].name:'')+'"><figure>'+'<canvas aria-hidden="true"></canvas><div class="props" aria-hidden="true"></div>'+HAND+HAND+'</figure><div class="words"><div class="head">'+
    '<button data-id="seite-'+(i-1)+'" class="icon clean" aria-label="Zurück"'+(i?'':' disabled')+'>'+draw('arrow-left')+'</button><h3>'+(c.id==='raum'?'<span class="all">'+c.title+'</span><span class="one">'+scenes[id].name+'</span>':c.title)+'</h3><button data-id="seite-'+(i+1)+'" class="icon clean next" aria-label="Weiter"'+(i<pages.length-1?'':' disabled')+'>'+draw('arrow-left')+'</button></div>'+
    (c.all.length>1?'<div class="themen'+(c.id==='raum'?' signs':'')+'" role="group">'+c.all.map(k=>'<button data-id="thema-'+k+'" aria-pressed="'+(k===id)+'" aria-label="'+scenes[k].name+'">'+(scenes[k].sign?draw(scenes[k].sign):'')+'<span>'+scenes[k].name+'</span></button>').join('')+'</div>':'')+'<div class="text">'+words(scenes[id])+'</div></div></section>'
  box.innerHTML='<div class="cards">'+pages.map(slide).join('')+'</div><div class="tabs" role="group" aria-label="Themen">'+list.map((c,i)=>'<button data-id="karte-'+i+'"'+(c.id==='zuzweit'?' class="apart"':'')+'>'+c.tab+'</button>').join('')+'</div>'
  const track=box.querySelector('.cards'),slides=[...track.children],tabs=[...box.querySelectorAll('.tabs button')]
  const stages=slides.map(s=>new Stage(s.querySelector('figure'),met))
  let now=-1,on=true,last=0,acc=0,aim=null
  const was=settle()
  const middle=(row,e)=>{if(row&&row.scrollWidth>row.clientWidth)row.scrollLeft=e.offsetLeft-row.offsetLeft-(row.clientWidth-e.offsetWidth)/2}
  function ready(i){const s=stages[i];if(s.id)return;s.size();s.show(pages[i].k)}
  function rest(i){if(!stages[i]||stages[i].seen)return;stages[i].seen=true;const r=settle();ready(i);stages[i].pose();settle(r)} // stands still beside the page that is seen
  function open(i){
    if(i===now)return
    now=i;last=0
    slides.forEach((s,k)=>s.inert=k!==i);tabs.forEach((t,k)=>t.setAttribute('aria-current',k===pages[i].card))
    const tab=tabs[pages[i].card],row=slides[i].querySelector('.themen');middle(tab.parentNode,tab);middle(row,row?.querySelector('[aria-pressed=true]'))
    stages.forEach((s,k)=>{if(Math.abs(k-i)>2&&s.id)s.free()}) // only a few pictures at a time, a tablet has little memory for them
    settle();ready(i);stages[i].begin();stages[i].size();still.matches?stages[i].pose():stages[i].draw(0)
    for(const k of [i+1,i-1])setTimeout(()=>{if(on&&now===i)rest(k)},k>i?250:500)
    stages[i].seen=true
  }
  function turn(i,smooth=true){
    if(!slides[i])return
    if(Math.abs(i-now)>2)smooth=false // not past a dozen pages
    aim=i;track.scrollTo({left:slides[i].offsetLeft-slides[0].offsetLeft,behavior:smooth&&!still.matches?'smooth':'instant'});open(i)
  }
  track.addEventListener('scroll',()=>{
    const i=Math.round(track.scrollLeft/track.clientWidth)
    if(aim!==null){if(Math.abs(track.scrollLeft-aim*track.clientWidth)<2)aim=null;return} // on the way to a card that was chosen
    open(i)
  },{passive:true})
  track.addEventListener('pointerdown',()=>{aim=null})
  // A short slow swipe slips back in some browsers, above all on a phone held sideways: it is meant all the same.
  let from=null
  track.addEventListener('touchstart',e=>{const t=e.touches[0];from=e.touches.length===1&&!e.target.closest('.themen')?{x:t.clientX,y:t.clientY,now}:null},{passive:true})
  track.addEventListener('touchend',e=>{
    const f=from,t=e.changedTouches[0],dx=t.clientX-(f?.x||0),dy=t.clientY-(f?.y||0);from=null
    if(f&&Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy))setTimeout(()=>{if(on&&now===f.now&&aim===null)turn(now-Math.sign(dx))},220)
  },{passive:true})
  box.addEventListener('click',e=>{
    const id=e.target.closest('button')?.dataset.id||''
    if(id.startsWith('karte-'))turn(pages.findIndex(p=>p.card===+id.slice(6)))
    if(id.startsWith('seite-')){const next=id.slice(6)>now;turn(+id.slice(6));(slides[now].querySelector(next?'.next:enabled':'.icon:enabled')||slides[now].querySelector('.icon:enabled')).focus({preventScroll:true})}
    if(id.startsWith('thema-')){turn(pages.findIndex(p=>p.k===id.slice(6)));slides[now].querySelector('[aria-pressed=true]').focus({preventScroll:true})}
  })
  const alive=()=>box.isConnected&&box.closest('dialog').open
  function key(e){
    if(!alive())return
    const d={ArrowLeft:-1,ArrowRight:1}[e.key]
    if(d&&slides[now+d]){e.preventDefault();turn(now+d)}
  }
  window.addEventListener('keydown',key)
  const watch=new ResizeObserver(()=>{
    if(!on)return
    turn(now,false);stages.forEach((s,i)=>s.seen=i===now)
    stages[now].size();if(still.matches)stages[now].pose()
    for(const k of [now+1,now-1])if(stages[k]?.id){stages[k].size();rest(k)}
  })
  const first=Math.max(0,pages.findIndex(p=>p.k===at[1]&&p.c.id===at[0]),pages.findIndex(p=>p.c.id===at[0]))
  turn(first,false);watch.observe(track)
  function frame(t){
    if(!alive()){ // closed: nothing goes on behind it
      on=false;watch.disconnect();window.removeEventListener('keydown',key);stages.forEach(s=>s.id&&s.free());settle(was)
      air?.gl?.getExtension('WEBGL_lose_context')?.loseContext();air=undefined
      return
    }
    requestAnimationFrame(frame)
    const dt=Math.min(.1,last?(t-last)/1000:0),s=stages[now];last=t
    if(still.matches||document.hidden)return
    for(acc=Math.min(6,acc+dt*60*(s.scene.pace?.(s.n)??1));acc>=1;acc--)s.advance()
    if(s.n>=s.scene.end)s.begin()
    s.draw(dt)
  }
  requestAnimationFrame(frame)
  if(window.heist)window.heist.guide=()=>({now,card:pages[now].card,topic:pages[now].k,pages:pages.map(p=>p.k),cards:list.map(c=>c.all),n:stages[now].n,on})
}
