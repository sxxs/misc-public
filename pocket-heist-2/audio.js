// Recorded sound: effects, loops, the score in three stems and Vera's voice.
// Everything is made in advance by the scripts in werkzeug/.
import {BEAT,files,pieces,player} from './partitur.js'
import {file,ahead,sooner} from './laden.js'
const AC=window.AudioContext||window.webkitAudioContext
// Without this iPads mute the game together with the ringer.
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
const ctx=new AC({latencyHint:'interactive'})
const MUSIC=.75,SPEECH=1.7
const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g}
const limit=(threshold,ratio,release,to)=>{const l=ctx.createDynamicsCompressor();l.threshold.value=threshold;l.ratio.value=ratio;l.attack.value=.002;l.release.value=release;l.connect(to);return l}
// Rounds off what goes beyond `from`, so that nothing is louder than `top`. Below that it changes nothing.
function round(from,top,to){
  const w=ctx.createWaveShaper(),k=top-from
  w.curve=Float32Array.from({length:2049},(_,i)=>{const x=i/512-2,m=Math.abs(x);return Math.sign(x)*(m<from?m:from+k*Math.tanh((m-from)/k))})
  w.connect(to)
  return gain(.5,w) // the curve goes from -2 to 2
}
// Two ways to the loudspeaker: her voice, and the room with everything else, each with a limiter of its own. In one limiter
// she only pressed the music down and never got louder herself.
const master=gain(1,round(.86,.98,ctx.destination))
const room=gain(1,master),mix=limit(-9,8,.18,room),tunes=gain(MUSIC,mix),noises=gain(1,mix),effects=gain(.9,noises),beds=gain(1,noises) // room: steps back while she speaks
const her=gain(1,master),speech=gain(SPEECH,limit(-20,12,.12,round(.5,.74,her))) // rounded: the single hard consonants that her limiter lets through
const veil=ctx.createBiquadFilter() // closes when the thief is cloaked or somebody speaks
veil.type='lowpass';veil.frequency.value=2400;veil.Q.value=.6;veil.connect(tunes)
const score=gain(.8,veil)
// The station around what happens in it: a hall of steel, dark, a good second long. It is computed, two different ears.
const hall=ctx.createConvolver()
{
  const sr=ctx.sampleRate,n=Math.round(1.5*sr),b=ctx.createBuffer(2,n,sr)
  for(let c=0;c<2;c++){
    const x=b.getChannelData(c);let y=0
    for(let i=Math.round(.014*sr);i<n;i++){const t=i/sr;y+=(Math.random()*2-1-y)*(.1+.5*Math.exp(-t*5));x[i]=y*Math.exp(-t*4.6)} // it gets darker as it fades
    for(const t of [.017,.029,.041,.063])x[Math.round((t+c*.0037)*sr)]+=.5*Math.exp(-t*14)
  }
  hall.buffer=b;hall.connect(gain(.9,noises))
}
// Evens out a stem: the piano between 400 and 2500 Hz stood far above everything low, and loud bars 9 dB above quiet ones.
function even(to,alarm){
  const l=ctx.createDynamicsCompressor(),h=ctx.createBiquadFilter(),d=ctx.createBiquadFilter()
  l.threshold.value=-30;l.ratio.value=4;l.knee.value=12;l.attack.value=.012;l.release.value=.35;l.connect(to)
  h.type='highshelf';h.frequency.value=900;h.gain.value=alarm?-1:-5;h.connect(l);d.type='lowshelf';d.frequency.value=260;d.gain.value=alarm?0:3;d.connect(h)
  return d
}
const listen=ctx.createAnalyser();listen.fftSize=256;listen.smoothingTimeConstant=.5;speech.connect(listen)

const panel=['click','wecken','auf','zu','wahl'],PLACE=.72 // what sounds in the place and not at the panel is this much quieter, and has the hall around it
const sounds=[...panel,'setzen','weg','drehen','taste','nein','start','kern1','kern2','kern3','kern4','tarnung','enttarnt','schalter','tor','torzu','warnung','notiz','koeder',
  'klemmt','laden','strom','dreh1','dreh2','alarm','erwischt','kurz','sieg','fern1','fern2','fern3','fern4','fern5','fern6']
