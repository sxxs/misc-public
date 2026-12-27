export const names = ['Rechteck','Quadrat','Kreis','Dreieck','Trapez','Raute']
export const colors = ['#ffcc39','#ff715a','#6faaff','#76d6a5','#b69afa','#ff99b8']
const shapes = [
  [[-70,-30],[70,-30],[70,30],[-70,30]],
  [[-48,-48],[48,-48],[48,48],[-48,48]],
  Array.from({length:48},(_,i)=>[48*Math.cos(i*Math.PI/24),48*Math.sin(i*Math.PI/24)]),
  [[0,-64],[55.426,32],[-55.426,32]],
  [[-36,-40],[36,-40],[66,40],[-66,40]],
  [[0,-42],[72,0],[0,42],[-72,0]]
]

export function vertices({type,angle=0,size=1,x=0,y=0}){
  const rad=angle*Math.PI/180, c=size*Math.cos(rad), s=size*Math.sin(rad)
  return shapes[type].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c])
}
export function bounds(pieces){
  const all=pieces.flatMap(vertices)
  const xs=all.map(p=>p[0]), ys=all.map(p=>p[1])
  return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)}
}
const cross=([x,y],[u,v])=>x*v-y*u
const sub=([x,y],[u,v])=>[x-u,y-v]
const along=([x,y],[dx,dy],t)=>[x+t*dx,y+t*dy]
const EPS=1e-6

function hull(points){
  points=points.map(p=>p.map(x=>Math.round(x*1e8)/1e8))
  points.sort(([x,y],[u,v])=>x-u||y-v)
  const half = ps=>{
    const line=[]
    for(const p of ps){
      while(line.length>1 && cross(sub(line.at(-1),line.at(-2)),sub(p,line.at(-1)))<=EPS)line.pop()
      line.push(p)
    }
    line.pop()
    return line
  }
  return half(points).concat(half(points.reverse()))
}
function edges(ps){
  return ps.map((p,i)=>[p,sub(ps[(i+1)%ps.length],p)])
}
// Clip a line to the interior of a convex polygon. Shared boundaries remain playable.
function inside(a,d,polygon){
  let lo=-Infinity, hi=Infinity
  for(const [p,v] of polygon){
    const dist=cross(v,sub(a,p)), slope=cross(v,d)
    if(Math.abs(slope)<EPS){
      if(dist<=EPS)return null
    }else if(slope>0)lo=Math.max(lo,-dist/slope)
    else hi=Math.min(hi,-dist/slope)
    if(hi<=lo)return null
  }
  return [lo,hi]
}
export const baseWidth=240
// A moving center collides inside each Minkowski difference. Its playable
// positions are the exposed edges of their union, including tight corners.
export function magnet(placed,active,tower=false){
  const offsets=vertices({type:active.type,size:active.size,angle:active.angle})
  const floor=-Math.max(...offsets.map(p=>p[1]))
  if(!placed.length){
    return ([x,y])=>tower ? [Math.abs(x)<8?0:Math.max(-110,Math.min(110,x)),floor] : [x,y]
  }
  const polygons=placed.map(piece=>edges(hull(vertices(piece).flatMap(p=>offsets.map(q=>sub(p,q))))))
  const segments=[]
  for(const poly of polygons){
    for(const [a,d] of poly){
      let lo=0,hi=1
      if(tower){
        if(d[1]>EPS)hi=Math.min(hi,(floor-a[1])/d[1])
        else if(d[1]<-EPS)lo=Math.max(lo,(floor-a[1])/d[1])
        else if(a[1]>floor+EPS)continue
      }
      if(hi<lo)continue
      let spans=[[lo,hi]]
      for(const other of polygons){
        if(other===poly)continue
        const range=inside(a,d,other)
        if(!range)continue
        const [start,end]=range
        spans=spans.flatMap(([l,h])=>{
          if(end<=l || start>=h)return [[l,h]]
          const left=l<=start
          const right=h>=end
          return [...(left?[[l,start]]:[]),...(right?[[end,h]]:[])]
        })
        if(!spans.length)break
      }
      for(const [l,h] of spans)segments.push({a,d,l,h})
    }
  }
  const axes=[...placed.map(p=>[p.x,p.y]),...(tower?[[0,0]]:[])]
  return target=>{
    let best,score=Infinity
    for(const {a,d,l,h} of segments){
      const [x,y]=sub(target,a),[u,v]=d
      const t=Math.max(l,Math.min(h,(x*u+y*v)/(u*u+v*v)))
      const consider=(s,bonus)=>{
        const p=along(a,d,s)
        const distance=Math.hypot(...sub(target,p))-bonus
        if(distance<score){score=distance;best=p}
      }
      consider(t,0)
      for(const [cx,cy] of axes){
        const s=Math.abs(u)>Math.abs(v)?(cx-a[0])/u:(cy-a[1])/v
        if(s>=l&&s<=h&&Math.abs(t-s)*Math.hypot(u,v)<6)consider(s,2)
      }
    }
    return best
  }
}
export function path(ctx,p){
  ctx.beginPath()
  if(p.type===2)ctx.arc(p.x,p.y,48*p.size,0,Math.PI*2)
  else vertices(p).forEach(([x,y])=>ctx.lineTo(x,y))
  ctx.closePath()
}
export function fit(pieces,w,h,margin=15){
  const {left,right,top,bottom}=bounds(pieces)
  return {x:(left+right)/2,y:(top+bottom)/2,scale:Math.min((w-2*margin)/(right-left),(h-2*margin)/(bottom-top))}
}
// Dice coefficient of two centered, uniformly scaled masks.
export function compare(first,second){
  const masks=[first,second].map(ps=>{
    const c=document.createElement('canvas')
    c.width=c.height=320
    const ctx=c.getContext('2d',{willReadFrequently:true})
    const {x,y,scale}=fit(ps,320,320)
    ctx.translate(160,160)
    ctx.scale(scale,scale)
    ctx.translate(-x,-y)
    for(const p of ps){path(ctx,p);ctx.fill()}
    return ctx.getImageData(0,0,320,320).data
  })
  let sum=0,both=0
  for(let i=3;i<masks[0].length;i+=4){
    const a=Number(masks[0][i]>127),b=Number(masks[1][i]>127)
    sum+=a+b
    both+=a*b
  }
  return Math.round(200*both/sum)
}
