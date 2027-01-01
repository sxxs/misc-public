// The music that belongs to a mission: a few tracks that run in step and are blended by what happens in the game.
// Which state counts is decided in stimmung.js, the sounds themselves are rendered by werkzeug/kapitel.py and kapitel_alle.py.
//
// A state:
//   mix     {track:loudness}  the looped tracks that sound, all others fade away
//   slow    {track:seconds}   how slowly a track gets there (time constant)
//   fresh   true              these tracks begin at their beginning, everything before is silent exactly there: for a new key
//   over    seconds           what was there before fades across the change instead of being silent exactly there (time constant)
//   away    seconds           it fades from now on
//   from    {track:beats}     a fresh track begins there, a run-in before its loop
//   once    file, level       a piece without a loop, begins like `fresh`; `early`: its stroke comes that many seconds after its beginning
//   grid, least               the change comes on a multiple of `grid` beats of what is sounding, `least` beats from now at the earliest
//   leads   [[file,beats,loudness,fade in]]  what leads there: begun at once, somewhere inside, so that its last beat hits the change
//   join    true              takes over a change that is still on its way instead of announcing its own
//   under                     how far everything steps back while Vera speaks over it
export const BEAT=60/84,EDGE=.1 // every file has a tenth of a second more at both ends
const PRE=.08 // a piece begins a moment before its line, out of silence: cut in on the line it clicked
const pedal=(roll,k,a,soft)=>[[roll,4,k,roll==='kapitel/trommel'?.12:.05],['kapitel/bruecke',4,a,soft]] // the swell, and the note a, which leads from any chord to the new key
// Six pieces after one plan: an even loop; with the last core drums on the bar line and slowly the melody; four bars in D major
// shortly before the goal; an ending of their own, or the fanfare for the harder versions.
// loud: what stands low in the small loudspeakers of phones and tablets has to be louder on the way.
const chapter=(name,loud)=>{
  const f=k=>'kapitel/'+name+'-'+k,fan=(file,level)=>({once:file,level,early:.6,grid:1,least:1.3,leads:pedal('kapitel/becken',.45,.65,.6)})
  return {tracks:{weg:f('weg'),trieb:f('trieb'),alle:f('alle'),ziel:f('ziel')},plain:['trieb'],files:[f('schluss'),'kapitel/auftakt','kapitel/trommel','kapitel/becken','kapitel/bruecke'],states:{
    weg:{mix:{weg:.72*loud}},
    kerne:{mix:{weg:.6*loud,trieb:.8,alle:.74},slow:{weg:2.2,alle:2.2},grid:4,least:1.5,leads:[['kapitel/auftakt',6,.8,.05]]},
    ziel:{mix:{ziel:1.08},fresh:true,grid:2,least:1.8,leads:pedal('kapitel/trommel',.62,1.05,1.1)},
    schluss:{once:f('schluss'),level:1.2,grid:1,least:1,leads:pedal('kapitel/becken',.62,1.05,.6),under:.4},
    fanfare:fan('triumph2',.75),jubel:fan('triumph',.9)}}
}
export const pieces=Object.fromEntries(Object.entries({maschinenraum:1.9,glasfaser:1.55,zehen:1.45,gespraech:1.2,schieflage:1.2,klavier:1.2}).map(([k,loud])=>[k,chapter(k,loud)]))
// Missions 2 and 3 keep the music of the first flights. The way home is short there, so the last core does everything at once: within two seconds the
// theme of the title begins at its beginning (bar 9), now in horns and violins over low strings and drums (werkzeug/steigerung.py).
// Shortly before the goal the bright bars of the chapter that follows, and the fanfare as before.
// low: how far it steps back on the way.
const {ziel,jubel,fanfare}=pieces.maschinenraum.states,strong={voll:.44,schlag:.37,kraft:.48,alle:.54}
pieces.flug={low:.45,tracks:{weg:'grund',trieb:'schlag',voll:'grund',schlag:'schlag',kraft:'kapitel/flug-trieb',alle:'kapitel/flug-alle',ziel:'kapitel/maschinenraum-ziel'},plain:['trieb','schlag','kraft'],
  files:['kapitel/auftakt','kapitel/trommel','kapitel/becken','kapitel/bruecke'],states:{
  weg:{mix:{weg:.72,trieb:.62}},
  kerne:{mix:strong,fresh:true,over:.09,from:{voll:32,schlag:32,kraft:32,alle:32},slow:{alle:.5},grid:2,least:.75,leads:[['kapitel/auftakt',6,.8,.05]]},
  ziel,fanfare,jubel}}