const inserts=['streu','suchlicht','zaehler','leer','versiegen','standby','blende','sinken']
const pairs=['rost','stahl','licht'] // werkzeug/wachruf.py, each warning has its own catch
const more=[...inserts,'verlust',...pairs.map(k=>'erwischt-'+k),'luefter','einlegen','klappern','rollen','klack','blick','ruhe','aufhorchen','hebel','feder','bolzen','riegel','seufzer'] // extra mechanisms in later levels
// The alarm: a call over the music, which steps back, and a catch that belongs to it (`pairs`, by Codex, chosen by the author with the
// long impact): steel for the guards on tracks, rust for all others. To compare, by address: ?alarm=rost, stahl, licht for all, &boom=0 (without the long impact), ?alarm=doedd (two low tones), klingel, sirene, beides (werkzeug/sirene.py), ?alarm=alt (a layer of music, nobody heard it) and ?alarm=puls (a low pulse).
const options=new URLSearchParams(globalThis.location?.search)
const MIXED=['klingel','sirene','beides',...pairs],ALARM=(k=>[...MIXED,'doedd','alt','puls'].includes(k)?k:'wachen')(options.get('alarm'))
const calls=ALARM==='wachen'?['rost','stahl']:pairs.includes(ALARM)?[ALARM]:[],paired=calls.length>0
const boom=paired&&options.get('boom')!=='0'
sounds.push(...calls.map(k=>'erwischt-'+k))
if(boom)sounds.push('verlust')
const loops=['schweben','schub','wache','raupe','schacht'],stems=['grund','schlag',...ALARM==='alt'?['alarm']:[],'menue'],EDGE=.1
const level={verlust:.96,click:.32,wecken:.44,auf:.34,zu:.34,wahl:.42,setzen:.5,weg:.4,drehen:.35,taste:.4,nein:.55,start:.7,kern1:.75,kern2:.75,kern3:.75,kern4:.75,tarnung:.7,enttarnt:.5,schalter:.75,tor:.85,torzu:.85,warnung:.49,
  notiz:.65,koeder:.8,klemmt:.5,laden:.35,strom:.6,dreh1:.28,dreh2:.28,alarm:.75,erwischt:.95,kurz:.95,sieg:.95,triumph:1,triumph2:1,fern1:.35,fern2:.35,fern3:.3,fern4:.42,fern5:.26,fern6:.22,
  einlegen:.75,klack:.8,blick:.6,hebel:.7,feder:.6,bolzen:.75,riegel:.95}
