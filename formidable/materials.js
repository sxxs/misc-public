import {vertices, path, baseWidth} from './geometry.js'

// Reuse the same grain while a piece is dragged, rotated or falling.
export function randomSource(seed){
  return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
}
const textures=new Map()
const pigments=['#ffae00','#f73c27','#277add','#20ad6c','#8950cf','#e84484']
const enamel=['#ffaa24','#e64033','#2382d1','#19af8c','#9550cb','#f65792']
const shadows=['#a34a08','#81181c','#123d89','#075555','#3d1c71','#95274a']

function texture(type,wood){
  const key=type+(wood?6:0)
  if(textures.has(key))return textures.get(key)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=480
  const ctx=canvas.getContext('2d')
  const rnd=randomSource(1893+type*947)
  ctx.scale(3,3)
  ctx.fillStyle=wood?enamel[type]:'#fff9e6'
  ctx.fillRect(0,0,160,160)
  if(wood){
    // Grain sweeps around the eye of a knot in the stained wood.
    const u=49+rnd()*63,v=61+rnd()*35
    for(let i=0;i<420;i++){
      const y=rnd()*180-10, phase=rnd()*5
      ctx.strokeStyle=rnd()>.55?'#451509':'#fff0bb'
      ctx.globalAlpha=.04+rnd()*.15
      ctx.lineWidth=.14+rnd()**4*1.1
      ctx.beginPath()
      for(let x=0;x<=160;x+=2){
        const dist=Math.hypot((x-u)*.3,y-v)
        const warp=8*Math.sign(y-v)*Math.exp(-dist*dist/120)
        ctx.lineTo(x,y+warp+3*Math.sin(x*.04+y*.025)+.45*Math.sin(x*.14+phase))
      }
      ctx.stroke()
    }
    for(let i=1;i<=5;i++){
      ctx.beginPath()
      ctx.ellipse(u,v+3*Math.sin(u*.04+v*.025),i*2.35,i*.83,.06,0,Math.PI*2)
      ctx.strokeStyle='#5e230d'
      ctx.globalAlpha=.23
      ctx.stroke()
    }
  }else{
    ctx.translate(80,80)
    ctx.fillStyle=pigments[type]
    ctx.globalAlpha=.44
    ctx.fillRect(-80,-80,160,160)
    for(const angle of [-.78+type*.052,-1.03,.82]){
      ctx.save()
      ctx.rotate(angle)
      for(let i=0;i<530;i++){
        const x=-166+rnd()*252,y=rnd()*208-104
        const length=40+rnd()*85
        ctx.strokeStyle=rnd()<.1?'#fff9e3':pigments[type]
        ctx.globalAlpha=(angle>0 ? .19 : .52)*(.3+rnd()*.7)
        ctx.lineWidth=.55+rnd()*2.2
        ctx.lineCap='round'
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.quadraticCurveTo(x+length*.4,y+rnd()*5-2,x+length,y+rnd()*5-2)
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  // The paper tooth catches pigment unevenly, leaving white flecks.
  const pixels=ctx.getImageData(0,0,480,480), data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const white=wood?0:rnd()**8*.83
    const noise=(rnd()+rnd()-1)*(wood?26:49)
    for(let j=0;j<3;j++)data[i+j]=data[i+j]*(1-white)+white*255+noise
  }
  ctx.putImageData(pixels,0,0)
  textures.set(key,canvas)
  return canvas
}

function pencilEdge(ctx,type,width){
  const corners=vertices({type})
  const rnd=randomSource(33+type)
  ctx.lineCap='round'
  ctx.lineJoin='round'
  for(let pass=0;pass<3;pass++){
    ctx.lineWidth=width*[.74,.44,.28][pass]
    ctx.strokeStyle=['#342e2be6','#302b26b5','#4131267d'][pass]
    const jitter=pass===0 ? .36 : 1.35
    ctx.beginPath()
    for(let i=0;i<corners.length;i++){
      const [x,y]=corners[i],[a,b]=corners[(i+1)%corners.length]
      const n=Math.ceil(Math.hypot(a-x,b-y)/4)
      for(let j=0;j<n;j++){
        ctx.lineTo(x+(a-x)*j/n+(rnd()-.5)*jitter*width,y+(b-y)*j/n+(rnd()-.5)*jitter*width)
      }
    }
    ctx.closePath()
    ctx.stroke()
  }
}

function grip(ctx,p,scale,wood){
  path(ctx,p)
  ctx.lineWidth=2/scale
  ctx.setLineDash([6/scale,4/scale])
  ctx.strokeStyle=wood?'#fffac6':'#fffdf5'
  ctx.stroke()
  const z=Math.min(1/scale,p.size*1.6)
  ctx.translate(p.x,p.y)
  ctx.scale(z,z)
  ctx.fillStyle='#23170e52'
  ctx.beginPath()
  ctx.roundRect(-13,-10,26,20,7)
  ctx.fill()
  ctx.fillStyle='#fffef4'
  for(let i=-1;i<=1;i++)for(let j=-.5;j<=.5;j++){
    ctx.beginPath()
    ctx.arc(i*6,j*6,1.8,0,Math.PI*2)
    ctx.fill()
  }
}

export function drawPiece(ctx,p,scale=1,active=false,wood=false){
  ctx.save()
  const face={type:p.type,size:1,x:0,y:0}
  const width=Math.min(4,Math.max(1.55,2.4/(scale*p.size)))
  if(active){
    ctx.shadowColor=wood?'#ffde84':'#39312a66'
    ctx.shadowOffsetY=wood?0:4
    ctx.shadowBlur=wood?16:9
    path(ctx,p)
    ctx.fillStyle='#fff8e6'
    ctx.fill()
    ctx.shadowColor='transparent'
  }
  ctx.save()
  ctx.translate(p.x,p.y)
  ctx.rotate(p.angle*Math.PI/180)
  ctx.scale(p.size,p.size)
  ctx.lineJoin='round'
  path(ctx,face)
  ctx.save()
  ctx.clip()
  ctx.drawImage(texture(p.type,wood),-80,-80,160,160)
  if(wood){
    // Bevel lighting stays fixed relative to the stage.
    ctx.save()
    ctx.rotate(-p.angle*Math.PI/180)
    const light=ctx.createLinearGradient(-19,-50,21,49)
    light.addColorStop(0,'#fffada60')
    light.addColorStop(.4,'#ffe3bd15')
    light.addColorStop(1,'#48142855')
    ctx.fillStyle=light
    ctx.fillRect(-80,-80,160,160)
    const bevel=ctx.createLinearGradient(-14,-42,17,40)
    bevel.addColorStop(0,'#fffbd1d9')
    bevel.addColorStop(.44,'#ffd7a077')
    bevel.addColorStop(.58,'#6a23144d')
    bevel.addColorStop(1,'#33101cc2')
    ctx.lineWidth=7
    ctx.strokeStyle=bevel
    ctx.stroke()
    ctx.restore()
  }else{
    ctx.lineWidth=12
    ctx.strokeStyle=pigments[p.type]+'44'
    ctx.stroke()
  }
  ctx.restore()
  if(wood){
    ctx.strokeStyle='#38161db0'
    ctx.lineWidth=Math.min(2.4,width*.65)
    ctx.stroke()
  }else pencilEdge(ctx,p.type,width)
  ctx.restore()
  if(active)grip(ctx,p,scale,wood)
  ctx.restore()
}

export function woodwork(ctx,pieces,scale,active,dark){
  const plinth=ctx.createLinearGradient(0,0,0,32)
  for(const [offset,c] of [[0,'#fff2ad'],[.09,'#f9b743'],[.15,'#803218'],[.22,'#bb5d25'],[.73,'#662916'],[.79,'#eeac50'],[.89,'#a3581f'],[1,'#451616']])plinth.addColorStop(offset,c)
  ctx.save()
  ctx.fillStyle=plinth
  ctx.beginPath()
  ctx.roundRect(-baseWidth/2,0,baseWidth,32,4)
  ctx.fill()
  for(let x=-100;x<=100;x+=20){
    ctx.beginPath()
    ctx.arc(x,15,4,0,Math.PI*2)
    ctx.fillStyle=dark?'#fffbc4':'#ffd89c'
    ctx.shadowColor='#ffbf27'
    ctx.shadowBlur=dark?12:4
    ctx.fill()
  }
  ctx.restore()
  // All side faces sit behind the playable front plane.
  const all=active?[...pieces,active]:pieces
  for(const p of all){
    ctx.save()
    ctx.fillStyle=shadows[p.type]
    ctx.strokeStyle='#32132199'
    ctx.lineWidth=1.6
    for(let z=6;z>0;z--){
      path(ctx,{...p,x:p.x+z*p.size,y:p.y-z*p.size})
      if(z===6)ctx.stroke()
      ctx.fill()
    }
    ctx.restore()
  }
  for(const p of all)drawPiece(ctx,p,scale,p===active,true)
}
