// The keyboard. The picture is seen from a corner, so every way on the floor is a diagonal of the picture and no arrow key fits one.
// Everything here belongs to the hand: engine.js and the replays only see single steps. Pure logic, tested in tests/tasten.mjs.
//   1 bisher  as it was: one key, one diagonal, the newest key at once
//   2 weich   the same keys, but steps wait for their turn and a wall does not stop her while another key is held
//   3 bild    a key means what it shows. Every way has a half up/down and a half left/right, a key changes only its half,
//             two keys together say it exactly, and where only one way is open that is the one
//   4 ecken   four keys that lie like the four ways: Q W above, A S below. The arrows work as in 3
export const MODES=[['bisher','Bisher'],['weich','Weicher'],['bild','Bildrichtung'],['ecken','Vier Ecken']]
const SIDES=[['d','r'],['d','l'],['u','l'],['u','r']] // of the four directions of the grid
const old={arrowup:3,w:3,arrowdown:1,s:1,arrowleft:2,a:2,arrowright:0,d:0}
const half={arrowup:'u',w:'u',arrowdown:'d',s:'d',arrowleft:'l',a:'l',arrowright:'r',d:'r'}
const corner={q:2,w:3,a:1,s:0}
export const LATE=30,CHORD=4 // ticks: how long a step that is blocked waits for an opening, and a second key from rest
export const known=(mode,k)=>k in old||mode==='ecken'&&k in corner
const fixed=(mode,k)=>mode==='ecken'&&k in corner?corner[k]:mode==='bisher'||mode==='weich'?old[k]:-1
// Which way a set of keys means. facing: where she flew last, free: which of the four ways are open.
export function meant(mode,keys,facing,free){
  const k=keys.at(-1),d=fixed(mode,k)
  if(d>=0)return d
  const h=half[k],up=/[ud]/.test(h),other=keys.slice(0,-1).map(q=>half[q]).findLast(q=>q&&/[ud]/.test(q)!==up)
  const [v,w]=SIDES[facing],find=(a,b)=>SIDES.findIndex(s=>s[0]===a&&s[1]===b)
  if(other)return up?find(h,other):find(other,h)
  const first=up?find(h,w):find(v,h),second=up?find(h,w==='l'?'r':'l'):find(v==='u'?'d':'u',h)
  return !free[first]&&free[second]?second:first
}
// The keys that lead to each of the four ways, as they would work now. That is what is written on the floor.
export function labels(mode,facing,free,arrows){
  const names=mode==='ecken'&&!arrows?['q','w','a','s']:arrows?['arrowup','arrowleft','arrowright','arrowdown']:['w','a','d','s']
  return [0,1,2,3].map(d=>{
    if(!free[d])return null
    const one=names.find(k=>meant(mode,[k],facing,free)===d)
    return one?[one]:names.flatMap(a=>names.map(b=>[a,b])).find(p=>half[p[0]]&&/[ud]/.test(half[p[0]])&&/[lr]/.test(half[p[1]])&&meant(mode,p,facing,free)===d)||null
  })
}
export class Keys{
  held=[];queue=[];facing=3
  clear(){this.held=[];this.queue=[]}
  press(k,mode,tick,rest){
    this.held=[...this.held.filter(q=>q!==k),k]
    // Two keys pressed as one: the second completes the first.
    const last=this.queue.at(-1),pair=half[k]&&last&&fixed(mode,k)<0&&tick-last.at<=CHORD&&last.keys.length===1&&half[last.keys[0]]
    if(pair&&/[ud]/.test(half[last.keys[0]])!==/[ud]/.test(half[k])){last.keys=[last.keys[0],k];last.at=tick-CHORD;return}
    const step={keys:fixed(mode,k)>=0?[k]:[...this.held],at:tick,rest}
    if(this.queue.length>1)this.queue.pop() // two steps ahead are enough, the newest counts
    this.queue.push(step)
  }
  release(k){this.held=this.held.filter(q=>q!==k)}
  // The next step, or -1. moving: a step is under way and one more fits behind it. open(d): is that way free from where the step ends?
  next(mode,tick,moving,open){
    const free=[0,1,2,3].map(open)
    while(this.queue.length){
      const s=this.queue[0],d=meant(mode,s.keys,this.facing,free),d1=fixed(mode,s.keys.at(-1))
      if(!moving&&s.rest&&d1<0&&s.keys.length===1&&tick-s.at<CHORD&&free.filter((f,i)=>f&&SIDES[i].includes(half[s.keys[0]])).length>1)return -1
      if(free[d]){this.queue.shift();this.facing=d;return d}
      if(s.keys.some(k=>this.held.includes(k))||tick-s.at<LATE)break // it waits for the first opening
      this.queue.shift()
    }
    if(moving)return -1
    for(let n=this.held.length;n>0;n--){ // what is held flies on, the newest first, an older one along the wall
      const d=meant(mode,this.held.slice(0,n),this.facing,free)
      if(free[d]){this.facing=d;return d}
    }
    return -1
  }
}
