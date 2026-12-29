// The view from Vera's ship, in the same 2:1 projection as the flight camera.
// Frame the heat sources, not the whole floor. Cargo shares its carrier's
// centre at tick zero. Separate its dots just enough to count them.
const project=(x,y)=>[x-y,(x+y)/2]
export function optics(game){
  const sources=[]
  for(const p of game.objects)if(p.t==='*')sources.push([...project(p.x,p.y),1])
  for(const b of game.guards){
    const count=b.back?.match(/\*/g)?.length
    if(count)sources.push([...project(b.cx,b.cy),count])
  }
  const bounds=i=>{
    const values=sources.map(p=>p[i])
    if(!values.length)return [0,0]
    const lo=Math.min(...values),hi=Math.max(...values)
    return [(lo+hi)/2,hi-lo]
  }
  const [x,w]=bounds(0),[y,h]=bounds(1)
  const scale=Math.min(116,636/(w||1),292/(h||1))
  const place=(u,v)=>[480+(u-x)*scale,250+(v-y)*scale]
  const points=[]
  for(const [u,v,n] of sources){
    const [a,b]=place(u,v)
    for(let i=0;i<n;i++){
      const angle=Math.PI*2*i/n-(n===3?Math.PI/2:0),r=n>1?22:0
      points.push([a+r*Math.cos(angle),b+r*Math.sin(angle)])
    }
  }
  return {points,scale,place}
}

// The cold hull, range marks and grain are fixed on the glass. Paint once.
function glass(game,{scale,place}){
  const plate=document.createElement('canvas')
  plate.width=960;plate.height=500
  const c=plate.getContext('2d')
  c.fillStyle='#061219';c.fillRect(0,0,960,500)
  c.save()
  c.translate(...place(0,0))
  c.transform(scale,scale/2,-scale,scale/2,0,0)
  for(const {x,y,t} of game.objects){
    const wall='#B'.includes(t)
    c.fillStyle=wall?'#0c232e':'#143540'
    c.fillRect(x-.5,y-.5,1.01,1.01)
    c.fillStyle='rgba(104,168,173,'+(.02+Math.random()*.065)+')'
    c.fillRect(x-.49,y-.49,.98,.98)
    if(wall){
      c.fillStyle='#28505b'
      c.fillRect(x-.49,y-.49,.04,.98)
    }
  }
  c.restore()
  c.save();c.translate(480,250);c.scale(1.75,1)
  const shade=c.createRadialGradient(0,0,36,0,0,315)
  shade.addColorStop(0,'#487d812b');shade.addColorStop(.64,'#05131c47');shade.addColorStop(1,'#010608f7')
  c.fillStyle=shade;c.fillRect(-280,-250,560,500);c.restore()
  c.fillStyle='#00081029'
  for(let y=0;y<500;y+=4)c.fillRect(0,y,960,1)
  c.fillStyle='#cbf4f512'
  for(let i=0;i<12000;i++)c.fillRect(Math.random()*960,Math.random()*500,2,1)
  // Etched focus ring and two scales. No moving sweep over the subtitles.
  c.translate(480,250)
  c.lineWidth=2;c.strokeStyle='#b8e3dd54'
  for(let j=0;j<4;j++){
    c.beginPath();c.arc(0,0,168,.14,Math.PI/2-.14);c.stroke()
    c.fillStyle='#bde4dc94'
    c.fillRect(-1,137,2,50);c.fillRect(-1,13,2,20)
    const side=j%2,edge=side?442:222
    for(let k=-15;k<=15;k++){
      const length=k%5?7:k?16:24
      c.fillRect(k*(side?12:22)-1,edge-length,2,length)
    }
    c.rotate(Math.PI/2)
  }
  return plate
}

export function scope(canvas,game){
  const ctx=canvas.getContext('2d'),lens=optics(game),plate=glass(game,lens)
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  // Change the direction of focus travel on each look, never the positions.
  const angle=Math.random()*Math.PI*2
  const dots=lens.points.map(([x,y])=>[x,y,((x-480)*Math.cos(angle)+(y-250)*Math.sin(angle))/480])
  ctx.drawImage(plate,0,0)
  let done=false
  return progress=>{
    if(done)return
    if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label',game.total+' gelbe Kerne')
    if(still)progress=1
    done=progress===1
    ctx.drawImage(plate,0,0)
    // Alpha blending keeps adjacent cargo distinct even while the halos overlap.
    for(const [x,y,depth] of dots){
      const t=Math.min(1,progress/(.81+.18*depth)),blur=1-t*t*(3-2*t)
      const r=11+blur*44
      const light=ctx.createRadialGradient(x,y,0,x,y,r*3.4)
      light.addColorStop(0,'#fff18f')
      light.addColorStop(.21,'#ffd12e')
      light.addColorStop(.31,'#ffb41696')
      light.addColorStop(.5,'#ff9b1238')
      light.addColorStop(1,'#ff9b1200')
      ctx.globalAlpha=1-.64*blur
      ctx.fillStyle=light;ctx.fillRect(x-r*3.4,y-r*3.4,r*6.8,r*6.8)
    }
    ctx.globalAlpha=1
  }
}
