import {path,vertices,bounds,fit,colors,baseWidth} from './geometry.js'

const ink='#22201f'
export function drawPiece(ctx,p,scale=1,active=false){
  ctx.save()
  ctx.lineJoin='round'
  ctx.lineWidth=Math.min(5,Math.max(1.7,2.7/scale))
  path(ctx,p)
  ctx.fillStyle=colors[p.type]
  ctx.strokeStyle=ink
  if(active){
    ctx.shadowColor='#25203544'
    ctx.shadowOffsetY=6*devicePixelRatio
    ctx.shadowBlur=8*devicePixelRatio
  }
  ctx.fill()
  ctx.shadowColor='transparent'
  ctx.stroke()
  // Short, uneven pencil strokes along the lower edge of the cutout.
  ctx.save()
  ctx.clip()
  ctx.translate(p.x,p.y)
  ctx.rotate(p.angle*Math.PI/180)
  ctx.scale(p.size,p.size)
  ctx.lineWidth=1.6
  ctx.lineCap='round'
  ctx.strokeStyle='#39203438'
  ctx.beginPath()
  const edge=[30,48,48,32,40,42][p.type]
  for(let i=-16;i<17;i++){
    const x=i*5
    let y=edge
    if(p.type===2)y=Math.sqrt(Math.max(0,48**2-x**2))
    if(p.type===5)y*=1-Math.abs(x)/72
    ctx.moveTo(x-3,y+3)
    ctx.lineTo(x+4,y-6-Math.cos(i*25.8)*1.6)
  }
  ctx.stroke()
  ctx.restore()
  if(active){
    path(ctx,p)
    ctx.clip()
    ctx.lineWidth=7/scale
    ctx.strokeStyle='#ffffffb0'
    ctx.stroke()
    ctx.lineWidth=2.8/scale
    ctx.strokeStyle=ink
    ctx.setLineDash([6/scale,4/scale])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle='#fffc'
    for(let i=-1;i<=1;i++)for(let j=-.5;j<=.5;j++){
      ctx.beginPath()
      ctx.arc(p.x+i*6/scale,p.y+j*6/scale,1.8/scale,0,Math.PI*2)
      ctx.fill()
    }
  }
  ctx.restore()
}

export function preview(canvas,pieces,overlay=null,frame=null){
  const {width:w,height:h}=canvas
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,w,h)
  function paint(ps,color){
    // Identical framing keeps shifts and lost pieces visible after the test.
    let x,y,scale
    if(frame){
      const {top,left,right}=bounds(frame)
      const width=Math.max(right,baseWidth/2)-Math.min(left,-baseWidth/2)
      scale=Math.min(w*.90/width,h*.83/(32-top))
      x=(Math.min(left,-baseWidth/2)+Math.max(right,baseWidth/2))/2
      y=(top+32)/2
    }else ({x,y,scale}=fit(ps,w,h,Math.min(w,h)*.08))
    ctx.save()
    ctx.translate(w/2,h/2)
    ctx.scale(scale,scale)
    ctx.translate(-x,-y)
    if(frame){
      ctx.fillStyle=ink
      ctx.fillRect(-baseWidth/2,0,baseWidth,32)
    }
    for(const p of ps){
      if(!color)drawPiece(ctx,p,scale/2)
      else{path(ctx,p);ctx.fillStyle=color;ctx.fill()}
    }
    ctx.restore()
  }
  paint(pieces,overlay?'#579fff':null)
  if(overlay){
    ctx.globalCompositeOperation='multiply'
    paint(overlay,'#ffb642')
    ctx.globalCompositeOperation='source-over'
  }
}

