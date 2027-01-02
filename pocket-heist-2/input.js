// One hand plays, two hands move the camera: tells taps, drags, pans and pinches
// apart. A second finger always wins and takes back what the first one began.
export function gestures(el,on){
  const down=new Map()
  let single=null,two=null,pen=false
  const middle=()=>{
    const [a,b]=[...down.values()]
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1}
  }
  const reset=()=>{
    if(single?.stage==='drag')on.cancel()
    single=null
  }
  el.addEventListener('pointerdown',e=>{
    if(on.locked())return
    e.preventDefault()
    try{el.setPointerCapture(e.pointerId)}catch{}
    on.first()
    if(e.pointerType==='pen')pen=true
    down.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(down.size>=2){
      reset();on.gesture?.()
      if(down.size===2)two=middle()
      return
    }
    const mouse=e.pointerType==='mouse'
    single={id:e.pointerId,x:e.clientX,y:e.clientY,button:e.button,ctrl:e.ctrlKey,touch:!mouse,stage:'wait',
      // Fingers move the picture as soon as somebody draws with a pencil.
      pan:mouse?e.button===1||e.shiftKey:pen&&e.pointerType==='touch'}
  })
  el.addEventListener('pointermove',e=>{
    const p=down.get(e.pointerId),x=e.clientX,y=e.clientY
    if(!p){if(e.pointerType!=='touch')on.hover(x,y);return}
    const dx=x-p.x,dy=y-p.y
    if(two){
      p.x=x;p.y=y
      if(down.size<2)return
      const m=middle()
      on.pan(m.x-two.x,m.y-two.y);on.pinch(m.d/two.d,m.x,m.y)
      two=m
      return
    }
    if(!single||single.id!==e.pointerId)return
    if(single.stage==='wait'){
      if(Math.hypot(x-single.x,y-single.y)<(single.touch?9:4))return
      single.stage=single.pan||!on.drag(single.x,single.y,single)?'pan':'drag'
    }
    p.x=x;p.y=y
    if(single.stage==='pan')on.pan(dx,dy)
    else on.move(x,y,e.timeStamp)
  })
  const up=e=>{
    if(!down.delete(e.pointerId))return
    if(two){
      if(down.size===0)two=null
      else if(down.size>=2)two=middle()
      return
    }
    if(!single||single.id!==e.pointerId)return
    const s=single
    single=null
    if(e.type==='pointercancel'){if(s.stage==='drag')on.cancel()}
    else if(s.stage==='drag')on.end()
    else if(s.stage==='wait'&&s.button!==1)on.tap(e.clientX,e.clientY,s)
    if(s.touch)on.hover(null)
  }
  el.addEventListener('pointerup',up)
  el.addEventListener('pointercancel',up)
  el.addEventListener('pointerleave',e=>{if(!down.size)on.hover(null)})
  el.addEventListener('contextmenu',e=>e.preventDefault())
  // A wheel zooms, two fingers on a trackpad push the picture, pinching zooms.
  el.addEventListener('wheel',e=>{
    e.preventDefault()
    if(on.locked())return
    const notch=e.deltaMode||!e.deltaX&&Math.abs(e.deltaY)>=60&&Number.isInteger(e.deltaY)
    if(e.ctrlKey)on.pinch(Math.exp(-e.deltaY*.011),e.clientX,e.clientY,true)
    else if(notch)on.pinch(e.deltaY<0?1.14:1/1.14,e.clientX,e.clientY,true)
    else on.pan(-e.deltaX,-e.deltaY)
  },{passive:false})
  // Safari would zoom the whole page otherwise.
  for(const k of ['gesturestart','gesturechange','gestureend'])document.addEventListener(k,e=>e.preventDefault(),{passive:false})
  return {stop(){reset();down.clear();two=null}}
}
// The direction of the grid that comes closest to a movement of the thumb, best first.
export function headings(dx,dy){
  const l=Math.hypot(dx,dy)||1
  return [[60,30],[-60,30],[-60,-30],[60,-30]].map(([a,b],i)=>[(a*dx+b*dy)/l/67.1,i]).sort((a,b)=>b[0]-a[0]).filter(a=>a[0]>.2).map(a=>a[1])
}
