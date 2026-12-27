// Run with node --test formidable/test.mjs (Node 22+).
import test from 'node:test'
import assert from 'node:assert/strict'
import {magnet, vertices} from './geometry.js'
import {daily,decks,optionsFor} from './tasks.js'
import {simulation} from './stage.js'
import Matter from './lib/matter.min.js'

function gap(a,b){
  // Independent SAT check, positive for a gap and negative for overlap.
  let largest=-Infinity
  for(const polygon of [a,b]){
    for(let i=0;i<polygon.length;i++){
      const [x,y]=polygon[i], [u,v]=polygon[(i+1)%polygon.length]
      const project=([px,py])=>((u-x)*py-(v-y)*px)/Math.hypot(u-x,v-y)
      const p=a.map(project), q=b.map(project)
      largest=Math.max(largest,Math.min(...p)-Math.max(...q),Math.min(...q)-Math.max(...p))
    }
  }
  return largest
}
test('rotated and scaled pieces always attach without overlap',()=>{
  let seed=5
  const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
  for(let n=0;n<36;n++){
    const placed=[],tower=!!(n%2)
    for(let i=0;i<18;i++){
      const p={type:Math.floor(rand()*6),angle:15*Math.floor(rand()*24),size:rand()<.5?1:.6}
      const snap=magnet(placed,p,tower)
      for(let j=0;j<4;j++){
        ;[p.x,p.y]=snap([(rand()-.5)*410,(rand()-(tower?1:.5))*460])
        const v=vertices(p)
        if(tower)assert.ok(v.every(([x,y])=>y<1e-5))
        if(i){
          const closest=Math.min(...placed.map(other=>gap(vertices(other),v)))
          assert.ok(Math.abs(closest)<1e-5,JSON.stringify({n,i,j,closest,p,placed}))
        }
      }
      placed.push(p)
    }
  }
})
test('same daily rolls, four distinct quiz answers',()=>{
  assert.deepEqual(daily(),daily())
  assert.equal(daily().rolls.length,12)
  for(const word of Object.values(decks).flat()){
    const options=optionsFor(word)
    assert.equal(new Set(options).size,4)
    assert.ok(options.includes(word))
  }
})
test('stable and falling towers',()=>{
  globalThis.window={Matter}
  const tower=Array.from({length:12},(_,i)=>({type:1,x:0,y:-48-96*i,size:1,angle:0}))
  const stable=simulation(tower)
  stable.advance(4999)
  assert.equal(stable.result().standing,false)
  stable.advance(5000)
  assert.equal(stable.result().standing,true)
  tower.forEach((p,i)=>p.x=i*80)
  const crash=simulation(tower)
  crash.advance(5000)
  assert.equal(crash.result().fallen,true)
  assert.equal(crash.result().standing,false)
})
