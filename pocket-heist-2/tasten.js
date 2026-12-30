// The keyboard. Pure logic of the hand, tested in tests/tasten.mjs: engine.js and the replays only see single steps.
// A step waits until it is its turn, so three quick taps are three fields and nobody turns too early. A wall does not stop her while
// another key is held: she flies along it and turns at the first opening.
export const KEYS={arrowup:3,w:3,arrowdown:1,s:1,arrowleft:2,a:2,arrowright:0,d:0} // the four directions of the grid
export const LATE=30 // ticks a step that is blocked waits for an opening after a short tap
export class Keys{
  held=[];queue=[]
  clear(){this.held=[];this.queue=[]}
  get busy(){return this.held.length+this.queue.length>0}
  press(k,tick){
    this.held=[...this.held.filter(q=>q!==k),k]
    if(this.queue.length>1)this.queue.pop() // two steps ahead are enough, the newest counts
    this.queue.push({k,at:tick})
  }
  release(k){this.held=this.held.filter(q=>q!==k)}
  // The next direction, or -1. moving: a step is under way and one more fits behind it. open(d): is that way free from where the step ends?
  next(tick,moving,open){
    while(this.queue.length){
      const {k,at}=this.queue[0]
      if(open(KEYS[k])){this.queue.shift();return KEYS[k]}
      if(this.held.includes(k)||tick-at<LATE)break // it waits for the first opening
      this.queue.shift()
    }
    const k=moving?null:this.held.findLast(k=>open(KEYS[k])) // what is held flies on, the newest first, an older one along the wall
    return k?KEYS[k]:-1
  }
}
