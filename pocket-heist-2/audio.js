import {ZZFX} from './lib/ZzFX.js'

// A small ZzFX instrument bank. Effects, percussion and score share the same
// clock so even fast replays can schedule several sounds in a single frame.
const ctx=ZZFX.audioContext
const bus=ctx.createGain(),limiter=ctx.createDynamicsCompressor()
bus.connect(limiter).connect(ctx.destination)
const delay=ctx.createDelay(),echo=ctx.createGain(),low=ctx.createBiquadFilter()
low.frequency.value=1700
delay.delayTime.value=.346
echo.gain.value=.32
delay.connect(low).connect(echo)
echo.connect(delay);echo.connect(bus)
const fx={
  click:[.23,0,890,.001,0,.065,0,1.5,-4],
  step:[.2,.09,92,.002,.006,.104,0,1,-1,0,0,0,0,.54],
  start:[.6,0,114,.02,.08,.54,0,1,1.1,0,200,.12,0,0,3],
  collect:[.5,0,740,.006,.08,.65,0,1,0,0,370,.083,0,0,1],
  cloak:[.35,0,470,.13,.06,.57,0,1,-.83,0,0,0,0,.18,4],
  switch:[.45,0,239,.01,.095,.35,1,1,0,0,120,.05],
  open:[.43,0,147,.09,.19,.64,1,1,.6,0,73,.18,0,.03,1],
  note:[.5,0,440,.006,.07,.29,0,1,0,0,220,.06],
  lure:[.32,0,510,.03,.35,.55,0,1,-.28,0,144,.1,.18,0,2],
  alert:[.36,0,418,.01,.06,.28,1,1,-.12,0,35,.07,.15],
  trap:[.68,.04,175,.008,.18,.67,3,1,-.84,0,0,0,0,.45],
  caught:[.65,0,124,.032,.24,1.2,2,1.6,-.18,0,0,0,0,.03,2],
  win:[.6,0,294,.061,.14,1.45,0,1,0,0,146,.22,0,0,.6],
  bass:[.29,0,55,.018,.12,.43,0,1.9],
  kick:[.36,0,102,.003,.008,.31,0,1,-.67],
  hat:[.049,.4,3550,.002,0,.065,0,1,0,0,0,0,0,1],
  bell:[.066,0,440,.012,.02,1.8,0,1.2,0,0,0,0,0,0,.54],
  pad:[.073,0,110,1.5,.9,2.1,0,1.2,0,0,0,0,0,0,.24]
}
const bank={}
let on=true,next=0,i=0
export function unlock(){if(on&&ctx.state!=='running')ctx.resume()}
export function sound(k,at=ctx.currentTime,rate=1,pan=0){
  if(!on||!fx[k])return
  if(!bank[k]){
    const arr=ZZFX.buildSamples(...fx[k])
    const buffer=bank[k]=ctx.createBuffer(1,arr.length,ZZFX.sampleRate)
    buffer.copyToChannel(Float32Array.from(arr),0)
  }
  const src=ctx.createBufferSource(),stereo=ctx.createStereoPanner()
  src.buffer=bank[k];src.playbackRate.value=rate
  stereo.pan.value=pan
  src.connect(stereo).connect(bus)
  if(!['step','hat','bass','kick'].includes(k))stereo.connect(delay)
  src.start(at)
}
export function audioEnabled(){return on}
export function enable(v){
  on=v
  bus.gain.setTargetAtTime(v?1:0,ctx.currentTime,.025)
  unlock()
}
const pitch=n=>2**(n/12)
export function music(live,alert){
  if(!on||ctx.state!=='running')return
  if(next<ctx.currentTime)next=ctx.currentTime+.04
  while(next<ctx.currentTime+.15){
    const j=i%16,root=[0,-2,-5,-7][Math.floor(i/16)%4]
    if(j===0){
      sound('pad',next,pitch(root),-.37)
      sound('pad',next+.1,pitch(root+7.08),.37)
    }
    if(live){
      if([0,3,6,10,12].includes(j))sound('bass',next,pitch(root+(j===10?12:0)))
      if(j%8===0||alert&&j%4===0)sound('kick',next)
      if(j%4===2||alert&&j%2)sound('hat',next,1+(i%3)*.1,sinPan(i))
      if([2,7,9,14].includes(j))sound('bell',next,pitch(root+({2:3,7:10,9:7,14:14})[j]),sinPan(i))
    }
    i++;next+=.173
  }
}
function sinPan(i){return Math.sin(i*2.7)*.6}
