import {vertices, bounds, baseWidth} from './geometry.js'

// The artwork rotates around a design origin. Matter rotates around the
// center of mass, which differs e.g. for a trapezoid.
export function simulation(pieces){
  const {Bodies,Engine,Composite,Vertices,Body}=window.Matter
  const engine=Engine.create({positionIterations:16,velocityIterations:12,enableSleeping:true})
  const base=Bodies.rectangle(0,16,baseWidth,32,{isStatic:true,friction:1})
  const parts=pieces.map(p=>{
    const points=vertices(p).map(([x,y])=>({x,y}))
    const {x,y}=Vertices.centre(points)
    const properties={friction:.83,frictionStatic:2,restitution:.025,slop:.015,sleepThreshold:85}
    const body=p.type===2?Bodies.circle(x,y,48*p.size,properties,48):Bodies.fromVertices(x,y,[points],properties)
    Body.setAngularVelocity(body,0)
    return {body,dx:p.x-x,dy:p.y-y,p}
  })
  Composite.add(engine.world,[base,...parts.map(t=>t.body)])
  let steps=0,fallen=false,display=pieces
  function advance(time){
    while(steps<Math.min(600,Math.floor(time*.12))){
      Engine.update(engine,1000/120)
      steps++
      if(parts.some(({body})=>body.position.y>20))fallen=true
    }
    display=parts.map(({body,dx,dy,p})=>{
      const c=Math.cos(body.angle),s=Math.sin(body.angle)
      return {...p,x:body.position.x+c*dx-s*dy,y:body.position.y+s*dx+c*dy,angle:p.angle+body.angle*180/Math.PI}
    })
    return display
  }
  function result(){
    const moving=parts.some(({body:b})=>b.speed>1||b.angularSpeed>.035)
    return {height:fallen||moving?0:Math.round(-bounds(display).top/10),fallen}
  }
  return {advance,result}
}