export function shapeIcon(type){
  const v=vertices({type})
  return `<svg aria-hidden="true" viewBox="-80 -72 160 144" fill="${colors[type]}" stroke="${ink}" stroke-width="9" stroke-linejoin="round"><polygon points="${v.join(' ')}"/></svg>`
}
export function die(type){
  const dots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][type]
  return `<div class="die" aria-label="Wurf ${type+1}">${dots.map(d=>`<i style="grid-area:${1+Math.floor(d/3)}/${1+d%3}"></i>`).join('')}</div>`
}
export class Board{
  constructor(canvas,tower,onMove){
    this.canvas=canvas
    this.tower=tower
    this.ctx=canvas.getContext('2d')
    this.placed=[]
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(canvas)
    this.resize()
    canvas.onpointerdown=e=>{
      if(!this.active||this.drag||e.button!==0)return
      canvas.setPointerCapture(e.pointerId)
      const [x,y]=this.position(e)
      const dx=this.active.x-x,dy=this.active.y-y
      const hit=Math.hypot(dx,dy)<Math.max(24/this.scale,50*this.active.size)
      this.drag={id:e.pointerId,x:hit?dx:0,y:hit?dy:0}
      if(!hit)onMove([x,y])
    }
    canvas.onpointermove=e=>{
      if(this.drag?.id!==e.pointerId || !this.active)return
      const [x,y]=this.position(e)
      onMove([x+this.drag.x,y+this.drag.y])
    }
    canvas.onlostpointercapture=()=>{this.drag=null;this.reframe()}
  }
  position(e){
    const r=this.canvas.getBoundingClientRect()
    return [(e.clientX-r.left-this.w/2)/this.scale+this.x,(e.clientY-r.top-this.h/2)/this.scale+this.y]
  }
  resize(){
    const c=this.canvas
    this.w=c.clientWidth
    this.h=c.clientHeight
    this.ratio=Math.min(3,devicePixelRatio)
    c.width=this.w*this.ratio
    c.height=this.h*this.ratio
    this.reframe(true)
  }
  reframe(reset=false){
    if(!this.w||!this.h)return
    const ps=this.active?[...this.placed,this.active]:this.placed
    if(!ps.length)return
    const {left,right,top,bottom}=bounds(ps)
    const margin=this.active?82:36
    let l=Math.min(left-margin,-170),r=Math.max(right+margin,170)
    let t=Math.min(top-margin,-155),b=Math.max(bottom+margin,155)
    if(this.tower){
      l=Math.min(l,-210);r=Math.max(r,210)
      t=Math.min(top-margin,-285);b=70
    }
    // Keep the paper still between turns until the drawing nears an edge.
    if(reset || !this.scale || l<this.x-this.w/2/this.scale || r>this.x+this.w/2/this.scale ||
      t<this.y-this.h/2/this.scale || b>this.y+this.h/2/this.scale){
      this.scale=Math.min(this.w/(r-l),this.h/(b-t),1.45)
      this.x=(l+r)/2
      this.y=this.tower?b-this.h/2/this.scale:(t+b)/2
    }
    this.draw()
  }
  draw(){
    const {ctx,w,h,scale,ratio}=this
    if(!scale)return
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.translate(w/2-this.x*scale,h/2-this.y*scale)
    ctx.scale(scale,scale)
    if(this.tower){
      ctx.fillStyle=this.dark?'#ffc856':'#393331'
      ctx.strokeStyle=ink
      ctx.lineWidth=3/scale
      ctx.beginPath()
      ctx.roundRect(-baseWidth/2,0,baseWidth,32,5)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle=this.dark?ink:'#fffdf3'
      for(let x=-100;x<=100;x+=20){
        ctx.beginPath()
        ctx.arc(x,16,3,0,Math.PI*2)
        ctx.fill()
      }
    }
    for(const p of this.placed)drawPiece(ctx,p,scale)
    if(this.active)drawPiece(ctx,this.active,scale,true)
  }
  mark(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const {x,y}=this.active
    const px=this.w/2+(x-this.x)*this.scale,py=this.h/2+(y-this.y)*this.scale
    const ring=document.createElement('span')
    ring.className='stamp'
    ring.style.left=px+'px'
    ring.style.top=py+'px'
    ring.style.width=(105*this.scale*this.active.size)+'px'
    this.canvas.parentElement.append(ring)
    ring.onanimationend=()=>ring.remove()
  }
  destroy(){this.observer.disconnect()}
}