// Missions 18 to 20 (werkzeug/spaet.py): each has a course of its own, and its own ending.
const m18={tracks:{m18:'m18',m18ruf:'m18ruf'},files:['m18licht'],states:{
  steckt:{mix:{m18:.72},over:.5},
  gezogen:{mix:{m18ruf:.65},fresh:true,from:{m18ruf:62.5},over:.5,grid:.5},
  licht:{once:'m18licht',level:.72,over:.7,grid:.5,under:.6}}}
const one={m19:.72,m19eins:.72,m19einshorn:.72}
const m19={tracks:{m19:'m19',m19eins:'m19eins',m19einshorn:'m19einshorn',m19zwei:'m19zwei',m19weit:'m19weit'},files:['m19auftakt'],states:{
  keiner:{mix:{m19:.72}},
  einer:{mix:one,slow:{m19eins:.9,m19einshorn:.9}},
  zwei:{mix:{...one,m19einshorn:.9,m19zwei:.72,m19weit:.72},slow:{m19weit:2.2,m19einshorn:1.5},grid:4,least:1.5,leads:[['m19auftakt',6,.72,.12]]},
  ende:{mix:{m19:.6,m19einshorn:.5,m19weit:.4},slow:{m19:1.2,m19eins:1.2,m19einshorn:1.5,m19zwei:.9,m19weit:1.5},under:.5}}}
const low={m20:.54,m20halb:.29,m20tief:.72}
const m20={tracks:Object.fromEntries(['m20','m20halb','m20tief','m20trommel','m20voll','m20tuer','m20solo'].map(k=>[k,k])),files:['m19auftakt','m20wirbel','m20pauke','m20sieg'],states:{
  weit:{mix:{m20:.54},slow:{m20halb:1,m20tief:1,m20trommel:1,m20voll:1}},
  halb:{mix:{m20:.54,m20halb:.29},slow:{m20halb:2.2,m20tief:1,m20trommel:1,m20voll:1}},
  unten:{mix:low,slow:{m20halb:1,m20tief:1.8,m20trommel:1,m20voll:1}},
  lockt:{mix:{...low,m20trommel:.55},slow:{m20tief:1.8,m20trommel:1.8,m20voll:1.8}},
  folgt:{mix:{...low,m20trommel:.72,m20voll:.72},slow:{m20voll:2.4},grid:4,least:1.5,leads:[['m19auftakt',6,.72,.12]]},
  niemand:{mix:{...low,m20trommel:.65},slow:{m20trommel:1.8,m20voll:1.8}},
  tuer:{mix:{m20solo:.61,m20tuer:.54},fresh:true,slow:{m20tuer:.7},away:1.2,grid:.5,least:3,leads:[['m20wirbel',4,.72,.12]]},
  sieg:{once:'m20sieg',level:1,over:.13,grid:2,least:1.5,join:true,leads:[['m20pauke',4,.72,.12]],under:.6}}}
Object.assign(pieces,{m18,m19,m20})
export const files=p=>[...new Set([...Object.values(p.tracks),...p.files||[]])]
const wave=Float32Array.from({length:33},(_,i)=>Math.cos(i/32*Math.PI/2)**1.5) // fades late, and is gone exactly at its end

