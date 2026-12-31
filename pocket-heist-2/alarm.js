// The alarm made of the running music alone: pieces of it get stuck, drop an octave, run backwards, fail. Nothing is added.
// A guard sees the drone for two seconds at most, so every piece is computed only when it is nearly due, a few milliseconds each.
const UNIT=60/84/16,EDGE=.1 // a sixteenth of a beat
// [length of the piece, how often, speed (minus: backwards, 's': a tape that stops), samples held: the higher the rougher], [0,n]: a gap
const kinds={
  stockt:[[8,3,1,3],[4,4,1,5],[0,3],[2,7,1,8],[12,1,.5,4],[4,3,1,3],[0,2],[1,11,1,10],[8,2,.5,5],[14,1,1,3],[3,5,1,6],[0,4],[2,5,.5,8],[6,3,1,4],[1,8,1,12]],
  kippt:[[6,2,1,4],[22,1,'s',4],[0,5],[14,1,-1,3],[5,3,.5,6],[0,7],[2,6,.5,9],[18,1,-.5,4],[0,3],[10,2,1,3],[26,1,'s',5],[0,6],[3,4,.5,7]]}
// voices: what sounds at the moment, [{buffer, start (when its loop began), offset (seconds into the loop), gain, from, to (seconds, the loop)}]
export function glitch(ctx,to,kind='stockt'){
  const cut=ctx.createBiquadFilter(),out=ctx.createGain(),sr=ctx.sampleRate,unit=UNIT*sr
  cut.type='lowpass';cut.frequency.value=5200;out.gain.value=0;cut.connect(out);out.connect(to)
  let voices=[],due=0,k=0,sources=[]
  // Everything in samples of the context: the buffers were decoded for it
  const reader=at=>{
    const list=voices.filter(v=>v.buffer&&v.gain>.01).map(v=>{
      const a=Math.round((v.from??EDGE)*sr),e=Math.round((v.to??v.buffer.duration-EDGE)*sr)
      return {g:v.gain,a,n:e-a,o:(at-v.start+(v.offset||0))*sr,c:[v.buffer.getChannelData(0),v.buffer.getChannelData(v.buffer.numberOfChannels-1)]}
    })
    return (c,i)=>{let y=0;for(const q of list){let u=(q.o+i)%q.n;if(u<0)u+=q.n;y+=q.g*(q.c[c][q.a+(u|0)]||0)}return y}
  }
  function piece(at){
    const [len,times,speed,hold]=kinds[kind][k++%kinds[kind].length]
    if(!len)return times*UNIT
    const n=Math.round(len*unit),v=speed==='s'?1:Math.abs(speed),read=reader(at)
    const loud=(i,m)=>{let e=0,j=0;for(let t=0;t<m;t+=48,j++)e+=read(0,i+t)**2;return Math.sqrt(e/j)}
    // The loudest moment of the last two beats, so that there is always something to break, in a pause too.
    let src=0,best=-1
    for(let j=1;j<=16;j++){const i=-j*2*unit,l=loud(i,Math.min(n,4*unit))*(k>1?1-j*.02:1);if(l>best){best=l;src=i}}
    const g=Math.min(14,.2/Math.max(.012,loud(src,n*v))),b=ctx.createBuffer(2,n,sr)
    for(let c=0;c<2;c++){
      const Y=b.getChannelData(c);let y=0
      for(let i=0;i<n;i++){
        if(i%hold===0){const u=i/n,q=speed==='s'?n*(u-u*u/2):speed<0?(n-i)*v:i*v;y=Math.round(Math.tanh(read(c,src+q)*g*1.5)*20)/20}
        Y[i]=y*Math.min(1,i/60,(n-i)/60)
      }
    }
    const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(cut);s.start(at);s.stop(at+times*n/sr);sources.push(s)
    return times*n/sr
  }
  const aim=(v,t)=>{out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(v,t,.006)}
  return {
    get on(){return !!due},
    start(list,at,volume=1){this.stop(at);voices=list;k=0;due=at;aim(volume,at);this.more()},
    // Every frame while it lasts: always a quarter of a second ahead
    more(){let n=0;if(due)due=Math.max(due,ctx.currentTime+.005);while(due&&due<ctx.currentTime+.25&&n++<3)due+=piece(due)},
    stop(at=ctx.currentTime){
      if(!due&&!sources.length)return
      due=0;aim(0,at);for(const s of sources)try{s.stop(at+.05)}catch{};sources=[]
    }
  }
}
export const known=Object.keys(kinds)
