import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {animate,startle,resting,pilotFrame,guardFrame} from '../bewegung.js'
import {action,create,step,missions} from '../engine.js'

// Every still survives the upgrade. All other angles address one extra frame each.
const tau=2*Math.PI
for(const count of [16,32,48]){
  const extras=[]
  for(let n=0;n<count;n++){
    const frame=guardFrame(tau*n/count,count)
    assert.equal(frame.heading,n)
    assert.deepEqual(frame,guardFrame(tau*(n-count)/count,count))
    if(n%(count/16)===0){
      assert.equal(frame.index,n*16/count)
      assert.equal(frame.extra,-1)
    }else extras.push(frame.extra)
  }
  assert.deepEqual(extras,Array.from({length:count-16},(_,i)=>i))
}
const cells=new Set()
for(let n=-16;n<16;n++){
  const a=tau*n/32
  for(const pitch of [-6,-3,0,3,6,8])cells.add(pilotFrame(a,pitch,0))
  for(const lid of [1,2])cells.add(pilotFrame(a,0,lid))
  cells.add(pilotFrame(a,0,0,true))
  cells.add(pilotFrame(a,0,0,false,true))
}
assert.deepEqual([...cells].sort((a,b)=>a-b),Array.from({length:74},(_,i)=>i-1))

// Check the shipped transparent WebP sheets too. VP8X stores width and height minus one.
for(const [model,count] of Object.entries({hero:73,zwei:73,rund:32,modul:16,modulhoch:16,modulauf:10,tor:48})){
  const file=readFileSync(new URL('../art/pose'+model+'.webp',import.meta.url)),size=model==='tor'?264:184
  assert.equal(file.toString('ascii',12,16),'VP8X',model)
  assert.equal(file.readUIntLE(24,3)+1,8*size,model)
  assert.equal(file.readUIntLE(27,3)+1,Math.ceil(count/8)*size,model)
}

for(const fps of [30,60,120]){
  const g=create(missions[0]),p=g.player,pose=resting(p,false),flight=[]
  const draw=()=>animate(pose,p,g.path,1/fps,g.alarm,false,g.tick)
  action(g,7,9)
  for(let i=1;i<=2*fps;i++){
    while(g.tick<Math.floor(i*60/fps))step(g)
    draw()
    if(p.x>1.5&&p.x<6.5)assert.ok(pose.pitch>0,'keeps flying across interior tiles')
    flight.push(pose.pitch)
  }
  assert.equal(p.x,7)
  assert.ok(Math.max(...flight)>7&&Math.min(...flight)<-5)
  assert.equal(pose.pitch,0)
  assert.ok(Math.abs(pose.bob)<.2)
}
// Held finger, keys, replays: one field at a time, the next order only after she has arrived. No nodding on the way, one at the end.
for(const fps of [30,60,120])for(const late of [0,1]){ // late: a tick without an order between two fields
  const g=create(missions[0]),p=g.player,pose=resting(p,false),seen=[];g.guards=[];let free=0
  for(let i=1;i<=3*fps;i++){
    while(g.tick<Math.floor(i*60/fps)){
      if(!g.path.length&&p.x<7){if(free++>=late){free=0;action(g,p.x+1,9)}}
      step(g)
    }
    animate(pose,p,g.path,1/fps,false,false,g.tick);seen.push([p.x,pose.pitch,pose.bob])
  }
  assert.equal(p.x,7)
  const way=seen.filter(([x])=>x>2&&x<7),jump=n=>Math.max(...seen.slice(1).map((v,i)=>Math.abs(v[n]-seen[i][n])))
  assert.ok(way.every(([,pitch,bob])=>pitch>3.5&&Math.abs(bob)<.1),'nods between two fields at '+fps+' '+late)
  assert.ok(Math.min(...seen.map(v=>v[1]))<-4,'leans back when she stops')
  assert.ok(jump(1)<300/fps,'pitch jumps '+jump(1));assert.ok(jump(2)<200/fps,'height jumps '+jump(2))
  assert.equal(pose.pitch,0)
}
for(const second of [false,true]){
  const p={x:1,y:2,second},pose=resting(p,true)
  let blinks=0,listens=0
  for(let tick=0;tick<390;tick++){
    const last=pose.lid,ear=pose.listen
    animate(pose,p,[],1/60,false,false,tick)
    if(!ear&&pose.listen)listens++
    if(!last&&pose.lid)blinks++
  }
  assert.equal(listens,1)
  assert.equal(blinks,second?2:1)
  for(let tick=390;tick<800;tick++){
    animate(pose,p,[],1/60,true,false,tick)
    assert.equal(pose.listen,false)
    assert.equal(pose.lid,0)
  }
  p.x+=.1
  animate(pose,p,[],1/60,false,true,800)
  for(const key of ['pitch','roll','glance','lid','bob'])assert.equal(pose[key],0)
}
// Spotted: she starts within a tenth of a second, leaps once however often the light flickers, trembles while she is seen, and then is calm.
for(const fps of [30,60,120])for(const second of [false,true]){
  const p={x:1,y:2,second},pose=resting(p,true),hops=[],shivers=[];let t=0
  const run=(s,seen,still)=>{for(const end=t+s;t<end-1e-9;t+=1/fps){startle(pose,1/fps,seen,still);hops.push(pose.hop);shivers.push(Math.abs(pose.shiver))}}
  run(1,false);assert.ok(hops.every(h=>!h)&&shivers.every(s=>!s))
  hops.length=0;run(.1,true);assert.ok(Math.max(...hops)>12,'starts late at '+fps)
  run(.5,true);hops.length=0
  for(let i=0;i<5;i++){run(.2,false);run(.2,true)}
  assert.ok(Math.max(...hops)===0,'leaps again although the light only flickered')
  shivers.length=0;run(1,true);assert.ok(Math.max(...shivers)>.01)
  shivers.length=0;run(1,false);assert.ok(Math.max(...shivers)===0)
  hops.length=0;run(.2,true);assert.ok(Math.max(...hops)>15,'a second time')
  run(1,false);hops.length=shivers.length=0;run(.5,true,true);assert.ok([...hops,...shivers].every(v=>!v),'reduced motion')
}
for(let n=0;n<16;n++)for(const off of [-.2,0,.2])assert.equal(pilotFrame(tau*(n+off)/16,6,1,true,true),57+n,'spotted wins from every side')
console.log('Drehungen, Anflug, Stopp, Blinzeln und reduzierte Bewegung ok')
