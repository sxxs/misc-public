// The music that belongs to a mission: a few tracks that run in step and are blended by what happens in the game.
// Which state counts is decided in stimmung.js, the sounds themselves are rendered by werkzeug/kapitel.py and kapitel_alle.py.
//
// A state:
//   mix     {track:loudness}  the looped tracks that sound, all others fade away
//   slow    {track:seconds}   how slowly a track gets there (time constant)
//   fresh   true              these tracks begin at their beginning, everything before is silent exactly there: for a new key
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
const chapter=name=>{
  const f=k=>'kapitel/'+name+'-'+k,fan=(file,level)=>({once:file,level,early:.6,grid:1,least:1.3,leads:pedal('kapitel/becken',.45,.65,.6)})
  return {tracks:{weg:f('weg'),trieb:f('trieb'),alle:f('alle'),ziel:f('ziel')},plain:['trieb'],files:[f('schluss'),'kapitel/auftakt','kapitel/trommel','kapitel/becken','kapitel/bruecke'],states:{
    weg:{mix:{weg:.72}},
    kerne:{mix:{weg:.6,trieb:.8,alle:.74},slow:{weg:2.2,alle:2.2},grid:4,least:1.5,leads:[['kapitel/auftakt',6,.8,.05]]},
    ziel:{mix:{ziel:1.08},fresh:true,grid:2,least:1.8,leads:pedal('kapitel/trommel',.62,1.05,1.1)},
    schluss:{once:f('schluss'),level:1.2,grid:1,least:1,leads:pedal('kapitel/becken',.62,1.05,.6),under:.4},
    fanfare:fan('triumph2',.75),jubel:fan('triumph',.9)}}
}
export const pieces=Object.fromEntries(['maschinenraum','glasfaser','zehen','gespraech','schieflage','klavier'].map(k=>[k,chapter(k)]))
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
  function begin(state,t){
    const l=now()+.05,p=run.p
    run.t=t+Math.floor((l-t)/(4*BEAT))*4*BEAT;run.at=l;run.state=state
    for(const [k,file] of Object.entries(p.tracks))if(!Object.values(p.states).some(s=>s.fresh&&k in s.mix)){
      const v=run.tracks[k]=voice(file,true,p.plain?.includes(k),run.g)
      v.start(l,EDGE+(l-run.t)%(v.s.buffer.duration-2*EDGE));v.g.gain.setTargetAtTime(p.states[state].mix?.[k]||0,l,.25)
    }
  }
  function clear(end,keep){ // what sounds is silent at `end`; what led to an earlier change goes at once
    const c=now()+.01
    for(const v of run.all){
      if(keep&&v.stroke===keep)continue
      const g=v.g.gain,x=v.on>c?0:g.value,slow=!v.stroke&&end>c+.1
      g.cancelScheduledValues(0);g.setValueAtTime(x,c)
      if(x)slow?g.setValueCurveAtTime(wave.map(y=>y*x),c+.005,end-c-.01):g.setTargetAtTime(0,c+.02,.06)
      try{v.s.stop(slow?end+.05:c+1)}catch{}
    }
    run.tracks={}
  }
  function lead([file,beats,level,soft],l){
    const c=now()+.02,from=beats*BEAT-(l-c),v=voice(file,false,true,run.g),t=c+Math.max(0,-from)
    v.stroke=l;v.g.gain.setValueAtTime(0,t);v.g.gain.linearRampToValueAtTime(level,t+soft);v.start(t,EDGE+Math.max(0,from))
  }
  function enter(v,l,level){v.on=l;v.g.gain.setValueAtTime(0,l-PRE);v.g.gain.linearRampToValueAtTime(level,l-.01);v.start(l-PRE,EDGE-PRE)}
  function change(state){
    const p=run.p,s=p.states[state],c=now(),out=s.fresh||s.once
    if(!out&&(!run.tracks[Object.keys(s.mix)[0]])){ // back from another key: a new beginning, nothing leads there
      clear(0);begin(state,run.t);return
    }
    const joined=s.join&&run.at>c+.15,step=(s.grid||0)*BEAT
    const l=joined?run.at:step?run.t+Math.ceil((c+(s.least||0)*BEAT-run.t)/step)*step:c+.02
    if(out){
      const t=l-(s.early||0)
      clear(s.early?t+.35:l,joined&&l)
      if(s.fresh)for(const [k,x] of Object.entries(s.mix))enter(run.tracks[k]=voice(p.tracks[k],true,p.plain?.includes(k),run.g),l,x)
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
      else if(run.state!==state)change(state)
      if(run.volume!==volume){run.volume=volume;run.g.gain.setTargetAtTime(volume,now(),tau)}
    },
    stop,
    // What sounds now, for whoever wants to play on with it: `start` is the time at which the track stood at `offset`
    get list(){return run?[...run.all].filter(v=>v.at<=now()).map(v=>({buffer:v.s.buffer,start:v.at,offset:v.from,gain:v.g.gain.value*run.g.gain.value,from:EDGE,to:v.s.buffer.duration-EDGE})):[]},
    // Seconds since a piece without a loop really began, 0 as long as it has not
    heard(file){const v=run&&[...run.all].find(v=>v.file===file&&!v.s.loop);return v?Math.max(0,now()-v.at):0},
    get piece(){return run?.p},
    get under(){return run?.p.states[run.state].under},
    get status(){return run&&{state:run.state,at:run.at,t:run.t,voices:run.all.size,gains:Object.fromEntries([...run.all].map(v=>[v.file,+v.g.gain.value.toFixed(3)]))}}
  }
}
