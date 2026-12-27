import {randomSource} from './materials.js'

// Static layers of the miniature stage. Only repainted after a resize.
export function paintSet(canvas,w,h,ratio){
  const ctx=canvas.getContext('2d')
  canvas.width=w*ratio
  canvas.height=h*ratio
  ctx.scale(ratio,ratio)
  const rnd=randomSource(916)
  const unit=Math.min(w,h)
  function gradient(y,end,colors){
    const g=ctx.createLinearGradient(0,y,0,end)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function dot(x,y,r,c){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function glow(x,y,r,c){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,c)
    g.addColorStop(1,c.slice(0,7)+'00')
    ctx.fillStyle=g
    ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  function polygon(ps,fill){
    ctx.beginPath()
    ps.forEach(([x,y])=>ctx.lineTo(x,y))
    ctx.closePath()
    ctx.fillStyle=fill
    ctx.fill()
  }
  function string(x,y){
    ctx.strokeStyle='#ffdb8599'
    ctx.lineWidth=.9
    ctx.beginPath()
    ctx.moveTo(x,0)
    ctx.lineTo(x,y)
    ctx.stroke()
  }
  function star(x,y,r,rotate,points=5){
    const pts=Array.from({length:points*2},(_,i)=>{
      const a=i/points*Math.PI+rotate
      const length=i%2?r*.42:r
      return [x+Math.sin(a)*length,y-Math.cos(a)*length]
    })
    glow(x,y,3*r,'#ffd77248')
    polygon(pts,'#ffec93')
    pts.forEach((p,i)=>{
      if(i%2===0)polygon([[x,y],p,pts[i+1]],'#e99838')
    })
  }
  ctx.fillStyle=gradient(0,h,['#110e2e','#172556','#285078','#b78381','#ffc47f'])
  ctx.fillRect(0,0,w,h)
  glow(w*.46,h*.79,unit*.68,'#ffbc8880')
  for(let i=0;i<230;i++){
    const x=rnd()*w,y=rnd()*h*.77
    if(i%24===0)star(x,y,2+rnd()*3,0,4)
    else dot(x,y,rnd()**3*1.35+.3,rnd()<.6?'#fff9c9ad':'#fffad963')
  }

  // Paper mountains, cut pines and a little lantern-lit village.
  const floor=h*.91
  for(let j=0;j<4;j++){
    const y=h*(.68+j*.069)
    const col=['#555182','#383a69','#20294d','#121834'][j]
    const ridge=[]
    for(let i=-1;i<=38;i++){
      const t=i/37
      const v=y+Math.sin(t*9+j*2)*unit*.052-Math.pow(Math.abs(t-.5)*2,2)*h*.105+rnd()*.047*unit
      ridge.push([w*t,v])
    }
    ctx.save()
    ctx.shadowColor='#080a2b9c'
    ctx.shadowBlur=9*ratio
    ctx.shadowOffsetY=-3
    polygon([...ridge,[w,h],[0,h]],col)
    ctx.restore()
    for(const [x,v] of ridge){
      if(j===0)continue
      const size=(.016+rnd()*.045)*unit*j
      if(j===2&&rnd()<.34){
        const s=unit*.025
        ctx.fillStyle='#192042'
        ctx.fillRect(x,v-s*1.4,s*1.4,s*4.4)
        polygon([[x-2,v-s*1.4],[x+s*.65,v-s*2.25],[x+s*1.4+2,v-s*1.4]],'#15213c')
        for(let k=0;k<2;k++){
          dot(x+s*(.4+k*.55),v-s*.94,s*.115,'#ffe294')
          glow(x+s*(.4+k*.55),v-s*.94,s*.6,'#ffc9466b')
        }
      }else{
        for(let k=0;k<4;k++){
          const base=v+8-size*k*.18, width=size*(.24-.035*k)
          polygon([[x-width,base],[x,base-size*.48],[x+width,base]],col)
        }
      }
    }
  }

  // Gilded moon suspended from a thread.
  const mx=w*.23,my=h*.24,mr=unit*.067
  string(mx-mr*.43,my)
  glow(mx,my,mr*2.7,'#ffc86b60')
  ctx.save()
  ctx.translate(mx,my)
  ctx.rotate(-.43)
  ctx.shadowBlur=7
  ctx.shadowColor='#081131'
  ctx.beginPath()
  ctx.arc(0,0,mr,Math.PI*.35,Math.PI*1.65)
  ctx.bezierCurveTo(-mr*.71,-mr*.63,-mr*.71,mr*.63,mr*Math.cos(.35*Math.PI),mr*Math.sin(.35*Math.PI))
  ctx.closePath()
  ctx.fillStyle=gradient(-mr,mr,['#fff3a2','#ffca4e','#db7324'])
  ctx.fill()
  ctx.restore()
  for(const [x,y,size] of [[.33,.16,.022],[.81,.22,.036],[.715,.32,.022],[.13,.37,.017],[.9,.39,.015]]){
    string(w*x,h*y)
    star(w*x,h*y,unit*size,.13)
  }

  // Floorboards recede towards the foot of the scenery.
  ctx.fillStyle=gradient(floor,h,['#34152a','#8e4040','#ed9151','#40102b'])
  ctx.fillRect(0,floor,w,h-floor)
  for(let i=-13;i<14;i++){
    polygon([[w*(.5+i*.043),floor],[w*(.5+i*.07),h],[w*(.5+i*.07)+2,h]],'#280f23ae')
  }
  for(let i=0;i<95;i++){
    ctx.fillStyle=rnd()>.5?'#ffc98525':'#160f2826'
    ctx.fillRect(rnd()*w,floor+rnd()*(h-floor),w*rnd()*.25,rnd()*1.7)
  }
  // Velvet swags, braid, and gathered side curtains.
  function velvet(x,width){
    const g=ctx.createLinearGradient(x,0,x+width,0)
    ;['#340820','#9f143a','#d73a46','#941131','#480725','#3a0921','#a11d3c','#570520','#270720']
      .forEach((c,i)=>g.addColorStop(i/8,c))
    return g
  }
  for(const side of [0,1]){
    ctx.save()
    if(side){ctx.translate(w,0);ctx.scale(-1,1)}
    const a=unit*.14
    ctx.shadowColor='#08071ad9'
    ctx.shadowBlur=12*ratio
    ctx.shadowOffsetX=4
    for(let i=3;i>=0;i--){
      const r=a*(.6+i*.24)
      ctx.beginPath()
      ctx.moveTo(-2,0)
      ctx.lineTo(r,0)
      ctx.bezierCurveTo(r,h*.18,r*.53,h*.42,r*.27,h*.58)
      ctx.quadraticCurveTo(r*.41,h*.83,r*.66,h*.95)
      ctx.lineTo(-2,h)
      ctx.closePath()
      ctx.fillStyle=velvet(0,r)
      ctx.fill()
      if(i===3){
        ctx.strokeStyle='#f8b451'
        ctx.lineWidth=2
        ctx.stroke()
      }
    }
    ctx.shadowBlur=2
    ctx.strokeStyle='#ffcf65'
    ctx.lineWidth=unit*.008
    ctx.beginPath()
    ctx.moveTo(0,h*.56)
    ctx.lineTo(a*.43,h*.58)
    ctx.lineTo(a*.55,h*.64)
    ctx.stroke()
    dot(a*.55,h*.64,a*.07,'#ffcb59')
    polygon([[a*.55,h*.64],[a*.49,h*.64+a*.29],[a*.69,h*.64+a*.26]],'#f7ad41')
    ctx.restore()
  }
  const scallop=h*.068
  for(let i=0;i<5;i++){
    const x=(i+.5)*w/5
    ctx.beginPath()
    ctx.moveTo(x-w*.127,-4)
    ctx.quadraticCurveTo(x,scallop*(i===2?1.32:1.9),x+w*.127,-4)
    ctx.fillStyle=gradient(0,scallop,['#500a2a','#bb1a3e','#530727'])
    ctx.fill()
    ctx.lineWidth=2
    ctx.strokeStyle='#f8bc56'
    ctx.stroke()
  }
  // The bulbs and their halos remain visible when the house goes dark.
  for(let i=0;i<15;i++){
    const x=w*(i+.5)/15
    glow(x,8,17,'#ffbe41c4')
    dot(x,8,2.4,'#fff6b8')
  }
}