// ctx, out: where it goes. even: the leveler of the game. get(file): the decoded sound or null.
export function player({ctx,out,even,get}){
  let run=null
  const now=()=>ctx.currentTime
  function voice(file,loop,plain,to){
    const s=ctx.createBufferSource(),g=ctx.createGain(),b=get(file)
    s.buffer=b;s.loop=loop;s.loopStart=EDGE;s.loopEnd=b.duration-EDGE
    g.gain.value=0;s.connect(g);g.connect(plain?to:even(to))
    const v={s,g,on:0,file,start(t,from){v.at=t;v.from=from;s.start(t,from)}};run.all.add(v);s.onended=()=>{run?.all.delete(v);g.disconnect()}
    return v
  }
  function group(p){const g=ctx.createGain();g.gain.value=0;g.connect(out);return {p,g,all:new Set(),tracks:{},state:null,at:0,t:0}}
  // All tracks of a state that belong together, in step with the bar lines of `t`
  function begin(state,t,tau=.25){
    const l=now()+.05,p=run.p
    run.t=t+Math.floor((l-t)/(4*BEAT))*4*BEAT;run.at=l;run.state=state
    run.full=false
    for(const [k,file] of Object.entries(p.tracks))if(get(file)&&!Object.values(p.states).some(s=>s.fresh&&k in s.mix)){
      const v=run.tracks[k]=voice(file,true,p.plain?.includes(k),run.g)
      v.start(l,EDGE+(l-run.t)%(v.s.buffer.duration-2*EDGE));v.g.gain.setTargetAtTime(p.states[state].mix?.[k]||0,l,tau)
    }
  }
  // What was not there when the piece began joins in step, as loud as the state wants it.
  function fill(){
    const p=run.p,l=Math.max(now()+.05,run.at)
    if(run.full||run.at>now())return
    run.full=true
    for(const [k,file] of Object.entries(p.tracks))if(!run.tracks[k]&&!Object.values(p.states).some(s=>s.fresh&&k in s.mix)){
      if(!get(file)){run.full=false;continue}
      const v=run.tracks[k]=voice(file,true,p.plain?.includes(k),run.g)
      v.start(l,EDGE+(l-run.t)%(v.s.buffer.duration-2*EDGE));v.g.gain.setTargetAtTime(p.states[run.state].mix?.[k]||0,l,.8)
    }
  }
  // Is everything there that this state needs, with what leads to it?
  const can=(p,state)=>{const s=p.states[state];return [...Object.keys(s.mix||{}).map(k=>p.tracks[k]),...s.once?[s.once]:[],...(s.leads||[]).map(l=>l[0])].every(get)}
  function clear(end,keep,{over,away}={}){ // taken over from a roll that is still running: what was fading goes on fading // what sounds is silent at `end`; what led to an earlier change goes at once
    const c=now()+.01
    for(const v of run.all){
      if(keep&&v.stroke===keep)continue
      const g=v.g.gain,x=v.on>c?0:g.value,slow=!v.stroke&&end>c+.1
      g.cancelScheduledValues(0);g.setValueAtTime(x,c)
      const tau=away||(v.leaves?.35:over),from=away||v.leaves?c+.005:Math.max(c+.005,end)
      if(tau&&!v.stroke){if(x){g.setTargetAtTime(0,from,tau)}try{v.s.stop(Math.max(from+tau*6,end))}catch{};v.leaves=true;continue}
      if(x)slow?g.setValueCurveAtTime(wave.map(y=>y*x),c+.005,end-c-.01):g.setTargetAtTime(0,c+.02,.06)
      try{v.s.stop(slow?end+.05:c+1)}catch{}
    }
    run.tracks={}
  }
  function lead([file,beats,level,soft],l){
    const c=now()+.02,from=beats*BEAT-(l-c),v=voice(file,false,true,run.g),t=c+Math.max(0,-from)
    v.stroke=l;v.g.gain.setValueAtTime(0,t);v.g.gain.linearRampToValueAtTime(level,t+soft);v.start(t,EDGE+Math.max(0,from))
  }
  function enter(v,l,level,slow,from=0){
    v.on=l;v.g.gain.setValueAtTime(0,l-PRE)
    if(slow)v.g.gain.setTargetAtTime(level,l,slow);else v.g.gain.linearRampToValueAtTime(level,l-.01)
    v.start(l-PRE,EDGE-PRE+from*BEAT)
  }
  function change(state){
    const p=run.p,s=p.states[state],c=now(),out=s.fresh||s.once
    if(!out&&(!run.tracks[Object.keys(s.mix)[0]])){ // back from another key: a new beginning, nothing leads there
      clear(0,null,s);begin(state,run.t,s.over);return
    }
    const joined=s.join&&run.at>c+.15,step=(s.grid||0)*BEAT
    const l=joined?run.at:step?run.t+Math.ceil((c+(s.least||0)*BEAT-run.t)/step)*step:c+.02
    if(out){
      const t=l-(s.early||0)
      clear(s.early?t+.35:l,joined&&l,s)
      if(s.fresh)for(const [k,x] of Object.entries(s.mix))enter(run.tracks[k]=voice(p.tracks[k],true,p.plain?.includes(k),run.g),l,x,s.slow?.[k],s.from?.[k])
      if(s.once)enter(voice(s.once,false,!!s.early,run.g),t,s.level)
      run.t=l
    }else{
      if(run.at>c)for(const v of run.all)if(v.stroke>c){v.g.gain.cancelScheduledValues(0);v.g.gain.setTargetAtTime(0,c,.06)} // a change on its way is called off
      for(const [k,v] of Object.entries(run.tracks)){
        const g=v.g.gain,x=g.value;g.cancelScheduledValues(0);g.setValueAtTime(x,c)
        g.setTargetAtTime(s.mix[k]||0,s.slow?.[k]?l:Math.max(c,l-.01),s.slow?.[k]||(step?.012:.6))
      }
    }
    if(!joined)for(const a of s.leads||[])lead(a,l)
    run.at=l;run.state=state
  }
  function stop(tau=.35){
    if(!run)return
    const {g,all}=run,c=now();run=null
    g.gain.cancelScheduledValues(c);g.gain.setTargetAtTime(0,c,tau)
    for(const v of all)try{v.s.stop(c+tau*7)}catch{}
    setTimeout(()=>g.disconnect(),tau*8000+500)
  }
  return {
    // p: the piece, state: its state, volume: of the whole, origin: a bar line of the other music, so that an alarm hits the beat
    play(p,state,volume,tau,origin){
      if(run&&run.p!==p)stop()
      if(!run){if(p.states[state].once)return;run=group(p);begin(state,origin)}
      else if(run.state!==state&&can(p,state))change(state) // still on its way: what sounds goes on
      else if(run.tracks&&!p.states[run.state].fresh&&!p.states[run.state].once)fill()
      if(run.volume!==volume){run.volume=volume;run.g.gain.setTargetAtTime(volume,now(),tau)}
    },
    stop,can,
    // What sounds now, for whoever wants to play on with it: `start` is the time at which the track stood at `offset`
    get list(){return run?[...run.all].filter(v=>v.at<=now()).map(v=>({buffer:v.s.buffer,start:v.at,offset:v.from,gain:v.g.gain.value*run.g.gain.value,from:EDGE,to:v.s.buffer.duration-EDGE})):[]},
    // Seconds since a piece without a loop really began, 0 as long as it has not
    heard(file){const v=run&&[...run.all].find(v=>v.file===file&&!v.s.loop);return v?Math.max(0,now()-v.at):0},
    get piece(){return run?.p},
    get under(){return run?.p.states[run.state].under},
    get status(){return run&&{state:run.state,at:run.at,t:run.t,voices:run.all.size,gains:Object.fromEntries([...run.all].map(v=>[v.file,+v.g.gain.value.toFixed(3)]))}}
  }
}
