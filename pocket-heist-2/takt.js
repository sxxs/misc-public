// Keeps the picture fluid: watches how long each picture takes, and where a device cannot follow it goes without effects, one step
// after the other. It never looks at the kind of device, only at what it manages.
// - Where nothing is drawn (any dialog) the clock of the device itself is measured: in its power saving mode an iPhone shows 30 pictures
//   a second whatever is drawn. That is no stutter, and nothing would be gained by taking effects away.
// - It decides fastest while Vera talks at the beginning. The flight goes on being watched: a device gets slower when it gets warm.
// - It only ever goes down, never to and fro. What was found out is kept; after two weeks one step more is tried again at the start.
export const STEPS=[ // shadows: the light of the drones (licht.js). fog: resolution of the haze, 0 none. wind: it runs with the fans. sharp: pixels per point. dust: in the light of the guards
  {shadows:true, fog:.7, wind:true, sharp:2,dust:true},
  {shadows:false,fog:.7, wind:true, sharp:2,dust:true},
  {shadows:false,fog:.5, wind:true, sharp:2,dust:false},
  {shadows:false,fog:.36,wind:false,sharp:2,dust:false},
  {shadows:false,fog:.3, wind:false,sharp:1.5,dust:false},
  {shadows:false,fog:0,  wind:false,sharp:1.5,dust:false}
]
const LAST=STEPS.length-1,WINDOW=1500,LEAST=12,REST=700,FEW=4
const part=(list,k)=>list.slice().sort((a,b)=>a-b)[Math.floor(list.length*k)]
export class Takt{
  rhythm=1000/60 // the clock of the device in milliseconds
  idle=[];seen=[];sum=0;rest=REST;late=0;before=0;done=false
  constructor(choice='auto',kept=null,today=0){
    this.choice=choice;this.auto=kept?.step||0;this.day=kept?.day??today
    if(this.auto&&today-this.day>=14){this.auto--;this.day=today}
  }
  get step(){return this.choice==='alle'?0:this.choice==='wenige'?FEW:Math.min(LAST,this.auto)}
  get limit(){return Math.max(24,this.rhythm*1.45)} // slower than this is seen
  pause(){this.rest=REST;this.seen=[];this.sum=0;this.late=0} // after loading a level the first pictures say nothing
  // ms: since the picture before. what: 'idle' nothing was drawn, 'brief' Vera talks or the level is only shown, 'play'. True: another step
  tick(ms,what,today=0){
    if(ms>400||ms<=0){this.pause();return false} // the page was away
    if(what==='idle'){
      this.pause()
      if(this.idle.push(ms)>60)this.idle.shift()
      if(this.idle.length>=30)this.rhythm=Math.max(4,Math.min(34,part(this.idle,.35)))
      return false
    }
    if(this.rest>0){this.rest-=ms;return false}
    this.sum+=ms;if(this.seen.push(ms)<LEAST||this.sum<WINDOW)return false
    const now=this.median=part(this.seen,.5),slow=this.seen.filter(v=>v>this.limit).length/this.seen.length;this.seen=[];this.sum=0
    if(this.choice!=='auto'||this.done)return false
    if(this.auto===LAST&&this.before){ // the haze went last: if that did not help either it comes back, and so does everything if nothing helped: something else is slow
      const vain=now>.9*this.before;this.before=0
      if(now>.9*this.first){this.auto=this.from;this.done=true;this.rest=REST;return true} // all of it was in vain
      if(vain){this.auto=LAST-1;this.done=true;this.rest=REST;return true}
    }
    this.late=slow>.45?this.late+1:0
    if(this.late<(what==='brief'?1:2)||this.auto===LAST)return false
    this.late=0;this.rest=REST;this.before=now;if(!this.first){this.first=now;this.from=this.auto}
    this.auto=Math.min(LAST-(this.auto<LAST-1),this.auto+(now>2.2*this.limit?2:1));this.day=today // far too slow: two at once
    return true
  }
  get kept(){return {step:this.auto,day:this.day}}
}