const bank={}
let lost=false // something could not be fetched
let on=true,playing=null,parts=null,pending,line=0 // line: a bar line of the stems
const where=path=>'klang/'+path+'?v=2.56.0' // raise it when sound was rendered again under an old name
async function data(path,rank){
  const inside=globalThis.KLANG?.[path] // the single-file edition carries its sounds along
  if(inside)return Uint8Array.from(atob(inside),c=>c.charCodeAt(0)).buffer
  return file(where(path),rank,path.startsWith('musik/'))
}
const decode=b=>new Promise((yes,no)=>ctx.decodeAudioData(b.slice(0),yes,no))
// rank: how urgent it is, see laden.js. Asked for again more urgently it is fetched sooner.
const fetchSound=(key,path,rank=6)=>bank[key] instanceof AudioBuffer?bank[key]:bank[key]?(sooner(where(path),rank),bank[key]):bank[key]=data(path,rank).then(decode).then(b=>bank[key]=key.startsWith('vera/')?one(b):b).catch(()=>{delete bank[key];lost=true})
// Her voice is the same in both ears: one channel is enough, and only the last ones that were asked for are kept, a telephone needs nineteen.
const VOICES=24,one=b=>{const m=ctx.createBuffer(1,b.length,b.sampleRate);m.copyToChannel(b.getChannelData(0),0);return m}
function tidy(latest){ // latest: the one just asked for, it moves to the end of the line
  if(bank[latest]){const b=bank[latest];delete bank[latest];bank[latest]=b}
  const all=Object.keys(bank).filter(k=>k.startsWith('vera/')&&bank[k] instanceof AudioBuffer)
  for(const k of all.slice(0,Math.max(0,all.length-VOICES)))delete bank[k]
}
const ready=key=>bank[key] instanceof AudioBuffer?bank[key]:null
// A loop carries a tenth of a second more on both ends, which hides the seam.
function loop(key,to,when=ctx.currentTime){
  const s=ctx.createBufferSource()
  s.buffer=ready(key);s.loop=true;s.loopStart=EDGE;s.loopEnd=s.buffer.duration-EDGE
  s.connect(to);s.start(when,EDGE)
  return s
}
// The one-shot alarm must never occupy the slot of the synchronous alarm stem.
const musicKey=k=>stems.includes(k)?'score/'+k:k
const going=new Set()
export const load=()=>pending??=(async()=>{
  lost=false
  // Every stem begins when it is there, in step with the others. On a bad line the game has its most important sounds first.
  if(!parts)line=ctx.currentTime+.08
  parts??=Object.fromEntries(stems.map(k=>[k,gain(0,score)]))
  for(const k of stems)if(!going.has(k))Promise.resolve(fetchSound(musicKey(k),'musik/'+k+'.mp3',k==='menue'?4:7)).then(()=>{if(ready(musicKey(k))&&!going.has(k)){going.add(k);join(k)}})
  await Promise.all([...sounds,...loops].map(k=>fetchSound(k,'sfx/'+k+'.mp3',MAIN.test(k)?4:6)))
  await Promise.all(['triumph','triumph2'].map(k=>fetchSound(k,'musik/'+k+'.mp3',6)))
  for(const k of calls)await fetchSound('ruf-'+k,'musik/alarm-'+k+'.mp3',4)
  if(lost)setTimeout(()=>pending=null,5000) // the line was gone: the next tap tries again what is missing
})()
function again(){if(broken)wanted=broken=null;if(parts&&lost){pending=null;load()}}
addEventListener('online',again)
const MAIN=/^(start|kern\d|schalter|tor|nein|erwischt.*|verlust|kurz|sieg|schweben|schub|raupe|wache)$/
function join(k){
  const g=parts[k],s=ctx.createBufferSource(),b=ready(musicKey(k)),long=b.duration-2*EDGE,at=Math.max(ctx.currentTime+.03,line)
  s.buffer=b;s.loop=true;s.loopStart=EDGE;s.loopEnd=b.duration-EDGE
  s.connect(/grund|alarm/.test(k)?even(g,k==='alarm'):g);s.start(at,EDGE+(at-line)%long)
}
export const awake=()=>ctx.state==='running'
// The first screen has its own piece. It is fetched at once and does not wait for the rest; every time it begins at its beginning.
let opening=null
export function firstPiece(){
  for(const k of panel)fetchSound(k,'sfx/'+k+'.mp3',.5)
  return fetchSound('titel','musik/titel.mp3',.5) // it has to be there with the first touch
}
function title(yes){
  if(yes&&!opening&&ready('titel')&&awake()&&on){
    const g=gain(.85,tunes),s=loop('titel',g,ctx.currentTime+.03);opening={g,s}
  }else if(!yes&&opening){
    aim(opening.g.gain,0,.45);opening.s.stop(ctx.currentTime+3);opening=null
  }
}
export function unlock(wake=false){
  if(!on||document.hidden)return
  if(!awake())ctx.resume().catch(()=>{})
  load()
  // The audio clock stands still until resume completes. Queue the relay on that clock.
  if(wake===true){
    const at=performance.now()
    const play=()=>{
      if(on&&!document.hidden&&ready('wecken')&&performance.now()-at<350)playBuffer('wecken',1,1,0)
    }
    if(ready('wecken'))play()
    else bank.wecken?.then(play)
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx.suspend().catch(()=>{})
  else if(on)ctx.resume().catch(()=>{})
})
export function sound(k,{volume=1,rate=1,pan=0}={}){
  if(k==='start'&&tail)stopImpact()
  if(!on||ctx.state!=='running'||volume<.02)return
  if((k==='erwischt'||k==='kurz')&&paired){ // caught, or struck by the current
    caught=true
    stopCall()
    if(boom&&ready('verlust'))impact(volume,pan)
    struck=k==='kurz'
    const lock='erwischt-'+pair
    if(!struck&&ready(lock)){k=lock;volume*=presence()}
  }
  if(!ready(k)){if(k==='click')load();return}
  playBuffer(k,volume,rate,pan)
}
// These close recordings already contain their room. Keep their sources together so
// a skip can fade only the current insert without cutting off the next briefing.
export function prepareInsert(keys){
  for(const key of new Set(keys))fetchSound(key,'sfx/'+key+'.mp3')
}
export function insertSounds(){
  const bus=gain(1,effects),active=new Set()
  let closed=false
  return {
    play(k,volume,rate=1,pan=0){
      if(closed||!on||ctx.state!=='running'||!ready(k))return
      // The score can drop to 15% for Vera. Keep short, picture-bound
      // contacts at least partly audible without bypassing the effects slider.
      const detail=k==='suchlicht'||k==='zaehler'||k==='leer'
      const lift=detail?Math.min(3,1/Math.sqrt(Math.max(.01,room.gain.value))):1
      const s=playBuffer(k,volume*lift,rate,pan,bus)
      active.add(s);s.onended=()=>active.delete(s)
    },
    stop(){
      if(closed)return
      closed=true
      aim(bus.gain,0,.009)
      for(const s of active)s.stop(ctx.currentTime+.055)
      active.clear()
      setTimeout(()=>bus.disconnect(),90)
    }
  }
}
function playBuffer(k,volume,rate,pan,insert){
  const s=ctx.createBufferSource()
  s.buffer=bank[k]
  s.playbackRate.value=insert||/^erwischt-/.test(k)?rate:rate*(/^kern|sieg|triumph|notiz|koeder|wahl|wecken/.test(k)?1:.97+Math.random()*.06)
  const here=!insert&&!/^triumph/.test(k)&&k!=='taste'&&!panel.includes(k),v=volume*(level[/^erwischt-/.test(k)?'erwischt':k]??.6)*(here?PLACE:1),g=gain(v,insert||(/^triumph/.test(k)?tunes:effects))
  if(here)g.connect(gain(/^fern/.test(k)?1:.32*Math.max(volume,.01)**-.35,hall)) // what is far away is heard by its echo
  if(pan&&ctx.createStereoPanner){
    const p=ctx.createStereoPanner();p.pan.value=Math.max(-.85,Math.min(.85,pan));s.connect(p).connect(g)
  }else s.connect(g)
  s.start(0,/^triumph/.test(k)?EDGE:0)
  return s
}
// The keys of a telephone: two pure tones each.
export function tone(key,phone=false){
  if(!on||ctx.state!=='running')return
  if(phone)sound('taste',{volume:.32})
  const k='123456789*0#'.indexOf(key),now=ctx.currentTime,g=gain(0,effects)
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.07,now+.008);g.gain.setValueAtTime(.07,now+.13);g.gain.linearRampToValueAtTime(0,now+.16)
  for(const f of [[697,770,852,941][Math.floor(k/3)],[1209,1336,1477][k%3]]){
    const o=ctx.createOscillator();o.frequency.value=f;o.connect(g);o.start(now);o.stop(now+.2)
  }
}
export const audioEnabled=()=>on
// The three sliders of the settings, 0 to 100, 75 is how it was mixed. Her voice gets louder in front of her limiter, so
// that it never cracks, and quieter behind it; the camera picture in between always sees the full voice (voiceLevel).
let silent=false // she is turned down all the way: nobody has to step back for her
export function loudness({musik,vera,klang}){
  const k=v=>(v/75)**2
  aim(tunes.gain,MUSIC*k(musik),.03);aim(noises.gain,k(klang),.03)
  aim(speech.gain,SPEECH*Math.max(1,k(vera)),.03);aim(her.gain,Math.min(1,k(vera)),.03)
  silent=!vera
  if(silent)aim(room.gain,1,.1)
}
export const speaking=()=>!!playing
export function enable(v){
  on=v
  master.gain.setTargetAtTime(v?1:0,ctx.currentTime,.03)
  if(!v)hush()
}
// ------------------------------------------------------------------ score
// What sounds in each place: [bed and themes, drums, brightness of the veil, the menu's own piece]
const scenes={title:[0,0,12000,0],menu:[0,0,12000,.68],edit:[0,0,2600,.4],start:[.45,0,6000,0],brief:[.36,0,1800,0],play:[.72,.62,17000,0],end:[.6,.3,9000,0],glory:[0,0,17000,0],rest:[.36,0,1800,0]}
let state='',calm=0,hit=0 // hit: when they saw her
// Seen: the alarm says it, at once (call). A sound of its own before it was heard as a second alarm. It is only needed where the music is turned off.
export function alarmed(again,tracks){ // tracks: a guard that runs on them has seen her
  if(paired){
    caught=false
    // Do not wait for the next animation frame. A direct hit leaves only 80 ms.
    startCall(!parts||tunes.gain.value<.06,tracks?'stahl':'rost')
  }else if(!parts||tunes.gain.value<.06)sound(again?'warnung':'alarm')
}
let lid,horn
const beat=(t,n=1)=>line+Math.ceil((t-line)/BEAT*n)*BEAT/n
// "Dödd-dödd": twice the note d, low and blunt, in the beat of the music. Two beats long, the second one is silent. The harmonics up to
// 1200 Hz are what the small loudspeaker of a phone can play.
function tones(){
  const sr=ctx.sampleRate,b=ctx.createBuffer(1,Math.round((2*BEAT+2*EDGE)*sr),sr),x=b.getChannelData(0),long=.2
  for(const at of [0,BEAT/2])for(let i=0;i<long*sr;i++){
    const t=i/sr,e=Math.min(1,t/.006,(long-t)/.03)
    let y=0;for(let n=1;n<9;n++)y+=Math.sin(2*Math.PI*146.83*n*t)*(n%2?1:.45)/n**.8
    x[Math.round((EDGE+at)*sr)+i]=Math.tanh(y*.9)*e
  }
  return b
}
// The pairs keep one source through brief gaps in sight.
// At capture the lock takes over, including during the frozen picture.
let caught=false,struck=false,warning,tail,pair=calls[0] // pair: whose call sounds, the catch belongs to it
// The dry latch and the loss share one attack. The stereo tail carries
// its own space. Keep it on the effects slider even with music muted.
function impact(volume,pan){
  stopImpact()
  const bus=gain(1,effects)
  const s=playBuffer('verlust',volume,1,pan,bus)
  tail={bus,s}
  s.onended=()=>{bus.disconnect();if(tail?.s===s)tail=null}
}
function stopImpact(){
  if(!tail)return
  aim(tail.bus.gain,0,.03)
  tail.s.stop(ctx.currentTime+.16)
  tail=null;struck=false
}
// Leave room for Vera while keeping the short warning audible over the radio.
const presence=()=>Math.min(2,1/Math.sqrt(Math.max(.01,room.gain.value)))
function startCall(effect,who=pair){
  if(warning&&!warning.ending)return
  stopCall()
  if(calls.includes(who))pair=who
  const b=ready('ruf-'+pair),level=(b?.65:.34)*(effect?MUSIC/.9:1)
  const g=gain(level*presence(),effect?effects:tunes)
  g.gain.setTargetAtTime(level,ctx.currentTime+.23,.23)
  const at=beat(ctx.currentTime,64),s=ctx.createBufferSource()
  s.buffer=b||tones();s.loop=true;s.loopStart=EDGE;s.loopEnd=s.buffer.duration-EDGE
  s.connect(g);s.start(at,EDGE)
  warning={s,g,at,effect}
  s.onended=()=>{if(warning?.s===s)warning=null}
  if(effect)s.stop(at+BEAT) // music off: a single pair on the effects slider
}
function stopCall(){
  if(!warning)return
  warning.g.gain.cancelScheduledValues(ctx.currentTime)
  aim(warning.g.gain,0,.007)
  warning.s.stop(ctx.currentTime+.04)
  warning=null
}
function call(yes){
  if(paired){
    if(caught)return
    if(yes&&tunes.gain.value>=.06)startCall(false)
    if(!yes&&warning&&!warning.effect&&!warning.ending){
      const {s,at}=warning
      warning.ending=true
      s.stop(at+Math.max(1,Math.ceil((ctx.currentTime-at)/BEAT))*BEAT)
    }
    return
  }
  if(!horn){if(!yes)return;const b=ready('ruf');horn={g:gain(b?.65:.34,tunes),b:b||tones()}}
  if(yes&&!horn.s){const s=horn.s=ctx.createBufferSource();s.buffer=horn.b;s.loop=true;s.loopStart=EDGE;s.loopEnd=horn.b.duration-EDGE;s.connect(horn.g);s.start(horn.at=beat(ctx.currentTime+.01,8),EDGE)} // an eighth of a beat at most: she is caught after .3 s
  else if(!yes&&horn.s){horn.s.stop(horn.at+Math.ceil(Math.max(0,ctx.currentTime-horn.at)/BEAT)*BEAT);horn.s=null} // never in the middle of a pair
}
function pulse(yes){ // the reserve: a low pulse behind a lid that opens
  if(!ready('puls')){if(yes)fetchSound('puls','musik/puls.mp3');return}
  if(!lid&&!yes)return
  if(!lid){const f=ctx.createBiquadFilter(),g=gain(0,tunes);f.type='lowpass';f.Q.value=5;f.connect(g);lid={f,g}}
  if(yes&&!lid.s){const s=lid.s=loop('puls',lid.f),q=lid.f.frequency,t=ctx.currentTime;q.cancelScheduledValues(0);q.setValueAtTime(260,t);q.exponentialRampToValueAtTime(2600,t+1.8);aim(lid.g.gain,.8,.03)}
  else if(!yes&&lid.s){aim(lid.g.gain,0,.07);lid.s.stop(ctx.currentTime+.6);lid.s=null}
}
if(ALARM==='puls')fetchSound('puls','musik/puls.mp3')
for(const k of calls)fetchSound('ruf-'+k,'musik/alarm-'+k+'.mp3',4)
if(MIXED.includes(ALARM)&&!paired)fetchSound('ruf','musik/alarm-'+ALARM+'.mp3')
// One recording, one place in the bank, also where a piece uses what the game keeps anyway.
const tune=f=>stems.includes(f)?'score/'+f:/^triumph/.test(f)?f:'stueck/'+f
// Some missions have a piece of their own (partitur.js). It takes the place of the bed and the drums. Only one is kept: it is large.
const chapter=player({ctx,out:score,even,get:f=>ready(tune(f))})
// What belongs to one piece alone is let go with it, what several use stays.
const heavy=new Set(Object.values(pieces).flatMap(files).filter((f,i,l)=>l.indexOf(f)===l.lastIndexOf(f)))
let wanted=null,fetched=0
function fetchPiece(name){
  if(wanted===name)return
  wanted=name;const mine=++fetched,own=files(pieces[name]),all=heavy
  for(const k of Object.keys(bank))if(k.startsWith('stueck/')&&all.has(k.slice(7))&&!own.includes(k.slice(7)))delete bank[k]
  Promise.all([...own,'triumph','triumph2'].map(f=>fetchSound(tune(f),'musik/'+f+'.mp3',f===first(name)?3:5))).then(()=>{
    if(mine!==fetched){for(const f of own)if(all.has(f)&&!files(pieces[wanted]).includes(f))delete bank['stueck/'+f]} // somebody chose another mission meanwhile
    else if(!whole(name))broken=name
  })
}
let broken=null // could not be fetched: the old music plays there
const whole=name=>[...files(pieces[name]),'triumph','triumph2'].every(f=>ready(tune(f)))
// The track that sounds on the way comes first. With it the piece begins, what belongs to later states joins when it is there.
const first=name=>{const p=pieces[name];return p.tracks[Object.keys(Object.values(p.states)[0].mix)[0]]}
// The next mission's piece, to have it there in time. Only what sounds first: the rest follows when the mission is chosen.
export const prepareMusic=name=>{if(name&&!globalThis.KLANG&&!bank[tune(first(name))])ahead(where('musik/'+first(name)+'.mp3'),5,true)}
let bedded=false
export const scored=()=>!!chapter.piece&&whole(wanted) // a piece plays that brings its own ending
export const heard=file=>chapter.heard(file)
export const chapterStatus=()=>chapter.status
const aim=(p,v,s)=>p.setTargetAtTime(v,ctx.currentTime,s)
// In flight the music stays in the background. It opens when a mission begins and again when the last core is taken (`open`).
// own: {piece,state} of a mission with a piece of its own. It is fetched while the menu still plays.
export function music(scene,alarm=0,cloak=false,open=true,own=null){
  title(scene==='title')
  if(tail&&!(scene==='end'||scene==='play'&&(struck||caught&&alarm>0)))stopImpact()
  if(!parts)return
  if(own)fetchPiece(own.piece)
  else if(/start|brief|play/.test(scene)&&!bedded){bedded=true;for(const k of ['grund','schlag'])fetchSound('score/'+k,'musik/'+k+'.mp3',3)} // most missions do not need these two
  const plays=!!own&&!!chapter.piece&&chapter.piece===pieces[own.piece] // until it has come there is only the air of the station in flight
  const mine=!!own&&broken!==own.piece,k={start:.8,brief:.5,play:1,end:.8,glory:1,rest:.5}[scene]
  const now=ctx.currentTime
  if(caught&&(scene!=='play'||!alarm)){caught=false;calm=0}
  if(alarm>0)calm=now+1.4 // the alarm stays a moment longer than the red light
  const danger=scene==='play'&&now<calm
  if(!danger)hit=now
  // Who flies straight into the light is caught after a third of a second: the layer has to stand out from its very first moment.
  const first=ALARM!=='puls'&&danger&&now<hit+.9,duck=ALARM==='puls'?.3:first?.4:.72
  if(ALARM==='puls')pulse(danger)
  if(ALARM==='doedd'||paired||MIXED.includes(ALARM))call(danger)
  if(!mine||!k)chapter.stop()
  else if(plays||chapter.can(pieces[own.piece],own.state)){
    const low=scene==='play'&&!open&&own.state==='weg'
    chapter.play(pieces[own.piece],own.state,k*(low?pieces[own.piece].low||.68:1)*(danger?duck:1),first?.03:danger?.1:low?2.2:.5,line)
  }
  const late=scene==='start'&&mine&&!chapter.can(pieces[own.piece],own.state) // on its way: the menu plays on until then
  const next=scene+danger+first+cloak+open+mine+late
  if(next===state)return
  let [bed,drums,bright,home]=scenes[scene]
  const back=scene==='play'&&!open,slow=scene==='play'&&state.startsWith('play')&&!danger
  if(back){bed*=.45;drums*=.5}
  if(mine)bed=drums=0
  if(late)home=scenes.menu[3]
  aim(parts.grund.gain,danger?bed*duck:bed,first?.03:danger?.1:scene==='glory'?.12:slow?back?2.2:.9:.5)
  aim(parts.menue.gain,home,home?.9:.35)
  aim(parts.schlag.gain,danger?drums*(ALARM==='puls'?0:ALARM==='alt'?1.2:1):drums,danger?.06:slow?back?2.2:.9:.35)
  if(parts.alarm)aim(parts.alarm.gain,first?1.2:danger?.6:0,first?.015:danger?.3:.55)
  aim(veil.frequency,cloak&&scene==='play'?620:bright,cloak?.05:.3)
  state=next
}
// ------------------------------------------------------------------ what hums
let hum // she hovers without a motor: a field that hums, and a brighter layer on top of it as long as she flies
const drones=[],tracks=[] // the guards that fly, and those on tracks
export function machines(run,speed,near,rolling,busy,gaze){ // the nearest guards as {volume,pan}: up to three that fly, two on tracks
  if(!on||ctx.state!=='running'||!loops.every(ready))return
  if(!hum){
    hum=[gain(0,effects),gain(0,effects)];hum.map((g,i)=>g.source=loop(['schweben','schub'][i],g))
    for(const [list,key,rates] of [[drones,'wache',[1,.89,1.122]],[tracks,'raupe',[.95,1.06]]]){
      for(const rate of rates){
        const g=gain(0,effects),p=ctx.createStereoPanner?.(),filter=ctx.createBiquadFilter()
        filter.type='lowpass';filter.Q.value=.55;filter.connect(p||g);p?.connect(g)
        loop(key,filter).playbackRate.value=rate
        list.push({g,p,filter})
      }
    }
  }
  aim(hum[0].gain,run?.09+.06*speed:0,.16);aim(hum[0].source.playbackRate,1+.03*speed,.2)
  aim(hum[1].gain,run?.27*speed:0,speed>.5?.1:.24);aim(hum[1].source.playbackRate,.92+.14*speed,.14) // it swells, and sinks a little when she stops
  breathe(run,busy)
  if(gaze&&!peace&&ready('ruhe')){
    peace=gain(0,effects)
    loop('ruhe',peace)
  }
  if(peace)aim(peace.gain,gaze?.16:0,gaze?.6:.075)
  for(const [list,all,k] of [[drones,near,.3],[tracks,rolling,.4]])list.forEach(({g,p,filter},i)=>{
    const n=run&&all[i]
    // The nearest links and coils have a clear edge. The far end of the hall swallows it.
    aim(g.gain,n?n.volume*k:0,!n&&list===tracks?.035:.12)
    if(n)aim(filter.frequency,1050+8100*Math.sqrt(n.volume),.13)
    if(n&&p)aim(p.pan,Math.max(-.8,Math.min(.8,n.pan)),.12)
  })
}
// The air of the station: two layers of the same recording at different speeds, each of
// them wanders in loudness and colour, so that it never sounds the same for long.
const winds=[]
let peace
function breathe(run,busy){
  if(!winds.length)for(const speed of [.78,1.13]){
    const g=gain(0,beds),f=ctx.createBiquadFilter()
    f.type=speed<1?'lowpass':'bandpass'
    f.frequency.value=speed<1?540:1280
    f.Q.value=.58;f.connect(g)
    const source=loop('schacht',f);source.playbackRate.value=speed
    winds.push({g,f,source,speed,next:0})
  }
  const now=ctx.currentTime
  aim(beds.gain,run?(busy?.58:1):0,run?.35:.085)
  for(const w of winds){
    if(now<w.next)continue
    const still=Math.random()<.22,k=1.5+Math.random()*3.5
    aim(w.g.gain,still?.08:.23+.2*Math.random(),k)
    aim(w.f.frequency,w.speed<1?560+620*Math.random():1000+960*Math.random(),k)
    aim(w.source.playbackRate,w.speed*(.92+.16*Math.random()),k)
    w.next=now+k+1+Math.random()*7
  }
}
// A key core in the tube: it rolls, or it rattles somewhere, and the sudden silence counts as much.
export const loadMore=()=>more.forEach(k=>fetchSound(k,'sfx/'+k+'.mp3',4))
let tube
export function rattle(rolls,volume,pan){
  if(!on||ctx.state!=='running'||!ready('rollen')||!ready('klappern')||!tube&&!volume)return
  if(!tube){
    const p=ctx.createStereoPanner?.(),to=gain(1,effects);p?.connect(to)
    tube={p,a:gain(0,p||to),b:gain(0,p||to)};loop('rollen',tube.a);loop('klappern',tube.b)
  }
  aim(tube.a.gain,rolls?volume:0,volume?.05:.012);aim(tube.b.gain,rolls?0:volume,volume?.05:.012)
  if(tube.p)aim(tube.p.pan,Math.max(-.7,Math.min(.7,pan||0)),.1)
}
// Fans: a low rush that never sounds even, louder near the draught and for whoever is in it.
let blast
export function draught(volume,pan){
  if(!on||ctx.state!=='running'||!ready('luefter')||!blast&&!volume)return
  if(!blast){
    const p=ctx.createStereoPanner?.(),f=ctx.createBiquadFilter(),g=gain(0,effects);f.type='lowpass';f.Q.value=.6
    if(p){f.connect(p);p.connect(g)}else f.connect(g)
    loop('luefter',f);blast={p,f,g}
  }
  const t=ctx.currentTime
  aim(blast.g.gain,.66*volume*(.89+.11*Math.sin(t*2.3)),volume?.22:.06);aim(blast.f.frequency,970+4800*volume+130*Math.sin(t*.9)+70*Math.sin(t*3.7),.12)
  if(blast.p)aim(blast.p.pan,Math.max(-.7,Math.min(.7,pan||0)),.15)
}
let distant=0,last
export function creak(now){ // distant relays, motors and electronics. now: something failed out there
  if(ctx.currentTime<distant&&!now)return
  if(distant){
    const all=[1,2,3,4,5,6].map(i=>'fern'+i).filter(k=>k!==last&&ready(k))
    last=all[Math.floor(Math.random()*all.length)]
    if(last)sound(last,{volume:.5+Math.random()*.6,pan:Math.random()*1.6-.8,rate:.78+Math.random()*.4})
  }
  // Sometimes two follow each other, sometimes it is quiet for half a minute.
  distant=ctx.currentTime+(Math.random()<.25?2+Math.random()*3:9+Math.random()*24)
}
// ------------------------------------------------------------------ voice
export function hush(){
  due=null
  if(playing){
    const {source,g}=playing
    playing=null
    aim(room.gain,1,.5)
    aim(g.gain,0,.03)
    try{source.stop(ctx.currentTime+.2)}catch{}
  }
}
export const fetchVoice=(id,rank=4)=>{const k='vera/'+id,b=fetchSound(k,'stimme/'+id+'.mp3',rank);tidy(k);return b}
// Starts the recording from a given second. False: play on with subtitles only.
let due=null
// wait: a voice that is still on its way speaks as soon as it has arrived.
// until: a second of the recording, in a pause, where she stops.
export function speak(id,from=0,wait=false,until){
  hush()
  const b=ready('vera/'+id)
  if(!b&&wait&&on){due=id;Promise.resolve(fetchVoice(id,0)).then(()=>{if(due===id)speak(id,from,false,until)})}
  if(!b||!on||ctx.state!=='running'||from>b.duration)return false
  const source=ctx.createBufferSource(),g=gain(1,speech)
  source.buffer=b;source.connect(g);source.start(0,from)
  if(until<b.duration){
    const end=ctx.currentTime+until-from
    g.gain.setValueAtTime(1,end-.05);g.gain.linearRampToValueAtTime(0,end-.01);source.stop(end)
  }
  const mine=playing={source,g}
  if(!silent)aim(room.gain,id[0]==='s'?chapter.under??.15:state.startsWith('brief')?.62:.55,.07) // everything steps back while she speaks, a fanfare most of all, the quiet piece of the briefing least
  source.onended=()=>{if(playing===mine){playing=null;aim(room.gain,1,.6)}}
  return true
}
const bins=new Uint8Array(listen.frequencyBinCount)
export function voiceLevel(){
  if(!playing)return 0
  listen.getByteFrequencyData(bins)
  let s=0
  for(let i=1;i<26;i++)s+=bins[i]
  return Math.min(1,s/25/150)
}
